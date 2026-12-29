# Question, key and grading check for Science Bowl questions

You are reviewing a chunk of Science Bowl questions for a practice website. On the site a player sees the question, buzzes, and **types** an answer on a phone or computer keyboard. A program then grades what they typed against the answer key, the way a Science Bowl moderator would judge a spoken answer. Your review has three jobs:

1. find questions whose **key or text is wrong**, and give the fix when it is easy and obvious;
2. say **what a real player would type** for each short-answer question, so the grading can be tested;
3. check each question's **subject** (since December 20, 2026: the owner asked that everyone who reads a question also settles its subject).

## Input

One question per line:

`id | subject | format (SA short answer / MC multiple choice) | Q: question | CHOICES: W) .. X) .. Y) .. Z) .. | KEY: answer | ALSO ACCEPTED: a; b; c`

`ALSO ACCEPTED` lists alternates already on file for that question.

A visual question's line ends with `IMAGES: path ; path`. Open every image with the Read tool before you judge the question, and read the question together with what the picture shows. Also flag `rm` when the picture is missing, unreadable, plainly belongs to another question, or doesn't show what the question needs, and flag a wrong key when the key doesn't match what the picture shows. A question that names its choices only in the picture ("which labeled structure …") is fine as long as the picture shows them.

## What to do

Read EVERY line of your input file (read it in several parts with the Read tool if needed; do not skip any). For each question, answer it yourself from your own knowledge (work out any calculation) before looking at the key, then compare.

### Job 1: errors (expect roughly 1–5% of lines; under 1% for official DOE sets)

Flag a question ONLY when you are confident of one of these:

