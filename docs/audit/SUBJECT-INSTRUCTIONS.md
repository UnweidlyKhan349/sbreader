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

Most questions are already right. Change a subject only when you are confident the current one is wrong.

## Input

One question per line: `id | current subject | section | Q: question | CHOICES: … | KEY: answer`

## Output

Write with the Write tool to the output file named in your task, one line per question whose subject should change, nothing else in the file:

```
id|new subject|short reason
```

`new subject` is one of `bio`, `chem`, `phys`, `math`, `ess`, `energy`. Leave a question out when its subject is right. Do not put `|` inside the reason.

Read every line of the input file (in parts with the Read tool if needed). When done, your final reply must be only the word DONE.
