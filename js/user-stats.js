// Shared by stats.html and graphs.html, as on QB Reader's user stats pages:
// the account's answers and the filter form above the tables and charts
// (tournaments, tossups / bonuses, multiplayer / singleplayer, start and end
// date). Until November 29, 2026 the form had a level menu and a set name
// box instead of the tournaments; it had a round slider from then until
// December 1, 2026. Tossups and bonuses are on one page, since Science Bowl
// scores them alike here; the two switches show either alone. (An old
// link's ?type=bonus or ?type=tossup opens with just that type on.)
//
//   SBUserStats.init(onData)    onData(rows, all) runs with the filtered
//                               answers (and all of them) once they've
//                               loaded and on every filter change
(function () {
  const $ = (id) => document.getElementById(id);
  const core = window.SBAccountCore;
  const preset = new URLSearchParams(location.search).get('type');
  const page = /graphs/.test(location.pathname) ? 'graphs' : 'stats';
  let all = null; // every answer, normalized
  let onData = null;

  // The links across the top: this page's is the active one.
  function markNav() {
    document.querySelectorAll('#userNav a').forEach((a) => {
      const on = a.dataset.page === page;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page');
    });
  }

  function pickedTournaments() {
    const t = $('tournaments');
    return t.getMultiValues ? t.getMultiValues() : [];
  }
  function filters() {
    return {
      tossups: $('include-tossups').checked,
      bonuses: $('include-bonuses').checked,
      tournaments: pickedTournaments(),
      mp: $('include-multiplayer').checked,
      solo: $('include-singleplayer').checked,
      start: $('start-date').value,
      end: $('end-date').value,
    };
  }
  function apply() {
    if (all && onData) onData(core.filterAnswers(all, filters()), all);
  }

  async function load(user) {
    $('statsLoading').hidden = true;
    if (!SBAccount.enabled || !user) {
      $('statsLoggedOut').hidden = false;
      $('statsBody').hidden = true;
      if (!SBAccount.enabled) $('statsLoggedOut').innerHTML = '<p class="lead">Your stats</p><p>Accounts aren\'t switched on for this copy of SB Reader.</p>';
      return;
    }
    $('statsLoggedOut').hidden = true;
    $('statsBody').hidden = false;
    try {
      const [rows, meta] = await Promise.all([SBAccount.fetchAnswers(), SBData.loadMeta().catch(() => null)]);
      const tournaments = (meta && meta.tournaments) || [];
      // A question's level is its tournament's.
      const levelOf = new Map(tournaments.map((t) => [t.name, t.level || 'hs']));
      // The tournaments you have answers in, A-Z, for the picker.
      const answered = new Set(rows.map((r) => r.tournament).filter(Boolean));
      const sel = $('tournaments');
      sel.innerHTML = '';
      tournaments.filter((t) => answered.has(t.name)).forEach((t) => { const o = document.createElement('option'); o.value = t.name; o.textContent = t.name; sel.appendChild(o); });
      if (sel.refreshCustomDropdown) sel.refreshCustomDropdown();
      all = rows.map((r) => core.normalizeAnswer({ ...r, level: levelOf.get(r.tournament) || null }));
      $('statsError').hidden = true;
      apply();
    } catch (err) {
      $('statsError').textContent = 'Could not load your stats: ' + SBAccount.friendlyError(err);
      $('statsError').hidden = false;
    }
  }

  function init(fn) {
    onData = fn;
    markNav();
    if (preset === 'bonus') $('include-tossups').checked = false;
    if (preset === 'tossup') $('include-bonuses').checked = false;
    SBData.enhanceMultiSelect($('tournaments'), { noun: 'tournament' });
    $('form').addEventListener('submit', (e) => { e.preventDefault(); apply(); });
    $('tournaments').addEventListener('change', apply);
    ['include-tossups', 'include-bonuses', 'include-multiplayer', 'include-singleplayer', 'start-date', 'end-date'].forEach((id) => $(id).addEventListener('change', apply));
    let shownFor;
    const show = (u) => {
      const id = u ? u.id : null;
      if (shownFor === id) return;
      shownFor = id;
      load(u);
    };
    SBAccount.onChange(show);
    SBAccount.ready.then(() => show(SBAccount.user()));
  }

  // Hands the browser a file to save.
  function download(name, text, mime) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: (mime || 'text/plain') + ';charset=utf-8' }));
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  window.SBUserStats = { init, apply, markNav, download, all: () => all || [] };
})();
