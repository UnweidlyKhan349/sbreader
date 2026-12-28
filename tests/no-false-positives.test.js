// Wrong answers that used to be graded right, one test for each kind found
// when the whole bank was typed at the grader (December 23, 2026), with the
// right answers next to them that have to keep passing.
// `node tools/false-positives.js` types millions more.
// Run with `node --test tests/`.
const test = require('node:test');
const assert = require('node:assert');
const { loadCorpus } = require('./helpers');

require('../js/answer-check.js');
const A = globalThis.SBAnswer;
const sa = (text, question = 'Q?', accept = []) => ({ question, format: 'SA', choices: null, answer: { text, letter: null, accept, reject: [] } });
const mc = (right) => ({ question: 'Which of the following?', format: 'MC', choices: { W: 'zinc', X: right, Y: 'copper', Z: 'tin' }, answer: { text: right, letter: 'X', accept: [], reject: [] } });
const right = (q, typed) => assert.ok(A.checkAnswer(q, typed).correct, `${typed} should be right for ${q.answer.text}`);
const wrong = (q, typed) => assert.ok(!A.checkAnswer(q, typed).correct, `${typed} should not be right for ${q.answer.text}`);
const close = (q, typed) => { const g = A.checkAnswer(q, typed); assert.ok(!g.correct && g.close, `${typed} should be Close for ${q.answer.text}`); };

test('multiple choice: a sign, slash or comparison left out or changed is not the choice', () => {
  for (const [choice, typed] of [
    ['x + 5', 'x 5'], ['x + 5', 'x - 5'], ['- mgh', 'mgh'], ['Ag^+', 'Ag'], ['Ag +', 'Ag'], ['Na^(+)', 'Na'], ['S^(2−)', 'S2'],
    ['1/log(a)', '1 log(a)'], ['F << 1', 'F 1'], ['x^6 – 3', 'x^6 3'], ['1 × 10^-7', '1 10^-7'], ['1 × 10^-7', '1 × 10^7'], ['-2', '2'],
    ['Stress over strain', 'stress strain'], ['C=O', 'C-O'], ['C≡N', 'C=N'], ['x ≤ 5', 'x < 5'], ['y = |x-10|', 'y = x-10'], ['±3', '3'], ['π*', 'π'], ['ln|x| + C', 'ln x + C'],
  ]) wrong(mc(choice), typed);
  for (const [choice, typed] of [
    ['x + 5', 'x+5'], ['- mgh', '-mgh'], ['Ag^+', 'Ag+'], ['S^(2−)', 'S2-'], ['1 × 10^-7', '1x10^-7'], ['1 × 10^-7', '1e-7'], ['+2', '2'], ['-2', 'negative 2'],
    ['Stress over strain', 'stress/strain'], ['2-butanol', '2 butanol'], ['Bose-Einstein', 'bose einstein'], ['U-235', 'U 235'], ['x ≤ 5', 'x <= 5'], ['60%', '60'], ['60%', '60 percent'],
    ['L mol^-1 s^-1', 'L mol-1 s-1'], ['8x^4', '8x4'], ['1/a × log_b c', '1/a * log_b c'], ['G1/S checkpoint', 'G1 S checkpoint'], ['x = 5', 'x 5'],
  ]) right(mc(choice), typed);
});

test('"identify all": another set of items, by number or name, is wrong', () => {
  const gates = 'Identify all of the following 3 logic gates he could have used: 1) AND; 2) XOR; 3) XNOR';
  right(sa('2 AND 3', gates), '2 AND 3');
  right(sa('2 AND 3', gates), 'xor and xnor');
  for (const typed of ['1 and 2', 'and and xor', 'and, xor, xnor', 'xor']) wrong(sa('2 AND 3', gates), typed);
  const cells = 'Identify all of the following three cells made in the bone marrow: 1) Neutrophils; 2) Monocytes; 3) Neurons.';
  right(sa('1 AND 2', cells), 'neutrophils and monocytes');
  for (const typed of ['neutrophils', 'neutrophils, monocytes, neurons', 'monocytes and neurons', '1-3', '-1, -2']) wrong(sa('1 AND 2', cells), typed);
});

