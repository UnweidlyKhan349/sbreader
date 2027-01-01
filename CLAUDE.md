# SB Reader

Static Science Bowl practice site (https://sbreader.org): plain HTML/CSS/JS, no build step, no framework, no server of its own. PeerJS and supabase-js come from jsDelivr at pinned versions; Bootstrap's stylesheet is a copy in `css/bootstrap.min.css` (5.3.8). Multiplayer is peer to peer (PeerJS); accounts, room lists and stats use Supabase (`supabase/schema.sql`). The domain (GoDaddy), GitHub Pages, Supabase, the Cloudflare TURN relay, Google Analytics and Search Console are all set up and running (README, Deploying): don't tell the owner to set them up. The README is the full reference (features, grading rules, data format, deploying), and `docs/` holds the rest; see "Before any change" below.

## Before any change

The owner's rule (December 16, 2026): **consult the README and the documentation before every change**, code or data, however small, and before saying how something works. Behavior and policy are written down there, and a change that looks like an obvious fix can break a rule in a section you didn't read.

- Grep the README and `docs/` for the feature, file, setting or kind of question you're touching (`grep -n -i '<term>' README.md docs/*.md docs/audit/*.md tools/ingest/README.md`) and read every section that comes up, not just the first.
- Always read the README section for the page or feature you change (Pages and features, Keyboard shortcuts, Architecture, Accounts, Deploying …).
- Grading (`js/answer-check.js`): read all of "Answer grading" in the README.
- Questions or data: read the README's Data format, Visual questions, Inclusion and duplicate policy, Text and notation conventions and Known limitations, and "Project conventions and hard-won lessons" at the end of `docs/data-history.md`. Ingestion: also `tools/ingest/README.md` and `docs/audit/HANDOFF.md`.
- Multiplayer: read the README's Multiplayer, Multiplayer networking and Multiplayer relay sections.
- If the docs and the code disagree, find out which is right, fix the other, and tell the owner.

## Layout

- Pages are top-level `*.html`; links have no `.html` (`solo`, `database?tournament=…`), as GitHub Pages serves them.
- `js/data.js` (`SBData`): loading the bank, question cards, filtering, search, packet order. Shared by every page.
- `js/answer-check.js` (`SBAnswer`): the grader. `js/mp-rules.js`: multiplayer message validation. Both run under Node for the tests.
- `js/solo.js` (Play), `js/multiplayer.js` (+ `peer.js`, `rooms.js`), `js/database.js` (Database search), `js/play-common.js` (shared by Play and Multiplayer).
- `data/bank/<slug>.json`: one file per tournament; `data/meta.json`: tournaments, counts, content stamps; `data/bank/aliases.json`: removed duplicates' ids → the kept copy's; `data/frequency.json`: the frequency lists. `node tools/bank.js unpack`/`pack` converts to and from a flat record list for editing.
- `tools/ingest/`: the pipeline that rebuilds the bank from the source packets (see its README).
- `tools/`: maintenance scripts (stamps, page builds, audits). `docs/data-history.md`: how the bank was built and cleaned.

## Commands

- `npm test`: unit tests (grader, data shape, multiplayer rules, search). Run after any JS or data change.
- `npm run test:e2e`: browser tests (Playwright, Chromium). Run after UI changes (a few minutes). One file: `node --test tests/e2e/play.e2e.js`.
- Syntax check, as CI does: `for f in js/*.js tests/*.js tests/e2e/*.js tools/*.js sw.js; do node --check "$f"; done`
- After editing any file under `js/` or `css/`: `node tools/stamp-assets.js` (the `?v=` stamps in every page; a unit test fails otherwise).
- After changing the bank or adding a tournament: `node tools/meta-counts.js` (counts and stamps in `meta.json`, the question and tournament counts on the home page, and `data/frequency.json`; `npm test` fails if any is stale).
- Then `python3 tools/doc-counts.py` (the counts written in the README and `docs/tournaments.md`; `tests/readme-counts.test.js` fails if any is stale).
- Local server: `python3 -m http.server 8000`.

## Conventions

- **Use your own judgment, and be transparent about it** (the owner's rule, December 20, 2026). Where the docs don't settle something (a question that looks wrong, a subject, an ambiguous request), decide for yourself, but always tell the owner what you saw, what you thought and what you did, in your summary, for every judgment call, however small. A question that is wrong with an easy, obvious fix is fixed, not just reported; anything less clear-cut is reported for the owner to decide.
- **Wrong questions: try to fix them first** (the owner's rule, December 23, 2026): a question that is wrong, garbled or missing something is left out only after a real attempt to repair it. Read it beside its original packet (the page image, the picture, the questions around it), then mend the words, the choices or the key, or ask in words for the same fact its lost picture showed. The packet pages keep the packet's own words. Only what has no sound fix stays out, with the reason in its `x`.
- **The packet's version first, then only minimal changes** (the owner's rule, December 31, 2026): a played question is its original packet's, changed only as far as its formatting has to be right and it has to be answerable and correct. Anything in doubt is a question for the owner, not a change. It applies to past changes too (`docs/audit/PACKET-REVIEW-INSTRUCTIONS.md`), and where an older rule here allows more, this one wins.
- **Be very sure before changing a question** (the owner's rule, December 28, 2026): before you change a question's words, choices or key, work it out in full, read it beside its original packet, and look the deciding fact up in a source. Hold invitational tournaments to the highest bar: their writers usually meant what they wrote. Change it only if the packet's version is plainly wrong, has a second right answer or lacks something the key needs, and the mend is certain; change as few words as you can. Keep the numbers a question gives when its key follows from them. If you aren't very confident, leave the packet's version and tell the owner. (99 of 229 repairs went back that day because they didn't meet this.)
- **Quote the question, not just its number** (the owner's rule, December 28, 2026): whenever you mention a question to the owner, write out its text and answer (shortened if long) and its tournament. A number alone, such as 84944, means nothing to them.
- **A corrected key doesn't keep the old one** (the owner's rule, December 21, 2026): when you change a question's answer, don't leave the previous answer as an accept if it is obviously wrong.

- Write comments, README and CHANGELOG entries in plain words about what the user sees and why, as the existing ones do. Date notes about removed behavior ("removed on November 22, 2026").
- Every user-visible change gets a CHANGELOG line (newest last); data changes go in `docs/data-history.md`.
- **Update the README in the same commit as every change** (the owner's rule, December 16, 2026). A change isn't done until the README says what the site now does: search it (`grep -n`) for the feature, file, setting, count or behavior you touched and fix every place that mentions it, not just the main section. When you remove or rename something, grep for its old name and update or date every mention ("removed on …"). New files go in the Architecture list. If nothing in the README needs to change, say so in your summary to the owner.
- Use QB Reader's equivalent page as the guideline and keep behavior close to it unless told otherwise. Where SB Reader can do clearly better, or QB Reader's behavior is really a bug, do the better thing and say so.
- New pages copy the shared `<head>` (analytics, icons, manifest, theme colors) and have exactly one `<h1>` (hidden with `visually-hidden` if the page shows no title); `tests/page-heads.test.js` checks both. Indexable pages go in `sitemap.xml`.
- Multiplayer: whoever runs the game ("host"/coordinator) validates every message with `SBMpRules.cleanHostMessage`. Never trust a client's message.
- Don't hand-edit `?v=` stamps or `meta.json` counts; use the tools above.
- The set and packet pages always show the packet's own text for every question, played or not: question, subject, choices, answer line, writers' tags and notes, with only minimal changes (obvious typos, formatting, missing symbols) where the question couldn't be read otherwise (the owner's rule, December 21 and 22, 2026). For a new tournament, run `node tools/packet-wording.js merge <report.json> --only <slug>` and `node tools/packet-subjects.js`. After a commit that changes any question's words (text, choices, key or shown accepts), run `node tools/packet-wording.js record <commit>`. Then `node tools/meta-counts.js`, and commit the result (`tools/keycheck.js apply` does it for its own repairs).
- Every packet, question and set link must open the right file, page or line (the owner's rule, December 22, 2026). After an ingestion or a change of links, run `node tools/link-check.js` (it reads `.ingest/`), then `node tools/site-links.js --external`. An address that opens isn't enough: the file has to hold the question.
- Every ingestion (a new tournament, more packets, any batch of questions) gets a full audit before the work is done: every new question, visual ones with their pictures, read by a reviewer and a verifier as in `docs/audit/HANDOFF.md` ("New ingestions"). `node tools/keycheck.js status` must show nothing unchecked.
- Every ingestion is also scanned for false positives and false negatives (the owner's rule, December 23, 2026): `node tools/answer-scan.js <slug>`, read every line, fix each mistake in the grader or the question's accepts, then `node tools/answer-scan.js read <slug>`. After a change to the grader, run `tools/false-positives.js` and `tools/false-negatives.js` on the whole bank.
- A root is written as its packet writes it (the owner's rule, January 1, 2027): `sqrt(3)` where the packet types "sqrt", √3 only where the packet has the symbol. A root spelled out in words ("the square root of 7") is still written √7, as all math read aloud is. README, "Write math in notation".
- A "do not accept" that is itself the right answer is taken (the owner's rule, December 23, 2026: 2i – 2 for –2 + 2i). The packet's refusal stands only when the question asks for one form, or the refused answer is really something else. A person's surname alone is right too (`Curie`), unless the question asks for the full name.
- Part of a name is right when the question says the rest or it can only mean the whole (the owner's rule, December 24, 2026: `milankovitch` for MILANKOVITCH CYCLES); a part that could be something else stays Close (README, "Part of a name that can only mean the whole").
- No regex lookbehind (`(?<=`, `(?<!`) in anything the site serves: iPhones before iOS 16.4 can't load the script. After a change to layout, touch or Multiplayer's connection, run the Phones workflow (`tests/phones/`).
- Every ingestion updates the frequency lists (the owner's rule, December 31, 2026): run `node tools/meta-counts.js` once the new questions are in their final form, and commit `data/frequency.json` and `frequency-list/` with them.
- Every ingestion also runs `node tools/question-scan.js <slug>` (misspellings, two choices alike, leftover labels); a misspelling a reader finds goes in `tools/misspellings.json`.
- A rule the owner gives about one question or a few applies to every question: search the whole bank for the same case, fix those too, and say how many there were (the owner's rule, December 22, 2026).
- Deploys happen from `main` only, after CI passes (`.github/workflows/deploy.yml`). Don't push to `main` or merge into it without the owner's explicit permission for that merge (the owner's rule, December 31, 2026): a "yes" to other work isn't one.
