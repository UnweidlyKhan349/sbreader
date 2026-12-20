#!/usr/bin/env node
/* Writes the short-answer keys that were still spoken math in notation
   (December 20, 2026; the owner asked whether all spoken math is in
   notation). The README's rule: "8 TIMES THE SQUARE ROOT OF 14" becomes
   8√14, "4PI" becomes 4π, "TIMES 10 TO THE" becomes × 10^, "OVER" between
   numbers becomes /, a spoken minus sign becomes -, and the spoken form
   stays as an accepted answer, first in the list, so the grader takes
   everything it took before (checked by grading each old key against the new
   record). A key whose grouping is ambiguous stays as printed (25339, "1 +
   ROOT 2 OVER 2"). Units written as words ("METERS PER SECOND SQUARED"),
   pi bonds ("1 sigma, 2 pi") and words that only name an operation ("SQUARE
   ROOT", "INVERSE SQUARE ROOT") stay. Also writes three accepts that used
   superscript characters with ^, and 23 multiple-choice choice sets read
   out in words ("3 times ten to the 5th", "8 over 13", "e to the i pi")
   in notation, and powers of ten read out in question texts and choices
   ("1.08 times 10 to the – 22") written 1.08 × 10^-22. Run once:

     node tools/spoken-math-keys-2026-12-20.js */
const { unpack, pack } = require('./bank.js');

// id -> the key in notation.
const KEY = {
  254: '7 × 10^-10',
  5670: '1.5ω^2',
  7327: '-13/12',
  9918: '3600/121',
  12576: 'e^(x^2 + 2x + 3)',
  18733: '2 × 10^5',
  26766: 'π/5',
  26781: 'φ = π/2',
  27748: '1.2 × 10^8',
  27787: '63/1024',
  28592: '1.1 × 10^-6',
  30654: '2 × 10^-3',
  39962: '(5 × 10^-4)/π',
  52963: '-1/3 e',
  68931: '3 - 2ln(2)',
  68935: 'π^2',
  69508: 'Rate = k[NO]^2[H2]',
  71518: '4 × 10^-2',
  72721: '6 × 10^4',
  75542: '-273',
  80993: '-40',
  81487: '3.25 × 10^6',
  81588: '2 × 10^8',
  82019: '3 × 10^5',
  99724: '15π',
  99810: '-x^2/y^2',
  99963: '(4/3)πr^3',
  99966: '15π',
  99991: '2π',
  100304: '5 × 10^-2 farads',
  102058: 'π/3',
  102240: '20π',
  105103: 'h/(4π)',
  105210: 'h/(2π)',
  106886: '150π',
  106974: 'π/5 rad/s',
  107848: '36π^4',
  108446: '10^-5 METERS',
  109012: '3π',
  109065: '11π/6',
  109433: '10√2',
  109437: '40√2',
  109854: '100 cis(π/2) = 100e^(iπ/2)',
  110581: '32 cis(-π/12)',
  111004: '81π/6',
  111598: 'π, π, 2π, π√2',
  111620: '25π/2',
  112290: '2√30',
  112296: '√7 x/√(1 - x^2)',
  112326: '6π',
  112363: '20π',
  112762: '-2π rad/min',
  112770: '8π^2',
  112836: 'e^(log_6 x)/(x ln 6)',
  112871: '(ln x)^2/2 + C',
  112946: 'sinh^3(2x)/6 + C',
  113554: '-40 DEGREES',
  113562: '-8',
  113931: '-2 METERS PER SECOND',
  115144: '(4√2, 3π/4)',
  115484: '√(-1)',
  120187: '169π',
  120237: '6π',
  120453: '127π',
};

// Multiple-choice choice sets read out in words, in notation (the keyed
// choice's text follows its choice). 109731 ("pi over 2 –4 + 3root3 over
// 2") stays: its grouping is ambiguous.
const CHOICES = {
  443: { W: '6 × 10^-8', X: '2 × 10^-6', Y: '3 × 10^-4', Z: '4 × 10^-2' },
  5522: { W: '6.23 × 10^-3', X: '3 × 10^-8', Y: '9 × 10^-8', Z: '1.08 × 10^-11' },
  73224: { W: '2 × 10^9', X: '2 × 10^11', Y: '2 × 10^14', Z: '2 × 10^17' },
  62984: { W: '4 × 10^2', X: '4 × 10^6', Y: '4 × 10^10', Z: '4 × 10^16' },
  83349: { W: '3 × 10^5', X: '3 × 10^6', Y: '3 × 10^7', Z: '3 × 10^8' },
  32874: { W: '3 × 10^-38 meters', X: '7 × 10^-38 meters', Y: '8 × 10^-38 meters', Z: '10 × 10^-38 meters' },
  74365: { W: '8/17', X: '8/15', Y: '8/13', Z: '8/11' },
  12529: { W: '63', X: '7', Y: '-1/3', Z: '-3' },
  40619: { W: '169π', X: '169π/4', Y: '25π', Z: '25π/4' },
  112285: { W: '20π', X: '30π', Y: '40π', Z: '50π' },
  115074: { W: 'π', X: 'π/2', Y: 'π/4', Z: 'π/8' },
  117251: { W: '24π', X: '86π', Y: '125π', Z: '156π' },
  5675: { W: 'e^(2iπ/5)', X: 'e^(iπ)', Y: 'e^(6iπ/5)', Z: 'e^(8iπ/5)' },
  12866: { W: '-10 + 12i', X: '2 - 14i', Y: '-22 + 26i', Z: '2 - 26i' },
  7299: { W: '4, 0, -3, 1/2', X: '2, 1, 1, -1/2', Y: '1, 0, 0, -1/2', Z: '3, 2, 0, 1/2' },
  109670: { W: '∫_0^π cos(x) dx', X: '∫_(-π/2)^(π/2) cos(x) dx', Y: '∫_(-π/2)^(π/2) sin(x) dx', Z: '∫_π^(2π) sin(x) dx' },
  32736: { W: '1/(s - 4)', X: '1/(s - 16)', Y: '1/(4s)', Z: '1/(16s)' },
  12499: { W: '(x - 2)^(2/3)', X: '(x + 2)^(2/3)', Y: '(x - 2)^(-2/3)', Z: '(x + 2)^(-2/3)' },
  40684: { W: 'e^x cos(x)', X: '-e^x cos(x)', Y: 'e^x sin(x) + e^x cos(x)', Z: 'e^x sin(x) - e^x cos(x)' },
  51445: { W: '25! · 26!/3', X: '26! · 27!/3', Y: '27! · 28!/3', Z: '28! · 29!/3' },
  50923: { W: '100 ln(100)', X: 'ln(100) - 100', Y: '100 ln(100) + 100', Z: '100 ln(100) - 100' },
  5788: { W: '2j - k', X: '3i - 2j + 4k', Y: '-2i + 4j - 6k', Z: 'i + 2j + 3k' },
  62760: { W: '(1/3)^n', X: '1 - (1/3)^n', Y: '(2/3)^n', Z: '1 - (2/3)^n' },
};

