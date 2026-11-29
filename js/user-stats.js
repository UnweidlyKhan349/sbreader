// Shared by stats.html and graphs.html, as on QB Reader's user stats pages:
// the account's answers and the filter form above the tables and charts
// (tournaments, a range of rounds, tossups / bonuses, multiplayer /
// singleplayer, start and end date). Until November 29, 2026 the form had a
// level menu and a set name box instead of the tournaments and rounds. Tossups and bonuses are on one page, since Science Bowl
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
  let roundSlider = null;
  let roundTop = 1; // the slider's highest round
  let rounds = null; // [lo, hi], or null for every round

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
      rounds: rounds || undefined,
      roundsAll: !rounds,
      mp: $('include-multiplayer').checked,
      solo: $('include-singleplayer').checked,
      start: $('start-date').value,
      end: $('end-date').value,
    };
  }
  function apply() {
    if (all && onData) onData(core.filterAnswers(all, filters()), all);
  }

  // The round slider's top is the highest round of the tournaments picked
  // (of every tournament when none is), as in the Database.
  function syncRoundMax() {
    if (!roundSlider) return;
    const slugs = new Set((SBData.meta.tournaments || []).filter((t) => pickedTournaments().includes(t.name)).map((t) => t.slug));
    roundTop = SBData.maxRoundFor(slugs);
    const moved = roundSlider.setMax(roundTop);
    if (moved) rounds = moved[0] === 1 && moved[1] === roundTop ? null : moved;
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
      // Each answer's round, from its question: only the tournaments you
      // have answers in are downloaded. (Until they arrive, and for a
      // question no longer in the bank, the round isn't known: such an
      // answer counts while the slider spans every round.)
      const ids = [...new Set(rows.map((r) => r.question_id).filter((x) => x != null))];
      if (ids.length) {
        SBData.loadIds(ids).then(() => SBData.loadAliases()).then((aliases) => {
          all.forEach((r) => {
            const q = SBData.byId && (SBData.byId.get(r.question_id) || SBData.byId.get((aliases || {})[r.question_id]));
            if (q && typeof q.round === 'number') r.round = q.round;
          });
          syncRoundMax();
          apply();
        }).catch(() => {});
      }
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
    $('tournaments').addEventListener('change', () => { syncRoundMax(); apply(); });
    SBData.loadMeta().then(() => {
      roundTop = SBData.maxRoundFor(null);
      roundSlider = SBData.wireRoundRangeSlider({
        minInput: $('roundMin'), maxInput: $('roundMax'), fillEl: $('roundSliderFill'), labelEl: $('roundRangeLabel'),
        maxRound: roundTop,
        onChange: (lo, hi) => { rounds = lo === 1 && hi === roundTop ? null : [lo, hi]; apply(); },
      });
    }).catch(() => {});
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
