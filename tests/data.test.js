// Shape checks on the question bank (data/bank/) and data/meta.json.
const test = require('node:test');
const assert = require('node:assert');
const { loadCorpus, ROOT } = require('./helpers');

const { raw, rawMeta: meta } = loadCorpus();
const LETTERS = ['W', 'X', 'Y', 'Z'];
// data/bank/aliases.json: removed duplicate's id -> the kept copy's id.
const aliases = () => JSON.parse(require('fs').readFileSync(require('path').join(ROOT, 'data/bank/aliases.json'), 'utf8'));

// Collects up to 10 offending ids per problem so a failure says where to look.
function check(rows, problems) {
  const found = {};
  for (const q of rows) {
    for (const [name, isBad] of Object.entries(problems)) {
      if (isBad(q)) (found[name] = found[name] || []).length < 10 && found[name].push(q.i);
    }
  }
  return found;
}

// An answer can't be both accepted and refused. 34 questions had one until
// December 22, 2026: an alternate added later that the packet refuses.
test('no answer is on both the accept and the do-not-accept list', () => {
  const { checkAnswer } = globalThis.SBAnswer || (require('../js/answer-check.js'), globalThis.SBAnswer);
  const norm = (x) => String(x).toLowerCase().replace(/[\s"()]/g, '');
  const byId = new Map(loadCorpus().questions.map((q) => [String(q.id), q]));
  const both = [], taken = [];
  for (const r of raw) {
    if (!r.a.rj) continue;
    const refused = new Set(r.a.rj.map(norm));
    if ([...(r.a.ac || []), ...(r.a.ax || [])].some((x) => refused.has(norm(x)))) both.push(r.i);
    for (const x of r.a.rj) if (byId.has(String(r.i)) && checkAnswer(byId.get(String(r.i)), x).correct) taken.push(`${r.i}: ${x}`);
  }
  assert.deepStrictEqual(both, []);
  assert.deepStrictEqual(taken, []);
});

// Word's automatic list numbers are lost when a packet is read as text, and
// typed ones can end up stuck to the item before. The answer ("2 and 3") then
// points at nothing. (About 200 of Mira Loma's and Tycho's were fixed on
// December 22, 2026.)
test('list numbers are not stuck to the item before them', () => {
  const stuck = raw.filter((r) => /(?:^|[\s.:?!])1[.:]\s*[A-Z][^.:]*[a-z)]2[.:]\s+[A-Z]/.test(r.q)).map((r) => r.i);
  assert.deepStrictEqual(stuck, []);
});

test('every record has the fields and values the site expects', () => {
  const tournaments = new Map(meta.tournaments.map((t) => [t.slug, t]));
  const found = check(raw, {
    'missing a required field': (q) => ['i', 't', 'ts', 's', 'f', 'qt', 'q', 'a'].some((k) => q[k] == null || q[k] === ''),
    'empty answer': (q) => typeof q.a.t !== 'string' || !q.a.t.trim(),
    'unknown tournament slug': (q) => !tournaments.has(q.ts),
    'tournament name differs from meta.json': (q) => tournaments.has(q.ts) && tournaments.get(q.ts).name !== q.t,
    'unknown format': (q) => !meta.formats.includes(q.f),
    'unknown subject': (q) => !meta.subjects.includes(q.s),
    'unknown question type': (q) => !meta.qtypes.includes(q.qt),
    'round not listed in meta.rounds': (q) => q.r != null && !meta.rounds.includes(q.r),
    'MC without four choices': (q) => q.f === 'MC' && !(q.c && LETTERS.every((L) => typeof q.c[L] === 'string')),
    'MC without a W/X/Y/Z answer letter': (q) => q.f === 'MC' && !LETTERS.includes(q.a.l),
    'source URL is not https': (q) => q.u != null && !/^https:\/\//.test(q.u),
    'source URL already has a fragment': (q) => q.u != null && q.u.includes('#'),
    'packet location (pg) is not a positive whole number': (q) => q.pg != null && !(Number.isInteger(q.pg) && q.pg > 0),
    'packet location (pg) on a link that has no pages or lines': (q) => q.pg != null && !globalThis.SBData.packetAnchor(q.u, q.pg),
  });
  assert.deepStrictEqual(found, {});
});

// PDF extraction can leave control characters in text: form feeds from page
// breaks, Symbol-font glyphs decoded as U+000F, newlines from layout. The
// bank writes everything on one line (matrices as "first row 2, 3, 4, ...").
test('no text field holds a control character', () => {
  const CONTROL = /[\u0000-\u001f]/;
  const texts = (q) => [q.t, q.rl, q.q, ...Object.values(q.c || {}), q.a.t, ...(q.a.ac || []), ...(q.a.ax || []), ...(q.a.rj || [])];
  const found = check(raw, {
    'control character in text': (q) => texts(q).some((s) => typeof s === 'string' && CONTROL.test(s)),
  });
  assert.deepStrictEqual(found, {});
});

test('ids are unique, and meta.json\'s counts (total, and per set: questions, tossups, bonuses, packets) match the bank', () => {
  const seen = new Set();
  const dupes = raw.filter((q) => seen.has(q.i) || !seen.add(q.i)).map((q) => q.i);
  assert.deepStrictEqual(dupes.slice(0, 10), []);
  assert.strictEqual(meta.totalQuestions, raw.length);
  const { expectedMeta } = require('../tools/meta-counts.js');
  const expected = expectedMeta(meta);
  const stale = meta.tournaments.filter((t, i) => ['count', 'tossups', 'bonuses', 'packets']
    .some((k) => t[k] !== expected.tournaments[i][k])).map((t) => t.slug);
  assert.deepStrictEqual(stale, [], 'run node tools/meta-counts.js');
});

test('the home page shows the bank\'s question and tournament counts (node tools/meta-counts.js)', () => {
  const { expectedHome } = require('../tools/meta-counts.js');
  const home = require('fs').readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(home, new RegExp(`${raw.length.toLocaleString('en-US')} Science Bowl questions from ${meta.tournaments.length} tournaments`));
  assert.strictEqual(home, expectedHome(home, meta), 'run node tools/meta-counts.js');
});

test('bookmark aliases point at questions that exist', () => {
  const ids = new Set(raw.map((q) => q.i));
  const broken = Object.entries(aliases()).filter(([, to]) => !ids.has(to)).slice(0, 10);
  assert.deepStrictEqual(broken, []);
});

test('every visual question\'s images exist, and every image file is used', () => {
  const fs = require('fs');
  const path = require('path');
  const { ROOT } = require('./helpers');
  const imgDir = path.join(ROOT, 'data/img');
  const used = new Set();
  const problems = [];
  for (const q of raw) {
    if (q.im === undefined) continue;
    if (!Array.isArray(q.im) || !q.im.length) { problems.push(`${q.i}: im is not a non-empty list`); continue; }
    for (const im of q.im) {
      if (typeof im.f !== 'string' || !(im.w > 0) || !(im.h > 0)) problems.push(`${q.i}: bad image entry`);
      else if (!fs.existsSync(path.join(imgDir, im.f))) problems.push(`${q.i}: missing ${im.f}`);
      else used.add(im.f);
    }
  }
  // a removed question keeps its pictures: the set and packet pages show it
  // (until December 16, 2026 a missing one was passed over here, and four
  // packet pages showed a broken picture)
  const removedDir = path.join(ROOT, 'data/removed');
  for (const f of fs.existsSync(removedDir) ? fs.readdirSync(removedDir) : []) {
    for (const pk of JSON.parse(fs.readFileSync(path.join(removedDir, f), 'utf8'))) {
      for (const q of pk.q || []) {
        for (const im of q.im || []) {
          if (fs.existsSync(path.join(imgDir, im.f))) used.add(im.f);
          else problems.push(`${q.i} (removed): missing ${im.f}`);
        }
      }
    }
  }
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.relative(imgDir, path.join(d, e.name))]));
  const unused = fs.existsSync(imgDir) ? walk(imgDir).filter((f) => !used.has(f)) : [];
  assert.deepStrictEqual(problems.slice(0, 10), []);
  assert.deepStrictEqual(unused.slice(0, 10), []);
});

