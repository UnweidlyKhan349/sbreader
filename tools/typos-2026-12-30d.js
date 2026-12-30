#!/usr/bin/env node
/* One-off (December 30, 2026, the fourth batch that day): about 240 words
   misspelled once or a few times in the whole bank ("Camplyobacter",
   "arachadonic", "Swartzchild", "Murchinson"), found by holding every word the
   bank uses four times or less against an English and a medical dictionary and
   reading what was in neither; "a HR diagram", "a SN2 reaction" (a letter said
   with a vowel sound takes "an"); and wrong or missing little words from a
   fourth random 300. It works on the bank, the questions left out and the
   packets' own wording (data/packet-wording/). Only the slip changes; nothing
   here changes what a question asks. question-scan.js and misspellings.json
   look for them from now on. Run it again and it does nothing.

     node tools/typos-2026-12-30d.js [--list]   (--list: show, change nothing) */
const fs = require('fs');
const path = require('path');
const { unpack, pack } = require('./bank.js');
const ROOT = path.join(__dirname, '..');

// Misspelled words, anywhere. The first letter keeps its case; all capitals stay so.
const WORDS = {
  accomodation: 'accommodation', acidiosis: 'acidosis', aggredation: 'aggradation', algaes: 'algae', alleving: 'alleviating',
  ameutuer: 'amateur', amigdyla: 'amygdala', amphiphatic: 'amphipathic', amphiphillic: 'amphiphilic', amphobles: 'amphiboles',
  analogus: 'analogous', anastamosing: 'anastomosing', ancyolstoma: 'ancylostoma', annamox: 'anammox', anueploidic: 'aneuploid',
  apomorpies: 'apomorphies', apopmorphy: 'apomorphy', aquiduct: 'aqueduct', arachadonic: 'arachidonic', archemidies: 'Archimedes',
  arentite: 'arenite', arginosuccinate: 'argininosuccinate', autochton: 'autochthon', backswash: 'backwash', basidomycete: 'basidiomycete',
  bathyalpelagic: 'bathypelagic', benzoine: 'benzoin', betelguese: 'Betelgeuse', bioflavinoids: 'bioflavonoids', biolocial: 'biological',
  biotechnlogical: 'biotechnological', bottomost: 'bottommost', bournite: 'bornite', buckeyballs: 'buckyballs', cadherens: 'cadherins',
  camplyobacter: 'Campylobacter', cataclastite: 'cataclasite', catastrophies: 'catastrophes', cavvidae: 'Caviidae', cellulosistic: 'cellulosic',
  chelieriforms: 'cheliceriforms', chlorinit: 'chlorinity', coelems: 'coeloms', coloumb: 'coulomb', conjunctivitus: 'conjunctivitis',
  considerating: 'considering', constitional: 'constitutional', constrigence: 'constringence', crptophyta: 'Cryptophyta', cyanocobalmin: 'cyanocobalamin',
  deodurisation: 'deodorisation', dephorsphorylate: 'dephosphorylate', detatches: 'detaches', diabete: 'diabetes', diaestomeric: 'diastereomeric',
  dicholorobis: 'dichlorobis', dideoxinucleotides: 'dideoxynucleotide', dihydroxybeneze: 'dihydroxybenzene', dioxydiflouride: 'dioxydifluoride', discomformities: 'disconformities',
  distintively: 'distinctively', eicosenoid: 'eicosanoid', eicosonoic: 'eicosanoic', elioplast: 'elaioplast', endjoining: 'end joining',
  eschelle: 'echelle', esophagal: 'esophageal', exaption: 'exaptation', existant: 'existent', feasbility: 'feasibility',
  feuled: 'fueled', flioviridiae: 'Filoviridae', fliovirus: 'filovirus', florinaition: 'fluorination', formanifers: 'foraminifers',
  fruiticose: 'fruticose', gassifies: 'gasifies', ginkophyta: 'Ginkgophyta', gluatamatergic: 'glutamatergic', glutein: 'gluten',
  glyoxisome: 'glyoxysome', graffian: 'Graafian', granordiorite: 'granodiorite', guajiraenisis: 'guajiraensis', gunmental: 'gunmetal',
  hamspon: 'Hampson', hatchured: 'hachured', hemaglutinin: 'hemagglutinin', hemaglutinins: 'hemagglutinins', hemoerythrin: 'hemerythrin',
  heterokonotphyta: 'Heterokontophyta', holoparisitism: 'holoparasitism', homosapiens: 'Homo sapiens', hydroxybutrate: 'hydroxybutyrate', hydroxytolulene: 'hydroxytoluene',
  hydrozoas: 'hydrozoans', hypocholesterolesmia: 'hypocholesterolemia', hypothethised: 'hypothesized', incindiary: 'incendiary', indeterminant: 'indeterminate',
  instaneous: 'instantaneous', intensifed: 'intensified', intercallary: 'intercalary', interfermetric: 'interferometric', interogans: 'interrogans',
  intializes: 'initializes', introconvert: 'interconvert', intrtmix: 'intermix', irresistably: 'irresistibly', isohemaglutinins: 'isohemagglutinins',
  kamchaka: 'Kamchatka', ketogluteric: 'ketoglutaric', komatite: 'komatiite', langerhan: 'Langerhans', leewonhook: 'Leeuwenhoek',
  leptospora: 'Leptospira', leutenizing: 'luteinizing', liegib: 'Liebig', lipollysyl: 'lipoyllysyl', lithogeneous: 'lithogenous',
  lophosphere: 'lophophore', lycines: 'lysines', magnolids: 'magnoliids', malanic: 'malonic', malanoic: 'malonic',
  mateuyama: 'Matuyama', megazosrodon: 'Megazostrodon', metalocene: 'metallocene', meterologist: 'meteorologist', milikelvin: 'millikelvin',
  miliequivalent: 'milliequivalent', millenia: 'millennia', mineralcorticoids: 'mineralocorticoids', molybdinite: 'molybdenite', multipled: 'multiplied',
  murchinson: 'Murchison', mutagentic: 'mutagenic', mylenated: 'myelinated', myleocytes: 'myelocytes', natrocarbonotite: 'natrocarbonatite',
  nermerteans: 'nemerteans', noncomformities: 'nonconformities', nonpregant: 'nonpregnant', nonviscious: 'nonviscous', occulomotor: 'oculomotor',
  ocurrs: 'occurs', oligoneucleotides: 'oligonucleotides', organichlorides: 'organochlorides', ornameted: 'ornamented', ovoparity: 'oviparity',
  paedomorphis: 'paedomorphosis', paleoatitudes: 'paleolatitudes', paleontogy: 'paleontology', paloproterozoic: 'paleoproterozoic', parabasilia: 'parabasalia',
  parallelpiped: 'parallelepiped', parovirus: 'parvovirus', passess: 'passes', periotonitis: 'peritonitis', phenylisothiocyante: 'phenylisothiocyanate',
  phlegem: 'phlegm', phoenecids: 'Phoenicids', photoautotropic: 'photoautotrophic', photohetereotroph: 'photoheterotroph', picornovirus: 'picornavirus',
  piscavorous: 'piscivorous', pituary: 'pituitary', platyhelminthese: 'Platyhelminthes', pleisomorphy: 'plesiomorphy', podosols: 'podzols',
  polyploidys: 'ploidies', porphytric: 'porphyritic', prandrial: 'prandial', probiscidea: 'Proboscidea', pronouciation: 'pronunciation',
  propanolol: 'propranolol', proteonomics: 'proteomics', protruberance: 'protuberance', psuedocoelomate: 'pseudocoelomate', pyrolysine: 'pyrrolysine',
  quntillion: 'quintillion', randonmess: 'randomness', reconaissance: 'reconnaissance', recrystalized: 'recrystallized', reitiates: 'reinitiates',
  repitti: 'Repetti', retrices: 'rectrices', retrostransposons: 'retrotransposons', rhizhobia: 'rhizobia', rhizobateria: 'rhizobacteria',
  rhylotic: 'rhyolitic', saggitarius: 'Sagittarius', saharian: 'Saharan', saltinizing: 'salinizing', schistocity: 'schistosity',
  schizocoelus: 'schizocoelous', sclerids: 'sclereids', segregrating: 'segregating', serpentenization: 'serpentinization', siesmonastic: 'seismonastic',
  skymirons: 'skyrmions', sovestkaya: 'Sovetskaya', spectrophotomic: 'spectrophotometric', sphinomyelins: 'sphingomyelins', spirillium: 'spirillum',
  squareroot: 'square root', stellerators: 'stellarators', stochiometrically: 'stoichiometrically', stramenophiles: 'stramenopiles', strassman: 'Strassmann',
  stratoconoe: 'stratocone', strigonolactones: 'strigolactones', styolites: 'stylolites', substatiosn: 'substations', supercillii: 'supercilii',
  superliminal: 'superluminal', supernovaes: 'supernovae', swartzchild: 'Schwarzschild', sympleisomorphy: 'symplesiomorphy', sympliesopmorphy: 'symplesiomorphy',
  taklamakun: 'Taklamakan', temperomandibular: 'temporomandibular', tendonous: 'tendinous', terrabytes: 'terabytes', tesselated: 'tessellated',
  thankgiving: 'Thanksgiving', thymophthalein: 'thymolphthalein', tobernite: 'torbernite', tomatos: 'tomatoes', tounge: 'tongue',
  tretrahalogens: 'tetrahalogens', tricarbocylic: 'tricarboxylic', triethylaluminim: 'triethylaluminum', ubiquination: 'ubiquitination', ultrasctructure: 'ultrastructure',
  undisupted: 'undisputed', uniforitism: 'uniformitarianism', unsgemented: 'unsegmented', vacumn: 'vacuum', vernandsky: 'Vernadsky',
  vertice: 'vertex', viridaeplantae: 'Viridiplantae', welwischia: 'Welwitschia',
};
const as = (w, to) => (w === w.toUpperCase() ? to.toUpperCase() : /^[A-Z]/.test(w) ? to[0].toUpperCase() + to.slice(1) : to);
const ALL = [
  // "a HR diagram", "a SN2 reaction": F, H, L, M, N, R, S, X and vowels are said with a vowel first.
  // Not letters said as a word: "a LAN", "a SQUID", "a MOSFET", "a SNP".
  [/(?<=[\s("]|^)a (?=(?:LC|RC|RLC|LRC|HR|S[Nn][12₁₂]|XXY|AC|MHC|NPN|IR|HIV|SO2|SO₂|F2|F₂|RNA|H ?II|HTML|NH3|NH₃|HDTV|S1S3|S₁S₃)\b|H1 NMR|H¹ NMR|RR Lyrae|AB\+|SU\(|[XM]\d\.\d )/g, 'an '],
  [/\bphosphorus acid\b/g, 'phosphorous acid'], [/\b([Mm]illions?) years\b/g, (m, w) => (/s$/.test(w) ? w.slice(0, -1) + ' years' : m)],
  [/\bAmonton(['’])s\b/g, 'Amontons$1'], [/\bAMONTON(['’])S\b/g, 'AMONTONS$1'], [/\bType Ia supernova have\b/g, 'Type Ia supernovae have'],
  [/\bLangerhans['’]s (?=[Cc]ell)/g, 'Langerhans ']];
// question id: wrong words, right words, wrong words, right words …
const FIX = {
  16700: ["heliobacter", "Helicobacter"],
  20419: ["replicate similarity to", "replicate similarly to"],
  25053: ["experiments on the relation of diabetes mellitus over dementia", "experiments on the relation of diabetes mellitus to dementia"],
  40016: ["Hornfel;", "Hornfels;"],
  41844: ["all of the following statement that", "all of the following statements that"],
  50796: ["dzsquared orbitals", "d z-squared orbitals"],
  52286: ["1 yellow book. What", "1 yellow book, what"],
  56696: ["cells in on observation", "cells on observation"],
  58608: ["What was magnitude", "What was the magnitude"],
  59239: ["What is magnitude", "What is the magnitude"],
  72341: ["Hamiltonian cycles are there for", "Hamiltonian cycles for"],
  73599: ["what is probability", "what is the probability"],
  74200: ["three regions of by", "three regions by"],
  74452: ["Have long probosci specialized", "Have long proboscises specialized"],
  75534: ["hornfel", "hornfels"],
  87827: ["is treating with", "is treated with"],
  90104: ["George Cuvier", "Georges Cuvier"],
  96178: ["George Cuvier", "Georges Cuvier"],
  10346: ["A RC circuit", "An RC circuit"],
  38350: ["affects sheeps", "affects sheep"],
  42369: ["Homo sapien", "Homo sapiens"],
  101718: ["What the organelle contains digestive enzymes known as acid hydrolase", "What organelle contains digestive enzymes known as acid hydrolases"],
  102440: ["what is length", "what is the length"],
  102441: ["what is area", "what is the area"],
  103803: ["originally thought to by", "originally thought to be"],
  103870: ["Homo sapien appear", "Homo sapiens appear"],
  105015: ["What is chemical formula", "What is the chemical formula"],
  108759: ["What the sac", "What is the sac"],
  110605: ["with increased water depth in Ocean water in low latitude regions Ocean water in high latitude regions", "with increased water depth in 1) ocean water in low latitude regions; 2) ocean water in high latitude regions"],
  111783: ["all possible edge are", "all possible edges are"],
  113407: ["What is volume", "What is the volume"],
  115926: ["Adreocorticotropoids", "Adrenocorticotropoids"],
  119291: ["2-heanone", "2-hexanone"],
  119577: ["what is velocity", "what is the velocity"],
  119688: ["What is charge", "What is the charge"],
  120407: ["(root3)/2", "√3/2"],
  120480: ["a verticle line", "a vertical line"],
  120481: ["What is volume", "What is the volume"],
  121258: ["Tellis", "Trellis"],
  99885: ["(1/2)(root3)(i)", "(√3/2)i", "(1/2)(root2) + (3/2)(root2)(i)", "√2/2 + (3√2/2)i"],
  109731: ["root3", "√3"],
};
function mend(s, id) {
  s = s.replace(/(?<![\p{L}])[A-Za-z]{6,}(?![\p{L}])/gu, (w) => (Object.hasOwn(WORDS, w.toLowerCase()) ? as(w, WORDS[w.toLowerCase()]) : w));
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
