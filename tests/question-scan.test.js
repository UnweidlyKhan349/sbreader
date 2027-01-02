// The read of the whole bank (December 23, 2026): no known misspelling, no two
// choices alike; an answer a packet refuses is taken when it is the right one.
const test = require('node:test');
const assert = require('node:assert');
const { loadCorpus } = require('./helpers.js');
require('../js/answer-check.js');
const { scan } = require('../tools/question-scan.js');

test('no question holds a known misspelling, two choices alike or a leftover label (node tools/question-scan.js)', () => {
  assert.deepStrictEqual(scan(loadCorpus().questions).slice(0, 10), []);
});

test('the scan sees each kind of slip', () => {
  const q = (o) => ({ id: 1, tSlug: 'x', question: 'What?', choices: null, answer: { text: 'a', accept: [], reject: [] }, ...o });
  const n = (o) => scan([q(o)]).length;
  assert.strictEqual(n({}), 0);
  assert.strictEqual(n({ question: 'What is an equillibirum?' }), 1);
  assert.strictEqual(n({ question: 'What??' }), 1);
  assert.strictEqual(n({ question: 'Multiple Choice Which?' }), 1);
  assert.strictEqual(n({ choices: { W: 'a', X: 'b', Y: 'a', Z: 'c' } }), 1);
  assert.strictEqual(n({ answer: { text: 'a', accept: [], reject: ['or b'] } }), 1);
});

const byId = new Map(loadCorpus().questions.map((q) => [q.id, q]));
const right = (id, typed) => SBAnswer.checkAnswer(byId.get(id), typed).correct;

test('a packet\'s "do not accept" is followed, unless the refused answer is the very same thing (the owner, January 2, 2027)', () => {
  // the same number or expression written in another order or notation, or
  // another full name of exactly the thing asked for
  for (const [id, typed] of [
    [64789, '2i-2'], [64789, '2i – 2'], [64789, '-2+2i'], [45033, 'i+7'], [78429, 'y=-x/5+0.7'],
    [63575, '1x10^-3'], [2710, '14,641'], [80486, 'gross primary productivity'], [81333, '1st law of thermodynamics'],
    [5604, 'oxygen atom'], [5825, 'cycloid'], [67211, 'shear waves'],
  ]) assert.ok(right(id, typed), `${id} should take ${typed}`);
  for (const [id, typed] of [
    [53431, 'curie'], [77782, 'curie'], [125598, 'curie'], [125598, 'pierre curie'], [55386, 'Ca'], [83896, 'little bear'], [83896, 'little dipper'],
    [38890, 'tetrahedron'], [68212, 'end-cretaceous'], [3336, '20 8/10'], [52870, 'folic acid'], [72622, 'recombination'], [66600, 'nonpolar covalent'],
    [64789, '2-2i'], [66600, 'nonpolar'], [45033, '7-i'], [99871, 'descartes'],
  ]) assert.ok(!right(id, typed), `${id} should not take ${typed}`);
  // what the packet does accept still passes
  for (const [id, typed] of [
    [53431, 'marie curie'], [55386, 'calcium'], [55386, 'Ca2+'], [83896, 'ursa minor'], [38890, 'regular tetrahedron'], [3336, '20.8'],
    [106734, 'schwann'], [106851, 'milankovic'], [99066, '+2'], [22958, 'december 8'], [82246, 'hydropower'],
  ]) assert.ok(right(id, typed), `${id} should take ${typed}`);
  // (-1/√3 for -(√3)/3: math that isn't simplified is Close, January 2, 2027)
  assert.deepStrictEqual([right(73570, '-1/√3'), SBAnswer.checkAnswer(byId.get(73570), '-1/√3').close], [false, true]);
});

test('an answer the packet rightly refuses is not taken', () => {
  for (const [id, typed] of [
    [66295, 'formylmethionine'], [61936, 'I2'], [63523, 'conditioning'], [61255, 'recessive'], [66634, 'cytoplasm'], [67885, 'neat'],
    [42422, "lenz's law"], [35264, "bernoulli's equation"], [52818, 'root'], [95525, '300000'], [42060, '1'], [25965, '3'],
    [17789, 'sponge'], [83664, 'chordate'], [95884, 'ln(4)-ln(2)'],
  ]) assert.ok(!right(id, typed), `${id} should not take ${typed}`);
});
