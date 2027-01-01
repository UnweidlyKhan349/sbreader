// The reveal types math already formatted: it's given renderMathHTML's
// output and shows it one visible character at a time.
const test = require('node:test');
const assert = require('node:assert');
require('../js/data.js');
const { visibleTruncate, visibleLength, msPerUnit, wordUnits, schedule, normalizeSpeed } = require('../js/reveal.js');

const render = (s) => globalThis.SBData.renderMathHTML(s);
// Every prefix the reveal would show, in order.
const frames = (html) => Array.from({ length: visibleLength(html) + 1 }, (_, n) => visibleTruncate(html, n));

test('a superscript types in raised, never as a caret (AVES 2 RR 3 B12)', () => {
  const html = render('s(t) = (3t^2 – t)i + 4tj');
  for (const f of frames(html)) assert.ok(!f.includes('^'), f);
  assert.ok(frames(html).some((f) => f.endsWith('3t<sup>2</sup>')));
  assert.strictEqual(visibleTruncate(html, visibleLength(html)), html);
});

test('every frame is well formed: open tags are closed again', () => {
  for (const s of ['Fe^(2+) + 2e^- → Fe', 'CO2 and H2O', 'x^4*e^{-x}', 'Σn=1^∞ (−1)^(n+1)/n^2', 'OH^-(aq) &lt; 5']) {
    for (const f of frames(render(s))) {
      const opens = (f.match(/<(sup|sub)[ >]/g) || []).length;
      const closes = (f.match(/<\/(sup|sub)>/g) || []).length;
      assert.strictEqual(opens, closes, f);
    }
  }
});