1. **Wrong key**: the keyed answer is factually or mathematically wrong and you know the right one. For MC, the right answer must be one of the four choices.
2. **No right answer**: MC where no choice is correct or more than one clearly is; SA with no single answer or not enough information.
3. **Unusable**: text cut off or garbled so it cannot be answered, a reference to a figure/graph/list/"previous question" that is not there, or a key that does not answer the question asked. Also an SA question whose answer is a real explanation, a process or a description that cannot be said in a few words and checked ("Describe …", "Explain how …", a reason that takes a sentence or more), such as "Explain longshore current" answered "waves come in at an angle, the backwash runs straight back down the beach, …" (the owner's example, December 17, 2026); flag it `rm`. A question with a longer printed answer that a player would still say in a few words stays: the SBST question about a star shrinking to half its radius, answered "L/4; F", is a typical Science Bowl answer. A question that asks how a process or phenomenon happens is also out, even with a short answer: "How is a kettle lake formed?" (the melting of a buried block of glacial ice), how a cold front forms, how a drift bottle works (the owner's ruling, December 17, 2026). A definition, "why" or "difference" question stays only if a player can realistically give the answer in a few words and the answer is unambiguous to grade: a term, a formula, an outcome or a matching ("What is the magnitude of a star?", brightness; "How are work and power related?", power is work per unit time). A reason, however short ("Why are there no black dwarfs yet?", the universe is too young; "Why are neutrons used as bombarding particles?", they are uncharged), or a definition in words (the difference between heat and temperature) is out; flag it `rm` (owner's ruling, December 17, 2026). For such a question, the key is the packet's printed answer and the short answer a player says is its first accept (the owner's rule, December 17, 2026); check that the short answer is there, and use `alt` for the other ways a player would say it.
4. **Out of date**: the answer depended on when it was written and is no longer true ("how many moons are known", "the most recent …", Pluto as a planet).
5. **Text error with one obvious repair** in the question or in the key: a lost exponent, a wrong word ("sulfur" where phosphorus is meant), a misspelled answer, a moderator note or explanation left inside the key ("CARBON (accept: C)", "4/5 Solution: draw a triangle"), an "ALSO ACCEPTED" entry that is actually a wrong answer.

A question that is wrong with an easy, obvious fix is fixed, not removed (the owner's rule, December 20, 2026): give the right key (`a`) or the repair (`q`), and use `rm` only when there is no single obvious fix. Don't keep the wrong key as an accept (the owner's rule, December 21, 2026). For "why" and definition questions the test is whether someone could reasonably give the answer word for word in an actual Science Bowl match: one term, above all a science term, is generally fine; a long explanation is not. Questions from a reputable tournament (isobowl.com's ISOBowl and MOOSE, MIT, Stanford, HSBT, the DOE's sets) are usually right, including recent science you may not know about (a recent Claude-assisted proof of the Riemann hypothesis, written in Lean, is real): trust them somewhat, and flag one only when you are sure, with the working.

Do NOT flag style, capitalisation, awkward wording, missing question marks, or answers that are correct but could be more complete. A question that states something false, has two right choices, or can't be answered as written is not style: flag it with its repair (`q`) even when the key would stay the same (since December 28, 2026). If you aren't sure, flag it and begin the reason with "doubt:"; the second reader decides. (Until December 28, 2026 this said "When in doubt, do not flag", and faults were passed over in silence.) Wherever you had to use judgment (two readings, a fact you are not sure of), say so in the reason, so the owner can be told.

### Job 2: what a player would type (short-answer questions only; skip MC)

Picture a good high-school Science Bowl player typing fast. For each SA question write:

- **`alt`**: up to 3 answers, other than the key as written, that such a player might well type **and that a moderator would accept as correct without hesitation**. Think of: a common synonym or the everyday name (`table salt` / `sodium chloride`), a standard abbreviation or the spelled-out form (`ATP`, `PCR`, `ITCZ`), a formula for a name or a name for a formula (`H2O`, `NaCl`), a scientist's last name for the full name, the answer without a word the question already supplies (`mitochondria` when the key is `THE MITOCHONDRIA OF THE CELL`), the number without its unit when the question names the unit, the unit abbreviated or spelled out, an equivalent way to write the math (`sqrt(2)/2`, `x^2+2x+1`, `1/2`, `0.5`, `2pi/3`), a list in another order when order does not matter, items by number or by name for an "identify all" question. Type them the way a player would on a keyboard: lower case is fine, no special symbols they would not have.
  - Only answers you are sure a moderator would take. Not partial answers, not vaguer answers, not answers that are right only loosely.
  - Skip the line entirely if the key is the only natural thing to type and it has no notable alternate (many numbers and single terms).
- **`not`**: up to 2 answers a player might plausibly type that look or sound like the key but **a moderator would mark wrong**: half of a two-part answer, the contrasting term (`hypotonic` for `HYPERTONIC`, `mitosis` for `MEIOSIS`), the right number with the wrong sign, power of ten or unit, a less specific answer (`acid` for `ACETIC ACID`), a near-identical name of a different thing (`nitrite`/`nitrate`). Give these for about one question in three, where a real near-miss exists.

### Job 3: subject

The site's subjects are `bio`, `chem`, `phys`, `math`, `ess` (Earth and Space) and `energy`, the catch-all for what isn't one of the five sciences. The rule is in the README ("A question's subject matches what its packet prints", and the Energy rules 6–8 of the Inclusion and duplicate policy):

- The packet's science is kept whenever the question fits it at all, including questions between two sciences (Kepler's third law in a physics packet, gas laws in a chemistry one). Propose a move only when the question is plainly another science (Olbers' paradox filed under Physics, Hund's rule under Biology, ocean salinity under Chemistry). For a reputable tournament, trust its printed science even more: move it only when it is unmistakably wrong.
- `energy` holds geography and minor history, non-science (laws, agencies, companies, products, acronyms), computer science (programming, algorithms, hardware), the scientific method, questions that need two subjects about equally, and real energy science and technology. A question filed under `energy` that plainly tests one of the five sciences moves to it; one filed under a science that is really trivia, geography or computer science moves to `energy`.
- When you aren't sure, leave it.

## Output

Write with the Write tool to the output file named in your task. One item per line, pipe-separated, nothing else in the file (no header, no markdown, no blank lines). Do not put `|` inside a field.

```
id|a|CORRECT ANSWER|reason                 wrong key, short answer (short, in the style of the other keys)
id|a|LETTER|reason                         wrong key, multiple choice (W, X, Y or Z)
id|rm||reason                              remove the question
id|q|["exact old text","new text"]|reason  repair question text (old text copied exactly from the question; JSON array)
id|s|SUBJECT|reason                       file under another subject (bio, chem, phys, math, ess or energy)
id|alt|answer one ;; answer two ;; answer three
id|not|wrong one ;; wrong two
```

Reasons are one short sentence stating the fact or the working ("3 half-lives leave 1/8, not 1/4"). Separate several answers on an `alt` or `not` line with ` ;; ` (two semicolons), because answers themselves may contain commas or single semicolons.

A question may have several lines (for example an `alt` line and a `not` line). If a question's key is wrong, give the `a` line and base its `alt`/`not` lines on the corrected answer.

When done, reply with just: the number of lines you read, and how many `a`/`rm`/`q` findings, `s` moves, `alt` lines and `not` lines you wrote.
