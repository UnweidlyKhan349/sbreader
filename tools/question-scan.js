#!/usr/bin/env node
/* Looks through every played question for slips a script can see (added
   December 23, 2026, after a read of the whole bank for the owner):

     node tools/question-scan.js [slug …]   list what it finds (every set
                                            when none is named); exit 1 if any

   1. a known misspelling (tools/misspellings.json, about 1,100 words that packets
      had wrong; add the ones a reader finds) in the question, choices or key;
   2. two choices that read the same;
   3. a question that ends "??", or starts with "Multiple Choice";
   4. an accept or reject entry that starts with "or";
   5. "phosphorous" for the element phosphorus (phosphorous acid is right),
      and punctuation doubled or left behind: "the sky?.", "is reached.; 2)",
      "brightness,, using" (both since December 28, 2026).

   6. a name misspelled as another word ("Bernard's star", "Michaelis-Menton",
      "Graham-Schmidt": NAMES below, since December 30, 2026);
   7. a wrong or missing little word that is a word of its own ("which of
      following", "is know as", "a electron", "of it's": SLIPS below, since
      December 30, 2026).

   npm test runs it on the whole bank. A distractor misspelled on purpose
   (its right spelling is another choice) goes in ON_PURPOSE. */
const path = require('path');
const ROOT = path.join(__dirname, '..');
const WORDS = require('./misspellings.json');

// Misspelled on purpose, or a word that only looks misspelled there.
const ON_PURPOSE = new Set([121165, 97155, 95652, 119740]);   // 119740: Michael Studinger, a person

// Punctuation no sentence has: "?." "?;" "?," ".;" ",," ",." ",?" ":?" "..".
// Not "...", "U.S.?", "20!?", "p.m.;" or a comma list's "5,.3".
const STRAY = /\?[.;,](?!\.)|(?<=[a-z]{4})\.[?;,]|,\.(?![.\d])|,,|[,:]\?|(?<=\p{L})\.\.(?=\s|$)/u;

