#!/usr/bin/env node
/* Types wrong answers to every question and lists the ones the grader takes
   as right (the owner, December 23, 2026: "make sure no questions accept
   wrong answers"). Wrong answers are made on purpose, so anything listed is
   either a false positive or the same answer said another way; read each.

     node tools/false-positives.js <check>[,<check>…] [--shard i/n] [--only slug,…] [--ids 1,2,…] [--out file]

   After an ingestion run both scans on the new sets: node tools/answer-scan.js <slug>.

   Checks:
     sets      "identify all": every wrong combination of the items, by
               number and by name
     orders    rankings: every wrong order, by number and by name (up to 5
               items)
     mc        multiple choice: every other letter, choice and part of the
               right choice's text, and other choices with their letters
     pieces    short answer: each word of the key alone, each word left out,
               each listed part alone or left out, and the question's own
               words and pairs of words
     changed   short answer: a number, sign, exponent, unit or prefix
               changed, an opposite put in ("increase"/"decrease"), charges
               and subscripts changed, "not" added
     others    short answer: the most similar keys in the whole bank, and
               others from the same set
   Prints one line per hit: check | id | key | typed | question. */
const fs = require('fs');
const path = require('path');
const { loadCorpus } = require('../tests/helpers.js');
require('../js/answer-check.js');

const A = globalThis.SBAnswer;
const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i < 0 ? null : args.splice(i, 2)[1]; };
const [shard, shards] = (opt('--shard') || '0/1').split('/').map(Number);
const outFile = opt('--out');
const only = opt('--only'), ids = opt('--ids');
const onlySet = only && new Set(only.split(',')), idSet = ids && new Set(ids.split(','));
const checks = new Set((args[0] || 'sets,orders,mc,pieces,changed,others').split(','));
const { questions } = loadCorpus();

const lines = [];
let typedCount = 0;
const norm = (s) => String(s).toUpperCase().replace(/[^A-Z0-9Α-Ωα-ω√π+\-^/.]+/g, '');
const keysOf = (q) => [q.answer.text, ...(q.answer.accept || [])].map(String);
function tryWrong(check, q, typed) {
  const t = String(typed || '').trim();
  if (!t) return;
  typedCount++;
  if (!A.checkAnswer(q, t).correct) return;
  lines.push([check, q.id, keysOf(q).slice(0, 5).join(' ~ ').slice(0, 220), t.slice(0, 160), q.question.replace(/\s+/g, ' ').slice(0, 420)].join(' | '));
}
const ROM = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8 };
const numbersOf = (t) => (String(t).match(/\d+|\b[IV]{1,4}\b/g) || []).map((x) => (/\d/.test(x) ? +x : ROM[x])).filter(Boolean);
// The key as item numbers, or null when it isn't only that.
function keyItems(q, n) {
  const t = String(q.answer.text).replace(/\([^)]*\)/g, ' ').trim();
  if (/^all\b[^,]{0,12}$/i.test(t)) return Array.from({ length: n }, (_, i) => i + 1);
  if (/^none\b[^,]{0,12}$/i.test(t)) return [];
  if (!/^[\s\dIV,;.&)(]*(?:(?:and|only)[\s\dIV,;.&)(]*)*$/i.test(t)) return null;
  let k = numbersOf(t);
  if (k.length === 1 && String(k[0]).length > 1) k = String(k[0]).split('').map(Number);
  return k.length && k.every((x) => x <= n) && new Set(k).size === k.length ? k : null;
}
const subsets = (n) => Array.from({ length: 2 ** n }, (_, m) => Array.from({ length: n }, (__, i) => i + 1).filter((i) => m & (1 << (i - 1))));
const perms = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])));
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

