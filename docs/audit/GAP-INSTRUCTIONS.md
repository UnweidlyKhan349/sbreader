# Reading source questions the bank doesn't have

You are helping a Science Bowl practice website keep every question its source packets hold. A script parsed each tournament's source files and listed the parsed questions it could not find among the questions the site stores for that tournament (played or not). Some are real questions the site is missing; many are not: the parser is imperfect, so a "question" can be a page header or instructions, two questions run together, half of a question, a question read twice, or a stored question whose text the parser garbled (math especially) so the script didn't recognise it. Your job is to read each one and say which it is.

Before you start, read these sections of `/home/user/sbreader/README.md`: **Inclusion and duplicate policy** (the numbered rules: what the site leaves out of play and why) and **Text and notation conventions** (how question text, math and keys are written). Also read `/home/user/sbreader/docs/audit/INGEST-INSTRUCTIONS.md` (how to clean a scraped question, and how to choose its subject).

## Input

A file of JSON lines, one parsed question per line:

```
{"k": "g0042", "set": "Mira Loma Question Database", "packet": "Sci Bowl 12 #3 Assorted", "qt": "tossup", "n": 12, "s": "phys", "f": "MC",
 "q": "…parsed question text…", "c": {"W": "…", "X": "…", "Y": "…", "Z": "…"}, "a": "…parsed answer…", "l": "X",
 "near": [{"i": 81234, "where": "this set", "played": true, "q": "…", "a": "…"}, {"i": 5521, "where": "NSB Regs", "played": true, "q": "…", "a": "…"}]}
```

`near` lists the stored questions most like it: up to two from the same set and one from anywhere else, with their ids. `packet` is empty when the source file holds several packets and the script couldn't tell which.

## Verdicts

Write exactly one JSON line per input line, in the same order, with the same `k`:

- `{"k": "g0042", "v": "SAME", "i": 81234}`: it is a question the set already stores (`near` with `where: "this set"`), in other words or garbled. Nothing is added.
- `{"k": "g0042", "v": "COPY", "i": 5521}`: it is the same question (same answer, same thing asked) as one stored in another set. It is added to this set's list as not played, pointing to that copy.
- `{"k": "g0042", "v": "NOISE", "why": "…"}`: not a question of its own: a header, instructions, a fragment of a neighbouring question, a question run together with another (when the other is stored), answer text read as a question, or the same question twice in this file. Say what it is in a few words.
- `{"k": "g0042", "v": "KEEP", "s": "bio", "f": "SA", "q": "…", "a": {"t": "…", "ac": […], "rj": […]}, "play": true}`: a real question this set has and the site lacks. Clean it as INGEST-INSTRUCTIONS.md says (fix what conversion damaged, never the content; MC: `"c": {"W": …}` and `"a": {"t": <the keyed choice's text>, "l": "X"}`). Choose the subject by the README's rules (Energy for computer science, non-science, geography and minor history, which are kept and played since November 24, 2026). Then:
  - `"play": true` when the README's rules let it be played. **Work out every calculation and check every fact**; a key that is wrong but clearly fixable is fixed (and say so in `"note"`).
  - otherwise `"x": "<why it isn't played>"` instead of `play`, using one of these reasons where it fits, word for word:
    - `Wrong or unusable: a wrong key, broken text or no single right answer`
    - `Dated: the answer has changed or may change`
    - `The answer is an explanation, not a short answer`
    - `Needs a figure the packet does not have, or a joke question`
    - `A joke question`
    - `A repeat of a question kept elsewhere in the bank` (the same question, said a little differently, as a stored one whose answer differs only in form) (No longer a reason by itself since December 22, 2026: only mass copies and practice-set copies are left out; see "Inclusion and duplicate policy" in the README.)
    or a short sentence of your own when none fits.

  When the parsed answer `a` is empty, the packet's key was lost in the parse. Work it out and play the question only when it is a calculation with one certain answer (say so in `"note"`); otherwise use `"x": "No answer in the packet"` and leave `"a": {"t": ""}`.

  A KEEP whose text is garbled past repair (math lost, words missing) is still kept, with `"x": "Unreadable after conversion"` and the text as best you can make it. Use KEEP with `x` rather than NOISE whenever it is clearly a question of the packet.

Add `"note": "…"` to any line for something worth a second look. Be decisive: most lines should take a minute.

## Output

Write the lines with the Write tool to the output file named in your task (JSON lines, nothing else). Read every input line. Do not modify any other file and do not touch the git repository. Your final reply must be only the word DONE.