test('the Visual filter splits the bank into visual and text-only questions', () => {
  const { questions } = loadCorpus();
  globalThis.SBData.questions = questions;
  const visual = globalThis.SBData.filterQuestions({ visuals: ['visual'] });
  const text = globalThis.SBData.filterQuestions({ visuals: ['text'] });
  assert.ok(visual.length > 0);
  assert.ok(visual.every((q) => q.images.length > 0 && q.images.every((im) => im.src.startsWith('data/img/'))));
  assert.strictEqual(visual.length + text.length, questions.length);
  assert.strictEqual(globalThis.SBData.filterQuestions({ visuals: ['visual', 'text'] }).length, questions.length);
});

test('packet order matches a direct collator sort, for the whole bank and for a filtered subset', () => {
  const { questions } = loadCorpus();
  globalThis.SBData.questions = questions;
  const coll = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const nullsLast = (a, b) => (a == null ? (b == null ? 0 : 1) : (b == null ? -1 : a - b));
  const qtRank = (t) => ['tossup', 'bonus'].indexOf(t);
  const pos = new Map(questions.map((q, i) => [q, i]));
  const reference = (list) => list.slice().sort((a, b) =>
    coll.compare(a.tournament || '', b.tournament || '')
    || nullsLast(a.round, b.round)
    || coll.compare(a.roundLabel || '', b.roundLabel || '')
    || nullsLast(a.num, b.num)
    || qtRank(a.qtype) - qtRank(b.qtype)
    || pos.get(a) - pos.get(b)).map((q) => q.id);
  const ids = (list) => globalThis.SBData.sortByPacketOrder(list).map((q) => q.id);
  assert.deepStrictEqual(ids(questions), reference(questions));
  const subset = globalThis.SBData.filterQuestions({ subjects: ['chem'], qtypes: ['bonus'] }).reverse();
  assert.deepStrictEqual(ids(subset), reference(subset));
});

