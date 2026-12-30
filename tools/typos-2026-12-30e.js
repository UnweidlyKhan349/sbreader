#!/usr/bin/env node
/* One-off (December 30, 2026, the fifth batch that day): slips a dictionary
   can't see, from a fifth random 300 and a search of the whole bank for the
   same kinds: a new sentence joined on with a comma ("to flower, They
   designed"), a question's first word in a capital after its opening clause,
   an apostrophe left out ("an asteroids orbit", "Charles law"), a space before
   a full stop, a plural after "a" ("a dehydration reactions"), a minus sign or a dash with
   spaces round it that the site closes up ("the line-x + y"), and two names
   (Landau, Landau-Yang). It works on the bank, the questions left out and the
   packets' own wording (data/packet-wording/). Only the slip changes; nothing
   here changes what a question asks. question-scan.js looks for the kinds that
   can come back. Run it again and it does nothing.

     node tools/typos-2026-12-30e.js [--list]   (--list: show, change nothing) */
const fs = require('fs');
const path = require('path');
const { unpack, pack } = require('./bank.js');
const ROOT = path.join(__dirname, '..');

const ALL = [
  [/\bLandow Effect\b/g, 'Landau Effect'], [/\bLandau-Young theorem\b/g, 'Landau-Yang theorem'], [/\bXMM newton\b/g, 'XMM-Newton'],
  [/(?<!\bThe )\b(Archimedes|Huygens) (principle)\b/gi, '$1’ $2'], [/\b(Stokes) (law)\b/gi, '$1’ $2'], [/\bCharles ([Ll]aw)\b/g, 'Charles’s $1'], [/\bCHARLES LAW\b/g, 'CHARLES’S LAW'],
];
// question id: wrong words, right words, wrong words, right words …
const FIX = {
  316: ['three substances, when present, result', 'three substances that, when present, result'],
  3089: ['Theory, Identify', 'Theory, identify'],
  7060: ['In degrees, What', 'In degrees, what'],
  8963: ['strands, Which', 'strands, which'],
  9328: ['number, Order', 'number, order'],
  9495: ['distinct, What', 'distinct, what'],
  9636: ['number, Identify', 'number, identify'],
  11228: ['kilodaltons. which', 'kilodaltons, which', 'often considered the guardian angel of the genome is', 'often considered the guardian angel of the genome, is'],
  11921: ['a finite rational numbers', 'a finite number of rational numbers'],
  12465: ['tenth, If', 'tenth, if'],
  13085: ['An ejected electrons velocity', 'An ejected electron’s velocity'],
  14453: ['A reactions entropy', 'A reaction’s entropy'],
  14812: ['a plant ovule functions has', 'a plant ovule has'],
  24747: ['number, Which', 'number, which'],
  24785: ['a flower have a loss-of-function mutation, Which', 'a flower has a loss-of-function mutation, which'],
  // a minus sign with a space after it: the site closes up "a - b" from the
  // PDFs, so "the line - x" was shown as "the line-x"
  114: ['the - 3 coulomb', 'the -3 coulomb'],
  1569: ['V(r) = - Gnm/r', 'V(r) = -Gnm/r'],
  1671: ['= - x^(2)j', '= -x^(2)j'],
  1844: ['the line - 7x', 'the line -7x'],
  13018: ['both + and - variants', 'both + and − variants'],
  13102: ['equivalent to - bv', 'equivalent to -bv'],
  24957: ['friction does - 120', 'friction does -120'],
  27889: ['three terms - 2025', 'three terms −2025'],
  30795: ['the equation - t^4', 'the equation -t^4', 't = - √5', 't = -√5'],
  31392: ['the line - x + y', 'the line -x + y'],
  53221: ['y= - x^2', 'y = -x^2'],
  62128: ['= - e^(-iπ)', '= -e^(-iπ)'],
  77317: ['true: - p / 3', 'true: -p / 3'],
  80175: ['= - tanθ_2', '= -tanθ_2'],
  115966: ["= - e^x", "= -e^x"],
  // and a dash between two thoughts, which it closed up the same way
  55465: ['α-synuclein - Alzheimer', 'α-synuclein – Alzheimer'],
  69400: ['the next number - 3, 4', 'the next number – 3, 4'],
  113653: ['trophs - ', 'trophs – '],
  121821: ['Scoria - ', 'Scoria – ', 'Tephra - ', 'Tephra – ', 'Phreatic eruption - ', 'Phreatic eruption – ', 'Lahar - ', 'Lahar – '],
  125033: ['cells - ', 'cells – ', 'Tubules - ', 'Tubules – ', 'Nephridia - ', 'Nephridia – ', 'gland - ', 'gland – '],
  126931: ['is corrupted - a', 'is corrupted – a'],
  127543: ['the network - they', 'the network – they'],
  41186: ['star system, Order', 'star system, order'],
  41674: ['H2O (g) Identify', 'H2O (g). Identify'],
  41961: ['+ d, Identify', '+ d, identify'],
  43559: ['minute, How', 'minute, how'],
  43635: ['an asteroids orbit', 'an asteroid’s orbit'],
  43721: ['upwards, If', 'upwards. If'],
  44745: ['It is can be used', 'It can be used'],
  46968: ['global health Which', 'global health. Which'],
  47665: ['regarding this phenomena', 'regarding this phenomenon', 'periods of the time', 'periods of time'],
  52510: ['mutations. which allows', 'mutations, which allows'],
  52864: ['is 0.4 What', 'is 0.4. What'],
  52951: ['spina bifida Which', 'spina bifida. Which'],
  53638: ['horizontal, If', 'horizontal. If'],
  53650: ['center, What', 'center. What'],
  53670: ['ions, Identify', 'ions. Identify'],
  53717: ['stimulation, For', 'stimulation. For'],
  53738: ['reaction, Which', 'reaction. Which'],
  53751: ['rotation, Earlier', 'rotation. Earlier', 'in the sun, What', 'in the sun. What'],
  53761: ['1500 m/s, What', '1500 m/s. What'],
  53767: ['fix nitrogen, Identify', 'fix nitrogen. Identify', 'three statements are likely true', 'three statements that are likely true'],
  53784: ['soils, The', 'soils. The'],
  53796: ['to flower, They', 'to flower. They'],
  53805: ['structures, They', 'structures. They', '3) NADH,', '3) NADH.'],
  53994: ['neutrinos, Identify', 'neutrinos. Identify'],
  54005: ['particles, This', 'particles. This'],
  54017: ['chemistry, Order', 'chemistry. Order'],
  54053: ['function, What', 'function. What'],
  54066: ['photons, Assuming', 'photons. Assuming'],
  54091: ['several eigenstates suddenly', 'several eigenstates, suddenly', 'one eigenstate, Which', 'one eigenstate. Which'],
  54118: ['microbes, To', 'microbes. To'],
  54129: ['catalysts, The', 'catalysts. The'],
  54160: ['gas, They', 'gas. They'],
  54179: ['membrane, What', 'membrane. What'],
  59630: ['a mass of 4-kilograms', 'a mass of 4 kilograms'],
  68131: ['10 centimeters front of', '10 centimeters in front of'],
  68151: ['energy. what', 'energy. What'],
  74886: ['Newtons Laws', 'Newton’s Laws'],
  75552: ['the suns planets', 'the Sun’s planets'],
  75684: ['the suns light', 'the Sun’s light'],
  79073: ['squared, What', 'squared, what'],
  88781: ['leucine;,', 'leucine;'],
  90213: ['to humans What', 'to humans. What'],
  91902: ['a persons hearing', 'a person’s hearing'],
  94861: ['m/s^2 What', 'm/s^2, what'],
  95825: ['an observers meridian', 'an observer’s meridian'],
  95998: ['Kirchhoff Law', 'Kirchhoff’s Law'],
  98177: ['which of the following was can carbon dioxide be', 'which of the following ways carbon dioxide can be'],
  98221: ['CO2 .', 'CO2.'],
  100065: ['for them meet', 'for them to meet'],
  100289: ['J kg –1 K –1', 'J kg^(–1) K^(–1)'],
  101226: ['the flowing three', 'the following three'],
  103023: ['a 5 ohm resistors', 'a 5 ohm resistor'],
  103434: ['an enzymes acts on', 'an enzyme acts on'],
  107074: ['in torr, What', 'in torr, what'],
  108541: ['metabolism decreases What', 'metabolism decreases. What'],
  108630: ['a dehydration reactions', 'a dehydration reaction'],
  109397: ['releases a hydronium ions', 'releases hydronium ions'],
  109565: ['What rule is can be', 'What rule can be'],
  110068: ['When a liquids viscosity', 'When a liquid’s viscosity'],
  110459: ['an organisms chemical', 'an organism’s chemical'],
  113654: ['0.6c, What is his height of the man', '0.6c, what is the height of the man'],
  114214: ['Currently, What', 'Currently, what'],
  114378: ['the Sun, What', 'the Sun, what'],
  115866: ['Kepler second law', 'Kepler’s second law'],
  117878: ['the earths axis', 'the earth’s axis'],
  118669: ['The elaioplasts stores _______ ,', 'The elaioplast stores _______,', 'chromoplast store_________', 'chromoplast stores _________'],
  118712: ['3 , reticulated', '3, reticulated'],
  118949: ['Descartes Law', 'Descartes’ Law'],
  119111: ['(m*v) ?', '(m*v)?'],
  120436: ['5x + 6 ,', '5x + 6,'],
  120468: ['an isosceles triangles', 'an isosceles triangle'],
  121467: ['the word, What', 'the word, what'],
  122420: ['that he can enclosed', 'that he can enclose'],
  127339: ['the rod, Find', 'the rod, find'],
};
// a space before a full stop; only in the bank (in a packet's own words it can
// mark where a formula was lost)
const STOP = /(?<=\S) \.(?=\s+[A-Z][a-z]|$)/g;
function mend(s, id) {
  for (const [re, to] of ALL) s = s.replace(re, to);
  const l = FIX[id] || [];
  for (let i = 0; i < l.length; i += 2) if (!l[i + 1].includes(l[i]) || !s.includes(l[i + 1])) s = s.split(l[i]).join(l[i + 1]);
  return s;
}
const list = process.argv.includes('--list');
const near = (a, b) => { let i = 0; while (a[i] === b[i]) i++; return `${a.slice(Math.max(0, i - 30), i + 28)}  ⇒  ${b.slice(Math.max(0, i - 12), i + 22)}`; };
const changed = new Set(); const slugs = new Set();
const recs = unpack();
for (const r of recs) {
  const fix = (o, k) => {
    if (typeof o[k] !== 'string') return;
    const to = mend(o[k], r.i).replace(STOP, '.');
    if (to === o[k]) return;
    if (list) console.log(r.i, r.ts, '|', near(o[k], to));
    o[k] = to; changed.add(r.i); slugs.add(r.ts);
  };
  fix(r, 'q');
  if (r.c) for (const k of Object.keys(r.c)) fix(r.c, k);
  if (r.a) { fix(r.a, 't'); for (const k of Object.keys(r.a.ac || [])) fix(r.a.ac, k); }
}
if (!list) pack(recs);

// The other two folders are text files, so only the words change in them.
let other = 0;
for (const dir of ['data/packet-wording', 'data/removed']) {
  for (const f of fs.readdirSync(path.join(ROOT, dir))) {
    if (!f.endsWith('.json')) continue;
    const file = path.join(ROOT, dir, f);
    const old = fs.readFileSync(file, 'utf8');
    const s = old.split('\n').map((l) => { const to = mend(l, (l.match(/^\s*"(\d+)"/) || [])[1]); if (list && to !== l) console.log(`${dir}/${f}`, '|', near(l, to)); return to; }).join('\n');
    if (s !== old) { JSON.parse(s); if (!list) fs.writeFileSync(file, s); other++; }
  }
}
console.log(`${changed.size} questions in ${slugs.size} tournaments; ${other} other files`);
console.log([...slugs].sort().join(','));
