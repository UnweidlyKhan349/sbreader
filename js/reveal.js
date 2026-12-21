/* SB Reader - shared reveal engine.
   Replaces text-to-speech: instead of being read aloud, the question (and
   its answer choices) appear on screen word by word, timed the way QB
   Reader reads: after each word it waits
     (ln(word length) + 1, plus 2.5 at the end of a sentence or 1.5 after a
      comma) x 0.9 x (140 - reading speed) ms,
   with the reading speed from 0 to 100 (50 by default). Math notation is
   read a character at a time, each timed as a one-letter word (see
   isNotation below). "Buzzing before
   it's fully read" means buzzing before the reveal finishes.

   Position is driven by wall-clock elapsed time rather than by counting
   ticks. This matters for backgrounded browser tabs: Chrome (and others)
   throttle a *chain* of short setTimeout calls down to roughly once a
   second once a tab is hidden. Because every tick recomputes "which words
   should be showing right now" from Date.now(), a throttled tick just jumps
   straight to the correct position instead of falling further behind, and
   completion is scheduled with a single timer for the remaining duration,
   so it fires close to on time even in a background tab. */
(function (global) {
  const DEFAULT_SPEED = 50;
  // ms per unit of word time at a reading speed (QB Reader's formula).
  // A saved or typed speed as a whole number from 0 to 100 (50 if unset).
  function normalizeSpeed(v) {
    const n = typeof v === 'string' && v.trim() === '' ? NaN : Number(v == null ? NaN : v);
    return isFinite(n) ? Math.round(Math.max(0, Math.min(100, n))) : DEFAULT_SPEED;
  }
  function msPerUnit(speed) { return 0.9 * (140 - normalizeSpeed(speed)); }
  // How long to wait after a word, in units (QB Reader's TossupRoom).
  function wordUnits(word) {
    let t = Math.log(word.length) + 1;
    const prev = word.charCodeAt(word.length - 2);
    if ((word.endsWith('.') && prev > 96 && prev < 123)
      || word.slice(-2) === '.\u201d' || word.slice(-2) === '!\u201d' || word.slice(-2) === '?\u201d') t += 2.5;
    else if (word.endsWith(',') || word.slice(-2) === ',\u201d') t += 1.5;
    return t;
  }

  // Segments can be given as rendered HTML ({ html, el }) instead of plain
  // text, so math types in already formatted: "3t^2" shows 3, t, then a
  // raised 2, never a caret. The HTML is the small subset renderMathHTML
  // produces - text with entities and <sup>/<sub> tags - and is typed by
  // visible character: a tag takes no time, an entity counts as one.
  const TOKEN_RE = /<\/?[a-z]+(?:\s[^<>]*)?>|&(?:#\d+|#x[0-9a-f]+|[a-z]+);|[\s\S]/gi;
  function tokens(html) { return html.match(TOKEN_RE) || []; }
  function isTag(t) { return t.length > 2 && t[0] === '<' && t[t.length - 1] === '>'; }
  function visibleLength(html) {
    let n = 0;
    for (const t of tokens(html)) if (!isTag(t)) n++;
    return n;
  }
  // The first n visible characters of html, with any tags still open
  // closed again, so the result is always well formed.
  function visibleTruncate(html, n) {
    let out = '';
    let shown = 0;
    const open = [];
    for (const t of tokens(html)) {
      if (isTag(t)) {
        if (shown >= n && t[1] !== '/') break;
        out += t;
        if (t[1] === '/') open.pop(); else open.push(t.slice(1).match(/^[a-z]+/i)[0]);
        continue;
      }
      if (shown >= n) break;
      out += t;
      shown++;
    }
    for (let i = open.length - 1; i >= 0; i--) out += `</${open[i]}>`;
    return out;
  }
  // html with `extra` put in after its first n visible characters (after
  // any tags that close there, so a mark never lands inside a superscript
  // that has just ended).
  function insertAtVisible(html, n, extra) {
    let out = '';
    let shown = 0;
    let placed = false;
    for (const t of tokens(html)) {
      const closing = isTag(t) && t[1] === '/';
      if (!placed && shown >= n && !closing) { out += extra; placed = true; }
      out += t;
      if (!isTag(t)) shown++;
    }
    return placed ? out : out + extra;
  }
  function segLength(s) { return s.html != null ? visibleLength(s.html) : s.text.length; }
  // A segment's visible text, one character per visible character (an
  // entity stands in as the character it shows, or as "x" if that takes two
  // code units), and for each, which superscript or subscript it's in
  // (0 for none; each one numbered in turn).
  const ENTITY_CHARS = { '&lt;': '<', '&gt;': '>', '&amp;': '&', '&quot;': '"', '&#39;': "'", '&apos;': "'", '&nbsp;': ' ' };
  function entityChar(t) {
    if (ENTITY_CHARS[t]) return ENTITY_CHARS[t];
    const m = /^&#(x?)([0-9a-f]+);$/i.exec(t);
    const c = m ? String.fromCodePoint(parseInt(m[2], m[1] ? 16 : 10)) : 'x';
    return c.length === 1 && /\S/.test(c) ? c : 'x';
  }
  function visibleChars(s) {
    if (s.html == null) return { text: s.text, script: null };
    let text = '';
    const script = [];
    const open = [];
    let count = 0;
    for (const t of tokens(s.html)) {
      if (isTag(t)) {
        if (/^<\/?(sup|sub)\b/i.test(t)) {
          if (t[1] === '/') open.pop(); else open.push(++count);
        }
        continue;
      }
      text += t.length > 1 && t[0] === '&' ? entityChar(t) : t;
      script.push(open.length ? open[open.length - 1] : 0);
    }
    return { text, script };
  }
  function visibleText(s) { return visibleChars(s).text; }

  // Math notation is read one character at a time, each character timed
  // as a one-letter word (since December 21, 2026; before, "√(2x−x²)dx"
  // was one short word, so a formula read faster than the words it
  // replaced). A plain number, percent or decimal ("12", "45%", "3.14",
  // "1,000") is still one word, and so are names that only look like math
  // ("SN2", "C4", "Uranium-238", "iron(III)", "2nd", "and/or"). Notation
  // is a word that has a superscript or subscript, a math sign, algebra
  // ("2x", "x-1", "n+1"), a fraction ("1/2", "dy/dx"), a function ("f(x)",
  // "sin(2x)"), a point ("(0,0)") or a ratio ("2:1"). Quotes and the
  // punctuation after it are read with its first and last characters.
  const LEAD_RE = /^[\u201c"\u2018']*/;
  const TRAIL_RE = /[,.;:!?\u201d"\u2019']*$/;
  const NUMBER_RE = /^[+\-\u2212\u2013]?[$\u00a3\u20ac]?(?:\d{1,3}(?:,\d{3})+|\d+)?(?:\.\d+)?(?:%|\u00b0[CFK]?)?$/;
  const MATH_SIGN_RE = /[\u222b\u222c\u222e\u2211\u220f\u221a\u221b\u221c\u221e\u2264\u2265\u2260\u2248\u2261\u221d\u00b1\u2213\u00d7\u00f7\u2212\u22c5\u00b7\u2202\u2207=<>^*|\u2044\u2192\u21cc\u21d2\u21d4\u2208\u2209\u2282\u2286\u222a\u2229\u2032\u2033{}]/;
  const TERM = '(?:\\d+(?:\\.\\d+)?[a-z\u03c0\u03b8]{0,2}|[a-z\u03c0\u03b8])';
  const ALGEBRA_RE = new RegExp(`^[-\u2212]?${TERM}(?:[-\u2212+/]${TERM})*$`);
  const FUNCTION_RE = /(?:^|[^A-Za-z])(?:[A-Za-z]|sin|cos|tan|sec|csc|cot|ln|log|exp|sqrt|arcsin|arccos|arctan|sinh|cosh|tanh)['\u2019\u2032]*\(/;
  function isNotation(word, script) {
    const lead = word.match(LEAD_RE)[0].length;
    const core = word.slice(lead, word.length - word.slice(lead).match(TRAIL_RE)[0].length);
    if (!core) return false;
    if (/\d/.test(core) && NUMBER_RE.test(core.replace(/^\(|\)$/g, ''))) return false;
    if (script && script.some(Boolean)) return true;
    if (MATH_SIGN_RE.test(core)) return true;
    if (/^\d+:\d+$/.test(core) || /^\(.*\d.*,.*\)$/.test(core)) return true;
    if (FUNCTION_RE.test(core)) return true;
    if (/\//.test(core) && (/[\d\u03c0]/.test(core) || core.split('/').every((p) => p.length <= 2))) return true;
    // Algebra: a lowercase variable with a number or a sign ("2x", "0.6c",
    // "x-1", "4n+2"), but not an ordinal ("2nd", "21st").
    if (ALGEBRA_RE.test(core) && /[a-z\u03c0\u03b8]/.test(core) && /[\d\-\u2212+/]/.test(core)
      && !/^\d+(?:st|nd|rd|th)$/.test(core)) return true;
    return false;
  }

  // The words of all segments in order: where each ends (in visible
  // characters, counted across segments) and when it appears (in units).
  // The last segment's end is when reading finishes.
  function schedule(segments) {
    const words = [];
    let base = 0;
    let t = 0;
    segments.forEach((s) => {
      const { text, script } = visibleChars(s);
      const re = /\S+/g;
      let m;
      while ((m = re.exec(text))) {
        const w = m[0];
        const start = base + m.index;
        if (!isNotation(w, script && script.slice(m.index, m.index + w.length))) {
          words.push({ end: start + w.length, at: t });
          t += wordUnits(w);
          continue;
        }
        // One step per character (a surrogate pair is one character), but
        // a number in it is one word ("10" in 10^8, "2.998"), timed as a
        // word, and it ends where a superscript or subscript starts.
        const first = w.match(LEAD_RE)[0].length;
        const trail = w.slice(first).match(TRAIL_RE)[0];
        const last = w.length - trail.length;
        const raised = (k) => (script ? script[m.index + k] : 0);
        for (let i = first; i < last; i++) {
          const from = i;
          const code = w.charCodeAt(i);
          if (code >= 0xd800 && code < 0xdc00 && i + 1 < last) i++;
          else if (/\d/.test(w[i])) {
            while (i + 1 < last && raised(i + 1) === raised(from)
              && (/\d/.test(w[i + 1]) || (w[i + 1] === '.' && /\d/.test(w[i + 2] || '') && raised(i + 2) === raised(from)))) i++;
          }
          const piece = w.slice(from, i + 1);
          const units = /\d/.test(piece) ? Math.log(piece.length) + 1 : 1;
          if (i + 1 < last) { words.push({ end: start + i + 1, at: t }); t += units; continue; }
          const tail = piece + trail;
          words.push({ end: start + w.length, at: t });
          t += units + wordUnits(tail) - (Math.log(tail.length) + 1);
        }
      }
      base += text.length;
    });
    return { words, totalUnits: t };
  }

  // segments: [{ text, el }] or [{ html, el }] - each rendered into el in
  // sequence, word by word. speed: QB Reader's reading speed, 0 to 100.
  // callbacks: { onComplete, onProgress, startUnits }. Returns a controller.
  // The first segment may carry `lead`: how many of its visible characters
  // are a heading before the question itself ("TOSS-UP Earth and Space
  // Multiple Choice"). They're read out like the rest but don't count
  // towards progress(), so celerity measures the question alone.
  function startReveal(segments, speed, callbacks) {
    callbacks = callbacks || {};
    let msUnit = msPerUnit(speed);
    const lengths = segments.map(segLength);
    const totalChars = lengths.reduce((sum, n) => sum + n, 0);
    const leadChars = Math.max(0, Math.min(totalChars, Number(segments[0] && segments[0].lead) || 0));
    const { words, totalUnits } = schedule(segments);

    let stopped = false;
    let done = false;
    let paused = false;
    let shownChars = 0;
    let unitsBanked = 0; // progress (in units) from before the current run
    let runStart = null; // Date.now() when the current (unpaused) run started
    let tickTimer = null;
    let completeTimer = null;
    let doneAt = null; // Date.now() when the reading finished on its own

    segments.forEach((s) => { s.el.textContent = ''; s._shown = 0; });

    function elapsedUnits() {
      if (paused || runStart == null) return unitsBanked;
      return unitsBanked + (Date.now() - runStart) / msUnit;
    }
    // Characters showing at a point in time: up to the end of the last word
    // that has appeared.
    function charsAt(units) {
      let lo = 0; let hi = words.length - 1; let k = -1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (words[mid].at <= units) { k = mid; lo = mid + 1; } else hi = mid - 1;
      }
      return k < 0 ? 0 : words[k].end;
    }

    function applyProgress(chars) {
      chars = Math.max(0, Math.min(totalChars, chars));
      if (chars === shownChars) return;
      shownChars = chars;
      let remaining = chars;
      for (let i = 0; i < segments.length; i++) {
        const s = segments[i];
        const n = Math.min(remaining, lengths[i]);
        if (s._shown !== n) {
          s._shown = n;
          if (s.html != null) s.el.innerHTML = n >= lengths[i] ? s.html : visibleTruncate(s.html, n);
          else s.el.textContent = s.text.slice(0, n);
        }
        remaining -= n;
      }
      if (callbacks.onProgress) callbacks.onProgress();
    }

    function clearTimers() {
      if (tickTimer) clearTimeout(tickTimer);
      if (completeTimer) clearTimeout(completeTimer);
      tickTimer = null; completeTimer = null;
    }

    function finish() {
      if (done) return;
      done = true;
      if (!stopped) doneAt = Date.now();
      clearTimers();
      segments.forEach((s, i) => {
        if (s.html != null) s.el.innerHTML = s.html; else s.el.textContent = s.text;
        s._shown = lengths[i];
      });
      shownChars = totalChars;
      if (callbacks.onComplete) callbacks.onComplete();
    }

    function scheduleCompletion() {
      if (completeTimer) clearTimeout(completeTimer);
      const remainMs = Math.max(0, (totalUnits - elapsedUnits()) * msUnit);
      completeTimer = setTimeout(() => { if (!stopped && !done) finish(); }, remainMs);
    }

    // The next check is timed for when the next word is due, so each word
    // shows on time, as QB Reader's do (December 16, 2026; it checked every
    // 16 ms before, so a word could show up to 16 ms late). The position is
    // still worked out from the clock, so a late timer only catches up.
    function nextTick() {
      const units = elapsedUnits();
      const i = words.findIndex((w) => w.at > units);
      const wait = i < 0 ? (totalUnits - units) * msUnit : (words[i].at - units) * msUnit;
      tickTimer = setTimeout(tick, Math.max(1, Math.ceil(wait)));
    }
    function tick() {
      if (stopped || done || paused) return;
      const units = elapsedUnits();
      if (units >= totalUnits) { finish(); return; }
      applyProgress(charsAt(units));
      nextTick();
    }

    // startUnits: start part-way through (a player joining a room mid-
    // question picks up where the room's reading is).
    unitsBanked = Math.max(0, Number(callbacks.startUnits) || 0);
    if (segments.length && words.length && unitsBanked >= totalUnits) {
      finish();
    } else if (segments.length && words.length) {
      runStart = Date.now();
      applyProgress(charsAt(unitsBanked));
      nextTick();
      scheduleCompletion();
    } else {
      finish();
    }

    return {
      pause() {
        if (done || stopped || paused) return;
        // Bank progress-so-far BEFORE flipping `paused` (elapsedUnits only
        // counts the running time while paused is false).
        unitsBanked = elapsedUnits();
        paused = true;
        runStart = null;
        clearTimers();
      },
      resume() {
        if (done || stopped || !paused) return;
        paused = false;
        runStart = Date.now();
        nextTick();
        scheduleCompletion();
      },
      stop() {
        stopped = true;
        clearTimers();
      },
      skipToEnd() {
        if (done) return;
        stopped = true;
        finish();
      },
      isDone() { return done; },
      // How much of the question is showing, 0 to 1, not counting the
      // heading (celerity is 1 minus this, as on QB Reader).
      progress() { return done || totalChars <= leadChars ? 1 : Math.max(0, shownChars - leadChars) / (totalChars - leadChars); },
      isPaused() { return paused; },
      // How much was showing at an earlier moment (a Date.now() time), 0 to
      // 1 as progress() is: how far into the question a player was when
      // they buzzed, though their buzz reached whoever runs the game a
      // moment later (see hostHandleBuzz in js/multiplayer.js).
      progressAt(time) {
        if (totalChars <= leadChars) return 1;
        let units;
        if (done) {
          if (doneAt == null) return 1;
          units = totalUnits - Math.max(0, doneAt - time) / msUnit;
        } else if (paused || runStart == null) units = unitsBanked;
        else units = unitsBanked + Math.max(0, time - runStart) / msUnit;
        return Math.max(0, Math.min(1, (charsAt(units) - leadChars) / (totalChars - leadChars)));
      },
      // How far the reading has got, in timing units (pass it back as
      // startUnits to resume another reveal of the same text there).
      units() { return done ? totalUnits : elapsedUnits(); },
      // A new reading speed mid-question: what's shown stays put and only
      // the rest reads faster or slower (progress is kept in units).
      setRate(newSpeed) {
        if (done || stopped) return;
        unitsBanked = elapsedUnits();
        msUnit = msPerUnit(newSpeed);
        if (paused) return; // resume() picks up the new pace
        runStart = Date.now();
        clearTimers();
        nextTick();
        scheduleCompletion();
      },
    };
  }

  global.SBReveal = { startReveal, visibleTruncate, visibleLength, insertAtVisible, msPerUnit, wordUnits, schedule, isNotation, normalizeSpeed, DEFAULT_SPEED };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.SBReveal;
})(typeof window !== 'undefined' ? window : globalThis);
