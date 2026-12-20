# Questions whose wording differs from their packet (December 17, 2026)

The owner asked to see every question Claude rewrote. Every packet was downloaded again (`tools/ingest/fetch.js`, `extract.js`) and each played question's text compared, word by word, with its packet's text. Differences in notation (`10^5`, `√`, `K^(+)`), capitals, punctuation, spelling fixes (one or two letters), split or joined words, dropped pronunciation guides and page headers are not counted; a question counts when its text now uses a word its packet doesn't have. Where the matched packet question is a different question (fewer than half the words shared), it isn't counted.

Each entry gives the id, the set and packet, the words that are new, the bank's text and the packet's, and, where the git history has it, the commit that made the change. The original ingestion scripts (September and October 2026) weren't committed, so a change made while a set was first ingested has no commit of its own.

Counts:

- Compared with their packet: 93,226 played questions (the other 13,864 have no packet text the parser can read: speriphery.com rows, image-only PDFs, and sets kept whole in `tools/ingest/corrections`).
- Reworded by Claude after the set was in the bank (a commit in this repository made the change): **355**.
- Different from the packet since the set was first ingested, by Claude's ingestion: **495**.
- Different from the packet since they were imported from speriphery.com or isobowl.com on September 27 or October 3, 2026 (their wording, not Claude's): **2**.
- No packet text to compare, but the wording changed in this repository's history: **156**.

Not listed here, because they change the answer, not the question: keys cut down to what a player says (rule 3, November 11 and December 16–17, 2026; since the evening of December 17 the packet's sentence is the key again, with the short form as the first accept), wrong keys corrected (see `docs/data-history.md`), and accept lists.

## Reworded by Claude after the set was in the bank (355)

Rewordings made by a commit in this repository: the November 24 sweep of undated "current" facts (reworded so they stay true), the full review's agreed text fixes, the school-team sets' re-reads, LOST 3's first ingest from isobowl, and repairs where the bank's text was rebuilt rather than copied.

### aves-2 (1)

- **36329** aves-2 · AVES DE 6 · new words: metathesis
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: Identify all of the following three reactions for which their gaseous byproduct is IR inactive: 1) Sandmeyer reaction 2) Olefin metathesis with terminal alkenes 3) Malonic ester synthesis
  - packet: Identify all of the following three reactions for which their gaseous byproduct is IR inactive: 1) Sandmeyer reaction 2) Olefin metastasis with terminal alkenes 3) Malonic ester synthesis

### aves-2025 (2)

- **35** aves-2025 · AVES DE1 · new words: mirror
  - changed in: 2026-11-30 8ebaf43 Full review wave 5 (chunks 61-70): 63 keys corrected, 29 removed to the set lists, 19 text repairs, 786 accepts
  - bank: If an object in front of a mirror has an object distance of 12 cm and an image distance of 30 cm, what is the radius of curvature of the mirror in centimeters, rounded to the nearest whole number?
  - packet: If an object in front of a lens has an object distance of 12 cm and an image distance of 30 cm, what is the radius of curvature of the lens in centimeters, rounded to the nearest whole number?
- **96** aves-2025 · AVES DE3 · new words: huge
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: The Sloan Great Wall is a huge structure in the universe. This structure is made up of voids and what long narrow structures constituted by superclusters?
  - packet: The Sloan Great Wall is the largest structure known in the universe. This structure is made up of voids and what long narrow structures constituted by superclusters?

### based-2025 (1)

- **52094** based-2025 · BASED - Round Robin 2 · new words: while
  - changed in: 2026-12-01 fe51932 Full review wave 7: chunks 81-90
  - bank: A satellite orbits a certain planet at an altitude equal to the radius of the planet at a velocity v. If the planet's radius is doubled and so is the satellite's orbital altitude relative to the planet surface, while the planet's density remains the same, what is its new velocity, in terms of v?
  - packet: A satellite orbits a certain planet at an altitude equal to the radius of the planet at a velocity v. If the planet's radius is doubled and so satellite's orbital altitude relative to the planet surface and planet's density remains the same, what is its new velocity, in terms of v?

### bash-2025 (2)

- **47400** bash-2025 · DE3 · new words: tetroxide
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: The dimerization of nitrogen dioxide to dinitrogen tetroxide is occurring at 300 Kelvins and has Kp equal to 1. To 2 significant figures, what is the Kc for this reaction at the same temperature?
  - packet: The dimerization of nitrogen dioxide to dinitrogen pentoxide is occurring at 300 Kelvins and has Kp equal to 1. To 2 significant figures, what is the Kc for this reaction at the same temperature?
- **47587** bash-2025 · DE7 · new words: lactams
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: Yunyi is studying the mechanism of action of beta-lactams, and notice that they act as a suicide inactivator for what enzyme that catalyzes the cross-linking of peptidoglycan chains?
  - packet: Yunyi is studying the mechanism of action of beta-lactamases, and notice that they act as a suicide inactivator for what enzyme that catalyzes the cross-linking of peptidoglycan chains?

### basis-peoria-rounds (3)

- **1477** basis-peoria-rounds · Copy of Copy of DE—9 · new words: integral, infinity
  - changed in: 2026-10-03 5571700 Restore lost superscripts, rejoin split words, and fix grading/UI items; 2026-10-18 c6e365b Repair BASIS Peoria DE 4-9 and NATS 1-4 from their packets
  - bank: What is the integral from 1 to infinity of 1/x^2 dx?
  - packet: What is the∫ ∞ 1 1 x2 dx?
- **1525** basis-peoria-rounds · Copy of Copy of NATS—1 · new words: htlv
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: Contrary to its counterparts, this type of virus uses reverse transcriptase to convert its RNA to DNA and embed its genetic material into the host cell. Common examples of this virus include HIV and HTLV. What is the name of this type of virus?
  - packet: Contrary to its counterparts, this type of virus uses reverse transcriptase to convert its RNA to DNA and embed its genetic material into the host cell. Common examples of this virus include HIV and Corona Viruses. What is the name of this type of virus?
- **1543** basis-peoria-rounds · Copy of Copy of NATS—1 · new words: true
  - changed in: 2026-10-20 0c33ed8 Formatting screen, chunks 30-64: repair extraction damage; 2026-10-25 63aa0e2 Show packet links in solo and multiplayer; drop the BUMS Special joke round; formatting sweep; 2026-11-29 b96a567 Full review, wave 2 (chunks 31-38, 40): agreed fixes; removals kept in the set lists
  - bank: Which of the following is true of the planes 4x - 9y - z = 2 and x + 2y - 14z = -6?
  - packet: Which of the following is of the planes 4x-9y-z=2 and x+2y-14z=- 6

### berkeley-2023 (2)

- **50784** berkeley-2023 · BSB Round 8 · new words: paleozoic
  - changed in: 2026-11-29 6dfcef1 Full review, wave 2 part 1 (chunks 21-30, 39): agreed fixes
  - bank: Over the course of geologic history, durations of time have existed in which there was a high production of biomatter. Name the period in the Paleozoic Era during which most extensive coal deposits were created.
  - packet: Over the course of geologic history, durations of time have existed in which there was a high production of biomatter. Name the period in the Mesozoic Era during which most extensive coal deposits were created.
- **50830** berkeley-2023 · BSB Round 9 · new words: second
  - changed in: 2026-12-01 fe51932 Full review wave 7: chunks 81-90
  - bank: In meters per second, what is the speed of sound in a medium with a bulk modulus of 16 gigapascals and a density of 1 gram per cubic centimeter?
  - packet: In meters, what is the speed of sound in a medium with a bulk modulus of 16 gigapascals and a density of 1 gram per cubic centimeter?

### brooklyn-tech-invitational (1)

- **52786** brooklyn-tech-invitational · RR4 · new words: pkb
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: Cocaine has a neutral tertiary amine group with a pKb of 5.6. What is the pKa of cocaine's conjugate acid in an aqueous solution at 25° Celsius?
  - packet: Cocaine has a neutral tertiary amine group with a pKa of 5.6. What is the pKa of cocaine's conjugate acid in an aqueous solution at 25° Celsius?

### bths-2025 (1)

- **43651** bths-2025 · BTHS RR 3 · new words: hormone
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: Cholecystokinin, or CCK, is a hormone that aids in the digestion of fats and proteins by stimulating the pancreas and gallbladder. Which part of the digestive system secretes CCK?
  - packet: Cholecystokinin, or CCK, is an enzyme that aids in the digestion of fats and proteins by stimulating the pancreas and gallbladder. Which part of the digestive system secretes CCK?

### cast (4)

- **5021** cast · Round 1 (1) · new words: one, galaxies
  - changed in: 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy
  - bank: IC 1101, one of the largest known galaxies, is an example of what type of galaxy?
  - packet: IC 1101, the largest currently known galaxy, is an example of what type of galaxy?
- **5246** cast · Round 6 · new words: name, epoch, marking, proposal, international, union, geological, sciences, rejected
  - changed in: 2026-11-24 f8d7a25 Bank: undated "current" facts swept; 28 removed, 14 reworded
  - bank: What name was proposed for a new geologic epoch marking humans' significant impact on the Earth, a proposal the International Union of Geological Sciences rejected in 2024?
  - packet: What is the new geologic period currently being proposed to describe the period of which humans have had significant impact on the Earth?
- **5323** cast · Round 8 · new words: component
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: As air in the Hadley Cells moves poleward, it cools and gains a strong eastward component. This can be attributed to the Coriolis effect and the conservation of what?
  - packet: As air in the Hadley Cells moves poleward, it cools and gains a strong eastward proponent. This can be attributed to the Coriolis effect and the conservation of what?
- **70681** cast · Round 4 · new words: period
  - changed in: 2026-11-29 b96a567 Full review, wave 2 (chunks 31-38, 40): agreed fixes; removals kept in the set lists
  - bank: What outer region of the solar system is the source of long-period comets?
  - packet: What outer region of the solar system is the source of long-source comets?

### ccwt (4)

- **2558** ccwt · Bamiters+Editers - 3 · new words: inelastically
  - changed in: 2026-11-30 8ebaf43 Full review wave 5 (chunks 61-70): 63 keys corrected, 29 removed to the set lists, 19 text repairs, 786 accepts
  - bank: If a car weighing 5 kilograms that is moving at 14 meters per second on a frictionless surface inelastically collides with a 2 kilogram stationary car what is the resultant final velocity of both objects in meters per second?
  - packet: If a car weighing 5 kilograms that is moving at 14 meters per second on a frictionless surface elastically collides with a 2 kilogram stationary car what is the resultant final velocity of both objects in meters per second?
- **2618** ccwt · Langley+Editors - 2 · new words: magnetic, field
  - changed in: 2026-11-30 8ebaf43 Full review wave 5 (chunks 61-70): 63 keys corrected, 29 removed to the set lists, 19 text repairs, 786 accepts
  - bank: Suppose there is a wire carrying a current going to the top of the page. Point A is on the page and to the left of the current. What is the direction of the magnetic field at point A?
  - packet: Suppose there is a wire carrying a current going to the top of the page. Point A is on the page and to the left of the current. What is the direction of the current at point A?
- **2678** ccwt · Tesla - 2 (1) · new words: sin, cos
  - changed in: 2026-10-20 64ee51d Formatting screen, first half: repair extraction damage
  - bank: What is the period of the function f(x) = sin^2(x) * cos^2(x)?
  - packet: What is the period of the function? (x) in (x) os (x) f = s 2 * c 2
- **2688** ccwt · Tesla - 2 (1) · new words: cosh
  - changed in: 2026-10-19 fa4ef4c Add MIT MS study guides and fill long-tail gaps from the packet sweep
  - bank: Which of the following is equivalent to cosh(2x)?
  - packet: Which of the following is equivalent to? osh(2x) c

### ccwtwo (3)

- **2874** ccwtwo · CCWT Round · new words: fermilab
  - changed in: 2026-11-30 8ebaf43 Full review wave 5 (chunks 61-70): 63 keys corrected, 29 removed to the set lists, 19 text repairs, 786 accepts
  - bank: The MicroBooNE experiment at Fermilab has found evidence that sterile neutrinos may not be necessary to explain prior anomalous data. Sterile neutrinos would differ from active neutrinos in what property?
  - packet: The MicroBooNE experiment at SLAC National Accelerator Lab has found evidence that sterile neutrinos may not be necessary to explain prior anomalous data. Sterile neutrinos would differ from active neutrinos in what property?
- **2970** ccwtwo · Copy of Van Nuys Science Bowl_ CCTWO Questions · new words: jupiter
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: What phenomenon occurs between the three innermost Galilean moons in which their orbits around Jupiter become more elliptical?
  - packet: What phenomenon occurs between the three innermost Galilean moons in which their orbits around the sun become more elliptical?
- **3069** ccwtwo · mnms ccwt · new words: integer, possible, fourth, whose, other
  - changed in: 2026-11-29 b96a567 Full review, wave 2 (chunks 31-38, 40): agreed fixes; removals kept in the set lists
  - bank: How many integer lengths are possible for the fourth side of a quadrilateral whose other three sides are 3, 4, and 5?
  - packet: How many quadrilaterals have three sides of lengths 3, 4, and 5?

### clash-2026-hs (3)

- **45776** clash-2026-hs · CLASH DE 1 · new words: out
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: When a plant closes its stomata, the movement of which of the following ions is most directly responsible for the osmotic movement of water out of the guard cells?
  - packet: When a plant closes its stomata, the movement of which of the following ions is most directly responsible for the osmotic movement of water into the guard cells?
- **45997** clash-2026-hs · CLASH DE 6 · new words: vertical
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: A block is sitting on the top of a frictionless sphere that is upside down. As the block slides down the sphere, it reaches a point where it slides off and loses contact with the sphere. What is the value of the cosine of the angle with the vertical at the point where the block loses contact with the sphere?
  - packet: A block is sitting on the top of a frictionless sphere that is upside down. As the block slides down the sphere, it reaches a point where it slides off and loses contact with the sphere. What is the value of the cosine of the angle with the horizontal at the point where the block loses contact with the sphere?
- **46059** clash-2026-hs · CLASH DE 7 · new words: following
  - changed in: 2026-10-26 b93c1dc Render audit round 7: spaced negatives, compound-name dashes, read-aloud prompts
  - bank: Order the following 3 abstract algebra structures by increasing strictness: 1) Rings 2) Groups 3) Fields
  - packet: Order the follow 3 abstract algebra structures by increasing strictness: 1) Rings 2) Groups 3) Fields

### clash-2026-ms (1)

- **46386** clash-2026-ms · CLASH Finals · new words: speed, exiting
  - changed in: 2026-10-20 64ee51d Formatting screen, first half: repair extraction damage
  - bank: Nihar cuts a hole 4 meters below the top of a 5-meter tall barrel of water, open to the atmosphere. In meters per second and using g as 10 meters per second squared, what is the speed of the water exiting the hole?
  - packet: Nihar cuts a hole 4 meters below the top of a 5-meter tall barrel of water, open to the atmosphere, using g as 10 meters per second squared?

### clements-2025 (1)

- **38492** clements-2025 · Clements DE 5 · new words: larger
  - changed in: 2026-12-01 fe51932 Full review wave 7: chunks 81-90
  - bank: Two loops of wire, each carrying current I, separated by a distance d much larger than their radius feel a force F between them. If the loops are moved to a distance 2d, what is the new force between them?
  - packet: Two loops of wire, each carrying current I, separated by a distance d much smaller than their radius feel a force F between them. If the loops are moved to a distance 2d, what is the new force between them?

### csub (3)

- **49593** csub · round1-9 · new words: eight
  - changed in: 2026-12-01 fe51932 Full review wave 7: chunks 81-90
  - bank: Of the eight planets in our solar system, the innermost is Mercury. When compared to the other planets in the system, Mercury has the:
  - packet: Of the nine known planets in our solar system, the innermost is Mercury. When compared to the other planets in the system, Mercury has the:
- **49635** csub · round1-9 · new words: astatine
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: The elements Flourine, Chlorine, Bromine, Iodine, and Astatine are called
  - packet: The elements Flourine, Chlorine, Bromine, Iodine, and Antimony are called
- **50185** csub · round10-17 · new words: tommy, flowers
  - changed in: 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy
  - bank: What was the name of the electronic computing machine designed by Tommy Flowers for use in breaking complex coding schemes employed by the Germans during World War II?
  - packet: What was the name of the electronic computing machine designed by Alan Turing for use in breaking complex coding schemes employed by the Germans during World War II?

### dasoni-standard1 (3)

- **54940** dasoni-standard1 · DASONI Standard DE6 · new words: total, being
  - changed in: 2026-11-30 a39b0d3 Full review wave 4 (chunks 51-60): 64 keys corrected, 27 removed to the set lists, 21 text repairs, 277 accepts
  - bank: Nikesh is making family stickers for cars. A family can be made of up to 4 stickers in total, each one being a man, woman, boy, girl, baby, dog or cat, but must have at least one adult. How many different families can there be?
  - packet: Nikesh is making family stickers for cars. A family can be made of up to 4 stickers each of a man, woman, boy, girl, baby, dog or cat, but must have at least one adult. How many different families can there be?
- **54957** dasoni-standard1 · DASONI Standard Finals 1 · new words: three
  - changed in: 2026-11-29 6dfcef1 Full review, wave 2 part 1 (chunks 21-30, 39): agreed fixes
  - bank: Order the following three weather systems from highest to lowest wind speed: 1) Tropical storm 2) Category 5 hurricane 3) F4 tornado
  - packet: Order the following four weather systems from highest to lowest wind speed: 1) Tropical storm 2) Category 5 hurricane 3) F4 tornado
- **55094** dasoni-standard1 · DASONI Standard RR2 · new words: isosceles
  - changed in: 2026-11-30 a39b0d3 Full review wave 4 (chunks 51-60): 64 keys corrected, 27 removed to the set lists, 21 text repairs, 277 accepts
  - bank: What is the length of the short base of an isosceles trapezoid with a long base of 13, a side length of 13, and a height of 12.
  - packet: What is the length of the short base of a trapezoid with a long base of 13, a side length of 13, and a height of 12.

### dast-2025 (3)

- **32770** dast-2025 · DAST Round 2 · new words: right
  - changed in: 2026-11-30 f9e0bdd Full review wave 3 (chunks 41-50): 41 keys corrected, 14 removed to the set lists, 30 text repairs, 261 accepts
  - bank: What is the right endpoint Riemann sum with 4 subintervals of f of x equals x squared over the interval 0 to 2, inclusive?
  - packet: What is the left endpoint Riemann sum with 4 subintervals of f of x equals x squared over the interval 0 to 2, inclusive?
- **32784** dast-2025 · DAST Round 2 · new words: numbers, respectively
  - changed in: 2026-11-02 8a53b96 Spaced-hyphen pass over the whole bank; 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: A new species arises as an allopolyploid from humans and chimpanzees, with diploid chromosome numbers of 46 and 48 respectively. What is the diploid number for the human-chimpanzee?
  - packet: A new species arises as an allopolyploid from humans and chimpanzees, who have a diploid chromosome number of 48. What is the diploid number for the human-chimpanzee?
- **33018** dast-2025 · DAST Round 9 · new words: greater, than
  - changed in: 2026-10-25 63aa0e2 Show packet links in solo and multiplayer; drop the BUMS Special joke round; formatting sweep; 2026-11-30 f9e0bdd Full review wave 3 (chunks 41-50): 41 keys corrected, 14 removed to the set lists, 30 text repairs, 261 accepts
  - bank: What is the volume of the solid obtained by rotating the graph of y equals 2 over (x plus 1) for x greater than or equal to 0 around the x-axis?
  - packet: What is the volume of the solid obtained by rotating the graph of y equals 2 over open parenthesis x plus 1 close parenthesis around the x-axis?

### dast1 (1)

- **5821** dast1 · DAST Round 9 · new words: lab
  - changed in: 2026-10-20 64ee51d Formatting screen, first half: repair extraction damage; 2026-10-25 389337d Add LOST 3, keep in-event repeats, drop pronunciation notes; 2026-11-02 8a53b96 Spaced-hyphen pass over the whole bank
  - bank: Scientists at Brookhaven National Lab’s Center for Functional Nanomaterials need precise equipment in order to study the binding of SARS-CoV-2 to cells and find a way to inhibit it. In order to accomplish this, they are using what microscopic technique that uses a usually pyramidal-shaped tip attached to a cantilever that can very finely scan surfaces?
  - packet: Scientists at Brookhaven National La’s Center for Functional Nanomaterials need precise equipment in order to study the binding of SARS-CoV-2 [sars-co-v- two] to cells and find a way to inhibit it. In order to accomplish this, they are using what microscopic technique that uses a usually pyramidal-shaped tip attached to a cantilever [KAN- tuh-lee-ver] that can very finely scan surfaces?

### deadbird-invitational (1)

- **7386** deadbird-invitational · DBHSST tiebreaks_replacement questions · new words: iodine
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: What is the molecular geometry of the iodine atom in IF5?
  - packet: What is the molecular geometry of the sulfur atom in IF5?

### earth-and-space-scrimmage-2025 (1)

- **44856** earth-and-space-scrimmage-2025 · DE7 · new words: three
  - changed in: 2026-11-29 6dfcef1 Full review, wave 2 part 1 (chunks 21-30, 39): agreed fixes
  - bank: Order the following three bedforms that can be observed on a stream bed by increasing flow velocity that they indicate: 1) Planar cross-bedding; 2) Planar cross-lamination; 3) Planar lamination
  - packet: Order the following four bedforms that can be observed on a stream bed by increasing flow velocity that they indicate: 1) Planar cross-bedding; 2) Planar cross-lamination; 3) Planar lamination

### esbot-1 (5)

- **51085** esbot-1 · DE 6 · new words: three
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: Identify all of the following three compounds that act as electrophiles: I) BH3 II) NaOH III) HCOOH
  - packet: Identify all of the following four compounds that act as electrophiles: I) BH3 II) NaOH III) HCOOH
- **51198** esbot-1 · DE 9 · new words: alveoli
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: Identify all of the following 3 statements that are true of capillaries in the cardiovascular system: I) The smaller radius of capillaries results in a higher blood pressure than arteries II) Oxygen from the alveoli passively diffuses into the alveolar capillaries III) New capillaries can be formed from angiogenesis
  - packet: Identify all of the following 3 statements that are true of capillaries in the cardiovascular system: I) The smaller radius of capillaries results in a higher blood pressure than arteries II) Oxygen from the blood passively diffuses into the alveolar capillaries III) New capillaries can be formed from angiogenesis
- **51283** esbot-1 · DE 10 · new words: newtons
  - changed in: 2026-12-01 fe51932 Full review wave 7: chunks 81-90
  - bank: Thanush is playing golf with a golf ball of mass 0.05 kg. He hits the ball so that it is launched at a 45 degree angle and travels a distance of 160 meters. The golf club is in contact with the ball for 0.3 seconds. To two significant figures, what is the average force on the ball during the collision (in newtons)?
  - packet: Thanush is playing golf with a golf ball of mass 0.05 kg. He hits the ball so that it is launched at a 45 degree angle and travels a distance of 160 meters. The golf club is in contact with the ball for 0.3 seconds. To two significant figures, what is the average force on the ball during the collision (in meters per second)?
- **51433** esbot-1 · RR 2 · new words: melting
  - changed in: 2026-11-29 6dfcef1 Full review, wave 2 part 1 (chunks 21-30, 39): agreed fixes
  - bank: Order the following 3 minerals from lowest to highest melting point: 1) Olivine 2) Muscovite 3) Biotite.
  - packet: Order the following 3 minerals from lowest to highest boiling point: 1) Olivine 2) Muscovite 3) Biotite.
- **51598** esbot-1 · RR 5 · new words: three
  - changed in: 2026-10-25 389337d Add LOST 3, keep in-event repeats, drop pronunciation notes; 2026-11-30 a39b0d3 Full review wave 4 (chunks 51-60): 64 keys corrected, 27 removed to the set lists, 21 text repairs, 277 accepts
  - bank: Identify all of the following three numbers in base 13 that are divisible by 4: I) B36 II) 259 III) 435
  - packet: Identify all of the following four numbers in base 13 that are divisible by 4 [READ DIGITS INDIVIDUALLY]: I) B36 II) 259 III) 435

### esbot-2 (4)

- **7988** esbot-2 · DE11 · new words: sinh
  - changed in: 2026-10-20 64ee51d Formatting screen, first half: repair extraction damage
  - bank: Assuming A and B are arbitrary constants, identify all of the following 3 expressions that are general solutions for y(x) that satisfy the differential equation y’’ - y = 0: I) y = A cosh x + B e^x; II) y = A sinh x + B e^(-x); III) y = A e^x + B e^(-x)
  - packet: Assuming A and B are arbitrary constants, identify all of the following 3 expressions that are general solutions for y(x) that satisfy the differential equation y’’ - y = 0 [y double prime minus y equals 0] I) [y equals A cosh x plus B e to the x] II) [y equals A sinch x plus B e to the negative x] III) [y equals A e to the x plus B e to the negative x]
- **8247** esbot-2 · DE9 · new words: nearest
  - changed in: 2026-10-20 0c33ed8 Formatting screen, chunks 30-64: repair extraction damage
  - bank: A planet with the same density as Earth has half the radius of Earth and a similar atmospheric composition. Near the surface, to the nearest Kelvin per kilometer, what is the average dry adiabatic lapse rate on this body?
  - packet: A planet with the same density as Earth has half the radius of Earth and a similar atmospheric composition. Near the surface to the Kelvin per kilometer what is the average dry adiabatic lapse rate on this body?
- **8414** esbot-2 · RR3 · new words: replication
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: PCR is a very widely-used laboratory technique that uses the mechanisms of DNA replication to amplify and clone selected DNA segments. However, human DNA polymerase cannot be used in this process due to its lack of heat-resistance. What DNA polymerase is used instead?
  - packet: PCR is a very widely-used laboratory technique that uses the mechanisms of DNA transcription to amplify and clone selected DNA segments. However, human DNA polymerase cannot be used in this process due to its lack of heat-resistance. What DNA polymerase is used instead?
- **70953** esbot-2 · RR4 · new words: when, expression, written
  - changed in: 2026-10-20 0c33ed8 Formatting screen, chunks 30-64: repair extraction damage
  - bank: When the expression 81^2 + 81^2 + 81^2 is written in the form (√3)^n, what is n?
  - packet: What is the sum of the coefficients of the expanded form of? (x + y) 10

### fem-2025 (7)

- **8634** fem-2025 · DE3 · new words: naoh
  - changed in: 2026-10-19 c4d3d97 Clean up answer keys that failed their own grading; 2026-10-20 64ee51d Formatting screen, first half: repair extraction damage
  - bank: Inside of a container, Rutvik adds acetone to iodine (I2) and sodium hydroxide (NaOH). Identify all of the following three statements that are true regarding the reaction: 1) It leads to the formation of a yellow precipitate 2) It creates a carboxylic acid 3) In the end, it creates a triiodomethyl ketone
  - packet: Inside of a container, Rutvik adds acetone to iodine (Ι2) and sodium hydroxide (ΝaΟΗ). Identify all of the following three statements that are true regarding the reaction: 1) It leads to the formation of a yellow precipitate 2) It creates a carboxylic acid 3) In the end, it creates a triiodomethyl ketone
- **8798** fem-2025 · DE6 · new words: identify
  - changed in: 2026-10-20 64ee51d Formatting screen, first half: repair extraction damage; 2026-10-25 05079a4 Drop moderator grading notes from answers; fix sqrt keys, hybridization notation, writer notes
  - bank: Identify all of the following statements that are true regarding Baldwin’s rules for ring closure. 1) The classification 5-exo-trig describes a favored ring closure involving an sp^2 attacked carbon 2) The dig classification is applied when the atom undergoing attack is sp-hybridized, as found in an alkyne 3) The 5-endo-trig closure is typically disfavored due to required strain in the transition state 4) Exo cyclizations are generally favored over endo closures due to a more accessible bond-forming trajectory
  - packet: dentify all of the followingstatements that are true regarding Baldwin’s rules for ring closure. 1) The classification 5-exo-trig describes a favored ring closure involving an sp2 attacked carbon 2) The dig classification is applied when the atom undergoing attack is sp-hybridized, as found in an alkyne 3) The 5-endo-trig closure is typically disfavored due to required strain in the transition state 4) Exo cyclizations are generally favored over endo closures due to a more accessible bond-forming trajectory
- **8996** fem-2025 · RR3 · new words: xef
  - changed in: 2026-10-07 3740bdb Apply the duplicate check across every source (181 records merged)
  - bank: What is the hybridization of the Xe atom in XeF4?
  - packet: What is the hybridization of the Χe atom in ΧeF 4?
- **53558** fem-2025 · RR5 · new words: bac
  - changed in: 2026-10-15 97fe136 Fix wrong MC keys, stripped answer math and notation across the bank
  - bank: The vertices of a polygon are labeled A, B, C, and so on, in that order. If angle BAC is found to be 12 degrees, how many sides does the polygon have?
  - packet: The vertices of a polygon are labeled Α, Β, C, and so on, in that order. If angle ΒΑC is found to be 12 degrees, how many sides does the polygon have?
- **53565** fem-2025 · DE1 · new words: hclo
  - changed in: 2026-10-15 97fe136 Fix wrong MC keys, stripped answer math and notation across the bank; 2026-10-20 64ee51d Formatting screen, first half: repair extraction damage
  - bank: Rank the following acids in the order of increasing acidity. 1) H3BO3 2) HClO3 3) H3PO4
  - packet: Rank the following acids in the order of increasing acidity. 1) Η3ΒΟ3 2) ΗClΟ3 3) Η3ΡΟ4
- **53578** fem-2025 · DE2 · new words: alcl
  - changed in: 2026-10-15 97fe136 Fix wrong MC keys, stripped answer math and notation across the bank; 2026-10-20 64ee51d Formatting screen, first half: repair extraction damage
  - bank: Rank the following three solutions by increasing osmotic pressure. 1) 1 mol CaCl2 dissolved in 1 kg water 2) 2 mol AlCl3 dissolved in 5 kg water 3) 5 mol C12H22O11 dissolved in 10 kg water
  - packet: Rank the following three solutions by increasing osmotic pressure. 1) 1 mol CaCl2 dissolved in 1 kg water 2) 2 mol ΑlCl3 dissolved in 5 kg water 3) 5 mol C12Η22Ο11 dissolved in 10 kg water
- **53594** fem-2025 · DE4 · new words: abc
  - changed in: 2026-10-15 97fe136 Fix wrong MC keys, stripped answer math and notation across the bank
  - bank: Triangle ABC has an altitude with length 4 and an altitude with length 5. What is the minimum integer length of the third altitude?
  - packet: Triangle ΑΒC has an altitude with length 4 and an altitude with length 5. What is the minimum integer length of the third altitude?

### gwhs-rounds (1)

- **9676** gwhs-rounds · Round 6 · new words: centrioles
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: By name or number, identify all of the following that are characteristics of microtubules: 1) They form the cleavage furrow during cell division in animal cells, 2) They help maintain the cell’s shape, 3) They make up the nuclear lamina, 4) They make up the centrioles, 5) They are the main component of cilia and flagella
  - packet: By name or number, identify all of the following that are characteristics of microtubules: 1) They form the cleavage furrow during cell division in animal cells, 2) They help maintain the cell’s shape, 3) They make up the nuclear lamina, 4) They make up the centromeres, 5) They are the main component of cilia and flagella

### hsbt-2026 (1)

- **85152** hsbt-2026 · Double Elimination 9 · new words: four
  - changed in: 2026-11-29 b96a567 Full review, wave 2 (chunks 31-38, 40): agreed fixes; removals kept in the set lists
  - bank: Identify all of the following four statements that correctly describe the physical chemistry, radiative balance, or internal structural properties of Titan: 1) Solar ultraviolet photolysis of stratospheric methane can initiate polymerization of hydrocarbons into tholins; 2) Titan's tidal locking results in superrotation in the upper atmosphere, blocking methane convection; 3) Mountains and valleys on Titan's surface are carved out of massive methane ice sheets due to near-triple-point surface conditions; 4) Titan experiences a powerful atmospheric greenhouse effect driven by the collision-induced absorption of infrared radiation.
  - packet: Identify all of the following five statements that correctly describe the physical chemistry, radiative balance, or internal structural properties of Titan: 1) Solar ultraviolet photolysis of stratospheric methane can initiate polymerization of hydrocarbons into tholins 2) Titan's tidal locking results in superrotation in the upper atmosphere, blocking methane convection 3) Mountains and valleys on Titan's surface are carved out of massive methane ice sheets due to near-triple-point surface conditions 4) Titan experiences a powerful atmospheric greenhouse effect driven by the collision-induced absorption of infrared radiation.

### icsbt-2025 (5)

- **9958** icsbt-2025 · DE4 · new words: tfa
  - changed in: 2026-10-20 64ee51d Formatting screen, first half: repair extraction damage
  - bank: Rank the following five compounds in terms of increasing acidity. 1) Acetic acid 2) Ammonia 3) Trifluoroacetic acid [TFA] 4) p-toluene sulfonic acid 5) DBU
  - packet: Rank the following five compounds in terms of increasing acidity. Acetic acid Ammonia Trifluoroacetic acid p-toluene sulfonic acid DBU
- **10117** icsbt-2025 · RR2 · new words: area
  - changed in: 2026-10-03 5571700 Restore lost superscripts, rejoin split words, and fix grading/UI items; 2026-11-30 8ebaf43 Full review wave 5 (chunks 61-70): 63 keys corrected, 29 removed to the set lists, 19 text repairs, 786 accepts
  - bank: While Akhil and the other ASFA students are suffering at MSU, Ryan is staying in a hotel. In the hotel lobby, there is a water pitcher containing still water of height 1 meter and base area 4 m^2. Ryan takes a rock and breaks a hole 0.2 meters from the bottom. To the nearest integer, and in meters per second, what is the instantaneous velocity of the water flowing out of the hole?
  - packet: While Akhil and the other ASFA students are suffering at MSU, Ryan is staying in a hotel. In the hotel lobby, there is a water pitcher containing still water of height 1 meter and base radius 4 m2. Ryan takes a rock and breaks a hole 0.2 meters from the bottom. To the nearest integer, and in meters per second, what is the instantaneous velocity of the water flowing out of the hole?
- **10163** icsbt-2025 · RR3 · new words: statements
  - changed in: 2026-10-25 63aa0e2 Show packet links in solo and multiplayer; drop the BUMS Special joke round; formatting sweep
  - bank: Identify all of the following three statements that are true of absorbance: 1) Absorbance is proportional to path length 2) In a first-order reaction, the absorbance vs time graph will be linear 3) Spectrophotometers determine the angle light is refracted through a cuvette
  - packet: Identity all of the following three that are true of following are true of absorbance? 1) Absorbance is proportional to path length 2) In a first-order reaction, the absorbance vs time graph will be linear 3) Spectrophotometers determine the angle light is refracted through a cuvette
- **10173** icsbt-2025 · RR3 · new words: phosphate
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: Which of the following are NOT included in the net ionic equation for the precipitation reaction between Copper (II) chloride and potassium phosphate?
  - packet: Which of the following are NOT included in the net ionic equation for the precipitation reaction between Copper (II) chloride and potassium sulfate?
- **68749** icsbt-2025 · DE5 · new words: neuromorphic, computing
  - changed in: 2026-10-25 b32aa2b Render audit round 4: packet headers, stray choices, ion charges, junk accepts
  - bank: Which of the following is NOT an example of neuromorphic computing?
  - packet: Which of the following is NOT an example of a six-carbon aldose?

### icsbt-3 (1)

- **87061** icsbt-3 · Round Robin 2 · new words: first, second, third
  - changed in: 2026-11-03 3b2e23b Remove control characters from question text, and test for them
  - bank: Calculate the determinant of the 3x3 matrix with first row 2, 3, 4, second row 4, 3, 6, and third row 2, 6, 1.
  - packet: Calculate the determinant of the 3x3 matrix with - Row 1: 2, 3, 4 - Row 2: 4, 3, 6 - Row 3: 2, 6, 1

### ignis-2022 (1)

- **70666** ignis-2022 · Ignis_RR4 · new words: base
  - changed in: 2026-10-03 5571700 Restore lost superscripts, rejoin split words, and fix grading/UI items; 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: A basic buffer is prepared using 10^(−3) moles of an acid with a pKa of 3 and 10^(−3) moles of the acid’s conjugate base. What is the pH of the buffer?
  - packet: A basic buffer is prepared using 10−3 moles of an acid with a pKa of 3 and 10−3 moles of the acid’s conjugate acid. What is the pH of the buffer?

### isbl (1)

- **48612** isbl · 2024 ISBI RR2 - Final · new words: hydrochloric
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: What name is given to the famous mixture of nitric acid and hydrochloric acid, capable of dissolving gold?
  - packet: What name is given to the famous mixture of nitric acid and sulfuric acid, capable of dissolving gold?

### lexington-hs-2020-21 (1)

- **55827** lexington-hs-2020-21 · Round 11 · new words: non, consecutive
  - changed in: 2026-11-30 a39b0d3 Full review wave 4 (chunks 51-60): 64 keys corrected, 27 removed to the set lists, 21 text repairs, 277 accepts
  - bank: What is the name of the theorem that states that every number can be expressed as a sum of non-consecutive fibonacci numbers?
  - packet: What is the name of the theorem that states that every number can be expressed as a sum of 2 fibonacci numbers?

### lost-1 (4)

- **11296** lost-1 · LOST Round 10-unlocked · new words: cerebrum
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: Identify all of the following three statements that are true concerning vision: 1) The optic nerve synapses with the lateral geniculate nuclei on the way to the cerebrum; 2) Vision is integrated in the occipital lobe; 3) Opponent color cells are sensitive to a wide range of colors in contrast to being excitable by specific wavelengths of colors.
  - packet: Identify all of the following three statements that are true concerning vision: 1) The optic nerve synapses with the lateral geniculate nuclei on the way to the cerebellum; 2) Vision is integrated in the occipital lobe; 3) Opponent color cells are sensitive to a wide range of colors in contrast to being excitable by specific wavelengths of colors.
- **11602** lost-1 · LOST Round 5-unlocked · new words: half
  - changed in: 2026-10-03 5571700 Restore lost superscripts, rejoin split words, and fix grading/UI items; 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: An alloy containing metals A and B in a 1 to 1 weight ratio is dissolved in strong acid to produce A^(+) and B^(2+) cations, and is then exhaustively electrolyzed such that A is deposited first. When a pure sample of A of the same mass as the alloy is electrolyzed with the same current, it takes half as long. What is the ratio of the molar mass of A to the molar mass of B?
  - packet: An alloy containing metals A and B in a 1 to 1 weight ratio is dissolved in strong acid to produce A^+ and B2^+ cations, and is then exhaustively electrolyzed such that A is deposited first. When a pure sample of A of the same mass as the alloy is electrolyzed with the same current, it takes twice as long. What is the ratio of the molar mass of A to the molar mass of B?
- **69986** lost-1 · LOST Round 8-unlocked · new words: disrotatory
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: Researchers at the Linac Coherent Light Source at SLAC National Accelerator Facility have been using photon scattering anisotropy to model the kinetics of the UV induced disrotatory opening of 1,3 cyclohexadiene. The reaction motif that they are studying is commonly found in the synthesis of which human hormone?
  - packet: Researchers at the Linac Coherent Light Source at SLAC National Accelerator Facility have been using photon scattering anisotropy to model the kinetics © LOST ROUND 8 (Nat. DE3) PAGE 7 of the UV induced conrotary opening of 1,3 cyclohexadiene. The reaction motif that they are studying is commonly found in the synthesis of which human hormone?
- **69987** lost-1 · LOST Round 8-unlocked · new words: sin, cos
  - changed in: 2026-09-27 fd9958f Normalize formatting across every question
  - bank: Given that sin(x) − cos(x) = 1/3, compute the value of sin(2x).
  - packet: Given that, compute the value of. in(x) os(x) /3 s − c = 1 in(2x) s

### lost-3-hs (2)

- **96853** lost-3-hs · DE 5 · new words: dibromobiphenyl
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: 6,2'(prime)-dichloro-2,6'(prime)-dibromobiphenyl exhibits optical activity despite not containing a chiral center. What is the term for this type of stereoisomer, which gains its chiral properties from hindered rotation of a single bond?
  - packet: 2,2′-dibromo-6,6′-dichlorobiphenyl [two two prime dibromo six six prime dichlorobiphenyl] exhibits optical activity despite not containing a chiral center. What is the term for this type of stereoisomer, which gains its chiral properties from hindered rotation of a single bond?
- **97006** lost-3-hs · Finals 2 · new words: normal
  - changed in: 2026-12-01 e5a5db7 Full review wave 8: chunks 91-100
  - bank: Akshay is trying to find the period of a pendulum, and notices it is far from the normal 2π√(L/g) period. He realizes that this is because of the sin of x small angle approximation. When he tried to find the real period of the pendulum, which of the following functions did he get?
  - packet: Akshay is trying to find the period of a pendulum, and notices it is far from the usual period of 2π. $ %. He realizes that this is because of the small-angle approximation sin x ≈ x. When he tried to find the real period of the pendulum, which of the following functions did he get?

### lost-3-ms (1)

- **97283** lost-3-ms · DE 2 · new words: synthesis
  - changed in: 2026-10-25 63aa0e2 Show packet links in solo and multiplayer; drop the BUMS Special joke round; formatting sweep
  - bank: Theoretical synthesis reaction A → B + C is 0th order in A. Over time which of the following best describes what will happen to the half life and reaction rate respectively?
  - packet: The theoretical reaction A → B + C [A yields B plus C] is zeroth order in A. Over time, which of the following best describes what will happen to the half-life and reaction rate, respectively?

### mehs-rounds (1)

- **12321** mehs-rounds · ME HS Round 11 · new words: celsius
  - changed in: 2026-10-26 b93c1dc Render audit round 7: spaced negatives, compound-name dashes, read-aloud prompts; 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: By cooling a sample of yttrium barium copper oxide to a temperature of -181 degrees Celsius, what process begins to occur?
  - packet: By cooling a sample of yttrium barium copper oxide to a temperature of -181 kelvin, what process begins to occur?

### mhs-rounds (2)

- **13127** mhs-rounds · Copy of MHS Set 2 Round 11 (CB done) · new words: mass
  - changed in: 2026-10-03 5571700 Restore lost superscripts, rejoin split words, and fix grading/UI items; 2026-11-30 8ebaf43 Full review wave 5 (chunks 61-70): 63 keys corrected, 29 removed to the set lists, 19 text repairs, 786 accepts
  - bank: A hollow sphere has a mass of 3 kilograms and a radius of 5 meters. If it’s radius were to double and its surface area density, measured in kilograms per meters squared, were to remain the same, what would the new moment of inertia, in terms of kilograms meters squared, be for the sphere?
  - packet: A hollow sphere has a radius of 3 kilograms and a radius of 5 meters. If it’s radius were to double and its surface area density, measured in kilograms per meters squared, were to remain the same, what would the new moment of inertia, in terms of kilograms meters squared, be for the sphere?
- **13436** mhs-rounds · Copy of MHS Set 2 Round 17 · new words: truncated, icosahedron
  - changed in: 2026-11-29 6dfcef1 Full review, wave 2 part 1 (chunks 21-30, 39): agreed fixes
  - bank: What is the sum of the number of faces and the number of vertices on a truncated icosahedron, better known as a standard soccer ball?
  - packet: What is the sum of the number of faces and the number of vertices on a regular icosidodecahedron, better known as a standard soccer ball?

### mira-loma-question-database (85)

- **100538** mira-loma-question-database · 1stXQuestions · new words: ions
  - changed in: 2026-11-12 130e409 Bank: school-team key check, chunks 1-31 (biology, chemistry, energy): wrong keys corrected, unusable questions removed
  - bank: A base produces what types of ions?
  - packet: A base produces what types of atoms?
- **100595** mira-loma-question-database · 2ndXQuestions · new words: nitrogen
  - changed in: 2026-12-07 4e94390 Full review wave 17: chunks 191-200 (school sets: Tycho, Stuyvesant, Mira Loma biology)
  - bank: In addition to carbon, hydrogen, oxygen, and nitrogen; nucleic acids contain which other element?
  - packet: In addition to carbon, hydrogen, and oxygen; nucleic acids contain which other element?
- **100678** mira-loma-question-database · 10-25-10 Gen Science · copy 1 · new words: until, based, physical
  - changed in: 2026-12-08 eeb9721 Full review wave 22: chunks 241-251 (Mira Loma, Stuyvesant and Tycho physics), the last of the second pass
  - bank: Which is the only SI base unit that had, until 2019, a definition based on a single physical prototype
  - packet: Which is the only SI base unit that has an official definition derived from a single existing prototype:
- **101116** mira-loma-question-database · 11-22 · new words: identify
  - changed in: 2026-11-07 db0bdac Rounds message on release, stale-echo fix, faster first paint, lobby=general, and more
  - bank: Identify all of the following 4 organelles that are present in a plant cell and not in an animal cell: 1) Tonoplast; 2) Ribosomes; 3) Mitochondria; 4) Lysosomes
  - packet: . By name or number indicate which 2 of the 4 following organelles are present in a plant cell and not in an animal cell. Tonoplast Ribosomes Mitochondria Lysosomes
- **101171** mira-loma-question-database · 25 General Science · new words: compass
  - changed in: 2026-12-08 c4709fb Full review wave 21: chunks 231-240 (Mira Loma earth science and math, Stuyvesant and Tycho math); grader: a function of x after a number is not a unit
  - bank: Which of the following shapes is impossible to create using only a compass and a straightedge?
  - packet: Which of the following shapes is impossible to create using only a protractor and a straightedge?
- **101724** mira-loma-question-database · All Topic Questions 3 · new words: discovered
  - changed in: 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy
  - bank: Who discovered the planet Uranus in 1781?
  - packet: Who first observed the planet Uranus:
- **101765** mira-loma-question-database · All Topic Questions 4 · new words: commutator
  - changed in: 2026-12-08 eeb9721 Full review wave 22: chunks 241-251 (Mira Loma, Stuyvesant and Tycho physics), the last of the second pass
  - bank: What is the name of the generator that produces direct current with the help of a commutator
  - packet: What is the name of the generator that produces direct current with the help of a commuter:
- **101823** mira-loma-question-database · All Topic Questions 5 · copy 1 · new words: rotate
  - changed in: 2026-11-12 2cdb1cc Bank: the rest of the school-team sets checked by reader agents; docs
  - bank: What is the only planet in our solar system to rotate in a retrograde manner
  - packet: What is the only planet in our solar system to orbit the sun in a retrograde manner:
- **102737** mira-loma-question-database · AssortedFull1-11 · new words: three, shifts, when, binds
  - changed in: 2026-11-06 904b929 Final audit: grader, safety, data and link fixes
  - bank: Answer the following three questions about the hemoglobin oxygen dissociation curve: 1) A decrease in pH shifts the curve in which direction? 2) What is the name for this effect? 3) When this effect occurs, what binds to hemoglobin in place of oxygen molecules?
  - packet: Answer the following two questions about the oxygen dissociation curve shown. Label fetal hemoglobin, myoglobin, and adult hemoglobin. (a) A decrease in pH results in a shift of the hemoglobin oxygen dissociation curve in which direction? (b) What is the name for this effect? (c) If this effect occurs, what is bonded to hemoglobin in place of oxygen molecules?
- **102763** mira-loma-question-database · AssortedFull11-21 · new words: mechanical
  - changed in: 2026-11-12 2cdb1cc Bank: the rest of the school-team sets checked by reader agents; docs
  - bank: A substance that produces an electric charge when mechanical stress applied is what kind of substance?
  - packet: A substance that produces an electric charge when magnetic stress applied is what kind of substance?
- **102801** mira-loma-question-database · AssortedFull12-21 · new words: permeability
  - changed in: 2026-11-12 2cdb1cc Bank: the rest of the school-team sets checked by reader agents; docs
  - bank: Which law states that the integral of the magnetic field with respect to the length of a closed path is equal to the permeability of free space times the net current that passes through the surface bounded by the closed path?
  - packet: Which law states that the integral of the magnetic field with respect to the length of a closed path is equal to the permittivity of free space times the net current that passes through the surface bounded by the closed path?
- **102836** mira-loma-question-database · AssortedFull12-21 · new words: breathing
  - changed in: 2026-12-07 4e94390 Full review wave 17: chunks 191-200 (school sets: Tycho, Stuyvesant, Mira Loma biology)
  - bank: Which of the following is not true of the nervous regulation of breathing?
  - packet: Which of the following is not true of the nervous regulation of the heart?
- **102880** mira-loma-question-database · AssortedFull12-23 · new words: five, about
  - changed in: 2026-11-06 904b929 Final audit: grader, safety, data and link fixes
  - bank: Answer the following five questions about meiosis: 1) Which division of meiosis is called the equational division? 2) Which division of meiosis is called the reductional division? 3) In which phase of meiosis do homologs separate? 4) Mendel's first principle, segregation, is the result of which phase of meiosis? 5) Mendel's second principle, independent assortment, is the result of which phase of meiosis?
  - packet: Answer the following two questions: (a) Which stage of meiosis is called the equational division? (b) Which stage of meiosis is called the reductional division? (c) In which phase of meiosis do homologs separate? (a) Mendel’s first principle, segregation, is the result of which phase of meiosis? (b) Mendel’s second principle, independent assortment, is the result of which phase of meiosis?
- **103355** mira-loma-question-database · BIO · new words: dna
  - changed in: 2026-12-07 4e94390 Full review wave 17: chunks 191-200 (school sets: Tycho, Stuyvesant, Mira Loma biology)
  - bank: What is the synthesis of RNA under the direction of DNA called?
  - packet: What is the synthesis of RNA under the direction of RNA called?
- **103714** mira-loma-question-database · Biology Full Round, Fall 2010 · new words: land
  - changed in: 2026-12-07 4e94390 Full review wave 17: chunks 191-200 (school sets: Tycho, Stuyvesant, Mira Loma biology)
  - bank: What land biome covers the greatest amount of the earth's surface area?
  - packet: What biome covers the greatest amount of the earth’s surface area?
- **103734** mira-loma-question-database · Biology Full Round, Fall 2010 · new words: sperm, cells
  - changed in: 2026-12-07 4e94390 Full review wave 17: chunks 191-200 (school sets: Tycho, Stuyvesant, Mira Loma biology)
  - bank: What is the name of the term in which two sperm cells fertilize one ovule?
  - packet: What is the name of the term in which two pollen grains fertilize one ovule?
- **103742** mira-loma-question-database · Biology Questions 2 · new words: nonsister
  - changed in: 2026-11-12 130e409 Bank: school-team key check, chunks 1-31 (biology, chemistry, energy): wrong keys corrected, unusable questions removed
  - bank: What is the name of the site of crossing over between nonsister chromatids?
  - packet: What is the name of the site of crossing over between sister chromatids?
- **103774** mira-loma-question-database · Biology Team Round · copy 1 · new words: otolithic, membrane
  - changed in: 2026-12-07 4e94390 Full review wave 17: chunks 191-200 (school sets: Tycho, Stuyvesant, Mira Loma biology)
  - bank: Denote all of the following three statements that are true about utricles and saccules. 1: The hairs on the hair cells project into a gel called the otolithic membrane. 2: If a car moves forward, the saccule will report the motion instead of the utricle 3: The tectorial nerve receives the signals from the utricle and the saccule
  - packet: Denote all of the following three statements that are true about utricles and saccules. 1: The hairs on the hair cells project into a gel called the cupula. 2: If a car moves forward, the saccule will report the motion instead of the utricle 3: The tectorial nerve receives the signals from the utricle and the saccule
- **103828** mira-loma-question-database · Biology, Physics, Chemistry Lightning 1-18-12 · new words: three
  - changed in: 2026-12-07 4e94390 Full review wave 17: chunks 191-200 (school sets: Tycho, Stuyvesant, Mira Loma biology)
  - bank: Using words or numbers, name all of the following three substances that are found in higher concentrations in intestinal epithelial cells than in the lumen of the small intestine or the blood: I. Sodium II. Potassium III. Glucose
  - packet: Using words or numbers, name all of the following four substances that are found in higher concentrations in intestinal epithelial cells than in the lumen of the small intestine or the blood: I. Sodium II. Potassium III. Glucose
- **103830** mira-loma-question-database · BiologyMix11-15 · new words: phanerozoic
  - changed in: 2026-11-12 130e409 Bank: school-team key check, chunks 1-31 (biology, chemistry, energy): wrong keys corrected, unusable questions removed
  - bank: Which period of the Paleozoic Era of the Phanerozoic Eon began approximately 542 million years ago with a massive radiation of life?
  - packet: Which period of the Paleozoic Era of the Proterozoic Eon began approximately 542 million years ago with a massive radiation of life?
- **104272** mira-loma-question-database · bowl_practice · copy 1 · new words: biconvex
  - changed in: 2026-11-12 130e409 Bank: school-team key check, chunks 1-31 (biology, chemistry, energy): wrong keys corrected, unusable questions removed
  - bank: As a biconvex lens, the eye will project images in what position with respect to the actual object?
  - packet: As a biconcave lens, the eye will project images in what position with respect to the actual object?
- **105792** mira-loma-question-database · Energy Lightning Round · new words: installed, capacity
  - changed in: 2026-11-24 f8d7a25 Bank: undated "current" facts swept; 28 removed, 14 reworded
  - bank: Which hydroelectric power plant in Hubei, China, has an installed capacity of 22,500 MW?
  - packet: Which hydroelectric power plant in Hubei, China, is the world’s largest, producing 22, 500 MW?
- **105796** mira-loma-question-database · Energy Lightning Round · new words: generate, nearly, their, sources
  - changed in: 2026-11-24 571d9b4 Bank: restored questions re-read; 14 removed, 31 fixed
  - bank: In numbers or words, denote which of the three is false. 1) Renewable energy provides 19% of electricity generation worldwide. 2) Iceland, Norway, and Paraguay generate nearly all of their electricity from renewable sources. 3) Wind turbines have a practical energy efficiency of up to 90%.
  - packet: In numbers or words, denote which of the three is false. 1) Renewable energy provides 19% of electricity generation worldwide. 2) Iceland, Norway, and Paraguay are powered only by renewable energy. 3) Wind turbines have a practical energy efficiency of up to 90%.
- **106225** mira-loma-question-database · General Science 1 · new words: hectares
  - changed in: 2026-12-08 32b01c6 Full review wave 20: chunks 221-230 (Mira Loma earth science and energy, Stuyvesant and Tycho earth science)
  - bank: Approximately how many hectares of tropical rainforest are cut down annually?
  - packet: Approximately how many acres of tropical rainforest are cut down annually?
- **106272** mira-loma-question-database · General Science Questions · new words: until, measured, anemometer
  - changed in: 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy
  - bank: Until 1996, where was the fastest surface wind speed ever measured by an anemometer?
  - packet: Where was the fastest surface wind speed ever recorded:
- **106375** mira-loma-question-database · GENSCI · new words: until, succeeded, beams, did
  - changed in: 2026-11-24 f8d7a25 Bank: undated "current" facts swept; 28 removed, 14 reworded
  - bank: Until it was succeeded by the Facility for Rare Isotope Beams in 2022, NSCL was the largest nuclear science facility on a university campus and a leading rare isotope research facility in the United States. What did NSCL, which was located on the campus of Michigan State University, stand for?
  - packet: NSCL is the largest nuclear science facility on a university campus and is a leading rare isotope research facility in the United States. What does NSCL, which is located on the campus of Michigan State University, stand for?
- **106381** mira-loma-question-database · GENSCI · new words: first, showed, equivalent, expressed
  - changed in: 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy
  - bank: Which physicist's 1905 paper first showed that a small amount of mass is equivalent to a large amount of energy, as expressed by E = mc^2?
  - packet: Which physicist initially realized that a large amount of energy could be exploited from a small amount of mass, later proved by Einstein’s famous equation, e equals m times c squared?
- **106502** mira-loma-question-database · GS10-1 · copy 1 · new words: enantiomers
  - changed in: 2026-12-07 4e94390 Full review wave 17: chunks 191-200 (school sets: Tycho, Stuyvesant, Mira Loma biology)
  - bank: Which of the following common medications and supplements does not have any enantiomers?
  - packet: Which of the following common medications and supplements does not have any stereoisomers?
- **106698** mira-loma-question-database · January30 · new words: large
  - changed in: 2026-12-08 32b01c6 Full review wave 20: chunks 221-230 (Mira Loma earth science and energy, Stuyvesant and Tycho earth science)
  - bank: What is the name of the closest large galaxy to ours?
  - packet: What is the name of the closest galaxy to ours?
- **107530** mira-loma-question-database · LightningX11-2 · new words: confirmed
  - changed in: 2026-11-24 f8d7a25 Bank: undated "current" facts swept; 28 removed, 14 reworded
  - bank: The Large Hadron Collider, which confirmed the existence of the Higgs boson in 2012, is the world's largest and highest-energy kind of what device?
  - packet: The Large Hadron Collider, which plans to verify the existence of the Higg’s boson, is world’s largest and highest-energy kind of what device?
- **107871** mira-loma-question-database · PacketX2 · new words: carbon
  - changed in: 2026-12-08 eeb9721 Full review wave 22: chunks 241-251 (Mira Loma, Stuyvesant and Tycho physics), the last of the second pass
  - bank: Name all of the following statements that are TRUE of capacitors: 1: if a voltage is applied across a capacitor, the two plates become oppositely charged 2: each battery terminal and plate of the capacitor connected to it have an equal potential 3: high-capacitance capacitors can be made with carbon, which has a high porosity 4: the net effect of connecting capacitors in parallel is to decrease their capacitance
  - packet: Name all of the following statements that are TRUE of capacitors: 1: if a voltage is applied across a capacitor, the two plates become oppositely charged 2: each battery terminal and plate of the capacitor connected to it have an equal potential 3: high-capacitance capacitors can be made with boron, which has a high porosity 4: the net effect of connecting capacitors in parallel is to decrease their capacitance
- **108018** mira-loma-question-database · Questions22October2012 · new words: sphere
  - changed in: 2026-11-12 add04f2 Bank: every computational math question in the school-team sets re-worked; wrong keys corrected, broken ones removed
  - bank: What is the volume of a sphere with a radius of 3? Express in terms of π.
  - packet: What is the volume of a circle with a radius of 3? Express in terms of π.
- **108183** mira-loma-question-database · Questions · copy 2 · new words: centrosome
  - changed in: 2026-12-08 4f8fccb Full review wave 18: chunks 201-210 (school sets: Mira Loma, Evan Zhong study sets, Tycho chemistry, Stuyvesant chemistry)
  - bank: What is the term for a radial array of short microtubules that extend from each centrosome?
  - packet: What is the term for a radial array of short microtubules that extend from each chromosome?
- **108287** mira-loma-question-database · questions-chemistry · new words: mass
  - changed in: 2026-11-02 42d2cf9 Second read of the school-team question sets
  - bank: What are atoms of an element having the same atomic number but different mass numbers called?
  - packet: What are atoms of an element having the same atomic number but different atomic numbers called?
- **108303** mira-loma-question-database · questions-chemistry · new words: water
  - changed in: 2026-11-12 130e409 Bank: school-team key check, chunks 1-31 (biology, chemistry, energy): wrong keys corrected, unusable questions removed
  - bank: What is the heat of fusion of water?
  - packet: What is the heat of fusion?
- **108773** mira-loma-question-database · sbchem · new words: decreases
  - changed in: 2026-11-12 130e409 Bank: school-team key check, chunks 1-31 (biology, chemistry, energy): wrong keys corrected, unusable questions removed
  - bank: As the hydronium concentration of a solution increases, its pH decreases
  - packet: As the hydronium concentration of a solution increases, its pH increases:
- **108994** mira-loma-question-database · SBQ3.75 · new words: six
  - changed in: 2026-11-12 130e409 Bank: school-team key check, chunks 1-31 (biology, chemistry, energy): wrong keys corrected, unusable questions removed
  - bank: Name six of the eleven main post-Cambrian time periods, reaching from about 488 million years ago to present age.
  - packet: Name seven of the eleven main post-Cambrian time periods, reaching from about 488 million years ago to present age.
- **109010** mira-loma-question-database · SBQ3.75 · new words: rapidly, larger
  - changed in: 2026-11-24 571d9b4 Bank: restored questions re-read; 14 removed, 31 fixed
  - bank: Wind energy grew rapidly in the 2000s. Approximately how many times larger was yearly wind energy production in 2010 than in 2000?
  - packet: Wind energy has grown exponentially over the past ten years. Approximately how many times bigger is the yearly production of energy from wind than it was in 2000?
- **109123** mira-loma-question-database · Sci Bowl 12 #1 · new words: wilhelm
  - changed in: 2026-12-08 eeb9721 Full review wave 22: chunks 241-251 (Mira Loma, Stuyvesant and Tycho physics), the last of the second pass
  - bank: Wilhelm Rontgen was awarded the first Nobel Prize in Physics for his discovery of what phenomenon?
  - packet: William Rontgen was awarded the first Nobel Prize in Physics for his discovery of what phenomenon?
- **109600** mira-loma-question-database · Sci Bowl Team4 · new words: concentrating
  - changed in: 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy
  - bank: In a concentrating solar power system, what are the names of the mirrors that focus sunlight onto a pipe located at the focal line, heating up fluid inside, and producing steam which drives a turbine?
  - packet: In a power tower solar power system, what are the names of the mirrors that focus sunlight onto a pipe located at the focal line, heating up fluid inside, and producing steam which drives a turbine?
- **109618** mira-loma-question-database · Sci Bowl Team4 · new words: methylbutane
  - changed in: 2026-12-08 f54d2d5 Full review wave 19: chunks 211-220 (Mira Loma chemistry)
  - bank: The transformation of 2-methylbutene to 2-methylbutane requires a transformation from:
  - packet: The transformation of 2-methylbutene to 2-ethylbutane requires a transformation from:W) An sp orbital to an sp3 orbital X) An sp3 orbital to an sp2 orbital Y) An sp2 orbital to an sp3 orbital Z) An sp3 orbital to an sp orbital
- **109790** mira-loma-question-database · Sci Bowl Team8 · new words: observed
  - changed in: 2026-11-24 f8d7a25 Bank: undated "current" facts swept; 28 removed, 14 reworded
  - bank: What European Space Agency space observatory, launched in 2009, observed the anisotropies of the cosmic microwave background over the entire sky, at a high sensitivity and angular resolution, in order to improve upon WMAP observations?
  - packet: What is the space observatory of the European Space Agency which has recently been launched to observe the anisotropies of the cosmic microwave background over the entire sky, at a high sensitivity and angular resolution, in order to improve upon WMAP observations?
- **110504** mira-loma-question-database · Science Bowl 1 · copy 1 · new words: five
  - changed in: 2026-11-04 b734927 Grade "1: ... 2: ..." item lists, and keep rankings in order
  - bank: By name or number, which of the following five structures or features can be found in prokaryotic cells as well as eukaryotic cells? 1: Ribosomes 2: Fimbriae 3: Chromosomes 4: Cell wall 5: Lysosomes
  - packet: By name or number, which of the following four structures or features can be found in prokaryotic cells as well as eukaryotic cells? 1: Ribosomes 2: Fimbriae 3: Chromosomes 4: Cell wall 5: Lysosomes
- **110670** mira-loma-question-database · Science Bowl 3 · new words: ionization
  - changed in: 2026-11-12 130e409 Bank: school-team key check, chunks 1-31 (biology, chemistry, energy): wrong keys corrected, unusable questions removed
  - bank: This element's low density makes it useful for the construction of missiles and satellites. It is also used as windows for x-ray tubes. When alloyed with copper, it can be useful for nonsparking tools for use in oil refineries and grain elevators. For four points, name the group 2 element with the highest ionization energies.
  - packet: This element's low density makes it useful for the construction of missiles and satellites. It is also used as windows for x-ray tubes. When alloyed with copper, it can be useful for nonsparking tools for use in oil refineries and grain elevators. For four points, name the group 2 element with the highest activation energies.
- **110680** mira-loma-question-database · Science Bowl 3 · new words: upper
  - changed in: 2026-11-12 130e409 Bank: school-team key check, chunks 1-31 (biology, chemistry, energy): wrong keys corrected, unusable questions removed
  - bank: Which of the following is described as the upper layer of cells derived from the blastodisc in reptiles or from the inner cell mass in mammals, which later differentiates to form the trilaminar germ disc through gastrulation?
  - packet: Which of the following is described as the lower layer of cells derived from the blastodisc in reptiles or from the inner cell mass in mammals, which later differentiates to form the trilaminar germ disc through gastrulation?
- **110689** mira-loma-question-database · Science Bowl 3 · new words: now, china
  - changed in: 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy
  - bank: Initially pioneered by James Blyth, this form of electrical power is now produced more in China than in any other country. This form of energy can be stored, using induction, into a grid, and is often found near agricultural sites. Though not solar power, for four points, name the form of energy that is plentiful, renewable, widely distributed, clean, and produced in "farms."
  - packet: Initially pioneered by James Blyth, this form of electrical power is currently produced more in the United States than any other country. This form of energy can be stored, using induction, into a grid, and is often found near agricultural sites. Though not solar power, for four points, name the form of energy that is plentiful, renewable, widely distributed, clean, and produced in “farms.”
- **110757** mira-loma-question-database · Science Bowl 7 · new words: series
  - changed in: 2026-11-12 4ab73c5 Bank: every computational physics question in the school-team sets re-worked
  - bank: Two capacitors are connected in series. Find the equivalent capacitance if their capacitances are 8 and 2 Farads.
  - packet: Two capacitors are connected in parallel. Find the equivalent capacitance if their capacitances are 8 and 2 Farads.
- **110761** mira-loma-question-database · Science Bowl 7 · new words: one
  - changed in: 2026-11-02 c0b9fff Formatting check of the school-team question sets; 2026-11-12 130e409 Bank: school-team key check, chunks 1-31 (biology, chemistry, energy): wrong keys corrected, unusable questions removed
  - bank: Which of the following four laws is a limit law that states that the limit as the mole fraction approaches one of the partial pressure of an ideal substance divided by the mole fraction of that substance is equal to the vapor pressure of the substance?
  - packet: Which of the following four laws is a limit law that states that the limit as the mole fraction approaches zero of the partial presure of an ideal substance divided by the mole fraction of that substance is equal to the vapor pressure of the substance?
- **110782** mira-loma-question-database · Science Bowl 8 · new words: three
  - changed in: 2026-11-04 b734927 Grade "1: ... 2: ..." item lists, and keep rankings in order
  - bank: The probability that at a random locus, the alleles of two random ducks being the same is approximately 12.5%. Answer the following three questions. 1: What is the most likely relationship between two ducks? 2: Each duck can father four ducklings. If the reproductive cost of performing an altruistic act to save this duck is 25%, is the duck likely to perform this act? 3: What is the name for the rule relating the relatedness of two animals to the reproductive benefit of performing an altruistic act.
  - packet: The probability that at a random locus, the alleles of two random ducks being the same is approximately 12.5%. Answer the following two questions. 1: What is the most likely relationship between two ducks? 2: Each duck can father four ducklings. If the reproductive cost of performing an altruistic act to save this duck is 25%, is the duck likely to perform this act? 3: What is the name for the rule relating the relatedness of two animals to the reproductive benefit of performing an altruistic act.
- **110806** mira-loma-question-database · Science Bowl 9 · copy 1 · new words: divisible
  - changed in: 2026-11-12 add04f2 Bank: every computational math question in the school-team sets re-worked; wrong keys corrected, broken ones removed
  - bank: An integer, when divided by 3, has a remainder of 2. When divided by 4, it has a remainder of 3. The number is divisible by 7. What is the minimum value of this number?
  - packet: An integer, when divided by 3, has a remainder of 2. When divided by 4, it has a remainder of 3. The number divides 7. What is the minimum value of this number?
- **111003** mira-loma-question-database · Science Bowl 122612 · new words: population
  - changed in: 2026-12-08 4f8fccb Full review wave 18: chunks 201-210 (school sets: Mira Loma, Evan Zhong study sets, Tycho chemistry, Stuyvesant chemistry)
  - bank: A gene pool is undergoing Hardy-Weinberg equilibrium for a trait governed by Mendelian genetics. If the frequency of the dominant allele is 0.8, give the percent of the population expected to be homozygous dominant, heterozygous, and homozygous recessive respectively.
  - packet: A gene pool is undergoing Hardy-Weinberg equilibrium for a train governed by Mendelian genetics. If the frequency of the dominant allele is 0.8, give the percent of the popular expected to be homozygous dominant, heterozygous, and homozygous recessive respectively.
- **111912** mira-loma-question-database · Science Bowl Lightning Round Questions #1 · new words: form
  - changed in: 2026-12-08 c4709fb Full review wave 21: chunks 231-240 (Mira Loma earth science and math, Stuyvesant and Tycho math); grader: a function of x after a number is not a unit
  - bank: The precious gem, emerald, a form of what mineral?
  - packet: The precious gem, emerald, s of what mineral?
- **112396** mira-loma-question-database · Science Bowl Questions4 · new words: disaccharides
  - changed in: 2026-12-08 f54d2d5 Full review wave 19: chunks 211-220 (Mira Loma chemistry)
  - bank: Four monosaccharides are joined together to produce two disaccharides. How many molecules of water are produced as a result?
  - packet: Four monosaccharides are joined together to produce two polysaccharides. How many molecules of water are produced as a result?
- **112420** mira-loma-question-database · Science Bowl Questions4 · new words: disaccharide
  - changed in: 2026-11-02 c0b9fff Formatting check of the school-team question sets; 2026-11-12 130e409 Bank: school-team key check, chunks 1-31 (biology, chemistry, energy): wrong keys corrected, unusable questions removed
  - bank: What disaccharide is synthesized through the combination of two glucose molecules and is facilitated by the enzyme maltase?
  - packet: What polysaccaride is synthesized through the combination of two glucose molecules and is facilitated by the enzyme maltase?
- **112460** mira-loma-question-database · Science Bowl Questions6 Energy · new words: southern
  - changed in: 2026-11-24 f8d7a25 Bank: undated "current" facts swept; 28 removed, 14 reworded
  - bank: What international fusion research and engineering project is constructing a tokamak in southern France?
  - packet: What international fusion research and engineering project is currently constructing a tokamak in France, with the goal to produce fusion-based power by 2040?
- **112536** mira-loma-question-database · Science bowl Questions9 half-full round · new words: four
  - changed in: 2026-12-08 4f8fccb Full review wave 18: chunks 201-210 (school sets: Mira Loma, Evan Zhong study sets, Tycho chemistry, Stuyvesant chemistry)
  - bank: Classify the following four organisms as either archaea, bacteria, or eukarya Thermophiles, Cyanobacteria, Methanobacterium, Euglena
  - packet: Classify the following five organisms as either archaea, bacteria, or eukarya Thermophiles, Cyanobacteria, Methanobacterium, Euglena
- **112600** mira-loma-question-database · Science Bowl Questions13 Full · new words: four
  - changed in: 2026-11-12 2cdb1cc Bank: the rest of the school-team sets checked by reader agents; docs
  - bank: Order the following four spectral classes from hottest to coolest A, O, K, G
  - packet: Order the following five spectral classes from hottest to coolest A, O, K, G
- **112659** mira-loma-question-database · Science Bowl Questions16 full team · new words: particles
  - changed in: 2026-12-08 eeb9721 Full review wave 22: chunks 241-251 (Mira Loma, Stuyvesant and Tycho physics), the last of the second pass
  - bank: Order the following 4 particles from heaviest to lightest: top quark, up quark, muon neutrino, strange quark
  - packet: Order the following 4 leptons from heaviest to lightest: top quark, up quark, muon neutrino, strange quark
- **112860** mira-loma-question-database · Science bowl Questions24 full · new words: multiple
  - changed in: 2026-12-08 c4709fb Full review wave 21: chunks 231-240 (Mira Loma earth science and math, Stuyvesant and Tycho math); grader: a function of x after a number is not a unit
  - bank: If x-1 is a multiple of two, three, four, and twelve, which of the following gives the next largest value that is also divisible by these factors?
  - packet: If x-1 is a factor of two, three, four, and twelve, which of the following gives the next largest value that is also divisible by these factors?
- **112872** mira-loma-question-database · Science bowl Questions24 full · new words: derivative
  - changed in: 2026-11-12 add04f2 Bank: every computational math question in the school-team sets re-worked; wrong keys corrected, broken ones removed
  - bank: What is the derivative of log base 2 of the quantity sin 3x close quantity in simplest form?
  - packet: What is the indefinite integral oh log base 2 of the quantity sin 3x close quantity in simplest form?
- **112908** mira-loma-question-database · Science Bowl Questions25 · new words: two
  - changed in: 2026-12-08 c4709fb Full review wave 21: chunks 231-240 (Mira Loma earth science and math, Stuyvesant and Tycho math); grader: a function of x after a number is not a unit
  - bank: What is the slope of the tangent to y to the third times x equals two at (2,1)?
  - packet: What is the slope of the tangent to y to the third times x equals six at (2,1)?
- **113013** mira-loma-question-database · Science Bowl Questions28 · new words: made, announced, time, known, universe
  - changed in: 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy
  - bank: What cosmological structure, made of 73 quasars and announced in January 2013, was at the time the largest known structure in the universe, beating out the Sloan Great Wall?
  - packet: What cosmological structure consisting of 73 quasars and discovered in January 2013 is the current largest cosmological structure, beating out the Sloan Great Wall?
- **113143** mira-loma-question-database · Science Bowl Questions33 full · new words: bromine, atom
  - changed in: 2026-11-02 a69913b Apply the confident-guess rule to the flattened-math backlog; 2026-12-08 f54d2d5 Full review wave 19: chunks 211-220 (Mira Loma chemistry)
  - bank: In the allyl radical, formed by the homolytic cleavage of allyl bromide into a bromine atom and the allyl radical, which of the following best describes the orbital occupied by the unpaired electron?
  - packet: In the allyl radical, formed by the homolytic cleavage of allyl bromide into Br- and the allyl cation, which of the following best describes the orbital occupied by the unpaired electron?
- **113208** mira-loma-question-database · Science Bowl Questions35 full · new words: polaris
  - changed in: 2026-11-12 2cdb1cc Bank: the rest of the school-team sets checked by reader agents; docs
  - bank: Currently, the bright star Polaris marks the position of the North Celestial Pole. However, due to the precession of the earth's axis of rotation, it has not always been centered on the Earth's celestial pole. Also misleadingly known as Alpha Draconis, what star is historically significant as having been the pole star during ancient times.
  - packet: Currently, the bright star Sirius marks the position of the North Celestial Pole. However, due to the precession of the earth's axis of rotation, it has not always been centered on the Earth's celestial pole. Also misleadingly known as Alpha Draconis, what star is historically significant as having been the pole star during ancient times.
- **113289** mira-loma-question-database · Science Bowl Questions 2-27 · copy 1 · new words: inches
  - changed in: 2026-11-02 c0b9fff Formatting check of the school-team question sets; 2026-12-08 c4709fb Full review wave 21: chunks 231-240 (Mira Loma earth science and math, Stuyvesant and Tycho math); grader: a function of x after a number is not a unit
  - bank: To the hundredth place, what is the Dawes limit of DS-3 telescope if its primary mirror diameter is 12 inches?
  - packet: To the hundrenth place, what is the Dawes limit of DS-3 telescope if its primary mirror diameter is 12?
- **113526** mira-loma-question-database · Science Bowl Questions 12-2-10 · new words: form, arrive, sun
  - changed in: 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy
  - bank: In what form does the energy that heats the Earth arrive from the Sun?
  - packet: What type of energy heats the Earth?
- **113952** mira-loma-question-database · Science Bowl Questions Full Round #1 · copy 1 · new words: usually, inherited
  - changed in: 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy
  - bank: Which of the following diseases is usually not inherited?
  - packet: Which of the following diseases is currently not classified as a genetic disorder?
- **113976** mira-loma-question-database · Science Bowl Questions Full Round #2 · copy 1 · new words: directly, upwards
  - changed in: 2026-11-12 4ab73c5 Bank: every computational physics question in the school-team sets re-worked
  - bank: A 4 kg ball is thrown directly upwards at 10 m/s. Assuming g = 10 m/s^2, what is its kinetic energy 1 second after being thrown?
  - packet: Assuming that same ball is 4 kg, what is the kinetic energy of the ball 1 second after being thrown?
- **113985** mira-loma-question-database · Science Bowl Questions Full Round #2 · copy 1 · new words: before, redefinition, physical
  - changed in: 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy
  - bank: Before the 2019 SI redefinition, what was the only SI base unit defined by a single physical prototype?
  - packet: What is the only SI base unit that has an official definition derived from a single existing prototype?
- **115055** mira-loma-question-database · ScienceBowl1.5 · new words: operate
  - changed in: 2026-11-24 571d9b4 Bank: restored questions re-read; 14 removed, 31 fixed
  - bank: What was the first rover to operate on Mars, and what country sent it?
  - packet: What was the first rover to successfully land on Mars, and what country was it sent from?
- **115518** mira-loma-question-database · ScienceXBowl · new words: temperature, interval, smallest
  - changed in: 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy
  - bank: Which temperature interval is smallest: 1 kelvin, 1 Celsius degree, or 1 Fahrenheit degree?
  - packet: Which is greater: 1 degree Kelvin, 1 degree Celsius, or 1 Degree Fahrenheit?
- **115551** mira-loma-question-database · Sriram Pendyala Assorted Round 4 · copy 1 · new words: gives
  - changed in: 2026-12-08 eeb9721 Full review wave 22: chunks 241-251 (Mira Loma, Stuyvesant and Tycho physics), the last of the second pass
  - bank: Every morning, Farmer Brown counts the number of legs that he sees in his farm to verify that all the animals are present. Farmer Brown always counts 284 legs in one of his pens that contains cows and chickens. Later in the day, Farmer Brown gives 59.8 pounds of feed to the cow and chicken pen – each cow eats 1 pound of feed and each chicken eats 3 tenths of a pound of feed. How many animals are in the cow/chicken pen?
  - packet: Every morning, Farmer Brown counts the number of legs that he sees in his farm to verify that all the animals are present. Farmer Brown always counts 284 legs in one of his pens that contains cows and chickens. Later in the day, Farmer Brown 59.8 pounds of feed to the cow and chicken pen – each cow eats 1 pound of feed and each chicken eats 3 tenths of a pound of feed. How many animals are in the cow/chicken pen?
- **115705** mira-loma-question-database · Sriram Pendyala Assorted Round 8 · new words: dehydration
  - changed in: 2026-12-08 f54d2d5 Full review wave 19: chunks 211-220 (Mira Loma chemistry)
  - bank: Using Zaitsev's rule for regioselectivity, determine the main end product of the reaction of 2-butanol and sulfuric acid at 100 °C to form an alkene by dehydration.
  - packet: Using Zaitsev's rule for regioselectivity, determine the main end product of the reaction of 2-butanol and sulfuric acid at 100 °C to form an alkene by dehydrogenation.
- **115797** mira-loma-question-database · Sriram Pendyala Chemistry Set 1 · new words: name
  - changed in: 2026-11-12 130e409 Bank: school-team key check, chunks 1-31 (biology, chemistry, energy): wrong keys corrected, unusable questions removed
  - bank: Give the name for the following binary ionic compound: Hg2(SCN)2.
  - packet: Give the formula for the following binary ionic compound: Hg2(SCN)2.
- **115860** mira-loma-question-database · Sriram Pendyala Lightning Round 2 · new words: calculate
  - changed in: 2026-12-08 eeb9721 Full review wave 22: chunks 241-251 (Mira Loma, Stuyvesant and Tycho physics), the last of the second pass
  - bank: Calculate the positive solutions of x to the equation x^2-7x+12.
  - packet: Calculus the positive solutions of x to the equation x^2-7x+12.
- **115911** mira-loma-question-database · Sriram Pendyala Lightning Round 4 · new words: graphs
  - changed in: 2026-12-08 eeb9721 Full review wave 22: chunks 241-251 (Mira Loma, Stuyvesant and Tycho physics), the last of the second pass
  - bank: In the xy-coordinate system, the point (√6, k) is the point of intersection of the graphs y = x^2 -7 and y = -x^2 + j, where k and j are constants. What is the value of j?
  - packet: In the xy-coordinate system, the point (√6, k) is the point of intersection of the groups y = x^2 - 7 and y = -x^2 + j, where k and j are constants. What is the value of j?
- **115980** mira-loma-question-database · Sriram Pendyala Math Set 1 · new words: sum
  - changed in: 2026-11-11 85f4deb Bank: sample-read fixes in the school-team sets; docs and counts for the key cleanup
  - bank: The p-series, which is the sum from n = 1 to ∞ of 1/n^p, diverges if p is less than or equal to what number?
  - packet: The p-series, which is n=1∞1pn diverges if p is less than or equal to what number?
- **116236** mira-loma-question-database · Team Round 2 · new words: inscribed, volume
  - changed in: 2026-11-12 add04f2 Bank: every computational math question in the school-team sets re-worked; wrong keys corrected, broken ones removed
  - bank: A cone is inscribed in a cube with side lengths of 6. Which of the following is the volume of the cone?
  - packet: A cone is circumscribed in a cube with side lengths of 6. Which of the following is the area of the cone?
- **116285** mira-loma-question-database · TeamHalfRound1 · new words: kpa
  - changed in: 2026-12-08 eeb9721 Full review wave 22: chunks 241-251 (Mira Loma, Stuyvesant and Tycho physics), the last of the second pass
  - bank: A pV-diagram shows a series of thermodynamic processes, which form a rectangle. The point at the bottom left is a, top left is b, top right is c, and bottom right is d. Point a has a corresponding volume and pressure, respectively, of 1 L and 100 kPa, and point c has a corresponding volume and pressure, respectively, of 3 L and 150 kPa. In process ab, 100 J of heat are added to the system, and in process bc, 500 J of heat are added to the system. What is ΔU for the process abc?
  - packet: A pV-diagram shows a series of thermodynamic processes, which form a rectangle. The point at the bottom left is a, top left is b, top right is c, and bottom right is d. Point a has a corresponding volume and pressure, respectively, of 1 L and 100 Pa, and point c has a corresponding volume and pressure, respectively, of 3 L and 150 Pa. In process ab, 100 J of heat are added to the system, and in process bc, 500 J of heat are added to the system. What is ΔU for the process abd?
- **116307** mira-loma-question-database · TeamHalfRound2 · copy 1 · new words: hydrogen
  - changed in: 2026-11-12 a73be45 Bank: every computational chemistry question in the school-team sets re-worked
  - bank: Nitrogen and hydrogen gases react to form ammonia gas in the reaction N2 (g) + 3 H2 (g) → 2 NH3 (g). If 500 mL of N2 at 1 atm and 25 °C were available for reaction, what volume of H2, at the same temperature and pressure, would be required in the reaction? Give your answer in liters.
  - packet: Nitrogen and oxygen gases react to form ammonia gas in the reaction N2 (g) + 3 H2 (g) → 2 NH3 (g). If 500 mL of N2 at 1 atm and 25 °C were available for reaction, what volume of H2, at the same temperature and pressure, would be required in the reaction? Give your answer in liters.
- **116310** mira-loma-question-database · TeamHalfRound2 · copy 1 · new words: lim
  - changed in: 2026-11-03 3b2e23b Remove control characters from question text, and test for them
  - bank: Indicate, by name or number, all of the following four functions that have the end behavior lim_(x → +∞) f(x) = +∞: 1: the cosine function 2: the greatest integer function 3: the natural logarithmic function 4: the logistic function
  - packet: Indicate, by name or number, all of the following four functions that have the given end behavior: 1: the cosine function 2: the greatest integer function 3: the natural logarithmic function 4: the logistic function
- **116730** mira-loma-question-database · TeamPacket8 · copy 2 · new words: kept, observing, ran, out
  - changed in: 2026-11-24 571d9b4 Bank: restored questions re-read; 14 removed, 31 fixed
  - bank: What infrared space telescope, launched in 2003 by NASA, required cooling by liquid helium in order to function but kept observing in a "warm phase" after its cryogen ran out in 2009?
  - packet: What infrared space telescope, launched in 2003 by NASA, required cooling by liquid helium in order to function but continued to record observations even after the cryogen was exhausted, and is thus now in the “warm phase” of its mission?
- **116834** mira-loma-question-database · TeamPacket10 · copy 1 · new words: gadolinium
  - changed in: 2026-12-08 f54d2d5 Full review wave 19: chunks 211-220 (Mira Loma chemistry)
  - bank: Given that gadolinium-145 is a nuclide that lies below the band of stability on a graph of atomic number vs. mass number, indicate, by name or number, all of the following 4 types of decay that it can be predicted to undergo: 1: electron capture 2: proton emission 3: beta-minus emission 4: bet-plus emission
  - packet: Given that is a nuclide that lies below the band of stability on a graph of atomic number vs. mass number, indicate, by name or number, all of the following 4 types of decay that it can be predicted to undergo: 1: electron capture 2: proton emission 3: beta-minus emission 4: bet-plus emission
- **117116** mira-loma-question-database · TOSSX3 · new words: assuming, speed, when, hits
  - changed in: 2026-11-12 4ab73c5 Bank: every computational physics question in the school-team sets re-worked
  - bank: An object is thrown from a cliff 80 meters above the ground, and has a horizontal velocity of 30 meters per second. Assuming g = 10 m/s^2, what is the speed of this object when it hits the ground?
  - packet: An object is thrown from a cliff 80 meters above the ground, and has a horizontal velocity of 30 meters per second. What is the average velocity of this object?
- **117217** mira-loma-question-database · VisualBonus3 · new words: designs, today
  - changed in: 2026-11-02 c0b9fff Formatting check of the school-team question sets; 2026-11-25 f8f1e92 Bank: science questions with dated background kept; two restored
  - bank: What set of nuclear reactor designs, more advanced than most of today's light-water reactors, includes thermal reactors and fast reactors with significant advances in sustainability, reliability, and economics?
  - packet: What set of theoretical nuclear reactors, which is not expected to be available for commercial construction until 2030, includes thermal reactors and fast reactors with significant advances in sustainability, reliability, and economics, and is more advanced than most light- water reactors?

### mit-2020 (1)

- **14262** mit-2020 · round6 · new words: top
  - changed in: 2026-11-30 8ebaf43 Full review wave 5 (chunks 61-70): 63 keys corrected, 29 removed to the set lists, 19 text repairs, 786 accepts
  - bank: By name or number, identify all of the following particles which have a nonzero baryon number: 1) Pion 2) Delta particle 3) Top quark 4) Graviton
  - packet: By name or number, identify all of the following particles which have a nonzero baryon number: 1) Pion (PY-on) 2) Delta particle 3) Tau quark 4) Graviton

### mit-2021 (1)

- **14905** mit-2021 · round7 · new words: island
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: What word, German for “island mountains,” describes the remnants of a mountain after erosion in a late stage desert landscape?
  - packet: What word, German for “desert mountains,” describes the remnants of a mountain after erosion in a late stage desert landscape?

### mit-2022 (1)

- **15424** mit-2022 · Round_6 · new words: greater, than
  - changed in: 2026-10-20 64ee51d Formatting screen, first half: repair extraction damage; 2026-11-29 b96a567 Full review, wave 2 (chunks 31-38, 40): agreed fixes; removals kept in the set lists
  - bank: Over all real values of x and y greater than 1, what is the minimum possible value of log_x(y) + log_y(x)?
  - packet: Over all positive real values of x and y, what is the minimum possible value of logx y + logy x?

### mit-2023 (2)

- **15654** mit-2023 · Round 1 · new words: four
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: By name or number, order the following four rocks from smallest to largest grain size: 1) Breccia 2) Shale 3) Siltstone 4) Sandstone
  - packet: By name or number, order the following three rocks from smallest to largest grain size: 1) Breccia 2) Shale 3) Siltstone 4) Sandstone
- **15948** mit-2023 · Round 3 · new words: identical
  - changed in: 2026-11-30 8ebaf43 Full review wave 5 (chunks 61-70): 63 keys corrected, 29 removed to the set lists, 19 text repairs, 786 accepts
  - bank: A massless rod is rotating around one of its endpoints with constant angular velocity. Identical blocks A and B are attached to the rod 1 and 2 meters from the endpoint of rotation, respectively, such that the tension in the rod between the two blocks is 100 newtons. In newtons, what is the tension in the rod between the endpoint of rotation and block A?
  - packet: A massless rod is rotating around one of its endpoints with constant angular velocity. Blocks A and B are attached to the rod 1 and 2 meters from the endpoint of rotation, respectively, such that the tension in the rod between the two blocks is 100 newtons. In newtons, what is the tension in the rod between the endpoint of rotation and block A?

### mit-2024 (1)

- **16252** mit-2024 · 2024_MIT_Science_Bowl_Round_1 · new words: precursor
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: What amino acid, a metabolic precursor of cysteine, is encoded by the RNA triplet AUG?
  - packet: What amino acid, a metabolic product of cysteine, is encoded by the RNA triplet AUG?

### mit-2025 (4)

- **17058** mit-2025 · Round 12 · new words: absorbed
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: When one mole of dry ice reversibly sublimes at -78.5 degrees celsius, 25 kilojoules of heat are absorbed. To two significant figures and in joules per kelvin, what is the entropy of sublimation of one mole of dry ice?
  - packet: When one mole of dry ice reversibly sublimes at -78.5 degrees celsius, 25 kilojoules of heat are released. To two significant figures and in joules per kelvin, what is the entropy of sublimation of one mole of dry ice?
- **17150** mit-2025 · Round 14 · new words: aqueous
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: When the ciliary body overproduces aqueous humor, it can lead to what condition in the eye that causes increased intraocular pressure, and can be tested for with a blow test?
  - packet: When the ciliary body overproduces vitreous humor, it can lead to what condition in the eye that causes increased intraocular pressure, and can be tested for with a blow test?
- **17784** mit-2025 · Wildcard Round 3 · new words: incompressible
  - changed in: 2026-12-01 8d4e481 Full review wave 6 (chunks 71-80): 82 keys corrected, 34 removed to the set lists, 11 text repairs, 819 accepts
  - bank: When water is moving at 2 meters per second through a pipe of radius 6 meters, it has a pressure of 80 kilopascals. If it now moves to a part of the pipe at the same height with radius of 3 meters, and assuming the water is incompressible with a uniform density of 1000 kilograms per cubic meter, what is the new pressure, rounded to three significant figures and expressed in kilopascals?
  - packet: When water is moving at 2 meters per second through a pipe of radius 6 meters, it has a pressure of 80 kilopascals. If it now moves to a part of the pipe at the same height with radius of 3 meters, and assuming the water is incomprehensible with a uniform density of 1000 kilograms per cubic meter, what is the new pressure, rounded to three significant figures and expressed in kilopascals?
- **17819** mit-2025 · Wildcard Round 3 · new words: three
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: Order the following three celestial objects by increasing absolute magnitude: 1) Mercury 2) Venus 3) The Moon
  - packet: Order the following four celestial objects by increas- ing absolute magnitude: 1) Mercury 2) Venus 3) The Moon

### mnsbt-2024 (3)

- **47960** mnsbt-2024 · RR2 · new words: games
  - changed in: 2026-11-30 a39b0d3 Full review wave 4 (chunks 51-60): 64 keys corrected, 27 removed to the set lists, 21 text repairs, 277 accepts
  - bank: What is the maximum possible number of games in a double elimination tournament with 32 participants if there are no ties?
  - packet: What is the maximum possible number of rounds in a double elimination tournament with 32 participants if there are no ties?
- **48105** mnsbt-2024 · DE1 · new words: acids, monoglycerides, products
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: When being digested by humans, triglycerides are broken down into fatty acids and monoglycerides through enzymes called lipases. These products are then reformed into what lipoprotein complexes before being absorbed by lacteals?
  - packet: When being digested by humans, fats are broken down into triglycerides through enzymes called lipases. These triglycerides are then reformed into what lipoprotein complexes before being absorbed by lacteals?
- **48529** mnsbt-2024 · Finals 2 · new words: field
  - changed in: 2026-11-30 a39b0d3 Full review wave 4 (chunks 51-60): 64 keys corrected, 27 removed to the set lists, 21 text repairs, 277 accepts
  - bank: Consider the group consisting of the integers modulo n equipped with integer multiplication and integer addition. For which of the following values of n would this group not be a field?
  - packet: Consider the group consisting of the integers modulo n equipped with integer multiplication and integer addition. For which of the following values of n would this group not be a ring?

### mosfet-2024 (1)

- **41413** mosfet-2024 · MOSFET Round 5 · new words: inscribed
  - changed in: 2026-11-30 f9e0bdd Full review wave 3 (chunks 41-50): 41 keys corrected, 14 removed to the set lists, 30 text repairs, 261 accepts
  - bank: An equilateral triangle is inscribed in a circle of radius 2. What is its perimeter?
  - packet: An equilateral triangle lies inside a circle of radius 2. What is its perimeter?

### ncb-2026 (1)

- **43802** ncb-2026 · NCB DE 1 · new words: three
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: By name or number, identify which of the following three compounds can be used to convert an acid chloride into an aldehyde: 1) Lithium aluminum Hydride 2) Lithium tri aluminum hydride 3) Sodium Borohydride
  - packet: By name or number, identify which of the following four compounds can be used to convert an acid chloride into an aldehyde: 1) Lithium aluminum Hydride 2) Lithium tri(tert-butoxy) aluminum hydride 3) Sodium Borohydride

### nesb (1)

- **19884** nesb · de_9 · new words: sequence
  - changed in: 2026-11-30 f9e0bdd Full review wave 3 (chunks 41-50): 41 keys corrected, 14 removed to the set lists, 30 text repairs, 261 accepts
  - bank: What is the next term in the following sequence 0, 2, 6, 12, 20?
  - packet: What is the next term in the following geometric progression 0, 2, 6, 12, 20?

### nnhs-rounds (4)

- **20682** nnhs-rounds · NNHS 2020-21 Round 15 (done) · new words: ammonia
  - changed in: 2026-10-26 b93c1dc Render audit round 7: spaced negatives, compound-name dashes, read-aloud prompts; 2026-11-02 8a53b96 Spaced-hyphen pass over the whole bank; 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: Identify all of the following three statements that are true about the Haber-Bosch process: 1) It is the principle method of generating ammonia; 2) At high temperatures, the reaction equilibrium is shifted towards the products; 3) The catalyst typically requires an sulfur-based promotor.
  - packet: Identify all of the following three statements that are true about the Haber–Bosch process: 1) It is the principle method of generating nitric acid; 2) At high temperatures, the reaction equilibrium is shifted towards the products; 3) The catalyst typically requires an sulfur-based promotor.
- **20768** nnhs-rounds · NNHS 2020-21 Round 17 (done) · new words: elliptical
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: An elliptical galaxy is classified as E4. Which of the following is closest to its eccentricity?
  - packet: A spiral galaxy is classified as E4. Which of the following is closest to its eccentricity?
- **21008** nnhs-rounds · NNHS 2020-21 Round 6 (done) · new words: rotation
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: Only two planets in the solar system have retrograde rotation, Venus and Uranus. Both planets likely experienced what event, resulting in this kind of motion?
  - packet: Only two planets in the solar system experience retrograde motion, Venus and Uranus. Both planets likely experienced what event, resulting in this kind of motion?
- **21083** nnhs-rounds · NNHS 2020-21 Round 7 (done) · new words: polymer
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: Scientists at Brookhaven National Lab are studying the use of electron shuttle proteins in the construction of plant cell walls. They found that the shuttle proteins delivered electrons to help synthesize the H, G, and S subtypes of what rigid polymer?
  - packet: Scientists at Brookhaven National Lab are studying the use of electron shuttle proteins in the construction of plant cell walls. They found that the shuttle proteins delivered electrons to help synthesize the H, G, and S subtypes of what rigid protein?

### nsb-ms-regs (14)

- **75352** nsb-ms-regs · Set 1 · Round 15 · new words: telescopes
  - changed in: 2026-12-06 d335269 Full review wave 13: chunks 141-150 (official DOE earth and space)
  - bank: Instead of lenses, what do reflector telescopes use to collect light from celestial objects?
  - packet: Instead of lenses, what do refractor telescope use to collect light from celestial objects?
- **76029** nsb-ms-regs · Set 3 · Round 2 · new words: brachii
  - changed in: 2026-12-06 58afc48 Full review wave 9: chunks 101-110 (official DOE regionals and middle school)
  - bank: Which of the following is the location of the biceps brachii muscle:
  - packet: Which of the following is the location of the biceps humoris muscle:
- **77855** nsb-ms-regs · Set 5 · Round 9 · new words: while
  - changed in: 2026-10-26 ac04813 Render audit round 8: ions, spelled-out aids, boson signs; grader literal match ignores markup
  - bank: Assuming that g is 10 meters per second squared and providing your answer as a decimal to the nearest tenth, calculate the coefficient of friction for a 50 kilogram box, which experiences a force of 200 newtons of friction while being pulled at a constant velocity across a level surface.
  - packet: Assuming that g is 10 meters per second squared and providing your answer as a decimal to the nearest tenth, calculate the coefficient of friction for a 50 kilogram box, which experiences a force of 200 newtons of friction. being pulled at a constant velocity across a level surface.
- **79071** nsb-ms-regs · Set 7 · Round 1 · new words: erupted, during
  - changed in: 2026-10-25 389337d Add LOST 3, keep in-event repeats, drop pronunciation notes; 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy
  - bank: What type of lava rock erupted from the Hawaiian volcanic vent of Pu'u O'o during its 1983 to 2018 eruption?
  - packet: What type of lava rock is currently erupting from the Hawaiian Island volcanic vent of Pu’u O’o?
- **79770** nsb-ms-regs · Set 7 · Round 15 · new words: mcmurdo
  - changed in: 2026-12-06 d335269 Full review wave 13: chunks 141-150 (official DOE earth and space)
  - bank: Piedmont glaciers, such as the Wilson-Piedmont glacier in McMurdo Sound, Antarctica, are defined by which of the following characteristics?
  - packet: Piedmont glaciers, such as the Wilson-Piedmont glacier in Murdo Sound, Antarctica, are defined by which of the following characteristics?
- **81112** nsb-ms-regs · Set 9 · Round 14 · new words: anode
  - changed in: 2026-12-06 052126e Full review wave 11: chunks 121-130 (official DOE chemistry, middle school chemistry and biology)
  - bank: What type of rechargeable battery, often used in cell phones and laptop computers, includes a lithium-cobalt oxide cathode and a carbon anode?
  - packet: What type of rechargeable battery, often used in cell phones and laptop computers, includes a lithium-cobalt oxide cathode and a carbon cathode?
- **81670** nsb-ms-regs · Set 10 · Round 9 · new words: war
  - changed in: 2026-10-25 63aa0e2 Show packet links in solo and multiplayer; drop the BUMS Special joke round; formatting sweep
  - bank: The Ames Laboratory produced approximately 2 million pounds of uranium to contribute to what World War II effort?
  - packet: The Ames Laboratory produced approximately 2 million pounds of uranium to contribute to what World World II effort?
- **81715** nsb-ms-regs · Set 10 · Round 10 · new words: converted, into
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: In the body, beta-carotene is converted into what vitamin?
  - packet: In the body, beta-carotene is produced from what vitamin?
- **81874** nsb-ms-regs · Set 10 · Round 14 · new words: when, opened
  - changed in: 2026-11-24 f8d7a25 Bank: undated "current" facts swept; 28 removed, 14 reworded
  - bank: In what California desert is the Ivanpah Solar Electric Generating System, which was the world's largest solar thermal power station when it opened in 2014?
  - packet: In what California desert is the Ivanpah Solar Electric Generation System, the world's largest solar thermal power station?
- **81996** nsb-ms-regs · Set 10 · Round 16 · new words: more, than, two, membranes
  - changed in: 2026-12-06 856e6eb Full review wave 10: chunks 111-120 (official DOE middle school biology and high school chemistry)
  - bank: Plastids surrounded by more than two membranes are evidence for what?
  - packet: Plastids surrounded by a double membrane are evidence for what?
- **82557** nsb-ms-regs · Set 11 · Round 12 · new words: heating, absence, air
  - changed in: 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy
  - bank: Coke is produced by heating what fuel in the absence of air?
  - packet: Coke is produced as a byproduct of the burning of what fuel?
- **84415** nsb-ms-regs · Sample Rounds · Round Robin 2 · new words: known
  - changed in: 2026-10-26 b93c1dc Render audit round 7: spaced negatives, compound-name dashes, read-aloud prompts
  - bank: Water is released into the atmosphere by plants through a process known as
  - packet: Water is released into the atmosphere by plants through a process know as.
- **84433** nsb-ms-regs · Sample Rounds · Round Robin 5 · new words: stratosphere
  - changed in: 2026-12-07 f20c84d Full review wave 14: chunks 151-170 (official DOE earth and space, and math)
  - bank: What is the name given to the boundary between the Earth's Troposphere and the Stratosphere?
  - packet: What is the name given to the boundary between the Earth’s Troposphere and the Mesosphere?
- **84462** nsb-ms-regs · Sample Rounds · Round Robin 5 · new words: toward
  - changed in: 2026-12-06 856e6eb Full review wave 10: chunks 111-120 (official DOE middle school biology and high school chemistry)
  - bank: What is the name of the only blood vessel in the human body that carries oxygen-rich blood TOWARD the heart?
  - packet: What is the name of the only blood vessel in the human body that carries oxygen-rich blood AWAY from the heart?

### nsb-nationals-2005 (2)

- **89105** nsb-nationals-2005 · Round 3 · new words: heavy, until
  - changed in: 2026-11-24 571d9b4 Bank: restored questions re-read; 14 removed, 31 fixed
  - bank: What large machine, which came on line in the summer of 2000 at the Department of Energy’s Brookhaven National Lab, was the world’s highest-energy heavy-ion collider until 2010:
  - packet: What large machine, which came on line in the summer of 2000 at the Department of Energy’s Brookhaven National Lab, is the world’s highest energy ion collider:
- **89659** nsb-nationals-2005 · Round 14 · new words: popularized, polar, area, diagram, coxcomb
  - changed in: 2026-11-24 571d9b4 Bank: restored questions re-read; 14 removed, 31 fixed
  - bank: This nurse/statistician was the first person in the English speaking world to apply statistics to the study of public health and popularized the polar area diagram, or "coxcomb":
  - packet: This nurse/statistician was the first person in the English speaking world to apply statistics to the study of public health and invented the pie chart:

### nsb-regionals-2002-b (2)

- **88599** nsb-regionals-2002-b · Round 9 · new words: known
  - changed in: 2026-10-26 b93c1dc Render audit round 7: spaced negatives, compound-name dashes, read-aloud prompts
  - bank: The ratio of total leaf surface area to the total ground surface area covered by the leaves is known as what?
  - packet: The ratio of total leaf surface area to the total ground surface area covered by the leaves is know as what?
- **88604** nsb-regionals-2002-b · Round 9 · new words: roentgen
  - changed in: 2026-12-07 ec95110 Full review wave 16: chunks 181-190 (the last of the official DOE sets)
  - bank: Roentgen discovered that x-rays were produced by:
  - packet: Rutherford discovered that x-rays were produced by:

### nsb-regs (26)

- **56229** nsb-regs · Set 1 · Round 5 · new words: one, third
  - changed in: 2026-09-27 f80b1fc Make the bank high-school only, file off-syllabus subjects under Energy, repair NSB Regs
  - bank: Assuming that the natural log of 5 = 1.6, find, to the first decimal place, the natural log of 5 to the one-third power, that is, the natural log of 5^(1/3).
  - packet: Assuming that the natural log of 5 = 1.6, find, to the first decimal place, the natural log of 3 1 5:
- **56325** nsb-regs · Set 1 · Round 7 · new words: when, strip, sodium, reacts, dilute, hcl
  - changed in: 2026-09-27 f80b1fc Make the bank high-school only, file off-syllabus subjects under Energy, repair NSB Regs
  - bank: The release of hydrogen gas when a strip of sodium reacts with dilute HCl is called:
  - packet: The release of hydrogen gas in the above experiment is called:
- **56558** nsb-regs · Set 1 · Round 12 · new words: oscillation, experiments
  - changed in: 2026-12-07 18abf75 Full review wave 15: chunks 171-180 (official DOE math and physics)
  - bank: What physical property of neutrinos, which was confirmed by neutrino oscillation experiments, contradicts earlier assumptions that neutrinos travel at the speed of light?
  - packet: What physical property of neutrinos, which was confirmed in the past decade, contradicts earlier assumptions that neutrinos travel at the speed of light?
- **56685** nsb-regs · Set 1 · Round 15 · new words: minutes, seconds
  - changed in: 2026-09-27 f80b1fc Make the bank high-school only, file off-syllabus subjects under Energy, repair NSB Regs
  - bank: Convert the angle, 18° 18' 36'' (18 degrees, 18 minutes, 36 seconds) to degrees, to the second decimal place:
  - packet: Convert the angle, 18°18’36” to degrees, to the second decimal place:
- **56713** nsb-regs · Set 1 · Round 15 · new words: sixth
  - changed in: 2026-09-27 f80b1fc Make the bank high-school only, file off-syllabus subjects under Energy, repair NSB Regs; 2026-10-18 fed77d9 Re-check isobowl.com: add National Chemistry Bowl Fall 2026 and missing NSB questions
  - bank: Arrange the following 4 radicals in order of increasing value: the sixth root of 12; the sixth root of 63; ∛2; ∜8
  - packet: Arrange the following 4 radicals in order of increasing value: 6 12; 6 63; 3 2; 4 8
- **56718** nsb-regs · Set 1 · Round 15 · new words: solar, masses
  - changed in: 2026-12-06 4884b9d Full review wave 12: chunks 131-140 (official DOE earth and space, and energy)
  - bank: In solar masses to the first decimal place, what is the Chandrasekhar Limit?
  - packet: In astronomical units to the first decimal place, what is the Chandrasekhar Limit?
- **56757** nsb-regs · Set 1 · Round 16 · new words: entropy
  - changed in: 2026-11-02 a69913b Apply the confident-guess rule to the flattened-math backlog; 2026-11-11 d52edd6 Formatting audit of the bank; grader reads slash fractions, Greek names and x as times; 2026-12-06 856e6eb Full review wave 10: chunks 111-120 (official DOE middle school biology and high school chemistry)
  - bank: For the following 3 processes, predict whether the change in entropy, or ΔS°, is positive or negative, respectively: 1) decomposition of ammonium nitrate 2) sublimation of dry ice 3) condensation of gaseous iodine to liquid iodine
  - packet: For the following 3 processes, predict whether the change in enthalpy, or ∆S°, is positive or negative, respectively: 1) decomposition of ammonium nitrate 2) sublimation of dry ice 3) condensation of gaseous iodine to liquid iodine
- **57425** nsb-regs · Set 2 · Round 13 · new words: dioxide
  - changed in: 2026-12-06 856e6eb Full review wave 10: chunks 111-120 (official DOE middle school biology and high school chemistry)
  - bank: In an endothermic reaction, dinitrogen tetroxide decomposes to form nitric oxide. If the two substances were in equilibrium in a piston, identify all of the following three conditions that would lead to the generation of more nitrogen dioxide: 1) pressure is removed from the system; 2) the temperature of the reaction is increased; 3) more dinitrogen tetroxide is added to the system.
  - packet: In an endothermic reaction, dinitrogen tetroxide decomposes to form nitric oxide. If the two substances were in equilibrium in a piston, identify all of the following three conditions that would lead to the generation of more nitric oxide: 1) pressure is removed from the system; 2) the temperature of the reaction is increased; 3) more dinitrogen tetroxide is added to the system.
- **57532** nsb-regs · Set 2 · Round 15 · new words: following
  - changed in: 2026-09-27 f80b1fc Make the bank high-school only, file off-syllabus subjects under Energy, repair NSB Regs; 2026-10-20 0c33ed8 Formatting screen, chunks 30-64: repair extraction damage
  - bank: Evaluate the following limit: lim_(x → ∞) x(-1 + e^(1/x))
  - packet: Evaluate lim xx →∞ xx(−1 + ee1 xx ⁄) [the limit as x approaches infinity of x times the quantity negative 1 plus e to the 1 over x].
- **57776** nsb-regs · Set 3 · Round 5 · new words: fifth
  - changed in: 2026-09-27 f80b1fc Make the bank high-school only, file off-syllabus subjects under Energy, repair NSB Regs; 2026-12-07 f20c84d Full review wave 14: chunks 151-170 (official DOE earth and space, and math)
  - bank: Solve the following radical equation for x, when x is a real number: the fifth root of (x+1) = 2
  - packet: Solve the following radical equation for x, when x is a real number: 2 1 5 = + x
- **58910** nsb-regs · Set 4 · Round 11 · new words: column, vector, matrix
  - changed in: 2026-10-20 0c33ed8 Formatting screen, chunks 30-64: repair extraction damage; 2026-10-25 389337d Add LOST 3, keep in-event repeats, drop pronunciation notes
  - bank: What transformation is represented by the multiplication of the column vector [x, y] by the matrix [[1, 0], [0, -1]]?
  - packet: What transformation is represented by the multiplication of by?
- **59034** nsb-regs · Set 4 · Round 13 · new words: india
  - changed in: 2026-12-06 4884b9d Full review wave 12: chunks 131-140 (official DOE earth and space, and energy)
  - bank: Flood basalts, such as the Cretaceous Deccan Traps in India, may have had a major impact on which of the following past events?
  - packet: Flood basalts, such as the Cretaceous Deccan Traps in Siberia, may have had a major impact on which of the following past events?
- **59584** nsb-regs · Set 5 · Round 7 · new words: standard, form
  - changed in: 2026-09-27 f80b1fc Make the bank high-school only, file off-syllabus subjects under Energy, repair NSB Regs
  - bank: Find the following quotient of complex numbers in standard a + bi form: (4 + i)/(1 – 2i).
  - packet: Find the following quotient of complex numbers: (4 + i)/(1 – 2i).
- **59849** nsb-regs · Set 5 · Round 13 · new words: kilograms
  - changed in: 2026-12-07 18abf75 Full review wave 15: chunks 171-180 (official DOE math and physics)
  - bank: A spring mass system is vibrating along a frictionless horizontal floor. The spring constant is 8 newtons per meter, the amplitude is 5 centimeters, and the period is 4 seconds. What is the mass of the system in kilograms in terms of pi?
  - packet: A spring mass system is vibrating along a frictionless horizontal floor. The spring constant is 8 newtons per meter, the amplitude is 5 centimeters, and the period is 4 seconds. What is the mass of the system in newtons in terms of pi?
- **60379** nsb-regs · Set 6 · Round 9 · new words: where
  - changed in: 2026-09-27 f80b1fc Make the bank high-school only, file off-syllabus subjects under Energy, repair NSB Regs; 2026-10-20 0c33ed8 Formatting screen, chunks 30-64: repair extraction damage
  - bank: In the three by three matrix, where row one contains negative 2, 2, and 0; row two contains 4, 1, and negative 5; row three contains 8, 3, and 7, which is the x_(2,3) element?
  - packet: In the three by three matrix, [such that row one contains negative 2, 2, and 0; row two contains 4, 1, and negative 5; row three contains 8, 3, and 7], which is the [x sub 2, 3] element?
- **61349** nsb-regs · Set 7 · Round 13 · new words: under, kyoto, protocol, first, commitment, period, assigned
  - changed in: 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy
  - bank: Under the Kyoto Protocol's first commitment period, what 100-year global warming potential was assigned to methane?
  - packet: According to the United Nations, what is the global warming potential of methane on a 100 year time scale?
- **61655** nsb-regs · Set 8 · Round 3 · new words: epa, approved, light, model, year, newer
  - changed in: 2026-11-24 571d9b4 Bank: restored questions re-read; 14 removed, 31 fixed
  - bank: The EPA has approved what ethanol fuel blend for use in cars and light trucks of model year 2001 and newer?
  - packet: Since 2007 all cars and trucks in the US have been produced to be able to use what specific ethanol fuel blend?
- **61854** nsb-regs · Set 8 · Round 7 · new words: concentrating
  - changed in: 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy
  - bank: In a concentrating solar power system, what are the names of the mirrors that focus sunlight onto a pipe located at the focal line, heating up fluid inside and producing steam that drives a turbine?
  - packet: In a solar power tower system, what are the names of the mirrors that focus sunlight onto a pipe located at the focal line, heating up fluid inside and producing steam that drives a turbine?
- **61877** nsb-regs · Set 8 · Round 8 · new words: two, parts, respectively
  - changed in: 2026-09-27 f80b1fc Make the bank high-school only, file off-syllabus subjects under Energy, repair NSB Regs
  - bank: There are two parts to this question: the Sun’s energy is generated from the fusion of what element to form what other element, respectively?
  - packet: The Sun’s energy is generated from the fusion of what element to form what other element?
- **63449** nsb-regs · Set 10 · Round 8 · new words: aldehydes
  - changed in: 2026-12-06 052126e Full review wave 11: chunks 121-130 (official DOE chemistry, middle school chemistry and biology)
  - bank: What compounds, examples of which include glyceraldehyde and mannose, are formally polyhydroxy aldehydes or ketones with empirical formula CH2O and are the basic energy, storage, and structural molecules of life?
  - packet: What compounds, examples of which include glyceraldehyde and mannose, are formally polyhydroxy ketones with empirical formula CH2O and are the basic energy, storage, and structural molecules of life?
- **63741** nsb-regs · Set 10 · Round 14 · new words: there, two, required, answers
  - changed in: 2026-09-27 f80b1fc Make the bank high-school only, file off-syllabus subjects under Energy, repair NSB Regs
  - bank: There are two required answers to this question. Nearly all residential electricity in the United States is supplied at electrical outlets at what voltage, in volts, and frequency in Hertz?
  - packet: Nearly all residential electricity in the United States is supplied at electrical outlets at what voltage, in volts, and frequency in Hertz?
- **64153** nsb-regs · Set 11 · Round 6 · new words: respectively
  - changed in: 2026-09-27 f80b1fc Make the bank high-school only, file off-syllabus subjects under Energy, repair NSB Regs
  - bank: What are the radius and the coordinates of the center of the circle, respectively, with equation x^2 - 14x + y^2 + 8y + 41 = 0?
  - packet: What are the radius and the coordinates of the center of the circle with equation x2 – 14x + y2 + 8y + 41 = 0?
- **64888** nsb-regs · Set 12 · Round 5 · new words: decades
  - changed in: 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy
  - bank: Gaseous diffusion was for decades the most common method used in the United States for the enrichment of uranium. What is the chemical formula of the gaseous uranium compound in this stage?
  - packet: Gaseous diffusion is currently the most common method used in the United States for the enrichment of uranium. What is the chemical formula of the gaseous uranium compound in this stage?
- **65707** nsb-regs · Set 13-14 · Round 6 · new words: device, first, designed, now
  - changed in: 2026-11-24 f8d7a25 Bank: undated "current" facts swept; 28 removed, 14 reworded
  - bank: A stellarator, a device first designed at what is now the Princeton Plasma Physics Lab, is used to confine what phase of matter?
  - packet: Scientists at Princeton Plasma Physics Lab are building the world's largest stellarator, which is used to confine what phase of matter?
- **65718** nsb-regs · Set 13-14 · Round 6 · new words: edward, harold, detected
  - changed in: 2026-12-06 d335269 Full review wave 13: chunks 141-150 (official DOE earth and space)
  - bank: Edward Purcell and Harold Ewen detected the 21-centimeter spectral line originating from what element?
  - packet: Edwin Purcell won the Nobel Prize in Physics for detecting the 21-centimeter spectral line originating from what element?
- **66918** nsb-regs · Set 15 · Round 15 · new words: enzymatically
  - changed in: 2026-12-06 58afc48 Full review wave 9: chunks 101-110 (official DOE regionals and middle school)
  - bank: A particular Next-Generation Sequencing technique works through detecting flashes of light that are enzymatically generated when a correct nucleotide is added. This happens because the addition of each nucleotide releases what high-energy ion?
  - packet: A particular Next-Generation Sequencing technique works through detecting flashes of light that are enzyme-atically generated when a correct nucleotide is added. This happens because the addition of each nucleotide releases what high-energy ion?

### nsba1 (2)

- **21361** nsba1 · Playoffs 2.2 · new words: luminosity
  - changed in: 2026-10-15 1a6d514 Add visual bonuses: 340 questions with images, Visual filter, figure display and lightbox; 2026-12-08 11b60d4 Full review wave 24: the 601 visual questions read with their pictures; three broken pictures replaced from their sources
  - bank: The image shows the M-sigma relation, an empirical correlation between the value of sigma for a galactic bulge and the mass of the supermassive black hole at its center. Answer the following two questions about the image: 1) What quantity is represented by sigma, which is usually calculated after repeatedly measuring Doppler shifts for different objects in the galactic bulge? 2) What similar empirical law exists between the value of sigma and the luminosity of an elliptical galaxy?
  - packet: . The image shows the M-sigma relation, an empirical correlation between the value of sigma for a galactic bulge and the mass of the supermassive black hole at its center. Answer the following two questions about the image: I) What quantity is represented by sigma, which is usually calculated after repeatedly measuring Doppler shifts for different objects in the galactic bulge? II) What similar empirical law exists between the value of sigma and the mass of an elliptical galaxy?
- **21447** nsba1 · RR10 · new words: autoimmunity
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: Identify all of the following 3 diseases that are caused by autoimmunity: 1) Rheumatoid arthritis; 2) Celiac Disease; 3) Lyme Disease
  - packet: Identify all of the following 3 diseases that are caused by you: 1) Rheumatoid arthritis; 2) Celiac Disease; 3) Lyme Disease

### nsba2 (1)

- **22011** nsba2 · RR4 (1) · new words: face
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: The fluorite crystal structure has a unit cell with 4 cations occupying the normal positions in a face centered cubic structure, and 8 anions occupying holes in the structure. What percent of the occupied holes are octahedral?
  - packet: The fluorite crystal structure has a unit cell with 4 cations occupying the normal positions in a body centered cubic structure, and 8 anions occupying holes in the structure. What percent of the occupied holes are octahedral?

### nsfbl (1)

- **42122** nsfbl · NSFBL Round 9 · new words: nitric
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: Adrian is trying to react nitric oxide with oxygen gas to produce nitrogen dioxide. He knows beforehand that the standard enthalpy of formation of nitric oxide is 90 kJ/mol. Given that the standard enthalpy of the reaction is -114 kJ/mol, what is the standard enthalpy of formation of nitrogen dioxide, in kilojoules/mole?
  - packet: Adrian is trying to react nitrous oxide with oxygen gas to produce nitrogen dioxide. He knows beforehand that the standard enthalpy of formation of nitrous oxide is 90 kJ/mol. Given that the standard enthalpy of the reaction is -114 kJ/mol, what is the standard enthalpy of formation of nitrogen dioxide, in kilojoules/mole?

### nsi-2023 (1)

- **42260** nsi-2023 · NSI RR 3 · new words: ignition, facility, type, lasers, compress, fuel, pellet, did
  - changed in: 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy
  - bank: In December 2022, Lawrence Livermore National Lab's National Ignition Facility became the first to produce a net energy gain from a fusion reaction. What type of fusion, which uses lasers to compress a fuel pellet, did it use?
  - packet: In December 2022, Lawrence Livermore National Lab became the first lab on Earth to produce a net energy gain from a fusion reaction. What is the name given to the torus-shaped plasma confinement device that was used for this fusion reaction?

### nsi_2024 (1)

- **22138** nsi_2024 · NSI2_Finals · new words: invertible
  - changed in: 2026-11-30 f9e0bdd Full review wave 3 (chunks 41-50): 41 keys corrected, 14 removed to the set lists, 30 text repairs, 261 accepts
  - bank: If A is an invertible n x n matrix, then which of the following statements is NOT true?
  - packet: If A is a n x n matrix, then which of the following statements is NOT true?

### nwi-2025 (1)

- **52273** nwi-2025 · NWI2 DE1 · new words: until, relative
  - changed in: 2026-10-25 63aa0e2 Show packet links in solo and multiplayer; drop the BUMS Special joke round; formatting sweep
  - bank: You are in a spaceship and you throw a tennis ball. It takes 2.4 seconds from the instant you throw the ball until it hits a tennis racket. Another spaceship is traveling at a speed ⅘ of the speed of light relative to you. From the frame of reference of the other ship, to the nearest tenth of a second, how long does it take for the ball to hit the racket?
  - packet: You are in a spaceship and you throw a tennis ball. It takes 2.4 seconds for the ball to hit a tennis racket from the instant you throw the ball and when it hits the tennis racket is 2.4 seconds. Another spaceship traveling at a speed ⅘ of the speed of light from your frame of reference. From the frame of reference of the other ship, to the nearest tenth of a second, how long does it take for the ball to hit the racket?

### nwi_2024 (3)

- **22821** nwi_2024 · Round 2 · new words: newtons
  - changed in: 2026-12-01 8d4e481 Full review wave 6 (chunks 71-80): 82 keys corrected, 34 removed to the set lists, 11 text repairs, 819 accepts
  - bank: A spring is connected to a wall and experiences an 80 N force. It stretches 0.25 meters. Determine the spring constant in newtons per meter
  - packet: A spring is connected to a wall and experiences an 80 N force. It stretches 0.25 meters. Determine the spring constant in newton-meters
- **22951** nwi_2024 · Round 6 · new words: until, relative
  - changed in: 2026-10-25 63aa0e2 Show packet links in solo and multiplayer; drop the BUMS Special joke round; formatting sweep
  - bank: You are in a spaceship and you throw a tennis ball. It takes 2.4 seconds from the instant you throw the ball until it hits a tennis racket. Another spaceship is traveling at a speed 4/5 of the speed of light relative to you. From the frame of reference of the other ship, to the nearest tenth of a second, how long does it take for the ball to hit the racket?
  - packet: You are in a spaceship and you throw a tennis ball. It takes 2.4 seconds for the ball to hit a tennis racket from the instant you throw the ball and when it hits the tennis racket is 2.4 seconds. Another spaceship traveling at a speed ⅘ of the speed of light from your frame of reference. From the frame of reference of the other ship, to the nearest tenth of a second, how long does it take for the ball to hit the racket?
- **71028** nwi_2024 · Round 4 · new words: log, find
  - changed in: 2026-09-27 fd9958f Normalize formatting across every question; 2026-10-25 4625501 Audit rounds 3-5: key corrections, last repairs, exponent rendering
  - bank: If log_5(2) = 0.43 and log_5(3) = 0.68, find log_12(25), as a fraction in simplest form?
  - packet: If, as a fraction in simplest form?

### olympus-2022 (3)

- **23875** olympus-2022 · Olympus_DE1 · new words: prothrombin
  - changed in: 2026-10-20 0c33ed8 Formatting screen, chunks 30-64: repair extraction damage; 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: Because of the presence of gamma carboxyglutamate residues on prothrombin, blood clotting cannot occur without the presence of which ion?
  - packet: Because of the presence of gamma carboxygluta- mate residues on fibrin, blood clotting cannot occur without the presence of which ion?
- **24012** olympus-2022 · Olympus_DE4 · new words: three
  - changed in: 2026-11-30 f9e0bdd Full review wave 3 (chunks 41-50): 41 keys corrected, 14 removed to the set lists, 30 text repairs, 261 accepts
  - bank: How many three-digit positive numbers with each digit greater than 3 are divisible by 8?
  - packet: How many positive numbers with each digit greater than 3 are divisible by 8?
- **24143** olympus-2022 · Olympus_DE7 · new words: incorrect
  - changed in: 2026-11-30 f9e0bdd Full review wave 3 (chunks 41-50): 41 keys corrected, 14 removed to the set lists, 30 text repairs, 261 accepts
  - bank: Which of the following relations between hyperbolic trig functions and regular trig functions is incorrect?
  - packet: Which of the following relations between hyperbolic trig functions and regular trig functions is correct?

### prometheus-2021 (2)

- **23223** prometheus-2021 · Prometheus_DE5 · new words: volume
  - changed in: 2026-11-30 f9e0bdd Full review wave 3 (chunks 41-50): 41 keys corrected, 14 removed to the set lists, 30 text repairs, 261 accepts
  - bank: Peter nearly drops his 6 inch by 3 inch phone, causing it to spin wildly in his hands. If the phone’s center never moves, what is the maximum possible volume his phone could have swept out while it spun?
  - packet: Peter nearly drops his 6 inch by 3 inch phone, causing it to spin wildly in his hands. If the phone’s center never moves, what is the maximum possible area his phone could have swept out while it spun?
- **23646** prometheus-2021 · Prometheus_RR3 · new words: approximately, expected
  - changed in: 2026-11-25 f8f1e92 Bank: science questions with dated background kept; two restored
  - bank: A solar activity peak occurred in early 2014, with a maximum of 146 sunspots observed in a month. In approximately what year would the next solar activity maximum be expected to occur?
  - packet: The most recent peak in solar activity oc- curred in early 2014, with a maximum of 146 sunspots observed in a month. In what year would the next solar activity maximum be most likely to occur?

### question-exchange-2016 (3)

- **95378** question-exchange-2016 · Jun 30 · WWP South · new words: atmospheric
  - changed in: 2026-11-02 8a53b96 Spaced-hyphen pass over the whole bank
  - bank: Name all of the following that are atmospheric circulation cells: 1 – Hadley cell, 2 – Ferrel cell, 3 – Daniell cell, 4 – Polar cell
  - packet: Name all of the following that cells for wind circulation: 1 - Hadley Cell, 2 - Ferrell Cell, 3 - Daniell Cell, Polar - Cell
- **95495** question-exchange-2016 · Sep 22 · Princeton · new words: fully, submerged
  - changed in: 2026-10-27 7ae32d8 Apply earlier passes' text conventions to every packet; list them in the README
  - bank: A ball of volume 1 cm^3 is fully submerged in a tub of water. Taking the density of water to be 1,000 kg/m^3 and g to be 9.8 m/s^2, what is the buoyant force in Newtons?
  - packet: A ball of volume 1 cm3 sits in a tub of water. Taking the density of water to be 1,000 kg/m³ and g to be 9.8 m/s2, what is the buoyant force in Newtons?
- **95679** question-exchange-2016 · Stuy Chemistry · new words: hpo
  - changed in: 2026-10-20 64ee51d Formatting screen, first half: repair extraction damage; 2026-10-25 389337d Add LOST 3, keep in-event repeats, drop pronunciation notes
  - bank: What is the conjugate base of HPO4^(2-)?
  - packet: What is the conjugate base of HP04(2-)?

### random (3)

- **34273** random · DVHS Set 2 Round 2 (9_6_2019) · new words: anterior
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: The scolex is the anterior tip of the animals classified in the subphylum Cestoda. Which phylum does this fall under?
  - packet: The scolex is the posterior tip of the animals classified in the subphylum Cestoda. Which phylum does this fall under?
- **34555** random · NHS_2019-2020_Round_7 · new words: hydrophilic, heads
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: When soap is used to clean grease, the hydrophobic tails of soap molecules enter blobs of grease while their hydrophilic heads remain facing outward. What is the name for the structure formed by this process?
  - packet: When soap is used to clean grease, the hydrophobic tails of soap molecules enter blobs of grease while their hydrophobic tails remain facing outward. What is the name for the structure formed by this process?
- **34755** random · seta · new words: democratic
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: What hemorrhagic fever named after a river in the Democratic Republic of the Congo, is known for its high mortality rate and widespread symptoms?
  - packet: What hemorrhagic fever named after a river in the Republic of Congo, is known for its high mortality rate and widespread symptoms?

### random-stuff (1)

- **24578** random-stuff · LACES_Venice Science Bowl Scrimmage Round 1 · new words: definite, integral
  - changed in: 2026-10-07 3740bdb Apply the duplicate check across every source (181 records merged)
  - bank: Find the definite integral from 0 to π/10 of cos^5(10x) sin(10x) dx.
  - packet: Find ∫ π/10 0 cos5(10x)sin(10x) dx.

### sbl (2)

- **25133** sbl · Finals 2 (Standard) · new words: largest, possible
  - changed in: 2026-11-30 f9e0bdd Full review wave 3 (chunks 41-50): 41 keys corrected, 14 removed to the set lists, 30 text repairs, 261 accepts
  - bank: Right triangle ABC is inscribed in a circle centered at point O. The largest possible circle is drawn internally tangent to the previous circle such that it is tangent to the hypotenuse of ABC. Given that the legs of triangle ABC have length 5 and 12, what is the radius of the smaller circle?
  - packet: [6] Right triangle ABC is inscribed in a circle centered at point O. Another circle is drawn internally tangent to the previous circle such that it is tangent to the hypotenuse of ABC. Given that the legs of triangle ABC have length 5 and 12, what is the radius of the smaller circle?
- **26301** sbl · SBL Fall Round 14 · new words: adenylyl, cyclase
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: Adenylyl cyclase is a signaling enzyme that converts what molecule into c ycl ic AMP?
  - packet: Phosphodiesterase is a signaling enzyme that converts what molecule into cyclic AMP?

### sbst (6)

- **26750** sbst · Round 13 · new words: magnetic
  - changed in: 2026-12-01 8d4e481 Full review wave 6 (chunks 71-80): 82 keys corrected, 34 removed to the set lists, 11 text repairs, 819 accepts
  - bank: According to Ampere’s law, the curl of the magnetic field is equal to the permeability of free space times what quantity?
  - packet: According to Ampere’s law, the curl of the electric field is equal to the permeability of free space times what quantity?
- **26812** sbst · Round 14 · new words: enzyme
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: Parathyroid hormone increases the production of activated vitamin D through the activation of which enzyme in the kidney?
  - packet: Parathyroid hormone increases the production of activated vitamin D through the activation of which hormone in the kidney?
- **26973** sbst · SBST Round 3 · new words: three
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: Rank the following three molecules in terms of increasing dipole moment: 1) Ammonia; 2) Water; 3) Hydrofluoric acid.
  - packet: Rank the following four molecules in terms of increasing dipole moment: 1) Ammonia; 2) Water; 3) Hydrofluoric acid.
- **27132** sbst · SBST Round 7 · new words: superconductors
  - changed in: 2026-12-01 8d4e481 Full review wave 6 (chunks 71-80): 82 keys corrected, 34 removed to the set lists, 11 text repairs, 819 accepts
  - bank: Scientists at SLAC National Accelerator Lab probed the electron spin properties of nickel oxide ceramics to study their superconductivity. They found it exhibited a similar response to classic cuprate superconductors which possess electron spins aligned in opposite directions in a checkerboard like pattern. What form of magnetism does this pattern produce?
  - packet: Scientists at SLAC National Accelerator Lab probed the electron spin properties of nickel oxide ceramics to study their superconductivity. They found it exhibited a similar response to classic cuprate superdoncutorors which possess electron spins aligned in opposite directions in a checkerboard like pattern. What form of magnetism does this pattern produce?
- **69584** sbst · SBST Round 2 · new words: protons
  - changed in: 2026-11-29 b96a567 Full review, wave 2 (chunks 31-38, 40): agreed fixes; removals kept in the set lists
  - bank: In one step of the proton-proton chain, two protons combine to form deuterium and what two leptons?
  - packet: In one step of the proton-proton chain, a proton and a deuterium nucleus combine to form helium-3 and what two leptons?
- **69600** sbst · SBST Round 6 · new words: allotrope
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: Researchers at Argonne national lab are looking into methods of making sodium-ion batteries more cost-efficient by finding low-cost anode materials. One such anode they are looking at is one made of what kinetically favored allotrope of phosphorus?
  - packet: Researchers at Argonne national lab are looking into methods of making sodium-ion batteries more cost-efficient by finding low-cost anode materials. One such anode they are looking at is one made of what kinetically favored isotope of phosphorus?

### scb-2025 (3)

- **28017** scb-2025 · SCB DE4 · new words: elastically
  - changed in: 2026-12-01 8d4e481 Full review wave 6 (chunks 71-80): 82 keys corrected, 34 removed to the set lists, 11 text repairs, 819 accepts
  - bank: A mass m is moving to the right at velocity v. Another mass of 4m is moving to the left at velocity 2v. If the 2 masses collide elastically, what will be the final speed and direction of the lighter mass?
  - packet: A mass m is moving to the right at velocity v. Another mass of 4m is moving to the left at velocity 2v. If the 2 masses collide, what will be the final speed and direction of the lighter mass?
- **28274** scb-2025 · SCB RR4 · new words: interatrial
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: The PQ interval on an ECG is caused by a delay between the depolarization of the atria, and that of the ventricles. What structure within the interatrial septum is responsible for this delay of about 0.1 seconds in humans?
  - packet: The PQ interval on an ECG is caused by a delay between the depolarization of the atria, and that of the ventricles. What structure within the intraventricular septum is responsible for this delay of about 0.1 seconds in humans?
- **70813** scb-2025 · SCB RR3 · new words: equilibrium
  - changed in: 2026-10-20 0c33ed8 Formatting screen, chunks 30-64: repair extraction damage; 2026-10-27 7ae32d8 Apply earlier passes' text conventions to every packet; list them in the README
  - bank: Identify all of the following quantities that are conserved in equilibrium: 1) Integral of torque with respect to time 2) Derivative of force with respect to time 3) Integral of force with respect to time
  - packet: Identify all of the following quantities that are conserved: 1) Integral of torque with respect to time 2) Derivative of force with respect to time 3) Integral of force with respect to time

### scibowl-com-submissions (38)

- **118138** scibowl-com-submissions · Biology · new words: glands
  - changed in: 2026-11-26 9dc398b Full review, wave 1 (practice, other bowls, first team chunks): agreed fixes
  - bank: In the peripheral nervous system, ________ pathways provide input from the body to the central nervous system while ________ pathways carry signals from the central nervous system to the muscles and glands
  - packet: In the peripheral nervous system, ________ pathways provide input from the body to the central nervous system while ________ pathways carry signals from the central nervous system to the muscles and gland
- **118254** scibowl-com-submissions · Biology · new words: division
  - changed in: 2026-11-24 c4c097f Read the scibowl.com Submissions set in full
  - bank: Bob reflexively slaps Simon in the face. Which part of the motor division of the peripheral nervous system controls this response?
  - packet: Bob reflexively slaps Simon in the face. Which part of the motor vision of the peripheral nervous system controls this response?
- **118636** scibowl-com-submissions · Biology · new words: upper
  - changed in: 2026-11-24 c4c097f Read the scibowl.com Submissions set in full
  - bank: In humans, the bottom row of teeth is attached to the mandible, while the upper row of teeth is attached to what bone?
  - packet: In humans, the bottom row of teeth is attached to the mandible, while the lower row of teeth is attached to what bone?
- **118867** scibowl-com-submissions · Biology · new words: common
  - changed in: 2026-11-24 c4c097f Read the scibowl.com Submissions set in full
  - bank: Which of the following is common to both meiosis and mitosis?
  - packet: Which of the following is exclusive to both meiosis and mitosis?
- **119043** scibowl-com-submissions · Chemistry · new words: other, than
  - changed in: 2026-11-24 c4c097f Read the scibowl.com Submissions set in full
  - bank: In which of the following does oxygen have an oxidation state other than −2?
  - packet: In which of the following does oxygen have an oxidation state unequal to one?
- **119180** scibowl-com-submissions · Chemistry · new words: joules
  - changed in: 2026-11-24 c4c097f Read the scibowl.com Submissions set in full
  - bank: What is the wavelength of a wave-particle, in terms of Planck’s constant, h, if its mass is 4 kg and its kinetic energy is 72 joules?
  - packet: What is the wavelength of a wave-particle, in terms of Plancks constant, h, if its mass is 4 kg and its kinetic energy is 72 kg m/s^2?
- **119221** scibowl-com-submissions · Chemistry · new words: give, name
  - changed in: 2026-11-24 c4c097f Read the scibowl.com Submissions set in full
  - bank: “Alnico” is an alloy that is strongly magnetic. What three elements give it its name?
  - packet: ¡°Alnico¡± is an alloy that is strongly magnetic. What three elements compose ¡°Alnico¡±?
- **119237** scibowl-com-submissions · Chemistry · new words: attraction, atom, another
  - changed in: 2026-11-24 571d9b4 Bank: restored questions re-read; 14 removed, 31 fixed
  - bank: What is the name of the intermolecular attraction between a hydrogen atom of one water molecule and the oxygen atom of another?
  - packet: What is the name of the intermolecular bond between the hydrogen and oxygen molecules of water?
- **119352** scibowl-com-submissions · Chemistry · new words: lone, geometry
  - changed in: 2026-11-24 c4c097f Read the scibowl.com Submissions set in full
  - bank: If a molecule has a steric number of 5, with 3 lone pairs, what is its molecular geometry?
  - packet: If A molecule has a steric number of 5, with 3 electron pairs, what is its molecular configuration?
- **119361** scibowl-com-submissions · Chemistry · new words: manganese
  - changed in: 2026-11-24 c4c097f Read the scibowl.com Submissions set in full
  - bank: What is the oxidation number of manganese in potassium manganate?
  - packet: What is the oxidation number of magnesium in potassium manganate?
- **119496** scibowl-com-submissions · Chemistry · new words: marie, pierre, curie
  - changed in: 2026-11-24 571d9b4 Bank: restored questions re-read; 14 removed, 31 fixed
  - bank: Radon was discovered in 1900 by Friedrich Dorn. Name the two radioactive elements that Marie and Pierre Curie discovered in 1898.
  - packet: Radon was discovered in 1900 by Friedrich Dorn, and was the third radioactive element to be discovered. Name the two radioactive elements that were discovered before it:
- **119616** scibowl-com-submissions · Physics · new words: instrument
  - changed in: 2026-11-24 c4c097f Read the scibowl.com Submissions set in full
  - bank: What instrument measures contact angle?
  - packet: What interment measures contact angle?
- **119686** scibowl-com-submissions · Physics · new words: read, nought
  - changed in: 2026-11-24 c4c097f Read the scibowl.com Submissions set in full
  - bank: The net electric flux through any closed surface is Q/ε_0 (read: epsilon nought), where Q is the net charge contained in the surface and ε_0 is the _____.
  - packet: The net electric flux through any closed surface is Q/¥å_0, where Q is the net charge contained in the surface and ¥å_0 is the.
- **119810** scibowl-com-submissions · Physics · new words: special, measured, stationary, observer
  - changed in: 2026-11-24 c4c097f Read the scibowl.com Submissions set in full
  - bank: According to special relativity, as your speed approaches the speed of light, your length as measured by a stationary observer
  - packet: According to General Relativity, as your speed approaches the speed of light, your length
- **119820** scibowl-com-submissions · Physics · new words: around, earth
  - changed in: 2026-11-24 c4c097f Read the scibowl.com Submissions set in full
  - bank: What force keeps the Moon in orbit around Earth?
  - packet: What is the force that keeps the moon in orbit of the sun?
- **119886** scibowl-com-submissions · Physics · new words: mass
  - changed in: 2026-11-24 c4c097f Read the scibowl.com Submissions set in full
  - bank: Cow 1 is moving at 4 m/s while Cow 2, of equal mass, is at rest. If Cow 1 collides elastically with Cow 2, what will be the velocity of Cow 1 and Cow 2, assuming cows are particles?
  - packet: Cow 1 is moving at 4 m/s while Cow 2 is at rest. If Cow 1 collides elastically with Cow 2, what will be the velocity of Cow 1 and Cow 2, assuming cows are particles?
- **120182** scibowl-com-submissions · Math · new words: two
  - changed in: 2026-11-24 c4c097f Read the scibowl.com Submissions set in full
  - bank: Which of these numbers can be expressed as a sum of two integer squares: 11, 13, 17, 19.
  - packet: Which of these numbers can be expressed as a sum of integer squares: 11, 13, 17, 19.
- **120258** scibowl-com-submissions · Math · new words: two
  - changed in: 2026-11-24 c4c097f Read the scibowl.com Submissions set in full; 2026-11-24 b032a59 Keep scibowl.com questions that name classmates or teachers
  - bank: Josh is trying to organize frisbee teams of two. If there are four people, what is the probability that Eric Tai and Eric Kao are on the same team?
  - packet: Josh is trying to organize frisbee teams. If there are four people, what is the probability that Eric Tai and Eric Kao are on the same team?
- **120330** scibowl-com-submissions · Math · new words: layered
  - changed in: 2026-11-24 c4c097f Read the scibowl.com Submissions set in full; 2026-11-24 b032a59 Keep scibowl.com questions that name classmates or teachers
  - bank: Due to the insanely low thermostat setting Andy Fox keeps, Paige Fox wears multiple layered sweaters every day. One day, she decides to wear 3 sweaters. If there are 60 ways to do this, how many sweaters does Paige own?
  - packet: Due to the insanely low thermostat setting Andy Fox keeps, Paige Fox wears multiple sweaters every day. One day, she decides to wear 3 sweaters. If there are 60 ways to do this, how many sweaters does Paige own?
- **120491** scibowl-com-submissions · Math · new words: squares
  - changed in: 2026-11-24 c4c097f Read the scibowl.com Submissions set in full
  - bank: What is the sum of the squares of the diagonals of a parallelogram which has sides of 2 and 4?
  - packet: What is the sum of the diagonals of a parallelogram which has sides of 2 and 4?
- **120667** scibowl-com-submissions · Astronomy · new words: mercury
  - changed in: 2026-11-24 c4c097f Read the scibowl.com Submissions set in full
  - bank: Mercury has a _______ to _______ spin-orbit coupling.
  - packet: Mars has a _______ to _______ spin-orbit coupling.
- **120670** scibowl-com-submissions · Astronomy · new words: mercury
  - changed in: 2026-11-24 c4c097f Read the scibowl.com Submissions set in full
  - bank: What percent of Mercury’s volume is its iron core?
  - packet: What percent of Marss volume is its iron core?
- **120671** scibowl-com-submissions · Astronomy · new words: mercury
  - changed in: 2026-11-24 c4c097f Read the scibowl.com Submissions set in full
  - bank: What aspect of Mercury indicates that part of its iron core is liquid?
  - packet: What aspect of Mars indicates that part of its iron core is liquid?
- **120672** scibowl-com-submissions · Astronomy · new words: appear, mercury, sky
  - changed in: 2026-11-24 c4c097f Read the scibowl.com Submissions set in full
  - bank: When does the Sun appear to move from west to east in Mercury's sky?
  - packet: During when does the Sun move from west to east on Mars?
- **120690** scibowl-com-submissions · Astronomy · new words: launched, contains
  - changed in: 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy
  - bank: The Mars Science Laboratory, launched in 2011, contains all but which of the following scientific instruments?
  - packet: The Mars Science Laboratory, scheduled to launch in 2011, is to contain all but which of the following scientific instruments?
- **120791** scibowl-com-submissions · Astronomy · new words: orbits, semi, major, axis
  - changed in: 2026-11-24 c4c097f Read the scibowl.com Submissions set in full
  - bank: If a planet orbits the Sun with a semi-major axis of 9 AU, how many Earth years does it take to orbit the Sun?
  - packet: If a planet is 9 AU from the sun at aphelion, how many earth years does it take for it to orbit around the sun?
- **120943** scibowl-com-submissions · Astronomy · new words: johnson, weightlessness
  - changed in: 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy
  - bank: What do astronauts use at the Johnson Space Center in Houston to simulate the weightlessness of space?
  - packet: What do astronauts use at the Houston Space Center to stimulate conditions of zero gravity?
- **121424** scibowl-com-submissions · Earth Science · new words: inner
  - changed in: 2026-11-24 c4c097f Read the scibowl.com Submissions set in full
  - bank: Approximately, how big is the radius of the earth's inner core?
  - packet: Approximately, how big is the radius of the earth's core?
- **121518** scibowl-com-submissions · Earth Science · new words: division
  - changed in: 2026-11-24 c4c097f Read the scibowl.com Submissions set in full
  - bank: What is the longest division of the geologic time scale?
  - packet: What is the longest period on the geologic time scale?
- **121532** scibowl-com-submissions · Earth Science · new words: december
  - changed in: 2026-11-24 c4c097f Read the scibowl.com Submissions set in full
  - bank: How many hours of daylight are there at 40 degrees south latitude during the December solstice?
  - packet: How many hours of daylight are there at 40 degrees south latitude during the winter solstice?
- **121563** scibowl-com-submissions · Earth Science · new words: glacier
  - changed in: 2026-11-24 c4c097f Read the scibowl.com Submissions set in full
  - bank: Where do crevasses occur on a glacier?
  - packet: Where do crevasses occur on an iceberg?
- **121621** scibowl-com-submissions · Earth Science · new words: false
  - changed in: 2026-11-24 c4c097f Read the scibowl.com Submissions set in full
  - bank: Which of the following statements is false about radiation?
  - packet: Which of the following statements is true about radiation?
- **121652** scibowl-com-submissions · Earth Science · new words: mantle
  - changed in: 2026-11-24 c4c097f Read the scibowl.com Submissions set in full
  - bank: The concept of less dense crust floating on the denser mantle in gravitational balance is known as what?
  - packet: The concept of less dense crust floating on denser crust in gravitational balance is known as what?
- **121749** scibowl-com-submissions · Earth Science · new words: subperiods
  - changed in: 2026-11-24 c4c097f Read the scibowl.com Submissions set in full
  - bank: What subperiods was the Carboniferous period divided into?
  - packet: What epochs was the Carboniferous period divided into?
- **121787** scibowl-com-submissions · Earth Science · new words: period
  - changed in: 2026-11-24 c4c097f Read the scibowl.com Submissions set in full
  - bank: If an ocean wave has a wavelength of 45 meters and it is traveling at 5 meters per second, what is its period?
  - packet: If an ocean wave has a wavelength of 45 meters and it is traveling at 5 meters per second, what is its frequency?
- **121828** scibowl-com-submissions · Geology · new words: plastic, rock, within, referred
  - changed in: 2026-11-24 c4c097f Read the scibowl.com Submissions set in full
  - bank: The flow of heat through the mantle that causes significant motion of plastic rock within the mantle is referred to as what?
  - packet: The flow of heat through the mantle that causes significant motion of
- **121951** scibowl-com-submissions · Physical Oceanography · new words: called
  - changed in: 2026-11-24 c4c097f Read the scibowl.com Submissions set in full
  - bank: Between El Niño events, surface temperatures off Peru may drop below normal, and the trade winds strengthen. What are these colder-than-normal years called?
  - packet: Between El Niño events, surface temperatures off Peru may drop below normal these colder-than-normal years also produce wide-scale meteorological effects such as strengthening of the trade winds.
- **122273** scibowl-com-submissions · General Science · new words: produce, metal
  - changed in: 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy
  - bank: Just as cuprite can be smelted to produce copper, hematite can be smelted to produce what metal?
  - packet: Just as cuprite can be smelted into copper, what mineral is smelted through hematite?

### scibowldb-hw (2)

- **93259** scibowldb-hw · Math · new words: nearest, integer
  - changed in: 2026-10-20 b12eeda Formatting audit: fix how questions read on the site
  - bank: To the nearest integer, approximate the following radical expression: 5√3 - 7√5
  - packet: Approximate the following radical expression: `5sqrt(3) - 7sqrt(5)`
- **94727** scibowldb-hw · Physics · new words: fourth
  - changed in: 2026-10-25 63aa0e2 Show packet links in solo and multiplayer; drop the BUMS Special joke round; formatting sweep
  - bank: Which of the following is not a term for the fourth derivative of position?
  - packet: Which of the following is not a term for the forth derivative of position

### science-bowl-subject-sets-1991-93 (30)

- **89886** science-bowl-subject-sets-1991-93 · Astronomy · 1991 · new words: shuttle, atlantis
  - changed in: 2026-11-24 571d9b4 Bank: restored questions re-read; 14 removed, 31 fixed
  - bank: What U.S. planetary probe was launched from the space shuttle Atlantis in October 1989, and which planet was its primary and final destination?
  - packet: The first U.S. planetary probe released since the Challenger accident was launched in October, 1989. What is its name and which planet is its primary and final destination?
- **90105** science-bowl-subject-sets-1991-93 · Biology · 1991 · new words: many
  - changed in: 2026-10-26 b93c1dc Render audit round 7: spaced negatives, compound-name dashes, read-aloud prompts
  - bank: What Roman physician's studies of human anatomy based on lower animals served as the only text on the subject for many centuries?
  - packet: What Roman physician's studies of human anatomy based on lower animals served as the only text on the subject for nearly 1 centuries? Was it: a) Cartrum b) Polonius c) Galen d) Monterius
- **90413** science-bowl-subject-sets-1991-93 · Biology · 1992 · new words: pyrimidine
  - changed in: 2026-10-25 389337d Add LOST 3, keep in-event repeats, drop pronunciation notes
  - bank: Which two of the following four bases in DNA are pyrimidine bases: cytosine, thymine, adenine, guanine?
  - packet: Which two of the following four bases in DNA are purine bases? a) adenine b) thymine c) cytosine d) guanine
- **90438** science-bowl-subject-sets-1991-93 · Biology · 1992 · new words: deficiency
  - changed in: 2026-10-26 b93c1dc Render audit round 7: spaced negatives, compound-name dashes, read-aloud prompts
  - bank: Which of the following terms refers to a deficiency of blood flow into a part of the body?
  - packet: Which of the following terms refers to a deficienc of blood flow into a part of the body? Is it: a) intrafusal b) ischemia c) infarct d) none of these
- **90604** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: hydrogen, chloride
  - changed in: 2026-10-26 b93c1dc Render audit round 7: spaced negatives, compound-name dashes, read-aloud prompts
  - bank: The bond in hydrogen chloride is which of the following types?
  - packet: The bond in Fluorine is which of the following types? Is it
- **90605** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: fluorine
  - changed in: 2026-10-26 b93c1dc Render audit round 7: spaced negatives, compound-name dashes, read-aloud prompts
  - bank: The bond in Fluorine is which of the following types?
  - packet: The bond in hydrogen chloride is which of the following types? Is it
- **90661** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: third
  - changed in: 2026-10-26 b93c1dc Render audit round 7: spaced negatives, compound-name dashes, read-aloud prompts
  - bank: Which of the following would have the largest THIRD ionization energy?
  - packet: Which of the following would have the largest THIR ionization energy? Is it:
- **90883** science-bowl-subject-sets-1991-93 · Chemistry · 1992 · new words: hclo
  - changed in: 2026-10-25 389337d Add LOST 3, keep in-event repeats, drop pronunciation notes
  - bank: What is the oxidation number of Cl in HClO?
  - packet: What is the oxidation number of nitrogen in NaNO2:
- **90997** science-bowl-subject-sets-1991-93 · Chemistry · 1992 · new words: thiocyanate, scn
  - changed in: 2026-10-25 389337d Add LOST 3, keep in-event repeats, drop pronunciation notes
  - bank: What is the molecular geometry of thiocyanate ion (SCN minus 1)?
  - packet: What is the molecular geometry of the Bromine Tetraflouride ion (B-F-4-minus 1)
- **91315** science-bowl-subject-sets-1991-93 · Computer Science · 1991 · new words: basic, order
  - changed in: 2026-10-25 389337d Add LOST 3, keep in-event repeats, drop pronunciation notes; 2026-10-25 63aa0e2 Show packet links in solo and multiplayer; drop the BUMS Special joke round; formatting sweep
  - bank: A BASIC program executes the following statements in order: A = 1; B = 2; IF A > 1 THEN A = 10; IF B > 1 THEN A = 100; A = A + 2*B. What is the final value of A?
  - packet: A Pascal program executes the following statements: A:= 1; B:= 2; If A > 1 then A:= 10; If B > 1 then A:= 100; A:= A + 2 * B What is the final value of A?
- **91316** science-bowl-subject-sets-1991-93 · Computer Science · 1991 · new words: five, next
  - changed in: 2026-10-25 389337d Add LOST 3, keep in-event repeats, drop pronunciation notes
  - bank: A BASIC program executes the following five statements: J=2 K=5 For I = 1 to 4 J=J+I Next I What is the final value of J?
  - packet: A BASIC program executes the following statements: A = 1 B = 2 If A > 1 then A = 10 If B > 1 then A = 100 A = A + 2 * B What is the final value of A?
- **91317** science-bowl-subject-sets-1991-93 · Computer Science · 1991 · new words: step, print, numbers, appear, screen
  - changed in: 2026-10-25 389337d Add LOST 3, keep in-event repeats, drop pronunciation notes
  - bank: A BASIC program executes the following statements: S=5 E = 10 SP = 2 For C = S to E step SP Print C Next C What numbers appear on the screen?
  - packet: A BASIC program executes the following five statements: J = 2 K = 5 For I = 1 to 4 J = J + I Next I What is the final value of J?
- **91334** science-bowl-subject-sets-1991-93 · Computer Science · 1991 · new words: smallest, floating, point, used
  - changed in: 2026-10-25 389337d Add LOST 3, keep in-event repeats, drop pronunciation notes; 2026-10-26 b93c1dc Render audit round 7: spaced negatives, compound-name dashes, read-aloud prompts
  - bank: In a FORTRAN program Y is set equal to -.127. What is the SMALLEST floating-point field specification that could be used to print the value of Y?
  - packet: In a FORTRAN program X is set equal to the number 21.6. If the value of X is printed with an F6.3 field specification, the printed output is: w) 21.6 x) 21.60 y) 21.600 z) 21.6000
- **91336** science-bowl-subject-sets-1991-93 · Computer Science · 1991 · new words: associated, read, slash
  - changed in: 2026-10-25 389337d Add LOST 3, keep in-event repeats, drop pronunciation notes
  - bank: In a FORTRAN program the following FORMAT statement is associated with a READ statement: FORMAT(I2/F4.3) The SLASH indicates that:
  - packet: In a FORTRAN program the following line of code is found: 15 FORMAT(3I2) The 3 in this statement indicates the:
- **91342** science-bowl-subject-sets-1991-93 · Computer Science · 1991 · new words: computer, units, must, expressed
  - changed in: 2026-10-25 389337d Add LOST 3, keep in-event repeats, drop pronunciation notes
  - bank: The following line is found in a BASIC computer program: s = TAN(X) In what units must X be expressed?
  - packet: The following two lines of code are found in a BASIC program: X = INT(-2.4) Print X When the program is executed, what value will be printed for X?
- **91346** science-bowl-subject-sets-1991-93 · Computer Science · 1991 · new words: lowercase
  - changed in: 2026-10-25 389337d Add LOST 3, keep in-event repeats, drop pronunciation notes
  - bank: When programming in BASIC, ASCII code can be used to represent characters numerically. In ASCII the LOWERCASE letter A represents what number?
  - packet: When programming in BASIC, ASCII (pron: AS - KEY) code can be used to represent characters numerically. In ASCII the UPPERCASE letter Z represents what number?
- **91415** science-bowl-subject-sets-1991-93 · Computer Science · 1992 · new words: pascal, write, writeln
  - changed in: 2026-10-25 389337d Add LOST 3, keep in-event repeats, drop pronunciation notes
  - bank: Suppose you encounter the following lines in a Pascal computer program: WRITE('AB'); WRITELN('CD'); Will the output be printed on:
  - packet: Suppose you encounter the following lines in a BASIC computer program: Print "AB"; Print "CD" Will the output be printed on:
- **91636** science-bowl-subject-sets-1991-93 · Earth Science · 1991 · new words: apatite
  - changed in: 2026-10-25 389337d Add LOST 3, keep in-event repeats, drop pronunciation notes
  - bank: Apatite is what number on Moh's hardness scale?
  - packet: Orthoclase is what number on Moh's hardness scale?
- **91645** science-bowl-subject-sets-1991-93 · Earth Science · 1991 · new words: phanerozoic, time, scale, occurred, approximately, million, years, ago
  - changed in: 2026-10-25 389337d Add LOST 3, keep in-event repeats, drop pronunciation notes; 2026-10-26 b93c1dc Render audit round 7: spaced negatives, compound-name dashes, read-aloud prompts
  - bank: On the Phanerozoic Time Scale, which of the following geologic periods occurred approximately 225 to 280 million years ago?
  - packet: Of the following four geologic periods, which is the oldest?
- **91646** science-bowl-subject-sets-1991-93 · Earth Science · 1991 · new words: phanerozoic, time, scale, occurred, approximately, million, years, ago
  - changed in: 2026-10-25 389337d Add LOST 3, keep in-event repeats, drop pronunciation notes; 2026-10-26 b93c1dc Render audit round 7: spaced negatives, compound-name dashes, read-aloud prompts
  - bank: On the Phanerozoic Time Scale, which of the following geologic periods occurred approximately 395 to 430 million years ago?
  - packet: Of the following four geologic periods, which is the most recent?
- **91851** science-bowl-subject-sets-1991-93 · Earth Science · 1993 · new words: temporarily, slowed
  - changed in: 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy
  - bank: Sulfuric acid aerosols from the 1991 eruption of Mt. Pinatubo temporarily slowed global warming. They also contributed to the record size in 1992 of:
  - packet: Sulfuric acid aerosols from the eruption of Mt. Pinatubo reduced the rate of global warming last year. They also contributed to the record size of:
- **92242** science-bowl-subject-sets-1991-93 · Mathematics · 1992 · new words: orthogonal, coordinate, system, parabola, focus
  - changed in: 2026-10-25 389337d Add LOST 3, keep in-event repeats, drop pronunciation notes
  - bank: In an orthogonal x-y coordinate system, a parabola is represented by the equation x^2 = 6y. What is the X coordinate of the focus of this parabola?
  - packet: An ellipse is represented by the equation [x2/36] + [y2/16] = 1. What is the length of the major axis of this ellipse?
- **92244** science-bowl-subject-sets-1991-93 · Mathematics · 1992 · new words: curve, given
  - changed in: 2026-10-25 389337d Add LOST 3, keep in-event repeats, drop pronunciation notes
  - bank: A curve is given by the equation: (y - 5)^2 = (x + 4) What is the vertex of this curve?
  - packet: Using an x-y coordinate axis, a parabola is represented by the equation x2 = 6y. The vertex of this parabola is at what coordinate point?
- **92247** science-bowl-subject-sets-1991-93 · Mathematics · 1992 · new words: cos
  - changed in: 2026-10-25 389337d Add LOST 3, keep in-event repeats, drop pronunciation notes
  - bank: The cos(-A) is equal to which of the following?
  - packet: The cotangent of the angle A is equal to which of the following?
- **92248** science-bowl-subject-sets-1991-93 · Mathematics · 1992 · new words: csc
  - changed in: 2026-10-25 389337d Add LOST 3, keep in-event repeats, drop pronunciation notes
  - bank: The csc(-A) is equal to which of the following?
  - packet: The tan(180o + A) is equal to which of the following?
- **92249** science-bowl-subject-sets-1991-93 · Mathematics · 1992 · new words: cos, deg
  - changed in: 2026-10-25 389337d Add LOST 3, keep in-event repeats, drop pronunciation notes
  - bank: The cos(180 deg + A) is equal to which of the following?
  - packet: The sin(2A) is equa to which of the following relationships?
- **92250** science-bowl-subject-sets-1991-93 · Mathematics · 1992 · new words: cos, expressions
  - changed in: 2026-10-25 389337d Add LOST 3, keep in-event repeats, drop pronunciation notes
  - bank: The cos^2(A/2) is equal to which of the following expressions?
  - packet: The sin2(A/2) is equal to which of the following relationships? Is it:
- **92273** science-bowl-subject-sets-1991-93 · Mathematics · 1992 · new words: faces, icosahedron
  - changed in: 2026-10-25 389337d Add LOST 3, keep in-event repeats, drop pronunciation notes
  - bank: How many faces does an icosahedron have?
  - packet: How many vertices does a tetrahedron have?
- **92442** science-bowl-subject-sets-1991-93 · Physics · 1991 · new words: electrons, quantum
  - changed in: 2026-10-26 b93c1dc Render audit round 7: spaced negatives, compound-name dashes, read-aloud prompts
  - bank: Which of the following scientists is responsible for the exclusion principle which states that two electrons may NOT occupy the same quantum state at the same time?
  - packet: Which of the following scientists is responsible for the exclusion principle which states that two objects may NOT occupy the same space at the same time? Was it:
- **92802** science-bowl-subject-sets-1991-93 · Physics · 1992 · new words: tangent
  - changed in: 2026-10-25 389337d Add LOST 3, keep in-event repeats, drop pronunciation notes
  - bank: A curve in the road has a radius of 500 meters, and is banked at an angle θ for a traffic speed of 90 kilometers per hour, or 25 meters per second. The tangent of 2° is 0.035, the tangent of 5° is 0.09, and the tangent of 10° is 0.18. Is θ:
  - packet: A curve in the road has a radius of 500 meters, and is banked at an angle of O for a traffic speed of 90 kilometers per hour, or 25 meters per second. Is O:

### smh-2025 (2)

- **28469** smh-2025 · 2024 SMH Invitational Cup - DE3 · new words: common, ratio
  - changed in: 2026-11-30 f9e0bdd Full review wave 3 (chunks 41-50): 41 keys corrected, 14 removed to the set lists, 30 text repairs, 261 accepts
  - bank: An infinite geometric series has first term 8, a positive common ratio, and third term 4. What is the sum of the elements in the series?
  - packet: An infinite geometric series has first term 8 and third term 4. What is the sum of the elements in the series?
- **28766** smh-2025 · 2024 SMH Invitational Cup - RR4 · new words: apparent, brightness, flux
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: The apparent brightness (flux) of a star is proportional to the distance from the star raised to what power?
  - packet: The luminosity of a star is proportional to the distance from the star raised to what power?

### smh-2026 (3)

- **86081** smh-2026 · Round Robin 1 · new words: posterior
  - changed in: 2026-10-05 9c495fc Correct wrong answer keys instead of dropping the questions
  - bank: The posterior pituitary’s release of ADH increases water reabsorption in the collecting duct by stimulating the insertion of what type of channels?
  - packet: The anterior pituitary’s release of ADH increases water reabsorption in the collecting duct by stimulating the insertion of what type of channels?
- **86146** smh-2026 · Round Robin 2 · new words: exoskeletons
  - changed in: 2026-10-05 9c495fc Correct wrong answer keys instead of dropping the questions
  - bank: Deciding to go for a walk after too many hours of math, Patrick hears a crunch after stepping on a beetle. Which nitrogen-containing polysaccharide, which forms arthropod exoskeletons, is responsible for this sound?
  - packet: Deciding to go for a walk after too many hours of math, Patrick hears a crunch after stepping on a beetle. Which nitrogen-containing polysaccharide, which forms arthropod cell walls, is responsible for this sound?
- **86645** smh-2026 · Double Elimination 9 · new words: schrodinger
  - changed in: 2026-11-11 d52edd6 Formatting audit of the bank; grader reads slash fractions, Greek names and x as times
  - bank: Ken is studying quantum states. He notices that one particular solution to the Schrödinger equation is a wavefunction with a time-independent component and a constant probability density. What term is given to this particular quantum state, in which the total energy is fixed?
  - packet: Ken is studying quantum states. He notices that one particular solution to the Schrӧdinger equation is a wavefunction with a time-independent component and a constant probability density. What term is given to this particular quantum state, in which the total energy is fixed?

### summer (2)

- **30099** summer · Dan's Packet · new words: log
  - changed in: 2026-10-27 7ae32d8 Apply earlier passes' text conventions to every packet; list them in the README
  - bank: Evaluate ∫_0^1 log x dx
  - packet: Evaluate. og x dx ∫ 1 0 l
- **30197** summer · Summer Round 2 · new words: energy
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: If the energy stored in a 10 farad capacitor is equal to 2000J then what will the electric potential across the capacitor be in Volts?
  - packet: If the charge stored in a 10 farad capacitor is equal to 2000J then what will the electric potential across the capacitor be in Volts?

### texas-sci-bowl-invitational-2026 (2)

- **68413** texas-sci-bowl-invitational-2026 · Double Elimination 7 · new words: hexacyanide
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: Nathan prepares a cobalt hexacyanide complex that is determined to be a tripotassium salt. Which of these descriptors apply?
  - packet: Nathan prepares a cobalt hexacarbonyl complex that is determined to be a tripotassium salt. Which of these descriptors apply?
- **96459** texas-sci-bowl-invitational-2026 · Double Elimination 4 · new words: value
  - changed in: 2026-10-25 389337d Add LOST 3, keep in-event repeats, drop pronunciation notes
  - bank: If 25!/(23! + x!) = 24, what is the value of x?
  - packet: What is cardinality of the set of positive factors of 36?

### texas_sci_bowl_2025 (3)

- **35421** texas_sci_bowl_2025 · Round 7 [DE2] · new words: difference
  - changed in: 2026-10-20 2dc9743 Formatting screen complete: remaining chunks and source checks
  - bank: The Manhattan distance between 2 points in 2D space is defined as the sum of the positive difference of the x values and the positive difference of the y values. If a random point is selected in 2D space, what is the expected value of the Manhattan distance to the closest lattice point?
  - packet: The Manhattan distance between 2 points in 2D space is defined as the sum of the positive di!erence of the x values and the positive di!erence of the y values. If a random point is selected in 2D space, what is the expected value of the Manhattan distance to the closest lattice point?
- **69918** texas_sci_bowl_2025 · Round 7 [DE2] · new words: difference
  - changed in: 2026-09-27 fd9958f Normalize formatting across every question; 2026-10-03 5571700 Restore lost superscripts, rejoin split words, and fix grading/UI items; 2026-10-20 2dc9743 Formatting screen complete: remaining chunks and source checks
  - bank: Let f(x) be a cubic polynomial. What is the positive difference between the degrees of f(f(f(x))) and (f(x))^3?
  - packet: Let f(x) be a cubic polynomial. What is the positive di!erence between the degrees of f(f(f(x))) and (f(x))3?
- **69919** texas_sci_bowl_2025 · Round 7 [DE2] · new words: coefficient, coefficients
  - changed in: 2026-09-28 1ecb02f Fix spacing-sensitive grading, hand-review Physical Science labels, dedupe the bank; 2026-10-20 2dc9743 Formatting screen complete: remaining chunks and source checks
  - bank: Given the unbalanced equation I^- + MnO4^- → IO^- + MnO2 under basic conditions, what is the coefficient of the iodide ion when balanced with the lowest whole number coefficients?
  - packet: Given the unbalanced equation I↑ + MnO4 ↑ → → ↑ IO↑ + MnO2 under basic conditions, what is the coe"cient of the iodide ion when balanced with the lowest whole number coe"cients?

### tjsbt-2025 (3)

- **45391** tjsbt-2025 · round robin 5 · new words: point
  - changed in: 2026-10-25 05079a4 Drop moderator grading notes from answers; fix sqrt keys, hybridization notation, writer notes
  - bank: Which of the following is the best reason for why dimethyl ether has a lower boiling point than ethanol?
  - packet: Which of the following is the best reason for why dimethyl ether has a lower boiling than ethanol?
- **45469** tjsbt-2025 · double elimination 2 · new words: full, sisters, workers
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: In a haplodiploid system, what is the coefficient of relatedness between two full sisters (workers) who have the same father?
  - packet: In a haplodiploid system, what is the coefficient of relatedness between two sister drones who have the same father?
- **45610** tjsbt-2025 · double elimination 5 · new words: recombination
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: What structure forms when DNA strands cross over during homologous recombination?
  - packet: What structure forms when DNA strands cross over during homologous end joining?

### trio-online-math-bowl-2026 (2)

- **71726** trio-online-math-bowl-2026 · DE 1 · new words: algorithmic, paradigm
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: In combinatorics, many problems can be viewed from either a local or global perspective: local reasoning focuses on individual parts or immediate choices, while global reasoning considers the entire structure. What algorithmic paradigm repeatedly makes the locally optimal choice without reconsidering previous choices, sometimes producing a globally optimal solution, as in Huffman coding, but sometimes failing to do so, as in certain coin-change systems?
  - packet: In combinatorics, many problems can be viewed from either a local or global perspective: local reasoning focuses on individual parts or immediate choices, while global reasoning considers the entire structure. repeatedly makes the locally optimal choice without reconsidering previous choices, sometimes producing a globally optimal solution, as in Huffman coding, but sometimes failing to do so, as in certain coin-change systems?
- **71826** trio-online-math-bowl-2026 · DE 4 · new words: given, ordering
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: The axiom of choice is equivalent to what principle, which states that every set can be given an ordering in which every non-empty subset contains a least element?
  - packet: The axiom of choice is equivalent to what principle, which states that every non-empty subset of the non-negative integers contains a least element?

### tycho-practice-rounds (3)

- **97687** tycho-practice-rounds · Assorted Questions RR-EarlyDE 2 · new words: whose, first, second
  - changed in: 2026-11-02 42d2cf9 Second read of the school-team question sets
  - bank: What is the determinant of the 2 by 2 matrix whose first row is 2 and -3 and whose second row is -8 and -4?
  - packet: What is the determinant of the 2 by 2 matrix *2-3-8-4* [row one includes 2 and negative 3, and row 2 includes negative 8 and negative 4]?
- **97952** tycho-practice-rounds · Hard Round 2017 · new words: halide
  - changed in: 2026-12-08 4f8fccb Full review wave 18: chunks 201-210 (school sets: Mira Loma, Evan Zhong study sets, Tycho chemistry, Stuyvesant chemistry)
  - bank: Indicate all of the following three statements that are TRUE of Grignard reagents: 1. Grignard reagents are used in carbon-carbon bond forming reactions 2. Preparation of a Grignard reagent involves reaction of an alkyl or aryl halide with magnesium in absence of water 3. In preparation of a Grignard reagent, the passivation layer of MgO covering the magnesium ribbon is necessary for initiation
  - packet: Indicate all of the following three statements that are TRUE of Grignard reagents: 1. Grignard reagents are used in carbon-carbon bond forming reactions 2. Preparation of a Grignard reagent involves reaction of an alkyl or aryl hydride with magnesium in absence of water 3. In preparation of a Grignard reagent, the passivation layer of MgO covering the magnesium ribbon is necessary for initiation
- **97999** tycho-practice-rounds · Medium Round 2012 · new words: launched, december
  - changed in: 2026-11-12 130e409 Bank: school-team key check, chunks 1-31 (biology, chemistry, energy): wrong keys corrected, unusable questions removed
  - bank: What near-IR telescope, which is aimed to orbit at the Earth-Sun L2 point and was launched in December 2021, is the successor to Hubble and contains hexagonal gold-plated beryllium mirrors?
  - packet: What near-IR telescope, which is aimed to orbit at the Earth-Sun L2 point and is planned for launch in late 2018, is the successor to Hubble and contains hexagonal gold-plated beryllium mirrors?

### walton-rounds (3)

- **31323** walton-rounds · Copy of ROUND 11 · new words: peridotite
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: Which of the following is part of an ophiolite? (1) Gabbro (2) Sheeted Dikes (3) Peridotite (4) Pillow basalt
  - packet: Which of the following is part of an ophiolite? (1) Gabbro (2) Sheeted Dikes (3) Pendodite (4) Pillow basalt
- **31836** walton-rounds · Copy of ROUND 6 · new words: traveled
  - changed in: 2026-10-03 5571700 Restore lost superscripts, rejoin split words, and fix grading/UI items; 2026-11-02 8a53b96 Spaced-hyphen pass over the whole bank; 2026-11-30 f9e0bdd Full review wave 3 (chunks 41-50): 41 keys corrected, 14 removed to the set lists, 30 text repairs, 261 accepts
  - bank: You start at your home and bicycle at 12 kmph. Half-way through your journey, your tire goes flat and you walk the rest of the way at 3 kmph. It took you a total of 30 minutes to get to your destination. What is the total distance you traveled, in kilometers and in decimal form?
  - packet: You start at your home and bicycle at 12 kmph. Half-way through your journey, your tire goes flat and you walk the rest of the way at 3 kmph. It took you a total of 30 minutes to get to your destination. What is the total distance you walked, in kilometers and in decimal form?
- **85911** walton-rounds · Copy of ROUND 15 · new words: regular
  - changed in: 2026-11-30 8ebaf43 Full review wave 5 (chunks 61-70): 63 keys corrected, 29 removed to the set lists, 19 text repairs, 786 accepts
  - bank: What is the area of an regular hexagon with side length 4?
  - packet: What is the area of an equilateral hexagon with side length 4?

### wsbt (2)

- **31110** wsbt · Playoff Round 8 WSBT · new words: photosynthetic, protists
  - changed in: 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools
  - bank: Which of the following supergroups do diatoms and other major photosynthetic protists belong to?
  - packet: Which of the following supergroups do diatoms and other major phot belong to?
- **31135** wsbt · WSBT FINALS 1 · new words: sum, infinity
  - changed in: 2026-10-03 5571700 Restore lost superscripts, rejoin split words, and fix grading/UI items; 2026-10-07 3740bdb Apply the duplicate check across every source (181 records merged)
  - bank: Evaluate the sum from x = 1 to infinity of (−1)^x/x!.
  - packet: Evaluate the following: ∑ ∞ x=1 (−1)x x!

## Different from the packet since Claude first ingested the set (495)

The original ingestion cleaned some questions' wording as it went (the 2016 Question Exchange, ScibowlDB HW, the 1991–93 subject sets, scibowl.com Submissions, Mira Loma), and LOST 3 HS and MS were first ingested from isobowl's versions before the official packets were found.

### basis-peoria-rounds (2)

- **85942** basis-peoria-rounds · Copy of Copy of DE—5 · new words: ethers
  - bank: Answer the following about ethers. A) What functional group is represented by an oxygen connected to two alkyl or aryl groups? B) What common solvent and anaesthetic contains the functional group identified in part A?
  - packet: Answer the following two questions about organic chemistry. A) What functional group is represented by an oxygen connected to two alkyl or aryl groups? B) What common solvent and anaesthetic contains the functional group identified in part A?
- **87522** basis-peoria-rounds · Copy of Copy of DE—9 · new words: dispersion
  - bank: Answer these questions about the types of colloids. 1) An emulsion is a mixture of two substances in what state of matter? 2) A sol is a dispersion of what state of matter in a liquid?
  - packet: Answer these questions about the types of colloids. A) An emulsion is a mixture of two substances in what state of matter B) A sol is an immersion of what state of matter in a liquid

### ccwt (1)

- **85984** ccwt · Bamiters+Editers - 3 · new words: cos
  - bank: Giving your answer in terms of x, what is the derivative of cos^3(x) with respect to x?
  - packet: Giving your answer in terms of x, what is the derivative of with respect to x? os (x) c 3

### dast-2025 (1)

- **32843** dast-2025 · DAST Round 4 · new words: difficulty
  - bank: All of the following terms correctly apply to rock Obsidian, except: [difficulty]
  - packet: All of the following terms correctly apply to rock Obsidian, except:

### dvhs-2025 (1)

- **33135** dvhs-2025 · DV 2025 Round 2 · new words: identify, properties, physical, respectively, flammability, density, hardness
  - bank: Identify the following 3 properties as chemical or physical, respectively. 1) flammability 2) density 3) hardness
  - packet: Which of the following is a chemical change

### earth-and-space-scrimmage-2024 (1)

- **44485** earth-and-space-scrimmage-2024 · SE3 · new words: incorrect, martian, terrain
  - bank: Which of the following statements is INCORRECT regarding Martian terrain?
  - packet: Which of the following statements is FALSE regarding lightning?

### esbot-1 (6)

- **70825** esbot-1 · DE 10 · new words: find
  - bank: Find the number of positive integers less than 100 that cannot be expressed as the product of two distinct positive integers greater than 1.
  - packet: What is the number of positive integers less than 100 that cannot be expressed as the product of two distinct positive integers greater than 1?
- **70829** esbot-1 · DE 10 · new words: find
  - bank: Find the smallest positive integer greater than 1 that is relatively prime to 2, 20, 202, and 2022.
  - packet: What is the smallest positive integer greater than 1 that is relatively prime to 2, 20, 202, and 2022?
- **70832** esbot-1 · DE 10 · new words: four
  - bank: Order the following four planets in order of increasing density. 1) Jupiter 2) Saturn 3) Uranus 4) Neptune
  - packet: Order the following 4 planets in order of increasing density: 1) Jupiter 2) Saturn 3) Uranus 4) Neptune
- **70835** esbot-1 · DE 11 · new words: three
  - bank: Identify all of the following three rock types that are commonly used to make paleoclimate observations: I) Petrified Wood II) Ice III) Travertine
  - packet: Identify all of the following 3 rock types that are commonly used to make paleoclimate observations: I) Petrified Wood II) Ice III) Travertine
- **70840** esbot-1 · DE 11 · new words: rank
  - bank: Rank all of the following 4 sections of the adult spine in increasing order of how many vertebrae they contain? 1) Sacrum 2) Cervical Spine 3) Thoracic Spine 4) Lumbar Spine
  - packet: Order the following 4 sections of the adult spine in increasing order of how many vertebrae they contain: 1) Sacrum 2) Cervical Spine 3) Thoracic Spine 4) Lumbar Spine
- **70866** esbot-1 · RR 4 · new words: three
  - bank: Identify all of the following three quantities that have a positive value during isothermal expansion: I) Work done by the system II) Change in internal energy III) Heat added to the system
  - packet: Identify all of the following 3 quantities that have a positive value during isothermal expansion: I) Work done by the system II) Change in internal energy III) Heat added to the system

### evan-zhong-study-sets (1)

- **118089** evan-zhong-study-sets · Water (William Li J1) · new words: density
  - bank: At what temperature is water at its highest density?
  - packet: At what temperature is water at it’s highest?

### fall-2023 (1)

- **39908** fall-2023 · Fall Round 11 · new words: regarding, tides
  - bank: Which of the following statements regarding tides is NOT true?
  - packet: Which of the following statements about brass is true?

### gwhs-rounds (6)

- **9607** gwhs-rounds · Round 4 · new words: area
  - bank: What is the area of an equilateral triangle with side length 4?
  - packet: What is of an equilateral triangle with side length 4? Express your answer in simplest radical form.
- **118090** gwhs-rounds · Round 10 · new words: studying, poplar, trees
  - bank: Researchers are studying how the growth of lignocellulosic material in poplar trees is regulated. Which of the following best explains why regulating the growth of this type of biomass may be beneficial to energy production?
  - packet: The researchers were specifically looking at how the growth of lignocellulosic material is regulated. Which of the following best explains why regulating the growth of this type of biomass may be beneficial to energy production?
- **118091** gwhs-rounds · Round 14 · new words: about, fahrenheit
  - bank: Which celestial body is the coldest known place in the universe, with a temperature of about -458 degrees Fahrenheit?
  - packet: Which celestial body is the coldest known place in the entire universe with a temperature of -458 degrees Kelvin? ROUND 14 George Washington HS
- **118093** gwhs-rounds · Round 16 · new words: whose, genes, sequenced
  - bank: A polar alga whose genes scientists have sequenced is unique because of its ability to produce fats. Which of the following best explains how this could be beneficial to humans and the environment?
  - packet: The polar alga that the scientists analyzed is unique because of its ability to produce fats. Which of the following best explains how this could be beneficial to humans and the environment?
- **118094** gwhs-rounds · Round 17 · new words: researchers, using, pet, imaging, track, movement, sugars, corn, plant
  - bank: Researchers are using an isotope of fluorine and PET imaging to track the movement of sugars in a corn plant. What isotope of fluorine was most likely used?
  - packet: What isotope of fluorine was most likely used in this experiment?
- **118096** gwhs-rounds · Round 7 · new words: show
  - bank: Computer models show that uranium adheres to aluminum oxide, a common soil mineral, better at a lower pH. Which of the following best explains what effect a more acidic soil at a nuclear waste site will have on the environment?
  - packet: The computer models determine that uranium adheres to aluminum oxide, a common soil mineral, better at a lower pH. Which of the following best explains what effect a more acidic soil at a nuclear waste site will have on the environment.

### hsbt-2026 (1)

- **87665** hsbt-2026 · Double Elimination 9 · new words: pathways
  - bank: Given is a 6-layer diagram of the lateral geniculate nucleus. Answer the following two questions about this image. I) What do A, B, and C stand for, respectively? II) What type of retinal ganglion cells are involved in visual processing via the B and C pathways, respectively?
  - packet: Your next bonus is visual. Given is a 6 layer diagram of the lateral geniculate nucleus. Answer the following two questions about this image. I) Answer what A, B, and C stand in for, respectively. II) Answer what type of retinal ganglion cells are involved in visual processing via the B and C pathway, respectively.

### icsbt-3 (6)

- **87673** icsbt-3 · Double Elimination 8 · new words: image
  - bank: Seen in the image is a photomicrograph of seminiferous tubules and surrounding tissue. Answer the following three questions. 1) Identify the cell type labeled A. 2) Identify the cell type labeled B. 3) What type of cell junction between neighboring A cells forms the blood-testis barrier?
  - packet: Visual bonus: use the figure labeled Bonus 1 in the DE8 visual booklet. Seen below is a photomicrograph of seminiferous tubules and surrounding tissue. Answer the following three questions. 1) Identify the cell type labeled A. 2) Identify the cell type labeled B. 3) What type of cell junction between neighboring A cells forms the blood-testis barrier?
- **87674** icsbt-3 · Double Elimination 8 · new words: three
  - bank: Answer the following three questions about the image. 1) The image shows periodically spaced bands of a mineral precipitate formed as dissolved reactants diffuse through a medium. What named reaction-diffusion phenomenon produces this pattern of periodically spaced precipitation bands? 2) In the classical supersaturation model, which of the following best explains the formation of distinct bands rather than continuous precipitation: W) Precipitation occurs exclusively at the original interface between the two reactants; X) Local supersaturation triggers nucleation, depleting nearby reactants and delaying precipitation in adjacent regions; Y) Periodic fluctuations in the radioactive decay of the precipitate create gaps; Z) Diffusion coefficients alternate between positive and negative values? 3) After the bands have formed, smaller crystallites within the precipitate gradually dissolve while larger crystallites grow, even without additional reactants entering the system. Which of the following phenomena best explains this evolution: W) Spinodal decomposition; X) Kirkendall effect; Y) Ostwald ripening; Z) Constitutional supercooling?
  - packet: Visual bonus: use the figure labeled Bonus 3 in the DE8 visual booklet. Answer the following 3 questions about the image below. A. The image shows periodically spaced bands of a mineral precipitate formed as dissolved reactants diffuse through a medium. What named reaction-diffusion phenomenon produces this pattern of periodically spaced precipitation bands? B. In the classical supersaturation model, which of the following best explains the formation of distinct bands rather than continuous precipitation? W) Precipitation occurs exclusively at the original interface between the two reactants X) Local supersaturation triggers nucleation, depleting nearby reactants and delaying precipitation in adjacent regions Y) Periodic fluctuations in the radioactive decay of the precipitate create gaps Z) Diffusion coefficients alternate between positive and negative values C. After the bands have formed, smaller crystallites within the precipitate gradually dissolve while larger crystallites grow, even without additional reactants entering the system. Which of the following phenomena best explains this evolution? W) Spinodal decomposition X) Kirkendall effect Y) Ostwald ripening Z) Constitutional supercooling
- **87675** icsbt-3 · Double Elimination 8 · new words: shown
  - bank: Each quadrant in the Penrose diagram shown is labeled I, II, III, or IV. Name what region of spacetime each quadrant represents.
  - packet: Visual bonus: use the figure labeled Bonus 5 in the DE8 visual booklet. Each quadrant in the following Penrose diagram is labeled I, II, III, or IV. Name what region of spacetime each quadrant represents.
- **87678** icsbt-3 · Double Elimination 8 · new words: shown
  - bank: Name the process that the Feynman diagram shown describes.
  - packet: Visual bonus: use the figure labeled Bonus 10 in the DE8 visual booklet. Name the process that the following Feynman diagram describes.
- **87679** icsbt-3 · Double Elimination 8 · new words: nitrogen, attached
  - bank: Answer the following two questions about the image. The compound in the image is undergoing a Beckmann rearrangement. 1) What specific functional group is made through the completion of this Beckmann rearrangement? 2) To which numbered carbon in the image is the nitrogen of this functional group attached?
  - packet: Moderator note: the original figure for this bonus is still needed. Answer the following two questions about the image below. The compound in the image is undergoing a Beckmann rearrangement. 1) What specific functional group is made through the completion of this Beckmann rearrangement? 2) At what numbered carbon in the image is the aforementioned functional group added to?
- **87680** icsbt-3 · Double Elimination 8 · new words: image, choosing, uniformly, among
  - bank: Eight nodes are connected to one another as shown in the image. An ant begins at node 0, and every second moves clockwise about the center of the diagram to an adjacent node, choosing uniformly among the connected nodes. Answer the following two questions about the ant. 1) How many different paths can the ant take to return to node 0 for the first time? 2) What is the expected value of the node the ant is at after 4 seconds have passed?
  - packet: Moderator note: the original figure for this bonus is still needed. Eight nodes are connected to one another as shown below. An ant begins at node 0, and every second moves clockwise about the center of the diagram to an adjacent node. Answer the following two questions about the ant. 1. How many different paths can the ant take to return to node 0 for the first time? 2. What is the expected value of the node the ant is at after 4 seconds have passed?

### lexington-hs-2020-21 (1)

- **96057** lexington-hs-2020-21 · Round 13 · new words: integral
  - bank: Evaluate the integral of x^3 cos(x^4 + 2) dx.
  - packet: Evaluate. cos(x) dx ∫x3 4 + 2

### lost-1 (1)

- **96066** lost-1 · LOST Round 13-unlocked · new words: serves
  - bank: Scientists at Lawrence Livermore National Laboratory have recently discovered the protein lanmodulin, a naturally occurring solution to heavy metal contamination that binds to rare earth elements. What protein analog in smooth muscles serves a similar function by binding to calcium ions to begin signalling cascades?
  - packet: Scientists at Lawrence Livermore National Laboratory have recently discovered the protein lanmodulin, a naturally occurring solution to heavy metal © LOST ROUND 13 (Nat. DE8) PAGE 12 contamination that binds to rare earth elements. What protein analog in smooth muscles serve a similar function by binding to calcium ions to begin signalling cascades?

### lost-3-hs (39)

- **96478** lost-3-hs · RR 1 · new words: throughout
  - bank: What law in electromagnetism ensures that charge is conserved throughout the current carrying circuit?
  - packet: What law in electromagnetism stems from the conservation of charge, and ensures that in any junction in a current-carrying circuit, charge is always conserved?
- **96479** lost-3-hs · RR 1 · new words: going
  - bank: A 5 kilogram block is moving at 16 meters per second in the positive x direction. A constant force F is applied in the negative x direction on the block. If after 10 seconds, the block is going 9 meters per second in the positive x direction, then what was the magnitude of F?
  - packet: A 5 kilogram block is moving at 16 meters per second in the positive x direction. A constant force F is applied in the negative x direction on the block. If after 10 seconds, the block is traveling at 9 meters per second in the positive x direction, then what was the magnitude of F?
- **96494** lost-3-hs · RR 1 · new words: cold
  - bank: William dissolves solid sodium peroxide in cold water. Besides sodium hydroxide, what gaseous byproduct is evolved during this reaction?
  - packet: William dissolves solid sodium peroxide in hot water. Besides sodium hydroxide, what gaseous byproduct is evolved during this reaction?
- **96499** lost-3-hs · RR 1 · new words: velocity
  - bank: Three identical balls are thrown off a cliff at the same initial speed. Ball A is thrown directly upward, ball B is thrown directly horizontal, and ball C is thrown directly downward. Assuming air friction to be negligible, which ball will have the greatest velocity before it hits the ground?
  - packet: Three identical balls are thrown off a cliff at the same initial speed. Ball A is thrown directly upward, ball B is thrown horizontally, and ball C is thrown directly downward. Assuming air friction to be negligible, which ball will have the greatest speed just before it hits the ground?
- **96508** lost-3-hs · RR 1 · new words: plats, because, contrasted
  - bank: Virtually all of USACO Plats use C++. C++'s fast run-time speed is because it is what type of language, contrasted with Python, an interpreted language?
  - packet: Virtually all USACO Platinum competitors use C++. C++ owes its fast run-time speed to being what type of language, in contrast to Python, an interpreted language?
- **96520** lost-3-hs · RR 2 · new words: time, takes, laser, pulse, travel, through, length, wire, back, less, than, value
  - bank: Adam is trying to measure the speed of light in their fiber-optic cable. However, to their surprise, they find that the time it takes for a laser pulse to travel through the length of the wire and back is less than 60% of the accepted value for the speed of light. Which of the following best explains why?
  - packet: Adam is trying to measure the speed of light in their fiber-optic cable. However, to their surprise, they find that the measured speed is only about two-thirds of the accepted speed of light. Which of the following best explains why?
- **96541** lost-3-hs · RR 2 · new words: order, maintain
  - bank: A 10 kilogram block rests on a plane inclined at an angle of θ. The coefficient of friction between the block and the plane is 1.7. Assuming gravity to be 9.8 m/s, to one significant figure and in degrees, what is the maximum angle of the plane in order for the block to maintain at rest?
  - packet: A 10 kilogram block rests on a plane inclined at an angle θ. The coefficient of friction between the block and the plane is 1.7. Assuming gravity to be 9.8 m/s2, to one significant figure and in degrees, what is the maximum angle of the plane for the block to remain at rest?
- **96550** lost-3-hs · RR 2 · new words: doped, produces
  - bank: By name or number, identify all of the following three elements that when doped with germanium, produces an N type semiconductor: 1) Antimony; 2) Arsenic 3) Gallium
  - packet: By name or number, identify all of the following three elements that, when used to dope germanium, produce an N-type semiconductor: 1) Antimony 2) Arsenic 3) Gallium
- **96558** lost-3-hs · RR 3 · new words: about
  - bank: For a given chemical compound, identify all of the following 3 statements about it, that if were true, would indicate that the compound is hydrophobic: 1) The compound has a highly electronegative element, such as nitrogen, oxygen, or fluorine; 2) The compound's electron pair geometry is the same as its molecular geometry; 3) The compound possesses one or more lone pairs
  - packet: For a given chemical compound, identify all of the following 3 statements that, if true, would indicate that the compound is hydrophobic: 1) The compound has a highly electronegative element, such as nitrogen, oxygen, or fluorine 2) The compound's electron pair geometry is the same as its molecular geometry 3) The compound possesses one or more lone pairs
- **96562** lost-3-hs · RR 3 · new words: between
  - bank: Although the speed of sound through gaseous substances can be calculated based on the bulk modulus of the gas, the speed of sound in solid substances does not use the bulk modulus. Instead, it uses what modulus, which represents the ratio between stress and strain?
  - packet: Although the speed of sound through gaseous substances can be calculated based on the bulk modulus of the gas, the speed of sound in solid substances does not use the bulk modulus. Instead, it uses what modulus, which represents the ratio of stress to strain?
- **96589** lost-3-hs · RR 3 · new words: oxygens
  - bank: As a future Physician-Scientist at NYU Grossman, Professor Zhang is taking his introductory biochemistry course. Professor Zhang identifies a carbohydrate made up of many glucose molecules joined together by dehydration synthesis. If this compound has 56 oxygens, help Professor Mugundu state the chemical formula of this compound.
  - packet: As a future physician-scientist at NYU Grossman, Professor Mugundu is taking his introductory biochemistry course. Professor Zhang identifies a carbohydrate made up of many glucose molecules joined together by dehydration synthesis. If this compound has 56 oxygen atoms, help Professor Mugundu state the chemical formula of this compound.
- **96594** lost-3-hs · RR 4 · new words: rolling
  - bank: A 5 kg block on a frictionless surface rolling to the right at 3 m/s encounters and collides elastically with a 0.1 kg block rolling to the left at 0.7 m/s. What is the magnitude of the relative velocity between the blocks after the collision, in meters per second?
  - packet: A 5 kg block on a frictionless surface sliding to the right at 3 m/s encounters and collides elastically with a 0.1 kg block sliding to the left at 0.7 m/s. What is the magnitude of the relative velocity between the blocks after the collision, in meters per second?
- **96597** lost-3-hs · RR 4 · new words: end
  - bank: What is the positive difference between quantity 1+2-3+4-5...-99+100 end quantity and quantity 1-2+3-4+5...+99-100 end quantity?
  - packet: What is the positive difference between the quantity 1 + 2 − 3 + 4 − 5 + ⋯ − 99 + 100 and the quantity 1 − 2 + 3 − 4 + 5 − ⋯ + 99 − 100?
- **96615** lost-3-hs · RR 4 · new words: between
  - bank: A pendulum is oscillating on a moving platform that is oscillating in a line. In order to maximize the oscillation amplitude of the pendulum and to the nearest integer, what should the ratio between the pendulum's angular frequency and the platform's angular frequency be?
  - packet: A pendulum is oscillating on a moving platform that is oscillating in a line. In order to maximize the oscillation amplitude of the pendulum and to the nearest integer, what should the ratio of the pendulum's angular frequency to the platform's angular frequency be?
- **96628** lost-3-hs · RR 4 · new words: more, inefficient
  - bank: Unlike C4 photosynthesis, C3 photosynthesis is much more inefficient in arid environments because it exclusively relies on RuBisCo for carbon fixation. Identify all of the following 3 classes of enzymes that RuBisCo belongs to: 1) Carboxylases; 2) Oxygenases; 3) Dehydrogenases
  - packet: Unlike C4 photosynthesis, C3 photosynthesis is much less efficient in arid environments because it relies exclusively on RuBisCO for carbon fixation. Identify all of the following 3 classes of enzymes that RuBisCO belongs to: 1) Carboxylases 2) Oxygenases 3) Dehydrogenases
- **96636** lost-3-hs · RR 5 · new words: such, photons, bosons, neutral, pions, fall, under
  - bank: Particles such as photons, Z bosons, and neutral pions all fall under what class of particles that are known to be their own antiparticles?
  - packet: What class of fermions are known to be their own antiparticles?
- **96637** lost-3-hs · RR 5 · new words: certain
  - bank: Identify all of the following to which the coefficient of drag of a certain object depends on: 1) Fluid density; 2) Object mass; 3) Object orientation; 4) Object cross section
  - packet: Identify all of the following 4 quantities on which the drag coefficient of an object depends: 1) Fluid density 2) Object mass 3) Object orientation 4) Object cross section
- **96677** lost-3-hs · DE 1 · new words: singular
  - bank: To two significant figures and in scientific notation, what is the momentum of a singular 132-nanometer photon?
  - packet: To two significant figures and in scientific notation, what is the momentum of a single 132-nanometer photon?
- **96696** lost-3-hs · DE 1 · new words: reflection, always, refraction
  - bank: At what angle is the angle of reflection always perpendicular to the angle of refraction?
  - packet: At what angle of incidence is the reflected ray perpendicular to the refracted ray?
- **96697** lost-3-hs · DE 1 · new words: element
  - bank: Excluding Protium, what is the highest proton to neutron ratio that is found in a stable element nuclei?
  - packet: Excluding protium, what is the highest proton to neutron ratio that is found in a stable nucleus?
- **96727** lost-3-hs · DE 2 · new words: between, heights
  - bank: Two identical spherical shells are placed at the top of two identical ramps made of Ice and Rubber. One slides frictionlessly down the ramp while the other rolls without slipping. After both shells are released from the same height, they are smoothly transitioned back upwards to a vertical position in a "U" shaped path. What is the ratio between the final heights of the shell on the frictionless ramp to the shell rolling without slipping?
  - packet: Two identical spherical shells are placed at the top of two identical ramps made of ice and rubber. One slides frictionlessly down the ramp while the other rolls without slipping. After both shells are released from the same height, they are smoothly transitioned back upwards to a vertical position in a "U" shaped path. What is the ratio of the final height of the shell on the frictionless ramp to that of the shell rolling without slipping?
- **96746** lost-3-hs · DE 2 · new words: when
  - bank: Which of the following adjectives best describes when light is inelastically scattered and simultaneously gains energy from the de-excitation of an atom:
  - packet: Which of the following adjectives best describes light that is inelastically scattered and simultaneously gains energy from the de-excitation of an atom?
- **96756** lost-3-hs · DE 3 · new words: solved, quark, antiquark
  - bank: It was originally thought that black holes violate conservation of information due to matter passing the event horizon, and seemingly disappearing from the universe. This was however solved by the theoretical discovery of what phenomena, in which quark antiquark pairs are produced at the event horizon of a black hole, causing one quark to escape while the other is sucked back into the black hole?
  - packet: It was originally thought that black holes violate conservation of information due to matter passing the event horizon, and seemingly disappearing from the universe. This was however explained by the theoretical discovery of what phenomenon, in which photon pairs are produced at the event horizon of a black hole, causing one photon to escape while the other is sucked back into the black hole?
- **96757** lost-3-hs · DE 3 · new words: through
  - bank: Identify all of the following 3 options that when increased, would decrease the capacitive reactance through a circuit: 1) Current Frequency; 2) Current Amplitude; 3) Circuit Resistance
  - packet: Identify all of the following 3 options that, when increased, would decrease the capacitive reactance in a circuit: 1) Current frequency 2) Current amplitude 3) Circuit resistance
- **96799** lost-3-hs · DE 4 · new words: how, many
  - bank: Baddie Boshan is trying to make the best box dimensions for his anime body pillow. He needs his box to have a height at least twice that of its length, a length at least 5 ft less than its width, and a volume of at least 56 cubic feet. How many square feet of material should Boshan use to build the box?
  - packet: Baddie Boshan is trying to make the best box dimensions for his anime body pillow. He needs his box to have a height at least twice that of its length, a length at least 5 ft less than its width, and a volume of at least 56 cubic feet. What is the minimum number of square feet of material Boshan should use to build the box?
- **96806** lost-3-hs · DE 4 · new words: then
  - bank: A particle is enclosed in a one dimensional particle in a box of width L, and a quantized energy state of n=1. If suddenly, the particle was excited to n=2, and the well's width became 2L, then by what factor would the total energy of the particle change?
  - packet: A particle is enclosed in a one-dimensional box of width L and is in the quantized energy state n = 1. If the particle is suddenly excited to n = 2 and the well's width becomes 2L, by what factor would the total energy of the particle change?
- **96817** lost-3-hs · DE 4 · new words: distance, then
  - bank: Planet X orbits the sun once every 5 years, with a semi-major axis of R, and a semi-minor axis of R/5. If the Sun's mass suddenly tripled, while Planet X's semi-major axis was increased to 3R, and its semi-minor axis increased to a distance of R, then how long would it take for Planet X to complete one full orbit around the sun in its new orbital path?
  - packet: Planet X orbits the sun once every 5 years, with a semi-major axis of R and a semi-minor axis of R/5. If the Sun's mass suddenly tripled, while Planet X's semi-major axis was increased to 3R and its semi-minor axis increased to R, how long would it take for Planet X to complete one full orbit around the sun in its new orbital path?
- **96868** lost-3-hs · DE 5 · new words: value, sum
  - bank: Which of the following is closest to the value of the difference between the natural logarithm and the harmonic sum?
  - packet: Which of the following is closest to the limit, as n approaches infinity, of the difference between the natural logarithm of n and the nth harmonic number?
- **96900** lost-3-hs · DE 6 · new words: describes
  - bank: Identify all of the following 4 terms that describes the frog, an animal that reproduces by laying eggs that are fertilized and hatch outside of the mother's body: 1) Oviparous; 2) Ovoviviparous; 3) Viviparous; 4) Ovuliparous
  - packet: Identify all of the following 4 terms that describe the frog, an animal that reproduces by laying eggs that are fertilized and hatch outside of the mother's body: 1) Oviparous 2) Ovoviviparous 3) Viviparous 4) Ovuliparous
- **96933** lost-3-hs · DE 7 · new words: where
  - bank: The racah B parameter is associated to what specific effect in a metal ligand complex, where the metals d-electron cloud expands by electron delocalization due to metal ligand covalency, reducing the total electron-electron repulsion?
  - packet: The Racah B parameter is associated with what specific effect in metal–ligand complexes, in which the metal's d-electron cloud expands by electron delocalization due to metal–ligand covalency, reducing the total electron-electron repulsion?
- **96937** lost-3-hs · DE 7 · new words: capacitance, rule
  - bank: Identify all of the following four statements that are TRUE concerning phonons, which represent excitations of lattice energy: 1) The Einstein Model assumes that all vibrational nodes of a solid have the same frequency; 2) The Debye model is a more accurate representation of phonons; 3) The heat capacitance of a 3D solid saturates to 3R at high temperatures; 4) The low temperature result of an Einstein solid is known as the Dulong-Petit Rule
  - packet: Identify all of the following four statements that are TRUE concerning phonons, which represent excitations of lattice energy: 1) The Einstein model assumes that all vibrational modes of a solid have the same frequency 2) The Debye model is a more accurate representation of phonons 3) The heat capacity of a 3D solid saturates to 3R at high temperatures 4) The low-temperature result of an Einstein solid is known as the Dulong–Petit law
- **96958** lost-3-hs · Finals 1 · new words: unit
  - bank: Let M be the monoid of numbers of the form 4n+1 for nonnegative integer n under multiplication. Which of the following elements of M have factorizations that show M is not a unit factorization monoid?
  - packet: Let M be the monoid of numbers of the form 4n + 1 for nonnegative integers n under multiplication. Which of the following elements of M has factorizations that show M is not a unique factorization monoid?
- **96982** lost-3-hs · Finals 1 · new words: numbers
  - bank: Which of the following crystal lattice structures features coordination numbers for both cation and anion equal to 8:8?
  - packet: Which of the following crystal lattice structures features a coordination number of 8 for both the cation and the anion?
- **96986** lost-3-hs · Finals 1 · new words: valued
  - bank: What linear quantum operator is known to have only real-valued eigenvalues, where its matrix is equal to its own adjoint?
  - packet: What linear quantum operator is known to have only real eigenvalues, where its matrix is equal to its own adjoint?
- **96988** lost-3-hs · Finals 1 · new words: span
  - bank: How many values does 2⌊n/2⌋ + 3⌊n/3⌋ + 4⌊n/4⌋ span over all positive integer n less than or equal to 100?
  - packet: How many distinct values does 2⌊n/2⌋ + 3⌊n/3⌋ + 4⌊n/4⌋ [2 times the floor of n over 2, plus 3 times the floor of n over 3, plus 4 times the floor of n over 4] take over all positive integers n less than or equal to 100?
- **96998** lost-3-hs · Finals 2 · new words: between
  - bank: The diagonals of a regular pentagon P are rearranged to form the sides of another regular pentagon Q. What is the ratio between the area of Q and the area of P, in simplest radical form?
  - packet: The diagonals of a regular pentagon P are rearranged to form the sides of another regular pentagon Q. What is the ratio of the area of Q to the area of P, in simplest radical form?
- **97004** lost-3-hs · Finals 2 · new words: between
  - bank: The cosmological equation of state contains a dimensionless variable w which is defined as the ratio between the pressure of a substance to its energy density. Order the following 3 substances by increasing value for w: 1) Non-relativistic matter; 2) Relativistic matter; 3) Dark energy
  - packet: The cosmological equation of state contains a dimensionless variable w, which is defined as the ratio of the pressure of a substance to its energy density. Order the following 3 substances by increasing value of w: 1) Non-relativistic matter 2) Relativistic matter 3) Dark energy
- **97023** lost-3-hs · Finals 2 · new words: name
  - bank: Name all of the following reagents that would oxidize a secondary alcohol to a ketone: 1) Pyridinium chlorochromate; 2) Sodium dichromate in acid; 3) Potassium permanganate
  - packet: Identify all of the following 3 reagents that would oxidize a secondary alcohol to a ketone: 1) Pyridinium chlorochromate 2) Sodium dichromate in acid 3) Potassium permanganate
- **97026** lost-3-hs · Finals 2 · new words: probable, compared
  - bank: Aarin is performing a single slit experiment, and sends photons through a miniscule slit, creating a single slit diffraction pattern on a far screen. The ratio of the electric field magnitudes of the first maximum to the third maximum is 7:3. When a single photon is sent through the slit, how many times more probable is it to measure that photon in the first maximum compared with the third maximum?
  - packet: Aarin is performing a single-slit experiment and sends photons through a minuscule slit, creating a single-slit diffraction pattern on a far screen. The ratio of the electric field magnitudes of the first maximum to the third maximum is 7:3. When a single photon is sent through the slit, how many times more likely is that photon to be measured at the first maximum than at the third maximum?

### lost-3-ms (47)

- **97048** lost-3-ms · RR 1 · new words: smallest
  - bank: A right triangle has a hypotenuse of √61 centimeters. If the smallest leg has a length of 5 centimeters, how long is the other leg in centimeters?
  - packet: A right triangle has a hypotenuse of √61 centimeters. If the shorter leg has a length of 5 centimeters, how long is the other leg in centimeters?
- **97051** lost-3-ms · RR 1 · new words: xylems
  - bank: What process, allowing water to move against the flow of gravity due to cohesive and adhesive forces, aids in water transport up the xylems of plants?
  - packet: What process, allowing water to move against the flow of gravity due to cohesive and adhesive forces, aids in water transport up the xylem of plants?
- **97073** lost-3-ms · RR 1 · new words: following, where
  - bank: Which of the following is the name of the process where an element's oxidation state decreases, and is commonly represented by the gaining of electrons?
  - packet: What is the name of the process in which an element's oxidation state decreases, and is commonly represented by the gaining of electrons?
- **97080** lost-3-ms · RR 2 · new words: animalia, also
  - bank: What phylum in Animalia is usually considered the basal group and the only one without any true tissues, also known as sponges?
  - packet: What animal phylum, whose members are known as sponges, is usually considered the basal group and the only one without any true tissues?
- **97083** lost-3-ms · RR 2 · new words: bonds
  - bank: Order the following types of bonds by increasing malleability on average of materials with only that type of bond present: 1) Molecular covalent; 2) Ionic; 3) Metallic
  - packet: Order the following 3 bond types by the increasing average malleability of materials with only that type of bond present: 1) Molecular covalent 2) Ionic 3) Metallic
- **97095** lost-3-ms · RR 2 · new words: temperatures
  - bank: Houwen is a 0.5 solar mass star. He shines very brightly in the night sky, with surface temperatures of over 8,000 degrees Kelvin. Houwen is likely which of the following types of stars?
  - packet: Houwen is a 0.5-solar-mass star. He shines very brightly in the night sky, with a surface temperature of over 8,000 kelvin. Houwen is likely which of the following types of stars?
- **97098** lost-3-ms · RR 2 · new words: away
  - bank: A map has a scale of 1 cm to 5 feet. In real life, Sriman and Azim are standing 10 yards away. In centimeters, how far away would they be on the map?
  - packet: A map has a scale of 1 cm to 5 feet. In real life, Sriman and Azim are standing 10 yards apart. In centimeters, how far apart would they be on the map?
- **97102** lost-3-ms · RR 2 · new words: concentrations
  - bank: Which of the following bases will fully deprotonate a diprotic acid in equal concentrations with the diprotic acid?
  - packet: Which of the following bases will fully deprotonate a diprotic acid when present at the same concentration as the acid?
- **97107** lost-3-ms · RR 2 · new words: type
  - bank: What type of matter is exhibited after a material is heated past its critical point?
  - packet: What state of matter is exhibited after a material is heated past its critical point?
- **97111** lost-3-ms · RR 2 · new words: exists
  - bank: In a species of plants, there exists plants with white colored flowers and plants with red colored flowers, where the allele for red colored flowers is dominant to that of white colored flowers. If 100 offspring result from crosses between two plants heterozygous for the flower color trait, what is the expected number of plants with white colored flowers, assuming perfect mendelian inheritance?
  - packet: In a species of plants, there exist plants with white-colored flowers and plants with red- colored flowers, where the allele for red-colored flowers is dominant to that of white-colored flowers. If 100 offspring result from crosses between two plants heterozygous for the flower color trait, what is the expected number of plants with white- colored flowers, assuming perfect Mendelian inheritance?
- **97117** lost-3-ms · RR 3 · new words: respectively
  - bank: Akshay is building a transformer that connects two circuits, one with 1200 volts and the other with 240 volts respectively. If the coil on the 1200 volt side has 85 turns, then how many turns should the 240 volt coil have?
  - packet: Akshay is building a transformer that connects two circuits, one with 1200 volts and the other with 240 volts. If the coil on the 1200-volt side has 85 turns, then how many turns should the 240-volt coil have?
- **97131** lost-3-ms · RR 3 · new words: destination, detoxed
  - bank: A new drug called Houwenazole has entered a cell. Where is its most likely destination to be detoxed?
  - packet: A new drug called Houwenazole has entered a cell. Where is it most likely to be detoxified?
- **97137** lost-3-ms · RR 3 · new words: force, attraction
  - bank: Planet Sriman has a mass of M, and a radius of R. A ball is launched from the surface of planet sriman at 330 meters per second, and just barely escapes the planet's gravitational force. If Planet Azim has a mass of 8M, and a radius of R/2, then what how fast must the same ball be launched at for it to escape Planet Azim's gravitational attraction?
  - packet: Planet Sriman has a mass of M and a radius of R. A ball is launched from the surface of Planet Sriman at 330 meters per second and just barely escapes the planet's gravitational pull. If Planet Azim has a mass of 8M and a radius of R/2, then how fast must the same ball be launched for it to escape Planet Azim's gravitational pull?
- **97142** lost-3-ms · RR 3 · new words: transfers
  - bank: In a redox reaction that is based on electron transfers what will happen to the oxidizing agent?
  - packet: In a redox reaction based on electron transfer, what will happen to the oxidizing agent?
- **97164** lost-3-ms · RR 4 · new words: process
  - bank: What temperature that air reaches before condensation of water onto condensation nuclei during the process of cloud formation, is defined as the temperature air needs to be cooled to in order to be saturated with water vapor?
  - packet: What temperature, which air reaches before water condenses onto condensation nuclei during cloud formation, is defined as the temperature air needs to be cooled to in order to be saturated with water vapor?
- **97173** lost-3-ms · RR 4 · new words: concentration
  - bank: The molal is based on concentration of the solute over which of the following quantities of the solvent?
  - packet: Molality is based on the amount of solute per which of the following quantities of the solvent?
- **97175** lost-3-ms · RR 4 · new words: names
  - bank: Sriman is a solar-wind particle traveling towards the earth. Though he moves fast enough to bypass the deflection of the outer layers of the magnetosphere, Sriman finds himself stuck in bands where the Earth's magnetic field strengthens. What are the names of these belts that trap charged particles and prevent them from potentially harming life on Earth?
  - packet: Sriman is a solar-wind particle traveling towards Earth. Though he moves fast enough to bypass the deflection of the outer layers of the magnetosphere, Sriman finds himself stuck in bands where the Earth's magnetic field strengthens. What is the name of these belts that trap charged particles and prevent them from potentially harming life on Earth?
- **97187** lost-3-ms · RR 4 · new words: started, circular
  - bank: Planet Yinghan travels in an elliptical orbit around Star Kevin, where Planet Yinghan's mass is insignificant compared to that of Star Kevin. If Planet Yinghan starts with a semiminor axis of R, a semimajor axis of 5 R, and an orbital period of 2 years, then what will be the new period of orbit of Planet Yinghan if it started to orbit in a circular radius of 125 R around Star Kevin?
  - packet: Planet Yinghan travels in an elliptical orbit around Star Kevin, where Planet Yinghan's mass is insignificant compared to that of Star Kevin. If Planet Yinghan starts with a semiminor axis of R, a semimajor axis of 5R, and an orbital period of 2 years, then what will be the new orbital period of Planet Yinghan if it starts to orbit Star Kevin in a circle of radius 125R?
- **97203** lost-3-ms · RR 5 · new words: there
  - bank: There is an acid HA with pH of 2.5 at 1 molar, which of the following is CLOSEST to the pH of this acid at 0.01 molar?
  - packet: An acid HA has a pH of 2.5 at 1 molar. Which of the following is CLOSEST to the pH of this acid at 0.01 molar?
- **97212** lost-3-ms · RR 5 · new words: each, atoms, their
  - bank: Houwen is shining light on a certain element and excites it into a metastable state. Which of the following electron configurations could the atom have now, assuming that each of the atoms were originally in their ground state electron configuration? 1) [He] 2s^1 2p^3; 2) [Ar] 4s^1 3d^5; 3) [Kr] 5s^1 4d^10
  - packet: Houwen is shining light on a certain element and excites it into a metastable state. Identify all of the following electron configurations that the atom could have now, assuming that the atom was originally in its ground-state electron configuration: 1) [He] 2s" 2p# 2) [Ar] 4s" 3d$ 3) [Kr] 5s" 4d"%
- **97232** lost-3-ms · RR 5 · new words: state
  - bank: State all of the following which are path functions: 1) Work; 2) Entropy; 3) Temperature
  - packet: Identify all of the following 3 quantities that are path functions: 1) Work 2) Entropy 3) Temperature
- **97236** lost-3-ms · DE 1 · new words: elementary
  - bank: Pions and gluons are examples of particles that mediate forces, and fall under what category of elementary particles that have exclusively integer spins?
  - packet: Pions and gluons are examples of particles that mediate forces, and fall under what category of particles that have exclusively integer spins?
- **97257** lost-3-ms · DE 1 · new words: speeds, next, each, other
  - bank: A proton and an electron are traveling at the same speeds side by side next to each other. The mass of the electron is 1,800 times smaller than that of the proton, and if the electron has a deBroglie wavelength of Lambda, then in terms of Lambda, what is the deBroglie wavelength of the proton?
  - packet: A proton and an electron are traveling side by side at the same speed. The mass of the electron is 1,800 times smaller than that of the proton. If the electron has a de Broglie wavelength of λ, then in terms of λ, what is the de Broglie wavelength of the proton?
- **97272** lost-3-ms · DE 1 · new words: terms, values
  - bank: Order the following 3 acids in terms of DECREASING pH values at 1 Molar at STP: 1) Nitric acid; 2) Hydrofluoric acid; 3) Sulfuric acid
  - packet: Order the following 3 acids by DECREASING pH at 1 molar and STP: 1) Nitric acid 2) Hydrofluoric acid 3) Sulfuric acid
- **97278** lost-3-ms · DE 2 · new words: ranks, chance, being
  - bank: Azim rolls two fair 6-sided dice and adds the ranks of the two numbers. Rank the following four numbers in decreasing order of their chance of being rolled: 1) 3; 2) 6; 3) 9; 4) 12
  - packet: Azim rolls two fair 6-sided dice and adds the two numbers rolled. Rank the following four sums in decreasing order of their probability: 1) 3 2) 6 3) 9 4) 12
- **97293** lost-3-ms · DE 2 · new words: state
  - bank: In the reaction 2H2 + O2 → 2H2O state all of the following 3 changes that can increase the amount of product formed at equilibrium? 1) Increasing temperature; 2) Increasing volume; 3) Adding neon gas at constant pressure
  - packet: In the reaction 2H2 + O2 → 2H2O [two H two plus O two yields two H two O], identify all of the following 3 changes that can increase the amount of product formed at equilibrium: 1) Increasing temperature 2) Increasing volume 3) Adding neon gas at constant pressure
- **97315** lost-3-ms · DE 2 · new words: knowing
  - bank: Achilles sees Hector standing between hardened basaltic lava flows. He notices that the lava flow left of Hector appears smooth. Knowing from his prior knowledge about the volcano from which the flow originated, he determines that the left flow was hotter and more fluid than the one to the right of Hector. Which of the following lava flow types is likely the identity of the flow to the left of Hector?
  - packet: Achilles sees Hector standing between hardened basaltic lava flows. He notices that the lava flow left of Hector appears smooth. Using his prior knowledge about the volcano from which the flow originated, he determines that the left flow was hotter and more fluid than the one to the right of Hector. Which of the following lava flow types is likely the identity of the flow to the left of Hector?
- **97317** lost-3-ms · DE 3 · new words: starting, getting, charged
  - bank: Akshay is calculating the current in an RC circuit with total resistance 5 ohms and capacitance of 4 farads over time. He notices that the current has decreased to about 37% of its original value in a time frame of T seconds. What is T to the nearest integer, assuming that the capacitor starting getting charged at the start of the time frame T?
  - packet: Akshay is calculating the current in an RC circuit with total resistance 5 ohms and capacitance of 4 farads over time. He notices that the current has decreased to about 37% of its original value in a time frame of T seconds. What is T to the nearest integer, assuming that the capacitor started charging at the start of the time frame T?
- **97334** lost-3-ms · DE 3 · new words: regions
  - bank: While partial and total solar eclipses can be observed in the penumbra, the outer regions of the moon's shadow, and the umbra, the darkest region of the Moon's shadow, respectively, annular solar eclipses can only be observed in what part of the shadow where the moon lies directly in front of the sun but its angular diameter is too small for totality?
  - packet: While partial and total solar eclipses can be observed in the penumbra, the outer region of the Moon's shadow, and the umbra, the darkest region of the Moon's shadow, respectively, annular solar eclipses can only be observed in what part of the shadow where the Moon lies directly in front of the Sun but its angular diameter is too small for totality?
- **97336** lost-3-ms · DE 3 · new words: electrical
  - bank: A spherical shell has a radius of R, and encloses a charge of +Q coulombs. Another sphere also encloses a charge of +Q coulombs, but instead has a radius of 2R. Given that the electrical flux of the first sphere is 10 volt-meters, what is the electrical flux of the second sphere?
  - packet: A spherical shell has a radius of R and encloses a charge of +Q coulombs. Another sphere also encloses a charge of +Q coulombs, but instead has a radius of 2R. Given that the electric flux through the first sphere is 10 volt-meters, what is the electric flux through the second sphere?
- **97337** lost-3-ms · DE 3 · new words: there
  - bank: There is a hollow sphere and a thin hoop both with mass 5 kg and same moment of inertia. If the thin hoop has a radius of 1 meter, then what is the radius of the hollow sphere in meters?
  - packet: A hollow sphere and a thin hoop both have a mass of 5 kg and the same moment of inertia. If the thin hoop has a radius of 1 meter, then what is the radius of the hollow sphere in meters?
- **97367** lost-3-ms · DE 4 · new words: vary
  - bank: If the current of a circuit containing a resistor A, with variable resistance, is constant, then to what power of resistance is the power dissipated through resistor A vary by?
  - packet: If the current of a circuit containing a resistor A, with variable resistance, is constant, then the power dissipated through resistor A varies with resistance raised to what power?
- **97373** lost-3-ms · DE 4 · new words: between
  - bank: What is true of the dissociation between H2SO4 when solvated in excess water and in an excess of a strong base?
  - packet: What is true of the dissociation of H2SO4 when solvated in excess water and in an excess of a strong base?
- **97374** lost-3-ms · DE 4 · new words: result, approaching
  - bank: Arrange the following 3 clouds that would appear from first to last as a result of an approaching warm front: 1) Altocumulus; 2) Cirrus; 3) Nimbrostratus
  - packet: Arrange the following 3 clouds in the order they would appear, from first to last, as a warm front approaches: 1) Altocumulus 2) Cirrus 3) Nimbostratus
- **97383** lost-3-ms · DE 4 · new words: through
  - bank: Sriman is observing electrons go down energy states in hydrogen, and sees that all the light released is in the infrared region. State all of the following 3 transitions the electrons could be going through. 1) n=3 to n=2; 2) n=7 to n=4; 3) n=8 to n=7
  - packet: Sriman is observing electrons go down energy states in hydrogen, and sees that all the light released is in the infrared region. Identify all of the following 3 transitions that the electrons could be undergoing: 1) n = 3 to n = 2 2) n = 7 to n = 4 3) n = 8 to n = 7
- **97393** lost-3-ms · DE 4 · new words: about, while, noting, needed
  - bank: Houwen the genius is studying about electrochemical cells and notes that water does not dissociate even though it is at the correct standard cell potential. While also noting that water needs extra potential needed to undergo the redox reaction, which is usually not met for water. What is the name of this potential which is the difference between the equilibrium potential and actual cell potential?
  - packet: Houwen the genius is studying electrochemical cells and notes that water does not dissociate even though it is at the correct standard cell potential. He also notices that water needs extra potential to undergo the redox reaction, which is usually not met for water. What is the name of this potential, which is the difference between the equilibrium potential and actual cell potential?
- **97405** lost-3-ms · DE 5 · new words: glacier
  - bank: Below a depth of around 50 meters, glacier can flow without fracturing, internally deforming to move slowly downhill. What is the name for this process of glacial movement?
  - packet: Below a depth of around 50 meters, glacial ice can flow without fracturing, internally deforming to move slowly downhill. What is the name for this process of glacial movement?
- **97408** lost-3-ms · DE 5 · new words: find
  - bank: Find the greatest exponent k such that 20^k divides 900!?
  - packet: What is the greatest exponent k such that 20& divides 900! [900 factorial]?
- **97420** lost-3-ms · DE 5 · new words: shone
  - bank: What will happen to a plant that is shone with far red light?
  - packet: What will happen to a plant that is exposed to far-red light?
- **97426** lost-3-ms · DE 5 · new words: theory
  - bank: Which of the following is NOT true regarding the theory of simultaneity?
  - packet: Which of the following is NOT true regarding the relativity of simultaneity?
- **97427** lost-3-ms · DE 5 · new words: sound, long
  - bank: A cello string has a tension of 1200 Newtons, and a linear mass density of 0.33 kilograms per meter. To two significant figures, what is the frequency in hertz of the string when plucked, given that the wavelength of the sound is 0.5 meters long?
  - packet: A cello string has a tension of 1200 newtons, and a linear mass density of 0.33 kilograms per meter. To two significant figures, what is the frequency in hertz of the string when plucked, given that the wavelength of the wave on the string is 0.5 meters?
- **97456** lost-3-ms · Finals 1 · new words: properties
  - bank: By name or number, identify all of the following three properties which will change when damping is added to the motion of a spring: 1) Spring constant; 2) Frequency; 3) Mechanical energy
  - packet: By name or number, identify all of the following three variables that will change when damping is added to the motion of a spring: 1) Spring constant 2) Frequency 3) Mechanical energy
- **97473** lost-3-ms · Finals 1 · new words: ketone
  - bank: Houwen is using chromium-based oxidizing agents to oxidize a primary alcohol to a ketone. Azim points out that this is a bad idea. Which of the following is NOT a valid reason for which he could have said this?
  - packet: Houwen is using chromium-based oxidizing agents to oxidize a primary alcohol to an aldehyde. Azim points out that this is a bad idea. Which of the following is NOT a valid reason for which he could have said this?
- **97483** lost-3-ms · Finals 2 · new words: state, extra
  - bank: State all of the following 3 that are reasons that any solution will deviate from Raoult's law and potentially be an azeotrope: 1) The molecules have similar boiling points; 2) The molecules have significant repulsive interactions between each other; 3) The solution has extra degrees of freedom than a non-azeotrope would have
  - packet: Identify all of the following 3 reasons that a solution may deviate from Raoult's law and potentially form an azeotrope: 1) The molecules have similar boiling points 2) The molecules have significant repulsive interactions between each other 3) The solution has more degrees of freedom than a non-azeotrope would have
- **97484** lost-3-ms · Finals 2 · new words: jacobian
  - bank: Akshay Jacobian Rao is studying the area around a caldera using triple integrals for his new system of coordinates. His coordinate system would likely find which of the following soil orders in the highest concentration around the caldera?
  - packet: Akshay Jizzard Rao is studying the area around a caldera using triple integrals for his new system of coordinates. His coordinate system would likely find which of the following soil orders in the highest concentration around the caldera?
- **97502** lost-3-ms · Finals 2 · new words: name, less, gaseous
  - bank: Houwen the genius is studying equilibrium reactions. Name all of the following which are always true of equilibrium reactions: 1) Adding heat to a combustion reaction increases the forward reaction rate; 2) Adding helium gas to a reaction where the products have less moles of gaseous product will move the equilibrium toward the products; 3) The enthalpy change is equal to the entropy change times temperature in Kelvins
  - packet: Houwen the genius is studying equilibrium reactions. Identify all of the following 3 statements that are always true of equilibrium reactions: 1) Adding heat to a combustion reaction increases the forward reaction rate 2) Adding helium gas to a reaction where the products have fewer moles of gas will move the equilibrium toward the products 3) The enthalpy change is equal to the entropy change times temperature in kelvins
- **97510** lost-3-ms · Finals 2 · new words: obtained
  - bank: A 60-year-old female presents to the ER with a spinal fracture obtained during a light walk. Lab results show elevated levels of PTH and, due to hyperparathyroidism, decreased levels of calcium. Through diagnostic tests, it is found that the patient has unusually high osteoclast activity, one that far exceeds osteoblast activity. What disease, characterized by reduced bone mass and density, does this patient likely have?
  - packet: A 60-year-old female presents to the ER with a spinal fracture sustained during a light walk. Lab results show elevated levels of PTH due to hyperparathyroidism, as well as decreased levels of calcium. Through diagnostic tests, it is found that the patient has unusually high osteoclast activity, one that far exceeds osteoblast activity. What disease, characterized by reduced bone mass and density, does this patient likely have?

### mira-loma-question-database (21)

- **103782** mira-loma-question-database · Biology Team Round · copy 1 · new words: connective, tissue
  - bank: Which of the following is NOT a connective tissue?
  - packet: Which of the following best describes the Tay-Sachs disease?
- **105857** mira-loma-question-database · Energy Science Bowl Questions · new words: food, calories, two, figures
  - bank: Convert 15 food calories into megajoules with two significant figures.
  - packet: Convert 70 Btu into megajoules with one significant figure.
- **110103** mira-loma-question-database · SciBowl Q s- EarthSci REDDY · new words: when, sides, fold, angle, each, other
  - bank: When the 2 sides of a fold angle away from each other, what type is the fold classified as?
  - packet: Any glacier that ends in the sea is classified as what type of glacier?
- **113300** mira-loma-question-database · Science Bowl Questions 2-27 · copy 1 · new words: maximum, amount, intersect
  - bank: What is the maximum amount of times that the equation f(x) = x^2 + a and f(x) = x^3 + b intersect?
  - packet: What are the real solutions to the equation f(x) = x^3 + 5x^2 – 2x – 24?
- **114465** mira-loma-question-database · Science Bowl Questions · copy 7 · new words: avogadro, number
  - bank: Which of the following is Avogadro's number
  - packet: The identity of an element is determined by which of the following?
- **114492** mira-loma-question-database · Science Bowl Questions#2 · copy 1 · new words: used, measure, difficulty, stopping, moving, body, system
  - bank: Which of the following terms is used to measure the difficulty of stopping a moving body or system?
  - packet: Which of the following terms is where proteins are made?
- **114501** mira-loma-question-database · Science Bowl Questions#2 · copy 1 · new words: defines, organelle
  - bank: Which of the following best defines an organelle?
  - packet: Which of the following terms best describes coffee?
- **115951** mira-loma-question-database · Sriram Pendyala Lightning Round 7 · new words: statements, capacitors
  - bank: Which of the following statements about capacitors is NOT TRUE?
  - packet: Which of the following is not true about bases of numbering systems?
- **116109** mira-loma-question-database · Sriram Pendyala Science Bowl Chemistry Questions 2 · new words: electron, configuration
  - bank: Which of the following is the electron configuration for the S^(2-), or Sulfide, ion?
  - packet: Which one the following devices converts radioactive emissions to light for detection by using the phosphor Zinc Sulfide?
- **125089** mira-loma-question-database · 1_30_12XRound · new words: allows, others
  - bank: This thin-film material is made of low-cost materials, which allows companies to produce more of this type than others; although its conversion efficiency is less than the best thin-film cells, its price to performance ratio is among the top in thin-film materials. What is this material?
  - packet: These thin-film materials are made of low-cost materials; allow companies to produce more of this type than other; although its conversion efficiency is less than the best thin-film cells, its price to performance ratio is among the top in thin-film materials. What is this material?
- **125092** mira-loma-question-database · 10-25-10 Gen Science · copy 1 · new words: graph
  - bank: What point is the maximum of the graph of y = -3x^2 - 6x + 3?
  - packet: What point is the maximum of the expression -3x2-6x+3=y: W) (-1,6) X) (1,5) Y) (-1,4) Z) (2,3)
- **125097** mira-loma-question-database · 11-22 · new words: statements
  - bank: By name or number, indicate all of the following statements that are true of cystic fibrosis. 1. genetic disease 2. affects lungs and kidney 3. produces thick mucus 4. nonlethal
  - packet: . By name or number indicate all of the following statement that are true of cystic fibrosis. genetic disease affects lungs and kidney 3. produces thick mucus 4. nonlethal
- **125109** mira-loma-question-database · A Team Visual Bonus Round 1 · new words: turns
  - bank: A solution of potassium chromate, or K2CrO4, is yellow. Upon addition of hydrochloric acid, the solution turns orange. Answer the following two questions about this situation. What forms in the solution that causes it to be orange? Give the balanced, net ionic equation for the reaction that changes the solution from yellow to orange.
  - packet: The beaker on the left contains a solution of potassium chromate, or K2CrO4. Upon addition of hydrochloric acid, the solution changes to an orange color, shown in the right hand beaker. Answer the following two questions about this situation. What forms in the beaker on the right that causes the solution to be orange? Give the balanced, net ionic equation for the reaction that changes the solution from yellow to orange.
- **125143** mira-loma-question-database · AssortedFull1-11 · new words: found, across
  - bank: In a classical thermodynamics experiment, air is allowed to effuse through a small opening in a throttle, and the temperature difference is found to be proportional to the pressure difference across the throttle. What is the name of this effect? Which type of thermodynamic process is occurring here?
  - packet: Shown in the visual is a diagram used in a classical thermodynamics experiment. The experiment concluded that when air is allowed to effuse through a small opening in the throttle, the temperature difference is proportional to the pressure difference in the throttle. What is the name of this effect? Which type of thermodynamic process is occurring here?
- **125174** mira-loma-question-database · AssortedFull2-21-11 · new words: roots
  - bank: Which of the following contributes the least to the movement of water from the roots, through the xylem, and up to the leaves?
  - packet: Which of the following contributes the least to the movement of water from the leaves, through the xylem, and up to the leaves?
- **125244** mira-loma-question-database · Chemistry Science Bowl Questions Toss Up · new words: whose
  - bank: Whose law is this: For a fixed amount of gas under constant pressure, the volume varies linearly with the temperature?
  - packet: Who’s law is this: For a fixed amount of gas under constant pressure, the volume varies linearly with the temperature?
- **125248** mira-loma-question-database · Chemistry Science Bowl Questions Toss Up · new words: electronegativity, elements
  - bank: When the difference in electronegativity in a bond between two different elements is over 0.5, what kind of bond is it?
  - packet: When the difference in electromagnetism in a bond between two different electrons is over 0.5, what kind of bond is it?
- **125323** mira-loma-question-database · SBQ2 · copy 1 · new words: million
  - bank: The “Great Dying” was a mass extinction that occurred approximately 251 million years ago. During which two geologic periods did this extinction happen?
  - packet: The “Great Dying” was a mass extinction that occurred approximately 251 years ago. During which two geologic periods did this extinction happen in? W) Carboniferous and Permian X) Permian and Triassic Y) Triassic and Jurassic X) Jurassic and Cretaceous
- **125336** mira-loma-question-database · Sci Bowl 12 Visual #1 · copy 1 · new words: rests, horizontal
  - bank: A ball rests at the top of a 10 m tall building, and a target T is on the ground 3 m from the building. Use g = 10 m/s^2. 1) If the ball rolls off the building with a horizontal velocity of 10 m/s, about how long will it remain in the air before hitting the ground? 2) About how far from the building will it land? 3) At what speed must the ball roll off the building to strike the target T? Answers can be in radical form.
  - packet: Observe the following diagram which shows a ball resting at the top of a 10 m tall building. There is a target (named T) which is 3 m away from the building. One: If the ball begins to roll to the right and falls off the building with a rightward velocity of 10 m/s, about how long will the ball remain in the air before hitting the ground? Two: If the ball begins to roll to the right and falls off the building with a rightward velocity of 10 m/s, about how far away from the building will the ball land? Three: In order for the ball to strike the target T, at what speed must the ball roll of the building? Answers can be in radical form.
- **125454** mira-loma-question-database · Science Bowl Questions20 · new words: find
  - bank: Using the squeeze principle, find the limit as x goes to infinity of (2 - cos x)/(x + 3).
  - packet: Using the squeeze principle, fin the limits as x goes to infinity of (2-cosx) / (x+3) W) - infinity X) zeroY) one Z) infinity
- **125516** mira-loma-question-database · Sriram Pendyala Assorted Round 8 · new words: acid
  - bank: Which of the following alcohols will form an alkyl chloride and water upon reaction with strong hydrochloric acid the fastest at 100 °C?
  - packet: Which of the following alcohols will form an alkyl chloride and water upon reaction with strong hydrochloric the fastest at 100 °C?

### mit-2026 (2)

- **123115** mit-2026 · Wildcard Round 1 · new words: when
  - bank: Angelina notices that a piece of limestone fizzes weakly when HCl is poured onto it. Identify all of the following three choices that can explain this observation: 1) It contains relatively high levels of silica 2) It has been dolomitized 3) Its surface is rough
  - packet: Angelina notices that a piece of limestone fizzes weakly HCl is poured onto it. Identify all of the following three choices that can explain this observation: 1) It contains relatively high levels of silica 2) It has been dolomitized 3) Its surface is rough
- **123177** mit-2026 · Wildcard Round 2 · new words: where
  - bank: What percent of the repeating decimal 0.2020…, where the 2020 is repeating, is the repeating decimal 0.55…, where the 55 is repeating?
  - packet: What percent of the repeating decimal 0.2020 is the repeating decimal 0.55?

### mit-ms-study-guides (4)

- **96082** mit-ms-study-guides · Math · new words: pyramid, faces
  - bank: How many edges are there in a regular pyramid with 16 faces?
  - packet: How many edges are there in a regular prism with 16 sides?
- **96088** mit-ms-study-guides · Life Science · new words: crosses, heterozygous, both
  - bank: Mendel crosses two pea plants that are heterozygous for both pea color and pea texture. Green color is dominant to yellow, and round texture is dominant to wrinkled. What proportion of the offspring will have yellow round peas?
  - packet: Mendel wants to run a dihybrid cross on pea plants! He is looking at the phenotypes of two traits: pea color and pea texture. Assume that the green color is dominant to the yellow color and the round texture is dominant to a wrinkly texture. What is the proportion of offspring that will have yellow round peas?
- **96091** mit-ms-study-guides · Life Science · new words: bases
  - bank: Which of the following bases does not occur in RNA?
  - packet: Which of the following base pairs does not occur in RNA sequences?
- **96095** mit-ms-study-guides · Life Science · new words: response
  - bank: What is the name of the response plants have to the relative lengths of light and darkness?
  - packet: What is the name of the reaction plants have to the relative lengths of lightness and darkness?

### mosfet-2 (1)

- **44304** mosfet-2 · Round 6 · new words: correctly, plays, one, pair, expected, number
  - bank: Shripriya is playing a new version of Science Bowl. She has a 80% chance to get each tossup, which awards 6 points. If she gets the tossup, she receives a bonus that awards 18 points, which she has a 50% chance to answer correctly. If Shripriya plays one pair, what is the expected number of points she will receive?
  - packet: Shripriya is playing a new version of Science Bowl. She has a 80% chance to get each tossup, which awards 6 points. If she gets the tossup, she receives a

### ncb-fall-2026 (3)

- **87795** ncb-fall-2026 · RR2 · new words: nmr
  - bank: By name or number, identify all of the following 3 nuclei that are NMR-active: 1) Oxygen-18; 2) Fluorine-19; 3) Phosphorus-31
  - packet: By name or number, identify all of the following 3 nuclei that are IR-active: 1) Oxygen-18; 2) Fluorine-19; 3) Phosphorus-31
- **87826** ncb-fall-2026 · RR3 · new words: atom
  - bank: What name is given the amount of energy necessary to remove an electron from a gas phase atom?
  - packet: What name is given the amount of energy necessary to remove an electron from a gas phase electron?
- **87850** ncb-fall-2026 · RR4 · new words: electron
  - bank: What is the name of the amount of energy required to eject an electron from a metal?
  - packet: What is the name of the amount of energy required to eject a photon from a metal?

### nsb-nationals-2005 (1)

- **89786** nsb-nationals-2005 · Round 17 · new words: second
  - bank: Assuming g = 10 meters per second squared, if a pulley is used to lift a 1 Kg weight 2 meters high, how much work in SI units was expended to overcome friction if 20 newtons of effort was used?
  - packet: Assuming g = 10 meters per/sec2, if a pulley is used to lift a 1 Kg weight 2 meters high, how much work in SI units was expended to overcome friction if 20 newtons of effort was used?

### nsb-regionals-2002-b (10)

- **88432** nsb-regionals-2002-b · Round 5 · new words: fossils
  - bank: Fossils are most commonly found in what general type of rock?
  - packet: Fossil are most commonly found in what general type of rock?
- **88551** nsb-regionals-2002-b · Round 8 · new words: megabits
  - bank: What is the name for the high-speed serial bus developed by Apple and Texas Instruments that allows for the connection of multiple devices, supports hot-swapping, and transfers data at rates of up to 400 megabits per second:
  - packet: What is the name for the high-speed serial bus developed by Apple and Texas Instruments that allows for the connection of multiple devices, supports hot-swapping, and transfers data at rates of up to 400 million bytes per second:
- **88575** nsb-regionals-2002-b · Round 8 · new words: expression
  - bank: Simplify the following expression: √(9x + 9) − √(4x + 4)
  - packet: Simplify the following equation: 4 4 9 9 + − + x x
- **88620** nsb-regionals-2002-b · Round 9 · new words: four, visible, lines
  - bank: In 1885, Johann Balmer derived the formula for the four visible spectral lines of what element?
  - packet: In 1885, Johann Balmer derived the formula for the 4 spectral line of what element?
- **88686** nsb-regionals-2002-b · Round 11 · new words: known
  - bank: Hydrocarbons that contain a carbon-carbon double bond are generally known as what:
  - packet: Hydrocarbons that contain a carbon-carbon double bond are generally know as what:
- **88739** nsb-regionals-2002-b · Round 12 · new words: boltzmann
  - bank: The Stefan-Boltzmann Law states that the energy emitted from a black body varies with what power of the temperature?
  - packet: The Stefan-Boltzman Law states that the energy emitted from a black body varies with what power of the temperature?
- **88938** nsb-regionals-2002-b · Round 16 · new words: known
  - bank: In the soil profile, which horizon is known as the zone of accumulation:
  - packet: In the soil profile, which horizon is know as the zone of accumulation:
- **88948** nsb-regionals-2002-b · Round 16 · new words: rutherford
  - bank: Which two elements did Rutherford primarily produce when he bombarded N-14 with alpha particles in the first artificial transmutation of atoms?
  - packet: Which two elements did Chadwick primarily produce when he bombarded N-14 with alpha particles in the first artificial transmutation of atoms?
- **89021** nsb-regionals-2002-b · Round 17 · new words: aldehyde
  - bank: A monosaccharide unit containing a ketone functional group is to a ketose as a monosaccharide unit containing an aldehyde functional group is to what?
  - packet: A monosaccharide unit containing a ketone functional group is to a ketose as a monosaccharide unit containing a glucose is to what?
- **125633** nsb-regionals-2002-b · Round 6 · new words: fully, synthetic
  - bank: Which of the following was the first fully synthetic polymer?
  - packet: Which of the following polymers is the first man-made polymer:

### nsb-regs (1)

- **85807** nsb-regs · Set 4 · Round 13 · new words: vector
  - bank: Given coordinates A (1,2), B (7,1), C (3,0), and D (4,6), find the angle in degrees between vector AB and vector CD.
  - packet: Given coordinates A (1,2), B (7,1), C (3,0), and D (4,6), find the angle in degrees between \overrightarrowAB and \overrightarrowCD.

### nsi-2023 (1)

- **42368** nsi-2023 · NSI SE 3 · new words: length
  - bank: ANdrey drinks a can of Orange Fanta, oriented vertically, by puncturing a hole on the side of the can near the bottom. At some moment, the Fanta flies out of the hole and travels a distance d before hitting the ground. ANdrey decides, at that moment, to puncture the can again, producing a second hole halfway up the can. At the moment he makes the second hole, what is the new distance that the Fanta from the first hole will travel before hitting the ground? length of the can
  - packet: ANdrey drinks a can of Orange Fanta, oriented vertically, by puncturing a hole on the side of the can near the bottom. At some moment, the Fanta flies out of the hole and travels a distance d before hitting the ground. ANdrey decides, at that moment, to puncture the can again, producing a second hole halfway up the can. At the moment he makes the second hole, what is the new distance that the Fanta from the first hole will travel before hitting the ground?

### question-exchange-2016 (73)

- **95056** question-exchange-2016 · Aug 11 · Clements · new words: disease
  - bank: Von Willebrand disease causes symptoms similar to which of the following conditions?
  - packet: Von Willenbrands causes symptoms similar to which of the following conditions?
- **95061** question-exchange-2016 · Aug 11 · Clements · new words: exhibits
  - bank: Which of the following materials exhibits piezoelectricity?
  - packet: Which of the following materials exhibit piezoelectricity
- **95075** question-exchange-2016 · Aug 11 · Mark Keppel · new words: needed
  - bank: How much heat is needed to heat 10 grams of pure water from 30 degrees Celsius to 40 degrees Celsius?
  - packet: How much heat is produced when heating 10 grams of pure water from 30 degrees Celsius to 40 degrees Celsius?
- **95076** question-exchange-2016 · Aug 11 · Mark Keppel · new words: rotate
  - bank: About how long does it take for the moon to rotate about its axis?
  - packet: About how long does it take for the moon to orbit about its axis?
- **95115** question-exchange-2016 · Aug 11 · Proof · new words: implies
  - bank: Four collisions with differing attributes are held. Which of the following implies that mechanical energy is not conserved?
  - packet: Four collisions with differing attributes are held. Which of the following attributes refers mechanical energy not being conserved?
- **95116** question-exchange-2016 · Aug 11 · Proof · new words: quantities
  - bank: Which of the following thermodynamic quantities is related to the equilibrium constant of a chemical reaction?
  - packet: Which of the following thermodynamics is related to the equilibrium constant of a chemical reaction?
- **95167** question-exchange-2016 · Aug 25 · Clements · new words: topology
  - bank: What famous conjecture in topology was proven by Grigori Perelman?
  - packet: What famous conjecture of differential geometry was proven by Grigori Perelman and whose results helped to form a basis for the general theory of relativity?
- **95168** question-exchange-2016 · Aug 25 · Clements · new words: sides
  - bank: What is the most common theorem used to prove collinearity of points on the sides of a triangle?
  - packet: What is the most common theorem used to prove collinearity of points a triangle?
- **95178** question-exchange-2016 · Aug 25 · Granada Hills · new words: travels
  - bank: Light travels at three hundred million meters per second. In hertz, what is the frequency of light with a wavelength of 600 nanometers?
  - packet: The speed of Blue light is three hundred million meters per second, and it has a wavelength of 600 nanometers.In terms of hertz, what is the frequency of blue light?
- **95201** question-exchange-2016 · Aug 25 · Oxford · new words: called
  - bank: Type of mining process in which a coal seam is relatively close to the surface. The coal seam removed is usually within 200 feet of the surface. What is it called?
  - packet: Type of mining process in which a coal seam is relatively close to the surface. The coal seam removed is usually within 200 feet of the surface.
- **95209** question-exchange-2016 · Aug 25 · Palo Alto · new words: number, becomes, after
  - bank: What is the mass number of the atom that uranium-238 becomes after alpha decay?
  - packet: What is the mass, in amu, of the atom Uranium-238 if it goes through alpha decay?
- **95213** question-exchange-2016 · Aug 25 · Princeton · new words: type, belongs
  - bank: Identify a type of plant that belongs to Sphenopsida.
  - packet: Identify a plant that is a member of division Sphenopsida.
- **95239** question-exchange-2016 · Aug 25 · RM · new words: valence
  - bank: In diatomic nitrogen, how many valence electrons are in antibonding orbitals in the molecular orbital diagram?
  - packet: In diatomic nitrogen, how many electrons are in the anti-bonding orbitals in the molecular orbital diagram?
- **95248** question-exchange-2016 · Aug 25 · WWP South · new words: hypothesis, loses
  - bank: The idea of "Tired Light", the hypothesis that light from distant galaxies loses energy due to collisions with other particles, was an outdated explanation for what discovery?
  - packet: The idea of "Tired Light", which is the phenomenon where light from distant galaxies, would lose energy due to collisions with other particles, was an outdated explanation for what discovery?
- **95249** question-exchange-2016 · Aug 25 · WWP South · new words: orbiting, sun
  - bank: Newtonian physics predicts that a planet orbiting the Sun would travel in an elliptical orbit and the position of this ellipse would undergo precession due to the other planets in the solar system. However, one of the planets in the solar system deviates from the precession that was predicted, and thus disobeys Newtonian physics. Identify this planet.
  - packet: Newtonian physics predicts that a planet going around the solar system would travel in an elliptical orbit and the position of this ellipse would undergo precession due to the other planets in the solar system. However, one of the planets in the solar system deviates from the precession that was predicted, and thus disobeys Newtonian physics. Identify this planet.
- **95265** question-exchange-2016 · Jul 14 · Princeton · new words: solid
  - bank: Given a solid sphere with a mass M and a radius R, what is its moment of inertia?
  - packet: Given a sphere with a mass M and a radius R, what is its moment of inertia?
- **95272** question-exchange-2016 · Jul 14 · Princeton · new words: low
  - bank: Low-mass stars, upon consuming their core hydrogen fuel, undergo rapid expansion during an aptly named "helium flash," when the triple-alpha process of helium fusion initiates after the star’s contraction heats the core to a critical temperature on the order of magnitude of approximately how many kelvin?
  - packet: Most stars, upon consuming their hydrogen fuel, undergo rapid expansion during an aptly named "helium flash," when the triple-alpha process of helium fusion initiates after the star’s contraction heats the core to a critical temperature on the order of magnitude of approximately how many kelvin?
- **95298** question-exchange-2016 · Jul 28 · Princeton · new words: several
  - bank: Several bodies in our solar system have an atmosphere comprised primarily of nitrogen. Name two.
  - packet: Three bodies in our solar system have an atmosphere comprised primarily of nitrogen. Name two.
- **95337** question-exchange-2016 · Jun 16 · WWP North · new words: use
  - bank: Consider a rigid spherical shell of radius 50 cm and mass 10 kg that rolls without slipping down a ramp that makes 45 degrees to the horizontal. The shell rolls 14.14 m before reaching a level surface. What is the angular speed, in radians per second, of the shell measured about its axis of rotation when it hits the level surface? Use g = 9.8 m/s^2.
  - packet: Consider a rigid spherical shell of radius 50 cm and mass 10 kg that rolls without slipping down a ramp that makes 45 degrees to the horizontal. The shell rolls 14.14 m before reaching a level surface. What is the angular speed, in radians per second, of the shell measured about its axis of rotation when it hits the level surface?
- **95344** question-exchange-2016 · Jun 16 · WWP North · new words: during, industrial, revolution, soot, around, did, undergo
  - bank: During the Industrial Revolution, soot from factories darkened the trees around London, the habitats of peppered moths. What type of natural selection did these moths undergo?
  - packet: Recently, clouds of ash from factories have darkened the color of trees in London, the habitats of peppered moths. What type of natural selection will these moths be submit to?
- **95381** question-exchange-2016 · Jun 30 · WWP South · new words: minimum
  - bank: A block is stationary on an inclined plane with an angle of inclination of 30 degrees. Find the minimum coefficient of static friction between the plane and the block. Give an exact answer.
  - packet: A block is stationary on an inclined plane with an angle of inclination of 30 degrees. Find the coefficient of static friction between the plane and the block. Give an exact answer.
- **95383** question-exchange-2016 · Jun 30 · WWP South · new words: near, room
  - bank: Name the four elements that are ferromagnetic at or near room temperature, in increasing order of Curie temperature
  - packet: Name the four ferromagnetic elements in increasing order of Curie Temperatures
- **95387** question-exchange-2016 · Sep 1 · Blair · new words: type
  - bank: What type of glass are most beakers made of?
  - packet: What is the most common glass of which beakers are made out of?
- **95398** question-exchange-2016 · Sep 1 · Centennial · new words: resting, frictionless, floor
  - bank: A mass of 1.0kg is suspended by a thin, light rod, 1.0m in length, over a 3.0kg mass resting on a frictionless floor. A small push topples the system. How far does the 3.0kg mass move, to the nearest hundredth of a meter?
  - packet: A mass of 1.0kg is suspended by a thin, light rod, 1.0m in length, over a 3.0kg mass. A small push topples the system. How far does the 3.0kg mass move, to the nearest hundredth of a meter?
- **95415** question-exchange-2016 · Sep 1 · Mark Keppel · new words: how, far, his, final, position, origin
  - bank: Consider the unit vectors i, j, and k, and the coordinate axes x, y, and z. i corresponds with the x axis, j corresponds with the y axis, and k corresponds with the z axis. If Joe starts at 0i + 0j - 1k and travels -2i + 4j + 5k, how far is his final position from the origin? Assume all vectors are given in meters.
  - packet: Consider the unit vectors i, j, and k, and the coordinate axes x, y, and z. i corresponds with the x axis, j corresponds with the y axis, and k corresponds with the z axis. If Joe starts at 0i + 0j - 1k and travels -2i + 4j + 5k, what is the magnitude of the resultant displacement vector? Assume all vectors are given in meters.
- **95445** question-exchange-2016 · Sep 1 · RM · new words: belong, one, unit
  - bank: How many lattice points belong to one face-centered cubic unit cell?
  - packet: How many lattice points are on face-centered cubic cell?
- **95463** question-exchange-2016 · Sep 15 · Blair · new words: vents, through, plumes, near, south, pole
  - bank: What moon of Saturn has a tidally heated subsurface ocean that vents through plumes near its south pole?
  - packet: What moon of Saturn has a tidally heated subsurface ocean?
- **95486** question-exchange-2016 · Sep 22 · Blair · new words: four
  - bank: Which phylum of fungi is characterized by bearing spores in groups of four on the basidium?
  - packet: Which phylum of fungi is characterized by bearing spores in groups 4 on the basidium?
- **95502** question-exchange-2016 · Sep 8 · Albany · new words: type, human, blood
  - bank: Which type of leukocyte is the most common in human blood?
  - packet: Which of the four leukocytes are the most common?
- **95529** question-exchange-2016 · Sep 8 · Princeton · new words: cause
  - bank: What molecule can cause the splitting of alkenes at their double bond locations, forming an intermediate with a five member ring?
  - packet: What molecule can catalyze the splitting of alkenes at their double bond locations, forming an intermediate with a five member ring?
- **95535** question-exchange-2016 · Sep 8 · Princeton · new words: left, early, universe
  - bank: What term is used to describe the electromagnetic radiation with no discernible source left over from the early universe?
  - packet: What term is used to describe the electromagnetic radiation with no discernible source that provides evidence of redshift?
- **95542** question-exchange-2016 · Sep 8 · RM · new words: mixture
  - bank: What is the name for a mixture that can’t be separated via distillation?
  - packet: What is the name for a compound that can’t be separated via distillation?
- **95547** question-exchange-2016 · Sep 8 · RM · new words: phyla
  - bank: Hydra belong to which of the following phyla?
  - packet: Hydra belong to which of the following phylums?
- **95548** question-exchange-2016 · Sep 8 · RM · new words: straight, joules
  - bank: Joe pushes a box straight up, against gravity, accelerating at 2 m/s^2. If the box has a mass of 10 kg, how much work, in joules, has Joe done in moving the box 20 meters?
  - packet: Joe pushes a box up, against gravity, accelerating at 2 m/s. If the box has a mass of 10 kg, how much work has Joe done in moving the box 20 meters in 5 seconds?
- **95553** question-exchange-2016 · Sep 8 · WWP South · new words: finding
  - bank: What scientist was responsible for finding the charge of an electron?
  - packet: What scientist was responsible for find the charge of an electron?
- **95583** question-exchange-2016 · Stuy Biology · new words: caused
  - bank: Which of these human diseases is not caused by roundworms?
  - packet: Which of these human diseases is not cause by roundworms?
- **95585** question-exchange-2016 · Stuy Biology · new words: developed, first, successful
  - bank: Who developed the first successful polio vaccine?
  - packet: Who invented the polio vaccine?
- **95614** question-exchange-2016 · Stuy Biology · new words: binds
  - bank: What hormone is an antioxidant, binds cadmium and other metals, and is produced to help regulate the circadian cycle for animals?
  - packet: What hormone is an antioxidant, forms cadmium with other metals, and is produced to help regulate the circadian cycle for animals?
- **95615** question-exchange-2016 · Stuy Biology · new words: block, receptors, neurotransmitter
  - bank: Myasthenia gravis is a disease characterized by muscle weakness and fatigue, and is caused when antibodies block the receptors for a neurotransmitter. What is this neurotransmitter?
  - packet: Myasthenia gravis is a disease characterized by muscle weakness and fatigue, and is caused when antibodies inhibit a chemical in the human body. What is this chemical?
- **95616** question-exchange-2016 · Stuy Biology · new words: expected, dihybrid, cross
  - bank: If the recessive allele of gene A is epistatic to gene B, what is the expected phenotypic ratio in the F2 of a dihybrid cross?
  - packet: If the recessive allele of gene A is epistatic to gene B, what is the phenotypic ratio of the two genes?
- **95644** question-exchange-2016 · Stuy Biology · new words: mode, straight, line, movement, use
  - bank: What is the specific name for the mode of straight-line movement that pythons and boas use?
  - packet: What is the specific name for the motion that pythons and boas undergo?
- **95658** question-exchange-2016 · Stuy Chemistry · new words: value, ion, product, constant, water
  - bank: What is the value of Kw, the ion-product constant of water, at 25 °C?
  - packet: What is K sub W?
- **95680** question-exchange-2016 · Stuy Chemistry · new words: following
  - bank: Which of the following is true regarding complex ions?
  - packet: Which of the follow is true regarding complex ions?
- **95692** question-exchange-2016 · Stuy Chemistry · new words: naturally, occurring, halogen
  - bank: What naturally occurring halogen has no stable isotopes?
  - packet: What is the halide with no known stable isotopes?
- **95695** question-exchange-2016 · Stuy Chemistry · new words: acid
  - bank: How does a Bronsted-Lowry acid differ from its conjugate base?
  - packet: How does a Bronsted-Lowry differ from its conjugate base?
- **95702** question-exchange-2016 · Stuy Chemistry · new words: name
  - bank: Name all of the following properties that a superfluid exhibits: 1) extreme surface tension, 2) near-zero viscosity, 3) high electrical conductivity, 4) high thermal conductivity.
  - packet: Superfluidity is a state of matter which exhibits which of the following properties: Extreme surface tension Near-zero viscosity High electrical conductivity High thermal conductivity
- **95704** question-exchange-2016 · Stuy Chemistry · new words: name, following
  - bank: Name all of the following types of fuel cells that mainly use platinum catalysts: 1) PEMFC, 2) PAFC, 3) DMFC, 4) MCFC.
  - packet: Which types of fuel cells mainly use platinum catalysts? PEMFC PAFC DMFC MCFC
- **95713** question-exchange-2016 · Stuy Chemistry · new words: carbonyl
  - bank: What form of hybridization does the carbonyl carbon of a ketone have?
  - packet: Assuming no double or triple bonds in the molecule, what form of hybridization does a ketone carbon have?
- **95767** question-exchange-2016 · Stuy EarthSpace · new words: boundary, between, periods
  - bank: At the boundary between which two geologic periods did the largest number of species of marine and terrestrial organisms die off?
  - packet: During which two two geologic period did the largest number of species of marine and terrestrial organisms die off?
- **95787** question-exchange-2016 · Stuy EarthSpace · new words: about, errai, cephei, closer
  - bank: By about 3000 AD, Errai (Gamma Cephei) will be closer to the north celestial pole than Polaris. What phenomenon is mostly responsible for this?
  - packet: Polaris will be further to the north celestial pole in 3000 AD than Altai. What phenomenon is mostly responsible for this?
- **95827** question-exchange-2016 · Stuy EarthSpace · new words: number
  - bank: What is the name of the paradox that asks why the night sky is dark if the universe is infinite and should contain an infinite number of stars?
  - packet: What is the name of the paradox that asks why the night sky is dark if the universe is infinite and should contain an infinite about of stars?
- **95845** question-exchange-2016 · Stuy EarthSpace · new words: human
  - bank: As of 2016, what is the innermost planet that has an orbital period longer than the average human lifespan?
  - packet: As of 2016, what is the innermost planet that has an orbital period longer than the average lifespan?
- **95849** question-exchange-2016 · Stuy EarthSpace · new words: compositional
  - bank: Order the three compositional types of asteroid (C-type, M-type and S-type) from most common to least common in the asteroid belt.
  - packet: Order these three types of asteroid from most common to least common in the asteroid belt.
- **95855** question-exchange-2016 · Stuy EarthSpace · new words: nasa, left
  - bank: In 2013, NASA announced that Voyager 1 had left the Solar System in August 2012. What boundary did the spacecraft cross to merit this announcement?
  - packet: In August 2012, it was announced that Voyager 1 had exited the Solar System. What boundary did the spacecraft cross to merit this announcement?
- **95867** question-exchange-2016 · Stuy Energy · new words: gasoline
  - bank: In a gasoline internal combustion engine, what is the name of the device that ignites the fuel?
  - packet: In an internal combustion engine, what is the name of the device that ignites the fuel?
- **95868** question-exchange-2016 · Stuy Energy · new words: did
  - bank: As of 2016, from what country did the US import the most coal?
  - packet: From what country does the US import the most coal?
- **95899** question-exchange-2016 · Stuy Math · new words: abel
  - bank: Fermat's Last Theorem conjectures that no three positive integers a,b, and c can satisfy the equation a^n + b^n = c^n for any integer value of n greater than 2. It went unproved for more than 300 years until it was finally proved in 1994 by a mathematician who received the Abel Prize for it in 2016. What is the name of this mathematician?
  - packet: Fermat's Last Theorem conjectures that no three positive integers a,b, and c can satisfy the equation aAn + bAn = cAn for any integer value of n greater than 2. It went unproved for more than 300 years until it was finally proved in 1994 by a mathematician who received a substantial monetary prize only this year. What is the name of this mathematician?
- **95912** question-exchange-2016 · Stuy Math · new words: approximately, percentage
  - bank: To test products, there is a test that identifies 95% of defective products as defective, but also labels 10% of all working products as defective. If 85% of the products made are not defective, approximately what percentage of the products the test labels defective are actually defective?
  - packet: To test products, there is a test that identifies 95% of defective products as defective, but also labels 10% of all working products as defective. If 85% of the products made are not defective, what probability of products the test determines to be defective are actually defective?
- **95924** question-exchange-2016 · Stuy Math · new words: odds, guessing, correctly, never, repeat, guess
  - bank: Given two attempts, what are the odds of guessing a multiple choice question with 5 choices correctly, if you never repeat a guess?
  - packet: Given two attempts, what is the probability in a ratio of getting a multiple choice question correct, if there are 5 choices?
- **95947** question-exchange-2016 · Stuy Math · new words: smallest, integer
  - bank: What is the smallest positive integer with 5 distinct prime factors?
  - packet: What is the first number with 5 distinct prime factors?
- **95953** question-exchange-2016 · Stuy Math · new words: then
  - bank: Which of the following statements concerning prime numbers are true? 1. If a and n are relatively prime then there are infinitely many primes that leave a remainder of a when divided by n. 2. All integers less than p are quadratic residues modulo p 3. There are infinitely many prime numbers
  - packet: Which of the following statements concerning prime numbers are true? 1. If a and n are relatively prime than there are infinitely many primes that leave a remainder of a when divided by n. 2. All integers less than p are quadratic residues modulo p 3. There are infinitely many prime numbers
- **95962** question-exchange-2016 · Stuy Physics · new words: object, maximum, placed, field
  - bank: An object with a magnetic moment of 83 N·m/T experiences what maximum torque, in N·m, when placed in an external magnetic field of 120 teslas?
  - packet: A molecule with a magnetic moment of 83 N*m/T experiences what amount of torque in N*m when subjected to an external magnetic force of 120 teslas?
- **95967** question-exchange-2016 · Stuy Physics · new words: vacuum, significant, figures
  - bank: What is the approximate capacitance, in farads, between two parallel plates of area 10 cm^2 separated by 1 meter in vacuum? Give your answer in scientific notation to two significant figures.
  - packet: Give your answer in scientific notation, in Farads, rounded to the nearest tenth. What is the approximate capacitance between two parallel plates of surface area 10cm squared, separated by a distance of 1 meter?
- **95991** question-exchange-2016 · Stuy Physics · new words: battery
  - bank: Determine the amount of charge stored on either plate of a capacitor of 4 micro Farads when connected across a 12 Volt battery.
  - packet: Determine the amount of charge stored on either plate of a capacitor of 4 micro Farads when connected across a 12 Volt batter.
- **96002** question-exchange-2016 · Stuy Physics · new words: respect, time
  - bank: What is the first derivative of velocity with respect to time?
  - packet: What is the first derivative of velocity?
- **96024** question-exchange-2016 · Stuy Physics · new words: newton
  - bank: What is the torque in newton-meters acting on a disk with radius of 3 meters, mass of 5kg, and rotating with an angular acceleration of 10 rad/s^2?
  - packet: What is the torque in N*m acting on a disk with radius of 3 meters, mass of 5kg, and rotating with an angular acceleration of 10 rad/sA2?
- **96029** question-exchange-2016 · Stuy Physics · new words: stay, equilibrium, relative, bodies
  - bank: What is the name of the five points in a two body system where a small object can stay in equilibrium relative to the two bodies?
  - packet: What is the name of the five points in a two body system where a small object can remain gravitationally stable?
- **96032** question-exchange-2016 · Stuy Physics · new words: real
  - bank: A diverging lens produces an image of a real object that is:
  - packet: A diverging lens produces an image of an object that is:
- **96115** question-exchange-2016 · Aug 11 · Oxford · new words: normal, distribution, approximately
  - bank: In a normal distribution, approximately what percent of data falls within 2 standard deviations of the mean?
  - packet: What percent of statistical data falls within 2 standard deviations of the mean?
- **96122** question-exchange-2016 · Aug 25 · Blair · new words: solar, masses, nearest
  - bank: In solar masses and to the nearest tenth, what is the Chandrasekhar limit?
  - packet: What is the Chandrasekhar Limit to the closest tenth?
- **96153** question-exchange-2016 · Sep 15 · Blair · new words: manganese
  - bank: In Potassium Permanganate (KMnO4) what is the oxidation number of the manganese atom?
  - packet: In Potassium Permanganate (KMnO4) what is the oxidation number of the Magnesium atom?
- **96168** question-exchange-2016 · Sep 8 · RM · new words: alters
  - bank: What is the name for the process that alters rocks due to magma?
  - packet: What is the name for the process that alter metamorphic rocks due to magma?
- **96195** question-exchange-2016 · Stuy Chemistry · new words: described
  - bank: An aqueous solution in which the amount of OH^- ions is greater than that of H^+ ions is described as what?
  - packet: 1)An aqueous solution with amount of of OH- ions is greater than that of H^+ ions is what

### sbl (2)

- **70193** sbl · Round7 · new words: strong
  - bank: A volleyball on Earth and a golf ball on the moon are dropped from rest at the same height. Right before they reach the ground, they have the same kinetic energy. Given that the force of gravity on the moon’s surface is one sixth as strong as the force of gravity on the Earth’s surface, what is the ratio of the momentum of the golf ball to that of the volleyball right before they reach the ground?
  - packet: A golf ball on the moon and a volleyball on Earth are dropped from rest at the same height. Right before they reach the ground, they have the same kinetic energy. Given that the force of gravity on the moon’s surface is one sixth that of Earth’s, what is the ratio of the momentum of the golf ball to that of the volleyball right before they reach the ground?
- **87611** sbl · Comp Finals 1 · new words: image
  - bank: Answer the following three questions concerning the molecule depicted in the image: 1) What group of antibiotics does this molecule represent; 2) This group of antibiotics is characterized by the thiazolidine ring bound to what structural motif indicated by A?; 3) This group of antibiotics interferes with peptidoglycan synthesis by acting as a suicide inactivator of what enzyme?
  - packet: Answer the following three questions concerning the molecule depicted above: 1) What group of antibiotics does this molecule represent; 2) This group of antibiotics is characterized by the thiazolidine ring bound to what structural motif indicated by A?; 3) This group of antibiotics interferes with peptidoglycan synthesis by acting as a suicide inactivator of what enzyme?

### scibowl-com-submissions (29)

- **118667** scibowl-com-submissions · Biology · new words: attributed, lack, vitamin, biotin
  - bank: Which of the following can be attributed to a lack of vitamin B7, Biotin?
  - packet: Which of the following is not caused by a virus:
- **118718** scibowl-com-submissions · Biology · new words: parts, flower, consists, stigma, style, ovary
  - bank: Which of the following parts of the flower consists of the stigma, the style, and the ovary?
  - packet: Which of the following is NOT a metamorphic rock:
- **118913** scibowl-com-submissions · Biology · new words: phylums, characterized, animals, segmented, bodies
  - bank: Which of the following phylums are characterized by animals that have segmented bodies?
  - packet: Which of the following are NOT coterminal angles:
- **119051** scibowl-com-submissions · Chemistry · new words: most, abundant, molecule
  - bank: What is the most abundant molecule on Earth's surface?
  - packet: Water covers what percent of the earth's surface?
- **119171** scibowl-com-submissions · Chemistry · new words: read, standard
  - bank: Eo (read “E standard”) in volts is measured at what concentration, pressure, and temperature, respectively?
  - packet: Eo in volts is measured at what concentration, pressure, and temperature, respectively?
- **119511** scibowl-com-submissions · Chemistry · new words: common, household, substances, base
  - bank: Which of the following common household substances is a base?
  - packet: Which of the following is a nonpolar molecule:
- **119617** scibowl-com-submissions · Physics · new words: true, about, light
  - bank: Which of the following is not true about light?
  - packet: A parsec is equal to which of the following:
- **119824** scibowl-com-submissions · Physics · new words: read
  - bank: A continuous spectrum of X rays is emitted when electrons crash into metal. The radiation produced is called bremsstrahlung (read: brem stra lung), which is German for _____.
  - packet: A continuous spectrum of X rays is emitted when electrons crash into metal. The radiation produced is called bremsstrahlung, which is German for.
- **120152** scibowl-com-submissions · Math · new words: read
  - bank: What is the value of e^(iπ) (READ: e to the I pi)?
  - packet: What is the value of e^(iπ)?
- **120153** scibowl-com-submissions · Math · new words: read, sine, two, three
  - bank: If only using L'Hopital's rule, how many times must it be applied in order to evaluate the limit as x goes to zero of: (x-sin(x))(2x^(-3)) (READ: the quantity x minus sine of x times the quantity two x to the negative three)?
  - packet: If only using L'Hopital's rule, how many times must it be applied in order to evaluate the limit as x goes to zero of: (x-sin(x))(2x^(-3))?
- **120393** scibowl-com-submissions · Math · new words: read, factorial
  - bank: What is the largest n such that 73! (read: 73 factorial) is divisible by 5! raised to the nth power?
  - packet: What is the largest n such that 73! is divisible by 5! raised to the nth power?
- **120547** scibowl-com-submissions · Astronomy · new words: one, uranus, moons
  - bank: Which of the following is not one of Uranus' moons?
  - packet: Which of the following represents the simplest chemical formula:
- **121870** scibowl-com-submissions · Geology · new words: atoll, encloses
  - bank: An atoll encloses which of the following?
  - packet: A parsec is equal to which of the following:
- **125872** scibowl-com-submissions · Biology · new words: suppressor
  - bank: Which of the following is not a gene called a tumor suppressor in cell cycle activity?
  - packet: Which of the following is not a gene called a tumor repressor in cell cycle activity?
- **125944** scibowl-com-submissions · Astronomy · new words: constellation, found
  - bank: A burned-out white dwarf star in the constellation Centaurus was found in 2004 to have crystallized into a giant:
  - packet: A burned out white dwarf star in the Centaurus system has been recently discovered to have crystallized into a giant:
- **125963** scibowl-com-submissions · Astronomy · new words: named, orbits
  - bank: Which of Saturn's named moons orbits closest to the planet?
  - packet: Which of Saturns moons is closest to the planet?
- **125985** scibowl-com-submissions · Earth Science · new words: remember, made, diagonals, regular, pentagon
  - bank: What is the sum of the 5 outermost (the ones farthest from the center) angles in a pentagram? Remember: a pentagram is made up of the 5 diagonals of a regular pentagon.
  - packet: What is the sum of the 5 outermost (the ones farthest from the center) angles in a pentagram?
- **126019** scibowl-com-submissions · General Science · new words: going
  - bank: For all you all-nighters, in 1964, Randy Gardner, a 17-year-old high school student, set a record for going without sleep. How long did he stay awake?
  - packet: For all you all-nighters, in 1965, Randy Gardner, a 17-year-old high school student set the record for the longest period without sleep. How long did he stay awake?
- **126074** scibowl-com-submissions · Earth Science · new words: following
  - bank: If there had been no collision to cause the moon, in which of the following ways would Earth NOT be different?
  - packet: If there had been no collision to cause the moon, in which of the ways would Earth NOT be different?
- **126276** scibowl-com-submissions · General Science · new words: html
  - bank: What does the acronym HTML stand for?
  - packet: What does the acronym SRAM stand for?
- **126282** scibowl-com-submissions · Social Sciences · new words: deep, sea
  - bank: Which type of deep-sea hydrothermal vent is the hottest?
  - packet: Which type of hydrothermal vent is the hottest?
- **126306** scibowl-com-submissions · Social Sciences · new words: british
  - bank: Who published the first map of the Gulf Stream, which was distributed among captains of British mail ships?
  - packet: Who published the first map of the Gulf Stream to be distributed among captains of mail ships in 1777?
- **126337** scibowl-com-submissions · Social Sciences · new words: estimate
  - bank: Which Greek scholar made the first accurate estimate of the circumference of the Earth?
  - packet: Which Greek Scholar first made the first accurate estimation of the circumference of the Earth?
- **126361** scibowl-com-submissions · General Science · new words: networking
  - bank: Referring to computer networking, what does SSL stand for?
  - packet: Referring to computer languages, what does SSL stand for?
- **126498** scibowl-com-submissions · Social Sciences · new words: whose
  - bank: Whose book, Principia, made it possible to understand tides in 1687?
  - packet: Who's book, Principia, made it possible to understand tides in 1687?
- **126503** scibowl-com-submissions · Physical Oceanography · new words: satellites
  - bank: The GOES satellites continuously monitor the position, speed and path of hurricanes. What does GOES stand for?
  - packet: The GOES continuously monitor position, speed and path of hurricanes. What does GOES stand for?
- **126517** scibowl-com-submissions · Geology · new words: processes
  - bank: Sediments laid down by processes that no longer exist at that location are called what?
  - packet: Sediments laid down by process that no longer exist at that location are called what?
- **126530** scibowl-com-submissions · Geography · new words: becomes
  - bank: What percent of oceanic lithosphere becomes ophiolites?
  - packet: What percent of oceanic lithosphere become ophiolites?
- **126541** scibowl-com-submissions · Social Sciences · new words: year
  - bank: Worldwide, the average number of shark related fatalities in humans per year is:
  - packet: Worldwide, the average number of shark related fatalities in humans is:

### scibowldb-hw (84)

- **93110** scibowldb-hw · Astronomy · new words: eyepiece
  - bank: What kind of telescope intercepts light before it reaches the prime focus and is deflected into an eyepiece at the side of the instrument?
  - packet: What kind of telescope intercepts light before it reaches the prime focus and is deflected into an eypeice at the slide of the instrument
- **93112** scibowldb-hw · Astronomy · new words: seen, voyager
  - bank: The "Great Dark Spot" seen by Voyager 2 in 1989 was located on
  - packet: The &quot;Great Dark Spot&quot; is located on
- **93128** scibowldb-hw · Astronomy · new words: lies
  - bank: The Rosette Nebula lies within which constellation?
  - packet: the rosette nebula, is sighted as to be within which constellation?
- **93149** scibowldb-hw · Biology · new words: gas, mosquitoes
  - bank: What gas are mosquitoes attracted to the most?
  - packet: What element are mosquito attracted to the most?
- **93151** scibowldb-hw · Biology · new words: chloroplasts, takes, algae
  - bank: The green sea slug Elysia chlorotica photosynthesizes with chloroplasts it takes from the algae it eats. In what phylum is Elysia chlorotica classified?
  - packet: The Elysia chlorotica, a green sea slug, is the only known animal that eats chlorophyll and photosynthesizes from the chlorophyll it eats. In what phylum is the Elysia chlorotica classified?
- **93199** scibowldb-hw · Energy · new words: when, opened
  - bank: The Thanet offshore wind farm, the world's largest when it opened in 2010, is located in the North Sea off the coast of what country?
  - packet: The world&#39;s largest offshore wind farm at Thanet is located in the North Sea off the coast of what country?
- **93234** scibowldb-hw · Math · new words: factor
  - bank: Factor the following expression as completely as possible: x^3 - y^3
  - packet: Expand and simplify the following expression as completely as possible: `x^3 - y^3`
- **93324** scibowldb-hw · Physics · new words: name, radiation, predicted, lets, them, through
  - bank: What is the name of the radiation black holes are predicted to emit, which lets them evaporate through mass loss?
  - packet: The theory that black holes emit gamma ray bursts and can evaporate from mass loss is called?
- **93335** scibowldb-hw · Physics · new words: superconductors, physicists, developed
  - bank: BCS theory, which explains superconductivity in type-I superconductors, is named after the three physicists who developed it. Who are they?
  - packet: BCS Theory, which explains how superconducting works in a type-I superconductor, is named after the three recognized discoverers of superconductivity. What three people are thus credited?
- **93488** scibowldb-hw · Physics · new words: through
  - bank: An ideal voltage source is connected across a resistor of resistance R, and current flows. If another resistor of resistance R is attached in parallel to the first one, by what factor does the current flowing through the original resistor change?
  - packet: An ideal voltage source is connected across a resistor of resistance R, and current flows. If another resistor of resistance R is attached in parallel to the first one, by what factor does the current flowing the the original resistor change?
- **93489** scibowldb-hw · Physics · new words: equations
  - bank: Which of Maxwell’s equations is directly based on the universal absence of magnetic monopoles?
  - packet: Which of Maxwell’s laws is directly based on the universal absence of magnetic monopoles?
- **93515** scibowldb-hw · Physics · new words: who, balance
  - bank: Who measured the gravitational constant in 1798 using a torsion balance?
  - packet: What astronomer measured the gravitational constant in 1798 using torsion bars?
- **93544** scibowldb-hw · Physics · new words: shined, perfectly, absorbing, body, heat, capacity, how, long, take, blackbody, raise, temperature, celsius
  - bank: A laser emits light at a power of 105 mW. If shined at a perfectly absorbing body with a heat capacity of 1.05 J/K, how long does it take for the blackbody to raise in temperature by 2 degrees Celsius?
  - packet: A laser emits light at a power of 105 m
- **93632** scibowldb-hw · Physics · new words: called
  - bank: This experiment consisted of steadily increasing voltage on a tube filled with low density mercury vapor and observing the current that successfully passed from the cathode to the anode. The experiment showed that at very precise intervals the current drops off, and it was used as evidence to back up the Bohr model of the atom, and earned a Nobel prize for two people in 1925. What is this experiment called?
  - packet: This experiment consisted of steadily increasing voltage on a tube filled with low density mercury vapor and observing the current that successfully passed from the cathode to the anode. The experiment showed that at very precise intervals the current drops off, and it was used as evidence to back up the Bohr model of the atom, and earned a nobel prize for two people in 1925.
- **93680** scibowldb-hw · Physics · new words: battery
  - bank: A non-ideal 12 volt battery is connected to a 116 ohm resistor, and 0.1 amps of current flow. What is the internal resistance of the voltage source?
  - packet: A non-ideal 12 volt batter is connected to a 116 ohm resistor, and 0.1 amps of current flow. What is the internal resistance of the voltage source?
- **93713** scibowldb-hw · Physics · new words: teslas, magnetic
  - bank: A current of 2 Amps is running through a straight wire. Assuming the permeability of free space is 4π × 10^-7 N/A^2, what is the magnitude, in teslas, of the magnetic field a distance of 10 cm away from the wire?
  - packet: A current of 2 Amps is running through a straight wire. Assuming the permeability of free space is 4π * 10-7 N, what is the magnitude of the electric field a distance of 10 cm away from the wire?
- **93725** scibowldb-hw · Physics · new words: who, discovery
  - bank: Who was awarded the first Nobel Prize in Physics, for his discovery of X-rays?
  - packet: He was awarded the first ever Nobel Prize in Physics for his production of the first X-Rays.
- **93757** scibowldb-hw · Physics · new words: called
  - bank: Formally, this is the external work expended per unit of charge to produce an electric potential difference across two open-circuited terminals. What is it called?
  - packet: Formally, this is the external work expended per unit of charge to produce an electric potential difference across two open-circuited terminals.
- **93760** scibowldb-hw · Physics · new words: called
  - bank: This is a term used in fluid dynamics to describe the angle between a reference line on a lifting body and the vector representing the relative motion between the lifting body and the fluid through which it is moving. What is this angle called?
  - packet: This is a term used in fluid dynamics to describe the angle between a reference line on a lifting body and the vector representing the relative motion between the lifting body and the fluid through which it is moving.
- **93761** scibowldb-hw · Physics · new words: they, called
  - bank: This is the general name for any of a number of artificial wings used to produce lift through the atmosphere or other gaseous substances. These objects always have a distinctive aerodynamic cross section. What are they called?
  - packet: This is the general name for any of a number of artificial wings used to produce lift through the atmosphere or other gaseous substances. These objects always have a distinctive aerodynamic cross section.
- **93793** scibowldb-hw · Physics · new words: called
  - bank: This fiber-optic device has found numerous uses in medicine, as it can be inserted into the bronchial tubes, bladder, colon, and other body organs for direct visual examination. What is it called?
  - packet: This fiber-optic device has found numerous uses in medicine, as it can be inserted into the bronchial tubes, bladder, colon, and other body organs for direct visual examination.
- **93808** scibowldb-hw · Physics · new words: charge, ratio
  - bank: The charge-to-mass ratio of the electron was first measured by the same scientist who discovered it. Name this scientist, who won the 1906 Nobel Prize in Physics for his discovery.
  - packet: The mass of the electron was first measured by the same scientist who discovered them. Name this scientist, who won the 1906 Nobel Prize in Physics for his discovery.
- **93898** scibowldb-hw · Physics · new words: boson
  - bank: Which of the following does not match each boson with its theorized supersymmetric partner?
  - packet: Which of the following does not match each lepton with its theorized supersymmetric partner?
- **93903** scibowldb-hw · Physics · new words: described, hero, alexandria, first, century
  - bank: This device, described by Hero of Alexandria in the first century AD, consists of a flask with two twisted protruding tubes. When water in the flask is boiled, the steam exits through the two tubes, creating torque that rotates the flask.
  - packet: This device, invented around 150 BC, consists of a flask with two twisted protruding tubes. When water in the flask is boiled, the steam exits through the two tubes, creating torque that rotates the flask.
- **93912** scibowldb-hw · Physics · new words: name, three
  - bank: Name three baryons.
  - packet: List 3 baryons
- **93929** scibowldb-hw · Physics · new words: who
  - bank: This physicist was the first to successfully estimate the speed of light, using his observations of Io. Who was he?
  - packet: This physicist was the first to successfully estimate the speed of light, using his observations of Io:
- **93930** scibowldb-hw · Physics · new words: who
  - bank: This physicist was the first scientist to measure the speed of light using only terrestrial techniques, namely a rotating wheel and a mirror. Who was he?
  - packet: This physicist was the first scientist to measure the speed of light using only terrestrial techniques, namely a rotating wheel and a mirror:
- **93984** scibowldb-hw · Physics · new words: who
  - bank: Although plasmas were named by Irving Langmuir, they were first identified in 1879 by this scientist, in an eponymous cathode ray tube. Who was he?
  - packet: Although plasmas were named by Irving Langmuir, they were first identified by 1879 by this scientist, in an eponymous cathode ray tube.
- **94026** scibowldb-hw · Physics · new words: involving, who
  - bank: This British physicist demonstrated the equivalence between heat and other forms of energy with an experiment involving a thermal insulator in which water was spun by a paddle connected to weights on a pulley system. Who was he?
  - packet: This British physicist demonstrated the equivalence between heat and other forms of energy with an experiment involved a thermal insulator in which water was spun by a paddle connected to weights on a pulley system.
- **94029** scibowldb-hw · Physics · new words: bohr
  - bank: This principle, formulated by Niels Bohr, states that for atoms with very high quantum numbers, quantum and classical mechanics agree.
  - packet: This principle, formulated by Niels Boh, states that for atoms with very high quantum numbers, quantum and classical mechanics agree.
- **94030** scibowldb-hw · Physics · new words: bohr
  - bank: This principle, also formulated by Niels Bohr, states that the wave and particle models of both radiation and matter balance and cannot exist alone.
  - packet: This principle, also formulated by Niels Boh, states that the wave and particle models of both radiation and matter balance and cannot exist alone.
- **94039** scibowldb-hw · Physics · new words: proton, neutron
  - bank: The 'magic numbers' for proton and neutron numbers are 20, 28, 50, 82, 126, and what two other values less than 10?
  - packet: The 'magic numbers' for atomic number and atomic mass number are 20, 28, 50, 82, 126, and what two other values less than 10?
- **94044** scibowldb-hw · Physics · new words: both, ends, wavelength
  - bank: An organ pipe 6 meters long and open at both ends has a second overtone of what wavelength?
  - packet: An organ pipe 6 meters long has a second overtone of what length?
- **94045** scibowldb-hw · Physics · new words: rate
  - bank: Also called the folding frequency, what is half the sampling rate of a discrete signal processing system?
  - packet: Also called the folding frequency, what is half the sampling capacity of a discrete signal processing system?
- **94124** scibowldb-hw · Physics · new words: greater, than
  - bank: What is the term for the phenomenon in which a ray of light, traveling to a medium of lower index of refraction and whose angle of incidence is greater than the critical angle, is 'refracted' back towards the medium of incidence?
  - packet: What is the term for the phenomenon in which a ray of light, traveling to a medium of lower index of refraction and whose angle of incidence is equal to the critical angle, is 'refracted' back towards the medium of incidence?
- **94199** scibowldb-hw · Physics · new words: developed
  - bank: This model of nuclear structure treats the nucleons as molecules in a drop of liquid which constantly interact and collide. Bohr developed it in the 1930s. What is it?
  - packet: This model of nuclear structure treats the nucleons as molecules in a drop of liquid which constantly interact and collide. It was proposed in 1936 by Bohr.
- **94205** scibowldb-hw · Physics · new words: word, tied
  - bank: Coming from the Greek word meaning 'transformation', this state function quantifies the unavailability of a system's energy to do useful work. In statistical thermodynamics, it is tied to the number of microstates of a system. What is it?
  - packet: Coming from the Greek work meaning 'transformation', this state function measures quantifies the unavailability of a system's energy to do useful work. In statistical thermodynamics, it denotes the number of microstates of a system.
- **94239** scibowldb-hw · Physics · new words: vaporization, must, removed
  - bank: If the heat of vaporization for nitrogen is 2.01 × 10^5 joules per kilogram, how much energy must be removed to convert 3 kg of gaseous nitrogen at its boiling point into liquid nitrogen?
  - packet: If the heat of fusion for nitrogen is 2.01 * 10^5 Joules per kilogram, how much energy is required to convert 3 kg of gaseous nitrogen at its boiling point into liquid nitrogen?
- **94262** scibowldb-hw · Physics · new words: sonoluminescing
  - bank: The addition of a small amount of noble gas to the gas in a sonoluminescing bubble:
  - packet: The addition of a small amount of noble gas to the gas in the bubble:
- **94291** scibowldb-hw · Physics · new words: band, material
  - bank: What is the name for the energy gap between the valence band and the conduction band of a material?
  - packet: What is the name for the energy gap between the valence shell and the conduction shell in a species?
- **94307** scibowldb-hw · Physics · new words: radians, second
  - bank: An RLC circuit contains a resistor of 200 ohms, an inductor of 4 millihenries, and a 10 microfarad capacitor. The circuit is driven by an alternating current with angular frequency 5000 radians per second. Which of the following is true?
  - packet: An RLC circuit contains a resistor of 200 ohms, an inductor of 4 millihenries, and a 10 microfarad capacitor. The circuit is driven by an alternating current with angular frequency 5000 Hz. Which of the following is true?
- **94333** scibowldb-hw · Physics · new words: passing, gravitational
  - bank: The LIGO is designed to detect the very minute physical strains produced by passing gravitational waves. What does LIGO stand for?
  - packet: The LIGO is designed to detect the very minute physical strains that are theorized to be produced by gravity waves. What does LIGO stand for?
- **94344** scibowldb-hw · Physics · new words: diodes
  - bank: Which of the following diodes would you want to use if you want as small a forward voltage drop as possible?
  - packet: Which of the following diode would you want to use if you want as small a forward voltage drop as possible?
- **94377** scibowldb-hw · Physics · new words: lower, second
  - bank: Stimulated emission, which is a key part of laser operation, occurs when a photon of the right wavelength encounters an already excited electron, such that the electron drops to a lower state and releases a second photon. The distinctive part of this process that allows for successful laser operation is that
  - packet: Stimulated emission, which is a key part of laser operation, occurs when a photon of the right wavelength encounters an already excited electron, such that the electron drops down to a ground state and releases two new photons. The distinctive part of this process that allows for successful laser operation is that
- **94400** scibowldb-hw · Physics · new words: width, spectral, line
  - bank: When referring to a graph of flux versus wavelength for a spectrum, FWHM is a measure of the width of a spectral line and stands for what?
  - packet: When referring to a graph of flux versus wavelength for a spectrum, FWHM is a measure of the intensity of a particular wavelength and stands for what?
- **94432** scibowldb-hw · Physics · new words: particles, emitted
  - bank: What two particles are emitted in beta-plus decay?
  - packet: What are the two reactants from Beta Positive decay?
- **94459** scibowldb-hw · Physics · new words: property
  - bank: Some anisotropic crystals such as that of boron nitride or calcite show a distinctive feature when a light ray is passed through them- the light ray decomposes into two different light rays. Such anisotropic materials, known for having multiple indices of refraction, show what property?
  - packet: Some anisotropic crystals such as that of boron nitride or calcite show a distinctive feature when a light ray is passed through them- the light ray decomposes into two different light rays. Such anisotropic materials, known for having multiple indices of refraction, is best described as
- **94462** scibowldb-hw · Physics · new words: taking
  - bank: You throw a ball 30 degrees above the horizontal at 20 m/s. Taking g = 10 m/s^2 and leaving your answer in radical form, how far away does it land on a hill the height of your throw?
  - packet: You throw a ball 30 degrees above the horizontal at 20m/s, how far away, leaving your answer in radical form, does it land on a hill the height of your throw?
- **94480** scibowldb-hw · Physics · new words: take
  - bank: A 10kg box slides from rest down a 10 meter long 30 degree incline (take g = 10 m/s^2). At the bottom of the slope it has speed 8m/s, how much work has friction done on the box?
  - packet: A 10kg box slides from rest down a 10 meter long 30 degree incline. At the bottom of the slope it has speed 8m/s, how much work has friction done on the box?
- **94518** scibowldb-hw · Physics · new words: length
  - bank: What is the force per meter of length between two wires separated by one meter and each carrying 5 amperes of current?
  - packet: What is the force between two wires separated by one meter and each carrying 5 ampères of current?
- **94537** scibowldb-hw · Physics · new words: type, called
  - bank: A scale in which the data is arranged simply by rank and not by relative size or degree of difference between the items measured is said to be this. An example would be the Mohs Hardness Scale, while the Decibel Scale would not be an example. What is this type of scale called?
  - packet: A scale in which the data is arranged simply by rank and not by relative size or degree of difference between the items measured is said to be this. An example would be the Mohs Hardness Scale, while the Decibel Scale would not be an example.
- **94579** scibowldb-hw · Physics · new words: same, voltage
  - bank: Doubling the cross-sectional area of a piece of wire has what effect on the current at the same voltage?
  - packet: Doubling the cross-sectional area of a piece of wire has what effect on the current?
- **94586** scibowldb-hw · Physics · new words: showed, tripled
  - bank: From 1993 to 1995, The United States and the United Kingdom collaborated together to perform a series of tests concerning the nature of iron seeding near the Galapagos Islands. What were these tests, which surprisingly showed that iron seeding tripled phytoplankton production, called?
  - packet: From 1993 to 1995, The United States and the United Kingdom collaborated together to perform a series of tests concerning the nature of iron seeding near the Galapagos Islands. What were these test called, which demonstrated surprisingly that iron seeding increased phytoplankton production threefold.
- **94627** scibowldb-hw · Physics · new words: conductivity, material
  - bank: The conductivity of a wire's material is given in units of:
  - packet: The conductance of a wire is given in units of:
- **94643** scibowldb-hw · Physics · new words: straight
  - bank: A ball is launched into the air with an initial velocity of 7 meters per second. What is the ball’s highest point in the air if it is launched straight up from the ground?
  - packet: A ball is launched into the air with an initial velocity of 7 meters per second. What is the ball’s highest point in the air if is launched from the ground? W) 1.7 meters X) 2.5 meters Y) 4 meters Z) 7 meters
- **94658** scibowldb-hw · Physics · new words: meters
  - bank: What is the tangential velocity of an object that moves in a circle of circumference 40π meters and has a centripetal acceleration of 80 m/s^2?
  - packet: is the tangential velocity of an object that moves in a circle of circumference 40 Pi and has a centripetal acceleration of 80 m/sec2
- **94666** scibowldb-hw · Physics · new words: meters, seconds
  - bank: What is the phase velocity of the wave y = A sin(4πt + 2πx), with x in meters and t in seconds?
  - packet: What is the phase velocity of the wave y=Asin(4π t + 2π t)
- **94673** scibowldb-hw · Physics · new words: voltage
  - bank: A capacitor of 8 microfarads is connected in series with a resistor of 12 kilohms and in parallel with another resistor of 10 kilohms. A 10 V voltage source with no internal resistance is connected to the system. What is the current running through the 10 kilohm resistor after a long time?
  - packet: A capacitor of 8 microfarads is connected in series with a resistor of 12 kilohms and in parallel with another resistor of 10 kilohms. A 10V current source with no internal resistance is connected to the system. What is the current running through the 10 kilohm resistor after a long time?
- **94701** scibowldb-hw · Physics · new words: change
  - bank: The mass of an object is increased by a factor of 4 and its distance from the earth is doubled. By what factor does the escape velocity change?
  - packet: The mass of an object is increased by a factor of 4 and its distance from the earth is doubled. By what factor has the escape velocity increased?
- **94715** scibowldb-hw · Physics · new words: medium
  - bank: What is the name for the ratio of a source’s speed to the speed of the waves in the medium?
  - packet: What is the name for the ratio of a wave’s speed over its source’s speed?
- **94718** scibowldb-hw · Physics · new words: how, many, meters
  - bank: The maximum height of a projectile with an initial speed of 20.0m/s and a launch angle of 30.0 degrees is how many meters?
  - packet: The maximum height of a projectile with an initial speed of 20.0m/s and a launch angle of 30.0 degrees is?m
- **94721** scibowldb-hw · Physics · new words: significant, figures
  - bank: If a 0.44m long guitar string is tuned to an A note at 440Hz above middle C, what is the wavelength in cm of the fundamental, to 2 significant figures?
  - packet: If a 0.44m long guitar string is tuned to an A note at 440Hz above middle C, what is the wavelength in cm of the fundemental in cm (2 sig fig)
- **94738** scibowldb-hw · Physics · new words: secondary
  - bank: Which principle states that all points on a wave front are taken as point sources for the production of spherical secondary waves?
  - packet: Which principle states that all points on a wave front are taken as point sources for the production of spherical second waves?
- **94741** scibowldb-hw · Physics · new words: far
  - bank: Which type of optical aberration results from the fact that the focal points of light rays far from the principal axis of a spherical lens are different from the focal points of rays with the same wavelength passing near the axis?
  - packet: Which type of optical aberration results from the fact that the focal points of light rays from the principal axis of a spherical lens are different from the focal points of rays with the same wavelength passing near the axis?
- **94750** scibowldb-hw · Physics · new words: layers, metal
  - bank: The Leyden jar consisted of two conducting layers, usually metal foil, separated by glass or plastic. What is the glass or plastic insulator called?
  - packet: The Leydon jar consisted of two conducting plates, usually aluminum foil, separated by glass or plastic. What is the glass or plastic insulator called?
- **94758** scibowldb-hw · Physics · new words: conservation, under, transformation
  - bank: Electric charge, lepton number, hypercharge, weak hypercharge, flavor, and color conservation all stem from invariance under what type of transformation?
  - packet: Electric charge, lepton number, hypercharge, weak hypercharge, flavor, and color conversion all stem from invariance of what type of transfrom
- **94764** scibowldb-hw · Physics · new words: pound, significant, figures
  - bank: What is the potential energy of a 20-pound mass 2 km above the ground, to 2 significant figures?
  - packet: is the potential energy of a 20lb mass 2Km above the ground? (2 sig fig)
- **94766** scibowldb-hw · Physics · new words: acceleration, due
  - bank: An ideal pendulum of length 500 cm on a planet has a period of 2π seconds. What is the acceleration due to gravity on the planet?
  - packet: an ideal pendulum of length 500cm is on a planet with a period of 2Pi seconds. What is the force of gravity on the planet?
- **94787** scibowldb-hw · Physics · new words: teslas
  - bank: A circular loop of wire with a resistance of 1 ohm and a radius of 5 meters is placed in a perpendicular magnetic field changing in time. If the magnetic field in teslas is B(t) = 10t, then what is the induced current in the wire?
  - packet: A circular loop of wire with a resistance of 1 ohm and a radius of 5 meters is placed in a perpendicular magnetic field changing in time. If the magnetic field is M(t) = 10t, then what is the induced current in the wire?
- **94811** scibowldb-hw · Physics · new words: inertial
  - bank: What is the name given to the ratio of inertial forces to viscous forces that is used to determine whether a flow will be laminar or turbulent?
  - packet: What is the name given to the ratio of internal forces to viscous forces that is used to determine whether a flow will be laminar or turbulent
- **94829** scibowldb-hw · Physics · new words: sequence
  - bank: If U-234 undergoes the decay sequence alpha, alpha, beta, alpha, beta, beta, alpha, what will be the atomic number and mass number of the daughter?
  - packet: If U 234 under goes the following decay scheme, what will be the atom number and atomic mass of the daughter? Alpha-alpha-beta-alpha beta-beta-alpha
- **94836** scibowldb-hw · Physics · new words: scatters, off, leaves
  - bank: A high-energy photon scatters off an electron and leaves in a new direction with a slightly different wavelength. What is this difference in wavelength called?
  - packet: A high-energy photon collides with an electron and is absorbed. The electron then emits a photon in a new direction with a slightly different wavelength. What is this difference in wavelength called?
- **94837** scibowldb-hw · Physics · new words: scattered
  - bank: In the low-energy limit of Compton Scattering, if a 500 nm photon is scattered by an electron, approximately what wavelength will the scattered photon have?
  - packet: In the low-energy limit of Compton Scattering, if a 500 nm photon is absorbed by an electron approximately what wavelength photon will be emitted?
- **94855** scibowldb-hw · Physics · new words: vacuum
  - bank: Which of the following colors on the light spectrum move faster than green light in a vacuum? I. Red II. Blue III. Violet IV. Yellow
  - packet: Which of the following colors on the light spectrum move faster than green light? I. Red II. Blue III. Violet IV. Yellow
- **94861** scibowldb-hw · Physics · new words: when, placed, water
  - bank: An object has a density of 0.50Kg/m^3 and a mass of 10.0Kg . Assuming g=10.0m/s^2 What is the buoyant force in newtons when it is placed in water?
  - packet: An object has a density of 0.50Kg/m^3 and a mass of 10.0Kg. Assuming g=10.0m/s^2 What is the bouyant force in Newtons?
- **94862** scibowldb-hw · Physics · new words: water
  - bank: If a balloon is inflated to the size of two cubic meters on the surface of a lake, what volume will the balloon be at a depth of 99 feet of water?
  - packet: If a balloon is inflated to the size of two cubic meters on the surface of a lake, what volume will the balloon be at a depth of 99 feet?
- **94907** scibowldb-hw · Physics · new words: depend, choice, origin
  - bank: The electric dipole moment does not depend on the choice of origin if what condition is met?
  - packet: The electric dipole moment is the same in every reference frame if what condition is met?
- **94919** scibowldb-hw · Physics · new words: mass
  - bank: A block with a mass of 1 kilogram is speeding up while traveling in a circular trajectory with radius 1 meter. At a certain time, the particle is traveling at 4 meters per second and experiences a net force of 20 Newtons. What is the particle’s tangential acceleration at this time?
  - packet: A block weighing 1 kilogram is speeding up while traveling in a circular trajectory with radius 1 meter. At a certain time, the particle is traveling at 4 meters per second and experiences a net force of 20 Newtons. What is the particle’s tangential acceleration at this time?
- **94952** scibowldb-hw · Physics · new words: region, only, remain
  - bank: In electromagnetic radiation theory, what is the term for the region where only the fields that survive at large distances from the source remain?
  - packet: In electromagnetic radiation theory, what is the term for the place where fields that survive at large distances from the source?
- **94976** scibowldb-hw · Physics · new words: name
  - bank: What name for thermionic emission specifically refers to the boiling of electrons off of a hot cathode into a vacuum?
  - packet: Which thermionic emission specifically refers to the boiling of electrons off of a hot cathode into a vacuum?
- **94986** scibowldb-hw · Physics · new words: cloud
  - bank: In 1932 Anderson used a cloud chamber to detect which particle?
  - packet: In 1932 Anderson used the bubble chamber to detect which particle?.
- **94993** scibowldb-hw · Physics · new words: large, perchloroethylene, cleaning, fluid
  - bank: In the 1960s, Raymond Davis Jr. devised a way to count these particles, especially those produced by solar fusion, using a large tank of perchloroethylene, a cleaning fluid. What were these particles?
  - packet: In the 1960s, Raymond Davis Jr. devised a way to count these particles, especially those produced by solar fusion, using barrels and tanks of carbon tetrachloride. What were these particles?
- **96272** scibowldb-hw · Astronomy · new words: russell
  - bank: The Hertzsprung-Russell Diagram of stars DIRECTLY compares what TWO of the following properties of stars?
  - packet: The Hertzsprung-Russel Diagram of stars DIRECTL Y) compares what TWO of the following properties of stars?
- **96402** scibowldb-hw · Physics · new words: wavelength
  - bank: A 2.5 m long organ pipe is open at one end and closed at the other. Its fundamental tone has a wavelength of
  - packet: A 2.5m long organ pipe is open at one end and closed at the other. Its fundemental tone has a frequency of

### science-bowl-subject-sets-1991-93 (136)

- **89826** science-bowl-subject-sets-1991-93 · Astronomy · 1991 · new words: russell, size, temperature, luminosity, density
  - bank: The Hertzsprung-Russell Diagram of stars DIRECTLY compares what TWO of the following properties of stars: size, temperature, luminosity, density?
  - packet: The Hertzsprung-Russel Diagram of stars DIRECTLY compares what TWO of the following properties of stars?
- **89852** science-bowl-subject-sets-1991-93 · Astronomy · 1991 · new words: eight, six
  - bank: Of the eight planets, six have one or more natural satellites. Name the only two moonless planets.
  - packet: Of the nine known planets, seven have one or more natural satellites. Name the only two moonless planets.
- **89870** science-bowl-subject-sets-1991-93 · Astronomy · 1991 · new words: statements, both, saturn, jupiter
  - bank: Which of the following statements is true for BOTH Saturn and Jupiter?
  - packet: Which of the following is true for ORION? Orion is:
- **89871** science-bowl-subject-sets-1991-93 · Astronomy · 1991 · new words: true, orion
  - bank: Which of the following is true for ORION? Orion is:
  - packet: Which of the following men wrote the book "On the Revolutions of the Heavenly Spheres"?
- **89879** science-bowl-subject-sets-1991-93 · Astronomy · 1991 · new words: ascension, right, altitude, declination, polar, angle
  - bank: Whereas latitude and longitude are the coordinates of places on earth, the coordinates used for star locations are which TWO of the following: ascension, right ascension, altitude, declination, polar angle?
  - packet: Whereas latitude and longitude are the coordinates of places on earth, the coordinates used for star locations are two of the following, choose two.
- **90086** science-bowl-subject-sets-1991-93 · Astronomy · 1993 · new words: largest
  - bank: The largest moon of Pluto is named after the boatman of Greek mythology who ferries the dead across the River Styx. Its name is
  - packet: The solitary moon of Pluto is named after the boatman of Greek mythology who ferries the dead across the River Styx. Its name is
- **90103** science-bowl-subject-sets-1991-93 · Biology · 1991 · new words: describe
  - bank: In studies of the human body, what is used to describe a blood-filled sac formed by an outpouching in an arterial or venous wall?
  - packet: Is studies of the human body, what is used to describ a blood-filled sac formed by an outpouching in an arterial or venous wall?
- **90108** science-bowl-subject-sets-1991-93 · Biology · 1991 · new words: various
  - bank: For convenience, living things are placed into various groups. The taxonomic breakdown of living things consists of the following categories: Family, Class, Genus, Phylum, Order, Kingdom and Species Give the order of these terms from least specific to most specific.
  - packet: For convenience, living things are placed into variou groups. The taxonomic breakdown of living things consists of the following categories: Family, Class, Genus, Phylum, Order, Kingdom and Species Give the order of these terms from least specific to most specific.
- **90126** science-bowl-subject-sets-1991-93 · Biology · 1991 · new words: found, blood
  - bank: Which of the following is not found in blood?
  - packet: Which of the following is not an arachnid? a) lobster b) scorpion c) black widow spider d) tick
- **90127** science-bowl-subject-sets-1991-93 · Biology · 1991 · new words: only
  - bank: Proof that plants can grow and reproduce using only inorganic nutrients comes from the study of:
  - packet: Proof that plants can grow and reproduce using onl inorganic nutrients comes from the study of: a) phototrophic nutrition b) mycorrhiza c) hydroponics d) humus
- **90130** science-bowl-subject-sets-1991-93 · Biology · 1991 · new words: eradicated
  - bank: Which of the following diseases has been eradicated from the world?
  - packet: Which of the following diseases has been eradicate from the world? a) cholera b) smallpox c) diphtheria d) poliomyelitis
- **90154** science-bowl-subject-sets-1991-93 · Biology · 1991 · new words: intercellular
  - bank: On a dry day, water diffuses out of the intercellular spaces of the leaf through what part of the leaf?
  - packet: On a dry day, water diffuses out of the intercellula spaces of the leaf through what part of the leaf?
- **90163** science-bowl-subject-sets-1991-93 · Biology · 1991 · new words: type
  - bank: Which type of muscle is under involuntary control: striated, smooth, or skeletal?
  - packet: The muscle which is under involuntary control is: a) striated b) smooth c) skeletal
- **90187** science-bowl-subject-sets-1991-93 · Biology · 1991 · new words: two
  - bank: The process of nuclear reorganization in protozoa in which the nucleus divides, each half undergoes a maturation, and the two persisting functional nuclei reunite is known as:
  - packet: The process of nuclear reorganization in protozoa in which the nucleus divides, each half undergoes a maturation, and the tw persisting functional nuclei reunite is known as: a) autogamy b) autolysis c) autoregression d) autotomy
- **90204** science-bowl-subject-sets-1991-93 · Biology · 1991 · new words: human
  - bank: What is the primary function of the platelets in human blood?
  - packet: What is the primary function of the platelets in huma blood?
- **90244** science-bowl-subject-sets-1991-93 · Biology · 1991 · new words: meiosis
  - bank: The number of mature gametes resulting from meiosis in the female is:
  - packet: The number of mature gametes resulting from meiosi in the female is: a) 1 b) 2 c) 3 d) 4
- **90295** science-bowl-subject-sets-1991-93 · Biology · 1991 · new words: storage
  - bank: The polysaccharide which is the primary energy storage material in plants is:
  - packet: The polysaccharide which is the primary energy storag material in plants is:
- **90308** science-bowl-subject-sets-1991-93 · Biology · 1991 · new words: toward
  - bank: The random movement of particles in solution toward a uniform distribution is termed:
  - packet: The random movement of particles in solution towar a uniform distribution is termed: a) osmosis b) repulsion c) diffusion d) facilitated diffusion
- **90315** science-bowl-subject-sets-1991-93 · Biology · 1991 · new words: endoplasmic
  - bank: The difference between smooth and rough endoplasmic reticulum is the lack of:
  - packet: The difference between smooth and rough endoplasmi reticulum is the lack of: a) ATP b) proteins c) ribosomes d) peroxisomes
- **90327** science-bowl-subject-sets-1991-93 · Biology · 1991 · new words: four
  - bank: A codon consists of three nucleotides. There are four possible nucleotides, each of which has an equal probability of being in any one of the three spots. How many possible codons exist?
  - packet: A codon consists of three nucleotides. There are fou possible nucleotides, each of which has an equal probability of being in any one of the three spots. How many possible codons exist?
- **90383** science-bowl-subject-sets-1991-93 · Biology · 1992 · new words: signals
  - bank: Hormones which function in sending chemical signals between two or more individuals are known as what?
  - packet: Hormones which function in sending chemical signal between two or more individuals are known as: a) leucomones b) pheromones (pron: fair-oh-moans) c) comones
- **90390** science-bowl-subject-sets-1991-93 · Biology · 1992 · new words: plant
  - bank: What is the carbohydrate which forms the wall of plant cells?
  - packet: What is the carbohydrate which forms the wall of plan cells?
- **90391** science-bowl-subject-sets-1991-93 · Biology · 1992 · new words: gives
  - bank: In a plant, what layer of persistently meristematic tissue gives rise to secondary tissues, resulting in growth in diameter?
  - packet: In a plant, the layer of persistently meristematic tissue, giving rise to secondary tissues, resulting in growth in diameter is which of the following? a) bark b) cambium c) capsule
- **90393** science-bowl-subject-sets-1991-93 · Biology · 1992 · new words: used
  - bank: Many plants have two leaves directly across from each other at each node, and a bud in the axil of each leaf. Name the term used in plant studies to describe this leaf arrangement.
  - packet: Many plants have two leaves directly across from each other at each node, and a bud in the axil of each leaf. Name the term use in plant studies to describe this leaf arrangement.
- **90414** science-bowl-subject-sets-1991-93 · Biology · 1992 · new words: purine
  - bank: Which two of the following four bases in DNA are purine bases: adenine, thymine, cytosine, guanine?
  - packet: Which two of the following four bases in DNA are pyrimidine (pron: pie-rim-eh-den) bases? a) cytosine b) thymine c) adenine d) guanine (pron: gwa - neen)
- **90486** science-bowl-subject-sets-1991-93 · Biology · 1992 · new words: units
  - bank: What is the occurrence of two or more hereditary units on the same chromosome called?
  - packet: What is the occurrence of two or more hereditary unit on the same chromosome called?
- **90487** science-bowl-subject-sets-1991-93 · Biology · 1992 · new words: anticodon
  - bank: If the DNA code for leucine is GAT, the tRNA anticodon would be what?
  - packet: If the DNA code for leucine is GAT, the tRNA anticodo would be what?
- **90598** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: copper, solution, evident
  - bank: In a flame test, the presence of copper in a solution is evident by what color flame? Is the flame
  - packet: In a flame test the presence of calcium would cause what color flame?
- **90602** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: following
  - bank: Which of the following halogens does NOT replace the other halogens from their compounds?
  - packet: Excluding Astatine, which halogen does NOT replace the other halogens from their compounds?
- **90603** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: excluding, astatine
  - bank: Excluding Astatine, which halogen does NOT replace the other halogens from their compounds?
  - packet: Which of the following halogens does NOT replace the other halogens from their compounds?
- **90652** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: yields
  - bank: The removal of two hydrogen atoms from an alcohol yields what type of chemical substance?
  - packet: The removal of two hydrogen atoms from an alcohol yie what type of chemical substance?
- **90654** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: amalgams
  - bank: All alloys contain this element if they are amalgams The element is:
  - packet: All alloys contain this element if they are amalga The element is:
- **90656** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: room
  - bank: I will be describing a chemical element. Try to identify it with the fewest number of clues. This element is a halogen which is a liquid at standard conditions. The element volatilizes readily at room temperature to form a reddish vapor which is very irritating to the eyes and flesh. The atomic number of this element is 35 and its chemical symbol is Br. Name this element.
  - packet: I will be describing a chemical element. Try to identify it with the fewest number of clues. This element is a halogen wh is a liquid at standard conditions. The element volatilizes readily at ro temperature to form a reddish vapor which is very irritating to the eyes a flesh. The atomic number of this element is 35 and its chemical symbol is Br. Name this element.
- **90659** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: having
  - bank: A compound which contains two ring structures having one common carbon atom is known as a:
  - packet: A compound which contains two ring structures havi one common carbon atom is known as a:
- **90665** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: decreases
  - bank: In any chemical reaction, a quantity that decreases to a minimum is:
  - packet: In any chemical reaction, a quantity that decrease to a minimum is:
- **90668** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: element
  - bank: In the filling of electron orbitals for the element sulfur, which has 16 electrons, the number of electrons in the 3p orbitals is:
  - packet: In the filling of electron orbitals for the elemen sulfur, which has 16 electrons, the number of electrons in the 3p orbitals is:
- **90669** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: need, produce
  - bank: You have a solution of 5 molar Sodium Phosphate and need to prepare a solution of 500 millimolar Sodium Phosphate. How much water would you add to 100 milliliter of the original 5 molar solution to produce the 500 millimolar solution?
  - packet: You have a solution of 5 molar Sodium Phosphate and n to prepare a solution of 500 millimolar Sodium Phosphate. How much water would you add to 100 milliliter of the original 5 molar solution to produc the 500 millimolar solution?
- **90684** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: greatest
  - bank: Which of the following elements can form the greatest number of covalent bonds?
  - packet: Which of the following elements can form the great number of covalent bonds?
- **90685** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: tetrahedral
  - bank: Which of the following elements forms a tetrahedral structure?
  - packet: Which of the following elements forms a tetrahedra structure?
- **90686** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: two
  - bank: When water and an active metal react, what are the two products that result?
  - packet: When water and an active metal react, what are the tw products that result?
- **90688** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: laxatives
  - bank: What is the active ingredient in many common laxatives that is also an acid-base indicator?
  - packet: What is the active ingredient in many common laxative that is also an acid-base indicator?
- **90695** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: chloride
  - bank: What compound occurs when ammonia and hydrogen chloride are mixed together?
  - packet: What compound occurs when ammonia and hydrogen chlori are mixed together?
- **90706** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: acid
  - bank: What compound is formed when all the hydrogen of an acid has been replaced by a metal?
  - packet: What compound is formed when all the hydrogen of an a has been replaced by a metal?
- **90707** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: heating
  - bank: Glycerine and what other substance are made by heating animal fats or vegetable oils with sodium hydroxide?
  - packet: Glycerine and what other substance are made by heatin animal fats or vegetable oils with sodium hydroxide?
- **90708** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: acid
  - bank: What is the formula for the anhydride of sulfuric acid?
  - packet: What is the formula for the anhydride of sulfuric aci
- **90711** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: through
  - bank: A process in which substances are separated through differences in the rates at which the components migrate is called:
  - packet: A process in which substances are separated throug differences in the rates at which the components migrate is called:
- **90722** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: thought
  - bank: The most abundant element in the universe is thought to be:
  - packet: The most abundant element in the universe is thoug to be:
- **90726** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: diamond
  - bank: The type of crystal lattice exemplified in a diamond is:
  - packet: The type of crystal lattice exemplified in a diamo is:
- **90728** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: hydrate
  - bank: The loss of water of crystallization from a hydrate when exposed to air is termed:
  - packet: The loss of water of crystallization from a hydrat when exposed to air is termed:
- **90730** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: statement
  - bank: "The solubility of a gas in a liquid is directly proportional to the pressure of the gas above the liquid" is a fair statement of:
  - packet: "The solubility of a gas in a liquid is directly proportional to the pressure of the gas above the liquid" is a fair statem of:
- **90767** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: compounds, strongest
  - bank: Which of the following compounds is the strongest acid?
  - packet: Which of the following is NOT an organic acid?
- **90768** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: compounds, strongest
  - bank: Which of the following compounds is the strongest base?
  - packet: Which of the following is NOT a base in DNA?
- **90773** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: alloying, materials, used, manufacture, stainless, steel
  - bank: Which of the following are alloying materials used in the manufacture of stainless steel?
  - packet: Which of the following minerals is a source of iro
- **90775** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: each
  - bank: How many neighboring atoms are in contact with each atom in a monatomic body-centered cubic structure.
  - packet: How many neighboring atoms are in contact with eac atom in a monatomic body-centered cubic structure.
- **90779** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: network
  - bank: Which of the following substances is an ionic network solid?
  - packet: Which of the following substances is an ionic netw solid?
- **90780** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: highest, boiling, point
  - bank: Which of the following compounds has the highest boiling point?
  - packet: Members of which of the following classes of compounds generally produce acidic solutions when dissolved in water?
- **90783** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: effectively
  - bank: An aqueous solution whose concentration effectively matches the concentration of blood is said to be:
  - packet: An aqueous solution whose concentration effectivel matches the concentration of blood is said to be:
- **90789** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: atom
  - bank: Unpaired electrons are present in ground-state atom of:
  - packet: Unpaired electrons are present in ground-state ato of:
- **90791** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: atomic
  - bank: Of the following elements which has the largest atomic radius?
  - packet: Which of the following elements has the largest crystallographic radius?
- **90796** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: linear
  - bank: Which of the following molecules is linear?
  - packet: Which of the following molecules is polar?
- **90799** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: smallest, molar, enthalpy, vaporization
  - bank: Which of the following molecules would have the smallest molar enthalpy of vaporization?
  - packet: Which of the following molecules is linear?
- **90814** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: orange
  - bank: Name the PRINCIPAL cancer-causing agent in Agent Orange?
  - packet: Name the PRINCIPAL cancer-causing agent in Agent Oran
- **90817** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: but
  - bank: Priestley called the gas he prepared "perfect air", but it was later named "oxygen" by whom?
  - packet: Priestley called the gas he prepared "perfect air", b it was later named "oxygen" by whom?
- **90819** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: ferromagnetic
  - bank: Name any two of the four elements that are ferromagnetic at 0°C.
  - packet: Name any two of the four elements that are ferromagne at 0!C.
- **90821** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: disinfectant
  - bank: Chlorine is used in swimming pools as a disinfectant. In its natural, standard state it is a:
  - packet: Chlorine is used in swimming pools as a disinfecta In its natural, standard state it is a:
- **90835** science-bowl-subject-sets-1991-93 · Chemistry · 1992 · new words: acidic
  - bank: Which of the following would be most acidic?
  - packet: Of the following liquids, which is most dense?
- **90945** science-bowl-subject-sets-1991-93 · Chemistry · 1992 · new words: amine, contains, one, functional, groups
  - bank: An amine contains which one of the following functional groups?
  - packet: Of the following, which has units of "Pascal".
- **90978** science-bowl-subject-sets-1991-93 · Chemistry · 1992 · new words: carbon
  - bank: A family of organic compounds containing only carbon and hydrogen and having only single bonds are the:
  - packet: A family of organic compounds containing only carb and hydrogen and having only single bonds are the:
- **90982** science-bowl-subject-sets-1991-93 · Chemistry · 1992 · new words: expected
  - bank: Which of the following substances would be expected to have the highest melting point?
  - packet: Which of the following substances would be expecte to have the highest melting point?
- **90984** science-bowl-subject-sets-1991-93 · Chemistry · 1992 · new words: tritium
  - bank: The three isotopes of hydrogen are protium, tritium and:
  - packet: The three isotopes of hydrogen are protium, tritiu and:
- **91002** science-bowl-subject-sets-1991-93 · Chemistry · 1992 · new words: calcium, nitride
  - bank: What is the formula for Calcium Nitride?
  - packet: What is the formula for the anhydride of sulfuric aci
- **91113** science-bowl-subject-sets-1991-93 · Chemistry · 1993 · new words: system
  - bank: What is the term used for the resistance of a liquid system to flow?
  - packet: What is the term used to describe the resistance of a liquid to flow?
- **91149** science-bowl-subject-sets-1991-93 · Chemistry · 1993 · new words: heaviest, molecules
  - bank: Which is the HEAVIEST of the following molecules:
  - packet: In which of the following is the "octet rule" violated?
- **91191** science-bowl-subject-sets-1991-93 · Chemistry · 1993 · new words: aromatic, hydrocarbon
  - bank: Which of the following is an aromatic hydrocarbon?
  - packet: Which of the following scientists first stated the law of conservation of mass? Was it:
- **91192** science-bowl-subject-sets-1991-93 · Chemistry · 1993 · new words: how
  - bank: In the United States, how is grain alcohol made?
  - packet: In the United States, Grain alcohol is made:
- **91321** science-bowl-subject-sets-1991-93 · Computer Science · 1991 · new words: represent
  - bank: What decimal number does the hexadecimal number 1E represent?
  - packet: What is the decimal number equivalent of the hexadecimal number "AB"?
- **91322** science-bowl-subject-sets-1991-93 · Computer Science · 1991 · new words: binary, representation
  - bank: What is the binary representation of the hexadecimal number C?
  - packet: What decimal number does the hexadecimal number 1E represent?
- **91439** science-bowl-subject-sets-1991-93 · Computer Science · 1992 · new words: operating, system
  - bank: Which of the following is NOT an operating system?
  - packet: Which of the following variable names is NOT a valid variable when writing a FORTRAN program:
- **91504** science-bowl-subject-sets-1991-93 · Computer Science · 1993 · new words: first, used, perform, digital, switching, greatly, improved, dependability, computing, machines
  - bank: The first generation of computers used vacuum tubes to perform digital switching. What electronic device replaced the vacuum tube and greatly improved the dependability of computing machines?
  - packet: Second generation computers replaced vacuum tubes with what electronic device?
- **91564** science-bowl-subject-sets-1991-93 · Computer Science · 1993 · new words: around
  - bank: Around 1970, Pascal inventor Niklaus Wirth designed the language specifically for:
  - packet: In the late 1970's, Pascal inventor Niklaus Wirth designed the language specifically for:
- **91575** science-bowl-subject-sets-1991-93 · Earth Science · 1991 · new words: describe
  - bank: There is a specific term used by geologists to describe rock weathering in which shells or plates are broken away from a rock leaving it rounded in appearance. What is this term?
  - packet: There is a specific term used by geologists to describ rock weathering in which shells or plates are broken away from a rock leaving it rounded in appearance. What is this term?
- **91584** science-bowl-subject-sets-1991-93 · Earth Science · 1991 · new words: carbon, dioxide, nitrogen, water, vapor, oxygen
  - bank: While many different gases are found in the atmosphere, a number do NOT contribute significantly to solar heating of the atmosphere. Which TWO of the following gases do NOT absorb much heat: carbon dioxide, nitrogen, water vapor, oxygen?
  - packet: While many different gases are found in the atmosphere, a number do NOT contribute significantly to solar heating of the atmosphere. Which TWO of the following gases do NOT absorb much heat?
- **91591** science-bowl-subject-sets-1991-93 · Earth Science · 1991 · new words: noted, one, perfect, cleavage
  - bank: Which of the following minerals is noted for its one perfect cleavage?
  - packet: In geological studies, arkose contains which of th following minerals which gives it a reddish color?
- **91593** science-bowl-subject-sets-1991-93 · Earth Science · 1991 · new words: parallel, lines, striations, most, likely, seen, surface
  - bank: Fine parallel lines, or striations, are most likely to be seen on a cleavage surface of which of the following minerals?
  - packet: Which of the following minerals is noted for its one perfect cleavage?
- **91594** science-bowl-subject-sets-1991-93 · Earth Science · 1991 · new words: minerals, silicate
  - bank: Which of the following minerals is NOT a silicate?
  - packet: Which of the following gases is given off in the acid test of a carbonate mineral?
- **91599** science-bowl-subject-sets-1991-93 · Earth Science · 1991 · new words: probably
  - bank: The deposits of loess in the United States probably originated as which of the following?
  - packet: The deposits of loess in the United States probabl originated as which of the following?
- **91603** science-bowl-subject-sets-1991-93 · Earth Science · 1991 · new words: igneous
  - bank: Which of the following is an igneous rock?
  - packet: Which of the following is a metamorphic rock?
- **91605** science-bowl-subject-sets-1991-93 · Earth Science · 1991 · new words: black, sand, hawaiian, islands, composed
  - bank: The black sand of the Hawaiian Islands is composed of which of the following?
  - packet: Which of the following is an igneous rock?
- **91619** science-bowl-subject-sets-1991-93 · Earth Science · 1991 · new words: developed
  - bank: Trade winds are persistent easterly winds developed between:
  - packet: Trade winds are persistent easterly winds develope between:
- **91623** science-bowl-subject-sets-1991-93 · Earth Science · 1991 · new words: adjacent
  - bank: The tectonic plates on which India and the adjacent portion of Asia ride are colliding at a rate of:
  - packet: The tectonic plates on which India and the adjacen portion of Asia ride are colliding at a rate of:
- **91628** science-bowl-subject-sets-1991-93 · Earth Science · 1991 · new words: last
  - bank: The earth's climate has been warming since the last glacial period which ended about how many years ago?
  - packet: The earth's climate has been warming since the las glacial period which ended about how many years ago?
- **91637** science-bowl-subject-sets-1991-93 · Earth Science · 1991 · new words: hematite
  - bank: Hematite is a primary ore of which of the following metals?
  - packet: Sphalerite is a primary ore of which of the following metals?
- **91639** science-bowl-subject-sets-1991-93 · Earth Science · 1991 · new words: sphalerite, following
  - bank: Sphalerite is a primary ore of which of the following metals?
  - packet: Hematite is a primary ore of which of the followin metals?
- **91668** science-bowl-subject-sets-1991-93 · Earth Science · 1991 · new words: called
  - bank: The deep, least productive part of a lake is called the:
  - packet: The deep, least productive part of a lake is calle the:
- **91684** science-bowl-subject-sets-1991-93 · Earth Science · 1992 · new words: appearance
  - bank: A type of lava characterized by a blocky appearance is termed:
  - packet: A type of lava characterized by a blocky appearanc is termed:
- **91696** science-bowl-subject-sets-1991-93 · Earth Science · 1992 · new words: particles
  - bank: In geological studies, a breccia contains particles that have which of the following shapes?
  - packet: In geological studies, a breccia contains particle that have which of the following shapes?
- **91698** science-bowl-subject-sets-1991-93 · Earth Science · 1992 · new words: crystal
  - bank: Most natural minerals can be found in what two crystal systems?
  - packet: Most natural minerals can be found in what two crysta systems?
- **91700** science-bowl-subject-sets-1991-93 · Earth Science · 1992 · new words: easily
  - bank: The streak of a mineral can be obtained most easily by performing which of the following tests?
  - packet: The streak of a mineral can be obtained most easil by performing which of the following tests?
- **91718** science-bowl-subject-sets-1991-93 · Earth Science · 1992 · new words: time
  - bank: Which of the following is the oldest period of time lasting from the beginnings of the earth to approximately 570 million year ago?
  - packet: Which of the following is the oldest period of tim lasting from the beginnings of the earth to approximately 570 million year ago?
- **91733** science-bowl-subject-sets-1991-93 · Earth Science · 1992 · new words: dip
  - bank: In geological studies, a reverse fault having a dip less than 10 degrees is known as which of the following types of faults.
  - packet: In geological studies, a reverse fault having a di less than 10 degrees is known as which of the following types of faults.
- **91737** science-bowl-subject-sets-1991-93 · Earth Science · 1992 · new words: existed
  - bank: What is the name for a distinctive fossil that existed over a relatively large part of the earth during a short time of earth history?
  - packet: What is the name for a distinctive fossil that existe over a relatively large part of the earth during a short time of earth history?
- **91739** science-bowl-subject-sets-1991-93 · Earth Science · 1992 · new words: brea
  - bank: The fossils found in the tar pits of Rancho La Brea in Los Angeles included all of the following EXCEPT one. Which one was absent?
  - packet: The fossils found in the tar pits of Rancho La Bre in Los Angeles included all of the following EXCEPT one. Which one was absent?
- **91749** science-bowl-subject-sets-1991-93 · Earth Science · 1992 · new words: kind
  - bank: Caves are frequently associated with a certain kind of topography that includes sinkholes, disappearing streams and many limestone outcrops. With which of the following topographies are such features related?
  - packet: Caves are frequently associated with a certain kin of topography that includes sinkholes, disappearing streams and many limestone outcrops. With which of the following topographies are such features related?
- **91750** science-bowl-subject-sets-1991-93 · Earth Science · 1992 · new words: following
  - bank: Most cave deposits form from which of the following minerals?
  - packet: Most cave deposits form from which of the followin minerals?
- **91794** science-bowl-subject-sets-1991-93 · Earth Science · 1993 · new words: causes, oblate, spheroid, shape, earth
  - bank: Which of the following causes the oblate spheroid shape of the earth?
  - packet: Which of the following materials is the hardest?
- **91856** science-bowl-subject-sets-1991-93 · General Science · 1991 · new words: name
  - bank: What name is given to wood whose normal cells have been replaced with mineral deposits?
  - packet: What is given to wood whose normal cells have been replaced with mineral deposits?
- **91881** science-bowl-subject-sets-1991-93 · General Science · 1991 · new words: better, known, deadly, poison, prussic, acid
  - bank: What is the better known name for the deadly poison prussic acid?
  - packet: What is another name for the Paleolithic Age?
- **91945** science-bowl-subject-sets-1991-93 · General Science · 1992 · new words: plants
  - bank: The majority of the U.S. electricity generating plants use what thermodynamic cycle?
  - packet: The majority of the U.S. electricity generating plant use what thermodynamic cycle?
- **91991** science-bowl-subject-sets-1991-93 · General Science · 1992 · new words: may
  - bank: In a high-temperature gas-cooled reactor, what gas may be used for a coolant?
  - packet: In a high-temperature gas-cooled reactor, what gas ma be used for a coolant?
- **92202** science-bowl-subject-sets-1991-93 · Mathematics · 1991 · new words: equation
  - bank: A circle with a radius of 2 is defined by the equation x^2 + y^2 - 2y = 3. What are the coordinates in the cartesian coordinate system of the center of this circle?
  - packet: A circle with a radius of 2 is defined by the equatio x2 + y2 - 2y = 3. What are the coordinates in the cartesian coordinate system of the center of this circle?
- **92204** science-bowl-subject-sets-1991-93 · Mathematics · 1991 · new words: school
  - bank: The area bounded by the race track at your high school is a rectangle with semicircles at each end. The radius of the circular parts is 30 yards and the perimeter of the area bounded by the track is 400 yards. Within ten yards, how long is each straight section of the track?
  - packet: The area bounded by the race track at your high schoo is a rectangle with semicircles at each end. The radius of the circular parts is 30 yards and the perimeter of the area bounded by the track is 40 yards. Within ten yards, how long is each straight section of the track?
- **92209** science-bowl-subject-sets-1991-93 · Mathematics · 1991 · new words: surface
  - bank: A student finds that the numerical values for the surface area and the volume of a sphere are equal. What is the radius for this sphere?
  - packet: A student finds that the numerical values for the are and the volume of a sphere are equal. What is the radius for this sphere?
- **92219** science-bowl-subject-sets-1991-93 · Mathematics · 1991 · new words: edges, inches
  - bank: What is the length of the body diagonal of a cube with 1-inch edges, in inches?
  - packet: What is the length of the body diagonal of a cube inch square?
- **92228** science-bowl-subject-sets-1991-93 · Mathematics · 1991 · new words: sequence
  - bank: What is the next term in the following sequence? 0, 2, 6, 12,...
  - packet: What is the next term in the following geometric progression? 0, 2, 6, 12,...
- **92243** science-bowl-subject-sets-1991-93 · Mathematics · 1992 · new words: represented, directrix
  - bank: Using an x-y coordinate axis, a parabola is represented by the equation x^2 = 8y. What is the equation for the directrix of this parabola?
  - packet: Using an x-y coordinate axis, a parabola is given by the equation y = x2. Give the x-y coordinates of the focal point for this parabola.
- **92251** science-bowl-subject-sets-1991-93 · Mathematics · 1992 · new words: cosine, cotangent
  - bank: For what value of the angle "A" is the cosine of A equal to the cotangent of A?
  - packet: For what value of the angle "A" is the cos(A) equal t the sin(A)?
- **92253** science-bowl-subject-sets-1991-93 · Mathematics · 1992 · new words: given
  - bank: Given that log[base 10](2) = .30 and that the log[base 10](3) = .48, what is the log[base 10](6) equal to?
  - packet: What is the log[base 5](1/25) equal to?
- **92280** science-bowl-subject-sets-1991-93 · Mathematics · 1992 · new words: following
  - bank: A third degree polynomial with real coefficients can NOT have which of the following: 3 real roots; 1 real root and 2 complex roots; or 2 real roots and 1 complex root?
  - packet: A third degree polynomial with real coefficients can NOT have: w) 3 real roots x) 1 real root and 2 complex roots y) 2 real roots and 1 complex root
- **92293** science-bowl-subject-sets-1991-93 · Mathematics · 1992 · new words: always
  - bank: The sum of any three consecutive odd numbers is always evenly divisible by which of the following numbers: 2, 3, 4, 5, or 6? Be certain to list all correct answers.
  - packet: The sum of any three consecutive odd numbers is evenly divisible by which of the following numbers? Be certain to list all correct answers.
- **92302** science-bowl-subject-sets-1991-93 · Mathematics · 1992 · new words: certain
  - bank: The ratio of eligible women to men voters in a certain town is 2:3. If 2/3 of the women and 1/2 of the men voted in the last election, what fraction of the people in the town voted?
  - packet: The ratio of eligible women to men voters in a certai town is 2:3. If 2/3 of the women and 1/2 of the men voted in the last election, what fraction of the people in the town voted?
- **92373** science-bowl-subject-sets-1991-93 · Mathematics · 1993 · new words: solutions
  - bank: The solutions to the equation x^2 - 7x + 6 = 0 are:
  - packet: In the complex plane, what are the roots of the equation x2 + 4x + 8 = 0?
- **92412** science-bowl-subject-sets-1991-93 · Mathematics · 1993 · new words: interior
  - bank: What is the area of a parallelogram with sides of 4 meters and 8 meters, and one of its interior angles equal to 30 degrees?
  - packet: What is the area of a parallelogram with sides of 4 meters and 8 meters, and one of its integral angles equal to 30 degrees?
- **92428** science-bowl-subject-sets-1991-93 · Physics · 1991 · new words: boy, throws, vertically, how, long, take, return
  - bank: A boy throws a ball vertically upward with a velocity of 6 meters per second. How long does it take the ball to return to the boy's hand?
  - packet: A ball leaves a girl's hand with an upward velocity of 6 meters per second. What is the maximum height of the ball above the girl's hand?
- **92447** science-bowl-subject-sets-1991-93 · Physics · 1991 · new words: assuming, energy, form, heat, joules, radiated, seconds
  - bank: The potential difference across a 4 ohm resistor is 20 volts. Assuming that all of the energy dissipated by this resistor is in the form of heat, how many joules of heat are radiated in 10 seconds?
  - packet: The constant potential difference across a 2 ohm resistor is 20 volts. How many watts of power are dissipated by this resistor?
- **92453** science-bowl-subject-sets-1991-93 · Physics · 1991 · new words: vectors
  - bank: For a negative point charge, the electric field vectors:
  - packet: The electric field of a point charge varies:
- **92454** science-bowl-subject-sets-1991-93 · Physics · 1991 · new words: infinite, sheet, lines
  - bank: For an infinite sheet of positive charge, the electric field lines:
  - packet: For a negative point charge, the electric field vectors:
- **92478** science-bowl-subject-sets-1991-93 · Physics · 1991 · new words: hertz, velocity
  - bank: The frequency of a wave is 50 Hertz and its wavelength is 25 meters. What is the velocity of this wave?
  - packet: An organ pipe which is open at both ends resonates at its fundamental frequency. Neglecting any end effects, what wavelength is formed by this pipe in this mode of vibration if the pipe is 2 meters long?
- **92578** science-bowl-subject-sets-1991-93 · Physics · 1991 · new words: appears
  - bank: A small cluster of stars appears, after many decades of observation, to be converging toward a common point in the sky. Does the light from these stars show a red Doppler shift, a blue Doppler shift, or no Doppler shift?
  - packet: A small cluster of stars appear, after many decades of observation, to be converging toward a common point in the sky. Does the light from these stars show a: w) red Doppler shift x) blue Doppler shift y) no Doppler shift
- **92696** science-bowl-subject-sets-1991-93 · Physics · 1991 · new words: any, collision, conserved
  - bank: In any collision, which of the following is conserved:
  - packet: The unit of mass in the English system of measure is which of the following?
- **92821** science-bowl-subject-sets-1991-93 · Physics · 1992 · new words: remain
  - bank: A perfectly spherical bubble of air is suspended in a tank of water. A beam of light consisting of parallel rays passes through the bubble. As the light emerges from the opposite side of the bubble, do the light rays diverge, converge, or remain unaffected?
  - packet: A perfectly spherical bubble of air is suspended in a tank of water. A beam of light consisting of parallel rays passes through the bubble. As the light emerges from the opposite side of the bubble the light rays: w) diverge x) converge y) are unaffected
- **92897** science-bowl-subject-sets-1991-93 · Physics · 1992 · new words: copper
  - bank: If copper-64 emits a beta particle, what would the product be?
  - packet: If 64Cu emits a beta particle, what would the product be?
- **92974** science-bowl-subject-sets-1991-93 · Physics · 1992 · new words: never, used, coolant, nuclear, reactors
  - bank: Which of the following is NEVER used as a coolant in nuclear reactors:
  - packet: In any collision, which of the following is conserved:
- **93012** science-bowl-subject-sets-1991-93 · Physics · 1992 · new words: surroundings
  - bank: Processes which occur without the addition or withdrawal of heat from the surroundings are called what?
  - packet: Processes which occur without the addition or withdrawal of heat from the surrounding are called what?
- **93027** science-bowl-subject-sets-1991-93 · Physics · 1993 · new words: body, equilibrium, conditions, must, exist
  - bank: For a body to be in equilibrium, which of the following conditions must exist?
  - packet: A Newton is equal to which of the following?
- **126563** science-bowl-subject-sets-1991-93 · Biology · 1992 · new words: following
  - bank: The virus which causes mononucleosis is which of the following?
  - packet: The virus which causes mononucleosis belongs to which family? a) Cocksackie b) Androvirus c) Epstein-Barr d) Retrovirus
- **126566** science-bowl-subject-sets-1991-93 · Chemistry · 1991 · new words: naturally, occurring
  - bank: Name any five of the six naturally occurring noble gases.
  - packet: Name any five of the six noble gases.

### smh-2026 (5)

- **86361** smh-2026 · Double Elimination 2 · new words: attach
  - bank: Hemidesmosomes are structures shaped similarly to desmosomes that allow epithelial cells to attach to the basal lamina. What transmembrane proteins are responsible for adhering cells to the extracellular matrix this way?
  - packet: Hemidesmosomes are structures shaped similarly to desmosomes that allow epithelial cells to the basal lamina. What transmembrane proteins are responsible for adhering cells to the extracellular matrix this way?
- **86365** smh-2026 · Double Elimination 2 · new words: sum, infinity
  - bank: What is the value of the sum from n = 1 to infinity of 1/(n(n + 2))?
  - packet: What is the value of the expression?
- **86573** smh-2026 · Double Elimination 7 · new words: transpose
  - bank: Consider a matrix A with dimensions 5x3. If A were to be multiplied by its transpose, which of the following would be the dimensions of the resulting matrix?
  - packet: Consider a matrix A with dimensions 5x3. If A were to be multiplied by its transform, which of the following would be the dimensions of the resulting matrix?W) 3x3X) 3x5Y) 5x5Z) Not multiplicable
- **86661** smh-2026 · Round Robin 2 · new words: use, atm, mol
  - bank: The formation of C can be represented by the following equation: 3 A(g) + B(g) → C(g). If the Kc of this reaction is 10 at 300 K, then what is the value of Kp to one significant figure? Use R = 0.0821 L·atm/(mol·K).
  - packet: The formation of a Jake can be represented by the following equation: 3 children(g) + 1 touch(g) --> 1 Jake(g). If the Kc of this reaction is 10 at 300 K, then which of the following is the value of Kp to one significant figure? W) 3 * 10^4 X) 3 * 10^5Y) 9 * 10^6 Z) 6 * 10^7
- **86675** smh-2026 · Double Elimination 7 · new words: metamorphic
  - bank: Which of the following pairs of hormone concentrations would result in a metamorphic molt?
  - packet: Which of the following pairs of hormone concentrations would result in molting?W) High JH, high ecdysteroidX) High JH, low ecdysteroidY)Low JH, high ecdysteroidZ) Low JH, low ecdysteroid

### texas-sci-bowl-invitational-2026 (2)

- **96444** texas-sci-bowl-invitational-2026 · Finals 1 · new words: three
  - bank: A 7-segment display is often used in digital clocks to display time. Assuming that a configuration refers to one of the 128 possible ways to light up the display, answer the following three questions: 1) What digit uses the most segments in this display? 2) How many configurations have a prime number of lit segments? 3) If neither reflections nor rotations are unique, how many distinct configurations exist on the display?
  - packet: Your next bonus is visual. Shown in the image is a 7-segment display, often used in digital clocks to display time. Assuming that a configuration refers to one of the 128 possible ways to light up the display, answer the following questions regarding this image. 1: What digit uses the most segments in this display? 2: How many configurations have a prime number of lit segments? 3: If neither reflections nor rotations are unique, how many distinct configurations exist on the display?
- **96460** texas-sci-bowl-invitational-2026 · Double Elimination 4 · new words: binomial, coefficient, choose
  - bank: What is the largest integer k such that 7^k divides the binomial coefficient (2026 choose 67)?
  - packet: What is the largest integer k such that 7k divides 2026 67 ?

### tjsbt-2025 (2)

- **86983** tjsbt-2025 · double elimination 7 · new words: sum, infinity, choose
  - bank: What is the least constant C such that the sum from k = 1 to infinity of (2k choose k) times C^k diverges?
  - packet: What is the least constant C such that ∑∞ k=1 2k k Ck diverges?
- **86991** tjsbt-2025 · double elimination 6 · new words: infinity
  - bank: Given that the sum from n = 1 to infinity of 1/n^2 equals π^2/6, compute the sum from n = 0 to infinity of 1/(2n + 1)^2.
  - packet: Given that ∑∞ n=1 1 n2 = π2 6, compute the sum ∑∞ n=0 1 (2n+1)2.

### trio-online-math-bowl-2026 (1)

- **85663** trio-online-math-bowl-2026 · DE 6 · new words: choose
  - bank: How many numbers from 1 to 2023 have a nonzero remainder when (n choose 20) is divided by 23?
  - packet: How many numbers from 1 to 2023 have a nonzero remainder when \binomn20 is divided by 23?

### tycho-practice-rounds (2)

- **97649** tycho-practice-rounds · Assorted Questions RR-EarlyDE · new words: true, haber, process
  - bank: Which of the following statements is TRUE regarding the Haber Process?
  - packet: Which of the following statements is FALSE regarding Solar Energy?
- **97654** tycho-practice-rounds · Assorted Questions RR-EarlyDE · new words: solar, energy
  - bank: Which of the following statements is FALSE regarding Solar Energy?
  - packet: Which of the following statements is FALSE regarding cellular metabolism?

## Imported from speriphery.com or isobowl.com with their wording (2)

Questions added from speriphery.com's or isobowl.com's databases. These are the sites' versions of the packet question, not Claude's.

### brooklyn-tech-invitational (1)

- **85451** brooklyn-tech-invitational · RR5d · new words: finally, match, following, three, options, increases, decreases, remains, constant
  - bank: A researcher flies with a pilot to study how temperature changes with altitude. As the plane passes through the troposphere, lower stratosphere, and finally upper stratosphere, match the following three options to how the temperature in each layer changes: 1) Increases; 2) Decreases; 3) Remains Constant.
  - packet: A researcher flies with a pilot to study how temperature changes with altitude. What happens to the temperature in each layer as the plane passes through the troposphere, lower stratosphere, and upper stratosphere, respectively?

### cast (1)

- **73650** cast · Round 1 (1) · new words: acceleration
  - bank: By name or number, identify all of the following 3 quantities of an inertial frame of reference which are necessarily zero: 1) Acceleration 2) Velocity 3) Total Energy
  - packet: By name or number, identify all of the following 3 quantities that are necessarily zero in an inertial frame of reference: 1) Net force; 2) Velocity; 3) Total Energy.

## No packet text to compare; wording changed in this repository (156)

Each step is a commit that changed the question's words (same question, fewer than half its words replaced).

### aves-2 (1)

- **71143** aves-2 · AVES DE 7
  - 2026-09-27 fd9958f Normalize formatting across every question · new words: glycosylase, heterodimer
    - before: Answer the following two questions, using the image of the DNA strand given: 1) A substitution mutation occurs at the boxed position in which cytosine is converted into uracil. If this section of DNA is amplified with PCR, in total, how many of the product strands will have thymine at that position in the sequence after three cycles? 2) Which of the following proteins would be in the DNA repair pathway required to fix this mutation in eukaryotes?
    - after: Answer the following two questions, using the image of the DNA strand given: 1) A substitution mutation occurs at the boxed position in which cytosine is converted into uracil. If this section of DNA is amplified with PCR, in total, how many of the product strands will have thymine at that position in the sequence after three cycles? 2) Which of the following proteins would be in the DNA repair pathway required to fix this mutation in eukaryotes? W) DNA glycosylase X) Spo11 Y) Ku heterodimer Z) Rad51

### bash-2025 (2)

- **47654** bash-2025 · Finals 2
  - 2026-09-27 fd9958f Normalize formatting across every question · new words: notices, intensity, final, directly, correlated, binding, affinity, identify, three, inhibitors, added, likely, increase, competitive, uncompetitive, noncompetitive
    - before: Jason is analyzing if an enzyme and its protein substrate interact in vivo by attaching fluorescent dyes to both proteins and detecting the wavelength of the emitted light after he excites the sample. Answer the following 3 questions about Jason’s experiment. 1) What technique is he employing to analyze the interaction between his samples? 2) If he uses the dyes BV480 and AF488 and performs the technique ideally, peak emission of which of the following wavelengths, in nanometers, would best signify a close interaction between the samples?
    - after: Jason is analyzing if an enzyme and its protein substrate interact in vivo by attaching fluorescent dyes to both proteins and detecting the wavelength of the emitted light after he excites the sample. Answer the following 3 questions about Jason’s experiment. 1) What technique is he employing to analyze the interaction between his samples? 2) If he uses the dyes BV480 and AF488 and performs the technique ideally, peak emission of which of the following wavelengths, in nanometers, would best signify a close interaction between the samples? W) 450 X) 475 Y) 500 Z) 525 3) Jason notices that intensity of the final emission is directly correlated with binding affinity of the enzyme to the substrate. Identify all of the following three types of inhibitors that, when added, would likely increase the emission intensity: 1) Competitive 2) Uncompetitive 3) Noncompetitive
- **73636** bash-2025 · DE3 · imported from speriphery.com/isobowl.com
  - 2026-10-25 4625501 Audit rounds 3-5: key corrections, last repairs, exponent rendering · new words: edwin, studying, reaction, between, sodium, hydroxide, chloromethane, assuming, central, carbon, remains, stationary, attacks, then, significant, figure
    - before: In meters per second, what speed is the chlorine atom ejected?
    - after: Edwin is studying the SN2 reaction between sodium hydroxide and chloromethane. Assuming the central carbon atom remains stationary, if the hydroxide attacks the carbon at 30 meters per second, then to one significant figure, at what speed is the chlorine atom ejected?

### basis-peoria-rounds (2)

- **1517** basis-peoria-rounds · Copy of Copy of NATS—1
  - 2026-11-30 8ebaf43 Full review wave 5 (chunks 61-70): 63 keys corrected, 29 removed to the set lists, 19 text repairs, 786 accepts · new words: danish
    - before: This expression of quantum mechanics was devised between 1925 and 1927 by Niels Bohr and Werner Heisenberg. What is the term for this interpretation, named after the Dutch city in which it was developed?
    - after: This expression of quantum mechanics was devised between 1925 and 1927 by Niels Bohr and Werner Heisenberg. What is the term for this interpretation, named after the Danish city in which it was developed?
- **1596** basis-peoria-rounds · Copy of Copy of NATS—2
  - 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy · new words: erupted, from, until
    - before: Mount Kilauea in Hawaii has been continuously erupting since what year?
    - after: Mount Kilauea in Hawaii erupted continuously from what year until 2018?

### csbl (2)

- **55254** csbl · Round_8 (1)
  - 2026-10-15 b047433 Add isobowl stragglers, repair questions split at the word "answer" · new words: answer, fraction, lowest, terms
    - before: What is the Lorentz factor of a particle moving at 0.8c. Give your
    - after: What is the Lorentz factor of a particle moving at 0.8c. Give your answer as a fraction in lowest terms.
- **55300** csbl · Round_9 (1)
  - 2026-12-01 fe51932 Full review wave 7: chunks 81-90 · new words: light
    - before: What is the observed frequency from a source emitting sound at 300 Hz and moving at 0.5c towards you? Give your answer to two significant figures.
    - after: What is the observed frequency from a source emitting light at 300 Hz and moving at 0.5c towards you? Give your answer to two significant figures.

### dasoni-2 (3)

- **39016** dasoni-2 · DASONI DE 6
  - 2026-11-30 f9e0bdd Full review wave 3 (chunks 41-50): 41 keys corrected, 14 removed to the set lists, 30 text repairs, 261 accepts · new words: closed
    - before: What theorem states that every self-intersecting curve in the two dimensional plane separates the plane into an interior and an exterior?
    - after: What theorem states that every non-self-intersecting closed curve in the two dimensional plane separates the plane into an interior and an exterior?
- **39089** dasoni-2 · DASONI DE 9
  - 2026-11-26 9dc398b Full review, wave 1 (practice, other bowls, first team chunks): agreed fixes · new words: three
    - before: Order the following four asteroid groups by increasing distance of aphelion. 1) Apollo 2) Aten 3) Amor
    - after: Order the following three asteroid groups by increasing distance of aphelion. 1) Apollo 2) Aten 3) Amor
- **39251** dasoni-2 · DASONI RR 2
  - 2026-12-01 fe51932 Full review wave 7: chunks 81-90 · new words: three
    - before: Identify all of the following four particles that satisfy the Pauli exclusion principle: 1) Electron 2) Proton 3) Neutron
    - after: Identify all of the following three particles that satisfy the Pauli exclusion principle: 1) Electron 2) Proton 3) Neutron

### dast1 (1)

- **5642** dast1 · DAST Round 5
  - 2026-10-03 5571700 Restore lost superscripts, rejoin split words, and fix grading/UI items · new words: takes
    - before: A particle of charge 10 coulombs is shot perpendicular into a uniform magnetic field of strength 12 milliteslas. The particle has a mass of 1.25 kilograms and is shot at 48 meters per second. Find the radius of the path, in meters, that the particle ta kes.
    - after: A particle of charge 10 coulombs is shot perpendicular into a uniform magnetic field of strength 12 milliteslas. The particle has a mass of 1.25 kilograms and is shot at 48 meters per second. Find the radius of the path, in meters, that the particle takes.

### dvhs-2025 (1)

- **33180** dvhs-2025 · Round 10 Supplemental
  - 2026-10-20 64ee51d Formatting screen, first half: repair extraction damage · new words: improper, fraction, simplest, form
    - before: Aneeka is making a circuit. She connects 3 2 ohm resistors in series with each other and one 5 ohm resistor in parallel to the first 3 resistors. What is the equivalent resistance of the system?
    - after: Aneeka is making a circuit. She connects 3 2 ohm resistors in series with each other and one 5 ohm resistor in parallel to the first 3 resistors. What is the equivalent resistance of the system as an improper fraction in simplest form?

### esbot-2 (9)

- **7998** esbot-2 · DE11
  - 2026-10-15 1a6d514 Add visual bonuses: 340 questions with images, Visual filter, figure display and lightbox · new words: answer, following, questions, about, this, what, name, type, period, most, likely, identity
    - before: The given diagram is commonly used in inorganic chemistry to show the relative stability of different oxidation states of an element.
    - after: The given diagram is commonly used in inorganic chemistry to show the relative stability of different oxidation states of an element. Answer the following two questions about this diagram: 1) What is the name of this type of diagram? 2) What period 4 element is the most likely identity of element X?
- **8007** esbot-2 · DE11
  - 2026-10-15 1a6d514 Add visual bonuses: 340 questions with images, Visual filter, figure display and lightbox · new words: answer, following, questions, about, according, molecular, orbital, theory, many, nonbonding, there, molecule, what, types, transitions, responsible, fine, structure, peaks, orbitals
    - before: The provided diagram shows the photoelectron spectroscopy results after analyzing water.
    - after: The provided diagram shows the photoelectron spectroscopy results after analyzing water. Answer the following 2 questions about the diagram: 1) According to molecular orbital theory, how many nonbonding electrons are there in a water molecule? 2) What types of electron transitions are responsible for the fine structure peaks in the MO2 and MO3 orbitals?
- **8025** esbot-2 · DE12
  - 2026-10-15 1a6d514 Add visual bonuses: 340 questions with images, Visual filter, figure display and lightbox · new words: answer, following, questions, about, this, which, element, represented, yellow, circles, what, electron, count, crystal, type, magnetism, does, display
    - before: The given diagram shows a unit cell for a compound containing gold and sulfur atoms.
    - after: The given diagram shows a unit cell for a compound containing gold and sulfur atoms. Answer the following 3 questions about this compound: 1) Which element is represented by the yellow circles? 2) What is the d electron count of the gold atoms in this crystal? 3) What type of magnetism does this crystal display?
- **8034** esbot-2 · DE12
  - 2026-10-15 1a6d514 Add visual bonuses: 340 questions with images, Visual filter, figure display and lightbox · new words: answer, following, questions, about, which, harmonic, oscillator, what, ratio, between, energy, ground, state, same, thanush, wishes, decompose, this, into, position, states, name, distribution, eigenfunction, operator
    - before: The given image shows 4 different wavefunctions for a quantum particle.
    - after: The given image shows 4 different wavefunctions for a quantum particle. Answer the following 3 questions about the image: 1) Which of the following 4 wavefunctions is a wavefunction for a quantum harmonic oscillator? 2) What is the ratio between the energy of the quantum harmonic oscillator in part A and the ground state of the same quantum harmonic oscillator? 3) Thanush wishes to decompose this wavefunction into position states. What is the name of the distribution which is the eigenfunction for the position operator?
- **8044** esbot-2 · DE12
  - 2026-10-15 4c003f6 Correct wrong keys found in the public packets; restore 92 truncated stems · new words: answer, following, questions, about, note, that, want, enlarge, image, fine, detail, steelmaking, process, pure, heated, austenite, increase, ability, absorb, what, crystal, system, certain, degrees, celsius, doped, with, until, fully, liquifies, then, cooled, very, slowly, ambient, conditions, nearest, tenth, percent, contents, each, mixture
    - before: Researchers at Johns Hopkins University are using the Linac Coherent Light Source at SLAC national lab to study the properties of carbon steels at extreme pressures and temperatures. Shown is the Iron Carbon binary phase diagram.
    - after: Researchers at Johns Hopkins University are using the Linac Coherent Light Source at SLAC national lab to study the properties of carbon steels at extreme pressures and temperatures. Shown is the Iron Carbon binary phase diagram. Answer the following questions about carbon steel. Note that you may want to enlarge the image to see fine detail. 1) In the steelmaking process, pure iron is heated to the austenite phase to increase its ability to absorb carbon. What is the crystal system of Austenite? 2) In a certain steelmaking process pure iron is heated to 1350 degrees Celsius and doped with carbon until it fully liquifies. It is then cooled very slowly to ambient conditions. To the nearest tenth of a percent, what are the carbon contents of each phase in the final mixture?
- **8075** esbot-2 · DE13
  - 2026-10-15 1a6d514 Add visual bonuses: 340 questions with images, Visual filter, figure display and lightbox · new words: answer, following, questions, about, many, bonding, electrons, letter, identify, most, correct
    - before: The phenalenyl radical is shown on the left, along with four possible molecular orbital diagrams of the conjugated pi system.
    - after: The phenalenyl radical is shown on the left, along with four possible molecular orbital diagrams of the conjugated pi system. Answer the following 2 questions about the phenalenyl radical: 1) How many non-bonding electrons are in the phenalenyl radical? 2) By letter, identify the most correct molecular orbital diagram for the phenalenyl radical
- **8089** esbot-2 · DE13
  - 2026-10-15 1a6d514 Add visual bonuses: 340 questions with images, Visual filter, figure display and lightbox · new words: answer, following, questions, about, this, what, state, matter, region, labeled, does, acronym, stand
    - before: The given diagram shows a phase diagram for the theory of quantum chromodynamics.
    - after: The given diagram shows a phase diagram for the theory of quantum chromodynamics. Answer the following 2 questions about this diagram: 1) What is the state of matter in the region labeled A? 2) What does the acronym CFL stand for?
- **8095** esbot-2 · DE13
  - 2026-10-15 1a6d514 Add visual bonuses: 340 questions with images, Visual filter, figure display and lightbox · new words: answer, following, questions, about, this, what, organ, body, contains, pink, circles, called
    - before: The given image shows a microscopic view of a slice of tissue.
    - after: The given image shows a microscopic view of a slice of tissue. Answer the following 2 questions about this image: 1) What organ of the body contains this tissue? 2) What are the pink circles called?
- **8107** esbot-2 · DE13
  - 2026-10-15 1a6d514 Add visual bonuses: 340 questions with images, Visual filter, figure display and lightbox · new words: sets, match, respectively
    - before: The given image shows three odd functions with a period of 2 and the first 8 coefficients of their sine Fourier series.
    - after: The given image shows three odd functions with a period of 2 and the first 8 coefficients of their sine Fourier series. Which sets of Fourier coefficients match with functions 1, 2, and 3, respectively?

### fall-2023 (1)

- **39929** fall-2023 · Fall Round 11
  - 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools · new words: graves
    - before: Hashimoto's disease is an autoimmune disorder that causes hyperthyroidism. Which of the following mechanisms is the most probable trigger for this condition?
    - after: Graves' disease is an autoimmune disorder that causes hyperthyroidism. Which of the following mechanisms is the most probable trigger for this condition?

### fem-2025 (3)

- **8902** fem-2025 · DE8
  - 2026-10-20 64ee51d Formatting screen, first half: repair extraction damage · new words: answer, following, questions, about, this, identify, techniques, that, study, structure, modifications, undergo, methylation, ubiquitination, phosphorylation, glycosylation
    - before: Advaith uses a cell-free system to synthesize a peptide with sequence MOP-URI.
    - after: Advaith uses a cell-free system to synthesize a peptide with sequence MOP-URI. Answer the following two questions about this peptide: 1) Identify all of the following three NMR techniques that may be used to study the structure of this peptide: 1) ^(77)Se-NMR 2) ^(31)P-NMR 3) ^(33)S-NMR 2) Which of the following modifications can this peptide undergo? W) Methylation X) Ubiquitination Y) Phosphorylation Z) Glycosylation
- **53604** fem-2025 · DE5
  - 2026-09-27 fd9958f Normalize formatting across every question · new words: halite, gypsum, calcite, aragonite
    - before: Order the following four minerals by increasing solubility in ocean water:
    - after: Order the following four minerals by increasing solubility in ocean water: 1) Halite 2) Gypsum 3) Calcite 4) Aragonite
- **86909** fem-2025 · DE8
  - 2026-10-20 64ee51d Formatting screen, first half: repair extraction damage · new words: basketene
    - before: Shown in the image is an intermediate step in the production of bas-ketene, a polycyclic system that can be used as a molecular cage. Answer the following three questions about this reaction: 1) When 1 mole of compound 5 is burned, to two significant figures and at STP, how many liters of water vapor are produced? 2) Under what conditions does the reaction shown take place? 3) How many carbon-13 NMR peaks would compound 4 display?
    - after: Shown in the image is an intermediate step in the production of basketene, a polycyclic system that can be used as a molecular cage. Answer the following three questions about this reaction: 1) When 1 mole of compound 5 is burned, to two significant figures and at STP, how many liters of water vapor are produced? 2) Under what conditions does the reaction shown take place? 3) How many carbon-13 NMR peaks would compound 4 display?

### lexington-biology-bowl-2026 (2)

- **74192** lexington-biology-bowl-2026 · Round 6 · imported from speriphery.com/isobowl.com
  - 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools · new words: three
    - before: Order the following four neural cells in the retina by order of stimulation when a light ray strikes the eye: 1) Photoreceptor 2) Amacrine cell 3) Ganglion cell
    - after: Order the following three neural cells in the retina by order of stimulation when a light ray strikes the eye: 1) Photoreceptor 2) Amacrine cell 3) Ganglion cell
- **74244** lexington-biology-bowl-2026 · Round 7 · imported from speriphery.com/isobowl.com
  - 2026-10-20 b12eeda Formatting audit: fix how questions read on the site · new words: synthesized
    - before: Which of the following classes of products syn- thesized through the arachidonic acid pathway would not have its synthesis affected by the inhibition of cyclooxygenase?
    - after: Which of the following classes of products synthesized through the arachidonic acid pathway would not have its synthesis affected by the inhibition of cyclooxygenase?

### lost-1 (6)

- **11380** lost-1 · LOST Round 12-unlocked
  - 2026-10-15 b1eab6f Add LOST 1 and LOST 2 visual bonuses from their slide decks (64 new, 16 get figures) · new words: answer, following, questions, about, this, identify, both, particle, labelled, respectively, violates, certain, conserved, quantity, what
    - before: Shown on the diagram is the Feynman diagram for a specific process.
    - after: Shown on the diagram is the Feynman diagram for a specific process. Answer the following two questions about this process. 1) Identify both the particle labelled A and the particle labelled B, respectively. 2) The process shown violates a certain conserved quantity. What is this quantity?
- **11393** lost-1 · LOST Round 12-unlocked
  - 2026-10-15 b1eab6f Add LOST 1 and LOST 2 visual bonuses from their slide decks (64 new, 16 get figures) · new words: variable
    - before: Show in the image is the graph of a two-valued function along a certain interval of its domain. The point marked in red is a saddle point of the function. Identify whether each of the following two values, when evaluated at the point marked in red, are positive, negative, or zero. I. The magnitude of the gradient. II. The determinant of the Hessian matrix.
    - after: Shown in the image is the graph of a two-variable function along a certain interval of its domain. The point marked in red is a saddle point of the function. Identify whether each of the following two values, when evaluated at the point marked in red, are positive, negative, or zero: 1) The magnitude of the gradient; 2) The determinant of the Hessian matrix.
- **11411** lost-1 · LOST Round 13-unlocked
  - 2026-10-15 4c003f6 Correct wrong keys found in the public packets; restore 92 truncated stems · new words: answer, following, questions, regarding, this, what, name, carrier, labeled, which, functions, shuttle, both, cyclic, transition, metal, coordinated, within, protein, reduced, form, pair, central, chlorophyll, molecules, photosystem, amongst, powerful, oxidizing, agents, oxidized
    - before: The image depicts linear electron flow during the light reaction of photosynthesis in a rose.
    - after: The image depicts linear electron flow during the light reaction of photosynthesis in a rose. Answer the following two questions regarding this image: I. What is the name of the electron carrier labeled A, which functions to shuttle electrons in both linear and cyclic electron flow and what transition metal is coordinated within the protein? II. What is the name of the reduced form of the pair of central chlorophyll molecules in photosystem II labeled B, which are amongst the most powerful of oxidizing agents in its oxidized?
- **11424** lost-1 · LOST Round 13-unlocked
  - 2026-10-15 4c003f6 Correct wrong keys found in the public packets; restore 92 truncated stems · new words: answer, following, three, questions, what, general, name, this, class, mechanistic, step, represented, transformation, oxidation, state, palladium
    - before: Shown is a catalytic cycle for an organometallic coupling reaction, with the intermediates labelled 1 through 4.
    - after: Shown is a catalytic cycle for an organometallic coupling reaction, with the intermediates labelled 1 through 4. Answer the following three questions: I. What is the general name of this class of coupling reactions? II. What mechanistic step is represented by the transformation of intermediate 3 to 4? III. What is the oxidation state of palladium in intermediate 3?
- **11453** lost-1 · LOST Round 13-unlocked
  - 2026-10-15 4c003f6 Correct wrong keys found in the public packets; restore 92 truncated stems · new words: answer, three, questions, about, material, what, type, represented, here, name, vortices, formed, which, allow, magnetic, field, lines, through, term, that, describes, distance, penetrate, into, surface
    - before: The following drawing depicts the phase diagram of a superconductor.
    - after: The following drawing depicts the phase diagram of a superconductor. Answer the following three questions about the material depicted. I. What type of superconductor is represented here? II. What is the name for the vortices formed in phase A which allow magnetic field lines through? III. In superconductors, what is the term that describes the distance which a magnetic field can penetrate into its surface?
- **69963** lost-1 · LOST Round 4-unlocked
  - 2026-10-20 0c33ed8 Formatting screen, chunks 30-64: repair extraction damage · new words: integral, from
    - before: Evaluate ∫ x√x + 1 dx.
    - after: Evaluate the integral from −1 to 0 of x√(x + 1) dx.

### lost-2 (11)

- **53693** lost-2 · Round 2
  - 2026-10-19 44c219a Repair LOST 2 and the 2026 Texas Invitational from their page images · new words: clahth
    - before: Scientists at Lawrence Livermore National Lab measured the electrical conductivity of clathrates /eighth-rate] on the seafloor to improve geophysical mapping. The scientists focused on studying clathrates containing what hydrocarbon trapped within a crystalline ice structure?
    - after: Scientists at Lawrence Livermore National Lab measured the electrical conductivity of clathrates [clahth-rate] on the seafloor to improve geophysical mapping. The scientists focused on studying clathrates containing what hydrocarbon trapped within a crystalline ice structure?
- **53701** lost-2 · Round 2
  - 2026-10-19 44c219a Repair LOST 2 and the 2026 Texas Invitational from their page images · new words: half
    - before: The energy states of quasiparticles, neutrinos, and all other particles with hal f-integer integer spins follow what type of distribution?
    - after: The energy states of quasiparticles, neutrinos, and all other particles with half-integer integer spins follow what type of distribution?
- **53722** lost-2 · Round 2
  - 2026-10-19 44c219a Repair LOST 2 and the 2026 Texas Invitational from their page images · new words: thirteen
    - before: How many "C signals are observed in the NMR spectrum of 1,2,4,5-tetrapropyl benzene /read name slowly]?
    - after: How many 13C [C-Thirteen] signals are observed in the NMR spectrum of 1,2,4,5-tetrapropyl benzene [read name slowly]?
- **53729** lost-2 · Round 3
  - 2026-10-19 44c219a Repair LOST 2 and the 2026 Texas Invitational from their page images · new words: read, names, slowly
    - before: Identify all of the following three organic molecules that are chiral: \|) 3-methyl \|-hexyne; 2) \|,2-dimethyl\| allene; 3) 2-methyl! pentane /two methyl pent-ay-n].
    - after: Identify all of the following three organic molecules that are chiral: 1) 3-methyl 1-hexyne [three methyl one hex eye-n]; 2) 1,2-dimethyl allene [All-ee-n]; 3) 2-methyl pentane [two methyl pent-ay-n] [read all names slowly].
- **53855** lost-2 · Round 6
  - 2026-10-19 44c219a Repair LOST 2 and the 2026 Texas Invitational from their page images · new words: flux
    - before: Two large circular parallel plate capacitors hold equal and opposite charges. A thin wire is placed in between the plates on their axis and a current flows, Identify all of the following that are true of the energy Mux at the surface of the wire just as the two plates are connected: 1) It is directed out of the wire; 2) It is proportional of the resistivity of the wire; 3) It is independent of the initial charge stored on the capacitor plates.
    - after: Two large circular parallel plate capacitors hold equal and opposite charges. A thin wire is placed in between the plates on their axis and a current flows. Identify all of the following that are true of the energy flux at the surface of the wire just as the two plates are connected: 1) It is directed out of the wire; 2) It is proportional of the resistivity of the wire; 3) It is independent of the initial charge stored on the capacitor plates.
- **53877** lost-2 · Round 6
  - 2026-12-01 fe51932 Full review wave 7: chunks 81-90 · new words: four
    - before: A pentaquark is a hadron containing three quarks and two antiquarks. What is its baryon number?
    - after: A pentaquark is a hadron containing four quarks and one antiquark. What is its baryon number?
- **53971** lost-2 · Round 8
  - 2026-10-19 44c219a Repair LOST 2 and the 2026 Texas Invitational from their page images · new words: flareup
    - before: Scientists at SLAC National Accelerator Laboratory used cryo-EM to image herpes viruses that are able to remain latent and hidden within the golgi body of the cell. They took inspiration from patients who had contracted chicken pox or were experiencing a shingles Marcup which is also caused by a latent virus. What virus is responsible for the juvenile form of chickenpox and later dermatome form of shingles?
    - after: Scientists at SLAC National Accelerator Laboratory used cryo-EM to image herpes viruses that are able to remain latent and hidden within the golgi body of the cell. They took inspiration from patients who had contracted chicken pox or were experiencing a shingles flareup which is also caused by a latent virus. What virus is responsible for the juvenile form of chickenpox and later dermatome form of shingles?
- **53989** lost-2 · Round 9
  - 2026-10-19 44c219a Repair LOST 2 and the 2026 Texas Invitational from their page images · new words: from
    - before: A gas is expanding [rom an initial volume to a final volume at the same temperature, Which sequence of steps will allow the gas to perform the most work?
    - after: A gas is expanding from an initial volume to a final volume at the same temperature. Which sequence of steps will allow the gas to perform the most work?
- **54008** lost-2 · Round 9
  - 2026-10-19 44c219a Repair LOST 2 and the 2026 Texas Invitational from their page images · new words: quantity, plus, fifth, power
    - before: What is the coefficient of the ab’c’ term in the expansion of (a + 2b + cy?
    - after: What is the coefficient of the ab^2c^2 term in the expansion of (a + 2b + c)^5 [the quantity a plus two b plus c, to the fifth power]?
- **54028** lost-2 · Round 9
  - 2026-10-19 c4d3d97 Clean up answer keys that failed their own grading · new words: emanating
    - before: Scicntists at Argonne National Lab have been studying the effects of high particulate matter on human lung health. High particulate matter can often trigger Asthma like symptoms as by waranating inflammation in the airways, Albuterol is commonly used as a treatment for Asthma because it acts as an agonist for which of the following types of receptors?
    - after: Scientists at Argonne National Lab have been studying the effects of high particulate matter on human lung health. High particulate matter can often trigger Asthma like symptoms as by emanating inflammation in the airways, Albuterol is commonly used as a treatment for Asthma because it acts as an agonist for which of the following types of receptors?
- **54126** lost-2 · Round 12
  - 2026-09-27 fd9958f Normalize formatting across every question · new words: weakened, prevailing, northerly, winds, prevalence, santa, consistent, thermal, inversions, increased, ekman, transport
    - before: Label X shows the Davidson current, which reverses scasonally, Answer the following 3 questions: 1, Identify the season in figure A 2. Identify the general term for the circular currents found at Y 3. Which explains why there is no coastal Jet observed in figure A?
    - after: Label X shows the Davidson current, which reverses scasonally, Answer the following 3 questions: 1, Identify the season in figure A 2. Identify the general term for the circular currents found at Y 3. Which explains why there is no coastal Jet observed in figure A? W) Weakened prevailing northerly winds X) Prevalence of Santa Ana winds Y) Consistent thermal inversions Z) Increased Ekman transport

### lost-3-hs (7)

- **96971** lost-3-hs · Finals 1
  - 2026-11-06 f168349 Check LOST 3 against its official packets and slide deck · new words: shown, image, part
    - before: The Shikimate pathway is an important metabolic cycle used in plants, fungi, and bacteria to synthesize aromatic amino acids. Answer the following 3 questions about the Shikimate pathway: 1) Shikimate, the key intermediate in this pathway, is synthesized from phosphoenolpyruvate and erythrose 4-phosphate. Which of the following 2 metabolic processes are responsible for producing phosphoenolpyruvate and erythrose 4-phosphate, respectively: W) Glycolysis, Calvin cycle; X) Glycolysis, pentose phosphate pathway; Y) Calvin cycle, glycolysis; Z) Calvin cycle, pentose phosphate pathway 2) Identify all of the following 3 amino acids that could be synthesized if chorismate is acted upon by chorismate mutase rather than anthranilate synthase: 1) Tyrosine; 2) Tryptophan; 3) Phenylalanine 3) The conversion of 3-hydroquinate to 3-dehydroshikimate is an example of what specific type of elimination reaction?
    - after: Shown in the image is part of the shikimate pathway, an important metabolic cycle used in plants, fungi, and bacteria to synthesize aromatic amino acids. Answer the following 2 questions about the shikimate pathway: I) Shikimate, the key intermediate in this pathway, is synthesized from phosphoenolpyruvate and erythrose 4-phosphate. Which of the following 2 metabolic processes are responsible for producing phosphoenolpyruvate and erythrose 4-phosphate, respectively? W) Glycolysis, Calvin cycle; X) Glycolysis, pentose phosphate pathway; Y) Calvin cycle, glycolysis; Z) Calvin cycle, pentose phosphate pathway II) Identify all of the following 3 amino acids that could be synthesized if chorismate is acted upon by chorismate mutase rather than anthranilate synthase: 1) Tyrosine; 2) Tryptophan; 3) Phenylalanine III) The conversion of 3-dehydroquinate to 3-dehydroshikimate is an example of what specific type of elimination reaction?
- **96991** lost-3-hs · Finals 1
  - 2026-11-06 f168349 Check LOST 3 against its official packets and slide deck · new words: shown, image
    - before: Consider three tomato plants: a wild type, a rin mutant, and a cnr mutant. Answer the following 3 questions about these tomatoes: 1) The rin gene produces a transcription factor that regulates both ethylene-dependent and ethylene-independent maturation. To what family of developmental genes does rin belong? 2) Both the rin mutant and the cnr mutant are deficient in which of the following enzymes compared to the wild-type tomato: W) SAM synthetase; X) ACC synthase; Y) ACC oxidase; Z) MTA nucleosidase 3) What Arabidopsis thaliana mutant would be functionally closest to both the rin and cnr mutants?
    - after: Shown in the image are three tomato plants: a wild type, a rin mutant, and a cnr mutant. Answer the following 3 questions about these tomatoes: I) The rin gene produces a transcription factor that regulates both ethylene-dependent and ethylene-independent maturation. To what family of developmental genes does rin belong? II) Both the rin mutant and the cnr mutant are deficient in which of the following enzymes compared to the wild-type tomato? W) SAM synthetase; X) ACC synthase; Y) ACC oxidase; Z) MTA nucleosidase III) What Arabidopsis thaliana mutant would be functionally closest to both the rin and cnr mutants shown?
- **97005** lost-3-hs · Finals 2
  - 2026-11-06 f168349 Check LOST 3 against its official packets and slide deck · new words: shown, diagram, plot, image
    - before: Consider the simulated point spread function of the hexagonal aperture used on the James Webb Space Telescope. It was generated from the observation of a very bright point source. Instead of appearing as a perfect point, the star's light appears to smear into six bright arms. Answer the following two questions about this effect: I) What is the name of this smearing phenomenon? II) Which of the following could be done to reduce this effect? (W) Observe the star with a longer exposure time (X) Use a telescope with a larger effective aperture (Y) Move the telescope farther away from the star (Z) Observe the star through a denser region of Earth's atmosphere
    - after: Shown in the diagram is the simulated point spread function of the hexagonal aperture used on the James Webb Space Telescope. This plot was generated from the observation of a very bright point source. Instead of appearing as a perfect point, the star’s light appears to smear into six bright arms. Answer the following two questions about this image: I) What is the name of this smearing phenomenon? II) Which of the following could be done to reduce this effect? W) Observe the star with a longer exposure time; X) Use a telescope with a larger effective aperture; Y) Move the telescope farther away from the star; Z) Observe the star through a denser region of Earth’s atmosphere
- **97011** lost-3-hs · Finals 2
  - 2026-11-06 f168349 Check LOST 3 against its official packets and slide deck · new words: image, diagram
    - before: An arterial blood pressure curve shows a small rebound in blood pressure, denoted A. Answer the following 3 questions about it: I) What is the term for this small rebound? II) The rebound denoted A marks the boundary between which of the following two phases in the cardiac cycle? (W) Atrial systole and atrial diastole (X) Atrial diastole and ventricular systole (Y) Ventricular systole and ventricular diastole (Z) Ventricular diastole and atrial systole III) The rebound denoted A is caused by the closure of which of the following valves? (W) Tricuspid (X) Pulmonary (Y) Bicuspid (Z) Aortic
    - after: Shown in the image is a blood pressure curve. Answer the following 3 questions about the diagram: I) What is the term for the small rebound in blood pressure marked A? II) The rebound denoted A marks the boundary between which of the following two phases in the cardiac cycle? W) Atrial systole and atrial diastole; X) Atrial diastole and ventricular systole; Y) Ventricular systole and ventricular diastole; Z) Ventricular diastole and atrial systole III) The rebound denoted A is caused by the closure of which of the following valves? W) Tricuspid; X) Pulmonary; Y) Bicuspid; Z) Aortic
- **97021** lost-3-hs · Finals 2
  - 2026-11-06 f168349 Check LOST 3 against its official packets and slide deck · new words: shown, image, scheme, diagram, attached
    - before: Answer the following 2 questions about receptor-mediated endocytosis: I) What is the name for the protein, call it protein A, that coats the vesicles budding from the plasma membrane? II) What small GTPase is responsible for pinching off vesicles coated with protein A from the plasma membrane?
    - after: Shown in the image is a scheme of receptor-mediated endocytosis. Answer the following 2 questions about the diagram: I) What is the name for the red protein attached to the plasma membrane of the coated vesicles? II) What small GTPase is responsible for pinching off vesicles coated with protein A from the plasma membrane?
- **97027** lost-3-hs · Finals 2
  - 2026-11-06 f168349 Check LOST 3 against its official packets and slide deck · new words: shown, where, differential, internal, energy, expressed, volume, entropy, however, involves, gibbs, duhem, equation, often, employed, instead, contains, added
    - before: The Born square is a mnemonic diagram intended to represent the relationships between various thermodynamic state functions. One physics relation that this diagram can symbolize is the expression dU=-p dV+T dS. For a system with a chemical reaction, the fundamental thermodynamic relation includes an additional term containing what conjugate variable?
    - after: Shown in the diagram is the Born square, a mnemonic diagram intended to represent the relationships between various thermodynamic state functions. One physics relation that this diagram can symbolize is the expression dU = −p dV + T dS, where the differential of internal energy is expressed as a function of volume and entropy. However, if the system involves a chemical reaction, the Gibbs–Duhem equation is often employed instead, where an additional term that contains what additional conjugate variable is added?
- **97031** lost-3-hs · Finals 2
  - 2026-11-06 f168349 Check LOST 3 against its official packets and slide deck · new words: shown, image, diagram, compound, denoted, smiley, face, created, represented, emoji
    - before: Answer the following 3 questions about the glycolate cycle: I) Identify the toxic two-carbon byproduct that rubisco makes during photorespiration. II) What type of reaction is demonstrated by the conversion of glyoxylate to glycine? III) Glycine decarboxylase works with a hydroxymethyltransferase enzyme in the mitochondrion to convert glycine into another amino acid. Which of the following pairs correctly identifies the amino acid produced and the vitamin cofactor used by the hydroxymethyltransferase enzyme? (W) Methionine and cobalamin (X) Aspartic acid and biotin (Y) Hydroxylysine and ascorbic acid (Z) Serine and pyridoxine
    - after: Shown in the image is a diagram of the glycolate cycle. Answer the following 3 questions: I) Identify the compound denoted with the smiley face, a toxic byproduct created during photorespiration. II) What type of reaction is demonstrated by the conversion of glyoxylate to glycine? III) Glycine decarboxylase works with a hydroxymethyltransferase enzyme in the mitochondrion to convert glycine into another amino acid, represented by the sob emoji. Which of the following pairs correctly identifies the amino acid produced and the vitamin cofactor used by the hydroxymethyltransferase enzyme? W) Methionine and cobalamin; X) Aspartic acid and biotin; Y) Hydroxylysine and ascorbic acid; Z) Serine and pyridoxine

### lost-3-ms (1)

- **97421** lost-3-ms · DE 5
  - 2026-11-06 f168349 Check LOST 3 against its official packets and slide deck · new words: shown, image, cross, section, leaf, structures, labeled
    - before: Answer the following 3 questions about the leaves of xerophytes: 1) What are the pockets of infolded epidermis with stomata called? 2) These pockets help create a high concentration of what gas to reduce transpiration? 3) What are the spike-like epidermal outgrowths that line these pockets called?
    - after: Shown in the image is a cross section of a xerophyte leaf. Answer the following 3 questions about the image: I) What are the pockets of infolded epidermis with stomata called? II) These pockets help create a high concentration of what gas to reduce transpiration? III) What are the spike-like structures labeled A?

### mira-loma-question-database (43)

- **102188** mira-loma-question-database · assorted lightning 11.21
  - 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy · new words: explaining
    - before: Max Planck is well-known for his work on the photoelectric effect. Who eventually won Nobel Prize for his work in the photoelectric effect?
    - after: Who won the Nobel Prize for explaining the photoelectric effect?
- **102330** mira-loma-question-database · Assorted Questions
  - 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy · new words: first
    - before: Who is the only individual to receive two Nobel Prizes in Chemistry?
    - after: Who was the first individual to receive two Nobel Prizes in Chemistry?
- **102346** mira-loma-question-database · Assorted Questions
  - 2026-11-12 2cdb1cc Bank: the rest of the school-team sets checked by reader agents; docs · new words: xsec
    - before: Take the antiderivative of the function: f(x) = xtan^2(x)+sec(x).
    - after: Take the antiderivative of the function: f(x) = xsec(x)tan(x)+sec(x).
- **102500** mira-loma-question-database · Assorted Questions
  - 2026-12-07 4e94390 Full review wave 17: chunks 191-200 (school sets: Tycho, Stuyvesant, Mira Loma biology) · new words: marshall
    - before: In Michael Nirenberg's experiment at the National Institute of Health, what amino acid was synthesized when E. Coli bacteria were only supplied with Uracil bases?
    - after: In Marshall Nirenberg's experiment at the National Institute of Health, what amino acid was synthesized when E. Coli bacteria were only supplied with Uracil bases?
- **103390** mira-loma-question-database · Bio
  - 2026-11-12 130e409 Bank: school-team key check, chunks 1-31 (biology, chemistry, energy): wrong keys corrected, unusable questions removed · new words: disaccharide
    - before: What polysaccharide is formed from a combination of glucose and fructose?
    - after: What disaccharide is formed from a combination of glucose and fructose?
- **103392** mira-loma-question-database · Bio
  - 2026-11-12 130e409 Bank: school-team key check, chunks 1-31 (biology, chemistry, energy): wrong keys corrected, unusable questions removed · new words: organelles
    - before: What enzymes do animals use to digest macromolecules?
    - after: What organelles do animals use to digest macromolecules?
- **103482** mira-loma-question-database · Bio Ch 11-13
  - 2026-12-07 4e94390 Full review wave 17: chunks 191-200 (school sets: Tycho, Stuyvesant, Mira Loma biology) · new words: human
    - before: How many chromosomes do gametes contain?
    - after: How many chromosomes do human gametes contain?
- **104157** mira-loma-question-database · bioqs3
  - 2026-11-12 130e409 Bank: school-team key check, chunks 1-31 (biology, chemistry, energy): wrong keys corrected, unusable questions removed · new words: stems
    - before: Horizontal roots that grow along the surface are referred to as what?
    - after: Horizontal stems that grow along the surface are referred to as what?
- **104255** mira-loma-question-database · BONUS2
  - 2026-11-24 571d9b4 Bank: restored questions re-read; 14 removed, 31 fixed · new words: before, approved, were
    - before: Most cars currently operational in the United States can run up to blends of how much percent ethanol?
    - after: Before the EPA approved E15 in 2010 and 2011, most cars in the United States were approved to run on blends of up to how much percent ethanol?
- **104849** mira-loma-question-database · Chemistry Questions 2
  - 2026-11-12 a73be45 Bank: every computational chemistry question in the school-team sets re-worked · new words: forms, hydride
    - before: Out of the groups 4A, 5A, 6A, and 7A, which group's second period element has the lowest boiling point?
    - after: Out of the groups 4A, 5A, 6A, and 7A, which group's second period element forms the hydride with the lowest boiling point?
- **104861** mira-loma-question-database · Chemistry Questions 2
  - 2026-11-12 a73be45 Bank: every computational chemistry question in the school-team sets re-worked · new words: forms, hydride
    - before: Out of the groups 4A, 5A, 6A, and 7A, which group's second period element has the highest boiling point?
    - after: Out of the groups 4A, 5A, 6A, and 7A, which group's second period element forms the hydride with the highest boiling point?
- **104913** mira-loma-question-database · Chemistry Questions 2
  - 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy · new words: partial, above, change
    - before: If the pressure upon a solution is quadrupled, by what factor will the concentration of dissolved gas decrease?
    - after: If the partial pressure of a gas above a solution is quadrupled, by what factor will the concentration of dissolved gas change?
- **106181** mira-loma-question-database · Gen.Sci.1
  - 2026-12-07 4e94390 Full review wave 17: chunks 191-200 (school sets: Tycho, Stuyvesant, Mira Loma biology) · new words: kingdom
    - before: Protozoa fall under which family of classification?
    - after: Protozoa fall under which kingdom of classification?
- **106214** mira-loma-question-database · Gen.Sci.1
  - 2026-11-12 130e409 Bank: school-team key check, chunks 1-31 (biology, chemistry, energy): wrong keys corrected, unusable questions removed · new words: secondary
    - before: Hydrogen bonds can cause what two types of polypeptide primary structure?
    - after: Hydrogen bonds can cause what two types of polypeptide secondary structure?
- **106240** mira-loma-question-database · General Science 1
  - 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy · new words: which, following, scientists, used, agent, cowpox, vaccination
    - before: Who was the first to coin the word virus?
    - after: Which of the following scientists used the word "virus" for the agent of cowpox in his 1798 work on vaccination?
- **106972** mira-loma-question-database · Lightning Rounds
  - 2026-11-12 add04f2 Bank: every computational math question in the school-team sets re-worked; wrong keys corrected, broken ones removed · new words: total, surface
    - before: What is the area of a right cone with a radius of 5 and a slant height of 13, in terms of pi?
    - after: What is the total surface area of a right cone with a radius of 5 and a slant height of 13, in terms of pi?
- **107201** mira-loma-question-database · LightningRound1 · copy 1
  - 2026-11-24 f8d7a25 Bank: undated "current" facts swept; 28 removed, 14 reworded · new words: most, massive
    - before: What is the largest known dwarf planet in the Solar System?
    - after: What is the most massive known dwarf planet in the Solar System?
- **107600** mira-loma-question-database · LightningXRound
  - 2026-11-12 3452c16 Bank: heuristic pass on the school-team sets; geography and minor-history rule written into the policy · new words: name, emitted
    - before: What is the gas in the supernova called, which is electromagnetic radiated by high-speed electrons spiraling through a magnetic field? W: supernova remnantX: synchrotron radiation Y: nebula radiation Z: protostar remnant
    - after: What is the name for the electromagnetic radiation emitted by high-speed electrons spiraling through a magnetic field, as seen in supernova remnants?
- **107627** mira-loma-question-database · LightningXround · copy 1
  - 2026-11-12 a73be45 Bank: every computational chemistry question in the school-team sets re-worked · new words: phosphorus
    - before: What is the hybridization of sulfur in PF5
    - after: What is the hybridization of phosphorus in PF5?
- **107645** mira-loma-question-database · lightningXround · copy 2
  - 2026-12-08 eeb9721 Full review wave 22: chunks 241-251 (Mira Loma, Stuyvesant and Tycho physics), the last of the second pass · new words: dimensions
    - before: In the M-theory version of superstring theory, there are how many parallel universes?
    - after: In the M-theory version of superstring theory, there are how many dimensions?
- **108088** mira-loma-question-database · Questions · 2010-07-24
  - 2026-12-07 4e94390 Full review wave 17: chunks 191-200 (school sets: Tycho, Stuyvesant, Mira Loma biology) · new words: makes, permanent
    - before: Which enzyme causes temporary base-pair associations in the sticky ends?
    - after: Which enzyme makes the temporary base-pair associations of the sticky ends permanent?
- **109953** mira-loma-question-database · SciBowl1
  - 2026-11-12 130e409 Bank: school-team key check, chunks 1-31 (biology, chemistry, energy): wrong keys corrected, unusable questions removed · new words: cell
    - before: This process, right after mitosis, is the splitting of the nucleus.
    - after: This process, right after mitosis, is the splitting of the cell.
- **110883** mira-loma-question-database · Science Bowl 1213
  - 2026-11-12 2cdb1cc Bank: the rest of the school-team sets checked by reader agents; docs · new words: continental
    - before: Compared to oceanic crust, crust is which of the following?
    - after: Compared to oceanic crust, continental crust is which of the following?
- **111347** mira-loma-question-database · science bowl chemistry questions · 2010-11-14
  - 2026-11-12 130e409 Bank: school-team key check, chunks 1-31 (biology, chemistry, energy): wrong keys corrected, unusable questions removed · new words: constant
    - before: The ratio of a reaction's forward rate to its reverse rate is known as what?
    - after: The ratio of a reaction's forward rate constant to its reverse rate constant is known as what?
- **111502** mira-loma-question-database · Science Bowl ENERGY Questions - Satyaprit Das - Nov 19th
  - 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy · new words: does, abbreviation, stand
    - before: What PV solar energy?
    - after: In solar energy, what does the abbreviation PV stand for?
- **111516** mira-loma-question-database · Science Bowl ENERGY Questions - Satyaprit Das - Nov 19th
  - 2026-11-24 571d9b4 Bank: restored questions re-read; 14 removed, 31 fixed · new words: watt, hour, electricity, while, working, westinghouse
    - before: Electric power Meter was invented by?
    - after: Who invented the AC watt-hour electricity meter in 1888 while working for Westinghouse?
- **111542** mira-loma-question-database · Science Bowl ENERGY Questions - Satyaprit Das - Nov 26th - 2010
  - 2026-11-24 571d9b4 Bank: restored questions re-read; 14 removed, 31 fixed · new words: which, energy, secretary, called, clean
    - before: Who recently coined the phareased "Our new "Sputnik Moment" for America"?
    - after: In 2010, which U.S. Energy Secretary called clean energy America's new "Sputnik moment"?
- **111791** mira-loma-question-database · Science bowl full round 6 · copy 1
  - 2026-11-12 2cdb1cc Bank: the rest of the school-team sets checked by reader agents; docs · new words: massachusetts
    - before: What type of Earth quake, with examples such as one in Charleston, South Carolina and the Cape Ann earthquake in South Carolina, often occur on old faults once parts of ancient plate boundaries?
    - after: What type of Earth quake, with examples such as one in Charleston, South Carolina and the Cape Ann earthquake in Massachusetts, often occur on old faults once parts of ancient plate boundaries?
- **112324** mira-loma-question-database · Science bowl questions
  - 2026-11-02 42d2cf9 Second read of the school-team question sets · new words: polynomial, degree
    - before: The greatest positive integer n such that there exists a general formula for the roots of n is
    - after: The greatest positive integer n such that there exists a general formula for the roots of a polynomial of degree n is
- **112428** mira-loma-question-database · Science Bowl Questions5
  - 2026-11-12 4ab73c5 Bank: every computational physics question in the school-team sets re-worked · new words: period
    - before: By what factor will the radius of a pendulum change if its length is raised by a factor of 16?
    - after: By what factor will the period of a pendulum change if its length is raised by a factor of 16?
- **113708** mira-loma-question-database · science bowl questions _1
  - 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy · new words: first, conceived, nuclear, chain, reaction
    - before: Who created the principle thought behind the atomic bomb?
    - after: Who first conceived of the nuclear chain reaction, the principle behind the atomic bomb, in 1933?
- **113710** mira-loma-question-database · science bowl questions _1
  - 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy · new words: because, does, absorb
    - before: Dark matter is undetectable due to it emitting what?
    - after: Dark matter is hard to detect because it does not emit or absorb what?
- **113760** mira-loma-question-database · science bowl questions _2
  - 2026-12-08 4f8fccb Full review wave 18: chunks 201-210 (school sets: Mira Loma, Evan Zhong study sets, Tycho chemistry, Stuyvesant chemistry) · new words: robert
    - before: Hooke's Law was the "father" of what type of study?
    - after: Robert Hooke was the "father" of what type of study?
- **114199** mira-loma-question-database · Science Bowl Questions · 2012-10-22
  - 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy · new words: known
    - before: Which of the following planets has 67 satellites?
    - after: As of 2014, which of the following planets had 67 known satellites?
- **114295** mira-loma-question-database · science bowl questions · copy 1
  - 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy · new words: pair, meter, optical
    - before: The world's largest telescope, located on Mauna Kea, is named what?
    - after: The largest telescopes on Mauna Kea, a pair of 10-meter optical telescopes, are named what?
- **114426** mira-loma-question-database · Science Bowl Questions · copy 2
  - 2026-12-08 c4709fb Full review wave 21: chunks 231-240 (Mira Loma earth science and math, Stuyvesant and Tycho math); grader: a function of x after a number is not a unit · new words: largest
    - before: What is the name of Pluto's only moon?
    - after: What is the name of Pluto's largest moon?
- **114825** mira-loma-question-database · Science Bowl Team Round #3 · copy 1
  - 2026-12-08 f54d2d5 Full review wave 19: chunks 211-220 (Mira Loma chemistry) · new words: reforming
    - before: Identify all of the following four options which is or are methods of hydrogen production in industry. I) Steam refining II) biomass gasification III) electrolysis IV) Hydrogen derivation
    - after: Identify all of the following four options which is or are methods of hydrogen production in industry. I) Steam reforming II) biomass gasification III) electrolysis IV) Hydrogen derivation
- **115564** mira-loma-question-database · Sriram Pendyala Assorted Round 4 · copy 1
  - 2026-12-08 c4709fb Full review wave 21: chunks 231-240 (Mira Loma earth science and math, Stuyvesant and Tycho math); grader: a function of x after a number is not a unit · new words: pulsation
    - before: Cepheid variable stars are stars whose rotational period is dependent on their mass. Once their rotation is known, the luminosity of the Cepheid star can be found, which is then used to predict what?
    - after: Cepheid variable stars are stars whose pulsation period is dependent on their luminosity. Once their period is known, the luminosity of the Cepheid star can be found, which is then used to predict what?
- **115785** mira-loma-question-database · Sriram Pendyala Assorted Round 9
  - 2026-12-08 c4709fb Full review wave 21: chunks 231-240 (Mira Loma earth science and math, Stuyvesant and Tycho math); grader: a function of x after a number is not a unit · new words: pulsation
    - before: Cepheid variable stars are stars whose rotational period is dependent on their mass. Once their rotation is known, the luminosity of the Cepheid star can be found, which is then most commonly used to predict what?
    - after: Cepheid variable stars are stars whose pulsation period is dependent on their luminosity. Once their period is known, the luminosity of the Cepheid star can be found, which is then most commonly used to predict what?
- **116187** mira-loma-question-database · Sriram Pendyala Science Bowl General Science Questions
  - 2026-11-12 4ab73c5 Bank: every computational physics question in the school-team sets re-worked · new words: volts
    - before: Apply Ohm's Law to a circuit containing a resistor of 2 Ohms and a voltage of 10 Ohms to find the current.
    - after: Apply Ohm's Law to a circuit containing a resistor of 2 Ohms and a voltage of 10 Volts to find the current.
- **116613** mira-loma-question-database · TeamPacket7 · copy 1
  - 2026-11-24 f8d7a25 Bank: undated "current" facts swept; 28 removed, 14 reworded · new words: until
    - before: What space telescope, launched into space in 2003, exhausted its required supply of liquid helium in 2009 but miraculously has continued to operate in this "warm phase" for more than a 1000 days up to today? Using its infrared camera, it has allowed scientists to study the birth and formation of stars behind thick veils of interstellar dust.
    - after: What space telescope, launched in 2003, exhausted its supply of liquid helium in 2009 but continued to operate in a "warm phase" until it was retired in 2020? Using its infrared camera, it allowed scientists to study the birth and formation of stars behind thick veils of interstellar dust.
- **116784** mira-loma-question-database · TeamPacket9 · 2013-01-25
  - 2026-11-04 b734927 Grade "1: ... 2: ..." item lists, and keep rankings in order · new words: from, infinity
    - before: By name or number, indicate all of the following 3 series that diverge: ∞ 1 n n= 1 2 ∞ 1 1 ) 2: ∑ ( − n+ 1 n= 1 n 1: ∑ ∞ 3: ∑ 1 n= 1
    - after: By name or number, indicate all of the following 3 series that diverge: 1: the sum from n = 1 to infinity of 1/2^n 2: the sum from n = 1 to infinity of (1/n − 1/(n + 1)) 3: the sum from n = 1 to infinity of 1
- **117040** mira-loma-question-database · thanksgiving break full round with visuals · copy 1
  - 2026-11-12 2cdb1cc Bank: the rest of the school-team sets checked by reader agents; docs · new words: quartz
    - before: Order the following minerals from greatest to least number on the Mohs hardness scale: talc, apatite, diamond, topaz, corundum, gypsum.
    - after: Order the following minerals from greatest to least number on the Mohs hardness scale: talc, apatite, diamond, topaz, quartz, corundum, gypsum.

### moose-2021 (2)

- **73968** moose-2021 · Round 7 · imported from speriphery.com/isobowl.com
  - 2026-11-24 f8d7a25 Bank: undated "current" facts swept; 28 removed, 14 reworded · new words: nasa
    - before: Curiosity and Perseverance, the only currently active rovers on Mars, both generate electricity using which of the following sources?
    - after: NASA's Curiosity and Perseverance rovers on Mars both generate electricity using which of the following sources?
- **73993** moose-2021 · Round 7 · imported from speriphery.com/isobowl.com
  - 2026-12-01 e5a5db7 Full review wave 8: chunks 91-100 · new words: cern
    - before: In 2012, scientists at SLAC discovered the Higgs boson, a particle that gives other fundamental particles what property?
    - after: In 2012, scientists at CERN discovered the Higgs boson, a particle that gives other fundamental particles what property?

### mosfet1 (1)

- **73669** mosfet1 · MOSFET Round 1 (done) · imported from speriphery.com/isobowl.com
  - 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools · new words: protozoa
    - before: What common disease that causes fevers is carried by plasmodium, a genus of algae transmitted by mosquitoes?
    - after: What common disease that causes fevers is carried by plasmodium, a genus of protozoa transmitted by mosquitoes?

### nsb-regs (1)

- **62071** nsb-regs · Set 8 · Round 12
  - 2026-09-27 f80b1fc Make the bank high-school only, file off-syllabus subjects under Energy, repair NSB Regs · new words: circ
    - before: If A = 20° and B = 25°, what is the value of (1 + tanA)(1 + tanB)?
    - after: If A = 20\^circ and B = 25\^circ, what is the value of (1 + tan A)(1 + tan B)?

### nsba1 (12)

- **21399** nsba1 · RR1
  - 2026-10-03 5571700 Restore lost superscripts, rejoin split words, and fix grading/UI items · new words: isomers
    - before: Order the following three iso mers of pentane by increasing enthalpy of combustion: 1) N - pentane; 2) Neopentane; 3) Isopentane.
    - after: Order the following three isomers of pentane by increasing enthalpy of combustion: 1) N - pentane; 2) Neopentane; 3) Isopentane.
- **21401** nsba1 · RR1
  - 2026-10-03 5571700 Restore lost superscripts, rejoin split words, and fix grading/UI items · new words: lawrence
    - before: Researchers at Law rence Berkeley National Lab are using targeted alpha - particle therapy with antibodies to selectively attack cancerous cells and monitoring the results using positron emission tomography. PET - scans employ the use of what halogen attached to glucose as a rad iotracer?
    - after: Researchers at Lawrence Berkeley National Lab are using targeted alpha - particle therapy with antibodies to selectively attack cancerous cells and monitoring the results using positron emission tomography. PET - scans employ the use of what halogen attached to glucose as a rad iotracer?
- **21410** nsba1 · RR1
  - 2026-10-03 5571700 Restore lost superscripts, rejoin split words, and fix grading/UI items · new words: curved
    - before: Which of the following best explains why the dust tail of a comet is often more cur ved than the gas tail?
    - after: Which of the following best explains why the dust tail of a comet is often more curved than the gas tail?
- **21499** nsba1 · RR11
  - 2026-10-20 0c33ed8 Formatting screen, chunks 30-64: repair extraction damage · new words: output
    - before: Scientists at Oakridge National Lab are investigating Moore’s Law by trying to redesign certain circuit components. What device allows for the conversion of 2^n input lines into a single out put line?
    - after: Scientists at Oakridge National Lab are investigating Moore’s Law by trying to redesign certain circuit components. What device allows for the conversion of 2^n input lines into a single output line?
- **21533** nsba1 · RR2
  - 2026-10-03 5571700 Restore lost superscripts, rejoin split words, and fix grading/UI items · new words: term
    - before: Researchers at Argonne National Lab are studying the levels of conductivity during phase changes. The researchers found that under certain conditions, a magnetic state of matter is formed where the electron spin causes an insulating property. What is the t erm for this magnetic property stemming from an antiparallel electron spin alignment?
    - after: Researchers at Argonne National Lab are studying the levels of conductivity during phase changes. The researchers found that under certain conditions, a magnetic state of matter is formed where the electron spin causes an insulating property. What is the term for this magnetic property stemming from an antiparallel electron spin alignment?
- **21547** nsba1 · RR2
  - 2026-10-03 5571700 Restore lost superscripts, rejoin split words, and fix grading/UI items · new words: what
    - before: A rocket starts from rest and expels exhaust at a velocity of 2000 meters per second. The rocket loses 1% of its mass in the first second of launching. In meters per second squared, w hat is the rocket’s acceleration at the instance it starts expelling exhaust?
    - after: A rocket starts from rest and expels exhaust at a velocity of 2000 meters per second. The rocket loses 1% of its mass in the first second of launching. In meters per second squared, what is the rocket’s acceleration at the instance it starts expelling exhaust?
- **21555** nsba1 · RR2
  - 2026-10-20 0c33ed8 Formatting screen, chunks 30-64: repair extraction damage · new words: hole
    - before: A gas at room temperature, with a molar mass of M, effuses from a small ho le in a container into a balloon. Assuming the balloon is massless, after 1 second, the weight of the balloon is proportional to what power of M?
    - after: A gas at room temperature, with a molar mass of M, effuses from a small hole in a container into a balloon. Assuming the balloon is massless, after 1 second, the weight of the balloon is proportional to what power of M?
- **21587** nsba1 · RR3
  - 2026-10-03 5571700 Restore lost superscripts, rejoin split words, and fix grading/UI items · new words: computes
    - before: Researchers at Oak Ridge National Lab are using the supercomputer Summit to train neural networks. When training feedforward neural networks, what step, an application of the chain rule, com putes the gradient of the error function with respect to the model’s weights?
    - after: Researchers at Oak Ridge National Lab are using the supercomputer Summit to train neural networks. When training feedforward neural networks, what step, an application of the chain rule, computes the gradient of the error function with respect to the model’s weights?
- **21608** nsba1 · RR4
  - 2026-10-03 5571700 Restore lost superscripts, rejoin split words, and fix grading/UI items · new words: inner
    - before: Researchers at Oak Ridge National Lab are studying dinitrophenol and the effects on certain enzymatic activity in cellular energy production. Dinitrophenol does this by allowing electrons to pass through the inn er mitochondrial membrane. This allows electrons to skip what enzyme that phosphorylates ADP to form a high - energy compound?
    - after: Researchers at Oak Ridge National Lab are studying dinitrophenol and the effects on certain enzymatic activity in cellular energy production. Dinitrophenol does this by allowing electrons to pass through the inner mitochondrial membrane. This allows electrons to skip what enzyme that phosphorylates ADP to form a high - energy compound?
- **21629** nsba1 · RR4
  - 2026-11-26 0e9e784 Full review: first third brought onto main's bank; review tools · new words: approximate, numerical, result
    - before: Researchers at Pacific Northwest National Lab are studying protein rotation to create new materials made out of proteins and minerals using random simulations. What type of algorithm uses random sampling to calculate an
    - after: Researchers at Pacific Northwest National Lab are studying protein rotation to create new materials made out of proteins and minerals using random simulations. What type of algorithm uses random sampling to calculate an approximate numerical result?
- **21638** nsba1 · RR4
  - 2026-10-03 5571700 Restore lost superscripts, rejoin split words, and fix grading/UI items · new words: does
    - before: How many vibrational degrees of freedom d oes cyanogen have, which has chemical formula C 2 N 2?
    - after: How many vibrational degrees of freedom does cyanogen have, which has chemical formula C 2 N 2?
- **68946** nsba1 · Playoffs 1.2
  - 2026-11-26 9dc398b Full review, wave 1 (practice, other bowls, first team chunks): agreed fixes · new words: final
    - before: Suppose that you declare an const int array in java called x, which is initialized to a length of 10 and contains all 0s. Identify all of the following four operations on x that are valid: 1) Changing the value of the first element to 5; 2) Copying the values of another int array of length 10 into x; 3) Reassigning x to a new int array of length 5; 4) Reassigning x to a new int array of length 10.
    - after: Suppose that you declare an final int array in java called x, which is initialized to a length of 10 and contains all 0s. Identify all of the following four operations on x that are valid: 1) Changing the value of the first element to 5; 2) Copying the values of another int array of length 10 into x; 3) Reassigning x to a new int array of length 5; 4) Reassigning x to a new int array of length 10.

### nsi_2024 (1)

- **71071** nsi_2024 · NSI2_RR3
  - 2026-10-25 4625501 Audit rounds 3-5: key corrections, last repairs, exponent rendering · new words: read, from, infinity, times, fourth, power
    - before: What is ∑_(n=0)^∞ 3(1/4)^n?
    - after: What is ∑_(n=0)^∞ 3(1/4)^n (read as: the sum from n=0 to infinity of 3 times one-fourth to the power n)?

### olympus-2022 (2)

- **24106** olympus-2022 · Olympus_DE6
  - 2026-11-24 571d9b4 Bank: restored questions re-read; 14 removed, 31 fixed · new words: method, trains
    - before: The AI company Anthropic is currently working on a proposal known as Constitutional AI, which relies on AI ensuring its responses follow a set of principles by using what?
    - after: In 2022, the AI company Anthropic proposed a method known as Constitutional AI, which trains an AI to follow a set of principles by using what?
- **24202** olympus-2022 · Olympus_DE8
  - 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy · new words: first, approved
    - before: Despite its presence throughout nearly all of human history, vaccines for the prevention of malaria have only recently been developed, and only one is currently in use. The Mosiquirix vaccine developed targets Circumsporozoite protein due to it possessing highly conserved regions among many different strains of the malaria sporozoite. Targeting this protein will cause disruption of which of the following parts of the malarial life cycle?
    - after: Despite its presence throughout nearly all of human history, vaccines for the prevention of malaria have only recently been developed,. The first one approved, Mosquirix (RTS,S), targets Circumsporozoite protein due to it possessing highly conserved regions among many different strains of the malaria sporozoite. Targeting this protein will cause disruption of which of the following parts of the malarial life cycle?

### prometheus-2021 (3)

- **23080** prometheus-2021 · Prometheus_DE2
  - 2026-10-07 3740bdb Apply the duplicate check across every source (181 records merged) · new words: limit, approaches
    - before: What is lim x → 0 sin x − x x 3?
    - after: What is the limit as x approaches 0 of (sin x − x)/x^3?
- **23174** prometheus-2021 · Prometheus_DE4
  - 2026-10-07 3740bdb Apply the duplicate check across every source (181 records merged) · new words: limit, approaches
    - before: Find lim x → 0 f ( x ) = 3 x^3 − x sin x.
    - after: Find the limit as x approaches 0 of (3x^3 − x)/sin(x).
- **23641** prometheus-2021 · Prometheus_RR3
  - 2026-10-26 b93c1dc Render audit round 7: spaced negatives, compound-name dashes, read-aloud prompts · new words: independent
    - before: Imagine humanity faces three seperate and in-depedent existential risks, which have a probability of causing extinction of 20%, 30%, and 80% respectively. If the 20% risk is reduced to zero, what is the absolute change, to the nearest percent, of the total risk of extinction?
    - after: Imagine humanity faces three separate and independent existential risks, which have a probability of causing extinction of 20%, 30%, and 80% respectively. If the 20% risk is reduced to zero, what is the absolute change, to the nearest percent, of the total risk of extinction?

### random (1)

- **34738** random · Round_7_
  - 2026-10-19 fa4ef4c Add MIT MS study guides and fill long-tail gaps from the packet sweep · new words: read, quantity, square, root, over, plus, times, power
    - before: Calculate the following:.
    - after: Calculate (√2/2 + i√2/2)^2019 (read as: the quantity square root 2 over 2 plus i times square root 2 over 2, all to the 2019th power).

### random-stuff (2)

- **24514** random-stuff · Earth Science Packet (summer tourney)
  - 2026-10-15 4c003f6 Correct wrong keys found in the public packets; restore 92 truncated stems · new words: giving, your, answer, mature, intermediate, immature, what, relative, quartz, composed
    - before: The composition of sandstone arenites can be indicative of the maturity of the rock.
    - after: The composition of sandstone arenites can be indicative of the maturity of the rock. Giving your answer as mature, intermediate, or immature, what is the relative maturity of a quartz rich sandstone arenite composed of 80% quartz?
- **24522** random-stuff · Earth Science Packet (summer tourney)
  - 2026-10-15 4c003f6 Correct wrong keys found in the public packets; restore 92 truncated stems · new words: contains, complex, silica, frameworks, cool, relatively, short, your, answer, aphanitic, intermediate, phaneritic, pegmatitic, what, most, likely, texture
    - before: One of the main controls for crystal size in igneous rocks is the diffusion rate and the time given for ions to diffuse.
    - after: One of the main controls for crystal size in igneous rocks is the diffusion rate and the time given for ions to diffuse. If an igneous rock contains many complex silica frameworks and the time given to cool is relatively short, giving your answer as aphanitic, intermediate, phaneritic, or pegmatitic, what is the most likely texture of the rock?

### sbl (1)

- **25065** sbl · Comp Finals 3
  - 2026-10-15 4c003f6 Correct wrong keys found in the public packets; restore 92 truncated stems · new words: answer, following, questions, what, labeled, respectively, provides, description
    - before: Shown is a diagram of the four fundamental interactions as they split from a theorized unified force shortly after the Big Bang.
    - after: Shown is a diagram of the four fundamental interactions as they split from a theorized unified force shortly after the Big Bang. Answer the following two questions: 1) What forces are labeled A and D, respectively?; 2) What theory provides a unified description of the forces labeled B and C?

### sbst (1)

- **26795** sbst · Round 14
  - 2026-10-15 4c003f6 Correct wrong keys found in the public packets; restore 92 truncated stems · new words: answer, questions, about, what, theorem, classical, mechanics, states, that, area, traced, phase, space, constant, over, time, this, analogous, concept, which, microstates, equally, accessible, long, periods
    - before: The following image shows a position momentum diagram of a simple harmonic oscillator.
    - after: The following image shows a position momentum diagram of a simple harmonic oscillator. Answer the following two questions about the image: 1) What theorem in classical mechanics states that the area traced out in phase space is constant over time? 2) This is analogous to what concept which states that microstates are equally accessible over long periods of time?

### sbst-spring (6)

- **73628** sbst-spring · Spring Tournament Round 14 FINAL · imported from speriphery.com/isobowl.com
  - 2026-12-17 aeb0636 SBST set lists and questions as their packets print them · new words: image
    - before: A plastic cube with side length 4 cm and mass 20 grams that floats horizontally in water. If displaced downward, the cube bobs up and down. To two significant digits and in seconds, what is the period of these oscillations?
    - after: Shown in the image is a plastic cube with side length 4 cm and mass 20 grams that floats horizontally in water. If displaced downward, the cube bobs up and down. To two significant digits and in seconds, what is the period of these oscillations?
- **125699** sbst-spring · Spring Tournament Round 13 EDITED
  - 2026-12-17 aeb0636 SBST set lists and questions as their packets print them · new words: shown, image, left, right
    - before: Two plants of the same species are compared: one is wild type and the other has a loss-of-function mutation in the PIN1 gene, and the mutant grows a bare, pin-like inflorescence. What plant hormone is PIN1 most likely involved with?
    - after: Shown in the image are two plants of the same species. The plant to the left is wild type and the plant to the right has a loss-of-function mutation in the PIN1 gene. What plant hormone is PIN1 most likely involved with?
- **125701** sbst-spring · Spring Tournament Round 13 EDITED
  - 2026-12-17 aeb0636 SBST set lists and questions as their packets print them · new words: shown, image, with
    - before: Triangle ABC has AB = 10 and BC = 17. The length of the altitude from B to AC is 8. Answer the following two questions about ABC: 1. What is the sum of all possible lengths of AC? 2. Assume that angle BAC is obtuse. A point P is in the same plane as ABC. What is the minimum sum of the lengths of the altitudes from P to AB, AC, and BC?
    - after: Shown in the image is triangle ABC, with AB = 10 and BC = 17. The length of the altitude from B to AC is 8. Answer the following two questions about ABC: 1. What is the sum of all possible lengths of AC? 2. Assume that angle BAC is obtuse. A point P is in the same plane as ABC. What is the minimum sum of the lengths of the altitudes from P to AB, AC, and BC?
- **125707** sbst-spring · Spring Tournament Round 14 FINAL
  - 2026-12-17 aeb0636 SBST set lists and questions as their packets print them · new words: pictured, pertaining, image, biochemical, event, taking, place, picture
    - before: In a cross section of a developing chick leg bud, fluorescently labelled nucleotide chains have been attached to the 3’ ends of DNA fragments. Answer the following three questions: 1. What biological process is being detected in the labelled cells? 2. What is the name of the procedure used to fluorescently label the DNA? 3. What is the name for a bulge in the plasma membrane that results from a cell undergoing this process?
    - after: Pictured is a cross section of a developing chick leg bud. Fluorescently labelled nucleotide chains have been attached to 3’ ends of DNA fragments. Answer the following three questions pertaining to the image: 1. What biochemical event is taking place in the picture? 2. What is the name of the procedure used in the picture to fluorescently label the DNA? 3. What is the name for a bulge in the plasma membrane that results from a cell undergoing this process?
- **125708** sbst-spring · Spring Tournament Round 14 FINAL
  - 2026-12-17 aeb0636 SBST set lists and questions as their packets print them · new words: shown, diagram
    - before: The truncated cube is formed by cutting off pyramids with equilateral triangle bases from each corner of a cube. In addition, each of the final edges is the same length. If the initial cube had a side length of 1 + √2, what is the new surface area?
    - after: The truncated cube is formed by cutting off pyramids with equilateral triangle bases from each corner of a cube, as shown in the diagram. In addition, each of the final edges is the same length. If the initial cube had a side length of 1 + √2, what is the new surface area?
- **125711** sbst-spring · Spring Tournament Round 14 FINAL
  - 2026-12-17 aeb0636 SBST set lists and questions as their packets print them · new words: shown, diagram
    - before: ABC is an acute triangle with circumcircle omega. The perpendicular of AB through C meets AB at P and omega again at D. If the area of triangle APC is 9, the area of triangle CPB is 24, and the area of triangle BPD is 16, what is the length of side AD?
    - after: ABC is an acute triangle with circumcircle omega. The perpendicular of AB through C meets AB at P and omega again at D, as shown in the diagram. If the area of triangle APC is 9, the area of triangle CPB is 24, and the area of triangle BPD is 16, what is the length of side AD?

### scibowl-com-submissions (7)

- **120472** scibowl-com-submissions · Math
  - 2026-11-24 c4c097f Read the scibowl.com Submissions set in full · new words: formula, gives, height, above, ground, feet, thrown, straight, upward, from, foot, building
    - before: What is the highest point reached by the object?
    - after: The formula h(t) = -16t^2 + 32t + 80 gives the height h above ground, in feet, of an object thrown straight upward from the top of an 80-foot building. What is the highest point the object reaches?
- **120937** scibowl-com-submissions · Astronomy
  - 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy · new words: radiation, belts, normally, surround, earth
    - before: How many Van Allen are there?
    - after: How many Van Allen radiation belts normally surround Earth?
- **120997** scibowl-com-submissions · Astronomy
  - 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy · new words: most, massive, known
    - before: What is the largest dwarf planet?
    - after: What is the most massive known dwarf planet?
- **121032** scibowl-com-submissions · Astronomy
  - 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy · new words: milky, seen, naked
    - before: The last supernova was observed by which scientist?
    - after: The last supernova in the Milky Way seen with the naked eye was observed in 1604 by which scientist?
- **121199** scibowl-com-submissions · Earth Science
  - 2026-11-24 c4c097f Read the scibowl.com Submissions set in full · new words: gram, sublimate
    - before: How many calories are required for sublimation to occur?
    - after: How many calories per gram are required for ice to sublimate?
- **121515** scibowl-com-submissions · Earth Science
  - 2026-11-24 c4c097f Read the scibowl.com Submissions set in full · new words: eats, fish, plants, concentration, rises, tenfold, step
    - before: In the previous example of a food chain, the snail contains 1 part per billion mercury. About how much mercury will the shark contain?
    - after: In a food chain, a shark eats fish, fish eat snails, and snails eat plants. If the snails contain 1 part per billion mercury and the concentration rises tenfold at each step, about how much mercury will the shark contain?
- **121805** scibowl-com-submissions · Earth Science
  - 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy · new words: divided, into, lettered
    - before: How many rings make up Saturn’s ring system?
    - after: Saturn's main ring system is divided into how many lettered rings?

### smh-2025 (5)

- **28581** smh-2025 · 2024 SMH Invitational Cup - DE6_
  - 2026-10-15 1a6d514 Add visual bonuses: 340 questions with images, Visual filter, figure display and lightbox · new words: answer, following, questions, what, respectively, order, increasing, reactivity, standard, conditions
    - before: The attached image shows the structure of allotropes of phosphorus.
    - after: The attached image shows the structure of allotropes of phosphorus. Answer the following two questions: 1) What allotropes of phosphorus are A, B, and C, respectively? 2) Order A, B, and C by increasing reactivity in standard conditions
- **28598** smh-2025 · 2024 SMH Invitational Cup - Finals 1_
  - 2026-10-15 1a6d514 Add visual bonuses: 340 questions with images, Visual filter, figure display and lightbox · new words: answer, following, questions, name, this, giving, your, decimal, places, isoelectric, point
    - before: An unknown amino acid is titrated to create the titration curve shown. When run through an affinity assay, the amino acid's side chain has a high affinity to Ni2+ and Co2+.
    - after: An unknown amino acid is titrated to create the titration curve shown. When run through an affinity assay, the amino acid's side chain has a high affinity to Ni2+ and Co2+. Answer the following two questions: 1. What is the name of this amino acid? 2. Giving your answer to two decimal places, what is the isoelectric point of this amino acid?
- **28600** smh-2025 · 2024 SMH Invitational Cup - Finals 1_
  - 2026-10-07 3740bdb Apply the duplicate check across every source (181 records merged) · new words: answer, prompts, what, bond, order, select, three, properties, that, higher, than, butadiene, energy, light, absorbed, reactivity, with, electrophiles, lumo
    - before: The following diagram shows the molecular orbitals of 1,3,5 - hexatriene.
    - after: The following diagram shows the molecular orbitals of 1,3,5-hexatriene. Answer the following two prompts: What is the bond order of the psi-2 molecular orbital? Select all of the following three properties that are higher in 1,3,5-hexatriene than 1,3-butadiene: A) Energy of light absorbed B) Reactivity with electrophiles C) LUMO energy
- **28608** smh-2025 · 2024 SMH Invitational Cup - Finals 2
  - 2026-10-07 3740bdb Apply the duplicate check across every source (181 records merged) · new words: answer, following, questions, about, these, payoff, matrix, hypothetical, interaction, number, each, cell, represents, organism, using, strategy, left, against, which, three, strategies, evolutionarily, stable, this, between, species, their, population, sizes, what, name, model, that
    - before: Shown on the screen are two diagrams labeled 1 and 2.
    - after: Shown on the screen are two diagrams labeled 1 and 2. Answer the following two questions about these diagrams. 1. The diagram labeled 1 is a payoff matrix for a hypothetical interaction. The number in each cell represents the payoff for the organism using the strategy labeled on the left against an organism using the strategy labeled on the top of the matrix. Which of the three strategies X, Y, or Z, is the evolutionarily stable strategy in this interaction? 2. The diagram labeled 2 represents the interaction between 2 species on their population sizes. What is the name of the model that this diagram represents?
- **28621** smh-2025 · 2024 SMH Invitational Cup - Finals 2
  - 2026-10-15 1a6d514 Add visual bonuses: 340 questions with images, Visual filter, figure display and lightbox · new words: answer, questions, about, these, moons, correspond, respectively, assuming, each, circular, what, ratio, jupiter, distance, from, moon
    - before: The following image depicts the orbits of Europa, Ganymede, and Io, which follow a 1:2:4 orbital resonance.
    - after: The following image depicts the orbits of Europa, Ganymede, and Io, which follow a 1:2:4 orbital resonance. Answer the following two questions about these moons: 1) Which moons correspond to A, B, and C, respectively? 2) Assuming each orbit is circular, what is the ratio of Jupiter's distance from Moon A to its distance from Moon C?

### smh-2026 (1)

- **86912** smh-2026 · Double Elimination 7
  - 2026-12-08 11b60d4 Full review wave 24: the 601 visual questions read with their pictures; three broken pictures replaced from their sources · new words: pyramids
    - before: Shown in the image are four members of a family of polyhedra, characterized by two parallel direct copies of an n-sided polygon, connected by an alternating band of 2n triangles. Answer the following two questions: 1) What is the name of this family of polyhedra? 2) Which of these polyhedra could prisms be attached to to create a regular icosahedron?
    - after: Shown in the image are four members of a family of polyhedra, characterized by two parallel direct copies of an n-sided polygon, connected by an alternating band of 2n triangles. Answer the following two questions: 1) What is the name of this family of polyhedra? 2) Which of these polyhedra could pyramids be attached to to create a regular icosahedron?

### ssbt-2023 (1)

- **29137** ssbt-2023 · Copy of SSBT Playoffs Round 4
  - 2026-10-03 5571700 Restore lost superscripts, rejoin split words, and fix grading/UI items · new words: extra
    - before: Researchers at Oak Ridge National Lab are currently developing new nuclear reactors that produce fissile uranium - 233 from the naturally abundant thorium - 232. The first step of this process involves neutron radiative capture, where a nucleus captures an ex tra neutron and emits which of the following particles?
    - after: Researchers at Oak Ridge National Lab are currently developing new nuclear reactors that produce fissile uranium - 233 from the naturally abundant thorium - 232. The first step of this process involves neutron radiative capture, where a nucleus captures an extra neutron and emits which of the following particles?

### stuyvesant-question-bank (6)

- **98418** stuyvesant-question-bank · Biology
  - 2026-11-12 130e409 Bank: school-team key check, chunks 1-31 (biology, chemistry, energy): wrong keys corrected, unusable questions removed · new words: glycogen
    - before: Choose all of the following that differentiate glucose and cellulose: I) their alpha/beta glucose configuration II) branching III) ability to be metabolized by the human digestive system
    - after: Choose all of the following that differentiate glycogen and cellulose: I) their alpha/beta glucose configuration II) branching III) ability to be metabolized by the human digestive system
- **98519** stuyvesant-question-bank · Biology
  - 2026-12-16 7697e5f Play again 33 questions left out only for a long answer; SBST star bonus as printed · new words: respiration
    - before: In which two process of cellular does carbon dioxide released?
    - after: In which two processes of cellular respiration is carbon dioxide released?
- **98732** stuyvesant-question-bank · Biology
  - 2026-12-07 4e94390 Full review wave 17: chunks 191-200 (school sets: Tycho, Stuyvesant, Mira Loma biology) · new words: erythropoietin
    - before: Complete the analogy: RBC is to hematopoietin as platelet is to
    - after: Complete the analogy: RBC is to erythropoietin as platelet is to
- **99069** stuyvesant-question-bank · Chemistry
  - 2026-12-08 4f8fccb Full review wave 18: chunks 201-210 (school sets: Mira Loma, Evan Zhong study sets, Tycho chemistry, Stuyvesant chemistry) · new words: want
    - before: You have a solution of 5 molar Sodium Phosphate and n to prepare a solution of 500 millimolar Sodium Phosphate. How much water would you add to 100 milliliter of the original 5 molar solution to produce the 500 millimolar solution?
    - after: You have a solution of 5 molar Sodium Phosphate and want to prepare a solution of 500 millimolar Sodium Phosphate. How much water would you add to 100 milliliter of the original 5 molar solution to produce the 500 millimolar solution?
- **99714** stuyvesant-question-bank · Mathematics
  - 2026-12-08 c4709fb Full review wave 21: chunks 231-240 (Mira Loma earth science and math, Stuyvesant and Tycho math); grader: a function of x after a number is not a unit · new words: uncountability
    - before: Who was the famous German mathematician that invented Set Theory and effectively proved the unaccountableness of the reals?
    - after: Who was the famous German mathematician that invented Set Theory and effectively proved the uncountability of the reals?
- **100209** stuyvesant-question-bank · Physics
  - 2026-11-12 4ab73c5 Bank: every computational physics question in the school-team sets re-worked · new words: radius
    - before: The curvature of a concave spherical mirror is 50 cm^-1. How far away from the mirror does an object need to be placed as to not create an image?
    - after: The radius of curvature of a concave spherical mirror is 50 cm. How far away from the mirror does an object need to be placed as to not create an image?

### texas-sci-bowl-invitational-2026 (3)

- **68089** texas-sci-bowl-invitational-2026 · Swiss 5
  - 2026-10-19 44c219a Repair LOST 2 and the 2026 Texas Invitational from their page images · new words: power, modulo
    - before: What is 715 (mod 50)?
    - after: What is 7^15 (mod 50)? [7 to the 15th power, modulo 50]
- **96051** texas-sci-bowl-invitational-2026 · Finals 1
  - 2026-10-19 44c219a Repair LOST 2 and the 2026 Texas Invitational from their page images · new words: power, fraction, with, numerator, denominator
    - before: Let x = e^(2πi/9). What is the product from k = 0 to k = 8 of (2 − x^k)?
    - after: Let x = e^(2iπ/9) [e to the power of the fraction with numerator 2 i pi and denominator 9]. What is ∏_(k=0)^8 (2 − x^k)? [the product from k=0 to k=8 of 2 - x^k]
- **96052** texas-sci-bowl-invitational-2026 · Double Elimination 6
  - 2026-10-19 44c219a Repair LOST 2 and the 2026 Texas Invitational from their page images · new words: over, fraction, with, numerator, denominator, plus, tangent
    - before: What is the integral from 0 to π/2 of 1/(1 + tan x) dx?
    - after: What is ∫_0^(π/2) 1/(1 + tan x) [the integral from 0 to pi over 2 of the fraction with numerator 1 and denominator 1 plus tangent of x]?

### texas_sci_bowl_2025 (1)

- **69914** texas_sci_bowl_2025 · Round 7 [DE2]
  - 2026-10-15 b047433 Add isobowl stragglers, repair questions split at the word "answer" · new words: capacitor, series
    - before: In Farads, what is the equivalent capacitance of a circuit that contains a 6-
    - after: In Farads, what is the equivalent capacitance of a circuit that contains a 6-Farad and 3-Farad capacitor in series?

### tycho-practice-rounds (2)

- **97655** tycho-practice-rounds · Assorted Questions RR-EarlyDE
  - 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy · new words: about
    - before: Give, by name or number, all of the following three statements that is/are TRUE of hydropower. Hydropower currently accounts for 12% of the US power output Ampere's Law is used to produce electricity from motion of the turbine Loss of forests make conventional hydropower not entirely carbon-neutral
    - after: Give, by name or number, all of the following three statements that is/are TRUE of hydropower. Hydropower accounts for about 6% of US power output Ampere's Law is used to produce electricity from motion of the turbine Loss of forests make conventional hydropower not entirely carbon-neutral
- **97802** tycho-practice-rounds · Easier Round 2017
  - 2026-12-08 eeb9721 Full review wave 22: chunks 241-251 (Mira Loma, Stuyvesant and Tycho physics), the last of the second pass · new words: copper, aluminium, alloy
    - before: The miniGRAIL resonant mass antenna, as part of an collaboration between LBNL and Leiden University, is a pure silicon-28 sphere weighing approximately 1 ton, cooled to 20 milliKelvin. What phenomena is this massive sphere used to detect and measure?
    - after: The miniGRAIL resonant mass antenna, as part of an collaboration between LBNL and Leiden University, is a copper-aluminium alloy sphere weighing approximately 1 ton, cooled to 20 milliKelvin. What phenomena is this massive sphere used to detect and measure?

### walton-rounds (1)

- **31729** walton-rounds · Copy of ROUND 4
  - 2026-11-24 90e8181 Bank: wrongly removed questions restored; geography, history and non-science kept under Energy · new words: containing, that, became, first, ever
    - before: Name the galaxy which contains the most recently imaged black hole.
    - after: Name the galaxy containing the black hole that in 2019 became the first black hole ever imaged.

### wsbt (1)

- **30995** wsbt · Playoff Round 6 WSBT
  - 2026-10-15 1a6d514 Add visual bonuses: 340 questions with images, Visual filter, figure display and lightbox · new words: answer, following, questions, regarding, name, cells, primarily, composed
    - before: Shown on the image is a structure that regulates the production of insulin, glucagon, and somatostatin.
    - after: Shown on the image is a structure that regulates the production of insulin, glucagon, and somatostatin. Answer the following 2 questions regarding the image: 1) What is the name for this structure? 2) What cells is it primarily composed of?

## Edge cases settled (December 17, 2026)

26 rewordings a first reading left in doubt were each read beside the packet by a second reader, who wrote their own version where they thought one was needed. Changed only where the rewording wasn't needed (the packet's words come back) or the question was wrong as it stood (only the wrong part changes); `tools/edge-rewordings-2026-12-17.js`. A reviewer and a verifier then read the 13 changed questions and found no wrong key.

| id | set | second reader | done |
|---|---|---|---|
| 95535 | 2016 QE | packet | packet's clue back ("provides evidence of redshift"); "left over from the early universe" was a different clue |
| 95644 | 2016 QE | packet | packet back; "straight-line movement" gave "rectilinear" away |
| 70813 | SCB 2025 | packet | "in equilibrium" dropped: it made item 2 constant too |
| 90383, 90391 | 1991–93 | packet | the packet's three choices back, inline as in 90163 |
| 101724 | Mira Loma | packet | "Who first observed the planet Uranus?" keyed Z again (Flamsteed catalogued it in 1690); "discovered in 1781" was a different question with a giveaway date |
| 31836 | Walton | packet | "walked" back and the key corrected to 1.2 (it keyed the whole trip, 2.4) |
| 54028 | LOST 2 | packet ("aggravating") | the packet itself prints "waranating"; "emanating" made no sense, "aggravating" fits the letters and the sentence |
| 87679 | ICSBT 3 | own | "Besides carbon 3, to which numbered carbon …": the amide's nitrogen is bonded to both 3 and 4 (checked against the figure) |
| 116834 | Mira Loma | own | "neutron number vs. atomic number" (on the packet's axes a proton-rich nuclide lies above the band), key 1 AND 4: Gd-145 emits no protons |
| 93903 | ScibowlDB | own | Hero's name dropped from the stem (it gave choice X away); the first-century date stays |
| 73636 | Bash 2025 | own | key 10 (the packet's 7 divides by Cl₂'s 71 g/mol); the question now says the momentum passes to the chlorine, which the packet's own working assumes |
| 97027 | LOST 3 | own | only the false clause changed: the μ term is added to the relation; the Gibbs–Duhem equation isn't used "instead" |
| 101823 | Mira Loma | own (replace the Uranus choice) | taken out: "the only planet to rotate in a retrograde manner" has two right answers among its choices (Venus and Uranus), and fixing it would mean inventing a choice |
| 91192 | 1991–93 | own (restore four of the five choices) | kept: the short-answer form is fine and its accepts cover what players say |
| 90791, 92802 | 1991–93 | packet | already the packet's text (the first reading had the wrong packet question for 90791) |
| 38492, 97484, 103774, 105792, 106381, 115518, 14262, 96082, 106240 | various | keep | kept as they are |

## Slips fixed in the answer-line audit (December 17, 2026)

A reviewer and a verifier read the 143 questions whose key went back to the packet's answer line and fixed four slips in the question text, each only the words quoted:

| id | tournament | was | now |
|---|---|---|---|
| 21218 | NSBA1 | change in wavelength of the proton | change in wavelength of the photon |
| 20674 | NNHS Rounds 2020-21 | experiences a 25-newton force. | experiences a 25-newton force along its direction of motion. (the key, 6.4, holds only then) |
| 28293 | SCB 2025 | A circular wire of radius 1 is placed | A circular wire of radius 1 meter is placed |
| 93571 | ScibowlDB HW | Mr. Maine is trying to lift the rock in the previous question. | Mr. Maine is trying to lift a rock with a lever. |

## Reworded on the owner's reading (December 20, 2026)

- **127008** moose-2026-ms · Double Elimination 3 · new words: integers
  - packet: By name or number, rank the following numbers by increasing value: 1) The sum of all prime numbers less than 100; 2) The sum of all rational numbers less than 100; 3) The sum of all positive integers less than 100
  - bank: … 2) The sum of all integers less than 100 …
  - why: the sum of all rational numbers below 100 has no value at all; the owner read the item as the integers, whose sum is unbounded below, which is what the key 2, 1, 3 needs.