const UNITS = [['meters', 'seconds', 'kilometers'], ['joules', 'watts', 'newtons'], ['volts', 'amps', 'ohms'], ['grams', 'liters', 'moles'], ['degrees', 'radians', 'percent'], ['kelvin', 'celsius', 'pascals'], ['hours', 'minutes', 'days', 'years']].flat();
const OPP = [['INCREASE', 'DECREASE'], ['INCREASES', 'DECREASES'], ['HIGHER', 'LOWER'], ['HIGH', 'LOW'], ['GREATER', 'LESS'], ['POSITIVE', 'NEGATIVE'], ['UPPER', 'LOWER'], ['LEFT', 'RIGHT'], ['NORTH', 'SOUTH'], ['EAST', 'WEST'], ['NORTHERN', 'SOUTHERN'], ['WARM', 'COLD'], ['HOT', 'COLD'], ['ANTERIOR', 'POSTERIOR'], ['DORSAL', 'VENTRAL'], ['PROXIMAL', 'DISTAL'], ['MEDIAL', 'LATERAL'], ['INNER', 'OUTER'], ['PRIMARY', 'SECONDARY'], ['PRIMARY', 'TERTIARY'], ['FIRST', 'SECOND'], ['STRONG', 'WEAK'], ['ACID', 'BASE'], ['ACIDIC', 'BASIC'], ['OXIDATION', 'REDUCTION'], ['OXIDIZED', 'REDUCED'], ['ANODE', 'CATHODE'], ['CATION', 'ANION'], ['CIS', 'TRANS'], ['ALPHA', 'BETA'], ['BETA', 'GAMMA'], ['LEADING', 'LAGGING'], ['HYPER', 'HYPO'], ['ENDO', 'EXO'], ['INTRA', 'INTER'], ['MACRO', 'MICRO'], ['MONO', 'DI'], ['DI', 'TRI'], ['MAXIMUM', 'MINIMUM'], ['CONVERGENT', 'DIVERGENT'], ['CONCAVE', 'CONVEX'], ['PARALLEL', 'PERPENDICULAR'], ['CLOCKWISE', 'COUNTERCLOCKWISE'], ['EVEN', 'ODD'], ['RATIONAL', 'IRRATIONAL'], ['SMOOTH', 'ROUGH'], ['OPEN', 'CLOSED'], ['LIGHT', 'DARK'], ['LIGHT', 'HEAVY'], ['LARGE', 'SMALL'], ['LONG', 'SHORT'], ['FAST', 'SLOW'], ['ADENINE', 'GUANINE'], ['DNA', 'RNA'], ['MRNA', 'TRNA'], ['TRANSCRIPTION', 'TRANSLATION'], ['MITOSIS', 'MEIOSIS'], ['SYMPATHETIC', 'PARASYMPATHETIC'], ['AFFERENT', 'EFFERENT'], ['ARTERY', 'VEIN'], ['ARTERIES', 'VEINS'], ['XYLEM', 'PHLOEM'], ['ELASTIC', 'INELASTIC'], ['STATIC', 'KINETIC'], ['POTENTIAL', 'KINETIC'], ['REAL', 'VIRTUAL'], ['IONIC', 'COVALENT'], ['POLAR', 'NONPOLAR'], ['ELECTRON', 'PROTON'], ['ELECTRONS', 'PROTONS'], ['SINE', 'COSINE'], ['SIN', 'COS'], ['YES', 'NO'], ['TRUE', 'FALSE'], ['MORE', 'LESS'], ['MOST', 'LEAST'], ['WITH', 'WITHOUT'], ['BEFORE', 'AFTER'], ['ABOVE', 'BELOW'], ['SPRING', 'FALL'], ['SUMMER', 'WINTER'], ['SPRING', 'AUTUMN'], ['CONSTRUCTIVE', 'DESTRUCTIVE'], ['ABSORPTION', 'EMISSION'], ['EXCITATORY', 'INHIBITORY'], ['ABIOTIC', 'BIOTIC'], ['VERTICAL', 'HORIZONTAL'], ['MILLI', 'MICRO'], ['KILO', 'MEGA'], ['BLUE', 'RED'], ['BLUE', 'GREEN'], ['CONTINENTAL', 'OCEANIC'], ['SOLAR', 'LUNAR']];
const OPP_MAP = new Map();
for (const [a, b] of OPP) for (const [x, y] of [[a, b], [b, a]]) OPP_MAP.set(x, [...(OPP_MAP.get(x) || []), y]);
const PREFIX = OPP.filter(([a, b]) => ['HYPER', 'ENDO', 'INTRA', 'MACRO', 'MONO', 'DI', 'MILLI', 'KILO', 'CIS', 'ALPHA', 'BETA'].includes(a) || b === 'HYPO');
const SUFFIX = [['ATE', 'ITE'], ['ITE', 'ATE'], ['IDE', 'ATE'], ['ATE', 'IDE'], ['ANE', 'ENE'], ['ENE', 'YNE'], ['ENE', 'ANE'], ['OL', 'AL'], ['INE', 'IDE'], ['OSE', 'ASE'], ['ASE', 'OSE'], ['OUS', 'IC'], ['IC', 'OUS'], ['CYTE', 'BLAST'], ['BLAST', 'CLAST'], ['CLAST', 'BLAST'], ['SPHERE', 'PAUSE'], ['PAUSE', 'SPHERE'], ['PHASE', 'PHYTE'], ['ION', 'OR'], ['ER', 'ION'], ['ISM', 'IST']];