test('a ranking typed as names keeps its order', () => {
  const q = 'Order the following three functions by their values at x = 1, from smallest to largest: x, sin x, tan x.';
  right(sa('sin x, x, tan x', q), 'sin x, x, tan x');
  wrong(sa('sin x, x, tan x', q), 'x, sin x, tan x');
  const l = '1) What element is it? 2) What colors are its flame and its oxide, respectively?';
  right(sa('1) Copper; 2) Blue, red', l), 'copper; blue, red');
  wrong(sa('1) Copper; 2) Blue, red', l), 'copper; red, blue');
});

test('a word that is a last name passes only for a person', () => {
  right(sa('Albert Einstein', 'What physicist proposed general relativity?'), 'einstein');
  wrong(sa('Dark matter', 'What makes up most of the matter in a galaxy?'), 'matter');
  wrong(sa('Oort cloud', 'Scientists who study comets believe they come from what region?'), 'cloud');
});

test('part of a name is Close, unless the question asks for the rest', () => {
  close(sa('White dwarf', 'What does the Sun become long before it is a black dwarf?'), 'white');
  // (dropping the word that says the thing, or a word that is another thing alone)
  close(sa('Cell wall', 'What rigid layer lies outside a plant cell membrane?'), 'wall');
  close(sa('Carbon dioxide', 'What gas has one carbon and two oxygen atoms?'), 'dioxide');
  close(sa('Specific gravity', 'What is the common scientific term for the ratio of the density of a material to that of water at 4°C?', ['relative density']), 'relative');
  close(sa('Temperature', 'Which of these sets the internal energy of an ideal gas: temperature, pressure or volume?', ['absolute temperature']), 'absolute');
  wrong(sa('Conservation of energy', 'What law is the first law of thermodynamics a form of?'), 'conservation');
  wrong(sa("Kepler's first law", 'What law says that planets orbit in ellipses?', ["Kepler's law of ellipses"]), "kepler's");
  close(sa("Kirchhoff's junction rule", 'What rule says the currents into a junction add to those out of it?'), "kirchhoff's");
  wrong(sa('Work-energy theorem', 'What theorem says the work done on an object is its change in energy?'), 'work');
  wrong(sa('Hydrogen peroxide', 'What compound do cells break down with catalase?'), 'hydrogen');
  wrong(sa('5!', 'What is 5 factorial?'), '5');
  wrong(sa('130 light years', 'How far away is it, in light years?'), '130 light');
  right(sa('Pacific plate', 'What is the name of the largest tectonic plate?'), 'pacific');
  right(sa('Surface wave', 'What is the term for a seismic wave that travels along the ground?'), 'surface');
  for (const [key, typed] of [['Ursa Major', 'ursa'], ['Beta plus', 'beta'], ['Type A', 'type']]) wrong(sa(key), typed);
});

test('a number keeps all its words, its sign and its kind', () => {
  wrong(sa('ONE AND ONE-HALF'), 'one half');
  right(sa('ONE AND ONE-HALF'), 'one and one half');
  wrong(sa('28', 'What is 4 times 7?'), '28 percent');
  wrong(sa('28', 'What is 4 times 7?'), '$28');
  wrong(sa('4h/(3mc)'), '4H');
  wrong(sa('4h/(3mc)', 'Q?', ['4h/3mc']), '4H');
});

test('a unit the question only mentions is not the one it asks for', () => {
  const q = 'A 1 kilogram mass hangs from a spring. How far does the spring stretch, in meters?';
  right(sa('2.5', q), '2.5 meters');
  right(sa('2.5', q), '2.5');
  wrong(sa('2.5', q), '2.5 kilograms');
  wrong(sa('2.5', q), '2.5 seconds');
});

test('an ending is only dropped when it makes a plural', () => {
  for (const [key, typed] of [['SILICA', 'silicon'], ['BORON', 'bora'], ['PLANES', 'plan'], ['TESTES', 'test'], ['SPINES', 'spin'], ['TAXIS', 'taxes'], ['MINUS', 'mini'], ['HAFNIUM', 'hafnia']]) wrong(sa(key), typed);
  for (const [key, typed] of [['NUCLEI', 'nucleus'], ['TESTES', 'testis'], ['MITOCHONDRIA', 'mitochondrion'], ['BACTERIA', 'bacterium'], ['VOLCANOES', 'volcano'], ['LENS', 'lenses'], ['HYPOTHESIS', 'hypotheses'], ['PHENOMENON', 'phenomena']]) right(sa(key), typed);
});

