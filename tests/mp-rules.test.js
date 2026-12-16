const test = require('node:test');
const assert = require('node:assert');
const { loadCorpus } = require('./helpers');

require('../js/mp-rules.js');
const { cleanHostMessage, canOverrideOwn, latestOwnAnswerIdx } = globalThis.SBMpRules;
const { meta } = loadCorpus();

test('messages that are not objects with a known type are dropped', () => {
  for (const msg of [null, 'buzz', 42, {}, { type: 7 }, { type: 'hack' }, { type: 'chatSend', text: '   ' }]) {
    assert.strictEqual(cleanHostMessage(msg, meta), null, JSON.stringify(msg));
  }
});

test('string fields are coerced and cut to length', () => {
  assert.deepStrictEqual(cleanHostMessage({ type: 'submitAnswer', text: 1 }, meta), { type: 'submitAnswer', text: '' });
  assert.deepStrictEqual(cleanHostMessage({ type: 'join', name: { x: 1 } }, meta), { type: 'join', name: 'Player' });
  assert.strictEqual(cleanHostMessage({ type: 'join', name: 'x'.repeat(100) }, meta).name.length, 24);
  assert.strictEqual(cleanHostMessage({ type: 'typing', text: 'x'.repeat(5000) }, meta).text.length, 200);
  // A typing update's number is kept only when it's a positive whole number.
  assert.deepStrictEqual(cleanHostMessage({ type: 'typing', text: 'ab', seq: 7 }, meta), { type: 'typing', text: 'ab', seq: 7 });
  for (const seq of [0, -1, 1.5, '3', null]) assert.deepStrictEqual(cleanHostMessage({ type: 'typing', text: 'ab', seq }, meta), { type: 'typing', text: 'ab' });
  assert.strictEqual(cleanHostMessage({ type: 'chatSend', text: 'x'.repeat(5000) }, meta).text.length, 300);
});

test('a rename needs a non-blank name, cut to length', () => {
  assert.deepStrictEqual(cleanHostMessage({ type: 'rename', name: '  Sam  ' }, meta), { type: 'rename', name: 'Sam' });
  assert.strictEqual(cleanHostMessage({ type: 'rename', name: 'x'.repeat(100) }, meta).name.length, 24);
  for (const name of ['', '   ', null, 5]) {
    assert.strictEqual(cleanHostMessage({ type: 'rename', name }, meta), null, JSON.stringify(name));
  }
});

test('extra fields on simple messages are dropped', () => {
  assert.deepStrictEqual(cleanHostMessage({ type: 'buzz', playerId: 'HOST' }, meta), { type: 'buzz' });
  // Clear stats clears only the sender's own: a named player is dropped.
  assert.deepStrictEqual(cleanHostMessage({ type: 'clearStats', playerId: 'someone-else' }, meta), { type: 'clearStats' });
});

test('settings are limited to known values and clamped', () => {
  const m = cleanHostMessage({
    type: 'updateSettings',
    subjects: ['math', 'bogus', 3, 'math'],
    qtypes: 'tossup',
    formats: ['SA'],
    levels: ['hs'],
    visuals: ['visual', 'image', 'visual'],
    tournaments: [meta.tournaments[0].slug, '__proto__'],
    roundRange: [50, -3],
    includeUnlabeled: 'no',
    rate: 1e9,
  }, meta);
  assert.deepStrictEqual(m.subjects, ['math']);
  assert.deepStrictEqual(m.qtypes, []);
  assert.deepStrictEqual(m.formats, ['SA']);
  assert.deepStrictEqual(m.visuals, ['visual']);
  assert.deepStrictEqual(m.tournaments, [meta.tournaments[0].slug]);
  assert.deepStrictEqual(m.roundRange, [1, Math.max(...meta.rounds)]);
  assert.strictEqual(m.includeUnlabeled, true);
  // Reading speed is QB Reader's 0-100, 50 by default.
  assert.strictEqual(m.rate, 100);
  assert.strictEqual(cleanHostMessage({ type: 'updateSettings', rate: -5 }, meta).rate, 0);
  assert.strictEqual(cleanHostMessage({ type: 'updateSettings', rate: 'fast' }, meta).rate, 50);
  assert.strictEqual(cleanHostMessage({ type: 'updateSettings', rate: 0 }, meta).rate, 0);
});

