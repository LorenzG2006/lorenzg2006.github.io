/* Beweis und Bit – Werkzeuge zu „Analysis für Informatik“ (ana-1 … ana-9).
   Gemeinsame Basis: sicherer Ausdrucksparser (kein eval) mit symbolischer Ableitung und LaTeX-Ausgabe,
   SVG-Funktionsplotter (Farben nur über CSS-Variablen). Rechenlogik als reine Funktionen, am Ende für Node exportiert.
   Die Werkzeuge registrieren sich nur, wenn BB existiert. */
(function () {
  'use strict';
  const LOGIC = {};
  const reg = (id, def) => { if (typeof BB !== 'undefined' && BB && BB.tool) BB.tool(id, def); };

  // =====================================================================
  // Zahlen formatieren
  // =====================================================================
  function fmt(x, sig = 6) {
    if (typeof x !== 'number' || Number.isNaN(x)) return 'n. def.';
    if (x === Infinity) return '∞';
    if (x === -Infinity) return '−∞';
    if (x === 0) return '0';
    const a = Math.abs(x);
    let s;
    if (a >= 1e-4 && a < 1e7) s = String(Number(x.toPrecision(sig)));
    else { const [m, e] = x.toExponential(sig - 1).split('e'); s = String(Number(m)) + '·10^' + Number(e); }
    return s.replace(/-/g, '−');
  }
  function fmtTex(x, sig = 6) {
    if (typeof x !== 'number' || Number.isNaN(x)) return '\\text{n. def.}';
    if (x === Infinity) return '\\infty';
    if (x === -Infinity) return '-\\infty';
    if (x === 0) return '0';
    const a = Math.abs(x);
    if (a >= 1e-4 && a < 1e7) return String(Number(x.toPrecision(sig)));
    const [m, e] = x.toExponential(sig - 1).split('e');
    return `${Number(m)} \\cdot 10^{${Number(e)}}`;
  }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a; }
  /** Bruch p/q mit q ≤ maxQ, der x bis auf tol trifft (sonst null). */
  function ratGuess(x, maxQ = 24, tol) {
    if (!Number.isFinite(x)) return null;
    const t = tol == null ? 1e-9 * Math.max(1, Math.abs(x)) : tol;
    for (let q = 1; q <= maxQ; q++) {
      const p = Math.round(x * q);
      if (Math.abs(x - p / q) <= t && Math.abs(p) < 1e9) return { p, q };
    }
    return null;
  }
  function ratTex(p, q) {
    const s = p < 0 ? '-' : '';
    p = Math.abs(p);
    return q === 1 ? s + p : `${s}\\frac{${p}}{${q}}`;
  }
  function coefTex(r, sym) {
    const s = r.p < 0 ? '-' : '', p = Math.abs(r.p);
    const top = (p === 1 ? '' : String(p)) + sym;
    return r.q === 1 ? s + top : `${s}\\frac{${top}}{${r.q}}`;
  }
  const NICE_SYMS = [[Math.PI, '\\pi'], [Math.SQRT2, '\\sqrt{2}'], [Math.sqrt(3), '\\sqrt{3}'], [Math.E, 'e'], [Math.sqrt(5), '\\sqrt{5}'], [Math.sqrt(6), '\\sqrt{6}'], [Math.LN2, '\\ln 2'], [Math.PI * Math.PI, '\\pi^2'], [1 / Math.E, 'e^{-1}']];
  /** Erkennt einfache exakte Werte (Brüche, Vielfache von π, √2, √3, e, ln 2). */
  function niceValue(x, tol) {
    if (!Number.isFinite(x)) return null;
    const t = tol == null ? 1e-9 * Math.max(1, Math.abs(x)) : tol;
    if (Math.abs(x) <= t) return { v: 0, tex: '0' };
    const r = ratGuess(x, 24, t);
    if (r) return { v: r.p / r.q, tex: ratTex(r.p, r.q) };
    for (const [m, s] of NICE_SYMS) {
      const r2 = ratGuess(x / m, 12, t / m);
      if (r2 && r2.p !== 0) return { v: (r2.p / r2.q) * m, tex: coefTex(r2, s) };
    }
    return null;
  }
  function niceTex(x, tol) { const n = niceValue(x, tol); return n ? n.tex : fmtTex(x); }

  // =====================================================================
  // Ausdrucksbäume: Knoten und vereinfachende Konstruktoren
  // =====================================================================
  const BIG = 9e15;
  function mkNum(p, q = 1) {
    if (q === 0 || !Number.isInteger(p) || !Number.isInteger(q) || Math.abs(p) > BIG || Math.abs(q) > BIG) return { t: 'num', v: p / q, p: null, q: null };
    if (q < 0) { p = -p; q = -q; }
    const g = gcd(p, q) || 1;
    return { t: 'num', v: p / g / (q / g), p: p / g, q: q / g };
  }
  const fNum = (v) => (Number.isInteger(v) && Math.abs(v) <= BIG ? mkNum(v, 1) : { t: 'num', v, p: null, q: null });
  const isRat = (a) => a.t === 'num' && a.p !== null && a.p !== undefined;
  const N0 = mkNum(0), N1 = mkNum(1), N2 = mkNum(2), NM1 = mkNum(-1);
  const E = { t: 'const', name: 'e' };
  const isZero = (a) => a.t === 'num' && a.v === 0;
  const isOne = (a) => a.t === 'num' && a.v === 1;
  const isE = (a) => a.t === 'const' && a.name === 'e';
  function nOp(a, b, op) {
    if (isRat(a) && isRat(b)) {
      let p, q;
      if (op === '+') { p = a.p * b.q + b.p * a.q; q = a.q * b.q; }
      else if (op === '-') { p = a.p * b.q - b.p * a.q; q = a.q * b.q; }
      else if (op === '*') { p = a.p * b.p; q = a.q * b.q; }
      else { p = a.p * b.q; q = a.q * b.p; }
      if (q !== 0 && Math.abs(p) <= BIG && Math.abs(q) <= BIG) return mkNum(p, q);
    }
    const v = op === '+' ? a.v + b.v : op === '-' ? a.v - b.v : op === '*' ? a.v * b.v : a.v / b.v;
    return fNum(v);
  }
  function nPowInt(a, n) {
    if (n < 0 && a.v === 0) return null;
    if (isRat(a)) {
      const p = Math.pow(a.p, Math.abs(n)), q = Math.pow(a.q, Math.abs(n));
      if (Math.abs(p) <= BIG && q <= BIG) return n >= 0 ? mkNum(p, q) : mkNum(q, p);
    }
    return fNum(Math.pow(a.v, n));
  }
  function eq(a, b) {
    if (a === b) return true;
    if (!a || !b || a.t !== b.t) return false;
    switch (a.t) {
      case 'num': return a.v === b.v;
      case 'const': case 'var': return a.name === b.name;
      case 'fn': return a.name === b.name && eq(a.a, b.a);
      case 'neg': case 'fact': return eq(a.a, b.a);
      default: return eq(a.a, b.a) && eq(a.b, b.b);
    }
  }
  function coef(a) {
    if (a.t === 'num') return [a, N1];
    if (a.t === 'neg') { const [c, r] = coef(a.a); return [nOp(NM1, c, '*'), r]; }
    if (a.t === 'mul' && a.a.t === 'num') return [a.a, a.b];
    return [N1, a];
  }
  function rank(a) {
    switch (a.t) {
      case 'num': return 0;
      case 'const': return 1;
      case 'var': return 2;
      case 'pow': return a.a.t === 'var' ? 3 : 5;
      case 'add': case 'sub': return 4;
      default: return 5;
    }
  }
  /** Gleichartige Terme (gleicher Rest bis auf Zahlfaktor)? */
  const like = (u, v) => { const ru = coef(u)[1], rv = coef(v)[1]; return ru.t !== 'num' && eq(ru, rv); };
  function neg(a) {
    if (a.t === 'num') return nOp(NM1, a, '*');
    if (a.t === 'neg') return a.a;
    if (a.t === 'mul' && a.a.t === 'num') return mul(nOp(NM1, a.a, '*'), a.b);
    if (a.t === 'sub') return sub(a.b, a.a);
    return { t: 'neg', a };
  }
  function add(a, b) {
    if (a.t === 'num' && b.t === 'num') return nOp(a, b, '+');
    if (isZero(a)) return b;
    if (isZero(b)) return a;
    if (b.t === 'neg') return sub(a, b.a);
    if (b.t === 'num' && b.v < 0) return sub(a, nOp(NM1, b, '*'));
    if (b.t === 'mul' && b.a.t === 'num' && b.a.v < 0) return sub(a, mul(nOp(NM1, b.a, '*'), b.b));
    if (a.t === 'neg') return sub(b, a.a);
    if (a.t === 'num') return add(b, a);
    if (b.t === 'num' && (a.t === 'add' || a.t === 'sub') && a.b.t === 'num') return a.t === 'add' ? add(a.a, nOp(a.b, b, '+')) : add(a.a, nOp(b, a.b, '-'));
    const [ca, ra] = coef(a), [cb, rb] = coef(b);
    if (ra.t !== 'num' && eq(ra, rb)) return mul(nOp(ca, cb, '+'), ra);
    if ((b.t === 'add' || b.t === 'sub') && like(a, b.a)) return b.t === 'add' ? add(add(a, b.a), b.b) : sub(add(a, b.a), b.b);
    if ((a.t === 'add' || a.t === 'sub') && like(a.b, b)) return a.t === 'add' ? add(a.a, add(a.b, b)) : add(a.a, sub(b, a.b));
    if ((a.t === 'add' || a.t === 'sub') && like(a.a, b)) return a.t === 'add' ? add(add(a.a, b), a.b) : sub(add(a.a, b), a.b);
    return { t: 'add', a, b };
  }
  function sub(a, b) {
    if (a.t === 'num' && b.t === 'num') return nOp(a, b, '-');
    if (isZero(b)) return a;
    if (isZero(a)) return neg(b);
    if (b.t === 'neg') return add(a, b.a);
    if (b.t === 'num' && b.v < 0) return add(a, nOp(NM1, b, '*'));
    if (b.t === 'mul' && b.a.t === 'num' && b.a.v < 0) return add(a, mul(nOp(NM1, b.a, '*'), b.b));
    if (a.t === 'neg') return neg(add(a.a, b));
    if (eq(a, b)) return N0;
    if (b.t === 'num' && (a.t === 'add' || a.t === 'sub') && a.b.t === 'num') return a.t === 'add' ? add(a.a, nOp(a.b, b, '-')) : sub(a.a, nOp(a.b, b, '+'));
    const [ca, ra] = coef(a), [cb, rb] = coef(b);
    if (ra.t !== 'num' && eq(ra, rb)) return mul(nOp(ca, cb, '-'), ra);
    if ((b.t === 'add' || b.t === 'sub') && like(a, b.a)) return b.t === 'add' ? sub(sub(a, b.a), b.b) : add(sub(a, b.a), b.b);
    if ((a.t === 'add' || a.t === 'sub') && like(a.b, b)) return a.t === 'add' ? add(a.a, sub(a.b, b)) : sub(a.a, add(a.b, b));
    if ((a.t === 'add' || a.t === 'sub') && like(a.a, b)) return a.t === 'add' ? add(sub(a.a, b), a.b) : sub(sub(a.a, b), a.b);
    return { t: 'sub', a, b };
  }
  const baseExp = (u) => (u.t === 'pow' ? [u.a, u.b] : [u, N1]);
  function mul(a, b) {
    if (a.t === 'num' && b.t === 'num') return nOp(a, b, '*');
    if (isZero(a) || isZero(b)) return N0;
    if (isOne(a)) return b;
    if (isOne(b)) return a;
    if (b.t === 'num') return mul(b, a);
    if (a.t === 'num' && a.v === -1) return neg(b);
    if (a.t === 'neg') return neg(mul(a.a, b));
    if (b.t === 'neg') return neg(mul(a, b.a));
    if (b.t === 'mul' && b.a.t === 'num') return a.t === 'num' ? mul(nOp(a, b.a, '*'), b.b) : mul(b.a, mul(a, b.b));
    if (a.t === 'mul' && a.a.t === 'num') return mul(a.a, mul(a.b, b));
    if (a.t === 'div') return div(mul(a.a, b), a.b);
    if (b.t === 'div') return div(mul(a, b.a), b.b);
    if (a.t !== 'num') {
      const [ba, ea] = baseExp(a), [bb, eb] = baseExp(b);
      if (eq(ba, bb)) return pow(ba, add(ea, eb));
    }
    if (rank(b) < rank(a)) return { t: 'mul', a: b, b: a };
    return { t: 'mul', a, b };
  }
  function div(a, b) {
    if (isZero(b)) return { t: 'div', a, b };
    if (a.t === 'num' && b.t === 'num') return nOp(a, b, '/');
    if (isZero(a)) return N0;
    if (isOne(b)) return a;
    if (b.t === 'num' && b.v === -1) return neg(a);
    if (eq(a, b)) return N1;
    if (a.t === 'neg') return neg(div(a.a, b));
    if (b.t === 'neg') return neg(div(a, b.a));
    if (b.t === 'num' && b.v < 0) return neg(div(a, nOp(NM1, b, '*')));
    if (a.t === 'num' && a.v < 0) return neg(div(nOp(NM1, a, '*'), b));
    if (a.t === 'mul' && a.a.t === 'num' && a.a.v < 0) return neg(div(mul(nOp(NM1, a.a, '*'), a.b), b));
    if (a.t === 'div') return div(a.a, mul(a.b, b));
    if (b.t === 'div') return div(mul(a, b.b), b.a);
    if (isRat(a) && a.q !== 1) return div(mkNum(a.p), mul(mkNum(a.q), b));
    if (isRat(b) && b.q !== 1) return div(mul(mkNum(b.q), a), mkNum(b.p));
    if (b.t === 'num' && a.t === 'mul' && a.a.t === 'num') return mul(nOp(a.a, b, '/'), a.b);
    if (a.t === 'mul' && a.a.t === 'num' && b.t === 'mul' && b.a.t === 'num') return div(mul(nOp(a.a, b.a, '/'), a.b), b.b);
    if (a.t === 'mul') { if (eq(a.a, b)) return a.b; if (eq(a.b, b)) return a.a; }
    if (b.t === 'mul') { if (eq(b.a, a)) return div(N1, b.b); if (eq(b.b, a)) return div(N1, b.a); }
    if (a.t !== 'num' && b.t !== 'num') {
      const [ba, ea] = baseExp(a), [bb, eb] = baseExp(b);
      if (eq(ba, bb)) return pow(ba, sub(ea, eb));
    }
    return { t: 'div', a, b };
  }
  function pow(a, b) {
    if (isZero(b)) return N1;
    if (isOne(b)) return a;
    if (isOne(a)) return N1;
    if (isZero(a) && b.t === 'num' && b.v > 0) return N0;
    if (a.t === 'num' && isRat(b) && b.q === 1 && Math.abs(b.p) <= 64) { const r = nPowInt(a, b.p); if (r) return r; }
    if (b.t === 'num' && b.v < 0) return div(N1, pow(a, nOp(NM1, b, '*')));
    if (a.t === 'pow' && isRat(b) && b.q === 1) return pow(a.a, mul(a.b, b));
    if (a.t === 'fn' && a.name === 'sqrt' && b.t === 'num' && b.v === 2) return a.a;
    return { t: 'pow', a, b };
  }
  function fn(name, a) {
    if (isRat(a)) {
      const v = a.v;
      if (v === 0 && ['sin', 'tan', 'arcsin', 'arctan', 'sinh', 'tanh', 'sqrt'].includes(name)) return N0;
      if (v === 0 && ['cos', 'exp', 'cosh'].includes(name)) return N1;
      if (v === 1 && (name === 'ln' || name === 'arccos')) return N0;
      if (v === 1 && name === 'sqrt') return N1;
      if (name === 'abs') return mkNum(Math.abs(a.p), a.q);
      if (name === 'sqrt' && v > 0) {
        const sp = Math.round(Math.sqrt(a.p)), sq = Math.round(Math.sqrt(a.q));
        if (sp * sp === a.p && sq * sq === a.q) return mkNum(sp, sq);
      }
    }
    if (name === 'ln' && isE(a)) return N1;
    if (name === 'ln' && a.t === 'pow' && isE(a.a)) return a.b;
    if (name === 'exp') return pow(E, a);
    return { t: 'fn', name, a };
  }
  function simp(n) {
    switch (n.t) {
      case 'num': case 'const': case 'var': return n;
      case 'neg': return neg(simp(n.a));
      case 'add': return add(simp(n.a), simp(n.b));
      case 'sub': return sub(simp(n.a), simp(n.b));
      case 'mul': return mul(simp(n.a), simp(n.b));
      case 'div': return div(simp(n.a), simp(n.b));
      case 'pow': return pow(simp(n.a), simp(n.b));
      case 'fn': return fn(n.name, simp(n.a));
      case 'fact': { const a = simp(n.a); return isRat(a) && a.q === 1 && a.p >= 0 && a.p <= 20 ? mkNum(factorial(a.p)) : { t: 'fact', a }; }
      default: return n;
    }
  }
  function dependsOn(n, v) {
    switch (n.t) {
      case 'var': return n.name === v;
      case 'num': case 'const': return false;
      case 'fn': case 'neg': case 'fact': return dependsOn(n.a, v);
      default: return dependsOn(n.a, v) || dependsOn(n.b, v);
    }
  }
  function size(n) {
    switch (n.t) {
      case 'num': case 'const': case 'var': return 1;
      case 'fn': case 'neg': case 'fact': return 1 + size(n.a);
      default: return 1 + size(n.a) + size(n.b);
    }
  }

  // =====================================================================
  // Parser (rekursiver Abstieg, kein eval)
  //   expr := term (± term)* ; term := unary ((*|/|implizit) power)* ; unary := −unary | power
  //   power := postfix (^ unary)?   (rechtsassoziativ: 2^3^2 = 2^9; −x^2 = −(x^2)) ; postfix := primary !*
  // =====================================================================
  const FN_REAL = ['arcsin', 'arccos', 'arctan', 'asin', 'acos', 'atan', 'sinh', 'cosh', 'tanh', 'sqrt', 'sin', 'cos', 'tan', 'cot', 'exp', 'abs', 'ln', 'log'];
  const FN_CPLX = ['conj', 're', 'im', 'arg', 'sqrt', 'exp', 'abs', 'ln', 'log', 'sin', 'cos'];
  const FN_ALIAS = { asin: 'arcsin', acos: 'arccos', atan: 'arctan', log: 'ln' };
  function normalize(src) {
    return String(src).toLowerCase()
      .replace(/[−–—]/g, '-').replace(/[·×∙⋅]/g, '*').replace(/÷/g, '/').replace(/\*\*/g, '^')
      .replace(/²/g, '^2').replace(/³/g, '^3').replace(/π/g, 'pi').replace(/√/g, 'sqrt').replace(/∞/g, 'inf').replace(/,/g, '.');
  }
  function numToken(str) {
    const m = /^(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/.exec(str);
    const ip = m[1] || '', fp = m[2] || '';
    let p = Number(ip + fp || '0'), q = Math.pow(10, fp.length);
    const ex = m[3] ? Number(m[3]) : 0;
    if (ex > 0) p *= Math.pow(10, ex); else if (ex < 0) q *= Math.pow(10, -ex);
    if ((ip + fp).length > 15 || Math.abs(p) > BIG || q > BIG || !Number.isInteger(p)) return fNum(Number(str));
    return mkNum(p, q);
  }
  function tokenize(src, vars, complex) {
    const s = normalize(src);
    const fns = complex ? FN_CPLX : FN_REAL;
    const words = [...fns.map((w) => [w, 'fn']), ['pi', 'const'], ['e', 'const'], ...(complex ? [['i', 'const']] : []), ...vars.map((v) => [v, 'var'])]
      .sort((a, b) => b[0].length - a[0].length);
    const toks = [];
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      if (/[0-9.]/.test(c)) {
        const m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/.exec(s.slice(i));
        if (!m) throw new Error(`„${c}“ an Stelle ${i + 1} ist keine Zahl.`);
        toks.push({ k: 'num', node: numToken(m[0]), at: i });
        i += m[0].length;
        continue;
      }
      if (/[a-z]/.test(c)) {
        const w = words.find(([word]) => s.startsWith(word, i));
        if (!w) {
          const run = /^[a-z]+/.exec(s.slice(i))[0];
          const allowed = [...vars, 'pi', 'e', ...(complex ? ['i'] : [])].join(', ');
          throw new Error(`Unbekannter Name „${run}“. Erlaubt sind die Variablen/Konstanten ${allowed} und die Funktionen ${fns.filter((f) => !FN_ALIAS[f]).join(', ')}.`);
        }
        toks.push({ k: w[1], v: w[0], at: i });
        i += w[0].length;
        continue;
      }
      if ('+-*/^()!'.includes(c)) { toks.push({ k: 'op', v: c, at: i }); i++; continue; }
      if (c === '[' || c === '{') { toks.push({ k: 'op', v: '(', at: i }); i++; continue; }
      if (c === ']' || c === '}') { toks.push({ k: 'op', v: ')', at: i }); i++; continue; }
      throw new Error(`Das Zeichen „${c}“ an Stelle ${i + 1} kenne ich nicht. Erlaubt: + − * / ^ ( ) !, Zahlen, Namen.`);
    }
    return toks;
  }
  /** Parst einen Term. opts.vars: erlaubte Variablen (Standard ['x']); opts.complex: i als imaginäre Einheit. Liefert den Rohbaum. */
  function parse(src, opts = {}) {
    const vars = opts.vars || ['x'];
    const toks = tokenize(src, vars, !!opts.complex);
    if (!toks.length) throw new Error('Bitte einen Term eingeben.');
    let pos = 0;
    const isOp = (v) => toks[pos] && toks[pos].k === 'op' && toks[pos].v === v;
    const startsPrimary = (t) => t && (t.k !== 'op' || t.v === '(');
    const where = () => (toks[pos] ? `an Stelle ${toks[pos].at + 1}` : 'am Ende');
    function expect(v) {
      if (!isOp(v)) throw new Error(v === ')' ? `Es fehlt eine schließende Klammer ${where()}.` : `Erwartet „${v}“ ${where()}.`);
      pos++;
    }
    function expr() {
      let a = term();
      while (isOp('+') || isOp('-')) { const o = toks[pos++].v; const b = term(); a = { t: o === '+' ? 'add' : 'sub', a, b }; }
      return a;
    }
    function term() {
      let a = unary();
      for (;;) {
        if (isOp('*') || isOp('/')) { const o = toks[pos++].v; const b = unary(); a = { t: o === '*' ? 'mul' : 'div', a, b }; }
        else if (startsPrimary(toks[pos])) { const b = power(); a = { t: 'mul', a, b }; }
        else break;
      }
      return a;
    }
    function unary() {
      if (isOp('-')) { pos++; return { t: 'neg', a: unary() }; }
      if (isOp('+')) { pos++; return unary(); }
      return power();
    }
    function power() {
      const b = postfix();
      if (isOp('^')) { pos++; return { t: 'pow', a: b, b: unary() }; }
      return b;
    }
    function postfix() {
      let a = primary();
      while (isOp('!')) { pos++; a = { t: 'fact', a }; }
      return a;
    }
    function primary() {
      const t = toks[pos];
      if (!t) throw new Error('Der Term endet zu früh (es fehlt ein Operand).');
      if (t.k === 'num') { pos++; return t.node; }
      if (t.k === 'const') { pos++; return { t: 'const', name: t.v }; }
      if (t.k === 'var') { pos++; return { t: 'var', name: t.v }; }
      if (t.k === 'fn') {
        pos++;
        const name = FN_ALIAS[t.v] || t.v;
        let a;
        if (isOp('(')) { pos++; a = expr(); expect(')'); }
        else if (startsPrimary(toks[pos])) a = power();
        else throw new Error(`Nach „${t.v}“ fehlt das Argument, z. B. ${t.v}(x).`);
        return { t: 'fn', name, a };
      }
      if (t.k === 'op' && t.v === '(') { pos++; const a = expr(); expect(')'); return a; }
      throw new Error(`Unerwartetes „${t.v}“ an Stelle ${t.at + 1}.`);
    }
    const a = expr();
    if (pos < toks.length) throw new Error(toks[pos].v === ')' ? `Zu viele schließende Klammern (Stelle ${toks[pos].at + 1}).` : `Unerwartetes „${toks[pos].v}“ an Stelle ${toks[pos].at + 1}.`);
    return a;
  }

  // =====================================================================
  // Auswerten (reell)
  // =====================================================================
  const FACT = [1];
  for (let i = 1; i <= 170; i++) FACT[i] = FACT[i - 1] * i;
  function factorial(x) { if (!Number.isInteger(x) || x < 0) return NaN; return x > 170 ? Infinity : FACT[x]; }
  const RFN = {
    sin: Math.sin, cos: Math.cos, tan: Math.tan, cot: (x) => 1 / Math.tan(x), exp: Math.exp, ln: Math.log, sqrt: Math.sqrt, abs: Math.abs,
    arcsin: Math.asin, arccos: Math.acos, arctan: Math.atan, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
  };
  function constExp(n) {
    if (n.t === 'num') return n;
    if (n.t === 'neg' && n.a.t === 'num') return nOp(NM1, n.a, '*');
    if (n.t === 'div' && n.a.t === 'num' && n.b.t === 'num' && n.b.v !== 0) return nOp(n.a, n.b, '/');
    if (n.t === 'neg' && n.a.t === 'div' && n.a.a.t === 'num' && n.a.b.t === 'num' && n.a.b.v !== 0) return nOp(NM1, nOp(n.a.a, n.a.b, '/'), '*');
    return null;
  }
  /** Übersetzt einen Baum in eine Funktion env → Zahl. Ungerade Wurzeln negativer Zahlen (x^(1/3)) reell. */
  function compile(n) {
    switch (n.t) {
      case 'num': { const v = n.v; return () => v; }
      case 'const': { const v = n.name === 'pi' ? Math.PI : Math.E; if (n.name === 'i') throw new Error('i ist hier nicht erlaubt (nur reelle Terme).'); return () => v; }
      case 'var': { const k = n.name; return (e) => e[k]; }
      case 'neg': { const a = compile(n.a); return (e) => -a(e); }
      case 'add': { const a = compile(n.a), b = compile(n.b); return (e) => a(e) + b(e); }
      case 'sub': { const a = compile(n.a), b = compile(n.b); return (e) => a(e) - b(e); }
      case 'mul': { const a = compile(n.a), b = compile(n.b); return (e) => a(e) * b(e); }
      case 'div': { const a = compile(n.a), b = compile(n.b); return (e) => a(e) / b(e); }
      case 'pow': {
        const a = compile(n.a), b = compile(n.b);
        const ex = constExp(n.b);
        if (ex && isRat(ex) && ex.q > 1 && ex.q % 2 === 1) {
          const s = Math.abs(ex.p) % 2 === 0 ? 1 : -1, r = ex.v;
          return (e) => { const x = a(e); return x < 0 ? s * Math.pow(-x, r) : Math.pow(x, r); };
        }
        return (e) => Math.pow(a(e), b(e));
      }
      case 'fn': {
        const a = compile(n.a), F = RFN[n.name];
        if (!F) throw new Error(`Die Funktion ${n.name} gibt es nur für komplexe Zahlen.`);
        return (e) => F(a(e));
      }
      case 'fact': { const a = compile(n.a); return (e) => factorial(a(e)); }
      default: throw new Error('Unbekannter Knoten.');
    }
  }
  /** Bequem: Term in einer Variablen → { node, f(x) }. */
  function fun1(src, v = 'x') {
    const node = parse(src, { vars: [v] });
    const c = compile(node);
    return { node, f: (x) => c({ [v]: x }) };
  }
  /** Zahl einlesen (auch pi/2, 1e-6, sqrt(2)); opts.inf erlaubt ±inf. */
  function evalNum(src, name = 'Der Wert', opts = {}) {
    const s = normalize(src).trim();
    if (!s) throw new Error(`${name}: Bitte einen Wert eingeben.`);
    if (opts.inf && /^\+?inf$/.test(s)) return Infinity;
    if (opts.inf && /^-inf$/.test(s)) return -Infinity;
    let v;
    try { v = compile(parse(s, { vars: [] }))({}); } catch (e) { throw new Error(`${name}: ${e.message}`); }
    if (!Number.isFinite(v)) throw new Error(`${name} ist keine endliche Zahl.`);
    return v;
  }

  // =====================================================================
  // Symbolische Ableitung (Regeln wie im Stoff) mit Regel- und Schrittprotokoll
  // =====================================================================
  const FD = {
    sin: (u) => fn('cos', u),
    cos: (u) => neg(fn('sin', u)),
    tan: (u) => div(N1, pow(fn('cos', u), N2)),
    cot: (u) => neg(div(N1, pow(fn('sin', u), N2))),
    ln: (u) => div(N1, u),
    sqrt: (u) => div(N1, mul(N2, fn('sqrt', u))),
    abs: (u) => div(u, fn('abs', u)),
    arcsin: (u) => div(N1, fn('sqrt', sub(N1, pow(u, N2)))),
    arccos: (u) => neg(div(N1, fn('sqrt', sub(N1, pow(u, N2))))),
    arctan: (u) => div(N1, add(N1, pow(u, N2))),
    sinh: (u) => fn('cosh', u),
    cosh: (u) => fn('sinh', u),
    tanh: (u) => div(N1, pow(fn('cosh', u), N2)),
    exp: (u) => pow(E, u),
  };
  const RULES = {
    sum: ['Summenregel', "(f \\pm g)' = f' \\pm g'"],
    factor: ['Faktorregel', "(c\\,f)' = c\\,f'"],
    prod: ['Produktregel', "(fg)' = f'g + fg'"],
    quot: ['Quotientenregel', "\\left(\\frac fg\\right)' = \\frac{f'g - fg'}{g^2}"],
    chain: ['Kettenregel', "(f \\circ g)'(x) = f'(g(x)) \\cdot g'(x)"],
    power: ['Potenzregel', "(x^a)' = a\\,x^{a-1}"],
    expo: ['Exponentialfunktion', "(e^x)' = e^x,\\quad (a^x)' = a^x \\ln a"],
    eln: ['Trick über e hoch ln', "u^v = e^{v \\ln u},\\quad (u^v)' = u^v\\left(v' \\ln u + v\\,\\frac{u'}{u}\\right)"],
    sin: ['Tabelle', "(\\sin x)' = \\cos x"],
    cos: ['Tabelle', "(\\cos x)' = -\\sin x"],
    tan: ['Tabelle', "(\\tan x)' = 1 + \\tan^2 x = \\frac{1}{\\cos^2 x}"],
    cot: ['Tabelle', "(\\cot x)' = -\\frac{1}{\\sin^2 x}"],
    ln: ['Tabelle', "(\\ln x)' = \\frac1x"],
    sqrt: ['Tabelle', "(\\sqrt x)' = \\frac{1}{2\\sqrt x}"],
    abs: ['Tabelle', "(\\lvert x\\rvert)' = \\frac{x}{\\lvert x\\rvert}\\ (x \\ne 0)"],
    arcsin: ['Tabelle', "(\\arcsin x)' = \\frac{1}{\\sqrt{1 - x^2}}"],
    arccos: ['Tabelle', "(\\arccos x)' = -\\frac{1}{\\sqrt{1 - x^2}}"],
    arctan: ['Tabelle', "(\\arctan x)' = \\frac{1}{1 + x^2}"],
    sinh: ['Tabelle', "(\\sinh x)' = \\cosh x"],
    cosh: ['Tabelle', "(\\cosh x)' = \\sinh x"],
    tanh: ['Tabelle', "(\\tanh x)' = \\frac{1}{\\cosh^2 x}"],
    exp: ['Tabelle', "(e^x)' = e^x"],
  };
  const trivialD = (n, v) => n.t === 'var' || n.t === 'num' || n.t === 'const' || (n.t === 'pow' && n.a.t === 'var' && !dependsOn(n.b, v)) || (n.t === 'mul' && n.a.t === 'num' && n.b.t === 'var');
  function derive(node, v, ctx) {
    if (!dependsOn(node, v)) return N0;
    const sub1 = ctx ? { rules: ctx.rules, steps: ctx.steps, depth: ctx.depth + 1 } : null;
    const d = (n) => derive(n, v, sub1);
    const use = (k) => { if (ctx) ctx.rules.add(k); };
    let idx = -1, res, label = '';
    if (ctx && ctx.depth <= 2 && ctx.steps.length < 14 && !trivialD(node, v)) { idx = ctx.steps.length; ctx.steps.push(null); }
    switch (node.t) {
      case 'var': res = N1; break;
      case 'neg': use('factor'); label = 'Faktorregel mit c = −1'; res = neg(d(node.a)); break;
      case 'add': use('sum'); label = 'Summenregel'; res = add(d(node.a), d(node.b)); break;
      case 'sub': use('sum'); label = 'Summenregel'; res = sub(d(node.a), d(node.b)); break;
      case 'mul': {
        const { a, b } = node;
        if (!dependsOn(a, v)) { use('factor'); label = 'Faktorregel'; res = mul(a, d(b)); }
        else if (!dependsOn(b, v)) { use('factor'); label = 'Faktorregel'; res = mul(d(a), b); }
        else { use('prod'); label = 'Produktregel'; res = add(mul(d(a), b), mul(a, d(b))); }
        break;
      }
      case 'div': {
        const { a, b } = node;
        if (!dependsOn(b, v)) { use('factor'); label = 'Faktorregel (Nenner konstant)'; res = div(d(a), b); }
        else { use('quot'); label = 'Quotientenregel'; res = div(sub(mul(d(a), b), mul(a, d(b))), pow(b, N2)); }
        break;
      }
      case 'pow': {
        const { a, b } = node;
        if (!dependsOn(b, v)) {
          use('power'); label = 'Potenzregel';
          if (a.t !== 'var') { use('chain'); label += ' und Kettenregel'; }
          res = mul(mul(b, pow(a, sub(b, N1))), d(a));
        } else if (!dependsOn(a, v)) {
          use('expo'); label = isE(a) ? 'e-Funktion' : 'Exponentialregel a^x = e^{x ln a}';
          if (b.t !== 'var') { use('chain'); label += ' und Kettenregel'; }
          res = mul(mul(node, fn('ln', a)), d(b));
        } else {
          use('eln'); use('chain'); use('prod');
          label = 'u^v = e^{v ln u}, dann Ketten- und Produktregel';
          res = mul(node, add(mul(d(b), fn('ln', a)), div(mul(b, d(a)), a)));
        }
        break;
      }
      case 'fn': {
        const D = FD[node.name];
        if (!D) throw new Error(`Die Funktion ${node.name} kann ich nicht ableiten.`);
        use(node.name);
        label = `Tabelle (${node.name})`;
        if (node.a.t !== 'var') { use('chain'); label = `Kettenregel, äußere Funktion ${node.name}`; }
        res = mul(D(node.a), d(node.a));
        break;
      }
      case 'fact': throw new Error('n! ist nur für ganze Zahlen definiert und hat keine Ableitung.');
      default: res = N0;
    }
    if (idx >= 0) ctx.steps[idx] = { label, node, res };
    return res;
  }
  /** Ableitung nach v mit Protokoll: { node, rules: [[Name, TeX]], steps: [{label, node, res}] }. */
  function deriveInfo(node, v = 'x') {
    const ctx = { rules: new Set(), steps: [], depth: 0 };
    const res = derive(simp(node), v, ctx);
    const order = ['sum', 'factor', 'prod', 'quot', 'chain', 'power', 'expo', 'eln'];
    const keys = [...ctx.rules].sort((a, b) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99));
    return { node: res, rules: keys.map((k) => RULES[k]).filter(Boolean), steps: ctx.steps.filter(Boolean) };
  }
  const D = (node, v = 'x') => derive(simp(node), v, null);
  /** k-te Ableitung (mit Größenwächter, damit nichts explodiert). */
  function nthDerivs(node, k, v = 'x', limit = 250000) {
    const out = [simp(node)];
    for (let i = 1; i <= k; i++) {
      const d = derive(out[i - 1], v, null);
      if (size(d) > limit) throw new Error(`Die ${i}. Ableitung wird zu groß für die symbolische Rechnung. Bitte kleineren Grad wählen.`);
      out.push(d);
    }
    return out;
  }

  // =====================================================================
  // LaTeX- und Textausgabe
  // =====================================================================
  function prec(n) {
    switch (n.t) {
      case 'add': case 'sub': return 1;
      case 'neg': return 2;
      case 'mul': return 3;
      case 'div': return 4;
      case 'pow': return 5;
      case 'fn': case 'fact': return 6;
      case 'num': return n.v < 0 ? 2 : isRat(n) && n.q !== 1 ? 4 : 7;
      default: return 7;
    }
  }
  const P = (s) => `\\left(${s}\\right)`;
  function numTex(n) { return isRat(n) ? ratTex(n.p, n.q) : fmtTex(n.v, 8); }
  const bareArg = (a) => a.t === 'var' || a.t === 'const' || (a.t === 'num' && prec(a) === 7);
  const argTex = (a) => (bareArg(a) ? ' ' + toTex(a) : P(toTex(a)));
  const TRIG = ['sin', 'cos', 'tan', 'cot', 'sinh', 'cosh', 'tanh'];
  function fnTex(name, a) {
    switch (name) {
      case 'sqrt': return `\\sqrt{${toTex(a)}}`;
      case 'abs': return `\\left\\lvert ${toTex(a)} \\right\\rvert`;
      case 'exp': return `e^{${toTex(a)}}`;
      case 'conj': return `\\overline{${toTex(a)}}`;
      case 're': return '\\operatorname{Re}' + P(toTex(a));
      case 'im': return '\\operatorname{Im}' + P(toTex(a));
      case 'arg': return '\\arg' + P(toTex(a));
      default: return `\\${name}` + argTex(a);
    }
  }
  function toTex(n) {
    switch (n.t) {
      case 'num': return numTex(n);
      case 'const': return n.name === 'pi' ? '\\pi' : n.name;
      case 'var': return n.name;
      case 'neg': return '-' + (prec(n.a) <= 2 ? P(toTex(n.a)) : toTex(n.a));
      case 'add': { const r = toTex(n.b); return toTex(n.a) + ' + ' + (r.startsWith('-') ? P(r) : r); }
      case 'sub': { const r = toTex(n.b); return toTex(n.a) + ' - ' + (prec(n.b) <= 2 || r.startsWith('-') ? P(r) : r); }
      case 'mul': {
        let l = toTex(n.a), r = toTex(n.b);
        if (prec(n.a) < 2) l = P(l);
        if (prec(n.b) < 3 || r.startsWith('-')) r = P(r);
        const dot = /^[0-9.]/.test(r) || n.a.t === 'div' || n.b.t === 'div' || (n.a.t === 'fn' && bareArg(n.a.a) && TRIG.concat(['ln', 'arcsin', 'arccos', 'arctan']).includes(n.a.name)) || (n.a.t === 'pow' && n.a.a.t === 'fn') || n.a.t === 'fact';
        return l + (dot ? ' \\cdot ' : n.a.t === 'num' ? '' : '\\,') + r;
      }
      case 'div': return `\\frac{${toTex(n.a)}}{${toTex(n.b)}}`;
      case 'pow': {
        const { a, b } = n;
        if (isRat(b) && b.p === 1 && b.q === 2) return `\\sqrt{${toTex(a)}}`;
        if (a.t === 'fn' && TRIG.includes(a.name) && isRat(b) && b.q === 1 && b.p > 0) return `\\${a.name}^{${b.p}}` + argTex(a.a);
        const bs = prec(a) < 7 ? P(toTex(a)) : toTex(a);
        return `${bs}^{${toTex(b)}}`;
      }
      case 'fn': return fnTex(n.name, n.a);
      case 'fact': return (prec(n.a) < 7 ? P(toTex(n.a)) : toTex(n.a)) + '!';
      default: return '?';
    }
  }
  function toStr(n) {
    const w = (m, cond) => (cond ? `(${toStr(m)})` : toStr(m));
    switch (n.t) {
      case 'num': return isRat(n) ? (n.q === 1 ? String(n.p) : `${n.p}/${n.q}`) : String(Number(n.v.toPrecision(12)));
      case 'const': return n.name;
      case 'var': return n.name;
      case 'neg': return '-' + w(n.a, prec(n.a) <= 2);
      case 'add': { const r = toStr(n.b); return toStr(n.a) + ' + ' + (r.startsWith('-') ? `(${r})` : r); }
      case 'sub': { const r = toStr(n.b); return toStr(n.a) + ' - ' + (prec(n.b) <= 2 || r.startsWith('-') ? `(${r})` : r); }
      case 'mul': return w(n.a, prec(n.a) < 2) + '*' + w(n.b, prec(n.b) < 3 || toStr(n.b).startsWith('-'));
      case 'div': return w(n.a, prec(n.a) < 3) + '/' + w(n.b, prec(n.b) < 5);
      case 'pow': return w(n.a, prec(n.a) < 7) + '^' + w(n.b, prec(n.b) < 7);
      case 'fn': return `${n.name}(${toStr(n.a)})`;
      case 'fact': return w(n.a, prec(n.a) < 7) + '!';
      default: return '?';
    }
  }

  // =====================================================================
  // Numerische Hilfen
  // =====================================================================
  const safe = (f) => (x) => { try { const y = f(x); return typeof y === 'number' ? y : NaN; } catch (e) { return NaN; } };
  function bisectRoot(f, a, b, maxIt = 200) {
    let fa = f(a);
    for (let i = 0; i < maxIt; i++) {
      const m = (a + b) / 2, fm = f(m);
      if (fm === 0 || m === a || m === b) return m;
      if (Math.sign(fm) === Math.sign(fa)) { a = m; fa = fm; } else b = m;
    }
    return (a + b) / 2;
  }
  function goldenMin(g, a, b, it = 80) {
    const r = (Math.sqrt(5) - 1) / 2;
    let c = b - r * (b - a), d = a + r * (b - a), gc = g(c), gd = g(d);
    for (let i = 0; i < it; i++) {
      if (gc < gd) { b = d; d = c; gd = gc; c = b - r * (b - a); gc = g(c); }
      else { a = c; c = d; gc = gd; d = a + r * (b - a); gd = g(d); }
    }
    return (a + b) / 2;
  }
  /** Nullstellen auf [a, b]: Vorzeichenwechsel (Polstellen ausgeschlossen) und Berührstellen. */
  function findZeros(f0, a, b, n = 1500) {
    const f = safe(f0);
    const xs = [], ys = [];
    for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; xs.push(x); ys.push(f(x)); }
    const fin = ys.filter(Number.isFinite).map(Math.abs);
    const scale = fin.length ? Math.max(...fin, 1e-300) : 1;
    const roots = [];
    const push = (r) => { if (!roots.some((s) => Math.abs(s - r) < (b - a) * 1e-6)) roots.push(r); };
    for (let i = 0; i <= n; i++) {
      if (ys[i] === 0) { push(xs[i]); continue; }
      if (i < n && Number.isFinite(ys[i]) && Number.isFinite(ys[i + 1]) && ys[i + 1] !== 0 && Math.sign(ys[i]) !== Math.sign(ys[i + 1])) {
        const r = bisectRoot(f, xs[i], xs[i + 1]);
        const fr = Math.abs(f(r));
        if (fr <= 1e-6 * (1 + Math.max(Math.abs(ys[i]), Math.abs(ys[i + 1])))) push(r);
      }
      if (i > 0 && i < n && [ys[i - 1], ys[i], ys[i + 1]].every(Number.isFinite)) {
        const yi = Math.abs(ys[i]);
        if (yi <= Math.abs(ys[i - 1]) && yi <= Math.abs(ys[i + 1]) && Math.sign(ys[i - 1]) === Math.sign(ys[i + 1]) && Math.sign(ys[i]) === Math.sign(ys[i - 1]) && yi < 1e-2 * scale) {
          const r = goldenMin((x) => Math.abs(f(x)), xs[i - 1], xs[i + 1]);
          if (Math.abs(f(r)) < 1e-10 * (1 + scale)) push(r);
        }
      }
    }
    return roots.sort((p, q) => p - q);
  }
  /** Tanh-sinh-Quadratur (doppelt exponentiell): sehr genau, verträgt Randsingularitäten. */
  function tanhSinh(f0, a, b, tol = 1e-13) {
    const f = safe(f0);
    const c = (a + b) / 2, d = (b - a) / 2;
    if (d === 0) return { value: 0, err: 0 };
    let h = 1, prev = NaN, est = NaN;
    const term = (t) => {
      const u = Math.PI / 2 * Math.sinh(t), ch = Math.cosh(u);
      const x = Math.tanh(u), w = (Math.PI / 2) * Math.cosh(t) / (ch * ch);
      if (!(w > 1e-300)) return 0;
      const xx = c + d * x;
      if (xx <= a || xx >= b) return 0;
      const y = f(xx);
      return Number.isFinite(y) ? y * w : NaN;
    };
    let sum = term(0);
    for (let k = 1; k <= 4.5 / h; k++) sum += term(k * h) + term(-k * h);
    est = d * h * sum;
    for (let level = 1; level <= 9; level++) {
      h /= 2;
      let s2 = 0;
      for (let k = 1; k * h <= 4.5; k += 2) s2 += term(k * h) + term(-k * h);
      sum += s2;
      prev = est;
      est = d * h * sum;
      if (Number.isNaN(est)) return { value: NaN, err: Infinity };
      if (level >= 3 && Math.abs(est - prev) <= tol * Math.max(1, Math.abs(est))) break;
    }
    return { value: est, err: Math.abs(est - prev) };
  }

  // =====================================================================
  // SVG-Plotter
  // =====================================================================
  let svgCount = 0;
  const xesc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function niceStep(span, n) {
    const raw = span / n, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p;
    return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
  }
  function tickLabel(v, step) {
    if (Math.abs(v) < step * 1e-6) return '0';
    let s;
    if (Math.abs(v) >= 1e5 || step < 1e-4) s = v.toExponential(1);
    else s = v.toFixed(Math.max(0, Math.min(6, -Math.floor(Math.log10(step) + 1e-9))));
    return s.replace('-', '−');
  }
  const COLORS = ['var(--accent)', 'var(--info)', 'var(--ok)', 'var(--warn)', 'var(--bad)'];
  /** Koordinatenrahmen mit Gitter und Achsen. o: {xmin, xmax, ymin, ymax, W, H, equal, label} */
  function makeFrame(o) {
    const W = o.W || 640, H = o.H || 320, L = 48, Rm = 12, T = 10, B = 26;
    let { xmin, xmax, ymin, ymax } = o;
    if (!(xmax > xmin)) { xmin -= 1; xmax += 1; }
    if (!(ymax > ymin)) { ymin -= 1; ymax += 1; }
    if (o.equal) {
      const sx = (xmax - xmin) / (W - L - Rm), sy = (ymax - ymin) / (H - T - B);
      if (sx > sy) { const c = (ymin + ymax) / 2, hh = sx * (H - T - B) / 2; ymin = c - hh; ymax = c + hh; }
      else { const c = (xmin + xmax) / 2, ww = sy * (W - L - Rm) / 2; xmin = c - ww; xmax = c + ww; }
    }
    const X = (x) => L + (x - xmin) / (xmax - xmin) * (W - L - Rm);
    const Y = (y) => T + (ymax - y) / (ymax - ymin) * (H - T - B);
    const id = 'ana-clip-' + (++svgCount);
    const back = [], fg = [], top = [];
    const sx = niceStep(xmax - xmin, o.xticks || 8), sy = niceStep(ymax - ymin, o.yticks || 6);
    for (let i = Math.ceil(xmin / sx), c = 0; i * sx <= xmax + sx * 1e-9 && c < 80; i++, c++) {
      const v = i * sx, px = X(v).toFixed(1);
      back.push(`<line x1="${px}" y1="${T}" x2="${px}" y2="${H - B}" stroke="var(--line)" stroke-width="1" fill="none"/>`);
      top.push(`<text x="${px}" y="${H - B + 15}" text-anchor="middle" font-size="11" fill="var(--muted)" style="font-family: var(--mono)">${tickLabel(v, sx)}</text>`);
    }
    for (let i = Math.ceil(ymin / sy), c = 0; i * sy <= ymax + sy * 1e-9 && c < 80; i++, c++) {
      const v = i * sy, py = Y(v).toFixed(1);
      back.push(`<line x1="${L}" y1="${py}" x2="${W - Rm}" y2="${py}" stroke="var(--line)" stroke-width="1" fill="none"/>`);
      top.push(`<text x="${L - 5}" y="${(+py + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="var(--muted)" style="font-family: var(--mono)">${tickLabel(v, sy)}</text>`);
    }
    if (ymin < 0 && ymax > 0) back.push(`<line x1="${L}" y1="${Y(0).toFixed(1)}" x2="${W - Rm}" y2="${Y(0).toFixed(1)}" stroke="var(--muted)" stroke-width="1.2" fill="none"/>`);
    if (xmin < 0 && xmax > 0) back.push(`<line x1="${X(0).toFixed(1)}" y1="${T}" x2="${X(0).toFixed(1)}" y2="${H - B}" stroke="var(--muted)" stroke-width="1.2" fill="none"/>`);
    const fr = {
      X, Y, xmin, xmax, ymin, ymax, W, H,
      add: (s) => fg.push(s),
      addTop: (s) => top.push(s),
      svg: (label) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="max-width:100%;height:auto" role="img" aria-label="${xesc(label || o.label || 'Diagramm')}">`
        + `<defs><clipPath id="${id}"><rect x="${L}" y="${T}" width="${W - L - Rm}" height="${H - T - B}" fill="none"/></clipPath></defs>`
        + `<rect x="0" y="0" width="${W}" height="${H}" fill="var(--surface)"/>`
        + back.join('') + `<g clip-path="url(#${id})">${fg.join('')}</g>`
        + `<rect x="${L}" y="${T}" width="${W - L - Rm}" height="${H - T - B}" fill="none" stroke="var(--line)" stroke-width="1"/>`
        + top.join('') + '</svg>',
    };
    return fr;
  }
  function curve(fr, f0, o = {}) {
    const f = safe(f0);
    const n = o.samples || 700, span = fr.ymax - fr.ymin, lo = fr.ymin - 2 * span, hi = fr.ymax + 2 * span;
    const a = o.from != null ? o.from : fr.xmin, b = o.to != null ? o.to : fr.xmax;
    let d = '', pen = false, prev = null;
    for (let i = 0; i <= n; i++) {
      const x = a + (b - a) * i / n, y = f(x);
      if (!Number.isFinite(y) || y < lo || y > hi) { pen = false; prev = null; continue; }
      if (pen && prev !== null && Math.abs(y - prev) > 1.5 * span) pen = false;
      d += (pen ? 'L' : 'M') + fr.X(x).toFixed(1) + ' ' + fr.Y(y).toFixed(1);
      pen = true; prev = y;
    }
    if (d) fr.add(`<path d="${d}" fill="none" stroke="${o.color || COLORS[0]}" stroke-width="${o.width || 2}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''} stroke-linejoin="round" stroke-linecap="round"/>`);
  }
  const dot = (fr, x, y, color = COLORS[0], r = 3.5) => { if (Number.isFinite(x) && Number.isFinite(y)) fr.add(`<circle cx="${fr.X(x).toFixed(1)}" cy="${fr.Y(y).toFixed(1)}" r="${r}" fill="${color}" stroke="var(--surface)" stroke-width="1"/>`); };
  const seg = (fr, x1, y1, x2, y2, color = 'var(--muted)', w = 1.5, dash) => { if ([x1, y1, x2, y2].every(Number.isFinite)) fr.add(`<line x1="${fr.X(x1).toFixed(1)}" y1="${fr.Y(y1).toFixed(1)}" x2="${fr.X(x2).toFixed(1)}" y2="${fr.Y(y2).toFixed(1)}" stroke="${color}" stroke-width="${w}" fill="none"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`); };
  const box = (fr, x1, y1, x2, y2, color = 'var(--accent)', op = 0.15, stroke) => {
    if (![x1, y1, x2, y2].every(Number.isFinite)) return;
    const X1 = fr.X(Math.min(x1, x2)), X2 = fr.X(Math.max(x1, x2)), Y1 = fr.Y(Math.max(y1, y2)), Y2 = fr.Y(Math.min(y1, y2));
    fr.add(`<rect x="${X1.toFixed(1)}" y="${Y1.toFixed(1)}" width="${Math.max(0, X2 - X1).toFixed(1)}" height="${Math.max(0, Y2 - Y1).toFixed(1)}" fill="${color}" fill-opacity="${op}"${stroke ? ` stroke="${stroke}" stroke-width="1"` : ''}/>`);
  };
  const poly = (fr, pts, color, op = 0.15, stroke) => {
    const ok = pts.filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]));
    if (ok.length < 3) return;
    fr.add(`<polygon points="${ok.map((p) => fr.X(p[0]).toFixed(1) + ',' + fr.Y(p[1]).toFixed(1)).join(' ')}" fill="${color}" fill-opacity="${op}"${stroke ? ` stroke="${stroke}" stroke-width="1"` : ''}/>`);
  };
  const label = (fr, x, y, text, color = 'var(--ink)', dx = 6, dy = -6, anchor = 'start') => { if (Number.isFinite(x) && Number.isFinite(y)) fr.addTop(`<text x="${(fr.X(x) + dx).toFixed(1)}" y="${(fr.Y(y) + dy).toFixed(1)}" font-size="12" text-anchor="${anchor}" fill="${color}" style="font-family: var(--mono)">${xesc(text)}</text>`); };
  /** y-Bereich automatisch, robust gegen Polstellen (Ausreißer werden abgeschnitten). */
  function autoRange(fs, a, b, o = {}) {
    const vals = [];
    for (const f0 of fs) { const f = safe(f0); for (let i = 0; i <= 400; i++) { const y = f(a + (b - a) * i / 400); if (Number.isFinite(y)) vals.push(y); } }
    if (o.extra) for (const v of o.extra) if (Number.isFinite(v)) vals.push(v);
    if (!vals.length) return [-1, 1];
    vals.sort((p, q) => p - q);
    const qt = (t) => vals[Math.min(vals.length - 1, Math.max(0, Math.round(t * (vals.length - 1))))];
    let lo = vals[0], hi = vals[vals.length - 1];
    const lo2 = qt(0.04), hi2 = qt(0.96);
    if (hi - lo > 6 * Math.max(hi2 - lo2, 1e-12)) { lo = Math.min(lo2, ...(o.extra || []).filter(Number.isFinite)); hi = Math.max(hi2, ...(o.extra || []).filter(Number.isFinite)); }
    if (o.zero !== false) { if (lo > 0 && lo < (hi - lo) * 0.6) lo = 0; if (hi < 0 && -hi < (hi - lo) * 0.6) hi = 0; }
    if (hi - lo < 1e-9 * Math.max(1, Math.abs(hi))) { const c = (hi + lo) / 2, w = Math.max(1, Math.abs(c) * 0.1); lo = c - w; hi = c + w; }
    const m = (hi - lo) * 0.08;
    return [lo - m, hi + m];
  }
  /** Plot mehrerer Funktionen auf [a, b]. series: [{f, color, dash, width}] */
  function plotFunctions(series, a, b, o = {}) {
    const [ylo, yhi] = o.yr || autoRange(series.map((s) => s.f), a, b, { extra: o.extra });
    const fr = makeFrame({ xmin: a, xmax: b, ymin: ylo, ymax: yhi, W: o.W, H: o.H });
    if (o.before) o.before(fr);
    series.forEach((s, i) => curve(fr, s.f, { color: s.color || COLORS[i % COLORS.length], dash: s.dash, width: s.width }));
    if (o.after) o.after(fr);
    return fr.svg(o.label);
  }

  Object.assign(LOGIC, {
    fmt, fmtTex, ratGuess, niceValue, niceTex, mkNum, parse, compile, fun1, evalNum, simp, neg, add, sub, mul, div, pow, fn, eq,
    derive, deriveInfo, D, nthDerivs, toTex, toStr, size, dependsOn, factorial, findZeros, bisectRoot, tanhSinh,
    makeFrame, curve, autoRange, plotFunctions,
  });

  // =====================================================================
  // Browser: gemeinsame UI-Bausteine
  // =====================================================================
  const ri = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  function mkUI(api) {
    const { h, tex } = api;
    const U = {
      h,
      T: (s, d) => h('span', { html: tex(s, d) }),
      inp: (id, value, o = {}) => { const el = h('input', Object.assign({ type: 'text', id, value, class: 'mono', autocomplete: 'off', spellcheck: 'false', autocapitalize: 'off' }, o)); el.value = value; return el; },
      sel: (id, opts, val) => { const el = h('select', { id }, opts.map(([v, l]) => h('option', { value: v, selected: String(v) === String(val) }, l))); el.value = String(val); return el; },
      fld: (lab, el) => h('label', { class: 'field' }, lab, el),
      btn: (lab, onclick, cls = 'btn') => h('button', { type: 'button', class: cls, onclick }, lab),
      err: (e) => h('p', { class: 'bad', style: { margin: 0 } }, e && e.message ? e.message : String(e)),
      sub: (t) => h('h3', { style: { margin: '8px 0 0', fontSize: '15.5px' } }, t),
      li: (...k) => h('li', null, ...k),
      b: (t) => h('b', null, t),
      p: (...k) => h('p', { style: { margin: 0 } }, ...k),
      note: (...k) => h('p', { class: 'note', style: { margin: 0 } }, ...k),
      svg: (s) => h('div', { class: 'svgwrap', html: s }),
      col: (...k) => h('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } }, ...k),
      table: (head, rows) => h('div', { style: { overflowX: 'auto', maxWidth: '100%' } }, h('table', { class: 'grid' },
        head ? h('thead', null, h('tr', null, head.map((x) => h('th', null, x)))) : null,
        h('tbody', null, rows.map((r) => h('tr', r.hl ? { class: 'hl' } : null, (r.cells || r).map((c) => (c && c.td ? h('td', c.td, c.v) : h('td', { class: 'mono' }, c)))))))),
      legend: (items) => h('div', { class: 'row note', style: { gap: '4px 16px' } }, items.map(([t, c, dash]) => h('span', { style: { color: c } }, dash ? '╌╌ ' : '━━ ', h('span', { style: { color: 'var(--ink)' } }, t)))),
      askBtn: () => document.createTextNode(''),
      /** Schritt aus Teilen: Strings = Text, {tex, d} = Formel */
      parts: (ps) => ps.map((p) => (typeof p === 'string' ? p : h('span', { html: tex(p.tex, p.d) }))),
    };
    return U;
  }
  /** Teile → Text. */
  const partsText = (ps) => ps.map((p) => (typeof p === 'string' ? p : ` $${p.tex}$ `)).join('').replace(/\s+/g, ' ').trim();
  const TX = (t, d) => ({ tex: t, d });

  // =====================================================================
  // 1 Komplexe Zahlen (ana-1)
  // =====================================================================
  const CX = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1]],
    mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
    div(a, b) {
      const d = b[0] * b[0] + b[1] * b[1];
      if (d === 0) throw new Error('Division durch 0: Der Nenner ist 0.');
      return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
    },
    abs: (a) => Math.hypot(a[0], a[1]),
    arg: (a) => Math.atan2(a[1] + 0, a[0] + 0),
    exp: (a) => { const r = Math.exp(a[0]); return [r * Math.cos(a[1]), r * Math.sin(a[1])]; },
    log(a) { if (a[0] === 0 && a[1] === 0) throw new Error('ln(0) ist nicht definiert.'); return [Math.log(CX.abs(a)), CX.arg(a)]; },
    powInt(a, n) {
      let r = [1, 0], b = a, k = Math.abs(n);
      while (k) { if (k & 1) r = CX.mul(r, b); b = CX.mul(b, b); k = Math.floor(k / 2); }
      return n < 0 ? CX.div([1, 0], r) : r;
    },
    pow(a, b) {
      if (b[1] === 0 && Number.isInteger(b[0]) && Math.abs(b[0]) <= 100000) return CX.powInt(a, b[0]);
      if (a[0] === 0 && a[1] === 0) return [0, 0];
      return CX.exp(CX.mul(b, CX.log(a)));
    },
  };
  /** Komplexen Term auswerten (i, e, pi, + − * / ^, exp, ln, sqrt, sin, cos, abs, conj, re, im, arg). */
  function cEval(n) {
    switch (n.t) {
      case 'num': return [n.v, 0];
      case 'const': return n.name === 'i' ? [0, 1] : [n.name === 'pi' ? Math.PI : Math.E, 0];
      case 'neg': { const a = cEval(n.a); return [-a[0], -a[1]]; }
      case 'add': return CX.add(cEval(n.a), cEval(n.b));
      case 'sub': return CX.sub(cEval(n.a), cEval(n.b));
      case 'mul': return CX.mul(cEval(n.a), cEval(n.b));
      case 'div': return CX.div(cEval(n.a), cEval(n.b));
      case 'pow': return CX.pow(cEval(n.a), cEval(n.b));
      case 'fn': {
        const a = cEval(n.a);
        switch (n.name) {
          case 'exp': return CX.exp(a);
          case 'ln': return CX.log(a);
          case 'sqrt': { const r = Math.sqrt(CX.abs(a)), p = CX.arg(a) / 2; return [r * Math.cos(p), r * Math.sin(p)]; }
          case 'sin': return [Math.sin(a[0]) * Math.cosh(a[1]), Math.cos(a[0]) * Math.sinh(a[1])];
          case 'cos': return [Math.cos(a[0]) * Math.cosh(a[1]), -Math.sin(a[0]) * Math.sinh(a[1])];
          case 'abs': return [CX.abs(a), 0];
          case 'conj': return [a[0], -a[1]];
          case 're': return [a[0], 0];
          case 'im': return [a[1], 0];
          case 'arg': return [CX.arg(a), 0];
          default: throw new Error(`Die Funktion ${n.name} gibt es hier nicht.`);
        }
      }
      case 'fact': throw new Error('! ist für komplexe Zahlen nicht vorgesehen.');
      default: throw new Error('Unbekannter Ausdruck.');
    }
  }
  function cClean(z) {
    const s = Math.max(Math.abs(z[0]), Math.abs(z[1]));
    const c = (v) => (Math.abs(v) <= 1e-12 * s || Math.abs(v) < 1e-15 ? 0 : v);
    return [c(z[0]), c(z[1])];
  }
  function parseC(src, name = 'z') {
    const s = String(src).trim();
    if (!s) throw new Error(`${name}: Bitte eine komplexe Zahl eingeben, z. B. 1 + i*sqrt(3) oder 2*e^(i*pi/4).`);
    let z;
    try { z = cEval(parse(s, { vars: [], complex: true })); } catch (e) { throw new Error(`${name}: ${e.message}`); }
    if (!Number.isFinite(z[0]) || !Number.isFinite(z[1])) throw new Error(`${name} ist nicht endlich.`);
    return cClean(z);
  }
  function cTex(z) {
    const [a, b] = cClean(z);
    if (b === 0) return niceTex(a);
    const bt = niceTex(Math.abs(b));
    const im = bt === '1' ? 'i' : /^\\sqrt|^\\pi|^\\ln|^e$/.test(bt) || /^\d+\\sqrt/.test(bt) ? `i\\,${bt}` : `${bt}\\,i`;
    if (a === 0) return (b < 0 ? '-' : '') + im;
    return `${niceTex(a)} ${b < 0 ? '-' : '+'} ${im}`;
  }
  const cStr = (z) => { const [a, b] = cClean(z); return b === 0 ? fmt(a) : a === 0 ? `${fmt(b)}i` : `${fmt(a)} ${b < 0 ? '−' : '+'} ${fmt(Math.abs(b))}i`; };
  /** Winkel auf (−π, π] bringen. */
  const normArg = (p) => { let q = p % (2 * Math.PI); if (q <= -Math.PI) q += 2 * Math.PI; if (q > Math.PI) q -= 2 * Math.PI; return Math.abs(q) < 1e-14 ? 0 : q; };
  const angTex = (p) => niceTex(p);
  function polarTex(z) {
    const r = CX.abs(z);
    if (r === 0) return '0';
    const p = normArg(CX.arg(z));
    const rt = niceTex(r);
    if (p === 0) return rt;
    return `${rt === '1' ? '' : rt + '\\,'}e^{i ${p < 0 ? '\\left(' + angTex(p) + '\\right)' : angTex(p)}}`;
  }
  /** Rechnung mit Schritten. op ∈ add, sub, mul, div, pow, roots */
  function complexCalc(z, w, op, n) {
    const [a, b] = z, [c, d] = w;
    const steps = [];
    const r1 = CX.abs(z), p1 = CX.arg(z), r2 = CX.abs(w), p2 = CX.arg(w);
    let res = null, roots = null, opTex = '';
    const Z = cTex(z), W = cTex(w);
    if (op === 'add' || op === 'sub') {
      const s = op === 'add' ? '+' : '-';
      res = op === 'add' ? CX.add(z, w) : CX.sub(z, w);
      opTex = `z ${s} w`;
      steps.push([`Real- und Imaginärteile getrennt ${op === 'add' ? 'addieren' : 'subtrahieren'}: `, TX(`(${Z}) ${s} (${W}) = (${niceTex(a)} ${s} ${P(niceTex(c))}) + (${niceTex(b)} ${s} ${P(niceTex(d))})\\,i = ${cTex(res)}`)]);
      steps.push([`Geometrisch: Vektoraddition in der Gaußschen Ebene${op === 'sub' ? ' (mit −w)' : ''}.`]);
    } else if (op === 'mul') {
      res = CX.mul(z, w);
      opTex = 'z \\cdot w';
      steps.push(['Kartesisch ausmultiplizieren mit ', TX('i^2 = -1'), ': ', TX(`(${Z})(${W}) = (ac - bd) + (ad + bc)\\,i = (${fmtTex(a * c)} - ${P(fmtTex(b * d))}) + (${fmtTex(a * d)} + ${P(fmtTex(b * c))})\\,i = ${cTex(res)}`)]);
      if (r1 && r2) steps.push(['Polarform (Satz): Beträge multiplizieren, Winkel addieren: ', TX(`${polarTex(z)} \\cdot ${polarTex(w)} = ${niceTex(r1 * r2)}\\, e^{i(${angTex(p1)} + ${P(angTex(p2))})} = ${polarTex(cClean(res))}`), Math.abs(p1 + p2) > Math.PI + 1e-12 ? ' (Winkel wieder auf (−π, π] gebracht)' : '']);
    } else if (op === 'div') {
      if (c === 0 && d === 0) throw new Error('Division durch 0: w ist 0.');
      res = CX.div(z, w);
      opTex = '\\frac{z}{w}';
      const wb = [c, -d], num = cClean(CX.mul(z, wb)), den = c * c + d * d;
      steps.push(['Mit dem Konjugierten des Nenners erweitern, ', TX(`\\bar w = ${cTex(wb)}`), ': ', TX(`\\frac{${Z}}{${W}} = \\frac{(${Z})(${cTex(wb)})}{(${W})(${cTex(wb)})} = \\frac{${cTex(num)}}{${niceTex(den)}} = ${cTex(res)}`, true)]);
      steps.push(['Im Nenner steht ', TX(`w\\bar w = \\lvert w\\rvert^2 = ${P(niceTex(c))}^2 + ${P(niceTex(d))}^2 = ${niceTex(den)}`), ', eine reelle Zahl.']);
      if (r1) steps.push(['Polarform: Beträge dividieren, Winkel subtrahieren: ', TX(`\\left\\lvert \\frac zw\\right\\rvert = ${niceTex(r1 / r2)},\\ \\arg = ${angTex(p1)} - ${P(angTex(p2))} \\Rightarrow ${polarTex(cClean(res))}`)]);
    } else if (op === 'pow') {
      if (!Number.isInteger(n) || Math.abs(n) > 1000) throw new Error('n muss eine ganze Zahl zwischen −1000 und 1000 sein.');
      if (r1 === 0 && n <= 0) throw new Error('0 hoch einer Zahl ≤ 0 ist nicht definiert.');
      res = CX.powInt(z, n);
      opTex = `z^{${n}}`;
      if (r1 === 0) steps.push(['Jede positive Potenz von 0 ist 0.']);
      else {
        steps.push(['De Moivre: ', TX(`z^{${n}} = r^{${n}}\\, e^{i \\cdot ${n}\\varphi} = ${niceTex(Math.pow(r1, n))}\\, e^{i \\cdot ${P(angTex(n * p1))}}`)]);
        if (Math.abs(n * p1) > Math.PI + 1e-12) steps.push(['Winkel um Vielfache von ', TX('2\\pi'), ' reduzieren: ', TX(`${angTex(n * p1)} \\equiv ${angTex(normArg(n * p1))} \\pmod{2\\pi}`), '.']);
        steps.push(['Zurück in kartesische Form: ', TX(`${polarTex(cClean(res))} = ${cTex(res)}`)]);
      }
    } else if (op === 'roots') {
      if (!Number.isInteger(n) || n < 1 || n > 24) throw new Error('n muss eine ganze Zahl von 1 bis 24 sein.');
      if (r1 === 0) throw new Error('z = 0 hat nur die Wurzel 0. Bitte z ≠ 0 wählen.');
      opTex = `z_k^{${n}} = z`;
      const rho = Math.pow(r1, 1 / n);
      roots = [];
      for (let k = 0; k < n; k++) { const ph = (p1 + 2 * k * Math.PI) / n; roots.push({ k, ph, z: cClean([rho * Math.cos(ph), rho * Math.sin(ph)]) }); }
      steps.push(['Gesucht sind alle Lösungen von ', TX(`z_k^{${n}} = z`), ' mit ', TX(`z = ${polarTex(z)}`), ', also ', TX(`\\rho = ${niceTex(r1)},\\ \\psi = ${angTex(p1)}`), '.']);
      steps.push(['Formel aus dem Stoff: ', TX(`z_k = \\sqrt[${n}]{\\rho}\\; e^{i(\\psi + 2k\\pi)/${n}},\\ k = 0, \\dots, ${n - 1}`), ' mit ', TX(`\\sqrt[${n}]{${niceTex(r1)}} = ${niceTex(rho)}`), '.']);
      steps.push([`Die ${n} Wurzeln liegen als regelmäßiges ${n}-Eck auf dem Kreis mit Radius ${fmt(rho)}; benachbarte Winkel unterscheiden sich um `, TX(`2\\pi/${n}`), '.']);
      steps.push(['Probe für ', TX('z_0'), ': ', TX(`z_0^{${n}} = ${cTex(cClean(CX.powInt(roots[0].z, n)))}`), '.']);
    } else throw new Error('Unbekannte Rechenart.');
    if (res) res = cClean(res);
    return { res, roots, steps, opTex };
  }
  function complexInfo(z) {
    const r = CX.abs(z), p = CX.arg(z);
    const out = [];
    out.push([TX(`\\operatorname{Re} z = ${niceTex(z[0])},\\ \\operatorname{Im} z = ${niceTex(z[1])},\\ \\bar z = ${cTex([z[0], -z[1]])},\\ \\lvert z\\rvert = \\sqrt{${P(niceTex(z[0]))}^2 + ${P(niceTex(z[1]))}^2} = ${niceTex(r)}`)]);
    if (r > 0) {
      const q = z[1] === 0 ? 'auf der reellen Achse' : z[0] === 0 ? 'auf der imaginären Achse' : z[0] > 0 ? (z[1] > 0 ? 'im 1. Quadranten' : 'im 4. Quadranten') : (z[1] > 0 ? 'im 2. Quadranten' : 'im 3. Quadranten');
      const st = ['Winkel: ', TX(`\\varphi = \\arg z = ${angTex(p)}`)];
      if (p < 0) st.push(' (gleichwertig ', TX(angTex(p + 2 * Math.PI)), ')');
      st.push(`; z liegt ${q}.`);
      out.push(st);
      if (z[0] < 0 && z[1] !== 0) out.push(['Achtung Quadrant: ', TX(`\\arctan(b/a) = ${angTex(Math.atan(z[1] / z[0]))}`), ' liegt im falschen Quadranten; richtig ist ', TX(`\\varphi = \\arctan(b/a) \\pm \\pi = ${angTex(p)}`), '.']);
      out.push(['Polarform: ', TX(`z = ${polarTex(z)} = ${niceTex(r)}\\left(\\cos ${P(angTex(p))} + i \\sin ${P(angTex(p))}\\right)`)]);
    }
    return out;
  }
  function complexPlot(pts, circle) {
    const m = Math.max(1, ...pts.map((p) => Math.max(Math.abs(p.z[0]), Math.abs(p.z[1]))), circle || 0) * 1.3;
    const fr = makeFrame({ xmin: -m, xmax: m, ymin: -m, ymax: m, W: 460, H: 380, equal: true, label: 'Gaußsche Zahlenebene' });
    if (circle) fr.add(`<circle cx="${fr.X(0).toFixed(1)}" cy="${fr.Y(0).toFixed(1)}" r="${(fr.X(circle) - fr.X(0)).toFixed(1)}" fill="none" stroke="var(--muted)" stroke-width="1" stroke-dasharray="4 4"/>`);
    const ring = pts.filter((p) => p.ring);
    if (ring.length >= 3) poly(fr, ring.map((p) => p.z), 'var(--ok)', 0.1, 'var(--ok)');
    else if (ring.length === 2) seg(fr, ring[0].z[0], ring[0].z[1], ring[1].z[0], ring[1].z[1], 'var(--ok)', 1.5);
    for (const p of pts) {
      if (p.arrow) seg(fr, 0, 0, p.z[0], p.z[1], p.color, 2);
      dot(fr, p.z[0], p.z[1], p.color, 4.5);
      label(fr, p.z[0], p.z[1], p.label, p.color, p.z[0] < 0 ? -6 : 6, p.z[1] < 0 ? 16 : -7, p.z[0] < 0 ? 'end' : 'start');
    }
    fr.addTop(`<text x="${fr.W - 18}" y="${(fr.Y(0) - 6).toFixed(1)}" font-size="11" text-anchor="end" fill="var(--muted)" style="font-family: var(--mono)">Re</text>`);
    fr.addTop(`<text x="${(fr.X(0) + 6).toFixed(1)}" y="24" font-size="11" fill="var(--muted)" style="font-family: var(--mono)">Im</text>`);
    return fr.svg();
  }
  Object.assign(LOGIC, { CX, cEval, parseC, cTex, polarTex, complexCalc, normArg });

  reg('ana-komplex', {
    title: 'Komplexe Zahlen',
    blurb: 'Kartesische und Polarform, Grundrechenarten mit Rechenweg, Potenzen nach de Moivre und n-te Wurzeln in der Gaußschen Ebene.',
    sections: ['ana-1'],
    mount(root, api) {
      const U = mkUI(api), { h } = api;
      const zIn = U.inp('ana-cx-z', '1 + i*sqrt(3)', { style: { minWidth: '13em' } });
      const wIn = U.inp('ana-cx-w', '1 - i', { style: { minWidth: '10em' } });
      const OPS = [['mul', 'z · w'], ['div', 'z / w'], ['add', 'z + w'], ['sub', 'z − w'], ['pow', 'zⁿ (de Moivre)'], ['roots', 'n-te Wurzeln von z']];
      const op = U.sel('ana-cx-op', OPS, 'pow');
      const nIn = U.inp('ana-cx-n', '6', { style: { width: '5em' } });
      const out = h('div', { class: 'out' });
      let ctx = '';
      const render = () => {
        try {
          const o = OPS.some(([v]) => v === op.value) ? op.value : 'pow';
          const z = parseC(zIn.value, 'z');
          const needW = ['add', 'sub', 'mul', 'div'].includes(o);
          const w = needW ? parseC(wIn.value, 'w') : [0, 0];
          const n = ['pow', 'roots'].includes(o) ? Math.round(evalNum(nIn.value, 'n')) : 0;
          const r = complexCalc(z, w, o, n);
          const info = complexInfo(z);
          const ol = h('ol', { class: 'steps' }, [...info, ...r.steps].map((s) => U.li(...U.parts(s))));
          let head, pts;
          if (r.roots) {
            head = U.p(U.T(`z_k = ${niceTex(Math.pow(CX.abs(z), 1 / n))}\\, e^{i(${angTex(CX.arg(z))} + 2k\\pi)/${n}},\\quad k = 0, \\dots, ${n - 1}`, true));
            pts = [{ z, color: 'var(--accent)', label: 'z', arrow: true }, ...r.roots.map((q) => ({ z: q.z, color: 'var(--ok)', label: 'z' + q.k, ring: true }))];
          } else {
            head = U.p(U.T(`${r.opTex} = ${cTex(r.res)}${CX.abs(r.res) ? ' = ' + polarTex(r.res) : ''}`, true));
            pts = [{ z, color: 'var(--accent)', label: 'z', arrow: true }];
            if (needW) pts.push({ z: w, color: 'var(--info)', label: 'w', arrow: true });
            pts.push({ z: r.res, color: 'var(--ok)', label: o === 'pow' ? 'z^' + n : 'Ergebnis', arrow: true });
          }
          const tbl = r.roots ? U.table(['k', 'Winkel', 'z_k kartesisch', 'z_k polar'], r.roots.map((q) => [String(q.k), U.T(angTex(q.ph)), U.T(cTex(q.z)), U.T(polarTex(q.z))])) : null;
          out.replaceChildren(U.col(head, ol, tbl, U.svg(complexPlot(pts, r.roots ? Math.pow(CX.abs(z), 1 / n) : 0)),
            U.legend([['z', 'var(--accent)'], ...(needW ? [['w', 'var(--info)']] : []), [r.roots ? 'Wurzeln z_k' : 'Ergebnis', 'var(--ok)']])));
          ctx = `Komplexe Zahlen: z = ${zIn.value}${needW ? `, w = ${wIn.value}` : ''}, Rechnung: ${OPS.find(([v]) => v === o)[1]}${n ? ' mit n = ' + n : ''}.\n`
            + (r.roots ? `Wurzeln: ${r.roots.map((q) => `z_${q.k} = ${cStr(q.z)}`).join('; ')}` : `Ergebnis: ${cStr(r.res)}`)
            + '\nSchritte:\n' + [...info, ...r.steps].map(partsText).join('\n');
        } catch (e) { out.replaceChildren(U.err(e)); ctx = `Komplexe Zahlen: Eingabe z = ${zIn.value}, w = ${wIn.value}; Fehler: ${e.message}`; }
      };
      [zIn, wIn, nIn].forEach((el) => { el.oninput = render; });
      op.onchange = render;
      render();
      // Übung: Polarform bestimmen
      const task = { z: [1, 0], r: 1, p: 0 };
      const tPrompt = h('div');
      const rIn = U.inp('ana-cx-ur', '', { style: { width: '7em' }, placeholder: 'z. B. 2' });
      const pIn = U.inp('ana-cx-up', '', { style: { width: '9em' }, placeholder: 'z. B. -3pi/4' });
      const fb = h('div');
      const newTask = () => {
        const r = pick([1, 2, 3, 4]), den = pick([2, 3, 4, 6]), k = ri(-den + 1, den);
        task.r = r; task.p = k * Math.PI / den;
        task.z = cClean([r * Math.cos(task.p), r * Math.sin(task.p)]);
        tPrompt.replaceChildren(U.p('Bestimme Betrag r und Argument φ ∈ (−π, π] von ', U.T(`z = ${cTex(task.z)}`), '.'));
        rIn.value = ''; pIn.value = ''; fb.replaceChildren();
      };
      const sol = () => U.col(U.note('Lösungsweg:'), h('ol', { class: 'steps' }, complexInfo(task.z).map((s) => U.li(...U.parts(s)))));
      const check = () => {
        try {
          const r = evalNum(rIn.value, 'r'), p = evalNum(pIn.value, 'φ');
          const okR = Math.abs(r - task.r) < 1e-6, okP = Math.abs(normArg(p - task.p)) < 1e-6;
          const inRange = p > -Math.PI + 1e-9 && p <= Math.PI + 1e-9;
          const msg = okR && okP ? (inRange ? 'Richtig!' : 'Richtig bis auf ein Vielfaches von 2π – gefragt war φ ∈ (−π, π].') : `Leider falsch.${okR ? ' r stimmt.' : ''}${okP ? ' φ stimmt.' : ''}`;
          fb.replaceChildren(U.col(U.p(h('b', { class: okR && okP ? 'ok' : 'bad' }, msg)), sol()));
        } catch (e) { fb.replaceChildren(U.err(e)); }
      };
      newTask();
      root.append(
        h('div', { class: 'row' }, U.fld('z', zIn), U.fld('w', wIn), U.fld('Rechnung', op), U.fld('n', nIn)),
        U.note('Eingabe kartesisch (3 - 4i) oder polar (2*e^(i*pi/3)); erlaubt sind i, pi, e, sqrt, exp, ln, sin, cos, abs, conj, re, im, arg.'),
        h('div', { class: 'row' },
          U.btn('Stoff: z⁶ für 1 + i√3', () => { zIn.value = '1 + i*sqrt(3)'; op.value = 'pow'; nIn.value = '6'; render(); }, 'btn ghost'),
          U.btn('Stoff: z⁴ = −16', () => { zIn.value = '-16'; op.value = 'roots'; nIn.value = '4'; render(); }, 'btn ghost'),
          U.btn('Stoff: (1 + i)/(1 − i)', () => { zIn.value = '1 + i'; wIn.value = '1 - i'; op.value = 'div'; render(); }, 'btn ghost')),
        out,
        h('div', { class: 'row' }, U.askBtn(() => [ctx, 'Erklär mir diese Rechnung mit komplexen Zahlen Schritt für Schritt, auch geometrisch.'])),
        h('div', { class: 'out', style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
          h('div', { class: 'row', style: { justifyContent: 'space-between', alignItems: 'center' } }, h('b', null, 'Übung: Polarform'), U.btn('Neue Aufgabe', newTask, 'btn secondary')),
          tPrompt,
          h('div', { class: 'row' }, U.fld('r', rIn), U.fld('φ', pIn), U.btn('Prüfen', check), U.btn('Lösung zeigen', () => fb.replaceChildren(sol()), 'btn ghost')),
          fb));
    },
  });

  // =====================================================================
  // 2 Folgen-Labor (ana-2)
  // =====================================================================
  /** Glieder berechnen. mode 'explizit': a_n = term(n); 'rekursiv': a_{n+1} = g(a_n, n), a_{n0} = start. */
  function seqTerms(mode, src, o) {
    const N = o.N, n0 = o.n0 == null ? 1 : o.n0;
    const ns = [], vs = [];
    let stop = '';
    if (mode === 'rekursiv') {
      const g = compile(parse(src, { vars: ['a', 'n'] }));
      let a = o.start;
      for (let k = 0; k < N; k++) {
        ns.push(n0 + k); vs.push(a);
        if (!Number.isFinite(a)) { stop = `Bei n = ${n0 + k} ist das Glied nicht mehr endlich; Rechnung abgebrochen.`; break; }
        a = g({ a, n: n0 + k });
      }
    } else {
      const f = compile(parse(src, { vars: ['n'] }));
      for (let k = 0; k < N; k++) { ns.push(n0 + k); vs.push(f({ n: n0 + k })); }
      const bad = vs.findIndex((v) => !Number.isFinite(v));
      if (bad >= 0) stop = `a_${ns[bad]} ist nicht definiert oder nicht endlich; die Auswertung endet davor.`;
    }
    return { ns, vs, stop };
  }
  /** Extrapolation unter der Annahme a_n ≈ a + c/n + d/n² (Richardson). */
  function richardson(ns, vs) {
    const m = vs.length;
    if (m < 8) return vs[m - 1];
    const i3 = m - 1, i2 = Math.floor(i3 / 2), i1 = Math.floor(i2 / 2);
    const n1 = ns[i1], n2 = ns[i2], n3 = ns[i3];
    if (n1 <= 0 || n2 === n1 || n3 === n2) return vs[i3];
    const R1a = (n2 * vs[i2] - n1 * vs[i1]) / (n2 - n1), R1b = (n3 * vs[i3] - n2 * vs[i2]) / (n3 - n2);
    const R2 = (n3 * R1b - n1 * R1a) / (n3 - n1);
    if (!Number.isFinite(R2)) return vs[i3];
    if (Math.abs(vs[i3] - vs[i3 - 1]) <= 1e-14 * Math.max(1, Math.abs(vs[i3]))) return vs[i3];
    return Math.abs(R2 - R1b) <= Math.abs(R1b - vs[i3]) + 1e-15 ? R2 : R1b;
  }
  function tailSpread(vs, frac = 0.2) {
    const k = Math.max(2, Math.floor(vs.length * frac));
    const t = vs.slice(-k);
    return Math.max(...t) - Math.min(...t);
  }
  /** Indizien: Monotonie, Beschränktheit, Grenzwertvermutung. */
  function analyzeSeq(ns, vs) {
    const m = vs.length;
    const res = { min: Math.min(...vs), max: Math.max(...vs) };
    const d = vs.slice(1).map((v, i) => v - vs[i]);
    const tiny = (x, i) => Math.abs(x) <= 1e-15 * Math.max(1, Math.abs(vs[i]));
    const up = d.every((x, i) => x >= 0 || tiny(x, i)), down = d.every((x, i) => x <= 0 || tiny(x, i));
    if (up && down) res.mono = { type: 'konstant', from: ns[0] };
    else if (up) res.mono = { type: 'wachsend', from: ns[0] };
    else if (down) res.mono = { type: 'fallend', from: ns[0] };
    else {
      let k = d.length - 1;
      while (k > 0 && tiny(d[k], k)) k--;
      const s = Math.sign(d[k]);
      while (k > 0 && (Math.sign(d[k - 1]) === s || tiny(d[k - 1], k - 1))) k--;
      res.mono = { type: d.length - k >= 5 && s !== 0 ? (s > 0 ? 'wachsend' : 'fallend') : 'keine', from: ns[k], partial: true };
    }
    const last = vs[m - 1], half = vs[Math.floor((m - 1) / 2)];
    const L = richardson(ns, vs);
    const scale = 1 + Math.abs(L);
    if (Math.abs(last) > 1e6 && Math.abs(last) > 2 * Math.abs(half)) {
      const t = vs.slice(-10);
      res.kind = t.every((v) => v > 0) ? 'plus' : t.every((v) => v < 0) ? 'minus' : 'unbeschränkt';
    } else if (tailSpread(vs) < 2e-2 * scale) {
      res.kind = 'konvergent';
      res.limit = L;
      const nice = niceValue(L, 1e-6 * scale);
      if (nice) res.nice = nice;
    } else {
      const ev = [], od = [], ne = [], no = [];
      ns.forEach((n, i) => { if (n % 2 === 0) { ev.push(vs[i]); ne.push(n); } else { od.push(vs[i]); no.push(n); } });
      if (ev.length > 8 && od.length > 8 && tailSpread(ev) < 2e-2 * scale && tailSpread(od) < 2e-2 * scale) {
        res.kind = 'häufungspunkte';
        res.hp = [richardson(ne, ev), richardson(no, od)].sort((p, q) => p - q).map((v) => ({ v, nice: niceValue(v, 1e-6 * (1 + Math.abs(v))) }));
      } else res.kind = 'unklar';
    }
    return res;
  }
  /** Kleinstes N aus der Tabelle mit |a_n − a| < ε für alle n ≥ N (in der Tabelle). */
  function epsN(ns, vs, a, eps) {
    let i = vs.length - 1;
    if (!(Math.abs(vs[i] - a) < eps)) return null;
    while (i > 0 && Math.abs(vs[i - 1] - a) < eps) i--;
    return { N: ns[i], idx: i };
  }
  Object.assign(LOGIC, { seqTerms, analyzeSeq, epsN, richardson });

  reg('ana-folgen', {
    title: 'Folgen-Labor',
    blurb: 'Explizite und rekursive Folgen: Tabelle, Plot, Grenzwertvermutung, ε-N-Helfer und Indizien für Monotonie und Beschränktheit.',
    sections: ['ana-2'],
    mount(root, api) {
      const U = mkUI(api), { h } = api;
      const mode = U.sel('ana-fo-mode', [['explizit', 'explizit: aₙ = …(n)'], ['rekursiv', 'rekursiv: aₙ₊₁ = g(aₙ)']], 'explizit');
      const term = U.inp('ana-fo-term', '(2n+1)/(n+3)', { style: { minWidth: '14em' } });
      const start = U.inp('ana-fo-start', '1', { style: { width: '6em' } });
      const n0In = U.inp('ana-fo-n0', '1', { style: { width: '4em' } });
      const NIn = U.inp('ana-fo-N', '600', { style: { width: '5em' } });
      const epsIn = U.inp('ana-fo-eps', '0.01', { style: { width: '6em' } });
      const limIn = U.inp('ana-fo-lim', '', { style: { width: '7em' }, placeholder: 'automatisch' });
      const startFld = U.fld('Startwert aₙ₀', start);
      const termLab = h('span', null, 'aₙ =');
      const out = h('div', { class: 'out' });
      let ctx = '';
      const render = () => {
        const rek = mode.value === 'rekursiv';
        termLab.textContent = rek ? 'g(a), Variable a (optional n)' : 'aₙ, Variable n';
        startFld.style.display = rek ? '' : 'none';
        try {
          const N = Math.round(evalNum(NIn.value, 'Anzahl'));
          if (N < 5 || N > 20000) throw new Error('Bitte zwischen 5 und 20000 Glieder.');
          const n0 = Math.round(evalNum(n0In.value, 'Startindex'));
          const st = rek ? evalNum(start.value, 'Startwert') : 0;
          const { ns, vs, stop } = seqTerms(rek ? 'rekursiv' : 'explizit', term.value, { N, n0, start: st });
          const bad = vs.findIndex((v) => !Number.isFinite(v));
          const nsF = bad >= 0 ? ns.slice(0, bad) : ns, vsF = bad >= 0 ? vs.slice(0, bad) : vs;
          if (nsF.length < 3) throw new Error(stop || 'Zu wenige endliche Glieder.');
          const an = analyzeSeq(nsF, vsF);
          const eps = evalNum(epsIn.value, 'ε');
          if (!(eps > 0)) throw new Error('ε muss positiv sein.');
          let a = null, aTex = '';
          if (limIn.value.trim()) { a = evalNum(limIn.value, 'Grenzwert a'); aTex = niceTex(a); }
          else if (an.kind === 'konvergent') { a = an.nice ? an.nice.v : an.limit; aTex = an.nice ? an.nice.tex : fmtTex(an.limit, 8); }
          const eN = a != null ? epsN(nsF, vsF, a, eps) : null;
          const nodeTex = toTex(parse(term.value, { vars: rek ? ['a', 'n'] : ['n'] }));
          const defTex = rek ? `a_{${n0}} = ${niceTex(st)},\\quad a_{n+1} = g(a_n) \\text{ mit } g(a) = ${nodeTex}` : `a_n = ${nodeTex}`;
          const items = [];
          const lastN = nsF[nsF.length - 1];
          const verdict = {
            konvergent: ['Die Glieder stabilisieren sich. Vermutung: ', U.T(`\\lim_{n\\to\\infty} a_n = ${an.nice ? an.nice.tex + ' \\approx ' + fmtTex(an.limit, 8) : '\\approx ' + fmtTex(an.limit, 8)}`), an.nice ? '.' : ' (extrapoliert mit dem Ansatz a + c/n + d/n²).'],
            plus: ['Die Glieder wachsen über alle Grenzen: vermutlich bestimmt divergent, ', U.T('a_n \\to \\infty'), '.'],
            minus: ['Die Glieder fallen unter alle Grenzen: vermutlich ', U.T('a_n \\to -\\infty'), '.'],
            'unbeschränkt': ['Die Beträge wachsen über alle Grenzen, das Vorzeichen wechselt: divergent (unbeschränkt).'],
            'häufungspunkte': ['Gerade und ungerade Glieder streben verschiedenen Werten zu. Vermutete Häufungspunkte: ', ...(an.hp || []).map((p, i) => [i ? ' und ' : '', U.T(p.nice ? p.nice.tex : fmtTex(p.v))]).flat(), '. Zwei Häufungspunkte ⇒ divergent.'],
            unklar: ['In der Tabelle ist keine klare Tendenz zu sehen (weder Stabilisierung noch Wachstum). Mehr Glieder probieren.'],
          }[an.kind];
          items.push(U.li(U.b('Grenzwert: '), ...verdict));
          const monoTxt = an.mono.type === 'keine' ? 'nicht monoton (die Differenzen wechseln das Vorzeichen).' : an.mono.type === 'konstant' ? 'konstant.' : `${an.mono.partial ? `ab n = ${an.mono.from} ` : 'in der ganzen Tabelle '}monoton ${an.mono.type}.`;
          items.push(U.li(U.b('Monotonie (Indiz): '), 'Die Folge ist ' + monoTxt));
          items.push(U.li(U.b('Beschränktheit (Indiz): '), 'In der Tabelle gilt ', U.T(`${fmtTex(an.min)} \\le a_n \\le ${fmtTex(an.max)}`), '.',
            (an.mono.type === 'wachsend' || an.mono.type === 'fallend') && an.kind === 'konvergent' ? ' Monoton und beschränkt: Nach dem Monotoniekriterium konvergiert so eine Folge – aber beides musst du für alle n beweisen (meist per Induktion).' : ''));
          if (rek && an.kind === 'konvergent') {
            const gv = compile(parse(term.value, { vars: ['a', 'n'] }))({ a: an.limit, n: lastN });
            items.push(U.li(U.b('Fixpunkt-Probe: '), 'Ist g stetig und ', U.T('a_n \\to a'), ', dann gilt ', U.T('a = g(a)'), '. Hier: ', U.T(`g(${fmtTex(an.limit, 8)}) = ${fmtTex(gv, 8)}`), '.'));
          }
          if (a != null) {
            if (eN) items.push(U.li(U.b('ε-N-Helfer: '), 'Für ', U.T(`\\varepsilon = ${fmtTex(eps)}`), ' und ', U.T(`a = ${aTex}`), ' gilt in der Tabelle ', U.T('\\lvert a_n - a\\rvert < \\varepsilon'), ' für alle ', U.T(`${eN.N} \\le n \\le ${lastN}`), '; das kleinste solche N ist ', U.T(`N = ${eN.N}`), '.',
              h('div', { class: 'warn' }, 'Das ist kein Beweis: Die Tabelle ist endlich. Für den Beweis schätzt du |aₙ − a| durch einen Ausdruck in n ab und wählst N damit (Archimedes).')));
            else items.push(U.li(U.b('ε-N-Helfer: '), h('span', { class: 'warn' }, `Das letzte Glied der Tabelle liegt nicht in der ε-Umgebung von a. Mehr Glieder nehmen oder ε größer wählen${an.kind === 'konvergent' ? '' : ' – oder die Folge konvergiert gar nicht gegen a'}.`)));
          }
          if (stop) items.push(U.li(h('span', { class: 'warn' }, stop)));
          const idx = new Set();
          for (let i = 0; i < Math.min(12, nsF.length); i++) idx.add(i);
          if (eN) { if (eN.idx > 0) idx.add(eN.idx - 1); idx.add(eN.idx); }
          for (let i = Math.max(0, nsF.length - 3); i < nsF.length; i++) idx.add(i);
          const sorted = [...idx].sort((p, q) => p - q);
          const rows = [];
          sorted.forEach((i, j) => {
            if (j > 0 && i !== sorted[j - 1] + 1) rows.push(['…', '…', '…', '…']);
            rows.push({ hl: !!eN && i === eN.idx, cells: [String(nsF[i]), fmt(vsF[i], 10), a != null ? fmt(Math.abs(vsF[i] - a), 4) : '–', i + 1 < vsF.length ? fmt(vsF[i + 1] - vsF[i], 4) : '–'] });
          });
          const step = Math.max(1, Math.ceil(nsF.length / 400));
          const ys = vsF.filter((_, i) => i % step === 0 || i === nsF.length - 1);
          const [lo, hi] = autoRange([], 0, 1, { extra: a != null ? [...ys, a + eps, a - eps] : ys, zero: false });
          const fr = makeFrame({ xmin: nsF[0] - 0.5, xmax: lastN + 0.5, ymin: lo, ymax: hi, label: 'Folgenglieder' });
          if (a != null) { box(fr, fr.xmin, a - eps, fr.xmax, a + eps, 'var(--warn)', 0.14); seg(fr, fr.xmin, a, fr.xmax, a, 'var(--warn)', 1.5, '6 4'); }
          if (eN) seg(fr, eN.N, fr.ymin, eN.N, fr.ymax, 'var(--info)', 1.5, '3 3');
          nsF.forEach((n, i) => { if (i % step === 0 || i === nsF.length - 1) dot(fr, n, vsF[i], 'var(--accent)', nsF.length > 120 ? 1.8 : 3); });
          out.replaceChildren(U.col(U.p(U.T(defTex, true)), h('ol', { class: 'steps' }, items),
            U.table(['n', 'aₙ', '|aₙ − a|', 'aₙ₊₁ − aₙ'], rows),
            U.svg(fr.svg()), U.legend([['aₙ', 'var(--accent)'], ...(a != null ? [['a mit ε-Streifen', 'var(--warn)', true]] : []), ...(eN ? [['N', 'var(--info)', true]] : [])])));
          ctx = `Folgen-Labor: ${rek ? `rekursiv a_{n+1} = g(a_n) mit g(a) = ${term.value}, a_${n0} = ${start.value}` : `a_n = ${term.value}`}, ${nsF.length} Glieder ab n = ${n0}.\n`
            + `Erste Glieder: ${vsF.slice(0, 8).map((v) => fmt(v, 8)).join(', ')}; letztes a_${lastN} = ${fmt(vsF[vsF.length - 1], 10)}.\n`
            + `Tendenz: ${an.kind}${an.limit != null ? ', Vermutung a ≈ ' + fmt(an.limit, 10) : ''}. Monotonie-Indiz: ${monoTxt} Schranken in der Tabelle: ${fmt(an.min)} … ${fmt(an.max)}.\n`
            + (a != null ? `ε = ${fmt(eps)}, a = ${fmt(a, 10)}: ${eN ? 'N = ' + eN.N + ' (aus der Tabelle, kein Beweis)' : 'kein N in der Tabelle'}.` : '');
        } catch (e) { out.replaceChildren(U.err(e)); ctx = `Folgen-Labor: Eingabe ${term.value}; Fehler: ${e.message}`; }
      };
      [term, start, n0In, NIn, epsIn, limIn].forEach((el) => { el.oninput = render; });
      mode.onchange = render;
      const preset = (m, lab, t, s, N, eps) => U.btn(lab, () => { mode.value = m; term.value = t; start.value = s; NIn.value = String(N); epsIn.value = eps; limIn.value = ''; n0In.value = '1'; render(); }, 'btn ghost');
      render();
      root.append(
        h('div', { class: 'row' }, U.fld('Art', mode), h('label', { class: 'field' }, termLab, term), startFld, U.fld('Startindex n₀', n0In), U.fld('Anzahl', NIn)),
        h('div', { class: 'row' }, U.fld('ε', epsIn), U.fld('Grenzwert a (optional)', limIn)),
        h('div', { class: 'row' },
          preset('explizit', '(2n+1)/(n+3)', '(2n+1)/(n+3)', '1', 600, '0.01'),
          preset('explizit', '(1+1/n)ⁿ', '(1+1/n)^n', '1', 2000, '0.001'),
          preset('explizit', '(−1)ⁿ + 1/n', '(-1)^n + 1/n', '1', 400, '0.1'),
          preset('rekursiv', '√(2 + aₙ)', 'sqrt(2 + a)', '1', 40, '1e-6'),
          preset('rekursiv', 'Heron √2', '(a + 2/a)/2', '1', 12, '1e-10')),
        out,
        h('div', { class: 'row' }, U.askBtn(() => [ctx, 'Erklär mir das Verhalten dieser Folge und wie ich Konvergenz (oder Divergenz) sauber beweise.'])));
    },
  });

  // =====================================================================
  // 3 Reihen-Kriterien (ana-3)
  // =====================================================================
  /** Folge mit Index k auswerten, bis sie nicht mehr endlich ist. */
  function termList(src, k0, Kmax = 2000) {
    const f = compile(parse(src, { vars: ['k'] }));
    const ks = [], as = [];
    let lastNZ = 0;
    for (let k = k0; k < k0 + Kmax; k++) {
      const v = f({ k });
      if (!Number.isFinite(v)) { if (k === k0) throw new Error(`Das erste Glied (k = ${k0}) ist nicht definiert. Startindex anpassen.`); break; }
      // Unterlauf: winzige oder durch Überlauf zu 0 gewordene Glieder verfälschen die Quotienten
      if ((v !== 0 && Math.abs(v) < 1e-250) || (v === 0 && lastNZ > 0 && lastNZ < 1e-100)) break;
      if (v !== 0) lastNZ = Math.abs(v);
      ks.push(k); as.push(v);
    }
    return { ks, as };
  }
  /** Grenzwert einer Kennzahlfolge x_k schätzen (∞ und 0 erkennen). */
  function limitOf(ks, xs) {
    const m = xs.length;
    if (m < 6) return { v: NaN };
    const last = xs[m - 1], half = xs[Math.floor((m - 1) / 2)];
    if (last > 1e3 || (last > 2 && last > 1.5 * half)) return { v: Infinity };
    const L = richardson(ks, xs);
    if (Math.abs(last) < 1e-6 && Math.abs(last) < 0.6 * Math.abs(half)) return { v: 0 };
    const nice = niceValue(L, 2e-6 * (1 + Math.abs(L)));
    if (nice && nice.v === 0) return { v: 0 };
    return { v: Math.max(0, L), nice };
  }
  /** Numerische Kriterien für Σ a_k mit Begründung. */
  function seriesAnalyze(ks, as) {
    const m = as.length;
    const absA = as.map(Math.abs);
    const r = { m };
    // Quotienten |a_{k+1}/a_k|
    const qk = [], qv = [];
    for (let i = 0; i + 1 < m; i++) if (as[i] !== 0 && as[i + 1] !== 0) { qk.push(ks[i]); qv.push(absA[i + 1] / absA[i]); }
    r.quot = qv.length >= Math.min(20, m / 2) ? limitOf(qk, qv) : { v: NaN };
    r.qk = qk; r.qv = qv;
    // Wurzeln |a_k|^{1/k}
    const wk = [], wv = [];
    for (let i = 0; i < m; i++) if (as[i] !== 0 && ks[i] > 0) { wk.push(ks[i]); wv.push(Math.exp(Math.log(absA[i]) / ks[i])); }
    r.root = wv.length >= 10 ? limitOf(wk, wv) : { v: NaN };
    r.wk = wk; r.wv = wv;
    // Nullfolge?
    const head = Math.max(...absA.slice(0, Math.max(1, Math.min(10, m))));
    const tailS = absA.slice(-Math.max(2, Math.floor(m / 5)));
    const tailMax = Math.max(...tailS);
    r.nullfolge = tailMax < 1e-2 * Math.max(head, 1e-300) || tailMax < 1e-12 || r.quot.v < 0.98;
    // Vorzeichen, Monotonie
    const tail = as.slice(-Math.min(m, 200));
    r.alternating = tail.length > 4 && tail.every((v, i) => i === 0 || v * tail[i - 1] < 0);
    r.nonneg = as.slice(Math.floor(m / 2)).every((v) => v >= 0) || as.slice(Math.floor(m / 2)).every((v) => v <= 0);
    const tA = absA.slice(-Math.min(m, 200));
    r.decreasing = tA.every((v, i) => i === 0 || v <= tA[i - 1] * (1 + 1e-12));
    // Potenzverhalten |a_k| ≈ C k^(−α)
    const i2 = m - 1, i1 = Math.floor((m - 1) / 2);
    r.alpha = absA[i1] > 0 && absA[i2] > 0 && ks[i1] > 0 ? -Math.log(absA[i2] / absA[i1]) / Math.log(ks[i2] / ks[i1]) : NaN;
    // Entscheidung
    const q = Number.isFinite(r.quot.v) || r.quot.v === Infinity ? r.quot.v : r.root.v;
    r.q = q; r.qName = Number.isFinite(r.quot.v) || r.quot.v === Infinity ? 'Quotientenkriterium' : 'Wurzelkriterium';
    if (!r.nullfolge) { r.verdict = 'divergent'; r.why = 'nullfolge'; }
    else if (q < 0.98) { r.verdict = 'konvergent'; r.why = 'quotient'; }
    else if (q > 1.02) { r.verdict = 'divergent'; r.why = 'quotient'; }
    else if (r.alternating && r.decreasing) { r.verdict = 'konvergent'; r.why = 'leibniz'; }
    else if (r.nonneg && r.alpha > 1.1) { r.verdict = 'konvergent'; r.why = 'majorante'; }
    else if (r.nonneg && r.alpha <= 1.02) { r.verdict = 'divergent'; r.why = 'minorante'; }
    else { r.verdict = 'unklar'; r.why = 'keine'; }
    return r;
  }
  function partialSums(as, N) {
    const s = [];
    let acc = 0;
    for (let i = 0; i < Math.min(N, as.length); i++) { acc += as[i]; s.push(acc); }
    return s;
  }
  /** Wert einer konvergenten Reihe schätzen. */
  function seriesValue(ks, as, an) {
    const s = partialSums(as, as.length);
    const m = s.length;
    if (an.why === 'leibniz') return { v: (s[m - 1] + s[m - 2]) / 2, err: absOf(as[m - 1]) / 2 };
    if (an.why === 'majorante') { const ns = ks.map((k, i) => i + 1); const v = richardson(ns, s); return { v, err: Math.abs(v - s[m - 1]) }; }
    return { v: s[m - 1], err: an.q < 1 ? Math.abs(as[m - 1]) * an.q / (1 - an.q) : NaN };
  }
  const absOf = Math.abs;
  /** Konvergenzradius R über |c_k / c_{k+1}| (oder 1/limsup |c_k|^{1/k}). */
  function radius(ks, cs) {
    const rk = [], rv = [];
    for (let i = 0; i + 1 < cs.length; i++) if (cs[i] !== 0 && cs[i + 1] !== 0) { rk.push(ks[i]); rv.push(Math.abs(cs[i] / cs[i + 1])); }
    if (rv.length >= Math.max(10, cs.length / 3)) {
      const L = limitOf(rk, rv);
      return { R: L.v, nice: L.v === Infinity ? { tex: '\\infty' } : L.v === 0 ? { v: 0, tex: '0' } : L.nice, method: 'quotient', rk, rv };
    }
    const wk = [], wv = [];
    cs.forEach((c, i) => { if (c !== 0 && ks[i] > 0) { wk.push(ks[i]); wv.push(Math.exp(Math.log(Math.abs(c)) / ks[i])); } });
    if (wv.length < 5) return { R: Infinity, nice: { tex: '\\infty' }, method: 'polynom' };
    const t = wv.slice(-Math.max(3, Math.floor(wv.length / 3)));
    const ls = Math.max(...t);
    const last = wv[wv.length - 1], half = wv[Math.floor(wv.length / 2)];
    if (last < 1e-3 || (last < 0.3 && last < 0.8 * half)) return { R: Infinity, nice: { tex: '\\infty' }, method: 'wurzel', wk, wv };
    const R = 1 / ls;
    return { R, nice: niceValue(R, 1e-3 * (1 + R)), method: 'wurzel', wk, wv };
  }
  Object.assign(LOGIC, { termList, seriesAnalyze, partialSums, seriesValue, radius, limitOf });

  const SERIES_PRESETS = [
    ['geometrisch (1/2)^k', '(1/2)^k', 0], ['harmonisch 1/k', '1/k', 1], ['alternierend harmonisch', '(-1)^(k+1)/k', 1],
    ['1/k²', '1/k^2', 1], ['k!/k^k', 'k!/k^k', 1], ['k/2^k', 'k/2^k', 1],
  ];
  const POWER_PRESETS = [
    ['xᵏ/k! (eˣ)', '1/k!', 0, '0'], ['xᵏ (geometrisch)', '1', 0, '0'], ['xᵏ/(k·3ᵏ)', '1/(k*3^k)', 1, '0'], ['k!·xᵏ', 'k!', 0, '0'], ['(−1)ᵏ(x−1)ᵏ/k', '(-1)^(k+1)/k', 1, '1'],
  ];
  reg('ana-reihen', {
    title: 'Reihen-Kriterien',
    blurb: 'Partialsummen, Quotienten- und Wurzelkriterium numerisch, Hinweise auf Nullfolgen-, Leibniz- und Vergleichskriterium; Konvergenzradius von Potenzreihen.',
    sections: ['ana-3'],
    mount(root, api) {
      const U = mkUI(api), { h } = api;
      const mode = U.sel('ana-re-mode', [['reihe', 'Reihe Σ aₖ'], ['potenz', 'Potenzreihe Σ cₖ (x − x₀)ᵏ']], 'reihe');
      const term = U.inp('ana-re-term', 'k!/k^k', { style: { minWidth: '13em' } });
      const k0In = U.inp('ana-re-k0', '1', { style: { width: '4em' } });
      const NIn = U.inp('ana-re-N', '60', { style: { width: '5em' } });
      const x0In = U.inp('ana-re-x0', '0', { style: { width: '5em' } });
      const x0Fld = U.fld('x₀', x0In);
      const termLab = h('span', null, 'aₖ (Variable k)');
      const presetRow = h('div', { class: 'row' });
      const out = h('div', { class: 'out' });
      let ctx = '';
      const renderSeries = (src, k0, N) => {
        const { ks, as } = termList(src, k0);
        if (as.length < 10) throw new Error('Zu wenige endliche Glieder für eine Aussage (Überlauf?).');
        const an = seriesAnalyze(ks, as);
        const s = partialSums(as, N);
        const val = an.verdict === 'konvergent' ? seriesValue(ks, as, an) : null;
        const niceV = val ? niceValue(val.v, Math.max(1e-7, Math.min(1e-5, (val.err || 0) * 10)) * (1 + Math.abs(val.v))) : null;
        const kTex = toTex(parse(src, { vars: ['k'] }));
        const items = [];
        const qTex = (L) => (L.v === Infinity ? '\\infty' : L.nice ? `${L.nice.tex} \\approx ${fmtTex(L.v, 6)}` : `\\approx ${fmtTex(L.v, 6)}`);
        items.push(U.li(U.b('Nullfolgenkriterium: '), an.nullfolge ? ['Die Glieder werden klein (', U.T(`\\lvert a_{${ks[ks.length - 1]}}\\rvert = ${fmtTex(Math.abs(as[as.length - 1]))}`), '): Indiz für eine Nullfolge. Das ist nur notwendig, nicht hinreichend.'] : ['Die Glieder gehen nicht gegen 0 ⇒ ', h('b', { class: 'bad' }, 'die Reihe divergiert'), ' (Kontraposition des Nullfolgenkriteriums).']));
        if (Number.isFinite(an.quot.v) || an.quot.v === Infinity) items.push(U.li(U.b('Quotientenkriterium: '), U.T(`q = \\lim_{k\\to\\infty} \\left\\lvert \\frac{a_{k+1}}{a_k}\\right\\rvert ${an.quot.v === Infinity ? '= ' : ''}${qTex(an.quot)}`), an.quot.v < 0.98 ? ' < 1 ⇒ absolut konvergent.' : an.quot.v > 1.02 ? ' > 1 ⇒ divergent.' : ' ≈ 1 ⇒ keine Aussage.'));
        else items.push(U.li(U.b('Quotientenkriterium: '), 'nicht anwendbar (zu viele Glieder sind 0).'));
        if (Number.isFinite(an.root.v) || an.root.v === Infinity) items.push(U.li(U.b('Wurzelkriterium: '), U.T(`\\sqrt[k]{\\lvert a_k\\rvert} \\to ${qTex(an.root)}`), ' (konvergiert oft langsam; Faustregel: Fakultäten → Quotient, k-te Potenzen → Wurzel).'));
        if (an.why === 'leibniz') items.push(U.li(U.b('Leibniz-Kriterium: '), 'Die Vorzeichen wechseln, ', U.T('\\lvert a_k\\rvert'), ' fällt in der Tabelle monoton und geht gegen 0 ⇒ konvergent. Fehlerschranke ', U.T('\\lvert s - s_n\\rvert \\le \\lvert a_{n+1}\\rvert'), '. Monotonie und Nullfolge für alle k musst du selbst zeigen.'));
        if (an.why === 'majorante' || an.why === 'minorante') items.push(U.li(U.b('Vergleichskriterium: '), 'Die Glieder sind nichtnegativ und fallen etwa wie ', U.T(`C/k^{\\alpha}`), ' mit ', U.T(`\\alpha \\approx ${fmtTex(an.alpha, 3)}`), '. ',
          an.why === 'majorante' ? ['Vergleich mit der konvergenten Reihe ', U.T('\\sum 1/k^{\\alpha}'), ' (α > 1) als Majorante ⇒ konvergent.'] : ['Vergleich mit der harmonischen Reihe ', U.T('\\sum 1/k'), ' als Minorante ⇒ divergent.'], ' Für einen Beweis brauchst du eine echte Ungleichung ', U.T('0 \\le a_k \\le b_k'), ' bzw. ', U.T('a_k \\ge b_k \\ge 0'), '.'));
        if (an.verdict === 'unklar') items.push(U.li(h('span', { class: 'warn' }, 'Numerisch keine klare Entscheidung (q ≈ 1, kein Leibniz- oder Vergleichsmuster erkannt). Hier hilft nur eine Abschätzung von Hand.')));
        const verdictText = { konvergent: 'konvergiert', divergent: 'divergiert', unklar: 'ist numerisch nicht entscheidbar' }[an.verdict];
        // Tabelle Quotienten
        const pickIdx = [0, 1, 2, 4, 9, 19, 49, 99, 199, 499, 999].filter((i) => i < an.qv.length);
        if (an.qv.length && pickIdx[pickIdx.length - 1] !== an.qv.length - 1) pickIdx.push(an.qv.length - 1);
        const tbl = an.qv.length ? U.table(['k', 'aₖ', '|aₖ₊₁/aₖ|', 'sₖ (Partialsumme bis k)'], pickIdx.map((i) => {
          const j = ks.indexOf(an.qk[i]);
          return [String(an.qk[i]), fmt(as[j], 6), fmt(an.qv[i], 6), fmt(partialSums(as, j + 1)[j], 8)];
        })) : null;
        // Plot Partialsummen
        const ns = s.map((_, i) => ks[i]);
        const extra = [...s]; if (val) extra.push(val.v);
        const [lo, hi] = autoRange([], 0, 1, { extra, zero: false });
        const fr = makeFrame({ xmin: ns[0] - 0.5, xmax: ns[ns.length - 1] + 0.5, ymin: lo, ymax: hi, label: 'Partialsummen' });
        if (val) seg(fr, fr.xmin, val.v, fr.xmax, val.v, 'var(--warn)', 1.5, '6 4');
        ns.forEach((n, i) => dot(fr, n, s[i], 'var(--accent)', s.length > 150 ? 1.8 : 3));
        const head = U.p(U.T(`\\sum_{k=${k0}}^{\\infty} ${/[+-]/.test(kTex.slice(1)) ? P(kTex) : kTex}`, true), ' ', h('b', { class: an.verdict === 'konvergent' ? 'ok' : an.verdict === 'divergent' ? 'bad' : 'warn' }, verdictText + ' (numerisches Indiz)'));
        const valLine = val ? U.p('Wert: ', U.T(`\\sum a_k \\approx ${fmtTex(val.v, 9)}${niceV ? ` \\quad(\\text{vermutlich } ${niceV.tex})` : ''}`), Number.isFinite(val.err) ? [' ', h('span', { class: 'note' }, `(Unsicherheit etwa ${fmt(val.err, 2)})`)] : '') : null;
        out.replaceChildren(U.col(head, h('ol', { class: 'steps' }, items), valLine, tbl, U.svg(fr.svg()),
          U.legend([['Partialsummen sₙ', 'var(--accent)'], ...(val ? [['vermuteter Wert', 'var(--warn)', true]] : [])])));
        ctx = `Reihen-Kriterien: Reihe Σ_{k=${k0}}^∞ ${src}. Numerisches Ergebnis: ${verdictText} (Begründung: ${an.why}). Quotienten-Grenzwert ≈ ${fmt(an.quot.v)}, Wurzel ≈ ${fmt(an.root.v)}, Nullfolge-Indiz: ${an.nullfolge}, alternierend: ${an.alternating}, α ≈ ${fmt(an.alpha, 3)}.`
          + (val ? ` Wert ≈ ${fmt(val.v, 10)}.` : '') + ` Partialsummen: ${s.slice(0, 6).map((v) => fmt(v, 6)).join(', ')} … s_${ns[ns.length - 1]} = ${fmt(s[s.length - 1], 8)}.`;
      };
      const renderPower = (src, k0, N, x0) => {
        const { ks, as: cs } = termList(src, k0);
        const R = radius(ks, cs);
        const cTex0 = toTex(parse(src, { vars: ['k'] }));
        const xm = x0 === 0 ? 'x' : `(x ${x0 < 0 ? '+' : '-'} ${niceTex(Math.abs(x0))})`;
        const items = [];
        if (R.method === 'quotient') items.push(U.li('Quotientenformel aus dem Stoff (', U.T('c_k'), ' steht oben!): ', U.T(`R = \\lim_{k\\to\\infty} \\left\\lvert \\frac{c_k}{c_{k+1}} \\right\\rvert ${R.R === Infinity ? '= \\infty' : R.nice ? '= ' + R.nice.tex : '\\approx ' + fmtTex(R.R)}`),
          '. Numerisch: ', R.rk.length ? [0, 9, 99, R.rk.length - 1].filter((i, j, arr) => i < R.rk.length && arr.indexOf(i) === j).map((i) => `k = ${R.rk[i]}: ${fmt(R.rv[i])}`).join(', ') : ''));
        else if (R.method === 'wurzel') items.push(U.li('Viele ', U.T('c_k'), ' sind 0, daher die Wurzelformel: ', U.T(`R = \\frac{1}{\\limsup \\sqrt[k]{\\lvert c_k\\rvert}} ${R.R === Infinity ? '= \\infty' : '\\approx ' + (R.nice ? R.nice.tex : fmtTex(R.R))}`), '.'));
        else items.push(U.li('Nur endlich viele ', U.T('c_k \\ne 0'), ': ein Polynom, R = ∞.'));
        if (R.R === Infinity) items.push(U.li('Die Reihe konvergiert für alle reellen (sogar komplexen) x absolut.'));
        else if (R.R === 0) items.push(U.li('Die Reihe konvergiert nur im Entwicklungspunkt ', U.T(`x = ${niceTex(x0)}`), '.'));
        else {
          items.push(U.li('Absolut konvergent für ', U.T(`\\lvert x - x_0\\rvert < R`), ', also auf ', U.T(`(${niceTex(x0 - R.R)}, ${niceTex(x0 + R.R)})`), '; divergent für ', U.T('\\lvert x - x_0\\rvert > R'), '.'));
          const edge = [];
          for (const sgn of [-1, 1]) {
            const t = cs.map((c, i) => c * Math.pow(sgn * R.R, ks[i]));
            let txt = 'unklar';
            try {
              const okIdx = t.findIndex((v) => !Number.isFinite(v));
              const tt = okIdx >= 0 ? t.slice(0, okIdx) : t, kk = okIdx >= 0 ? ks.slice(0, okIdx) : ks;
              if (tt.length >= 10) { const a2 = seriesAnalyze(kk, tt); txt = `${a2.verdict} (Indiz: ${{ nullfolge: 'keine Nullfolge', quotient: 'Quotient', leibniz: 'Leibniz', majorante: 'Majorante', minorante: 'Minorante Σ1/k', keine: 'kein Kriterium' }[a2.why]})`; }
            } catch (e) { txt = 'unklar'; }
            edge.push([U.T(`x = ${niceTex(x0 + sgn * R.R)}`), ': ', txt]);
          }
          items.push(U.li('Randpunkte einzeln prüfen (dort ist alles möglich): ', ...edge[0], '; ', ...edge[1], '.'));
        }
        // Plot der Partialsummen-Polynome
        const Rr = R.R;
        const w = Number.isFinite(Rr) && Rr > 0 ? Math.min(1.5 * Rr, 50) : 4;
        const a = x0 - w, b = x0 + w;
        const degs = [2, 4, 8, Math.min(N, 40)].filter((d, i, arr) => arr.indexOf(d) === i);
        const S = (n) => (x) => { let s = 0; for (let i = 0; i < cs.length && ks[i] <= n; i++) s += cs[i] * Math.pow(x - x0, ks[i]); return s; };
        let ref = null;
        if (R.R === Infinity || (R.R > 0 && Number.isFinite(R.R))) ref = S(Math.min(ks[ks.length - 1], 120));
        const series = degs.map((d, i) => ({ f: S(d), color: COLORS[(i + 1) % COLORS.length], width: 1.6 }));
        const [lo, hi] = autoRange(ref ? [(x) => (Math.abs(x - x0) < 0.95 * (Number.isFinite(Rr) ? Rr : Infinity) ? ref(x) : NaN)] : series.map((s2) => s2.f), a, b);
        const svg = plotFunctions(series, a, b, {
          yr: [lo, hi],
          before: (fr) => { if (Number.isFinite(Rr) && Rr > 0) { box(fr, x0 - Rr, fr.ymin, x0 + Rr, fr.ymax, 'var(--ok)', 0.08); seg(fr, x0 - Rr, fr.ymin, x0 - Rr, fr.ymax, 'var(--ok)', 1.2, '4 4'); seg(fr, x0 + Rr, fr.ymin, x0 + Rr, fr.ymax, 'var(--ok)', 1.2, '4 4'); } },
          label: 'Partialsummen der Potenzreihe',
        });
        const head = U.p(U.T(`\\sum_{k=${k0}}^{\\infty} ${cTex0 === '1' ? '' : (/[+-]/.test(cTex0.slice(1)) ? P(cTex0) : cTex0) + '\\,'}${xm}^k, \\qquad R ${R.R === Infinity ? '= \\infty' : R.nice ? '= ' + R.nice.tex : '\\approx ' + fmtTex(R.R)}`, true));
        out.replaceChildren(U.col(head, h('ol', { class: 'steps' }, items), U.svg(svg),
          U.legend([...degs.map((d, i) => [`Partialsumme bis k = ${d}`, COLORS[(i + 1) % COLORS.length]]), ...(Number.isFinite(Rr) && Rr > 0 ? [['Konvergenzintervall', 'var(--ok)', true]] : [])])));
        ctx = `Potenzreihe Σ_{k=${k0}}^∞ c_k (x − ${fmt(x0)})^k mit c_k = ${src}. Konvergenzradius numerisch R ≈ ${fmt(R.R)} (${R.method}).`;
      };
      const render = () => {
        const pot = mode.value === 'potenz';
        termLab.textContent = pot ? 'cₖ (Variable k)' : 'aₖ (Variable k)';
        x0Fld.style.display = pot ? '' : 'none';
        presetRow.replaceChildren(...(pot ? POWER_PRESETS : SERIES_PRESETS).map(([lab, t, k0, x0]) => U.btn(lab, () => { term.value = t; k0In.value = String(k0); if (x0 != null) x0In.value = x0; render(); }, 'btn ghost')));
        try {
          const k0 = Math.round(evalNum(k0In.value, 'Startindex'));
          const N = Math.round(evalNum(NIn.value, 'Anzahl Partialsummen'));
          if (N < 2 || N > 2000) throw new Error('Bitte 2 bis 2000 Partialsummen.');
          if (pot) renderPower(term.value, k0, N, evalNum(x0In.value, 'x₀'));
          else renderSeries(term.value, k0, N);
        } catch (e) { out.replaceChildren(U.err(e)); ctx = `Reihen-Kriterien: Eingabe ${term.value}; Fehler: ${e.message}`; }
      };
      [term, k0In, NIn, x0In].forEach((el) => { el.oninput = render; });
      mode.onchange = () => { const pot = mode.value === 'potenz'; term.value = pot ? '1/(k*3^k)' : 'k!/k^k'; k0In.value = '1'; x0In.value = '0'; render(); };
      render();
      root.append(
        h('div', { class: 'row' }, U.fld('Art', mode), h('label', { class: 'field' }, termLab, term), U.fld('Startindex', k0In), x0Fld, U.fld('Partialsummen', NIn)),
        presetRow,
        U.note('Numerische Kriterien liefern Indizien, keine Beweise: Grenzwerte werden aus endlich vielen Gliedern (bis k ≈ 2000 oder bis zum Überlauf) geschätzt.'),
        out,
        h('div', { class: 'row' }, U.askBtn(() => [ctx, 'Welches Kriterium passt hier, und wie schreibe ich den Konvergenzbeweis sauber auf?'])));
    },
  });

  // =====================================================================
  // 4 Stetigkeit & Nullstellen: Bisektion (ana-4)
  // =====================================================================
  /** Hinweise auf Unstetigkeit in [a, b] (Polstellen, Lücken, Sprünge) durch Abtasten. */
  function continuityCheck(f0, a, b, n = 2000) {
    const f = safe(f0);
    let prev = f(a), bad = null, jump = null;
    const vals = [];
    for (let i = 0; i <= n; i++) { const y = f(a + (b - a) * i / n); vals.push(y); }
    const fin = vals.filter(Number.isFinite).map(Math.abs);
    const scale = fin.length ? Math.max(...fin) : 1;
    for (let i = 0; i <= n; i++) {
      const x = a + (b - a) * i / n, y = vals[i];
      if (!Number.isFinite(y)) { bad = bad == null ? x : bad; continue; }
      if (i > 0 && Number.isFinite(prev) && Math.abs(y - prev) > 0.3 * scale && Math.abs(y - prev) > 1e-6) {
        // verfeinern: echte Sprünge bleiben groß, steile Stellen nicht
        const xl = a + (b - a) * (i - 1) / n, xr = x;
        let g = 0;
        for (let j = 0; j <= 20; j++) { const u = f(xl + (xr - xl) * j / 20), v = f(xl + (xr - xl) * (j + 1) / 20); if (Number.isFinite(u) && Number.isFinite(v)) g = Math.max(g, Math.abs(v - u)); else g = Infinity; }
        if (g > 0.1 * Math.abs(y - prev)) jump = jump == null ? x : jump;
      }
      prev = y;
    }
    return { undefinedAt: bad, jumpAt: jump };
  }
  /** Bisektion wie im Beweis des Zwischenwertsatzes. */
  function bisection(f0, a, b, o = {}) {
    const f = safe(f0);
    const tol = o.tol || 1e-6, maxSteps = o.maxSteps || 60;
    const fa = f(a), fb = f(b);
    if (!(a < b)) throw new Error('Es muss a < b gelten.');
    if (!Number.isFinite(fa) || !Number.isFinite(fb)) throw new Error('f(a) oder f(b) ist nicht definiert.');
    const res = { fa, fb, rows: [], need: Math.max(0, Math.ceil(Math.log2((b - a) / tol))) };
    if (fa === 0 || fb === 0) { res.root = fa === 0 ? a : b; res.exact = true; return res; }
    if (Math.sign(fa) === Math.sign(fb)) { res.noSignChange = true; return res; }
    let A = a, B = b, FA = fa;
    for (let n = 0; n < maxSteps; n++) {
      const m = (A + B) / 2, fm = f(m);
      const row = { n, a: A, b: B, m, fm, len: B - A };
      res.rows.push(row);
      if (fm === 0 || !Number.isFinite(fm)) { row.stop = fm === 0 ? 'exakt' : 'undef'; break; }
      if (Math.sign(fm) === Math.sign(FA)) { A = m; FA = fm; row.side = 'a'; } else { B = m; row.side = 'b'; }
      row.na = A; row.nb = B;
      if ((B - A) / 2 < tol) break;
    }
    const last = res.rows[res.rows.length - 1];
    res.root = last.stop === 'exakt' ? last.m : (last.na + last.nb) / 2;
    res.bound = last.stop === 'exakt' ? 0 : (last.nb - last.na) / 2;
    return res;
  }
  Object.assign(LOGIC, { bisection, continuityCheck });

  reg('ana-bisektion', {
    title: 'Bisektion und Zwischenwertsatz',
    blurb: 'Nullstellen Schritt für Schritt einschließen: Tabelle a, b, m, f(m), Intervalllänge, mit Prüfung der Voraussetzungen des Zwischenwertsatzes.',
    sections: ['ana-4'],
    mount(root, api) {
      const U = mkUI(api), { h } = api;
      const fIn = U.inp('ana-bi-f', 'x^3 - x - 1', { style: { minWidth: '13em' } });
      const aIn = U.inp('ana-bi-a', '1', { style: { width: '6em' } });
      const bIn = U.inp('ana-bi-b', '2', { style: { width: '6em' } });
      const tolIn = U.inp('ana-bi-tol', '1e-6', { style: { width: '7em' } });
      const out = h('div', { class: 'out' });
      let shown = 6, ctx = '';
      const render = () => {
        try {
          const { node, f } = fun1(fIn.value);
          const a = evalNum(aIn.value, 'a'), b = evalNum(bIn.value, 'b'), tol = evalNum(tolIn.value, 'Genauigkeit');
          if (!(tol > 0)) throw new Error('Die Genauigkeit muss positiv sein.');
          const r = bisection(f, a, b, { tol });
          const cc = continuityCheck(f, a, b);
          const items = [];
          const fTex = toTex(node);
          items.push(U.li(U.T(`f(a) = f(${niceTex(a)}) = ${fmtTex(r.fa)},\\quad f(b) = f(${niceTex(b)}) = ${fmtTex(r.fb)}`)));
          if (cc.undefinedAt != null || cc.jumpAt != null) items.push(U.li(h('span', { class: 'bad' }, `Achtung: f ist auf [a, b] vermutlich nicht stetig (${cc.undefinedAt != null ? `nicht definiert bei x ≈ ${fmt(cc.undefinedAt, 4)}` : `Sprung oder Pol bei x ≈ ${fmt(cc.jumpAt, 4)}`}). Dann gilt der Zwischenwertsatz nicht, ein Vorzeichenwechsel garantiert keine Nullstelle (Beispiel 1/x auf [−1, 1]).`)));
          else items.push(U.li('f ist auf [a, b] (numerisch geprüft) stetig – Voraussetzung des Zwischenwertsatzes.'));
          if (r.exact) items.push(U.li(h('span', { class: 'ok' }, `Schon ein Randpunkt ist Nullstelle: x = ${fmt(r.root, 10)}.`)));
          else if (r.noSignChange) items.push(U.li(h('span', { class: 'warn' }, 'f(a) und f(b) haben dasselbe Vorzeichen. Der Zwischenwertsatz liefert dann nichts (es kann trotzdem Nullstellen geben, etwa zwei). Wähle ein Intervall mit Vorzeichenwechsel.')));
          else {
            items.push(U.li(U.T(`f(a) \\cdot f(b) < 0`), cc.undefinedAt == null && cc.jumpAt == null ? ' und f stetig ⇒ nach dem Zwischenwertsatz gibt es ein ' : ' – aber ohne Stetigkeit garantiert das kein ', U.T('\\xi \\in (a, b)'), ' mit ', U.T('f(\\xi) = 0'), '.'));
            items.push(U.li('Pro Schritt halbiert sich das Intervall: ', U.T(`b_n - a_n = \\frac{b - a}{2^n}`), '. Für Genauigkeit ', U.T(`${fmtTex(tol)}`), ' mit dem Mittelpunkt als Näherung braucht man ', U.T(`\\frac{b - a}{2^{n+1}} < ${fmtTex(tol)}`), ', also etwa ', U.b(`${Math.max(0, r.need - 1)} Schritte`), ' (ein Bit pro Schritt).'));
          }
          const rows = r.rows || [];
          const k = Math.min(shown, rows.length);
          const vis = rows.slice(0, k);
          const tbl2 = rows.length ? U.table(['n', '[aₙ, bₙ]', 'm', 'f(m)', 'neues Intervall', 'bₙ − aₙ'], vis.map((w) => ({
            hl: w === vis[vis.length - 1],
            cells: [String(w.n), `[${fmt(w.a, 10)}, ${fmt(w.b, 10)}]`, fmt(w.m, 12), (w.fm > 0 ? '+' : w.fm < 0 ? '−' : '') + fmt(Math.abs(w.fm), 4), w.stop === 'exakt' ? 'f(m) = 0: fertig' : w.stop ? 'f(m) n. def.' : `${w.side === 'a' ? 'a' : 'b'} := m (f(m) hat das Vorzeichen von f(${w.side === 'a' ? 'a' : 'b'}))`, fmt(w.len, 4)],
          }))) : null;
          const cur = vis[vis.length - 1];
          let resLine = null;
          if (rows.length) {
            if (k < rows.length) resLine = U.p(`Nach ${k} Schritten: Nullstelle in `, U.T(`[${fmtTex(cur.na, 10)}, ${fmtTex(cur.nb, 10)}]`), `, Länge ${fmt(cur.nb - cur.na, 3)}. Weiter mit „Nächster Schritt“.`);
            else resLine = U.p(h('b', { class: 'ok' }, 'Ergebnis: '), U.T(`\\xi \\approx ${fmtTex(r.root, 12)}`), r.bound ? [' mit ', U.T(`\\lvert \\xi - ${fmtTex(r.root, 12)}\\rvert \\le ${fmtTex(r.bound, 3)}`), ` nach ${rows.length} Schritten.`] : '.');
          }
          // Plot
          const L = b - a, pa = a - 0.15 * L, pb = b + 0.15 * L;
          const extra = [r.fa, r.fb];
          const svg = plotFunctions([{ f, color: 'var(--accent)' }], pa, pb, {
            extra,
            before: (fr) => {
              if (cur && !cur.stop) box(fr, cur.na, fr.ymin, cur.nb, fr.ymax, 'var(--ok)', 0.15);
              seg(fr, a, fr.ymin, a, fr.ymax, 'var(--muted)', 1, '4 4'); seg(fr, b, fr.ymin, b, fr.ymax, 'var(--muted)', 1, '4 4');
            },
            after: (fr) => { vis.forEach((w, i) => { dot(fr, w.m, w.fm, i === vis.length - 1 ? 'var(--warn)' : 'var(--info)', 3.5); if (i < 4) label(fr, w.m, 0, 'm' + w.n, 'var(--info)', 0, 16, 'middle'); }); dot(fr, a, r.fa, 'var(--muted)'); dot(fr, b, r.fb, 'var(--muted)'); },
            label: 'Graph mit Einschlussintervall',
          });
          out.replaceChildren(U.col(U.p(U.T(`f(x) = ${fTex}\\ \\text{auf}\\ [${niceTex(a)}, ${niceTex(b)}]`, true)), h('ol', { class: 'steps' }, items), tbl2, resLine,
            U.svg(svg), U.legend([['f', 'var(--accent)'], ['aktuelles Intervall', 'var(--ok)'], ['Mittelpunkte m', 'var(--info)']])));
          stepBtn.disabled = !rows.length || k >= rows.length;
          ctx = `Bisektion für f(x) = ${fIn.value} auf [${aIn.value}, ${bIn.value}], Genauigkeit ${tolIn.value}. f(a) = ${fmt(r.fa)}, f(b) = ${fmt(r.fb)}.`
            + (r.noSignChange ? ' Kein Vorzeichenwechsel.' : '') + (cc.undefinedAt != null || cc.jumpAt != null ? ' Hinweis auf Unstetigkeit.' : '')
            + (rows.length ? `\nSchritte (n, a, b, m, f(m)):\n${vis.map((w) => `${w.n}: [${fmt(w.a, 8)}, ${fmt(w.b, 8)}], m = ${fmt(w.m, 10)}, f(m) = ${fmt(w.fm, 4)}`).join('\n')}\nNäherung: ${fmt(r.root, 12)}` : '');
        } catch (e) { out.replaceChildren(U.err(e)); ctx = `Bisektion: f = ${fIn.value}; Fehler: ${e.message}`; }
      };
      const stepBtn = U.btn('Nächster Schritt', () => { shown++; render(); }, 'btn secondary');
      [fIn, aIn, bIn, tolIn].forEach((el) => { el.oninput = () => { shown = 6; render(); }; });
      render();
      root.append(
        h('div', { class: 'row' }, U.fld('f(x)', fIn), U.fld('a', aIn), U.fld('b', bIn), U.fld('Genauigkeit', tolIn)),
        h('div', { class: 'row' }, stepBtn, U.btn('Alle Schritte', () => { shown = 1000; render(); }, 'btn ghost'), U.btn('Von vorn', () => { shown = 1; render(); }, 'btn ghost'),
          U.btn('Beispiel: 1/x auf [−1, 1]', () => { fIn.value = '1/x'; aIn.value = '-1'; bIn.value = '1'; shown = 6; render(); }, 'btn ghost'),
          U.btn('Beispiel: cos x = x', () => { fIn.value = 'cos(x) - x'; aIn.value = '0'; bIn.value = '1'; shown = 6; render(); }, 'btn ghost')),
        out,
        h('div', { class: 'row' }, U.askBtn(() => [ctx, 'Erklär mir die Bisektion an diesem Beispiel und warum der Zwischenwertsatz die Nullstelle garantiert.'])));
    },
  });

  // =====================================================================
  // 5 Ableitung & Kurvendiskussion, Newton, L'Hospital (ana-5)
  // =====================================================================
  /** Polstellen und Definitionslücken auf [a, b] (ungefähr). */
  function breakPoints(f0, a, b, n = 1500) {
    const f = safe(f0);
    const xs = [], ys = [];
    for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; xs.push(x); ys.push(f(x)); }
    const out = [];
    const push = (x) => { if (!out.some((s) => Math.abs(s - x) < (b - a) * 1e-4)) out.push(x); };
    for (let i = 0; i < n; i++) {
      const u = ys[i], v = ys[i + 1];
      if (Number.isFinite(u) !== Number.isFinite(v)) push(Number.isFinite(u) ? xs[i + 1] : xs[i]);
      else if (Number.isFinite(u) && u !== 0 && v !== 0 && Math.sign(u) !== Math.sign(v)) {
        const r = bisectRoot(f, xs[i], xs[i + 1]);
        if (Math.abs(f(r)) > 1e3 * (1 + Math.abs(u) + Math.abs(v))) push(r);
      }
    }
    return out.sort((p, q) => p - q);
  }
  function curveDiscussion(node, a, b) {
    const f0 = simp(node);
    const d1 = deriveInfo(node), f1n = d1.node, f2n = D(f1n);
    const f = safe(((c) => (x) => c({ x }))(compile(node)));
    const f1 = safe(((c) => (x) => c({ x }))(compile(f1n)));
    const f2 = safe(((c) => (x) => c({ x }))(compile(f2n)));
    const zeros = findZeros(f, a, b);
    const crit = findZeros(f1, a, b);
    const infl = findZeros(f2, a, b);
    const poles = breakPoints(f, a, b);
    const dx = (b - a) * 1e-4;
    const extrema = crit.map((x) => {
      const y = f(x), s2 = f2(x);
      const tol = 1e-8 * (1 + Math.abs(s2) + Math.abs(f1(x + dx)) / dx);
      let kind;
      if (s2 > 1e-9) kind = 'min';
      else if (s2 < -1e-9) kind = 'max';
      else {
        const l = f1(x - dx), r = f1(x + dx);
        kind = l < 0 && r > 0 ? 'min' : l > 0 && r < 0 ? 'max' : 'sattel';
      }
      void tol;
      return { x, y, f2: s2, kind, by: Math.abs(s2) > 1e-9 ? 'f2' : 'vzw' };
    });
    const wps = infl.filter((x) => { const l = f2(x - dx), r = f2(x + dx); return Number.isFinite(l) && Number.isFinite(r) && Math.sign(l) !== Math.sign(r) && l !== 0 && r !== 0; }).map((x) => ({ x, y: f(x) }));
    const cuts = [a, ...[...crit, ...poles].filter((x) => x > a + dx && x < b - dx).sort((p, q) => p - q), b];
    const mono = [];
    for (let i = 0; i + 1 < cuts.length; i++) {
      const l = cuts[i], r = cuts[i + 1];
      if (r - l < dx) continue;
      const m = (l + r) / 2, s = f1(m);
      mono.push({ l, r, s, def: Number.isFinite(f(m)) });
    }
    const ccuts = [a, ...[...wps.map((w) => w.x), ...poles].filter((x) => x > a + dx && x < b - dx).sort((p, q) => p - q), b];
    const curv = [];
    for (let i = 0; i + 1 < ccuts.length; i++) { const l = ccuts[i], r = ccuts[i + 1]; if (r - l < dx) continue; curv.push({ l, r, s: f2((l + r) / 2) }); }
    // globale Extrema auf [a, b]
    const cand = [{ x: a, y: f(a), w: 'Rand' }, { x: b, y: f(b), w: 'Rand' }, ...extrema.map((e) => ({ x: e.x, y: e.y, w: 'kritisch' }))].filter((c) => Number.isFinite(c.y));
    const gmax = poles.length ? null : cand.reduce((p, c) => (c.y > p.y ? c : p), cand[0]);
    const gmin = poles.length ? null : cand.reduce((p, c) => (c.y < p.y ? c : p), cand[0]);
    return { f0, d1, f1n, f2n, f, f1, f2, zeros, crit, extrema, wps, poles, mono, curv, gmax, gmin };
  }
  /** Newton-Verfahren mit Konvergenzbeobachtung. */
  function newton(f0, df0, x0, steps = 8) {
    const f = safe(f0), df = safe(df0);
    const rows = [];
    let x = x0, stop = '';
    for (let n = 0; n <= steps; n++) {
      const fx = f(x), dfx = df(x);
      rows.push({ n, x, fx, dfx });
      if (!Number.isFinite(fx) || !Number.isFinite(dfx)) { stop = 'undef'; break; }
      if (fx === 0) { stop = 'exakt'; break; }
      if (dfx === 0) { stop = 'flach'; break; }
      if (n === steps) break;
      const nx = x - fx / dfx;
      if (!Number.isFinite(nx) || Math.abs(nx) > 1e12) { stop = 'divergent'; rows.push({ n: n + 1, x: nx, fx: NaN, dfx: NaN }); break; }
      x = nx;
    }
    const xi = rows[rows.length - 1].x;
    rows.forEach((r, i) => {
      r.err = Math.abs(r.x - xi);
      r.digits = r.err > 0 ? -Math.log10(r.err / Math.max(1, Math.abs(xi))) : Infinity;
      if (i > 0 && rows[i - 1].err > 0 && r.err > 0) { r.q1 = r.err / rows[i - 1].err; r.q2 = r.err / (rows[i - 1].err * rows[i - 1].err); }
    });
    // Beobachtung
    // Beobachtung über die Schrittweiten d_n = |x_{n+1} − x_n|
    const d = [];
    for (let i = 0; i + 1 < rows.length; i++) d.push(Math.abs(rows[i + 1].x - rows[i].x));
    const sc = 1e-13 * Math.max(1, Math.abs(xi));
    const dd = d.filter((v) => v > sc);
    const ratios = dd.slice(1).map((v, i) => v / dd[i]);
    const converged = Math.abs(rows[rows.length - 1].fx) <= 1e-10 * (1 + Math.abs(rows[0].fx)) || (d.length && d[d.length - 1] <= sc);
    let kind = 'unklar';
    if (stop === 'divergent' || stop === 'undef') kind = 'divergent';
    else if (stop === 'flach') kind = 'flach';
    else if (stop === 'exakt') kind = 'quadratisch';
    else if (dd.length >= 3 && dd[dd.length - 1] > dd[dd.length - 2] && dd[dd.length - 2] > dd[dd.length - 3] && dd[dd.length - 1] > 1) kind = 'divergent';
    else if (ratios.length >= 2) {
      const tail = ratios.slice(-3);
      const lin = tail.every((q) => q > 0.15 && q < 0.95) && Math.max(...tail) - Math.min(...tail) < 0.15;
      if (lin) kind = 'linear';
      else if (converged || ratios[ratios.length - 1] < 0.1) kind = 'quadratisch';
      else kind = 'nicht konvergiert';
    } else kind = converged ? 'quadratisch' : 'unklar';
    return { rows, xi, stop, kind };
  }
  /** L'Hospital mit numerischer Kontrolle. side: 0 beidseitig, 1 rechts, −1 links. */
  function lhospital(fnode, gnode, x0, side = 0) {
    const chain = [];
    let F = simp(fnode), G = simp(gnode), limit = null, status = '';
    const near = (c) => {
      const d = c({ x: x0 });
      if (Number.isFinite(d)) return d;
      // Folge der Werte bei h = 1e-3, 1e-6, 1e-9, 1e-12: wachsen die Beträge ohne kleiner werdende Zuwächse, ist es ±∞ (auch logarithmisch)
      const s = side || 1, v = [1e-3, 1e-6, 1e-9, 1e-12].map((hh) => c({ x: x0 + s * hh }));
      if (v.some((y) => !Number.isFinite(y))) return v.find((y) => !Number.isFinite(y) && !Number.isNaN(y)) || NaN;
      const A = v.map(Math.abs);
      const grows = A[1] > A[0] && A[2] > A[1] && A[3] > A[2] && (A[3] - A[2]) >= 0.5 * (A[2] - A[1]) && A[3] > 5;
      return grows ? (v[3] > 0 ? Infinity : -Infinity) : v[3];
    };
    for (let m = 0; m <= 4; m++) {
      const cF = compile(F), cG = compile(G);
      const vF = near(cF), vG = near(cG);
      const zero = (v) => Math.abs(v) < 1e-7, inf = (v) => !Number.isFinite(v) || Math.abs(v) > 1e7;
      const type = zero(vF) && zero(vG) ? '0/0' : inf(vF) && inf(vG) ? '∞/∞' : '';
      chain.push({ m, F, G, vF, vG, type });
      if (!type) {
        if (zero(vG)) { status = 'nenner0'; limit = NaN; }
        else { limit = vF / vG; status = m === 0 ? 'direkt' : 'ok'; }
        break;
      }
      if (m === 4) { status = 'offen'; break; }
      F = D(F); G = D(G);
      if (size(F) > 4000 || size(G) > 4000) { status = 'offen'; break; }
    }
    const cf = compile(fnode), cg = compile(gnode);
    const table = [];
    for (let k = 1; k <= 7; k++) {
      const hh = Math.pow(10, -k);
      const row = { h: hh };
      if (side >= 0) row.r = cf({ x: x0 + hh }) / cg({ x: x0 + hh });
      if (side <= 0) row.l = cf({ x: x0 - hh }) / cg({ x: x0 - hh });
      table.push(row);
    }
    const lastR = table[4].r != null ? table[4].r : table[4].l;
    return { chain, limit, status, table, numeric: lastR };
  }
  Object.assign(LOGIC, { curveDiscussion, newton, lhospital, breakPoints });

  const DERIV_TASKS = [
    () => `${ri(2, 5)}x^${ri(2, 4)}*sin(${ri(2, 3)}x)`,
    () => `e^(${ri(2, 4)}x)*x^${ri(2, 3)}`,
    () => `ln(x^2 + ${ri(1, 5)})`,
    () => `(x^2 + ${ri(1, 4)})/(x - ${ri(1, 3)})`,
    () => `sqrt(${ri(2, 5)}x^2 + 1)`,
    () => `sin(x)^${ri(2, 3)}`,
    () => `x*e^(-x^2)`,
    () => `arctan(${ri(2, 4)}x)`,
    () => `cos(x^${ri(2, 3)})`,
    () => `x^2*ln(x)`,
    () => `e^(sin(x))`,
    () => `(${ri(1, 3)}x + 1)^${ri(3, 5)}`,
  ];
  reg('ana-ableitung', {
    title: 'Ableitung und Kurvendiskussion',
    blurb: 'Symbolische Ableitungen mit den angewandten Regeln, Extrema, Wendepunkte und Monotonie; Newton-Verfahren Schritt für Schritt; L’Hospital-Helfer.',
    sections: ['ana-5'],
    mount(root, api) {
      const U = mkUI(api), { h } = api;
      // --- Kurvendiskussion ---
      const fIn = U.inp('ana-ab-f', 'x*e^(-x)', { style: { minWidth: '13em' } });
      const aIn = U.inp('ana-ab-a', '-1', { style: { width: '5em' } });
      const bIn = U.inp('ana-ab-b', '5', { style: { width: '5em' } });
      const out = h('div', { class: 'out' });
      let ctx1 = '';
      const render = () => {
        try {
          const node = parse(fIn.value);
          const a = evalNum(aIn.value, 'a'), b = evalNum(bIn.value, 'b');
          if (!(a < b)) throw new Error('Es muss a < b gelten.');
          const cd = curveDiscussion(node, a, b);
          const T = U.T, li = U.li;
          const derivBlock = U.col(
            U.p(T(`f(x) = ${toTex(node)}`, true)),
            U.p(T(`f'(x) = ${toTex(cd.f1n)}`, true)),
            U.p(T(`f''(x) = ${toTex(cd.f2n)}`, true)),
            U.p(U.b('Angewandte Regeln für f′: '), ...cd.d1.rules.map(([n, t], i) => [i ? ' · ' : '', n === 'Tabelle' ? '' : n + ' ', T(t)]).flat()),
            cd.d1.steps.length ? h('details', null, h('summary', { style: { cursor: 'pointer' } }, 'Ableitung Schritt für Schritt'),
              h('ol', { class: 'steps' }, cd.d1.steps.map((s) => li(U.b(s.label + ': '), T(`\\frac{d}{dx}\\left[${toTex(s.node)}\\right] = ${toTex(s.res)}`))))) : null);
          const items = [];
          items.push(li(U.b('Nullstellen von f: '), cd.zeros.length ? cd.zeros.map((x) => fmt(x, 8)).join(', ') : 'keine auf [a, b]'));
          if (cd.poles.length) items.push(li(U.b('Polstellen/Lücken: '), cd.poles.map((x) => '≈ ' + fmt(x, 6)).join(', ')));
          items.push(li(U.b('Kritische Punkte (f′ = 0): '), cd.extrema.length ? '' : 'keine auf [a, b]'));
          for (const e of cd.extrema) {
            const what = { min: 'lokales Minimum', max: 'lokales Maximum', sattel: 'kein Extremum (Sattelpunkt)' }[e.kind];
            items.push(li(T(`x_0 \\approx ${fmtTex(e.x, 8)}`), ': ', T(`f(x_0) \\approx ${fmtTex(e.y, 8)},\\ f''(x_0) \\approx ${fmtTex(e.f2, 4)}`), ' ⇒ ', h('b', null, what),
              e.by === 'f2' ? (e.kind === 'min' ? ' (f″ > 0)' : ' (f″ < 0)') : ' (f″ = 0: Vorzeichenwechsel von f′ geprüft)'));
          }
          items.push(li(U.b('Wendepunkte (Vorzeichenwechsel von f″): '), cd.wps.length ? cd.wps.map((w) => `(${fmt(w.x, 6)}, ${fmt(w.y, 6)})`).join(', ') : 'keine auf [a, b]'));
          if (cd.gmax && cd.gmin) items.push(li(U.b('Globale Extrema auf [a, b] '), '(kritische Punkte und Ränder vergleichen): Maximum ', T(`f(${fmtTex(cd.gmax.x, 6)}) = ${fmtTex(cd.gmax.y, 6)}`), ` (${cd.gmax.w}), Minimum `, T(`f(${fmtTex(cd.gmin.x, 6)}) = ${fmtTex(cd.gmin.y, 6)}`), ` (${cd.gmin.w}).`));
          const iv = (l, r) => `(${fmt(l, 4)}, ${fmt(r, 4)})`;
          const monoT = U.table(['Intervall', 'Vorzeichen f′', 'f ist'], cd.mono.map((m) => [iv(m.l, m.r), !m.def ? '–' : m.s > 0 ? '+' : m.s < 0 ? '−' : '0', !m.def ? 'nicht definiert' : m.s > 0 ? 'streng wachsend ↗' : m.s < 0 ? 'streng fallend ↘' : 'konstant']));
          const curvT = U.table(['Intervall', 'Vorzeichen f″', 'Krümmung'], cd.curv.map((m) => [iv(m.l, m.r), Number.isFinite(m.s) ? (m.s > 0 ? '+' : m.s < 0 ? '−' : '0') : '–', !Number.isFinite(m.s) ? '–' : m.s > 0 ? 'konvex (links gekrümmt)' : m.s < 0 ? 'konkav (rechts gekrümmt)' : '–']));
          const svg = plotFunctions([{ f: cd.f, color: 'var(--accent)', width: 2.2 }, { f: cd.f1, color: 'var(--info)', width: 1.6 }, { f: cd.f2, color: 'var(--muted)', width: 1.2, dash: '5 4' }], a, b, {
            extra: [...cd.extrema.map((e) => e.y)],
            after: (fr) => {
              cd.extrema.forEach((e) => { dot(fr, e.x, e.y, e.kind === 'sattel' ? 'var(--warn)' : 'var(--ok)', 4.5); label(fr, e.x, e.y, e.kind === 'max' ? 'Max' : e.kind === 'min' ? 'Min' : 'Sattel', 'var(--ok)', 0, e.kind === 'min' ? 16 : -8, 'middle'); });
              cd.wps.forEach((w) => { dot(fr, w.x, w.y, 'var(--warn)', 4); label(fr, w.x, w.y, 'WP', 'var(--warn)', 6, -6); });
              cd.zeros.forEach((x) => dot(fr, x, 0, 'var(--accent)', 3));
            },
            label: 'Graph von f, f′ und f″',
          });
          out.replaceChildren(U.col(derivBlock, h('ol', { class: 'steps' }, items), U.sub('Monotonie'), monoT, U.sub('Krümmung'), curvT, U.svg(svg),
            U.legend([['f', 'var(--accent)'], ["f′", 'var(--info)'], ["f″", 'var(--muted)', true], ['Extrema', 'var(--ok)'], ['Wendepunkte', 'var(--warn)']])));
          ctx1 = `Kurvendiskussion von f(x) = ${fIn.value} auf [${aIn.value}, ${bIn.value}].\nf'(x) = ${toStr(cd.f1n)}; f''(x) = ${toStr(cd.f2n)}. Regeln: ${cd.d1.rules.map((r) => r[0] === 'Tabelle' ? r[1] : r[0]).join(', ')}.\n`
            + `Nullstellen: ${cd.zeros.map((x) => fmt(x)).join(', ') || 'keine'}. Kritische Punkte: ${cd.extrema.map((e) => `${fmt(e.x)} (${e.kind}, f'' = ${fmt(e.f2)})`).join('; ') || 'keine'}. Wendepunkte: ${cd.wps.map((w) => fmt(w.x)).join(', ') || 'keine'}.\n`
            + `Monotonie: ${cd.mono.map((m) => `${iv(m.l, m.r)} ${m.s > 0 ? 'wachsend' : 'fallend'}`).join(', ')}.`;
        } catch (e) { out.replaceChildren(U.err(e)); ctx1 = `Kurvendiskussion: f = ${fIn.value}; Fehler: ${e.message}`; }
      };
      [fIn, aIn, bIn].forEach((el) => { el.oninput = render; });
      render();
      // --- Übung: ableiten ---
      const taskBox = h('div'), ansIn = U.inp('ana-ab-ans', '', { style: { minWidth: '16em' }, placeholder: "f'(x) = …" }), fb = h('div');
      let task = null;
      const newTask = () => {
        const src = pick(DERIV_TASKS)();
        task = { node: parse(src) };
        task.d = deriveInfo(task.node);
        taskBox.replaceChildren(U.p('Leite ab: ', U.T(`f(x) = ${toTex(task.node)}`)));
        ansIn.value = ''; fb.replaceChildren();
      };
      const sol = () => U.col(U.note('Lösung:'), U.p(U.T(`f'(x) = ${toTex(task.d.node)}`, true)),
        h('ol', { class: 'steps' }, task.d.steps.map((s) => U.li(U.b(s.label + ': '), U.T(`\\frac{d}{dx}\\left[${toTex(s.node)}\\right] = ${toTex(s.res)}`)))));
      const check = () => {
        try {
          const user = compile(parse(ansIn.value)), ref = compile(task.d.node), fc = compile(task.node);
          let tested = 0, ok = true;
          for (let i = 0; i < 400 && tested < 8; i++) {
            const x = -3 + 6 * Math.random();
            const r = ref({ x });
            if (!Number.isFinite(r) || !Number.isFinite(fc({ x }))) continue;
            const u = user({ x });
            tested++;
            if (!(Math.abs(u - r) <= 1e-7 * (1 + Math.abs(r)))) { ok = false; break; }
          }
          if (!tested) throw new Error('Konnte an keiner Stelle vergleichen.');
          fb.replaceChildren(U.col(U.p(h('b', { class: ok ? 'ok' : 'bad' }, ok ? 'Richtig! (an mehreren Zufallsstellen numerisch gleich)' : 'Leider falsch: An mindestens einer Stelle weicht dein Term ab.')), sol()));
        } catch (e) { fb.replaceChildren(U.err(e)); }
      };
      newTask();
      // --- Newton ---
      const nfIn = U.inp('ana-nw-f', 'x^3 - x - 1', { style: { minWidth: '12em' } });
      const nx0 = U.inp('ana-nw-x0', '1.5', { style: { width: '6em' } });
      const nSteps = U.inp('ana-nw-n', '6', { style: { width: '4em' } });
      const nOut = h('div', { class: 'out' });
      let ctx2 = '';
      const renderN = () => {
        try {
          const node = parse(nfIn.value);
          const dn = D(node);
          const f = ((c) => (x) => c({ x }))(compile(node)), df = ((c) => (x) => c({ x }))(compile(dn));
          const x0 = evalNum(nx0.value, 'x₀');
          const st = Math.round(evalNum(nSteps.value, 'Schritte'));
          if (st < 1 || st > 40) throw new Error('Bitte 1 bis 40 Schritte.');
          const r = newton(f, df, x0, st);
          const obs = {
            quadratisch: ['Quadratische Konvergenz: Die Fehler erfüllen ungefähr ', U.T('\\lvert x_{n+1} - \\xi\\rvert \\le C\\lvert x_n - \\xi\\rvert^2'), ' – die Zahl der richtigen Stellen verdoppelt sich etwa pro Schritt.'],
            linear: ['Nur lineare Konvergenz (der Fehler schrumpft pro Schritt etwa um einen festen Faktor). Typisch für eine mehrfache Nullstelle mit ', U.T("f'(\\xi) = 0"), '.'],
            divergent: [h('span', { class: 'bad' }, 'Das Verfahren divergiert oder verlässt den Definitionsbereich. Anderen Startwert wählen (oder erst Bisektion).')],
            flach: [h('span', { class: 'bad' }, "f′(xₙ) = 0: Die Tangente ist waagrecht und hat keine Nullstelle. Anderen Startwert wählen.")],
            'nicht konvergiert': [h('span', { class: 'warn' }, 'Nach diesen Schritten ist f(xₙ) noch nicht klein: mehr Schritte oder besserer Startwert.')],
            unklar: ['Zu wenige Schritte für eine Aussage.'],
          }[r.kind];
          const tbl = U.table(['n', 'xₙ', 'f(xₙ)', "f′(xₙ)", '|xₙ − ξ|', 'richtige Stellen', '|eₙ₊₁|/|eₙ|²'], r.rows.map((w) => [String(w.n), fmt(w.x, 14), fmt(w.fx, 3), fmt(w.dfx, 5), w.err === 0 ? '0' : fmt(w.err, 2), Number.isFinite(w.digits) ? (w.digits > 0 ? w.digits.toFixed(1) : '0') : '≥ 15', w.q2 != null ? fmt(w.q2, 3) : '–']));
          const shownRows = r.rows.slice(0, 3).filter((w) => Number.isFinite(w.fx) && w.dfx);
          const pts = r.rows.map((w) => w.x).filter(Number.isFinite);
          const lo = Math.min(...pts, x0), hi = Math.max(...pts, x0), w0 = Math.max(hi - lo, 0.5);
          const svg = plotFunctions([{ f, color: 'var(--accent)' }], lo - 0.4 * w0, hi + 0.4 * w0, {
            after: (fr) => shownRows.forEach((w, i) => {
              const nx = w.x - w.fx / w.dfx;
              seg(fr, w.x, 0, w.x, w.fx, 'var(--muted)', 1, '3 3');
              seg(fr, w.x, w.fx, nx, 0, COLORS[(i + 1) % COLORS.length], 1.6);
              dot(fr, w.x, w.fx, COLORS[(i + 1) % COLORS.length], 3.5);
              label(fr, w.x, 0, 'x' + w.n, 'var(--ink)', 0, 16, 'middle');
            }),
            label: 'Newton-Tangenten',
          });
          nOut.replaceChildren(U.col(
            U.p(U.T(`x_{n+1} = x_n - \\frac{f(x_n)}{f'(x_n)},\\qquad f'(x) = ${toTex(dn)}`, true)),
            tbl, U.p(U.b('Beobachtung: '), ...obs),
            U.note('ξ ist hier der letzte berechnete Wert; die Fehlerspalten sind daher Schätzungen.'),
            U.svg(svg), U.legend([['f', 'var(--accent)'], ['Tangenten der ersten Schritte', 'var(--info)']])));
          ctx2 = `Newton-Verfahren für f(x) = ${nfIn.value}, f'(x) = ${toStr(dn)}, Start x0 = ${nx0.value}.\n${r.rows.map((w) => `x_${w.n} = ${fmt(w.x, 14)}, f = ${fmt(w.fx, 3)}`).join('\n')}\nBeobachtung: ${r.kind}.`;
        } catch (e) { nOut.replaceChildren(U.err(e)); ctx2 = `Newton: f = ${nfIn.value}; Fehler: ${e.message}`; }
      };
      [nfIn, nx0, nSteps].forEach((el) => { el.oninput = renderN; });
      renderN();
      // --- L'Hospital ---
      const lfIn = U.inp('ana-lh-f', 'e^x - 1 - x', { style: { minWidth: '11em' } });
      const lgIn = U.inp('ana-lh-g', 'x^2', { style: { minWidth: '8em' } });
      const lx0 = U.inp('ana-lh-x0', '0', { style: { width: '5em' } });
      const lside = U.sel('ana-lh-side', [['0', 'beidseitig'], ['1', 'von rechts (x → x₀⁺)'], ['-1', 'von links (x → x₀⁻)']], '0');
      const lOut = h('div', { class: 'out' });
      let ctx3 = '';
      const renderL = () => {
        try {
          const fn0 = parse(lfIn.value), gn0 = parse(lgIn.value);
          const x0 = evalNum(lx0.value, 'x₀'), side = Number(lside.value) || 0;
          const r = lhospital(fn0, gn0, x0, side);
          const arrow = side > 0 ? `x \\to ${niceTex(x0)}^+` : side < 0 ? `x \\to ${niceTex(x0)}^-` : `x \\to ${niceTex(x0)}`;
          const items = r.chain.map((c, i) => {
            const q = `\\frac{${c.m ? toTex(c.F) : toTex(fn0)}}{${c.m ? toTex(c.G) : toTex(gn0)}}`;
            const lbl = c.m === 0 ? 'Ausgangsquotient' : `${c.m}. Ableitung von Zähler und Nenner (getrennt, nicht Quotientenregel!)`;
            return U.li(U.b(lbl + ': '), U.T(q, true), 'Grenzwerte: Zähler → ', U.T(fmtTex(c.vF, 5)), ', Nenner → ', U.T(fmtTex(c.vG, 5)),
              c.type ? [' ⇒ Typ ', h('b', null, c.type), i < r.chain.length - 1 ? ', L’Hospital anwenden.' : ''] : '.');
          });
          let concl;
          if (r.status === 'direkt') concl = ['Kein unbestimmter Ausdruck: Der Grenzwert ist einfach ', U.T(`${fmtTex(r.limit, 8)}`), '. L’Hospital ist hier gar nicht anwendbar (und auch nicht nötig).'];
          else if (r.status === 'ok') concl = ['Ergebnis: ', U.T(`\\lim_{${arrow}} \\frac{f(x)}{g(x)} = ${niceTex(r.limit)}`), '.'];
          else if (r.status === 'nenner0') concl = [h('span', { class: 'warn' }, 'Der Nenner geht gegen 0, der Zähler nicht: Der Quotient wird betragsmäßig unbeschränkt; der Grenzwert existiert nicht als reelle Zahl (einseitig ggf. ±∞).')];
          else concl = [h('span', { class: 'warn' }, 'Nach mehreren Anwendungen bleibt der Ausdruck unbestimmt. Umformen hilft oft (z. B. ln x/(1/x) bei x ln x). Siehe numerische Kontrolle.')];
          const tbl = U.table(['h', ...(side >= 0 ? ['f/g bei x₀ + h'] : []), ...(side <= 0 ? ['f/g bei x₀ − h'] : [])], r.table.map((w) => [fmt(w.h), ...(side >= 0 ? [fmt(w.r, 10)] : []), ...(side <= 0 ? [fmt(w.l, 10)] : [])]));
          lOut.replaceChildren(U.col(h('ol', { class: 'steps' }, items), U.p(...concl), U.sub('Numerische Kontrolle'), tbl,
            U.note('Bei sehr kleinem h kann Auslöschung die Werte verfälschen (Kapitel 1: Gleitkomma).')));
          ctx3 = `L'Hospital: lim_{x→${lx0.value}${side > 0 ? '+' : side < 0 ? '-' : ''}} (${lfIn.value})/(${lgIn.value}). Kette: ${r.chain.map((c) => `m=${c.m}: ${toStr(c.F)} / ${toStr(c.G)} → ${fmt(c.vF)}/${fmt(c.vG)} ${c.type}`).join('; ')}. Ergebnis: ${r.status} ${fmt(r.limit)}; numerisch ${fmt(r.numeric, 8)}.`;
        } catch (e) { lOut.replaceChildren(U.err(e)); ctx3 = `L'Hospital: Fehler ${e.message}`; }
      };
      [lfIn, lgIn, lx0].forEach((el) => { el.oninput = renderL; });
      lside.onchange = renderL;
      renderL();
      root.append(
        U.sub('Ableitung und Kurvendiskussion'),
        h('div', { class: 'row' }, U.fld('f(x)', fIn), U.fld('von a', aIn), U.fld('bis b', bIn),
          U.btn('Stoff: x·e^(−x)', () => { fIn.value = 'x*e^(-x)'; aIn.value = '-1'; bIn.value = '5'; render(); }, 'btn ghost'),
          U.btn('x³ (Sattel)', () => { fIn.value = 'x^3'; aIn.value = '-2'; bIn.value = '2'; render(); }, 'btn ghost'),
          U.btn('xˣ', () => { fIn.value = 'x^x'; aIn.value = '0.05'; bIn.value = '2'; render(); }, 'btn ghost')),
        U.note('Nullstellen, Extrema und Wendepunkte werden numerisch auf [a, b] gesucht (Vorzeichenwechsel und Berührstellen).'),
        out,
        h('div', { class: 'row' }, U.askBtn(() => [ctx1, 'Erklär mir diese Kurvendiskussion und die Ableitungsschritte.'])),
        h('div', { class: 'out', style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
          h('div', { class: 'row', style: { justifyContent: 'space-between', alignItems: 'center' } }, h('b', null, 'Übung: Ableiten'), U.btn('Neue Aufgabe', newTask, 'btn secondary')),
          taskBox,
          h('div', { class: 'row' }, U.fld("f′(x) =", ansIn), U.btn('Prüfen', check), U.btn('Lösung zeigen', () => fb.replaceChildren(sol()), 'btn ghost')),
          fb),
        U.sub('Newton-Verfahren'),
        h('div', { class: 'row' }, U.fld('f(x)', nfIn), U.fld('Startwert x₀', nx0), U.fld('Schritte', nSteps),
          U.btn('Doppelte Nullstelle (x−1)²', () => { nfIn.value = '(x-1)^2'; nx0.value = '2'; nSteps.value = '10'; renderN(); }, 'btn ghost'),
          U.btn('Schlechter Start: arctan', () => { nfIn.value = 'arctan(x)'; nx0.value = '1.5'; nSteps.value = '6'; renderN(); }, 'btn ghost')),
        nOut,
        h('div', { class: 'row' }, U.askBtn(() => [ctx2, 'Erklär mir an dieser Tabelle, wie das Newton-Verfahren konvergiert (oder warum nicht).'])),
        U.sub('L’Hospital-Helfer'),
        h('div', { class: 'row' }, U.fld('Zähler f(x)', lfIn), U.fld('Nenner g(x)', lgIn), U.fld('x₀', lx0), U.fld('Richtung', lside),
          U.btn('(1 − cos x)/x²', () => { lfIn.value = '1 - cos(x)'; lgIn.value = 'x^2'; lx0.value = '0'; renderL(); }, 'btn ghost'),
          U.btn('cos x / x (kein Fall)', () => { lfIn.value = 'cos(x)'; lgIn.value = 'x'; lx0.value = '0'; renderL(); }, 'btn ghost')),
        lOut,
        h('div', { class: 'row' }, U.askBtn(() => [ctx3, 'Erklär mir diesen Grenzwert mit L’Hospital und wann die Regel anwendbar ist.'])));
    },
  });

  // =====================================================================
  // 6 Taylor-Labor (ana-6)
  // =====================================================================
  /** Taylorpolynom T_n um x0 mit symbolischen Ableitungen; Restgliedschranke auf [a, b]. */
  function taylor(node, x0, n) {
    if (!Number.isInteger(n) || n < 0 || n > 12) throw new Error('Der Grad n muss eine ganze Zahl von 0 bis 12 sein.');
    const ders = nthDerivs(node, n + 1);
    const fs = ders.map((d) => ((c) => (x) => c({ x }))(compile(d)));
    const vals = fs.slice(0, n + 1).map((g) => g(x0));
    vals.forEach((v, k) => { if (!Number.isFinite(v)) throw new Error(`f${k ? '^(' + k + ')' : ''}(x₀) ist nicht definiert – f ist in x₀ nicht ${n}-mal differenzierbar. Anderen Entwicklungspunkt wählen.`); });
    const coefs = vals.map((v, k) => v / factorial(k));
    const T = (x) => { let s = 0, p = 1; for (let k = 0; k <= n; k++) { s += coefs[k] * p; p *= x - x0; } return s; };
    return { ders, fs, vals, coefs, T, f: fs[0], fn1: fs[n + 1] };
  }
  function taylorTex(coefs, x0) {
    const base = x0 === 0 ? 'x' : `(x ${x0 < 0 ? '+' : '-'} ${niceTex(Math.abs(x0))})`;
    let s = '';
    coefs.forEach((c, k) => {
      if (Math.abs(c) < 1e-14) return;
      const mk = Math.abs(c) * factorial(k), mr = Math.round(mk);
      let nv = niceValue(Math.abs(c), 1e-10 * (1 + Math.abs(c)));
      if (!nv && mr > 0 && Math.abs(mk - mr) < 1e-7 * (1 + mk)) { const g = gcd(mr, factorial(k)); nv = { tex: ratTex(mr / g, factorial(k) / g) }; }
      let ct = nv ? nv.tex : fmtTex(Math.abs(c), 8);
      const pw = k === 0 ? '' : k === 1 ? base : `${base}^{${k}}`;
      if (k > 0 && ct === '1') ct = '';
      else if (k > 0 && /^\\frac\{1\}\{(\d+)\}$/.test(ct)) { const q = ct.match(/^\\frac\{1\}\{(\d+)\}$/)[1]; ct = ''; s += (s ? (c < 0 ? ' - ' : ' + ') : c < 0 ? '-' : '') + `\\frac{${pw}}{${q}}`; return; }
      s += (s ? (c < 0 ? ' - ' : ' + ') : c < 0 ? '-' : '') + ct + (ct && pw && !/^\\frac/.test(ct) ? '' : ct && pw ? ' ' : '') + pw;
    });
    return s || '0';
  }
  /** max |g| auf [a, b] durch Abtasten (plus Ränder). */
  function maxAbs(g0, a, b, n = 2000) {
    const g = safe(g0);
    let m = 0, at = a;
    for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n, y = Math.abs(g(x)); if (!Number.isFinite(y)) return { m: Infinity, at: x }; if (y > m) { m = y; at = x; } }
    return { m, at };
  }
  function lagrange(tay, x0, n, a, b) {
    const K = maxAbs(tay.fn1, a, b);
    const r = Math.max(Math.abs(a - x0), Math.abs(b - x0));
    const bound = K.m / factorial(n + 1) * Math.pow(r, n + 1);
    const err = maxAbs((x) => tay.f(x) - tay.T(x), a, b);
    return { K: K.m, Kat: K.at, r, bound, err: err.m, errAt: err.at };
  }
  Object.assign(LOGIC, { taylor, taylorTex, lagrange, maxAbs });

  reg('ana-taylor', {
    title: 'Taylor-Labor',
    blurb: 'Taylorpolynom Tₙ um x₀ mit symbolischen Ableitungen, Plot f gegen Tₙ, tatsächlicher Fehler und Lagrange-Restgliedschranke auf einem Intervall.',
    sections: ['ana-6'],
    mount(root, api) {
      const U = mkUI(api), { h } = api;
      const fIn = U.inp('ana-ta-f', 'e^x', { style: { minWidth: '12em' } });
      const x0In = U.inp('ana-ta-x0', '0', { style: { width: '5em' } });
      const nIn = U.inp('ana-ta-n', '3', { style: { width: '4em' } });
      const aIn = U.inp('ana-ta-a', '-1', { style: { width: '5em' } });
      const bIn = U.inp('ana-ta-b', '1', { style: { width: '5em' } });
      const xIn = U.inp('ana-ta-x', '0.5', { style: { width: '5em' } });
      const out = h('div', { class: 'out' });
      let ctx = '';
      const render = () => {
        try {
          const node = parse(fIn.value);
          const x0 = evalNum(x0In.value, 'x₀'), n = Math.round(evalNum(nIn.value, 'n'));
          const a = evalNum(aIn.value, 'a'), b = evalNum(bIn.value, 'b'), xp = evalNum(xIn.value, 'x');
          if (!(a < b)) throw new Error('Für das Intervall muss a < b gelten.');
          if (x0 < a || x0 > b) throw new Error('Das Intervall [a, b] muss den Entwicklungspunkt x₀ enthalten.');
          const tay = taylor(node, x0, n);
          const lg = lagrange(tay, x0, n, a, b);
          const T = U.T;
          const derRows = tay.ders.slice(0, n + 2).map((d, k) => [k === 0 ? 'f' : k <= 3 ? 'f' + "′".repeat(k) : `f^(${k})`, T(toTex(d).length > 160 ? '\\text{(länglich)}' : toTex(d)), k <= n ? fmt(tay.vals[k], 8) : '–', k <= n ? T(niceTex(tay.coefs[k])) : '(für das Restglied)']);
          const Ttex = taylorTex(tay.coefs, x0);
          // Punkt x
          const lo = Math.min(x0, xp), hi = Math.max(x0, xp);
          const Kx = maxAbs(tay.fn1, lo, hi === lo ? lo + 1e-12 : hi);
          const fx = tay.f(xp), Tx = tay.T(xp), bx = Kx.m / factorial(n + 1) * Math.pow(Math.abs(xp - x0), n + 1);
          const items = [
            U.li('Ableitungen symbolisch bis zur Ordnung n + 1 = ' + (n + 1) + ', dann ', T(`c_k = \\frac{f^{(k)}(x_0)}{k!}`), ' (Tabelle).'),
            U.li(U.b('Taylorpolynom: '), T(`T_{${n}}(x) = ${Ttex}`, true)),
            U.li(U.b('Lagrange-Restglied: '), T(`R_{${n}}(x) = \\frac{f^{(${n + 1})}(\\xi)}{${n + 1}!}(x - x_0)^{${n + 1}}`), ' mit ξ zwischen x₀ und x. Das ξ ist unbekannt, also schätzt man ', T(`\\lvert f^{(${n + 1})}\\rvert`), ' auf dem ganzen Intervall ab.'),
            U.li(U.b(`Auf [${fmt(a)}, ${fmt(b)}]: `), T(`K = \\max \\lvert f^{(${n + 1})}\\rvert \\approx ${fmtTex(lg.K)}`), ` (bei x ≈ ${fmt(lg.Kat, 4)}, numerisch), also `,
              T(`\\lvert f(x) - T_{${n}}(x)\\rvert \\le \\frac{K}{${n + 1}!}\\,${fmtTex(lg.r)}^{${n + 1}} \\approx ${fmtTex(lg.bound, 3)}`), '. Tatsächlicher größter Fehler: ', T(fmtTex(lg.err, 3)), ` (bei x ≈ ${fmt(lg.errAt, 4)}).`,
              lg.err <= lg.bound * (1 + 1e-9) + 1e-15 ? h('span', { class: 'ok' }, ' Schranke eingehalten.') : h('span', { class: 'bad' }, ' Schranke verletzt – das Maximum von K wurde numerisch unterschätzt.')),
            U.li(U.b(`An der Stelle x = ${fmt(xp)}: `), T(`T_{${n}}(${fmtTex(xp)}) = ${fmtTex(Tx, 10)},\\ f(${fmtTex(xp)}) = ${fmtTex(fx, 10)}`), ', Fehler ', T(fmtTex(Math.abs(fx - Tx), 3)), ', Schranke (K nur zwischen x₀ und x) ', T(fmtTex(bx, 3)), '.'),
          ];
          const pa = a - 0.25 * (b - a), pb = b + 0.25 * (b - a);
          const svg1 = plotFunctions([{ f: tay.f, color: 'var(--accent)', width: 2.4 }, { f: tay.T, color: 'var(--info)', width: 1.8, dash: '6 4' }], pa, pb, {
            yr: autoRange([tay.f], pa, pb, { extra: [tay.T(a), tay.T(b)] }),
            before: (fr) => box(fr, a, fr.ymin, b, fr.ymax, 'var(--ok)', 0.08),
            after: (fr) => { dot(fr, x0, tay.f(x0), 'var(--warn)', 4.5); label(fr, x0, tay.f(x0), 'x₀', 'var(--warn)'); dot(fr, xp, Tx, 'var(--info)', 3.5); },
            label: 'f und Taylorpolynom',
          });
          const err = (x) => Math.abs(tay.f(x) - tay.T(x));
          const bnd = (x) => lg.K / factorial(n + 1) * Math.pow(Math.abs(x - x0), n + 1);
          const svg2 = plotFunctions([{ f: err, color: 'var(--bad)', width: 2 }, { f: bnd, color: 'var(--warn)', width: 1.6, dash: '5 4' }], a, b, { yr: [0, Math.max(lg.bound, lg.err, 1e-300) * 1.1], H: 220, label: 'Fehler und Schranke' });
          out.replaceChildren(U.col(h('ol', { class: 'steps' }, items),
            U.table(['', 'Ableitung', 'Wert in x₀', 'cₖ = f⁽ᵏ⁾(x₀)/k!'], derRows),
            U.svg(svg1), U.legend([['f', 'var(--accent)'], [`T${n}`, 'var(--info)', true], ['Intervall [a, b]', 'var(--ok)']]),
            U.sub('Fehler auf [a, b]'), U.svg(svg2), U.legend([['|f − Tₙ|', 'var(--bad)'], ['Lagrange-Schranke K/(n+1)!·|x − x₀|ⁿ⁺¹', 'var(--warn)', true]])));
          ctx = `Taylor-Labor: f(x) = ${fIn.value}, x0 = ${x0In.value}, n = ${n}, Intervall [${aIn.value}, ${bIn.value}].\nT_n(x) = ${tay.coefs.map((c, k) => `${fmt(c, 8)}·(x−x0)^${k}`).join(' + ')}.\n`
            + `K = max|f^(${n + 1})| ≈ ${fmt(lg.K)}, Schranke ${fmt(lg.bound)}, tatsächlicher max. Fehler ${fmt(lg.err)}. Bei x = ${fmt(xp)}: T = ${fmt(Tx, 10)}, f = ${fmt(fx, 10)}, Schranke ${fmt(bx)}.`;
        } catch (e) { out.replaceChildren(U.err(e)); ctx = `Taylor-Labor: f = ${fIn.value}; Fehler: ${e.message}`; }
      };
      [fIn, x0In, nIn, aIn, bIn, xIn].forEach((el) => { el.oninput = render; });
      const preset = (lab, f, x0, n, a, b, x) => U.btn(lab, () => { fIn.value = f; x0In.value = x0; nIn.value = n; aIn.value = a; bIn.value = b; xIn.value = x; render(); }, 'btn ghost');
      render();
      root.append(
        h('div', { class: 'row' }, U.fld('f(x)', fIn), U.fld('x₀', x0In), U.fld('Grad n', nIn), U.fld('Intervall a', aIn), U.fld('b', bIn), U.fld('Stelle x', xIn)),
        h('div', { class: 'row' },
          preset('eˣ, n = 3', 'e^x', '0', '3', '-1', '1', '0.5'),
          preset('Stoff: sin(0.5) mit T₃', 'sin(x)', '0', '3', '0', '0.5', '0.5'),
          preset('Stoff: √1.1 mit T₂', 'sqrt(1+x)', '0', '2', '0', '0.1', '0.1'),
          preset('ln(1+x)', 'ln(1+x)', '0', '5', '-0.5', '0.9', '0.5')),
        U.note('K wird numerisch durch Abtasten bestimmt; für einen Beweis musst du |f⁽ⁿ⁺¹⁾| von Hand abschätzen. Tipp aus dem Stoff: Ist der nächste Koeffizient 0 (z. B. sin, T₃ = T₄), darf man das kleinere Restglied R₄ nehmen.'),
        out,
        h('div', { class: 'row' }, U.askBtn(() => [ctx, 'Erklär mir dieses Taylorpolynom und wie ich die Lagrange-Fehlerschranke von Hand begründe.'])));
    },
  });

  // =====================================================================
  // 7 Integral-Labor (ana-7)
  // =====================================================================
  function riemannSum(f0, a, b, n, kind) {
    const f = safe(f0), h = (b - a) / n;
    let s = 0;
    for (let i = 0; i < n; i++) { const x = kind === 'links' ? a + i * h : kind === 'rechts' ? a + (i + 1) * h : a + (i + 0.5) * h; s += f(x); }
    return s * h;
  }
  function trapez(f0, a, b, n) {
    const f = safe(f0), h = (b - a) / n;
    let s = (f(a) + f(b)) / 2;
    for (let i = 1; i < n; i++) s += f(a + i * h);
    return s * h;
  }
  function simpson(f0, a, b, n) {
    if (n % 2) throw new Error('Die Simpsonregel braucht eine gerade Anzahl n von Teilintervallen.');
    const f = safe(f0), h = (b - a) / n;
    let s = f(a) + f(b);
    for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h);
    return s * h / 3;
  }
  /** Hochgenaue Referenz (tanh-sinh), auch für ±∞ über x = a + t/(1 − t). */
  function integralRef(f0, a, b) {
    const f = safe(f0);
    if (a === -Infinity && b === Infinity) { const l = integralRef(f, -Infinity, 0), r = integralRef(f, 0, Infinity); return { value: l.value + r.value, err: l.err + r.err }; }
    if (b === Infinity) return tanhSinh((t) => { const u = 1 - t; return f(a + t / u) / (u * u); }, 0, 1);
    if (a === -Infinity) return tanhSinh((t) => { const u = 1 - t; return f(b - t / u) / (u * u); }, 0, 1);
    return tanhSinh(f, a, b);
  }
  /** Uneigentliches Integral als Grenzwert: Tabelle der Teilintegrale und Konvergenzindiz. */
  function improper(f0, a, b) {
    const f = safe(f0);
    const rows = [];
    let mode;
    if (b === Infinity && Number.isFinite(a)) {
      mode = 'oben';
      for (let k = 1; k <= 6; k++) { const R = Math.max(a, 0) + Math.pow(10, k); rows.push({ p: R, I: tanhSinh(f, a, R).value }); }
    } else if (a === -Infinity && Number.isFinite(b)) {
      mode = 'unten';
      for (let k = 1; k <= 6; k++) { const R = Math.min(b, 0) - Math.pow(10, k); rows.push({ p: R, I: tanhSinh(f, R, b).value }); }
    } else if (Number.isFinite(a) && Number.isFinite(b)) {
      const ea = Number.isFinite(f(a)), eb = Number.isFinite(f(b));
      if (ea && eb) mode = 'eigentlich';
      else if (!ea) { mode = 'links'; for (let k = 1; k <= 8; k++) { const e = Math.pow(10, -k) * (b - a); rows.push({ p: e, I: tanhSinh(f, a + e, b).value }); } }
      else { mode = 'rechts'; for (let k = 1; k <= 8; k++) { const e = Math.pow(10, -k) * (b - a); rows.push({ p: e, I: tanhSinh(f, a, b - e).value }); } }
    } else throw new Error('Für beidseitig unendliche Grenzen bitte bei 0 aufteilen und beide Teile einzeln untersuchen.');
    let verdict = 'konvergent', value = NaN;
    if (rows.length) {
      const d = rows.slice(1).map((r, i) => Math.abs(r.I - rows[i].I));
      const last = d[d.length - 1], prev = d[d.length - 2];
      const scale = 1 + Math.abs(rows[rows.length - 1].I);
      if (!rows.every((r) => Number.isFinite(r.I))) verdict = 'divergent';
      else if (last < 1e-9 * scale || (last < 0.7 * prev && d[d.length - 3] && prev < 0.7 * d[d.length - 3])) verdict = 'konvergent';
      else verdict = 'divergent';
      if (verdict === 'konvergent') {
        const ref = integralRef(f, a, b);
        value = Number.isFinite(ref.value) ? ref.value : rows[rows.length - 1].I;
        if (Math.abs(value - rows[rows.length - 1].I) > 1e-2 * scale + 10 * last) value = rows[rows.length - 1].I;
      }
    } else value = integralRef(f, a, b).value;
    return { mode, rows, verdict, value };
  }
  /** Stammfunktions-Probe: F' = f an Zufallsstellen. */
  function checkAntiderivative(fNode, FNode, a, b, rand = Math.random) {
    const dF = D(FNode);
    const f = compile(fNode), g = compile(dF);
    const pts = [];
    for (let i = 0; i < 300 && pts.length < 9; i++) {
      const x = a + (b - a) * rand();
      const fv = f({ x }), gv = g({ x });
      if (!Number.isFinite(fv) || !Number.isFinite(gv)) continue;
      pts.push({ x, f: fv, dF: gv, ok: Math.abs(fv - gv) <= 1e-7 * (1 + Math.abs(fv)) });
    }
    return { dF, pts, ok: pts.length > 0 && pts.every((p) => p.ok) };
  }
  Object.assign(LOGIC, { riemannSum, trapez, simpson, integralRef, improper, checkAntiderivative });

  reg('ana-integral', {
    title: 'Integral-Labor',
    blurb: 'Riemann-Summen mit Rechtecken, Trapez- und Simpsonregel mit Fehlervergleich, uneigentliche Integrale als Grenzwert und eine Stammfunktions-Probe.',
    sections: ['ana-7'],
    mount(root, api) {
      const U = mkUI(api), { h } = api;
      const T = U.T;
      // --- Numerische Integration ---
      const fIn = U.inp('ana-in-f', '1/(1+x^2)', { style: { minWidth: '12em' } });
      const aIn = U.inp('ana-in-a', '0', { style: { width: '5em' } });
      const bIn = U.inp('ana-in-b', '1', { style: { width: '5em' } });
      const nIn = U.inp('ana-in-n', '4', { style: { width: '4em' } });
      const KINDS = [['mitte', 'Mittelpunkt'], ['links', 'linke Randpunkte'], ['rechts', 'rechte Randpunkte'], ['trapez', 'Trapeze']];
      const kind = U.sel('ana-in-kind', KINDS, 'trapez');
      const out = h('div', { class: 'out' });
      let ctx1 = '';
      const render = () => {
        try {
          const { node, f } = fun1(fIn.value);
          const a = evalNum(aIn.value, 'a'), b = evalNum(bIn.value, 'b'), n = Math.round(evalNum(nIn.value, 'n'));
          if (!(a < b)) throw new Error('Es muss a < b gelten.');
          if (n < 1 || n > 100000) throw new Error('n muss zwischen 1 und 100000 liegen.');
          const k = KINDS.some(([v]) => v === kind.value) ? kind.value : 'trapez';
          const ref = integralRef(f, a, b);
          if (!Number.isFinite(ref.value)) throw new Error('Die Referenz konnte nicht berechnet werden (f auf [a, b] nicht integrierbar oder nicht definiert?).');
          const I = ref.value;
          const ne = n % 2 ? n + 1 : n;
          const res = [
            ['Riemann, linke Randpunkte', riemannSum(f, a, b, n, 'links'), n], ['Riemann, rechte Randpunkte', riemannSum(f, a, b, n, 'rechts'), n], ['Riemann, Mittelpunkte', riemannSum(f, a, b, n, 'mitte'), n],
            [`Trapez T${n}`, trapez(f, a, b, n), n], [`Simpson S${ne}`, simpson(f, a, b, ne), ne],
          ];
          const tbl = U.table(['Verfahren', 'n', 'Ergebnis', 'Fehler zur Referenz'], res.map(([nm, v, nn]) => [nm, String(nn), fmt(v, 10), fmt(Math.abs(v - I), 3)]));
          const halv = [n, 2 * n, 4 * n, 8 * n].map((m) => { const me = m % 2 ? m + 1 : m; return { m, eT: Math.abs(trapez(f, a, b, m) - I), eS: Math.abs(simpson(f, a, b, me) - I), me }; });
          const tbl2 = U.table(['n', 'Fehler Trapez', 'Quotient', 'Fehler Simpson', 'Quotient'], halv.map((r, i) => [String(r.m), fmt(r.eT, 3), i && r.eT > 1e-15 ? fmt(halv[i - 1].eT / r.eT, 3) : '–', fmt(r.eS, 3), i && r.eS > 1e-14 ? fmt(halv[i - 1].eS / r.eS, 3) : '–']));
          const M2 = maxAbs(((c) => (x) => c({ x }))(compile(D(D(node)))), a, b).m;
          let M4 = NaN;
          try { const d4 = nthDerivs(node, 4, 'x', 60000)[4]; M4 = maxAbs(((c) => (x) => c({ x }))(compile(d4)), a, b).m; } catch (e) { M4 = NaN; }
          const hh = (b - a) / n, he = (b - a) / ne;
          const items = [
            U.li(U.b('Referenz '), '(doppelt-exponentielle Quadratur; für glatte f etwa 13 Stellen, bei Knicken im Inneren weniger): ', T(`\\int_{${niceTex(a)}}^{${niceTex(b)}} ${toTex(node)}\\,dx \\approx ${fmtTex(I, 12)}`), (() => { const nv = niceValue(I, 1e-10 * (1 + Math.abs(I))); return nv ? [' ', T(`= ${nv.tex}`), ' (vermutlich)'] : ''; })()),
            U.li(U.b('Trapezregel: '), T(`T_n = h\\left(\\tfrac{f(x_0)}{2} + f(x_1) + \\dots + f(x_{n-1}) + \\tfrac{f(x_n)}{2}\\right)`), ', Schranke ', T(`\\frac{(b-a)h^2}{12}\\max\\lvert f''\\rvert \\approx ${fmtTex((b - a) * hh * hh / 12 * M2, 3)}`), ` mit max|f″| ≈ ${fmt(M2, 4)}.`),
            U.li(U.b('Simpsonregel '), '(n gerade): ', T(`S_n = \\frac h3\\bigl(f(x_0) + 4f(x_1) + 2f(x_2) + \\dots + 4f(x_{n-1}) + f(x_n)\\bigr)`), Number.isFinite(M4) ? [', Schranke ', T(`\\frac{(b-a)h^4}{180}\\max\\lvert f^{(4)}\\rvert \\approx ${fmtTex((b - a) * Math.pow(he, 4) / 180 * M4, 3)}`), ` mit max|f⁽⁴⁾| ≈ ${fmt(M4, 4)}.`] : '.'),
            U.li('Halbiert man h, wird der Trapezfehler etwa 4-mal, der Simpsonfehler etwa 16-mal kleiner (Tabelle unten, Spalten „Quotient“). Simpson ist für Polynome bis Grad 3 exakt.'),
          ];
          // Plot mit Rechtecken
          const pad = 0.08 * (b - a);
          const [ylo, yhi] = autoRange([f], a - pad, b + pad);
          const nDraw = Math.min(n, 200);
          const svg = plotFunctions([{ f, color: 'var(--accent)', width: 2.2 }], a - pad, b + pad, {
            yr: [Math.min(ylo, 0), Math.max(yhi, 0)],
            before: (fr) => {
              const w = (b - a) / nDraw;
              for (let i = 0; i < nDraw; i++) {
                const l = a + i * w, r = l + w;
                if (k === 'trapez') poly(fr, [[l, 0], [l, f(l)], [r, f(r)], [r, 0]], 'var(--info)', 0.18, 'var(--info)');
                else { const x = k === 'links' ? l : k === 'rechts' ? r : (l + r) / 2; box(fr, l, 0, r, f(x), 'var(--info)', 0.18, 'var(--info)'); }
              }
            },
            label: 'Riemann-Summe',
          });
          out.replaceChildren(U.col(h('ol', { class: 'steps' }, items), tbl, U.sub('Fehler beim Verfeinern'), tbl2, U.svg(svg),
            U.legend([['f', 'var(--accent)'], [KINDS.find(([v]) => v === k)[1] + (n > 200 ? ' (200 gezeichnet)' : ''), 'var(--info)']])));
          ctx1 = `Integral-Labor: ∫_${aIn.value}^${bIn.value} ${fIn.value} dx, n = ${n}. Referenz ${fmt(I, 12)}.\n${res.map(([nm, v]) => `${nm}: ${fmt(v, 10)} (Fehler ${fmt(Math.abs(v - I), 3)})`).join('\n')}\nFehler bei Verfeinerung (n, Trapez, Simpson): ${halv.map((r) => `${r.m}: ${fmt(r.eT, 3)}, ${fmt(r.eS, 3)}`).join('; ')}.`;
        } catch (e) { out.replaceChildren(U.err(e)); ctx1 = `Integral-Labor: f = ${fIn.value}; Fehler: ${e.message}`; }
      };
      [fIn, aIn, bIn, nIn].forEach((el) => { el.oninput = render; });
      kind.onchange = render;
      render();
      // --- Uneigentliche Integrale ---
      const ufIn = U.inp('ana-in-uf', '1/x^2', { style: { minWidth: '10em' } });
      const uaIn = U.inp('ana-in-ua', '1', { style: { width: '5em' } });
      const ubIn = U.inp('ana-in-ub', 'inf', { style: { width: '5em' } });
      const uOut = h('div', { class: 'out' });
      let ctx2 = '';
      const renderU = () => {
        try {
          const { node, f } = fun1(ufIn.value);
          const a = evalNum(uaIn.value, 'untere Grenze', { inf: true }), b = evalNum(ubIn.value, 'obere Grenze', { inf: true });
          if (!(a < b)) throw new Error('Es muss untere Grenze < obere Grenze gelten.');
          const r = improper(f, a, b);
          const at = (v) => (v === Infinity ? '\\infty' : v === -Infinity ? '-\\infty' : niceTex(v));
          const def = { oben: `\\int_{${at(a)}}^{\\infty} f(x)\\,dx = \\lim_{R \\to \\infty} \\int_{${at(a)}}^{R} f(x)\\,dx`, unten: `\\int_{-\\infty}^{${at(b)}} f(x)\\,dx = \\lim_{R \\to -\\infty} \\int_{R}^{${at(b)}} f(x)\\,dx`, links: `\\int_{${at(a)}}^{${at(b)}} f(x)\\,dx = \\lim_{\\varepsilon \\to 0^+} \\int_{${at(a)} + \\varepsilon}^{${at(b)}} f(x)\\,dx`, rechts: `\\int_{${at(a)}}^{${at(b)}} f(x)\\,dx = \\lim_{\\varepsilon \\to 0^+} \\int_{${at(a)}}^{${at(b)} - \\varepsilon} f(x)\\,dx`, eigentlich: '' }[r.mode];
          const nodes = [U.p(T(`f(x) = ${toTex(node)}`))];
          if (r.mode === 'eigentlich') nodes.push(U.p('f ist an beiden Grenzen definiert: ein gewöhnliches Integral, Wert ', T(fmtTex(r.value, 12)), '. (Liegt eine Polstelle im Inneren, musst du dort aufteilen.)'));
          else {
            nodes.push(U.p('Definition als Grenzwert: ', T(def, true)));
            nodes.push(U.table([r.mode === 'oben' || r.mode === 'unten' ? 'R' : 'ε', 'Teilintegral'], r.rows.map((w) => [fmt(w.p), fmt(w.I, 12)])));
            nodes.push(U.p(h('b', { class: r.verdict === 'konvergent' ? 'ok' : 'bad' }, r.verdict === 'konvergent' ? 'Konvergiert (numerisches Indiz): ' : 'Divergiert vermutlich: '),
              r.verdict === 'konvergent' ? [T(`\\approx ${fmtTex(r.value, 10)}`), (() => { const nv = niceValue(r.value, 1e-8 * (1 + Math.abs(r.value))); return nv ? [' ', T(`= ${nv.tex}`), ' (vermutlich)'] : ''; })(), '. Die Zuwächse der Teilintegrale werden immer kleiner.'] : 'Die Teilintegrale wachsen weiter, ohne dass die Zuwächse kleiner werden.'));
            nodes.push(U.note('Vergleich aus dem Stoff: ∫₁^∞ dx/x^α konvergiert genau für α > 1, ∫₀¹ dx/x^α genau für α < 1. Numerik kann sehr langsame Divergenz (z. B. ln ln R) nicht sicher erkennen.'));
          }
          uOut.replaceChildren(U.col(...nodes));
          ctx2 = `Uneigentliches Integral von ${ufIn.value} von ${uaIn.value} bis ${ubIn.value}: Modus ${r.mode}, Teilintegrale ${r.rows.map((w) => `${fmt(w.p)} → ${fmt(w.I, 10)}`).join('; ')}. Indiz: ${r.verdict}${r.verdict === 'konvergent' ? ', Wert ≈ ' + fmt(r.value, 10) : ''}.`;
        } catch (e) { uOut.replaceChildren(U.err(e)); ctx2 = `Uneigentliches Integral: Fehler ${e.message}`; }
      };
      [ufIn, uaIn, ubIn].forEach((el) => { el.oninput = renderU; });
      renderU();
      // --- Stammfunktions-Probe ---
      const sfIn = U.inp('ana-in-sf', 'x*e^x', { style: { minWidth: '10em' } });
      const sFIn = U.inp('ana-in-sF', '(x-1)*e^x', { style: { minWidth: '10em' } });
      const saIn = U.inp('ana-in-sa', '0', { style: { width: '5em' } });
      const sbIn = U.inp('ana-in-sb', '2', { style: { width: '5em' } });
      const sOut = h('div', { class: 'out' });
      let ctx3 = '';
      const renderS = () => {
        try {
          const fNode = parse(sfIn.value), FNode = parse(sFIn.value);
          const a = evalNum(saIn.value, 'a'), b = evalNum(sbIn.value, 'b');
          if (!(a < b)) throw new Error('Es muss a < b gelten.');
          let seed = 7;
          const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
          const r = checkAntiderivative(fNode, FNode, a, b, rand);
          if (!r.pts.length) throw new Error('An keiner Stelle in [a, b] sind f und F′ beide definiert.');
          const Fc = compile(FNode), fc = compile(fNode);
          const Fa = Fc({ x: a }), Fb = Fc({ x: b });
          const ref = integralRef((x) => fc({ x }), a, b).value;
          sOut.replaceChildren(U.col(
            U.p(T(`F'(x) = ${toTex(r.dF)}`, true)),
            U.table(['x', 'f(x)', "F′(x)", 'gleich?'], r.pts.map((p) => [fmt(p.x, 6), fmt(p.f, 10), fmt(p.dF, 10), p.ok ? '✓' : '✗'])),
            U.p(h('b', { class: r.ok ? 'ok' : 'bad' }, r.ok ? 'F ist (an allen Teststellen) eine Stammfunktion von f.' : 'F′ ≠ f: F ist keine Stammfunktion von f.'),
              r.ok ? [' Hauptsatz: ', T(`\\int_{${niceTex(a)}}^{${niceTex(b)}} f(x)\\,dx = F(${niceTex(b)}) - F(${niceTex(a)}) = ${fmtTex(Fb - Fa, 10)}`), '; numerische Referenz ', T(fmtTex(ref, 10)), Math.abs(Fb - Fa - ref) > 1e-6 * (1 + Math.abs(ref)) ? h('span', { class: 'warn' }, ' – Abweichung! Liegt eine Polstelle oder ein Betrag (ln|x|) im Weg?') : ''] : ''),
            U.note('Geprüft wird F′ = f an neun Stellen in [a, b] (symbolisch abgeleitet, numerisch verglichen). Eine additive Konstante C ändert nichts.')));
          ctx3 = `Stammfunktions-Probe: f = ${sfIn.value}, F = ${sFIn.value}; F' = ${toStr(r.dF)}; Ergebnis: ${r.ok ? 'stimmt' : 'stimmt nicht'}. F(b) − F(a) = ${fmt(Fb - Fa, 10)}, Referenz ${fmt(ref, 10)}.`;
        } catch (e) { sOut.replaceChildren(U.err(e)); ctx3 = `Stammfunktions-Probe: Fehler ${e.message}`; }
      };
      [sfIn, sFIn, saIn, sbIn].forEach((el) => { el.oninput = renderS; });
      renderS();
      root.append(
        U.sub('Riemann-Summen, Trapez und Simpson'),
        h('div', { class: 'row' }, U.fld('f(x)', fIn), U.fld('a', aIn), U.fld('b', bIn), U.fld('n', nIn), U.fld('Rechtecke', kind),
          U.btn('Stoff: 1/(1+x²), n = 4', () => { fIn.value = '1/(1+x^2)'; aIn.value = '0'; bIn.value = '1'; nIn.value = '4'; render(); }, 'btn ghost'),
          U.btn('4/(1+x²) = π', () => { fIn.value = '4/(1+x^2)'; aIn.value = '0'; bIn.value = '1'; nIn.value = '8'; render(); }, 'btn ghost'),
          U.btn('x² Obersumme', () => { fIn.value = 'x^2'; aIn.value = '0'; bIn.value = '1'; nIn.value = '10'; kind.value = 'rechts'; render(); }, 'btn ghost')),
        out,
        h('div', { class: 'row' }, U.askBtn(() => [ctx1, 'Erklär mir diese Näherungsverfahren und warum die Fehler so schrumpfen.'])),
        U.sub('Uneigentliche Integrale'),
        h('div', { class: 'row' }, U.fld('f(x)', ufIn), U.fld('untere Grenze', uaIn), U.fld('obere Grenze (inf erlaubt)', ubIn),
          U.btn('1/x² auf [1, ∞)', () => { ufIn.value = '1/x^2'; uaIn.value = '1'; ubIn.value = 'inf'; renderU(); }, 'btn ghost'),
          U.btn('1/x auf [1, ∞)', () => { ufIn.value = '1/x'; uaIn.value = '1'; ubIn.value = 'inf'; renderU(); }, 'btn ghost'),
          U.btn('1/√x auf (0, 1]', () => { ufIn.value = '1/sqrt(x)'; uaIn.value = '0'; ubIn.value = '1'; renderU(); }, 'btn ghost'),
          U.btn('e^(−x) auf [0, ∞)', () => { ufIn.value = 'e^(-x)'; uaIn.value = '0'; ubIn.value = 'inf'; renderU(); }, 'btn ghost')),
        uOut,
        h('div', { class: 'row' }, U.askBtn(() => [ctx2, 'Erklär mir, ob und warum dieses uneigentliche Integral konvergiert.'])),
        U.sub('Stammfunktions-Probe'),
        h('div', { class: 'row' }, U.fld('f(x)', sfIn), U.fld('deine Stammfunktion F(x)', sFIn), U.fld('a', saIn), U.fld('b', sbIn)),
        sOut,
        h('div', { class: 'row' }, U.askBtn(() => [ctx3, 'Erklär mir, wie man diese Stammfunktion findet (partielle Integration, Substitution, Partialbrüche).'])));
    },
  });

  // =====================================================================
  // 8 Gradient & Extrema in 2D (ana-8)
  // =====================================================================
  function grad2(node) {
    const f = simp(node);
    const fx = D(f, 'x'), fy = D(f, 'y');
    const fxx = D(fx, 'x'), fxy = D(fx, 'y'), fyx = D(fy, 'x'), fyy = D(fy, 'y');
    const c = (n) => ((g) => (x, y) => g({ x, y }))(compile(n));
    return { nodes: { f, fx, fy, fxx, fxy, fyx, fyy }, f: c(f), fx: c(fx), fy: c(fy), fxx: c(fxx), fxy: c(fxy), fyx: c(fyx), fyy: c(fyy) };
  }
  function classify2(G, x, y) {
    const a = G.fxx(x, y), b = G.fxy(x, y), d = G.fyy(x, y);
    const det = a * d - b * b;
    const sc = 1e-9 * (1 + Math.abs(a * d) + b * b);
    const kind = det > sc ? (a > 0 ? 'min' : 'max') : det < -sc ? 'sattel' : 'offen';
    return { H: [[a, b], [G.fyx(x, y), d]], det, kind };
  }
  /** Kritische Punkte im Rechteck: Newton auf ∇f = 0 von einem Startgitter aus. */
  function criticalPoints(G, xr, yr, grid = 9) {
    const pts = [];
    const [x0, x1] = xr, [y0, y1] = yr;
    const tolX = 1e-6 * Math.max(x1 - x0, y1 - y0);
    for (let i = 0; i < grid; i++) for (let j = 0; j < grid; j++) {
      let x = x0 + (x1 - x0) * (i + 0.5) / grid, y = y0 + (y1 - y0) * (j + 0.5) / grid;
      let ok = false;
      for (let it = 0; it < 60; it++) {
        const gx = G.fx(x, y), gy = G.fy(x, y);
        if (!Number.isFinite(gx) || !Number.isFinite(gy)) break;
        const a = G.fxx(x, y), b = G.fxy(x, y), c = G.fyx(x, y), d = G.fyy(x, y);
        const det = a * d - b * c;
        let dx, dy;
        if (Math.abs(det) > 1e-14) { dx = (d * gx - b * gy) / det; dy = (-c * gx + a * gy) / det; }
        else { dx = 0.1 * gx; dy = 0.1 * gy; }
        x -= dx; y -= dy;
        if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > 1e8 || Math.abs(y) > 1e8) break;
        if (Math.hypot(dx, dy) < 1e-13 * (1 + Math.hypot(x, y))) { ok = true; break; }
      }
      if (!ok) { const gx = G.fx(x, y), gy = G.fy(x, y); ok = Number.isFinite(gx) && Math.hypot(gx, gy) < 1e-9; }
      if (!ok || x < x0 - tolX || x > x1 + tolX || y < y0 - tolX || y > y1 + tolX) continue;
      if (Math.hypot(G.fx(x, y), G.fy(x, y)) > 1e-7) continue;
      const cx = Math.abs(x) < 1e-12 ? 0 : x, cy = Math.abs(y) < 1e-12 ? 0 : y;
      const gn = Math.hypot(G.fx(cx, cy), G.fy(cx, cy));
      // entartete Punkte (det H = 0): Newton konvergiert langsam, die Treffer bilden eine Wolke → zusammenfassen
      const near = pts.find((p) => Math.hypot(p.x - cx, p.y - cy) < 2e-3 * Math.max(x1 - x0, y1 - y0));
      if (!near) pts.push({ x: cx, y: cy, gn });
      else if (gn < near.gn) Object.assign(near, { x: cx, y: cy, gn });
    }
    pts.forEach((p) => { const r = Math.round(p.x * 1e6) / 1e6, s = Math.round(p.y * 1e6) / 1e6; if (Math.abs(r - p.x) < 1e-4 * Math.max(x1 - x0, 1e-9) && Math.hypot(G.fx(r, s), G.fy(r, s)) <= p.gn + 1e-12) { p.x = r; p.y = s; } delete p.gn; });
    return pts.sort((p, q) => p.x - q.x || p.y - q.y).map((p) => Object.assign(p, { z: G.f(p.x, p.y) }, classify2(G, p.x, p.y)));
  }
  /** Höhenlinien (Marching Squares) als Liniensegmente. */
  function contourSegments(f, xr, yr, nx = 70, ny = 70, nLevels = 14) {
    const [x0, x1] = xr, [y0, y1] = yr;
    const V = [];
    const vals = [];
    for (let j = 0; j <= ny; j++) { const row = []; for (let i = 0; i <= nx; i++) { let v; try { v = f(x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny); } catch (e) { v = NaN; } row.push(v); if (Number.isFinite(v)) vals.push(v); } V.push(row); }
    if (!vals.length) return { levels: [], segs: [] };
    vals.sort((p, q) => p - q);
    const lo = vals[Math.floor(vals.length * 0.03)], hi = vals[Math.floor(vals.length * 0.97)];
    const levels = [];
    for (let k = 1; k <= nLevels; k++) levels.push(lo + (hi - lo) * k / (nLevels + 1));
    const segs = [];
    const X = (i) => x0 + (x1 - x0) * i / nx, Y = (j) => y0 + (y1 - y0) * j / ny;
    levels.forEach((L, li) => {
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const c = [V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]];
        if (!c.every(Number.isFinite)) continue;
        const P = [[X(i), Y(j)], [X(i + 1), Y(j)], [X(i + 1), Y(j + 1)], [X(i), Y(j + 1)]];
        const cut = [];
        for (let e = 0; e < 4; e++) {
          const a = c[e], b = c[(e + 1) % 4];
          if ((a < L) !== (b < L)) { const t = (L - a) / (b - a); const p = P[e], q = P[(e + 1) % 4]; cut.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); }
        }
        if (cut.length === 2) segs.push([cut[0], cut[1], li]);
        else if (cut.length === 4) { segs.push([cut[0], cut[1], li]); segs.push([cut[2], cut[3], li]); }
      }
    });
    return { levels, segs };
  }
  Object.assign(LOGIC, { grad2, criticalPoints, classify2, contourSegments });

  reg('ana-gradient', {
    title: 'Gradient und Extrema in 2D',
    blurb: 'Partielle Ableitungen symbolisch, Gradient, kritische Punkte numerisch, Hesse-Matrix mit Klassifikation und ein Höhenlinienbild.',
    sections: ['ana-8'],
    mount(root, api) {
      const U = mkUI(api), { h } = api;
      const T = U.T;
      const fIn = U.inp('ana-gr-f', 'x^3 - 3x + y^2', { style: { minWidth: '13em' } });
      const xa = U.inp('ana-gr-xa', '-2', { style: { width: '4.5em' } }), xb = U.inp('ana-gr-xb', '2', { style: { width: '4.5em' } });
      const ya = U.inp('ana-gr-ya', '-2', { style: { width: '4.5em' } }), yb = U.inp('ana-gr-yb', '2', { style: { width: '4.5em' } });
      const px = U.inp('ana-gr-px', '1', { style: { width: '4.5em' } }), py = U.inp('ana-gr-py', '1', { style: { width: '4.5em' } });
      const out = h('div', { class: 'out' });
      let ctx = '';
      const M = (m) => `\\begin{pmatrix} ${fmtTex(m[0][0], 4)} & ${fmtTex(m[0][1], 4)} \\\\ ${fmtTex(m[1][0], 4)} & ${fmtTex(m[1][1], 4)} \\end{pmatrix}`;
      const render = () => {
        try {
          const node = parse(fIn.value, { vars: ['x', 'y'] });
          const xr = [evalNum(xa.value, 'x von'), evalNum(xb.value, 'x bis')], yr = [evalNum(ya.value, 'y von'), evalNum(yb.value, 'y bis')];
          if (!(xr[0] < xr[1]) || !(yr[0] < yr[1])) throw new Error('Bitte gültige Bereiche (von < bis) angeben.');
          const P0 = [evalNum(px.value, 'Punkt x'), evalNum(py.value, 'Punkt y')];
          const G = grad2(node), N = G.nodes;
          const cps = criticalPoints(G, xr, yr);
          const g0 = [G.fx(...P0), G.fy(...P0)];
          const items = [
            U.li(U.b('Partielle Ableitungen '), '(die andere Variable als Konstante behandeln): ', T(`f_x = ${toTex(N.fx)},\\qquad f_y = ${toTex(N.fy)}`, true)),
            U.li(U.b('Hesse-Matrix: '), T(`H = \\begin{pmatrix} f_{xx} & f_{xy} \\\\ f_{yx} & f_{yy} \\end{pmatrix} = \\begin{pmatrix} ${toTex(N.fxx)} & ${toTex(N.fxy)} \\\\ ${toTex(N.fyx)} & ${toTex(N.fyy)} \\end{pmatrix}`, true),
              eq(N.fxy, N.fyx) || ((g1, g2) => [0.3, 0.7, 1.3].every((t) => Math.abs(g1(t, -t / 2) - g2(t, -t / 2)) < 1e-8 * (1 + Math.abs(g1(t, -t / 2)))))(G.fxy, G.fyx) ? ' (Satz von Schwarz: f_xy = f_yx)' : ''),
            U.li(U.b(`Gradient in (${fmt(P0[0])}, ${fmt(P0[1])}): `), T(`\\nabla f = (${fmtTex(g0[0], 6)},\\ ${fmtTex(g0[1], 6)}),\\ \\lVert \\nabla f\\rVert = ${fmtTex(Math.hypot(...g0), 6)}`), '. Er zeigt in Richtung des steilsten Anstiegs und steht senkrecht auf der Höhenlinie (Pfeil im Bild).'),
            U.li(U.b('Kritische Punkte '), '(∇f = 0, numerisch mit Newton von einem Startgitter aus): ', cps.length ? `${cps.length} gefunden.` : 'keine im Bereich.'),
          ];
          const kindTxt = { min: 'lokales Minimum (det H > 0, f_xx > 0)', max: 'lokales Maximum (det H > 0, f_xx < 0)', sattel: 'Sattelpunkt (det H < 0)', offen: 'keine Aussage (det H = 0)' };
          const tbl = cps.length ? U.table(['Punkt', 'f', 'H', 'det H', 'Ergebnis'], cps.map((p) => [`(${fmt(p.x, 6)}, ${fmt(p.y, 6)})`, fmt(p.z, 6), T(M(p.H)), fmt(p.det, 4), kindTxt[p.kind]])) : null;
          // Höhenlinien
          const fr = makeFrame({ xmin: xr[0], xmax: xr[1], ymin: yr[0], ymax: yr[1], W: 520, H: 420, equal: (xr[1] - xr[0]) / (yr[1] - yr[0]) < 4 && (yr[1] - yr[0]) / (xr[1] - xr[0]) < 4, label: 'Höhenlinien' });
          const ct = contourSegments(G.f, [fr.xmin, fr.xmax], [fr.ymin, fr.ymax]);
          const byLevel = ct.levels.map(() => []);
          ct.segs.forEach(([p, q, li]) => byLevel[li].push(`M${fr.X(p[0]).toFixed(1)} ${fr.Y(p[1]).toFixed(1)}L${fr.X(q[0]).toFixed(1)} ${fr.Y(q[1]).toFixed(1)}`));
          byLevel.forEach((d, li) => { if (d.length) fr.add(`<path d="${d.join('')}" fill="none" stroke="${li < ct.levels.length / 2 ? 'var(--info)' : 'var(--warn)'}" stroke-width="1.2" stroke-opacity="${0.45 + 0.5 * Math.abs(li - ct.levels.length / 2) / (ct.levels.length / 2)}"/>`); });
          const gl = Math.hypot(...g0);
          if (gl > 0 && Number.isFinite(gl)) {
            const s = 0.15 * Math.min(fr.xmax - fr.xmin, fr.ymax - fr.ymin) / gl;
            const ex = P0[0] + g0[0] * s, ey = P0[1] + g0[1] * s;
            seg(fr, P0[0], P0[1], ex, ey, 'var(--accent)', 2.4);
            const ang = Math.atan2(fr.Y(ey) - fr.Y(P0[1]), fr.X(ex) - fr.X(P0[0])), X2 = fr.X(ex), Y2 = fr.Y(ey);
            fr.add(`<polygon points="${X2.toFixed(1)},${Y2.toFixed(1)} ${(X2 - 9 * Math.cos(ang - 0.4)).toFixed(1)},${(Y2 - 9 * Math.sin(ang - 0.4)).toFixed(1)} ${(X2 - 9 * Math.cos(ang + 0.4)).toFixed(1)},${(Y2 - 9 * Math.sin(ang + 0.4)).toFixed(1)}" fill="var(--accent)"/>`);
          }
          dot(fr, P0[0], P0[1], 'var(--accent)', 4);
          cps.forEach((p) => { dot(fr, p.x, p.y, p.kind === 'sattel' ? 'var(--warn)' : p.kind === 'offen' ? 'var(--muted)' : 'var(--ok)', 5); label(fr, p.x, p.y, { min: 'Min', max: 'Max', sattel: 'Sattel', offen: '?' }[p.kind], 'var(--ink)'); });
          out.replaceChildren(U.col(U.p(T(`f(x, y) = ${toTex(node)}`, true)), h('ol', { class: 'steps' }, items), tbl, U.svg(fr.svg()),
            U.legend([['Höhenlinien (niedrig)', 'var(--info)'], ['Höhenlinien (hoch)', 'var(--warn)'], ['∇f im Punkt', 'var(--accent)'], ['Extrema', 'var(--ok)']]),
            U.note('Kritische Punkte werden numerisch gesucht; Punkte außerhalb des Bereichs oder auf Linien mit det H = 0 können fehlen.')));
          ctx = `Gradient/Extrema: f(x, y) = ${fIn.value} auf [${xa.value}, ${xb.value}] × [${ya.value}, ${yb.value}].\nf_x = ${toStr(N.fx)}, f_y = ${toStr(N.fy)}, f_xx = ${toStr(N.fxx)}, f_xy = ${toStr(N.fxy)}, f_yy = ${toStr(N.fyy)}.\n`
            + `∇f(${fmt(P0[0])}, ${fmt(P0[1])}) = (${fmt(g0[0])}, ${fmt(g0[1])}).\nKritische Punkte: ${cps.map((p) => `(${fmt(p.x)}, ${fmt(p.y)}): det H = ${fmt(p.det)}, f_xx = ${fmt(p.H[0][0])} → ${p.kind}`).join('; ') || 'keine'}.`;
        } catch (e) { out.replaceChildren(U.err(e)); ctx = `Gradient: f = ${fIn.value}; Fehler: ${e.message}`; }
      };
      [fIn, xa, xb, ya, yb, px, py].forEach((el) => { el.oninput = render; });
      const preset = (lab, f, r, p) => U.btn(lab, () => { fIn.value = f; xa.value = String(-r); xb.value = String(r); ya.value = String(-r); yb.value = String(r); px.value = p[0]; py.value = p[1]; render(); }, 'btn ghost');
      render();
      root.append(
        h('div', { class: 'row' }, U.fld('f(x, y)', fIn), U.fld('x von', xa), U.fld('bis', xb), U.fld('y von', ya), U.fld('bis', yb), U.fld('Punkt x', px), U.fld('Punkt y', py)),
        h('div', { class: 'row' },
          preset('Stoff: x³ − 3x + y²', 'x^3 - 3x + y^2', 2, ['1', '1']),
          preset('Stoff: x²y + sin(xy)', 'x^2*y + sin(x*y)', 2, ['1', '0']),
          preset('Sattel x² − y²', 'x^2 - y^2', 2, ['1', '0.5']),
          preset('x⁴ + y⁴ (det H = 0)', 'x^4 + y^4', 1.5, ['1', '1']),
          preset('e^(−x²−y²)·(x+y)', 'e^(-x^2-y^2)*(x+y)', 2.5, ['0', '0'])),
        out,
        h('div', { class: 'row' }, U.askBtn(() => [ctx, 'Erklär mir die partiellen Ableitungen, den Gradienten und die Klassifikation der kritischen Punkte.'])));
    },
  });

  // =====================================================================
  // 9 DGL-Löser numerisch (ana-9)
  // =====================================================================
  /** Euler-Verfahren für y' = f(x, y), y(x0) = y0, bis xEnd mit Schrittweite h. */
  function euler(f, x0, y0, h, xEnd) {
    if (!(h > 0)) throw new Error('Die Schrittweite h muss positiv sein.');
    const n = Math.round(Math.abs(xEnd - x0) / h);
    if (n < 1) throw new Error('Das Intervall ist kürzer als eine Schrittweite.');
    if (n > 100000) throw new Error('Zu viele Schritte (höchstens 100000). h größer wählen.');
    const hs = (xEnd - x0) / n;
    const rows = [{ n: 0, x: x0, y: y0, s: f(x0, y0) }];
    let x = x0, y = y0;
    for (let k = 1; k <= n; k++) {
      const s = f(x, y);
      y = y + hs * s; x = x0 + k * hs;
      if (!Number.isFinite(y)) { rows.push({ n: k, x, y, s: NaN }); break; }
      rows.push({ n: k, x, y, s: f(x, y) });
    }
    return { rows, h: hs, n };
  }
  Object.assign(LOGIC, { euler });

  reg('ana-dgl', {
    title: 'DGL-Löser numerisch',
    blurb: 'Anfangswertproblem y′ = f(x, y) mit dem Euler-Verfahren lösen, mit exakter Lösung vergleichen und im Richtungsfeld ansehen.',
    sections: ['ana-9'],
    mount(root, api) {
      const U = mkUI(api), { h } = api;
      const T = U.T;
      const fIn = U.inp('ana-dg-f', 'y', { style: { minWidth: '11em' } });
      const x0In = U.inp('ana-dg-x0', '0', { style: { width: '5em' } });
      const y0In = U.inp('ana-dg-y0', '1', { style: { width: '5em' } });
      const hIn = U.inp('ana-dg-h', '0.1', { style: { width: '5em' } });
      const xeIn = U.inp('ana-dg-xe', '1', { style: { width: '5em' } });
      const exIn = U.inp('ana-dg-ex', 'e^x', { style: { minWidth: '10em' }, placeholder: 'optional, z. B. e^x' });
      const out = h('div', { class: 'out' });
      let ctx = '';
      const render = () => {
        try {
          const node = parse(fIn.value, { vars: ['x', 'y'] });
          const fc = compile(node);
          const f = (x, y) => fc({ x, y });
          const x0 = evalNum(x0In.value, 'x₀'), y0 = evalNum(y0In.value, 'y₀'), hh = evalNum(hIn.value, 'h'), xe = evalNum(xeIn.value, 'x-Ende');
          if (!(xe > x0)) throw new Error('Das Ende muss rechts vom Startpunkt x₀ liegen.');
          const r = euler(f, x0, y0, hh, xe);
          let ex = null, exNode = null;
          if (exIn.value.trim()) { exNode = parse(exIn.value); const c = compile(exNode); ex = (x) => c({ x }); }
          const items = [
            U.li(U.b('Euler-Verfahren: '), 'Von ', T('(x_k, y_k)'), ' aus ein Stück der Länge h entlang der Steigung des Richtungsfelds gehen: ', T('y_{k+1} = y_k + h\\, f(x_k, y_k),\\quad x_{k+1} = x_k + h'), ` (hier h = ${fmt(r.h)}, ${r.n} Schritte).`),
          ];
          if (ex) {
            const dEx = D(exNode);
            const dc = compile(dEx), ec = compile(exNode);
            const test = [0.13, 0.37, 0.61, 0.89].map((t) => x0 + t * (xe - x0)).map((x) => { const y = ec({ x }); return Math.abs(dc({ x }) - f(x, y)) <= 1e-7 * (1 + Math.abs(dc({ x }))); });
            const okIc = Math.abs(ex(x0) - y0) <= 1e-9 * (1 + Math.abs(y0));
            items.push(U.li(U.b('Probe der exakten Lösung: '), T(`y'(x) = ${toTex(dEx)}`), test.every(Boolean) ? ' erfüllt die DGL' : h('span', { class: 'bad' }, ' erfüllt die DGL nicht'), okIc ? ' und den Anfangswert.' : h('span', { class: 'bad' }, ` – aber y(x₀) = ${fmt(ex(x0))} ≠ y₀.`)));
            // Fehlerordnung: h halbieren
            const errs = [1, 2, 4].map((m) => { const rr = euler(f, x0, y0, hh / m, xe); const last = rr.rows[rr.rows.length - 1]; return { h: rr.h, err: Math.abs(last.y - ex(last.x)) }; });
            items.push(U.li(U.b('Fehler am Ende bei halbierter Schrittweite: '), errs.map((e) => `h = ${fmt(e.h)}: ${fmt(e.err, 3)}`).join(', '), '. Quotienten ', errs.slice(1).map((e, i) => fmt(errs[i].err / e.err, 3)).join(', '), ' ≈ 2: Euler hat Ordnung 1 (Fehler ∼ h).'));
          } else items.push(U.li('Gib eine exakte Lösung ein (z. B. aus Trennung der Variablen), um den Fehler zu sehen.'));
          const show = r.rows.length <= 25 ? r.rows : [...r.rows.slice(0, 10), null, ...r.rows.slice(-5)];
          const tbl = U.table(['k', 'xₖ', 'yₖ', 'f(xₖ, yₖ)', ...(ex ? ['exakt y(xₖ)', 'Fehler'] : [])], show.map((w) => (w ? [String(w.n), fmt(w.x, 6), fmt(w.y, 8), fmt(w.s, 6), ...(ex ? [fmt(ex(w.x), 8), fmt(Math.abs(w.y - ex(w.x)), 3)] : [])] : ['…', '…', '…', '…', ...(ex ? ['…', '…'] : [])])));
          // Richtungsfeld
          const ys = r.rows.map((w) => w.y).filter(Number.isFinite);
          if (ex) for (let i = 0; i <= 50; i++) { const v = ex(x0 + (xe - x0) * i / 50); if (Number.isFinite(v)) ys.push(v); }
          const [lo, hi] = autoRange([], 0, 1, { extra: ys, zero: false });
          const pad = 0.05 * (xe - x0);
          const fr = makeFrame({ xmin: x0 - pad, xmax: xe + pad, ymin: lo, ymax: hi, label: 'Richtungsfeld' });
          const nx = 22, ny = 14, sx = (fr.xmax - fr.xmin) / nx, sy = (fr.ymax - fr.ymin) / ny;
          const pxs = (fr.X(fr.xmax) - fr.X(fr.xmin)) / nx;
          for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
            const x = fr.xmin + (i + 0.5) * sx, y = fr.ymin + (j + 0.5) * sy;
            const s = f(x, y);
            if (!Number.isFinite(s)) continue;
            const dxp = 1, dyp = -s * (fr.Y(0) - fr.Y(1)) / (fr.X(1) - fr.X(0));
            const len = Math.hypot(dxp, dyp), L = 0.35 * pxs;
            const cx = fr.X(x), cy = fr.Y(y), ux = dxp / len * L, uy = dyp / len * L;
            fr.add(`<line x1="${(cx - ux).toFixed(1)}" y1="${(cy - uy).toFixed(1)}" x2="${(cx + ux).toFixed(1)}" y2="${(cy + uy).toFixed(1)}" stroke="var(--muted)" stroke-width="1.2" fill="none"/>`);
          }
          if (ex) curve(fr, ex, { color: 'var(--ok)', width: 2.2, from: x0, to: xe });
          const pts = r.rows.filter((w) => Number.isFinite(w.y));
          fr.add(`<path d="${pts.map((w, i) => (i ? 'L' : 'M') + fr.X(w.x).toFixed(1) + ' ' + fr.Y(w.y).toFixed(1)).join('')}" fill="none" stroke="var(--accent)" stroke-width="2"/>`);
          if (pts.length <= 60) pts.forEach((w) => dot(fr, w.x, w.y, 'var(--accent)', 2.8));
          const last = r.rows[r.rows.length - 1];
          out.replaceChildren(U.col(U.p(T(`y' = ${toTex(node)},\\quad y(${niceTex(x0)}) = ${niceTex(y0)}`, true)), h('ol', { class: 'steps' }, items),
            U.p(U.b('Ergebnis: '), T(`y(${fmtTex(last.x)}) \\approx ${fmtTex(last.y, 8)}`), ex ? [' (exakt ', T(fmtTex(ex(last.x), 8)), ')'] : ''),
            tbl, U.svg(fr.svg()), U.legend([['Euler-Polygon', 'var(--accent)'], ...(ex ? [['exakte Lösung', 'var(--ok)']] : []), ['Richtungsfeld', 'var(--muted)']])));
          ctx = `DGL-Löser: y' = ${fIn.value}, y(${x0In.value}) = ${y0In.value}, Euler mit h = ${fmt(r.h)} bis x = ${xeIn.value}. Ergebnis y ≈ ${fmt(last.y, 10)}${ex ? `, exakt ${fmt(ex(last.x), 10)} (exakte Lösung ${exIn.value})` : ''}.\nErste Schritte: ${r.rows.slice(0, 6).map((w) => `(${fmt(w.x)}, ${fmt(w.y, 8)})`).join(', ')}.`;
        } catch (e) { out.replaceChildren(U.err(e)); ctx = `DGL-Löser: Eingabe y' = ${fIn.value}; Fehler: ${e.message}`; }
      };
      [fIn, x0In, y0In, hIn, xeIn, exIn].forEach((el) => { el.oninput = render; });
      const preset = (lab, f, x0, y0, hh, xe, ex) => U.btn(lab, () => { fIn.value = f; x0In.value = x0; y0In.value = y0; hIn.value = hh; xeIn.value = xe; exIn.value = ex; render(); }, 'btn ghost');
      render();
      root.append(
        h('div', { class: 'row' }, U.fld("y′ = f(x, y)", fIn), U.fld('x₀', x0In), U.fld('y₀ = y(x₀)', y0In), U.fld('h', hIn), U.fld('bis x', xeIn), U.fld('exakte Lösung y(x)', exIn)),
        h('div', { class: 'row' },
          preset("y′ = y", 'y', '0', '1', '0.1', '1', 'e^x'),
          preset("Stoff: y′ = xy, y(0) = 2", 'x*y', '0', '2', '0.1', '1', '2*e^(x^2/2)'),
          preset("Stoff: y′ + 2y = eˣ", 'e^x - 2y', '0', '1', '0.1', '2', 'e^x/3 + 2/3*e^(-2x)'),
          preset("Zerfall y′ = −y", '-y', '0', '1', '0.5', '5', 'e^(-x)')),
        out,
        h('div', { class: 'row' }, U.askBtn(() => [ctx, 'Erklär mir das Euler-Verfahren an diesem Beispiel und woher der Fehler kommt.'])));
    },
  });

  // @@WEITERE_WERKZEUGE@@

  if (typeof module !== 'undefined' && module.exports) module.exports = LOGIC;
})();
