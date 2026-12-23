// data/packet-wording/: the packet's wording for questions whose words the
// bank changed, shown on the set and packet pages (tools/packet-wording.js).
// Every entry names a question that exists, in its tournament's file, and
// every field still differs from the bank's (one the bank has gone back to
// would be stale).
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { execFileSync } = require('child_process');
require('../js/data.js');

test('data/packet-wording/ names real questions and only fields that still differ from the bank', () => {
  const out = execFileSync('node', [path.join(__dirname, '..', 'tools', 'packet-wording.js'), '--check'], { encoding: 'utf8' });
  assert.match(out, /consistent/);
});

test("a set page's multiple-choice key follows the packet's letter (December 21, 2026)", () => {
  const { SBData } = globalThis;
  const q = { id: 1, choices: { W: 'a', X: 'b', Y: 'c', Z: 'd' }, answer: { letter: 'W', text: 'a' } };
  SBData.applyPacketWording([q], { 1: { l: 'Y' } });
  assert.deepStrictEqual([q.answer.letter, q.answer.text], ['Y', 'c']);
});

test("a set page keeps the packet's pronunciation guides (December 21, 2026)", () => {
  const { SBData } = globalThis;
  const q = { id: 1, question: 'What is a dielectric?', answer: { text: 'x' } };
  SBData.applyPacketWording([q], { 1: { q: 'What is a dielectric [dye-eh-LEK-trik]?' } });
  assert.strictEqual(q.question, 'What is a dielectric [dye-eh-LEK-trik]?');
});

test("a set page's answer line is the packet's, tag and notes included, with its choice letters (December 22, 2026)", () => {
  const { SBData } = globalThis;
  const q = { id: 1, choices: { W: 'a', X: 'b', Y: 'c', Z: 'd' }, answer: { letter: 'X', text: 'b', acceptShown: ['B2'] } };
  SBData.applyPacketWording([q], { 1: { al: 'b. B [RG]', cl: 'abcd' } });
  assert.strictEqual(SBData.packetAnswerHTML(q), 'ANSWER: b. B [RG]');
  assert.strictEqual(SBData.packetChoicesHTML(q), 'a) a<br>b) b<br>c) c<br>d) d');
  // without the packet's line, the line Play shows
  const p = { id: 2, answer: { text: 'Neon', acceptShown: ['Ne'], accept: ['Ne', 'NEON'] } };
  assert.match(SBData.packetAnswerHTML(p), /^ANSWER: Neon <span class="also-accept">\(ACCEPT: Ne\)<\/span>$/);
});

test('merging a packet keeps its tags, guides and capitals, and the repaired symbols', () => {
  const { mergeText, mergeAnswer } = require('../tools/packet-text');
  const text = (a, b, o) => mergeText(a, b, o).text;
  assert.strictEqual(text('What is x^2 + 1?', 'What is x2 + 1 [read: x squared plus 1]?'), 'What is x^2 + 1 [read: x squared plus 1]?');
  // "open parenthesis" inside a reading guide isn't the formula's own
  assert.strictEqual(text('Expand (x + 1)^2.', 'Expand (x + 1)^2 (read as: open parenthesis x plus 1 close parenthesis squared).').includes('open parenthesis x + 1'), false);
  assert.strictEqual(text('Which acid is this?', 'which ACID is this? (AK)', { compared: false }), 'which ACID is this? (AK)');
  const line = (t, p, o = {}) => mergeAnswer({ text: t, lists: o.lists || [], mc: !!o.mc }, p, o).text;
  assert.strictEqual(line('LITHIUM', 'LITHIUM (ACCEPT: Li) [QG]'), 'LITHIUM (ACCEPT: Li) [QG]');
  assert.strictEqual(line('Fertilization', 'Y--FERTILIZATION', { mc: true }), 'Y--FERTILIZATION');
  assert.strictEqual(line('4x^3', '4x3 [RG]'), '4x^3 [RG]');
});

test("a set page shows no choices where the packet's question has none (December 23, 2026)", () => {
  const { SBData } = globalThis;
  const q = { id: 1, format: 'MC', question: 'Which of these is it?', choices: { W: 'a', X: 'b', Y: 'c', Z: 'd' }, answer: { letter: 'X', text: 'b' } };
  SBData.applyPacketWording([q], { 1: { q: 'What is it?', c: null, t: 'B' } });
  assert.strictEqual(q.choices, null);
  assert.strictEqual(q.format, 'SA');
  assert.strictEqual(SBData.packetAnswerHTML(q), 'ANSWER: B');
});
