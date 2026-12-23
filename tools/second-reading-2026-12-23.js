#!/usr/bin/env node
/* What a second reading of the 1,006 questions put back on December 22, 2026
   found wrong, and the same slips elsewhere in the bank (December 23, 2026).
   Each reason is in docs/data-history.md. Run once:

     node tools/second-reading-2026-12-23.js
     node tools/packet-wording.js record --uncommitted
     node tools/meta-counts.js                                              */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { unpack, pack } = require('./bank.js');

const recs = unpack();
const by = new Map(recs.map((r) => [r.i, r]));
const get = (id) => { const r = by.get(id); if (!r) throw new Error(`no question ${id}`); return r; };
function text(id, from, to) {
  const r = get(id);
  if (!r.q.includes(from)) throw new Error(`${id}: "${from}" is not in the question`);
  r.q = r.q.replace(from, to);
}
const choice = (id, L, to) => { const r = get(id); if (r.a.l === L) throw new Error(`${id}: ${L} is the key`); r.c[L] = to; };
const key = (id, to) => { get(id).a.t = to; };
const accept = (id, ...xs) => { const a = get(id).a; a.ax = (a.ax || []).concat(xs); };

// Wrong, or with two right answers
key(25021, '3 ONLY');
text(25021, 'It is formed from the dissociation of acids in liquid HF', 'It is formed when a strong acid gives a proton to liquid HF');
choice(24677, 'Y', 'rev');
choice(99149, 'W', 'iron');
text(115750, 'endothermic', 'exothermic');
choice(115750, 'W', 'If the system is heated, the left side is favored');
choice(125455, 'Z', 'adding silver nitrate to the solution');
text(125638, 'Calculate the density, in grams per liter, of', 'To the nearest whole number, what is the density, in grams per liter, of');
text(125638, '2 atmospheres:', '2 atmospheres?');

// Keys spelled out loud, now in notation (what was accepted still is)
key(12374, 'y = 4x − 4'); accept(12374, 'Y EQUALS 4 X MINUS 4');
key(5839, 'sec(x) + C'); accept(5839, 'SECANT OF X PLUS C', 'secant x plus c');
get(5839).a.rj = (get(5839).a.rj || []).concat('sec(x)');
key(12510, 'sin(x) − x cos(x) + C'); accept(12510, 'SINE X MINUS X COSINE X PLUS C');
accept(5085, 'torque = moment of inertia times angular acceleration', 'torque = moment of inertia * angular acceleration');

// Right answers that were refused
accept(117032, 'a0', '0.529 angstroms', '0.53 angstroms', '52.9 pm', '53 pm');
accept(102483, 'TOV limit', 'TOV');
accept(106474, 'CFCs', 'CFC', 'chlorofluorocarbon');
accept(12473, '(x-1)^2/4-y^2/4=1');
accept(12449, 'TETRACARBONYLDIHYDROXOIRON(III)', 'TETRACARBONYLDIHYDROXIDOIRON(III)');
accept(41231, 'G2 manifolds');

pack(recs);

// A cylinder's volume and lengths are math, like the two beside them in the
// packet; what a computer stores its files on is computer science (Energy).
const moves = path.join(require('os').tmpdir(), `moves-${process.pid}.json`);
fs.writeFileSync(moves, JSON.stringify([
  { id: 107706, to: 'math' }, { id: 107707, to: 'math' }, { id: 107709, to: 'math' }, { id: 93310, to: 'energy' },
]));
process.stdout.write(execFileSync('node', [path.join(__dirname, 'subject-apply.js'), moves]));
fs.unlinkSync(moves);
