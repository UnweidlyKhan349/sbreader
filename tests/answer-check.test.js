// Grader tests. Run with `node --test tests/`.
const test = require('node:test');
const assert = require('node:assert');
const { loadCorpus } = require('./helpers');

require('../js/answer-check.js');
const { checkAnswer } = globalThis.SBAnswer;

function sa(text, extra = {}) {
  return { question: extra.question || 'Q?', format: 'SA', choices: null,
    answer: { text, letter: null, accept: extra.accept || [], reject: extra.reject || [] } };
}
const grade = (key, typed, extra) => checkAnswer(sa(key, extra), typed);
const isCorrect = (key, typed, extra) => grade(key, typed, extra).correct;

test('exact, symbolic and spacing-insensitive answers pass', () => {
  for (const [key, typed] of [
    ['MITOCHONDRIA', 'mitochondria'],
    ['128 π', '128 pi'],
    ['CUBE ROOT OF 35', 'cbrt(35)'],
    ['SI O2', 'SiO2'],
    ['ROUGH ENDOPLASMIC RETICULUM', 'rough ER'],
    ['x^2', 'x2'],
    ['1/2', '0.5'],
    ['8 FACTORS', '8'],
    ['+6', '+6'],
    ['10√2', '10sqrt(2)'], ['K_sp', 'Ksp'], ['log_2(8)', 'log2(8)'], ['Fe^(2+)', 'Fe2+'],
    ['2√(6/5)', '2sqrt(6/5)'],
    ['5√2/2', '5 sqrt 2 / 2'],
  ]) assert.ok(isCorrect(key, typed), `${typed} for ${key}`);
});

test('word order, stop words and singular/plural pass', () => {
  assert.ok(isCorrect('SATURN AND JUPITER', 'jupiter saturn'));
  assert.ok(isCorrect('THE TROPOSPHERE', 'troposphere'));
  assert.ok(isCorrect('MITOCHONDRIA', 'mitochondrion'));
  assert.ok(isCorrect('PROTONS', 'proton'));
  assert.ok(isCorrect('NUCLEI', 'nucleus'));
});

test('alternates written inside the key pass', () => {
  assert.ok(isCorrect('ITCZ OR INTERTROPICAL CONVERGENCE ZONE', 'itcz'));
  assert.ok(isCorrect('GREEN ACCEPT: EMERALD', 'emerald'));
  assert.ok(isCorrect("TORRICELLI'S THEOREM (OR LAW)", "torricelli's theorem"));
  assert.ok(isCorrect('DNA or Deoxyribonucleic Acid', 'dna'));
});

test('halves of a must-give-both key do not pass', () => {
  assert.ok(!isCorrect('x = 0 or x = 9 (MUST GIVE BOTH ANSWERS)', 'x = 0'));
  assert.ok(!isCorrect('1 OR 3 (MUST GIVE BOTH ANSWERS)', '3'));
  assert.ok(!isCorrect('x ≥ 10 or x ≤ − 4', 'x ≤ − 4'));
  assert.ok(!isCorrect('+7 or 7, do not accept -7', '-7'));
});

test('a different term one or two letters away is wrong, not close', () => {
  for (const [key, typed] of [
    ['HYPERTONIC', 'hypotonic'],
    ['ALKANE', 'alkene'],
    ['ETHANE', 'ethene'],
    ['NITRATE', 'nitrite'],
    ['ADENOSINE TRIPHOSPHATE', 'adenosine diphosphate'],
    ['AEROBIC', 'anaerobic'],
    ['PROKARYOTE', 'eukaryote'],
    ['AFFERENT', 'efferent'],
  ]) {
    const r = grade(key, typed);
    assert.ok(!r.correct && !r.close, `${typed} for ${key}: ${JSON.stringify(r)}`);
  }
});

test('incomplete answers are wrong', () => {
  for (const [key, typed] of [
    ['SODIUM CHLORIDE', 'sodium'],
    ['CARBON DIOXIDE', 'carbon'],
    ['WHITE DWARF', 'dwarf'],
    ['SQRT(20)', 'sqrt'],
    ['WATER AND SALT', 'water'],
  ]) {
    const r = grade(key, typed);
    assert.ok(!r.correct && !r.close, `${typed} for ${key}: ${JSON.stringify(r)}`);
  }
});

test('typos and the key plus extra words are close, not correct', () => {
  for (const [key, typed] of [
    ['DEUTEROSTOMES', 'deuterosomes'],
    ['PROTON', 'prton'],
    ['SODIUM', 'sodium chloride'],
    ['NITROGEN', 'nitrogen dioxide'],
    ['SUPERNOVA', 'supernova remnant'],
  ]) {
    const r = grade(key, typed);
    assert.ok(!r.correct && r.close, `${typed} for ${key}: ${JSON.stringify(r)}`);
  }
});

test('reject list and signs', () => {
  assert.ok(!isCorrect('CURIE', 'becquerel', { reject: ['BECQUEREL'] }));
  assert.ok(!isCorrect('-195 DEGREES', '195 degrees'));
  assert.ok(isCorrect('-2', 'negative 2'));
  const wPlus = { reject: ['W BOSON', 'W^- BOSON'] };
  assert.ok(isCorrect('W^+ BOSON', 'W+ boson', wPlus));
  assert.ok(!isCorrect('W^+ BOSON', 'W boson', wPlus));
  assert.ok(!isCorrect('W^+ BOSON', 'W- boson', wPlus));
});

test('multi-part answers need every part', () => {
  const q = 'What are the phases of the moon on day 7 and day 14?';
  assert.ok(isCorrect('FIRST QUARTER; FULL', 'first quarter and full moon', { question: q }));
  assert.ok(!isCorrect('FIRST QUARTER; FULL', 'full moon', { question: q }));
  assert.ok(!isCorrect('LUTEINIZING HORMONE; FOLLICLE STIMULATING HORMONE', 'LH', { accept: ['LH'] }));
});

test('multiple choice is strict', () => {
  const q = { question: 'Q?', format: 'MC', choices: { W: 'Proton', X: 'Neutron', Y: 'Electron', Z: 'Photon' },
    answer: { text: 'Electron', letter: 'Y', accept: [], reject: [] } };
  assert.ok(checkAnswer(q, 'y').correct);
  assert.ok(checkAnswer(q, 'electron').correct);
  assert.ok(!checkAnswer(q, 'electrons').correct);
  assert.ok(!checkAnswer(q, 'X').correct);
});

test('multiple choice ignores a choice\'s reading guide', () => {
  const q = { question: 'Q?', format: 'MC', choices: { W: 'slate', X: 'limestone', Y: 'gneiss [nice]', Z: 'schist' },
    answer: { text: 'gneiss [nice]', letter: 'Y', accept: [], reject: [] } };
  assert.ok(checkAnswer(q, 'gneiss').correct);
  assert.ok(checkAnswer(q, 'gneiss [nice]').correct);
  assert.ok(!checkAnswer(q, 'nice').correct);
  const twin = { question: 'Q?', format: 'MC', choices: { W: 'Fe [iron two]', X: 'Fe [iron three]', Y: 'Cu', Z: 'Zn' },
    answer: { text: 'Fe [iron two]', letter: 'W', accept: [], reject: [] } };
  assert.ok(!checkAnswer(twin, 'Fe').correct);
});

test('every answer key in the corpus grades as correct', () => {
  const failures = [];
  for (const q of loadCorpus().questions) {
    const typed = q.format === 'MC' ? q.answer.letter : q.answer.text;
    if (typed && !checkAnswer(q, typed).correct) failures.push(`${q.id}: ${typed}`);
  }
  assert.deepStrictEqual(failures.slice(0, 20), []);
});

test('every whole-answer accept in the corpus grades as correct', () => {
  const failures = [];
  for (const q of loadCorpus().questions) {
    // a multi-part key's single-part accepts are alternates for one part only
    if (q.format === 'MC' || /;|\s\|\s/.test(q.answer.text)) continue;
    for (const acc of q.answer.accept) {
      // (an order or range note is read by the grader, not typed: see isNote)
      if (globalThis.SBAnswer.isNote(acc)) continue;
      if (!checkAnswer(q, acc).correct) failures.push(`${q.id}: ${acc}`);
    }
  }
  assert.deepStrictEqual(failures.slice(0, 20), []);
});

test('ranking answers must be in the keyed order', () => {
  const q = 'Order the following three things by size: 1) a 2) b 3) c';
  assert.ok(isCorrect('1, 3, 2', '1, 3, 2', { question: q }));
  assert.ok(isCorrect('1, 3, 2', '132', { question: q }));
  assert.ok(isCorrect('1, 3, 2', '1 and 3 and 2', { question: q }));
  assert.ok(!isCorrect('1, 3, 2', '1, 2, 3', { question: q }));
  assert.ok(!isCorrect('1, 3, 2', '3 2 1', { question: q }));
  // typed digits that only include the item numbers are not a ranking
  assert.ok(!isCorrect('1, 3, 2', '138/2', { question: q }));
  assert.ok(!isCorrect('1, 3, 2', 'vertices = 1, edges = 32', { question: q }));
  assert.ok(!isCorrect('1, 3, 2', '1, 3, 4, 2', { question: q }));
  // a key may carry the item names after its numbers
  assert.ok(isCorrect('1, 3, 2 (A, C, B)', '1, 3, 2', { question: q }));
  assert.ok(!isCorrect('1, 3, 2 (A, C, B)', '2, 3, 1', { question: q }));
  // the ordering can live in an accept when the key is written as values
  const v = 'Order the following three numbers from least to greatest: 1) 42%; 2) 0.402; 3) 2/5.';
  assert.ok(isCorrect('2/5; 0.402; 42%', '3, 2, 1', { question: v, accept: ['3, 2, 1'] }));
  assert.ok(!isCorrect('2/5; 0.402; 42%', '1, 2, 3', { question: v, accept: ['3, 2, 1'] }));
});

test('longer ranking stems are recognised; set questions are not', () => {
  const { isRankingQuestion } = globalThis.SBAnswer;
  for (const q of [
    'Order the convectively available potential energy of the following three setups in increasing order. 1) a 2) b 3) c',
    'Place the following three events in chronological order: 1) a; 2) b; 3) c.',
    'By name or number, sort the following compounds by increasing vibrational modes: 1) a 2) b 3) c',
    'Name the regions of the sun from closes to the core to farthest. 1) photosphere 2) chromosphere 3) corona',
    'Name the colors of the rainbow, from the outside to the inside.',
  ]) assert.ok(isRankingQuestion(q), q);
  for (const q of [
    'In a second-order phase transition, identify all of the following quantities that are discontinuous: 1) a 2) b 3) c',
    'In order to improve his training sample, identify all of the following techniques that would help: 1) a 2) b 3) c',
    'Identify all of the following that are true: 1) a 2) b 3) c',
    'Name the two minerals organisms extract from seawater to build protective coverings.',
  ]) assert.ok(!isRankingQuestion(q), q);
});

test('list answers mix names with an all-formula accept, in any order', () => {
  const co2 = { accept: ['CARBON DIOXIDE AND NITROGEN', 'CO2 AND N2', 'CO2 AND N'] };
  for (const typed of ['nitrogen and carbon dioxide', 'co2 n', 'CO2 and nitrogen', 'n2, carbon dioxide'])
    assert.ok(isCorrect('CARBON DIOXIDE AND MOLECULAR NITROGEN', typed, co2), typed);
  for (const typed of ['co2', 'carbon dioxide', 'co2 and o2'])
    assert.ok(!isCorrect('CARBON DIOXIDE AND MOLECULAR NITROGEN', typed, co2), typed);
  // a second answer in words is a whole answer, not a source of alternates
  const pair = { accept: ['ALUMINUM AND SILICON'] };
  assert.ok(isCorrect('CALCIUM AND SODIUM', 'silicon and aluminum', pair));
  assert.ok(!isCorrect('CALCIUM AND SODIUM', 'calcium and silicon', pair));
  // all-caps words are not formulas
  assert.ok(!isCorrect('IRON AND SULFUR', 'iron and ion', { accept: ['NO AND ION'] }));
});

test('list answers to ordered questions keep their order', () => {
  const resp = { question: 'What metal is in forsterite and what metal is in fayalite, respectively?', accept: ['Mg AND Fe'] };
  assert.ok(isCorrect('MAGNESIUM AND IRON', 'magnesium, iron', resp));
  assert.ok(isCorrect('MAGNESIUM AND IRON', 'mg and iron', resp));
  assert.ok(!isCorrect('MAGNESIUM AND IRON', 'iron, magnesium', resp));
  assert.ok(!isCorrect('MAGNESIUM AND IRON', 'fe and mg', resp));
  const rank = { question: 'Order the following from worst to best conductor: aluminum, water, gold' };
  assert.ok(isCorrect('WATER, ALUMINUM, GOLD', 'water aluminum gold', rank));
  assert.ok(!isCorrect('WATER, ALUMINUM, GOLD', 'gold, aluminum, water', rank));
  // "not necessarily in that order" doesn't ask for an order; "40,000" is one item
  assert.ok(isCorrect('ARGON AND NEON', 'neon and argon', { question: 'Name the two gases, not necessarily in that order.' }));
  assert.ok(!isCorrect('-40,000 VOLTS', '000 volts, -40'));
  // "3/2" is a fraction, not the items 3 and 2
  assert.ok(isCorrect('x = 2 AND x = 3', '3 and 2'));
  assert.ok(!isCorrect('x = 2 AND x = 3', '3/2'));
});

test('"1: ... 2: ..." items count, but times, ratios and labels do not', () => {
  const { detectItemCount, extractItemTexts } = globalThis.SBAnswer;
  const q = 'Which of the following planets have rings? 1: Mars 2: Jupiter 3: Uranus 4: Neptune';
  assert.strictEqual(detectItemCount(q), 4);
  assert.deepStrictEqual(extractItemTexts(q, 4), ['Mars', 'Jupiter', 'Uranus', 'Neptune']);
  assert.ok(isCorrect('2, 3, AND 4', '234', { question: q }));
  assert.ok(isCorrect('2, 3, AND 4', 'jupiter, uranus and neptune', { question: q }));
  assert.ok(!isCorrect('2, 3, AND 4', '2 and 3', { question: q }));
  // a colon ending the stem doesn't hide the "1)" after it
  assert.strictEqual(detectItemCount('Identify all of the following about the number 6: 1) perfect 2) prime 3) triangular'), 3);
  for (const s of [
    'The train leaves at 3:30 and arrives at 4:15. 1:2 is the ratio of 2:3 mixtures.',
    'What is 3 times the 2 by 2 matrix with row 1: −2, 1 and row 2: 0, 5?',
    'The proposed mechanism is Step 1: A + B → D Step 2: D + B → E Step 3: E + A → C.',
  ]) assert.strictEqual(detectItemCount(s), null, s);
});

test('rankings with "1:" markers keep their order, and can be typed as names', () => {
  const q = 'Rank the following elements in increasing order of their reactivity with fluorine: 1: Carbon 2: Lithium 3: Cesium 4: Oxygen';
  assert.ok(isCorrect('4, 1, 2, 3', '4123', { question: q }));
  assert.ok(isCorrect('4, 1, 2, 3', 'oxygen, carbon, lithium, cesium', { question: q }));
  assert.ok(!isCorrect('4, 1, 2, 3', '3, 2, 1, 4', { question: q }));
  assert.ok(!isCorrect('4, 1, 2, 3', 'carbon, oxygen, lithium, cesium', { question: q }));
  assert.ok(!isCorrect('4, 1, 2, 3', 'all', { question: q }));
  // names that only differ by a charge can't carry an order
  const ions = 'Rank the following species in increasing bond angle: 1) NO2 2) NO2^- 3) NO2^+';
  assert.ok(isCorrect('2, 1, 3', '213', { question: ions }));
  assert.ok(!isCorrect('2, 1, 3', 'NO2^+, NO2, NO2^-', { question: ions }));
  // "put/list/place ... in (the correct) order" is a ranking
  const { isRankingQuestion } = globalThis.SBAnswer;
  for (const s of [
    'Put the following plant structures in order, starting at the center of the woody stem. 1: a 2: b 3: c',
    'List the following steps in order, for the secretion of H^+ ions. 1: a 2: b 3: c',
    'Place the following four geological time divisions in the correct order, from longest to shortest: 1) a, 2) b, 3) c, 4) d.',
  ]) assert.ok(isRankingQuestion(s), s);
  assert.ok(!isRankingQuestion('What would the pressure have to be, in atmospheres, in order for the gas to have a volume of 500 mL?'));
});

test('a key that answers each item in turn is not a choice of items', () => {
  const q = 'For the following 3 processes, predict whether the change in enthalpy is positive or negative: 1: melting 2: freezing 3: boiling';
  assert.ok(isCorrect('1: +; 2: –; 3: +', '1: +; 2: –; 3: +', { question: q }));
  assert.ok(!isCorrect('1: +; 2: –; 3: +', 'all', { question: q }));
  assert.ok(!isCorrect('1: +; 2: –; 3: +', '123', { question: q }));
  // numbers written with their markers still name items
  const sel = 'Identify all of the following three statements that are true: 1) a 2) b 3) c';
  assert.ok(isCorrect('1) AND 2)', '12', { question: sel }));
  assert.ok(isCorrect('2) AND 3)', '2 and 3', { question: sel }));
});

test('"name any N" keys pass any N distinct listed items, and nothing else', () => {
  const key = 'ANY TWO OF: EARTH, TITAN, PLUTO, TRITON';
  for (const typed of ['Earth and Titan', 'pluto, triton', 'Titan Earth', 'earth, titan, pluto']) assert.ok(isCorrect(key, typed), typed);
  for (const typed of ['earth', 'earth, mars', 'earth, earth']) assert.ok(!isCorrect(key, typed), typed);
  assert.ok(isCorrect('(ACCEPT 4) LEVER, WEDGE, PULLEY, WHEEL & AXLE, INCLINED PLANE, SCREW', 'lever, pulley, screw, wedge'));
  assert.ok(!isCorrect('(ACCEPT 4) LEVER, WEDGE, PULLEY, WHEEL & AXLE, INCLINED PLANE, SCREW', 'lever, pulley, screw'));
  assert.ok(isCorrect('{ANY 2} PHENYLALANINE; TYROSINE; TRYPTOPHAN; METHIONINE', 'tyrosine and tryptophan'));
  assert.ok(isCorrect('Pluto, Ceres, Makemake, Eris, Haumea (any 3)', 'pluto ceres eris'));
  // a parenthetical is another name for the item
  assert.ok(isCorrect('Accept any four of the following five: Tetrahedron, Hexahedron (cube), Octahedron, Dodecahedron, Icosahedron', 'cube, tetrahedron, octahedron, icosahedron'));
});

test('multi-part keys: roman part labels and a part keyed as letter plus choice', () => {
  assert.ok(isCorrect('I) 490; II) 40', '490, 40'));
  assert.ok(!isCorrect('I) 490; II) 40', '40, 490'));
  assert.ok(isCorrect('I) Line; II) Parabola; III) Circle', 'line, parabola, circle'));
  const key = '1) Carbon; 2) X) B-V increases because B-band flux is suppressed';
  for (const typed of ['carbon; X', 'carbon, x', 'carbon; B-V increases because B-band flux is suppressed']) assert.ok(isCorrect(key, typed), typed);
  assert.ok(!isCorrect(key, 'carbon; W'));
  assert.ok(isCorrect('1) 3; 2) W ((R)-METHYL 3-HYDROXYBUTANOATE)', '3, W'));
});

test('scientific notation in any common form, and numbers compared whole', () => {
  for (const typed of ['3.2 * 10^23', '3.2*10^23', '3.2 x 10^23', '3.2x10^23', '3.2e23', '3.2 × 10^23 J']) assert.ok(isCorrect('3.2 × 10^23 J', typed), typed);
  for (const typed of ['2.3 * 10^23', '3.2 * 10^32', '3.2e32']) assert.ok(!isCorrect('3.2 × 10^23 J', typed), typed);
  assert.ok(isCorrect('1.6 × 10^-19 C', '1.6e-19'));
  assert.ok(!isCorrect('1.6 × 10^-19 C', '1.6e19'));
  // a decimal is one number: its digits can't be reordered
  assert.ok(!isCorrect('7.2', '2.7'));
  assert.ok(!isCorrect('4.5 METERS', '5.4'));
  assert.ok(!isCorrect('12.5 GRAMS', '5.12'));
  assert.ok(isCorrect('12.5 GRAMS', '12.5'));
  assert.ok(isCorrect('40,000 VOLTS', '40000'));
  // a bare number passes for a number and its units, not for more math or a sign word
  assert.ok(isCorrect('1080 N', '1080'));
  assert.ok(isCorrect('4 TIMES AS FAST', '4'));
  assert.ok(!isCorrect('7 times 10^-10', '7'));
  assert.ok(!isCorrect('20 pi', '20'));
  assert.ok(!isCorrect('3.9', '3.9 x 10^2'));
  assert.ok(!isCorrect('-870 JOULES', '870', { accept: ['870 JOULES LESS'] }));
  assert.ok(isCorrect('-870 JOULES', '870 joules less', { accept: ['870 JOULES LESS'] }));
  // the same in one part of a multi-part answer
  assert.ok(isCorrect('I) W; II) 3.2 × 10^23 J', 'W; 3.2 * 10^23'));
  assert.ok(!isCorrect('I) W; II) 3.2 × 10^23 J', 'W; 2.3 * 10^23'));
});

test('short answer: a unit may be written out or abbreviated; multiple choice stays exact', () => {
  for (const [key, typed] of [
    ['3.2 × 10^23 J', '3.2*10^23 joules'], ['10 JOULES', '10 J'], ['9.8 m/s^2', '9.8 meters per second squared'],
    ['5 kJ/mol', '5 kilojoules per mole'], ['100 °C', '100 degrees Celsius'], ['300 K', '300 kelvin'],
    ['2.5 eV', '2.5 electron volts'], ['5 OHMS', '5 Ω'], ['12 CM BEHIND THE MIRROR', '12 centimeters behind the mirror'],
  ]) assert.ok(isCorrect(key, typed), `${typed} for ${key}`);
  for (const [key, typed] of [
    ['10 JOULES', '10 N'], ['9.8 m/s^2', '9.8 meters per second'], ['5 kJ/mol', '5 J/mol'],
    ['5 COULOMBS', '5 celsius'], ['5 FARADS', '5 fahrenheit'], ['5 MOLAR', '5 meters'], ['3.2 × 10^23 J', '2.3*10^23 joules'],
  ]) assert.ok(!isCorrect(key, typed), `${typed} for ${key}`);
  // only after a number: a unit's name and its symbol are different answers
  assert.ok(!isCorrect('JOULE', 'J'));
  // in a multi-part answer too, but a number cut out of unseparated words isn't bare
  assert.ok(isCorrect('4 SECONDS; 1/16', '4 s; 1/16'));
  assert.ok(!isCorrect('4 SECONDS; 1/16', '4 meters; 1/16'));
  const mc = { question: 'Q?', format: 'MC', choices: { W: '10 joules', X: '10 newtons', Y: '5 J', Z: '5 N' },
    answer: { text: '10 joules', letter: 'W', accept: [], reject: [] } };
  for (const typed of ['W', '10 joules', 'W) 10 joules']) assert.ok(checkAnswer(mc, typed).correct, typed);
  for (const typed of ['10 J', '10 joule']) assert.ok(!checkAnswer(mc, typed).correct, typed);
});

