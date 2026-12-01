/* Beweis und Bit – EIMA-Werkzeuge (Woracek-Skript, Kapitel 1–3).
   Teil 1: reine Rechenlogik (in Node testbar über module.exports).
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
  const natCmp = (a, b) => String(a).localeCompare(String(b), 'en', { numeric: true }) || (a < b ? -1 : a > b ? 1 : 0);
  const uniq = (xs) => [...new Set(xs)];

  // ---------------------------------------------------------------------
  // 1 · Quantoren negieren (1.1.3, Kochrezept)
  // ---------------------------------------------------------------------
  const LOG_SYM = [['<->', 'iff'], ['<=>', 'iff'], ['↔', 'iff'], ['⇔', 'iff'], ['->', 'imp'], ['=>', 'imp'], ['→', 'imp'], ['⇒', 'imp'],
    ['&&', 'and'], ['&', 'and'], ['∧', 'and'], ['∨', 'or'], ['¬', 'not'], ['~', 'not'], ['!', 'not'], [':', 'colon']];
  const LOG_WORD = { and: 'and', or: 'or', not: 'not', forall: 'A', exists: 'E' };
  const TERM_CONT = /^\s*(<|>|=|!=|≤|≥|≠|∈|∉|⊆|∣|∤|\+|-(?!>)|\*|\/|\^|in\b|notin\b|divides\b|mid\b|subseteq\b)/;
  const CMP_SYM = [['<=', '<='], ['>=', '>='], ['!=', '!='], ['≤', '<='], ['≥', '>='], ['≠', '!='], ['∈', 'in'], ['∉', 'notin'],
    ['⊆', 'sub'], ['∣', 'div'], ['∤', 'ndiv'], ['<', '<'], ['>', '>'], ['=', '=']];
  const CMP_WORD = { in: 'in', notin: 'notin', subseteq: 'sub', divides: 'div', mid: 'div' };
  const NEG_OP = { '<': '>=', '<=': '>', '>': '<=', '>=': '<', '=': '!=', '!=': '=', in: 'notin', notin: 'in', sub: 'nsub', nsub: 'sub', div: 'ndiv', ndiv: 'div' };
  const OP_TEX = { '<': '<', '<=': '\\le', '>': '>', '>=': '\\ge', '=': '=', '!=': '\\ne', in: '\\in', notin: '\\notin', sub: '\\subseteq', nsub: '\\not\\subseteq', div: '\\mid', ndiv: '\\nmid' };
  const OP_TXT = { '<': '<', '<=': '≤', '>': '>', '>=': '≥', '=': '=', '!=': '≠', in: '∈', notin: '∉', sub: '⊆', nsub: '⊄', div: '∣', ndiv: '∤' };
  const GREEK = { eps: 'varepsilon', epsilon: 'varepsilon', varepsilon: 'varepsilon', delta: 'delta', alpha: 'alpha', beta: 'beta', gamma: 'gamma',
    eta: 'eta', theta: 'theta', lambda: 'lambda', mu: 'mu', nu: 'nu', xi: 'xi', pi: 'pi', rho: 'rho', sigma: 'sigma', tau: 'tau', phi: 'varphi', varphi: 'varphi', psi: 'psi', omega: 'omega' };
  const GREEK_TXT = { varepsilon: 'ε', delta: 'δ', alpha: 'α', beta: 'β', gamma: 'γ', eta: 'η', theta: 'θ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ', sigma: 'σ', tau: 'τ', varphi: 'φ', psi: 'ψ', omega: 'ω' };
  const FUNC_TEX = ['sin', 'cos', 'tan', 'exp', 'log', 'ln', 'max', 'min', 'sup', 'inf'];

  function qTokenize(src) {
    const s = String(src == null ? '' : src), toks = [];
    let buf = '', bufStart = 0, i = 0;
    const flush = () => { if (buf.trim()) toks.push({ k: 't', v: buf.trim(), pos: bufStart }); buf = ''; };
    const add = (txt) => { if (!buf.trim()) bufStart = i; buf += txt; };
    const isW = (c) => /[A-Za-z0-9_]/.test(c || '');
    const close = (i0) => { let d = 0; for (let j = i0; j < s.length; j++) { if (s[j] === '(') d++; else if (s[j] === ')' && --d === 0) return j; } return -1; };
    outer: while (i < s.length) {
      const c = s[i];
      if (/[A-Za-z]/.test(c) && !isW(s[i - 1])) {
        const w = s.slice(i).match(/^[A-Za-z]+/)[0];
        const kw = LOG_WORD[w.toLowerCase()];
        if (kw) {
          flush();
          toks.push(kw === 'A' || kw === 'E' ? { k: 'q', v: kw, pos: i } : { k: kw, pos: i });
          i += w.length; continue;
        }
        add(w); i += w.length; continue;
      }
      if (c === '∀' || c === '∃') { flush(); toks.push({ k: 'q', v: c === '∀' ? 'A' : 'E', pos: i }); i++; continue; }
      for (const [t, k] of LOG_SYM) {
        if (!s.startsWith(t, i)) continue;
        if (t === '!' && s[i + 1] === '=') break;
        flush(); toks.push({ k, pos: i }); i += t.length; continue outer;
      }
      if (c === '(') {
        const j = close(i);
        if (j < 0) throw err('Die Klammer „(“ wird nicht geschlossen', i);
        if (buf.trim() || TERM_CONT.test(s.slice(j + 1))) { add(s.slice(i, j + 1)); i = j + 1; continue; }
        flush(); toks.push({ k: '(', pos: i }); i++; continue;
      }
      if (c === ')') { flush(); toks.push({ k: ')', pos: i }); i++; continue; }
      add(c); i++;
    }
    flush();
    return toks;
  }

  function splitCmp(s) {
    let d = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if ('([{'.includes(c)) d++;
      else if (')]}'.includes(c)) d--;
      if (d) continue;
      for (const [t, op] of CMP_SYM) if (s.startsWith(t, i)) return { l: s.slice(0, i).trim(), op, r: s.slice(i + t.length).trim() };
      if (/[A-Za-z]/.test(c) && !/[A-Za-z0-9_]/.test(s[i - 1] || '')) {
        const w = s.slice(i).match(/^[A-Za-z]+/)[0];
        if (CMP_WORD[w]) return { l: s.slice(0, i).trim(), op: CMP_WORD[w], r: s.slice(i + w.length).trim() };
        i += w.length - 1;
      }
    }
    return null;
  }

  function qParse(src) {
    const toks = qTokenize(src);
    if (!toks.length) throw err('Bitte eine Aussage eingeben.');
    let p = 0;
    const peek = () => toks[p];
    const next = () => toks[p++];
    const is = (k) => peek() && peek().k === k;
    function formula() { let a = imp(); while (is('iff')) { next(); a = { t: 'iff', a, b: imp() }; } return a; }
    function imp() { const a = or(); if (is('imp')) { next(); return { t: 'imp', a, b: imp() }; } return a; }
    function or() { let a = and(); while (is('or')) { next(); a = { t: 'or', a, b: and() }; } return a; }
    function and() { let a = unary(); while (is('and')) { next(); a = { t: 'and', a, b: unary() }; } return a; }
    function unary() {
      const t = peek();
      if (!t) throw err('Die Aussage ist unvollständig.');
      if (t.k === 'not') { next(); return { t: 'not', a: unary() }; }
      if (t.k === 'q') return quant();
      if (t.k === '(') {
        next(); const f = formula();
        if (!is(')')) throw err('Schließende Klammer „)“ fehlt', peek() ? peek().pos : null);
        next(); return f;
      }
      if (t.k === 't') { next(); return atom(t.v, t.pos); }
      throw err('Unerwartetes Zeichen', t.pos);
    }
    function quant() {
      const q = next(), hd = next();
      if (!hd || hd.k !== 't') throw err('Nach dem Quantor fehlt die Variable', q.pos);
      const m = hd.v.match(/^([A-Za-z][A-Za-z0-9_']*(?:\s*,\s*[A-Za-z][A-Za-z0-9_']*)*)\s*(.*)$/);
      if (!m) throw err('Variable nach dem Quantor nicht erkannt: „' + hd.v + '“', hd.pos);
      const vars = m[1].split(/\s*,\s*/);
      let restr = null;
      if (m[2]) {
        const r = splitCmp(m[2]);
        if (!r || r.l || !r.r) throw err('Bereichseinschränkung nicht erkannt: „' + m[2] + '“ (z. B. eps>0 oder x in M)', hd.pos);
        restr = { op: r.op, rhs: r.r };
      }
      if (is('q')) return { t: 'Q', q: q.v, vars, restr, body: quant() };
      if (is('colon')) { next(); return { t: 'Q', q: q.v, vars, restr, body: formula() }; }
      throw err('Nach dem Quantor fehlt „:“', peek() ? peek().pos : null);
    }
    function atom(text, pos) {
      const r = splitCmp(text);
      if (!r) return { t: 'pred', s: text };
      if (!r.l || !r.r) throw err('Vergleich unvollständig: „' + text + '“', pos);
      if (splitCmp(r.r)) throw err('Ketten wie 0<x<1 bitte als 0<x and x<1 schreiben', pos);
      return { t: 'cmp', l: r.l, op: r.op, r: r.r };
    }
    const f = formula();
    if (p < toks.length) throw err('Unerwartetes Zeichen', toks[p].pos);
    return f;
  }

  /** Term (freier Text) → LaTeX: eps → ε, x0 → x_0, |…| → Betrag, * → ·. */
  function termTex(s, isRange) {
    s = String(s).trim();
    if (isRange && /^[NZQRP]$/.test(s)) return '\\mathbb ' + s;
    let bar = 0, out = '';
    const re = /([A-Za-z]+)(\d*)|(\d+(?:\.\d+)?)|(\|)|(\*)|(\s+)|([{}%#&$\\~])|(.)/g;
    let m;
    while ((m = re.exec(s))) {
      if (m[1]) {
        const w = m[1];
        let t = GREEK[w] ? '\\' + GREEK[w] + ' ' : FUNC_TEX.includes(w) ? '\\' + w + ' ' : w === 'infty' || w === 'inf' ? '\\infty ' : w.length > 1 ? `\\mathrm{${w}}` : w;
        if (m[2]) t = `{${t.trim()}}_{${m[2]}}`;
        out += t;
      } else if (m[3]) out += m[3];
      else if (m[4]) out += bar++ % 2 ? '\\rvert ' : '\\lvert ';
      else if (m[5]) out += '\\cdot ';
      else if (m[6]) out += ' ';
      else if (m[7]) out += m[7] === '~' ? '\\sim ' : '\\' + m[7];
      else out += m[8];
    }
    return out.trim();
  }
  function termTxt(s, isRange) {
    s = String(s).trim();
    if (isRange && /^[NZQRP]$/.test(s)) return { N: 'ℕ', Z: 'ℤ', Q: 'ℚ', R: 'ℝ', P: 'ℙ' }[s];
    return s.replace(/[A-Za-z]+/g, (w) => GREEK_TXT[GREEK[w]] || w).replace(/\*/g, '·');
  }

  const PREC = { iff: 1, imp: 2, or: 3, and: 4 };
  const BIN_TEX = { and: '\\wedge', or: '\\vee', imp: '\\Rightarrow', iff: '\\Leftrightarrow' };
  const BIN_TXT = { and: '∧', or: '∨', imp: '⇒', iff: '⇔' };
  function qToTex(f) { return qRender(f, true); }
  function qToText(f) { return qRender(f, false); }
  function qRender(f, T) {
    const term = T ? termTex : termTxt;
    const R = (g) => qRender(g, T);
    const paren = (g, x) => (T ? `(${x})` : `(${x})`);
    switch (f.t) {
      case 'pred': return T ? termTex(f.s) : termTxt(f.s);
      case 'cmp': return `${term(f.l)} ${T ? OP_TEX[f.op] : OP_TXT[f.op]} ${term(f.r)}`;
      case 'not': {
        const a = f.a;
        if (a.t === 'pred') return (T ? '\\neg ' : '¬') + R(a);
        return T ? `\\neg\\bigl(${R(a)}\\bigr)` : `¬(${R(a)})`;
      }
      case 'Q': {
        const head = (T ? (f.q === 'A' ? '\\forall ' : '\\exists ') : (f.q === 'A' ? '∀' : '∃')) + f.vars.map((v) => term(v)).join(', ') +
          (f.restr ? ` ${T ? OP_TEX[f.restr.op] : OP_TXT[f.restr.op]} ${term(f.restr.rhs, ['in', 'notin', 'sub'].includes(f.restr.op))}` : '');
        return head + (f.body.t === 'Q' ? (T ? '\\ ' : ' ') : ': ') + R(f.body);
      }
      default: {
        const side = (g, right) => {
          const x = R(g);
          if (g.t === 'Q' || (f.t === 'or' && g.t === 'and')) return paren(g, x);
          if (PREC[g.t] && (PREC[g.t] < PREC[f.t] || (PREC[g.t] === PREC[f.t] && !(g.t === f.t && (f.t === 'and' || f.t === 'or'))) || (right && PREC[g.t] === PREC[f.t] && f.t === 'imp'))) return paren(g, x);
          return x;
        };
        return `${side(f.a)} ${T ? BIN_TEX[f.t] : BIN_TXT[f.t]} ${side(f.b, true)}`;
      }
    }
  }

  const N_ = (a) => ({ t: 'not', a });
  /** Ein Umformungsschritt: die äußerste (links zuerst) Negation eine Stufe nach innen schieben. */
  function negStep(f) {
    if (f.t === 'not') {
      const a = f.a;
      const sym = (op) => OP_TXT[op];
      switch (a.t) {
        case 'Q': return { f: { t: 'Q', q: a.q === 'A' ? 'E' : 'A', vars: a.vars, restr: a.restr, body: N_(a.body) },
          rule: a.q === 'A' ? '¬∀x: A(x) ⇔ ∃x: ¬A(x) (1.1.3) – Quantor umdrehen' : '¬∃x: A(x) ⇔ ∀x: ¬A(x) (1.1.3) – Quantor umdrehen',
          note: a.restr ? `Die Einschränkung ${a.vars.map((v) => termTxt(v)).join(', ')} ${sym(a.restr.op)} ${termTxt(a.restr.rhs, true)} bleibt stehen.` : '' };
        case 'not': return { f: a.a, rule: 'Doppelte Verneinung ¬¬A ⇔ A (1.1.2)' };
        case 'and': return { f: { t: 'or', a: N_(a.a), b: N_(a.b) }, rule: 'De Morgan: ¬(A ∧ B) ⇔ ¬A ∨ ¬B (1.1.2)' };
        case 'or': return { f: { t: 'and', a: N_(a.a), b: N_(a.b) }, rule: 'De Morgan: ¬(A ∨ B) ⇔ ¬A ∧ ¬B (1.1.2)' };
        case 'imp': return { f: { t: 'and', a: a.a, b: N_(a.b) }, rule: '¬(A ⇒ B) ⇔ A ∧ ¬B (Gegenbeispiel: A wahr, B falsch)' };
        case 'iff': return { f: { t: 'or', a: { t: 'and', a: a.a, b: N_(a.b) }, b: { t: 'and', a: N_(a.a), b: a.b } }, rule: '¬(A ⇔ B) ⇔ (A ∧ ¬B) ∨ (¬A ∧ B)' };
        case 'cmp': return { f: { t: 'cmp', l: a.l, op: NEG_OP[a.op], r: a.r }, rule: `Vergleich negieren: ¬(a ${sym(a.op)} b) ⇔ a ${sym(NEG_OP[a.op])} b` + (a.op === '<' || a.op === '>' ? ' (nicht ' + (a.op === '<' ? '>' : '<') + '!)' : '') };
        default: return null;
      }
    }
    if (f.t === 'Q') { const r = negStep(f.body); return r && Object.assign(r, { f: Object.assign({}, f, { body: r.f }) }); }
    if (PREC[f.t]) {
      let r = negStep(f.a);
      if (r) return Object.assign(r, { f: { t: f.t, a: r.f, b: f.b } });
      r = negStep(f.b);
      return r && Object.assign(r, { f: { t: f.t, a: f.a, b: r.f } });
    }
    return null;
  }
  /** Alle Schritte von ¬(f) bis zur fertigen Negation. */
  function negSteps(f) {
    const out = [{ f: N_(f), rule: 'Ausgangspunkt: die ganze Aussage verneinen' }];
    let cur = out[0].f;
    for (let k = 0; k < 200; k++) {
      const r = negStep(cur);
      if (!r) break;
      out.push(r); cur = r.f;
    }
    return out;
  }
  const negFull = (f) => { const s = negSteps(f); return s[s.length - 1].f; };
  function qPrefix(f) { const qs = []; let b = f; while (b.t === 'Q') { qs.push({ q: b.q, vars: b.vars, restr: b.restr }); b = b.body; } return { qs, body: b }; }
  const qBuild = (qs, body) => qs.reduceRight((acc, q) => ({ t: 'Q', q: q.q, vars: q.vars, restr: q.restr, body: acc }), body);
  const flipQ = (q) => Object.assign({}, q, { q: q.q === 'A' ? 'E' : 'A' });
  function naiveNeg(f) {
    switch (f.t) {
      case 'imp': return { t: 'imp', a: f.a, b: naiveNeg(f.b) };
      case 'and': case 'or': return { t: f.t, a: naiveNeg(f.a), b: naiveNeg(f.b) };
      case 'cmp': return { t: 'cmp', l: f.l, op: { '<': '>', '>': '<', '<=': '>=', '>=': '<=' }[f.op] || NEG_OP[f.op], r: f.r };
      case 'Q': return { t: 'Q', q: f.q === 'A' ? 'E' : 'A', vars: f.vars, restr: f.restr, body: naiveNeg(f.body) };
      case 'not': return f.a;
      default: return N_(f);
    }
  }
  /** Richtige Negation + plausible falsche Kandidaten (für den Übungsmodus). */
  function negCandidates(f) {
    const correct = negFull(f);
    const { qs, body } = qPrefix(f);
    const flipped = qs.map(flipQ);
    const wrong = [
      [qBuild(flipped, body), 'Nur die Quantoren gedreht, die innere Aussage nicht verneint.'],
      [qBuild(qs, negFull(body)), 'Innen verneint, aber die Quantoren nicht umgedreht.'],
      [qBuild(flipped, naiveNeg(body)), 'Innen falsch verneint (z. B. ¬(A ⇒ B) als A ⇒ ¬B oder ¬(x < y) als x > y).'],
    ];
    if (qs.some((q) => q.restr && NEG_OP[q.restr.op])) wrong.push([qBuild(flipped.map((q) => (q.restr && NEG_OP[q.restr.op] ? Object.assign({}, q, { restr: { op: NEG_OP[q.restr.op], rhs: q.restr.rhs } }) : q)), negFull(body)), 'Die Bereichseinschränkungen wurden mitverneint; sie bleiben aber stehen.']);
    if (qs.length >= 2) wrong.push([qBuild(flipped.slice().reverse(), negFull(body)), 'Die Reihenfolge der Quantoren wurde vertauscht.']);
    if (!qs.length) wrong.push([body, 'Gar nicht verneint.']);
    const seen = new Set([qToTex(correct)]);
    const out = [];
    for (const [g, why] of wrong) { const t = qToTex(g); if (!seen.has(t)) { seen.add(t); out.push({ f: g, why }); } }
    return { correct, wrong: out };
  }
  const QUANT_EXAMPLES = [
    ['Stetigkeit in x₀', 'forall eps>0 exists delta>0 forall x: |x-x0|<delta -> |f(x)-f(x0)|<eps'],
    ['Folgenkonvergenz', 'forall eps>0 exists n0 in N forall n>=n0: |a_n-a|<eps'],
    ['nach oben beschränkt', 'exists S in R forall x in M: x<=S'],
    ['injektiv (2.5.2)', 'forall x1,x2 in M: f(x1)=f(x2) -> x1=x2'],
    ['surjektiv (2.5.1)', 'forall y in N exists x in M: y=f(x)'],
    ['alle Schwäne weiß', 'forall x in S: weiss(x)'],
    ['ℕ unbeschränkt', 'forall x in N exists y in N: y>x'],
    ['streng monoton', 'forall x,y in R: x<y -> f(x)<f(y)'],
    ['Primteiler', 'forall n in N: n>=2 -> exists p in P: p divides n'],
    ['gleichmäßig stetig', 'forall eps>0 exists delta>0 forall x,y in I: |x-y|<delta -> |f(x)-f(y)|<eps'],
    ['kleinstes Element', 'exists x in A forall y in A: x<=y'],
    ['transitiv (2.2.1)', 'forall x,y,z in M: (x,y) in R and (y,z) in R -> (x,z) in R'],
    ['Teilmenge M ⊆ A ∪ B', 'forall x in M: x in A or x in B'],
    ['√2 existiert', 'exists x in R: x^2=2 and x>0'],
  ];

  // ---------------------------------------------------------------------
  // 2 · Mengen (1.2.3)
  // ---------------------------------------------------------------------
  const atomE = (v) => ({ t: 'a', v: String(v) });
  const tupE = (a, b) => ({ t: 'p', a, b });
  function key(e) { return e.t === 'a' ? e.v : e.t === 'p' ? `(${key(e.a)},${key(e.b)})` : `{${e.items.map(key).join(',')}}`; }
  function mkSet(items) {
    const m = new Map();
    for (const e of items) m.set(key(e), e);
    const rk = (e) => (e.t === 'a' ? 0 : e.t === 'p' ? 1 : 2 + e.items.length);
    return { t: 's', items: [...m.values()].sort((x, y) => rk(x) - rk(y) || natCmp(key(x), key(y))) };
  }
  const EMPTY = mkSet([]);
  function elemTex(e) {
    if (e.t === 'a') return /^-?\d+$/.test(e.v) || /^[A-Za-z]$/.test(e.v) ? e.v : `\\mathrm{${e.v.replace(/[{}\\$%#&_^~]/g, '')}}`;
    if (e.t === 'p') return `(${elemTex(e.a)}, ${elemTex(e.b)})`;
    return setTex(e);
  }
  const setTex = (s) => (s.items.length ? `\\{${s.items.map(elemTex).join(', ')}\\}` : '\\emptyset');
  function elemText(e) { return e.t === 'a' ? e.v : e.t === 'p' ? `(${elemText(e.a)}, ${elemText(e.b)})` : setText(e); }
  const setText = (s) => (s.items.length ? `{${s.items.map(elemText).join(', ')}}` : '∅');

  /** „{1,2,3}“, „1,2,3“, „1 2 3“, auch geschachtelt: {∅,{1},(1,2)}. Liefert eine Liste von Elementen. */
  function parseElems(src) {
    const s = String(src == null ? '' : src).trim();
    let i = 0;
    const ws = () => { while (i < s.length && /\s/.test(s[i])) i++; };
    function elem() {
      ws();
      const c = s[i];
      if (c === '{') { i++; return mkSet(list('}')); }
      if (c === '∅') { i++; return EMPTY; }
      if (c === '(') {
        i++; const a = elem(); ws();
        if (s[i] !== ',') throw err('Im Paar fehlt das Komma', i);
        i++; const b = elem(); ws();
        if (s[i] !== ')') throw err('Im Paar fehlt „)“', i);
        i++; return tupE(a, b);
      }
      const m = s.slice(i).match(/^[^,{}()\s∅]+/);
      if (!m) throw err('Element erwartet', i);
      i += m[0].length;
      return atomE(m[0]);
    }
    function list(close) {
      const items = [];
      ws();
      if (close && s[i] === close) { i++; return items; }
      for (;;) {
        items.push(elem()); ws();
        if (s[i] === ',') { i++; continue; }
        if (close && s[i] === close) { i++; return items; }
        if (!close && i >= s.length) return items;
        if (i >= s.length) throw err(`„${close}“ fehlt`);
        if (!close || s[i] !== close) continue; // Leerzeichen als Trenner
      }
    }
    if (!s || s === '∅' || s === '{}') return [];
    if (s[0] === '{') {
      // ganze Eingabe in einer Klammer → deren Elemente
      let d = 0, end = -1;
      for (let j = 0; j < s.length; j++) { if (s[j] === '{') d++; else if (s[j] === '}' && --d === 0) { end = j; break; } }
      if (end === s.length - 1) { i = 1; return list('}'); }
    }
    return list(null);
  }

  function setTokenize(src) {
    const s = String(src == null ? '' : src), toks = [];
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      const push = (k, len, v) => { toks.push({ k, v, pos: i }); i += len; };
      if (c === '(' || c === ')') { push(c, 1); continue; }
      if (c === '∪' || c === '+') { push('U', 1); continue; }
      if (c === '∩' || c === '&') { push('I', 1); continue; }
      if (c === '∖' || c === '\\' || c === '-') { push('D', 1); continue; }
      if (c === '×' || c === '*') { push('X', 1); continue; }
      if (c === '∅') { push('L', 1, EMPTY); continue; }
      if (s.startsWith('𝒫', i)) { push('P', 2); continue; }
      if (c === '{') {
        let d = 0, j = i;
        for (; j < s.length; j++) { if (s[j] === '{') d++; else if (s[j] === '}' && --d === 0) break; }
        if (j >= s.length) throw err('„}“ fehlt', i);
        const v = mkSet(parseElems(s.slice(i, j + 1)));
        push('L', j + 1 - i, v); continue;
      }
      if (/[A-Z]/.test(c)) {
        const m = s.slice(i).match(/^[A-Z]\d*/)[0];
        if (m === 'P' && /^\s*\(/.test(s.slice(i + 1))) { push('P', 1); continue; }
        push('V', m.length, m); continue;
      }
      if (/[a-z]/.test(c)) {
        const w = s.slice(i).match(/^[a-z]+/)[0];
        const k = { u: 'U', cup: 'U', n: 'I', cap: 'I', x: 'X', times: 'X', setminus: 'D', minus: 'D' }[w];
        if (!k) throw err(`Unbekanntes Wort „${w}“ (Operatoren: u, n, \\, x, P(…))`, i);
        push(k, w.length); continue;
      }
      throw err(`Unbekanntes Zeichen „${c}“`, i);
    }
    return toks;
  }
  function setParse(src) {
    const toks = setTokenize(src);
    if (!toks.length) throw err('Bitte einen Ausdruck eingeben.');
    let p = 0;
    const is = (k) => toks[p] && toks[p].k === k;
    function expr() { let a = term(); while (is('U') || is('D')) { const op = toks[p++].k; a = { t: 'op', op, a, b: term() }; } return a; }
    function term() { let a = prod(); while (is('I')) { p++; a = { t: 'op', op: 'I', a, b: prod() }; } return a; }
    function prod() { let a = unary(); while (is('X')) { p++; a = { t: 'op', op: 'X', a, b: unary() }; } return a; }
    function unary() {
      const t = toks[p++];
      if (!t) throw err('Der Ausdruck ist unvollständig.');
      if (t.k === 'P') {
        if (!is('(')) throw err('Nach P fehlt „(“', t.pos);
        p++; const a = expr();
        if (!is(')')) throw err('„)“ fehlt', toks[p] ? toks[p].pos : null);
        p++; return { t: 'P', a };
      }
      if (t.k === '(') {
        const a = expr();
        if (!is(')')) throw err('„)“ fehlt', toks[p] ? toks[p].pos : null);
        p++; return a;
      }
      if (t.k === 'V') return { t: 'var', n: t.v };
      if (t.k === 'L') return { t: 'lit', v: t.v };
      throw err('Menge erwartet', t.pos);
    }
    const a = expr();
    if (p < toks.length) throw err('Unerwartetes Zeichen', toks[p].pos);
    return a;
  }
  const SPREC = { U: 1, D: 1, I: 2, X: 3 };
  const SOP_TEX = { U: '\\cup', I: '\\cap', D: '\\setminus', X: '\\times' };
  const SOP_TXT = { U: '∪', I: '∩', D: '∖', X: '×' };
  function setExprRender(a, T) {
    const R = (g) => setExprRender(g, T);
    if (a.t === 'var') return a.n.length > 1 ? (T ? `${a.n[0]}_{${a.n.slice(1)}}` : a.n) : a.n;
    if (a.t === 'lit') return T ? setTex(a.v) : setText(a.v);
    if (a.t === 'P') return (T ? '\\mathcal P(' : '𝒫(') + R(a.a) + ')';
    const side = (g, right) => {
      const x = R(g);
      if (g.t !== 'op') return x;
      const pg = SPREC[g.op], pf = SPREC[a.op];
      if (pg < pf || (right && pg === pf && !(g.op === a.op && (a.op === 'U' || a.op === 'I'))) || (!right && pg === pf && (a.op === 'X' || g.op !== a.op))) return `(${x})`;
      return x;
    };
    return `${side(a.a)} ${T ? SOP_TEX[a.op] : SOP_TXT[a.op]} ${side(a.b, true)}`;
  }
  const setExprTex = (a) => setExprRender(a, true);
  const setExprText = (a) => setExprRender(a, false);
  function setVars(a, acc = new Set()) {
    if (a.t === 'var') acc.add(a.n);
    else if (a.t === 'P') setVars(a.a, acc);
    else if (a.t === 'op') { setVars(a.a, acc); setVars(a.b, acc); }
    return acc;
  }
  /** Auswerten; steps sammelt alle Zwischenergebnisse (Postorder, ohne Doppelte). */
  function setEval(a, env, steps) {
    let v;
    if (a.t === 'var') { if (!env[a.n]) throw err(`Die Menge ${a.n} ist nicht definiert.`); return env[a.n]; }
    if (a.t === 'lit') return a.v;
    if (a.t === 'P') {
      const x = setEval(a.a, env, steps);
      if (x.items.length > 8) throw err('𝒫 von mehr als 8 Elementen wird zu groß (2^n Teilmengen).');
      const subs = [];
      for (let m = 0; m < 1 << x.items.length; m++) subs.push(mkSet(x.items.filter((_, i) => (m >> i) & 1)));
      v = mkSet(subs);
    } else {
      const x = setEval(a.a, env, steps), y = setEval(a.b, env, steps);
      const yk = new Set(y.items.map(key));
      if (a.op === 'U') v = mkSet([...x.items, ...y.items]);
      else if (a.op === 'I') v = mkSet(x.items.filter((e) => yk.has(key(e))));
      else if (a.op === 'D') v = mkSet(x.items.filter((e) => !yk.has(key(e))));
      else {
        if (x.items.length * y.items.length > 600) throw err('Das Produkt wird zu groß (über 600 Paare).');
        const ps = [];
        for (const e of x.items) for (const f of y.items) ps.push(tupE(e, f));
        v = mkSet(ps);
      }
    }
    if (steps && !steps.some((s) => setExprTex(s.ast) === setExprTex(a))) steps.push({ ast: a, val: v });
    return v;
  }
  const canBool = (a) => a.t === 'var' || (a.t === 'op' && a.op !== 'X' && canBool(a.a) && canBool(a.b));
  function boolEval(a, pat) {
    if (a.t === 'var') return !!pat[a.n];
    const x = boolEval(a.a, pat), y = boolEval(a.b, pat);
    return a.op === 'U' ? x || y : a.op === 'I' ? x && y : x && !y;
  }
  /** Identität zweier Mengenausdrücke prüfen. Ohne ×, 𝒫, Literale: vollständig über alle Zugehörigkeitsmuster. */
  function setIdentity(src1, src2) {
    const a1 = setParse(src1), a2 = setParse(src2);
    const vars = [...new Set([...setVars(a1), ...setVars(a2)])].sort(natCmp);
    if (vars.length > 5) throw err('Höchstens 5 verschiedene Mengen.');
    const one = mkSet([atomE(1)]);
    if (canBool(a1) && canBool(a2)) {
      for (let m = 0; m < 1 << vars.length; m++) {
        const pat = {}; vars.forEach((v, i) => { pat[v] = !!((m >> i) & 1); });
        if (boolEval(a1, pat) !== boolEval(a2, pat)) {
          const env = {}; vars.forEach((v) => { env[v] = pat[v] ? one : EMPTY; });
          return { equal: false, complete: true, vars, env, pat, v1: setEval(a1, env), v2: setEval(a2, env), a1, a2 };
        }
      }
      return { equal: true, complete: true, vars, a1, a2, patterns: 1 << vars.length };
    }
    const U = [atomE(1), atomE(2)];
    const subs = [EMPTY, mkSet([U[0]]), mkSet([U[1]]), mkSet(U)];
    const total = Math.pow(4, vars.length);
    for (let m = 0; m < total; m++) {
      const env = {}; let r = m;
      vars.forEach((v) => { env[v] = subs[r % 4]; r = Math.floor(r / 4); });
      const v1 = setEval(a1, env), v2 = setEval(a2, env);
      if (key(v1) !== key(v2)) return { equal: false, complete: false, vars, env, v1, v2, a1, a2 };
    }
    return { equal: true, complete: false, vars, a1, a2, patterns: total };
  }
  /** Venn-Geometrie für 2 oder 3 Mengen, mit Etikettenpunkt je Bereich (Bitmuster: Bit i = in Kreis i). */
  function vennLayout(k) {
    const W = 340, H = k === 3 ? 250 : 210;
    const circles = k === 3
      ? [{ cx: 138, cy: 98, r: 66 }, { cx: 202, cy: 98, r: 66 }, { cx: 170, cy: 154, r: 66 }]
      : [{ cx: 136, cy: 105, r: 74 }, { cx: 204, cy: 105, r: 74 }];
    const acc = {};
    for (let x = 14; x < W - 14; x += 3) for (let y = 14; y < H - 14; y += 3) {
      let p = 0;
      circles.forEach((c, i) => { if ((x - c.cx) ** 2 + (y - c.cy) ** 2 < c.r * c.r) p |= 1 << i; });
      (acc[p] ||= []).push([x, y]);
    }
    const regions = [];
    for (let p = 1; p < 1 << k; p++) {
      const pts = acc[p] || [];
      const mx = pts.reduce((s, q) => s + q[0], 0) / pts.length, my = pts.reduce((s, q) => s + q[1], 0) / pts.length;
      let best = pts[0];
      for (const q of pts) if ((q[0] - mx) ** 2 + (q[1] - my) ** 2 < (best[0] - mx) ** 2 + (best[1] - my) ** 2) best = q;
      regions.push({ p, x: best[0], y: best[1] });
    }
    regions.push({ p: 0, x: 22, y: H - 22 });
    return { W, H, circles, regions };
  }

  // ---------------------------------------------------------------------
  // 3 · Relationen, Äquivalenzrelationen, Partitionen (2.1–2.3, 2.5.14)
  // ---------------------------------------------------------------------
  const elemList = (src) => uniq(parseElems(src).map(elemText));
  function parsePairs(src) {
    const s = String(src == null ? '' : src), out = [];
    const re = /\(\s*([^,()\s]+)\s*,\s*([^,()\s]+)\s*\)/g;
    let m, last = 0, rest = '';
    while ((m = re.exec(s))) { rest += s.slice(last, m.index); out.push([m[1], m[2]]); last = re.lastIndex; }
    rest += s.slice(last);
    if (/[^\s,;{}∅]/.test(rest)) throw err('Paare bitte als (x,y) schreiben, getrennt durch Kommas. Nicht verstanden: „' + rest.replace(/[\s,;{}∅]+/g, ' ').trim().slice(0, 24) + '“');
    const seen = new Set();
    return out.filter(([x, y]) => { const k = x + '\u0001' + y; if (seen.has(k)) return false; seen.add(k); return true; });
  }
  const pairsText = (ps) => (ps.length ? ps.map(([x, y]) => `(${x},${y})`).join(', ') : '∅');
  const REL_TEMPLATES = [
    ['mod', 'Kongruenz ≡ (mod m)'], ['le', 'Ordnung ≤'], ['lt', 'echt kleiner <'], ['div', 'Teilbarkeit x ∣ y'], ['diag', 'Gleichheit (Diagonale Δ)'],
    ['all', 'Allrelation M × M'], ['r1ur2', 'R₁ ∪ R₂ (Gegenbeispiel zu 2.2.6)'], ['r1nr2', 'R₁ ∩ R₂ (2.2.6)'], ['empty', 'leere Relation'],
  ];
  /** Vorlage → {M, pairs}. Für r1ur2/r1nr2 wird M = {1,2,3} gesetzt (wie im Stoff). */
  function relTemplate(kind, M, m) {
    if (kind === 'r1ur2' || kind === 'r1nr2') {
      const D = [['1', '1'], ['2', '2'], ['3', '3']];
      const R1 = D.concat([['1', '2'], ['2', '1']]), R2 = D.concat([['2', '3'], ['3', '2']]);
      const k2 = new Set(R2.map((p) => p.join(',')));
      return { M: ['1', '2', '3'], pairs: kind === 'r1nr2' ? R1.filter((p) => k2.has(p.join(','))) : uniq(R1.concat(R2).map((p) => p.join(','))).map((s) => s.split(',')) };
    }
    const ints = M.map(Number);
    const numeric = ['mod', 'le', 'lt', 'div'].includes(kind);
    if (numeric && ints.some((x, i) => !Number.isInteger(x) || String(x) !== M[i])) throw err('Diese Vorlage braucht ganze Zahlen in M.');
    const test = {
      mod: (x, y) => { if (!(m >= 1)) throw err('m muss ≥ 1 sein.'); return (x - y) % m === 0; },
      le: (x, y) => x <= y, lt: (x, y) => x < y,
      div: (x, y) => (x === 0 ? y === 0 : y % x === 0),
      diag: (x, y, i, j) => i === j, all: () => true, empty: () => false,
    }[kind];
    if (!test) throw err('Unbekannte Vorlage.');
    const pairs = [];
    M.forEach((x, i) => M.forEach((y, j) => { if (test(ints[i], ints[j], i, j)) pairs.push([x, y]); }));
    return { M: M.slice(), pairs };
  }
  function relAnalyze(M, pairs) {
    const inM = new Set(M);
    const outside = pairs.filter(([x, y]) => !inM.has(x) || !inM.has(y));
    if (outside.length) throw err(`Nicht in M × M: ${pairsText(outside.slice(0, 4))}${outside.length > 4 ? ' …' : ''}. Ergänze M oder korrigiere die Paare.`);
    const has = new Set(pairs.map(([x, y]) => x + '\u0001' + y));
    const R = (x, y) => has.has(x + '\u0001' + y);
    let refl = null, sym = null, trans = null, anti = null;
    for (const x of M) if (!R(x, x)) { refl = x; break; }
    for (const [x, y] of pairs) if (!R(y, x)) { sym = [x, y]; break; }
    outer: for (const [x, y] of pairs) for (const z of M) if (R(y, z) && !R(x, z)) { trans = [x, y, z]; break outer; }
    for (const [x, y] of pairs) if (x !== y && R(y, x)) { anti = [x, y]; break; }
    const classes = M.map((x) => M.filter((y) => R(x, y)));
    const factor = [];
    for (const c of classes) if (!factor.some((b) => b.join('\u0001') === c.join('\u0001'))) factor.push(c);
    return { M, pairs, R, refl, sym, trans, anti, isEq: !refl && !sym && !trans, isPO: !refl && !anti && !trans, classes, factor, par: parCheck(M, factor) };
  }
  /** (Par1)–(Par3) für eine Familie Q von Teilmengen von M. */
  function parCheck(M, Q) {
    const sameSet = (A, B) => A.length === B.length && A.every((x) => B.includes(x));
    let par1 = null, par2 = null, par3 = null, extra = null;
    for (const x of M) if (!Q.some((A) => A.includes(x))) { par1 = x; break; }
    outer: for (let i = 0; i < Q.length; i++) for (let j = i + 1; j < Q.length; j++) {
      if (sameSet(Q[i], Q[j])) continue;
      const com = Q[i].filter((x) => Q[j].includes(x));
      if (com.length) { par2 = { A: Q[i], B: Q[j], com }; break outer; }
    }
    par3 = Q.findIndex((A) => !A.length);
    if (par3 < 0) par3 = null;
    const inM = new Set(M);
    for (const A of Q) for (const x of A) if (!inM.has(x)) { extra = x; break; }
    return { par1, par2, par3, extra, ok: par1 == null && !par2 && par3 == null && extra == null };
  }
  function parseBlocks(src) {
    const es = parseElems(src);
    return es.map((e) => { if (e.t !== 's') throw err('Blöcke bitte als Mengen schreiben, z. B. {1,2},{3}.'); return uniq(e.items.map(elemText)); });
  }
  /** R_Q = {(x,y) : ∃A ∈ Q: x ∈ A ∧ y ∈ A} (Satz 2.3.3 (2)). */
  function partitionRel(M, Q) {
    const pairs = [];
    for (const x of M) for (const y of M) if (Q.some((A) => A.includes(x) && A.includes(y))) pairs.push([x, y]);
    return pairs;
  }
  /** Alle Partitionen von {1,…,n} (restricted growth strings). */
  function setPartitions(n) {
    if (n < 0 || n > 8) throw err('n zwischen 0 und 8.');
    const out = [], a = [];
    (function rec(i, max) {
      if (i === n) { const bl = []; a.forEach((b, k) => { (bl[b] ||= []).push(k + 1); }); out.push(bl); return; }
      for (let v = 0; v <= max + 1; v++) { a[i] = v; rec(i + 1, Math.max(max, v)); }
    })(0, -1);
    return out;
  }
  function bell(n) { let row = [1]; for (let i = 0; i < n; i++) { const nr = [row[row.length - 1]]; for (const x of row) nr.push(nr[nr.length - 1] + x); row = nr; } return row[0]; }
  function stirling2(n, k) { if (n === 0 && k === 0) return 1; if (n === 0 || k === 0) return 0; return k * stirling2(n - 1, k) + stirling2(n - 1, k - 1); }

  // ---------------------------------------------------------------------
  // 4 · Funktionen (2.4, 2.5)
  // ---------------------------------------------------------------------
  function parseFunc(src) {
    const s = String(src == null ? '' : src), out = [];
    const re = /\(\s*([^,()\s]+)\s*,\s*([^,()\s]+)\s*\)|([^,;\s()]+?)\s*(?:->|↦|→|=>)\s*([^,;\s()]+)/g;
    let m, last = 0, rest = '';
    while ((m = re.exec(s))) { rest += s.slice(last, m.index); out.push(m[1] != null ? [m[1], m[2]] : [m[3], m[4]]); last = re.lastIndex; }
    rest += s.slice(last);
    if (/[^\s,;{}]/.test(rest)) throw err('Wertetabelle als 1->a, 2->b oder Paare (1,a), (2,b). Nicht verstanden: „' + rest.replace(/[\s,;{}]+/g, ' ').trim().slice(0, 24) + '“');
    return out;
  }
  function funAnalyze(M, N, pairs) {
    const inM = new Set(M), inN = new Set(N);
    const outside = pairs.filter(([x, y]) => !inM.has(x) || !inN.has(y));
    const vals = new Map();
    for (const [x, y] of pairs) { if (!vals.has(x)) vals.set(x, []); if (!vals.get(x).includes(y)) vals.get(x).push(y); }
    const fun1 = M.filter((x) => !vals.has(x));
    const fun2 = M.filter((x) => vals.has(x) && vals.get(x).length > 1).map((x) => [x, vals.get(x)]);
    const r = { M, N, pairs, outside, fun1, fun2, isFun: !outside.length && !fun1.length && !fun2.length };
    if (!r.isFun) return r;
    const f = new Map(M.map((x) => [x, vals.get(x)[0]]));
    const pre = new Map(N.map((y) => [y, M.filter((x) => f.get(x) === y)]));
    const image = N.filter((y) => pre.get(y).length);
    const injW = N.find((y) => pre.get(y).length > 1);
    const surjW = N.find((y) => !pre.get(y).length);
    Object.assign(r, { f, pre, image, inj: injW == null, surj: surjW == null, injW: injW == null ? null : [pre.get(injW)[0], pre.get(injW)[1], injW], surjW });
    r.bij = r.inj && r.surj;
    // Linksinverse wie im Beweis von 2.5.10 (1): auf f(M) die inverse Relation, sonst konstant x0
    if (r.inj && M.length) {
      const x0 = M[0];
      r.left = { x0, g: new Map(N.map((y) => [y, pre.get(y).length ? pre.get(y)[0] : x0])) };
      r.leftCount = Math.pow(M.length, N.length - image.length);
    } else r.leftCount = r.inj && !N.length ? 1 : 0;
    // Rechtsinverse wie im Beweis von 2.5.10 (2): aus jedem f⁻¹({y}) ein Element wählen
    if (r.surj) {
      r.right = { g: new Map(N.map((y) => [y, pre.get(y)[0]])) };
      r.rightCount = N.reduce((s, y) => s * pre.get(y).length, 1);
    } else r.rightCount = 0;
    return r;
  }
  const funImage = (f, A) => uniq(A.filter((x) => f.has(x)).map((x) => f.get(x)));
  const funPre = (f, M, B) => M.filter((x) => B.includes(f.get(x)));
  function funCompose(f, g, M) {
    const h = new Map();
    for (const x of M) { const y = f.get(x); if (!g.has(y)) throw err(`g ist bei f(${x}) = ${y} nicht definiert.`); h.set(x, g.get(y)); }
    return h;
  }
  const mapText = (f) => [...f].map(([x, y]) => `${x}↦${y}`).join(', ');
  function randomFunTask(rnd = Math.random) {
    const m = 2 + Math.floor(rnd() * 3), n = 2 + Math.floor(rnd() * 3);
    const M = Array.from({ length: m }, (_, i) => String(i + 1)), N = 'abcd'.slice(0, n).split('');
    let pairs;
    const mode = Math.floor(rnd() * 3);
    if (mode === 0 && m <= n) { const ys = N.slice().sort(() => rnd() - 0.5); pairs = M.map((x, i) => [x, ys[i]]); }
    else if (mode === 1 && m >= n) { const ys = N.concat(Array.from({ length: m - n }, () => N[Math.floor(rnd() * n)])).sort(() => rnd() - 0.5); pairs = M.map((x, i) => [x, ys[i]]); }
    else pairs = M.map((x) => [x, N[Math.floor(rnd() * n)]]);
    return { M, N, pairs };
  }

  // ---------------------------------------------------------------------
  // 5 · Induktion (3.1.6, 3.3.7–3.3.9): sicherer Parser, exakte Brüche (BigInt), kein eval
  // ---------------------------------------------------------------------
  const babs = (a) => (a < 0n ? -a : a);
  const bgcd = (a, b) => { a = babs(a); b = babs(b); while (b) [a, b] = [b, a % b]; return a; };
  function Qn(n, d = 1n) {
    if (d === 0n) throw err('Division durch 0.');
    if (d < 0n) { n = -n; d = -d; }
    const g = bgcd(n, d) || 1n;
    if (babs(n).toString().length > 4000) throw err('Zahl zu groß (über 4000 Stellen).');
    return { n: n / g, d: d / g };
  }
  const qadd = (a, b) => Qn(a.n * b.d + b.n * a.d, a.d * b.d), qsub = (a, b) => Qn(a.n * b.d - b.n * a.d, a.d * b.d);
  const qmul = (a, b) => Qn(a.n * b.n, a.d * b.d), qdiv = (a, b) => Qn(a.n * b.d, a.d * b.n);
  const qcmp = (a, b) => { const x = a.n * b.d - b.n * a.d; return x < 0n ? -1 : x > 0n ? 1 : 0; };
  const qstr = (a) => (a.d === 1n ? String(a.n) : `${a.n}/${a.d}`);
  const qint = (a, what) => { if (a.d !== 1n) throw err(`${what} muss ganzzahlig sein.`); return a.n; };
  function qpow(a, e) {
    const k = qint(e, 'Der Exponent');
    if (babs(k) > 20000n) throw err('Exponent zu groß.');
    const E = babs(k);
    if (babs(a.n) > 1n && E * BigInt(babs(a.n).toString().length) > 4000n) throw err('Zahl zu groß (über 4000 Stellen).');
    const r = Qn(a.n ** E, a.d ** E);
    return k < 0n ? qdiv(Qn(1n), r) : r;
  }
  const IND_FUN = { sum: 4, prod: 4, fact: 1, fib: 1, binom: 2, abs: 1 };
  const CMP_I = [['<=', '<='], ['>=', '>='], ['!=', '!='], ['==', '='], ['≤', '<='], ['≥', '>='], ['≠', '!='], ['<', '<'], ['>', '>'], ['=', '=']];
  function iTokenize(src) {
    const s = String(src == null ? '' : src), out = [];
    let i = 0;
    outer: while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      let m = s.slice(i).match(/^\d+/);
      if (m) { out.push({ k: 'num', v: BigInt(m[0]), pos: i }); i += m[0].length; continue; }
      m = s.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/);
      if (m) { out.push({ k: 'id', v: m[0], pos: i }); i += m[0].length; continue; }
      for (const [t, op] of CMP_I) if (s.startsWith(t, i)) { out.push({ k: 'cmp', v: op, pos: i }); i += t.length; continue outer; }
      if ('+-*/^(),!·⋅'.includes(c)) { out.push({ k: c === '·' || c === '⋅' ? '*' : c, pos: i }); i++; continue; }
      throw err(`Unbekanntes Zeichen „${c}“`, i);
    }
    return out;
  }
  function iParse(src, needCmp = true) {
    const toks = iTokenize(src);
    let p = 0;
    const is = (k) => toks[p] && toks[p].k === k;
    const need = (k, what) => { if (!is(k)) throw err(`${what} erwartet`, toks[p] ? toks[p].pos : null); return toks[p++]; };
    function expr() { let a = term(); while (is('+') || is('-')) { const op = toks[p++].k; a = { t: 'bin', op, a, b: term() }; } return a; }
    function term() {
      let a = unary();
      for (;;) {
        if (is('*') || is('/')) { const op = toks[p++].k; a = { t: 'bin', op, a, b: unary() }; }
        else if (is('num') || is('id') || is('(')) a = { t: 'bin', op: '*', a, b: power(), imp: true };
        else return a;
      }
    }
    function unary() { if (is('-')) { p++; return { t: 'neg', a: unary() }; } if (is('+')) { p++; return unary(); } return power(); }
    function power() { const b = postfix(); if (is('^')) { p++; return { t: 'bin', op: '^', a: b, b: unary() }; } return b; }
    function postfix() { let a = primary(); while (is('!')) { p++; a = { t: 'call', f: 'fact', args: [a] }; } return a; }
    function primary() {
      const t = toks[p++];
      if (!t) throw err('Ausdruck unvollständig.');
      if (t.k === 'num') return { t: 'num', v: t.v };
      if (t.k === '(') { const a = expr(); need(')', '„)“'); return a; }
      if (t.k === 'id') {
        if (IND_FUN[t.v] != null && is('(')) {
          p++; const args = [expr()];
          while (is(',')) { p++; args.push(expr()); }
          need(')', '„)“');
          if (args.length !== IND_FUN[t.v]) throw err(`${t.v} braucht ${IND_FUN[t.v]} Argumente, z. B. ${t.v === 'sum' ? 'sum(k,0,n,k^2)' : t.v === 'binom' ? 'binom(n,k)' : t.v + '(n)'}`, t.pos);
          if ((t.v === 'sum' || t.v === 'prod') && args[0].t !== 'var') throw err(`Das erste Argument von ${t.v} ist die Laufvariable, z. B. k.`, t.pos);
          return { t: 'call', f: t.v, args };
        }
        return { t: 'var', n: t.v };
      }
      throw err('Zahl, Variable oder „(“ erwartet', t.pos);
    }
    const L = expr();
    let res = L;
    if (is('cmp')) { const op = toks[p++].v; res = { t: 'cmp', op, a: L, b: expr() }; }
    else if (needCmp) throw err('Die Behauptung braucht einen Vergleich: =, <, >, <=, >= oder !=.');
    if (p < toks.length) throw err('Unerwartetes Zeichen', toks[p].pos);
    return res;
  }
  function iEval(a, env) {
    switch (a.t) {
      case 'num': return Qn(a.v);
      case 'par': return iEval(a.a, env);
      case 'var': if (!(a.n in env)) throw err(`Unbekannte Variable „${a.n}“ (nur n und Laufvariablen).`); return env[a.n];
      case 'neg': return qsub(Qn(0n), iEval(a.a, env));
      case 'bin': {
        const x = iEval(a.a, env), y = iEval(a.b, env);
        return a.op === '+' ? qadd(x, y) : a.op === '-' ? qsub(x, y) : a.op === '*' ? qmul(x, y) : a.op === '/' ? qdiv(x, y) : qpow(x, y);
      }
      case 'call': {
        const v = (i) => iEval(a.args[i], env);
        if (a.f === 'sum' || a.f === 'prod') {
          const lo = qint(v(1), 'Die untere Grenze'), hi = qint(v(2), 'Die obere Grenze');
          if (hi - lo > 20000n) throw err('Zu viele Summanden.');
          let acc = Qn(a.f === 'sum' ? 0n : 1n);
          for (let k = lo; k <= hi; k++) { const e = Object.assign({}, env, { [a.args[0].n]: Qn(k) }); acc = a.f === 'sum' ? qadd(acc, iEval(a.args[3], e)) : qmul(acc, iEval(a.args[3], e)); }
          return acc;
        }
        if (a.f === 'abs') { const x = v(0); return x.n < 0n ? Qn(-x.n, x.d) : x; }
        if (a.f === 'binom') {
          const n = qint(v(0), 'n in binom'), k = qint(v(1), 'k in binom');
          if (k < 0n || k > n) return Qn(0n);
          let r = 1n; for (let i = 0n; i < k; i++) r = (r * (n - i)) / (i + 1n);
          return Qn(r);
        }
        const x = qint(v(0), `Das Argument von ${a.f}`);
        if (x < 0n) throw err(`${a.f} ist nur für natürliche Zahlen definiert.`);
        if (a.f === 'fact') { if (x > 1500n) throw err('Fakultät zu groß.'); let r = 1n; for (let i = 2n; i <= x; i++) r *= i; return Qn(r); }
        if (x > 15000n) throw err('Fibonacci-Index zu groß.');
        let f0 = 0n, f1 = 1n; for (let i = 0n; i < x; i++) [f0, f1] = [f1, f0 + f1];
        return Qn(f0);
      }
      case 'cmp': {
        const c = qcmp(iEval(a.a, env), iEval(a.b, env));
        return { '<': c < 0, '<=': c <= 0, '>': c > 0, '>=': c >= 0, '=': c === 0, '!=': c !== 0 }[a.op];
      }
    }
    throw err('Interner Fehler.');
  }
  const IP = (a) => (a.t === 'bin' ? { '+': 1, '-': 1, '*': 2, '/': 3, '^': 4 }[a.op] : a.t === 'neg' ? 1.5 : a.t === 'cmp' ? 0 : 5);
  const I_OP_TEX = { '<': '<', '<=': '\\le', '>': '>', '>=': '\\ge', '=': '=', '!=': '\\ne' };
  function iTex(a) {
    const P = (x, cond) => (cond ? `\\left(${iTex(x)}\\right)` : iTex(x));
    switch (a.t) {
      case 'num': return String(a.v);
      case 'par': return `\\left(${iTex(a.a)}\\right)`;
      case 'var': return a.n.length > 1 ? `\\mathrm{${a.n}}` : a.n;
      case 'neg': return '-' + P(a.a, IP(a.a) <= 1.5);
      case 'cmp': return `${iTex(a.a)} ${I_OP_TEX[a.op]} ${iTex(a.b)}`;
      case 'bin':
        if (a.op === '+') return `${iTex(a.a)} + ${P(a.b, a.b.t === 'neg')}`;
        if (a.op === '-') return `${iTex(a.a)} - ${P(a.b, IP(a.b) <= 1.5)}`;
        if (a.op === '/') return `\\frac{${iTex(a.a)}}{${iTex(a.b)}}`;
        if (a.op === '^') return `${P(a.a, IP(a.a) < 5 || (a.a.t === 'num' && a.a.v < 0n) || (a.a.t === 'call' && a.a.f === 'fact'))}^{${iTex(a.b)}}`;
        {
          const L = P(a.a, IP(a.a) < 2 || a.a.t === 'neg'), R = P(a.b, IP(a.b) < 2 || a.b.t === 'neg');
          const juxt = a.a.t === 'num' && (a.b.t === 'var' || (IP(a.b) < 2 && a.b.t !== 'neg') || (a.b.t === 'call' && a.b.f !== 'fact'));
          return juxt ? `${L}${R}` : `${L} \\cdot ${R}`;
        }
      case 'call': {
        const [x, y, z, w] = a.args;
        if (a.f === 'sum' || a.f === 'prod') return `\\${a.f}_{${iTex(x)}=${iTex(y)}}^{${iTex(z)}} ${P(w, IP(w) <= 1.5)}`;
        if (a.f === 'fact') return `${P(x, IP(x) < 5 || x.t === 'call')}!`;
        if (a.f === 'fib') return `F_{${iTex(x)}}`;
        if (a.f === 'binom') return `\\binom{${iTex(x)}}{${iTex(y)}}`;
        return `\\lvert ${iTex(x)} \\rvert`;
      }
    }
    return '?';
  }
  function iSubst(a, name, rep) {
    switch (a.t) {
      case 'var': return a.n === name ? rep : a;
      case 'num': return a;
      case 'neg': return { t: 'neg', a: iSubst(a.a, name, rep) };
      case 'par': return { t: 'par', a: iSubst(a.a, name, rep) };
      case 'bin': case 'cmp': {
        const r = Object.assign({}, a, { a: iSubst(a.a, name, rep), b: iSubst(a.b, name, rep) });
        // (n + a) + b → n + (a+b), damit A(n+1) lesbar bleibt
        if (r.t === 'bin' && r.op === '+' && r.b.t === 'num' && r.a.t === 'bin' && r.a.op === '+' && r.a.b.t === 'num') return { t: 'bin', op: '+', a: r.a.a, b: iNum(r.a.b.v + r.b.v) };
        return r;
      }
      case 'call': {
        const bound = (a.f === 'sum' || a.f === 'prod') && a.args[0].n === name;
        return { t: 'call', f: a.f, args: a.args.map((x, i) => (bound && (i === 0 || i === 3) ? x : iSubst(x, name, rep))) };
      }
    }
    return a;
  }
  const iNum = (k) => ({ t: 'num', v: BigInt(k) });
  const nPlus = (k) => ({ t: 'bin', op: '+', a: { t: 'var', n: 'n' }, b: iNum(k) });
  const isVarN = (a) => a && a.t === 'var' && a.n === 'n';
  const usesVar = (a, v) => (a.t === 'var' ? a.n === v : a.t === 'num' ? false : a.t === 'neg' || a.t === 'par' ? usesVar(a.a, v) : a.t === 'call' ? a.args.some((x) => usesVar(x, v)) : usesVar(a.a, v) || usesVar(a.b, v));
  /** Prüft A(n) für n = 0..N und liefert Tabelle, kleinsten Startwert, Stellen an denen der Schritt scheitert. */
  function indCheck(src, N) {
    const claim = typeof src === 'string' ? iParse(src) : src;
    if (claim.t !== 'cmp') throw err('Die Behauptung braucht einen Vergleich.');
    const rows = [];
    for (let n = 0; n <= N; n++) {
      const env = { n: Qn(BigInt(n)) };
      try { const L = iEval(claim.a, env), R = iEval(claim.b, env); rows.push({ n, L, R, ok: iEval(claim, env) }); } catch (e) { rows.push({ n, ok: false, err: e.message }); }
    }
    let start = null;
    if (rows[N].ok) { start = N; while (start > 0 && rows[start - 1].ok) start--; }
    const stepFails = rows.filter((r, i) => i < N && r.ok && !rows[i + 1].ok).map((r) => r.n);
    const trap = start != null && start > 0 && rows.slice(0, start).some((r) => r.ok);
    return { claim, rows, start, stepFails, trap, N };
  }
  /** Prüft eine Hilfsungleichung/-gleichung (AST) für n = from..N; liefert ab wann sie (bis N) gilt. */
  function holdsFrom(c, from, N) {
    const ok = [];
    for (let n = from; n <= N; n++) { try { ok.push(iEval(c, { n: Qn(BigInt(n)) })); } catch (e) { ok.push(false); } }
    if (!ok[ok.length - 1]) return null;
    let i = ok.length - 1; while (i > 0 && ok[i - 1]) i--;
    return from + i;
  }
  /** Beweisgerüst IA/IV/IS; liefert TeX-Bausteine und eine Hilfsaussage, die am Ende noch zu zeigen ist. */
  function indSkeleton(claim, n0, N) {
    const at = (k) => iSubst(claim, 'n', typeof k === 'number' ? iNum(k) : k);
    const L = claim.a, R = claim.b, op = claim.op;
    const sk = { n0, An: iTex(claim), An1: iTex(at(nPlus(1))), IA: [], kind: 'generic' };
    const val = (k) => { const e = { n: Qn(BigInt(k)) }; return [qstr(iEval(L, e)), qstr(iEval(R, e))]; };
    const ia = (k) => { const [l, r] = val(k); sk.IA.push({ tex: iTex(at(k)), l, r, ok: iEval(at(k), {}) }); };
    ia(n0);
    const weak = { '<': '<=', '<=': '<=', '>': '>=', '>=': '>=', '=': '=', '!=': '!=' }[op];
    const Rn = R, Rn1 = iSubst(R, 'n', nPlus(1));
    const iv = `\\overset{\\text{IV}}{${I_OP_TEX[op]}}`;
    if (L.t === 'call' && (L.f === 'sum' || L.f === 'prod') && isVarN(L.args[2]) && !usesVar(L.args[1], 'n') && L.args[0].n !== 'n') {
      const S = L.f === 'sum', t0 = iSubst(L.args[3], L.args[0].n, nPlus(1)), term = IP(t0) <= (S ? 1.5 : 2) ? { t: 'par', a: t0 } : t0;
      const comb = { t: 'bin', op: S ? '+' : '*', a: Rn, b: term };
      sk.kind = L.f;
      sk.chain = `${iTex(iSubst(L, 'n', nPlus(1)))} = ${iTex({ t: 'bin', op: S ? '+' : '*', a: L, b: term })} ${iv} ${iTex(comb)}`;
      if (!S && op !== '=') { sk.kind = 'generic'; delete sk.chain; } else {
        sk.rest = { t: 'cmp', op: weak, a: comb, b: Rn1 };
        sk.restNote = S ? 'Rechte Seite von A(n) plus neuer Summand' : 'Rechte Seite von A(n) mal neuer Faktor';
      }
    } else if (L.t === 'call' && L.f === 'fib' && isVarN(L.args[0])) {
      sk.kind = 'fib'; ia(n0 + 1);
      const R2 = iSubst(R, 'n', nPlus(2)), sumR = { t: 'bin', op: '+', a: Rn1, b: Rn };
      sk.An1 = iTex(at(nPlus(2)));
      sk.chain = `F_{n+2} = F_{n+1} + F_{n} ${iv} ${iTex(sumR)}`;
      sk.rest = { t: 'cmp', op: weak, a: sumR, b: R2 };
      sk.restNote = 'Summe der rechten Seiten für n+1 und n';
    } else if (op !== '=' && op !== '!=') {
      // Faktor q mit L(n+1) = q · L(n): Konstante oder (n+1)
      const L1 = iSubst(L, 'n', nPlus(1));
      const cands = [];
      try {
        const e0 = { n: Qn(BigInt(n0)) }, q0 = qdiv(iEval(L1, e0), iEval(L, e0));
        if (q0.d === 1n && q0.n > 0n) cands.push(iNum(q0.n));
      } catch (e) { /* L(n0) = 0 */ }
      cands.push(nPlus(1));
      for (const q of cands) {
        let good = true;
        for (let n = n0; n <= N && good; n++) {
          try { const e = { n: Qn(BigInt(n)) }; good = qcmp(iEval(L1, e), qmul(iEval(q, e), iEval(L, e))) === 0 && qcmp(iEval(q, e), Qn(0n)) > 0; } catch (x) { good = false; }
        }
        if (!good) continue;
        sk.kind = 'faktor';
        const qL = { t: 'bin', op: '*', a: q, b: L }, qR = { t: 'bin', op: '*', a: q, b: Rn };
        sk.chain = `${iTex(L1)} = ${iTex(qL)} ${iv} ${iTex(qR)}`;
        sk.rest = { t: 'cmp', op: weak, a: qR, b: Rn1 };
        sk.restNote = `Faktor ${iTex(q)} ist positiv, darum bleibt die Richtung erhalten`;
        break;
      }
    }
    if (sk.rest) { sk.restTex = iTex(sk.rest); sk.restFrom = holdsFrom(sk.rest, 0, Math.max(N, n0 + 10)); }
    return sk;
  }
  const IND_EXAMPLES = [
    ['Gauß', 'sum(k,0,n,k) = n*(n+1)/2'], ['Startwert', '2^n > n^2'], ['zwei Anfangswerte', 'fib(n) < 2^n'], ['Quadratsumme', 'sum(k,0,n,k^2) = n*(n+1)*(2n+1)/6'],
    ['geometrisch', 'sum(k,0,n,2^k) = 2^(n+1) - 1'], ['Fakultät', 'fact(n) > 2^n'], ['Bernoulli', '3^n >= 1 + 2n'], ['ungerade Zahlen', 'sum(k,1,n,2k-1) = n^2'],
    ['Produkt', 'prod(k,1,n,1+1/k) = n+1'], ['falsch!', 'sum(k,0,n,k) = n^2 - n + 1'],
  ];

  // ---------------------------------------------------------------------
  // 7 · Schubfach & Zählen (3.4)
  // ---------------------------------------------------------------------
  function pigeon(m, n, vals) {
    const loads = Array.from({ length: n }, () => []);
    vals.forEach((v, i) => { if (!(v >= 0 && v < n)) throw err(`Wert ${v} liegt nicht in M_${n}.`); loads[v].push(i); });
    const first = loads.find((l) => l.length > 1);
    return { loads, collision: first ? [first[0], first[1], vals[first[0]]] : null, ceil: n ? Math.ceil(m / n) : null, maxLoad: Math.max(0, ...loads.map((l) => l.length)) };
  }
  function permutations(n) {
    if (n === 0) return [[]];
    const out = [];
    for (const p of permutations(n - 1)) for (let i = 0; i <= p.length; i++) out.push(p.slice(0, i).concat([n - 1], p.slice(i)));
    return out.sort((a, b) => a.join() < b.join() ? -1 : 1);
  }
  /** σ = τ_{a1,b1} ∘ … ∘ τ_{ak,bk}, gebaut wie im Beweis von 3.4.5: g = τ_{σ(i),i} ∘ σ fixiert i. */
  function transpositions(s) {
    let cur = s.slice();
    const ts = [];
    for (let i = s.length - 1; i >= 0; i--) {
      const a = cur[i];
      if (a !== i) { ts.push([Math.min(a, i), Math.max(a, i)]); cur = cur.map((v) => (v === a ? i : v === i ? a : v)); }
    }
    return ts;
  }
  function composeTrans(ts, n) {
    let f = Array.from({ length: n }, (_, i) => i);
    for (let k = ts.length - 1; k >= 0; k--) { const [a, b] = ts[k]; f = f.map((v) => (v === a ? b : v === b ? a : v)); }
    return f;
  }
  const factN = (n) => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
  function selfMapCheck(vals) {
    const n = vals.length;
    if (vals.some((v) => !(Number.isInteger(v) && v >= 0 && v < n))) throw err(`Alle Werte müssen in M_${n} = {0,…,${n - 1}} liegen.`);
    const seen = new Map(); let dup = null;
    vals.forEach((v, i) => { if (seen.has(v) && !dup) dup = [seen.get(v), i, v]; seen.set(v, i); });
    const miss = []; for (let y = 0; y < n; y++) if (!seen.has(y)) miss.push(y);
    return { n, inj: !dup, surj: !miss.length, dup, miss };
  }

  // ---------------------------------------------------------------------
  // 8 · Primzahlen (3.5)
  // ---------------------------------------------------------------------
  const MAXN = 1e12;
  function largestDivisorLeSqrt(n) { for (let d = Math.floor(Math.sqrt(n)); d >= 2; d--) if (n % d === 0) return d; return null; }
  /** Rekursionsbaum wie im Beweis von 3.5.3: prim → Blatt, sonst n = a · b mit 1 < a, b < n. */
  function factorTree(n) {
    if (!Number.isSafeInteger(n) || n < 2 || n > MAXN) throw err('Bitte eine ganze Zahl von 2 bis 10^12.');
    const a = largestDivisorLeSqrt(n);
    if (!a) return { n, prime: true };
    return { n, a, b: n / a, kids: [factorTree(a), factorTree(n / a)] };
  }
  const treeLeaves = (t) => (t.prime ? [t.n] : t.kids.flatMap(treeLeaves));
  const isPrime = (n) => Number.isSafeInteger(n) && n >= 2 && n <= MAXN && !largestDivisorLeSqrt(n);
  function powTex(ps) { const c = new Map(); ps.slice().sort((a, b) => a - b).forEach((p) => c.set(p, (c.get(p) || 0) + 1)); return [...c].map(([p, k]) => (k > 1 ? `${p}^{${k}}` : `${p}`)).join(' \\cdot '); }
  function dividesInfo(m, n) {
    if (!Number.isSafeInteger(m) || !Number.isSafeInteger(n) || m < 1 || n < 1) throw err('3.5.1: m und n aus ℕ ∖ {0}.');
    return { m, n, divides: n % m === 0, l: Math.floor(n / m), r: n % m };
  }
  /** Euklid (3.5.4): n = 1 + p_1⋯p_N, Primteiler von n per Probedivision (BigInt). */
  function euclid(primes) {
    if (!primes.length) throw err('Bitte mindestens eine Primzahl angeben.');
    for (const p of primes) if (!isPrime(p)) throw err(`${p} ist keine Primzahl.`);
    const prod = primes.reduce((a, p) => a * BigInt(p), 1n), n = prod + 1n;
    const fac = []; let rest = n, d = 2n; const LIM = 2000000n;
    while (d * d <= rest && d <= LIM) { while (rest % d === 0n) { fac.push(d); rest /= d; } d += d === 2n ? 1n : 2n; }
    let unresolved = null;
    if (rest > 1n) { if (d * d > rest) fac.push(rest); else unresolved = rest; }
    const inList = fac.filter((q) => primes.some((p) => BigInt(p) === q));
    return { prod, n, fac, unresolved, inList, isPrime: fac.length === 1 && !unresolved };
  }

  // ---------------------------------------------------------------------
  // 6 · Beweis-Puzzle: Schritte aus dem Stofftext (Reihenfolge = Lösung; innere Arrays = Reihenfolge egal)
  // ---------------------------------------------------------------------
  const PUZZLES = [
    { id: '2.2.6', sec: 'eima-2.2', title: 'Schnitt von Äquivalenzrelationen', claim: 'Sind $R_1, R_2$ Äquivalenzrelationen auf $M$, so auch $R_1 \\cap R_2$.', tech: 'Direkter Beweis; jede der drei Eigenschaften einzeln in beiden Relationen.',
      steps: ['Seien $R_1, R_2$ Äquivalenzrelationen auf $M$. Zu zeigen: $R_1 \\cap R_2$ ist reflexiv, symmetrisch und transitiv.',
        '*Reflexiv:* Für $x \\in M$ ist $(x,x) \\in R_1$ und $(x,x) \\in R_2$, also $(x,x) \\in R_1 \\cap R_2$.',
        '*Symmetrisch:* Sei $(x,y) \\in R_1 \\cap R_2$, also $(x,y) \\in R_1$ und $(x,y) \\in R_2$.',
        'Symmetrie von $R_1$ und $R_2$ gibt $(y,x) \\in R_1$ und $(y,x) \\in R_2$, also $(y,x) \\in R_1 \\cap R_2$.',
        '*Transitiv:* Seien $(x,y), (y,z) \\in R_1 \\cap R_2$. Dann liegen beide Paare in $R_1$ und beide in $R_2$.',
        'Transitivität von $R_1$ gibt $(x,z) \\in R_1$, die von $R_2$ gibt $(x,z) \\in R_2$; also $(x,z) \\in R_1 \\cap R_2$.'],
      dis: [['*Transitiv:* Aus $(x,y) \\in R_1$ und $(y,z) \\in R_2$ folgt $(x,z) \\in R_1 \\cap R_2$.', 'Die Paare stammen aus verschiedenen Relationen – genau daran scheitert $R_1 \\cup R_2$.']] },
    { id: '2.3.3 (1)', sec: 'eima-2.3', title: 'Klassen bilden eine Partition', claim: 'Ist $R$ eine Äquivalenzrelation auf $M$, so ist $\\{[x]_R : x \\in M\\}$ eine Partition von $M$.', tech: 'Direkt, die drei Axiome (Par1)–(Par3) einzeln; Kernidee: gemeinsames Element ⇒ gleiche Klasse.',
      steps: ['Sei $Q = \\{[x]_R : x \\in M\\}$. Zu zeigen sind (Par1)–(Par3).',
        ['*(Par1):* Für $x \\in M$ ist $x \\in [x]$ (Reflexivität), und $[x] \\in Q$.', '*(Par3):* Jedes Element von $Q$ hat die Form $[x]$ und enthält $x$, ist also nicht leer.'],
        '*(Par2):* Seien $[x], [y] \\in Q$ mit $[x] \\cap [y] \\ne \\emptyset$, etwa $z \\in [x] \\cap [y]$, also $xRz$ und $yRz$.',
        'Symmetrie gibt $zRy$, Transitivität dann $xRy$.',
        'Aus $xRy$ folgt $[y] \\subseteq [x]$ (Transitivität) und wegen $yRx$ ebenso $[x] \\subseteq [y]$, also $[x] = [y]$.',
        'Somit gilt stets $[x] = [y]$ oder $[x] \\cap [y] = \\emptyset$, das ist (Par2).'],
      dis: [['*(Par2):* Aus $x \\ne y$ folgt $[x] \\cap [y] = \\emptyset$.', 'Verschiedene Repräsentanten können dieselbe Klasse haben, z. B. $[1] = [4]$ modulo 3.']] },
    { id: '2.3.3 (2)', sec: 'eima-2.3', title: 'Partition liefert R_Q', claim: 'Ist $Q$ eine Partition von $M$, so ist $R_Q$ eine Äquivalenzrelation, deren Klassen genau die Elemente von $Q$ sind.', tech: 'Direkt; (Par1) für Reflexivität, (Par2) für Transitivität, (Par3) dafür, dass jeder Block als Klasse vorkommt.',
      steps: ['Sei $Q$ eine Partition und $R_Q = \\{(x,y) : \\exists A \\in Q: x \\in A \\wedge y \\in A\\}$.',
        '*Reflexiv:* Zu $x$ gibt es nach (Par1) ein $A \\in Q$ mit $x \\in A$; also $(x,x) \\in R_Q$.',
        '*Symmetrisch:* Die Bedingung „$x \\in A \\wedge y \\in A$“ ist symmetrisch in $x$ und $y$.',
        '*Transitiv:* Seien $x, y \\in A$ und $y, z \\in B$ mit $A, B \\in Q$. Dann $y \\in A \\cap B$, nach (Par2) also $A = B$ und $(x,z) \\in R_Q$.',
        '*Klassen:* Ist $A$ der (wegen (Par2) eindeutige) Block mit $x \\in A$, so gilt $y \\in [x]_{R_Q} \\Leftrightarrow y \\in A$, also $[x]_{R_Q} = A$.',
        'Jeder Block enthält nach (Par3) ein Element und kommt deshalb als Klasse vor.'],
      dis: [['*Transitiv:* Seien $x, y \\in A$ und $y, z \\in B$. Dann $x, z \\in A \\cup B$, also $(x,z) \\in R_Q$.', '$A \\cup B$ ist im Allgemeinen kein Block von $Q$; man braucht (Par2), um $A = B$ zu bekommen.']] },
    { id: '2.4.6', sec: 'eima-2.4', title: 'Assoziativität der Komposition', claim: '$(h \\circ g) \\circ f = h \\circ (g \\circ f)$ sowie $\\mathrm{id}_N \\circ f = f$ und $f \\circ \\mathrm{id}_M = f$.', tech: 'Punktweise Gleichheit: Werte an einer beliebigen Stelle vergleichen.',
      steps: ['Seien $f: M \\to N$, $g: N \\to P$, $h: P \\to Q$.', 'Beide Seiten sind Funktionen $M \\to Q$; es genügt, die Werte zu vergleichen.', 'Sei $x \\in M$ beliebig.',
        '$\\bigl((h \\circ g) \\circ f\\bigr)(x) = (h \\circ g)(f(x)) = h(g(f(x)))$.', '$h(g(f(x))) = h((g \\circ f)(x)) = \\bigl(h \\circ (g \\circ f)\\bigr)(x)$.',
        'Ebenso $(\\mathrm{id}_N \\circ f)(x) = \\mathrm{id}_N(f(x)) = f(x)$ und $(f \\circ \\mathrm{id}_M)(x) = f(x)$.'],
      dis: [['$(h \\circ g) \\circ f = h \\circ g \\circ f = h \\circ (g \\circ f)$, man lässt die Klammern weg.', 'Zirkulär: Klammern weglassen darf man erst, wenn die Assoziativität bewiesen ist.']] },
    { id: '2.5.5', sec: 'eima-2.5', title: 'Verkettung erhält inj./surj./bij.', claim: 'Sind $f: M \\to N$ und $g: N \\to P$ injektiv (surjektiv, bijektiv), so auch $g \\circ f$.', tech: 'Direkt; Injektivität zweimal anwenden; Urbilder hintereinander holen.',
      steps: ['*Injektiv:* Seien $f, g$ injektiv und $g(f(x_1)) = g(f(x_2))$.', 'Weil $g$ injektiv ist, folgt $f(x_1) = f(x_2)$.', 'Weil $f$ injektiv ist, folgt $x_1 = x_2$.',
        '*Surjektiv:* Seien $f, g$ surjektiv und $z \\in P$. Weil $g$ surjektiv ist, gibt es $y \\in N$ mit $g(y) = z$.',
        'Weil $f$ surjektiv ist, gibt es $x \\in M$ mit $f(x) = y$. Dann $(g \\circ f)(x) = z$.', '*Bijektiv:* die beiden Fälle zusammen.'],
      dis: [['Weil $f$ injektiv ist, folgt aus $g(f(x_1)) = g(f(x_2))$ direkt $x_1 = x_2$.', 'Übersprungen: Erst die Injektivität von $g$ liefert $f(x_1) = f(x_2)$.'],
        ['*Surjektiv:* Sei $x \\in M$. Dann ist $g(f(x)) \\in P$.', 'Das zeigt nur, dass $g \\circ f$ nach $P$ abbildet; Surjektivität startet bei einem beliebigen $z \\in P$.']] },
    { id: '2.5.8', sec: 'eima-2.5', title: 'Linksinverse = Rechtsinverse', claim: 'Ist $g_l$ Linksinverse und $g_r$ Rechtsinverse von $f: M \\to N$, so gilt $g_l = g_r$, und diese Funktion ist Inverse von $f$.', tech: 'Gleichungskette, jedes Gleichheitszeichen mit Begründung.',
      steps: ['Es gelte $g_l \\circ f = \\mathrm{id}_M$ und $f \\circ g_r = \\mathrm{id}_N$.', '$g_l = g_l \\circ \\mathrm{id}_N$ (2.4.6, Identität)', '$\\phantom{g_l} = g_l \\circ (f \\circ g_r)$ (Rechtsinverse)',
        '$\\phantom{g_l} = (g_l \\circ f) \\circ g_r$ (2.4.6, Assoziativität)', '$\\phantom{g_l} = \\mathrm{id}_M \\circ g_r$ (Linksinverse)', '$\\phantom{g_l} = g_r$ (2.4.6). Also erfüllt $g_l = g_r$ beide Gleichungen und ist Inverse.'],
      dis: [['$\\phantom{g_l} = g_l \\circ (g_r \\circ f)$ (Rechtsinverse)', 'Falsche Reihenfolge: Rechtsinverse heißt $f \\circ g_r = \\mathrm{id}_N$, nicht $g_r \\circ f$.']] },
    { id: '2.5.10', sec: 'eima-2.5', title: 'inj./surj./bij. ⇔ Links-/Rechts-/Inverse', claim: 'Für nichtleere $M, N$ und $f: M \\to N$: (1) injektiv ⇔ Linksinverse, (2) surjektiv ⇔ Rechtsinverse, (3) bijektiv ⇔ Inverse.', tech: 'Je zwei Richtungen; Konstruktion mit inverser Relation plus $x_0$ bzw. Auswahl eines Urbilds.',
      steps: ['(1) „⇒“: Sei $f$ injektiv. Wähle $x_0 \\in M$ (geht, weil $M \\ne \\emptyset$).',
        'Für $y \\in f(M)$ gibt es genau ein $x$ mit $f(x) = y$; setze $g(y) = x$, und $g(y) = x_0$ für $y \\notin f(M)$. Dann $g \\circ f = \\mathrm{id}_M$.',
        '(1) „⇐“: Aus $g \\circ f = \\mathrm{id}_M$ und $f(x_1) = f(x_2)$ folgt $x_1 = g(f(x_1)) = g(f(x_2)) = x_2$.',
        '(2) „⇒“: Sei $f$ surjektiv. Wähle aus jedem $f^{-1}(\\{y\\}) \\ne \\emptyset$ ein $x_y$ (Auswahlaxiom) und setze $g(y) = x_y$; dann $f \\circ g = \\mathrm{id}_N$.',
        '(2) „⇐“: Aus $f \\circ g = \\mathrm{id}_N$ folgt für $y \\in N$: $x = g(y)$ ist ein Urbild, $f(x) = y$.',
        '(3): Nach (1), (2) gibt es Links- und Rechtsinverse, nach 2.5.8 sind sie gleich; umgekehrt ist eine Inverse beides.'],
      dis: [['(1) „⇒“: Setze $g = f^{-1}$, die Umkehrfunktion von $f$.', '$f$ ist nicht surjektiv vorausgesetzt; die inverse Relation ist nur auf $f(M)$ eine Funktion – deshalb $x_0$.']] },
    { id: '2.5.14', sec: 'eima-2.5', title: 'Bijektion Äquivalenzrelationen ↔ Partitionen', claim: '$\\Phi: R \\mapsto M/R$ ist eine Bijektion von den Äquivalenzrelationen auf die Partitionen von $M$, mit Inverser $\\Psi: Q \\mapsto R_Q$.', tech: 'Inverse angeben: $\\Psi \\circ \\Phi = \\mathrm{id}$ und $\\Phi \\circ \\Psi = \\mathrm{id}$, dann 2.5.10 (3).',
      steps: ['Nach 2.3.3 sind $\\Phi$ und $\\Psi$ wohldefiniert.', 'Nach 2.5.10 (3) genügt: $\\Psi$ ist Inverse von $\\Phi$.',
        '$\\Psi \\circ \\Phi = \\mathrm{id}$: Ist $(x,y) \\in R_{M/R}$, so gibt es $[z]$ mit $x, y \\in [z]$, also $zRx$, $zRy$ und damit $xRy$.',
        'Umgekehrt folgt aus $xRy$, dass $x, y \\in [x]$; also $R_{M/R} = R$.', '$\\Phi \\circ \\Psi = \\mathrm{id}$: Nach 2.3.3 (2) sind die Klassen von $R_Q$ genau die Blöcke, also $M/R_Q = Q$.'],
      dis: [['Es genügt, $\\Psi \\circ \\Phi = \\mathrm{id}$ zu zeigen.', 'Das gibt nur eine Linksinverse, also nur Injektivität von $\\Phi$.']] },
    { id: '3.1.2', sec: 'eima-3.1', title: 'Rekursionssatz', claim: 'Zu $y_0 \\in Y$ und $g: Y \\to Y$ gibt es genau ein $\\varphi: X \\to Y$ mit $\\varphi(x_0) = y_0$ und $\\varphi \\circ f = g \\circ \\varphi$.', tech: 'Kleinste zulässige Relation, dann Induktion (Nat3); Minimalität + (Nat1), (Nat2).',
      steps: ['$R \\subseteq X \\times Y$ heißt zulässig, wenn $(x_0,y_0) \\in R$ und $(x,y) \\in R \\Rightarrow (f(x), g(y)) \\in R$. $X \\times Y$ ist zulässig.',
        'Sei $\\varphi$ der Durchschnitt aller zulässigen Relationen; $\\varphi$ ist die kleinste zulässige Relation.',
        'Setze $M = \\{x \\in X : \\text{genau ein } y \\text{ mit } (x,y) \\in \\varphi\\}$; zeige $M = X$ mit (Nat3).',
        '$x_0 \\in M$: Wäre $(x_0, y) \\in \\varphi$ mit $y \\ne y_0$, so wäre $\\varphi \\setminus \\{(x_0,y)\\}$ noch zulässig, weil $x_0 \\notin f(X)$ (Nat2). Widerspruch zur Minimalität.',
        '$x \\in M \\Rightarrow f(x) \\in M$: Ein zweites Paar $(f(x), z)$ mit $z \\ne g(y)$ kann man entfernen; wegen (Nat1) bleibt die Relation zulässig. Widerspruch.',
        'Nach (Nat3) ist $M = X$: $\\varphi$ ist eine Funktion mit $\\varphi(x_0) = y_0$ und $\\varphi(f(x)) = g(\\varphi(x))$.',
        '*Eindeutigkeit:* Erfüllt auch $\\psi$ beide Gleichungen, so erfüllt $\\{x : \\varphi(x) = \\psi(x)\\}$ die Voraussetzung von (Nat3), ist also $X$.'],
      dis: [['Definiere $\\varphi(x_0) = y_0$ und $\\varphi(f(x)) = g(\\varphi(x))$; damit ist $\\varphi$ festgelegt.', 'Zirkulär: Dass diese Rekursion eine Funktion festlegt, ist genau die Behauptung.']] },
    { id: '3.1.6', sec: 'eima-3.1', title: 'Vollständige Induktion', claim: '$\\bigl(A(0) \\wedge \\forall n: A(n) \\Rightarrow A(S(n))\\bigr) \\Rightarrow \\forall n \\in \\mathbb N: A(n)$.', tech: 'Direkt aus (Nat3) mit der Menge der wahren $n$.',
      steps: ['Es gelte $A(0)$ und $A(n) \\Rightarrow A(S(n))$ für alle $n$.', 'Setze $M = \\{n \\in \\mathbb N : A(n) \\text{ wahr}\\}$.', 'Wegen $A(0)$ ist $0 \\in M$.',
        'Ist $n \\in M$, so gilt $A(n)$, also $A(S(n))$, d. h. $S(n) \\in M$. Somit $S(M) \\subseteq M$.', 'Nach (Nat3) ist $M = \\mathbb N$, also gilt $A(n)$ für alle $n$.'],
      dis: [['Aus $A(0)$ folgt $A(1)$, daraus $A(2)$, und so weiter für alle $n$.', '„Und so weiter“ ist kein Beweis; genau dafür gibt es das Induktionsaxiom (Nat3).']] },
    { id: '3.2.2', sec: 'eima-3.2', title: 'Wohlordnung', claim: 'Jede nichtleere Teilmenge von $\\mathbb N$ hat ein kleinstes Element.', tech: 'Kontraposition + Induktion mit $M = \\{n : \\forall m \\le n: m \\notin A\\}$.',
      steps: ['Sei $A \\subseteq \\mathbb N$ ohne kleinstes Element. Zu zeigen: $A = \\emptyset$.', 'Setze $M = \\{n \\in \\mathbb N : \\forall m \\le n:\\ m \\notin A\\}$.',
        '$0 \\in M$: Sonst wäre $0 \\in A$ und wegen $0 \\le a$ für alle $a$ das kleinste Element.', 'Sei $n \\in M$. Die $m \\le n+1$ sind die $m \\le n$ (nicht in $A$) und $m = n+1$.',
        'Läge $n+1 \\in A$, so wäre jedes $a \\in A$ wegen $a \\not\\le n$ (Totalität) $\\ge n+1$, also $n+1$ kleinstes Element. Widerspruch; also $n+1 \\in M$.',
        'Nach Induktion ist $M = \\mathbb N$; wegen $n \\le n$ liegt kein $n$ in $A$, d. h. $A = \\emptyset$.'],
      dis: [['Wähle ein $a \\in A$; dann ist $a$ das kleinste Element.', 'Ein beliebiges Element ist nicht kleinstes; man muss die Existenz eines kleinsten erst zeigen.']] },
    { id: '3.2.5', sec: 'eima-3.2', title: 'Starke Induktion', claim: '$\\bigl(\\forall n: (\\forall m < n: A(m)) \\Rightarrow A(n)\\bigr) \\Rightarrow \\forall n \\in \\mathbb N: A(n)$.', tech: 'Widerspruch mit der Wohlordnung: kleinstes Gegenbeispiel.',
      steps: ['Es gelte die Voraussetzung. Angenommen, $M = \\{n : A(n) \\text{ falsch}\\}$ ist nicht leer.', 'Nach der Wohlordnung (3.2.2) hat $M$ ein kleinstes Element $n_0$.',
        'Für alle $m < n_0$ ist $m \\notin M$, also gilt $A(m)$.', 'Nach Voraussetzung gilt dann $A(n_0)$, im Widerspruch zu $n_0 \\in M$.',
        'Also ist $M = \\emptyset$. Ein eigener IA ist unnötig: Für $n = 0$ ist „$\\forall m < 0: A(m)$“ leer wahr.'],
      dis: [['Nach der Wohlordnung hat $M$ ein größtes Element $n_0$.', 'Die Wohlordnung liefert kleinste Elemente; größte gibt es in unendlichen Teilmengen von $\\mathbb N$ nicht.']] },
    { id: '3.4.1', sec: 'eima-3.4', title: 'Schubfachprinzip', claim: 'Für $m > n$ gibt es keine injektive Funktion $M_m \\to M_n$.', tech: 'Induktion nach $n$ mit Fallunterscheidung; die Transposition schiebt das Urbild von $n$ ans Ende.',
      steps: ['*IA* $n = 0$: Für $m > 0$ ist $M_m \\ne \\emptyset$, und es gibt keine Funktion nach $M_0 = \\emptyset$.', '*IS:* Angenommen, $f: M_m \\to M_{n+1}$ ist injektiv mit $m > n+1$.',
        'Fall 1: $n \\notin f(M_m)$. Dann ist $f$ eine injektive Funktion $M_m \\to M_n$ mit $m > n$, Widerspruch zur IV.',
        'Fall 2: $f(k) = n$ für ein (wegen Injektivität eindeutiges) $k$. Setze $h = f \\circ \\tau_{k,m-1}$.',
        '$h$ ist injektiv mit $h(m-1) = n$, und für $i < m-1$ ist $h(i) \\ne n$.',
        'Also bildet $h$ eingeschränkt auf $M_{m-1}$ injektiv nach $M_n$ ab; wegen $m-1 > n$ widerspricht das der IV.'],
      dis: [['Fall 2: Lass $k$ einfach weg; dann ist $f$ auf $M_{m-1}$ injektiv nach $M_n$.', '$M_m \\setminus \\{k\\}$ ist nicht $M_{m-1}$ (außer $k = m-1$); deshalb braucht man die Transposition.']] },
    { id: '3.4.5', sec: 'eima-3.4', title: 'Endlich: injektiv ⇔ surjektiv', claim: 'Für endliches $M$ und $f: M \\to M$ gilt: $f$ injektiv $\\Leftrightarrow$ $f$ surjektiv.', tech: 'Induktion + 2.5.10: Fixpunkt erzwingen, auf $M_n$ einschränken.',
      steps: ['Über eine Bijektion $M \\to M_n$ darf man $M = M_n$ annehmen (2.5.5).', '*Injektiv ⇒ surjektiv*, Induktion nach $n$. IA $n = 0$: Die leere Funktion ist surjektiv.',
        'IS: Sei $f: M_{n+1} \\to M_{n+1}$ injektiv und $g = \\tau_{f(n),n} \\circ f$. Dann ist $g$ injektiv mit $g(n) = n$.',
        'Für $i < n$ ist $g(i) \\ne n$; die Einschränkung von $g$ auf $M_n$ ist injektiv $M_n \\to M_n$, nach IV surjektiv.',
        'Mit $g(n) = n$ ist $g$ surjektiv, also auch $f = \\tau_{f(n),n} \\circ g$.',
        '*Surjektiv ⇒ injektiv:* Nach 2.5.10 gibt es $g$ mit $f \\circ g = \\mathrm{id}$; $g$ hat die Linksinverse $f$, ist also injektiv und nach Teil 1 bijektiv.',
        'Dann $f = f \\circ g \\circ g^{-1} = g^{-1}$, also ist $f$ bijektiv, insbesondere injektiv.'],
      dis: [['*Injektiv ⇒ surjektiv:* $f(M)$ hat so viele Elemente wie $M$, also $f(M) = M$.', 'Benutzt ohne Beweis, dass eine echte Teilmenge einer endlichen Menge weniger Elemente hat – das ist im Kern die Behauptung.']] },
    { id: '3.5.3', sec: 'eima-3.5', title: 'Primfaktorzerlegung existiert', claim: 'Jedes $n \\ge 2$ ist ein Produkt von Primzahlen.', tech: 'Starke Induktion ab 2: prim oder $n = ab$.',
      steps: ['Sei $n \\ge 2$, und die Aussage gelte für alle $m$ mit $2 \\le m < n$ (IV).', 'Ist $n$ prim, so ist $n$ selbst das Produkt (mit $k = 0$).',
        'Sonst hat $n$ einen Teiler $a$ mit $1 < a < n$, also $n = a \\cdot b$.', 'Wegen $1 < a < n$ ist auch $1 < b < n$.', 'Nach IV sind $a$ und $b$ Produkte von Primzahlen.',
        'Hängt man die beiden Produkte aneinander, ist auch $n = a \\cdot b$ ein Produkt von Primzahlen.'],
      dis: [['Nach IV ist $n - 1$ ein Produkt von Primzahlen, also auch $n$.', 'Aus der Zerlegung von $n - 1$ folgt nichts über $n$; man braucht die Faktoren $a, b < n$.']] },
    { id: '3.5.4', sec: 'eima-3.5', title: 'Unendlich viele Primzahlen (Euklid)', claim: 'Es gibt unendlich viele Primzahlen.', tech: 'Widerspruchsbeweis mit $1 + p_1 \\cdots p_N$.',
      steps: ['Angenommen, $\\mathbb P = \\{p_1, \\dots, p_N\\}$ ist endlich.', 'Setze $n = 1 + p_1 p_2 \\cdots p_N$.', 'Wegen $n \\ge 2$ hat $n$ nach 3.5.3 einen Primteiler $p$.',
        'Da $\\mathbb P$ alle Primzahlen enthält, ist $p = p_i$ für ein $i$.', 'Dann teilt $p$ sowohl $n$ als auch $p_1 \\cdots p_N$, also auch die Differenz $1$.', 'Das ist unmöglich, weil $p \\ge 2$. Widerspruch.'],
      dis: [['Also ist $n = 1 + p_1 \\cdots p_N$ selbst eine Primzahl, die in der Liste fehlt.', 'Falsch: $2 \\cdot 3 \\cdot 5 \\cdot 7 \\cdot 11 \\cdot 13 + 1 = 30031 = 59 \\cdot 509$. Nur seine Primteiler fehlen.']] },
  ];
  /** Schritte flach (Lösungsreihenfolge) mit Block-Index; Blöcke mit mehreren Schritten sind vertauschbar. */
  function puzzleFlat(pz) {
    const out = [];
    pz.steps.forEach((s, b) => (Array.isArray(s) ? s : [s]).forEach((t) => out.push({ text: t, block: b })));
    return out;
  }
  /** Antwort (Liste von Texten) prüfen: Index der ersten falschen Position oder -1; done = vollständig richtig. */
  function puzzleCheck(pz, answer) {
    const flat = puzzleFlat(pz);
    for (let i = 0; i < answer.length; i++) {
      if (i >= flat.length) return { wrong: i, done: false };
      const s = flat.find((x) => x.text === answer[i]);
      if (!s || s.block !== flat[i].block) return { wrong: i, done: false, distractor: !s };
    }
    return { wrong: -1, done: answer.length === flat.length };
  }

  // @@LOGIK-ENDE@@

  const EIMA = {
    natCmp, qTokenize, qParse, qToTex, qToText, termTex, negStep, negSteps, negFull, negCandidates, naiveNeg, QUANT_EXAMPLES,
    parseElems, mkSet, key, setTex, setText, setTokenize, setParse, setExprTex, setExprText, setEval, setVars, canBool, boolEval, setIdentity, vennLayout,
    elemList, parsePairs, pairsText, REL_TEMPLATES, relTemplate, relAnalyze, parCheck, parseBlocks, partitionRel, setPartitions, bell, stirling2,
    parseFunc, funAnalyze, funImage, funPre, funCompose, mapText, randomFunTask,
    Qn, qstr, iTokenize, iParse, iEval, iTex, iSubst, indCheck, indSkeleton, holdsFrom, IND_EXAMPLES,
    pigeon, permutations, transpositions, composeTrans, factN, selfMapCheck,
    factorTree, treeLeaves, isPrime, powTex, dividesInfo, euclid, PUZZLES, puzzleFlat, puzzleCheck,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = EIMA;
  if (typeof BB === 'undefined') return;
  BB.eima = Object.assign(BB.eima || {}, EIMA);

  // =====================================================================
  // Teil 2 · Werkzeuge (Browser)
  // =====================================================================
  let uidN = 0;
  const uid = (p) => `${p}-${++uidN}`;
  const svgEsc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const MONO = 'style="font-family: var(--mono)"';
  const shuffle = (xs) => { const a = xs.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (xs) => xs[Math.floor(Math.random() * xs.length)];

  function ui(api) {
    const { h, tex, md } = api;
    const input = (idp, value, attrs) => h('input', Object.assign({ type: 'text', id: uid(idp), class: 'mono', value, autocomplete: 'off', spellcheck: 'false', autocapitalize: 'off' }, attrs || {}));
    const num = (idp, value, min, max) => h('input', { type: 'number', id: uid(idp), value, min, max, style: { width: '84px' } });
    const field = (label, el, grow) => h('label', { class: 'field', style: grow ? { flex: grow === true ? '1 1 260px' : grow } : null }, label, el);
    const select = (idp, opts, val) => h('select', { id: uid(idp) }, opts.map(([v, l]) => h('option', { value: v, selected: v === val ? true : null }, l)));
    const btn = (label, onclick, cls) => h('button', { type: 'button', class: 'btn' + (cls ? ' ' + cls : ''), onclick }, label);
    const askBtn = () => document.createTextNode('');
    const bad = (msg) => h('p', { class: 'bad', style: { margin: 0 } }, msg);
    const p = (html, cls) => h('p', { class: cls || null, style: { margin: '0 0 8px' }, html });
    const steps = (items) => h('ol', { class: 'steps' }, items.map((x) => h('li', { html: x })));
    const out = (...kids) => h('div', { class: 'out' }, ...kids);
    const T = (s, d) => tex(s, d);
    const M = (s) => md(s).replace(/^<p>|<\/p>\s*$/g, '');
    const svg = (str) => h('div', { class: 'svgwrap', html: str });
    function grid(head, rows, cls) {
      return h('table', { class: 'grid' },
        head ? h('thead', null, h('tr', null, head.map((c) => h('th', { html: c })))) : null,
        h('tbody', null, rows.map((r, i) => h('tr', null, r.map((c, j) => h(j === 0 && cls === 'rowhead' ? 'th' : 'td', { html: String(c && c.html != null ? c.html : c), class: c && c.cls ? c.cls : null }))))));
    }
    const h3 = (t) => h('h3', { style: { margin: '8px 0 0', fontSize: '16px' } }, t);
    const note = (t) => h('p', { class: 'note', style: { margin: '4px 0 0' } }, t);
    const row = (...k) => h('div', { class: 'row' }, ...k);
    const rowTop = (...k) => h('div', { class: 'row', style: { alignItems: 'flex-start' } }, ...k);
    const col = () => h('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } });
    return { h, tex, md, T, M, input, num, field, select, btn, askBtn, bad, p, steps, out, svg, grid, h3, note, row, rowTop, col };
  }

  // ---------------------------------------------------------------------
  // 1 · Quantoren-Negierer
  // ---------------------------------------------------------------------
  BB.tool('eima-quantoren', {
    title: 'Quantoren-Negierer',
    blurb: 'Aussage mit ∀, ∃ und Einschränkungen nach dem Kochrezept aus 1.1.3 verneinen, jede Umformung mit Regel. Mit Übungsmodus.',
    sections: ['eima-1.1'],
    mount(root, api) {
      const U = ui(api), { h, T } = U;
      const inp = U.input('eima-quant-in', QUANT_EXAMPLES[0][1]);
      const res = U.col();
      let ctx = '';
      function render() {
        let f, st;
        try { f = qParse(inp.value); st = negSteps(f); } catch (e) { res.replaceChildren(U.bad(e.message)); ctx = ''; return; }
        const fin = st[st.length - 1].f;
        res.replaceChildren(
          U.out(U.p('Aussage:', 'muted'), h('div', { html: T(qToTex(f), true) }),
            U.p('Negation:', 'muted'), h('div', { class: 'hl', style: { padding: '2px 8px', borderRadius: '4px' }, html: T(qToTex(fin), true) })),
          U.out(U.steps(st.map((s) => `${T(qToTex(s.f))}<br><span class="note">${api.esc(s.rule)}${s.note ? ' ' + api.esc(s.note) : ''}</span>`))),
          U.note('Lesart der Einschränkung: ∀ε>0: B heißt ∀ε: (ε>0 ⇒ B), ∃ε>0: B heißt ∃ε: (ε>0 ∧ B). Darum bleibt ε>0 beim Verneinen stehen.'));
        ctx = `Quantoren-Negierer. Aussage: ${qToText(f)}\nNegation: ${qToText(fin)}\nSchritte:\n` + st.map((s, i) => `${i + 1}. ${qToText(s.f)}   [${s.rule}${s.note ? ' ' + s.note : ''}]`).join('\n');
      }
      inp.addEventListener('input', render);
      const exSel = U.select('eima-quant-ex', QUANT_EXAMPLES.map(([n], i) => [String(i), n]), '0');
      exSel.onchange = () => { inp.value = QUANT_EXAMPLES[+exSel.value][1]; render(); };

      // Übung
      const ex = U.col();
      let exCtx = '';
      function newTask() {
        const [name, src] = pick(QUANT_EXAMPLES);
        const f = qParse(src);
        const { correct, wrong } = negCandidates(f);
        const opts = shuffle([{ f: correct, ok: true }, ...shuffle(wrong).slice(0, 3)]);
        const fb = h('div');
        const box = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px' } });
        opts.forEach((o) => {
          const b = h('button', { type: 'button', class: 'btn ghost', style: { justifyContent: 'flex-start', textAlign: 'left' }, html: T(qToTex(o.f)) });
          b.onclick = () => {
            [...box.children].forEach((c, i) => { c.disabled = true; if (opts[i].ok) c.style.borderColor = 'var(--ok)'; });
            if (!o.ok) b.style.borderColor = 'var(--bad)';
            const st = negSteps(f);
            fb.replaceChildren(h('p', { class: o.ok ? 'ok' : 'bad', style: { margin: '0 0 6px' } }, o.ok ? 'Richtig.' : 'Leider falsch. ' + (o.why || '')),
              U.out(U.steps(st.map((s) => `${T(qToTex(s.f))}<br><span class="note">${api.esc(s.rule)}</span>`))));
            exCtx = `Übung Quantoren negieren (${name}): ${qToText(f)}. Gewählt: ${qToText(o.f)} (${o.ok ? 'richtig' : 'falsch: ' + o.why}). Richtig: ${qToText(correct)}.`;
          };
          box.append(b);
        });
        exCtx = `Übung Quantoren negieren: ${qToText(f)}`;
        ex.replaceChildren(U.p(`<b>${api.esc(name)}.</b> Welche Aussage ist die Negation von`), h('div', { html: T(qToTex(f), true) }), box, fb);
      }
      root.append(
        U.row(U.field('Aussage (ASCII)', inp, true), U.field('Beispiel', exSel)),
        U.note('Schreibweise: forall / exists (oder ∀ ∃), Einschränkung direkt dahinter (eps>0, x in M, n>=n0), dann „:“. Junktoren: not, and, or, ->, <->. Vergleiche: < <= > >= = != in notin divides. Beträge |x-x0|, Indizes x0 → x₀.'),
        res, U.row(U.askBtn(() => ctx, 'Erklär mir diese Negation Schritt für Schritt und wie ich ein Gegenbeispiel daraus baue.')),
        U.h3('Übung: richtige Negation wählen'),
        U.row(U.btn('Neue Aufgabe', newTask, 'secondary'), U.askBtn(() => exCtx, 'Warum ist die richtige Antwort richtig und die anderen falsch?')),
        ex);
      render(); newTask();
    },
  });

  // ---------------------------------------------------------------------
  // 2 · Mengen-Rechner
  // ---------------------------------------------------------------------
  function vennSvg(k, names, on, elemsByRegion, idp) {
    const L = vennLayout(k);
    let defs = '', body = '';
    L.circles.forEach((c, i) => { defs += `<clipPath id="${idp}c${i}"><circle cx="${c.cx}" cy="${c.cy}" r="${c.r}" fill="white"/></clipPath>`; });
    for (let p = 0; p < 1 << k; p++) {
      if (!on[p]) continue;
      const out = L.circles.filter((_, i) => !((p >> i) & 1));
      defs += `<mask id="${idp}m${p}"><rect x="0" y="0" width="${L.W}" height="${L.H}" fill="white"/>${out.map((c) => `<circle cx="${c.cx}" cy="${c.cy}" r="${c.r}" fill="black"/>`).join('')}</mask>`;
      let shape = `<rect x="10" y="10" width="${L.W - 20}" height="${L.H - 20}" fill="var(--accent)" fill-opacity="0.35" mask="url(#${idp}m${p})"/>`;
      L.circles.forEach((c, i) => { if ((p >> i) & 1) shape = `<g clip-path="url(#${idp}c${i})">${shape}</g>`; });
      body += shape;
    }
    body += L.circles.map((c) => `<circle cx="${c.cx}" cy="${c.cy}" r="${c.r}" fill="none" stroke="var(--ink)" stroke-width="1.5"/>`).join('');
    const lab = k === 3 ? [[70, 40], [270, 40], [170, 238]] : [[66, 36], [274, 36]];
    body += names.map((n, i) => `<text x="${lab[i][0]}" y="${lab[i][1]}" text-anchor="middle" font-size="15" font-weight="700" fill="var(--ink)">${svgEsc(n)}</text>`).join('');
    body += `<text x="${L.W - 18}" y="28" text-anchor="end" font-size="14" font-weight="700" fill="var(--muted)">M</text>`;
    for (const r of L.regions) {
      const es = elemsByRegion[r.p] || [];
      if (!es.length) continue;
      const lines = [];
      for (let i = 0; i < es.length && lines.length < 3; i += 3) lines.push(es.slice(i, i + 3).join(' '));
      if (es.length > 9) lines[2] = lines[2] + ' …';
      const anchor = r.p === 0 ? 'start' : 'middle';
      lines.forEach((ln, j) => { body += `<text x="${r.x}" y="${r.y + (j - (lines.length - 1) / 2) * 13 + 4}" text-anchor="${anchor}" font-size="11.5" fill="var(--ink)" ${MONO}>${svgEsc(ln)}</text>`; });
    }
    return `<svg viewBox="0 0 ${L.W} ${L.H}" width="${L.W}" height="${L.H}" role="img" aria-label="Venn-Diagramm"><defs>${defs}</defs>` +
      `<rect x="8" y="8" width="${L.W - 16}" height="${L.H - 16}" rx="6" fill="var(--surface)" stroke="var(--line)"/>${body}</svg>`;
  }

  BB.tool('eima-mengen', {
    title: 'Mengen-Rechner',
    blurb: 'Endliche Mengen A, B, C und Grundmenge M: Ausdrücke mit ∪ ∩ ∖ × 𝒫 auswerten, Venn-Diagramm, Identitäten prüfen mit Gegenbeispiel.',
    sections: ['eima-1.2'],
    mount(root, api) {
      const U = ui(api), { h, T } = U;
      const inM = U.input('eima-set-m', '{1,2,3,4,5,6,7,8}'), inA = U.input('eima-set-a', '{1,2,3,4}'), inB = U.input('eima-set-b', '{3,4,5,6}'), inC = U.input('eima-set-c', '{2,4,6,8}');
      const inE = U.input('eima-set-expr', 'M \\ (A u B)');
      const res = U.col();
      let ctx = '';
      function env() {
        const e = {};
        for (const [n, el] of [['M', inM], ['A', inA], ['B', inB], ['C', inC]]) {
          try { e[n] = mkSet(parseElems(el.value)); } catch (x) { throw new Error(`Menge ${n}: ${x.message}`); }
        }
        return e;
      }
      function render() {
        let e, a, val; const st = [];
        try { e = env(); a = setParse(inE.value); val = setEval(a, e, st); } catch (x) { res.replaceChildren(U.bad(x.message)); ctx = ''; return; }
        const kids = [U.out(h('div', { html: T(`${setExprTex(a)} = ${setTex(val)}`, true) }), U.note(`${val.items.length} Element${val.items.length === 1 ? '' : 'e'}.`))];
        if (st.length > 1) kids.push(U.out(U.p('Zwischenergebnisse (von innen nach außen):', 'muted'), U.steps(st.map((s) => T(`${setExprTex(s.ast)} = ${setTex(s.val)}`)))));
        // Venn
        const vs = [...setVars(a)].filter((v) => v !== 'M');
        if (canBool(a) && vs.every((v) => ['A', 'B', 'C'].includes(v))) {
          const names = vs.includes('C') ? ['A', 'B', 'C'] : ['A', 'B'];
          const k = names.length, on = {}, byReg = {};
          for (let p = 0; p < 1 << k; p++) {
            const pat = { M: true }; names.forEach((n, i) => { pat[n] = !!((p >> i) & 1); });
            on[p] = boolEval(a, pat);
          }
          const outside = names.flatMap((n) => e[n].items.filter((x) => !e.M.items.some((y) => key(y) === key(x))).map(key));
          for (const x of e.M.items) {
            let p = 0; names.forEach((n, i) => { if (e[n].items.some((y) => key(y) === key(x))) p |= 1 << i; });
            (byReg[p] ||= []).push(elemText(x));
          }
          kids.push(U.out(U.svg(vennSvg(k, names, on, byReg, uid('eima-venn'))),
            U.note('Markiert: alle Bereiche, die zum Ergebnis gehören. Das Rechteck ist M; die Zahlen sind die Elemente von M in diesem Bereich.'),
            outside.length ? h('p', { class: 'warn', style: { margin: '4px 0 0' } }, `Achtung: ${uniq(outside).join(', ')} liegt nicht in M und fehlt im Bild.`) : null));
        } else kids.push(U.note('Venn-Diagramm nur für Ausdrücke aus A, B, C, M mit ∪, ∩, ∖.'));
        res.replaceChildren(...kids);
        ctx = `Mengen-Rechner: M=${setText(e.M)}, A=${setText(e.A)}, B=${setText(e.B)}, C=${setText(e.C)}.\nAusdruck ${setExprText(a)} = ${setText(val)}\nZwischenergebnisse: ` + st.map((s) => `${setExprText(s.ast)} = ${setText(s.val)}`).join('; ');
      }
      [inM, inA, inB, inC, inE].forEach((x) => x.addEventListener('input', render));
      const EX = ['M \\ (A u B)', '(M \\ A) n (M \\ B)', 'A n (B u C)', '(A n B) u (A n C)', '(A \\ B) u (B \\ A)','A x {0,1}', 'P(A n B)', 'P({1,2}) \\ {∅}'];
      // Identitätsprüfer
      const id1 = U.input('eima-set-id1', 'M \\ (A u B)'), id2 = U.input('eima-set-id2', '(M \\ A) n (M \\ B)');
      const idRes = h('div');
      let idCtx = '';
      function check() {
        let r;
        try { r = setIdentity(id1.value, id2.value); } catch (x) { idRes.replaceChildren(U.bad(x.message)); idCtx = ''; return; }
        const L = setExprTex(r.a1), R = setExprTex(r.a2);
        if (r.equal) {
          idRes.replaceChildren(U.out(h('p', { class: 'ok', style: { margin: '0 0 6px' }, html: `${T(`${L} = ${R}`)} gilt ${r.complete ? 'für alle Mengen' : 'für alle getesteten Belegungen'}.` }),
            U.note(r.complete
              ? `Geprüft über alle ${r.patterns} Zugehörigkeitsmuster von x zu ${r.vars.join(', ')} (x ∈ … ja/nein). Das ist ein vollständiger Beweis, denn beide Seiten hängen für jedes x nur von diesem Muster ab – genau wie im elementweisen Beweis aus 1.2.`
              : `Geprüft für alle ${r.patterns} Belegungen von ${r.vars.join(', ')} mit Teilmengen von {1, 2}. Mit × oder 𝒫 ist das kein Beweis, nur ein Indiz.`)));
          idCtx = `Identität ${setExprText(r.a1)} = ${setExprText(r.a2)}: gilt (${r.complete ? 'vollständig über Zugehörigkeitsmuster geprüft' : 'nur für Teilmengen von {1,2} getestet'}).`;
        } else {
          const envTxt = r.vars.map((v) => `${v} = ${setText(r.env[v])}`).join(', ');
          idRes.replaceChildren(U.out(h('p', { class: 'bad', style: { margin: '0 0 6px' }, html: `${T(`${L} \\ne ${R}`)} im Allgemeinen.` }),
            U.steps([`Gegenbeispiel: ${T(r.vars.map((v) => `${v} = ${setTex(r.env[v])}`).join(',\\ '))}`,
              `Links: ${T(`${L} = ${setTex(r.v1)}`)}`, `Rechts: ${T(`${R} = ${setTex(r.v2)}`)}`])));
          idCtx = `Identität ${setExprText(r.a1)} = ${setExprText(r.a2)} ist falsch. Gegenbeispiel ${envTxt}: links ${setText(r.v1)}, rechts ${setText(r.v2)}.`;
        }
      }
      [id1, id2].forEach((x) => x.addEventListener('input', check));
      const IDS = [['De Morgan (∪)', 'M \\ (A u B)', '(M \\ A) n (M \\ B)'], ['De Morgan (∩)', 'M \\ (A n B)', '(M \\ A) u (M \\ B)'], ['Distributiv', 'A n (B u C)', '(A n B) u (A n C)'],
        ['falsch: ∖ assoziativ?', 'A \\ (B \\ C)', '(A \\ B) \\ C'], ['falsch: 𝒫 und ∪', 'P(A u B)', 'P(A) u P(B)'], ['𝒫 und ∩', 'P(A n B)', 'P(A) n P(B)']];
      root.append(
        U.row(U.field('Grundmenge M', inM, '1 1 200px'), U.field('A', inA, '1 1 120px'), U.field('B', inB, '1 1 120px'), U.field('C', inC, '1 1 120px')),
        U.row(U.field('Ausdruck', inE, true)),
        U.row(EX.map((x) => U.btn(x, () => { inE.value = x; render(); }, 'ghost'))),
        U.note('Operatoren: u (∪), n (∩), \\ (∖), x (×), P(…) (𝒫), Klammern, Mengen wie {1,2} oder ∅. Bindung: × vor ∩ vor ∪/∖ (von links). Im Zweifel klammern.'),
        res, U.row(U.askBtn(() => ctx, 'Erklär mir, wie dieses Ergebnis zustande kommt, und wie ich es elementweise begründe.')),
        U.h3('Identitätsprüfer'),
        U.row(U.field('linke Seite', id1, '1 1 200px'), U.field('rechte Seite', id2, '1 1 200px')),
        U.row(IDS.map(([n, x, y]) => U.btn(n, () => { id1.value = x; id2.value = y; check(); }, 'ghost'))),
        idRes, U.row(U.askBtn(() => idCtx, 'Erklär mir diese Mengenidentität bzw. das Gegenbeispiel und wie ich sie elementweise beweise.')));
      render(); check();
    },
  });

  // ---------------------------------------------------------------------
  // 3 · Relations-Analysator
  // ---------------------------------------------------------------------
  const eT = (x) => elemTex(atomE(x));
  const listTex = (xs) => (xs.length ? `\\{${xs.map(eT).join(', ')}\\}` : '\\emptyset');
  const listTxt = (xs) => (xs.length ? `{${xs.join(', ')}}` : '∅');
  const famTex = (Q) => `\\{${Q.map(listTex).join(', ')}\\}`;
  function arrowMarker(idp, cls) { return `<marker id="${idp}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${cls}"/></marker>`; }
  /** Graph einer Relation: Knoten im Kreis, Pfeile; missing = fehlende Paare (gestrichelt rot). */
  function relGraphSvg(M, pairs, idp, opts = {}) {
    const n = M.length;
    if (!n || n > 14) return '';
    const rr = n === 1 ? 0 : Math.min(150, 34 + 14 * n), W = 2 * rr + 90, cx = W / 2, cy = W / 2;
    const pos = new Map(M.map((x, i) => { const t = -Math.PI / 2 + (2 * Math.PI * i) / n; return [x, [cx + rr * Math.cos(t), cy + rr * Math.sin(t), Math.cos(t), Math.sin(t)]]; }));
    const has = new Set(pairs.map(([x, y]) => x + '\u0001' + y));
    const hl = new Set((opts.hl || []).map(([x, y]) => x + '\u0001' + y));
    let s = '';
    const edge = ([x, y], color, dash, mk) => {
      const [x1, y1, ux, uy] = pos.get(x), [x2, y2] = pos.get(y);
      if (x === y) {
        const lx = x1 + ux * 22, ly = y1 + uy * 22;
        return `<circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="9" fill="none" stroke="${color}" stroke-width="1.4"${dash ? ' stroke-dasharray="4 3"' : ''}/>`;
      }
      const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), ex = dx / L, ey = dy / L;
      const bend = has.has(y + '\u0001' + x) || dash ? 14 : 0;
      const sx = x1 + ex * 15, sy = y1 + ey * 15, tx = x2 - ex * 16, ty = y2 - ey * 16;
      const qx = (sx + tx) / 2 - ey * bend, qy = (sy + ty) / 2 + ex * bend;
      return `<path d="M${sx.toFixed(1)},${sy.toFixed(1)} Q${qx.toFixed(1)},${qy.toFixed(1)} ${tx.toFixed(1)},${ty.toFixed(1)}" fill="none" stroke="${color}" stroke-width="1.4"${dash ? ' stroke-dasharray="4 3"' : ''} marker-end="url(#${mk})"/>`;
    };
    for (const p of pairs) s += edge(p, hl.has(p.join('\u0001')) ? 'var(--warn)' : 'var(--muted)', false, hl.has(p.join('\u0001')) ? idp + 'h' : idp + 'a');
    for (const p of opts.missing || []) s += edge(p, 'var(--bad)', true, idp + 'b');
    for (const [x, [px, py]] of pos) s += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="14" fill="var(--surface)" stroke="var(--accent)" stroke-width="1.6"/><text x="${px.toFixed(1)}" y="${(py + 4.5).toFixed(1)}" text-anchor="middle" font-size="12.5" fill="var(--ink)" ${MONO}>${svgEsc(x)}</text>`;
    return `<svg viewBox="0 0 ${W} ${W}" width="${W}" height="${W}" role="img" aria-label="Graph der Relation"><defs>${arrowMarker(idp + 'a', 'var(--muted)')}${arrowMarker(idp + 'h', 'var(--warn)')}${arrowMarker(idp + 'b', 'var(--bad)')}</defs>${s}</svg>`;
  }
  function relMatrix(U, M, R) {
    return U.grid(['R', ...M.map((y) => U.T(eT(y)))], M.map((x) => [U.T(eT(x)), ...M.map((y) => (R(x, y) ? { html: '1', cls: 'hl' } : { html: '<span class="muted">·</span>' }))]), 'rowhead');
  }
  function parItems(T, par, M) {
    const it = [];
    it.push(par.par1 == null ? `<span class="ok">(Par1) ✓</span> Jedes ${T('x \\in M')} liegt in einem Block.` : `<span class="bad">(Par1) ✗</span> ${T(eT(par.par1))} liegt in keinem Block.`);
    it.push(!par.par2 ? `<span class="ok">(Par2) ✓</span> Verschiedene Blöcke sind disjunkt.` : `<span class="bad">(Par2) ✗</span> ${T(listTex(par.par2.A))} und ${T(listTex(par.par2.B))} sind verschieden, haben aber ${T(listTex(par.par2.com))} gemeinsam.`);
    it.push(par.par3 == null ? `<span class="ok">(Par3) ✓</span> Kein Block ist leer.` : `<span class="bad">(Par3) ✗</span> Block Nr. ${par.par3 + 1} ist leer.`);
    if (par.extra != null) it.push(`<span class="bad">✗</span> ${T(eT(par.extra))} liegt nicht in ${T('M')}; das ist dann keine Teilmenge von ${T('\\mathcal P(M)')}.`);
    return it;
  }

  BB.tool('eima-relationen', {
    title: 'Relations-Analysator',
    blurb: 'Relation auf einer endlichen Menge: Matrix, Graph, Eigenschaften mit Gegenbeispiel, Klassen [x]_R und M/R mit (Par1)–(Par3); Partition → R_Q; alle Partitionen von {1,…,n}.',
    sections: ['eima-2.1', 'eima-2.2', 'eima-2.3'],
    mount(root, api) {
      const U = ui(api), { h, T } = U;
      const inM = U.input('eima-rel-m', '0, 1, 2, 3, 4, 5, 6, 7, 8');
      const tpl = U.select('eima-rel-tpl', [['', 'eigene Paare'], ...REL_TEMPLATES], 'mod');
      const inMod = U.num('eima-rel-mod', 3, 1, 99);
      const ta = h('textarea', { id: uid('eima-rel-pairs'), rows: 3, spellcheck: 'false' });
      const res = U.col();
      let ctx = '';
      function applyTpl() {
        if (!tpl.value) return render();
        try {
          const t = relTemplate(tpl.value, elemList(inM.value), +inMod.value);
          inM.value = t.M.join(', '); ta.value = pairsText(t.pairs);
        } catch (e) { res.replaceChildren(U.bad(e.message)); return; }
        render();
      }
      function render() {
        let M, pairs, a;
        try { M = elemList(inM.value); pairs = parsePairs(ta.value); a = relAnalyze(M, pairs); } catch (e) { res.replaceChildren(U.bad(e.message)); ctx = ''; return; }
        const pr = (x, y) => T(`(${eT(x)}, ${eT(y)})`);
        const items = [
          !a.refl ? `<span class="ok">reflexiv ✓</span> ${T('(x,x) \\in R')} für alle ${T('x \\in M')}.` : `<span class="bad">nicht reflexiv</span>: ${pr(a.refl, a.refl)} ${T('\\notin R')}.`,
          !a.sym ? `<span class="ok">symmetrisch ✓</span> Zu jedem Paar liegt auch das umgedrehte in ${T('R')}.` : `<span class="bad">nicht symmetrisch</span>: ${pr(a.sym[0], a.sym[1])} ${T('\\in R')}, aber ${pr(a.sym[1], a.sym[0])} ${T('\\notin R')}.`,
          !a.trans ? `<span class="ok">transitiv ✓</span> Aus ${T('xRy')} und ${T('yRz')} folgt immer ${T('xRz')}.` : `<span class="bad">nicht transitiv</span>: ${pr(a.trans[0], a.trans[1])}, ${pr(a.trans[1], a.trans[2])} ${T('\\in R')}, aber ${pr(a.trans[0], a.trans[2])} ${T('\\notin R')}.`,
          !a.anti ? `<span class="ok">antisymmetrisch ✓</span> Aus ${T('xRy \\wedge yRx')} folgt ${T('x = y')}.` : `<span class="bad">nicht antisymmetrisch</span>: ${pr(a.anti[0], a.anti[1])} und ${pr(a.anti[1], a.anti[0])} ${T('\\in R')}, aber ${T(`${eT(a.anti[0])} \\ne ${eT(a.anti[1])}`)}.`,
        ];
        const verdict = a.isEq ? '<b class="ok">Äquivalenzrelation</b> (2.2.4: reflexiv, symmetrisch, transitiv).' : a.isPO ? '<b class="ok">Halbordnung</b> (reflexiv, antisymmetrisch, transitiv), aber keine Äquivalenzrelation.' : '<b class="warn">Keine Äquivalenzrelation.</b>';
        const hl = a.sym ? [a.sym] : a.trans ? [[a.trans[0], a.trans[1]], [a.trans[1], a.trans[2]]] : a.anti ? [a.anti, [a.anti[1], a.anti[0]]] : [];
        const missing = a.refl ? [[a.refl, a.refl]] : a.sym ? [[a.sym[1], a.sym[0]]] : a.trans ? [[a.trans[0], a.trans[2]]] : [];
        const g = relGraphSvg(M, pairs, uid('eima-relg'), { hl, missing });
        const clsRows = M.map((x, i) => [T(`[${eT(x)}]_R`), T(listTex(a.classes[i]))]);
        res.replaceChildren(
          U.out(U.steps(items), h('p', { style: { margin: '8px 0 0' }, html: verdict + ` <span class="note">${pairs.length} Paare.</span>` })),
          h('div', { class: 'row', style: { alignItems: 'flex-start' } },
            U.out(U.p('Matrix: Zeile x, Spalte y, 1 heißt (x,y) ∈ R.', 'note'), relMatrix(U, M, a.R)),
            g ? U.out(U.svg(g), U.note('Gelb: Paare des Gegenbeispiels. Rot gestrichelt: das fehlende Paar.')) : h('p', { class: 'note' }, 'Graph nur bis 14 Elemente.')),
          U.out(U.p(`Äquivalenzklassen ${T('[x]_R = \\{y \\in M : (x,y) \\in R\\}')} (2.3.2):`, 'muted'), U.grid(['x', 'Klasse'], clsRows),
            U.p(`${T('M/R = ' + famTex(a.factor))}`, null), U.steps(parItems(T, a.par, M)),
            U.note(a.isEq ? 'Satz 2.3.3 (1): Für eine Äquivalenzrelation ist M/R immer eine Partition – hier bestätigt.' : 'Ohne Äquivalenzrelation sind die „Klassen“ im Allgemeinen keine Partition. Welches (Par) bricht, zeigt, welche Eigenschaft fehlt.')));
        ctx = `Relations-Analysator: M = ${listTxt(M)}, R = {${pairsText(pairs)}}.\n` + items.map((x) => x.replace(/<[^>]+>/g, '')).join('\n') + `\nUrteil: ${verdict.replace(/<[^>]+>/g, '')}\nKlassen: ` + M.map((x, i) => `[${x}] = ${listTxt(a.classes[i])}`).join(', ') + `\nPartitionsprüfung: ${a.par.ok ? 'ok' : 'verletzt'}`;
      }
      tpl.onchange = applyTpl; inMod.oninput = () => { if (tpl.value === 'mod') applyTpl(); };
      inM.addEventListener('change', () => { if (tpl.value) applyTpl(); else render(); });
      ta.addEventListener('input', () => { tpl.value = ''; render(); });

      // Partition → R_Q
      const inQ = U.input('eima-rel-q', '{0,3,6}, {1,4,7}, {2,5,8}');
      const qRes = h('div');
      let qCtx = '';
      function renderQ() {
        let M, Q;
        try { M = elemList(inM.value); Q = parseBlocks(inQ.value); } catch (e) { qRes.replaceChildren(U.bad(e.message)); qCtx = ''; return; }
        const par = parCheck(M, Q);
        if (!par.ok) {
          qRes.replaceChildren(U.out(U.p(`${T('Q = ' + famTex(Q))} ist <b class="bad">keine Partition</b> von ${T('M')}:`), U.steps(parItems(T, par, M))));
          qCtx = `Q = ${Q.map(listTxt).join(', ')} ist keine Partition von M = ${listTxt(M)}.`; return;
        }
        const RQ = partitionRel(M, Q), a = relAnalyze(M, RQ);
        const same = a.factor.length === Q.length && Q.every((A) => a.factor.some((B) => B.length === A.length && A.every((x) => B.includes(x))));
        qRes.replaceChildren(U.out(
          U.steps([...parItems(T, par, M), `${T('R_Q = \\{(x,y) \\in M \\times M : \\exists A \\in Q: x \\in A \\wedge y \\in A\\}')} hat ${RQ.length} Paare.`,
            `${a.isEq ? '<span class="ok">Äquivalenzrelation ✓</span>' : '<span class="bad">keine Äquivalenzrelation</span>'} (Satz 2.3.3 (2)).`,
            `${same ? '<span class="ok">✓</span>' : '<span class="bad">✗</span>'} Die Klassen von ${T('R_Q')} sind genau die Blöcke: ${T('M/R_Q = ' + famTex(a.factor))}.`]),
          h('div', { class: 'row', style: { alignItems: 'flex-start', marginTop: '8px' } }, relMatrix(U, M, a.R))));
        qCtx = `Partition Q = ${Q.map(listTxt).join(', ')} von M = ${listTxt(M)}. R_Q = {${pairsText(RQ)}}. Äquivalenzrelation: ${a.isEq}. Klassen = Blöcke: ${same}.`;
      }
      inQ.addEventListener('input', renderQ); inM.addEventListener('input', renderQ);

      // Partitionen aufzählen
      const nSel = U.select('eima-rel-n', [1, 2, 3, 4, 5, 6].map((k) => [String(k), 'n = ' + k]), '4');
      const pRes = h('div');
      function renderP() {
        const n = +nSel.value, ps = setPartitions(n);
        const byK = {};
        ps.forEach((p) => { (byK[p.length] ||= []).push(p); });
        const txt = (p) => p.map((b) => `{${b.join(',')}}`).join(' ');
        pRes.replaceChildren(U.out(
          U.p(`${T(`\\{1, \\dots, ${n}\\}`)} hat <b>${ps.length}</b> Partitionen (Bell-Zahl ${T(`B_${n} = ${bell(n)}`)}). Nach 2.5.14 gibt es also genau ${ps.length} Äquivalenzrelationen auf dieser Menge: ${T('\\Phi: R \\mapsto M/R')} ist bijektiv.`),
          U.grid(['Blöcke k', 'Anzahl', 'Partitionen'], Object.keys(byK).map((k) => [k, String(stirling2(n, +k)), `<span class="mono" style="font-size:12.5px">${byK[k].map(txt).join(' &nbsp;·&nbsp; ')}</span>`]))));
      }
      nSel.onchange = renderP;
      root.append(
        U.row(U.field('Menge M', inM, true), U.field('Vorlage', tpl), U.field('m (für mod)', inMod)),
        U.field('Relation R ⊆ M × M als Paare (x,y)', ta),
        res, U.row(U.askBtn(() => ctx, 'Erklär mir anhand dieser Relation die Eigenschaften und die Gegenbeispiele. Was folgt für die Klassen?')),
        U.h3('Umkehrung: Partition Q → R_Q (Satz 2.3.3 (2))'),
        U.row(U.field('Blöcke von Q (Teilmengen von M)', inQ, true)),
        U.row([['mod 3', '{0,3,6}, {1,4,7}, {2,5,8}'], ['überlappend', '{0,1,2,3}, {3,4,5}, {6,7,8}'], ['lückenhaft', '{0,1}, {2,3,4}, {5,6,7}'], ['mit ∅', '{0,1,2,3,4}, {5,6,7,8}, {}']].map(([l, v]) => U.btn(l, () => { inQ.value = v; renderQ(); }, 'ghost'))),
        qRes, U.row(U.askBtn(() => qCtx, 'Erklär mir, wie aus dieser Partition die Relation R_Q entsteht und warum sie eine Äquivalenzrelation ist (oder warum Q keine Partition ist).')),
        U.h3('Alle Partitionen von {1, …, n}'),
        U.row(U.field('Größe', nSel)), pRes);
      applyTpl(); renderQ(); renderP();
    },
  });

  // ---------------------------------------------------------------------
  // 4 · Funktions-Analysator
  // ---------------------------------------------------------------------
  function arrowSvg(M, N, pairs, idp, opts = {}) {
    const rows = Math.max(M.length, N.length, 1), H = 56 + rows * 32, W = 300;
    const ly = (i, n) => 44 + (rows - n) * 16 + i * 32 + 4;
    const pm = new Map(M.map((x, i) => [x, ly(i, M.length)])), pn = new Map(N.map((y, i) => [y, ly(i, N.length)]));
    const hlX = new Set(opts.hlX || []), hlY = new Set(opts.hlY || []);
    let s = `<ellipse cx="60" cy="${H / 2 + 8}" rx="40" ry="${rows * 16 + 8}" fill="var(--surface-2)" stroke="var(--line)"/><ellipse cx="${W - 60}" cy="${H / 2 + 8}" rx="40" ry="${rows * 16 + 8}" fill="var(--surface-2)" stroke="var(--line)"/>`;
    s += `<text x="60" y="16" text-anchor="middle" font-size="14" font-weight="700" fill="var(--ink)">${svgEsc(opts.nm || 'M')}</text><text x="${W - 60}" y="16" text-anchor="middle" font-size="14" font-weight="700" fill="var(--ink)">${svgEsc(opts.nn || 'N')}</text>`;
    for (const [x, y] of pairs) {
      if (!pm.has(x) || !pn.has(y)) continue;
      const c = hlX.has(x) || hlY.has(y) ? 'var(--warn)' : 'var(--muted)';
      s += `<line x1="74" y1="${pm.get(x) - 4}" x2="${W - 76}" y2="${pn.get(y) - 4}" stroke="${c}" stroke-width="1.5" marker-end="url(#${idp}${c === 'var(--warn)' ? 'h' : 'a'})"/>`;
    }
    for (const [x, yy] of pm) s += `<text x="60" y="${yy}" text-anchor="middle" font-size="13" fill="${hlX.has(x) ? 'var(--warn)' : 'var(--ink)'}" ${MONO}>${svgEsc(x)}</text>`;
    for (const [y, yy] of pn) s += `<text x="${W - 60}" y="${yy}" text-anchor="middle" font-size="13" fill="${hlY.has(y) ? 'var(--warn)' : 'var(--ink)'}" ${MONO}>${svgEsc(y)}</text>`;
    return `<svg viewBox="0 0 ${W} ${H + 16}" width="${W}" height="${H + 16}" role="img" aria-label="Pfeildiagramm"><defs>${arrowMarker(idp + 'a', 'var(--muted)')}${arrowMarker(idp + 'h', 'var(--warn)')}</defs>${s}</svg>`;
  }
  const fT = (f) => [...f].map(([x, y]) => `${eT(x)} \\mapsto ${eT(y)}`).join(',\\ ');

  BB.tool('eima-funktionen', {
    title: 'Funktions-Analysator',
    blurb: 'Endliche Funktion f: M → N: (Fun1)/(Fun2), injektiv/surjektiv/bijektiv mit Zeugen, Bild und Urbild, Links-/Rechtsinverse wie im Beweis von 2.5.10, Komposition und 2.5.5. Mit Übungsmodus.',
    sections: ['eima-2.4', 'eima-2.5'],
    mount(root, api) {
      const U = ui(api), { h, T } = U;
      const inM = U.input('eima-fun-m', '1, 2, 3, 4'), inN = U.input('eima-fun-n', 'a, b, c'), inF = U.input('eima-fun-f', '1->a, 2->b, 3->a, 4->c');
      const inA = U.input('eima-fun-a', '1, 3'), inB = U.input('eima-fun-b', 'a');
      const inP = U.input('eima-fun-p', 'u, v'), inG = U.input('eima-fun-g', 'a->u, b->v, c->v');
      const res = U.col(), cRes = h('div');
      let ctx = '', cCtx = '';
      function render() {
        let M, N, ps, r, A, B;
        try { M = elemList(inM.value); N = elemList(inN.value); ps = parseFunc(inF.value); r = funAnalyze(M, N, ps); A = elemList(inA.value); B = elemList(inB.value); } catch (e) { res.replaceChildren(U.bad(e.message)); ctx = ''; return; }
        const diag = U.svg(arrowSvg(M, N, ps, uid('eima-funa'), { hlX: r.injW ? r.injW.slice(0, 2) : [], hlY: r.surjW != null ? [r.surjW] : [] }));
        const fun = [];
        if (r.outside.length) fun.push(`<span class="bad">✗</span> Nicht in ${T('M \\times N')}: ${r.outside.map(([x, y]) => T(`(${eT(x)}, ${eT(y)})`)).join(', ')}. Das ist keine Relation zwischen ${T('M')} und ${T('N')}.`);
        fun.push(!r.fun1.length ? `<span class="ok">(Fun1) ✓</span> Jedes ${T('x \\in M')} hat einen Wert (überall definiert).` : `<span class="bad">(Fun1) ✗</span> Kein Wert für ${T(r.fun1.map(eT).join(', '))}.`);
        fun.push(!r.fun2.length ? `<span class="ok">(Fun2) ✓</span> Kein ${T('x')} hat zwei Werte (eindeutig).` : `<span class="bad">(Fun2) ✗</span> ` + r.fun2.map(([x, ys]) => `${T(eT(x))} hat die Werte ${T(ys.map(eT).join(', '))}`).join('; ') + '.');
        const kids = [U.rowTop(U.out(diag), U.out(U.steps(fun)))];
        ctx = `Funktions-Analysator: M = ${listTxt(M)}, N = ${listTxt(N)}, Paare: ${pairsText(ps)}.\n` + fun.map((x) => x.replace(/<[^>]+>/g, '')).join('\n');
        if (!r.isFun) { kids.push(h('p', { class: 'bad', style: { margin: 0 } }, 'Damit ist f keine Funktion M → N. Korrigiere die Wertetabelle.')); res.replaceChildren(...kids); return; }
        const f = r.f;
        const props = [
          r.inj ? `<span class="ok">injektiv ✓</span> Alle Werte sind verschieden: aus ${T('f(x_1) = f(x_2)')} folgt ${T('x_1 = x_2')} (2.5.2).`
            : `<span class="bad">nicht injektiv</span>: ${T(`${eT(r.injW[0])} \\ne ${eT(r.injW[1])}`)}, aber ${T(`f(${eT(r.injW[0])}) = f(${eT(r.injW[1])}) = ${eT(r.injW[2])}`)}.`,
          r.surj ? `<span class="ok">surjektiv ✓</span> Jedes ${T('y \\in N')} hat ein Urbild: ${N.map((y) => T(`${eT(y)} = f(${eT(r.pre.get(y)[0])})`)).join(', ')}.`
            : `<span class="bad">nicht surjektiv</span>: ${T(eT(r.surjW))} hat kein Urbild, ${T(`f^{-1}(\\{${eT(r.surjW)}\\}) = \\emptyset`)}.`,
          r.bij ? '<b class="ok">bijektiv</b>' : '<span class="muted">nicht bijektiv</span>',
        ];
        const imgA = funImage(f, A), preB = funPre(f, M, B);
        const badA = A.filter((x) => !M.includes(x)), badB = B.filter((y) => !N.includes(y));
        kids.push(U.out(U.steps(props)));
        kids.push(U.out(U.steps([
          `Bild ${T(`f(${listTex(A)}) = \\{f(x) : x \\in A\\} = ${listTex(imgA)}`)}` + (badA.length ? ` <span class="warn">(${badA.join(', ')} ∉ M ignoriert)</span>` : ''),
          `Urbild ${T(`f^{-1}(${listTex(B)}) = \\{x \\in M : f(x) \\in B\\} = ${listTex(preB)}`)}` + (badB.length ? ` <span class="warn">(${badB.join(', ')} ∉ N)</span>` : ''),
          `${T(`f(M) = ${listTex(r.image)}`)}. Das Urbild existiert immer, auch ohne Umkehrfunktion.`])));
        // Inverse
        const inv = [];
        if (!M.length) inv.push('M ist leer: 2.5.10 setzt nichtleere Mengen voraus.');
        else if (r.left) {
          const rows = N.map((y) => [T(eT(y)), T(eT(r.left.g.get(y))), r.pre.get(y).length ? `das eindeutige ${T('x')} mit ${T(`f(x) = ${eT(y)}`)}` : `${T(`${eT(y)} \\notin f(M)`)}, also ${T('x_0')}`]);
          inv.push(h('div', null, U.p(`<b>Linksinverse</b> wie im Beweis von 2.5.10 (1): ${T(`x_0 = ${eT(r.left.x0)}`)}, auf ${T('f(M)')} die inverse Relation, sonst ${T('x_0')}.`),
            U.grid(['y', 'g(y)', 'Grund'], rows),
            U.p(`Probe ${T('g \\circ f = \\mathrm{id}_M')}: ${M.map((x) => T(`g(f(${eT(x)})) = g(${eT(f.get(x))}) = ${eT(x)}`)).join(', ')}.`, 'note'),
            U.p(`Anzahl aller Linksinversen: ${T(`|M|^{|N \\setminus f(M)|} = ${M.length}^{${N.length - r.image.length}} = ${r.leftCount}`)} (auf ${T('f(M)')} festgelegt, außerhalb beliebig).`)));
        } else inv.push(h('p', { style: { margin: 0 }, html: `<b>Keine Linksinverse</b> (2.5.10 (1)): f ist nicht injektiv. Aus ${T('g \\circ f = \\mathrm{id}_M')} folgte ${T(`${eT(r.injW[0])} = g(f(${eT(r.injW[0])})) = g(f(${eT(r.injW[1])})) = ${eT(r.injW[1])}`)}.` }));
        if (M.length && r.right) {
          const rows = N.map((y) => [T(eT(y)), T(listTex(r.pre.get(y))), T(eT(r.right.g.get(y)))]);
          inv.push(h('div', null, U.p(`<b>Rechtsinverse</b> wie im Beweis von 2.5.10 (2): aus jedem ${T('f^{-1}(\\{y\\})')} ein ${T('x_y')} wählen.`),
            U.grid(['y', 'f⁻¹({y})', 'g(y) = x_y'], rows),
            U.p(`Probe ${T('f \\circ g = \\mathrm{id}_N')}: ${N.map((y) => T(`f(g(${eT(y)})) = ${eT(y)}`)).join(', ')}.`, 'note'),
            U.p(`Anzahl aller Rechtsinversen: ${T('\\prod_{y \\in N} |f^{-1}(\\{y\\})| = ' + N.map((y) => r.pre.get(y).length).join(' \\cdot ') + ' = ' + r.rightCount)}.`)));
        } else if (M.length) inv.push(h('p', { style: { margin: 0 }, html: `<b>Keine Rechtsinverse</b> (2.5.10 (2)): f ist nicht surjektiv; kein ${T('g')} erfüllt ${T(`f(g(${eT(r.surjW)})) = ${eT(r.surjW)}`)}.` }));
        if (r.bij) inv.push(U.p(`Weil f bijektiv ist, stimmen Links- und Rechtsinverse überein (2.5.8): ${T(`f^{-1}: ${fT(r.left.g)}`)}.`, 'ok'));
        kids.push(U.out(...inv));
        res.replaceChildren(...kids);
        ctx += `\nf ist ${r.inj ? '' : 'nicht '}injektiv${r.injW ? ` (f(${r.injW[0]}) = f(${r.injW[1]}))` : ''}, ${r.surj ? '' : 'nicht '}surjektiv${r.surjW != null ? ` (${r.surjW} ohne Urbild)` : ''}.` +
          `\nf(A) = ${listTxt(imgA)} für A = ${listTxt(A)}; f⁻¹(B) = ${listTxt(preB)} für B = ${listTxt(B)}.` +
          `\nLinksinversen: ${r.leftCount}${r.left ? ` (konstruiert mit x0 = ${r.left.x0}: ${mapText(r.left.g)})` : ''}; Rechtsinversen: ${r.rightCount}${r.right ? ` (z. B. ${mapText(r.right.g)})` : ''}.`;
        renderC(M, N, r);
      }
      function renderC(M, N, r) {
        let P, gr;
        try { P = elemList(inP.value); gr = funAnalyze(N, P, parseFunc(inG.value)); } catch (e) { cRes.replaceChildren(U.bad(e.message)); cCtx = ''; return; }
        if (!r || !r.isFun) { cRes.replaceChildren(U.p('Erst muss f eine Funktion sein.', 'muted')); return; }
        if (!gr.isFun) { cRes.replaceChildren(U.bad('g ist keine Funktion N → P: ' + (gr.outside.length ? 'Paare außerhalb von N × P. ' : '') + (gr.fun1.length ? `Kein Wert für ${gr.fun1.join(', ')}. ` : '') + (gr.fun2.length ? `Mehrere Werte für ${gr.fun2.map((x) => x[0]).join(', ')}.` : ''))); return; }
        const hm = funCompose(r.f, gr.f, M), hr = funAnalyze(M, P, [...hm]);
        const yn = (b) => (b ? '<span class="ok">ja</span>' : '<span class="bad">nein</span>');
        const chk = [];
        chk.push(`2.5.5 injektiv: f ${yn(r.inj)}, g ${yn(gr.inj)} ⇒ g∘f ${yn(hr.inj)}` + (r.inj && gr.inj ? ' ✓ (wie behauptet)' : ' – Voraussetzung nicht erfüllt, 2.5.5 sagt nichts.'));
        chk.push(`2.5.5 surjektiv: f ${yn(r.surj)}, g ${yn(gr.surj)} ⇒ g∘f ${yn(hr.surj)}` + (r.surj && gr.surj ? ' ✓ (wie behauptet)' : ' – Voraussetzung nicht erfüllt, 2.5.5 sagt nichts.'));
        if (hr.inj) chk.push(`Teilweise Umkehrung: g∘f injektiv ⇒ f injektiv: ${yn(r.inj)} ✓`);
        if (hr.surj) chk.push(`Teilweise Umkehrung: g∘f surjektiv ⇒ g surjektiv: ${yn(gr.surj)} ✓`);
        cRes.replaceChildren(U.out(
          U.grid(['x', 'f(x)', 'g(f(x))'], M.map((x) => [T(eT(x)), T(eT(r.f.get(x))), T(eT(hm.get(x)))])),
          U.p(`${T('(g \\circ f)(x) = g(f(x))')}: zuerst f, dann g (2.4.4).`, 'note'), U.steps(chk)));
        cCtx = `Komposition: f = ${mapText(r.f)}, g = ${mapText(gr.f)}, g∘f = ${mapText(hm)}. f inj ${r.inj}, surj ${r.surj}; g inj ${gr.inj}, surj ${gr.surj}; g∘f inj ${hr.inj}, surj ${hr.surj}.`;
      }
      [inM, inN, inF, inA, inB, inP, inG].forEach((x) => x.addEventListener('input', render));
      const EX = [['nicht injektiv, surjektiv', '1, 2, 3, 4', 'a, b, c', '1->a, 2->b, 3->a, 4->c'], ['injektiv, nicht surjektiv', '1, 2, 3', 'a, b, c, d, e', '1->b, 2->d, 3->a'],
        ['bijektiv', '1, 2, 3', 'a, b, c', '1->c, 2->a, 3->b'], ['(Fun1) verletzt', '1, 2, 3', 'a, b', '1->a, 2->b'], ['(Fun2) verletzt', '1, 2', 'a, b', '(1,a), (1,b), (2,a)']];
      // Übung
      const ex = U.col();
      let exCtx = '';
      function newTask() {
        const t = randomFunTask(), r = funAnalyze(t.M, t.N, t.pairs);
        const sInj = U.select('eima-fun-ex-inj', [['', '?'], ['1', 'ja'], ['0', 'nein']], ''), sSurj = U.select('eima-fun-ex-surj', [['', '?'], ['1', 'ja'], ['0', 'nein']], '');
        const nL = U.num('eima-fun-ex-l', '', 0, 999), nR = U.num('eima-fun-ex-r', '', 0, 999);
        const fb = h('div');
        exCtx = `Übung Funktionen: M = ${listTxt(t.M)}, N = ${listTxt(t.N)}, f = ${mapText(r.f)}.`;
        const check = () => {
          const ans = [[sInj.value === (r.inj ? '1' : '0'), 'injektiv', r.inj ? 'ja' : `nein: f(${r.injW[0]}) = f(${r.injW[1]})`],
            [sSurj.value === (r.surj ? '1' : '0'), 'surjektiv', r.surj ? 'ja' : `nein: ${r.surjW} hat kein Urbild`],
            [+nL.value === r.leftCount && nL.value !== '', 'Linksinversen', r.inj ? `${t.M.length}^${t.N.length - r.image.length} = ${r.leftCount}` : '0 (nicht injektiv)'],
            [+nR.value === r.rightCount && nR.value !== '', 'Rechtsinversen', r.surj ? `${t.N.map((y) => r.pre.get(y).length).join('·')} = ${r.rightCount}` : '0 (nicht surjektiv)']];
          fb.replaceChildren(U.out(U.steps(ans.map(([ok, n, sol]) => `<span class="${ok ? 'ok' : 'bad'}">${ok ? '✓' : '✗'} ${n}</span>: ${api.esc(sol)}`))));
          exCtx += ` Antworten: injektiv ${sInj.value || '?'}, surjektiv ${sSurj.value || '?'}, Linksinversen ${nL.value || '?'}, Rechtsinversen ${nR.value || '?'}. Lösung: ` + ans.map((a) => `${a[1]} ${a[2]}`).join('; ');
        };
        ex.replaceChildren(h('div', { class: 'row', style: { alignItems: 'flex-start' } },
          U.out(U.p(T(`f: ${listTex(t.M)} \\to ${listTex(t.N)},\\quad ${fT(r.f)}`))),
          U.out(U.svg(arrowSvg(t.M, t.N, t.pairs, uid('eima-funx'))))),
        U.row(U.field('injektiv?', sInj), U.field('surjektiv?', sSurj), U.field('# Linksinversen', nL), U.field('# Rechtsinversen', nR), U.btn('Prüfen', check)), fb);
      }
      root.append(
        U.row(U.field('Definitionsmenge M', inM, '1 1 160px'), U.field('Zielmenge N', inN, '1 1 160px')),
        U.row(U.field('f als Wertetabelle (1->a, …) oder Paare (1,a), …', inF, true)),
        U.row(EX.map(([l, m, n, f]) => U.btn(l, () => { inM.value = m; inN.value = n; inF.value = f; render(); }, 'ghost'))),
        U.row(U.field('A ⊆ M (für f(A))', inA, '1 1 140px'), U.field('B ⊆ N (für f⁻¹(B))', inB, '1 1 140px')),
        res, U.row(U.askBtn(() => ctx, 'Erklär mir diese Funktion: Warum (nicht) injektiv/surjektiv, und wie entstehen die Links- und Rechtsinversen wie im Beweis von 2.5.10?')),
        U.h3('Komposition g ∘ f und 2.5.5'),
        U.row(U.field('Zielmenge P von g', inP, '1 1 140px'), U.field('g: N → P', inG, true)),
        cRes, U.row(U.askBtn(() => cCtx, 'Erklär mir diese Komposition und was 2.5.5 hier sagt.')),
        U.h3('Übung'),
        U.row(U.btn('Neue Aufgabe', newTask, 'secondary'), U.askBtn(() => exCtx, 'Erklär mir die Lösung dieser Übung, vor allem die Anzahl der Links- und Rechtsinversen.')),
        ex);
      render(); newTask();
    },
  });

  // ---------------------------------------------------------------------
  // 5 · Induktions-Werkstatt
  // ---------------------------------------------------------------------
  const shortNum = (s) => (s.length > 16 ? `${s.slice(0, 12)}…<span class="note">(${s.length} Stellen)</span>` : s);
  BB.tool('eima-induktion', {
    title: 'Induktions-Werkstatt',
    blurb: 'Behauptung A(n) numerisch prüfen, kleinsten Startwert finden, Beweisgerüst IA / IV / IS mit A(n), A(n+1) und markierter IV.',
    sections: ['eima-3.1', 'eima-3.3'],
    mount(root, api) {
      const U = ui(api), { h, T } = U;
      const inp = U.input('eima-ind-in', IND_EXAMPLES[1][1]), nN = U.num('eima-ind-n', 15, 3, 40);
      const res = U.col();
      let ctx = '';
      function render() {
        let c;
        const N = Math.max(3, Math.min(40, Math.floor(+nN.value) || 15));
        try { c = indCheck(inp.value, N); } catch (e) { res.replaceChildren(U.bad(e.message)); ctx = ''; return; }
        const errRow = c.rows.find((r) => r.err);
        const tbl = U.grid(['n', 'linke Seite', 'rechte Seite', 'A(n)'], c.rows.map((r) => [String(r.n), r.err ? `<span class="bad">${api.esc(r.err)}</span>` : shortNum(qstr(r.L)), r.err ? '' : shortNum(qstr(r.R)),
          { html: r.ok ? '<span class="ok">W</span>' : '<b class="bad">F</b>', cls: r.ok ? null : 'hl' }]));
        const fails = c.rows.filter((r) => !r.ok).map((r) => r.n);
        const sum = [];
        if (c.start == null) sum.push(`<b class="bad">A(${N}) ist falsch</b> – kein Startwert, ab dem die Behauptung bis ${N} gilt. Gegenwerte: n = ${fails.slice(0, 12).join(', ')}${fails.length > 12 ? ' …' : ''}.`);
        else {
          sum.push(`Gilt für alle getesteten ${T(`n \\ge ${c.start}`)} (bis ${N}). ${c.start > 0 ? `Kleinster Startwert: ${T('n_0 = ' + c.start)}.` : 'Startwert 0 genügt.'}`);
          if (fails.length) sum.push(`Gegenwerte: n = ${fails.join(', ')}.`);
          if (c.trap) sum.push(`<b class="warn">Startwert-Falle:</b> A(n) gilt für n = ${c.rows.filter((r) => r.ok && r.n < c.start).map((r) => r.n).join(', ')}, dann aber nicht mehr. Ein IA bei 0 reicht nicht.`);
        }
        if (c.stepFails.length) sum.push(`Der Schritt ${T('A(n) \\Rightarrow A(n+1)')} scheitert bei n = ${c.stepFails.join(', ')} (A(n) wahr, A(n+1) falsch). Genau deshalb braucht man IA <i>und</i> IS.`);
        const kids = [U.out(h('div', { html: T(iTex(c.claim), true) }), U.steps(sum)), U.out(tbl)];
        ctx = `Induktions-Werkstatt: A(n): ${inp.value}. Geprüft n = 0..${N}. Gegenwerte: ${fails.join(', ') || 'keine'}. Startwert: ${c.start == null ? 'keiner' : c.start}.` + (c.stepFails.length ? ` Schritt scheitert bei n = ${c.stepFails.join(', ')}.` : '');
        if (c.start != null && !errRow) {
          const sk = indSkeleton(c.claim, c.start, N), fib = sk.kind === 'fib', n0 = c.start;
          const st = [`<b>Behauptung:</b> Für alle ${T(`n \\in \\mathbb N,\\ n \\ge ${n0}`)} gilt ${T('A(n)')}: ${T(sk.An)}` + (n0 > 0 ? ' <span class="note">(Induktion ab einem Startwert, 3.3.7)</span>' : ''),
            `<b>IA:</b> ` + sk.IA.map((x) => `${T(x.tex)}: links ${shortNum(x.l)}, rechts ${shortNum(x.r)} ${x.ok ? '<span class="ok">✓</span>' : '<span class="bad">✗</span>'}`).join('; ') + (fib ? ' <span class="note">(zwei Anfangswerte, 3.3.8, weil der Schritt zwei Vorgänger braucht)</span>' : ''),
            `<b>IV:</b> Sei ${T(`n \\ge ${n0}`)} beliebig, und es gelte ${fib ? `${T('A(n)')} und ${T('A(n+1)')}` : T('A(n)')}: ${T(sk.An)}. <span class="note">Nicht „für alle n“ – das wäre die Behauptung.</span>`,
            `<b>IS:</b> Zu zeigen ist ${T(fib ? 'A(n+2)' : 'A(n+1)')}: ${T(sk.An1)}`];
          if (sk.chain) {
            st.push(`${T(sk.chain)} <span class="note">(an der markierten Stelle wird die IV benutzt)</span>`);
            const okRest = sk.restFrom != null && sk.restFrom <= n0;
            st.push(`Es bleibt zu zeigen: ${T(sk.restTex)} <span class="note">(${sk.restNote})</span>. ` + (sk.restFrom == null ? '<span class="bad">Numerisch falsch – dieser Weg funktioniert so nicht.</span>'
              : okRest ? `<span class="ok">Gilt numerisch für alle getesteten n ≥ ${sk.restFrom}</span>${sk.restFrom < n0 ? `, insbesondere für n ≥ ${n0}` : ''}. Jetzt algebraisch begründen.`
              : `<span class="warn">Gilt erst ab n = ${sk.restFrom}</span> – nimm den Startwert ${sk.restFrom} oder schätze anders ab.`));
          } else st.push('Forme die linke Seite von A(n+1) so um, dass die linke Seite von A(n) vorkommt, und setze dort die IV ein. Die Schlussrichtung geht von A(n) zu A(n+1), nicht umgekehrt.');
          kids.push(U.out(U.p('Beweisgerüst', 'muted'), U.steps(st), U.note('Die Tabelle ist kein Beweis: Sie prüft nur endlich viele n. Der Beweis ist IA + IS.')));
          ctx += `\nBeweisgerüst: IA ${sk.IA.map((x) => x.tex).join(', ')}; IS-Kette ${sk.chain || '—'}; bleibt ${sk.restTex || '—'} (numerisch ab ${sk.restFrom}).`;
        }
        res.replaceChildren(...kids);
      }
      inp.addEventListener('input', render); nN.addEventListener('input', render);
      root.append(U.row(U.field('Behauptung A(n)', inp, true), U.field('prüfen bis N', nN)),
        U.row(IND_EXAMPLES.map(([l, s]) => U.btn(l, () => { inp.value = s; render(); }, 'ghost'))),
        U.note('Erlaubt: + − * / ^ und Klammern, 2n statt 2*n, sum(k,0,n,…), prod(k,1,n,…), fact(n) oder n!, fib(n) = Fₙ, binom(n,k), abs(…); Vergleiche = < > <= >= !=. Gerechnet wird exakt mit Brüchen.'),
        res, U.row(U.askBtn(() => ctx, 'Hilf mir, diesen Induktionsbeweis sauber aufzuschreiben. Wo genau wird die IV benutzt, und warum ist der Startwert so?')));
      render();
    },
  });

  // ---------------------------------------------------------------------
  // 6 · Beweis-Puzzle (Parsons)
  // ---------------------------------------------------------------------
  BB.tool('eima-beweispuzzle', {
    title: 'Beweis-Puzzle',
    blurb: 'Die Schritte der B-Beweise in die richtige Reihenfolge bringen. Ablenker erkennen. Danach steht der ganze Beweis da.',
    sections: ['eima-checkliste', 'eima-2.2', 'eima-2.3', 'eima-2.4', 'eima-2.5', 'eima-3.1', 'eima-3.2', 'eima-3.4', 'eima-3.5'],
    mount(root, api) {
      const U = ui(api), { h, M } = U;
      const hash = (typeof location !== 'undefined' ? location.hash : '').slice(1);
      const first = Math.max(0, PUZZLES.findIndex((p) => p.sec === hash));
      const sel = U.select('eima-pz-sel', PUZZLES.map((p, i) => [String(i), `${p.id} · ${p.title}`]), String(first));
      const head = h('div'), pool = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px' } }), ans = h('ol', { class: 'steps', style: { gap: '6px' } });
      const fb = h('div');
      let pz, items, answer;
      const itemBtn = (txt, onclick, extra) => h('button', Object.assign({ type: 'button', class: 'btn ghost', onclick, style: { justifyContent: 'flex-start', textAlign: 'left', width: '100%', whiteSpace: 'normal', lineHeight: '1.45' }, html: M(txt) }, extra || {}));
      function load() {
        pz = PUZZLES[+sel.value];
        items = shuffle(puzzleFlat(pz).map((x) => x.text).concat(pz.dis.map((d) => d[0])));
        answer = [];
        head.replaceChildren(U.out(h('div', { html: `<b>Satz ${api.esc(pz.id)}.</b> ` + M(pz.claim) })));
        fb.replaceChildren();
        draw();
      }
      function draw(mark) {
        pool.replaceChildren(...items.filter((t) => !answer.includes(t)).map((t) => itemBtn(t, () => { answer.push(t); fb.replaceChildren(); draw(); })));
        if (!pool.children.length) pool.append(U.note('Alle Schritte verwendet.'));
        ans.replaceChildren(...answer.map((t, i) => h('li', null, h('div', { style: { display: 'flex', gap: '6px', alignItems: 'flex-start' } },
          itemBtn(t, null, { style: { justifyContent: 'flex-start', textAlign: 'left', width: '100%', whiteSpace: 'normal', lineHeight: '1.45', cursor: 'default', borderColor: mark === i ? 'var(--bad)' : mark != null && i < mark ? 'var(--ok)' : null } }),
          h('button', { type: 'button', class: 'btn ghost', title: 'Schritt entfernen', 'aria-label': 'Schritt entfernen', onclick: () => { answer.splice(i, 1); fb.replaceChildren(); draw(); } }, '✕')))));
        if (!answer.length) ans.append(h('li', { class: 'note', style: { listStyle: 'none' } }, 'Tippe unten auf den ersten Schritt.'));
      }
      function check() {
        const r = puzzleCheck(pz, answer);
        if (r.done) return solved(true);
        if (r.wrong >= 0) {
          const d = pz.dis.find((x) => x[0] === answer[r.wrong]);
          draw(r.wrong);
          fb.replaceChildren(U.out(h('p', { class: 'bad', style: { margin: 0 }, html: `Schritt ${r.wrong + 1} passt nicht. ` + (d ? '<b>Ablenker:</b> ' + M(d[1]) : r.wrong >= puzzleFlat(pz).length ? 'Der Beweis ist schon vorher fertig.' : 'Dieser Schritt gehört an eine andere Stelle.') })));
        } else {
          draw(answer.length);
          fb.replaceChildren(U.out(h('p', { class: 'ok', style: { margin: 0 } }, answer.length ? `Bis hier richtig (${answer.length} von ${puzzleFlat(pz).length}). Weiter so.` : 'Noch nichts gelegt.')));
        }
      }
      function solved(byUser) {
        const flat = puzzleFlat(pz);
        if (!byUser) { answer = flat.map((x) => x.text); }
        draw(byUser ? answer.length : null);
        fb.replaceChildren(U.out(h('p', { class: byUser ? 'ok' : 'muted', style: { margin: '0 0 6px' }, html: byUser ? '<b>Richtig, der Beweis steht.</b>' : 'Lösung:' }),
          h('div', { html: `<b>Satz ${api.esc(pz.id)}.</b> ` + M(pz.claim) }), h('p', { style: { margin: '6px 0' }, html: '<i>Beweis.</i> ' + flat.map((x) => M(x.text)).join(' ') + ' □' }),
          h('p', { class: 'note', style: { margin: 0 }, html: '<b>Technik:</b> ' + M(pz.tech) + (flat.some((x, i) => i && flat[i - 1].block === x.block) ? ' Einige Schritte sind untereinander vertauschbar.' : '') }),
          pz.dis.length ? h('p', { class: 'note', style: { margin: '4px 0 0' }, html: '<b>Ablenker:</b> ' + pz.dis.map(([d, w]) => `„${M(d)}“ – ${M(w)}`).join(' ') }) : null));
      }
      sel.onchange = load;
      const ctx = () => `Beweis-Puzzle zu Satz ${pz.id} (${pz.title}): ${pz.claim}\nMeine Reihenfolge bisher:\n` + answer.map((t, i) => `${i + 1}. ${t}`).join('\n') + `\nTechnik: ${pz.tech}`;
      root.append(U.row(U.field('Satz', sel, true)), head,
        h('div', { class: 'muted', style: { fontSize: '13px' } }, 'Dein Beweis'), ans,
        U.row(U.btn('Prüfen', check), U.btn('Neu mischen', load, 'secondary'), U.btn('Lösung zeigen', () => solved(false), 'ghost')), fb,
        h('div', { class: 'muted', style: { fontSize: '13px' } }, 'Verfügbare Schritte (antippen zum Anhängen)'), pool,
        U.row(U.askBtn(ctx, 'Erklär mir, warum die Schritte dieses Beweises in genau dieser Reihenfolge kommen und wo welche Voraussetzung benutzt wird.')));
      load();
    },
  });

  // ---------------------------------------------------------------------
  // 7 · Schubfach & Zählen
  // ---------------------------------------------------------------------
  const nums = (s) => String(s).trim().split(/[\s,;]+/).filter(Boolean).map(Number);
  BB.tool('eima-schubfach', {
    title: 'Schubfach & Zählen',
    blurb: 'Schubfachprinzip (3.4.1) mit Kollision und ⌈m/n⌉, Sym(M_n) mit Transpositionen und n!, Prüfer zu 3.4.5 (injektiv ⇔ surjektiv) und das Gegenbeispiel S: ℕ → ℕ.',
    sections: ['eima-3.4'],
    mount(root, api) {
      const U = ui(api), { h, T } = U;
      const mIn = U.num('eima-sf-m', 7, 0, 60), nIn = U.num('eima-sf-n', 5, 1, 30), vIn = U.input('eima-sf-v', '0 3 1 4 2 3 0');
      const res = h('div'); let ctx = '';
      function rand() { const m = +mIn.value, n = +nIn.value; vIn.value = Array.from({ length: m }, () => Math.floor(Math.random() * n)).join(' '); render(); }
      function render() {
        const m = Math.floor(+mIn.value), n = Math.floor(+nIn.value), vals = nums(vIn.value);
        let r;
        try {
          if (!(n >= 1)) throw new Error('n muss mindestens 1 sein.');
          if (vals.length !== m) throw new Error(`Gib genau m = ${m} Werte f(0), …, f(${m - 1}) an (jetzt ${vals.length}).`);
          r = pigeon(m, n, vals);
        } catch (e) { res.replaceChildren(U.bad(e.message)); ctx = ''; return; }
        const tbl = U.grid(r.loads.map((_, k) => `Schublade ${k}`), [r.loads.map((l) => ({ html: l.length ? l.join(', ') : '<span class="muted">leer</span>', cls: l.length > 1 ? 'hl' : null }))]);
        const st = [`${T(`f: M_{${m}} \\to M_{${n}}`)}, Objekt ${T('i')} kommt in Schublade ${T('f(i)')}.`];
        st.push(r.collision ? `<b class="warn">Kollision:</b> ${T(`f(${r.collision[0]}) = f(${r.collision[1]}) = ${r.collision[2]}`)}, also ist ${T('f')} nicht injektiv.` : `<span class="ok">Keine Kollision:</span> ${T('f')} ist injektiv.` + (m > n ? '' : ` Das geht nur, weil ${T(`m = ${m} \\le n = ${n}`)}.`));
        if (m > n) st.push(`Wegen ${T(`m = ${m} > n = ${n}`)} muss es nach 3.4.1 eine Kollision geben – egal wie man verteilt.`);
        if (m) st.push(`Mindestens eine Schublade enthält ${T(`\\lceil m/n \\rceil = \\lceil ${m}/${n} \\rceil = ${r.ceil}`)} Objekte (hier maximal ${r.maxLoad}).`);
        res.replaceChildren(U.out(tbl), U.out(U.steps(st)));
        ctx = `Schubfach: m = ${m} Objekte, n = ${n} Schubladen, f = (${vals.join(', ')}). ${r.collision ? `Kollision f(${r.collision[0]}) = f(${r.collision[1]}) = ${r.collision[2]}.` : 'Keine Kollision.'} ⌈m/n⌉ = ${r.ceil}.`;
      }
      [mIn, nIn, vIn].forEach((x) => x.addEventListener('input', render));
      // Sym(M_n)
      const sN = U.select('eima-sf-sym', [1, 2, 3, 4].map((k) => [String(k), 'n = ' + k]), '3'), sRes = h('div');
      function renderSym() {
        const n = +sN.value, ps = permutations(n);
        const tauT = (ts) => (ts.length ? ts.map(([a, b]) => `\\tau_{${a},${b}}`).join(' \\circ ') : '\\mathrm{id}');
        sRes.replaceChildren(U.out(U.p(`${T(`|\\mathrm{Sym}(M_${n})| = ${n}! = ${factN(n)}`)} (3.4.7). Spalte σ: die Werte ${T(`\\sigma(0), \\dots, \\sigma(${n - 1})`)}.`),
          U.grid(['σ', 'als Transpositionen', '#'], ps.map((p) => { const ts = transpositions(p); return [`<span class="mono">${p.join(' ')}</span>`, T(tauT(ts)), String(ts.length)]; })),
          U.note('Zerlegung wie im Beweis von 3.4.5: g = τ_{σ(n−1),n−1} ∘ σ hält n−1 fest; dann mit n−2 weiter. Es gilt τ ∘ τ = id (2.5.16).')));
      }
      sN.onchange = renderSym;
      // 3.4.5
      const fIn = U.input('eima-sf-f', '2 0 3 1'), fRes = h('div'); let fCtx = '';
      function renderF() {
        let c; const vals = nums(fIn.value);
        try { if (!vals.length) throw new Error('Bitte Werte f(0), …, f(n−1) angeben.'); c = selfMapCheck(vals); } catch (e) { fRes.replaceChildren(U.bad(e.message)); return; }
        const n = c.n, st = [`${T(`f: M_${n} \\to M_${n}`)} mit Werten ${T(`(${vals.join(', ')})`)}.`,
          c.inj ? '<span class="ok">injektiv</span>' : `<span class="bad">nicht injektiv</span>: ${T(`f(${c.dup[0]}) = f(${c.dup[1]}) = ${c.dup[2]}`)}`,
          c.surj ? '<span class="ok">surjektiv</span>' : `<span class="bad">nicht surjektiv</span>: ${T(c.miss.join(', '))} ${c.miss.length > 1 ? 'haben' : 'hat'} kein Urbild`,
          `<b>${c.inj === c.surj ? '<span class="ok">Wie 3.4.5 sagt: beides oder keines.</span>' : '<span class="bad">Widerspruch zu 3.4.5?!</span>'}</b>`];
        if (c.inj && n > 1) {
          const a = vals[n - 1], g = vals.map((v) => (v === a ? n - 1 : v === n - 1 ? a : v));
          st.push(`Erster Beweisschritt: ${T(`g = \\tau_{${a},${n - 1}} \\circ f`)} hat die Werte ${T(`(${g.join(', ')})`)}, also ${T(`g(${n - 1}) = ${n - 1}`)}; ${T('g')} eingeschränkt auf ${T(`M_${n - 1}`)} ist injektiv nach ${T(`M_${n - 1}`)}.`);
        }
        fRes.replaceChildren(U.out(U.steps(st)));
        fCtx = `3.4.5: f: M_${n} → M_${n} mit (${vals.join(', ')}): injektiv ${c.inj}, surjektiv ${c.surj}.`;
      }
      fIn.addEventListener('input', renderF);
      root.append(
        U.row(U.field('m Objekte', mIn), U.field('n Schubladen', nIn), U.field('f(0), …, f(m−1)', vIn, true), U.btn('Zufällig verteilen', rand, 'secondary')),
        res, U.row(U.askBtn(() => ctx, 'Erklär mir das Schubfachprinzip an diesem Beispiel und wie der Beweis von 3.4.1 funktioniert.')),
        U.h3('Sym(M_n) und Transpositionen'), U.row(U.field('Größe', sN)), sRes,
        U.h3('3.4.5: endlich, injektiv ⇔ surjektiv'),
        U.row(U.field('Werte f(0), …, f(n−1) in M_n', fIn, true), U.btn('nicht injektiv', () => { fIn.value = '1 1 3 0'; renderF(); }, 'ghost'), U.btn('bijektiv', () => { fIn.value = '2 0 3 1'; renderF(); }, 'ghost')),
        fRes, U.out(U.p(`<b>Unendlich geht das schief:</b> ${T('S: \\mathbb N \\to \\mathbb N,\\ n \\mapsto n+1')}: ${T('0 \\mapsto 1,\\ 1 \\mapsto 2,\\ 2 \\mapsto 3, \\dots')} ist injektiv (Nat1), aber ${T('0 \\notin S(\\mathbb N)')} (Nat2), also nicht surjektiv.`)),
        U.row(U.askBtn(() => fCtx, 'Erklär mir an diesem Beispiel den Beweis von 3.4.5 und warum er für ℕ nicht funktioniert.')));
      render(); renderSym(); renderF();
    },
  });

  // ---------------------------------------------------------------------
  // 8 · Primzahl-Labor
  // ---------------------------------------------------------------------
  function treeSvg(t) {
    let leaf = 0;
    const place = (node, d) => {
      if (node.prime) { node.x = 36 + 62 * leaf++; } else { node.kids.forEach((k) => place(k, d + 1)); node.x = (node.kids[0].x + node.kids[1].x) / 2; }
      node.y = 26 + d * 56; return node;
    };
    place(t, 0);
    let s = '', maxY = 0;
    const draw = (node) => {
      maxY = Math.max(maxY, node.y);
      if (!node.prime) node.kids.forEach((k) => { s += `<line x1="${node.x}" y1="${node.y + 12}" x2="${k.x}" y2="${k.y - 12}" stroke="var(--line)" stroke-width="1.5"/>`; draw(k); });
      const w = Math.max(34, String(node.n).length * 8.5 + 14);
      s += `<rect x="${node.x - w / 2}" y="${node.y - 12}" width="${w}" height="24" rx="12" fill="${node.prime ? 'var(--accent-soft)' : 'var(--surface)'}" stroke="${node.prime ? 'var(--accent)' : 'var(--muted)'}" stroke-width="1.4"/>` +
        `<text x="${node.x}" y="${node.y + 4.5}" text-anchor="middle" font-size="13" fill="var(--ink)" ${MONO}>${node.n}</text>`;
    };
    draw(t);
    const W = Math.max(120, 62 * leaf + 10);
    return `<svg viewBox="0 0 ${W} ${maxY + 26}" width="${W}" height="${maxY + 26}" role="img" aria-label="Rekursionsbaum der Primfaktorzerlegung">${s}</svg>`;
  }
  BB.tool('eima-primzahlen', {
    title: 'Primzahl-Labor',
    blurb: 'Primfaktorzerlegung als Rekursionsbaum wie im Beweis von 3.5.3, Teilbarkeit m ∣ n mit Zeuge, Euklids Beweis (3.5.4) zum Nachrechnen.',
    sections: ['eima-3.5'],
    mount(root, api) {
      const U = ui(api), { h, T } = U;
      const nIn = U.input('eima-pr-n', '360', { inputmode: 'numeric' }), res = h('div'); let ctx = '';
      function render() {
        let t; const n = Number(nIn.value.trim());
        try { t = factorTree(n); } catch (e) { res.replaceChildren(U.bad(e.message)); ctx = ''; return; }
        const st = [];
        const walk = (x) => { if (x.prime) return; st.push(`${T(String(x.n))} ist nicht prim: ${T(`${x.n} = ${x.a} \\cdot ${x.b}`)} mit ${T(`1 < ${x.a}, ${x.b} < ${x.n}`)}; nach IV sind beide Produkte von Primzahlen.`); x.kids.forEach(walk); };
        walk(t);
        const ps = treeLeaves(t);
        st.push(t.prime ? `${T(String(n))} ist prim: Das Produkt hat nur einen Faktor (${T('k = 0')}).` : `Blätter aneinanderhängen: ${T(`${n} = ${ps.slice().sort((a, b) => a - b).join(' \\cdot ')} = ${powTex(ps)}`)}`);
        res.replaceChildren(U.out(U.svg(treeSvg(t)), U.note('Markiert: Primzahlen (Blätter). Gewählt wird jeweils der größte Teiler a ≤ √n – jeder Teiler 1 < a < n ginge.')), U.out(U.steps(st)));
        ctx = `Primfaktorzerlegung (3.5.3) von ${n}: ${ps.sort((a, b) => a - b).join(' · ')}. Rekursion: ` + st.map((x) => x.replace(/<[^>]+>/g, '')).join(' ');
      }
      nIn.addEventListener('input', render);
      const mIn = U.input('eima-pr-dm', '7', { inputmode: 'numeric' }), dIn = U.input('eima-pr-dn', '91', { inputmode: 'numeric' }), dRes = h('div');
      function renderD() {
        let r;
        try { r = dividesInfo(Number(mIn.value), Number(dIn.value)); } catch (e) { dRes.replaceChildren(U.bad(e.message)); return; }
        dRes.replaceChildren(U.out(h('p', { style: { margin: 0 }, html: r.divides ? `${T(`${r.m} \\mid ${r.n}`)}: Zeuge ${T(`l = ${r.l}`)}, denn ${T(`${r.n} = ${r.m} \\cdot ${r.l}`)} (3.5.1).`
          : `${T(`${r.m} \\nmid ${r.n}`)}: ${T(`${r.n} = ${r.m} \\cdot ${r.l} + ${r.r}`)} mit Rest ${T(`0 < ${r.r} < ${r.m}`)}, also gibt es kein ${T('l \\in \\mathbb N')} mit ${T(`${r.n} = ${r.m} \\cdot l`)}.` })));
      }
      [mIn, dIn].forEach((x) => x.addEventListener('input', renderD));
      const eIn = U.input('eima-pr-eu', '2, 3, 5, 7, 11, 13'), eRes = h('div'); let eCtx = '';
      function renderE() {
        let r; const ps = nums(eIn.value);
        try { r = euclid(ps); } catch (e) { eRes.replaceChildren(U.bad(e.message)); eCtx = ''; return; }
        const facs = r.fac.map(String);
        const st = [`Angenommen, ${T(`\\{${ps.join(', ')}\\}`)} wären alle Primzahlen.`, `${T(`n = 1 + ${ps.join(' \\cdot ')} = 1 + ${r.prod} = ${r.n}`)}`,
          r.isPrime ? `${T(String(r.n))} ist selbst prim – und steht nicht in der Liste.` : `${T(`${r.n} = ${facs.join(' \\cdot ')}`)}${r.unresolved ? ` ${T('\\cdot')} ${T(String(r.unresolved))} <span class="note">(Rest nicht weiter zerlegt; seine Primteiler sind > 2·10⁶)</span>` : ''}: <b>nicht prim</b>, aber jeder Primteiler fehlt in der Liste.`,
          `Jedes ${T('p_i')} teilt ${T(String(r.prod))}; teilte es auch ${T('n')}, dann auch ${T(`n - ${r.prod} = 1`)}. Also: ${r.inList.length ? '<span class="bad">Fehler?</span>' : `<span class="ok">kein Primteiler von n ist in der Liste</span> – Widerspruch zur Annahme (3.5.4).`}`];
        eRes.replaceChildren(U.out(U.steps(st)));
        eCtx = `Euklid (3.5.4) mit ${ps.join(', ')}: n = ${r.n} = ${facs.join(' · ')}${r.unresolved ? ' · ' + r.unresolved : ''}.`;
      }
      eIn.addEventListener('input', renderE);
      const P8 = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29];
      root.append(U.row(U.field('n (2 bis 10¹²)', nIn, '1 1 160px'), ...['360', '1001', '30031', '97', '1024'].map((x) => U.btn(x, () => { nIn.value = x; render(); }, 'ghost'))),
        res, U.row(U.askBtn(() => ctx, 'Erklär mir an diesem Baum den Beweis von 3.5.3 mit starker Induktion.')),
        U.h3('Teilbarkeit m ∣ n (3.5.1)'), U.row(U.field('m', mIn, '0 1 90px'), U.field('n', dIn, '0 1 120px')), dRes,
        U.h3('Euklid: unendlich viele Primzahlen (3.5.4)'),
        U.row(U.field('Liste p₁, …, p_N', eIn, true)),
        U.row([2, 3, 4, 5, 6, 7, 8, 10].map((k) => U.btn(`erste ${k}`, () => { eIn.value = P8.slice(0, k).join(', '); renderE(); }, 'ghost'))),
        eRes, U.row(U.askBtn(() => eCtx, 'Erklär mir Euklids Beweis an diesem Beispiel. Warum muss 1 + p₁⋯p_N nicht selbst prim sein?')));
      render(); renderD(); renderE();
    },
  });
})();