test('Toggle Correct is on your latest answer only: the newest logged question you answered', () => {
  // The room's log is newest first.
  const log = [
    { idx: 5, attempts: [] },
    { idx: 4, attempts: [{ pid: 'b', correct: true }] },
    { idx: 3, attempts: [{ pid: 'a', correct: false }, { pid: 'b', correct: true }] },
    { idx: 2, attempts: [{ pid: 'a', correct: false }] },
  ];
  assert.strictEqual(latestOwnAnswerIdx(log, 'a'), 3);
  assert.strictEqual(latestOwnAnswerIdx(log, 'b'), 4);
  assert.strictEqual(latestOwnAnswerIdx(log, 'c'), null);
  assert.strictEqual(latestOwnAnswerIdx(null, 'a'), null);
  assert.strictEqual(latestOwnAnswerIdx(log, null), null);
});

test('a player can override only their own grade, even after someone else was right', () => {
  const wrongThenRight = [{ playerId: 'A', correct: false }, { playerId: 'B', correct: true }];
  assert.strictEqual(canOverrideOwn(wrongThenRight, 'A', false), true);
  assert.strictEqual(canOverrideOwn(wrongThenRight, 'B', false), true);
  assert.strictEqual(canOverrideOwn(wrongThenRight, 'C', false), false);
  assert.strictEqual(canOverrideOwn([{ playerId: 'A', correct: false }], 'A', false), true);
  // No lock (November 22, 2026): after someone is overridden to correct,
  // everyone who buzzed can still override their own answer.
  const overridden = [{ playerId: 'A', correct: true }, { playerId: 'B', correct: false }];
  assert.strictEqual(canOverrideOwn(overridden, 'A', 'A'), true);
  assert.strictEqual(canOverrideOwn(overridden, 'B', 'A'), true);
  assert.strictEqual(canOverrideOwn(overridden, 'C', 'A'), false, 'never someone who didn\'t buzz');
});

test('General starts with every subject but energy, and each subject but energy has a lobby', () => {
  const { publicLobbies, findPublicLobby } = globalThis.SBMpRules;
  const lobbies = publicLobbies(meta);
  const keys = meta.subjects.map((s) => s.key);
  assert.deepStrictEqual(lobbies.map((l) => l.key), ['all', ...keys.filter((k) => k !== 'energy')]);
  assert.deepStrictEqual(lobbies[0].subjects, keys.filter((k) => k !== 'energy'));
  for (const l of lobbies.slice(1)) assert.deepStrictEqual(l.subjects, [l.key]);
  assert.strictEqual(new Set(lobbies.map((l) => l.peerId)).size, lobbies.length);
  assert.strictEqual(findPublicLobby(meta, ' BIO ').key, 'bio');
  assert.strictEqual(findPublicLobby(meta, 'general').key, 'all');
  assert.strictEqual(findPublicLobby(meta, 'all').key, 'all');
  assert.strictEqual(globalThis.SBMpRules.lobbySlug(lobbies[0]), 'general');
  assert.strictEqual(findPublicLobby(meta, 'energy'), null);
  assert.strictEqual(findPublicLobby(meta, null), null);
});

test('a join keeps a well-formed player ID and drops anything else', () => {
  assert.deepStrictEqual(cleanHostMessage({ type: 'join', name: 'Sam', pid: 'abcDEF12-34_x' }, meta), { type: 'join', name: 'Sam', pid: 'abcDEF12-34_x' });
  for (const pid of ['short', 'x'.repeat(41), 'has space 123', '<script>12', 42, null]) {
    assert.deepStrictEqual(cleanHostMessage({ type: 'join', name: 'Sam', pid }, meta), { type: 'join', name: 'Sam' }, JSON.stringify(pid));
  }
});

test('the longest-standing player still connected runs the game', () => {
  const { coordinatorOrder, pickCoordinator } = globalThis.SBMpRules;
  const order = coordinatorOrder(['a', 'b', 'c', 'b'], new Set(['z', 'c', 'y']));
  assert.deepStrictEqual(order, ['a', 'b', 'c', 'y', 'z']);
  assert.strictEqual(pickCoordinator(order, () => true), 'a');
  assert.strictEqual(pickCoordinator(order, (id) => id !== 'a'), 'b');
  assert.strictEqual(pickCoordinator(order, (id) => id === 'y'), 'y');
  assert.strictEqual(pickCoordinator(order, () => false), null);
});