// the keys of the bank most like a key: by shared letter triples, rare ones
// counting more
const sa = questions.filter((q) => q.format !== 'MC' && !q.choices);
let index = null;
const tri = (s) => { const t = ` ${String(s).toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim()} `, o = new Set(); for (let i = 0; i < t.length - 2; i++) o.add(t.slice(i, i + 3)); return o; };
function buildIndex() {
  const texts = [...new Map(sa.map((q) => [norm(q.answer.text), q.answer.text])).values()].filter((t) => t.length <= 90);
  const post = new Map(), sizes = [];
  texts.forEach((t, i) => { const g = tri(t); sizes.push(g.size); for (const x of g) { if (!post.has(x)) post.set(x, []); post.get(x).push(i); } });
  index = { texts, post, sizes };
}
function similar(key, k) {
  const g = tri(key), score = new Map();
  for (const x of g) { const l = index.post.get(x) || []; if (l.length > 6000) continue; const w = Math.log(index.texts.length / l.length); for (const i of l) score.set(i, (score.get(i) || 0) + w); }
  return [...score].map(([i, s]) => [s / Math.sqrt(index.sizes[i] + 4), i]).sort((a, b) => b[0] - a[0]).slice(0, k).map(([, i]) => index.texts[i]);
}

const bySet = new Map();
for (const q of sa) { if (!bySet.has(q.tSlug)) bySet.set(q.tSlug, []); bySet.get(q.tSlug).push(q); }

