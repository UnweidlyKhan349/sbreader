(function () {
  const PAGE_SIZE = 40;
  const RANDOM_COUNT = 40; // questions the Random button shows
  const state = {
    subjects: new Set(),
    qtypes: new Set(),
    formats: new Set(),
    levels: new Set(),
    visuals: new Set(),
    tournaments: new Set(),
    search: '',
    // Where to search (all text, question only, answer only) and whether the
    // words may come in any order, as on QB Reader's database.
    searchType: 'all',
    ignoreWordOrder: true,
    // Only whole words count: "p waves" finds "P-waves", not "capillary waves".
    exactWords: false,
    // [first, last] years, or null for every year.
    yearRange: null,
    // From a frequency list: only questions whose answer is this one (its
    // key, SBData.answerKey), until the search box is changed.
    exactAnswer: '',
    page: 1,
    roundRange: null,
    hideAnswers: readHideAnswers(),
    // Random (QB Reader's green button): a random handful of the matches,
    // kept until Search is pressed; changing a filter draws a new handful.
    random: false,
    randomPick: null,
    randomKey: '',
  };

  // The "Hide answers" switch is remembered on this device.
  function readHideAnswers() {
    try { return localStorage.getItem('sb_hide_answers') === '1'; } catch (e) { return false; }
  }
  function saveHideAnswers(on) {
    try { localStorage.setItem('sb_hide_answers', on ? '1' : '0'); } catch (e) { /* not saved */ }
  }

  const { escapeHtml } = SBData;
  const labelFor = SBData.subjectLabel;

  function buildChips(container, items, key, labelFn) {
    container.innerHTML = '';
    items.forEach((item) => {
      // A real button (Tab, Enter and Space work, and screen readers hear
      // "toggle button, pressed"), styled as a chip.
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip';
      chip.setAttribute('aria-pressed', 'false');
      if (item.subjectAttr) chip.dataset.subject = item.subjectAttr;
      chip.textContent = labelFn(item);
      chip.addEventListener('click', () => {
        if (state[key].has(item.value)) state[key].delete(item.value);
        else state[key].add(item.value);
        state.page = 1;
        render();
      });
      container.appendChild(chip);
      item._el = chip;
    });
  }

  // The menus beside the subjects, each "all" or one of two (their options are
  // in database.html), as QB Reader's "All questions" menu. Until December 25,
  // 2026 each pair was two buttons, where none and both meant the same.
  const MENUS = [['qtypes', 'qtypeSelect'], ['formats', 'formatSelect'], ['levels', 'levelSelect'], ['visuals', 'visualSelect']]
    .map(([key, id]) => ({ key, el: document.getElementById(id) }));

  let subjectItems, roundSliderApi, yearSliderApi;

  /* ----- Finding the matches -----
     A slider being dragged asks for the matches again at every step, so what
     a step doesn't change is kept: the bank in the order it's listed, and the
     questions that match everything but the two sliders. A step then only
     looks at those questions' years and rounds. (Until December 31, 2026 each
     one filtered and sorted the whole bank, search included, and dragging was
     slow.) */
  const inOrder = { of: null, n: 0 };
  // With no tournament picked, newest tournaments come first; picking
  // tournaments lists them A-Z, as in the picker.
  function bankInOrder() {
    const bank = SBData.questions;
    if (inOrder.of !== bank || inOrder.n !== bank.length) Object.assign(inOrder, { of: bank, n: bank.length, recent: null, az: null });
    const key = state.tournaments.size === 0 ? 'recent' : 'az';
    return inOrder[key] || (inOrder[key] = SBData.sortByPacketOrder(bank, { recent: key === 'recent' }));
  }
  let kept = { key: null, of: null, searchKey: null, list: [], ms: 0 };
  // Searching the text is the slow part, so when a filter changes under the
  // same search, the search is made once on the whole bank and kept, and that
  // filter and the ones after it only go through what it found.
  let searched = { key: null, of: null, list: [] };
  function matchesBut(search, exactAnswer) {
    const of = bankInOrder();
    const key = JSON.stringify([search, exactAnswer, state.searchType, state.ignoreWordOrder, state.exactWords,
      ...['subjects', 'qtypes', 'formats', 'levels', 'visuals', 'tournaments'].map((k) => [...state[k]])]);
    reusedMs = 0;
    if (kept.key === key && kept.of === of) { reusedMs = kept.ms; return kept.list; }
    const started = performance.now();
    const text = exactAnswer ? '' : search;
    const how = { search: text, searchType: state.searchType, ignoreWordOrder: state.ignoreWordOrder, exactWords: state.exactWords };
    const searchKey = text ? JSON.stringify(how) : null;
    const isSearched = () => searchKey && searched.key === searchKey && searched.of === of;
    if (searchKey && kept.searchKey === searchKey && !isSearched()) searched = { key: searchKey, of, list: SBData.filterQuestions({ pool: of, ...how }) };
    let list = SBData.filterQuestions({
      pool: isSearched() ? searched.list : of,
      subjects: state.subjects,
      qtypes: state.qtypes,
      formats: state.formats,
      levels: state.levels,
      visuals: state.visuals,
      tournaments: state.tournaments,
      ...(isSearched() ? {} : how),
    });
    if (exactAnswer) list = list.filter((q) => SBData.answerKeyMatches(SBData.answerKey(q), exactAnswer));
    kept = { key, of, searchKey, list, ms: performance.now() - started };
    return list;
  }
  function findMatches(search = state.search, exactAnswer = state.exactAnswer) {
    const list = matchesBut(search, exactAnswer);
    const rounds = state.roundRange;
    const everyRound = !rounds || (rounds[0] <= 1 && rounds[1] >= roundTop());
    if (everyRound && !state.yearRange) return list;
    return SBData.filterQuestions({ pool: list, roundRange: everyRound ? null : rounds, yearRange: state.yearRange });
  }

  // As on QB Reader: "Showing 25 of 2111 results (1.59 seconds)". Matches that
  // were kept count the time they took to find: pressing Enter on a search
  // already made as it was typed would say 0.00 seconds otherwise.
  let reusedMs = 0;
  function showCount(shown, total, started) {
    const seconds = ((performance.now() - started + reusedMs) / 1000).toFixed(2);
    document.getElementById('resultCount').textContent = `Showing ${shown} of ${total} results (${seconds} seconds)${SBData.missingText()}`;
  }

  // A slider's step: the count follows at once, and the questions (and the
  // address) once the handle rests a moment or is let go, since drawing 40
  // of them for every step it passes is what makes a drag stutter.
  const SETTLE_MS = 120;
  let stepFrame = 0;
  let stepTimer = 0;
  function sliderMoved() {
    if (applying) return;
    state.page = 1;
    if (!ready) { render(); return; }
    clearTimeout(stepTimer);
    stepTimer = setTimeout(render, SETTLE_MS);
    if (!stepFrame) {
      stepFrame = requestAnimationFrame(() => {
        stepFrame = 0;
        const started = performance.now();
        const total = findMatches().length;
        showCount(Math.min(total, state.random ? RANDOM_COUNT : PAGE_SIZE), total, started);
      });
    }
  }
  function sliderLetGo() { if (stepTimer) render(); }
  function stepDone() {
    clearTimeout(stepTimer);
    cancelAnimationFrame(stepFrame);
    stepTimer = stepFrame = 0;
  }

  // Set once the whole bank is in and the filters are wired: until then the
  // sliders' setup doesn't filter the bank (once per slider) for nothing.
  let ready = false;
  // Set once the filters are wired, before the bank is in.
  let wired = false;

  // Opened with no filters in the address, the first page is the newest
  // tournaments' first questions: it's shown as soon as those files are in,
  // before the rest of the bank arrives (they're fetched first; see
  // SBData.newestFirst), and the full list then takes its place, unchanged.
  let previewed = false;
  function preview() {
    if (ready || previewed || location.search || !SBData.meta) return;
    const pool = SBData.newestLoaded();
    if (pool.length < PAGE_SIZE) return;
    previewed = true;
    const items = SBData.sortByPacketOrder(pool, { recent: true, pool }).slice(0, PAGE_SIZE);
    const total = SBData.meta.tournaments.reduce((n, t) => n + (t.count || 0), 0);
    document.getElementById('resultCount').textContent = `Showing ${items.length} of ${total} results (loading the rest…)`;
    const resultsEl = document.getElementById('results');
    resultsEl.replaceChildren(...items.map(renderCard));
  }

  // What is typed, ticked or pressed before the filters are wired is kept, and
  // done once they are: on a slow phone a search made while the page said
  // "Loading…" was forgotten, and every question was listed instead. (After
  // that, the filters keep it themselves until the bank is in.)
  const early = { boxes: new Map(), typed: null, press: '' };
  function keepEarly() {
    const box = document.getElementById('searchBox');
    const stop = new AbortController();
    const on = (el, type, fn) => el.addEventListener(type, fn, { signal: stop.signal });
    const asked = (press) => { early.typed = box.value; if (press) early.press = press; };
    on(box, 'input', () => asked(''));
    on(box, 'keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); asked('search'); } });
    on(document.getElementById('searchBtn'), 'click', () => asked('search'));
    on(document.getElementById('randomBtn'), 'click', () => asked('random'));
    [...document.querySelectorAll('input[name="searchType"]'), ...['ignoreWordOrder', 'exactWords', 'hideAnswers'].map((id) => document.getElementById(id))]
      .forEach((el) => on(el, 'change', () => { if (el.type === 'radio') early.boxes.forEach((v, k) => { if (k.type === 'radio') early.boxes.delete(k); }); early.boxes.set(el, el.checked); }));
    return () => stop.abort();
  }
  function doEarly() {
    early.boxes.forEach((checked, el) => { el.checked = checked; el.dispatchEvent(new Event('change')); });
    if (early.typed === null) return;
    if (ui.searchBox.value !== state.search) state.exactAnswer = '';
    state.search = ui.searchBox.value;
    state.page = 1;
    if (early.press) state.random = early.press === 'random';
  }

  // The filters are drawn and work as soon as the list of tournaments
  // (meta.json, a few KB) is in, before the bank: until December 24, 2026
  // they waited for it, and the results jumped down when they appeared. Until
  // meta.json arrives the page has the same boxes, switched off
  // (database.html), and the tournaments' button.
  function init() {
    const stopEarly = keepEarly();
    SBData.enhanceMultiSelect(document.getElementById('tournamentSelect'));
    window.addEventListener('sb-bank-part', preview);
    const metaReady = SBData.loadMeta().then(() => {
      stopEarly();
      subjectItems = SBData.meta.subjects.map((s) => ({ value: s.key, label: s.label, subjectAttr: s.key }));
      buildChips(document.getElementById('subjectChips'), subjectItems, 'subjects', (i) => i.label);

      MENUS.forEach(({ key, el }) => {
        el.addEventListener('change', () => { state[key] = new Set(el.value ? [el.value] : []); state.page = 1; render(); });
        el.disabled = false;
      });

      // Wired after the subjects exist: wireRoundRangeSlider fires onChange ->
      // render() -> syncFilters() synchronously on setup, which reads them.
      const maxRound = Math.max(1, ...(SBData.meta.rounds && SBData.meta.rounds.length ? SBData.meta.rounds : [1]));
      roundSliderApi = SBData.wireRoundRangeSlider({
        minInput: document.getElementById('roundMin'),
        maxInput: document.getElementById('roundMax'),
        fillEl: document.getElementById('roundSliderFill'),
        labelEl: document.getElementById('roundRangeLabel'),
        maxRound,
        onChange: (lo, hi) => { state.roundRange = [lo, hi]; sliderMoved(); },
        onCommit: sliderLetGo,
      });
      // Years, to the right of the rounds: the tournaments' years.
      const [firstYear, lastYear] = SBData.yearSpan();
      yearSliderApi = SBData.wireRoundRangeSlider({
        minInput: document.getElementById('yearMin'),
        maxInput: document.getElementById('yearMax'),
        fillEl: document.getElementById('yearSliderFill'),
        labelEl: document.getElementById('yearRangeLabel'),
        min: firstYear,
        maxRound: lastYear,
        label: (lo, hi) => `Years ${lo}-${hi}`,
        onChange: (lo, hi) => { state.yearRange = lo === firstYear && hi === lastYear ? null : [lo, hi]; sliderMoved(); },
        onCommit: sliderLetGo,
      });

      const tSelect = document.getElementById('tournamentSelect');
      SBData.meta.tournaments.forEach((t) => {
        const opt = document.createElement('option');
        opt.value = t.slug;
        opt.textContent = `${t.name} (${t.count})`;
        tSelect.appendChild(opt);
      });
      tSelect.refreshCustomDropdown();
      tSelect.addEventListener('change', () => {
        state.tournaments = new Set(tSelect.getMultiValues());
        state.page = 1;
        render();
      });

      const searchBox = document.getElementById('searchBox');
      const runSearch = () => {
        state.exactAnswer = '';
        state.search = searchBox.value;
        state.page = 1;
        render();
      };
      searchBox.addEventListener('input', debounce(() => { if (historyMode === 'replace') historyMode = 'type'; runSearch(); }, 220));
      // Search, Enter and Random are a new entry in the browser's history;
      // typing and the filters only update the address.
      searchBox.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); state.random = false; historyMode = 'search'; runSearch(); } });
      document.getElementById('searchBtn').addEventListener('click', () => { state.random = false; historyMode = 'search'; runSearch(); });
      document.getElementById('randomBtn').addEventListener('click', () => {
        if (searchBox.value !== state.search) state.exactAnswer = '';
        state.search = searchBox.value;
        state.random = true;
        state.randomPick = null;
        state.page = 1;
        historyMode = 'push';
        render();
      });

      const typeRadios = [...document.querySelectorAll('input[name="searchType"]')];
      typeRadios.forEach((r) => r.addEventListener('change', () => { if (r.checked) { state.searchType = r.value; state.page = 1; render(); } }));
      const ignoreOrder = document.getElementById('ignoreWordOrder');
      ignoreOrder.addEventListener('change', () => { state.ignoreWordOrder = ignoreOrder.checked; state.page = 1; render(); });

      const exactWords = document.getElementById('exactWords');
      exactWords.addEventListener('change', () => { state.exactWords = exactWords.checked; state.page = 1; render(); });

      const hideAnswers = document.getElementById('hideAnswers');
      hideAnswers.checked = state.hideAnswers;
      hideAnswers.addEventListener('change', () => {
        state.hideAnswers = hideAnswers.checked;
        saveHideAnswers(state.hideAnswers);
        render();
      });

      document.getElementById('clearFilters').addEventListener('click', () => {
        state.subjects.clear();
        state.qtypes.clear();
        state.formats.clear();
        state.levels.clear();
        state.visuals.clear();
        state.tournaments.clear();
        state.search = '';
        state.exactAnswer = '';
        state.page = 1;
        state.ignoreWordOrder = true;
        state.exactWords = false;
        exactWords.checked = false;
        state.searchType = 'all';
        typeRadios.forEach((r) => { r.checked = r.value === 'all'; });
        document.getElementById('searchBox').value = '';
        ignoreOrder.checked = true;
        tSelect.setMultiValues([]);
        if (roundSliderApi) roundSliderApi.reset();
        if (yearSliderApi) yearSliderApi.reset();
        state.yearRange = null;
        state.random = false;
        historyMode = 'push';
        render();
      });

      ui = { searchBox, typeRadios, ignoreOrder, exactWords, tSelect, firstYear, lastYear };
      applyAddress(early.typed !== null);
      doEarly();
      // Back and Forward go through the searches made.
      window.addEventListener('popstate', () => { settled = location.pathname + location.search + location.hash; applyAddress(); historyMode = 'none'; render(); });
      syncFilters();
      wired = true;
      if (early.typed !== null || early.boxes.size) render();
      else preview();
    });
    Promise.all([metaReady, SBData.load()]).then(() => {
      window.removeEventListener('sb-bank-part', preview);
      // (Anything typed or picked meanwhile is in `state` by then.)
      return (state.search && !state.exactAnswer ? SBData.searchReady(state.searchType) : Promise.resolve()).then(() => {
        ready = true;
        // A search pressed while the bank was coming in is a new entry too.
        historyMode = early.press || ['push', 'search'].includes(historyMode) ? 'push' : 'replace';
        render();
        SBData.prepareSearch();
      });
    }).catch((err) => {
      document.getElementById('resultCount').textContent = SBData.loadErrorText(err);
    });
  }

  function debounce(fn, ms) {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), ms);
    };
  }

  function syncFilters() {
    subjectItems.forEach((i) => { i._el.classList.toggle('active', state.subjects.has(i.value)); i._el.setAttribute('aria-pressed', String(state.subjects.has(i.value))); });
    MENUS.forEach(({ key, el }) => { el.value = [...state[key]][0] || ''; });
  }

  /* ----- The search in the page's address (since December 6, 2026) -----
     As on QB Reader's database, the address always holds the search on
     show, so copying it (or bookmarking it) brings back exactly that search:
       database?query=mitosis&searchType=answer&subject=bio,chem&page=2
     Only what differs from a fresh page is written:
       query                the search box (answer: the same, matching only
                            questions with that answer, as the frequency
                            lists' links do)
       searchType           question or answer (all, the default, isn't written)
       ignoreWordOrder=false, exactWords=true
       subject, qtype, format, level, visual, tournament
                            what's picked, comma separated (one value at most
                            for qtype, format, level and visual; an older
                            link's two mean all)
       minRound, maxRound, minYear, maxYear
       page                 the page of results (from 2)
       randomize=true       Random (a fresh handful each time it's opened)
     Search, Enter, Random, Clear all filters and the pager each add an
     entry to the browser's history, so Back goes to the search before;
     typing and the other filters update the address in place. The links
     from before (database?tournament=, database?answer=&subject=) are of
     this form and still work. "Hide answers" is a setting of this device
     and stays out of the address. */
  // How the next render records the address: 'push', 'search' (Enter or the
  // Search button), 'replace', 'type' (a search still being typed) or 'none'.
  let historyMode = 'replace';
  // The address before anything was typed: Enter puts it back in its place in
  // the history and adds the new search after it, so a pause while typing
  // doesn't write over the search before.
  let settled = location.pathname + location.search + location.hash;
  let applying = false;
  let ui = null;
  const LIST_PARAMS = [['subject', 'subjects'], ['qtype', 'qtypes'], ['format', 'formats'], ['level', 'levels'], ['visual', 'visuals'], ['tournament', 'tournaments']];
  function roundTop() { return parseInt(document.getElementById('roundMax').max, 10) || 1; }
  function addressQuery() {
    const out = [];
    // Readable: spaces as +, commas as they are.
    const add = (k, v) => out.push(k + '=' + encodeURIComponent(String(v)).replace(/%20/g, '+').replace(/%2C/gi, ','));
    if (state.search) add(state.exactAnswer ? 'answer' : 'query', state.search);
    if (state.searchType !== 'all') add('searchType', state.searchType);
    if (!state.ignoreWordOrder) add('ignoreWordOrder', 'false');
    if (state.exactWords) add('exactWords', 'true');
    LIST_PARAMS.forEach(([k, key]) => { if (state[key].size) add(k, [...state[key]].join(',')); });
    if (roundSliderApi) {
      const [lo, hi] = roundSliderApi.getRange();
      if (lo > 1) add('minRound', lo);
      if (hi < roundTop()) add('maxRound', hi);
    }
    if (state.yearRange) {
      if (state.yearRange[0] > ui.firstYear) add('minYear', state.yearRange[0]);
      if (state.yearRange[1] < ui.lastYear) add('maxYear', state.yearRange[1]);
    }
    if (state.random) add('randomize', 'true');
    else if (state.page > 1) add('page', state.page);
    return out.join('&');
  }
  function updateAddress() {
    const mode = historyMode;
    historyMode = 'replace';
    if (mode === 'none' || !ui) return;
    const qs = addressQuery();
    const want = location.pathname + (qs ? '?' + qs : '') + location.hash;
    const now = location.pathname + location.search + location.hash;
    try {
      if (mode === 'search' && want !== settled) {
        if (now !== settled) history.replaceState(null, '', settled);
        history.pushState(null, '', want);
      } else if (mode === 'push' && want !== now) history.pushState(null, '', want);
      else if (want !== now) history.replaceState(null, '', want);
    } catch (e) { /* the address stays */ }
    if (mode !== 'type') settled = want;
  }
  // Sets the filters and the form from the address (on opening the page,
  // and on Back or Forward).
  // `keepBox`: someone is typing in the search box already, and changing it
  // under them loses letters on an iPhone.
  function applyAddress(keepBox) {
    const url = new URLSearchParams(location.search);
    const list = (k) => (url.get(k) || '').split(',').map((x) => x.trim()).filter(Boolean);
    const int = (k) => { const n = parseInt(url.get(k), 10); return Number.isFinite(n) ? n : null; };
    const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
    const known = {
      subjects: subjectItems,
      tournaments: SBData.meta.tournaments.map((t) => ({ value: t.slug })),
    };
    MENUS.forEach(({ key, el }) => { known[key] = [...el.options]; });
    applying = true;
    try {
      LIST_PARAMS.forEach(([k, key]) => { state[key] = new Set(list(k).filter((v) => known[key].some((i) => i.value === v))); });
      MENUS.forEach(({ key }) => { if (state[key].size > 1) state[key].clear(); });
      ui.tSelect.setMultiValues([...state.tournaments]);
      const answer = url.get('answer') || '';
      state.search = answer || url.get('query') || '';
      state.exactAnswer = answer ? SBData.answerKey({ answer: { text: answer } }) : '';
      if (!keepBox && ui.searchBox.value !== state.search) ui.searchBox.value = state.search;
      state.searchType = ['question', 'answer'].includes(url.get('searchType')) ? url.get('searchType') : 'all';
      ui.typeRadios.forEach((r) => { r.checked = r.value === state.searchType; });
      state.ignoreWordOrder = url.get('ignoreWordOrder') !== 'false';
      ui.ignoreOrder.checked = state.ignoreWordOrder;
      state.exactWords = url.get('exactWords') === 'true';
      ui.exactWords.checked = state.exactWords;
      roundSliderApi.setMax(SBData.maxRoundFor(state.tournaments));
      const top = roundTop();
      const rLo = clamp(int('minRound') || 1, 1, top);
      roundSliderApi.setRange(rLo, clamp(int('maxRound') || top, rLo, top));
      const yLo = clamp(int('minYear') || ui.firstYear, ui.firstYear, ui.lastYear);
      yearSliderApi.setRange(yLo, clamp(int('maxYear') || ui.lastYear, yLo, ui.lastYear));
      state.random = url.get('randomize') === 'true';
      state.randomPick = null;
      state.page = Math.max(1, int('page') || 1);
    } finally {
      applying = false;
    }
  }

  function render() {
    if (applying) return;
    stepDone();
    syncFilters();
    if (!ready) {
      // A filter used before the bank is in: the first questions on show
      // don't follow it, so they go, and the results come with the bank.
      if (wired) {
        previewed = true;
        document.getElementById('results').replaceChildren();
        document.getElementById('resultCount').textContent = 'Loading…';
      }
      return;
    }
    if (roundSliderApi) {
      const moved = roundSliderApi.setMax(SBData.maxRoundFor(state.tournaments));
      if (moved) state.roundRange = moved;
    }
    const started = performance.now();
    const filtered = findMatches();

    let pageItems;
    let totalPages = 1;
    if (state.random) {
      const key = [state.search, state.searchType, state.ignoreWordOrder, state.exactWords, state.yearRange, [...state.subjects], [...state.qtypes], [...state.formats], [...state.levels], [...state.visuals], [...state.tournaments], state.roundRange].map(String).join('|');
      if (!state.randomPick || state.randomKey !== key) {
        state.randomPick = SBData.shuffle(filtered).slice(0, RANDOM_COUNT);
        state.randomKey = key;
      }
      pageItems = state.randomPick;
    } else {
      totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
      if (state.page > totalPages) state.page = totalPages;
      const start = (state.page - 1) * PAGE_SIZE;
      pageItems = filtered.slice(start, start + PAGE_SIZE);
    }
    showCount(pageItems.length, filtered.length, started);

    const resultsEl = document.getElementById('results');
    resultsEl.innerHTML = '';
    if (!pageItems.length) {
      resultsEl.innerHTML = '<div class="empty-state">No questions match these filters. Try widening your search.</div>';
      if (state.search && !state.exactAnswer) suggestSearch(resultsEl);
    } else {
      pageItems.forEach((q) => resultsEl.appendChild(renderCard(q)));
    }

    renderPagination(totalPages);
    updateAddress();
  }

  // "Did you mean photosynthesis?" when a search finds nothing and a word of
  // it is nowhere in the bank. Pressing it makes that search.
  function suggestSearch(resultsEl) {
    const box = resultsEl.firstElementChild;
    SBData.searchSuggestion(state.search).then((better) => {
      if (!better || !box.isConnected) return; // another search was made meanwhile
      const found = findMatches(better, '').length;
      if (!found) return;
      const line = document.createElement('p');
      line.className = 'mt-2 mb-0';
      line.id = 'didYouMean';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-link p-0 align-baseline fw-bold';
      btn.textContent = better;
      btn.addEventListener('click', () => {
        state.search = better;
        ui.searchBox.value = better;
        state.page = 1;
        historyMode = 'push';
        render();
        ui.searchBox.focus({ preventScroll: true });
      });
      line.append('Did you mean ', btn, `? (${found} result${found === 1 ? '' : 's'})`);
      box.appendChild(line);
    });
  }

  // Changes page from the pager under the results and, as on QB Reader,
  // scrolls back up to the first result (just under the result count).
  function goToPage(n) {
    state.page = n;
    historyMode = 'push';
    render();
    const top = document.getElementById('resultCount').getBoundingClientRect().top + window.scrollY - 100;
    if (window.scrollY > top) window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }

  // Bootstrap pagination: Prev, the first and last pages, a few pages
  // around the current one, Next, and a box to jump to any page.
  function renderPagination(totalPages) {
    const el = document.getElementById('pagination');
    el.innerHTML = '';
    if (totalPages <= 1) return;
    const wrap = document.createElement('div');
    wrap.className = 'd-flex flex-wrap justify-content-center align-items-center gap-2';
    const ul = document.createElement('ul');
    ul.className = 'pagination mb-0 flex-wrap';

    function item(label, page, { active = false, disabled = false, aria } = {}) {
      const li = document.createElement('li');
      li.className = 'page-item' + (active ? ' active' : '') + (disabled ? ' disabled' : '');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'page-link';
      btn.textContent = label;
      if (aria) btn.setAttribute('aria-label', aria);
      if (active) btn.setAttribute('aria-current', 'page');
      if (disabled || active) btn.disabled = true;
      else btn.addEventListener('click', () => goToPage(page));
      li.appendChild(btn);
      ul.appendChild(li);
    }

    item('«', state.page - 1, { disabled: state.page <= 1, aria: 'Previous page' });
    const pages = new Set([1, totalPages]);
    for (let n = state.page - 2; n <= state.page + 2; n++) if (n >= 1 && n <= totalPages) pages.add(n);
    let last = 0;
    [...pages].sort((x, y) => x - y).forEach((n) => {
      if (n - last > 1) item('…', 0, { disabled: true });
      item(String(n), n, { active: n === state.page });
      last = n;
    });
    item('»', state.page + 1, { disabled: state.page >= totalPages, aria: 'Next page' });
    wrap.appendChild(ul);

    const jump = document.createElement('div');
    jump.className = 'input-group input-group-sm page-jump';
    const label = document.createElement('span');
    label.className = 'input-group-text';
    label.textContent = 'Page';
    const pageInput = document.createElement('input');
    pageInput.type = 'number';
    pageInput.className = 'form-control page-jump-input';
    pageInput.min = '1';
    pageInput.max = String(totalPages);
    pageInput.value = String(state.page);
    pageInput.setAttribute('aria-label', `Page number, 1 to ${totalPages}`);
    const of = document.createElement('span');
    of.className = 'input-group-text';
    of.textContent = `of ${totalPages}`;
    function jumpToInput() {
      let n = parseInt(pageInput.value, 10);
      if (!Number.isFinite(n)) n = state.page;
      n = Math.min(totalPages, Math.max(1, n));
      if (n !== state.page) {
        goToPage(n);
      } else {
        pageInput.value = String(state.page);
      }
    }
    pageInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); jumpToInput(); pageInput.blur(); }
    });
    pageInput.addEventListener('blur', jumpToInput);
    jump.append(label, pageInput, of);
    wrap.appendChild(jump);
    el.appendChild(wrap);
  }

  function renderCard(q) {
    const card = SBData.questionCard(q, { hideAnswer: state.hideAnswers });
    // Marked only where the search looked (the question text, or the
    // answer); a phrase as a whole when word order counts.
    const where = { question: [...card.querySelectorAll('.q-text, .choices')], answer: [...card.querySelectorAll('.a-text')] }[state.searchType] || [card];
    const parts = SBData.searchParts(state.search, state.ignoreWordOrder);
    where.forEach((root) => highlightMatches(root, parts, state.exactWords));
    return card;
  }

  // Wraps every occurrence of each part of the search (a word, or a whole
  // phrase) in a <mark>, compared as the search compares them
  // (SBData.searchHits); only whole words when `exact`.
  // Works on the rendered DOM's text nodes rather than the HTML string, so
  // the <sup>/<sub> math markup and escaped characters stay intact. Buttons
  // are skipped (their labels aren't searched).
  function highlightMatches(root, parts, exact) {
    if (!parts.length) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.parentElement.closest('button')
        ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      const text = node.nodeValue;
      // Every match of every part, sorted, with overlapping ones merged
      // ("sod" and "sodium" both hitting "sodium" give one mark).
      const hits = SBData.searchHits(text, parts, exact);
      if (!hits.length) return;
      const ranges = [hits[0]];
      hits.slice(1).forEach(([start, end]) => {
        const prev = ranges[ranges.length - 1];
        if (start <= prev[1]) prev[1] = Math.max(prev[1], end);
        else ranges.push([start, end]);
      });
      const frag = document.createDocumentFragment();
      let last = 0;
      ranges.forEach(([start, end]) => {
        if (start > last) frag.appendChild(document.createTextNode(text.slice(last, start)));
        const mark = document.createElement('mark');
        mark.className = 'search-hit';
        mark.textContent = text.slice(start, end);
        frag.appendChild(mark);
        last = end;
      });
      if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
      node.parentNode.replaceChild(frag, node);
    });
  }



  init();
})();
