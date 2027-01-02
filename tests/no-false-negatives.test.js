// Right answers that used to be refused, one test for each kind found when
// the whole bank was typed at the grader (December 23, 2026), with the wrong
// ones next to them that have to stay out.
// `node tools/false-negatives.js` types the whole bank.
// Run with `node --test tests/`.
const test = require('node:test');
const assert = require('node:assert');
const { loadCorpus } = require('./helpers');

require('../js/answer-check.js');
const A = globalThis.SBAnswer;
const sa = (text, question = 'Q?', accept = [], reject = []) => ({ question, format: 'SA', choices: null, answer: { text, letter: null, accept, reject } });
const mc = (right, other = 'tin') => ({ question: 'Which of the following?', format: 'MC', choices: { W: 'zinc', X: right, Y: 'copper', Z: other }, answer: { text: right, letter: 'X', accept: [], reject: [] } });
const right = (q, typed) => assert.ok(A.checkAnswer(q, typed).correct, `${typed} should be right for ${q.answer.text}`);
const wrong = (q, typed) => assert.ok(!A.checkAnswer(q, typed).correct, `${typed} should not be right for ${q.answer.text}`);

test('multiple choice: the choice as a keyboard types it', () => {
  for (const [choice, typed] of [
    ['10 Ω', '10 ohms'], ['10 Ω', '10 ohm'], ['±2/3', '+/-2/3'], ['±2/3', 'plus or minus 2/3'], ['90°', '90 degrees'], ['F/√2', 'f/sqrt(2)'], ['F/√2', 'f/sqrt2'],
    ['σ_2p', 'sigma_2p'], ['It is multiplied by 1/4', 'it is multiplied by 1/4.'], ['It is multiplied by 1/4', 'x) it is multiplied by 1/4'],
  ]) right(mc(choice), typed);
  wrong(mc('10 Ω', '100 Ω'), '100 ohms');
  wrong(mc('±2/3', '2/3'), '2/3');
  wrong(mc('F/√2', 'F√2'), 'f sqrt(2)');
});

test('numbers in words, with a sign, a comma or a mixed fraction', () => {
  right(sa('-2'), 'negative two');
  right(sa('-2', 'Q?', [], ['2']), 'negative two');
  wrong(sa('-2', 'Q?', [], ['2']), 'two');
  right(sa('0.2'), '.2');
  right(sa('101325 PASCALS'), '101,325 pascals');
  right(sa('25/4'), '6 1/4');
  right(sa('6.25'), '6 1/4');
  wrong(sa('25/4'), '61/4');
  right(sa('1.6 × 10^-9'), '1.6 times 10 to the negative 9');
  wrong(sa('1.6 × 10^-9'), '1.6 times 10 to the 9');
  right(sa('340 K', 'What is the temperature, to the nearest K?'), '340');
  right(sa('140 A', 'What is the current in amperes?'), '140');
  right(sa('±5', 'Q?', [], ['5']), 'plus or minus 5');
  wrong(sa('±5', 'Q?', [], ['5']), '5');
  right(sa('50 × √3'), '50 x sqrt(3)');
  right(sa('−√7', 'Q?', [], ['√7']), '-sqrt(7)');
  wrong(sa('−√7', 'Q?', [], ['√7']), 'sqrt(7)');
});

test('British spelling is the same word', () => {
  right(sa('SULFUR'), 'sulphur');
  right(sa('COLOR'), 'colour');
  right(sa('ESOPHAGUS'), 'oesophagus');
  right(sa('HEMOGLOBIN'), 'haemoglobin');
  wrong(sa('SULFATE'), 'sulphite');
});

test('"identify all" and rankings: the items written out, and other ways to give an order', () => {
  const planets = 'Identify all of the following three that are gas giants: 1) Mercury; 2) Saturn; 3) Jupiter.';
  right(sa('2 AND 3', planets), 'saturn, jupiter');
  right(sa('2 AND 3', planets), 'ii and iii');
  right(sa('2 AND 3', planets), 'all but 1');
  right(sa('2 AND 3', planets), 'everything except 1');
  wrong(sa('2 AND 3', planets), 'everything except 2');
  const order = 'Rank the following three by increasing mass: 1) proton; 2) alpha particle; 3) electron.';
  right(sa('3, 1, 2', order), '3 < 1 < 2');
  wrong(sa('3, 1, 2', order), '2 < 1 < 3');
  wrong(sa('3, 1, 2', order), '3 > 1 > 2');
});

test('a question mark or a lead-in doesn\'t change an answer', () => {
  right(sa('MITOCHONDRIA'), 'mitochondria?');
  right(sa('MITOCHONDRIA'), 'is it mitochondria?');
  wrong(sa('MITOCHONDRIA'), 'is it chloroplast?');
});

