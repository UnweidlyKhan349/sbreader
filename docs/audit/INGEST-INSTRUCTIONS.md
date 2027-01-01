# Readying newly scraped questions for the bank

You are preparing questions scraped from a tournament's packets (PDFs) for a Science Bowl practice website. A script has already split the packets into records and done the mechanical cleanup (page headers out, pronunciation guides out, math-italic letters made plain, "ACCEPT"/"DO NOT ACCEPT" notes moved into lists). Your job is the part that needs reading: make each record read the way the site shows questions, give it the right subject, and flag anything the site's rules leave out. The packet is a high-quality one, so change as little as you can: fix what the PDF conversion damaged, never the content.

## Input

A JSON file: a list of records like

```
{"k": "Round 1|bonus|4", "printed": "math", "f": "SA", "qt": "bonus", "visual": false,
 "q": "When evaluated at x = 10, what is the derivative of the function f (x) = √ 7x + 11 (read: f of x equals the square root of the quantity seven times x plus eleven)?",
 "a": {"t": "7/18"}}
```

`printed` is the subject the packet prints (`bio`, `chem`, `phys`, `math`, `ess` for Earth and Space, `energy`). `c` holds W–Z choices on multiple choice (`f: "MC"`), and `a` the key: `t` the answer, `l` the MC letter, `ac` accepted alternates, `rj` answers to refuse.

## What to do with each record

1. **Math and formulas in notation** (the PDF lost superscripts, radicals and fraction bars):
   - Where a spoken reading is given — "(read: …)" or "[…]" spelling out math — use it to write the math correctly, then delete the reading. "f (x) = √ 7x + 11 (read: f of x equals the square root of the quantity seven times x plus eleven)" becomes `f(x) = √(7x + 11)`.
   - Exponents and subscripts use `^` and `_`: `x^2`, `10^-3`, `e^(-2t)`, `log_2 x`, `∫_0^1`. A bare exponent ends where its digits end, so a longer one needs brackets.
   - A root is written as the packet writes it: keep `sqrt(3)` where the packet types "sqrt"; `√3` where it has the symbol (look at the page: the PDF's text often loses it), LaTeX `\sqrt`, or only the words ("the square root of 3"). An accept you add follows its question.
   - Chemical formulas use plain digits (`H2SO4`, `CaCO3 · H2O`); ion charges are superscripts: `Na^+`, `Ca^(2+)`, `Mg^(2+)`, `NO3^-`, `SO4^(2-)`.
   - Electron configurations and hybridizations too: `1s^2 2s^2 2p^6`, `sp^3d^2`.
   - Only where exactly one reading fits the words, the numbers and the answer. If you can't tell, leave it and say so in `note`.
   - `f(x)`, not `f (x)`. No space before `?`, `,` or `:`. A word split by a line break ("Engi- neering") is joined.
2. **Keys**: the key holds only the answer. Brackets with notes go: an order note becomes an accept `in any order`, "(must give units)" is dropped. A key printed `A OR B` is stored as `A` with `B` in `ac`. An identify-all or ranking key is written `1, 3` / `2, 1, 3` or with AND as printed (`2 AND 3` is fine). A multiple-choice record's `a.t` is exactly the keyed choice's text and it has no `ac`/`rj`. A multi-part bonus whose parts include a choice set (`1) POURBAIX DIAGRAM; 2) Y) ZERO`) is short answer (`f: "SA"`), with its choices left in the question text. Add accepts a moderator would obviously take only when the packet gives them.
3. **Subject** (`s`): the packet's subject, except for `printed: "energy"`. MIT's "Energy" questions are about research at MIT; file each under the science it really tests (`bio`, `chem`, `phys`, `math`, `ess`) — "Researchers in MIT's X Lab…" is only the setting. Keep `energy` only for computer science (programming, algorithms, machine learning, hardware), the scientific method, a question that needs two subjects about equally, economics or policy, and trivia (who, when, names). Change a non-energy printed subject only if it is plainly wrong: a packet's science is kept whenever the question fits it at all, and a reputable tournament's (isobowl.com's, MIT's, Stanford's, the DOE's) even more so. A printed "General Science", "Physical Science" or other section that isn't one of the five sciences is placed the same way as `energy`. Every subject you change gets a `note` saying why (the owner is told of every judgment call).
4. **Flags**: the site leaves a question out only for these reasons. If one applies, set `flag` to the reason in one sentence. Do NOT drop the record; still return it cleaned.
   - It can't be used: garbled past repair, a figure the question needs and doesn't describe (visual bonuses have their figure from slides, so `visual: true` is fine), or a key that is wrong. **Work out every calculation and check every fact**; if the key is wrong and you are sure of the right one, put the right one in `a` and set `flag` to "wrong key: …" with the working. A question that is wrong with an easy, obvious fix (a wrong key with one clear right answer, a slip in the wording) is fixed that way, not left out (the owner's rule, December 20, 2026). A reputable tournament is usually right, including recent science you may not know about: trust it somewhat, and call a key wrong only when you are sure.
   - Its answer depends on when it was written ("currently", "the most recent", a count that changes).
   - Its key is an explanation sentence rather than something a player can type.
   - Two choices are correct, or none is.

## Output

Write with the Write tool to the output file named in your task: a JSON array with one object per input record, in the same order, every record (changed or not):

```
{"k": "...", "s": "math", "f": "SA", "q": "...", "c": {...MC only...}, "a": {"t": "...", "l": "W" (MC only), "ac": [...], "rj": [...]}, "flag": "only if a rule applies", "note": "only for something worth a second look, and for every judgment call you made (a subject changed, one reading of ambiguous math chosen, a fact you weren't sure of)"}
```

Leave out `ac`, `rj`, `flag` and `note` when empty. Keep every word of the question that isn't a pronunciation, a spoken reading or conversion damage. When done, your final reply must be only the word DONE.
