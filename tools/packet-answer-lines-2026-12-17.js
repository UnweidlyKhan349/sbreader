#!/usr/bin/env node
/* Makes the packet's printed answer line the main answer for the questions
   whose key had dropped words the packet prints (the owner's rule, December
   17, 2026: use the packet's answer line for every question). Two readers
   compared every key that differs from its packet's answer line; these are
   the ones where the bank had cut away units ("10 METERS PER SECOND"), a
   sentence around the answer ("THE CURRENT IS ZERO"), labels ("CATHODE =
   COPPER; ANODE = CHLORINE") or part of a name ("SIR WILLIAM CROOKES"), or
   reworded the packet's answer. Keys the bank corrected, typo fixes,
   notation, alternatives, moderator notes and lines the parser misread stay
   as they were (see docs/data-history.md). The old key stays as the first
   accept, so the grader takes everything it took before. 6998's integral
   diverges to minus infinity, so its old key ("infinity") is dropped;
   78856 loses a moderator note that sat inside its key. Two keys stay as
   they were, since the packet's line would grade worse: 61877 ("HYDROGEN TO
   FORM HELIUM" is two parts the question asks for separately) and 63076
   (the labels stop "SiO4(4-)" from passing). Run once:

     node tools/packet-answer-lines-2026-12-17.js */
const { unpack, pack } = require('./bank.js');