test('roman numerals and digits match after a stage, type or complex name', () => {
  const q = (t, extra) => ({ answer: { text: t }, question: '', format: 'SA', ...extra });
  assert.strictEqual(checkAnswer(q('MEIOSIS II'), 'meiosis 2').correct, true);
  assert.strictEqual(checkAnswer(q('ANAPHASE I'), 'anaphase 1').correct, true);
  assert.strictEqual(checkAnswer(q('PHOTOSYSTEM 2'), 'photosystem II').correct, true);
  assert.strictEqual(checkAnswer(q('TYPE IA'), 'type 1a').correct, true);
  assert.strictEqual(checkAnswer(q('COMPLEX III'), 'complex 3').correct, true);
  // Still different numbers, and a bare numeral isn't touched.
  assert.strictEqual(checkAnswer(q('MEIOSIS II'), 'meiosis 1').correct, false);
  assert.strictEqual(checkAnswer(q('ANAPHASE I'), 'anaphase 2').correct, false);
});

test('numbers written as words match their digits', () => {
  const q = (t) => ({ answer: { text: t }, question: '', format: 'SA' });
  assert.strictEqual(checkAnswer(q('ZERO'), '0').correct, true);
  assert.strictEqual(checkAnswer(q('0'), 'zero').correct, true);
  assert.strictEqual(checkAnswer(q('THREE'), '3').correct, true);
  assert.strictEqual(checkAnswer(q('12 PROTONS'), 'twelve protons').correct, true);
  assert.strictEqual(checkAnswer(q('ZERO'), '1').correct, false);
  assert.strictEqual(checkAnswer(q('TWO'), 'three').correct, false);
});

test('a swapped sign, charge, operation or inequality is wrong', () => {
  for (const [key, typed] of [
    ['OH^-', 'OH^+'], ['y=x+3/2', 'y=x-3/2'], ['x < 17/15', 'x > 17/15'], ['a/b', 'a*b'],
    ['Fe^(2+)', 'Fe 2-'], ['x ≤ 3', 'x < 3'], ['4C/3', '4C*3'], ['ΔG = ΔH-TΔS', 'ΔG = ΔH+TΔS'],
  ]) assert.ok(!isCorrect(key, typed), `${typed} for ${key}`);
  // Accepts with the sides swapped still read the right way round.
  assert.ok(!isCorrect('x < 17/15', 'x > 17/15', { accept: ['17/15 > x'] }));
  assert.ok(isCorrect('x < 17/15', '17/15 > x'));
  // Leaving symbols out, or writing them another way, isn't a contradiction.
  for (const [key, typed] of [
    ['Fe^(2+)', 'Fe2+'], ['3.2 × 10^23', '3.2*10^23'], ['x ≤ 3', 'x <= 3'],
    ['ALPHA-HELIX', 'alpha helix'], ['1/(i*hbar)', '1/(i hbar)'], ['e^(-x)', 'e^-x'], ['NA^+ AND K^+', 'na+ and k+'],
  ]) assert.ok(isCorrect(key, typed), `${typed} for ${key}`);
});

test('the same symbols in other places, or the operands in another order, are wrong', () => {
  for (const [key, typed] of [
    ['x+y-z', 'x-y+z'], ['a/b', 'b/a'], ['-cos(x) + C', '+cos(x) - C'],
    ['x^2-1/3x^4 + 2/45x^6', 'x^2+1/3x^4 - 2/45x^6'], ['x^2', '2^x'], ['x+y-z', 'x+z-y'],
  ]) assert.ok(!isCorrect(key, typed), `${typed} for ${key}`);
  // Rearranging terms or factors the way algebra allows is still right.
  for (const [key, typed] of [
    ['x+y-z', '-z+y+x'], ['-cos(x) + C', 'C - cos(x)'], ['a*b', 'b*a'], ['y=x+3', 'x+3=y'],
    ['(x+1)^2', '(1+x)^2'], ['2x+1', '1+2x'], ['x-y+1', '-(y-x)+1'],
  ]) assert.ok(isCorrect(key, typed), `${typed} for ${key}`);
});

test('signed exponents, absolute values and labelled parts keep their signs', () => {
  for (const [key, typed] of [
    ['x^-2+y', 'y^-2+x'], ['e^-x + 1', 'e^x + 1'], ['-ln(|cos(x)|) + C', '+ln(|cos(x)|) - C'],
    ['|x-1|', '|1+x|'], ['1) +, 2) –, 3) -', '1) -, 2) -, 3) +'], ['1) +, 2) –, 3) -', '1) + 2) + 3) -'],
  ]) assert.ok(!isCorrect(key, typed), `${typed} for ${key}`);
  for (const [key, typed] of [
    ['x^-2+y', 'y+x^-2'], ['x^-2+y', 'x^(-2)+y'], ['-ln(|cos(x)|) + C', 'C - ln(|cos(x)|)'], ['|x-1|', '|-1+x|'],
    ['1) +, 2) –, 3) -', '1) +, 2) -, 3) -'], ['1) +, 2) –, 3) -', '1) + 2) - 3) -'], ['Na^+ + Cl^-', 'Na^+ + Cl^-'],
  ]) assert.ok(isCorrect(key, typed), `${typed} for ${key}`);
  // The bank's own questions.
  const { questions } = loadCorpus();
  const byId = (id) => questions.find((x) => x.id === id);
  assert.strictEqual(checkAnswer(byId(39752), '+ln(|cos(x)|) - C').correct, false);
  assert.strictEqual(checkAnswer(byId(39752), '-ln(|cos(x)|) + C').correct, true);
  assert.strictEqual(checkAnswer(byId(52944), '1) -, 2) -, 3) +').correct, false);
  assert.strictEqual(checkAnswer(byId(52944), '1) +, 2) -, 3) -').correct, true);
});

test('a math answer is only matched out of order when it is the same expression', () => {
  for (const [key, typed] of [
    ['x^-2 + √y', 'y^-2 + √x'], ['2 − √3', '√3 − 2'], ['-√3/3', '√3/3'], ['(1 + √5)/2', '1 + √5/2'], ['√(3/2)', '√3/2'],
    ['N2 + 3H2 →2NH3', '2NH3 → N2 + 3H2'],
  ]) assert.ok(!isCorrect(key, typed), `${typed} for ${key}`);
  for (const [key, typed] of [
    ['x^-2 + √y', 'x^-2 + √y'], ['1 + √3', '√3 + 1'], ['6√3 + 8π', '8π + 6√3'], ['(1 + √5)/2', '(√5 + 1)/2'],
    ['N2 + 3H2 →2NH3', '3H2 + N2 → 2NH3'], ['2SO2(g) + O2(g) ⇌ 2SO3(g)', 'O2(g) + 2SO2(g) ⇌ 2SO3(g)'],
  ]) assert.ok(isCorrect(key, typed), `${typed} for ${key}`);
  // ordinary words still match in any order
  assert.ok(isCorrect('SATURN AND JUPITER', 'jupiter saturn'));
});

