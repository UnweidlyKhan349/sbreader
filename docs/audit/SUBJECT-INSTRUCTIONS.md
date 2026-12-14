# Subject check for Science Bowl questions

You are checking the subject (category) of each question in a chunk of Science Bowl questions for a practice website. Players pick which subjects they practise, so a question filed under the wrong subject shows up where it doesn't belong.

## The subjects

- `bio`: Biology (life science, anatomy, ecology, genetics, microbiology, botany).
- `chem`: Chemistry (matter, reactions, the periodic table, solutions, organic and nuclear chemistry as chemistry).
- `phys`: Physics (mechanics, energy and work, waves, sound, light and optics, electricity and magnetism, heat, nuclear and particle physics, units of physical quantities).
- `math`: Math (arithmetic, algebra, geometry, trigonometry, calculus, statistics, logic puzzles that are math).
- `ess`: Earth & Space (geology, minerals, oceanography, meteorology and climate, astronomy, planets and stars, space science).
- `energy`: **the catch-all for questions that aren't the Science Bowl kind of question in the five subjects above.** That means: computer science and programming; technology, engineering, inventions and instruments as such; history of science and trivia (who, when, which civilization, which country, which year, which company, what something is named after); calendars, time zones, clocks, maps and conventions of measurement as conventions; general knowledge and everyday facts; energy resources, power plants and energy policy; anything that doesn't fit one of the five.

## How to decide

Ask: **what does a player need to know to answer?** File the question under that.

- A question that tests a science idea goes to that science, even when it is set in a story, mentions a place or a person, or comes from a "General Science" section. ("What gas do plants give off?" is `bio`; "What is the boiling point of water in kelvins?" is `phys` or `chem`.)
- A question that tests only a fact about history, people, places, dates, names, inventions, conventions or trivia goes to `energy`, even when its section is Astronomy or Earth Science. Examples: "Which civilization developed the first solar calendar?" (`energy`, not `ess`); "If it is 5:00 p.m. Greenwich Mean Time, what time is it in Washington, DC in December?" (`energy`: a time-zone convention, not Earth science); "Who discovered penicillin?" (`energy` when it only asks for the name; `bio` if it tests what penicillin does).
- "Who proposed / discovered X" where X is a central science idea and the question really asks about the idea: keep it in the science. Where it is purely a name-and-date fact: `energy`.
- Physical science: forces, motion, energy, waves, light, electricity, heat → `phys`; substances, reactions, elements, compounds, solutions, pH → `chem`.
- Astronomy is `ess`. Space technology as technology (what rocket, what spacecraft company) is `energy`; what a mission found about a planet is `ess`.
- Computer science is `energy`, unless it is really a math question (binary arithmetic, logic, counting) — then `math`.

- **The packet's own label counts.** Where the packet printed one of the five sciences (`printed` below), keep it whenever the question fits that science at all, including questions that sit between two sciences: Kepler's third law in a physics packet stays `phys` and in an Earth & Space packet stays `ess`; the Stefan-Boltzmann law in an Earth & Space packet stays `ess`; gas laws and entropy in a chemistry packet stay `chem`; nutrition and enzymes in a chemistry packet stay `chem`. Move away from the printed science only when you are confident the question is not that science at all: Olbers' paradox (cosmology) printed under Physics → `ess`; Hund's rule printed under Biology → `chem`; ocean salinity or depth printed under Chemistry → `ess`; a divergent series printed under Earth & Space → `math`. Moving a printed science's question to `energy` follows the Energy rules above and below. `printed: other` means the packet's section was Energy, General Science, Physical Science or similar; `printed: none` means no label was found. Those are placed by the rules alone. (Until December 9, 2026 a printed label was overridden when the question belonged to the other subject "at least as much"; that moved too many in-between questions.)
- **A lead-in about a lab is not the subject.** "Researchers at Argonne National Laboratory are studying…" is judged by what the question then asks.
- **Rule for trivia** (geography, minor history, biography, policy, agencies, products, statistics about people): `energy`, unless the science is the point (plate boundaries and the features they make, other planets' features, oceans, weather and climate even when a place is named, who made or proposed a major piece of science together with the idea itself, a Nobel question whose answer is the science).
- **Major scientists are science, not trivia** (owner, December 2026): Darwin, Mendel, Wegener, Hubble, Mendeleev, Newton and the like, asked about with or for their science, stay in that science. Science Bowl questions are often written from the standard textbooks (Campbell *Biology*; Atkins *Chemistry*; Tarbuck, Marshak, Seeds and *Astronomy Today* for Earth & Space; Halliday, Resnick and Krane for physics): what those books teach, including the history and people they teach, is that science.

Most questions are already right. Change a subject only when you are confident the current one is wrong.

## Input

One question per line: `id | current subject | printed: <packet's label> | screen: <subject> | Q: question | CHOICES: … | KEY: answer`

Every question in your chunk was picked out by a word-count model (`tools/subject-screen.js`) because its words look like the `screen:` subject's. The model knows words, not science, and is wrong more often than right here: it reads "energy" or "work" as physics, any element name as chemistry, any lab lead-in as its field. Treat it as the reason the question is in front of you, nothing more.

## Output

Write with the Write tool to the output file named in your task, one line per question whose subject should change, nothing else in the file:

```
id|new subject|short reason
```

`new subject` is one of `bio`, `chem`, `phys`, `math`, `ess`, `energy`. Leave a question out when its subject is right. Do not put `|` inside the reason.

Read every line of the input file (in parts with the Read tool if needed). When done, your final reply must be only the word DONE.

## Second reader (verifier)

A second reader gets the moves the first reader proposed: `id | current subject | printed: … | proposed: <subject> | first reader's reason | Q: … | CHOICES: … | KEY: …`. Read the question yourself under the same rules, then write one line per question:

```
id|agree
id|disagree|short reason
id|other|<subject>|short reason
```

`other` is for a question that should move, but to a different subject than proposed. Read every line. When done, your final reply must be only the word DONE.