// id -> the packet's answer line, cleaned of moderator material.
const LINE = {
  // 2016 Question Exchange
  95153: "HELIUM GAS",
  95161: "1) He2",
  95187: "CARBON DIOXIDE IS LINEAR; DIHYDROGEN MONOXIDE IS TETRAHEDRAL; METHANE IS TETRAHEDRAL",
  95362: "the approximate distance of a celestial body from earth",
  95366: "0 J",
  95438: "1000 joules",
  95535: "cosmic background radiation",
  95597: "18 molecules of ATP",
  95628: "Four monoploid cells",
  95632: "Arranged in a ring",
  95644: "Rectilinear Motion",
  95651: "Dihydrogen Monoxide and Carbon Dioxide",
  95653: "It has a lone pair of electrons that can act as a Lewis base",
  95715: "184 g/mol",
  95736: "three-center bond",
  95787: "Precession of the equinoxes",
  95892: "The matrix has no inverse",
  95962: "9960 N·m",
  95966: "4/3 microfarads",
  96012: "3.6 volts",
  96024: "225 N·m",
  96031: "100 revolutions per minute clockwise",
  95815: "The radius which, if all of the mass of the body were contained within it, the body would become a black hole",
  // David Rounds 2019
  6998: "−infinity, (ln(x))^2/2 + C",
  // LOST 3 HS
  96505: "1.56 VOLTS",
  96549: "1.67 PARSECS",
  96636: "MAJORANA PARTICLES",
  96768: "ABEL-RUFFINI THEOREM",
  // Lexington HS 2020-21
  118105: "III. THEY SHUNT BLOOD TOWARDS THE SKIN, DIGESTIVE ORGANS, AND KIDNEYS",
  // MIT 2020
  14058: "24 degrees Celsius",
  // Mira Loma Question Database
  101856: "The maximum size of particles the stream can carry",
  110442: "LITTLE OR NO AFFINITY TO WATER",
  113476: "the tidal stresses associated with the varying distance between the Earth and Moon",
  114558: "Staphylococci bacteria",
  115011: "John Von Neumann Architecture",
  // Mosfet1
  33226: "10 METERS PER SECOND",
  33261: "9 METERS PER SECOND",
  33422: "180 METERS PER SECOND SQUARED",
  33501: "4.8 METERS PER SECOND",
  33694: "11 NEWTONS PER METER",
  // NNHS Rounds 2020-21
  20455: "2 METERS PER SECOND",
  20559: "5√2 METERS PER SECOND",
  20674: "6.4 METERS PER SECOND SQUARED",
  21079: "75 MILES PER HOUR",
  // NSB MS Regs
  78856: "AgNO3(aq) + NaCl(aq) → AgCl(s) + NaNO3(aq)",
  // NSB Nationals 2005
  89491: "-4π rad",
  // NSB Regionals 2002 Set B
  88699: "1.2",
  // NSB Regs
  56372: "CATHODE = COPPER; ANODE = CHLORINE",
  57391: "E2 = 3; SN2 = 1; E1 = 2",
  57762: "HYPOTENUSE = 24; LONGER LEG = 12√3",
  59432: "AMPLITUDE = 7; PERIOD = 12; HORIZONTAL SHIFT = −π/12; VERTICAL SHIFT = −5",
  59681: "UNOPENED: 1; OPENED: 8 × 10^-5",
  60794: "CONTRIBUTES OH = CARBOXYL GROUP; CONTRIBUTES HYDROGEN = AMINO GROUP",
  61295: "1) ONE; 2) TWO; 3) TWO",
  61882: "NONE, IT IS DIMENSIONLESS",
  63629: "MEAN 100/9; MEDIAN 11",
  65363: "x = 8; y = –4; z = 5",
  // NSBA1
  21218: "3.6 × 10^-12",
  // NSI 2024
  22236: "0.46 VOLTS",
  22272: "7/2 R",
  // Random Stuff
  118129: "1 is Venus, 2 is Mars, 3 is Mercury",
  24659: "The telescope gathered 16 times more light than the eye",
  // SBST
  126668: "1) ANTHERIDIA AND ARCHEGONIUM; 2) LIGNIN; 3) MONILOPHYTA",
  // SBST (Spring)
  27830: "4 × 10^-7",
  27875: "6.3 × 10^23",
  // SCB 2025
  28293: "8π × 10^-5",
  // ScibowlDB HW
  93393: "TAU LEPTON AND TAU NEUTRINO",
  93571: "CLASS ONE",
  93614: "10 °API",
  93722: "THE LAW OF CONSERVATION OF ELECTRICAL CHARGE",
  93725: "WILHELM CONRAD RÖNTGEN",
  93870: "SUPERCONDUCTING QUANTUM INTERFERENCE DEVICES; MAGNETIC FIELDS",
  93984: "SIR WILLIAM CROOKES",
  94026: "JOULE",
  94036: "2,500,000 JOULES",
  94116: "CONVENTIONAL CURRENT FLOW",
  94136: "EINSTEIN'S SPECIAL THEORY OF RELATIVITY",
  94335: "RULE OF DULONG AND PETIT",
  94435: "UP/UP ANTIQUARK AND DOWN/DOWN ANTIQUARK",
  94446: "BIMETALLIC STRIP; COEFFICIENT OF THERMAL EXPANSION",
  94570: "GRAVITY, ELECTROMAGNETISM, STRONG, WEAK",
  94584: "MOVING ELECTRIC CHARGES AND PARTICLES WITH A NONZERO MAGNETIC MOMENT",
  94630: "HENDRIK A. LORENTZ",
  94633: "FIVE RESISTORS",
  94645: "IT IS THE RELATIVE PERMEABILITY MINUS ONE",
  94684: "BREWSTER ANGLE",
  94805: "CARL D. ANDERSON",
  94818: "OTTO GUERICKE",
  94833: "US ARMY MAJOR EDWIN ARMSTRONG",
  94853: "WORKLESS REFRIGERATOR",
  94974: "I, II, III, IV",
  // Science Bowl Subject Sets 1991–93
  89955: "IT WAS THE FIRST MANNED LANDING ON THE MOON",
  90000: "IT IS THE DISTANCE FROM THE SUN TO THE EARTH",
  90266: "HAS ACIDIC PROPERTIES",
  90465: "POLIO; VACCINE DEVELOPED BY JONAS SALK",
  90482: "THEY HAVE PROKARYOTIC CELLS",
  90695: "AMMONIUM CHLORIDE FORMS",
  90902: "A XENON COMPOUND WAS FORMED",
  91063: "49 grams of H2SO4",
  91107: "760 MILLIMETERS",
  91230: "ALUMINUM METAL",
  126571: "THE VOLUME HALVES",
  91284: "I = 216",
  91546: "VON NEUMANN",
  91706: "TALUS SLOPE",
  91720: "CAMBRIAN PERIOD",
  91757: "MAUNA LOA, HAWAII",
  91789: "ULTRAVIOLET LIGHT",
  91904: "WAVELENGTH WOULD BE ONE-HALF THE FUNDAMENTAL",
  92062: "A LOW VISCOSITY OIL",
  92119: "CURRENT LEADS BY 90 DEGREES",
  92196: "THE WOMAN IS 53 YEARS OLD, THE DAUGHTER IS 31 YEARS OLD",
  92240: "OPENS DOWN",
  92372: "THE WOMAN IS 50 YEARS OLD, THE DAUGHTER IS 20 YEARS OLD",
  92460: "THE CURRENT IS ZERO",
  92466: "13.5 CENTIMETERS ON THE OBJECT SIDE",
  92468: "ELECTRONS ACTED LIKE WAVES",
  92604: "SO THEY DON'T EXCITE A VIBRATIONAL RESONANCE IN THE BRIDGE",
  92615: "INFINITE RESISTANCE",
  92663: "AGED LESS THAN THE EARTHBOUND TWIN",
  92702: "32 FEET PER SECOND SQUARED DOWN",
  92709: "100 JOULES",
  92731: "IN A MAGNETIC FIELD SURROUNDING THE INDUCTOR",
  92770: "EQUAL BUT OPPOSITE MOMENTA BEFORE THE COLLISION",
  92831: "LAW OF CONSERVATION OF ANGULAR MOMENTUM",
  92959: "700 COILS, 3 AMPS OF CURRENT",
  93039: "MARIE SKLODOWSKA-CURIE",
  93055: "AWAY FROM",
  // Texas Sci Bowl 2025
  34911: "Charles’s Law",
  // Tycho Practice Rounds
  97956: "2. METHYL CHLORIDE, 1. ISOPROPYL CHLORIDE, 3. tert-BUTYL CHLORIDE",
  98006: "2. ISOPROPYL CHLORIDE, 3. ISOPROPYL TRIFLATE, 1. t-BUTYL TRIFLATE",
  // WISC 2021
  30406: "14 METERS PER SECOND",
  30487: "600 HERTZ",
  30552: "3.6 MOLES PER LITER",
  30600: "7 METERS PER SECOND",
  // WSBT
  31035: "arctan(x + 1)",
  // scibowl.com Submissions
  126410: "extremophile found at a depth of 3650 meters in a hot vent in the Mid-Atlantic Ridge",
  119545: "SOFAR is sound fixing and ranging channel; 1000 meters",
  120295: "They will be the same distance when they meet",
  121037: "O-C diagram",
  126116: "ANY 3 OF: THE CONTINENTAL JIGSAW PUZZLE, FOSSIL MATCHES ACROSS SEAS, ROCK AND MOUNTAIN MATCHES ACROSS SEAS, ANCIENT CLIMATE",
  126375: "Northeast end of the Gulf of Maine between the Canadian provinces of New Brunswick and Nova Scotia, with a small portion touching the U.S. state of Maine",
  126521: "Ozone unit, defined as 0.01 mm thickness in standard conditions",
};

