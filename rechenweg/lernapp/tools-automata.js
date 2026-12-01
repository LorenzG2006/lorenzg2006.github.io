/* Beweis und Bit – GDS-Werkzeuge zu Kapitel 6–9:
   Prädikatenlogik, endliche Automaten, formale Sprachen, Petri-Netze.
   Oberer Teil: reine Logik (in Node testbar), unterer Teil: Oberfläche (nur im Browser mit BB). */
(function () {
  'use strict';

  // =====================================================================
  //  Allgemeine Hilfen
  // =====================================================================
  const EPS = 'ε';
  const uniq = (a) => [...new Set(a)];
  const symSort = (a, b) => String(a).localeCompare(String(b), 'de', { numeric: true });
  const escX = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rnd = (n) => Math.floor(Math.random() * n);
  const range = (n) => Array.from({ length: n }, (_, i) => i);

  // =====================================================================
  //  Automaten: Darstellung und Parser
  //  A = { states:[..], alphabet:[..], start, finals:Set, delta:{q:{a:[..]}}, eps:{q:[..]} }
  // =====================================================================
  function newAut() { return { states: [], alphabet: [], start: null, finals: new Set(), delta: {}, eps: {} }; }
  function addState(A, q) { if (!Object.prototype.hasOwnProperty.call(A.delta, q)) { A.states.push(q); A.delta[q] = {}; A.eps[q] = []; } }

  function parseAutomaton(text) {
    const A = newAut();
    const errors = [], warnings = [];
    const addSym = (a) => { if (!A.alphabet.includes(a)) A.alphabet.push(a); };
    String(text).split(/\r?\n/).forEach((raw, i) => {
      const line = raw.replace(/#.*/, '').trim();
      if (!line) return;
      const nr = `Zeile ${i + 1}`;
      const m = /^(\S+)\s*(.*)$/.exec(line);
      const kw = m[1].toLowerCase().replace(/:$/, '');
      const rest = () => m[2].split(/[\s,]+/).filter(Boolean);
      if (kw === 'start') {
        const r = rest();
        if (r.length !== 1) errors.push(`${nr}: Nach „start“ genau einen Zustand angeben.`);
        else { if (A.start && A.start !== r[0]) errors.push(`${nr}: Es darf nur einen Startzustand geben.`); A.start = r[0]; addState(A, r[0]); }
      } else if (['final', 'finals', 'end', 'ende', 'f'].includes(kw)) {
        rest().forEach((q) => { addState(A, q); A.finals.add(q); });
      } else if (kw === 'alphabet' || kw === 'sigma') {
        rest().forEach((a) => { if ([...a].length !== 1) errors.push(`${nr}: Zeichen „${a}“ muss genau ein Buchstabe sein.`); else addSym(a); });
      } else if (['states', 'zustände', 'zustaende'].includes(kw)) {
        rest().forEach((q) => addState(A, q));
      } else {
        const t = /^(\S+)\s+(\S+)\s*(.*)$/.exec(line);
        if (!t) { errors.push(`${nr}: Erwartet „Zustand Zeichen Ziel1,Ziel2“, z. B. „q0 0 q0,q1“.`); return; }
        const [, q, a, tg] = t;
        addState(A, q);
        const targets = tg.split(/[\s,]+/).filter((s) => s && s !== '-');
        if (!targets.length) warnings.push(`${nr}: Übergang ohne Ziel (zählt als leere Menge).`);
        targets.forEach((r) => addState(A, r));
        if (a === 'eps' || a === EPS || a === 'epsilon') {
          for (const r of targets) if (!A.eps[q].includes(r)) A.eps[q].push(r);
        } else if ([...a].length !== 1) {
          errors.push(`${nr}: Zeichen „${a}“ muss genau ein Buchstabe sein (oder „eps“ für ε).`);
        } else {
          addSym(a);
          const cur = A.delta[q][a] || (A.delta[q][a] = []);
          for (const r of targets) if (!cur.includes(r)) cur.push(r);
        }
      }
    });
    if (!A.states.length) errors.push('Der Automat hat keine Zustände.');
    else if (!A.start) { A.start = A.states[0]; warnings.push(`Kein Startzustand angegeben, ich nehme ${A.start}.`); }
    A.alphabet.sort(symSort);
    return { A, errors, warnings };
  }

  function automatonToText(A) {
    const L = [`start ${A.start}`, `final ${[...A.finals].join(' ')}`];
    for (const q of A.states) {
      for (const a of A.alphabet) if ((A.delta[q][a] || []).length) L.push(`${q} ${a} ${A.delta[q][a].join(',')}`);
      if (A.eps[q].length) L.push(`${q} eps ${A.eps[q].join(',')}`);
    }
    return L.join('\n');
  }

  function cloneAut(A) {
    return {
      states: A.states.slice(), alphabet: A.alphabet.slice(), start: A.start, finals: new Set(A.finals),
      delta: Object.fromEntries(A.states.map((q) => [q, Object.fromEntries(Object.entries(A.delta[q]).map(([a, t]) => [a, t.slice()]))])),
      eps: Object.fromEntries(A.states.map((q) => [q, (A.eps[q] || []).slice()])),
    };
  }

  function automatonKind(A) {
    const hasEps = A.states.some((q) => A.eps[q].length);
    let det = !hasEps, complete = true;
    for (const q of A.states) for (const a of A.alphabet) {
      const t = A.delta[q][a] || [];
      if (t.length > 1) det = false;
      if (t.length === 0) complete = false;
    }
    return { hasEps, det, complete, dfa: det && complete };
  }

  function sortStates(A, arr) {
    const idx = new Map(A.states.map((q, i) => [q, i]));
    return uniq(arr).sort((a, b) => idx.get(a) - idx.get(b));
  }
  function closure(A, set) {
    const out = new Set(set), st = [...set];
    while (st.length) { const q = st.pop(); for (const r of A.eps[q] || []) if (!out.has(r)) { out.add(r); st.push(r); } }
    return sortStates(A, [...out]);
  }
  function move(A, set, a) {
    const out = [];
    for (const q of set) for (const r of (A.delta[q] && A.delta[q][a]) || []) out.push(r);
    return sortStates(A, out);
  }
  const setName = (s) => (s.length ? '{' + s.join(',') + '}' : '∅');

  // Lauf eines (N)EA auf einem Wort: Folge der aktiven Mengen (nach ε-Hülle)
  function simulate(A, word) {
    const syms = [...String(word)];
    const trace = [{ sym: null, moved: null, set: closure(A, [A.start]) }];
    for (const c of syms) {
      const prev = trace[trace.length - 1].set;
      const moved = move(A, prev, c);
      trace.push({ sym: c, moved, set: closure(A, moved) });
    }
    const unknown = uniq(syms.filter((c) => !A.alphabet.includes(c)));
    const last = trace[trace.length - 1].set;
    return { word: syms.join(''), trace, unknown, accepted: last.some((q) => A.finals.has(q)) };
  }

  // =====================================================================
  //  Potenzmengenkonstruktion (nur erreichbare Teilmengen)
  // =====================================================================
  function subsetConstruction(A, limit = 256) {
    const key = (s) => s.join('\u0001');
    const start = closure(A, [A.start]);
    const rows = [{ set: start, disc: 0 }];
    const index = new Map([[key(start), 0]]);
    const queue = [start];
    const log = [{ kind: 'start', set: start, queue: [start] }];
    while (queue.length) {
      const S = queue.shift();
      const row = rows[index.get(key(S))];
      row.trans = {}; row.moved = {};
      const fresh = [];
      for (const a of A.alphabet) {
        const mv = move(A, S, a), T = closure(A, mv);
        row.trans[a] = T; row.moved[a] = mv;
        if (!index.has(key(T))) {
          if (rows.length >= limit) throw new Error(`Mehr als ${limit} erreichbare Teilmengen – das ist zu groß für die Anzeige.`);
          index.set(key(T), rows.length); rows.push({ set: T, disc: log.length }); queue.push(T); fresh.push(T);
        }
      }
      row.proc = log.length;
      log.push({ kind: 'process', set: S, trans: row.trans, moved: row.moved, fresh, queue: queue.slice() });
    }
    rows.forEach((r) => { r.accepting = r.set.some((q) => A.finals.has(q)); r.name = setName(r.set); });
    const D = newAut();
    D.alphabet = A.alphabet.slice();
    rows.forEach((r) => addState(D, r.name));
    D.start = rows[0].name;
    rows.forEach((r) => { if (r.accepting) D.finals.add(r.name); for (const a of A.alphabet) D.delta[r.name][a] = [setName(r.trans[a])]; });
    return { rows, log, D };
  }

  // DEA mit fehlenden Übergängen um eine Falle ⊥ ergänzen. null, wenn nicht deterministisch.
  function completeDFA(A) {
    const k = automatonKind(A);
    if (!k.det) return null;
    if (k.complete) return { D: A, trap: null };
    const D = cloneAut(A);
    let trap = '⊥';
    while (Object.prototype.hasOwnProperty.call(D.delta, trap)) trap += "'";
    addState(D, trap);
    for (const q of D.states) for (const a of D.alphabet) if (!(D.delta[q][a] || []).length) D.delta[q][a] = [trap];
    return { D, trap };
  }

  const nxt = (D, q, a) => D.delta[q][a][0];

  function reachableStates(D) {
    const seen = new Set([D.start]), queue = [D.start];
    while (queue.length) { const q = queue.shift(); for (const a of D.alphabet) { const r = nxt(D, q, a); if (!seen.has(r)) { seen.add(r); queue.push(r); } } }
    return seen;
  }

  function renameDFA(D, prefix = 'q') {
    const order = [], seen = new Set([D.start]), queue = [D.start];
    while (queue.length) { const q = queue.shift(); order.push(q); for (const a of D.alphabet) { const r = nxt(D, q, a); if (!seen.has(r)) { seen.add(r); queue.push(r); } } }
    for (const q of D.states) if (!seen.has(q)) order.push(q);
    const map = new Map(order.map((q, i) => [q, prefix + i]));
    const R = newAut();
    R.alphabet = D.alphabet.slice();
    order.forEach((q) => addState(R, map.get(q)));
    R.start = map.get(D.start);
    for (const q of order) { if (D.finals.has(q)) R.finals.add(map.get(q)); for (const a of D.alphabet) R.delta[map.get(q)][a] = [map.get(nxt(D, q, a))]; }
    return { D: R, map, order };
  }

  // =====================================================================
  //  Minimierung (Tabellenverfahren mit sichtbaren Runden)
  // =====================================================================
  function minimizeDFA(D) {
    const seen = reachableStates(D);
    const Q = D.states.filter((q) => seen.has(q));
    const removed = D.states.filter((q) => !seen.has(q));
    const ix = new Map(Q.map((q, i) => [q, i]));
    const key = (p, q) => { let i = ix.get(p), j = ix.get(q); if (i > j) [i, j] = [j, i]; return i + ',' + j; };
    const mark = new Map();
    const rounds = [];
    const r0 = [];
    for (let i = 0; i < Q.length; i++) for (let j = i + 1; j < Q.length; j++) {
      if (D.finals.has(Q[i]) !== D.finals.has(Q[j])) { const m = { p: Q[i], q: Q[j], round: 0 }; mark.set(i + ',' + j, m); r0.push(m); }
    }
    rounds.push(r0);
    for (let r = 1; r < 1000; r++) {
      const fresh = [];
      for (let i = 0; i < Q.length; i++) for (let j = i + 1; j < Q.length; j++) {
        if (mark.has(i + ',' + j)) continue;
        for (const a of D.alphabet) {
          const p2 = nxt(D, Q[i], a), q2 = nxt(D, Q[j], a);
          if (p2 !== q2 && mark.has(key(p2, q2))) {
            const o = ix.get(p2) < ix.get(q2) ? [p2, q2] : [q2, p2];
            fresh.push({ p: Q[i], q: Q[j], round: r, a, p2: o[0], q2: o[1] });
            break;
          }
        }
      }
      if (!fresh.length) break;
      for (const f of fresh) mark.set(key(f.p, f.q), f);
      rounds.push(fresh);
    }
    const classes = [], classOf = new Map();
    for (let i = 0; i < Q.length; i++) {
      if (classOf.has(Q[i])) continue;
      const g = [Q[i]];
      for (let j = i + 1; j < Q.length; j++) if (!mark.has(i + ',' + j)) g.push(Q[j]);
      const c = classes.length; classes.push(g); g.forEach((q) => classOf.set(q, c));
    }
    const cname = (g) => (g.length === 1 ? g[0] : '[' + g.join(',') + ']');
    const M = newAut();
    M.alphabet = D.alphabet.slice();
    classes.forEach((g) => addState(M, cname(g)));
    M.start = cname(classes[classOf.get(D.start)]);
    classes.forEach((g) => {
      const n = cname(g);
      if (D.finals.has(g[0])) M.finals.add(n);
      for (const a of D.alphabet) M.delta[n][a] = [cname(classes[classOf.get(nxt(D, g[0], a))])];
    });
    return { Q, removed, mark, key, rounds, classes, classOf, M, cname };
  }

  function dfaAccepts(D, w) {
    let q = D.start;
    for (const c of String(w)) { if (!D.alphabet.includes(c)) return false; q = nxt(D, q, c); }
    return D.finals.has(q);
  }

  // Kürzestes Wort, auf dem sich zwei totale DEAs über demselben Alphabet unterscheiden (Produktautomat, BFS)
  function dfaDifference(D1, D2) {
    const start = [D1.start, D2.start];
    const k = (p) => p[0] + '\u0001' + p[1];
    const par = new Map([[k(start), null]]);
    const queue = [start];
    while (queue.length) {
      const pr = queue.shift();
      if (D1.finals.has(pr[0]) !== D2.finals.has(pr[1])) {
        let w = '', cur = k(pr);
        while (par.get(cur)) { const [pk, a] = par.get(cur); w = a + w; cur = pk; }
        return { word: w, inFirst: D1.finals.has(pr[0]), visited: par.size };
      }
      for (const a of D1.alphabet) {
        const nx = [nxt(D1, pr[0], a), nxt(D2, pr[1], a)];
        if (!par.has(k(nx))) { par.set(k(nx), [k(pr), a]); queue.push(nx); }
      }
    }
    return null;
  }

  // Alle Wörter der Sprache bis Länge n (kürzeste zuerst, dann lexikographisch)
  function enumerateDFA(D, maxLen, limit = 400) {
    const rev = new Map(D.states.map((q) => [q, []]));
    for (const q of D.states) for (const a of D.alphabet) rev.get(nxt(D, q, a)).push(q);
    const live = new Set(D.finals), st = [...D.finals];
    while (st.length) { const q = st.pop(); for (const p of rev.get(q)) if (!live.has(p)) { live.add(p); st.push(p); } }
    const out = [];
    let truncated = false;
    let frontier = live.has(D.start) ? [['', D.start]] : [];
    for (let len = 0; len <= maxLen && frontier.length; len++) {
      for (const [w, q] of frontier) if (D.finals.has(q)) { if (out.length >= limit) { truncated = true; break; } out.push(w); }
      if (truncated || len === maxLen) break;
      const next = [];
      for (const [w, q] of frontier) for (const a of D.alphabet) { const r = nxt(D, q, a); if (live.has(r)) next.push([w + a, r]); }
      if (next.length > 200000) { truncated = true; break; }
      frontier = next;
    }
    return { words: out, truncated };
  }

  // =====================================================================
  //  Reguläre Ausdrücke: Parser, Thompson, Pipeline, Äquivalenz
  // =====================================================================
  function parseRegex(src) {
    const s = String(src);
    const toks = [];
    for (let i = 0; i < s.length;) {
      const c = s[i];
      if (/\s/.test(c) || c === '·' || c === '.') { i++; continue; }
      if (s.startsWith('eps', i)) { toks.push({ t: 'eps', v: 'eps', pos: i }); i += 3; continue; }
      if (s.startsWith('empty', i)) { toks.push({ t: 'empty', v: 'empty', pos: i }); i += 5; continue; }
      if (c === 'ε') { toks.push({ t: 'eps', v: c, pos: i }); i++; continue; }
      if (c === '∅') { toks.push({ t: 'empty', v: c, pos: i }); i++; continue; }
      if (c === '+' || c === '|' || c === '∪') { toks.push({ t: 'or', v: c, pos: i }); i++; continue; }
      if (c === '*') { toks.push({ t: 'star', v: c, pos: i }); i++; continue; }
      if (c === '(' || c === ')') { toks.push({ t: c, v: c, pos: i }); i++; continue; }
      if (/[A-Za-z0-9]/.test(c)) { toks.push({ t: 'sym', a: c, v: c, pos: i }); i++; continue; }
      throw new Error(`Unerwartetes Zeichen „${c}“ an Position ${i + 1}.`);
    }
    if (!toks.length) throw new Error('Der Ausdruck ist leer. Für das leere Wort schreib ε oder eps.');
    let k = 0;
    const peek = () => toks[k];
    const startsAtom = (tk) => tk && ['sym', 'eps', 'empty', '('].includes(tk.t);
    function union() {
      let l = cat();
      while (peek() && peek().t === 'or') { k++; const r = cat(); l = { t: 'union', l, r }; }
      return l;
    }
    function cat() {
      let l = null;
      while (startsAtom(peek())) { const r = star(); l = l ? { t: 'cat', l, r } : r; }
      if (!l) {
        const tk = peek();
        throw new Error(tk ? `Vor „${tk.v}“ an Position ${tk.pos + 1} fehlt ein Teilausdruck.` : 'Der Ausdruck endet zu früh.');
      }
      return l;
    }
    function star() {
      let a = atom();
      while (peek() && peek().t === 'star') { k++; a = { t: 'star', r: a }; }
      return a;
    }
    function atom() {
      const tk = toks[k++];
      if (tk.t === 'sym') return { t: 'sym', a: tk.a };
      if (tk.t === 'eps') return { t: 'eps' };
      if (tk.t === 'empty') return { t: 'empty' };
      const e = union();
      if (!peek() || peek().t !== ')') throw new Error(`Zur Klammer an Position ${tk.pos + 1} fehlt die schließende Klammer.`);
      k++;
      return e;
    }
    const ast = union();
    if (k < toks.length) throw new Error(`Unerwartetes „${toks[k].v}“ an Position ${toks[k].pos + 1}.`);
    return ast;
  }

  function regexStr(n, p = 0) {
    switch (n.t) {
      case 'sym': return n.a;
      case 'eps': return 'ε';
      case 'empty': return '∅';
      case 'union': { const s = regexStr(n.l, 1) + ' + ' + regexStr(n.r, 1); return p > 1 ? '(' + s + ')' : s; }
      case 'cat': { const s = regexStr(n.l, 2) + regexStr(n.r, 2); return p > 2 ? '(' + s + ')' : s; }
      case 'star': return regexStr(n.r, 3) + '*';
      default: return '?';
    }
  }
  function regexSyms(n, out = new Set()) {
    if (n.t === 'sym') out.add(n.a);
    if (n.l) regexSyms(n.l, out);
    if (n.r) regexSyms(n.r, out);
    return out;
  }

  // Thompson-Konstruktion: NEA mit ε-Übergängen, Zustände s0, s1, …
  function thompson(ast) {
    const A = newAut();
    let n = 0;
    const ns = () => { const q = 's' + n++; addState(A, q); return q; };
    const epsE = (a, b) => A.eps[a].push(b);
    function build(node) {
      switch (node.t) {
        case 'sym': { const s = ns(), f = ns(); A.delta[s][node.a] = [f]; return { s, f }; }
        case 'eps': { const s = ns(), f = ns(); epsE(s, f); return { s, f }; }
        case 'empty': { const s = ns(), f = ns(); return { s, f }; }
        case 'union': { const s = ns(); const l = build(node.l), r = build(node.r); const f = ns(); epsE(s, l.s); epsE(s, r.s); epsE(l.f, f); epsE(r.f, f); return { s, f }; }
        case 'cat': { const l = build(node.l), r = build(node.r); epsE(l.f, r.s); return { s: l.s, f: r.f }; }
        case 'star': { const s = ns(); const i = build(node.r); const f = ns(); epsE(s, i.s); epsE(s, f); epsE(i.f, i.s); epsE(i.f, f); return { s, f }; }
        default: throw new Error('Unbekannter Knoten');
      }
    }
    const r = build(ast);
    A.start = r.s; A.finals.add(r.f);
    A.alphabet = [...regexSyms(ast)].sort(symSort);
    return A;
  }

  function regexToDFA(src, extraAlphabet) {
    const ast = parseRegex(src);
    const N = thompson(ast);
    N.alphabet = uniq([...N.alphabet, ...(extraAlphabet || [])]).sort(symSort);
    if (N.states.length > 400) throw new Error('Der Ausdruck ist zu groß für dieses Werkzeug.');
    const sc = subsetConstruction(N);
    const ren = renameDFA(sc.D, 'q');
    const mn = minimizeDFA(ren.D);
    const M = renameDFA(mn.M, 'm').D;
    return { ast, N, sc, D: ren.D, map: ren.map, mn, M };
  }

  function regexEquivalence(src1, src2) {
    const a1 = regexSyms(parseRegex(src1)), a2 = regexSyms(parseRegex(src2));
    const sigma = uniq([...a1, ...a2]).sort(symSort);
    const r1 = regexToDFA(src1, sigma), r2 = regexToDFA(src2, sigma);
    const diff = dfaDifference(r1.M, r2.M);
    return { sigma, r1, r2, equal: !diff, diff };
  }

  // =====================================================================
  //  Pumping-Lemma-Spiel
  // =====================================================================
  const cnt = (w, c) => [...w].filter((x) => x === c).length;
  const isSq = (n) => { const r = Math.round(Math.sqrt(n)); return r * r === n; };
  const PUMP = [
    {
      id: 'anbn', name: '{aᵐbᵐ : m ≥ 0}', tex: 'L = \\{a^m b^m : m \\ge 0\\}', regular: false,
      member: (w) => /^a*b*$/.test(w) && cnt(w, 'a') === cnt(w, 'b'), tip: (n) => 'a'.repeat(n) + 'b'.repeat(n),
      why: 'Mit $w = a^n b^n$ liegt wegen $|xy| \\le n$ das Stück $y$ ganz im a-Block, also $y = a^j$ mit $j \\ge 1$. Dann hat $xy^0z = a^{n-j}b^n$ zu wenige a.',
    },
    {
      id: 'pal', name: 'Palindrome über {a,b}', tex: 'L = \\{w \\in \\{a,b\\}^{*} : w = w^{R}\\}', regular: false,
      member: (w) => /^[ab]*$/.test(w) && w === [...w].reverse().join(''), tip: (n) => 'a'.repeat(n) + 'b' + 'a'.repeat(n),
      why: 'Mit $w = a^n b a^n$ liegt $y$ im ersten a-Block. $xy^0z = a^{n-j} b a^n$ ist kein Palindrom mehr.',
    },
    {
      id: 'sq', name: '{a^(m²) : m ≥ 0}', tex: 'L = \\{a^{m^2} : m \\ge 0\\}', regular: false,
      member: (w) => /^a*$/.test(w) && isSq(w.length), tip: (n) => 'a'.repeat(n * n),
      why: 'Mit $w = a^{n^2}$ und $1 \\le |y| \\le n$ gilt $n^2 < |xy^2z| \\le n^2 + n < (n+1)^2$: keine Quadratzahl, also $xy^2z \\notin L$.',
    },
    {
      id: 'eq', name: 'Gleich viele a und b', tex: 'L = \\{w \\in \\{a,b\\}^{*} : |w|_a = |w|_b\\}', regular: false,
      member: (w) => /^[ab]*$/.test(w) && cnt(w, 'a') === cnt(w, 'b'), tip: (n) => 'a'.repeat(n) + 'b'.repeat(n),
      why: 'Mit $w = a^n b^n$ besteht $y$ nur aus a. Jedes $k \\ne 1$ zerstört das Gleichgewicht von a und b.',
    },
    {
      id: 'trap', name: 'Falle: a*b* = {aⁱbʲ : i, j ≥ 0}', tex: 'L = \\{a^i b^j : i, j \\ge 0\\}', regular: true, fixedN: 3,
      member: (w) => /^a*b*$/.test(w), tip: (n) => 'a'.repeat(n) + 'b'.repeat(n),
      why: '$L = L(a^{*}b^{*})$ ist regulär: ein DEA mit 3 Zuständen (nur a gelesen, schon b gelesen, Fehler) erkennt sie. Der Gegner wählt $n = 3$ und nimmt als $y$ einfach das erste Zeichen: Ist es ein a, entstehen $a^{i-1+k}b^j$, ist es ein b (dann $i = 0$), entstehen $b^{j-1+k}$ – immer in $L$. Das Pumping-Lemma ist hier wahr, deshalb kannst du nicht gewinnen.',
    },
  ];
  function decompositions(w, n) {
    const out = [];
    for (let i = 0; i < n && i < w.length; i++) for (let j = 1; i + j <= n && i + j <= w.length; j++) {
      out.push({ x: w.slice(0, i), y: w.slice(i, i + j), z: w.slice(i + j) });
    }
    return out;
  }
  const pumpWord = (d, k) => d.x + d.y.repeat(k) + d.z;
  const K_ORDER = [0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  function pumpAnalyze(lang, w, n) {
    const decs = decompositions(w, n).map((d) => {
      const failK = K_ORDER.find((k) => !lang.member(pumpWord(d, k)));
      return Object.assign(d, { failK: failK === undefined ? null : failK });
    });
    const survivors = decs.filter((d) => d.failK === null);
    let pick = survivors[0];
    if (!pick) pick = decs.reduce((b, d) => (K_ORDER.indexOf(d.failK) > K_ORDER.indexOf(b.failK) ? d : b), decs[0]);
    return { decs, allFail: decs.length > 0 && !survivors.length, survivors, pick };
  }

  // =====================================================================
  //  Grammatiken
  // =====================================================================
  const isVar = (s) => /^[A-Z]/.test(s);
  function tokenizeSyms(str) {
    const s = str.trim();
    const out = [];
    if (s === '' || s === 'ε' || s === 'eps') return out;
    for (let i = 0; i < s.length;) {
      const c = s[i];
      if (/\s/.test(c) || c === 'ε') { i++; continue; }
      if (/[A-Z]/.test(c)) { let j = i + 1; while (j < s.length && /[0-9'′_]/.test(s[j])) j++; out.push(s.slice(i, j)); i = j; continue; }
      const cp = String.fromCodePoint(s.codePointAt(i));
      out.push(cp); i += cp.length;
    }
    return out;
  }
  function parseGrammar(text) {
    const rules = [], errors = [];
    String(text).split(/\r?\n/).forEach((raw, i) => {
      const line = raw.trim();
      if (!line || line.startsWith('#') || line.startsWith('//')) return;
      const parts = line.split(/->|→|::=/);
      if (parts.length !== 2) { errors.push(`Zeile ${i + 1}: Erwartet „A -> α | β“.`); return; }
      const lhs = tokenizeSyms(parts[0]);
      if (!lhs.length) { errors.push(`Zeile ${i + 1}: Die linke Seite ist leer.`); return; }
      if (!lhs.some(isVar)) { errors.push(`Zeile ${i + 1}: Die linke Seite braucht mindestens eine Variable (Großbuchstabe).`); return; }
      for (const alt of parts[1].split('|')) rules.push({ lhs, rhs: tokenizeSyms(alt), line: i + 1 });
    });
    if (!rules.length && !errors.length) errors.push('Keine Produktionen gefunden.');
    const V = uniq(rules.flatMap((r) => [...r.lhs, ...r.rhs]).filter(isVar));
    const T = uniq(rules.flatMap((r) => [...r.lhs, ...r.rhs]).filter((s) => !isVar(s))).sort(symSort);
    const start = rules.length && rules[0].lhs.length === 1 ? rules[0].lhs[0] : 'S';
    const G = { rules, V, T, start };
    if (rules.length) Object.assign(G, grammarType(G));
    return { G, errors };
  }
  const ruleStr = (r) => `${r.lhs.join('')} → ${r.rhs.length ? r.rhs.join('') : 'ε'}`;
  function grammarType(G) {
    const R = G.rules;
    const cfBad = R.filter((r) => !(r.lhs.length === 1 && isVar(r.lhs[0])));
    const cf = !cfBad.length;
    const t3ok = (r) => r.rhs.length === 0 || (r.rhs.length === 1 && !isVar(r.rhs[0])) || (r.rhs.length === 2 && !isVar(r.rhs[0]) && isVar(r.rhs[1]));
    const t3Bad = cf ? R.filter((r) => !t3ok(r)) : cfBad;
    const startOnRhs = R.some((r) => r.rhs.includes(G.start));
    const t1ok = (r) => r.lhs.length <= r.rhs.length || (r.rhs.length === 0 && r.lhs.length === 1 && r.lhs[0] === G.start && !startOnRhs);
    const t1Bad = R.filter((r) => !t1ok(r));
    const type = cf && !t3Bad.length ? 3 : cf ? 2 : !t1Bad.length ? 1 : 0;
    return { type, cf, t3Bad, cfBad, t1Bad };
  }
  function expansions(G, form) {
    const res = [];
    if (G.cf) {
      const i = form.findIndex(isVar);
      if (i < 0) return res;
      for (const r of G.rules) if (r.lhs[0] === form[i]) res.push({ form: [...form.slice(0, i), ...r.rhs, ...form.slice(i + 1)], rule: r, pos: i });
    } else {
      for (const r of G.rules) {
        const L = r.lhs;
        for (let i = 0; i + L.length <= form.length; i++) {
          if (L.every((x, j) => form[i + j] === x)) res.push({ form: [...form.slice(0, i), ...r.rhs, ...form.slice(i + L.length)], rule: r, pos: i });
        }
      }
    }
    return res;
  }
  // Ableitung suchen (BFS = kürzeste Ableitung). Kontextfrei: Linksableitung. Sonst: beliebige Stelle.
  function derive(G, word, maxNodes = 150000) {
    const w = [...String(word)];
    const n = w.length;
    const maxLen = G.cf ? 2 * n + 4 : G.type === 1 ? Math.max(n, 1) : n + 4;
    const ok = (f) => {
      if (f.length > maxLen) return false;
      if (!G.cf) return true;
      let term = 0;
      for (const s of f) if (!isVar(s)) term++;
      if (term > n) return false;
      let i = 0;
      while (i < f.length && !isVar(f[i])) { if (f[i] !== w[i]) return false; i++; }
      let j = f.length - 1, k = n - 1;
      while (j >= i && !isVar(f[j])) { if (k < 0 || f[j] !== w[k]) return false; j--; k--; }
      return true;
    };
    const key = (f) => f.join('\u0001');
    const startF = [G.start];
    const par = new Map([[key(startF), null]]);
    const queue = [startF];
    let head = 0;
    while (head < queue.length) {
      const f = queue[head++];
      if (!f.some(isVar)) {
        if (f.join('') === w.join('')) {
          const chain = [];
          let cur = key(f);
          let form = f;
          while (true) {
            const p = par.get(cur);
            chain.unshift({ form, rule: p ? p.rule : null, pos: p ? p.pos : -1 });
            if (!p) break;
            cur = p.k; form = p.form;
          }
          return { found: true, chain, nodes: par.size, leftmost: G.cf };
        }
        continue;
      }
      if (par.size > maxNodes) return { found: false, nodes: par.size, limit: true, leftmost: G.cf };
      for (const e of expansions(G, f)) {
        const kk = key(e.form);
        if (par.has(kk) || !ok(e.form)) continue;
        par.set(kk, { k: key(f), form: f, rule: e.rule, pos: e.pos });
        queue.push(e.form);
      }
    }
    return { found: false, nodes: par.size, limit: false, leftmost: G.cf };
  }
  function generateWords(G, n, maxNodes = 120000, maxWords = 400) {
    const maxLen = G.cf ? 2 * n + 4 : G.type === 1 ? n : n + 4;
    const key = (f) => f.join('\u0001');
    const seen = new Set([key([G.start])]);
    const queue = [[G.start]];
    const words = new Set();
    let head = 0, limit = false;
    while (head < queue.length) {
      const f = queue[head++];
      if (!f.some(isVar)) { if (f.length <= n) words.add(f.join('')); if (words.size >= maxWords) { limit = true; break; } continue; }
      if (seen.size > maxNodes) { limit = true; break; }
      for (const e of expansions(G, f)) {
        const kk = key(e.form);
        if (seen.has(kk) || e.form.length > maxLen) continue;
        if (G.cf && e.form.filter((s) => !isVar(s)).length > n) continue;
        seen.add(kk); queue.push(e.form);
      }
    }
    const list = [...words].sort((a, b) => a.length - b.length || (a < b ? -1 : a > b ? 1 : 0));
    return { words: list, limit };
  }

  // =====================================================================
  //  Prädikatenlogik: Parser, Struktur, Auswertung, Negation nach innen
  // =====================================================================
  const FO_OPS = ['<->', '↔', '->', '→', '<=', '>=', '!=', '≤', '≥', '≠', '<', '>', '=', '!', '~', '¬', '&', '∧', '|', '∨', '(', ')', ',', '.', ':', '∀', '∃'];
  const FO_NORM = { '↔': '<->', '→': '->', '≤': '<=', '≥': '>=', '≠': '!=', '~': '!', '¬': '!', '∧': '&', '∨': '|' };
  function lexFO(src) {
    const s = String(src), toks = [];
    for (let i = 0; i < s.length;) {
      if (/\s/.test(s[i])) { i++; continue; }
      const op = FO_OPS.find((o) => s.startsWith(o, i));
      if (op) { toks.push({ k: 'op', v: FO_NORM[op] || op, pos: i }); i += op.length; continue; }
      let m = /^[A-Za-z_][A-Za-z0-9_']*/.exec(s.slice(i));
      if (m) { toks.push({ k: 'id', v: m[0], pos: i }); i += m[0].length; continue; }
      m = /^\d+/.exec(s.slice(i));
      if (m) { toks.push({ k: 'num', v: +m[0], pos: i }); i += m[0].length; continue; }
      throw new Error(`Unbekanntes Zeichen „${s[i]}“ an Position ${i + 1}.`);
    }
    return toks;
  }
  const REL_OPS = ['<', '<=', '>', '>=', '=', '!='];
  function parseFO(src) {
    const t = lexFO(src);
    if (!t.length) throw new Error('Die Formel ist leer.');
    let k = 0;
    const peek = (o) => t[k] && t[k].k === 'op' && t[k].v === o;
    const quantAt = () => {
      const a = t[k];
      if (!a) return null;
      if (a.k === 'op' && (a.v === '∀' || a.v === '∃')) return a.v === '∀' ? 'all' : 'ex';
      if (a.k === 'id' && ['forall', 'A', 'exists', 'E'].includes(a.v) && t[k + 1] && t[k + 1].k === 'id') return a.v === 'forall' || a.v === 'A' ? 'all' : 'ex';
      return null;
    };
    const end = () => new Error('Die Formel endet zu früh.');
    function iff() { let l = imp(); while (peek('<->')) { k++; l = { t: 'iff', a: l, b: imp() }; } return l; }
    function imp() { const l = or(); if (peek('->')) { k++; return { t: 'imp', a: l, b: imp() }; } return l; }
    function or() { let l = and(); while (peek('|')) { k++; l = { t: 'or', a: l, b: and() }; } return l; }
    function and() { let l = un(); while (peek('&')) { k++; l = { t: 'and', a: l, b: un() }; } return l; }
    function un() {
      if (peek('!')) { k++; return { t: 'not', a: un() }; }
      const q = quantAt();
      if (q) {
        k++;
        const vt = t[k++];
        if (!vt || vt.k !== 'id') throw new Error('Nach einem Quantor muss eine Variable stehen.');
        let body;
        if (peek('.') || peek(':')) { k++; body = iff(); } else body = un();
        return { t: q, v: vt.v, a: body };
      }
      return atom();
    }
    function term() {
      const a = t[k];
      if (!a) throw end();
      if (a.k === 'num') { k++; return { t: 'const', n: a.v }; }
      if (a.k === 'id') { k++; return { t: 'var', v: a.v }; }
      throw new Error(`An Position ${a.pos + 1} erwarte ich einen Term (Variable oder Zahl), nicht „${a.v}“.`);
    }
    function atom() {
      const a = t[k];
      if (!a) throw end();
      if (peek('(')) {
        k++;
        const f = iff();
        if (!peek(')')) throw new Error(t[k] ? `An Position ${t[k].pos + 1} fehlt eine schließende Klammer.` : 'Eine schließende Klammer fehlt.');
        k++;
        return f;
      }
      if (a.k === 'id' && ['true', 'wahr'].includes(a.v)) { k++; return { t: 'top' }; }
      if (a.k === 'id' && ['false', 'falsch'].includes(a.v)) { k++; return { t: 'bot' }; }
      if (a.k === 'id' && t[k + 1] && t[k + 1].k === 'op' && t[k + 1].v === '(') {
        k += 2;
        const args = [];
        if (!peek(')')) { args.push(term()); while (peek(',')) { k++; args.push(term()); } }
        if (!peek(')')) throw new Error(`Bei ${a.v}(…) fehlt die schließende Klammer.`);
        k++;
        return { t: 'pred', p: a.v, args };
      }
      const l = term();
      const r = t[k];
      if (r && r.k === 'op' && REL_OPS.includes(r.v)) { k++; return { t: 'rel', op: r.v, l, r: term() }; }
      throw new Error(r ? `An Position ${r.pos + 1} erwarte ich einen Vergleich wie x < y, nicht „${r.v}“.` : 'Nach dem Term fehlt ein Vergleich wie x < y.');
    }
    const f = iff();
    if (k < t.length) throw new Error(`Unerwartetes „${t[k].v}“ an Position ${t[k].pos + 1}.`);
    return f;
  }

  const isPrime = (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
  const FO_BUILTIN = {
    gerade: { ar: 1, f: (x) => x % 2 === 0, d: 'x ist gerade' },
    ungerade: { ar: 1, f: (x) => x % 2 === 1, d: 'x ist ungerade' },
    prim: { ar: 1, f: isPrime, d: 'x ist eine Primzahl' },
    teilt: { ar: 2, f: (x, y) => (x === 0 ? y === 0 : y % x === 0), d: 'x teilt y, d. h. y = k·x für ein k ∈ ℕ' },
    nf: { ar: 2, f: (x, y) => y === x + 1, d: 'y ist Nachfolger von x (y = x + 1)' },
  };
  function parseStructure(text, k) {
    const preds = {}, errors = [];
    String(text).split(/\r?\n/).forEach((raw, i) => {
      const line = raw.replace(/#.*/, '').trim();
      if (!line) return;
      const m = /^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*\{(.*)\}\s*$/.exec(line);
      if (!m) { errors.push(`Zeile ${i + 1}: Erwartet z. B. „P = {0, 2}“ oder „R = {(0,1), (1,2)}“.`); return; }
      const name = m[1], body = m[2].trim();
      let tuples = [];
      if (body.includes('(')) {
        const rest = body.replace(/\(([^)]*)\)/g, (all, inner) => { tuples.push(inner.split(',').map((s) => s.trim())); return ''; });
        if (rest.replace(/[\s,]/g, '')) { errors.push(`Zeile ${i + 1}: Tupel bitte als (a,b) schreiben, durch Kommas getrennt.`); return; }
      } else if (body) tuples = body.split(',').map((s) => [s.trim()]);
      const nums = tuples.map((tp) => tp.map((s) => (/^\d+$/.test(s) ? +s : NaN)));
      if (nums.some((tp) => tp.some((x) => Number.isNaN(x)))) { errors.push(`Zeile ${i + 1}: Nur Zahlen aus U erlaubt.`); return; }
      if (nums.some((tp) => tp.some((x) => x >= k))) { errors.push(`Zeile ${i + 1}: Ein Element liegt nicht in U = {0,…,${k - 1}}.`); return; }
      const ars = uniq(nums.map((tp) => tp.length));
      if (ars.length > 1) { errors.push(`Zeile ${i + 1}: Alle Tupel von ${name} brauchen dieselbe Stelligkeit.`); return; }
      preds[name] = { ar: ars.length ? ars[0] : null, set: new Set(nums.map((tp) => tp.join(','))), tuples: nums };
    });
    return { preds, errors };
  }
  function evalTerm(tm, env, S) {
    if (tm.t === 'const') { if (tm.n >= S.k) throw new Error(`Die Konstante ${tm.n} liegt nicht in U = {0,…,${S.k - 1}}.`); return tm.n; }
    if (!Object.prototype.hasOwnProperty.call(env, tm.v)) throw new Error(`Die Variable ${tm.v} ist frei und hat keinen Wert. Gib unten eine Belegung an, z. B. „${tm.v} = 0“.`);
    return env[tm.v];
  }
  function evalAtom(f, env, S) {
    if (f.t === 'top') return true;
    if (f.t === 'bot') return false;
    if (f.t === 'rel') {
      const a = evalTerm(f.l, env, S), b = evalTerm(f.r, env, S);
      return { '<': a < b, '<=': a <= b, '>': a > b, '>=': a >= b, '=': a === b, '!=': a !== b }[f.op];
    }
    const args = f.args.map((x) => evalTerm(x, env, S));
    const up = S.preds[f.p];
    if (up) {
      if (up.ar !== null && up.ar !== args.length) throw new Error(`${f.p} ist ${up.ar}-stellig, hier stehen ${args.length} Argumente.`);
      return up.set.has(args.join(','));
    }
    const b = FO_BUILTIN[f.p];
    if (b) {
      if (b.ar !== args.length) throw new Error(`${f.p} ist ${b.ar}-stellig, hier stehen ${args.length} Argumente.`);
      return b.f(...args);
    }
    throw new Error(`Das Prädikat ${f.p} ist nicht definiert. Lege es in der Struktur an oder nutze gerade, ungerade, prim, teilt, nf.`);
  }
  function evalFO(f, env, S) {
    switch (f.t) {
      case 'not': return !evalFO(f.a, env, S);
      case 'and': return evalFO(f.a, env, S) && evalFO(f.b, env, S);
      case 'or': return evalFO(f.a, env, S) || evalFO(f.b, env, S);
      case 'imp': return !evalFO(f.a, env, S) || evalFO(f.b, env, S);
      case 'iff': return evalFO(f.a, env, S) === evalFO(f.b, env, S);
      case 'all': return range(S.k).every((u) => evalFO(f.a, Object.assign({}, env, { [f.v]: u }), S));
      case 'ex': return range(S.k).some((u) => evalFO(f.a, Object.assign({}, env, { [f.v]: u }), S));
      default: return evalAtom(f, env, S);
    }
  }
  function foKids(f, env, S) {
    switch (f.t) {
      case 'not': return [{ f: f.a, env }];
      case 'and': case 'or': case 'imp': case 'iff': return [{ f: f.a, env }, { f: f.b, env }];
      case 'all': case 'ex': return range(S.k).map((u) => ({ f: f.a, env: Object.assign({}, env, { [f.v]: u }), u }));
      default: return [];
    }
  }
  const termStr = (t) => (t.t === 'const' ? String(t.n) : t.v);
  const REL_SYM = { '<': '<', '<=': '≤', '>': '>', '>=': '≥', '=': '=', '!=': '≠' };
  const BIN = { iff: [1, '↔'], imp: [2, '→'], or: [3, '∨'], and: [4, '∧'] };
  function foStr(f, p = 0) {
    switch (f.t) {
      case 'top': return '⊤';
      case 'bot': return '⊥';
      case 'rel': { const s = `${termStr(f.l)} ${REL_SYM[f.op]} ${termStr(f.r)}`; return p >= 5 ? '(' + s + ')' : s; }
      case 'pred': return `${f.p}(${f.args.map(termStr).join(', ')})`;
      case 'not': return '¬' + foStr(f.a, 5);
      case 'all': case 'ex': return (f.t === 'all' ? '∀' : '∃') + f.v + ' ' + foStr(f.a, 5);
      default: {
        const [q, sym] = BIN[f.t];
        const lp = f.t === 'imp' ? q + 1 : q, rp = f.t === 'imp' ? q : q + 1;
        const s = foStr(f.a, lp) + ' ' + sym + ' ' + foStr(f.b, rp);
        return p > q ? '(' + s + ')' : s;
      }
    }
  }
  function freeVars(f, bound = new Set(), out = new Set()) {
    const tv = (t) => { if (t.t === 'var' && !bound.has(t.v)) out.add(t.v); };
    switch (f.t) {
      case 'rel': tv(f.l); tv(f.r); break;
      case 'pred': f.args.forEach(tv); break;
      case 'all': case 'ex': freeVars(f.a, new Set([...bound, f.v]), out); break;
      default: if (f.a) freeVars(f.a, bound, out); if (f.b) freeVars(f.b, bound, out);
    }
    return out;
  }
  function boundVars(f, out = []) {
    if (f.t === 'all' || f.t === 'ex') { if (!out.includes(f.v)) out.push(f.v); }
    if (f.t !== 'rel' && f.t !== 'pred') { if (f.a) boundVars(f.a, out); if (f.b) boundVars(f.b, out); }
    return out;
  }
  const neg = (a) => ({ t: 'not', a });
  function negStep(f) {
    if (f.t === 'not') {
      const g = f.a;
      switch (g.t) {
        case 'not': return { f: g.a, rule: '¬¬F ≡ F' };
        case 'all': return { f: { t: 'ex', v: g.v, a: neg(g.a) }, rule: `¬∀${g.v} F ≡ ∃${g.v} ¬F` };
        case 'ex': return { f: { t: 'all', v: g.v, a: neg(g.a) }, rule: `¬∃${g.v} F ≡ ∀${g.v} ¬F` };
        case 'and': return { f: { t: 'or', a: neg(g.a), b: neg(g.b) }, rule: '¬(F ∧ G) ≡ ¬F ∨ ¬G (De Morgan)' };
        case 'or': return { f: { t: 'and', a: neg(g.a), b: neg(g.b) }, rule: '¬(F ∨ G) ≡ ¬F ∧ ¬G (De Morgan)' };
        case 'imp': return { f: { t: 'and', a: g.a, b: neg(g.b) }, rule: '¬(F → G) ≡ F ∧ ¬G' };
        case 'iff': return { f: { t: 'iff', a: g.a, b: neg(g.b) }, rule: '¬(F ↔ G) ≡ F ↔ ¬G' };
        case 'top': return { f: { t: 'bot' }, rule: '¬⊤ ≡ ⊥' };
        case 'bot': return { f: { t: 'top' }, rule: '¬⊥ ≡ ⊤' };
        default: return null;
      }
    }
    if (f.t === 'rel' || f.t === 'pred') return null;
    for (const c of ['a', 'b']) {
      if (!f[c]) continue;
      const r = negStep(f[c]);
      if (r) return { f: Object.assign({}, f, { [c]: r.f }), rule: r.rule };
    }
    return null;
  }
  function negChain(f) {
    const chain = [{ f: neg(f), rule: null }];
    let cur = neg(f);
    for (let i = 0; i < 80; i++) { const r = negStep(cur); if (!r) break; cur = r.f; chain.push({ f: cur, rule: r.rule }); }
    return chain;
  }

  // =====================================================================
  //  Petri-Netze
  // =====================================================================
  function parsePetri(text) {
    const P = [], M0 = [], errors = [], raws = [];
    const pix = new Map();
    String(text).split(/\r?\n/).forEach((raw, i) => {
      const line = raw.replace(/#.*/, '').trim();
      if (!line) return;
      const nr = `Zeile ${i + 1}`;
      const mp = /^(stellen|places|stelle|place)\s*:?\s*(.*)$/i.exec(line);
      if (mp) {
        for (const item of mp[2].replace(/\s*=\s*/g, '=').split(/[,;\s]+/).filter(Boolean)) {
          const m = /^([A-Za-z_][\w']*)(?:=(\d+))?$/.exec(item);
          if (!m) { errors.push(`${nr}: „${item}“ ist keine gültige Stelle (Form: p1=1).`); continue; }
          if (pix.has(m[1])) { errors.push(`${nr}: Stelle ${m[1]} ist doppelt.`); continue; }
          pix.set(m[1], P.length); P.push(m[1]); M0.push(m[2] ? +m[2] : 0);
        }
        return;
      }
      const mt = /^([A-Za-z_][\w']*)\s*:\s*(.*?)\s*(?:->|→)\s*(.*)$/.exec(line);
      if (!mt) { errors.push(`${nr}: Erwartet „stellen p1=1, p2=0“ oder „t1: p1, p3 -> p2“.`); return; }
      raws.push({ name: mt[1], pre: mt[2], post: mt[3], nr });
    });
    const T = [], pre = [], post = [];
    for (const r of raws) {
      if (T.includes(r.name)) { errors.push(`${r.nr}: Transition ${r.name} ist doppelt.`); continue; }
      if (pix.has(r.name)) { errors.push(`${r.nr}: ${r.name} ist schon eine Stelle.`); continue; }
      const side = (str) => {
        const w = new Array(P.length).fill(0);
        for (const item of str.split(',').map((s) => s.trim()).filter((s) => s && s !== '-' && s !== '∅')) {
          const m = /^(?:(\d+)\s*\*\s*)?([A-Za-z_][\w']*)$/.exec(item);
          if (!m) { errors.push(`${r.nr}: „${item}“ verstehe ich nicht (Form: p1 oder 2*p1).`); continue; }
          if (!pix.has(m[2])) { errors.push(`${r.nr}: Stelle ${m[2]} ist nicht in der Zeile „stellen …“ deklariert.`); continue; }
          w[pix.get(m[2])] += m[1] ? +m[1] : 1;
        }
        return w;
      };
      T.push(r.name); pre.push(side(r.pre)); post.push(side(r.post));
    }
    if (!P.length) errors.push('Keine Stellen. Beginne mit „stellen p1=1, p2=0“.');
    if (!T.length) errors.push('Keine Transitionen. Form: „t1: p1, p3 -> p2“.');
    return { net: { P, T, M0, pre, post }, errors };
  }
  const enabled = (N, M, t) => N.P.every((_, p) => M[p] >= N.pre[t][p]);
  const fire = (N, M, t) => M.map((m, p) => m - N.pre[t][p] + N.post[t][p]);
  const incidence = (N) => N.P.map((_, p) => N.T.map((_, t) => N.post[t][p] - N.pre[t][p]));
  function reachability(N, limit = 200) {
    const nodes = [{ M: N.M0.slice(), parent: -1, via: -1, depth: 0 }];
    const idx = new Map([[N.M0.join(','), 0]]);
    const edges = [];
    let omega = null, truncated = false;
    for (let i = 0; i < nodes.length; i++) {
      const M = nodes[i].M;
      for (let t = 0; t < N.T.length; t++) {
        if (!enabled(N, M, t)) continue;
        const M2 = fire(N, M, t);
        let j = idx.get(M2.join(','));
        if (j === undefined) {
          if (nodes.length >= limit) { truncated = true; continue; }
          j = nodes.length;
          nodes.push({ M: M2, parent: i, via: t, depth: nodes[i].depth + 1 });
          idx.set(M2.join(','), j);
          if (!omega) {
            for (let a = i; a >= 0; a = nodes[a].parent) {
              const A = nodes[a].M;
              if (M2.every((v, p) => v >= A[p]) && M2.some((v, p) => v > A[p])) { omega = { from: a, to: j, places: N.P.filter((_, p) => M2[p] > A[p]) }; break; }
            }
          }
        }
        edges.push({ from: i, to: j, t });
      }
    }
    return { nodes, edges, truncated, omega };
  }
  function petriProps(N, R) {
    const complete = !R.truncated;
    const n = R.nodes.length;
    const out = R.nodes.map(() => []);
    for (const e of R.edges) out[e.from].push(e);
    const maxTok = N.P.map((_, p) => Math.max(...R.nodes.map((x) => x.M[p])));
    const k = Math.max(0, ...maxTok);
    const dead = range(n).filter((i) => !N.T.some((_, t) => enabled(N, R.nodes[i].M, t)));
    let live = null, liveFail = null;
    if (complete) {
      live = true;
      for (let i = 0; i < n && live; i++) {
        const seen = new Set([i]), st = [i], ts = new Set();
        while (st.length) { const u = st.pop(); for (const e of out[u]) { ts.add(e.t); if (!seen.has(e.to)) { seen.add(e.to); st.push(e.to); } } }
        for (let t = 0; t < N.T.length; t++) if (!ts.has(t)) { live = false; liveFail = { node: i, t }; break; }
      }
    }
    const never = N.T.filter((_, t) => !R.edges.some((e) => e.t === t));
    return { complete, maxTok, k, dead, live, liveFail, never };
  }
  function sInvariant(N, y) {
    const C = incidence(N);
    const yC = N.T.map((_, t) => N.P.reduce((s, _p, p) => s + y[p] * C[p][t], 0));
    const yM0 = N.P.reduce((s, _p, p) => s + y[p] * N.M0[p], 0);
    return { C, yC, ok: yC.every((v) => v === 0), yM0 };
  }

  // =====================================================================
  //  Graph-Zeichner (SVG als String; Farben nur über CSS-Variablen)
  //  g = { nodes:[{id,label,shape:'ellipse'|'place'|'bar'|'rect',final,start,active,dim,bad,tokens,clickable,title}],
  //        edges:[{from,to,label,active}], roots:[ids], layout:'auto'|'layers'|'circle' }
  // =====================================================================
  let gseq = 0;
  const textW = (s) => [...String(s)].length * 7.6;
  function boundary(n, tx, ty) {
    const dx = tx - n.x, dy = ty - n.y;
    if (!dx && !dy) return [n.x, n.y];
    let t;
    if (n.shape === 'ellipse' || n.shape === 'place') t = 1 / Math.sqrt((dx / n.rx) ** 2 + (dy / n.ry) ** 2);
    else t = Math.min(n.rx / Math.abs(dx || 1e-9), n.ry / Math.abs(dy || 1e-9));
    return [n.x + dx * t, n.y + dy * t];
  }
  function graphSVG(g) {
    const gid = 'bb-aut-g' + (++gseq);
    const nodes = g.nodes.map((n) => Object.assign({}, n));
    const byId = new Map(nodes.map((n) => [n.id, n]));
    for (const n of nodes) {
      n.shape = n.shape || 'ellipse';
      const w = textW(n.label);
      if (n.shape === 'ellipse') { n.ry = 19; n.rx = Math.max(19, w / 2 + 11); }
      else if (n.shape === 'place') { n.rx = 19; n.ry = 19; }
      else if (n.shape === 'bar') { n.rx = 7; n.ry = 21; }
      else { n.rx = w / 2 + 10; n.ry = 14; }
      n.below = n.shape === 'place' || n.shape === 'bar';
    }
    const emap = new Map();
    for (const e of g.edges) {
      if (!byId.has(e.from) || !byId.has(e.to)) continue;
      const k = e.from + '\u0001' + e.to;
      const lab = e.label != null && e.label !== '' ? String(e.label) : null;
      const cur = emap.get(k);
      if (cur) { if (lab && !cur.labels.includes(lab)) cur.labels.push(lab); cur.active = cur.active || !!e.active; }
      else emap.set(k, { from: e.from, to: e.to, labels: lab ? [lab] : [], active: !!e.active });
    }
    const edges = [...emap.values()];
    // Schichten per BFS
    const adj = new Map(nodes.map((n) => [n.id, []]));
    for (const e of edges) if (e.from !== e.to) adj.get(e.from).push(e.to);
    const depth = new Map();
    let queue = [], maxD = 0;
    const visit = (id, d) => { depth.set(id, d); queue.push(id); maxD = Math.max(maxD, d); };
    const run = () => { while (queue.length) { const u = queue.shift(); for (const v of adj.get(u)) if (!depth.has(v)) visit(v, depth.get(u) + 1); } };
    for (const r of g.roots || []) if (byId.has(r) && !depth.has(r)) visit(r, 0);
    run();
    for (const n of nodes) if (!depth.has(n.id)) { visit(n.id, depth.size ? maxD + 1 : 0); run(); }
    const layers = [];
    for (const n of nodes) { n.layer = depth.get(n.id); (layers[n.layer] = layers[n.layer] || []).push(n); }
    for (let i = 0; i < layers.length; i++) if (!layers[i]) layers[i] = [];
    const preds = new Map(nodes.map((n) => [n.id, []]));
    for (const e of edges) if (e.from !== e.to) preds.get(e.to).push(byId.get(e.from));
    for (let L = 1; L < layers.length; L++) {
      const bary = (n) => { const ps = preds.get(n.id).filter((p) => p.layer === L - 1); return ps.length ? ps.reduce((s, p) => s + p.li, 0) / ps.length : 1e9; };
      layers[L - 1].forEach((n, i) => { n.li = i; });
      const withB = layers[L].map((n, i) => [n, bary(n), i]);
      withB.sort((a, b) => a[1] - b[1] || a[2] - b[2]);
      layers[L] = withB.map((x) => x[0]);
    }
    layers.forEach((L) => L.forEach((n, i) => { n.li = i; }));
    let mode = g.layout || 'auto';
    if (mode === 'auto') mode = layers.some((L) => L.length > 4) && nodes.length <= 12 ? 'circle' : 'layers';
    const maxW = Math.max(...nodes.map((n) => 2 * n.rx));
    if (mode === 'circle') {
      const n = nodes.length;
      const R = n === 1 ? 0 : Math.max(70, (n * (maxW + 46)) / (2 * Math.PI));
      nodes.forEach((nd, i) => { const ang = Math.PI + (2 * Math.PI * i) / n; nd.x = R * Math.cos(ang); nd.y = R * Math.sin(ang); });
    } else {
      const maxLab = Math.max(0, ...edges.map((e) => textW(e.labels.join(', '))));
      const gap = Math.max(66, maxLab + 36);
      const vsp = Math.max(...nodes.map((n) => 2 * n.ry + (n.below ? 18 : 0))) + 46;
      let x = 0;
      layers.forEach((L, li) => {
        if (!L.length) return;
        const wmax = Math.max(...L.map((n) => 2 * n.rx));
        x += (li ? gap : 0) + wmax / 2;
        L.forEach((n, i) => { n.x = x; n.y = (i - (L.length - 1) / 2) * vsp; });
        x += wmax / 2;
      });
    }
    const has = new Set(edges.map((e) => e.from + '\u0001' + e.to));
    const pts = [];
    const P = (x, y) => pts.push([x, y]);
    const r1 = (v) => Math.round(v * 10) / 10;
    const label = (x, y, s, extra) => `<text x="${r1(x)}" y="${r1(y)}" text-anchor="middle" style="font-family:var(--mono);font-size:12.5px;fill:var(--ink);paint-order:stroke;stroke:var(--surface);stroke-width:4px;stroke-linejoin:round${extra || ''}">${escX(s)}</text>`;
    const parts = [];
    for (const e of edges) {
      const a = byId.get(e.from), b = byId.get(e.to);
      const lab = e.labels.join(', ');
      const st = e.active ? 'stroke:var(--accent);stroke-width:2.3' : 'stroke:var(--muted);stroke-width:1.3';
      const mk = `url(#${gid}-${e.active ? 'aa' : 'a'})`;
      let d, lx, ly;
      if (a === b) {
        const t1 = -2.0, t2 = -1.14;
        const x1 = a.x + a.rx * Math.cos(t1), y1 = a.y + a.ry * Math.sin(t1);
        const x2 = a.x + a.rx * Math.cos(t2), y2 = a.y + a.ry * Math.sin(t2);
        const top = a.y - a.ry - 40;
        d = `M${r1(x1)},${r1(y1)} C${r1(x1 - 14)},${r1(top)} ${r1(x2 + 14)},${r1(top)} ${r1(x2)},${r1(y2)}`;
        lx = a.x; ly = top - 1;
        P(a.x - a.rx - 6, top - 4); P(a.x + a.rx + 6, top - 4);
      } else {
        const dx = b.x - a.x, dy = b.y - a.y, Ln = Math.hypot(dx, dy) || 1;
        const nx = dy / Ln, ny = -dx / Ln;
        let off = has.has(e.to + '\u0001' + e.from) ? 18 : 0;
        if (mode === 'layers') {
          const dl = b.layer - a.layer;
          if (dl < 0) off = Math.max(off, 26 + 16 * -dl);
          else if (dl === 0 && Math.abs(a.li - b.li) > 1) off = Math.max(off, 22 * Math.abs(a.li - b.li));
          else if (dl > 1) off = Math.max(off, 20 + 10 * dl);
        }
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        const cx = mx + nx * off * 2, cy = my + ny * off * 2;
        const [sx, sy] = off ? boundary(a, cx, cy) : boundary(a, b.x, b.y);
        const [tx, ty] = off ? boundary(b, cx, cy) : boundary(b, a.x, a.y);
        d = off ? `M${r1(sx)},${r1(sy)} Q${r1(cx)},${r1(cy)} ${r1(tx)},${r1(ty)}` : `M${r1(sx)},${r1(sy)} L${r1(tx)},${r1(ty)}`;
        const ax = off ? 0.25 * sx + 0.5 * cx + 0.25 * tx : (sx + tx) / 2;
        const ay = off ? 0.25 * sy + 0.5 * cy + 0.25 * ty : (sy + ty) / 2;
        const w = textW(lab);
        lx = ax + nx * (8 + Math.abs(nx) * w / 2); ly = ay + ny * 10 + 4;
        P(ax, ay);
      }
      parts.push(`<path d="${d}" style="fill:none;${st}" marker-end="${mk}"/>`);
      if (lab) { parts.push(label(lx, ly, lab, e.active ? ';font-weight:600' : '')); const w = textW(lab); P(lx - w / 2 - 2, ly - 12); P(lx + w / 2 + 2, ly + 4); }
    }
    const DOTS = { 1: [[0, 0]], 2: [[-6, 0], [6, 0]], 3: [[0, -6], [-6, 5], [6, 5]], 4: [[-6, -6], [6, -6], [-6, 6], [6, 6]], 5: [[-7, -7], [7, -7], [0, 0], [-7, 7], [7, 7]] };
    for (const n of nodes) {
      const stroke = n.bad ? 'var(--bad)' : n.active ? 'var(--accent)' : n.dim ? 'var(--muted)' : 'var(--ink)';
      const sw = n.active ? 2.4 : 1.4;
      const dash = n.dim ? ';stroke-dasharray:4 3' : '';
      let s = `<g data-node="${escX(n.id)}"${n.clickable ? ' style="cursor:pointer"' : ''}><title>${escX(n.title || n.label)}</title>`;
      if (n.start) s += `<path d="M${r1(n.x - n.rx - 30)},${r1(n.y)} L${r1(n.x - n.rx - 1)},${r1(n.y)}" style="fill:none;stroke:var(--ink);stroke-width:1.4" marker-end="url(#${gid}-s)"/>`;
      if (n.shape === 'ellipse' || n.shape === 'place') {
        s += `<ellipse cx="${r1(n.x)}" cy="${r1(n.y)}" rx="${r1(n.rx)}" ry="${r1(n.ry)}" style="fill:var(--surface);stroke:none"/>`;
        s += `<ellipse cx="${r1(n.x)}" cy="${r1(n.y)}" rx="${r1(n.rx)}" ry="${r1(n.ry)}" style="fill:${n.active ? 'var(--accent-soft)' : 'var(--surface)'};stroke:${stroke};stroke-width:${sw}${dash}"/>`;
        if (n.final) s += `<ellipse cx="${r1(n.x)}" cy="${r1(n.y)}" rx="${r1(n.rx - 4)}" ry="${r1(n.ry - 4)}" style="fill:none;stroke:${stroke};stroke-width:${n.active ? 1.8 : 1.2}"/>`;
      } else if (n.shape === 'bar') {
        s += `<rect x="${r1(n.x - n.rx)}" y="${r1(n.y - n.ry)}" width="${r1(2 * n.rx)}" height="${r1(2 * n.ry)}" rx="1.5" style="fill:${n.active ? 'var(--accent)' : 'var(--muted)'};stroke:${n.active ? 'var(--accent)' : 'var(--ink)'};stroke-width:1"/>`;
      } else {
        s += `<rect x="${r1(n.x - n.rx)}" y="${r1(n.y - n.ry)}" width="${r1(2 * n.rx)}" height="${r1(2 * n.ry)}" rx="5" style="fill:${n.active ? 'var(--accent-soft)' : 'var(--surface)'};stroke:${stroke};stroke-width:${sw}${dash}"/>`;
      }
      if (n.shape === 'place') {
        const k = n.tokens || 0;
        if (k > 0 && k <= 5) for (const [ox, oy] of DOTS[k]) s += `<circle cx="${r1(n.x + ox)}" cy="${r1(n.y + oy)}" r="3.6" style="fill:var(--ink);stroke:none"/>`;
        else if (k > 5) s += `<text x="${r1(n.x)}" y="${r1(n.y + 4.5)}" text-anchor="middle" style="font-family:var(--mono);font-size:13px;font-weight:600;fill:var(--ink)">${k}</text>`;
      }
      if (n.below) s += label(n.x, n.y + n.ry + 15, n.label, n.active ? ';font-weight:600' : '');
      else s += `<text x="${r1(n.x)}" y="${r1(n.y + 4.3)}" text-anchor="middle" style="font-family:var(--mono);font-size:12.5px;fill:var(--ink)${n.active ? ';font-weight:600' : ''}">${escX(n.label)}</text>`;
      if (n.clickable) s += `<rect x="${r1(n.x - Math.max(n.rx, 16))}" y="${r1(n.y - n.ry - 4)}" width="${r1(2 * Math.max(n.rx, 16))}" height="${r1(2 * n.ry + 26)}" style="fill:transparent;stroke:none"/>`;
      s += '</g>';
      parts.push(s);
      P(n.x - n.rx - (n.start ? 34 : 4), n.y - n.ry - 4);
      P(n.x + n.rx + 4, n.y + n.ry + (n.below ? 22 : 4));
      if (n.below) { const w = textW(n.label); P(n.x - w / 2 - 2, n.y); P(n.x + w / 2 + 2, n.y); }
    }
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const minX = Math.min(...xs) - 10, minY = Math.min(...ys) - 10;
    const W = Math.max(...xs) - minX + 10, H = Math.max(...ys) - minY + 10;
    const marker = (id, col) => `<marker id="${gid}-${id}" viewBox="0 0 10 10" refX="9.5" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto"><path d="M0,0.6 L10,5 L0,9.4 z" style="fill:${col};stroke:none"/></marker>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${r1(minX)} ${r1(minY)} ${r1(W)} ${r1(H)}" width="${Math.ceil(W)}" height="${Math.ceil(H)}" role="img" aria-label="${escX(g.title || 'Graph')}">` +
      `<defs>${marker('a', 'var(--muted)')}${marker('aa', 'var(--accent)')}${marker('s', 'var(--ink)')}</defs>${parts.join('')}</svg>`;
  }

  const LOGIC = {
    parseAutomaton, automatonToText, automatonKind, closure, simulate, subsetConstruction, completeDFA, reachableStates, renameDFA,
    minimizeDFA, dfaAccepts, dfaDifference, enumerateDFA, parseRegex, regexStr, thompson, regexToDFA, regexEquivalence,
    PUMP, decompositions, pumpWord, pumpAnalyze, parseGrammar, grammarType, derive, generateWords, ruleStr,
    parseFO, parseStructure, evalFO, foStr, freeVars, boundVars, negChain, parsePetri, enabled, fire, incidence,
    reachability, petriProps, sInvariant, graphSVG, setName,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = LOGIC;
  if (typeof BB === 'undefined') return;

  // =====================================================================
  //  Oberfläche
  // =====================================================================
  const { h, tex, md } = BB;
  let uidN = 0;
  const uid = (p) => `${p}-${++uidN}`;
  const fieldEl = (label, el) => h('label', { class: 'field' }, label, el);
  const txt = (p, val, attrs) => h('input', Object.assign({ type: 'text', id: uid(p), value: val, class: 'mono', spellcheck: 'false', autocomplete: 'off' }, attrs || {}));
  const num = (p, val, min, max) => h('input', { type: 'number', id: uid(p), value: String(val), min: String(min), max: String(max), style: { width: '6em' } });
  const area = (p, val, rows) => h('textarea', { id: uid(p), rows: String(rows || 8), spellcheck: 'false' }, val);
  const sel = (p, opts) => h('select', { id: uid(p) }, opts.map((o, i) => h('option', { value: String(i) }, o)));
  const btn = (label, onclick, cls) => h('button', { class: 'btn' + (cls ? ' ' + cls : ''), type: 'button', onclick }, label);
  const stepsEl = (items) => h('ol', { class: 'steps' }, items.map((x) => (x instanceof Node ? h('li', null, x) : h('li', { html: x }))));
  const errP = (msg) => h('p', { class: 'bad', style: { margin: '0' } }, msg);
  const askBtn = () => document.createTextNode('');
  const helpBox = (title, text) => h('details', { class: 'note' }, h('summary', { style: { cursor: 'pointer' } }, title), h('div', { html: md(text) }));
  const svgBox = (g, onNode) => {
    const el = h('div', { class: 'svgwrap', html: graphSVG(g) });
    if (onNode) for (const n of el.querySelectorAll('[data-node]')) n.addEventListener('click', () => onNode(n.getAttribute('data-node')));
    return el;
  };
  const heading = (s) => h('h3', { style: { margin: '4px 0 0', fontSize: '15px' } }, s);
  // Zustandsnamen in TeX
  function tq(name) {
    const m = /^([A-Za-z]+)_?(\d+)$/.exec(name);
    if (m) return `${m[1].length > 1 ? `\\mathit{${m[1]}}` : m[1]}_{${m[2]}}`;
    if (name === '∅') return '\\emptyset';
    if (name === '⊥') return '\\bot';
    if (/^[A-Za-z]$/.test(name)) return name;
    return `\\text{${String(name).replace(/[{}]/g, (c) => '\\' + c).replace(/[\\^_#$%&~](?![{}])/g, '')}}`;
  }
  const tset = (arr) => (arr.length ? `\\{${arr.map(tq).join(', ')}\\}` : '\\emptyset');
  const tw = (w) => (w ? `\\mathtt{${w}}` : '\\varepsilon');

  // Übungsmodus: makeTask() → { prompt (html|Node), choices?:[..], check(ans), solution() → html|Node }
  function practice(makeTask) {
    const box = h('div', { class: 'out', hidden: true, style: { display: 'flex', flexDirection: 'column', gap: '10px' } });
    const start = () => {
      let t;
      try { t = makeTask(); } catch (e) { box.hidden = false; box.replaceChildren(errP(e.message)); return; }
      const res = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '8px' } });
      const check = (v) => {
        const ok = t.check(v);
        const sol = t.solution();
        res.replaceChildren(h('p', { class: ok ? 'ok' : 'bad', style: { margin: 0, fontWeight: 600 } }, ok ? 'Richtig!' : 'Leider falsch.'), typeof sol === 'string' ? h('div', { html: sol }) : sol);
      };
      let ans;
      if (t.choices) ans = h('div', { class: 'row' }, t.choices.map((c) => btn(c, () => check(c), 'ghost')));
      else {
        const inp = txt('gds-aut-uebung', '', { style: { width: '8em' } });
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(inp.value); });
        ans = h('div', { class: 'row' }, fieldEl('Deine Antwort', inp), btn('Prüfen', () => check(inp.value)));
      }
      box.hidden = false;
      box.replaceChildren(h('div', null, h('b', null, 'Übung: '), typeof t.prompt === 'string' ? h('span', { html: t.prompt }) : t.prompt), ans, res);
    };
    return { button: btn('Neue Aufgabe', start, 'secondary'), box };
  }

  function autGraph(A, opt = {}) {
    const act = new Set(opt.active || []);
    const ae = opt.activeEdges || new Set();
    const nodes = A.states.map((q) => ({ id: q, label: q, final: A.finals.has(q), start: q === A.start, active: act.has(q), dim: opt.dim && opt.dim.has(q) }));
    const edges = [];
    for (const q of A.states) {
      for (const a of Object.keys(A.delta[q]).sort(symSort)) for (const r of A.delta[q][a]) edges.push({ from: q, to: r, label: a, active: ae.has(q + '\u0001' + a + '\u0001' + r) });
      for (const r of A.eps[q] || []) edges.push({ from: q, to: r, label: 'ε', active: ae.has(q + '\u0001ε\u0001' + r) });
    }
    return svgBox({ nodes, edges, roots: [A.start], layout: opt.layout || 'auto', title: opt.title || 'Automat' });
  }
  function autTable(A, opt = {}) {
    const k = automatonKind(A);
    const cols = [...A.alphabet, ...(k.hasEps ? ['ε'] : [])];
    const cell = (q, a) => {
      const t = a === 'ε' ? A.eps[q] : A.delta[q][a] || [];
      return k.det ? (t[0] || '–') : setName(t);
    };
    return h('div', { class: 'out' }, h('table', { class: 'grid mono' },
      h('tr', null, h('th', null, 'Zustand'), cols.map((a) => h('th', null, a))),
      A.states.map((q) => h('tr', null,
        h('td', { class: opt.hl && opt.hl.has(q) ? 'hl' : null, style: { textAlign: 'left' } }, (q === A.start ? '→ ' : '') + q + (A.finals.has(q) ? ' (akz.)' : '')),
        cols.map((a) => h('td', null, cell(q, a)))))));
  }
  function autSummaryTex(A) {
    return tex(`Q = ${tset(A.states)},\\ \\Sigma = ${tset(A.alphabet)},\\ q_0 = ${tq(A.start)},\\ F = ${tset([...A.finals])}`);
  }

  const AUT_HELP = 'Eine Angabe pro Zeile:\n\n' +
    '- `q0 0 q1` – Übergang von $q_0$ mit Zeichen 0 nach $q_1$. Mehrere Ziele mit Komma: `q0 0 q0,q1` (NEA).\n' +
    '- `q0 eps q1` – ε-Übergang (auch `ε`).\n' +
    '- `start q0` – Startzustand (genau einer).\n' +
    '- `final q2 q3` – Endzustände.\n' +
    '- `alphabet 0 1` – optional, sonst ergibt sich Σ aus den Übergängen.\n' +
    '- `#` beginnt einen Kommentar. Zeichen sind einzelne Buchstaben oder Ziffern.';

  const T_DIV3 = '# Binärzahlen (höchstwertiges Bit zuerst), durch 3 teilbar.\n# Zustand r_i = bisheriger Rest i; neues Bit b: r -> (2r + b) mod 3\nstart r0\nfinal r0\nr0 0 r0\nr0 1 r1\nr1 0 r2\nr1 1 r0\nr2 0 r1\nr2 1 r2';
  const T_END01 = '# NEA „endet auf 01“ über {0,1} (Stoff)\nstart q0\nfinal q2\nq0 0 q0,q1\nq0 1 q0\nq1 1 q2';
  const T_EPS = '# a*b*c*: erst a, dann b, dann c – mit ε-Übergängen\nstart q0\nfinal q2\nq0 a q0\nq0 eps q1\nq1 b q1\nq1 eps q2\nq2 c q2';
  const T_3LAST = '# drittletztes Zeichen ist 1 (NEA mit 4 Zuständen, DEA braucht 8)\nstart q0\nfinal q3\nq0 0 q0\nq0 1 q0,q1\nq1 0 q2\nq1 1 q2\nq2 0 q3\nq2 1 q3';

  // ---------------------------------------------------------------------
  //  1. DEA/NEA-Simulator
  // ---------------------------------------------------------------------
  const DEA_TPL = [
    { name: 'Durch 3 teilbare Binärzahlen (DEA, Stoff)', text: T_DIV3, word: '110' },
    { name: 'Endet auf 01 (NEA, Stoff)', text: T_END01, word: '1001' },
    { name: 'a*b*c* mit ε-Übergängen', text: T_EPS, word: 'aabc' },
  ];
  function mountSim(root, api) {
    const tpl = sel('gds-aut-sim-tpl', DEA_TPL.map((t) => t.name));
    const ta = area('gds-aut-sim-def', DEA_TPL[0].text, 9);
    const wIn = txt('gds-aut-sim-word', DEA_TPL[0].word, { style: { width: '12em' } });
    const info = h('div'), graph = h('div'), ctrl = h('div', { class: 'row', style: { alignItems: 'center' } }), result = h('div'), trace = h('div');
    let A = null, sim = null, kind = null, pos = 0, lines = [];
    const go = (p) => { pos = Math.max(0, Math.min(sim.trace.length - 1, p)); render(); };
    tpl.onchange = () => { const t = DEA_TPL[+tpl.value]; ta.value = t.text; wIn.value = t.word; build(); };
    ta.oninput = build; wIn.oninput = build;
    function build() {
      const r = parseAutomaton(ta.value);
      if (r.errors.length) { A = null; info.replaceChildren(...r.errors.map(errP)); graph.replaceChildren(); ctrl.replaceChildren(); result.replaceChildren(); trace.replaceChildren(); return; }
      A = r.A; kind = automatonKind(A);
      sim = simulate(A, wIn.value.replace(/\s+/g, ''));
      pos = sim.trace.length - 1;
      const typ = kind.hasEps ? 'NEA mit ε-Übergängen' : kind.det ? (kind.complete ? 'DEA' : 'DEA mit fehlenden Übergängen (fehlt einer, bricht der Lauf ab)') : 'NEA';
      info.replaceChildren(h('div', { html: `<b>${typ}</b>: ${autSummaryTex(A)}` }),
        ...r.warnings.map((w) => h('p', { class: 'warn', style: { margin: 0 } }, w)),
        sim.unknown.length ? h('p', { class: 'warn', style: { margin: 0 } }, `Zeichen ${sim.unknown.join(', ')} kommt in Σ nicht vor – dafür gibt es keinen Übergang.`) : null);
      lines = traceLines();
      render();
    }
    const showSet = (s) => (kind.det && s.length === 1 ? tq(s[0]) : tset(s));
    function traceLines() {
      const w = sim.word, out = [];
      const q0 = tq(A.start);
      const t0 = sim.trace[0].set;
      if (kind.det) out.push({ tex: `\\delta^{*}(${q0}, \\varepsilon) = ${q0}`, plain: `δ*(${A.start}, ε) = ${A.start}` });
      else out.push({ tex: `\\delta^{*}(${q0}, \\varepsilon) = ${tset(t0)}` + (kind.hasEps ? '\\quad(\\varepsilon\\text{-Hülle von } ' + tset([A.start]) + ')' : ''), plain: `Start: ${setName(t0)}${kind.hasEps ? ' (ε-Hülle)' : ''}` });
      for (let i = 1; i < sim.trace.length; i++) {
        const st = sim.trace[i], prev = sim.trace[i - 1].set, a = st.sym, u = w.slice(0, i - 1), wu = w.slice(0, i);
        if (kind.det) {
          if (!prev.length) { out.push({ tex: `\\delta^{*}(${q0}, ${tw(wu)})\\ \\text{undefiniert}`, plain: `δ*(${A.start}, ${wu}) undefiniert` }); continue; }
          const p = prev[0];
          const res = st.set.length ? tq(st.set[0]) : '\\text{undefiniert (kein Übergang)}';
          out.push({
            tex: `\\delta^{*}(${q0}, ${tw(wu)}) = \\delta(\\delta^{*}(${q0}, ${tw(u)}), \\mathtt{${a}}) = \\delta(${tq(p)}, \\mathtt{${a}}) = ${res}`,
            plain: `δ*(${A.start}, ${wu}) = δ(δ*(${A.start}, ${u || 'ε'}), ${a}) = δ(${p}, ${a}) = ${st.set[0] || 'undefiniert'}`,
          });
        } else {
          let t = `\\delta^{*}(${q0}, ${tw(wu)}) = \\bigcup_{p \\in ${tset(prev)}} \\delta(p, \\mathtt{${a}}) = ${tset(st.moved)}`;
          let pl = `δ*(${A.start}, ${wu}) = ⋃ δ(p, ${a}) für p ∈ ${setName(prev)} = ${setName(st.moved)}`;
          if (kind.hasEps && st.set.length !== st.moved.length) { t += `\\ \\xrightarrow{\\varepsilon\\text{-Hülle}}\\ ${tset(st.set)}`; pl += ` → ε-Hülle ${setName(st.set)}`; }
          out.push({ tex: t, plain: pl });
        }
      }
      return out;
    }
    function render() {
      if (!A) return;
      const cur = sim.trace[pos];
      const ae = new Set();
      if (pos > 0) {
        const prev = sim.trace[pos - 1].set;
        for (const q of prev) for (const r of A.delta[q][cur.sym] || []) if (cur.moved.includes(r)) ae.add(q + '\u0001' + cur.sym + '\u0001' + r);
        for (const q of cur.set) for (const r of A.eps[q]) if (cur.set.includes(r) && !cur.moved.includes(r)) ae.add(q + '\u0001ε\u0001' + r);
      }
      graph.replaceChildren(autGraph(A, { active: cur.set, activeEdges: ae }));
      const w = sim.word;
      const wordView = h('span', { class: 'mono', style: { fontSize: '17px', letterSpacing: '1px' } },
        w.length ? [...w].map((c, i) => h('span', { class: i === pos - 1 ? 'hl' : i >= pos ? 'muted' : null, style: { padding: '0 3px', borderRadius: '3px' } }, c)) : 'ε');
      ctrl.replaceChildren(
        btn('|◀', () => go(0), 'ghost'), btn('◀ Zurück', () => go(pos - 1), 'ghost'), btn('Vor ▶', () => go(pos + 1), 'ghost'), btn('▶|', () => go(sim.trace.length - 1), 'ghost'),
        h('span', { class: 'note' }, `Schritt ${pos} von ${sim.trace.length - 1}`), wordView);
      const done = pos === sim.trace.length - 1;
      const set = cur.set;
      const inF = set.filter((q) => A.finals.has(q));
      if (done) {
        result.replaceChildren(h('div', { class: 'out' },
          h('p', { style: { margin: 0, fontWeight: 600 }, class: sim.accepted ? 'ok' : 'bad' }, sim.accepted ? `„${w || 'ε'}“ wird akzeptiert.` : `„${w || 'ε'}“ wird verworfen.`),
          h('p', { style: { margin: '4px 0 0' }, html: kind.det
            ? (set.length ? tex(`\\delta^{*}(${tq(A.start)}, ${tw(w)}) = ${tq(set[0])} ${A.finals.has(set[0]) ? '\\in' : '\\notin'} F`) : 'Der Lauf ist abgebrochen (fehlender Übergang).')
            : tex(`\\delta^{*}(${tq(A.start)}, ${tw(w)}) = ${tset(set)}`) + (sim.accepted ? ` enthält den Endzustand ${inF.join(', ')}: mindestens ein Lauf endet in F.` : ' enthält keinen Endzustand: kein Lauf endet in F.') })));
      } else {
        result.replaceChildren(h('div', { class: 'out', html: `Nach ${pos} Zeichen aktiv: ${tex(showSet(set))}${inF.length ? ' (enthält Endzustand)' : ''}` }));
      }
      trace.replaceChildren(heading('Erweiterte Übergangsfunktion δ* als Spur'),
        h('ol', { class: 'steps', start: '0' }, lines.map((l, i) => h('li', { class: i === pos ? 'hl' : null, html: tex(l.tex), style: { overflowX: 'auto' } }))));
    }
    const pr = practice(() => {
      if (!A) throw new Error('Erst einen gültigen Automaten eingeben.');
      const len = 2 + rnd(6);
      const w = range(len).map(() => A.alphabet[rnd(A.alphabet.length)]).join('');
      const s = simulate(A, w);
      return {
        prompt: `Wird das Wort <span class="mono">${w}</span> vom Automaten oben akzeptiert? Rechne zuerst im Kopf.`,
        choices: ['akzeptiert', 'verworfen'],
        check: (c) => (c === 'akzeptiert') === s.accepted,
        solution: () => { wIn.value = w; build(); return `Der Lauf endet in ${tex(tset(s.trace[s.trace.length - 1].set))}, also <b>${s.accepted ? 'akzeptiert' : 'verworfen'}</b>. Die Spur steht jetzt oben.`; },
      };
    });
    root.append(
      h('div', { class: 'row' }, fieldEl('Vorlage', tpl)),
      fieldEl('Automat (Übergangstabelle als Text)', ta), helpBox('Eingabeformat', AUT_HELP), info,
      h('div', { class: 'row' }, fieldEl('Wort w', wIn)), graph, ctrl, result, trace,
      h('div', { class: 'row' }, pr.button, askBtn(api, () => `Automat:\n${ta.value}\n\nWort: ${sim ? sim.word || 'ε' : ''}\nSpur:\n${lines.map((l) => l.plain).join('\n')}\nErgebnis: ${sim ? (sim.accepted ? 'akzeptiert' : 'verworfen') : '–'}`, 'Erklär mir diesen Lauf Schritt für Schritt, auch was δ* hier bedeutet.')),
      pr.box);
    build();
  }

  // ---------------------------------------------------------------------
  //  2. Potenzmengenkonstruktion
  // ---------------------------------------------------------------------
  const PM_TPL = [
    { name: 'Endet auf 01 (Stoff)', text: T_END01 },
    { name: 'a*b*c* mit ε-Übergängen', text: T_EPS },
    { name: 'Drittletztes Zeichen ist 1 (2³ = 8 Teilmengen)', text: T_3LAST },
  ];
  function mountSubset(root, api) {
    const tpl = sel('gds-aut-pm-tpl', PM_TPL.map((t) => t.name));
    const ta = area('gds-aut-pm-def', PM_TPL[0].text, 8);
    const info = h('div'), ctrl = h('div', { class: 'row', style: { alignItems: 'center' } }), table = h('div'), queueEl = h('div'), stepsBox = h('div'), graph = h('div'), summary = h('div');
    let A = null, sc = null, step = 0;
    tpl.onchange = () => { ta.value = PM_TPL[+tpl.value].text; build(); };
    ta.oninput = build;
    function build() {
      const r = parseAutomaton(ta.value);
      if (r.errors.length) { A = null; info.replaceChildren(...r.errors.map(errP)); for (const e of [ctrl, table, queueEl, stepsBox, graph, summary]) e.replaceChildren(); return; }
      A = r.A;
      try { sc = subsetConstruction(A); } catch (e) { info.replaceChildren(errP(e.message)); return; }
      info.replaceChildren(h('div', { html: `NEA: ${autSummaryTex(A)}` }), autTable(A));
      step = sc.log.length - 1;
      render();
    }
    const go = (s) => { step = Math.max(0, Math.min(sc.log.length - 1, s)); render(); };
    function render() {
      const lg = sc.log[step];
      ctrl.replaceChildren(btn('|◀', () => go(0), 'ghost'), btn('◀ Schritt', () => go(step - 1), 'ghost'), btn('Schritt ▶', () => go(step + 1), 'ghost'), btn('Alle', () => go(sc.log.length - 1), 'ghost'),
        h('span', { class: 'note' }, `Schritt ${step} von ${sc.log.length - 1}`));
      const rows = sc.rows.filter((r) => r.disc <= step);
      table.replaceChildren(h('div', { class: 'out' }, h('table', { class: 'grid mono' },
        h('tr', null, h('th', null, 'DEA-Zustand'), A.alphabet.map((a) => h('th', null, a))),
        rows.map((r) => {
          const done = r.proc <= step;
          return h('tr', null,
            h('td', { class: lg.kind === 'process' && r.proc === step ? 'hl' : null, style: { textAlign: 'left' } }, (r === sc.rows[0] ? '→ ' : '') + r.name + (r.accepting ? ' (akzeptierend)' : '')),
            A.alphabet.map((a) => h('td', { class: done ? null : 'muted' }, done ? setName(r.trans[a]) : '…')));
        }))));
      queueEl.replaceChildren(h('p', { style: { margin: 0 } }, h('b', null, 'Warteschlange (noch zu bearbeiten): '), h('span', { class: 'mono' }, lg.queue.length ? lg.queue.map(setName).join('  ') : 'leer – fertig')));
      const items = [];
      for (let i = 0; i <= step; i++) {
        const e = sc.log[i];
        if (e.kind === 'start') { items.push(`Start: ${A.states.some((q) => A.eps[q].length) ? 'ε-Hülle von ' + tex(tset([A.start])) + ' ist ' : ''}${tex(tset(e.set))}. In die Warteschlange.`); continue; }
        const parts = A.alphabet.map((a) => {
          const mv = e.moved[a], T = e.trans[a];
          const isNew = e.fresh.some((f) => setName(f) === setName(T));
          return `mit <b>${a}</b>: ${tex(`\\bigcup_{q \\in S} \\delta(q, \\mathtt{${a}}) = ${tset(mv)}`)}${setName(mv) !== setName(T) ? ', ε-Hülle ' + tex(tset(T)) : ''} ${isNew ? '<span class="pill">neu</span>' : '<span class="muted">(bekannt)</span>'}`;
        });
        items.push(`Bearbeite ${tex('S = ' + tset(e.set))}: ` + parts.join('; '));
      }
      stepsBox.replaceChildren(heading('Schritte'), stepsEl(items));
      // Teil-DEA zeichnen
      const D = newAut();
      D.alphabet = A.alphabet.slice();
      rows.forEach((r) => addState(D, r.name));
      D.start = sc.rows[0].name;
      rows.forEach((r) => { if (r.accepting) D.finals.add(r.name); if (r.proc <= step) for (const a of A.alphabet) D.delta[r.name][a] = [setName(r.trans[a])]; });
      const curName = lg.kind === 'process' ? setName(lg.set) : null;
      graph.replaceChildren(autGraph(D, { active: curName ? [curName] : [], title: 'DEA aus der Potenzmengenkonstruktion' }));
      const n = A.states.length;
      summary.replaceChildren(h('div', { class: 'out', html: step === sc.log.length - 1
        ? `Fertig: <b>${sc.rows.length}</b> von ${tex(`2^{${n}} = ${2 ** n}`)} möglichen Teilmengen sind erreichbar. Akzeptierend sind die Teilmengen mit NEA-Endzustand: ${sc.rows.filter((r) => r.accepting).map((r) => `<span class="mono">${r.name}</span>`).join(', ') || 'keine'}.${sc.rows.some((r) => !r.set.length) ? ' Die leere Menge ∅ ist erreichbar; sie wirkt im DEA als Falle.' : ''}`
        : 'Noch nicht fertig: Solange die Warteschlange nicht leer ist, gibt es unbearbeitete Teilmengen.' }));
    }
    const pr = practice(() => {
      const N = newAut();
      ['q0', 'q1', 'q2'].forEach((q) => addState(N, q));
      N.alphabet = ['0', '1']; N.start = 'q0';
      N.finals.add(['q1', 'q2'][rnd(2)]);
      for (const q of N.states) for (const a of N.alphabet) { const t = N.states.filter(() => Math.random() < 0.38); if (t.length) N.delta[q][a] = t; }
      const res = subsetConstruction(N);
      return {
        prompt: h('span', null, 'Wie viele Zustände hat der DEA aus der Potenzmengenkonstruktion (nur erreichbare Teilmengen, ∅ zählt mit, falls erreichbar)?', autTable(N)),
        check: (v) => parseInt(v, 10) === res.rows.length,
        solution: () => h('div', null, h('p', { style: { margin: 0 } }, `Lösung: ${res.rows.length} Zustände: `, h('span', { class: 'mono' }, res.rows.map((r) => r.name + (r.accepting ? '*' : '')).join('  ')), ' (* = akzeptierend)'),
          btn('Im Werkzeug Schritt für Schritt ansehen', () => { ta.value = automatonToText(N); build(); }, 'ghost')),
      };
    });
    root.append(h('div', { class: 'row' }, fieldEl('Vorlage', tpl)), fieldEl('NEA (Textformat)', ta), helpBox('Eingabeformat', AUT_HELP), info,
      heading('DEA-Tabelle'), ctrl, table, queueEl, graph, summary, stepsBox,
      h('div', { class: 'row' }, pr.button, askBtn(api, () => `NEA:\n${ta.value}\n\nPotenzmengen-DEA:\n${sc ? sc.rows.map((r) => `${r.name}${r.accepting ? ' (akz.)' : ''}: ${A.alphabet.map((a) => `${a}→${setName(r.trans[a])}`).join(', ')}`).join('\n') : ''}`, 'Erklär mir diese Potenzmengenkonstruktion: Woher kommt jede Zeile, und warum sind nur diese Teilmengen erreichbar?')),
      pr.box);
    build();
  }

  // ---------------------------------------------------------------------
  //  3. DEA-Minimierung
  // ---------------------------------------------------------------------
  const MIN_TPL = [
    { name: 'Endet auf 01, aufgebläht (+ unerreichbarer Zustand)', text: '# 6 Zustände, minimal sind 3. q5 ist unerreichbar.\nstart q0\nfinal q2\nq0 0 q1\nq0 1 q3\nq3 0 q4\nq3 1 q0\nq1 0 q4\nq1 1 q2\nq4 0 q1\nq4 1 q2\nq2 0 q4\nq2 1 q3\nq5 0 q2\nq5 1 q5' },
    { name: 'Mindestens drei a (mehrere Runden)', text: '# Sprache: Wörter über {a,b} mit mindestens drei a\nstart c0\nfinal c3 d3\nc0 a c1\nc0 b c0\nc1 a c2\nc1 b c1\nc2 a c3\nc2 b c2\nc3 a d3\nc3 b c3\nd3 a c3\nd3 b d3' },
    { name: 'Durch 3 teilbar (schon minimal)', text: T_DIV3 },
  ];
  function mountMin(root, api) {
    const tpl = sel('gds-aut-min-tpl', MIN_TPL.map((t) => t.name));
    const ta = area('gds-aut-min-def', MIN_TPL[0].text, 9);
    const info = h('div'), orig = h('div'), ctrl = h('div', { class: 'row', style: { alignItems: 'center' } }), tri = h('div'), roundsBox = h('div'), resBox = h('div');
    let D = null, R = null, shown = 0, trapNote = '';
    tpl.onchange = () => { ta.value = MIN_TPL[+tpl.value].text; build(); };
    ta.oninput = build;
    function build() {
      const r = parseAutomaton(ta.value);
      const clear = () => { for (const e of [orig, ctrl, tri, roundsBox, resBox]) e.replaceChildren(); };
      if (r.errors.length) { D = null; info.replaceChildren(...r.errors.map(errP)); clear(); return; }
      const c = completeDFA(r.A);
      if (!c) { D = null; info.replaceChildren(errP('Das ist kein DEA (ε-Übergänge oder mehrere Ziele). Wandle ihn zuerst mit der Potenzmengenkonstruktion um.')); clear(); return; }
      D = c.D;
      trapNote = c.trap ? `Fehlende Übergänge habe ich zur Falle ${c.trap} ergänzt (der DEA muss total sein).` : '';
      R = minimizeDFA(D);
      shown = R.rounds.length - 1;
      info.replaceChildren(h('div', { html: `DEA: ${autSummaryTex(D)}` }), trapNote ? h('p', { class: 'warn', style: { margin: 0 } }, trapNote) : null);
      orig.replaceChildren(heading('Eingabe-DEA (gestrichelt = unerreichbar)'), autGraph(D, { dim: new Set(R.removed) }));
      render();
    }
    const go = (s) => { shown = Math.max(0, Math.min(R.rounds.length - 1, s)); render(); };
    function reason(m) {
      return m.round === 0 ? `genau einer von ${m.p}, ${m.q} ist Endzustand` : `Zeichen ${m.a} führt auf markiertes Paar (${m.p2},${m.q2})`;
    }
    function render() {
      const Q = R.Q, last = R.rounds.length - 1;
      ctrl.replaceChildren(btn('◀ Runde', () => go(shown - 1), 'ghost'), btn('Runde ▶', () => go(shown + 1), 'ghost'), btn('Ende', () => go(last), 'ghost'),
        h('span', { class: 'note' }, `Markierungen bis Runde ${shown} (letzte Runde mit neuen Markierungen: ${last})`));
      tri.replaceChildren(h('div', { class: 'out' }, h('table', { class: 'grid mono' },
        Q.slice(1).map((qi, ii) => h('tr', null, h('th', null, qi), Q.slice(0, ii + 1).map((qj) => {
          const m = R.mark.get(R.key(qi, qj));
          if (m && m.round <= shown) return h('td', { title: reason(m) }, '×' + m.round);
          return h('td', { class: shown === last ? 'hl' : null, title: shown === last ? 'nicht markiert: äquivalent' : '' }, shown === last ? '≡' : '');
        }))),
        h('tr', null, h('th', null, ''), Q.slice(0, -1).map((q) => h('th', null, q))))),
        h('p', { class: 'note', style: { margin: '4px 0 0' } }, '×r = in Runde r markiert (unterscheidbar), ≡ = nie markiert (äquivalent). Fahre mit der Maus über eine Zelle für die Begründung.'));
      const items = [];
      if (R.removed.length) items.push(`Unerreichbare Zustände streichen: <span class="mono">${R.removed.join(', ')}</span>.`);
      else items.push('Alle Zustände sind vom Startzustand aus erreichbar.');
      R.rounds.forEach((rd, i) => {
        if (i > shown) return;
        const list = rd.map((m) => `(${m.p},${m.q}): ${reason(m)}`);
        items.push(`<b>Runde ${i}</b>${i === 0 ? ' (End- gegen Nicht-Endzustand)' : ''}: ${list.length ? list.map((x) => `<span class="mono">${x}</span>`).join('; ') : 'nichts markiert'}`);
      });
      if (shown === last) items.push(`Runde ${last + 1}: kein weiteres Paar wird markiert – fertig.`);
      roundsBox.replaceChildren(heading('Markierungsrunden'), stepsEl(items));
      if (shown === last) {
        const M = R.M;
        resBox.replaceChildren(heading('Ergebnis'),
          h('div', { class: 'out', html: `Äquivalenzklassen: ${R.classes.map((g) => `<span class="mono">{${g.join(', ')}}</span>`).join(', ')}. Der Minimalautomat hat <b>${M.states.length}</b> Zustände (vorher ${D.states.length}).` }),
          autGraph(M, { title: 'Minimalautomat' }), autTable(M));
      } else resBox.replaceChildren(h('p', { class: 'note' }, 'Gehe bis zur letzten Runde, um die Äquivalenzklassen und den Minimalautomaten zu sehen.'));
    }
    const pr = practice(() => {
      const A = newAut();
      const S = ['A', 'B', 'C', 'D', 'E'];
      S.forEach((q) => addState(A, q));
      A.alphabet = ['0', '1']; A.start = 'A';
      S.forEach((q) => { if (Math.random() < 0.4) A.finals.add(q); for (const a of A.alphabet) A.delta[q][a] = [S[rnd(5)]]; });
      if (!A.finals.size) A.finals.add(S[1 + rnd(4)]);
      const res = minimizeDFA(A);
      return {
        prompt: h('span', null, 'Wie viele Zustände hat der Minimalautomat zu diesem DEA? (Unerreichbare Zustände zuerst streichen.)', autTable(A)),
        check: (v) => parseInt(v, 10) === res.M.states.length,
        solution: () => h('div', null, h('p', { style: { margin: 0 } }, `Lösung: ${res.M.states.length}. ${res.removed.length ? `Unerreichbar: ${res.removed.join(', ')}. ` : ''}Klassen: ${res.classes.map((g) => '{' + g.join(',') + '}').join(', ')}.`),
          btn('Im Werkzeug mit allen Runden ansehen', () => { ta.value = automatonToText(A); build(); }, 'ghost')),
      };
    });
    root.append(h('div', { class: 'row' }, fieldEl('Vorlage', tpl)), fieldEl('DEA (Textformat)', ta), helpBox('Eingabeformat', AUT_HELP), info, orig,
      heading('Tabellenverfahren'), ctrl, tri, roundsBox, resBox,
      h('div', { class: 'row' }, pr.button, askBtn(api, () => `DEA:\n${ta.value}\n\n${trapNote}\nUnerreichbar: ${R ? R.removed.join(', ') || 'keine' : ''}\nRunden:\n${R ? R.rounds.map((rd, i) => `Runde ${i}: ${rd.map((m) => `(${m.p},${m.q}) ${reason(m)}`).join('; ') || 'nichts'}`).join('\n') : ''}\nKlassen: ${R ? R.classes.map((g) => '{' + g.join(',') + '}').join(', ') : ''}`, 'Erklär mir diese Minimierung: Warum wurde jedes Paar markiert, und warum sind die übrigen Zustände äquivalent?')),
      pr.box);
    build();
  }

  // ---------------------------------------------------------------------
  //  4. Reguläre Ausdrücke
  // ---------------------------------------------------------------------
  const RE_TPL = [
    { name: '„endet auf 01“ (Stoff)', r: '(0+1)*01' },
    { name: '„enthält 11“ (Stoff)', r: '(0+1)*11(0+1)*' },
    { name: '„gerade Länge“ (Stoff)', r: '((0+1)(0+1))*' },
    { name: 'a*b* (wie bei der Pumping-Falle)', r: 'a*b*' },
  ];
  const EQ_TPL = [
    { name: '(0*1*)* gegen (0+1)*', a: '(0*1*)*', b: '(0+1)*' },
    { name: '(0+1)*01 gegen (0+1)*1', a: '(0+1)*01', b: '(0+1)*1' },
    { name: '(01)*0 gegen 0(10)*', a: '(01)*0', b: '0(10)*' },
    { name: '((0+1)(0+1))* gegen (00+01+10+11)*', a: '((0+1)(0+1))*', b: '(00+01+10+11)*' },
    { name: 'a*b* gegen (a+b)*', a: 'a*b*', b: '(a+b)*' },
  ];
  const RE_HELP = 'Syntax wie im Stoff: Zeichen sind Buchstaben oder Ziffern; $r + s$ (auch `|`) ist die Vereinigung, $rs$ die Konkatenation, `r*` der Kleene-Stern; ε schreibst du als `ε` oder `eps`, ∅ als `∅` oder `empty`; Klammern wie üblich. Bindung: `*` vor Konkatenation vor `+`. Leerzeichen werden ignoriert.';
  function mountRegex(root, api) {
    const tpl = sel('gds-aut-re-tpl', RE_TPL.map((t) => t.name));
    const rIn = txt('gds-aut-re-expr', RE_TPL[0].r, { style: { width: '16em' } });
    const view = sel('gds-aut-re-view', ['Minimal-DEA', 'DEA aus der Potenzmengenkonstruktion', 'Thompson-NEA (mit ε)']);
    const wIn = txt('gds-aut-re-word', '1101', { style: { width: '10em' } });
    const nIn = num('gds-aut-re-n', 4, 0, 12);
    const info = h('div'), graph = h('div'), mapBox = h('div'), testOut = h('div'), listOut = h('div');
    let res = null;
    tpl.onchange = () => { rIn.value = RE_TPL[+tpl.value].r; build(); };
    rIn.oninput = build; view.onchange = drawView; wIn.oninput = test; nIn.oninput = list;
    function build() {
      try { res = regexToDFA(rIn.value); } catch (e) { res = null; info.replaceChildren(errP(e.message)); for (const x of [graph, mapBox, testOut, listOut]) x.replaceChildren(); return; }
      info.replaceChildren(h('div', { class: 'out' }, h('p', { style: { margin: '0 0 6px' } }, 'Gelesen als: ', h('b', { class: 'mono' }, regexStr(res.ast)), `  über Σ = {${res.N.alphabet.join(', ')}}`),
        stepsEl([
          `Thompson-Konstruktion: NEA mit ε-Übergängen, <b>${res.N.states.length}</b> Zustände (je Zeichen 2 Zustände, Vereinigung und Stern je 2 weitere).`,
          `Potenzmengenkonstruktion (mit ε-Hülle): <b>${res.D.states.length}</b> erreichbare Teilmengen.`,
          `Minimierung (Tabellenverfahren): <b>${res.M.states.length}</b> Zustände im Minimalautomaten.`,
        ])));
      drawView(); test(); list();
    }
    function drawView() {
      if (!res) return;
      const v = +view.value;
      if (v === 0) { graph.replaceChildren(autGraph(res.M, { title: 'Minimal-DEA' })); mapBox.replaceChildren(autTable(res.M)); }
      else if (v === 1) {
        graph.replaceChildren(autGraph(res.D, { title: 'Potenzmengen-DEA' }));
        mapBox.replaceChildren(h('div', { class: 'out' }, h('table', { class: 'grid mono' },
          h('tr', null, h('th', null, 'DEA-Zustand'), h('th', null, 'Teilmenge der NEA-Zustände'), res.D.alphabet.map((a) => h('th', null, a))),
          res.sc.rows.map((r) => h('tr', null, h('td', null, (r === res.sc.rows[0] ? '→ ' : '') + res.map.get(r.name) + (r.accepting ? ' (akz.)' : '')), h('td', { style: { textAlign: 'left' } }, r.name),
            res.D.alphabet.map((a) => h('td', null, res.map.get(setName(r.trans[a])))))))));
      } else { graph.replaceChildren(res.N.states.length > 40 ? h('p', { class: 'note' }, 'Der NEA ist zu groß zum Zeichnen.') : autGraph(res.N, { layout: 'layers', title: 'Thompson-NEA' })); mapBox.replaceChildren(); }
    }
    function test() {
      if (!res) return;
      const w = wIn.value.replace(/\s+/g, '');
      const bad = [...w].filter((c) => !res.M.alphabet.includes(c));
      let q = res.M.start; const path = [q];
      for (const c of w) { if (!res.M.alphabet.includes(c)) break; q = nxt(res.M, q, c); path.push(q); }
      const ok = !bad.length && res.M.finals.has(q);
      testOut.replaceChildren(h('div', { class: 'out' },
        h('p', { style: { margin: 0, fontWeight: 600 }, class: ok ? 'ok' : 'bad' }, `„${w || 'ε'}“ ${ok ? '∈' : '∉'} L(${regexStr(res.ast)})`),
        bad.length ? h('p', { class: 'note', style: { margin: 0 } }, `Zeichen ${uniq(bad).join(', ')} kommt im Ausdruck nicht vor.`)
          : h('p', { class: 'note', style: { margin: 0 } }, 'Lauf im Minimal-DEA: ', h('span', { class: 'mono' }, path.join(' → ')))));
    }
    function list() {
      if (!res) return;
      const n = Math.max(0, Math.min(12, parseInt(nIn.value, 10) || 0));
      const e = enumerateDFA(res.M, n);
      listOut.replaceChildren(h('div', { class: 'out mono', style: { lineHeight: '1.8' } },
        e.words.length ? e.words.map((w) => h('span', { class: 'pill', style: { marginRight: '4px' } }, w || 'ε')) : h('span', { class: 'muted' }, `keine Wörter bis Länge ${n}`),
        e.truncated ? h('p', { class: 'note' }, 'Liste gekürzt.') : null,
        h('p', { class: 'note', style: { margin: '4px 0 0' } }, `${e.words.length} Wörter mit Länge ≤ ${n}.`)));
    }
    // Äquivalenz
    const eqTpl = sel('gds-aut-re-eqtpl', EQ_TPL.map((t) => t.name));
    const aIn = txt('gds-aut-re-eqa', EQ_TPL[0].a, { style: { width: '13em' } });
    const bIn = txt('gds-aut-re-eqb', EQ_TPL[0].b, { style: { width: '13em' } });
    const eqOut = h('div');
    let eq = null;
    eqTpl.onchange = () => { aIn.value = EQ_TPL[+eqTpl.value].a; bIn.value = EQ_TPL[+eqTpl.value].b; doEq(); };
    aIn.oninput = doEq; bIn.oninput = doEq;
    function doEq() {
      try { eq = regexEquivalence(aIn.value, bIn.value); } catch (e) { eq = null; eqOut.replaceChildren(errP(e.message)); return; }
      const r1 = regexStr(eq.r1.ast), r2 = regexStr(eq.r2.ast);
      eqOut.replaceChildren(h('div', { class: 'out' },
        eq.equal ? h('p', { class: 'ok', style: { margin: 0, fontWeight: 600 } }, `L(${r1}) = L(${r2}) – die Ausdrücke sind äquivalent.`)
          : h('p', { class: 'bad', style: { margin: 0, fontWeight: 600 } }, `Nicht äquivalent. Kürzestes unterscheidendes Wort: „${eq.diff.word || 'ε'}“ liegt in L(${eq.diff.inFirst ? r1 : r2}), aber nicht in L(${eq.diff.inFirst ? r2 : r1}).`),
        stepsEl([
          `Beide Ausdrücke über dem gemeinsamen Alphabet Σ = {${eq.sigma.join(', ')}} in Minimal-DEAs übersetzt: ${eq.r1.M.states.length} bzw. ${eq.r2.M.states.length} Zustände.`,
          'Produktautomat: Zustandspaare (p, q) ab dem Startpaar per Breitensuche durchlaufen. Ein Paar, in dem genau einer akzeptiert, liefert ein unterscheidendes Wort; die Breitensuche findet ein kürzestes.',
          eq.equal ? `Kein solches Paar ist im Produktautomaten erreichbar – also gleiche Sprache. (Gleichwertig: Die Minimalautomaten sind bis auf Umbenennung gleich.)` : `Das Wort „${eq.diff.word || 'ε'}“ führt in ein solches Paar.`,
        ].map((s) => s.replace(' unter den  erreichbaren', '')))));
    }
    const pr = practice(() => {
      if (!res) throw new Error('Erst einen gültigen Ausdruck eingeben.');
      const S = res.M.alphabet.length ? res.M.alphabet : ['0'];
      const w = range(rnd(7)).map(() => S[rnd(S.length)]).join('');
      const ok = dfaAccepts(res.M, w);
      return { prompt: `Liegt <span class="mono">${w || 'ε'}</span> in L(<span class="mono">${esc2(regexStr(res.ast))}</span>)?`, choices: ['ja', 'nein'], check: (c) => (c === 'ja') === ok, solution: () => { wIn.value = w; test(); return `<b>${ok ? 'Ja' : 'Nein'}</b>. Den Lauf im Minimal-DEA siehst du oben unter „Wort testen“.`; } };
    });
    root.append(h('div', { class: 'row' }, fieldEl('Vorlage', tpl), fieldEl('Regulärer Ausdruck r', rIn)), helpBox('Syntax', RE_HELP), info,
      h('div', { class: 'row' }, fieldEl('Graph', view)), graph, mapBox,
      heading('Wort testen'), h('div', { class: 'row' }, fieldEl('Wort w', wIn)), testOut,
      heading('Alle Wörter bis Länge n'), h('div', { class: 'row' }, fieldEl('n', nIn)), listOut,
      heading('Äquivalenzprüfer'), h('div', { class: 'row' }, fieldEl('Vorlage', eqTpl)), h('div', { class: 'row' }, fieldEl('r₁', aIn), fieldEl('r₂', bIn)), eqOut,
      h('div', { class: 'row' }, pr.button, askBtn(api, () => `Regulärer Ausdruck: ${rIn.value}\n${res ? `Thompson-NEA ${res.N.states.length} Zustände, Potenzmengen-DEA ${res.D.states.length}, Minimal-DEA ${res.M.states.length}.\nMinimal-DEA:\n${automatonToText(res.M)}` : ''}\nÄquivalenztest: ${aIn.value} vs ${bIn.value}: ${eq ? (eq.equal ? 'äquivalent' : 'verschieden, Wort ' + (eq.diff.word || 'ε')) : '–'}`, 'Erklär mir, welche Sprache dieser Ausdruck beschreibt und wie der Weg Ausdruck → NEA → DEA → Minimal-DEA funktioniert.')),
      pr.box);
    build(); doEq();
  }
  const esc2 = (s) => BB.esc(s);

  // ---------------------------------------------------------------------
  //  5. Pumping-Lemma-Spiel
  // ---------------------------------------------------------------------
  const PUMP_LOGIC = '**Logik der Quantoren.** Das Pumping-Lemma sagt: Ist $L$ regulär, dann gilt\n\n' +
    '$$\\exists n \\ge 1\\ \\forall w \\in L,\\ |w| \\ge n\\ \\exists x,y,z\\ (w = xyz,\\ |xy| \\le n,\\ |y| \\ge 1)\\ \\forall k \\ge 0:\\ xy^kz \\in L.$$\n\n' +
    'Für einen Beweis, dass $L$ **nicht** regulär ist, zeigst du die Negation (Quantoren-Negation aus Kapitel 6: aus $\\exists$ wird $\\forall$ und umgekehrt):\n\n' +
    '$$\\forall n\\ \\exists w \\in L,\\ |w| \\ge n\\ \\forall x,y,z \\text{ (zulässig)}\\ \\exists k:\\ xy^kz \\notin L.$$\n\n' +
    'Im Spiel macht der Gegner die Züge, die in der Negation mit $\\forall$ stehen ($n$ und die Zerlegung), du die mit $\\exists$ ($w$ und $k$). Ein echter Beweis ist eine **Gewinnstrategie**: dein $w$ muss für jedes $n$ funktionieren (deshalb hängt es von $n$ ab, etwa $a^nb^n$) und gegen **jede** zulässige Zerlegung muss es ein $k$ geben. Ein einzelnes gelungenes Beispiel reicht nicht. Umgekehrt beweist eine gewonnene Partie des Gegners nichts: Das Lemma ist nur eine notwendige Bedingung für Regularität.';
  function mountPump(root, api) {
    const langSel = sel('gds-aut-pump-lang', PUMP.map((l) => l.name));
    const box = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } });
    let lang = PUMP[0], n = 3, w = null, an = null, dec = null, mode = 'gegner', log = [];
    langSel.onchange = () => { lang = PUMP[+langSel.value]; newN(); };
    function newN() { n = lang.fixedN || 2 + rnd(4); w = null; an = null; dec = null; log = []; render(); }
    function render() {
      const parts = [];
      parts.push(h('div', { class: 'out', html: `${tex(lang.tex)}` + (lang.regular ? ' <span class="pill warn">Achtung: Falle</span>' : '') }));
      parts.push(h('div', { class: 'row', style: { alignItems: 'center' } }, h('span', null, h('b', null, '1. Gegner wählt '), h('span', { html: tex(`n = ${n}`) })), btn('Gegner soll neu wählen', newN, 'ghost')));
      const wIn = txt('gds-aut-pump-w', w || '', { style: { width: '16em' }, placeholder: 'z. B. aaabbb' });
      const msg = h('div');
      const setW = () => {
        const v = wIn.value.replace(/\s+/g, '');
        if (v.length > 200) { msg.replaceChildren(errP('Bitte höchstens 200 Zeichen.')); return; }
        if (!lang.member(v)) { msg.replaceChildren(errP(`„${v || 'ε'}“ liegt nicht in L. Du musst ein Wort aus L wählen.`)); return; }
        if (v.length < n) { msg.replaceChildren(errP(`|w| = ${v.length} < n = ${n}. Das Wort muss mindestens n Zeichen haben.`)); return; }
        w = v; an = pumpAnalyze(lang, w, n); dec = mode === 'gegner' ? an.pick : an.decs[0]; log = []; render();
      };
      wIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') setW(); });
      parts.push(h('div', null, h('b', null, '2. Du wählst w ∈ L mit |w| ≥ n'),
        h('div', { class: 'row' }, fieldEl('Wort w', wIn), btn('w festlegen', setW), btn('Tipp', () => { wIn.value = lang.tip(n); msg.replaceChildren(h('p', { class: 'note', style: { margin: 0 } }, 'Ein bewährter Vorschlag. Überleg dir, warum gerade dieses Wort gut ist.')); }, 'ghost')), msg));
      if (w) {
        const modeSel = sel('gds-aut-pump-mode', ['Gegner wählt die Zerlegung (stärkster Zug)', 'Ich wähle selbst eine Zerlegung']);
        modeSel.value = mode === 'gegner' ? '0' : '1';
        modeSel.onchange = () => { mode = modeSel.value === '0' ? 'gegner' : 'selbst'; dec = mode === 'gegner' ? an.pick : an.decs[0]; log = []; render(); };
        const decRow = h('div', { class: 'row' }, fieldEl('Wer zerlegt?', modeSel));
        if (mode === 'selbst') {
          const xl = num('gds-aut-pump-x', dec.x.length, 0, n - 1), yl = num('gds-aut-pump-y', dec.y.length, 1, n);
          const upd = () => {
            const i = parseInt(xl.value, 10), j = parseInt(yl.value, 10);
            const d = an.decs.find((d0) => d0.x.length === i && d0.y.length === j);
            if (!d) { decMsg.replaceChildren(errP(`Unzulässig: Es muss |y| ≥ 1, |xy| ≤ n = ${n} und |xy| ≤ |w| gelten.`)); return; }
            dec = d; log = []; render();
          };
          xl.onchange = upd; yl.onchange = upd;
          decRow.append(fieldEl('|x|', xl), fieldEl('|y|', yl));
        }
        const decMsg = h('div');
        const showDec = (d) => h('span', { class: 'mono', style: { fontSize: '16px' } },
          h('span', { title: 'x' }, d.x || 'ε'), ' · ', h('span', { class: 'hl', style: { padding: '0 3px', borderRadius: '3px' }, title: 'y' }, d.y), ' · ', h('span', { title: 'z' }, d.z || 'ε'));
        parts.push(h('div', null, h('b', null, `3. Zerlegung w = xyz mit |xy| ≤ ${n}, |y| ≥ 1`), decRow, decMsg,
          h('p', { style: { margin: '6px 0 0' } }, mode === 'gegner' ? 'Der Gegner hat alle zulässigen Zerlegungen durchprobiert und wählt: ' : 'Deine Zerlegung: ', showDec(dec),
            h('span', { class: 'note' }, `  (x = „${dec.x || 'ε'}“, y = „${dec.y}“, z = „${dec.z || 'ε'}“)`))));
        const kIn = num('gds-aut-pump-k', 2, 0, 50);
        const pump = () => {
          const k = Math.max(0, Math.min(50, parseInt(kIn.value, 10) || 0));
          const pw = pumpWord(dec, k), inL = lang.member(pw);
          log.unshift({ k, pw, inL });
          render();
        };
        kIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') pump(); });
        parts.push(h('div', null, h('b', null, '4. Du wählst k und prüfst xyᵏz ∉ L'), h('div', { class: 'row' }, fieldEl('k', kIn), btn('Pumpen', pump))));
        if (log.length) {
          const L0 = log[0];
          const shown = L0.pw.length > 80 ? L0.pw.slice(0, 80) + '…' : L0.pw;
          const items = [h('p', { style: { margin: 0 } }, h('span', { html: tex(`x y^{${L0.k}} z`) }), ' = ', h('span', { class: 'mono' }, shown || 'ε'), ` (Länge ${L0.pw.length}) `, h('b', { class: L0.inL ? 'bad' : 'ok' }, L0.inL ? '∈ L' : '∉ L'))];
          if (!L0.inL) {
            items.push(h('p', { class: 'ok', style: { margin: 0 } }, 'Diese Zerlegung ist widerlegt.'));
            if (an.allFail) items.push(h('p', { style: { margin: 0 } }, `Und nicht nur diese: Gegen alle ${an.decs.length} zulässigen Zerlegungen gibt es ein passendes k (siehe Tabelle). Dein w gewinnt also für n = ${n}. Für den Beweis brauchst du dieselbe Strategie für jedes n.`));
          } else {
            items.push(h('p', { class: 'bad', style: { margin: 0 } }, 'Das gepumpte Wort liegt noch in L. Versuch ein anderes k.'));
            if (dec.failK === null) items.push(h('p', { class: 'warn', style: { margin: 0 } }, 'Bei dieser Zerlegung bleibt xyᵏz für alle geprüften k = 0…12 in L. Damit gewinnt der Gegner gegen dein w – wähle ein anderes w.'));
          }
          if (log.length > 1) items.push(h('p', { class: 'note', style: { margin: 0 } }, 'Vorher: ' + log.slice(1, 6).map((x) => `k=${x.k}: ${x.inL ? '∈' : '∉'} L`).join(', ')));
          parts.push(h('div', { class: 'out' }, items));
        }
        parts.push(h('details', null, h('summary', { style: { cursor: 'pointer' } }, `Alle ${an.decs.length} zulässigen Zerlegungen von w (Gegner-Sicht)`),
          h('div', { class: 'out' }, h('table', { class: 'grid mono' },
            h('tr', null, h('th', null, 'x'), h('th', null, 'y'), h('th', null, 'z'), h('th', null, 'k mit xyᵏz ∉ L')),
            an.decs.map((d) => h('tr', null, h('td', null, d.x || 'ε'), h('td', { class: 'hl' }, d.y), h('td', null, d.z.length > 24 ? d.z.slice(0, 24) + '…' : d.z || 'ε'),
              h('td', { class: d.failK === null ? 'bad' : 'ok' }, d.failK === null ? 'keins (k ≤ 12)' : 'k = ' + d.failK))))),
          h('p', { class: 'note' }, an.allFail ? 'Jede Zeile hat ein k: Dein w ist eine Gewinnwahl gegen dieses n.' : `${an.survivors.length} Zerlegung(en) überleben alle geprüften k – der Gegner wählt eine davon.`)));
        if (lang.regular) parts.push(h('div', { class: 'out', html: md('**Warum der Gegner hier immer gewinnt:** ' + lang.why) }));
        else parts.push(h('details', null, h('summary', { style: { cursor: 'pointer' } }, 'Musterargument für diese Sprache'), h('div', { html: md(lang.why) })));
      }
      parts.push(h('div', { class: 'out', html: md(PUMP_LOGIC) }));
      box.replaceChildren(...parts);
    }
    root.append(h('div', { class: 'row' }, fieldEl('Sprache', langSel)), box,
      h('div', { class: 'row' }, askBtn(api, () => `Pumping-Lemma-Spiel. Sprache: ${lang.name}. n = ${n}. w = ${w || '(noch nicht gewählt)'}. ${dec ? `Zerlegung x="${dec.x}", y="${dec.y}", z="${dec.z}". ` : ''}${log.length ? `Gepumpt mit k=${log[0].k}: ${log[0].inL ? 'in L' : 'nicht in L'}. ` : ''}${an ? (an.allFail ? 'Alle zulässigen Zerlegungen sind widerlegbar.' : `${an.survivors.length} Zerlegungen überleben alle k ≤ 12.`) : ''}`, 'Erklär mir diese Partie: Ist mein w eine gute Wahl, und wie schreibe ich daraus einen sauberen Beweis (oder warum geht das hier nicht)?')));
    newN();
  }

  // ---------------------------------------------------------------------
  //  6. Grammatik-Ableiter
  // ---------------------------------------------------------------------
  const GR_TPL = [
    { name: 'aⁿbⁿ (Stoff)', text: 'S -> aSb | ε', word: 'aabb', n: 8 },
    { name: 'Endet auf 01, Typ 3 (Stoff)', text: 'S -> 0S | 1S | 0A\nA -> 1', word: '1101', n: 4 },
    { name: 'Klammerausdrücke (Stoff)', text: 'S -> (S)S | ε', word: '(())()', n: 6 },
    { name: 'aⁿbⁿcⁿ (Typ 1)', text: 'S -> aSBC | aBC\nCB -> BC\naB -> ab\nbB -> bb\nbC -> bc\ncC -> cc', word: 'aabbcc', n: 9 },
  ];
  const GR_HELP = 'Eine Zeile pro Variable: `S -> aSb | ε`. **Großbuchstaben** (optional mit Ziffern, z. B. `A1`) sind Variablen, alle anderen Zeichen Terminale. ε schreibst du als `ε`, `eps` oder als leere Alternative. Startsymbol ist die linke Seite der ersten Zeile. Linke Seiten mit mehreren Zeichen (`CB -> BC`) sind erlaubt (Typ 1/0).';
  const TYPE_TXT = { 3: 'Typ 3 (regulär)', 2: 'Typ 2 (kontextfrei)', 1: 'Typ 1 (kontextsensitiv)', 0: 'Typ 0 (allgemein)' };
  function mountGrammar(root, api) {
    const tpl = sel('gds-aut-gr-tpl', GR_TPL.map((t) => t.name));
    const ta = area('gds-aut-gr-def', GR_TPL[0].text, 6);
    const wIn = txt('gds-aut-gr-word', GR_TPL[0].word, { style: { width: '12em' } });
    const nIn = num('gds-aut-gr-n', GR_TPL[0].n, 0, 14);
    const info = h('div'), derOut = h('div'), genOut = h('div');
    let G = null, der = null;
    tpl.onchange = () => { const t = GR_TPL[+tpl.value]; ta.value = t.text; wIn.value = t.word; nIn.value = String(t.n); build(); };
    ta.oninput = build; wIn.oninput = doDerive; nIn.oninput = doGen;
    function build() {
      const r = parseGrammar(ta.value);
      if (r.errors.length) { G = null; info.replaceChildren(...r.errors.map(errP)); derOut.replaceChildren(); genOut.replaceChildren(); return; }
      G = r.G;
      const why = [];
      why.push(G.cfBad.length ? `Nicht kontextfrei, weil links mehr als eine Variable steht: <span class="mono">${G.cfBad.map(ruleStr).join('; ')}</span>.` : 'Jede linke Seite ist eine einzelne Variable → mindestens Typ 2 (kontextfrei, $A \\to \\alpha$).');
      if (G.cf) why.push(G.t3Bad.length ? `Nicht Typ 3, weil diese Regeln nicht die Form $A \\to aB \\mid a \\mid \\varepsilon$ haben: <span class="mono">${G.t3Bad.map(ruleStr).join('; ')}</span>.` : 'Alle Regeln haben die Form $A \\to aB \\mid a \\mid \\varepsilon$ → Typ 3 (rechtslinear).');
      else why.push(G.t1Bad.length ? `Nicht Typ 1, weil diese Regeln verkürzen ($|\\alpha| > |\\beta|$): <span class="mono">${G.t1Bad.map(ruleStr).join('; ')}</span>.` : 'Keine Regel verkürzt ($|\\alpha| \\le |\\beta|$) → Typ 1 (kontextsensitiv).');
      if (G.cf && G.rules.some((x) => !x.rhs.length)) why.push('Hinweis: ε-Regeln sind in Typ 2/3 erlaubt. Für die Sprachen gilt trotzdem Typ 2 ⊂ Typ 1, weil man ε-Regeln bis auf $S \\to \\varepsilon$ entfernen kann.');
      info.replaceChildren(h('div', { class: 'out' },
        h('p', { style: { margin: 0 }, html: tex(`G = (V, \\Sigma, P, ${G.start}),\\ V = \\{${G.V.join(', ')}\\},\\ \\Sigma = \\{${G.T.map((t) => (/[{}\\]/.test(t) ? '\\' + t : t)).join(', ')}\\}`) }),
        h('p', { style: { margin: '6px 0' } }, h('b', null, TYPE_TXT[G.type])),
        stepsEl(why.map((s) => md(s).replace(/^<p>|<\/p>\s*$/g, '')))));
      doDerive(); doGen();
    }
    function doDerive() {
      if (!G) return;
      const w = wIn.value.replace(/\s+/g, '');
      if (w.length > 24) { derOut.replaceChildren(errP('Bitte höchstens 24 Zeichen – die Suche wächst exponentiell.')); return; }
      der = derive(G, w);
      if (!der.found) {
        derOut.replaceChildren(h('div', { class: 'out' }, h('p', { class: 'bad', style: { margin: 0 } },
          der.limit ? `Keine Ableitung gefunden (Suche nach ${der.nodes} Satzformen abgebrochen).` : `„${w || 'ε'}“ ist nicht ableitbar: Die Suche hat alle ${der.nodes} Satzformen innerhalb der Längenschranke geprüft.`)));
        return;
      }
      const fmt = (f, pos, len) => h('span', { class: 'mono' }, f.length ? f.map((s, i) => h('span', { class: i >= pos && i < pos + len ? 'hl' : null, style: { borderRadius: '3px' } }, s)) : 'ε');
      const chain = der.chain;
      const items = chain.slice(1).map((c, i) => h('span', null, fmt(chain[i].form, c.pos, c.rule.lhs.length), ' ⇒ ', fmt(c.form, -1, 0), h('span', { class: 'note' }, `   mit ${ruleStr(c.rule)}`)));
      derOut.replaceChildren(h('div', { class: 'out' },
        h('p', { style: { margin: '0 0 6px', fontWeight: 600 }, class: 'ok' }, `${der.leftmost ? 'Linksableitung' : 'Ableitung'} in ${chain.length - 1} Schritten:`),
        h('p', { class: 'mono', style: { margin: '0 0 8px', fontSize: '15px' } }, chain.map((c) => c.form.join('') || 'ε').join(' ⇒ ')),
        stepsEl(items),
        h('p', { class: 'note', style: { margin: '6px 0 0' } }, der.leftmost ? 'Markiert ist jeweils die ersetzte Variable – immer die linkeste (Linksableitung). Gesucht per Breitensuche, also eine kürzeste Ableitung.' : 'Die Grammatik ist nicht kontextfrei: Ersetzt wird an beliebiger Stelle (markiert). Gesucht per Breitensuche.')));
    }
    function doGen() {
      if (!G) return;
      const n = Math.max(0, Math.min(14, parseInt(nIn.value, 10) || 0));
      const g = generateWords(G, n);
      genOut.replaceChildren(h('div', { class: 'out mono', style: { lineHeight: '1.8' } },
        g.words.length ? g.words.map((x) => h('span', { class: 'pill', style: { marginRight: '4px' } }, x || 'ε')) : h('span', { class: 'muted' }, 'keine'),
        h('p', { class: 'note', style: { margin: '4px 0 0' } }, `${g.words.length} Wörter mit Länge ≤ ${n}${g.limit ? ' (Suche begrenzt, evtl. unvollständig)' : ''}.`)));
    }
    root.append(h('div', { class: 'row' }, fieldEl('Vorlage', tpl)), fieldEl('Grammatik', ta), helpBox('Eingabeformat', GR_HELP), info,
      heading('Ableitung suchen'), h('div', { class: 'row' }, fieldEl('Wort w', wIn)), derOut,
      heading('Alle Wörter bis Länge n'), h('div', { class: 'row' }, fieldEl('n', nIn)), genOut,
      h('div', { class: 'row' }, askBtn(api, () => `Grammatik:\n${ta.value}\nTyp: ${G ? TYPE_TXT[G.type] : '–'}\nWort: ${wIn.value}\nAbleitung: ${der && der.found ? der.chain.map((c) => c.form.join('') || 'ε').join(' ⇒ ') : 'keine gefunden'}`, 'Erklär mir diese Grammatik: welche Sprache sie erzeugt, warum sie diesen Chomsky-Typ hat und wie die Ableitung zustande kommt.')));
    build();
  }

  // ---------------------------------------------------------------------
  //  7. Prädikatenlogik-Auswerter
  // ---------------------------------------------------------------------
  const FO_TPL = [
    { name: '∀x∃y (x < y) auf {0,1,2} (Stoff)', k: 3, s: '', f: 'forall x exists y (x < y)', env: '' },
    { name: '∃y∀x (x ≤ y): größtes Element', k: 3, s: '', f: 'exists y forall x (x <= y)', env: '' },
    { name: '∀x (gerade ∨ ungerade)', k: 4, s: '', f: 'forall x (gerade(x) | ungerade(x))', env: '' },
    { name: '∀x gerade ∨ ∀x ungerade (nicht äquivalent!)', k: 4, s: '', f: '(forall x gerade(x)) | (forall x ungerade(x))', env: '' },
    { name: 'Teilbarkeit ist antisymmetrisch', k: 6, s: '', f: 'forall x forall y (teilt(x,y) & teilt(y,x) -> x = y)', env: '' },
    { name: 'Jeder Student besucht eine LVA (Stoff)', k: 4, s: '# 0, 1 sind Studenten, 2, 3 sind LVAs\nS = {0, 1}\nL = {2, 3}\nB = {(0,2), (1,3), (1,2)}', f: 'forall x (S(x) -> exists y (L(y) & B(x,y)))', env: '' },
    { name: 'Freie Variable x mit Belegung x = 1', k: 3, s: '', f: 'exists y (x < y)', env: 'x = 1' },
  ];
  const FO_POOL = ['forall x exists y (x < y)', 'exists y forall x (x <= y)', 'forall x exists y (y < x)', 'exists x forall y (x <= y)', 'forall x (prim(x) -> ungerade(x))',
    'exists x (gerade(x) & prim(x))', 'forall x forall y (x < y -> exists z (x < z & z < y))', 'forall x exists y (teilt(y, x) & y != x)', 'exists x forall y teilt(x, y)', 'forall x exists y nf(x, y)', 'exists x exists y (x != y & teilt(x, y))'];
  const FO_HELP = 'Formeln: `forall x` / `A x` / `∀x` und `exists y` / `E y` / `∃y`; Junktoren `!` (¬), `&` (∧), `|` (∨), `->` (→), `<->` (↔); Vergleiche `<  <=  >  >=  =  !=`; Konstanten sind Zahlen aus $U$. Ein Quantor bindet so eng wie ¬: `forall x P(x) -> Q(x)` heißt $(\\forall x\\, P(x)) \\to Q(x)$. Mit Punkt reicht er bis zum Ende: `forall x. P(x) -> Q(x)`.\n\n' +
    'Eingebaute Prädikate: `gerade(x)`, `ungerade(x)`, `prim(x)`, `teilt(x,y)` (x teilt y), `nf(x,y)` (y = x+1). Eigene Prädikate in der Struktur: `P = {0, 2}` (einstellig) oder `R = {(0,1), (1,2)}` (zweistellig).';
  function mountFO(root, api) {
    const tpl = sel('gds-aut-fo-tpl', FO_TPL.map((t) => t.name));
    const kIn = num('gds-aut-fo-k', FO_TPL[0].k, 1, 12);
    const sIn = area('gds-aut-fo-struct', FO_TPL[0].s, 3);
    const fIn = txt('gds-aut-fo-formula', FO_TPL[0].f, { style: { width: '100%' } });
    const eIn = txt('gds-aut-fo-env', FO_TPL[0].env, { style: { width: '10em' }, placeholder: 'x = 1, y = 0' });
    const info = h('div'), treeBox = h('div'), negBox = h('div');
    let ctxText = '';
    tpl.onchange = () => { const t = FO_TPL[+tpl.value]; kIn.value = String(t.k); sIn.value = t.s; fIn.value = t.f; eIn.value = t.env; build(); };
    for (const el of [kIn, sIn, fIn, eIn]) el.oninput = build;
    const envStr = (env) => { const e = Object.entries(env); return e.length ? '[' + e.map(([k, v]) => `${k}↦${v}`).join(', ') + ']' : ''; };
    function nodeEl(f, env, S, depth) {
      const val = evalFO(f, env, S);
      const valEl = h('b', { class: val ? 'ok' : 'bad' }, val ? 'wahr' : 'falsch');
      if (['rel', 'pred', 'top', 'bot'].includes(f.t)) {
        let inst = '';
        if (f.t === 'rel') inst = `${evalTermSafe(f.l, env)} ${REL_SYM[f.op]} ${evalTermSafe(f.r, env)}`;
        if (f.t === 'pred') inst = `${f.p}(${f.args.map((a) => evalTermSafe(a, env)).join(', ')})`;
        return h('div', { style: { padding: '2px 0' } }, h('span', { class: 'mono' }, foStr(f)), inst && inst !== foStr(f) ? h('span', { class: 'muted mono' }, `  mit ${envStr(env)}: ${inst}`) : null, ' : ', valEl);
      }
      let note = '';
      if (f.t === 'all' || f.t === 'ex') {
        const vals = range(S.k).map((u) => evalFO(f.a, Object.assign({}, env, { [f.v]: u }), S));
        const tw0 = vals.map((v, u) => (v ? u : -1)).filter((u) => u >= 0), fw0 = vals.map((v, u) => (!v ? u : -1)).filter((u) => u >= 0);
        if (f.t === 'all') note = val ? `für alle u ∈ U erfüllt` : `Gegenbeispiel: ${f.v} = ${fw0.join(', ')}`;
        else note = val ? `Zeuge: ${f.v} = ${tw0.join(', ')}` : 'kein Zeuge in U';
      }
      const sum = h('summary', { style: { cursor: 'pointer' } }, h('span', { class: 'mono' }, (envStr(env) ? envStr(env) + ' ⊨? ' : '') + foStr(f)), ' : ', valEl, note ? h('span', { class: 'note' }, '  – ' + note) : null);
      const kidsBox = h('div', { style: { marginLeft: '14px', borderLeft: '1px solid var(--line)', paddingLeft: '10px', display: 'flex', flexDirection: 'column', gap: '2px' } });
      const fill = () => {
        if (kidsBox.childElementCount) return;
        if (f.t === 'all' || f.t === 'ex') kidsBox.append(h('div', { class: 'note' }, `${f.t === 'all' ? 'Für alle' : 'Für ein'} u ∈ U = {${range(S.k).join(', ')}} prüfen: ${envStr(Object.assign({}, env, { [f.v]: 'u' }))} ⊨ ${foStr(f.a)}`));
        for (const kd of foKids(f, env, S)) {
          const el = nodeEl(kd.f, kd.env, S, depth + 1);
          if (kd.u !== undefined) {
            const kv = evalFO(kd.f, kd.env, S);
            const decisive = f.t === 'all' ? !kv : kv;
            if (decisive) el.prepend(h('span', { class: 'pill ' + (f.t === 'all' ? 'bad' : 'ok'), style: { marginRight: '6px' } }, f.t === 'all' ? 'Gegenbeispiel' : 'Zeuge'));
          }
          kidsBox.append(el);
        }
      };
      const d = h('details', { ontoggle: () => { if (d.open) fill(); } }, sum, kidsBox);
      if (depth < 1) { d.open = true; fill(); }
      return d;
    }
    let curS = null;
    const evalTermSafe = (t, env) => { try { return evalTerm(t, env, curS); } catch (e) { return '?'; } };
    function build() {
      const k = Math.max(1, Math.min(12, parseInt(kIn.value, 10) || 1));
      const st = parseStructure(sIn.value, k);
      let f;
      try { f = parseFO(fIn.value); } catch (e) { info.replaceChildren(errP(e.message)); treeBox.replaceChildren(); negBox.replaceChildren(); return; }
      if (st.errors.length) { info.replaceChildren(...st.errors.map(errP)); treeBox.replaceChildren(); negBox.replaceChildren(); return; }
      const S = { k, preds: st.preds };
      curS = S;
      const env = {};
      for (const m of eIn.value.matchAll(/([A-Za-z_][\w']*)\s*=\s*(\d+)/g)) env[m[1]] = +m[2];
      const badEnv = Object.entries(env).filter(([, v]) => v >= k);
      const fv = [...freeVars(f)], bv = boundVars(f);
      const predList = Object.entries(st.preds).map(([n, p]) => `${n} = {${p.tuples.map((t) => (t.length === 1 ? t[0] : '(' + t.join(',') + ')')).join(', ')}}`);
      const usedB = uniq(JSON.stringify(f).match(/"p":"(\w+)"/g) || []).map((s) => s.slice(5, -1)).filter((p) => FO_BUILTIN[p] && !st.preds[p]);
      const infoParts = [
        h('p', { style: { margin: 0 } }, 'Formel: ', h('b', { class: 'mono' }, foStr(f))),
        h('p', { style: { margin: 0 }, html: `Struktur: ${tex(`U = \\{${range(k).join(', ')}\\}`)}${predList.length ? ', ' + predList.map((s) => `<span class="mono">${esc2(s)}</span>`).join(', ') : ''}${usedB.length ? '; ' + usedB.map((p) => `<span class="mono">${p}</span>: ${FO_BUILTIN[p].d}`).join('; ') : ''}` }),
        h('p', { style: { margin: 0 } }, `Gebundene Variablen: ${bv.length ? bv.join(', ') : 'keine'}. Freie Variablen: ${fv.length ? fv.join(', ') : 'keine'}`,
          fv.length ? '' : ' → die Formel ist ein Satz.'),
      ];
      const missing = fv.filter((v) => !(v in env));
      if (badEnv.length) infoParts.push(errP(`Belegung ${badEnv.map(([a, v]) => a + ' = ' + v).join(', ')} liegt nicht in U.`));
      else if (missing.length) infoParts.push(errP(`Die freien Variablen ${missing.join(', ')} brauchen einen Wert: trage unten eine Belegung ein, z. B. „${missing[0]} = 0“.`));
      info.replaceChildren(h('div', { class: 'out' }, infoParts));
      if (badEnv.length || missing.length) { treeBox.replaceChildren(); ctxText = ''; } else {
        try {
          const val = evalFO(f, env, S);
          treeBox.replaceChildren(h('div', { class: 'out' },
            h('p', { style: { margin: '0 0 6px', fontWeight: 600 }, class: val ? 'ok' : 'bad' }, `I${Object.keys(env).length ? envStr(env) : ''} ${val ? '⊨' : '⊭'} ${foStr(f)}: ${val ? 'wahr' : 'falsch'}`),
            nodeEl(f, env, S, 0),
            h('p', { class: 'note', style: { margin: '6px 0 0' } }, 'Klappe Teilformeln auf: Bei ∀ wird für jedes u ∈ U geprüft (ein Gegenbeispiel macht sie falsch), bei ∃ genügt ein Zeuge.')));
          ctxText = `Struktur U={0..${k - 1}}, ${predList.join(', ')}\nFormel: ${foStr(f)}\nBelegung: ${envStr(env) || 'keine'}\nWert: ${val ? 'wahr' : 'falsch'}`;
        } catch (e) { treeBox.replaceChildren(errP(e.message)); ctxText = ''; }
      }
      const chain = negChain(f);
      negBox.replaceChildren(h('details', null, h('summary', { style: { cursor: 'pointer' } }, 'Negation nach innen schieben: ¬F umformen'),
        h('div', { class: 'out' }, stepsEl(chain.map((c, i) => `<span class="mono">${i ? '≡ ' : ''}${esc2(foStr(c.f))}</span>${c.rule ? ` <span class="note">(${esc2(c.rule)})</span>` : ' <span class="note">(Ausgangsformel ¬F)</span>'}`)),
          h('p', { class: 'note', style: { margin: '6px 0 0' } }, 'Regeln aus dem Stoff: ¬∀x F ≡ ∃x ¬F und ¬∃x F ≡ ∀x ¬F, dazu De Morgan. Am Ende steht ¬ nur noch direkt vor Atomen.'))));
    }
    const pr = practice(() => {
      const fs = FO_POOL[rnd(FO_POOL.length)], k = 2 + rnd(5);
      const f = parseFO(fs), S = { k, preds: {} };
      const val = evalFO(f, {}, S);
      return {
        prompt: `Ist <span class="mono">${esc2(foStr(f))}</span> in der Struktur mit U = {${range(k).join(', ')}} wahr?`,
        choices: ['wahr', 'falsch'], check: (c) => (c === 'wahr') === val,
        solution: () => { kIn.value = String(k); sIn.value = ''; fIn.value = fs; eIn.value = ''; build(); return `<b>${val ? 'Wahr' : 'Falsch'}</b>. Die Auswertung mit Zeugen bzw. Gegenbeispielen steht jetzt oben im Werkzeug.`; },
      };
    });
    root.append(h('div', { class: 'row' }, fieldEl('Vorlage', tpl), fieldEl('|U| = k', kIn)),
      fieldEl('Eigene Prädikate (optional)', sIn), fieldEl('Formel', fIn), h('div', { class: 'row' }, fieldEl('Belegung freier Variablen', eIn)),
      helpBox('Syntax und eingebaute Prädikate', FO_HELP), info, treeBox, negBox,
      h('div', { class: 'row' }, pr.button, askBtn(api, () => ctxText || `Formel: ${fIn.value}`, 'Erklär mir diese Auswertung: Wie gehe ich die Quantoren durch, und was ist hier Zeuge bzw. Gegenbeispiel?')),
      pr.box);
    build();
  }

  // ---------------------------------------------------------------------
  //  8. Petri-Netz-Simulator
  // ---------------------------------------------------------------------
  const PN_TPL = [
    { name: 'Gegenseitiger Ausschluss (Stoff)', y: '0,1,1,0,1', text: '# p1/p4: Prozess wartet, p2/p5: kritisch, p3: Sperre frei\nstellen p1=1, p2=0, p3=1, p4=1, p5=0\nt1: p1, p3 -> p2\nt2: p2 -> p1, p3\nt3: p4, p3 -> p5\nt4: p5 -> p4, p3' },
    { name: 'Erzeuger–Verbraucher mit Puffer (Kapazität 2)', y: '0,0,1,1,0,0', text: '# frei = freie Pufferplätze\nstellen e1=1, e2=0, puffer=0, frei=2, v1=1, v2=0\nproduzieren: e1 -> e2\nablegen: e2, frei -> e1, puffer\nentnehmen: v1, puffer -> v2, frei\nverbrauchen: v2 -> v1' },
    { name: 'Erzeuger ohne Kapazität (unbeschränkt)', y: '1,0', text: '# Der Puffer kann beliebig wachsen\nstellen bereit=1, puffer=0\nproduzieren: bereit -> bereit, puffer\nverbrauchen: puffer ->' },
    { name: 'Knallgas mit Gewichten (Verklemmung)', y: '1,2,1', text: '# 2 H2 + O2 -> 2 H2O; Gewichte als 2*Stelle\nstellen H2=4, O2=3, H2O=0\nreaktion: 2*H2, O2 -> 2*H2O' },
  ];
  const PN_HELP = '- `stellen p1=1, p2=0` – Stellen mit Anfangsmarken (fehlt `=k`, ist es 0).\n- `t1: p1, p3 -> p2` – Transition mit Vor- und Nachstellen; Gewicht mit `2*p1`; leere Seite erlaubt (`t: p ->`).\n- `#` beginnt einen Kommentar.';
  function mountPetri(root, api) {
    const tpl = sel('gds-aut-pn-tpl', PN_TPL.map((t) => t.name));
    const ta = area('gds-aut-pn-def', PN_TPL[0].text, 7);
    const yIn = txt('gds-aut-pn-y', PN_TPL[0].y, { style: { width: '12em' } });
    const info = h('div'), graph = h('div'), ctrl = h('div', { class: 'row' }), fireBox = h('div'), matBox = h('div'), reachBox = h('div'), invBox = h('div');
    let N = null, M = null, hist = [], msg = null, R = null, props = null;
    tpl.onchange = () => { ta.value = PN_TPL[+tpl.value].text; yIn.value = PN_TPL[+tpl.value].y; build(); };
    ta.oninput = build; yIn.oninput = doInv;
    const tp = (n) => tq(n);
    const vec = (v) => `\\begin{pmatrix}${v.join('\\\\')}\\end{pmatrix}`;
    function build() {
      const r = parsePetri(ta.value);
      if (r.errors.length) { N = null; info.replaceChildren(...r.errors.map(errP)); for (const e of [graph, ctrl, fireBox, matBox, reachBox, invBox]) e.replaceChildren(); return; }
      N = r.net; M = N.M0.slice(); hist = []; msg = null;
      info.replaceChildren(h('div', { html: `${tex(`P = \\{${N.P.map(tp).join(', ')}\\},\\ T = \\{${N.T.map(tp).join(', ')}\\},\\ M_0 = (${N.M0.join(', ')})`)}` }));
      R = reachability(N, 200); props = petriProps(N, R);
      render(); renderMatrix(); renderReach(); doInv();
    }
    function tryFire(t) {
      if (!enabled(N, M, t)) {
        const lack = N.P.map((p, i) => [p, i]).filter(([, i]) => M[i] < N.pre[t][i]);
        msg = { bad: true, html: `<b>${esc2(N.T[t])}</b> ist nicht aktiviert: ` + lack.map(([p, i]) => tex(`M(${tp(p)}) = ${M[i]} < W(${tp(p)}, ${tp(N.T[t])}) = ${N.pre[t][i]}`)).join(', ') };
        render(); return;
      }
      const before = M.slice();
      M = fire(N, M, t); hist.push(t);
      const pre = N.P.map((p, i) => [p, i]).filter(([, i]) => N.pre[t][i] > 0);
      const act = pre.length ? pre.map(([p, i]) => tex(`M(${tp(p)}) = ${before[i]} \\ge W(${tp(p)}, ${tp(N.T[t])}) = ${N.pre[t][i]}`)).join(', ') : 'keine Vorstellen, also immer aktiviert';
      const rows = N.P.map((p, i) => `M'(${tp(p)}) &= ${before[i]} - ${N.pre[t][i]} + ${N.post[t][i]} = ${M[i]}`).join('\\\\');
      msg = { bad: false, html: `<b>${esc2(N.T[t])}</b> geschaltet. Aktiviert, weil ${act}.<br>Schaltregel ${tex("M'(p) = M(p) - W(p,t) + W(t,p)")}:<div style="overflow-x:auto">${tex(`\\begin{aligned}${rows}\\end{aligned}`, true)}</div>` };
      render(); renderMatrix(); renderReach();
    }
    function render() {
      const en = new Set(N.T.map((_, t) => t).filter((t) => enabled(N, M, t)));
      const nodes = [
        ...N.P.map((p, i) => ({ id: 'p:' + p, label: p, shape: 'place', tokens: M[i], title: `${p}: ${M[i]} Marke(n)` })),
        ...N.T.map((t, j) => ({ id: 't:' + t, label: t, shape: 'bar', active: en.has(j), clickable: true, title: en.has(j) ? `${t} ist aktiviert – klicken zum Schalten` : `${t} ist nicht aktiviert` })),
      ];
      const edges = [];
      N.T.forEach((t, j) => N.P.forEach((p, i) => {
        if (N.pre[j][i]) edges.push({ from: 'p:' + p, to: 't:' + t, label: N.pre[j][i] > 1 ? N.pre[j][i] : '', active: hist.length && hist[hist.length - 1] === j });
        if (N.post[j][i]) edges.push({ from: 't:' + t, to: 'p:' + p, label: N.post[j][i] > 1 ? N.post[j][i] : '', active: hist.length && hist[hist.length - 1] === j });
      }));
      const roots = N.P.filter((_, i) => N.M0[i] > 0).map((p) => 'p:' + p);
      graph.replaceChildren(svgBox({ nodes, edges, roots: roots.length ? roots : ['p:' + N.P[0]], layout: 'layers', title: 'Petri-Netz' }, (id) => { if (id.startsWith('t:')) tryFire(N.T.indexOf(id.slice(2))); }),
        h('p', { class: 'note', style: { margin: 0 } }, 'Aktivierte Transitionen sind farbig – klick auf einen Balken oder einen Knopf, um zu schalten.'));
      ctrl.replaceChildren(...N.T.map((t, j) => btn(t, () => tryFire(j), en.has(j) ? null : 'ghost')),
        btn('↶ Zurück', () => { if (!hist.length) return; hist.pop(); M = N.M0.slice(); for (const t of hist) M = fire(N, M, t); msg = null; render(); renderMatrix(); renderReach(); }, 'ghost'),
        btn('Zurücksetzen', () => { M = N.M0.slice(); hist = []; msg = null; render(); renderMatrix(); renderReach(); }, 'ghost'));
      fireBox.replaceChildren(h('div', { class: 'out' },
        h('p', { style: { margin: 0 }, html: `Aktuelle Markierung ${tex(`M = (${M.join(', ')})`)}; Schaltfolge: <span class="mono">${hist.length ? hist.map((t) => esc2(N.T[t])).join(' ') : '– (noch nichts geschaltet)'}</span>` }),
        en.size ? h('p', { style: { margin: 0 } }, `Aktiviert: ${[...en].map((t) => N.T[t]).join(', ')}`) : h('p', { class: 'bad', style: { margin: 0 } }, 'Keine Transition aktiviert: Verklemmung (toter Zustand).'),
        msg ? h('div', { class: msg.bad ? 'bad' : null, style: { marginTop: '6px' }, html: msg.html }) : null));
    }
    function renderMatrix() {
      const C = incidence(N);
      const x = N.T.map((_, t) => hist.filter((u) => u === t).length);
      const Mx = N.P.map((_, p) => N.M0[p] + N.T.reduce((s, _t, t) => s + C[p][t] * x[t], 0));
      const same = Mx.every((v, i) => v === M[i]);
      matBox.replaceChildren(heading('Inzidenzmatrix und Zustandsgleichung'),
        h('div', { class: 'out', style: { overflowX: 'auto' } },
          h('div', { html: tex(`C = \\begin{pmatrix}${C.map((r) => r.join(' & ')).join('\\\\')}\\end{pmatrix}\\quad (C_{p,t} = W(t,p) - W(p,t))`, true) }),
          h('p', { class: 'note', style: { margin: 0 } }, `Zeilen ${N.P.join(', ')}; Spalten ${N.T.join(', ')}.`),
          h('div', { html: tex(`M = M_0 + C\\,x = ${vec(N.M0)} + C ${vec(x)} = ${vec(Mx)}`, true) }),
          h('p', { class: same ? 'ok' : 'bad', style: { margin: 0 } }, `Schaltvektor x = (${x.join(', ')}) zählt, wie oft jede Transition geschaltet hat. ${same ? 'Stimmt mit der aktuellen Markierung überein.' : 'Abweichung – das darf nicht passieren.'}`),
          h('p', { class: 'note', style: { margin: '4px 0 0' } }, 'Die Zustandsgleichung ist notwendig, aber nicht hinreichend für Erreichbarkeit: Eine Lösung x garantiert keine Schaltreihenfolge, in der jede Transition auch aktiviert ist.')));
    }
    function renderReach() {
      const cur = M.join(',');
      const items = [];
      if (R.omega) {
        const A0 = R.nodes[R.omega.from].M, B0 = R.nodes[R.omega.to].M;
        items.push(`<span class="bad">Unbeschränkt:</span> Auf einem Pfad folgt auf ${tex(`(${A0.join(',')})`)} die echt größere Markierung ${tex(`(${B0.join(',')})`)} (mehr Marken auf ${R.omega.places.join(', ')}). Dieselbe Schaltfolge ist wieder aktiviert und lässt sich beliebig oft wiederholen (ω).`);
      }
      if (props.complete) {
        items.push(`Erreichbarkeitsgraph vollständig: <b>${R.nodes.length}</b> Markierungen, ${R.edges.length} Kanten.`);
        items.push(`<b>${props.k}-beschränkt</b> (höchstens ${props.k} Marke(n) pro Stelle; je Stelle: ${N.P.map((p, i) => `${esc2(p)} ≤ ${props.maxTok[i]}`).join(', ')}). ${props.k <= 1 ? '<span class="ok">Also sicher (1-beschränkt).</span>' : 'Nicht sicher.'}`);
      } else {
        items.push(`<span class="warn">Abgebrochen nach ${R.nodes.length} Markierungen</span> – der Graph ist größer${R.omega ? ' (unendlich, siehe ω)' : ''}. Aussagen zu Beschränktheit und Lebendigkeit sind dann nicht vollständig.`);
      }
      items.push(props.dead.length ? `<span class="bad">Nicht verklemmungsfrei:</span> tote Markierung(en) ${props.dead.slice(0, 5).map((i) => tex(`(${R.nodes[i].M.join(',')})`)).join(', ')}.`
        : props.complete ? '<span class="ok">Verklemmungsfrei:</span> In jeder erreichbaren Markierung ist eine Transition aktiviert.' : 'Keine tote Markierung unter den untersuchten gefunden.');
      if (props.live === true) items.push('<span class="ok">Lebendig:</span> Von jeder erreichbaren Markierung aus kann jede Transition wieder aktiviert werden.');
      else if (props.live === false) items.push(`<span class="bad">Nicht lebendig:</span> Von ${tex(`(${R.nodes[props.liveFail.node].M.join(',')})`)} aus ist ${esc2(N.T[props.liveFail.t])} nie mehr aktivierbar.${props.never.length ? ` Nie aktiviert: ${props.never.join(', ')}.` : ''}`);
      else items.push('Lebendigkeit: bei abgebrochenem Graphen nicht entscheidbar.');
      const g = R.nodes.length <= 40 ? svgBox({
        nodes: R.nodes.map((nd, i) => ({ id: 'm' + i, label: '(' + nd.M.join(',') + ')', shape: 'rect', start: i === 0, active: nd.M.join(',') === cur, bad: props.dead.includes(i) })),
        edges: R.edges.map((e) => ({ from: 'm' + e.from, to: 'm' + e.to, label: N.T[e.t] })), roots: ['m0'], layout: 'layers', title: 'Erreichbarkeitsgraph',
      }) : h('p', { class: 'note' }, 'Zu viele Markierungen zum Zeichnen.');
      reachBox.replaceChildren(heading('Erreichbarkeitsgraph (Breitensuche, höchstens 200 Markierungen)'), g,
        h('p', { class: 'note', style: { margin: 0 } }, 'Die aktuelle Markierung ist hervorgehoben, tote Markierungen sind rot umrandet.'), h('div', { class: 'out' }, stepsEl(items)));
    }
    function doInv() {
      if (!N) return;
      const y = yIn.value.split(/[\s,;]+/).filter(Boolean).map(Number);
      if (y.length !== N.P.length || y.some((v) => !Number.isFinite(v))) { invBox.replaceChildren(heading('S-Invariante prüfen'), errP(`Bitte genau ${N.P.length} Zahlen eingeben (eine pro Stelle ${N.P.join(', ')}).`)); return; }
      const res = sInvariant(N, y);
      const cols = N.T.map((t, j) => `${tq(t)}: ${N.P.map((_, i) => `${y[i]}\\cdot(${res.C[i][j]})`).join(' + ')} = ${res.yC[j]}`);
      const yM = N.P.reduce((s, _p, i) => s + y[i] * M[i], 0);
      invBox.replaceChildren(heading('S-Invariante prüfen'),
        h('div', { class: 'out' },
          h('div', { html: tex(`y^{T} C = (${res.yC.join(', ')})`) + (res.ok ? ' <span class="ok">= 0: y ist eine S-Invariante.</span>' : ' <span class="bad">≠ 0: keine S-Invariante.</span>') }),
          h('details', null, h('summary', { style: { cursor: 'pointer' } }, 'Spalte für Spalte nachrechnen'), stepsEl(cols.map((c) => tex(c)))),
          res.ok ? h('p', { style: { margin: '6px 0 0' }, html: `Also gilt für jede erreichbare Markierung ${tex(`y^{T} M = y^{T} M_0 = ${res.yM0}`)}, d. h. ${tex(N.P.map((p, i) => (y[i] ? `${y[i] === 1 ? '' : y[i] + '\\,'}M(${tp(p)})` : null)).filter(Boolean).join(' + ') + ' = ' + res.yM0)}. Aktuell: ${tex(`y^{T} M = ${yM}`)} ${yM === res.yM0 ? '✓' : '✗'}.` } ) : null));
    }
    root.append(h('div', { class: 'row' }, fieldEl('Vorlage', tpl)), fieldEl('Netz (Textformat)', ta), helpBox('Eingabeformat', PN_HELP), info,
      graph, ctrl, fireBox, matBox, reachBox, h('div', { class: 'row' }, fieldEl('Vektor y (eine Zahl je Stelle)', yIn)), invBox,
      h('div', { class: 'row' }, askBtn(api, () => `Petri-Netz:\n${ta.value}\nAktuelle Markierung M = (${M ? M.join(', ') : ''}), Schaltfolge ${N ? hist.map((t) => N.T[t]).join(' ') : ''}\nErreichbar: ${R ? R.nodes.length + (R.truncated ? '+ (abgebrochen)' : '') : ''} Markierungen; ${props ? `k=${props.k}, tote Markierungen ${props.dead.length}, lebendig ${props.live}` : ''}${R && R.omega ? ', unbeschränkt (ω)' : ''}\nInvariante y = (${yIn.value})`, 'Erklär mir dieses Netz: Schaltregel, Erreichbarkeitsgraph und die Eigenschaften (beschränkt, verklemmungsfrei, lebendig) – und was die Invariante beweist.')));
    build();
  }
  // =====================================================================
  //  Registrieren
  // =====================================================================
  BB.tool('gds-aut-sim', { title: 'DEA/NEA-Simulator', blurb: 'Automat als Übergangstabelle eingeben, Wort schrittweise abarbeiten, δ* als Spur.', sections: ['gds-7'], mount: mountSim });
  BB.tool('gds-aut-potenzmenge', { title: 'Potenzmengenkonstruktion', blurb: 'NEA → DEA Schritt für Schritt, nur erreichbare Teilmengen, mit Warteschlange.', sections: ['gds-7'], mount: mountSubset });
  BB.tool('gds-aut-minimierung', { title: 'DEA-Minimierung', blurb: 'Tabellenverfahren mit sichtbaren Markierungsrunden, Äquivalenzklassen und Minimalautomat.', sections: ['gds-7'], mount: mountMin });
  BB.tool('gds-aut-regex', { title: 'Reguläre Ausdrücke', blurb: 'Ausdruck → Thompson-NEA → DEA → Minimal-DEA; Wörter testen, auflisten, Äquivalenz prüfen.', sections: ['gds-8'], mount: mountRegex });
  BB.tool('gds-aut-pumping', { title: 'Pumping-Lemma-Spiel', blurb: 'Du gegen den Gegner: n, w, Zerlegung xyz, k – mit Prüfung aller Zerlegungen.', sections: ['gds-8'], mount: mountPump });
  BB.tool('gds-aut-grammatik', { title: 'Grammatik-Ableiter', blurb: 'Chomsky-Typ bestimmen, Linksableitung suchen, alle Wörter bis Länge n erzeugen.', sections: ['gds-8'], mount: mountGrammar });
  BB.tool('gds-aut-praedikatenlogik', { title: 'Prädikatenlogik-Auswerter', blurb: 'Formel mit ∀/∃ in endlicher Struktur auswerten, Zeugen und Gegenbeispiele, Negation nach innen.', sections: ['gds-6'], mount: mountFO });
  BB.tool('gds-aut-petri', { title: 'Petri-Netz-Simulator', blurb: 'Schalten per Klick, Inzidenzmatrix, Zustandsgleichung, Erreichbarkeitsgraph, Invarianten.', sections: ['gds-9'], mount: mountPetri });
})();
