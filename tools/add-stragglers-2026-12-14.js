#!/usr/bin/env node
/* Adds the ten questions the comparison of the owner's packet folder with
   the bank (December 14, 2026; see docs/data-history.md) found missing:
   CLASH 2026 replacement questions, DASONI 2 replacement questions and two
   of ESBOT 1's unnumbered extras. Each goes in beside its neighbour in its
   packet, with the packet's own link. Run once:

     node tools/add-stragglers-2026-12-14.js

   then node tools/meta-counts.js, the ingest corrections and the audit. */
const fs = require('fs');
const path = require('path');
const { unpack, pack } = require('./bank.js');

const DOC = (id) => `https://docs.google.com/document/d/${id}/edit`;
const CLASH_MATH = DOC('1M5GTvNAzCWq4ebOkRMxFUHf70cJu5otQn3ji8T96nWw');
const CLASH_BIO = DOC('1GTYMQiz4NEZUfC5IERLAQWhNQZsxAFq-s60xf3-TxSQ');
const CLASH_ESS = DOC('14aNXpO2cRT0P5j7Cz6b7PKvN0IfmSosYWliVtbDl8dU');
const CLASH_DUAL = DOC('1lEiBfELljXoouHaeK7kItIxUOjeDCwUha7tWODYrP5k');
const DASONI = DOC('1bCi1Mgh6_heKzvJKz5PIllDJDEITsEDtHXMaOAbIsTg');
const ESBOT = (n) => `https://lebot.djiang.xyz/packets/ESBOT%201/DE%20${n}.pdf`;