test('part of a name is right when the question says the rest, or it can only be that', () => {
  for (const [key, typed, q, accept] of [
    ['Milankovitch cycles', 'milankovitch', 'What cycles of the Earth\'s orbit drive the ice ages?'],
    ['Brownian motion', 'brownian', 'What is the random motion of particles in a fluid?'],
    ['Sulfuric acid', 'sulfuric', 'What acid is in a car battery?'],
    ['Specific heat', 'specific', 'What heat is needed to warm a gram of a substance by one degree?'],
    ['Oxbow lakes', 'oxbow', 'What lakes are left when a meander is cut off?'],
    ['Vitamin D', 'd', 'What vitamin does skin make in sunlight?'],
    ['Type II', '2', 'What type of error keeps a false null hypothesis?'],
    ['Angle of repose', 'repose', 'What angle is the steepest a pile of sand can hold?'],
    ["Newton's third law", 'third', "Which of Newton's laws says every action has a reaction?"],
    ['Loop of Henle', 'henle', 'What part of the nephron dips into the medulla?'],
    ['Van Allen belts', 'van allen', 'What holds charged particles around the Earth?'],
    ["Young's modulus", "young's", 'What is stress over strain?'],
    ['Surface mining', 'strip', 'What kind of mining takes off the soil above the ore?', ['strip mining']],
    ['Gravity', 'gravitational', 'What force holds the Moon in orbit?', ['gravitational force']],
  ]) right(sa(key, q, accept || []), typed);
});

test('a key whose packet types "sqrt" grades as if it had the √', () => {
  const q = 'What is the exact value?';
  for (const [typed, signed, answers] of [
    ['sqrt(3)/2', '√3/2', ['root 3/2', 'sqrt3/2', '√3/2', 'sqrt(3)/2', 'square root of 3/2', '2√3/2', '√5/2', 'sqrt(3/2)']],
    ['2 SQRT(6)', '2 √6', ['2root 6', '2 root 6', '2sqrt6', '2√6', '-2√6', '3√6', '√6']],
    ['-sqrt(350)', '-√350', ['-root 350', '-sqrt350', '√350', 'sqrt(350)']],
    ['sqrt(1/(3-2O))', '√(1/(3-2O))', ['root (1/(3-2O))', '√(1/(3-2O))']],
  ]) for (const t of answers) {
    const a = A.checkAnswer(sa(typed, q, []), t), b = A.checkAnswer(sa(signed, q, []), t);
    assert.deepEqual([a.correct, !!a.close], [b.correct, !!b.close], `${typed}: ${t}`);
  }
  right(sa('sqrt(3)/2', q, []), 'root 3/2');
  right(sa('50,000√10 WATTS', q, []), '50,000sqrt(10) watts');
  const refused = { question: q, format: 'SA', choices: null, answer: { text: '5 SQRT(2)', accept: [], reject: ['5/SQRT(2)'] } };
  right(refused, "it's 5 SQRT(2).");
  assert.equal(A.checkAnswer(refused, '5/sqrt(2)').correct, false);
  for (const key of ['25√2', '25*sqrt(2)']) {
    right(sa(key, q, []), "it's 25 sqrt(2).");
    for (const t of ['25-sqrt(2)', '25-√2', '25+sqrt(2)']) assert.equal(A.checkAnswer(sa(key, q, []), t).correct, false, `${key}: ${t}`);
  }
  right(sa('x = -1, x = -1/2 ± sqrt(5)/2', q, []), 'x = -1, x = -1/2 ± sqrt(5)/2');
  for (const key of ['5 SQRT(2)', '5√2']) for (const t of ['5 sqrt(2).', '5√2.', "it's 5√2", 'is it 5 sqrt(2)?']) right(sa(key, q, []), t);
  right({ ...sa('5 SQRT(2)', q, []), answer: { text: '5 SQRT(2)', accept: [], reject: ['5/SQRT(2)'] } }, "it's 5 sqrt(2).");
  assert.equal(A.checkAnswer({ ...sa('5 SQRT(2)', q, []), answer: { text: '5 SQRT(2)', accept: [], reject: ['5/SQRT(2)'] } }, "5/sqrt(2).").correct, false);
  for (const t of ['E-sqrt(3)', 'E-√3', 'E*sqrt(3)^2']) assert.equal(A.checkAnswer(sa('E*sqrt(3)', q, []), t).correct, false, t);
});

test('stored accepts: no two answers stored as one', () => {
  const bad = [];
  for (const q of loadCorpus().questions) {
    if (q.format === 'MC') continue;
    for (const a of q.answer.accept) {
      // ("GOLGI BODY, GOLGI COMPLEX": neither gets through alone)
      const parts = a.split(/\s*;\s*/);
      if (parts.length < 2 || /;/.test(q.answer.text) || /\band\b|[:=\[({,\d]/i.test(q.answer.text + a) || parts.some((p) => p.length < 4)) continue;
      if (!parts.some((p) => A.checkAnswer(q, p).correct)) bad.push(`${q.id}: ${a}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('every tournament has been scanned since it last grew', () => {
  assert.deepEqual(require('../tools/answer-scan.js').waiting(), [], 'run node tools/answer-scan.js <slug>, read every line, then node tools/answer-scan.js read <slug>');
});
