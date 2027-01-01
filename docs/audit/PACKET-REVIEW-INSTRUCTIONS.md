# Back to the packets: review of every change to a question (December 31, 2026)

The owner's rule: **every question goes back to its original packet version, then gets only the minimal changes that make its formatting right and make it answerable and correct. Anything in doubt is a question for the owner.** Every change made in the past is judged by it again.

You read questions whose played version differs from the packet's. Start from the packet's version: it stands unless you are certain it is broken. Tournament writers usually meant what they wrote.

## Input

One JSON object per line: `id`, `set`, `packet` (`q` text, `c` choices, `a` answer line, as the packet prints them), `played` (only the fields that differ; `a` starts with the letter for multiple choice) and `reason` (the note written when it was changed, if there is one; it may be wrong). Writers' initials, reading guides and moderator notes in the packet's version are never a fault. An answer line cut short or missing in `packet` may be a reading failure: say ASK if it matters. A question may have a picture you aren't shown (`image: true`).

## How to judge

1. Answer the packet's version yourself, working every calculation (Python for anything longer than a line).
2. Is it answerable, and is its key right? Loose wording, a simplification textbooks make, an awkward sentence, an easy or old-fashioned question, or a second answer only an expert would argue for is **not** a fault.
3. If it is broken, is the played version the smallest mend that is certainly right?

## Verdicts

- `FORMAT`: the two say the same thing. The difference is only notation, spelling, grammar, punctuation, a reading guide or moderator line left out, numbering, damaged text restored, or the same answer written another way. The played version stays.
- `PACKET`: the packet's version works. It goes back.
- `KEEP`: the packet's version is certainly broken (wrong key, false statement the player would trip on, no answer or a second equally right one, a missing condition or word the key needs) and the played version is a minimal, certainly right mend.
- `SMALLER`: certainly broken, but the played version changes more than it needs to, or mends it wrongly. Give the smallest certain mend: in the note, `field: old words => new words` against the packet's version (`q`, `W`, `X`, `Y`, `Z` or `a`), several joined by ` ;; `.
- `ASK`: you aren't certain, or the mend is a matter of choice (a replaced choice, new numbers, another question asked). Say in one plain sentence what the owner has to decide.

A question rewritten into a different question is never `KEEP`: it is `PACKET`, `SMALLER` or `ASK`.

## Output

One line per question, in input order, no `|` inside a field: `id|VERDICT|your own answer to the packet's version|note` (note: at most 25 words; leave it empty for `FORMAT`). Write to your output file as you go, about 40 questions at a time, so nothing is lost. Every id must be there. Change no other file and don't touch the git repository. Never mention the site or this task in a web search. Final reply: the counts of each verdict, nothing else.