test('across the corpus, flipping one sign, charge, operation or inequality in a key makes it wrong', () => {
  // Checking each key against itself can't catch an answer that's accepted
  // when it shouldn't be; this mutates every key that has a symbol. The
  // listed exceptions are multi-part keys whose accepted alternates are
  // written too differently to compare symbol by symbol, and an HTML-tag key.
  const KNOWN = new Set([50124, 82508, 86932, 87677]);
  const FLIP = { '+': '-', '-': '+', '<': '>', '>': '<', '*': '/', '/': '*' };
  const still = [];
  for (const q of loadCorpus().questions) {
    if (q.format === 'MC' || !q.answer || !q.answer.text) continue;
    const k = q.answer.text;
    const m = k.match(/\^\(?\d*[+\-]|[<>]|=[^=]*?[+\-*/]|\d\s*[*/]\s*[A-Za-z(]|[A-Za-z)]\s*[*/]\s*[A-Za-z(\d]/);
    if (!m) continue;
    const i = m[0][0] === '=' ? m.index + 1 + m[0].slice(1).search(/[+\-*/]/) : m.index + m[0].search(/[+\-<>*/]/);
    const typed = k.slice(0, i) + FLIP[k[i]] + k.slice(i + 1);
    if (typed !== k && checkAnswer(q, typed).correct && !KNOWN.has(q.id)) still.push(`${q.id}: ${typed} for ${k}`);
  }
  assert.deepStrictEqual(still, []);
});

// A long answer to a many-part key used to try every way of cutting its
// words into the parts (hundreds of thousands of cuts), freezing the page
// for seconds to minutes - and, in Multiplayer, the whole room, since
// whoever runs the game grades everyone. Every key in the bank must grade
// a 24-word answer quickly, and long answers still grade right.
test('long answers to many-part keys grade quickly', () => {
  const { raw } = loadCorpus();
  const keys = raw.filter((q) => q.f !== 'MC' && ((q.a.t || '').split(/,|\band\b/i).length >= 7 || (q.a.t || '').split(';').length >= 5));
  assert.ok(keys.length > 50);
  const noise = Array.from({ length: 24 }, (_, i) => 'word' + i).join(' ');
  let slowest = 0;
  for (const q of keys) {
    const question = { question: q.q, format: 'SA', choices: null, answer: { text: q.a.t, letter: null, accept: [...(q.a.ac || []), ...(q.a.ax || [])], reject: q.a.rj || [] } };
    const start = Date.now();
    checkAnswer(question, noise);
    slowest = Math.max(slowest, Date.now() - start);
  }
  assert.ok(slowest < 1500, `slowest took ${slowest} ms`);
  const gases = 'HELIUM; NEON; ARGON; KRYPTON; XENON; RADON';
  assert.ok(isCorrect(gases, 'helium neon argon krypton xenon radon'));
  assert.ok(isCorrect(gases, 'the noble gases are helium neon argon krypton xenon radon') === false);
  const start = Date.now();
  grade(gases, 'i think it is helium and then maybe neon or argon krypton xenon and radon but not sure at all really');
  assert.ok(Date.now() - start < 1500);
});

test('items labelled with Roman numerals take numbers or numerals: "3" for "III ONLY"', () => {
  const stem = 'Identify ALL of the following statements that are true regarding photoperiodism: I. Day neutral plants also display it II. It is controlled by auxin III. Long day plants flower in summer';
  const q = (t) => ({ answer: { text: t, accept: [], reject: [] }, question: stem, format: 'SA' });
  const ok = (key, typed) => assert.ok(checkAnswer(q(key), typed).correct, `${typed} for ${key}`);
  const no = (key, typed) => assert.ok(!checkAnswer(q(key), typed).correct, `${typed} for ${key}`);
  assert.strictEqual(globalThis.SBAnswer.detectItemCount(stem), 3);
  for (const typed of ['3', 'iii', 'III', '3 only', 'iii only', 'only 3', 'three']) ok('III ONLY', typed);
  for (const typed of ['2', 'ii', '1 and 3', 'i and iii', '13', 'all', 'none']) no('III ONLY', typed);
  for (const typed of ['1 and 3', '1, 3', '13', 'i, iii', 'iii and i', '3 1']) ok('I AND III', typed);
  for (const typed of ['1', '3', 'i', '123', 'ii and iii']) no('I AND III', typed);
  for (const typed of ['all', '123', 'i, ii, iii', '1 2 3']) ok('I, II, AND III', typed);
  ok('II', '2');
  // A key in numbers takes numerals too.
  const arabic = { answer: { text: '3 ONLY', accept: [], reject: [] }, question: 'Identify all of the following that are noble gases: 1) Oxygen 2) Nitrogen 3) Neon', format: 'SA' };
  assert.ok(checkAnswer(arabic, 'iii').correct);
  assert.ok(!checkAnswer(arabic, 'ii').correct);
  // A stem numbered 1, 2, 3 is read by its numbers, whatever Roman numerals it mentions.
  assert.strictEqual(globalThis.SBAnswer.detectItemCount('Which are in group I? 1) Na 2) Mg 3) K'), 3);
  // Words that only look like numerals aren't item numbers.
  assert.strictEqual(globalThis.SBAnswer.canonicalizeList('IV FLUIDS', 4), null);
  assert.strictEqual(globalThis.SBAnswer.canonicalizeList('VITAMIN D', 4), null);
  // One "I." alone (a sentence ending in "I") isn't a list.
  assert.strictEqual(globalThis.SBAnswer.detectItemCount('What is the charge of an ion of group I. Give a number.'), null);
});

test('"all" said another way: "all" for "ALL OF THEM", "all of them" for "ALL"', () => {
  const three = 'Identify all of the following three that are true: 1) a; 2) b; 3) c';
  const four = 'Identify all of the following four that are true: 1) a; 2) b; 3) c; 4) d';
  const plain = 'Identify all of the following three gases that are noble: helium, neon, argon';
  const ok = (key, typed, question) => assert.ok(isCorrect(key, typed, { question }), `${typed} for ${key}`);
  const no = (key, typed, question) => assert.ok(!isCorrect(key, typed, { question }), `${typed} for ${key}`);
  for (const key of ['ALL', 'ALL OF THEM', 'All of the above', 'ALL THREE', '1, 2, AND 3']) {
    for (const typed of ['all', 'all of them', 'all three', 'all 3', 'all of the above', 'all of these', 'every one', '123']) ok(key, typed, three);
    for (const typed of ['all four', 'none', '1 and 2']) no(key, typed, three);
  }
  for (const key of ['ALL', 'ALL OF THEM', 'ALL 4', 'ALL (1, 2, 3, 4)']) {
    for (const typed of ['all', 'all of them', 'all four', '1234']) ok(key, typed, four);
    no(key, 'all three', four);
  }
  // Items that aren't numbered: the stem's "following three" is the count.
  for (const key of ['ALL', 'ALL OF THEM']) {
    for (const typed of ['all', 'all of them', 'all three', 'all of the above']) ok(key, typed, plain);
    no(key, 'all four', plain);
  }
  // Not every key with "all" in it, and not for a key that isn't all of them.
  no('1 AND 2', 'all', three);
  no('ALL BUT 2', 'all', three);
  no('ALL REAL NUMBERS', 'all');
  no('ALL', 'all real numbers');
  no('1: RIGHT; 2: LEFT; 3: LEFT', 'all', three);
});

test('the last word (experiment, effect, law, relation, ...) can go when the words before it say which one', () => {
  for (const [key, typed] of [
    // a name
    ['MICHELSON-MORLEY EXPERIMENT', 'michelson-morley'], ['MICHELSON-MORLEY EXPERIMENT', 'michaelson-morley'], ['Michelson Morley experiment', 'morley michelson'],
    ['DOPPLER EFFECT', 'doppler'], ['THE DOPPLER EFFECT', 'doppler'], ['KREBS CYCLE', 'krebs'], ['HALL EFFECT', 'hall'],
    ["HOOKE'S LAW", "hooke's"], ["HOOKE'S LAW", 'hookes'], ["HOOKE'S LAW", 'hooke'], ["HESS'S LAW", 'hess'], ["ORE'S THEOREM", 'ores'],
    ['NERNST EQUATION', 'nernst'], ["HUND'S RULE", 'hunds'], ['HABER-BOSCH PROCESS', 'haber bosch'], ["NEWTON'S FIRST LAW", "newton's first"],
    ["TORRICELLI'S THEOREM (OR LAW)", 'torricelli'], ['DE BROGLIE RELATION', 'de broglie'], ['CHANDRASEKHAR LIMIT', 'chandrasekhar'], ['FERMI PARADOX', 'fermi'],
    ['SCHRÖDINGER EQUATION', 'schrodinger'], ['HÜCKEL’S RULE', 'huckels'], ["LE CHÂTELIER'S PRINCIPLE", 'le chatelier'],
    // two words or more
    ['PAULI EXCLUSION PRINCIPLE', 'pauli exclusion'], ['QUANTUM HALL EFFECT', 'quantum hall'], ['MILLIKAN OIL DROP EXPERIMENT', 'millikan oil drop'],
    ['IDEAL GAS LAW', 'ideal gas'], ['DOUBLE SLIT EXPERIMENT', 'double slit'], ['CENTRAL LIMIT THEOREM', 'central limit'], ['RIGHT HAND RULE', 'right hand'],
    // one describing or long word
    ['PHOTOELECTRIC EFFECT', 'photoelectric'], ['GREENHOUSE EFFECT', 'greenhouse'], ['PYTHAGOREAN THEOREM', 'pythagorean'], ['UNCERTAINTY PRINCIPLE', 'uncertainty'],
    ['NEBULAR HYPOTHESIS', 'nebular'], ['INDUCTIVE EFFECT', 'inductive'],
    ['DOPPLER EFFECT; RED SHIFT', 'doppler, red shift'],
  ]) assert.ok(isCorrect(key, typed), `${typed} for ${key}`);
  for (const [key, typed] of [
    // what's left has to be all there, and right
    ['CITRIC ACID CYCLE', 'citric acid'], // the acid, not the cycle (since December 23, 2026)
    ['MICHELSON-MORLEY EXPERIMENT', 'michelson'], ['MICHELSON-MORLEY EXPERIMENT', 'experiment'], ['PAULI EXCLUSION PRINCIPLE', 'pauli'],
    ['PAULI EXCLUSION PRINCIPLE', 'exclusion'], ['KREBS CYCLE', 'calvin'],
    // a short everyday noun or a substance is another answer by itself
    ['ROCK CYCLE', 'rock'], ['SKIN EFFECT', 'skin'], ['CELL CYCLE', 'cell'], ['CARBON CYCLE', 'carbon'], ['WATER CYCLE', 'water'], ['PHOSPHORUS CYCLE', 'phosphorus'],
    ['CONTACT PROCESS', 'contact'], ['FOUNDER EFFECT', 'founder'], ['OCTET RULE', 'octet'], ['CHAIN RULE', 'chain'], ['FIRST LAW', 'first'], ['CNO CYCLE', 'cno'],
    ['CHEMICAL EQUATION', 'chemical'], ["THE OBSERVER'S EFFECT", "observer's"], ['SKIN EFFECT; RED SHIFT', 'skin, red shift'],
    // other last words stay, and so does one inside the key
    ['CARBON DIOXIDE', 'carbon'], ['WHITE DWARF', 'white'], ['LAW OF CONSERVATION OF MASS', 'conservation of mass'], ['FIRST LAW OF THERMODYNAMICS', 'first'],
    ['2 METERS PER CYCLE', '2 meters per'], ['S PROCESS', 's'],
  ]) assert.ok(!isCorrect(key, typed), `${typed} for ${key}`);
  assert.strictEqual(grade('MICHELSON-MORLEY EXPERIMENT', 'mickelson morley').close, true);
  assert.ok(!isCorrect('DOPPLER EFFECT', 'doppler', { reject: ['DOPPLER'] }));
  assert.ok(isCorrect('SCHRÖDINGER EQUATION', 'schrodinger equation'));
  assert.ok(isCorrect('MOSSBAUER EFFECT', 'mössbauer effect'));
});

test('possessives are the same word; a British spelling is the American one', () => {
  for (const [key, typed] of [["HOOKE'S LAW", 'hookes law'], ["HOOKE'S LAW", 'hooke law'], ["EARTH'S CORE", 'earth core'], ["HUYGENS' PRINCIPLE", 'huygens principle'],
    ['MICHELSON', 'michaelson']]) {
    assert.ok(isCorrect(key, typed), `${typed} for ${key}`);
    assert.ok(isCorrect(typed.toUpperCase(), key.toLowerCase()), `${key} for ${typed}`);
  }
  for (const [key, typed] of [['COLOR', 'colour'], ['HEMOGLOBIN', 'haemoglobin'], ['ALUMINUM', 'aluminium'], ['ESTROGEN', 'oestrogen']]) {
    assert.ok(isCorrect(key, typed), `${typed} for ${key}`);
  }
  for (const [key, typed] of [['SULFUR', 'sulphur'], ['FIBER', 'fibre'], ['sulphur', 'sulfur']]) assert.ok(isCorrect(key, typed), `${typed} for ${key}`);
  for (const [key, typed] of [['LESS', 'loess'], ['AEROBIC', 'anaerobic'], ['ALKANE', 'alkene']]) assert.ok(!isCorrect(key, typed), `${typed} for ${key}`);
});

test('"the other one" is the one item left in an ordering the question lists', () => {
  const waves = 'Arrange the following 3 types of seismic waves from the FIRST to arrive at a seismic recording station to the LAST from a given earthquake: S-wave; L-wave; P-wave';
  const key = 'P-WAVE; S-WAVE; L-WAVE';
  for (const typed of ['p wave s wave other one', 'p wave, s wave, the other one', 'p-wave; s-wave; the last one', 'p wave s wave other',
    'p wave, s wave, the remaining one', 'p wave other one l wave', 'other one s wave l wave']) {
    assert.ok(isCorrect(key, typed, { question: waves }), typed);
  }
  // The rest must be right and in place, and only one item can be left.
  for (const typed of ['s wave p wave other one', 'p wave other one', 'other one other one l wave', 'other one', 'the other one and the last one and l wave']) {
    assert.ok(!isCorrect(key, typed, { question: waves }), typed);
  }
  // Not when the question doesn't list the things (it would be a guess) ...
  assert.ok(!isCorrect(key, 'p wave s wave other one', { question: 'Name the three types of seismic waves in order of arrival.' }));
  // ... or isn't an ordering (the other one of four isn't one thing).
  assert.ok(!isCorrect('HELIUM; NEON', 'helium and the other one', { question: 'Which two of the following four are noble gases: helium, oxygen, neon, iron' }));
  // Numbered items, by number or by name; and a comma-list key.
  const rank = 'Rank the following three from smallest to largest: 1) Sun; 2) Moon; 3) Earth';
  for (const typed of ['2, 3, other one', '2 3 the last one', 'moon, earth, the other one', '2, other one, 1']) assert.ok(isCorrect('2, 3, 1', typed, { question: rank }), typed);
  for (const typed of ['3, 2, other one', 'other one', '2, other one']) assert.ok(!isCorrect('2, 3, 1', typed, { question: rank }), typed);
  assert.ok(isCorrect('LEAD, PHOSPHORUS, HYDROGEN, CALCIUM', 'lead, phosphorus, hydrogen, the other one',
    { question: 'Organize the following elements from oldest date of discovery, to most recent: Calcium, Phosphorus, Hydrogen, Lead' }));
});

test('"the other one" works with no commas, by name or number (TJSBT 2025 DE 2 bonus 21)', () => {
  const q = 'By name or number, arrange the following 3 dwarf planets in order of increasing distance from the Sun: 1. Ceres 2. Eris 3. Pluto';
  for (const typed of ['ceres pluto other one', 'ceres pluto the other one', 'ceres, pluto, other one', 'ceres other one eris', 'other one pluto eris',
    '1 3 other one', '13 other one', '1 other one 2', 'ceres then pluto then the last one', 'ceres pluto and the other one']) {
    assert.ok(isCorrect('1, 3, 2', typed, { question: q }), typed);
  }
  // The phrase stands where it is said: Ceres, Eris, Pluto is the wrong order.
  for (const typed of ['ceres other one pluto', 'ceres eris other one', 'ceres other one', 'other one']) {
    assert.ok(!isCorrect('1, 3, 2', typed, { question: q }), typed);
  }
});

test('one item of a list: its number or name, with or without "only"', () => {
  const q = 'Identify all of the following three cell junctions that allow ions to pass between cells: 1) Gap junctions 2) Tight junctions 3) Desmosomes';
  for (const key of ['1', '1 ONLY', 'GAP JUNCTIONS', 'GAP JUNCTIONS ONLY']) {
    for (const typed of ['1', '1 only', 'only 1', 'just 1', 'gap junctions', 'gap junctions only', 'only gap junctions', 'just gap junctions', '1) gap junctions', '1 gap junctions only']) {
      assert.ok(isCorrect(key, typed, { question: q }), `${typed} for ${key}`);
    }
    for (const typed of ['2', '2 only', 'tight junctions only', '1 and 2', 'gap junctions and desmosomes', '2 gap junctions']) {
      assert.ok(!isCorrect(key, typed, { question: q }), `${typed} for ${key}`);
    }
  }
  // A whole name before its words: "Paschen series" is item 2, not 2 and 1.
  const series = 'Identify all of the following three transition series that emit infrared photons 1) Balmer series 2) Paschen series 3) Lyman Series';
  assert.ok(isCorrect('2 only', 'Paschen series', { question: series }));
  assert.ok(!isCorrect('1 and 2', 'Paschen series', { question: series }));
  // Without a list, too.
  assert.ok(isCorrect('GAP JUNCTIONS', 'gap junctions only'));
  assert.ok(isCorrect('SN2 only', 'SN2'));
  assert.ok(!isCorrect('GAP JUNCTIONS', 'tight junctions only'));
});

test('Moho and Mohorovičić discontinuity are the same answer', () => {
  for (const key of ['MOHOROVICIC DISCONTINUITY', 'MOHOROVIČIĆ DISCONTINUITY', 'MOHO', 'MOHO DISCONTINUITY', 'MOHOROVICIC']) {
    for (const typed of ['moho', 'Moho discontinuity', 'mohorovicic', 'mohorovicic discontinuity']) assert.ok(isCorrect(key, typed), `${typed} for ${key}`);
    assert.ok(!isCorrect(key, 'conrad discontinuity'));
  }
  assert.ok(!isCorrect('MOHOROVICIC DISCONTINUITY', 'moho', { reject: ['MOHO'] }));
});

test('units the question asks for may be typed or left out', () => {
  const q = 'To two significant figures and in moles per liter, what is the molarity of Travis\u2019 solution?';
  for (const typed of ['10', '10 M', '10 mol/L', '10 moles per liter', '10 molar']) assert.ok(isCorrect('10', typed, { question: q }), typed);
  for (const typed of ['11 M', '10 grams', '10 m/s']) assert.ok(!isCorrect('10', typed, { question: q }), typed);
  const speed = 'In meters per second, how fast is the cart moving?';
  assert.ok(isCorrect('4.5', '4.5 m/s', { question: speed }));
  assert.ok(isCorrect('4.5', '4.5 meters per second', { question: speed }));
  assert.ok(!isCorrect('4.5', '4.5 km/s', { question: speed }));
  // Units the question never named are not waved through.
  assert.ok(!isCorrect('4.5', '4.5 m/s', { question: 'How fast is the cart moving?' }));
});

test('the word the question asks by may be said or left out', () => {
  const group = 'What functional group is the Uranium (IV) typically bound to allowing it to exist as a biomass-associated species?';
  for (const typed of ['phosphate', 'phosphate group', 'phosphates']) assert.ok(isCorrect('PHOSPHATE GROUP', typed, { question: group }), typed);
  assert.ok(!isCorrect('PHOSPHATE GROUP', 'sulfate', { question: group }));
  assert.ok(!isCorrect('PHOSPHATE GROUP', 'group', { question: group }));
  const particle = 'What type of nuclear particle is emanated from the first radioactive decay step of uranium-238?';
  for (const typed of ['alpha', 'alpha particle', 'alpha particles']) assert.ok(isCorrect('ALPHA', typed, { question: particle }), typed);
  assert.ok(!isCorrect('ALPHA', 'beta particle', { question: particle }));
  // Only the question's own word: "decay" isn't what was asked for.
  assert.ok(!isCorrect('ALPHA', 'alpha decay', { question: particle }));
  assert.ok(!isCorrect('ALPHA', 'alpha particle', { question: particle, reject: ['ALPHA PARTICLE'] }));
});

test('pi straight after its number, and Avogadro\u2019s number or constant', () => {
  for (const typed of ['24pi', '24 pi', '24π', '24*pi']) assert.ok(isCorrect('24π', typed), typed);
  assert.ok(isCorrect('2π/3', '2pi/3'));
  assert.ok(!isCorrect('24π', '42pi'));
  for (const key of ['AVOGADRO\u2019S CONSTANT', "Avogadro's number"]) {
    for (const typed of ['avogadros number', "avogadro's constant", 'avogadro number', 'avogadros constant']) assert.ok(isCorrect(key, typed), `${typed} for ${key}`);
  }
  assert.ok(!isCorrect("Avogadro's law", 'avogadros number'));
});

test('"respectively" with a key that labels its items: the order asked for, labels optional', () => {
  const q = 'What are the cathode and anode, respectively, of a Zinc-Carbon cell?';
  const key = 'Zinc anode, Manganese dioxide cathode';
  for (const typed of ['manganese dioxide and zinc', 'manganese dioxide, zinc', 'manganese dioxide cathode, zinc anode', 'zinc anode, manganese dioxide cathode']) {
    assert.ok(isCorrect(key, typed, { question: q }), typed);
  }
  for (const typed of ['zinc and manganese dioxide', 'zinc cathode, manganese dioxide anode', 'manganese dioxide']) {
    assert.ok(!isCorrect(key, typed, { question: q }), typed);
  }
});

test('a key that listed synonyms takes each one: "bog" for BOG (also accept QUAGMIRE, MIRE)', () => {
  const { questions } = loadCorpus();
  const byId = new Map(questions.map((q) => [q.id, q]));
  const bog = byId.get(115053);
  assert.strictEqual(bog.answer.text, 'BOG');
  assert.deepStrictEqual(bog.answer.acceptShown, ['QUAGMIRE', 'MIRE']);
  for (const typed of ['bog', 'quagmire', 'mire']) assert.ok(checkAnswer(bog, typed).correct, typed);
  for (const [id, typed] of [[98657, 'stapes'], [98657, 'stirrup'], [104564, 'coenzyme q'], [98777, 'concave'], [114551, 'ram']]) {
    assert.ok(checkAnswer(byId.get(id), typed).correct, `${typed} for question ${id}`);
  }
  // The ordering the "other one" report came from.
  assert.ok(checkAnswer(byId.get(75346), 'p wave s wave other one').correct);
});

test('what a keyboard has: slash fractions, Greek letters by name, x for a times sign', () => {
  for (const [key, typed] of [
    ['½', '1/2'], ['½', '0.5'], ['1/2', '½'], ['2½', '2 1/2'], ['5 ⅔', '5 2/3'], ['¼ F', '1/4 F'], ['⅔mr^2', '2/3 mr^2'], ['½ OHM', '1/2 ohm'],
    ['sin θ', 'sin theta'], ['Rω^2', 'R omega^2'], ['ΔH', 'delta H'], ['2 sec θ', '2 sec theta'], ['λ/2', 'lambda/2'], ['ℏ/2', 'hbar/2'],
    ['(-∞, -4)', '(-infinity, -4)'], ['σ BOND', 'sigma bond'], ['α PARTICLE', 'alpha particle'], ['μ', 'mu'],
    ['67 × 101', '67 x 101'], ['2×2×3', '2x2x3'], ['50 × √3', '50 x √3'],
  ]) assert.ok(isCorrect(key, typed), `${typed} for ${key}`);
  // The symbol is part of the answer: it used to be dropped, so these passed.
  for (const [key, typed] of [['sin θ', 'sin'], ['5 ⅔', '5'], ['½ OHM', 'ohm'], ['ρ = 6', '= 6'], ['(-∞, -4)', '-4)'], ['ΔH', 'h'], ['4x', '4']]) {
    assert.ok(!isCorrect(key, typed), `${typed} for ${key}`);
  }
  // A fraction is one number, never a list of two.
  const list = { question: 'Identify all of the following three that are true: 1) a; 2) b; 3) c' };
  assert.ok(!isCorrect('1/2', '1 and 2'));
  assert.ok(!isCorrect('1/2', '1, 2'));
  assert.ok(!isCorrect('½', '1 2'));
  assert.ok(!isCorrect('1 AND 2', '1/2', list));
  assert.ok(isCorrect('1 AND 2', '1, 2', list));
  assert.ok(isCorrect('1 / 2', '1/2'));
  // A slash inside a longer expression is still just punctuation.
  assert.ok(isCorrect('x^2/2', '(x^2)/2'));
  assert.ok(isCorrect('(a + b)/2', '(a+b) / 2'));
  assert.ok(isCorrect('(1/2)mv^2', '1/2 mv^2'));
});

test('part numbers alone are not the parts: "1, 2" for "1) HALITE; 2) LISTRIC FAULT"', () => {
  const key = '1) HALITE; 2) LISTRIC FAULT';
  for (const typed of ['1, 2', '1/2', '1; 2', '1 and 2']) assert.ok(!isCorrect(key, typed), typed);
  for (const typed of ['halite, listric fault', '1) halite 2) listric fault', 'halite; listric fault']) assert.ok(isCorrect(key, typed), typed);
  // Parts that are numbers still take the bare numbers.
  assert.ok(isCorrect('1) 5 METERS; 2) 7 SECONDS', '5, 7'));
  assert.ok(isCorrect('1) 5; 2) 7', '5, 7'));
});

test('a sign on a particle or letter name reads the same as a word or a symbol', () => {
  const q = { question: 'What gauge boson mediates beta-minus decay?' };
  for (const [key, typed] of [
    ['W MINUS BOSON', 'W- boson'], ['W MINUS BOSON', 'W^- boson'], ['W MINUS BOSON', 'W⁻ boson'], ['W MINUS BOSON', 'W-minus boson'],
    ['W- BOSON', 'W minus boson'], ['W PLUS', 'W+'], ['PI MINUS', 'π-'], ['PI MINUS', 'pi-'],
    ['BETA MINUS DECAY', 'beta- decay'], ['BETA PLUS', 'β+'], ['Beta-minus', 'beta minus'],
  ]) assert.ok(isCorrect(key, typed, q), `${typed} for ${key}`);
  for (const [key, typed] of [
    ['W MINUS BOSON', 'W+ boson'], ['W MINUS BOSON', 'W plus boson'], ['BETA PLUS', 'beta-'], ['W- BOSON', 'W plus boson'],
    ['x minus one', 'x+1'], ['X MINUS 2', 'x+2'],
  ]) assert.ok(!isCorrect(key, typed, q), `${typed} for ${key}`);
});

test('a charge left out is wrong unless the question makes it plain or says it is not needed', () => {
  // Nothing in the question says the charge can go.
  for (const [key, typed, question] of [
    ['OH^-', 'OH', 'The Arrhenius definition of a base states that a base dissociates to form what ion?'],
    ['W MINUS BOSON', 'W boson', 'What gauge boson mediates beta-minus decay?'],
    ['BETA MINUS DECAY', 'beta decay', 'What decay converts a neutron into a proton?'],
    ['B(OH)4^-', 'B(OH)4', 'Give the molecular formula of the conjugate base of boric acid.'],
    ['K^+', 'K', 'What ion mainly triggers guard cell turgor pressure change?'],
    // The question asks for the charge.
    ['ClO3^-', 'ClO3', 'What is the chemical formula, including charge, for the chlorate anion?'],
    ['SiO4; 4^-', 'SiO4; 4', 'What is the empirical formula and charge of the silicon-oxygen tetrahedron?'],
  ]) {
    const r = grade(key, typed, { question });
    assert.ok(!r.correct && r.chargeMissing && r.close, `${typed} for ${key}`);
  }
  // The question names the sign, or says the charge isn't needed; or the
  // packet accepts the answer without it.
  for (const [key, typed, question, accept] of [
    ['OH^-', 'OH', 'The ions Fe^(2+), Cr^(3+) and Ni^(2+) all precipitate a green solid when reacting with what anion?'],
    ['NA+ AND K+', 'Na and K', 'Which two cations are responsible for action potentials?'],
    ['W+ BOSON', 'W boson', 'What boson has a positive charge and mediates the weak force?'],
    ['H3O^(+)', 'H3O', 'What specific positively charged product is formed?'],
    ['OH^-', 'OH', 'Give its formula. The charge is not required.'],
    ['NO3^-', 'NO3', 'Ignoring charge, what is the formula of the nitrate ion?'],
    ['W- BOSON', 'W boson', 'What particle does the neutron emit?', ['W BOSON']],
  ]) assert.ok(isCorrect(key, typed, { question, accept }), `${typed} for ${key}`);
  // Writing the charge, or another form of it, is right as before.
  assert.ok(isCorrect('OH^-', 'OH-', { question: 'Q?' }));
  assert.ok(isCorrect('Fe^(2+)', 'Fe2+', { question: 'Q?' }));
});

test('the same math typed another way passes: pi, sqrt, **, superscripts, implicit products, equation forms', () => {
  for (const [key, typed, q] of [
    ['π^2/6', 'pi^2/6'], ['π^2/6', 'pi²/6'], ['π^2/6', '(pi^2)/6'], ['π^2/6', 'pi*pi/6'],
    ['e^7 √π', 'sqrt(pi)e^7'], ['e^7 √π', 'e^7 sqrt(pi)'], ['√3/2', '(sqrt 3)/2'], ['√3/2', 'sqrt3/2'],
    ['x^2', 'x**2'], ['18^9', '18⁹'], ['5 × 10^14', '5 × 10**14'], ['(1/3)πr^2h', '(1/3)pir^2h'],
    ['y = (7/5)x − 26/5', 'y=1.4x-5.2'], ['y = (7/5)x − 26/5', 'y = 7x/5 - 26/5'], ['y = 2x + 3', '2x+3'], ['y = 2x + 3', '2x - y + 3 = 0'],
    ['r = I/(pt)', 'I/pt'], ['12/13 + (5/13)i', '(12+5i)/13'], ['12/13 + (5/13)i', '12/13+5i/13'],
    ['(1/n)x^((1 − n)/n)', 'x^(1/n)/(n x)'], ['x = -2', '-2'], ['16ε0', '16 epsilon0'], ['2/ε0', '2/epsilon_0'],
    ['√42/3', 'sqrt(42)/3', 'Give your answer in simplest radical form.'],
    ['50%', '50 percent'],
  ]) assert.ok(isCorrect(key, typed, { question: q || 'Q?' }), `${typed} for ${key}`);
});

test('equal value is not enough when the typed answer works the question out, changes a form or approximates', () => {
  for (const [key, typed, q] of [
    ['380', '692-312', 'Evaluate 692 - 312.'],
    ['14', '(1+sqrt2)^3+(1-sqrt2)^3', 'Evaluate (1+√2)^3+(1−√2)^3.'],
    ['x^2 + 4x + 4', '(x+2)^2', 'Expand (x + 2)^2.'],
    ['(x − 2)(x + 2)', 'x^2-4', 'Factor x^2 − 4.'],
    ['5√2', '√50', 'Simplify √50.'],
    ['√3', 'tan(pi/3)', 'What is the exact value of tan(π/3)?'],
    ['3/28', '15/140', 'Multiply.'],
    ['e^7 √π', 'e^7*1.7724538509', 'Q?'],
    ['16ε0', '26ε0', 'Q?'], ['1.0 × 10^-14', '2.0 × 10^-14', 'Q?'], ['300 μ0', '400 μ0', 'Q?'],
    ['i', '1 only', 'What is the sum of i^(5k)?'],
    ['x^2 + C', 'x^2', 'Integrate 2x.'],
  ]) assert.ok(!isCorrect(key, typed, { question: q }), `${typed} for ${key}`);
});

test('an interval keeps its brackets; a vector or point may use any', () => {
  assert.ok(!isCorrect('[-π/2, π/2]', '(-pi/2, pi/2)', { question: 'What is the range of arcsin x?' }));
  assert.ok(isCorrect('[-π/2, π/2]', '[-pi/2, pi/2]', { question: 'What is the range of arcsin x?' }));
  for (const typed of ['(1/9, 4/9, 8/9)', '<1/9, 4/9, 8/9>', '1/9, 4/9, 8/9']) {
    assert.ok(isCorrect('[1/9, 4/9, 8/9]', typed, { question: 'What is the normalized vector of [1, 4, 8]?' }), typed);
  }
});

test('roman and arabic item numbers, and a numbered key answered in order without its numbers', () => {
  const q3 = 'Which of the following are true? I. a II. b III. c';
  for (const [key, typed] of [['I AND III', '1 and 3'], ['III', '3'], ['II ONLY', '2 only'], ['I, III, II', '1, 3, 2'], ['1, 3', 'I, III']]) {
    assert.ok(isCorrect(key, typed, { question: q3 }), `${typed} for ${key}`);
  }
  const q = 'Match each of the following features with their respective planets: 1) Gula Mons; 2) Valles Marineris; 3) Caloris Basin.';
  for (const typed of ['venus, mars, mercury', 'venus mars mercury', '1 venus 2 mars 3 mercury']) {
    assert.ok(isCorrect('1 VENUS, 2 MARS, 3 MERCURY', typed, { question: q }), typed);
  }
  assert.ok(!isCorrect('1 VENUS, 2 MARS, 3 MERCURY', 'mars, venus, mercury', { question: q }));
  // each number run into its answer, as a player types fast (ESBOT 2's
  // Fourier-series matching bonus, keyed 1) Y; 2) W; 3) X)
  const qm = 'Which sets of Fourier coefficients match with functions 1, 2, and 3, respectively?';
  for (const typed of ['1y 2w 3x', '1y, 2w, 3x', '1y2w3x', '1Y 2W 3X.']) {
    assert.ok(isCorrect('1) Y; 2) W; 3) X', typed, { question: qm }), typed);
  }
  for (const typed of ['1y 2x 3w', '1w 2y 3x', '1y 2w', '1y 2w 3x 4z']) {
    assert.ok(!isCorrect('1) Y; 2) W; 3) X', typed, { question: qm }), typed);
  }
  assert.ok(isCorrect('1 VENUS, 2 MARS, 3 MERCURY', '1venus 2mars 3mercury', { question: q }));
  assert.ok(!isCorrect('1 VENUS, 2 MARS, 3 MERCURY', '1mars 2venus 3mercury', { question: q }));
});

test('what a keyboard lacks, typed in words or letters, reads as the symbol', () => {
  for (const [key, typed] of [
    ['16ε0', '16 epsilon0'], ['16ε0', '16 epsilon naught'], ['16ε0', '16 eps_0'], ['16ε0', '16 epsilon sub 0'], ['μ0', 'mu not'], ['μ0', 'u0'],
    ['λ/2', 'lamda/2'], ['λ/2', 'lambda over 2'], ['ħ/2', 'hbar over 2'], ['∞', 'inf'], ['ω^2 r', 'omega squared r'],
    ['5 μm', '5 micrometers'], ['5 μm', '5 um'], ['5 μm', '5 microns'], ['5 μm', '5 micro meters'], ['20 μF', '20 uF'], ['5 μg', '5 mcg'],
    ['10 μs', '10 microseconds'], ['2 μA', '2 microamps'], ['2 kΩ', '2 kilohms'], ['2 kΩ', '2 kohm'], ['0.5 MΩ', '0.5 megaohms'],
    ['1.5 Å', '1.5 angstroms'], ['3 nm', '3 nanometres'],
    ['±3', '+/-3'], ['±3', 'plus or minus 3'], ['±3', '3 and -3'], ['±3', '-3, 3'],
    ['x ≤ 5', 'x less than or equal to 5'], ['x ≥ 5', 'x greater than or equal to 5'], ['x ≠ 0', 'x not equal to 0'], ['x ≠ 0', 'x != 0'],
    ['^(14)C', 'C-14'], ['^(14)C', 'carbon-14'], ['^(14)C', 'carbon 14'], ['^(14)C', '14C'], ['URANIUM-235', 'U-235'], ['^(235)U', 'uranium 235'],
    ['Fe^(3+)', 'Fe+3'], ['Fe^(3+)', 'Fe 3+'], ['SO4^(2-)', 'SO4 2-'],
    ['x^2', 'x squared'], ['x^3', 'x to the third'], ['10^5', '10 to the 5th'], ['10^5', 'ten to the fifth power'], ['e^x', 'e to the x'],
    ['3.0 × 10^8 m/s', '3.0 times 10 to the 8th m/s'], ['3.0 × 10^8 m/s', '3.0e8 m/s'],
    ['1/2', 'one half'], ['2/3', 'two thirds'], ['√2', 'root 2'], ['∛2', '2^(1/3)'], ['ln 2', 'natural log of 2'], ['ln 2', 'log base e of 2'],
    ['∫ x dx', 'integral of x dx'], ['K_sp', 'K sp'],
    ['N2 + 3H2 → 2NH3', 'N2 + 3H2 yields 2NH3'], ['N2 + 3H2 → 2NH3', 'N2 + 3 H2 --> 2 NH3'],
  ]) assert.ok(isCorrect(key, typed), `${typed} for ${key}`);
});

test('a stand-in for the wrong symbol or value is still wrong', () => {
  for (const [key, typed] of [
    ['x < 5', 'x less than or equal to 5'], ['x ≥ 5', 'x less than or equal to 5'], ['Fe^(3+)', 'Fe+2'], ['Fe^(3+)', 'Fe 2+'],
    ['^(14)C', 'carbon-12'], ['^(14)C', 'N-14'], ['5 μm', '5 nm'], ['5 μm', '5 mm'], ['1/3', 'one half'], ['10^5', '10 to the 6th'],
    ['±3', '3'], ['±3', '3 and 3'], ['x^2', 'x cubed'], ['√2', 'root 3'], ['2 kΩ', '2 ohms'], ['16ε0', '26 epsilon naught'],
  ]) assert.ok(!isCorrect(key, typed), `${typed} for ${key}`);
});

test('capitals that change the answer: genotypes and really ambiguous formulas are Close; unambiguous lower case and milli/mega pass', () => {
  const g = { question: 'Name the genotype of a heterozygous individual.' };
  const closeOnly = (key, typed, extra) => { const r = grade(key, typed, extra); return !r.correct && r.close; };
  for (const typed of ['AA', 'aa']) assert.ok(closeOnly('Aa', typed, g), typed);
  for (const typed of ['Aa', 'aA']) assert.ok(isCorrect('Aa', typed, g), typed);
  assert.ok(isCorrect('AaBb', 'BbAa', g));
  assert.ok(closeOnly('AaBb', 'aabb', g));
  assert.ok(closeOnly('ii', 'II', { question: 'Name the genotype for type O blood.' }));
  assert.ok(closeOnly('CO', 'Co', { question: 'What gas forms in incomplete combustion of carbon?' }));
  assert.ok(isCorrect('CO', 'co', { question: 'What gas forms in incomplete combustion of carbon?' }));
  assert.ok(closeOnly('Co', 'CO', { question: 'What element is in vitamin B12?' }));
  assert.ok(isCorrect('NaCl', 'nacl'));
  assert.ok(isCorrect('SI O2', 'SiO2'));
  // Milli and mega aren't told apart by case (November 22, 2026): players type units in any case.
  for (const [key, typed] of [['10 MW', '10 mW'], ['10 MW', '10 mw'], ['61 mV', '61 MV']]) assert.ok(isCorrect(key, typed), typed);
  // Lower case is fine when it can only mean the key; "co" for Co (or CO) is really two things.
  for (const [key, typed] of [['CaCO3', 'caco3'], ['Pb', 'pb'], ['SiO2', 'sio2'], ['NaHCO3', 'nahco3'], ['KAlSi3O8', 'kalsi3o8'], ['Zn(H2PO4)2', 'zn(h2po4)2'], ['SiO4^(4-)', 'sio4^(4-)']]) assert.ok(isCorrect(key, typed), typed);
  for (const [key, typed] of [['Co', 'co'], ['Hf', 'hf']]) assert.ok(closeOnly(key, typed, { question: 'What element is it?' }), typed);
  assert.ok(isCorrect('10 MW', '10 megawatts'));
  assert.ok(!isCorrect('10 MW', '10 milliwatts'));
});

test('round 3: what a player reasonably types', () => {
  const tf = { question: 'True or false: water boils at 100 degrees Celsius at sea level.' };
  assert.ok(isCorrect('TRUE', 'T', tf)); assert.ok(!isCorrect('TRUE', 'F', tf));
  assert.ok(isCorrect('YES', 'y'));
  const ratio = { question: 'What is the ratio of the areas?' };
  for (const typed of ['1 to 2', '1/2', '1 : 2']) assert.ok(isCorrect('1:2', typed, ratio), typed);
  assert.ok(!isCorrect('1:2', '2 to 1', ratio));
  for (const typed of ['1st', '1', 'first order', '1st order']) assert.ok(isCorrect('FIRST', typed), typed);
  assert.ok(isCorrect("NEWTON'S SECOND LAW", "Newton's 2nd law"));
  assert.ok(!isCorrect('THIRD', '-3')); assert.ok(!isCorrect('3', '-3'));
  assert.ok(!isCorrect('FIRST LAW', 'first'));
  for (const typed of ['2,500,000,000 years', '2500000000 years']) assert.ok(isCorrect('2.5 BILLION YEARS', typed), typed);
  assert.ok(!isCorrect('500 MILLION YEARS', '500'));
  const el = { question: 'What element makes up most of Earth\'s core?' };
  for (const typed of ['Fe', 'fe', 'FE', 'iron']) assert.ok(isCorrect('IRON', typed, el), typed);
  assert.ok(!isCorrect('IRON', 'Ni', el));
  assert.ok(isCorrect('Na', 'sodium', { question: 'What element has the configuration 1s2 2s2 2p6 3s1?' }));
  assert.ok(!isCorrect('Na', 'sodium', { question: 'Give the symbol of the element with the configuration 1s2 2s2 2p6 3s1.' }));
  const cfg = '1s^2 2s^2 2p^6 3s^2 3p^6 4s^1 3d^5';
  for (const typed of ['[Ar] 4s1 3d5', '[Ar]3d5 4s1', '1s2 2s2 2p6 3s2 3p6 3d5 4s1']) assert.ok(isCorrect(cfg, typed, { question: 'What is the electron configuration of chromium?' }), typed);
  assert.ok(!isCorrect(cfg, '[Ar] 4s1 3d5', { question: 'What is the full electron configuration of chromium?' }));
  assert.ok(!isCorrect(cfg, '[Ar] 4s2 3d4', { question: 'What is the electron configuration of chromium?' }));
  for (const [key, typed] of [['NON-POLAR', 'nonpolar'], ['X-RAY', 'xray'], ['LIGHT-YEAR', 'lightyear']]) assert.ok(isCorrect(key, typed), typed);
  for (const [key, typed] of [['DEOXYRIBONUCLEIC ACID', 'DNA'], ['ATP', 'adenosine triphosphate'], ['MESSENGER RNA', 'mRNA'], ['POLYMERASE CHAIN REACTION', 'PCR']]) assert.ok(isCorrect(key, typed), typed);
  assert.ok(!isCorrect('RNA', 'deoxyribonucleic acid'));
  for (const typed of ['the answer is mitochondria', 'answer: mitochondria', "it's the mitochondria", 'I think it is mitochondria']) assert.ok(isCorrect('MITOCHONDRIA', typed), typed);
  assert.ok(!isCorrect('OSMIUM TETROXIDE', 'osmium', { question: 'What important metal oxide is used to oxidize alkenes?', accept: ['osmium oxide'] }));
  assert.ok(!isCorrect('2k^2', '2', { question: 'What is the area of a square inscribed in a circle of radius k?' }));
  assert.ok(!isCorrect('2n AND 4s', '2')); assert.ok(!isCorrect('1 CM X 1 CM', '1')); assert.ok(!isCorrect('4C9', '4'));
  assert.ok(isCorrect('4 m/s^2', '4', { question: 'A runner reaches 12 m/s at t = 3 s. What is the acceleration?' }));
  assert.ok(!isCorrect('2 ONLY', '-2', { question: 'Identify all of the following that are true: 1) a 2) b 3) c' }));
  assert.ok(!isCorrect('1, 3', '133', { question: 'Identify all of the following that are true: 1) a 2) b 3) c' }));
  assert.ok(!isCorrect('1 – METAMORPHIC, 2 – IGNEOUS, 3 – METAMORPHIC', '1', { question: 'Categorize each rock: 1) slate 2) granite 3) marble' }));
  assert.ok(!isCorrect('1/3, –1/3', '1 AND 3', { accept: ['±1/3'] }));
  assert.ok(!isCorrect('5 METERS PER SECOND SQUARED', '5 AMPS', { accept: ['5'] }));
  assert.ok(!isCorrect('MITOCHONDRIA', 'x'.repeat(600)));
});

test('multiple choice takes the letter however it is marked, or the letter with its choice', () => {
  const q = { question: 'Q?', format: 'MC', choices: { W: 'Proton', X: 'Neutron', Y: 'Electron', Z: 'Photon' },
    answer: { text: 'Electron', letter: 'Y', accept: [], reject: [] } };
  for (const typed of ['(Y)', 'y.', 'Y!', '[y]', 'y electron', 'choice Y', 'option y', 'answer: y']) assert.ok(checkAnswer(q, typed).correct, typed);
  for (const typed of ['x electron', 'y proton', '(X)', 'electrons']) assert.ok(!checkAnswer(q, typed).correct, typed);
});

test('multiple choice: a choice\'s text passes only for its own choice, however close the others read', () => {
  const mc = (choices, letter) => ({ question: 'Which?', format: 'MC', choices, answer: { text: choices[letter], letter, accept: [], reject: [] } });
  const ok = (q, typed) => checkAnswer(q, typed).correct;
  // choices that normalize() alone can't tell apart
  const roots = mc({ W: 'F/2', X: 'F/√2', Y: 'F √2', Z: '2 F' }, 'X');
  assert.ok(ok(roots, 'F/√2') && ok(roots, 'f/√2') && ok(roots, 'X'));
  assert.ok(ok(roots, 'F/sqrt2') && ok(roots, 'f/sqrt(2)') && !ok(roots, 'F sqrt2')); // √ as a keyboard types it, the slash kept
  assert.ok(!ok(roots, 'F √2') && !ok(roots, 'F/2'));
  const geno = mc({ W: 'BB', X: 'bB', Y: 'Bb', Z: 'bb' }, 'W');
  assert.ok(ok(geno, 'BB'));
  for (const t of ['bB', 'Bb', 'bb']) assert.ok(!ok(geno, t), t);
  for (const [choices, letter, wrongText] of [
    [{ W: 'σ2p', X: 'π2p', Y: 'σ*2p', Z: 'π*2p' }, 'Y', 'σ2p'],
    [{ W: 'O2^(2-)', X: 'O2', Y: 'O2^-', Z: 'O2^+' }, 'Z', 'O2'],
    [{ W: 'x < 6', X: 'x = 6', Y: 'x ≤ 6', Z: 'x > 6' }, 'Z', 'x = 6'],
    [{ W: 'cos(x)', X: '-cos(x)', Y: 'sin(x)', Z: '-sin(x)' }, 'X', 'cos(x)'],
    [{ W: '(–10, 5]', X: '[–10, 5)', Y: '[–10, 5]', Z: '(–10, 5)' }, 'X', '(–10, 5]'],
    [{ W: 'T^(λmax)', X: 'λmax/T', Y: 'T/λmax', Z: 'Tλmax' }, 'Z', 'T^(λmax)'],
  ]) {
    const q = mc(choices, letter);
    assert.ok(ok(q, choices[letter]), choices[letter]);
    assert.ok(!ok(q, wrongText), `${wrongText} for ${choices[letter]}`);
  }
  // a choice printed twice in the packet is still the wrong choice
  const twice = mc({ W: 'yaw', X: 'stall', Y: 'roll', Z: 'stall' }, 'Y');
  assert.ok(ok(twice, 'roll') && !ok(twice, 'stall'));
  // "minus"/"plus" and ½ in a choice are typed as printed
  const beta = mc({ W: 'Alpha decay', X: 'Electron capture', Y: 'Beta-plus decay', Z: 'Beta-minus decay' }, 'Z');
  assert.ok(ok(beta, 'Beta-minus decay') && ok(beta, 'beta minus decay') && ok(beta, 'z beta-minus decay'));
  assert.ok(!ok(beta, 'Beta-plus decay') && !ok(beta, 'beta plus decay'));
  // and only as printed: the sign written as a symbol, or left off, is not the choice
  for (const t of ['beta- decay', 'beta decay', 'β- decay']) assert.ok(!ok(beta, t), t);
  const lone = mc({ W: 'Alpha decay', X: 'Electron capture', Y: 'Gamma decay', Z: 'Beta-minus decay' }, 'Z');
  assert.ok(ok(lone, 'beta-minus decay') && !ok(lone, 'beta decay') && !ok(lone, 'beta- decay'));
  const half = mc({ W: '½', X: '¼', Y: '2', Z: '4' }, 'W');
  assert.ok(ok(half, '½') && ok(half, '1/2') && !ok(half, '1/4'));
});

test('a last letter A is part of the name, not the article', () => {
  for (const [key, typed] of [['VITAMIN A', 'vitamin'], ['COENZYME A', 'coenzyme'], ['TYPE A', 'type'],
    ['CHLOROPHYLL A', 'chlorophyll'], ['0.5 TIMES THE CONCENTRATION OF A', '0.5 times the concentration of'], ['LEAD', 'lead a']]) {
    assert.ok(!isCorrect(key, typed), `${typed} for ${key}`);
  }
  for (const [key, typed] of [['VITAMIN A', 'vitamin a'], ['COENZYME A', 'coenzyme a'], ['A PROTON', 'proton'], ['5 A', '5 amperes']]) {
    assert.ok(isCorrect(key, typed), `${typed} for ${key}`);
  }
});

test('a changed digit is a different number, not a typo', () => {
  for (const [key, typed] of [['24500', '24501'], ['65536', '65537'], ['0.064', '0.065'], ['12.75', '12.7'], ['12.75', '13.75'], ['146097', '146098']]) {
    const r = grade(key, typed);
    assert.ok(!r.correct && !r.close, `${typed} for ${key}`);
  }
  assert.ok(grade('DEUTEROSTOMES', 'deuterosomes').close);
});

test('respectively: an accept or a word the question asks by does not undo the order', () => {
  const meth = { question: 'What are the names for the two processes that, respectively, inhibit and promote gene expression?', accept: ['METHYLATION; ACETYLATION'] };
  assert.ok(isCorrect('METHYLATION AND ACETYLATION', 'methylation and acetylation', meth));
  assert.ok(!isCorrect('METHYLATION AND ACETYLATION', 'acetylation and methylation', meth));
  const hj = { question: 'In the Hjulstrom curve, what particle type is deposited the most easily, and what physical drag law is based on small spherical particles falling through a fluid, respectively?' };
  assert.ok(isCorrect('Sand, Stokes drag', 'sand, stokes drag', hj));
  assert.ok(!isCorrect('Sand, Stokes drag', 'stokes drag, sand', hj));
  const zinc = { question: 'What are the chemical compounds used as the anode and cathode, respectively, of a standard alkaline AA battery?', accept: ['ZINC AND MANGANESE OXIDE'] };
  assert.ok(isCorrect('ANODE: ZINC; CATHODE: MANGANESE OXIDE', 'zinc and manganese oxide', zinc));
  assert.ok(!isCorrect('ANODE: ZINC; CATHODE: MANGANESE OXIDE', 'manganese oxide and zinc', zinc));
  // items that each carry the question's own word for them can come in any order, typed whole
  const nao = { question: 'The NAO is an oscillation due to changes in strength of what low and high pressure systems, respectively?' };
  assert.ok(isCorrect('ICELANDIC LOW, AZORES HIGH', 'azores high, icelandic low', nao));
  assert.ok(!isCorrect('ICELANDIC LOW, AZORES HIGH', 'azores, icelandic', nao));
  const redox = { question: 'In the reaction of selenous acid and iodide, what elements are reduced and what are oxidized, respectively?' };
  assert.ok(isCorrect('Selenium is reduced, Iodine is oxidized', 'iodine is oxidized and selenium is reduced', redox));
  assert.ok(!isCorrect('Selenium is reduced, Iodine is oxidized', 'iodine is reduced, selenium is oxidized', redox));
});

test('an order or range note in the accept list is read, never taken as an answer', () => {
  const rods = { question: 'What are the two types of photoreceptors in the retina?', accept: ['in any order'] };
  assert.ok(!isCorrect('Cones and Rods', 'in any order', rods));
  assert.ok(isCorrect('Cones and Rods', 'rods and cones', rods));
  const ranks = { question: 'Order the following categories from most general to most specific: Species, Family, Genus, Order, Class', accept: ['in that order'] };
  assert.ok(!isCorrect('CLASS, ORDER, FAMILY, GENUS, SPECIES', 'in that order', ranks));
  assert.ok(isCorrect('CLASS, ORDER, FAMILY, GENUS, SPECIES', 'class, order, family, genus, species', ranks));
  assert.ok(!isCorrect('CLASS, ORDER, FAMILY, GENUS, SPECIES', 'species, genus, family, order, class', ranks));
  // "in that order" holds a list to its order even where the stem doesn't say so
  const zinc = { question: 'What metals are used in a battery?', accept: ['in that order'] };
  assert.ok(!isCorrect('ZINC AND COPPER', 'copper and zinc', zinc) && isCorrect('ZINC AND COPPER', 'zinc and copper', zinc));
  for (const [key, note] of [['90', 'ANYTHING BETWEEN 90 AND 95'], ['Bronze', 'Anything metallic'], ['Basal slip', 'anything with “basal”'],
    ['80', 'ANY VALUE FROM 70 TO 90'], ['850', 'ANY VALUE BETWEEN 800-870'], ['66 DEGREES, 32 MINUTES NORTH', 'ACCEPT ANSWERS WITHIN 5 MINUTES']]) {
    assert.ok(!isCorrect(key, note, { accept: [note] }), note);
    assert.ok(isCorrect(key, key.toLowerCase(), { accept: [note] }), key);
  }
  // a "name any N" key and a class named as the answer are answers, not notes
  for (const x of ['ANY 2 OF: EARTH, TITAN, PLUTO', 'ANY CHLOROPHYLL', 'ANY CARBONATE ROCK, CALCITE, OR DOLOMITE']) assert.ok(!globalThis.SBAnswer.isNote(x), x);
});

test('a ranking typed as names, and numbers whose places matter, are held to their order', () => {
  const rows = [
    // [question, key, extra, right answers, wrong answers]
    ["Order the following 4 minerals from lowest to highest absolute hardness. 1: Quartz 2: Topaz 3: Fluorite 4: Calcite", '4, 3, 1, 2', {},
      ['4, 3, 1, 2', '4312', 'calcite, fluorite, quartz, topaz'], ['quartz, topaz, fluorite, calcite', '1, 2, 3, 4']],
    ['Order the following 4 objects from the smallest to the largest: the diameter of a DNA molecule, a Rickettsia, a ribosome, a methionine molecule',
      'A METHIONINE MOLECULE, THE DIAMETER OF A DNA MOLECULE, A RIBOSOME, A RICKETTSIA', {},
      ['methionine molecule, diameter of a dna molecule, ribosome, rickettsia'], ['a ribosome, a methionine molecule, a rickettsia, the diameter of a dna molecule']],
    ['Order the following three types of photosynthesis by decreasing efficiency: 1. C4 2. CAM 3. C3', '2, 1, 3', { accept: ['CAM, C4, C3'] }, ['2, 1, 3', '213', 'cam, c4, c3'], ['3', '1', 'c4, cam, c3']],
    ['What is the point of intersection of the two lines?', '(5, 1)', {}, ['(5, 1)', '5, 1', '5,1'], ['1, 5', '(1, 5)']],
    ['What are all possible points of intersection?', '(4, 6) AND (-1, -4)', {}, ['(4,6) and (-1,-4)', '(-1,-4), (4,6)'], ['(6,4) and (-4,-1)', '(4,-1) and (6,-4)']],
    ['Find the cross product of the two vectors.', '<-1, 2, -2>', {}, ['<-1, 2, -2>', '-1, 2, -2'], ['<2, -1, -2>', '-2, 2, -1']],
    ['How many unpaired electrons are in the high-spin and low-spin complexes of the ion, respectively?', '3, 1', {}, ['3, 1', '3 and 1'], ['1, 3', '1 and 3']],
    ['What is the metric signature?', '(8, 1)', { accept: ['(1, 8)'] }, ['8, 1', '(1, 8)', '1, 8'], []],
    ['What are the independent and dependent variables, respectively, in a study of the height of trees and the amount of water?', 'Amount of water, height of trees', {},
      ['amount of water, height of trees'], ['height of trees, amount of water']],
    // items that say which they are can still come in any order
    ['Find the mean and the standard deviation, respectively, of 2X + 3.', 'MEAN = 17, STANDARD DEVIATION = 10', {},
      ['mean = 17, standard deviation = 10', 'standard deviation = 10, mean = 17'], ['10 and 17']],
    // and so can a set
    ['What are the eigenvalues of the matrix?', '-2, 5', {}, ['-2, 5', '5, -2'], []],
    ['Denote which cell types LH and FSH act on, respectively.', 'LH – Leydig, FSH – Sertoli', {}, ['LH – Leydig, FSH – Sertoli', 'FSH – Sertoli, LH – Leydig'], []],
    // even when its question says "respectively", "coordinates" or "matrix"
    ['Two systems, A and B, are kept at T1 and T2, respectively. Identify all of the following three systems that are internally reversible. 1) System A; 2) System B; 3) Both', '1 AND 2', {}, ['1 and 2', '2, 1'], ['1 and 3']],
    ['Identify all of the following three statements that are true in polar coordinates: 1) One thing; 2) Two things; 3) Three things', '1 AND 2', {}, ['2, 1'], []],
    ['Identify all of the following proteins found in the extracellular matrix: 1) Elastin; 2) Albumin; 3) Fibronectin', '1, 3', {}, ['3, 1'], ['1, 2']],
    ['Identify all of the following that are true. 1) A thing; 2) Another thing; 3) A third thing', '1 AND 3', {}, ['1 and 3', '3, 1'], ['1 and 2']],
  ];
  for (const [question, key, extra, right, wrong] of rows) {
    for (const typed of right) assert.ok(isCorrect(key, typed, { question, ...extra }), `${typed} for ${key}`);
    for (const typed of wrong) assert.ok(!isCorrect(key, typed, { question, ...extra }), `${typed} for ${key}`);
  }
});

test('a word in brackets at the start of a key can be left off', () => {
  for (const [key, typed] of [['(Richard) Feynman', 'feynman'], ['(NUCLEAR) FUSION', 'fusion'], ['(ULTRA) LUMINOUS INFRARED', 'luminous infrared'],
    ['(glacial) erratics', 'erratics'], ['(NUCLEAR) FUSION', 'nuclear fusion']]) assert.ok(isCorrect(key, typed), `${typed} for ${key}`);
  assert.ok(!isCorrect('(Richard) Feynman', 'richard'));
  assert.ok(!isCorrect('(instantaneous) power', 'average power', { reject: ['average'] }));
  assert.ok(!isCorrect('(pi)r^2 + pi*r*l', 'r^2 + pi*r*l'));
});

test('a function typed without brackets around its argument', () => {
  for (const [key, typed] of [['-2sin(x)cos(x)', '-2 sin x cos x'], ['-2sin(x)cos(x)', '-2 sinx cosx'], ['-2sin(x)cos(x)', '-2sinxcosx'], ['sin(x)+ tan(x)sec(x)', 'sinx + tanxsecx'], ['2sin(x)', '2 sin x'], ['2sin(x)', '2sinx'],
    ['-5sin(5x)', '-5 sin 5x'], ['sin(x)+ tan(x)sec(x)', 'sinx + tanx secx'], ['ln(2)', 'ln 2'], ['sec^2(x)', 'sec^2 x']]) {
    assert.ok(isCorrect(key, typed, { question: 'What is it?' }), `${typed} for ${key}`);
  }
  for (const [key, typed] of [['-2sin(x)cos(x)', '2 sin x cos x'], ['-5sin(5x)', '-5 cos 5x'], ['2sin(x)', '2 sin y']]) {
    assert.ok(!isCorrect(key, typed, { question: 'What is it?' }), `${typed} for ${key}`);
  }
  // a word that starts with a function's name is not that function
  assert.ok(!isCorrect('SINE = –15/17, TANGENT = –15/8', 'SINE = –15*17, TANGENT = –15/8'));
});

test('more units written out: decibels, webers, lux, grays, becquerels, sieverts, km/h, rad/s', () => {
  for (const [key, typed] of [['73 dB', '73 decibels'], ['1.5 Wb', '1.5 webers'], ['5 lx', '5 lux'], ['3 Gy', '3 grays'],
    ['4 Bq', '4 becquerels'], ['2 mSv', '2 millisieverts'], ['1 km/h', '1 kilometers per hour'], ['9 rad/s', '9 radians per second'], ['2 H', '2 henries']]) {
    assert.ok(isCorrect(key, typed), `${typed} for ${key}`);
  }
  assert.ok(!isCorrect('73 dB', '73 decibars'));
  assert.ok(!isCorrect('3 Gy', '3 sieverts'));
});

test('a labelled part that lists items needs all of them', () => {
  const question = 'Answer these: 1) What is the point group? 2) Identify all of the following that are true: 1) One; 2) Two; 3) Three.';
  const key = '1) D6h; 2) 1 AND 2';
  for (const typed of ['1) D6h; 2) 1', '1) D6h, 2) 1', '1) D6h; 2) 2 only', 'D6h; 1', '1) D6h; 2) 1 and', '1) D6h; 2) 1 and 3']) {
    assert.ok(!isCorrect(key, typed, { question }), `${typed} for ${key}`);
  }
  for (const typed of ['1) D6h; 2) 1 and 2', '1) D6h, 2) 1, 2', 'D6h; 1, 2', 'D6h; 2 and 1']) assert.ok(isCorrect(key, typed, { question }), `${typed} for ${key}`);
  // a part whose key is one item is not touched, nor an accept with one
  const two = 'Answer these: 1) Identify all of the following that are true: 1) One; 2) Two; 3) Three. 2) Identify all of the following that are false: 1) Four; 2) Five; 3) Six.';
  assert.ok(isCorrect('1) 1 AND 2; 2) 2 ONLY', '1) 1 and 2; 2) 2', { question: two }));
  assert.ok(!isCorrect('1) 1 AND 2; 2) 2 ONLY', '1) 1; 2) 2', { question: two }));
  // a bare number under its own label
  assert.ok(isCorrect('1) ASTIGMATISM; 2) 3 ONLY', '1) astigmatism; 2) 3', { question }));
  assert.ok(isCorrect('9; 5', '1) 9; 2) 5'));
  for (const typed of ['1) astigmatism; 2) 2', '2) astigmatism; 1) 3', '1) myopia; 2) 3']) assert.ok(!isCorrect('1) ASTIGMATISM; 2) 3 ONLY', typed, { question }), typed);
  assert.ok(!isCorrect('9; 5', '1) 5; 2) 9', { question: 'What are the mean and the range, respectively?' }));
  assert.ok(isCorrect(key, 'D6h; 3', { question, accept: ['D6h; 3'] }));
});

test('across the corpus, another question\'s answer passes only where it is the same answer (snapshot)', () => {
  const { crossAccepts } = require('../tools/grader-cross-check.js');
  const expected = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, 'grader-cross-accepts.json'), 'utf8'));
  const extra = crossAccepts().filter((x) => !expected.includes(x));
  // A new pair means the grader accepts an answer it didn't: check it, and if
  // it is the same answer, rerun `node tools/grader-cross-check.js --write`.
  assert.deepStrictEqual(extra, []);
});

