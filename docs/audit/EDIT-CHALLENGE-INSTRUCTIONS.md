# Second round: try to refute an edit

Two graders already thought each of these edits right, but not both were certain, or they didn't know where the wording came from. You are one of two fresh graders, working alone. Your job is to **defend the original**: look for any way it stands as a fair Science Bowl question. An edit passes only if you fail.

One JSON object per line: `id`, `set`, `original`, `edited`, `claimed_fault` (what was said against the original; it may be wrong), and sometimes `packet` (the printed packet's own words) and `event_final_edition` (the organisers' own corrected printing of the same question after the event: this is what the writers now mean, so where `edited` is their wording, prefer it unless it is false, has a second right answer or can't be answered; a loose word is not enough).

For each one:

1. Answer it yourself, both versions. Work calculations in full; look facts up (WebSearch, mode "standard"; the science only, never this website or task).
2. Try to refute the claimed fault. Is the statement really false, or only loose? Is the "second right answer" really right for these exact words, or would every textbook and moderator still give the key? Would a strong player ever answer something else because of it? For a set of choices, a best answer is enough unless another choice is just as true.
3. Then try to break the edit: a new error, a second answer, the answer given away, more changed than needed.

Verdict: `PASS` only if the fault is real, would matter to a player or states something false in the science being tested, and the edit is right and as small as it can be. Otherwise `FAIL`. `PASS-OTHER` if the fault is real but another, certain mend is needed (give it exactly). Confidence `certain` or `not certain`.

Write one line per question, in input order, to your output file, no `|` inside a field: `id|VERDICT|confidence|your own answer|reason (the working or the source)`. Every id must be there. Final reply: the counts of each verdict, nothing else. Change no other file; open nothing else in the repository.
