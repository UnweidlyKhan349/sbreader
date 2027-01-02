#!/usr/bin/env node
/* Types right answers to every question, the ways a player would, and lists
   the ones the grader doesn't take (the owner, December 23, 2026: scan for
   false negatives too). The other half of tools/false-positives.js. A hit is
   either a right answer refused (fix the grader, or the question's accepts)
   or one docs/GRADING.md says is Close or wrong on purpose; read each.

     node tools/false-negatives.js [<check>[,<check>…]] [--shard i/n]
                                   [--only slug,…] [--ids 1,2,…] [--out file]

   Checks:
     plain     the key and each accept as stored, in lower case, with "the",
               a full stop or a lead-in, and as a keyboard types it (no
               accents, π as pi, √ as sqrt, − as -)
     mc        the letter in its usual forms, the choice, both together
     items     "identify all" and rankings: the numbers in every usual
               punctuation, in roman numerals and words, "all", "all but",
               and the items by name
     lists     list keys: other separators, and other orders when the
               question doesn't ask for one
     numbers   the number alone, thousands commas, a leading zero, units
               written out or abbreviated, the number in words, a fraction as
               a decimal
     words     hyphens, apostrophes and brackets left out, singular and
               plural, British and American spelling, each side of an OR
     merged    each answer of an accept that holds several ("HIGHER, LARGER"
               stored as one accept lets neither through)
     others    what other questions with the very same key accept for it
   Prints one line per hit:
     check | verdict | id | key | typed | question. */
const fs = require('fs');
const { loadCorpus } = require('../tests/helpers.js');
require('../js/answer-check.js');

const A = globalThis.SBAnswer;
const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i < 0 ? null : args.splice(i, 2)[1]; };
const [shard, shards] = (opt('--shard') || '0/1').split('/').map(Number);
const outFile = opt('--out');
const only = opt('--only'), ids = opt('--ids');
const checks = new Set((args[0] || 'plain,mc,items,lists,numbers,words,merged,others').split(','));
const { questions } = loadCorpus();
const onlySet = only && new Set(only.split(',')), idSet = ids && new Set(ids.split(','));

const lines = [];
let typedCount = 0;
const NOTE = /^(?:in )?(?:any|that|this|either|the) order\b|\border\b.*\b(?:matter|required)|^(?:accept|do not|prompt|respectively|anything|any |all real|between|or equivalent|equivalent|must|also)\b|\bbetween\b|\bequivalents?\b/i;
const acceptsOf = (q) => (q.answer.accept || []).map(String).filter((a) => a.trim() && !NOTE.test(a));
const isMC = (q) => q.format === 'MC' || !!q.choices;