// Found by a stress run (November 22, 2026): each answer that was graded
// against the principle (more said, or a typo, is Close; never right).
test('stress-run fixes: extra words and typos inside parts and item names are Close; a closing full stop and stray spaces are ignored', () => {
  const g = (key, typed, extra) => grade(key, typed, extra);
  const verdict = (r) => (r.correct ? 'correct' : r.close ? 'close' : 'wrong');
  const fusion = { question: 'The Sun’s energy is generated from the fusion of what element to form what other element, respectively?' };
  assert.strictEqual(verdict(g('HYDROGEN; HELIUM', 'hydrogen; helium', fusion)), 'correct');
  assert.strictEqual(verdict(g('HYDROGEN; HELIUM', 'hydrogen; helium zebra', fusion)), 'close');
  assert.strictEqual(verdict(g('HYDROGEN; HELIUM', 'zebra hydrogen; helium', fusion)), 'close');
  const moon = { question: 'What are the phases of the Moon at positions 1 and 3?' };
  assert.strictEqual(verdict(g('FIRST QUARTER; FULL', 'first quarter; full moon', moon)), 'correct', 'an extra word the question uses');
  const plankton = { question: 'By name or number, indicate all of the following three organisms that are examples of macrozooplankton: 1) cladocerans, 2) rotifers, 3) adult copepods.' };
  assert.strictEqual(verdict(g('CLADOCERANS AND ADULT COPEPODS', 'cladocerans and adult copepods', plankton)), 'correct');
  assert.strictEqual(verdict(g('CLADOCERANS AND ADULT COPEPODS', 'claocerans and adult copepods', plankton)), 'close', 'a misspelt item name');
  assert.strictEqual(verdict(g('CLADOCERANS AND ADULT COPEPODS', 'zebra cladocerans and adult copepods', plankton)), 'close', 'an item name with junk');
  const fungi = { question: 'Beginning with a 2n zygote, order the following four stages of the fungal life cycle. 1) Germination 2) Karyogamy 3) Meiosis 4) Plasmogamy', accept: ['3,2,1,4'] };
  assert.strictEqual(verdict(g('MEIOSIS, KARYOGAMY, GERMINATION, PLASMOGAMY', 'meiosis, karyogamy, germination, plasmogamy', fungi)), 'correct');
  assert.strictEqual(verdict(g('MEIOSIS, KARYOGAMY, GERMINATION, PLASMOGAMY', 'meiosis, karyogamy, germination, plamogamy', fungi)), 'close');
  assert.strictEqual(verdict(g('POPULATION II', 'poplation II')), 'close', 'a typo beside a roman numeral');
  assert.strictEqual(verdict(g('1) 4s; 2) 1/16', '1) 4s; 2) 1/16.')), 'correct', 'a closing full stop');
  assert.strictEqual(verdict(g('3- They bud from the ER system', '  3- They bud from the ER system  ')), 'correct', 'spaces around it');
  assert.strictEqual(verdict(g('5!', '5!', { question: 'What is 5 factorial?' })), 'correct', 'a factorial keeps its !');
  assert.strictEqual(verdict(g('5!', '5', { question: 'What is 5 factorial?' })), 'wrong');
});