test('the newest-first order lists tournaments by meta.json date, each in packet order', () => {
  const { questions } = globalThis.SBData;
  globalThis.SBData.meta = loadCorpus().meta;
  const date = new Map(meta.tournaments.map((t) => [t.name, t.date]));
  assert.ok(meta.tournaments.every((t) => /^\d{4}-\d{2}-\d{2}$/.test(t.date || '')), 'every tournament has a YYYY-MM-DD date');
  assert.ok(meta.tournaments.every((t) => ['tournament', 'practice', 'other'].includes(t.kind)), 'every set is a tournament, a practice set or another competition');
  const recent = globalThis.SBData.sortByPacketOrder(questions, { recent: true });
  const packet = globalThis.SBData.sortByPacketOrder(questions);
  assert.strictEqual(recent.length, questions.length);
  for (let i = 1; i < recent.length; i++) {
    assert.ok(date.get(recent[i - 1].tournament) >= date.get(recent[i].tournament), `dates descend at ${i}`);
  }
  // Within one tournament the two orders agree.
  const t = recent[0].tournament;
  assert.deepStrictEqual(recent.filter((q) => q.tournament === t).map((q) => q.id),
    packet.filter((q) => q.tournament === t).map((q) => q.id));
  // The Database's first page, from the newest tournaments alone (before the
  // rest of the bank has arrived), is the same as from the whole bank.
  const order = globalThis.SBData.newestFirst(meta.tournaments).map((x) => x.name);
  assert.deepStrictEqual([...new Set(recent.map((q) => q.tournament))], order.filter((n) => recent.some((q) => q.tournament === n)));
  const first = new Set(order.slice(0, 2));
  const pool = questions.filter((q) => first.has(q.tournament));
  assert.deepStrictEqual(globalThis.SBData.sortByPacketOrder(pool, { recent: true, pool }).slice(0, 40).map((q) => q.id), recent.slice(0, 40).map((q) => q.id));
});

test('data/bank holds exactly one file per meta.json tournament, in the form tools/bank.js writes', () => {
  const fs = require('fs');
  const path = require('path');
  const { packRecords, formatShard } = require('../tools/bank.js');
  const dir = path.join(ROOT, 'data/bank');
  const files = fs.readdirSync(dir).filter((f) => f !== 'index.json' && f !== 'aliases.json').sort();
  assert.deepStrictEqual(files, meta.tournaments.map((t) => t.slug + '.json').sort());
  // Re-packing the flat records reproduces every file byte for byte, so the
  // files and the tool agree on the format (and packets aren't split up).
  const repacked = packRecords(raw);
  const differ = meta.tournaments.filter((t) =>
    formatShard(repacked.get(t.slug)) !== fs.readFileSync(path.join(dir, t.slug + '.json'), 'utf8'));
  assert.deepStrictEqual(differ.map((t) => t.slug), []);
});

test('data/bank/index.json maps every question id to its own tournament', () => {
  const fs = require('fs');
  const path = require('path');
  const index = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/bank/index.json'), 'utf8'));
  const SBData = globalThis.SBData;
  const wrong = raw.filter((q) => SBData.slugForId(index.ids, q.i) !== q.ts).map((q) => q.i);
  assert.deepStrictEqual(wrong.slice(0, 10), []);
  // Every alias target resolves too, since bookmarks are migrated first.
  const aliasWrong = Object.values(aliases()).filter((to) => !SBData.slugForId(index.ids, to));
  assert.deepStrictEqual(aliasWrong.slice(0, 10), []);
});

