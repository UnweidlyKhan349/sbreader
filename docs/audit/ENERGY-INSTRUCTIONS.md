# Energy keep or remove (December 2026)

You are reading questions filed under **Energy**, the catch-all subject of a Science Bowl practice site (computer science, technology and engineering, energy resources and policy, geography, minor history, lab practice, non-science). The owner has decided that some of them should leave the site. Your job: say which ones, following the owner's own words below. Removed questions are not deleted: they stay in the Set List with their packet's original text, and are just no longer played.

## The owner's rules (December 10, 2026, in their words, lightly ordered)

- Be **more strict with practice sets** than with real tournaments. Not reputable: practice sets (`kind: practice`), NOSB (National Ocean Sciences Bowl), 1990s questions (Science Bowl Subject Sets 1991–93 and other 1990s sets), NSB MS (the middle-school regional sets).
- **Mostly keep questions from actual tournaments. Keep everything from reputable tournaments** like MIT, Stanford, and the like (well-known invitational and national tournaments: MIT, Stanford, HSBT, NSB Regs and NSB Nationals, LOST, CLASH, ICSBT, ESBOT and so on). For a reputable tournament, leave the question alone unless it is plainly a "what year" or nobody-cares fact.
- **Remove "occurred during what year" questions**, especially for an irrelevant event and when the answer choices are close together.
- **Remove genuinely random facts nobody cares about** (like the weight of a 1999 nickel).
- **Remove history questions with absolutely no science** (AP World / APUSH questions, many in the Mira Loma database): "What invention of the 1450s spread ideas more quickly?" (the printing press), "The southern tip of Africa was first rounded by…". **History of science is OK.**
- **Keep interdisciplinary questions** (e.g. a CLASH bonus ordering the Eddington limit and other quantities).
- Computer science, programming, machine learning, energy technology and policy, DOE and national-lab research, and real lab practice are normal Energy content: keep them unless they are random trivia from a weak set.

## The owner's own marks, as calibration

Removed: Carl Jung's study of mythology (CSUB); which country has the domain .za (CSUB); "What is the hypothesis?" as a definition (NSB MS); who contributed to the scientific method, answer Roger Bacon (NSB MS); the weight of a 1999 nickel (NSB Nationals 2005); Elijah McCoy's 1872 lubricator patent (1991–93); which country the Ruhr is in (ScibowlDB HW, practice); "the first origins of the scientific method was from" Iraq (Mira Loma); Descartes and the Scientific Revolution (Mira Loma); the printing press (Mira Loma); "in what year" Fermi's chain reaction (scibowl.com practice); what PnP stands for (scibowl.com practice); Native American full-moon names (scibowl.com practice); the year of the Exxon Valdez spill (scibowl.com practice); who first rounded Africa (scibowl.com practice).

Kept: the country of the strongest recorded earthquake (BASIS Peoria); Costa Rica's renewable electricity; Dennard scaling; the DART mission; the technological singularity; the Turing test; Vanguard I still in orbit; the age of Lake Baikal; existential risks and Toby Ord's *The Precipice* (Prometheus); Spirit and Opportunity; image-generation models; South Korea's tidal power station; Shor's algorithm and RSA; Freud's id, ego and superego (CSUB); France's nuclear share; Java interfaces; vehicle engine efficiency; Explorer I; the Amazon's drainage share; wind-system components; EIA energy use by sector; two's complement in hex; C type sizes; JPEG and PNG compression; Illinois's nuclear generation; Sputnik; residential energy use; China's loess; dependent and independent variables in an experiment design (NSB MS); top natural-gas state in 2014; ordering Darwin and other events; double-blind experiments; baseload and firm power.

So: experiment-design questions that make you think stay; bare definitions of "hypothesis" and who-invented-the-scientific-method trivia from a weak set go. Energy statistics and technology stay. Pure geography stays when it is about the Earth or energy (earthquakes, lakes, tidal power), goes when it is a bare country fact (the Ruhr, .za).

## When in doubt, keep

Remove only when you are confident the owner would. Most questions stay.

## Input

One question per line: `id | set: <tournament> (<kind>, <level>, <year>) | Q: … | CHOICES: … | KEY: …`.

## Output (first reader)

Write with the Write tool to the output file named in your task, one line per question to remove, nothing else:

```
id|remove|short reason
```

Do not put `|` inside the reason. Read every line of the input (in parts with the Read tool). When done, your final reply must be only the word DONE.

## Second reader (verifier)

You get the first reader's removals: `id | set: … | first reader: <reason> | Q: … | CHOICES: … | KEY: …`. Judge each yourself under the same rules and write one line per question:

```
id|agree
id|disagree|short reason
```

Read every line. When done, your final reply must be only the word DONE.
