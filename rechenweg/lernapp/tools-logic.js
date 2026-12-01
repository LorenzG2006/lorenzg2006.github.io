/* Beweis und Bit – Logik-Werkzeuge (GDS 2–5, EIMA 1.1).
   Teil 1: reine Rechenlogik (BB.logic, in Node testbar über module.exports).
   Teil 2: Werkzeuge (nur im Browser, wenn BB existiert). */
(function () {
  'use strict';

  // =====================================================================
  // Teil 1 · Rechenlogik
  // =====================================================================

  function err(msg, pos) {
    const e = new Error(msg + (pos != null ? ` (an Stelle ${pos + 1})` : ''));
    e.pos = pos;
    return e;
  }
  const natCmp = (a, b) => a.localeCompare(b, 'en', { numeric: true }) || (a < b ? -1 : a > b ? 1 : 0);

  // ---------- Tokenizer & Parser ----------
  const SYMBOLS = [
    ['<->', 'iff'], ['<=>', 'iff'], ['↔', 'iff'], ['⇔', 'iff'],
    ['->', 'imp'], ['=>', 'imp'], ['→', 'imp'], ['⇒', 'imp'],
    ['&&', 'and'], ['&', 'and'], ['∧', 'and'], ['*', 'and'], ['·', 'and'], ['⋅', 'and'],
    ['||', 'or'], ['|', 'or'], ['∨', 'or'], ['+', 'or'],
    ['^', 'xor'], ['⊕', 'xor'], ['↑', 'nand'], ['↓', 'nor'],
    ['!', 'not'], ['¬', 'not'], ['~', 'not'], ["'", 'post'], ['’', 'post'],
    ['(', 'lp'], ['[', 'lp'], [')', 'rp'], [']', 'rp'], ['⊤', 'one'], ['⊥', 'zero'],
  ];
  const WORDS = { not: 'not', and: 'and', or: 'or', xor: 'xor', nand: 'nand', nor: 'nor', true: 'one', false: 'zero' };
  const ID_RE = /^[A-Za-z_À-ɏͰ-Ͽ][A-Za-z0-9_À-ɏͰ-Ͽ]*/;

  function tokenize(src) {
    const s = String(src == null ? '' : src), out = [];
    let i = 0;
    outer: while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      for (const [sym, k] of SYMBOLS) if (s.startsWith(sym, i)) { out.push({ k, pos: i, text: sym }); i += sym.length; continue outer; }
      const rest = s.slice(i);
      let m = rest.match(/^\d+/);
      if (m) {
        if (m[0] !== '0' && m[0] !== '1') throw err(`„${m[0]}“ ist keine Konstante. Erlaubt sind nur 0 und 1`, i);
        out.push({ k: m[0] === '1' ? 'one' : 'zero', pos: i, text: m[0] });
        i += m[0].length; continue;
      }
      m = rest.match(ID_RE);
      if (m) {
        const w = WORDS[m[0].toLowerCase()];
        out.push(w ? { k: w, pos: i, text: m[0] } : { k: 'id', v: m[0], pos: i, text: m[0] });
        i += m[0].length; continue;
      }
      throw err(`Unbekanntes Zeichen „${c}“`, i);
    }
    return out;
  }

  /* Präzedenz: ¬ > ∧,↑ (und Nebeneinanderschreiben) > ∨,⊕,↓ > → (rechtsassoziativ) > ↔ (linksassoziativ). */
  function parse(src) {
    const toks = tokenize(src);
    if (!toks.length) throw err('Die Formel ist leer.');
    let i = 0;
    const peek = () => toks[i], next = () => toks[i++];
    const startsOperand = (t) => t && (t.k === 'id' || t.k === 'one' || t.k === 'zero' || t.k === 'lp' || t.k === 'not');
    function pIff() { let a = pImp(); while (peek() && peek().k === 'iff') { next(); a = { t: 'iff', a, b: pImp() }; } return a; }
    function pImp() { const a = pOr(); if (peek() && peek().k === 'imp') { next(); return { t: 'imp', a, b: pImp() }; } return a; }
    function pOr() {
      let a = pAnd();
      while (peek() && (peek().k === 'or' || peek().k === 'xor' || peek().k === 'nor')) { const k = next().k; a = { t: k, a, b: pAnd() }; }
      return a;
    }
    function pAnd() {
      let a = pUn();
      for (;;) {
        const t = peek();
        if (t && (t.k === 'and' || t.k === 'nand')) { next(); a = { t: t.k, a, b: pUn() }; }
        else if (startsOperand(t)) a = { t: 'and', a, b: pUn() }; // a b = a ∧ b
        else return a;
      }
    }
    function pUn() { const t = peek(); if (t && t.k === 'not') { next(); return { t: 'not', a: pUn() }; } return pPost(); }
    function pPost() { let a = pPrim(); while (peek() && peek().k === 'post') { next(); a = { t: 'not', a }; } return a; }
    function pPrim() {
      const t = next();
      if (!t) throw err('Die Formel endet zu früh: Hier fehlt noch ein Operand.');
      if (t.k === 'id') return { t: 'var', n: t.v };
      if (t.k === 'one' || t.k === 'zero') return { t: 'const', v: t.k === 'one' ? 1 : 0 };
      if (t.k === 'lp') {
        const a = pIff(), r = next();
        if (!r || r.k !== 'rp') throw err(`Schließende Klammer fehlt (geöffnet an Stelle ${t.pos + 1}).`);
        return a;
      }
      if (t.k === 'rp') throw err('Unerwartete schließende Klammer', t.pos);
      throw err(`Vor „${t.text}“ fehlt ein Operand`, t.pos);
    }
    const ast = pIff();
    if (i < toks.length) { const t = toks[i]; throw err(t.k === 'rp' ? 'Zu viele schließende Klammern' : `Unerwartetes „${t.text}“`, t.pos); }
    return ast;
  }

  /** Trennt eine Liste von Formeln an Kommas/Semikolons/Zeilenumbrüchen außerhalb von Klammern. */
  function splitList(text) {
    const out = []; let depth = 0, cur = '';
    for (const ch of String(text)) {
      if (ch === '(' || ch === '[') depth++;
      if (ch === ')' || ch === ']') depth--;
      if (depth <= 0 && (ch === ',' || ch === ';' || ch === '\n')) { if (cur.trim()) out.push(cur.trim()); cur = ''; } else cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }

  // ---------- Auswertung ----------
  function op2(t, a, b) {
    switch (t) {
      case 'and': return a & b;
      case 'or': return a | b;
      case 'xor': return a ^ b;
      case 'imp': return (1 - a) | b;
      case 'iff': return a === b ? 1 : 0;
      case 'nand': return 1 - (a & b);
      case 'nor': return 1 - (a | b);
    }
    throw err('Unbekannter Operator ' + t);
  }
  function evaluate(f, env) {
    switch (f.t) {
      case 'var': {
        const v = env instanceof Map ? env.get(f.n) : env[f.n];
        if (v == null) throw err(`Keine Belegung für ${f.n}.`);
        return v ? 1 : 0;
      }
      case 'const': return f.v;
      case 'not': return 1 - evaluate(f.a, env);
    }
    return op2(f.t, evaluate(f.a, env), evaluate(f.b, env));
  }
  /** Übersetzt die Formel in eine schnelle Funktion bits[] → 0/1 (bits in der Reihenfolge vs). */
  function compile(f, vs) {
    const idx = new Map(vs.map((v, i) => [v, i]));
    const go = (g) => {
      if (g.t === 'var') { const k = idx.get(g.n); if (k == null) throw err(`Variable ${g.n} fehlt in der Variablenliste.`); return (x) => x[k]; }
      if (g.t === 'const') { const v = g.v; return () => v; }
      if (g.t === 'not') { const a = go(g.a); return (x) => 1 - a(x); }
      const a = go(g.a), b = go(g.b), t = g.t;
      return (x) => op2(t, a(x), b(x));
    };
    return go(f);
  }
  function vars(f, sorted = true) {
    const seen = new Set();
    const go = (g) => { if (g.t === 'var') seen.add(g.n); if (g.a) go(g.a); if (g.b) go(g.b); };
    go(f);
    const list = [...seen];
    return sorted ? list.sort(natCmp) : list;
  }
  const unionVars = (fs) => [...new Set(fs.flatMap((f) => vars(f)))].sort(natCmp);

  // ---------- Ausgabe ----------
  const TEXOP = { and: '\\wedge', or: '\\vee', xor: '\\oplus', imp: '\\to', iff: '\\leftrightarrow', nand: '\\uparrow', nor: '\\downarrow' };
  const TXTOP = { and: '∧', or: '∨', xor: '⊕', imp: '→', iff: '↔', nand: '↑', nor: '↓' };
  const ASSOC = { and: 1, or: 1, xor: 1, iff: 1 };
  function varTex(n) {
    let m = n.match(/^([A-Za-z])_?(\d+)$/); if (m) return `${m[1]}_{${m[2]}}`;
    m = n.match(/^([A-Za-z]+)_?(\d+)$/); if (m) return `\\mathit{${m[1]}}_{${m[2]}}`;
    m = n.match(/^([A-Za-z])_([A-Za-z0-9]+)$/); if (m) return `${m[1]}_{\\mathit{${m[2]}}}`;
    if (/^[A-Za-z]$/.test(n)) return n;
    return `\\mathit{${n.replace(/_/g, '\\_')}}`;
  }
  /** LaTeX mit Klammern um jede zusammengesetzte Teilformel außer bei gleichem assoziativen Operator (wie im Stoff). */
  function toTex(f, opt = {}) {
    const ops = Object.assign({}, TEXOP, opt.eima ? { imp: '\\Rightarrow', iff: '\\Leftrightarrow' } : null);
    const go = (g, parent) => {
      if (g.t === 'var') return varTex(g.n);
      if (g.t === 'const') return opt.eima ? (g.v ? '\\mathrm{W}' : '\\mathrm{F}') : String(g.v);
      if (g.t === 'not') return '\\neg ' + go(g.a, 'not');
      const s = `${go(g.a, g.t)} ${ops[g.t]} ${go(g.b, g.t)}`;
      return !parent || (parent === g.t && ASSOC[g.t]) ? s : `(${s})`;
    };
    return go(f, null);
  }
  function toText(f, opt = {}) {
    const ops = Object.assign({}, TXTOP, opt.eima ? { imp: '⇒', iff: '⇔' } : null);
    const go = (g, parent) => {
      if (g.t === 'var') return g.n;
      if (g.t === 'const') return opt.eima ? (g.v ? 'W' : 'F') : String(g.v);
      if (g.t === 'not') return '¬' + go(g.a, 'not');
      const s = `${go(g.a, g.t)} ${ops[g.t]} ${go(g.b, g.t)}`;
      return !parent || (parent === g.t && ASSOC[g.t]) ? s : `(${s})`;
    };
    return go(f, null);
  }
  const size = (f) => (f.t === 'var' || f.t === 'const' ? 1 : 1 + size(f.a) + (f.b ? size(f.b) : 0));

  // ---------- Bausteine ----------
  const V = (n) => ({ t: 'var', n });
  const C = (v) => ({ t: 'const', v });
  const NOT = (a) => ({ t: 'not', a });
  const lit = (n, neg) => (neg ? NOT(V(n)) : V(n));
  const andAll = (l) => (l.length ? l.reduce((a, b) => ({ t: 'and', a, b })) : C(1));
  const orAll = (l) => (l.length ? l.reduce((a, b) => ({ t: 'or', a, b })) : C(0));

  // ---------- Wahrheitstafel, Normalformen ----------
  function subformulas(f) {
    const seen = new Set(), list = [];
    const go = (g) => {
      if (g.t === 'var' || g.t === 'const') return;
      go(g.a); if (g.b) go(g.b);
      const k = toText(g);
      if (!seen.has(k)) { seen.add(k); list.push(g); }
    };
    go(f);
    return list; // letzte = f selbst (falls zusammengesetzt)
  }
  function truthTable(f, vs, withSubs) {
    vs = vs || vars(f);
    if (vs.length > 14) throw err(`Zu viele Variablen (${vs.length}); höchstens 14.`);
    const n = vs.length, N = 1 << n;
    const subs = withSubs ? subformulas(f) : [];
    const fns = subs.map((s) => compile(s, vs)), main = compile(f, vs);
    const rows = [];
    for (let r = 0; r < N; r++) {
      const bits = vs.map((_, i) => (r >> (n - 1 - i)) & 1);
      rows.push({ r, bits, val: main(bits), subs: fns.map((g) => g(bits)) });
    }
    return { vars: vs, rows, subs };
  }
  function classify(tt) {
    const ones = tt.rows.filter((r) => r.val).length;
    return { kind: ones === tt.rows.length ? 'valid' : ones ? 'sat' : 'unsat', ones, total: tt.rows.length };
  }
  function canonicalForms(tt) {
    const vs = tt.vars;
    const minterms = tt.rows.filter((r) => r.val).map((r) => ({ row: r.r, bits: r.bits, ast: andAll(vs.map((v, i) => lit(v, !r.bits[i]))) }));
    const clauses = tt.rows.filter((r) => !r.val).map((r) => ({ row: r.r, bits: r.bits, ast: orAll(vs.map((v, i) => lit(v, !!r.bits[i]))) }));
    return { minterms, clauses, dnf: orAll(minterms.map((m) => m.ast)), knf: andAll(clauses.map((c) => c.ast)) };
  }
  /** Gemeinsame Tafel für mehrere Formeln. */
  function jointTable(fs) {
    const vs = unionVars(fs);
    if (vs.length > 12) throw err(`Zu viele Variablen (${vs.length}); höchstens 12.`);
    const fns = fs.map((f) => compile(f, vs)), n = vs.length, rows = [];
    for (let r = 0; r < 1 << n; r++) {
      const bits = vs.map((_, i) => (r >> (n - 1 - i)) & 1);
      rows.push({ r, bits, vals: fns.map((g) => g(bits)) });
    }
    return { vars: vs, rows };
  }
  function equivalent(F, G) {
    const t = jointTable([F, G]);
    const diffs = t.rows.filter((r) => r.vals[0] !== r.vals[1]);
    return { vars: t.vars, rows: t.rows, diffs, equal: !diffs.length };
  }
  function entails(gamma, G) {
    const t = jointTable([...gamma, G]), k = gamma.length;
    const premOk = (r) => r.vals.slice(0, k).every(Boolean);
    const counter = t.rows.filter((r) => premOk(r) && !r.vals[k]);
    return { vars: t.vars, rows: t.rows, counter, holds: !counter.length, premOk };
  }

  // ---------- Zufallsformeln (Übungsmodus) ----------
  function randomFormula(vs, depth, rng = Math.random) {
    const pick = (a) => a[Math.floor(rng() * a.length)];
    const go = (d) => {
      if (d <= 0 || (d < depth && rng() < 0.25)) { const v = V(pick(vs)); return rng() < 0.3 ? NOT(v) : v; }
      const op = pick(['and', 'or', 'imp', 'imp', 'iff', 'xor', 'not', 'and', 'or']);
      if (op === 'not') return NOT(go(d - 1));
      return { t: op, a: go(d - 1), b: go(d - 1) };
    };
    return go(depth);
  }
  const TEMPLATES = {
    valid: ['(p & (p -> q)) -> q', '((p -> q) & !q) -> !p', '(p -> q) | (q -> p)', '!(p & q) <-> (!p | !q)', '((p -> q) & (q -> r)) -> (p -> r)'],
    sat: ['(p -> q) -> (q -> p)', '(p | q) & !(p & q)', '(p -> q) & (q -> p)', 'p -> (q & r)'],
    unsat: ['(p -> q) & p & !q', '(p <-> q) & (p ^ q)', '!(p | !p)', '(p | q) & !p & !q'],
  };
  function exerciseFormula(rng = Math.random) {
    const target = ['valid', 'sat', 'unsat'][Math.floor(rng() * 3)];
    for (let k = 0; k < 3000; k++) {
      const vs = rng() < 0.6 ? ['p', 'q'] : ['p', 'q', 'r'];
      const f = randomFormula(vs, 2 + Math.floor(rng() * 2), rng);
      if (vars(f).length < 2 || size(f) > 16) continue;
      if (classify(truthTable(f)).kind === target) return { f, kind: target };
    }
    const list = TEMPLATES[target];
    const f = parse(list[Math.floor(rng() * list.length)]);
    return { f, kind: target };
  }

  // ---------- Umformungen ----------
  /** Ersetzt nur den obersten Operator →, ↔, ⊕, ↑, ↓ durch ¬, ∧, ∨ (Kinder bleiben). */
  function toBasicTop(g) {
    const a = g.a, b = g.b;
    switch (g.t) {
      case 'imp': return { t: 'or', a: NOT(a), b };
      case 'iff': return { t: 'or', a: { t: 'and', a, b }, b: { t: 'and', a: NOT(a), b: NOT(b) } };
      case 'xor': return { t: 'or', a: { t: 'and', a, b: NOT(b) }, b: { t: 'and', a: NOT(a), b } };
      case 'nand': return NOT({ t: 'and', a, b });
      case 'nor': return NOT({ t: 'or', a, b });
    }
    return g;
  }
  function toBasic(f) {
    if (f.t === 'var' || f.t === 'const') return f;
    if (f.t === 'not') return NOT(toBasic(f.a));
    if (f.t === 'and' || f.t === 'or') return { t: f.t, a: toBasic(f.a), b: toBasic(f.b) };
    return toBasic(toBasicTop(f));
  }
  function substitute(f, v, val) {
    if (f.t === 'var') return f.n === v ? C(val) : f;
    if (f.t === 'const') return f;
    if (f.t === 'not') return NOT(substitute(f.a, v, val));
    return { t: f.t, a: substitute(f.a, v, val), b: substitute(f.b, v, val) };
  }
  /** Konstanten einsetzen und wegkürzen (für Kofaktoren wie f|x=0). */
  function simplify(f) {
    if (f.t === 'var' || f.t === 'const') return f;
    if (f.t === 'not') { const a = simplify(f.a); if (a.t === 'const') return C(1 - a.v); if (a.t === 'not') return a.a; return NOT(a); }
    const a = simplify(f.a), b = simplify(f.b);
    const ca = a.t === 'const' ? a.v : null, cb = b.t === 'const' ? b.v : null;
    if (ca != null && cb != null) return C(op2(f.t, ca, cb));
    const neg = (x) => (x.t === 'not' ? x.a : NOT(x));
    switch (f.t) {
      case 'and': if (ca === 0 || cb === 0) return C(0); if (ca === 1) return b; if (cb === 1) return a; break;
      case 'or': if (ca === 1 || cb === 1) return C(1); if (ca === 0) return b; if (cb === 0) return a; break;
      case 'xor': if (ca === 0) return b; if (cb === 0) return a; if (ca === 1) return neg(b); if (cb === 1) return neg(a); break;
      case 'iff': if (ca === 1) return b; if (cb === 1) return a; if (ca === 0) return neg(b); if (cb === 0) return neg(a); break;
      case 'imp': if (ca === 0 || cb === 1) return C(1); if (ca === 1) return b; if (cb === 0) return neg(a); break;
      case 'nand': if (ca === 0 || cb === 0) return C(1); if (ca === 1) return neg(b); if (cb === 1) return neg(a); break;
      case 'nor': if (ca === 1 || cb === 1) return C(0); if (ca === 0) return neg(b); if (cb === 0) return neg(a); break;
    }
    return { t: f.t, a, b };
  }

  // ---------- NAND ----------
  /* Stoff: ¬p ≡ p↑p, p∧q ≡ (p↑q)↑(p↑q), p∨q ≡ (p↑p)↑(q↑q); →, ↔, ⊕, ↓ vorher in ¬, ∧, ∨ umschreiben.
     shorten: ¬¬X = X kürzen, d. h. (X↑X)↑(X↑X) → X. */
  function toNand(f, shorten) {
    const N = (x, y) => ({ t: 'nand', a: x, b: y });
    const neg = (x) => (shorten && x.t === 'nand' && toText(x.a) === toText(x.b) ? x.a : N(x, x));
    const go = (g) => {
      switch (g.t) {
        case 'var': case 'const': return g;
        case 'not': return neg(go(g.a));
        case 'and': return neg(N(go(g.a), go(g.b)));
        case 'or': return N(neg(go(g.a)), neg(go(g.b)));
        case 'nand': return N(go(g.a), go(g.b));
        default: return go(toBasicTop(g));
      }
    };
    return go(f);
  }
  function countOps(f, t) {
    let tree = 0; const shared = new Set();
    const go = (g) => { if (g.t === t) { tree++; shared.add(toText(g)); } if (g.a) go(g.a); if (g.b) go(g.b); };
    go(f);
    return { tree, shared: shared.size };
  }

  // ---------- Resolution ----------
  function normClause(lits) {
    const m = new Map();
    for (const l of lits) m.set((l.neg ? '¬' : '') + l.v, { v: l.v, neg: !!l.neg });
    return [...m.values()].sort((x, y) => natCmp(x.v, y.v) || (x.neg - y.neg));
  }
  const clauseKey = (c) => c.map((l) => (l.neg ? '¬' : '') + l.v).join(',');
  const isTautClause = (c) => c.some((l) => c.some((k) => k.v === l.v && k.neg !== l.neg));
  const clauseText = (c) => (c.length ? '{' + c.map((l) => (l.neg ? '¬' : '') + l.v).join(', ') + '}' : '□');
  const clauseTex = (c) => (c.length ? '\\{' + c.map((l) => (l.neg ? '\\neg ' : '') + varTex(l.v)).join(', ') + '\\}' : '\\square');

  function parseClauses(text) {
    const s = String(text).trim();
    if (!s) throw err('Keine Klauseln eingegeben.');
    const out = [], re = /\{([^{}]*)\}|□|∅/g;
    let m, last = 0;
    const checkGap = (gap) => { if (/[^\s,;]/.test(gap)) throw err(`Unerwarteter Text „${gap.trim()}“. Schreib jede Klausel in geschweifte Klammern, z. B. {p, !q}.`); };
    while ((m = re.exec(s))) {
      checkGap(s.slice(last, m.index));
      last = re.lastIndex;
      if (m[1] == null || !m[1].trim()) { out.push([]); continue; }
      const lits = [];
      for (const part of m[1].split(/[,;∨|]/)) {
        const p = part.trim();
        if (!p) continue;
        const lm = p.match(/^(!|¬|~|-|not\s+)?\s*([A-Za-z_À-ɏͰ-Ͽ][A-Za-z0-9_À-ɏͰ-Ͽ]*)$/i);
        if (!lm) throw err(`„${p}“ ist kein Literal. Literale sind Atome wie p oder negierte wie !p, getrennt durch Kommas.`);
        lits.push({ v: lm[2], neg: !!lm[1] });
      }
      out.push(normClause(lits));
    }
    checkGap(s.slice(last));
    if (!out.length) throw err('Keine Klausel gefunden. Beispiel: {p, q}, {!p, r}');
    return out;
  }
  function nnf(f, neg) {
    switch (f.t) {
      case 'var': return neg ? NOT(f) : f;
      case 'const': return C(neg ? 1 - f.v : f.v);
      case 'not': return nnf(f.a, !neg);
      case 'and': case 'or': return { t: (f.t === 'and') !== !!neg ? 'and' : 'or', a: nnf(f.a, neg), b: nnf(f.b, neg) };
      default: return nnf(toBasicTop(f), neg);
    }
  }
  function dedupeClauses(list) {
    const seen = new Set(), out = [];
    for (const c of list) { const k = clauseKey(c); if (!seen.has(k)) { seen.add(k); out.push(c); } }
    return out;
  }
  /** KNF als Klauselliste (tautologische Klauseln entfernt). */
  function cnfClauses(f, limit = 400) {
    const go = (g) => {
      if (g.t === 'const') return g.v ? [] : [[]];
      if (g.t === 'var') return [[{ v: g.n, neg: false }]];
      if (g.t === 'not') return [[{ v: g.a.n, neg: true }]];
      if (g.t === 'and') return dedupeClauses([...go(g.a), ...go(g.b)]);
      const A = go(g.a), B = go(g.b), out = [];
      for (const x of A) for (const y of B) {
        const c = normClause([...x, ...y]);
        if (!isTautClause(c)) out.push(c);
        if (out.length > limit) throw err('Die KNF wird zu groß (über ' + limit + ' Klauseln). Vereinfache die Formeln.');
      }
      return dedupeClauses(out);
    };
    return go(nnf(f, false));
  }
  const clauseAst = (c) => orAll(c.map((l) => lit(l.v, l.neg)));

  /** Saturierung (Given-Clause-Reihenfolge): Paare (i, j) mit i < j, neue Klauseln hinten anhängen. */
  function resolution(input, opts = {}) {
    const max = opts.maxClauses || 2500;
    const list = input.map((c, i) => ({ id: i + 1, lits: normClause(c), from: null, on: null, taut: isTautClause(normClause(c)) }));
    const keys = new Map();
    for (const c of list) if (!keys.has(clauseKey(c.lits))) keys.set(clauseKey(c.lits), c.id);
    let discarded = 0, emptyId = null, truncated = false;
    const e0 = list.find((c) => !c.lits.length);
    if (e0) emptyId = e0.id;
    outer: for (let j = 0; j < list.length && emptyId == null; j++) {
      for (let i = 0; i < j; i++) {
        const A = list[i].lits, B = list[j].lits;
        for (const l of A) {
          if (!B.some((k) => k.v === l.v && k.neg !== l.neg)) continue;
          const r = normClause([
            ...A.filter((k) => !(k.v === l.v && k.neg === l.neg)),
            ...B.filter((k) => !(k.v === l.v && k.neg !== l.neg)),
          ]);
          if (isTautClause(r)) { discarded++; continue; }
          const key = clauseKey(r);
          if (keys.has(key)) continue;
          const c = { id: list.length + 1, lits: r, from: [list[i].id, list[j].id], on: l.v };
          list.push(c); keys.set(key, c.id);
          if (!r.length) { emptyId = c.id; break outer; }
          if (list.length >= max) { truncated = true; break outer; }
        }
      }
    }
    const byId = new Map(list.map((c) => [c.id, c]));
    let proof = null;
    if (emptyId != null) {
      const need = new Set(), st = [emptyId];
      while (st.length) { const id = st.pop(); if (need.has(id)) continue; need.add(id); const c = byId.get(id); if (c.from) st.push(...c.from); }
      proof = [...need].sort((a, b) => a - b).map((id) => byId.get(id));
    }
    const vs = [...new Set(input.flat().map((l) => l.v))].sort(natCmp);
    let model = null;
    if (emptyId == null && vs.length <= 20) {
      for (let r = 0; r < 1 << vs.length && !model; r++) {
        const val = {}; vs.forEach((v, i) => { val[v] = (r >> (vs.length - 1 - i)) & 1; });
        if (input.every((c) => c.some((l) => (val[l.v] ? !l.neg : l.neg)))) model = val;
      }
    }
    return { clauses: list, inputCount: input.length, discarded, emptyId, proof, truncated, saturated: emptyId == null && !truncated, model, vars: vs };
  }

  // ---------- ROBDD ----------
  function robdd(f, order, opts = {}) {
    const n = order.length;
    for (const v of vars(f)) if (!order.includes(v)) throw err(`Variable ${v} fehlt in der Ordnung.`);
    if (new Set(order).size !== n) throw err('Eine Variable kommt in der Ordnung doppelt vor.');
    if (n > 14) throw err('Höchstens 14 Variablen.');
    const fn = compile(f, order), N = 1 << n, tt = new Uint8Array(N), bits = new Array(n);
    for (let r = 0; r < N; r++) { for (let i = 0; i < n; i++) bits[i] = (r >> (n - 1 - i)) & 1; tt[r] = fn(bits); }
    const withF = opts.formulas && n <= 10;
    const nodes = [], unique = new Map();
    let elim = 0, merged = 0;
    const build = (level, off, sz, sub) => {
      if (level === n) return tt[off]; // Terminal 0 oder 1
      const half = sz >> 1, v = order[level];
      const lo = build(level + 1, off, half, withF ? simplify(substitute(sub, v, 0)) : null);
      const hi = build(level + 1, off + half, half, withF ? simplify(substitute(sub, v, 1)) : null);
      if (lo === hi) { elim++; return lo; } // Eliminationsregel
      const key = level + ':' + lo + ':' + hi;
      if (unique.has(key)) { merged++; return unique.get(key); } // Verschmelzungsregel
      const id = nodes.length + 2;
      nodes.push({ id, level, v, low: lo, high: hi, f: sub });
      unique.set(key, id);
      return id;
    };
    const root = build(0, 0, N, withF ? simplify(f) : null);
    const byId = new Map(nodes.map((nd) => [nd.id, nd]));
    const disc = new Map(), q = [root];
    while (q.length) { const id = q.shift(); if (id < 2 || disc.has(id)) continue; disc.set(id, disc.size); const nd = byId.get(id); q.push(nd.low, nd.high); }
    const ordered = nodes.filter((nd) => disc.has(nd.id)).sort((a, b) => a.level - b.level || disc.get(a.id) - disc.get(b.id));
    ordered.forEach((nd, i) => { nd.name = 'n' + (i + 1); });
    const terminals = new Set();
    if (root < 2) terminals.add(root);
    for (const nd of ordered) { if (nd.low < 2) terminals.add(nd.low); if (nd.high < 2) terminals.add(nd.high); }
    return { order: order.slice(), root, nodes: ordered, byId, size: ordered.length, terminals: [...terminals].sort(), elim, merged, fullTree: N - 1 };
  }
  function permutations(arr) {
    if (arr.length <= 1) return [arr.slice()];
    const out = [];
    arr.forEach((x, i) => { for (const p of permutations([...arr.slice(0, i), ...arr.slice(i + 1)])) out.push([x, ...p]); });
    return out;
  }
  function bestOrders(f, vs) {
    vs = vs || vars(f);
    if (vs.length > 6) throw err('Die Suche über alle Ordnungen geht bis 6 Variablen (6! = 720).');
    const all = permutations(vs).map((o) => ({ order: o, size: robdd(f, o).size }));
    all.sort((a, b) => a.size - b.size);
    const min = all[0].size, max = all[all.length - 1].size;
    return { all, min, max, best: all.filter((x) => x.size === min), worst: all.filter((x) => x.size === max) };
  }

  // ---------- KV-Diagramm & Quine-McCluskey ----------
  const GRAY = { 1: ['0', '1'], 2: ['00', '01', '11', '10'] };
  function kvLayout(n) {
    if (n < 2 || n > 4) throw err('Das KV-Diagramm hier unterstützt 2 bis 4 Variablen.');
    const rowsN = n === 4 ? 2 : 1, colsN = n - rowsN;
    const rowVars = [...Array(rowsN).keys()], colVars = [...Array(colsN).keys()].map((i) => i + rowsN);
    const rowCodes = GRAY[rowsN], colCodes = GRAY[colsN];
    return { n, rowVars, colVars, rowCodes, colCodes, cell: (r, c) => parseInt(rowCodes[r] + colCodes[c], 2) };
  }
  function qmc(n, ones, dcs = []) {
    const M = 1 << n;
    ones = [...new Set(ones)].sort((a, b) => a - b);
    dcs = [...new Set(dcs)].filter((d) => !ones.includes(d)).sort((a, b) => a - b);
    for (const m of [...ones, ...dcs]) if (!Number.isInteger(m) || m < 0 || m >= M) throw err(`Minterm ${m} passt nicht zu ${n} Variablen (erlaubt 0 bis ${M - 1}).`);
    const pat = (m) => m.toString(2).padStart(n, '0');
    let cur = [...ones, ...dcs].sort((a, b) => a - b).map((m) => ({ pat: pat(m), ms: [m] }));
    const columns = [];
    const primes = new Map();
    while (cur.length) {
      columns.push(cur);
      const used = new Set(), next = new Map();
      for (let i = 0; i < cur.length; i++) for (let j = i + 1; j < cur.length; j++) {
        const a = cur[i].pat, b = cur[j].pat;
        let diff = -1, ok = true;
        for (let k = 0; k < n; k++) if (a[k] !== b[k]) {
          if (a[k] === '-' || b[k] === '-' || diff >= 0) { ok = false; break; }
          diff = k;
        }
        if (!ok || diff < 0) continue;
        used.add(i); used.add(j);
        const p = a.slice(0, diff) + '-' + a.slice(diff + 1);
        if (!next.has(p)) next.set(p, { pat: p, ms: [...new Set([...cur[i].ms, ...cur[j].ms])].sort((x, y) => x - y) });
      }
      cur.forEach((c, i) => { if (!used.has(i) && !primes.has(c.pat)) primes.set(c.pat, c); });
      cur = [...next.values()];
    }
    const lits = (p) => [...p].filter((ch) => ch !== '-').length;
    const P = [...primes.values()].map((p) => ({ pat: p.pat, ms: p.ms, cover: p.ms.filter((m) => ones.includes(m)), lits: lits(p.pat) }))
      .sort((a, b) => a.lits - b.lits || (a.pat < b.pat ? 1 : -1));
    const cand = P.filter((p) => p.cover.length);
    const essential = [];
    for (const m of ones) {
      const cov = cand.filter((p) => p.cover.includes(m));
      if (cov.length === 1 && !essential.includes(cov[0])) essential.push(cov[0]);
    }
    // exakte minimale Überdeckung (Kosten: Anzahl Terme, dann Literale)
    let best = null; const sols = new Map();
    const costOf = (sel) => [sel.length, sel.reduce((s, p) => s + p.lits, 0)];
    const better = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
    const rec = (chosen, unc) => {
      const c = costOf(chosen);
      if (best && (c[0] > best[0] || (c[0] === best[0] && c[1] > best[1]))) return;
      if (!unc.length) {
        if (!best || better(c, best)) { best = c; sols.clear(); }
        const key = chosen.map((p) => p.pat).sort().join('|');
        if (!sols.has(key) && sols.size < 24) sols.set(key, chosen.slice());
        return;
      }
      if (best && c[0] >= best[0]) return; // noch ein Term nötig, wäre zu viel
      let m = unc[0], opts = null;
      for (const x of unc) { const o = cand.filter((p) => p.cover.includes(x)); if (!opts || o.length < opts.length) { opts = o; m = x; } }
      for (const p of opts) if (!chosen.includes(p)) rec([...chosen, p], unc.filter((x) => !p.cover.includes(x)));
    };
    const unc0 = ones.filter((m) => !essential.some((p) => p.cover.includes(m)));
    rec(essential.slice(), unc0);
    const order = (sel) => sel.slice().sort((a, b) => a.lits - b.lits || (a.pat < b.pat ? 1 : -1));
    const solutions = ones.length ? [...sols.values()].map(order) : [[]];
    return { n, ones, dcs, columns, primes: P, essential, solutions, cost: best || [0, 0] };
  }
  const patTerm = (p, names) => andAll([...p].map((ch, i) => (ch === '-' ? null : lit(names[i], ch === '0'))).filter(Boolean));
  const solutionAst = (sol, names) => orAll(sol.map((p) => patTerm(p.pat, names)));
  function mintermsOf(f, names) {
    const fn = compile(f, names), n = names.length, out = [];
    for (let m = 0; m < 1 << n; m++) if (fn(names.map((_, i) => (m >> (n - 1 - i)) & 1))) out.push(m);
    return out;
  }
  /** Zerlegt eine DNF in Terme aus Literalen; null, wenn keine DNF. */
  function dnfTerms(f) {
    if (f.t === 'const') return f.v ? [[]] : [];
    const flat = (g, t, acc) => { if (g.t === t) { flat(g.a, t, acc); flat(g.b, t, acc); } else acc.push(g); return acc; };
    const terms = [];
    for (const term of flat(f, 'or', [])) {
      const ls = [];
      for (const x of flat(term, 'and', [])) {
        if (x.t === 'var') ls.push({ v: x.n, neg: false });
        else if (x.t === 'not' && x.a.t === 'var') ls.push({ v: x.a.n, neg: true });
        else if (x.t === 'const' && x.v === 1) continue;
        else return null;
      }
      terms.push(ls);
    }
    return terms;
  }

  // ---------- Addierer ----------
  function rippleCarry(a, b, n, sub, cin) {
    const M = 1 << n, mask = M - 1;
    a &= mask; b &= mask;
    const bEff = sub ? ~b & mask : b;
    let c = sub ? 1 : cin ? 1 : 0;
    const c0 = c, stages = [];
    for (let i = 0; i < n; i++) {
      const ai = (a >> i) & 1, bi = (bEff >> i) & 1, s = ai ^ bi ^ c, co = (ai & bi) | (c & (ai ^ bi));
      stages.push({ i, a: ai, b: (b >> i) & 1, bEff: bi, cin: c, s, cout: co });
      c = co;
    }
    const sum = stages.reduce((acc, st) => acc | (st.s << st.i), 0);
    const signed = (x) => (x & (M >> 1) ? x - M : x);
    const cn = c, cn1 = stages[n - 1].cin;
    return {
      n, a, b, bEff, sub: !!sub, c0, stages, sum, cout: cn, overflow: (cn ^ cn1) === 1,
      ua: a, ub: b, usum: sum, sa: signed(a), sb: signed(b), ssum: signed(sum),
      exactU: sub ? a - b : a + b + c0, exactS: sub ? signed(a) - signed(b) : signed(a) + signed(b) + c0,
    };
  }

  // ---------- Huffman, Entropie, Präfixcodes ----------
  function huffman(items) {
    if (!items.length) throw err('Keine Zeichen eingegeben.');
    const leaves = items.map((it, i) => ({ id: i, label: String(it.s), sym: String(it.s), p: it.p }));
    const pool = leaves.slice(), steps = [];
    let nextId = leaves.length;
    const cmp = (x, y) => (Math.abs(x.p - y.p) < 1e-12 ? x.id - y.id : x.p - y.p);
    while (pool.length > 1) {
      pool.sort(cmp);
      const a = pool.shift(), b = pool.shift();
      const nd = { id: nextId++, label: a.label + b.label, p: a.p + b.p, left: a, right: b };
      pool.push(nd);
      steps.push({ a, b, node: nd, rest: pool.slice().sort(cmp) });
    }
    const root = pool[0], codes = {};
    const walk = (nd, w) => { if (!nd.left) { codes[nd.sym] = w || '0'; return; } walk(nd.left, w + '0'); walk(nd.right, w + '1'); };
    walk(root, '');
    const total = items.reduce((s, it) => s + it.p, 0);
    const rows = items.map((it) => {
      const p = it.p / total, l = codes[String(it.s)].length;
      return { s: String(it.s), p, code: codes[String(it.s)], len: l, pl: p * l, info: p > 0 ? -Math.log2(p) : 0, h: p > 0 ? -p * Math.log2(p) : 0 };
    });
    const Lbar = rows.reduce((s, r) => s + r.pl, 0), H = rows.reduce((s, r) => s + r.h, 0), kraft = rows.reduce((s, r) => s + Math.pow(2, -r.len), 0);
    return { root, steps, codes, rows, L: Lbar, H, kraft, bound: H <= Lbar + 1e-12 && Lbar < H + 1 };
  }
  function entropy(ps) { const t = ps.reduce((s, p) => s + p, 0); return ps.reduce((s, p) => (p > 0 ? s - (p / t) * Math.log2(p / t) : s), 0); }
  function parseProbs(text) {
    const s = String(text);
    const re = /([^\s:=,;]+?)\s*[:=]?\s*(\d+(?:[.,]\d+)?(?:\/\d+)?|[.,]\d+)(?=[\s,;]|$)/g;
    const items = []; let m, last = 0;
    while ((m = re.exec(s))) {
      if (/[^\s,;]/.test(s.slice(last, m.index))) throw err(`Unverständlich: „${s.slice(last, m.index).trim()}“. Format: Zeichen und Wahrscheinlichkeit, z. B. A 0.4`);
      last = re.lastIndex;
      let num = m[2].replace(',', '.'), p;
      if (num.includes('/')) { const [x, y] = num.split('/').map(Number); if (!y) throw err('Division durch 0 in ' + m[2]); p = x / y; } else p = Number(num);
      if (!(p >= 0)) throw err('Ungültige Wahrscheinlichkeit ' + m[2]);
      const sym = m[1] === '␣' ? ' ' : m[1];
      if (items.some((it) => it.s === sym)) throw err(`Zeichen „${m[1]}“ kommt doppelt vor.`);
      items.push({ s: sym, p });
    }
    if (/[^\s,;]/.test(s.slice(last))) throw err(`Unverständlich: „${s.slice(last).trim()}“. Format: Zeichen und Wahrscheinlichkeit, z. B. A 0.4`);
    if (!items.length) throw err('Keine Zeichen gefunden. Format: A 0.4, B 0.2, …');
    const total = items.reduce((t, it) => t + it.p, 0);
    if (!(total > 0)) throw err('Die Summe der Wahrscheinlichkeiten ist 0.');
    return { items, total, normalized: Math.abs(total - 1) > 1e-9 };
  }
  function textFrequencies(text) {
    const counts = new Map();
    for (const ch of String(text)) counts.set(ch, (counts.get(ch) || 0) + 1);
    return [...counts].map(([s, c]) => ({ s, p: c, count: c }));
  }
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  function kraftSum(lengths) {
    if (!lengths.length) return { num: 0, den: 1, value: 0 };
    const Lm = Math.max(...lengths);
    if (Lm > 40) throw err('Codewörter länger als 40 Zeichen werden nicht unterstützt.');
    let num = lengths.reduce((s, l) => s + Math.pow(2, Lm - l), 0), den = Math.pow(2, Lm);
    const g = gcd(num, den); num /= g; den /= g;
    return { num, den, value: num / den };
  }
  function prefixCheck(words) {
    for (const w of words) if (!/^[01]+$/.test(w)) throw err(`„${w}“ ist kein binäres Codewort (nur 0 und 1).`);
    const conflicts = [];
    for (let i = 0; i < words.length; i++) for (let j = 0; j < words.length; j++) {
      if (i === j) continue;
      if (words[i] === words[j] && i < j) conflicts.push({ a: words[i], b: words[j], dup: true });
      else if (words[i] !== words[j] && words[j].startsWith(words[i])) conflicts.push({ a: words[i], b: words[j], dup: false });
    }
    return { prefixFree: !conflicts.length, conflicts, kraft: kraftSum(words.map((w) => w.length)) };
  }
  /** Kanonischer Präfixcode zu Längen (existiert genau bei Kraft-Summe ≤ 1). */
  function canonicalCode(lengths) {
    const k = kraftSum(lengths);
    if (k.value > 1 + 1e-12) return null;
    const idx = lengths.map((l, i) => i).sort((a, b) => lengths[a] - lengths[b] || a - b);
    const out = new Array(lengths.length);
    let code = 0, prev = lengths[idx[0]];
    idx.forEach((i, t) => {
      const l = lengths[i];
      if (t > 0) { code = (code + 1) * Math.pow(2, l - prev); }
      else code = 0;
      prev = l;
      out[i] = code.toString(2).padStart(l, '0');
    });
    return out;
  }

  // ---------- Hamming ----------
  const HAM_GROUPS = { 1: [1, 3, 5, 7], 2: [2, 3, 6, 7], 4: [4, 5, 6, 7] };
  const HAM_ROLES = ['p1', 'p2', 'd1', 'p4', 'd2', 'd3', 'd4'];
  /** d = [d1,d2,d3,d4] → Codewort c[0..6] = Positionen 1..7. */
  function hammingEncode(d) {
    const [d1, d2, d3, d4] = d.map((x) => (x ? 1 : 0));
    const p1 = d1 ^ d2 ^ d4, p2 = d1 ^ d3 ^ d4, p4 = d2 ^ d3 ^ d4;
    return [p1, p2, d1, p4, d2, d3, d4];
  }
  function hammingSyndrome(r) {
    const par = (g) => g.reduce((s, pos) => s ^ r[pos - 1], 0);
    const s1 = par(HAM_GROUPS[1]), s2 = par(HAM_GROUPS[2]), s4 = par(HAM_GROUPS[4]);
    const pos = 4 * s4 + 2 * s2 + s1;
    const corrected = r.slice();
    if (pos) corrected[pos - 1] ^= 1;
    return { s1, s2, s4, pos, corrected, data: [corrected[2], corrected[4], corrected[5], corrected[6]] };
  }
  function hammingDistance(x, y) {
    if (x.length !== y.length) throw err(`„${x}“ und „${y}“ sind verschieden lang.`);
    let d = 0; for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) d++;
    return d;
  }
  function minDistance(words) {
    if (words.length < 2) throw err('Gib mindestens zwei Codewörter ein.');
    const L0 = words[0].length;
    for (const w of words) if (w.length !== L0) throw err(`Alle Codewörter müssen gleich lang sein („${w}“ hat ${w.length} statt ${L0} Stellen).`);
    for (let i = 0; i < words.length; i++) for (let j = i + 1; j < words.length; j++) if (words[i] === words[j]) throw err(`Codewort „${words[i]}“ kommt doppelt vor.`);
    const matrix = words.map((x) => words.map((y) => hammingDistance(x, y)));
    let dmin = Infinity; const pairs = [];
    for (let i = 0; i < words.length; i++) for (let j = i + 1; j < words.length; j++) {
      const d = matrix[i][j];
      if (d < dmin) { dmin = d; pairs.length = 0; }
      if (d === dmin) pairs.push([i, j]);
    }
    return { matrix, dmin, pairs, detect: dmin - 1, correct: Math.floor((dmin - 1) / 2) };
  }

  const LOGIC = {
    tokenize, parse, splitList, evaluate, compile, vars, unionVars, toTex, toText, varTex, size, op2,
    V, C, NOT, lit, andAll, orAll, subformulas, truthTable, classify, canonicalForms, jointTable, equivalent, entails,
    randomFormula, exerciseFormula, toBasic, toBasicTop, substitute, simplify, toNand, countOps, nnf,
    normClause, clauseKey, clauseText, clauseTex, isTautClause, parseClauses, cnfClauses, clauseAst, resolution,
    robdd, permutations, bestOrders, kvLayout, qmc, patTerm, solutionAst, mintermsOf, dnfTerms,
    rippleCarry, huffman, entropy, parseProbs, textFrequencies, kraftSum, prefixCheck, canonicalCode,
    HAM_GROUPS, HAM_ROLES, hammingEncode, hammingSyndrome, hammingDistance, minDistance, natCmp,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = LOGIC;
  if (typeof BB === 'undefined') return;
  BB.logic = Object.assign(BB.logic || {}, LOGIC);

  // =====================================================================
  // Teil 2 · Werkzeuge (Browser)
  // =====================================================================
  const Lg = LOGIC;
  let uidN = 0;
  const uid = (p) => `${p}-${++uidN}`;
  const fmt = (x, d = 4) => (Number.isFinite(x) ? String(+x.toFixed(d)) : String(x));
  const svgEsc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const MONO = 'style="font-family: var(--mono)"';
  /** Variablenname für SVG, Ziffern tiefgestellt. */
  function svgName(n) {
    const m = String(n).match(/^([A-Za-z]+)_?(\d+)$/);
    return m ? `${svgEsc(m[1])}<tspan font-size="0.72em" dy="0.3em">${m[2]}</tspan>` : svgEsc(n);
  }

  function ui(api) {
    const { h, tex } = api;
    const T = (f, eima, display) => tex(Lg.toTex(f, { eima }), display);
    const textInput = (idp, value, attrs) => h('input', Object.assign({ type: 'text', id: uid(idp), class: 'mono', value, autocomplete: 'off', spellcheck: 'false', autocapitalize: 'off' }, attrs || {}));
    const field = (label, el, grow) => h('label', { class: 'field', style: grow ? { flex: '1 1 260px' } : null }, label, el);
    const select = (idp, opts, val) => h('select', { id: uid(idp) }, opts.map(([v, l]) => h('option', { value: v, selected: v === val ? true : null }, l)));
    const btn = (label, onclick, cls) => h('button', { type: 'button', class: 'btn' + (cls ? ' ' + cls : ''), onclick }, label);
    const askBtn = () => document.createTextNode('');
    const bad = (msg) => h('p', { class: 'bad', style: { margin: 0 } }, msg);
    const p = (html, cls) => h('p', { class: cls || null, style: { margin: '0 0 8px' }, html });
    function grid(cols, rows, rowCls) {
      return h('table', { class: 'grid' },
        h('thead', null, h('tr', null, cols.map((c) => h('th', { html: c.head })))),
        h('tbody', null, rows.map((r, i) => h('tr', { class: rowCls ? rowCls(r, i) || null : null },
          cols.map((c) => h('td', { html: String(c.cell(r, i)), class: c.cls ? c.cls(r, i) || null : null }))))));
    }
    const steps = (items) => h('ol', { class: 'steps' }, items.map((x) => h('li', { html: x })));
    const val = (v, eima) => (eima ? (v ? 'W' : 'F') : String(v));
    const belegung = (vs, bits, eima) => vs.map((v, i) => `${v}=${val(bits[i], eima)}`).join(', ');
    const belegTex = (vs, bits, eima) => tex(vs.map((v, i) => `${Lg.varTex(v)}=${eima ? (bits[i] ? '\\mathrm{W}' : '\\mathrm{F}') : bits[i]}`).join(',\\ '));
    return { h, tex, T, textInput, field, select, btn, askBtn, bad, p, grid, steps, val, belegung, belegTex };
  }
  const SYNTAX = 'Schreibweise: ¬ als ! ~ not · ∧ als & and (oder nebeneinander: a b) · ∨ als | or + · → als -> · ↔ als <-> · ⊕ als ^ xor · ↑ nand · ↓ nor · Konstanten 0, 1. Bindung: ¬ vor ∧ vor ∨/⊕ vor → vor ↔.';

  // ---------------------------------------------------------------------
  // 1 · Wahrheitstafel & Normalformen
  // ---------------------------------------------------------------------
  BB.tool('gds-wahrheitstafel', {
    title: 'Wahrheitstafel & Normalformen',
    blurb: 'Formel → Wahrheitstafel, Urteil gültig / erfüllbar / unerfüllbar, kanonische DNF und KNF. Mit Übungsmodus.',
    sections: ['gds-3', 'eima-1.1'],
    mount(root, api) {
      const U = ui(api), { h } = U;
      const inp = U.textInput('gds-tt-formel', '(p -> q) <-> (!q -> !p)', { style: { width: '100%' } });
      const nota = U.select('gds-tt-notation', [['gds', '0/1 und → (GDS)'], ['eima', 'W/F und ⇒ (EIMA)']], 'gds');
      const subsBox = h('input', { type: 'checkbox', id: uid('gds-tt-teil'), checked: true });
      const out = h('div', { class: 'tool', style: { gap: '12px' } });
      const EX = [['Kontraposition', '(p -> q) <-> (!q -> !p)'], ['Modus Ponens', '(p & (p -> q)) -> q'], ['XOR', 'p ^ q'],
        ['De Morgan', '!(p & q) <-> (!p | !q)'], ['Widerspruch', 'p & !p'], ['Umkehrung', '(p -> q) -> (q -> p)'], ['Distributiv', 'p & (q | r)']];
      let ctx = '';
      function render() {
        const eima = nota.value === 'eima';
        let f;
        try { f = Lg.parse(inp.value); } catch (e) { out.replaceChildren(U.bad(e.message)); ctx = 'Fehler: ' + e.message; return; }
        const vs = Lg.vars(f);
        if (vs.length > 6) { out.replaceChildren(U.bad(`Die Formel hat ${vs.length} Variablen. Für die Tafel gehen höchstens 6 (64 Zeilen).`)); return; }
        const tt = Lg.truthTable(f, vs, subsBox.checked);
        const cl = Lg.classify(tt), cf = Lg.canonicalForms(tt);
        const subs = tt.subs.slice(0, -1);
        const rows = eima ? tt.rows.slice().reverse() : tt.rows;
        const cols = [
          ...vs.map((v, i) => ({ head: U.tex(Lg.varTex(v)), cell: (r) => U.val(r.bits[i], eima) })),
          ...subs.map((s, k) => ({ head: U.T(s, eima), cell: (r) => U.val(r.subs[k], eima) })),
          { head: 'F = ' + U.T(f, eima), cell: (r) => `<b>${U.val(r.val, eima)}</b>`, cls: (r) => (r.val ? 'hl' : '') },
          { head: 'liefert', cell: (r) => {
            const m = r.val ? cf.minterms.find((x) => x.row === r.r) : cf.clauses.find((x) => x.row === r.r);
            return `<span class="muted">${r.val ? 'Minterm' : 'Klausel'}</span> ${U.T(m.ast, eima)}`;
          } },
        ];
        const N = tt.rows.length, firstOne = tt.rows.find((r) => r.val), firstZero = tt.rows.find((r) => !r.val);
        const verdict = {
          valid: () => `<b class="ok">Gültig (Tautologie).</b> In allen ${N} Zeilen ist F = ${U.val(1, eima)}. Also ist ¬F unerfüllbar.`,
          sat: () => `<b class="warn">Erfüllbar, aber nicht gültig.</b> ${cl.ones} von ${N} Zeilen ergeben ${U.val(1, eima)}, z. B. ${U.belegTex(vs, firstOne.bits, eima)}; widerlegt wird F etwa durch ${U.belegTex(vs, firstZero.bits, eima)}.`,
          unsat: () => `<b class="bad">Unerfüllbar.</b> Alle ${N} Zeilen ergeben ${U.val(0, eima)}. Also ist ¬F gültig.`,
        }[cl.kind]();
        const LIM = 32;
        const dnfTex = cf.minterms.length > LIM ? `<span class="muted">${cf.minterms.length} Minterme (zu lang für die Anzeige)</span>` : U.T(cf.dnf, eima, true);
        const knfTex = cf.clauses.length > LIM ? `<span class="muted">${cf.clauses.length} Klauseln (zu lang für die Anzeige)</span>` : U.T(cf.knf, eima, true);
        const stepList = [
          `Je Zeile wird F aus den Teilformeln von innen nach außen ausgewertet (${N} = 2<sup>${vs.length}</sup> Belegungen).`,
          `<b>DNF</b> aus den ${cl.ones} Zeilen mit F = ${U.val(1, eima)}: je Zeile ein Minterm. Variable mit Wert ${U.val(1, eima)} kommt positiv hinein, mit ${U.val(0, eima)} negiert; der Minterm ist genau in dieser Zeile wahr.` +
            (cf.minterms.length ? '' : ' Keine solche Zeile: Die DNF ist die leere Disjunktion ' + U.tex(eima ? '\\mathrm{F}' : '0') + '.'),
          `<b>KNF</b> aus den ${N - cl.ones} Zeilen mit F = ${U.val(0, eima)}: je Zeile eine Klausel, die genau diese Zeile ausschließt (Variable mit Wert ${U.val(1, eima)} negiert, mit ${U.val(0, eima)} positiv).` +
            (cf.clauses.length ? '' : ' Keine solche Zeile: Die KNF ist die leere Konjunktion ' + U.tex(eima ? '\\mathrm{W}' : '1') + '.'),
          firstZero && cf.clauses.length ? `Beispiel: Die Klausel ${U.T(cf.clauses[0].ast, eima)} ist nur bei ${U.belegTex(vs, cf.clauses[0].bits, eima)} falsch.` : null,
        ].filter(Boolean);
        out.replaceChildren(
          h('div', { class: 'out' }, U.grid(cols, rows, (r) => (r.val ? '' : null))),
          h('div', { class: 'out' }, U.p(verdict), U.p('Kanonische DNF:', 'muted'), h('div', { html: dnfTex }), U.p('Kanonische KNF:', 'muted'), h('div', { html: knfTex })),
          U.steps(stepList));
        ctx = `Wahrheitstafel für F = ${Lg.toText(f, { eima })} (Variablen ${vs.join(', ')}):\n` +
          tt.rows.map((r) => `${U.belegung(vs, r.bits, eima)} → ${U.val(r.val, eima)}`).join('\n') +
          `\nUrteil: ${{ valid: 'gültig (Tautologie)', sat: 'erfüllbar, nicht gültig', unsat: 'unerfüllbar' }[cl.kind]}` +
          `\nKanonische DNF: ${Lg.toText(cf.dnf, { eima })}\nKanonische KNF: ${Lg.toText(cf.knf, { eima })}`;
      }
      inp.addEventListener('input', render);
      nota.addEventListener('change', render);
      subsBox.addEventListener('change', render);

      // Übungsmodus
      const pr = h('div', { class: 'out', hidden: true });
      let task = null;
      function newTask() {
        task = Lg.exerciseFormula();
        const eima = nota.value === 'eima';
        const fb = h('div');
        const choice = (kind, label) => U.btn(label, () => check(kind, fb), 'secondary');
        pr.hidden = false;
        pr.replaceChildren(U.p('Klassifiziere die Formel:'), h('div', { html: U.T(task.f, eima, true) }),
          h('div', { class: 'row' }, choice('valid', 'gültig'), choice('sat', 'erfüllbar, nicht gültig'), choice('unsat', 'unerfüllbar')), fb);
      }
      function check(kind, fb) {
        const eima = nota.value === 'eima';
        const name = { valid: 'gültig (Tautologie)', sat: 'erfüllbar, aber nicht gültig', unsat: 'unerfüllbar' };
        const tt = Lg.truthTable(task.f), vs = tt.vars, cl = Lg.classify(tt);
        const ok = kind === task.kind;
        const witness1 = tt.rows.find((r) => r.val), witness0 = tt.rows.find((r) => !r.val);
        const why = task.kind === 'valid' ? `Alle ${cl.total} Zeilen ergeben ${U.val(1, eima)}.`
          : task.kind === 'unsat' ? `Alle ${cl.total} Zeilen ergeben ${U.val(0, eima)}.`
            : `Wahr bei ${U.belegTex(vs, witness1.bits, eima)}, falsch bei ${U.belegTex(vs, witness0.bits, eima)}.`;
        fb.replaceChildren(
          U.p(ok ? `<b class="ok">Richtig:</b> ${name[task.kind]}. ${why}` : `<b class="bad">Nicht ganz.</b> Die Formel ist ${name[task.kind]}. ${why}`),
          h('div', { class: 'out' }, U.grid([...vs.map((v, i) => ({ head: U.tex(Lg.varTex(v)), cell: (r) => U.val(r.bits[i], eima) })),
            { head: U.T(task.f, eima), cell: (r) => `<b>${U.val(r.val, eima)}</b>`, cls: (r) => (r.val ? 'hl' : '') }], tt.rows)),
          h('div', { class: 'row' }, U.btn('In die Tafel oben übernehmen', () => { inp.value = Lg.toText(task.f).replace(/¬/g, '!').replace(/∧/g, '&').replace(/∨/g, '|').replace(/→/g, '->').replace(/↔/g, '<->').replace(/⊕/g, '^'); render(); }, 'ghost'),
            U.btn('Neue Aufgabe', newTask, 'secondary')));
      }

      root.append(
        h('div', { class: 'row' }, U.field('Formel F', inp, true), U.field('Notation', nota),
          h('label', { class: 'field', style: { flexDirection: 'row', alignItems: 'center', gap: '6px' } }, subsBox, 'Teilformel-Spalten')),
        h('div', { class: 'row' }, EX.map(([l, s]) => U.btn(l, () => { inp.value = s; render(); }, 'ghost'))),
        h('p', { class: 'note', style: { margin: 0 } }, SYNTAX),
        out,
        h('div', { class: 'row' }, U.askBtn(() => ctx, 'Erklär mir diese Wahrheitstafel und wie DNF und KNF daraus entstehen.'), U.btn('Übung: Neue Aufgabe', newTask, 'secondary')),
        pr);
      render();
    },
  });

  // ---------------------------------------------------------------------
  // 1b · Äquivalenz und Folgerung
  // ---------------------------------------------------------------------
  BB.tool('gds-aequivalenz', {
    title: 'Äquivalenz- und Folgerungsprüfer',
    blurb: 'Prüft F ≡ G oder Γ ⊨ G per Wahrheitstafel und zeigt Gegenbeispiel-Belegungen.',
    sections: ['gds-3', 'eima-1.1'],
    mount(root, api) {
      const U = ui(api), { h } = U;
      const mode = U.select('gds-aeq-modus', [['eq', 'Äquivalenz F ≡ G'], ['ent', 'Folgerung Γ ⊨ G']], 'eq');
      const fIn = U.textInput('gds-aeq-f', 'p -> q', { style: { width: '100%' } });
      const gIn = U.textInput('gds-aeq-g', '!q -> !p', { style: { width: '100%' } });
      const fLab = h('label', { class: 'field', style: { flex: '1 1 260px' } }, 'F', fIn);
      const out = h('div', { class: 'tool', style: { gap: '12px' } });
      const EX = [['Kontraposition', 'eq', 'p -> q', '!q -> !p'], ['Umkehrung', 'eq', 'p -> q', 'q -> p'], ['Implikation als ∨', 'eq', 'p -> q', '!p | q'],
        ['De Morgan', 'eq', '!(p | q)', '!p & !q'], ['Stoffbeispiel', 'ent', 'p | q, p -> r, q -> r', 'r'], ['Modus Ponens', 'ent', 'p, p -> q', 'q'], ['Fehlschluss', 'ent', 'p -> q, q', 'p']];
      let ctx = '';
      function render() {
        const ent = mode.value === 'ent';
        fLab.firstChild.textContent = ent ? 'Γ (Formeln, durch Komma getrennt)' : 'F';
        let F, G, gamma;
        try {
          gamma = Lg.splitList(fIn.value).map(Lg.parse);
          if (!gamma.length) throw new Error(ent ? 'Γ ist leer.' : 'F ist leer.');
          if (!ent && gamma.length > 1) throw new Error('Für die Äquivalenz bitte genau eine Formel F (ohne Komma).');
          F = gamma[0]; G = Lg.parse(gIn.value);
        } catch (e) { out.replaceChildren(U.bad(e.message)); ctx = 'Fehler: ' + e.message; return; }
        let res;
        try { res = ent ? Lg.entails(gamma, G) : Lg.equivalent(F, G); } catch (e) { out.replaceChildren(U.bad(e.message)); return; }
        const vs = res.vars;
        if (vs.length > 6) { out.replaceChildren(U.bad('Höchstens 6 Variablen.')); return; }
        const fs = ent ? [...gamma, G] : [F, G];
        const cols = [
          ...vs.map((v, i) => ({ head: U.tex(Lg.varTex(v)), cell: (r) => r.bits[i] })),
          ...fs.map((f, k) => ({ head: (ent ? (k < gamma.length ? '' : 'G = ') : (k ? 'G = ' : 'F = ')) + U.T(f), cell: (r) => `<b>${r.vals[k]}</b>` })),
          { head: '', cell: (r) => {
            if (ent) return res.premOk(r) ? (r.vals[gamma.length] ? '<span class="ok">Γ wahr, G wahr</span>' : '<b class="bad">Gegenbeispiel</b>') : '<span class="muted">Γ nicht erfüllt</span>';
            return r.vals[0] === r.vals[1] ? '<span class="ok">gleich</span>' : '<b class="bad">verschieden</b>';
          } },
        ];
        const hl = (r) => (ent ? (res.premOk(r) ? 'hl' : '') : (r.vals[0] !== r.vals[1] ? 'hl' : ''));
        const Gt = U.T(G), Ft = ent ? U.tex('\\Gamma') : U.T(F);
        let verdict, theory;
        if (ent) {
          const cs = res.counter;
          verdict = res.holds
            ? `<b class="ok">Γ ⊨ G gilt.</b> In jeder Zeile, in der alle Formeln aus Γ wahr sind (markiert), ist auch G wahr.`
            : `<b class="bad">Γ ⊨ G gilt nicht.</b> Gegenbeispiel: ${U.belegTex(vs, cs[0].bits)} macht alle Formeln aus Γ wahr, aber G falsch.` + (cs.length > 1 ? ` (${cs.length} Gegenbeispiele insgesamt.)` : '');
          theory = `Satz aus dem Stoff: ${U.tex('\\Gamma \\models G')} genau dann, wenn ${U.tex('\\bigwedge\\Gamma \\to G')} gültig ist, d. h. wenn ${U.tex('\\bigwedge\\Gamma \\wedge \\neg G')} unerfüllbar ist. Ein Gegenbeispiel ist genau eine Belegung, die ${U.tex('\\bigwedge\\Gamma \\wedge \\neg G')} erfüllt.`;
        } else {
          verdict = res.equal
            ? `<b class="ok">${Ft} ${U.tex('\\equiv')} ${Gt}.</b> Die beiden Spalten stimmen in allen ${res.rows.length} Zeilen überein.`
            : `<b class="bad">Nicht äquivalent.</b> Gegenbeispiel: ${U.belegTex(vs, res.diffs[0].bits)} liefert F = ${res.diffs[0].vals[0]}, aber G = ${res.diffs[0].vals[1]}.` + (res.diffs.length > 1 ? ` (${res.diffs.length} Zeilen verschieden.)` : '');
          const fToG = res.rows.every((r) => !r.vals[0] || r.vals[1]), gToF = res.rows.every((r) => !r.vals[1] || r.vals[0]);
          theory = `${U.tex('F \\equiv G')} genau dann, wenn ${U.tex('F \\leftrightarrow G')} gültig ist. Einzeln: ${U.tex('F \\models G')} ${fToG ? '<span class="ok">gilt</span>' : '<span class="bad">gilt nicht</span>'}, ${U.tex('G \\models F')} ${gToF ? '<span class="ok">gilt</span>' : '<span class="bad">gilt nicht</span>'}.`;
        }
        out.replaceChildren(h('div', { class: 'out' }, U.grid(cols, res.rows, hl)), h('div', { class: 'out' }, U.p(verdict), U.p(theory, 'note')));
        ctx = (ent ? `Folgerung Γ ⊨ G mit Γ = {${gamma.map((g) => Lg.toText(g)).join(', ')}}, G = ${Lg.toText(G)}` : `Äquivalenz F ≡ G mit F = ${Lg.toText(F)}, G = ${Lg.toText(G)}`) +
          `\nTafel (Variablen ${vs.join(', ')}):\n` + res.rows.map((r) => `${U.belegung(vs, r.bits)} → ${r.vals.join(' | ')}`).join('\n') +
          '\nErgebnis: ' + (ent ? (res.holds ? 'gilt' : 'gilt nicht, Gegenbeispiel ' + U.belegung(vs, res.counter[0].bits)) : (res.equal ? 'äquivalent' : 'nicht äquivalent, Gegenbeispiel ' + U.belegung(vs, res.diffs[0].bits)));
      }
      [fIn, gIn].forEach((x) => x.addEventListener('input', render));
      mode.addEventListener('change', render);
      root.append(
        h('div', { class: 'row' }, U.field('Prüfen', mode), fLab, U.field('G', gIn, true)),
        h('div', { class: 'row' }, EX.map(([l, m, f, g]) => U.btn(l, () => { mode.value = m; fIn.value = f; gIn.value = g; render(); }, 'ghost'))),
        out, h('div', { class: 'row' }, U.askBtn(() => ctx, 'Erklär mir dieses Ergebnis: Warum gilt es bzw. warum nicht, und was zeigt das Gegenbeispiel?')));
      render();
    },
  });

  // ---------------------------------------------------------------------
  // 2 · NAND-Übersetzer
  // ---------------------------------------------------------------------
  BB.tool('gds-nand', {
    title: 'NAND-Übersetzer',
    blurb: 'Übersetzt eine Formel nur in NAND (↑) nach den Regeln aus dem Stoff und prüft das Ergebnis per Wahrheitstafel.',
    sections: ['gds-3'],
    mount(root, api) {
      const U = ui(api), { h } = U;
      const inp = U.textInput('gds-nand-formel', 'p -> q', { style: { width: '100%' } });
      const shorten = h('input', { type: 'checkbox', id: uid('gds-nand-kurz') });
      const out = h('div', { class: 'tool', style: { gap: '12px' } });
      const EX = [['¬p', '!p'], ['p ∧ q', 'p & q'], ['p ∨ q', 'p | q'], ['p → q', 'p -> q'], ['p ⊕ q', 'p ^ q'], ['p ↔ q', 'p <-> q'], ['(p ∧ q) ∨ ¬r', '(p & q) | !r']];
      let ctx = '';
      function render() {
        let f;
        try { f = Lg.parse(inp.value); } catch (e) { out.replaceChildren(U.bad(e.message)); ctx = ''; return; }
        if (Lg.vars(f).length > 6) { out.replaceChildren(U.bad('Höchstens 6 Variablen.')); return; }
        const basic = Lg.toBasic(f), nand = Lg.toNand(f, shorten.checked);
        const cnt = Lg.countOps(nand, 'nand');
        const eq = Lg.equivalent(f, nand), vs = eq.vars;
        const big = Lg.size(nand) > 400;
        const nandShow = big ? `<span class="muted">Formel mit ${cnt.tree} NAND-Operationen (zu groß zum Anzeigen)</span>` : U.T(nand, false, true);
        const needsRewrite = JSON.stringify(basic) !== JSON.stringify(f);
        out.replaceChildren(
          U.steps([
            needsRewrite ? `Zuerst →, ↔, ⊕, ↓ und ↑-freie Umschreibung in ¬, ∧, ∨ (${U.tex('p \\to q \\equiv \\neg p \\vee q')}, ${U.tex('p \\leftrightarrow q \\equiv (p \\wedge q) \\vee (\\neg p \\wedge \\neg q)')}, ${U.tex('p \\oplus q \\equiv (p \\wedge \\neg q) \\vee (\\neg p \\wedge q)')}): ${U.T(basic)}`
              : `Die Formel besteht schon aus ¬, ∧, ∨${/nand/.test(JSON.stringify(f)) ? ' und ↑' : ''}: ${U.T(f)}`,
            `Dann von innen nach außen ersetzen: ${U.tex('\\neg A \\equiv A \\uparrow A')}, ${U.tex('A \\wedge B \\equiv (A \\uparrow B) \\uparrow (A \\uparrow B)')}, ${U.tex('A \\vee B \\equiv (A \\uparrow A) \\uparrow (B \\uparrow B)')}.` +
              (shorten.checked ? ` Dabei wird ${U.tex('\\neg\\neg X = X')} gekürzt, d. h. ${U.tex('(X \\uparrow X) \\uparrow (X \\uparrow X)')} wird zu ${U.tex('X')}.` : ''),
            `Ergebnis: ${cnt.tree} NAND-Operationen in der Formel; als Schaltung mit gemeinsam genutzten Teilausdrücken ${cnt.shared} NAND-Gatter.`,
          ]),
          h('div', { class: 'out', html: nandShow }),
          h('div', { class: 'out' }, U.grid([
            ...vs.map((v, i) => ({ head: U.tex(Lg.varTex(v)), cell: (r) => r.bits[i] })),
            { head: 'F', cell: (r) => `<b>${r.vals[0]}</b>` }, { head: 'NAND-Formel', cell: (r) => `<b>${r.vals[1]}</b>` },
            { head: '', cell: (r) => (r.vals[0] === r.vals[1] ? '<span class="ok">✓</span>' : '<span class="bad">✗</span>') },
          ], eq.rows), U.p(eq.equal ? '<b class="ok">Geprüft:</b> Beide Spalten sind in jeder Zeile gleich, die NAND-Formel ist äquivalent.' : '<b class="bad">Fehler: nicht äquivalent.</b>')),
        );
        ctx = `NAND-Übersetzung von F = ${Lg.toText(f)}\nBasisform: ${Lg.toText(basic)}\nNAND-Formel: ${big ? '(zu groß)' : Lg.toText(nand)}\n${cnt.tree} NAND-Operationen, ${cnt.shared} Gatter mit Teilen; äquivalent: ${eq.equal}`;
      }
      inp.addEventListener('input', render);
      shorten.addEventListener('change', render);
      root.append(
        h('div', { class: 'row' }, U.field('Formel F', inp, true),
          h('label', { class: 'field', style: { flexDirection: 'row', alignItems: 'center', gap: '6px' } }, shorten, '¬¬X = X kürzen')),
        h('div', { class: 'row' }, EX.map(([l, s]) => U.btn(l, () => { inp.value = s; render(); }, 'ghost'))),
        out, h('div', { class: 'row' }, U.askBtn(() => ctx, 'Erklär mir diese NAND-Konstruktion Schritt für Schritt.')));
      render();
    },
  });

  // ---------------------------------------------------------------------
  // 3 · Resolution
  // ---------------------------------------------------------------------
  BB.tool('gds-resolution', {
    title: 'Resolution',
    blurb: 'Klauselmenge saturieren, bis □ entsteht (unerfüllbar) oder nichts Neues mehr kommt (erfüllbar, mit Modell).',
    sections: ['gds-3'],
    mount(root, api) {
      const U = ui(api), { h } = U;
      const mode = U.select('gds-res-modus', [['cl', 'Klauselmenge'], ['fm', 'Formeln Γ und Ziel F']], 'cl');
      const clIn = h('textarea', { id: uid('gds-res-klauseln'), rows: 2, spellcheck: 'false' });
      clIn.value = '{p, q}, {!p, r}, {!q, r}, {!r}';
      const gIn = h('textarea', { id: uid('gds-res-gamma'), rows: 3, spellcheck: 'false' });
      gIn.value = 'p | q\np -> r\nq -> r';
      const zIn = U.textInput('gds-res-ziel', 'r', { style: { width: '100%' } });
      const clBox = h('div', null, U.field('Klauseln (Literale wie p, !p; jede Klausel in { })', clIn));
      const fmBox = h('div', { class: 'row', hidden: true }, h('label', { class: 'field', style: { flex: '2 1 260px' } }, 'Γ (eine Formel pro Zeile oder durch Komma)', gIn), U.field('Ziel F (leer lassen: nur Γ prüfen)', zIn, true));
      const out = h('div', { class: 'tool', style: { gap: '12px' } });
      let ctx = '';
      const C = (c) => U.tex(Lg.clauseTex(c));
      function run() {
        const fm = mode.value === 'fm';
        clBox.hidden = fm; fmBox.hidden = !fm;
        let input, pre = [];
        try {
          if (!fm) input = Lg.parseClauses(clIn.value);
          else {
            const gamma = Lg.splitList(gIn.value).map(Lg.parse);
            const goal = zIn.value.trim() ? Lg.parse(zIn.value) : null;
            if (!gamma.length && !goal) throw new Error('Gib mindestens eine Formel ein.');
            const all = [...gamma.map((g) => ({ f: g, label: Lg.toTex(g) })), ...(goal ? [{ f: Lg.NOT(goal), label: '\\neg(' + Lg.toTex(goal) + ')', goal: true }] : [])];
            input = [];
            pre.push(goal ? `Ziel: ${U.tex('\\Gamma \\models ' + Lg.toTex(goal))} zeigen. Nach dem Satz im Stoff genügt es, ${U.tex('\\Gamma \\cup \\{\\neg ' + (goal.t === 'var' || goal.t === 'const' ? Lg.toTex(goal) : '(' + Lg.toTex(goal) + ')') + '\\}')} als unerfüllbar nachzuweisen.` : 'Prüfe, ob Γ erfüllbar ist.');
            for (const x of all) {
              const cls = Lg.cnfClauses(x.f);
              input.push(...cls);
              pre.push(`${U.tex(x.label)} → KNF ${U.T(cls.length ? Lg.andAll(cls.map(Lg.clauseAst)) : Lg.C(1))} → Klauseln ${cls.length ? cls.map(C).join(', ') : '<span class="muted">keine (gültig)</span>'}`);
            }
            const seen = new Set(); input = input.filter((c) => { const k = Lg.clauseKey(c); if (seen.has(k)) return false; seen.add(k); return true; });
            if (!input.length) throw new Error('Keine Klauseln übrig: Alle Formeln sind gültig, die Menge ist erfüllbar.');
          }
        } catch (e) { out.replaceChildren(U.bad(e.message)); ctx = ''; return; }
        const res = Lg.resolution(input);
        const name = (id) => `(${id})`;
        const byId = new Map(res.clauses.map((c) => [c.id, c]));
        const LIM = 150;
        const rowsShown = res.clauses.slice(0, LIM);
        const table = U.grid([
          { head: 'Nr.', cell: (c) => name(c.id) },
          { head: 'Klausel', cell: (c) => C(c.lits) + (c.taut ? ' <span class="muted">(tautologisch)</span>' : '') },
          { head: 'Herkunft', cell: (c) => (c.from ? `Resolvente aus ${name(c.from[0])} und ${name(c.from[1])} nach ${U.tex(Lg.varTex(c.on))}` : '<span class="muted">gegeben</span>') },
        ], rowsShown, (c) => (res.proof && res.proof.includes(c) ? 'hl' : null));
        const parts = [];
        if (pre.length) parts.push(U.steps(pre));
        parts.push(h('details', { open: res.clauses.length <= 30 ? true : null }, h('summary', { style: { cursor: 'pointer' } }, `Saturierung: ${res.inputCount} gegebene Klauseln, ${res.clauses.length - res.inputCount} neue Resolventen` + (res.discarded ? `, ${res.discarded} tautologische Resolventen verworfen` : '')),
          h('div', { class: 'out', style: { marginTop: '8px' } }, table, res.clauses.length > LIM ? U.p(`… ${res.clauses.length - LIM} weitere Klauseln ausgeblendet.`, 'note') : null)));
        let verdict;
        if (res.emptyId != null) {
          const st = res.proof.filter((c) => c.from).map((c) => `${C(byId.get(c.from[0]).lits)} ${name(c.from[0])} und ${C(byId.get(c.from[1]).lits)} ${name(c.from[1])} ergeben ${C(c.lits)} ${name(c.id)} <span class="muted">(nach ${U.tex(Lg.varTex(c.on))})</span>`);
          verdict = h('div', { class: 'out' },
            U.p(`<b class="ok">□ abgeleitet: Die Klauselmenge ist unerfüllbar.</b>` + (fm && zIn.value.trim() ? ` Also gilt ${U.tex('\\Gamma \\models ' + Lg.toTex(Lg.parse(zIn.value)))}.` : '')),
            st.length ? U.p(`Widerlegung (nur die benutzten ${st.length} Schritte, in der Tabelle markiert):`, 'muted') : U.p('Die leere Klausel war schon gegeben.', 'muted'),
            st.length ? U.steps(st) : null);
        } else if (res.truncated) {
          verdict = h('div', { class: 'out' }, U.p(`<b class="warn">Abgebrochen</b> nach ${res.clauses.length} Klauseln, ohne □ zu finden. Die Menge ist zu groß für dieses Werkzeug.`));
        } else {
          const m = res.model;
          verdict = h('div', { class: 'out' },
            U.p(`<b class="warn">Saturiert ohne □:</b> Jede mögliche Resolvente ist schon vorhanden oder tautologisch. Weil Resolution widerlegungsvollständig ist, ist die Menge <b>erfüllbar</b>.` +
              (fm && zIn.value.trim() ? ` Also gilt ${U.tex('\\Gamma \\models ' + Lg.toTex(Lg.parse(zIn.value)))} <b>nicht</b>.` : '')),
            m ? U.p(`Modell: ${U.tex(res.vars.map((v) => `${Lg.varTex(v)} = ${m[v]}`).join(',\\ '))}` + (fm && zIn.value.trim() ? ' – macht Γ wahr und F falsch (Gegenbeispiel).' : ' – erfüllt jede Ausgangsklausel.')) : null);
        }
        parts.push(verdict);
        out.replaceChildren(...parts);
        ctx = `Resolution. Ausgangsklauseln: ${input.map((c, i) => `(${i + 1}) ${Lg.clauseText(c)}`).join(', ')}\n` +
          (res.proof ? 'Widerlegung: ' + res.proof.filter((c) => c.from).map((c) => `(${c.id}) ${Lg.clauseText(c.lits)} aus (${c.from[0]}),(${c.from[1]}) nach ${c.on}`).join('; ') + '\nErgebnis: unerfüllbar'
            : `Saturiert mit ${res.clauses.length} Klauseln ohne □. Ergebnis: erfüllbar` + (res.model ? ', Modell ' + res.vars.map((v) => `${v}=${res.model[v]}`).join(', ') : ''));
      }
      mode.addEventListener('change', run);
      const EX = [
        ['Stoffbeispiel (Klauseln)', () => { mode.value = 'cl'; clIn.value = '{p, q}, {!p, r}, {!q, r}, {!r}'; }],
        ['Stoffbeispiel (Formeln)', () => { mode.value = 'fm'; gIn.value = 'p | q\np -> r\nq -> r'; zIn.value = 'r'; }],
        ['erfüllbar', () => { mode.value = 'cl'; clIn.value = '{p, q}, {!p, r}, {!q, !r}'; }],
        ['Modus Tollens', () => { mode.value = 'fm'; gIn.value = 'p -> q\n!q'; zIn.value = '!p'; }],
        ['Fehlschluss', () => { mode.value = 'fm'; gIn.value = 'p -> q\nq'; zIn.value = 'p'; }],
      ];
      root.append(
        h('div', { class: 'row' }, U.field('Eingabe', mode), U.btn('Resolution starten', run)),
        clBox, fmBox,
        h('div', { class: 'row' }, EX.map(([l, f]) => U.btn(l, () => { f(); run(); }, 'ghost'))),
        out, h('div', { class: 'row' }, U.askBtn(() => ctx, 'Erklär mir diese Resolution: Welche Schritte waren entscheidend und warum?')));
      run();
    },
  });

  // ---------------------------------------------------------------------
  // 4 · ROBDD
  // ---------------------------------------------------------------------
  function bddSvg(res) {
    const order = res.order, n = order.length, X = 64, Y = 70, LEFT = 56, TOP = 30, R = 16;
    const levels = order.map(() => []);
    for (const nd of res.nodes) levels[nd.level].push(nd);
    const pos = new Map();
    const parents = new Map();
    for (const nd of res.nodes) for (const c of [nd.low, nd.high]) { if (!parents.has(c)) parents.set(c, []); parents.get(c).push(nd); }
    const maxW = Math.max(2, ...levels.map((l) => l.length));
    const innerW = maxW * X;
    const W = LEFT + innerW + 16, Ht = TOP + (n + 1) * Y + 10;
    const place = (list, y) => {
      list.forEach((nd, k) => { pos.set(nd.id === undefined ? nd : nd.id, { x: LEFT + (innerW - list.length * X) / 2 + X * (k + 0.5), y }); });
    };
    levels.forEach((list, lv) => {
      if (lv > 0) {
        const bary = (nd) => { const ps = parents.get(nd.id) || []; return ps.length ? ps.reduce((s, q) => s + pos.get(q.id).x, 0) / ps.length : 0; };
        list.sort((a, b) => bary(a) - bary(b));
      }
      place(list, TOP + lv * Y + R);
    });
    const yT = TOP + n * Y + R;
    const terms = res.terminals;
    terms.forEach((t, k) => pos.set(t, { x: LEFT + (innerW - terms.length * X) / 2 + X * (k + 0.5), y: yT }));
    let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${Ht}" viewBox="0 0 ${W} ${Ht}" role="img" aria-label="ROBDD">`;
    order.forEach((v, lv) => {
      const y = TOP + lv * Y + R;
      s += `<line x1="${LEFT - 6}" y1="${y}" x2="${W - 8}" y2="${y}" stroke="var(--line)" stroke-width="1" stroke-dasharray="1 5" fill="none"/>`;
      s += `<text x="8" y="${y + 4}" fill="var(--muted)" font-size="13" ${MONO}>${svgName(v)}</text>`;
    });
    for (const nd of res.nodes) {
      const a = pos.get(nd.id);
      for (const [c, dashed] of [[nd.low, true], [nd.high, false]]) {
        const b = pos.get(c);
        const y2 = c < 2 ? b.y - 14 : b.y - R;
        s += `<line x1="${a.x}" y1="${a.y + R}" x2="${b.x}" y2="${y2}" stroke="var(--ink)" stroke-width="1.6" fill="none"${dashed ? ' stroke-dasharray="5 4"' : ''}/>`;
      }
    }
    for (const nd of res.nodes) {
      const a = pos.get(nd.id);
      s += `<circle cx="${a.x}" cy="${a.y}" r="${R}" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>`;
      s += `<text x="${a.x}" y="${a.y + 4.5}" text-anchor="middle" fill="var(--ink)" font-size="13" ${MONO}>${svgName(nd.v)}</text>`;
      s += `<text x="${a.x + R + 2}" y="${a.y - R + 4}" fill="var(--muted)" font-size="10" ${MONO}>${nd.name}</text>`;
    }
    for (const t of terms) {
      const a = pos.get(t);
      s += `<rect x="${a.x - 14}" y="${a.y - 14}" width="28" height="28" fill="var(--surface-2)" stroke="var(--ink)" stroke-width="1.6"/>`;
      s += `<text x="${a.x}" y="${a.y + 5}" text-anchor="middle" fill="var(--ink)" font-size="14" font-weight="600" ${MONO}>${t}</text>`;
    }
    return s + '</svg>';
  }

  BB.tool('gds-robdd', {
    title: 'ROBDD-Bauer',
    blurb: 'Formel + Variablenordnung → reduziertes geordnetes BDD mit Knotentabelle; Suche nach der besten Ordnung.',
    sections: ['gds-4'],
    mount(root, api) {
      const U = ui(api), { h } = U;
      const inp = U.textInput('gds-bdd-formel', '(x & y) | z', { style: { width: '100%' } });
      let order = ['x', 'y', 'z'];
      const orderBox = h('div', { class: 'row', style: { gap: '6px', alignItems: 'center' } });
      const out = h('div', { class: 'tool', style: { gap: '12px' } });
      const bestOut = h('div');
      let ctx = '', cur = null;
      function syncOrder(f) {
        const vs = Lg.vars(f);
        const keep = order.filter((v) => vs.includes(v));
        const add = vs.filter((v) => !keep.includes(v));
        order = [...keep, ...add];
      }
      function drawOrder() {
        const move = (i, d) => { const j = i + d; if (j < 0 || j >= order.length) return; [order[i], order[j]] = [order[j], order[i]]; render(); };
        const items = [];
        order.forEach((v, i) => {
          if (i) items.push(h('span', { class: 'muted' }, '<'));
          items.push(h('span', { class: 'pill', style: { display: 'inline-flex', alignItems: 'center', gap: '2px', padding: '0 2px', fontSize: '13px' } },
            h('button', { type: 'button', class: 'btn ghost', style: { padding: '0 6px', border: '0' }, title: 'nach vorne', 'aria-label': `${v} nach vorne`, disabled: i === 0 ? true : null, onclick: () => move(i, -1) }, '‹'),
            h('span', { html: U.tex(Lg.varTex(v)) }),
            h('button', { type: 'button', class: 'btn ghost', style: { padding: '0 6px', border: '0' }, title: 'nach hinten', 'aria-label': `${v} nach hinten`, disabled: i === order.length - 1 ? true : null, onclick: () => move(i, 1) }, '›')));
        });
        orderBox.replaceChildren(h('span', { class: 'note' }, 'Ordnung:'), ...(items.length ? items : [h('span', { class: 'muted' }, 'keine Variablen')]));
      }
      function render() {
        bestOut.replaceChildren();
        let f;
        try { f = Lg.parse(inp.value); } catch (e) { out.replaceChildren(U.bad(e.message)); cur = null; ctx = ''; return; }
        syncOrder(f);
        drawOrder();
        let res;
        try { res = Lg.robdd(f, order, { formulas: true }); } catch (e) { out.replaceChildren(U.bad(e.message)); cur = null; return; }
        cur = { f, res };
        const nm = (id) => (id < 2 ? `Terminal ${id}` : res.byId.get(id).name);
        const nmTex = (id) => (id < 2 ? `Terminal ${id}` : U.tex(res.byId.get(id).name.replace(/^n(\d+)$/, 'n_{$1}')));
        const summary = res.root < 2
          ? `Das ROBDD ist nur der Terminal ${res.root}: f ist ${res.root ? '<b class="ok">eine Tautologie</b>' : '<b class="bad">unerfüllbar</b>'} (Kanonizität).`
          : `<b>${res.size} innere Knoten</b> (+ ${res.terminals.length} Terminale) für die Ordnung ${U.tex(order.map(Lg.varTex).join(' < '))}. Der vollständige Entscheidungsbaum hätte ${res.fullTree} innere Knoten.`;
        const table = res.nodes.length ? U.grid([
          { head: 'Knoten', cell: (nd) => nmTex(nd.id) + (nd.id === res.root ? ' (Wurzel)' : '') },
          { head: 'Variable', cell: (nd) => U.tex(Lg.varTex(nd.v)) },
          { head: 'low (0-Kante)', cell: (nd) => nmTex(nd.low) },
          { head: 'high (1-Kante)', cell: (nd) => nmTex(nd.high) },
          { head: 'Teilfunktion', cell: (nd) => (nd.f ? U.T(nd.f) : '') },
        ], res.nodes) : null;
        const rootNd = res.root >= 2 ? res.byId.get(res.root) : null;
        const st = [];
        if (rootNd && rootNd.f) {
          const lo = rootNd.low < 2 ? Lg.C(rootNd.low) : res.byId.get(rootNd.low).f, hi = rootNd.high < 2 ? Lg.C(rootNd.high) : res.byId.get(rootNd.high).f;
          const vt = Lg.varTex(rootNd.v);
          st.push(`Shannon-Zerlegung an der ersten Variable ${U.tex(vt)}: ${U.tex(`f\\restriction_{${vt}=0} = ${Lg.toTex(lo)}`)} und ${U.tex(`f\\restriction_{${vt}=1} = ${Lg.toTex(hi)}`)}. Rekursiv weiter für jede Variable der Ordnung.`);
        }
        st.push(`Eliminationsregel: ${res.elim}-mal hatte ein Knoten low = high und wurde übersprungen.`);
        st.push(`Verschmelzungsregel: ${res.merged}-mal gab es den Knoten (Variable, low, high) schon in der Unique-Table und er wurde geteilt.`);
        out.replaceChildren(
          h('div', { class: 'out' }, U.p(summary)),
          h('div', { class: 'svgwrap', html: bddSvg(res) }),
          h('p', { class: 'note', style: { margin: 0 } }, 'Gestrichelt: 0-Kante (low) · durchgezogen: 1-Kante (high) · Quadrate: Terminale.'),
          table ? h('div', { class: 'out' }, table) : null,
          U.steps(st));
        ctx = `ROBDD für f = ${Lg.toText(f)} mit Ordnung ${order.join(' < ')}: ${res.size} innere Knoten.\nKnotentabelle:\n` +
          res.nodes.map((nd) => `${nd.name}: Variable ${nd.v}, low ${nm(nd.low)}, high ${nm(nd.high)}${nd.f ? ', Teilfunktion ' + Lg.toText(nd.f) : ''}`).join('\n');
      }
      function best() {
        if (!cur) return;
        let r;
        try { r = Lg.bestOrders(cur.f, order); } catch (e) { bestOut.replaceChildren(U.bad(e.message)); return; }
        const fmtO = (o) => U.tex(o.map(Lg.varTex).join(' < '));
        const shown = r.best.slice(0, 6);
        bestOut.replaceChildren(h('div', { class: 'out' },
          U.p(`Alle ${r.all.length} Ordnungen durchprobiert: kleinstes ROBDD <b>${r.min}</b> innere Knoten (${r.best.length} Ordnung${r.best.length > 1 ? 'en' : ''}), größtes <b>${r.max}</b> (z. B. ${fmtO(r.worst[0].order)}). Aktuelle Ordnung: ${cur.res.size}.`),
          U.grid([{ head: 'beste Ordnung', cell: (x) => fmtO(x.order) }, { head: 'Knoten', cell: (x) => x.size },
            { head: '', cell: () => '' }], shown),
          h('div', { class: 'row', style: { marginTop: '8px' } }, U.btn('Beste Ordnung übernehmen', () => { order = r.best[0].order.slice(); render(); }, 'secondary'))));
        ctx += `\nBeste Ordnung: ${r.best[0].order.join(' < ')} mit ${r.min} Knoten; schlechteste ${r.worst[0].order.join(' < ')} mit ${r.max}.`;
      }
      inp.addEventListener('input', render);
      const set = (f, o) => { inp.value = f; order = o; render(); };
      const EX = [
        ['(x ∧ y) ∨ z', () => set('(x & y) | z', ['x', 'y', 'z'])],
        ['x₁y₁ ∨ x₂y₂ ∨ x₃y₃ verzahnt', () => set('x1 y1 | x2 y2 | x3 y3', ['x1', 'y1', 'x2', 'y2', 'x3', 'y3'])],
        ['… getrennt', () => set('x1 y1 | x2 y2 | x3 y3', ['x1', 'x2', 'x3', 'y1', 'y2', 'y3'])],
        ['XOR-Kette', () => set('a ^ b ^ c ^ d', ['a', 'b', 'c', 'd'])],
      ];
      root.append(
        h('div', { class: 'row' }, U.field('Formel f', inp, true)),
        orderBox,
        h('div', { class: 'row' }, EX.map(([l, fn]) => U.btn(l, fn, 'ghost')), U.btn('Beste Ordnung suchen', best, 'secondary')),
        bestOut, out,
        h('div', { class: 'row' }, U.askBtn(() => ctx, 'Erklär mir dieses ROBDD: wie es aus der Shannon-Zerlegung entsteht und welche Reduktionsregeln gegriffen haben.')));
      render();
    },
  });

  // ---------------------------------------------------------------------
  // 5 · KV-Diagramm & Minimierung
  // ---------------------------------------------------------------------
  function parseIndexList(text, n) {
    const s = String(text).trim();
    if (!s) return [];
    if (!/^[\sΣ∑mMdD(),;.\-–\d]*$/.test(s)) throw new Error(`Unerwartetes Zeichen in „${s}“. Beispiel: 1, 3, 5, 6, 7`);
    const out = [], re = /(\d+)\s*(?:-|–|\.\.)\s*(\d+)|(\d+)/g, M = 1 << n;
    let m;
    while ((m = re.exec(s))) {
      const [a, b] = m[3] != null ? [+m[3], +m[3]] : [+m[1], +m[2]];
      for (let x = Math.min(a, b); x <= Math.max(a, b); x++) {
        if (x >= M) throw new Error(`Minterm ${x} passt nicht zu ${n} Variablen (erlaubt 0 bis ${M - 1}).`);
        out.push(x);
      }
    }
    return [...new Set(out)].sort((a, b) => a - b);
  }
  function kvSvg(st, sol, showBlocks) {
    const lay = Lg.kvLayout(st.n);
    const CW = 52, CH = 44, X0 = 70, Y0 = 56;
    const R = lay.rowCodes.length, Cn = lay.colCodes.length;
    const W = X0 + Cn * CW + 20, H = Y0 + R * CH + 20;
    const join = (ids) => ids.map((i) => st.names[i]).join(st.names.some((x) => x.length > 1) ? ',' : '');
    let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="KV-Diagramm">`;
    s += `<line x1="${X0 - 44}" y1="${Y0 - 40}" x2="${X0}" y2="${Y0}" stroke="var(--line)" stroke-width="1" fill="none"/>`;
    s += `<text x="${X0 - 40}" y="${Y0 - 4}" fill="var(--muted)" font-size="12" ${MONO}>${svgEsc(join(lay.rowVars))}</text>`;
    s += `<text x="${X0 - 4}" y="${Y0 - 34}" text-anchor="end" fill="var(--muted)" font-size="12" ${MONO}>${svgEsc(join(lay.colVars))}</text>`;
    lay.colCodes.forEach((c, j) => { s += `<text x="${X0 + j * CW + CW / 2}" y="${Y0 - 10}" text-anchor="middle" fill="var(--ink)" font-size="13" ${MONO}>${c}</text>`; });
    lay.rowCodes.forEach((c, i) => { s += `<text x="${X0 - 10}" y="${Y0 + i * CH + CH / 2 + 4}" text-anchor="end" fill="var(--ink)" font-size="13" ${MONO}>${c}</text>`; });
    for (let i = 0; i < R; i++) for (let j = 0; j < Cn; j++) {
      const m = lay.cell(i, j), x = X0 + j * CW, y = Y0 + i * CH;
      const v = st.ones.has(m) ? '1' : st.dcs.has(m) ? '–' : '0';
      s += `<rect data-m="${m}" x="${x}" y="${y}" width="${CW}" height="${CH}" fill="var(--surface)" stroke="var(--line)" stroke-width="1" style="cursor:pointer"/>`;
      s += `<text x="${x + CW / 2}" y="${y + CH / 2 + 6}" text-anchor="middle" font-size="17" font-weight="${v === '1' ? 700 : 400}" fill="${v === '1' ? 'var(--ink)' : v === '–' ? 'var(--warn)' : 'var(--muted)'}" pointer-events="none" ${MONO}>${v}</text>`;
      s += `<text x="${x + 4}" y="${y + 11}" font-size="9" fill="var(--muted)" pointer-events="none" ${MONO}>${m}</text>`;
    }
    if (showBlocks && sol) {
      const runs = (posArr, len) => {
        if (posArr.length === len) return [[0, len - 1, false, false]];
        const sorted = posArr.slice().sort((a, b) => a - b), segs = [];
        for (const p of sorted) { const last = segs[segs.length - 1]; if (last && p === last[1] + 1) last[1] = p; else segs.push([p, p]); }
        const wrap = segs.length > 1 && segs[0][0] === 0 && segs[segs.length - 1][1] === len - 1;
        return segs.map((sg) => [sg[0], sg[1], wrap && sg[0] === 0, wrap && sg[1] === len - 1]);
      };
      const OP = [0.14, 0.24, 0.34, 0.1, 0.2, 0.3, 0.4, 0.16];
      sol.forEach((pi, k) => {
        const match = (code, idxs) => idxs.every((vi, t) => pi.pat[vi] === '-' || pi.pat[vi] === code[t]);
        const rs = lay.rowCodes.map((c, i) => (match(c, lay.rowVars) ? i : -1)).filter((i) => i >= 0);
        const cs = lay.colCodes.map((c, j) => (match(c, lay.colVars) ? j : -1)).filter((j) => j >= 0);
        const inset = 3 + (k % 5) * 3;
        for (const [r0, r1, openTop, openBot] of runs(rs, R)) for (const [c0, c1, openL, openR] of runs(cs, Cn)) {
          let x = X0 + c0 * CW + inset, y = Y0 + r0 * CH + inset, w = (c1 - c0 + 1) * CW - 2 * inset, hh = (r1 - r0 + 1) * CH - 2 * inset;
          if (openL) { x -= inset + 8; w += inset + 8; } if (openR) w += inset + 8;
          if (openTop) { y -= inset + 8; hh += inset + 8; } if (openBot) hh += inset + 8;
          s += `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="9" fill="var(--accent)" fill-opacity="${OP[k % OP.length]}" stroke="var(--accent)" stroke-width="2.2"${k % 2 ? ' stroke-dasharray="6 3"' : ''} pointer-events="none"/>`;
        }
        const r0 = rs[0], c0 = cs[0];
        s += `<text x="${X0 + c0 * CW + CW - 8}" y="${Y0 + r0 * CH + CH - 6}" text-anchor="end" font-size="10" font-weight="700" fill="var(--accent)" pointer-events="none" ${MONO}>${k + 1}</text>`;
      });
    }
    return s + '</svg>';
  }

  BB.tool('gds-kv', {
    title: 'KV-Diagramm & Minimierung',
    blurb: 'Minterme, Formel oder Klick → KV-Diagramm (Gray-Code), Primimplikanten nach Quine-McCluskey, minimale DNF mit markierten Blöcken.',
    sections: ['gds-5'],
    mount(root, api) {
      const U = ui(api), { h } = U;
      const st = { n: 3, names: ['a', 'b', 'c'], ones: new Set([1, 3, 5, 6, 7]), dcs: new Set() };
      const nSel = U.select('gds-kv-n', [['2', '2'], ['3', '3'], ['4', '4']], '3');
      const namesIn = U.textInput('gds-kv-namen', 'a, b, c', { size: 10 });
      const onesIn = U.textInput('gds-kv-minterme', '1, 3, 5, 6, 7', { style: { width: '100%' } });
      const dcIn = U.textInput('gds-kv-dc', '', { style: { width: '100%' }, placeholder: 'z. B. 2' });
      const fIn = U.textInput('gds-kv-formel', '', { style: { width: '100%' }, placeholder: 'z. B. a b | c' });
      const msg = h('div');
      const kvBox = h('div', { class: 'svgwrap' });
      const out = h('div', { class: 'tool', style: { gap: '12px' } });
      const solSel = h('select', { id: uid('gds-kv-loesung') });
      let ctx = '', res = null, solIdx = 0, practice = null;
      const writeInputs = () => { onesIn.value = [...st.ones].sort((a, b) => a - b).join(', '); dcIn.value = [...st.dcs].sort((a, b) => a - b).join(', '); };
      kvBox.addEventListener('click', (e) => {
        const t = e.target.closest && e.target.closest('[data-m]');
        if (!t) return;
        const m = +t.getAttribute('data-m');
        if (st.ones.has(m)) { st.ones.delete(m); st.dcs.add(m); } else if (st.dcs.has(m)) st.dcs.delete(m); else st.ones.add(m);
        writeInputs(); compute();
      });
      function readInputs() {
        try {
          const n = +nSel.value;
          const names = namesIn.value.split(/[\s,;]+/).filter(Boolean);
          if (names.length !== n) throw new Error(`Gib genau ${n} Variablennamen an (z. B. ${'abcd'.slice(0, n).split('').join(', ')}).`);
          if (new Set(names).size !== n) throw new Error('Variablennamen müssen verschieden sein.');
          names.forEach((x) => { if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(x)) throw new Error(`„${x}“ ist kein gültiger Variablenname.`); });
          const ones = parseIndexList(onesIn.value, n), dcs = parseIndexList(dcIn.value, n);
          const both = ones.filter((m) => dcs.includes(m));
          if (both.length) throw new Error(`Minterm ${both.join(', ')} steht sowohl bei den Einsen als auch bei den Don't-cares.`);
          Object.assign(st, { n, names, ones: new Set(ones), dcs: new Set(dcs) });
          msg.replaceChildren();
          compute();
        } catch (e) { msg.replaceChildren(U.bad(e.message)); }
      }
      function fromFormula() {
        try {
          const f = Lg.parse(fIn.value);
          const vs = Lg.vars(f);
          if (vs.length < 2 || vs.length > 4) throw new Error(`Die Formel hat ${vs.length} Variable${vs.length === 1 ? '' : 'n'}; das KV-Diagramm braucht 2 bis 4.`);
          nSel.value = String(vs.length); namesIn.value = vs.join(', ');
          Object.assign(st, { n: vs.length, names: vs, ones: new Set(Lg.mintermsOf(f, vs)), dcs: new Set() });
          writeInputs(); msg.replaceChildren(); compute();
        } catch (e) { msg.replaceChildren(U.bad(e.message)); }
      }
      function compute() {
        try { res = Lg.qmc(st.n, [...st.ones], [...st.dcs]); } catch (e) { msg.replaceChildren(U.bad(e.message)); return; }
        solIdx = 0;
        solSel.replaceChildren(...res.solutions.map((_, i) => h('option', { value: String(i) }, `Lösung ${i + 1} von ${res.solutions.length}`)));
        draw();
      }
      function draw() {
        const hide = practice && !practice.done;
        const sol = res.solutions[solIdx] || [];
        kvBox.innerHTML = kvSvg(st, sol, !hide);
        if (hide) { out.replaceChildren(); return; }
        const names = st.names;
        const lay = Lg.kvLayout(st.n);
        const sumTex = `f(${names.map(Lg.varTex).join(',')}) = \\sum m(${[...st.ones].sort((a, b) => a - b).join(', ') || '\\,'})` + (st.dcs.size ? ` + d(${[...st.dcs].sort((a, b) => a - b).join(', ')})` : '');
        const ast = Lg.solutionAst(sol, names);
        const blocks = sol.map((pi, k) => {
          const gone = [...pi.pat].map((ch, i) => (ch === '-' ? names[i] : null)).filter(Boolean);
          const stay = [...pi.pat].map((ch, i) => (ch === '-' ? null : `${Lg.varTex(names[i])} = ${ch}`)).filter(Boolean);
          const sizeB = pi.ms.length;
          return `<b>Block ${k + 1}</b> (${sizeB === 1 ? 'Einzelfeld' : sizeB + 'er-Block'}: m${pi.ms.join(', m')}) → ${U.T(Lg.patTerm(pi.pat, names))}. ` +
            (gone.length ? `Im Block ändern sich ${gone.map((g) => U.tex(Lg.varTex(g))).join(', ')} → fall${gone.length > 1 ? 'en' : 't'} weg. ` : '') +
            (stay.length ? `Konstant: ${U.tex(stay.join(',\\ '))}.` : 'Alles ändert sich: f = 1.') +
            (res.essential.includes(pi) ? ' <span class="pill">wesentlich</span>' : '');
        });
        const primeRows = res.primes;
        const piChart = res.ones.length ? U.grid([
          { head: 'Primimplikant', cell: (pi) => `<span class="mono">${pi.pat}</span> = ${U.T(Lg.patTerm(pi.pat, names))}` },
          ...res.ones.map((m) => ({ head: 'm' + m, cell: (pi) => (pi.cover.includes(m) ? '×' : ''), cls: (pi) => (pi.cover.includes(m) && sol.includes(pi) ? 'hl' : '') })),
          { head: '', cell: (pi) => (res.essential.includes(pi) ? 'wesentlich' : pi.cover.length ? '' : '<span class="muted">nur Don\'t-cares</span>') },
        ], primeRows) : null;
        const qmcCols = res.columns.map((col, k) => {
          const groups = new Map();
          for (const c of col) { const g = [...c.pat].filter((x) => x === '1').length; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(c); }
          return `<b>Spalte ${k + 1}</b> (${k === 0 ? 'Minterme' : 'Blöcke aus ' + (1 << k) + ' Feldern'}): ` + [...groups.keys()].sort((a, b) => a - b).map((g) => `${g} Einsen: ` + groups.get(g).map((c) => `<span class="mono">${c.pat}</span>`).join(' ')).join(' · ');
        });
        out.replaceChildren(
          h('div', { class: 'out' },
            U.p(U.tex(sumTex)),
            U.p(`<b>Minimale DNF:</b> ${U.tex('f = ' + Lg.toTex(ast))}` + (res.ones.length ? ` <span class="muted">(${res.cost[0]} Term${res.cost[0] === 1 ? '' : 'e'}, ${res.cost[1]} Literale)</span>` : '')),
            res.solutions.length > 1 ? h('div', { class: 'row', style: { alignItems: 'center' } }, h('span', { class: 'note' }, 'Gleich gute Alternativen:'), solSel) : null),
          blocks.length ? U.steps(blocks) : U.p(res.ones.length ? '' : 'Keine Einsen: f = 0.', 'muted'),
          h('details', null, h('summary', { style: { cursor: 'pointer' } }, 'Quine-McCluskey Schritt für Schritt'),
            h('div', { class: 'tool', style: { marginTop: '8px', gap: '10px' } },
              U.steps([
                `Minterme${res.dcs.length ? ' und Don\'t-cares' : ''} binär, nach Anzahl der Einsen gruppiert. Zwei Einträge benachbarter Gruppen, die sich in genau einer Stelle unterscheiden, werden verschmolzen (Stelle → –).`,
                ...qmcCols,
                'Was sich nicht weiter verschmelzen lässt, ist ein <b>Primimplikant</b>. Ein Primimplikant ist <b>wesentlich</b>, wenn er als einziger einen Minterm überdeckt.',
                `Dann die günstigste Auswahl, die alle Einsen überdeckt (exakt durchsucht; Kosten = Anzahl Terme, dann Literale). Don't-cares müssen nicht überdeckt werden.`,
              ]),
              piChart ? h('div', { class: 'out' }, piChart) : null)),
          h('p', { class: 'note', style: { margin: 0 } }, `Gray-Code: Zeilen ${lay.rowVars.map((i) => names[i]).join('')} = ${lay.rowCodes.join(', ')}, Spalten ${lay.colVars.map((i) => names[i]).join('')} = ${lay.colCodes.join(', ')}. Benachbarte Felder (auch über den Rand) unterscheiden sich in genau einer Variable. Klick in ein Feld: 0 → 1 → – (Don't-care) → 0.`));
        ctx = `KV-Minimierung: f(${names.join(',')}) = Σm(${[...st.ones].sort((a, b) => a - b).join(',')})${st.dcs.size ? ' + d(' + [...st.dcs].join(',') + ')' : ''}\n` +
          `Primimplikanten: ${res.primes.map((pi) => pi.pat + (res.essential.includes(pi) ? ' (wesentlich)' : '')).join(', ')}\n` +
          `Minimale DNF: f = ${Lg.toText(ast)}\nBlöcke: ${sol.map((pi) => `${Lg.toText(Lg.patTerm(pi.pat, names))} aus m${pi.ms.join(',m')}`).join('; ')}`;
      }
      solSel.addEventListener('change', () => { solIdx = +solSel.value; draw(); });
      nSel.addEventListener('change', () => {
        const n = +nSel.value;
        namesIn.value = 'abcd'.slice(0, n).split('').join(', ');
        st.ones = new Set([...st.ones].filter((m) => m < 1 << n)); st.dcs = new Set([...st.dcs].filter((m) => m < 1 << n));
        writeInputs(); readInputs();
      });
      [namesIn, onesIn, dcIn].forEach((x) => x.addEventListener('input', readInputs));
      fIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') fromFormula(); });

      // Übungsmodus
      const prBox = h('div', { class: 'out', hidden: true });
      function newTask() {
        const n = Math.random() < 0.5 ? 3 : 4, M = 1 << n;
        let ones = [];
        while (ones.length < 2 || ones.length > M - 2) ones = [...Array(M).keys()].filter(() => Math.random() < 0.45);
        const dcs = n === 4 && Math.random() < 0.4 ? [...Array(M).keys()].filter((m) => !ones.includes(m) && Math.random() < 0.15) : [];
        nSel.value = String(n); namesIn.value = 'abcd'.slice(0, n).split('').join(', ');
        Object.assign(st, { n, names: 'abcd'.slice(0, n).split(''), ones: new Set(ones), dcs: new Set(dcs) });
        writeInputs();
        practice = { done: false };
        const ans = U.textInput('gds-kv-antwort', '', { style: { width: '100%' }, placeholder: 'z. B. c | a b' });
        const fb = h('div');
        const check = () => {
          let f;
          try { f = Lg.parse(ans.value); } catch (e) { fb.replaceChildren(U.bad(e.message)); return; }
          const extra = Lg.vars(f).filter((v) => !st.names.includes(v));
          if (extra.length) { fb.replaceChildren(U.bad(`Unbekannte Variable ${extra.join(', ')}. Erlaubt: ${st.names.join(', ')}.`)); return; }
          const got = new Set(Lg.mintermsOf(f, st.names));
          const wrong = [...Array(1 << st.n).keys()].filter((m) => !st.dcs.has(m) && got.has(m) !== st.ones.has(m));
          const terms = Lg.dnfTerms(f);
          const cost = terms ? [terms.length, terms.reduce((s, t) => s + t.length, 0)] : null;
          practice.done = true; draw();
          let txt;
          if (wrong.length) txt = `<b class="bad">Nicht richtig:</b> Deine Formel weicht bei m${wrong.join(', m')} von f ab.`;
          else if (!terms) txt = '<b class="warn">Die Funktion stimmt, aber das ist keine DNF</b> (Disjunktion von Konjunktionen von Literalen).';
          else if (cost[0] > res.cost[0] || (cost[0] === res.cost[0] && cost[1] > res.cost[1])) txt = `<b class="warn">Die Funktion stimmt, ist aber nicht minimal:</b> ${cost[0]} Terme / ${cost[1]} Literale statt ${res.cost[0]} / ${res.cost[1]}.`;
          else txt = `<b class="ok">Richtig und minimal</b> (${cost[0]} Terme, ${cost[1]} Literale).`;
          fb.replaceChildren(U.p(txt), U.p('Lösung siehe unten, die Blöcke sind jetzt im KV-Diagramm markiert.', 'note'));
        };
        ans.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
        prBox.hidden = false;
        prBox.replaceChildren(U.p('Bestimme eine minimale DNF für die Funktion im KV-Diagramm oben (– = Don\'t-care).'),
          h('div', { class: 'row' }, U.field('Deine minimale DNF', ans, true), U.btn('Prüfen', check), U.btn('Neue Aufgabe', newTask, 'secondary'),
            U.btn('Übung beenden', () => { practice = null; prBox.hidden = true; draw(); }, 'ghost')), fb);
        compute();
      }

      const EX = [
        ['Σm(1,3,5,6,7)', () => { nSel.value = '3'; namesIn.value = 'a, b, c'; onesIn.value = '1, 3, 5, 6, 7'; dcIn.value = ''; }],
        ['4 Variablen', () => { nSel.value = '4'; namesIn.value = 'a, b, c, d'; onesIn.value = '0, 2, 5, 7, 8, 10, 13, 15'; dcIn.value = ''; }],
        ['mit Don\'t-cares', () => { nSel.value = '4'; namesIn.value = 'a, b, c, d'; onesIn.value = '1, 3, 7, 11, 15'; dcIn.value = '0, 2, 5'; }],
        ['mehrere Lösungen', () => { nSel.value = '3'; namesIn.value = 'a, b, c'; onesIn.value = '0, 1, 2, 5, 6, 7'; dcIn.value = ''; }],
      ];
      root.append(
        h('div', { class: 'row' }, U.field('Variablen', nSel), U.field('Namen', namesIn), U.field('Minterme (Einsen)', onesIn, true), U.field("Don't-cares", dcIn, true)),
        h('div', { class: 'row' }, U.field('oder Formel (Enter)', fIn, true), U.btn('Aus Formel', fromFormula, 'secondary')),
        h('div', { class: 'row' }, EX.map(([l, fn]) => U.btn(l, () => { practice = null; prBox.hidden = true; fn(); readInputs(); }, 'ghost'))),
        msg, kvBox, prBox, out,
        h('div', { class: 'row' }, U.askBtn(() => ctx, 'Erklär mir diese KV-Minimierung: Warum sind genau diese Blöcke optimal?'), U.btn('Übung: Neue Aufgabe', newTask, 'secondary')));
      compute();
    },
  });

  // ---------------------------------------------------------------------
  // 6 · Addierer
  // ---------------------------------------------------------------------
  function adderSvg(r) {
    const n = r.n, BW = 64, BH = 50, GAP = 46, X0 = 40, Y0 = 54;
    const W = X0 + n * (BW + GAP) + 10, H = Y0 + BH + 64;
    const bx = (i) => X0 + (n - 1 - i) * (BW + GAP) + GAP / 2;
    const txt = (x, y, s, attrs = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-size="12" fill="var(--ink)" ${MONO} ${attrs}>${s}</text>`;
    const sub = (base, i) => `${base}<tspan font-size="0.75em" dy="0.3em">${i}</tspan>`;
    let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Ripple-Carry-Addierer">`;
    for (const st of r.stages) {
      const x = bx(st.i), y = Y0;
      // Eingänge
      s += `<line x1="${x + 18}" y1="${y - 18}" x2="${x + 18}" y2="${y}" stroke="var(--ink)" stroke-width="1.4" fill="none"/>`;
      s += `<line x1="${x + BW - 18}" y1="${y - 18}" x2="${x + BW - 18}" y2="${y}" stroke="var(--ink)" stroke-width="1.4" fill="none"/>`;
      s += txt(x + 18, y - 34, sub('a', st.i));
      s += txt(x + 18, y - 22, st.a, 'font-weight="700"');
      s += txt(x + BW - 18, y - 34, r.sub ? sub('b̄', st.i) : sub('b', st.i));
      s += txt(x + BW - 18, y - 22, st.bEff, 'font-weight="700"');
      s += `<rect x="${x}" y="${y}" width="${BW}" height="${BH}" rx="4" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>`;
      s += txt(x + BW / 2, y + 22, 'VA', 'font-weight="700"');
      s += txt(x + BW / 2, y + 38, 'Stufe ' + st.i, 'font-size="10" fill="var(--muted)"');
      // Summe
      s += `<line x1="${x + BW / 2}" y1="${y + BH}" x2="${x + BW / 2}" y2="${y + BH + 16}" stroke="var(--ink)" stroke-width="1.4" fill="none"/>`;
      s += txt(x + BW / 2, y + BH + 30, sub('s', st.i) + ' = ' + st.s, 'font-weight="700"');
      // Übertrag rechts hinein
      const cy = y + BH / 2, on = st.cin === 1;
      const xr = x + BW + GAP;
      s += `<line x1="${xr - (st.i === 0 ? GAP / 2 + 4 : 0)}" y1="${cy}" x2="${x + BW}" y2="${cy}" stroke="${on ? 'var(--accent)' : 'var(--muted)'}" stroke-width="${on ? 2.6 : 1.4}" fill="none"/>`;
      s += txt(x + BW + GAP / 2, cy - 7, sub('c', st.i) + '=' + st.cin, `font-size="11" fill="${on ? 'var(--accent)' : 'var(--muted)'}"`);
    }
    const last = r.stages[n - 1], xl = bx(n - 1), cy = Y0 + BH / 2, on = last.cout === 1;
    s += `<line x1="${xl}" y1="${cy}" x2="${xl - GAP / 2 - 4}" y2="${cy}" stroke="${on ? 'var(--accent)' : 'var(--muted)'}" stroke-width="${on ? 2.6 : 1.4}" fill="none"/>`;
    s += txt(xl - GAP / 2 + 6, cy - 7, sub('c', n) + '=' + last.cout, `font-size="11" fill="${on ? 'var(--accent)' : 'var(--muted)'}"`);
    return s + '</svg>';
  }
  BB.tool('gds-addierer', {
    title: 'Addierer-Simulator',
    blurb: 'Halb- und Volladdierer, Ripple-Carry-Addierer für 4–8 Bit mit allen Überträgen; Subtraktion im Zweierkomplement.',
    sections: ['gds-5'],
    mount(root, api) {
      const U = ui(api), { h } = U;
      const nSel = U.select('gds-add-n', [4, 5, 6, 7, 8].map((k) => [String(k), k + ' Bit']), '4');
      const opSel = U.select('gds-add-op', [['add', 'Addition a + b'], ['sub', 'Subtraktion a − b']], 'add');
      const aIn = U.textInput('gds-add-a', '6', { size: 8 }), bIn = U.textInput('gds-add-b', '7', { size: 8 });
      const cinBox = h('input', { type: 'checkbox', id: uid('gds-add-cin') });
      const cinLab = h('label', { class: 'field', style: { flexDirection: 'row', alignItems: 'center', gap: '6px' } }, cinBox, h('span', { html: U.tex('c_0 = 1') }));
      const bitsBox = h('div', { class: 'tool', style: { gap: '6px' } });
      const out = h('div', { class: 'tool', style: { gap: '12px' } });
      let ctx = '', A = 6, B = 7;
      const parseNum = (s, n) => {
        const t = String(s).trim().replace(/\s+/g, '');
        let v;
        if (/^0b[01]+$/i.test(t)) v = parseInt(t.slice(2), 2);
        else if (/^[01]+b$/i.test(t)) v = parseInt(t.slice(0, -1), 2);
        else if (/^-?\d+$/.test(t)) v = parseInt(t, 10);
        else throw new Error(`„${s}“ ist keine Zahl. Dezimal (z. B. -3) oder binär mit 0b (z. B. 0b0110).`);
        if (v < -(1 << (n - 1)) || v > (1 << n) - 1) throw new Error(`${s} passt nicht in ${n} Bit (erlaubt ${-(1 << (n - 1))} bis ${(1 << n) - 1}).`);
        return v & ((1 << n) - 1);
      };
      const bin = (x, n) => x.toString(2).padStart(n, '0');
      function bitRow(label, x, n, onFlip) {
        return h('div', { class: 'row', style: { alignItems: 'center', gap: '8px' } }, h('span', { class: 'mono', style: { width: '18px' } }, label),
          h('div', { class: 'bits' }, [...Array(n).keys()].reverse().map((i) => h('button', { type: 'button', class: 'bit' + ((x >> i) & 1 ? ' on' : '') + (i === 3 && n > 4 ? ' sep' : ''), title: `Bit ${i}`, onclick: () => onFlip(i) }, String((x >> i) & 1)))));
      }
      function render() {
        const n = +nSel.value, sub = opSel.value === 'sub';
        cinLab.hidden = sub;
        try { A = parseNum(aIn.value, n); B = parseNum(bIn.value, n); } catch (e) { out.replaceChildren(U.bad(e.message)); return; }
        const r = Lg.rippleCarry(A, B, n, sub, cinBox.checked);
        bitsBox.replaceChildren(
          bitRow('a', A, n, (i) => { A ^= 1 << i; aIn.value = '0b' + bin(A, n); render(); }),
          bitRow('b', B, n, (i) => { B ^= 1 << i; bIn.value = '0b' + bin(B, n); render(); }),
          h('span', { class: 'note' }, 'Bits anklicken zum Umschalten (links = höchstwertiges Bit).'));
        const sgn = (x) => (x & (1 << (n - 1)) ? x - (1 << n) : x);
        const table = U.grid([
          { head: 'Stufe i', cell: (s) => s.i }, { head: U.tex('a_i'), cell: (s) => s.a },
          { head: sub ? U.tex('\\overline{b_i}') : U.tex('b_i'), cell: (s) => s.bEff },
          { head: U.tex('c_i'), cell: (s) => s.cin, cls: (s) => (s.cin ? 'hl' : '') },
          { head: U.tex('s_i'), cell: (s) => `<b>${s.s}</b>` }, { head: U.tex('c_{i+1}'), cell: (s) => s.cout, cls: (s) => (s.cout ? 'hl' : '') },
        ], r.stages);
        const opT = sub ? '-' : '+';
        const uOk = sub ? r.cout === 1 : r.cout === 0;
        const lines = [
          sub ? `Subtraktion: ${U.tex('a - b = a + \\overline{b} + 1')}. Also b invertieren (${U.tex(bin(B, n) + '\\to' + bin(r.bEff, n))}) und ${U.tex('c_0 = 1')} setzen.` : `Addition mit ${U.tex('c_0 = ' + r.c0)}.`,
          `Jede Stufe ist ein Volladdierer: ${U.tex('s_i = a_i \\oplus b_i \\oplus c_i')}, ${U.tex('c_{i+1} = (a_i \\wedge b_i) \\vee (c_i \\wedge (a_i \\oplus b_i))')}. Der Übertrag läuft von Stufe 0 bis ${n - 1} durch (Laufzeit linear in n).`,
          `Ergebnis: ${U.tex(`${bin(A, n)} ${opT} ${bin(B, n)} = ${bin(r.sum, n)}`)}, Übertrag ${U.tex('c_' + n + ' = ' + r.cout)}.`,
          `<b>Vorzeichenlos:</b> ${A} ${opT} ${B}${!sub && r.c0 ? ' + 1' : ''} = ${r.exactU}; angezeigt ${r.usum}. ` +
            (sub ? (uOk ? '<span class="ok">c<sub>n</sub> = 1: kein Borgen, a ≥ b, Ergebnis stimmt.</span>' : '<span class="bad">c<sub>n</sub> = 0: a < b, vorzeichenlos nicht darstellbar (Borgen).</span>')
              : (uOk ? '<span class="ok">c<sub>n</sub> = 0: kein Überlauf.</span>' : `<span class="bad">c<sub>n</sub> = 1: vorzeichenloser Überlauf, das Ergebnis braucht ${n + 1} Bit.</span>`)),
          `<b>Zweierkomplement:</b> ${sgn(A)} ${opT} ${sgn(B) < 0 ? '(' + sgn(B) + ')' : sgn(B)}${!sub && r.c0 ? ' + 1' : ''} = ${r.exactS}; angezeigt ${r.ssum}. ` +
            (r.overflow ? `<span class="bad">Überlauf: ${U.tex('c_' + n + ' \\oplus c_' + (n - 1) + ' = 1')}, das Vorzeichenbit ist falsch (Bereich ${-(1 << (n - 1))} bis ${(1 << (n - 1)) - 1}).</span>`
              : `<span class="ok">Kein Überlauf: ${U.tex('c_' + n + ' = c_' + (n - 1))}.</span>`),
        ];
        const HA = [[0, 0], [0, 1], [1, 0], [1, 1]];
        const FA = [...Array(8).keys()].map((k) => [k >> 2 & 1, k >> 1 & 1, k & 1]);
        out.replaceChildren(
          h('div', { class: 'svgwrap' , html: adderSvg(r) }),
          h('div', { class: 'out' }, table),
          U.steps(lines),
          h('details', null, h('summary', { style: { cursor: 'pointer' } }, 'Wahrheitstafeln Halb- und Volladdierer'),
            h('div', { class: 'row', style: { alignItems: 'flex-start', marginTop: '8px' } },
              h('div', { class: 'out' }, U.p('Halbaddierer: ' + U.tex('s = a \\oplus b,\\ c = a \\wedge b')),
                U.grid([{ head: 'a', cell: (x) => x[0] }, { head: 'b', cell: (x) => x[1] }, { head: 'c', cell: (x) => x[0] & x[1] }, { head: 's', cell: (x) => x[0] ^ x[1] }], HA)),
              h('div', { class: 'out' }, U.p('Volladdierer (markiert: Zeilen dieser Rechnung)'),
                U.grid([{ head: 'a', cell: (x) => x[0] }, { head: 'b', cell: (x) => x[1] }, { head: U.tex('c_{in}'), cell: (x) => x[2] },
                  { head: U.tex('c_{out}'), cell: (x) => (x[0] & x[1]) | (x[2] & (x[0] ^ x[1])) }, { head: 's', cell: (x) => x[0] ^ x[1] ^ x[2] }], FA,
                (x) => (r.stages.some((s) => s.a === x[0] && s.bEff === x[1] && s.cin === x[2]) ? 'hl' : null))))));
        ctx = `Ripple-Carry-Addierer, ${n} Bit, ${sub ? 'Subtraktion a − b (b invertiert, c0 = 1)' : 'Addition'}: a = ${bin(A, n)}, b = ${bin(B, n)}\n` +
          r.stages.map((s) => `Stufe ${s.i}: a=${s.a}, b${sub ? '̄' : ''}=${s.bEff}, c=${s.cin} → s=${s.s}, c_out=${s.cout}`).join('\n') +
          `\nErgebnis ${bin(r.sum, n)}, c_${n} = ${r.cout}; vorzeichenlos ${r.usum} (exakt ${r.exactU}), Zweierkomplement ${r.ssum} (exakt ${r.exactS}), Überlauf (Zweierkomplement): ${r.overflow ? 'ja' : 'nein'}`;
      }
      [aIn, bIn].forEach((x) => x.addEventListener('input', render));
      [nSel, opSel, cinBox].forEach((x) => x.addEventListener('change', render));
      const EX = [['6 + 7', 'add', '6', '7', 4], ['7 + 1 (Überlauf ±)', 'add', '7', '1', 4], ['5 − 3', 'sub', '5', '3', 4], ['3 − 5', 'sub', '3', '5', 4], ['100 + 100 (8 Bit)', 'add', '100', '100', 8]];
      root.append(
        h('div', { class: 'row' }, U.field('Breite', nSel), U.field('Rechnung', opSel), U.field('a', aIn), U.field('b', bIn), cinLab),
        h('div', { class: 'row' }, EX.map(([l, o, a, b, n]) => U.btn(l, () => { opSel.value = o; aIn.value = a; bIn.value = b; nSel.value = String(n); render(); }, 'ghost'))),
        bitsBox, out,
        h('div', { class: 'row' }, U.askBtn(() => ctx, 'Erklär mir diese Rechnung im Ripple-Carry-Addierer, besonders Überträge und Überlauf.')));
      render();
    },
  });

  // ---------------------------------------------------------------------
  // 7 · Huffman & Entropie
  // ---------------------------------------------------------------------
  function huffSvg(rootNd) {
    let k = 0, maxD = 0;
    const pos = new Map();
    const walk = (nd, d) => {
      maxD = Math.max(maxD, d);
      if (!nd.left) { pos.set(nd, { x: k++, d }); return; }
      walk(nd.left, d + 1); walk(nd.right, d + 1);
      pos.set(nd, { x: (pos.get(nd.left).x + pos.get(nd.right).x) / 2, d });
    };
    walk(rootNd, 0);
    const DX = 60, DY = 62, M = 34;
    const W = M * 2 + Math.max(0, k - 1) * DX, H = 30 + maxD * DY + 50;
    const P = (nd) => { const q = pos.get(nd); return { x: M + q.x * DX, y: 24 + q.d * DY }; };
    let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Huffman-Baum">`;
    const edges = (nd) => {
      if (!nd.left) return;
      const a = P(nd);
      [[nd.left, '0'], [nd.right, '1']].forEach(([c, bit]) => {
        const b = P(c);
        s += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="var(--ink)" stroke-width="1.4" fill="none"/>`;
        s += `<text x="${(a.x + b.x) / 2 + (bit === '0' ? -8 : 8)}" y="${(a.y + b.y) / 2}" text-anchor="middle" font-size="12" font-weight="700" fill="var(--accent)" ${MONO}>${bit}</text>`;
        edges(c);
      });
    };
    edges(rootNd);
    const nodes = (nd) => {
      const a = P(nd), pr = fmt(nd.p, 3);
      if (!nd.left) {
        const sym = nd.sym === ' ' ? '␣' : nd.sym;
        s += `<rect x="${a.x - 18}" y="${a.y - 14}" width="36" height="28" rx="3" fill="var(--surface-2)" stroke="var(--accent)" stroke-width="1.6"/>`;
        s += `<text x="${a.x}" y="${a.y + 5}" text-anchor="middle" font-size="14" font-weight="700" fill="var(--ink)" ${MONO}>${svgEsc(sym)}</text>`;
        s += `<text x="${a.x}" y="${a.y + 28}" text-anchor="middle" font-size="10" fill="var(--muted)" ${MONO}>${pr}</text>`;
      } else {
        s += `<circle cx="${a.x}" cy="${a.y}" r="16" fill="var(--surface)" stroke="var(--ink)" stroke-width="1.4"/>`;
        s += `<text x="${a.x}" y="${a.y + 4}" text-anchor="middle" font-size="10" fill="var(--ink)" ${MONO}>${pr}</text>`;
        nodes(nd.left); nodes(nd.right);
      }
    };
    nodes(rootNd);
    return s + '</svg>';
  }
  BB.tool('gds-huffman', {
    title: 'Huffman-Code & Entropie',
    blurb: 'Wahrscheinlichkeiten oder Text → Huffman-Baum Schritt für Schritt, Codetabelle, mittlere Länge, Entropie, Kraft-Summe.',
    sections: ['gds-2'],
    mount(root, api) {
      const U = ui(api), { h } = U;
      const mode = U.select('gds-huff-modus', [['p', 'Wahrscheinlichkeiten'], ['t', 'Text (Häufigkeiten zählen)']], 'p');
      const pIn = h('textarea', { id: uid('gds-huff-p'), rows: 3, spellcheck: 'false' });
      pIn.value = 'A 0.4, B 0.2, C 0.2, D 0.1, E 0.1';
      const tIn = U.textInput('gds-huff-text', 'ABRAKADABRA', { style: { width: '100%' } });
      const pBox = U.field('Zeichen und Wahrscheinlichkeiten (z. B. A 0.4, B 1/8)', pIn), tBox = h('div', { hidden: true }, U.field('Text', tIn));
      const out = h('div', { class: 'tool', style: { gap: '12px' } });
      let ctx = '';
      function render() {
        const txt = mode.value === 't';
        pBox.hidden = txt; tBox.hidden = !txt;
        let items, note = '', counts = null;
        try {
          if (txt) {
            if (!tIn.value) throw new Error('Gib einen Text ein.');
            items = Lg.textFrequencies(tIn.value); counts = { total: tIn.value.length, map: new Map(items.map((it) => [it.s, it.count])) };
          } else {
            const r = Lg.parseProbs(pIn.value); items = r.items;
            if (r.normalized) note = `Die Werte summieren sich zu ${fmt(r.total)}, nicht zu 1. Sie werden als Häufigkeiten behandelt und durch ${fmt(r.total)} geteilt.`;
          }
          if (items.length > 40) throw new Error('Höchstens 40 verschiedene Zeichen.');
        } catch (e) { out.replaceChildren(U.bad(e.message)); ctx = ''; return; }
        const total = items.reduce((s, it) => s + it.p, 0);
        const norm = items.map((it) => ({ s: it.s, p: it.p / total }));
        const r = Lg.huffman(norm);
        const show = (s) => (s === ' ' ? '␣' : s.replace(/ /g, '␣'));
        const lab = (nd) => `<span class="mono">${api.esc(show(nd.label))}</span> (${fmt(nd.p, 4)})`;
        const stepItems = r.steps.map((st, k) => `Die zwei kleinsten: ${lab(st.a)} und ${lab(st.b)} → <span class="mono">${api.esc(show(st.node.label))}</span> = ${fmt(st.node.p, 4)}.` +
          (st.rest.length > 1 ? ` <span class="muted">Übrig: ${st.rest.map((x) => `${api.esc(show(x.label))} ${fmt(x.p, 4)}`).join(', ')}</span>` : ' Fertig: Wurzel.'));
        const table = U.grid([
          { head: 'Zeichen', cell: (x) => `<span class="mono">${api.esc(show(x.s))}</span>` },
          { head: counts ? 'p (Anzahl / ' + counts.total + ')' : 'p', cell: (x) => (counts ? `${counts.map.get(x.s)}/${counts.total} = ` : '') + fmt(x.p, 4) },
          { head: 'Code', cell: (x) => `<b class="mono">${x.code}</b>` }, { head: U.tex('l'), cell: (x) => x.len },
          { head: U.tex('p \\cdot l'), cell: (x) => fmt(x.pl, 4) }, { head: U.tex('-\\log_2 p'), cell: (x) => fmt(x.info, 3) }, { head: U.tex('-p\\log_2 p'), cell: (x) => fmt(x.h, 4) },
        ], r.rows);
        const Hs = fmt(r.H, 3), Ls = fmt(r.L, 4), exactH = Math.abs(r.H - +r.H.toFixed(3)) < 1e-9;
        const summary = [
          `Mittlere Codewortlänge ${U.tex('\\bar L = \\sum p_i l_i = ' + Ls)} Bit.`,
          `Entropie ${U.tex('H = -\\sum p_i \\log_2 p_i ' + (exactH ? '=' : '\\approx') + ' ' + Hs)} Bit (Maximum ${U.tex('\\log_2 ' + r.rows.length + ' \\approx ' + fmt(Math.log2(r.rows.length), 3))}).`,
          `Quellcodierungssatz: ${U.tex(`H \\le \\bar L < H + 1`)}: ${U.tex(`${Hs} \\le ${Ls} < ${fmt(r.H + 1, 3)}`)} ${r.bound ? '<span class="ok">✓</span>' : '<span class="bad">✗</span>'}` + (Math.abs(r.L - r.H) < 1e-9 ? ' – sogar Gleichheit, weil alle p<sub>i</sub> Zweierpotenzen sind.' : ''),
          `Kraft-Summe ${U.tex('\\sum 2^{-l_i} = ' + fmt(r.kraft, 6))} ${r.kraft <= 1 + 1e-12 ? '≤ 1 ✓' : '> 1'} (beim vollständigen Huffman-Baum genau 1).`,
        ];
        out.replaceChildren(
          note ? U.p(note, 'warn') : null,
          U.steps(stepItems.length ? stepItems : ['Nur ein Zeichen: Es bekommt den Code 0.']),
          h('div', { class: 'svgwrap', html: huffSvg(r.root) }),
          h('p', { class: 'note', style: { margin: 0 } }, 'Links 0, rechts 1. Bei Gleichstand wird hier der früher entstandene Knoten zuerst genommen; andere Wahlen geben andere Codes (im Stoff z. B. A = 0), aber dasselbe L̄.'),
          h('div', { class: 'out' }, table),
          h('div', { class: 'out' }, U.steps(summary)));
        ctx = `Huffman für ${r.rows.map((x) => `${show(x.s)}: ${fmt(x.p, 4)}`).join(', ')}\nSchritte: ${r.steps.map((st) => `${show(st.a.label)}+${show(st.b.label)}=${fmt(st.node.p, 4)}`).join('; ')}\n` +
          `Codes: ${r.rows.map((x) => `${show(x.s)}=${x.code}`).join(', ')}\nL̄ = ${Ls}, H ≈ ${Hs}, Kraft-Summe ${fmt(r.kraft, 6)}`;
      }
      [pIn, tIn].forEach((x) => x.addEventListener('input', render));
      mode.addEventListener('change', render);
      const EX = [['Stoffbeispiel', 'p', 'A 0.4, B 0.2, C 0.2, D 0.1, E 0.1'], ['Zweierpotenzen', 'p', 'A 1/2, B 1/4, C 1/8, D 1/8'], ['Gleichverteilung', 'p', 'A 0.25, B 0.25, C 0.25, D 0.25'], ['Text', 't', 'ABRAKADABRA']];
      root.append(
        h('div', { class: 'row' }, U.field('Eingabe', mode)), pBox, tBox,
        h('div', { class: 'row' }, EX.map(([l, m, v]) => U.btn(l, () => { mode.value = m; if (m === 'p') pIn.value = v; else tIn.value = v; render(); }, 'ghost'))),
        out, h('div', { class: 'row' }, U.askBtn(() => ctx, 'Erklär mir diesen Huffman-Code und den Vergleich von L̄ mit der Entropie.')));
      render();
    },
  });

  BB.tool('gds-praefixcode', {
    title: 'Präfixcode- und Kraft-Prüfer',
    blurb: 'Codewörter → präfixfrei? Kraft-Summe; oder nur Längen → gibt es einen Präfixcode?',
    sections: ['gds-2'],
    mount(root, api) {
      const U = ui(api), { h } = U;
      const mode = U.select('gds-pre-modus', [['w', 'Codewörter'], ['l', 'nur Längen']], 'w');
      const inp = U.textInput('gds-pre-eingabe', '0, 10, 110, 111', { style: { width: '100%' } });
      const out = h('div', { class: 'tool', style: { gap: '12px' } });
      let ctx = '';
      function render() {
        const lens = mode.value === 'l';
        const parts = inp.value.split(/[\s,;{}]+/).filter(Boolean);
        if (!parts.length) { out.replaceChildren(U.bad('Gib mindestens ein Codewort ein.')); return; }
        try {
          if (lens) {
            const L = parts.map((x) => { if (!/^\d+$/.test(x) || +x < 1) throw new Error(`„${x}“ ist keine Länge ≥ 1.`); return +x; });
            const k = Lg.kraftSum(L), code = Lg.canonicalCode(L);
            const sumTex = L.map((l) => `2^{-${l}}`).join(' + ') + ` = ${k.den === 1 ? k.num : `\\tfrac{${k.num}}{${k.den}}`}`;
            out.replaceChildren(h('div', { class: 'out' },
              U.p(`Kraft-Summe: ${U.tex(sumTex)} ${k.value <= 1 ? '≤ 1' : '> 1'}.`),
              U.p(code ? `<b class="ok">Ein Präfixcode mit diesen Längen existiert</b> (Kraft-Ungleichung). Zum Beispiel, der Länge nach vergeben: ${code.map((c) => `<span class="mono">${c}</span>`).join(', ')}.`
                : '<b class="bad">Kein Präfixcode mit diesen Längen möglich</b>, weil die Kraft-Summe größer als 1 ist.')));
            ctx = `Kraft-Prüfung für Längen ${L.join(', ')}: Summe ${k.num}/${k.den}; ${code ? 'Präfixcode existiert, z. B. ' + code.join(', ') : 'kein Präfixcode möglich'}`;
            return;
          }
          const r = Lg.prefixCheck(parts), k = r.kraft;
          const sumTex = parts.map((w) => `2^{-${w.length}}`).join(' + ') + ` = ${k.den === 1 ? k.num : `\\tfrac{${k.num}}{${k.den}}`}`;
          const code = Lg.canonicalCode(parts.map((w) => w.length));
          out.replaceChildren(h('div', { class: 'out' },
            U.p(r.prefixFree ? '<b class="ok">Präfixfrei:</b> Kein Codewort ist Präfix eines anderen. Der Code ist eindeutig und sofort decodierbar.'
              : '<b class="bad">Nicht präfixfrei:</b> ' + r.conflicts.map((c) => (c.dup ? `<span class="mono">${c.a}</span> kommt doppelt vor` : `<span class="mono">${c.a}</span> ist Präfix von <span class="mono">${c.b}</span>`)).join('; ') + '.'),
            U.p(`Kraft-Summe: ${U.tex(sumTex)} ${k.value <= 1 ? '≤ 1' : '> 1'}.`),
            !r.prefixFree ? U.p(code ? `Die Längen erfüllen die Kraft-Ungleichung, also gibt es einen Präfixcode mit denselben Längen, z. B. ${code.map((c) => `<span class="mono">${c}</span>`).join(', ')}.` : 'Die Kraft-Summe ist größer als 1: Mit diesen Längen ist überhaupt kein Präfixcode möglich.', 'note')
              : U.p(k.value < 1 ? 'Kraft-Summe < 1: Der Code ist nicht vollständig; manche Codewörter ließen sich kürzen.' : 'Kraft-Summe = 1: Der Codebaum ist vollständig.', 'note')));
          ctx = `Präfixcode-Prüfung für {${parts.join(', ')}}: ${r.prefixFree ? 'präfixfrei' : 'nicht präfixfrei (' + r.conflicts.map((c) => c.a + ' ⊑ ' + c.b).join(', ') + ')'}; Kraft-Summe ${k.num}/${k.den}`;
        } catch (e) { out.replaceChildren(U.bad(e.message)); ctx = ''; }
      }
      inp.addEventListener('input', render);
      mode.addEventListener('change', render);
      const EX = [['{0, 10, 110, 111}', 'w', '0, 10, 110, 111'], ['{0, 01, 11}', 'w', '0, 01, 11'], ['Längen 1, 1, 2', 'l', '1, 1, 2'], ['Längen 2, 2, 2, 3, 3', 'l', '2, 2, 2, 3, 3']];
      root.append(h('div', { class: 'row' }, U.field('Eingabe', mode), U.field('Codewörter bzw. Längen (durch Komma)', inp, true)),
        h('div', { class: 'row' }, EX.map(([l, m, v]) => U.btn(l, () => { mode.value = m; inp.value = v; render(); }, 'ghost'))),
        out, h('div', { class: 'row' }, U.askBtn(() => ctx, 'Erklär mir dieses Ergebnis mit Bezug auf die Kraft-Ungleichung.')));
      render();
    },
  });

  // ---------------------------------------------------------------------
  // 8 · Hamming
  // ---------------------------------------------------------------------
  BB.tool('gds-hamming', {
    title: 'Hamming(7,4)',
    blurb: '4 Datenbits → Codewort mit Prüfbits an 1, 2, 4; Bits umkippen, Syndrom berechnen, korrigieren.',
    sections: ['gds-2'],
    mount(root, api) {
      const U = ui(api), { h } = U;
      let data = [1, 0, 1, 1];
      let sent = Lg.hammingEncode(data), recv = sent.slice();
      recv[5] ^= 1; // Fehler an Position 6 wie im Stoff
      const dataBox = h('div', { class: 'row', style: { alignItems: 'center' } });
      const out = h('div', { class: 'tool', style: { gap: '12px' } });
      let ctx = '';
      function render() {
        dataBox.replaceChildren(h('span', { class: 'note' }, 'Datenbits d₁ d₂ d₃ d₄:'),
          h('div', { class: 'bits' }, data.map((b, i) => h('button', { type: 'button', class: 'bit' + (b ? ' on' : ''), title: 'd' + (i + 1), onclick: () => { data[i] ^= 1; const flips = recv.map((x, k) => x ^ sent[k]); sent = Lg.hammingEncode(data); recv = sent.map((x, k) => x ^ flips[k]); render(); } }, String(b)))),
          U.btn('Fehler entfernen', () => { recv = sent.slice(); render(); }, 'ghost'));
        const [d1, d2, d3, d4] = data, [p1, p2, , p4] = sent;
        const syn = Lg.hammingSyndrome(recv);
        const flips = recv.map((x, k) => (x !== sent[k] ? k + 1 : 0)).filter(Boolean);
        const pos = [1, 2, 3, 4, 5, 6, 7];
        const roleTex = (i) => U.tex(Lg.HAM_ROLES[i].replace(/^([pd])(\d)$/, '$1_{$2}'));
        const tbl = h('table', { class: 'grid' },
          h('thead', null, h('tr', null, h('th', null, 'Position'), pos.map((k) => h('th', null, String(k))))),
          h('tbody', null,
            h('tr', null, h('th', null, 'Rolle'), pos.map((k) => h('td', { html: roleTex(k - 1) }))),
            h('tr', null, h('th', null, 'gesendet'), sent.map((b) => h('td', { class: 'mono' }, String(b)))),
            h('tr', null, h('th', null, 'empfangen'), recv.map((b, i) => h('td', { class: b !== sent[i] ? 'hl' : null },
              h('button', { type: 'button', class: 'bit' + (b ? ' on' : ''), title: `Position ${i + 1} umkippen`, onclick: () => { recv[i] ^= 1; render(); } }, String(b))))),
            h('tr', null, h('th', null, 'korrigiert'), syn.corrected.map((b, i) => h('td', { class: 'mono' + (syn.pos === i + 1 ? ' hl' : '') }, String(b))))));
        const grp = (k) => {
          const ps = Lg.HAM_GROUPS[k], s = { 1: syn.s1, 2: syn.s2, 4: syn.s4 }[k];
          return `Prüfgruppe ${U.tex('s_' + k)} über die Positionen ${ps.join(', ')} (Binärdarstellung enthält ${k}): ${U.tex(ps.map((q) => recv[q - 1]).join(' \\oplus ') + ' = ' + s)}${s ? ' <span class="bad">Parität verletzt</span>' : ' <span class="ok">ok</span>'}`;
        };
        const sentStr = sent.join(''), recvStr = recv.join('');
        const verdict = syn.pos === 0
          ? (flips.length ? `<b class="bad">Syndrom 0, aber ${flips.length} Bits sind gekippt (Positionen ${flips.join(', ')}):</b> Das empfangene Wort ist selbst ein Codewort, der Fehler bleibt unerkannt (${flips.length} ≥ d<sub>min</sub> = 3).` : '<b class="ok">Syndrom 0: kein Fehler erkannt.</b>')
          : `Syndrom ${U.tex(`(s_4 s_2 s_1) = (${syn.s4}${syn.s2}${syn.s1})_2 = ${syn.pos}`)} → Position ${syn.pos} kippen.` +
            (flips.length === 1 && flips[0] === syn.pos ? ' <b class="ok">Richtig korrigiert.</b>'
              : flips.length >= 2 ? ` <b class="bad">Falsch korrigiert:</b> Es sind ${flips.length} Bits gekippt (Positionen ${flips.join(', ')}); Hamming(7,4) korrigiert nur ⌊(3−1)/2⌋ = 1 Fehler und erkennt höchstens 2.` : '');
        out.replaceChildren(
          U.steps([
            `Datenbits ${U.tex(`d_1 d_2 d_3 d_4 = ${data.join('')}`)} auf die Positionen 3, 5, 6, 7.`,
            `${U.tex(`p_1 = d_1 \\oplus d_2 \\oplus d_4 = ${d1} \\oplus ${d2} \\oplus ${d4} = ${p1}`)} (Positionen 3, 5, 7), ${U.tex(`p_2 = d_1 \\oplus d_3 \\oplus d_4 = ${d1} \\oplus ${d3} \\oplus ${d4} = ${p2}`)} (3, 6, 7), ${U.tex(`p_4 = d_2 \\oplus d_3 \\oplus d_4 = ${d2} \\oplus ${d3} \\oplus ${d4} = ${p4}`)} (5, 6, 7).`,
            `Codewort (Positionen 1–7): <b class="mono">${sentStr}</b>.`,
          ]),
          h('div', { class: 'out' }, tbl, h('p', { class: 'note', style: { margin: '6px 0 0' } }, 'Klick auf ein empfangenes Bit kippt es.')),
          h('div', { class: 'out' }, U.p(`Beim Empfänger (empfangen <span class="mono">${recvStr}</span>):`), U.steps([grp(1), grp(2), grp(4)]), U.p(verdict),
            U.p(`Decodierte Daten (Positionen 3, 5, 6, 7 nach Korrektur): <b class="mono">${syn.data.join('')}</b> ${syn.data.join('') === data.join('') ? '<span class="ok">= gesendet</span>' : '<span class="bad">≠ gesendet</span>'}`)));
        ctx = `Hamming(7,4): Daten ${data.join('')} → Codewort ${sentStr}; empfangen ${recvStr} (gekippt: ${flips.join(', ') || 'nichts'}); Syndrom s4s2s1 = ${syn.s4}${syn.s2}${syn.s1} = ${syn.pos}; korrigiert ${syn.corrected.join('')}, Daten ${syn.data.join('')}`;
      }
      root.append(dataBox, out, h('div', { class: 'row' }, U.askBtn(() => ctx, 'Erklär mir diese Hamming-Codierung und die Syndrom-Berechnung Schritt für Schritt.')));
      render();
    },
  });

  BB.tool('gds-hammingabstand', {
    title: 'Hamming-Abstand & d_min',
    blurb: 'Codewortliste → paarweise Abstände, d_min, wie viele Fehler erkannt und korrigiert werden.',
    sections: ['gds-2'],
    mount(root, api) {
      const U = ui(api), { h } = U;
      const inp = h('textarea', { id: uid('gds-dmin-woerter'), rows: 2, spellcheck: 'false' });
      inp.value = '00000, 01011, 10101, 11110';
      const out = h('div', { class: 'tool', style: { gap: '12px' } });
      let ctx = '';
      function render() {
        const ws = inp.value.split(/[\s,;{}]+/).filter(Boolean);
        let r;
        try { r = Lg.minDistance(ws); } catch (e) { out.replaceChildren(U.bad(e.message)); ctx = ''; return; }
        const inMin = (i, j) => r.pairs.some(([a, b]) => (a === i && b === j) || (a === j && b === i));
        const big = ws.length > 16;
        const tbl = big ? null : h('table', { class: 'grid' },
          h('thead', null, h('tr', null, h('th', null, 'd'), ws.map((w) => h('th', { class: 'mono' }, w)))),
          h('tbody', null, ws.map((w, i) => h('tr', null, h('th', { class: 'mono' }, w), ws.map((_, j) => h('td', { class: i !== j && inMin(i, j) ? 'hl' : null }, i === j ? '–' : String(r.matrix[i][j])))))));
        const [a, b] = r.pairs[0];
        const diffPos = [...ws[a]].map((ch, k) => (ch !== ws[b][k] ? k + 1 : 0)).filter(Boolean);
        out.replaceChildren(
          tbl ? h('div', { class: 'out' }, tbl) : U.p(`${ws.length} Codewörter: Tabelle ausgeblendet.`, 'note'),
          h('div', { class: 'out' }, U.steps([
            `${U.tex('d_{\\min} = ' + r.dmin)}, z. B. zwischen <span class="mono">${ws[a]}</span> und <span class="mono">${ws[b]}</span> (verschieden an Stelle ${diffPos.join(', ')}).` + (r.pairs.length > 1 ? ` ${r.pairs.length} Paare haben diesen Abstand.` : ''),
            `Erkennt bis zu ${U.tex('d_{\\min} - 1 = ' + r.detect)} Fehler: Weniger als ${r.dmin} Bitfehler machen aus einem Codewort nie ein anderes.`,
            `Korrigiert bis zu ${U.tex(`\\lfloor (d_{\\min} - 1)/2 \\rfloor = ${r.correct}`)} Fehler: Die Kugeln vom Radius ${r.correct} um die Codewörter sind disjunkt.`,
          ])));
        ctx = `Hamming-Abstände für {${ws.join(', ')}}: d_min = ${r.dmin} (z. B. ${ws[a]} / ${ws[b]}); erkennt ${r.detect}, korrigiert ${r.correct} Fehler.`;
      }
      inp.addEventListener('input', render);
      const all74 = () => [...Array(16).keys()].map((k) => Lg.hammingEncode([k >> 3 & 1, k >> 2 & 1, k >> 1 & 1, k & 1]).join('')).join(', ');
      const EX = [['Beispiel', '00000, 01011, 10101, 11110'], ['Paritätscode', '000, 011, 101, 110'], ['Wiederholung', '000, 111'], ['Hamming(7,4) komplett', null]];
      root.append(U.field('Codewörter (durch Komma oder Leerzeichen)', inp),
        h('div', { class: 'row' }, EX.map(([l, v]) => U.btn(l, () => { inp.value = v || all74(); render(); }, 'ghost'))),
        out, h('div', { class: 'row' }, U.askBtn(() => ctx, 'Erklär mir, was d_min hier für Fehlererkennung und -korrektur bedeutet.')));
      render();
    },
  });
})();