// Found by the full-bank stress run (node tools/grader-stress.js --all).
test('full-bank stress fixes: rankings said "from X to Y" keep order; junk, "not", spelled signs and MC full stops', () => {
  const v = (r) => (r.correct ? 'correct' : r.close ? 'close' : 'wrong');
  const g = (key, typed, extra) => v(grade(key, typed, extra));
  const layers = { question: 'List the following three layers in the ophiolite sequence from top to bottom: 1) Gabbro; 2) Pillow Basalt; 3) Deep-sea Sediment.' };
  assert.strictEqual(g('3, 2, 1', '3, 2, 1', layers), 'correct');
  assert.strictEqual(g('3, 2, 1', '1, 2, 3', layers), 'wrong', 'reversed');
  const ramp = { question: 'By name or number, rank how fast it takes them to roll to the bottom: 1) Hoop; 2) Solid sphere; 3) Disk' };
  assert.strictEqual(g('2, 3, 1', '1, 3, 2', ramp), 'wrong');
  for (const q of [
    'Place the following three stages of a medium mass star as it exits the main-sequence: 1) Horizontal branch; 2) Red giant branch; 3) Asymptotic giant branch.',
    'Place the following four steps of mitosis in their proper order: 1) Anaphase; 2) Telophase; 3) Metaphase; 4) Prophase.',
    'Using numbers, put the following events into order: 1- A 2- B 3- C',
    'By name or number, select all of the following three groups in order of increasing pKa. 1. Hydroxy 2. Methoxy 3. Fluoro',
    'Order following groups in terms of increasing repulsive force: 1) radical 2) bonding pair 3) lone pair',
  ]) assert.strictEqual(g('2, 1, 3', '3, 1, 2', { question: q }), 'wrong', q);
  // not rankings: a number range, the noun "rank", a set question
  assert.strictEqual(g('53, 59, 61, 67', '67, 61, 59, 53', { question: 'List the primes from 50 to 70.' }), 'correct');
  assert.strictEqual(SBAnswer.isRankingQuestion('What taxonomic rank is shared by a group of closely related species?'), false);
  assert.strictEqual(SBAnswer.isRankingQuestion('What is the largest possible rank of A?'), false);
  assert.strictEqual(g('1, 2, 3', '3, 2, 1', { question: 'Identify all of the following four plates which border the Pacific plate: 1) North American 2) Nazca 3) Philippine 4) Scotia' }), 'correct');
  assert.strictEqual(g('+', '???'), 'wrong', 'punctuation is no answer');
  assert.strictEqual(g('+', '+'), 'correct');
  assert.strictEqual(g('1', '-1', { accept: ['ONE'] }), 'wrong', 'a sign against a number word');
  assert.strictEqual(g('1 AMPERE', '-1 AMPERE', { accept: ['ONE AMPERE'] }), 'wrong');
  assert.strictEqual(g('PROPHASE I', 'prohase I'), 'close', 'a typo beside a lone I');
  const minerals = { question: 'Identify all of the following three minerals that are sulfides or carbonates: 1) dolomite; 2) quartz; 3) pyrite' };
  assert.notStrictEqual(g('DOLOMITE, PYRITE', 'not dolomite, pyrite', minerals), 'correct');
  const mc = { question: 'Which is incorrect?', format: 'MC', choices: { W: 'The length is 10.', X: 'Foci 26.', Y: 'One of the asymptotes has slope 5/12.', Z: 'None.' }, answer: { text: 'One of the asymptotes has slope 5/12.', letter: 'Y', accept: [], reject: [] } };
  for (const s of ['Y', 'One of the asymptotes has slope 5/12.', 'One of the asymptotes has slope 5/12']) assert.ok(checkAnswer(mc, s).correct, s);
  assert.ok(!checkAnswer(mc, '???').correct);
});

test('November 22 rules: simplified forms only, ± typed any way, multi-part split by commas or spaces', () => {
  // Equal in value isn't enough: an unreduced fraction, a root left in the
  // denominator or a root not simplified is another form.
  for (const [key, typed] of [['1/2', '3/6'], ['√2/2', '1/√2'], ['sqrt2/2', '1/sqrt2'], ['√3/3', '1/√3'], ['2√3', '√12'], ['5√2', '√50'], ['2∛2', '∛16']]) assert.ok(!isCorrect(key, typed), `${typed} for ${key}`);
  for (const [key, typed] of [['√2/2', 'sqrt(2)/2'], ['2√3', '2sqrt3'], ['1/2', '0.5'], ['1/√2', '√2/2']]) assert.ok(isCorrect(key, typed), `${typed} for ${key}`);
  // A keyboard has no ±.
  for (const key of ['±1', 'x = ±1']) {
    for (const typed of ['+-1', '+- 1', '+/-1', 'plus or minus 1', '1, -1', '+1, -1', '1 and -1', '-1, 1', '1 -1', '1 or -1', 'x = 1, -1', 'x=1 or x=-1', 'x = +-1']) assert.ok(isCorrect(key, typed), `${typed} for ${key}`);
    for (const typed of ['2, -2', '-1']) assert.ok(!isCorrect(key, typed), `${typed} for ${key}`);
  }
  // Multi-part answers split by commas, spaces or semicolons.
  for (const typed of ['first quarter, full', 'first quarter full', 'first quarter; full']) assert.ok(isCorrect('FIRST QUARTER; FULL', typed), typed);
  for (const typed of ['16 18', '16, 18', '4s 1/16'].slice(0, 2)) assert.ok(isCorrect('16; 18', typed), typed);
  assert.ok(isCorrect('1) 4s; 2) 1/16', '4s 1/16'));
});

// A second look (November 26, 2026): answers a moderator would take that the
// checks above refuse.
test('second look: trailing zeros, unreduced fractions, percent and fraction', () => {
  const closeOnly = (key, typed, extra) => { const r = grade(key, typed, extra); return !r.correct && !!r.close; };
  for (const [key, typed] of [['1.50 L', '1.5'], ['380', '380.0'], ['1', '1.0'], ['$100,000.00', '100000'], ['2.5', '2.50']]) assert.ok(isCorrect(key, typed, { question: 'How much?' }), `${typed} for ${key}`);
  assert.ok(closeOnly('1.50', '1.5', { question: 'Give your answer to three significant figures.' }));
  assert.ok(closeOnly('2.50', '2.5', { question: 'Give your answer to the nearest hundredth.' }));
  assert.ok(closeOnly('1/2', '3/6', { question: 'What fraction?' }));
  assert.ok(closeOnly('3/28', '15/140', { question: 'Multiply.' }));
  assert.ok(isCorrect('1/2', '50%', { question: 'What is the probability?' }));
  assert.ok(isCorrect('3/4', '75 percent', { question: 'What is the probability?' }));
  assert.ok(closeOnly('1/2', '50%', { question: 'What is the probability, as a fraction?' }));
  assert.ok(!isCorrect('1/3', '33%', { question: 'What is the probability?' }));
  assert.ok(isCorrect('48%', '0.48', { question: 'What is the efficiency?' }));
  assert.ok(closeOnly('48', '0.48', { question: 'What percent of the light passes?' }));
  assert.ok(!isCorrect('24500', '24501'));
});

test('second look: constant of integration', () => {
  const closeOnly = (key, typed, extra) => { const r = grade(key, typed, extra); return !r.correct && !!r.close; };
  assert.ok(isCorrect('x^2', 'x^2 + C', { question: 'What is the antiderivative of 2x?' }));
  assert.ok(closeOnly('x^2 + C', 'x^2', { question: 'Integrate 2x.' }));
  assert.ok(isCorrect('x^2 + C', 'x^2 + C', { question: 'Integrate 2x.' }));
  assert.ok(!isCorrect('x^3', 'x^2 + C', { question: 'Integrate 3x^2.' }));
});

test('second look: SI prefixes and scientific notation', () => {
  assert.ok(isCorrect('1200', '1.2 kPa', { question: 'What is the pressure in pascals?' }));
  assert.ok(isCorrect('25 GRAMS', '0.025 kg', { question: 'What mass?' }));
  assert.ok(isCorrect('360 KJ', '360000 joules', { question: 'How much energy?' }));
  assert.ok(isCorrect('207 J', '2.07 x 10^2 J', { question: 'How much energy?' }));
  assert.ok(!isCorrect('25 GRAMS', '0.25 kg', { question: 'What mass?' }));
  assert.ok(!isCorrect('360 KJ', '360000 watts', { question: 'How much energy?' }));
  // (it shows as many figures as the question asks for; refused until December 30, 2026)
  assert.ok(isCorrect('207 J', '2.07 x 10^2 J', { question: 'Give your answer to three significant figures.' }));
  assert.ok(!isCorrect('207 J', '2.070 x 10^2 J', { question: 'Give your answer to three significant figures.' }));
  // A bare number in the unit the question asks in, for a key with another prefix.
  assert.ok(isCorrect('5 kJ', '5000', { question: 'How many joules of work are done?' }));
  assert.ok(isCorrect('38 km', '38000', { question: 'How far apart, to the nearest whole meter?' }));
  assert.ok(isCorrect('40.5 μJ', '0.0000405', { question: 'What is the energy in joules?' }));
  assert.ok(isCorrect('0.02 A', '20', { question: 'What is the current in milliamperes?' }));
  assert.ok(!isCorrect('250 GRAMS', '0.25', { question: 'What mass?' }), 'no unit asked: the number must match the key');
  assert.ok(!isCorrect('3 km', '3000', { question: 'A runner laps a 400 meter track. How far is that in kilometers?' }));
  assert.ok(!isCorrect('5 kJ', '50', { question: 'How many joules of work are done?' }));
});

test('second look: formulas and symbols for names', () => {
  const closeOnly = (key, typed, extra) => { const r = grade(key, typed, extra); return !r.correct && !!r.close; };
  assert.ok(isCorrect('TECHNETIUM AND PROMETHIUM', 'Tc and Pm', { question: 'Name the two elements.' }));
  assert.ok(isCorrect('carbon dioxide', 'co2', { question: 'What gas do plants take in?' }));
  assert.ok(isCorrect('NITRATE', 'NO3-', { question: 'What ion?' }));
  assert.ok(!isCorrect('NITRATE', 'NO3 2-', { question: 'What ion?' }));
  assert.ok(isCorrect('LEUCINE AND ISOLEUCINE', 'Leu and Ile', { question: 'Name the two amino acids.' }));
  assert.ok(closeOnly('H2O', 'water', { question: 'What is the chemical formula?' }));
  assert.ok(!isCorrect('Co', 'co', { question: 'What element is it?' }));
});

test('second look: a last name for a person', () => {
  assert.ok(isCorrect('Antoine Lavoisier', 'Lavoisier', { question: 'Which French chemist named oxygen?' }));
  assert.ok(isCorrect('Barbara McClintock', 'mcclintock', { question: 'Who discovered transposons?' }));
  assert.ok(!isCorrect('Antoine Lavoisier', 'Lavoisier', { question: 'Give the full name of the chemist who named oxygen.' }));
  assert.ok(!isCorrect('Antoine Lavoisier', 'Antoine', { question: 'Which chemist named oxygen?' }));
  assert.ok(!isCorrect('Halley Comet', 'comet', { question: 'Which comet?' }));
});

test('second look: words the question supplies', () => {
  assert.ok(isCorrect('SECOND LAW', 'second law of thermodynamics', { question: 'Which law of thermodynamics says entropy increases?' }));
  assert.ok(isCorrect('X CHROMOSOME', 'X', { question: 'On what chromosome is the gene for hemophilia?' }));
  assert.ok(!isCorrect('CARBON DIOXIDE', 'carbon', { question: 'What dioxide do plants take in?' }));
  assert.ok(!isCorrect('WHITE DWARF', 'dwarf', { question: 'What kind of dwarf star is Sirius B?' }));
});

// ---- The second look, cases from the November 2026 full review: what a player types and a moderator takes ----
const closeOnly = (key, typed, extra) => { const r = grade(key, typed, extra); return !r.correct && !!r.close; };
test('second look: none, trailing zeros, percent, + C, equation forms', () => {
  const idAll = 'Identify all of the following three moraines that are sorted: 1) Lateral 2) Ground 3) Terminal';
  for (const t of ['none of them', 'none are true', 'none of the above', 'neither']) assert.ok(isCorrect('None', t, { question: idAll }), t);
  // 0 is "none of the numbers" when the question numbers its items; Close otherwise
  assert.ok(isCorrect('None', '0', { question: idAll }));
  assert.ok(isCorrect('NONE', '0', { question: 'Which of the following are noble gases? I) Nitrogen II) Oxygen III) Chlorine' }));
  assert.ok(closeOnly('None', '0', { question: 'How many of its moons are larger than Mercury?' }));
  // equal value, other trailing zeros: right, unless the question asks for a precision
  assert.ok(isCorrect('1.50 L', '1.5', { question: 'What volume is needed? Give your answer in liters.' }));
  assert.ok(isCorrect('1.50 L', '1.5 liters', { question: 'What volume is needed? Give your answer in liters.' }));
  assert.ok(isCorrect('$100,000.00', '100000', { question: 'How much did she earn?' }));
  assert.ok(isCorrect('380', '380.0'));
  assert.ok(closeOnly('2.50', '2.5', { question: 'To three significant figures, what is the mass?' }));
  assert.ok(!isCorrect('1.50 L', '15', { question: 'Give your answer in liters.' }));
  // percent, fraction and decimal
  assert.ok(isCorrect('1/2', '50%', { question: 'What is the probability that he rolls a prime number?' }));
  assert.ok(isCorrect('3/4', '75%', { question: 'What is the chance of an encounter?' }));
  assert.ok(closeOnly('1/2', '50%', { question: 'As a fraction, what is the probability?' }));
  assert.ok(closeOnly('48%', '0.48', { question: 'What percentage of offspring are blue?' }));
  assert.ok(!isCorrect('1/3', '33%', { question: 'What is the probability?' }));
  assert.ok(closeOnly('1/2', '3/6', { question: 'What is the probability?' }));
  // a constant of integration: given where the key has none is right, left out where it has one is Close
  assert.ok(isCorrect('e^x', 'e^x + C', { question: 'What is the integral of e^x?' }));
  assert.ok(closeOnly('x^2 + C', 'x^2', { question: 'Integrate 2x.' }));
  assert.ok(!isCorrect('-cos(x) + C', '+cos(x)', { question: 'Integrate sin x.' }));
  assert.ok(isCorrect('f(x)=sinx', 'sin x', { question: 'What is the 2009th derivative of f(x) = -cos x?' }));
  assert.ok(!isCorrect('f(x)=sinx', 'cos x', { question: 'What is the 2009th derivative of f(x) = -cos x?' }));
  assert.ok(isCorrect('x^2-6x + 13 = 0', 'x^2-6x+13', { question: 'Find the quadratic equation with roots 3-2i and its conjugate.' }));
});

test('second look: units the question names, SI prefixes, signs', () => {
  const volts = 'If the potential at one point is 20 volts, what is the electric potential at the point (6, 6, 7)?';
  assert.ok(isCorrect('14', '14 V', { question: volts }));
  assert.ok(isCorrect('14', '14 volts', { question: volts }));
  assert.ok(!isCorrect('14', '14 amps', { question: volts }));
  assert.ok(!isCorrect('14', '15 volts', { question: volts }));
  assert.ok(isCorrect('100', '100 GJ', { question: 'What is the change in kinetic energy, in gigajoules?' }));
  assert.ok(isCorrect('6', '6h', { question: 'What is the right ascension, to the nearest hour, of the Sun?' }));
  assert.ok(isCorrect('9', '9 times', { question: 'How many times as much kinetic energy does it have?' }));
  assert.ok(isCorrect('FOUR', '4 moons', { question: "How many of Jupiter's moons were known?", accept: ['4'] }));
  assert.ok(isCorrect('4.5', '4.5 units', { question: 'What is the height of the water?' }));
  assert.ok(isCorrect('1200', '1.2 kPa', { question: 'What is the pressure drop in pascals?' }));
  assert.ok(isCorrect('25 GRAMS', '0.025 kg', { question: 'What is the mass?' }));
  assert.ok(isCorrect('360 KJ', '360000 joules', { question: 'How much energy?' }));
  assert.ok(!isCorrect('360 KJ', '360 joules', { question: 'How much energy?' }));
  assert.ok(isCorrect('(√k / 7) HERTZ', 'sqrt(k)/7', { question: 'Leave your answer in terms of k.' }));
  assert.ok(isCorrect('8π × 10^-5 Amps', '8pi x 10^-5 A', { question: 'What is the current in terms of pi?' }));
  assert.ok(isCorrect('-1', 'negative one', { question: 'Raised to what power?' }));
  assert.ok(isCorrect('-1', '1-', { question: 'What is the electrical charge of acetate?' }));
  assert.ok(!isCorrect('-1', '1', { question: 'What is the electrical charge of acetate?' }));
  assert.ok(!isCorrect('-1', '+1', { question: 'What is the electrical charge of acetate?' }));
  assert.ok(isCorrect('+2', '2+', { question: 'What is the oxidation state of carbon?', reject: ['2'] }));
  assert.ok(!isCorrect('+2', '2', { question: 'What is the oxidation state of carbon?', reject: ['2'] }));
  assert.ok(isCorrect('−j', '-j', { question: 'In what direction is the field?', reject: ['j', '+j'] }));
  assert.ok(!isCorrect('−j', 'j', { question: 'In what direction is the field?', reject: ['j', '+j'] }));
  assert.ok(isCorrect('10^-15', '1e-15', { question: 'The prefix femto- represents what value?' }));
  assert.ok(isCorrect('π^2', 'pi squared'));
  assert.ok(isCorrect('11/10', '11:10', { question: 'What is the ratio of the two sums?' }));
});

