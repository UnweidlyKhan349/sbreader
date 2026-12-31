#!/usr/bin/env node
/* One-off (December 30, 2026, the third batch that day): misspelled scientists'
   names in the possessive ("Moh's hardness scale", "Reynold's number",
   "Huygen's principle"), "a 8 volt battery", and words misspelled once or twice
   in the whole bank ("pertibular", "stalagtites"), in the bank, the questions
   left out and the packets' own wording (data/packet-wording/). They were found
   by reading every word the bank uses three times or less beside the common
   word a letter away. Only the slip changes; nothing here changes what a
   question asks. question-scan.js and misspellings.json look for them from now
   on. Run it again and it does nothing.

     node tools/typos-2026-12-30c.js [--list]   (--list: show, change nothing) */
const fs = require('fs');
const path = require('path');
const { unpack, pack } = require('./bank.js');
const ROOT = path.join(__dirname, '..');

// Anywhere.
const ALL = [[/\b[Mm]oh['’]s(?= )/g, 'Mohs'], [/\bcrystalize/g, 'crystallize'], [/\bCrystalize/g, 'Crystallize'], [/\bdependance\b/g, 'dependence'], [/\bReynold['’]s\b/g, 'Reynolds'], [/\bStoke(['’])s\b/g, 'Stokes$1'], [/\bHuygen(['’])s\b/g, 'Huygens$1'],
  [/\bArchimede(['’])s\b/g, 'Archimedes$1'], [/\bDescarte(['’])s\b/g, 'Descartes$1'], [/\bWein(['’])s (?=[Ll]aw|constant|[Dd]isplacement)/g, 'Wien$1s '],
  [/\bGrave(['’])s (?=[Dd]isease)/g, 'Graves$1 '], [/\bBoyles['’]s law/g, 'Boyle’s law'], [/\bBoyles Law/g, "Boyle's Law"], [/\bHesse(['’])s Law/g, 'Hess$1s Law'],
  [/\baccidently\b/g, 'accidentally'], [/\bLe Chatelier's Principles predicts/g, "Le Chatelier's Principle predicts"],
  // "a 8 cm rod", "A 11 volt battery", "a 80% chance"
  [/(?<![\w-] ?(?:Vitamin|vitamin|type|hepatitis|Hepatitis) )\b([Aa]) (?=(?:8\d*|11|18)(?:\.\d+)?(?: ?%|[ -]?[a-zA-Z]{1,}))/g, '$1n ']];
// question id: wrong words, right words, wrong words, right words …
const FIX = {
  62694: ["maximum numbers of games","maximum number of games"],
  24504: ["being heating to temperature","being heated to temperatures"],
  3410: ["but instead fuse deuterium","but instead fuses deuterium"],
  3490: ["Who’s research","Whose research"],
  5340: ["other type of fermions which have mass but are","other type of fermion which has mass but is"],
  6961: ["milimeters","millimeters"],
  7285: ["and are the size","and is the size"],
  12413: ["perapsis","periapsis"],
  14613: ["splitting patters","splitting patterns"],
  16016: ["impedence","impedance"],
  18938: ["GADPH","GAPDH"],
  19631: ["indictor","indicator"],
  19989: ["an 32 bit","a 32 bit","an 16 bit","a 16 bit"],
  20138: ["lightening","lightning"],
  27444: ["heat -generating","heat-generating"],
  31594: ["where in a particle","wherein a particle"],
  34165: ["an 30-degree","a 30-degree"],
  36301: ["posses","possesses"],
  36311: ["is 2 kilometer,","is 2 kilometers,"],
  41191: ["posses","possess"],
  41495: ["Arachnoids","Arachnids"],
  42585: ["pertibular","peritubular"],
  44165: ["crystalize","crystallize"],
  46017: ["the sames","the same"],
  48876: ["seive","sieve","sclariform","scalariform"],
  49269: ["Chargoff","Chargaff"],
  53151: ["mow a law in","mow a lawn in"],
  53886: ["three statements which are true concerning climate","three statements concerning climate"],
  55552: ["who’s equations","whose equations"],
  59942: ["adenylyl cylase","adenylyl cyclase"],
  68411: ["fruit smelling breath","fruity smelling breath"],
  71307: ["posses","possesses"],
  74092: ["dependance","dependence"],
  77411: ["PROPASE","PROPHASE"],
  81013: ["tetraoxide","tetroxide"],
  82681: ["argonite","aragonite"],
  88992: ["lightening","lightning"],
  89194: ["Who’s book","Whose book"],
  89514: ["adherans","adherens"],
  89711: ["lightening","lightning"],
  97844: ["TRUE of bryophyte:","TRUE of bryophytes:"],
  101953: ["the arsin(","the arcsin("],
  102219: ["who's primary","whose primary"],
  102423: ["and are the result","and is the result"],
  102711: ["Nterminus","N-terminus"],
  103042: ["auxillary","auxiliary"],
  103067: ["veination","venation"],
  103315: ["froms continuous","forms continuous"],
  104336: ["Tellar","Teller"],
  104412: ["procession for","precession for"],
  104681: ["Leeching","Leaching"],
  104745: ["tetraoxide","tetroxide"],
  105511: ["Anteres","Antares"],
  105582: ["and are known","and is known"],
  107723: ["that some prokaryotes stick to their substrate or to another using these appendages?","that some prokaryotes use to stick to their substrate or to one another?"],
  108065: ["a mass of 100kg an initial","a mass of 100kg and an initial"],
  108533: ["so,etimes","sometimes"],
  109925: ["Impedence","Impedance"],
  110715: ["wavey","wavy"],
  111113: ["vertebraes","vertebrates"],
  111769: ["Name all of the following three values of the inductance and capacitance will","Name all of the following three values of the inductance and capacitance for which"],
  112016: ["leeching","leaching"],
  112232: ["helps stores nutrients","helps store nutrients"],
  112766: ["It is a soft an easily","It is a soft and easily"],
  113993: ["milimeters","millimeters"],
  114296: ["1)Achondroplasmia","1) Achondroplasia"],
  114731: ["and have over","and has over","homosporous and produce sori","homosporous and produces sori"],
  114800: ["sheathes","sheaths"],
  114871: ["famete","gamete"],
  115016: ["Mickhael","Mikhail"],
  115083: ["inversible","invertible"],
  115965: ["Juxtomedullary","Juxtamedullary"],
  116024: ["wavey","wavy"],
  116055: ["Anthropods","Arthropods"],
  116788: ["is first seens","is first seen"],
  119069: ["Who's experiment","Whose experiment"],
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
