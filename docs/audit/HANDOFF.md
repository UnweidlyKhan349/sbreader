# Handoff: the full review (every question read twice by subagents)

The owner asked for every question's text, key and grading to be reviewed with subagents, keeping in mind a player who types an answer and a moderator who judges it. This file is the procedure and the state. Read it all before continuing.

## What the review does

Each chunk of 300 questions goes through two readers:

1. **Reviewer** (`docs/audit/CHECKER-INSTRUCTIONS.md`): answers every question itself, flags wrong keys, unusable questions and text errors (`a`, `rm`, `q` lines), and for short answers writes what a player would type that a moderator would accept (`alt`) and near misses a moderator would refuse (`not`).
2. **Verifier** (`docs/audit/VERIFIER-INSTRUCTIONS.md`): a second, independent opinion on the reviewer's findings, on the `alt` answers the grader refuses, and on the `not` answers the grader accepts.

Only what both readers agree on is applied:

- a finding both make the same way is applied;
- when both say a question is wrong but disagree on the fix, the question is removed;
- a finding the verifier drops is not applied, but it is read once more (since December 28, 2026; New ingestions, step 9);
- an `alt` the verifier confirms becomes an accepted alternate (`ac`); a `not` it confirms goes on the reject list (`rj`); a wrong accept entry is removed (`rmac`).

