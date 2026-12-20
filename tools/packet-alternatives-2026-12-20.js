#!/usr/bin/env node
/* Shows the alternatives a packet prints in its answer line the way the
   packet lists them (the owner, December 20, 2026: "for the also accepts,
   use the packet's answer line, how they format also accepts"). Where the
   packet prints alternatives ("Pseudopods/pseudopodia", "SPLEEN / LIVER",
   "FOUR COLOR THEOREM (ACCEPT: 4 COLOR THEOREM)", "23 BASE 8 or 23"), the key
   is the packet's first one and the others are shown as accepts in the
   packet's order; the bank had hidden some of them, dropped one or put
   another first. Alternatives the bank added that the packet doesn't print
   stay hidden accepts. These are the keys two readers marked
   "alternatives" when they compared every key with its packet's answer line
   (December 17, 2026). Left as they are: alternatives that are wrong
   (105807's "33%" for two-thirds, 101216's "reactor slagging" for xenon
   poisoning) or that the bank corrected (95708 drops tryptophan, 95298 adds
   Triton). Run once:

     node tools/packet-alternatives-2026-12-20.js */
const { unpack, pack } = require('./bank.js');

// id -> { t: the key (when it changes), ac: the packet's other alternatives, in order }
const ALT = {
  95634: { t: 'PSEUDOPODS', ac: ['PSEUDOPODIA'] },
  1196: { ac: ['Sliding Filament Theory'] },
  49820: { ac: ['BETA PLEATED SHEET'] },
  9929: { ac: ['disulfide bridge', 'SS-bridge'] },
  9964: { ac: ['MOSFET Scaling Law'] },
  10103: { ac: ['Rectified linear unit'] },
  96788: { t: 'NONE', ac: ['THERE ARE NONE'] },
  97074: { t: 'BROWN DWARFS', ac: ['BROWN DWARF'] },
  97158: { t: 'FOUR COLOR THEOREM', ac: ['4 COLOR THEOREM'] },
  110049: { ac: ['IT BECOMES STRONGER'] },
  125514: { ac: ['White light holograms'] },
  115804: { ac: ["Avogadro's Number"] },
  88174: { ac: ['1/2 and 1/40'] },
  119576: { ac: ['kg m^2/s^2'] },
  119728: { ac: ['500 g'] },
  120931: { ac: ['AGB stars'] },
  126039: { ac: ['1.026 g/cm^3', '1026 g/L'] },
  93705: { ac: ['NON-VISCOUS AND INCOMPRESSIBLE'] },
  90156: { t: 'VITREOUS BODY', ac: ['VITREOUS HUMOR'] },
  90461: { ac: ['LIVER'] },
  90481: { ac: ['SPECIFIC EPITHET'] },
  90626: { ac: ['C=O'] },
  91060: { ac: ["10 × AVOGADRO'S NUMBER"] },
  91252: { t: '23 BASE 8', ac: ['23'] },
  91292: { t: 'MULTIPLICATION OF A AND B', ac: ['MULTIPLICATION'] },
  92085: { ac: ['MANGANESE'] },
  92216: { t: 'x = π/2, 3π/2, 5π/2 ...', ac: ['ODD MULTIPLES OF π/2'] },
  92237: { ac: ['176'] },
  92297: { ac: ['24 : 6π'] },
  92804: { t: '22.5 KILOJOULES', ac: ['22.0 KILOJOULES'] },
  86281: { ac: ['Platinum-group elements', 'PGM', 'PGE'] },
  30882: { ac: ['recoilless nuclear resonance fluorescence', 'recoil-free gamma ray resonance'] },
  30926: { ac: ['X-RAY POWDER DIFFRACTION', 'NEUTRON POWDER DIFFRACTION'] },
  31004: { ac: ['uniform electron gas', 'homogeneous electron gas'] },
};

const same = (x, y) => String(x).trim().toUpperCase() === String(y).trim().toUpperCase();
const recs = unpack();
const by = new Map(recs.map((r) => [r.i, r]));
let n = 0;
for (const [id, want] of Object.entries(ALT)) {
  const r = by.get(+id);
  if (!r) throw new Error('not in the bank: ' + id);
  if (r.f !== 'SA') throw new Error(id + ' is not short answer');
  const t = want.t || r.a.t;
  // The packet's alternatives first, then the bank's other shown accepts.
  const ac = [...want.ac];
  for (const x of r.a.ac || []) if (!same(x, t) && !ac.some((y) => same(x, y))) ac.push(x);
  // Every other form the record had (the old key included) stays accepted, hidden.
  const ax = [];
  for (const x of [r.a.t, ...(r.a.ax || [])]) if (!same(x, t) && !ac.some((y) => same(x, y)) && !ax.some((y) => same(x, y))) ax.push(x);
  const a = { t };
  if (ac.length) a.ac = ac;
  if (ax.length) a.ax = ax;
  if (r.a.rj) a.rj = r.a.rj;
  r.a = a;
  n++;
}
pack(recs);
console.log(`Changed ${n} answer lines.`);
