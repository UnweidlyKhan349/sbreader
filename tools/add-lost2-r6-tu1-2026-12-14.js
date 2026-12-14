#!/usr/bin/env node
/* Adds LOST 2 Round 6 Tossup 1, which the bank's scan of that round lost
   (found by comparing github.com/framazan/atombowl's copy of the packet with
   the bank on December 14, 2026; see docs/data-history.md). The wording is
   that copy's, with its OCR slips mended ("necessaryenzyme", "ASCORRIC
   ACff>"). It goes before Bonus 1, linked to the round's PDF on LeBot. Run once:

     node tools/add-lost2-r6-tu1-2026-12-14.js */
const { unpack, pack } = require('./bank.js');

const REC = {
  i: 126664, t: 'LOST 2', ts: 'lost-2', rl: 'Round 6', r: 6,
  u: 'https://lebot.djiang.xyz/packets/LOST%202/Round_6.pdf',
  s: 'bio', f: 'MC', qt: 'tossup', n: 1,
  q: 'What cofactor is necessary for prolyl hydroxylase, a necessary enzyme in the production of collagen, to function?',
  c: { W: 'Iron', X: 'Magnesium', Y: 'Biotin', Z: 'Ascorbic acid' },
  a: { t: 'Ascorbic acid', l: 'Z' },
  pg: 1,
};
const recs = unpack();
if (recs.some((r) => r.i === REC.i)) throw new Error(`id ${REC.i} is taken`);
const at = recs.findIndex((r) => r.i === 53845);
if (at < 0) throw new Error('LOST 2 Round 6 Bonus 1 not found');
if (recs[at].t !== REC.t) throw new Error(`tournament name is ${recs[at].t}`);
recs.splice(at, 0, REC);
pack(recs);
console.log('Added LOST 2 Round 6 Tossup 1.');