The `alt` answers are also how grader gaps are found: a kind of answer refused again and again is fixed in `js/answer-check.js` (see "A second look" in the README's grading section), not accept by accept.

## State

**The review is finished** (December 8, 2026): every question in the bank, the 601 visual questions included, has been read by a reviewer and a verifier (waves 1–24, logged in `docs/data-history.md`), and `node tools/keycheck.js status` shows nothing unchecked. What follows is how it ran; new questions go through it as described under [New ingestions](#new-ingestions).

`node tools/keycheck.js status` shows what is checked (`docs/audit/checked-ids.txt`). The first 31,278 questions were read on an older copy of the bank (November 15–17, 2026) and brought onto `main`'s bank on November 26, 2026, question by question (see data-history); the review continues from there, on top of `main`. The full review started again from zero rather than from the earlier key-only check's list, because it checks more.

Chunks were first cut in this order, 300 questions each: practice, other bowls, team-written tournaments, official DOE sets, school-team sets. Chunks 1–106 are done. What is left was cut again on November 26, 2026 (the bank had grown by the scibowl.com Submissions practice set), numbered from 1 again (in a fresh scratch directory) in the same group order. **Do not re-cut the chunks mid-review**: cut them all at the start (`chunks` skips checked ids, so re-cutting renumbers everything).

```bash
for g in practice other team official school; do node tools/keycheck.js chunks <dir> $g 300; done
```

(`chunks` numbers files after the ones already in `<dir>`.) If the scratch directory is lost, cut again; ids already in `checked-ids.txt` are skipped, so the new chunks hold only what is left.

## The fact check

Done December 24 to 26, 2026 (the last 1,200 biology questions, whose second opinion a safety filter stopped, were graded by another reviewer on a sheet the owner filled in and applied on December 26, 2026; Part 12), on the owner's word ("use agents to help you scan through every single question"): a third reading of every question, for facts only. A **reader** (`docs/audit/FACT-CHECK-INSTRUCTIONS.md`, the smaller model, two chunks each) answers the questions before it is shown the keys; a **verifier** (`docs/audit/FACT-VERIFY-INSTRUCTIONS.md`, the stronger model, five to eight chunks each) judges every finding. Run it with `KEYCHECK_FACTS=1` in front of every `tools/keycheck.js` command: it then keeps its own list of read questions (`docs/audit/fact-checked-ids.txt`), cuts `q_NNN`/`k_NNN` files, and never leaves a question out by itself: whatever the two disagree on, or both call unusable, is in `disputed.txt` to be mended by hand. Read every new key before `apply`. Each part's findings, second opinions and applied lines are kept in `docs/audit/fact-check-2026-12-part*.txt`. `KEYCHECK_FACTS=1 node tools/keycheck.js status` says what is left. When all parts are applied, look for the same question in other sets with the same mistake (18 were found that way). `docs/audit/fact-check-2026-12-pending.txt` holds first-reader findings that nobody has judged yet; it is empty now, and every question is in `fact-checked-ids.txt`.

## One wave

Reviewer agents: one per chunk, `general-purpose`, on the smaller, faster model, in the background, at most 20 at once. Prompt:

> Read the instructions at `<repo>/docs/audit/CHECKER-INSTRUCTIONS.md` and follow them exactly. Input file: `<dir>/in_NNN.txt` (300 lines). Output file: `<dir>/out_NNN.txt`. Do not modify any other file and do not touch the git repository. Your final reply must be only the word DONE.

Then:

```bash
node tools/keycheck.js verify <dir> 59 60 61
```

writes `vin_NNN.txt`. Verifier agents take three chunks each (same agent type and model). Prompt:

> Read the instructions at `<repo>/docs/audit/VERIFIER-INSTRUCTIONS.md` and follow them exactly. With D = `<dir>`, do this for each input file in turn, writing one output file per input file: D/vin_AAA.txt -> D/vout_AAA.txt, … Read every line of each input file. Do not modify any other file and do not touch the git repository. Your final reply must be only the word DONE.

Then:

```bash
node tools/keycheck.js collect <dir> 59 60 61
```

```bash
node tools/keycheck.js apply <dir>
```

```bash
node tools/keycheck.js done <dir> 59 60 61
```

`collect` appends the agreed lines to `<dir>/fixes.txt` and writes disagreements to `<dir>/disputed.txt`; read the `VERIFIER` and `NEW` lines there (few) and add a line to `fixes.txt` by hand where one is clearly right. `apply` changes the bank (a removed question isn't deleted: it moves to `data/removed/<slug>.json` with the readers' reason, so the set list keeps it), syncs the subject files and `data/bank/aliases.json` (`tools/keycheck_sync.py`), rebuilds `meta.json` (`tools/meta-counts.js`), the README and `docs/tournaments.md` counts (`tools/doc-counts.py`) and the asset stamps, and runs `npm test`.

After `apply`, two tests often need attention:

- **Cross-accept snapshot** (`tests/grader-cross-accepts.json`): removing questions shifts which questions the test samples, so new pairs appear. Run `node tools/grader-cross-check.js`, read the new pairs (they should be the same answer said another way, such as `1` for `1 ONLY`), then `node tools/grader-cross-check.js --write`.
- **Sign-flip test**: a new accept written with other operators can let a flipped key pass (`4*pi*epsilon0*G` beside `G/k`). Remove that accept with an `id|rmac|…` line and apply again.
- **Whole-accept test**: an accept that reads as item numbers on a key that labels its parts (`1,2` for `1 RADIAL NODE, 2 ANGULAR NODES`) is refused by the grader; remove it with `rmac`.

A `q` line only changes the question text. A repair to a multiple-choice choice or to key text (a stray "ltech" after "Strontium", `CeF` for `CsF`) is done by hand: `node tools/bank.js unpack <flat.json>`, edit the record's `c` and `a.t`, `node tools/bank.js pack <flat.json>`, `python3 tools/keycheck_sync.py`, then `npm test`.

Keep the trail: append the wave's `out_*.txt`, `vout_*.txt` and `fixes.txt` to the `docs/audit/full-review-2026-11-*.txt` files, then commit and push. A stop hook refuses to end a turn with unpushed work.

Limits: about 15–20 reviewer chunks fit in one five-hour usage window. An agent that hits the limit has usually written its file already; relaunch only chunks with no `out` file. Subagents cannot launch subagents.

## When all chunks are done

1. Update `README.md` (headline counts, subject table, grading section), `docs/tournaments.md`, `docs/data-history.md` (a dated section: questions read, findings, agreed, removed, accepts added, sample checks, what was not verified), `CHANGELOG.md`.
2. `npm test` and `node --test --test-concurrency=4 tests/e2e/*.e2e.js`.
3. Merge `origin/main` normally (never force-push; other sessions land changes there; `CHANGELOG.md` conflicts keep both sides, then re-run `python3 tools/keycheck_sync.py`, `node tools/meta-counts.js`, `node tools/stamp-assets.js`).
4. Tell the owner which grading policies changed (listed under "A second look" in the README) and what was and wasn't verified. Do not open a pull request unless asked.

## New ingestions

Since December 8, 2026, every ingestion gets this full audit before it is finished: a new tournament, more packets of one already in the bank, or any other batch of questions. Ingesting is not done until every new question is in `checked-ids.txt` and its set is noted by `tools/answer-scan.js`.

1. Ingest as usual (`tools/ingest/`, `docs/audit/INGEST-INSTRUCTIONS.md`), then `node tools/keycheck.js status` to see the new unchecked questions.
2. Cut them into chunks in a fresh scratch directory (`node tools/keycheck.js chunks <dir> all 300`) and run them through the waves above: reviewer, `verify`, verifier, `collect`, read `disputed.txt`, `apply`, `done`.
3. Visual questions too: the reviewer and the verifier open each question's image (`data/img/…`, listed in the record's `im`) and read the question with it, checking that the picture is there, is the right one, and that the key matches what it shows.
4. Subjects too (since December 20, 2026, the owner's rule): the reviewer checks each question's subject and proposes a move with an `id|s|SUBJECT|reason` line, the verifier agrees with `id|s|SUBJECT` or drops it, and `apply` files the question there through `tools/subject-apply.js`, which writes the `"printed→filed"` override when the packet printed another science. A reputable tournament's printed science (isobowl.com's, MIT's, Stanford's, the DOE's) is trusted unless the question is unmistakably another science.
5. **Wrong questions: try to fix them first** (the owner's rule, December 23, 2026): no question is dropped as wrong until its original packet has been read (page image, picture, the questions around it) and a repair of its words, choices or key has been tried. Say in its `x` what makes a repair impossible. Easy, obvious fixes are made, not left out: a wrong key with one clear right answer is corrected (`a`), a slip in the wording repaired (`q`). A corrected key does not keep the old answer as an accept when that is obviously wrong (the owner's rule, December 21, 2026).
6. **Scan the answers both ways** (the owner's rule, December 23, 2026): after `node tools/meta-counts.js`, run `node tools/answer-scan.js <slug>` on every set that gained questions. It types right answers and lists the ones refused, and wrong answers and lists the ones taken. Read every line. A mistake is fixed in the grader (when other questions could have it) or in the question's accepts; the rest is the same answer in other words, or Close or wrong on purpose (README, Answer grading). Then `node tools/answer-scan.js read <slug>`; `npm test` fails until the set is noted. After a big set also run `node tools/look-alikes.js`: answer words that are one or two letters from another answer join the grader's list, so one isn't Close for the other.
7. **Scan the text** (December 23, 2026): `node tools/question-scan.js <slug>` lists known misspellings, two choices that read the same and leftover labels. Add any other misspelling a reader finds to `tools/misspellings.json`, so the whole bank is checked for it. Read each "do not accept" too: one that is itself the right answer (2i – 2 for –2 + 2i) is an accept, unless the question asks for one form.
8. Add the wave to the trail files and a sentence to the ingestion's entry in `docs/data-history.md` (questions read, removed, keys fixed, accepts added, subjects moved), and tell the owner every judgment call: each subject move, each key changed on a reader's reasoning, each question left as it was although a reader doubted it.
9. **Read what was dropped** (since December 28, 2026): the verifier sees only what the reviewer raised, and a finding it dropped used to be gone for good. Read every dropped finding and doubt again beside its question. If the question states something false, has two right choices or can't be answered as written, and a few words mend it for certain, mend it (since the same day, the owner's rule: work it out, read the original packet and check the deciding fact in a source first, above all for an invitational tournament; a doubt is often wrong itself, as several of the first 229 repairs were). What is fair but has no single fix, or isn't certain, goes to the owner, with the question written out. The first such reading covered the whole fact check: `docs/audit/third-look-2026-12-28.md`.
10. **Two graders on every edit** (the owner, December 28, 2026): once questions' words, choices or keys have been changed, give every change to two separate graders who don't see each other's notes (`docs/audit/EDIT-REVIEW-INSTRUCTIONS.md`), then every change either of them wasn't certain of to two fresh ones told to defend the packet (`docs/audit/EDIT-CHALLENGE-INSTRUCTIONS.md`). Tell them when the wording is the event's own later edition. An edit both aren't sure of goes back to the packet's words. Players' "I was right" clicks and reports are judged the same way (`docs/audit/CLICK-REVIEW-INSTRUCTIONS.md`).

What this doesn't catch is a fault the first reader never noticed. Only a second reader who answers every question without seeing the first one's notes would, at about twice the reading; the owner hasn't been asked for that yet as of December 28, 2026.

## Repo rules

- Work on the given branch only. No model names in commits, PRs or code.
- Never edit `data/bank/` by hand; use `tools/keycheck.js apply` or `tools/bank.js unpack`/`pack`.
- Never hand-edit `meta.json` counts; `tools/meta-counts.js` rebuilds them, and the frequency lists with them. Run it last in every ingestion, so the lists count the new questions (the owner's rule, December 31, 2026).
- The README's inclusion rules apply to anything touched ("Inclusion and duplicate policy"). Dated facts are removed, not repaired. Place-name geography, minor history and non-science are no longer removed for that reason (rules 6 and 7, since November 24, 2026): they stay under Energy, except the Energy trivia rule 8 leaves out. (Until December 20, 2026 this line still said they were removed.)
- Visual questions are read with their pictures (step 3 under New ingestions). (Until December 20, 2026 this line still said they were skipped.)