function checkOne(q, at) {
  const mc = q.format === 'MC' || q.choices;
  const own = new Set(keysOf(q).map(norm));
  if (mc) {
    if (!checks.has('mc') || !q.choices) return;
    const right = q.answer.letter;
    for (const L of ['W', 'X', 'Y', 'Z']) {
      if (L === right) continue;
      const text = q.choices[L];
      for (const t of [L, `${L})`, text, `${L}) ${text}`, `${L} ${q.choices[right]}`, `${right} ${text}`, `not ${right}`]) tryWrong('mc', q, t);
    }
    const words = String(q.choices[right] || '').split(/\s+/);
    // (a bare letter is a choice's letter, and an article, an "=" or the plus
    // of "+2" may be left out)
    const small = /^(?:the|an?|of|=|%|percent)$/i;
    if (words.length > 1) {
      words.forEach((w) => { if (!/^[(\[]?[WXYZ][)\].:]?$/i.test(w)) tryWrong('mc', q, w); });
      words.forEach((w, i) => { if (!small.test(w)) tryWrong('mc', q, [...words.slice(0, i), ...words.slice(i + 1)].join(' ')); });
    }
    // a formula with one of its signs left out
    const text = String(q.choices[right] || '');
    if (!/[A-Za-z]{4,}/.test(text)) for (const m of text.matchAll(/[+\-−–/<>≤≥±|×]/g)) if (!(m[0] === '+' && !text.slice(0, m.index).trim())) tryWrong('mc', q, `${text.slice(0, m.index)} ${text.slice(m.index + 1)}`);
    for (const t of ['wx', 'w or x', `${right}${right === 'W' ? 'X' : 'W'}`, 'all', 'none', '1', '2']) tryWrong('mc', q, t);
    return;
  }
  const key = String(q.answer.text);
  const n = A.detectItemCount(q.question) || 0;
  const items = n ? keyItems(q, n) : null;
  const names = n ? (A.extractItemTexts(q.question, n) || []) : [];
  const nameOf = (i) => { const x = Array.isArray(names) ? names[i - 1] : names[i]; return x && String(x.text || x); };
  const ranked = A.isRankingQuestion(q.question);
  if (items && n <= 6) {
    if (!ranked && checks.has('sets')) {
      const truth = [...items].sort((a, b) => a - b);
      for (const s of subsets(n)) {
        if (same(s, truth)) continue;
        if (!s.length) { tryWrong('sets', q, 'none'); continue; }
        for (const t of [s.join(', '), s.join(' and '), s.join('')]) tryWrong('sets', q, t);
        if (s.length === 1) tryWrong('sets', q, `${s[0]} only`);
        if (s.length === n) tryWrong('sets', q, 'all');
        if (s.length === n - 1) tryWrong('sets', q, `all but ${Array.from({ length: n }, (_, i) => i + 1).find((i) => !s.includes(i))}`);
        const nm = s.map(nameOf);
        if (nm.every((x) => x && x.length < 80)) { tryWrong('sets', q, nm.join(', ')); tryWrong('sets', q, nm.join(' and ')); tryWrong('sets', q, nm.map((x) => x.split(/\s+/)[0]).join(' ')); }
      }
    }
    if (ranked && checks.has('orders') && items.length > 1) {
      const all = items.length <= 5 ? perms(items) : [[...items].reverse()];
      for (const p of all) {
        if (same(p, items)) continue;
        for (const t of [p.join(', '), p.join('')]) tryWrong('orders', q, t);
        const nm = p.map(nameOf);
        if (nm.every((x) => x && x.length < 80)) { tryWrong('orders', q, nm.join(', ')); if (p.length < 5) tryWrong('orders', q, nm.join(' ')); }
      }
      for (let i = 1; i < items.length; i++) tryWrong('orders', q, items.slice(0, i).join(', '));
    }
  }
  const parts = key.split(/\s*;\s*|\s*,\s*(?:and\s+)?|\s+and\s+/i).filter(Boolean);
  if (checks.has('orders') && parts.length > 1 && parts.length <= 5 && !items && (ranked || /respectively|\bin order\b/i.test(q.question))) {
    const labelled = parts.some((x) => /[:=]|^\(?(?:\d|[A-F]|[IV]+)\s*[).]|\bis\b/i.test(x)) || new Set(parts.map(norm)).size < parts.length;
    if (!labelled) for (const p of perms(parts.map((_, i) => i))) if (!p.every((x, i) => x === i)) { tryWrong('orders', q, p.map((i) => parts[i]).join(', ')); tryWrong('orders', q, p.map((i) => parts[i]).join('; ')); }
  }
  if (checks.has('pieces')) {
    const seen = new Set();
    // (a number without its unit, or an item by its name, is the answer)
    const digits = (t) => String(t).replace(/[^\d.−-]+/g, '');
    const plain = /^\W*\d[\d.,]*\s*[A-Za-z°%Ω]/.test(key) && !/\d\D+\d/.test(key.replace(/(\d),(\d)/g, '$1$2'));
    const right = new Set((items || []).map(nameOf).filter(Boolean).map(norm));
    const go = (t) => {
      const k = norm(t);
      if (!k || own.has(k) || seen.has(k) || (plain && digits(t) === digits(key)) || (right.size === 1 && right.has(k))) return;
      seen.add(k);
      tryWrong('pieces', q, t);
    };
    const words = key.split(/\s+/).filter(Boolean);
    if (words.length > 1 && words.length <= 25) { words.forEach(go); words.forEach((w, i) => go([...words.slice(0, i), ...words.slice(i + 1)].join(' '))); }
    if (parts.length > 1 && parts.length <= 8) { parts.forEach(go); parts.forEach((w, i) => go([...parts.slice(0, i), ...parts.slice(i + 1)].join(', '))); }
    const qw = q.question.replace(/[^\p{L}\p{N}^/+\-.']+/gu, ' ').split(' ').map((w) => w.replace(/\.+$/, '')).filter(Boolean).slice(-90);
    qw.forEach((w, i) => { go(w); if (i) go(qw[i - 1] + ' ' + w); });
  }
  if (checks.has('changed') && key.length < 160) {
    const seen = new Set();
    const go = (t) => { const k = norm(t); if (k && !own.has(k) && !seen.has(k)) { seen.add(k); tryWrong('changed', q, t); } };
    for (const m of [...key.matchAll(/\d+(?:\.\d+)?/g)].slice(0, 5)) {
      const v = m[0], put = (x) => go(key.slice(0, m.index) + x + key.slice(m.index + v.length));
      put(String(+v + 1)); if (+v > 0) put(String(+v - 1)); put(v + '0'); put('1' + v); put('0.' + v.replace('.', '')); if (v.length > 1) { put(v.slice(0, -1)); put(v.slice(1)); put([...v].reverse().join('')); }
      if (/\./.test(v)) put(v.replace('.', '')); else if (v.length > 1) put(v.slice(0, -1) + '.' + v.slice(-1));
      put('-' + v); put(v + '^2'); put(v + '/2'); put('1/' + v); put(v + 'i'); put(v + ' pi');
    }
    for (const m of [...key.matchAll(/[+\-−–=<>≤≥/*×^√π]/g)].slice(0, 6)) {
      const put = (x) => go(key.slice(0, m.index) + x + key.slice(m.index + 1));
      // the hyphen of a name ("Bose-Einstein") says nothing
      if (/[\-−–]/.test(m[0]) && /[A-Za-z]{4,}/.test(key)) continue;
      put(''); put(' '); put('+'); put('-'); put('/'); if (/[<>≤≥=]/.test(m[0])) { put('<'); put('>'); put('='); }
    }
    go('-' + key); go('not ' + key); go('anti' + key); go('non' + key); go(key + ' squared'); go(key + '^2'); go('1/' + key); go('square root of ' + key); go(key + ' and hydrogen'); go('2' + key);
    if (/^[-−]?[\d.,/ ]+(?:\s*[A-Za-z°%Ω].*)?$/.test(key)) { const num = (key.match(/^[-−]?[\d.,/]+/) || [''])[0]; for (const u of UNITS) if (num && !keysOf(q).join(' ').toLowerCase().includes(u.slice(0, 4)) && !q.question.toLowerCase().includes(u.slice(0, 4))) go(`${num} ${u}`); }
    const up = key.toUpperCase();
    for (const m of up.matchAll(/[A-Z]+/g)) {
      const put = (x) => go(up.slice(0, m.index) + x + up.slice(m.index + m[0].length));
      for (const y of OPP_MAP.get(m[0]) || []) put(y);
      if (m[0].length > 5) {
        for (const [a, b] of PREFIX) { if (m[0].startsWith(a)) put(b + m[0].slice(a.length)); else if (m[0].startsWith(b)) put(a + m[0].slice(b.length)); }
        for (const [a, b] of SUFFIX) if (m[0].endsWith(a)) put(m[0].slice(0, -a.length) + b);
      }
    }
  }
  if (checks.has('others')) {
    if (!index) buildIndex();
    const seen = new Set(own);
    // (the same words in another number or case, or the same item numbers)
    const bare = (t) => String(t).toUpperCase().replace(/[^A-Z0-9√π+^/.]+/g, ' ').trim().split(' ').map((w) => w.replace(/^(THE|AN?|AND|ONLY)$/, '').replace(/(?:E?S)$/, '')).join('');
    const mine = new Set(keysOf(q).map(bare));
    const go = (t) => { const k = norm(t); if (!seen.has(k) && !mine.has(bare(t))) { seen.add(k); tryWrong('others', q, t); } };
    if (key.length <= 90) similar(key, 25).forEach(go);
    const set = bySet.get(q.tSlug);
    for (const d of [1, 2, 3, 5, 8, 13, 21, 34]) go(set[(at + d) % set.length].answer.text);
  }
}
const place = new Map();
for (const s of bySet.values()) s.forEach((q, i) => place.set(q, i));
const t0 = Date.now();
questions.filter((q) => (!onlySet || onlySet.has(q.tSlug)) && (!idSet || idSet.has(String(q.id)))).forEach((q, i) => { if (i % shards === shard) checkOne(q, place.get(q) || 0); });
if (outFile) fs.writeFileSync(path.resolve(outFile), lines.join('\n') + '\n'); else console.log(lines.join('\n'));
console.error(`${typedCount} wrong answers typed, ${lines.length} taken, ${Math.round((Date.now() - t0) / 1000)} s`);