test('a takeover is followed only from a member, by a small step, and from the right player', () => {
  const { acceptsCoordinator } = globalThis.SBMpRules;
  const gone = (id) => id !== 'b';
  const view = { term: 3, coordinatorId: 'b', order: ['a', 'b', 'c'], isUp: () => true };
  assert.strictEqual(acceptsCoordinator(view, 'b', 3), true);
  // Our coordinator is still here: only the next in line ('a') may take over.
  assert.strictEqual(acceptsCoordinator(view, 'a', 4), true);
  assert.strictEqual(acceptsCoordinator(view, 'c', 4), false);
  // It has gone: any member may.
  assert.strictEqual(acceptsCoordinator({ ...view, isUp: gone }, 'c', 4), true);
  // Not a member, or a term far ahead: no, whatever the coordinator's state.
  assert.strictEqual(acceptsCoordinator({ ...view, isUp: gone }, 'mallory', 4), false);
  assert.strictEqual(acceptsCoordinator({ ...view, isUp: gone }, 'c', 999), false);
  assert.strictEqual(acceptsCoordinator(view, 'a', 2), false);
  // Same term, two coordinators: the earlier one in the order wins.
  assert.strictEqual(acceptsCoordinator(view, 'a', 3), true);
  assert.strictEqual(acceptsCoordinator(view, 'c', 3), false);
  for (const t of [undefined, '4', NaN, Infinity, -1]) assert.strictEqual(acceptsCoordinator(view, 'c', t), false);
  // Just joined, no coordinator yet: the first member to speak is followed.
  assert.strictEqual(acceptsCoordinator({ term: 0, coordinatorId: null, order: [] }, 'x', 7), true);
  // Ours left and we named 'a' as next: its first message has a newer term.
  assert.strictEqual(acceptsCoordinator({ ...view, coordinatorId: 'a' }, 'a', 4), true);
  assert.strictEqual(acceptsCoordinator({ ...view, coordinatorId: 'a' }, 'a', 99), false);
});

test('a player who left stays on the list, offline, until the daily restart at 08:00 UTC', () => {
  const { stillOffline, lastRestart } = globalThis.SBMpRules;
  const at = (h, m = 0, day = 12) => Date.UTC(2026, 10, day, h, m);
  assert.strictEqual(lastRestart(at(9)), at(8));
  assert.strictEqual(lastRestart(at(8)), at(8));
  assert.strictEqual(lastRestart(at(7, 59)), at(8, 0, 11));
  // Left after the last restart: still there, however long ago.
  assert.strictEqual(stillOffline({ leftAt: at(8, 1) }, at(8, 1)), true);
  assert.strictEqual(stillOffline({ leftAt: at(8, 1, 11) }, at(7, 59)), true);
  // Left before it: gone, even a minute ago.
  assert.strictEqual(stillOffline({ leftAt: at(7, 59) }, at(8, 0)), false);
  assert.strictEqual(stillOffline({ leftAt: at(9, 0, 11) }, at(9)), false);
  for (const e of [null, {}, { leftAt: 'x' }]) assert.strictEqual(stillOffline(e, at(9)), false);
});


test('room names are cleaned to letters, digits and dashes, and give a stable door', () => {
  const { cleanRoomName, roomPeerId } = globalThis.SBMpRules;
  assert.strictEqual(cleanRoomName('  Physics Club! '), 'physics-club');
  assert.strictEqual(cleanRoomName('a--b__c'), 'a-bc');
  assert.strictEqual(cleanRoomName('x'.repeat(50)).length, 32);
  assert.strictEqual(cleanRoomName('!!!'), '');
  // "pub-" belongs to the built-in rooms' records ("pub-all" is General's).
  assert.strictEqual(cleanRoomName('pub-all'), 'all');
  assert.strictEqual(cleanRoomName('PUB pub-math'), 'math');
  assert.strictEqual(cleanRoomName('pub'), '');
  assert.strictEqual(cleanRoomName('public-room'), 'public-room');
  assert.strictEqual(cleanRoomName('pubquiz'), 'pubquiz');
  assert.strictEqual(roomPeerId('Physics Club'), 'sbowl-room-physics-club');
  assert.strictEqual(roomPeerId(''), '');
});