// Names whose misspelling is a word of its own, so only the company tells.
const NAMES = [[/\blandow\b/i, 'Landau'], [/\blandau[- –]young\b/i, 'Landau-Yang'], [/\bstokes law\b/i, "Stokes' law"], [/\bcharles law\b/i, "Charles's law"], [/(?<!\bthe )\b(?:archimedes|huygens) principle\b/i, "Archimedes' or Huygens' principle"],
  [/\bbernard['’]s star/i, "Barnard's star"], [/michaelis[- –]menton\b/i, 'Michaelis-Menten'], [/\bgraham[- –]schmidt/i, 'Gram-Schmidt'],
  [/\bjean['’]s (?:mass|criterion|length|instability)/i, 'Jeans'], [/rayleigh[- –]jean['’]s/i, 'Rayleigh-Jeans'], [/\bvan der walls\b/i, 'van der Waals'],
  [/\bvan de gr(?:aaf|aff) /i, 'Van de Graaff'], [/\bjames clark maxwell/i, 'James Clerk Maxwell'], [/\b(?:earnest|ernst) rutherford/i, 'Ernest Rutherford'],
  [/\bthompson scattering/i, 'Thomson scattering'], [/creutzfeldt[- –]jacob\b/i, 'Creutzfeldt-Jakob'], [/\bsterling (?:cycle|engine)/i, 'Stirling'],
  [/\bferrell cell/i, 'Ferrel cell'], [/\bfisher (?:esterification|projection|indole|carbene)/i, 'Fischer'], [/\balfred wegner\b/i, 'Alfred Wegener'],
  [/\bdaniel cells?\b/i, 'Daniell cell'], [/\bborn[- –]meyer\b/i, 'Born-Mayer'], [/\bhailey['’]s comet/i, "Halley's Comet"], [/\brachael carson/i, 'Rachel Carson'],
  [/\bgreenhouse gasses/i, 'greenhouse gases'], [/\bhenry becquerel/i, 'Henri Becquerel'], [/\blehman discontinuity/i, 'Lehmann discontinuity'],
  [/\bj\.? ?j\.? thompson/i, 'J. J. Thomson'], [/\bjoule[- –]thompson/i, 'Joule-Thomson'], [/\bgibb['’]s\b/i, 'Gibbs'], [/\bplank['’]s\b/i, "Planck's"],
  [/\bfisher[- –]tropsch/i, 'Fischer-Tropsch'], [/\bhaber[- –]bosh\b/i, 'Haber-Bosch'], [/\bwoodward[- –]hoffman\b/i, 'Woodward-Hoffmann'],
  [/\bhoffman(?:['’]s)? (?:product|rearrangement|elimination|degradation|rule)/i, 'Hofmann'], [/\btyco brahe/i, 'Tycho Brahe'], [/\bnils bohr/i, 'Niels Bohr'],
  [/\bpascals triangle/i, "Pascal's triangle"], [/\bvalance (?:electron|shell|bond|band)/i, 'valence'], [/\byolk sack\b/i, 'yolk sac'],
  [/\bmoh['’]s\b/i, 'Mohs'], [/\breynold['’]s\b/i, 'Reynolds'], [/\bstoke['’]s\b/i, "Stokes'"], [/\bhuygen['’]s\b/i, "Huygens'"], [/\barchimede['’]s\b/i, "Archimedes'"],
  [/\bdescarte['’]s\b/i, "Descartes'"], [/\bwein['’]s (?:law|displacement|constant)/i, "Wien's"], [/\bgrave['’]s disease/i, "Graves' disease"], [/\bboyles law/i, "Boyle's law"], [/\bhesse['’]s law/i, "Hess's law"],
  [/\bamonton['’]s\b/i, "Amontons'"], [/\bgeorge cuvier/i, 'Georges Cuvier'], [/\bphosphorus acid\b/i, 'phosphorous acid']];

// Wrong or missing little words, each a word of its own (December 30, 2026).
const SLIPS = [[/\b(?:which|all) of following\b/i, 'of the following'], [/(?<!\b(?:to|for|in|at|on|under|along|during|of|by) )\bwhich the following\b/i, 'which of the following'],
  [/\bwhat is (?:term|name|value) /i, 'what is the …'], [/\bby name of number\b/i, 'by name or number'], [/\bis know as\b/i, 'is known as'],
  [/\baccording the\b/i, 'according to the'], [/\bdue the\b/i, 'due to the'], [/\bbased of\b/i, 'based on'], [/\b(the|of|and|with|is|for|by|are|has|what) \1\b/i, 'the same word twice'],
  [/\b(?:of|to|in|by|for|from|with) it['’]s\b/i, 'its'], [/\b(?:a|[a-z]+ing) lense\b/i, 'lens'], [/\bwho['’]s (?:law|name|work|experiment|research|book|equations?|theory|primary|discovery)\b/i, 'whose'],
  [/\ban (?:decrease|new|regular|positive|red|reducing|particle|photon|nucleus|dipole|variable)\b/i, '"an" before a consonant'],
  [/\ba (?:electron|electric|enzyme|element|equilateral|organic|aqueous|ionic|ideal|object|earthquake|axis|animal|acid|atom|ion)\b/, '"a" before a vowel'],
  [/(?<!\b(?:vitamin|type|hepatitis) )\ba (?:8\d*|11|18)(?:\.\d+)?(?: ?%|[ -]?[a-z]+)/i, '"an" before 8, 11, 18 (a "8 volt battery")'], [/\ban (?:[1-79]|1[02-79]|[2-79]\d)(?![\d,.])[ -]/, '"a" before the number'],
  // letters said one by one, the first with a vowel sound: "an HR diagram", "an SN2 reaction" (not "a LAN", "a SQUID": said as words)
  [/(?:^|[\s("])a (?:(?:LC|RC|RLC|LRC|HR|S[Nn][12₁₂]|AC|MHC|NPN|IR|HIV|SO2|SO₂|F2|F₂|RNA|H ?II|HTML|NH3|NH₃|HDTV|MRI|NMR|LED|SDS)\b|SU\()/, '"an" before the letters'],
  [/\bmillions years\b/i, 'million years'], [/\bwhat the [a-z ]+ called\?/i, 'what is the … called?'],
  [/\bwhat (?:is|was) (?:magnitude|length|area|volume|velocity|probability|charge|chemical formula) of\b/i, 'what is the …'],
  [/[^\s=?] \.(?=\s+[A-Z][a-z]|$)/, 'a space before the full stop'], [/\ban (?:electrons|asteroids|enzymes|organisms|observers|animals|atoms) (?!are\b|were\b|have\b)[a-z]/i, 'an apostrophe or "an … s"'],
  // (the site closes up "a - b", so "the line - x" was shown as "the line-x")
  [/\b(?:the line|equation|to|is|does|terms|the) - (?=[\da-z√])/i, 'a minus sign apart from its number'],
  [/\bby what factor [^?.;]*\b(?:multiplied|increased?|changed?|decreased?|reduced) by\?/i, '"by" said twice'], [/\b\d-times\b(?! (?:table|speed))/, '"3 times"'],
  [/\b(?:H20|N20|C02|NACl|HCL)\b/, 'a zero for the letter O, or a wrong capital, in a formula'], [/\bnear it (?:south|north)\b|\bit speed\b/i, 'its']];

function scan(questions) {
  const found = [];
  for (const q of questions) {
    const say = (what) => found.push({ id: q.id, set: q.tSlug, what });
    const choices = Object.values(q.choices || {});
    if (!ON_PURPOSE.has(q.id)) {
      for (const text of [q.question, q.answer.text, ...choices]) {
        for (const w of String(text || '').match(/(?<![A-Za-zÀ-ɏ])[A-Za-z]{4,}(?![A-Za-zÀ-ɏ])/g) || []) {
          const k = w.toLowerCase();
          if (Object.hasOwn(WORDS, k)) say(`"${w}" → ${WORDS[k]}`);
        }
      }
    }
    for (const text of [q.question, q.answer.text, ...choices]) {
      if (/\bphosphorous\b(?!\s+acid)/i.test(String(text || ''))) say('"phosphorous" → phosphorus');
      for (const [re, name] of NAMES) if (re.test(String(text || ''))) say(`misspelled name → ${name}`);
      if (!ON_PURPOSE.has(q.id)) for (const [re, word] of SLIPS) if (re.test(String(text || ''))) say(`wrong word → ${word}`);
      const m = String(text || '').match(STRAY);
      if (m) say(`stray punctuation: "${String(text).slice(Math.max(0, m.index - 20), m.index + 12)}"`);
    }
    if (new Set(choices.map((c) => String(c).trim())).size < choices.length) say('two choices are the same: ' + choices.join(' / '));
    if (/\?\?\s*$/.test(q.question)) say('ends "??"');
    if (/^Multiple (Choice|Choic|Chioce)\b/i.test(q.question)) say('starts with the question type');
    for (const s of [...(q.answer.accept || []), ...(q.answer.reject || [])]) if (/^or\s/i.test(String(s))) say(`list entry "${s}"`);
  }
  return found;
}

if (require.main === module) {
  const { loadCorpus } = require(path.join(ROOT, 'tests/helpers.js'));
  const only = new Set(process.argv.slice(2));
  const qs = loadCorpus().questions.filter((q) => !only.size || only.has(q.tSlug));
  const found = scan(qs);
  for (const f of found) console.log(`${f.id} [${f.set}] ${f.what}`);
  console.log(`${qs.length} questions, ${found.length} to look at`);
  process.exitCode = found.length ? 1 : 0;
}
module.exports = { scan };