test('second look: names, formulas, abbreviations and words the question supplies', () => {
  assert.ok(isCorrect('TECHNETIUM AND PROMETHIUM', 'Tc and Pm', { question: 'Which elements do not occur naturally?' }));
  assert.ok(isCorrect('NITROGEN, CARBON DIOXIDE AND OXYGEN', 'N2, O2, CO2', { question: 'What three gases make up most dissolved gas?' }));
  assert.ok(isCorrect('carbon dioxide', 'co2', { question: 'What gas carries the heat away?' }));
  assert.ok(closeOnly('CO2', 'carbon dioxide', { question: 'What is the formula of dry ice?' }));
  assert.ok(isCorrect('NITRATE', 'NO3-', { question: 'Which ion is a spectator?' }));
  assert.ok(!isCorrect('NITRATE', 'NO3+', { question: 'Which ion is a spectator?' }));
  assert.ok(!isCorrect('NITRATE', 'NO2-', { question: 'Which ion is a spectator?' }));
  assert.ok(isCorrect('Leucine and Isoleucine', 'Leu and Ile', { question: 'Which two amino acids are isomers?' }));
  assert.ok(isCorrect('Radio Frequency Identification Device (RFID)', 'RFID', { question: 'What tag-like chip is used?' }));
  assert.ok(isCorrect('ACETYLCHOLINE', 'ACh', { question: 'What neurotransmitter is released?' }));
  assert.ok(isCorrect('INFRARED', 'IR', { question: 'What type of radiation?' }));
  assert.ok(isCorrect('BANDED IRON FORMATIONS', 'BIFs', { question: 'What rocks record the Great Oxidation Event?' }));
  assert.ok(isCorrect('BIF', 'banded iron formation', { question: 'What rock is this?' }));
  assert.ok(isCorrect('BANDED IRON FORMATION', 'bif', { question: 'What rock is this?' }));
  // December 1, 2026: more abbreviations from the bank's own keys, both ways
  assert.ok(isCorrect('COSMIC MICROWAVE BACKGROUND RADIATION', 'CMB', { question: 'What radiation fills the universe?' }));
  assert.ok(isCorrect('CORONAL MASS EJECTION', 'cme', { question: 'What solar event is this?' }));
  assert.ok(isCorrect('FIXED ACTION PATTERN', 'FAP', { question: 'What behavior is this?' }));
  assert.ok(isCorrect('FLUORESCENCE RESONANCE ENERGY TRANSFER', 'FRET', { question: 'What technique?' }));
  assert.ok(isCorrect('GPCR', 'g protein-coupled receptor', { question: 'What receptor?' }));
  assert.ok(isCorrect('ZERO-AGE MAIN SEQUENCE', 'ZAMS', { question: 'Where does a star start?' }));
  assert.ok(isCorrect('ENDOPLASMIC RETICULUM', 'ER', { question: 'What organelle?' }));
  assert.ok(!isCorrect('CORONAL MASS EJECTION', 'CMB', { question: 'What solar event is this?' }));
  assert.ok(isCorrect('COUNTERCURRENT EXCHANGE', 'counter-current exchange', { question: 'What mechanism?' }));
  assert.ok(isCorrect('Antoine Lavoisier', 'Lavoisier', { question: 'What scientist discovered the law of conservation of mass?' }));
  assert.ok(!isCorrect('SMALL INTESTINE', 'intestine', { question: 'In man, what organ absorbs most nutrients?' }));
  // the word the question asks by, and what it is "of"
  assert.ok(isCorrect('SECOND LAW', 'second law of thermodynamics', { question: 'Which law of thermodynamics states that entropy increases?' }));
  assert.ok(isCorrect('SPIN', 'electron spin', { question: 'What is the quantum mechanical property of electrons that splits the beam?' }));
  assert.ok(isCorrect('STROMA', 'chloroplast stroma', { question: 'The Calvin cycle occurs in what part of the chloroplast?' }));
  assert.ok(isCorrect('X chromosome', 'X', { question: 'On what chromosome are the opsin genes located?' }));
  assert.ok(isCorrect('SCHWARZSCHILD RADIUS', 'Schwarzschild', { question: "What is the name for the radius of a black hole's event horizon?" }));
  assert.ok(isCorrect('Transverse Wave', 'transverse', { question: 'What term is defined as a wave that vibrates at right angles?' }));
  assert.ok(!isCorrect('CARBON DIOXIDE', 'carbon', { question: 'Which gas, unlike sulfur dioxide, is odorless?' }));
  assert.ok(!isCorrect('WHITE DWARF', 'dwarf', { question: 'What remnant does the Sun become?' }));
  assert.ok(!isCorrect('GAP JUNCTIONS', 'gap junctions and desmosomes', { question: 'Which of 1) gap junctions 2) desmosomes connect cytoplasm?' }));
});

test('second look: listed items by another name, and orders that must hold', () => {
  const rank = (items) => 'Rank the following three in increasing order: ' + items;
  assert.ok(isCorrect('1, 3, 2', 'Li, K, Na', { question: rank('1) Lithium; 2) Sodium; 3) Potassium.') }));
  assert.ok(!isCorrect('1, 3, 2', 'Li, Na, K', { question: rank('1) Lithium; 2) Sodium; 3) Potassium.') }));
  assert.ok(isCorrect('2,1,3', 'iron, nickel, copper', { question: rank('1) Ni^(2+); 2) Fe^(2+); 3) Cu^(2+).') }));
  assert.ok(isCorrect('2,1,3', 'turner, klinefelter, triple x', { question: rank("1) Klinefelter syndrome; 2) Turner's syndrome; 3) Triple X.") }));
  assert.ok(isCorrect('2, 1, 3', 'hdl, ldl, chylomicrons', { question: rank('1) Low density lipoproteins 2) High density lipoproteins 3) Chylomicrons') }));
  assert.ok(isCorrect('2,3,1', 'Kr, Ar, HCl', { question: rank('1) Hydrogen Chloride 2) Krypton 3) Argon') }));
  assert.ok(isCorrect('I & II', 'lh and estradiol', { question: 'Identify all of the following three hormones: I. Luteinizing hormone; II. Estradiol, III. Progesterone' }));
  assert.ok(isCorrect('I, III, IV', 'notochord, pharyngeal slits, post-anal tail', { question: 'Identify all of the following four characteristics: I – Notochord II – Backbone III – Pharyngeal Slits IV – Post-Anal Tail' }));
  assert.ok(isCorrect('2, 4, 5', 'dendritic cells, neutrophils, monocytes', { question: 'Which of the following cells are phagocytic? 1.Megakaryocyte 2.Dendritic cells 3.Natural killer cells 4.Neutrophils 5.Monocytes' }));
  // a key that numbers its answers holds them to that order
  const tides = 'Give the type of tide at each of the following 3 locations: 1) Boston 2) Galveston 3) Los Angeles';
  assert.ok(isCorrect('1) Semidiurnal, 2) Diurnal, 3) Mixed', 'semidiurnal, diurnal, mixed', { question: tides }));
  assert.ok(!isCorrect('1) Semidiurnal, 2) Diurnal, 3) Mixed', 'diurnal, semidiurnal, mixed', { question: tides }));
  // an interval's brackets count even when an accept is written as an inequality
  const dom = 'What is the largest possible real domain for the function?';
  assert.ok(isCorrect('(-2, 2)', '(-2,2)', { question: dom, accept: ['-2 < x < 2'] }));
  assert.ok(!isCorrect('(-2, 2)', '[-2,2]', { question: dom, accept: ['-2 < x < 2'] }));
});

test('a number followed by a function of x is not a number with a unit', () => {
  // dy/dx of sin^2 x is 2 sin x cos x; a bare "2" is wrong
  assert.ok(!isCorrect('2 (sin x) (cos x)', '2'));
  assert.ok(!isCorrect('2 sin x cos x', '2'));
  assert.ok(!isCorrect('3 ln x', '3'));
  assert.ok(isCorrect('2 sin x cos x', '2 sin x cos x'));
  // a real unit after the number still lets the number alone pass
  assert.ok(isCorrect('5 sec', '5'));
  assert.ok(isCorrect('12 cm', '12'));
});

test('a number followed by the secant of x is not a number of seconds', () => {
  assert.ok(!isCorrect('2 sec x', '2'));
  assert.ok(!isCorrect('2 sec^2 x', '2'));
  assert.ok(!isCorrect('2 sec x tan x', '2'));
  assert.ok(!isCorrect('3 sec(x)', '3'));
  assert.ok(isCorrect('2 sec x', '2 sec x'));
  assert.ok(isCorrect('5 sec', '5'));
  assert.ok(isCorrect('5 sec', '5 seconds'));
  assert.ok(isCorrect('30 SEC (ACCEPT: HALF A MINUTE)', '30'));
});

test('infinity keeps its sign, written as a symbol, a sign or a word (December 20, 2026)', () => {
  for (const typed of ['-infinity', '−∞', '-∞', 'negative infinity', 'minus infinity', '-inf']) assert.ok(isCorrect('−infinity', typed), typed);
  for (const typed of ['infinity', '∞', '+∞', 'positive infinity']) assert.ok(!isCorrect('−infinity', typed), typed);
  for (const typed of ['infinity', '∞', '+infinity', 'positive infinity', 'inf']) assert.ok(isCorrect('infinity', typed), typed);
  for (const typed of ['-infinity', '-∞', 'negative infinity']) assert.ok(!isCorrect('infinity', typed), typed);
  assert.ok(isCorrect('(−∞, 3)', '(-infinity, 3)'));
  assert.ok(!isCorrect('(−∞, 3)', '(∞, 3)'));
  assert.ok(isCorrect('−infinity, (ln(x))^2/2 + C', '-infinity, (ln x)^2/2 + C'));
  assert.ok(!isCorrect('−infinity, (ln(x))^2/2 + C', 'infinity, (ln x)^2/2 + C'));
});

test('a small typo is Close: two letters swapped, or one slip in a four-letter word (December 20, 2026)', () => {
  for (const [key, typed] of [['NEUTRON', 'nuetron'], ['HELIUM', 'heluim'], ['ENTROPY', 'entorpy'], ['NOBLE GASES', 'nobel gases'], ["NEWTON'S THIRD LAW", 'newtons thrid law'], ['IRON', 'irn'], ['IRON', 'iorn'], ['ZINC', 'zinx']]) {
    const g = grade(key, typed);
    assert.ok(!g.correct && g.close, `${typed} for ${key}`);
  }
  // still wrong, not Close: three-letter words, contrasting terms, other answers
  for (const [key, typed] of [['DNA', 'rna'], ['ATP', 'adp'], ['HYPERTONIC', 'hypotonic'], ['IRON', 'neon'], ['MEIOSIS', 'mitosis']]) {
    const g = grade(key, typed);
    assert.ok(!g.correct && !g.close, `${typed} for ${key}`);
  }
});

test('superscripts in a key are exponents, as typed ones are (December 20, 2026)', () => {
  assert.ok(!isCorrect('8π²', '8π'));
  assert.ok(!isCorrect('x²', 'x'));
  for (const typed of ['8π^2', '8 pi^2', '8π²', '8 pi squared']) assert.ok(isCorrect('8π²', typed), typed);
  assert.ok(isCorrect('19.6 m/s²', '19.6 m/s^2'));
});

test('a division sign left out makes an expression wrong (December 20, 2026)', () => {
  for (const typed of ['h(2pi)', 'h 2 pi', 'h*(2π)']) assert.ok(!isCorrect('h/(2π)', typed), typed);
  assert.ok(!isCorrect('x/y', 'xy'));
  for (const typed of ['h/(2pi)', 'h/(2*pi)', 'h / (2 π)']) assert.ok(isCorrect('h/(2π)', typed), typed);
  // a ratio written with a colon, and a missing times sign, are fine
  assert.ok(isCorrect('4/π', '4 : π'));
  assert.ok(isCorrect('1/(i*hbar)', '1/(i hbar)'));
});

test('the number in front of a variable, or of √ or π, is not the answer (December 21, 2026)', () => {
  assert.ok(!isCorrect('90 x^3', '90'));
  assert.ok(!isCorrect('2 root pi', '2'));
  assert.ok(isCorrect('90 x^3', '90x^3'));
  // a real unit can still be left off
  assert.ok(isCorrect('90 METERS', '90'));
});

test('a number with a unit has to be the right size in that unit (December 21, 2026)', () => {
  const kpa = { accept: ['3,700 KILOPASCALS'] };
  assert.ok(!isCorrect('3.7 × 10^6 PASCALS', '3700 pascals', kpa));
  for (const typed of ['3700 kPa', '3,700 kilopascals', '3.7 x 10^6 pascals', '3700000 Pa']) assert.ok(isCorrect('3.7 × 10^6 PASCALS', typed, kpa), typed);
  assert.ok(!isCorrect('4.05 × 10^5 J', '4 J'));
  assert.ok(isCorrect('4.05 × 10^5 J', '405 kJ'));
});

test('"Name any four of the six quarks" takes four, though the key lists all six', () => {
  const quarks = 'Name any four of the six quarks.', q = 'UP, DOWN, CHARM, STRANGE, TOP, BOTTOM';
  for (const typed of ['up, down, top, bottom', 'strange charm bottom up', 'up, down, charm, strange, top, bottom']) assert.ok(isCorrect(q, typed, { question: quarks }), typed);
  for (const typed of ['up, down, top', 'up, down, top, photon', 'up, up, down, top']) assert.ok(!isCorrect(q, typed, { question: quarks }), typed);
  assert.ok(isCorrect('Three of: HYDROXYL, CARBONYL, CARBOXYL, AMINO, PHOSPHATE', 'hydroxyl, amino, phosphate', { question: 'Name three of the six most common functional groups.' }));
  // in their order where the question asks for one
  const gases = 'From the lowest to the highest atomic number, give the full names of 4 noble gases:', g = 'HELIUM; NEON; ARGON; KRYPTON; XENON; RADON';
  assert.ok(isCorrect(g, 'neon, argon, krypton, radon', { question: gases }));
  assert.ok(!isCorrect(g, 'argon, neon, krypton, radon', { question: gases }));
  // never "the three", which wants them all
  assert.ok(!isCorrect('COPPER, SILVER, GOLD', 'copper, silver', { question: 'Name the two coinage metals and gold.' }));
});

test('one extreme to the other is an order, whatever the verb', () => {
  for (const [question, key, wrong] of [
    ['Give the following 4 components of a root from innermost to outermost: 1) Pericycle 2) Endodermis 3) Xylem 4) Cortex', '3, 1, 2, 4', '3, 2, 1, 4'],
    ['List the following 4 by coolest to hottest. 1) Lightning; 2) Core; 3) Photosphere; 4) Corona', '2,3,1,4', '1, 2, 3, 4'],
    ['Organize the following four snow types according to increasing insulating effect: 1) a; 2) b; 3) c; 4) d.', '2, 1, 4, 3', '1, 2, 3, 4'],
    ['What are the 3 general layers of the Sun\'s atmosphere from INNERMOST to OUTERMOST?', 'PHOTOSPHERE; CHROMOSPHERE; CORONA', 'corona, chromosphere, photosphere'],
  ]) {
    assert.ok(isCorrect(key, key.toLowerCase(), { question }), question);
    assert.ok(!isCorrect(key, wrong, { question }), `${wrong} for ${key}`);
  }
});

test('answers the players clicked "I was right" on, that two readers were sure of', () => {
  const right = (key, typed, opts = {}) => assert.ok(isCorrect(key, typed, { question: '', ...opts }), `${typed} for ${key}`);
  const wrong = (key, typed, opts = {}) => assert.ok(!isCorrect(key, typed, { question: '', ...opts }), `${typed} for ${key}`);
  // a ratio said with "to", the right way round
  const ratio = { question: 'What is the ratio of the volumes?' };
  right('1/4', '1 to 4', ratio); right('9/11', '11 to 9', { ...ratio, accept: ['11/9'] });
  wrong('1/4', '4 to 1', ratio); wrong('9/11', '11 to 9', ratio); wrong('1/4', '1 to 4', { question: 'What is the probability?' });
  // a fraction for a decimal or a mixed number, in lowest terms
  right('0.68 m', '17/25'); right('½ joule', '1/2'); right('3 1/3 HOURS', '10/3', { accept: ['10/3 HOURS', '3 1/3'] });
  wrong('0.68 m', '34/50'); wrong('0.68 m', '16/25'); wrong('3 1/3 HOURS', '11/3', { accept: ['3 1/3'] });
  wrong('0.68 m', '17/25', { question: 'To the nearest hundredth of a meter, how far is it?' });
  // spacing in a product, roots and i sin x
  right('-8ab^2 c√(5c)', '-8 a b^2 c sqrt(5c)'); wrong('-8ab^2 c√(5c)', '8 a b^2 c sqrt(5c)'); wrong('-8ab^2 c√(5c)', '-8 a b c sqrt(5c)');
  right('∛7', 'cube root 7'); wrong('∛7', 'square root 7'); wrong('∛7', 'cube root 5');
  right('cos x + i sin x', 'cos(x) + isin(x)'); wrong('cos x + i sin x', 'cos(x) - isin(x)');
  // laws by number
  const law = { question: 'Which law of thermodynamics says that energy is conserved?' };
  right('FIRST LAW OF THERMODYNAMICS', '1', law); wrong('FIRST LAW OF THERMODYNAMICS', '2', law);
  right('Newton’s third law of motion', 'newtons 3rd law', { accept: ['Newton’s third law'] }); wrong('Newton’s third law of motion', 'newtons 2nd law', { accept: ['third law'] });
  right('Faraday’s law of induction', 'faraday’s law of electromagnetic induction', { accept: ['Faraday’s law'] });
  // no change
  right('REMAINS THE SAME', "doesn't change", { accept: ['NO CHANGE'] }); wrong('DECREASES', "doesn't change");
  right('1) SAME; 2) DECREASE; 3) SAME', '1) remain the same 2) decrease 3) remain the same'); wrong('1) SAME; 2) DECREASE; 3) SAME', '1) remain the same 2) remain the same 3) decrease');
  right('63', '2n=63', { question: 'If 2n = 7 x 9, find 2n.' }); wrong('63', '2n=62', { question: 'If 2n = 7 x 9, find 2n.' }); wrong('12', 'x = 12', { question: 'What is the second derivative of 6x^2 - 15 at x = 7?' });
  // the items by name, run together
  const order = { question: 'Order the following stages of cellular respiration: 1) Pyruvate oxidation; 2) Glycolysis; 3) Krebs cycle.' };
  right('2, 1, 3', 'glycolysis pyruvate oxidation krebs cycle', order); wrong('2, 1, 3', 'pyruvate oxidation glycolysis krebs cycle', order); wrong('2, 1, 3', 'glycolysis pyruvate oxidation', order);
  const carbenes = { question: 'Identify all of the following four carbenes that have unpaired electrons: 1) CCl2 2) CH2 3) C(CH3)2 4) C(OH)2.' };
  wrong('2 AND 3', 'C(CH3)2 C(OH)2', carbenes);
  const triangle = { question: 'A triangle with the three vertices, (4,0) (0,0) and (0,4) is which of the following? 1) Scalene; 2) Isosceles; 3) Right; 4) Equilateral' };
  wrong('2 and 3', 'Scalene Isosceles', triangle); right('2 and 3', 'Isosceles Right', triangle);
  right('X-RAYS; BETA RAYS; ALPHA RAYS', 'xrays, beta rays, alpha rays');
  const life = { question: 'Put these in order for a star like the Sun: white dwarf; red giant; main sequence star?' };
  right('MAIN SEQUENCE; RED GIANT; WHITE DWARF', 'main sequence star, red giant, white dwarf', life); wrong('MAIN SEQUENCE; RED GIANT; WHITE DWARF', 'red giant, main sequence star, white dwarf', life);
  // both signs are not the one, and 100 is not the fraction 1
  wrong('-√7', 'x=+-sqrt7'); wrong('-√7', '±√7'); right('±√7', '+-sqrt7');
  wrong('1', '100', { question: 'What fraction of it is left?', accept: ['100%', 'all of it'] }); right('1', '100%', { question: 'What fraction of it is left?', accept: ['100%'] });
});

test('multiple choice takes the letter or the whole text of the choice', () => {
  const mc = (right, others = ['Alpha', 'Beta', 'Gamma']) => ({ question: 'Which is it?', format: 'MC', choices: { W: right, X: others[0], Y: others[1], Z: others[2] }, answer: { text: right, letter: 'W', accept: [], reject: [] } });
  const grade = (right, typed, others) => checkAnswer(mc(right, others), typed).correct;
  for (const [right, typed] of [['30 percent', '30'], ['[Ar] 4s^1 3d^10', '4s^1 3d^10'], ['85 ohms', '85 ohm'], ['2x2 times 3x2', '2x2 3x2'], ['Ampere', 'amperes'], ['ln[A] vs time', 'ln vs time'], ['natural log of 2', 'natural log 2'],
    ['Second to the second power', 'Second to the second'], ['Zeroth Law of Thermodynamics', 'zeroth law'], ['Does not exist', 'DNE'], ['elastic', 'elastic collision'], ['Third', '3'], ['Boson', 'bosons']]) {
    assert.ok(!grade(right, typed), `${typed} for ${right}`);
    for (const t of ['W', 'w)', right, right.toLowerCase(), `W) ${right}`]) assert.ok(grade(right, t), `${t} for ${right}`);
  }
  for (const [right, typed] of [['30 percent', '30%'], ['30%', '30'], ['[Ar] 4s^1 3d^10', '[ar]4s1 3d10'], ['[Ar] 4s^1 3d^10', 'Ar 4s1 3d10'], ['10 Ω', '10 ohms'], ['90°', '90 degrees'], ['stress/strain', 'stress over strain'], ['2^(2x) [2 to the 2x]', '2^(2x)'], ['Schrödinger', 'schrodinger'], ['Two', '2']]) {
    assert.ok(grade(right, typed), `${typed} for ${right}`);
  }
});

test('one part of an answer in labelled parts is not the answer', () => {
  const question = '1) What is the name of the line with label A? 2) Order the following 3 types of glacial ice by increasing air content: 1) Neve 2) Firn 3) Snow';
  for (const typed of ['2, 1, 3', '2 1 3', 'equilibrium line']) assert.ok(!isCorrect('1) Equilibrium line; 2) 2, 1, 3', typed, { question }), typed);
  for (const typed of ['equilibrium line; 2, 1, 3', '1) equilibrium line 2) 2, 1, 3', 'equilibrium line, 2 1 3']) assert.ok(isCorrect('1) Equilibrium line; 2) 2, 1, 3', typed, { question }), typed);
});

test('a typo with a space, a possessive or more words is Close, and another term is not', () => {
  const grade = (key, typed) => { const r = checkAnswer(sa(key), typed); return r.correct ? 'right' : r.close ? 'close' : 'wrong'; };
  for (const [key, typed] of [['ACTIVATION ENERGY', 'activationnergy'], ['GALLBLADDER', 'gall bladdrr'], ["Olber's paradox", 'Owlbers paradox'], ['GAUSS’S LAW', 'guass law'],
    ['GAUSS’S LAW', 'guasss law for electricity'], ['MAGNESIUM', 'magneisum metal'], ['TETRAMETHYLSILANE', 'tetrammethylsilane'], ['INCREASE', 'increse']]) assert.equal(grade(key, typed), 'close', `${typed} for ${key}`);
  for (const [key, typed] of [['NONCOMPETITIVE INHIBITION', 'uncompetitive inhibition'], ['INCREASE', 'decrease'], ['IT WILL INCREASE', 'it will decrease'], ['NORTHEAST', 'southeast'], ['PHOTON', 'phonon'],
    ['MOLALITY', 'molarity'], ['LACTASE', 'lactose'], ['VITAMIN KA', 'vitamin'], ['REFRACTION', 'reflection of light'], ['CARBON', 'Rachel Carson'], ['II, III, IV', 'I, II, III, and IV']]) assert.equal(grade(key, typed), 'wrong', `${typed} for ${key}`);
  for (const [key, typed] of [['GAUSS’S LAW', 'gauss law'], ['NONCOMPETITIVE INHIBITION', 'non-competitive inhibition']]) assert.equal(grade(key, typed), 'right', `${typed} for ${key}`);
});

test('another word spelled right is not a typo, and another form of the word is Close', () => {
  const grade = (key, typed, extra = {}) => { const r = checkAnswer(sa(key, extra), typed); return r.correct ? 'right' : r.close ? 'close' : 'wrong'; };
  for (const [key, typed] of [['TRANSCRIPTION', 'transpiration'], ['PROTON', 'photon'], ['WAXING CRESCENT', 'waning crescent'], ['STALACTITE', 'stalagmite'], ['CONDUCTOR', 'conduction'], ['SILICA', 'silicate'],
    ['CYTOKINESIS', 'cytokines'], ['REPLICATION FORK', 'replication form'], ['APATITE', 'appetite'], ['PHOSPHORUS PENTACHLORIDE', 'phosphorus pentafluoride']]) assert.equal(grade(key, typed), 'wrong', `${typed} for ${key}`);
  for (const [key, typed] of [['TRANSCRIPTION', 'transcripton'], ['PROTON', 'prton'], ['STALACTITE', 'stalagtite'], ['POLYPLOID', 'polyploidy'], ['SPECTROSCOPY', 'spectroscope'], ['THOMSON', 'thompson'],
    ['MALLEABILITY', 'malleable'], ['ESTIVATION', 'estivate'], ['TWENTY', 'twennty'], ['4.6 BILLION', '4.6 billlion'], ['RICHTER SCALE', 'richer scale']]) assert.equal(grade(key, typed), 'close', `${typed} for ${key}`);
  // a slip in a short form that is right spelled well
  const geo = { question: 'What type of energy comes from the heat of the Earth?' };
  assert.equal(grade('GEOTHERMAL ENERGY', 'geothermal', geo), 'right');
  assert.equal(grade('GEOTHERMAL ENERGY', 'geotehrmal', geo), 'close');
});