test('room settings carry the switches, cleaned, and are always random questions', () => {
  const s = cleanHostMessage({ type: 'updateSettings', mode: 'set', setName: meta.tournaments[0].slug, packetNumbers: '1-3, 5<script>', rebuzz: true, timer: false, isPublic: false }, meta);
  assert.deepStrictEqual([s.mode, s.setName, s.packetNumbers], ['random', '', '']);
  assert.deepStrictEqual([s.rebuzz, s.timer, s.isPublic], [true, true, false], 'the timer is always on');
  const d = cleanHostMessage({ type: 'updateSettings', mode: 'weird', setName: 'no-such-set' }, meta);
  assert.deepStrictEqual([d.mode, d.setName, d.rebuzz, d.timer, d.isPublic], ['random', '', false, true, true]);
});

test('vote kicks: QB Reader threshold, message shape and 30-minute ban', () => {
  const { votekickThreshold, isKicked, cleanHostMessage, KICK_BAN_MS } = globalThis.SBMpRules;
  assert.deepStrictEqual([1, 2, 3, 4, 5, 8, 12].map(votekickThreshold), [2, 2, 2, 3, 3, 6, 9]);
  assert.deepStrictEqual(cleanHostMessage({ type: 'votekick', targetId: 'abc' }), { type: 'votekick', targetId: 'abc' });
  assert.strictEqual(cleanHostMessage({ type: 'votekick' }), null);
  const now = Date.now();
  const kicked = [{ pid: 'p1', at: now - 1000 }, { pid: 'p2', at: now - KICK_BAN_MS - 1 }];
  assert.strictEqual(isKicked(kicked, 'p1', now), true);
  assert.strictEqual(isKicked(kicked, 'p2', now), false);
  assert.strictEqual(isKicked(kicked, null, now), false);
});

test('a room\'s year range stays within the bank\'s years; the whole span means every year', () => {
  const ys = meta.tournaments.map((t) => parseInt(String(t.date).slice(0, 4), 10));
  const [first, last] = [Math.min(...ys), Math.max(...ys)];
  const year = (yearRange) => cleanHostMessage({ type: 'updateSettings', yearRange }, meta).yearRange;
  assert.deepStrictEqual(year([2015, 2020]), [2015, 2020]);
  assert.deepStrictEqual(year([2020, 2015]), [2015, 2020], 'swapped ends are put in order');
  assert.deepStrictEqual(year([1000, 2020]), [first, 2020], 'clamped to the first year');
  assert.strictEqual(year([first, last]), null);
  assert.strictEqual(year('2015-2020'), null);
  assert.deepStrictEqual(cleanHostMessage({ type: 'announceYears', yearRange: [1, 2] }, meta), { type: 'announceYears' });
});

test('the best-connected player is the one with the shortest average round trip', () => {
  const { pickBestConnected, worthHandingOff } = globalThis.SBMpRules;
  // a is far from both; b and c are close to each other.
  const table = { a: { b: 300, c: 320 }, b: { a: 310, c: 20 }, c: { b: 25 } };
  const rtt = (x, y) => (table[x] && typeof table[x][y] === 'number' ? table[x][y] : null);
  const r = pickBestConnected(['a', 'b', 'c'], rtt);
  assert.strictEqual(r.best, 'b');
  assert.strictEqual(r.ms.a, 310);
  assert.strictEqual(r.ms.b, 165);
  assert.strictEqual(r.ms.c, 172.5, 'c\'s missing figure for a is a\'s for c');
  assert.ok(worthHandingOff(r.ms.a, r.ms.b));
  // A player with no figure for someone can't be judged.
  assert.strictEqual(pickBestConnected(['a', 'b', 'd'], rtt).ms.d, null);
  // Small or proportionally small gains don't move the game.
  assert.ok(!worthHandingOff(100, 40), 'only 60 ms better');
  assert.ok(!worthHandingOff(400, 300), 'only a quarter better');
  assert.ok(!worthHandingOff(null, 10));
});

