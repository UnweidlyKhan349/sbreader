#!/usr/bin/env node
/* Misspelled names and technical words (December 30, 2026), found by comparing
   every capitalized word with a much commoner one a letter or two away ("Earnest
   Rutherford", "Michaelis-Menton", "Bernard's star", "Rayleigh-Jean's law").
   Put right wherever they occur: in the bank, in the unplayed questions and on
   the packet pages. Nothing here changes what a question asks. Hidden accepts
   are left alone (a player may type the misspelling).
   Run once: node tools/typos-2026-12-30.js [--list], then
   node tools/meta-counts.js. */
const fs = require('fs');
const path = require('path');
const { unpack, pack } = require('./bank.js');

const ROOT = path.join(__dirname, '..');
// [misspelling, spelling]: a word that is wrong wherever it stands; the first
// letter's case, or all capitals, is kept.
const WORDS = [
  ['addision', 'addison'], ['angelmann', 'angelman'], ['animala', 'animalia'], ['apparatatus', 'apparatus'], ['archaens', 'archaeans'],
  ['bergerson', 'bergeron'], ['brakett', 'brackett'], ['cnideria', 'cnidaria'], ['currie', 'curie'], ['curvier', 'cuvier'], ['edmann', 'edman'],
  ['glycolitic', 'glycolytic'], ['halfing', 'halving'], ['hasselbach', 'hasselbalch'], ['herault', 'heroult'], ['hoofstee', 'hofstee'],
  ['hoogsten', 'hoogsteen'], ['huntingon', 'huntington'], ['hûckel', 'hückel'], ['ingolg', 'ingold'], ['issac', 'isaac'], ['kirchoff', 'kirchhoff'],
  ['koppern', 'köppen'], ['kuroshiro', 'kuroshio'], ['laeks', 'lakes'], ['linneaus', 'linnaeus'], ['malanogaster', 'melanogaster'],
  ['mclaurin', 'maclaurin'], ['messelson', 'meselson'], ['methanic', 'methanoic'], ['pallidium', 'pallidum'], ['prescence', 'presence'],
  ['procelarum', 'procellarum'], ['ptolemic', 'ptolemaic'], ['quiesser', 'queisser'], ['schwarzchild', 'schwarzschild'], ['tulley', 'tully'],
  ['vaper', 'vapor'], ['wolgang', 'wolfgang'], ['proteosomes', 'proteasomes'], ['proteosome', 'proteasome'],
].map(([a, b]) => [new RegExp(`(?<![A-Za-zÀ-ɏ])${a}(?![A-Za-zÀ-ɏ])`, 'gi'), b]);
// A word that is right elsewhere, wrong in this company.
const PHRASES = [
  [/\b(Achaean)(?= (?:Eon|Era|Period|crust|rock|craton))/gi, 'archean'],
  [/\b(Bernard)(?=['’]s star)/gi, 'barnard'],
  [/(?<=\bborn[- –])(meyer)\b/gi, 'mayer'],
  [/\b(canus)(?= (?:major|minor))/gi, 'canis'],
  [/(?<=peru[- –])(chili)\b/gi, 'chile'],
  [/(?<=\bjames )(clark)(?= maxwell)/gi, 'clerk'],
  [/(?<=\bhexagonal |\bcubic )(closet)(?= pack)/gi, 'closest'],
  [/(?<=\bauguste )(compte)\b/gi, 'comte'],
  [/\b(daniel)(?= cells?\b)/gi, 'daniell'],
  [/(?<=\bvas )(deference)\b/gi, 'deferens'],
  [/\b(earnest|ernst)(?= rutherford)/gi, 'ernest'],
  [/(?<=\bfrye and )(eddin)\b/gi, 'edidin'],
  [/\b(endoplastic)(?= reticulum)/gi, 'endoplasmic'],
  [/\b(eurasia)(?= plate\b)/gi, 'eurasian'],
  [/\b(ferrell)(?= cell)/gi, 'ferrel'],
  [/\b(fisher)(?= (?:esterification|projection|indole|carbene))/gi, 'fischer'],
  [/\b(frederich)(?= w[oö]hler)/gi, 'friedrich'],
  [/(?<=\bkaspar )(fredrich)\b/gi, 'friedrich'],
  [/\b(fredrick)(?= reines)/gi, 'frederick'],
  [/(?<=\bgalileo )(galilee)\b/gi, 'galilei'],
  [/\b(golgo)(?= app?arat)/gi, 'golgi'],
  [/\b(gorden)(?= (?:e\. )?moore)/gi, 'gordon'],
  [/(?<=van de )(graaf|graff)(?= )/gi, 'graaff'],
  [/\b(graham)(?=[- –]schmidt)/gi, 'gram'],
  [/(?<=\bgreenhouse )(gasses)\b/gi, 'gases'],
  [/\b(hailey)(?=['’]s comet)/gi, 'halley'],
  [/\b(henry)(?= becquerel)/gi, 'henri'],
  [/\b(heuring)(?=[- –]bruer)/gi, 'hering'],
  [/(?<=\bhe(?:u)?ring[- –])(bruer)\b/gi, 'breuer'],
  [/(?<=\bjules )(hoffman)\b/gi, 'hoffmann'],
  [/\b(huckle)(?=['’]s (?:law|rule))/gi, 'hückel'],
  [/^(identity)(?= all of)/gi, 'identify'],
  [/(?<=\bcreutzfeldt[- –])(jacob)\b/gi, 'jakob'],
  [/\b(jean['’]s)(?= (?:mass|criterion|length|instability))/gi, 'jeans'],
  [/(?<=\brayleigh[- –])(jean['’]s)\b/gi, 'jeans'],
  [/\b(lehman)(?= discontinuity)/gi, 'lehmann'],
  [/\b(magellan)(?= clouds?)/gi, 'magellanic'],
  [/(?<=\bmichaelis[- –])(menton)\b/gi, 'menten'],
  [/(?<=\bin )(newtown)(?= meters)/gi, 'newton'],
  [/\b(nicolas)(?= copernicus)/gi, 'nicolaus'],
  [/(?<=\bsex )(pillus)\b/gi, 'pilus'],
  [/\b(rachael)(?= carson)/gi, 'rachel'],
  [/\b(reisner)(?=[- –]nordstr)/gi, 'reissner'],
  [/\b(rouche)(?= mouton)/gi, 'roche'],
  [/(?<=\bsea )(squire)\b/gi, 'squirt'],
  [/\b(sterling|stirlin)(?= (?:cycle|engine))/gi, 'stirling'],
  [/(?<=\bgram )(straining)\b/gi, 'staining'],
  [/^(supposed)(?= that x)/gi, 'suppose'],
  [/(?<=\bswift[- –])(turtle)\b/gi, 'tuttle'],
  [/\b(terrar)(?= lab)/gi, 'terrer'],
  [/\b(thompson)(?= scattering)/gi, 'thomson'],
  [/\b(turbidite)(?= currents)/gi, 'turbidity'],
  [/(?<=\bvan der )(walls)\b/gi, 'waals'],
  [/\b(wegner)\b(?! classification)/gi, 'wegener'],
];
const FIX = {   // one question's own slip
  114382: [[/\bGalilee Galileo\b/g, 'Galileo Galilei']],
  245: [[/\bto Jeans criterion/g, 'to the Jeans criterion']],
  43968: [[/\bRayleigh Jeans Law/g, 'Rayleigh-Jeans Law']],
  112174: [[/\baxel tilt/g, 'axial tilt']],
  97346: [[/\bcar breaks\b/g, 'car brakes'], [/\bwheel axel\b/g, 'wheel axle']],
  107585: [[/\bWhat cases small\b/g, 'What causes small']],
  98038: [[/\bDOE researches at\b/g, 'DOE researchers at']],
  118586: [[/\bLupis\b/g, 'Lupus']],
  120608: [[/\bEdward Halle\b/g, 'Edmond Halley']],
  58457: [[/\bCourse-grained\b/g, 'Coarse-grained']],
  17680: [[/\bATP dependant\b/g, 'ATP dependent']],
};
const cased = (from, to) => (from === from.toUpperCase() ? to.toUpperCase() : /^[A-ZÀ-Þ]/.test(from) ? to[0].toUpperCase() + to.slice(1) : to);
function mend(s, id) {
  for (const [re, to] of WORDS.concat(PHRASES)) s = s.replace(re, (m) => cased(m, to));
  for (const [re, to] of FIX[id] || []) s = s.replace(re, to);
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
