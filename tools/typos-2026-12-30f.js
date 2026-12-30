#!/usr/bin/env node
/* One-off (December 30, 2026, the sixth batch that day): the last slips a
   sample of 300 and a search of the bank turned up: a little word said twice
   ("by what factor is the speed multiplied by?", "from what is the bromine
   extracted from?"), "3-times", "it speed" for "its speed", a zero for the
   letter O or a capital in a formula ("H20", "HCL"), and a few single ones
   ("multiples a unit"). It works on the bank, the questions left out and the
   packets' own wording (data/packet-wording/). Only the slip changes; nothing
   here changes what a question asks. question-scan.js looks for the kinds that
   can come back. Run it again and it does nothing.

     node tools/typos-2026-12-30f.js [--list]   (--list: show, change nothing) */
const fs = require('fs');
const path = require('path');
const { unpack, pack } = require('./bank.js');
const ROOT = path.join(__dirname, '..');

const ALL = [
  [/\b([Bb]y what factor [^?.;]*\b(?:multiplied|increased?|changed?|multiply|decreased?|scaled?|reduced)) by\?/g, '$1?'],
  [/\b(\d(?:\.\d)?)-times\b(?! (?:table|speed))/g, '$1 times'], [/\bH20\b/g, 'H2O'], [/\bN20\b/g, 'N2O'], [/\bHCL\b/g, 'HCl'], [/\bNACl\b/g, 'NaCl'],
];
// question id: wrong words, right words, wrong words, right words …
const FIX = {
  1190: ['1, 1, 2, What', '1, 1, 2. What'],
  5561: ['NA+ AND K+', 'Na+ AND K+'],
  8613: ['1, 3-dicarbonyl', '1,3-dicarbonyl'],
  8864: ['each set of three are used', 'each set of three is used'],
  9161: ['f(x) = ln(x), Which', 'f(x) = ln(x), which'],
  9419: ['2, 2, 4 TRIMETHYLPENTANE', '2,2,4-TRIMETHYLPENTANE'],
  20414: ['from which the eclipse is being viewed from', 'from which the eclipse is being viewed'],
  20702: ['2, 3-pentanediol', '2,3-pentanediol'],
  25107: ['excessive amount of chloride ions', 'excessive amounts of chloride ions'],
  30592: ['near it south pole', 'near its south pole'],
  31670: ['4x + 3, Name', '4x + 3, name'],
  31758: ['5 m/s^2, How far it will travel', '5 m/s^2. How far will it travel'],
  46042: ['in what process does C3b aid in?', 'in what process does C3b aid?'],
  46260: ['is A proportional to?', 'is A proportional?'],
  50124: ['In HTML, What', 'In HTML, what'],
  50764: ['November 29th land on?', 'November 29th land?'],
  53682: ['objects, Due', 'objects. Due'],
  53793: ['55 dB, How', '55 dB, how'],
  54130: ['COVID-19, In', 'COVID-19. In'],
  54166: ['is 18, What', 'is 18, what'],
  59453: ['that multiples a unit', 'that multiplies a unit'],
  61388: ['1, 2-difluoroethane', '1,2-difluoroethane'],
  69684: ['How much does work is done', 'How much work is done'],
  71701: ['Machines, But his starting', 'Machines if his starting'],
  71744: ['element 1, What', 'element 1, what'],
  74326: ['itself belong to?', 'itself belong?'],
  16776: ['displacement proportional to?', 'displacement proportional?'],
  76404: ['3 times as old than Alice', '3 times as old as Alice', '3-times as old than Alice', '3 times as old as Alice', 'In 6 years from now', '6 years from now'],
  80391: ['does sodium becomes', 'does sodium become'],
  84508: ['of the paper on in a certain', 'of the paper in a certain'],
  85410: ['4x + 4, What', '4x + 4, what'],
  87067: ['is R, If', 'is R, if'],
  90654: ['amalgams The', 'amalgams. The'],
  99645: ['can f(x) be in?', 'can f(x) be?'],
  100385: ['but it speed', 'but its speed'],
  101640: ['In modern taxonomy in what domain is the kingdom Animalia located in', 'In modern taxonomy, in what domain is the kingdom Animalia located'],
  102611: ['CL^(-)', 'Cl^(-)'],
  103821: ['constant R, Calculate', 'constant R, calculate'],
  104751: ['the bromine extracted from?', 'the bromine extracted?'],
  105790: ['a plant cell best works at?', 'a plant cell best works?'],
  106538: ['a shoot apical meristems from which the leaf arises from', 'a shoot apical meristem from which the leaf arises'],
  106546: ['1, 3-hydroxyl', '1,3-hydroxyl'],
  107042: ['acceleration of universe', 'acceleration of the universe'],
  108368: ['byproducts of in the manufacture', 'byproducts in the manufacture'],
  108490: ['because of it ability o hold', 'because of its ability to hold'],
  109447: ['Using number, put', 'Using numbers, put', 'renin-angiotensin- aldosterone', 'renin-angiotensin-aldosterone'],
  109650: ['or CL-:', 'or Cl^-:'],
  109711: ['nitrite(N02 -)', 'nitrite (NO2^-)', '(N03-)', '(NO3^-)'],
  109979: ['makes it own', 'makes its own'],
  110356: ['are they located on?', 'are they located?'],
  111888: ['The period Is', 'The period is'],
  112022: ['is equal to that of at the top', 'is equal to that at the top'],
  112763: ['is being tested The', 'is being tested. The'],
  113142: ['2, 4 dimethyl pentane', '2,4-dimethylpentane'],
  113581: ['What is the name for a meteoroid that burns up in earth\'s atmosphere is called what?', 'What is the name for a meteoroid that burns up in Earth\'s atmosphere?'],
  114576: ['characteristics of universe', 'characteristics of the universe'],
  114918: ['Volume stress Is', 'Volume stress is', 'proportional to strain.60', 'proportional to strain'],
  115024: ['What does the "OSI" an abbreviation of in', 'What is "OSI" an abbreviation of in'],
  116095: ['The layer of graphite are', 'The layers of graphite are'],
  116308: ['2, 2, 4-TRIMETHYLPENTANE', '2,2,4-TRIMETHYLPENTANE'],
  117127: ['3, 3, 5-trimethylheptane', '3,3,5-trimethylheptane'],
  119334: ['the bond of the hydrogen in', 'the bonds of the hydrogens in'],
  119395: ['does water has its', 'does water have its'],
};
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
    const to = mend(o[k], r.i);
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