test('a player\'s round-trip report is cleaned', () => {
  const msg = cleanHostMessage({ type: 'pings', rtts: { p1: 12.6, 'bad id!': 5, p2: -1, p3: 'x', p4: 70000, p5: 30 }, bank: 'yes' }, meta);
  assert.deepStrictEqual(msg, { type: 'pings', rtts: { p1: 13, p5: 30 }, bank: false });
  assert.deepStrictEqual(cleanHostMessage({ type: 'pings', rtts: [1, 2], bank: true }, meta), { type: 'pings', rtts: {}, bank: true });
});

test('overridePast carries only a whole question index', () => {
  const meta = { subjects: [], tournaments: [] };
  assert.deepStrictEqual(SBMpRules.cleanHostMessage({ type: 'overridePast', idx: 3, extra: 'x' }, meta), { type: 'overridePast', idx: 3 });
  for (const idx of [-1, 1.5, 'abc', null, 1e7]) assert.strictEqual(SBMpRules.cleanHostMessage({ type: 'overridePast', idx }, meta), null, String(idx));
});

test('a join says whether it came from the lobby\'s list; only a private room can be locked', () => {
  assert.strictEqual(cleanHostMessage({ type: 'join', name: 'A', listed: true }, meta).listed, true);
  for (const listed of [undefined, 1, 'true', false]) assert.ok(!('listed' in cleanHostMessage({ type: 'join', name: 'A', listed }, meta)));
  const base = { type: 'updateSettings', subjects: ['chem'] };
  assert.strictEqual(cleanHostMessage({ ...base, isPublic: false, locked: true }, meta).locked, true);
  assert.strictEqual(cleanHostMessage({ ...base, isPublic: true, locked: true }, meta).locked, false);
  assert.strictEqual(cleanHostMessage({ ...base, locked: true }, meta).locked, false, 'no isPublic: public');
  assert.strictEqual(cleanHostMessage({ ...base, isPublic: false, locked: 'yes' }, meta).locked, false);
});

// What whoever runs the game sends the other players (December 16, 2026):
// any player can come to run it, so these are cleaned too.
const { cleanClientMessage } = globalThis.SBMpRules;
const sampleQuestion = { id: 12, tournament: 'lost-3-hs', roundLabel: 'Round 1', round: 1, num: 3, subject: 'chem', format: 'SA', qtype: 'tossup', level: 'hs', question: 'What is 2+2?', visual: false, images: [], packetSize: 25, choices: null };

test('a player list that is not a list of players leaves the room working', () => {
  for (const players of ['x', null, 5, {}, [null, 5, 'x', {}, { id: 7 }]]) {
    assert.deepStrictEqual(cleanClientMessage({ type: 'lobby', players }, meta).players, [], JSON.stringify(players));
  }
  const p = cleanClientMessage({ type: 'lobby', players: [{ id: 'abc', name: 'Sam', score: 8, correct: 2, connId: 'abc', pid: 'pid-12345678', owner: true, evil: '<x>' }] }, meta).players[0];
  assert.deepStrictEqual(p, { id: 'abc', name: 'Sam', score: 8, correct: 2, incorrect: 0, negs: 0, celN: 0, celSum: 0, pid: 'pid-12345678', owner: true, connId: 'abc' });
});

test('a phase that does not exist, or a question that is not one, is ignored', () => {
  assert.strictEqual(cleanClientMessage({ type: 'phase', phase: 'bogus' }, meta), null);
  assert.deepStrictEqual(cleanClientMessage({ type: 'phase', phase: 'reading', lockedOut: ['a', 5, null] }, meta), { type: 'phase', phase: 'reading', lockedOut: ['a'] });
  for (const question of [null, 'str', { question: 7 }]) assert.strictEqual(cleanClientMessage({ type: 'question', question }, meta), null);
  for (const type of ['hack', '__proto__', 'constructor']) assert.strictEqual(cleanClientMessage({ type }, meta), null);
});

test('an empty or malformed sync puts the player back before the first question', () => {
  const s = cleanClientMessage({ type: 'sync' }, meta);
  assert.strictEqual(s.phase, 'lobby');
  assert.strictEqual(s.question, null);
  for (const k of ['log', 'chat', 'attempts', 'scores', 'lockedOut']) assert.deepStrictEqual(s[k], [], k);
  assert.strictEqual(s.asked, undefined, 'no list of asked questions: the player takes it from the log');
  const bad = cleanClientMessage({ type: 'sync', phase: 'reading', question: 'x', log: 5, chat: 'x', attempts: {}, lockedOut: 7 }, meta);
  assert.strictEqual(bad.phase, 'lobby', 'reading with no question');
});