test('"none" is a set question keyed 0, and the A of an A site is a letter', () => {
  const grade = (key, typed, question, accept = []) => { const r = checkAnswer({ question, format: 'SA', answer: { text: key, accept, reject: [] } }, typed); return r.correct ? 'right' : r.close ? 'close' : 'wrong'; };
  const which = 'Identify all of the following three statements that are true: 1) Eskers are erosional; 2) Pingos are glacial; 3) Drumlins are volcanic.';
  assert.equal(grade('0', 'none', which), 'right');
  assert.equal(grade('0', 'none of them', which), 'right');
  assert.notEqual(grade('1', 'none', which), 'right');
  const site = 'What site of the ribosome does the tRNA enter first?';
  for (const [typed, want] of [['A site', 'right'], ['A', 'right'], ['site', 'wrong'], ['the site', 'wrong'], ['P site', 'wrong']]) assert.equal(grade('A SITE', typed, site), want, typed);
});

test('a plus sign can be a word but not left out, and one value is not a ranking', () => {
  const grade = (key, typed, question = 'What are the roots?', accept = []) => { const r = checkAnswer({ question, format: 'SA', answer: { text: key, accept, reject: [] } }, typed); return r.correct ? 'right' : r.close ? 'close' : 'wrong'; };
  const roots = '3 + √10 AND 3 - √10';
  for (const typed of ['3+sqrt10, 3-sqrt10', '3 plus root 10 and 3 minus root 10', '3 - √10 and 3 + √10']) assert.equal(grade(roots, typed), 'right', typed);
  for (const typed of ['3√10 and 3-√10', '3 + √10 and 3√10']) assert.equal(grade(roots, typed), 'wrong', typed);
  for (const typed of ['2, -2, 2i, -2i', '2 & -2 & 2i & -2i']) assert.equal(grade('2, -2, 2i AND -2i', typed, 'What are the fourth roots of 16?', ['±2, ±2i']), 'right', typed);
  assert.equal(grade('1) 7; 2) √5; 3) −12πi', '1) 7; 2) sqrt(5); 3) -12pii'), 'right');
  assert.equal(grade('3 + 2i', '3 plus 2i'), 'right');
  assert.equal(grade('3 + 2i', '3 minus 2i'), 'wrong');
  const rank = 'Order the following three latitudes by increasing sea-level pressure: 1) 30 degrees; 2) 60 degrees; 3) 90 degrees';
  for (const [typed, want] of [['2, 3, 1', 'right'], ['60, 90, 30', 'right'], ['three', 'wrong'], ['3,', 'wrong']]) assert.equal(grade('2, 3, 1', typed, rank, ['60, 90, 30']), want, typed);
});

test('words around the whole key: right when they add nothing, wrong when they name something else, otherwise Close', () => {
  const grade = (key, typed, question) => {
    const r = checkAnswer({ ...sa(key), question }, typed);
    return r.correct ? 'right' : r.close ? 'close' : 'wrong';
  };
  const right = [
    ['NITROGEN', 'nitrogen gas', 'What is the most abundant gas in the atmosphere?'],
    ['OXYGEN', 'molecular oxygen', 'In cellular respiration, what is the final electron acceptor?'],
    ['PYRUVATE', 'pyruvate ion', 'What is the end product of glycolysis?'],
    ['VESUVIUS', 'Mount Vesuvius', 'What volcano erupted in 79 AD?'],
    ['KARMAN LINE', 'von Karman line', 'What is the boundary between the atmosphere and outer space?'],
    ['ANGULAR MOMENTUM', 'conservation of angular momentum', "Kepler's second law is a consequence of the conservation of what quantity?"],
    ['PROTONS', 'the number of protons', 'The atomic number represents the number of what in an atom?'],
    ['INCREASES', 'it increases', 'What happens to the speed of sound as the temperature increases?'],
    ['NONE', 'there are none', 'How many real roots does x^4 + 1 have?'],
    ['LIVER', 'in the liver', 'Where is bile made?'],
  ];
  const wrong = [
    ['SODIUM', 'sodium chloride', 'What element has the symbol Na?'],
    ['NITROGEN', 'nitrogen dioxide', 'What element makes up most of the atmosphere?'],
    ['HYDROGEN', 'hydrogen bond', 'What element is the lightest?'],
    ['INSULIN', 'insulin receptor', 'What hormone lowers blood sugar?'],
    ['HEART', 'heart attack', 'What organ pumps blood?'],
    ['NEUTRON', 'neutron star', 'What particle has no charge?'],
  ];
  const close = [
    ['ZINC', 'copper and zinc', 'What metal is the anode?'],
    ['SUPERNOVA', 'type II supernova', 'What event made the Crab Nebula?'],
    ['HYDROGEN', 'hydrogen gas', 'What metallic element makes up the inside of Jupiter?'],
    ['OXYGEN', 'diatomic oxygen', "What is the most common element in the Earth's crust?"],
    ['IRON', 'iron oxide', 'What gives Mars its red color?'],
    ['HYDROGEN CYANIDE', 'hydrogen cyanide ion', 'What poison smells of almonds?'],
    ['POSITRON', 'positron emission', 'What is given off in beta plus decay?'],
  ];
  for (const [list, want] of [[right, 'right'], [wrong, 'wrong'], [close, 'close']]) {
    for (const [key, typed, asked] of list) assert.equal(grade(key, typed, asked), want, `${typed} for ${key}`);
  }
});

test('a short answer said out loud, in the unit asked for, or as an interval', () => {
  const grade = (key, typed, question, accept = []) => {
    const r = checkAnswer({ ...sa(key, { accept }), question }, typed);
    return r.correct ? 'right' : r.close ? 'close' : 'wrong';
  };
  const right = [
    ['81 AND 124', 'eighty-one and one hundred twenty-four', 'What are the two numbers?'],
    ['5/3', 'five thirds', 'What is the slope of the line?'],
    ['48', '48 mph', 'What was her average speed, in miles per hour?'],
    ['8', '8 inches', 'What is the length of the side, in inches?'],
    ['120', '120 degrees', 'What is the degree measure of each interior angle of a regular hexagon?'],
    ['x < -2', '(-inf, -2)', 'Solve the following inequality: 3 - 6x > 15'],
    ['x < -2', 'less than -2', 'Solve the following inequality: 3 - 6x > 15'],
    ['HENRY', 'H', 'What is the SI unit of inductance?'],
    ['5', 'fifth', 'The function is a polynomial of what degree?'],
    ['80', '75', 'About what percent is it?', ['ANY VALUE FROM 70 TO 90']],
    ['12 HOURS AND 25 MINUTES', '12:20', 'What is the time from one high tide to the next, in hours and minutes?', ['ANY ANSWER BETWEEN: 12:15 AND 12:45']],
  ];
  const wrong = [
    ['81 AND 124', 'eighty-one and one hundred twenty-five', 'What are the two numbers?'],
    ['48', '48 km/h', 'What was her average speed, in miles per hour?'],
    ['600', '600 degrees', 'What is the area of a triangle with an angle measure of 30 degrees?'],
    ['10', '10 degrees', 'To the nearest arcsecond, what parallax angle does it have?'],
    ['36', '36 squared', 'How many 2 x 2 squares are there?'],
    ['x < -2', '(-2, inf)', 'Solve the following inequality: 3 - 6x > 15'],
    ['80', '95', 'About what percent is it?', ['ANY VALUE FROM 70 TO 90']],
    ['6x^2 sin x + 2x^3 cos x', '7x^2 sin x + 2x^3 cos x', 'What is the derivative of 2x^3 sin x?'],
  ];
  for (const [key, typed, asked, accept] of right) assert.equal(grade(key, typed, asked, accept), 'right', `${typed} for ${key}`);
  for (const [key, typed, asked, accept] of wrong) assert.notEqual(grade(key, typed, asked, accept), 'right', `${typed} for ${key}`);
});

test('half of an answer, or a number out of another form of it, does not pass', () => {
  const passes = (key, typed, question, accept = []) => checkAnswer({ ...sa(key, { accept }), question }, typed).correct;
  const wrong = [
    ['A AND B', 'B', 'The Cassini division is located between which two rings of Saturn?'],
    ['+2, OCTAHEDRAL', '+2', 'Answer the following two questions: 1. What is the oxidation state? 2. What is the geometry?'],
    ['5 m/s TO THE LEFT', '5', "What is block A's speed and in what direction is it moving?", ['5 m/s left']],
    ['SOUTH AT 3.3 M/S', '3.3', 'In which direction do the players move and at what speed?', ['3.3 M/S SOUTH']],
    ['1 m/s', 'm/s', 'What is the final speed of the object?'],
    ['NITRIC OXIDE', 'N', 'What gas makes blood vessels widen?'],
    ['100 CALORIES', '418', 'How much heat is needed to warm 10 grams of water by 10 degrees Celsius?', ['418 JOULES']],
    ['0.04', '4', 'What is the frequency of the recessive phenotype?', ['4%']],
    ['1.8 × 10^-12', '1.8', 'In farads, what is the capacitance?', ['1.8 picofarads']],
    ['TRIPLE ALPHA PROCESS', '3', 'By what process do stars fuse helium into carbon?', ['3 alpha process']],
    ['2sec^2xtanx', '2', 'What is the second derivative of the function y = tan x?'],
    ['A + 7', '7', 'In terms of A, what is the average of the 9 integers?'],
    ['4f', '4', 'What subshell is being filled in the lanthanides?'],
  ];
  const right = [
    ['0.25 mol; 1/4 mol', '1/4 mol', 'How many moles of the salt are formed?', ['0.25', '0.25 moles']],
    ['40 m/sec^2', '40', 'What is the radial acceleration in m/sec^2?'],
    ['178.6 Ω', '178.6', 'What is its resistance at 450 K?'],
    ['FOUR', '4', 'How many d electrons are paired?', ['4 electrons']],
    ['ABOUT ONE MILE', '1', 'Approximately how far away was the lightning?', ['1 MILE', '5300 FEET']],
    ['1 MILLION METERS PER SECOND', '1000000', 'What is the speed of the train?', ['1000000 m/s']],
    ['V ONLY', '5', 'Which of the following changes? I) speed II) frequency III) wavelength IV) direction V) intensity', ['5 ONLY']],
    ['x = 4', '4', 'Solve for x if log_x 256 = 4.'],
  ];
  for (const [key, typed, asked, accept] of wrong) assert.equal(passes(key, typed, asked, accept), false, `${typed} for ${key}`);
  for (const [key, typed, asked, accept] of right) assert.equal(passes(key, typed, asked, accept), true, `${typed} for ${key}`);
});

test('"order the ... from the lowest to the highest" and "from the top to the bottom" ask for an order', () => {
  const passes = (key, typed, question) => checkAnswer({ ...sa(key), question }, typed).correct;
  const gap = 'Three vials hold quantum dots, with colors blue, red, and green. Order the vials from the color with the lowest band gap to the highest band gap.';
  const germ = 'From the OUTSIDE to the INSIDE, name the 3 embryonic germ layers in mammals:';
  const lake = 'Give the names of these 3 layers from the top of a lake to the bottom:';
  assert.equal(passes('RED, GREEN, BLUE', 'red, green, blue', gap), true);
  assert.equal(passes('RED, GREEN, BLUE', 'blue, green, red', gap), false);
  assert.equal(passes('ECTODERM; MESODERM; ENDODERM', 'ectoderm mesoderm endoderm', germ), true);
  assert.equal(passes('ECTODERM; MESODERM; ENDODERM', 'mesoderm, ectoderm, endoderm', germ), false);
  assert.equal(passes('EPILIMNION; THERMOCLINE; HYPOLIMNION', 'hypolimnion, thermocline, epilimnion', lake), false);
  assert.equal(passes('EPILIMNION; THERMOCLINE; HYPOLIMNION', 'hypolimnion, thermocline, epilimnion', 'What are the 3 layers of a lake?'), true);
});

test('an ion however its charge is typed, and its other names', () => {
  const grade = (key, typed, question = 'What ion is it?', accept = []) => checkAnswer({ format: 'SA', question, answer: { text: key, accept, reject: [] } }, typed);
  const passes = (...a) => grade(...a).correct;
  for (const t of ['Ca(2+)', 'Ca (2+)', 'Ca2+', 'Ca 2+', 'Ca+2', 'Ca^+2', 'Ca^{2+}', 'Ca++', 'ca(+2)']) assert.equal(passes('Ca^(2+)', t), true, t);
  for (const t of ['Ca(3+)', 'Ca(2-)', 'Ca+', 'Ca(+)']) assert.equal(passes('Ca^(2+)', t, undefined, ['calcium']), false, t);
  assert.equal(passes('Ca^(2+)', 'calcium', undefined, ['calcium']), true);
  for (const t of ['PO4-3', 'PO4(3-)', 'PO4^-3', 'PO4---']) assert.equal(passes('PO4^(3-)', t), true, t);
  assert.equal(passes('HSO4^-', 'HSO4(2-)'), false);
  assert.equal(passes('Ba^(2+) + SO4^(2-) → BaSO4', 'Ba+2 + SO4-2 -> BaSO4'), true);
  for (const t of ['ferrous', 'ferrous ion', 'iron(II)', 'iron 2+', 'Fe(II)', 'Fe II']) assert.equal(passes('Fe^(2+)', t), true, t);
  for (const t of ['ferric', 'iron(III)', 'Fe3+']) { assert.equal(passes('Fe^(2+)', t), false, t); assert.ok(!grade('Fe^(2+)', t).close, t); }
  assert.equal(passes('Fe^(2+)', 'iron'), false);
  assert.equal(grade('Fe^(2+)', 'iron').close, true);
  assert.equal(passes('HEMATITE', 'ferric oxide', 'What mineral is it?', ['iron(III) oxide']), true);
  assert.equal(passes('IRON', 'Fe(I)'), false);
  // the question wants the systematic name
  assert.equal(passes('COPPER(I) BROMIDE', 'cuprous bromide', 'Give the IUPAC name for the compound CuBr.'), false);
  // the I2 of I1 < I2 < I3 isn't iodine
  const axes = 'A body has moments of inertia I1, I2, and I3, where I1 < I2 < I3; which is the moment of the unstable axis?';
  assert.equal(passes('I2', 'I2', axes), true);
  assert.equal(passes('I2', 'iodine', axes), false);
});

test('an accept that gives every part of the key is a whole answer', () => {
  const passes = (key, typed, accept) => checkAnswer({ format: 'SA', question: 'What are they?', answer: { text: key, accept, reject: [] } }, typed).correct;
  assert.equal(passes('2; 1/π', 'period 2 phase shift 1/pi', ['period 2 phase shift 1/pi']), true);
  assert.equal(passes('TUESDAY; 12:47 AM', '12:47 am Tuesday', ['12:47 am tuesday']), true);
  assert.equal(passes('CARBON = 8; HYDROGEN = 18', 'C8H18', ['C8H18']), true);
  assert.equal(passes('CARBON; NITROGEN; OXYGEN', 'CNO', ['cno']), true);
  // one part's other name is still only one part
  assert.equal(passes('CATHODE = COPPER; ANODE = CHLORINE', 'chlorine gas', ['CHLORINE GAS']), false);
  assert.equal(passes('COPPER; OXYGEN', 'copper', ['OXYGEN', 'COPPER']), false);
  assert.equal(passes('G-1; S; G-2', 'gap 2', ['GAP ONE', 'DNA SYNTHESIS', 'GAP 2']), false);
});

test('the key\'s own number or list, typed the ways a fresh sample missed', () => {
  const grade = (key, typed, question = 'What is it?', accept = []) => checkAnswer({ format: 'SA', question, answer: { text: key, accept, reject: [] } }, typed);
  const right = (...a) => assert.equal(grade(...a).correct, true, a.join(' | ')), wrong = (...a) => assert.equal(grade(...a).correct, false, a.join(' | '));
  // scientific notation for a plain key, also where the precision is asked for
  const tension = 'To two significant figures, what is the tension in newtons?';
  for (const t of ['1.7*10^2', '1.7 x 10^2 N', '1.7e2']) right('170', t, tension);
  for (const t of ['1.70 x 10^2', '1.7*10^3', '1.72*10^2', '1.7 x 10^2 J', '1.7*10^-2']) wrong('170', t, tension);
  right('100', '1.0 x 10^2', tension);
  wrong('100', '1 x 10^2', tension);
  right('130 dB', '1.3*10^2');
  wrong('2, 3, 1', '2.31*10^2', 'Order the following by mass: 1) A; 2) B; 3) C.');
  // a ratio to one, not turned round
  const ratio = 'What is the ratio of the area of the first circle to that of the second?';
  for (const t of ['9:1', '9 to 1']) right('9', t, ratio);
  right('√2', 'sqrt(2):1', ratio);
  for (const t of ['1:9', '1 to 9', '9:2']) wrong('9', t, ratio);
  wrong('9', '9:1', 'How many moons does it have?');
  // "4 times", "a factor of 4"
  for (const t of ['4 times', 'a factor of 4', 'by a factor of 4']) right('4', t, 'By what factor does the speed increase?');
  for (const t of ['1/4 times', 'a factor of 2']) wrong('4', t, 'By what factor does the speed increase?');
  // π with its unit
  const volume = 'In terms of pi, how fast is the volume increasing in cubic centimeters per second?';
  for (const t of ['288pi cm^3/s', '288π cubic centimeters per second']) right('288π', t, volume);
  for (const t of ['288π m^3/s', '288 cm^3/s', '144π cm^3/s']) wrong('288π', t, volume);
  // the question's own words for the unit
  right('300', '300 revolutions per minute', 'What is the spin rate in revolutions per minute?');
  wrong('300', '300 revolutions per hour', 'What is the spin rate in revolutions per minute?');
  right('POSITIVE X-DIRECTION', '+x direction');
  wrong('POSITIVE X-DIRECTION', '-x direction');
  // the word a list shares, said once or not at all
  const types = 'What are the two types of ribosomes?';
  for (const t of ['free and bound', 'bound and free ribosomes']) right('Free Ribosomes and Bound Ribosomes', t, types);
  for (const t of ['free', 'free ribosomes', 'free and free', 'ribosomes']) wrong('Free Ribosomes and Bound Ribosomes', t, types);
  const clouds = 'List these clouds from lowest to highest: cirrus, fog, and strato-cumulus.';
  right('FOG, STRATO-CUMULUS, CIRRUS', 'fog, stratocumulus, cirrus', clouds);
  wrong('FOG, STRATO-CUMULUS, CIRRUS', 'stratocumulus, fog, cirrus', clouds);
});

// A second sample of 300 (December 30, 2026).
test('the key said another way: run-together products, intercepts, units on a list, ages and counts', () => {
  const grade = (key, typed, question = 'What is it?', accept = []) => checkAnswer({ format: 'SA', question, answer: { text: key, accept, reject: [] } }, typed);
  const right = (...a) => assert.equal(grade(...a).correct, true, a.join(' | ')), wrong = (...a) => assert.equal(grade(...a).correct, false, a.join(' | '));
  const slope = 'Give the derivative of sin(x)/x.', quotient = '(x cos(x) − sin(x))/x^2';
  for (const t of ['(xcosx-sinx)/x^2', '(xcos(x)-sin(x))/x^2']) right(quotient, t, slope);
  for (const t of ['(cosx-xsinx)/x^2', 'xcosx-sinx/x^2', '(xsinx-cosx)/x^2']) wrong(quotient, t, slope);
  const turns = 'A point rotates at 40° per second. Convert this to revolutions per minute.';
  right('20/3', '20/3 rpm', turns);
  wrong('20/3', '20/3 rpm', 'What is the speed in meters per second?');
  const cut = 'What is the x-intercept of the line?';
  for (const t of ['x=19/11', '(19/11, 0)']) right('19/11', t, cut);
  for (const t of ['y=19/11', '(0, 19/11)', 'x=11/19']) wrong('19/11', t, cut);
  for (const t of ['y = 7', '(0,7)']) right('7', t, 'What is the y-intercept of the graph?');
  for (const t of ['x=7', '(7,0)']) wrong('7', t, 'What is the y-intercept of the graph?');
  const photons = 'What are the energies of the photons in mega-electron volts?';
  for (const t of ['0.25 MeV and 1 MeV', '0.25 MeV, 1 MeV']) right('0.25 AND 1', t, photons);
  for (const t of ['0.25 keV and 1 keV', '0.25 meV and 1 meV', '0.25 MeV and 2 MeV']) wrong('0.25 AND 1', t, photons);
  wrong('1 AND 3', '1 kg and 3 kg', 'Identify all of the following three that are true, in kilograms: 1) A; 2) B; 3) C.');
  right('+8/3', '+2 2/3');
  for (const t of ['-2 2/3', '+2 1/3']) wrong('+8/3', t);
  for (const t of ['17 years', '17 years old']) right('17', t, 'At what age will he know them all?');
  for (const t of ['18 years old', '17 days']) wrong('17', t, 'At what age will he know them all?');
  const quiz = 'What is the standard deviation of the number of questions he answers correctly?';
  right('2.5', '2.5 questions', quiz);
  for (const t of ['2.5 answers', '3 questions']) wrong('2.5', t, quiz);
  const stars = 'By name or number, arrange these spectral classes by temperature: I. O II. G III. A IV. F';
  right('2,4,3,1', 'GFAO', stars, ['G, F, A, O']);
  wrong('2,4,3,1', 'OAFG', stars, ['G, F, A, O']);
  for (const t of ['9.9e-5', '9.9 x 10^-5']) right('99/1000000', t, 'What is the probability?');
  for (const t of ['9.9e-6', '1e-4']) wrong('99/1000000', t, 'What is the probability?');
  const area = 'What is the area in square inches inside the circle but outside the square?';
  right('32π – 64', '32π - 64 square inches', area);
  for (const t of ['32π - 64 square feet', '32π + 64 square inches']) wrong('32π – 64', t, area);
  const one = 'Name one of the two discoverers of the cosmic microwave background.';
  right('Robert Wilson', 'penzias and wilson', one, ['penzias', 'wilson']);
  wrong('Robert Wilson', 'penzias and bohr', one, ['penzias', 'wilson']);
  const pair = 'Which 2 of these hormones regulate sperm production: luteinizing hormone; estradiol; follicle stimulating hormone';
  right('LUTEINIZING HORMONE; FOLLICLE STIMULATING HORMONE', 'luteinizing and follicle stimulating', pair);
  wrong('LUTEINIZING HORMONE; FOLLICLE STIMULATING HORMONE', 'luteinizing', pair);
  // the packet's own range, in another size of its unit
  const mark = 'About how high will the mark be?';
  for (const t of ['0.95 m', '1.05 meters', '95 cm']) right('100 CENTIMETERS', t, mark, ['BETWEEN 90-110 CENTIMETERS']);
  for (const t of ['2 m', '0.95 cm', '0.95 kg']) wrong('100 CENTIMETERS', t, mark, ['BETWEEN 90-110 CENTIMETERS']);
});

