# Rebuilding the question bank from its sources

The bank (`data/bank/`) can be rebuilt from the repository: the source packets are downloaded again, read by the parser here, and the corrections recorded in `corrections/` are applied on top. The result is checked byte for byte against `data/bank/`.

The original ingestion scripts (2025–2026) ran in a scratch directory and were never committed, so this is a new pipeline written in November 2026. It doesn't replay how each question was first ingested. It reads the same sources, and everything the sources alone don't give is recorded as a correction, question by question. That covers keys fixed by hand, notation evened out, questions merged, reworded or recategorized (see [docs/data-history.md](../../docs/data-history.md)), plus the ids and anything the parser gets wrong. The report says how much of the bank comes straight from the sources.

**Wrong questions: try to fix them first** (the owner's rule, December 23, 2026): a question the pipeline reads wrong or garbled isn't left out until it has been read beside its original packet and a repair of its words, choices or key has been tried. See the README's Inclusion and duplicate policy, rule 1.

## Steps

Needs Node 18+, `pdftotext` (poppler-utils: `apt-get install poppler-utils`) and network access. Downloads go to `.ingest/` (git-ignored, about 800 MB; the first fetch takes 20–30 minutes).

```bash
node tools/ingest/fetch.js          # 1. download every source packet (a second run retries failures)
node tools/ingest/extract.js        # 2. PDFs, .doc, .docx, .odt, .pptx and text files -> plain text
node tools/ingest/build.js --check  # 3. parse, apply the corrections, compare with data/bank/
node tools/ingest/build.js --write-bank   # or write the rebuilt bank to data/bank/
```

Add `--only <slug>[,<slug>]` to any step to work on some tournaments.

`build.js` without flags prints, per tournament, how many questions come straight from the source, how many from the source with corrections, and how many are kept whole (no source to read).

As of November 25, 2026 (106,366 questions, every source fetched): **45.0%** come straight from the sources, **41.5%** from the sources with corrections (most often a key's capitals or a notation the bank evens out: `10^5`, `K^(+)`, `π`), and **13.5%** are kept whole. Of those 14,368: 4,612 the parser misses in a packet it otherwise reads; 3,801 in files it reads nothing from (scanned PDFs with no text layer, such as LOST 2; NOSB's form layout; a link to a whole repository); 3,319 in GitHub files and 1,440 in Drive files and Google Docs laid out in ways it doesn't know yet; and 1,089 from speriphery.com, which isn't fetched. The corrections take 13 MB. The whole rebuild (`--check`) takes about 10 seconds once the files are downloaded and extracted.

## Files

| File | What it is |
|---|---|
| `sources.json` | Every tournament and, in bank order, its packets: round label `rl`, round `r`, source link `u`, question count `n`. Written by `node tools/ingest/sources.js` from the bank. |
| `corrections/<slug>.json` | One line per question, per packet, in bank order: `{"i": id, "m": parsed record (-1: none), "set": {field: value}, "del": [field], "order": [...]}`. Fields are top-level keys, or `a.t`, `a.l`, `a.ac`, `a.rj`, `c.W` … `c.Z`. |
| `fetch.js` | Step 1. How each kind of link is fetched is in its header comment. |
| `extract.js` | Step 2. |
| `parse.js` | Packet text, and isobowl's and scibowldb's structured records, to question records. Each record also has `ps`, the subject label as the packet prints it ("GENERAL SCIENCE", "BIOL"), which the bank doesn't take (`build.js` copies only the question fields) and `tools/packet-subjects.js` reads for the set pages, and `raw`, the question exactly as the file prints it (`{s, q, a, note, c, cl}`: subject, text, answer line, what's under it, choices and their letters), which `tools/packet-wording.js merge` reads for them. |
| `build.js` | Step 3: matching, corrections, rebuilding, the report. |
| `lib/` | Shared paths, a small zip reader for Office files, and a reader for old binary Word files (`doc.js`). |

## New packets on isobowl.com

`node tools/isobowl-compare.js` lists every tournament there with the rounds it serves and how many of its questions the bank has, and in which set. Run it before ingesting: a new name can be a set the bank already has (the Hawaii Science Bowl Tournament, released there on December 28, 2026, is HSBT 2026). With a tournament's address name it shows each question worded or keyed differently, which is how an event's own later corrections are found.

A tournament that comes out round by round is added with `node tools/ingest-isobowl-rounds.js` (`fetch`, then `prep <dir>`, ready the text as in `docs/audit/INGEST-INSTRUCTIONS.md`, then `add <dir>`). It adds only the rounds the bank doesn't have, so the same three steps are run again when more open.

## New questions need a full audit

Questions added to the bank (a new tournament or more packets) are read twice, by a reviewer and a verifier, before the ingestion counts as finished, visual questions with their pictures. Each new set is also scanned for wrong answers graded right and right answers refused (`node tools/answer-scan.js <slug>`, then `read <slug>`; `npm test` checks). See [docs/audit/HANDOFF.md](../../docs/audit/HANDOFF.md#new-ingestions).

## After changing the bank

A hand edit to `data/bank/` (or a new tournament) has to reach the corrections, or `--check` reports the tournament as different:

```bash
node tools/ingest/sources.js                              # if packets or tournaments changed
node tools/ingest/fetch.js --only <slug> && node tools/ingest/extract.js
node tools/ingest/build.js --write-corrections --only <slug>
```

For a new tournament, then write what its set and packet pages show, and check its links:

```bash
node tools/packet-wording.js merge report.json --only <slug>   # read the report: every place the words differ
node tools/packet-subjects.js
node tools/link-check.js --only <slug>                         # --write fixes the sure ones, --urls tries each address
node tools/meta-counts.js                                      # counts, stamps and the frequency lists
```

Every ingestion updates the frequency lists (the owner's rule, December 31, 2026). `meta-counts.js` does it (`data/frequency.json` and the pages in `frequency-list/`), so run it again after the audit's last fixes, and commit both.

`tools/keycheck.js apply` writes the corrections for the tournaments it changed (with `--only`, since December 17, 2026: it used to rebuild every tournament, which records the questions of any tournament whose packets aren't downloaded as kept whole).

`--write-corrections` matches each question to its parsed record (the record its corrections already name, while that's still the same toss-up/bonus with the same number, some shared wording or the same answer; else same toss-up/bonus and number, else the closest wording; since December 20, 2026, when writing 1,146 questions' spoken math in notation had cut or mixed up 95 links to their packets), stores the differences, and checks that they rebuild the bank exactly before it finishes. A better parser means smaller corrections: after changing `parse.js`, rerun `--write-corrections` for every tournament and compare the report.

## What can't be fetched

- **speriphery.com** (`u` = `https://speriphery.com/query`): its question table is only reachable through the site's own app, not a published download, so those questions are kept whole in the corrections.
- **Packets that were sent as files** and never posted (the user's desktop archive, the HSBT zip): the same.
- **Links that have since gone dead**, private Drive files and files that aren't documents: listed in `.ingest/fetch-log.json` and `.ingest/extract-log.json`. Their questions are kept whole. (In the November 2026 run every link answered.)
- **Scanned PDFs** (no text layer): there's no OCR step, so their questions are kept whole.
- **Figures** (`im`): the images are in `data/img/` and their names are part of the corrections; they aren't cut out of the packets again.