test('short answers: a sign, a slash or a comparison changed is wrong, left out is Close', () => {
  const near = (q, typed) => { const g = A.checkAnswer(q, typed); assert.ok(!g.correct && g.close, `"${typed}" for ${q.answer.text} should be Close`); };
  wrong(sa('x + 5'), 'x - 5');
  near(sa('x + 5'), 'x 5');
  wrong(sa('1/[A] vs time'), '1*[A] vs time');
  right(sa('1/[A] vs time'), '1 / [A] vs time');
  right(sa('-1/4', 'Q?', ['-.25']), '-.25');
  right(sa('1: √2'), '1:√2');
  wrong(sa('2'), '-2');
  wrong(sa('PI = 1'), 'pi = 2');
  right(sa('XOR AND XNOR', 'Which two gates …?'), 'xnor and xor');
  wrong(sa('XOR AND XNOR', 'Which two gates …?'), 'xor and and');
});

test('numbers: percents, units, decimals and ratios of another size are wrong', () => {
  wrong(sa('10%', 'What percent of the energy is passed on?'), '1%');
  wrong(sa('0.100'), '100');
  wrong(sa('18'), '.18');
  wrong(sa('4 : π'), '4');
  wrong(sa('3', 'What is the ratio of the radii?', ['3 to 1']), '1:3');
  right(sa('3', 'What is the ratio of the radii?', ['3 to 1']), '3 to 1');
  wrong(sa('3 M', 'What is the molarity?'), '3 meters');
  wrong(sa('6'), '2 × 10^614');
  wrong(sa('5 and -5', 'What are the solutions?'), '5');
});

test('one answer for each item, or an order in other words, is held to its order', () => {
  const each = sa('RED, VIOLET, YELLOW', 'Give the color of the flame produced by each of the following three elements. 1) Lithium 2) Potassium 3) Sodium');
  right(each, 'red, violet, yellow');
  wrong(each, 'yellow, violet, red');
  const tail = sa('REGULATOR, CONFORMER, CONFORMER', 'State whether each given animal is a temperature conformer or regulator: river otter, bass, rotifer.');
  right(tail, 'regulator, conformer, conformer');
  wrong(tail, 'conformer, conformer, regulator');
  const blanks = sa('HYPOTHALAMUS, PITUITARY', 'Antidiuretic hormone is produced in the ___ and stored in the ___ gland');
  right(blanks, 'hypothalamus, pituitary');
  wrong(blanks, 'pituitary, hypothalamus');
  for (const q of ['In what order do tRNA molecules go through the three sites?', 'State the order in which they go through the ribosome.', 'List the following in correct chronological order: P site, E site, A site']) {
    right(sa('A SITE, P SITE, E SITE', q), 'a site, p site, e site');
    wrong(sa('A SITE, P SITE, E SITE', q), 'e site, p site, a site');
  }
  // a set, and answers that say which is which, in any order
  right(sa('1, 2, 4', 'Identify all of the following that are true: 1) a; 2) b; 3) c; 4) d'), '4, 2, 1');
  right(sa('CROW: OMNIVORE, BEAR: CARNIVORE, COW: HERBIVORE', 'Classify each of the following animals: crow, bear, cow.'), 'cow: herbivore, crow: omnivore, bear: carnivore');
  wrong(sa('NONE OF THE ABOVE'), 'none of the above zebra');
});

test('one answer more than the key has is not right', () => {
  const stars = sa('ALTAIR AND DENEB', 'Name the two stars that form the Summer Triangle with Vega.');
  right(stars, 'deneb and altair');
  wrong(stars, 'altair, deneb, vega');
  const two = sa('ANY 2 OF: NICKEL, COBALT, COPPER', 'Name two metals …');
  right(two, 'cobalt, nickel');
  wrong(two, 'iron, cobalt, nickel');
  const cells = sa('NEUTROPHIL; BASOPHIL', 'Name all of the following 4 cells that are leukocytes: neutrophil; basophil; melanocyte; macrophage');
  right(cells, 'basophil, neutrophil');
  wrong(cells, 'neutrophil basophil melanocyte');
});