function tester(q) {
  const seen = new Set();
  return (check, typed) => {
    const t = String(typed == null ? '' : typed).replace(/\s+/g, ' ').trim();
    if (!t || seen.has(t)) return;
    seen.add(t);
    typedCount++;
    const r = A.checkAnswer(q, t);
    if (r.correct) return;
    lines.push([check, r.close ? 'close' : 'wrong', q.id, [q.answer.text, ...(q.answer.accept || [])].join(' ~ ').slice(0, 200), t.slice(0, 160), q.question.replace(/\s+/g, ' ').slice(-300)].join(' | '));
  };
}
const SUP = { '⁰': 0, '¹': 1, '²': 2, '³': 3, '⁴': 4, '⁵': 5, '⁶': 6, '⁷': 7, '⁸': 8, '⁹': 9 };
const keyboard = (t) => String(t)
  .replace(/[⁰¹²³⁴-⁹]+/g, (m) => '^' + [...m].map((c) => SUP[c]).join(''))
  .replace(/√\(/g, 'sqrt(').replace(/√([\w.]+)/g, 'sqrt($1)').replace(/π/g, 'pi').replace(/[−–—]/g, '-').replace(/×/g, 'x').replace(/·/g, '*')
  .replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/≠/g, '!=').replace(/±/g, '+/-').replace(/°/g, ' degrees ').replace(/∞/g, 'infinity').replace(/→/g, '->')
  .replace(/½/g, '1/2').replace(/[‘’]/g, "'").replace(/[“”]/g, '"')
  .replace(/α/g, 'alpha').replace(/β/g, 'beta').replace(/γ/g, 'gamma').replace(/δ/g, 'delta').replace(/Δ/g, 'delta ').replace(/λ/g, 'lambda').replace(/μ/g, 'mu').replace(/σ/g, 'sigma').replace(/θ/g, 'theta').replace(/ω/g, 'omega').replace(/Ω/g, 'ohm').replace(/ρ/g, 'rho').replace(/ε/g, 'epsilon').replace(/φ/g, 'phi').replace(/ħ/g, 'hbar').replace(/Σ/g, 'sigma')
  .normalize('NFD').replace(/[̀-ͯ]/g, '');
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
const VALUE = Object.fromEntries(ROMAN.map((r, i) => [r, i]));
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
// The key as item numbers, or null when it isn't only that.
function keyItems(key, n) {
  const t = String(key).replace(/\([^)]*\)/g, ' ').trim();
  if (/^all\b[^,]{0,12}$/i.test(t) && !/but|except/i.test(t)) return Array.from({ length: n }, (_, i) => i + 1);
  if (!/^[\s\dIV,;.&)(]*(?:(?:and|only)[\s\dIV,;.&)(]*)*$/i.test(t)) return null;
  let k = (t.match(/\d+|\b[IV]{1,4}\b/g) || []).map((x) => (/\d/.test(x) ? +x : VALUE[x])).filter(Boolean);
  if (k.length === 1 && String(k[0]).length > 1) k = String(k[0]).split('').map(Number);
  return k.length && k.every((x) => x <= n) && new Set(k).size === k.length ? k : null;
}
const UNITS = { METERS: 'm', KILOMETERS: 'km', CENTIMETERS: 'cm', MILLIMETERS: 'mm', NANOMETERS: 'nm', SECONDS: 's', GRAMS: 'g', KILOGRAMS: 'kg', JOULES: 'J', KILOJOULES: 'kJ', NEWTONS: 'N', WATTS: 'W', VOLTS: 'V', AMPS: 'A', AMPERES: 'A', OHMS: 'ohm', PASCALS: 'Pa', KELVIN: 'K', LITERS: 'L', MILLILITERS: 'mL', HERTZ: 'Hz', MOLES: 'mol', PERCENT: '%', 'METERS PER SECOND': 'm/s', 'METERS PER SECOND SQUARED': 'm/s^2', 'ELECTRON VOLTS': 'eV', 'SQUARE METERS': 'm^2', HOURS: 'hr', MINUTES: 'min', TESLA: 'T', FARADS: 'F', COULOMBS: 'C', ATMOSPHERES: 'atm' };
const BRIT = [[/COLOR/gi, 'colour'], [/TUMOR/gi, 'tumour'], [/SULF/gi, 'sulph'], [/ALUMINUM/gi, 'aluminium'], [/FIBER/gi, 'fibre'], [/CENTER/gi, 'centre'], [/HEMO/gi, 'haemo'], [/ESTR/gi, 'oestr'], [/EDEMA/gi, 'oedema'], [/ESOPH/gi, 'oesoph'], [/ANEMIA/gi, 'anaemia'], [/LEUKEMIA/gi, 'leukaemia'], [/PALEO/gi, 'palaeo'], [/IZATION/gi, 'isation'], [/METER\b/gi, 'metre'], [/METERS\b/gi, 'metres'], [/LITER\b/gi, 'litre'], [/LITERS\b/gi, 'litres'], [/GRAY\b/gi, 'grey'], [/CESIUM/gi, 'caesium'], [/ARCHEA/gi, 'archaea'], [/VAPOR\b/gi, 'vapour'], [/MOLD\b/gi, 'mould'], [/CATALYZE/gi, 'catalyse'], [/HYDROLYZE/gi, 'hydrolyse'], [/POLARIZ/gi, 'polaris'], [/BEHAVIOR/gi, 'behaviour'], [/ORTHOPEDIC/gi, 'orthopaedic'], [/FECES/gi, 'faeces'], [/FETUS/gi, 'foetus'], [/PEDIATRIC/gi, 'paediatric']];
const PLURAL = (w) => (/(?:s|x|z|ch|sh)$/i.test(w) ? w + 'es' : /[^aeiou]y$/i.test(w) ? w.slice(0, -1) + 'ies' : w + 's');