// after: the id of the question it follows in its packet.
const ADD = [
  { after: 71252, i: 126654, ts: 'clash-2026-hs', rl: 'CLASH Replacement Questions', r: null, u: CLASH_MATH, s: 'math', f: 'SA', qt: 'tossup', n: 3,
    q: 'For what values of λ is the 2 by 2 matrix with first row λ, 2 and second row 3, λ not invertible?', a: { t: '−√6, √6', ax: ['±√6', 'plus or minus √6'] } },
  { after: 126654, i: 126655, ts: 'clash-2026-hs', rl: 'CLASH Replacement Questions', r: null, u: CLASH_MATH, s: 'math', f: 'SA', qt: 'bonus', n: 3,
    q: 'What is the limit of (2x^3 − 6x^2)/(x^3 + 2x^2) as x approaches 0?', a: { t: '−3' } },
  { after: 71255, i: 126656, ts: 'clash-2026-hs', rl: 'CLASH Replacement Questions', r: null, u: CLASH_MATH, s: 'math', f: 'SA', qt: 'bonus', n: 7,
    q: "Nihar is playing a Science Bowl 1v1 and hears only tossups. For a correct answer, he earns 4 points, while incorrect answers are worth −4 points. He is guaranteed to respond first for every question. On the first question, he will answer correctly with probability 3/4. For every question after the first, if his previous answer was correct, he will answer the next question correctly with probability 2/3, but if his previous answer was incorrect, then he will answer the next question correctly with probability 3/5. What is Nihar's expected point total after 20 questions?", a: { t: '1165/49' } },
  { after: 71178, i: 126657, ts: 'clash-2026-hs', rl: 'CLASH Replacement Questions', r: null, u: CLASH_BIO, s: 'bio', f: 'MC', qt: 'tossup', n: 14,
    q: 'An iteroparous organism would most likely follow what type of survivorship curve?', c: { W: 'Type I', X: 'Type II', Y: 'Type III', Z: 'Type IV' }, a: { t: 'Type I', l: 'W' } },
  { before: 71236, i: 126658, ts: 'clash-2026-hs', rl: 'CLASH Replacement Questions', r: null, u: CLASH_ESS, s: 'ess', f: 'MC', qt: 'tossup', n: 13,
    q: 'What high-pressure region in Asia is responsible for fueling the East Asian winter monsoon?', c: { W: 'Korean high', X: 'Mongolian high', Y: 'Indian high', Z: 'Siberian high' }, a: { t: 'Siberian high', l: 'Z' } },
  { before: 96436, i: 126659, ts: 'clash-2026-hs', rl: 'CLASH Replacement Questions', r: null, u: CLASH_DUAL, s: 'bio', f: 'MC', qt: 'tossup', n: 25,
    q: 'Some insects have specialized compound eyes where the eye becomes flattened and the facets become larger, changing the diffraction limit of the lens. Which of the following insects would be least likely to have these zones?', c: { W: 'Mayflies', X: 'Honey bees', Y: 'Dragonflies', Z: 'Praying mantises' }, a: { t: 'Mayflies', l: 'W' } },
  // The packet prints no answer to these two; each has one plain answer
  // (the confident-guess rule, docs/data-history.md).
  { after: 39151, i: 126660, ts: 'dasoni-2', rl: 'DASONI Replacement Questions', r: null, u: DASONI, s: 'energy', f: 'MC', qt: 'bonus', n: 0,
    q: 'Wide-bandgap semiconductors, such as silicon carbide and gallium nitride, are increasingly used in electric vehicle power inverters and renewable energy grids. Compared to traditional silicon-based devices, which of the following is a primary advantage of using these wide-bandgap materials?',
    c: { W: 'They have lower thermal conductivity, allowing them to retain heat better', X: 'They can operate at much higher voltages and temperatures with lower energy losses', Y: 'They are easier to dope with p-type impurities like boron', Z: 'They have smaller forbidden zones, allowing for easier electron excitation at low energies' },
    a: { t: 'They can operate at much higher voltages and temperatures with lower energy losses', l: 'X' } },
  { afterText: 'Lyfgenia is a gene therapy', i: 126661, ts: 'dasoni-2', rl: 'DASONI Replacement Questions', r: null, u: DASONI, s: 'bio', f: 'SA', qt: 'bonus', n: 0,
    q: 'While Lyfgenia uses viral vectors, the genetic medicine sepofarsen treats Leber’s congenital amaurosis type 10 by targeting a mutation in an intron of the gene CEP290 that creates a cryptic splice site. Sepofarsen binds to the pre-mRNA to mask this site, restoring normal splicing. Sepofarsen thus belongs to what class of synthetic, single-stranded nucleic acid polymers that bind to RNA to alter gene expression?',
    a: { t: 'Antisense oligonucleotides', ax: ['antisense oligonucleotide', 'ASOs', 'ASO'] } },
  { after: 51069, i: 126662, ts: 'esbot-1', rl: 'DE 6', r: 6, u: ESBOT(6), s: 'phys', f: 'SA', qt: 'bonus', n: 4, pg: 2,
    q: 'A charged particle is placed in a constant electric field and moved in a figure 8 pattern. Identify all of the following 3 statements that are true of this process: I) The total work done is zero; II) The total distance moved is zero; III) The integral of the electric force over the path is nonzero.', a: { t: 'I only' } },
  // DE 9 prints this tossup twice, first worded about LeBron's training and
  // then rewritten; the rewrite is the one kept.
  { after: 85851, i: 126663, ts: 'esbot-1', rl: 'DE 9', r: 9, u: ESBOT(9), s: 'bio', f: 'SA', qt: 'tossup', n: null, pg: 11,
    q: 'Researchers at Idaho National Lab are studying LeBron’s muscles, in particular a certain kind of muscle fiber. If the fibers they are studying produce quick actions, but fatigue and cramp easily, what type of muscle fibers are being studied?', a: { t: 'Glycolytic fibers', ax: ['fast glycolytic fibers', 'fast-twitch glycolytic fibers', 'type IIx fibers', 'type IIb fibers'] } },
];

const meta = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'meta.json'), 'utf8'));
const names = new Map(meta.tournaments.map((t) => [t.slug, t.name]));
const recs = unpack();
const have = new Set(recs.map((r) => r.i));
for (const add of ADD) {
  if (have.has(add.i)) throw new Error(`id ${add.i} is taken`);
  let at;
  if (add.after) at = recs.findIndex((r) => r.i === add.after) + 1;
  else if (add.before) at = recs.findIndex((r) => r.i === add.before);
  else at = recs.findIndex((r) => r.ts === add.ts && String(r.q).startsWith(add.afterText)) + 1;
  if (at <= 0) throw new Error(`no place for ${add.i}`);
  const { after, before, afterText, ...rec } = add;
  const out = { i: rec.i, t: names.get(rec.ts), ts: rec.ts, rl: rec.rl, r: rec.r, u: rec.u, s: rec.s, f: rec.f, qt: rec.qt, n: rec.n, q: rec.q };
  if (rec.c) out.c = rec.c;
  out.a = rec.a;
  if (rec.pg) out.pg = rec.pg;
  recs.splice(at, 0, out);
  have.add(add.i);
}
pack(recs);
console.log(`Added ${ADD.length} questions.`);