test('entities count as one character and are never cut in half', () => {
  const html = render('a < b & c');
  assert.strictEqual(visibleLength(html), 9);
  for (const f of frames(html)) assert.ok(!/&[a-z#0-9]*$/i.test(f), f);
});

test('the renderer raises ∞, degree signs, braced groups and charges before a state label', () => {
  assert.strictEqual(render('Σn=1^∞'), 'Σn=1<sup>∞</sup>');
  assert.strictEqual(render('ΔH^°'), 'ΔH<sup>°</sup>');
  assert.strictEqual(render('e^{-x}'), 'e<sup>-x</sup>');
  assert.strictEqual(render('OH^-(aq)'), 'OH<sup>-</sup>(aq)');
  assert.strictEqual(render('e^-(x)'), 'e^-(x)');
});

test('words are timed with QB Reader\'s reading-speed formula', () => {
  // (ln(length) + 1) units per word, +2.5 at a sentence end, +1.5 after a comma;
  // a unit is 0.9 * (140 - speed) ms.
  assert.strictEqual(msPerUnit(50), 81);
  assert.strictEqual(msPerUnit(100), 36);
  assert.strictEqual(msPerUnit(0), 126);
  assert.strictEqual(msPerUnit(undefined), 81);
  assert.ok(Math.abs(wordUnits('atom') - (Math.log(4) + 1)) < 1e-9);
  assert.ok(Math.abs(wordUnits('atom.') - (Math.log(5) + 3.5)) < 1e-9);
  assert.ok(Math.abs(wordUnits('atom,') - (Math.log(5) + 2.5)) < 1e-9);
  assert.strictEqual(normalizeSpeed('1'), 1);
  assert.strictEqual(normalizeSpeed(''), 50);
  assert.strictEqual(normalizeSpeed(250), 100);
});

test('the reveal shows whole words, across segments and tags', () => {
  const html = '<span class="fw-semibold">TOSS-UP</span> Math <i>Short Answer</i>\nWhat is 3t<sup>2</sup>?';
  const { words, totalUnits } = schedule([{ html }, { text: 'x y' }]);
  const ends = words.map((w) => w.end);
  const visible = 'TOSS-UP Math Short Answer\nWhat is 3t2?';
  // (3t^2 is math notation, read a character at a time: 3, t, 2.)
  assert.deepStrictEqual(ends.slice(0, 9).map((e) => visible.slice(0, e).split(/\s+/).pop()), ['TOSS-UP', 'Math', 'Short', 'Answer', 'What', 'is', '3', '3t', '3t2?']);
  assert.deepStrictEqual(ends.slice(9), [visible.length + 1, visible.length + 3]);
  assert.strictEqual(words[0].at, 0);
  assert.ok(totalUnits > words[words.length - 1].at);
  // A tag with attributes is a tag, not visible text.
  assert.strictEqual(visibleTruncate(html, 3), '<span class="fw-semibold">TOS</span>');
});

// Math notation is read a character at a time (December 21, 2026); a plain
// number, percent or decimal, or a name that only looks like math, is one word.
const { isNotation } = require('../js/reveal.js');
const steps = (s) => {
  const html = render(s);
  const text = html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  let prev = 0;
  return schedule([{ html }]).words.map((w) => { const piece = text.slice(prev, w.end).trim(); prev = w.end; return piece; });
};

test('math notation reads one character at a time, a number in it as one word', () => {
  assert.deepStrictEqual(steps('What is ∫_0^2 √(2x−x^2)dx?'), ['What', 'is', '∫', '0', '2', '√', '(', '2', 'x', '−', 'x', '2', ')', 'd', 'x?']);
  assert.deepStrictEqual(steps('c = 2.998×10^8 m/s.'), ['c', '=', '2.998', '×', '10', '8', 'm', '/', 's.']);
  assert.deepStrictEqual(steps('f(1), 1/2 and (0,0)'), ['f', '(', '1', '),', '1', '/', '2', 'and', '(', '0', ',', '0', ')']);
  assert.deepStrictEqual(steps('H2SO4 and x-1'), ['H', '2', 'S', 'O', '4', 'and', 'x', '-', '1']);
  // A character takes a one-letter word's time; the punctuation after the
  // formula counts on its last character, as it would on a word.
  const units = schedule([{ html: render('x^2, y') }]);
  assert.deepStrictEqual(units.words.map((w) => w.at), [0, 1, 3.5]);
});

test('plain numbers and names that only look like math are still one word', () => {
  for (const w of ['12', '45%', '3.14,', '1,000', '-5', '−3.5', '25°C', '1)', '(2)', 'SN2', 'C4', 'p53', 'Uranium-238', 'COVID-19',
    'iron(III)', 'NO(g)', '2nd', '21st', 'and/or', 'is/are', 'kJ/mol', 'NAD+', 'C++', '3D', 'word']) {
    assert.strictEqual(isNotation(w, null), false, w);
  }
  for (const w of ['2x', '0.6c', 'x-1', 'n+1', '1/2', 'dy/dx', 'm/s', 'f(x)', 'sin(2x)', '(0,0)', '2:1', 'x=0', '√2', '2π', '{1,']) {
    assert.strictEqual(isNotation(w, null), true, w);
  }
  // A superscript or subscript makes it notation ("x" with its raised 2).
  assert.strictEqual(isNotation('x2', [0, 1]), true);
});

// Best Buzz marks where a buzz fell: the mark has to sit exactly after the
// text the question had typed out at that moment.
const { insertAtVisible } = require('../js/reveal.js');
const { loadCorpus } = require('./helpers');

test('insertAtVisible puts the mark after n visible characters, outside a tag that closes there', () => {
  assert.strictEqual(insertAtVisible('ab cd', 2, '#'), 'ab# cd');
  assert.strictEqual(insertAtVisible('x<sup>2</sup> y', 2, '#'), 'x<sup>2</sup># y');
  assert.strictEqual(insertAtVisible('a &lt; b', 3, '#'), 'a &lt;# b');
  assert.strictEqual(insertAtVisible('ab', 0, '#'), '#ab');
  assert.strictEqual(insertAtVisible('ab', 2, '#'), 'ab#');
});

test('the buzz mark sits right after what had been read, for every word of a sample of real questions', () => {
  const SBData = globalThis.SBData;
  const plain = (html) => html.replace(/<span class="buzz-marker"[^>]*>\(#\)<\/span>/, '\u0001').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  const { questions } = loadCorpus();
  let checked = 0;
  for (let i = 0; i < questions.length; i += 211) {
    const q = questions[i];
    const letters = q.choices ? ['W', 'X', 'Y', 'Z'] : [];
    const header = visibleLength(SBData.readoutHTML(q)) - visibleLength(SBData.questionTextHTML(q));
    const segs = [{ html: SBData.readoutHTML(q) }, ...letters.map((L) => ({ html: SBData.renderMathHTML(q.choices[L] || '') }))];
    const lengths = segs.map((s) => visibleLength(s.html));
    const total = lengths.reduce((a, b) => a + b, 0);
    // (The saved celerity has three decimals: enough to tell words apart
    // in all but the very longest questions.)
    if (total > 900) continue;
    for (const w of schedule(segs).words) {
      if (w.end <= header) continue; // still in the "TOSS-UP Physics Short Answer" line
      // What the reveal shows at this word, without the header line.
      let left = w.end;
      const shown = segs.map((s, k) => { const n = Math.min(left, lengths[k]); left -= n; return visibleTruncate(s.html, n); });
      const expected = plain(shown.join(' ')).slice(plain(visibleTruncate(segs[0].html, header)).length).trim();
      // as saved: celerity to three decimals, of the question without its header line
      const read = 1 - Math.round((1 - (w.end - header) / (total - header)) * 1000) / 1000;
      const m = SBData.buzzMarked(q, read);
      const got = plain([m.text, ...letters.map((L) => m.choices[L])].join(' '));
      assert.strictEqual((got.match(/\u0001/g) || []).length, 1, `question ${q.id}: one mark`);
      assert.strictEqual(got.split('\u0001')[0].trim(), expected, `question ${q.id} at character ${w.end}`);
      checked++;
    }
  }
  assert.ok(checked > 5000, `${checked} buzz points checked`);
  // Nothing to mark without a buzz point.
  const q = questions[0];
  assert.strictEqual(SBData.buzzMarked(q, undefined).text, SBData.questionTextHTML(q));
});

test('nested and unbalanced groups render in one quick pass (December 16, 2026)', () => {
  assert.strictEqual(render('2^(2^(2^2))'), '2<sup>2<sup>2<sup>2</sup></sup></sup>');
  assert.strictEqual(render('e^{-x} and n^(1/ln(n))'), 'e<sup>-x</sup> and n<sup>1/ln(n)</sup>');
  assert.strictEqual(render('x^(a{b)c}'), 'x<sup>a{b</sup>c}', 'a brace closed only outside the group is left as text');
  assert.strictEqual(render('x^(1 + 2'), 'x^(1 + 2', 'never closed: left as typed');
  // Thousands of groups, as only a hostile Multiplayer room could send:
  // they used to overflow the stack (nested) or take seconds (unclosed).
  const t0 = Date.now();
  const deep = render('^('.repeat(20000) + 'x' + ')'.repeat(20000));
  assert.strictEqual((deep.match(/<sup>/g) || []).length, 20000);
  render('^{'.repeat(20000));
  assert.ok(Date.now() - t0 < 1000, `${Date.now() - t0} ms`);
});

test('a root typed "sqrt" is shown as √, and its brackets stay when they matter', () => {
  for (const [typed, shown] of [
    ['4/sqrt(3)', '4/√3'], ['SQRT(6/5)', '√(6/5)'], ['sqrt(4g/(3L))', '√(4g/(3L))'], ['2 sqrt (10) m/s', '2 √10 m/s'],
    ['10 sqrt 3', '10 √3'], ['sqrt(2) E', '√2 E'], ['sqrt(2)E', '√(2)E'], ['sqrt(3)^2', '√(3)<sup>2</sup>'],
    ['2^sqrt(2)', '2<sup>√2</sup>'], ['sqrt(sqrt(2))', '√(√2)'], ['sqrt(3', 'sqrt(3'], ['sqrt', 'sqrt'],
  ]) assert.strictEqual(render(typed), shown, typed);
  // Accepts that look the same once drawn show once.
  assert.match(SBData.altListsHTML(['2/sqrt(3)', '2/√3'], []), /\(ACCEPT: 2\/√3\)/);
  // Thousands of unclosed ones (a hostile room) take no time.
  const started = Date.now();
  render('sqrt('.repeat(20000));
  assert.ok(Date.now() - started < 2000);
});
