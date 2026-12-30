#!/usr/bin/env node
/* Looks through every played question for slips a script can see (added
   December 23, 2026, after a read of the whole bank for the owner):

     node tools/question-scan.js [slug …]   list what it finds (every set
                                            when none is named); exit 1 if any

   1. a known misspelling (tools/misspellings.json, about 800 words that packets
      had wrong; add the ones a reader finds) in the question, choices or key;
   2. two choices that read the same;
   3. a question that ends "??", or starts with "Multiple Choice";
   4. an accept or reject entry that starts with "or";
   5. "phosphorous" for the element phosphorus (phosphorous acid is right),
      and punctuation doubled or left behind: "the sky?.", "is reached.; 2)",
      "brightness,, using" (both since December 28, 2026).

   6. a name misspelled as another word ("Bernard's star", "Michaelis-Menton",
      "Graham-Schmidt": NAMES below, since December 30, 2026).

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
const NAMES = [[/\bbernard['’]s star/i, "Barnard's star"], [/michaelis[- –]menton\b/i, 'Michaelis-Menten'], [/\bgraham[- –]schmidt/i, 'Gram-Schmidt'],
  [/\bjean['’]s (?:mass|criterion|length|instability)/i, 'Jeans'], [/rayleigh[- –]jean['’]s/i, 'Rayleigh-Jeans'], [/\bvan der walls\b/i, 'van der Waals'],
  [/\bvan de gr(?:aaf|aff) /i, 'Van de Graaff'], [/\bjames clark maxwell/i, 'James Clerk Maxwell'], [/\b(?:earnest|ernst) rutherford/i, 'Ernest Rutherford'],
  [/\bthompson scattering/i, 'Thomson scattering'], [/creutzfeldt[- –]jacob\b/i, 'Creutzfeldt-Jakob'], [/\bsterling (?:cycle|engine)/i, 'Stirling'],
  [/\bferrell cell/i, 'Ferrel cell'], [/\bfisher (?:esterification|projection|indole|carbene)/i, 'Fischer'], [/\balfred wegner\b/i, 'Alfred Wegener'],
  [/\bdaniel cells?\b/i, 'Daniell cell'], [/\bborn[- –]meyer\b/i, 'Born-Mayer'], [/\bhailey['’]s comet/i, "Halley's Comet"], [/\brachael carson/i, 'Rachel Carson'],
  [/\bgreenhouse gasses/i, 'greenhouse gases'], [/\bhenry becquerel/i, 'Henri Becquerel'], [/\blehman discontinuity/i, 'Lehmann discontinuity']];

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
