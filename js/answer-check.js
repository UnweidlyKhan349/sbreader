/* SB Reader - answer checking logic
   Handles Science Bowl grading conventions:
   - "1 and 2" <-> "12" <-> "1, 2"
   - "all" / "all three" <-> "123" (when the question enumerates 1/2/3 items)
   - "3 only" <-> "3"
   - multiple choice: exact letter (W/X/Y/Z) and/or exact choice text
     (a hyphen and an 's may be left out)
   - packet ACCEPT / DO NOT ACCEPT alternates
*/
(function (global) {
  // One answer is compared with every key, accept and reject, and each text is
  // normalized many times over: the last ones are kept.
  const remembered = (fn, most) => {
    let kept = new Map();
    return (text) => {
      if (kept.has(text)) return kept.get(text);
      const out = fn(text);
      if (kept.size >= most) kept = new Map();
      kept.set(text, out);
      return out;
    };
  };
  const normalizedText = remembered(normalizeOnce, 3000);
  function normalize(s) { return s == null ? '' : normalizedText(String(s)); }
  function normalizeOnce(s) {
    return s
      // accents are dropped, so "schrodinger" is "SCHRÖDINGER" and "huckel"
      // "HÜCKEL" (the accented letter used to be cut out as punctuation)
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      // one-character fractions are typed with a slash: "½" is "1/2", "2½" is "2 1/2"
      .replace(VULGAR_RE, (m, digit, f) => (digit ? digit + ' ' : '') + VULGAR[f])
      .toUpperCase()
      .replace(/['’‘]/g, "'")
      // A factorial is part of the answer, not punctuation: "n!" is "N
      // FACTORIAL", so "n" doesn't pass for it (nor "log n" for "log n!").
      // Only after a digit, a one-letter variable or a bracket, so
      // "Smell!" and "Mitochondria!!!" keep their exclamation marks as
      // punctuation; "!=" is "not equal".
      .replace(/(\d|(?:^|[^A-Z])[A-Z]|\))!(?!=)/g, '$1 FACTORIAL ')
      // "2.5 billion" is 2500000000, and "2,500,000,000" too (a comma
      // between 3-digit groups, two or more of them, or after 1-2 digits)
      .replace(/(\d+(?:\.\d+)?)\s*(THOUSAND|MILLION|BILLION|TRILLION)\b/g, (m, n, w) => {
        const v = Number(n) * { THOUSAND: 1e3, MILLION: 1e6, BILLION: 1e9, TRILLION: 1e12 }[w];
        return Number.isSafeInteger(v) ? String(v) : m;
      })
      .replace(/\b\d{1,3}(?:,\d{3}){2,}\b|\b\d{1,2},\d{3}\b(?!,\d)/g, (m) => m.replace(/,/g, ''))
      // "50 percent" is "50%" (the % sign is dropped as punctuation below)
      .replace(/(\d)\s*PER\s?CENT\b/g, '$1 ')
      // math said in words, as a player types it: "x squared" is "x^2",
      // "10 to the fifth (power)" is "10^5", "e to the x" is "e^x", "1
      // over 2" is "1/2", "root 2" is "√2", "natural log of 2" is "ln 2"
      .replace(/(\d)\s+TIMES\s+(?=\d)/g, '$1 ')
      .replace(/\b(ONE|TWO|THREE|FOUR|FIVE|SIX|SEVEN|EIGHT|NINE|TEN)(?=\s+(?:RAISED\s+)?TO\s+THE\b)/g, (m) => String(SPELLED_NUMBERS.indexOf(m)))
      .replace(/\s*\bSQUARED\b/g, '2').replace(/\s*\bCUBED\b/g, '3')
      .replace(/\s+(?:RAISED\s+)?TO\s+THE\s+(?:POWER\s+(?:OF\s+)?)?([+\-−]?\s*\d+|[A-Z]|FIRST|SECOND|THIRD|FOURTH|FIFTH|SIXTH|SEVENTH|EIGHTH|NINTH|TENTH)(?:ST|ND|RD|TH)?(?:\s+POWER)?\b/g,
        (m, e) => (ORDINAL_WORDS[e] || e.replace(/\s+/g, '')))
      .replace(/\s+OVER\s+/g, ' / ')
      .replace(/(^|[\s(])(?:SQUARE\s+)?(?:ROOT|RT)\s*(?=\d)/g, '$1 SQRT ')
      .replace(/\bNATURAL\s+LOG(?:ARITHM)?(?:\s+OF)?\b|\bLOG\s*(?:_\s*|BASE\s+)E\b/g, 'LN')
      .replace(/∫/g, ' INTEGRAL ').replace(/\bINTEGRAL\s+OF\b/g, 'INTEGRAL')
      // the Greek letters' short names and misspellings, and "naught",
      // "not" or "sub 0" for a subscript 0 ("epsilon naught" is ε0)
      .replace(/\bEPS(?![A-Z])/g, 'EPSILON').replace(/\bLAMDA\b/g, 'LAMBDA').replace(/\bINF\b/g, 'INFINITY')
      .replace(/\b(EPSILON|MU|LAMBDA|SIGMA|RHO|OMEGA|PHI|NU|TAU|THETA|ALPHA|BETA|GAMMA|DELTA|PSI|CHI|KAPPA|ETA|[A-Z])[\s_]*(?:NAUGHT|NOUGHT|NOT|SUB\s*0|_?0)\b/g, '$1 0')
      // "24pi", "2pi/3": pi written straight after its number, as "24π" is
      .replace(/(\d)PI(?![A-Z])/g, '$1 PI')
      // a times sign typed as the letter x between numbers: "67 x 101", "2x2x3"
      .replace(/(\d)\s*X\s*(?=[\d√(])/g, '$1 ')
      // "3.2 x 10^23" and "3.2e23" read as "3.2 × 10^23" (the × and * are
      // dropped as punctuation below)
      .replace(/(\d)\s*X\s*(?=10\s*\^)/g, '$1 ')
      .replace(/(^|[^A-Z\d.])(\d+(?:\.\d+)?)E([+\-]?\d+)(?![A-Z\d])/g, '$1$2 10^$3')
      // exponent and subscript markup is ignored, so "x^2" = "x2",
      // "e^(-x)" = "e-x" and "K_sp" = "Ksp"
      .replace(/[\^_]\(([^()]*)\)/g, '$1')
      .replace(/[\^_]/g, '')
      .replace(/√/g, ' SQRT ') // so a typed "sqrt" matches a displayed "√" and vice versa
      .replace(/∛/g, ' CBRT ') // same idea for a cube-root radical
      .replace(/(SQRT|CBRT)/g, ' $1 ') // a typed "10sqrt(2)" splits like "10√2"
      // matched as [πΠ] (not just π) because .toUpperCase() above already
      // ran and turns lowercase π into capital Π - a bare /π/ here would
      // silently never match and the symbol would just get stripped as
      // punctuation below instead of becoming "PI".
      .replace(/[πΠ]/g, ' PI ') // so a typed "pi" matches a displayed "π" and vice versa
      // the other Greek letters, ħ and ∞ are typed by name too: "omega" for
      // "ω", "delta H" for "ΔH", "hbar", "infinity" (the text is in capitals
      // by now, so "ω" is "Ω"; a name can't tell Δ from δ, as when spoken)
      .replace(GREEK_RE, (c) => ' ' + GREEK_NAMES[c] + ' ')
      // Infinity keeps its sign, whether written or said: "−∞", "-infinity",
      // "negative infinity" and "minus infinity" are one answer, and not the
      // same as "infinity", "+∞" or "positive infinity" (until December 20,
      // 2026 the sign was dropped as punctuation, so "infinity" passed for
      // "−infinity", and "negative infinity" was only close). A minus straight
      // after a letter, digit or bracket is subtraction and is left alone.
      .replace(/(^|[^A-Z0-9)\]])\s*(?:[-−–]|\bNEGATIVE\s|\bMINUS\s)\s*INFINITY\b/g, '$1 NEGINFINITY ')
      .replace(/(^|[^A-Z0-9)\]])\s*(?:\+|\bPOSITIVE\s|\bPLUS\s)\s*INFINITY\b/g, '$1 INFINITY ')
      // spelled-out "square/cube root of X" (however the packet phrased the
      // answer key) collapses to the same "SQRT X"/"CBRT X" form a student
      // typing the shorthand would produce, so either way of writing it
      // matches the other.
      .replace(/\bSQUARE\s+ROOTS?\s+OF\b/g, ' SQRT ')
      .replace(/\bCUBE\s+ROOTS?\s+OF\b/g, ' CBRT ')
      // a decimal point stays part of its number, so "7.2" is one word and
      // never matches "2.7" by word order
      .replace(/(\d)\.(?=\d)/g, '$1\u0001')
      // a fraction standing by itself stays one word too, so "1/2" is never
      // the list "1, 2" (it used to pass for a key of "1 AND 2", and "1 and
      // 2" for a key of "1/2"); a slash inside a longer expression
      // ("x^2/2", "(a + b)/2") is punctuation as before
      .replace(/(^|[\s,;(=±+\-−–])(\d+)\s*\/\s*(\d+)(?=$|[\s,;)])/g, '$1$2\u0002$3')
      .replace(/[^A-Z0-9'\s\u0001\u0002]/g, ' ') // strip punctuation except apostrophe
      .replace(/\u0001/g, '.')
      .replace(/\u0002/g, '/')
      .replace(/\s+/g, ' ')
      .trim()
      // standard abbreviations become the full term, so "ER" and "rough ER"
      // match "endoplasmic reticulum" and "rough endoplasmic reticulum" (and
      // the full term still gets the usual typo tolerance)
      .replace(ABBREVIATION_RE, (m) => ABBREVIATIONS[m])
      // A numbered stage, type or complex reads the same with a roman numeral
      // or a digit: "meiosis 2" = "MEIOSIS II", "anaphase 1" = "ANAPHASE I",
      // "type 1a" = "TYPE IA", "photosystem 2" = "PHOTOSYSTEM II".
      .replace(NUMBERED_RE, (m, word, roman, suffix) => `${word} ${ROMAN[roman]}${suffix}`)
      // A number written as a word reads the same as its digits, either way
      // round: "0" = "ZERO", "three" = "3".
      .replace(SPELLED_NUMBER_RE, (m) => String(SPELLED_NUMBERS.indexOf(m)));
  }
  const ORDINAL_WORDS = { FIRST: '1', SECOND: '2', THIRD: '3', FOURTH: '4', FIFTH: '5', SIXTH: '6', SEVENTH: '7', EIGHTH: '8', NINTH: '9', TENTH: '10' };
  const VULGAR = { '½': '1/2', '⅓': '1/3', '⅔': '2/3', '¼': '1/4', '¾': '3/4', '⅕': '1/5', '⅖': '2/5', '⅗': '3/5', '⅘': '4/5',
    '⅙': '1/6', '⅚': '5/6', '⅛': '1/8', '⅜': '3/8', '⅝': '5/8', '⅞': '7/8' };
  const VULGAR_RE = new RegExp('(\\d)?([' + Object.keys(VULGAR).join('') + '])', 'g');
  const GREEK_NAMES = { Α: 'ALPHA', Β: 'BETA', Γ: 'GAMMA', Δ: 'DELTA', Ε: 'EPSILON', Ζ: 'ZETA', Η: 'ETA', Θ: 'THETA', Ι: 'IOTA', Κ: 'KAPPA',
    Λ: 'LAMBDA', Μ: 'MU', Ν: 'NU', Ξ: 'XI', Ρ: 'RHO', Σ: 'SIGMA', Τ: 'TAU', Υ: 'UPSILON', Φ: 'PHI', Χ: 'CHI', Ψ: 'PSI', Ω: 'OMEGA',
    ℏ: 'HBAR', Ħ: 'HBAR', '∞': 'INFINITY' };
  const GREEK_RE = new RegExp('[' + Object.keys(GREEK_NAMES).join('') + ']', 'g');
  // (Without the g flag, for .test(), which a g flag makes remember where it stopped.)
  const GREEK_TEST = new RegExp(GREEK_RE.source);
  const VULGAR_TEST = new RegExp('[' + Object.keys(VULGAR).join('') + ']');
  const SPELLED_NUMBERS = ['ZERO', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN',
    'ELEVEN', 'TWELVE', 'THIRTEEN', 'FOURTEEN', 'FIFTEEN', 'SIXTEEN', 'SEVENTEEN', 'EIGHTEEN', 'NINETEEN', 'TWENTY'];
  const SPELLED_NUMBER_RE = new RegExp('\\b(?:' + SPELLED_NUMBERS.join('|') + ')\\b', 'g');
  const ROMAN = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8 };
  const NUMBERED_RE = /\b(MEIOSIS|MITOSIS|PROPHASE|PROMETAPHASE|METAPHASE|ANAPHASE|TELOPHASE|PHOTOSYSTEM|COMPLEX|CLASS|TYPE|STAGE|PHASE|GENERATION|POPULATION|GROUP|PERIOD|LEVEL|GRADE) (VIII|VII|VI|IV|V|III|II|I)([ABCP]?)\b/g;
  const ABBREVIATIONS = {
    ER: 'ENDOPLASMIC RETICULUM',
    RER: 'ROUGH ENDOPLASMIC RETICULUM',
    SER: 'SMOOTH ENDOPLASMIC RETICULUM',
  };
  const ABBREVIATION_RE = new RegExp('\\b(?:' + Object.keys(ABBREVIATIONS).join('|') + ')\\b', 'g');

  // How many enumerated items ("1) ...; 2) ...; 3) ...", or the equally
  // common "1. ...; 2. ...; 3. ...") appear in question text. Verified
  // against the full corpus: a "N)" marker doesn't need a space after it
  // ("1)Salivary Glands" appears as-is in some packets), but a "N." marker
  // does - packets never write "1.Word" with no space, and requiring the
  // space is what keeps this from matching an ordinary decimal number like
  // "3.14" or a sentence that happens to end right after a small digit.
  // Either way, a handful of scattered digit-then-punctuation matches isn't
  // enough by itself - matching a coordinate pair like "(2, 2)" or a matrix
  // entry "...4)" is common and NOT an enumerated list. What actually marks
  // a real enumeration is a genuine 1, 2, 3, ... run in increasing order
  // (not necessarily adjacent, since other numbers can appear in between),
  // so the item count is the length of the longest such run starting at 1.
  // Newer packets use "1." rather than "1)", so both forms count.
  // Some packets (Mira Loma's especially) write "1: ... 2: ..." instead; a
  // colon counts only with a space after it, so times ("3:30") and ratios
  // ("1:2") never do. The space is only looked at, not consumed, so a stem
  // ending "... of order 8: 1) ..." still sees the "1)" after it. A colon
  // after a label word ("row 1: 2, 3", "Step 1: A + B → D") is a heading,
  // not a list item.
  const ITEM_MARKER_RE = /(?:^|[\s;,:])([1-9])(?:\)|\.\s|\.(?=[A-Z][a-z])|:(?=\s))/g;
  const COLON_LABEL_RE = /\b(?:rows?|columns?|cols?|steps?|stages?|phases?|parts?|rounds?|sets?|levels?|questions?|problems?)\s*$/i;
  // Some packets label the items with Roman numerals instead ("I. Gravity
  // II. Normal force III. Friction", keyed "I ONLY" or "I AND III"). They
  // count the same way, as items 1, 2, 3, ..., when the stem has no run of
  // arabic ones; the labels are capitals (a lower-case "i." is more likely
  // the end of a sentence), and stop at IX ("X)" is a choice letter).
  const ROMAN_ITEM_RE = /(?:^|[\s;,:])(IX|IV|V?I{1,3}|V)(?:\)|\.\s|:(?=\s)|\s[–—-]\s(?=[A-Z][a-z]))/g;
  const ROMAN_VALUE = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9 };
  // How many of the markers continue a 1, 2, 3, ... run.
  function markerRun(markers) {
    let want = 1;
    for (const m of markers) { if (m.num === want) want++; }
    return want - 1;
  }
  function itemMarkers(questionText) {
    const markers = [];
    for (const m of questionText.matchAll(ITEM_MARKER_RE)) {
      const end = m.index + m[0].length;
      if (m[0].endsWith(':') && COLON_LABEL_RE.test(questionText.slice(Math.max(0, m.index - 20), end - 2))) continue;
      markers.push({ num: parseInt(m[1], 10), index: m.index, end });
    }
    if (markerRun(markers) >= 2) return markers;
    const roman = [];
    for (const m of questionText.matchAll(ROMAN_ITEM_RE)) {
      roman.push({ num: ROMAN_VALUE[m[1]], index: m.index, end: m.index + m[0].length });
    }
    return markerRun(roman) >= 2 ? roman : markers;
  }
  // An answer given in Roman numerals ("III ONLY", "I AND III", "ii, iii")
  // as its item numbers ("3 ONLY", "1 AND 3", "2, 3"): every word must be a
  // numeral from I to IX or a list word, so "IV FLUIDS" or "VITAMIN K" is
  // left alone. `up` is already normalized (capitals, no punctuation).
  const LIST_WORDS = new Set(['AND', 'OR', 'ONLY', 'THEN']);
  function romanItemsToDigits(up) {
    const words = up.split(/[\s,]+/).filter(Boolean);
    if (!words.some((w) => ROMAN_VALUE[w]) || !words.every((w) => ROMAN_VALUE[w] || LIST_WORDS.has(w))) return up;
    return up.replace(/[A-Z]+/g, (w) => (ROMAN_VALUE[w] ? String(ROMAN_VALUE[w]) : w));
  }
  function detectItemCount(questionText) {
    if (!questionText) return null;
    const nums = itemMarkers(questionText).map((m) => m.num);
    if (!nums.length) return null;
    let want = 1;
    for (const n of nums) { if (n === want) want++; }
    const found = want - 1;
    return found >= 2 && found <= 9 ? found : null;
  }

  // Does the question ask for a *sequence* ("order/rank/arrange the following...")
  // rather than an order-independent *set* ("identify/list all that apply...")?
  // This matters because "312" (a ranking answer) must NOT be treated as
  // equivalent to "132" the way "1 and 2" is equivalent to "2 and 1" for a
  // set-selection question - order is the whole point of a ranking answer.
  function isRankingQuestion(questionText) {
    if (!questionText) return false;
    // ("place it into the order Testudine" names an order of animals)
    const t = String(questionText).replace(/\bthe order (?=[A-Z][a-z]{4,})/g, 'the ');
    if (/\b(order|rank|arrange)\b(?:[^.?!]{0,20}\b(the following|these|below)\b)/i.test(t)
      || /\bin order (from|of)\b[^.?!]{0,60}\bto\b/i.test(t)
      || /\bin order,? (?:from the|by|starting|beginning)\b/i.test(t)
      || /\bfrom\b[^.?!]{0,30}\bto\b[^.?!]{0,10}\b(order|arrange|rank)\b/i.test(t)) return true;
    // Longer stems put the measured quantity between the verb and "the
    // following" ("Order the convectively available potential energy of the
    // following three setups"), or say how to order instead ("in chronological
    // order", "by increasing distance"). A set question ("identify all ...")
    // never counts, nor does "order" inside "second-order" or "in order to".
    // ("select all ... in order of increasing pKa" asks for an order all
    // the same)
    if (/\bin\s+order\s+of\s+(increasing|decreasing|ascending|descending)\b/i.test(t)) return true;
    if (/\b(identify|select|choose|name)\s+all\b/i.test(t)) return false;
    // "In what order do tRNAs go through the sites", "State the order in
    // which they reach the bottom", "in the order that they appear", "what is
    // the order of the chambers" (since December 23, 2026)
    if (/\bstarting\s+(?:from|with)\b[^.?!:]{0,60}\b(?:list|give|name|order)\b/i.test(t)
      || /\bin\s+(?:what|which)\s+(?:[a-z]+\s+)?order\s+(?:do|does|did|will|would|should|are|is|were|can|must)\b/i.test(t)
      || /\border\s+(?:in\s+which|that|they)\b/i.test(t)
      || /\bwhat\s+is\s+the\s+(?:[a-z]+\s+)?order\s+of\s+(?:the\s+|these\s+|those\s+)?(?:[a-z]+\s+)?(?:chambers|stages|steps|phases|layers|events|colors|structures|organs|planets|genes|levels)\b/i.test(t)
      || /\bin\s+(?:the\s+)?(?:correct|proper|right)\s+[a-z]+\s+order\b/i.test(t)) return true;
    // "Place the following three stages ...", "Order following groups ...",
    // "put the following four steps in order to summarize ..." (where "in
    // order to" isn't a purpose), "into order", "in their proper order"
    if (/\b(order|rank|arrange|sort|place|put)\s+(?:the\s+)?following\b/i.test(t)
      || /\b(?:put|place)\b[^.?!]{0,100}\b(?:in|into)\s+(?:the\s+|their\s+|its\s+)?(?:correct\s+|proper\s+|right\s+)?order\b/i.test(t)
      || /\b(?:in|into)\s+(?:their|its)\s+(?:correct\s+|proper\s+|right\s+)?order\b/i.test(t)) return true;
    const s = t.replace(/-order\b/gi, ' ').replace(/\bin order (?:to|for|that)\b/gi, ' ');
    return /\b(order|rank|arrange|sort)\b[^.?!]{0,80}\b(the following|these|below)\b/i.test(s)
      || /\b(order|rank|arrange|sort|list|put|place)\b[^.?!]{0,100}\b(by|in)\s+(increasing|decreasing|ascending|descending)\b/i.test(s)
      || /\b(order|rank|arrange|sort|list|put|place)\b[^.?!]{0,100}\bin\s+(?:the\s+)?(?:correct\s+|proper\s+|right\s+)?order\b/i.test(s)
      || /\bin\s+(increasing|decreasing|ascending|descending|chronological|sequential|reverse)\s+order\b/i.test(s)
      || /\bin\s+order\s+of\s+(increasing|decreasing|ascending|descending)\b/i.test(s)
      || /\b(order|rank|arrange|sort)\s+them\b/i.test(s)
      // "Give the three most abundant elements ..., ordered from most to least"
      || /\bordered\s+(?:from|by)\b/i.test(s)
      || /\bchronologically\b|\bfrom (earliest|oldest|first|youngest|latest|newest|most recent)\b[^.?!]{0,40}\bto\b/i.test(s)
      // "List the following ... from hottest to coolest", "order ... from
      // superior to inferior", "the order, from thinnest to thickest", and
      // any "rank" ("rank how fast ...")
      // (the verb starting its clause, not "a list of numbers from 1 to 9")
      || /(?:^|[.?!:,]\s*|\bnumber,?\s+)(order|rank|arrange|sort|list|put|place)\b[^.?!]{0,100}\bfrom\s+(?:the\s+)?[a-z]+(?:\s+[a-z]+)?\s+to\s+(?:the\s+)?[a-z]+/i.test(s)
      // "Name the regions of the sun from closest to the core to farthest",
      // "name ... from lowest to highest", "from the outside to the inside"
      // (a word that says where in the order, not "extract from seawater to
      // build")
      || /(?:^|[.?!:,]\s*)name\b[^.?!]{0,100}\bfrom\s+(?:the\s+)?(?:[a-z]+est|[a-z]*most|most|least|outside|inside|top|bottom|first|last|closes)\b[^.?!]{0,40}\bto\b/i.test(s)
      // "List the following five by coolest to hottest", "give the following
      // from innermost to outermost", "compare ..., from slowest to fastest":
      // one extreme to the other, whatever the verb
      || /\b(?:from|by)\s+(?:the\s+)?(?:[a-z]+est|[a-z]*most|most|least)\b[^.?!]{0,40}\bto\s+(?:the\s+)?(?:[a-z]+est|[a-z]*most|most|least)\b/i.test(s)
      || /\borgani[sz]e\b[^.?!]{0,100}\b(?:from|by|according to)\s+(?:lowest|highest|increasing|decreasing)\b/i.test(s)
      || /\border\b[^.?!]{0,100}\bsequentially\b/i.test(s)
      // "Order the vials from the color with the lowest band gap to the highest",
      // "from the top of a lake to the bottom", "from inside to outside"
      // (since December 30, 2026)
      || /(?:^|[.?!:,]\s*)(?:order|rank|arrange|sort)\s+(?:the|these|this|those)\b[^.?!]{0,100}\bfrom\s[^.?!]{0,80}\bto\b/i.test(s)
      || (/\bfrom\s+(?:the\s+)?(?:top|bottom|inside|outside)\b[^.?!]{0,30}\bto\s+(?:the\s+)?(?:top|bottom|inside|outside)\b/i.test(s) && /(?:^|[.?!:,]\s*)(?:give|name|list)\b|\bwhat\s+are\s+the\s+(?:\w+\s+)?(?:two|three|four|five|2|3|4|5)\b/i.test(s))
      // "rank how fast ...", "rank the fundamental forces ..." (never the
      // noun: "taxonomic rank", "the rank of A")
      || /\brank\s+(?:how|the|these|them|which|each|in|by|from|according)\b/i.test(s);
  }

  // Canonicalize a ranking-style answer ("3, 1, 2" / "312") to its digit
  // sequence AS TYPED - order is preserved, not sorted.
  // A typed answer (`typed`) must be item numbers only: "3, 1, 2", "3 then 1
  // then 2", "312" - never "128/3" or "VERTICES = 12, EDGES = 30", whose
  // digits merely include 1 to 3. A key keeps its labels ("1, 3, 2
  // (TACHOCLINE, …)", "1. INFLATION 3. RECOMBINATION 2. REIONIZATION").
  function canonicalizeRanked(raw, itemCount, typed) {
    if (!itemCount) return null;
    if (typed && /[+\-−–](?!\s*[>→])/.test(String(raw).replace(/(\d)\s*[-−–]\s*(?=\d)/g, '$1 '))) return null;
    const up = romanItemsToDigits(normalize(raw));
    if (!up) return null;
    if (typed && !/^[1-9]+$/.test(up) && !/^[1-9](?:\s+(?:(?:AND|THEN)\s+)?[1-9])*$/.test(up)) return null;
    // (digits stuck to letters are a name's, not item numbers: "5p, 6s, 4f, 5d",
    // "sp3, sp2, sp")
    if (!typed && (/[A-Z]\d|\d[A-Z]/.test(up) || /[1-9]\s*[\^_*]|\d-[A-Za-z]|[A-Za-z]-\d|\(\s*-?\d+(?:\.\d+)?\s*,|\^\s*\(?\s*[1-9]/.test(raw))) return null;
    if (!typed && (/\d\s*[/.]\s*\d|\d\s*%/.test(raw) || (!/\d/.test(raw) && /[A-Z]{2,}/.test(up.replace(/\b(?:AND|THEN|ONLY|THE|ITEMS?|[IVX]+)\b/g, ''))))) return null;
    const all = (up.match(/[1-9]/g) || []).map(Number);
    if (typed && all.some((d) => d > itemCount)) return null;
    const digits = all.filter((d) => d <= itemCount);
    if (!digits.length) return null;
    return digits.join('');
  }

  // "ALL", "ALL OF THEM", "ALL THREE", "ALL OF THE ABOVE", "ALL 4 OF THESE",
  // "EVERY ONE": every listed item, however it's said. Returns { n }, the
  // count the phrase names (null when it names none), or null when `up`
  // (already normalized, so "THREE" reads "3") is something else.
  const ALL_RE = /^(?:ALL(?: OF)?(?: THE)?(?: (\d))?(?: OF)?(?: THE)?(?: (?:ABOVE|THEM|THESE|THOSE|FOLLOWING|ITEMS|OPTIONS|CHOICES|STATEMENTS|ANSWERS))?|EVERY 1(?: OF (?:THEM|THESE|THE ABOVE))?|EVERYTHING)$/;
  function allPhrase(up) {
    const m = up.match(ALL_RE);
    return m ? { n: m[1] ? parseInt(m[1], 10) : null } : null;
  }
  // How many things a stem says it lists: "the following three", "these 4".
  function statedCount(questionText) {
    const m = normalize(questionText).match(/\b(?:FOLLOWING|THESE|THOSE) (\d)\b/);
    return m ? parseInt(m[1], 10) : null;
  }
  // A key without a note in brackets at its end: "ALL (1, 2, 3)" -> "ALL".
  // (after a space: the "(+)" of "CO^(+)" is its charge, not a note)
  function withoutEndNote(key) { return String(key).replace(/\s+\([^()]*\)\s*$/, ''); }

  // Try to interpret a string as a "list of item numbers" answer, e.g.
  // "1 AND 3", "1, 3", "13", "ALL", "3 ONLY", "NONE" -> canonical sorted-digit string like "13".
  // Returns null if it doesn't look like a list-style answer.
  function canonicalizeList(raw, itemCount) {
    if (!itemCount) return null;
    // "1-5" is items 1 to 5; any other dash before a digit is a sign or part
    // of a name ("(-1, -2)"), so the digits aren't item numbers
    const run = String(raw).trim().match(/^([1-9])\s*[-−–]\s*([1-9])$/);
    if (run && +run[1] < +run[2] && +run[2] <= itemCount) return digitsToCanonical(range(+run[1], +run[2]));
    if (/[-−–]\s*\d/.test(raw)) return null;
    const up = romanItemsToDigits(normalize(raw));
    if (!up) return null;

    // "all three" of four listed items names the wrong count
    const all = allPhrase(up);
    if (all) return all.n == null || all.n === itemCount ? digitsToCanonical(range(1, itemCount)) : null;
    if (/^NONE( OF THE ABOVE)?$/.test(up)) {
      return '0';
    }

    // pure compact digit string like "13" or "123" - only treat as a list if every
    // character is a digit between 1 and itemCount (and it's short)
    if (/^[1-9]+$/.test(up.replace(/\s/g, '')) && up.replace(/\s/g, '').length <= itemCount) {
      const compact = up.replace(/\s/g, '');
      const digits = compact.split('').map(Number);
      // (an item named twice, "133", isn't a clear list)
      if (digits.every((d) => d >= 1 && d <= itemCount) && new Set(digits).size === digits.length) {
        return digitsToCanonical(digits);
      }
    }

    // "1 AND 3", "1, 3", "3 ONLY", "2 AND 3 ONLY" - must contain a real list
    // separator (comma) or list word (AND/OR/ONLY), never a bare number like
    // "144", which is not a list-style answer at all.
    // (whole words: "NO AND O2" and "L1 AND L3" aren't lists of items)
    const hasListWord = /\b(AND|OR|ONLY)\b/.test(up) || up.includes(',');
    if (hasListWord && up.split(/[\s,]+/).every((w) => !w || /^(?:[1-9]+|AND|OR|ONLY)$/.test(w))) {
      const digits = (up.match(/[1-9]/g) || []).map(Number);
      if (digits.length && digits.every((dd) => dd <= itemCount) && new Set(digits).size === digits.length) {
        return digitsToCanonical(digits);
      }
    }
    return null;
  }

  function range(a, b) {
    const out = [];
    for (let i = a; i <= b; i++) out.push(i);
    return out;
  }
  function digitsToCanonical(digits) {
    return [...new Set(digits)].sort((a, b) => a - b).join('');
  }

  // Pulls out the actual enumerated item text for each numbered entry in a
  // question ("1) Newtonian 2) Galilean 3) Cassegrain" -> ["Newtonian",
  // "Galilean", "Cassegrain"]), using the same marker rule as detectItemCount
  // (the longest 1,2,3,... run in increasing order) so the two always agree
  // on which markers are the real enumeration. Returns null if the markers
  // can't be cleanly matched up to itemCount.
  function extractItemTexts(questionText, itemCount) {
    if (!questionText || !itemCount) return null;
    const markers = itemMarkers(questionText);
    const picked = [];
    let want = 1;
    for (const mk of markers) {
      if (mk.num === want) { picked.push(mk); want++; if (want > itemCount) break; }
    }
    if (picked.length !== itemCount) return null;
    const texts = [];
    for (let i = 0; i < picked.length; i++) {
      const start = picked[i].end;
      const sliceEnd = i + 1 < picked.length ? picked[i + 1].index : questionText.length;
      let t = questionText.slice(start, sliceEnd);
      t = t.replace(/^[\s:]+/, '').replace(/[\s;,.]+$/, '');
      if (!t) return null;
      texts.push(t);
    }
    return texts;
  }

  // Does an answer key label its parts ("1) +, 2) -, 3) -", "1: RIGHT;
  // 2: LEFT", "1) Equilibrium line; 2) 2, 1, 3") rather than name items by
  // number ("2) AND 3)", "3) SA NODE; 1) AV NODE; ...", "1) 2) 3)")? It does
  // when its markers run 1, 2, 3, ... in order and at least one of them is
  // followed by something other than that item's own text.
  function keyLabelsParts(key, questionText, itemCount) {
    if (!key) return false;
    const marks = itemMarkers(key);
    if (marks.length < 2 || marks.some((m, i) => m.num !== i + 1)) return false;
    const items = extractItemTexts(questionText, itemCount) || [];
    const norm = (s) => normalize(s).toLowerCase().replace(/\b(and|or)\b/g, ' ').replace(/\s+/g, ' ').trim();
    return marks.some((m, i) => {
      const text = key.slice(m.end, i + 1 < marks.length ? marks[i + 1].index : key.length);
      if (!text.replace(/\b(?:and|or)\b/gi, '').replace(/[\s,;.]/g, '')) return false;
      const seg = norm(text);
      if (!seg) return true; // only signs or symbols ("+", "–"): an answer, not an item
      const item = items[m.num - 1] ? norm(items[m.num - 1]) : '';
      return !(item && (item.includes(seg) || seg.includes(item)));
    });
  }

  // Tries to read a typed answer as a set of the question's own enumerated
  // item names ("diatoms radiolarians" for a question listing "1)
  // Radiolarians 2) Diatoms 3) Coccolithophores") rather than item numbers -
  // students very often answer with the actual terms, not "1 and 2". Splits
  // on real separators (comma/semicolon/and/or) first; if the student just
  // wrote short terms back to back with no separator at all ("diatoms
  // radiolarians"), falls back to splitting on whitespace. Each segment must
  // match a distinct, not-yet-used item (exact, then word-order/typo
  // tolerant, then whole-word substring) - if any segment can't be matched,
  // the whole attempt is abandoned (returns null) rather than guessing.
  // `strict` (used on answer keys) takes whole names only: no splitting on
  // spaces and no part-of-a-name matches.
  function resolveTermsToNumbers(raw, itemTexts, strict) {
    if (!itemTexts || !itemTexts.length || !raw) return null;
    // logic gates: "and, or" are the items themselves, not words between them
    if (itemTexts.some((t) => /^(?:and|or)$/i.test(t))) {
      const names = itemTexts.map((t) => t.toUpperCase());
      const said = raw.toUpperCase().match(/[A-Z]+|[,;]/g) || [];
      const nums = [];
      let joined = true; // is the next word an item, whatever it is?
      for (let i = 0; i < said.length; i++) {
        if (/[,;]/.test(said[i])) continue;
        if (said[i] === 'AND' && !joined && /^[A-Z]/.test(said[i + 1] || '')) { joined = true; continue; }
        nums.push(names.indexOf(said[i]) + 1);
        joined = false;
      }
      return nums.length && nums.every(Boolean) && new Set(nums).size === nums.length ? nums : null;
    }
    // Items whose own text has a comma or an "and" in it, typed in full, are
    // taken out whole first ("the surface tension between the liquid and the
    // table" is one item, not two).
    let trimmed = raw.trim();
    itemTexts.map((t, i) => [t, i]).filter(([t]) => /,|;|\s(?:and|or)\s/i.test(t)).sort((x, y) => y[0].length - x[0].length).forEach(([t, i]) => {
      const at = trimmed.toLowerCase().indexOf(t.toLowerCase());
      if (at < 0 || /[A-Za-z0-9]/.test(trimmed[at - 1] || '') || /[A-Za-z0-9]/.test(trimmed[at + t.length] || '')) return;
      trimmed = `${trimmed.slice(0, at)} ${ITEM_MARK}${i + 1}${ITEM_MARK} ${trimmed.slice(at + t.length)}`.trim();
    });
    if (!trimmed) return null;
    const segments = trimmed.split(/\s*(?:,|;|\band\b|\bor\b)\s*/i).map((s) => s.trim()).filter(Boolean);
    if (!segments.length) return null;
    // An answer with no separator is one item's name ("Paschen series",
    // "gap junctions") before it is several short ones ("diatoms
    // radiolarians"): the whole thing is tried first, and may only be the
    // name or a part of it, never something that merely contains a name.
    if (segments.length < 2) {
      const exact = matchSegments(segments, itemTexts, 'none');
      if (exact || strict) return exact;
      const wsSplit = trimmed.split(/\s+/).filter(Boolean);
      const words = wsSplit.length >= 2 ? matchSegments(wsSplit, itemTexts, 'none') : null; // "A B", "diatoms radiolarians"
      if (words) return words;
      return matchSegments(segments, itemTexts, 'inside')
        || (wsSplit.length >= 2 ? matchSegments(wsSplit, itemTexts, 'either') : null);
    }
    return matchSegments(segments, itemTexts, strict ? 'none' : 'either');
  }
  const ITEM_MARK = '\u0001';
  // Words that name nothing by themselves: "they", "when" or "increase"
  // picks out no item of a list.
  const ITEM_FILLER = new Set(('THE A AN OF AND OR TO IN ON AT BY FOR FROM WITH WITHOUT AS IS ARE WAS WERE BE BEEN IT ITS THEY THEIR THEM THIS THAT THESE THOSE THERE '
    + 'WHEN WHERE WHICH WHO WHOSE WHAT HOW WHY IF THAN THEN HAS HAVE HAD DO DOES DID CAN CANNOT COULD WILL WOULD MAY MIGHT MUST SHOULD ONLY ALSO MORE MOST LESS LEAST '
    + 'ALL SOME ANY EACH EVERY BOTH ONE ANOTHER OTHER SAME DIFFERENT VERY MANY MUCH MADE USED USES USE CALLED KNOWN ALWAYS NEVER SOMETIMES USUALLY TYPICALLY GENERALLY '
    + 'INCREASE INCREASES INCREASED INCREASING DECREASE DECREASES DECREASED DECREASING LARGER SMALLER GREATER HIGHER LOWER HIGH LOW LARGE SMALL CHANGE CHANGES '
    + 'OCCUR OCCURS CONTAIN CONTAINS CAUSE CAUSES PRODUCE PRODUCES DUE BETWEEN DURING AFTER BEFORE INTO THROUGH OVER UNDER NOT NO').split(' '));
  const itemWords = (t) => normalize(t).split(' ').filter((w) => w && !ITEM_FILLER.has(w));
  // Part of an item's name, typed for the item: enough when no other item
  // says it too and it is more than filler; of a long statement, it has to
  // be at least half ("wimps" for "WIMPs have masses of less than 1 GeV" is
  // Close: the player can claim it).
  function namesOneItem(seg, itemTexts, idx) {
    const ns = normalize(seg);
    if (itemTexts.some((t, i) => i !== idx && containsWholeRun(normalize(t), ns))) return false;
    // (part of a compound's name is another substance: "carbon" for carbon dioxide)
    const COMPOUND = /^(?:ACID|[A-Z]{3,}(?:IDE|ATE|ITE))$/;
    if (itemWords(itemTexts[idx]).some((w) => COMPOUND.test(w)) && !itemWords(seg).some((w) => COMPOUND.test(w))) return false;
    const said = itemWords(seg).length, all = itemWords(itemTexts[idx]).length;
    return said > 0 && (all <= 4 || said * 2 >= all);
  }
  function itemAliases(item, all) {
    const out = [];
    const t = String(item).trim();
    const up = t.toUpperCase();
    const EL = ELEMENT_NAMES;
    if (EL) {
      if (EL.byName[up]) out.push(EL.byName[up]);
      const ion = t.match(/^([A-Z][a-z]?)(?:\s*\^?\(?\d*[+\-−]\)?|\s*\d*[+\-−])?$/);
      if (ion && EL.bySym[ion[1].toUpperCase()] === ion[1]) {
        out.push(ion[1]);
        const name = Object.keys(EL.byName).find((n) => EL.byName[n] === ion[1] && !/^(?:ALUMINIUM|SULPHUR|CAESIUM)$/.test(n));
        if (name) out.push(name);
      }
    }
    for (const [f, name] of Object.entries(COMPOUND_NAMES)) {
      if (name === up || COMPOUND_ALT[f] === up) out.push(f);
      if (f === t) { out.push(name); if (COMPOUND_ALT[f]) out.push(COMPOUND_ALT[f]); }
    }
    const words = normalize(t.replace(/\([^()]*\)/g, ' ')).split(' ').filter(Boolean);
    const headOf = (x) => normalize(String(x).replace(/\([^()]*\)/g, ' ')).split(' ').filter(Boolean).slice(0, -1).join(' ');
    if (words.length >= 2) {
      const head = words.slice(0, -1).join(' ');
      if (head.length >= 4 && all.filter((x) => headOf(x) === head).length === 1) { out.push(head); out.push(head.replace(/['’]?S$/, '')); }
      const initials = words.map((w) => w[0]).join('');
      const initialsOf = (x) => normalize(String(x).replace(/\([^()]*\)/g, ' ')).split(' ').filter(Boolean).map((w) => w[0]).join('');
      if (/^[A-Z]{2,5}$/.test(initials) && all.filter((x) => initialsOf(x) === initials).length === 1) out.push(initials);
    }
    if (typeof abbrCanon === 'function') {
      const canon = abbrCanon(t);
      for (const [abbr, full] of Object.entries(STANDARD_ABBREVIATIONS)) if (full === canon) out.push(abbr);
    }
    return out.filter(Boolean);
  }
  // `contain` says how far a part-of-a-name match may go: 'either' way round,
  // only the typed text 'inside' the item's name, or 'none'.
  function matchSegments(segments, itemTexts, contain) {
    const used = new Array(itemTexts.length).fill(false);
    const nums = [];
    // Set when a name was only matched through a misspelling: the answer is
    // then Close, not right ("plamogamy" for Plasmogamy).
    nums.typo = false;
    for (const seg of segments) {
      let bestIdx = -1;
      const marked = seg.match(/^\u0001(\d)\u0001$/);
      if (marked && !used[marked[1] - 1]) bestIdx = marked[1] - 1;
      else if (seg.includes(ITEM_MARK)) return null;
      // the very text first, with its signs ("CN" of CN^+, CN and CN^-)
      const same = (t) => mcSymbols(t).toUpperCase();
      if (bestIdx === -1) bestIdx = itemTexts.findIndex((t, i) => !used[i] && same(t) === same(seg));
      if (bestIdx === -1) {
        const hits = itemTexts.map((t, i) => i).filter((i) => normEqual(seg, itemTexts[i]));
        const free = hits.filter((i) => !used[i]);
        // (a name that reads as two of the items, "cn" for CN^+ and CN^-, is
        // no clear choice of either)
        if (free.length) { bestIdx = free[0]; if (new Set(hits.map((i) => same(itemTexts[i]))).size > 1) nums.typo = true; }
      }
      if (bestIdx === -1) {
        for (let i = 0; i < itemTexts.length; i++) {
          if (used[i]) continue;
          const m = lenientWordMatch(seg, itemTexts[i]);
          if (contain === 'none' ? m === 'exact' : m) { bestIdx = i; if (m === 'typo') nums.typo = true; break; }
        }
      }
      if (bestIdx === -1 && contain !== 'none' && normalize(seg).length >= 4) {
        for (let i = 0; i < itemTexts.length; i++) {
          if (used[i]) continue;
          const hit = contain === 'either' ? eitherContains(seg, itemTexts[i]) : containsWholeRun(normalize(itemTexts[i]), normalize(seg));
          if (hit) {
            bestIdx = i;
            // The item's name with more said around it: right only when
            // the extra words are the question's own; otherwise Close
            // ("zebra turtles" for Turtles).
            const ns = normalize(seg), ni = normalize(itemTexts[i]);
            // "not dolomite" names dolomite to leave it out: no match
            if (ns.length > ni.length && ns.replace(ni, ' ').split(' ').some((w) => NEGATORS.has(w))) return null;
            if (ns.length > ni.length) {
              const extra = ns.replace(ni, ' ').split(' ').filter(Boolean);
              // another item's name in the same breath ("alcohol milk") is a
              // second item, not more said about this one
              const others = itemTexts.flatMap((t, j) => (j === i ? [] : normalize(t).split(' ')));
              const own = ni.split(' ');
              if (extra.some((w) => !ITEM_FILLER.has(w) && !own.includes(w) && others.some((o) => sameWord(w, o)))) return null;
              if (askedWords && !extra.every((w) => askedWords.some((q) => sameWord(w, q)))) nums.typo = true;
            } else if (ns !== ni && !namesOneItem(seg, itemTexts, i)) {
              nums.typo = true;
            }
            break;
          }
        }
      }
      if (bestIdx === -1 && contain !== 'none') {
        // another name a player gives a listed item: an element's symbol or
        // name, initials ("LDL"), a standard abbreviation, or the name
        // without its last word ("Turner" for "Turner's syndrome")
        const hits = [];
        for (let i = 0; i < itemTexts.length; i++) {
          if (!used[i] && itemAliases(itemTexts[i], itemTexts).some((al) => normEqual(seg, al))) hits.push(i);
        }
        if (hits.length === 1) bestIdx = hits[0];
      }
      if (bestIdx === -1) return null;
      used[bestIdx] = true;
      nums.push(bestIdx + 1);
    }
    return nums;
  }

  // "ALL BUT <item>" / "ALL EXCEPT <item>" - a common way to answer a
  // multi-select question by naming what's left OUT rather than what's
  // in. <item> can be a bare number ("all but 2") or the item's own name
  // ("all but galilean").
  function tryAllButCanonical(raw, itemCount, itemTexts) {
    if (!itemCount) return null;
    const up = normalize(raw);
    const m = up.match(/^ALL (?:BUT|EXCEPT)\s+(.+)$/);
    if (!m) return null;
    const rest = m[1].trim();
    let excluded = null;
    const compact = rest.replace(/\s/g, '');
    if (/^[1-9]+$/.test(compact) && compact.length <= itemCount) {
      excluded = compact.split('').map(Number);
    } else if (itemTexts) {
      excluded = resolveTermsToNumbers(rest, itemTexts);
    }
    if (!excluded || !excluded.length) return null;
    const remaining = range(1, itemCount).filter((n) => !excluded.includes(n));
    if (!remaining.length) return null;
    return digitsToCanonical(remaining);
  }

  // A number-led answer that carries a trailing unit/descriptor word in the
  // packet ("8 FACTORS", "120 AND 130 DEGREES") is still fully answered by
  // just the number(s) - a student isn't expected to also recite "factors"
  // or "degrees". `extractPureNumbers` requires the ENTIRE typed answer to
  // be numbers (plus AND/OR connectors) - if there's any other word in
  // there, bail rather than risk treating a wrong answer that happens to
  // start with the right number as correct. `extractLeadingNumbers` is used
  // on the answer-key side instead, where trailing descriptor words are
  // expected and fine to ignore.
  // The numbers in a text as whole values: "4.5" stays 4.5 (normalize()
  // would split it into 4 and 5), "40,000" is 40000, and scientific notation
  // in any common form ("3.2 × 10^23", "3.2 x 10^23", "3.2*10^23", "3.2e23",
  // a bare "10^23") is one number, "3.2E23", with its exponent's sign kept.
  // Signs on the numbers themselves are left to signConflict().
  const SCI_RE = /(\d+(?:\.\d+)?|\.\d+)\s*(?:[X×*·∙]|TIMES)\s*10\s*\^\s*\(?\s*([+\-−–]?\s*\d+)\s*\)?/g;
  function numberTokens(text) {
    const s = String(text == null ? '' : text).toUpperCase()
      .replace(/(\d),(?=\d{3}(?!\d))/g, '$1')
      .replace(SCI_RE, (m, a, b) => ` ${a}E${b.replace(/[−–]/, '-').replace(/\s+/g, '')} `)
      .replace(/(^|[^\dA-Z.])10\s*\^\s*\(?\s*([+\-−–]?\d+)\s*\)?/g, (m, pre, b) => `${pre} 1E${b.replace(/[−–]/, '-')} `)
      .replace(/(^|[^A-Z\d.])(\d+(?:\.\d+)?)E([+\-]?\d+)(?![A-Z\d])/g, '$1 $2E$3 ');
    return s.split(/[\s;,()[\]]+/).map((w) => w.replace(/^[+\-−–]+/, '').replace(/[.:!?]+$/, '')).filter(Boolean);
  }
  const NUMBER_TOKEN_RE = /^(?:\d+(?:\.\d+)?|\.\d+)(?:E[+\-]?\d+)?$/;
  const canonNumber = (w) => (w.startsWith('.') ? '0' + w : w);
  function extractPureNumbers(text) {
    const nums = [];
    for (const w of numberTokens(text)) {
      if (NUMBER_TOKEN_RE.test(w)) { nums.push(canonNumber(w)); continue; }
      if (w === 'AND' || w === 'OR' || w === '&') continue;
      return null;
    }
    return nums.length ? nums : null;
  }
  function extractLeadingNumbers(text) {
    const nums = [];
    for (const w of numberTokens(text)) {
      if (NUMBER_TOKEN_RE.test(w)) { nums.push(canonNumber(w)); continue; }
      if (w === 'AND' || w === 'OR' || w === '&') continue;
      break;
    }
    return nums;
  }
  // Does what follows a key's leading number(s) read as units ("8 FACTORS",
  // "12 CM BEHIND THE MIRROR", "3.9 kcal/mol", "2 ONLY (8)")? Not when it is
  // more math ("3 TIMES THE SQUARE ROOT OF 3", "3 SQRT 11") or a word that
  // carries the sign ("870 JOULES LESS", "273 DEGREES BELOW ZERO"): then a
  // bare number isn't the whole answer.
  const SIGN_WORDS = new Set(['LESS', 'BELOW', 'DECREASE', 'DECREASES', 'DECREASED', 'LOSS', 'LOST', 'LOSE', 'LOSES',
    'DROP', 'DROPS', 'DROPPED', 'LOWER', 'FALL', 'FALLS', 'NEGATIVE', 'MINUS', 'DOWN', 'UNDER', 'DEFICIT', 'REDUCTION']);
  // A function of x after the number ("2 SIN X COS X", "3 LN X") is more
  // math, so a bare "2" is not the answer. SEC counts only with an argument
  // after it, since "5 SEC" is five seconds.
  const MATH_WORDS = new Set(['SQRT', 'CBRT', 'PI', 'OVER', 'PLUS', 'MINUS', 'DIVIDED', 'I',
    'SIN', 'COS', 'TAN', 'COT', 'CSC', 'LOG', 'LN', 'ARCSIN', 'ARCCOS', 'ARCTAN', 'SINH', 'COSH', 'TANH']);
  // A magnitude ("15 MILLION YEARS"), a second quantity ("1 CM X 1 CM",
  // "2n AND 4s") or letters stuck to the number ("2k^2", "4C9", "2N") are
  // part of the answer, not its unit.
  const NOT_A_UNIT_TAIL = /^(?:THOUSAND|MILLION|BILLION|TRILLION|HUNDRED|DOZEN|X|BY|PER|OVER|AND|OR|PLUS|MINUS|SQUARED|CUBED)$/;
  function unitTail(text) {
    const raw = String(text == null ? '' : text);
    // "5!" is 120, not 5 and a unit
    if (/\d\s*!(?!=)|\bFACTORIAL\b/i.test(raw)) return false;
    if (/^\s*[+\-−–]?\s*(?:\d[\d,]*(?:\.\d+)?|\.\d+)[A-Za-z]/.test(raw) && !/^\s*[+\-−–]?[\d.,]+\s*(?:%|°|[A-Za-zμΩ]{1,4}(?:\/[A-Za-z]{1,4})?(?:\^\d)?)\s*$/.test(raw.replace(/\s*\([^)]*\)\s*$/, ''))) return false;
    if (/\d[A-Za-z]*\s*(?:\^|[xX×*]\s*\d|[A-Za-z]+\s*(?:and|AND|x|X|×)\s*\d)/.test(raw) && !/^\s*[\d.,]+\s*[xX×*]\s*10\s*\^/.test(raw)) return false;
    const words = numberTokens(text);
    let i = 0;
    while (i < words.length && (NUMBER_TOKEN_RE.test(words[i]) || ['AND', 'OR', '&'].includes(words[i]))) i++;
    const tail = words.slice(i);
    if (!tail.length) return true;
    // a second number further on is a second quantity or more math
    // ("2 N EQUALS 46", "1 CM X 1 CM"), not part of a unit (an exponent,
    // "m/s^2", is)
    const NUM = '[+\\-−–]?\\s*(?:\\d[\\d,]*(?:\\.\\d+)?|\\.\\d+)(?:\\s*(?:[xX×*·]|times)\\s*10\\s*\\^\\s*\\(?\\s*[+\\-−–]?\\d+\\s*\\)?|[eE][+\\-]?\\d+)?';
    const after = String(text).replace(new RegExp('^\\s*' + NUM + '(?:\\s*(?:and|or|&|,)\\s*' + NUM + ')*', 'i'), '')
      .replace(/\^\s*\(?\s*[+\-−–]?\d+\s*\)?|[²³]/g, '').replace(/\([^)]*\)\s*$/, '');
    if (/\d/.test(after)) return false;
    if (!/^[A-Z][A-Z0-9'./^*\-]*$/.test(tail[0]) || MATH_WORDS.has(tail[0]) || NOT_A_UNIT_TAIL.test(tail[0])) return false;
    // "90 x^3", "40 pi^2", "20 e^2", "6 xy", "2 root pi": a variable, a
    // constant or a root, not a unit (December 21, 2026)
    if (/^(?:(?:[XYZE]|PI|XY)\^.*|X?Y|Z|ROOT)$/.test(tail[0]) && !(tail[0] === 'ROOT' && tail.length === 1)) return false;
    if (/^SEC(?:\^\d+)?$/.test(tail[0]) && tail.length > 1 && /^(?:[A-Z]|THETA|Θ|PHI)$/.test(tail[1])) return false;
    // "1000 TIMES" or "4 TIMES AS FAST" is an answer; "24 TIMES THE
    // PERMITTIVITY ..." or "2 TIMES 10 TO THE 8TH" is more math
    if (tail[0] === 'TIMES' && tail.length > 1 && (/^\d|^\.\d/.test(tail[1]) || ['THE', 'SQUARE', 'CUBE', 'PI', 'SQRT', 'A', 'AN', 'EPSILON', 'ROOT'].includes(tail[1]) || (tail.length === 2 && /^[A-Z]$/.test(tail[1])))) return false;
    return !tail.some((w) => SIGN_WORDS.has(w.replace(/[^A-Z]/g, '')));
  }
  function numsEqualAsSet(a, b) {
    if (!a.length || a.length !== b.length) return false;
    const sa = [...a].sort();
    const sb = [...b].sort();
    return sa.every((v, i) => v === sb[i]);
  }

  // Core string equality after normalization
  // ---- Signs on numeric answers ----
  // normalize() strips punctuation, "-" included, so "-2" and "2" used to
  // compare equal - and so did "-195 degrees" / "195 degrees" and "-2+sqrt6"
  // / "2+sqrt6". When both sides START with a number, that number's sign is
  // part of the answer and must agree. "negative 2" / "minus 2" count as
  // "-2", and the dash variants PDFs produce (− – ‐) as "-". A dash inside
  // the answer ("20 – 21", "G-2", "x - 2") isn't a leading sign and is left
  // to the ordinary rules. Checked on the corpus: of 673 keys that start with
  // a negative number, 658 used to accept the answer with its sign dropped.
  // A key that's exactly one number (optional sign, digits, decimal, "/n")
  // also matches the same number written another way ("negative 2" = "-2").
  const SIGN_RE = '(?:([+\\-\u2212\u2013\u2010])\\s*|(NEGATIVE|MINUS|POSITIVE|PLUS)\\s+)?';
  const PURE_NUMBER_RE = new RegExp('^\\s*' + SIGN_RE + '((?:\\d[\\d,]*(?:\\.\\d+)?|\\.\\d+)(?:\\s*\\/\\s*\\d+(?:\\.\\d+)?)?)\\s*$', 'i');
  const LEADING_NUMBER_RE = new RegExp('^\\s*' + SIGN_RE + '(?:\\d|\\.\\d)', 'i');
  function signOf(m) {
    const sym = m[1] || (m[2] && m[2].toUpperCase());
    return sym && /^(?:[-\u2212\u2013\u2010]|NEGATIVE|MINUS)$/.test(sym) ? -1 : 1;
  }
  function pureNumber(s) {
    const m = String(s == null ? '' : s).match(PURE_NUMBER_RE);
    if (!m) return null;
    const digits = m[3].replace(/[,\s]/g, '');
    // ".5" = "0.5"; otherwise digits are compared as written ("001" is not "1")
    return { sign: signOf(m), digits: digits.startsWith('.') ? '0' + digits : digits };
  }
  // A decimal and a fraction with exactly the same value are the same
  // answer: "0.5" = "1/2", "0.75" = "3/4", "5.5" = "11/2". Nothing else is
  // compared by value - two decimals, two fractions, or a decimal and an
  // integer are still compared as written, because packets reject unreduced
  // fractions ("15/60" for "1/4") and dropped significant figures
  // ("1 × 10^-8" for "1.0 × 10^-8"). The fraction must also be in lowest
  // terms, and only exact equality counts ("0.33" is not "1/3").
  function decimalToRational(t) {
    const m = t.match(/^(\d*)(?:\.(\d+))?$/);
    if (!m || (!m[1] && !m[2])) return null;
    const frac = m[2] || '';
    return { n: BigInt((m[1] || '0') + frac), d: 10n ** BigInt(frac.length) };
  }
  function gcd(a, b) { while (b) [a, b] = [b, a % b]; return a; }
  function sameValue(pa, pb) {
    if (pa.digits === pb.digits) return pa.sign === pb.sign;
    const [fr, dec] = pa.digits.includes('/') ? [pa, pb] : [pb, pa];
    if (!fr.digits.includes('/') || dec.digits.includes('/') || !dec.digits.includes('.')) return false;
    const f = fr.digits.match(/^(\d+)\/(\d+)$/);
    if (!f) return false;
    const n = BigInt(f[1]), d = BigInt(f[2]);
    if (d === 0n || gcd(n, d) !== 1n) return false;
    const r = decimalToRational(dec.digits);
    if (!r) return false;
    if (n === 0n && r.n === 0n) return true;
    return pa.sign === pb.sign && n * r.d === r.n * d;
  }
  // A leading number followed by the rest of the answer ("1/2 METERS",
  // "0.5 PI"), split so the number can be compared by value.
  const LEADING_VALUE_RE = new RegExp('^\\s*' + SIGN_RE + '((?:\\d[\\d,]*(?:\\.\\d+)?|\\.\\d+)(?:\\s*\\/\\s*(?:\\d+(?:\\.\\d+)?|\\.\\d+))?)(?![\\d.\\/])\\s*(.*)$', 'i');
  function leadingValue(s) {
    const m = String(s == null ? '' : s).match(LEADING_VALUE_RE);
    if (!m) return null;
    const digits = m[3].replace(/[,\s]/g, '');
    return {
      sign: signOf(m),
      digits: digits.startsWith('.') ? '0' + digits : digits,
      rest: normalize(m[4]),
    };
  }
  // Same leading value written differently, same remainder: "0.5 PI" for
  // "1/2 PI", "2.5 METERS" for "5/2 METERS" (see sameValue for which
  // forms count as the same value).
  function leadingValueEqual(a, b) {
    const la = leadingValue(a), lb = leadingValue(b);
    if (!la || !lb || !la.rest || la.rest !== lb.rest || la.digits === lb.digits) return false;
    return sameValue(la, lb);
  }
  // Every number in the string with its sign, for answers whose terms can
  // come in any order ("5i - 3" vs "3 + 5i", "7, -5" vs "5, 7"). A dash
  // after a digit ("20 – 21", "2 - 3i") or glued to a letter ("G-2", "A-1",
  // "x-2") may be a range, subtraction or label hyphen rather than a sign,
  // so that number is left out entirely.
  const DASH = /[-\u2212\u2013\u2010]/;
  function signedTerms(s) {
    const str = String(s == null ? '' : s);
    const out = [];
    const re = /\d+(?:\.\d+)?/g;
    let m;
    while ((m = re.exec(str))) {
      let j = m.index - 1;
      if (j >= 0 && /[\d.]/.test(str[j])) continue;
      while (j >= 0 && str[j] === ' ') j--;
      let sign = '+';
      if (j >= 0 && DASH.test(str[j])) {
        const spaced = str[j - 1] === ' ';
        let k = j - 1;
        while (k >= 0 && str[k] === ' ') k--;
        const prev = k >= 0 ? str[k] : '';
        if (/[\d.]/.test(prev) || (/[A-Za-z]/.test(prev) && !spaced)) continue;
        sign = '-';
      } else if (/\b(?:NEGATIVE|MINUS)\s*$/i.test(str.slice(0, j + 1))) {
        sign = '-';
      }
      out.push({ sign, mag: m[0] });
    }
    return out;
  }
  function termSignConflict(a, b) {
    const ta = signedTerms(a), tb = signedTerms(b);
    if (!ta.length || ta.length !== tb.length) return false;
    const mags = (t) => t.map((x) => x.mag).sort().join(' ');
    const signed = (t) => t.map((x) => x.sign + x.mag).sort().join(' ');
    return mags(ta) === mags(tb) && signed(ta) !== signed(tb);
  }
  // "-√5" against "√5 T": the first starts with a minus and the other has none
  // (December 30, 2026)
  const ROOT_SIGN_RE = /√|\bsqrt|\broot\b/i;
  function rootSignConflict(a, b) {
    return /^\s*(?:[-−–‐]|negative\b|minus\b)\s*[\d.]*\s*(?:√|sqrt|(?:the\s+)?(?:square\s+)?root\b)/i.test(a) && ROOT_SIGN_RE.test(b) && !/[-−–‐±]|negative|minus/i.test(b);
  }
  function signConflict(a, b) {
    const parts = partSignConflict(a, b);
    if (parts !== null) return parts;
    // (a number written as a word counts: "-1" isn't ONE, nor "-1 AMPERE"
    // ONE AMPERE)
    const spelled = (t) => String(t).replace(/^(\s*(?:(?:negative|minus)\s+)?)([A-Za-z]+)\b/i, (m, sp, w) => {
      const i = SPELLED_NUMBERS.indexOf(w.toUpperCase());
      return i >= 0 && i <= 20 ? sp + i : m;
    });
    const la = spelled(a).match(LEADING_NUMBER_RE), lb = spelled(b).match(LEADING_NUMBER_RE);
    if (la && lb && signOf(la) !== signOf(lb)) return true;
    if (rootSignConflict(a, b) || rootSignConflict(b, a)) return true;
    return termSignConflict(a, b) || operatorConflict(a, b);
  }

  // ---- Operators, inequalities and charges ----
  // normalize() drops symbols, so "OH^-" and "OH^+", "y=x+3/2" and
  // "y=x-3/2", "x < 17/15" and "x > 17/15", or "a*b" and "a/b" would read
  // the same. Each side's symbols are collected, and the two conflict when
  // one has a symbol whose opposite the other has instead (+ against -,
  // * against /), or both state a comparison and the comparisons differ
  // (<, >, ≤, ≥, =, ≠). An answer that leaves the symbols out ("OH" for
  // "OH^-") isn't contradicting the key, so it's judged as before.
  // A dash glued between two letters ("alpha-helix", "beta-plus") or a
  // letter and a digit ("G-2", "A-1") is a hyphen or a label, unless the
  // answer has other math in it ("y=x-3/2", "ΔG = ΔH-TΔS").
  function operatorsOf(raw) {
    const str = String(raw == null ? '' : raw)
      .replace(/<=|=</g, '≤').replace(/>=|=>/g, '≥').replace(/!=|=\/=|<>/g, '≠')
      .replace(/[\u2212\u2013\u2010\u2014]/g, '-').replace(/[×·∙]/g, '*').replace(/÷/g, '/');
    const mathy = /[=<>≤≥≠^+*/()]/.test(str);
    const ops = new Map();
    const add = (c) => ops.set(c, (ops.get(c) || 0) + 1);
    for (let i = 0; i < str.length; i++) {
      const c = str[i];
      if (c === '-') {
        const prev = str[i - 1] || ' ', next = str[i + 1] || ' ';
        if (/[A-Za-z]/.test(prev) && /[A-Za-z]/.test(next) && !mathy) continue;
        if (/[A-Za-z]/.test(prev) && /\d/.test(next) && !mathy) continue;
        if (/\d/.test(prev) && /\d/.test(next) && !mathy) continue; // a range, "20-21"
        add('-');
      } else if ('+*/<>≤≥=≠'.includes(c)) {
        add(c);
      }
    }
    return ops;
  }
  // Labelled parts ("1) +, 2) –, 3) -") are compared part by part: counting
  // symbols over the whole answer can't tell "1) -, 2) -, 3) +" from it, and
  // would read the "-" that ends part 2 of "1) + 2) - 3) -" as the sign of
  // the 3. Null when the two don't label the same parts.
  function labelledParts(raw) {
    const str = String(raw == null ? '' : raw);
    const marks = itemMarkers(str);
    if (marks.length < 2 || marks.some((m, i) => m.num !== i + 1)) return null;
    return marks.map((m, i) => str.slice(m.end, i + 1 < marks.length ? marks[i + 1].index : str.length)
      .replace(/^[\s:]+/, '').replace(/[\s,;.]+$/, ''));
  }
  function partSignConflict(a, b) {
    const pa = labelledParts(a), pb = labelledParts(b);
    if (!pa || !pb || pa.length !== pb.length) return null;
    return pa.some((x, i) => signConflict(x, pb[i]));
  }
  function operatorConflict(a, b) {
    const parts = partSignConflict(a, b);
    if (parts !== null) return parts;
    const oa = operatorsOf(a), ob = operatorsOf(b);
    // The same letters and numbers with the division left out: "h(2pi)" or
    // "h 2 pi" (2πh) for h/(2π). A missing times sign is implied, a missing
    // division sign never is (December 20, 2026).
    // (Only for expressions in letters: a ratio written "4 : π" or "6 to 7",
    // two bare numbers, and names such as "RV Sally Ride" for "R/V Sally
    // Ride" are left alone.)
    const bare = (s) => String(s).toLowerCase().replace(/π/g, 'pi').replace(/[^a-z0-9]/g, '');
    const undivided = (oa.get('/') || 0) ? b : a;
    if (!(oa.get('/') || 0) !== !(ob.get('/') || 0) && bare(a) && bare(a) === bare(b)
      && /[a-z]/.test(bare(a)) && !/:|\bto\b/i.test(undivided)
      && ![a, b].some((s) => /[A-Za-z]{3,}/.test(String(s).replace(/pi/gi, '')))) return true;
    if (!oa.size || !ob.size) return false;
    // Same numbers and letters, arranged into a different expression:
    // "x-y+z" for "x+y-z", "b/a" for "a/b" (counting symbols can't see it).
    if (expressionConflict(a, b)) return true;
    // One side has more of a symbol and the other more of its opposite: a
    // sign, charge or operation was swapped ("x^2-1/3x^4" for "x^2+1/3x^4").
    // A symbol simply missing on one side ("1/(i hbar)" for "1/(i*hbar)")
    // isn't a swap.
    const d = (c) => (oa.get(c) || 0) - (ob.get(c) || 0);
    if (d('+') * d('-') < 0 || d('*') * d('/') < 0) return true;
    // One inequality on each side: compare them as "low < high", so
    // "17/15 > x" agrees with "x < 17/15" and disagrees with "x > 17/15".
    const ia = inequalityOf(a), ib = inequalityOf(b);
    if (ia && ib) {
      if (ia.strict !== ib.strict) return true;
      return ia.lo !== ia.hi && ia.lo === ib.hi && ia.hi === ib.lo;
    }
    const cmp = (o) => ['<', '>', '≤', '≥', '=', '≠'].filter((x) => o.has(x)).filter((x, _, all) => !(x === '=' && all.length > 1)).join('');
    // ("=" next to another comparison is part of it, so it's left out.)
    const ca = cmp(oa), cb = cmp(ob);
    if (ia || ib) return false; // "x < 3" against "3 > x or so": leave it to the rest
    return !!ca && !!cb && ca !== cb;
  }
  // ---- Expressions compared by structure ----
  // A plain algebraic expression (numbers, letters, + - * / ^, brackets,
  // functions such as cos(x), radicals √x, absolute values |x|, signed
  // exponents as in "x^-2", and implicit multiplication as in "1/3x^4") is
  // parsed and written
  // out in one canonical form: sums as a sorted list of signed terms,
  // products as sorted factors over sorted factors. So "y+x" meets "x+y" and
  // "1-x" meets "-x+1", while "x-y+z" (for "x+y-z"), "b/a" (for "a/b") and
  // "y^-2+x" (for "x^-2+y") don't. Anything else (words, units, commas,
  // charges like "OH^-") doesn't parse, and is left to the other checks.
  const EXPR_FUNCS = new Set(['SIN', 'COS', 'TAN', 'SEC', 'CSC', 'COT', 'ARCSIN', 'ARCCOS', 'ARCTAN',
    'SINH', 'COSH', 'TANH', 'LN', 'LOG', 'EXP', 'SQRT', 'ABS']);
  // Longer names that are symbols, not words.
  const EXPR_NAMES = new Set(['PI', 'HBAR', 'ALPHA', 'BETA', 'GAMMA', 'DELTA', 'EPSILON', 'THETA', 'LAMBDA',
    'SIGMA', 'OMEGA', 'PHI', 'PSI', 'RHO', 'TAU', 'ETA', 'ZETA', 'KAPPA', 'CHI', 'NU', 'MU', 'XI']);
  function exprTokens(raw) {
    const s = String(raw == null ? '' : raw).toUpperCase()
      .replace(/[−–‐—]/g, '-').replace(/[×·∙⋅]/g, '*').replace(/÷/g, '/')
      .replace(/[[{]/g, '(').replace(/[\]}]/g, ')');
    const re = /\s*(?:(\d+(?:\.\d*)?|\.\d+)|([A-Zα-ωΑ-Ωπ](?:[A-Zα-ωΑ-Ωπ]|_[A-Z0-9]+)*)|([-+*/^()=|√∛]))/y;
    const out = [];
    let i = 0;
    while (i < s.length) {
      if (/^\s+$/.test(s.slice(i))) break;
      re.lastIndex = i;
      const m = re.exec(s);
      if (!m) return null;
      if (m[1]) out.push({ t: 'num', v: m[1].replace(/^0+(?=\d)/, '').replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '') || '0' });
      else if (m[2]) out.push({ t: 'id', v: m[2] });
      else out.push({ t: m[3] });
      i = re.lastIndex;
    }
    return out;
  }
  function parseExpression(raw) {
    const toks = exprTokens(raw);
    if (!toks || !toks.length) return null;
    let p = 0;
    // Inside |...| a "|" closes the bar; outside one it opens a new one
    // ("2|x|" is 2 times |x|).
    let bars = 0;
    const peek = () => toks[p] && toks[p].t;
    const startsAtom = () => ['num', 'id', '(', '√', '∛'].includes(peek()) || (peek() === '|' && !bars);
    function sum() {
      let n = product();
      while (peek() === '+' || peek() === '-') { const op = toks[p++].t; n = { t: op === '+' ? 'add' : 'sub', a: n, b: product() }; }
      return n;
    }
    function product() {
      let n = unary();
      for (;;) {
        if (peek() === '*' || peek() === '/') { const op = toks[p++].t; n = { t: op === '*' ? 'mul' : 'div', a: n, b: unary() }; }
        else if (startsAtom()) n = { t: 'mul', a: n, b: power() };
        else return n;
      }
    }
    function unary() {
      if (peek() === '-') { p++; return { t: 'neg', x: unary() }; }
      if (peek() === '+') { p++; return unary(); }
      return power();
    }
    function power() {
      const base = atom();
      if (peek() === '^') {
        p++;
        // A sign after "^" is a signed exponent when an operand follows it
        // ("x^-2", "e^-x"), and a charge when nothing does ("OH^-", "Na^+ +
        // Cl^-"), which doesn't parse. "W^+ BOSON" fails on the word.
        if ((peek() === '+' || peek() === '-') && !['num', 'id', '(', '|', '√', '∛'].includes(toks[p + 1] && toks[p + 1].t)) throw new Error('charge');
        return { t: 'pow', a: base, b: unary() };
      }
      return base;
    }
    function atom() {
      const tok = toks[p++];
      if (!tok) throw new Error('end');
      if (tok.t === 'num') return { t: 'leaf', v: tok.v };
      if (tok.t === 'id') {
        if (EXPR_FUNCS.has(tok.v) && peek() === '(') { p++; const arg = sum(); if (toks[p++]?.t !== ')') throw new Error(')'); return { t: 'fn', name: tok.v, x: arg }; }
        // A word ("BOSON", "ION") means this isn't a bare expression.
        if (/^[A-Z]{3,}$/.test(tok.v) && !EXPR_FUNCS.has(tok.v) && !EXPR_NAMES.has(tok.v)) throw new Error('word');
        return { t: 'leaf', v: tok.v };
      }
      if (tok.t === '(') { const n = sum(); if (toks[p++]?.t !== ')') throw new Error(')'); return n; }
      // a radical takes the operand right after it: "√2/2" is (√2)/2
      if (tok.t === '√' || tok.t === '∛') return { t: 'fn', name: tok.t === '√' ? 'SQRT' : 'CBRT', x: atom() };
      if (tok.t === '|' && !bars) {
        bars++;
        const n = sum();
        bars--;
        if (toks[p++]?.t !== '|') throw new Error('|');
        return { t: 'fn', name: 'ABS', x: n };
      }
      throw new Error('token');
    }
    try {
      const sides = [sum()];
      while (peek() === '=') { p++; sides.push(sum()); }
      return p === toks.length ? sides : null;
    } catch (e) { return null; }
  }
  // { sign, str } for a node, with sums and products in canonical order.
  function canonSum(node) {
    const terms = [];
    (function walk(n, s) {
      if (n.t === 'add') { walk(n.a, s); walk(n.b, s); }
      else if (n.t === 'sub') { walk(n.a, s); walk(n.b, -s); }
      else if (n.t === 'neg') walk(n.x, -s);
      else { const f = canonProduct(n); terms.push({ s: s * f.sign, str: f.str }); }
    })(node, 1);
    if (terms.length === 1) return { sign: terms[0].s, str: terms[0].str };
    terms.sort((x, y) => (x.str < y.str ? -1 : x.str > y.str ? 1 : x.s - y.s));
    // "-(b-a)" and "(a-b)" are one thing: the first term carries the sign.
    const sign = terms[0].s;
    return { sign, str: '(' + terms.map((x) => (x.s * sign > 0 ? '+' : '-') + x.str).join('') + ')' };
  }
  function canonProduct(node) {
    const num = [], den = [];
    let sign = 1;
    (function walk(n, top, bottom) {
      if (n.t === 'mul') { walk(n.a, top, bottom); walk(n.b, top, bottom); }
      else if (n.t === 'div') { walk(n.a, top, bottom); walk(n.b, bottom, top); }
      else if (n.t === 'neg') { sign = -sign; walk(n.x, top, bottom); }
      else { const f = canonAtom(n); sign *= f.sign; top.push(f.str); }
    })(node, num, den);
    if (num.length === 1 && !den.length) return { sign, str: num[0] };
    num.sort(); den.sort();
    return { sign, str: '[' + num.join('*') + (den.length ? '/' + den.join('*') : '') + ']' };
  }
  function canonAtom(n) {
    if (n.t === 'leaf') return { sign: 1, str: n.v };
    if (n.t === 'fn') { const x = canonSum(n.x); return { sign: 1, str: n.name + '(' + (x.sign < 0 ? '-' : '') + x.str + ')' }; }
    if (n.t === 'pow') {
      const b = canonSum(n.a), e = canonSum(n.b);
      return { sign: 1, str: '{' + (b.sign < 0 ? '-' : '') + b.str + '}^{' + (e.sign < 0 ? '-' : '') + e.str + '}' };
    }
    return canonSum(n); // a bracketed sum or product
  }
  function exprLeaves(sides) {
    const out = [];
    const walk = (n) => {
      if (!n) return;
      if (n.t === 'leaf') out.push(n.v);
      else if (n.t === 'fn') { out.push(n.name + '('); walk(n.x); }
      else { walk(n.a); walk(n.b); walk(n.x); }
    };
    sides.forEach(walk);
    return out.sort().join(' ');
  }
  // An equation's sides in either order ("y=x+1" is "x+1=y").
  function canonExpression(sides) {
    return sides.map((s) => { const c = canonSum(s); return (c.sign < 0 ? '-' : '+') + c.str; }).sort().join('=');
  }
  // Both sides parse, use exactly the same numbers and letters, and still
  // come out as different expressions. Different numbers or letters ("x^2"
  // against "x2", "0.5x" against "x/2") are another kind of difference, left
  // to the rest of the grader.
  function expressionConflict(a, b) {
    const ea = parseExpression(a), eb = parseExpression(b);
    if (!ea || !eb || ea.length !== eb.length) return false;
    if (exprLeaves(ea) !== exprLeaves(eb)) return false;
    return canonExpression(ea) !== canonExpression(eb);
  }
  // A formula rather than words: it has math symbols, and every word in it is
  // a variable, function or named constant ("x^-2 + √y", "-ln|cos x| + C").
  // A hyphenated name ("alpha-helix") has no math symbols (see operatorsOf).
  const MATH_WORDS_OK = new Set([...EXPR_FUNCS, ...EXPR_NAMES, 'CBRT']);
  function isMathAnswer(raw) {
    const str = String(raw == null ? '' : raw);
    if (!operatorsOf(str).size && !/[√∛|^]/.test(str)) return false;
    return !(str.toUpperCase().match(/[A-Z]{3,}/g) || []).some((w) => !MATH_WORDS_OK.has(w));
  }
  // A reaction's sides, each a sorted list of its species: "N2 + 3H2 →
  // 2NH3" is [["3H2", "N2"], ["2NH3"]]. A "+" after "^" or before nothing
  // but another "+" or the end is a charge ("H^+ + OH^-", "Na+ + Cl-").
  const ARROW_RE = /\s*(?:→|⟶|⇌|⇄|<=+>|<-+>|-+>|=+>|\byields\b|\bproduces\b|\bforms\b)\s*/i;
  function reactionSides(raw) {
    const sides = String(raw == null ? '' : raw).split(ARROW_RE);
    if (sides.length !== 2) return null;
    return sides.map((side) => {
      const species = [];
      let depth = 0, cur = '';
      for (let i = 0; i < side.length; i++) {
        const ch = side[i];
        if ('([{'.includes(ch)) depth++;
        else if (')]}'.includes(ch)) depth = Math.max(0, depth - 1);
        const next = side.slice(i + 1).trim()[0];
        if (ch === '+' && !depth && side[i - 1] !== '^' && next && next !== '+') { species.push(cur); cur = ''; continue; }
        cur += ch;
      }
      species.push(cur);
      return species.map((x) => compact(x)).filter(Boolean).sort();
    });
  }
  // "7 mm" is seven millimeters, not 7·m·m: it isn't 7 m^2, nor "5 ss" 5 s^2
  // (December 30, 2026).
  const squaredUnit = (t) => (String(t).trim().match(/[\d)]\s*(?:([ms])\s*(?:\^\s*\(?2\)?|²|2|[*·]\s*\1))$/i) || [])[1];
  const doubledUnit = (t) => (String(t).trim().match(/[\d)]\s*([ms])\1$/i) || [])[1];
  function unitMixUp(a, b) {
    return (!!squaredUnit(a) && !!doubledUnit(b)) || (!!doubledUnit(a) && !!squaredUnit(b));
  }
  function sameMath(a, b) {
    if (unitMixUp(a, b)) return false;
    const ra = reactionSides(a), rb = reactionSides(b);
    if (ra || rb) return !!ra && !!rb && ra.every((side, i) => side.join(' + ') === rb[i].join(' + '));
    const ea = parseExpression(a), eb = parseExpression(b);
    if (ea && eb) return ea.length === eb.length && canonExpression(ea) === canonExpression(eb);
    const ia = inequalityOf(a), ib = inequalityOf(b);
    return !!ia && !!ib && ia.strict === ib.strict && ia.lo === ib.lo && ia.hi === ib.hi;
  }
  function inequalityOf(raw) {
    const str = String(raw == null ? '' : raw).replace(/<=|=</g, '≤').replace(/>=|=>/g, '≥');
    const ops = str.match(/[<>≤≥]/g);
    if (!ops || ops.length !== 1) return null;
    const [left, right] = str.split(/[<>≤≥]/);
    const L = normalize(left), R = normalize(right);
    if (!L || !R) return null;
    const op = ops[0];
    const less = op === '<' || op === '≤';
    return { strict: op === '<' || op === '>', lo: less ? L : R, hi: less ? R : L };
  }

  // A bare decimal against a key of "FRACTION UNIT-WORD(S)" or the reverse,
  // compared by value (see sameValue). The rest of the key must be
  // plain unit words - not "PI", "SQRT 2", "X" or anything with a digit,
  // where dropping it changes the answer.
  const NOT_UNIT_WORDS = new Set(['PI', 'SQRT', 'CBRT', 'I', 'E', 'X', 'Y', 'Z', 'N', 'K', 'T', 'TIMES', 'OVER', 'PLUS', 'MINUS']);
  function bareValueMatchesKey(raw, key) {
    const pr = pureNumber(raw), lk = leadingValue(key);
    if (!pr || !lk || !lk.rest || pr.digits === lk.digits) return false;
    const words = lk.rest.split(' ');
    if (!words.every((w) => /^[A-Z]{2,}$/.test(w) && !NOT_UNIT_WORDS.has(w))) return false;
    return sameValue(pr, lk);
  }

  function normEqual(a, b) {
    if (signConflict(a, b)) return false;
    const pa = pureNumber(a), pb = pureNumber(b);
    if (pa && pb) return sameValue(pa, pb);
    const na = normalize(a), nb = normalize(b);
    if (na === nb || leadingValueEqual(a, b)) return true;
    // A Greek letter becomes its name with spaces around it, a typed name
    // has only the spaces that were typed ("Rω^2" is "R OMEGA 2", "R
    // omega^2" is "R OMEGA2"): with one in the answer, spacing doesn't count.
    return GREEK_TEST.test((String(a) + String(b)).toUpperCase()) && na.length > 0 && na.replace(/ /g, '') === nb.replace(/ /g, '');
  }
  // Only whitespace is dropped (punctuation is kept, so "1.5" never meets
  // "15"), and only for answers containing a letter, since spacing is
  // meaningful inside bare numbers ("1 2" vs "12").
  function compact(s) {
    return String(s == null ? '' : s).toUpperCase().replace(/['’‘]/g, "'")
      .replace(/\^\(([^()]*)\)/g, '$1').replace(/[\^_]/g, '').replace(/\s+/g, '');
  }
  function compactEqual(a, b) {
    if (signConflict(a, b)) return false;
    const ca = compact(a);
    return ca.length >= 2 && /[A-Z]/.test(ca) && ca === compact(b);
  }

  // A plain substring check for the containment helpers would let an answer match
  // inside a completely different, sometimes opposite-meaning word - "STABLE"
  // is literally a substring of "UNSTABLE" (the "UN" prefix aside), so
  // without a word-boundary requirement "stable unstable" would fuzzy-match
  // a choice reading "Unstable; unstable" even though they mean opposite
  // things. Requires `needle` to appear bounded by the string's edges or a
  // space on both sides, i.e. as whole word(s), not embedded in a larger one.
  function containsWholeRun(haystack, needle) {
    let start = 0;
    while (true) {
      const idx = haystack.indexOf(needle, start);
      if (idx === -1) return false;
      const before = idx === 0 ? ' ' : haystack[idx - 1];
      const endIdx = idx + needle.length;
      const after = endIdx >= haystack.length ? ' ' : haystack[endIdx];
      if (before === ' ' && after === ' ') return true;
      start = idx + 1;
    }
  }

  // The typed answer contains the whole key plus more ("sodium chloride" for
  // "SODIUM", "full moon" for "FULL"). That's sometimes the right answer said
  // with extra words and sometimes a different answer, so checkAnswer only
  // ever reports it as "close" for the player to confirm. The other direction
  // (typing only part of the key, "carbon" for "CARBON DIOXIDE") is an
  // incomplete answer and never matches.
  // Naming items from the question's own numbered list is looser: there are
  // only a few candidates on screen, so "diatoms" may pick out an item that
  // reads "Diatoms (marine)" and the reverse.
  function eitherContains(a, b) {
    if (signConflict(a, b)) return false;
    const na = normalize(a);
    const nb = normalize(b);
    if (!na || !nb) return false;
    if (na === nb) return true;
    return (na.length >= 4 && containsWholeRun(nb, na)) || (nb.length >= 4 && containsWholeRun(na, nb));
  }

  function typedContainsKey(typed, key) {
    if (signConflict(typed, key)) return false;
    const nt = normalize(typed);
    const nk = normalize(key);
    if (!nt || !nk || nt === nk) return false;
    return nk.length >= 4 && containsWholeRun(nt, nk);
  }

  // ---- Word-order-independent + typo-tolerant matching ----
  // Handles two common near-misses that a strict string comparison marks
  // wrong: answering a multi-word answer's words in a different order
  // ("jupiter saturn" for "Saturn and Jupiter"), and small typos in a word
  // ("deuterosomes" for "deuterostomes"). Never used for the reject list,
  // which stays a strict match.
  const STOPWORDS = new Set(['AND', 'OR', 'THE', 'A', 'AN', 'OF']);
  function tokenize(s) {
    // ("A" after a number is amperes, not the article: "5 A" is not "5";
    // and a last "A" is a letter, never the article: "VITAMIN A", "TYPE A")
    return normalize(s).split(' ').filter((w, i, all) => w && (!STOPWORDS.has(w)
      || (w === 'A' && (/\d$/.test(all[i - 1] || '') || (i > 0 && i === all.length - 1)))));
  }
  // The whole key with one slip in a word of it, and more said around it:
  // "guasss law for electricity" for GAUSS'S LAW (since December 29, 2026; a
  // key spelled right with more around it was Close already).
  function typedContainsMisspeltKey(typed, key) {
    if (signConflict(typed, key) || isMathAnswer(typed) || isMathAnswer(key)) return false;
    const t = tokenize(typed), k = tokenize(key);
    // (nor with a number or a list of numerals, and a short word alone is too
    // easily another: "Rachel Carson" for CARBON)
    if (!k.length || t.length <= k.length || k.join('').length < 7 || !k.some((w) => w.length >= 5) || k.some((w) => /[^A-Z'-]/.test(w)) || t.some((w) => /\d/.test(w))) return false;
    for (let i = 0; i + k.length <= t.length; i++) {
      let slips = 0;
      if (k.every((w, j) => {
        if (sameWord(t[i + j], w)) return true;
        const d = w.length >= 5 ? slipsBetween(t[i + j], w) : Infinity;
        slips += d;
        return d === 1;
      }) && slips <= 1) return true;
    }
    return false;
  }
  // Small words are left alone (a 1-2 letter difference between short words
  // can flip to a totally different, wrong word - e.g. "RNA" vs "DNA" - so
  // no tolerance there); tolerance grows slowly with word length. A
  // four-letter word takes one slip ("irn", "zinx"; since December 20, 2026:
  // a typo only ever makes an answer Close, never right).
  function typoTolerance(len) {
    if (len <= 3) return 0;
    if (len === 4) return 1;
    if (len <= 7) return 1;
    if (len <= 12) return 2;
    return 3;
  }
  // The number of slips between two words: a letter added, left out or
  // changed, or two neighbouring letters swapped ("nuetron", "heluim",
  // "thrid"), each one slip (a swap counted as two until December 20, 2026,
  // so most swapped letters were simply wrong rather than Close).
  function levenshtein(a, b) {
    const m = a.length, n = b.length;
    if (m === 0) return n;
    if (n === 0) return m;
    const d = [];
    for (let i = 0; i <= m; i++) { d.push(new Array(n + 1).fill(0)); d[i][0] = i; }
    for (let j = 0; j <= n; j++) d[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[m][n];
  }
  // Word pairs one or two letters apart that name different things, so a
  // "typo" between them is really a different answer: HYPERTONIC/HYPOTONIC,
  // ALKANE/ALKENE, NITRATE/NITRITE, TRIPHOSPHATE/DIPHOSPHATE, ... Each pair
  // is a swap of one piece of the word for the other.
  const CONTRAST_SWAPS = [
    ['HYPER', 'HYPO'], ['ENDO', 'EXO'], ['ENDO', 'ECTO'], ['EXO', 'ECTO'],
    ['INTER', 'INTRA'], ['HOMO', 'HETERO'], ['MICRO', 'MACRO'], ['SUB', 'SUPER'],
    ['PRO', 'EU'], ['AFF', 'EFF'], ['MONO', 'DI'], ['DI', 'TRI'], ['MONO', 'TRI'],
    ['TRI', 'TETRA'], ['ANE', 'ENE'], ['ANE', 'YNE'], ['ENE', 'YNE'],
    ['ATE', 'ITE'], ['IDE', 'ATE'], ['IDE', 'ITE'], ['OUS', 'IC'],
    // (since December 29, 2026: "decrease" for INCREASE and "uncompetitive"
    // for NONCOMPETITIVE were Close)
    ['INCREAS', 'DECREAS'], ['NONCOMPET', 'UNCOMPET'], ['NORTH', 'SOUTH'], ['EAST', 'WEST'], ['ONSHORE', 'OFFSHORE'],
    ['INFLATION', 'DEFLATION'], ['HEIGHT', 'WEIGHT'], ['ENCRYPT', 'DECRYPT'], ['ASSOCIAT', 'DISSOCIAT'], ['ACTIVE', 'REACTIVE'],
    ['ABSOR', 'ADSOR'], ['REFLECT', 'REFRACT'], ['MOLAL', 'MOLAR'], ['ANABOL', 'CATABOL'], ['ANABATIC', 'KATABATIC'], ['BLAST', 'CLAST'],
    ['GENOTYP', 'PHENOTYP'], ['CHEMO', 'PHOTO'], ['EFFUSION', 'DIFFUSION'], ['INCLINATION', 'DECLINATION'], ['ELASTIC', 'PLASTIC'],
    ['INDUCT', 'CONDUCT'], ['DIAMAGNET', 'PARAMAGNET'], ['FERRO', 'FERRI'], ['SECANT', 'COSECANT'], ['TANGENT', 'COTANGENT'], ['INJECTIVE', 'BIJECTIVE'],
    ['PHOTON', 'PHONON'], ['NEUTRON', 'NEURON'], ['NEUTRON', 'NEUTRINO'], ['BAROMETER', 'MANOMETER'],
    ['LACTOSE', 'GALACTOSE'], ['ASE', 'OSE'], ['METHAN', 'ETHAN'], ['METHYL', 'ETHYL'], ['ANAL', 'ANOL'], ['ANAL', 'ANONE'], ['ANOL', 'ANONE'],
    ['ANE', 'ANOL'], ['ANE', 'ANAL'], ['ANE', 'ANONE'], ['CHLORIDE', 'CHLORINE'], ['FLUORIDE', 'FLUORINE'], ['BROMIDE', 'BROMINE'], ['IODIDE', 'IODINE'],
    ['PHENOL', 'PHENYL'], ['AMMONIA', 'AMMONIUM'], ['CARBONATE', 'BICARBONATE'], ['CYSTINE', 'CYSTEINE'], ['THYMINE', 'THIAMINE'], ['ADENINE', 'ADENOSINE'], ['GUANINE', 'GUANOSINE'],
    ['PYRIDINE', 'PYRIMIDINE'], ['TYROSINE', 'THYROXINE'], ['EPINEPHRINE', 'NOREPINEPHRINE'], ['RIBOSOM', 'RIBOZYM'], ['LYSOSOM', 'LYSOZYM'], ['NUCLEUS', 'NUCLEOLUS'],
    ['DIENCEPHAL', 'TELENCEPHAL'], ['DIENCEPHAL', 'MESENCEPHAL'], ['TELENCEPHAL', 'MESENCEPHAL'], ['OMASUM', 'ABOMASUM'], ['CHLOROPLAST', 'CHROMOPLAST'],
    ['MIOCENE', 'PLIOCENE'], ['PALEOCENE', 'PALEOGENE'], ['CENOZOIC', 'MESOZOIC'], ['GRANITE', 'GRAPHITE'], ['GRAPHENE', 'GRAPHITE'], ['YTTRIUM', 'YTTERBIUM'],
    // (since December 30, 2026)
    ['CHLORIDE', 'FLUORIDE'], ['CHLORO', 'FLUORO'], ['CHLORO', 'BROMO'], ['FLUORO', 'DIFLUORO'], ['FLUORO', 'TRIFLUORO'], ['ACETYLSALICYL', 'METHYLSALICYL'],
    ['PEPTIDE', 'PEPTIDASE'], ['BICUSPID', 'TRICUSPID'], ['HEXAGON', 'HEPTAGON'], ['HEMOGLOBIN', 'LEGHEMOGLOBIN'], ['ALBUMIN', 'OVALBUMIN'],
    ['COMMENSAL', 'AMENSAL'], ['COMMENSAL', 'AMMENSAL'], ['SIN', 'SINH'], ['COS', 'COSH'], ['TAN', 'TANH'],
  ];
  // Prefixes that negate the word they're on: AEROBIC/ANAEROBIC, BIOTIC/ABIOTIC.
  const SALT_RE = /(?:SUL(?:F|PH)|NITR|PHOSPH|CHLOR|BROM|IOD|CHROM|SELEN|TELLUR|ARSEN|ANTIMON|MANGAN|FERR|SILIC|TITAN|TUNGST|URAN|STANN|PLUMB|ALUMIN|VANAD|CARBON|THION|BOR)[AI]TES?$/;
  const NEGATING_PREFIXES = ['A', 'AN', 'UN', 'NON', 'IN', 'IM', 'IR', 'IL', 'DIS', 'DE', 'ANTI'];
  function swapsTo(a, b, from, to) {
    for (let i = a.indexOf(from); i !== -1; i = a.indexOf(from, i + 1)) {
      if (a.slice(0, i) + to + a.slice(i + from.length) === b) return true;
    }
    return false;
  }
  function contrastingWords(a, b) {
    // (a doubled M is a slip: "tetrammethyl" isn't tetraethyl)
    if (/MM(?:ETHYL|ETHAN)/.test(a) || /MM(?:ETHYL|ETHAN)/.test(b)) return false;
    for (const [x, y] of CONTRAST_SWAPS) {
      // (only a salt or an ion has an -ate and an -ite: "climite" and
      // "postulite" are slips)
      if (x === 'ATE' && y === 'ITE' && !SALT_RE.test(a)) continue;
      if (swapsTo(a, b, x, y) || swapsTo(a, b, y, x)) return true;
    }
    return NEGATING_PREFIXES.some((p) => a === p + b || b === p + a);
  }

  // Another word altogether, spelled right, isn't a slip: "transpiration" for
  // TRANSCRIPTION, "waning" for WAXING (since December 30, 2026). REAL_TERMS
  // are the bank's answer words that are near enough another one to have been
  // Close; tools/look-alikes.js makes the list. Two forms of one word
  // ("polyploidy" for POLYPLOID) are still Close.
  const WORD_ENDINGS = new Set('S ES ED D ER ERS OR ORS ING INGS ION IONS IC ICS ICAL AL ALLY LY ILY ELY ATELY OUS E ITY Y ACY IES ISM ISMS IST ISTS ENCE ENCES ENCY ENT ENTS ANT ANTS ANCE ANCY ATE ATED ATES ATING ATION ATIONS ATIVE IVE ILE A AE AN ANS IA ATA ETE ETES OTA OID OIDS OIDAL AR ARY IAN IANS IZE IZED IZING IZATION LESS NESS ABLE IBLE ILITY SIS TIC SES ST EDRON EDRA EDRAL'.split(' ').concat(''));
  // endings that belong together only as a pair: ALLUVIAL/ALLUVIUM,
  // SPECTROMETER/SPECTROMETRY, HETEROZYGOTE/HETEROZYGOUS
  const ENDING_PAIRS = new Set(['AL UM', 'AR UM', 'AL US', 'AL IS', 'IC IS', 'AL ON', 'ER RY', 'O IC', 'O ISM', 'OS IC', 'OS ISM', 'IZE IS', 'OTE OUS', 'ONT OSIS', 'ONT OTIC', 'SE TIC', 'ERLY ERN', 'AS EAN', 'AN O', 'AN I', 'O I']);
  // and words for one thing that don't end alike
  const SAME_THING = new Set(['ETHENE ETHYLENE', 'PROPENE PROPYLENE', 'GLYCERIN GLYCEROL', 'GLYCERINE GLYCEROL', 'ALGAE ALGAL', 'GLIA GLIAL',
    'DIOXYGEN OXYGEN', 'DIHYDROGEN HYDROGEN', 'DINITROGEN NITROGEN', 'DIFLUORINE FLUORINE', 'AMINE AMINO', 'BICONVEX CONVEX', 'BICONCAVE CONCAVE', 'VALLEY VALLES', 'VALLEYS VALLES', 'MARINER MARINERIS', 'REMNANT REMANENT']);
  // and words that end alike but name two things: SILICA/SILICATE,
  // CONDUCTION/CONDUCTOR, REACTANCE/REACTANT
  const TWO_THINGS = new Set('SULFUR SULFURIC CARBON CARBONIC SILICA SILICATE SOLUTE SOLUTION CONDUCTION CONDUCTOR INDUCTION INDUCTOR REACTION REACTOR RECEPTION RECEPTOR CHROMATE CHROMATIC CHROMATE CHROMATIN LACTATE LACTATION FORMATE FORMATION REACTANCE REACTANT RADIAN RADIANT TROPIC TROPISM VARIABLE VARIANCE GALEN GALENA METALLIC METALLOID POSITION POSITIVE MAGNETAR MAGNET MAGNETAR MAGNETIC EUROPA EUROPE CAPACITOR CAPACITY PRIME PRIMER STREAM STREAMER PORPHYRIA PORPHYRY TRANSIT TRANSITION TRANSVERSE TRANSVERSION OCTANE OCTANS DIRECT DIRECTION GRADIAN GRADIENT MEDIAL MEDIAN EQUATION EQUATOR OPPOSITE OPPOSITION GRAPHICS GRAPHS PARABOLIC PARABOLOID HYPERBOLIC HYPERBOLOID TURBIDITE TURBIDITY RADII RADIO CYTOKINES CYTOKINESIS CYTOKINE CYTOKINESIS SPACE SPACER TERMINAL TERMINATION'.split(' ').flatMap((w, i, l) => (i % 2 ? [] : [`${w} ${l[i + 1]}`, `${l[i + 1]} ${w}`])));
  function sameRoot(a, b) {
    if ([[a, b], [a.replace(/S$/, ''), b.replace(/S$/, '')]].some(([x, y]) => x !== y && TWO_THINGS.has(`${x} ${y}`))) return false;
    if (SAME_THING.has(`${a} ${b}`) || SAME_THING.has(`${b} ${a}`)) return true;
    // (LEVELING/LEVELLING: a letter doubled is a spelling)
    const single = (w) => w.replace(/([LMNPRT])\1(?=ING|ED|ATION)/g, '$1');
    if (single(a) === single(b)) return true;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    for (let j = i; j >= Math.max(4, i - 3); j--) {
      const x = a.slice(j), y = b.slice(j);
      if ((WORD_ENDINGS.has(x) && WORD_ENDINGS.has(y)) || ENDING_PAIRS.has(`${x} ${y}`) || ENDING_PAIRS.has(`${y} ${x}`)) return true;
    }
    return false;
  }
  const REAL_TERMS = new Set(`
ABLATION ABNORMAL ABOMASUM ABRASION ABSCISIC ABSCISSA ABSOLUTE ABSORPTION ACCEPTOR ACCRETION ACCUMULATION ACCURATE ACETAL ACETATE ACETYL ACETYLATION
ACHIRAL ACHONDRITES ACID ACIDITY ACIDS ACTIN ACTINIDES ACTINOBACTERIA ACTION ACTIVATION ACTIVATOR ACTIVE ACTIVITY ACTUATOR ACYLATION ADAMS ADAPTATION
ADAPTIVE ADDITION ADDITIVE ADENINE ADENOSINE ADHERENS ADHESION ADIABATIC ADSORPTION AEDES AERENCHYMA AERIAL AEROBE AEROBES AEROBIC AFFERENT AFFINITY
AFRICAN AGAR AGATE AGBR AGENTS AGES AGROBACTERIUM AIDS ALANINE ALDOL ALFISOLS ALGAL ALGOL ALICE ALKALI ALKALINE ALKANE ALKANES ALKENE ALKENES ALKYL
ALKYLATION ALKYNE ALKYNES ALLEE ALLELE ALLEN ALLENE ALLOCHTHONOUS ALLOPOLYPLOID ALLOPOLYPLOIDY ALLOTROPE ALLOTROPES ALLUVIAL ALLUVIUM ALLYL ALMANDINE
ALONG ALPS ALTITUDE ALUMINA ALUMINUM ALVEOLI ALVEOLUS ALVIN AMAZONIAN AMAZONITE AMERICAN AMIDE AMIDES AMINE AMINES AMMONIA AMMONIFICATION AMMONIUM
AMNION AMOC AMOR AMOUNT AMPA AMPACITY AMPERAGE AMPERE AMPHIBOLE AMPHIBOLITE AMPHIDROMIC AMPHIPROTIC AMPS AMYLASE AMYLASES AMYLOSE ANABATIC ANABOLIC
ANABOLISM ANAEROBE ANAEROBES ANAEROBIC ANAGENESIS ANALOGOUS ANALYSIS ANDERSON ANDES ANDISOL ANDISOLS ANDREAS ANEUPLOIDY ANGLE ANGULAR ANHYDRASE
ANHYDRIDE ANHYDRITE ANILINE ANION ANISOTROPIC ANISOTROPY ANKLE ANNULAR ANODE ANORTHITE ANORTHOSITE ANOVA ANTARCTIC ANTERIOR ANTHRACENE ANTHRACIS
ANTHRACITE ANTHROPOCENE ANTHROPOGENIC ANTI ANTIBODIES ANTIBODY ANTICLINE ANTIMONY ANTINODES ANTOINE ANTON ANTS ANUS APATITE APHELION APHOTIC APICOPLAST
APIOLOGY APOCRINE APOPLAST APPARENT APPETITE AQUARIDS AQUARIUS ARACHNID ARACHNO ARAGONITE ARCH ARCHEGONIA ARCHEGONIUM ARCS ARCUATE AREA ARENE ARETE
ARGO ARGON ARID ARIDISOL ARIEL ARIES ARMATURE ARMS AROMATIC ARSENIC ARSENIDE ARTERIES ARTERIOLES ARTESIAN ASEXUAL ASPARTAME ASPARTATE ASSISTANCE
ASSOCIATION ASTATINE ASTER ASTERISK ASTERISM ASTERISMS ASTEROID ASTEROIDEA ASTEROIDS ASTROCYTES ASYMMETRIC ASYNCHRONOUS ATACTIC ATLANTIC ATOMIC
ATOMICITY ATRIAL ATTO ATTRACT ATTRACTION ATTRITION AUDITION AUTOCHTHONOUS AUTOCRINE AUTOPOLYPLOID AUTOPOLYPLOIDY AVERAGE AVES AVOCADO AVOGADRO AXIOM
AXION AXIONS AXIS AXON AXONS AZEOTROPE AZEOTROPES BACILLI BACILLUS BACK BACTERIA BACTERIAL BACTERIUM BAGGING BAKING BALL BAND BANDS BANG BANK BARK BARN
BAROMETER BARR BARRED BARREL BARS BASAL BASALT BASE BASES BASIC BASIN BASINS BASIS BATESIAN BATS BATTERIES BAUD BEACH BEADS BEAKER BEAMING BEAR BEARING
BEARINGS BEATING BEATS BEAVER BEDDING BELL BELT BELTS BENT BENZOIC BERKELIUM BERYLLIUM BETA BETATRON BIAS BICARBONATE BIJECTIVE BILATERAL BILE BILL
BILLION BIMOLECULAR BINDING BIOACCUMULATION BIOLOGICAL BIOLOGY BIOLUMINESCENCE BIOMAGNIFICATION BIOS BIOSPHERE BIOTECHNOLOGY BIOTIC BIOTIN BIOTROPHS
BIPOLAR BIPYRAMIDAL BIRCH BIRTH BISULFATE BISULFITE BITS BITUMINOUS BIVALVES BLACK BLAST BLEACH BLEBBING BLENDING BLOCH BLOCK BLOCKING BLOOD BLOOM BLOT
BLOTTING BLUESCHIST BLUESHIFT BOAT BOILS BOLOMETER BOND BONDING BONDS BONE BONES BONINITE BOOK BOOSTING BOOT BOOTING BORANE BORDER BORE BORN BORNITE
BORON BOROSILICATE BOSE BOSON BOTH BOUND BRACKETT BRAIN BRAKING BRASS BRAUN BREAKING BREATHING BREEZE BRIDGE BRIDGES BRIGHT BRINE BROMIDE BROMINE
BROMOMETHANE BROWN BRYOPHYTES BUBBLE BUBONIC BUDDING BULB BULK BULL BURET BURN BURROW BURST BUTANAL BUTANE BUTANOL BUTENE BUTYNE CABLE CACL CADHERINS
CALCITE CALCRETE CALIFORNIA CALIFORNIUM CALLING CALLOSE CALLOSUM CALORIC CALORIE CALORIES CALVIN CALVING CAMP CANARY CANE CANNOT CANONICAL CAPACITOR
CAPACITY CARBAMATE CARBAMIDE CARBENE CARBIDE CARBON CARBONACEOUS CARBONATE CARBONIC CARBONIFEROUS CARBONYL CARBONYLS CARBOXYL CARBOXYLASE CARBOXYLATE
CARDIOID CARDIOSIS CARE CARL CARLO CARNOT CAROTENE CARPALS CARPELS CARRYING CARSON CASCADES CASPARIAN CASPASES CASPIAN CAST CATABOLIC CATABOLISM
CATALASE CATALYST CATARACT CATENARY CATION CAVA CAVE CAVEOLAE CAVEOLIN CAVES CAVITATION CELL CELLULAR CELLULASE CELLULOID CELLULOSE CEMENTATION
CENOZOIC CENTAUR CENTAURI CENTAURS CENTAURUS CENTER CENTRAL CENTRIOLE CENTRIOLES CENTS CEPHALIZATION CEPHEIDS CEPHEUS CERES CERIUM CESIUM CFCS CGMP
CHAIN CHAIR CHALCOGEN CHALCOGENS CHANGE CHANGES CHANGING CHANNELS CHAPERONES CHAPERONINS CHAR CHARA CHARGE CHARGED CHARGES CHARLES CHARM CHARMED
CHAROPHYTES CHART CHASE CHAT CHELATION CHEMICAL CHEMOAUTOTROPH CHEMOAUTOTROPHIC CHEMOAUTOTROPHS CHEMOCLINE CHEMOHETEROTROPH CHEMOHETEROTROPHIC
CHEMOLITHOTROPH CHEMORECEPTORS CHEMOSYNTHESIS CHERT CHEST CHIRAL CHLORATE CHLORIC CHLORIDE CHLORIDES CHLORINE CHLORITE CHLORO CHLOROETHANE
CHLOROFLUOROCARBONS CHLOROMETHANE CHLOROPHYLL CHLOROPHYTA CHLOROPHYTES CHLOROPLAST CHLOROPLASTS CHLOROSIS CHLOROUS CHOLESTERIC CHOLESTEROL CHONDRITE
CHONDRITES CHONDRULES CHORD CHORIONIC CHROMATE CHROMATIC CHROMATIN CHROMITE CHROMIUM CHROMOPHORE CHROMOPLAST CHROMOPLASTS CHROMOSPHERE CHRONIC CILIATES
CINDER CITRATE CITRIC CLAMS CLASS CLASSIFICATION CLAST CLASTIC CLAUS CLAYS CLINE CLOCK CLONE CLONES CLONING CLOTTING CLUSTER CLUSTERS COAL COAST COASTS
COAT COBBLE COBE COBOL COCCOLITHOPHORES COCCOLITHOPHORIDS CODE CODOMINANCE CODON COENZYME COEVOLUTION COFACTOR COFACTORS COGENERATION COHESIN COHESINS
COHESION COIL COKE COLD COLDER COLI COLLIDER COLLUVIUM COLON COLOR COLORLESS COMA COMBINATION COMMUNITY COMPACTION COMPANION COMPENSATION COMPETITION
COMPETITIVE COMPILER COMPLEMENTARITY COMPLEMENTARY COMPLEMENTATION COMPLETE COMPLEX COMPLEXES COMPOSITE COMPOSITION COMPRESSIBILITY COMPRESSION
COMPROPORTIONATION COMPUTER CONCENTRATION CONCRETE CONDENSATION CONDITION CONDUCTANCE CONDUCTION CONDUCTOR CONE CONES CONFOCAL CONFORMATION CONIC
CONICAL CONIFEROUS CONJUGATION CONJUNCTION CONJUNCTIVA CONNECTIN CONNECTIVE CONNEXINS CONNEXONS CONSERVATION CONSTANT CONSTELLATION CONSTITUTIONAL
CONSTRUCTION CONT CONTACT CONTAIN CONTAINS CONTENT CONTEXT CONTINUITY CONTINUOUS CONTOURS CONTRACTION CONTRADICTION CONTRAILS CONTRAST CONVECTION
CONVECTIVE CONVOLUTIONAL COOH COOKING COOL COOLER COOLING COOPER COPI COPII COPOLYMERS COPPER CORAL CORD CORE COREPRESSOR CORES CORI CORIOLIS CORK
CORMS CORN CORNEA CORNER CORONAVIRIDAE CORPUS CORTEX CORTICAL CORTISOL COSECANT COSINE COST COSTS COTANGENT COTRANSPORT COUPLING COVER CRACKING
CRAYFISH CREATINE CREATININE CRESCENT CREST CRITICAL CROP CROSS CROWN CRUST CRYOLITE CRYOLOGY CRYOSPHERE CRYOVOLCANISM CRYOVOLCANOES CRYSTALLIZATION
CSCL CUBE CURIE CURIUM CURL CURRENT CURVE CYAN CYANO CYANOBACTERIA CYCLIC CYCLIN CYCLOBUTADIENE CYCLOBUTANE CYCLOHEPTANE CYCLOHEXANE CYCLOHEXANOL
CYCLOHEXANONE CYCLOHEXENE CYCLOID CYCLONIC CYCLOPENTADIENE CYCLOPENTANE CYCLOPENTANONE CYCLOPENTENE CYCLOSILICATE CYCLOSILICATES CYLINDER CYSTEINE
CYSTINE CYTOKINES CYTOKINESIS CYTOKININ CYTOKININS CYTOLOGY CYTOSINE DAMPED DAMPING DAMS DARK DATA DATABASE DATING DATIVE DAVISSON DAWN DAYS DDNTPS
DEAD DEAMINATION DEATH DECANE DECISION DECLINATION DECOMPOSITION DECOMPRESSION DECREASE DECREASED DECREASES DECREASING DECRYPTION DEFICIENCY DEFINITE
DEFLATION DEFLECTION DEFORESTATION DEFORMATION DEHYDRATION DEHYDROGENATION DEIONIZATION DELAMINATION DELETION DENITRIFICATION DENSITY DEPENDENT
DEPOLARIZATION DEPOSITION DEPRESSION DEPTH DESALINATION DESCENT DESENSITIZATION DESERTIFICATION DESMOSINE DESMOSOME DESTRUCTION DEUTERON DEVIATION DHEA
DIABASE DIABETES DIACYLGLYCEROL DIAGENESIS DIAKINESIS DIALYSIS DIAMAGNETISM DIAMETER DIAPEDESIS DIATOMIC DIBORANE DIBORON DIBROMOETHANE DICARBON DICER
DICHLOROMETHANE DICHROMATE DIELECTRIC DIENCEPHALON DIETHYL DIFFERENT DIFFUSION DIFLUORIDE DIFLUORINE DIGESTION DIKARYOTIC DILATION DIMER DIMERIZATION
DIMETHYL DIMETHYLAMINE DINUCLEOTIDE DIODE DIONE DIOXANE DIOXIDE DIPLOID DIPOLAR DIPPER DIPROTIC DIRECT DIRECTION DISCONFORMITY DISCONTINUITY
DISCONTINUOUS DISCOTIC DISPROPORTIONATION DISSOCIATION DISTILLATION DISTRIBUTARIES DISULFIDE DIVISION DNTPS DODECANE DOES DOME DOMES DOMINANCE DONE
DOTS DOUBLING DOWN DRAG DRAGGING DRAM DRAWING DRIFT DRINKING DROP DRUG DSDNA DSRNA DUCT DULL DUNE DUPLICATION DURATION DURING DUSK DUST DYES DYNAMIC
DYNAMICS DYNAMIN DYNE EACH EARLY EARS EAST EASTERLIES EASTWARD ECLIPSE ECLIPSED ECLIPSES ECLIPTIC ECOLOGICAL ECOLOGY ECTODERM ECTOMYCORRHIZAE EDGE
EDWIN EFFERENT EFFERVESCENCE EFFICIENCY EFFLORESCENCE EFFUSION EGGS EIGHT EJECTION ELASTIC ELASTICITY ELASTIN ELECTRIC ELECTRODE ELECTROGENIC
ELECTROLYTE ELECTROLYTIC ELECTROMETER ELECTRON ELECTRONIC ELECTRONS ELECTROSCOPE ELECTROSTATIC ELECTRUM ELEVATION ELIMINATION ELLIPSE ELLIPTIC
ELUVIATION EMBRYOPHYTES EMIGRATION EMISSION EMISSIONS EMULSION EMULSIONS ENAMINE ENCRYPTION ENDERGONIC ENDOCRINE ENDOCYTOSIS ENDODERM ENDODERMIS
ENDOMYCORRHIZAE ENDONUCLEASE ENDORHEIC ENDOSOME ENDOSPERM ENDOSPORE ENDOTHERMIC ENOLASE ENOLATE ENONE ENZYME EPINEPHRINE EPIPHYSIS EPIPHYTES EPOXIDE
EQUATION EQUATIONS EQUATOR ERBIUM ERGODIC ERGOSPHERE ERGS ERIS EROS ERUPTION ERUPTIONS ERWIN ESKER ESKERS ESTER ESTERIFICATION ESTERS ESTIVATION
ESTROGEN ETHANAL ETHANE ETHANOIC ETHANOL ETHENE ETHER ETHERS ETHOLOGY ETHYL ETHYLENE ETHYNE EUBACTERIA EUCHROMATIN EUKARYOTIC EULERIAN EUPHOTIC
EUPLOIDY EUROPA EUROPE EURYARCHAEOTA EUTROPHIC EVEN EVENING EVENT EVENTS EVERY EVOLUTION EXAPTATION EXCHANGE EXCISION EXCITON EXCLUSION EXCRETION
EXERGONIC EXFOLIATION EXIST EXOCRINE EXOCYTOSIS EXON EXONS EXONUCLEASE EXORHEIC EXOSPHERE EXOTHERMIC EXPANSINS EXPANSION EXPLOSION EXTENSION EXTERIOR
EXTERNAL EXTINCTION EXTRACTION EXTRINSIC EXTRUSION EXTRUSIVE EYES FABRICATION FACE FACET FACT FACTOR FACTORS FADH FALL FALLING FALLS FANS FAST FASTER
FATS FAULTING FAULTS FEATHERS FEET FEMUR FERMENTATION FERN FERRIMAGNETISM FERROELECTRIC FERROMAGNETIC FERROMAGNETISM FERTILIZATION FEVER FEWER FIBROSIS
FIBROUS FIELD FILAMENT FILAMENTS FILE FILES FILM FILTRATION FINCHES FINE FINITE FIRE FIRES FIREWIRE FIRMWARE FIRN FISSION FIVE FIXATION FIXED FLAGELLA
FLAGELLIN FLAGELLUM FLAME FLARE FLASH FLASK FLAT FLAX FLIES FLOAT FLOATING FLOOD FLOOR FLORIDA FLOUNDER FLOUR FLOW FLOWER FLOWERING FLOWING FLUORESCEIN
FLUORESCENCE FLUORESCENT FLUORIDE FLUORINE FLUORITE FLUVIAL FLUX FMOC FOAM FOCAL FOCUS FOLATE FOLD FOLDS FOLIATED FOLIATION FOLLICLE FOOD FOOT FORAMS
FORESHOCK FORESHORE FORM FORMALIN FORMALITY FORMATION FORMS FORWARDS FOUNDER FOUR FRACKING FRACTION FRACTIONAL FRAGMENTATION FRAME FRANCIS FRANCIUM
FRAP FREE FREEZE FREEZING FRET FRICTION FRICTIONAL FRINGING FROG FROM FRONT FROST FUEL FULL FUMARASE FUMARATE FUMAROLE FUNCTION FUNCTIONAL FUNCTIONS
FURROW FUSION GABA GAIA GAIN GAINS GALACTIC GALACTOSE GALEN GALENA GALL GALLIUM GALVANIZATION GAMETOPHORE GAMETOPHYTE GASES GASIFICATION GASTRIC
GASTRIN GATE GATEWAYS GELATIN GELIFLUCTION GEMINI GEMINIDS GENE GENERATION GENES GENETICS GENOTYPE GENUS GEOGRAPHIC GEOLOGY GEOMETRIC GEOMORPHOLOGY
GEORGE GEOSTATIONARY GEOSTROPHIC GEOSYNCHRONOUS GEOTHERM GEOTHERMAL GETS GIGAHERTZ GILL GILLS GLACIATION GLAND GLASS GLIA GLIDING GLOBE GLUONIUM GLUT
GLUTAMATE GLUTAMIC GLUTAMINE GLYCERINE GLYCEROL GLYCINE GLYCOGENESIS GLYCOGENOLYSIS GLYCOL GLYCOPROTEINS GOAT GODEL GOES GOLD GONAD GOOD GORGE GOUT
GRACE GRADIAN GRADIENT GRAIN GRAINS GRAM GRAMS GRAND GRANITE GRANULE GRANULITE GRAPE GRAPH GRAPHENE GRAPHICS GRAPHITE GRAPHS GRASS GRAVEL GRAVITATION
GRAVITON GRAVITY GREATER GREATEST GREENING GRID GRINDING GROIN GROINS GROUND GUANINE GUANOSINE GULLS GUSTATION GUTTATION HADLEY HAIL HAIR HAIRS HALF
HALIDE HALITE HALL HALLEY HALO HALOCLINE HALOGEN HALOGENATION HALOGENS HALVES HAND HANGING HANS HARD HARMONIC HASH HASHING HAVE HCLO HCOOH HEAD HEAP
HEARING HEART HEAT HEATING HECK HEIGHT HELICAL HELICASE HELICITY HELIOSPHERE HEMATITE HEMISPHERE HEMIZYGOUS HENDERSON HESS HEXAFLUORIDE HEXAGONAL
HEXANAL HEXANE HEXANOL HEXENE HFCS HILL HISTAMINE HISTIDINE HOBR HOLE HOLES HOLOGRAPHY HOLOMICTIC HOLOMORPHIC HOMEOMORPHISM HOMOCLINE HOMOLOGOUS
HOMOLYSIS HOMOZYGOUS HOOD HOOP HORN HORSE HORSES HORST HORSTS HOTTER HOUR HUBBLE HUMOR HYDRA HYDRATION HYDRAZINE HYDRAZONE HYDRIDE HYDRO HYDROELECTRIC
HYDROFLUOROCARBONS HYDROGENATION HYDROLYSIS HYDROMETER HYDROMETHANE HYDROPHILIC HYDROPHOBIC HYDROXIDE HYGROMETER HYPERBOLA HYPERBOLIC HYPERBOLOID
HYPERECHOIC HYPERGIANTS HYPERION HYPERNOVA HYPERON HYPERTONIC HYPOECHOIC HYPOTONIC IDENTITY ILLITE ILMENITE IMBIBITION IMBRICATION IMINE IMMUNITY
IMPERFECT IMPLOSION IMPOSSIBLE INACTIVE INCENTER INCHES INCLINATION INCLUSION INCOMPLETE INCOMPRESSIBILITY INCREASE INCREASED INCREASES INCREASING
INCUBATOR INDEPENDENT INDICATOR INDICATORS INDIRECT INDUCER INDUCTANCE INDUCTION INDUCTIVE INDUCTOR INDUCTORS INELASTIC INERT INERTIAL INFECTION
INFERIOR INFILTRATION INFINITE INFINITY INFLATION INFLECTION INFORMATION INGESTION INHIBITION INITIATION INJECTIVE INORGANIC INOSILICATES INSECT INSERT
INSERTION INSOLATION INSTABILITY INSULATION INSULATOR INSULIN INTEGRAL INTEGRASE INTEGRATED INTEGRATION INTEGRIN INTERACTION INTERCALATION INTERFERONS
INTERIOR INTERNAL INTERNEURONS INTERPOLATION INTERPRETATION INTERTIDAL INTRINSIC INTRUSION INTRUSIVE INTUITION INULIN INVERSE INVERSES INVERSION
INVERTEBRATES INVERTED INVERTER INVOLUTION INWARD IODIDE IODINE IONIC IONIZATION IONOSPHERE IONS IRAN IRIS IRON IRRATIONAL IRREGULAR IRREVERSIBLE
IRROTATIONAL ISENTROPIC ISOCHORIC ISOECHOIC ISOELECTRIC ISOELECTRONIC ISOLATION ISOMERASE ISOMERISM ISOMERIZATION ISOMERS ISOMETRIC ISOPROPYL ISOSTATIC
ISOTACTIC ISOTHERM ISOTHERMAL ISOTHERMIC ISOTONIC ISOTOPE ISOTROPIC ISOTROPY ITER JAMES JAVA JETS JOINT JOINTS JOLT JUMPING JUNCTION JUNCTIONS JUNE
JUNG JUST JWST KAME KAMES KARL KATABATIC KEPLERIAN KEROGEN KEROSENE KETENE KETONE KEYSTONE KILLER KILOMETER KILOMETERS KINEMATICS KINESIN KINESIS
KINETICS KITE KORARCHAEOTA LACA LACERATE LACI LACK LACTASE LACTATE LACTATION LACTIC LACTONES LACTOSE LACY LACZ LAKE LAMELLA LAMINAR LAMINARIN LAMP LAND
LARAMIDE LARVA LASER LAST LATE LATERAL LATERITE LATERITES LATITUDE LATITUDES LAUE LAVA LAYER LEACHING LEAD LEADS LEAF LEARNING LEAST LEFT LEGS LEMUR
LENS LENSING LENTICULAR LEPTIN LEPTON LESS LEVEE LEVEL LEVELING LEVER LEVICONDUCTOR LIBRATION LICE LICL LIFE LIFT LIFTING LIGAMENT LIGAMENTS LIGASE
LIGHT LIGHTING LIGHTNING LIGNIFICATION LIGNITE LILAC LIMB LIME LIMITING LIMONITE LINAC LINE LINEN LINES LINK LINUS LINUX LIOH LION LIPASE LIPOPROTEINS
LISP LIST LITER LITERS LITHIFICATION LITHOGENOUS LIVER LIVERS LOAD LOAM LOBE LOCAL LOCATION LOCI LOCKING LOCUS LOESS LONG LONGSHORE LOOP LORD LOSS LOVE
LOWER LOWERING LUMEN LUNA LUNAR LUNG LUSTER LYASE LYME LYONIZATION LYOTROPIC LYSE LYSOSOME LYSOZYME MACH MACROEVOLUTION MAFIC MAGENTA MAGIC MAGMATIC
MAGNESIUM MAGNET MAGNETAR MAGNETARS MAGNETIC MAGNETISM MAGNETITE MAGNETIZATION MAGNETON MAGNETRON MAGNETS MAGNIFICATION MAGNON MAIN MAINE MAIZE MALE
MALIC MALTASE MALTOSE MALUS MAMMALS MAMMATUS MANOMETER MAPLE MARCASITE MARCH MARE MARGIN MARIE MARINE MARKS MARS MARSH MARTIN MASER MASS MASSES MASSIVE
MAST MATE MATER MATERIAL MATING MATTER MATURATION MATURE MEAN MEANDERING MEAT MEDIAL MEDIAN MEGAHERTZ MEISSNER MELAMINE MELANIN MELATONIN MELT MELTING
MELTS MERIDIAN MEROMICTIC MEROMORPHIC MESA MESENCEPHALON MESO MESOHYL MESON MESOPHYLL MESOSPHERE MESOTROPHIC MESOZOIC MESSIER META METABOLIC METABOLISM
METACENTRIC METAL METALLIC METALLOID METAMORPHIC METAMORPHISM METAMORPHOSIS METANEPHRIDIA METANEPHRIDIUM METASTABILITY METEOR METEOROLOGY METEORS METER
METERS METHANAL METHANE METHANOGENESIS METHANOGENS METHANOIC METHANOL METHYL METHYLAMINE METHYLENE METROLOGY MICA MICAS MICE MICROEVOLUTION MICROMETERS
MICROSCALE MICROSCOPE MIGMATITE MIGRATION MILE MILES MILK MILKY MILLER MILLIBAR MILLIKAN MILLILITER MILLILITERS MILLIMETER MILLIMETERS MILLION MIMAS
MIME MINERALIZATION MINING MINUS MIOCENE MIRA MIRNA MISTRAL MITRAL MIXED MIXING MIXOTROPHIC MIXOTROPHS MIXTURE MODE MODEL MODEM MODERATOR MODULATION
MOFS MOHO MOIST MOISTURE MOLALITY MOLAR MOLARITY MOLD MOLDS MOLE MOLECULAR MOLES MOLTING MOMENT MOMENTUM MONAD MONATOMIC MOND MONK MONOCLINE MONOCOT
MONOCOTS MONOCYTE MONOCYTES MONOGAMY MONOMICTIC MONOMORPHISM MONOPHOSPHATE MONOSACCHARIDE MONOSACCHARIDES MONOSOMIC MONOSOMY MONS MONTE MONTH MONTHS
MOON MOONS MOOSE MORAINE MORE MORPHINE MORPHOGENESIS MORPHOLOGY MORTALITY MOSS MOSSES MOST MOTH MOTHS MOTOR MOUNT MOUNTAIN MOUNTAINS MOUSE MOUTH MOVE
MOVEMENT MOVING MRNA MUCH MULLER MULLERIAN MULTIMETER MUON MUONS MUSCLES MUSCULAR MUSCULUS MUTATION MUTATIONS MYCELIA MYCELIUM MYCOBACTERIUM MYCOLOGY
NABR NABRO NACL NACLO NADH NADPH NAME NAMES NANO NANOMETER NANOMETERS NANOTECHNOLOGY NAOCL NAOH NATIONAL NATIVE NATURE NEAP NEAR NECK NEGATIVE NEKTON
NEMATODA NEOCRYSTALLIZATION NEOGENE NEON NEOPROTEROZOIC NESOSILICATE NESOSILICATES NEURAL NEURON NEURONS NEUTRAL NEUTRINO NEUTRINOS NEUTRON NEUTRONS
NEUTROPHIL NEVER NEWTON NEWTONS NIDO NIGHT NIHONIUM NINE NINO NIOBIUM NITRATE NITRATES NITRATION NITRIC NITRIDE NITRIFICATION NITRILE NITRITE NITROGEN
NITROGENOUS NITROMETHANE NITROUS NODE NOISE NONCOMPETITIVE NONCONFORMITY NONE NONELECTROLYTE NONSPONTANEOUS NOON NOREPINEPHRINE NORM NORMAL NORMALITY
NORMALIZATION NORTHEAST NORTHERN NORTHWARD NORTHWEST NOSE NOTATION NOVA NUCLEAR NUCLEASE NUCLEI NUCLEIC NUCLEOID NUCLEOLI NUCLEOLUS NUCLEONS NUCLEOTIDE
NUCLEUS NULL NUTATION NUTRITION OBDUCTION OBJECTIVE OBLATE OBLIGATE OCCLUSION OCEANS OCTANE OCTANS ODORLESS OFFSHORE OGIVE OILS OLDER OLIGOCENE OLIVE
OMASUM OMNIPOTENT ONCOGENE ONCOLOGY ONION ONSHORE ONTOGENY OOCYTE OOGENESIS OORT OPACITY OPAL OPERATOR OPHIOLOGY OPPOSITE OPPOSITION OPTICAL OPTIMAL
ORANGE ORBITALS ORBITS ORDER ORGANIC ORIGINAL ORION ORIONIDS ORIONIS OROGENESIS OROGENY OROGRAPHIC OSMOLARITY OSTEOBLASTS OSTEOCLASTS OSTEOCYTES OTHER
OTTER OTTO OUTER OUTWARD OVAL OVARIES OVER OVIPARITY OVIPAROUS OVOVIVIPARITY OVOVIVIPAROUS OVULATION OXIDE OXIME OZONE OZONOSPHERE PACIFIC PAGE PAIN
PAIR PAIRING PAIRS PALEOCENE PALEOGENE PALEOMAGNETISM PALLASITES PANCREAS PANGENESIS PARABOLIC PARABOLOID PARALLAX PARALLEL PARALOGOUS PARAMAGNETISM
PARAMETRIC PARAPATRIC PARASITE PARASITES PARENCHYMA PARENT PARENTAL PARHELION PARIETAL PARITY PARTIAL PARTICLE PARVOVIRUS PASS PASSIVE PATH PATHOLOGY
PATHWAYS PAUL PAULI PAULING PAVEMENT PEAK PEAR PEARL PEARLY PEAS PEAT PECTIN PEDIMENT PEGMATITE PELLICLE PENETRATION PENTAGON PENTANE PENTANOL
PENTOXIDE PEPTIDES PERFECT PERIHELION PERIODIC PERIPATRIC PERMINERALIZATION PEROXIDASE PEROXIDE PEROXIDES PERSEIDS PERSEUS PETA PETAL PETROLOGY PFUND
PHAGE PHASE PHENOL PHENOLPHTHALEIN PHENOTYPE PHENYL PHISHING PHONON PHONONS PHOSPHATASE PHOSPHATASES PHOSPHATE PHOSPHATES PHOSPHINE PHOSPHODIESTER
PHOSPHODIESTERASE PHOSPHOLIPASE PHOSPHOLIPID PHOSPHOLIPIDS PHOSPHORIC PHOSPHORS PHOSPHORUS PHOTIC PHOTOAUTOTROPH PHOTOAUTOTROPHIC PHOTOAUTOTROPHS
PHOTOELECTRIC PHOTOHETEROTROPH PHOTOHETEROTROPHIC PHOTOLYSIS PHOTON PHOTONS PHOTOPSIN PHOTOSYNTHESIS PHYLLITE PHYLLOSILICATE PHYLLOSILICATES PICO
PICOMETERS PICORNAVIRIDAE PICT PIEZOELECTRIC PIGMENT PIGMENTS PILLOW PILOT PILUS PINCH PINE PING PINGO PINK PINNA PINOCYTOSIS PION PIONS PIPE PIRNA
PITCH PITH PIVOT PLAGUE PLAIN PLANE PLANET PLANETS PLANT PLANTS PLAQUE PLASMAS PLASMID PLASMIDS PLASMIN PLASMON PLASMONS PLASTIC PLASTICITY PLASTICS
PLASTID PLASTIDS PLATE PLATO PLATY PLESIOMORPHY PLIOCENE PLOT PLUCKING PLUNGING PLUS PLUTINOS PLUTO PLUTON PLUTONIC PLUTONIUM PLUTONS PLUVIAL POINT
POINTS POISON POISSON POLAR POLARIS POLARITY POLARIZATION POLARIZED POLE POLES POLJE POLLUTION POLYESTER POLYETHER POLYKETIDES POLYMERASE
POLYMERIZATION POLYMERS POLYMORPHIC POLYPEPTIDES POLYSACCHARIDE POLYSACCHARIDES PONS POOL POOR POPULATION PORIFERA PORPHYRIA PORPHYRIN PORPHYRY PORT
POSITION POSITIVE POSITRON POSITRONS POSSIBLE POST POTOCYTOSIS POUND POWDER POWER PRECESSION PRECISION PREDATION PRIMASE PRIMASES PRIMATES PRIME PRIMER
PRIMERS PRIMES PRINCIPAL PRINCIPLE PRION PRIONS PROCESSES PRODUCE PRODUCER PRODUCERS PRODUCES PRODUCT PRODUCTION PRODUCTS PROGRADE PROGRAM PROJECTION
PROMETHEUS PROMETHIUM PROPANAL PROPANE PROPANOL PROPANONE PROPENE PROPHAGE PROPHAGES PROPHASE PROPULSION PROPYLENE PROPYNE PROTEASE PROTEASES
PROTEASOME PROTEASOMES PROTECTION PROTEINS PROTEROZOIC PROTEUS PROTISTA PROTISTANS PROTOCOL PROTON PROTONS PROTOSTAR PROTOSTARS PROTOZOA PROVIRUS
PTEROPODS PULL PUMPING PURINE PURKINJE PYRAMIDAL PYRIDINE PYRIDOXINE PYRIMIDINE PYROGENS PYROLYSIS PYROPHOSPHATE PYROXENE PYROXENES QUADRUPLE
QUADRUPLED QUADRUPLES QUADRUPOLE RACE RACEMATE RACKET RADIAL RADIAN RADIANS RADIANT RADIATION RADIATIVE RADICAL RADICALS RADICLE RADII RADIO
RADIOACTIVE RADIUM RADIUS RADON RAIN RAMP RANGE RAPIDITY RARE RATE RATFISH RATIO RATIONAL RAYON RAYS RBCL RBCS REABSORPTION REACTANCE REACTANT
REACTANTS REACTION REACTIONS REACTIVE REACTIVITY REACTOR REACTORS REAL RECEPTION RECEPTOR RECESSIVE RECOMBINATION RECUMBENT RECURRENT RECURSIVE REDUCES
REDUCTASE REDUCTION REDUCTIVE REFLECTING REFLECTION REFLEX REFLUX REFRACTING REFRACTION REFRACTIVE REGELATION REGENERATION REGIONAL REGISTER REGOLITH
REGRESSION REGULAR REGULARIZATION REGULATION REGULATOR REIONIZATION REJECTION RELATION RELATIVE RELATIVITY RELAXATION REMNANT REMOVING RENAL RENE
RENORMALIZATION REOVIRUS REPAIRING REPLICATION REPOLARIZATION REPOSE REPRESSOR REPRODUCTION REPTILES REPULSION RERADIATION RESET RESISTANCE RESISTOR
RESOLUTION RESONANT RESOURCE RESPIRATION RESPONSE REST RESTRICTION RETICULAR RETINAL RETINOL RETROVIRUS REVERSIBLE RHEA RHENIUM RHEOLOGY RHIZOIDS
RHIZOMES RHODOPSIN RHOMBUS RHYOLITE RIBOSE RIBOSOME RIBOSOMES RIBOZYME RIBOZYMES RIBULOSE RICE RICH RIDGE RIDGES RIFT RIFTING RIGHT RIME RING RISE
RISES RIVER RIVERS RNAI RNAP ROCKET ROCKING RODS ROENTGEN RONTGEN ROOT ROSE ROSES ROSS ROTATION ROTATIONAL ROTIFERA ROTOR ROUGH ROUND RRNA RUBBER RUBP
RUBY RUMEN RUST RUTHENIUM RUTHERFORD RUTHERFORDIUM SAGE SALK SALP SALT SALTATION SALTPETER SALTS SALTWATER SAME SAMPLE SAMPLING SAND SANDS SANIDINE
SANIDINITE SAPONIFICATION SAPROBES SAPROPHYTE SARS SATURATED SATURATION SCALE SCALENE SCALING SCANNING SCID SCINTILLATION SCORIA SCORPION SCORPIUS
SCOTIA SCREE SCREENING SCREW SCRUBBER SEAL SEALS SEAMOUNT SEARCH SECANT SECRETIN SECRETION SECTION SECTOR SEDIMENT SEDIMENTATION SEDIMENTS SEED SEEING
SEGMENT SEIF SELECTINS SELECTION SELECTIVE SELF SEMICONDUCTOR SEMICONDUCTORS SENSING SENSITIZATION SEPAL SEPALS SEPTA SERIAL SERPENS SERPENTINE
SERPENTINITE SETA SETTLING SEVEN SEXUAL SGRNA SHALE SHAPE SHARK SHARP SHEEP SHEET SHEETING SHELF SHELL SHELLS SHIFT SHINGLES SHOALING SHOCK SHOOT SHORT
SIDE SIDES SIGMA SILICA SILICATE SILICATES SILK SILKY SILL SILLS SILT SILTS SIMPLE SIMPLEX SINE SINGLE SINGLET SINGULAR SINK SIRNA SITE SITES SIZE
SKATE SKIN SLAB SLACK SLAG SLATE SLEEP SLEEPING SLEET SLIDING SLIME SLITS SLOW SLOWER SLUG SMALL SMELL SMELTING SNAKE SNAP SNARE SNORNA SNOW SNRNA SOAP
SODA SODALITE SOFAR SOFT SOHO SOIL SOILS SOLAR SOLENOID SOLEUS SOLIDS SOLIDUS SOLIFLUCTION SOLITON SOLUTE SOLUTION SOLVUS SOMA SOMATIC SONAR
SONOLUMINESCENCE SOOT SORI SOROSILICATE SOROSILICATES SORT SORTED SORUS SOUND SOUR SOURCE SOUTH SOUTHEAST SOUTHERN SOUTHWARD SOUTHWEST SPACE SPACELIKE
SPACER SPACETIME SPAIN SPALLATION SPARK SPECIAL SPECIFIC SPECTRA SPECTRAL SPECTRIN SPECTROMETER SPECTROSCOPE SPECTRUM SPEED SPHENE SPHENOID SPHENOIDAL
SPHERE SPHEROIDAL SPIKE SPIN SPINAL SPINE SPINEL SPINES SPIRAL SPIRILLUM SPIRILLUS SPIT SPLICING SPLIT SPLITTING SPONTANEOUS SPOROPHYTE SPORULATION
SPOT SPREADING SPRING SQRT SQUALENE SSDNA SSRNA STABILITY STABLE STACK STACKING STAGE STAIN STALACTITE STALACTITES STALAGMITE STALAGMITES STALL
STANDING STAPES STAR STARCH STARK STARS STATE STATES STATICS STATINS STATIONARY STAY STAYS STEAM STEEL STELE STEM STEP STERLING STEROID STEROIDS STICK
STIGMA STIRLING STOCK STOMA STOP STRAIGHT STRAIN STRAIT STRANGE STRATUM STRATUS STREAK STREAM STREAMER STREAMING STREAMLINE STREAMS STREP STRIATION
STRIATIONS STRIKE STRING STRIP STROKE STROMA STRONG STRONGER STRS STYLE SUBBITUMINOUS SUBDUCTION SUBMETACENTRIC SUBSONIC SUBSTITUTIONAL SUCRASE SUCROSE
SUCTION SULFATE SULFATES SULFIDE SULFIDES SULFITE SULFOXIDE SULFUR SULFURIC SUPERGIANTS SUPERNOVA SUPEROXIDE SUPERVISED SUPPLEMENTARY SURD SURF SWASH
SWEET SWELL SWELLING SWELLS SWIFT SYMMETRIC SYMPATRIC SYMPLESIOMORPHY SYNAPSE SYNAPSIS SYNAPTIC SYNCHRONOUS SYNODIC SYNOPTIC SYNTHASE SYNTHETASE
SYSTEMATIC SYSTEMIC TABLE TACTICITY TAIL TALUS TANGENT TANGENTS TARN TASTE TATA TAXIS TEARS TECHNOLOGY TECTOSILICATE TECTOSILICATES TELENCEPHALON
TELLURIDE TELLURIUM TELOMERASE TELOMERE TELOMERES TEMPERATE TEMPERATURE TENACITY TENSION TENSIONAL TERBIUM TERMINATION TERNARY TERPENES TERTIARY TEST
TETRACHLORIDE TETRACHLOROETHYLENE TETRAFLUORIDE TETRAFLUOROETHYLENE TETRAIODOTHYRONINE TETROXIDE TEVATRON THALAMUS THALLIUM THALLUS THAN THEBE THEIA
THEIR THEM THEN THERE THERM THERMOCLINE THERMOCYCLER THERMOELECTRIC THERMOHALINE THERMONUCLEAR THERMORECEPTORS THERMOTROPISM THEROPODS THESE THETA THEY
THIAMINE THICK THIGMOTROPISM THIN THREE THROMBIN THROMBUS THROUGH THULIUM THURSDAY THYMINE THYMOLPHTHALEIN THYROID THYROXIN THYROXINE TICK TIDE TIDES
TIGHT TILL TILLITE TIME TIMES TITAN TITANIA TITANITE TITANIUM TITIN TITRATION TOMOGRAPHY TONALITE TONICITY TONS TOPOGRAPHIC TOPOGRAPHY TOPOLOGY
TORPIDITY TORSIONAL TORUS TOWARDS TOWER TRACE TRACHEA TRACHEID TRACK TRACT TRADE TRAIT TRANSCRIPTASE TRANSCRIPTION TRANSDUCIN TRANSDUCTION TRANSFECTION
TRANSFER TRANSFERASE TRANSFORM TRANSFORMATION TRANSFORMER TRANSGRESSION TRANSITION TRANSITIONAL TRANSLATION TRANSLATIONAL TRANSLOCATION TRANSMISSION
TRANSMUTATION TRANSPIRATION TRANSPORT TRANSPORTATION TRANSPORTER TRANSPOSASE TRANSPOSE TRANSPOSITION TRANSPOSON TRANSVERSE TRANSVERSION TRAP TRAVEL
TRAWLING TREE TREMATODA TRIACYLGLYCEROL TRIACYLGLYCEROLS TRIANGULATION TRIBOLUMINESCENCE TRIBUTARIES TRICHLORIDE TRICHLOROMETHANE TRIETHYLAMINE
TRIFLUORIDE TRIGONAL TRIIODIDE TRIIODOTHYRONINE TRILLION TRIMOLECULAR TRIODE TRIOXIDE TRIPHOSPHATE TRIPLE TRIPLES TRIPLET TRIPLETS TRIPLOID TRIPOD
TRIPROTIC TRNA TROPHIC TROPIC TROPICS TROPISMS TROUGH TRUE TUBE TUBER TUBERS TUBES TUESDAY TUFA TUFF TUMOR TUNA TURBIDITE TURBIDITY TURING TWIN
TWINNING TWISTING TYROSINASE TYROSINE ULNA ULTISOLS UNCOMPETITIVE UNCONFORMITY UNDAMPED UNDULATOR UNIMOLECULAR UNIPOTENT UNIT UNIVERSE UNIX UNPOLARIZED
UNSATURATED UNSORTED UNSTABLE UNSUPERVISED UPWELLING URANIUM URCA UREA URINE URSA VALLES VALLEY VALUE VALVE VALVES VARIABLE VARIANCE VARIATION
VARIATIONS VARIES VARVE VARVES VARYING VASCULAR VATERITE VAULTS VECTOR VECTORS VEGA VEGETATION VELOCITY VENA VENATION VENT VENTRAL VENTRICLE VENTRICLES
VENTRICULAR VENTS VENUS VERNALIZATION VERTEBRATE VERTEBRATES VERTICAL VERTISOL VERY VESICULAR VESTIBULAR VIBRATION VIBRATIONAL VICTOR VIRAL VIRGA VIRGO
VIRIAL VISION VITREOUS VIVIPARITY VIVIPAROUS VOLATILE VOLCANIC VOLT VOLTAGE VOLTAIC VOLTAIRE VOLTMETER VORTEX VULCANIZATION WAALS WALL WALLS WANDERING
WANING WARM WARMING WARNING WASH WASHING WASTE WASTING WATER WAVE WAVES WAXES WAXING WAYS WEAK WEATHER WEDGE WEEK WEIGHT WELL WEST WESTERLIES WESTWARD
WETTABILITY WETTING WHALE WHEAT WHOLE WILD WILL WILLOW WIND WINDWARD WINE WIRE WITH WOBBLE WOOD WORK WORLD WORM WORMS WOULD XANTHINE XENOLITH XIST
XYLOSE XYLULOSE YANK YEAR YEARS YEAST YIELD YOLK YORK YOUR YTTERBIUM YTTRIUM ZAMS ZENO ZERO ZETA ZETTA ZIPPER ZONA ZONAL ZONE ZONES ZOOLOGY ZYGOTE
ZYGOTENE
`.trim().split(/\s+/));
  function anotherTerm(typed, key) {
    // ("mRNA" for RNA is a kind of it)
    if (/^[RD]NA$/.test(key) && typed.endsWith(key)) return false;
    return typed !== key && (REAL_TERMS.has(typed) || (/S$/.test(typed) && REAL_TERMS.has(typed.slice(0, -1)))) && !sameRoot(typed, key);
  }

  // Another form of the same word ("malleable" for MALLEABILITY, "estivate"
  // for ESTIVATION): Close even when it is more letters away than a slip
  // (since December 30, 2026). Not where the endings name two things
  // (NITRATE/NITRATION, INDUCTION/INDUCTOR).
  const FORM_PAIRS = new Set(['E ITY', ' ITY', 'IC ITY', 'LE ILITY', 'OUS ITY', 'OUS Y', 'IC Y', 'ICAL Y', 'ATE ATION', 'ATES ATION', 'ATED ATION', 'ATING ATION', 'ATED ATING', 'E ION', ' ION', 'ED ION', 'ING ION', 'ED ING', 'E ING', 'E ENCE', 'ING ENCE', 'ENT ENCE', ' NESS', 'IC ISM', ' IZATION', 'IZED IZATION', 'IZING IZATION', 'IZE IZATION']);
  const COMPOUND_RE = /^(?:HYDR|NITR|CARBON|CARBOX|PHOSPH|SULF|SILIC|ACET|CHLOR|BROM|IOD|FLUOR|CHROM|METH|ETH|AMMON|OX)/;
  function anotherForm(a, b) {
    if (Math.min(a.length, b.length) < 6 || /[^A-Z]/.test(a + b) || COMPOUND_RE.test(a) || contrastingWords(a, b)) return false;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    for (let j = i; j >= Math.max(4, i - 4); j--) if (FORM_PAIRS.has(`${a.slice(j)} ${b.slice(j)}`) || FORM_PAIRS.has(`${b.slice(j)} ${a.slice(j)}`)) return true;
    return false;
  }

  // Singular and plural of the same word: PROTON/PROTONS,
  // MITOCHONDRION/MITOCHONDRIA, AXIS/AXES, NUCLEUS/NUCLEI.
  const INFLECTION_PAIRS = [['', 'S'], ['', 'ES'], ['S', 'ES'], ['ON', 'A'], ['UM', 'A'], ['US', 'I'], ['A', 'AE'], ['IS', 'ES'], ['Y', 'IES']];
  // ...but a metal isn't its oxide, nor ammonium ammonia ("silicon" passed
  // for SILICA until December 23, 2026).
  const NOT_PLURALS = /^(?:SILIC|ALUMIN|AMMONI|MAGNESI|TITANI|ZIRCONI|URANI|VANADI|CERI|THORI|YTTRI|YTTERBI|ERBI|LANTHAN|HAFNI|INDI|EUROPI|GALLI|GERMANI|STRONTI|BARI|SCANDI|LITHI|SOD|CALIFORNI|PLASM|MES|COMM|INTR|ALEXANDRI|CORNE|GRANULOS|PIS|PAR|TAT|TACHYCARDI)(?:ON|I?UM|A)$|^(?:MIN|TETAN|TYPH|JACOB|CAROL|GEN)(?:US|I)$|^(?:BAS|BOOT|BOR|CAN|FRANC|GRAV|MOD|TAX)(?:IS|ES)$|^(?:CAS|ROS|DOS|MUS|ERAS|BAS)(?:ES)?$/;
  // Only a Greek noun makes its plural by ON -> A (a boron isn't a bora), and
  // only a hiss or an O takes a whole -ES: "plan" isn't "planes", nor
  // "test" "testes" (all passed until December 23, 2026).
  const GREEK_ON_RE = /(?:HEDR|CHONDRI|GANGLI|HELI|CRITERI|PHENOMEN|TAX|ARCHAE|ZO|AUTOMAT)$/;
  const TAKES_ES_RE = /(?:S|X|Z|CH|SH|O)$/;
  // ...and only these are -IS one and -ES many: "axes", "mitoses", "testes",
  // while "isotopis" is a slip of ISOTOPES.
  const IS_NOUN_RE = /(?:[SXV]|TEST|GLOTT|PEN|DERM|IR|AMANUENS)$/;
  function inflectionOnly(a, b) {
    if (NOT_PLURALS.test(a) && NOT_PLURALS.test(b)) return false;
    let i = 0;
    while (i < a.length && i < b.length && a[i] === b[i]) i++;
    if (i < 3) return false;
    const stem = a.slice(0, i), ta = a.slice(i), tb = b.slice(i);
    return INFLECTION_PAIRS.some(([x, y]) => ((ta === x && tb === y) || (ta === y && tb === x))
      && (x !== 'ON' || GREEK_ON_RE.test(stem))
      && (y !== 'ES' || (x === 'IS' && IS_NOUN_RE.test(stem)) || TAKES_ES_RE.test(stem) || (x === 'S' && /NTH$/.test(stem))));
  }

  // One word written two ways: a possessive counts with or without its
  // ending (HOOKE'S / HOOKES / HOOKE). Nothing else: a British spelling
  // (SULPHUR, COLOUR) is a near miss like any other misspelling.
  // (One name is so often written with an A that both spellings count.)
  const NAME_SPELLINGS = { MICHAELSON: 'MICHELSON' };
  function spellingKey(w) {
    const bare = w.replace(/'S?$/, '').replace(/'/g, '');
    return NAME_SPELLINGS[bare] || bare;
  }
  function sameWord(a, b) {
    if (a === b || inflectionOnly(a, b)) return true;
    // A roman numeral and its digit ("POPULATION II" and "population 2"):
    // the key's numeral becomes a digit only after a name it knows, so a
    // misspelt name ("poplation II") would otherwise leave the two apart.
    // (Not a lone I or V, which are also i, a pronoun, or volts.)
    if (a.length > 1 && ROMAN_VALUE[a] && String(ROMAN_VALUE[a]) === b) return true;
    if (b.length > 1 && ROMAN_VALUE[b] && String(ROMAN_VALUE[b]) === a) return true;
    const ka = spellingKey(a), kb = spellingKey(b);
    return ka.length >= 2 && (ka === kb || inflectionOnly(ka, kb));
  }

  function sameWordOrder(a, b) {
    const x = tokenize(a), y = tokenize(b);
    return x.length === y.length && x.every((w, i) => sameWord(w, y[i]) || (typoTolerance(Math.max(w.length, y[i].length)) && levenshtein(w, y[i]) <= typoTolerance(Math.max(w.length, y[i].length))));
  }
  // The same words shared out among the parts another way: "two downs and one
  // up" for TWO UPS AND ONE DOWN, "strains are ligaments, sprains are muscles"
  // for STRAINS: MUSCLES; SPRAINS: LIGAMENTS. True when the key has two parts
  // or more of two words or more, and what was typed can't be cut into those
  // same parts, in whatever order (each part's own words may be in any order).
  // On a "respectively" question the parts must be in the key's order too,
  // unless each says which it is. (All of these were right until December 28,
  // 2026.)
  const PART_BREAK_RE = /[,;|]|\s-\s|\b(?:and|but|while|whereas|then|vs\.?|versus)\b/i;
  function partsMixedUp(typed, key, questionText) {
    // ("max at -1, min at 1": a minus belongs to its number)
    const words = (x) => tokenize(String(x).replace(/(^|[\s(,=])[-−–](?=\d)/g, '$1neg'));
    // ("2) GALACTOSE AND GLUCOSE": the part's number is no word of it)
    const plain = (x) => String(x).replace(/(^|[\s;,])(?:\d|[IVX]+|[A-F])\)\s*/g, '$1');
    const tt = words(plain(typed));
    const parts = plain(key).split(PART_BREAK_RE).map(words).filter((p) => p.length);
    if (parts.length < 2 || parts.length > 6 || parts.reduce((n, p) => n + p.length, 0) !== tt.length) return false;
    const flat = parts.flat();
    // ("8:1" isn't 1:8)
    if (tt.every((w, i) => sameWord(w, flat[i]))) return false;
    // (other words altogether aren't a mix-up: "S-35 and P-32" for "protein =
    // S-35; DNA = P-32" is judged on its own)
    const spare = flat.slice();
    if (!tt.every((w) => { const i = spare.findIndex((x) => sameWord(x, w)); if (i < 0) return false; spare.splice(i, 1); return true; })) return false;
    const respective = /\brespectively\b/i.test(questionText || '') && !selfLabelled(questionText, String(key).split(PART_BREAK_RE).filter((p) => tokenize(p).length));
    if (!respective && parts.filter((p) => p.length >= 2).length < 2) return false;
    const isPart = (from, part) => {
      const left = tt.slice(from, from + part.length);
      return left.length === part.length && part.every((w) => { const i = left.findIndex((x) => sameWord(x, w)); if (i < 0) return false; left.splice(i, 1); return true; });
    };
    const cut = (from, rest) => !rest.length || rest.some((p, i) => (!respective || !i) && isPart(from, p) && cut(from + p.length, rest.filter((_, j) => j !== i)));
    return !cut(0, parts);
  }
  // The slips between a typed word and a key's, or Infinity when there are more
  // than its length allows, a digit is in it or it is another term. A
  // possessive is measured without its ending too ("guass" for GAUSS'S, which
  // was three slips until December 29, 2026).
  function slipsBetween(w, k) {
    if (/\d/.test(w + k) || contrastingWords(w, k)) return Infinity;
    const forms = (x) => (x.includes("'") ? [x, x.replace(/'/g, ''), spellingKey(x)] : [x]);
    let best = Infinity;
    for (const x of forms(w)) {
      for (const y of forms(k)) {
        const tol = typoTolerance(Math.max(x.length, y.length));
        if (!tol || contrastingWords(x, y) || anotherTerm(x, y)) continue;
        const d = levenshtein(x, y);
        if (d <= tol && d < best) best = d;
      }
    }
    return best;
  }
  // One slip and a space too many or too few: "activationnergy" for ACTIVATION
  // ENERGY, "gall bladdrr" for GALLBLADDER (since December 29, 2026). Never
  // with a one-letter word, which would be the slip ("vitamin" for VITAMIN A).
  function slipAcrossSpace(wa, wb) {
    if (Math.abs(wa.length - wb.length) !== 1) return false;
    const x = wa.join('').replace(/'/g, ''), y = wb.join('').replace(/'/g, '');
    return Math.min(x.length, y.length) >= 8 && ![...wa, ...wb].some((w) => w.length < 2 || /[^A-Z'-]/.test(w))
      && !contrastingWords(x, y) && !anotherTerm(x, y) && levenshtein(x, y) === 1;
  }
  // Pairs up each word in `a` with a not-yet-used word in `b`, in any order.
  // Returns 'exact' when every word matches exactly (only the order, stop
  // words, singular/plural or the spelling variants of sameWord differ),
  // 'typo' when some pair is only within its length's
  // typo tolerance, or null. Requires the same word count on both sides, so
  // incomplete or padded answers never get here.
  function lenientWordMatch(a, b) {
    if (signConflict(a, b)) return null;
    const wa = tokenize(a);
    const wb = tokenize(b);
    if (!wa.length || !wb.length) return null;
    if (wa.length !== wb.length) return !isMathAnswer(a) && !isMathAnswer(b) && slipAcrossSpace(wa, wb) ? 'typo' : null;
    // In math, order is meaning ("x^-2 √y" isn't "y^-2 √x"), and the
    // symbols are gone from these words, so a math answer is only matched
    // in another order when the expressions or inequalities are shown to be
    // the same ("-z+y+x" for "x+y-z", "17/15 > x" for "x < 17/15"), and
    // never with typos.
    if (isMathAnswer(a) || isMathAnswer(b)) return wa.join(' ') === wb.join(' ') || sameMath(a, b) ? 'exact' : null;
    const usedB = new Array(wb.length).fill(false);
    let typo = false;
    for (const w of wa) {
      let bestIdx = -1;
      let bestDist = Infinity;
      for (let j = 0; j < wb.length; j++) {
        if (usedB[j]) continue;
        if (sameWord(w, wb[j])) { bestIdx = j; bestDist = 0; break; }
        // Beside other words, a lone I or V is a numeral too ("PROPHASE I"
        // reads "PROPHASE 1" once the name is known, which "prohase I" isn't)
        if (wa.length > 1 && ((ROMAN_VALUE[w] && String(ROMAN_VALUE[w]) === wb[j]) || (ROMAN_VALUE[wb[j]] && String(ROMAN_VALUE[wb[j]]) === w))) { bestIdx = j; bestDist = 0; break; }
        // (a digit changed is a different number, never a typo: "24501" for 24500)
        const d = slipsBetween(w, wb[j]);
        if (d < bestDist) { bestDist = d; bestIdx = j; }
      }
      if (bestIdx === -1) return null;
      if (bestDist > 0) typo = true;
      usedB[bestIdx] = true;
    }
    return typo ? 'typo' : 'exact';
  }

  // ---- Multi-part answers ("FIRST QUARTER; FULL") ----
  // A packet answer with top-level ";" separators asks for several things at
  // once, and a student has to give every one of them, so each part is
  // matched on its own. Packets also list per-part alternates ("ACCEPT: CO2;
  // H2O", "ACCEPT: 1ST QUARTER | FULL MOON"), stored either as one
  // "|"-joined entry or as separate single-part accepts. A single-part
  // accept only ever stands in for its one part, so "LH" alone is not an
  // answer to "LUTEINIZING HORMONE; FOLLICLE STIMULATING HORMONE".

  // Splits on ";" (and a spaced " | ") outside any brackets, so "280 [W: OW.
  // E: SC; MDE]" (a transcriber note) stays one part and the absolute-value
  // bars in "LN|CSC +COT |+C" are left alone.
  function splitTopLevel(s) {
    const str = String(s);
    const out = [];
    let depth = 0, cur = '';
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if ('([{'.includes(ch)) depth++;
      else if (')]}'.includes(ch)) depth = Math.max(0, depth - 1);
      const pipe = ch === '|' && /\s/.test(str[i - 1] || '') && /\s/.test(str[i + 1] || '');
      if (depth === 0 && (ch === ';' || pipe)) { out.push(cur); cur = ''; continue; }
      cur += ch;
    }
    out.push(cur);
    return out;
  }
  // "1) MAGNONS" / "2 - EUTHERIAN" / "3: BLUE" / "II) AMYGDALA" -> the part
  // without its number. Roman labels stop at IX: "X)" is a choice letter.
  const PART_NUMBER_RE = /^\s*\(?(?:[1-9]\s*[).:–-]|(?:IX|IV|V?I{1,3}|V)\s*[):])\s*/;
  function answerParts(text) {
    if (!text || !/;|\s\|\s/.test(text)) return null;
    const parts = splitTopLevel(text).map((p) => p.trim()).filter((p) => normalize(p.replace(PART_NUMBER_RE, '')));
    return parts.length >= 2 ? parts : null;
  }
  // The forms of one part a student might reasonably give: as written, without
  // its "1)" number, just the value of a "MEDIAN = 25" / "ANODE: ZINC" label,
  // with a parenthetical dropped or kept ("STRONG (FORCE)"), or any one entry
  // of a bracketed alternate list ("[POLYSACCHARIDE, STARCH]").
  function partVariants(part) {
    const out = [part];
    const noNum = part.replace(PART_NUMBER_RE, '');
    out.push(noNum);
    const label = noNum.match(/^[A-Za-z][A-Za-z .'’-]{0,30}?\s*[=:]\s*(.+)$/);
    if (label) out.push(label[1]);
    // a multiple-choice part keyed as its letter and choice ("W) DNA
    // GLYCOSYLASE", "W ((R)-METHYL 3-HYDROXYBUTANOATE)") takes either one
    const choice = noNum.match(/^([WXYZ])\)\s*(\S.*)$/) || noNum.match(/^([WXYZ])\s+\((.+)\)\s*$/);
    if (choice) out.push(choice[1], choice[2]);
    // a named law, effect, ... by its name alone ("DOPPLER EFFECT" -> "DOPPLER")
    const name = withoutKindWord(noNum);
    if (name) out.push(name);
    for (const v of out.slice()) {
      if (/\(/.test(v)) {
        // (not a bracket holding the value: "CENTER: (2, -3/2)" is not "CENTER:")
        if (!/\([^)]*\d[^)]*\)/.test(v)) out.push(v.replace(/\([^)]*\)/g, ' '));
        out.push(v.replace(/[()]/g, ' '));
      }
      const br = v.trim().match(/^\[(.*)\]$/);
      if (br) out.push(...br[1].split(','));
    }
    return [...new Set(out.map((v) => v.trim()).filter((v) => normalize(v)))];
  }

  // An accept entry that's a lone alternate for one part rather than a whole
  // answer: no separators of its own, and not a whole-answer shorthand like
  // "ALL BUT FROG" or "BOTH 10.5".
  function isPartFragment(acc) {
    return !/[;|,]/.test(acc)
      && !/\bAND\b/i.test(acc)
      && !/^\s*(ALL|BOTH|NONE|ANY|IN)\b/i.test(acc);
  }

  const NEGATORS = new Set(['NOT', 'NO', 'NON', 'NEVER', 'UN']);
  // 'exact' | 'fuzzy' | 'typo' | null. Fuzzy only lets the student say
  // slightly MORE than the part ("full moon" for "FULL", one extra word, never
  // a negation) - saying less ("quarter" for "FIRST QUARTER") is an
  // incomplete part. 'typo' is a part that's only a misspelling away, which
  // checkAnswer reports as close rather than correct.
  const MATCH_RANK = { exact: 3, fuzzy: 2, typo: 1 };
  function betterMatch(a, b) {
    return (MATCH_RANK[a] || 0) >= (MATCH_RANK[b] || 0) ? a : b;
  }
  // The words of the question being graded (set by checkAnswer), for
  // segMatch's one extra word; null outside a check.
  let askedWords = null;
  function segMatch(seg, alts, wordCut) {
    let best = null;
    const ns = normalize(seg);
    if (!ns) return null;
    // not for a piece cut out of unseparated words: "4 meters 1/16" cut as
    // "4" + "meters 1/16" mustn't make "4" pass for "4 SECONDS"
    const segNums = wordCut ? null : extractPureNumbers(seg);
    for (const alt of alts) {
      if (normEqual(seg, alt) || compactEqual(seg, alt)) return 'exact';
      // a part that is math, written another way ("sqrt5" for "√5")
      if (!wordCut && /[\^√∛π*/()]|\b(?:pi|sqrt|cbrt)\b/i.test(seg + ' ' + alt) && mathEquivalent(seg, alt, '')) return 'exact';
      // a bare number for a part keyed as that number and a unit ("3.2 *
      // 10^23" for "3.2 × 10^23 J"), as for a single answer
      // (never against a part still carrying its label: "1" isn't "1) HALITE")
      if (segNums && !/^\s*\(?(?:[1-9]|IX|IV|V?I{1,3}|V)\s*[):]\s/.test(alt)) {
        const altNums = extractLeadingNumbers(alt);
        if (altNums.length && numsEqualAsSet(segNums, altNums) && !signConflict(seg, alt) && unitTail(alt)) return 'exact';
      }
      const lenient = lenientWordMatch(seg, alt);
      if (lenient === 'exact') return 'exact';
      if (lenient === 'typo') best = betterMatch(best, 'typo');
      const na = normalize(alt);
      if (na.length >= 3 && ns !== na && containsWholeRun(ns, na)) {
        const extra = ns.split(' ').length - na.split(' ').length;
        const extraWords = ns.replace(na, ' ').split(' ').filter(Boolean);
        // The extra word has to be one the question uses ("full moon" for
        // FULL on a question about the moon's phases); any other word is
        // more said than the key, which is Close, as for a whole answer
        // ("HELIUM zebra" isn't HELIUM).
        if (extra === 1 && !extraWords.some((w) => NEGATORS.has(w))) {
          best = betterMatch(best, !askedWords || extraWords.every((w) => askedWords.some((q) => sameWord(w, q))) ? 'fuzzy' : 'typo');
        }
      }
    }
    return best;
  }

  // Does this multi-part question want its parts in a set order? "Respectively",
  // ranking/sequence wording, or labelled/numbered parts ("MEDIAN = 25") mean
  // yes; a packet note of "in either/any order" (stored as an accept) means no.
  function partsAreOrdered(question, parts, notes) {
    if (notes.some((n) => /\b(EITHER|ANY)\s+ORDER/i.test(n))) return false;
    if (notes.some((n) => /\bTHAT ORDER\b/i.test(n))) return true;
    const q = question.question || '';
    if (isRankingQuestion(q)) return true;
    if (RESPECTIVE_RE.test(q) || /\b(respectively|order|rank|arrange|sequence|before and after|first|then|followed)\b/i.test(q)) return true;
    return answersEach(question, parts) || parts.some((p) => PART_NUMBER_RE.test(p) || /^[A-Za-z][A-Za-z .'’-]{0,30}?\s*[=:]/.test(p));
  }

  // The items of a comma/"and" list key ("LEAD, ALUMINUM, WATER", "MAGNESIUM
  // AND IRON"), split outside brackets. Null when there aren't two.
  function listItems(key) {
    const items = [];
    let depth = 0, cur = '';
    const s = String(key);
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if ('([{'.includes(ch)) depth++;
      else if (')]}'.includes(ch)) depth = Math.max(0, depth - 1);
      if (depth === 0) {
        const sep = s.slice(i).match(/^(?:\s*,\s*(?:AND\s+)?|\s+AND\s+)/i);
        // "40,000" is one number, not two items
        const thousands = sep && sep[0] === ',' && /\d/.test(s[i - 1] || '') && /^\d{3}(?!\d)/.test(s.slice(i + 1));
        if (sep && !thousands) { items.push(cur); cur = ''; i += sep[0].length - 1; continue; }
      }
      cur += ch;
    }
    items.push(cur);
    const out = items.map((t) => t.trim()).filter((t) => normalize(t));
    return out.length >= 2 ? out : null;
  }

  // "Give the respective SI multipliers for …", not "when their respective
  // components are connected"
  const RESPECTIVE_RE = /\b(?:give|name|state|list|identify|what)\b(?:(?!\btheir\s+respective\b)[^.?!]){0,40}\brespective\b/i;
  // One answer for each of the question's numbered items ("Give the color of
  // the flame of each of the following: 1) Lithium 2) Potassium 3) Sodium" =
  // RED, VIOLET, YELLOW): in the items' order. Until December 23, 2026 any
  // order passed. Not "identify all of the following", whose answer is a
  // choice of the items themselves.
  function answersEach(question, parts) {
    const q = question.question || '';
    if (!parts) return false;
    // "Hormone is made in the ___ and stored in the ___"
    const blanks = (q.match(/_{2,}|\bblank\b/gi) || []).length;
    if (blanks >= 2 && blanks === parts.length && !/_\s*(?:,|and|or)\s*_/i.test(q) && !/\bfill in the blanks?\b/i.test(q.replace(/_{2,}/g, ''))) return true;
    // items numbered "1)" or "(1)", or listed after a colon ("Classify each
    // animal as a conformer or regulator: river otter, bass, rotifer")
    const bracketed = (q.match(/\(\d\)\s*\S/g) || []).length;
    const tail = (q.match(/[:;?]\s*([^:;?]*(?:[,;][^:?]*){2,})[.?]?\s*$/) || [])[1];
    const listedTail = tail && tail.split(/\s*[,;]\s*(?:and\s+|or\s+)?/).map((x) => normalize(x)).filter(Boolean);
    const numbered = detectItemCount(q) || (bracketed >= 2 ? bracketed : null);
    const n = numbered || (listedTail && listedTail.length >= 3 ? listedTail.length : null);
    if (!n || parts.length !== n) return false;
    // ("identify all of the following as kinetic or potential" sorts them all)
    if (/\b(?:identify|select|choose|name|list|give|state)\s+all\b|\bwhich\s+(?:\w+\s+){0,3}of\s+the\s+(?:following|\w+\s+following)\b|\bwhich\s+of\s+(?:these|the)\b/i.test(q) && !/\bas\s+(?:either\b|(?:an?\s+)?\w+\s+or\b)|\bwhether\b/i.test(q)) return false;
    const bare = parts.map((x) => normalize(x));
    if (new Set(bare).size < 2) return false;
    // the item numbers themselves
    const nums = bare.map((x) => (/^(?:[1-9]|I{1,3}|IV|V)$/.test(x) ? (/\d/.test(x) ? +x : ['I', 'II', 'III', 'IV', 'V'].indexOf(x) + 1) : null));
    if (nums.every((x, i) => x != null && (!i || x > nums[i - 1]))) return false;
    const listed = (detectItemCount(q) ? extractItemTexts(q, n) || [] : numbered ? [q.slice(q.indexOf('(1)'))] : listedTail).map((x) => ` ${normalize(String(x || ''))} `);
    // ("Crow: omnivore, polar bear: carnivore" says which is which)
    if (parts.every((x) => { const l = String(x).match(/^\s*([A-Za-z][\w ]*?)\s*:/); return l && l[1].length > 2 && normalize(q).includes(normalize(l[1])); })) return false;
    if (listed.length && bare.every((x, i) => listed.some((t) => t.trim().length > 2 && ` ${x} `.includes(t) && !bare.some((y, j) => j !== i && ` ${y} `.includes(t))))) return false;
    // (an unnumbered list is only held to its order when it asks something of
    // each of its items, none of which is itself in the answer)
    if (!numbered) return !bare.some((x) => listed.some((t) => t.includes(` ${x} `)));
    return !bare.every((x) => listed.some((t) => t.includes(` ${x} `)));
  }

  // Does a list key's question want its items in order: ranking wording,
  // "respectively", a matrix written in rows, an ordered pair or a point's
  // coordinates? Stricter than partsAreOrdered: "the first battery" or "first
  // generation fuel cells" in a stem doesn't make a list ordered.
  function listIsOrdered(question) {
    const q = question.question || '';
    // the packet's own order note, kept in the accept list, settles it
    const notes = (question.answer && question.answer.notes) || [];
    if (notes.some((n) => /\b(EITHER|ANY)\s+ORDER/i.test(n))) return false;
    if (notes.some((n) => /\b(?:THAT|THIS)\s+ORDER\b/i.test(n))) return true;
    return isRankingQuestion(q) || /\brespectively\b/i.test(q) || RESPECTIVE_RE.test(q) || answersEach(question, listItems(question.answer.text))
      || /\b(?:next|first)\s+(?:\d|two|three|four|five)\s+(?:terms|iterates)\b|\bnext\s+(?:\d|two|three|four|five)\s+(?:numbers|integers|harmonics)\b/i.test(q)
      || (/\bin (?:that|this) order\b/i.test(q) && !/\bnot necessarily in (?:that|this) order\b/i.test(q))
      // "Name, in order, the two kinds of glass", "In order, name the four
      // stages", "when combined in order?" (since December 23, 2026)
      || (/(?:^|[.?!,;]\s*|\b(?:name|give|list|state|steps|stages|combined|colors|layers|horizons|\w+s)\s+)in order\b(?!\s+(?:to|for|that|of)\b)/i.test(q) && !/\b(?:not|any|either|no)\b[^.?!]{0,20}\border\b/i.test(q))
      || /\bin rows\b|\bwhat matrix\b|\bordered (?:pair|triple)\b|\b(?:cartesian|polar|rectangular) coordinates\b/i.test(q)
      || /\bcoordinates (?:of|for) (?:this|that|the) point\b/i.test(q);
  }

  // Chemical formulas or element symbols as the bank writes them: real
  // symbols, case-sensitive ("Fe", "CO2", "Na^+", "SO4^(2-)"). At least one
  // item needs a lowercase letter, a count or a charge unless all are one or
  // two letters ("C, N, O", "CO AND H"), so "NO AND ION" never passes for them.
  const ELEMENT_SYMBOL = '(?:He|Li|Be|Ne|Na|Mg|Al|Si|Cl|Ar|Ca|Sc|Ti|Cr|Mn|Fe|Co|Ni|Cu|Zn|Ga|Ge|As|Se|Br|Kr|Rb|Sr|Zr|Nb|Mo|Tc|Ru|Rh|Pd|Ag|Cd|In|Sn|Sb|Te|Xe|Cs|Ba|La|Ce|Pr|Nd|Pm|Sm|Eu|Gd|Tb|Dy|Ho|Er|Tm|Yb|Lu|Hf|Ta|Re|Os|Ir|Pt|Au|Hg|Tl|Pb|Bi|Po|At|Rn|Fr|Ra|Ac|Th|Pa|Np|Pu|Am|Cm|Bk|Cf|Es|Fm|Md|No|Lr|H|B|C|N|O|F|P|S|K|V|Y|I|W|U)';
  const FORMULA_ITEM_RE = new RegExp('^(?:' + ELEMENT_SYMBOL + '\\d*|\\(|\\)\\d*)+(?:\\^(?:\\(\\d*[+-]\\)|\\d*[+-]))?$');
  function areFormulas(items) {
    const ts = items.map((x) => x.replace(/\s+/g, ''));
    return ts.every((t) => FORMULA_ITEM_RE.test(t))
      && (ts.every((t) => t.length <= 2) || ts.some((t) => /[a-z\d^]/.test(t)));
  }

  // A list key matched item by item: "CO2 and nitrogen" or "co2 n" for
  // "CARBON DIOXIDE AND MOLECULAR NITROGEN". An accept with the key's item
  // count lends its items to the key items in their places when it's written
  // all in formulas ("CO2 AND N2") or renames just one item ("CARBON DIOXIDE
  // AND NITROGEN"), so names, formulas and alternates mix in any answer. A
  // second answer in words ("ALUMINUM AND SILICON") never mixes with the key.
  function listSpec(question) {
    const ans = question.answer;
    const items = listItems(ans.text);
    if (!items) return null;
    const alts = items.map(partVariants);
    for (const acc of ans.accept || []) {
      const ai = listItems(acc);
      if (!ai || ai.length !== items.length) continue;
      const differs = ai.map((x, i) => !normEqual(x, items[i]));
      if (areFormulas(ai) || differs.filter(Boolean).length === 1) {
        ai.forEach((x, i) => { if (differs[i]) alts[i].push(x); });
      }
    }
    // (a key that numbers its items answers them in turn: "1) Semidiurnal, 2) Diurnal, 3) Mixed")
    const numbered = items.every((x, i) => new RegExp('^\\s*\\(?' + (i + 1) + '\\s*[).:]').test(x));
    return { n: items.length, alts, floating: [], ordered: numbered || listIsOrdered(question), noSlash: true };
  }

  // Cutting a typed answer into pieces, one per part. First by the
  // separators a student would use (";", ",", "and", "then", ...):
  // separatorCuts. Then, for "first quarter full moon" with no separator at
  // all, any cut of the words into consecutive runs (a connecting
  // "and"/"then"/"or" at a cut is dropped): bestWordCut. Those cuts are
  // searched, not listed one by one: 24 words make hundreds of thousands of
  // cuts, and listing them froze the page for seconds to minutes on a long
  // answer to a five- or six-part key (and, in Multiplayer, froze the whole
  // room, since whoever runs the game grades everyone's answers).
  function separatorCuts(raw, n, noSlash) {
    const seps = [/\s*(?:;|\s\|\s)\s*/, /\s*(?:[;,]|\s\|\s)\s*/,
      noSlash ? /\s*(?:[;,&]|\s\|\s|\band\b|\bthen\b)\s*/i : /\s*(?:[;,&/]|\s\|\s|\band\b|\bthen\b)\s*/i];
    const seen = new Set();
    const out = [];
    for (const re of seps) {
      const segs = raw.split(re).map((s) => s.trim().replace(/^(?:and|then)\s+/i, '')).filter(Boolean);
      const key = segs.join('\u0000');
      if (segs.length === n && !seen.has(key)) { seen.add(key); out.push(segs); }
    }
    return out;
  }
  // The typed words, not normalize()d ones, so a sign or decimal point
  // survives (a lone "−" before a number is kept as part of the next word).
  function typedWords(raw) {
    return raw.replace(/(^|[\s,;([])([-\u2212\u2013\u2010])\s+(?=\d)/g, '$1$2')
      .split(/[\s;,|]+/).filter((w) => normalize(w));
  }
  const MAX_CUT_WORDS = 24;
  // A ceiling on the search's steps, so no answer can take long to grade.
  // Real answers use a few thousand at most.
  const WORD_CUT_STEPS = 200000;
  const JOIN_WORDS = new Set(['AND', 'THEN', 'OR']);
  function bitCount(x) { let n = 0; for (; x; x &= x - 1) n++; return n; }
  // The best way to cut `words` into `pieces` consecutive runs, each matched
  // to a different one of `parts` parts: rankOf(runText, part) is 0 (no
  // match) to 3 (exact). In order, run i goes to part i; otherwise any part
  // may take any run. Returns the best cut's weakest rank, 0 when none works.
  // It's a dynamic program over (words used, parts used) that only visits
  // states some cut can reach, and each run's match is worked out once.
  function bestWordCut(words, pieces, parts, ordered, rankOf) {
    const W = words.length;
    if (W < pieces || W > MAX_CUT_WORDS || (!ordered && parts > 30)) return 0;
    const join = words.map((w) => JOIN_WORDS.has(normalize(w)));
    const runText = (i, j) => {
      while (i < j && join[i]) i++;
      while (j > i && join[j - 1]) j--;
      return i < j ? words.slice(i, j).join(' ') : null;
    };
    // at[i]: parts used (a count in order, else a bit set) -> best weakest rank
    const at = Array.from({ length: W + 1 }, () => new Map());
    at[0].set(0, 3);
    let steps = WORD_CUT_STEPS;
    for (let i = 0; i < W; i++) {
      for (const [used, v] of at[i]) {
        const n = ordered ? used : bitCount(used);
        if (n === pieces) continue;
        const last = W - (pieces - n - 1);
        for (let j = i + 1; j <= last; j++) {
          const text = runText(i, j);
          if (text === null) continue;
          for (let k = ordered ? n : 0; k < (ordered ? Math.min(n + 1, parts) : parts); k++) {
            if (!ordered && (used & (1 << k))) continue;
            if (--steps < 0) return 0;
            const r = rankOf(text, k);
            if (!r) continue;
            const next = ordered ? n + 1 : used | (1 << k);
            const nv = Math.min(v, r);
            if ((at[j].get(next) || 0) < nv) at[j].set(next, nv);
          }
        }
      }
    }
    let best = 0;
    for (const [used, v] of at[W]) if ((ordered ? used : bitCount(used)) === pieces) best = Math.max(best, v);
    return best;
  }
  // Gives each of `count` pieces a different one of `parts` parts (piece i
  // to part i, in order): the best assignment's weakest rank, 0 if none.
  // rankAt(piece, part) is 0 to 3.
  function assignPieces(count, parts, ordered, rankAt) {
    if (ordered) {
      if (count !== parts) return 0;
      let weakest = 3;
      for (let i = 0; i < count && weakest; i++) weakest = Math.min(weakest, rankAt(i, i));
      return weakest;
    }
    if (count > parts || parts > 30) return 0;
    let states = new Map([[0, 3]]);
    for (let i = 0; i < count && states.size; i++) {
      const next = new Map();
      for (const [used, v] of states) {
        for (let k = 0; k < parts; k++) {
          if (used & (1 << k)) continue;
          const r = rankAt(i, k);
          if (!r) continue;
          const key = used | (1 << k);
          const nv = Math.min(v, r);
          if ((next.get(key) || 0) < nv) next.set(key, nv);
        }
      }
      states = next;
    }
    let best = 0;
    for (const v of states.values()) best = Math.max(best, v);
    return best;
  }

  // Builds the per-part alternate lists for a multi-part question, and splits
  // the accept list into whole answers vs lone per-part fragments.
  function multiPartSpec(question) {
    const ans = question.answer;
    const parts = answerParts(ans.text);
    if (!parts) return null;
    const n = parts.length;
    const alts = parts.map(partVariants);
    const wholeAccepts = [];
    const fragments = [];
    const notes = [...(ans.notes || [])];
    for (const acc of ans.accept || []) {
      if (/\bORDER\b/i.test(acc) && !answerParts(acc)) { notes.push(acc); continue; }
      const accParts = answerParts(acc);
      if (accParts && accParts.length === n) {
        accParts.forEach((p, i) => alts[i].push(...partVariants(p)));
        wholeAccepts.push(acc);
      } else if (isPartFragment(acc)) {
        fragments.push(acc);
      } else {
        wholeAccepts.push(acc);
      }
    }
    let ordered = partsAreOrdered(question, parts, notes);
    // Fragments that are just the main parts again ("OXYGEN", "COPPER" for
    // "COPPER; OXYGEN") are the packet's way of saying "either order".
    const isPermutation = fragments.length === n
      && fragments.every((f) => alts.some((a) => segMatch(f, a) === 'exact'));
    let floating = [];
    if (isPermutation) {
      ordered = false;
    } else if (fragments.length === n) {
      // one alternate per part, in part order ("CO2", "H2O")
      fragments.forEach((f, i) => alts[i].push(...partVariants(f)));
    } else {
      floating = fragments;
    }
    return { n, alts, floating, ordered, wholeAccepts, notes };
  }

  // How well a typed piece matches part k of a multi-part spec, 0 to 3
  // (see MATCH_RANK), worked out once per piece. A floating fragment can
  // fill in for any one part, but never for a part whose own text it doesn't
  // match when it IS another part's answer - so "copper; copper" can't pass
  // "ZINC; COPPER" through an ACCEPT of "COPPER".
  const RANK_NAME = [null, 'typo', 'fuzzy', 'exact'];
  function partRanker(spec) {
    const { alts, floating } = spec;
    const usable = new Map();
    const usableFor = (k) => {
      if (!usable.has(k)) usable.set(k, floating.filter((f) => !alts.some((b, j) => j !== k && segMatch(f, b) === 'exact')));
      return usable.get(k);
    };
    const memo = new Map();
    return (seg, k, wordCut) => {
      const key = (wordCut ? 'w' : 's') + k + '\u0000' + seg;
      let r = memo.get(key);
      if (r === undefined) {
        let m = segMatch(seg, alts[k], wordCut);
        if (m !== 'exact' && floating.length) m = betterMatch(segMatch(seg, usableFor(k)), m);
        r = MATCH_RANK[m] || 0;
        memo.set(key, r);
      }
      return r;
    };
  }

  // "Name any N of these" keys: "ANY TWO OF: EARTH, TITAN, PLUTO",
  // "(ACCEPT 3) DRY, STATIC, ...", "{ANY 2} A; B; C", "Accept any four of the
  // following five: ...", "Pluto, Ceres, Eris (any 3)". Returns { n, alts }
  // when the key lists more items than it asks for, else null.
  const NUMBER_WORDS = { ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5, SIX: 6 };
  function anyOfSpec(key) {
    if (!key) return null;
    const N = '(\\d|ONE|TWO|THREE|FOUR|FIVE|SIX)';
    const forms = [
      new RegExp('^\\s*(?:ACCEPT\\s+)?ANY\\s+' + N + '(?:\\s+OF)?(?:\\s+THE\\s+FOLLOWING(?:\\s+\\w+)?)?\\s*:?\\s*(.+)$', 'i'),
      new RegExp('^\\s*[({]\\s*(?:ACCEPT|ANY)\\s+' + N + '\\s*[)}]\\s*(.+)$', 'i'),
      new RegExp('^\\s*ACCEPT\\s+' + N + '\\s+OF\\s+THE\\s+FOLLOWING(?:\\s+\\w+)?\\s*:?\\s*(.+)$', 'i'),
    ];
    let n = null, list = null;
    for (const re of forms) {
      const m = key.match(re);
      if (m) { n = m[1]; list = m[2]; break; }
    }
    if (!list) {
      const m = key.match(new RegExp('^(.+?)\\s*\\(\\s*ANY\\s+' + N + '\\s*\\)\\s*$', 'i'));
      if (m) { list = m[1]; n = m[2]; }
    }
    if (!list) return null;
    n = /\d/.test(n) ? parseInt(n, 10) : NUMBER_WORDS[n.toUpperCase()];
    const items = list.split(/\s*(?:[;,]|\bAND\b|\bOR\b)\s*(?![^()]*\))/i)
      .map((s) => s.trim().replace(/\.$/, '')).filter((s) => normalize(s));
    if (!n || items.length <= n) return null;
    // a parenthetical in a listed item is another name for it ("HEXAHEDRON (CUBE)")
    return { n, alts: items.map((it) => [...partVariants(it), ...[...it.matchAll(/\(([^()]+)\)/g)].map((m) => m[1].trim())]) };
  }
  // The same where only the question says so: "Name any four of the six
  // quarks", keyed with all six as the packet prints them (since December 23,
  // 2026; four of the six used to be wrong). Never "name the four ...".
  function anyOfAsked(questionText, key) {
    if (!questionText || !key || anyOfSpec(key)) return null;
    const N = '(two|three|four|five|six|[2-6])\\b(?![.,/^]?\\d)';
    const asked = String(questionText).match(new RegExp('\\b(?:name|list|give)\\b[^.?!:]{0,40}?\\bany\\s+' + N, 'i'))
      || String(questionText).match(new RegExp('\\b(?:name|list|give)\\s+(?:the\\s+(?:full\\s+)?names\\s+of\\s+)?' + N + '(?!\\s+(?:of\\s+)?(?:the\\s+)?following\\b)', 'i'));
    if (!asked) return null;
    const n = NUMBER_WORDS[asked[1].toUpperCase()] || +asked[1];
    const list = key.replace(/^[^,;:]*\bof\b[^,;:]*:\s*/i, '').replace(/^\(\s*\w+ of\s*\)\s*/i, '');
    const sep = /;/.test(list) ? /\s*;\s*(?:and\/or\s+|and\s+|or\s+)?/i : /\s*,\s*(?:and\/or\s+|and\s+|or\s+)?(?![^()]*\))/i;
    const items = list.split(sep).map((x) => x.trim().replace(/\.$/, '')).filter((x) => normalize(x) && !/^etc\b/i.test(x));
    if (items.length <= n || items.some((x) => /^\W*\d+\W*$/.test(x))) return null;
    return { n, ordered: isRankingQuestion(questionText), alts: items.map((it) => [...partVariants(it), ...[...it.matchAll(/\(([^()]+)\)/g)].map((m) => m[1].trim())]) };
  }
  // Every typed item names a different listed one, and there are at least n.
  function checkAnyOf(raw, spec) {
    const parts = spec.alts.length;
    const memo = new Map();
    const ok = (seg, k, wordCut) => {
      const key = (wordCut ? 'w' : 's') + k + '\u0000' + seg;
      if (!memo.has(key)) {
        const m = segMatch(seg, spec.alts[k], wordCut);
        memo.set(key, m === 'exact' || m === 'fuzzy' ? 1 : 0);
      }
      return memo.get(key);
    };
    const tries = [raw.split(/\s*(?:[;,]|\band\b|\bor\b|&)\s*/i).map((s) => s.trim()).filter(Boolean)]
      .concat(separatorCuts(raw, spec.n, true));
    for (const segs of tries) {
      if (segs.length < spec.n || segs.length > parts) continue;
      if (spec.ordered) {
        let k = 0;
        if (segs.every((seg) => { while (k < parts && !ok(seg, k, false)) k++; return k++ < parts; })) return true;
        continue;
      }
      if (assignPieces(segs.length, parts, false, (i, k) => ok(segs[i], k, false))) return true;
    }
    if (spec.ordered || moreItems(raw, spec.n)) return false;
    return bestWordCut(typedWords(raw), spec.n, parts, false, (text, k) => ok(text, k, true)) > 0;
  }

  const moreItems = (raw, n) => String(raw).split(/\s*(?:[,;]\s*(?:and\b)?|\band\b)\s*/i).filter((x) => normalize(x)).length > n;

  // A multi-part (or list) key, part by part: the best cut's weakest part
  // match ('exact' | 'fuzzy' | 'typo') or null.
  function checkMultiPart(raw, spec) {
    const rank = partRanker(spec);
    let best = 0;
    for (const segs of separatorCuts(raw, spec.n, spec.noSlash)) {
      best = Math.max(best, assignPieces(segs.length, spec.n, spec.ordered, (i, k) => rank(segs[i], k, false)));
      if (best === 3) return 'exact';
    }
    let words = bestWordCut(typedWords(raw), spec.n, spec.n, spec.ordered, (text, k) => rank(text, k, true));
    // one item more than the key has isn't an extra word: "Altair, Deneb,
    // Vega" for the two stars besides Vega is Close
    if (words === MATCH_RANK.fuzzy && moreItems(raw, spec.n)) words = MATCH_RANK.typo;
    best = Math.max(best, words);
    return RANK_NAME[best];
  }

  // A key and the alternates written inside it. Splits on ACCEPT and on a
  // top-level " OR " (not one inside parentheses), and drops a trailing
  // parenthetical note that starts after a space and holds a word - never
  // math like "2x*e^(x^2)" or "(0, 3, 0)".
  function keyVariants(text) {
    const out = [text];
    // "X, DO NOT ACCEPT: Y" names a wrong answer, not an alternate
    if (/\bNOT\s+ACCEPT/i.test(text)) return out;
    const pieces = [];
    let depth = 0;
    let start = 0;
    const re = /\s*,?\s*\bACCEPT\b:?\s*|\s+OR\s+|[()[\]]/gi;
    let m;
    while ((m = re.exec(text))) {
      const tok = m[0];
      if (tok === '(' || tok === '[') { depth++; continue; }
      if (tok === ')' || tok === ']') { depth = Math.max(0, depth - 1); continue; }
      if (depth) continue;
      pieces.push(text.slice(start, m.index));
      start = m.index + tok.length;
    }
    if (pieces.length) {
      pieces.push(text.slice(start));
      // An "OR" between two equations, inequalities or roots ("x = 0 or
      // x = 9", "MUST GIVE BOTH ANSWERS") joins halves of one answer, not
      // alternates. Only split when a piece is words.
      const splitsOk = !/\bBOTH\b|[=<>≤≥]/i.test(text) && pieces.some((p) => /[A-Za-z]{2,}/.test(p));
      if (splitsOk) out.push(...pieces);
    }
    // "(RICHARD) FEYNMAN", "(NUCLEAR) FUSION": a word in brackets at the
    // start is one the answer can do without (never in math: "(pi)r^2")
    for (const v of out.slice()) {
      const lead = v.match(/^\(\s*([A-Za-z][A-Za-z '’.\-]*?)\s*\)\s*([A-Za-z].*)$/);
      if (lead && !/[\d^=*+/<>]/.test(lead[2])) out.push(lead[2], lead[1] + ' ' + lead[2]);
    }
    for (const v of out.slice()) {
      const stripped = v.replace(/\s+\([^()]*[A-Za-z]{2,}[^()]*\)\s*$/, '');
      if (stripped !== v) out.push(stripped);
    }
    // "SN2 ONLY", "TYPE VI ONLY": the answer with or without the "only"
    for (const v of out.slice()) {
      const bare = v.replace(/(\S)\s+ONLY\s*$/i, '$1');
      if (bare !== v) out.push(bare);
    }
    return [...new Set(out.map((v) => v.trim()).filter((v) => normalize(v)))];
  }

  // A law, effect, experiment, relation, ... is answered without that last
  // word when the words before it already say which one is meant:
  // "Michelson-Morley" for "MICHELSON-MORLEY EXPERIMENT", "Doppler" for
  // "DOPPLER EFFECT", "Hooke's" for "HOOKE'S LAW", "de Broglie" for "DE
  // BROGLIE RELATION", "photoelectric" for "PHOTOELECTRIC EFFECT", "ideal
  // gas" for "IDEAL GAS LAW". They do when they hold a name (a word in
  // KIND_NAMES, or any possessive), are two words or more, or are one word
  // that is a describing word or a long one ("PHOTOELECTRIC", "GREENHOUSE",
  // "PYTHAGOREAN"). They don't when what's left is a short everyday noun or a
  // substance, which would be a different answer by itself: "rock" isn't
  // "ROCK CYCLE", nor "skin" "SKIN EFFECT", "carbon" "CARBON CYCLE" or
  // "first" "FIRST LAW". Returns the key without its last word, or null.
  // What's left must be given in full ("PAULI EXCLUSION", "QUANTUM HALL").
  // KIND_NAMES is every name before one of these words in the bank's keys;
  // a new set's names go here (a possessive needs no entry).
  const KIND_WORD_RE = /^(.*\S)[\s-]+(?:EXPERIMENT|EFFECT|LAW|PRINCIPLE|THEOREM|EQUATION|RULE|PROCESS|CYCLE|RELATION|RELATIONSHIP|HYPOTHESIS|PARADOX|CONJECTURE|POSTULATE|INEQUALITY|APPROXIMATION|PHENOMENON|LIMIT)S?\s*$/i;
  // One word left that names a thing of its own, however long.
  const KIND_NOT_ALONE = new Set(['CARBON', 'NITROGEN', 'PHOSPHORUS', 'SULFUR', 'OXYGEN', 'HYDROGEN', 'WATER', 'FIRST', 'SECOND', 'THIRD', 'ZEROTH',
    'CHEMICAL', 'NUCLEAR', 'PHYSICAL', 'NATURAL', 'GENERAL', 'SPECIAL', 'NORMAL', 'CENTRAL', 'INTERNAL', 'EXTERNAL', 'ORIGINAL', 'CRITICAL', 'ELECTRIC', 'MAGNETIC']);
  const KIND_NAMES = new Set(`
    ABEL ABNEY AHARONOV ALBRECHT ALFVEN ALLEE AMAGAT AMONTON AMPERE ANDERSON APOLLONIUS ARCHIMEDES ARHENNIUS
    ARNOLD ARRHENIUS AUFBAU AUGER AVERY AVOGADRO BABINET BACHARACH BAHCALL BALDWIN BALLOT BALMER BANACH BAPPU
    BARKHAUSEN BASSHAM BAYER BAYES BENSON BERGERON BERGIUS BERNOUILLI BERNOULLI BESSEMER BETHE BETZ BIEFELD BIOT
    BLANDFORD BLAZHKO BLOCH BODE BOHM BOHR BOLTZMAN BOLTZMANN BOREL BORN BORSUK BOSCH BOSCHE BOSE BOSH BOYLE
    BOYLES BRAGG BRAYTON BREDT BREWSTER BRIGGS BRILLOUIN BROGLIE BUCKINGHAM BUTLER BUYS CAHN CALVIN CANTOR
    CARNOT CAROTHERS CARTY CASIMIR CASTNER CAUCHY CAYLEY CEVA CHAIKOFF CHARGAFF CHARLES CHASE CHASLES CHATELIER
    CHERENKOV CHINESE CLAPEYRON CLASIUS CLAUS CLAUSIUS CLAYPERON COLEMAN COMPTON CONDON COOLEO CORI CORIOLIS
    COULOMB COWAN CRAM CRAMER CURIE CURTIN CUSHING DALEMBERT DALTON DARBOUX DARCY DAVIES DAVIS DAVISSON DEBYE
    DEEMTER DEMORGAN DENNARD DESCARTES DEWAR DIELS DIETERICI DILWORTH DIRAC DOLAN DOLE DOOB DOPPLER DOW DRAGO
    DRAKE DUHEM DUHRING DULONG DZHANIBEKOV EARNSHAW ECKART ECKMAN EDISON EINSTEIN EKMAN ELITZUR EMDEN ENGELMANN
    ERDOS EULER EVANS EXNER EYRING FAJANS FARADAY FERMAT FERMI FICK FIESER FINDEISEN FISCHER FISHER FLORY
    FORCHHAMMER FOURIER FRANCIS FRANCK FRANK FRASCH FRESNEL FRIEDMANN FUBINI FUJISHIMA FUJITA FUJIWHARA GAUSE
    GAUSS GAY GEIGER GERLACH GERMER GIBBS GLASSER GLEN GLOGER GOLDMAN GOOS GOUY GRAHAM GRIFFITH GRUNDY
    GULLSTRAND GUTENBERG HAASE HABER HAFELE HAGEN HALDANE HALL HAMILTON HAMILTONIAN HAMMETT HANER HARDY HARKINS
    HASSE HASSELBACH HASSELBALCH HAWKING HEBB HEEZEN HEINE HEISENBERG HELMHOLTZ HENDERSON HENRY HERAULT HEROULT
    HERSHEY HERTZ HESS HESSE HIGGS HILL HIRE HODGKIN HOFF HOFFMAN HOFFMANN HOMESTAKE HONDA HOOKE HOPKINSON
    HOUWINK HUBBLE HUCKEL HUCKLE HUGGINS HUND HUYGENS INGOLD IVES JAHN JEANS JEFIMENKO JORDAN JOSEPHSON JOULE
    JURIN KARAMAN KARRICK KASHA KATZ KEATING KELLNER KELVIN KEPLER KERR KIRCHHOFF KIRCHOFF KLEIN KLINKENBERG
    KOBAYASHI KOHLRAUSCH KONDO KOPP KOPPEN KREBS KROLL KURATOWSKI LAGRANGE LAMBERT LAMPA LANDAUER LANDOW
    LANGMUIR LAPLACE LAPORTE LECHATELIER LEIBNIZ LEIDENFROST LENZ LEWIS LHOPITAL LIOUVILLE LORENTZ LORENZ LOTKA
    LUSSAC LYDERSON LYELL MACLEOD MADDEN MADELUNG MAGNUS MALUS MANDULA MARANGONI MARCET MARKONIKOV MARKOV
    MARKOVNIKOV MARSDEN MAXWELL MAYER MCLAUGHLIN MECKEL MEISSNER MEITNER MENELAUS MENTEN MERMIN MESELSON METONIC
    MICHAELIS MICHELSON MIHAILESCU MILANKOVITCH MILLER MILLIKAN MINGOS MINKOWSKI MOIVRE MOND MONGE MOORE MORGAN
    MORLEY MOSELEY MOSER MOSLEY MOSSBAUER MPEMBA NAPOLEON NASH NAVIER NEEL NERNST NEWTON NICOMACHU NISHINA
    NOETHER NORTON NOVIKOV NYE NYQUIST OBERTH OCHSENFELD OCHSENFIELD ODDO OERSTED OHM OKEEFE ONNES OSTWALD OTTO
    OVERHAUSER PADDACK PAPPUS PARETO PASCAL PASCHEN PAULI PELL PELTIER PENROSE PETCH PETIT PLANCHEREL PLANCK
    POCKELS POISEUILLE POISSON POLANYI POLYA POMERANCHUK POYNTING PRELOG PRIMAKOFF PROUST PTOLEMY PYTHAGOREAN
    RADZIEVSKII RALL RANKINE RAOULT RASHBA RAYLEIGH REBKA REINES RENNER RICHTER RIEMANN RIESZ ROBERTSON ROLLE
    ROSSI ROSSITER ROULT ROWLAND RUCHARDT RUFFINI RUTHERFORD RYDBERG SABATIER SACHS SAGNAC SAHA SAROS SAVART
    SAYTZEFF SCHMIDT SCHRODINGER SCHUR SCHWARTZCHILD SCHWINGER SEABORG SEEBECK SELLMEIER SERRES SEWALL SHANNON
    SIMPSON SITTER SLATER SNELL SOKOLOV SOTHIC SPRAGUE STAHL STARK STARLING STEFAN STEWART STILWELL STIRLING
    STODOLA STOKES STURM SUNYAEV SYLOW SZEKERES TAFEL TAYLOR TELLER TERNOV TERRELL THEVENIN THIRRING THOMPSON
    THOMSON THORPE TITIUS TOLMAN TORICELLI TORRICELLI TROPSCH TROUTON TSIOLKOVSKY TULLEY TWOMEY TYCHONOFF TYNDAL
    TYNDALL ULAM UNRUH URCA UREY VAIDMAN VAUCOULEUR VOLMER VOLTA VOLTERRA WAALS WADE WAGNER WAHLUND WALTHER
    WARBURG WEGENER WEINBERG WEIZSACKER WERKMAN WIEN WIGNER WILSON WOLFE WOLFF WOODWARD WRIGHT YANG YARKOVSKY
    YORP ZAITSEV ZANSTRA ZAREMBAS ZECKENDORF ZEEMAN ZELDOVICH ZENO ZNAJEK ZSIGMONDY ZWALLY
  `.split(/\s+/).filter(Boolean));
  // Possessives that aren't a person's ("THE OBSERVER'S EFFECT").
  const NOT_NAMES = new Set(['OBSERVER', 'LENSMAKER', 'EARTH', 'MOON', 'SUN']);
  function withoutKindWord(key) {
    const m = String(key).match(KIND_WORD_RE);
    if (!m || /\d/.test(m[1])) return null;
    const name = m[1].replace(/^\s*THE\s+/i, '');
    const words = tokenize(name);
    // ("citric acid" isn't the CITRIC ACID CYCLE, nor "no" NO EFFECT)
    if (/^(?:ACID|NO|NOT)$/.test(words[words.length - 1] || '')) return null;
    const named = words.some((w) => {
      const bare = w.replace(/'S?$/, '').replace(/'/g, '');
      if (KIND_NAMES.has(bare) || KIND_NAMES.has(bare.replace(/S$/, ''))) return true;
      return /'S?$/.test(w) && bare.length >= 2 && !NOT_NAMES.has(bare);
    });
    if (named) return name;
    if (words.some((w) => NOT_NAMES.has(w.replace(/'S?$/, '')))) return null;
    if (words.length >= 2) return words.every((w) => KIND_NOT_ALONE.has(w)) ? null : name;
    const w = words[0] || '';
    if (KIND_NOT_ALONE.has(w)) return null;
    // a describing word ("PHOTOELECTRIC", "INDUCTIVE", "VIRIAL"), or a long one
    return w.length >= 9 || (w.length >= 6 && /(?:IC|AL|AN|AR|ARY|IVE|OUS|OID)$/.test(w)) ? name : null;
  }

  // "The other one", "the last one", "the remaining one": what a player says
  // for the one thing left when every other one has been named. Returns the
  // answer around the phrase when it's there exactly once.
  const OTHER_ONE_RE = /\b(?:the\s+)?(?:(?:other|last|remaining|final|left\s?over)\s+(?:one|1)|other|one\s+left)\b/gi;
  function otherOneSlot(raw) {
    const found = [...raw.matchAll(OTHER_ONE_RE)];
    if (found.length !== 1) return null;
    const m = found[0];
    const fill = (text) => `${raw.slice(0, m.index)} ${text} ${raw.slice(m.index + m[0].length)}`.trim();
    fill.before = raw.slice(0, m.index);
    fill.after = raw.slice(m.index + m[0].length);
    return fill;
  }
  // Only where it can't be a guess: the question is an ordering of things it
  // lists itself, so the key holds every one of them and "the other one" is
  // whichever the rest of the answer leaves. Each part of the key is tried
  // in the phrase's place, and the usual check decides (a part named twice,
  // or in the wrong place, still fails).
  function partsListedInQuestion(spec, questionText) {
    const nq = ` ${normalize(questionText)} `;
    return spec.alts.every((alts) => alts.some((a) => { const na = normalize(a); return na && nq.includes(` ${na} `); }));
  }
  function checkWithOtherOne(raw, spec, question) {
    const fill = otherOneSlot(raw);
    if (!fill || spec.n < 2 || !isRankingQuestion(question.question) || !partsListedInQuestion(spec, question.question)) return null;
    let best = null;
    for (let k = 0; k < spec.n && best !== 'exact'; k++) best = betterMatch(best, checkMultiPart(fill(spec.alts[k][0]), spec));
    return best;
  }
  // The same for a ranking of numbered items ("3, 1, the other one", or the
  // item names): the digits of the full ordering, or null.
  // What's said before and after the phrase is read by itself, as numbers
  // ("1 3", "13") or names with or without commas ("ceres pluto"), and the
  // phrase stands where it was said for the one item not named.
  function rankedWithOtherOne(raw, itemCount, itemTexts) {
    const slot = otherOneSlot(raw);
    if (!slot) return null;
    const side = (text) => {
      const t = text.replace(/\b(?:and\s+then|then|and)\b/gi, ',').replace(/^[\s,;]+|[\s,;]+$/g, '').replace(/\s*[,;][\s,;]*/g, ', ');
      if (!t) return [];
      const byNumber = canonicalizeRanked(t, itemCount, true);
      if (byNumber) return byNumber.split('').map(Number);
      return itemTexts ? resolveTermsToNumbers(t, itemTexts) : null;
    };
    const before = side(slot.before);
    const after = side(slot.after);
    if (!before || !after) return null;
    const named = [...before, ...after];
    if (named.length !== itemCount - 1 || new Set(named).size !== named.length) return null;
    const left = range(1, itemCount).find((d) => !named.includes(d));
    return [...before, left, ...after].join('');
  }

  /**
   * Grade a free-typed answer against a question.
   * Returns { correct, matched: 'main'|'accept'|'lenient'|'fuzzy'|null, rejected, close? }
   * `close` marks a wrong answer that's a near miss (a typo, or the key plus
   * extra words); the pages ask the player to override it if they meant it.
   */
  // A choice with its bracketed reading guide removed: "[nice]", "[VAN der
  // VALLS]", "(“one hex-why-ne”)", "(read as …)", "(pronounced …)".
  function choiceWithoutGuide(text) {
    if (!text) return null;
    const out = String(text)
      // (a guide has words in it: "[NICE]", "[2 to the 2x]"; "[Ar]", "[HA]" and
      // "[cos(A)]" are part of the choice, and were left out until December 28, 2026)
      .replace(/\s*\[([^[\]]*)\]/g, (m, x) => (/^[^()^_]*$/.test(x) && (/(?:^|[\s"“'-])[a-z]{4,}(?=$|[\s"”',.-])/i.test(x) || /[a-z]{2,}\s+(?:\S+\s+)*[a-z]{2,}/i.test(x)) ? '' : m))
      .replace(/\s*\((?:[“"][^)]*|read[^)]*|pron[^)]*)\)/gi, '')
      .replace(/\s+/g, ' ').trim();
    return out || null;
  }

  // "Only" or "just" around an answer adds nothing to it: "1 only", "gap
  // junctions only", "just 2", "only the mantle".
  function withoutOnly(raw) {
    const out = String(raw).trim().replace(/^(?:only|just)\s+(?=\S)/i, '').replace(/(\S)[\s,]+(?:only|alone)$/i, '$1').trim();
    return out || String(raw).trim();
  }

  // The Mohorovičić discontinuity goes by "Moho" as often as by its name, so
  // a key that is any one of its forms takes them all.
  const MOHO_RE = /^(?:THE\s+)?MOHO(?:ROVI\S{3})?(?:\s+DISCONTINUITY)?$/i;
  const MOHO_FORMS = ['MOHO', 'MOHO DISCONTINUITY', 'MOHOROVICIC', 'MOHOROVICIC DISCONTINUITY'];

  const AVOGADRO_RE = /^(?:THE )?AVOGADRO(?:'?S)? (?:NUMBER|CONSTANT)$/;
  const AVOGADRO_FORMS = ["AVOGADRO'S NUMBER", "AVOGADRO'S CONSTANT"];

  // The kind of thing a question asks for, in its own words: "particle" in
  // "What type of nuclear particle …", "group" in "What functional group
  // …", "constant" in "… by what constant?". Saying that word or leaving it
  // out changes nothing: "alpha particle" for ALPHA, "phosphate" for
  // PHOSPHATE GROUP. Returns the words (with their plurals), from the few
  // words after each what / which / name the / identify the / give the.
  const ASK_SKIP = new Set(['IS', 'ARE', 'WAS', 'WERE', 'THE', 'A', 'AN', 'OF', 'NAME', 'TERM', 'TYPE', 'TYPES', 'KIND', 'KINDS', 'CLASS', 'SORT',
    'GENERAL', 'SPECIFIC', 'OTHER', 'SINGLE', 'COMMON', 'FOLLOWING', 'CORRECT', 'PROPER', 'SCIENTIFIC', 'EXACT']);
  const ASK_STOP = new Set(['IS', 'ARE', 'WAS', 'WERE', 'DOES', 'DO', 'DID', 'CAN', 'COULD', 'WILL', 'WOULD', 'SHOULD', 'MUST', 'HAS', 'HAVE', 'HAD', 'MAY',
    'MIGHT', 'THAT', 'WHICH', 'WHO', 'WHOSE', 'OF', 'IN', 'ON', 'FOR', 'TO', 'FROM', 'WITH', 'BY', 'AT', 'AS', 'AND', 'OR', 'IF', 'WHEN', 'THIS', 'THESE',
    'THE', 'A', 'AN', 'NOT', 'BEST', 'MOST', 'MORE', 'LESS', 'ALSO', 'BE', 'IT', 'ITS', 'THEIR', 'USED', 'CALLED', 'KNOWN', 'FOUND']);
  function askedKindWords(questionText) {
    const out = new Set();
    const re = /\b(?:what|which|name the|identify the|give the|state the)\b([^,.;:?!()]*)/gi;
    let m;
    while ((m = re.exec(questionText || ''))) {
      const words = normalize(m[1]).split(' ').filter(Boolean);
      let i = 0;
      while (i < words.length && ASK_SKIP.has(words[i])) i++;
      for (let n = 0; i < words.length && n < 3 && !ASK_STOP.has(words[i]); i++, n++) {
        const w = words[i];
        if (w.length < 3 || /\d/.test(w)) break;
        out.add(w); out.add(w + 'S'); if (w.endsWith('S')) out.add(w.slice(0, -1));
      }
    }
    return out;
  }
  // The typed answer and the key are the same once those words are left out
  // of both (and something is left of each).
  // A chemical class names what the compound is: "osmium" isn't "osmium
  // oxide", whatever the question asks by.
  const CHEMICAL_CLASS_RE = /^(?:(?:MON|DI|TRI|TETR|PENT|HEX|PER|SUPER)?OXIDES?|HYDROXIDES?|PEROXIDES?|(?:HYDRO)?(?:CHLOR|FLUOR|BROM|IOD|SULF|NITR|PHOSPH|CARB|HYDR|CYAN|AZ)IDES?|(?:SULF|NITR|CHLOR|PHOSPH|CARBON|CHROM|MANGAN|PERMANGAN|BICARBON|ACET|SILIC|BOR|OXAL|CYAN)(?:ATE|ITE)S?|ACIDS?|IONS?|SALTS?|ESTERS?|ALCOHOLS?|ALDEHYDES?|KETONES?|ALK[AEY]NES?|ETHERS?|AMINES?|AMIDES?|POLYMERS?|ISOTOPES?|ALLOYS?|ORES?|MINERALS?)$/;
  function sameWithoutKind(raw, key, kinds) {
    // (never for numbers or expressions, whose labels and signs matter)
    if (!kinds.size || /[\d=<>]/.test(String(raw) + key)) return false;
    if (tokenize(key).some((w) => kinds.has(w) && CHEMICAL_CLASS_RE.test(w))) return false;
    const all = (t) => tokenize(t);
    const rest = (t) => all(t).filter((w) => !kinds.has(w));
    const a = rest(raw), b = rest(key);
    if (!a.length || !b.length || (a.length === all(raw).length && b.length === all(key).length)) return false;
    if (!a.some((w) => /[A-Z]{3,}/.test(w)) || isMathAnswer(raw) || isMathAnswer(key)) return false;
    // (left off the key's end only: "cyclone" isn't TROPICAL CYCLONE on
    // "what tropical system", nor "hydration" WATER OF HYDRATION)
    const ka = all(key), left = ka.filter((w) => kinds.has(w) && !all(raw).some((x) => sameWord(x, w)));
    if (left.length && !left.every((w, i) => ka[ka.length - left.length + i] === w)) return false;
    // (nor one of them put in another's place: "critical mass" isn't CRITICAL
    // DENSITY on "the mass density of the universe")
    if (left.length && all(raw).some((w) => kinds.has(w) && !ka.some((x) => sameWord(x, w)))) return false;
    return a.join(' ') === b.join(' ') || lenientWordMatch(a.join(' '), b.join(' ')) === 'exact';
  }

  // A list key that labels its items with the question's own words, on a
  // question that asks for them in order: "Zinc anode, Manganese dioxide
  // cathode" for "What are the cathode and anode, respectively, …". The
  // order asked for is the question's, whatever order the key was written
  // in, and the labels needn't be typed: "manganese dioxide and zinc".
  // Typed with their labels, the items can come in any order. Returns the
  // two specs for checkMultiPart, or null.
  // Does every item hold a word of the question that no other item holds,
  // beside the rest of its answer?
  function selfLabelled(questionText, items) {
    const qWords = new Set(tokenize(questionText).flatMap((w) => [w, w.replace(/S$/, '')]));
    const toks = items.map((t) => tokenize(t));
    const abbr = (w) => /^[A-Z]{2}$/.test(w) && new RegExp(`(?:^|[^A-Za-z])${w}(?![A-Za-z])`).test(questionText); // "LH and FSH"
    return toks.every((ws, i) => ws.length >= 2 && ws.some((w) => (w.length >= 3 || abbr(w)) && !/\d/.test(w)
      && (qWords.has(w) || qWords.has(w.replace(/S$/, '')))
      && toks.every((o, j) => j === i || !o.includes(w)))
      // (things only named in the question, "amount of water, height of
      // trees" for the independent and dependent variables, don't say which is
      // which; a value or a change does: "mean = 17", "sulfur decreases")
      && ws.some((w) => !qWords.has(w) || /\d/.test(w)
        || /^(?:INCREAS|DECREAS|RIS|FALL|HIGH|LOW|GREAT|LESS|MORE|FAST|SLOW|POSITIV|NEGATIV|SAME|REMAIN|STAY|CONSTANT|UNCHANGED)/.test(w)));
  }
  function labelledListSpecs(question) {
    const items = listItems(question.answer.text);
    // The labels are looked for in the words leading up to "respectively".
    const lead = String(question.question || '').match(/^(.*)\brespectively\b/is);
    if (!items || !lead || items.some((t) => /[\d=<>+\-−–^]/.test(t))) return null;
    const qWords = normalize(lead[1]).split(' ').slice(-12);
    const at = (w) => { const i = qWords.indexOf(w); return i >= 0 ? i : qWords.indexOf(w + 'S'); };
    const parts = [];
    for (const item of items) {
      const words = tokenize(item);
      const labels = words.filter((w) => w.length >= 4 && at(w) >= 0);
      if (labels.length !== 1 || words.length < 2) return null;
      parts.push({ full: item, bare: words.filter((w) => w !== labels[0]).join(' '), label: labels[0], pos: at(labels[0]) });
    }
    if (new Set(parts.map((x) => x.label)).size !== parts.length) return null;
    parts.sort((x, y) => x.pos - y.pos);
    const base = { n: parts.length, floating: [], noSlash: true };
    return [
      { ...base, alts: parts.map((x) => [x.bare, x.full]), ordered: true },
      { ...base, alts: parts.map((x) => [x.full]), ordered: false },
    ];
  }

  // A choice's text with only spacing, dashes and exponent markup evened
  // out: what is left (signs, slashes, stars, brackets, capitals) can be
  // all that tells two choices apart.
  // (with `markup`, "^" and "_" are kept: "Tλmax" isn't "T^(λmax)")
  function mcSymbols(t, markup) {
    const s = String(t == null ? '' : t).normalize('NFC').replace(/[−–‐—]/g, '-').replace(/['’‘]/g, "'");
    return (markup ? s.replace(/([\^_])\(([^()]*)\)/g, '$1$2') : s.replace(/[\^_]\(([^()]*)\)/g, '$1').replace(/[\^_]/g, '')).replace(/\s+/g, '').replace(/\.$/, '');
  }

  // The marks in a choice that carry its meaning: signs, "+", "-", "/", "<",
  // ">", "|", a times sign between numbers, a double or triple bond, the star
  // of an excited state. normalize() drops them, so "x 5" reads the same as
  // "x + 5" and "Ag" as "Ag +"; sameMarks() below tells them apart. Each mark
  // is [mark, must]: one that isn't a must (the hyphen of "2-butanol", the
  // plus of "+2") may be left out.
  const MARK_FN = '(?:a?(?:sin|cos|tan|sec|csc|cot)h?|arc(?:sin|cos|tan)|ln|log|exp|sqrt|pi|infinity|theta|lambda|omega|alpha|beta|gamma|sigma|mu|rho|phi)';
  const MARK_WORDS = 'zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|half';
  const MARK_LEFT_RE = new RegExp(`(?:^|[^a-z\\d.])(?:[\\d.,]*\\d!?|\\d*[a-z]{1,2}|\\d*[Α-ω∞]|${MARK_FN})'?$|[)\\]|∞!°%]$`);
  const MARK_LEFT_SPACED_RE = new RegExp(`(?:^|[^a-z\\d.])(?:[\\d.,]*\\d!?|[a-z\\d^_.]{1,4}|[Α-ω∞]|${MARK_FN})'?$|[)\\]|∞!°%]$`, 'i');
  const MARK_RIGHT_RE = new RegExp(`^(?:[.\\d(\\[|√∞Α-ω]|[a-z]{1,2}(?![A-Za-z])|${MARK_FN}(?![a-z]*[a-z]{3}))`);
  const MARK_RIGHT_SPACED_RE = new RegExp(`^(?:[.\\d(\\[|√∞Α-ω]|[a-z]{1,3}(?![a-z])|${MARK_FN})`, 'i');
  const MARK_NEGATIVE_RE = new RegExp(`\\bnegative\\s+(?=[.\\d(√]|[a-z]\\b|(?:${MARK_WORDS})\\b|${MARK_FN}\\b)`, 'gi');
  function markText(t) {
    return String(t == null ? '' : t).replace(/≠/g, '!=').normalize('NFKC').replace(/[−–—‐‑]/g, '-').replace(/\*\*/g, '^')
      .replace(/^\s*<([^<>]*,[^<>]*)>\s*$/, '($1)').replace(/!\s*=|\/=/g, '≠').replace(/([\d)])(?::|\s+:\s*)(?=[\d(π√]|pi\b|sqrt|root)/gi, '$1/')
.replace(/[⁄÷]/g, '/').replace(/∗/g, '*')
      .replace(/<?(?:-{1,3} ?|={1,3})>(?!=)|[→⇌⇔↔⟶]/g, ' ; ')
      .replace(/\+\s*\/\s*-|\+-|\bplus\s+(?:or|and)\s+minus\b/gi, '±')
      .replace(/(\d)\s*[eE]\s*([+-]?\d+)(?![\w.])/g, '$1⨯10^$2')
      .replace(/\bper\s+cents?\b/gi, 'percent').replace(/\band\/or\b/gi, 'and or')
      .replace(/<\s*=|\b(?:less|fewer) than or equal to\b/gi, '≤').replace(/>\s*=|\bgreater than or equal to\b/gi, '≥')
      .replace(/\b(?:less|fewer) than\b/gi, '<').replace(/\bgreater than\b/gi, '>')
      .replace(/\bminus\s+/gi, '- ').replace(/\bplus\b/gi, '+')
      .replace(MARK_NEGATIVE_RE, '-')
      .replace(/\bpositive\s+(?=[.\d(√])/gi, '+')
      .replace(/\s*\b(?:divided by|over)\b\s*/gi, '÷').replace(/\s*\bper\b\s*/gi, '/')
      .replace(/(\d[°%]?)\s*to\s*(?=[-.\d])/gi, '$1 - ')
      .replace(/\^\(?\s*(\d*\s*[+-])\s*\)?(?![\d.(√A-Za-zΑ-ω∞])/g, '$1')
      .replace(/(\d)x(?=\d)/gi, '$1⨯').replace(/(\d)\s*(?:[×·•*]|x|times)\s*(?=\.?\d)/gi, '$1×')
      .replace(/\s+/g, ' ').trim();
  }
  function mcMarks(t) {
    const s = markText(t);
    const words = s.match(/[A-Za-z]{4,}/g) || [];
    const marks = [];
    let wasCharge = false;
    const bars = (s.match(/\|/g) || []).length;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (!'+-/÷<>≤≥≠±×⨯=≡|*∪∩'.includes(c)) continue;
      const before = s.slice(0, i);
      const after = s.slice(i + 1);
      const left = before.trimEnd();
      const right = after.trimStart();
      const tightLeft = left.length > 0 && left.length === before.length;
      const tightRight = right.length > 0 && right.length === after.length;
      // nothing to its left to add to or take from: a sign, not an operation
      const sign = !left || /[([{<>≤≥=,;:/×^_*±]$/.test(left) || (/[+-]$/.test(left) && !wasCharge);
      const charge = !sign && !right ? true : tightLeft && !tightRight && !/^[\d(√]/.test(right);
      wasCharge = charge;
      let must = true;
      if (c === '×') {
        if (!/\d$/.test(left) || !/^\.?\d/.test(right)) continue;
      } else if (c === '⨯') {
        // "3x4" may be 3 × 4 or 3x^4 with its caret left out
        must = false;
      } else if (c === '+') {
        if (sign) must = false;
        else if (charge && right) must = words.length === 0;
      } else if (c === '-') {
        if (sign) must = MARK_RIGHT_SPACED_RE.test(right) || (!words.length && right !== '');
        else if (charge) must = right ? words.length === 0 : /(?:^|[^A-Za-z])[A-Za-z]{1,3}[\d()\s]*$|[\d)\]]$/.test(left);
        // "H-TS" in a formula, not the hyphen of a name
        else if (tightLeft && tightRight && !words.length && /[=^()]/.test(s) && /(?:^|[^A-Za-z])[A-Za-zΑ-ω]{1,2}$|[)\]]$/.test(left) && /^[A-Za-zΑ-ω]{1,3}(?![A-Za-z])/.test(right)) must = true;
        else if (tightLeft && tightRight) must = MARK_LEFT_RE.test(left) && MARK_RIGHT_RE.test(right) && !(/[a-z]{3}$/i.test(left) && /^[a-z]{3}/i.test(right)) && (words.length === 0 || /[\d)]$/.test(left) && /^[\d(]/.test(right));
        else must = MARK_LEFT_SPACED_RE.test(left) && MARK_RIGHT_SPACED_RE.test(right);
      } else if (c === '/') {
        const wl = (left.match(/[A-Za-z]{4,}$/) || []).length;
        const wr = (right.match(/^[A-Za-z]{4,}/) || []).length;
        must = words.length <= wl + wr || /(?:^|[^A-Za-z\d])[\d.]+$|[)\]]$/.test(left) || /^[\d(√]/.test(right);
      } else if (c === '=') {
        must = /[A-Z][A-Za-z]?\d*$/.test(left) && tightLeft && tightRight && /^[A-Z]/.test(right);
      } else if (c === '|') {
        must = bars % 2 === 0;
      } else if (c === '*') {
        if (tightLeft && !/^[\d.([{√A-Za-zΑ-ω]/.test(after)) must = words.length < 5;
        else continue;
      }
      marks.push([c === '⨯' ? '×' : c === '÷' ? '/' : c, must, i, charge]);
    }
    return marks;
  }
  function sameMarks(a, b) {
    const x = mcMarks(a);
    const y = mcMarks(b);
    const from = (i, j) => {
      if (i === x.length) return y.slice(j).every((m) => !m[1]);
      if (j === y.length) return x.slice(i).every((m) => !m[1]);
      if (x[i][0] === y[j][0] && from(i + 1, j + 1)) return true;
      return (!x[i][1] && from(i + 1, j)) || (!y[j][1] && from(i, j + 1));
    };
    // long prose with dozens of hyphens isn't worth walking: compare plainly
    if (x.length > 14 || y.length > 14) {
      const only = (m) => m.filter((k) => k[1]).map((k) => k[0]).join('');
      return only(x) === only(y);
    }
    return from(0, 0);
  }

  function gradeAnswer(question, userInput) {
    const raw = (userInput || '').trim();
    if (!raw) return { correct: false, matched: null, rejected: false, empty: true };

    const ans = question.answer;
    const itemCount = detectItemCount(question.question);
    // For a multi-part answer, lone per-part accepts are not whole answers.
    const multi = question.format === 'MC' ? null : multiPartSpec(question);
    let accepts = multi ? multi.wholeAccepts : (ans.accept || []);
    if (!multi && question.format !== 'MC' && [ans.text, ...accepts].some((k) => MOHO_RE.test(String(k).trim()))) {
      const rejected = (ans.reject || []).map(normalize);
      accepts = [...accepts, ...MOHO_FORMS.filter((f) => !rejected.includes(normalize(f)))];
    }
    // Avogadro's number and Avogadro's constant are one thing.
    if (!multi && question.format !== 'MC' && [ans.text, ...accepts].some((k) => AVOGADRO_RE.test(normalize(k)))) {
      const rejected = (ans.reject || []).map(normalize);
      accepts = [...accepts, ...AVOGADRO_FORMS.filter((f) => !rejected.includes(normalize(f)))];
    }

    // ---- Multiple choice ----
    // Graded strictly: the answer must be exactly the correct letter, the
    // exact text of the correct choice, or both ("W) Proton pump"). Only
    // case, whitespace and punctuation are ignored (via normalize, plus
    // compactEqual so "MgCl2" matches a PDF-spaced "MgCl 2") - no
    // fuzzy/substring/typo matching, and no falling through to the
    // free-text answer-key checks, since with the choices on screen a
    // "close" answer is simply a different choice (or none of them).
    // The one allowance: a hyphen typed as a space or left out, and a missing
    // 's ("ohm law" for "Ohm's Law"; since December 31, 2026).
    if (question.format === 'MC' && question.choices) {
      const correctLetter = ans.letter;
      const correctText = correctLetter ? question.choices[correctLetter] : null;
      const wrong = { correct: false, matched: null, rejected: false };
      if (!correctLetter) return wrong;
      const right = { correct: true, matched: 'main', rejected: false };

      // just a letter, in brackets or with a mark after it ("Y", "(Y)", "y.",
      // "Y!"), maybe after "choice" / "option" / "answer"
      const lead = raw.replace(/^(?:choice|option|answer|letter)\s*[:\-]?\s*/i, '');
      const letterOnly = lead.match(/^[([{]?\s*([WXYZwxyz])\s*[)\]}]?\s*[.!:]?$/);
      if (letterOnly) return letterOnly[1].toUpperCase() === correctLetter ? right : wrong;

      // The text of a choice. Compared first as normalize() reads it, but
      // when that can't tell two choices apart ("F/√2" and "F √2", "BB" and
      // "Bb", "x = 6" and "x > 6", "σ*2p" and "σ2p") the symbols and then
      // the capitals decide; if they still don't, it is no choice at all.
      const choiceOf = (typed) => {
        const entries = Object.entries(question.choices).filter(([, t]) => t != null && String(t).trim());
        const tiers = [
          (a, b) => normEqual(a, b) || compactEqual(a, b),
          (a, b) => mcSymbols(a).toUpperCase() === mcSymbols(b).toUpperCase(),
          (a, b) => mcSymbols(a, true).toUpperCase() === mcSymbols(b, true).toUpperCase(),
          (a, b) => mcSymbols(a, true) === mcSymbols(b, true),
        ];
        let pool = entries;
        for (const same of tiers) {
          const hits = pool.filter(([, t]) => same(typed, t) || same(typed, choiceWithoutGuide(t) || t));
          if (hits.length <= 1 || new Set(hits.map(([, t]) => mcSymbols(t, true))).size === 1) {
            if (!hits.some(([, t]) => sameMarks(typed, t) || sameMarks(typed, choiceWithoutGuide(t) || t))) return null;
            if (!hits.some(([, t]) => wholeChoice(typed, t) || wholeChoice(typed, choiceWithoutGuide(t) || t))) return null;
            return hits.some(([L]) => L === correctLetter) ? correctLetter : hits[0][0];
          }
          pool = hits;
        }
        return null;
      };
      // ... or with a hyphen typed as a space or an 's left out, when that
      // makes it one choice and no other
      const looseChoiceOf = (typed) => {
        const t = looseChoice(typed);
        const forms = ([, c]) => [c, choiceWithoutGuide(c) || c].map(looseChoice).filter((l) => normEqual(t, l) || compactEqual(t, l));
        const hits = Object.entries(question.choices).filter(([, c]) => c != null && String(c).trim()).map((e) => [e[0], forms(e)]).filter(([, f]) => f.length);
        // ("C C" reads as "C-C" and as "C=C", so it is neither)
        if (hits.length !== 1 || !hits[0][1].some((l) => sameMarks(t, l) && wholeChoice(t, l))) return null;
        return hits[0][0];
      };
      const whole = correctText ? choiceOf(raw) || looseChoiceOf(raw) : null;
      if (whole) return whole === correctLetter ? right : wrong;

      // "W) text" / "W. text" / "W: text" / "W - text" - the letter AND the
      // text must both be the correct choice's.
      const letterPrefix = lead.match(/^[([]?([WXYZwxyz])\s*[)\].:-]?\s+(.+)$/) || lead.match(/^[([]?([WXYZwxyz])\s*[)\].:-]\s*(.+)$/);
      if (letterPrefix && letterPrefix[1].toUpperCase() === correctLetter
          && correctText && (choiceOf(letterPrefix[2]) || looseChoiceOf(letterPrefix[2])) === correctLetter) {
        return right;
      }
      return wrong;
    }

    // ---- The key or an accept typed character for character ----
    // Checked before the reject list, which normalize() can't always tell
    // apart from the key: "+6" vs a rejected "6", "W+ BOSON" vs "W BOSON".
    // Exponent markup is dropped here too, so "W+ boson" is the key "W^+ BOSON".
    const literal = (t) => String(t).toUpperCase().replace(/[\u2212\u2013\u2010]/g, '-').replace(/[\^_]\(([^()]*)\)/g, '$1')
      .replace(/[\^_]/g, '').replace(/\s+/g, ' ').trim();
    if (literal(raw) === literal(ans.text)) return { correct: true, matched: 'main', rejected: false };
    if (accepts.some((acc) => literal(raw) === literal(acc))) return { correct: true, matched: 'accept', rejected: false };

    // ---- Reject list: an explicit "do not accept" match is always wrong ----
    // (normalize() drops the signs inside a sum: "x^2sinx+2xcosx-2sinx+C" is
    // not the refused "x^2 sin x-2x cos x + 2 sin x + C")
    const signsInside = (t) => (String(t).trim().replace(/[\u2212\u2013]/g, '-').slice(1).match(/[+-]/g) || []).join('');
    const otherSigns = (rej) => { const a = signsInside(raw), b = signsInside(rej); return a.length === b.length && a !== b; };
    for (const rej of ans.reject || []) {
      if (!otherSigns(rej) && (normEqual(raw, rej) || compactEqual(raw, rej))) {
        return { correct: false, matched: null, rejected: true };
      }
    }

    // ---- "Name any N of these" keys: any N distinct listed items pass ----
    if (question.format !== 'MC') {
      for (const k of [ans.text, ...(ans.accept || [])]) {
        const spec = anyOfSpec(k) || (k === ans.text ? anyOfAsked(question.question, k) : null);
        if (spec && checkAnyOf(raw, spec)) return { correct: true, matched: k === ans.text ? 'main' : 'accept', rejected: false };
      }
    }

    // ---- "All" said another way: "all" for "ALL OF THEM", "all of them"
    // or "all of the above" for "ALL", with or without numbered items. A
    // count ("all three") must be the count the key or the stem gives. ----
    const typedAll = allPhrase(normalize(raw));
    if (typedAll) {
      const listed = itemCount || statedCount(question.question);
      for (const k of [ans.text, ...accepts].flatMap(multi ? (x) => [x] : keyVariants)) {
        const keyAll = allPhrase(normalize(withoutEndNote(k)));
        if (!keyAll) continue;
        const count = keyAll.n != null ? keyAll.n : listed;
        if (typedAll.n == null || count == null || typedAll.n === count) {
          return { correct: true, matched: k === ans.text ? 'main' : 'accept', rejected: false };
        }
      }
    }

    // ---- List-style answers ("1 and 2", "all", "3 only", "312" ranking,
    // the item names themselves, or "all but <item>") ----
    if (itemCount) {
      const ranking = isRankingQuestion(question.question);
      const canonFn = ranking ? canonicalizeRanked : canonicalizeList;
      let userCanon = canonFn(raw, itemCount, true);
      let namesMisspelt = false;
      if (userCanon === null && ranking) {
        // A ranking can be typed with the item names themselves, in order
        // ("SA node, AV node, bundle of His"). Every item must be named once,
        // and the names must stay distinct once normalized ("NO2^-" and
        // "NO2^+" don't), or the order couldn't be told from the names.
        const itemTexts = extractItemTexts(question.question, itemCount);
        const distinct = itemTexts && new Set(itemTexts.map((s) => mcSymbols(s).toUpperCase())).size === itemTexts.length;
        const nums = distinct ? resolveTermsToNumbers(raw, itemTexts) : null;
        if (nums && nums.length === itemCount && new Set(nums).size === itemCount) { userCanon = nums.join(''); namesMisspelt = nums.typo; }
        // ... or with "the other one" for the one item left
        if (userCanon === null) userCanon = rankedWithOtherOne(raw, itemCount, distinct ? itemTexts : null);
      }
      if (userCanon === null && !ranking) {
        // Not a number/ALL/NONE-style answer - a set-selection question (not
        // a ranking one, where order is the point and term-matching doesn't
        // apply) can still be answered with the item names themselves, or
        // "all but <item>".
        const itemTexts = extractItemTexts(question.question, itemCount);
        const allBut = tryAllButCanonical(raw, itemCount, itemTexts);
        if (allBut !== null) {
          userCanon = allBut;
        } else if (itemTexts) {
          // "just 2", "gap junctions only", "only the first one's name"
          const bare = withoutOnly(raw);
          if (bare !== raw) userCanon = canonicalizeList(bare, itemCount);
          // one item given with its own number: "1) gap junctions", "1 gap junctions"
          const numbered = userCanon === null && bare.match(/^([1-9])\s*[).:]?\s+(?:only\s+)?(\S.*)$/i);
          if (numbered && parseInt(numbered[1], 10) <= itemCount) {
            const named = resolveTermsToNumbers(numbered[2], itemTexts);
            if (named && named.length === 1 && named[0] === parseInt(numbered[1], 10)) { userCanon = numbered[1]; namesMisspelt = named.typo; }
          }
          if (userCanon === null) {
            const nums = resolveTermsToNumbers(bare, itemTexts);
            if (nums && nums.length) { userCanon = digitsToCanonical(nums); namesMisspelt = nums.typo; }
          }
        }
      }
      if (userCanon !== null) {
        // A key that labels its own parts ("1: RIGHT; 2: LEFT", "1) + 2) -")
        // answers each item in turn; it isn't a choice of items, so its
        // numbers mustn't be read as one ("all" or "123" would pass). Those
        // keys are left to the multi-part checks below.
        // (A note in brackets at the key's end isn't part of it: "ALL (1, 2, 3)".)
        // A set question's key may name its items instead ("COBALT" for item
        // 1, "GAP JUNCTIONS ONLY"), and then stands for their numbers.
        const keyItems = ranking ? null : extractItemTexts(question.question, itemCount);
        const namedKey = (k) => {
          const nums = keyItems ? resolveTermsToNumbers(withoutOnly(withoutEndNote(k)), keyItems, true) : null;
          return nums && nums.length ? digitsToCanonical(nums) : null;
        };
        // ("60, 90, 30" for items 30, 60 and 90 degrees is a list of values, not
        // item 3: "three" was right for it until December 30, 2026)
        const canonKey = (k) => (keyLabelsParts(k, question.question, itemCount) || (ranking && /\d{2,}\s*,\s*\d{2,}/.test(String(k))) ? null
          : canonFn(k, itemCount) ?? canonFn(withoutEndNote(k), itemCount) ?? namedKey(k));
        const mainCanon = canonKey(ans.text);
        // The right items, but a name only matched through a misspelling:
        // Close, as any typo is.
        if (namesMisspelt && (userCanon === mainCanon || accepts.some((acc) => canonKey(acc) === userCanon))) {
          return { correct: false, matched: null, rejected: false, close: true };
        }
        // "24" where one of the items is 24 may mean that item, not 2 and 4
        const runOfDigits = !ranking && /^\d{2,}$/.test(raw) && (extractItemTexts(question.question, itemCount) || []).some((t) => t.trim() === raw);
        if (mainCanon !== null && userCanon === mainCanon) {
          if (runOfDigits) return { correct: false, matched: null, rejected: false, close: true };
          return { correct: true, matched: 'main', rejected: false };
        }
        for (const acc of accepts) {
          const accCanon = canonKey(acc);
          if (accCanon !== null && userCanon === accCanon) {
            return { correct: true, matched: 'accept', rejected: false };
          }
        }
        // A ranking typed as item numbers in the wrong order is wrong. Without
        // this, the any-order number checks below would accept "1, 2, 3" for
        // a key of "1, 3, 2".
        const isOrdering = (c) => c !== null && c.length === itemCount && new Set(c).size === itemCount;
        if (ranking && [ans.text, ...accepts].some((k) => isOrdering(canonKey(k)))) {
          return { correct: false, matched: null, rejected: false };
        }
      }
    }

    // ---- Bare number(s) against a "NUMBER UNIT-WORD(S)" answer key, e.g.
    // "8" for "8 FACTORS", "120 130" for "120 AND 130 DEGREES". Compared as
    // a set, so a multi-part key (where order can matter) is left to the
    // part-by-part check. ----
    {
      const rawPureNums = multi ? null : extractPureNumbers(raw);
      // (in order, for a question that asks for an order; and never when
      // the "unit" is a letter the question uses as a variable: "2" for
      // "2k^2" on a circle "of radius k")
      const ordered = isRankingQuestion(question.question) || listIsOrdered(question);
      const sameNums = (a, b) => (ordered ? a.length === b.length && a.every((x, j) => x === b[j]) : numsEqualAsSet(a, b));
      const variableTail = (k) => {
        const m = String(k).match(/^\s*[+\-−–]?[\d.,]+\s*([A-Za-z])(?![A-Za-z])/);
        if (!m) return false;
        // ("1a" is a type, never one ampere)
        if (/^\s*\d+a(?![A-Za-z])/.test(k)) return true;
        // the letter on its own in the question, not as a unit after a
        // number ("12 m/s") or inside a unit ("m/s")
        // (nor the article "A", nor "to the nearest K")
        const re = /a/i.test(m[1]) ? /(^|[^A-Za-z/])(?:A(?![A-Za-z/]|\s+[a-z\d])|a(?=\s*[+\-−*^=()\],|]))/g : new RegExp('(^|[^A-Za-z/])' + m[1] + '(?![A-Za-z/])', 'gi');
        const qt = question.question || '';
        let hit;
        while ((hit = re.exec(qt))) {
          const before = qt.slice(0, hit.index + hit[1].length);
          if (!/(?:\d|\bnearest)\s*$/.test(before)) return true;
        }
        return false;
      };
      if (rawPureNums) {
        const mainNums = extractLeadingNumbers(ans.text);
        if (mainNums.length && sameNums(rawPureNums, mainNums) && !signConflict(raw, ans.text) && unitTail(ans.text) && !variableTail(ans.text)) {
          return { correct: true, matched: 'main', rejected: false };
        }
        for (const acc of accepts) {
          const accNums = extractLeadingNumbers(acc);
          if (accNums.length && sameNums(rawPureNums, accNums) && !signConflict(raw, acc) && unitTail(acc) && !variableTail(acc)) {
            return { correct: true, matched: 'accept', rejected: false };
          }
        }
      }
      // The same idea by value: "0.5" for "1/2 METERS", "3/4" for "0.75 LITERS".
      if (!multi && bareValueMatchesKey(raw, ans.text)) {
        return { correct: true, matched: 'main', rejected: false };
      }
      for (const acc of accepts) {
        if (!multi && bareValueMatchesKey(raw, acc)) {
          return { correct: true, matched: 'accept', rejected: false };
        }
      }
    }

    // ---- Exact normalized match ----
    if (normEqual(raw, ans.text)) {
      return { correct: true, matched: 'main', rejected: false };
    }
    for (const acc of accepts) {
      if (normEqual(raw, acc)) {
        return { correct: true, matched: 'accept', rejected: false };
      }
    }

    // ---- Spacing-insensitive match ----
    // PDF extraction scattered spaces through chemical formulas and other
    // compact answers ("SI O2", "C 3 H 7 NO 2", "MgCl 2"), so a student who
    // types "SiO2" would fail the exact match above on spacing alone. Two
    // answers that are identical once every space is removed are the same
    // answer.
    if (compactEqual(raw, ans.text)) {
      return { correct: true, matched: 'main', rejected: false };
    }
    for (const acc of accepts) {
      if (compactEqual(raw, acc)) {
        return { correct: true, matched: 'accept', rejected: false };
      }
    }

    // ---- Alternates written into the key itself ----
    // "ITCZ OR INTERTROPICAL CONVERGENCE ZONE", "GREEN ACCEPT: EMERALD",
    // "TORRICELLI'S THEOREM (OR LAW)": each listed alternate, and the key
    // without its trailing parenthetical note, is a whole answer.
    const keys = multi ? [ans.text, ...accepts] : [ans.text, ...accepts].flatMap(keyVariants);
    for (const key of keys) {
      if (normEqual(raw, key) || compactEqual(raw, key)) {
        return { correct: true, matched: 'accept', rejected: false };
      }
    }

    const mixed = keys.some((key) => partsMixedUp(raw, key, question.question));
    // A near miss the player is asked to confirm (see `close` below) rather
    // than one that's scored as correct.
    let close = false;

    // ---- Multi-part: every part given, each matched on its own ----
    if (multi) {
      let m = checkMultiPart(raw, multi);
      if (m !== 'exact') m = betterMatch(m, checkWithOtherOne(raw, multi, question));
      // "(3, -4) and 3" for "CENTER: (-3, 4); RADIUS: 3"
      if (m && (mixed || [ans.text, ...accepts.filter((x) => answerParts(x))].every((k) => termSignConflict(raw, answerParts(k).map((p) => p.replace(PART_NUMBER_RE, '')).join('; '))))) m = null;
      if (m === 'exact' || m === 'fuzzy') return { correct: true, matched: m === 'exact' ? 'main' : 'fuzzy', rejected: false };
      if (m === 'typo') close = true;
    }

    // ---- Word-order-independent match ----
    // "jupiter saturn" counts for "Saturn and Jupiter". A small typo
    // ("deuterosomes" for "deuterostomes") is only close: too many one- or
    // two-letter differences are a different term (see CONTRAST_SWAPS for
    // the ones that never even count as close). A multi-part key was
    // already matched part by part above, where part order is enforced
    // when it matters ("zinc; copper" vs "copper; zinc"). A list key is
    // matched item by item too (see listSpec), and on an ordered question
    // ("respectively", "order the following") only in its order.
    const labelled = multi ? null : labelledListSpecs(question);
    if (labelled) {
      if (labelled.some((spec) => checkMultiPart(raw, spec) === 'exact')) return { correct: true, matched: 'lenient', rejected: false };
      // (the key's own order isn't the one asked for, so the plain list
      // check below, which would take it, is skipped)
      return { correct: false, matched: null, rejected: false };
    }
    const list = multi ? null : listSpec(question);
    if (list) {
      let m = checkMultiPart(raw, list);
      if (m !== 'exact') m = betterMatch(m, checkWithOtherOne(raw, list, question));
      if (m === 'exact') return { correct: true, matched: 'lenient', rejected: false };
      if (m) close = true;
    }
    // (an accept without its commas, "genus ursus species americanus", would
    // take the parts mixed up that the key itself refuses)
    const inOrder = (key) => { const x = tokenize(raw), y = tokenize(key); return x.length === y.length && x.every((w, i) => sameWord(w, y[i])); };
    const ordered = isRankingQuestion(question.question) || !!(list && list.ordered) || !!(multi && multi.ordered);
    const RATIO_RE = /^\s*[\d.]+\s*(?::|\/|to)\s*[\d.]+\s*$/i;
    for (const key of keys) {
      if (multi && answerParts(key)) continue;
      // (an accept written with ";" is the same list, held to the same order)
      // (and so is a whole-answer accept of an ordered multi-part key: "ZINC
      // AND MANGANESE OXIDE" for "ANODE: ZINC; CATHODE: MANGANESE OXIDE")
      const items = (list && list.ordered) || (multi && multi.ordered) ? (listItems(key) || answerParts(key)) : null;
      let m = items
        ? checkMultiPart(raw, { n: items.length, alts: items.map(partVariants), floating: [], ordered: true, noSlash: true })
        // (on a ranking, a key written without commas, "trade winds
        // westerlies polar winds", is still an order: only its own words in
        // their own order match it)
        : (ordered && tokenize(key).length > 2 && !sameWordOrder(raw, key)) || ((mixed || (RATIO_RE.test(raw) && RATIO_RE.test(key))) && !inOrder(key)) ? null : lenientWordMatch(raw, key);
      // items that each carry their own word from the question ("ICELANDIC
      // LOW, AZORES HIGH" for "what low and high pressure systems,
      // respectively") say which is which, so typed whole they can come in
      // any order; a bare "stokes drag, sand" can't
      // (never in a ranking: the question lists every item there, so the
      // names don't say where each one goes. Until December 22, 2026 this
      // let any order of the names through)
      if (m !== 'exact' && items && !isRankingQuestion(question.question) && selfLabelled(question.question, items)) {
        m = betterMatch(m, checkMultiPart(raw, { n: items.length, alts: items.map((x) => [x]), floating: [], ordered: false, noSlash: true }));
      }
      if (m === 'exact') return { correct: true, matched: 'lenient', rejected: false };
      if (m) close = true;
    }

    // ---- A named law, effect, experiment, ... by its name alone ----
    // ("michelson-morley" for "MICHELSON-MORLEY EXPERIMENT"; see
    // withoutKindWord). A typo in the name is close, as anywhere else.
    if (!multi) {
      for (const key of keys) {
        const name = withoutKindWord(key);
        if (!name) continue;
        if (normEqual(raw, name) || compactEqual(raw, name)) return { correct: true, matched: 'lenient', rejected: false };
        const m = lenientWordMatch(raw, name);
        if (m === 'exact') return { correct: true, matched: 'lenient', rejected: false };
        if (m) close = true;
      }
    }

    // ---- With or without the word the question asks by ----
    // ("alpha particle" for ALPHA on "What type of nuclear particle …",
    // "phosphate" for PHOSPHATE GROUP on "What functional group …")
    // (not on an ordered list, where the word match would take any order)
    if (!multi && !mixed && !(list && list.ordered)) {
      const kinds = askedKindWords(question.question);
      const refused = (ans.reject || []).some((rej) => sameWithoutKind(raw, rej, kinds));
      if (!refused && keys.some((key) => sameWithoutKind(raw, key, kinds))) return { correct: true, matched: 'lenient', rejected: false };
    }

    // ---- Typed answer contains the whole key plus more: close ----
    if (!close && keys.some((key) => typedContainsKey(raw, key) || typedContainsMisspeltKey(raw, key))) close = true;

    if (close) return { correct: false, matched: null, rejected: false, close: true };
    return { correct: false, matched: null, rejected: false };
  }


  // ---- Units (short answer only) ----
  // A unit written out or abbreviated is the same unit: "3.2 × 10^23 JOULES"
  // = "3.2 × 10^23 J", "9.8 meters per second squared" = "9.8 m/s^2". Only a
  // unit right after a number is touched, so a bare "C" (carbon or coulomb?)
  // or "N" (nitrogen or newton?) is never rewritten. Multiple choice never
  // gets here: its answer must be the exact letter or choice.
  const UNIT_NAMES = [
    ['KILOELECTRON VOLTS?|KILOELECTRONVOLTS?', 'KEV'], ['MEGAELECTRON VOLTS?|MEGAELECTRONVOLTS?', 'MEV'],
    ['ELECTRON VOLTS?|ELECTRONVOLTS?|ELECTRON-VOLTS?', 'EV'],
    ['KILOWATT[ -]HOURS?', 'KWH'], ['LIGHT[ -]YEARS?', 'LY'], ['ASTRONOMICAL UNITS?', 'AU'],
    ['KILOJOULES?', 'KJ'], ['MEGAJOULES?', 'MJ'], ['JOULES?', 'J'],
    ['KILONEWTONS?', 'KN'], ['NEWTONS?', 'N'],
    ['KILOWATTS?', 'KW'], ['MEGAWATTS?', 'MW'], ['GIGAWATTS?', 'GW'], ['WATTS?', 'W'],
    ['KILOVOLTS?', 'KV'], ['MILLIVOLTS?', 'MV'], ['VOLTS?', 'V'],
    ['MILLIAMPERES?|MILLIAMPS?', 'MA'], ['AMPERES?|AMPS?', 'A'],
    ['KILOHMS?|KILOOHMS?|KILO-OHMS?|KOHMS?|KΩ', 'KOHM'], ['MEGOHMS?|MEGAOHMS?|MEGA-OHMS?|MOHMS?|MΩ', 'MEGOHM'],
    ['ANGSTROMS?|ÅNGSTRÖMS?|Å', 'ANGSTROM'],
    ['DECIMETERS?|DECIMETRES?', 'DM'],
    ['MICROMETERS?|MICROMETRES?|MICRONS?|[ΜU]M', 'UM'], ['MICROSECONDS?|[ΜU]S', 'US'], ['MICROGRAMS?|MCG|[ΜU]G', 'UG'],
    ['MICROFARADS?|[ΜU]F', 'UF'], ['MICROAMPERES?|MICROAMPS?|[ΜU]A', 'UA'], ['MICROLITERS?|MICROLITRES?|[ΜU]L', 'UL'],
    ['MICROVOLTS?|[ΜU]V', 'UV'], ['MICROCOULOMBS?|[ΜU]C', 'UC'], ['MICROMOLES?|[ΜU]MOL', 'UMOL'], ['MICROTESLAS?|[ΜU]T', 'UT'],
    ['NANOSECONDS?', 'NS'], ['NANOGRAMS?', 'NG'], ['NANOFARADS?', 'NF'], ['PICOFARADS?', 'PF'], ['PICOMETERS?|PICOMETRES?', 'PM'],
    ['OHMS?|Ω', 'OHM'], ['COULOMBS?', 'C'], ['FARADS?', 'F'], ['HENRIES|HENRYS?', 'H'], ['TESLAS?', 'T'],
    ['KILOHERTZ', 'KHZ'], ['MEGAHERTZ', 'MHZ'], ['GIGAHERTZ', 'GHZ'], ['HERTZ', 'HZ'],
    ['KILOPASCALS?', 'KPA'], ['PASCALS?', 'PA'], ['ATMOSPHERES?', 'ATM'],
    ['KELVINS?', 'K'], ['DEGC', 'DEGC'], ['DEGF', 'DEGF'], ['DEGREES?|°', 'DEG'],
    ['KILOMETERS?|KILOMETRES?', 'KM'], ['CENTIMETERS?|CENTIMETRES?', 'CM'], ['MILLIMETERS?|MILLIMETRES?', 'MM'],
    ['NANOMETERS?|NANOMETRES?', 'NM'], ['METERS?|METRES?', 'M'],
    ['KILOGRAMS?', 'KG'], ['MILLIGRAMS?', 'MG'], ['GRAMS?', 'G'],
    ['MILLISECONDS?', 'MS'], ['SECONDS?|SECS?', 'S'], ['MINUTES?|MINS?', 'MIN'], ['HOURS?|HRS?', 'HR'],
    ['MILLILITERS?|MILLILITRES?', 'ML'], ['LITERS?|LITRES?', 'L'],
    ['MOLES?', 'MOL'], ['KILOCALORIES?', 'KCAL'], ['CALORIES?', 'CAL'], ['MEGAPARSECS?', 'MPC'], ['KILOPARSECS?', 'KPC'], ['PARSECS?', 'PC'],
    ['DECIBELS?', 'DB'], ['WEBERS?', 'WB'], ['LUX', 'LX'], ['GRAYS?', 'GY'], ['BECQUERELS?', 'BQ'],
    ['MILLISIEVERTS?', 'MSV'], ['SIEVERTS?', 'SV'], ['RADIANS?', 'RAD'],
  ];
  const UNIT_SYMBOLS = new Set(UNIT_NAMES.map(([, s]) => s));
  const unitSymbol = remembered((word) => {
    for (const [n, s] of UNIT_NAMES) if (new RegExp('^(?:' + n + ')$').test(word)) return s;
    return UNIT_SYMBOLS.has(word) ? word : null;
  }, 3000);
  // After a number, rewrite the run of unit words that follows ("JOULES PER
  // MOLE", "METERS PER SECOND SQUARED", "M/S^2") into symbols ("J/MOL",
  // "M/S^2"); anything else ends the run.
  function canonicalUnits(text) {
    if (text == null) return text;
    // temperatures get their own symbols, so Celsius never meets coulombs (C)
    // or Fahrenheit farads (F)
    const s = String(text).toUpperCase()
      // a prefix typed apart from its unit: "micro meters", "kilo ohms"
      .replace(/(\d\s*)(PICO|NANO|MICRO|MILLI|CENTI|KILO|MEGA|GIGA)\s+(?=[A-Z])/g, '$1$2')
      .replace(/(?:°\s*|\bDEG(?:REE)?S?\s+)C(?:ELSIUS)?(?![A-Z])|\bCELSIUS\b/g, ' DEGC ')
      .replace(/(?:°\s*|\bDEG(?:REE)?S?\s+)F(?:AHRENHEIT)?(?![A-Z])|\bFAHRENHEIT\b/g, ' DEGF ')
      .replace(/\bDEG(?:REE)?S?\s+K(?:ELVINS?)?(?![A-Z])/g, ' K ');
    const NUM = /(\d+(?:\.\d+)?(?:\s*(?:[X×*·]|TIMES)\s*10\s*\^\s*\(?[+\-−–]?\d+\)?|E[+\-]?\d+)?)/y;
    let out = '', i = 0;
    while (i < s.length) {
      NUM.lastIndex = i;
      const m = (i === 0 || !/[A-Z0-9.]/.test(s[i - 1])) && /\d/.test(s[i]) ? NUM.exec(s) : null;
      if (!m) { out += s[i++]; continue; }
      out += m[1];
      let j = NUM.lastIndex, units = [], sep = '', beforePer = 0;
      for (;;) {
        const rest = s.slice(j);
        const per = rest.match(/^\s*(?:PER\b|\/)\s*/);
        if (units.length && per) { if (!sep) beforePer = j; sep = '/'; j += per[0].length; continue; }
        const pow = rest.match(/^\s*(SQUARED|CUBED|\^\s*\(?[23]\)?)/);
        if (units.length && pow) { units[units.length - 1] += pow[1].startsWith('S') ? '^2' : pow[1].startsWith('C') ? '^3' : '^' + pow[1].replace(/\D/g, ''); j += pow[0].length; continue; }
        const w = rest.match(/^\s*([A-ZΩ°ΜÅ]+)(?![A-Z0-9])/) || rest.match(/^\s*(ELECTRON VOLTS?|KILOWATT[ -]HOURS?|LIGHT[ -]YEARS?|ASTRONOMICAL UNITS?)/);
        const two = rest.match(/^\s*(ELECTRON VOLTS?|KILOWATT[ -]HOURS?|LIGHT[ -]YEARS?|ASTRONOMICAL UNITS?)(?![A-Z])/);
        const word = two ? two[1] : w && w[1];
        const sym = word && unitSymbol(word.replace(/-/g, ' '));
        if (!sym) break;
        // "SEC X", "SEC^2 X", "SEC(X)" is the secant of x, not seconds
        if (/^SECS?$/.test(word) && /^\s*(?:\^\s*\(?\d+\)?\s*)?(?:\(\s*\d*(?:THETA|PHI|[A-ZΘ])\s*\)|(?:THETA|PHI|[A-ZΘ])(?![A-Z]))/.test(s.slice(j + w[0].length))) break;
        // (per "H" is per hour: no one asks for anything per henry)
        units.push((units.length ? (sep || ' ') : ' ') + (sep === '/' && sym === 'H' ? 'HR' : sym));
        sep = '';
        j += (two ? two[0] : w[0]).length;
      }
      // a slash with no unit after it is a division: 4h/(3mc)
      if (sep) j = beforePer;
      out += units.join('').replace(/^ /, ' ');
      i = j;
      if (units.length && i < s.length && !/\s/.test(s[i])) out += ' ';
    }
    return out;
  }
  // The last word on any match: an answer whose operators, comparison or
  // charges contradict the key and every accept (see operatorConflict) is
  // wrong, however it matched (unit rewriting, word order, typo tolerance
  // and the part-by-part checks all compare text with the symbols gone).
  // One-character fractions written out ("½" -> "1/2", "2½" -> "2 1/2") in
  // the typed answer and the key, so the number checks, which read the text
  // as written, see a fraction they know.
  const slashFractions = (t) => (t == null ? t : String(t).replace(VULGAR_RE, (m, digit, f) => (digit ? digit + ' ' : '') + VULGAR[f]));
  // A sign on a particle's or letter's name reads the same written as a
  // word or a symbol: "W minus boson" is "W- boson" (and "W⁻", "W^-"),
  // "pi plus" is "π+", "beta-minus decay" is "β- decay". Both the typed
  // answer and the key are rewritten with the symbol, so the sign is then
  // checked like any other charge (a "W+" for "W MINUS" is wrong, see
  // operatorConflict). Only after a single letter or a Greek letter's name,
  // and not before a number or another lone letter ("x minus 2", "a plus b"
  // are arithmetic)
  const SIGN_NAME = '(?:[A-Za-z]|[\u0391-\u03a9\u03b1-\u03c9]|alpha|beta|gamma|delta|epsilon|zeta|eta|theta|iota|kappa|lambda|mu|nu|xi|omicron|pi|rho|sigma|tau|upsilon|phi|chi|psi|omega)';
  // (nor before a spelled number or a math word: "a minus absolute value of b")
  const SIGN_MATH_WORDS = 'zero|one|two|three|four|five|six|seven|eight|nine|ten|half|the|absolute|square|cube|sqrt|root|log|ln|sin|cos|tan|pi|infinity|negative';
  const SIGN_WORD_RE = new RegExp('(^|[^A-Za-z0-9\u0391-\u03c9])(' + SIGN_NAME + ')(?:\\s+|-)(minus|plus)(?![A-Za-z0-9])(?!\\s*(?:\\d|[A-Za-z](?![A-Za-z])|(?:' + SIGN_MATH_WORDS + ')(?![A-Za-z])))', 'gi');
  function signWords(t) {
    if (t == null) return t;
    return String(t).replace(/\u207b/g, '-').replace(/\u207a/g, '+')
      .replace(SIGN_WORD_RE, (m, pre, name, word) => pre + name + (/^m/i.test(word) ? '-' : '+'));
  }
  const SIGN_WORD_TEST = /\b(?:minus|plus)\b|[\u207a\u207b]/i;
  // ---- A charge left out ----
  // "OH" for OH^-, "W boson" for W- boson, "beta decay" for beta- decay
  // read the same once normalize() drops the symbols, but the charge is
  // part of the answer: they pass only when the question says it isn't
  // needed (see chargeExcused), or an accept without it matches.
  // A charge is a + or - after a letter, a Greek letter or a bracket, maybe
  // with its count ("Fe2+", "Fe^(2+)", "SO4^2-", "B(OH)4^-", "W-", "β+"),
  // ending the word: not a hyphen ("X-ray"), an operation ("x-1", "a+b") or a leading sign ("-2").
  function chargesOf(raw) {
    const str = String(raw == null ? '' : raw)
      .replace(/[−–‐—⁻]/g, '-').replace(/⁺/g, '+')
      .replace(/[\^_]\(([^()]*)\)/g, '$1').replace(/[\^_]/g, '');
    const out = { '+': 0, '-': 0 };
    const re = /[A-Za-zΑ-Ωα-ω)\]]\d*([+-])(?=$|[\s,;.()\]/])/g;
    let m;
    while ((m = re.exec(str))) out[m[1]]++;
    // a charge written by itself after a separator: "SiO4; 4-"
    const bare = /(?:^|[;,]\s*)\d+([+-])(?=$|[\s,;.)])/g;
    while ((m = bare.exec(str))) out[m[1]]++;
    return out;
  }
  // The charges the key has and the typed answer hasn't ([] for none).
  function droppedCharges(typed, key) {
    const t = chargesOf(typed), k = chargesOf(key);
    return ['+', '-'].filter((c) => k[c] > t[c]);
  }
  // The question makes the charge plain, or says it can be left out:
  // "charge not required", "you need not give the charge", "ignoring
  // charge"; or it names the sign itself ("What negatively charged ion …",
  // "this cation", "with a charge of +2"), so the sign left out is the one
  // the question already gave. A sign word inside another name ("beta-minus
  // decay" in the question, for a W- boson) doesn't count.
  const CHARGE_OPTIONAL_RE = /\bcharges?\s+(?:is\s+|are\s+)?(?:not\s+(?:necessary|needed|required)|optional|unnecessary)|\b(?:do\s+not|don't|need\s+not|needn't|no\s+need\s+to)\s+(?:need\s+to\s+)?(?:give|include|state|specify|write|provide|indicate)\s+(?:the\s+|its\s+|their\s+|any\s+)?(?:charges?|signs?)|\b(?:without|ignoring|ignore|disregard(?:ing)?|regardless\s+of)\s+(?:the\s+|its\s+|their\s+|any\s+)?charges?\b/i;
  // A question that asks for the charge never excuses it: "including
  // charge", "indicating charge", "the formula and charge".
  const CHARGE_ASKED_RE = /\b(?:includ(?:e|ing)|indicat(?:e|ing)|with|show(?:ing)?|giv(?:e|ing)|stat(?:e|ing)|specify(?:ing)?)\s+(?:the\s+|its\s+|their\s+|any\s+)?(?:ionic\s+)?charges?\b|\b(?:formula|symbol|identity|name)s?\s+and\s+(?:the\s+|its\s+|their\s+)?charges?\b/i;
  function chargeExcused(questionText, dropped) {
    const q = String(questionText || '');
    if (CHARGE_ASKED_RE.test(q)) return false;
    if (CHARGE_OPTIONAL_RE.test(q)) return true;
    const given = new Set();
    if (/\bnegative\s+charges?\b|\bnegatively[\s-]+charged\b|\bnegative(?:ly)?\s+(?:charged\s+)?ions?\b|\banions?\b|\bcharge\s+of\s*(?:negative|minus|[\-−–])|(?:^|\s)[\-−–]\d?\s*charge\b/i.test(q)) given.add('-');
    if (/\bpositive\s+charges?\b|\bpositively[\s-]+charged\b|\bpositive(?:ly)?\s+(?:charged\s+)?ions?\b|\bcations?\b|\bcharge\s+of\s*(?:positive|plus|\+)|(?:^|\s)\+\d?\s*charge\b/i.test(q)) given.add('+');
    return dropped.every((c) => given.has(c));
  }
  function chargeLeftOut(question, userInput, result) {
    const a = question.answer;
    const keys = [a.text, ...(a.accept || [])].filter(Boolean);
    const charged = keys.filter((k) => droppedCharges(userInput, k).length);
    if (!charged.length) return result;
    if (charged.every((k) => chargeExcused(question.question, droppedCharges(userInput, k)))) return result;
    // Right by an accept that has no such charge ("W BOSON" accepted for
    // "W- BOSON") is right.
    const plain = keys.filter((k) => !charged.includes(k) || chargeExcused(question.question, droppedCharges(userInput, k)));
    if (plain.length) {
      const again = checkWithAskedUnits({ ...question, answer: { ...a, text: plain[0], accept: plain.slice(1) } }, userInput,
        checkAnswerInner({ ...question, answer: { ...a, text: plain[0], accept: plain.slice(1) } }, userInput));
      if (again.correct) return result;
    }
    // A near miss, like a typo: the pages mark it "Close" and the player
    // can claim it with "I was right".
    return { correct: false, matched: null, rejected: false, close: true, chargeMissing: true };
  }
  // ---- What a player types for a symbol their keyboard lacks ----
  // Applied to the typed answer only, before grading. Comparisons in words
  // ("x less than or equal to 5", "not equal to"), "+/-" and "plus or
  // minus" become the symbols; a whole answer of "one half", "a third" ...
  // is the fraction; and with a charged key, a charge typed after the
  // formula ("Fe+3", "Fe 3+", "SO4 2-") is a superscript charge.
  const SPELLED_FRACTIONS = [[/^(?:one|a)\s+half$|^half$/i, '1/2'], [/^(?:one|a)\s+third$/i, '1/3'], [/^two\s+thirds$/i, '2/3'],
    [/^(?:one|a)\s+(?:quarter|fourth)$/i, '1/4'], [/^three\s+(?:quarters|fourths)$/i, '3/4'], [/^(?:one|a)\s+fifth$/i, '1/5']];
  const CHARGED_KEY_RE = /\^\(\d*[+\-−]\)|\^[+\-−](?=$|[\s,;)])|[A-Za-z)\]]\d*[+\-−](?=$|[,;)])/;
  function plusMinus(t) { return String(t).replace(/\+\s*\/\s*-|\+-(?=\s*[\d(a-z])|\bplus\s+or\s+minus\b/gi, '±'); }
  function typedStandIns(userInput, keys) {
    let t = String(userInput == null ? '' : userInput);
    t = t.replace(/\s*\b(?:is\s+)?less\s+than\s+or\s+equal\s+to\b\s*/gi, ' <= ')
      .replace(/\s*\b(?:is\s+)?greater\s+than\s+or\s+equal\s+to\b\s*/gi, ' >= ')
      .replace(/\s*\b(?:is\s+not\s+equal\s+to|not\s+equal\s+to|does\s+not\s+equal)\b\s*/gi, ' ≠ ')
      .replace(/!=|=\/=/g, ' ≠ ');
    t = plusMinus(t);
    // ("less than" alone only between two things, so "less than 5" stays words)
    t = t.replace(/(\S)\s+(?:is\s+)?less\s+than\s+(?=\S)/gi, '$1 < ').replace(/(\S)\s+(?:is\s+)?greater\s+than\s+(?=\S)/gi, '$1 > ');
    // "the answer is X", "answer: X", "it's X", "I think it is X"
    t = t.replace(/^\s*(?:(?:i\s+think|i\s+believe|my\s+answer\s+is|the\s+answer\s+is|answer\s*[:=\-]|ans\s*[:=\-])\s*)?(?:(?:it'?s|it\s+is|is|that'?s|that\s+is)\s+)?/i, (m) => (/\S/.test(m) ? '' : m));
    for (const [re, v] of SPELLED_FRACTIONS) if (re.test(t.trim())) t = v;
    // a reaction's arrow typed as "-->", "==>" or "yields"
    if (keys.some((k) => /[→⟶⇌⇄]|->|=>/.test(k))) t = t.replace(/\s*(?:-{2,}>|={2,}>|\byields\b|\bproduces\b|\bgives\b)\s*/gi, ' → ');
    // "u" for μ ("u0" for μ0) when the key has a μ and no u
    if (keys.some((k) => /[μµ]/.test(k)) && !keys.some((k) => /(^|[^A-Za-z])u([^A-Za-z]|$)/i.test(k))) t = t.replace(/(^|[^A-Za-z])u(?=[\s_]*0|[^A-Za-z]|$)/g, '$1μ');
    if (keys.some((k) => CHARGED_KEY_RE.test(k) && /[A-Za-z]/.test(k))) {
      t = t.replace(/([A-Za-z)\]])([+\-−])(\d)(?=$|[,;)])/g, '$1^($3$2)')
        .replace(/([A-Za-z\d)\]])\s+(\d*[+\-−])(?=$|[,;)])/g, '$1^($2)');
    }
    return t;
  }

  // "3 and -3", "-3, 3", "3 -3", "+3, -3", "+/-3" or "+- 3" for a key of
  // "±3", and the same with or without the variable ("x = ±3", "x = 3, x =
  // -3", "x=3 or x=-3"): a keyboard has no ±.
  function samePlusMinus(typed, key) {
    const m = String(key).trim().match(/^(?:([A-Za-z])\s*=\s*)?±\s*(.+)$/);
    if (!m) return false;
    const value = m[2];
    const eq = (a, b) => normEqual(a, b) || compactEqual(a, b);
    const noVar = (x) => x.trim().replace(/^[A-Za-z]\s*=\s*/, '');
    const t = plusMinus(String(typed)).trim();
    const whole = noVar(t).match(/^±\s*(.+)$/);
    if (whole) return eq(whole[1], value);
    const items = t.split(/\s*(?:,|;|\band\b|\bor\b)\s*|\s+(?=[-−–+]\s*\d)/i).map(noVar).filter(Boolean);
    if (items.length !== 2) return false;
    const pos = items.find((x) => !/^[-−–]/.test(x)), neg = items.find((x) => /^[-−–]/.test(x));
    if (!pos || !neg) return false;
    return eq(pos.replace(/^\+\s*/, ''), value) && eq(neg.replace(/^[-−–]\s*/, ''), value);
  }

  // An isotope however it's written: "^(14)C", "C-14", "carbon-14",
  // "carbon 14", "14C", "C14" (for a key written as an isotope).
  const ELEMENT_NAMES = ('H hydrogen,He helium,Li lithium,Be beryllium,B boron,C carbon,N nitrogen,O oxygen,F fluorine,Ne neon,Na sodium,Mg magnesium,'
    + 'Al aluminum,Si silicon,P phosphorus,S sulfur,Cl chlorine,Ar argon,K potassium,Ca calcium,Sc scandium,Ti titanium,V vanadium,Cr chromium,'
    + 'Mn manganese,Fe iron,Co cobalt,Ni nickel,Cu copper,Zn zinc,Ga gallium,Ge germanium,As arsenic,Se selenium,Br bromine,Kr krypton,Rb rubidium,'
    + 'Sr strontium,Y yttrium,Zr zirconium,Nb niobium,Mo molybdenum,Tc technetium,Ru ruthenium,Rh rhodium,Pd palladium,Ag silver,Cd cadmium,In indium,'
    + 'Sn tin,Sb antimony,Te tellurium,I iodine,Xe xenon,Cs cesium,Ba barium,La lanthanum,Ce cerium,Pr praseodymium,Nd neodymium,Pm promethium,'
    + 'Sm samarium,Eu europium,Gd gadolinium,Tb terbium,Dy dysprosium,Ho holmium,Er erbium,Tm thulium,Yb ytterbium,Lu lutetium,Hf hafnium,'
    + 'Ta tantalum,W tungsten,Re rhenium,Os osmium,Ir iridium,Pt platinum,Au gold,Hg mercury,Tl thallium,Pb lead,Bi bismuth,Po polonium,'
    + 'At astatine,Rn radon,Fr francium,Ra radium,Ac actinium,Th thorium,Pa protactinium,U uranium,Np neptunium,Pu plutonium,Am americium,'
    + 'Cm curium,Bk berkelium,Cf californium,Es einsteinium,Fm fermium,Md mendelevium,No nobelium,Lr lawrencium').split(',')
    .reduce((o, x) => { const [sym, name] = x.split(' '); o.bySym[sym.toUpperCase()] = sym; o.byName[name.toUpperCase()] = sym; return o; },
      { bySym: {}, byName: { ALUMINIUM: 'Al', SULPHUR: 'S', CAESIUM: 'Cs' } });
  const ELEMENT_SYMBOL_NAMES = Object.fromEntries(Object.entries(ELEMENT_NAMES.byName).filter(([n]) => !/^(?:ALUMINIUM|SULPHUR|CAESIUM)$/.test(n)).map(([n, sym]) => [sym, n.slice(0, 5)]));
  // An isotope with a space for its hyphen: "Cl 37" for "Cl-37". The number
  // is at least the element's own, so "N-2" is still N minus 2.
  const ELEMENT_ORDER = Object.keys(ELEMENT_NAMES.bySym).concat('RF DB SG BH HS MT DS RG CN NH FL MC LV TS OG'.split(' '));
  function isotopeSpaced(t) {
    if (/[=+×*/^()]/.test(t)) return t;
    return t.replace(/(^|[^A-Za-z])([A-Z][a-z]?)-(\d{1,3})(?![\dA-Za-z.])/g, (m, b, sym, n) => {
      const z = ELEMENT_ORDER.indexOf(sym.toUpperCase()) + 1;
      return z && +n >= (z === 1 ? 1 : z + 1) && +n <= 3 * z + 3 ? `${b}${sym} ${n}` : m;
    });
  }
  function isotopeOf(raw) {
    const s = String(raw == null ? '' : raw).trim().replace(/\s+(?:isotope|nucleus|atom)s?$/i, '');
    let m;
    const sym = (x) => (ELEMENT_NAMES.bySym[x.toUpperCase()] && (x.length === 1 || /^[A-Z][a-z]$/.test(x)) ? ELEMENT_NAMES.bySym[x.toUpperCase()] : null);
    if ((m = s.match(/^\^?\(?(\d{1,3})\)?\s*([A-Za-z]{1,2})$/))) { const e = sym(m[2]); return e && { e, a: +m[1] }; }
    if ((m = s.match(/^([A-Za-z]{1,2})\s*-?\s*(\d{1,3})$/))) { const e = sym(m[1]); return e && { e, a: +m[2] }; }
    if ((m = s.match(/^([A-Za-z]{3,})\s*-?\s*(\d{1,3})$/))) { const e = ELEMENT_NAMES.byName[m[1].toUpperCase()]; return e && { e, a: +m[2] }; }
    return null;
  }
  function sameIsotope(typed, key) {
    const k = isotopeOf(key);
    // the key must read as an isotope ("^(14)C", "C-14", "CARBON-14"), not
    // as a formula ("C14", "N2")
    if (!k || !/^\s*\^|-\s*\d|^[A-Za-z]{3,}/.test(String(key))) return false;
    const t = isotopeOf(typed);
    return !!t && t.e === k.e && t.a === k.a;
  }

  // ---- Round 3: answers whose capital letters are the answer ----
  // The grader compares in capitals, which is right for words but not for
  // genotypes ("Aa" isn't "AA"), chemical symbols and formulas ("Co" isn't
  // "CO", "Hf" isn't "HF") or a milli/mega prefix ("10 mW" isn't "10 MW").
  // Where the typed answer's capitals say something else, or could, it's
  // marked wrong but Close: a player who meant it claims it with "I was
  // right", and in Multiplayer a doubtful answer never ends the question.
  const GENETICS_RE = /\b(?:genotypes?|alleles?|homozygous|heterozygous|dominant|recessive|punnett|offspring|progeny|crossed|a cross|test ?cross|dihybrid|monohybrid|x-linked|sex-linked|carriers?|hardy-weinberg)\b/i;
  function letterTokens(s) {
    return String(s).replace(/[\^_()[\]{}]/g, '').split(/[\s,;/&]+|\band\b|\bor\b/i).map((x) => x.trim()).filter(Boolean);
  }
  // Every token a gene pair or a run of them ("Aa", "BbCc", "XHXh", "ii").
  function genotypeKey(key, questionText) {
    if (!GENETICS_RE.test(questionText || '')) return null;
    const toks = letterTokens(key);
    if (!toks.length || !toks.every((t) => /^[A-Za-z]{2,8}$/.test(t))) return null;
    if (!toks.every((t) => /[a-z]/.test(t) || /^([A-Z])\1+$/.test(t) || /^X[A-Z]?X[A-Z]?$|^X[A-Z]?Y$/i.test(t))) return null;
    // a gene is two of one letter ("Aa", "BbCc", "Bbee", "ii"), or X-linked:
    // "None", "Malate" or "Biotin" on a genetics question is a word
    const genes = (t) => t.length % 2 === 0 && /^(?:([A-Za-z])(?=[A-Za-z]))/.test(t)
      && [...t.matchAll(/(.)(.)/g)].every((m) => m[1].toUpperCase() === m[2].toUpperCase());
    if (!toks.every((t) => genes(t) || /^X[A-Z]?X[A-Z]?$|^X[A-Z]?Y$/i.test(t))) return null;
    return toks;
  }
  function geneCanon(x) {
    return [...x].sort((p, q) => (p.toUpperCase() === q.toUpperCase() ? (p < q ? -1 : p > q ? 1 : 0) : p.toUpperCase() < q.toUpperCase() ? -1 : 1)).join('');
  }
  // The same genotype with its genes or letters in another order: "BbAa"
  // or "aABb" for "AaBb" (the capitals must match).
  function sameGenotype(typed, key, questionText) {
    const k = genotypeKey(key, questionText);
    if (!k) return false;
    const t = letterTokens(typed);
    return t.length === k.length && t.map(geneCanon).sort().join(' ') === k.map(geneCanon).sort().join(' ');
  }
  function genotypeCaseConflict(typed, key, questionText) {
    const k = genotypeKey(key, questionText);
    if (!k) return false;
    const t = letterTokens(typed);
    if (t.length !== k.length) return false;
    const up = (a) => a.map((x) => x.toUpperCase()).sort().join(' ');
    if (up(t) !== up(k)) return false;
    // a gene's letters in either order ("aA" is "Aa", "bBee" is "Bbee")
    return t.map(geneCanon).sort().join(' ') !== k.map(geneCanon).sort().join(' ');
  }
  // A key that is one chemical symbol or formula, written with real symbols.
  const SYMBOL_RE = new RegExp('^' + ELEMENT_SYMBOL + '$');
  function formulaKey(key) {
    // (a word in capitals, "W BOSON", isn't a formula however its letters read)
    if (!/[a-z]/.test(String(key)) && String(key).split(/\s+/).some((w) => /^[A-Z]{4,}$/.test(w))) return null;
    // a packet's "SI O2": a two-capital symbol set apart before the next
    // symbol is that symbol
    key = String(key).replace(/\b([A-Z])([A-Z])\s+(?=[A-Z])/g, (m, a, b) => (SYMBOL_RE.test(a + b.toLowerCase()) ? a + b.toLowerCase() : m));
    const k = String(key).trim().replace(/\^\(?\d*[+\-−]\)?$/, '').replace(/[\s^_]/g, '');
    if (!/^[A-Z]/.test(k) || !FORMULA_ITEM_RE.test(k)) return null;
    // something case can change: a two-letter symbol, or two capitals in a row
    return /[A-Z][a-z]|[A-Z][A-Z]/.test(k) ? k : null;
  }
  // The ways a run of letters can be read as element symbols, any case.
  function symbolReadings(letters, limit) {
    const out = [];
    (function walk(i, acc) {
      if (out.length > limit) return;
      if (i === letters.length) { out.push(acc); return; }
      const one = letters[i].toUpperCase();
      if (SYMBOL_RE.test(one)) walk(i + 1, acc + one);
      if (i + 1 < letters.length) {
        const two = letters[i].toUpperCase() + letters[i + 1].toLowerCase();
        if (SYMBOL_RE.test(two)) walk(i + 2, acc + two);
      }
    })(0, '');
    return out;
  }
  function formulaCaseConflict(typed, key, questionText) {
    // ("No" answers a yes-or-no question unless the question is about nobelium)
    if (/^\s*no\s*$/i.test(key) && !/nobelium|symbol/i.test(questionText || '')) return false;
    const k = formulaKey(key);
    if (!k) return false;
    const t = String(typed).trim().replace(/\^\(?\d*[+\-−]\)?$/, '').replace(/[\s^_]/g, '');
    if (t.toUpperCase() !== k.toUpperCase() || t === k) return false;
    if (k === k.toUpperCase()) {
      // A key in capitals only (as many packets print them: "SI O2", "CO")
      // says nothing about case. Typed in one case, it's fine; typed with
      // capitals on purpose, it clashes when it names an element (a
      // two-letter symbol) the question doesn't: "Co" for CO on a carbon
      // monoxide question.
      if (t === t.toLowerCase() || t === t.toUpperCase()) return false;
      const named = normalize(questionText || '');
      const pairs = t.match(/[A-Z][a-z]/g) || [];
      if (pairs.some((sym) => !SYMBOL_RE.test(sym))) return false; // not a formula as typed
      return pairs.some((sym) => {
        const name = ELEMENT_SYMBOL_NAMES[sym];
        return !name || !new RegExp('\\b' + name).test(named);
      });
    }
    // Typed in one case only: fine unless it's really ambiguous. Each run
    // of letters must be readable as the key's symbols, and the only
    // ambiguity that counts is a two-letter formula that is both one
    // element and a real two-element molecule ("co": Co or CO, "hf": Hf or
    // HF). "caco3", "pb", "sio2", "nahco3" can only mean the key.
    if (t === t.toLowerCase() || t === t.toUpperCase()) {
      const runs = t.split(/[\d()[\]]+/).filter(Boolean);
      const keyRuns = k.split(/[\d()[\]]+/).filter(Boolean);
      if (runs.length !== keyRuns.length || !runs.every((r, i) => symbolReadings(r, 50).includes(keyRuns[i]))) return true;
      return /^[A-Za-z]{2}$/.test(t) && AMBIGUOUS_PAIRS.has(t.toUpperCase());
    }
    return true; // capitals typed on purpose, and different
  }
  // Two letters that are both an element and a molecule people ask about:
  // only these make a one-case formula ambiguous.
  const AMBIGUOUS_PAIRS = new Set(['CO', 'HF', 'NO', 'CS', 'CN', 'PO', 'HS', 'HO']);
  // "10 mW" for "10 MW": a milli/mega (or other case-told) prefix flipped.
  // (Not used in grading since November 22, 2026: players type units in any
  // case, so milli and mega aren't told apart by case.)
  const PREFIX_UNIT_RE = /(\d)\s*([mM])(W|V|A|Hz|J|Pa|eV|g|s|m|pc|L|bps|Ω|ohms?)\b/;
  function prefixCaseConflict(typed, key) {
    const k = String(key).match(PREFIX_UNIT_RE);
    if (!k) return false;
    const t = String(typed).replace(/\bmega\s*/gi, 'M').replace(/\bmilli\s*/gi, 'm').match(/(\d)\s*([mM])([A-Za-zΩ]+)\b/);
    if (!t || t[3].toUpperCase().replace(/S$/, '') !== k[3].toUpperCase().replace(/S$/, '')) return false;
    // a unit like L, g or s has no mega in use: "50 ML" is a typo for mL, but
    // capitals can't be trusted either way, so it's Close
    return t[2] !== k[2];
  }
  function caseConflict(typed, keys, questionText) {
    return keys.some((k) => genotypeCaseConflict(typed, k, questionText) || formulaCaseConflict(typed, k, questionText));
  }

  // ---- Electron configurations ----
  // "[Ar] 4s^1 3d^5" for "1s^2 2s^2 2p^6 3s^2 3p^6 4s^1 3d^5", the orbitals
  // in any order; but where the question asks for the full configuration,
  // the noble-gas shorthand is Close.
  const NOBLE_CORE = { HE: '1s2', NE: '1s2 2s2 2p6', AR: '1s2 2s2 2p6 3s2 3p6', KR: '1s2 2s2 2p6 3s2 3p6 4s2 3d10 4p6',
    XE: '1s2 2s2 2p6 3s2 3p6 4s2 3d10 4p6 5s2 4d10 5p6', RN: '1s2 2s2 2p6 3s2 3p6 4s2 3d10 4p6 5s2 4d10 5p6 6s2 4f14 5d10 6p6' };
  function configOf(raw) {
    let s = String(raw == null ? '' : raw).replace(/[\^()]/g, '').replace(/,/g, ' ').trim();
    let shorthand = false;
    s = s.replace(/\[\s*(He|Ne|Ar|Kr|Xe|Rn)\s*\]/i, (m, g) => { shorthand = true; return ' ' + NOBLE_CORE[g.toUpperCase()] + ' '; });
    const toks = s.split(/\s+/).filter(Boolean);
    if (!toks.length) return null;
    const map = {};
    for (const t of toks) {
      const m = t.match(/^([1-7])([spdf])(\d{1,2})$/i);
      if (!m) return null;
      const orb = m[1] + m[2].toLowerCase();
      if (map[orb]) return null;
      map[orb] = +m[3];
    }
    return { key: Object.keys(map).sort().map((o) => o + map[o]).join(' '), shorthand };
  }
  const FULL_CONFIG_RE = /\b(?:full|complete|entire|unabbreviated|long[- ]hand|without (?:using )?(?:the )?(?:noble|shorthand|abbreviat))/i;
  // 'exact', 'close' or null
  function sameElectronConfig(typed, key, questionText) {
    const k = configOf(key), t = configOf(typed);
    if (!k || !t || k.key !== t.key) return null;
    return t.shorthand && FULL_CONFIG_RE.test(questionText || '') ? 'close' : 'exact';
  }

  // ---- Small whole-answer equivalences ----
  // True/false questions take T or F; a yes/no question Y or N.
  function sameTrueFalse(typed, key, questionText) {
    const t = String(typed).trim().toUpperCase().replace(/[.!]$/, '');
    const k = String(key).trim().toUpperCase();
    if (/^(TRUE|FALSE)$/.test(k) && /\btrue or false\b/i.test(questionText || '')) return t === k[0];
    // (NO is also nitric oxide, and NONE; "N" was right for those until
    // December 30, 2026)
    if (/^(YES|NO)$/.test(k)) return t === k[0] && !/\b(?:what|which|name|identify|how|who)\b/i.test(String(questionText || '').split(/[.;]\s+/).pop());
    return false;
  }
  // A ratio as "a to b", "a/b" or "a : b" when the question asks for a ratio.
  function ratioOf(s) {
    const m = String(s).trim().match(/^(\d+(?:\.\d+)?)\s*(?::|\/|\bto\b)\s*(\d+(?:\.\d+)?)$/i);
    return m ? [m[1], m[2]] : null;
  }
  function sameRatio(typed, key, questionText) {
    if (!/\b(?:ratios?|odds|proportion)\b/i.test(questionText || '') || !/:/.test(String(key))) return false;
    const k = ratioOf(key), t = ratioOf(typed);
    return !!(k && t && k[0] === t[0] && k[1] === t[1]);
  }
  // "1st", "1", "first order" for a key of "FIRST" or "FIRST ORDER".
  const ORDINAL_NUM = { FIRST: 1, SECOND: 2, THIRD: 3, FOURTH: 4, FIFTH: 5, SIXTH: 6, SEVENTH: 7, EIGHTH: 8, NINTH: 9, TENTH: 10, ZEROTH: 0 };
  function ordinalOf(s) {
    const m = normalize(s).match(/^(?:(\d+)(?:ST|ND|RD|TH)?|(FIRST|SECOND|THIRD|FOURTH|FIFTH|SIXTH|SEVENTH|EIGHTH|NINTH|TENTH|ZEROTH))(?: (ORDER|DEGREE|GENERATION|CLASS|TROPHIC LEVEL|LAW))?$/);
    if (!m) return null;
    return { n: m[1] != null ? +m[1] : ORDINAL_NUM[m[2]], word: m[3] || '' };
  }
  const ORDINAL_SUFFIX = (n) => n + ([, 'ST', 'ND', 'RD'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'TH');
  function ordinalWords(s) {
    return normalize(s).replace(/\b(FIRST|SECOND|THIRD|FOURTH|FIFTH|SIXTH|SEVENTH|EIGHTH|NINTH|TENTH)\b/g, (m) => ORDINAL_SUFFIX(ORDINAL_NUM[m]));
  }
  function sameOrdinal(typed, key) {
    // "Newton's 2nd law" for "NEWTON'S SECOND LAW"
    if (!/[+\-−–]/.test(String(typed) + key) && /\d(?:ST|ND|RD|TH)\b|\b(?:FIRST|SECOND|THIRD|FOURTH|FIFTH|SIXTH|SEVENTH|EIGHTH|NINTH|TENTH)\b/i.test(typed + ' ' + key)
      && normalize(typed) !== normalize(key) && ordinalWords(typed) === ordinalWords(key)) return true;
    // the key has to be an ordinal ("THIRD", "3RD ORDER"), not a number, and
    // neither side signed ("-3" is not "third")
    if (!/\d(?:st|nd|rd|th)\b|\b(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|zeroth)\b/i.test(String(key))) return false;
    if (/[+\-−–]|\b(?:negative|minus|positive|plus)\b/i.test(String(typed) + ' ' + key)) return false;
    const k = ordinalOf(key), t = ordinalOf(typed);
    if (!k || !t || k.n !== t.n) return false;
    // a bare ordinal key ("THIRD") or one with its word: the word may be left out
    // "first order" for FIRST and "first" for FIRST ORDER; any other word must match
    return t.word === k.word || (!t.word && (!k.word || /^(?:ORDER|DEGREE)$/.test(k.word))) || (!k.word && /^(?:ORDER|DEGREE)$/.test(t.word));
  }
  // A hyphenated key typed as one word: "nonpolar", "xray", "lightyear".
  // An en dash is a hyphen too, and an accent or a curly apostrophe changes
  // nothing: "herbigharo objects", "debyehuckel theory" (wrong until
  // December 31, 2026).
  function sameJoined(typed, key) {
    const plain = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[øØ]/g, 'o').replace(/[’‘]/g, "'").replace(/[‐‑–]/g, '-').replace(/\//g, ' ').replace(/^["“](.*)["”]$/, '$1').trim();
    const k = plain(key), t = plain(typed);
    if (!/[A-Za-z]-[A-Za-z]/.test(k) || !/^[A-Za-z' -]+$/.test(k) || !/^[A-Za-z' -]+$/.test(t)) return false;
    // (a minus sign in front isn't a hyphen, nor the one in "xy–yz")
    if (!/[A-Za-z]{3}/.test(k)) return false;
    if (/^-/.test(k) !== /^-/.test(t)) return false;
    const j = (s) => normalize(s.replace(/([A-Za-z])-(?=[A-Za-z])/g, '$1')).replace(/[ ']/g, '');
    return j(k).length >= 4 && j(t) === j(k);
  }
  // Standard abbreviations, either way round: "DNA" for "DEOXYRIBONUCLEIC
  // ACID" and the reverse.
  const STANDARD_ABBREVIATIONS = {
    DNA: 'DEOXYRIBONUCLEIC ACID', RNA: 'RIBONUCLEIC ACID', MRNA: 'MESSENGER RNA', TRNA: 'TRANSFER RNA', RRNA: 'RIBOSOMAL RNA',
    ATP: 'ADENOSINE TRIPHOSPHATE', ADP: 'ADENOSINE DIPHOSPHATE', AMP: 'ADENOSINE MONOPHOSPHATE', GTP: 'GUANOSINE TRIPHOSPHATE',
    CAMP: 'CYCLIC AMP', NAD: 'NICOTINAMIDE ADENINE DINUCLEOTIDE', FAD: 'FLAVIN ADENINE DINUCLEOTIDE',
    PCR: 'POLYMERASE CHAIN REACTION', CNS: 'CENTRAL NERVOUS SYSTEM', PNS: 'PERIPHERAL NERVOUS SYSTEM',
    HIV: 'HUMAN IMMUNODEFICIENCY VIRUS', LDL: 'LOW DENSITY LIPOPROTEIN', HDL: 'HIGH DENSITY LIPOPROTEIN',
    MRI: 'MAGNETIC RESONANCE IMAGING', NMR: 'NUCLEAR MAGNETIC RESONANCE', EEG: 'ELECTROENCEPHALOGRAM', ECG: 'ELECTROCARDIOGRAM', EKG: 'ELECTROCARDIOGRAM',
    LED: 'LIGHT EMITTING DIODE', CFC: 'CHLOROFLUOROCARBON', CFCS: 'CHLOROFLUOROCARBONS', HFC: 'HYDROFLUOROCARBON', HFCS: 'HYDROFLUOROCARBONS',
    GMO: 'GENETICALLY MODIFIED ORGANISM', UV: 'ULTRAVIOLET', CPU: 'CENTRAL PROCESSING UNIT', RAM: 'RANDOM ACCESS MEMORY', ROM: 'READ ONLY MEMORY',
    LCD: 'LIQUID CRYSTAL DISPLAY', STP: 'STANDARD TEMPERATURE AND PRESSURE', VSEPR: 'VALENCE SHELL ELECTRON PAIR REPULSION',
    ADH: 'ANTIDIURETIC HORMONE', FSH: 'FOLLICLE STIMULATING HORMONE', LH: 'LUTEINIZING HORMONE', TSH: 'THYROID STIMULATING HORMONE',
    ACTH: 'ADRENOCORTICOTROPIC HORMONE', HGH: 'HUMAN GROWTH HORMONE', CMB: 'COSMIC MICROWAVE BACKGROUND', CMBR: 'COSMIC MICROWAVE BACKGROUND RADIATION',
    AGN: 'ACTIVE GALACTIC NUCLEUS', GPS: 'GLOBAL POSITIONING SYSTEM', EMF: 'ELECTROMOTIVE FORCE', SONAR: 'SOUND NAVIGATION AND RANGING',
    LASER: 'LIGHT AMPLIFICATION BY STIMULATED EMISSION OF RADIATION', SNP: 'SINGLE NUCLEOTIDE POLYMORPHISM', MHC: 'MAJOR HISTOCOMPATIBILITY COMPLEX',
    SA: 'SINOATRIAL', AV: 'ATRIOVENTRICULAR', PKU: 'PHENYLKETONURIA', ALS: 'AMYOTROPHIC LATERAL SCLEROSIS',
    ACH: 'ACETYLCHOLINE', IR: 'INFRARED', GABA: 'GAMMA AMINOBUTYRIC ACID', CSF: 'CEREBROSPINAL FLUID', ECM: 'EXTRACELLULAR MATRIX',
    ETC: 'ELECTRON TRANSPORT CHAIN', GFP: 'GREEN FLUORESCENT PROTEIN', RBC: 'RED BLOOD CELL', RBCS: 'RED BLOOD CELLS', WBC: 'WHITE BLOOD CELL',
    WBCS: 'WHITE BLOOD CELLS', PEP: 'PHOSPHOENOLPYRUVATE', ROS: 'REACTIVE OXYGEN SPECIES', BMR: 'BASAL METABOLIC RATE',
    CAM: 'CRASSULACEAN ACID METABOLISM', ELISA: 'ENZYME LINKED IMMUNOSORBENT ASSAY', ITCZ: 'INTERTROPICAL CONVERGENCE ZONE',
    ENSO: 'EL NINO SOUTHERN OSCILLATION', ISM: 'INTERSTELLAR MEDIUM', JWST: 'JAMES WEBB SPACE TELESCOPE', HST: 'HUBBLE SPACE TELESCOPE',
    LHC: 'LARGE HADRON COLLIDER', QED: 'QUANTUM ELECTRODYNAMICS', QCD: 'QUANTUM CHROMODYNAMICS', BEC: 'BOSE EINSTEIN CONDENSATE',
    SHM: 'SIMPLE HARMONIC MOTION', AC: 'ALTERNATING CURRENT', DC: 'DIRECT CURRENT', TNT: 'TRINITROTOLUENE', PVC: 'POLYVINYL CHLORIDE',
    THF: 'TETRAHYDROFURAN', DMSO: 'DIMETHYL SULFOXIDE', BOD: 'BIOCHEMICAL OXYGEN DEMAND', APC: 'ANTIGEN PRESENTING CELL',
    SEM: 'SCANNING ELECTRON MICROSCOPE', TEM: 'TRANSMISSION ELECTRON MICROSCOPE', BAO: 'BARYON ACOUSTIC OSCILLATIONS',
    RFID: 'RADIO FREQUENCY IDENTIFICATION', FISH: 'FLUORESCENCE IN SITU HYBRIDIZATION', IVF: 'IN VITRO FERTILIZATION',
    TCA: 'TRICARBOXYLIC ACID', SSRI: 'SELECTIVE SEROTONIN REUPTAKE INHIBITOR', GERD: 'GASTROESOPHAGEAL REFLUX DISEASE',
    BIF: 'BANDED IRON FORMATION', BIFS: 'BANDED IRON FORMATIONS',
    // December 1, 2026: the abbreviations the bank's own keys and accepts
    // pair with a full name, where they mean one thing only (not CCD, CRT,
    // DFT, MS, RGB, PET; not a word or a formula like TOE, FAME, NO).
    FAP: 'FIXED ACTION PATTERN', LHB: 'LATE HEAVY BOMBARDMENT', CLT: 'CENTRAL LIMIT THEOREM', CME: 'CORONAL MASS EJECTION', CMES: 'CORONAL MASS EJECTIONS',
    MOF: 'METAL ORGANIC FRAMEWORK', MOFS: 'METAL ORGANIC FRAMEWORKS', KIE: 'KINETIC ISOTOPE EFFECT', ZPE: 'ZERO POINT ENERGY',
    STR: 'SHORT TANDEM REPEAT', STRS: 'SHORT TANDEM REPEATS', NER: 'NUCLEOTIDE EXCISION REPAIR', PPP: 'PENTOSE PHOSPHATE PATHWAY',
    FRET: 'FORSTER RESONANCE ENERGY TRANSFER', ZAMS: 'ZERO AGE MAIN SEQUENCE', CFT: 'CRYSTAL FIELD THEORY', LFT: 'LIGAND FIELD THEORY',
    ENS: 'ENTERIC NERVOUS SYSTEM', QGP: 'QUARK GLUON PLASMA', TIR: 'TOTAL INTERNAL REFLECTION', OTEC: 'OCEAN THERMAL ENERGY CONVERSION',
    BTU: 'BRITISH THERMAL UNIT', AMOC: 'ATLANTIC MERIDIONAL OVERTURNING CIRCULATION', WIMP: 'WEAKLY INTERACTING MASSIVE PARTICLE',
    WIMPS: 'WEAKLY INTERACTING MASSIVE PARTICLES', SUSY: 'SUPERSYMMETRY', DNE: 'DOES NOT EXIST', ACC: 'ANTARCTIC CIRCUMPOLAR CURRENT',
    MJO: 'MADDEN JULIAN OSCILLATION', LVZ: 'LOW VELOCITY ZONE', NOE: 'NUCLEAR OVERHAUSER EFFECT', IAA: 'INDOLEACETIC ACID',
    EFE: 'EINSTEIN FIELD EQUATIONS', LCAO: 'LINEAR COMBINATION OF ATOMIC ORBITALS', MOSFET: 'METAL OXIDE SEMICONDUCTOR FIELD EFFECT TRANSISTOR',
    GRB: 'GAMMA RAY BURST', GRBS: 'GAMMA RAY BURSTS', LCL: 'LIFTING CONDENSATION LEVEL', HCG: 'HUMAN CHORIONIC GONADOTROPIN',
    PKC: 'PROTEIN KINASE C', SGR: 'SOFT GAMMA REPEATER', CCN: 'CLOUD CONDENSATION NUCLEI', TLR: 'TOLL LIKE RECEPTOR', TLRS: 'TOLL LIKE RECEPTORS',
    FCC: 'FACE CENTERED CUBIC', HDR: 'HOMOLOGY DIRECTED REPAIR', ITER: 'INTERNATIONAL THERMONUCLEAR EXPERIMENTAL REACTOR',
    TLC: 'THIN LAYER CHROMATOGRAPHY', ROMP: 'RING OPENING METATHESIS POLYMERIZATION', ISCO: 'INNERMOST STABLE CIRCULAR ORBIT',
    MVT: 'MEAN VALUE THEOREM', IVT: 'INTERMEDIATE VALUE THEOREM', HWE: 'HARDY WEINBERG EQUILIBRIUM', FFT: 'FAST FOURIER TRANSFORM',
    CNN: 'CONVOLUTIONAL NEURAL NETWORK', GNN: 'GRAPH NEURAL NETWORK', LMC: 'LARGE MAGELLANIC CLOUD', SMC: 'SMALL MAGELLANIC CLOUD',
    PGF: 'PRESSURE GRADIENT FORCE', CDK: 'CYCLIN DEPENDENT KINASE', CDKS: 'CYCLIN DEPENDENT KINASES', BFS: 'BREADTH FIRST SEARCH',
    DFS: 'DEPTH FIRST SEARCH', RTG: 'RADIOISOTOPE THERMOELECTRIC GENERATOR', LBV: 'LUMINOUS BLUE VARIABLE', LBVS: 'LUMINOUS BLUE VARIABLES',
    MLE: 'MAXIMUM LIKELIHOOD ESTIMATION', HSC: 'HEMATOPOIETIC STEM CELL', HSCS: 'HEMATOPOIETIC STEM CELLS', PDO: 'PACIFIC DECADAL OSCILLATION',
    ZOA: 'ZONE OF AVOIDANCE', ANP: 'ATRIAL NATRIURETIC PEPTIDE', TPI: 'TRIOSE PHOSPHATE ISOMERASE', BBB: 'BLOOD BRAIN BARRIER',
    LGN: 'LATERAL GENICULATE NUCLEUS', GWAS: 'GENOME WIDE ASSOCIATION STUDY', VEI: 'VOLCANIC EXPLOSIVITY INDEX',
    PSC: 'POLAR STRATOSPHERIC CLOUD', PSCS: 'POLAR STRATOSPHERIC CLOUDS', SSW: 'SUDDEN STRATOSPHERIC WARMING', SIDS: 'SUDDEN INFANT DEATH SYNDROME',
    EPA: 'ENVIRONMENTAL PROTECTION AGENCY', BWR: 'BOILING WATER REACTOR', PWR: 'PRESSURIZED WATER REACTOR', AGB: 'ASYMPTOTIC GIANT BRANCH',
    SZE: 'SUNYAEV ZELDOVICH EFFECT', RAAS: 'RENIN ANGIOTENSIN ALDOSTERONE SYSTEM', PFO: 'PATENT FORAMEN OVALE', SDS: 'SODIUM DODECYL SULFATE',
    MSH: 'MELANOCYTE STIMULATING HORMONE', UHI: 'URBAN HEAT ISLAND', STM: 'SCANNING TUNNELING MICROSCOPE', DVM: 'DIEL VERTICAL MIGRATION',
    OMZ: 'OXYGEN MINIMUM ZONE', ADCP: 'ACOUSTIC DOPPLER CURRENT PROFILER', GBR: 'GREAT BARRIER REEF',
    CMOS: 'COMPLEMENTARY METAL OXIDE SEMICONDUCTOR', LAI: 'LEAF AREA INDEX', CSP: 'CONCENTRATED SOLAR POWER',
    CRISPR: 'CLUSTERED REGULARLY INTERSPACED SHORT PALINDROMIC REPEATS', VZV: 'VARICELLA ZOSTER VIRUS', PCA: 'PRINCIPAL COMPONENT ANALYSIS',
    DRAM: 'DYNAMIC RANDOM ACCESS MEMORY', ICF: 'INERTIAL CONFINEMENT FUSION', RTK: 'RECEPTOR TYROSINE KINASE', RTKS: 'RECEPTOR TYROSINE KINASES',
    EGF: 'EPIDERMAL GROWTH FACTOR', LUCA: 'LAST UNIVERSAL COMMON ANCESTOR', HAB: 'HARMFUL ALGAL BLOOM', HABS: 'HARMFUL ALGAL BLOOMS',
    SEMF: 'SEMI EMPIRICAL MASS FORMULA', EBV: 'EPSTEIN BARR VIRUS', LTP: 'LONG TERM POTENTIATION', KHI: 'KELVIN HELMHOLTZ INSTABILITY',
    OEC: 'OXYGEN EVOLVING COMPLEX', WHIM: 'WARM HOT INTERGALACTIC MEDIUM', RFLP: 'RESTRICTION FRAGMENT LENGTH POLYMORPHISM',
    NLS: 'NUCLEAR LOCALIZATION SIGNAL', NPP: 'NET PRIMARY PRODUCTIVITY', SLE: 'SYSTEMIC LUPUS ERYTHEMATOSUS', REM: 'RAPID EYE MOVEMENT',
    GPCR: 'G PROTEIN COUPLED RECEPTOR', GPCRS: 'G PROTEIN COUPLED RECEPTORS', GAN: 'GENERATIVE ADVERSARIAL NETWORK',
    TST: 'TRANSITION STATE THEORY', SRP: 'SIGNAL RECOGNITION PARTICLE', GPU: 'GRAPHICS PROCESSING UNIT', CML: 'CHRONIC MYELOGENOUS LEUKEMIA',
    NIF: 'NATIONAL IGNITION FACILITY', CEC: 'CATION EXCHANGE CAPACITY', PEM: 'PROTON EXCHANGE MEMBRANE', QDS: 'QUANTUM DOTS',
    ANF: 'ATRIAL NATRIURETIC FACTOR',
  };
  // Two names for one thing that the abbreviations treat as one.
  const ABBR_SAME_NAME = [
    [/\bCOSMIC MICROWAVE BACKGROUND RADIATION\b/g, 'COSMIC MICROWAVE BACKGROUND'],
    [/\bFLUORESCENCE RESONANCE ENERGY TRANSFER\b/g, 'FORSTER RESONANCE ENERGY TRANSFER'],
    [/\bINDOLE ACETIC ACID\b/g, 'INDOLEACETIC ACID'],
  ];
  const ABBR_TEST = new RegExp('\\b(?:' + Object.keys(STANDARD_ABBREVIATIONS).join('|') + ')\\b');
  const ABBR_EXPAND_RE = new RegExp('\\b(?:' + Object.keys(STANDARD_ABBREVIATIONS).join('|') + ')\\b', 'g');
  const ABBR_FULL = Object.entries(STANDARD_ABBREVIATIONS).sort((a, b) => b[1].length - a[1].length);
  function abbrCanon(s) {
    let n = normalize(String(s).replace(/-/g, ' ')).replace(ABBR_EXPAND_RE, (m) => STANDARD_ABBREVIATIONS[m]);
    // the short form of an expansion inside a longer one ("MESSENGER RNA")
    n = n.replace(ABBR_EXPAND_RE, (m) => STANDARD_ABBREVIATIONS[m]);
    for (const [re, to] of ABBR_SAME_NAME) n = n.replace(re, to);
    return n;
  }
  function sameAbbreviation(typed, key, question) {
    // only when one side has an abbreviation in it, and neither is math
    if (!ABBR_TEST.test(normalize(typed) + ' ' + normalize(key)) || /[\d=<>+*/^]/.test(String(typed) + key)) return false;
    const a = abbrCanon(typed), b = abbrCanon(key);
    if (a === b) return true;
    // Items asked for in an order are compared each in its place (until
    // December 22, 2026 a ranking with "ATP" or "LED" in it took any order).
    const parts = answerParts(key);
    const items = parts || listItems(key);
    if (question && items && (parts ? partsAreOrdered(question, parts, (question.answer && question.answer.notes) || []) : listIsOrdered(question))) {
      const same = (x, y) => abbrCanon(x) === abbrCanon(y) || lenientWordMatch(abbrCanon(x), abbrCanon(y)) === 'exact';
      return separatorCuts(String(typed), items.length, true).some((segs) => segs.every((x, i) => same(x, items[i])));
    }
    return lenientWordMatch(a, b) === 'exact';
  }
  // An element's symbol for its name, when the key is the element; the
  // name for the symbol, unless the question asks for the symbol (then Close).
  function elementSymbolName(typed, key, questionText) {
    const t = String(typed).trim(), k = String(key).trim().replace(/\s+element$/i, '');
    const kName = ELEMENT_NAMES.byName[k.toUpperCase()];
    if (kName) {
      const sym = ELEMENT_NAMES.bySym[t.toUpperCase()];
      // a symbol typed with its own capitals, or in one case when it's 2 letters
      if (sym === kName && (t === sym || (t.length === 2 && (t === t.toUpperCase() || t === t.toLowerCase())) || (t.length === 1 && /^[a-z]$/i.test(t)))) return 'exact';
      return null;
    }
    const kSym = /^[A-Z][a-z]?$/.test(k) ? ELEMENT_NAMES.bySym[k.toUpperCase()] : null;
    if (kSym && ELEMENT_NAMES.byName[t.toUpperCase()] === kSym) return /\bsymbol\b/i.test(questionText || '') ? 'close' : 'exact';
    return null;
  }

  // ---- The same answer written another way ----
  // Run after every other check has failed, on short answers only.

  // Math that's equal in value: "pi^2/6" or "pi*pi/6" for "π^2/6", "sqrt3/2"
  // for "√3/2", "e^7 sqrt(pi)" for "e^7 √π", "1.4x - 5.2" for "(7/5)x −
  // 26/5", "(12+5i)/13" for "12/13 + (5/13)i", "I/(pt)" for "r = I/(pt)".
  // Both sides are evaluated at the same random points (i and every letter
  // a variable, π and e constants) and must agree everywhere, including
  // where neither is defined. Guards, so equal value isn't enough to pass:
  //  - the typed answer may not use more numbers and letters than the key,
  //    so working the question out ("692 - 312" for 380, "(x+1)^2" for
  //    x^2 + 2x + 1) never passes for its result;
  //  - a question that asks for a form (expand, factor, simplify, simplest,
  //    lowest terms, rationalize, complete the square) is left to the
  //    form-by-form checks above;
  //  - plain numbers, and expressions of plain numbers with nothing
  //    irrational in them, are left to the existing rules (unreduced
  //    fractions and dropped significant figures stay wrong);
  //  - a fraction of two whole numbers must be in lowest terms.
  const SUPERSCRIPTS = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-', '⁺': '+' };
  const FUNC_NAMES = 'arcsin|arccos|arctan|sinh|cosh|tanh|sech|csch|coth|sin|cos|tan|sec|csc|cot|ln|log';
  // (a letter stuck to the name only when it's x, y, z, t or θ: "SINE" and
  // "LOGS" are words)
  const FUNC_ARG = '(?:\\d+(?:\\.\\d+)?(?![\\d.A-Za-z(^])|\\d*LETTER(?![A-Za-z0-9(^_])|\\d*LETTER(?=(?:' + FUNC_NAMES + ')))';
  const FUNC_ARG_RE = new RegExp('(' + FUNC_NAMES + ')(\\^\\(?-?\\d+\\)?)?'
    + '(?:\\s+(' + FUNC_ARG.replace(/LETTER/g, '[a-zθ]') + ')|(' + FUNC_ARG.replace(/LETTER/g, '[xyztθ]') + '))', 'gi');
  // (again until nothing changes, so the second of "sinxcosx" is seen once
  // the first has become "sin(x)")
  function funcArgs(text) {
    let prev = null, out = text;
    for (let k = 0; k < 6 && out !== prev; k++) {
      prev = out;
      out = out.replace(FUNC_ARG_RE, (m, f, pow, spaced, glued, at, str) => (/[A-Za-z]/.test(str[at - 1] || '') ? m : f + (pow || '') + '(' + (spaced || glued) + ')'));
    }
    return out;
  }
  function mathText(raw) {
    return String(raw == null ? '' : raw)
      .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/g, (m) => '^(' + [...m].map((c) => SUPERSCRIPTS[c]).join('') + ')')
      .replace(/\*\*/g, '^')
      .replace(/[πΠ]/g, ' pi ')
      // "2pir^2", "pie^4": pi written straight before a variable
      .replace(/(^|[^A-Za-z])pi(?=[a-z])/gi, '$1pi ')
      // "sqrt3", "sqrt 3", "sqrt(3)", "cbrt 2": a radical sign
      .replace(/\bsqrt\b\s*|sqrt(?=[\d(])/gi, '√').replace(/\bcbrt\b\s*|cbrt(?=[\d(])/gi, '∛')
      .replace(/\binfinity\b/gi, '∞')
      // a function's simple argument typed without brackets: "sin x" is
      // sin(x), "2 sin x cos x" is 2 sin(x) cos(x), "ln 2" is ln(2), "cos 5x"
      // is cos(5x), "sin^2 x" is sin^2(x) and "sinxcosx" is sin(x)cos(x)
      .replace(/[^]*/, funcArgs)
      // a letter with a number stuck to it is a subscripted symbol: "ε0",
      // "μ0", "H0", "v1" (not ε·0)
      .replace(/(^|[^A-Za-z_^])([A-Za-zα-ωΑ-Ω])(\d+)(?![A-Za-z0-9.])/g, (m, pre, l, d) => (/\d$/.test(pre) && /e/i.test(l) ? m : pre + l + '_' + d));
  }
  const FORM_ASKED_RE = /\b(?:expand|expanded|factor|factored|factorization|factorise|factorize|simplif\w*|simplest|lowest terms|rationaliz\w*|complete the square|distribute|multiply out|combine like)\b/i;
  const EVAL_CONSTANTS = { PI: Math.PI, E: Math.E };
  // Each letter of a run of letters is its own variable ("PT" is p·t),
  // except names (Greek letters, hbar) and subscripted symbols.
  function exprVars(sides) {
    const vars = new Set();
    const walk = (n) => {
      if (!n) return;
      if (n.t === 'leaf') {
        if (/^\d/.test(n.v) || n.v in EVAL_CONSTANTS) return;
        if (EXPR_NAMES.has(n.v) || n.v.includes('_')) vars.add(n.v);
        else [...n.v].forEach((c) => vars.add(c));
      } else { walk(n.a); walk(n.b); walk(n.x); }
    };
    sides.forEach(walk);
    return vars;
  }
  function leafCount(n) {
    if (!n) return 0;
    if (n.t === 'leaf') return /^\d/.test(n.v) || n.v in EVAL_CONSTANTS || EXPR_NAMES.has(n.v) || n.v.includes('_') ? 1 : n.v.length;
    // a power of 1/2 or 1/3 counts as its root sign, so "2^(1/3)" may stand
    // for "∛2"
    if (n.t === 'pow' && n.b.t === 'div' && n.b.a.t === 'leaf' && n.b.a.v === '1' && n.b.b.t === 'leaf' && /^[23]$/.test(n.b.b.v)) return leafCount(n.a);
    return leafCount(n.a) + leafCount(n.b) + leafCount(n.x);
  }
  function hasIrrational(n) {
    if (!n) return false;
    if (n.t === 'leaf') return !/^\d/.test(n.v);
    if (n.t === 'fn') return true;
    if (n.t === 'pow') {
      // a whole-number power (10^-14, x^3) is still rational
      const e = n.b && n.b.t === 'neg' ? n.b.x : n.b;
      if (!e || e.t !== 'leaf' || !/^\d+$/.test(e.v)) return true;
      return hasIrrational(n.a);
    }
    return hasIrrational(n.a) || hasIrrational(n.b) || hasIrrational(n.x);
  }
  function unreducedFraction(n) {
    if (!n) return false;
    if (n.t === 'div' && n.a.t === 'leaf' && n.b.t === 'leaf' && /^\d+$/.test(n.a.v) && /^\d+$/.test(n.b.v)) {
      return gcd(BigInt(n.a.v), BigInt(n.b.v)) !== 1n;
    }
    return unreducedFraction(n.a) || unreducedFraction(n.b) || unreducedFraction(n.x);
  }
  const FN_EVAL = {
    SIN: Math.sin, COS: Math.cos, TAN: Math.tan, SEC: (x) => 1 / Math.cos(x), CSC: (x) => 1 / Math.sin(x), COT: (x) => 1 / Math.tan(x),
    ARCSIN: Math.asin, ARCCOS: Math.acos, ARCTAN: Math.atan, SINH: Math.sinh, COSH: Math.cosh, TANH: Math.tanh,
    LN: Math.log, LOG: Math.log10, EXP: Math.exp, SQRT: Math.sqrt, CBRT: Math.cbrt, ABS: Math.abs,
  };
  function evalNode(n, env) {
    switch (n.t) {
      case 'leaf': {
        if (/^\d/.test(n.v)) return parseFloat(n.v);
        if (n.v in EVAL_CONSTANTS) return EVAL_CONSTANTS[n.v];
        if (EXPR_NAMES.has(n.v) || n.v.includes('_')) return env[n.v];
        return [...n.v].reduce((acc, c) => acc * env[c], 1);
      }
      case 'add': return evalNode(n.a, env) + evalNode(n.b, env);
      case 'sub': return evalNode(n.a, env) - evalNode(n.b, env);
      case 'mul': return evalNode(n.a, env) * evalNode(n.b, env);
      case 'div': return evalNode(n.a, env) / evalNode(n.b, env);
      case 'neg': return -evalNode(n.x, env);
      case 'pow': return Math.pow(evalNode(n.a, env), evalNode(n.b, env));
      case 'fn': return FN_EVAL[n.name] ? FN_EVAL[n.name](evalNode(n.x, env)) : NaN;
      default: return NaN;
    }
  }
  // A seeded generator, so a grade never changes from one try to the next.
  function seededRandom(seed) {
    let x = seed >>> 0 || 1;
    return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
  }
  // f and g (functions of env) agree wherever either is defined; with
  // `ratio`, g is a nonzero constant multiple of f (two equations).
  function sameValues(f, g, vars, ratio) {
    const rnd = seededRandom(0x5eed);
    let compared = 0, k = null, nonzero = false;
    for (let t = 0; t < 24; t++) {
      const env = {};
      vars.forEach((v) => { let x; do { x = (rnd() * 6 - 3); } while (Math.abs(x) < 0.3); env[v] = x; });
      const a = f(env), b = g(env);
      const okA = Number.isFinite(a), okB = Number.isFinite(b);
      if (okA !== okB) return false;
      if (!okA) continue;
      const tol = 1e-9 * Math.max(Math.abs(a), Math.abs(b));
      if (ratio) {
        if (Math.abs(a) < 1e-12 && Math.abs(b) < 1e-12) continue;
        if (Math.abs(a) < 1e-12 || Math.abs(b) < 1e-12) return false;
        const r = b / a;
        if (k === null) k = r;
        else if (Math.abs(r - k) > 1e-9 * Math.max(1, Math.abs(k))) return false;
      } else if (Math.abs(a - b) > tol) return false;
      if (Math.abs(a) > 1e-12 || Math.abs(b) > 1e-12) nonzero = true;
      compared++;
    }
    // (two things that are 0 everywhere, "0 m/s" and "0 m*s", aren't shown equal)
    return compared >= 4 && nonzero;
  }
  function sameSet(a, b) { return a.size === b.size && [...a].every((x) => b.has(x)); }
  // "y = expr" or "f(x) = expr" with a lone letter (or call) on the left:
  // the expression it names.
  function namedValue(sides) {
    if (sides.length !== 2) return null;
    const [l, r] = sides;
    if (l.t === 'leaf' && /^[A-Z]$/.test(l.v)) return { name: l.v, expr: r };
    return null;
  }
  // Forms a moderator wouldn't take for a simplified key, however equal in
  // value: a root left in a denominator ("1/√2" for √2/2), and a root of a
  // whole number with a square (or cube) factor still inside ("√12" for
  // 2√3, "∛16" for 2∛2).
  function isRoot(n) {
    if (!n) return false;
    if (n.t === 'fn') return n.name === 'SQRT' || n.name === 'CBRT';
    if (n.t === 'pow') {
      const e = n.b && n.b.t === 'neg' ? n.b.x : n.b;
      return !!e && e.t === 'div';
    }
    return false;
  }
  function hasRoot(n) { return !!n && (isRoot(n) || hasRoot(n.a) || hasRoot(n.b) || hasRoot(n.x)); }
  function rootInDenominator(n) {
    if (!n) return false;
    if (n.t === 'div' && hasRoot(n.b)) return true;
    return rootInDenominator(n.a) || rootInDenominator(n.b) || rootInDenominator(n.x);
  }
  function unsimplifiedRoot(n) {
    if (!n) return false;
    if (n.t === 'fn' && (n.name === 'SQRT' || n.name === 'CBRT') && n.x && n.x.t === 'leaf' && /^\d+$/.test(n.x.v)) {
      const v = Number(n.x.v);
      const k = n.name === 'SQRT' ? 2 : 3;
      for (let f = 2; f ** k <= v; f++) if (v % (f ** k) === 0) return true;
      return false;
    }
    return unsimplifiedRoot(n.a) || unsimplifiedRoot(n.b) || unsimplifiedRoot(n.x);
  }
  function unsimplifiedForm(t, k) {
    return (rootInDenominator(t) && !rootInDenominator(k)) || (unsimplifiedRoot(t) && !unsimplifiedRoot(k));
  }
  // "(-3, 4)" -> ["-3", "4"], "x = 3 or -4" -> ["x = 3", "-4"]; null for one
  // value. A comma before three digits ("2,500") is part of its number, and
  // one inside a function's brackets ("f(x, y)") part of the function.
  function separateValues(text) {
    let s = String(text).trim();
    const whole = s.match(/^[([<⟨]([^()[\]]*(?:\([^()]*\)[^()[\]]*)*)[)\]>⟩]$/);
    if (whole) s = whole[1];
    const out = [];
    let depth = 0, cur = '';
    for (let i = 0; i < s.length; i++) {
      if ('([{'.includes(s[i])) depth++;
      else if (')]}'.includes(s[i])) depth--;
      const sep = depth === 0 && s.slice(i).match(/^(?:\s*[,;](?:\s*(?:and|or)\b)?|\s+(?:and|or)\b)\s*/i);
      if (sep && !(sep[0] === ',' && /\d/.test(s[i - 1] || '') && /^\d{3}(?!\d)/.test(s.slice(i + 1)))) { out.push(cur); cur = ''; i += sep[0].length - 1; continue; }
      cur += s[i];
    }
    out.push(cur);
    const vals = out.map((x) => x.trim()).filter(Boolean);
    return vals.length >= 2 ? vals : null;
  }
  function mathEquivalent(typed, key, questionText) {
    // the same expression in other notation ("sqrt(42)/3" for "√42/3"),
    // which is fine even when a form is asked for
    // (not numbers alone: "3 1 2" is a ranking, "1.0" not "1")
    if (/^[\s\d.,;:+\-−–]*$/.test(typed) || /^[\s\d.,;:+\-−–]*$/.test(key)) {
      const named = String(key).match(/^\s*[A-Za-z]\s*=\s*([^=]+)$/);
      return !!(named && pureNumber(named[1]) && pureNumber(typed) && normEqual(typed, named[1]));
    }
    const ct = parseExpression(mathText(typed)), ck = parseExpression(mathText(key));
    if (unitMixUp(typed, key)) return false;
    if (ct && ck && (ct.length > 1 || ct[0].t !== 'leaf') && ct.length === ck.length && canonExpression(ct) === canonExpression(ck)) return true;
    if (FORM_ASKED_RE.test(questionText || '')) return false;
    // Several values ("(-3, 4)", "3 or -4") are compared one by one, never as
    // one expression: read as a product, (3, -4) was (-3, 4) and "-3 or 4" was
    // "3 or -4" (December 28, 2026).
    const vt0 = separateValues(typed), vk0 = separateValues(key);
    if (vt0 || vk0) {
      if (!vt0 || !vk0 || vt0.length !== vk0.length) return false;
      return vt0.every((v, i) => /[<>]/.test(v) !== /[<>]/.test(vk0[i]) ? false : normEqual(v, vk0[i]) ? !signConflict(v, vk0[i]) : mathEquivalent(v, vk0[i], questionText));
    }
    // a long decimal is an approximation ("e^7*1.7724538509" for "e^7 √π")
    if ((String(typed).match(/\d*\.\d+/g) || []).some((d) => d.replace(/^0*\.?0*/, '').replace('.', '').length > 6)) return false;
    // "4" for "y = 4", "x = -2"
    const named = String(key).match(/^\s*[A-Za-z]\s*=\s*([^=]+)$/);
    if (named && pureNumber(named[1]) && pureNumber(typed)) return normEqual(typed, named[1]);
    if (pureNumber(typed) || pureNumber(key)) return false;
    const ta = parseExpression(mathText(typed)), kb = parseExpression(mathText(key));
    if (!ta || !kb) return false;
    let tExpr, kExpr;
    if (ta.length === 1 && kb.length === 1) { tExpr = ta[0]; kExpr = kb[0]; }
    else if (ta.length === 2 && kb.length === 2) {
      // Two equations: the same relation, sides in any order, scaled or moved.
      const nt = namedValue(ta), nk = namedValue(kb);
      if (nt && nk && nt.name === nk.name) { tExpr = nt.expr; kExpr = nk.expr; }
      else {
        const diff = (s) => ({ t: 'sub', a: s[0], b: s[1] });
        const vt = exprVars(ta), vk = exprVars(kb);
        const sideLeaves = (sd) => sd.reduce((acc, x) => acc + (x.t === 'leaf' && x.v === '0' ? 0 : leafCount(x)), 0);
        // ("pi = 2" and "pi = 1", bonds, are no equation: nothing varies)
        if (!vk.size || !sameSet(vt, vk) || sideLeaves(ta) > sideLeaves(kb) || unreducedFraction(diff(ta))) return false;
        return sameValues((env) => evalNode(diff(kb), env), (env) => evalNode(diff(ta), env), vk, true);
      }
    } else {
      // "I/(pt)" for "r = I/(pt)", and the other way round
      const nt = ta.length === 2 ? namedValue(ta) : null, nk = kb.length === 2 ? namedValue(kb) : null;
      if (nk && ta.length === 1) { tExpr = ta[0]; kExpr = nk.expr; }
      else if (nt && kb.length === 1) { tExpr = nt.expr; kExpr = kb[0]; }
      else return false;
    }
    if (tExpr.t === 'leaf' && kExpr.t === 'leaf') return false;
    const vt = exprVars([tExpr]), vk = exprVars([kExpr]);
    if (!sameSet(vt, vk)) return false;
    if (!vk.size && !hasIrrational(kExpr)) return false;
    if (leafCount(tExpr) > leafCount(kExpr) || unreducedFraction(tExpr) || unsimplifiedForm(tExpr, kExpr)) return false;
    return sameValues((env) => evalNode(kExpr, env), (env) => evalNode(tExpr, env), vk, false);
  }

  // A vector or point with its parts in any brackets, or none: "(1/9, 4/9,
  // 8/9)" or "1/9, 4/9, 8/9" for "[1/9, 4/9, 8/9]". Only when the question
  // is about a vector, point or coordinates; an interval's brackets are its
  // answer (see bracketConflict).
  const TUPLE_QUESTION_RE = /\b(?:vectors?|points?|coordinates?|ordered (?:pair|triple)|tuple)\b/i;
  const INTERVAL_QUESTION_RE = /\b(?:intervals?|range|domain|interval notation)\b/i;
  function tupleParts(raw) {
    let s = String(raw == null ? '' : raw).trim();
    const m = s.match(/^([([<⟨])(.*)([)\]>⟩])$/s);
    const open = m ? m[1] : '', close = m ? m[3] : '';
    if (m) s = m[2];
    const parts = [];
    let depth = 0, cur = '';
    for (const ch of s) {
      if ('([{'.includes(ch)) depth++;
      else if (')]}'.includes(ch)) depth--;
      if (ch === ',' && depth === 0) { parts.push(cur.trim()); cur = ''; continue; }
      cur += ch;
    }
    parts.push(cur.trim());
    return parts.length >= 2 && parts.every(Boolean) ? { open, close, parts } : null;
  }
  function sameTuple(typed, key, questionText) {
    if (!TUPLE_QUESTION_RE.test(questionText || '') || INTERVAL_QUESTION_RE.test(questionText || '')) return false;
    const t = tupleParts(typed), k = tupleParts(key);
    if (!t || !k || !k.open || t.parts.length !== k.parts.length) return false;
    // a stray bracket ("<-1, 2, -2" or ">-1,2,-2>") isn't a vector typed another way
    if (!t.open && /^[([<⟨)\]>⟩]|[([<⟨)\]>⟩]$/.test(String(typed).trim())) return false;
    return k.parts.every((kp, i) => normEqual(t.parts[i], kp) || compactEqual(t.parts[i], kp) || mathEquivalent(t.parts[i], kp, ''));
  }
  // An interval typed with other brackets is another interval: "(−π/2,
  // π/2)" is not "[−π/2, π/2]".
  function bracketConflict(typed, key, questionText) {
    if (!INTERVAL_QUESTION_RE.test(questionText || '')) return false;
    const t = tupleParts(typed), k = tupleParts(key);
    return !!(t && k && k.open && k.parts.length === 2 && t.parts.length === 2 && (t.open !== k.open || t.close !== k.close));
  }

  // ---- Numbers whose places matter ----
  // A point, vector or interval ("(5, 1)", "<-1, 2, -2>") and a list that
  // answers one thing after another (coefficients of an equation, "how many
  // hexagons, pentagons and vertices", a ranking by item number) are wrong
  // in another order. The number checks above compare lists as sets, so
  // until December 22, 2026 "1, 5" passed for the point (5, 1).
  const PLACED_NUMBERS_RE = new RegExp([
    '\\bcoefficients\\b[^.?!]*\\b(?:balanc|equation|reaction)', '\\bbalance\\b', '\\bleft to right\\b', '\\bin (?:the )?order(?:,| of)', '\\bin order,',
    '\\b(?:in|for|of) each of the following\\b', '\\beach of the following\\b[^.?!]*\\bby the number\\b', "\\bpascal(?:['’]?s)? triangle\\b", '\\binverse\\b[^.?!]*\\bmatrix\\b', '\\binvert\\b[^.?!]*\\bmatrix\\b', '\\bstarting with the first row\\b',
    '(?:^|[^\\w -]|(?:^|[^xyz]|\\w[xyz])[ -])coordinates (?:of|for)\\b', '\\bcross product\\b[^.?!]*\\bvector\\b|\\bvector\\b[^.?!]*\\bcross product\\b|^[^.?!]*\\bwhat is the cross product\\b',
    '\\b(?:cylindrical|spherical|polar|rectangular|cartesian) coordinates\\b', '\\bhow many\\b[^.?!]*,? and\\b[^.?!]*\\b(?:are|does|do|is|did)\\b',
    '\\bvalues of [a-z](?:, [a-z])*,? and [a-z]\\b', '\\bproperly match\\b', '\\boutput of\\b[^.?!]*\\broutine\\b',
  ].join('|'), 'i');
  function placedItem(text) {
    const t = String(text).trim().toUpperCase().replace(/Π/g, 'π').replace(/^(?:NEGATIVE|MINUS)\s+/, '-').replace(/[−–‐]/g, '-')
      .replace(/\s*(?:°|DEGREES?)$/, '').replace(/^\+(?=[\d.])/, '').replace(/INFINITY|INF\b/g, '∞').replace(/\s+/g, '');
    return /^-?[\d.,]+$/.test(t) ? canonNumber(t) : t;
  }
  // The key's or typed answer's values in the order written, as groups: one
  // per bracket ("(2, 0) and (-2, 0)"), or one for a bare list.
  function placedGroups(text) {
    const s = String(text == null ? '' : text).trim();
    const split = (t) => {
      let parts = t.split(/\s*[,;]\s*(?:and\s+)?|\s+and\s+/i).map((x) => x.trim()).filter(Boolean);
      if (parts.length === 1 && /^[+\-−–]?[\d./]+(?:\s+[+\-−–]?[\d./]+)+$/.test(parts[0])) parts = parts[0].split(/\s+/);
      return parts.map(placedItem);
    };
    const BRACKET = /[([<⟨]([^()[\]<>⟨⟩]*,[^()[\]<>⟨⟩]*)[)\]>⟩]/g;
    if (s.replace(BRACKET, ' ').replace(/\b(?:and|or)\b|[u∪,;\s]/gi, '') === '') {
      const groups = [...s.matchAll(BRACKET)].map((m) => split(m[1]));
      if (groups.length && groups.every((g) => g.length >= 2)) return { groups, bracketed: true };
    }
    const bare = split(s.replace(/^[([<⟨]([^()[\]<>⟨⟩]*)[)\]>⟩]$/, '$1'));
    return bare.length >= 2 ? { groups: [bare], bracketed: false } : null;
  }
  // The typed answer holds exactly a key's values, but in other places, and
  // no key or accept takes them as typed.
  function placesConflict(question, typed) {
    const t = placedGroups(typed);
    if (!t) return false;
    const flat = t.groups.flat();
    const isNum = (x) => /\d|π/.test(x) && /^[\d.\/√π()^+-]+$/.test(x);
    const sorted = [...flat].sort().join('|');
    const q = question.question || '';
    const notes = (question.answer && question.answer.notes) || [];
    if (notes.some((n) => /\b(EITHER|ANY)\s+ORDER/i.test(n))) return false;
    const ranked = isRankingQuestion(q);
    // (a set stays a set, whatever else its question says: "identify all of
    // the following … respectively", the eigenvalues of a matrix)
    const aSet = !ranked && (/\b(?:identify|select|name|list|give|choose|state|indicate|denote|find)\b[^.?!:]*\ball\b/i.test(q)
      || /\bwhich of the following\b[^.?!:]*\bare\b/i.test(q) || /\beigenvalues?\b/i.test(q));
    const listOrdered = !aSet && (listIsOrdered(question) || PLACED_NUMBERS_RE.test(q));
    let conflict = false, free = false, brackets = false;
    for (const key of [question.answer.text, ...(question.answer.accept || [])]) {
      const k = placedGroups(key);
      if (!k) continue;
      const kf = k.groups.flat();
      if (kf.length !== flat.length || [...kf].sort().join('|') !== sorted) continue;
      if (kf.join('|') === flat.join('|')) return false;
      if (!k.bracketed) {
        if (!listOrdered || !(ranked || flat.every(isNum))) free = true;
        else conflict = true;
        continue;
      }
      if (!kf.some((x) => /[\d∞]/.test(x))) return false;
      // several points or intervals can be named in any order, each kept whole
      const n = k.groups[0].length;
      if (k.groups.length > 1 && k.groups.every((g) => g.length === n)) {
        const cut = [];
        for (let i = 0; i < flat.length; i += n) cut.push(flat.slice(i, i + n).join('|'));
        if (cut.sort().join(' ') === k.groups.map((g) => g.join('|')).sort().join(' ')) return false;
      }
      brackets = true;
    }
    return brackets || (conflict && !free);
  }

  // A key that numbers its answers ("1 VENUS, 2 MARS, 3 MERCURY", "I)
  // ADENINE; II) GUANINE") answered in that order without the numbers:
  // "venus, mars, mercury".
  const LABEL_RE = /^\s*\(?((?:IX|IV|V?I{1,3}|V)|[1-9])\s*[).:\-–]?\s+(?=\S)/i;
  function labelledKeySpec(key) {
    const items = answerParts(key) || listItems(key);
    if (!items || items.length < 2) return null;
    const stripped = [];
    for (let i = 0; i < items.length; i++) {
      const m = items[i].match(LABEL_RE);
      if (!m) return null;
      const lab = m[1].toUpperCase();
      const n = /^\d$/.test(lab) ? +lab : ROMAN_VALUE[lab];
      if (n !== i + 1) return null;
      stripped.push(items[i].slice(m[0].length).trim());
    }
    if (stripped.some((x) => !/[A-Z]/i.test(x))) return null;
    return { n: stripped.length, alts: stripped.map(partVariants), floating: [], ordered: true, noSlash: true };
  }
  // The same answer typed with each number run into its answer ("1y 2w 3x",
  // "1y,2w,3x", "1y2w3x" for "1) Y; 2) W; 3) X"): read as the answers alone,
  // in order, but only when the numbers run 1, 2, 3 … one per part of the key.
  function unglueLabels(typed, n) {
    const re = /\(?([1-9])[).:\-–=]?\s*([A-Za-z]+(?:\s+[A-Za-z]+)*)[\s,;]*/gy;
    if (!/^\s*\(?[1-9][).:\-–=]?[A-Za-z]/.test(typed)) return null;
    const s = typed.trim().replace(/[.\s]+$/, '');
    const parts = [];
    let m;
    re.lastIndex = 0;
    while (re.lastIndex < s.length && (m = re.exec(s))) parts.push(m);
    if (re.lastIndex !== s.length || parts.length !== n || parts.some((x, i) => +x[1] !== i + 1)) return null;
    return parts.map((x) => x[2]).join(', ');
  }

  // A key that is only roman item numerals ("I, III, II", "II ONLY", "I
  // AND III") read with digits, and the typed answer too, for a question
  // whose items aren't marked in a way the list checks find.
  const ROMAN_LIST_RE = /^\s*(?:(?:IX|IV|V?I{1,3}|V)\b[\s,;&]*(?:\b(?:AND|ONLY|OR|THEN)\b[\s,;&]*)?)+$/i;
  function romanListDigits(s) {
    return String(s).replace(/\b(IX|IV|V?I{1,3}|V)\b/gi, (m) => String(ROMAN_VALUE[m.toUpperCase()]));
  }
  function sameRomanList(typed, key, questionText) {
    // and the other way round: "I, III, II" for a key of "1, 3, 2"
    if (/^\s*\d\s*(?:(?:[,;&]|\b(?:AND|THEN)\b)\s*\d\s*)+$/i.test(key) && ROMAN_LIST_RE.test(typed)) {
      return sameRomanList(key, typed, questionText);
    }
    if (!ROMAN_LIST_RE.test(key)) return false;
    // a lone "I" may be iodine, the imaginary unit or a pronoun: only when
    // the question numbers its items with roman numerals
    if ((key.match(/\b(?:IX|IV|V?I{1,3}|V)\b/gi) || []).length < 2 && !/\bII\b/.test(questionText || '')) return false;
    const t = /^[\s\dIVXivx,;&]*(?:\b(?:and|only|or|then)\b[\s\dIVXivx,;&]*)*$/i.test(typed) ? romanListDigits(typed) : null;
    if (!t) return false;
    const k = romanListDigits(key);
    const bare = (x) => normalize(String(x).replace(/\bONLY\b/gi, ' ').replace(/\b(?:AND|THEN)\b|[,;&]/gi, ' '));
    return bare(t) === bare(k);
  }

  function sameAnswerOtherForm(question, userInput) {
    const a = question.answer;
    const typed = String(userInput || '').trim();
    if (!typed) return false;
    // (a lone accept for one part of a multi-part key is not a whole answer)
    const multiKey = !!answerParts(a.text);
    const keys = [a.text, ...(a.accept || []).filter((x) => !multiKey || !isPartFragment(x))].filter(Boolean);
    const rejects = (a.reject || []).filter(Boolean);
    const q = question.question || '';
    let close = false;
    const hit = (k) => {
      const ec = sameElectronConfig(typed, k, q) || elementSymbolName(typed, k, q);
      if (ec === 'close') { close = true; return false; }
      if (ec === 'exact') return true;
      return mathEquivalent(typed, k, q) || sameTuple(typed, k, q) || sameRomanList(typed, k, q)
        || samePlusMinus(typed, k) || sameIsotope(typed, k) || sameTrueFalse(typed, k, q) || sameRatio(typed, k, q)
        || sameOrdinal(typed, k) || sameJoined(typed, k) || sameAbbreviation(typed, k, question) || sameGenotype(typed, k, q)
        || (() => {
          const spec = labelledKeySpec(k);
          if (!spec) return false;
          if (checkMultiPart(typed, spec) === 'exact') return true;
          const spaced = unglueLabels(typed, spec.n);
          return !!spaced && checkMultiPart(spaced, spec) === 'exact';
        })();
    };
    if (!keys.some(hit)) return close ? 'close' : false;
    // a "do not accept" form said another way is still not accepted
    return rejects.some((r) => normEqual(typed, r) || mathEquivalent(typed, r, '')) ? false : 'exact';
  }

  // An accept entry that is a note about answers rather than an answer: an
  // order note ("in any order", "in that order"), which the order checks
  // read, or a range or class for the player to override on ("ANYTHING
  // BETWEEN 90 AND 95", "Anything metallic"). Typed as is, it is no answer.
  const NOTE_RE = new RegExp([
    '^\\s*(?:(?:in|either)\\s+)?(?:either|any|that|this)\\s+order\\s*$',
    '^\\s*anything\\b',
    '^\\s*any\\s+(?:value|answer|number|indication|variant|subset|other|switching|cyclic|ordering|common\\s+name)\\b',
    '^\\s*accept\\s+answers?\\s+within\\b',
  ].join('|'), 'i');
  const isNote = (x) => NOTE_RE.test(String(x == null ? '' : x));
  function checkAnswerCore(question, userInput) {
    if (String(userInput || '').length > MAX_ANSWER_LENGTH) return { correct: false, matched: null, rejected: false };
    // A full stop at the end of a typed answer ends the sentence and isn't
    // part of it ("1) 4s; 2) 1/16." for 1) 4s; 2) 1/16). (Not "!", which is
    // a factorial.)
    if (typeof userInput === 'string') {
      userInput = userInput.trim();
      const isMC = question && question.format === 'MC' && question.choices;
      if (isMC) {
        // A choice that ends in a full stop is the same typed with or
        // without it ("One of the asymptotes has slope 5/12").
        const bare = (t) => String(t || '').trim().replace(/\.+$/, '');
        const c = Object.values(question.choices).find((x) => x && /\.$/.test(String(x).trim()) && bare(x) === bare(userInput));
        if (c) userInput = String(c).trim();
      } else {
        userInput = userInput.replace(/(\S)\s*\.+$/, '$1');
      }
      // Nothing but punctuation and symbols ("???", "((((") is never an
      // answer, unless it's exactly the key, an accept or a choice ("+", "∅").
      if (!/[\p{L}\p{N}]/u.test(userInput) && question && question.answer) {
        const a = question.answer;
        const exact = [a.text, ...(a.accept || []), ...(isMC ? Object.values(question.choices) : [])]
          .some((k) => k != null && String(k).replace(/\s+/g, '') === userInput.replace(/\s+/g, ''));
        if (!exact) return { correct: false, matched: null, rejected: false };
      }
    }
    const outerAsked = askedWords;
    askedWords = question && question.question ? normalize(question.question).split(' ').filter(Boolean) : null;
    try {
      return checkAnswerOuter(question, userInput);
    } finally {
      askedWords = outerAsked;
    }
  }
  function checkAnswerOuter(question, userInput) {
    if (question && question.answer && (question.answer.accept || []).some(isNote)) {
      const a = question.answer;
      question = { ...question, answer: { ...a, accept: a.accept.filter((x) => !isNote(x)), notes: [...(a.notes || []), ...a.accept.filter(isNote)] } };
    }
    // (never on multiple choice, whose answer is the choice exactly as
    // printed: "Beta-minus decay" is typed as it reads, not as "beta- decay")
    if (question && question.answer && question.format !== 'MC' && SIGN_WORD_TEST.test(String(userInput || '') + ' ' + question.answer.text + ' ' + (question.answer.accept || []).join(' ') + ' ' + (question.answer.reject || []).join(' '))) {
      const a = question.answer;
      question = { ...question, answer: { ...a, text: signWords(a.text), accept: (a.accept || []).map(signWords), reject: (a.reject || []).map(signWords) } };
      userInput = signWords(userInput);
    }
    if (question && question.answer && question.format !== 'MC' && VULGAR_TEST.test(String(userInput || '') + question.answer.text + (question.answer.accept || []).join('') + (question.answer.reject || []).join(''))) {
      const a = question.answer;
      question = { ...question, answer: { ...a, text: slashFractions(a.text), accept: (a.accept || []).map(slashFractions), reject: (a.reject || []).map(slashFractions) } };
      userInput = slashFractions(userInput);
    }
    if (question && question.answer && question.format !== 'MC') {
      // "+/-" and "plus or minus" are "±" on both sides
      // (only when the player wrote one of them: "-/-" stays a different answer)
      if (/\+\s*\/\s*-|\+-|plus\s+or\s+minus|±/i.test(String(userInput || '')) && /\+\s*\/\s*-|\+-|plus\s+or\s+minus|±/i.test([question.answer.text, ...(question.answer.accept || []), ...(question.answer.reject || [])].join(' '))) {
        const a = question.answer;
        question = { ...question, answer: { ...a, text: plusMinus(a.text), accept: (a.accept || []).map(plusMinus), reject: (a.reject || []).map(plusMinus) } };
        userInput = plusMinus(userInput);
      }
      // the answer as typed first; then with keyboard stand-ins read as symbols
      const swapped = typedStandIns(userInput, [question.answer.text, ...(question.answer.accept || [])].filter(Boolean));
      if (swapped !== String(userInput == null ? '' : userInput)) {
        const first = gradeTyped(question, userInput);
        if (first.correct || first.rejected) return first;
        const second = gradeTyped(question, swapped);
        return second.correct ? second : first;
      }
    }
    return gradeTyped(question, userInput);
  }
  // ---- A second look, the way a moderator would give one ----
  // Run only on short answers, and only when everything above has failed and
  // the answer isn't on the reject list. Each step rewrites the typed answer
  // or the key into a form the checks above already understand and grades
  // again; a form on the reject list stays rejected. (Added November 26,
  // 2026, from the rules the full review's readers found a moderator would
  // take: trailing zeros, unreduced fractions, a constant of integration,
  // percent for a fraction, SI prefixes, formulas for names, last names and
  // words the question supplies.)
  //
  // Does the question ask for a precision? Then trailing zeros are part of it.
  const SIGFIG_RE = /\bsignificant\s+(?:figures?|digits?)\b|\bsig\.?\s*figs?\b|\bdecimal\s+places?\b|\bnearest\s+(?:tenth|hundredth|thousandth|cent)\b|\bdecimal\s+point\b/i;
  function trimZeros(s) {
    return String(s).replace(/(\d+)\.(\d*?)0+(?![\d])/g, (m, a, b) => (b ? a + '.' + b : a)).replace(/\$\s*(?=\d)/g, '');
  }
  // Formulas a player types for a common substance (and the reverse).
  const COMPOUND_NAMES = Object.fromEntries(('H2O water,CO2 carbon dioxide,CO carbon monoxide,N2 nitrogen,O2 oxygen,H2 hydrogen,O3 ozone,Cl2 chlorine,'
    + 'F2 fluorine,Br2 bromine,I2 iodine,CH4 methane,NH3 ammonia,NaCl sodium chloride,HCl hydrochloric acid,H2SO4 sulfuric acid,HNO3 nitric acid,'
    + 'NaOH sodium hydroxide,KOH potassium hydroxide,CaCO3 calcium carbonate,SiO2 silicon dioxide,NO2 nitrogen dioxide,SO2 sulfur dioxide,'
    + 'SO3 sulfur trioxide,N2O nitrous oxide,NO nitric oxide,H2O2 hydrogen peroxide,C6H12O6 glucose,KCl potassium chloride,H2S hydrogen sulfide,'
    + 'CaO calcium oxide,MgO magnesium oxide,C2H5OH ethanol,CH3OH methanol,C2H6 ethane,C3H8 propane,C2H4 ethene,C2H2 ethyne,C6H6 benzene,'
    + 'H3PO4 phosphoric acid,H2CO3 carbonic acid,HF hydrofluoric acid,NaHCO3 sodium bicarbonate,CaSO4 calcium sulfate,Al2O3 aluminum oxide,'
    + 'Fe2O3 iron(III) oxide,TiO2 titanium dioxide,ZnO zinc oxide,CS2 carbon disulfide,CCl4 carbon tetrachloride,HCN hydrogen cyanide,'
    + 'SOx sulfur oxides,NOx nitrogen oxides').split(',').map((x) => { const i = x.indexOf(' '); return [x.slice(0, i), x.slice(i + 1).toUpperCase()]; }));
  // Ions by formula, with the charge that must come with them.
  const ION_NAMES = { NO3: ['NITRATE', '1-'], SO4: ['SULFATE', '2-'], PO4: ['PHOSPHATE', '3-'], CO3: ['CARBONATE', '2-'], OH: ['HYDROXIDE', '1-'],
    NH4: ['AMMONIUM', '1+'], HCO3: ['BICARBONATE', '1-'], MNO4: ['PERMANGANATE', '1-'], CLO4: ['PERCHLORATE', '1-'], CLO3: ['CHLORATE', '1-'],
    NO2: ['NITRITE', '1-'], SO3: ['SULFITE', '2-'], CN: ['CYANIDE', '1-'], H3O: ['HYDRONIUM', '1+'], CRO4: ['CHROMATE', '2-'],
    CR2O7: ['DICHROMATE', '2-'], C2O4: ['OXALATE', '2-'], CH3COO: ['ACETATE', '1-'], C2H3O2: ['ACETATE', '1-'] };
  const AMINO_ACIDS = { ALA: 'ALANINE', ARG: 'ARGININE', ASN: 'ASPARAGINE', ASP: 'ASPARTATE', CYS: 'CYSTEINE', GLN: 'GLUTAMINE', GLU: 'GLUTAMATE',
    GLY: 'GLYCINE', HIS: 'HISTIDINE', ILE: 'ISOLEUCINE', LEU: 'LEUCINE', LYS: 'LYSINE', MET: 'METHIONINE', PHE: 'PHENYLALANINE', PRO: 'PROLINE',
    SER: 'SERINE', THR: 'THREONINE', TRP: 'TRYPTOPHAN', TYR: 'TYROSINE', VAL: 'VALINE' };
  // Other names a player gives a few of them (for listed items).
  const COMPOUND_ALT = { HCl: 'HYDROGEN CHLORIDE', HF: 'HYDROGEN FLUORIDE', C2H4: 'ETHYLENE', C2H2: 'ACETYLENE', SiO2: 'SILICA', NaCl: 'TABLE SALT', N2O: 'DINITROGEN MONOXIDE', H2O: 'DIHYDROGEN MONOXIDE' };
  const COMPOUND_BY_UPPER = Object.fromEntries(Object.keys(COMPOUND_NAMES).map((f) => [f.toUpperCase(), f]));
  const LIST_SPLIT_RE = /(\s*(?:,|;|&|\band\b)\s*)/i;
  // Each formula or element symbol in a list, as its name. A formula with a
  // digit is read in any case ("co2"); one without only in its own capitals
  // ("CO" is carbon monoxide, "Co" cobalt, "co" neither).
  function formulasToNames(text) {
    let changed = false;
    const out = String(text).split(LIST_SPLIT_RE).map((seg, i) => {
      if (i % 2) return seg;
      const t = seg.trim().replace(/\s+(?:gas|molecules?)$/i, '');
      if (!t || /\s/.test(t)) return seg;
      const f = COMPOUND_NAMES[t] ? t : (/\d/.test(t) ? COMPOUND_BY_UPPER[t.toUpperCase()] : null);
      if (f) { changed = true; return COMPOUND_NAMES[f]; }
      // an ion with its charge: "NO3-", "SO4 2-", "NH4+", "SO4^(2-)"
      for (const re of [/^([A-Za-z0-9]+)\s*\^?\(?()([+\-−])\)?$/, /^([A-Za-z0-9]+?)\s*\^?\(?(\d*)([+\-−])\)?$/]) {
        const ion = seg.trim().match(re);
        const known = ion && ION_NAMES[ion[1].toUpperCase()];
        if (known && (ion[2] || '1') + (ion[3] === '+' ? '+' : '-') === known[1]) { changed = true; return known[0]; }
      }
      if (/^[A-Za-z]{3}$/.test(t) && AMINO_ACIDS[t.toUpperCase()]) { changed = true; return AMINO_ACIDS[t.toUpperCase()]; }
      const sym = ELEMENT_NAMES.bySym[t.toUpperCase()];
      // (a lower-case symbol that is also a formula, "co" or "hf", is two things)
      if (sym && (t === sym || (t.length === 2 && t === t.toLowerCase() && !COMPOUND_BY_UPPER[t.toUpperCase()]))) {
        const name = Object.keys(ELEMENT_NAMES.byName).find((n) => ELEMENT_NAMES.byName[n] === sym && !/^(?:ALUMINIUM|SULPHUR|CAESIUM)$/.test(n));
        if (name) { changed = true; return name; }
      }
      return seg;
    });
    return { text: out.join(''), changed };
  }
  function numberValue(s) {
    const m = String(s).trim().match(/^([+\-−–]?)\s*(\d[\d,]*(?:\.\d+)?|\.\d+)(?:\s*\/\s*(\d+(?:\.\d+)?))?$/);
    if (!m) return null;
    const v = parseFloat(m[2].replace(/,/g, '')) / (m[3] ? parseFloat(m[3]) : 1);
    return Number.isFinite(v) ? (m[1] && m[1] !== '+' ? -v : v) : null;
  }
  // A quantity with an SI prefix, as a value in the base unit: "1.2 kPa",
  // "0.13 nm", "360 kJ", "1.7 milliohms", "2.07 x 10^2 J".
  const SI_BASE = { M: 'm', G: 'g', S: 's', J: 'J', W: 'W', V: 'V', A: 'A', N: 'N', PA: 'Pa', HZ: 'Hz', L: 'L', MOL: 'mol', K: 'K', OHM: 'ohm', 'Ω': 'ohm',
    F: 'F', C: 'C', T: 'T', EV: 'eV', CAL: 'cal' };
  const SI_BASE_NAME = { METER: 'm', METRE: 'm', GRAM: 'g', SECOND: 's', JOULE: 'J', WATT: 'W', VOLT: 'V', AMP: 'A', AMPERE: 'A', NEWTON: 'N', PASCAL: 'Pa',
    HERTZ: 'Hz', LITER: 'L', LITRE: 'L', MOLE: 'mol', KELVIN: 'K', OHM: 'ohm', FARAD: 'F', COULOMB: 'C', TESLA: 'T', ELECTRONVOLT: 'eV', CALORIE: 'cal' };
  const SI_PREFIX_SYM = { p: 1e-12, n: 1e-9, u: 1e-6, 'μ': 1e-6, 'µ': 1e-6, m: 1e-3, c: 1e-2, k: 1e3, K: 1e3, M: 1e6, G: 1e9, T: 1e12 };
  const SI_PREFIX_NAME = { PICO: 1e-12, NANO: 1e-9, MICRO: 1e-6, MILLI: 1e-3, CENTI: 1e-2, KILO: 1e3, MEGA: 1e6, GIGA: 1e9, TERA: 1e12 };
  function siUnit(u) {
    const raw = String(u).trim();
    const up = raw.toUpperCase().replace(/\s+/g, '');
    const nm = up.match(/^(PICO|NANO|MICRO|MILLI|CENTI|KILO|MEGA|GIGA|TERA)?-?(METER|METRE|GRAM|SECOND|JOULE|WATT|VOLT|AMPERE|AMP|NEWTON|PASCAL|HERTZ|LITER|LITRE|MOLE|KELVIN|OHM|FARAD|COULOMB|TESLA|ELECTRONVOLT|CALORIE)S?$/);
    if (nm) return { base: SI_BASE_NAME[nm[2]], factor: nm[1] ? SI_PREFIX_NAME[nm[1]] : 1 };
    if (/\s/.test(raw)) return null;
    if (SI_BASE[up]) return { base: SI_BASE[up], factor: 1 };
    const pre = SI_PREFIX_SYM[raw[0]], rest = raw.slice(1).toUpperCase();
    if (pre && SI_BASE[rest]) return { base: SI_BASE[rest], factor: pre };
    return null;
  }
  function plainNumber(t) {
    const v = plainValue(t);
    // (10^614 is too big for the computer: infinity, equal to anything)
    return Number.isFinite(v) ? v : null;
  }
  function plainValue(t) {
    const x = String(t).trim().replace(/[−–]/g, '-').replace(/,(?=\d{3})/g, '');
    let m = x.match(/^([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*(?:[x×*·]|times)\s*10\s*\^\s*\(?\s*([+-]?\d+)\s*\)?$/i);
    if (m) return parseFloat(m[1]) * Math.pow(10, parseInt(m[2], 10));
    m = x.match(/^10\s*\^\s*\(?\s*([+-]?\d+)\s*\)?$/);
    if (m) return Math.pow(10, parseInt(m[1], 10));
    if (/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/i.test(x)) return parseFloat(x);
    return null;
  }
  function siQuantity(text) {
    const t = String(text).trim();
    const m = t.match(/^(.*?[\d)])\s*([A-Za-zΩμµ][A-Za-zΩμµ -]*)$/);
    if (!m) { const v = plainNumber(t); return v == null ? null : { value: v, base: null, factor: 1 }; }
    const v = plainNumber(m[1]);
    const u = siUnit(m[2]);
    if (v == null || !u) return null;
    return { value: v * u.factor, base: u.base, factor: u.factor, raw: v };
  }
  const SPELLED_VALUE = Object.fromEntries(SPELLED_NUMBERS.map((w, i) => [w, i]));
  const NONE_TYPED_RE = /^(?:none|neither|no\s+one|not\s+any)(?:\s+of\s+(?:them|these|those|the\s+above|the\s+following|the\s+(?!above\b|following\s+(?!\w+s\b))(?:\w+\s+)?\w+))?(?:\s+(?:are|is|apply|applies|do|does|would|will|were|was)(?:\s+\w+){0,3})?$/i;
  const NONE_KEY_RE = /^(?:NONE|NEITHER)(?: OF (?:THEM|THESE|THOSE|THE ABOVE|THE FOLLOWING))?$/;
  const UNIT_PREFIX = { T: 'TERA', G: 'GIGA', M: 'MEGA', K: 'KILO', C: 'CENTI', N: 'NANO', U: 'MICRO', P: 'PICO' };
  // Is this unit (a word or symbol the player typed after a number) one the
  // question itself names?
  function unitAsked(w, q, qWords) {
    if (inQuestion(w, qWords) && (unitSymbol(w) || /^(?:GIGA|MEGA|KILO|MILLI|MICRO|NANO|CENTI|TERA|PICO)[A-Z]+$/.test(w) || /^(?:HOURS?|MINUTES?|SECONDS?|DAYS?|YEARS?|GRAMS?|LITERS?|METERS?|MOLES?)$/.test(w))) return true;
    const Q = String(q || '').toUpperCase();
    if (/^(?:H|HR|HRS)$/.test(w)) return /\bHOURS?\b/.test(Q);
    if (/^(?:MIN|MINS)$/.test(w)) return /\bMINUTES?\b/.test(Q);
    if (/^(?:S|SEC|SECS)$/.test(w)) return /\bSECONDS?\b/.test(Q);
    const named = (sym) => UNIT_NAMES.filter(([, s2]) => s2 === sym).some(([n]) => new RegExp('\\b(?:' + n + ')\\b').test(Q));
    const sym = unitSymbol(w) || w;
    if (named(sym)) return true;
    // a prefixed symbol: "GJ" for "gigajoules"
    if (w.length >= 2 && UNIT_PREFIX[w[0]]) {
      return UNIT_NAMES.filter(([, s2]) => s2 === w.slice(1)).some(([n]) => new RegExp('\\b' + UNIT_PREFIX[w[0]] + '(?:' + n + ')\\b').test(Q));
    }
    return false;
  }
  const UNIT_LETTERS = { H: 'hours', HR: 'hours', HRS: 'hours', MIN: 'minutes', S: 'seconds', SEC: 'seconds' };
  const PERCENT_RE = /^(.*?\d)\s*(?:%|percent|per\s+cent)$/i;
  // The question's words, with simple endings folded, for "does the question
  // itself say this word?"
  function questionWordSet(questionText) {
    const out = new Set();
    for (const w of tokenize(questionText || '')) {
      out.add(w);
      for (const end of ['S', 'ES', 'ING', 'ED', 'IC', 'AL']) if (w.length > end.length + 3 && w.endsWith(end)) out.add(w.slice(0, -end.length));
    }
    return out;
  }
  function inQuestion(w, qWords) {
    if (qWords.has(w)) return true;
    for (const end of ['S', 'ES', 'ING', 'ED']) if (w.length > end.length + 3 && w.endsWith(end) && qWords.has(w.slice(0, -end.length))) return true;
    return qWords.has(w + 'S') || qWords.has(w + 'ING') || qWords.has(w + 'ES');
  }
  const THING_WORDS = /^(?:PRIZE|MEDAL|MODEL|THEORY|TELESCOPE|TABLE|DIAGRAM|EXPERIMENT|EQUATIONS?|LAWS?|EFFECT|NUMBERS?|CONSTANT|CLOUD|BELT|SCALE|UNIVERSITY|INSTITUTE|FUNCTION|PROCESS|METHOD|TEST|SERIES|DISEASE|SYNDROME|ELEMENT|PARTICLES?|DNA|RNA|BOTTLE|RAZOR|RHYTHM|INHIBITION|MAPPING|[A-Z]+ITY)$/i;
  // Does the question ask for a thing by this word? "the name of the largest
  // tectonic plate", "the term for a wave that …", "this type of evolution"
  // do, so "Pacific", "surface" and "convergent" say enough; "the amount of
  // heat" or "a black dwarf" somewhere in it don't, so "specific" for
  // SPECIFIC HEAT and "white" for WHITE DWARF are Close.
  const THING_CUE = '(?:what|which|this|these|defined\\s+as|known\\s+as|names?\\s+(?:of|for|given\\s+to)|given\\s+to|(?:do|would)\\s+(?:we|you)\\s+call|terms?\\s+(?:for|used\\s+(?:for|to\\s+describe)|(?:that\\s+)?describes?|refers?\\s+to)|(?:types?|kinds?|forms?|class|classes|category|group|branch|field|set|pair|part)\\s+of|name\\s+(?:the|this|these)|identify\\s+(?:the|this))';
  const NOT_PHRASE = '(?!(?:(?:amount|quantity|number|rate|measure|ratio|transfer|flow|loss|change|unit|lack|presence|value|level)s?\\s+of|of|in|on|at|to|for|from|by|with|when|where|that|which|whose|who|is|are|was|were|has|have|had|do|does|did|can|will|would|between|and|or|as|used|due|than|but|if)\\b)';
  const thingRe = new Map();
  function asksForThing(q, word) {
    if (!/^[A-Z]{3,}$/.test(word)) return false;
    let re = thingRe.get(word);
    if (!re) {
      const stem = word.replace(/(?:IES|Y)$/, '(?:y|ies)').replace(/S$/, '');
      const tail = (cue) => new RegExp(cue + '(?:' + NOT_PHRASE + '[A-Za-z0-9^()\'’,-]+[ -]+){0,7}?' + stem
        + '(?:s|es)?(?:\\s*(?:[,.?!:;()–—]|$)|\\s+(?:of|in|on|at|to|for|from|by|with|when|where|that|which|whose|who|is|are|was|were|has|have|had|do|does|did|can|will|would|could|must|between|and|or|as|used|due|than|but|if|along|near|above|below|after|before|around|through|over|under|parallel|commonly|directly|an|the|a|found|known|called|named|located|it|we|you|they|occurs?|states?|describes?|relates?|results?|[a-z]+ed|[a-z]+ing)\\b)', 'i');
      re = [tail('\\b' + THING_CUE + '\\s+'), tail('(?:^|[.?!]\\s+)(?:(?:the|an?)\\s+)?')];
      if (thingRe.size > 500) thingRe.clear();
      thingRe.set(word, re);
    }
    if (re[0].test(q)) return true;
    // "Fossils which are used to date strata are called what?"
    return re[1].test(q) && /\b(?:called|termed|known\s+as|referred\s+to\s+as)\b[^.?!]{0,12}[.?!:]?\s*$/i.test(q);
  }
  // Does the question ask for a person? "What scientist …", "Who discovered
  // …", "this American physicist", "named after whom" do; one that only
  // mentions scientists doesn't ("Scientists who study comets … what cloud?"
  // took "cloud" for OORT CLOUD until December 23, 2026).
  const PERSON = '(?:scientist|physicist|chemist|biologist|astronomer|mathematician|geologist|naturalist|engineer|inventor|botanist|physician|astrophysicist|geneticist|zoologist|microbiologist|paleontologist|meteorologist|cosmologist|philosopher|monk|researcher|nobel\\s+laureate|person|man|woman|men|people|doctor|theorist|biochemist|seismologist|geophysicist|statistician|psychologist|surgeon|explorer|crystallographer|scholar|thinker|pioneer|astronaut|cosmonaut|partner|colleague|student|author|laureates?|winner)s?';
  const PERSON_ASKED_RE = new RegExp("(?:^|[.?!:;]\\s*|\\band\\s+)who(?:m)?\\b(?!['’])|\\b(?:by|after|for|to|of|from|with)\\s+whom\\b|\\bnamed\\s+(?:after|for)\\s+(?:who|which)\\b|\\bfor\\s+wh(?:ich|at)\\s+" + PERSON + "\\b"
    + "|(?:^|[.?!]\\s+)this\\s+(?:[A-Za-z0-9.'’-]+\\s+){0,6}?" + PERSON + "\\b"
    + "|\\b(?:what|which|(?:name|give|identify)\\s+(?:the|this|that|one\\s+of\\s+the)|(?:last\\s+|full\\s+)?names?\\s+of\\s+(?:the|this))\\s+(?:(?!(?:do|does|did|is|are|was|were|have|has|can|could|will|would|should|may|might|must|led|leads?|lets?|helps?|allows?|enables?|makes?|made|caused?|used?|gave|gives?|phenomen(?:on|a)|features?|techniques?|methods?|process|bias|laws?|theory|terms?|by|that|in|on|at|to|for|from|and)\\b)[A-Za-z0-9.^()'’-]+[ -]+){0,5}?(?:" + PERSON + "|met[a-z]*ologist)\\b", 'i');
  // (", who was the first …?" and "the work of this scientist …" count when
  // nothing else is asked with "what" or "which")
  const PERSON_LOOSE_RE = new RegExp("\\bwho(?:m)?\\b(?!['’])|\\bthis\\s+(?:[A-Za-z0-9.'’-]+\\s+){0,6}?" + PERSON + "\\b", 'i');
  const asksForPerson = (q) => PERSON_ASKED_RE.test(q) || (PERSON_LOOSE_RE.test(q) && (!/\b(?:what|which|how|where|why|when)\b/i.test(q) || (!/\?/.test(q) && !/\bname\s+(?!this\s+(?:founder|person|man|woman))/i.test(q))));
  // Part of a name whose missing words the question itself says: "Brownian"
  // for BROWNIAN MOTION on "the random motion of particles", "sulfuric" for
  // SULFURIC ACID on "what acid", "D" for VITAMIN D on "what vitamin",
  // "repose" for ANGLE OF REPOSE on "the steepest angle" (the owner,
  // December 24, 2026). RIGHT when what's typed can only be the key here,
  // Close when it could be another thing ("black" for BLACK DWARF where no
  // dwarf is asked for, "electron" for ELECTRON CAPTURE, "wall" for CELL WALL).
  // The last word has to name a kind of thing. The words of a compound
  // ("carbon" for CARBON DIOXIDE) never do.
  const PART_KINDS = new Set(`
    ACID ACT ACTIVITY ALLOY AMIDE ANALYSIS ANATOMY APPARATUS ARC ASSISTANCE ATTRACTION BAND BASALT BELT BINARY BOND BONE BOUND BOX BRANCH BREAKDOWN
    BREEZE CAPACITY CATALYST CELL CHAMBER CHANGE CIRCUIT CIRCULATION CLASSIFICATION CLEAVAGE CLIMATE CLOUD COLLIDER COMPOUND CONDITION
    CONDUCTIVITY EARTH HYPOTHESIS MINERAL PLASMA POPULATION RETICULUM SPECIES TERMINATION CONFORMATION CONSTANT CONTRACTION COOLING COORDINATE CORRESPONDENCE COUNTER CURRENT CURVE CUTOFF DECAY DEFECT DEPTH DIAGRAM DIFFRACTION
    DISEASE DISK DISTORTION DISTRIBUTION DWARF EARTHQUAKE EFFECT ELEMENT ELIMINATION ENERGY ENTROPY ENZYME EPOXIDATION EQUATION ERROR ESTUARY ETHER EVENT
    FACTOR FAN FAULT FEEDBACK FIELD FISSION FLOW FLUX FOLD FORCE FORMAT FORMATION FORMULA FOSSIL FRICTION FRUIT FUNCTION FUSION GALAXY GAP GENE GLACIER GRADIENT
    GROWTH HEAT HEATING HORMONE INHIBITION INSTABILITY INTERACTION INTERFERENCE JUNCTION LAKE LAVA LAW LAYER LENS LEVEL LIGHTNING LINE LUNG MAGNITUDE
    MATRIX MEANDER MECHANICS MECHANISM MEDIUM MELTING MEMBRANE METHOD MICROSCOPE MICROSCOPY MINING MIXTURE MODEL MODULUS MOMENTUM MORAINE MOTION MOUNTAIN MUTATION NEBULA NETWORK NEURON NODE
    NUMBER OBJECT ORBIT ORBITAL OSCILLATION PAIR PARTICLE PATHWAY PATTERN PERIOD PHASE PLANET PLATE POINT POLYMER POLYMERIZATION POLYNOMIAL POSTULATE POTENTIAL PRESSURE PRIME PRINCIPLE PROBLEM
    PROCESS PRODUCT PROTEIN RADIATION RADIUS RATIO REACTION REACTOR RECEPTOR REGION REPAIR REPEAT REPRODUCTION RESONANCE RESPIRATION RESPONSE RESTRAINT RIDGE RING ROCK ROTATION RULE SCALE SCATTERING
    SCIENCE SELECTION SEPARATION SEQUENCE SEQUENCING SERIES SHIFT SINGULARITY SITE SLIT SPACE SPECIATION SPECTROSCOPY SPHERE SPIRAL SPOT STAR STATE STATISTICS STRENGTH STRESS STRUCTURE
    SUCCESSION SUM SWITCH SYMMETRY SYNDROME SYSTEM TELESCOPE TEMPERATURE TEST THEOREM THEORY TIME TRANSFER TRANSFORM TRANSFORMATION TRANSITION TRANSPORT TRENCH TRIANGLE TRIBUTARY TUBE TURBINE TWIST UNIT VECTOR VEIN VELOCITY
    VISCOSITY VOLTAGE VOLUME WAVE WIND YEAR ZONE
    ANAEROBE ANTIBODY AXIS COIL COLOR CYCLONE DENSITY ENGINE EXTINCTION FIT FLOOD FLY GAS INTENSITY JAR KNOT LATTICE MASS MATTER METABOLIC MOON PENDULUM POLYMERASE PRISM RATE REEF
    SIGNALING SIGNALLING SNOW TABLE TRACK VALUE WATER
    AMIDES BINARIES DWARVES ESTUARIES GALAXIES NEBULAE INSTABILITIES NUCLEI PHYSICS STUDIES THEORIES FREQUENCIES FREQUENCY
  `.split(/\s+/).filter(Boolean));
  // (only between the head and one of those: TRANSMISSION [ELECTRON MICROSCOPY])
  const PART_BETWEEN = /^(?:ELECTRON|NERVOUS|MAIN|HEAT|WIND)$/;
  // Left alone, these are another thing (a particle, a substance, a plain
  // noun) or could be: right only where the question asks by the missing word.
  const PART_NOT_ALONE = new Set(`
    AIR ALPHA ANIMAL ATOM ATOMIC BASE BETA BIG BINARY BLACK BLUE BODY BOND BROWN BUBBLE CELL CENTER CHARGE CHEMICAL CLOUD COLD COLOR COMMON CORE CRYSTAL DARK DECAY DELTA DEEP DENSITY DIRECT DNA DOG EARTH ELECTRIC ELECTRICAL
    ELECTRON ELECTRONIC EXHAUST EXTERNAL FAT FIELD FIRST FLASH FLUORESCENCE FLOW FOOD FREE FREQUENCY GAMMA GAS GENE GENERAL GENETIC GIANT GRAVITY GREEN GROUND HARD HEAT HEAVY HIGH HORIZON HOT ICE IDEAL INTEGRAL INTERNAL INVERSE ION IRON LAKE LAND LANTHANIDE LANTHANIDES LARGE LASER LIGHT LIQUID LIPID LONG LOW LUNAR MAGNETIC MASS
    MEMBRANE METAL MOLECULAR MOMENT MOON MUON NATURAL NEUTRINO NEUTRON NORMAL NUCLEAR OCEAN OIL OPEN ORGANIC PARTICLE PHASE PHOTON PHYSICAL PLANETARY PLANT POLAR POSITRON POTENTIAL POWER PROTEIN PROTON PUBLIC RADIATION RADIO RECIPROCAL RED RESONANCE RIGHT LEFT RNA ROCK
    SALT SEA SECOND SEX SHORT SIGNAL SOLAR SOLID SOUND SPACE SPECIAL SPIN STAR STATIC STELLAR STRONG SUGAR SUN SUPER SURFACE TAP TAR TAU THERMAL THIRD TIME TOTAL TRANS CIS VACUUM VAPOR VAPOUR VECTOR VOLCANIC WATER WAVE WEAK WHITE WIND YOUNG ZERO ZEROTH ZONE
    MOLAR UNIVERSAL MERCURY VENUS MARS JUPITER SATURN URANUS NEPTUNE PLUTO
  `.split(/\s+/).filter(Boolean));
  const PART_LABELS = /^(?:VITAMIN|TYPE|CLASS|PHOTOSYSTEM|GENERATION|POPULATION|IMMUNOGLOBULIN|LAKE|MOUNT|MT|HEPATITIS|INFLUENZA|GRADE|STAGE|GROUP|PERIOD|SCHEDULE|CATEGORY)$/;
  const PART_OF = /^(?:LAW|PRINCIPLE|THEORY|RULE|ANGLE|ZONE|PATH|SPEED|METHOD|TEST|LINES?|BAY|GULF|STRAIT|CONSERVATION)$/;
  // ("Henle" for LOOP OF HENLE: a name, whatever the question asks by)
  const PART_OF_NAME = /^(?:LOOP|SPHINCTER|ISLETS?|BUNDLE|CIRCLE|CANAL)$/;
  // "II" for TYPE II on "what type of error", "D" for VITAMIN D, "X" for
  // FACTOR X: the letter or numeral alone, where the question asks by the
  // word before it. (A bare "A" is an article, handled before this.)
  function designatorAlone(question, typed) {
    const t = String(typed).trim();
    if (!/^(?:[IVX]{1,4}|I[AB]|[A-Z]{1,2}|\d)$/i.test(t)) return null;
    const q = question.question || '';
    if (detectItemCount(q)) return null;
    const same = (x) => normalize(x) === normalize(t) || (ROMAN_DIGIT[x.toUpperCase()] || x) === (ROMAN_DIGIT[t.toUpperCase()] || t);
    for (const key of [question.answer.text, ...(question.answer.accept || [])]) {
      const m = String(key || '').trim().match(/^(?:the\s+)?((?:[A-Za-z]{2,}\s+){0,2})(TYPE|CLASS|VITAMIN|PHOTOSYSTEM|GENERATION|POPULATION|IMMUNOGLOBULIN(?:\s+CLASS)?|INFLUENZA|FACTOR|NERVE|POLYMERASE|CHLOROPHYLL|PEPTIDE|HEPATITIS)\s+([IVX]{1,4}|I[ABab]|[A-Z]{1,2}|\d)(?:\s+(SUPERNOVAE?|SUPERNOVAS))?$/i);
      if (!m || !same(m[3])) continue;
      const word = m[2].toLowerCase().replace(/\s+class$/, '').replace(/y$/, '(?:y|ies)');
      if (new RegExp(`\\b(?:what|which)\\b[^.?!]{0,60}\\b${word}s?\\b|\\bterm\\s+for\\s+this\\s+${word}\\b`, 'i').test(q)) return 'right';
    }
    return null;
  }
  const ROMAN_DIGIT = { I: '1', II: '2', III: '3', IV: '4', V: '5', VI: '6', VII: '7', VIII: '8', IX: '9', X: '10', IA: '1A', IB: '1B' };
  // Names that say one thing only, whatever the question's words: "Van Allen"
  // for VAN ALLEN BELTS, "Young's" for YOUNG'S MODULUS, "sulfuric" for
  // SULFURIC ACID. Not a name with several things to it ("Faraday" for
  // FARADAY CAGE, "Lorentz", "Fourier", "Bohr", "Newton's" stay Close), nor
  // "nitric", which is an oxide too.
  const ONE_THING_RE = new RegExp('^(?:(?:' + [
    'KUIPER BELT', 'VAN ALLEN (?:RADIATION )?BELT', 'CASPARIAN STRIP', 'BARR BOD(?:Y|IE)', 'WHEATSTONE BRIDGE', 'KARMAN LINE', 'MOBIUS (?:STRIP|BAND)', 'COOPER PAIR',
    'OORT CLOUD', 'HAVERSIAN CANAL', 'FALLOPIAN TUBE', 'MERKEL CELL', 'SCHWANN CELL', "BAILE?Y'S BEAD", "PEYER'S PATCHE?", "BOWMAN'S CAPSULE", 'BATESIAN MIMICRY',
    'HOWELL JOLLY BOD(?:Y|IE)', 'WADATI BENIOFF ZONE', 'HERTZSPRUNG RUSSELL DIAGRAM', 'GUILLAIN BARRE SYNDROME', 'WISKOTT ALDRICH SYNDROME', 'MADDEN JULIAN OSCILLATION',
    'BOSE EINSTEIN CONDENSATE', 'GIBB\\W?S FREE ENERGY', 'HELMHOLTZ FREE ENERGY', "YOUNG'S MODULU", "OC(?:C|K|CK)H?AM'S RAZOR", "BELL'S PALSY", "MULLER'S RATCHET", 'KLEIN BOTTLE',
    'GEIGER COUNTER', "FOUCAULT(?:'S)? PENDULUM", 'MILLER IND(?:EX|ICE)', "ADAM'S APPLE", "BOWEN'S REACTION SERIE", 'HAWKING RADIATION', 'SAFFIR SIMPSON (?:HURRICANE )?(?:WIND )?SCALE',
    "ZORN'S LEMMA", 'NASH EQUILIBRI(?:UM|A)', 'DENNARD SCALING', "EWING'S SARCOMA", 'CAMBRIAN EXPLOSION',
  ].join('|') + ')E?S?)$');
  const ONE_THING_LAST = /\s+(?:(?:RADIATION|HURRICANE|WIND)\s+)?\S+$/;
  const ACID_ALONE_RE = /^(?!NITRIC|NITROUS|AMINO|NUCLEIC|FATTY|ORGANIC|CARBOXYLIC|WEAK|STRONG|FERRIC|HYDRIC|INORGANIC|AROMATIC|POLYPROTIC|DIPROTIC|MONOPROTIC)[A-Z]{2,}(?:IC|OUS)$/;
  function nameSaysAll(question, typed) {
    const flat = (t) => normalize(String(t).replace(/\s*\([^)]*\)\s*/g, ' ').replace(/[-–—]/g, ' ')).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^THE /, '').replace(/[’]/g, "'").replace(/\s+/g, ' ').trim();
    const loose = (t) => t.replace(/'S?$/, '').replace(/S$/, '');
    const t = flat(typed);
    if (t.length < 4 || /\bstands?\s+for\b|\bfull\s+name\b/i.test(question.question || '')) return false;
    return [question.answer.text, ...(question.answer.accept || [])].some((key) => {
      const k = flat(key);
      const acid = k.match(/^(\S+) ACID$/);
      if (acid) return acid[1] === t && ACID_ALONE_RE.test(t);
      return ONE_THING_RE.test(k) && loose(k.replace(ONE_THING_LAST, '')) === loose(t);
    });
  }
  function partOfName(question, typed) {
    const q = question.question || '';
    // (a statement, not a name: "all but", "less than", "it increases")
    if (/[<>→]|\b(?:than|but|same|all|increases?|decreases?|means|is|are|they|there|prime)\b/i.test(typed)) return null;
    const letter = designatorAlone(question, typed);
    if (letter) return letter;
    if (nameSaysAll(question, typed)) return 'right';
    if (isMathAnswer(typed) || /[,;/=+]|\b(?:and|or)\b/i.test(typed) || detectItemCount(q)) return null;
    // (what an acronym stands for needs every word)
    if (/\bstands?\s+for\b|\bacronym\b|\babbreviation\s+(?:for|of)\b|\babbreviates?\b|\bfull\s+name\b|\bfor\s+what\s+do(?:es)?\b[^?]*\bstand\b|\bIUPAC\b|\bscientific\s+name\b/i.test(q)) return null;
    const wordsOf = (t) => normalize(String(t).replace(/\s*\([^)]*\)\s*/g, ' ')).split(' ').filter((w, i) => w && (i || !/^(?:THE|A|AN)$/.test(w)));
    const tt = wordsOf(typed);
    // (a bracket typed is part of what was typed: "O(n)" isn't blood type O)
    if (!tt.length || /[()[\]]/.test(typed)) return null;
    const qWords = questionWordSet(q);
    const said = (w) => inQuestion(w, qWords) || (/IES$/.test(w) && qWords.has(w.replace(/IES$/, 'Y'))) || (/Y$/.test(w) && qWords.has(w.replace(/Y$/, 'IES')));
    const kinds = askedKindWords(q);
    const one = (w) => w.replace(/([^SUI])S$/, '$1');
    // ("what level of protein structure" asks by "structure")
    const levelOf = (w) => new RegExp(`\\b(?:what|which)\\s+(?:level|stage|state)\\s+of\\s+(?:[a-z]+\\s+){0,2}${one(w).replace(/[^A-Z]/g, '')}s?\\b`, 'i').test(q);
    // ("which of the four fundamental interactions")
    const oneOf = (w) => new RegExp(`\\bwhich\\s+(?:one\\s+)?of\\s+(?!the\\s+following)(?:[a-z0-9'’-]+\\s+){1,5}?${one(w).replace(/[^A-Z]/g, '')}s?\\b`, 'i').test(q);
    const askedBy = (w) => w.length >= 3 && (asksForThing(q, w) || asksForThing(q, one(w)) || levelOf(w) || oneOf(w) || ((kinds.has(w) || kinds.has(one(w))) && lastAsked(q, w)));
    const same = (a, b) => a.length === b.length && a.every((w, i) => w === b[i] || (w.length >= 4 && w.replace(/'?S?$/, '') === b[i].replace(/'?S?$/, '')) || w.replace(/'S?$/, '') === b[i].replace(/'S?$/, ''));
    const mainLast = wordsOf(question.answer.text).map(one);
    let best = null;
    for (const key of [question.answer.text, ...(question.answer.accept || [])]) {
      if (!key || isNote(key) || isMathAnswer(key) || /[,;=+!]|\b(?:and|or)\b/i.test(key)) continue;
      // ("work" is only half a word of the WORK-ENERGY THEOREM)
      if (/^[-–]/.test(String(key).trim().slice(String(typed).trim().length)) && String(key).trim().toLowerCase().startsWith(String(typed).trim().toLowerCase())) continue;
      // ("5" isn't part of "-5 magnitude")
      if (signConflict(typed, key)) continue;
      const kt = wordsOf(key);
      if (kt.length <= tt.length || kt.length > 6) continue;
      const n = tt.length;
      if (same(tt, kt.slice(0, n)) && kt.slice(n).every((w) => (w.length >= 3 && said(w)) || /^(?:OF|A|AN)$/.test(w))) {
        const left = kt.slice(n), last = one(left[left.length - 1]), end = tt[n - 1];
        const named = tt.some((w) => { const bare = w.replace(/'S?$/, ''); return KIND_NAMES.has(bare) || (/'S?$/.test(w) && !NOT_NAMES.has(bare)); });
        // Which of his laws ("Kepler's" for KEPLER'S FIRST LAW, "Kirchhoff's"
        // for KIRCHHOFF'S JUNCTION RULE)
        if ([...left, n === 1 ? mainLast[1] : ''].some((w) => /^(?:FIRST|SECOND|THIRD|FOURTH|FIFTH|\d(?:ST|ND|RD|TH))$/.test(w)) || (left.length > 1 && /'S?$|^KIRCHH?OFFS?$/.test(end) && /^(?:JUNCTION|LOOP|POINT|CURRENT|VOLTAGE)$/.test(left[0]))) { best = 'close'; continue; }
        // ("Fick's" for FICK'S LAW OF DIFFUSION, "special" for the SPECIAL
        // THEORY OF RELATIVITY on "what theory"; "conservation" isn't
        // CONSERVATION OF ENERGY)
        if (left.indexOf('OF') > 0 && !tt.includes('OF') && /^(?:LAW|THEORY|THEOREM|EQUATION|PRINCIPLE|RULE|MODEL)$/.test(left[0]) && (named || askedBy(left[0])) && !KIND_NOT_ALONE.has(end) && !PART_NOT_ALONE.has(end)) return 'right';
        if (/^(?:OF|THE|A|AN|AND|FOR|IN|TO|BY)$/.test(end) || tt.includes('OF') || left.some((w) => /^(?:THE|A|AN|OF|FOR|AND)$/.test(w))) { best = 'close'; continue; }
        // "sulfuric" (never "carbon" for CARBONIC, nor "amino")
        const acid = last === 'ACID' && left.length === 1 && /(?:IC|OUS)$/.test(end) && end.length >= 5 && !PART_NOT_ALONE.has(end);
        const ion = last === 'ION' && left.length === 1;
        const kindWord = last !== 'ACID' && left.every((w, i) => PART_KINDS.has(w) || PART_KINDS.has(one(w)) || (i < left.length - 1 && PART_BETWEEN.test(w)));
        // ("48 cubic" for 48 CUBIC UNITS, "1500 feet below sea")
        if (/^\d/.test(tt[0]) && /^(?:UNIT|YEAR|LEVEL)$/.test(last)) continue;
        // An accept's own words count only when it is the key by another
        // name ("stationary" for the CRITICAL POINT accepted as a stationary
        // point), not another kind of thing ("relative" for SPECIFIC GRAVITY,
        // accepted as relative density). The same name in another shape is
        // the key's ("gravitational" for GRAVITY when a force is asked for,
        // "Holliday" for the HOLLIDAY JUNCTION also called a structure).
        const sameName = tt.every((w) => mainLast.some((m) => m === w || (w.length >= 4 && m.length >= 4 && m.slice(0, 4) === w.slice(0, 4))));
        if (key !== question.answer.text && !acid && !named && !mainLast.includes(last) && !sameName) { best = 'close'; continue; }
        // ("absolute" for TEMPERATURE accepted as absolute temperature: the
        // key itself is the part left off; "radioactive decay" is no heat)
        if ((mainLast.length === 1 && !/\s/.test(question.answer.text.trim()) && left.map(one).includes(mainLast[0])) || end === 'DECAY') { best = 'close'; continue; }
        const asked = askedBy(left[left.length - 1]);
        const distinct = tt.some((w) => {
          const bare = w.replace(/'S?$/, '');
          return KIND_NAMES.has(bare) || (!PART_NOT_ALONE.has(bare) && !said(w) && bare.length >= 3);
        });
        if ((acid && (asked || distinct)) || (ion && asked) || (kindWord && (asked || distinct))) return 'right';
        best = 'close';
      } else if (same(tt, kt.slice(-n))) {
        const left = kt.slice(0, -n);
        if (left.length === 2 && left[1] === 'OF' && /^(?:HENLE|ODDI|LANGERHANS|HIS|SCHLEMM|WILLIS)$/.test(tt.join(' '))) return 'right';
        if (!left.every((w) => said(w) || /^(?:OF|THE)$/.test(w))) continue;
        const label = (left.length === 1 && PART_LABELS.test(left[0])) || left.join(' ') === 'DNA POLYMERASE';
        // (the key's own name only: "refraction" isn't SNELL'S LAW, though
        // "law of refraction" is; nor "five" the RULE OF FIVE)
        const of = PART_OF.test(left[0]) && key === question.answer.text && !tt.some((w) => /^\d|^(?:ONE|TWO|THREE|FOUR|FIVE|SIX)$/.test(w)) && left.length > 1 && left.slice(1).every((w) => /^(?:OF|THE)$/.test(w));
        // "second law" for KEPLER'S SECOND LAW on "Which of Kepler's laws"
        const whose = left.length === 1 && /'S?$/.test(left[0]) && /^(?:FIRST|SECOND|THIRD|FOURTH|FIFTH|ZEROTH)$/.test(tt[0]);
        const name = left[0] === 'AURORA' || (left.length === 2 && left[1] === 'OF' && PART_OF_NAME.test(left[0]));
        if (((label || of) && askedBy(left[label ? left.length - 1 : 0])) || whose || name) return 'right';
        if (tt.every((w) => w.length >= 3)) best = 'close';
      } else {
        // the middle: "third" for NEWTON'S THIRD LAW on "which of Newton's laws"
        const at = kt.findIndex((w, i) => i > 0 && same(tt, kt.slice(i, i + n)));
        if (at < 1) continue;
        const left = [...kt.slice(0, at), ...kt.slice(at + n)];
        if (!left.every((w) => said(w) || /^(?:OF|THE)$/.test(w))) continue;
        if (n === 1 && /^(?:FIRST|SECOND|THIRD|FOURTH|FIFTH|ZEROTH)$/.test(tt[0]) && /'S?$/.test(kt[0]) && /^(?:LAW|POSTULATE)S?$/.test(kt[at + 1] || '')) return 'right';
        if (tt.every((w) => w.length >= 4)) best = 'close';
      }
    }
    return best;
  }
  // The question asks by this very word, not by one it only describes ("what
  // acid", "which plant cell organelle" asks for an organelle).
  function lastAsked(q, w) {
    const one = w.replace(/S$/, '').replace(/[^A-Z]/g, '');
    return one.length >= 3 && new RegExp(`\\b(?:what|which)\\s+(?:[a-z0-9'’,-]+\\s+){0,5}?${one}s?\\b(?!\\s+(?:[a-z-]+\\s+)?(?:structure|component|process|property|phenomenon|term|name)\\b)`, 'i').test(q);
  }
  function secondChance(question, userInput) {
    const a = question.answer;
    const typed = String(userInput || '').trim();
    if (!typed || !a || !a.text) return null;
    const q = question.question || '';
    const keys = [a.text, ...(a.accept || [])].filter((k) => k && !isNote(k));
    const RIGHT = { correct: true, matched: 'lenient', rejected: false };
    const CLOSE = { correct: false, matched: null, rejected: false, close: true };
    const withKeys = (fn, extra) => ({ ...question, answer: { ...a, text: fn(a.text), accept: [...(a.accept || []).map((x) => (isNote(x) ? x : fn(x))), ...(extra || [])] } });
    const same = (x) => x;
    // rewritten answers to grade again, in order, after the direct checks
    const tries = [];
    const attempt = (t2, q2, verdict) => { tries.push([t2, q2, verdict || RIGHT]); };

    // "none of them", "none are true" for NONE. A bare 0 is right when the
    // question numbers its items ("Which of the following ... 1) ... 2) ...",
    // where 0 is "none of the numbers"), and Close otherwise.
    if (keys.some((k) => NONE_KEY_RE.test(normalize(withoutEndNote(k))))) {
      if (NONE_TYPED_RE.test(typed)) return RIGHT;
      if (/^(?:0|zero)$/i.test(typed)) return detectItemCount(q) ? RIGHT : CLOSE;
    }
    // And the other way round: "none" where the packet writes the empty list
    // of items as 0 ("Identify all of the following three ... 1) ... 2) ...").
    // Not for "how many of the following", which asks for a number.
    if (NONE_TYPED_RE.test(typed) && keys.some((k) => /^0$/.test(normalize(withoutEndNote(k)))) && detectItemCount(q)
      && /\b(?:identify|select|list|name|give|choose|state)\b[^.?:]{0,40}\b(?:all|any|which)\b|\bwhich of the (?:following|\w+ following)\b/i.test(q) && !/\bhow many\b/i.test(q)) return RIGHT;

    // trailing zeros and a currency sign: "1.5" for "1.50 L", "100,000" for
    // "$100,000.00" (Close when the question asks for a precision)
    {
      const t2 = trimZeros(typed);
      if (t2 !== typed || keys.some((k) => trimZeros(k) !== k)) attempt(t2, withKeys(trimZeros), SIGFIG_RE.test(q) ? CLOSE : RIGHT);
    }

    // a constant of integration: given where the key has none it is right;
    // left out where the key has one, Close
    if (/\bintegra|\bantiderivative/i.test(q)) {
      const strip = (x) => String(x).replace(/\s*\+\s*(?:c|k|constant)\s*$/i, '');
      if (strip(typed) !== typed) attempt(strip(typed), withKeys(strip));
      else if (keys.some((k) => strip(k) !== k) && !/(^|[^A-Za-z])[ck]($|[^A-Za-z])/i.test(typed)) attempt(typed, withKeys(strip), CLOSE);
    }

    // "f(x) = sin x" answered "sin x"; "x^2 - 6x + 13 = 0" answered without "= 0"
    {
      const extra = [];
      for (const k of keys) {
        let m = String(k).match(/^\s*(?:[A-Za-z]'{0,2}\s*\(\s*[A-Za-z]\s*\)|d[a-z]\s*\/\s*d[a-z]|[a-z]'{1,2})\s*=\s*([^=]+)$/);
        if (m) extra.push(m[1].trim());
        m = String(k).match(/^([^=]*[+\-−–][^=]*?)\s*=\s*0\s*$/);
        if (m && !/=/.test(typed) && /\bequation\b/i.test(q)) extra.push(m[1].trim());
      }
      if (extra.length) attempt(typed, withKeys(same, extra));
    }

    // a number with a unit the question names, "units", or the thing counted
    // ("9 times" on "how many times …"), for a key that is the bare number
    const numericKeys = keys.map((k) => (SPELLED_VALUE[normalize(k)] != null ? String(SPELLED_VALUE[normalize(k)]) : k)).filter((k) => !/[A-Za-z]/.test(k) && /\d/.test(k));
    if (numericKeys.length) {
      const numQ = { ...question, answer: { ...a, text: numericKeys[0], accept: numericKeys.slice(1) } };
      const qWords = questionWordSet(q);
      const words = typed.split(/\s+/);
      for (let n = 1; n <= 2 && n < words.length; n++) {
        const head = words.slice(0, -n).join(' '), tail = words.slice(-n).map((w) => w.toUpperCase());
        if (!/\d/.test(head) || tail.some((w) => !/^[A-Z]+$/.test(w))) continue;
        const counted = new Set();
        const re = /\bhow\s+many\s+((?:[A-Za-z'’-]+\s+){0,3}[A-Za-z'’-]+)/gi;
        let m;
        while ((m = re.exec(q))) tokenize(m[1]).forEach((w) => { counted.add(w); counted.add(w.replace(/S$/, '')); counted.add(w + 'S'); });
        // ("80 squared" is 6400, not 80: "squared" needs a unit)
        if (tail.every((w) => /^(?:SQUARE|CUBIC|SQUARED|CUBED)$/.test(w))) continue;
        const shape = tail.filter((w) => !/^(?:SQUARE|CUBIC|SQUARED|CUBED)$/.test(w));
        const ofArea = tail.length !== shape.length;
        if (shape.every((w) => /^UNITS?$/.test(w)) || (!ofArea && tail.every((w) => counted.has(w)))) { attempt(head, numQ); continue; }
        if (!shape.every((w) => unitAsked(w, q, qWords))) continue;
        // the unit asked for, not one the question only mentions
        const wanted = askedUnits(q);
        const as = tailUnits(canonicalUnits('1 ' + words.slice(-n).join(' ').replace(/\b(square|cubic)\s+([a-z]+)/i, (x, p, u) => `${u} ${/^c/i.test(p) ? 'cubed' : 'squared'}`)).replace(/^1\s*/, ''));
        if (wanted.has(as) || (as === 'DEG' && [...wanted].some((u) => /^DEG/.test(u)))) attempt(head, numQ);
        else if (!wanted.size) attempt(head, numQ, quantityTakes(q, as) ? RIGHT : CLOSE);
      }
      // "6h", "14V": a unit symbol stuck to the number
      const glued = typed.match(/^([+\-−–]?[\d.,]+)([A-Za-z]{1,3})$/);
      if (glued && unitAsked(glued[2].toUpperCase(), q, qWords)) {
        const wanted = askedUnits(q);
        const as = tailUnits(canonicalUnits('1 ' + (UNIT_LETTERS[glued[2].toUpperCase()] || glued[2])).replace(/^1\s*/, ''));
        if (wanted.has(as)) attempt(glued[1], numQ);
        else if (!wanted.size) attempt(glued[1], numQ, quantityTakes(q, as) ? RIGHT : CLOSE);
      }
    }

    // small stand-ins: "x 10^" for "× 10^", "pi squared", a ratio as "11:10"
    {
      let t2 = typed.replace(/\s+x\s+(?=10\s*\^)/i, ' × ').replace(/(\S)\s+squared\b/gi, '$1^2').replace(/(\S)\s+cubed\b/gi, '$1^3');
      if (/\bratios?\b|\bodds\b/i.test(q)) t2 = t2.replace(/^(\d+)\s*(?::|\bto\b)\s*(\d+)$/i, '$1/$2');
      if (t2 !== typed) attempt(t2, question);
    }

    // a unit after an expression: "sqrt(k)/7" for "(√k / 7) HERTZ"
    {
      const extra = [];
      let t2 = typed;
      for (const k of keys) {
        const m = String(k).trim().match(/^(.*[^A-Za-z\s*\/^·+\-−–=])\s*([A-Za-zΩ°]+(?:\s+PER\s+[A-Za-z]+)?)$/i);
        if (!m || !/[√π()^]|sqrt|pi/i.test(m[1])) continue;
        const sym = unitSymbol(m[2].toUpperCase());
        if (!sym) continue;
        let body = m[1].trim();
        if (/^\(.*\)$/.test(body) && !/\).*\(/.test(body.slice(1, -1))) body = body.slice(1, -1).trim();
        extra.push(body);
        const tm = typed.match(/^(.*[^A-Za-z\s])\s*([A-Za-zΩ°]+)$/);
        if (tm && unitSymbol(tm[2].toUpperCase()) === sym) t2 = tm[1].trim();
      }
      if (extra.length) attempt(t2, withKeys(same, extra));
    }

    // one quantity with another SI prefix or in scientific notation: "1.2 kPa"
    // for "1200" on a question in pascals, "0.025 kg" for "25 GRAMS",
    // "360000 joules" for "360 KJ", "2.07 x 10^2 J" for "207 J"
    {
      const tq = siQuantity(typed);
      if (tq && !SIGFIG_RE.test(q)) {
        const eq = (x, y) => Math.abs(x - y) <= 1e-9 * Math.max(Math.abs(x), Math.abs(y)) && (x !== 0 || y === 0);
        for (const k of keys) {
          const kq = siQuantity(k);
          if (!kq) continue;
          if (tq.base && kq.base === tq.base && eq(tq.value, kq.value) && (tq.factor !== kq.factor || String(tq.raw) !== String(kq.raw))) return RIGHT;
          if (tq.base && !kq.base && tq.factor !== 1) {
            // a bare-number key in the unit the question asks in (not one it
            // only mentions)
            const re = /\b(?:in|how\s+many|number\s+of|nearest(?:\s+whole)?(?:\s+number\s+of)?)\s+(?:units\s+of\s+)?([A-Za-zΩμµ-]+)(?!\s+(?:per|squared|cubed)\b|\s*\/)/gi;
            let m;
            while ((m = re.exec(q))) {
              const u = siUnit(m[1]);
              if (u && u.base === tq.base && eq(tq.value, kq.value * u.factor)) return RIGHT;
            }
          }
          if (!tq.base && kq.base) {
            // a bare number in the unit the question asks in, for a key
            // written with another prefix: "5000" for "5 KJ" on "how many
            // joules", "500" for "5 x 10^-7 m" on "in nanometers". Only a
            // unit the question asks in ("in", "how many", "number of",
            // "nearest"), never one it just mentions.
            const re = /\b(?:in|how\s+many|number\s+of|nearest(?:\s+whole)?(?:\s+number\s+of)?)\s+(?:units\s+of\s+)?([A-Za-zΩμµ-]+)/gi;
            let m;
            while ((m = re.exec(q))) {
              const u = siUnit(m[1]);
              if (u && u.base === kq.base && u.factor !== kq.factor && eq(tq.value * u.factor, kq.value)) return RIGHT;
            }
          }
          if (!tq.base && !kq.base && eq(tq.value, kq.value) && /\^|e/i.test(typed + k) && trimZeros(typed) !== trimZeros(k)) return RIGHT;
        }
      }
    }

    // percent, fraction and decimal of one value: "50%" for 1/2 (Close when
    // the question asks for a fraction or decimal), "0.48" for 48% (Close
    // when it asks for a percent)
    {
      const tp = typed.match(PERCENT_RE);
      const tv = tp ? numberValue(tp[1]) : numberValue(typed);
      if (tv != null) {
        const asksPercent = /\bpercent|%/i.test(q);
        const eq = (x, y) => Math.abs(x - y) <= 1e-9 * Math.max(1, Math.abs(y));
        for (const k of keys) {
          const kp = String(k).trim().match(PERCENT_RE);
          const kv = kp ? numberValue(kp[1]) : numberValue(k);
          if (kv == null) continue;
          if (tp && !kp && !asksPercent && kv > 0 && kv <= 1 && eq(tv / 100, kv)) {
            return /\b(?:as\s+a|in)\s+(?:reduced\s+|simplest\s+|common\s+)?(?:fraction|decimal)|\bwhat\s+fraction\b/i.test(q) ? CLOSE : RIGHT;
          }
          if (!tp && tv > 0 && tv <= 1 && (kp || asksPercent) && kv > 1 && eq(tv * 100, kv)) return asksPercent ? CLOSE : RIGHT;
        }
      }
    }

    // a fraction not in lowest terms is Close: "3/6" for 1/2
    {
      const f = typed.match(/^([+\-−–]?)\s*(\d+)\s*\/\s*(\d+)$/);
      if (f && +f[3] !== 0 && gcd(BigInt(f[2]), BigInt(f[3])) !== 1n) {
        const tv = numberValue(typed);
        if (keys.some((k) => { const kv = numberValue(k); return kv != null && Math.abs(kv - tv) < 1e-12; })) return CLOSE;
      }
    }

    // a hyphen the key doesn't have: "counter-current" for COUNTERCURRENT
    if (/[A-Za-z]-[A-Za-z]/.test(typed) && /^[A-Za-z' -]+$/.test(typed)) {
      attempt(typed.replace(/([A-Za-z])-(?=[A-Za-z])/g, '$1'), question);
    }

    // signs said or placed another way: "negative one", "1-" for a charge,
    // "2" for "+2", "1e-15" for "10^-15"
    {
      const m = typed.match(/^(negative|minus|positive|plus)\s+([a-z]+)$/i);
      if (m && SPELLED_VALUE[m[2].toUpperCase()] != null) attempt((/^(?:negative|minus)$/i.test(m[1]) ? '-' : '+') + SPELLED_VALUE[m[2].toUpperCase()], question);
      const tail = typed.match(/^(\d+(?:\.\d+)?)\s*([+\-−])$/);
      if (tail && /\bcharges?\b|\boxidation\b|\bions?\b|\bvalenc/i.test(q)) attempt(tail[2] + tail[1], question);
      if (/^\d/.test(typed) && keys.some((k) => /^\s*\+\s*\d/.test(k))) attempt('+' + typed, question);
      const sci = typed.match(/^1(?:\.0+)?\s*(?:e|(?:x|×|\*)\s*10\s*\^)\s*\(?([+\-−]?\d+)\)?$/i);
      if (sci) attempt('10^' + sci[1], question);
    }

    // the abbreviation a key gives in brackets: "RFID" for "Radio Frequency
    // Identification Device (RFID)"
    for (const k of keys) {
      const m = String(k).match(/^(.+?)\s*\(([A-Za-z]{2,7})\)\s*$/);
      if (!m || normalize(typed) !== m[2].toUpperCase()) continue;
      // (the bracket after the last of several things is about that one alone:
      // "radio" isn't "NOCTILUCENT; 50-70°; Y (RADIO)", nor "RNA" the key "DNA
      // AND RNA". One joined to its word is a piece of it, and a Roman numeral
      // is a charge, "II" isn't "TETRAAMMINECOPPER(II)", unless the question
      // asks for the oxidation state)
      const charge = /^[IVX]+$/i.test(m[2]);
      if (/[;,]|\sAND\s/i.test(m[1])) continue;
      if (charge ? !/[a-z] oxidation (?:state|number)/i.test(q) : !/\s\([^(]*$/.test(k)) continue;
      const initials = m[1].split(/[\s-]+/).filter(Boolean).map((w) => w[0].toUpperCase()).join('');
      if (initials.startsWith(m[2].toUpperCase()) || m[2] === m[2].toUpperCase()) return RIGHT;
    }

    // formulas and symbols for names, or names for formulas, also in a list
    // ("Tc and Pm", "co2", "NO3-" with its charge). A name where the question
    // asks for the formula or symbol is Close.
    {
      const t2 = formulasToNames(typed);
      const keyChanged = keys.some((k) => formulasToNames(k).changed);
      // (when only the key is rewritten, the typed answer must be names: "co"
      // stays the two things it could be, not cobalt by way of the key "Co")
      const names = typed.split(LIST_SPLIT_RE).every((seg, i) => i % 2 || seg.trim().length >= 3);
      if (t2.changed || (keyChanged && names)) {
        attempt(t2.text, withKeys((k) => formulasToNames(k).text), !t2.changed && /\b(?:formula|symbol)s?\b/i.test(q) ? CLOSE : RIGHT);
      }
    }

    // a person by last name, when the question asks for a scientist or "who"
    // ("Lavoisier" for "Antoine Lavoisier"), unless it asks for the full name
    if (asksForPerson(q) && !/\b(?:full|first|given)\s+name\b/i.test(q) && /^[A-Za-z'’.-]+$/.test(typed) && typed.length >= 4) {
      for (const k of keys) {
        const w = String(k).trim().split(/\s+/);
        if (w.length < 2 || w.length > 4 || !w.every((x) => /^[A-Za-z'’.-]+$/.test(x))) continue;
        if (answerParts(k) || listItems(k)) continue;
        // (a thing named in the key isn't a person's last name)
        if (THING_WORDS.test(w[w.length - 1]) || /^(?:the|a|an)$/i.test(w[0])) continue;
        if (normEqual(typed, w[w.length - 1]) && !inQuestion(normalize(w[w.length - 1]), questionWordSet(q))) return RIGHT;
      }
    }

    // part of the key, when the question says the rest
    const part = partOfName(question, typed);
    if (part === 'right') return RIGHT;

    // words the question itself supplies, added to the key or left off its end
    if (!isMathAnswer(typed) && !/\d/.test(typed)) {
      const qWords = questionWordSet(q);
      const tt = tokenize(typed);
      const plain = (w) => w.length >= 3 && !/\d/.test(w) && !CHEMICAL_CLASS_RE.test(w) && !NEGATORS.has(w) && inQuestion(w, qWords);
      // what the question asks by, and what that is "of": "law" and
      // "thermodynamics" in "Which law of thermodynamics …"
      const kinds = new Set(askedKindWords(q));
      {
        const qt = normalize(q).split(' ');
        qt.forEach((w, i) => {
          if (!kinds.has(w) || qt[i + 1] !== 'OF') return;
          let j = i + 2;
          while (j < qt.length && /^(?:THE|A|AN)$/.test(qt[j])) j++;
          if (qt[j] && qt[j].length >= 4) kinds.add('OF:' + qt[j]);
        });
      }
      const fold = (w) => [w, w + 'S', w + 'ING', w.replace(/S$/, ''), w.replace(/ING$/, ''), w.replace(/ES$/, '')];
      const asked = (w) => w.length >= 3 && !CHEMICAL_CLASS_RE.test(w) && fold(w).some((x) => kinds.has(x) || kinds.has('OF:' + x));
      const listQuestion = !!detectItemCount(q) || /,|;|\band\b/i.test(typed);
      for (const k of keys) {
        if (isMathAnswer(k) || /\d/.test(k) || answerParts(k) || listItems(k)) continue;
        const kt = tokenize(k);
        if (!kt.length || !tt.length || kt.length === tt.length) continue;
        if (tt.length > kt.length && tt.length - kt.length <= 3) {
          // the key with more around it: "second law of thermodynamics" for SECOND LAW
          const nk = kt.join(' ');
          for (let i = 0; i + kt.length <= tt.length; i++) {
            if (tt.slice(i, i + kt.length).join(' ') !== nk) continue;
            const extras = [...tt.slice(0, i), ...tt.slice(i + kt.length)];
            const near = (w) => kt.some((x) => x !== w && x.length >= 4 && w.length >= 4 && levenshtein(x, w) <= 2);
            if (!listQuestion && extras.every((w) => asked(w) && !near(w)) && kt.some((w) => w.length >= 3)) return RIGHT;
          }
        } else if (kt.length > tt.length && kt.length - tt.length <= 3) {
          // the key without its last words, when the question says them:
          // "X" for X CHROMOSOME on "On what chromosome …"
          const head = kt.slice(0, tt.length), dropped = kt.slice(tt.length);
          // (a word the question only mentions is not enough: "lanthanides"
          // for LANTHANIDE CONTRACTION; that is Close)
          if (listQuestion || !dropped.every(plain)) continue;
          const byKind = !/^(?:OF|THE|A|AND|FOR|IN|TO)$/.test(head[head.length - 1])
            && dropped.every((w) => fold(w).some((x) => kinds.has(x) || kinds.has('OF:' + x) || asksForThing(q, x)));
          const solid = head.some((w) => w.length >= 4) || dropped.every((w) => kinds.has(w));
          if (solid && (head.join(' ') === tt.join(' ') || (head.some((w) => w.length >= 4) && lenientWordMatch(tt.join(' '), head.join(' ')) === 'exact'))) return byKind ? RIGHT : CLOSE;
        }
      }
    }

    for (const [t2, q2, verdict] of tries) {
      if (t2 === typed && q2 === question) continue;
      const r = checkAnswerCore(q2, t2);
      if (r.rejected) return null;
      if (r.correct) return verdict;
    }
    return part === 'close' ? CLOSE : null;
  }
  // One item number for a key that names several ("3" for "2, 1, 3"). A digit
  // of an accept's formulas ("CAM, C4, C3") let it through until December 22, 2026.
  function loneItemNumber(question, typed) {
    const one = String(typed == null ? '' : typed).trim().match(/^\(?([1-9])[).]?$/);
    if (!one || !/^\s*[1-9](?:\s*(?:,|and|&|,\s*and)\s*[1-9])+\s*$/i.test(question.answer.text)) return false;
    return !(question.answer.accept || []).some((x) => String(x).trim().replace(/\s+only$/i, '') === one[1]);
  }
  // The same for a short answer: one that reads letter for letter like the
  // key or an accept, but with a sign, slash or comparison changed, moved or
  // left out, isn't it ("6+2√3" for 6-2√3, "(2, -5)" for (2, 5), "-√10" for
  // √10 and "2n+2" for 2n-2 all passed until December 23, 2026). A mark left
  // out is Close ("8π 16" for 8π + 16); another one is wrong. Returns the
  // verdict, or null when nothing differs.
  const lettersOnly = (t) => normalize(t).replace(/\b(?:AND|OR|THE|IS)\b/g, ' ').replace(/[^A-Z0-9Α-Ωα-ω.]+/g, '');
  const markItems = (t) => {
    // items, split where no bracket is open
    const out = [''];
    let depth = 0;
    for (const c of markText(t).replace(/\s+and\s+(?!-?\s*\d+\/\d)/gi, ', ')) {
      if ('([{'.includes(c)) depth++;
      else if (')]}'.includes(c)) depth = Math.max(0, depth - 1);
      if (!depth && (c === ',' || c === ';')) out.push(''); else out[out.length - 1] += c;
    }
    return out.map((x) => x.trim()).filter(Boolean);
  };
  function marksConflict(question, userInput) {
    // "Fe+3" is another way to write Fe^(3+)
    const typed = String(userInput || '').trim().replace(/^([A-Z][a-z]?)\s*([+-])\s*(\d)$/, (m, e, sg, n) => (/\^\(?\d?[+−–-]\)?/.test(question.answer.text) ? `${e}${n}${sg}` : m));
    if (!/[+\-−–/<>≤≥±=]|\b(?:plus|minus|negative|over|per|than)\b/i.test(typed + question.answer.text + (question.answer.accept || []).join())) return null;
    const mine = lettersOnly(markText(typed));
    // ("1-" for a charge of -1 and "+3" for 3 have rules of their own)
    if (!mine || /^\s*[+-]?\s*[\d.,]+\s*[+-]?\s*$/.test(markText(typed))) return null;
    let worst = null;
    for (const k of [question.answer.text, ...(question.answer.accept || [])]) {
      const text = String(k || '');
      if (lettersOnly(markText(text)) !== mine) continue;
      const same = sameItemMarks(typed, text);
      // (a label's colon typed without its space, "1:√2" for "1: √2")
      if (same !== true && /[\w)]:\s/.test(text) && sameItemMarks(typed.replace(/:\s*/g, ': '), text) === true) return null;
      if (same === true || mathEquivalent(typed, text, question.question) || canonicalUnits(typed) === canonicalUnits(text)) return null;
      worst = worst === 'close' || same === 'close' ? 'close' : 'wrong';
    }
    return worst;
  }
  function sameItemMarks(typed, text) {
    const a = markItems(typed);
    const b = markItems(text);
    if (a.length !== b.length) return sameMarks(typed, text) || (fewerMarks(typed, text) ? 'close' : false);
    const left = b.slice();
    let close = false;
    for (const x of a) {
      const here = left.filter((y) => lettersOnly(x) === lettersOnly(y));
      let hit = here.find((y) => sameMarksInPlace(x, y));
      if (hit === undefined) { hit = here.find((y) => fewerMarks(x, y)); close = true; }
      if (hit === undefined) return false;
      left.splice(left.indexOf(hit), 1);
    }
    return close ? 'close' : true;
  }
  const marksAt = (t) => {
    const s = markText(t);
    // (an ion's charge has its own rule: chargeMissing)
    return mcMarks(t).map(([c, must, i, charge]) => [`${c}${lettersOnly(s.slice(0, i)).length}`, must && !charge]);
  };
  function sameMarksInPlace(x, y) {
    const must = (a, b) => a.every(([k, m]) => !m || b.some(([j]) => j === k));
    const a = marksAt(x);
    const b = marksAt(y);
    return must(a, b) && must(b, a);
  }
  // only marks left out, none added or changed
  function fewerMarks(x, y) {
    const b = marksAt(y).map((m) => m[0]);
    return marksAt(x).every(([k, m]) => !m || b.includes(k));
  }

  // "3 meters" for 3 M, 3 moles or a bare 3 on a question about molarity:
  // the M there is molar, not meters.
  function metersForMolar(question, typed) {
    if (!/\d\W*met(?:er|re)s?\W*$/i.test(typed)) return false;
    const all = [question.question, question.answer.text, ...(question.answer.accept || [])].join(' ');
    return /\bmolal/i.test(all) || !/met(?:er|re)s?\b|\d\s*(?:[cmkµμn]?m)\b/.test(all.replace(/\bMET(?:ER|RE)S?\b/g, 'meters')) && (/\bmol(?:ar|arity|e|es)?\b|concentration/i.test(all) || /\d\s*M\b/.test(all));
  }
  // A right answer with something else after it. "4 and hydrogen" for 4 (a
  // word the question uses may be added, but not as a second answer) is
  // Close; "2 only squared" is wrong.
  function extraAnswer(question, typed) {
    const keys = [question.answer.text, ...(question.answer.accept || [])].map(String);
    const sq = typed.match(/([A-Za-z]{3,})\s+(?:squared|cubed)\W*$/i);
    if (sq && keys.some((k) => new RegExp(`\\b${sq[1]}\\W*$`, 'i').test(k)) && !keys.some((k) => /squared|cubed|\^/i.test(k))) return 'wrong';
    // "5 volts" for 5 and -5 (the V was read as a second 5)
    const v = typed.match(/^\s*(\d[\d.]*)\s*(?:v|volts?)\s*$/i);
    if (v && !/[A-Za-z]/.test(question.answer.text) && !/\bvolts?\b|\bvoltage/i.test(question.question || '') && !checkAnswerInOrder(question, v[1]).correct) return 'wrong';
    // one thing more than a list has, and one the question itself names
    // ("Altair, Deneb, Vega" for the two stars besides Vega)
    const items = (t) => String(t).split(/\s*(?:[,;]\s*(?:and\b)?|\band\b)\s*/i).filter((x) => normalize(x));
    const said = items(typed);
    if (keys.length && said.length > 2 && keys.every((k) => items(k).length > 1 || !/\s/.test(k)) && said.length > Math.max(...keys.map((k) => items(k).length))) {
      const words = (t) => tokenize(t).map((w) => w.replace(/S$/, ''));
      const have = new Set(keys.flatMap(words));
      const named = new Set(words(question.question || ''));
      if (said.some((x) => words(x).length && words(x).every((w) => /^[A-Z]{3,}$/.test(w) && named.has(w) && !have.has(w)))) return 'close';
    }
    const m = typed.match(/^(.*\S)\s*(?:[,;&]|\s(?:and|or)\s)\s*(\S.*)$/i);
    if (!m || keys.some((k) => /[,;&/]|\b(?:and|or|all|both)\b/i.test(k)) || /[,;&]|\band\b/i.test(m[1])) return null;
    const single = (t) => tokenize(t).map((w) => w.replace(/S$/, ''));
    const inKeys = new Set(keys.flatMap((k) => tokenize(k).map((w) => w.replace(/S$/, ''))));
    const inQuestion = new Set(tokenize(question.question || '').map((w) => w.replace(/S$/, '')));
    // (either side: "actin and myosin" for MYOSIN too)
    return [m[2], m[1]].some((side) => {
      const extra = single(side);
      return extra.length && extra.every((w) => /^[A-Z]{3,}$/.test(w) && inQuestion.has(w) && !inKeys.has(w)) && !unitSymbol(extra[0]);
    }) ? 'close' : null;
  }
  // "-2" for 2 (accepted as "SQUARE", which reads as a power).
  function signOfNumber(question, typed) {
    const one = (t) => {
      const x = markText(t).replace(/\s+/g, '').match(/^([+-]?)(\d[\d,]*(?:\.\d+)?|\.\d+)([+-]?)$/);
      return x && { v: x[2], neg: x[1] === '-' || x[3] === '-' };
    };
    const t = one(typed);
    if (!t || !t.neg) return false;
    const keys = [question.answer.text, ...(question.answer.accept || [])].map(one).filter((k) => k && k.v === t.v);
    return keys.length > 0 && keys.every((k) => !k.neg);
  }
  // ".5 and -7.5" for 7.5 and -7.5: a number typed with a bare point has to
  // be one of the key's.
  function strayDecimal(question, typed) {
    const barePoints = (re) => [...String(typed).matchAll(re)].map((m) => m[1]);
    const some = barePoints(/(?:^|[^\w.)])(\.\d+)/g);
    // "100" for .100
    const n = String(typed).trim();
    if (/^\d+$/.test(n)) {
      const all = [question.answer.text, ...(question.answer.accept || [])].map((k) => String(k).trim());
      if (all.some((k) => k === `.${n}`) && !all.some((k) => new RegExp(`(?:^|[^\\d.])${n}(?![\\d.])`).test(k))) return true;
    }
    if (!some.length) return false;
    // "+ .7x" for + 7x
    const texts = [question.answer.text, ...(question.answer.accept || [])].map(String);
    if (barePoints(/(?:^|[^\w.)])(\.\d+[A-Za-z(√])/g).some((x) => texts.some((k) => new RegExp(`(?:^|[^\\d.])${x.slice(1).replace(/\W$/, '\\$&')}`, 'i').test(k)) && !texts.some((k) => k.toLowerCase().includes(x.toLowerCase())))) return true;
    // ".18" for 18 (the point was read as the end of a sentence)
    const alone = numberValue(String(typed).trim());
    if (alone != null) {
      if (!/^\.\d+$/.test(n)) return false;
      const whole = String(typed).trim().replace(/^\./, '');
      return [question.answer.text, ...(question.answer.accept || [])].some((k) => new RegExp(`^\\W*${whole}(?![\\d.%])`).test(String(k)))
        && ![question.answer.text, ...(question.answer.accept || [])].some((k) => new RegExp(`(?:^|[^\\d])0?\\.${whole}`).test(String(k)));
    }
    const keys = [question.answer.text, ...(question.answer.accept || [])].join(' ; ');
    if (/\d\s*\/\s*\d|[%½¼¾]|percent/i.test(keys)) return false;
    const have = new Set((keys.match(/\d*\.?\d+/g) || []).map(Number));
    return some.some((x) => !have.has(Number(x)));
  }
  // "uranium" for URACIL, which is also accepted as U: the symbol there isn't
  // the element's. And "nitrogen dioxide" for the NITRO group, NO2.
  function otherThingsSymbol(question, typed) {
    const t = String(typed).trim().toUpperCase();
    const sym = ELEMENT_NAMES.byName[t];
    const main = String(question.answer.text).toUpperCase();
    const keys = [question.answer.text, ...(question.answer.accept || [])].map((k) => String(k).trim());
    if (sym) return /[A-Z]{3}/.test(main) && !keys.some((k) => k.toUpperCase().includes(t)) && keys.slice(1).some((k) => k.toUpperCase() === sym.toUpperCase());
    return /\bgroup\b/i.test(question.question || '') && /^[A-Z]+$/.test(main) && /\b(?:MON|DI|TRI)?OXIDE$/.test(t) && !/OXIDE/.test(keys.join(' ').toUpperCase());
  }
  // "neutrons" for NEUTRON STAR, "electrons" for ELECTRON MICROSCOPE: the
  // particles, not the thing named after them.
  const NAMED_AFTER_RE = /^(?:.* )?(?:ELECTRON|PROTON|NEUTRON|POSITRON|MUON|PHOTON|NEUTRINO|ION|RAY|CLOUD|BUBBLE|CELL|WAVE|ATOM|QUARK)S$/;
  function namedAfterOnly(question, typed) {
    const t = normalize(typed);
    if (!NAMED_AFTER_RE.test(t)) return false;
    const one = t.slice(0, -1);
    const keys = [question.answer.text, ...(question.answer.accept || [])].flatMap((k) => [normalize(k), ...keyVariants(k).map((v) => normalize(v))]);
    return keys.some((k) => k.startsWith(`${one} `)) && !keys.some((k) => k === one || k === t || k.startsWith(`${t} `) || k.endsWith(` ${one}`) || k.endsWith(` ${t}`));
  }
  // "1 and 2" for "1 – MoP; 2 – PLATINUM", the answers to two numbered
  // questions: only their numbers.
  function onlyPartNumbers(question, typed) {
    if (!/\b1\s*[.):][^?]*\?\s*2\s*[.):]/.test(question.question || '') || !/^\s*1(?:\s*(?:,|;|and|&)\s*(?:and\s+)?\d)+\s*$/i.test(typed)) return false;
    return ![question.answer.text, ...(question.answer.accept || [])].some((k) => /\d/.test(String(k).replace(/(^|[;,]\s*|\s)\(?\d\s*(?:[).:]|[–—-]\s)/g, '$1')));
  }
  // "1:3" for 3 (3 to 1)
  function ratioTurned(question, typed) {
    const m = String(typed).trim().match(/^1\s*(?::|,|to\b)\s*(\d+(?:\.\d+)?)$/i);
    if (!m || +m[1] === 1 || detectItemCount(question.question)) return false;
    const keys = [question.answer.text, ...(question.answer.accept || [])].map((k) => String(k).trim());
    return keys.some((k) => new RegExp(`^${m[1].replace('.', '\\.')}(?:\\s*(?::|to\\b)\\s*1)?$`, 'i').test(k)) && !keys.some((k) => /^1\s*(?::|,|\/|to\b|and\b)/i.test(k));
  }
  // The answer only says the question back. "GPS" for "What does GPS stand
  // for?", "Rb" for "What element has the symbol Rb?" and "15/8" for "Express
  // 15/8 as a decimal" are wrong; one or two of the question's own words that
  // are only part of the answer ("plant" for plant science = BOTANY on "the
  // study of the plant kingdom", "electron" for ELECTRON NEUTRINO) are Close,
  // unless all they leave off is the kind of thing the question names
  // ("organic" for the organic horizon on "what soil horizon").
  // All passed until December 23, 2026.
  const ECHO_SKIP = /^(?:THE|AN?|OF|OR|AND|ONLY|TO|IN|IS|ARE|IT|ITS|BE|ALL|THEM|THEY|THAT|JUST)$/;
  const ECHO_NUMBERS = /^(?:HALF|HALVE|THIRD|QUARTER|SAME|ZERO|ONE|TWO|THREE|FOUR|FIVE|SIX|SEVEN|EIGHT|NINE|TEN|ELEVEN|TWELVE|TWENTY|HUNDRED|THOUSAND|DOUBLE|TWICE)$/;
  const ECHO_PARTICLES = /^(?:ELECTRON|MUON|TAU|PROTON|NEUTRON|POSITRON)$/;
  const ECHO_KIND = /^(?:EXPERIMENT|EFFECT|LAW|PRINCIPLE|THEOREM|EQUATION|RULE|PROCESS|CYCLE|RELATION|RELATIONSHIP|HYPOTHESIS|PARADOX|CONJECTURE|POSTULATE|INEQUALITY|APPROXIMATION|PHENOMENON|LIMIT)$/;
  const SYMBOL_ASKED_RE = /\bstands?\s+for\b|\babbreviat|\bacronym|\binitials?\b|\bsymbol\b|\bletters\s+[A-Z]{2,}\b|\bname\s+(?:of|this|the|for)\b/i;
  const CONVERT_RE = /\bconvert|\bexpress|\bwrite\b|\brewrite|\bsimplif|\bin\s+terms\s+of\b|\bwhat\s+is\s+the\s+(?:exact\s+)?value\s+of\b|\bevaluate|\bhow\s+many\s+[\w ]{1,30}\s(?:is|are|equal)\b|\bequals?\s+how\s+many\b/i;
  function echoOfQuestion(question, typed) {
    const t = String(typed).trim().replace(/[.?!]+$/, '').replace(/^(?:the|an?)\s+/i, '');
    const q = String(question.question || '');
    const keys = [question.answer.text, ...(question.answer.accept || [])].map(String);
    if (!t || !q) return null;
    const norm = normalize(t);
    if (keys.some((k) => normalize(k) === norm || compactEqual(t, k))) return null;
    // the very symbol the question asks about
    const bare = t.replace(/^['"‘“]|['"’”]$/g, '');
    if (SYMBOL_ASKED_RE.test(q) && !/\s/.test(bare) && /[A-Za-z]/.test(bare) && !keys.some((k) => new RegExp(`(?:^|[^A-Za-z])${bare.replace(/[^\w]/g, '\\$&')}(?:[^a-z]|$)`).test(k))
      && q.split(/[\s,;:?!()"“”‘]+/).some((w) => { const x = w.replace(/^['‘]|(?:['’]s?|[.])+$/g, ''); return x && (x === bare || x === bare.replace(/s$/, '') || (x.length > 1 && x.toUpperCase() === bare.toUpperCase())) && (/^[A-Z][a-z]?$/.test(x) || /[A-Z].*[A-Z\d]/.test(x) || new RegExp(`\\b${x.replace(/[^\w]/g, '\\$&')}\\W+(?:even\\s+)?stands?\\s+for\\b`).test(q)); })) return 'wrong';
    // the expression or quantity to convert
    const values = (x) => (x.replace(/[−–]/g, '-').match(/\d+(?:\.\d+)?|\.\d+/g) || []).map(Number).join();
    const tight = (x) => x.replace(/[\s()]+/g, '').replace(/[−–]/g, '-').toLowerCase();
    if (CONVERT_RE.test(q) && /\d|\b(?:arc)?(?:sin|cos|tan|sec|csc|cot|log|ln)h?\b/i.test(t) && /[/^×*]|[A-Za-z]{2,}/.test(t) && tight(q).includes(tight(t)) && !keys.some((k) => values(t) && values(k) === values(t))) return 'wrong';
    // words of the question, and only part of the answer (a sign is not a
    // word: "beta- decay" is beta minus decay)
    if (/[-−–+](?=\s|$)/.test(t)) return null;
    const words = (x) => normalize(String(x).replace(/[-–/]/g, ' ')).split(' ').filter((w) => w && !ECHO_SKIP.test(w)).map((w) => w.replace(/(?:'S?|S)$/, ''));
    const mine = words(t);
    if (!mine.length || mine.some((w) => !/^[A-Z]{3,}$/.test(w))) return null;
    const asked = new Set(words(q));
    if (!mine.every((w) => asked.has(w)) || mine.every((w) => ECHO_NUMBERS.test(w))) return null;
    // (but not for two names in one accept, each also there on its own)
    const lump = (k) => k !== String(question.answer.text) && !/\band\b/i.test(k) && k.split(/\s*[;,]\s*/).some((x) => keys.includes(x));
    if (keys.some((k) => /[;,=]|\band\b/i.test(k) && !lump(k)) || detectItemCount(q)) return null;
    // (one of the choices it offers: "a plane mirror, a concave spherical
    // mirror or a convex one")
    const choices = q.match(/[^.?!:]*\bor\b[^.?!]*|:[^?]*[,;][^?]*/gi) || [];
    if (choices.some((c) => { const have = new Set(words(c)); return mine.every((w) => have.has(w)); })) return null;
    const same = (a) => a.length === mine.length && a.every((w) => mine.includes(w));
    if (keys.some((k) => keyVariants(k).some((v) => same(words(v)) || same(words(v).filter((w) => !/^(?:DIRECTION|COLOR|COLOUR|SIDE)$/.test(w)))))) return null;
    // "cells" for GUARD (CELLS), "law" for BOYLE'S (LAW)
    if (keys.some((k) => (k.match(/\(([^()]*)\)/g) || []).some((b) => same(words(b)))) && !keys.some((k) => same(words(k.replace(/\([^()]*\)/g, ' '))))) return 'wrong';
    // only the kind of thing asked for ("speed" for the speed of light)
    const kinds = new Set([...askedKindWords(q)].map((w) => w.replace(/S$/, '')));
    if (mine.every((w) => kinds.has(w))) return 'close';
    // the answer and the kind it is ("smooth muscle" for SMOOTH)
    const noKind = mine.filter((w) => !kinds.has(w));
    if (noKind.length < mine.length && keys.some((k) => keyVariants(k).some((v) => { const h = words(v); return !/^A\s\S+$/.test(v) && h.length === noKind.length && h.every((w) => noKind.includes(w)); }))) return null;
    // (a name made of the question's own words, "law of equal areas" on "What
    // law says … equal areas …?", has to be given with its "law")
    const main = words(question.answer.text);
    const kindOnlyLeft = keys.some((k) => keyVariants(k).some((v) => {
      const have = words(v);
      if (k !== String(question.answer.text) && !main.some((w) => mine.includes(w)) && have.some((w) => /^(?:LAW|PRINCIPLE|THEORY|CLOUD)$/.test(w))) return false;
      const at = have.indexOf(mine[0]);
      if (at < 0 || !mine.every((w, i) => have[at + i] === w)) return false;
      const left = have.filter((w, i) => i < at || i >= at + mine.length);
      if (mine.length === 1 && ECHO_PARTICLES.test(mine[0])) return left.every((w) => kinds.has(w));
      return left.length > 0 && left.every((w) => asked.has(w) || ECHO_KIND.test(w));
    }));
    return kindOnlyLeft ? null : 'close';
  }
  // "Name all of the following 4 cells that are leukocytes: neutrophil;
  // basophil; melanocyte; macrophage": one the key leaves out makes the
  // answer wrong, separated by commas or not.
  function namesUnkeyedChoice(question, typed) {
    const q = String(question.question || '');
    const list = q.match(/\bfollowing\b[^:]*:\s*([^?]+?)\s*[.?]?\s*$/i) || q.match(/^([^:]*;[^:]*)$/);
    const text = list ? list[1] : (q.match(/\bfollowing\b[^?]*\?\s*([^?]*;[^?]*)$/i) || [])[1];
    if (!text || detectItemCount(q)) return false;
    const items = text.split(/;/.test(text) ? /\s*;\s*,?\s*/ : /\s*,\s*(?:and\s+|or\s+)?|\s+(?:and|or)\s+/).map((x) => normalize(x.replace(/^(?:and|or)\s+/i, '').replace(/\.$/, ''))).filter(Boolean);
    if (items.length < 3 || items.some((x) => !/[A-Z]{2}/.test(x) && !/^[A-Z][A-Z\d]*$/.test(x))) return false;
    const keys = ` ${[question.answer.text, ...(question.answer.accept || [])].map((k) => normalize(k)).join(' | ')} `;
    if (/^\s*(?:all|none|any)\b/i.test(question.answer.text)) return false;
    const inKey = items.filter((x) => keys.includes(` ${x} `));
    if (!inKey.length || inKey.length === items.length) return false;
    let line = ` ${normalize(typed)} `;
    for (const x of inKey.sort((a, b) => b.length - a.length)) line = line.split(` ${x} `).join('  ');
    return items.some((x) => !inKey.includes(x) && line.includes(` ${x} `));
  }
  // "4" for 4 : π, one side of a ratio (4 does say 4 : 1).
  function halfOfRatio(question, typed) {
    const n = String(typed).trim();
    if (!/^\d+(?:\.\d+)?$/.test(n)) return false;
    const keys = [question.answer.text, ...(question.answer.accept || [])].map((k) => String(k).trim());
    const starts = (k) => k.startsWith(n) && !/^[\d.]/.test(k.slice(n.length));
    return keys.some((k) => starts(k) && /^\s*(?::|to\b)\s*(?!1(?![\d.]))\S/i.test(k.slice(n.length)))
      && !keys.some((k) => starts(k) && !/^\s*(?::|to\b|\/)/i.test(k.slice(n.length)));
  }
  // One part of a several-part answer that is a list of item numbers: "3, 1,
  // 2" for "II) 3, 2, 1" and "1, 2" for "II) 1, 3".
  function numberPartsConflict(question, typed) {
    const off = (p) => p.replace(/^\s*(?:\d|[IVX]+|[A-F])\s*[).:]\s*/, '').trim();
    const parts = (t) => String(t).split(';').map(off);
    const nums = (p) => {
      if (/^(?:I{1,3}|IV|V)(?:\s*(?:,|and)\s*(?:I{1,3}|IV|V))+$/i.test(p)) return p.toUpperCase().match(/IV|V|I{1,3}/g).map((x) => String(['I', 'II', 'III', 'IV', 'V'].indexOf(x) + 1));
      return /^\d(?:\s*(?:,|and|\s)\s*\d)+$/i.test(p) ? p.match(/\d/g) : null;
    };
    // ("1" where the part is 1 AND 2: an item is missing. It passed until
    // December 28, 2026.)
    const lone = (p) => {
      const m = p.match(/^(\d|I{1,3}|IV|V)(?:\s*(?:,|and|only))*$/i);
      return m ? [/\d/.test(m[1]) ? m[1] : String(['I', 'II', 'III', 'IV', 'V'].indexOf(m[1].toUpperCase()) + 1)] : null;
    };
    const mine = parts(typed);
    // (the parts typed with commas between their labels, "1) X, 2) 1")
    const byLabel = String(typed).split(/[,;]\s*(?=\(?(?:\d|I{1,3}|IV|V)\s*[).:]\s*\S)/).map(off);
    let bad = null;
    for (const k of [question.answer.text, ...(question.answer.accept || [])]) {
      const key = parts(k);
      const said = key.length === mine.length ? mine : byLabel;
      if (key.length < 2 || key.length !== said.length) continue;
      if (!key.some(nums)) {
        if (key.every((p, i) => normalize(p) === normalize(said[i]))) return null;
        continue;
      }
      let verdict = null;
      key.forEach((p, i) => {
        const a = nums(p);
        let b = nums(said[i]) || (a && lone(said[i]));
        // (a label typed without its bracket, "2 1 and 3")
        if (a && b && b.length === a.length + 1 && b[0] === String(i + 1)) b = b.slice(1);
        if (!a || !b || a.join() === b.join()) return;
        if (a.slice().sort().join() !== b.slice().sort().join() || a.join() !== a.slice().sort().join()) verdict = 'wrong';
        else if (isRankingQuestion(question.question)) verdict = verdict || 'close';
      });
      if (!verdict) return null;
      bad = bad === 'close' || verdict === 'close' ? 'close' : 'wrong';
    }
    return bad;
  }

  // British spellings read as American ones, on both sides.
  const BRITISH = [[/sulph/g, 'sulf'], [/aluminium/g, 'aluminum'], [/caesium/g, 'cesium'], [/(col|tum|vap|behavi|od|fav|lab|hum|harb|flav|arm)our/g, '$1or'], [/mould/g, 'mold'], [/moult/g, 'molt'],
    [/fibre/g, 'fiber'], [/centre/g, 'center'], [/metre/g, 'meter'], [/litre/g, 'liter'], [/\bhaem\b/g, 'heme'], [/haem/g, 'hem'], [/aemi(?=a|c)/g, 'emi'], [/oestr/g, 'estr'], [/oesoph/g, 'esoph'],
    [/oedema/g, 'edema'], [/palaeo/g, 'paleo'], [/faec/g, 'fec'], [/foet/g, 'fet'], [/paed/g, 'ped'], [/coeliac/g, 'celiac'], [/rrhoea/g, 'rrhea'], [/caec/g, 'cec'], [/aetio/g, 'etio'],
    [/\bgrey/g, 'gray'], [/artefact/g, 'artifact'], [/analogue/g, 'analog'], [/\bameba/g, 'amoeba'], [/([a-z]{3})is(ations?|ed|ing|able|ability)\b/g, '$1iz$2'], [/([a-z]{3})yse(d|s)?\b/g, '$1yze$2'],
    // (the eon only: "archaean" is also one of the Archaea)
    [/archaean(?=\s+eon|.*(?:proterozo|phanerozo|hade))/g, 'archean'], [/((?:proterozo|phanerozo|hade).*)archaean/g, '$1archean'], [/ll(ed|ing)\b/g, 'l$1']];
  const american = (t) => BRITISH.reduce((x, [re, to]) => x.replace(re, to), String(t).toLowerCase());
  // Text compared letter for letter, however its symbols are typed.
  const plainTyping = (t) => String(t).replace(/[α-ωΑ-Ωħℏ]/g, (c) => GREEK_NAMES[c.toUpperCase()] || c).replace(VULGAR_RE, (m, digit, f) => (digit || '') + VULGAR[f]).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/√/g, 'sqrt').replace(/sqrt\s*\(([\w.]+)\)/g, 'sqrt$1')
    .replace(/π/g, 'pi').replace(/[−–—]/g, '-').replace(/×/g, 'x').replace(/·/g, '*').replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/°/g, 'degrees').replace(/['’‘"“”]/g, '')
    .replace(/(?:plus\s+or\s+minus|\+\s*\/?\s*-)\s*(?=[\da-z(])/g, '±').replace(/\u2126/g, 'omega').replace(/(\d)\s*(?:omega|ohms?)$/, '$1ohm')
    .replace(/(^|[^\d.])0\.(?=\d)/g, '$1.').replace(/\s+/g, '');
  // An answer that is nothing but items of the question, each written out in
  // full (with its number or not): their numbers, in the order given. Every
  // item is there to be read, so a sign, a comma or a digit inside one is
  // no reason to doubt it.
  function itemsWrittenOut(question, typed) {
    const count = detectItemCount(question.question);
    if (!count || /^[\s\d,;.&]*(?:and[\s\d]*)*$/i.test(typed) && (typed.match(/\d+/g) || []).every((x) => +x <= count)) return null;
    const items = (extractItemTexts(question.question, count) || []).map((x) => plainTyping(x.replace(/[;,.?\s]+(?:(?:and|or)\s*)?$/i, '')));
    if (items.length !== count || items.some((x) => !x) || new Set(items).size !== count) return null;
    // ("2/3" is a fraction, not the items 2 and 3; and where the key is an
    // item's own words, "2 bands", they are compared as words)
    if (/^\d\s*\/\s*\d$/.test(typed.trim()) && !items.includes(plainTyping(typed))) return null;
    if (items.some((x) => /^\d./.test(x) && x === plainTyping(question.answer.text))) return null;
    let rest = plainTyping(typed).replace(/[.?]$/, '');
    const got = [];
    while (rest) {
      const at = (x) => items.map((item, i) => [item, i]).filter(([item]) => x.startsWith(item) && /^$|^[,;&<>/]|^and|^then/.test(x.slice(item.length))).sort((a, b) => b[0].length - a[0].length)[0];
      const label = rest.match(/^\(?([1-9]|viii|vii|vi|iv|v|iii|ii|i)[).:]/);
      let hit = at(rest);
      if (!hit && label) {
        rest = rest.slice(label[0].length);
        hit = at(rest);
        if (hit && String(hit[1] + 1) !== label[1] && ROMAN[label[1].toUpperCase()] !== hit[1] + 1) return null;
      }
      if (!hit || got.includes(hit[1] + 1)) return null;
      got.push(hit[1] + 1);
      rest = rest.slice(hit[0].length).replace(/^[,;&<>/]+/, '');
      // (not the "and" of "Andromeda")
      if (!at(rest) && !/^\(?[1-9ivx]+[).:]/.test(rest)) rest = rest.replace(/^(?:and|then)+/, '');
    }
    return got.length ? got.join(', ') : null;
  }
  const DOWNWARD_RE = /\bdecreas|\bdescend|\b(?:most|highest|greatest|largest|biggest|longest|strongest|heaviest|hottest|fastest|farthest|furthest|high|large)\b[^.?]{0,60}\bto\s+(?:the\s+)?(?:least|lowest|smallest|shortest|weakest|lightest|coldest|coolest|slowest|closest|nearest|low|small)\b/i;
  // The same answer in plainer writing, one reading per way of putting it.
  // Each is graded by every rule, so none makes a wrong answer right.
  const keyIsLaw = (k) => /^\s*(?:the\s+)?(?:law|principle|theory)\s+of\s/i.test(k);
  const wordsOfQuestion = (t, q) => {
    const words = (x) => normalize(x).split(' ').map((w) => w.replace(/E?S$/, ''));
    const asked = new Set(words(q));
    return words(t).every((w) => asked.has(w) || /^(?:AN?|THE|OF)$/.test(w));
  };
  // ---- The same short answer, said out loud ----
  // Number words, and the word the question asks by typed with the answer
  // (December 30, 2026). Each reading goes through every other rule, so a
  // wrong number in any of these forms is still wrong.
  const TENS = { TWENTY: 20, THIRTY: 30, FORTY: 40, FIFTY: 50, SIXTY: 60, SEVENTY: 70, EIGHTY: 80, NINETY: 90 };
  const NUMBER_WORD = `(?:(?:${Object.keys(TENS).join('|')})(?:[\\s-]+(?:${SPELLED_NUMBERS.slice(1, 10).join('|')}))?|${SPELLED_NUMBERS.slice().sort((a, b) => b.length - a.length).join('|')})`;
  function wordValue(w) {
    return w.toUpperCase().split(/[\s-]+/).reduce((n, x) => n + (TENS[x] || Math.max(SPELLED_NUMBERS.indexOf(x), 0)), 0);
  }
  // "two hundred thirty-four", "a hundred", "one thousand five hundred",
  // "three point five", at the start of an answer
  const NUMBER_PHRASE = new RegExp(`^(?:an?(?=\\s+(?:hundred|thousand)\\b)|${NUMBER_WORD})(?:(?:[\\s-]+(?:and\\s+)?)(?:hundred|thousand|${NUMBER_WORD}))*(?:\\s+point(?:\\s+(?:${SPELLED_NUMBERS.slice(0, 10).join('|')}))+)?(?=$|[\\s%])`, 'i');
  function numberSaid(text) {
    const m = text.match(NUMBER_PHRASE);
    if (!m) return null;
    const [whole, point] = m[0].toUpperCase().split(/\s+POINT\s+/);
    let total = 0, part = 0, last = Infinity;
    for (const w of whole.split(/[\s-]+/)) {
      if (w === 'AND') continue;
      if (w === 'HUNDRED') { if (part < 1 || part > 99) return null; part *= 100; last = 100; continue; }
      if (w === 'THOUSAND') { if (!part || total) return null; total = part * 1000; part = 0; last = Infinity; continue; }
      const n = TENS[w] || (w === 'A' || w === 'AN' ? 1 : SPELLED_NUMBERS.indexOf(w));
      // ("two three" is a list, not a number; "twenty twelve" neither)
      if (part && !(n && n < 100 && last === 100) && !(n && n < 10 && last === 10)) return null;
      part += n; last = TENS[w] ? 10 : 1;
    }
    const value = point ? `${total + part}.${point.split(/\s+/).map((w) => SPELLED_NUMBERS.indexOf(w)).join('')}` : String(total + part);
    return { value, rest: text.slice(m[0].length) };
  }
  const PART_NAMES = { HALF: 2, THIRD: 3, QUARTER: 4, FOURTH: 4, FIFTH: 5, SIXTH: 6, SEVENTH: 7, EIGHTH: 8, NINTH: 9, TENTH: 10, ELEVENTH: 11, TWELFTH: 12, FIFTEENTH: 15, SIXTEENTH: 16, TWENTIETH: 20, HUNDREDTH: 100, THOUSANDTH: 1000 };
  const PART_NAME_RE = '(half|halves|(?:third|quarter|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|fifteenth|sixteenth|twentieth|hundredth|thousandth)s?)';
  const FRACTION_SAID = new RegExp(`^(?:(${NUMBER_WORD}|\\d+)\\s+and\\s+)?(an?|${NUMBER_WORD})[\\s-]+${PART_NAME_RE}(?=\\s|$)`, 'i');
  const SMALL_PARTS = { millionth: -6, billionth: -9, trillionth: -12, quadrillionth: -15 };
  const TRIG_SAID = { sine: 'sin', cosine: 'cos', tangent: 'tan', secant: 'sec', cosecant: 'csc', cotangent: 'cot' };
  // nothing in a unit that fits what the question asks for
  const ZERO_IN = [
    [/\bhow\s+(?:much\s+)?(?:long|longer|sooner|later)\b|\btime\b/i, /^(?:seconds?|minutes?|hours?|days?|years?|s|sec|min|hr)$/i],
    [/\b(?:displacement|distance|height|how\s+(?:far|high)|separation)\b/i, /^(?:met(?:er|re)s?|(?:centi|kilo|milli)met(?:er|re)s?|cm|mm|km|m|feet|ft|inches|miles)$/i],
    [/\b(?:velocity|speed)\b/i, /^(?:(?:met(?:er|re)s?|m)\s*(?:per|\/)\s*(?:seconds?|s)|mph|km\/h)$/i],
    [/\bacceleration\b/i, /^(?:met(?:er|re)s?|m)\s*(?:per|\/)\s*(?:seconds?|s)\s*(?:squared|\^?2)$/i],
    [/\b(?:force|tension|weight)\b/i, /^(?:newtons?|n)$/i], [/\b(?:work|energy|heat)\b/i, /^(?:kilo)?(?:joules?|j)$/i], [/\bpower\b(?!\s+(?:of|series|plant))/i, /^(?:watts?|w)$/i],
    [/\b(?:voltage|potential|emf|electromotive)\b/i, /^(?:volts?|v)$/i], [/\bcurrent\b/i, /^(?:amps?|amperes?|a)$/i],
  ];
  // the kinds a letter, numeral or number is the name of
  const LABEL_KINDS = 'spectral\\s+(?:class|type)|blood\\s+(?:type|group)|quadrant|vitamin|vit\\.?|chromosome|statement|class|type|group|period|horizon|degree|base|stage|phase|axis|step|choice|option|generation|population|region|layer|hepatitis|codon|subshell|orbital|shell';
  function plainForms(question, t, keys) {
    const q = question.question || '';
    const out = [];
    const add = (x) => { if (x && x !== t) out.push(x); };
    // "one ninth", "a ninth", "two-sevenths", "1/9th", "one and a half"
    const neg = t.match(/^(?:(?:negative|minus)\s+|[-−–]\s*)/i);
    const body = neg ? t.slice(neg[0].length) : t;
    const part = body.match(FRACTION_SAID);
    if (part && /\d\s*\/\s*\d|\d\.\d|[¼-¾⅐-⅞]|\d%/.test(keys.join(' '))) {
      const n = part[2].length < 3 ? 1 : wordValue(part[2]);
      const d = PART_NAMES[part[3].toUpperCase().replace(/^HALVES$/, 'HALF').replace(/S$/, '')];
      const w = part[1] ? (/\d/.test(part[1]) ? +part[1] : wordValue(part[1])) : 0;
      const rest = body.slice(part[0].length);
      if (n && d && (n < d || !w) && !/^\s+(?:of|and|to|over)\b/i.test(rest)) {
        add(`${neg ? '-' : ''}${w * d + n}/${d}${rest}`);
        if (w) { add(`${neg ? '-' : ''}${w} ${n}/${d}${rest}`); if (Number.isInteger((w + n / d) * 1000)) add(`${neg ? '-' : ''}${w + n / d}${rest}`); }
      }
    }
    if (/^[-−–]?\d+\s*\/\s*\d*(?:1st|2nd|3rd|\dth)s?$/i.test(t)) add(t.replace(/(?:st|nd|rd|th)s?$/i, ''));
    const small = t.match(/^(?:one|an?)\s+(millionth|billionth|trillionth|quadrillionth)$/i);
    if (small && keys.some((k) => /10\s*\^/.test(k))) add(`10^${SMALL_PARTS[small[1].toLowerCase()]}`);
    // "three nucleotides", "ninety", "negative forty degrees", "40 below zero"
    const said = numberSaid(body);
    let plain = t;
    if (said && !/^\s+(?:and|or|to|by|over|hundred|thousand|half|halves|(?:third|quarter|fourth|fifth|sixth|seventh|eighth|ninth|tenth|\w+ths?)s?)\b/i.test(said.rest)
      && keys.some((k) => /\d/.test(k) || SPELLED_NUMBERS.some((w) => k.toUpperCase().includes(w)) || Object.keys(TENS).some((w) => k.toUpperCase().includes(w)))) plain = `${neg ? '-' : ''}${said.value}${said.rest}`;
    // "eighty-one and one hundred twenty-four"
    const several = t.split(/\s*(?:,\s*(?:and\s+)?|\band\s+)/i);
    if (several.length > 1 && /[a-z]{3}/i.test(t.replace(/\band\b/gi, ''))) {
      const each = several.map((x) => { const m = x.match(/^(?:(?:negative|minus)\s+|[-−–]\s*)/i), n = numberSaid(m ? x.slice(m[0].length) : x); return n && !/[a-z]/i.test(n.rest) ? `${m ? '-' : ''}${n.value}` : /^[-−–]?[\d.\/]+$/.test(x) ? x : null; });
      if (each.every(Boolean)) add(each.join(' and '));
    }
    plain = plain.replace(/^(\d+(?:\.\d+)?)(\s*(?:°|degrees?)?(?:\s*(?:c|celsius|f|fahrenheit))?)\s+below(?:\s+zero)?$/i, /temperature|celsius|fahrenheit/i.test(q) && !/\bpower\b/i.test(q) ? '-$1$2' : '$&');
    add(plain);
    // "120 degrees" for 120 on "the degree measure", "-40 degrees" for the
    // temperature where two scales agree
    const degrees = plain.match(/^([-−–]?\d+(?:\.\d+)?)\s*(?:°|degrees?)$/i);
    if (degrees && /\bdegree\s+measure|\bangle\s+measure|\b(?:in|by|to\s+the\s+nearest|how\s+many)\s+degrees?\b|\b(?:what|which)\s+(?:[\w-]+\s+){0,6}?(?:angles?|temperatures?)\b|\b(?:celsius|fahrenheit)\b.{0,60}\b(?:equal|same)\b/i.test(q)
      && !/\b(?:area|number|length|volume|power)\b/i.test(thingAsked(q)) && !/\bnearest\s+(?!(?:degree|integer|whole|multiple|tenth|hundredth|ten|one|\d)\b)/i.test(q) && !/\bkelvins?\b|\bper\s+degree|\bin\s+(?:feet|meters|newtons|joules|seconds|radians)\b|\bhow\s+many\s+(?!degrees)/i.test(q)) add(degrees[1]);
    // "8 inches" where the question says "in inches", "48 mph" for "in miles
    // per hour": the unit it asks for, said with the number
    const withUnit = plain.match(/^(\$?)\s*([-−–]?(?:\d[\d,]*(?:\.\d+)?|\.\d+)(?:\s*\/\s*\d+|\s+\d+\/\d+)?)\s*(\D.*)?$/);
    if (withUnit && (withUnit[1] || withUnit[3])) {
      const unit = unitCanon(withUnit[1] ? 'dollars' : withUnit[3]);
      if (unit && unitsAskedIn(q).includes(unit)) add(withUnit[2]);
    }
    // "42 heating degree days" on "How many heating degree days …"
    const counted = plain.match(/^(\d[\d,]*(?:\.\d+)?|\d+\/\d+)\s+([a-z].*)$/i);
    if (counted) {
      if (countedInQuestion(counted[2], q)) add(counted[1]);
    }
    // nothing is nothing in any unit: "0 seconds", "zero nodes", "no nodes"
    const zero = plain.match(/^(?:0|no)\s+(\S.*)$/i);
    if (zero && keys.some((k) => /^(?:0|zero|none)$/i.test(k.trim())) && (ZERO_IN.some(([asks, unit]) => unit.test(zero[1]) && asks.test(thingAsked(q)) && !/\bhow\s+many\b|\bfactor\b|\bwhat\s+power\b/i.test(q)) || countedInQuestion(zero[1], q))) add('0');
    // "pH 7", "pH = 7", "x = -2" on "what value of x"
    if (/\bpH\b/.test(q)) { const ph = t.match(/^(?:an?\s+|the\s+)?pH\s*(?:=|of|is)?\s*(-?\d+(?:\.\d+)?)$/i); if (ph) add(ph[1]); }
    const is = t.match(/^([a-z])\s*=\s*(\S.*)$/i);
    if (is && !/=/.test(is[2]) && !keys.some((k) => /=/.test(k)) && new RegExp(`\\b(?:values?(?:\\s+or\\s+values?)?\\s+(?:of|for)|(?:solve|solution)[^.?]{0,40}\\bfor|what\\s+(?:is|are|does)|find|determine|calculate|evaluate)\\s+${is[1]}\\b(?!['’]?\\s*[(^+*/²³=]|\\s*[-–−]\\s*\\d)`, 'i').test(q)) add(is[2]);
    // "spectral class A", "type A star", "quadrant II", "chromosome 18"
    const kind = plain.match(new RegExp(`^(?:the\\s+)?(${LABEL_KINDS})\\s+([a-z]?\\d{0,3}[a-z]?|[ivx]{1,4})(?:\\s+stars?)?$`, 'i')) || null;
    const after = kind ? null : plain.match(new RegExp(`^(?:the\\s+)?([a-z]\\d?|\\d{1,3}|[ivx]{1,4})(?:[\\s-]+(${LABEL_KINDS}|stars?)){1,2}$`, 'i'));
    const label = kind ? [kind[2], kind[1]] : after ? [after[1], after[2]] : null;
    if (label && label[0]) {
      const word = label[1].toLowerCase().replace(/\s+/g, ' ').replace(/^vit\.?$/, 'vitamin').replace(/^stars?$/, 'spectral');
      const last = word.split(' ').pop();
      const names = /^(?:class|type|spectral)$/.test(last) && /\bspectral\b|\bclass(?:es)?\s+of\s+stars?\b/i.test(q) ? 'spectral|class|type' : last;
      if (new RegExp(`\\b(?:what|which|name|give)\\b[^.?!]{0,60}\\b(?:${names})(?:s|es)?\\b|\\b(?:is|as)\\s+(?:an?\\s+)?(?:trisomy|monosomy)\\s+of\\s+what\\b`, 'i').test(q)) {
        const L = label[0], own = (k) => k.trim().toUpperCase();
        if (keys.some((k) => own(k) === L.toUpperCase() || (ROMAN_DIGIT[own(k)] || own(k)) === (ROMAN_DIGIT[L.toUpperCase()] || L.toUpperCase()))) add(keys.find((k) => own(k) === L.toUpperCase() || (ROMAN_DIGIT[own(k)] || own(k)) === (ROMAN_DIGIT[L.toUpperCase()] || L.toUpperCase())));
        for (const w of names.split('|')) if (keys.some((k) => own(k) === `${w.toUpperCase()} ${L.toUpperCase()}`)) add(`${w} ${L}`);
      }
    }
    if (/\bbeta(?:plus|minus)\b/i.test(t)) add(t.replace(/\bbeta(?=plus|minus)/i, 'beta '));
    // an inequality for an interval and the other way, "less than -2" for x <
    // -2; not where the question asks for one of the two
    if (!/\binterval\s+notation\b|\b(?:what|which)\s+(?:compound\s+)?inequality\b/i.test(q)) {
      const span = intervalOf(t);
      if (span) for (const k of keys) if (intervalOf(k) === span) add(k);
    }
    if (/\bvit\.?\s+[a-k]/i.test(t)) add(t.replace(/\bvit\.?\s+(?=[a-k])/i, 'vitamin '));
    if (/^A$/i.test(t) && keys.some((k) => /^vitamin A$/i.test(k)) && /\b(?:what|which)\s+vitamin\b/i.test(q)) add('vitamin A');
    // "fifth" on "polynomials of what degree", "third" on "what class of lever"
    const nth = t.match(/^(?:the\s+)?(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|\d+(?:st|nd|rd|th))(?:\s+(degree|order|power|class))?$/i);
    const asked = q.match(/\bwhat\s+(degree(?!\s+measure)|order|power|class)\b/i);
    if (nth && asked && (!nth[2] || nth[2].toLowerCase() === asked[1].toLowerCase())) {
      const n = /\d/.test(nth[1]) ? parseInt(nth[1], 10) : ORDINAL_NUM[nth[1].toUpperCase()];
      if (/\d/.test(nth[1]) && ORDINAL_SUFFIX(n) !== nth[1].toUpperCase()) { /* "2th" */ }
      else if (/class/i.test(asked[1])) add(`${nth[1]} class`); else if (!/\bminus|negative|inverse/i.test(t)) add(String(n));
    }
    // "+VI" for an oxidation number of +6
    const roman = t.match(/^([+\-−–]?)\s*(I{1,3}|IV|VI{0,2}|VIII)$/);
    if (roman && /\boxidation\s+(?:number|state)/i.test(q)) add(`${roman[1] || '+'}${ROMAN[roman[2]]}`);
    // "T^3" on "proportional to the temperature raised to what power"
    const raised = /\b(?:what|which)\s+power\b/i.test(q) && t.match(/^[a-z]\s*\^\s*\(?\s*([+\-−–]?\s*\d+(?:\.\d+|\/\d+)?)\s*\)?$/i);
    if (raised) add(raised[1].replace(/\s+/g, ''));
    // "sp3 hybridized"
    if (/\bhybridi[sz]ation\b/i.test(q) && /\d.*\s+hybridi[sz](?:ed|ation)$|\bsp\s+hybridi[sz](?:ed|ation)$/i.test(t)) add(t.replace(/\s+hybridi[sz](?:ed|ation)$/i, ''));
    // "1 million", "a million" and "one million"
    const large = t.match(/^(?:an?|one|1)\s+(million|billion|trillion|thousand|hundred)\b(.*)$/i);
    if (large) for (const one of ['1', 'one', 'a']) add(`${one} ${large[1]}${large[2]}`);
    // a unit's symbol where the question asks for the unit ("H" for HENRY),
    // unless the question shows the symbol
    if (/\bunits?\b/i.test(q) && t.length < 4) {
      const symbol = keys.slice(0, 1).map((k) => UNIT_LETTER[k.trim().toLowerCase().replace(/^the\s+/, '').replace(/ies$/, 'y').replace(/^siemens$/, 'siemen').replace(/([^su])s$/, '$1')]).find(Boolean);
      if (symbol && symbol.toLowerCase() === t.toLowerCase() && !new RegExp(`(?:^|[^a-z])${symbol}(?![a-z'’])`, symbol.length > 1 ? 'i' : '').test(q)) for (const k of keys) add(k);
    }
    // "20x" and "it stays the same" for a factor of 20, a factor of 1
    if (/\b(?:what|which)\s+factor\b|\bhow\s+many\s+times\b/i.test(q)) {
      const times = plain.match(/^(\d+(?:\.\d+)?|\d+\/\d+)x$/i);
      if (times) add(times[1]);
      if (/^(?:it\s+)?(?:(?:is\s+)?unchanged|(?:stays?|remains?|is)\s+the\s+same|(?:does\s+not|doesn['’]?t)\s+change|no\s+change)$/i.test(t)) add('1');
    }
    // "3 plus or minus root 10" for a key that gives both values
    if (/±|\+\s*\/?\s*-|plus\s+or\s+minus/i.test(t)) add(plusMinus(t).replace(/\b(?:the\s+)?(?:square\s+)?root(?:\s+of)?\s+(?=\d)/gi, '√').replace(/\bsqrt\s+(?=\d)/gi, '√').replace(/\s*±\s*/g, ' ± '));
    // "hyperbolic sine", "secant x plus c", "cotangent of x"
    if (keys.some((k) => /(?:sin|cos|tan|sec|csc|cot)h?\s*(?:\^\(?\d\)?\s*)?\(?[a-z0-9]|\b(?:sin|cos|tan|sec|csc|cot)h\b/i.test(k)) && /\b(?:co)?(?:sine|tangent|secant)\b/i.test(t)) {
      add(t.replace(/\b(hyperbolic\s+)?((?:co)?(?:sine|tangent|secant))(\s+squared)?(?:\s+of)?\b(?:\s+(?=[a-z(]))?/gi, (m, h, f, sq) => `${TRIG_SAID[f.toLowerCase()]}${h ? 'h' : ''}${sq ? '^2' : ''} `).replace(/\s+plus\s+(?=c$)/i, ' + ').trim());
    }
    // "surface" and "on the surface" for AT ITS SURFACE
    const PLACE = /^(?:at|in|on|within|inside)\s+(?:the|its|their|an?)\s+/i;
    if (/\bwhere\b/i.test(q) && keys.some((k) => PLACE.test(k) && normalize(k.replace(PLACE, '')) === normalize(t.replace(/^(?:at|in|on|within|inside)\s+/i, '').replace(/^(?:the|its|their|an?)\s+/i, '')))) add(keys.find((k) => PLACE.test(k)));
    // "any real number" for ALL REAL NUMBERS
    if (/^(?:[a-z]\s+(?:is|=|can\s+be)\s+)?(?:any|every|all)\s+(?:reals?|real\s+(?:numbers?|values?))(?:\s+(?:of\s+)?[a-z])?$/i.test(t)) add('all real numbers');
    if (/^(?:it\s+(?:is|does)\s+)?(?:non-?\s?existent|not\s+exist(?:ent)?)$/i.test(t)) add('does not exist');
    // "2 pi and 1 sigma" for ONE SIGMA BOND AND TWO PI BONDS, and "2 and 1"
    // where the question asks "how many pi bonds and how many sigma bonds"
    const counts = countsOf(t, q);
    if (counts && counts.length === 2) for (const k of keys) { const own = countsOf(k, ''); if (own && own.length === 2 && own.every(([w, n]) => counts.some(([v, m]) => v === w && m === n))) add(k); }
    return out;
  }
  // The thing the last "what is the …" (or "find the …", "how far …") asks for:
  // "net force", not the velocity and the height told before it
  function thingAsked(q) {
    const all = [...String(q).matchAll(/\b(?:what|which|find|calculate|determine|compute)\s+(?:(?:is|are|was|were|will\s+be|would\s+be|must\s+be|should\s+be)\s+)?([^?.;:]*)|\bhow\s+(?:long|far|high|fast|much\s+(?:longer|sooner|later|time|work|energy|heat|force|power))\b/gi)];
    if (!all.length) return '';
    const m = all[all.length - 1];
    if (m[1] === undefined) return m[0];
    const asked = m[1].replace(/^(?:(?:the|its|his|her|their|total|net|magnitude|value|size|amount|of)\s+)+/i, '');
    return asked.split(/,|\s(?:of|in|on|at|when|if|after|during|that|which|by|for|from|between|with|is|does|to|as|per|over)\s/i)[0];
  }
  // Is this what the question's "how many …" counts: "radial nodes" or
  // "nodes" on "How many radial nodes does …"
  function countedInQuestion(thing, q) {
    const what = normalize(thing);
    return /[A-Z]{3}/.test(what) && [...String(q).matchAll(/\bhow\s+(?:many|much)\s+([^?]*)/gi)].some((m) => {
      const all = normalize(m[1]), noun = all.split(/ (?:ARE|IS|DOES|DO|DID|CAN|COULD|WILL|WOULD|WERE|WAS|IN|OF|MUST|SHOULD|EXIST|HAVE|HAS|FIT|MAKE|MAKES|THAT|WITH|FROM|ON|PER)(?= |$)/)[0];
      return `${all} `.startsWith(`${what} `) || (noun !== all && !/\d|\b(?:THE|AN?)\b/.test(noun) && ` ${noun}`.endsWith(` ${what}`));
    });
  }
  const UNIT_LETTER = Object.fromEntries('newton:N,joule:J,pascal:Pa,watt:W,henry:H,tesla:T,weber:Wb,farad:F,coulomb:C,volt:V,ohm:Ω,hertz:Hz,kelvin:K,mole:mol,candela:cd,siemen:S,becquerel:Bq,lumen:lm,lux:lx,kilogram:kg,gram:g,meter:m,second:s,ampere:A,amp:A,parsec:pc,gray:Gy,sievert:Sv,diopter:D,katal:kat,langley:Ly,curie:Ci,decibel:dB,poise:P,gauss:G,angstrom:Å,electronvolt:eV,atmosphere:atm,radian:rad,steradian:sr,dalton:Da,svedberg:S,jansky:Jy'.split(',').map((x) => x.split(':')));
  // One interval of the number line, "x < -2", "-2 > x", "less than -2" and
  // "(-inf, -2)" alike, as "(-inf,-2)"; null for anything else
  function intervalOf(text) {
    const s = String(text).toLowerCase().replace(/[−–]/g, '-').replace(/\u221e|infinity/g, 'inf').replace(/negative\s+|minus\s+/g, '-').replace(/\+\s*inf/g, 'inf')
      .replace(/(?:is\s+)?(?:less|smaller)\s+than\s+or\s+equal\s+to|<=/g, '≤').replace(/(?:is\s+)?(?:greater|more|larger)\s+than\s+or\s+equal\s+to|>=/g, '≥')
      .replace(/(?:is\s+)?(?:less|smaller)\s+than/g, '<').replace(/(?:is\s+)?(?:greater|more|larger)\s+than/g, '>').replace(/\s+/g, '');
    const N = '(-?(?:\\d+(?:\\.\\d+)?(?:\\/\\d+)?|\\.\\d+))';
    let m = s.match(new RegExp(`^([\\[(])(?:${N}|-inf),(?:${N}|inf)([\\])])$`));
    if (m) return m[2] || m[3] ? `${m[2] ? m[1] : '('}${m[2] || '-inf'},${m[3] || 'inf'}${m[3] ? m[4] : ')'}` : null;
    m = s.match(new RegExp(`^(?:[a-z])?([<>≤≥])${N}$`));
    if (m) return /[<≤]/.test(m[1]) ? `(-inf,${m[2]}${m[1] === '<' ? ')' : ']'}` : `${m[1] === '>' ? '(' : '['}${m[2]},inf)`;
    m = s.match(new RegExp(`^${N}([<>≤≥])[a-z]$`));
    if (m) return /[>≥]/.test(m[2]) ? `(-inf,${m[1]}${m[2] === '>' ? ')' : ']'}` : `${m[2] === '<' ? '(' : '['}${m[1]},inf)`;
    m = s.match(new RegExp(`^${N}([<≤])[a-z]([<≤])${N}$`));
    if (m) return `${m[2] === '<' ? '(' : '['}${m[1]},${m[4]}${m[3] === '<' ? ')' : ']'}`;
    m = s.match(new RegExp(`^${N}([>≥])[a-z]([>≥])${N}$`));
    if (m) return `${m[3] === '>' ? '(' : '['}${m[4]},${m[1]}${m[2] === '>' ? ')' : ']'}`;
    return null;
  }
  // Units by one name each, and the ones a question asks for ("in feet",
  // "in miles per hour", "to the nearest inch")
  const UNIT_ONE = Object.fromEntries(`dollar:$,usd,buck|cent:¢|inch:in,inches,"|foot:ft,feet|yard:yd|mile:mi|pound:lb,lbs|ounce:oz|gallon:gal|year:yr|month:mo|week:wk|day:d|hour:h,hr|minute:min|second:s,sec
    |meter:m,metre|kilometer:km,kilometre|centimeter:cm,centimetre|millimeter:mm,millimetre|nanometer:nm,nanometre|micrometer:um,μm,µm,micron,micrometre|gram:g|kilogram:kg|milligram:mg|liter:l,litre|milliliter:ml,millilitre
    |joule:j|kilojoule:kj|calorie:cal|kilocalorie:kcal|newton:n|kilonewton:kn|watt:w|kilowatt:kw|megawatt:mw|volt:v|ampere:a,amp|ohm:Ω|coulomb:c|farad:f|tesla:t|weber:wb|henry:h,henries,henrys|hertz:hz|kilohertz:khz|megahertz:mhz
    |pascal:pa|kilopascal:kpa|atmosphere:atm|bar:|torr:|mole:mol|molar:|molal:|kelvin:k|degree:°,deg|celsius:c|fahrenheit:f|radian:rad|electronvolt:ev|kiloelectronvolt:kev|megaelectronvolt:mev|gigaelectronvolt:gev|millielectronvolt:|decibel:db|parsec:pc|megaparsec:mpc|kiloparsec:kpc|acre:|hectare:ha|diopter:|knot:`
    .split('|').flatMap((row) => { const [name, rest] = row.trim().split(':'); return [name, `${name}s`, ...(rest || '').split(',').filter(Boolean)].map((w) => [w, name]); }));
  UNIT_ONE.h = 'hour';
  function unitCanon(text) {
    let s = String(text).trim().replace(/\bmeV\b/g, 'millielectronvolt').toLowerCase().replace(/\.$/, '').replace(/\bmph\b/g, 'miles per hour').replace(/\bkph\b/g, 'km per hour').replace(/\b(kilo|mega|giga|milli)[\s-]?electron[\s-]?volts?\b/g, '$1electronvolt').replace(/\belectron[\s-]volts?\b/g, 'electronvolt').replace(/\blight[\s-]?years?\b/g, 'lightyear')
      .replace(/\bastronomical\s+units?\b|\bau\b/g, 'astronomicalunit').replace(/\bsquare\s+([a-zμµ]+)/g, '$1^2').replace(/\bcubic\s+([a-zμµ]+)/g, '$1^3')
      .replace(/\s*\bsquared\b/g, '^2').replace(/\s*\bcubed\b/g, '^3').replace(/\s*(?:\bper\b|\/)\s*/g, ' / ').replace(/²/g, '^2').replace(/³/g, '^3').replace(/([a-z])([23])\b/g, '$1^$2').replace(/[·-]/g, ' ');
    const out = [];
    for (const w of s.split(/\s+/).filter(Boolean)) {
      if (w === '/') { out.push('/'); continue; }
      const m = w.match(/^([^\d^]+)(\^[23])?$/);
      const name = m && (UNIT_ONE[m[1]] || (/^(?:lightyear|astronomicalunit|electronvolt)$/.test(m[1]) ? m[1] : null));
      if (!name) return null;
      out.push(name + (m[2] || ''));
    }
    return out.length ? out.join(' ') : null;
  }
  function unitsAskedIn(q) {
    const out = [];
    for (const m of String(q).matchAll(/\b(?:in|to\s+the\s+nearest(?:\s+(?:whole|tenth\s+of\s+an?|hundredth\s+of\s+an?))?|how\s+many)\s+((?:[a-z]+[-\s/]+){0,7}[a-z]+)(?![a-z\d^²³])/gi)) {
      const words = m[1].replace(/\//g, ' per ').split(/[\s-]+/).filter(Boolean);
      // the longest run of words that is a unit
      for (let n = words.length; n > 0; n--) { const u = /^per$/i.test(words[n - 1]) || words[0].length === 1 ? null : unitCanon(words.slice(0, n).join(' ')); if (u) { out.push(u); break; } }
    }
    return out;
  }
  // "2 pi bonds and 1 sigma bond" as [['PI', 2], ['SIGMA', 1]]; bare numbers
  // take their names from the question's "how many X and Y"
  function countsOf(text, q) {
    const parts = String(text).trim().split(/\s*(?:,|;|&|\band\b)\s*/i).filter(Boolean);
    const list = parts.length === 1 ? String(text).match(new RegExp(`(?:\\d+|\\b${NUMBER_WORD})\\s+[a-z]+`, 'gi')) || parts : parts;
    if (list.length !== 2 || (parts.length === 1 && list.reduce((x, p) => x.replace(p, ''), String(text)).trim())) return null;
    const got = list.map((p) => p.match(new RegExp(`^(\\d{1,3}|${NUMBER_WORD})(?:\\s+([a-z]{2,})(?:\\s+(?:bonds?|nodes?))?)?$`, 'i')));
    if (!got.every(Boolean)) return null;
    const value = (w) => (/\d/.test(w) ? +w : wordValue(w));
    if (got.every((m) => m[2] && !/^(?:bonds?|nodes?)$/i.test(m[2]))) {
      const names = got.map((m) => m[2].toUpperCase().replace(/S$/, ''));
      return names[0] === names[1] ? null : got.map((m, i) => [names[i], value(m[1])]);
    }
    if (got.some((m) => m[2])) return null;
    const ask = String(q || '').match(/\bhow\s+many\s+([a-z]{2,})(?:\s+(?:bonds?|nodes?))?\s*,?\s*and\s+(?:how\s+many\s+)?([a-z]{2,})(?:\s+(?:bonds?|nodes?))?(?=[\s,?])/i);
    return ask ? got.map((m, i) => [ask[i + 1].toUpperCase().replace(/S$/, ''), value(m[1])]) : null;
  }
  // The packet's own tolerance ("ANY VALUE FROM 70 TO 90" beside a key of 80):
  // any number inside it is right (December 30, 2026; before, only the ends
  // and the key were).
  const TOLERANCE_RE = /^(?:(?:accept\s+)?(?:any|all)\s*(?:thing|where|answers?|values?|numbers?)?(?:\s+(?:from|between|in))?:?|values?\s+from|between|from)?\s*([\d.,]+)\s*([a-z%°][a-z%° ]*?)?\s*(?:to|and|-|–)\s*([\d.,]+)\s*([a-z%°][a-z%° ]*)?$/i;
  function insideTolerance(question, typed) {
    const num = (x) => +String(x).replace(/,(?=\d{3})/g, '');
    // ("ANY ANSWER BETWEEN: 12:15 AND 12:45", in hours and minutes)
    const clock = (x) => { const m = String(x).trim().match(/^(\d{1,2})\s*(?::|h(?:ours?|rs?)?,?\s*(?:and\s+)?)\s*(\d{2})\s*(?:m(?:in(?:ute)?s?)?)?$/i); return m && +m[2] < 60 ? +m[1] * 60 + +m[2] : null; };
    const at = clock(typed);
    if (at !== null) for (const k of question.answer.accept || []) {
      const m = String(k).match(/\bbetween:?\s*(\d{1,2}:\d{2})\s+and\s+(\d{1,2}:\d{2})$/i);
      if (m && at >= clock(m[1]) && at <= clock(m[2])) return true;
    }
    const read = (x) => String(x).trim().replace(/^(?:about|approximately|around|roughly|~)\s*/i, '').match(/^(\d[\d,]*(?:\.\d+)?|\.\d+)\s*(\D*)$/);
    const said = read(typed);
    // ("1 AND 2" beside a key of 2 is a pair, not a range)
    const spanOf = (x) => (/\band\b/i.test(x) && !/\bbetween\b/i.test(x) ? null : x.match(TOLERANCE_RE));
    // (a key that is a range, where the question asks for one value in it)
    const own = spanOf(String(question.answer.text).trim().replace(/\s*\(inclusive\)$/i, ''));
    if (own && said && (/\bname\s+(?:one|a)\b|\b(?:about|around|approximately|roughly)\s+how\s+(?:many|much)\b/i.test(question.question || '') || (question.answer.accept || []).some((k) => /^any\s+(?:number|value|answer)\s+(?:in\s*)?between$/i.test(String(k).trim()))) && num(own[1]) < num(own[3]) && num(said[1]) >= num(own[1]) && num(said[1]) <= num(own[3]) && !said[2].trim()) return true;
    const key = read(question.answer.text);
    if (!key || !said || /\bratio\b|\brange\b|\bbetween\s+(?:what|which)\b|\bodds\b/i.test(question.question || '')) return false;
    for (const k of question.answer.accept || []) {
      const m = spanOf(String(k).trim());
      if (!m) continue;
      const lo = num(m[1]), hi = num(m[3]), at = num(key[1]), v = num(said[1]);
      // ("0.95 m" for BETWEEN 90-110 CENTIMETERS)
      const mine = siUnit(said[2]), its = siUnit(m[4] || m[2] || key[2]);
      const other = mine && its && mine.base === its.base && mine.factor !== its.factor ? +(v * mine.factor / its.factor).toPrecision(12) : null;
      if (other !== null && lo < hi && at >= lo && at <= hi && other >= lo && other <= hi) return true;
      if (!(lo < hi && at >= lo && at <= hi && v >= lo && v <= hi)) continue;
      // (in the key's unit, or none)
      if (!said[2].trim() || checkAnswerOnce(question, `${key[1]} ${said[2]}`).correct) return true;
    }
    return false;
  }
  // An accept that gives every part of a key in parts, without its
  // separators ("period 2 phase shift 1/pi" for "2; 1/π"), is a whole answer
  // (since December 30, 2026). It used to be read as another name for one
  // part and refused. Each part has to be there, by its number if it has one,
  // or by a word; "chlorine gas" for "COPPER; CHLORINE" gives only one.
  function isWholeAccept(question, userInput) {
    const text = String(question.answer.text);
    if (!/;|^\s*\(?(?:1|I|A)\s*[).:]\s/.test(text)) return false;
    const flat = (x) => plainTyping(String(x).trim()).toLowerCase().replace(/[−–]/g, '-').replace(/[\s_^{}]/g, '');
    const typed = flat(userInput);
    const words = (x) => String(x).toLowerCase().replace(/π/g, 'pi').replace(/√/g, ' sqrt ').match(/[a-z]+|\d+(?:\.\d+)?/g) || [];
    const parts = splitTopLevel(text).map((x) => x.replace(/^\s*\(?(?:\d|I{1,3}|IV|V|[A-E])\s*(?:[).:]|\s[–-])\s*/, '')).filter((x) => words(x).length);
    if (parts.length < 2) return false;
    return (question.answer.accept || []).some((acc) => {
      if (/[;|]/.test(acc) || flat(acc) !== typed || /^\s*(?:in|any|accept)\b/i.test(acc)) return false;
      const has = words(acc), used = new Set();
      if (typed.length === parts.length && typed === parts.map((x) => words(x)[0][0]).join('')) return true;
      return parts.every((x) => {
        const own = words(x), numbers = own.filter((w) => /\d/.test(w));
        const at = has.findIndex((w, j) => !used.has(j) && (numbers.length ? numbers.includes(w) : own.some((o) => o === w && w.length > 2)));
        if (at < 0) return false;
        used.add(at);
        return true;
      });
    });
  }
  // An ion's charge however it's typed (since December 30, 2026; "Ca(2+)" was
  // wrong for Ca^(2+), the key's own form without its caret). Only an ion the
  // key or the question itself writes is read this way, so the letters, the
  // number and the sign all have to be its own.
  const OLD_ION_NAMES = { ferrous: 'iron(II)', ferric: 'iron(III)', cuprous: 'copper(I)', cupric: 'copper(II)', stannous: 'tin(II)', stannic: 'tin(IV)', plumbous: 'lead(II)', plumbic: 'lead(IV)', mercuric: 'mercury(II)' };
  const ION_METALS = { iron: 'Fe', copper: 'Cu', tin: 'Sn', lead: 'Pb', mercury: 'Hg', cobalt: 'Co', chromium: 'Cr', manganese: 'Mn', nickel: 'Ni', titanium: 'Ti', vanadium: 'V', silver: 'Ag', gold: 'Au' };
  const ROMAN_CHARGES = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  const CHARGED_RE = /(\[?[A-Z][A-Za-z0-9_()]*\]?|e)\^(?:\((\d?)([+\-−–])\)|(\d?)([+\-−–])(?!\d))/g;
  function ionForms(question, typed, keys) {
    const out = [];
    const q = String(question.question || '');
    const t = String(typed);
    if (t.length > 300 || !/[+\-−–]|[iv]|ic\b|ous\b/i.test(t)) return out;
    if (/[+\-−–]/.test(t)) {
      const known = new Map();
      for (const src of [...keys, q]) for (const m of src.matchAll(CHARGED_RE)) known.set(m[0], { base: m[1].replace(/_/g, ''), n: (m[2] || m[4] || '').replace(/^1$/, ''), minus: (m[3] || m[5]) !== '+', text: m[0] });
      const ions = [...known.values()].sort((a, b) => b.base.length - a.base.length);
      let x = t;
      for (const ion of ions) {
        // ("co(+)" could be CO^+ or Co^+ where both are there)
        const twins = ions.some((o) => o.base !== ion.base && o.base.toLowerCase() === ion.base.toLowerCase());
        const sign = ion.minus ? '[-−–]' : '\\+', n = ion.n || '1?';
        const forms = [`\\^?\\s*[({\\[]\\s*(?:${n}\\s*${sign}|${sign}\\s*${n})\\s*[)}\\]]`, `\\^?\\s*${sign}${ion.n || '1'}`];
        if (ion.n) forms.push(`\\^?\\s*(?:${sign}){${ion.n}}`, `\\s+${ion.n}${sign}`);
        x = x.replace(new RegExp(`(^|[^A-Za-z0-9])(\\d*)${ion.base.replace(/[()[\]]/g, '\\$&')}\\s*(?:${forms.join('|')})(?![A-Za-z0-9+\\-−–])`, twins ? 'g' : 'gi'), (_, a, b) => `${a}${b}${ion.text}`);
      }
      if (x !== t) out.push(x);
    }
    // "ferrous" for iron(II), "Fe(II)" and "iron 2+" for Fe^(2+), unless the
    // question wants one kind of name, or the formula
    if (/\bIUPAC\b|\bsystematic|\bclassical\b|\banother name\b|\bcommon name\b/i.test(q)) return out;
    // (only the charge a key itself gives that metal: "Fe(II)" for IRON, or
    // "ferrous" for iron(III), isn't read this way)
    const given = (name, n) => {
      const roman = ROMAN_CHARGES[n], sign = `\\^?\\(?(?:${n === 1 ? '1?' : n}\\s*\\+|\\+\\s*${n})`;
      const re = new RegExp(`(?:^|[^A-Za-z])(?:${name}|${ION_METALS[name]})\\s*(?:\\(\\s*${roman}\\s*\\)|${roman}(?![A-Za-z])|${sign})`, 'i');
      return keys.some((k) => re.test(k));
    };
    const plain = t.replace(/\b(ferrous|ferric|cuprous|cupric|stannous|stannic|plumbous|plumbic|mercuric)\b/gi, (w) => {
      const [, name, roman] = OLD_ION_NAMES[w.toLowerCase()].match(/^(\w+)\((\w+)\)$/);
      return given(name, ROMAN_CHARGES.indexOf(roman)) ? `${name}(${roman})` : w;
    });
    if (plain !== t) out.push(plain);
    const m = plain.match(/^([A-Za-z]+)\s*(?:\(\s*(VII|VI|IV|V|I{1,3})\s*\)|\s(VII|VI|IV|V|I{1,3})|\^?\s*[({]?\s*(?:([1-7])\s*\+|\+\s*([1-7]))\s*[)}]?|\s([1-7])\s+plus)(\s+(?:cat)?ions?)?$/i);
    if (m) {
      const word = m[1].toLowerCase();
      const name = ION_METALS[word] ? word : Object.keys(ION_METALS).find((k) => ION_METALS[k].toLowerCase() === word);
      const n = Number(m[4] || m[5] || m[6]) || ROMAN_CHARGES.indexOf(String(m[2] || m[3]).toUpperCase());
      if (name && n > 0 && given(name, n)) {
        out.push(`${name}(${ROMAN_CHARGES[n]})`);
        if (!/\b(?:formula|symbol)/i.test(q)) out.push(`${ION_METALS[name]}^(${n === 1 ? '' : n}+)`);
      }
    }
    return out;
  }
  // "Ca+" for Ca^(2+) is another charge, wrong as "Ca3+" is, also where
  // "calcium" alone is taken (since December 30, 2026).
  function wrongIonCharge(question, userInput) {
    const key = String(question.answer.text).trim().match(/^(\[?[A-Z][A-Za-z0-9_()]*\]?)\^\(?(\d?)([+\-−–])\)?$/);
    if (!key) return false;
    const base = key[1].replace(/_/g, '').toLowerCase(), t = String(userInput).trim();
    if (t.slice(0, base.length).toLowerCase() !== base) return false;
    const rest = t.slice(base.length).replace(/\s/g, '').replace(/[−–]/g, '-');
    const said = rest.match(/^\^?[({[]([1-9]?)([+-])([1-9]?)[)}\]]$/) || (/^[a-z]{1,2}$/.test(base) && rest.match(/^\^?()([+-])()$/));
    return !!said && (Number(said[1] || said[3] || 1) !== Number(key[2] || 1) || (said[2] === '+') !== (key[3] === '+'));
  }
  // The I2 of I1 < I2 < I3 is a moment of inertia, not iodine: "I" and
  // "iodine" aren't it (since December 30, 2026).
  function letterOfASeries(question, userInput) {
    const key = String(question.answer.text).trim().match(/^([A-Z])_?(\d)$/);
    if (!key || !new RegExp(`\\b${key[1]}_?(?!${key[2]})\\d\\b[^.?]*\\b${key[1]}_?${key[2]}\\b[^.?]*\\b${key[1]}_?(?!${key[2]})\\d\\b`).test(question.question || '')) return false;
    const t = String(userInput).trim().toUpperCase();
    return t === key[1] || ELEMENT_NAMES.byName[t] === key[1];
  }

  // The key's own quantity or list, said in a way the rest doesn't see (since
  // December 30, 2026, from a fresh sample of 300 questions): pairs of what to
  // read it as and, where the key has to be read another way too, the question.
  function typedLikeTheKey(question, t, keys) {
    const out = [], q = question.question || '';
    // the key is one number, its unit after it: [number, value]
    const NUMBER_KEY = /^[-−–]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?(?=$|\s*(?:[°%]|(?!(?:and|or|to)\b)[A-Za-zμΩ][^\d,;]*)$)/i;
    const values = keys.map((k) => (k.trim().match(NUMBER_KEY) || [])[0]).filter(Boolean).map((k) => k.replace(/,/g, '').replace(/^[−–]/, '-'));
    // "1.7 x 10^2 N" for 170 on "to two significant figures", "2*10^4" for
    // 20,000 HZ: the very same number. Where the question says how many
    // significant figures, it has to show that many (not 1.70 x 10^2).
    const figures = (q.match(/\b(one|two|three|four|five|six|[1-6])\s+(?:significant|sig\b)/i) || [])[1];
    const asked = figures && (+figures || SPELLED_NUMBERS.indexOf(figures.toUpperCase()));
    const sci = t.match(/^([-−–]?)(\d(?:\.\d+)?)\s*(?:(?:[x×*·]|times)\s*10\s*\^?\s*\(?\s*\+?(\d{1,2})\)?|e\+?(\d{1,2}))(?!\d)\s*(.*)$/i);
    if (sci && !/^[\d.^*/+-]/.test(sci[5]) && (!asked || sci[2].replace('.', '').length === asked)) {
      const [whole, part = ''] = sci[2].split('.'), power = +(sci[3] || sci[4]);
      if (part.length <= power && power < 16) {
        const plain = (sci[1] ? '-' : '') + whole + part.padEnd(power, '0');
        if (values.some((v) => v.replace(/\.0+$/, '') === plain)) out.push([`${plain}${sci[5] ? ` ${sci[5]}` : ''}`]);
      }
    }
    // "300 revolutions per minute" for a bare 300, the unit in the question's
    // own words ("in revolutions per minute, how fast …"), whatever unit it is
    const own = t.match(/^([-−–]?[\d,]*\.?\d+)\s+([a-z][a-z -]{2,60})$/i);
    if (own && keys.some((k) => /^[-−–]?[\d,.]+$/.test(k.trim()) && k.trim().replace(/[−–]/, '-').replace(/,/g, '') === own[1].replace(/[−–]/, '-').replace(/,/g, ''))) {
      const unit = own[2].trim().toLowerCase().replace(/\s+/g, ' ');
      if (new RegExp(`\\bin (?:units of )?${unit}(?=\\s*[,.?;:]|\\s+(?:is|are|does|do|did|will|would|and to|to (?:the|an?|one|two|three|four|\\d)|of (?:the|an?)|what|how|at|if)\\b)`, 'i').test(q) && !/^(?:order|terms|total|all|general|fact|reality|nature|series|parallel)\b/.test(unit)) out.push([own[1]]);
    }
    // "9:1" and "√2 to 1" for a ratio keyed 9 or √2 (not "1:9")
    const ONE = /^[-−–]?(?:\d+(?:\.\d+)?)?(?:√\(?\d+\)?)?$/;
    const asksRatio = /\b(?:what|find|calculate|give|determine|compute)\b[^.?;]*\bratio\s+(?:of|between)\b/i.test(q) && !/\bratio\b[^?]*\b(?:sum|[a-z]\s*\+\s*[a-z])\b/i.test(q);
    const toOne = t.match(/^(\S.*?)\s*(?::|\bto\b)\s*(?:1|one)$/i);
    if (toOne && asksRatio && !/[:/]/.test(toOne[1]) && keys.some((k) => k.trim() && ONE.test(k.trim()))) out.push([toOne[1]]);
    // "4 times", "a factor of 4" for 4, where the question asks for the factor
    if (/\b(?:what|which)\s+(?:\w+\s+)?factor\b|\bhow\s+many\s+times\s+(?:as|more|less|\w+er)\b/i.test(q)) {
      const by = t.match(/^(?:by\s+)?(?:an?\s+|the\s+)?factor\s+of\s+(\S+)$/i) || t.match(/^(\S+)\s+times$/i);
      if (by) out.push([by[1]]);
    }
    // "288π cm^3/s" for 288π: the unit is judged as it is beside a plain number
    const pi = t.match(/^(-?)(\d+(?:\.\d+)?)?\s*(?:π|pi)(?:\s*\/\s*(\d+))?\s+([A-Za-z(].*)$/i);
    if (pi && !/\b(?:pi|and|or|over|times|squared)\b|π/i.test(pi[4].replace(/\b(?:(?:centi|milli|kilo)?met(?:er|re)s?|inch(?:es)?|feet|foot|seconds?)\s+squared\b/gi, ''))) {
      const bare = (k) => { const m = k.trim().match(/^([-−–]?)(\d+(?:\.\d+)?)?\s*π(?:\s*\/\s*(\d+))?$/); return m && `${m[1] ? '-' : ''}${m[2] || 1}${m[3] ? `/${m[3]}` : ''}`; };
      const want = keys.map(bare).find(Boolean);
      const beside = `${pi[1]}${pi[2] || 1}${pi[3] ? `/${pi[3]}` : ''} ${pi[4]}`;
      if (want && checkAnswer({ ...question, answer: { text: want, accept: [], reject: [] } }, beside).correct) out.push([question.answer.text]);
    }
    // "+x direction" for POSITIVE X-DIRECTION
    const axis = t.match(/^([+\-−–])\s*([xyz])(?:[\s-]*(?:direction|axis))?$/i);
    const pointed = axis && keys.find((k) => new RegExp(`^(?:the\\s+)?${axis[1] === '+' ? 'positive' : 'negative'}\\s+${axis[2]}(?:[\\s-]+(?:direction|axis))?$`, 'i').test(k.trim()));
    if (pointed) out.push([pointed]);
    // "free and bound" and "free and bound ribosomes" for FREE RIBOSOMES AND
    // BOUND RIBOSOMES, where the question says ribosomes
    for (const k of keys) {
      const parts = k.trim().split(/\s*[,;]\s*(?:and\s+)?|\s+and\s+/i);
      if (parts.length < 2 || parts.length > 5 || /[:()]|\d\)/.test(k)) continue;
      const words = parts.map((p) => p.trim().split(/\s+/)), one = (w) => w.toLowerCase().replace(/s$/, '');
      const noun = one(words[0][words[0].length - 1]);
      if (noun.length < 4 || !words.every((w) => w.length > 1 && one(w[w.length - 1]) === noun) || !new RegExp(`\\b${noun}s?\\b`, 'i').test(q)) continue;
      // every part told from the rest by the words before the noun
      const short = words.map((w) => w.slice(0, -1).join(' '));
      if (new Set(short.map((x) => x.toLowerCase())).size < short.length) continue;
      const said = t.replace(new RegExp(`\\s+${noun}s?\\b`, 'gi'), '');
      out.push([said, { ...question, answer: { ...question.answer, text: short.join(/;/.test(k) ? '; ' : /,/.test(k) ? ', ' : ' and '), accept: [] } }]);
    }
    // "stratocumulus" for the STRATO-CUMULUS of a list
    if (/[,;]|\band\b/i.test(t)) {
      let joined = t;
      for (const k of keys) for (const [word] of k.matchAll(/[A-Za-z]+(?:-[A-Za-z]+)+/g)) {
        const flat = word.replace(/-/g, '');
        if (flat.length > 4 && !new RegExp(`\\b${flat}\\b`, 'i').test(q)) joined = joined.replace(new RegExp(`\\b${flat}\\b`, 'gi'), word);
      }
      if (joined !== t) out.push([joined]);
    }
    // The rest is from a second sample of 300 (also December 30, 2026).
    const alone = (key, x) => checkAnswer({ ...question, answer: { text: key, accept: [], reject: [] } }, x).correct;
    // "(xcosx-sinx)/x^2": products run together, where the key has the functions
    if (keys.some((k) => /\b(?:sin|cos|tan|sec|csc|cot|ln|log)\b/.test(k)) && /[a-z\d)](?:sin|cos|tan|sec|csc|cot|ln|log)/i.test(t) && !/arc|[a-z]{8}|\s[a-z]{2,}\s/i.test(t)) {
      const apart = t.replace(/([xyztuθ\d)])(?=(?:sin|cos|tan|sec|csc|cot|ln|log)\s*(?:\^|\(|\d*[xyztuθ]))/gi, '$1 ').replace(/(^|[^a-z])(sin|cos|tan|sec|csc|cot|ln|log)(\d*[xyztuθ])(?![a-z\d^(])/gi, '$1$2($3)');
      if (apart !== t) out.push([apart]);
    }
    // "20/3 rpm" on "convert this to revolutions per minute"
    const rpm = t.match(/^(.*\d)\s*rpms?$/i);
    if (rpm && /\brevolutions per minute\b/i.test(q)) out.push([rpm[1]]);
    // "x = 19/11" and "(0, 7)" for an intercept
    const cut = (q.match(/\bwhat (?:is|are) the ([xyz])[- –]intercept\b(?!s)/i) || q.match(/\b(?:find|give|determine|calculate) the ([xyz])[- –]intercept\b(?!s)/i) || [])[1];
    if (cut && keys.some((k) => !/[(,=]/.test(k))) {
      const c = cut.toLowerCase(), at = t.match(/^([xyz])\s*=\s*([^=,;]+)$/i), point = t.match(/^\(\s*([^,()]+)\s*,\s*([^,()]+)\s*\)$/);
      if (at && at[1].toLowerCase() === c) out.push([at[2]]);
      if (point && c !== 'z' && /^0$/.test(c === 'x' ? point[2] : point[1])) out.push([c === 'x' ? point[1] : point[2]]);
    }
    // "0.25 MeV and 1 MeV" for 0.25 AND 1: the unit the question asks in, on
    // every number (not on the item numbers of a list)
    const eachOf = t.split(/\s*(?:[,;]|\band\b)\s*(?:and\s+)?/i).map((x) => x.match(/^([-−–+]?\d[\d,./]*)\s*([a-zμΩ°%$][^\d,;]*)$/i));
    if (eachOf.length > 1 && eachOf.length < 6 && eachOf.every((m) => m && m[2].trim() === eachOf[0][2].trim()) && keys.some((k) => k.split(/\s*(?:[,;]|\band\b)\s*/i).every((x) => /^[-−–+]?\d[\d,./]*$/.test(x))) && !/\b1\s*[).:]/.test(q) && unitsAskedIn(q).includes(unitCanon(eachOf[0][2])) && eachOf.every((m) => alone(m[1], m[0]))) out.push([eachOf.map((m) => m[1]).join(' and ')]);
    // "+2 2/3" for +8/3
    const mixed = t.match(/^\+\s*(\d+)[\s-]+(\d+)\s*\/\s*(\d+)$/);
    if (mixed && +mixed[2] < +mixed[3] && keys.some((k) => /^\+\s*\d+\s*\/\s*\d+$/.test(k.trim()))) out.push([`${+mixed[1] * +mixed[3] + +mixed[2]}/${mixed[3]}`]);
    // "17 years old" for an age, "2.5 questions" for "the number of questions"
    const aged = t.match(/^(\d+(?:\.\d+)?)\s+years?(?:[\s-]+(?:old|of age))?$/i);
    if (aged && /\b(?:what age|how old)\b/i.test(q) && !/\bin (?:months|days|weeks|hours|minutes|seconds)\b/i.test(q)) out.push([aged[1]]);
    const count = t.match(/^(\d[\d,./]*)\s+([a-z]{3,}s|people|children)$/i);
    if (count && new RegExp(`\\bnumber of (?:(?:the|its|his|her|their|all) )?(?:[a-z]+ )?${count[2]}\\b`, 'i').test(q) && /\b(?:what is|find|calculate|determine|give) the (?:\w+ )*?(?:of|in) the number of\b|\bwhat is the (?:\w+ ){0,2}number of\b/i.test(q) && !/\b(?:variance|percent\w*|ratio|factor|fraction|probability)\b/i.test(q)) out.push([count[1]]);
    // "GFAO" for G, F, A, O
    const letters = /^[A-Z]{3,8}$/i.test(t) && new Set(t.toUpperCase()).size === t.length && keys.find((k) => /^[A-Z](?:\s*,\s*(?:and\s+)?[A-Z])+$/.test(k.trim()) && k.replace(/and|[^A-Z]/g, '').length === t.length);
    if (letters) out.push([[...t.toUpperCase()].join(', ')]);
    // "9.9e-5" for 99/1000000, read as the decimal it is
    const tiny = t.match(/^(-?)(\d(?:\.\d+)?)\s*(?:(?:[x×*·]|times)\s*10\s*\^?\s*\(?\s*[-−–](\d{1,2})\)?|e[-−–](\d{1,2}))$/i);
    if (tiny && keys.some((k) => /^[-−–]?\d+\s*\/\s*[\d,]+$/.test(k.trim()))) {
      const [whole, part = ''] = tiny[2].split('.');
      out.push([`${tiny[1]}0.${(whole + part).padStart(+(tiny[3] || tiny[4]) + part.length, '0')}`]);
    }
    // "32π - 64 square inches" for 32π – 64, "in square inches"
    const sum = t.match(/^(.*[\dπi)])\s+([a-z][a-z -]{3,40})$/i);
    if (sum && /\d.*[-−–+√π]|[√π].*\d/.test(sum[1]) && keys.some((k) => /\d/.test(k) && /^[\d\s.,()√π^*/+−–-]+$/.test(k)) && !/^(?:and|or|over|times|plus|minus|squared|cubed)\b/i.test(sum[2])) {
      const unit = sum[2].trim().toLowerCase().replace(/\s+/g, ' ');
      if (new RegExp(`\\bin ${unit}\\b(?! (?:per|squared|cubed))`, 'i').test(q)) out.push([sum[1]]);
    }
    // "Penzias and Wilson" on "name one of the two": right if each of them is
    const both = /\bname (?:any )?(?:one|either) (?:of|person|scientist)\b/i.test(q) && t.match(/^([a-z][a-z .'’-]+?)\s+and\s+([a-z][a-z .'’-]+)$/i);
    if (both && normalize(both[1]) !== normalize(both[2]) && checkAnswer(question, both[1]).correct && checkAnswer(question, both[2]).correct) out.push([both[1]]);
    // The rest is from a third sample of 300 (also December 30, 2026).
    // "stays the same", "unchanged", "it doesn't change" and NOTHING are one
    // answer to "what happens to …" and "how does … change"
    const SAME = /^(?:(?:it|they|there)\s+)?(?:(?:is|are|has|have|will be|would be)\s+)?(?:no change|nothing(?:\s+(?:happens|changes))?|unchanged|unaffected|not\s+(?:affected|changed)|(?:(?:will|would)\s+)?(?:stays?|remains?)\s+(?:the same|constant|unchanged)|(?:does|do|did|will|would)\s*(?:not|n['’]?t)\s+change|(?:doesn|don|won|wouldn)['’]?t\s+change)$/i;
    if (SAME.test(t) && /\bwhat (?:happens|will happen|would happen) to\b|\bhow (?:does|do|is|are|will|would|did)\b[^?]*\b(?:change|affect|affected|vary|shift)\b|\bhow (?:is|are)\b[^?]*\baffected\b|\bwhat (?:effect|change|happens)\b/i.test(q)) {
      const same = keys.find((k) => SAME.test(k.trim()));
      if (same) out.push([same]);
    }
    // "doubles" and "twice" for 2 on "by what factor does it increase"
    const grown = { doubles: 2, doubled: 2, 'it doubles': 2, twice: 2, triples: 3, tripled: 3, 'it triples': 3, 'three times': 3, quadruples: 4, quadrupled: 4, 'it quadruples': 4 }[t.toLowerCase()];
    if (grown && /\bby (?:what|which) factor\b/i.test(q) && !/\bdecreas|\breduc|\bdiminish|\bsmaller|\bless\b/i.test((q.match(/\bby (?:what|which) factor\b.*$/i) || [''])[0])) out.push([String(grown)]);
    // "pi:4" for the ratio π/4, "100:1" for a mechanical advantage of 100
    const over = asksRatio && t.match(/^([^:/]*(?:π|\bpi\b|√|\bsqrt\b)[^:/]*|\d+)\s*:\s*([^:/]*(?:π|\bpi\b|√|\bsqrt\b)[^:/]*|\d+)$/i);
    if (over && /[π√]|pi|sqrt/i.test(t)) out.push([`${over[1].trim()}/${over[2].trim()}`]);
    if (toOne && /\bwhat (?:is|was|would be) (?:the|its) (?:\w+ )*mechanical advantage\b/i.test(q) && keys.some((k) => /^\d+(?:\.\d+)?$/.test(k.trim()))) out.push([toOne[1]]);
    // "2 cosh pi" for 2cosh(π)
    const hyper = t.replace(/\b(\d*)\s*(sinh|cosh|tanh)\s*(π|pi|\d+|[xyzt])(?![a-z\d(^])/gi, '$1$2($3)');
    if (hyper !== t && keys.some((k) => /(?:sinh|cosh|tanh)\(/i.test(k))) out.push([hyper]);
    // "alpha helices and beta pleated sheets" for ALPHA HELIX AND BETA PLEATED
    // SHEET: a plural that isn't just -s, in a list
    if (/[,;]|\band\b/i.test(t)) {
      let one = t;
      for (const [many, single] of [['helices', 'helix'], ['nuclei', 'nucleus'], ['matrices', 'matrix'], ['vertices', 'vertex'], ['mitochondria', 'mitochondrion'], ['bacteria', 'bacterium'], ['fungi', 'fungus'], ['ganglia', 'ganglion'], ['larvae', 'larva'], ['vertebrae', 'vertebra'], ['villi', 'villus'], ['alveoli', 'alveolus'], ['foci', 'focus'], ['radii', 'radius'], ['axes', 'axis']]) {
        if (keys.some((k) => new RegExp(`\\b${single}\\b`, 'i').test(k) && !new RegExp(`\\b${many}\\b`, 'i').test(k))) one = one.replace(new RegExp(`\\b${many}\\b`, 'gi'), single);
      }
      if (one !== t) { out.push([one]); out.push([one.replace(/([a-z]{3,})s(?=\s*(?:,|;|\band\b|$))/gi, '$1')]); }
    }
    // A key of numbered parts, 1) A (B); 2) C: each part typed is judged
    // against its own part of the key or of an accept, "1) A 2) C" or "A; C"
    const NUMBERED = /(?:^|[\s;,])\(?\d\s*[).]\s+/;
    const partsOf = (x) => (/^\s*\(?1\s*[).]/.test(x) ? x.split(NUMBERED).filter((y) => y.trim()) : x.split(/\s*(?:;|,(?!\d))\s*(?:and\s+)?/)).map((y) => y.trim().replace(/[;,]$/, '').trim());
    // (the numbers 1, 2, 3 in turn: "1) Triclinic, 3) Orthorhombic" are the
    // question's own item numbers)
    const inTurn = (x) => [...` ${x}`.matchAll(/[\s;,]\(?(\d)\s*[).]\s+/g)].every((m, i) => +m[1] === i + 1);
    const numbered = inTurn(t) && keys.find((k) => /^\s*\(?1\s*[).]\s*\D/.test(k) && inTurn(k));
    if (numbered) {
      const want = partsOf(numbered), got = partsOf(t);
      if (want.length > 1 && want.length < 6 && got.length === want.length && got.every(Boolean)) {
        const others = keys.map(partsOf).filter((p) => p.length === want.length);
        const right = got.every((g, i) => {
          const forms = others.flatMap((p) => { const m = p[i].match(/^(.+?)\s*\(([^()]{2,})\)$/); return m ? [p[i], m[1], m[2]] : [p[i]]; });
          return checkAnswer({ format: 'SA', question: '', answer: { text: forms[0], accept: forms.slice(1), reject: [] } }, g).correct;
        });
        if (right) out.push([question.answer.text]);
      }
    }
    // "0 J" for a bare 0 where the question asks about work, "21 folds" for
    // "the minimum total folds"
    const none = t.match(/^0(?:\.0+)?\s+([a-zμΩ°][^\d]*(?:\d[^\d]*)?)$/i);
    if (none && keys.some((k) => /^0$/.test(k.trim()))) {
      const unit = tailUnits(canonicalUnits(t).trim().replace(/^0(?:\.0+)?\s*/, ''));
      const asks = ((q.match(/\b(?:what (?:is|was|are|will be|would be) (?:the|its)|how much) (?:(?:net|total) |(?:difference|change) in (?:the )?)*(.*)$/i) || [])[1] || '').toLowerCase();
      if (unit && !unitsAskedIn(q).length && QUANTITY_UNITS.some(([re, units]) => re.test(asks) && units.test(unit) && !(/^(?:molarity|concentration)/.test(asks) && /met/i.test(t)))) out.push(['0']);
    }
    const tally = t.match(/^(\d[\d,]*)\s+([a-z]{3,}s)$/i);
    if (tally && !/ss$/i.test(tally[2]) && new RegExp(`\\bwhat is the (?:(?:minimum|maximum|total|least|greatest|smallest|largest|fewest)\\s+)+${tally[2]}\\b`, 'i').test(q)) out.push([tally[1]]);
    // The rest is from a fourth sample of 300 (also December 30, 2026).
    // "statements 1 and 3", "statement II", "number 2" for the items a question
    // numbers (or for its roman numerals)
    const itemsSaid = t.match(/^((?:only|just)\s+)?(statements?|numbers?|items?|options?|choices?|#|[a-z]{4,}s?)\s*(?=[\dIV#])(.+)$/i);
    const itemNoun = itemsSaid && (/^(?:statement|number|item|option|choice|#)/i.test(itemsSaid[2]) || (!/^(?:about|only|just|exactly|type|class|phase|stage|period|group|roughly|around|approximately)s?$/i.test(itemsSaid[2]) && new RegExp(`\\bfollowing\\s+(?:[a-z\\d-]+\\s+){0,3}${itemsSaid[2].replace(/s$/i, '')}s\\b|\\b(?:which|what)\\s+${itemsSaid[2].replace(/s$/i, '')}s\\b`, 'i').test(q)));
    if (itemNoun && /^(?:\d|I{1,3}|IV|V)(?:(?:\s*[,;&]\s*|\s+)(?:and\s+)?#?(?:\d|I{1,3}|IV|V))*(?:\s+only)?$/i.test(itemsSaid[3]) && (/(?:^|[\s(,;:])1\s*[).:]/.test(q) || /(?:^|[\s(,;:])1\s+[-–—]\s/.test(q) || /(?:^|[\s(,;:])I\b[^]*\bII\b/.test(q) || /\bby number\b|\bor number\b|\bidentify all\b|\bquadrants\b/i.test(q))) out.push([itemsSaid[3].replace(/#/g, '')]);
    // "class > order > family" where the order asked for goes down
    if (/^[^<>=]+(?:>[^<>=]+)+$/.test(t) && !/\d\s*[a-z]/i.test(t) && /\bfrom\s+(?:the\s+)?(?:most|highest|largest|greatest|strongest|biggest|longest|fastest|heaviest)\b|\bdecreasing\b|\bdescending\b/i.test(q) && !/\bincreasing\b|\bascending\b/i.test(q) && !/\b(?:identify|indicate|name|list|select|choose|find) all\b|\brespectively\b|\bwhich of the following\b/i.test(q)) out.push([t.replace(/\s*>\s*/g, ', ')]);
    // "4(sin x)^3" and "4sin(x)^3" for 4sin^3(x)
    if (keys.some((k) => /(?:sin|cos|tan|sec|csc|cot)\s*\^/i.test(k))) {
      const raised = t.replace(/\(\s*(sin|cos|tan|sec|csc|cot)\s*\(?\s*([a-z\d]+)\s*\)?\s*\)\s*\^\s*(\d)/gi, '$1^$3($2)').replace(/\b(\d*)(sin|cos|tan|sec|csc|cot)\s*\(\s*([^()]+?)\s*\)\s*\^\s*(\d)/gi, '$1$2^$4($3)');
      if (raised !== t) out.push([raised]);
    }
    // "increases; stays the same" for INCREASE; REMAINS THE SAME, part by part
    const pieces = (x) => x.split(/\s*(?:;|,|\band\b)\s*(?:and\s+)?/i).map((y) => y.trim());
    const saidParts = pieces(t);
    if (saidParts.length > 1 && saidParts.length < 7 && saidParts.some((x) => SAME.test(x))) {
      const like = keys.find((k) => pieces(k).length === saidParts.length && pieces(k).every((x, i) => SAME.test(x) === SAME.test(saidParts[i])));
      if (like) out.push([saidParts.map((x, i) => (SAME.test(x) ? pieces(like)[i] : x)).join(/;/.test(like) ? '; ' : /,/.test(like) ? ', ' : ' and ')]);
    }
    // "none" for 0 on "how much work" and "how many"
    if (/^none$/i.test(t) && /\bhow (?:many|much)\b/i.test(q) && keys.some((k) => /^0(?:\s+(?:J|JOULES?))?$/i.test(k.trim()))) out.push(['0']);
    // "1x10^-4 km" on "convert 100 millimeters into kilometers"
    const withUnit = t.match(/^([-−–]?[\d.,]*\d(?:\s*\/\s*\d+)?(?:\s*[x×*·]\s*10\s*\^?\s*\(?[-−–]?\d+\)?)?)\s*([a-zμΩ°][^,;]*)$/i);
    const target = /\bconvert\b/i.test(q) && (q.match(/\bconvert\b[^?]*\b(?:into|to)\s+(?:units of\s+)?([a-z]+(?:\s+per\s+[a-z]+)?(?:\s+(?:squared|cubed))?)\s*[.:?]?\s*$/i) || [])[1];
    if (withUnit && target && unitCanon(target) && unitCanon(target) === unitCanon(withUnit[2])) out.push([withUnit[1]]);
    // "negative root 5" for −√5, "root 41 over 5" for (√41)/5
    if (/\broot\s+(?:of\s+)?(?:[2-9]|\d\d)/i.test(t) && !/\b(?:cube|third|fourth|fifth|\dth)\b/i.test(t) && keys.some((k) => /√/.test(k))) {
      out.push([t.replace(/^(?:negative|minus|[-−–])\s*(?:the\s+)?(?=(?:square\s+)?root)/i, '-').replace(/\b(?:the\s+)?(?:square\s+)?root\s+(?:of\s+)?(\d+)/gi, '√$1').replace(/^(?:negative|minus|[-−–])\s*(?=[√\d])/i, '-').replace(/(\d)\s+over\s+(?=\d+$)/i, '$1/').replace(/(\d)\s+√/g, '$1√')]);
    }
    // "52 cm2", "52 square cm", "52 sq. cm" and "52 centimeters squared" are one
    // area, and so for a volume; judged against the key's own number
    const SIZE = { cm: 'cm', centimeter: 'cm', centimeters: 'cm', m: 'm', meter: 'm', meters: 'm', mm: 'mm', millimeter: 'mm', millimeters: 'mm', km: 'km', kilometer: 'km', kilometers: 'km', in: 'in', inch: 'in', inches: 'in', ft: 'ft', foot: 'ft', feet: 'ft', yd: 'yd', yard: 'yd', yards: 'yd', mi: 'mi', mile: 'mi', miles: 'mi', unit: 'unit', units: 'unit' };
    const sized = (x) => {
      const m = x.trim().match(/^(.*[\dπi)])\s*(?:(square|sq\.?|cubic|cu\.?)\s*([a-z]+)|([a-z]+)\s*(?:\^?\s*\(?([23])\)?|([²³])|(squared|cubed)))\.?$/i);
      const unit = m && SIZE[(m[3] || m[4]).toLowerCase()];
      return unit ? [m[1].trim(), unit, /^s/i.test(m[2] || m[7] || '') || m[5] === '2' || m[6] === '²' ? 2 : 3] : null;
    };
    const area = sized(t);
    if (area) {
      const same = keys.map(sized).filter((k) => k && k[1] === area[1] && k[2] === area[2]);
      if (same.some((k) => alone(k[0], area[0]))) out.push([question.answer.text]);
      else if (area[1] !== 'unit') out.push([`${area[0]} ${area[1]}^${area[2]}`]);
    }
    // "40000 N/m^2" for 40000 Pa, "5 J/s" for 5 W, "5 N m" for 5 J
    const derived = t.match(/^([-−–]?\.?\d[\d.,]*(?:\s*(?:[x×*·]\s*10\s*\^\s*\(?[-−–]?\d+\)?|e[-−–]?\d+))?)\s*(\S.*)$/i);
    if (derived) {
      const u = derived[2].replace(/\bnewtons?\b/gi, 'N').replace(/\bjoules?\b/gi, 'J').replace(/\bcoulombs?\b/gi, 'C').replace(/\bvolts?\b/gi, 'V').replace(/\bamp(?:ere)?s?\b/gi, 'A').replace(/\bmet(?:er|re)s?\b/gi, 'm').replace(/\bseconds?\b/gi, 's').replace(/\bkilograms?\b/gi, 'kg').replace(/\s*\bper\b\s*/gi, '/').replace(/\s*squared\b/gi, '^2').replace(/\bsquare\s+m\b/gi, 'm^2').replace(/([ms])([2²])/g, '$1^2').replace(/[\s*·⋅.()-]+/g, '');
      const named = { 'N/m^2': 'Pa', 'J/s': 'W', Nm: 'J', 'kgm/s^2': 'N', 'J/C': 'V', 'V/A': 'ohms', 'C/s': 'A', As: 'C', 'kgm^2/s^2': 'J' }[u];
      // (the question has to be about that quantity: 24 C may be Celsius, 0.8c light speeds)
      const about = { Pa: /pascal|\bk?Pa\b|pressure|stress|modulus/i, W: /watt|\bpower\b|\brate\b/i, J: /joule|\bwork\b|energy|\bheat|calorie/i, N: /newton|\bforce|tension|weigh/i, V: /volt|potential|\bemf\b|electromotive/i, ohms: /\bohm|Ω|resist|impedance|reactance/i, A: /\bamp|\bcurrent/i, C: /coulomb|\bcharges?\b/i }[named];
      if (named && (about.test(q) || keys.some((k) => /[a-z]{4,}\s*$/i.test(k) && about.test(k))) && keys.some((k) => new RegExp(`\\d\\s*(?:${{ Pa: 'Pa|pascals?', W: 'W|watts?', J: 'J|joules?', N: 'N|newtons?', V: 'V|volts?', ohms: 'Ω|ohms?', A: 'A|amp(?:ere)?s?', C: 'C|coulombs?' }[named]})\\s*$`, 'i').test(k.trim()))) out.push([`${derived[1]} ${named}`]);
    }
    // "143 m" for a bare 143 where the question gives its own lengths in meters
    if (withUnit && /^[-−–]?[\d.,]+$/.test(question.answer.text.trim()) && !unitsAskedIn(q).length) {
      const LONG = /^(?:(?:centi|kilo|milli|nano|micro)?meter|foot|inch|mile|yard|lightyear|astronomicalunit|parsec)$/;
      const u = unitCanon(withUnit[2]), given = [...q.matchAll(/\d\s*-?\s*([a-zμΩ]+(?:\s+per\s+[a-z]+(?:\s+squared)?|\/[a-z]+(?:\^\d)?)?)/gi)].map((m) => unitCanon(m[1])).filter(Boolean);
      if (u && given.includes(u) && LONG.test(u) && !given.some((g) => g !== u && LONG.test(g)) && /\b(?:what|find|determine|calculate|give)\b(?:\s+(?:is|was|are|will|must|should|be|the|a|an|its|his|her|their|total|maximum|minimum|new|net|shortest|longest|rest|proper|approximate|final|smallest|largest|greatest|overall|average|mean|focal|side|slant|limit|of|magnitude)){0,8}\s+(?:distance|length|height|width|depth|radius|diameter|perimeter|circumference|displacement|hypotenuse|altitude)\b[^?.]*[?.]?\s*$/i.test(q) && !/\b(?:ratio|factor|fraction|percent\w*|area|volume|how many|sum|product)\b/i.test((q.match(/[^?.]*[?.]?\s*$/) || [''])[0])) out.push([withUnit[1]]);
    }
    // "5 molecules of G3P" and "5 G3P" on "how many molecules of the G3P"
    const kind = t.match(/^(\d+|[a-z]+)\s+(?:([a-z]+)\s+of\s+(?:the\s+)?)?([a-z\d^()+-]+)(?:\s+(molecules|atoms|ions))?$/i);
    if (kind) {
      const noun = kind[2] || kind[4] || '(?:molecules|atoms|ions)', esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(`\\bhow many ${noun} of (?:the )?${esc(kind[3])}(?![a-z\\d])`, 'i').test(q) && (kind[2] || !/^(?:molecules|atoms|ions|of)$/i.test(kind[3]))) out.push([kind[1]]);
    }
    // "carboxyl group and hydroxyl group" on "what 2 functional groups"
    const sorts = [...((q.match(/\b(?:what|which|name|list|give)\s+(?:are\s+)?(?:the\s+)?(?:two|three|four|2|3|4)\s+((?:[a-z-]+\s+){0,4}[a-z]+s)\b/i) || [])[1] || '').matchAll(/([a-z]{4,}?)s\b/gi)].map((m) => m[1]);
    for (const n of sorts) {
      if (!/[,;]|\band\b/i.test(t) || !new RegExp(`\\s${n}s?(?=\\s*(?:[,;]|\\band\\b|$))`, 'i').test(t) || keys.some((k) => new RegExp(`\\b${n}s?\\b`, 'i').test(k))) continue;
      out.push([t.replace(new RegExp(`\\s+${n}s?(?=\\s*(?:[,;]|\\band\\b|$))`, 'gi'), '')]);
    }
    // "ben franklin" for Benjamin Franklin, "b franklin" by the initial
    const asksPerson = /\b(?:who|whom|whose|scientists?|chemists?|physicists?|biologists?|mathematicians?|astronomers?|geologists?|persons?|people|man|men|woman|women|inventors?|engineers?|naturalists?|philosophers?|doctors?|physicians?|founders?|discoverers?|astronauts?|named after)\b/i.test(q) && !/\bfull name\b|\bfirst (?:and last )?name\b/i.test(q);
    if (asksPerson && !/\b(?:instability|junction|effect|law|laws|principle|theorem|rule|equation|constant|cycle|process|reaction|number|telescope|disease|syndrome|test|method|model|theory|experiment|limit|scale|series|line|lines|point|space|function|crater|comet|belt|cloud|gap|addition|condensation|rearrangement|synthesis|acid|base|cell|body|apparatus)$/i.test(t) && /^[a-z][a-z.'’ -]*(?:(?:,|\band\b)[a-z.'’ -]+)*$/i.test(t)) {
      const SHORT = { ben: 'benjamin', tom: 'thomas', bob: 'robert', rob: 'robert', bill: 'william', will: 'william', jim: 'james', ed: 'edward|edwin|edmund', mike: 'michael', dick: 'richard', rich: 'richard', charlie: 'charles', chuck: 'charles', joe: 'joseph', alex: 'alexander|alexandre', al: 'albert|alfred', bert: 'albert', fred: 'frederick|friedrich', sam: 'samuel', dan: 'daniel', nick: 'nicholas|nicolaus|nicolas', chris: 'christopher|christiaan|christian', matt: 'matthew|matthias', ted: 'theodore|edward', tim: 'timothy', steve: 'stephen|steven', greg: 'gregor|gregory', tony: 'antony|anthony|antonie|anton', andy: 'andrew|andreas', larry: 'lawrence|laurence', hank: 'henry|henri', harry: 'henry|harold', jack: 'john', johnny: 'john', rosie: 'rosalind', barb: 'barbara', liz: 'elizabeth', kate: 'katherine|catherine', ron: 'ronald', don: 'donald', ken: 'kenneth', art: 'arthur', max: 'maximilian', leo: 'leonardo|leonhard|leopold', ernie: 'ernest', gene: 'eugene', pete: 'peter', phil: 'philip|philipp', ray: 'raymond', walt: 'walter|walther' };
      const people = keys.flatMap((k) => k.split(/\s*(?:,|;|\band\b)\s*/i)).map((k) => k.trim().replace(/^(?:sir|dr\.?|lord)\s+/i, '')).filter((k) => /^[A-Z][A-Za-zé]+\s+(?:\S+\s+)?\S+$/.test(k) && !/\bonly$/i.test(k)).map((k) => k.split(/\s+/));
      const named = t.replace(/\b(?!and\b)([a-z]+)\b\.?\s+(?!and\b)([a-z][a-z'’-]{2,})/gi, (all, a, b) => {
        const first = a.toLowerCase(), formal = new RegExp(`^(?:${SHORT[first] || (first.length === 1 ? `${first}[a-zé]+` : '(?!)')})$`, 'i');
        const him = people.find((w) => formal.test(w[0]) && normalize(w[w.length - 1]) === normalize(b));
        return him ? him.join(' ') : all;
      });
      if (named !== t) out.push([named]);
    }
    // "10 microns" for 10^-5 METERS
    if (/\d\s*microns?$/i.test(t) && keys.some((k) => /\d\s*(?:(?:milli|micro|nano|centi)?met(?:er|re)s?|[mμµunc]?m)\s*$/i.test(k.trim()))) out.push([t.replace(/microns?$/i, 'micrometers')]);
    // "not defined" for UNDEFINED, "does not exist" for a limit or an integral
    // that is; "doesn't exist" for DOES NOT EXIST
    if (/^(?:(?:it|it's|it is)\s+)?(?:is\s+)?not\s+defined$/i.test(t) && keys.some((k) => /^undefined$/i.test(k.trim()))) out.push(['undefined']);
    if (/^(?:(?:it\s+)?does\s?n['’]?t exist|(?:it\s+)?does not exist|dne)$/i.test(t)) {
      if (keys.some((k) => /^does not exist$/i.test(k.trim()))) out.push(['does not exist']);
      else if (/\b(?:limit|integral|derivative|slope)\b/i.test(q) && keys.some((k) => /^undefined$/i.test(k.trim()))) out.push(['undefined']);
    }
    // "(-oo, 4]" for (−∞, 4]
    if (/(?:^|[^a-z])(?:oo|\\?infty)(?![a-z])/i.test(t) && keys.some((k) => /∞/.test(k))) out.push([t.replace(/(^|[^a-z])(?:oo|\\?infty)(?![a-z])/gi, '$1infinity').replace(/\s*\bu\b\s*/gi, ' U ')]);
    // "van der Waals", "vdW forces" where a key has the forces and the question
    // asks for a force, an attraction, an interaction or a bond
    const weak = /^(?:the\s+)?(?:van\s+der\s+waals|vdws?|london(?:\s+dispersion)?|dispersion)(?:\s+(?:forces?|interactions?|attractions?))?$/i.test(t) && /\b(?:force|attraction|interaction|bond)/i.test(q);
    if (weak) {
      const vdw = /vdw|van/i.test(t), force = keys.find((k) => (vdw ? /^van der waals (?:forces?|interactions?|attractions?)$/i : /^(?:london )?dispersion(?: forces?)?$|^london(?: dispersion)? forces?$/i).test(k.trim()));
      if (force) out.push([force]);
    }
    // "by 9" on "by what factor"
    const byN = /\bby (?:what|which) factor\b/i.test(q) && t.match(/^by\s+(\S+)$/i);
    if (byN) out.push([byN[1]]);
    // The rest is from a fifth sample of 300 (also December 30, 2026).
    // "85 F" on "in degrees Fahrenheit", "20 C" on "in degrees Celsius"
    const warm = t.match(/^([-−–]?[\d.,]*\d)\s*([CF])$/i);
    if (warm && new RegExp(`\\bdegrees?\\s+${/f/i.test(warm[2]) ? 'fahrenheit' : 'celsius'}\\b`, 'i').test(q)) out.push([`${warm[1]} °${warm[2].toUpperCase()}`]);
    // "10√3 m/s" on "in meters per second", "10rt3"
    const rootUnit = t.match(/^(.*(?:√\s*\(?\d+\)?|√\s*[a-z]|π|\bpi|sqrt\s*\(?\d+\)?|\d\))(?:\s*\/\s*\d+)?)\s*([a-zμΩ][^\d]*\^?[23]?)$/i);
    if (rootUnit && unitCanon(rootUnit[2]) && unitsAskedIn(q).includes(unitCanon(rootUnit[2]))) out.push([rootUnit[1]]);
    // ("3root3", "3rad3" and "3 rad 3" too, since the sixth sample)
    const ROOT_RE = /(^|[\d\s(*/+\-−–π]|pi)(?:rt|root|rad(?:ical)?)\s*(?=[\d(])/gi;
    if (t.search(ROOT_RE) >= 0 && keys.some((k) => /√/.test(k)) && !/\b(?:cube|cubed|fourth|third)\s+root/i.test(t)) out.push([t.replace(ROOT_RE, '$1√').replace(/\s+√/g, '√')]);
    // "pfk1" for PFK-1, "3c2e bond" for 3c-2e bond
    const noHyphen = (x) => x.toLowerCase().replace(/(\w)-(?=\w)/g, '$1');
    if (/^[a-z]{2,}\d{1,3}$/i.test(t)) for (const k of keys) if (/^[A-Za-z]{2,}-\d{1,3}$/.test(k.trim()) && noHyphen(k.trim()) === t.toLowerCase()) out.push([k]);
    const shortKind = t.match(/^(\d?[a-z\d-]*\d[a-z\d-]*)\s+(bonds?|receptors?|cells?|waves?|proteins?)$/i);
    if (shortKind && new RegExp(`\\b(?:what|which)\\b[^,.?]{0,40}\\b${shortKind[2].replace(/s$/i, '')}s?\\b`, 'i').test(q)) for (const k of keys) if (/\d/.test(k) && /^[\w-]{2,8}$/.test(k.trim()) && noHyphen(k.trim()) === noHyphen(shortKind[1])) out.push([k]);
    // "10^3 Hz" for 1000 HZ
    const powerUnit = t.match(/^10\s*\^\s*\(?\s*(\d{1,2})\s*\)?\s*([a-zμΩ°].*)$/i);
    if (powerUnit && +powerUnit[1] < 16) out.push([`1${'0'.repeat(+powerUnit[1])} ${powerUnit[2]}`]);
    // "square" and "the cube" on "raised to what power"
    const exponent = t.match(/^(?:the\s+)?(square|cube)$/i);
    if (exponent && /\b(?:what|which)\s+(?:power|exponent)\b/i.test(q) && !/\broot\b/i.test(q)) out.push([/s/i.test(exponent[1]) ? '2' : '3']);
    // "none" for 0 ONLY on an "identify all"
    if (/^(?:none|0|zero|none\s+of\s+(?:them|these|the\s+above|the\s+three)|no\s*ne)$/i.test(t) && /^0 only$/i.test(question.answer.text.trim())) out.push([question.answer.text]);
    // "from 0 to 14", "between 0 and 14" for the range 0 TO 14
    const span = t.match(/^(?:from\s+([\d.,]+)\s*([a-z%°][a-z%° ]*?)?\s+to\s+|between\s+([\d.,]+)\s*([a-z%°][a-z%° ]*?)?\s+and\s+)([\d.,]+)\s*([a-z%°][a-z%° ]*)?$/i);
    if (span && !/\bratio\b/i.test(q)) {
      const lo = span[1] || span[3], hi = span[5], unit = span[6] || span[2] || span[4];
      const range = (k) => { const m = k.trim().match(/^([\d.,]+)\s*(?:[a-z%°][a-z%° ]*?)?\s*(?:to|-|–)\s*([\d.,]+)\s*(?:[a-z%°][a-z%° ]*)?$/i); return m && +m[1].replace(/,/g, '') < +m[2].replace(/,/g, '') && m[1] === lo && m[2] === hi; };
      if (keys.some(range)) out.push([`${lo} to ${hi}${unit ? ` ${unit}` : ''}`], [`${lo}-${hi}${unit ? ` ${unit}` : ''}`]);
    }
    // "ʻaʻā" for aa
    if (/[ʻʼʽ]/.test(t)) out.push([t.replace(/[ʻʼʽ]/g, "'")]);
    // "a neutron turns into a proton", "neutron -> proton" for THE CHANGE OF A
    // NEUTRON TO A PROTON
    const change = (x) => {
      const y = x.trim().replace(/^(?:the|it)\s+/i, '').replace(/\s+/g, ' ');
      const VERB = '(?:(?:is|are|gets?|being)\\s+)?(?:turn(?:s|ed|ing)?|chang(?:es?|ed|ing)|convert(?:s|ed|ing)?|transform(?:s|ed|ing)?|decay(?:s|ed|ing)?)';
      const m = y.match(/^(?:change|changing|changes|conversion|converting|converts|transformation|transforming|transforms|turning|turns|decay|decaying)\s+(?:of\s+|from\s+)?(?:an?\s+|the\s+)?(.+?)\s+(?:in)?to\s+(?:an?\s+|the\s+)?(.+)$/i)
        || y.match(new RegExp(`^(?:an?\\s+)?(.+?)\\s+(?:${VERB}\\s+(?:in)?to|becom(?:es?|ing)|(?:in)?to)\\s+(?:an?\\s+|the\\s+)?(.+)$`, 'i')) || y.match(/^(?:an?\s+)?(.+?)\s*(?:-+>|→)\s*(?:an?\s+)?(.+)$/i);
      return m && [m[1], m[2]].every((w) => w.split(' ').length < 5) ? [m[1], m[2]].map((w) => normalize(w)) : null;
    };
    const turned = change(t);
    const anyWay = /\b(?:chang|conver|transform|turn|becom|decay|transition|production)/i.test(q);
    if (turned && (anyWay || !/-+>|→|\b(?:turn|chang|conver|transform|decay|becom)/i.test(t)) && turned.every((w) => /[A-Z]{3}/.test(w) && !/\d/.test(w))) {
      for (const k of keys) { const own2 = change(k); if (own2 && own2[0] === turned[0] && own2[1] === turned[1]) { out.push([k]); break; } }
    }
    // the four forces by any of their names: "gravity, electromagnetism,
    // strong nuclear, weak nuclear"
    const FORCE = [[/^(?:gravity|gravitation|gravitational)$/i, 0], [/^(?:electromagneti(?:c|sm)|em)$/i, 1], [/^strong(?: nuclear)?$/i, 2], [/^weak(?: nuclear)?$/i, 3]];
    const force = (x) => { const w = x.replace(/^the\s+/i, '').replace(/[\s(]+(?:force|interaction)s?\)?$/i, '').trim(); const m = FORCE.find(([re]) => re.test(w)); return m ? m[1] : -1; };
    const forces = pieces(t).map(force);
    if (forces.length > 2 && forces.every((x) => x >= 0) && new Set(forces).size === forces.length) {
      for (const k of keys) {
        const mine = pieces(k), kinds = mine.map(force);
        if (kinds.length !== forces.length || kinds.some((x) => x < 0) || !kinds.every((x) => forces.includes(x))) continue;
        out.push([forces.map((x) => mine[kinds.indexOf(x)]).join(/;/.test(k) ? '; ' : ', ')]);
        break;
      }
    }
    // the items of a ranking or an "identify all", each without the words they
    // share: "sulfuric, hydrochloric, acetic", "hcl"-style names stay as typed
    const parts = t.split(/\s*(?:[,;<>]|\bthen\b|\band\b)\s*(?:and\s+|then\s+)?/i).filter(Boolean);
    if (parts.length > 1 && parts.length < 9 && !parts.some((x) => /^\d*$/.test(x)) && !/[\^*]|[-−–+]\)?\s*(?:[,;]|$)/.test(t)) {
      const count2 = detectItemCount(q);
      const listed = count2 ? extractItemTexts(q, count2) || [] : question.answer.text.split(/\s*[,;]\s*(?:and\s+)?/i);
      const said2 = (x) => normalize(x).split(' ').filter((w) => w && !/^(?:THE|AN?|OF|AND|OR|IN)$/.test(w));
      const items = listed.map(said2);
      const held = normalize(q);
      if (items.length > 1 && items.every((x) => x.length) && (count2 || question.answer.text.split(/[,;]/).every((x) => held.includes(normalize(x.replace(/^\s*and\s+/i, '')))))) {
        // ("carbon" isn't carbon dioxide, though two of the items are dioxides)
        const lead = normalize(count2 ? q.slice(0, (itemMarkers(q)[0] || {}).index || 0) : '');
        const shared = (w) => /^\d/.test(w) || (items.filter((x) => x.includes(w)).length > 1 && (!/(?:IDE|ATE|ITE)$/.test(w) || lead.includes(w)));
        const which = parts.map((p) => {
          const w = said2(p);
          const fit = items.map((x, i) => i).filter((i) => w.length && w.every((y) => items[i].includes(y)) && items[i].every((y) => w.includes(y) || shared(y)) && w.some((y) => !shared(y)));
          return fit.length === 1 ? fit[0] : -1;
        });
        if (which.every((i) => i >= 0) && new Set(which).size === which.length) out.push([which.map((i) => (count2 ? i + 1 : listed[i].replace(/[.?\s]+$/, ''))).join(', ')]);
      }
    }
    // The rest is from a sixth sample of 300 (also December 30, 2026).
    // "60k" for 60,000 (not on a question about kelvins)
    const thousands = t.match(/^([-−–]?\d{1,3}(?:\.\d{1,2})?)\s?k$/);
    if (thousands && +thousands[1].replace(/[−–]/, '-') && !/kelvin|\bK\b/.test(q) && keys.some((k) => /^[-−–]?[\d,]+(?:\s|$)/.test(k.trim()))) out.push([String(Math.round(+thousands[1].replace(/[−–]/, '-') * 1000))]);
    // "x is 26, y is 15" for x = 26, y = 15
    if (/\bis\s+[-−–]?[\d.]/i.test(t) && keys.some((k) => /=/.test(k))) out.push([t.replace(/\s+is\s+(?=[-−–]?[\d.(√])/gi, ' = ')]);
    // "(x - 8)" for x − 8
    const whole = t.match(/^\(([^()]+)\)$/);
    if (whole && /[a-z]/i.test(whole[1]) && /[+\-−–]/.test(whole[1]) && !/,/.test(whole[1])) out.push([whole[1]]);
    // "the end point" for ENDPOINT, "hot spots" for HOTSPOT
    if (/^(?:the\s+)?[a-z]{2,}\s+[a-z]{3,}$/i.test(t)) {
      const run = t.replace(/^the\s+/i, '').replace(/\s+/g, '').toUpperCase();
      for (const k of keys) { const w = k.trim().toUpperCase(); if (/^[A-Z]{6,}$/.test(w) && (run === w || run === w + 'S' || run + 'S' === w)) { out.push([k]); break; } }
    }
    // "reals", "ℝ", "-inf < x < inf" for ALL REAL NUMBERS
    if (/^(?:ℝ|R|(?:the\s+)?(?:set\s+of\s+)?(?:all\s+)?(?:the\s+)?(?:reals|real\s+numbers?)|(?:negative\s+|[-−–]\s*)(?:inf|infinity|∞)\s*(?:to|<\s*[xy]\s*<)\s*(?:positive\s+|\+\s*)?(?:inf|infinity|∞))$/i.test(t)) {
      const all = keys.find((k) => /^(?:x\s+(?:is|can be)\s+)?all\s+reals?(?:\s+numbers?)?$/i.test(k.trim()));
      if (all) out.push([all]);
    }
    // "2*2*2*3*3*5" for the prime factorization 2^3 × 3^2 × 5
    if (/\bprime\s+factori[sz]/i.test(q) && /^\d+(?:\s*[x×*·,]\s*\d+)+$/i.test(t)) {
      const count = {};
      t.split(/\s*[x×*·,]\s*/i).forEach((n) => { count[n] = (count[n] || 0) + 1; });
      out.push([Object.keys(count).sort((a, b) => a - b).map((n) => (count[n] > 1 ? `${n}^${count[n]}` : n)).join(' × ')]);
    }
    // the items of a ranking by the number each starts with: "80, 50, 10" for
    // 10, 50 and 80 kiloparsecs
    const startsWith = t.split(/\s*(?:,|<|>|;|\bthen\b)\s*(?:then\s+)?/i).map((x) => x.match(/^([\d.]+)\s*([a-zμ/]*)$/i));
    if (startsWith.length > 2 && startsWith.every(Boolean) && isRankingQuestion(q)) {
      const n = detectItemCount(q), texts = n ? extractItemTexts(q, n) || [] : [];
      const own = texts.map((x) => (x.trim().match(/^([\d.]+)\s*[a-z%°]/i) || [])[1]);
      if (own.length === startsWith.length && own.every(Boolean) && new Set(own).size === own.length && !own.every((x) => +x <= n)) {
        const order = startsWith.map((m) => own.indexOf(m[1]));
        if (order.every((x) => x >= 0) && new Set(order).size === order.length) out.push([order.map((x) => x + 1).join(', ')]);
      }
    }
    // "al, na, p" for the symbols Al, Na, P of a key that lists elements
    if (/^[a-z]{1,2}(?:\s*(?:,|\band\b|<)\s*(?:and\s+)?[a-z]{1,2})+$/.test(t)) out.push([t.replace(/\b(?!and\b)[a-z]/g, (c) => c.toUpperCase())]);
    return out;
  }

  function otherReadings(question, typed) {
    const out = [];
    // ("3 plus 2i" for 3 + 2i, "3 minus root 10" for 3 − √10; December 30, 2026)
    const SIDE = '(?:\\d[\\d.,/]*[a-z]?|[a-z]|\\))', NEXT = '(?=\\s*(?:\\d|√|\\(|root\\b|sqrt|square root|[a-z]\\b))';
    const signed = String(typed).replace(new RegExp(`((?:^|[^a-z])${SIDE})\\s+(plus|minus)\\s+${NEXT}`, 'gi'), (_, a, w) => `${a} ${w.toLowerCase() === 'plus' ? '+' : '-'} `);
    if (question.format !== 'MC' && signed !== String(typed) && !/\b(?:plus|minus)\b/i.test(question.answer.text)) out.push([question, signed]);
    const q = question.question || '';
    const keys = [question.answer.text, ...(question.answer.accept || [])].map(String);
    const t = String(typed).trim().replace(/(\S)[\s.?]+$/, '$1').replace(/^(?:is\s+it|would\s+it\s+be|could\s+it\s+be|it\s+is|it['’]?s)\s+/i, '');
    const add = (x, asked) => { if (x && (asked || x !== typed)) out.push([asked || question, x]); };
    add(t);
    if (question.format !== 'MC') for (const x of plainForms(question, t, keys)) add(x);
    if (question.format === 'MC') {
      // the choice letter for letter, its symbols typed as a keyboard has
      // them ("90 degrees", "f/sqrt(2)", "sigma_2p"), with its letter or not
      const spelled = (x) => plainTyping(String(x).trim().replace(/[.]$/, ''));
      const letters = Object.keys(question.choices || {});
      const m = t.match(/^\(?([WXYZ])\)?[.:]?\s+(\S.*)$/i);
      const is = (x) => { const l = letters.filter((k) => spelled(question.choices[k]) === spelled(x) && wholeChoice(x, question.choices[k])); return l.length === 1 ? l[0] : null; };
      const L = is(t) || (m && is(m[2]) === m[1].toUpperCase() ? m[1].toUpperCase() : null) || is(String(typed).trim().replace(/(\S)[\s.?]+$/, '$1'));
      if (L) add(L);
      return out;
    }
    // "1) astigmatism; 2) 3" for "1) ASTIGMATISM; 2) 3 ONLY": the parts under
    // their own labels, in step with the key's, read without them (a part that
    // was a bare number was refused until December 28, 2026)
    // Each part has to be right in its own place: the labels say the order.
    const PART_RE = /^\(?(\d|I{1,3}|IV|V)\s*[).:]\s*(?=\S)(.*)$/i;
    const labelled = t.split(/\s*;\s*/).map((p) => p.match(PART_RE));
    const inStep = (m, i) => m && (/\d/.test(m[1]) ? +m[1] : ROMAN[m[1].toUpperCase()]) === i + 1 && !/^\d+\s*:\s*\d/.test(m[0]);
    if (labelled.length > 1 && labelled.every(inStep)) {
      const bare = (p) => plainTyping(p.replace(/\s+only$/i, '').replace(/,?\s+and\s+(?=\d)/gi, ',').replace(/,\s+/g, ','));
      const fits = (k) => {
        const parts = k.split(/\s*;\s*/).map((p) => (p.match(PART_RE) || [0, 0, p])[2]);
        return parts.length === labelled.length && parts.every((p, i) => bare(p) === bare(labelled[i][2])
          || (/[a-z]{3}/i.test(p.replace(/\bonly\b/i, '')) && checkAnswerOnce({ question: '', format: 'SA', answer: { text: p, accept: [], reject: [] } }, labelled[i][2]).correct));
      };
      if (keys.some(fits)) add(labelled.map((m) => m[2]).join('; '));
    }
    // "i, ii, and iii"
    if (/^(?:i{1,3}|iv|vi{0,3})(?:(?:\s*[,;&]\s*|\s+)(?:and\s+)?(?:i{1,3}|iv|vi{0,3}))+$/i.test(t) && detectItemCount(q)) add(t.toUpperCase().match(/VI{0,3}|IV|I{1,3}/g).map((x) => ROMAN[x]).join(', '));
    // "four R" for 4R
    const four = t.match(/^(-|negative\s+|minus\s+)?([a-z]+)\s+(?=[A-Za-z(])/i);
    if (four && SPELLED_NUMBERS.indexOf(four[2].toUpperCase()) > 1 && keys.some((k) => /^[-−–]?\d+[A-Za-z(]/.test(k))) add(`${four[1] ? '-' : ''}${SPELLED_NUMBERS.indexOf(four[2].toUpperCase())}${t.slice(four[0].length)}`);
    const named = itemsWrittenOut(question, String(typed).trim()) || itemsWrittenOut(question, t);
    if (named) add(named);
    // numbers: "negative 8", ".2" and "0.2", "1.6 times 10 to the -9"
    const NUMBER = SPELLED_NUMBERS.join('|').toLowerCase();
    const said = t.replace(new RegExp(`(^|[\\s,;(=])((?:negative|minus)\\s+)?(${NUMBER})(?=\\s+(?:thousand|million|billion|trillion|percent)\\b)`, 'gi'), (m, a, neg, w) => a + (neg || '') + SPELLED_NUMBERS.indexOf(w.toUpperCase()))
      .replace(new RegExp(`(^|[\\s,;(=])(?:negative|minus)\\s+(${NUMBER})\\b`, 'gi'), (m, a, w) => a + '-' + SPELLED_NUMBERS.indexOf(w.toUpperCase()))
      .replace(/(^|[\s,;(=])(?:negative|minus)\s+(?=[\d.])/gi, '$1-')
      .replace(/\s*(?:times|x|\*|×)\s*(?:10|ten)\s+to\s+the\s+(?:(negative|minus)\s+|([-−–])\s*)?(\d+|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|one|two|three|four|five|six|seven|eight|nine|ten)(?:st|nd|rd|th)?(?:\s+power)?\b/gi,
        (m, w, d, n) => { const N = n.toUpperCase(); const v = /\d/.test(n) ? n : ORDINAL_WORDS[N] || SPELLED_NUMBERS.indexOf(N); return ` x 10^${w || d ? '-' : ''}${v}`; });
    add(said);
    if (/(^|[^\d.])\.\d/.test(said)) add(said.replace(/(^|[^\d.])\.(?=\d)/g, '$10.'));
    if (/(^|[^\d.])0\.\d/.test(said) && keys.some((k) => /(^|[^\d.])\.\d/.test(k))) add(said.replace(/(^|[^\d.])0\.(?=\d)/g, '$1.'));
    // "101,325 pascals" for 101325
    const comma = t.match(/^-?\d{1,3}(?:,\d{3})+(?![\d,])/);
    if (comma && keys.some((k) => k.startsWith(comma[0].replace(/,/g, '')))) add(t.replace(comma[0], comma[0].replace(/,/g, '')));
    // "6 1/4" for 25/4 or 6.25, "24½" for 49/2
    const mixed = t.replace(VULGAR_RE, (m, digit, f) => `${digit ? digit + ' ' : ''}${VULGAR[f]}`).match(/^(-?)\s*(\d{1,4})\s+(\d{1,3})\/(\d{1,3})(?![\d/])(.*)$/);
    // (not where the form is what the question asks for)
    if (mixed && +mixed[3] < +mixed[4] && !/[\d]/.test(mixed[5]) && !/\bimproper\b|\b(?:as|in|to|into) (?:an? )?(?:\w+ )?(?:decimal|fraction)/i.test(q)) {
      const top = +mixed[2] * +mixed[4] + +mixed[3], value = top / +mixed[4];
      add(`${mixed[1]}${top}/${mixed[4]}${mixed[5]}`);
      if (Number.isInteger(value * 1000)) add(`${mixed[1]}${value}${mixed[5]}`);
    }
    // "+/- 2/3", "plus or minus 2/3" for ±2/3
    if (/plus\s+or\s+minus|\+\s*\/?\s*-/i.test(t) && keys.some((k) => /±/.test(k))) add(t.replace(/(?:plus\s+or\s+minus|\+\s*\/?\s*-)\s*/gi, '±'));
    // "50 x sqrt(3)" for 50 × √3
    if (/\d\s*x\s*(?:sqrt|√|[A-Za-z]{3})/i.test(t) && keys.some((k) => /\d\s*×\s*(?:√|sqrt|[A-Za-z]{3})/i.test(k))) add(t.replace(/(\d)\s*x\s*(?=sqrt|√|[A-Za-z]{3})/gi, '$1 × '));
    // "force x distance"
    if (/[A-Za-z]{2,}\s+x\s+[A-Za-z]{2,}/i.test(t) && keys.some((k) => /×/.test(k))) add(t.replace(/([A-Za-z]{2,}\s+)x(?=\s+[A-Za-z]{2,})/gi, '$1×'));
    // "everything but 2"
    if (/^(?:everything|all\s+of\s+them|all)\s+(?:but|except|besides|except\s+for)\s/i.test(t)) add(t.replace(/^(?:everything|all\s+of\s+them|all)\s+(?:but|except\s+for|except|besides)\s+/i, 'all but '));
    // a ranking with "<" or ">", in the direction the question asks for
    if (/[<>]/.test(t) && isRankingQuestion(q) && !/<.*>|>.*</.test(t) && /</.test(t) !== DOWNWARD_RE.test(q)) add(t.replace(/\s*[<>]\s*/g, ', '));
    // "Mercury/Venus" for a list of two
    if (/[A-Za-z]/.test(t) && !/[,;]/.test(t) && !keys.some((k) => /\//.test(k)) && t.split('/').length > 1 && t.split('/').every((x) => /^\s*(?:[A-Za-z][A-Za-z' .-]{2,}|(?:[A-Z][a-z]?\d*)+)\s*$/.test(x))
      && keys.some((k) => /[,;]|\band\b/i.test(k))) add(t.replace(/\s*\/\s*/g, ', '));
    // "3/5/4/1/2" for a list of three or more item numbers
    if (/^\s*[1-9](?:\s*\/\s*[1-9]){2,}\s*$/.test(t) && detectItemCount(q)) add(t.replace(/\s*\/\s*/g, ', '));
    for (const x of ionForms(question, t, keys)) add(x);
    // "Ca+2" and "Ca++" for Ca^(2+)
    const ion = t.match(/^([A-Za-z]{1,2})\s*(?:([+-])\s*(\d)|(\+\+|--))$/);
    if (ion && keys.some((k) => /[+\-−–]\)?\s*$|\^\(?\d*[+\-−–]/.test(k))) add(`${ion[1]}^(${ion[3] || 2}${(ion[2] || ion[4])[0]})`);
    // "conservation of angular momentum" for the law of it
    const kind = keys.map((k) => (k.match(/^(?:the\s+)?((?:law|principle|theory)\s+of(?:\s+the)?)\s/i) || [])[1]).find(Boolean);
    if (kind && /\s/.test(t) && new RegExp(`\\b${kind.split(/\s/)[0]}`, 'i').test(q) && (keyIsLaw(question.answer.text) || !wordsOfQuestion(t, q))) add(`${kind} ${t}`);
    // a key that gives its items and their numbers, "f, d, p, s (4, 3, 2, 1)"
    const both = keys.map((k) => k.match(/^([^()]*[A-Za-z][^()]*?)\s*\(\s*([1-9](?:[\s,]+[1-9])+)\s*\)$/)).find(Boolean);
    const turned = keys.map((k) => k.match(/^([1-9](?:\s*,\s*[1-9])+)\s*\([^()]*\)$/)).find(Boolean);
    if (turned) add(t, { ...question, answer: { ...question.answer, text: turned[1] } });
    if (both) add(t, { ...question, answer: { ...question.answer, text: both[1] } });
    // From the players' "I was right" clicks, where two readers working apart
    // were both certain a moderator would take the answer (December 28, 2026):
    // "11 to 9" for the ratio 11/9
    const ratio = /\bratio\b|\bodds\b/i.test(q) && t.match(/^(\d+(?:\.\d+)?)\s+to\s+(\d+(?:\.\d+)?)$/i);
    if (ratio && keys.some((k) => k.replace(/\s/g, '') === `${ratio[1]}/${ratio[2]}`)) add(`${ratio[1]}/${ratio[2]}`);
    // "17/25" for 0.68 m and "10/3" for 3 1/3 hours, not where the question
    // asks for a decimal or a rounded number, or gives the fraction itself
    // (3/6 for 1/2 stays Close, as an unreduced fraction does everywhere)
    const over = t.replace(VULGAR_RE, (m, digit, f) => (digit ? m : VULGAR[f])).match(/^(-?)(\d{1,4})\s*\/\s*(\d{1,4})$/);
    const common = (m, n) => (n ? common(n, m % n) : m);
    if (over && +over[3] > 1 && common(+over[2], +over[3]) === 1 && !/\b(?:decimal|nearest|percent|round(?:ed)?|significant|sig\.? figs?|scientific notation)\b/i.test(q) && !q.replace(/\s/g, '').includes(`${over[2]}/${over[3]}`)) {
      const value = +over[2] / +over[3], whole = Math.floor(value), rest = +over[2] % +over[3];
      if (Number.isInteger(+(value * 10000).toFixed(6))) add(`${over[1]}${value}`);
      if (whole && rest && keys.some((k) => /\d\s+\d+\/\d/.test(k)) && !/\bmixed\b/i.test(q)) add(`${over[1]}${whole} ${rest}/${over[3]}`);
    }
    // "-8 a b^2 c sqrt(5c)" for -8ab^2 c√(5c): a product spaced out
    if (/^-?\d*(?:\.\d+)?\s*(?:[a-z](?:\^\(?-?\w+\)?)?\s+)+(?:[a-z](?:\^\(?-?\w+\)?)?|(?:sqrt|√)\s*\(?\w+\)?)$/i.test(t) && /[a-z]\s/i.test(t)
      && keys.some((k) => /^[-−–]?\d*[a-z](?:\^\(?-?\w+\)?)?[a-z√ ]/i.test(k) && !/[a-z]{4}/i.test(k.replace(/sqrt/gi, '')))) add(t.replace(/\s+/g, ''));
    // "cube root 7" for the cube root of 7
    if (/\broot\s+(?!of\b)[\d(a-z]/i.test(t) && keys.some((k) => /[√∛]|\b(?:sqrt|cbrt|root)\b/i.test(k))) add(t.replace(/\b((?:square|cube)\s+root)\s+(?!of\b)(?=[\d(a-z])/gi, '$1 of '));
    // "cos(x) + isin(x)"
    if (/\bi(?=(?:sin|cos)\b)/.test(t)) add(t.replace(/\bi(?=(?:sin|cos)\b)/g, 'i '));
    // "xrays", and an ordinal in figures inside a name ("newtons 3rd law")
    if (/\bxrays?\b/i.test(t)) add(t.replace(/\bx(?=rays?\b)/gi, 'x-'));
    const nth = t.replace(/\b([1-9])(?:st|nd|rd|th)\b/gi, (m, d) => ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth'][d - 1]);
    if (nth !== t && /[a-z]{4}/i.test(t)) add(nth);
    // "Faraday's law of electromagnetic induction" for his law of induction
    if (/\blaw\s+of\s+electromagnetic\s+induction\b/i.test(t) && keys.some((k) => /faraday/i.test(k))) add(t.replace(/electromagnetic\s+/i, ''));
    // "1" for the first law, where the question asks which law
    if (/^[0-3]$/.test(t) && /\b(?:which|what)\s+(?:of\s+\S+\s+)?(?:\w+\s+)?laws?\b/i.test(q) && !detectItemCount(q)) {
      const word = ['zeroth', 'first', 'second', 'third'][+t];
      if (keys.some((k) => new RegExp(`^(?:the\\s+)?${word}\\b`, 'i').test(k))) add(word);
    }
    // "doesn't change" for REMAINS THE SAME, and "remains the same" in a part keyed SAME
    if (/^(?:it\s+)?(?:does\s*n['’]?t|does\s+not|do\s*n['’]?t|do\s+not)\s+change$/i.test(t)) { add('no change'); add('remains the same'); }
    if (/[;,]|\d\)/.test(t) && keys.some((k) => /(?:^|[;,)]\s*)same(?=\s*(?:;|,|$))/i.test(k))) add(t.replace(/\b(?:remains?|stays?|is|be)\s+the\s+same\b/gi, 'same'));
    // "2n = 63", where the question says what 2n is
    const equal = t.match(/^(\d[a-z])\s*=\s*(-?[\d.,/]+)$/i);
    if (equal && new RegExp(`(?:^|[^\\w])${equal[1]}\\s*=`, 'i').test(q)) add(equal[2]);
    // the items by name run together, "glycolysis pyruvate oxidation krebs
    // cycle", "population 1 population 2" (every name long enough to be told
    // apart, or the numbers wouldn't be the question's)
    const labels = [...q.matchAll(/(?:^|[\s,;:?(])([1-9])[).:]\s*([^;,?]+?)(?=\s*(?:[;,.?]|\band\b|\s[1-9][).:]|$))/g)].map((m) => ({ no: +m[1], x: normalize(m[2]) }));
    // (from the last "1)" on, in step: the "4)" of "(0,4)" is no item)
    const from = labels.map((m) => m.no).lastIndexOf(1), told = labels.slice(Math.max(from, 0)).map((m) => m.x);
    if (told.length > 2 && labels.slice(from).every((m, i) => m.no === i + 1) && told.every((x) => x.length > 3) && new Set(told).size === told.length && !/[,;/<>]|\band\b/i.test(t)) {
      const find = told.map((x, i) => [x, i]).sort((a, b) => b[0].length - a[0].length), got = [];
      let left = normalize(t);
      while (left) {
        const hit = find.find(([x]) => left === x || left.startsWith(`${x} `));
        if (!hit || got.includes(hit[1] + 1)) { got.length = 0; break; }
        got.push(hit[1] + 1); left = left.slice(hit[0].length).trim();
      }
      if (got.length > 1) add(got.join(', '));
    }
    // "main sequence star, red giant, white dwarf" where the key has MAIN
    // SEQUENCE and the question's list "main sequence star"
    const parts = question.answer.text.split(/\s*;\s*/).map((k) => normalize(k));
    const listed = (q.match(/:\s*([^:]*;[^:]*)$/) || [0, ''])[1].split(/\s*;\s*|\?\s*/).map((x) => normalize(x.replace(/^(?:and|or)\s+/i, ''))).filter(Boolean);
    if (parts.length > 1 && listed.length >= parts.length && !/\d/.test(question.answer.text)) {
      const typedParts = t.split(/\s*[;,]\s*/).map((x) => normalize(x));
      const full = parts.map((k) => { const hit = listed.filter((x) => x === k || x.startsWith(`${k} `)); return hit.length === 1 ? hit[0] : null; });
      if (typedParts.length === parts.length && full.every(Boolean) && full.some((x, i) => x !== parts[i]) && typedParts.every((x) => full.includes(x) || parts.includes(x))) add(typedParts.map((x) => (full.includes(x) ? parts[full.indexOf(x)] : x)).join('; '));
    }
    for (const [x, asked] of typedLikeTheKey(question, t, keys)) add(x, asked);
    const us = american(t), keysUs = keys.map(american);
    if (us !== t.toLowerCase() || keysUs.some((k, i) => k !== keys[i].toLowerCase())) {
      const a = question.answer;
      add(us, { ...question, question: american(q), answer: { ...a, text: american(a.text), accept: (a.accept || []).map((k) => american(k)), reject: (a.reject || []).map((k) => american(k)) } });
    }
    return out;
  }
  // Multiple choice takes the choice's text whole (the owner, December 28,
  // 2026): "30" isn't "30 percent", "4s^1 3d^10" isn't "[Ar] 4s^1 3d^10" and
  // "85 ohm" isn't "85 ohms". False when what was typed is the choice with
  // words left out, or a word in the other number. A sign may stand for its
  // word ("30%").
  const SIGN_FOR_WORD = [[/^percent$/, /%/], [/^(?:over|per|divided|by)$/, /\//], [/^(?:to|the|power|raised|squared|cubed)$/, /\^/], [/^(?:times|multiplied|by)$/, /[*×·]|\sx\s/i],
    [/^(?:negative|minus)$/, /[-−–]/], [/^plus$/, /\+/], [/^(?:equals?|is|to)$/, /=/], [/^degrees?$/, /[°º]/], [/^(?:square|cube|root|of|the)$/, /√|∛/], [/^(?:is|less|greater|than|or|equal|to)$/, /[<>≤≥]/], [/^dollars?$/, /\$/]];
  // A choice's text with every possessive ending off and the hyphen between
  // two words a space: "Ohm law" for "Ohm's Law", "chi squared test", "N m"
  // for "N-m", "Cl 37" for "Cl-37". A minus sign and a bond stay.
  // (Since December 31, 2026.)
  const HYPHEN_UNITS_RE = /(^|[^A-Za-z])(kg|N|J|V|W|A|C|T|Pa)-(?=(?:m|s|h)(?![A-Za-z]))/g;
  const FUNCTION_NAME_RE = /^(?:a?(?:sin|cos|tan|sec|csc|cot)h?|arc(?:sin|cos|tan)|ln|log|exp|sqrt)$/i;
  function looseChoice(t) {
    // (in an equation a hyphen is a minus sign: "ΔG = ΔH-TΔS")
    const equation = /=/.test(t);
    const isWord = (w) => w.length >= 3 && !/[Α-ω]/.test(w) && !FUNCTION_NAME_RE.test(w);
    return isotopeSpaced(String(t).replace(/[‐‑–]/g, '-').replace(/[’‘]/g, "'"))
      .replace(/([\p{L}]+)'s(?![\p{L}\p{N}])/gu, (m, w) => (/^(?:it|he|let|she|that|what|who|here|there|how|where|when)$/i.test(w) ? m : w))
      .replace(/([\p{L}]{2,}s)'(?![\p{L}\p{N}])/gu, '$1')
      .replace(HYPHEN_UNITS_RE, '$1$2 ')
      .replace(/(\p{L}+)-(?=(\p{L}+))/gu, (m, a, b) => (!equation && (isWord(a) || isWord(b)) ? a + ' ' : m))
      .replace(/\s+/g, ' ').trim();
  }
  function wholeChoice(typed, choice) {
    const words = (x) => String(x).normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g, '').match(/[\p{L}\p{N}]+/gu) || [];
    const have = words(typed), want = words(choice), text = have.join('');
    if (text === want.join('')) return true;
    if (have.length === want.length && have.every((w, i) => w === want[i] || w === `${want[i]}s` || want[i] === `${w}s`)) return false;
    // the places in the typed text each word can end at, with and without a
    // word really left out
    let kept = new Set([0]), cut = new Set();
    for (const w of want) {
      const free = SIGN_FOR_WORD.some(([word, sign]) => word.test(w) && sign.test(typed));
      const next = (from) => [...from].filter((at) => text.startsWith(w, at)).map((at) => at + w.length);
      const nowKept = new Set([...next(kept), ...(free ? kept : [])]);
      cut = new Set([...next(cut), ...cut, ...(free ? [] : kept)]);
      kept = nowKept;
    }
    return kept.has(text.length) || !cut.has(text.length);
  }
  // Only a piece of the key, where the rest is what was asked: "m/s" for 1
  // m/s, "million" for ONE MILLION, "B" for 1B in base 16, "B" for A AND B
  // ("A" read as an article), "s" for SECONDS * AMPERES. Right until
  // December 30, 2026.
  function halfOfAPair(question, userInput) {
    const typed = String(userInput == null ? '' : userInput).trim().replace(/^the\s+/i, '').replace(/[.?!"'”“]+$/, '').toLowerCase();
    const q = String(question.question || '');
    const flat = (x) => String(x).toLowerCase().replace(/[−–]/g, '-').replace(/[\s"'()“”]+/g, '');
    const one = flat(typed), listed = (question.answer.accept || []).map(flat);
    if (one && !listed.includes(one)) {
      // one of the two things asked for: "+2" for "+2, octahedral"
      const whole = String(question.answer.text || '').trim();
      const two = /\b(?:or|only)\b/i.test(whole) ? [] : whole.split(/\s*[,;]\s*(?!\d)(?:and\s+)?|\s+and\s+/i).filter(Boolean);
      const label = (x) => x.replace(/^\(?(?:\d|I{1,3})[).]\s*/, '');
      // ("3√5, √45" and "0.25 mol; 1/4 mol" are one value written twice: with
      // no "and" between them, the question has to ask for two things)
      const asksTwo = /\s+and\s+/i.test(whole) || /\btwo\b|\b2[.):]|_{3,}.*_{3,}/i.test(q) || /\band\b/i.test(q.split(/[.;]\s/).pop());
      const size = (x) => { const m = label(x).match(/^(-?[\d.,]*\d)\s*(?:[a-z\/°%][a-z\/°%^\d\s·.-]{0,28})?$/i); return m && m[1]; };
      if (two.length === 2 && asksTwo && /\d/.test(one) && two.every((x) => flat(x) !== one) && two.some((x) => size(x) === one) && two.some((x) => !/\d/.test(label(x))) && !listed.some((k) => /^-?[\d.]+$/.test(k))) return true;
      if (two.length === 2 && asksTwo && !/^[(\[]/.test(whole) && !/\b(?:one|any|either|an?\s+example)\b(?!\s+(?:is|and|has))/i.test(q.split(/[.;]\s/).pop()) && flat(two[0]) !== flat(two[1])
        && !two.some((x) => listed.includes(flat(x)) || listed.includes(flat(label(x)))) && two.some((x) => flat(x) === one || (flat(label(x)) === one && label(x) !== x))) return true;
      // the size without the direction the question asks for
      const way = whole.match(/^(.*?\d.*?)[\s,]+(?:and\s+)?(?:(?:to|towards?)\s+the\s+)?(?:left|right|north\w*|south\w*|east\w*|west\w*|NE|NW|SE|SW|up(?:wards?)?|down(?:wards?)?|clockwise|counter-?\s?clockwise|inwards?|outwards?)(?:\s+of\s+(?:true\s+)?(?:north|south|east|west))?$/i);
      const from = whole.match(/^(?:to\s+the\s+)?(?:left|right|north\w*|south\w*|east\w*|west\w*|up\w*|down\w*)(?:\s+at)?[\s,]+(-?[\d.,]*\d)/i);
      const numbers = [from && from[1], ...listed.map((k) => (/(?:left|right|north|south|east|west|up|down)/.test(k) && (k.match(/-?[\d.]*\d(?:\/\d+)?/) || [])[0]))].filter(Boolean);
      if ((from || way) && /\bdirections?\b/i.test(q) && numbers.includes(one)) return true;
      if (way && /\bdirections?\b|\bbearing\b/i.test(q) && [way[1], way[1].match(/^\D*?(-?[\d.,]*\d)/)[1]].some((x) => flat(x) === one)
        && !listed.some((k) => k.startsWith(one) && /^[^a-z]*(?:n|m\/s|metersper|newtons?|degrees|meters?|km|miles)?[^a-z]*$/.test(k))) return true;
    }
    if (/^absolute\s+zero$/i.test(String(question.answer.text).trim()) && /^(?:0|zero)$/.test(typed)) return true;
    if (!typed || typed.length > 40 || /\d/.test(typed)) return false;
    const accepts = (question.answer.accept || []).map((k) => String(k).trim().toLowerCase());
    const main = String(question.answer.text || '').trim();
    if (accepts.includes(typed) || main.toLowerCase() === typed) return false;
    const rest = main.match(/^(?:1(?:\.0+)?\s*|one\s+(?=(?:hundred|thousand|million|billion|trillion)$))([a-zµμ°%/].*)$/i);
    if (rest && !/^only$/i.test(rest[1]) && rest[1].toLowerCase() === typed && !accepts.some((k) => k.replace(/^(?:an?|the)\s+/, '') === typed && !/million|thousand|billion/.test(k))) return true;
    if (/^[a-f]+$/.test(typed) && /^\d+[A-F]+$/i.test(main)) return true;
    if (/^[a-z]$/.test(typed)) {
      if (/^S0$/i.test(main)) return true;
      const keys = [main, ...accepts];
      const pair = keys.map((k) => String(k).match(/^\W*(?:(?:the|types?|class(?:es)?)\W+)*([a-z])\W*?\s*(?:\band\b|&|,)\s*(?:type\s+|class\s+)?\W*([a-z])\W*(?:\s+[a-z]+)?$/i)).find(Boolean);
      if (pair && [pair[1], pair[2]].some((x) => x.toLowerCase() === typed)) return true;
      if (keys.some((k) => { const m = String(k).match(/^([a-z])\s*[*·×]\s*([a-z])$/i); return m && [m[1], m[2]].some((x) => x.toLowerCase() === typed); })) return true;
    }
    return false;
  }
  // Is this key a formula, not a number with a unit: Greek letters, roots,
  // functions, or a letter the question uses for a quantity
  function hasLetters(key, q) {
    const k = String(key).replace(/^[a-z'()\/]{1,6}\s*=\s*/i, '');
    if (!/\d/.test(k)) return false;
    if (/[α-λν-ωΓ-Ψε√]|\b(?:omega|theta|rho|lambda|sigma|alpha|beta|gamma|epsilon|phi)\b|(?:^|[^a-z\/])(?:sec(?=\s*\^?\s*\d*\s*\(?\d*[a-z](?:\b|(?=(?:sin|cos|tan|sec)[a-z(^ ])))|(?:sin|cos|tan|csc|cot|ln|log|cis|sqrt)(?=[^a-z]|[a-z]\b|x))/i.test(k.replace(/π|Ω|[μµ](?=[A-Za-zΩ])/g, ''))) return true;
    const rest = k.replace(/^[(\s-]*[\d.\/,]+\)?/, '');
    if (/^-?[\d.]+[ijk]\b$/.test(k) && /\bcross\s+product|\bvectors?\b/i.test(q)) return true;
    const letters = rest.match(/[A-Za-z]+/g) || [];
    if (/^[A-Za-z]\s*[+-]\s*\d+$/.test(k)) return /\bin\s+terms\s+of\b/i.test(q);
    if (!letters.length || letters.some((w) => w.length > 2) || /^\s*[+-]$/.test(rest)) return false;
    // ("in terms of", "a mass M", "length L", "2a + 9b")
    return letters.some((w) => w.length === 1 ? new RegExp(`\\bin\\s+terms\\s+of\\b[^.?]*[^A-Za-z]${w}(?![A-Za-z])|\\b(?:mass|length|radius|side|distance|height|speed|velocity|charge|width)\\s+(?:of\\s+)?${w}(?![A-Za-z'])|\\d${w}(?:\\^\\d+)?\\s*[+−–-]|√\\([^)]*${w}\\^`).test(q)
      : [...w].every((c) => new RegExp(`\\b(?:mass|speed|velocity|height|length|radius|gravity|distance)\\s+(?:of\\s+)?${c}(?![A-Za-z'])`).test(q))) || /^\s*mv\^2$/.test(rest);
  }
  // A bare number that only comes from an accept in another form: "4" for 0.04
  // with 4% accepted, "418" for 100 CALORIES with 418 JOULES accepted, "2" for
  // DEUTERIUM with 2H accepted. A number alone counts in the unit the question
  // asks in, or in the key's (README, "SI prefixes and scientific notation").
  // Right until December 30, 2026.
  function numberOfAnotherForm(question, userInput) {
    const typed = String(userInput == null ? '' : userInput).trim().replace(/[.?!]+$/, '').replace(/,(?=\d{3})/g, '').replace(/[−–]/g, '-').replace(/^\+/, '');
    if (!/^-?(?:\d+(?:\.\d+)?|\.\d+)$/.test(typed)) return false;
    const v = Math.abs(+typed), q = question.question || '';
    if (v === 0 && /^none$/i.test(String(question.answer.text).trim())) return false;
    const flat = (k) => String(k).trim().replace(/,(?=\d{3})/g, '').replace(/[−–]/g, '-');
    const main = flat(question.answer.text || '').replace(/^(?:about|approximately|approx\.?|roughly)\s+/i, ''), accepts = (question.answer.accept || []).map(flat);
    const near = (x) => Math.abs(x - v) <= 0.02 * Math.max(Math.abs(x), v);
    const all = (k) => {
      const out = [...plainTyping(k).matchAll(/(\d+(?:\.\d+)?|\.\d+)(?:\s*\/\s*(\d+(?:\.\d+)?))?(?:\s*[x×*]\s*10\s*\^?\s*\(?(-?\d+)\)?|e(-?\d+))?/gi)].flatMap((m) => (m[3] || m[4] ? [(+m[1] / (+m[2] || 1)) * 10 ** +(m[3] || m[4])] : [+m[1], +m[1] / (+m[2] || 1)]));
      const p = String(k).match(/^10\s*\^\s*\(?(-?\d+)/);
      if (p) out.push(10 ** +p[1]);
      return out;
    };
    // "FOUR", "1 MILLION METERS PER SECOND", "FIRST LAW"
    const scale = main.match(/^-?\s*([\d.]+)\s+(thousand|million|billion|trillion)\b/i);
    if (accepts.some((k) => new RegExp(`^${typed.replace(/\./g, '\\.')}\\s+only$`, 'i').test(k))) return false;
    if (scale && near(+scale[1] * { thousand: 1e3, million: 1e6, billion: 1e9, trillion: 1e12 }[scale[2].toLowerCase()])) return false;
    const spoken = numberSaid(main.replace(/^(?:negative|minus)\s+/i, ''));
    const direction = /\bdirections?\b/i.test(q) || (/\b(?:displacement|velocity|force|vector)\b/i.test(q) && /\b(?:north|south|east|west)\w*$/i.test(main));
    if (!direction && ((spoken && near(+spoken.value)) || (v === 0 && /^zero/i.test(main)) || main.split(/[\s-]+/).slice(0, 2).some((w) => ORDINAL_NUM[w.toUpperCase()] === v))) return false;
    const everything = [main, ...accepts];
    if (everything.some((k) => flat(k) === typed || /^[a-z'()\/ ]{0,8}=\s*-?[\d.\/]+$/i.test(k) && all(k).some(near))) return false;
    // the number in front of a formula: "2" for 2sec^2xtanx, "7" for A + 7
    if (hasLetters(main, q) && everything.every((k) => !/^-?[\d.\/ ]+$/.test(k) || !all(k).some(near)) && everything.some((k) => hasLetters(k, q) && all(k).some(near))) return true;
    // the "1" of a unit written out in other units
    if (typed === '1' && /\bbase\s+(?:SI\s+)?units\b|\bSI\s+base\b/i.test(q)) return true;
    // "1" for 1s orbital, "6" for ML6
    if (/^\d[spdfg]\b/i.test(main) && /\borbital|\bsubshell/i.test(q) || /^[A-Z][A-Za-z]*[A-Z]\d$/.test(main) || (/^(?:type|class)\s+\d[a-z]$/i.test(main) && everything.every((k) => flat(k) !== typed))) return true;
    // (the key's own number, or an accept that is only a number)
    if (all(main).some(near) || accepts.some((k) => !/[a-z%$°]/i.test(k.replace(/\d\s*[x×]\s*10|\de-?\d/gi, '')) && all(k).some(near))) return false;
    if (/\b(?:any|all|from|between|to|within)\b|\d\s*[a-z%]*\s*-\s*\d/i.test(accepts.join(' | '))) return false;
    const from = accepts.map((k) => k.match(/^-?\s*\$?\s*(\d+(?:\.\d+)?|\.\d+)\s*([^\d\s].*)$/)).filter((m) => m && near(+m[1]));
    if (!from.length || accepts.some((k) => new RegExp(`(?:^|[a-z(]\\s*-?)${typed.replace(/[-.]/g, '\\$&')}[)\\s.]*$`, 'i').test(k))) return false;
    const mainNumber = /\d/.test(main) || new RegExp(`\\b${NUMBER_WORD}\\b|\\b(?:half|third|quarter|fourth|fifth|first|second|sixth|seventh|eighth|ninth|tenth|zeroth|hundred|thousand|million|billion)`, 'i').test(main) || /\b[IVX]+\b/.test(main) || /[¼-¾⅐-⅞]/.test(main);
    const asked = unitsAskedIn(q);
    return from.every((m) => {
      const suffix = m[2].trim();
      if (/^(?:%|percent)/i.test(suffix)) return mainNumber && !/%|\bpercent/i.test(q) && !/%|\bpercent/i.test(main);
      if (!mainNumber) return true;
      const words = (x) => x.toLowerCase().replace(/[a-zµμω]+/g, (w) => UNIT_ONE[w] || w).replace(/[\s*·.()]+/g, '');
      const ownText = main.replace(/^(?:about|approximately|approx\.?)\s+/i, '').replace(/^[^a-z$%°µμ]*(?:x\s*10[^a-z$%°µμ]*)?/i, '');
      const unit = unitCanon(suffix) || words(suffix), own = unitCanon(ownText) || words(ownText);
      return !!unit && unit !== own && !asked.includes(unit) && (!!own || /[a-z]{2}/i.test(suffix));
    });
  }
  // "1) Green 2) Red 3) Blue" for 1) RED 2) GREEN 3) BLUE: every part typed is
  // a part of the key, but under another number, so it is wrong (these passed
  // until December 30, 2026). Only where the question numbers what it asks and
  // the key answers it number by number; "identify all of the following" keys
  // repeat the question's own items and may come in any order.
  const PART_NUMBER = /(?:^|[\s;,]+(?:and\s+)?)\(?(\d)\s*[).]\s+/i;
  function numberedParts(text) {
    const bits = ` ${String(text).trim()}`.split(PART_NUMBER);   // ['', '1', 'RED', '2', 'GREEN']
    if (bits.length < 5 || bits[0].trim()) return null;
    const out = [];
    for (let i = 1; i < bits.length; i += 2) out.push([+bits[i], bits[i + 1].replace(/[;,.]\s*$/, '').trim()]);
    return new Set(out.map((x) => x[0])).size === out.length && out.every((x) => x[1]) ? out : null;
  }
  function partsSwapped(question, typed) {
    const key = numberedParts(question.answer.text), q = String(question.question || '');
    if (!key || key.length > 6 || !key.every((x, i) => x[0] === i + 1)) return false;
    if (!key.every(([n]) => new RegExp(`(?:^|[\\s(,;:])${n}\\s*[).:]`).test(q))) return false;
    const flat = (x) => String(x).toLowerCase().replace(/[^a-z0-9]+/g, '');
    if (key.every(([n, x]) => new RegExp(`(?:^|[\\s(,;:])${n}\\s*[).:]\\s*(.*)$`).test(q) && flat(q.match(new RegExp(`(?:^|[\\s(,;:])${n}\\s*[).:]\\s*(.*)$`))[1]).startsWith(flat(x)))) return false;
    const own = numberedParts(typed);
    const got = own ? own.sort((a, b) => a[0] - b[0]).map((x) => x[1]) : String(typed).split(/\s*(?:;|,(?!\d))\s*(?:and\s+)?|\s+and\s+/i).map((x) => x.trim()).filter(Boolean);
    if (got.length !== key.length || (own && !own.every((x, i) => x[0] === i + 1))) return false;
    const forms = (x) => { const m = x.match(/^(.+?)\s*\(([^()]{2,})\)$/); return m ? [x, m[1], m[2]] : [x]; };
    const is = (g, i) => { const f = forms(key[i][1]); return checkAnswer({ format: 'SA', question: '', answer: { text: f[0], accept: f.slice(1), reject: [] } }, g).correct; };
    const table = got.map((g) => key.map((_, i) => is(g, i)));
    if (table.every((row, i) => row[i])) return false;
    // each typed part is some part of the key, all different
    const used = new Set();
    return table.every((row) => { const i = row.findIndex((ok, j) => ok && !used.has(j)); used.add(i); return i >= 0; });
  }
  // The square of "3√2/4", "10/√17", "√32" or "5/(2√3)", with its sign, or null
  function surdSquare(text) {
    const m = String(text).trim().replace(/[−–]/g, '-').replace(/(?:sqrt|root|rad)\s*/gi, '√').replace(/√\(\s*(\d+)\s*\)/g, '√$1').replace(/\s+/g, '')
      .match(/^(-?)(\d*)(?:√(\d+))?(?:\/\(?(\d*)(?:√(\d+))?\)?)?$/);
    if (!m || (!m[3] && !m[5]) || !(m[2] || m[3])) return null;
    if (m[4] === '' && !m[5]) return null;
    const up = (+(m[2] || 1)) ** 2 * +(m[3] || 1), down = (+(m[4] || 1)) ** 2 * +(m[5] || 1);
    return down ? (m[1] ? -1 : 1) * (up / down) : null;
  }
  const sameSurd = (key, typed) => { const a = surdSquare(key), b = surdSquare(typed); return a !== null && b !== null && Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a)); };
  // The letters of a matching answer in the order of the numbers: "B A C" for
  // "1. B 2. A 3. C", "1B 2A 3C", "B-1, A-2, C-3" or "BAC", or null
  function matchedLetters(text, bare) {
    const t = String(text).trim().toUpperCase();
    if (bare && /^[A-H](?:[\s,;]*[A-H]){1,4}$/.test(t)) return t.replace(/[^A-H]/g, '');
    const read = (whole, each, n, l) => {
      if (!whole.test(t)) return null;
      const pairs = [...t.matchAll(each)].map((m) => [+m[n], m[l]]).sort((a, b) => a[0] - b[0]);
      return pairs.length > 1 && pairs.every((x, i) => x[0] === i + 1) ? pairs.map((x) => x[1]).join('') : null;
    };
    return read(/^(?:\(?\d\s*(?:[:.)=–-]|\bIS\b)*\s*(?:->|→)?\s*[A-H]\b[\s;,.]*(?:AND\s+)?)+$/, /(\d)\s*(?:[:.)=–-]|\bIS\b)*\s*(?:->|→)?\s*([A-H])/g, 1, 2)
      || read(/^(?:\(?[A-H]\s*(?:[:.)=–-]|\bIS\b)*\s*(?:->|→)?\s*\d\b[\s;,.]*(?:AND\s+)?)+$/, /([A-H])\s*(?:[:.)=–-]|\bIS\b)*\s*(?:->|→)?\s*(\d)/g, 2, 1);
  }
  // A key that gives each value a label ("MEAN IS 19/3 AND MEDIAN IS 7",
  // "FIRST: OLIVINE, LAST: QUARTZ"): true when the typed answer gives every
  // label its own value, false when the same values sit at other labels
  // ("mean 7, median 19/3" was right until December 30, 2026), or null when
  // it can't be read that way
  function labelsKept(key, typed) {
    const flat = (x) => String(x).toLowerCase().replace(/[−–]/g, '-').replace(/^(?:\s|[=:]|->|→|- |is\b|are\b|was\b|the\b|a\b)+/, '').replace(/[\s;,.]+(?:and)?[\s;,.]*$|\band\s*$/, '').replace(/[\s"']+/g, '');
    const parts = String(key).trim().split(/\s*[;,]\s*(?:and\s+)?|\s+and\s+/i).filter(Boolean)
      .map((x) => x.match(/^([a-z][a-z0-9 +-]{0,30}?)\s*(?:=|:|\bis\b|\bare\b|\s[–-]\s|(?=\s-?[\d.]+$))\s*(\S.*)$/i));
    if (parts.length < 2 || !parts.every(Boolean)) return null;
    const labels = parts.map((m) => m[1].trim().toLowerCase().replace(/^the\s+/, '')), values = parts.map((m) => flat(m[2]));
    if (new Set(labels).size < labels.length || new Set(values).size < values.length) return null;
    const t = String(typed).toLowerCase().trim(), at = [];
    for (const l of labels) {
      const found = [...t.matchAll(new RegExp(`(^|[^a-z0-9])(${l.replace(/[+-]/g, '\\$&')})(?![a-z0-9])`, 'g'))];
      if (found.length !== 1) return null;
      at.push(found[0].index + found[0][1].length);
    }
    if (t.slice(0, Math.min(...at)).replace(/\bthe\b|[\s(]/g, '')) return null;
    const got = labels.map((l, i) => flat(t.slice(at[i] + l.length, Math.min(t.length, ...at.filter((x) => x > at[i]))).replace(/[\s;,]+(?:and\s+)?(?:the\s+)?$/, '')));
    if (got.every((g, i) => g === values[i])) return true;
    return got.every((g) => values.includes(g)) && new Set(got).size === got.length ? false : null;
  }
  // A question whose packet types a root as "sqrt(3)" is graded as if it had
  // √3, so how the packet writes it never changes what is right (since January
  // 1, 2027, when such questions began to show the packet's "sqrt"). Before
  // it, "12 * sqrt(3)" and "12 sqrt(3)" are 12√3.
  const TYPED_ROOT_RE = /sqrt(?![a-z])/i;
  const rootSigns = (t) => (typeof t !== 'string' || !TYPED_ROOT_RE.test(t) ? t : t
    .replace(/(\d)\s*\*?\s*(?=sqrt(?![a-z]))/gi, '$1').replace(/([a-zπ])\s\*\s(?=sqrt(?![a-z]))/gi, '$1')
    .replace(/sqrt\s*\(\s*(?:(\d+(?:\.\d+)?)\s*\)(?!\.?\d)|([a-zα-ω])\s*\)(?![a-z0-9(]))/gi, (m, n, letter) => '√' + (n || letter))
    .replace(/sqrt\s*(?=[\d(\[])|sqrt(?![a-z])/gi, '√'));
  const signed = new WeakMap();
  function withRootSigns(question) {
    const a = question && question.answer;
    if (!a) return question;
    const choices = question.choices ? Object.values(question.choices) : [];
    if (![question.question, a.text, ...(a.accept || []), ...(a.reject || []), ...choices].some((t) => TYPED_ROOT_RE.test(String(t)))) return question;
    let q = signed.get(question);
    if (!q) {
      q = { ...question, question: rootSigns(question.question), answer: { ...a, text: rootSigns(a.text) } };
      if (a.accept) q.answer.accept = a.accept.map(rootSigns);
      if (a.reject) q.answer.reject = a.reject.map(rootSigns);
      if (question.choices) q.choices = Object.fromEntries(Object.entries(question.choices).map(([k, v]) => [k, rootSigns(v)]));
      signed.set(question, q);
    }
    return q;
  }
  function checkAnswer(question, userInput) {
    const signs = withRootSigns(question);
    const graded = checkTyped(signs, userInput);
    // ("25-sqrt(2)" for 25√2 was right until January 1, 2027, though "25-√2" wasn't)
    if (graded.correct && question && question.format !== 'MC' && /[\d)]\s*[-−–+]\s*sqrt(?![a-z])/i.test(String(userInput))) {
      const asSigns = checkTyped(signs, rootSigns(userInput));
      if (!asSigns.correct) return asSigns;
    }
    // ("sqrt" typed where the √ would be right: "50,000sqrt(10) watts")
    if (!question || question.format === 'MC' && signs === question || graded.correct || graded.rejected || !TYPED_ROOT_RE.test(String(userInput))) return graded;
    const again = checkTyped(signs, rootSigns(userInput));
    return again.correct || again.close ? again : graded;
  }
  function checkTyped(question, userInput) {
    // (each value at its own label)
    const kept = question && question.answer && question.format !== 'MC' && !/\bor\b/i.test(String(question.answer.text)) ? labelsKept(question.answer.text, userInput) : null;
    if (kept !== null) return { correct: kept, matched: kept ? 'lenient' : null, rejected: false };
    // (a matching answer is right or wrong by its pairs: "1A 2B 3C" was right
    // for "1. B 2. A 3. C" until December 30, 2026)
    const matching = question && question.answer && question.format !== 'MC' && /^\s*\(?1/.test(String(question.answer.text)) && matchedLetters(question.answer.text);
    if (matching) {
      const typed = matchedLetters(userInput, true);
      if (typed) return typed === matching ? { correct: true, matched: 'lenient', rejected: false } : { correct: false, matched: null, rejected: false };
    }
    // (a question mark, as if asking the moderator)
    if (typeof userInput === 'string') userInput = userInput.replace(/(\S)\s*\?+\s*$/, '$1').replace(/^\s*\$\s*([-−–])\s*(?=[\d.])/, '$1$');
    if (question && question.answer && question.format !== 'MC' && (isWholeAccept(question, userInput) || askedUnitInSymbols(question, userInput))) return { correct: true, matched: 'lenient', rejected: false };
    if (question && question.answer && question.format !== 'MC' && /^\s*\(?1\s*[).]\s/.test(String(question.answer.text)) && partsSwapped(question, String(userInput))) return { correct: false, matched: null, rejected: false };
    if (question && question.answer && question.format !== 'MC' && (wrongIonCharge(question, userInput) || letterOfASeries(question, userInput))) return { correct: false, matched: null, rejected: false };
    if (question && question.answer && question.format !== 'MC' && (halfOfAPair(question, userInput) || anotherUnitTyped(question, userInput) || numberOfAnotherForm(question, userInput))) {
      // ("4" for 0.04, also taken as 4%, may well mean 4 percent: Close)
      const percent = !/%|\bpercent/i.test(question.question || '') && (question.answer.accept || []).some((k) => new RegExp(`^${String(userInput).trim().replace(/[^\d]/g, '\\$&')}\\s*(?:%|percent$)`, 'i').test(String(k).trim()));
      return percent ? { correct: false, matched: null, rejected: false, close: true } : { correct: false, matched: null, rejected: false };
    }
    // ("1" for type 1a)
    const digits = question && question.answer && question.format !== 'MC' && String(userInput).match(/^\s*(\d+)\s*(?:only)?\s*$/i);
    if (digits && (question.answer.accept || []).some((k) => String(k) === digits[1] + 'a') && !/\d/.test(question.answer.text)) return { correct: false, matched: null, rejected: false };
    // ("√-3" where the key has √3)
    const under = question && question.answer && question.format !== 'MC' && String(userInput).match(/(?:√|sqrt)\s*[-−–]\s*(\d+)/i);
    if (under) {
      const keys = [question.answer.text, ...(question.answer.accept || [])].map(String);
      if (keys.some((k) => new RegExp(`(?:√|sqrt)\\s*\\(?\\s*${under[1]}(?!\\d)`, 'i').test(k)) && !keys.some((k) => /(?:√|sqrt)\s*\(?\s*[-−–]/i.test(k))) return { correct: false, matched: null, rejected: false };
    }
    // ("x = +-sqrt7" for −√7: both signs are not the one)
    if (question && question.answer && question.format !== 'MC' && /^(?:[a-z]\s*=\s*)?\+\s*\/?\s*[-−–]\s*(?:\d|√|sqrt|\()/i.test(String(userInput).trim()) && ![question.answer.text, ...(question.answer.accept || [])].some((k) => /±|\+\s*\/?\s*[-−–]|plus\s+or\s+minus|\band\b|[,;]/i.test(String(k)))) return { correct: false, matched: null, rejected: false };
    // ("100" for "what fraction" keyed 1, which is also taken as 100%)
    if (digits && /\bfraction\b/i.test(question.question || '') && !/%|\bpercent/i.test(`${question.question} ${question.answer.text}`) && (question.answer.accept || []).some((k) => /\d\s*%/.test(String(k)))) question = { ...question, answer: { ...question.answer, accept: question.answer.accept.filter((k) => !new RegExp(`(?:^|[^\\d.])${digits[1]}\\s*%`).test(String(k))) } };
    // ("site" or "P site" for A SITE, where the A is the site's own letter;
    // "site" was right until December 30, 2026, the A read as an article)
    const LETTERED_RE = /^(?:the\s+)?A(?:[- ](BAND|SITE|HORIZON|TYPE|RING|LAYER|BLOCK|CHAIN)|\s*(\*|[- ]STAR)(?:\s+(?:SEARCH|ALGORITHM))*)$/i;
    const lettered = question && question.answer && question.format !== 'MC' && /^(?:the\s+)?A(?![a-z])/i.test(String(question.answer.text).trim()) && [question.answer.text, ...(question.answer.accept || [])].map((k) => String(k).trim().match(LETTERED_RE)).find(Boolean);
    const saysNoun = lettered && lettered[1] && new RegExp(`\\b(?:what|which)\\s+(?:[\\w'-]+\\s+){0,3}${lettered[1]}`, 'i').test(question.question || '');
    if (lettered && (lettered[2] || saysNoun || /^(?:BAND|SITE|HORIZON|TYPE)$/i.test(lettered[1]))) {
      const said = String(userInput).toUpperCase().match(/[A-Z]+/g) || [];
      const noun = lettered[2] ? 'STAR' : lettered[1].toUpperCase();
      // (and "A" alone, when the question asks which site)
      if ((saysNoun && /^\s*(?:the\s+)?["']?A["']?\s*$/i.test(String(userInput))) || (lettered[2] && /^\s*A\s*\*\s*(?:search|algorithm)?\s*$/i.test(String(userInput)))) return { correct: true, matched: 'lenient', rejected: false };
      if (lettered[2] && said.length && said.every((w) => /^(?:THE|STAR|SEARCH|ALGORITHM)$/.test(w))) return { correct: false, matched: null, rejected: false };
      if (said.length && said.length <= 3 && said[said.length - 1] === noun && said.slice(0, -1).every((w) => w === 'THE' || (w.length === 1 && w !== 'A'))) return { correct: false, matched: null, rejected: false };
    }
    // (an article is no answer: "a" for TYPE IA)
    if (!(/^\s*a\s*$/i.test(String(userInput)) && question && question.answer && /^(?:the\s+)?amp(?:ere)?s?$/i.test(String(question.answer.text).trim()) && /\bunit/i.test(question.question || '')) && question && question.answer && /^\s*(?:an?|the|of|and|or)\s*$/i.test(String(userInput)) && question.format !== 'MC' && !/[1-9IVX][).:]\s*A\b/.test(question.question || '') && ![question.answer.text, ...(question.answer.accept || [])].some((k) => String(k).trim().toLowerCase() === String(userInput).trim().toLowerCase())) return { correct: false, matched: null, rejected: false };
    // (one part of a key in labelled parts is half an answer: "2, 1, 3" for
    // "1) Equilibrium line; 2) 2, 1, 3")
    if (question && question.answer && question.format !== 'MC' && /^\s*\(?(?:1|I|A)\s*[).:]\s*\S.*;\s*\(?(?:2|II|B)\s*[).:]\s*\S/.test(String(question.answer.text))) {
      const flat = (x) => String(x).toLowerCase().replace(/[−–]/g, '-').replace(/\band\b|[\s,.()^_{}]/g, '');
      const own = String(question.answer.text).split(/;\s*(?=\(?(?:\d|I{1,3}|IV|V|[A-E])\s*[).:]\s*\S)/).map((x) => x.replace(/^\s*\(?(?:\d|I{1,3}|IV|V|[A-E])\s*[).:]\s*/, ''));
      const typed = flat(userInput);
      if (typed && own.length > 1 && own.some((x) => flat(x) === typed) && !(question.answer.accept || []).some((k) => flat(k) === typed)) return { correct: false, matched: null, rejected: false };
    }
    const first = checkAnswerOnce(question, userInput);
    // ("-sqrt(7)" for −√7, where √7 is refused: the key as a keyboard types it)
    if (first.rejected && question.format !== 'MC' && [question.answer.text, ...(question.answer.accept || [])].some((k) => plainTyping(k) === plainTyping(userInput))) return { correct: true, matched: 'lenient', rejected: false };
    // ("negative two" for -2, where "two" is refused, and "II I III" where another order is)
    const signed = first.rejected && question.format !== 'MC' && (/^(?:negative|minus)\s/i.test(userInput) || (/^[IV]+(?:[\s,]+[IV]+)+$/i.test(userInput) && isRankingQuestion(question.question)));
    if (first.correct || (first.rejected && !signed) || first.empty || !question || !question.answer || !question.answer.text || String(userInput == null ? '' : userInput).trim().length > MAX_ANSWER_LENGTH) return first;
    if (question.format !== 'MC' && insideTolerance(question, String(userInput))) return { correct: true, matched: 'lenient', rejected: false };
    let best = first;
    for (const [q, t] of otherReadings(question, userInput)) {
      if (question.format !== 'MC' && (halfOfAPair(q, t) || anotherUnitTyped(q, t) || numberOfAnotherForm(q, t))) continue;
      const again = checkAnswerOnce(q, t);
      if (again.correct) return again;
      if (again.rejected && !signed) return again;
      if (again.close && !best.close && !signed) best = again;
    }
    // ("iron" for Fe^(2+): the right element, its charge left out)
    const ionKey = question.format !== 'MC' && String(question.answer.text).trim().match(/^([A-Z][a-z]?)\^\(?\d?[+\-−–]\)?$/);
    const elementSaid = ionKey && ELEMENT_NAMES.byName[String(userInput).trim().toUpperCase().replace(/\s+(?:CAT|AN)?IONS?$/, '')];
    if (elementSaid && elementSaid === ionKey[1] && !best.close && !best.rejected) return { correct: false, matched: null, rejected: false, close: true };
    // ("10/√17" for 10√17/17, "√32" for 4√2: the right number, not simplified)
    if (!best.close && !signed && !best.rejected && question.format !== 'MC' && sameSurd(question.answer.text, String(userInput))) return { correct: false, matched: null, rejected: false, close: true };
    if (!best.close && !signed) {
      const mended = slipsMended(question, String(userInput));
      if (mended && checkAnswerOnce(question, mended).correct) return { correct: false, matched: null, rejected: false, close: true };
    }
    if (best.close && !best.rejected && question.format !== 'MC') {
      const more = moreThanTheKey(question, String(userInput));
      if (more === 'right') return { correct: true, matched: 'lenient', rejected: false };
      if (more === 'wrong') return { correct: false, matched: null, rejected: false };
    }
    return best;
  }

  // The whole key with more words around it is Close. Two cases aren't in
  // doubt (since December 30, 2026). Words that add nothing are right:
  // "nitrogen gas" for NITROGEN, "pyruvate ion", "Mount Vesuvius",
  // "conservation of angular momentum" where the question says "conservation
  // of what quantity". Words that make it the name of something else are
  // wrong: "sodium chloride" for SODIUM, "insulin receptor" for INSULIN,
  // "heart attack" for HEART. A second answer beside the key ("copper and
  // zinc") stays Close, since only the player knows which they said first.
  const ELEMENT_RE = new RegExp(`^(?:${Object.keys(ELEMENT_NAMES.byName).join('|')}|AMMONIUM)$`);
  const GASES = new Set('HYDROGEN NITROGEN OXYGEN FLUORINE CHLORINE HELIUM NEON ARGON KRYPTON XENON RADON METHANE ETHANE PROPANE BUTANE ETHYLENE ETHENE ACETYLENE AMMONIA OZONE'.split(' '));
  const GAS_NAME_RE = /^(?:CARBON (?:DI|MON)OXIDE|SULFUR DIOXIDE|NITROUS OXIDE|NITRIC OXIDE|NITROGEN DIOXIDE|HYDROGEN (?:SULFIDE|CHLORIDE|FLUORIDE|CYANIDE)|CO2|CO|O2|N2|H2|CL2|F2|NH3|CH4|SO2|NO2|N2O|H2S|O3)$/;
  const DIATOMIC = new Set('HYDROGEN NITROGEN OXYGEN FLUORINE CHLORINE'.split(' '));
  // (where the gas itself may not be what the question means)
  const NOT_A_GAS_RE = /\b(?:metallic|liquid|solid|frozen|ice|ions?|ioni[sz]\w*|cations?|anions?|plasma|bond\w*|atoms?|atomic|isotopes?|deuterium|tritium|configurations?|electronegativ\w*|valence|groups?|substituents?|amino|spectr\w*|lines?|burn\w*|fus(?:e|es|ed|ion)|nucle\w*|compounds?|formulas?|oxidation (?:state|number)|(?:macro|micro)?nutrients?|transitions?|fertili[sz]er\w*|soils?|dissolved|crusts?|mantle|body|bodies|human|proteins?|monomers?|cfcs?|reduction potential|electrode|by (?:mass|weight)|percent of|contain(?:s|ed|ing)?)\b/i;
  // ("molecular oxygen" is the gas, not the element in a rock or a star)
  const FREE_GAS_RE = /\bgas(?:es|eous)?\b|\batmospher|\bair\b|\bdiatomic\b|\bmolecul|\brespir|\bphotosynth|\belectron acceptor|\bhydrogen acceptor|\bcombust|\bbreath/i;
  const GAS_THERE_RE = /\bsun(?:'s|’s)?\b|\bstars?\b|\buniverse\b|\bnebula|\bjupiter|\bsaturn|\belectroly[sz]|\bfuel|\breact|\bproduc|\breleas/i;
  // (hydrogen cyanide is no ion)
  const ION_NAME_RE = /^(?:(?:(?:DI)?HYDROGEN )?(?:BI|DI|PER|HYPO|META|ORTHO|PYRO|THIO)?(?:NITR|SULF|PHOSPH|CARBON|CHLOR|CHROM|MANGAN|ACET|CYAN|BROM|IOD|SILIC|BOR|ARSEN|OXAL|CITR|PYRUV|LACT|MAL|SUCCIN|FUMAR|OXALOACET|GLUTAM|ASPART|FORM|BENZO)(?:ATE|ITE)|(?:CHLOR|FLUOR|BROM|IOD|SULF|HYDROX|CYAN|NITR|AZ)IDE|AMMONIUM|HYDRONIUM)$/;
  const ANION_RE = /^(?:(?:MON|DI|TRI|TETR|PENT|HEX|HEPT|DEC|PER|SUPER|SESQUI)?OXIDE|(?:DI|TRI|TETRA|PENTA|HEXA|MONO|SESQUI)?(?:CHLOR|FLUOR|BROM|IOD|SULF|SELEN|TELLUR|NITR|PHOSPH|CARB|HYDR|CYAN|AZ|HYDROX|BOR|ARSEN)IDE|(?:BI|DI|PER|HYPO|TETRA|HEXA|THIO)?(?:SULF|NITR|CHLOR|PHOSPH|CARBON|CHROM|DICHROM|MANGAN|ACET|SILIC|BOR|OXAL|CYAN|IOD|BROM)(?:ATE|ITE))S?$/;
  const PARTICLES = new Set('ELECTRON PROTON NEUTRON PHOTON POSITRON MUON NEUTRINO QUARK'.split(' '));
  const PARTICLE_THING_RE = /^(?:STARS?|MICROSCOPES?|MICROSCOPY|AFFINITY|CAPTURE|EMISSION|DECAY|NUMBER|CLOUDS?|SHELLS?|PUMPS?|GRADIENT|CONFIGURATION|ACCEPTORS?|DONORS?|DENSITY|VOLTS?|NEUTRINOS?|ANTINEUTRINOS?)$/;
  const BODY = new Set('HEART LIVER SKIN BRAIN LUNG LUNGS KIDNEY KIDNEYS STOMACH PANCREAS COLON BLADDER BLOOD BONE EYE EYES MUSCLE THYROID PROSTATE BREAST'.split(' '));
  const BODY_THING_RE = /^(?:ATTACKS?|FAILURE|DISEASE|CANCERS?|RATE|MURMUR|COLOU?R|TRANSPLANTS?)$/;
  const ELEMENT_THING_RE = /^(?:BONDS?|BONDING|CYCLES?|ELECTRODES?|STARS?|THERMOMETERS?|BAROMETERS?|BATTER(?:Y|IES)|BOMBS?|CHANNELS?|PUMPS?)$/;
  const MADE_FROM_RE = /^(?:RECEPTORS?|ANTAGONISTS?|AGONISTS?|INHIBITORS?|[A-Z]*(?:KIN|SYNTH|SYNTHET|POLYMER|HYDROGEN|REDUCT|CARBOXYL|PHOSPHAT|PHOSPHORYL|PROTE|LIG|TRANSFER|ISOMER|ESTER|MUT|CYCL)ASES?)$/;
  function moreThanTheKey(question, typed) {
    const words = (t) => normalize(t).split(' ').filter(Boolean);
    const said = words(typed);
    const keys = [question.answer.text, ...(question.answer.accept || [])].map(String);
    const q = String(question.question || '');
    if (said.length > 9 || /[,;/&=]|\b(?:and|or)\b/i.test(typed)) return null;
    const asked = words(q);
    const stem = (w) => (/^[A-Z]{6,}$/.test(w) ? w.slice(0, Math.max(5, w.length - 3)) : w.replace(/S$/, ''));
    const inQuestion = (w) => asked.some((x) => x === w || x.startsWith(stem(w)));
    const inKeys = (w) => keys.some((k) => words(k).some((x) => stem(x) === stem(w)));
    let wrong = false;
    for (const k of keys) {
      const own = words(k);
      if (!own.length || own.length >= said.length || own.join('').length < 3 || /[,;/&]|\b(?:and|or)\b/i.test(k)) continue;
      let at = -1;
      for (let i = 0; i + own.length <= said.length && at < 0; i++) if (own.every((w, n) => said[i + n] === w)) at = i;
      if (at < 0) continue;
      const pre = said.slice(0, at).join(' '), post = said.slice(at + own.length).join(' ');
      const name = own.join(' '), last = own[own.length - 1];
      // ---- adds nothing ----
      const free = FREE_GAS_RE.test(q);
      const gas = (GASES.has(name) || GAS_NAME_RE.test(name)) && !NOT_A_GAS_RE.test(q) && (!ELEMENT_RE.test(name) || free || GAS_THERE_RE.test(q));
      if (gas && ((post === 'GAS' && !pre) || (!post && (pre === 'GASEOUS' || (free && DIATOMIC.has(name) && /^(?:MOLECULAR|DIATOMIC)$/.test(pre)))) || (free && post === 'GAS' && DIATOMIC.has(name) && /^(?:MOLECULAR|DIATOMIC)$/.test(pre)))) return 'right';
      if (!pre && /^IONS?$/.test(post) && ION_NAME_RE.test(name) && !/\b(?:minerals?|rocks?|salts?|compounds?|esters?|class|groups?|neurotransmitters?)\b/i.test(q)) return 'right';
      if (!post && /^(?:MOUNT|MT)$/.test(pre) && own.length === 1 && name !== 'OLYMPUS' && /\b(?:what|which|name (?:the|this))\s+(?:(?!ha[sd]\b|have\b)[\w'-]+\s+){0,3}(?:volcano|mountain|peak)\b(?!\s+(?:lake|range|chain|belt|glacier))/i.test(q) && !/\b(?:types?|kinds?|term|class|category)\b/i.test(q)) return 'right';
      if (!post && /^V[AO]N$/.test(pre)) return 'right';
      // ("it increases", "there are none", "it is nonpolar")
      if (!post && /^(?:(?:IT|THEY|THERE|THIS|THAT|THESE)(?: (?:IS|ARE|WAS|WERE|WILL|WOULD|WILL BE|WOULD BE|BECOMES?))?|IT'?S)(?: THE| AN?)?$/.test(pre)) return 'right';
      if (!post && /^(?:IN|ON|AT)(?: THE)?$/.test(pre) && /\bwhere\b/i.test(q) && !/\b(?:what|which)\b/i.test(q)) return 'right';
      // (the question's own words up to its "what": "conservation of what")
      if (!post && pre && /\b(?:OF|IN|ON|AT|BY|FROM|TO|WITH|FOR|BETWEEN)(?: THE| A| AN)?$/.test(pre)) {
        const bare = (ws) => ws.filter((w) => !/^(?:THE|AN?)$/.test(w));
        const p = bare(pre.split(' '));
        for (let i = 0; i < asked.length; i++) {
          if (!/^(?:WHAT|WHICH)$/.test(asked[i])) continue;
          const before = bare(asked.slice(0, i)).slice(-p.length);
          if (before.length === p.length && before.every((w, n) => w === p[n])) return 'right';
        }
      }
      // ---- names something else ----
      const head = said[said.length - 1];
      if (!post || inQuestion(head) || inKeys(head)) continue;
      // ("iron oxide" for IRON on what makes Mars red is near enough)
      const element = /\b(?:elements?|metals?|metalloids?|nonmetals?|ions?|cations?|atoms?|gas|gases|halogens?|isotopes?|symbol)\b/i.test(q);
      const compound = element && ELEMENT_RE.test(last) && post.split(' ').some((w) => ANION_RE.test(w) && !inQuestion(w));
      const thing = !pre && (compound || (element && ELEMENT_RE.test(name) && ELEMENT_THING_RE.test(post)) || (PARTICLES.has(name) && PARTICLE_THING_RE.test(post) && !(/^(?:EMISSION|DECAY|CAPTURE)$/.test(post) && /decay|emi[ts]|radioactiv|captur/i.test(q))) || (BODY.has(name) && BODY_THING_RE.test(post))
        || (MADE_FROM_RE.test(post) && !/(?:IC|AL|IVE|OUS|ED|AR|ANT|ING)$/.test(last) && !/\b(?:enzymes?|proteins?|drugs?|condition|disorder)\b/i.test(q)));
      if (thing) wrong = true;
      else return null;
    }
    return wrong ? 'wrong' : null;
  }
  // The typed answer with its misspelt words, and other forms of the key's
  // words, written as the key has them. When that would be right, the answer is
  // Close: "geotehrmal" for GEOTHERMAL ENERGY, where "geothermal" is right,
  // "oacific" for PACIFIC OCEAN and "malleable" for MALLEABILITY were plain
  // wrong until December 30, 2026. A word the question itself uses isn't a slip.
  function slipsMended(question, typed) {
    if (question.format === 'MC' || !/[a-z]{5}/i.test(typed) || isMathAnswer(typed)) return null;
    const words = (x) => String(x).toUpperCase().match(/[A-Z']{5,}/g) || [];
    const vocab = [...new Set([question.answer.text, ...(question.answer.accept || [])].flatMap(words))];
    const said = new Set(words(question.question || ''));
    let changed = false;
    const text = typed.toUpperCase().replace(/[A-Z']{5,}/g, (w) => {
      if (said.has(w) || vocab.some((k) => sameWord(w, k))) return w;
      let best = null, least = Infinity;
      for (const k of vocab) {
        const d = Math.min(slipsBetween(w, k), anotherForm(w, k) ? 3 : Infinity);
        if (d < least) { least = d; best = k; }
      }
      if (!best) return w;
      changed = true;
      return best;
    });
    return changed ? text : null;
  }
  // "He 4" or "he4" is judged as the "He-4" of the key.
  function asKeysIsotope(question, typed) {
    if (!question || !question.answer || question.format === 'MC' || !/^\s*[A-Za-z]{1,2}\s*\d{1,3}\s*$/.test(String(typed))) return typed;
    const flat = (x) => String(x).replace(/[\s-]/g, '').toUpperCase();
    return [question.answer.text, ...(question.answer.accept || [])].find((k) => /^[A-Z][a-z]-\d{1,3}$/.test(k) && isotopeSpaced(k) !== k && flat(k) === flat(typed)) || typed;
  }
  function checkAnswerOnce(question, userInput) {
    userInput = asKeysIsotope(question, userInput);
    let result = checkAnswerInOrder(question, userInput);
    // "2T over root 3" and "1 / [A]" are 2T/√3 and 1/[A]
    if (!result.correct && !result.rejected && question && question.format !== 'MC' && /\s\/|\/\s|\bover\b/i.test(userInput || '')) {
      const tight = String(userInput).replace(/(\S)\s+over\s+(?=[\d(√[]|root\b|sqrt|pi\b)/gi, '$1/').replace(/\s*\/\s*/g, '/');
      const again = tight === String(userInput) ? result : checkAnswerInOrder(question, tight);
      if (again.correct) { result = again; userInput = tight; }
    }
    if (!result.correct || !question || !question.answer || question.format === 'MC') return result;
    const marks = marksConflict(question, userInput) || echoOfQuestion(question, userInput) || extraAnswer(question, String(userInput)) || numberPartsConflict(question, userInput)
      || (signOfNumber(question, userInput) || halfOfRatio(question, userInput) || namesUnkeyedChoice(question, userInput) || onlyPartNumbers(question, String(userInput)) || ratioTurned(question, userInput) || otherThingsSymbol(question, userInput) || strayDecimal(question, userInput) || metersForMolar(question, String(userInput)) ? 'wrong' : null);
    if (marks) return { correct: false, matched: null, rejected: false, ...(marks === 'close' ? { close: true } : {}) };
    if (tellingWordLeftOff(question, userInput) || namedAfterOnly(question, userInput) || partRankingMoved(question, userInput)) return { correct: false, matched: null, rejected: false, close: true };
    return placesConflict(question, userInput) || loneItemNumber(question, userInput) || signOfAmountConflict(question, userInput)
      || namesWrongItem(question, userInput) || wrongWordOrder(question, userInput) || partListSwapped(question, userInput) || halfOfPlusMinus(question, userInput) || innerSignMissing(question, userInput) || labelsSwapped(question, userInput) || numberWordsMissing(question, userInput) ? { correct: false, matched: null, rejected: false } : result;
  }
  // A percent or a sum of money is not the bare number: "28 percent" or
  // "$28" for 28, unless the key or the question speaks of one. ("%" and "$"
  // are dropped as punctuation by normalize(), so "28%" used to be 28.) And
  // a key in percent isn't a temperature or another unit ("40 °C" for 40%).
  const ASKS_PERCENT_RE = /\bpercentages?\b|\b(?:what|which|how many|nearest|whole|in|as an?|express\w*|find|give|calculate|determine|the)\s+(?:[a-z-]+\s+){0,3}percent\b|\bpercent\s+(?:yield|error|composition|change|abundance|of|by)\b|\b(?:in|as)\s+%/i;
  function signOfAmountConflict(question, typed) {
    const t = String(typed == null ? '' : typed);
    const a = question.answer;
    const all = [a.text, ...(a.accept || [])].join(' ');
    const q = question.question || '';
    const PCT = /%|\bper\s?cent/i, MONEY = /\$|\bdollars?\b|\bcents?\b/i;
    const typedPct = t.trim().match(PERCENT_RE);
    const pctValue = typedPct && numberValue(typedPct[1]);
    // "1%" for 10% (accepted as .1), "0.6%" for 0.6 on a question that only
    // mentions percents: the number has to be the key's in percent.
    if (pctValue != null && (PCT.test(all) || !ASKS_PERCENT_RE.test(q))) {
      const near = (x, y) => x != null && Math.abs(x - y) < 1e-9 * Math.max(1, Math.abs(y));
      const keys = [a.text, ...(a.accept || [])].map((k) => String(k).trim());
      if (keys.some((k) => numberValue(k.replace(PERCENT_RE, '$1')) != null)) {
        return !keys.some((k) => { const p = k.match(PERCENT_RE); return p ? near(numberValue(p[1]), pctValue) : near(numberValue(k), pctValue / 100); });
      }
    }
    if (PCT.test(t) && !PCT.test(all) && !PCT.test(q)) {
      const m = typedPct;
      const v = pctValue;
      return !(v != null && [a.text, ...(a.accept || [])].some((k) => { const kv = numberValue(k); return kv != null && Math.abs(kv - v / 100) < 1e-9 * Math.max(1, Math.abs(kv)); }));
    }
    if (/\$/.test(t) && !MONEY.test(all) && !/\$|\bdollar|\bcents?\b|\bcosts?\b|\bprices?\b|\bmoney\b|\bpay|\bpaid\b|\bprofit|\bearn|\bspen[dt]|\binterest\b|\binvest|\bbudget|\bfare\b|\bwage/i.test(q)) return true;
    if (PCT.test(a.text) && !PCT.test(t) && /\d\s*(?:°|deg|[A-Za-zΩ]{1,9}\b(?!\s*\d))/i.test(t) && canonicalUnits(t) !== t.toUpperCase()
      && !(a.accept || []).some((k) => !PCT.test(k) && /\d\s*[A-Za-z°]/.test(k))) return true;
    return false;
  }
  // "Which of 1) … 2) …": an answer that names, in full, an item the key
  // leaves out, or gives the wrong item number, is wrong however it came to
  // match ("the subjects, the statisticians who analyze the data" for 4;
  // "4" for an accept "4s"; December 23, 2026).
  function namesWrongItem(question, typed) {
    const count = detectItemCount(question.question);
    const right = count && canonicalizeList(question.answer.text, count);
    if (!right || isRankingQuestion(question.question)) return false;
    const raw = String(typed == null ? '' : typed).trim();
    const same = (x) => mcSymbols(x).toUpperCase().replace(/^THE /, '');
    if ((question.answer.accept || []).some((a) => same(a) === same(raw))) return false;
    const wanted = new Set(right.match(/[1-9]/g) || []);
    const listed = /^[1-9](?:[\s,&]|and)*(?:[1-9](?:[\s,&]|and)*)*(?:only)?$/i.test(raw) && canonicalizeList(raw, count);
    if (listed) return listed !== right;
    if (/\b(?:not|but|except|excluding|without|neither|none|all)\b/i.test(raw)) return false;
    const texts = extractItemTexts(question.question, count) || [];
    const whole = texts.map((x, i) => (same(x) === same(raw) ? String(i + 1) : '')).filter(Boolean);
    if (whole.length) return !whole.some((n) => wanted.has(n));
    // items that are single letters ("identify all: 1) A gene 2) B gene 3) C
    // gene"): each letter typed is one, though normalize() reads "A" as "a"
    const letters = texts.map((x) => (x.match(/^([A-Z])(?:\s+(?:gene|horizon|type|star|class)s?)?$/) || [])[1]);
    if (letters.length > 1 && letters.every(Boolean) && new Set(letters).size === letters.length) {
      const said = raw.toUpperCase().replace(/\b(?:AND|ONLY|JUST|GENES?|HORIZONS?|TYPES?|STARS?|CLASS(?:ES)?)\b/g, ' ').split(/[^A-Z]+/).filter(Boolean);
      if (said.length && said.every((x) => letters.includes(x))) return said.map((x) => String(letters.indexOf(x) + 1)).sort().join() !== [...wanted].sort().join();
    }
    let rest = ` ${normalize(raw)} `;
    const byLength = texts.map((t, i) => [normalize(t), String(i + 1)]).filter(([t]) => t && !/^[1-9]$/.test(t)).sort((a, b) => b[0].length - a[0].length);
    let wrong = false;
    for (const [t, n] of byLength) {
      const at = rest.indexOf(` ${t} `);
      if (at < 0 || t.length < 3 || t === 'AND') continue;
      rest = `${rest.slice(0, at)} | ${rest.slice(at + t.length + 2)}`;
      if (!wanted.has(n) && !byLength.some(([o, k]) => o === t && wanted.has(k))) wrong = true;
    }
    return wrong;
  }
  // A ranking typed as names, with the right words in the wrong order ("x,
  // sin x, tan x" for "sin x, x, tan x").
  function wrongWordOrder(question, typed) {
    if (!isRankingQuestion(question.question)) return false;
    const words = (t) => normalize(t).split(' ').filter(Boolean);
    const t = words(typed);
    if (t.length < 3) return false;
    const bag = t.slice().sort().join(' '), line = t.join(' ');
    let swapped = false;
    for (const k of [question.answer.text, ...(question.answer.accept || [])]) {
      const w = words(k);
      if (w.join(' ') === line) return false;
      if (w.slice().sort().join(' ') === bag && !/[=:]/.test(k)) swapped = true;
    }
    return swapped;
  }
  // "2) Blue, red" on a question that asks for the two "respectively": the
  // part's own list keeps its order too.
  function partListSwapped(question, typed) {
    if (!/\brespectively\b/i.test(question.question || '') || !/;/.test(question.answer.text)) return false;
    if (/\b[A-F](?:\s+is\b|\s*[=:–-])/i.test(String(typed))) return false;
    if (normalize(typed) === normalize(question.answer.text)) return false;
    const parts = String(question.answer.text).split(';');
    const typedParts = String(typed).split(';');
    return parts.some((part, n) => {
      const line = ` ${normalize(typedParts.length === parts.length ? typedParts[n] : typed)} `;
      const items = part.replace(/^\s*(?:\d|[IVX]+)\)\s*/, '').replace(/^\s*[W-Z]\)\s*/, '').replace(/\([^)]*\)/g, ' ').split(/\s*(?:,|\band\b)\s*/i).map((x) => normalize(x)).filter(Boolean);
      if (items.length < 2 || new Set(items).size < items.length || items.some((x) => x.length < 2 || /^\d/.test(x))) return false;
      const at = items.map((x) => line.indexOf(` ${x} `));
      return at.every((x) => x >= 0) && at.some((x, i) => i && x < at[i - 1]);
    });
  }
  // "2" or "-2" alone where both are the answer (2 AND -2, with "±2" or "+-2"
  // among the accepts, which reads as "2" or "-2" once its symbols are gone).
  const PLUS_MINUS_KEY_RE = /^\s*(?:[a-z]\s*=\s*)?(?:±|\+\s*\/?\s*[-−–]|plus or minus\b)\s*[\d./]+[^a-z]*$/i;
  const ONE_NUMBER_RE = /^\s*(?:[a-z]\s*=\s*)?(?:(?:negative|minus|positive|plus)\s+|[-−–+]\s*)?[\d./]+\s*$/i;
  // A plus or minus left out inside a part: "3√10 and 3 - √10" for "3 + √10 AND
  // 3 - √10", which was right until December 30, 2026.
  function innerSignMissing(question, typed) {
    const inner = (x) => {
      const t = String(x).replace(/\bplus\b/gi, '+').replace(/\bminus\b/gi, '-').replace(/[−–]/g, '-').replace(/\b(?:square\s+)?root(?:\s+of)?\b|sqrt/gi, '√').replace(/\be-(?=\d)/gi, '');
      if (!/√|\di\b/.test(t) || /±|\+\s*\/?\s*-|\+\s*or\s*-/.test(t)) return null;
      const parts = t.split(/\s*(?:[,;]|\band\b|\bor\b|&)\s*/i).filter(Boolean);
      // (each part without its own label, "3) −12πi")
      return parts.length < 2 ? null : parts.reduce((n, p) => n + (p.replace(/^\s*\(?(?:\d{1,2}|[A-Za-z])[).:]\s*/, '').match(/[\dA-Za-z)]\s*[+-]\s*[\d√(A-Za-z]/g) || []).length, 0);
    };
    const mine = inner(typed);
    if (mine == null) return false;
    const keys = [question.answer.text, ...(question.answer.accept || [])].map(inner).filter((n) => n != null);
    return keys.length > 0 && keys.every((n) => mine < n);
  }
  function halfOfPlusMinus(question, typed) {
    if (!ONE_NUMBER_RE.test(String(typed))) return false;
    const keys = [question.answer.text, ...(question.answer.accept || [])];
    return keys.some((k) => PLUS_MINUS_KEY_RE.test(k)) && !keys.some((k) => ONE_NUMBER_RE.test(k));
  }
  // "b = 2 and a = 72" for "a = 2 AND b = 72", "2) ground; 1) endodermis":
  // the right values under each other's labels. (An answer without labels is
  // judged by its order, as before.) December 28, 2026.
  function labelledValues(text) {
    const out = new Map();
    for (const piece of String(text).split(/\s*;\s*|,\s+(?:and\s+)?|\s+and\s+/i)) {
      const m = piece.match(/^\s*\(?([A-Za-z][A-Za-z_ ]{0,24}?|\d{1,2})(?:\)\s*|\s*[=:]\s*|\s+[–-]\s+|\s+is\s+|\s*\.\s+)(\S.*)$/i);
      if (!m) return null;
      const label = normalize(m[1]);
      if (!label || out.has(label)) return null;
      out.set(label, (/^[-−–]\s*\d/.test(m[2]) ? '-' : '') + normalize(m[2]));
    }
    return out.size >= 2 ? out : null;
  }
  function labelsSwapped(question, typed) {
    const t = labelledValues(typed);
    if (!t) return false;
    let swapped = false;
    for (const key of [question.answer.text, ...(question.answer.accept || [])]) {
      const k = labelledValues(key);
      if (!k || k.size !== t.size || ![...t.keys()].every((l) => k.has(l))) continue;
      if ([...t].every(([l, v]) => k.get(l) === v)) return false;
      if ([...t.values()].sort().join('|') === [...k.values()].sort().join('|') && termsBySign(typed) === termsBySign(key)) swapped = true;
    }
    return swapped;
  }
  const termsBySign = (x) => signedTerms(x).map((y) => y.sign + y.mag).sort().join(' ');
  // "1, 3, 2, 4; phosphors" for "A) 3, 1, 2, 4; B) PHOSPHORS": a part that
  // is a ranking, in another order. Which part the question wants in order
  // isn't always clear, so it is Close (December 28, 2026).
  function partRankingMoved(question, typed) {
    const q = question.question || '';
    if (!/\b(?:order|rank|arrange|sort)\b/i.test(q)) return false;
    const keys = [question.answer.text, ...(question.answer.accept || [])].filter((k) => answerParts(k));
    const tp = answerParts(typed);
    if (!keys.length || !tp || !answerParts(question.answer.text)) return false;
    const items = (part) => normalize(part.replace(PART_NUMBER_RE, '').replace(/^\s*[A-Fa-f]\s*[).:]\s*/, '').replace(/\b(?:and|then)\b|[,<>)(]/gi, ' ')).split(' ').filter(Boolean);
    const moved = (key) => {
      const kp = answerParts(key);
      if (kp.length !== tp.length) return null;
      const same = kp.map((part, n) => {
        const k = items(part), t = items(tp[n]);
        return k.length >= 3 && k.every((x) => x.length === 1) && new Set(k).size === k.length && k.slice().sort().join() === t.slice().sort().join() ? k.join() === t.join() : null;
      }).filter((x) => x !== null);
      return same.length ? same.includes(false) : null;
    };
    const verdicts = keys.map(moved).filter((v) => v !== null);
    return verdicts.length > 0 && verdicts.every(Boolean);
  }
  // "one half" for ONE AND ONE-HALF: a number in words keeps all its words.
  const NUMBER_WORD_RE = /^(?:ZERO|ONE|TWO|THREE|FOUR|FIVE|SIX|SEVEN|EIGHT|NINE|TEN|ELEVEN|TWELVE|[A-Z]+TEEN|[A-Z]+TY|HUNDRED|THOUSAND|MILLION|BILLION|TRILLION|HALF|HALVES|THIRDS?|FOURTHS?|QUARTERS?|FIFTHS?|TENTHS?)$/;
  function numberWordsMissing(question, typed) {
    const words = (t) => String(t == null ? '' : t).toUpperCase().split(/[^A-Z0-9.]+/).filter((w) => w && w !== 'AND');
    const k = words(question.answer.text), t = words(typed);
    return k.length > 2 && t.length > 0 && k.every((w) => NUMBER_WORD_RE.test(w)) && t.every((w) => w === 'A' || NUMBER_WORD_RE.test(w)) && k.join(' ') !== t.join(' ')
      && !(question.answer.accept || []).some((a) => words(a).join(' ') === t.join(' '));
  }
  // The last word that tells two things apart: "Ursa" for URSA MAJOR, "beta"
  // for BETA PLUS, "type" for TYPE A. Close, unless an accept says it.
  function tellingWordLeftOff(question, typed) {
    const up = (t) => String(t == null ? '' : t).toUpperCase().replace(/[^A-Z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
    const t = up(typed);
    if (!t || /[+\-−–]\s*$/.test(String(typed))) return false;
    const all = [question.answer.text, ...(question.answer.accept || [])].map(up);
    // (the A of "140 A" is amps)
    if (/^[\d.\s]+$/.test(t)) return false;
    return !all.includes(t) && all.some((k) => k.startsWith(t + ' ') && /^(?:MAJOR|MINOR|PLUS|MINUS|A|POSITIVE|NEGATIVE)$/.test(k.slice(t.length + 1)));
  }
  function checkAnswerInOrder(question, userInput) {
    // A typed "∞" is read as the word "infinity", which every check knows
    // (until December 20, 2026 "∞" was marked wrong for a key of "infinity").
    if (typeof userInput === 'string' && userInput.includes('∞')) userInput = userInput.replace(/∞/g, ' infinity ').replace(/\s+/g, ' ').trim();
    const first = checkAnswerCore(question, userInput);
    if (first.correct || first.empty || !question || !question.answer || question.format === 'MC') return first;
    if (String(userInput || '').length > MAX_ANSWER_LENGTH) return first;
    if (first.rejected) {
      // "2+" for a key of "+2" (where a bare "2" is refused)
      const tail = String(userInput || '').trim().match(/^(\d+(?:\.\d+)?)\s*([+\-−])$/);
      if (!tail) return first;
      const again = checkAnswerCore(question, tail[2] + tail[1]);
      return again.correct ? again : first;
    }
    const second = secondChance(question, typeof userInput === 'string' ? userInput.trim().replace(/(\S)\s*\.+$/, '$1') : userInput);
    if (!second) return first;
    if (second.correct && sizeConflict(String(userInput || ''), [question.answer.text, ...(question.answer.accept || [])].filter(Boolean))) return first;
    // (a Close from the first look isn't lowered by the second)
    return second.correct || !first.close ? second : first;
  }
  // Longer than any real answer: not graded (a huge paste would hold up the
  // grader, and in Multiplayer the coordinator grades everyone's answers).
  const MAX_ANSWER_LENGTH = 500;
  function gradeTyped(question, userInput) {
    if (String(userInput || '').length > MAX_ANSWER_LENGTH) return { correct: false, matched: null, rejected: false };
    const graded = gradeTypedInner(question, userInput);
    // capitals that say something other than the key's (see caseConflict)
    if (graded.correct && question && question.answer && question.format !== 'MC') {
      const keys = [question.answer.text, ...(question.answer.accept || [])].filter(Boolean);
      const exact = keys.some((k) => String(k).replace(/[\s^_()]/g, '') === String(userInput || '').replace(/[\s^_()]/g, ''));
      const typedText = String(userInput || '');
      // A key that answers each numbered item ("1 – METAMORPHIC, 2 –
      // IGNEOUS") isn't answered by numbers alone.
      const lspec = /[A-Za-z]/.test(typedText) ? null : labelledKeySpec(question.answer.text);
      if (lspec && lspec.alts.every((a) => !/\d/.test(a[0]))) return { correct: false, matched: null, rejected: false };
      // Item numbers don't take a sign: "-2" for "2 ONLY" is Close at best.
      if (detectItemCount(question.question) && /(?:^|[\s,;(])[-−–]\s*\d/.test(typedText) && !keys.some((k) => /(?:^|[\s,;(])[-−–]\s*\d/.test(k))) {
        return { correct: false, matched: null, rejected: false, close: true };
      }
      // (an element's own symbol for its name is never a clash: "Cs" for CESIUM)
      const symbolForName = keys.some((k) => elementSymbolName(userInput, k, question.question) === 'exact');
      if (!exact && !symbolForName && caseConflict(userInput, keys, question.question)) return { correct: false, matched: null, rejected: false, close: true };
    }
    // A ± in every form of the key is part of the answer: "3" leaves out
    // the -3 of "±3" (both roots, "3 and -3", still pass).
    if (graded.correct && question && question.answer && question.format !== 'MC') {
      const keys = [question.answer.text, ...(question.answer.accept || [])].filter(Boolean);
      const typed = String(userInput || '');
      if (keys.length && keys.every((k) => /±/.test(k)) && !/±/.test(typed) && !keys.some((k) => samePlusMinus(typed, k))) {
        return { correct: false, matched: null, rejected: false, close: true };
      }
      if (sizeConflict(typed, keys)) return { correct: false, matched: null, rejected: false };
    }
    return graded;
  }
  // The right number with the unit's prefix lost: "3700 pascals" where the
  // key is 3.7 x 10^6 PASCALS and 3,700 KILOPASCALS is accepted, "4 J" for
  // 4.05 x 10^5 J with "4 atm m^3" accepted. True when the typed answer is a
  // number with an SI unit, some form of the key has that unit too, and none
  // of those is within 10% of it (December 21, 2026).
  function sizeConflict(typed, keys) {
    const tq = siQuantity(typed);
    if (!tq || !tq.base) return false;
    const same = keys.map(siQuantity).filter((k) => k && k.base === tq.base);
    if (!same.length) return false;
    const near = (x, y) => Math.abs(x - y) <= 0.1 * Math.max(Math.abs(x), Math.abs(y));
    // "50 ML" for 50 mL: a capital M is milli as often as mega
    const factors = Math.abs(tq.factor - 1e6) < 1 || Math.abs(tq.factor - 1e-3) < 1e-9 ? [1e6, 1e-3] : [tq.factor];
    return !same.some((k) => factors.some((f) => near(Math.abs(tq.raw * f), Math.abs(k.value))));
  }
  function gradeTypedInner(question, userInput) {
    // superscript digits typed straight ("18⁹", "x²") and "**" are exponents
    if (/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]|\*\*/.test(String(userInput || ''))) {
      userInput = String(userInput).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/g, (m) => '^(' + [...m].map((c) => SUPERSCRIPTS[c]).join('') + ')').replace(/\*\*/g, '^');
    }
    // ...and so are those in a key or accept (the bank writes ^, but a
    // stray "8π²" in an accept list was read as "8π", which then took "8π"
    // for 8π^2; December 20, 2026)
    const SUP_RE = /[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]/;
    if (question && question.answer && question.format !== 'MC') {
      const a = question.answer;
      const lists = [a.text, ...(a.accept || []), ...(a.reject || [])];
      if (lists.some((k) => SUP_RE.test(String(k || '')))) {
        const up = (k) => (k == null ? k : String(k).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/g, (m) => '^(' + [...m].map((c) => SUPERSCRIPTS[c]).join('') + ')'));
        question = { ...question, answer: { ...a, text: up(a.text), accept: (a.accept || []).map(up), reject: (a.reject || []).map(up) } };
      }
    }
    let result = checkWithAskedUnits(question, userInput, checkAnswerInner(question, userInput));
    if (question && question.answer && question.format !== 'MC') {
      const keys = [question.answer.text, ...(question.answer.accept || [])].filter(Boolean);
      const tupleKeys = keys.filter((k) => tupleParts(k));
      if (result.correct && tupleKeys.length && /[()[\]]/.test(String(userInput || '')) && tupleKeys.every((k) => bracketConflict(userInput, k, question.question))) {
        return { correct: false, matched: null, rejected: false };
      }
      // (equal by value or form, so the symbol checks below don't apply)
      if (!result.correct && !result.rejected) {
        const other = sameAnswerOtherForm(question, userInput);
        if (other === 'exact') return { correct: true, matched: 'lenient', rejected: false };
        if (other === 'close') return { correct: false, matched: null, rejected: false, close: true };
      }
    }
    if (!result.correct || !question.answer || question.format === 'MC') return result;
    // Only the forms that write symbols count: "NITRATE AND SODIUM" says
    // nothing about "NO3^(+)".
    const keys = [question.answer.text, ...(question.answer.accept || [])].filter((k) => k && operatorsOf(k).size);
    if (keys.length && keys.every((k) => operatorConflict(userInput, k))) return { correct: false, matched: null, rejected: false };
    return chargeLeftOut(question, userInput, result);
  }
  function checkAnswerInner(question, userInput) {
    const graded = gradeWithUnits(question, userInput);
    if (graded.correct || graded.rejected || question.format === 'MC' || !question.answer) return graded;
    // "gap junctions only" for a key of "GAP JUNCTIONS"
    const bare = withoutOnly(userInput || '');
    if (bare === String(userInput || '').trim()) return graded;
    const again = gradeWithUnits(question, bare);
    return again.correct || again.rejected ? again : graded;
  }
  // The units a question asks for ("in moles per liter", "in meters per
  // second") needn't be typed, and typing them isn't wrong: "10 mol/L",
  // "10 M" or "10 moles per liter" for a key of "10". Returns the number
  // alone when the typed answer is a number followed by units the question
  // names, or null.
  // The unit a question asks its answer in: "in meters per second", "how
  // many joules", "to the nearest degree Celsius", as canonicalUnits()
  // writes it ("M/S", "J", "DEGC"). A unit the question only mentions ("a
  // mass of 5 kilograms") isn't one it asks for.
  const UNIT_CUE_RE = /\b(?:in|how\s+many|how\s+much|number\s+of|units?\s+of|nearest(?:\s+(?:whole|integer|tenth|hundredth|thousandth|tenths|hundredths)(?:\s+of\s+an?)?)?|hundredths?\s+of\s+an?|tenths?\s+of\s+an?|figures?\s+(?:and|with)(?:\s+units?\s+of)?)\s*[,(]?\s+(?:units?\s+of\s+|total\s+|whole\s+|an?\s+|the\s+nearest\s+|integer\s+)*((?:[A-Za-zΩμµ°²³/^·-]+[0-9]?\s*){1,7})/gi;
  const tailUnits = (t) => String(t).toUpperCase().replace(/\b(?:SQUARE|SQ|CUBIC)\s+/g, (m) => (m.startsWith('C') ? '^3 ' : '^2 '))
    .replace(/\^([23])\s+([A-ZΩ]+)/g, '$2^$1').replace(/\s*(?:\/|\bPER\b)\s*/g, '/').replace(/[*·]/g, ' ').replace(/\s+/g, ' ').trim();
  function askedUnits(questionText) {
    const out = new Set();
    const q = String(questionText || '').replace(/\b(square|sq|cubic)\s+([a-z]+)/gi, (m, a, b) => `${b} ${/^c/i.test(a) ? 'cubed' : 'squared'}`)
      .replace(/²/g, '^2').replace(/³/g, '^3');
    let m;
    UNIT_CUE_RE.lastIndex = 0;
    while ((m = UNIT_CUE_RE.exec(q))) {
      const words = m[1].trim().split(/\s+/);
      for (let n = words.length; n > 0; n--) {
        const c = tailUnits(canonicalUnits('1 ' + words.slice(0, n).join(' ')).replace(/^1\s*/, ''));
        const parts = c.split(/[/ ]+/).map((u) => u.replace(/\^-?\d+$/, '')).filter(Boolean);
        if (parts.length && parts.every((u) => UNIT_SYMBOLS.has(u))) { out.add(c); break; }
      }
      UNIT_CUE_RE.lastIndex = m.index + 2;
    }
    return out;
  }
  // Where the question names a quantity but no unit to answer in ("one point
  // is at 20 volts: what is the electric potential at …?"), a mentioned unit
  // is right when it measures that quantity.
  const QUANTITY_UNITS = [
    [/^(?:potential energy|kinetic energy|energy|work|heat|enthalpy)\b/, /^(?:K|M|G)?(?:J|CAL|EV|J\/MOL|WH)$|^(?:KJ|KCAL|J)\/(?:MOL|G)$/],
    [/^(?:(?:electric )?potential|voltage|emf|electromotive force|potential difference)\b/, /^[KM]?V$/],
    [/^(?:net |normal |frictional |buoyant |centripetal |gravitational |magnetic |electric )?force\b|^(?:weight|tension)\b/, /^K?N$|^LB$/],
    [/^power\b/, /^[KM]?W$/], [/^current\b/, /^M?A$/], [/^(?:equivalent |total )?resistance\b/, /^K?(?:Ω|OHM)$/],
    [/^frequency\b/, /^[KMG]?HZ$/], [/^pressure\b/, /^K?PA$|^ATM$|^TORR$|^MMHG$|^BAR$/],
    [/^(?:mass)\b/, /^[KM]?G$|^LB$/], [/^(?:molarity|concentration)\b/, /^M?M$|^MOL\/L$/],
    [/^(?:acceleration)\b/, /^[CK]?M\/S\^2$|^FT\/S\^2$/], [/^(?:speed|velocity)\b/, /^[CK]?M\/(?:S|H|HR|MIN)$|^(?:FT|MI)\/(?:S|H|HR)$|^MPH$/],
    [/^(?:distance|length|height|width|depth|radius|diameter|perimeter|circumference|displacement|wavelength|altitude|focal length|thickness)\b/, /^(?:[CDKMN]?M|FT|IN|MI|YD|LY|AU|PC)$/],
    [/^(?:period|half-life|duration|time)\b/, /^(?:M?S|MIN|H|HR|DAYS?|D|YRS?|Y)$/],
    [/^(?:surface )?area\b/, /^(?:[CDKM]?M|FT|IN|MI|YD)\^2$/], [/^volume\b/, /^(?:[CDKM]?M|FT|IN|YD)\^3$|^M?L$/],
    [/^(?:temperature)\b/, /^DEG[CF]?$|^K$/], [/^(?:angle)\b/, /^DEG$|^RAD$/], [/^charge\b/, /^M?C$/],
  ];
  const quantityTakes = (questionText, unit) => { const re = quantityUnits(questionText); return !!re && re.test(unit); };
  // the units that measure the quantity a question names, or null
  function quantityUnits(questionText) {
    const q = String(questionText || '');
    const how = q.match(/\bhow (far|tall|high|wide|deep|fast|hot|cold)\b[^?]*\?/i);
    if (how) return (/fast/i.test(how[1]) ? QUANTITY_UNITS[11] : /hot|cold/i.test(how[1]) ? QUANTITY_UNITS[16] : QUANTITY_UNITS[12])[1];
    const m = [...q.matchAll(/\b(?:what\s+(?:is|was|are|will\s+be|would\s+be|must\s+be)|find|calculate|determine|compute)\s+(?:the|its|their|his|her)\s+((?:[a-z-]+\s+){0,2}?)([a-z-]+(?:\s+[a-z]+)?)/gi)].pop();
    if (!m) return null;
    const words = (m[1] + q.slice(m.index + m[0].length - m[2].length)).toLowerCase().split(/\s+/).slice(0, 4);
    for (let i = 0; i < words.length; i++) {
      if (/^(?:of|in|at|on|for|to|that|from|per|by|with|when|if|and|or|ratio|number|rate|fraction|percent(?:age)?|change|sum)[,?]?$/.test(words[i])) return null;
      const hit = QUANTITY_UNITS.find(([re]) => re.test(words.slice(i).join(' ')));
      if (hit) return hit[1];
    }
    return null;
  }
  // the sentence that asks, for the unit it wants, not "x in meters and t in seconds"
  function askingPart(q) {
    const sentences = q.match(/[^.?!]+(?:\.\d[^.?!]*)*[.?!]*/g) || [q];
    const asks = sentences.filter((x) => /\?/.test(x) || /^\s*(?:in|find|calculate|determine|give|giving|compute|express|providing|provide|presenting|to\s+the\s+nearest)\b/i.test(x));
    return (asks.length ? asks : sentences.slice(-1)).join(' ')
      .replace(/\b(?:is|are|was|were|where|with|given|expressed|measured|reported|recorded|[a-z])\s+in\s+/g, ' ; ')
      .replace(/\b(nearest)\s+(?:ten|hundred|thousand|whole)\s+/gi, '$1 ').replace(/\b(how\s+many)\s+more\s+/gi, '$1 ').replace(/\b(newton|kilogram|watt)-(?=(?:seconds?|meters?|hours?)\b)/gi, '$1 ').replace(/\b(meters?|seconds?)-(squared|cubed)\b/gi, '$1 $2')
      .replace(/\bin\s+an?\s+(?=[\d.])/gi, ' ; ').replace(/\b(\w+)\s+an?\s+/g, (x, w) => (/^(?:of|in|nearest)$/i.test(w) ? x : `${w} ; `));
  }
  // The unit asked for, typed in symbols another way: "40 kg*m/s" for 40 on
  // "in kilogram meters per second", "2.5 g/mL" on "in grams per cubic
  // centimeter", "50 J/K", "7 m/s2" (since December 30, 2026).
  const UNIT_POWERS = (() => {
    const t = {};
    const add = (map, words) => words.split(' ').forEach((w) => { t[w] = map; });
    [['m', 'm meter meters'], ['s', 's sec secs second seconds'], ['kg', 'kg kilogram kilograms'], ['g', 'g gram grams'], ['Pa', 'pa pascal pascals'], ['kPa', 'kpa kilopascal kilopascals'],
      ['atm', 'atm atmosphere atmospheres'], ['K', 'k kelvin kelvins'], ['C', 'c coulomb coulombs'], ['V', 'v volt volts'], ['A', 'amp amps ampere amperes'], ['W', 'w watt watts'], ['T', 't tesla teslas'], ['mol', 'mol mols mole moles'],
      ['cm', 'cm centimeter centimeters'], ['mm', 'mm millimeter millimeters'], ['km', 'km kilometer kilometers'], ['ft', 'ft foot feet'], ['in', 'in inch inches'], ['mi', 'mi mile miles'], ['h', 'h hr hrs hour hours'], ['min', 'min mins minute minutes'],
      ['rad', 'rad radian radians'], ['kJ', 'kj kilojoule kilojoules'], ['F', 'farad farads'], ['H', 'henry henries'], ['ohm', 'ohm ohms Ω'], ['L', 'l liter liters'], ['Hz', 'hz hertz']].forEach(([u, w]) => add({ [u]: 1 }, w));
    add({ kg: 1, m: 1, s: -2 }, 'n newton newtons');
    add({ kg: 1, m: 2, s: -2 }, 'j joule joules nm');
    add({ kg: 1, m: 1, s: -1 }, 'ns');
    add({ cm: 3 }, 'ml milliliter milliliters cc');
    add({ mi: 1, h: -1 }, 'mph');
    return t;
  })();
  // "kg*m/s" as {kg: 1, m: 1, s: -1}, or null; with `prefix`, as far as the words are units
  function unitPowers(text, prefix) {
    const t = String(text).replace(/²/g, '^2').replace(/³/g, '^3').replace(/μ|µ/g, 'u').toLowerCase().replace(/[()]/g, ' ').replace(/molk\b/g, 'mol k').replace(/\bper\b/g, ' / ')
      .replace(/\bsquare\s+([a-z]+)/g, '$1^2').replace(/\bcubic\s+([a-z]+)/g, '$1^3').replace(/[\s-]+squared\b/g, '^2').replace(/[\s-]+cubed\b/g, '^3').replace(/([a-zω])([234])\b/g, '$1^$2').replace(/[*·]|-(?=[a-z])/g, ' ').replace(/\//g, ' / ').trim();
    const out = {};
    let sign = 1, n = 0, cut = false;
    for (const w of t.split(/\s+/)) {
      if (w === '/') { sign = -1; cut = true; continue; }
      const m = w.match(/^([a-zω]+)(?:\^(-?\d))?([.,;:?]*)$/);
      const map = m && UNIT_POWERS[m[1] === 'ω' ? 'Ω' : m[1]];
      if (!map || !Object.prototype.hasOwnProperty.call(UNIT_POWERS, m[1] === 'ω' ? 'Ω' : m[1])) { if (prefix && !cut) break; return null; }
      Object.entries(map).forEach(([u, k]) => { out[u] = (out[u] || 0) + sign * k * (m[2] ? +m[2] : 1); });
      n++; cut = false;
      if (prefix && m[3]) break;
    }
    return n ? Object.keys(out).filter((u) => out[u]).sort().map((u) => u + out[u]).join(' ') : null;
  }
  function askedUnitInSymbols(question, userInput) {
    const m = String(userInput == null ? '' : userInput).trim().match(/^([+\-−–]?\s*[\d.,]*\d)\s*([A-Za-zΩ][A-Za-z0-9Ω/^*·²³() -]*)$/);
    const key = String(question.answer.text).trim();
    const plain = (x) => x.replace(/[\s,]/g, '').replace(/[−–]/g, '-');
    if (!m || !/^[+\-−–]?[\d.,]*\d$/.test(key) || plain(m[1]) !== plain(key)) return false;
    const typed = unitPowers(m[2]);
    if (!typed || /\b(?:how\s+many\s+times|by\s+(?:what|which)\s+factor)\b/i.test(question.question || '')) return false;
    const asked = [];
    const cue = /\b(?:in|how\s+many|nearest|units?\s+of)\s*,?\s+((?:[A-Za-zΩ][A-Za-z0-9Ω/^*·²³()-]*[,.;?]?\s*){1,8})/gi;
    const text = askingPart(String(question.question || ''));
    let c;
    while ((c = cue.exec(text))) { const u = unitPowers(c[1], true); if (u) asked.push(u); cue.lastIndex = c.index + 2; }
    // (a torque isn't in joules)
    return asked.length === 1 && asked[0] === typed && (!/\bj(?:oules?)?\b/i.test(m[2]) || /joule|\bJ\b/.test(text.toLowerCase().includes('joule') ? 'joule' : text));
  }
  // A number typed with a unit that isn't the one asked for: "28 seconds" for
  // 28 on "is how many meters per second", "50 A" on "how many grams" (the A
  // was read as an article), "81 K" on "how many times". Each passed before
  // December 30, 2026, since the question mentions that unit somewhere.
  function anotherUnitTyped(question, userInput) {
    const m = String(userInput == null ? '' : userInput).trim().match(/^([+\-−–]?\s*(?:\d[\d,]*(?:\.\d+)?|\.\d+))\s*([A-Za-zΩμµ°][A-Za-z0-9Ωμµ°/^· ]*)$/);
    if (!m) return false;
    const number = (x) => parseFloat(String(x).replace(/[, ]/g, '').replace(/[−–]/g, '-'));
    const keys = [question.answer.text, ...(question.answer.accept || [])].map((k) => String(k).trim());
    if (!/^[+\-−–]?[\d.,]+$/.test(keys[0]) || number(keys[0]) !== number(m[1])) return false;
    const unitOf = (x) => tailUnits(canonicalUnits('1 ' + x).replace(/^1\s*/, ''));
    const typed = unitOf(m[2]);
    const parts = (u) => u.split(/[/ ]+/).map((w) => w.replace(/\^-?\d+$/, '')).filter(Boolean);
    if (!typed || !parts(typed).every((w) => UNIT_SYMBOLS.has(w))) return false;
    if (keys.some((k) => { const n = k.match(/^[+\-−–]?[\d.,]+\s*([A-Za-zΩμµ°%].*)$/); return n && unitOf(n[1]) === typed; })) return false;
    const q = String(question.question || '');
    const asking = askingPart(q);
    if (/\b(?:how\s+many\s+times|by\s+(?:what|which)\s+factor|what\s+(?:is\s+the\s+)?(?:ratio|factor))\b/i.test(asking)) return true;
    // (the k of "a wave number of k" and the article of "in a field")
    const real = (list) => list.filter((u) => (u !== 'K' || /\bkelvins?\b|\bK\b/i.test(asking.replace(/\bk\b/g, ''))) && (u !== 'A' || /\bamp(?:ere)?s?\b/i.test(asking)));
    let wanted = real([...askedUnits(asking)]);
    if (wanted.length > 1) {
      // ("at the point (6, -5) in meters, what is the work in joules?")
      const tail = asking.slice(Math.max(0, asking.search(/\b(?:what|how|find|calculate|determine)\b(?![^]*\b(?:what|how|find|calculate|determine)\b)/i)));
      const own = real([...askedUnits(tail)]);
      if (own.length) wanted = own;
    }
    const zero = number(m[1]) === 0;
    const same = (u) => u === typed || (/^(?:M|MOL\/L|MOL\/LITER)$/.test(u) && /^(?:M|MOLAR|MOL\/L)$/.test(typed)) || (/^DEG/.test(u) && /^(?:DEG.*|C|F)$/.test(typed)) || (/^H(?:R|OURS?)?$/.test(u) && /^H(?:R|OURS?)?$/.test(typed)) || u.replace(/\W/g, '') === typed.replace(/\W/g, '')
      // (nothing is nothing in any unit of the kind: "0 kJ" on "in joules")
      || (zero && QUANTITY_UNITS.some(([, re]) => re.test(u) && re.test(typed)));
    // (feet and inches aren't in the table askedUnits reads)
    const imperial = !wanted.length && asking.match(/\b(?:in|how\s+many)\s+(?:cubic\s+|square\s+)?(inch(?:es)?|feet|yards|miles|pounds|ounces|gallons)\b(?!\s+per\b)/i);
    if (imperial) wanted = [unitOf(imperial[1])];
    // (a newton meter is a joule)
    if (/^N[\s·]?m$/.test(m[2].trim()) && (wanted.includes('J') || !wanted.length)) return false;
    if (wanted.length) return ![...wanted, ...wanted.map((u) => u.replace(/\/MOL$/, ''))].some(same);
    const takes = /\bhow\s+much\s+(?:[a-z]+\s+)?(?:work|energy|heat)\b/i.test(asking) ? QUANTITY_UNITS[0][1] : quantityUnits(asking.replace(/\b(the)\s+(?:magnitude|value|size)\s+of\s+the\s+/gi, '$1 '));
    if (!takes || takes.test(typed) || (/^[CF]$/.test(typed) && takes.test('DEGC'))) return false;
    return QUANTITY_UNITS.some(([, re]) => re.test(typed));
  }
  function withoutAskedUnits(question, userInput) {
    const typed = canonicalUnits(String(userInput || '')).trim();
    const m = typed.match(/^([+\-−–]?\s*(?:\d[\d,]*(?:\.\d+)?|\.\d+)(?:\s*(?:[X×*·]|TIMES)\s*10\s*\^\s*\(?[+\-−–]?\d+\)?|E[+\-]?\d+)?)\s*([A-Z][A-Z0-9^/ ]*)$/);
    if (!m) return null;
    const qText = canonicalUnits(question.question || '');
    const asked = new Set();
    qText.split(/[^A-ZΩ°]+/).forEach((w) => { const sym = w.length >= 2 ? unitSymbol(w) : null; if (sym) asked.add(sym); });
    const molar = /\bMOLAR(?:ITY)?\b|\bMOL(?:E|ES)? PER LIT|\bMOL\/L\b/.test(qText);
    const tail = m[2].trim();
    // ("100 m" isn't 100 seconds, grams or milliliters because the question
    // speaks of a molar solution; before December 30, 2026 it was)
    const own = canonicalUnits(question.answer.text).trim().match(/^[-−–]?[\d.,]+\s*([A-Z][A-Z0-9^/ ]*)$/), ownAs = own && tailUnits(own[1]);
    if (molar && /^(?:M|MOLAR)$/.test(tail)) {
      const inUnits = askedUnits(question.question);
      return (ownAs && !/^(?:M|MOLAR|MOL\/L)$/.test(ownAs)) || (inUnits.size && !['M', 'MOL/L', 'MOL/LITER'].some((u) => inUnits.has(u))) ? null : { number: m[1], sure: true };
    }
    const units = tail.split(/[/ ]+/).map((u) => u.replace(/\^\d+$/, '')).filter(Boolean);
    if (!units.length || !units.every((u) => asked.has(u))) return null;
    // Right in the unit the question asks for; in one it only mentions the
    // player is asked (since December 23, 2026: "2.5 kg" used to pass on a
    // question "in meters" about a 1 kg mass). Another unit than the one
    // asked for is wrong.
    const wanted = askedUnits(question.question);
    const tailAs = tailUnits(tail);
    // (a lone letter the question uses for something else, "in seconds": 50 N isn't "50 s")
    if (ownAs && /^[A-Z]$/.test(tailAs) && tailAs !== ownAs && ownAs.split(/[/ ]+/).every((u) => UNIT_SYMBOLS.has(u.replace(/\^-?\d+$/, '')))) return null;
    if (wanted.has(tailAs) || (tailAs === 'DEG' && [...wanted].some((u) => /^DEG/.test(u)))) return { number: m[1], sure: true };
    // (nor surely right in one that isn't the key's own: "1600 m^2" for 1600
    // square decimeters, "200 atm" for 200 torr; December 30, 2026)
    const otherUnit = ownAs && ownAs.replace(/\/MOL$/, '') !== tailAs.replace(/\/MOL$/, '') && QUANTITY_UNITS.some(([, re]) => re.test(ownAs) && re.test(tailAs));
    return wanted.size ? null : { number: m[1], sure: !otherUnit && quantityTakes(question.question, tailAs) };
  }
  function checkWithAskedUnits(question, userInput, graded) {
    if (graded.correct || graded.rejected || question.format === 'MC' || !question.answer || !/\d/.test(question.answer.text)) return graded;
    const plain = withoutAskedUnits(question, userInput);
    if (!plain) return graded;
    const again = checkAnswerInner(question, plain.number);
    if (again.correct && !plain.sure) return { correct: false, matched: null, rejected: false, close: true };
    return again.correct ? again : graded;
  }
  function gradeWithUnits(question, userInput) {
    const first = gradeAnswer(question, userInput);
    if (first.correct || question.format === 'MC' || !question.answer) return first;
    const ans = question.answer;
    const u = {
      ...question,
      answer: { ...ans, text: canonicalUnits(ans.text), accept: (ans.accept || []).map(canonicalUnits), reject: (ans.reject || []).map(canonicalUnits) },
    };
    const raw = canonicalUnits(userInput || '');
    const changed = raw !== String(userInput || '').toUpperCase() || u.answer.text !== String(ans.text).toUpperCase()
      || u.answer.accept.some((a, k) => a !== String(ans.accept[k]).toUpperCase());
    if (!changed) return first;
    const second = gradeAnswer(u, raw);
    return second.correct || second.rejected ? second : first;
  }

  global.SBAnswer = {
    normalize,
    detectItemCount,
    canonicalizeList,
    canonicalizeRanked,
    isRankingQuestion,
    extractItemTexts,
    resolveTermsToNumbers,
    tryAllButCanonical,
    extractPureNumbers,
    extractLeadingNumbers,
    checkAnswer,
    canonicalUnits,
    isNote,
    // for tools/look-alikes.js
    words: { typoTolerance, levenshtein, sameRoot },
  };
})(typeof window !== 'undefined' ? window : globalThis);
