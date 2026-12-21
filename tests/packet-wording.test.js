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
