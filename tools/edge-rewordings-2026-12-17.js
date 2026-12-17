#!/usr/bin/env node
/* Settles the rewordings a first reading left in doubt (December 17, 2026).
   Each was read beside its packet by a second reader, who wrote their own
   version where they thought one was needed, and the two were compared. The
   owner's rule: reword only when really confident, but a question that is
   actually wrong has to be fixed. So:
   - where the rewording wasn't needed, the packet's words come back
     (95535, 95644, 70813, 101724; 90383 and 90391 keep their three choices
     inline, as 90163 does; 31836 keeps the packet's question and its key is
     corrected instead);
   - where the question is wrong as it stands, only the wrong part changes
     (87679, 116834, 93903, 73636, 97027, 54028).
   101823 ("the only planet to rotate in a retrograde manner", with Uranus
   and Venus both among the choices) can't be fixed without inventing a
   choice and was taken out with tools/keycheck.js. See
   docs/audit/rewritten-questions-2026-12-17.md and docs/data-history.md.
   Run once:

     node tools/edge-rewordings-2026-12-17.js */
const { unpack, pack } = require('./bank.js');

// id -> the fields to set: `q` the question text, or `from`/`to` to change
// part of it; `c` choices to change; `a` replaces the answer.
const FIX = {
  // 2016 Question Exchange: the packet's clue is right (the CMB's 2.7 K
  // spectrum is its redshift); the rewording swapped in another clue.
  95535: { q: 'What term is used to describe the electromagnetic radiation with no discernible source that provides evidence of redshift?' },
  // 2016 Question Exchange: "straight-line movement" gave "rectilinear" away.
  95644: { q: 'What is the specific name for the motion that pythons and boas undergo?' },
  // SCB 2025: the packet asks what is conserved; "in equilibrium" made item
  // 2 constant too (the net force is zero), so the key was arguable.
  70813: { q: 'Identify all of the following quantities that are conserved: 1) Integral of torque with respect to time; 2) Derivative of force with respect to time; 3) Integral of force with respect to time' },
  // 1991-93 subject sets: the packet's three choices, inline.
  90383: { q: 'Hormones which function in sending chemical signals between two or more individuals are known as which of the following: leucomones, pheromones, or comones?' },
  90391: { q: 'In a plant, the layer of persistently meristematic tissue, giving rise to secondary tissues, resulting in growth in diameter is which of the following: bark, cambium, or capsule?' },
  // Mira Loma: the packet asks who first observed Uranus, keyed "observed by
  // ancient astronomers" (it was catalogued as a star before Herschel, by
  // Flamsteed in 1690 among others). The rewording made it a different
  // question with a giveaway date.
  101724: {
    q: 'Who first observed the planet Uranus?',
    c: { Y: 'Galileo Galilei', Z: 'It was observed by ancient astronomers but not recognized as a planet' },
    a: { t: 'It was observed by ancient astronomers but not recognized as a planet', l: 'Z' },
  },
  // Walton: the packet asks for the distance walked and keys the whole trip
  // (D/24 + D/6 = 1/2 h gives D = 2.4 km, half of it walked). The question
  // was changed to fit the key; the key is fixed instead.
  31836: { from: 'What is the total distance you traveled,', to: 'What is the total distance you walked,', a: { t: '1.2', ac: ['1.2 KILOMETERS'] } },
  // LOST 2: the packet prints "waranating"; "emanating" made no sense.
  // "Aggravating" fits the letters and the sentence.
  54028: { q: 'Scientists at Argonne National Lab have been studying the effects of high particulate matter on human lung health. High particulate matter can often trigger asthma-like symptoms by aggravating inflammation in the airways. Albuterol is commonly used as a treatment for asthma because it acts as an agonist for which of the following types of receptors?' },
  // ICSBT 3: in the amide the nitrogen is bonded to both carbon 3 and
  // carbon 4 (the isopropyl carbon that migrates), so "to which carbon is
  // the nitrogen attached" had two right answers.
  87679: { from: '2) To which numbered carbon in the image is the nitrogen of this functional group attached?', to: '2) Besides carbon 3, to which numbered carbon in the image is the nitrogen of this functional group bonded?' },
  // Mira Loma: a proton-rich nuclide lies below the band on a graph of
  // neutron number against atomic number (above it on one of atomic number
  // against mass number), and decays by electron capture and positron
  // emission; Gd-145 emits no protons (it is far from the proton drip line).
  116834: {
    q: 'Given that gadolinium-145 is a nuclide that lies below the band of stability on a graph of neutron number vs. atomic number, indicate, by name or number, all of the following 4 types of decay that it can be predicted to undergo: 1: electron capture; 2: proton emission; 3: beta-minus emission; 4: beta-plus emission',
    a: { t: '1 AND 4', ac: ['ELECTRON CAPTURE AND BETA-PLUS EMISSION'] },
  },
  // ScibowlDB: Hero described it in the first century AD (not 150 BC), but
  // naming him gave choice X away.
  93903: { from: 'described by Hero of Alexandria in the first century AD', to: 'described in the first century AD' },
  // Bash 2025: the packet's 7 m/s divides by chlorine gas's 71 g/mol; with
  // the hydroxide's momentum passed to one chlorine atom, 17 x 30 / 35.5 is
  // about 14 m/s, 10 to one significant figure (14 is
  // not accepted: the question asks for one significant figure). The packet's own working
  // is momentum, so the question now says so.
  73636: {
    from: 'Assuming the central carbon atom remains stationary, if',
    to: "Assuming the central carbon atom remains stationary and the hydroxide's momentum passes entirely to the chlorine atom, if",
    a: { t: '10' },
  },
  // LOST 3: the chemical potential term is added to the relation itself;
  // the Gibbs-Duhem equation is not used "instead" of it.
  97027: { from: 'the Gibbs–Duhem equation is often employed instead, where an additional term that contains what additional conjugate variable is added?', to: 'an additional term is added to this relation; this term contains what additional conjugate variable?' },
};

const recs = unpack();
let n = 0;
for (const r of recs) {
  const fix = FIX[r.i];
  if (!fix) continue;
  if (fix.q) r.q = fix.q;
  if (fix.from) { if (!r.q.includes(fix.from)) throw new Error(`${r.i}: no "${fix.from}"`); r.q = r.q.replace(fix.from, fix.to); }
  if (fix.c) r.c = { ...r.c, ...fix.c };
  if (fix.a) r.a = r.f === 'MC' ? fix.a : { ...r.a, ...fix.a };
  n++;
}
const missing = Object.keys(FIX).filter((id) => !recs.some((r) => r.i === +id));
if (missing.length) throw new Error('not in the bank: ' + missing.join(', '));
pack(recs);
console.log(`Changed ${n} questions.`);