// Where the old key was the notation with its reading after it, the
// reading alone is the accept.
const SPOKEN = {
  69508: 'Rate equals k times the concentration of NO squared times the concentration of H2',
  99810: 'negative x squared over y squared',
};

const same = (x, y) => x.trim().toUpperCase() === y.trim().toUpperCase();
const recs = unpack();
const by = new Map(recs.map((r) => [r.i, r]));
let n = 0;
for (const [id, t] of Object.entries(KEY)) {
  const r = by.get(+id);
  if (!r) throw new Error('not in the bank: ' + id);
  if (r.f !== 'SA') throw new Error(id + ' is not short answer');
  const old = SPOKEN[id] || r.a.t;
  // The spoken form first, as the packet prints it; an accept that is now
  // the key goes.
  const ac = [old, ...(r.a.ac || []).filter((x) => !same(x, old))].filter((x) => !same(x, t));
  const ax = (r.a.ax || []).filter((x) => !same(x, t) && !ac.some((y) => same(x, y)));
  const a = { t };
  if (r.a.l) a.l = r.a.l;
  if (ac.length) a.ac = ac;
  if (ax.length) a.ax = ax;
  if (r.a.rj) a.rj = r.a.rj;
  r.a = a;
  n++;
}
let nc = 0;
for (const [id, c] of Object.entries(CHOICES)) {
  const r = by.get(+id);
  if (!r) throw new Error('not in the bank: ' + id);
  if (r.f !== 'MC' || !r.a.l) throw new Error(id + ' is not keyed multiple choice');
  r.c = { ...c };
  r.a = { ...r.a, t: c[r.a.l] };
  nc++;
}

// Powers of ten read out in the questions and choices ("9 times 10^-8",
// "1.08 times 10 to the – 22", "2.6 times 10 to the minus 5th power"):
// written with × and ^.
const TEN_SPOKEN = /(\d[\d.,]*)\s+(?:times|x|X)\s+(?:ten|10)\s+(?:raised\s+)?to\s+the\s+(?:power\s+of\s+)?(negative\s+|minus\s+|–\s*|-\s*)?(\d+)(?:st|nd|rd|th)?(?:\s+power)?\b/gi;
const TEN_TIMES = /(\d[\d.,]*)\s+times\s+10\^/gi;
const tens = (x) => String(x).replace(TEN_SPOKEN, (m, a, neg, e) => `${a} × 10^${neg ? '-' : ''}${e}`).replace(TEN_TIMES, '$1 × 10^');
let nt = 0;
for (const r of recs) {
  const q = tens(r.q);
  let changed = q !== r.q;
  r.q = q;
  if (r.c) {
    for (const L of Object.keys(r.c)) { const v = tens(r.c[L]); if (v !== r.c[L]) { r.c[L] = v; changed = true; } }
    if (r.f === 'MC' && r.a.l && r.c[r.a.l]) r.a = { ...r.a, t: r.c[r.a.l] };
  }
  if (changed) nt++;
}

// Three accepts written with superscript characters, which the bank doesn't
// use (24723 "19.6 m/s²", 112770 "8π²", 120445 "40π²"): written with ^.
const SUP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-', '⁺': '+' };
let sup = 0;
for (const r of recs) {
  for (const k of ['ac', 'ax', 'rj']) {
    if (!r.a[k]) continue;
    r.a[k] = r.a[k].map((x) => {
      if (!/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]/.test(x)) return x;
      sup++;
      return x.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/g, (m) => '^' + (m.length > 1 ? '(' + [...m].map((c) => SUP[c]).join('') + ')' : SUP[m]));
    });
    r.a[k] = r.a[k].filter((x, j, all) => !same(x, r.a.t) && all.findIndex((y) => same(x, y)) === j);
    if (!r.a[k].length) delete r.a[k];
  }
}
pack(recs);
console.log(`Changed ${n} keys and ${nc} choice sets; powers of ten written out in ${nt} questions; ${sup} accepts written with ^.`);
