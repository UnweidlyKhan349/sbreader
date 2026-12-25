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
    includeUnlabeled: true,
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

  const { QTYPE_LABELS, FORMAT_LABELS, escapeHtml } = SBData;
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

  let subjectItems, qtypeItems, formatItems, levelItems, visualItems, roundSliderApi, yearSliderApi;
  // Set once the whole bank is in and the filters are wired: until then the
  // sliders' setup doesn't filter the bank (once per slider) for nothing.
  let ready = false;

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

  // What is typed, ticked or pressed before the bank is in is kept, and done
  // once it is: on a slow phone a search made while the page said "Loading…"
  // was forgotten, and every question was listed instead.
  const early = { boxes: new Map(), typed: null, press: '' };
  function keepEarly() {
    const box = document.getElementById('searchBox');
    const stop = new AbortController();
    const on = (el, type, fn) => el.addEventListener(type, fn, { signal: stop.signal });
    const waiting = () => {
      if (!previewed) return;
      document.getElementById('results').replaceChildren(); // (they aren't what was asked for)
      document.getElementById('resultCount').textContent = 'Loading…';
    };
    const asked = (press) => { early.typed = box.value; if (press) early.press = press; waiting(); previewed = true; };
    on(box, 'input', () => asked(''));
    on(box, 'keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); asked('search'); } });
    on(document.getElementById('searchBtn'), 'click', () => asked('search'));
    on(document.getElementById('randomBtn'), 'click', () => asked('random'));
    [...document.querySelectorAll('input[name="searchType"]'), ...['ignoreWordOrder', 'exactWords', 'hideAnswers', 'includeUnlabeledRounds'].map((id) => document.getElementById(id))]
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

  function init() {
    const wired = keepEarly();
    SBData.loadMeta().then(preview).catch(() => {});
    window.addEventListener('sb-bank-part', preview);
    SBData.load().then(() => {
      window.removeEventListener('sb-bank-part', preview);
      wired();
      subjectItems = SBData.meta.subjects.map((s) => ({ value: s.key, label: s.label, subjectAttr: s.key }));
      buildChips(document.getElementById('subjectChips'), subjectItems, 'subjects', (i) => i.label);

      qtypeItems = SBData.meta.qtypes.map((q) => ({ value: q, label: QTYPE_LABELS[q] || q }));
      buildChips(document.getElementById('qtypeChips'), qtypeItems, 'qtypes', (i) => i.label);

      formatItems = SBData.meta.formats.map((f) => ({ value: f, label: FORMAT_LABELS[f] || f }));
      buildChips(document.getElementById('formatChips'), formatItems, 'formats', (i) => i.label);

      levelItems = SBData.meta.levels.map((l) => ({ value: l, label: SBData.LEVEL_LABELS[l] || l }));
      buildChips(document.getElementById('levelChips'), levelItems, 'levels', (i) => i.label);

      visualItems = SBData.VISUAL_KEYS.map((v) => ({ value: v, label: SBData.VISUAL_LABELS[v] }));
      buildChips(document.getElementById('visualChips'), visualItems, 'visuals', (i) => i.label);

      // Wired after subject/qtype/format items exist: wireRoundRangeSlider fires
      // onChange -> render() -> syncChipVisuals() synchronously on setup, which
      // reads every chip group's items.
      const maxRound = Math.max(1, ...(SBData.meta.rounds && SBData.meta.rounds.length ? SBData.meta.rounds : [1]));
      roundSliderApi = SBData.wireRoundRangeSlider({
        minInput: document.getElementById('roundMin'),
        maxInput: document.getElementById('roundMax'),
        fillEl: document.getElementById('roundSliderFill'),
        labelEl: document.getElementById('roundRangeLabel'),
        maxRound,
        onChange: (lo, hi) => { state.roundRange = [lo, hi]; state.page = 1; render(); },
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
        label: (lo, hi) => (lo === hi ? `Year ${lo}` : `Years ${lo}-${hi}`),
        onChange: (lo, hi) => { state.yearRange = lo === firstYear && hi === lastYear ? null : [lo, hi]; state.page = 1; render(); },
      });
      document.getElementById('includeUnlabeledRounds').addEventListener('change', (e) => {
        state.includeUnlabeled = e.target.checked;
        state.page = 1;
        render();
      });

      const tSelect = document.getElementById('tournamentSelect');
      SBData.meta.tournaments.forEach((t) => {
        const opt = document.createElement('option');
        opt.value = t.slug;
        opt.textContent = `${t.name} (${t.count})`;
        tSelect.appendChild(opt);
      });
      tSelect.addEventListener('change', () => {
        state.tournaments = new Set(tSelect.getMultiValues());
        state.page = 1;
        render();
      });
      SBData.enhanceMultiSelect(tSelect);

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
        document.getElementById('includeUnlabeledRounds').checked = true;
        state.includeUnlabeled = true;
        state.random = false;
        historyMode = 'push';
        render();
      });

      ui = { searchBox, typeRadios, ignoreOrder, exactWords, tSelect, includeUnlabeled: document.getElementById('includeUnlabeledRounds'), firstYear, lastYear };
      applyAddress(early.typed !== null);
      doEarly();
      // Back and Forward go through the searches made.
      window.addEventListener('popstate', () => { settled = location.pathname + location.search + location.hash; applyAddress(); historyMode = 'none'; render(); });

      // (Anything typed or picked meanwhile is in `state` by then.)
      return (state.search && !state.exactAnswer ? SBData.searchReady(state.searchType) : Promise.resolve()).then(() => {
        ready = true;
        historyMode = early.press ? 'push' : 'replace';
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

  function syncChipVisuals() {
    [
      [subjectItems, state.subjects],
      [qtypeItems, state.qtypes],
      [formatItems, state.formats],
      [levelItems, state.levels],
      [visualItems, state.visuals],
    ].forEach(([items, set]) => {
      items.forEach((i) => { i._el.classList.toggle('active', set.has(i.value)); i._el.setAttribute('aria-pressed', String(set.has(i.value))); });
    });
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
                            the picked chips and tournaments, comma separated
       minRound, maxRound, includeUnlabeled=false, minYear, maxYear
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
    if (!state.includeUnlabeled) add('includeUnlabeled', 'false');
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
      subjects: subjectItems, qtypes: qtypeItems, formats: formatItems, levels: levelItems, visuals: visualItems,
      tournaments: SBData.meta.tournaments.map((t) => ({ value: t.slug })),
    };
    applying = true;
    try {
      LIST_PARAMS.forEach(([k, key]) => { state[key] = new Set(list(k).filter((v) => known[key].some((i) => i.value === v))); });
      ui.tSelect.setMultiValues([...state.tournaments]);
      const answer = url.get('answer') || '';
      state.search = answer || url.get('query') || '';
      state.exactAnswer = answer ? SBData.answerKey({ answer: { text: answer } }) : '';
      if (!keepBox) ui.searchBox.value = state.search;
      state.searchType = ['question', 'answer'].includes(url.get('searchType')) ? url.get('searchType') : 'all';
      ui.typeRadios.forEach((r) => { r.checked = r.value === state.searchType; });
      state.ignoreWordOrder = url.get('ignoreWordOrder') !== 'false';
      ui.ignoreOrder.checked = state.ignoreWordOrder;
      state.exactWords = url.get('exactWords') === 'true';
      ui.exactWords.checked = state.exactWords;
      state.includeUnlabeled = url.get('includeUnlabeled') !== 'false';
      ui.includeUnlabeled.checked = state.includeUnlabeled;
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
    if (!ready || applying) return;
    syncChipVisuals();
    if (roundSliderApi) {
      const moved = roundSliderApi.setMax(SBData.maxRoundFor(state.tournaments));
      if (moved) state.roundRange = moved;
    }
    const started = performance.now();
    // With no tournament picked, newest tournaments come first; picking
    // tournaments lists them A-Z, as in the picker.
    const filtered = SBData.sortByPacketOrder(SBData.filterQuestions({
      subjects: state.subjects,
      roundRange: state.roundRange,
      includeUnlabeled: state.includeUnlabeled,
      qtypes: state.qtypes,
      formats: state.formats,
      levels: state.levels,
      visuals: state.visuals,
      tournaments: state.tournaments,
      yearRange: state.yearRange,
      search: state.exactAnswer ? '' : state.search,
      searchType: state.searchType,
      ignoreWordOrder: state.ignoreWordOrder,
      exactWords: state.exactWords,
    }).filter((q) => !state.exactAnswer || SBData.answerKeyMatches(SBData.answerKey(q), state.exactAnswer)), { recent: state.tournaments.size === 0 });

    let pageItems;
    let totalPages = 1;
    if (state.random) {
      const key = [state.search, state.searchType, state.ignoreWordOrder, state.exactWords, state.yearRange, [...state.subjects], [...state.qtypes], [...state.formats], [...state.levels], [...state.visuals], [...state.tournaments], state.roundRange, state.includeUnlabeled].map(String).join('|');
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
    // As on QB Reader: "Showing 25 of 2111 results (1.59 seconds)".
    const seconds = ((performance.now() - started) / 1000).toFixed(2);
    document.getElementById('resultCount').textContent = `Showing ${pageItems.length} of ${filtered.length} results (${seconds} seconds)${SBData.missingText()}`;

    const resultsEl = document.getElementById('results');
    resultsEl.innerHTML = '';
    if (!pageItems.length) {
      resultsEl.innerHTML = '<div class="empty-state">No questions match these filters. Try widening your search.</div>';
    } else {
      pageItems.forEach((q) => resultsEl.appendChild(renderCard(q)));
    }

    renderPagination(totalPages);
    updateAddress();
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
    const terms = state.ignoreWordOrder ? SBData.searchWords(state.search) : [SBData.searchPhrase(state.search)].filter(Boolean);
    where.forEach((root) => highlightMatches(root, terms, state.exactWords));
    return card;
  }

  // Wraps every occurrence of each search term (a word, or the whole
  // phrase) in a <mark>, compared as the search compares them (SBData.searchFold:
  // no case, accents or curly quotes); only whole words when `exact`.
  // Works on the rendered DOM's text nodes rather than the HTML string, so
  // the <sup>/<sub> math markup and escaped characters stay intact. Buttons
  // are skipped (their labels aren't searched).
  function highlightMatches(root, words, exact) {
    if (!words.length) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.parentElement.closest('button')
        ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      const text = node.nodeValue;
      const lower = SBData.searchFold(text);
      // Every match of every word, sorted, with overlapping ones merged
      // ("sod" and "sodium" both hitting "sodium" give one mark).
      const hits = [];
      words.forEach((w) => {
        const next = exact ? (from) => SBData.wholeWordIndex(lower, w, from) : (from) => lower.indexOf(w, from);
        for (let idx = next(0); idx !== -1; idx = next(idx + 1)) hits.push([idx, idx + w.length]);
      });
      if (!hits.length) return;
      hits.sort((a, b) => a[0] - b[0]);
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
