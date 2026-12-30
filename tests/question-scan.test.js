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
  // (since December 30, 2026)
  for (const s of ["How far is Bernard's star?", 'a Michaelis-Menton plot', 'the Jean\'s mass of a cloud', 'Issac Newton', 'a Van de Graaf generator']) assert.strictEqual(n({ question: s }), 1, s);
  for (const s of ['the Jeans mass', 'a Van de Graaff generator', "Barnard's star"]) assert.strictEqual(n({ question: s }), 0, s);
  for (const s of ['Which of following is right?', 'Which the following is right?', 'By name of number, list them', 'What is know as a mole?', 'According the theory', 'a charge of it\'s own', 'What is an decrease?', 'the mass of a electron', 'What is the the mass?', 'its valance electrons', 'J.J. Thompson', 'the Woodward-Hoffman rules', 'What is Gibb\'s free energy?']) assert.ok(n({ question: s }), s);
  for (const s of ['Find x for which the following vectors are parallel', 'when it\'s dead', 'an RNA primer', 'the mass of an electron', 'the Woodward-Hoffmann rules', 'Find a if a = 3b', 'What does DNA bind to to start?']) assert.strictEqual(n({ question: s }), 0, s);
  // (a third pass the same day)
  for (const s of ["a hardness of 5 on Moh's scale", "the Reynold's number", "Stoke's theorem", "Boyles law", "Who's experiment showed this?", 'A 800 watt motor', 'a 11 newton force', 'an 9 volt battery']) assert.strictEqual(n({ question: s }), 1, s);
  for (const s of ['a hardness of 5 on the Mohs scale', "Stokes' theorem", "Boyle's law", 'Whose experiment showed this?', 'An 800 watt motor', 'a 100 newton force', 'an 11 newton force']) assert.strictEqual(n({ question: s }), 0, s);
  // (a fourth pass, the same day)
  for (const s of ['Plot it on a HR diagram', 'a SN2 reaction', 'a RC circuit', 'a SU(3) symmetry', '4.5 millions years', 'What the sac that hair grows from called?', 'What is volume of a sphere?', "Amonton's law", 'Langerhan cells', "Langerhan's cells", 'a Camplyobacter infection']) assert.strictEqual(n({ question: s }), 1, s);
  for (const s of ['Plot it on an HR diagram', 'a SQUID', 'a LAN', 'hepatitis A RNA', 'Langerhans cells', "Amontons' law", 'What is the volume of a sphere?', 'phosphorous acid']) assert.strictEqual(n({ question: s }), 0, s);
  // (since December 28, 2026)
  assert.strictEqual(n({ question: 'Which contains phosphorous?' }), 1);
  assert.strictEqual(n({ answer: { text: 'PHOSPHOROUS', accept: [], reject: [] } }), 1);
  for (const s of ['What color is the sky?.', '1) What is shown?; 2) Why?', 'It is composite.; 2) It is even.', 'brightness,, using', 'which of the following:?', 'the ganglion cells..']) assert.strictEqual(n({ question: s }), 1, s);
  for (const s of ['What is phosphorous acid?', 'What is 20!?', 'At 3 p.m.; at noon', 'In the U.S.?', 'The next is...?', '1, 2, 3, ... n']) assert.strictEqual(n({ question: s }), 0, s);
});

const byId = new Map(loadCorpus().questions.map((q) => [q.id, q]));
const right = (id, typed) => SBAnswer.checkAnswer(byId.get(id), typed).correct;

test('a "do not accept" that is itself the right answer is taken (the owner, December 23, 2026)', () => {
  for (const [id, typed] of [
    [64789, '2i-2'], [64789, '2i – 2'], [64789, '-2+2i'], [45033, 'i+7'], [78429, 'y=-x/5+0.7'], [73570, '-1/√3'],
    [63575, '1x10^-3'], [3336, '20 8/10'], [2710, '14,641'], [80486, 'gross primary productivity'], [81333, '1st law of thermodynamics'],
    [55386, 'Ca'], [83896, 'little bear'], [38890, 'tetrahedron'], [68212, 'end-cretaceous'],
    [53431, 'curie'], [77782, 'curie'], [125598, 'curie'], [106734, 'schwann'], [106851, 'milankovic'],
  ]) assert.ok(right(id, typed), `${id} should take ${typed}`);
  for (const [id, typed] of [[64789, '2-2i'], [83896, 'little dipper'], [66600, 'nonpolar'], [45033, '7-i'], [125598, 'pierre curie'], [99871, 'descartes']]) assert.ok(!right(id, typed), `${id} should not take ${typed}`);
});

test('an answer the packet rightly refuses is not taken', () => {
  for (const [id, typed] of [
    [66295, 'formylmethionine'], [61936, 'I2'], [63523, 'conditioning'], [61255, 'recessive'], [66634, 'cytoplasm'], [67885, 'neat'],
    [42422, "lenz's law"], [35264, "bernoulli's equation"], [52818, 'root'], [95525, '300000'], [42060, '1'], [25965, '3'],
    [17789, 'sponge'], [83664, 'chordate'], [95884, 'ln(4)-ln(2)'],
  ]) assert.ok(!right(id, typed), `${id} should not take ${typed}`);
});