// what other questions with the same key accept
const norm = (s) => String(s).toUpperCase().replace(/[^\p{L}\p{N}+\-−^/.=<>√()]+/gu, ' ').trim();
const byKey = new Map();
if (checks.has('others')) for (const q of questions) {
  if (isMC(q)) continue;
  const k = norm(q.answer.text);
  if (/\d/.test(k) || k.length < 3 || /^(?:ALL|NONE|YES|NO|TRUE|FALSE|INCREASES?|DECREASES?|[IV]+|ZERO|ONE|TWO|THREE|FOUR|FIVE|SIX|SEVEN|EIGHT|NINE|TEN)\b/.test(k)) continue;
  if (!byKey.has(k)) byKey.set(k, new Map());
  for (const a of acceptsOf(q)) if (a.length > 1) byKey.get(k).set(norm(a), a);
}

function checkOne(q) {
  const key = String(q.answer.text || '');
  if (!key) return;
  const go = tester(q);
  if (isMC(q)) {
    if (!checks.has('mc')) return;
    const L = q.answer.letter, own = q.choices && q.choices[L];
    for (const t of [L, L.toLowerCase(), `${L})`, `(${L})`, `${L}.`, `${L}:`, `choice ${L}`, `it's ${L}`]) go('mc', t);
    if (own) for (const t of [own, own.toLowerCase(), keyboard(own), `${L}) ${own}`, `${L} ${own}`, `${L.toLowerCase()} ${keyboard(own).toLowerCase()}`, own + '.']) go('mc', t);
    return;
  }
  const all = [key, ...acceptsOf(q)];
  // (an accept that names one part of a several-part key is only that part)
  if (checks.has('plain')) for (const a of all) {
    if (a !== key && /;/.test(key) && !/[;,]|\band\b/i.test(a)) continue;
    for (const t of [a, a.toLowerCase(), a + '.', a + '?', keyboard(a), keyboard(a).toLowerCase()]) go('plain', t);
    if (a === key) for (const t of ['the ' + a.toLowerCase(), "it's " + a, 'is it ' + a.toLowerCase(), 'i think it is ' + a.toLowerCase()]) go('plain', t);
  }
  const n = A.detectItemCount(q.question) || 0;
  const items = n ? keyItems(key, n) : null;
  const ranked = A.isRankingQuestion(q.question);
  if (checks.has('items') && items) {
    const forms = (l) => [l.join(', '), l.join(','), l.join(' '), l.join(' and '), l.join('; '), l.join(' & '), l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] : `only ${l[0]}`, l.length > 1 ? l.slice(0, -1).join(', ') + ', and ' + l[l.length - 1] : `just ${l[0]}`];
    for (const t of [...forms(items), items.join(''), ...forms(items.map((i) => ROMAN[i])), ...forms(items.map((i) => ROMAN[i].toLowerCase())), items.map((i) => ONES[i]).join(', '), items.map((i) => ONES[i]).join(' and '), items.map((i) => `#${i}`).join(' '), items.map((i) => `${i})`).join(' ')]) go('items', t);
    if (!ranked) {
      go('items', [...items].reverse().join(', '));
      if (items.length < 5) go('items', `${items.join(', ')} only`);
      if (items.length === n && n > 1) for (const t of ['all', 'all of them', 'all of the above', `all ${n}`, 'everything']) go('items', t);
      if (items.length === n - 1 && n > 2) { const m = Array.from({ length: n }, (_, i) => i + 1).find((i) => !items.includes(i)); for (const t of [`all but ${m}`, `all except ${m}`, `everything but ${m}`]) go('items', t); }
    } else if (!/decreas|descend|\b(?:highest|most|greatest|largest|longest|fastest|farthest|furthest|strongest)\b.*\bto\b/i.test(q.question)) go('items', items.join(' < '));
    const nm = (A.extractItemTexts(q.question, n) || []).map((x) => x && String(x.text || x).replace(/[;,.]\s*(?:and|or)?\s*$/i, '').trim());
    const own = items.map((i) => nm[i - 1]);
    if (own.length && own.every((x) => x && x.length < 60)) {
      for (const t of [own.join(', '), own.join(' and '), own.join('; '), own.join(', ').toLowerCase(), keyboard(own.join(', ')), items.map((i, j) => `${i}) ${own[j]}`).join(', ')]) go('items', t);
      if (!ranked) go('items', [...own].reverse().join(', '));
    }
  }
  if (items) return;
  const math = /[=^√∫∑π]|\d\s*[x×*/]\s*|[<>≤≥]|\b(?:sin|cos|tan|ln|log|sqrt)\b/i.test(key);
  const bare = key.replace(/\s*\([^)]*\)\s*$/, '');
  const parts = bare.split(/\s*;\s*|\s*,\s*(?:and\s+)?|\s+and\s+/i).filter(Boolean);
  if (checks.has('lists') && parts.length > 1 && parts.length <= 6 && !math && !/\bor\b|any \d|\d,\d{3}/i.test(key) && !/[()]/.test(bare)) {
    for (const t of [parts.join(', '), parts.join(' and '), parts.join('; '), parts.join(' & '), parts.join(' '), parts.every((x) => /^[A-Za-z ]{3,}$/.test(x)) ? parts.join('/') : '', parts.join(', ').toLowerCase(), parts.slice(0, -1).join(', ') + ', and ' + parts[parts.length - 1], parts.join(' then ')]) go('lists', t);
    const ordered = A.listIsOrdered ? A.listIsOrdered(q) : /respectively|order|\brank\b|first|then|blank|_/i.test(q.question) || ranked;
    const notes = (q.answer.accept || []).some((a) => /that order/i.test(a));
    if (!ordered && !notes && !/\d\)|:|\?.*\?|\bwhat\b.*\band\b.*\b(?:what|which|how|where)\b|respectively|\border\b/i.test(q.question) && parts.length < 5 && parts.every((x) => /^[A-Za-z' -]+$/.test(x))) go('lists', [...parts].reverse().join(', '));
  }
  if (checks.has('numbers')) {
    const m = parts.length === 1 && !math && key.match(/^([-−+]?)(\d[\d,]*(?:\.\d+)?|\.\d+)\s*(%|°\s*[CFK]?|[A-Za-zΩμ].*)?$/);
    if (m && !/\d.*\d\D*\d/.test(m[3] || '')) {
      const sign = m[1] ? '-' : '', v = m[2].replace(/,/g, ''), u = (m[3] || '').trim(), U = u.toUpperCase().replace(/\s*\(.*$/, '');
      if (m[1] !== '+') {
        const withU = (x) => (u ? `${sign}${x} ${u}` : sign + x);
        // (a letter alone may be the question's variable, "4R")
        if (!u || u === '%' || /^°/.test(u) || UNITS[U] || Object.values(UNITS).includes(u)) go('numbers', sign + v);
        go('numbers', withU(v)); go('numbers', withU(v).toLowerCase().replace(/ /g, ''));
        if (/^\d{4,}$/.test(v)) go('numbers', withU(v.replace(/\B(?=(\d{3})+$)/g, ',')));
        if (/^0\./.test(v)) go('numbers', withU(v.slice(1))); if (/^\./.test(v)) go('numbers', withU('0' + v));
        if (/^\d+$/.test(v)) { if (!/significant|nearest|decimal|sig fig/i.test(q.question)) go('numbers', withU(v + '.0')); if (+v <= 20) go('numbers', (sign ? 'negative ' : '') + ONES[+v] + (u ? ' ' + u : '')); }
        if (sign) { go('numbers', 'negative ' + v + (u ? ' ' + u : '')); go('numbers', 'minus ' + v); }
        if (UNITS[U]) { go('numbers', `${sign}${v} ${UNITS[U]}`); go('numbers', `${sign}${v}${UNITS[U]}`); go('numbers', `${sign}${v} ${U.toLowerCase().replace(/S$/, '')}`); }
        for (const [name, s] of Object.entries(UNITS)) if (u === s) go('numbers', `${sign}${v} ${name.toLowerCase()}`);
      }
    }
    const f = key.match(/^([-−]?)(\d+)\/(\d+)$/);
    if (f) { const d = f[2] / f[3]; go('numbers', `${f[1] ? '-' : ''}${f[2]} / ${f[3]}`); go('numbers', `${f[1] ? 'negative ' : ''}${f[2]} over ${f[3]}`); if (Number.isInteger(d * 1000)) go('numbers', `${f[1] ? '-' : ''}${d}`); }
    const w = key.match(/^(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty)\b(.*)$/i);
    if (w && !/half|third|quarter|hundred|thousand|million|billion|and|or\b/i.test(w[2])) go('numbers', ONES.indexOf(w[1].toLowerCase()) + w[2]);
    const sc = key.match(/^(\d+(?:\.\d+)?)\s*[×x]\s*10\^\(?([-−]?\d+)\)?\s*(.*)$/);
    if (sc) { const e = sc[2].replace('−', '-'); for (const t of [`${sc[1]} x 10^${e} ${sc[3]}`, `${sc[1]}*10^${e} ${sc[3]}`, `${sc[1]}e${e} ${sc[3]}`, `${sc[1]} times 10 to the ${e} ${sc[3]}`, `${sc[1]}x10^${e}`]) go('numbers', t); }
  }
  if (checks.has('words') && !math && !/;|\d\)/.test(key)) for (const a of all) {
    if (/\d\s*[-+]\s*\d/.test(a) || a.length > 80 || !/[A-Za-z]{3}/.test(a)) continue;
    if (/[A-Za-z]-[A-Za-z]/.test(a) && !/[-−–]\s*(?:$|[;,)])/.test(a)) { go('words', a.replace(/([A-Za-z])-([A-Za-z])/g, '$1 $2')); if (/^(?:[A-Za-z]{2,5}|alpha|gamma)-[A-Za-z]+$/.test(a)) go('words', a.replace('-', '')); }
    if (/[A-Za-z]['’]/.test(a) && !/\d['’]/.test(a)) { go('words', a.replace(/['’]/g, '')); go('words', a.replace(/['’]s?\b/gi, '')); }
    if (/^[A-Za-z' -]+\([A-Za-z' -]{3,}\)$/.test(a) && !/\((?:[ivx]+)\)/i.test(a)) { go('words', a.replace(/\s*\([^)]*\)\s*/g, ' ')); go('words', a.replace(/[()]/g, '')); }
    if (/^[^,;()]+\s+OR\s+[^,;()]+$/i.test(a)) a.split(/\s+OR\s+/i).forEach((x) => go('words', x));
    if (/^[A-Za-z' -]+$/.test(a) && a.split(/\s+/).length <= 4 && !/\b(?:and|or|of|is|are)\b/i.test(a)) {
      const lw = a.toLowerCase();
      if (/[^s'ui]s$/.test(lw) && !/\b(?:gas|lens|series|species)$/.test(lw) && lw.length > 5) go('words', /[^aeiou]ies$/.test(lw) ? lw.slice(0, -3) + 'y' : /(?:x|ch|sh|ss)es$/.test(lw) ? lw.slice(0, -2) : lw.slice(0, -1));
      else if (!/s$|[A-Z].*[a-z].*[A-Z]/.test(a) && lw.length > 4 && /(?:cell|bond|wave|star|lens|enzyme|protein|galaxy|bone|muscle|mineral|rock|cloud|front|acid|base|ion|forest|current|glacier|volcano|fault|gland|neuron|tube|vessel|virus|crystal|orbital|plate|layer|tide|ridge|delta|dune)$/.test(lw)) go('words', PLURAL(lw));
    }
    for (const [re, b] of BRIT) if (re.test(a)) { re.lastIndex = 0; go('words', a.toLowerCase().replace(re, b)); }
  }
  if (checks.has('merged') && !n && parts.length === 1 && !math && !/respectively|^\W*(?:all|none|neither)\b|\d\)/i.test(key + q.question)) for (const a of all.slice(1)) {
    if (!/[;,]\s/.test(a) || /[<>=()\[\]]|\d,\s*\d/.test(a) || /^[\s\dIV.,;and]*$/i.test(a)) continue;
    const ps = a.split(/\s*;\s*|,\s+/).map((x) => x.replace(/^(?:and|or)\s+|,$/gi, '').trim()).filter(Boolean);
    if (ps.length > 1) ps.forEach((x) => go('merged', x));
  }
  if (checks.has('others') && byKey.has(norm(key))) for (const a of byKey.get(norm(key)).values()) go('others', a);
}
let count = 0;
questions.forEach((q, i) => {
  if (i % shards !== shard || (onlySet && !onlySet.has(q.tSlug)) || (idSet && !idSet.has(String(q.id)))) return;
  count++;
  checkOne(q);
});
const text = lines.join('\n') + (lines.length ? '\n' : '');
if (outFile) fs.writeFileSync(outFile, text); else process.stdout.write(text);
process.stderr.write(`${count} questions, ${typedCount} right answers typed, ${lines.length} not taken\n`);
