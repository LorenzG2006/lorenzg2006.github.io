/* Beweis und Bit – ADM-Werkzeuge (Algebra und Diskrete Mathematik, Kapitel 1, 4–8).
   Teil 1: reine Rechenlogik (exakt mit BigInt und Brüchen, in Node testbar über module.exports).
   Teil 2: Werkzeuge (nur im Browser, wenn BB existiert). Notation wie im ADM-Stofftext. */
(function () {
  'use strict';

  // =====================================================================
  // Teil 1 · Rechenlogik
  // =====================================================================
  const LOGIC = {};
  const fail = (msg) => { throw new Error(msg); };

  // ---------- BigInt-Grundlagen ----------
  const babs = (a) => (a < 0n ? -a : a);
  const bmod = (a, m) => { const r = a % m; return r < 0n ? r + m : r; };
  /** a div b mit Rest 0 ≤ r < b (b ≥ 1), wie im Stoff (Division mit Rest). */
  const bdiv = (a, b) => (a - bmod(a, b)) / b;
  function bgcd(a, b) { a = babs(a); b = babs(b); while (b) [a, b] = [b, a % b]; return a; }
  const blcm = (a, b) => (a && b ? babs((a / bgcd(a, b)) * b) : 0n);
  const bsign = (a) => (a < 0n ? -1n : 1n);
  function bpow(a, e) { let r = 1n; for (let i = 0n; i < e; i++) r *= a; return r; }
  function parseBig(s, name) {
    const raw = String(s == null ? '' : s).trim();
    const t = raw.replace(/[−–]/g, '-').replace(/\s+/g, '');
    if (!/^[+-]?\d+$/.test(t)) fail(`${name}: „${raw}“ ist keine ganze Zahl.`);
    if (t.replace(/^[+-]/, '').length > 60) fail(`${name} ist zu groß (höchstens 60 Stellen).`);
    return BigInt(t);
  }

  // ---------- Brüche (exakt) ----------
  function Q(n, d) {
    n = BigInt(n); d = d == null ? 1n : BigInt(d);
    if (d === 0n) fail('Division durch 0.');
    if (d < 0n) { n = -n; d = -d; }
    const g = bgcd(n, d) || 1n;
    return { n: n / g, d: d / g };
  }
  const qadd = (a, b) => Q(a.n * b.d + b.n * a.d, a.d * b.d);
  const qsub = (a, b) => Q(a.n * b.d - b.n * a.d, a.d * b.d);
  const qmul = (a, b) => Q(a.n * b.n, a.d * b.d);
  const qdiv = (a, b) => { if (b.n === 0n) fail('Division durch 0.'); return Q(a.n * b.d, a.d * b.n); };
  const qneg = (a) => ({ n: -a.n, d: a.d });
  const qzero = (a) => a.n === 0n;
  const qeq = (a, b) => a.n === b.n && a.d === b.d;
  const qcmp = (a, b) => { const x = a.n * b.d - b.n * a.d; return x < 0n ? -1 : x > 0n ? 1 : 0; };
  const qint = (a) => a.d === 1n;
  const qnum = (a) => Number(a.n) / Number(a.d);
  const qstr = (a) => (a.d === 1n ? String(a.n) : `${a.n}/${a.d}`).replace(/^-/, '−');
  const qtex = (a) => (a.d === 1n ? String(a.n) : `${a.n < 0n ? '-' : ''}\\frac{${babs(a.n)}}{${a.d}}`);
  function qparse(s, name) {
    const raw = String(s == null ? '' : s).trim();
    const t = raw.replace(/[−–]/g, '-').replace(/\s+/g, '');
    let m = t.match(/^([+-]?\d+)(?:\/([+-]?\d+))?$/);
    if (m) {
      if (m[2] != null && BigInt(m[2]) === 0n) fail(`${name}: Nenner 0 in „${raw}“.`);
      return Q(BigInt(m[1]), m[2] != null ? BigInt(m[2]) : 1n);
    }
    m = t.match(/^([+-]?)(\d*)\.(\d+)$/);
    if (m) return Q(BigInt(m[1] + (m[2] || '0') + m[3]), 10n ** BigInt(m[3].length));
    fail(`${name}: „${raw}“ ist keine Zahl (erlaubt: 3, −2, 5/4, 0.5).`);
  }

  // ---------- Körper als Schnittstelle (für Gauß, Polynomdivision, Rekursionen) ----------
  const QF = {
    name: 'Q', zero: Q(0), one: Q(1), add: qadd, sub: qsub, mul: qmul, div: qdiv, neg: qneg,
    isZero: qzero, eq: qeq, tex: qtex, str: qstr, fromInt: (k) => Q(BigInt(k)), num: qnum,
  };
  function ZpField(p) {
    p = BigInt(p);
    const F = {
      name: 'Z' + p, p, zero: 0n, one: 1n % p,
      add: (a, b) => (a + b) % p, sub: (a, b) => bmod(a - b, p), mul: (a, b) => (a * b) % p, neg: (a) => bmod(-a, p),
      isZero: (a) => a === 0n, eq: (a, b) => a === b, tex: (a) => String(a), str: (a) => String(a),
      fromInt: (k) => bmod(BigInt(k), p), num: (a) => Number(a),
      inv(a) { const r = modInverse(a, p); if (!r.ok) fail(`${a} ist modulo ${p} nicht invertierbar.`); return r.inv; },
      div(a, b) { if (b === 0n) fail('Division durch 0.'); return (a * F.inv(b)) % p; },
    };
    return F;
  }
  /** Q(√D) mit quadratfreiem D ≠ 0, 1. Element {a, b} bedeutet a + b√D (a, b Brüche). */
  function QuadField(D) {
    D = BigInt(D);
    const mk = (a, b) => ({ a, b });
    const rootTex = D === -1n ? 'i' : D < 0n ? `\\sqrt{${-D}}\\,i` : `\\sqrt{${D}}`;
    const F = {
      name: 'Q(√' + D + ')', D, zero: mk(Q(0), Q(0)), one: mk(Q(1), Q(0)),
      add: (x, y) => mk(qadd(x.a, y.a), qadd(x.b, y.b)), sub: (x, y) => mk(qsub(x.a, y.a), qsub(x.b, y.b)),
      mul: (x, y) => mk(qadd(qmul(x.a, y.a), qmul(qmul(x.b, y.b), Q(D))), qadd(qmul(x.a, y.b), qmul(x.b, y.a))),
      neg: (x) => mk(qneg(x.a), qneg(x.b)), conj: (x) => mk(x.a, qneg(x.b)),
      isZero: (x) => qzero(x.a) && qzero(x.b), eq: (x, y) => qeq(x.a, y.a) && qeq(x.b, y.b),
      fromInt: (k) => mk(Q(BigInt(k)), Q(0)), fromQ: (q) => mk(q, Q(0)), root: mk(Q(0), Q(1)),
      div(x, y) {
        const N = qsub(qmul(y.a, y.a), qmul(qmul(y.b, y.b), Q(D)));
        if (qzero(N)) fail('Division durch 0.');
        const z = F.mul(x, F.conj(y));
        return mk(qdiv(z.a, N), qdiv(z.b, N));
      },
      tex(x) {
        if (qzero(x.b)) return qtex(x.a);
        const bAbs = { n: babs(x.b.n), d: x.b.d };
        let t = qeq(bAbs, Q(1)) ? rootTex : bAbs.d === 1n ? `${bAbs.n}${rootTex}` : `\\frac{${bAbs.n}}{${bAbs.d}}${rootTex}`;
        if (qzero(x.a)) return (x.b.n < 0n ? '-' : '') + t;
        return `${qtex(x.a)} ${x.b.n < 0n ? '-' : '+'} ${t}`;
      },
      str(x) { return F.tex(x); },
      num(x) { // reell oder {re, im}
        const s = Math.sqrt(Math.abs(Number(D)));
        return D > 0n ? qnum(x.a) + qnum(x.b) * s : { re: qnum(x.a), im: qnum(x.b) * s };
      },
      isRational: (x) => qzero(x.b),
    };
    return F;
  }
  /** N = s² · core mit quadratfreiem core (Vorzeichen bleibt in core). */
  function squarefree(N) {
    N = BigInt(N);
    if (N === 0n) return { s: 0n, core: 0n };
    let n = Number(babs(N));
    if (!Number.isSafeInteger(n) || n > 1e14) fail('Die Zahlen sind für die exakte Wurzel zu groß.');
    let s = 1, core = 1;
    for (let p = 2; p * p <= n; p++) {
      let e = 0;
      while (n % p === 0) { n /= p; e++; }
      s *= p ** Math.floor(e / 2); if (e % 2) core *= p;
    }
    core *= n;
    return { s: BigInt(s), core: BigInt(core) * (N < 0n ? -1n : 1n) };
  }

  /** Löst das quadratische LGS A x = b über F (eindeutige Lösung) oder liefert null. */
  function solveLinear(F, A, b) {
    const n = A.length, M = A.map((r, i) => [...r, b[i]]);
    for (let c = 0; c < n; c++) {
      let p = c; while (p < n && F.isZero(M[p][c])) p++;
      if (p === n) return null;
      [M[c], M[p]] = [M[p], M[c]];
      for (let r = 0; r < n; r++) if (r !== c && !F.isZero(M[r][c])) {
        const f = F.div(M[r][c], M[c][c]);
        for (let k = c; k <= n; k++) M[r][k] = F.sub(M[r][k], F.mul(f, M[c][k]));
      }
    }
    return M.map((r, i) => F.div(r[n], r[i]));
  }

  // ---------- Polynome über Q (Koeffizienten aufsteigend) ----------
  const ptrim = (F, p) => { const r = p.slice(); while (r.length > 1 && F.isZero(r[r.length - 1])) r.pop(); return r; };
  const pdeg = (F, p) => { const r = ptrim(F, p); return r.length === 1 && F.isZero(r[0]) ? -Infinity : r.length - 1; };
  function peval(F, p, x) { let r = F.zero; for (let i = p.length - 1; i >= 0; i--) r = F.add(F.mul(r, x), p[i]); return r; }
  /** Teilt p durch (x − r) (Horner), liefert Quotient. */
  function pdivLinear(F, p, r) {
    const n = p.length - 1, q = new Array(n);
    let acc = F.zero;
    for (let i = n; i >= 1; i--) { acc = F.add(F.mul(acc, r), p[i]); q[i - 1] = acc; }
    return q;
  }
  function smallDivisors(n) {
    n = Number(babs(n));
    if (!Number.isSafeInteger(n) || n > 1e12) fail('Koeffizienten zu groß für die Nullstellensuche.');
    const out = [];
    for (let d = 1; d * d <= n; d++) if (n % d === 0) { out.push(d); if (d * d !== n) out.push(n / d); }
    return out.sort((a, b) => a - b);
  }
  /** Rationale Nullstellen (mit Vielfachheit) eines Polynoms über Q; rest = verbleibender normierter Faktor. */
  function rationalRoots(coeffs) {
    let p = ptrim(QF, coeffs);
    const roots = [];
    const push = (r) => { const f = roots.find((x) => qeq(x.r, r)); if (f) f.mult++; else roots.push({ r, mult: 1 }); };
    while (p.length > 1 && qzero(p[0])) { push(Q(0)); p = p.slice(1); }
    if (p.length > 1) {
      let L = 1n; for (const c of p) L = blcm(L, c.d) || L;
      const ints = p.map((c) => (c.n * L) / c.d);
      const a0 = ints[0], an = ints[ints.length - 1];
      const cands = [];
      for (const u of smallDivisors(a0)) for (const v of smallDivisors(an)) { cands.push(Q(BigInt(u), BigInt(v))); cands.push(Q(-BigInt(u), BigInt(v))); }
      const seen = new Set();
      for (const c of cands.sort(qcmp)) {
        const key = c.n + '/' + c.d; if (seen.has(key)) continue; seen.add(key);
        while (p.length > 1 && qzero(peval(QF, p, c))) { push(c); p = pdivLinear(QF, p, c); }
      }
    }
    const lead = p[p.length - 1];
    const rest = p.map((c) => qdiv(c, lead));
    roots.sort((x, y) => qcmp(x.r, y.r));
    return { roots, rest };
  }
  /** Normiertes quadratisches Polynom x² + p x + q (aufsteigend [q, p, 1]) → Nullstellen in Q(√core). */
  function quadRoots(rest) {
    const q = rest[0], p = rest[1];
    const Dq = qsub(qmul(p, p), qmul(Q(4), q)); // Diskriminante p² − 4q
    const sf = squarefree(Dq.n * Dq.d); // √(n/d) = √(n·d)/d
    const F = QuadField(sf.core);
    const c = Q(sf.s, Dq.d * 2n); // √D/2 = c·√core
    const re = qdiv(qneg(p), Q(2));
    return { disc: Dq, core: sf.core, F, l1: { a: re, b: c }, l2: { a: re, b: qneg(c) }, complex: Dq.n < 0n };
  }
  Object.assign(LOGIC, { babs, bmod, bdiv, bgcd, blcm, bpow, parseBig, Q, qadd, qsub, qmul, qdiv, qneg, qzero, qeq, qcmp, qint, qnum, qstr, qtex, qparse,
    QF, ZpField, QuadField, squarefree, solveLinear, ptrim, pdeg, peval, pdivLinear, rationalRoots, quadRoots });

  // ---------- Kapitel 1 · Euklid, Inverse, Kongruenzen ----------
  /** Erweiterter Euklid wie im Stoff: Zeilen k, r_k, q_k, s_k, t_k mit r_k = s_k a + t_k b (a, b ≥ 0). */
  function extEuclid(a, b) {
    a = BigInt(a); b = BigInt(b);
    if (a < 0n || b < 0n) fail('extEuclid erwartet a, b ≥ 0.');
    if (a === 0n && b === 0n) fail('ggT(0, 0) ist nicht definiert.');
    const rows = [{ k: 0, r: a, q: null, s: 1n, t: 0n }, { k: 1, r: b, q: null, s: 0n, t: 1n }];
    while (rows[rows.length - 1].r !== 0n) {
      const cur = rows[rows.length - 1], prev = rows[rows.length - 2];
      const q = prev.r / cur.r;
      cur.q = q;
      rows.push({ k: cur.k + 1, r: prev.r - q * cur.r, q: null, s: prev.s - q * cur.s, t: prev.t - q * cur.t });
    }
    const last = rows[rows.length - 2];
    return { a, b, rows, g: last.r, x: last.s, y: last.t, gi: rows.length - 2 };
  }
  /** Bézout für beliebige ganze a, b: ggT = x a + y b. */
  function bezout(a, b) {
    a = BigInt(a); b = BigInt(b);
    const E = extEuclid(babs(a), babs(b));
    return { E, g: E.g, x: E.x * bsign(a), y: E.y * bsign(b), lcm: blcm(a, b) };
  }
  /** Inverses von a modulo m (m ≥ 1), Tabelle wie Beispiel 2: r_0 = m, r_1 = a mod m. */
  function modInverse(a, m) {
    a = BigInt(a); m = BigInt(m);
    if (m < 1n) fail('Der Modul muss mindestens 1 sein.');
    const ar = bmod(a, m);
    const E = extEuclid(m, ar);
    if (E.g !== 1n) return { ok: false, a, m, ar, g: E.g, E };
    return { ok: true, a, m, ar, g: 1n, E, t: E.y, inv: bmod(E.y, m) };
  }
  /** a x ≡ b (mod m) nach dem Satz über lineare Kongruenzen. */
  function linCong(a, b, m) {
    a = BigInt(a); b = BigInt(b); m = BigInt(m);
    if (m < 1n) fail('Der Modul muss mindestens 1 sein.');
    const d = bgcd(a, m);
    if (bmod(b, d) !== 0n) return { solvable: false, a, b, m, d };
    const a1 = a / d, b1 = b / d, m1 = m / d;
    const I = modInverse(a1, m1);
    const x0 = bmod(I.inv * b1, m1);
    const count = d;
    const sols = [];
    for (let k = 0n; k < d && k < 200n; k++) sols.push(x0 + k * m1);
    return { solvable: true, a, b, m, d, a1, b1, m1, I, x0, sols, count };
  }
  Object.assign(LOGIC, { extEuclid, bezout, modInverse, linCong });

  // ---------- Chinesischer Restsatz ----------
  function parseSystem(text) {
    const lines = String(text == null ? '' : text).split(/[\n;]+/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) fail('Gib mindestens eine Kongruenz ein, z. B. „x ≡ 1 mod 4“.');
    if (lines.length > 6) fail('Höchstens 6 Kongruenzen.');
    return lines.map((l, i) => {
      const t = l.replace(/[−–]/g, '-').replace(/\\pmod|pmod|mod|≡|==|=|x|\(|\)|\{|\}/gi, ' ').replace(/,/g, ' ').trim().split(/\s+/).filter(Boolean);
      if (t.length !== 2) fail(`Zeile ${i + 1} („${l}“): Erwartet „x ≡ a mod m“.`);
      const a = parseBig(t[0], `Zeile ${i + 1}, Rest`), m = parseBig(t[1], `Zeile ${i + 1}, Modul`);
      if (m < 1n) fail(`Zeile ${i + 1}: Der Modul muss mindestens 1 sein.`);
      if (m > 10n ** 12n) fail(`Zeile ${i + 1}: Modul höchstens 10^12.`);
      return { a, m };
    });
  }
  function crt(sys0) {
    const sys = sys0.map(({ a, m }) => ({ a0: BigInt(a), a: bmod(BigInt(a), BigInt(m)), m: BigInt(m) }));
    const pairs = [];
    let coprime = true, solvable = true;
    for (let i = 0; i < sys.length; i++) for (let j = i + 1; j < sys.length; j++) {
      const d = bgcd(sys[i].m, sys[j].m), ok = bmod(sys[i].a - sys[j].a, d) === 0n;
      pairs.push({ i, j, d, ok, diff: sys[i].a - sys[j].a });
      if (d !== 1n) coprime = false;
      if (!ok) solvable = false;
    }
    let table = null;
    if (coprime) {
      const M = sys.reduce((p, s) => p * s.m, 1n);
      const rows = sys.map((s) => {
        const Mi = M / s.m, Mm = bmod(Mi, s.m), I = modInverse(Mm, s.m), y = I.inv;
        return { m: s.m, a: s.a, Mi, Mm, y, I, term: s.a * Mi * y };
      });
      const sum = rows.reduce((p, r) => p + r.term, 0n);
      table = { M, rows, sum, x: bmod(sum, M) };
    }
    // schrittweise einsetzen (funktioniert auch bei nicht teilerfremden Moduln)
    const stepsw = [];
    let A = sys[0].a, Mc = sys[0].m, okAll = true;
    for (let i = 1; i < sys.length; i++) {
      const { a, m } = sys[i];
      const rhs = bmod(a - A, m);
      const L = linCong(Mc, rhs, m);
      const st = { i, A, M: Mc, a, m, rhs, L };
      if (!L.solvable) { st.fail = true; stepsw.push(st); okAll = false; break; }
      const lc = blcm(Mc, m);
      st.t0 = L.x0; st.tm = L.m1; st.newM = lc; st.newA = bmod(A + Mc * L.x0, lc);
      stepsw.push(st);
      A = st.newA; Mc = lc;
    }
    const res = { sys, pairs, coprime, solvable: solvable && okAll, table, stepsw };
    if (res.solvable) { res.x = A; res.M = Mc; res.probe = sys.map((s) => ({ ...s, r: bmod(A, s.m) })); }
    return res;
  }
  Object.assign(LOGIC, { parseSystem, crt });

  // ---------- φ, Potenzen, RSA ----------
  function factorize(n) {
    n = BigInt(n);
    if (n < 1n) fail('Nur für n ≥ 1.');
    if (n > 10n ** 12n) fail('Höchstens 10^12 (Probedivision).');
    let x = Number(n);
    const f = [];
    for (let p = 2; p * p <= x; p += p === 2 ? 1 : 2) {
      if (x % p === 0) { let e = 0; while (x % p === 0) { x /= p; e++; } f.push({ p: BigInt(p), e }); }
    }
    if (x > 1) f.push({ p: BigInt(x), e: 1 });
    return f;
  }
  const isPrime = (n) => { n = BigInt(n); if (n < 2n) return false; const f = factorize(n); return f.length === 1 && f[0].e === 1; };
  function phi(n) {
    const f = factorize(n);
    let r = 1n;
    for (const { p, e } of f) r *= bpow(p, BigInt(e - 1)) * (p - 1n);
    return { n: BigInt(n), f, phi: r };
  }
  /** Square and Multiply (Binärdarstellung von rechts): Zeilen i, Bit e_i, a^(2^i) mod m, Zwischenergebnis. */
  function powMod(a, e, m) {
    a = BigInt(a); e = BigInt(e); m = BigInt(m);
    if (m < 1n) fail('Der Modul muss mindestens 1 sein.');
    if (e < 0n) fail('Der Exponent muss ≥ 0 sein.');
    const bits = e.toString(2);
    let base = bmod(a, m), acc = 1n % m;
    const rows = [];
    for (let i = 0; i < bits.length; i++) {
      const bit = bits[bits.length - 1 - i] === '1';
      const before = acc;
      if (bit) acc = (acc * base) % m;
      rows.push({ i, bit, pow: base, before, acc });
      base = (base * base) % m;
    }
    const mults = rows.length - 1 + rows.filter((r) => r.bit).length;
    return { a, e, m, bits, rows, result: e === 0n ? 1n % m : acc, mults };
  }
  function rsaKeys(p, q, e) {
    p = BigInt(p); q = BigInt(q); e = BigInt(e);
    const errs = [];
    if (p > 10n ** 6n || q > 10n ** 6n) fail('Für den Spielplatz höchstens 10^6 für p und q.');
    if (!isPrime(p)) errs.push(`p = ${p} ist keine Primzahl.`);
    if (!isPrime(q)) errs.push(`q = ${q} ist keine Primzahl.`);
    if (p === q) errs.push('p und q müssen verschieden sein.');
    const n = p * q, ph = (p - 1n) * (q - 1n);
    const g = ph > 0n ? bgcd(e, ph) : 0n;
    if (!errs.length) {
      if (e <= 1n || e >= ph) errs.push(`e muss zwischen 1 und φ(n) = ${ph} liegen.`);
      else if (g !== 1n) errs.push(`ggT(e, φ(n)) = ggT(${e}, ${ph}) = ${g} ≠ 1, also hat e kein Inverses modulo φ(n).`);
    }
    if (errs.length) return { ok: false, errs, p, q, e, n, phi: ph, g };
    const I = modInverse(e, ph);
    const d = I.inv;
    return { ok: true, p, q, e, n, phi: ph, g, I, d, check: (e * d) % ph, k: (e * d - 1n) / ph };
  }
  function suggestE(ph) { ph = BigInt(ph); for (let e = 3n; e < ph; e += 2n) if (bgcd(e, ph) === 1n) return e; return null; }
  Object.assign(LOGIC, { factorize, isPrime, phi, powMod, rsaKeys, suggestE });

  // ---------- Kapitel 4 · Kombinatorik ----------
  function fact(n) { n = BigInt(n); let r = 1n; for (let i = 2n; i <= n; i++) r *= i; return r; }
  function falling(n, k) { n = BigInt(n); k = BigInt(k); let r = 1n; for (let i = 0n; i < k; i++) r *= n - i; return r; }
  function binom(n, k) {
    n = BigInt(n); k = BigInt(k);
    if (k < 0n || n < 0n || k > n) return 0n;
    if (k > n - k) k = n - k;
    let r = 1n; for (let i = 1n; i <= k; i++) r = (r * (n - k + i)) / i;
    return r;
  }
  const multichoose = (n, k) => (BigInt(n) === 0n ? (BigInt(k) === 0n ? 1n : 0n) : binom(BigInt(n) + BigInt(k) - 1n, k));
  const SEL = {
    'var-rep': { name: 'Variation mit Wiederholung', order: true, rep: true },
    var: { name: 'Variation ohne Wiederholung', order: true, rep: false },
    comb: { name: 'Kombination ohne Wiederholung', order: false, rep: false },
    'comb-rep': { name: 'Kombination mit Wiederholung', order: false, rep: true },
  };
  function countSel(kind, n, k) {
    n = BigInt(n); k = BigInt(k);
    if (kind === 'var-rep') return n ** k;
    if (kind === 'var') return k > n ? 0n : falling(n, k);
    if (kind === 'comb') return binom(n, k);
    if (kind === 'comb-rep') return multichoose(n, k);
    fail('Unbekannte Auswahl.');
  }
  /** Zählt die Auswahlen durch Aufzählen (Indizes 0..n−1); höchstens limit Stück werden gespeichert. */
  function enumerateSel(kind, n, k, limit = 30) {
    const list = []; let total = 0;
    const cur = [];
    const used = new Array(n).fill(false);
    (function go(start) {
      if (cur.length === k) { total++; if (list.length < limit) list.push(cur.slice()); return; }
      for (let i = SEL[kind].order ? 0 : start; i < n; i++) {
        if (!SEL[kind].rep && used[i]) continue;
        cur.push(i); used[i] = true;
        go(SEL[kind].rep ? i : i + 1);
        cur.pop(); used[i] = false;
        if (total > 200000) return;
      }
    })(0);
    return { list, total, complete: list.length === total };
  }
  function pascal(N) {
    const rows = [[1n]];
    for (let n = 1; n <= N; n++) { const prev = rows[n - 1], r = [1n]; for (let k = 1; k < n; k++) r.push(prev[k - 1] + prev[k]); r.push(1n); rows.push(r); }
    return rows;
  }
  function stirling2(N) {
    const S = [[1n]];
    for (let n = 1; n <= N; n++) { S.push([0n]); for (let k = 1; k <= n; k++) S[n][k] = (S[n - 1][k - 1] || 0n) + BigInt(k) * (S[n - 1][k] || 0n); }
    return S;
  }
  /** Inklusion-Exklusion: size(mask) liefert |⋂_{i ∈ mask} A_i|. */
  function inclExcl(r, size) {
    const groups = [];
    let total = 0n;
    for (let j = 1; j <= r; j++) {
      const items = [];
      for (let mask = 1; mask < 1 << r; mask++) {
        let c = 0; for (let t = mask; t; t >>= 1) c += t & 1;
        if (c === j) items.push({ mask, val: BigInt(size(mask)) });
      }
      const sum = items.reduce((p, x) => p + x.val, 0n);
      const sign = j % 2 ? 1n : -1n;
      total += sign * sum;
      groups.push({ j, sign, items, sum });
    }
    return { groups, total };
  }
  /** Partitionen von {1..n} in genau k nichtleere Blöcke (Restricted-Growth-Strings), höchstens limit Stück. */
  function setPartitions(n, k, limit = 30) {
    const out = []; let total = 0;
    const a = new Array(n).fill(0);
    (function go(i, mx) {
      if (i === n) { if (mx + 1 === k) { total++; if (out.length < limit) out.push(a.slice()); } return; }
      if (mx + 1 + (n - i) < k) return;
      for (let b = 0; b <= Math.min(mx + 1, k - 1); b++) { a[i] = b; go(i + 1, Math.max(mx, b)); }
    })(0, -1);
    return { list: out.map((rg) => Array.from({ length: k }, (_, b) => rg.map((x, i) => (x === b ? i + 1 : 0)).filter(Boolean))), total };
  }
  Object.assign(LOGIC, { fact, falling, binom, multichoose, SEL, countSel, enumerateSel, pascal, stirling2, inclExcl, setPartitions });

  // ---------- Kapitel 5 · Lineare Differenzengleichungen ----------
  function qpowi(q, n) { let r = Q(1); for (let i = 0; i < n; i++) r = qmul(r, q); return r; }
  function fpowi(F, x, n) { let r = F.one; for (let i = 0; i < n; i++) r = F.mul(r, x); return r; }
  const recS = (s, n) => (s ? qmul(peval(QF, s.P, Q(n)), qpowi(s.q, n)) : Q(0));
  /** x_{n+k} = c_1 x_{n+k-1} + … + c_k x_n + s_n, s_n = P(n)·q^n. */
  function recIterate(c, init, s, N) {
    const k = c.length, x = init.slice();
    for (let n = 0; x.length < N; n++) {
      let v = recS(s, n);
      for (let i = 1; i <= k; i++) v = qadd(v, qmul(c[i - 1], x[n + k - i]));
      x.push(v);
    }
    return x.slice(0, N);
  }
  /** Numerische Nullstellen (Durand-Kerner) eines Polynoms mit Zahl-Koeffizienten (aufsteigend). */
  function numericRoots(coef) {
    const n = coef.length - 1, lead = coef[n], a = coef.map((x) => x / lead);
    const mul = (x, y) => ({ re: x.re * y.re - x.im * y.im, im: x.re * y.im + x.im * y.re });
    const sub = (x, y) => ({ re: x.re - y.re, im: x.im - y.im });
    const div = (x, y) => { const d = y.re * y.re + y.im * y.im; return { re: (x.re * y.re + x.im * y.im) / d, im: (x.im * y.re - x.re * y.im) / d }; };
    const ev = (z) => { let r = { re: 1, im: 0 }; for (let i = n - 1; i >= 0; i--) r = { re: r.re * z.re - r.im * z.im + a[i], im: r.re * z.im + r.im * z.re }; return r; };
    let z = Array.from({ length: n }, (_, i) => { let p = { re: 1, im: 0 }; for (let j = 0; j < i; j++) p = mul(p, { re: 0.4, im: 0.9 }); return p; });
    for (let it = 0; it < 500; it++) {
      z = z.map((zi, i) => { let d = { re: 1, im: 0 }; z.forEach((zj, j) => { if (j !== i) d = mul(d, sub(zi, zj)); }); return sub(zi, div(ev(zi), d)); });
    }
    return z.map((w) => ({ re: Math.abs(w.re) < 1e-12 ? 0 : w.re, im: Math.abs(w.im) < 1e-9 ? 0 : w.im })).sort((x, y) => x.re - y.re || x.im - y.im);
  }
  function solveRec(c, init, s) {
    const k = c.length;
    if (k < 1 || k > 3) fail('Ordnung 1 bis 3: gib 1 bis 3 Koeffizienten an.');
    if (init.length !== k) fail(`Für Ordnung ${k} braucht es genau ${k} Anfangswert${k > 1 ? 'e' : ''} x_0${k > 1 ? ', …, x_' + (k - 1) : ''}.`);
    if (qzero(c[k - 1])) fail('Der letzte Koeffizient darf nicht 0 sein (sonst ist die Ordnung kleiner; im Stoff a_0 ≠ 0).');
    if (s && qzero(s.q)) fail('Die Basis q des Störglieds darf nicht 0 sein.');
    const a = new Array(k + 1); a[k] = Q(1);
    for (let i = 1; i <= k; i++) a[k - i] = qneg(c[i - 1]);
    const RR = rationalRoots(a);
    const restDeg = RR.rest.length - 1;
    let quad = null, numeric = null, F = QF;
    if (restDeg === 2) { quad = quadRoots(RR.rest); F = quad.F; }
    else if (restDeg >= 3) numeric = numericRoots(a.map(qnum));
    const emb = (q) => (F === QF ? q : F.fromQ(q));
    const groups = RR.roots.map((r) => ({ lam: emb(r.r), lamQ: r.r, mult: r.mult, rational: true }));
    if (quad) groups.push({ lam: quad.l1, mult: 1, rational: false }, { lam: quad.l2, mult: 1, rational: false });
    let part = null;
    if (s && s.P.some((x) => !qzero(x))) {
      const P = ptrim(QF, s.P), d = P.length - 1;
      const rq = RR.roots.find((r) => qeq(r.r, s.q)), m = rq ? rq.mult : 0;
      const M = [];
      for (let t = 0; t <= d; t++) {
        const row = [];
        for (let i = 0; i <= d; i++) {
          let v = Q(0);
          for (let j = 0; j <= k; j++) v = qadd(v, qmul(qmul(a[j], qpowi(s.q, j)), Q(binom(m + i, t) * BigInt(j) ** BigInt(Math.max(0, m + i - t)) * (t > m + i ? 0n : 1n))));
          row.push(v);
        }
        M.push(row);
      }
      const A = solveLinear(QF, M, P);
      if (!A) fail('Interner Fehler beim Koeffizientenvergleich.');
      part = { P, d, q: s.q, m, M, A };
    }
    const xp = (n) => (part ? qmul(qmul(qpowi(Q(n), part.m), peval(QF, part.A, Q(n))), qpowi(part.q, n)) : Q(0));
    let consts = null, closed = null, Mc = null, rc = null;
    const bval = (b, n) => F.mul(F.fromInt(n ** b.j), fpowi(F, b.lam, n));
    if (!numeric) {
      const basis = [];
      groups.forEach((g, gi) => { for (let j = 0; j < g.mult; j++) basis.push({ gi, j, lam: g.lam }); });
      Mc = []; rc = [];
      for (let n = 0; n < k; n++) { Mc.push(basis.map((b) => bval(b, n))); rc.push(emb(qsub(init[n], xp(n)))); }
      const C = solveLinear(F, Mc, rc);
      if (!C) fail('Interner Fehler: Anfangswert-System nicht eindeutig lösbar.');
      consts = basis.map((b, i) => ({ ...b, C: C[i] }));
      closed = (n) => { let v = emb(xp(n)); for (const b of consts) v = F.add(v, F.mul(b.C, bval(b, n))); return v; };
    }
    return { k, c, init, s, a, RR, quad, numeric, F, emb, groups, part, xp, consts, closed, Mc, rc, iterate: (N) => recIterate(c, init, s, N) };
  }
  Object.assign(LOGIC, { qpowi, fpowi, recIterate, numericRoots, solveRec });

  // ---------- Kapitel 6 · Graphen ----------
  /** Kantenliste: je Zeile „A B 4“, „A-B 4“, „A -> B“ oder ein einzelner Knoten. */
  function parseGraph(text, directed) {
    const V = [], idx = new Map(), E = [];
    const node = (n) => { if (!idx.has(n)) { idx.set(n, V.length); V.push(n); } return idx.get(n); };
    let weighted = false;
    const lines = String(text == null ? '' : text).split(/[\n;]+/).map((l) => l.replace(/#.*$/, '').trim()).filter(Boolean);
    lines.forEach((l, li) => {
      const t = l.replace(/[−–]/g, '-');
      let m = t.match(/^([A-Za-z0-9_äöüÄÖÜ'*]+)\s*(?:->|→|--|-|\s)\s*([A-Za-z0-9_äöüÄÖÜ'*]+)(?:\s+([+-]?\d+(?:\.\d+)?))?$/);
      if (m) { const w = m[3] != null ? Number(m[3]) : 1; if (m[3] != null) weighted = true; E.push({ u: node(m[1]), v: node(m[2]), w, i: E.length }); return; }
      m = t.match(/^([A-Za-z0-9_äöüÄÖÜ'*]+)$/);
      if (m) { node(m[1]); return; }
      fail(`Zeile ${li + 1} („${l}“) verstehe ich nicht. Erwartet z. B. „A B 4“ oder „A-B“.`);
    });
    if (!V.length) fail('Der Graph ist leer. Gib Kanten wie „A B 4“ ein (eine pro Zeile).');
    if (V.length > 26) fail('Höchstens 26 Knoten.');
    if (E.length > 80) fail('Höchstens 80 Kanten.');
    return { V, E, directed: !!directed, weighted, n: V.length };
  }
  function degrees(G) {
    const deg = new Array(G.n).fill(0), indeg = new Array(G.n).fill(0), outdeg = new Array(G.n).fill(0);
    for (const e of G.E) { deg[e.u]++; deg[e.v]++; outdeg[e.u]++; indeg[e.v]++; }
    return { deg, indeg, outdeg, sum: deg.reduce((a, b) => a + b, 0) };
  }
  function components(G) {
    const comp = new Array(G.n).fill(-1), list = [];
    const adj = Array.from({ length: G.n }, () => []);
    for (const e of G.E) { adj[e.u].push(e.v); adj[e.v].push(e.u); }
    for (let s = 0; s < G.n; s++) if (comp[s] < 0) {
      const c = list.length, q = [s]; comp[s] = c; const mem = [];
      while (q.length) { const x = q.shift(); mem.push(x); for (const y of adj[x]) if (comp[y] < 0) { comp[y] = c; q.push(y); } }
      list.push(mem.sort((a, b) => a - b));
    }
    return { comp, list };
  }
  function stronglyConnected(G) {
    const reach = (fwd) => {
      const adj = Array.from({ length: G.n }, () => []);
      for (const e of G.E) fwd ? adj[e.u].push(e.v) : adj[e.v].push(e.u);
      const seen = new Array(G.n).fill(false), q = [0]; seen[0] = true;
      while (q.length) { const x = q.shift(); for (const y of adj[x]) if (!seen[y]) { seen[y] = true; q.push(y); } }
      return seen.every(Boolean);
    };
    return reach(true) && reach(false);
  }
  function bipartite(G) {
    const col = new Array(G.n).fill(-1), par = new Array(G.n).fill(-1);
    const adj = Array.from({ length: G.n }, () => []);
    for (const e of G.E) { adj[e.u].push(e.v); adj[e.v].push(e.u); }
    for (let s = 0; s < G.n; s++) if (col[s] < 0) {
      col[s] = 0; const q = [s];
      while (q.length) {
        const x = q.shift();
        for (const y of adj[x]) {
          if (col[y] < 0) { col[y] = 1 - col[x]; par[y] = x; q.push(y); }
          else if (col[y] === col[x]) { // ungerader Kreis über die BFS-Wege
            if (x === y) return { ok: false, cycle: [x, x] };
            const path = (v) => { const p = [v]; while (par[v] >= 0) { v = par[v]; p.push(v); } return p; };
            const px = path(x), py = path(y);
            while (px.length > 1 && py.length > 1 && px[px.length - 2] === py[py.length - 2]) { px.pop(); py.pop(); }
            return { ok: false, cycle: [...px, ...py.slice(0, -1).reverse()] };
          }
        }
      }
    }
    return { ok: true, sides: [0, 1].map((c) => col.map((x, i) => (x === c ? i : -1)).filter((i) => i >= 0)) };
  }
  /** Euler-Kreis/-Weg nach dem Satz von Euler, Konstruktion mit Hierholzer. */
  function euler(G) {
    const D = degrees(G), C = components(G);
    const used = G.E.length ? new Set(G.E.flatMap((e) => [C.comp[e.u], C.comp[e.v]])) : new Set();
    const res = { D, connectedEdges: used.size <= 1 };
    if (!G.E.length) return { ...res, kind: 'leer' };
    if (!res.connectedEdges) return { ...res, kind: 'keiner', why: 'unzusammenhaengend' };
    let start;
    if (G.directed) {
      const plus = [], minus = [], badV = [];
      for (let v = 0; v < G.n; v++) { const d = D.outdeg[v] - D.indeg[v]; if (d === 1) plus.push(v); else if (d === -1) minus.push(v); else if (d) badV.push(v); }
      res.plus = plus; res.minus = minus;
      if (badV.length || plus.length > 1 || minus.length > 1 || plus.length !== minus.length) return { ...res, kind: 'keiner', why: 'grad', badV };
      res.kind = plus.length ? 'weg' : 'kreis';
      start = plus.length ? plus[0] : G.E[0].u;
    } else {
      const odd = D.deg.map((d, v) => (d % 2 ? v : -1)).filter((v) => v >= 0);
      res.odd = odd;
      if (odd.length !== 0 && odd.length !== 2) return { ...res, kind: 'keiner', why: 'grad' };
      res.kind = odd.length ? 'weg' : 'kreis';
      start = odd.length ? odd[0] : G.E[0].u;
    }
    const adj = Array.from({ length: G.n }, () => []);
    for (const e of G.E) { adj[e.u].push([e.i, e.v]); if (!G.directed) adj[e.v].push([e.i, e.u]); }
    const usedE = new Array(G.E.length).fill(false), ptr = new Array(G.n).fill(0);
    const stack = [{ v: start, e: -1 }], path = [];
    while (stack.length) {
      const top = stack[stack.length - 1];
      while (ptr[top.v] < adj[top.v].length && usedE[adj[top.v][ptr[top.v]][0]]) ptr[top.v]++;
      if (ptr[top.v] < adj[top.v].length) { const [id, w] = adj[top.v][ptr[top.v]]; usedE[id] = true; stack.push({ v: w, e: id }); }
      else path.push(stack.pop());
    }
    path.reverse();
    res.start = start; res.trail = path.map((p) => p.v); res.edges = path.slice(1).map((p) => p.e);
    return res;
  }
  function dijkstra(G, s) {
    if (G.E.some((e) => e.w < 0)) fail('Dijkstra funktioniert nur mit nichtnegativen Gewichten.');
    const n = G.n, d = new Array(n).fill(Infinity), pred = new Array(n).fill(-1), done = new Array(n).fill(false);
    d[s] = 0;
    const snap = (fixed) => d.map((x, v) => ({ d: x, pred: pred[v], state: v === fixed ? 'now' : done[v] ? 'done' : 'open' }));
    const rows = [{ step: 0, fixed: -1, cells: snap(-1), relax: [] }];
    for (let step = 1; step <= n; step++) {
      let u = -1;
      for (let v = 0; v < n; v++) if (!done[v] && d[v] < Infinity && (u < 0 || d[v] < d[u])) u = v;
      if (u < 0) break;
      done[u] = true;
      const relax = [];
      for (const e of G.E) {
        const pairs = G.directed ? [[e.u, e.v]] : [[e.u, e.v], [e.v, e.u]];
        for (const [a, b] of pairs) if (a === u && !done[b] && d[u] + e.w < d[b]) { relax.push({ v: b, old: d[b], neu: d[u] + e.w, e: e.i }); d[b] = d[u] + e.w; pred[b] = u; }
      }
      const cells = snap(u);
      for (let v = 0; v < n; v++) if (done[v] && v !== u) cells[v].state = 'done';
      rows.push({ step, fixed: u, cells, relax });
    }
    const predEdge = pred.map((p, v) => (p < 0 ? -1 : G.E.filter((e) => (e.u === p && e.v === v) || (!G.directed && e.u === v && e.v === p)).reduce((b, e) => (b < 0 || e.w < G.E[b].w ? e.i : b), -1)));
    const pathTo = (t) => { if (d[t] === Infinity) return null; const p = [t]; while (pred[p[0]] >= 0) p.unshift(pred[p[0]]); return p; };
    return { rows, dist: d, pred, predEdge, pathTo };
  }
  function kruskal(G) {
    const parent = G.V.map((_, i) => i);
    const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
    const comps = components(G).list.length, need = G.n - comps;
    const order = G.E.slice().sort((a, b) => a.w - b.w || a.i - b.i);
    const steps = [], tree = [];
    for (const e of order) {
      if (tree.length === need) break;
      if (e.u === e.v) { steps.push({ e, take: false, why: 'Schlinge' }); continue; }
      const a = find(e.u), b = find(e.v);
      if (a === b) steps.push({ e, take: false, why: 'Kreis' });
      else { parent[a] = b; tree.push(e); steps.push({ e, take: true }); }
    }
    return { steps, tree, weight: tree.reduce((s, e) => s + e.w, 0), forest: comps > 1, comps };
  }
  function prim(G, s) {
    const inT = new Array(G.n).fill(false); inT[s] = true;
    const steps = [], tree = [];
    for (;;) {
      const cand = G.E.filter((e) => e.u !== e.v && inT[e.u] !== inT[e.v]);
      if (!cand.length) break;
      const best = cand.reduce((b, e) => (e.w < b.w || (e.w === b.w && e.i < b.i) ? e : b));
      const nw = inT[best.u] ? best.v : best.u;
      steps.push({ e: best, add: nw, cand });
      inT[nw] = true; tree.push(best);
    }
    return { steps, tree, weight: tree.reduce((x, e) => x + e.w, 0), spans: inT.every(Boolean) };
  }
  function adjMatrix(G) {
    const A = Array.from({ length: G.n }, () => new Array(G.n).fill(0));
    for (const e of G.E) { A[e.u][e.v]++; if (!G.directed && e.u !== e.v) A[e.v][e.u]++; }
    return A;
  }
  const matMulInt = (A, B) => A.map((r) => B[0].map((_, j) => r.reduce((s, x, k) => s + x * B[k][j], 0)));
  Object.assign(LOGIC, { parseGraph, degrees, components, stronglyConnected, bipartite, euler, dijkstra, kruskal, prim, adjMatrix, matMulInt });

  // ---------- Kapitel 7 · Gruppen, Ringe, Polynome ----------
  const S3 = [[1, 2, 3], [2, 1, 3], [3, 2, 1], [1, 3, 2], [2, 3, 1], [3, 1, 2]];
  function permCycles(p) {
    const seen = new Set(), cyc = [];
    for (let i = 1; i <= p.length; i++) {
      if (seen.has(i) || p[i - 1] === i) continue;
      const c = []; let x = i;
      while (!seen.has(x)) { seen.add(x); c.push(x); x = p[x - 1]; }
      cyc.push('(' + c.join(' ') + ')');
    }
    return cyc.join('') || 'id';
  }
  /** Endliche Struktur mit Verknüpfung; Ergebnis kann außerhalb liegen (Abgeschlossenheit prüfen). */
  function makeStructure(kind, m) {
    m = Number(m);
    if (kind !== 's3' && (!Number.isInteger(m) || m < 1 || m > 40)) fail('Wähle 1 ≤ m ≤ 40.');
    if (kind === 's3') return { kind, name: 'S_3', op: '\\circ', labels: S3.map(permCycles), mul: (i, j) => { const r = S3[i].map((_, x) => S3[i][S3[j][x] - 1]); return permCycles(r); } };
    const B = BigInt(m);
    if (kind === 'zm+') { const el = Array.from({ length: m }, (_, i) => i); return { kind, m, name: `\\mathbb Z_{${m}}`, op: '+', labels: el.map(String), mul: (i, j) => String((el[i] + el[j]) % m) }; }
    let el = Array.from({ length: m }, (_, i) => i);
    if (kind === 'zm*u') el = el.filter((a) => bgcd(BigInt(a), B) === 1n && (m > 1 || a === 0));
    if (kind === 'zm0') el = el.filter((a) => a !== 0);
    if (!el.length) fail('Die Menge ist leer.');
    const name = kind === 'zm*u' ? `\\mathbb Z_{${m}}^*` : kind === 'zm0' ? `\\mathbb Z_{${m}} \\setminus \\{0\\}` : `\\mathbb Z_{${m}}`;
    return { kind, m, name, op: '\\cdot', labels: el.map(String), mul: (i, j) => String((el[i] * el[j]) % m) };
  }
  function analyzeStructure(S) {
    const n = S.labels.length, ix = new Map(S.labels.map((l, i) => [l, i]));
    const raw = S.labels.map((_, i) => S.labels.map((__, j) => S.mul(i, j)));
    const T = raw.map((r) => r.map((x) => (ix.has(x) ? ix.get(x) : -1)));
    const res = { n, raw, T };
    for (let i = 0; i < n && !res.closureFail; i++) for (let j = 0; j < n; j++) if (T[i][j] < 0) { res.closureFail = [i, j, raw[i][j]]; break; }
    res.closed = !res.closureFail;
    if (!res.closed) return res;
    outer: for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) for (let c = 0; c < n; c++) if (T[T[a][b]][c] !== T[a][T[b][c]]) { res.assocFail = [a, b, c]; break outer; }
    res.assoc = !res.assocFail;
    res.e = S.labels.findIndex((_, e) => T[e].every((x, a) => x === a) && T.every((r, a) => r[e] === a));
    if (res.e >= 0) {
      res.inv = S.labels.map((_, a) => S.labels.findIndex((__, b) => T[a][b] === res.e && T[b][a] === res.e));
      res.noInv = res.inv.map((x, a) => (x < 0 ? a : -1)).filter((a) => a >= 0);
    }
    res.comm = T.every((r, a) => r.every((x, b) => x === T[b][a]));
    if (!res.comm) for (let a = 0; a < n && !res.commFail; a++) for (let b = 0; b < n; b++) if (T[a][b] !== T[b][a]) { res.commFail = [a, b]; break; }
    res.group = res.assoc && res.e >= 0 && res.noInv.length === 0;
    if (!res.group) return res;
    const pow = (a) => { const list = [res.e]; let x = a; while (x !== res.e) { list.push(x); x = T[x][a]; } return list; };
    res.cyc = S.labels.map((_, a) => { const p = pow(a); return { a, ord: a === res.e ? 1 : p.length, gen: [...new Set(p)].sort((x, y) => x - y) }; });
    res.generators = res.cyc.filter((c) => c.ord === n).map((c) => c.a);
    res.cyclic = res.generators.length > 0;
    const closure = (set) => { const s = new Set(set); let grow = true; while (grow) { grow = false; for (const a of [...s]) for (const b of [...s]) { const c = T[a][b]; if (!s.has(c)) { s.add(c); grow = true; } } } return [...s].sort((x, y) => x - y); };
    const subs = new Map();
    for (const c of res.cyc) subs.set(c.gen.join(','), c.gen);
    let added = true;
    while (added) {
      added = false;
      const list = [...subs.values()];
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        const u = closure([...list[i], ...list[j]]), k = u.join(',');
        if (!subs.has(k)) { subs.set(k, u); added = true; }
      }
    }
    res.subgroups = [...subs.values()].sort((a, b) => a.length - b.length || a[0] - b[0]);
    res.lagrange = res.subgroups.every((u) => n % u.length === 0) && res.cyc.every((c) => n % c.ord === 0);
    return res;
  }
  function ringInfo(m) {
    m = BigInt(m);
    const units = [], zd = [];
    for (let a = 1n; a < m; a++) {
      if (bgcd(a, m) === 1n) units.push({ a, inv: modInverse(a, m).inv });
      else { let b = 1n; while ((a * b) % m !== 0n) b++; zd.push({ a, b }); }
    }
    return { m, units, zd, field: m >= 2n && isPrime(m) };
  }
  function parsePoly(text, F, name) {
    const raw = String(text == null ? '' : text);
    let s = raw.replace(/[−–]/g, '-').replace(/\s+/g, '').replace(/\*\*/g, '^').replace(/·|\*/g, '');
    if (!s) fail(`${name}: Das Polynom ist leer.`);
    if (!/^[+-]/.test(s)) s = '+' + s;
    const terms = s.match(/[+-][^+-]+/g);
    if (!terms || terms.join('') !== s) fail(`${name}: „${raw}“ verstehe ich nicht. Beispiel: x^4 + 3x^3 - 2x + 5`);
    const co = [];
    for (const t of terms) {
      const m = t.slice(1).match(/^(\d+(?:\/\d+)?|\d*\.\d+)?(x(?:\^(\d+))?)?$/);
      if (!m || (!m[1] && !m[2])) fail(`${name}: Den Term „${t}“ verstehe ich nicht.`);
      const deg = m[2] ? (m[3] ? Number(m[3]) : 1) : 0;
      if (deg > 30) fail(`${name}: Grad höchstens 30.`);
      let c = m[1] ? qparse(m[1], name) : Q(1);
      if (t[0] === '-') c = qneg(c);
      const cf = F === QF ? c : F.div(F.fromInt(c.n), F.fromInt(c.d));
      while (co.length <= deg) co.push(F.zero);
      co[deg] = F.add(co[deg], cf);
    }
    return ptrim(F, co);
  }
  function polyDivide(F, f, g) {
    g = ptrim(F, g); f = ptrim(F, f);
    const dg = pdeg(F, g);
    if (dg === -Infinity) fail('Division durch das Nullpolynom.');
    const q = new Array(Math.max(1, f.length - g.length + 1)).fill(F.zero);
    let r = f.slice();
    const steps = [];
    while (pdeg(F, r) >= dg) {
      const dr = pdeg(F, r), c = F.div(r[dr], g[dg]), k = dr - dg;
      const sub = new Array(dr + 1).fill(F.zero);
      g.forEach((gi, i) => { sub[i + k] = F.mul(c, gi); });
      const before = r;
      r = ptrim(F, before.map((x, i) => F.sub(x, sub[i] || F.zero)));
      q[k] = c;
      steps.push({ c, k, before, sub: ptrim(F, sub), after: r });
    }
    return { q: ptrim(F, q), r, steps };
  }
  /** Polynom als TeX, absteigend. */
  function polyTex(F, p, v = 'x') {
    let s = '';
    for (let i = p.length - 1; i >= 0; i--) {
      const c = p[i]; if (F.isZero(c)) continue;
      let t = F.tex(c), neg = t.startsWith('-');
      if (F !== QF) neg = false;
      if (neg) t = t.slice(1);
      const mon = i === 0 ? '' : i === 1 ? v : `${v}^{${i}}`;
      if (mon && t === '1') t = '';
      s += (s ? (neg ? ' - ' : ' + ') : neg ? '-' : '') + t + mon;
    }
    return s || '0';
  }
  Object.assign(LOGIC, { S3, permCycles, makeStructure, analyzeStructure, ringInfo, parsePoly, polyDivide, polyTex });

  // ---------- Kapitel 8 · Lineare Algebra (exakt über Q) ----------
  function parseMatrix(text) {
    const lines = String(text == null ? '' : text).split(/\n+/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) fail('Die Matrix ist leer.');
    let bar = null;
    const rows = lines.map((l, i) => {
      const parts = l.replace(/[−–]/g, '-').split('|');
      if (parts.length > 2) fail(`Zeile ${i + 1}: höchstens ein „|“.`);
      const nb = parts.length === 2 ? parts[1].trim().split(/[\s,;]+/).filter(Boolean).length : 0;
      if (bar == null) bar = parts.length === 2 ? nb : 0;
      else if (bar !== nb) fail(`Zeile ${i + 1}: Der Strich „|“ muss in jeder Zeile an derselben Stelle stehen.`);
      return parts.join(' ').trim().split(/[\s,;]+/).filter(Boolean).map((x, j) => qparse(x, `Zeile ${i + 1}, Eintrag ${j + 1}`));
    });
    const n = rows[0].length;
    if (rows.some((r) => r.length !== n)) fail('Alle Zeilen brauchen gleich viele Einträge.');
    if (rows.length > 8 || n > 10) fail('Höchstens 8 Zeilen und 10 Spalten.');
    return { M: rows, aug: bar || 0, m: rows.length, n: n - (bar || 0) };
  }
  const opTex = {
    swap: (i, j) => `Z_{${i + 1}} \\leftrightarrow Z_{${j + 1}}`,
    add: (i, f, j) => `Z_{${i + 1}} ${f.n < 0n ? '+' : '-'} ${qeq({ n: babs(f.n), d: f.d }, Q(1)) ? '' : qtex({ n: babs(f.n), d: f.d })}Z_{${j + 1}}`,
    scale: (i, c) => (qint(c) ? `Z_{${i + 1}} / ${c.n < 0n ? `(${c.n})` : c.n}` : `Z_{${i + 1}} \\cdot ${qtex(qdiv(Q(1), c)).startsWith('-') ? `\\left(${qtex(qdiv(Q(1), c))}\\right)` : qtex(qdiv(Q(1), c))}`),
  };
  /** Gauß (Zeilenstufenform, ohne Normieren), optional weiter mit Gauß-Jordan. Pivotsuche nur in den ersten pc Spalten. */
  function gauss(M0, pc, jordan) {
    let M = M0.map((r) => r.slice());
    const m = M.length, groups = [], pivots = [];
    let swaps = 0, r = 0;
    for (let c = 0; c < pc && r < m; c++) {
      let p = r; while (p < m && qzero(M[p][c])) p++;
      if (p === m) continue;
      const ops = [];
      if (p !== r) { [M[p], M[r]] = [M[r], M[p]]; swaps++; ops.push(opTex.swap(r, p)); }
      for (let i = r + 1; i < m; i++) if (!qzero(M[i][c])) {
        const f = qdiv(M[i][c], M[r][c]);
        M[i] = M[i].map((x, k) => qsub(x, qmul(f, M[r][k])));
        ops.push(opTex.add(i, f, r));
      }
      pivots.push([r, c]);
      if (ops.length) groups.push({ ops, M: M.map((x) => x.slice()), phase: 1 });
      r++;
    }
    const echelon = M.map((x) => x.slice());
    if (jordan) {
      for (let t = pivots.length - 1; t >= 0; t--) {
        const [pr, c] = pivots[t], ops = [];
        const piv = M[pr][c];
        if (!qeq(piv, Q(1))) { M[pr] = M[pr].map((x) => qdiv(x, piv)); ops.push(opTex.scale(pr, piv)); }
        for (let i = 0; i < pr; i++) if (!qzero(M[i][c])) { const f = M[i][c]; M[i] = M[i].map((x, k) => qsub(x, qmul(f, M[pr][k]))); ops.push(opTex.add(i, f, pr)); }
        if (ops.length) groups.push({ ops, M: M.map((x) => x.slice()), phase: 2 });
      }
    }
    return { groups, pivots, rank: pivots.length, swaps, echelon, M };
  }
  function det(A) {
    const n = A.length;
    if (A.some((r) => r.length !== n)) fail('Die Determinante gibt es nur für quadratische Matrizen.');
    const G = gauss(A, n, false);
    let d = G.swaps % 2 ? Q(-1) : Q(1);
    for (let i = 0; i < n; i++) d = qmul(d, G.echelon[i][i]);
    return { det: G.rank < n ? Q(0) : d, G };
  }
  function solveSystem(A, b) {
    const m = A.length, n = A[0].length, M = A.map((r, i) => [...r, ...b[i]]);
    const G = gauss(M, n, false);
    const rankAb = gauss(M, n + 1, false).rank;
    const bad = G.echelon.findIndex((r) => r.slice(0, n).every(qzero) && !qzero(r[n]));
    if (bad >= 0) return { solvable: false, G, rankA: G.rank, rankAb, badRow: bad };
    const J = gauss(M, n, true);
    const piv = J.pivots.map(([r, c]) => c), free = [];
    for (let c = 0; c < n; c++) if (!piv.includes(c)) free.push(c);
    const xp = new Array(n).fill(Q(0));
    J.pivots.forEach(([r, c]) => { xp[c] = J.M[r][n]; });
    const kernel = free.map((f) => { const v = new Array(n).fill(Q(0)); v[f] = Q(1); J.pivots.forEach(([r, c]) => { v[c] = qneg(J.M[r][f]); }); return v; });
    return { solvable: true, G, J, rankA: G.rank, rankAb, xp, kernel, free, n, m };
  }
  function nullspace(A) {
    const n = A[0].length, J = gauss(A, n, true);
    const piv = J.pivots.map(([r, c]) => c), free = [];
    for (let c = 0; c < n; c++) if (!piv.includes(c)) free.push(c);
    return free.map((f) => { const v = new Array(n).fill(Q(0)); v[f] = Q(1); J.pivots.forEach(([r, c]) => { v[c] = qneg(J.M[r][f]); }); return v; });
  }
  /** Vektor mit Brüchen auf teilerfremde ganze Zahlen skalieren (erste Nicht-Null positiv). */
  function intVec(v) {
    let Lc = 1n; for (const x of v) Lc = blcm(Lc, x.d) || Lc;
    let w = v.map((x) => (x.n * Lc) / x.d);
    const g = w.reduce((a, x) => bgcd(a, x), 0n) || 1n;
    w = w.map((x) => x / g);
    const f = w.find((x) => x !== 0n);
    return f < 0n ? w.map((x) => -x) : w;
  }
  function inverse(A) {
    const n = A.length;
    if (A.some((r) => r.length !== n)) fail('Nur quadratische Matrizen haben eine Inverse.');
    const M = A.map((r, i) => [...r, ...Array.from({ length: n }, (_, j) => Q(i === j ? 1 : 0))]);
    const J = gauss(M, n, true);
    if (J.rank < n) return { ok: false, J, rank: J.rank };
    return { ok: true, J, inv: J.M.map((r) => r.slice(n)) };
  }
  const matMulQ = (A, B) => A.map((r) => B[0].map((_, j) => r.reduce((s, x, k) => qadd(s, qmul(x, B[k][j])), Q(0))));
  /** Charakteristisches Polynom det(A − λI) (aufsteigend) für 2×2 und 3×3. */
  function charPoly(A) {
    const n = A.length, tr = A.reduce((s, r, i) => qadd(s, r[i]), Q(0)), d = det(A).det;
    if (n === 2) return [d, qneg(tr), Q(1)];
    if (n === 3) {
      const m2 = (i, j) => qsub(qmul(A[i][i], A[j][j]), qmul(A[i][j], A[j][i]));
      const c1 = qadd(qadd(m2(0, 1), m2(0, 2)), m2(1, 2));
      return [d, qneg(c1), tr, Q(-1)];
    }
    fail('Eigenwerte hier nur für 2×2 und 3×3.');
  }
  function eigen(A) {
    const n = A.length;
    if (A.some((r) => r.length !== n)) fail('Eigenwerte gibt es nur für quadratische Matrizen.');
    const chi = charPoly(A), RR = rationalRoots(chi);
    const vals = RR.roots.map(({ r, mult }) => {
      const B = A.map((row, i) => row.map((x, j) => (i === j ? qsub(x, r) : x)));
      return { lam: r, mult, B, vecs: nullspace(B).map(intVec) };
    });
    let quad = null, other = null;
    if (RR.rest.length === 3) quad = quadRoots(RR.rest);
    else if (RR.rest.length > 3) other = numericRoots(RR.rest.map(qnum));
    const geo = vals.reduce((s, v) => s + v.vecs.length, 0);
    return { chi, RR, vals, quad, other, diag: !quad && !other && geo === n, tr: A.reduce((s, r, i) => qadd(s, r[i]), Q(0)), det: det(A).det };
  }
  function independence(vs) {
    const k = vs.length, n = vs[0].length;
    const G = gauss(vs, n, false);
    const T = Array.from({ length: n }, (_, i) => vs.map((v) => v[i]));
    const ker = G.rank < k ? nullspace(T) : [];
    return { rank: G.rank, k, n, G, independent: G.rank === k, relation: ker.length ? intVec(ker[0]) : null };
  }
  Object.assign(LOGIC, { parseMatrix, gauss, det, solveSystem, nullspace, intVec, inverse, matMulQ, charPoly, eigen, independence });

  // ===== Ende Logik =====
  if (typeof module !== 'undefined' && module.exports) module.exports = LOGIC;
  if (typeof BB === 'undefined') return;
  BB.adm = Object.assign(BB.adm || {}, LOGIC);

  // =====================================================================
  // Teil 2 · Werkzeuge (Browser)
  // =====================================================================
  const L = LOGIC;
  let uidN = 0;
  const uid = (p) => `${p}-${++uidN}`;
  const ns = (x) => String(x).replace(/^-/, '−');
  const randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const svgEsc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const MONO = 'style="font-family: var(--mono)"';

  function ui(api) {
    const { h, tex } = api;
    const input = (idp, value, attrs) => h('input', Object.assign({ type: 'text', id: uid(idp), class: 'mono', value: String(value), autocomplete: 'off', spellcheck: 'false', autocapitalize: 'off' }, attrs || {}));
    const num = (idp, value, w) => input(idp, value, { style: { width: (w || 7) + 'em' }, inputmode: 'numeric' });
    const area = (idp, value, rows) => { const t = h('textarea', { id: uid(idp), rows: rows || 4, spellcheck: 'false', autocapitalize: 'off' }); t.value = value; return t; };
    const field = (label, el, grow) => h('label', { class: 'field', style: grow ? { flex: '1 1 ' + (typeof grow === 'string' ? grow : '240px') } : null }, label, el);
    const select = (idp, opts, val) => h('select', { id: uid(idp) }, opts.map(([v, l]) => h('option', { value: v, selected: v === val ? true : null }, l)));
    const check = (idp, label, on) => { const c = h('input', { type: 'checkbox', id: uid(idp), checked: on ? true : null }); return [c, h('label', { class: 'field', style: { flexDirection: 'row', alignItems: 'center', gap: '6px' } }, c, label)]; };
    const btn = (label, onclick, cls) => h('button', { type: 'button', class: 'btn' + (cls ? ' ' + cls : ''), onclick }, label);
    const askBtn = () => document.createTextNode('');
    const bad = (msg) => h('p', { class: 'bad', style: { margin: 0 } }, msg);
    const p = (html, cls) => h('p', { class: cls || null, style: { margin: '0 0 8px' }, html });
    const sub = (title) => h('h3', { style: { margin: '8px 0 0', fontSize: '16px' } }, title);
    function grid(cols, rows, rowCls) {
      return h('table', { class: 'grid' },
        h('thead', null, h('tr', null, cols.map((c) => h('th', { html: c.head })))),
        h('tbody', null, rows.map((r, i) => h('tr', { class: rowCls ? rowCls(r, i) || null : null },
          cols.map((c) => h('td', { html: String(c.cell(r, i)), class: c.cls ? c.cls(r, i) || null : null }))))));
    }
    const steps = (items) => h('ol', { class: 'steps' }, items.filter(Boolean).map((x) => h('li', { html: x })));
    const out = (...kids) => h('div', { class: 'out' }, ...kids);
    const exRow = (list, apply) => h('div', { class: 'row' }, list.map(([l, v]) => btn(l, () => apply(v), 'ghost')));
    const T = (s, d) => tex(s, d);
    return { h, tex, T, input, num, area, field, select, check, btn, askBtn, bad, p, sub, grid, steps, out, exRow };
  }
  /** Übungs-Block: make() → {html, check(answer) → {ok, html}}. */
  function practice(U, label, make) {
    const box = U.h('div', { class: 'out', hidden: true });
    let task = null;
    function next() {
      task = make();
      const ans = U.input('adm-uebung', '', { style: { width: '12em' } });
      const fb = U.h('div');
      const go = () => { try { const r = task.check(ans.value); fb.replaceChildren(U.p(r.html), r.extra || ''); } catch (e) { fb.replaceChildren(U.bad(e.message)); } };
      ans.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
      box.hidden = false;
      box.replaceChildren(U.h('div', { html: task.html, style: { margin: '0 0 8px' } }), U.h('div', { class: 'row' }, U.field(task.label || 'Deine Antwort', ans), U.btn('Prüfen', go), U.btn('Neue Aufgabe', next, 'secondary')), fb);
      ans.focus();
    }
    return { box, button: U.btn(label || 'Übung: Neue Aufgabe', next, 'secondary') };
  }
  const tI = (x) => String(x); // ganze Zahl für tex

  // ---------- gemeinsame Anzeige: Euklid-Tabelle ----------
  function euclidGrid(U, E) {
    const last = E.rows.length - 1;
    return U.grid([
      { head: U.T('k'), cell: (r) => r.k },
      { head: U.T('r_k'), cell: (r, i) => (i === E.gi ? `<b>${ns(r.r)}</b>` : ns(r.r)) },
      { head: U.T('q_k'), cell: (r, i) => (i === 0 ? '–' : r.q == null ? '' : ns(r.q)) },
      { head: U.T('s_k'), cell: (r, i) => (i === last ? '' : i === E.gi ? `<b>${ns(r.s)}</b>` : ns(r.s)) },
      { head: U.T('t_k'), cell: (r, i) => (i === last ? '' : i === E.gi ? `<b>${ns(r.t)}</b>` : ns(r.t)) },
    ], E.rows, (r, i) => (i === E.gi ? 'hl' : ''));
  }
  function euclidSteps(U, E, an, bn) {
    const A = an || tI(E.a), B = bn || tI(E.b);
    const st = [`Start: ${U.T(`r_0 = ${E.a} = 1 \\cdot ${A} + 0 \\cdot ${B}`)} und ${U.T(`r_1 = ${E.b} = 0 \\cdot ${A} + 1 \\cdot ${B}`)}. Invariante in jeder Zeile: ${U.T(`r_k = s_k \\cdot ${A} + t_k \\cdot ${B}`)}.`];
    if (E.rows.length > 2) {
      const r1 = E.rows[1], r0 = E.rows[0], r2 = E.rows[2];
      st.push(`In Zeile ${U.T('k')} steht ${U.T('q_k = r_{k-1} \\operatorname{div} r_k')}; die nächste Zeile ist „vorletzte Zeile minus ${U.T('q_k')} mal letzte Zeile“. Erster Schritt: ${U.T(`q_1 = ${r0.r} \\operatorname{div} ${r1.r} = ${r1.q}`)}, also ${U.T(`r_2 = ${r0.r} - ${r1.q} \\cdot ${r1.r} = ${r2.r}`)}, ${U.T(`s_2 = ${r0.s} - ${r1.q} \\cdot ${r1.s} = ${r2.s}`)}, ${U.T(`t_2 = ${r0.t} - ${r1.q} \\cdot ${r1.t} = ${r2.t}`)}.`);
    }
    const g = E.rows[E.gi];
    st.push(`Der Algorithmus endet, sobald der Rest ${U.T('0')} ist. Der letzte Rest ungleich ${U.T('0')} ist ${U.T(`r_{${g.k}} = ${g.r}`)} ${U.T('= \\operatorname{ggT}')}.`);
    st.push(`Bézout aus der markierten Zeile: ${U.T(`${g.r} = ${g.s} \\cdot ${A} + (${g.t}) \\cdot ${B}`.replace(/\+ \((\d+)\)/, '+ $1'))}. Probe: ${U.T(`${g.s * E.a} + (${g.t * E.b}) = ${g.r}`.replace(/\+ \((\d+)\)/, '+ $1'))}.`);
    return st;
  }
  const euclidText = (E) => E.rows.map((r, i) => `k=${r.k}: r=${r.r}${i > 0 && r.q != null ? `, q=${r.q}` : ''}${i < E.rows.length - 1 ? `, s=${r.s}, t=${r.t}` : ''}`).join('\n');

  // ---------------------------------------------------------------------
  // 1 · Erweiterter Euklid & modulare Inverse
  // ---------------------------------------------------------------------
  BB.tool('adm-euklid', {
    title: 'Erweiterter Euklid & modulare Inverse',
    blurb: 'ggT mit Tabelle (r_k, q_k, s_k, t_k), Bézout-Koeffizienten, Inverses modulo m und alle Lösungen von ax ≡ b (mod m). Mit Übungsmodus.',
    sections: ['adm-1'],
    mount(root, api) {
      const U = ui(api), { h } = U;
      const mode = U.select('adm-eu-modus', [['ggt', 'ggT und Bézout'], ['inv', 'Inverses modulo m'], ['kong', 'Lineare Kongruenz ax ≡ b (mod m)']], 'ggt');
      const ia = U.num('adm-eu-a', 252), ib = U.num('adm-eu-b', 198), im = U.num('adm-eu-m', 43);
      const fa = U.field('a', ia), fb = U.field('b', ib), fm = U.field('m', im);
      const out = h('div', { class: 'tool', style: { gap: '12px' } });
      let ctx = '';
      function layout() {
        const m = mode.value;
        fb.hidden = m === 'inv'; fm.hidden = m === 'ggt';
      }
      function render() {
        layout();
        try {
          const md = mode.value;
          const a = L.parseBig(ia.value, 'a');
          if (md === 'ggt') {
            const b = L.parseBig(ib.value, 'b');
            if (a === 0n && b === 0n) throw new Error('ggT(0, 0) ist nicht definiert. Wähle a oder b ungleich 0.');
            const B = L.bezout(a, b), E = B.E;
            const neg = a < 0n || b < 0n;
            out.replaceChildren(
              h('div', { class: 'out' }, euclidGrid(U, E)),
              h('div', { class: 'out' },
                U.p(`<b>${U.T(`\\operatorname{ggT}(${a}, ${b}) = ${B.g}`)}</b> und ${U.T(`${B.g} = (${B.x}) \\cdot (${a}) + (${B.y}) \\cdot (${b})`)}.`),
                a && b ? U.p(`${U.T(`\\operatorname{kgV}(${a}, ${b}) = ${B.lcm}`)}; Kontrolle ${U.T(`\\operatorname{ggT} \\cdot \\operatorname{kgV} = ${B.g * B.lcm} = \\lvert ${a} \\cdot ${b} \\rvert`)}.`) : null,
                U.p(B.g === 1n ? `<span class="ok">${U.T(`${a}`)} und ${U.T(`${b}`)} sind teilerfremd.</span>` : `Nicht teilerfremd (ggT ${ns(B.g)} ≠ 1).`)),
              U.steps([...(neg ? [`Vorzeichen: Die Tabelle läuft mit ${U.T(`\\lvert a\\rvert = ${L.babs(a)}`)} und ${U.T(`\\lvert b\\rvert = ${L.babs(b)}`)}; am Ende kehrt man das Vorzeichen des passenden Koeffizienten um.`] : []),
                ...euclidSteps(U, E)]));
            ctx = `Erweiterter Euklid für a=${a}, b=${b}:\n${euclidText(E)}\nggT=${B.g} = ${B.x}·${a} + ${B.y}·${b}`;
          } else if (md === 'inv') {
            const m = L.parseBig(im.value, 'm');
            if (m < 2n) throw new Error('Wähle einen Modul m ≥ 2.');
            const I = L.modInverse(a, m), E = I.E;
            const res = I.ok
              ? [U.p(`<b class="ok">${U.T(`${a}^{-1} \\equiv ${I.inv} \\pmod{${m}}`)}</b>`),
                U.p(`Aus der Tabelle: ${U.T(`1 = ${E.x} \\cdot ${m} + (${E.y}) \\cdot ${I.ar}`)}, also ${U.T(`${I.ar} \\cdot (${E.y}) \\equiv 1 \\pmod{${m}}`)} und ${U.T(`${E.y} \\equiv ${I.inv}`)}. Probe: ${U.T(`${a} \\cdot ${I.inv} = ${a * I.inv} = ${L.bdiv(a * I.inv, m)} \\cdot ${m} + 1`)}.`)]
              : [U.p(`<b class="bad">Kein Inverses:</b> ${U.T(`\\operatorname{ggT}(${a}, ${m}) = ${I.g} \\ne 1`)}.`),
                U.p(`Begründung: Jede Zahl ${U.T(`${a}x - k \\cdot ${m}`)} ist durch ${U.T(String(I.g))} teilbar, kann also nie ${U.T('1')} sein.` + (I.ar === 0n ? ` Hier ist sogar ${U.T(`${a} \\equiv 0 \\pmod{${m}}`)}, und ${U.T('0 \\cdot x = 0')} für alle ${U.T('x')}.` : ` Außerdem ist ${U.T(`[${I.ar}]`)} ein Nullteiler: ${U.T(`${I.ar} \\cdot ${m / I.g} = ${I.ar * (m / I.g)} \\equiv 0 \\pmod{${m}}`)}.`))];
            out.replaceChildren(
              h('div', { class: 'out' }, euclidGrid(U, E)), h('div', { class: 'out' }, ...res),
              U.steps([I.ar !== a ? `Zuerst reduzieren: ${U.T(`${a} \\bmod ${m} = ${I.ar}`)}.` : null,
                `Satz: ${U.T('[a]')} ist in ${U.T('\\mathbb Z_m')} genau dann invertierbar, wenn ${U.T('\\operatorname{ggT}(a, m) = 1')}. Tabelle wie im Beispiel mit ${U.T(`r_0 = m = ${m}`)}, ${U.T(`r_1 = ${I.ar}`)}; die Spalte ${U.T('t_k')} liefert das Inverse.`,
                ...euclidSteps(U, E, tI(m), tI(I.ar))]));
            ctx = `Inverses von ${a} modulo ${m}:\n${euclidText(E)}\n${I.ok ? `Inverses: ${I.inv}` : `kein Inverses, ggT=${I.g}`}`;
          } else {
            const b = L.parseBig(ib.value, 'b'), m = L.parseBig(im.value, 'm');
            if (m < 1n) throw new Error('Der Modul m muss mindestens 1 sein.');
            const C = L.linCong(a, b, m);
            const head = `${U.T(`${a}x \\equiv ${b} \\pmod{${m}}`)}`;
            if (!C.solvable) {
              out.replaceChildren(h('div', { class: 'out' }, U.p(`${head}: <b class="bad">unlösbar</b>, denn ${U.T(`d = \\operatorname{ggT}(${a}, ${m}) = ${C.d}`)} und ${U.T(`${C.d} \\nmid ${b}`)}.`)),
                U.steps([`Satz (lineare Kongruenz): lösbar genau dann, wenn ${U.T('d = \\operatorname{ggT}(a, m)')} die rechte Seite teilt.`,
                  `Notwendig, weil ${U.T(`b = ax - km`)} eine Linearkombination von ${U.T('a')} und ${U.T('m')} wäre, also durch ${U.T('d')} teilbar.`]));
              ctx = `${a}x ≡ ${b} mod ${m}: unlösbar, ggT=${C.d} teilt ${b} nicht.`;
            } else {
              const E = C.I.E;
              const sols = C.sols.map(String);
              out.replaceChildren(
                h('div', { class: 'out' },
                  U.p(`${head}: <b class="ok">${C.d === 1n ? 'genau eine Lösung' : `genau ${C.d} Lösungen`}</b> modulo ${U.T(String(m))}:`),
                  U.p(U.T(`x \\in \\{${sols.join(', ')}${C.count > 200n ? ', \\dots' : ''}\\}`, true)),
                  U.p(`Allgemein: ${U.T(`x \\equiv ${C.x0} + k \\cdot ${C.m1} \\pmod{${m}}`)}, ${U.T(`k = 0, \\dots, ${C.d - 1n}`)}. Probe: ${C.sols.slice(0, 4).map((x) => U.T(`${a} \\cdot ${x} = ${a * x} \\equiv ${L.bmod(a * x, m)}`)).join(', ')}.`)),
                C.m1 > 1n ? h('div', { class: 'out' }, U.p(`Inverses von ${U.T(`${C.I.ar}`)} modulo ${U.T(`${C.m1}`)}:`, 'muted'), euclidGrid(U, E)) : null,
                U.steps([
                  `${U.T(`d = \\operatorname{ggT}(${a}, ${m}) = ${C.d}`)} und ${U.T(`${C.d} \\mid ${b}`)}, also lösbar mit ${U.T('d')} Lösungen modulo ${U.T('m')}.`,
                  C.d > 1n ? `Durch ${U.T(String(C.d))} kürzen: ${U.T(`${C.a1}x \\equiv ${C.b1} \\pmod{${C.m1}}`)}.` : null,
                  C.m1 > 1n ? `Inverses: ${U.T(`${C.a1}^{-1} \\equiv ${C.I.inv} \\pmod{${C.m1}}`)} (Tabelle), also ${U.T(`x_0 \\equiv ${C.I.inv} \\cdot ${C.b1} \\equiv ${C.x0} \\pmod{${C.m1}}`)}.` : `Modulo ${U.T('1')} ist jede Zahl Lösung, also ${U.T('x_0 = 0')}.`,
                  C.d > 1n ? `Modulo ${U.T(String(m))} kommen die ${U.T(String(C.d))} Zahlen ${U.T(`x_0 + k \\cdot \\tfrac{m}{d} = ${C.x0} + k \\cdot ${C.m1}`)} heraus.` : null,
                ]));
              ctx = `${a}x ≡ ${b} mod ${m}: d=${C.d}, gekürzt ${C.a1}x ≡ ${C.b1} mod ${C.m1}, x0=${C.x0}, Lösungen ${sols.join(', ')}\nInversen-Tabelle:\n${euclidText(E)}`;
            }
          }
        } catch (e) { out.replaceChildren(U.bad(e.message)); ctx = 'Fehler: ' + e.message; }
      }
      const set = (md, a, b, m) => { mode.value = md; ia.value = a; ib.value = b; im.value = m; render(); };
      for (const el of [ia, ib, im]) el.addEventListener('input', render);
      mode.addEventListener('change', render);
      const pr = practice(U, 'Übung: Inverses berechnen', () => {
        let m, a; do { m = BigInt(randInt(11, 97)); a = BigInt(randInt(2, Number(m) - 1)); } while (L.bgcd(a, m) !== 1n);
        return {
          html: `Berechne ${U.T(`${a}^{-1} \\bmod ${m}`)} (eine Zahl zwischen ${U.T('0')} und ${U.T(String(m - 1n))}).`,
          label: 'Inverses',
          check(v) {
            const x = L.parseBig(v, 'Antwort'), I = L.modInverse(a, m);
            const ok = L.bmod(a * x - 1n, m) === 0n;
            return { html: ok ? `<b class="ok">Richtig:</b> ${U.T(`${a} \\cdot ${x} = ${a * x} \\equiv 1 \\pmod{${m}}`)}.` : `<b class="bad">Nicht ganz.</b> ${U.T(`${a} \\cdot ${x} \\equiv ${L.bmod(a * x, m)}`)}. Richtig ist ${U.T(`${I.inv}`)}:`,
              extra: h('div', { class: 'out' }, euclidGrid(U, I.E)) };
          },
        };
      });
      root.append(
        h('div', { class: 'row' }, U.field('Aufgabe', mode), fa, fb, fm),
        U.exRow([['ggT(252, 198)', ['ggt', 252, 198, 43]], ['17⁻¹ mod 43', ['inv', 17, 198, 43]], ['6⁻¹ mod 15 (keins)', ['inv', 6, 1, 15]],
          ['6x ≡ 4 (mod 10)', ['kong', 6, 4, 10]], ['6x ≡ 3 (mod 10)', ['kong', 6, 3, 10]], ['12x ≡ 18 (mod 30)', ['kong', 12, 18, 30]]], (v) => set(...v)),
        out,
        h('div', { class: 'row' }, U.askBtn(() => ctx, 'Erklär mir diese Rechnung mit dem erweiterten euklidischen Algorithmus Schritt für Schritt.'), pr.button),
        pr.box);
      render();
    },
  });

  // ---------------------------------------------------------------------
  // 2 · Chinesischer Restsatz
  // ---------------------------------------------------------------------
  BB.tool('adm-crt', {
    title: 'Chinesischer Restsatz',
    blurb: 'System x ≡ a_i (mod m_i) lösen: Lösbarkeitsprüfung, Tabelle mit M_i und y_i, schrittweises Einsetzen (auch bei nicht teilerfremden Moduln), Probe.',
    sections: ['adm-1'],
    mount(root, api) {
      const U = ui(api), { h } = U;
      const ta = U.area('adm-crt-system', 'x ≡ 1 mod 4\nx ≡ 2 mod 5\nx ≡ 3 mod 7', 4);
      const out = h('div', { class: 'tool', style: { gap: '12px' } });
      let ctx = '';
      function render() {
        let S, R;
        try { S = L.parseSystem(ta.value); R = L.crt(S); } catch (e) { out.replaceChildren(U.bad(e.message)); ctx = 'Fehler: ' + e.message; return; }
        const parts = [];
        const sysTex = R.sys.map((s) => `x \\equiv ${s.a0} \\pmod{${s.m}}`).join(',\\quad ');
        parts.push(h('div', { class: 'out', html: U.T(sysTex, true) }));
        const red = R.sys.filter((s) => s.a0 !== s.a);
        if (red.length) parts.push(U.p(`Reste zuerst reduziert: ${red.map((s) => U.T(`${s.a0} \\equiv ${s.a} \\pmod{${s.m}}`)).join(', ')}.`, 'note'));
        // Lösbarkeit
        if (R.pairs.length) {
          parts.push(h('div', { class: 'out' }, U.p('<b>Lösbarkeitsprüfung</b> (paarweise): Das System ist genau dann lösbar, wenn für alle Paare ' + U.T('\\operatorname{ggT}(m_i, m_j) \\mid a_i - a_j') + ' gilt.'),
            U.grid([
              { head: U.T('i, j'), cell: (r) => `${r.i + 1}, ${r.j + 1}` },
              { head: U.T('\\operatorname{ggT}(m_i, m_j)'), cell: (r) => ns(r.d) },
              { head: U.T('a_i - a_j'), cell: (r) => ns(r.diff) },
              { head: 'teilt?', cell: (r) => (r.ok ? '<span class="ok">✓</span>' : '<span class="bad">✗</span>') },
            ], R.pairs),
            U.p(R.coprime ? '<span class="ok">Die Moduln sind paarweise teilerfremd</span>: Der Satz gilt direkt, Lösung eindeutig modulo ' + U.T('M = m_1 \\cdots m_k') + '.'
              : R.solvable ? '<span class="warn">Nicht teilerfremd, aber verträglich</span>: lösbar, eindeutig nur modulo des kgV der Moduln.' : '<b class="bad">Unlösbar:</b> mindestens ein Paar widerspricht sich.')));
        }
        if (R.table) {
          const t = R.table;
          parts.push(h('div', { class: 'out' }, U.p(`<b>Konstruktion aus dem Satz</b> mit ${U.T(`M = ${R.sys.map((s) => s.m).join(' \\cdot ')} = ${t.M}`)}, ${U.T('M_i = M / m_i')}, ${U.T('y_i \\equiv M_i^{-1} \\pmod{m_i}')}:`),
            U.grid([
              { head: U.T('i'), cell: (r, i) => i + 1 }, { head: U.T('m_i'), cell: (r) => ns(r.m) }, { head: U.T('a_i'), cell: (r) => ns(r.a) },
              { head: U.T('M_i'), cell: (r) => ns(r.Mi) }, { head: U.T('M_i \\bmod m_i'), cell: (r) => ns(r.Mm) }, { head: U.T('y_i'), cell: (r) => ns(r.y) },
              { head: U.T('a_i M_i y_i'), cell: (r) => ns(r.term) },
            ], t.rows),
            U.p(`Summe ${U.T(`${t.sum} = ${L.bdiv(t.sum, t.M)} \\cdot ${t.M} + ${t.x}`)}, also ${U.T(`x \\equiv ${t.x} \\pmod{${t.M}}`)}.`),
            U.p(`Warum das stimmt: Für ${U.T('j \\ne i')} ist ${U.T('m_j \\mid M_i')}, modulo ${U.T('m_j')} bleibt nur ${U.T('a_j M_j y_j \\equiv a_j \\cdot 1')}.`, 'note')));
        }
        // schrittweise
        const sw = R.stepsw.map((st) => {
          const first = `${U.T(`x = ${st.A} + ${st.M}t`)} in ${U.T(`x \\equiv ${st.a} \\pmod{${st.m}}`)} einsetzen: ${U.T(`${st.M}t \\equiv ${st.a} - ${st.A} \\equiv ${st.rhs} \\pmod{${st.m}}`)}.`;
          if (st.fail) return `${first} <b class="bad">Unlösbar</b>, da ${U.T(`\\operatorname{ggT}(${st.M}, ${st.m}) = ${st.L.d} \\nmid ${st.rhs}`)}.`;
          const L2 = st.L;
          const how = L2.d > 1n ? ` Wegen ${U.T(`d = \\operatorname{ggT}(${st.M}, ${st.m}) = ${L2.d}`)} kürzen: ${U.T(`${L2.a1}t \\equiv ${L2.b1} \\pmod{${L2.m1}}`)}.` : '';
          const inv = L2.m1 > 1n ? ` Mit ${U.T(`${L2.I.ar}^{-1} \\equiv ${L2.I.inv} \\pmod{${L2.m1}}`)} folgt ${U.T(`t \\equiv ${st.t0} \\pmod{${st.tm}}`)}.` : ` Modulo 1 ist ${U.T('t = 0')} möglich.`;
          return `${first}${how}${inv} Also ${U.T(`t = ${st.t0} + ${st.tm}u`)} und ${U.T(`x = ${st.A} + ${st.M} \\cdot ${st.t0} + ${st.newM}u`)}, d. h. ${U.T(`x \\equiv ${st.newA} \\pmod{${st.newM}}`)}.`;
        });
        if (sw.length) parts.push(h('div', null, U.p('<b>Schrittweise einsetzen</b> (geht auch bei nicht teilerfremden Moduln):'), U.steps([`Aus der ersten Kongruenz: ${U.T(`x = ${R.sys[0].a} + ${R.sys[0].m}t`)}.`, ...sw])));
        if (R.solvable) {
          parts.push(h('div', { class: 'out' },
            U.p(`<b class="ok">Lösung:</b> ${U.T(`x \\equiv ${R.x} \\pmod{${R.M}}`)}, also alle ${U.T(`x = ${R.x} + k \\cdot ${R.M}`)}, ${U.T('k \\in \\mathbb Z')}.`),
            U.p(`Probe: ${R.probe.map((s) => U.T(`${R.x} = ${L.bdiv(R.x, s.m)} \\cdot ${s.m} + ${s.r}`) + (s.r === s.a ? ' <span class="ok">✓</span>' : ' <span class="bad">✗</span>')).join(', ')}.`)));
          ctx = `CRT-System: ${R.sys.map((s) => `x ≡ ${s.a0} mod ${s.m}`).join('; ')}\nteilerfremd: ${R.coprime}\nLösung x ≡ ${R.x} mod ${R.M}` +
            (R.table ? `\nTabelle: ${R.table.rows.map((r) => `m=${r.m}, M_i=${r.Mi}, y=${r.y}, Term=${r.term}`).join(' | ')}` : '');
        } else {
          parts.push(U.p('<b class="bad">Das System hat keine Lösung.</b>'));
          ctx = `CRT-System: ${R.sys.map((s) => `x ≡ ${s.a0} mod ${s.m}`).join('; ')}\nunlösbar; Paare: ${R.pairs.map((p) => `ggT=${p.d}, Differenz=${p.diff}, ok=${p.ok}`).join(' | ')}`;
        }
        out.replaceChildren(...parts);
      }
      ta.addEventListener('input', render);
      const pr = practice(U, 'Übung: System lösen', () => {
        const pool = [3, 4, 5, 7, 8, 9, 11, 13];
        let ms; do { ms = [pick(pool), pick(pool), ...(Math.random() < 0.5 ? [pick(pool)] : [])]; } while (ms.some((a, i) => ms.some((b, j) => i < j && L.bgcd(BigInt(a), BigInt(b)) !== 1n)));
        const sys = ms.map((m) => ({ a: BigInt(randInt(0, m - 1)), m: BigInt(m) }));
        const R = L.crt(sys);
        return {
          html: `Löse ${U.T(sys.map((s) => `x \\equiv ${s.a} \\pmod{${s.m}}`).join(',\\ '))}. Gib ${U.T('x')} mit ${U.T(`0 \\le x < ${R.M}`)} an.`, label: 'x',
          check(v) {
            const x = L.parseBig(v, 'Antwort');
            const ok = sys.every((s) => L.bmod(x - s.a, s.m) === 0n);
            return { html: ok ? `<b class="ok">Richtig:</b> ${U.T(`x \\equiv ${R.x} \\pmod{${R.M}}`)}.` : `<b class="bad">Nicht ganz.</b> ${sys.filter((s) => L.bmod(x - s.a, s.m) !== 0n).map((s) => U.T(`${x} \\bmod ${s.m} = ${L.bmod(x, s.m)} \\ne ${s.a}`)).join(', ')}. Richtig: ${U.T(`x = ${R.x}`)}. „Übernehmen“ zeigt den Rechenweg.`,
              extra: U.btn('Oben übernehmen', () => { ta.value = sys.map((s) => `x ≡ ${s.a} mod ${s.m}`).join('\n'); render(); }, 'ghost') };
          },
        };
      });
      root.append(
        U.field('Kongruenzen (eine pro Zeile: x ≡ a mod m)', ta, true),
        U.exRow([['Beispiel 4 (4, 5, 7)', 'x ≡ 1 mod 4\nx ≡ 2 mod 5\nx ≡ 3 mod 7'], ['zwei Kongruenzen', 'x ≡ 2 mod 3\nx ≡ 3 mod 5'],
          ['nicht teilerfremd, lösbar', 'x ≡ 3 mod 6\nx ≡ 5 mod 8'], ['unlösbar', 'x ≡ 0 mod 2\nx ≡ 1 mod 4'], ['drei, nicht teilerfremd', 'x ≡ 1 mod 6\nx ≡ 3 mod 10\nx ≡ 13 mod 15']], (v) => { ta.value = v; render(); }),
        out,
        h('div', { class: 'row' }, U.askBtn(() => ctx, 'Erklär mir die Lösung dieses Kongruenzsystems mit dem Chinesischen Restsatz Schritt für Schritt.'), pr.button),
        pr.box);
      render();
    },
  });

  // ---------------------------------------------------------------------
  // 3 · Euler φ, Potenzen modulo m, RSA
  // ---------------------------------------------------------------------
  const factTex = (f) => (f.length ? f.map(({ p, e }) => (e > 1 ? `${p}^{${e}}` : `${p}`)).join(' \\cdot ') : '1');
  function powGrid(U, P) {
    return U.grid([
      { head: U.T('i'), cell: (r) => r.i },
      { head: U.T('e_i'), cell: (r) => (r.bit ? '<b>1</b>' : '0') },
      { head: U.T(`${P.a}^{2^i} \\bmod ${P.m}`), cell: (r) => ns(r.pow) },
      { head: 'Zwischenergebnis', cell: (r) => (r.bit ? `${ns(r.before)} · ${ns(r.pow)} ≡ <b>${ns(r.acc)}</b>` : `<span class="muted">${ns(r.acc)}</span>`) },
    ], P.rows, (r) => (r.bit ? 'hl' : ''));
  }
  const powText = (P) => `${P.a}^${P.e} mod ${P.m}, e binär ${P.bits}: ` + P.rows.map((r) => `i=${r.i} Bit ${r.bit ? 1 : 0} Potenz ${r.pow} → ${r.acc}`).join('; ') + ` ⇒ ${P.result}`;
  BB.tool('adm-phi-rsa', {
    title: 'Euler φ, Potenzen mod m, RSA-Spielplatz',
    blurb: 'Primfaktorzerlegung und φ(n), schnelles Potenzieren als Square-and-Multiply-Tabelle, RSA mit kleinen p, q: Schlüssel, Ver- und Entschlüsseln, Probe e·d ≡ 1.',
    sections: ['adm-1'],
    mount(root, api) {
      const U = ui(api), { h } = U;
      const ctx = { phi: '', pow: '', rsa: '' };
      // --- φ ---
      const iN = U.num('adm-phi-n', 360, 9), oPhi = h('div', { class: 'tool', style: { gap: '10px' } });
      function rPhi() {
        try {
          const n = L.parseBig(iN.value, 'n');
          if (n < 1n) throw new Error('n muss mindestens 1 sein.');
          const P = L.phi(n);
          const prod = P.f.length ? `${n} \\cdot ${P.f.map(({ p }) => `\\frac{${p - 1n}}{${p}}`).join(' \\cdot ')}` : '1';
          const pe = P.f.map(({ p, e }) => (e > 1 ? `(${p}^{${e}} - ${p}^{${e - 1}})` : `(${p} - 1)`)).join(' \\cdot ');
          const units = n <= 60n ? Array.from({ length: Number(n) }, (_, i) => BigInt(i + 1)).filter((a) => L.bgcd(a, n) === 1n && (a < n || n === 1n)) : null;
          oPhi.replaceChildren(h('div', { class: 'out' },
            U.p(n === 1n ? `${U.T('1')} hat keine Primfaktoren; ${U.T('\\varphi(1) = 1')}.` : `${U.T(`${n} = ${factTex(P.f)}`)}${P.f.length === 1 && P.f[0].e === 1 ? ' <span class="pill">prim</span>' : ''}`),
            n > 1n ? U.p(U.T(`\\varphi(${n}) = ${prod} = ${P.phi}`, true)) : null,
            n > 1n ? U.p(`Gleichwertig über ${U.T('\\varphi(p^e) = p^e - p^{e-1}')} und Multiplikativität: ${U.T(`\\varphi(${n}) = ${pe} = ${P.phi}`)}.`) : null,
            units ? U.p(`${U.T(`\\mathbb Z_{${n}}^*`)} = {${units.join(', ')}} hat ${units.length} Elemente.`, 'note') : null));
          ctx.phi = `n = ${n} = ${P.f.map(({ p, e }) => `${p}^${e}`).join('·')}, φ(n) = ${P.phi}`;
        } catch (e) { oPhi.replaceChildren(U.bad(e.message)); ctx.phi = ''; }
      }
      iN.addEventListener('input', rPhi);
      // --- Potenzen ---
      const pa = U.num('adm-pow-a', 3), pe = U.num('adm-pow-e', 100), pm = U.num('adm-pow-m', 7), oPow = h('div', { class: 'tool', style: { gap: '10px' } });
      function rPow() {
        try {
          const a = L.parseBig(pa.value, 'a'), e = L.parseBig(pe.value, 'e'), m = L.parseBig(pm.value, 'm');
          if (m < 2n) throw new Error('Wähle m ≥ 2.');
          if (e < 0n) throw new Error('Der Exponent muss ≥ 0 sein.');
          if (e.toString(2).length > 64) throw new Error('Exponent zu groß für die Tabelle (höchstens 64 Bit).');
          const P = L.powMod(a, e, m);
          let euler = null;
          if (m <= 10n ** 12n && L.bgcd(a, m) === 1n) {
            const ph = L.phi(m).phi;
            if (e >= ph) { const r = e % ph; euler = `Kontrolle mit Euler: ${U.T(`\\operatorname{ggT}(${a}, ${m}) = 1`)} und ${U.T(`\\varphi(${m}) = ${ph}`)}, also Exponent modulo ${U.T(String(ph))} reduzieren: ${U.T(`${e} = ${e / ph} \\cdot ${ph} + ${r}`)} und ${U.T(`${a}^{${e}} \\equiv ${a}^{${r}} \\equiv ${L.powMod(a, r, m).result} \\pmod{${m}}`)}.`; }
          }
          oPow.replaceChildren(h('div', { class: 'out' }, powGrid(U, P)),
            h('div', { class: 'out' }, U.p(`<b>${U.T(`${a}^{${e}} \\equiv ${P.result} \\pmod{${m}}`)}</b> mit ${P.mults} Multiplikationen (statt ${e > 0n ? ns(e - 1n) : '0'}).`), euler ? U.p(euler) : null),
            U.steps([`Exponent binär: ${U.T(`${e} = (${P.bits})_2`)}.`,
              `Spalte 3: wiederholt quadrieren, ${U.T(`${a}^{2^{i+1}} = \\bigl(${a}^{2^i}\\bigr)^2`)}, nach jedem Schritt modulo ${U.T(String(m))} reduzieren.`,
              `Nur in den Zeilen mit ${U.T('e_i = 1')} wird das Zwischenergebnis mit der Potenz multipliziert; ${U.T(`${a}^{${e}} = \\prod_{e_i = 1} ${a}^{2^i}`)}.`]));
          ctx.pow = powText(P);
        } catch (e) { oPow.replaceChildren(U.bad(e.message)); ctx.pow = ''; }
      }
      for (const el of [pa, pe, pm]) el.addEventListener('input', rPow);
      // --- RSA ---
      const rp = U.num('adm-rsa-p', 11), rq = U.num('adm-rsa-q', 13), re = U.num('adm-rsa-e', 7), rm = U.num('adm-rsa-m', 9), oRsa = h('div', { class: 'tool', style: { gap: '10px' } });
      function rRsa() {
        try {
          const p = L.parseBig(rp.value, 'p'), q = L.parseBig(rq.value, 'q'), e = L.parseBig(re.value, 'e'), m = L.parseBig(rm.value, 'Nachricht m');
          const K = L.rsaKeys(p, q, e);
          if (!K.ok) { oRsa.replaceChildren(...K.errs.map((x) => U.bad(x)), K.phi > 2n && L.suggestE(K.phi) && K.errs.every((x) => x.startsWith('ggT') || x.startsWith('e ')) ? U.p(`Vorschlag: ${U.T(`e = ${L.suggestE(K.phi)}`)}.`, 'note') : null); ctx.rsa = K.errs.join(' '); return; }
          if (m < 0n || m >= K.n) throw new Error(`Die Nachricht muss 0 ≤ m < n = ${K.n} erfüllen.`);
          const C = L.powMod(m, e, K.n), D = L.powMod(C.result, K.d, K.n);
          oRsa.replaceChildren(
            h('div', { class: 'out' },
              U.p(`${U.T(`n = ${p} \\cdot ${q} = ${K.n}`)}, ${U.T(`\\varphi(n) = (${p} - 1)(${q} - 1) = ${K.phi}`)}, ${U.T(`\\operatorname{ggT}(${e}, ${K.phi}) = 1`)} <span class="ok">✓</span>.`),
              U.p(`Öffentlich ${U.T(`(n, e) = (${K.n}, ${e})`)}, geheim ${U.T(`d = ${K.d}`)}. Probe: ${U.T(`e \\cdot d = ${e} \\cdot ${K.d} = ${e * K.d} = ${K.k} \\cdot ${K.phi} + 1`)}, also ${U.T(`e d \\equiv ${K.check} \\pmod{\\varphi(n)}`)} <span class="ok">✓</span>.`)),
            h('div', { class: 'out' }, U.p(`${U.T('d \\equiv e^{-1} \\pmod{\\varphi(n)}')} mit dem erweiterten Euklid (${U.T(`r_0 = ${K.phi}`)}, ${U.T(`r_1 = ${e % K.phi}`)}):`, 'muted'), euclidGrid(U, K.I.E),
              U.p(`${U.T(`t = ${K.I.t}`)}, also ${U.T(`d \\equiv ${K.I.t} \\equiv ${K.d} \\pmod{${K.phi}}`)}.`)),
            h('div', { class: 'out' }, U.p(`<b>Verschlüsseln:</b> ${U.T(`c = m^e \\bmod n = ${m}^{${e}} \\bmod ${K.n} = ${C.result}`)}`), powGrid(U, C)),
            h('div', { class: 'out' }, U.p(`<b>Entschlüsseln:</b> ${U.T(`c^d \\bmod n = ${C.result}^{${K.d}} \\bmod ${K.n} = ${D.result}`)} ${D.result === m ? '<span class="ok">✓ = m</span>' : '<span class="bad">≠ m</span>'}`), powGrid(U, D)),
            U.p(`Korrekt nach dem Satz, weil ${U.T('ed = 1 + k\\varphi(n)')} und Fermat modulo ${U.T('p')} und ${U.T('q')} gilt (dann Chinesischer Restsatz). In der Praxis sind ${U.T('p, q')} mehrere hundert Stellen lang.`, 'note'));
          ctx.rsa = `RSA p=${p}, q=${q}, n=${K.n}, φ=${K.phi}, e=${e}, d=${K.d} (e·d=${e * K.d}=${K.k}·φ+1)\nVerschlüsseln: ${powText(C)}\nEntschlüsseln: ${powText(D)}`;
        } catch (e) { oRsa.replaceChildren(U.bad(e.message)); ctx.rsa = ''; }
      }
      for (const el of [rp, rq, re, rm]) el.addEventListener('input', rRsa);
      const sugg = U.btn('e vorschlagen', () => {
        try { const ph = (L.parseBig(rp.value, 'p') - 1n) * (L.parseBig(rq.value, 'q') - 1n); const e = L.suggestE(ph); if (e) { re.value = String(e); rRsa(); } } catch (e) { /* Eingabefehler zeigt rRsa */ }
      }, 'ghost');
      const pr = practice(U, 'Übung: φ(n) berechnen', () => {
        const n = BigInt(randInt(20, 400)), P = L.phi(n);
        return { html: `Berechne ${U.T(`\\varphi(${n})`)}.`, label: 'φ(n)',
          check(v) { const x = L.parseBig(v, 'Antwort'); const ok = x === P.phi;
            return { html: (ok ? '<b class="ok">Richtig.</b> ' : `<b class="bad">Nicht ganz.</b> Richtig ist ${U.T(String(P.phi))}. `) + U.T(`${n} = ${factTex(P.f)},\\ \\varphi(${n}) = ${n}${P.f.map(({ p }) => ` \\cdot \\frac{${p - 1n}}{${p}}`).join('')} = ${P.phi}`) }; } };
      });
      root.append(
        U.sub('Primfaktorzerlegung und φ(n)'), h('div', { class: 'row' }, U.field('n', iN), U.exRow([['360', 360], ['143', 143], ['97', 97], ['1024', 1024]], (v) => { iN.value = v; rPhi(); })), oPhi,
        U.sub('Schnelles Potenzieren (Square and Multiply)'),
        h('div', { class: 'row' }, U.field('a', pa), U.field('Exponent e', pe), U.field('m', pm),
          U.exRow([['3¹⁰⁰ mod 7', [3, 100, 7]], ['2¹⁰⁰⁰ mod 13', [2, 1000, 13]], ['9⁷ mod 143', [9, 7, 143]]], (v) => { [pa.value, pe.value, pm.value] = v; rPow(); })), oPow,
        U.sub('RSA-Spielplatz'),
        h('div', { class: 'row' }, U.field('p', rp), U.field('q', rq), U.field('e', re), U.field('Nachricht m', rm), sugg,
          U.exRow([['Beispiel 6', [11, 13, 7, 9]], ['p = 61, q = 53', [61, 53, 17, 65]]], (v) => { [rp.value, rq.value, re.value, rm.value] = v; rRsa(); })), oRsa,
        h('div', { class: 'row' }, U.askBtn(() => [ctx.phi, ctx.pow, ctx.rsa].filter(Boolean).join('\n\n'), 'Erklär mir diese Rechnungen (φ, Square and Multiply, RSA) Schritt für Schritt.'), pr.button), pr.box);
      rPhi(); rPow(); rRsa();
    },
  });

  // ---------------------------------------------------------------------
  // 4 · Kombinatorik-Rechner
  // ---------------------------------------------------------------------
  const SEL_INFO = {
    'var-rep': { tex: (n, k) => `${n}^{${k}}`, gen: 'n^k', model: (T) => `Funktionen ${T('\\{1, \\dots, k\\} \\to \\{1, \\dots, n\\}')}: für jede der ${T('k')} Stellen unabhängig ${T('n')} Möglichkeiten (Produktregel).`, ex: (n, k) => `${k}-stellige Codes aus ${n} Zeichen`, show: (t) => `(${t.join(', ')})` },
    var: { tex: (n, k) => `${n}^{\\underline{${k}}} = \\frac{${n}!}{(${n} - ${k})!}`, gen: 'n^{\\underline k} = \\dfrac{n!}{(n-k)!}', model: (T) => `injektive Funktionen: für die 1. Stelle ${T('n')}, für die 2. noch ${T('n - 1')}, …, für die ${T('k')}-te noch ${T('n - k + 1')} Möglichkeiten (Produktregel).`, ex: (n, k) => `die Plätze 1 bis ${k} unter ${n} Läufern`, show: (t) => `(${t.join(', ')})` },
    comb: { tex: (n, k) => `\\binom{${n}}{${k}} = \\frac{${n}!}{${k}!\\,(${n} - ${k})!}`, gen: '\\dbinom nk = \\dfrac{n!}{k!\\,(n-k)!}', model: (T) => `${T('k')}-elementige Teilmengen: jede ungeordnete Auswahl entspricht genau ${T('k!')} geordneten, also ${T('n^{\\underline k} / k!')}.`, ex: (n, k) => `${k} gleiche Preise unter ${n} Personen`, show: (t) => `{${t.join(', ')}}` },
    'comb-rep': { tex: (n, k) => `\\binom{${n} + ${k} - 1}{${k}}`, gen: '\\dbinom{n+k-1}{k}', model: (T) => `${T('k')}-Multimengen aus ${T('n')} Sorten; Sterne und Striche: ${T('k')} Sterne und ${T('n - 1')} Striche auf ${T('n + k - 1')} Plätzen.`, ex: (n, k) => `${k} Kugeln Eis aus ${n} Sorten (Sorten dürfen sich wiederholen)`, show: (t) => `{${t.join(', ')}}` },
  };
  BB.tool('adm-kombinatorik', {
    title: 'Kombinatorik-Rechner',
    blurb: 'Die vier Grundaufgaben mit Formel, Zahl und aufgelisteten Fällen; Binomialkoeffizient mit Pascal-Dreieck; Inklusion-Exklusion; Stirling-Zahlen 2. Art. Mit Übungsmodus.',
    sections: ['adm-4'],
    mount(root, api) {
      const U = ui(api), { h } = U;
      const ctx = { sel: '', bin: '', ie: '', st: '' };
      // --- vier Grundaufgaben ---
      const sOrd = U.select('adm-ko-reihenfolge', [['1', 'mit Reihenfolge'], ['0', 'ohne Reihenfolge']], '1');
      const sRep = U.select('adm-ko-wiederholung', [['0', 'ohne Wiederholung'], ['1', 'mit Wiederholung']], '0');
      const iN = U.num('adm-ko-n', 4, 5), iK = U.num('adm-ko-k', 2, 5), oSel = h('div', { class: 'tool', style: { gap: '10px' } });
      const kindOf = () => (sOrd.value === '1' ? (sRep.value === '1' ? 'var-rep' : 'var') : (sRep.value === '1' ? 'comb-rep' : 'comb'));
      function rSel() {
        try {
          const n = Number(L.parseBig(iN.value, 'n')), k = Number(L.parseBig(iK.value, 'k'));
          if (n < 0 || k < 0) throw new Error('n und k müssen ≥ 0 sein.');
          if (n > 2000 || k > 2000) throw new Error('Höchstens 2000 für n und k.');
          const kind = kindOf(), I = SEL_INFO[kind], cnt = L.countSel(kind, n, k);
          const big = cnt.toString().length > 60 ? `${cnt.toString().slice(0, 20)}… (${cnt.toString().length} Stellen)` : ns(cnt);
          const parts = [h('div', { class: 'out' },
            U.p(`<b>${L.SEL[kind].name}</b>: Auswahl von ${U.T('k')} aus ${U.T('n')} ${sOrd.value === '1' ? 'mit' : 'ohne'} Reihenfolge, ${sRep.value === '1' ? 'mit' : 'ohne'} Wiederholung. Formel ${U.T(I.gen)}.`),
            U.p(U.T(`${I.tex(n, k)} = ${big.includes('…') ? '\\text{' + big + '}' : cnt}`, true)),
            U.p(`Warum: ${I.model(U.T)} Beispiel: ${I.ex(n, k)}.`))];
          if (kind === 'var' && k > n) parts.push(U.p(`Für ${U.T('k > n')} gibt es keine Auswahl ohne Wiederholung (Schubfachprinzip).`, 'note'));
          if (n <= 12 && k <= 10 && cnt <= 200000n) {
            const En = L.enumerateSel(kind, n, k, 30);
            const items = En.list.map((t) => I.show(t.map((i) => i + 1)));
            parts.push(h('div', { class: 'out' },
              U.p(`Aufgelistet aus {${Array.from({ length: n }, (_, i) => i + 1).join(', ')}}${En.complete ? ` (alle ${En.total})` : ` (die ersten 30 von ${En.total})`}${kind === 'comb-rep' ? ', als Multimengen' : ''}:`, 'muted'),
              h('div', { class: 'mono', style: { display: 'flex', flexWrap: 'wrap', gap: '4px 14px', fontSize: '13.5px' } }, items.map((s) => h('span', null, s)), En.complete ? null : h('span', null, '…')),
              U.p(`Kontrolle durch Aufzählen: ${En.total} ${BigInt(En.total) === cnt ? '<span class="ok">= Formel ✓</span>' : '<span class="bad">≠ Formel</span>'}`, 'note')));
          }
          oSel.replaceChildren(...parts);
          ctx.sel = `${L.SEL[kind].name}, n=${n}, k=${k}: Anzahl ${cnt}`;
        } catch (e) { oSel.replaceChildren(U.bad(e.message)); ctx.sel = ''; }
      }
      for (const el of [sOrd, sRep]) el.addEventListener('change', rSel);
      for (const el of [iN, iK]) el.addEventListener('input', rSel);
      // --- Binomialkoeffizient + Pascal ---
      const bN = U.num('adm-bin-n', 5, 5), bK = U.num('adm-bin-k', 2, 5), oBin = h('div', { class: 'tool', style: { gap: '10px' } });
      function rBin() {
        try {
          const n = Number(L.parseBig(bN.value, 'n')), k = Number(L.parseBig(bK.value, 'k'));
          if (n < 0 || k < 0 || k > n) throw new Error('Es muss 0 ≤ k ≤ n gelten.');
          if (n > 500) throw new Error('Höchstens n = 500.');
          const c = L.binom(n, k);
          const N = Math.min(Math.max(n, 5), 16), rows = L.pascal(N);
          const hl = (r, j) => (r === n && j === k ? 'hl' : n >= 1 && r === n - 1 && (j === k || j === k - 1) ? 'hl' : null);
          const tbl = h('table', { class: 'grid' }, h('tbody', null, rows.map((row, r) => h('tr', null, h('th', null, `n=${r}`),
            Array.from({ length: N + 1 }, (_, j) => h('td', { class: j <= r ? hl(r, j) : null, style: j <= r && r === n && j === k ? { fontWeight: '700' } : null }, j <= r ? String(row[j]) : ''))))));
          oBin.replaceChildren(h('div', { class: 'out' },
            U.p(U.T(`\\binom{${n}}{${k}} = \\frac{${n}!}{${k}!\\,${n - k}!} = ${c}`, true)),
            n >= 1 && k >= 1 && k <= n - 1 ? U.p(`Pascal: ${U.T(`\\binom{${n}}{${k}} = \\binom{${n - 1}}{${k - 1}} + \\binom{${n - 1}}{${k}} = ${L.binom(n - 1, k - 1)} + ${L.binom(n - 1, k)}`)} (markiert). Symmetrie: ${U.T(`\\binom{${n}}{${k}} = \\binom{${n}}{${n - k}}`)}.`) : null),
            n <= 16 ? h('div', { class: 'out' }, tbl) : U.p('Das Dreieck wird bis n = 16 gezeichnet.', 'note'));
          ctx.bin = `binom(${n}, ${k}) = ${c}`;
        } catch (e) { oBin.replaceChildren(U.bad(e.message)); ctx.bin = ''; }
      }
      for (const el of [bN, bK]) el.addEventListener('input', rBin);
      // --- Inklusion-Exklusion ---
      const ieMode = U.select('adm-ie-modus', [['div', 'Teilbarkeit in {1, …, N}'], ['set', 'Mengengrößen eingeben']], 'div');
      const ieN = U.num('adm-ie-n', 1000, 7), ieD = U.input('adm-ie-d', '2, 3, 5', { style: { width: '9em' } });
      const ieSets = U.input('adm-ie-sets', '|A|=20, |B|=15, |C|=12, |AB|=5, |AC|=4, |BC|=3, |ABC|=1', { style: { width: '100%' } });
      const fN = U.field('N', ieN), fD = U.field('Teiler (2–3)', ieD), fS = U.field('Größen (|A|, |B|, |C|, Schnitte |AB| usw.)', ieSets, true);
      const oIE = h('div', { class: 'tool', style: { gap: '10px' } });
      function rIE() {
        const div = ieMode.value === 'div';
        fN.hidden = fD.hidden = !div; fS.hidden = div;
        try {
          const names = ['A', 'B', 'C'];
          let r, size, label, brute = null, setTex;
          if (div) {
            const N = L.parseBig(ieN.value, 'N');
            const ds = ieD.value.split(/[\s,;]+/).filter(Boolean).map((s) => L.parseBig(s, 'Teiler'));
            if (ds.length < 2 || ds.length > 3) throw new Error('Gib 2 oder 3 Teiler an.');
            if (ds.some((d) => d < 1n)) throw new Error('Teiler müssen ≥ 1 sein.');
            if (N < 1n || N > 10n ** 15n) throw new Error('1 ≤ N ≤ 10^15.');
            r = ds.length;
            const lcmOf = (mask) => ds.reduce((p, d, i) => (mask >> i & 1 ? L.blcm(p, d) : p), 1n);
            size = (mask) => N / lcmOf(mask);
            label = (mask) => `\\lfloor ${N}/${lcmOf(mask)} \\rfloor`;
            setTex = (mask) => names.filter((_, i) => mask >> i & 1).map((x, i) => `A_{${ds[names.indexOf(x)]}}`).join(' \\cap ');
            if (N <= 1000000n) { let c = 0n; for (let x = 1n; x <= N; x++) if (ds.some((d) => x % d === 0n)) c++; brute = c; }
            ctx.ie = `Inklusion-Exklusion: Zahlen in 1..${N}, die durch ${ds.join(', ')} teilbar sind`;
          } else {
            const vals = {};
            for (const m of ieSets.value.matchAll(/\|?\s*([ABC]{1,3})\s*\|?\s*=\s*([−-]?\d+)/gi)) vals[[...m[1].toUpperCase()].sort().join('')] = L.parseBig(m[2], '|' + m[1] + '|');
            r = vals.C != null ? 3 : 2;
            const key = (mask) => names.filter((_, i) => mask >> i & 1).join('');
            for (let mask = 1; mask < 1 << r; mask++) if (vals[key(mask)] == null) throw new Error(`Es fehlt |${key(mask)}|${key(mask).length > 1 ? ' (Schnitt)' : ''}.`);
            size = (mask) => vals[key(mask)];
            label = (mask) => String(vals[key(mask)]);
            setTex = (mask) => names.filter((_, i) => mask >> i & 1).join(' \\cap ');
            for (let mask = 1; mask < 1 << r; mask++) for (let sub = 1; sub < 1 << r; sub++) if ((sub & mask) === sub && sub !== mask && vals[key(mask)] > vals[key(sub)]) throw new Error(`Unmöglich: |${key(mask)}| = ${vals[key(mask)]} ist größer als |${key(sub)}| = ${vals[key(sub)]}.`);
            ctx.ie = `Inklusion-Exklusion mit ${Object.entries(vals).map(([k, v]) => `|${k}|=${v}`).join(', ')}`;
          }
          const R = L.inclExcl(r, size);
          const terms = R.groups.map((g) => g.items.map((x, i) => `${i === 0 && g.j === 1 ? '' : g.sign > 0n ? '+ ' : '- '}${x.val}`).join(' ')).join(' ');
          const unionTex = Array.from({ length: r }, (_, i) => setTex(1 << i)).join(' \\cup ');
          oIE.replaceChildren(h('div', { class: 'out' },
            U.grid([{ head: 'Menge', cell: (x) => U.T(setTex(x.mask)) }, { head: 'Größe', cell: (x) => U.T(label(x.mask)) + (div ? ` = ${x.val}` : '') }, { head: 'Vorzeichen', cell: (x) => (x.sign > 0n ? '+' : '−') }],
              R.groups.flatMap((g) => g.items.map((x) => ({ ...x, sign: g.sign })))),
            U.p(U.T(`\\lvert ${unionTex} \\rvert = ${terms} = ${R.total}`, true)),
            brute != null ? U.p(`Kontrolle durch Durchzählen: ${brute} ${brute === R.total ? '<span class="ok">✓</span>' : '<span class="bad">✗</span>'}. Durch keinen der Teiler teilbar: ${L.parseBig(ieN.value, 'N') - R.total}.`, 'note') : null),
          U.steps([`Satz: Einzelmengen addieren, Zweierschnitte abziehen${r === 3 ? ', den Dreierschnitt wieder addieren' : ''}. Jedes Element der Vereinigung, das in genau ${U.T('m')} Mengen liegt, wird ${U.T('\\sum_{j \\ge 1} (-1)^{j+1}\\binom mj = 1')}-mal gezählt.`,
            div ? `Die durch ${U.T('d')} und ${U.T('e')} teilbaren Zahlen sind genau die durch ${U.T('\\operatorname{kgV}(d, e)')} teilbaren; davon gibt es ${U.T('\\lfloor N / \\operatorname{kgV}(d,e) \\rfloor')}.` : null]));
          ctx.ie += ` → ${terms} = ${R.total}`;
        } catch (e) { oIE.replaceChildren(U.bad(e.message)); ctx.ie = ''; }
      }
      ieMode.addEventListener('change', rIE);
      for (const el of [ieN, ieD, ieSets]) el.addEventListener('input', rIE);
      // --- Stirling ---
      const sN = U.num('adm-st-n', 4, 5), sK = U.num('adm-st-k', 2, 5), oSt = h('div', { class: 'tool', style: { gap: '10px' } });
      function rSt() {
        try {
          const n = Number(L.parseBig(sN.value, 'n')), k = Number(L.parseBig(sK.value, 'k'));
          if (n < 1 || n > 12 || k < 1 || k > n) throw new Error('Es muss 1 ≤ k ≤ n ≤ 12 gelten.');
          const N = Math.max(n, 6), S = L.stirling2(N);
          const bell = S.map((row) => row.reduce((a, b) => a + b, 0n));
          const tbl = U.grid([{ head: U.T('n \\backslash k'), cell: (r) => r }, ...Array.from({ length: N }, (_, j) => ({
            head: String(j + 1), cell: (r) => (j + 1 <= r ? String(S[r][j + 1]) : ''),
            cls: (r) => (r === n && j + 1 === k ? 'hl' : r === n - 1 && (j + 1 === k || j + 1 === k - 1) ? 'hl' : null) })), { head: U.T('B_n'), cell: (r) => String(bell[r]) }],
          Array.from({ length: N }, (_, i) => i + 1));
          const P = n <= 7 ? L.setPartitions(n, k, 30) : null;
          oSt.replaceChildren(h('div', { class: 'out' }, tbl),
            h('div', { class: 'out' },
              U.p(`${U.T(`S(${n}, ${k}) = ${S[n][k]}`)}${n > 1 && k > 1 ? `: ${U.T(`S(${n}, ${k}) = S(${n - 1}, ${k - 1}) + ${k} \\cdot S(${n - 1}, ${k}) = ${S[n - 1][k - 1]} + ${k} \\cdot ${S[n - 1][k] || 0n}`)}` : ''}. Element ${U.T(String(n))} bildet einen eigenen Block oder kommt in einen der ${U.T(String(k))} Blöcke.`),
              U.p(`Surjektionen einer ${n}-Menge auf eine ${k}-Menge: ${U.T(`${k}! \\cdot S(${n}, ${k}) = ${L.fact(k) * S[n][k]}`)}. Bell-Zahl ${U.T(`B_{${n}} = ${bell[n]}`)} (alle Äquivalenzrelationen).`),
              P ? U.p(`Die Partitionen${P.total > 30 ? ' (die ersten 30)' : ''}: ` + P.list.map((bl) => bl.map((b) => `{${b.join('')}}`).join('')).join(', '), 'mono') : null));
          ctx.st = `S(${n},${k}) = ${S[n][k]}, Bell ${bell[n]}`;
        } catch (e) { oSt.replaceChildren(U.bad(e.message)); ctx.st = ''; }
      }
      for (const el of [sN, sK]) el.addEventListener('input', rSt);
      const pr = practice(U, 'Übung: Anzahl bestimmen', () => {
        const kind = pick(Object.keys(L.SEL)), n = randInt(3, 10), k = randInt(2, Math.min(n, 5)), cnt = L.countSel(kind, n, k);
        return { html: `Wie viele Möglichkeiten gibt es für ${SEL_INFO[kind].ex(n, k)}?`, label: 'Anzahl',
          check(v) { const x = L.parseBig(v, 'Antwort'); const ok = x === cnt;
            return { html: `${ok ? '<b class="ok">Richtig.</b>' : `<b class="bad">Nicht ganz.</b> Richtig ist ${cnt}.`} Das ist eine ${L.SEL[kind].name}: ${U.T(`${SEL_INFO[kind].tex(n, k)} = ${cnt}`)}.` }; } };
      });
      root.append(
        U.sub('Die vier Grundaufgaben'),
        h('div', { class: 'row' }, U.field('Reihenfolge', sOrd), U.field('Wiederholung', sRep), U.field('n (Vorrat)', iN), U.field('k (Auswahl)', iK),
          U.exRow([['10 Läufer, Podest', ['1', '0', 10, 3]], ['Eis: 3 aus 10 Sorten', ['0', '1', 10, 3]], ['Lotto 6 aus 45', ['0', '0', 45, 6]]], (v) => { [sOrd.value, sRep.value, iN.value, iK.value] = v; rSel(); })), oSel,
        U.sub('Binomialkoeffizient und Pascal-Dreieck'), h('div', { class: 'row' }, U.field('n', bN), U.field('k', bK)), oBin,
        U.sub('Inklusion-Exklusion'), h('div', { class: 'row' }, U.field('Art', ieMode), fN, fD, fS), oIE,
        U.sub('Stirling-Zahlen 2. Art'), h('div', { class: 'row' }, U.field('n', sN), U.field('k', sK)), oSt,
        h('div', { class: 'row' }, U.askBtn(() => [ctx.sel, ctx.bin, ctx.ie, ctx.st].filter(Boolean).join('\n'), 'Erklär mir diese Zählungen: Welche Formel passt warum, und wie hängt sie mit dem Stoff zusammen?'), pr.button), pr.box);
      rSel(); rBin(); rIE(); rSt();
    },
  });

  // ---------------------------------------------------------------------
  // 5 · Differenzengleichungs-Löser
  // ---------------------------------------------------------------------
  /** Summe c_i·t_i als TeX (Brüche), Einsen und Nullen werden gekürzt. */
  function sumTex(items) {
    let s = '';
    for (const { c, t } of items) {
      if (L.qzero(c)) continue;
      const neg = c.n < 0n, ac = neg ? L.qneg(c) : c;
      const coef = t && L.qeq(ac, L.Q(1)) ? '' : L.qtex(ac) + (t ? ' ' : '');
      s += (s ? (neg ? ' - ' : ' + ') : neg ? '-' : '') + coef + (t || '');
    }
    return s || '0';
  }
  const powTexQ = (q, v) => (q.d === 1n && q.n >= 0n ? `${q.n}^{${v}}` : `\\left(${L.qtex(q)}\\right)^{${v}}`);
  const polyTexQ = (P, v) => sumTex(P.map((c, i) => ({ c, t: i === 0 ? '' : i === 1 ? v : `${v}^{${i}}` })).reverse());
  const xIdx = (j) => (j === 0 ? 'x_n' : `x_{n+${j}}`);
  function sTex(s) {
    if (!s) return '0';
    const P = L.ptrim(L.QF, s.P), poly = polyTexQ(P, 'n');
    if (L.qeq(s.q, L.Q(1))) return poly;
    const wrap = P.filter((c) => !L.qzero(c)).length > 1 ? `\\left(${poly}\\right)` : poly === '1' ? '' : poly === '-1' ? '-' : poly + ' \\cdot ';
    return wrap + powTexQ(s.q, 'n');
  }
  BB.tool('adm-rekursion', {
    title: 'Differenzengleichungs-Löser',
    blurb: 'Lineare Rekursion mit konstanten Koeffizienten (Ordnung 1–3, homogen oder mit Störglied): charakteristische Gleichung, Nullstellen, Ansatz, Konstanten exakt, Kontrolle gegen die ersten 10 Glieder.',
    sections: ['adm-5'],
    mount(root, api) {
      const U = ui(api), { h } = U;
      const iC = U.input('adm-rek-koeff', '5, -6', { style: { width: '9em' } }), iX = U.input('adm-rek-anfang', '1, 4', { style: { width: '9em' } });
      const sT = U.select('adm-rek-stoer', [['0', 'keins (homogen)'], ['const', 'Konstante c'], ['poly', 'Polynom αn² + βn + γ'], ['exp', 'c · qⁿ']], '0');
      const pA = U.num('adm-rek-alpha', 0, 4), pB = U.num('adm-rek-beta', 0, 4), pG = U.num('adm-rek-gamma', 1, 4), pQ = U.num('adm-rek-q', 2, 4);
      const fA = U.field('α', pA), fB = U.field('β', pB), fG = U.field('γ bzw. c', pG), fQ = U.field('q', pQ);
      const out = h('div', { class: 'tool', style: { gap: '12px' } });
      let ctx = '';
      function layout() { const t = sT.value; fA.hidden = fB.hidden = t !== 'poly'; fG.hidden = t === '0'; fQ.hidden = t !== 'exp'; }
      function render() {
        layout();
        let R;
        try {
          const c = iC.value.split(/[,;\s]+/).filter(Boolean).map((x, i) => L.qparse(x, `Koeffizient c_${i + 1}`));
          const init = iX.value.split(/[,;\s]+/).filter(Boolean).map((x, i) => L.qparse(x, `Anfangswert x_${i}`));
          const t = sT.value;
          const s = t === '0' ? null : t === 'const' ? { P: [L.qparse(pG.value, 'c')], q: L.Q(1) } : t === 'poly'
            ? { P: [L.qparse(pG.value, 'γ'), L.qparse(pB.value, 'β'), L.qparse(pA.value, 'α')], q: L.Q(1) }
            : { P: [L.qparse(pG.value, 'c')], q: L.qparse(pQ.value, 'q') };
          R = L.solveRec(c, init, s && s.P.every(L.qzero) ? null : s);
        } catch (e) { out.replaceChildren(U.bad(e.message)); ctx = 'Fehler: ' + e.message; return; }
        const { k, F } = R, S = R.s;
        const recT = `${xIdx(k)} = ${sumTex(R.c.map((ci, i) => ({ c: ci, t: xIdx(k - 1 - i) })))}${S ? ' + ' + sTex(S) : ''}`.replace('+ -', '- ');
        const normT = `${sumTex(R.a.map((ai, j) => ({ c: ai, t: xIdx(j) })).reverse())} = ${sTex(S)}`;
        const charT = sumTex(R.a.map((ai, j) => ({ c: ai, t: j === 0 ? '' : j === 1 ? '\\lambda' : `\\lambda^{${j}}` })).reverse());
        const st = [];
        st.push(`Rekursion ${U.T(recT)} mit ${U.T(R.init.map((x, i) => `x_{${i}} = ${L.qtex(x)}`).join(',\\ '))}. Normalform: ${U.T(normT)}, ${S ? 'inhomogen mit Störglied ' + U.T('s_n = ' + sTex(S)) : 'homogen'}.`);
        st.push(`Ansatz ${U.T('x_n = \\lambda^n')} in die homogene Gleichung, durch ${U.T('\\lambda^n')} kürzen: charakteristische Gleichung ${U.T(charT + ' = 0')}.`);
        // Nullstellen
        const lamTex = (g) => (g.rational ? L.qtex(g.lamQ) : F.tex(g.lam));
        const rootList = R.groups.map((g) => `${U.T('\\lambda = ' + lamTex(g))}${g.mult > 1 ? ` (${g.mult}-fach)` : ''}`);
        let rootsHtml;
        if (R.numeric) {
          rootsHtml = `Keine rationale Nullstelle (getestet: alle ${U.T('\\pm p/q')} mit ${U.T('p \\mid a_0')}, ${U.T('q \\mid 1')}); ein kubisches Polynom ohne rationale Nullstelle zerfällt über ${U.T('\\mathbb Q')} nicht. Numerisch: ${R.numeric.map((z) => U.T(`\\lambda \\approx ${z.re.toFixed(4)}${z.im ? (z.im > 0 ? ' + ' : ' - ') + Math.abs(z.im).toFixed(4) + 'i' : ''}`)).join(', ')}. Exakte Konstanten rechnet dieses Werkzeug hier nicht.`;
        } else {
          const ratRoots = R.groups.filter((g) => g.rational);
          rootsHtml = (ratRoots.length ? `Rationale Nullstellen über den Satz über rationale Nullstellen (Kandidaten ${U.T('\\pm')} Teiler von ${U.T('a_0')}) und Abspalten: ` : '') + rootList.join(', ') + '.';
          if (R.quad) {
            const q = R.quad;
            rootsHtml += ` Der quadratische Faktor ${U.T(sumTex([{ c: L.Q(1), t: '\\lambda^2' }, { c: R.RR.rest[1], t: '\\lambda' }, { c: R.RR.rest[0], t: '' }]))} hat Diskriminante ${U.T('D = ' + L.qtex(q.disc))}` +
              (q.complex ? `${U.T(' < 0')}: <b>konjugiert komplexe Nullstellen</b>.` : ` > 0, aber keine Quadratzahl: irrationale Nullstellen ${U.T('\\lambda_{1,2} = \\frac{-p \\pm \\sqrt D}{2}')}.`);
          }
        }
        st.push(`Nullstellen: ${rootsHtml}`);
        // homogene allgemeine Lösung
        let ci = 0;
        const homT = R.numeric ? R.numeric.map((z, i) => `C_{${i + 1}} \\lambda_{${i + 1}}^n`).join(' + ') : R.groups.map((g) => {
          const cs = Array.from({ length: g.mult }, (_, j) => `C_{${++ci}}${j ? (j === 1 ? ' n' : ` n^{${j}}`) : ''}`);
          const base = g.rational ? (L.qeq(g.lamQ, L.Q(1)) ? '' : powTexQ(g.lamQ, 'n')) : `\\left(${F.tex(g.lam)}\\right)^n`;
          return (cs.length > 1 ? `\\left(${cs.join(' + ')}\\right)` : cs[0]) + (base ? ' ' + base : '');
        }).join(' + ');
        st.push(`Homogene Lösung (Satz: bei ${U.T('m')}-facher Nullstelle ${U.T('\\lambda')} die Basis ${U.T('\\lambda^n, n\\lambda^n, \\dots, n^{m-1}\\lambda^n')}): ${U.T('x_n^{(h)} = ' + homT)}.`);
        if (R.quad && R.quad.complex) {
          const q0 = R.RR.rest[0], p = R.RR.rest[1], r = Math.sqrt(L.qnum(q0)), th = Math.acos(-L.qnum(p) / (2 * r));
          const fr = [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 6], [5, 6], [1, 1]].find(([u, v]) => Math.abs(th - (u * Math.PI) / v) < 1e-9);
          const thT = fr ? (fr[1] === 1 ? '\\pi' : `\\frac{${fr[0] === 1 ? '' : fr[0]}\\pi}{${fr[1]}}`) : th.toFixed(4);
          const sf = L.squarefree(q0.n * q0.d), rT = sf.core === 1n ? L.qtex(L.Q(sf.s, q0.d)) : `${L.qeq(L.Q(sf.s, q0.d), L.Q(1)) ? '' : L.qtex(L.Q(sf.s, q0.d))}\\sqrt{${sf.core}}`;
          st.push(`Komplexe Nullstellen ${U.T('\\lambda = r e^{\\pm i\\vartheta}')} mit ${U.T(`r = \\sqrt{${L.qtex(q0)}} = ${rT}`)} (Produkt der beiden Nullstellen) und ${U.T(`\\cos\\vartheta = \\frac{-p}{2r}`)}, also ${U.T(`\\vartheta ${fr ? '=' : '\\approx'} ${thT}`)}. Reelle Basis: ${U.T(`r^n \\cos(n\\vartheta)`)} und ${U.T(`r^n \\sin(n\\vartheta)`)}.`);
          R.realForm = { rT, thT };
        }
        // partikuläre Lösung
        if (R.part) {
          const P = R.part, vars = Array.from({ length: P.d + 1 }, (_, i) => `A_{${i}}`);
          const polyA = vars.map((v, i) => (i === 0 ? v : i === 1 ? `${v} n` : `${v} n^{${i}}`)).reverse().join(' + ');
          const ans = `${P.m ? (P.m === 1 ? 'n' : `n^{${P.m}}`) + ' ' : ''}${P.d ? `\\left(${polyA}\\right)` : vars[0]}${L.qeq(P.q, L.Q(1)) ? '' : ' ' + powTexQ(P.q, 'n')}`;
          st.push(`Partikuläre Lösung, Ansatz vom Typ des Störglieds: ${U.T('x_n^{(p)} = ' + ans)}.` + (P.m ? ` <b>Resonanz:</b> ${U.T('q = ' + L.qtex(P.q))} ist ${P.m}-fache Nullstelle der charakteristischen Gleichung, darum der Faktor ${U.T(P.m === 1 ? 'n' : `n^{${P.m}}`)}.` : ` ${U.T('q = ' + L.qtex(P.q))} ist keine Nullstelle, kein Resonanzfall.`));
          const eqs = P.M.map((row, t) => `${sumTex(row.map((v, i) => ({ c: v, t: vars[i] })))} = ${L.qtex(P.P[t] || L.Q(0))}`);
          st.push(`Einsetzen${L.qeq(P.q, L.Q(1)) ? '' : ', durch ' + U.T(powTexQ(P.q, 'n')) + ' kürzen'} und Koeffizientenvergleich bei ${U.T('n^0' + (P.d ? ', \\dots, n^{' + P.d + '}' : ''))}: ${eqs.map((e) => U.T(e)).join(', ')}. Also ${P.A.map((v, i) => U.T(`${vars[i]} = ${L.qtex(v)}`)).join(', ')} und ${U.T('x_n^{(p)} = ' + (P.m ? (P.m === 1 ? 'n' : `n^{${P.m}}`) + '\\left(' + polyTexQ(P.A, 'n') + '\\right)' : polyTexQ(P.A, 'n')) + (L.qeq(P.q, L.Q(1)) ? '' : ' \\cdot ' + powTexQ(P.q, 'n')))}.`);
        }
        let finalT = null;
        if (R.consts) {
          const csyms = R.consts.map((_, i) => `C_{${i + 1}}`);
          const eqs = R.Mc.map((row, n) => `${row.map((v, i) => { const t = F.tex(v); return t === '0' ? null : (t === '1' ? '' : /[+-]/.test(t.slice(1)) ? `\\left(${t}\\right)` : t) + csyms[i]; }).filter((x) => x != null).join(' + ').replace(/\+ -/g, '- ')} = ${F.tex(R.rc[n])}`);
          st.push(`${R.part ? 'Erst jetzt (nach dem Addieren der partikulären Lösung) ' : ''}Konstanten aus den Anfangswerten: ${eqs.map((e) => U.T(e)).join(', ')}${R.part ? ' (rechts schon ' + U.T('x_n - x_n^{(p)}') + ')' : ''}. Lösung: ${R.consts.map((b, i) => U.T(`${csyms[i]} = ${F.tex(b.C)}`)).join(', ')}.`);
          // explizite Formel, nach Nullstellen gruppiert
          const parts = R.groups.map((g, gi) => {
            const cs = R.consts.filter((b) => b.gi === gi);
            const terms = cs.map((b) => ({ C: b.C, t: b.j === 0 ? '' : b.j === 1 ? 'n' : `n^{${b.j}}` })).filter((x) => !F.isZero(x.C));
            if (!terms.length) return null;
            const base = g.rational ? (L.qeq(g.lamQ, L.Q(1)) ? '' : powTexQ(g.lamQ, 'n')) : `\\left(${F.tex(g.lam)}\\right)^n`;
            const termT = (x) => { const t = F.tex(x.C); const comp = /[+-]/.test(t.slice(1)); return (x.t && (t === '1' || t === '-1') ? (t === '-1' ? '-' : '') : comp ? `\\left(${t}\\right)` : t) + (x.t ? ' ' + x.t : ''); };
            const poly = terms.map(termT).join(' + ').replace(/\+ -/g, '- ');
            if (!base) return poly;
            if (terms.length > 1) return `\\left(${poly}\\right) ${base}`;
            const t1 = termT(terms[0]);
            return (t1 === '1' ? '' : t1 === '-1' ? '-' : t1 + ' \\cdot ') + base;
          }).filter(Boolean);
          if (R.part) parts.push(R.part.m ? `${R.part.m === 1 ? 'n' : `n^{${R.part.m}}`}\\left(${polyTexQ(R.part.A, 'n')}\\right)${L.qeq(R.part.q, L.Q(1)) ? '' : ' ' + powTexQ(R.part.q, 'n')}` : `${R.part.d ? `\\left(${polyTexQ(R.part.A, 'n')}\\right)` : polyTexQ(R.part.A, 'n')}${L.qeq(R.part.q, L.Q(1)) ? '' : ' \\cdot ' + powTexQ(R.part.q, 'n')}`.replace(/^1 \\cdot /, ''));
          finalT = `x_n = ${parts.join(' + ').replace(/\+ -/g, '- ') || '0'}`;
          if (R.realForm) {
            const cpl = R.consts.filter((b) => !R.groups[b.gi].rational);
            if (cpl.length === 2) {
              const u = cpl[0].C.a, v = cpl[0].C.b, core = F.D;
              const Aq = L.qmul(L.Q(2), u), Bt = core === -1n ? L.qtex(L.qmul(L.Q(-2), v)) : L.QuadField(-core).tex({ a: L.Q(0), b: L.qmul(L.Q(-2), v) });
              st.push(`Reelle Form des komplexen Anteils: ${U.T(`C\\lambda_1^n + \\overline{C}\\lambda_2^n = r^n\\bigl(A\\cos(n\\vartheta) + B\\sin(n\\vartheta)\\bigr)`)} mit ${U.T(`A = 2\\operatorname{Re} C = ${L.qtex(Aq)}`)}, ${U.T(`B = -2\\operatorname{Im} C = ${Bt}`)}, also ${U.T(`${R.realForm.rT === '1' ? '' : `\\left(${R.realForm.rT}\\right)^n`}\\left(${[[L.qtex(Aq), '\\cos'], [Bt, '\\sin']].filter(([cf]) => cf !== '0').map(([cf, fn], i) => `${i && !cf.startsWith('-') ? '+ ' : ''}${cf === '1' ? '' : cf === '-1' ? '-' : cf + ' '}${fn}\\bigl(n \\cdot ${R.realForm.thT}\\bigr)`).join(' ') || '0'}\\right)`)}.`);
            }
          }
        }
        const N = 10, it = R.iterate(N);
        const rows = it.map((x, n) => {
          let f = null;
          if (R.closed) { const v = R.closed(n); f = F === L.QF ? v : F.isRational(v) ? v.a : null; }
          return { n, x, f };
        });
        const allOk = R.closed && rows.every((r) => r.f && L.qeq(r.f, r.x));
        out.replaceChildren(
          h('div', { class: 'out' }, U.p(U.T(recT, true)),
            finalT ? U.p(`<b>Explizit:</b> ${U.T(finalT, true)}`) : U.p('Keine exakte geschlossene Form (kubischer Faktor ohne rationale Nullstelle).', 'warn')),
          U.steps(st),
          h('div', { class: 'out' }, U.grid([
            { head: U.T('n'), cell: (r) => r.n },
            { head: 'Rekursion', cell: (r) => U.T(L.qtex(r.x)) },
            ...(R.closed ? [{ head: 'Formel', cell: (r) => (r.f ? U.T(L.qtex(r.f)) : '<span class="bad">?</span>') }, { head: '', cell: (r) => (r.f && L.qeq(r.f, r.x) ? '<span class="ok">✓</span>' : '<span class="bad">✗</span>') }] : []),
          ], rows), R.closed ? U.p(allOk ? '<span class="ok">Formel und Rekursion stimmen für n = 0, …, 9 überein.</span>' : '<span class="bad">Abweichung gefunden.</span>', 'note') : null));
        ctx = `Rekursion ${recT}, Anfangswerte ${R.init.map(L.qstr).join(', ')}\nCharakteristische Gleichung ${charT} = 0\nNullstellen: ${R.numeric ? R.numeric.map((z) => `${z.re.toFixed(4)}${z.im ? '+' + z.im.toFixed(4) + 'i' : ''}`).join(', ') : R.groups.map((g) => lamTex(g) + (g.mult > 1 ? ` (${g.mult}-fach)` : '')).join(', ')}\n` +
          (R.part ? `Partikulär: Resonanz m=${R.part.m}, Koeffizienten ${R.part.A.map(L.qstr).join(', ')}\n` : '') + (finalT ? `Explizit: ${finalT}\n` : '') + `Glieder: ${it.map(L.qstr).join(', ')}`;
      }
      for (const el of [iC, iX, pA, pB, pG, pQ]) el.addEventListener('input', render);
      sT.addEventListener('change', render);
      const set = (c, x, t, g, q, a, b) => { iC.value = c; iX.value = x; sT.value = t || '0'; pG.value = g == null ? 1 : g; pQ.value = q == null ? 2 : q; pA.value = a || 0; pB.value = b || 0; render(); };
      const pr = practice(U, 'Übung: Nullstellen bestimmen', () => {
        let r1, r2; do { r1 = randInt(-3, 5); r2 = randInt(-3, 5); } while (!r1 || !r2);
        const c1 = r1 + r2, c2 = -r1 * r2;
        const t = `x_{n+2} = ${sumTex([{ c: L.Q(c1), t: 'x_{n+1}' }, { c: L.Q(c2), t: 'x_n' }])}`;
        return { html: `Gib die Nullstellen der charakteristischen Gleichung von ${U.T(t)} an (durch Komma getrennt, doppelte zweimal).`, label: 'λ₁, λ₂',
          check(v) {
            const got = v.split(/[,;\s]+/).filter(Boolean).map((x) => L.qparse(x, 'Nullstelle')).map(L.qstr).sort().join(',');
            const want = [r1, r2].map((x) => L.qstr(L.Q(x))).sort().join(',');
            return { html: `${got === want ? '<b class="ok">Richtig.</b>' : `<b class="bad">Nicht ganz.</b> Richtig: ${U.T(`\\lambda \\in \\{${r1}, ${r2}\\}`)}.`} ${U.T(`\\lambda^2 ${sumTex([{ c: L.Q(-c1), t: '\\lambda' }, { c: L.Q(-c2), t: '' }]).replace(/^(?!-)/, '+ ').replace(/^-/, '- ')} = (\\lambda ${r1 < 0 ? '+ ' + -r1 : '- ' + r1})(\\lambda ${r2 < 0 ? '+ ' + -r2 : '- ' + r2})`)}.`,
              extra: U.btn('Oben lösen lassen', () => set(`${c1}, ${c2}`, '0, 1'), 'ghost') };
          } };
      });
      root.append(
        h('div', { class: 'row' }, U.field('Koeffizienten c₁, …, c_k', iC), U.field('Anfangswerte x₀, …', iX), U.field('Störglied sₙ', sT), fA, fB, fG, fQ),
        h('p', { class: 'note', style: { margin: 0 } }, 'Form: x_{n+k} = c₁·x_{n+k−1} + … + c_k·x_n + sₙ. Brüche wie 1/2 sind erlaubt.'),
        U.exRow([['Fibonacci', ['1, 1', '0, 1']], ['Beispiel 2: 5, −6', ['5, -6', '1, 4']], ['doppelte Nullstelle', ['4, -4', '1, 6']], ['komplex: xₙ₊₂ = −xₙ', ['0, -1', '1, 1']],
          ['Hanoi', ['2', '0', 'const', 1]], ['Beispiel 4: +2n', ['3', '0', 'poly', 0, 1, 0, 2]], ['Resonanz: +2ⁿ', ['2', '0', 'exp', 1, 2]], ['Ordnung 3', ['6, -11, 6', '0, 1, 5']]], (v) => set(...v)),
        out,
        h('div', { class: 'row' }, U.askBtn(() => ctx, 'Erklär mir die Lösung dieser Differenzengleichung Schritt für Schritt.'), pr.button), pr.box);
      layout(); render();
    },
  });

  // ---------------------------------------------------------------------
  // 6 · Graphen-Labor
  // ---------------------------------------------------------------------
  function graphSvg(G, opt = {}) {
    const n = G.n, W = 380, H = 360, cx = W / 2, cy = H / 2, R = n === 1 ? 0 : 135, NR = 17;
    const pos = G.V.map((_, i) => ({ x: cx + R * Math.sin((2 * Math.PI * i) / n), y: cy - R * Math.cos((2 * Math.PI * i) / n) }));
    const mid = uid('adm-pfeil');
    const f1 = (x) => x.toFixed(1);
    let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Graph">`;
    if (G.directed) s += `<defs>${[['', 'var(--muted)'], ['h', 'var(--accent)']].map(([k, c]) => `<marker id="${mid}${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${c}"/></marker>`).join('')}</defs>`;
    const cnt = new Map(), seen = new Map(), labels = [];
    const key = (e) => (e.u < e.v ? `${e.u},${e.v}` : `${e.v},${e.u}`);
    for (const e of G.E) cnt.set(key(e), (cnt.get(key(e)) || 0) + 1);
    for (const e of G.E) {
      const hl = opt.hl && opt.hl.has(e.i), stroke = hl ? 'var(--accent)' : 'var(--muted)', sw = hl ? 3.6 : 1.6;
      const note = [G.weighted ? String(e.w) : '', opt.edgeNote && opt.edgeNote.get(e.i) ? opt.edgeNote.get(e.i) : ''].filter(Boolean).join(' · ');
      const k = key(e), c = cnt.get(k), j = seen.get(k) || 0; seen.set(k, j + 1);
      if (e.u === e.v) {
        const p = pos[e.u], dx = p.x - cx, dy = p.y - cy, len = Math.hypot(dx, dy) || 1, ux = n === 1 ? 0 : dx / len, uy = n === 1 ? -1 : dy / len;
        const rr = 13 + 7 * j, qx = p.x + ux * (NR + rr - 4), qy = p.y + uy * (NR + rr - 4);
        s += `<circle cx="${f1(qx)}" cy="${f1(qy)}" r="${rr}" fill="none" stroke="${stroke}" stroke-width="${sw}"/>`;
        if (note) labels.push([qx + ux * (rr + 8), qy + uy * (rr + 8), note, hl]);
        continue;
      }
      const lo = Math.min(e.u, e.v), hi = Math.max(e.u, e.v), A = pos[lo], B = pos[hi];
      const dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
      const off = (j - (c - 1) / 2) * 30;
      const mx = (A.x + B.x) / 2 + nx * off * 2, my = (A.y + B.y) / 2 + ny * off * 2;
      const a = pos[e.u], b = pos[e.v];
      let ex = b.x, ey = b.y;
      if (G.directed) { const tx = b.x - mx, ty = b.y - my, tl = Math.hypot(tx, ty) || 1; ex = b.x - (tx / tl) * (NR + 2); ey = b.y - (ty / tl) * (NR + 2); }
      s += `<path d="M${f1(a.x)},${f1(a.y)} Q${f1(mx)},${f1(my)} ${f1(ex)},${f1(ey)}" fill="none" stroke="${stroke}" stroke-width="${sw}"${G.directed ? ` marker-end="url(#${mid}${hl ? 'h' : ''})"` : ''}/>`;
      if (note) labels.push([(A.x + B.x) / 2 + nx * off, (A.y + B.y) / 2 + ny * off, note, hl]);
    }
    for (const [x, y, t, hl] of labels) {
      const w = 7.5 * t.length + 8;
      s += `<rect x="${f1(x - w / 2)}" y="${f1(y - 9)}" width="${f1(w)}" height="18" rx="4" fill="var(--surface)" stroke="${hl ? 'var(--accent)' : 'var(--line)'}"/>`;
      s += `<text x="${f1(x)}" y="${f1(y + 4)}" text-anchor="middle" font-size="12" fill="${hl ? 'var(--accent)' : 'var(--ink)'}" ${MONO}>${svgEsc(t)}</text>`;
    }
    pos.forEach((p, i) => {
      const fill = (opt.nodeFill && opt.nodeFill[i]) || 'var(--surface)';
      s += `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${NR}" fill="${fill}" stroke="var(--ink)" stroke-width="1.5"/>`;
      s += `<text x="${f1(p.x)}" y="${f1(p.y + 4.5)}" text-anchor="middle" font-size="${G.V[i].length > 2 ? 10 : 13}" font-weight="600" fill="var(--ink)" ${MONO}>${svgEsc(G.V[i])}</text>`;
      if (opt.nodeNote && opt.nodeNote[i] != null) {
        const dx = p.x - cx, dy = p.y - cy, len = Math.hypot(dx, dy) || 1;
        s += `<text x="${f1(p.x + (dx / len) * 31)}" y="${f1(p.y + (dy / len) * 31 + 4)}" text-anchor="middle" font-size="12" font-weight="600" fill="var(--accent)" ${MONO}>${svgEsc(opt.nodeNote[i])}</text>`;
      }
    });
    return s + '</svg>';
  }
  const GRAPH_EX = [
    ['Beispiel-Graph (Stoff)', 'A B 4\nA C 2\nB C 1\nB D 5\nC D 8\nC E 10\nD E 2\nD F 6\nE F 3', false],
    ['K₅', '1 2\n1 3\n1 4\n1 5\n2 3\n2 4\n2 5\n3 4\n3 5\n4 5', false],
    ['K₃,₃', 'a1 b1\na1 b2\na1 b3\na2 b1\na2 b2\na2 b3\na3 b1\na3 b2\na3 b3', false],
    ['Königsberg', 'A B\nA B\nA C\nA C\nA D\nB D\nC D', false],
    ['Haus vom Nikolaus', '1 2\n2 3\n3 4\n4 1\n1 3\n2 4\n3 5\n4 5', false],
    ['C₅ (ungerade)', '1 2\n2 3\n3 4\n4 5\n5 1', false],
    ['gerichtet', 's a 2\ns b 5\na b 1\na c 4\nb c 1\nc t 3\nb t 7', true],
  ];
  BB.tool('adm-graphen', {
    title: 'Graphen-Labor',
    blurb: 'Kantenliste → Zeichnung, Grade und Handschlaglemma, Zusammenhang, bipartit, Euler-Kreis/-Weg (Hierholzer), Dijkstra-Tabelle, Kruskal und Prim Schritt für Schritt, Adjazenzmatrix. Mit Übungsmodus.',
    sections: ['adm-6'],
    mount(root, api) {
      const U = ui(api), { h } = U;
      const ta = U.area('adm-gr-kanten', GRAPH_EX[0][1], 6);
      const [dirBox, dirLabel] = U.check('adm-gr-gerichtet', 'gerichtet', false);
      const alg = U.select('adm-gr-algo', [['dijkstra', 'Dijkstra'], ['kruskal', 'Kruskal'], ['prim', 'Prim'], ['euler', 'Euler-Kreis/-Weg'], ['bipartit', 'Bipartitheit'], ['none', 'nur Eigenschaften']], 'dijkstra');
      const st = U.input('adm-gr-start', 'A', { style: { width: '5em' } });
      const pic = h('div', { class: 'svgwrap' }), props = h('div', { class: 'tool', style: { gap: '10px' } }), algOut = h('div', { class: 'tool', style: { gap: '10px' } }), mat = h('div', { class: 'tool', style: { gap: '10px' } });
      let ctx = '';
      function render() {
        let G;
        try { G = L.parseGraph(ta.value, dirBox.checked); } catch (e) { pic.replaceChildren(); props.replaceChildren(U.bad(e.message)); algOut.replaceChildren(); mat.replaceChildren(); ctx = 'Fehler: ' + e.message; return; }
        const V = G.V, D = L.degrees(G), C = L.components(G), B = L.bipartite(G), Eu = L.euler(G);
        const sIdx = Math.max(0, V.indexOf(st.value.trim()));
        const startNote = V.indexOf(st.value.trim()) < 0 ? U.p(`Startknoten „${st.value.trim()}“ gibt es nicht; ich nehme ${V[0]}.`, 'warn') : null;
        const ctxL = [`Graph (${G.directed ? 'gerichtet' : 'ungerichtet'}${G.weighted ? ', gewichtet' : ''}) mit Knoten ${V.join(', ')} und Kanten ${G.E.map((e) => `${V[e.u]}${G.directed ? '→' : '-'}${V[e.v]}${G.weighted ? ' ' + e.w : ''}`).join(', ')}`];
        // --- Eigenschaften ---
        const simple = G.E.every((e) => e.u !== e.v) && new Set(G.E.map((e) => (e.u < e.v ? e.u + ',' + e.v : e.v + ',' + e.u))).size === G.E.length;
        const pp = [];
        pp.push(U.p(`${U.T(`\\lvert V\\rvert = ${G.n}`)}, ${U.T(`\\lvert E\\rvert = ${G.E.length}`)}${simple ? '' : ' (Multigraph: Mehrfachkanten oder Schlingen)'}.`));
        pp.push(U.grid([{ head: 'Knoten', cell: (v) => svgEsc(V[v]) }, ...(G.directed ? [{ head: U.T('d^-(v)'), cell: (v) => D.indeg[v] }, { head: U.T('d^+(v)'), cell: (v) => D.outdeg[v] }] : [{ head: U.T('d(v)'), cell: (v) => D.deg[v], cls: (v) => (D.deg[v] % 2 ? 'hl' : null) }])], V.map((_, i) => i)));
        pp.push(U.p(G.directed ? `Summe der Eingangsgrade = Summe der Ausgangsgrade = ${U.T(`\\lvert E\\rvert = ${G.E.length}`)}.`
          : `Handschlaglemma: ${U.T(`\\sum d(v) = ${D.deg.join(' + ')} = ${D.sum} = 2 \\cdot ${G.E.length}`)}. Ungerade Grade (markiert): ${D.deg.filter((d) => d % 2).length}, eine gerade Anzahl.`));
        pp.push(U.p(C.list.length === 1 ? `<span class="ok">Zusammenhängend</span>${G.directed ? (L.stronglyConnected(G) ? ', sogar stark zusammenhängend.' : ' (schwach), aber nicht stark zusammenhängend.') : '.'}`
          : `<span class="warn">Nicht zusammenhängend</span>: ${C.list.length} Komponenten ${C.list.map((c) => '{' + c.map((v) => V[v]).join(', ') + '}').join(', ')}.`));
        if (!G.directed && C.list.length === 1 && simple) pp.push(U.p(G.E.length === G.n - 1 ? `Zusammenhängend mit ${U.T('n - 1')} Kanten: ein <b>Baum</b>.` : `Kein Baum (${U.T(`\\lvert E\\rvert = ${G.E.length} \\ne n - 1 = ${G.n - 1}`)}).`, 'note'));
        pp.push(U.p(B.ok ? `<span class="ok">Bipartit</span>: ${U.T('V_1')} = {${B.sides[0].map((v) => V[v]).join(', ')}}, ${U.T('V_2')} = {${B.sides[1].map((v) => V[v]).join(', ')}}.`
          : `<span class="warn">Nicht bipartit</span>: ${B.cycle[0] === B.cycle[1] && B.cycle.length === 2 ? `Schlinge an ${V[B.cycle[0]]}` : `ungerader Kreis ${B.cycle.map((v) => V[v]).join('-')}-${V[B.cycle[0]]} (Länge ${B.cycle.length})`} (Satz von König).`));
        const euTxt = Eu.kind === 'leer' ? 'Keine Kanten.' : Eu.kind === 'keiner'
          ? (Eu.why === 'unzusammenhaengend' ? 'Kein Euler-Kreis/-Weg: Die Kanten liegen nicht in einer Komponente.'
            : G.directed ? 'Kein Euler-Kreis/-Weg: Für einen Kreis braucht jeder Knoten Eingangsgrad = Ausgangsgrad, für einen Weg darf es nur einen Start (+1) und ein Ende (−1) geben.'
              : `Kein Euler-Kreis/-Weg: ${Eu.odd.length} Knoten mit ungeradem Grad (${Eu.odd.map((v) => V[v]).join(', ')}); erlaubt sind 0 (Kreis) oder 2 (Weg).`)
          : Eu.kind === 'kreis' ? `<span class="ok">Euler-Kreis</span>: zusammenhängend und ${G.directed ? 'überall Eingangsgrad = Ausgangsgrad' : 'alle Grade gerade'}.`
            : `<span class="ok">Euler-Weg</span>, aber kein Kreis: ${G.directed ? `Start ${V[Eu.plus[0]]} (${U.T('d^+ = d^- + 1')}), Ende ${V[Eu.minus[0]]}` : `genau ${V[Eu.odd[0]]} und ${V[Eu.odd[1]]} haben ungeraden Grad, das sind Start und Ende`}.`;
        pp.push(U.p(euTxt));
        if (!G.directed && simple && G.n >= 3) {
          const lim = B.ok ? 2 * G.n - 4 : 3 * G.n - 6;
          pp.push(U.p(G.E.length > lim ? `<b>Nicht planar</b>: ${U.T(`e = ${G.E.length} > ${B.ok ? '2v - 4' : '3v - 6'} = ${lim}`)}${B.ok ? ' (bipartit, also ohne Dreiecke)' : ''}.`
            : `Planarität: ${U.T(`e = ${G.E.length} \\le ${B.ok ? '2v - 4' : '3v - 6'} = ${lim}`)} ist erfüllt; das beweist aber keine Planarität (nur notwendig).`, 'note'));
        }
        props.replaceChildren(h('div', { class: 'out' }, ...pp));
        ctxL.push(`Grade ${V.map((v, i) => `${v}:${G.directed ? D.indeg[i] + '/' + D.outdeg[i] : D.deg[i]}`).join(', ')}; Komponenten ${C.list.length}; bipartit ${B.ok}; Euler: ${Eu.kind}`);
        // --- Algorithmus ---
        const opt = {};
        const a = alg.value, parts = [];
        try {
          if (a === 'dijkstra') {
            const R = L.dijkstra(G, sIdx);
            opt.hl = new Set(R.predEdge.filter((x) => x >= 0)); opt.nodeNote = R.dist.map((d) => (d === Infinity ? '∞' : String(d)));
            parts.push(h('div', { class: 'out' }, U.grid([
              { head: 'Schritt', cell: (r) => r.step }, { head: 'fixiert', cell: (r) => (r.fixed < 0 ? '–' : svgEsc(V[r.fixed])) },
              ...V.map((v, i) => ({ head: svgEsc(v), cell: (r) => { const c = r.cells[i]; return c.state === 'done' ? '' : c.state === 'now' ? `<b>${c.d}</b>` : c.d === Infinity ? '∞' : `${c.d}${c.pred >= 0 ? ` (${svgEsc(V[c.pred])})` : ''}`; }, cls: (r) => (r.cells[i].state === 'now' ? 'hl' : null) })),
            ], R.rows)));
            parts.push(U.steps([
              `Start: ${U.T(`d(${V[sIdx]}) = 0`)}, alle anderen ${U.T('\\infty')}. ${G.weighted ? '' : 'Ohne Gewichte zählt jede Kante 1. '}${G.directed ? 'Kanten nur in Pfeilrichtung.' : ''}`,
              'Wiederholt: den nicht fixierten Knoten mit kleinstem d fixieren (fett), dann jeden Nachbarn v verbessern: d(v) ← min(d(v), d(u) + w(u, v)); in Klammern steht der Vorgänger.',
              ...R.rows.slice(1).filter((r) => r.relax.length).slice(0, 8).map((r) => `Nach Fixieren von ${V[r.fixed]}: ${r.relax.map((x) => `${V[x.v]}: ${x.old === Infinity ? '∞' : x.old} → ${x.neu}`).join(', ')}.`),
              `Kürzeste Wege rückwärts über die Vorgänger: ${V.map((v, i) => { const p = R.pathTo(i); return p ? `${v}: ${p.map((x) => V[x]).join('-')} (${R.dist[i]})` : `${v}: nicht erreichbar`; }).join('; ')}.`]));
            ctxL.push(`Dijkstra ab ${V[sIdx]}: ${V.map((v, i) => `${v}=${R.dist[i]}`).join(', ')}`);
          } else if (a === 'kruskal' || a === 'prim') {
            if (G.directed) parts.push(U.p('Spannbäume sind für ungerichtete Graphen definiert; die Pfeilrichtung wird hier ignoriert.', 'warn'));
            const R = a === 'kruskal' ? L.kruskal(G) : L.prim(G, sIdx);
            opt.hl = new Set(R.tree.map((e) => e.i));
            const en = (e) => `${svgEsc(V[e.u])}${svgEsc(V[e.v])}`;
            if (a === 'kruskal') {
              parts.push(h('div', { class: 'out' }, U.p('Kanten aufsteigend nach Gewicht; nehmen, wenn kein Kreis entsteht:', 'muted'),
                U.grid([{ head: 'Kante', cell: (s) => en(s.e) }, { head: 'Gewicht', cell: (s) => s.e.w }, { head: '', cell: (s) => (s.take ? '<span class="ok">✓</span>' : `<span class="bad">✗</span> ${s.why}`) }], R.steps, (s) => (s.take ? 'hl' : ''))));
              parts.push(U.p(`${R.forest ? `Der Graph hat ${R.comps} Komponenten, also entsteht ein <b>Spannwald</b> mit ${U.T(`n - ${R.comps}`)} Kanten.` : `Stopp bei ${U.T(`n - 1 = ${G.n - 1}`)} Kanten.`} ${R.forest ? 'Gewicht' : 'Minimaler Spannbaum'} {${R.tree.map(en).join(', ')}} mit Gewicht ${U.T(`${R.tree.map((e) => e.w).join(' + ') || 0} = ${R.weight}`)}.`));
            } else {
              parts.push(h('div', { class: 'out' }, U.p(`Start bei ${V[sIdx]}; immer die leichteste Kante vom Baum zu einem neuen Knoten:`, 'muted'),
                U.grid([{ head: 'Schritt', cell: (s, i) => i + 1 }, { head: 'gewählt', cell: (s) => `<b>${en(s.e)}</b> (${s.e.w})` }, { head: 'neuer Knoten', cell: (s) => svgEsc(V[s.add]) },
                  { head: 'andere Kandidaten', cell: (s) => s.cand.filter((e) => e !== s.e).map((e) => `${en(e)} ${e.w}`).join(', ') || '–' }], R.steps)));
              parts.push(U.p(`${R.spans ? 'Minimaler Spannbaum' : '<span class="warn">Nur die Komponente des Startknotens</span>; Baum'} {${R.tree.map(en).join(', ')}} mit Gewicht ${U.T(`${R.tree.map((e) => e.w).join(' + ') || 0} = ${R.weight}`)}.`));
            }
            parts.push(U.p('Beide Verfahren sind korrekt wegen der Schnitteigenschaft: Eine leichteste Kante über einen Schnitt liegt in einem minimalen Spannbaum.', 'note'));
            ctxL.push(`${a === 'kruskal' ? 'Kruskal' : 'Prim ab ' + V[sIdx]}: ${R.steps.map((s) => `${V[s.e.u]}${V[s.e.v]} ${s.e.w}${s.take === false ? ' ✗' : ' ✓'}`).join(', ')}; Gewicht ${R.weight}`);
          } else if (a === 'euler') {
            if (Eu.trail) {
              opt.hl = new Set(Eu.edges); opt.edgeNote = new Map(Eu.edges.map((id, k) => [id, '#' + (k + 1)]));
              parts.push(h('div', { class: 'out' }, U.p(`<b>${Eu.kind === 'kreis' ? 'Euler-Kreis' : 'Euler-Weg'}</b> (Hierholzer, Start ${V[Eu.start]}): ${Eu.trail.map((v) => svgEsc(V[v])).join(' – ')}`),
                U.p('In der Zeichnung trägt jede Kante ihre Nummer #k in der Reihenfolge.', 'note')));
              parts.push(U.steps([`Kriterium (Satz von Euler) erfüllt, siehe Eigenschaften.`, `Hierholzer: vom Start aus Kanten ablaufen, ohne eine zu wiederholen. Bleibt man stecken, wird der Knoten an die Lösung gehängt und an einem früheren Knoten mit unbenutzten Kanten weitergesucht; die Teilkreise verschmelzen so zu einem einzigen Durchlauf.`, `Kontrolle: ${Eu.edges.length} = ${U.T('\\lvert E\\rvert')} Kanten, jede genau einmal.`]));
              ctxL.push(`Euler-${Eu.kind}: ${Eu.trail.map((v) => V[v]).join('-')}`);
            } else parts.push(U.p(euTxt));
          } else if (a === 'bipartit') {
            if (B.ok) { opt.nodeFill = V.map((_, i) => (B.sides[0].includes(i) ? 'var(--accent-soft)' : 'var(--surface)')); parts.push(U.p('Breitensuche färbt abwechselnd zwei Farben (gefärbt = ' + U.T('V_1') + '). Keine Kante verbindet gleich gefärbte Knoten, also bipartit.')); }
            else {
              const cyc = B.cycle, ids = new Set();
              if (!(cyc.length === 2 && cyc[0] === cyc[1])) cyc.forEach((v, k) => { const w = cyc[(k + 1) % cyc.length]; const e = G.E.find((x) => (x.u === v && x.v === w) || (x.u === w && x.v === v)); if (e) ids.add(e.i); });
              opt.hl = ids;
              parts.push(U.p(`Beim abwechselnden Färben treffen zwei gleich gefärbte Nachbarn aufeinander. Der markierte Kreis hat ungerade Länge ${cyc.length}; ein Kreis wechselt mit jeder Kante die Seite, braucht also gerade Länge. Nicht bipartit.`));
            }
          }
        } catch (e) { parts.push(U.bad(e.message)); }
        algOut.replaceChildren(...[startNote, ...parts].filter(Boolean));
        pic.innerHTML = graphSvg(G, opt);
        // --- Adjazenzmatrix ---
        const A = L.adjMatrix(G), A2 = G.n <= 10 ? L.matMulInt(A, A) : null;
        const mGrid = (M) => U.grid([{ head: '', cell: (i) => `<b>${svgEsc(V[i])}</b>` }, ...V.map((v, j) => ({ head: svgEsc(v), cell: (i) => M[i][j], cls: (i) => (i === j ? 'hl' : null) }))], V.map((_, i) => i));
        mat.replaceChildren(h('div', { class: 'out' }, U.p(`Adjazenzmatrix ${U.T('A')}${G.directed ? ' (Zeile = Start, Spalte = Ziel)' : ', symmetrisch; Zeilensummen = Grade'}:`, 'muted'), mGrid(A)),
          A2 ? h('div', { class: 'out' }, U.p(`${U.T('A^2')}: Eintrag ${U.T('(i, j)')} = Anzahl der Kantenfolgen der Länge 2${G.directed ? '' : '; Diagonale = Grade (bei einfachen Graphen)'}.`, 'muted'), mGrid(A2)) : null);
        ctx = ctxL.join('\n');
      }
      ta.addEventListener('input', render); st.addEventListener('input', render);
      dirBox.addEventListener('change', render); alg.addEventListener('change', render);
      const pr = practice(U, 'Übung: Dijkstra', () => {
        const names = ['A', 'B', 'C', 'D', 'E', 'F'], lines = new Set();
        for (let i = 1; i < 6; i++) lines.add(`${names[randInt(0, i - 1)]} ${names[i]}`);
        while (lines.size < 9) { const a = randInt(0, 5), b = randInt(0, 5); if (a !== b && !lines.has(`${names[b]} ${names[a]}`)) lines.add(`${names[Math.min(a, b)]} ${names[Math.max(a, b)]}`); }
        const text = [...lines].map((l) => `${l} ${randInt(1, 9)}`).join('\n');
        const G = L.parseGraph(text, false), R = L.dijkstra(G, G.V.indexOf('A')), t = G.V.indexOf('F');
        return { html: `Bestimme mit Dijkstra den Abstand ${U.T('d(A, F)')} im Graphen<div class="svgwrap">${graphSvg(G)}</div>`, label: 'd(A, F)',
          check(v) { const x = Number(L.parseBig(v, 'Antwort')); const ok = x === R.dist[t];
            return { html: `${ok ? '<b class="ok">Richtig.</b>' : `<b class="bad">Nicht ganz.</b> Richtig ist ${R.dist[t]}.`} Weg ${R.pathTo(t).map((i) => G.V[i]).join('-')}.`,
              extra: U.btn('Oben übernehmen', () => { ta.value = text; dirBox.checked = false; alg.value = 'dijkstra'; st.value = 'A'; render(); }, 'ghost') }; } };
      });
      root.append(
        U.field('Kanten (eine pro Zeile: „A B 4“ gewichtet, „A B“ ungewichtet, einzelner Name = isolierter Knoten)', ta, true),
        h('div', { class: 'row' }, dirLabel, U.field('Algorithmus', alg), U.field('Start', st)),
        U.exRow(GRAPH_EX.map(([l, t, d]) => [l, [t, d]]), ([t, d]) => { ta.value = t; dirBox.checked = d; if (d) st.value = 's'; else if (!L.parseGraph(t, d).V.includes(st.value.trim())) st.value = L.parseGraph(t, d).V[0]; render(); }),
        pic, algOut, props, mat,
        h('div', { class: 'row' }, U.askBtn(() => ctx, 'Erklär mir diese Graph-Analyse und den gewählten Algorithmus Schritt für Schritt.'), pr.button), pr.box);
      render();
    },
  });

  // ---------------------------------------------------------------------
  // 7 · Gruppen & Restklassenringe
  // ---------------------------------------------------------------------
  BB.tool('adm-gruppen', {
    title: 'Gruppen & Restklassenringe',
    blurb: 'Verknüpfungstafel für ℤ_m (+ oder ·), ℤ_m^*, S_3; Gruppenaxiome, Ordnungen, Untergruppen, Erzeuger, Lagrange; Einheiten und Nullteiler in ℤ_m; Polynomdivision über ℚ und ℤ_p. Mit Übungsmodus.',
    sections: ['adm-7'],
    mount(root, api) {
      const U = ui(api), { h } = U;
      const ctx = { g: '', r: '', p: '' };
      const kind = U.select('adm-gr7-struktur', [['zm*u', 'ℤ_m^* mit ·'], ['zm+', 'ℤ_m mit +'], ['zm*', 'ℤ_m mit · (alle Elemente)'], ['zm0', 'ℤ_m \\ {0} mit ·'], ['s3', 'S₃ mit ∘']], 'zm*u');
      const im = U.num('adm-gr7-m', 7, 5), fm = U.field('m', im);
      const oG = h('div', { class: 'tool', style: { gap: '10px' } }), oR = h('div', { class: 'tool', style: { gap: '10px' } });
      function rG() {
        fm.hidden = kind.value === 's3';
        try {
          const S = L.makeStructure(kind.value, kind.value === 's3' ? 3 : Number(L.parseBig(im.value, 'm')));
          const A = L.analyzeStructure(S), lab = S.labels, n = A.n;
          const lt = (i) => U.T(lab[i] === 'id' ? '\\mathrm{id}' : lab[i].replace(/ /g, '\\,'));
          const ap = (a, b, c) => U.T(`${lab[a]} ${S.op} ${lab[b]} = ${c}`.replace(/id/g, '\\mathrm{id}'));
          const parts = [];
          if (n <= 30) parts.push(h('div', { class: 'out' }, U.p(`Verknüpfungstafel von ${U.T(`(${S.name}, ${S.op})`)}${S.kind === 's3' ? `, ${U.T('(\\sigma \\circ \\tau)(x) = \\sigma(\\tau(x))')}: Zeile ${U.T('\\sigma')}, Spalte ${U.T('\\tau')}` : ''}:`, 'muted'),
            U.grid([{ head: U.T(S.op), cell: (i) => `<b>${lt(i)}</b>` }, ...lab.map((_, j) => ({ head: lt(j), cell: (i) => (A.T[i][j] < 0 ? `<span class="bad">${svgEsc(A.raw[i][j])}</span>` : S.kind === 's3' ? lt(A.T[i][j]) : lab[A.T[i][j]]), cls: (i) => (A.T[i][j] === A.e && A.e >= 0 ? 'hl' : null) }))], lab.map((_, i) => i))));
          else parts.push(U.p(`Die Tafel hat ${n}×${n} Einträge; gezeichnet wird sie bis 30 Elemente.`, 'note'));
          const ax = [];
          ax.push(A.closed ? `<span class="ok">✓</span> abgeschlossen` : `<span class="bad">✗</span> nicht abgeschlossen: ${ap(A.closureFail[0], A.closureFail[1], A.closureFail[2])} liegt nicht in der Menge.`);
          if (A.closed) {
            ax.push(A.assoc ? `<span class="ok">✓</span> assoziativ (alle ${n ** 3} Tripel geprüft)` : `<span class="bad">✗</span> nicht assoziativ: z. B. ${lab[A.assocFail[0]]}, ${lab[A.assocFail[1]]}, ${lab[A.assocFail[2]]}`);
            ax.push(A.e >= 0 ? `<span class="ok">✓</span> neutrales Element ${lt(A.e)}` : '<span class="bad">✗</span> kein neutrales Element');
            if (A.e >= 0) ax.push(A.noInv.length ? `<span class="bad">✗</span> ohne Inverses: ${A.noInv.map(lt).join(', ')}` : `<span class="ok">✓</span> jedes Element hat ein Inverses (in jeder Zeile steht ${lt(A.e)} genau einmal)`);
            ax.push(A.comm ? `<span class="ok">✓</span> kommutativ (Tafel symmetrisch)` : `nicht kommutativ: ${ap(A.commFail[0], A.commFail[1], lab[A.T[A.commFail[0]][A.commFail[1]]])}, aber ${ap(A.commFail[1], A.commFail[0], lab[A.T[A.commFail[1]][A.commFail[0]]])}`);
          }
          parts.push(h('div', { class: 'out' }, U.p(A.group ? `<b class="ok">Gruppe</b>${A.comm ? ' (abelsch)' : ''} der Ordnung ${U.T(`\\lvert G\\rvert = ${n}`)}.` : '<b class="bad">Keine Gruppe.</b>'), U.steps(ax)));
          if (A.group) {
            parts.push(h('div', { class: 'out' }, U.grid([
              { head: U.T('a'), cell: (c) => lt(c.a) }, { head: U.T('\\operatorname{ord}(a)'), cell: (c) => c.ord }, { head: U.T('\\langle a\\rangle'), cell: (c) => '{' + c.gen.map((x) => (S.kind === 's3' ? lab[x] : lab[x])).join(', ') + '}' },
              { head: U.T('a^{-1}'), cell: (c) => lt(A.inv[c.a]) }], A.cyc, (c) => (c.ord === n ? 'hl' : '')),
            U.p(A.cyclic ? `<b>Zyklisch</b>, Erzeuger (markiert): ${A.generators.map(lt).join(', ')} (${A.generators.length} Stück).${S.kind === 'zm+' ? ` Passt zu ${U.T(`\\varphi(${n}) = ${A.generators.length}`)}.` : ''}` : `<b>Nicht zyklisch</b>: kein Element hat Ordnung ${n}.`)));
            parts.push(h('div', { class: 'out' }, U.p(`Alle ${A.subgroups.length} Untergruppen (Erzeugnisse von Elementen und deren Verbindungen):`, 'muted'),
              U.grid([{ head: U.T('U'), cell: (u) => '{' + u.map((x) => lab[x]).join(', ') + '}' }, { head: U.T('\\lvert U\\rvert'), cell: (u) => u.length }, { head: U.T('[G : U]'), cell: (u) => n / u.length }], A.subgroups),
              U.p(`Lagrange: Jede Untergruppenordnung und jede Elementordnung teilt ${U.T(`\\lvert G\\rvert = ${n}`)} ${A.lagrange ? '<span class="ok">✓</span>' : '<span class="bad">✗</span>'}. Teiler von ${n} ohne Untergruppe: ${(() => { const ds = []; for (let d = 1; d <= n; d++) if (n % d === 0 && !A.subgroups.some((u) => u.length === d)) ds.push(d); return ds.length ? ds.join(', ') + ' (die Umkehrung von Lagrange gilt nicht allgemein)' : 'keine'; })()}.`)));
          }
          oG.replaceChildren(...parts);
          ctx.g = `Struktur ${S.name.replace(/\\/g, '')} mit ${S.op.replace(/\\/g, '')}, ${n} Elemente: ${lab.join(', ')}\nabgeschlossen ${A.closed}, assoziativ ${A.assoc}, neutral ${A.e >= 0 ? lab[A.e] : 'keins'}, Gruppe ${A.group}` +
            (A.group ? `\nOrdnungen ${A.cyc.map((c) => `${lab[c.a]}:${c.ord}`).join(', ')}; zyklisch ${A.cyclic}; Untergruppen ${A.subgroups.map((u) => '{' + u.map((x) => lab[x]).join(',') + '}').join(' ')}` : '');
          // Ring ℤ_m
          if (S.kind !== 's3') {
            const R = L.ringInfo(S.m);
            oR.replaceChildren(h('div', { class: 'out' },
              U.p(`<b>Restklassenring ${U.T(`\\mathbb Z_{${S.m}}`)}</b>: ${R.field ? `<span class="ok">Körper</span>, da ${S.m} prim.` : S.m >= 2 ? `kein Körper, da ${S.m} nicht prim.` : 'trivial.'}`),
              U.p(`Einheiten ${U.T(`\\mathbb Z_{${S.m}}^*`)} (${R.units.length} = ${U.T(`\\varphi(${S.m})`)}): ${R.units.map((u) => U.T(`${u.a}^{-1} = ${u.inv}`)).join(', ') || '–'}.`),
              U.p(`Nullteiler: ${R.zd.map((z) => U.T(`${z.a} \\cdot ${z.b} = 0`)).join(', ') || 'keine'}.${R.zd.length ? ' Ein Nullteiler ist nie invertierbar.' : ''}`)));
            ctx.r = `Z_${S.m}: Einheiten ${R.units.map((u) => u.a).join(', ')}; Nullteiler ${R.zd.map((z) => z.a).join(', ')}`;
          } else { oR.replaceChildren(); ctx.r = ''; }
        } catch (e) { oG.replaceChildren(U.bad(e.message)); oR.replaceChildren(); ctx.g = ''; }
      }
      kind.addEventListener('change', rG); im.addEventListener('input', rG);
      // Polynomdivision
      const pf = U.input('adm-gr7-f', 'x^4 + 3x^3 - 2x + 5', { style: { width: '100%' } }), pg = U.input('adm-gr7-g', 'x^2 + x - 1', { style: { width: '100%' } });
      const pk = U.select('adm-gr7-koerper', [['Q', 'ℚ'], ['Zp', 'ℤ_p']], 'Q'), pp = U.num('adm-gr7-p', 5, 4), fp = U.field('p', pp);
      const oP = h('div', { class: 'tool', style: { gap: '10px' } });
      function rP() {
        fp.hidden = pk.value !== 'Zp';
        try {
          let F = L.QF, tag = '\\mathbb Q';
          if (pk.value === 'Zp') { const p = L.parseBig(pp.value, 'p'); if (!L.isPrime(p) || p > 1000n) throw new Error('p muss eine Primzahl ≤ 1000 sein (sonst ist ℤ_p kein Körper).'); F = L.ZpField(p); tag = `\\mathbb Z_{${p}}`; }
          const f = L.parsePoly(pf.value, F, 'f'), g = L.parsePoly(pg.value, F, 'g'), D = L.polyDivide(F, f, g);
          const P = (x) => L.polyTex(F, x);
          const lg = g[g.length - 1];
          const stepsH = D.steps.map((s) => { const mono = new Array(s.k + 1).fill(F.zero); mono[s.k] = s.c; return `Leitterm durch Leitterm: ${U.T(P(mono))}. ${U.T(`${P(s.before)} - \\bigl(${P(mono)}\\bigr)\\bigl(${P(g)}\\bigr) = ${P(s.after)}`)}`; });
          oP.replaceChildren(h('div', { class: 'out' },
            U.p(U.T(`${P(f)} = \\bigl(${P(D.q)}\\bigr)\\bigl(${P(g)}\\bigr) + ${D.r.length === 1 ? P(D.r) : `\\bigl(${P(D.r)}\\bigr)`}`, true)),
            U.p(`in ${U.T(tag + '[x]')}: Quotient ${U.T('q = ' + P(D.q))}, Rest ${U.T('r = ' + P(D.r))}${L.pdeg(F, D.r) === -Infinity ? ' (g teilt f)' : ''}.`)),
            U.steps([...stepsH, F !== L.QF && !F.eq(lg, F.one) ? `Geteilt wird jeweils durch den Leitkoeffizienten ${U.T(F.tex(lg))}, also mit dem Inversen ${U.T(`${F.tex(lg)}^{-1} \\equiv ${F.tex(F.div(F.one, lg))} \\pmod{${F.p}}`)} multipliziert.` : null,
              `Stopp, sobald ${U.T('\\deg r < \\deg g')}. ${F !== L.QF ? 'Alle Koeffizienten modulo ' + F.p + '.' : ''}`,
              L.pdeg(F, g) === 1 ? `Kontrolle mit dem Nullstellensatz: Rest = ${U.T(`f(${F.tex(F.neg(F.div(g[0], g[1])))}) = ${F.tex(L.peval(F, f, F.neg(F.div(g[0], g[1]))))}`)}.` : null]));
          ctx.p = `Polynomdivision in ${tag.replace(/\\mathbb /, '')}[x]: (${P(f)}) : (${P(g)}) = ${P(D.q)} Rest ${P(D.r)}`;
        } catch (e) { oP.replaceChildren(U.bad(e.message)); ctx.p = ''; }
      }
      for (const el of [pf, pg, pp]) el.addEventListener('input', rP);
      pk.addEventListener('change', rP);
      const pr = practice(U, 'Übung: Ordnung bestimmen', () => {
        let m, a; do { m = pick([7, 9, 10, 11, 13, 14, 15, 17, 18]); a = randInt(2, m - 1); } while (L.bgcd(BigInt(a), BigInt(m)) !== 1n);
        const S = L.makeStructure('zm*u', m), A = L.analyzeStructure(S), c = A.cyc[S.labels.indexOf(String(a))];
        return { html: `Bestimme ${U.T(`\\operatorname{ord}(${a})`)} in ${U.T(`\\mathbb Z_{${m}}^*`)}.`, label: 'Ordnung',
          check(v) { const x = Number(L.parseBig(v, 'Antwort')); const ok = x === c.ord; let p = 1; const pw = [];
            for (let k = 1; k <= c.ord; k++) { p = (p * a) % m; pw.push(`${a}^{${k}} \\equiv ${p}`); }
            return { html: `${ok ? '<b class="ok">Richtig.</b>' : `<b class="bad">Nicht ganz.</b> Richtig ist ${c.ord}.`} ${U.T(pw.join(',\\ '))}. Die Ordnung teilt ${U.T(`\\varphi(${m}) = ${A.n}`)} (Lagrange).` }; } };
      });
      root.append(
        U.sub('Verknüpfungstafel und Gruppenaxiome'),
        h('div', { class: 'row' }, U.field('Struktur', kind), fm,
          U.exRow([['ℤ₇^*', ['zm*u', 7]], ['ℤ₁₂ mit +', ['zm+', 12]], ['ℤ₈^*', ['zm*u', 8]], ['ℤ₆ \\ {0}', ['zm0', 6]], ['S₃', ['s3', 3]]], ([k, m]) => { kind.value = k; im.value = m; rG(); })),
        oG, oR,
        U.sub('Polynomdivision'),
        h('div', { class: 'row' }, U.field('f', pf, '220px'), U.field('g', pg, '160px'), U.field('über', pk), fp),
        U.exRow([['Beispiel 4 in ℚ[x]', ['x^4 + 3x^3 - 2x + 5', 'x^2 + x - 1', 'Q', 5]], ['Beispiel 5 in ℤ₅[x]', ['x^3 + 2x + 1', 'x + 3', 'Zp', 5]], ['ℤ₂[x]: x⁴+1 : x²+x+1', ['x^4 + 1', 'x^2 + x + 1', 'Zp', 2]]],
          ([f, g, k, p]) => { pf.value = f; pg.value = g; pk.value = k; pp.value = p; rP(); }),
        oP,
        h('div', { class: 'row' }, U.askBtn(() => [ctx.g, ctx.r, ctx.p].filter(Boolean).join('\n'), 'Erklär mir diese Ergebnisse (Gruppenaxiome, Ordnungen, Untergruppen, Polynomdivision) Schritt für Schritt.'), pr.button), pr.box);
      rG(); rP();
    },
  });

  // ---------------------------------------------------------------------
  // 8 · Gauß-Labor
  // ---------------------------------------------------------------------
  function matTex(M, aug) {
    const n = M[0].length, body = M.map((r) => r.map(L.qtex).join(' & ')).join(' \\\\ ');
    if (!aug) return `\\begin{pmatrix} ${body} \\end{pmatrix}`;
    return `\\left(\\begin{array}{${'c'.repeat(n - aug)}|${'c'.repeat(aug)}} ${body} \\end{array}\\right)`;
  }
  const vecTex = (v) => `\\begin{pmatrix} ${v.map((x) => (typeof x === 'bigint' ? String(x) : L.qtex(x))).join(' \\\\ ')} \\end{pmatrix}`;
  const matText = (M) => M.map((r) => r.map(L.qstr).join(' ')).join(' / ');
  BB.tool('adm-gauss', {
    title: 'Gauß-Labor',
    blurb: 'Matrix oder LGS mit exakten Brüchen: Zeilenumformungen als Liste, Rang, Lösungsmenge in Parameterform, Determinante, Inverse (Gauß-Jordan), Eigenwerte und Eigenvektoren (2×2, 3×3), lineare Unabhängigkeit. Mit Übungsmodus.',
    sections: ['adm-8'],
    mount(root, api) {
      const U = ui(api), { h } = U;
      const mode = U.select('adm-ga-modus', [['lgs', 'LGS lösen (A | b)'], ['rang', 'Rang und Determinante'], ['inv', 'Inverse (Gauß-Jordan)'], ['eigen', 'Eigenwerte und Eigenvektoren'], ['unab', 'Lineare Unabhängigkeit (Vektoren als Zeilen)']], 'lgs');
      const ta = U.area('adm-ga-matrix', '1 1 1 | 6\n2 1 -1 | 1\n1 -1 2 | 5', 4);
      const out = h('div', { class: 'tool', style: { gap: '12px' } });
      let ctx = '';
      const groupSteps = (G, aug, label) => G.groups.map((g) => `${label && g.phase === 2 ? '<span class="muted">Gauß-Jordan:</span> ' : ''}${g.ops.map((o) => U.T(o)).join(', ')} ${U.T('\\;\\longrightarrow\\;')}<div>${U.T(matTex(g.M, aug), true)}</div>`);
      function render() {
        let P;
        try { P = L.parseMatrix(ta.value); } catch (e) { out.replaceChildren(U.bad(e.message)); ctx = 'Fehler: ' + e.message; return; }
        const md = mode.value, parts = [];
        try {
          const A = P.M.map((r) => r.slice(0, P.n)), sq = P.m === P.n;
          if (md !== 'lgs' && P.aug) throw new Error('Für diese Aufgabe die Matrix ohne „|“ eingeben (der Strich ist nur für LGS).');
          if (md === 'lgs') {
            if (P.aug !== 1) throw new Error('Gib das LGS als erweiterte Matrix mit genau einer Spalte rechts vom „|“ ein, z. B. „1 1 | 3“.');
            const b = P.M.map((r) => r.slice(P.n)), S = L.solveSystem(A, b);
            const vars = P.n <= 3 ? ['x', 'y', 'z'].slice(0, P.n) : Array.from({ length: P.n }, (_, i) => `x_{${i + 1}}`);
            parts.push(U.p(U.T(matTex(P.M, 1), true)));
            parts.push(U.steps([...groupSteps(S.G, 1), S.G.groups.length ? null : 'Die Matrix hat schon Zeilenstufenform.']));
            if (!S.solvable) {
              parts.push(h('div', { class: 'out' }, U.p(`<b class="bad">Unlösbar:</b> Zeile ${S.badRow + 1} lautet ${U.T(`0 = ${L.qtex(S.G.echelon[S.badRow][P.n])}`)}. ${U.T(`\\operatorname{rg}(A) = ${S.rankA} \\ne \\operatorname{rg}(A \\mid b) = ${S.rankAb}`)}.`)));
              ctx = `LGS ${matText(P.M)}: unlösbar, rg A = ${S.rankA}, rg (A|b) = ${S.rankAb}`;
            } else {
              const params = S.free.map((_, i) => (S.free.length === 1 ? 't' : `t_{${i + 1}}`));
              const sol = S.kernel.length ? `${vecTex(S.xp)} + ${S.kernel.map((v, i) => `${params[i]} ${vecTex(v)}`).join(' + ')}` : vecTex(S.xp);
              const Ax = L.matMulQ(A, S.xp.map((x) => [x]));
              parts.push(h('div', { class: 'out' },
                U.p(`${U.T(`\\operatorname{rg}(A) = \\operatorname{rg}(A \\mid b) = ${S.rankA}`)}, ${U.T(`n = ${P.n}`)}: ${S.kernel.length ? `${S.kernel.length} freie Variable${S.kernel.length > 1 ? 'n' : ''} (${S.free.map((f) => U.T(vars[f])).join(', ')}), also unendlich viele Lösungen.` : '<b>genau eine Lösung</b>.'}`),
                U.p(U.T(`\\begin{pmatrix} ${vars.join(' \\\\ ')} \\end{pmatrix} = ${sol}${S.kernel.length ? `, \\quad ${params.join(', ')} \\in \\mathbb R` : ''}`, true)),
                U.p(`Probe: ${U.T(`A \\cdot x_p = ${vecTex(Ax.map((r) => r[0]))}`)} ${Ax.every((r, i) => L.qeq(r[0], b[i][0])) ? '<span class="ok">= b ✓</span>' : '<span class="bad">≠ b</span>'}${S.kernel.length ? `; die Richtungsvektoren lösen ${U.T('Ax = 0')} (Lösungsmenge ${U.T('x_p + \\ker A')}).` : '.'}`)));
              const jor = S.J.groups.filter((g) => g.phase === 2);
              if (jor.length) parts.push(h('div', null, U.p('Gauß-Jordan bis zur reduzierten Zeilenstufenform (daraus liest man die Lösung ab):', 'muted'), U.steps(jor.map((g) => `${g.ops.map((o) => U.T(o)).join(', ')} ${U.T('\\;\\longrightarrow\\;')}<div>${U.T(matTex(g.M, 1), true)}</div>`))));
              ctx = `LGS ${matText(P.M)}: rg ${S.rankA}, Lösung x_p = (${S.xp.map(L.qstr).join(', ')})${S.kernel.length ? ' + ' + S.kernel.map((v, i) => `${params[i]}·(${v.map(L.qstr).join(', ')})`).join(' + ') : ''}`;
            }
            ctx += `\nUmformungen: ${S.G.groups.map((g) => g.ops.join(', ')).join(' | ')}`;
          } else if (md === 'rang') {
            const G = L.gauss(A, P.n, false);
            parts.push(U.p(U.T(matTex(A), true)), U.steps([...groupSteps(G, 0), G.groups.length ? null : 'Die Matrix hat schon Zeilenstufenform.']));
            const res = [U.p(`${U.T(`\\operatorname{rg}(A) = ${G.rank}`)} (Anzahl der Pivots = Anzahl linear unabhängiger Zeilen = Spalten).`)];
            if (sq) {
              const D = L.det(A);
              const diag = G.echelon.map((r, i) => L.qtex(r[i]));
              res.push(U.p(`${U.T(`\\det A = ${G.swaps % 2 ? '-' : ''}${diag.map((x) => (x.startsWith('-') ? `(${x})` : x)).join(' \\cdot ')} = ${L.qtex(D.det)}`)} (Produkt der Diagonale der Stufenform${G.swaps ? `, ${G.swaps} Zeilentausch${G.swaps > 1 ? 'e' : ''} ändern das Vorzeichen` : ''}; „Vielfaches addieren“ ändert ${U.T('\\det')} nicht).`));
              if (P.n === 2) res.push(U.p(`Kontrolle: ${U.T(`ad - bc = ${L.qtex(A[0][0])} \\cdot ${L.qtex(A[1][1])} - ${L.qtex(A[0][1])} \\cdot ${L.qtex(A[1][0])} = ${L.qtex(D.det)}`)}.`, 'note'));
              if (P.n === 3) {
                const t = (i, j, k) => L.qmul(L.qmul(A[0][i], A[1][j]), A[2][k]);
                const pos = [t(0, 1, 2), t(1, 2, 0), t(2, 0, 1)], neg = [t(2, 1, 0), t(0, 2, 1), t(1, 0, 2)];
                res.push(U.p(`Kontrolle mit Sarrus: ${U.T(`${pos.map(L.qtex).join(' + ')} - ${neg.map((x) => (L.qtex(x).startsWith('-') ? `(${L.qtex(x)})` : L.qtex(x))).join(' - ')} = ${L.qtex(D.det)}`.replace(/\+ -/g, '- '))}.`, 'note'));
              }
              res.push(U.p(L.qzero(D.det) ? 'Determinante 0: nicht invertierbar, Zeilen linear abhängig.' : 'Determinante ≠ 0: invertierbar, Rang voll.', 'note'));
              ctx = `Matrix ${matText(A)}: Rang ${G.rank}, det = ${L.qstr(D.det)}`;
            } else ctx = `Matrix ${matText(A)}: Rang ${G.rank} (nicht quadratisch, keine Determinante)`;
            parts.push(h('div', { class: 'out' }, ...res));
          } else if (md === 'inv') {
            if (!sq) throw new Error('Nur quadratische Matrizen haben eine Inverse.');
            const I = L.inverse(A), aug = A.map((r, i) => [...r, ...A.map((_, j) => L.Q(i === j ? 1 : 0))]);
            parts.push(U.p(U.T(matTex(aug, P.n), true)), U.steps(groupSteps(I.J, P.n, true)));
            if (!I.ok) { parts.push(h('div', { class: 'out' }, U.p(`<b class="bad">Nicht invertierbar:</b> ${U.T(`\\operatorname{rg}(A) = ${I.rank} < ${P.n}`)}, links entsteht keine Einheitsmatrix (gleichwertig ${U.T('\\det A = 0')}).`))); ctx = `Inverse von ${matText(A)}: existiert nicht, Rang ${I.rank}`; }
            else {
              let Lc = 1n; for (const r of I.inv) for (const x of r) Lc = L.blcm(Lc, x.d) || Lc;
              const scaled = Lc > 1n ? I.inv.map((r) => r.map((x) => L.qmul(x, L.Q(Lc)))) : null;
              const prod = L.matMulQ(A, I.inv), isI = prod.every((r, i) => r.every((x, j) => L.qeq(x, L.Q(i === j ? 1 : 0))));
              parts.push(h('div', { class: 'out' }, U.p(U.T(`A^{-1} = ${matTex(I.inv)}${scaled ? ` = \\frac{1}{${Lc}} ${matTex(scaled)}` : ''}`, true)),
                U.p(`Probe: ${U.T('A \\cdot A^{-1} = I')} ${isI ? '<span class="ok">✓</span>' : '<span class="bad">✗</span>'}.`, 'note')));
              ctx = `Inverse von ${matText(A)} = ${matText(I.inv)}`;
            }
          } else if (md === 'eigen') {
            if (!sq || (P.n !== 2 && P.n !== 3)) throw new Error('Eigenwerte hier für 2×2- und 3×3-Matrizen.');
            const E = L.eigen(A);
            const chiT = L.polyTex(L.QF, E.chi, '\\lambda');
            const fac = E.RR.roots.map(({ r, mult }) => `(\\lambda ${r.n < 0n ? '+' : '-'} ${L.qtex({ n: L.babs(r.n), d: r.d })})${mult > 1 ? `^{${mult}}` : ''}`.replace('\\lambda - 0', '\\lambda'));
            const lead = E.chi[E.chi.length - 1].n < 0n ? '-' : '';
            const restT = E.RR.rest.length > 1 ? `\\left(${L.polyTex(L.QF, E.RR.rest, '\\lambda')}\\right)` : '';
            parts.push(h('div', { class: 'out' },
              U.p(`${U.T(`\\chi_A(\\lambda) = \\det(A - \\lambda I) = ${chiT}${fac.length ? ` = ${lead}${fac.join('')}${restT}` : ''}`, true)}`),
              U.p(`Rationale Nullstellen über die Teiler von ${U.T(L.qtex(E.chi[0]))}; Kontrolle: Spur ${U.T(L.qtex(E.tr))}, Determinante ${U.T(L.qtex(E.det))}.`, 'note')));
            if (E.vals.length) parts.push(h('div', { class: 'out' }, U.grid([
              { head: U.T('\\lambda'), cell: (v) => U.T(L.qtex(v.lam)) }, { head: 'algebraisch', cell: (v) => v.mult }, { head: 'geometrisch', cell: (v) => v.vecs.length },
              { head: U.T('A - \\lambda I'), cell: (v) => U.T(matTex(v.B)) }, { head: 'Eigenvektoren (Basis)', cell: (v) => v.vecs.map((x) => U.T(vecTex(x))).join(' ') },
            ], E.vals, (v) => (v.vecs.length < v.mult ? 'hl' : ''))));
            if (E.quad) parts.push(U.p(`Weitere Nullstellen aus ${U.T(L.polyTex(L.QF, E.RR.rest, '\\lambda') + ' = 0')}: ${U.T(`\\lambda = ${E.quad.F.tex(E.quad.l1)}`)}, ${U.T(`\\lambda = ${E.quad.F.tex(E.quad.l2)}`)} (${E.quad.complex ? 'komplex, also über ℝ keine Eigenvektoren dazu' : 'irrational; Eigenvektoren rechnet dieses Werkzeug nur für rationale Eigenwerte'}).`, 'warn'));
            if (E.other) parts.push(U.p(`Keine rationalen Nullstellen; numerisch ${E.other.map((z) => U.T(`${z.re.toFixed(4)}${z.im ? (z.im > 0 ? '+' : '-') + Math.abs(z.im).toFixed(4) + 'i' : ''}`)).join(', ')}.`, 'warn'));
            parts.push(U.p(E.diag ? `<b class="ok">Diagonalisierbar</b>: die Eigenvektoren bilden eine Basis, ${U.T('A = PDP^{-1}')} mit ${U.T(`D = \\operatorname{diag}(${E.vals.flatMap((v) => Array(v.mult).fill(L.qtex(v.lam))).join(', ')})`)}.`
              : E.quad || E.other ? 'Über ℚ nicht diagonalisierbar (nicht alle Eigenwerte rational).' : '<b class="warn">Nicht diagonalisierbar</b>: Bei einem Eigenwert ist die geometrische kleiner als die algebraische Vielfachheit (markiert).'));
            ctx = `Eigenwerte von ${matText(A)}: χ = ${chiT}; ${E.vals.map((v) => `λ=${L.qstr(v.lam)} (alg ${v.mult}, geo ${v.vecs.length}, Vektoren ${v.vecs.map((x) => '(' + x.join(',') + ')').join(' ')})`).join('; ')}${E.quad ? '; weitere: ' + E.quad.F.tex(E.quad.l1) + ', ' + E.quad.F.tex(E.quad.l2) : ''}`;
          } else {
            const R = L.independence(A);
            parts.push(U.p(`Vektoren ${A.map((v, i) => U.T(`v_{${i + 1}} = (${v.map(L.qtex).join(', ')})`)).join(', ')} als Zeilen:`), U.p(U.T(matTex(A), true)), U.steps(groupSteps(R.G, 0)));
            const rel = R.relation ? R.relation.map((c, i) => ({ c: L.Q(c), t: `v_{${i + 1}}` })) : null;
            parts.push(h('div', { class: 'out' }, U.p(`Rang ${U.T(String(R.rank))} bei ${U.T(String(R.k))} Vektoren: ${R.independent ? '<b class="ok">linear unabhängig</b>.' : '<b class="warn">linear abhängig</b>.'}${R.k > R.n ? ` (Mehr als ${R.n} Vektoren im ${U.T(`\\mathbb R^{${R.n}}`)} sind immer abhängig.)` : ''}`),
              rel ? U.p(`Konkrete Abhängigkeit (Lösung von ${U.T('\\lambda_1 v_1 + \\dots + \\lambda_k v_k = 0')}): ${U.T(sumTex(rel) + ' = 0')}.`) : null,
              U.p(`Der Spann hat Dimension ${R.rank}; eine Basis sind die Nicht-Null-Zeilen der Stufenform.`, 'note')));
            ctx = `Vektoren ${matText(A)}: Rang ${R.rank}, ${R.independent ? 'unabhängig' : 'abhängig, Relation ' + R.relation.join(', ')}`;
          }
        } catch (e) { parts.push(U.bad(e.message)); ctx = 'Fehler: ' + e.message; }
        out.replaceChildren(...parts);
      }
      ta.addEventListener('input', render); mode.addEventListener('change', render);
      const pr = practice(U, 'Übung: Determinante', () => {
        const M = Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => L.Q(randInt(-3, 4))));
        const d = L.det(M).det;
        return { html: `Berechne ${U.T(`\\det ${matTex(M)}`)}.`, label: 'det',
          check(v) { const x = L.qparse(v, 'Antwort'); const ok = L.qeq(x, d);
            return { html: `${ok ? '<b class="ok">Richtig.</b>' : `<b class="bad">Nicht ganz.</b> Richtig ist ${L.qstr(d)}.`} Tipp: Sarrus oder Laplace nach der Zeile mit den meisten Nullen.`,
              extra: U.btn('Oben übernehmen', () => { mode.value = 'rang'; ta.value = M.map((r) => r.map(L.qstr).join(' ').replace(/−/g, '-')).join('\n'); render(); }, 'ghost') }; } };
      });
      root.append(
        h('div', { class: 'row' }, U.field('Aufgabe', mode), U.field('Matrix (Zeilen untereinander, Einträge mit Leerzeichen; rechte Seite nach „|“; Brüche wie 1/2)', ta, '320px')),
        U.exRow([['LGS Beispiel 2', ['lgs', '1 1 1 | 6\n2 1 -1 | 1\n1 -1 2 | 5']], ['LGS mit Parameter', ['lgs', '1 2 -1 | 1\n2 4 1 | 5']], ['LGS unlösbar', ['lgs', '1 2 -1 | 1\n2 4 1 | 5\n1 2 2 | 5']],
          ['det (1…9)', ['rang', '1 2 3\n4 5 6\n7 8 9']], ['det Beispiel 5', ['rang', '2 0 1\n1 3 2\n1 1 4']], ['Inverse Beispiel 4', ['inv', '1 2 0\n0 1 1\n1 0 1']],
          ['Eigenwerte Beispiel 7', ['eigen', '4 1\n2 3']], ['nicht diagonalisierbar', ['eigen', '1 1\n0 1']], ['3×3 symmetrisch', ['eigen', '2 0 0\n0 3 4\n0 4 9']], ['Unabhängigkeit Beispiel 1', ['unab', '1 2 3\n4 5 6\n7 8 9']]],
        ([md, t]) => { mode.value = md; ta.value = t; render(); }),
        out,
        h('div', { class: 'row' }, U.askBtn(() => ctx, 'Erklär mir diese Rechnung mit dem Gauß-Algorithmus Schritt für Schritt.'), pr.button), pr.box);
      render();
    },
  });

  // ===== Ende Werkzeuge =====
})();