test('saying the question back is not an answer', () => {
  wrong(sa('GLOBAL POSITIONING SYSTEM', 'What does "GPS" stand for?'), 'GPS');
  wrong(sa('RUBIDIUM', 'What is the element represented by the symbol Rb?'), 'Rb');
  wrong(sa('1.875', 'Express the fraction 15/8 as a decimal.'), '15/8');
  wrong(sa('GUARD (CELLS)', 'What is the name of the cells that surround the stomata of plants?'), 'cells');
  right(sa('GUARD (CELLS)', 'What is the name of the cells that surround the stomata of plants?'), 'guard');
  wrong(sa('ELECTRON NEUTRINO', 'What other particle, a type of neutrino, is radiated in electron capture?'), 'electron');
  // a choice the question offers, a number in words, the kind of thing left off
  right(sa('LOWER', 'Is the resistance lower or higher?'), 'lower');
  right(sa('1/2', 'It moves half as far. By what factor does the work change?'), 'half');
  right(sa('O HORIZON', 'What soil horizon is mostly organic matter?', ['organic horizon']), 'organic');
});

test('another thing with nearly the same name is not right', () => {
  wrong(sa('URACIL', 'Which base is in RNA only?', ['U']), 'uranium');
  right(sa('URACIL', 'Which base is in RNA only?', ['U']), 'U');
  wrong(sa('NITRO', 'TNT is explosive because of what functional group?', ['NO2']), 'nitrogen dioxide');
  wrong(sa('CRITICAL DENSITY', 'The mass density of a closed universe exceeds what parameter?'), 'critical mass');
  wrong(sa('NEUTRON STAR', 'What type of star is a pulsar?'), 'neutrons');
  right(sa('NEUTRON STAR', 'What type of star is a pulsar?'), 'neutron stars');
});

// ---- The stored accepts themselves ----
const { questions } = loadCorpus();
const short = questions.filter((q) => q.format !== 'MC' && !q.choices);
// The rankings whose items tie or whose sources differ (see
// docs/data-history.md): both orders are right. In 38507 the positrons count
// or not, by whether the net reaction is written before they annihilate; in
// 23758 the inertial frame does, by whether it is taken for granted.
// 102678: only some DNA polymerases have the 5' to 3' exonuclease.
// 70840: the sacrum and the lumbar spine both have five vertebrae.
const TWO_ORDERS = new Set(['127329', '23758', '38507', '21428', '26706', '28258', '24468', '12677', '45017', '45623', '51846', '52004', '102678', '87894', '88152', '88191', '70840']);

test('no accept of a numbered question names other items than its key', () => {
  const bad = [];
  for (const q of short) {
    const n = A.detectItemCount(q.question);
    if (!n || TWO_ORDERS.has(String(q.id))) continue;
    const ranked = A.isRankingQuestion(q.question);
    const items = (t) => {
      const s = String(t).trim();
      if (/^all$/i.test(s)) return Array.from({ length: n }, (_, i) => i + 1).join();
      if (!/^[1-9](?:(?:\s*[,&]\s*|\s+and\s+|\s*,\s*and\s+)[1-9])*(?:\s+only)?$/i.test(s)) return null;
      const d = s.match(/[1-9]/g);
      return (ranked ? d : d.sort()).join();
    };
    const key = items(q.answer.text);
    if (!key) continue;
    for (const a of q.answer.accept || []) { const got = items(a); if (got && got !== key) bad.push(`${q.id}: "${a}" for "${q.answer.text}"`); }
  }
  assert.deepStrictEqual(bad, []);
});