// The old key goes to the hidden accepts where showing it would only repeat
// the new key in other words or notation.
const OLD_KEY_HIDDEN = new Set([60794, 63629, 95815, 121037]);
// The old key is wrong or only noise: not kept at all.
const OLD_KEY_DROPPED = new Set([6998, 78856]);
// Accepts to add or replace, beyond the old key.
const EXTRA = {
  6998: { ax: ['diverges, (ln(x))^2/2 + C', '−infinity and ln^2(x)/2 + C', 'negative infinity, (ln(x))^2/2 + C'] },
  60794: { ac: ['CARBOXYL GROUP; AMINO GROUP', 'CARBOXYL; AMINO', 'COOH; NH2'] },
  110442: { ac: ['HYDROPHOBIC'] },
};

const same = (x, y) => x.trim().toUpperCase() === y.trim().toUpperCase();
const recs = unpack();
let n = 0;
for (const r of recs) {
  const t = LINE[r.i];
  if (t === undefined) continue;
  const old = r.a.t, extra = EXTRA[r.i] || {};
  let ac = (r.a.ac || []).filter((x) => !same(x, t));
  let ax = (extra.ax || r.a.ax || []).filter((x) => !same(x, t));
  if (!same(old, t) && !OLD_KEY_DROPPED.has(r.i)) {
    if (OLD_KEY_HIDDEN.has(r.i)) { if (!ax.some((x) => same(x, old))) ax = [old, ...ax]; }
    else ac = [old, ...ac.filter((x) => !same(x, old))];
  }
  for (const x of extra.ac || []) if (!ac.some((y) => same(y, x))) ac.push(x);
  const a = { ...r.a, t };
  delete a.ac; delete a.ax;
  if (ac.length) a.ac = ac;
  if (ax.length) a.ax = ax;
  if (r.a.rj) { delete a.rj; a.rj = r.a.rj; }
  r.a = a;
  n++;
}
const missing = Object.keys(LINE).filter((id) => !recs.some((r) => r.i === +id));
if (missing.length) throw new Error('not in the bank: ' + missing.join(', '));
pack(recs);
console.log(`Changed ${n} keys.`);
