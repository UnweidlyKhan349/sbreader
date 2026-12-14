#!/usr/bin/env node
/* SBL Fall Round 1's Tossups 13 and 18 (questions 70141 and 70142) were
   filed under "Round 11 (Comp)"; their packet is SBL Fall Round 1, which
   had those two slots empty (found December 14, 2026 by
   tools/source-links.js). This moves them into that round, in slot order.

     node tools/fix-sbl-fall-round-1-2026-12-14.js */
const { unpack, pack } = require('./bank.js');

const recs = unpack();
const fall = recs.filter((r) => r.ts === 'sbl' && r.rl === 'SBL Fall Round 1');
if (!fall.length) throw new Error('SBL Fall Round 1 not found');
for (const id of [70141, 70142]) {
  const at = recs.findIndex((r) => r.i === id);
  if (at < 0) throw new Error(`question ${id} not found`);
  const [rec] = recs.splice(at, 1);
  if (rec.rl !== 'Round 11 (Comp)') throw new Error(`question ${id} is in ${rec.rl}`);
  rec.rl = fall[0].rl;
  rec.r = fall[0].r;
  // After the last question of the round that comes before it in the packet.
  const order = (r) => r.n * 2 + (r.qt === 'bonus' ? 1 : 0);
  let after = -1;
  recs.forEach((r, k) => { if (r.ts === 'sbl' && r.rl === rec.rl && order(r) < order(rec)) after = k; });
  recs.splice(after + 1, 0, rec);
}
pack(recs);
console.log('Moved 70141 and 70142 to SBL Fall Round 1.');
