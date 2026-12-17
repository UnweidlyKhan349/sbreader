#!/usr/bin/env node
/* Puts back the packet's own wording where a rewording made a question worse
   instead of better, and repairs the rewordings that left damage behind.
   Found when every question reworded after ingestion was read beside its
   packet (December 17, 2026; docs/audit/rewritten-questions-2026-12-17.md).
   Most are LOST 3 questions still in the wording of a first, rough copy of
   the packets, which had brought in mistakes the packet doesn't have ("cold
   water" where the packet says hot, blocks "rolling", "to a ketone", quark
   pairs in Hawking radiation). The packet's text is used as the site shows
   questions: pronunciation guides dropped, lists written "1) …; 2) …".
   See docs/data-history.md. Run once:

     node tools/revert-rewordings-2026-12-17.js */
const { unpack, pack } = require('./bank.js');

// id -> the fields to set. `q` is the question text; `c` the choices; `a`
// replaces the answer.
const FIX = {
  // BASIS Peoria: "about ethers" gave part A's answer away.
  85942: { q: 'Answer the following two questions about organic chemistry. A) What functional group is represented by an oxygen connected to two alkyl or aryl groups? B) What common solvent and anaesthetic contains the functional group identified in part A?' },
  // DAST: a stray "[difficulty]" tag.
  32843: { q: 'All of the following terms correctly apply to the rock obsidian, except:' },
  // LOST 1: a UV-driven six-electron ring opening is conrotatory, as the
  // packet says ("conrotary", misspelt); "disrotatory" was wrong.
  69986: { q: 'Researchers at the Linac Coherent Light Source at SLAC National Accelerator Facility have been using photon scattering anisotropy to model the kinetics of the UV induced conrotatory opening of 1,3-cyclohexadiene. The reaction motif that they are studying is commonly found in the synthesis of which human hormone?' },
  // LOST 3 (high school)
  96478: { q: 'What law in electromagnetism stems from the conservation of charge, and ensures that in any junction in a current-carrying circuit, charge is always conserved?' },
  96494: { q: 'William dissolves solid sodium peroxide in hot water. Besides sodium hydroxide, what gaseous byproduct is evolved during this reaction?' },
  96499: { q: 'Three identical balls are thrown off a cliff at the same initial speed. Ball A is thrown directly upward, ball B is thrown horizontally, and ball C is thrown directly downward. Assuming air friction to be negligible, which ball will have the greatest speed just before it hits the ground?' },
  96508: { q: 'Virtually all USACO Platinum competitors use C++. C++ owes its fast run-time speed to being what type of language, in contrast to Python, an interpreted language?' },
  96520: { q: 'Adam is trying to measure the speed of light in their fiber-optic cable. However, to their surprise, they find that the measured speed is only about two-thirds of the accepted speed of light. Which of the following best explains why?' },
  96541: { q: 'A 10 kilogram block rests on a plane inclined at an angle θ. The coefficient of friction between the block and the plane is 1.7. Assuming gravity to be 9.8 m/s^2, to one significant figure and in degrees, what is the maximum angle of the plane for the block to remain at rest?' },
  96550: { q: 'By name or number, identify all of the following three elements that, when used to dope germanium, produce an N-type semiconductor: 1) Antimony; 2) Arsenic; 3) Gallium' },
  96558: { q: 'For a given chemical compound, identify all of the following 3 statements that, if true, would indicate that the compound is hydrophobic: 1) The compound has a highly electronegative element, such as nitrogen, oxygen, or fluorine; 2) The compound\'s electron pair geometry is the same as its molecular geometry; 3) The compound possesses one or more lone pairs' },
  96589: { q: 'As a future physician-scientist at NYU Grossman, Professor Mugundu is taking his introductory biochemistry course. Professor Zhang identifies a carbohydrate made up of many glucose molecules joined together by dehydration synthesis. If this compound has 56 oxygen atoms, help Professor Mugundu state the chemical formula of this compound.' },
  96594: { q: 'A 5 kg block on a frictionless surface sliding to the right at 3 m/s encounters and collides elastically with a 0.1 kg block sliding to the left at 0.7 m/s. What is the magnitude of the relative velocity between the blocks after the collision, in meters per second?' },
  96597: { q: 'What is the positive difference between the quantity 1 + 2 − 3 + 4 − 5 + ⋯ − 99 + 100 and the quantity 1 − 2 + 3 − 4 + 5 − ⋯ + 99 − 100?' },
  // The packet asks for a class of fermions; photons, Z bosons and pions
  // (the rewording's examples) are bosons.
  96636: { q: 'What class of fermions are known to be their own antiparticles?', a: { t: 'MAJORANA FERMIONS', ac: ['MAJORANA PARTICLES'] } },
  96637: { q: 'Identify all of the following 4 quantities on which the drag coefficient of an object depends: 1) Fluid density; 2) Object mass; 3) Object orientation; 4) Object cross section' },
  96677: { q: 'To two significant figures and in scientific notation, what is the momentum of a single 132-nanometer photon?' },
  96696: { q: 'At what angle of incidence is the reflected ray perpendicular to the refracted ray?' },
  96756: { q: 'It was originally thought that black holes violate conservation of information due to matter passing the event horizon, and seemingly disappearing from the universe. This was however explained by the theoretical discovery of what phenomenon, in which photon pairs are produced at the event horizon of a black hole, causing one photon to escape while the other is sucked back into the black hole?' },
  96799: { q: 'Baddie Boshan is trying to make the best box dimensions for his anime body pillow. He needs his box to have a height at least twice that of its length, a length at least 5 ft less than its width, and a volume of at least 56 cubic feet. What is the minimum number of square feet of material Boshan should use to build the box?' },
  96853: { q: '2,2′-dibromo-6,6′-dichlorobiphenyl exhibits optical activity despite not containing a chiral center. What is the term for this type of stereoisomer, which gains its chiral properties from hindered rotation of a single bond?' },
  96868: { q: 'Which of the following is closest to the limit, as n approaches infinity, of the difference between the natural logarithm of n and the nth harmonic number?' },
  96937: { q: 'Identify all of the following four statements that are TRUE concerning phonons, which represent excitations of lattice energy: 1) The Einstein model assumes that all vibrational modes of a solid have the same frequency; 2) The Debye model is a more accurate representation of phonons; 3) The heat capacity of a 3D solid saturates to 3R at high temperatures; 4) The low-temperature result of an Einstein solid is known as the Dulong–Petit law' },
  96958: { q: 'Let M be the monoid of numbers of the form 4n + 1 for nonnegative integers n under multiplication. Which of the following elements of M has factorizations that show M is not a unique factorization monoid?' },
  96988: { q: 'How many distinct values does 2⌊n/2⌋ + 3⌊n/3⌋ + 4⌊n/4⌋ take over all positive integers n less than or equal to 100?' },
  // LOST 3 (middle school)
  97073: { q: 'What is the name of the process in which an element\'s oxidation state decreases, and is commonly represented by the gaining of electrons?' },
  97137: { q: 'Planet Sriman has a mass of M and a radius of R. A ball is launched from the surface of Planet Sriman at 330 meters per second and just barely escapes the planet\'s gravitational pull. If Planet Azim has a mass of 8M and a radius of R/2, then how fast must the same ball be launched for it to escape Planet Azim\'s gravitational pull?' },
  97173: { q: 'Molality is based on the amount of solute per which of the following quantities of the solvent?' },
  97236: { q: 'Pions and gluons are examples of particles that mediate forces, and fall under what category of particles that have exclusively integer spins?' },
  97283: { q: 'The theoretical reaction A → B + C is zeroth order in A. Over time, which of the following best describes what will happen to the half-life and reaction rate, respectively?' },
  97367: { q: 'If the current of a circuit containing a resistor A, with variable resistance, is constant, then the power dissipated through resistor A varies with resistance raised to what power?' },
  97374: { q: 'Arrange the following 3 clouds in the order they would appear, from first to last, as a warm front approaches: 1) Altocumulus; 2) Cirrus; 3) Nimbostratus' },
  97393: { q: 'Houwen the genius is studying electrochemical cells and notes that water does not dissociate even though it is at the correct standard cell potential. He also notices that water needs extra potential to undergo the redox reaction, which is usually not met for water. What is the name of this potential, which is the difference between the equilibrium potential and actual cell potential?' },
  97426: { q: 'Which of the following is NOT true regarding the relativity of simultaneity?' },
  97427: { q: 'A cello string has a tension of 1200 newtons, and a linear mass density of 0.33 kilograms per meter. To two significant figures, what is the frequency in hertz of the string when plucked, given that the wavelength of the wave on the string is 0.5 meters?' },
  97473: { q: 'Houwen is using chromium-based oxidizing agents to oxidize a primary alcohol to an aldehyde. Azim points out that this is a bad idea. Which of the following is NOT a valid reason for which he could have said this?' },
  97510: { q: 'A 60-year-old female presents to the ER with a spinal fracture sustained during a light walk. Lab results show elevated levels of PTH due to hyperparathyroidism, as well as decreased levels of calcium. Through diagnostic tests, it is found that the patient has unusually high osteoclast activity, one that far exceeds osteoblast activity. What disease, characterized by reduced bone mass and density, does this patient likely have?' },
  // Science Bowl Subject Sets 1991–93
  91113: { q: 'What is the term used to describe the resistance of a liquid to flow?' },

  // Rewordings that fixed one thing and damaged another.
  // NCB: compound 2 had lost "(tert-butoxy)".
  43802: { q: 'By name or number, identify which of the following three compounds can be used to convert an acid chloride into an aldehyde: 1) Lithium aluminum hydride; 2) Lithium tri(tert-butoxy)aluminum hydride; 3) Sodium borohydride' },
  // SBL: "c ycl ic AMP".
  26301: { q: 'Adenylyl cyclase is a signaling enzyme that converts what molecule into cyclic AMP?' },
  // NSI: a stray "length of the can" at the end of the stem belongs to choice Z.
  42368: { cut: ' length of the can', c: { Z: 'Cannot be determined without knowing how high the can is above the ground relative to the length of the can' } },
  // NSB: the stem named nitric oxide as the product and asked about nitrogen dioxide.
  57425: { q: 'In an endothermic reaction, dinitrogen tetroxide decomposes to form nitrogen dioxide. If the two substances were in equilibrium in a piston, identify all of the following three conditions that would lead to the generation of more nitrogen dioxide: 1) pressure is removed from the system; 2) the temperature of the reaction is increased; 3) more dinitrogen tetroxide is added to the system.' },
  // LOST 3: three parts follow, not two.
  96971: { from: 'Answer the following 2 questions', to: 'Answer the following 3 questions' },
  // LOST 3: part II still named "protein A" after part I stopped calling it that.
  97021: { from: 'vesicles coated with protein A', to: 'vesicles coated with this protein' },
  // SMH: choices Y and Z go back to the packet's order (the key was Y).
  86675: { c: { W: 'High JH, high ecdysteroid', X: 'High JH, low ecdysteroid', Y: 'Low JH, high ecdysteroid', Z: 'Low JH, low ecdysteroid' }, a: { t: 'Low JH, high ecdysteroid', l: 'Y' } },
};

const recs = unpack();
let n = 0;
for (const r of recs) {
  const fix = FIX[r.i];
  if (!fix) continue;
  if (fix.q) r.q = fix.q;
  if (fix.cut) { if (!r.q.endsWith(fix.cut)) throw new Error(`${r.i}: no "${fix.cut}" at the end`); r.q = r.q.slice(0, -fix.cut.length); }
  if (fix.from) { if (!r.q.includes(fix.from)) throw new Error(`${r.i}: no "${fix.from}"`); r.q = r.q.replace(fix.from, fix.to); }
  if (fix.c) r.c = { ...r.c, ...fix.c };
  if (fix.a) r.a = r.f === 'MC' ? fix.a : { ...fix.a };
  n++;
}
const missing = Object.keys(FIX).filter((id) => !recs.some((r) => r.i === +id));
if (missing.length) throw new Error('not in the bank: ' + missing.join(', '));
pack(recs);
console.log(`Changed ${n} questions.`);