test('no accept of a number is only its unit, and none is a fragment', () => {
  const UNIT = /^(?:square |cubic )?(?:meters?|centimeters?|kilometers?|grams?|kilograms?|newtons?|joules?|watts?|volts?|amps?|amperes?|ohms?|hertz|hz|(?:micro)?farads?|seconds?|minutes?|hours?|days?|years?|pounds?|feet|inches|miles|liters?|moles?|kelvins?|degrees?(?: celsius)?|pascals?|percent|coulombs?|teslas?)(?: per second(?: squared)?)?$/i;
  const bad = [];
  for (const q of short) {
    for (const a of q.answer.accept || []) {
      const s = String(a).trim();
      if (/^[\d.,\s×^−–-]+$/.test(q.answer.text) && UNIT.test(s) && !(q.answer.text === '2' && /^second$/i.test(s))) bad.push(`${q.id}: "${s}" for "${q.answer.text}"`);
      // left over from splitting an answer line at a comma or a slash
      if (/^(?:respectively|or|and|also|the)$/i.test(s) || /\b(?:nor|and|or|for)$/i.test(s) && s.length > 5 && !/\bgates?\b|logical/i.test(q.question) && !/\b(?:and|or|nor|for)$/i.test(q.answer.text)) bad.push(`${q.id}: "${s}" for "${q.answer.text}"`);
    }
  }
  assert.deepStrictEqual(bad, []);
});

test('reading an answer again in plainer writing lets nothing wrong in', () => {
  wrong(sa('x^2', 'Simplify x^0.8 · x^1.2.'), 'x+2');
  wrong(sa('sp^3', 'What is the hybridization of the carbon atoms?'), 'sp-3');
  right(sa('Ca^(2+)', 'What ion does calcium form?'), 'Ca+2');
  wrong(sa('2, 3', 'Select all of the following four numbers that are prime: 1) 1; 2) 2; 3) 3; 4) 4'), '2/3');
  wrong(sa('5a^4b', 'What is the second term in the binomial expansion of (a+ b)^5?'), '5');
  wrong(sa('59/18', 'Change the following mixed number into an improper fraction: 3 5/18'), '3 5/18');
  wrong(sa('W = 14 and L = 28'), 'W / 14 and L = 28');
  wrong(sa('TYPE IA', 'What type of supernova is it?', ['1a']), 'a');
  wrong(sa('ARCHAEA', 'What domain are methanogens in?', ['archaeans']), 'archean');
  wrong(sa('(1/2)e^(2x) + 7x + C', 'What is the integral of e^(2x) + 7?'), '(1/2)e^(2x) + 0.7x + C');
  wrong(sa('2π-2√3'), '2π-2√-3');
  wrong(sa('$0.45', 'What is his average profit?'), '$-0.45');
  wrong(sa('TYPE IA', 'What type of supernova is a standard candle?', ['1a']), '1');
  // a name made of the question's own words needs its "law"
  const areas = sa("KEPLER'S SECOND LAW", 'Which law states that a line from a planet to the Sun sweeps out equal areas in equal times?', ['law of equal areas']);
  wrong(areas, 'equal areas');
  right(areas, 'law of equal areas');
  // a minus between capitals in a formula, taken for the hyphen of a name
  wrong(sa('P LN(P)-P'), 'P LN(P)P');
  wrong(sa('ΔG = ΔH-TΔS'), 'ΔG = ΔHTΔS');
  right(sa('ΔG = ΔH-TΔS'), 'delta G = delta H - T delta S');
});

// December 28, 2026: the abbreviation a key gives in brackets stands for the
// whole key only when the key is one thing and the bracket is its abbreviation.
test('a bracket at the end of a key is not the whole answer when it is about one part', () => {
  wrong(sa('I) NOCTILUCENT; II) 2 (50–70°); III) Y (RADIO)', 'I) What is this cloud? II) At which latitudes is it visible? III) Which wavelength does it reflect most?'), 'radio');
  wrong(sa('GRAVITY; ELECTROMAGNETISM; STRONG (FORCE); WEAK (FORCE)', 'What are the four basic interactions of the universe?'), 'force');
  wrong(sa('DEOXYRIBONUCLEIC ACID (DNA) AND RIBONUCLEIC ACID (RNA)', 'What are the two types of nucleic acids?'), 'RNA');
  wrong(sa('NITROGEN (N2), OXYGEN (O2), AND ARGON (AR)', 'Name the top three gases in the atmosphere.'), 'Ar');
  wrong(sa('LAURASIA, GONDWANA(LAND)', 'What two supercontinents split from Pangaea?'), 'land');
  wrong(sa('Tetraamminecopper(II)', 'Name this complex ion.'), 'II');
  wrong(sa('Potassium hexacyanoferrate (III)', 'What is the systematic name for K3Fe(CN)6?'), 'III');
  right(sa('P(III)', 'What is the most likely oxidation state of phosphorus?'), 'III');
  right(sa('Radio Frequency Identification Device (RFID)'), 'RFID');
  right(sa('INDOLE-3-BUTYRIC ACID (IBA)', 'What auxin is sold as a rooting product?'), 'IBA');
  right(sa('TETRAMETHYLSILANE (TMS)', 'What is the reference compound in proton NMR?'), 'tms');
});

