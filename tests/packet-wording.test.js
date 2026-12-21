// data/packet-wording/: the packet's wording for questions whose words the
// bank changed, shown on the set and packet pages (tools/packet-wording.js).
// Every entry names a question that exists, in its tournament's file, and
// every field still differs from the bank's (one the bank has gone back to
// would be stale).
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { execFileSync } = require('child_process');

test('data/packet-wording/ names real questions and only fields that still differ from the bank', () => {
  const out = execFileSync('node', [path.join(__dirname, '..', 'tools', 'packet-wording.js'), '--check'], { encoding: 'utf8' });
  assert.match(out, /consistent/);
});