test('a well-formed sync keeps what the player needs', () => {
  const log = [{ question: sampleQuestion, answer: { answerText: '4', letter: null, accept: ['four'], reject: [], sourceUrl: null }, category: 'correct', answeredBy: 'Sam', userText: '4', attempts: [{ playerId: 'abc', pid: null, playerName: 'Sam', userText: '4', correct: true, close: false, at: 5, early: true, celerity: 0.5, displacedBy: null }], idx: 0, overrideLocked: false, at: 9, cardAt: 10 }];
  const s = cleanClientMessage({ type: 'sync', index: 1, total: 9, question: sampleQuestion, phase: 'reading', buzzedPlayerId: null, lockedOut: [], scores: [{ id: 'abc', score: 4 }], log, asked: [12, 13], paused: false, rate: 60, chat: [{ from: 'abc', name: 'Sam', text: 'hi', ts: 3 }], tick: { remainingMs: 500, totalMs: 5000, kind: 'buzz' }, readUnits: 12.5 }, meta);
  assert.deepStrictEqual(s.question, sampleQuestion);
  assert.deepStrictEqual(s.log, log);
  assert.deepStrictEqual(s.chat, [{ from: 'abc', name: 'Sam', text: 'hi', ts: 3 }]);
  assert.deepStrictEqual([s.phase, s.index, s.total, s.rate, s.readUnits], ['reading', 1, 9, 60, 12.5]);
  assert.deepStrictEqual(s.tick, { remainingMs: 500, totalMs: 5000, kind: 'buzz' });
});

test('strings and lists from the coordinator are cut to size', () => {
  const q = cleanClientMessage({ type: 'question', question: { ...sampleQuestion, question: 'x'.repeat(100000), images: Array(50).fill({ src: 'data/img/a.webp', w: 1, h: 1 }) } }, meta).question;
  assert.strictEqual(q.question.length, 20000);
  assert.strictEqual(q.images.length, 10);
  assert.strictEqual(cleanClientMessage({ type: 'chat', entry: { text: 'x'.repeat(5000) } }, meta).entry.text.length, 300);
  assert.strictEqual(cleanClientMessage({ type: 'lobby', players: Array(1000).fill({ id: 'a' }) }, meta).players.length, 200);
  assert.strictEqual(cleanClientMessage({ type: 'notice', text: 'x'.repeat(500) }, meta).text.length, 120);
});

test('cleanClientMessage never throws, and its output is plain data', () => {
  let seed = 11; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const values = [undefined, null, NaN, Infinity, -1, 0, 1.5, 1e300, '', 'x', '<img src=x onerror=1>', true, [], [null], [1, 'a'], {}, { id: 'a' }, { question: 'q' }, 'x'.repeat(50000)];
  const types = ['lobby', 'sync', 'question', 'phase', 'buzzAccepted', 'typing', 'chat', 'kicked', 'refused', 'notice', 'votekickRefused', 'graded', 'reveal', 'pastGraded', 'logUpdate', 'tick', 'pauseState', 'endOfQuestions', 'settingsState', 'handoff'];
  const keys = ['players', 'departed', 'kicked', 'banned', 'bannedAt', 'ownerKey', 'question', 'phase', 'log', 'chat', 'attempts', 'scores', 'lockedOut', 'asked', 'settings', 'tick', 'lastRevealData', 'lastGrade', 'entry', 'changes', 'logEntry', 'playerId', 'text', 'seq', 'counts', 'subjects', 'roundRange', 'to', 'idx', 'remainingMs'];
  for (let i = 0; i < 20000; i++) {
    const msg = { type: types[Math.floor(rnd() * types.length)] };
    keys.forEach((k) => { if (rnd() < 0.3) msg[k] = values[Math.floor(rnd() * values.length)]; });
    const out = cleanClientMessage(msg, meta);
    if (out) assert.doesNotThrow(() => JSON.stringify(out));
  }
});