// December 28, 2026: an answer in parts is right only with each part in its
// place. The same words shared out another way used to pass.
test('the parts of an answer typed under each other are not right', () => {
  const circle = sa('CENTER: (-3, 4); RADIUS: 3', 'What are the center and radius, respectively, of a circle with the formula (x + 3)^2 + (y – 4)^2 = 9?');
  wrong(circle, '(3,-4) and 3');
  right(circle, '(-3, 4) and 3');
  const ursus = sa('GENUS- URSUS, SPECIES- AMERICANUS', 'For the organism Ursus Americanus, which word is the genus and which is the species?', ['ursus, americanus', 'genus ursus species americanus']);
  wrong(ursus, 'genus americanus species ursus');
  right(ursus, 'genus ursus species americanus');
  const skin = sa('polar ionic head, nonpolar tail', 'Describe the polar qualities of a cell membrane phospholipid.', ['hydrophilic head, hydrophobic tail', 'polar head and nonpolar tail']);
  wrong(skin, 'nonpolar head, polar tail');
  right(skin, 'polar head, nonpolar tail');
  const strain = sa('Strains are stretching/tearing of muscles; sprains are stretching/tearing of ligaments', 'What is the difference between strains and sprains?', ['STRAINS: MUSCLES; SPRAINS: LIGAMENTS']);
  wrong(strain, 'strains: ligaments; sprains: muscles');
  right(strain, 'strains: muscles; sprains: ligaments');
  const balls = sa('5 to the right, 8 to the left', 'How many will be going in each direction?', ['5 right and 8 left']);
  wrong(balls, '8 right and 5 left');
  right(balls, '5 right and 8 left');
  right(balls, '8 left and 5 right');
  const trend = sa('Increases left to right and decreases from the top to the bottom', 'What are the periodic table trends for ionization energy?', ['INCREASES LEFT TO RIGHT; DECREASES TOP TO BOTTOM']);
  wrong(trend, 'decreases left to right; increases top to bottom');
  right(trend, 'increases left to right; decreases top to bottom');
  const gametes = sa('MALE = SPERM; FEMALE = EGG', 'Name the male and female gametes.');
  wrong(gametes, 'male = egg; female = sperm');
  right(gametes, 'sperm and egg');
  const quarks = sa('TWO UPS AND ONE DOWN', 'What are the quark constituents of protons?', ['uud', '2 up and 1 down', 'two up quarks and one down quark']);
  wrong(quarks, 'two downs and one up');
  right(quarks, 'two up quarks and one down quark');
});

test('half of a plus-or-minus answer, a sign changed or a ratio turned over is not right', () => {
  const roots = sa('2 AND -2', 'What are the real roots of the function f(x) = x^4 - 16?', ['±2']);
  wrong(roots, '2');
  wrong(roots, '-2');
  right(roots, '±2');
  right(roots, '-2 and 2');
  wrong(sa('{3, -3}', 'What is the solution set of 6 + |x| = 9?', ['+-3']), '-3');
  const zeros = sa('x=3 or -4', 'Find the zeros of: 3x^2+3x-36=0', ['3, -4', '-4 and 3']);
  wrong(zeros, '-3 or 4');
  right(zeros, '-4 or 3');
  wrong(sa('−5', 'What is the absolute magnitude of star X?', ['-5 magnitude']), '5');
  const ratio = sa('1 TO 8', 'What is the ratio of the orbital periods of particle A to particle B?', ['1:8', '1/8']);
  wrong(ratio, '8:1');
  right(ratio, '1:8');
});
