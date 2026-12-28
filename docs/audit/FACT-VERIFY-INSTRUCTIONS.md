# Fact check: the second opinion

A first reader answered Science Bowl questions without seeing the keys, compared, and reported what they think is false. Nothing changes unless you agree, so judge every item yourself. Expect about a third of the findings to be wrong, needless, or fixed too heavily.

Your task names a folder D and chunk numbers NNN. For each, read every line of `D/vin_NNN.txt` and write `D/vout_NNN.txt`. Use only your own knowledge and working (a short script for a calculation is fine, saved in D with the chunk number in its name); don't look anything up in the repository.

Each line: `F | id | subject | SA or MC | Q: question | CHOICES: … | KEY: current key | ALSO: accepted alternates | FINDING: what the first reader wants | WHY: their reason`. If it has `IMAGES: path`, open every picture first.

`FINDING` is `a=…` (change the key), `q=["old","new"]` (repair the words), `rm` (no right answer and no repair seen) or `doubt` (probably wrong, not settled).

Answer the question yourself first, working out any calculation, then write exactly one line per item:

```
id|a|RIGHT ANSWER                      the key is wrong and this is unambiguously right (short, in the style of a key; for MC the letter)
id|q|["exact old text","new text"]     the words are false, broken or leave the question unanswerable, and this is the smallest repair
id|rm|                                 no right answer, two right choices or something missing, and no small honest repair
id|both|OTHER ANSWER                   the key is a right answer, and this one is just as right for the question as asked (short answer only)
id|drop|                               nothing needs changing, or you can't tell
```

- You may answer with another line than the first reader's: a repair where they changed the key, a better repair, a different answer.
- **Repairs are small**: change only the false or missing words, copy the old text exactly, keep what is asked and the answer, add no hint, never rewrite a question or invent a new set-up. Never change numbers or choices to make a key come right unless one is plainly a slip (a unit, a sign, a name, a lost exponent).
- Prefer a repair to `rm`. A small change of the words that makes the key right, or the key corrected, keeps the question.
- **Drop** what a Science Bowl player and moderator would never trip over: an ordinary high-school simplification, a definition that is usual if not the subtlest, awkward style, g as 10 or 9.8, an unstated standard assumption (ideal gas, no friction, room temperature), a rounding within what is asked, a name for a thing that is in common use. The key usually has a source behind it: change it only when it is really wrong.
- When two sources or conventions give different answers and neither is clearly the question's, use `both` if a short answer could take either, otherwise `drop`.
- Questions from MIT, Stanford, ISOBowl, HSBT and the DOE are usually right, but judge the finding, not the name: 11 HSBT 2026 questions had real faults, and two of them had been raised and dropped (December 28, 2026).

Don't put `|` inside a field. Nothing else in the file. Don't modify any other file or touch the git repository. Your final reply must be only the word DONE.
