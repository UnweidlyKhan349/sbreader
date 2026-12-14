// stars.html: your starred questions, tossups and bonuses together, as QB
// Reader's starred pages: a card per question with its star (click to
// unstar), 20 to a page, Clear Starred Questions behind a confirmation, and
// the list as a TXT, CSV or JSON file. Stars live in this browser and, when
// you're logged in, in your account (js/account.js keeps the two in step),
// so the page works logged out too.
(function () {
  const $ = (id) => document.getElementById(id);
  const typeOf = (q) => (q.qtype === 'bonus' ? 'bonus' : 'tossup');
  const PAGE_SIZE = 20;
  let questions = [];
  let page = 1;

  function renderPagination(totalPages) {
    const el = $('question-pagination');
    el.innerHTML = '';
    if (totalPages <= 1) return;
    const ul = document.createElement('ul');
    ul.className = 'pagination justify-content-center flex-wrap mb-0';
    const item = (label, to, { active = false, disabled = false, aria } = {}) => {
      const li = document.createElement('li');
      li.className = 'page-item' + (active ? ' active' : '') + (disabled ? ' disabled' : '');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'page-link';
      btn.textContent = label;
      if (aria) btn.setAttribute('aria-label', aria);
      if (active) btn.setAttribute('aria-current', 'page');
      if (disabled || active) btn.disabled = true;
      else btn.addEventListener('click', () => { render(to); $('question-list').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
      li.appendChild(btn);
      ul.appendChild(li);
    };
    item('«', page - 1, { disabled: page <= 1, aria: 'Previous page' });
    const pages = new Set([1, totalPages]);
    for (let n = page - 2; n <= page + 2; n++) if (n >= 1 && n <= totalPages) pages.add(n);
    let last = 0;
    [...pages].sort((x, y) => x - y).forEach((n) => {
      if (n - last > 1) item('…', 0, { disabled: true });
      item(String(n), n, { active: n === page });
      last = n;
    });
    item('»', page + 1, { disabled: page >= totalPages, aria: 'Next page' });
    el.appendChild(ul);
  }

  function render(to) {
    const totalPages = Math.max(1, Math.ceil(questions.length / PAGE_SIZE));
    page = Math.min(Math.max(1, to || 1), totalPages);
    const list = $('question-list');
    list.innerHTML = '';
    const count = $('starred-count');
    count.hidden = !questions.length;
    count.textContent = `${questions.length.toLocaleString()} starred question${questions.length === 1 ? '' : 's'}`;
    $('clear-starred').disabled = !questions.length;
    if (!questions.length) {
      list.innerHTML = '<p class="text-body-secondary">You have no starred questions.</p>';
    }
    // As on QB Reader, an unstarred question stays on the page (its star
    // empty, so a slip can be undone) until the page is loaded again.
    questions.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).forEach((q) => list.appendChild(SBData.questionCard(q)));
    renderPagination(totalPages);
  }

  // The starred questions, in packet order, newest sets first.
  async function load() {
    const ids = [...SBData.bookmarks.getAll()];
    try {
      if (ids.length) await SBData.loadIds(ids); else await SBData.loadMeta();
    } catch (e) {
      $('question-list').innerHTML = `<p class="text-body-secondary">${SBData.escapeHtml(SBData.loadErrorText(e))}</p>`;
      return;
    }
    const aliases = SBData.idAliases || {};
    const seen = new Set();
    questions = [];
    ids.forEach((id) => {
      const q = ids.length ? (SBData.byId.get(id) || SBData.byId.get(aliases[id])) : null;
      if (!q || seen.has(q.id)) return;
      seen.add(q.id);
      questions.push(q);
    });
    if (questions.length) questions = SBData.sortByPacketOrder(questions, { recent: true }) || questions;
    render(page);
  }

  /* ---------------- Clear ---------------- */
  $('clear-starred').addEventListener('click', () => SBSite.showModal($('clear-starred-modal')));
  $('confirm').addEventListener('click', () => {
    // One at a time, so each removal reaches the account too. Every stored
    // star goes, including ones on questions since removed from the bank,
    // which have no card here and would otherwise stay forever.
    SBData.bookmarks.getAll().forEach((id) => SBData.bookmarks.remove(id));
    SBSite.hideModal($('clear-starred-modal'));
    questions = [];
    render(1);
  });

  /* ---------------- Downloads ---------------- */
  // The page's TXT, CSV and JSON downloads were removed on December 13, 2026.
  load();
  // An account's stars arriving at login.
  window.addEventListener('sb-bookmarks-synced', load);
})();
