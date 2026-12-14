// Shared by stats.html and graphs.html, as on QB Reader's user stats pages:
// the account's answers and the filter form above the tables and charts
// (tossups / bonuses, multiplayer / singleplayer). Until November 29, 2026
// the form had a level menu and a set name box; then a tournaments picker
// (with a round slider until December 1), and start and end dates, both
// removed on December 13, 2026.
//
// Each answer is saved with its question's subject, set, type and format as
// they were then. Once the answers are in, the tournament files holding
// their questions are loaded and those fields are taken from the bank as it
// is now (December 13, 2026), so a question moved to another subject or a
// renamed set counts where it is today, and the tables are drawn again. Tossups and bonuses are on one page, since Science Bowl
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

  function filters() {
    return {
      tossups: $('include-tossups').checked,
      bonuses: $('include-bonuses').checked,
      mp: $('include-multiplayer').checked,
      solo: $('include-singleplayer').checked,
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
      all = rows.map((r) => core.normalizeAnswer({ ...r, level: levelOf.get(r.tournament) || null }));
      $('statsError').hidden = true;
      apply();
      syncWithBank(rows, levelOf);
    } catch (err) {
      $('statsError').textContent = 'Could not load your stats: ' + SBAccount.friendlyError(err);
      $('statsError').hidden = false;
    }
  }

  // The answers' subject, set, type and format from the bank as it is now.
  async function syncWithBank(rows, levelOf) {
    if (!rows.length || !SBData.loadIds) return;
    try { await SBData.loadIds(rows.map((r) => r.question_id)); } catch (e) { return; }
    const aliases = SBData.idAliases || {};
    const byId = SBData.byId || new Map();
    all = rows.map((r) => {
      const q = byId.get(r.question_id) || byId.get(aliases[r.question_id]);
      const now = q ? { subject: q.subject, tournament: q.tournament, qtype: q.qtype, format: q.format } : {};
      const t = now.tournament || r.tournament;
      return core.normalizeAnswer({ ...r, ...now, level: levelOf.get(t) || null });
    });
    apply();
  }

  function init(fn) {
    onData = fn;
    markNav();
    if (preset === 'bonus') $('include-tossups').checked = false;
    if (preset === 'tossup') $('include-bonuses').checked = false;
    $('form').addEventListener('submit', (e) => { e.preventDefault(); apply(); });
    ['include-tossups', 'include-bonuses', 'include-multiplayer', 'include-singleplayer'].forEach((id) => $(id).addEventListener('change', apply));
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