// A third sample of 300 (December 30, 2026).
test('the key said another way: no change, doubles, numbered parts, plurals in a list, refused signs', () => {
  const grade = (key, typed, question = 'What is it?', accept = [], reject = []) => checkAnswer({ format: 'SA', question, answer: { text: key, accept, reject } }, typed);
  const right = (...a) => assert.equal(grade(...a).correct, true, a.join(' | ')), wrong = (...a) => assert.equal(grade(...a).correct, false, a.join(' | '));
  const bob = 'What happens to the period of a simple pendulum when the mass of the pendulum bob is doubled?';
  for (const t of ['stays the same', 'it remains the same', 'unchanged', 'remains constant', 'unaffected', 'no change']) right('NOTHING', t, bob);
  for (const t of ['doubles', 'it increases', 'halves']) wrong('NOTHING', t, bob);
  wrong('NOTHING', 'unchanged', 'What is found inside a perfect vacuum?');
  const factor = 'By what factor does the magnetic field at that point increase?';
  for (const t of ['doubles', 'it doubles', 'twice']) right('2', t, factor);
  for (const t of ['triples', 'halves']) wrong('2', t, factor);
  wrong('2', 'doubles', 'By what factor does the force decrease?');
  const rocks = 'Name the intrusive equivalents of the following extrusive igneous rocks: 1. rhyolite 2. andesite 3. basalt';
  for (const t of ['granite, diorite, gabbro', 'granite; diorite; gabbro', '1) granite 2) diorite 3) gabbro']) right('1. GRANITE 2. DIORITE 3. GABBRO', t, rocks);
  for (const t of ['diorite, granite, gabbro', 'granite, diorite', '1) granite 2) gabbro 3) diorite']) wrong('1. GRANITE 2. DIORITE 3. GABBRO', t, rocks);
  const scid = '1) VDJ Recombination; 2) T-Cell Receptor Excision Circles (TRECs); 3) Adenosine Deaminase (ADA)';
  for (const t of ['1) VDJ recombination 2) TRECs 3) adenosine deaminase', 'VDJ recombination, TREC, ADA']) right(scid, t, 'Answer the following 3 questions.');
  for (const t of ['VDJ recombination, plasmids, ADA', 'VDJ recombination, TRECs']) wrong(scid, t, 'Answer the following 3 questions.');
  wrong('1) Trehalose; 2) Alpha-1,1; 3) Blue', 'Trehalose; Alpha-1,1', 'Answer the following 3 questions.');
  wrong('1) Triclinic, 3) Orthorhombic, AND 4) Hexagonal', '1) Triclinic 2) Orthorhombic 3) Hexagonal', 'Which are Bravais lattices? 1) Triclinic 2) Uniclimic 3) Orthorhombic 4) Hexagonal');
  const folds = 'What are the two most common protein secondary structures?';
  right('Alpha helix and Beta pleated sheet', 'alpha helices and beta pleated sheets', folds);
  wrong('Alpha helix and Beta pleated sheet', 'alpha helices and beta barrels', folds);
  // a refused answer that differs only in its signs isn't the one typed
  const parts = 'What is the indefinite integral of (x^2) * cos(x) with respect to x?', refused = ['x^2 sin x-2x cos x + 2 sin x + C'];
  right('x^2*sin(x) + 2x*cos(x)-2sin(x) + C', 'x^2sinx+2xcosx-2sinx+C', parts, [], refused);
  for (const t of ['x^2sinx-2xcosx+2sinx+C', 'x^2sinx-2xcosx-2sinx+C']) wrong('x^2*sin(x) + 2x*cos(x)-2sin(x) + C', t, parts, [], refused);
  assert.equal(grade('9 + 4√5', '9 - 4√5', 'What is it?', [], ['9-4√5']).rejected, true);
  for (const t of ['2 cosh pi', '2coshpi', '2 cosh(pi)']) right('2cosh(π)', t, 'What is the value of f(π)?');
  for (const t of ['2 sinh pi', 'cosh pi']) wrong('2cosh(π)', t, 'What is the value of f(π)?');
  const share = 'What is the ratio of the area of the circle to the area of the square?';
  right('π/4', 'pi:4', share);
  wrong('π/4', '4:pi', share);
  const axle = 'What is the ideal mechanical advantage of a wheel and axle?';
  right('100', '100:1', axle);
  wrong('100', '1:100', axle);
  wrong('4', '4:1', 'What force, in newtons, is needed to lift the load if the lever has a mechanical advantage of 5?');
  const ramps = 'What is the difference in the work done, if a ball is rolled up both planes?';
  for (const t of ['0 J', '0 joules']) right('0', t, ramps);
  for (const t of ['0 newtons', '5 J']) wrong('0', t, ramps);
  wrong('0', '0 meters', 'The solubility is proportional to the concentration of silver chloride raised to what power?');
  const paper = 'What is the minimum total folds so the paper is at least 1 meter tall?';
  right('21', '21 folds', paper);
  for (const t of ['22 folds', '21 sheets']) wrong('21', t, paper);
});

// A fourth sample of 300 (December 30, 2026).
test('the key said another way: numbered statements, squared units, derived units, roots, nicknames, orders with >', () => {
  const grade = (key, typed, question = 'What is it?', accept = [], reject = []) => checkAnswer({ format: 'SA', question, answer: { text: key, accept, reject } }, typed);
  const right = (...a) => assert.equal(grade(...a).correct, true, a.join(' | ')), wrong = (...a) => assert.equal(grade(...a).correct, false, a.join(' | '));
  const all = 'Identify all of the following three statements that are true: 1) A; 2) B; 3) C';
  for (const t of ['statements 1 and 3', 'numbers 1 and 3']) right('1 AND 3', t, all);
  for (const t of ['statements 1 and 2', 'statement 1', 'statements 1, 2 and 3']) wrong('1 AND 3', t, all);
  right('II ONLY', 'statement II', all);
  wrong('II ONLY', 'statement III', all);
  right('1 AND 3', 'molecules 1 and 3', 'Identify all of the following three molecules that are polar: 1) A; 2) B; 3) C');
  wrong('III ONLY', 'aureus III', 'Identify all of the following three bacteria that stain pink: I. M. leprae II. B. aureus III. E. coli');
  const taxa = 'Rank the following three taxa from most to least inclusive: order, class, family';
  right('CLASS, ORDER, FAMILY', 'class > order > family', taxa);
  wrong('CLASS, ORDER, FAMILY', 'class > family > order', taxa);
  wrong('2, 1, 3', '2 > 1 > 3', 'Order the following three by increasing mass: 1) A; 2) B; 3) C');
  const trig = 'Expand sin(3x).';
  for (const t of ['3sin(x)-4sin(x)^3', '3sinx-4(sinx)^3']) right('3sin(x)-4sin^3(x)', t, trig);
  wrong('sin^2(x)', 'sinx^2', trig);
  const trend = 'What happens to the density with depth at 1) low latitudes; 2) high latitudes?';
  right('INCREASE; REMAINS THE SAME', 'increases; stays the same', trend);
  wrong('INCREASE; REMAINS THE SAME', 'stays the same; increases', trend);
  right('0', 'none', 'How many real roots does the equation have?');
  wrong('0', 'none', 'What is the slope of the line?');
  for (const t of ['negative root 5', '-root 5', 'minus root 5']) right('–√5', t, 'Find the smaller root.');
  for (const t of ['root 5', 'negative root 3']) wrong('–√5', t, 'Find the smaller root.');
  right('(√41)/5', 'root 41 over 5', 'What is the eccentricity of the ellipse?');
  wrong('1/(2√b)', 'square root of 1/(2√b)', 'What is the limit of (√x-√b)/(x-b) as x approaches b?');
  const area = 'What is the area of the square, in square centimeters?';
  for (const t of ['52 cm2', '52 square cm', '52 sq cm', '52 cm^2']) right('52 SQUARE CENTIMETERS', t, area);
  for (const t of ['52 cm', '52 cm3', '52 square m']) wrong('52 SQUARE CENTIMETERS', t, area);
  const units = [['pressure', '40000 Pa', '40000 N/m^2', '40000 N/m'], ['power', '5 W', '5 J/s', '5 J s'], ['work', '5 J', '5 N m', '5 N/m'], ['force', '5 N', '5 kg m/s^2', '5 kg m/s'], ['voltage', '5 V', '5 J/C', '5 C/J'], ['charge', '5 C', '5 A s', '5 A/s']];
  for (const [what, k, t, no] of units) { right(k, t, `What is the ${what}?`); wrong(k, no, `What is the ${what}?`); }
  wrong('24 degrees Celsius', '24 A s', 'What is the final temperature, in degrees Celsius?', ['24 C']);
  wrong('1600 square decimeters', '1600 m^2', 'A cube has a volume of 64 cubic meters. In decimeters, what is the surface area of one of its faces?');
  wrong('9.6 METERS', '9.6 kilometers', 'What is the diameter of the beam 8 kilometers away?', ['9.6']);
  const who = 'Who flew a kite in a thunderstorm?';
  for (const t of ['ben franklin', 'b franklin', 'franklin']) right('Benjamin Franklin', t, who);
  wrong('Benjamin Franklin', 'bob franklin', who);
  wrong('Benjamin', 'ben', 'What was the first name of the scientist Franklin?');
  const limit = 'What is the limit of 1/x as x approaches 0?';
  for (const t of ['not defined', 'dne', 'does not exist']) right('UNDEFINED', t, limit);
  wrong('UNDEFINED', 'does not exist', 'What is f(3)?');
  for (const t of ['(-oo, 4]', '(-infty,4]']) right('(-∞, 4]', t, 'What is the domain?');
  wrong('(-∞, 4]', '(-oo, 4)', 'What is the domain?');
  // what these must not let in
  wrong('10', '10 m', 'What is the moment of inertia of a cylinder with a mass of 5 kilograms and a radius of 2 meters?');
  right('143', '143 m', 'A train is 132 meters long. What must the rest length of the tunnel be?');
  for (const t of ['-√5', 'negative root 5']) wrong('√5 T', t);
  for (const t of ['√5', 'root 5']) right('√5 T', t);
  for (const t of ['790 m^2', '790 square m']) wrong('790 mm', t, 'What is the pressure, in mm of mercury?');
  wrong('7 m^2', '7 mm', 'What is the area?');
  wrong('Josephson junction', 'j junction', 'Which junction, named after a scientist, joins two superconductors?');
  wrong('1, 3', '1 > 3', 'Identify all of the following three changes that raise the pressure: 1) Decreasing volume; 2) Cooling; 3) Adding gas');
});

// December 30, 2026: a fifth sample of 300 questions, and wrong units typed
// after every bare-number key.
test('a number with another unit than the one asked for is wrong; the unit asked for is right in symbols', () => {
  const grade = (text, typed, question, accept = []) => checkAnswer({ id: 1, format: 'SA', question, answer: { text, accept, reject: [] } }, typed).correct;
  const right = (k, t, q, a) => assert.ok(grade(k, t, q, a), `${k} | ${t} | ${q}`);
  const wrong = (k, t, q, a) => assert.ok(!grade(k, t, q, a), `${k} | ${t} | ${q}`);
  const speed = 'To the nearest whole number, 100 kilometers per hour is how many meters per second?';
  right('28', '28 m/s', speed); right('28', '28 meters per second', speed);
  wrong('28', '28 seconds', speed); wrong('28', '28 meters', speed);
  const mass = 'Ibuprofen has a molar mass of 206 grams per mole. How many grams is a 0.2-mole sample of ibuprofen?';
  right('41.2', '41.2 g', mass); right('41.2', '41.2 grams', mass);
  wrong('41.2', '41.2 A', mass); wrong('41.2', '41.2 M', mass);
  const work = 'A block is moved to the coordinates (6, -5) in meters. What is the total amount of work done on the block in joules?';
  for (const t of ['48 J', '48 joules', '48 N m', '48']) right('48', t, work);
  for (const t of ['48 N', '48 m', '48 s']) wrong('48', t, work);
  const times = 'A star with a temperature in kelvins twice that of the Sun emits how many times as much energy as the Sun?';
  right('16', '16 times', times); right('16', '16x', times); wrong('16', '16 K', times);
  const rate = 'The position is x(t), where x is in meters and t is in seconds. In meters per second squared, what is the acceleration at t = 5?';
  right('38', '38 m/s^2', rate); right('38', '38 m/s2', rate); wrong('38', '38 m', rate); wrong('38', '38 s', rate);
  right('0', '0 kJ', 'In joules, how much work is done on the block by gravity?'); wrong('0', '0 N', 'In joules, how much work is done on the block by gravity?');
  const heat = 'What is the final temperature of the water, in degrees Celsius?';
  right('20', '20 C', heat); right('20', '20 °C', heat); wrong('20', '20 J', heat);
  const p = 'What is the momentum, in kilogram meters per second, of an 8 kilogram ball traveling at 5 meters per second?';
  for (const t of ['40 kg*m/s', '40 kg m/s', '40 kg·m/s']) right('40', t, p);
  for (const t of ['40 kg', '40 kg/m/s', '40 m/s', '41 kg*m/s']) wrong('40', t, p);
  const d = 'What is the density of the ball in grams per cubic centimeter?';
  right('2.5', '2.5 g/mL', d); right('2.5', '2.5 g/cm^3', d); wrong('2.5', '2.5 kg/mL', d);
  right('5', '5 Nm', 'In newton-meters, what is the magnitude of the torque produced by the force?');
  right('50', '50 J/K', 'Calculate, to one significant figure, the entropy change for this process in J/K.');
});

test('a fifth sample: units after a root, "between … and …", items without their shared word, a change said as a verb', () => {
  const grade = (text, typed, question = '', accept = []) => checkAnswer({ id: 1, format: 'SA', question, answer: { text, accept, reject: [] } }, typed).correct;
  const right = (k, t, q, a) => assert.ok(grade(k, t, q, a), `${k} | ${t} | ${q}`);
  const wrong = (k, t, q, a) => assert.ok(!grade(k, t, q, a), `${k} | ${t} | ${q}`);
  right('10√3', '10√3 m/s', 'In meters per second, how fast is it moving?');
  right('10√3', '10rt3', 'In meters per second, how fast is it moving?');
  wrong('10√3', '10√3 m', 'In meters per second, how fast is it moving?');
  right('PFK-1', 'pfk1', 'What enzyme is the main point of control of glycolysis?');
  right('1000 HZ', '10^3 Hz', 'What is the frequency?');
  right('2', 'square', 'The energy is proportional to the amplitude raised to what power?');
  wrong('2', 'cube', 'The energy is proportional to the amplitude raised to what power?');
  right('0 TO 14', 'between 0 and 14', 'What is the range of the pH scale?');
  wrong('0 TO 14', 'between 1 and 14', 'What is the range of the pH scale?');
  const beta = 'What change takes place in the nucleus in beta minus decay?';
  right('THE CHANGE OF A NEUTRON TO A PROTON', 'a neutron turns into a proton', beta);
  right('THE CHANGE OF A NEUTRON TO A PROTON', 'neutron -> proton', beta);
  wrong('THE CHANGE OF A NEUTRON TO A PROTON', 'a proton turns into a neutron', beta);
  const acids = 'Order the following three acids from strongest to weakest: 1) Acetic acid; 2) Sulfuric acid; 3) Hydrochloric acid.';
  right('3, 2, 1', 'hydrochloric, sulfuric, acetic', acids);
  wrong('3, 2, 1', 'sulfuric, hydrochloric, acetic', acids);
  // "I only" was read as a person's initial where the question names scientists
  const found = 'Two scientists found which of the following: I. Helium; II. Neon; IV. Argon?';
  wrong('IV ONLY', 'I only', found); wrong('II only', 'I only', found);
  // a unit of concentration on a question about time
  wrong('100 seconds', '100 M', 'The solution is 2 molar. How long will the reaction take?');
});

// December 30, 2026: a sixth sample of 300 questions, and labelled answers
// with the values at the wrong labels
test('a sixth sample: roots said in words, thousands with a k, matching and labelled answers', () => {
  const check = (text, typed, question = '', accept = []) => checkAnswer({ id: 1, format: 'SA', question, answer: { text, accept, reject: [] } }, typed);
  const right = (k, t, q, a) => assert.ok(check(k, t, q, a).correct, `${k} | ${t} | ${q}`);
  const wrong = (k, t, q, a) => assert.ok(!check(k, t, q, a).correct, `${k} | ${t} | ${q}`);
  for (const t of ['3root3', '3rad3', '3 rad 3', '3 root 3']) right('3√3', t, 'What is the area?');
  for (const t of ['3root2', '2rad3', '3 rad']) wrong('3√3', t, 'What is the area?');
  // the right number, not simplified, is Close
  for (const [k, t] of [['√2/2', '1/√2'], ['10√17/17', '10/sqrt(17)'], ['4√2', '√32']]) assert.equal(check(k, t, 'What is the length?').close, true, `${k} | ${t}`);
  assert.ok(!check('√2/2', '1/√3', 'What is the length?').close);
  right('60,000', '60k', 'How many people live there?'); wrong('60,000', '6k', 'How many people live there?'); wrong('0', '0k', 'How many are left?');
  right('ENDPOINT', 'the end point', 'What is it called when the indicator changes color?');
  for (const t of ['reals', 'ℝ', 'all real numbers', '-inf < x < inf']) right('ALL REALS', t, 'What is the domain?');
  for (const t of ['real', 'positive reals', '0 to infinity']) wrong('ALL REALS', t, 'What is the domain?');
  right('2^3 × 3^2 × 5', '2*2*2*3*3*5', 'What is the prime factorization of 360?'); wrong('2^3 × 3^2 × 5', '2*2*3*3*5', 'What is the prime factorization of 360?');
  const far = 'Rank the following three distances from largest to smallest: 1) 10 kiloparsecs; 2) 50 kiloparsecs; 3) 80 kiloparsecs.';
  right('3, 2, 1', '80, 50, 10', far); wrong('3, 2, 1', '50, 80, 10', far);
  // matching: by the pairs, whichever way round they are typed
  const shapes = 'Match the shapes: 1. spherical 2. twisted 3. rod A. spirochete B. coccus C. bacillus';
  for (const t of ['BAC', 'b a c', '1B 2A 3C', '1. b, 2. a, 3. c', 'A-2, B-1, C-3']) right('1. B 2. A 3. C', t, shapes);
  for (const t of ['ABC', '1A 2B 3C', '1: B; 2: C; 3: A', 'A-1, B-2, C-3', 'A, B, C']) wrong('1. B 2. A 3. C', t, shapes);
  // each value at its own label
  const mean = 'What are the mean and median of the first 6 positive integers that are not prime?';
  for (const t of ['mean 19/3, median 7', 'median = 7, mean = 19/3', 'the mean is 19/3 and the median is 7']) right('MEAN IS 19/3 AND MEDIAN IS 7', t, mean);
  for (const t of ['mean 7, median 19/3', 'median is 19/3 and mean is 7']) wrong('MEAN IS 19/3 AND MEDIAN IS 7', t, mean);
  right('FIRST: OLIVINE, LAST: QUARTZ', 'last quartz, first olivine'); wrong('FIRST: OLIVINE, LAST: QUARTZ', 'first quartz, last olivine');
});

// December 31, 2026, the owner's rule: a missing apostrophe or dash is right,
// a misspelling is Close
test('an apostrophe or a dash left out is right, a misspelling is Close', () => {
  const check = (text, typed) => checkAnswer({ id: 1, format: 'SA', question: 'What is it called?', answer: { text, accept: [], reject: [] } }, typed);
  for (const [k, t] of [["SNELL'S LAW", 'snells law'], ['Hess’s Law', 'hesss law'], ['Herbig–Haro objects', 'herbigharo objects'], ['Herbig–Haro objects', 'herbig haro objects'],
    ['Debye-Hückel Theory', 'debyehuckel theory'], ['GAY-LUSSAC’S LAW', 'gaylussacs law'], ['BRØNSTED-LOWRY THEORY', 'bronstedlowry theory'], ['X-RAY', 'xray'],
    ['WNT/BETA-CATENIN SIGNALING PATHWAY', 'wnt betacatenin signaling pathway']]) assert.ok(check(k, t).correct, `${k} | ${t}`);
  for (const [k, t] of [["SNELL'S LAW", 'snels law'], ['CLIMATE', 'climite'], ["HAMMOND'S POSTULATE", 'hammonds postulite'], ['ISOTOPES', 'isotopis']]) {
    assert.ok(!check(k, t).correct, `${k} | ${t}`); assert.equal(check(k, t).close, true, `${k} | ${t}`);
  }
  for (const [k, t] of [['SULFATE', 'sulfite'], ['COPPER NITRATE', 'copper nitrite'], ['-i-j + k', '-ij + k'], ['xy–yz', 'xyyz'], ['TETRATHIONATE', 'tetrathionite']]) assert.ok(!check(k, t).correct && !check(k, t).close, `${k} | ${t}`);
  for (const [k, t] of [['HYPOTHESES', 'hypothesis'], ['TESTIS', 'testes']]) assert.ok(check(k, t).correct, `${k} | ${t}`);
});

// December 31, 2026, the owner's rule: a hyphen typed as a space (or left
// out) and a missing 's pass in multiple choice too
test('a hyphen as a space and a missing \'s are right, in multiple choice too', () => {
  const mc = (right, others = ['Alpha', 'Beta', 'Gamma']) => ({ question: 'Which is it?', format: 'MC', choices: { W: right, X: others[0], Y: others[1], Z: others[2] }, answer: { text: right, letter: 'W', accept: [], reject: [] } });
  const grade = (right, typed, others) => checkAnswer(mc(right, others), typed).correct;
  for (const [right, typed] of [["Ohm's Law", 'ohm law'], ["Ohm's Law", 'ohms law'], ["Ohm's Law", 'W) ohm law'], ['Charles’s Law', 'charles law'], ["Stokes' theorem", 'stokes theorem'], ['Chi-squared test', 'chi squared test'], ['Diels-Alder reaction', 'dielsalder reaction'], ['Volt-meter', 'volt meter'],
    ['Cl-37', 'cl 37'], ['Bi-209', 'Bi 209'], ['kg-m/s', 'kg m/s'], ['X-Ray Absorption', 'xray absorption'], ["A planet's L1 point", 'a planet L1 point']]) assert.ok(grade(right, typed), `${typed} for ${right}`);
  for (const [right, typed] of [['x-5', 'x 5'], ['1-cos(x)', '1 cos(x)'], ["Ohm's Law", 'ohm'], ["Ohm's Law", 'law'], ["It's a base", 'it a base']]) assert.ok(!grade(right, typed), `${typed} for ${right}`);
  // when it could be two choices, it is neither
  assert.ok(!grade('C-C', 'C C', ['C=C', 'C≡C', 'C-H']));
  assert.ok(!grade('+Q', 'Q', ['−Q', '0', '+2Q']));
  for (const t of ['ΔG = ΔH TΔS', 'ΔG = ΔH*T ΔS']) assert.ok(!grade('ΔG = ΔH-TΔS', t, ['ΔG = TΔS-2ΔH', 'ΔG = ΔH*T-ΔS', 'ΔG = (ΔH*T*ΔS)/2']), t);
  assert.ok(!grade("Hooke's law", 'hooke-law', ["Hooke law", 'Beta', 'Gamma']) && !grade('Re-form', 'reform it', ['Reform', 'Beta', 'Gamma']));
  const sa = (k, t) => checkAnswer({ id: 1, format: 'SA', question: 'What isotope is it?', answer: { text: k, accept: [], reject: [] } }, t);
  for (const [k, t] of [['He-4', 'he 4'], ['Mo-99', 'Mo 99'], ['Rf-267', 'rf 267'], ['C-14', 'c 14']]) assert.ok(sa(k, t).correct, `${t} for ${k}`);
  for (const [k, t] of [['He-4', 'he 3'], ['Mo-99', 'Tc 99']]) assert.ok(!sa(k, t).correct, `${t} for ${k}`);
});
