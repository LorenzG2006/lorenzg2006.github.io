/* Beweis und Bit – Werkzeuge zu GDS 1 „Darstellung von Zahlen in Computern“.
   Rechenlogik exakt mit BigInt-Brüchen (reine Funktionen, am Ende für Node exportiert).
   Der Browserteil läuft nur, wenn BB existiert. */
(function () {
  'use strict';

  // =====================================================================
  // Brüche (exakt, BigInt)
  // =====================================================================
  const Z = (x) => BigInt(x);
  const babs = (a) => (a < 0n ? -a : a);
  function gcd(a, b) { a = babs(a); b = babs(b); while (b) { const t = a % b; a = b; b = t; } return a; }
  function R(n, d = 1n) {
    n = Z(n); d = Z(d);
    if (d === 0n) throw new Error('Division durch 0.');
    if (d < 0n) { n = -n; d = -d; }
    const g = gcd(n, d) || 1n;
    return { n: n / g, d: d / g };
  }
  const R0 = R(0), R1 = R(1), HALF = R(1, 2);
  const radd = (a, b) => R(a.n * b.d + b.n * a.d, a.d * b.d);
  const rsub = (a, b) => R(a.n * b.d - b.n * a.d, a.d * b.d);
  const rmul = (a, b) => R(a.n * b.n, a.d * b.d);
  const rdiv = (a, b) => { if (b.n === 0n) throw new Error('Division durch 0.'); return R(a.n * b.d, a.d * b.n); };
  const rneg = (a) => ({ n: -a.n, d: a.d });
  const rabs = (a) => (a.n < 0n ? rneg(a) : a);
  const rcmp = (a, b) => { const x = a.n * b.d - b.n * a.d; return x < 0n ? -1 : x > 0n ? 1 : 0; };
  const req = (a, b) => a.n === b.n && a.d === b.d;
  const rint = (x) => R(Z(x));
  const isZ = (a) => a.n === 0n;
  function rfloor(a) { let q = a.n / a.d; if (a.n % a.d !== 0n && a.n < 0n) q -= 1n; return q; }
  function rpow(b, e) { e = Number(e); return e >= 0 ? R(Z(b) ** Z(e)) : R(1n, Z(b) ** Z(-e)); }
  const bitlen = (n) => (n === 0n ? 0 : n.toString(2).length);
  function floorLog2(a) { let e = bitlen(a.n) - bitlen(a.d); if (rcmp(a, rpow(2, e)) < 0) e--; return e; }
  function floorLog10(a) { let k = a.n.toString().length - a.d.toString().length; if (rcmp(a, rpow(10, k)) < 0) k--; return k; }

  // =====================================================================
  // Formatierung und Einlesen
  // =====================================================================
  const DIG = '0123456789ABCDEF';
  const SUPM = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  const sup = (k) => String(k).split('').map((c) => SUPM[c] || c).join('');
  const minus = (s) => String(s).replace(/^-/, '−');
  const pn = (e) => (e < 0 ? `(${e})` : String(e)); // Zahl in Formeln einklammern, wenn negativ

  function cleanNum(s) { return String(s).trim().replace(/[\s_']/g, '').replace(/[−–]/g, '-').replace(/,/g, '.'); }

  /** Dezimalzahl, auch 1e-3 und Brüche 1/3 → exakter Bruch. */
  function parseDecimal(s) {
    s = cleanNum(s);
    if (!s) throw new Error('Bitte eine Zahl eingeben.');
    let m = s.match(/^([+-]?)(\d+)\/(\d+)$/);
    if (m) {
      const d = Z(m[3]);
      if (d === 0n) throw new Error('Der Nenner darf nicht 0 sein.');
      return R((m[1] === '-' ? -1n : 1n) * Z(m[2]), d);
    }
    m = s.match(/^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/);
    if (!m || (m[2] === '' && !m[3])) throw new Error(`„${s}“ ist keine Dezimalzahl. Beispiele: 13.375, -0.1, 1e-3, 1/3.`);
    const ip = m[2] || '0', fp = m[3] || '';
    let r = R(Z(ip + fp), 10n ** Z(fp.length));
    if (m[4]) {
      const ex = Number(m[4]);
      if (Math.abs(ex) > 400) throw new Error('Der Zehnerexponent ist zu groß (höchstens ±400).');
      r = rmul(r, rpow(10, ex));
    }
    return m[1] === '-' ? rneg(r) : r;
  }

  /** Ziffern einer Zahl zur Basis base (2–16) zerlegen. */
  function splitDigits(s, base) {
    s = cleanNum(s).toUpperCase();
    const m = s.match(/^([+-]?)([0-9A-Z]*)(?:\.([0-9A-Z]*))?$/);
    if (!m || (!m[2] && !m[3])) throw new Error(`„${s}“ ist keine Zahl zur Basis ${base}. Erlaubt: Ziffern ${DIG.slice(0, base).split('').join(' ')}, ein Punkt, ein Vorzeichen.`);
    const conv = (str) => [...str].map((ch) => {
      const v = DIG.indexOf(ch);
      if (v < 0 || v >= base) throw new Error(`Die Ziffer „${ch}“ gibt es zur Basis ${base} nicht (erlaubt: ${DIG.slice(0, base).split('').join(' ')}).`);
      return v;
    });
    const int = conv(m[2] || ''), frac = conv(m[3] || '');
    if (int.length + frac.length > 64) throw new Error('Bitte höchstens 64 Ziffern eingeben.');
    return { neg: m[1] === '-', int, frac, intStr: m[2] || '0', fracStr: m[3] || '' };
  }

  /** Zahl zur Basis base → exakter Bruch. */
  function parseBase(s, base) {
    if (base === 10) {
      const r = parseDecimal(s);
      if (rabs(r).n > 10n ** 40n) throw new Error('Die Zahl ist zu groß für dieses Werkzeug (höchstens 40 Stellen).');
      return r;
    }
    const d = splitDigits(s, base);
    let n = 0n;
    for (const v of [...d.int, ...d.frac]) n = n * Z(base) + Z(v);
    const r = R(n, Z(base) ** Z(d.frac.length));
    return d.neg ? rneg(r) : r;
  }

  /** Bruch → Ziffern zur Basis base, mit fortgesetzter Division und Multiplikation (Periodenerkennung). */
  function toBase(r, base, maxFrac = 24, detect = true) {
    const b = Z(base), neg = r.n < 0n, a = rabs(r);
    const N = a.n / a.d;
    const div = [];
    for (let n = N; n > 0n; n /= b) div.push({ n, q: n / b, rem: n % b });
    const intStr = div.length ? div.map((x) => DIG[Number(x.rem)]).reverse().join('') : '0';
    let f = rsub(a, rint(N));
    const fracPart = f;
    const mul = [], seen = new Map();
    let frac = '', periodStart = -1, truncated = false;
    while (f.n !== 0n) {
      const key = f.n + '/' + f.d;
      if (detect && seen.has(key)) { periodStart = seen.get(key); break; }
      if (frac.length >= maxFrac) { truncated = true; break; }
      if (detect) seen.set(key, frac.length);
      const prod = rmul(f, rint(b));
      const dg = rfloor(prod);
      const next = rsub(prod, rint(dg));
      mul.push({ f, prod, digit: Number(dg), next });
      frac += DIG[Number(dg)];
      f = next;
    }
    return { base, neg, N, intStr, frac, periodStart, truncated, div, mul, fracPart };
  }
  function fmtBR(t) {
    let s = (t.neg ? '−' : '') + t.intStr;
    if (t.frac) {
      const ps = t.periodStart;
      s += '.' + (ps >= 0 ? t.frac.slice(0, ps) + '(' + t.frac.slice(ps) + ')' : t.frac) + (t.truncated ? '…' : '');
    }
    return s;
  }
  function texBR(t) {
    let s = (t.neg ? '-' : '') + `\\mathrm{${t.intStr}}`;
    if (t.frac) {
      const ps = t.periodStart;
      if (ps >= 0) s += `.\\mathrm{${t.frac.slice(0, ps)}}\\overline{\\mathrm{${t.frac.slice(ps)}}}`;
      else s += `.\\mathrm{${t.frac}}`;
      if (t.truncated) s += '\\ldots';
    }
    return s;
  }
  function primeFactors(n) { const out = []; for (let p = 2; p <= n; p++) if (n % p === 0) { out.push(p); while (n % p === 0) n /= p; } return out; }
  function finiteIn(r, base) { let d = r.d; for (const p of primeFactors(base)) { const P = Z(p); while (d % P === 0n) d /= P; } return d === 1n; }

  /** Wissenschaftliche Darstellung mit sig gültigen Ziffern (kaufmännisch gerundet). */
  function ratToSci(r, sig = 6) {
    if (r.n === 0n) return { text: '0', tex: '0' };
    const neg = r.n < 0n, a = rabs(r);
    let k = floorLog10(a);
    let M = rfloor(radd(rmul(a, rpow(10, sig - 1 - k)), HALF));
    if (M >= 10n ** Z(sig)) { M /= 10n; k++; }
    const s = M.toString();
    let mant = s[0] + (sig > 1 ? '.' + s.slice(1) : '');
    if (mant.includes('.')) mant = mant.replace(/\.?0+$/, '');
    if (k === 0) return { text: (neg ? '−' : '') + mant, tex: (neg ? '-' : '') + mant };
    return { text: `${neg ? '−' : ''}${mant}·10${sup(k)}`, tex: `${neg ? '-' : ''}${mant} \\cdot 10^{${k}}` };
  }
  /** Kurze Anzeige eines Bruchs: endlicher Dezimalbruch, sonst n/d, sonst gerundet. */
  function fmtR(r, maxFrac = 24) {
    const t = toBase(r, 10, maxFrac, false);
    if (!t.truncated) return fmtBR(t);
    if (r.d < 10000000n) return minus(`${r.n}/${r.d}`);
    return '≈ ' + ratToSci(r, 12).text;
  }
  function texR(r, maxFrac = 24) {
    const t = toBase(r, 10, maxFrac, false);
    if (!t.truncated) return texBR(t).replace(/\\mathrm\{([0-9]*)\}/g, '$1');
    if (r.d < 10000000n) return `${r.n < 0n ? '-' : ''}\\tfrac{${babs(r.n)}}{${r.d}}`;
    return '\\approx ' + ratToSci(r, 12).tex;
  }
  /** Exakter Dezimalwert (Zweierbrüche sind immer endlich), bei sehr langen Werten wissenschaftlich. */
  function fmtExact(r, maxLen = 64) {
    if (r.n === 0n) return '0';
    const k = floorLog10(rabs(r));
    if (k > -30 && k < 40) {
      const t = toBase(r, 10, 200, false);
      const s = fmtBR(t);
      if (!t.truncated && s.length <= maxLen) return s;
    }
    return ratToSci(r, 17).text + ' (auf 17 Stellen gerundet)';
  }
  const pct = (r) => (r == null ? '–' : ratToSci(rmul(r, rint(100)), 3).text + ' %');
  const binStr = (v, n) => (n <= 0 ? '' : v.toString(2).padStart(n, '0'));

  // =====================================================================
  // Werkzeug 1: Stellenwertsysteme
  // =====================================================================
  const BITS_PER = { 2: 1, 8: 3, 16: 4 };
  /** Gruppierung binär ↔ oktal/hex, ausgehend von den exakten Quellziffern. */
  function grouping(dg, a, b) {
    if (!BITS_PER[a] || !BITS_PER[b] || a === b) return null;
    const ga = BITS_PER[a];
    const expand = (vals) => vals.map((v) => ({ digit: DIG[v], bits: binStr(v, ga) }));
    const exInt = expand(dg.int), exFrac = expand(dg.frac);
    let ib = exInt.map((x) => x.bits).join('').replace(/^0+(?=.)/, '') || '0';
    let fb = exFrac.map((x) => x.bits).join('').replace(/0+$/, '');
    if (!dg.int.length) ib = '0';
    const res = { a, b, ga, exInt, exFrac, intBits: ib, fracBits: fb, groups: null };
    if (b !== 2) {
      const g = BITS_PER[b];
      const ip = ib.padStart(Math.ceil(ib.length / g) * g, '0');
      const fp = fb.padEnd(Math.ceil(fb.length / g) * g, '0');
      const cut = (s) => (s.match(new RegExp(`.{${g}}`, 'g')) || []).map((x) => ({ bits: x, digit: DIG[parseInt(x, 2)] }));
      res.g = g;
      res.groups = { int: cut(ip), frac: cut(fp) };
      let is = res.groups.int.map((x) => x.digit).join('').replace(/^0+(?=.)/, '');
      res.result = (dg.neg ? '−' : '') + is + (res.groups.frac.length ? '.' + res.groups.frac.map((x) => x.digit).join('') : '');
    } else res.result = (dg.neg ? '−' : '') + ib + (fb ? '.' + fb : '');
    return res;
  }
  function hornerSteps(ints, base) {
    const out = []; let acc = 0n;
    for (const d of ints) { const prev = acc; acc = acc * Z(base) + Z(d); out.push({ prev, d, acc }); }
    return out;
  }
  function hornerTex(ints, base) {
    let s = String(ints[0]);
    for (let i = 1; i < ints.length; i++) s = (i === 1 ? s : `(${s})`) + ` \\cdot ${base} + ${ints[i]}`;
    return s;
  }

  // =====================================================================
  // Werkzeug 2: Ganzzahl-Darstellungen
  // =====================================================================
  const REP_NAMES = { u: 'vorzeichenlos', vb: 'Vorzeichen + Betrag', ek: 'Einerkomplement', zk: 'Zweierkomplement', ex: 'Exzess' };
  const invBits = (s) => s.replace(/[01]/g, (c) => (c === '0' ? '1' : '0'));
  function intRange(kind, n, k) {
    const H = 2 ** (n - 1);
    switch (kind) {
      case 'u': return [0, 2 ** n - 1];
      case 'vb': case 'ek': return [-(H - 1), H - 1];
      case 'zk': return [-H, H - 1];
      case 'ex': return [-k, 2 ** n - 1 - k];
      default: throw new Error('unbekannte Darstellung');
    }
  }
  function encodeInt(x, kind, n, k = 2 ** (n - 1)) {
    const [lo, hi] = intRange(kind, n, k);
    if (!Number.isInteger(x) || x < lo || x > hi) return null;
    switch (kind) {
      case 'u': return binStr(x, n);
      case 'vb': return (x < 0 ? '1' : '0') + binStr(Math.abs(x), n - 1);
      case 'ek': return x >= 0 ? binStr(x, n) : invBits(binStr(-x, n));
      case 'zk': return binStr((x + 2 ** n) % 2 ** n, n);
      case 'ex': return binStr(x + k, n);
    }
    return null;
  }
  function decodeInt(bits, kind, k) {
    const n = bits.length, u = parseInt(bits, 2), msb = bits[0] === '1';
    if (k == null) k = 2 ** (n - 1);
    switch (kind) {
      case 'u': return { v: u, negZero: false };
      case 'vb': { const v = msb ? -(u - 2 ** (n - 1)) : u; return { v, negZero: msb && v === 0 }; }
      case 'ek': { const v = msb ? -(2 ** n - 1 - u) : u; return { v, negZero: msb && v === 0 }; }
      case 'zk': return { v: msb ? u - 2 ** n : u, negZero: false };
      case 'ex': return { v: u - k, negZero: false };
    }
    throw new Error('unbekannte Darstellung');
  }
  /** Bitweise Addition (MSB zuerst). c[i] = Übertrag in Bit i (von rechts gezählt), c[n] = Übertrag aus dem MSB. */
  function addBits(A, B, cin = 0) {
    const n = A.length, c = [cin], out = [];
    for (let i = 0; i < n; i++) {
      const t = +A[n - 1 - i] + +B[n - 1 - i] + c[i];
      out[i] = t & 1; c[i + 1] = t >> 1;
    }
    return { sum: out.reverse().join(''), c };
  }
  function zkAddSub(a, b, op, n) {
    const A = encodeInt(a, 'zk', n), Bb = encodeInt(b, 'zk', n);
    if (A == null || Bb == null) { const [lo, hi] = intRange('zk', n); throw new Error(`Im Zweierkomplement mit ${n} Bit sind nur Zahlen von ${lo} bis ${hi} darstellbar.`); }
    const B2 = op === '+' ? Bb : invBits(Bb), cin = op === '+' ? 0 : 1;
    const { sum, c } = addBits(A, B2, cin);
    const val = decodeInt(sum, 'zk').v, exact = op === '+' ? a + b : a - b;
    const [lo, hi] = intRange('zk', n);
    const ovSign = A[0] === B2[0] && sum[0] !== A[0];
    const ovCarry = c[n - 1] !== c[n];
    return { A, Bb, B2, cin, sum, c, val, exact, ovSign, ovCarry, overflow: exact < lo || exact > hi, n };
  }
  function ekAddSub(a, b, op, n) {
    const A = encodeInt(a, 'ek', n), Bb = encodeInt(b, 'ek', n);
    if (A == null || Bb == null) { const [lo, hi] = intRange('ek', n); throw new Error(`Im Einerkomplement mit ${n} Bit sind nur Zahlen von ${lo} bis ${hi} darstellbar.`); }
    const B2 = op === '+' ? Bb : invBits(Bb);
    const first = addBits(A, B2, 0);
    let second = null, sum = first.sum;
    if (first.c[n] === 1) { second = addBits(first.sum, binStr(1, n), 0); sum = second.sum; }
    const d = decodeInt(sum, 'ek'), exact = op === '+' ? a + b : a - b;
    const [lo, hi] = intRange('ek', n);
    const ovSign = A[0] === B2[0] && sum[0] !== A[0];
    return { A, Bb, B2, first, second, sum, val: d.v, negZero: d.negZero, exact, ovSign, overflow: exact < lo || exact > hi, n };
  }

  // =====================================================================
  // Werkzeug 3: Gleitkomma-System F(2, p, e_min, e_max, denorm)
  // =====================================================================
  function fpList(p, emin, emax, denorm) {
    const P = 2 ** (p - 1), list = [];
    const mant = (m0, m) => m0 + (p > 1 ? '.' + binStr(m, p - 1) : '');
    if (denorm) for (let m = 1; m < P; m++) list.push({ e: emin, mant: mant(0, m), value: rmul(R(m, P), rpow(2, emin)), gap: rpow(2, emin - p + 1), denorm: true });
    for (let e = emin; e <= emax; e++) for (let m = 0; m < P; m++) list.push({ e, mant: mant(1, m), value: rmul(R(P + m, P), rpow(2, e)), gap: rpow(2, e - p + 1), denorm: false });
    return list;
  }
  function fpParams(p, emin, emax, denorm, b = 2) {
    return {
      nNorm: 2 + 2 * (b - 1) * b ** (p - 1) * (emax - emin + 1),
      nDen: denorm ? 2 * (b ** (p - 1) - 1) : 0,
      xmax: rmul(rmul(rint(b), rsub(R1, rpow(b, -p))), rpow(b, emax)),
      xmin: rpow(b, emin),
      dmin: rpow(b, emin - p + 1),
      ulp: rpow(b, 1 - p),
    };
  }
  /** Optimale Rundung (round to nearest even) in F(2,p,emin,emax,denorm); emin/emax = null heißt unbeschränkt. */
  function roundBin(x, p, emin = null, emax = null, denorm = true) {
    const neg = x.n < 0n, a = rabs(x);
    const sgn = (v) => (v && neg ? rneg(v) : v);
    if (a.n === 0n) return { neg, zero: true, inf: false, value: R0, exact: true, q: 0n, e: emin ?? 0, x1: R0, x2: R0, rem: R0, up: false, tie: false };
    let e = floorLog2(a);
    const eTrue = e;
    if (emin !== null && e < emin) {
      if (denorm) e = emin;
      else { // Lücke zwischen 0 und x_min
        const x2 = rpow(2, emin), c = rcmp(a, rdiv(x2, rint(2)));
        const up = c > 0;
        return { neg, zero: !up, inf: false, value: up ? sgn(x2) : R0, exact: false, q: up ? 1n << Z(p - 1) : 0n, e: emin, eTrue, x1: R0, x2, rem: null, up, tie: c === 0, gap: true };
      }
    }
    const scale = rpow(2, e - p + 1);
    const q = rdiv(a, scale), qf = rfloor(q), rem = rsub(q, rint(qf));
    const c = rcmp(rem, HALF);
    const up = c > 0 || (c === 0 && (qf & 1n) === 1n);
    let qr = up ? qf + 1n : qf, er = e;
    const x1 = rmul(rint(qf), scale), x2 = rem.n === 0n ? x1 : rmul(rint(qf + 1n), scale);
    let renorm = false;
    if (qr === 1n << Z(p)) { qr >>= 1n; er += 1; renorm = true; }
    const inf = emax !== null && er > emax;
    const value = inf ? null : rmul(rint(qr), rpow(2, er - p + 1));
    return { neg, zero: !inf && qr === 0n, inf, value: value && sgn(value), q: qr, qf, e: er, eScale: e, eTrue, rem, up, tie: c === 0, exact: rem.n === 0n, x1, x2, renorm, denormal: !inf && qr > 0n && qr < 1n << Z(p - 1) };
  }

  // =====================================================================
  // Werkzeug 4: IEEE 754
  // =====================================================================
  const FMT = {
    single: { key: 'single', name: 'Single', bits: 32, eb: 8, mb: 23, p: 24, bias: 127, emin: -126, emax: 127 },
    double: { key: 'double', name: 'Double', bits: 64, eb: 11, mb: 52, p: 53, bias: 1023, emin: -1022, emax: 1023 },
  };
  const bitsToHex = (bits) => BigInt('0b' + bits).toString(16).toUpperCase().padStart(bits.length / 4, '0');
  function hexToBits(hex, nbits) {
    const h = String(hex).trim().replace(/^0x/i, '').replace(/[\s_]/g, '');
    if (!/^[0-9a-fA-F]+$/.test(h)) throw new Error('Bitte nur Hex-Ziffern 0–9, A–F eingeben (optional mit 0x davor).');
    if (h.length > nbits / 4) throw new Error(`Für ${nbits} Bit höchstens ${nbits / 4} Hex-Ziffern.`);
    return BigInt('0x' + h).toString(2).padStart(nbits, '0');
  }
  function ieeeEncode(str, fmt) {
    const s0 = cleanNum(str).toLowerCase();
    const neg0 = s0.startsWith('-');
    const Emax = 2 ** fmt.eb - 1;
    const mk = (sign, E, M, extra) => {
      const bits = (sign ? '1' : '0') + binStr(E, fmt.eb) + M.toString(2).padStart(fmt.mb, '0');
      return Object.assign({ sign, E, M, bits, hex: bitsToHex(bits) }, extra);
    };
    if (/^[+-]?(inf|infinity|∞|unendlich)$/.test(s0)) return mk(neg0, Emax, 0n, { kind: 'inf', input: null });
    if (/^[+-]?nan$/.test(s0)) return mk(neg0, Emax, 1n << Z(fmt.mb - 1), { kind: 'nan', input: null });
    const x = parseDecimal(str);
    const neg = x.n < 0n || (x.n === 0n && neg0);
    if (x.n === 0n) return mk(neg, 0, 0n, { kind: 'zero', input: x, rb: null, stored: R0 });
    const rb = roundBin(rabs(x), fmt.p, fmt.emin, fmt.emax, true);
    if (rb.inf) return mk(neg, Emax, 0n, { kind: 'overflow', input: x, rb, stored: null });
    if (rb.zero) return mk(neg, 0, 0n, { kind: 'underflow', input: x, rb, stored: R0 });
    const P = 1n << Z(fmt.p - 1);
    const stored = neg ? rneg(rb.value) : rb.value;
    if (rb.q >= P) return mk(neg, rb.e + fmt.bias, rb.q - P, { kind: 'norm', input: x, rb, stored });
    return mk(neg, 0, rb.q, { kind: 'denorm', input: x, rb, stored });
  }
  function ieeeDecode(bits, fmt) {
    if (bits.length !== fmt.bits || /[^01]/.test(bits)) throw new Error(`Es werden genau ${fmt.bits} Bits (0/1) gebraucht.`);
    const sign = bits[0] === '1', Ebits = bits.slice(1, 1 + fmt.eb), Mbits = bits.slice(1 + fmt.eb);
    const E = parseInt(Ebits, 2), M = BigInt('0b' + Mbits), Emax = 2 ** fmt.eb - 1;
    const res = { sign, E, M, Ebits, Mbits, hex: bitsToHex(bits) };
    const sg = (v) => (sign ? rneg(v) : v);
    if (E === Emax) return Object.assign(res, { kind: M === 0n ? 'inf' : 'nan', value: null });
    if (E === 0) {
      if (M === 0n) return Object.assign(res, { kind: 'zero', value: R0 });
      const m = R(M, 1n << Z(fmt.mb));
      return Object.assign(res, { kind: 'denorm', e: fmt.emin, m, value: sg(rmul(m, rpow(2, fmt.emin))) });
    }
    const m = R((1n << Z(fmt.mb)) + M, 1n << Z(fmt.mb));
    return Object.assign(res, { kind: 'norm', e: E - fmt.bias, m, value: sg(rmul(m, rpow(2, E - fmt.bias))) });
  }

  // =====================================================================
  // Werkzeug 5: Runden und Guard/Round/Sticky
  // =====================================================================
  const MODES = [
    ['trunc', 'Abschneiden (Richtung 0)'],
    ['up', 'Aufrunden (→ x₂)'],
    ['down', 'Abrunden (→ x₁)'],
    ['ne', 'round to nearest even'],
    ['away', 'round to nearest, away from zero'],
  ];
  function roundFixed(x, base, k) {
    const u = rpow(base, -k), q = rdiv(x, u), qf = rfloor(q);
    const x1 = rmul(rint(qf), u), onGrid = req(x1, x);
    const x2 = onGrid ? x1 : radd(x1, u), mid = radd(x1, rdiv(u, rint(2)));
    const c = onGrid ? 0 : rcmp(x, mid);
    const pos = x.n >= 0n;
    const even1 = qf % 2n === 0n;
    const res = onGrid ? { trunc: x, up: x, down: x, ne: x, away: x } : {
      trunc: pos ? x1 : x2, up: x2, down: x1,
      ne: c < 0 ? x1 : c > 0 ? x2 : (even1 ? x1 : x2),
      away: c < 0 ? x1 : c > 0 ? x2 : (pos ? x2 : x1),
    };
    return { x, u, x1, x2, mid, onGrid, cmp: c, tie: !onGrid && c === 0, res, even1 };
  }
  /** Binärzahl mit optionalem Exponenten: 1.101·2^1, 1.101*2^-2, 1.101e1, -11.01 */
  function parseBinSci(s) {
    const t = cleanNum(s).replace(/[·×*]/g, '*');
    const m = t.match(/^([+-]?)([01]*)(?:\.([01]*))?(?:(?:\*2\^|[eE])\(?([+-]?\d+)\)?)?$/);
    if (!m || (!m[2] && !m[3])) throw new Error(`„${s}“ ist keine Binärzahl. Schreibweise z. B. 1.101·2^1 oder 1.011e-2 oder -11.01.`);
    const fp = m[3] || '';
    let r = R(BigInt('0b' + ((m[2] || '') + fp || '0')), 1n << Z(fp.length));
    if (m[4]) { const e = Number(m[4]); if (Math.abs(e) > 200) throw new Error('Exponent zu groß.'); r = rmul(r, rpow(2, e)); }
    return m[1] === '-' ? rneg(r) : r;
  }
  function decompose(x, p) { // x ∈ F(2,p) ohne Exponentengrenzen, x ≠ 0
    const a = rabs(x), e = floorLog2(a);
    const q = rdiv(a, rpow(2, e - p + 1));
    return { neg: x.n < 0n, m: q.n, e };
  }
  const fmtMant = (m, p) => { const s = m.toString(2).padStart(p, '0'); return s[0] + (p > 1 ? '.' + s.slice(1) : ''); };
  function fmtExt(ext, p, extra) {
    const s = ext.toString(2).padStart(p + extra, '0');
    const mant = s.slice(0, s.length - extra);
    const ip = mant.slice(0, mant.length - (p - 1)), fp = mant.slice(mant.length - (p - 1));
    return { mant: ip + (p > 1 ? '.' + fp : ''), low: s.slice(s.length - extra) };
  }
  /** Gleitkomma-Addition/-Subtraktion mit p Mantissenbits und extra Zusatzbits (3 = G,R,S). */
  function grsAddSub(A0, B0, op, p, extra = 3, sticky = true) {
    const ra = roundBin(A0, p), rb = roundBin(B0, p);
    const A = ra.value, Bv = rb.value;
    const Bs = op === '-' ? rneg(Bv) : Bv;
    const exact = radd(A, Bs);
    const exactR = roundBin(exact, p);
    const out = { p, extra, sticky, op, A0, B0, A, B: Bv, roundedA: !ra.exact, roundedB: !rb.exact, exact, exactR, steps: [] };
    if (isZ(A) || isZ(Bs)) { out.trivial = true; out.value = isZ(A) ? Bs : A; out.match = true; return out; }
    let X = decompose(A, p), Y = decompose(Bs, p), swapped = false;
    if (rcmp(rabs(A), rabs(Bs)) < 0) { [X, Y] = [Y, X]; swapped = true; }
    const d = X.e - Y.e;
    const full = Y.m << Z(extra);
    let shifted = full >> Z(d);
    const lostMask = d > 0 ? (1n << Z(d)) - 1n : 0n;
    const lost = full & lostMask;
    if (sticky && lost !== 0n) shifted |= 1n;
    const yStr = '0'.repeat(Math.max(0, d)) + Y.m.toString(2).padStart(p, '0');
    const sub = X.neg !== Y.neg;
    const xExt = X.m << Z(extra);
    let ext = sub ? xExt - shifted : xExt + shifted;
    Object.assign(out, { X, Y, swapped, d, shiftedY: shifted, yStr, sub, xExt, sumRaw: ext });
    let e = X.e;
    const norm = [];
    if (ext === 0n) { out.value = R0; out.zero = true; out.match = isZ(exactR.value); return out; }
    const top = 1n << Z(p - 1 + extra), limit = top << 1n;
    while (ext >= limit) { const lb = ext & 1n; ext >>= 1n; if (sticky) ext |= lb; e++; norm.push({ dir: 'r', ext, e }); }
    let ls = 0;
    while (ext < top) { ext <<= 1n; e--; ls++; }
    if (ls) norm.push({ dir: 'l', k: ls, ext, e });
    const low = ext & ((1n << Z(extra)) - 1n);
    let m = ext >> Z(extra);
    const G = (low >> Z(extra - 1)) & 1n, restBits = low & ((1n << Z(extra - 1)) - 1n), lsb = m & 1n;
    const up = G === 1n && (restBits !== 0n || lsb === 1n);
    const mBefore = m;
    if (up) m += 1n;
    let renorm = false;
    if (m === 1n << Z(p)) { m >>= 1n; e++; renorm = true; }
    const val = rmul(rint(m), rpow(2, e - p + 1));
    out.value = X.neg ? rneg(val) : val;
    Object.assign(out, { norm, extNorm: ext, eNorm: e - (renorm ? 1 : 0), low, G: Number(G), restBits, lsb: Number(lsb), up, mBefore, m, e, renorm, neg: X.neg });
    out.match = req(out.value, exactR.value);
    return out;
  }

  // =====================================================================
  // Werkzeug 6: F(10, p): Absorption und Auslöschung
  // =====================================================================
  function roundSig10(r, p) {
    if (r.n === 0n) return R0;
    const neg = r.n < 0n, a = rabs(r), k = floorLog10(a), scale = rpow(10, k - p + 1);
    const q = rdiv(a, scale), qf = rfloor(q), c = rcmp(rsub(q, rint(qf)), HALF);
    const qr = c > 0 || (c === 0 && qf % 2n === 1n) ? qf + 1n : qf;
    const v = rmul(rint(qr), scale);
    return neg ? rneg(v) : v;
  }
  function fmtSig10(r, p) {
    if (r.n === 0n) return { text: '0', tex: '0' };
    const neg = r.n < 0n, a = rabs(r);
    let k = floorLog10(a);
    let M = rfloor(radd(rdiv(a, rpow(10, k - p + 1)), HALF));
    if (M >= 10n ** Z(p)) { M /= 10n; k++; }
    const s = M.toString(), mant = s[0] + (p > 1 ? '.' + s.slice(1) : '');
    return { text: `${neg ? '−' : ''}${mant}·10${sup(k)}`, tex: `${neg ? '-' : ''}${mant} \\cdot 10^{${k}}` };
  }
  const relErr = (v, ex) => (isZ(ex) ? null : rdiv(rabs(rsub(v, ex)), rabs(ex)));
  function assocDemo(a, b, c, p) {
    const A = roundSig10(a, p), B = roundSig10(b, p), C = roundSig10(c, p);
    const ab = radd(A, B), s1 = roundSig10(ab, p), s1c = radd(s1, C), left = roundSig10(s1c, p);
    const bc = radd(B, C), s2 = roundSig10(bc, p), as2 = radd(A, s2), right = roundSig10(as2, p);
    const exact = radd(radd(A, B), C);
    return { A, B, C, ab, s1, s1c, left, bc, s2, as2, right, exact, errL: relErr(left, exact), errR: relErr(right, exact), inputsRounded: !(req(A, a) && req(B, b) && req(C, c)) };
  }
  function cancelDemo(x, y, p) {
    const X = roundSig10(x, p), Y = roundSig10(y, p);
    const xx = rmul(X, X), xxr = roundSig10(xx, p), yy = rmul(Y, Y), yyr = roundSig10(yy, p);
    const d1x = rsub(xxr, yyr), d1 = roundSig10(d1x, p);
    const dm = roundSig10(rsub(X, Y), p), sm = roundSig10(radd(X, Y), p), pr = rmul(dm, sm), d2 = roundSig10(pr, p);
    const exact = rsub(xx, yy);
    return { X, Y, xx, xxr, yy, yyr, d1x, d1, dmx: rsub(X, Y), dm, smx: radd(X, Y), sm, pr, d2, exact, err1: relErr(d1, exact), err2: relErr(d2, exact), inputsRounded: !(req(X, x) && req(Y, y)) };
  }

  const LOGIC = {
    R, radd, rsub, rmul, rdiv, rneg, rabs, rcmp, req, rpow, rint, floorLog2, floorLog10,
    parseDecimal, parseBase, splitDigits, toBase, fmtBR, texBR, finiteIn, ratToSci, fmtR, fmtExact, grouping, hornerSteps,
    intRange, encodeInt, decodeInt, addBits, zkAddSub, ekAddSub, invBits,
    fpList, fpParams, roundBin, FMT, ieeeEncode, ieeeDecode, bitsToHex, hexToBits,
    roundFixed, parseBinSci, grsAddSub, roundSig10, fmtSig10, assocDemo, cancelDemo,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = LOGIC;
  if (typeof BB === 'undefined') return;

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
      inp: (id, value, o = {}) => h('input', Object.assign({ type: 'text', id, value, class: 'mono', autocomplete: 'off', spellcheck: 'false', autocapitalize: 'off' }, o)),
      num: (id, value, min, max, w = '5em') => h('input', { type: 'number', id, value, min, max, step: 1, style: { width: w } }),
      sel: (id, opts, val) => h('select', { id }, opts.map(([v, l]) => h('option', { value: v, selected: String(v) === String(val) }, l))),
      fld: (label, el) => h('label', { class: 'field' }, label, el),
      btn: (label, onclick, cls = 'btn') => h('button', { type: 'button', class: cls, onclick }, label),
      err: (e) => h('p', { class: 'bad', style: { margin: 0 } }, e && e.message ? e.message : String(e)),
      sub: (t) => h('h3', { style: { margin: '8px 0 0', fontSize: '15.5px' } }, t),
      li: (...k) => h('li', null, ...k),
      b: (t) => h('b', null, t),
      mono: (t) => h('span', { class: 'mono' }, t),
      table: (head, rows, o = {}) => h('div', { style: { overflowX: 'auto', maxWidth: '100%' } }, h('table', { class: 'grid' },
        head ? h('thead', null, h('tr', null, head.map((x) => h('th', null, x)))) : null,
        h('tbody', null, rows.map((r) => h('tr', null, r.map((c) => (c && c.td ? h('td', c.td, c.v) : h('td', o.mono ? { class: 'mono' } : null, c)))))))),
      readInt(el, lo, hi, name) {
        const v = Number(String(el.value).trim().replace('−', '-'));
        if (!Number.isInteger(v) || v < lo || v > hi) throw new Error(`${name} muss eine ganze Zahl von ${lo} bis ${hi} sein.`);
        return v;
      },
      askBtn: () => document.createTextNode(''),
    };
    return U;
  }

  /** Text: Formeln als $TeX$, Tabellen zeilenweise. */
  function plainText(el) {
    if (!el) return '';
    const c = el.cloneNode(true);
    c.querySelectorAll('math').forEach((m) => { const a = m.querySelector('annotation'); m.replaceWith(document.createTextNode(a ? ` $${a.textContent}$ ` : m.textContent)); });
    c.querySelectorAll('button.bit').forEach((b) => b.replaceWith(document.createTextNode(b.textContent)));
    c.querySelectorAll('button').forEach((b) => b.remove());
    c.querySelectorAll('td, th').forEach((x) => x.append(document.createTextNode(' | ')));
    c.querySelectorAll('li, tr, p, div, h3, h4, br, table').forEach((x) => x.append(document.createTextNode('\n')));
    return c.textContent.replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim().slice(0, 7000);
  }

  /** Übungsblock. gen() → { prompt: Node, placeholder, label, extra: [Node], check(ans) → {ok, msg}, solution() → Node } */
  function practice(U, pfx, gen) {
    const { h } = U;
    const promptBox = h('div');
    const ans = U.inp(pfx + '-ans', '', { style: { minWidth: '14em' } });
    const lab = h('span', null, 'Deine Antwort');
    const extra = h('div', { class: 'row' });
    const fb = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '8px' } });
    let task = null;
    const showSol = () => { try { return h('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px' } }, h('div', { class: 'note' }, 'Lösungsweg:'), task.solution()); } catch (e) { return U.err(e); } };
    const check = () => {
      if (!task) return;
      let r;
      try { if (!ans.value.trim()) throw new Error('Bitte zuerst eine Antwort eingeben.'); r = task.check(ans.value.trim()); } catch (e) { fb.replaceChildren(U.err(e)); return; }
      fb.replaceChildren(h('p', { class: r.ok ? 'ok' : 'bad', style: { margin: 0, fontWeight: 600 } }, r.ok ? 'Richtig!' : 'Leider falsch.' + (r.msg ? ' ' + r.msg : '')), showSol());
    };
    const next = () => {
      task = gen();
      promptBox.replaceChildren(task.prompt);
      ans.value = ''; ans.placeholder = task.placeholder || '';
      lab.textContent = task.label || 'Deine Antwort';
      extra.replaceChildren(...(task.extra || []));
      fb.replaceChildren();
    };
    ans.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); check(); } });
    next();
    return h('div', { class: 'out', style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
      h('div', { class: 'row', style: { justifyContent: 'space-between', alignItems: 'center' } }, h('b', null, 'Übung'), U.btn('Neue Aufgabe', next, 'btn secondary')),
      promptBox,
      h('div', { class: 'row' }, h('label', { class: 'field' }, lab, ans), extra, U.btn('Prüfen', check), U.btn('Lösung zeigen', () => fb.replaceChildren(showSol()), 'btn ghost')),
      fb);
  }

  const col = (h, ...k) => h('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } }, ...k);
  const BASES = Array.from({ length: 15 }, (_, i) => [i + 2, String(i + 2)]);

  // =====================================================================
  // 1 Stellenwert-Konverter
  // =====================================================================
  function convView(U, str, a, b) {
    const { h, T, li } = U;
    const r = parseBase(str, a);
    const dg = a === 10 ? null : splitDigits(str, a);
    const t = toBase(r, b, 24);
    const A = rabs(r);
    const srcTex = a === 10 ? texR(r) : `(${(dg.neg ? '-' : '') + '\\mathrm{' + dg.intStr + (dg.fracStr ? '.' + dg.fracStr : '') + '}'})_{${a}}`;
    const resText = fmtBR(t);
    const head = h('p', { style: { margin: 0, fontSize: '17px' } }, T(`${srcTex} = (${texBR(t)})_{${b}}`));
    const ol = h('ol', { class: 'steps' });
    if (r.n < 0n) ol.append(li('Vorzeichen merken (−) und mit dem Betrag weiterrechnen.'));
    if (a === b) ol.append(li('Quell- und Zielbasis sind gleich, es gibt nichts umzurechnen.'));
    else {
      if (a !== 10) {
        const parts = [U.b('Ins Dezimalsystem. ')];
        const ints = dg.int.length ? dg.int : [0];
        const N = A.n / A.d;
        if (ints.length === 1) parts.push(T(`\\text{Vorkommateil: } ${ints[0]}`));
        else if (ints.length <= 10) parts.push('Vorkommateil mit dem Horner-Schema (von links: mal Basis, plus nächste Ziffer): ', T(`${hornerTex(ints, a)} = ${N}`, true));
        else parts.push('Vorkommateil mit dem Horner-Schema (von links: mal Basis, plus nächste Ziffer):',
          U.table(['bisher', `· ${a} + Ziffer`, '= neu'], hornerSteps(ints, a).map((s) => [String(s.prev), `· ${a} + ${s.d}`, String(s.acc)]), { mono: true }));
        if (dg.frac.length) {
          const terms = dg.frac.map((d, i) => [d, i]).filter(([d]) => d).map(([d, i]) => `${d} \\cdot ${a}^{-${i + 1}}`);
          const fr = rsub(A, rint(N));
          const shown = terms.length > 10 ? terms.slice(0, 10).join(' + ') + ' + \\ldots' : (terms.join(' + ') || '0');
          parts.push('Nachkommateil über die Stellenwerte: ', T(`(0.\\mathrm{${dg.fracStr}})_{${a}} = ${shown} = ${texR(fr)}`, true));
        }
        parts.push(T(`\\text{Zusammen: } ${dg.neg ? '-' : ''}${texR(A)}`));
        if (!finiteIn(A, 10)) parts.push(h('div', { class: 'note' }, 'Der gekürzte Nenner enthält andere Primfaktoren als 2 und 5, daher ist die Dezimaldarstellung periodisch.'));
        ol.append(li(...parts));
      }
      if (b !== 10) {
        const N = t.N;
        if (N === 0n) ol.append(li(U.b('Ganzzahliger Teil: '), 'ist 0, also Vorkommastelle 0.'));
        else ol.append(li(U.b(`Ganzzahliger Teil: fortgesetzte Division durch ${b}. `),
          U.table([`${N} : ${b}`, 'Quotient', 'Rest'], t.div.map((s) => [`${s.n} : ${b}`, String(s.q), { td: { class: 'mono hl' }, v: DIG[Number(s.rem)] + (s.rem > 9n ? ` (${s.rem})` : '') }]), { mono: true }),
          h('div', null, 'Reste von unten nach oben gelesen: ', U.mono(t.intStr))));
        if (!isZ(t.fracPart)) {
          const rows = t.mul.map((s) => [`${fmtR(s.f)} · ${b}`, fmtR(s.prod), { td: { class: 'mono hl' }, v: DIG[s.digit] }]);
          const parts = [U.b(`Nachkommateil: fortgesetzte Multiplikation mit ${b}. `),
            U.table(['Rest · Basis', 'Ergebnis', 'Vorkommastelle'], rows, { mono: true }),
            h('div', null, 'Vorkommastellen von oben nach unten gelesen: ', U.mono('0.' + (t.periodStart >= 0 ? t.frac.slice(0, t.periodStart) + '(' + t.frac.slice(t.periodStart) + ')' : t.frac) + (t.truncated ? '…' : '')))];
          if (t.periodStart >= 0) parts.push(h('div', { class: 'warn' }, `Der Rest ${fmtR(t.mul[t.periodStart].f)} kommt ein zweites Mal vor (wie in Zeile ${t.periodStart + 1}). Ab dort wiederholt sich alles: Die Darstellung ist periodisch, Periode „${t.frac.slice(t.periodStart)}“.`));
          if (t.truncated) parts.push(h('div', { class: 'warn' }, `Nach 24 Stellen abgebrochen. ${finiteIn(t.fracPart, b) ? 'Die Darstellung ist endlich, aber länger.' : `Die Darstellung ist nicht endlich (der gekürzte Nenner ${t.fracPart.d} hat Primfaktoren, die ${b} nicht hat); die Periode ist länger als 24 Stellen.`}`));
          else if (t.periodStart >= 0) parts.push(h('div', { class: 'note' }, `Grund: Der gekürzte Nenner ${t.fracPart.d} enthält Primfaktoren, die ${b} nicht hat. Endlich ist eine Darstellung genau dann, wenn der Nenner nur Primfaktoren der Basis enthält.`));
          ol.append(li(...parts));
        }
      } else if (a !== 10) ol.append(li('Zielbasis 10: Das Ergebnis aus Schritt 1 ist schon die Antwort.'));
      const g = dg && grouping(dg, a, b);
      if (g) {
        const parts = [U.b('Abkürzung über Bitgruppen. ')];
        if (a !== 2) parts.push(`Jede Ziffer zur Basis ${a} ergibt ${g.ga} Bit: `, U.mono([...g.exInt.map((x) => `${x.digit}→${x.bits}`), ...(g.exFrac.length ? ['.', ...g.exFrac.map((x) => `${x.digit}→${x.bits}`)] : [])].join('  ')), h('br'),
          'Binär: ', U.mono(g.intBits + (g.fracBits ? '.' + g.fracBits : '')), h('br'));
        if (g.groups) parts.push(`Vom Komma aus in ${g.g}er-Gruppen (links und rechts mit Nullen auffüllen): `,
          U.mono(g.groups.int.map((x) => x.bits).join(' ') + (g.groups.frac.length ? ' . ' + g.groups.frac.map((x) => x.bits).join(' ') : '')), ' → ',
          U.mono(g.groups.int.map((x) => x.digit).join(' ') + (g.groups.frac.length ? ' . ' + g.groups.frac.map((x) => x.digit).join(' ') : '')),
          h('br'), 'Ergebnis: ', U.mono(g.result));
        ol.append(li(...parts));
      }
    }
    return { node: col(U.h, head, ol), text: `${resText} (Basis ${b})` };
  }

  BB.tool('gds-stellenwert', {
    title: 'Stellenwert-Konverter',
    blurb: 'Zahlen zwischen den Basen 2 bis 16 umrechnen: Horner-Schema, fortgesetzte Division und Multiplikation, Periode, Bitgruppen.',
    sections: ['gds-1'],
    mount(root, api) {
      const U = mkUI(api), { h } = api;
      const x = U.inp('gds-sw-x', '2026.8125', { style: { minWidth: '12em' } });
      const a = U.sel('gds-sw-a', BASES, 10), b = U.sel('gds-sw-b', BASES, 2);
      const out = h('div', { class: 'out' });
      let ctx = '';
      const render = () => {
        try {
          const v = convView(U, x.value, +a.value, +b.value);
          out.replaceChildren(v.node);
          ctx = `Stellenwert-Konverter: Eingabe (${x.value}) zur Basis ${a.value}, Ziel Basis ${b.value}. Ergebnis: ${v.text}\nSchritte:\n${plainText(v.node)}`;
        } catch (e) { out.replaceChildren(U.err(e)); ctx = `Stellenwert-Konverter: Eingabe „${x.value}“ zur Basis ${a.value} ergibt Fehler: ${e.message}`; }
      };
      x.oninput = render; a.onchange = render; b.onchange = render;
      const swap = U.btn('⇄ tauschen', () => {
        try { const v = convView(U, x.value, +a.value, +b.value); const t = toBase(parseBase(x.value, +a.value), +b.value, 24); if (!t.truncated && t.periodStart < 0) x.value = fmtBR(t).replace('−', '-'); } catch (e) { /* Eingabe bleibt */ }
        const t = a.value; a.value = b.value; b.value = t; render();
      }, 'btn ghost');
      const presets = h('div', { class: 'row' }, h('span', { class: 'note' }, 'Beispiele:'),
        ...[['2026.8125', 10, 2], ['0.1', 10, 2], ['11111101010', 2, 16], ['7EA', 16, 8], ['110101', 2, 10], ['0.1', 3, 10]].map(([v, aa, bb]) =>
          U.btn(`(${v})${String(aa).split('').map((c) => '₀₁₂₃₄₅₆₇₈₉'[c]).join('')} → ${bb}`, () => { x.value = v; a.value = aa; b.value = bb; render(); }, 'btn ghost')));
      render();
      const gen = () => {
        const kinds = [
          () => ({ src: String(ri(20, 1023)), a: 10, b: pick([2, 8, 16]) }),
          () => ({ src: ri(32, 1023).toString(2), a: 2, b: 10 }),
          () => ({ src: ri(16, 4095).toString(16).toUpperCase(), a: 16, b: 2 }),
          () => ({ src: ri(64, 4095).toString(2), a: 2, b: pick([8, 16]) }),
          () => { const j = ri(2, 5); const k = ri(0, 2 ** (j - 1) - 1) * 2 + 1; return { src: fmtR(R(ri(0, 20) * 2 ** j + k, 2 ** j)), a: 10, b: 2 }; },
        ];
        const tk = pick(kinds)();
        const val = parseBase(tk.src, tk.a);
        return {
          prompt: h('p', { style: { margin: 0 } }, 'Rechne ', U.T(`(\\mathrm{${tk.src}})_{${tk.a}}`), ` in die Basis ${tk.b} um.`),
          placeholder: `Ziffern zur Basis ${tk.b}`,
          label: `Ergebnis zur Basis ${tk.b}`,
          check: (s) => {
            let v; try { v = parseBase(s, tk.b); } catch (e) { throw new Error(`Deine Eingabe ist keine Zahl zur Basis ${tk.b}: ${e.message}`); }
            return { ok: req(v, val), msg: req(v, val) ? '' : `Richtig ist ${fmtBR(toBase(val, tk.b))}.` };
          },
          solution: () => convView(U, tk.src, tk.a, tk.b).node,
        };
      };
      root.append(
        h('div', { class: 'row' }, U.fld('Zahl', x), U.fld('von Basis', a), U.fld('nach Basis', b), swap),
        presets, out,
        h('div', { class: 'row' }, U.askBtn(() => [ctx, 'Erklär mir diese Umrechnung Schritt für Schritt. Warum funktionieren Horner-Schema, fortgesetzte Division und Multiplikation?'])),
        practice(U, 'gds-sw-ue', gen));
    },
  });

  // =====================================================================
  // 2 Ganzzahl-Darstellungen und Zweierkomplement-Arithmetik
  // =====================================================================
  function powersSum(bits, from = 0) {
    const n = bits.length, t = [];
    for (let i = from; i < n; i++) if (bits[i] === '1') t.push(String(2 ** (n - 1 - i)));
    return t.length ? t.join(' + ') : '0';
  }
  function interpRows(U, bits, k) {
    const n = bits.length, msb = bits[0] === '1', u = parseInt(bits, 2);
    const fmtv = (d) => (d.negZero ? '−0' : minus(d.v));
    const rows = [];
    rows.push(['vorzeichenlos', String(u), `${powersSum(bits)} = ${u}`]);
    const vb = decodeInt(bits, 'vb'); rows.push(['Vorzeichen + Betrag', fmtv(vb), `Vorzeichen ${bits[0]} (${msb ? '−' : '+'}), Betrag ${bits.slice(1)} = ${powersSum(bits, 1)} = ${Math.abs(vb.v)}`]);
    const ek = decodeInt(bits, 'ek'); rows.push(['Einerkomplement', fmtv(ek), msb ? `erstes Bit 1, also negativ: invertiert ${invBits(bits)} = ${2 ** n - 1 - u}, Wert −${2 ** n - 1 - u}` : 'erstes Bit 0: wie vorzeichenlos']);
    const zk = decodeInt(bits, 'zk'); rows.push(['Zweierkomplement', fmtv(zk), msb ? `−${2 ** (n - 1)}${bits.slice(1).includes('1') ? ' + ' + powersSum(bits, 1) : ''} = ${minus(zk.v)}` : 'erstes Bit 0: wie vorzeichenlos']);
    const ex = decodeInt(bits, 'ex', k); rows.push([`Exzess-${k}`, minus(ex.v), `${u} − ${k} = ${minus(ex.v)}`]);
    return rows;
  }
  function addGrid(U, n, rows, carries) {
    // rows: [[label, bits]]; carries: c-Array (Länge n+1)
    const { h } = U;
    const head = ['', 'c', ...Array.from({ length: n }, (_, i) => String(n - 1 - i))];
    const carryRow = ['Übertrag', { td: { class: 'mono hl' }, v: String(carries[n]) }, ...Array.from({ length: n }, (_, i) => {
      const idx = n - 1 - i; // Bitposition
      return { td: { class: 'mono' + (idx === n - 1 ? ' hl' : ''), style: 'color: var(--muted)' }, v: String(carries[idx]) };
    })];
    const body = rows.map(([lab, bits, extra]) => [lab, extra == null ? '' : { td: { class: 'mono' }, v: extra }, ...[...bits].map((c) => ({ td: { class: 'mono' }, v: c }))]);
    return h('div', { style: { overflowX: 'auto', maxWidth: '100%' } }, h('table', { class: 'grid' },
      h('thead', null, h('tr', null, head.map((x) => h('th', null, x)))),
      h('tbody', null, [carryRow, ...body].map((r, j) => h('tr', { style: j === body.length ? { borderTop: '2px solid var(--ink)' } : null }, r.map((c) => (c && c.td ? h('td', c.td, c.v) : h('td', null, c))))))));
  }
  function zkView(U, a, b, op, n) {
    const { h, li } = U;
    const z = zkAddSub(a, b, op, n);
    const ol = h('ol', { class: 'steps' });
    ol.append(li(`Operanden im Zweierkomplement (${n} Bit): a = ${minus(a)} → `, U.mono(z.A), `, b = ${minus(b)} → `, U.mono(z.Bb), '.'));
    if (op === '-') ol.append(li('Subtraktion als Addition: ', U.T('a - b = a + \\overline{b} + 1'), '. Bits von b invertieren: ', U.mono(z.B2), ', die +1 kommt als Übertrag c₀ = 1 ins niedrigste Bit.'));
    ol.append(li('Bitweise addieren wie bei vorzeichenlosen Zahlen; der Übertrag aus dem höchsten Bit (Spalte c) wird ignoriert:',
      addGrid(U, n, [['a', z.A], [op === '-' ? '¬b' : 'b', z.B2], ['Ergebnis', z.sum]], z.c)));
    ol.append(li(U.b('Überlauf, Vorzeichenregel: '), `Vorzeichen der Summanden ${z.A[0]} und ${z.B2[0]}${z.A[0] === z.B2[0] ? ` (gleich), Ergebnis ${z.sum[0]}` : ' (verschieden) → kein Überlauf möglich'}${z.A[0] === z.B2[0] ? (z.ovSign ? ' (anders) → Überlauf.' : ' (gleich) → kein Überlauf.') : '.'}`));
    ol.append(li(U.b('Überlauf, Übertragsregel: '), `Übertrag in das höchste Bit c${String(n - 1).split('').map((c) => '₀₁₂₃₄₅₆₇₈₉'[c]).join('')} = ${z.c[n - 1]}, aus dem höchsten Bit c${String(n).split('').map((c) => '₀₁₂₃₄₅₆₇₈₉'[c]).join('')} = ${z.c[n]} → ${z.ovCarry ? 'verschieden: Überlauf.' : 'gleich: kein Überlauf.'}`));
    const [lo, hi] = intRange('zk', n);
    ol.append(li('Ergebnis ', U.mono(z.sum), ` als Zweierkomplement: ${minus(z.val)}. Exakt wäre ${minus(z.exact)}. `,
      z.overflow ? h('span', { class: 'bad' }, `Überlauf: ${minus(z.exact)} liegt außerhalb von ${minus(lo)} … ${hi}; das Ergebnis ist um ${2 ** n} verschoben.`) : h('span', { class: 'ok' }, 'Kein Überlauf, das Ergebnis stimmt.')));
    return { node: ol, z };
  }
  function ekView(U, a, b, op, n) {
    const { h, li } = U;
    const z = ekAddSub(a, b, op, n);
    const ol = h('ol', { class: 'steps' });
    ol.append(li(`Operanden im Einerkomplement: a = ${minus(a)} → `, U.mono(z.A), `, b = ${minus(b)} → `, U.mono(z.Bb), op === '-' ? ['; für −b alle Bits invertieren: ', U.mono(z.B2)] : '', '.'));
    ol.append(li('Addieren:', addGrid(U, n, [['a', z.A], [op === '-' ? '−b' : 'b', z.B2], ['Summe', z.first.sum]], z.first.c)));
    if (z.second) ol.append(li(U.b('End-around carry: '), 'Übertrag aus dem höchsten Bit ist 1, er wird hinten wieder addiert:', addGrid(U, n, [['Summe', z.first.sum], ['+1', binStr(1, n)], ['Ergebnis', z.second.sum]], z.second.c)));
    else ol.append(li('Kein Übertrag aus dem höchsten Bit, also kein End-around carry.'));
    ol.append(li('Ergebnis ', U.mono(z.sum), ` = ${z.negZero ? '−0 (die zweite Null)' : minus(z.val)}, exakt ${minus(z.exact)}. Vorzeichenregel: `,
      z.overflow ? h('span', { class: 'bad' }, 'Überlauf (gleiche Vorzeichen der Summanden, anderes im Ergebnis).') : h('span', { class: 'ok' }, 'kein Überlauf.')));
    return { node: ol, z };
  }

  BB.tool('gds-ganzzahl', {
    title: 'Ganzzahl-Darstellungen',
    blurb: 'Vorzeichen + Betrag, Einer-, Zweierkomplement und Exzess für n Bit; klickbare Bits; Zweierkomplement-Addition mit Überlauf.',
    sections: ['gds-1', 'gds-checkliste'],
    mount(root, api) {
      const U = mkUI(api), { h, li } = U;
      const nIn = U.num('gds-gz-n', 8, 4, 16), kIn = U.num('gds-gz-k', 128, 0, 65535, '6em'), xIn = U.inp('gds-gz-x', '-45', { style: { width: '7em' } });
      let lastN = 8;
      const repOut = h('div', { class: 'out' });
      const bitsBox = h('div', { class: 'bits', role: 'group', 'aria-label': 'Bitmuster, klickbar' });
      const interpOut = h('div');
      const aIn = U.inp('gds-gz-a', '100', { style: { width: '6em' } }), bIn = U.inp('gds-gz-b', '50', { style: { width: '6em' } });
      const opIn = U.sel('gds-gz-op', [['+', '+'], ['-', '−']], '+');
      const addOut = h('div', { class: 'out' });
      let cur = '11010011', ctxRep = '', ctxAdd = '';
      const readX = (el, name) => { const s = cleanNum(el.value); if (!/^[+-]?\d+$/.test(s)) throw new Error(`${name} muss eine ganze Zahl sein.`); return Number(s); };
      const params = () => {
        const n = U.readInt(nIn, 4, 16, 'n');
        if (n !== lastN) { if (Number(kIn.value) === 2 ** (lastN - 1)) kIn.value = 2 ** (n - 1); lastN = n; }
        const k = U.readInt(kIn, 0, 2 ** n - 1, 'Der Exzess');
        return { n, k };
      };
      const drawBits = () => {
        let k, n = cur.length;
        try { k = params().k; } catch (e) { k = 2 ** (n - 1); }
        bitsBox.replaceChildren(...[...cur].map((c, i) => h('button', {
          type: 'button', class: 'bit' + (c === '1' ? ' on' : '') + (i > 0 && (n - i) % 4 === 0 ? ' sep' : ''), title: `Bit ${n - 1 - i} (Gewicht ${2 ** (n - 1 - i)})`, 'aria-pressed': String(c === '1'),
          onclick: () => { cur = cur.slice(0, i) + (c === '1' ? '0' : '1') + cur.slice(i + 1); drawBits(); },
        }, c)));
        interpOut.replaceChildren(U.table(['Interpretation', 'Wert', 'Rechnung'], interpRows(U, cur, k).map(([a, b, c]) => [a, { td: { class: 'mono hl' }, v: b }, { td: { style: 'text-align:left' }, v: c }])));
      };
      const renderRep = () => {
        try {
          const { n, k } = params();
          const x = readX(xIn, 'x');
          if (cur.length !== n) cur = encodeInt(Math.max(Math.min(x, 2 ** (n - 1) - 1), -(2 ** (n - 1))), 'zk', n);
          const abs = Math.abs(x);
          const rows = [['vb', 'Vorzeichen + Betrag'], ['ek', 'Einerkomplement'], ['zk', 'Zweierkomplement'], ['ex', `Exzess-${k}`]].map(([kind, name]) => {
            const [lo, hi] = intRange(kind, n, k);
            const bits = encodeInt(x, kind, n, k);
            let how = '';
            if (bits) {
              if (kind === 'vb') how = `Vorzeichenbit ${x < 0 ? 1 : 0}, Betrag ${abs} mit ${n - 1} Bit: ${binStr(abs, n - 1)}`;
              if (kind === 'ek') how = x >= 0 ? 'x ≥ 0: einfach binär' : `${binStr(abs, n)} invertieren`;
              if (kind === 'zk') how = x >= 0 ? 'x ≥ 0: einfach binär' : `invertieren ${invBits(binStr(abs, n))}, dann +1`;
              if (kind === 'ex') how = `${minus(x)} + ${k} = ${x + k} vorzeichenlos`;
            }
            const load = bits ? U.btn('→ Bits', () => { cur = bits; drawBits(); }, 'btn ghost') : '';
            return [name, `${minus(lo)} … ${hi}${kind === 'vb' || kind === 'ek' ? ', zwei Nullen' : ''}`,
              bits ? { td: { class: 'mono hl' }, v: bits.replace(/(.{4})(?=.)/g, '$1 ') } : { td: { class: 'bad' }, v: 'nicht darstellbar' },
              { td: { style: 'text-align:left' }, v: how }, { td: null, v: load }];
          });
          const tbl = U.table(['Darstellung', `Bereich bei ${n} Bit`, `${minus(x)} als Bitmuster`, 'so geht’s', ''], rows);
          const hint = h('p', { class: 'note', style: { margin: 0 } }, `Ausgangspunkt: |x| = ${abs} = (${abs < 2 ** n ? binStr(abs, n) : abs.toString(2)})₂. ` + (k === 2 ** (n - 1) ? `Bei Exzess 2^(n−1) = ${k} unterscheidet sich die Exzessdarstellung vom Zweierkomplement nur im ersten Bit.` : ''));
          repOut.replaceChildren(col(h, tbl, hint));
          drawBits();
          ctxRep = `Ganzzahl-Darstellungen, n = ${n} Bit, Exzess ${k}, x = ${x}.\n${plainText(tbl)}\nKlickbares Bitmuster ${cur}:\n${plainText(interpOut)}`;
        } catch (e) { repOut.replaceChildren(U.err(e)); ctxRep = 'Fehler: ' + e.message; }
      };
      const renderAdd = () => {
        try {
          const { n } = params();
          const a = readX(aIn, 'a'), b = readX(bIn, 'b'), op = opIn.value;
          const zk = zkView(U, a, b, op, n);
          let ekNode;
          try { ekNode = ekView(U, a, b, op, n).node; } catch (e) { ekNode = U.err(e); }
          const ek = h('details', null, h('summary', { style: { cursor: 'pointer', fontWeight: 600 } }, 'Zum Vergleich: dieselbe Rechnung im Einerkomplement'), ekNode);
          addOut.replaceChildren(col(h, U.sub(`Zweierkomplement: ${minus(a)} ${op === '-' ? '−' : '+'} ${minus(b)} mit ${n} Bit`), zk.node, ek));
          ctxAdd = `Zweierkomplement-Rechnung ${a} ${op} ${b} mit ${n} Bit.\n${plainText(zk.node)}\nEinerkomplement:\n${plainText(ekNode)}`;
        } catch (e) { addOut.replaceChildren(U.err(e)); ctxAdd = 'Fehler: ' + e.message; }
      };
      nIn.oninput = () => { renderRep(); renderAdd(); };
      kIn.oninput = renderRep; xIn.oninput = renderRep;
      aIn.oninput = renderAdd; bIn.oninput = renderAdd; opIn.onchange = renderAdd;
      renderRep(); renderAdd();

      const gen = () => {
        const n = 8, k = 128, kinds = ['vb', 'ek', 'zk', 'ex'];
        const type = pick(['enc', 'enc', 'dec', 'dec', 'add']);
        if (type === 'enc') {
          const kind = pick(kinds); const [lo, hi] = intRange(kind, n, k);
          let x; do { x = ri(lo, Math.min(hi, 60)); } while (x === 0 || (x > 0 && Math.random() < 0.7));
          const sol = encodeInt(x, kind, n, k);
          return {
            prompt: h('p', { style: { margin: 0 } }, `Stelle ${minus(x)} mit 8 Bit dar: `, U.b(kind === 'ex' ? 'Exzess-128' : REP_NAMES[kind]), '.'),
            placeholder: 'z. B. 1101 0011', label: '8 Bit',
            check: (s) => { const t = s.replace(/\s/g, ''); if (!/^[01]{8}$/.test(t)) throw new Error('Bitte genau 8 Bits (0/1) eingeben.'); return { ok: t === sol, msg: t === sol ? '' : `Richtig ist ${sol}.` }; },
            solution: () => { const ol = h('ol', { class: 'steps' }); const abs = Math.abs(x);
              ol.append(li(`|x| = ${abs} = ${binStr(abs, 8)}`));
              if (kind === 'vb') ol.append(li(`Vorzeichenbit ${x < 0 ? 1 : 0}, dann der Betrag mit 7 Bit: ${binStr(abs, 7)} → ${sol}`));
              if (kind === 'ek') ol.append(li(x < 0 ? `negativ: alle Bits invertieren → ${sol}` : `positiv: unverändert → ${sol}`));
              if (kind === 'zk') ol.append(li(x < 0 ? `negativ: invertieren ${invBits(binStr(abs, 8))}, dann +1 → ${sol}` : `positiv: unverändert → ${sol}`));
              if (kind === 'ex') ol.append(li(`x + 128 = ${x + 128} = ${sol}`));
              return ol; },
          };
        }
        if (type === 'dec') {
          const kind = pick(kinds); let bits;
          do { bits = binStr(ri(0, 255), 8); } while ((kind === 'vb' && bits === '10000000') || (kind === 'ek' && bits === '11111111'));
          const v = decodeInt(bits, kind, k).v;
          return {
            prompt: h('p', { style: { margin: 0 } }, 'Welchen Wert hat ', U.mono(bits), ' als ', U.b(kind === 'ex' ? 'Exzess-128' : REP_NAMES[kind]), ' (8 Bit)?'),
            placeholder: 'ganze Zahl', label: 'Wert',
            check: (s) => { const t = cleanNum(s); if (!/^[+-]?\d+$/.test(t)) throw new Error('Bitte eine ganze Zahl eingeben.'); return { ok: Number(t) === v, msg: Number(t) === v ? '' : `Richtig ist ${minus(v)}.` }; },
            solution: () => U.table(['Interpretation', 'Wert', 'Rechnung'], interpRows(U, bits, k).map(([a, b, c]) => [a, { td: { class: 'mono hl' }, v: b }, { td: { style: 'text-align:left' }, v: c }])),
          };
        }
        const a = ri(-128, 127), b = ri(-128, 127), op = pick(['+', '+', '-']);
        const z = zkAddSub(a, b, op, 8);
        const ov = U.sel('gds-gz-ue-ov', [['', '– wählen –'], ['ja', 'ja'], ['nein', 'nein']], '');
        return {
          prompt: h('p', { style: { margin: 0 } }, 'Berechne im Zweierkomplement mit 8 Bit: ', U.mono(`${encodeInt(a, 'zk', 8)} ${op === '-' ? '−' : '+'} ${encodeInt(b, 'zk', 8)}`), ` (also ${minus(a)} ${op === '-' ? '−' : '+'} ${minus(b)}). Gib die 8 Ergebnisbits an und ob ein Überlauf entsteht.`),
          placeholder: '8 Bit', label: 'Ergebnisbits',
          extra: [U.fld('Überlauf?', ov)],
          check: (s) => {
            const t = s.replace(/\s/g, '');
            if (!/^[01]{8}$/.test(t)) throw new Error('Bitte genau 8 Bits (0/1) eingeben.');
            if (!ov.value) throw new Error('Bitte auch „Überlauf?“ beantworten.');
            const ok = t === z.sum && (ov.value === 'ja') === z.overflow;
            return { ok, msg: ok ? '' : `Richtig: ${z.sum}, Überlauf ${z.overflow ? 'ja' : 'nein'}.` };
          },
          solution: () => zkView(U, a, b, op, 8).node,
        };
      };

      root.append(
        h('div', { class: 'row' }, U.fld('n (Bit)', nIn), U.fld('Exzess k', kIn), U.fld('Zahl x', xIn)),
        repOut,
        U.sub('Bitmuster anklicken: ein Muster, fünf Bedeutungen'),
        bitsBox, interpOut,
        h('div', { class: 'row' }, U.askBtn(() => [ctxRep, 'Erklär mir die Darstellungen dieser Zahl und warum das Bitmuster je nach Interpretation einen anderen Wert hat.'])),
        U.sub('Zweierkomplement-Addition und -Subtraktion'),
        h('div', { class: 'row' }, U.fld('a', aIn), U.fld('Operation', opIn), U.fld('b', bIn),
          h('span', { class: 'note' }, 'Beispiele: '),
          U.btn('−45 + 20', () => { aIn.value = '-45'; bIn.value = '20'; opIn.value = '+'; renderAdd(); }, 'btn ghost'),
          U.btn('100 + 50', () => { aIn.value = '100'; bIn.value = '50'; opIn.value = '+'; renderAdd(); }, 'btn ghost'),
          U.btn('−100 − 50', () => { aIn.value = '-100'; bIn.value = '50'; opIn.value = '-'; renderAdd(); }, 'btn ghost')),
        addOut,
        h('div', { class: 'row' }, U.askBtn(() => [ctxAdd, 'Erklär mir diese Rechnung, insbesondere wie man den Überlauf mit beiden Regeln erkennt.'])),
        practice(U, 'gds-gz-ue', gen));
    },
  });

  // =====================================================================
  // 3 Gleitkomma-Labor
  // =====================================================================
  function fpSvg(list, P, logScale) {
    const vals = list.map((x) => x.value);
    const vmax = P.xmax, pad = 28;
    const num = (r) => Number(r.n) / Number(r.d);
    let W = 680, X;
    if (logScale) {
      const lo = Math.log2(num(vals[0])), hi = Math.log2(num(vmax));
      W = Math.max(680, Math.min(2400, Math.round((hi - lo) * 90) + 2 * pad));
      X = (v) => pad + (hi === lo ? 0 : (Math.log2(num(v)) - lo) / (hi - lo)) * (W - 2 * pad);
    } else {
      const minGap = num(list.reduce((m, x) => (rcmp(x.gap, m) < 0 ? x.gap : m), list[0].gap));
      W = Math.max(680, Math.min(2400, Math.round((num(vmax) / minGap) * 5) + 2 * pad));
      X = (v) => pad + (num(v) / num(vmax)) * (W - 2 * pad);
    }
    const y = 52, H = 96;
    const parts = [`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Zahlenstrahl der positiven Zahlen">`,
      `<rect x="0" y="0" width="${W}" height="${H}" fill="var(--surface)"/>`,
      `<line x1="${pad - 8}" y1="${y}" x2="${W - pad + 8}" y2="${y}" stroke="var(--ink)" stroke-width="1" fill="none"/>`,
      `<rect x="${pad}" y="8" width="10" height="10" fill="var(--accent)"/><text x="${pad + 14}" y="17" fill="var(--muted)" style="font-family: var(--mono); font-size: 11px">normalisiert</text>`,
      `<rect x="${pad + 120}" y="8" width="10" height="10" fill="var(--info)"/><text x="${pad + 134}" y="17" fill="var(--muted)" style="font-family: var(--mono); font-size: 11px">denormalisiert</text>`,
      `<text x="${W - pad}" y="17" text-anchor="end" fill="var(--muted)" style="font-family: var(--mono); font-size: 11px">${logScale ? 'logarithmische Skala' : 'lineare Skala'}</text>`];
    if (!logScale) parts.push(`<rect x="${pad - 1}" y="${y - 12}" width="2" height="24" fill="var(--ink)"/><text x="${pad}" y="${y + 28}" text-anchor="middle" fill="var(--ink)" style="font-family: var(--mono); font-size: 11px">0</text>`);
    let lastLab = -1e9;
    for (const it of list) {
      const x = X(it.value), start = !it.denorm && /^1(\.0*)?$/.test(it.mant);
      const hgt = start ? 22 : 14;
      parts.push(`<rect x="${(x - 1).toFixed(2)}" y="${y - hgt / 2}" width="2" height="${hgt}" fill="${it.denorm ? 'var(--info)' : 'var(--accent)'}"><title>${fmtR(it.value)} = ${it.mant}·2^${it.e}</title></rect>`);
      const isMax = req(it.value, vmax);
      if ((start || isMax) && x - lastLab > 34) {
        parts.push(`<text x="${x.toFixed(2)}" y="${y + 28}" text-anchor="middle" fill="var(--muted)" style="font-family: var(--mono); font-size: 11px">${esc0(fmtR(it.value))}</text>`);
        lastLab = x;
      }
    }
    parts.push('</svg>');
    return parts.join('');
  }
  const esc0 = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function fpKennwerte(U, p, emin, emax, denorm, P, list) {
    const { h, T } = U;
    const pos = list.length, nN = list.filter((x) => !x.denorm).length, nD = pos - nN;
    const rows = [
      ['Anzahl normalisierter Zahlen (mit ±0)', `2 + 2(b-1)\\,b^{p-1}(e_{\\max}-e_{\\min}+1) = 2 + 2\\cdot 1\\cdot 2^{${p - 1}}\\cdot(${emax}-${pn(emin)}+1) = ${P.nNorm}`, `Tabelle: ${nN} positive, mal 2, plus ±0`],
      ['Anzahl denormalisierter Zahlen', denorm ? `2(b^{p-1}-1) = 2(2^{${p - 1}}-1) = ${P.nDen}` : '\\mathit{denorm} = \\text{false} \\Rightarrow 0', `Tabelle: ${nD} positive, mal 2`],
      ['größte Zahl', `x_{\\max} = b(1-b^{-p})\\cdot b^{e_{\\max}} = 2(1-2^{-${p}})\\cdot 2^{${emax}} = ${texR(P.xmax)}`, ''],
      ['kleinste positive normalisierte Zahl', `x_{\\min} = b^{e_{\\min}} = 2^{${emin}} = ${texR(P.xmin)}`, ''],
      ['kleinste positive denormalisierte Zahl', denorm ? `b^{e_{\\min}-p+1} = 2^{${emin}-${p}+1} = 2^{${emin - p + 1}} = ${texR(P.dmin)}` : '\\text{keine (denorm = false)}', ''],
      ['ulp (Abstand der Mantissen)', `b^{1-p} = 2^{1-${p}} = ${texR(P.ulp)}`, ''],
      ['Abstand in [b^e, b^{e+1})', `b^{e-p+1} = 2^{e-${p - 1}}`, `z. B. e = ${emax}: ${fmtR(rpow(2, emax - p + 1))}`],
    ];
    return U.table(['Größe', 'Formel, eingesetzt (b = 2)', 'Kontrolle'], rows.map(([a, f, c]) => [{ td: { style: 'text-align:left' }, v: a }, { td: { style: 'text-align:left', html: U.T(f).innerHTML } }, { td: { class: 'note' }, v: c }]));
  }

  BB.tool('gds-fplabor', {
    title: 'Gleitkomma-Labor F(2, p, e_min, e_max, denorm)',
    blurb: 'Kleine Gleitkommasysteme vollständig auflisten, auf dem Zahlenstrahl sehen und die Kennwerte mit den Formeln nachrechnen.',
    sections: ['gds-1', 'gds-checkliste'],
    mount(root, api) {
      const U = mkUI(api), { h, T } = U;
      const pIn = U.num('gds-fp-p', 3, 1, 6), eminIn = U.num('gds-fp-emin', -1, -6, 0), emaxIn = U.num('gds-fp-emax', 1, 0, 6);
      const dIn = h('input', { type: 'checkbox', id: 'gds-fp-den', checked: true });
      const scaleIn = U.sel('gds-fp-scale', [['lin', 'linear'], ['log', 'logarithmisch']], 'lin');
      const xIn = U.inp('gds-fp-x', '2.7', { style: { width: '8em' } });
      const out = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } });
      const rOut = h('div', { class: 'out' });
      let ctx = '', ctxR = '', sys = null;
      const render = () => {
        try {
          const p = U.readInt(pIn, 1, 6, 'p'), emin = U.readInt(eminIn, -6, 0, 'e_min'), emax = U.readInt(emaxIn, 0, 6, 'e_max'), denorm = dIn.checked;
          const list = fpList(p, emin, emax, denorm), P = fpParams(p, emin, emax, denorm);
          sys = { p, emin, emax, denorm, list, P };
          const title = T(`F(2, ${p}, ${emin}, ${emax}, \\text{${denorm}})`);
          const byE = [];
          if (denorm && p > 1) byE.push({ lab: `${emin} (denorm.)`, items: list.filter((x) => x.denorm), gap: rpow(2, emin - p + 1) });
          for (let e = emin; e <= emax; e++) byE.push({ lab: String(e), items: list.filter((x) => !x.denorm && x.e === e), gap: rpow(2, e - p + 1) });
          const sumTbl = U.table(['e', 'Mantissen', 'Werte', 'Abstand'], byE.map((g) => [minus(g.lab), { td: { class: 'mono', style: 'text-align:left' }, v: g.items.map((x) => x.mant).join(', ') }, { td: { class: 'mono', style: 'text-align:left' }, v: g.items.map((x) => fmtR(x.value)).join(', ') }, { td: { class: 'mono' }, v: fmtR(g.gap) }]));
          const full = h('details', { open: list.length <= 16 ? true : null }, h('summary', { style: { cursor: 'pointer', fontWeight: 600 } }, `Alle ${list.length} positiven Zahlen einzeln`),
            U.table(['e', 'Mantisse m₀.m₁…', 'Wert', 'Abstand zur nächsten', 'denormalisiert?'], list.map((x, i) => [minus(x.e), { td: { class: 'mono' }, v: x.mant }, { td: { class: 'mono' + (x.denorm ? ' hl' : '') }, v: fmtR(x.value) }, { td: { class: 'mono' }, v: i < list.length - 1 ? fmtR(rsub(list[i + 1].value, x.value)) : '–' }, x.denorm ? 'ja' : '–'])));
          const svg = h('div', { class: 'svgwrap', html: fpSvg(list, P, scaleIn.value === 'log') });
          const kw = fpKennwerte(U, p, emin, emax, denorm, P, list);
          out.replaceChildren(h('p', { style: { margin: 0 } }, 'System ', title, `: ${list.length} positive Zahlen, insgesamt mit Vorzeichen und ±0: ${P.nNorm + P.nDen}.`),
            svg, h('p', { class: 'note', style: { margin: 0 } }, 'Der absolute Abstand wächst mit dem Betrag (er verdoppelt sich bei jeder Zweierpotenz), der relative bleibt ungefähr gleich. Ohne denormalisierte Zahlen klafft zwischen 0 und x_min eine Lücke.'),
            U.sub('Kennwerte nach den Formeln'), kw, U.sub('Positive Zahlen nach Exponent'), sumTbl, full);
          ctx = `Gleitkomma-Labor F(2, ${p}, ${emin}, ${emax}, ${denorm}).\nKennwerte:\n${plainText(kw)}\nZahlen:\n${plainText(sumTbl)}`;
          renderR();
        } catch (e) { out.replaceChildren(U.err(e)); ctx = 'Fehler: ' + e.message; sys = null; }
      };
      const renderR = () => {
        if (!sys) { rOut.replaceChildren(); return; }
        try {
          const x = parseDecimal(xIn.value), { p, emin, emax, denorm, P } = sys;
          const r = roundBin(x, p, emin, emax, denorm);
          const neg = x.n < 0n, s = (v) => (neg ? rneg(v) : v);
          const ol = h('ol', { class: 'steps' });
          if (isZ(x)) ol.append(U.li('0 liegt in F, □0 = 0.'));
          else if (r.inf) ol.append(U.li(`|x| = ${fmtR(rabs(x))} ist größer als x_max = ${fmtR(P.xmax)} (bzw. rundet darüber hinaus): `, h('span', { class: 'bad' }, `Überlauf, □x = ${neg ? '−' : '+'}∞.`)));
          else {
            const x1 = s(r.x1), x2 = s(r.x2), lo = neg ? x2 : x1, hi = neg ? x1 : x2;
            if (r.exact) ol.append(U.li(`x = ${fmtR(x)} liegt in F (Projektivität: □x = x).`));
            else {
              ol.append(U.li(`Nachbarn in F: x₁ = ${fmtR(lo)} < x < x₂ = ${fmtR(hi)}${r.gap ? ' (Lücke zwischen 0 und x_min, weil denorm = false)' : (rcmp(rabs(x), P.xmin) < 0 ? ' (im denormalisierten Bereich)' : '')}.`));
              ol.append(U.li(`Mitte ${fmtR(radd(lo, rdiv(rsub(hi, lo), rint(2))))}: x liegt ${r.tie ? 'genau auf der Mitte → round to even (letzte Mantissenstelle gerade)' : 'näher an ' + (r.up !== neg ? 'x₂' : 'x₁')}.`));
            }
            const err = rabs(rsub(r.value, x));
            ol.append(U.li(U.b(`□x = ${fmtR(r.value)}`), `, ε(x) = |□x − x| = ${fmtR(err)}, ρ(x) = ε(x)/|x| = ${isZ(x) ? '–' : pct(rdiv(err, rabs(x)))}`,
              rcmp(rabs(x), P.xmin) >= 0 ? ['  (Schranke ', U.T(`\\tfrac12 b^{1-p} = 2^{-${p}} = ${texR(rpow(2, -p))}`), ')'] : '  (im denormalisierten Bereich gilt die Schranke für ρ nicht)'));
          }
          rOut.replaceChildren(ol);
          ctxR = `Runden in F(2, ${p}, ${emin}, ${emax}, ${denorm}) mit optimaler Rundung (round to even), x = ${xIn.value}:\n${plainText(ol)}`;
        } catch (e) { rOut.replaceChildren(U.err(e)); ctxR = ''; }
      };
      [pIn, eminIn, emaxIn].forEach((el) => (el.oninput = render));
      dIn.onchange = render; scaleIn.onchange = render; xIn.oninput = renderR;
      render();
      const gen = () => {
        const p = ri(2, 4), emin = ri(-3, -1), emax = ri(1, 3), denorm = Math.random() < 0.6;
        const P = fpParams(p, emin, emax, denorm);
        const qs = [
          ['wie viele normalisierte Zahlen (einschließlich ±0) es gibt', rint(P.nNorm)],
          ['die größte Zahl x_max', P.xmax],
          ['die kleinste positive normalisierte Zahl x_min', P.xmin],
          ['den Abstand benachbarter Zahlen im Intervall [2, 4)', rpow(2, 1 - p + 1)],
        ];
        if (denorm) qs.push(['wie viele denormalisierte Zahlen es gibt', rint(P.nDen)], ['die kleinste positive denormalisierte Zahl', P.dmin]);
        const [q, val] = pick(qs);
        return {
          prompt: h('p', { style: { margin: 0 } }, 'Bestimme für ', T(`F(2, ${p}, ${emin}, ${emax}, \\text{${denorm}})`), ` ${q}.`),
          placeholder: 'z. B. 3.5, 7/2 oder 2^-3', label: 'Antwort',
          check: (s) => {
            const t = cleanNum(s); const m = t.match(/^2\^\(?([+-]?\d+)\)?$/);
            const v = m ? rpow(2, Number(m[1])) : parseDecimal(t);
            return { ok: req(v, val), msg: req(v, val) ? '' : `Richtig ist ${fmtR(val)}.` };
          },
          solution: () => fpKennwerte(U, p, emin, emax, denorm, P, fpList(p, emin, emax, denorm)),
        };
      };
      root.append(
        h('div', { class: 'row' }, U.fld('p', pIn), U.fld('e_min', eminIn), U.fld('e_max', emaxIn),
          h('label', { class: 'field', for: 'gds-fp-den' }, 'denorm', h('span', { class: 'row', style: { gap: '6px', alignItems: 'center', minHeight: '34px' } }, dIn, h('span', { style: { color: 'var(--ink)' } }, 'denormalisierte Zahlen'))),
          U.fld('Zahlenstrahl', scaleIn),
          U.btn('Beispiel F(2,3,−1,1,true)', () => { pIn.value = 3; eminIn.value = -1; emaxIn.value = 1; dIn.checked = true; render(); }, 'btn ghost')),
        out,
        h('div', { class: 'row' }, U.askBtn(() => [ctx, 'Erklär mir dieses Gleitkommasystem: wie die Tabelle entsteht, wie die Formeln für die Kennwerte zustande kommen und warum die Abstände wachsen.'])),
        U.sub('Eine reelle Zahl in dieses System runden'),
        h('div', { class: 'row' }, U.fld('x', xIn), h('span', { class: 'note' }, 'optimale Rundung, round to even')),
        rOut,
        h('div', { class: 'row' }, U.askBtn(() => [ctxR, 'Erklär mir, wie x in diesem System gerundet wird und wie groß der Fehler ist.'])),
        practice(U, 'gds-fp-ue', gen));
    },
  });

  // =====================================================================
  // 4 IEEE-754-Konverter
  // =====================================================================
  const FIELD_COL = { s: 'var(--info)', e: 'var(--warn)', m: 'var(--accent)' };
  function fieldOf(i, fmt) { return i === 0 ? 's' : i <= fmt.eb ? 'e' : 'm'; }
  function bitRow(U, bits, fmt, onToggle) {
    const { h } = U;
    return h('div', { class: 'bits', role: 'group', 'aria-label': 'IEEE-Bitmuster' }, [...bits].map((c, i) => {
      const f = fieldOf(i, fmt), on = c === '1', colr = FIELD_COL[f];
      const st = { borderColor: colr };
      if (on) Object.assign(st, { background: colr, color: 'var(--surface)' });
      if (!onToggle) st.cursor = 'default';
      return h(onToggle ? 'button' : 'span', {
        type: onToggle ? 'button' : null, class: 'bit' + (on ? ' on' : '') + (i === 1 || i === fmt.eb + 1 ? ' sep' : ''), style: st,
        title: f === 's' ? 'Vorzeichen' : f === 'e' ? `Exponent, Bit ${fmt.eb - i}` : `Mantisse, Stelle 2^−${i - fmt.eb}`,
        'aria-pressed': onToggle ? String(on) : null, onclick: onToggle ? () => onToggle(i) : null,
      }, c);
    }));
  }
  function legend(U) {
    const { h } = U;
    const sw = (c, t) => h('span', { class: 'row', style: { gap: '5px', alignItems: 'center' } }, h('span', { style: { display: 'inline-block', width: '12px', height: '12px', background: c, borderRadius: '2px' } }), t);
    return h('div', { class: 'row note', style: { gap: '14px', alignItems: 'center' } }, sw(FIELD_COL.s, 'Vorzeichen s'), sw(FIELD_COL.e, 'Exponent E (Exzess)'), sw(FIELD_COL.m, 'Mantisse m (ohne implizite 1)'));
  }
  function specialTable(U, fmt, kind) {
    const Emax = 2 ** fmt.eb - 1;
    const rows = [
      ['zero', '0', '0', '±0'],
      ['denorm', '0', '≠ 0', `denormalisiert: (−1)^s · 0.m · 2^${fmt.emin}`],
      ['norm', `1 … ${Emax - 1}`, 'beliebig', `normalisiert: (−1)^s · 1.m · 2^(E−${fmt.bias})`],
      ['inf', String(Emax), '0', '±∞ (Überlauf, 1/0)'],
      ['nan', String(Emax), '≠ 0', 'NaN (0/0, √−1, ∞ − ∞)'],
    ];
    return U.table(['gespeicherter Exponent E', 'Mantisse m', 'Bedeutung'], rows.map(([k, a, b, c]) => [a, b, c].map((v) => ({ td: { class: k === kind ? 'hl' : null, style: 'text-align:left' }, v }))));
  }
  function encodeView(U, str, fmt) {
    const { h, li, T } = U;
    const r = ieeeEncode(str, fmt);
    const ol = h('ol', { class: 'steps' });
    const mbStr = r.M.toString(2).padStart(fmt.mb, '0');
    if (r.kind === 'inf' || r.kind === 'nan') {
      ol.append(li(r.kind === 'inf' ? `${r.sign ? '−' : '+'}∞ ist ein Sonderfall: E = ${2 ** fmt.eb - 1} (alle Exponentenbits 1), Mantisse 0.` : `NaN ist ein Sonderfall: E = ${2 ** fmt.eb - 1}, Mantisse ≠ 0 (hier das übliche „quiet NaN“ mit erstem Mantissenbit 1).`));
    } else if (r.kind === 'zero') {
      ol.append(li(`${r.sign ? '−0' : '+0'} ist ein Sonderfall: E = 0 und Mantisse 0; das Vorzeichenbit ist ${r.sign ? 1 : 0}.`));
    } else {
      const x = r.input, a = rabs(x), rb = r.rb, e2 = floorLog2(a);
      ol.append(li(U.b('Vorzeichen: '), `x ${x.n < 0n ? '< 0, also s = 1' : '> 0, also s = 0'}; weiter mit |x| = ${fmtExact(a, 40)}.`));
      // 1 binär
      if (e2 <= 80 && e2 >= -40) {
        const t = toBase(a, 2, Math.min(100, Math.max(8, fmt.p - e2 + 4)));
        ol.append(li(U.b('Binär: '), T(`|x| = (${texBR(t)})_2`), t.periodStart >= 0 ? ' (periodisch, also nicht exakt speicherbar)' : '', t.truncated ? ' (weitere Stellen folgen)' : ''));
      } else ol.append(li(U.b('Binär: '), `Die Binärdarstellung hat sehr viele Stellen; der Exponent ist e = ⌊log₂|x|⌋ = ${e2}.`));
      // 2 normalisieren + runden
      if (r.kind === 'overflow') {
        ol.append(li(U.b('Normalisieren: '), `|x| = 1.… · 2^${e2}, aber e_max = ${fmt.emax}. `, h('span', { class: 'bad' }, `Überlauf: gespeichert wird ${r.sign ? '−' : '+'}∞.`)));
      } else {
        const den = e2 < fmt.emin, scaleE = den ? fmt.emin : e2;
        const q = rdiv(a, rpow(2, scaleE));
        const t2 = toBase(q, 2, fmt.p - 1 + 12, false);
        const fr = (t2.frac + '0'.repeat(fmt.p - 1)).slice(0, fmt.p - 1), rest = t2.frac.slice(fmt.p - 1);
        const norm = h('div', { class: 'mono', style: { overflowX: 'auto', whiteSpace: 'nowrap' } }, `${t2.intStr}.${fr}`, h('span', { class: 'muted' }, ` | ${rest || '0'}${t2.truncated ? '…' : ''}`), ` · 2^${scaleE}`);
        const parts = [U.b('Normalisieren: '), den ? `e = ${e2} < e_min = ${fmt.emin}, also denormalisiert mit führender 0 und Exponent ${fmt.emin}:` : `genau eine 1 vor dem Komma, Exponent e = ${e2}:`, norm,
          h('div', { class: 'note' }, `Gespeichert werden nur ${fmt.mb} Bits nach dem Komma (links vom Strich), der Rest muss gerundet werden.`)];
        const cmp = rcmp(rb.rem, HALF);
        if (rb.exact) parts.push(h('div', { class: 'ok' }, 'Der Rest ist 0: die Zahl ist exakt darstellbar.'));
        else parts.push(h('div', null, `Rest hinter der letzten Stelle: ${cmp < 0 ? 'weniger als die Hälfte → abrunden' : cmp > 0 ? 'mehr als die Hälfte → aufrunden' : `genau die Hälfte → round to even: letztes Bit ist ${rb.qf & 1n}, also ${rb.up ? 'aufrunden' : 'abrunden'}`} (round to nearest even).` + (rb.renorm ? ' Das Aufrunden erzeugt einen Übertrag vor das Komma: neu normalisieren, Exponent +1.' : '')));
        if (r.kind === 'underflow') parts.push(h('div', { class: 'warn' }, 'Unterlauf: Die Zahl ist kleiner als die Hälfte der kleinsten denormalisierten Zahl und wird zu 0.'));
        ol.append(li(...parts));
        // 3 Exponent
        if (r.kind === 'norm') ol.append(li(U.b('Exponent mit Exzess: '), T(`E = e + ${fmt.bias} = ${rb.e} + ${fmt.bias} = ${r.E} = (${binStr(r.E, fmt.eb)})_2`)));
        else ol.append(li(U.b('Exponent: '), `denormalisiert bzw. 0 → gespeicherter Exponent E = 0 = ${binStr(0, fmt.eb)} (bedeutet 2^${fmt.emin}).`));
      }
      ol.append(li(U.b('Zusammensetzen: '), `Vorzeichen s = ${r.sign ? 1 : 0}, Exponent ${binStr(r.E, fmt.eb)}, Mantisse ${r.kind === 'norm' ? 'ohne implizite 1, rechts mit Nullen' : ''} auf ${fmt.mb} Bit.`));
    }
    const bitsLine = h('div', { class: 'mono', style: { overflowX: 'auto', whiteSpace: 'nowrap' } }, `${r.bits[0]} ${r.bits.slice(1, 1 + fmt.eb)} ${r.bits.slice(1 + fmt.eb)}   = 0x${r.hex}`);
    const info = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '4px' } });
    if (r.input && r.kind !== 'zero') {
      const x = r.input;
      if (r.stored) {
        const eps = rabs(rsub(r.stored, x));
        info.append(h('div', null, U.b('Gespeichert: '), U.mono(fmtExact(r.stored))),
          h('div', null, 'Absoluter Fehler ε(x) = |□x − x| = ', U.mono(isZ(eps) ? '0' : fmtExact(eps)), ', relativer Fehler ρ(x) = ', U.mono(isZ(eps) ? '0' : ratToSci(rdiv(eps, rabs(x)), 4).text),
            r.kind === 'norm' ? [' ≤ ', T(`\\tfrac12 b^{1-p} = 2^{-${fmt.p}}`)] : ' (denormalisiert: die Schranke gilt hier nicht)'));
      } else info.append(h('div', { class: 'bad' }, `Überlauf: |x| > x_max ≈ ${fmt.key === 'single' ? '3.40·10³⁸' : '1.80·10³⁰⁸'}, gespeichert ±∞.`));
    }
    // Kontrolle mit dem eingebauten Datentyp
    try {
      const num = Number(cleanNum(str)), dv = new DataView(new ArrayBuffer(8));
      if (!Number.isNaN(num) && /^[+-]?[\d.]+(e[+-]?\d+)?$/i.test(cleanNum(str))) {
        let hex;
        if (fmt.key === 'single') { dv.setFloat32(0, Math.fround(num)); hex = dv.getUint32(0).toString(16).toUpperCase().padStart(8, '0'); }
        else { dv.setFloat64(0, num); hex = (dv.getUint32(0).toString(16).padStart(8, '0') + dv.getUint32(4).toString(16).padStart(8, '0')).toUpperCase(); }
        info.append(h('div', { class: 'note' }, `Kontrolle mit ${fmt.key === 'single' ? 'Math.fround und DataView' : 'DataView (JavaScript-Double)'}: 0x${hex} `, hex === r.hex ? h('span', { class: 'ok' }, '✓ stimmt überein') : h('span', { class: 'warn' }, '(weicht ab: JavaScript rundet hier erst auf Double und dann auf Single, doppelte Rundung)')));
      }
    } catch (e) { /* keine Kontrolle */ }
    return { r, node: col(U.h, h('p', { style: { margin: 0 } }, U.b(`${str} als ${fmt.name}:`)), bitRow(U, r.bits, fmt, null), bitsLine, ol, info) };
  }
  function decodeView(U, bits, fmt) {
    const { h, li, T } = U;
    const d = ieeeDecode(bits, fmt);
    const ol = h('ol', { class: 'steps' });
    const mTrim = d.Mbits.replace(/0+$/, '');
    ol.append(li(U.b('Felder: '), `s = ${d.sign ? 1 : 0}, E = (${d.Ebits})₂ = ${d.E}, m = ${d.Mbits}`));
    const Emax = 2 ** fmt.eb - 1;
    const kindTxt = { zero: `E = 0 und m = 0 → ${d.sign ? '−0' : '+0'}.`, denorm: 'E = 0 und m ≠ 0 → denormalisiert (führende 0, Exponent e_min).', norm: `1 ≤ E ≤ ${Emax - 1} → normalisiert (implizite 1).`, inf: `E = ${Emax} und m = 0 → ${d.sign ? '−' : '+'}∞.`, nan: `E = ${Emax} und m ≠ 0 → NaN (keine Zahl).` }[d.kind];
    ol.append(li(U.b('Art: '), kindTxt));
    if (d.kind === 'norm') {
      ol.append(li(U.b('Exponent: '), T(`e = E - ${fmt.bias} = ${d.E} - ${fmt.bias} = ${d.e}`), '; ', U.b('Mantisse: '), T(`(1.${mTrim || '0'})_2 = ${texR(d.m)}`)));
      ol.append(li(U.b('Wert: '), T(`(-1)^{${d.sign ? 1 : 0}} \\cdot ${texR(d.m)} \\cdot 2^{${d.e}}`), ' = ', U.mono(fmtExact(d.value))));
      ol.append(li('Abstand zur nächstgrößeren Zahl: ', T(`2^{e-p+1} = 2^{${d.e - fmt.p + 1}}`), ` ≈ ${ratToSci(rpow(2, d.e - fmt.p + 1), 4).text}.`));
    } else if (d.kind === 'denorm') {
      ol.append(li(U.b('Mantisse: '), T(`(0.${d.Mbits.replace(/0+$/, '')})_2 = ${texR(d.m, 200)}`), '; ', U.b('Wert: '), T(`(-1)^{${d.sign ? 1 : 0}} \\cdot 0.m \\cdot 2^{${fmt.emin}}`), ' = ', U.mono(fmtExact(d.value))));
    }
    const valText = d.kind === 'nan' ? 'NaN' : d.kind === 'inf' ? (d.sign ? '−∞' : '+∞') : d.kind === 'zero' ? (d.sign ? '−0' : '+0') : fmtExact(d.value);
    return { d, valText, node: col(U.h, h('p', { style: { margin: 0, fontSize: '17px' } }, U.b('Wert: '), U.mono(valText), h('span', { class: 'muted' }, `   (0x${d.hex})`)), ol, specialTable(U, fmt, d.kind)) };
  }

  BB.tool('gds-ieee', {
    title: 'IEEE-754-Konverter',
    blurb: 'Dezimalzahl ↔ Bitmuster für Single und Double, mit den vier Codierschritten, Sonderfällen und Rundungsfehler.',
    sections: ['gds-1'],
    mount(root, api) {
      const U = mkUI(api), { h } = api;
      const fmtIn = U.sel('gds-ieee-fmt', [['single', 'Single (32 Bit)'], ['double', 'Double (64 Bit)']], 'single');
      const xIn = U.inp('gds-ieee-x', '-13.375', { style: { minWidth: '12em' } });
      const hexIn = U.inp('gds-ieee-hex', '3EA00000', { style: { minWidth: '14em' } });
      const encOut = h('div', { class: 'out' }), decBits = h('div'), decOut = h('div', { class: 'out' });
      let bits = hexToBits('3EA00000', 32), ctxE = '', ctxD = '';
      const fmt = () => FMT[fmtIn.value];
      const renderE = () => {
        try { const v = encodeView(U, xIn.value, fmt()); encOut.replaceChildren(v.node); ctxE = `IEEE-754 ${fmt().name}: Codieren von ${xIn.value} → ${v.r.bits} = 0x${v.r.hex}\n${plainText(v.node)}`; }
        catch (e) { encOut.replaceChildren(U.err(e)); ctxE = ''; }
      };
      const renderD = (fromHex) => {
        const f = fmt();
        if (fromHex) { try { bits = hexToBits(hexIn.value, f.bits); } catch (e) { decOut.replaceChildren(U.err(e)); return; } }
        else hexIn.value = bitsToHex(bits);
        decBits.replaceChildren(bitRow(U, bits, f, (i) => { bits = bits.slice(0, i) + (bits[i] === '1' ? '0' : '1') + bits.slice(i + 1); renderD(false); }), legend(U));
        try { const v = decodeView(U, bits, f); decOut.replaceChildren(v.node); ctxD = `IEEE-754 ${f.name}: Decodieren von ${bits} (0x${v.d.hex}) → ${v.valText}\n${plainText(v.node)}`; }
        catch (e) { decOut.replaceChildren(U.err(e)); }
      };
      xIn.oninput = renderE; hexIn.oninput = () => renderD(true);
      fmtIn.onchange = () => { const f = fmt(); try { bits = ieeeEncode(f.key === 'single' ? '0.3125' : '0.3125', f).bits; } catch (e) { /* */ } renderE(); renderD(false); };
      const ex = (v) => U.btn(v, () => { xIn.value = v; renderE(); }, 'btn ghost');
      renderE(); renderD(true);
      const gen = () => {
        const f = FMT.single, neg = Math.random() < 0.5, e = ri(-4, 6), m = ri(0, 15);
        const val = rmul(R((16 + m) * (neg ? -1 : 1), 16), rpow(2, e));
        const enc = ieeeEncode(fmtExact(val).replace('−', '-'), f);
        if (Math.random() < 0.5) {
          return {
            prompt: h('div', null, h('p', { style: { margin: '0 0 6px' } }, 'Decodiere dieses Single-Bitmuster (Dezimalwert angeben):'), bitRow(U, enc.bits, f, null), h('div', { class: 'mono note' }, `0x${enc.hex}`)),
            placeholder: 'z. B. 0.3125', label: 'Dezimalwert',
            check: (s) => { const v = parseDecimal(s); return { ok: req(v, val), msg: req(v, val) ? '' : `Richtig ist ${fmtExact(val)}.` }; },
            solution: () => decodeView(U, enc.bits, f).node,
          };
        }
        const xs = fmtExact(val);
        return {
          prompt: h('p', { style: { margin: 0 } }, 'Codiere ', U.mono(xs), ' als Single. Gib das Ergebnis als Hex (8 Ziffern) oder als 32 Bits an.'),
          placeholder: 'z. B. C1560000', label: 'Hex oder Bits',
          check: (s) => {
            const t = s.replace(/\s/g, '');
            const b = /^[01]{32}$/.test(t) ? t : hexToBits(t, 32);
            return { ok: b === enc.bits, msg: b === enc.bits ? '' : `Richtig ist 0x${enc.hex} = ${enc.bits[0]} ${enc.bits.slice(1, 9)} ${enc.bits.slice(9)}.` };
          },
          solution: () => encodeView(U, xs.replace('−', '-'), f).node,
        };
      };
      root.append(
        h('div', { class: 'row' }, U.fld('Format', fmtIn)),
        U.sub('Dezimal → Bits'),
        h('div', { class: 'row' }, U.fld('Dezimalzahl (auch inf, nan, -0, 1e-40, 1/3)', xIn), ex('-13.375'), ex('0.1'), ex('3.140625'), ex('1e-40'), ex('1e39'), ex('-0')),
        encOut,
        h('div', { class: 'row' }, U.btn('Bitmuster unten übernehmen', () => { try { bits = ieeeEncode(xIn.value, fmt()).bits; renderD(false); } catch (e) { /* */ } }, 'btn secondary'),
          U.askBtn(() => [ctxE, 'Erklär mir diese IEEE-Codierung Schritt für Schritt, inklusive Rundung und Fehler.'])),
        U.sub('Bits → Dezimal (Bits anklicken oder Hex eingeben)'),
        h('div', { class: 'row' }, U.fld('Hex', hexIn),
          ...[['3EA00000', '0.3125'], ['40490000', '3.140625'], ['00000001', 'kleinste denorm.'], ['7F800000', '+∞'], ['7FC00000', 'NaN'], ['80000000', '−0']].map(([hx, l]) =>
            U.btn(l, () => { fmtIn.value = 'single'; hexIn.value = hx; renderE(); renderD(true); }, 'btn ghost'))),
        decBits, decOut,
        h('div', { class: 'row' }, U.askBtn(() => [ctxD, 'Erklär mir, wie dieses Bitmuster decodiert wird und was die Sonderfälle bedeuten.'])),
        practice(U, 'gds-ieee-ue', gen));
    },
  });

  // =====================================================================
  // 5 Runden und GRS-Addition
  // =====================================================================
  function fmtFixed(r, base, k) {
    const t = toBase(r, base, k + 2, false);
    const fr = t.frac.padEnd(k, '0');
    return (t.neg ? '−' : '') + t.intStr + (fr ? '.' + fr : '');
  }
  function grsView(U, A0, B0, op, p) {
    const { h, li, T } = U;
    const g = grsAddSub(A0, B0, op, p);
    const ol = h('ol', { class: 'steps' });
    const fv = (r) => fmtR(r);
    const bin = (x) => `${x.neg ? '−' : ''}(${fmtMant(x.m, p)})₂ · 2^${x.e}`;
    if (g.roundedA || g.roundedB) ol.append(li(h('span', { class: 'warn' }, `Hinweis: ${g.roundedA ? 'A' : ''}${g.roundedA && g.roundedB ? ' und ' : ''}${g.roundedB ? 'B' : ''} hat mehr als ${p} signifikante Bits und wurde zuerst gerundet: □A = ${fv(g.A)}, □B = ${fv(g.B)}.`)));
    if (g.trivial) { ol.append(li('Ein Operand ist 0, das Ergebnis ist der andere Operand.')); return { g, node: ol }; }
    const X = g.X, Y = g.Y;
    ol.append(li(U.b('Operanden: '), `A = ${bin(decompose(g.A, p))} = ${fv(g.A)}, B = ${bin(decompose(g.B, p))} = ${fv(g.B)}.`,
      op === '-' ? ' Subtraktion: Vorzeichen von B umdrehen und addieren.' : '', g.swapped ? ' |B| > |A|: Operanden tauschen, damit der größere oben steht.' : '',
      g.sub ? ' Die Vorzeichen sind verschieden: Die Mantissen werden subtrahiert.' : ''));
    const d = g.d;
    const yM = g.yStr.slice(0, p), yG = g.yStr[p] || '0', yR = g.yStr[p + 1] || '0', yRest = g.yStr.slice(p + 2);
    const S = g.sticky && /1/.test(yRest + '') ? 1 : 0;
    const sBits = Number(g.shiftedY & 1n);
    ol.append(li(U.b('Exponenten angleichen: '), d === 0 ? 'Die Exponenten sind gleich, nichts zu schieben.' : `Kleineren Exponenten ${Y.e} an ${X.e} anpassen: Mantisse von ${X === g.X && g.swapped ? 'A' : 'B'} um ${d} Stelle${d > 1 ? 'n' : ''} nach rechts schieben: `,
      d ? U.mono(`(${yM[0]}.${yM.slice(1)} ${g.yStr.slice(p)})₂ · 2^${X.e}`) : '',
      h('div', null, `Also Mantisse ${yM[0]}.${yM.slice(1)} mit G = ${yG}, R = ${yR}, S = ${sBits}` + (yRest ? ` (S ist das ODER der weiteren hinausgeschobenen Bits ${yRest} → ${S})` : ' (keine weiteren Bits)') + '.')));
    const xE = fmtExt(g.xExt, p, 3), yE = fmtExt(g.shiftedY, p, 3), sE = fmtExt(g.sumRaw, p, 3);
    const gl = (s) => s.split('');
    ol.append(li(U.b(g.sub ? 'Mantissen subtrahieren: ' : 'Mantissen addieren: '),
      U.table(['', 'Mantisse', 'G', 'R', 'S'], [
        [g.swapped ? 'B' : 'A', xE.mant, ...gl(xE.low)],
        [g.sub ? '−' : '+', yE.mant, ...gl(yE.low)],
        ['=', sE.mant, ...gl(sE.low)],
      ].map((r) => r.map((c, i) => (i === 0 ? c : { td: { class: 'mono' + (i >= 2 ? ' hl' : '') }, v: c })))), ` (alles · 2^${X.e})`));
    if (g.zero) { ol.append(li('Die Differenz ist 0: Ergebnis 0.')); return { g, node: ol }; }
    const nParts = [U.b('Normalisieren: ')];
    if (!g.norm.length) nParts.push('Genau eine 1 vor dem Komma, nichts zu tun.');
    for (const s of g.norm) {
      const f = fmtExt(s.ext, p, 3);
      if (s.dir === 'r') nParts.push(h('div', null, `Übertrag vor das Komma: um 1 nach rechts schieben, Exponent +1 (das hinausfallende Bit geht ins Sticky): `, U.mono(`${f.mant} | ${f.low} · 2^${s.e}`)));
      else nParts.push(h('div', null, `Führende Null${s.k > 1 ? 'en' : ''}: um ${s.k} nach links schieben, Exponent −${s.k}: `, U.mono(`${f.mant} | ${f.low} · 2^${s.e}`)));
    }
    ol.append(li(...nParts));
    ol.append(li(U.b('Runden (round to even): '), `G = ${g.G}, R = ${(g.restBits >> 1n) & 1n}, S = ${g.restBits & 1n}, letztes Mantissenbit lsb = ${g.lsb}. `,
      T(`G \\wedge (R \\vee S \\vee \\mathrm{lsb}) = ${g.G} \\wedge (${(g.restBits >> 1n) & 1n} \\vee ${g.restBits & 1n} \\vee ${g.lsb}) = ${g.up ? 1 : 0}`),
      g.up ? ' → aufrunden (+1 an der letzten Stelle).' : (g.G === 1 ? ' → Gleichstand mit geradem lsb: unverändert lassen.' : ' → abrunden (unverändert).'),
      g.renorm ? h('div', null, 'Das Aufrunden erzeugt 10.000…: nochmals normalisieren, Exponent +1.') : ''));
    const resTex = `${g.neg ? '-' : ''}(${fmtMant(g.m, p)})_2 \\cdot 2^{${g.e}} = ${texR(g.value)}`;
    ol.append(li(U.b('Ergebnis: '), T(resTex)));
    const ex = g.exact, er = g.exactR;
    const nb = (er.exact ? `Das exakte Ergebnis liegt in F.` : `Nachbarn in F: ${fv(er.neg ? rneg(er.x2) : er.x1)} und ${fv(er.neg ? rneg(er.x1) : er.x2)}${er.tie ? ', exakt auf der Mitte' : ''}.`);
    ol.append(li(U.b('Kontrolle: '), `exakt A ${op === '-' ? '−' : '+'} B = ${fv(ex)}. ${nb} □(exakt) = ${fv(er.value)} `,
      g.match ? h('span', { class: 'ok' }, '✓ stimmt mit dem GRS-Ergebnis überein.') : h('span', { class: 'bad' }, '✗ weicht ab.')));
    const g2 = grsAddSub(A0, B0, op, p, 2, false);
    if (!g2.trivial && !g2.zero) ol.append(li(h('span', { class: req(g2.value, g.value) ? 'note' : 'warn' }, req(g2.value, g.value)
      ? 'Hier hätten auch zwei Zusatzbits (G, R, ohne Sticky) gereicht.'
      : `Mit nur zwei Zusatzbits (G, R, ohne Sticky) käme ${fv(g2.value)} heraus, das ist falsch: Ohne Sticky lässt sich ein echter Gleichstand nicht von „knapp über der Mitte“ unterscheiden.`)));
    return { g, node: ol };
  }

  BB.tool('gds-runden', {
    title: 'Runden & Guard/Round/Sticky',
    blurb: 'Rundungsmodi mit Nachbarn x₁, x₂ und Mitte; Gleitkomma-Addition mit G, R, S wie in Hardware, verglichen mit □(exakt).',
    sections: ['gds-1', 'gds-checkliste'],
    mount(root, api) {
      const U = mkUI(api), { h, li, T } = U;
      // (a) Rundungsmodi
      const xIn = U.inp('gds-rd-x', '1.0010', { style: { width: '10em' } });
      const bIn = U.sel('gds-rd-b', [[2, 'binär'], [10, 'dezimal']], 2), kIn = U.num('gds-rd-k', 2, 0, 12);
      const aOut = h('div', { class: 'out' });
      let ctxA = '', ctxB = '';
      const renderA = () => {
        try {
          const base = +bIn.value, k = U.readInt(kIn, 0, 12, 'k');
          const x = parseBase(xIn.value, base);
          const r = roundFixed(x, base, k);
          const F = (v) => fmtFixed(v, base, k), sub = base === 2 ? '₂' : '';
          const ol = h('ol', { class: 'steps' });
          if (r.onGrid) ol.append(li(`x = ${F(x)}${sub} hat höchstens ${k} Nachkommastellen, liegt also schon im Raster: alle Modi liefern x (Projektivität).`));
          else {
            const lo = r.x1, hi = r.x2;
            ol.append(li(`Nachbarn mit ${k} Nachkommastellen: x₁ = ${F(lo)}${sub} < x < x₂ = ${F(hi)}${sub}.`));
            ol.append(li(`Mitte (Grenzpunkt): ${fmtFixed(r.mid, base, k + 1)}${sub}. x liegt ${r.cmp < 0 ? 'unter der Mitte (näher an x₁)' : r.cmp > 0 ? 'über der Mitte (näher an x₂)' : 'genau auf der Mitte (Gleichstand)'}.`));
          }
          const tbl = U.table(['Modus', 'Ergebnis', ''], MODES.map(([m, l]) => {
            const v = r.res[m];
            const which = r.onGrid ? '= x' : req(v, r.x1) ? '= x₁' : '= x₂';
            let why = '';
            if (!r.onGrid) {
              if (m === 'trunc') why = x.n >= 0n ? 'x ≥ 0: Richtung 0 ist x₁' : 'x < 0: Richtung 0 ist x₂';
              if (m === 'ne') why = r.tie ? `Gleichstand: ${r.even1 ? 'x₁' : 'x₂'} hat gerade letzte Stelle` : 'der nähere Nachbar';
              if (m === 'away') why = r.tie ? 'Gleichstand: der betragsgrößere' : 'der nähere Nachbar';
            }
            return [{ td: { style: 'text-align:left' }, v: l }, { td: { class: 'mono hl' }, v: F(v) + sub }, { td: { class: 'note', style: 'text-align:left' }, v: `${which}${why ? ', ' + why : ''}` }];
          }));
          // kleiner Zahlenstrahl
          let svg = '';
          if (!r.onGrid) {
            const num = (v) => Number(v.n) / Number(v.d);
            const W = 420, pad = 40, X = (v) => pad + ((num(v) - num(r.x1)) / (num(r.x2) - num(r.x1))) * (W - 2 * pad);
            const lab = (x, t, y, c) => `<text x="${x.toFixed(1)}" y="${y}" text-anchor="middle" fill="${c}" style="font-family: var(--mono); font-size: 11px">${esc0(t)}</text>`;
            svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="70" viewBox="0 0 ${W} 70" role="img" aria-label="x zwischen x1 und x2">` +
              `<rect x="0" y="0" width="${W}" height="70" fill="var(--surface)"/>` +
              `<line x1="${pad}" y1="34" x2="${W - pad}" y2="34" stroke="var(--ink)" fill="none"/>` +
              `<rect x="${pad - 1}" y="26" width="2" height="16" fill="var(--ink)"/><rect x="${W - pad - 1}" y="26" width="2" height="16" fill="var(--ink)"/>` +
              `<rect x="${(X(r.mid) - 1).toFixed(1)}" y="28" width="2" height="12" fill="var(--muted)"/>` +
              `<circle cx="${X(x).toFixed(1)}" cy="34" r="5" fill="var(--accent)"/>` +
              lab(pad, 'x₁ = ' + F(r.x1), 60, 'var(--ink)') + lab(W - pad, 'x₂ = ' + F(r.x2), 60, 'var(--ink)') + lab(X(r.mid), 'Mitte', 60, 'var(--muted)') + lab(X(x), 'x', 18, 'var(--accent)') + '</svg>';
          }
          aOut.replaceChildren(col(h, ol, svg ? h('div', { class: 'svgwrap', html: svg }) : '', tbl));
          ctxA = `Runden von x = ${xIn.value} (${base === 2 ? 'binär' : 'dezimal'}) auf ${k} Nachkommastellen:\n${plainText(ol)}\n${plainText(tbl)}`;
        } catch (e) { aOut.replaceChildren(U.err(e)); ctxA = ''; }
      };
      xIn.oninput = renderA; bIn.onchange = renderA; kIn.oninput = renderA;
      renderA();
      // (b) GRS
      const pIn = U.num('gds-grs-p', 4, 2, 10), fIn = U.sel('gds-grs-f', [['bin', 'binär (m·2^e)'], ['dec', 'dezimal']], 'bin');
      const AIn = U.inp('gds-grs-a', '1.101·2^1', { style: { width: '10em' } }), BIn = U.inp('gds-grs-b', '1.011·2^-2', { style: { width: '10em' } });
      const opIn = U.sel('gds-grs-op', [['+', '+'], ['-', '−']], '+');
      const bOut = h('div', { class: 'out' });
      const parseIn = (s) => (fIn.value === 'bin' ? parseBinSci(s) : parseDecimal(s));
      const renderB = () => {
        try {
          const p = U.readInt(pIn, 2, 10, 'p');
          const v = grsView(U, parseIn(AIn.value), parseIn(BIn.value), opIn.value, p);
          bOut.replaceChildren(v.node);
          ctxB = `Gleitkomma-${opIn.value === '-' ? 'Subtraktion' : 'Addition'} mit p = ${p} Mantissenbits und Guard/Round/Sticky: A = ${AIn.value}, B = ${BIn.value}.\n${plainText(v.node)}`;
        } catch (e) { bOut.replaceChildren(U.err(e)); ctxB = ''; }
      };
      [AIn, BIn, pIn].forEach((el) => (el.oninput = renderB));
      opIn.onchange = renderB;
      fIn.onchange = () => {
        try { const a = parseIn === null ? null : (fIn.value === 'bin' ? parseDecimal(AIn.value) : parseBinSci(AIn.value)), b = fIn.value === 'bin' ? parseDecimal(BIn.value) : parseBinSci(BIn.value);
          const conv = (r) => { if (fIn.value === 'dec') return fmtR(r).replace('−', '-'); if (isZ(r)) return '0'; const x = decompose(r, 64); const t = toBase(rdiv(rabs(r), rpow(2, x.e)), 2, 40, false); return `${r.n < 0n ? '-' : ''}${t.intStr}${t.frac ? '.' + t.frac : ''}·2^${x.e}`; };
          AIn.value = conv(a); BIn.value = conv(b);
        } catch (e) { /* Eingaben bleiben */ }
        renderB();
      };
      const exB = (l, a, b, op, p) => U.btn(l, () => { fIn.value = 'bin'; AIn.value = a; BIn.value = b; opIn.value = op; pIn.value = p; renderB(); }, 'btn ghost');
      renderB();
      const gen = () => {
        const p = 4, ea = ri(-1, 3), eb = ea - ri(1, 5), op = pick(['+', '+', '-']);
        const A = rmul(R(8 + ri(0, 7), 8), rpow(2, ea)), B = rmul(R(8 + ri(0, 7), 8), rpow(2, eb));
        const g = grsAddSub(A, B, op, p);
        const grs = `${g.G}${(g.restBits >> 1n) & 1n}${g.restBits & 1n}`;
        const grsIn = U.inp('gds-grs-ue-grs', '', { style: { width: '5em' }, placeholder: 'z. B. 011' });
        const bs = (r) => { const x = decompose(r, p); return `(${fmtMant(x.m, p)})_2 \\cdot 2^{${x.e}}`; };
        return {
          prompt: h('p', { style: { margin: 0 } }, `Berechne mit p = 4 (1 + 3 Bit) und Guard/Round/Sticky: `, T(`${bs(A)} ${op === '-' ? '-' : '+'} ${bs(B)}`), '. Gib das gerundete Ergebnis an (dezimal, z. B. 3.5, oder binär, z. B. 1.110·2^1) und G R S vor dem Runden.'),
          placeholder: 'z. B. 3.5 oder 1.110·2^1', label: 'Ergebnis',
          extra: [U.fld('GRS', grsIn)],
          check: (s) => {
            const v = /2\^/.test(s) ? parseBinSci(s) : parseDecimal(s);
            const gv = grsIn.value.replace(/\s/g, '');
            if (!/^[01]{3}$/.test(gv)) throw new Error('Bitte auch G, R, S als drei Bits eingeben (z. B. 011).');
            const ok = req(v, g.value) && gv === grs;
            return { ok, msg: ok ? '' : `Richtig: ${fmtR(g.value)} = (${fmtMant(g.m, p)})₂·2^${g.e}, GRS = ${grs}.` };
          },
          solution: () => grsView(U, A, B, op, p).node,
        };
      };
      root.append(
        U.sub('a) Rundungsmodi'),
        h('div', { class: 'row' }, U.fld('x', xIn), U.fld('Basis', bIn), U.fld('auf k Nachkommastellen', kIn),
          U.btn('(1.0010)₂, k = 2', () => { xIn.value = '1.0010'; bIn.value = 2; kIn.value = 2; renderA(); }, 'btn ghost'),
          U.btn('−2.5, k = 0', () => { xIn.value = '-2.5'; bIn.value = 10; kIn.value = 0; renderA(); }, 'btn ghost'),
          U.btn('3.14159, k = 3', () => { xIn.value = '3.14159'; bIn.value = 10; kIn.value = 3; renderA(); }, 'btn ghost')),
        aOut,
        h('div', { class: 'row' }, U.askBtn(() => [ctxA, 'Erklär mir die Rundungsmodi an diesem Beispiel.'])),
        U.sub('b) Gleitkomma-Addition mit Guard, Round, Sticky'),
        h('div', { class: 'row' }, U.fld('p (Mantissenbits)', pIn), U.fld('Eingabe', fIn), U.fld('A', AIn), U.fld('Op.', opIn), U.fld('B', BIn)),
        h('div', { class: 'row' }, h('span', { class: 'note' }, 'Beispiele aus dem Stoff:'),
          exB('3.25 + 0.34375', '1.101·2^1', '1.011·2^-2', '+', 4), exB('1 + 2⁻⁴ (Gleichstand)', '1.000·2^0', '1.000·2^-4', '+', 4),
          exB('1 + 1.001·2⁻⁴', '1.000·2^0', '1.001·2^-4', '+', 4), exB('1 − 1.111·2⁻⁵', '1.000·2^0', '1.111·2^-5', '-', 4)),
        bOut,
        h('div', { class: 'row' }, U.askBtn(() => [ctxB, 'Erklär mir diese Gleitkomma-Rechnung mit Guard, Round und Sticky Schritt für Schritt.'])),
        practice(U, 'gds-grs-ue', gen));
    },
  });

  // =====================================================================
  // 6 Absorption und Auslöschung
  // =====================================================================
  BB.tool('gds-numerik', {
    title: 'Absorption & Auslöschung',
    blurb: 'In F(10, p, …) mit optimaler Rundung: (a+b)+c gegen a+(b+c) und x²−y² gegen (x−y)(x+y), mit allen Zwischenrundungen.',
    sections: ['gds-1', 'gds-checkliste'],
    mount(root, api) {
      const U = mkUI(api), { h, T } = U;
      const pIn = U.num('gds-num-p', 3, 1, 10);
      const aIn = U.inp('gds-num-a', '1000', { style: { width: '7em' } }), bIn = U.inp('gds-num-b', '4', { style: { width: '7em' } }), cIn = U.inp('gds-num-c', '4', { style: { width: '7em' } });
      const xIn = U.inp('gds-num-x', '1.23', { style: { width: '7em' } }), yIn = U.inp('gds-num-y', '1.22', { style: { width: '7em' } });
      const out1 = h('div', { class: 'out' }), out2 = h('div', { class: 'out' });
      let ctx = '';
      const render = () => {
        let p;
        try { p = U.readInt(pIn, 1, 10, 'p'); } catch (e) { out1.replaceChildren(U.err(e)); out2.replaceChildren(); return; }
        const S = (r) => fmtSig10(r, p).text, E = (r) => fmtR(r);
        const row = (lab, ex, rd) => [{ td: { style: 'text-align:left' }, v: lab }, { td: { class: 'mono' }, v: E(ex) }, { td: { class: 'mono hl' }, v: rd == null ? '' : S(rd) }];
        let t1 = '', t2 = '';
        try {
          const d = assocDemo(parseDecimal(aIn.value), parseDecimal(bIn.value), parseDecimal(cIn.value), p);
          const tbl = U.table(['Schritt', 'exakt', `gerundet □ (p = ${p})`], [
            row('a + b', d.ab, d.s1), row('(a ⊕ b) + c', d.s1c, d.left), row('b + c', d.bc, d.s2), row('a + (b ⊕ c)', d.as2, d.right), row('exakt a + b + c', d.exact, null)]);
          const same = req(d.left, d.right);
          out1.replaceChildren(col(h,
            d.inputsRounded ? h('p', { class: 'warn', style: { margin: 0 } }, `Die Eingaben haben mehr als ${p} Stellen und wurden zuerst gerundet: a = ${S(d.A)}, b = ${S(d.B)}, c = ${S(d.C)}.`) : '',
            tbl,
            h('p', { style: { margin: 0 } }, '(a ⊕ b) ⊕ c = ', U.mono(S(d.left)), ` (relativer Fehler ${pct(d.errL)}), a ⊕ (b ⊕ c) = `, U.mono(S(d.right)), ` (relativer Fehler ${pct(d.errR)}). `,
              same ? h('span', { class: 'note' }, 'Hier zufällig gleich.') : h('span', { class: 'warn' }, 'Verschieden: Die Gleitkomma-Addition ist nicht assoziativ.')),
            h('p', { class: 'note', style: { margin: 0 } }, 'Jede Operation x ⊛ y = □(x ∘ y) rundet. Verschwindet eine kleine Zahl neben einer großen ganz, heißt das Absorption. Abhilfe: Summen von klein nach groß bilden.')));
          t1 = plainText(out1);
        } catch (e) { out1.replaceChildren(U.err(e)); }
        try {
          const d = cancelDemo(parseDecimal(xIn.value), parseDecimal(yIn.value), p);
          const tbl = U.table(['Schritt', 'exakt', `gerundet □ (p = ${p})`], [
            row('x · x', d.xx, d.xxr), row('y · y', d.yy, d.yyr), row('x² ⊖ y²', d.d1x, d.d1),
            row('x − y', d.dmx, d.dm), row('x + y', d.smx, d.sm), row('(x ⊖ y) ⊗ (x ⊕ y)', d.pr, d.d2), row('exakt x² − y²', d.exact, null)]);
          out2.replaceChildren(col(h,
            d.inputsRounded ? h('p', { class: 'warn', style: { margin: 0 } }, `Die Eingaben wurden zuerst gerundet: x = ${S(d.X)}, y = ${S(d.Y)}.`) : '',
            tbl,
            h('p', { style: { margin: 0 } }, 'x² ⊖ y² = ', U.mono(S(d.d1)), ` (relativer Fehler ${pct(d.err1)}), (x ⊖ y)(x ⊕ y) = `, U.mono(S(d.d2)), ` (relativer Fehler ${pct(d.err2)}).`),
            h('p', { class: 'note', style: { margin: 0 } }, 'Auslöschung: x² und y² sind fast gleich groß; beim Subtrahieren heben sich die vorderen Stellen auf, und die Rundungsfehler von □(x²) und □(y²) werden relativ groß. Die Umformung (x − y)(x + y) subtrahiert die exakten Eingaben und vermeidet das.')));
          t2 = plainText(out2);
        } catch (e) { out2.replaceChildren(U.err(e)); }
        ctx = `Absorption und Auslöschung in F(10, ${p}, …) mit optimaler Rundung (round to even).\nTeil 1: a = ${aIn.value}, b = ${bIn.value}, c = ${cIn.value}\n${t1}\nTeil 2: x = ${xIn.value}, y = ${yIn.value}\n${t2}`;
      };
      [pIn, aIn, bIn, cIn, xIn, yIn].forEach((el) => (el.oninput = render));
      render();
      root.append(
        h('div', { class: 'row' }, U.fld('p (Dezimalstellen)', pIn), h('span', { class: 'note' }, 'Zahlen in ', T('F(10, p, \\dots)'), ', Rundung round to nearest even')),
        U.sub('Assoziativität und Absorption'),
        h('div', { class: 'row' }, U.fld('a', aIn), U.fld('b', bIn), U.fld('c', cIn),
          U.btn('Stoff: 1000, 4, 4', () => { pIn.value = 3; aIn.value = '1000'; bIn.value = '4'; cIn.value = '4'; render(); }, 'btn ghost')),
        out1,
        U.sub('Auslöschung: x² − y² gegen (x − y)(x + y)'),
        h('div', { class: 'row' }, U.fld('x', xIn), U.fld('y', yIn)),
        out2,
        h('div', { class: 'row' }, U.askBtn(() => [ctx, 'Erklär mir an diesen Zahlen Absorption, fehlende Assoziativität und Auslöschung.'])));
    },
  });
})();
