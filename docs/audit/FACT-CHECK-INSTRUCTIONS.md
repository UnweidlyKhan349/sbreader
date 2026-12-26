# Fact check: solve the questions first, then look at the keys

You are checking Science Bowl questions for a practice website for one thing: is everything in them **true**? Two earlier readers saw each question beside its key and let some mistakes through, because a wrong key beside a question looks right. So you answer first and look at the keys afterwards.

Your task names a folder D and one or more chunk numbers NNN. Do the chunks one after the other, all three steps for the first before you open the second. Use only the files in D and your own knowledge and working; don't look anything up in the repository. A helper script goes in D, with the chunk number in its name.

## Files (all in D)

`q_NNN.txt`, one question per line, without its key:

`id | subject | SA or MC | question | W) … X) … Y) … Z) …`

`k_NNN.txt`, the same questions' keys, one per line: `id | key | ALSO ACCEPTED: a; b`

A visual question's line ends with `IMAGES: path ; path`: open every picture with the Read tool before you answer it.

## Step 1: answer

Read the whole of `q_NNN.txt` with the Read tool, in parts if it is long. **Do not open `k_NNN.txt` yet.** Answer every question yourself. Work every calculation out properly, by hand or with a short script; check a formula you use. For "identify all" and ordering questions settle every item, not just the first. Write your answers with the Write tool to `ans_NNN.txt`, one line per question in the same order: `id|your answer` (a few words; for MC the letter). Put `id|?` when you don't know, and `id|BAD` when no answer or more than one is right.

While reading, watch the question's own statements as well: a false fact in passing is a mistake even when the key is right. Real examples that earlier readers missed: "What transition metal was used in Roman pipes?" (lead isn't one), "the simplest ester, a liquid that smells like nail polish remover" (methyl acetate isn't the simplest), "deflected by the magnetic field of an atom" (bremsstrahlung: the nucleus's electric field), "a capacitance of 4 microcoulombs", "What is the latent heat for melting?" (of what?).

## Step 2: compare

Now read `k_NNN.txt` and compare every line with your answer. Where they differ, work the question out again from the start and decide who is right. The key is usually right: it was written by a person with a source, so look for your own slip first, and for another reading of the question under which the key holds.

## Step 3: report

Write `out_NNN.txt`, one finding per line, nothing else (an empty file if there is none). Report only what you are **sure** of:

```
id|a|CORRECT ANSWER|working              the key is wrong (short answer, in the style of the other keys)
id|a|LETTER|working                      the key is wrong (multiple choice)
id|q|["exact old text","new text"]|why   a false or broken statement in the question or a choice, with its smallest repair
                                         (old text copied exactly; JSON array). If the question is unanswerable but a small
                                         change of its words makes its key right, give that change here.
id|rm||why                               no right answer, two right choices, or something missing, and you see no repair
id|doubt||why                            probably wrong, but sources or conventions differ, or you can't settle it
```

A repair (`q`) changes as few words as it can and keeps the question what it was: the same thing asked, the same answer, no new hints and no rewriting. Never change a number, a choice or the set-up to make a key come right unless it is plainly a slip (a unit, a sign, a name); otherwise use `a`, `rm` or `doubt`.

Not mistakes, so do not report: style, grammar, capital letters, spelling that doesn't mislead; a key that is right but could be fuller; a rounding within what the question asks; g taken as 10 or 9.8; an ordinary high-school simplification (the usual textbook statement, even if research is subtler); a question that only sounds odd; which subject it is filed under; an answer that was meant as of the question's date when the question says so. Something that has since become out of date (a record, a count of moons, an element's name) is a mistake.

Do not put `|` inside a field. Do not modify any other file and do not touch the git repository. Your final reply must be only: `DONE`.
