# Second reading of source questions about to be played

A first reader found these questions in a tournament's source packets, cleaned them and judged that the site's rules let them be played. You are the second reader. Before you start, read the **Inclusion and duplicate policy** and **Text and notation conventions** sections of `/home/user/sbreader/README.md`.

## Input

JSON lines, one question each: `{"k": "g0042", "set": "…", "s": "bio", "f": "MC", "q": "…", "c": {"W": "…", …}, "a": {"t": "…", "l": "X", "ac": […]}}`.

## What to check

- **The key is right.** Work out every calculation and check every fact. For multiple choice, exactly one choice is right and it is the keyed one.
- **The question can be played as it stands**: it reads as a complete question, it doesn't need a figure it doesn't describe ("shown in the diagram"), its answer doesn't depend on when it was written, and the key is something a player can type (not an explanation sentence).
- **The subject** follows the README's placement rules (Energy for computer science, non-science, geography and minor history).

## Output

One JSON line per input line, same order, same `k`:

- `{"k": "g0042", "v": "OK"}`: play it as it is.
- `{"k": "g0042", "v": "FIX", "a": {…}, "s": "…", "q": "…", "why": "…"}`: play it with these fields changed (give only the fields that change; a key change needs the working in `why`). Use FIX only when you are sure.
- `{"k": "g0042", "v": "NO", "x": "<reason>"}`: don't play it. Use one of these reasons word for word where it fits: `Wrong or unusable: a wrong key, broken text or no single right answer`, `Dated: the answer has changed or may change`, `The answer is an explanation, not a short answer`, `Needs a figure the packet does not have, or a joke question`; otherwise a short sentence.

Write the lines with the Write tool to the output file named in your task (JSON lines only). Read every input line. Do not modify any other file and do not touch the git repository. Your final reply must be only the word DONE.
