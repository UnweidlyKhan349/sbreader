// Safari before iOS 16.4 (iPhones older than about 2017 can't have a newer
// one) can't read a regular expression with a lookbehind, "(?<=…)" or
// "(?<!…)": the whole script fails to start, so the page shows no question
// and grades nothing. Found on December 24, 2026; none may come back.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');

test('no script the site serves has a regex lookbehind (old iPhones)', () => {
  const files = [...fs.readdirSync(path.join(ROOT, 'js')).filter((f) => f.endsWith('.js')).map((f) => 'js/' + f), 'sw.js',
    ...fs.readdirSync(ROOT).filter((f) => f.endsWith('.html'))];
  const bad = [];
  for (const f of files) {
    fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n').forEach((line, i) => {
      if (/\(\?<[=!]/.test(line)) bad.push(`${f}:${i + 1}`);
    });
  }
  assert.deepEqual(bad, []);
});