// data/source-subjects.json holds, for every question, the subject its
// packet prints (or its ScibowlDB/isobowl entry, or a copy's packet when its
// own isn't online): a subject key, "other" for
// Energy, General Science and the like (placed by the Energy rule), or null
// when no source could be checked. A question filed under a different subject
// than its source prints must be listed in data/subject-overrides.json as
// "printed→filed", so a mislabel can't slip in unnoticed (README: Placement).
test('every subject matches what its source prints, or is a listed override', () => {
  const fs = require('fs');
  const path = require('path');
  const read = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
  const printed = read('data/source-subjects.json');
  const overrides = read('data/subject-overrides.json');
  const subjects = new Set(meta.subjects);
  const byId = new Map(raw.map((q) => [String(q.i), q]));
  const found = check(raw, {
    'no entry in data/source-subjects.json (null if the source can\'t be checked)': (q) => !(String(q.i) in printed),
    'unknown printed subject': (q) => printed[q.i] != null && printed[q.i] !== 'other' && !subjects.has(printed[q.i]),
    'differs from its source and isn\'t a listed override': (q) => {
      const p = printed[q.i];
      return p != null && p !== 'other' && p !== q.s && overrides[q.i] !== `${p}→${q.s}`;
    },
  });
  // An override that no longer describes a difference is stale.
  const stale = Object.entries(overrides).filter(([id, v]) => {
    const q = byId.get(id);
    return !q || v !== `${printed[id]}→${q.s}`;
  }).map(([id]) => id);
  if (stale.length) found['stale override'] = stale.slice(0, 10);
  const extra = Object.keys(printed).filter((id) => !byId.has(id));
  if (extra.length) found['source subject for a question not in the bank'] = extra.slice(0, 10);
  assert.deepStrictEqual(found, {});
});

