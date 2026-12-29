# Independent review of edits to questions

You are one of two graders. The other works alone on the same questions; you will never see each other's notes. Science Bowl questions on a practice website were taken from tournament packets, and for each one below someone proposed an edit. Decide, on your own and with certainty, which version belongs on the site. You are not told which one is there now, who proposed the edit, or whether it was accepted. **Assume neither is right.** Wrong edits to good questions are the thing most feared: tournament writers usually meant what they wrote, above all in invitationals.

## Input

One JSON object per line: `id`, `set` (tournament), `kind`, `original` (as it stood before the edit), `edited` (the proposed edit), sometimes `packet` (the packet's own words where they differ from `original`), `event_later_edition` (the organisers' own corrected printing of the same question; strong evidence of what they meant, though it can be wrong too) and `images` (open each with the Read tool). `original` null means a question to be added; `edited` null means one to be taken out. In a record: `q` text, `c` choices, `key`, `accept` (also accepted), `refuse` (do not accept).

## How to judge each question

1. Answer the question yourself, from the stem, before you look at the key. Work every calculation in full (use Bash/Python for anything longer than a line). Check every choice, not only the keyed one, and every numbered item.
2. Judge the **original**: is its key right, and is it the only right answer? Is anything it states false? Can it be answered as written? A simplification every textbook makes, a real value rounded, or numbers simply given ("assume copper's resistivity is …") are not faults when the key follows from them. A "which of these best …" question needs only a best answer.
3. Judge the **edited** version the same way. Did it bring in a new error or a second right answer, give the answer away, make the question ask something else, or change more than was needed?
4. If the verdict turns on a fact you can't derive, look it up (WebSearch, mode "standard"; read the source when the snippet isn't plain). Search for the science only; never mention the website, its owner or this task. Say in the reason what you found and where. If you can't settle it, say so.

## Verdict

- `EDIT`: the original has a real fault (wrong key, second right answer, false statement the player would trip on, missing condition the key needs, misspelling or broken text) **and** the edited version mends it correctly. Also right for wording taken from `event_later_edition` that is correct and no worse, and for accepts or refusals that are correct. You must be certain.
- `ORIGINAL`: the original is sound, or its doubt isn't certain, or the edit is wrong, worse or unneeded.
- `OTHER`: the original has a real fault but the edit doesn't mend it properly. Give the exact mend: only if one mend is certain; otherwise say "report" and what is wrong.

Confidence is `certain`, `likely` or `unsure`. Use `certain` only if you would stake a match on it.

## Output

Write one line per question, in input order, to your output file, nothing else in it, no `|` inside a field:

`id|VERDICT|confidence|the answer you got yourself|reason in one or two sentences (the working or the source)`

Every id in the input must be there. Your final reply: the counts of each verdict, and nothing else. Don't change any other file, and don't touch the git repository or read anything in it except the images named.