test('search matches every word in what a card shows, ignoring case, order, accents and exponent markup; exact words are whole words', () => {
  const { questions } = loadCorpus();
  const SBData = globalThis.SBData;
  SBData.questions = questions;
  // An independent check: every field a card shows, each word looked for in
  // each field on its own (with and without exponent markup).
  const plain = (t) => t.replace(/[\^_]\(([^()]*)\)/g, '$1').replace(/[\^_]/g, '');
  const fold = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[‘’ʼ′]/g, "'").replace(/[“”″]/g, '"')
    .replace(/[‐‑‒–—−]/g, '-').replace(/[     ]/g, ' ').toLowerCase().replace(/\s+/g, ' ');
  const fields = (q) => [q.question, ...Object.values(q.choices || {}), q.answer.text, ...(q.answer.accept || []), ...(q.answer.reject || []), q.tournament].filter(Boolean);
  const folded = new Map(questions.map((q) => [q, fields(q).map(fold).flatMap((f) => [f, plain(f)])]));
  // (a word with a hyphen or an apostrophe counts without it too)
  const joinedWords = (f) => f.split(/[^\p{L}\p{N}'-]+/u).filter((w) => /[\p{L}\p{N}][-'][\p{L}\p{N}]/u.test(w) && /\p{L}{3}/u.test(w)).map((w) => w.replace(/[-']/g, ''));
  const joined = new Map(questions.map((q) => [q, folded.get(q).flatMap(joinedWords)]));
  const forms = (w) => (/\p{L}{3}/u.test(w) ? [w, w.replace(/'/g, '')] : [w]);
  const esc = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const wordRe = (w) => new RegExp((/^[\p{L}\p{N}]/u.test(w) ? '(?<![\\p{L}\\p{N}])' : '') + esc(w) + (/[\p{L}\p{N}]$/u.test(w) ? '(?![\\p{L}\\p{N}])' : ''), 'u');
  // (A few searches of each kind: the small cases are in search.test.js.)
  for (const search of ['MIT 2025', 'x^2', 'aves 2025 photosynthesis', 'chloride  sodium', 'schrodinger', "hooke's law", 'p waves', 'ksp']) {
    const words = fold(search.trim()).split(/\s+/);
    const expected = questions.filter((q) => words.every((w) => forms(w).some((v) => [...folded.get(q), ...joined.get(q)].some((f) => f.includes(v))))).map((q) => q.id);
    assert.deepStrictEqual(SBData.filterQuestions({ search }).map((q) => q.id), expected, search);
    const res = words.map((w) => forms(w).map(wordRe));
    const exact = questions.filter((q) => res.every((re) => re.some((r) => [...folded.get(q), ...joined.get(q)].some((f) => r.test(f))))).map((q) => q.id);
    assert.deepStrictEqual(SBData.filterQuestions({ search, exactWords: true }).map((q) => q.id), exact, `${search} (exact words)`);
    assert.ok(exact.length <= expected.length);
  }
  // Words needn't be adjacent or in order.
  const apart = SBData.filterQuestions({ search: 'chloride sodium' }).length;
  assert.ok(apart >= SBData.filterQuestions({ search: 'sodium chloride' }).length && apart > 0);
  // Every question is found by its own text, typed plain, in each scope: the
  // first words of the question, of each choice, of the answer and of each
  // accept. (One question in ten, spread over the whole bank.)
  const typed = (t) => fold(t).trim().split(' ').slice(0, 3).join(' ');
  const misses = [];
  for (const q of questions.filter((_, i) => i % 10 === 0)) {
    const check = (text, type) => {
      const m = text && SBData.searchMatcher(typed(text), true, type);
      if (m && !m(q)) misses.push([q.id, type, typed(text)]);
      const e = text && SBData.searchMatcher(typed(text), true, type, true);
      if (e && !e(q)) misses.push([q.id, type + ' exact', typed(text)]);
    };
    check(q.question, 'question'); check(q.question, 'all');
    Object.values(q.choices || {}).forEach((c) => { check(c, 'question'); check(c, 'all'); });
    check(q.answer.text, 'answer'); check(q.answer.text, 'all');
    (q.answer.accept || []).forEach((x) => { check(x, 'answer'); check(x, 'all'); });
    (q.answer.reject || []).forEach((x) => check(x, 'all'));
  }
  assert.deepStrictEqual(misses.slice(0, 10), []);
});

test('a packet location becomes a #page= or #L fragment only on PDF and GitHub links', () => {
  const { packetAnchor } = globalThis.SBData;
  assert.strictEqual(packetAnchor('https://lebot.djiang.xyz/packets/AVES-2025/AVES%20DE1.pdf', 4), '#page=4');
  assert.strictEqual(packetAnchor('https://example.org/round1.PDF?dl=1', 2), '#page=2');
  assert.strictEqual(packetAnchor('https://github.com/a/b/blob/master/sets/x.txt', 120), '#L120');
  // A CSV shows as a table unless linked with ?plain=1, which shows its lines.
  assert.strictEqual(packetAnchor('https://github.com/a/b/blob/abc/Questions.csv?plain=1', 7), '#L7');
  assert.strictEqual(packetAnchor('https://github.com/a/b/blob/abc/Questions.csv', 7), '');
  assert.strictEqual(packetAnchor('https://github.com/a/b/blob/master/hs/archive/1.txt.mail', 7), '');
  assert.strictEqual(packetAnchor('https://docs.google.com/document/d/abc/edit', 3), '');
  assert.strictEqual(packetAnchor('https://isobowl.com/premier/tournaments/icsbt-3/packets/1/print', 3), '');
  assert.strictEqual(packetAnchor('https://example.org/a.pdf', undefined), '');
  const { questions } = loadCorpus();
  const placed = questions.find((q) => /\.pdf#page=\d+$/.test(q.sourceUrl || ''));
  assert.ok(placed, 'some question links to its page');
});

test('numbered statements go on their own lines, and parenthesised numbers are left alone', () => {
  const f = SBData.splitNumberedStatements;
  assert.strictEqual(f('identify all of the following statements that are true: 1) pi donor ligands decrease delta nought; 2) pi acceptor ligands do not affect delta nought; 3) the inner d orbitals are affected'),
    'identify all of the following statements that are true\n1) pi donor ligands decrease delta nought\n2) pi acceptor ligands do not affect delta nought\n3) the inner d orbitals are affected');
  assert.strictEqual(f('Which would increase it? 1) A 2) B, and 3) C.'), 'Which would increase it?\n1) A\n2) B\n3) C.');
  assert.strictEqual(f('Rank: 1) sin(π/6) + 1; 2) e^3/2'), 'Rank\n1) sin(π/6) + 1\n2) e^3/2');
  assert.strictEqual(f('The point (5,6) moves: 1) up; 2) down'), 'The point (5,6) moves\n1) up\n2) down');
  assert.strictEqual(f('Runtime O(n^2) here. 1) X 2) Y'), 'Runtime O(n^2) here.\n1) X\n2) Y');
  assert.strictEqual(f('Two parts: 1) Name it? 2) Order these: 1) a 2) b'), 'Two parts\n1) Name it?\n2) Order these\n1) a\n2) b');
  // A lone "1)" or numbers in parentheses aren't a list.
  assert.strictEqual(f('Only one 1) here'), 'Only one 1) here');
  assert.strictEqual(f('Points (1, 2) and (3, 4)'), 'Points (1, 2) and (3, 4)');
  assert.ok(SBData.questionTextHTML({ question: 'Name: 1) x^2; 2) y' }).includes('\n1) x<sup>2</sup>\n2) y'));
});

test('"1.", "(1)" and roman "I." / "I)" lists split too; stray ones and decimals do not', () => {
  const f = SBData.splitNumberedStatements;
  assert.strictEqual(f('Order these: 1. Siltstone 2. Breccia 3. Sandstone'), 'Order these\n1. Siltstone\n2. Breccia\n3. Sandstone');
  assert.strictEqual(f('Rank (1) alpha, (2) beta, (3) gamma'), 'Rank\n(1) alpha\n(2) beta\n(3) gamma');
  assert.strictEqual(f('Which are true? I. A; II. B; III. C'), 'Which are true?\nI. A\nII. B\nIII. C');
  assert.strictEqual(f('Name all: I) a II) b IV) skipped'), 'Name all\nI) a\nII) b IV) skipped');
  assert.strictEqual(f('It moves at 1.5 m/s. 2. Then'), 'It moves at 1.5 m/s. 2. Then');
  assert.strictEqual(f('World War I. It ended.'), 'World War I. It ended.');
  // "X)" is a choice letter, never roman ten.
  assert.strictEqual(f('W) a X) b Y) c'), 'W) a X) b Y) c');
});

test('meta.json stamps each bank file with its contents (node tools/meta-counts.js)', () => {
  const { fileStamp } = require('../tools/meta-counts.js');
  const meta = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '..', 'data', 'meta.json'), 'utf8'));
  assert.strictEqual(meta.bankIndex, fileStamp('data/bank/index.json'));
  assert.strictEqual(meta.bankAliases, fileStamp('data/bank/aliases.json'));
  for (const t of meta.tournaments) assert.strictEqual(t.v, fileStamp(`data/bank/${t.slug}.json`), t.slug);
});

test('the label names the toss-up or bonus, and the packet size only when asked', () => {
  const SBData = globalThis.SBData;
  const { questions } = loadCorpus();
  const q = questions.find((x) => x.tSlug === 'based-2025' && x.qtype === 'bonus' && x.num === 10 && /Round Robin 1$/.test(SBData.roundLabelFor(x) || ''));
  assert.strictEqual(SBData.sourceLabelFor(q), 'BASED 2025 Round Robin 1 Bonus 10');
  assert.strictEqual(SBData.sourceLabelFor(q, ' ', { ofPacket: true }), 'BASED 2025 Round Robin 1 Bonus 10 of 24');
  assert.strictEqual(SBData.sourceLabelFor(q, ' / '), 'BASED 2025 / Round Robin 1 / Bonus 10');
});

// Play's and Multiplayer's queues: a plain shuffle of every matching
// question (December 20, 2026), so subjects come up in proportion.
test('shuffle keeps every question once and leaves the list alone', () => {
  const { SBData } = globalThis;
  const items = [...Array(12).keys()].map((i) => ({ id: i }));
  const q = SBData.shuffle(items);
  assert.strictEqual(q.length, items.length);
  assert.strictEqual(new Set(q.map((x) => x.id)).size, items.length, 'no repeats');
  assert.deepStrictEqual(items.map((x) => x.id), [...Array(12).keys()], 'the list passed in is unchanged');
  assert.deepStrictEqual(SBData.shuffle([]), []);
});

test('a practice set holds no word-for-word copy of a tournament question or of another practice-set question', () => {
  const { questions, meta } = loadCorpus();
  const practice = new Set(meta.tournaments.filter((t) => t.kind === 'practice').map((t) => t.slug));
  assert.ok(practice.size >= 10);
  // Case, spacing and punctuation aside ("4M" and "4M.", "20^(th)" and "20th": since December 30, 2026);
  // never a math sign or a number; choices included.
  const key = (q) => (q.question + ' | ' + ['W', 'X', 'Y', 'Z'].map((L) => (q.choices || {})[L] || '').join(' | ')).toLowerCase()
    .replace(/[\u2212\u2013]/g, '-').replace(/\^\((st|nd|rd|th)\)/g, '$1').replace(/([a-z])-(?=[a-z])/g, '$1')
    .replace(/\.(?!\d)/g, '').replace(/[^a-z0-9+\-=<>^/*.%\u221a\u221b\u03c0|]+/g, '');
  const seen = new Map();
  for (const q of questions) { const k = key(q); if (k.length < 20) continue; if (!seen.has(k)) seen.set(k, []); seen.get(k).push(q); }
  const copies = [];
  for (const g of seen.values()) {
    if (g.length < 2) continue;
    const inPractice = g.filter((q) => practice.has(q.tSlug));
    if (inPractice.length && (inPractice.length < g.length || inPractice.length > 1)) copies.push(g.map((q) => q.id));
  }
  assert.deepStrictEqual(copies.slice(0, 10), []);
});

test('frequency lists count a plural with its singular and show a spelling that is not all capitals', () => {
  const q = (t) => ({ answer: { text: t } });
  const list = globalThis.SBData.frequencyList([q('RIBOSOMES'), q('Ribosome'), q('RIBOSOME'), q('WATER'), q('Water'), q('WATER'), q('glucose'), q('mRNA'), q('pH')], 10);
  assert.deepStrictEqual(list, [
    { answer: 'Ribosome', count: 3 },
    { answer: 'Water', count: 3 },
    { answer: 'Glucose', count: 1 },
    { answer: 'mRNA', count: 1 },
    { answer: 'pH', count: 1 },
  ]);
});

test('data/frequency.json holds each subject\'s current frequency list (node tools/meta-counts.js)', () => {
  const { expectedFrequency } = require('../tools/meta-counts.js');
  const file = require('fs').readFileSync(require('path').join(ROOT, 'data/frequency.json'), 'utf8');
  assert.strictEqual(file, expectedFrequency(JSON.parse(require('fs').readFileSync(require('path').join(ROOT, 'data/meta.json'), 'utf8'))), 'run node tools/meta-counts.js');
  const lists = JSON.parse(file);
  assert.deepStrictEqual(Object.keys(lists).sort(), meta.subjects.map((x) => x.key || x).sort());
  for (const list of Object.values(lists)) assert.strictEqual(list.length, 50);
});

test('each subject\'s frequency-list page holds its current list (node tools/meta-counts.js)', () => {
  const fs = require('fs');
  const { expectedPages } = require('../tools/build-frequency-pages.js');
  const pages = expectedPages();
  assert.strictEqual(Object.keys(pages).length, 6);
  for (const [f, html] of Object.entries(pages)) {
    assert.strictEqual(fs.readFileSync(require('path').join(ROOT, f), 'utf8'), html, f + ' is out of date');
    assert.strictEqual((html.match(/<tr><td>/g) || []).length, 50, f);
  }
});

test("a frequency list's counts are what its Database links find", () => {
  const { SBData } = globalThis;
  const { questions } = loadCorpus();
  for (const subject of ['bio', 'chem', 'phys', 'math', 'ess', 'energy']) {
    const qs = questions.filter((q) => q.subject === subject);
    SBData.frequencyList(qs, 50).forEach(({ answer, count }) => {
      const wanted = SBData.answerKey({ answer: { text: answer } });
      const found = qs.filter((q) => SBData.answerKeyMatches(SBData.answerKey(q), wanted)).length;
      assert.strictEqual(found, count, `${subject}: ${answer}`);
    });
  }
});

// data/removed/<slug>.json: questions the packets have that aren't played,
// shown only in the set list (tools/removed-restore.py, tools/keycheck.js).
test('removed questions: their own tournament, an id the bank does not use, a reason, and counted in meta.json', () => {
  const fs = require('fs');
  const path = require('path');
  const { fileStamp } = require('../tools/meta-counts.js');
  const dir = path.join(ROOT, 'data/removed');
  const tournaments = new Map(meta.tournaments.map((t) => [t.slug, t]));
  const bankIds = new Set(raw.map((q) => q.i));
  const seen = new Set();
  const found = {};
  const bad = (name, id) => (found[name] = found[name] || []).length < 10 && found[name].push(id);
  for (const f of fs.readdirSync(dir)) {
    const slug = f.replace(/\.json$/, '');
    const t = tournaments.get(slug);
    if (!t) { bad('file for a tournament not in meta.json', f); continue; }
    let n = 0;
    for (const p of JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))) {
      for (const q of p.q) {
        n++;
        if (bankIds.has(q.i)) bad('id also in the bank', q.i);
        if (seen.has(q.i)) bad('id twice', q.i);
        seen.add(q.i);
        if (typeof q.x !== 'string' || !q.x.trim()) bad('no reason (x)', q.i);
        if (!['tossup', 'bonus'].includes(q.qt)) bad('unknown question type', q.i);
        if (typeof q.q !== 'string' || !q.a || typeof q.a.t !== 'string') bad('no question or answer text', q.i);
      }
    }
    if (t.removed !== n) bad('meta.json removed count (node tools/meta-counts.js)', slug);
    if (t.rv !== fileStamp(`data/removed/${f}`)) bad('meta.json rv stamp (node tools/meta-counts.js)', slug);
  }
  for (const t of meta.tournaments) if (t.removed && !fs.existsSync(path.join(dir, t.slug + '.json'))) bad('meta.json counts removed questions with no file', t.slug);
  assert.deepStrictEqual(found, {});
});

// One tournament's file refused or damaged leaves the rest playable (added
// December 22, 2026; it used to stop Play and the Database altogether).
test('a tournament whose file fails is left out and named; only when all fail does the load fail', async () => {
  // a copy of the page's script with nothing loaded yet
  const loadScripts = () => {
    const file = require.resolve('../js/data.js');
    const keep = globalThis.SBData;
    delete require.cache[file];
    delete globalThis.SBData;
    require(file);
    const fresh = globalThis.SBData;
    globalThis.SBData = keep;
    return fresh;
  };
  const meta = { tournaments: [{ name: 'A', slug: 'a' }, { name: 'B', slug: 'b' }, { name: 'C', slug: 'c' }], subjects: [], qtypes: [] };
  const packet = (i) => [{ rl: 'R1', r: 1, u: '', q: [{ i, s: 'bio', f: 'SA', qt: 'tossup', n: 1, q: 'Q?', a: { t: 'x' } }] }];
  const run = async (answers) => {
    const SBData = loadScripts();
    const saved = global.fetch;
    global.fetch = async (url) => {
      if (/meta\.json/.test(url)) return { ok: true, json: async () => JSON.parse(JSON.stringify(meta)) };
      const how = answers[url.match(/bank\/(\w+)\.json/)[1]];
      if (how === 'offline') throw new TypeError('Failed to fetch');
      if (typeof how === 'number') return { ok: false, status: how };
      return { ok: true, json: async () => { if (how === 'damaged') throw new SyntaxError('cut short'); return how; } };
    };
    try { return await SBData.load(); } finally { global.fetch = saved; }
  };
  for (const bad of [404, 503, 'damaged']) {
    const d = await run({ a: packet(1), b: bad, c: packet(3) });
    assert.deepStrictEqual(d.questions.map((q) => q.id), [1, 3], String(bad));
    assert.strictEqual(d.missingText(), ". 1 tournament couldn't be loaded (refresh to try again)");
  }
  const off = await run({ a: packet(1), b: 'offline', c: 'offline' });
  assert.match(off.missingText(), /2 tournaments aren't saved on this device/);
  await assert.rejects(run({ a: 500, b: 500, c: 500 }), /HTTP 500/);
});

test('questions with no round number come with every round, and not with part of them', () => {
  const { SBData } = globalThis;
  const top = SBData.maxRoundFor(null);
  const n = (opts) => SBData.filterQuestions(opts).length;
  const unnumbered = SBData.questions.filter((q) => q.round == null).length;
  assert.ok(unnumbered > 0);
  assert.strictEqual(n({ roundRange: [1, top] }), SBData.questions.length);
  assert.strictEqual(n({ roundRange: null }), SBData.questions.length);
  assert.strictEqual(n({ roundRange: [1, 2] }), SBData.questions.filter((q) => q.round === 1 || q.round === 2).length);
  assert.strictEqual(n({ roundRange: [2, top] }) + n({ roundRange: [1, 1] }) + unnumbered, SBData.questions.length);
  // Every round of the picked tournaments, which can be fewer than the bank's.
  const bySlug = new Map();
  SBData.questions.forEach((q) => { const t = bySlug.get(q.tSlug) || { none: 0, all: 0 }; t.all++; if (q.round == null) t.none++; bySlug.set(q.tSlug, t); });
  const [slug, t] = [...bySlug].find(([k, x]) => x.none && x.none < x.all && SBData.maxRoundFor([k]) < top);
  const own = SBData.maxRoundFor([slug]);
  assert.strictEqual(n({ tournaments: [slug], roundRange: [1, own] }), t.all);
  assert.ok(n({ tournaments: [slug], roundRange: [1, own - 1] }) <= t.all - t.none);
});
