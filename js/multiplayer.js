(function () {
  const { QTYPE_LABELS, FORMAT_LABELS, escapeHtml } = SBData;
  const labelFor = SBData.subjectLabel;
  const TOSSUP_BUZZ_MS = 4000;
  const BONUS_BUZZ_MS = 20000;
  const ANSWER_MS = 10000;
  // Once someone has buzzed on a question, the time left to buzz after it
  // has been read through is never under this: a wrong answer given in the
  // last second still leaves the others time to buzz.
  const AFTER_BUZZ_MS = 5000;
  // Fair buzzing (December 16, 2026): a buzz is judged by when it was
  // pressed, not when it reached whoever runs the game. The question reaches
  // a player half a round trip late and their buzz takes the other half to
  // come back, so it was pressed about one round trip (their ping) before it
  // arrived; whoever runs the game has none. Their own buzz used to win
  // every close race. At most this much is allowed for, so a player who
  // made their connection look slower would gain no more than this.
  const MAX_BUZZ_LAG_MS = 350;
  const LETTERS = ['W', 'X', 'Y', 'Z'];
  const TYPING_THROTTLE_MS = 150;
  // Chat and events a newcomer gets on joining (with every finished question).
  const CHAT_HISTORY = 200;

  // Snapshot of whatever filters actually produced the room's current queue -
  // kept in sync on room creation and whenever the in-game settings panel is
  // applied, and used to seed that panel each time it's reopened.
  let activeFilterState = null;
  // "Connecting to …" while a room is being entered (showConnecting).
  let connectingText = '';

  // publicLobby: the built-in public room (from SBMpRules.publicLobbies)
  // this is, or null. roomName: the room's name (multiplayer.html?room=).
  // roomId: the room's peer ID. pid: this browser's player ID (see myPid).
  const myState = { role: null, myId: null, myName: '', rate: 50, publicLobby: null, roomName: '', roomId: null, pid: '', listed: false };
  // The lobby's room list is asked for at once, before anything else loads
  // (a link straight into a room skips it).
  const linkedToRoom = /[?&](room|lobby)=/.test(location.search);
  if (!linkedToRoom && window.SBRooms) SBRooms.list();
  // The question bank (SBData.load, started from <head>) is only needed to
  // pick questions, so entering a room doesn't wait for it; whoever runs the
  // game waits for it before the first question.
  function bankLoaded() { return !!SBData.questions; }

  // The last name used on this device, prefilled into the name boxes and
  // used when joining straight from an invite link.
  const NAME_KEY = 'sb_mp_name';
  function savedName() {
    try { return (localStorage.getItem(NAME_KEY) || '').slice(0, SBMpRules.LIMITS.name); } catch (e) { return ''; }
  }
  function saveName(name) {
    try { localStorage.setItem(NAME_KEY, name); } catch (e) { /* storage blocked */ }
  }
  // Random names, as QB Reader gives, from the Science Bowl word bank
  // (js/names.js): for a new room ("okazaki-tholins") and for a first-time
  // player ("Okazaki Tholins").
  function myName() {
    const saved = savedName();
    if (saved) return saved;
    const name = SBNames.playerName();
    saveName(name);
    return name;
  }

  // This browser's player ID, sent with every join so a player who drops out
  // and comes back (or follows the room to a new host) keeps their score.
  const PID_KEY = 'sb_mp_pid';
  function randomPid() {
    const bytes = new Uint8Array(12);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  function myPid() {
    let pid = '';
    try { pid = localStorage.getItem(PID_KEY) || ''; } catch (e) { /* storage blocked */ }
    if (SBMpRules.cleanPid(pid)) return pid;
    pid = randomPid();
    try { localStorage.setItem(PID_KEY, pid); } catch (e) { /* this visit only */ }
    return pid;
  }

  /* ================= LOBBY ================= */
  // Filter toggles (the room settings in the sidebar use these).
  // The questions for a set of room settings, in reading order: every
  // question matching the filters, shuffled, so each is a random pick from
  // all that match (until December 20, 2026 the subjects were dealt in turn).
  // pool: part of the bank (what has arrived so far) instead of all of it.
  function queueFor(values, pool) {
    return SBData.shuffle(SBData.filterQuestions({
      pool,
      subjects: values.subjects,
      roundRange: values.roundRange,
      yearRange: values.yearRange,
      tournaments: values.tournaments,
    }));
  }
  // A new room's settings: every subject, random questions, timer on.
  function defaultFilters(isPublic) {
    return {
      mode: 'random', setName: '', packetNumbers: '', rebuzz: false, skip: true, timer: true, isPublic: isPublic !== false, locked: false,
      subjects: new Set(SBData.meta.subjects.map((x) => x.key)), qtypes: new Set(), formats: new Set(), levels: new Set(), visuals: new Set(),
      tournaments: new Set(), roundRange: null, yearRange: null,
    };
  }

  /* ================= LOBBY PAGE ================= */
  // As on QB Reader: a room name (a random one as the placeholder) and Go,
  // which joins that room or opens it; "Make room private" keeps a new room
  // off the list. Below, the built-in rooms and the public rooms, each with
  // "N players - M online".
  function initLobby() {
    const input = document.getElementById('newRoomName');
    input.placeholder = SBNames.roomName();
    document.getElementById('roomForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = SBMpRules.cleanRoomName(input.value) || input.placeholder;
      const params = new URLSearchParams({ room: name });
      if (document.getElementById('privateRoomCheckbox').checked) params.set('private', 'true');
      goToRoom(`${location.pathname}?${params}`);
    });
    // A room in the lists opens on this page, without loading it again (the
    // connection and the questions already on their way carry over). A
    // middle click or ctrl-click still opens a new tab.
    ['permanentRoomList', 'roomList'].forEach((id) => document.getElementById(id).addEventListener('click', (e) => {
      const a = e.target.closest('a[href]');
      if (!a || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      goToRoom(a.href);
    }));
    // Back (or forward) from a room: the page as that address has it.
    // From a room, this player is marked as gone from the room list first,
    // so the lobby that loads doesn't count them as still playing.
    window.addEventListener('popstate', () => {
      if (!myState.role) { location.reload(); return; }
      leaveRoomList();
      within(leftRoomList || Promise.resolve(), 1500, null).then(() => location.reload());
    });
    document.getElementById('emptyRoomCheckbox').addEventListener('change', (e) => {
      document.querySelectorAll('#roomList .empty-room').forEach((li) => li.classList.toggle('d-none', !e.target.checked));
      showNoRooms();
    });
  }

  function goToRoom(href) {
    if (joining || myState.role) return;
    // Offline nothing can be joined: the dialog again, instead of a room
    // that only answers "Disconnected from server" (December 14, 2026).
    if (typeof navigator !== 'undefined' && navigator.onLine === false) { SBSite.alert('Disconnected from server'); return; }
    try { history.pushState(null, '', href); } catch (e) { location.href = href; return; }
    if (!joinFromLink()) location.reload();
  }

  function roomItem(href, label, players, online, labelIsName) {
    const li = document.createElement('li');
    li.className = 'list-group-item';
    const a = document.createElement('a');
    a.href = href;
    a.textContent = label;
    if (labelIsName) a.classList.add('room-link');
    li.appendChild(a);
    const counts = players == null
      ? (online == null ? '' : ` - ${online} online`)
      : ` - ${players} player${players === 1 ? '' : 's'} - ${online} online`;
    li.appendChild(document.createTextNode(counts));
    return li;
  }

  // "No public rooms." when none is showing (empty rooms are hidden unless
  // "Show empty rooms" is ticked).
  function showNoRooms() {
    const none = document.querySelector('#roomList .no-rooms');
    if (!none) return;
    const shown = [...document.querySelectorAll('#roomList li:not(.no-rooms)')].some((li) => !li.classList.contains('d-none'));
    none.classList.toggle('d-none', shown);
  }

  // A promise that gives up after `ms` with `fallback`, so a slow room list
  // or roster never holds up the lobby or entering a room.
  function within(promise, ms, fallback) {
    return Promise.race([promise.catch(() => fallback), new Promise((r) => setTimeout(() => r(fallback), ms))]);
  }

  // The built-in rooms are drawn at once, without counts, then the current
  // list (usually within half a second) fills in the counts and the named
  // rooms. No list remembered from an earlier visit is shown: its counts
  // would be out of date. While the lobby shows, the list is asked for again
  // every 15 seconds and whenever the tab comes back into view, so "N active
  // players in M active rooms" stays right.
  const ROOM_LIST_REFRESH_MS = 15 * 1000;
  let roomListTimer = null;
  let roomListBusy = false;
  let roomListAgain = false;
  // Live updates: a player coming into a listed room or leaving it, or a
  // room made public or private, says so on the room list's live channel
  // (SBRooms.watch), and the lobby asks for the list again a moment later
  // (once for a burst of changes). The 15-second asking stays, for what
  // nobody announces: a player whose tab closed without saying goodbye
  // stops counting as online 90 seconds after their last heartbeat.
  const LIVE_REFRESH_DELAY_MS = 700;
  let stopLobbyWatch = null;
  let liveRefreshTimer = null;
  function watchLobby() {
    if (stopLobbyWatch || !SBRooms.watch) return;
    stopLobbyWatch = SBRooms.watch(() => {
      if (liveRefreshTimer) return;
      liveRefreshTimer = setTimeout(() => {
        liveRefreshTimer = null;
        if (lobbyShowing() && document.visibilityState === 'visible') renderRoomLists(true);
      }, LIVE_REFRESH_DELAY_MS);
    });
  }
  // Into a room: the lobby's channel closes (the room hears nothing from it).
  function unwatchLobby() {
    if (stopLobbyWatch) { stopLobbyWatch(); stopLobbyWatch = null; }
    clearTimeout(liveRefreshTimer);
    liveRefreshTimer = null;
  }
  function lobbyShowing() {
    return !myState.role && !joining && document.getElementById('lobbyScreen').style.display !== 'none';
  }
  async function renderRoomLists(again) {
    // Offline, nothing can be counted or joined: the built-in rooms without
    // counts, and a line saying so, until the connection is back.
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      paintRoomLists(null, null);
      document.getElementById('activeSummary').textContent = "You're offline. Multiplayer needs an internet connection.";
      return;
    }
    // Asked again while a request is out: once more when it's back, so a
    // change announced meanwhile isn't missed.
    if (roomListBusy) { if (again) roomListAgain = true; return; }
    roomListBusy = true;
    watchLobby();
    try {
      if (!again) paintRoomLists(null, null);
      const reg = await within(SBRooms.list({ fresh: !!again }), 6000, null);
      let probe = null;
      if (!reg) {
        // No room list: count the built-in rooms by asking each one.
        probe = await SBPeer.probeRooms(lobbyList.map((l) => l.peerId)).catch(() => new Map());
      }
      // An answer that comes back after the connection dropped mustn't cover
      // the offline line (it said "0 active players" until December 14, 2026).
      if (lobbyShowing() && navigator.onLine !== false) paintRoomLists(reg, probe);
    } finally {
      roomListBusy = false;
    }
    if (roomListAgain) {
      roomListAgain = false;
      if (lobbyShowing()) { renderRoomLists(true); return; }
    }
    if (!roomListTimer) {
      roomListTimer = setInterval(() => {
        if (lobbyShowing() && document.visibilityState === 'visible') renderRoomLists(true);
      }, ROOM_LIST_REFRESH_MS);
      const now = () => { if (lobbyShowing() && document.visibilityState === 'visible') renderRoomLists(true); };
      document.addEventListener('visibilitychange', now);
      // Back to this page from another site (the browser kept it as it was).
      window.addEventListener('pageshow', (e) => { if (e.persisted) now(); });
    }
  }

  // Going offline in the lobby brings up the same "Disconnected from server"
  // dialog a room shows (December 13, 2026); coming back closes it.
  const LOBBY_OFFLINE_TEXT = 'Disconnected from server';
  window.addEventListener('online', () => {
    if (!lobbyShowing()) return;
    const el = document.getElementById('alert-modal');
    const text = document.getElementById('alert-modal-text');
    if (el && el.classList.contains('show') && text && text.textContent === LOBBY_OFFLINE_TEXT) SBSite.hideModal(el);
    renderRoomLists(true);
  });
  window.addEventListener('offline', () => {
    if (!lobbyShowing()) return;
    renderRoomLists(true);
    SBSite.alert(LOBBY_OFFLINE_TEXT);
  });

  // reg: SBRooms.list()'s answer; probe: the built-in rooms' counts asked
  // directly. Neither yet: the built-in rooms, without counts.
  function paintRoomLists(reg, probe) {
    const permanent = document.getElementById('permanentRoomList');
    const list = document.getElementById('roomList');
    const counted = !!(reg || probe);
    const byName = new Map((reg ? reg.rooms : []).map((r) => [r.name, r]));
    permanent.innerHTML = '';
    lobbyList.forEach((lobby) => {
      const href = `${location.pathname}?room=${encodeURIComponent(SBMpRules.lobbySlug(lobby))}`;
      if (!counted) { permanent.appendChild(roomItem(href, lobbyLabel(lobby), null, null)); return; }
      const r = byName.get(SBRooms.key('', lobby.key));
      const online = reg ? (r ? r.online : 0) : (probe.get(lobby.peerId) || 0);
      permanent.appendChild(roomItem(href, lobbyLabel(lobby), reg ? (r ? r.players : 0) : null, online));
    });
    if (!counted) return;
    list.innerHTML = '';
    const rooms = reg ? reg.rooms.filter((r) => r.is_public && !r.is_permanent) : [];
    rooms.sort((a, b) => (b.online - a.online) || (b.players - a.players));
    const showEmpty = document.getElementById('emptyRoomCheckbox').checked;
    rooms.forEach((r) => {
      // listed=1: picked from this list, which may be out of date by the time
      // it's clicked; a room that has gone private turns them away.
      const li = roomItem(`${location.pathname}?room=${encodeURIComponent(r.name)}&listed=1`, r.name, r.players, r.online, true);
      if (r.online === 0) li.classList.add('empty-room');
      if (r.online === 0 && !showEmpty) li.classList.add('d-none');
      list.appendChild(li);
    });
    const none = document.createElement('li');
    none.className = 'list-group-item text-body-secondary no-rooms';
    none.textContent = 'No public rooms.';
    list.appendChild(none);
    showNoRooms();
    const activePlayers = reg ? reg.activePlayers : [...probe.values()].reduce((n, c) => n + (c || 0), 0);
    const activeRooms = reg ? reg.activeRooms : [...probe.values()].filter((c) => c > 0).length;
    // "There is 1 active player in 1 active room." / "There are 3 active players in 2 active rooms."
    const plural = (n, word) => `${n.toLocaleString()} active ${word}${n === 1 ? '' : 's'}`;
    document.getElementById('activeSummary').textContent = `There ${activePlayers === 1 ? 'is' : 'are'} ${plural(activePlayers, 'player')} in ${plural(activeRooms, 'room')}.`;
  }

  /* ================= SHARED GAME STATE (rendered identically on host & clients) ================= */
  const game = {
    players: [], phase: 'lobby', index: 0, total: 0,
    question: null, buzzedPlayerId: null, lockedOut: new Set(),
    // lastGrade: { playerId, correct, userText } - who most recently answered
    // this question and how it was graded, used to badge the buzz-status
    // panel and the answer box. Reset to null at the start of each question.
    lastGrade: null, log: [], paused: false,
    lastRevealData: null, liveTypingText: '', liveTypingFrom: null, liveTypingSeq: null,
    // IDs of every question asked since the room last started from the top,
    // kept by everyone, so whoever takes over (and any rebuild of the queue
    // after a settings change) never asks one again. Cleared only at the end
    // of the questions, when Start begins again.
    asked: [],
    // Players who've left, with their scores, by pid (host's copy, for
    // whoever takes over).
    departed: [],
    // Players vote kicked out: [{ pid, at }], kept by everyone so whoever
    // takes over keeps turning them away for 30 minutes.
    kicked: [],
    // The room's owner (a named room's creator, as on QB Reader): the public
    // half of their signing key (see ownerKeys), or null for a room without
    // one (the built-in rooms). The owner's row has `owner` set and a crown.
    ownerKey: null,
    // Players the owner banned (pids; for 30 minutes, as on QB Reader:
    // bannedAt has when, by pid). Kept by everyone, like `kicked`.
    banned: [],
    bannedAt: {},
    // Last tick actually applied (remainingMs/totalMs/kind), so a re-render
    // triggered by something other than a fresh tick - e.g. toggling pause,
    // which stops the host from broadcasting further ticks while paused -
    // can redraw the timer at its correct frozen value instead of the bar
    // just vanishing until the next tick happens to arrive. See
    // fullRenderFromState / applyTickLocal / hideTimer.
    lastTick: null,
    // attempts: [{ playerId, playerName, userText, correct, close, early }] - every buzz
    // that's been graded on the CURRENT question, oldest first. Kept visible
    // to everyone (not cleared when the next player buzzes) so a wrong
    // answer stays on screen instead of disappearing the moment someone
    // else buzzes in. Reset only when the next question starts.
    attempts: [],
    // True once anyone has overridden their answer to correct this
    // question - locks the override control for everyone (see
    // hostOverrideLastGrade / fullRenderFromState). Reset each question.
    overrideLocked: false,
  };

  let revealCtl = null;

  // Non-host clients only get a countdown "tick" broadcast from the host
  // every ~200ms (plus real network latency/jitter on top), so rendering
  // those ticks directly looks choppy compared to the host's own smooth
  // locally-driven 100ms updates. Smooth it out client-side the same way
  // the text-reveal controller does: anchor each received tick to
  // Date.now() and interpolate locally on a fast local timer, correcting
  // back to the true value every time a fresh tick actually arrives.
  let clientTick = null; // { totalMs, remainingAtAnchor, kind, runStart, pausedElapsed, paused, intervalId }
  function stopClientTickLoop() {
    if (clientTick && clientTick.intervalId) clearInterval(clientTick.intervalId);
    clientTick = null;
  }
  function clientTickElapsed(ct) {
    return ct.paused ? ct.pausedElapsed : ct.pausedElapsed + (Date.now() - ct.runStart);
  }
  // The buzz countdown starts on each player's screen the moment their own
  // reading finishes, instead of when the game's "buzzing is open" message
  // reaches them (a busy or far-away coordinator could leave a second or two
  // with nothing counting). When the coordinator's ticks arrive they are
  // shifted by however far ahead this player's countdown already is, so it
  // carries on down and never jumps back up. The coordinator still decides
  // when buzzing closes. (buzzLead resets with each new countdown.)
  let buzzLead = null;
  function clientStartBuzzCountdown(q) {
    if (myState.role !== 'client' || game.phase !== 'reading' || game.paused || !roomSetting('timer', true)) return;
    let ms = q && q.qtype === 'bonus' ? BONUS_BUZZ_MS : TOSSUP_BUZZ_MS;
    if (game.attempts && game.attempts.length) ms = Math.max(ms, AFTER_BUZZ_MS);
    onClientTick(ms, ms, 'buzz');
    if (clientTick) clientTick.provisional = true;
  }
  function onClientTick(remainingMs, totalMs, kind) {
    if (kind !== 'buzz') buzzLead = null;
    else if (clientTick && clientTick.provisional && clientTick.kind === 'buzz') {
      const ahead = Math.max(0, clientTick.remainingAtAnchor - clientTickElapsed(clientTick));
      buzzLead = Math.max(0, remainingMs - ahead);
    }
    if (kind === 'buzz' && buzzLead) remainingMs = Math.max(0, remainingMs - buzzLead);
    stopClientTickLoop();
    clientTick = {
      totalMs, remainingAtAnchor: remainingMs, kind,
      runStart: Date.now(), pausedElapsed: 0, paused: !!game.paused,
      intervalId: null,
    };
    const step = () => {
      if (!clientTick) return;
      const display = Math.max(0, clientTick.remainingAtAnchor - clientTickElapsed(clientTick));
      // Keep game.lastTick current so a re-render triggered by something
      // other than a tick (e.g. a pauseState broadcast, which is all a
      // client gets while paused - the host stops sending ticks entirely)
      // can redraw this client's own interpolated value instead of the
      // timer just vanishing. See fullRenderFromState.
      game.lastTick = { remainingMs: display, totalMs: clientTick.totalMs, kind: clientTick.kind };
      renderTick(display, clientTick.totalMs, clientTick.kind);
      if (display <= 0) stopClientTickLoop();
    };
    step();
    if (clientTick) clientTick.intervalId = setInterval(step, 50);
  }
  function setClientTickPaused(paused) {
    if (!clientTick || clientTick.paused === !!paused) return;
    if (paused) {
      clientTick.pausedElapsed = clientTickElapsed(clientTick);
      clientTick.paused = true;
    } else {
      clientTick.runStart = Date.now();
      clientTick.paused = false;
    }
  }

  // A real submission renders quoted; a blank one as nothing (it read
  // "(blank)" until December 1, 2026).
  function formatUserAnswer(text) {
    return text ? `"${escapeHtml(text)}"` : '';
  }
  function sanitizeQuestion(q) {
    return {
      id: q.id, tournament: q.tournament, roundLabel: q.roundLabel, round: q.round, num: q.num,
      subject: q.subject, format: q.format, qtype: q.qtype, level: q.level, question: q.question,
      visual: q.visual, images: q.images, packetSize: q.packetSize,
      choices: q.choices ? { W: q.choices.W, X: q.choices.X, Y: q.choices.Y, Z: q.choices.Z } : null,
    };
  }
  // The room's name above the question (click it to copy the link).
  function showRoomCode() {
    const el = document.getElementById('mpRoomCodeDisplay');
    const lobby = myState.publicLobby;
    el.textContent = lobby ? lobbyLabel(lobby) : myState.roomName;
    el.dataset.code = lobby ? lobby.key : myState.roomName;
    document.getElementById('mpRoomLabel').textContent = 'Room';
    document.title = `SBReader - Multiplayer - ${el.textContent}`;
  }

  // A link to this page that joins the room as soon as it's opened.
  function inviteLink() {
    if (myState.publicLobby) return `${location.origin}${location.pathname}?room=${encodeURIComponent(SBMpRules.lobbySlug(myState.publicLobby))}`;
    return `${location.origin}${location.pathname}?room=${encodeURIComponent(myState.roomName)}`;
  }

  function copyRoomCode() {
    const el = document.getElementById('mpRoomCodeDisplay');
    if (!el.dataset.code) return;
    const text = inviteLink();
    const showCopied = () => {
      const prev = el.textContent;
      el.textContent = 'Link copied!';
      el.classList.add('copied');
      setTimeout(() => { el.textContent = prev; el.classList.remove('copied'); }, 1400);
    };
    const legacyCopy = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (e) { /* best effort */ }
      showCopied();
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(showCopied).catch(legacyCopy);
    } else {
      legacyCopy();
    }
  }

  /* ================= RENDERING (host + client share this) ================= */
  // The player list, as on QB Reader: each player with their points in a
  // pill (green online, gray offline), you highlighted, offline players
  // shown only with "Show offline players" on. Click a player for their
  // numbers.
  const OFFLINE_KEY = 'sb_mp_show_offline';
  let showOffline = false;
  try { showOffline = localStorage.getItem(OFFLINE_KEY) === '1'; } catch (e) { /* default off */ }
  let openStatsFor = null;
  let repaintingPlayers = false;
  // A player's Votekick menu opens from the arrow's left edge, or ends at its
  // right edge when it would run past the window's (QB Reader's Popper
  // flips it the same way).
  function placeRowMenu(menu) {
    // 2px under the arrow itself (its box can be shorter than the line's)
    const toggle = menu.parentElement.querySelector('.dropdown-toggle');
    menu.style.top = (toggle.offsetTop + toggle.offsetHeight) + 'px';
    menu.classList.remove('mp-menu-end');
    if (menu.getBoundingClientRect().right > document.documentElement.clientWidth) menu.classList.add('mp-menu-end');
  }
  // The players who've left, as rows for the leaderboard.
  function offlineRows() {
    const now = Date.now();
    return (game.departed || []).filter((d) => SBMpRules.stillOffline(d, now)).map((d) => ({ id: null, pid: d.pid, name: d.name, score: d.score, correct: d.correct || 0, incorrect: d.incorrect || 0, celSum: d.celSum || 0, celN: d.celN || 0, negs: d.negs || 0, owner: !!d.owner, offline: true }));
  }
  // Whether this player is the room's owner, as the room has it.
  // As on QB Reader, a room's owner counts only while the room is private:
  // in a public room nobody has a crown, bans or controls the
  // settings (the built-in rooms are always public).
  function roomIsPrivate() { return !myState.publicLobby && roomSetting('isPublic', true) === false; }
  function isOwner(p) { return !!(p && p.owner) && roomIsPrivate(); }
  // QB Reader's crown.
  const CROWN = '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" class="crown-icon mp-crown me-1" viewBox="0 0 24 24" role="img" aria-label="Room owner"><path fill="#F5C518" stroke="#B8860B" stroke-width="1" stroke-linejoin="round" d="M2 8l4.5 3L12 4l5.5 7L22 8l-2 11H4L2 8z"/></svg>';
  function amOwner() {
    const me = game.players.find((p) => p.id === myState.myId);
    return !!(me && me.owner);
  }
  function renderPlayerList(container) {
    // Your name as the room has it ("Henry 2" when another Henry got there
    // first) goes in the username box, unless you're typing in it.
    const meNow = game.players.find((p) => p.id === myState.myId);
    const nameBox = document.getElementById('mpUsername');
    if (meNow && nameBox && document.activeElement !== nameBox && nameBox.value !== meNow.name) nameBox.value = meNow.name;
    // Keep a player's Votekick menu open across repaints.
    const openMenu = container.querySelector('.dropdown-menu.show');
    const openMenuKey = openMenu ? openMenu.closest('[data-key]').dataset.key : null;
    // The row whose stats are open has the focus (see below); the repaint
    // replaces it, so the new row gets the focus back and the popover stays.
    const focusedRow = document.activeElement && document.activeElement.matches && document.activeElement.matches('#mpPlayerList [data-key]') ? document.activeElement.dataset.key : null;
    repaintingPlayers = true;
    container.innerHTML = '';
    // Hidden offline players aren't drawn at all (not just hidden), so the
    // first and last rows that show keep the list's border and corners.
    const offline = showOffline ? offlineRows() : [];
    const everyone = game.players.concat(offline).sort((a, b) => (b.score - a.score) || a.name.localeCompare(b.name));
    // Connecting: your own row, with no points yet (you may have some here
    // from earlier today), until the room says who's in it.
    if (connectingText && !game.players.length) container.innerHTML = `<div class="list-group-item mp-player-row user-score"><span class="me-1">${escapeHtml(myName())}</span></div>`;
    everyone.forEach((p) => {
      const key = p.id || 'pid:' + p.pid;
      const item = document.createElement('div');
      item.tabIndex = 0;
      item.setAttribute('role', 'button');
      // A plain list item, as QB Reader's rows are: it doesn't turn grey
      // when you point at it, press it or have just clicked it (until
      // December 17, 2026 Bootstrap's list-group-item-action did that to
      // every row but your own).
      item.className = 'list-group-item clickable mp-player-row';
      if (p.offline) item.classList.add('offline');
      if (p.id === myState.myId) item.classList.add('user-score');
      const attempt = !p.offline && game.attempts.find((x) => x.playerId === p.id);
      if (attempt) item.classList.add(attempt.correct ? 'answered-correct' : 'answered-incorrect');
      else if (!p.offline && p.id === game.buzzedPlayerId && game.phase === 'answering') item.classList.add('buzzed');
      // As on QB Reader, other online players get a small ▾ menu beside
      // their name, built as QB Reader builds it: Votekick (a yellow button;
      // QB Reader's 90-second cooldown, "Cooldown" then "VK", was removed on
      // December 14, 2026), and, for a private
      // room's owner, Ban (a red one; offline players too). The owner has a
      // crown and can't be vote kicked.
      const others = p.id !== myState.myId;
      const canKick = !p.offline && p.id && others && !isOwner(p);
      const ownerTools = amOwner() && roomIsPrivate() && others && !p.owner && (p.offline ? !!p.pid : !!p.id);
      const menu = [];
      if (canKick) {
        menu.push('<li><button type="button" class="btn btn-warning btn-sm mt-2 me-1 dropdown-item" data-votekick title="Initiate a votekick on an user.">Votekick</button></li>');
      }
      if (ownerTools) menu.push('<li><button type="button" class="btn btn-danger btn-sm mt-2 me-1 dropdown-item" data-ban title="Ban an user. They can no longer join the room.">Ban</button></li>');
      item.innerHTML = `<div class="d-flex justify-content-between align-items-center">
          <div class="d-flex align-items-center">
            <span class="${menu.length ? 'me-2' : 'me-1'}">${isOwner(p) ? CROWN : ''}${escapeHtml(p.name)}</span>
            ${menu.length ? `<div class="ms-1 dropdown">
              <button class="btn btn-default dropdown-toggle py-0 px-1" type="button" data-sb-dropdown aria-label="Actions for ${escapeHtml(p.name)}"></button>
              <ul class="dropdown-menu">${menu.join('')}</ul>
            </div>` : ''}
          </div>
          <span class="badge rounded-pill ${p.offline ? 'bg-secondary' : 'bg-success'}">${Number(p.score) || 0}</span>
        </div>`;
      if (menu.length) {
        const toggle = item.querySelector('[data-sb-dropdown]');
        SBSite.wireDropdown(toggle);
        const ddMenu = item.querySelector('.dropdown-menu');
        toggle.addEventListener('click', () => { closePlayerPopover(); if (ddMenu.classList.contains('show')) placeRowMenu(ddMenu); });
        if (openMenuKey === key) { ddMenu.classList.add('show'); toggle.classList.add('show'); toggle.setAttribute('aria-expanded', 'true'); }
        const act = (sel, fn) => {
          const b = item.querySelector(sel);
          if (!b) return;
          b.addEventListener('click', (e) => {
            e.stopPropagation();
            // The arrow loses its outline with the menu (until December 31,
            // 2026 it kept it, seen once a pop-up opened from here closed).
            ddMenu.classList.remove('show');
            toggle.classList.remove('show');
            toggle.setAttribute('aria-expanded', 'false');
            fn();
          });
        };
        act('[data-votekick]', () => { requestVotekick(p.id); });
        act('[data-ban]', () => {
          SBSite.confirm(`Ban ${p.name} from this room? They won't be able to come back.`, { title: 'Ban player', ok: 'Ban', danger: true })
            .then((yes) => { if (yes) requestOwnerAction('ban', p); });
        });
      }
      item.dataset.key = key;
      item.setAttribute('aria-haspopup', 'dialog');
      // A player's stats open when their row gets the focus and close when it
      // loses it, as QB Reader's popovers do (Bootstrap's "focus" trigger):
      // they open as the mouse button goes down, not when it comes up; a
      // second click on the row leaves them open; a click anywhere else,
      // the popover included, or Tab away closes them, and Tab onto a row
      // opens them. (Until December 17, 2026 they opened on the click and a
      // second click closed them.)
      item.addEventListener('focus', () => { openStatsFor = key; renderPlayerPopover(); });
      item.addEventListener('blur', () => { if (!repaintingPlayers && openStatsFor === key) closePlayerPopover(); });
      container.appendChild(item);
      const openMenu = item.querySelector('.dropdown-menu.show');
      if (openMenu) placeRowMenu(openMenu);
      if (focusedRow === key) item.focus({ preventScroll: true });
    });
    repaintingPlayers = false;
    renderPlayerPopover();
  }

  // As on QB Reader: clicking a player opens a popover beside the list with
  // their name and stats; clicking anywhere else closes it (Esc too, which
  // QB Reader's doesn't). It's
  // repainted with the list, so the numbers stay live while it's open.
  // It fades in and out, as Bootstrap's popovers do on QB Reader (.fade, then
  // .show; the 0.15 s opacity transition is Bootstrap's own).
  let playerPopover = null;
  let popoverHideTimer = null;
  const POPOVER_FADE_MS = 150;
  function closePlayerPopover() {
    openStatsFor = null;
    if (!playerPopover || playerPopover.hidden) return;
    playerPopover.classList.remove('show');
    clearTimeout(popoverHideTimer);
    popoverHideTimer = setTimeout(() => { if (!openStatsFor) playerPopover.hidden = true; }, POPOVER_FADE_MS);
  }
  function renderPlayerPopover() {
    const item = openStatsFor && document.querySelector(`#mpPlayerList [data-key="${CSS.escape(openStatsFor)}"]`);
    if (!item || item.classList.contains('d-none') || !item.offsetParent) { closePlayerPopover(); return; }
    const offline = offlineRows();
    const p = game.players.concat(offline).find((x) => (x.id || 'pid:' + x.pid) === openStatsFor);
    if (!p) { closePlayerPopover(); return; }
    if (!playerPopover) {
      playerPopover = document.createElement('div');
      playerPopover.className = 'popover custom-popover fade';
      playerPopover.hidden = true;
      playerPopover.setAttribute('role', 'dialog');
      playerPopover.innerHTML = '<div class="popover-arrow"></div><h3 class="popover-header"></h3><div class="popover-body"></div>';
      document.body.appendChild(playerPopover);
      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape' || !openStatsFor) return;
        const row = document.activeElement;
        closePlayerPopover();
        if (row && row.matches && row.matches('#mpPlayerList [data-key]')) row.blur();
      });
      window.addEventListener('resize', () => { if (openStatsFor) renderPlayerPopover(); });
      // Scrolling (the page, or anything inside it) moves it along with the
      // player, once a frame.
      let scrollFrame = 0;
      window.addEventListener('scroll', () => {
        if (!openStatsFor || scrollFrame) return;
        scrollFrame = requestAnimationFrame(() => { scrollFrame = 0; positionPlayerPopover(); });
      }, { passive: true, capture: true });
    }
    const heard = (p.correct || 0) + (p.incorrect || 0) + (p.negs || 0);
    // Organized as QB Reader's (December 14, 2026): the player's name on
    // top, then the counts in grey pills and the rates as plain numbers,
    // each value at the right of its row (float-end). Points aren't
    // repeated here (they're on the player's row, as on QB Reader), nor is
    // QB Reader's "Is Owner?" (the crown says so). (A player's ping came
    // last until December 16, 2026, when buzzing was made fair whatever the
    // connection: see hostHandleBuzz. QB Reader doesn't show it either.)
    const pill = (v) => `<span class="float-end badge rounded-pill bg-secondary"><span class="badge-num">${escapeHtml(String(v))}</span></span>`;
    const plain = (v) => `<span class="float-end">${escapeHtml(String(v))}</span>`;
    playerPopover.querySelector('.popover-header').textContent = p.name;
    playerPopover.querySelector('.popover-body').innerHTML = '<ul class="list-group list-group-flush">' + [
      ['Correct', pill(p.correct || 0)], ['Incorrect', pill(p.incorrect || 0)], ['Negs', pill(p.negs || 0)],
      ['Accuracy', plain(heard ? Math.round((100 * (p.correct || 0)) / heard) + '%' : '-')], ['Celerity', plain((p.celN ? 1 - p.celSum / p.celN : 0).toFixed(3))],
    ].map(([k, v]) => `<li class="list-group-item"><span>${k}</span>${v}</li>`).join('') + '</ul>';
    clearTimeout(popoverHideTimer);
    const appearing = playerPopover.hidden || !playerPopover.classList.contains('show');
    playerPopover.hidden = false;
    positionPlayerPopover(item);
    if (appearing) {
      void playerPopover.offsetWidth; // start from transparent, then fade in
      playerPopover.classList.add('show');
    }
  }
  // Where the popover goes, as Bootstrap's Popper places QB Reader's. It sits
  // on the page, not the screen, so scrolling carries it with the player's
  // row and off the screen with it. It goes to the left of the row, centred
  // on it, when it fits there inside the window; otherwise above, to the
  // right or below, the first that fits (on a phone, and after the row has
  // been scrolled near the top, that's below). When none fits, Popper's
  // fallback picks the side, which keeps it below a row scrolled away; but
  // where the row fills the window's width (a phone held sideways) the side is
  // off the screen, so there it goes above or below, whichever has more room,
  // and the page scrolls to the rest of it (December 25, 2026). Above or
  // below, it's slid sideways to stay inside the window, its arrow still on
  // the row. (Until December 9, 2026 it was held on screen between the navbar
  // and the button bar while any of the row showed, which QB Reader doesn't
  // do.) Nothing covers it at the top of the window: the navbar scrolls
  // away with the page, as QB Reader's does (since December 21, 2026; while
  // ours stayed at the top, the popover slid up under it).
  function positionPlayerPopover(item) {
    item = item || (openStatsFor && document.querySelector(`#mpPlayerList [data-key="${CSS.escape(openStatsFor)}"]`));
    if (!item || !playerPopover || playerPopover.hidden) return;
    const r = item.getBoundingClientRect();
    const w = playerPopover.offsetWidth;
    const h = playerPopover.offsetHeight;
    const arrow = playerPopover.querySelector('.popover-arrow');
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const GAP = 8; const ARROW = 8; const EDGE = 8; // Bootstrap's offset, half the arrow, the corner it keeps clear of
    const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), Math.max(lo, hi));
    // Each side's box, centred on the row, before any sliding.
    const box = {
      start: { x: r.left - GAP - w, y: r.top + r.height / 2 - h / 2 },
      top: { x: r.left + r.width / 2 - w / 2, y: r.top - GAP - h },
      end: { x: r.right + GAP, y: r.top + r.height / 2 - h / 2 },
      bottom: { x: r.left + r.width / 2 - w / 2, y: r.bottom + GAP },
    };
    // Popper's checks for each side, in its order: room in that side's own
    // direction, then at its first and second edge across (top and bottom
    // for the left or right side, left and right for above or below).
    const checks = (k, b) => {
      const ahead = { start: b.x >= 0, top: b.y >= 0, end: b.x + w <= vw, bottom: b.y + h <= vh }[k];
      return k === 'start' || k === 'end' ? [ahead, b.y >= 0, b.y + h <= vh] : [ahead, b.x >= 0, b.x + w <= vw];
    };
    const order = ['start', 'top', 'end', 'bottom'];
    let place = 'start';
    for (let n = 3; n > 0; n--) {
      const k = order.find((o) => checks(o, box[o]).slice(0, n).every(Boolean));
      if (k) { place = k; break; }
    }
    if (place === 'start' && box.start.x < 0 && box.end.x + w > vw) {
      place = r.top > vh - r.bottom && box.top.y + window.scrollY >= 0 ? 'top' : 'bottom';
    }
    for (const k of order) playerPopover.classList.toggle('bs-popover-' + k, k === place);
    let { x, y } = box[place];
    if (place === 'start' || place === 'end') {
      // slid up or down to stay in the window, but never so far that the
      // arrow would leave the row
      y = clamp(y, 0, vh - h);
      y = clamp(y, r.top + ARROW - (h - EDGE - ARROW), r.bottom - ARROW - EDGE - ARROW);
      const mid = clamp(r.top + r.height / 2 - y, EDGE + ARROW, h - EDGE - ARROW);
      arrow.style.left = ''; arrow.style.top = (mid - ARROW) + 'px';
    } else {
      x = clamp(x, 0, vw - w);
      x = clamp(x, r.left + ARROW - (w - EDGE - ARROW), r.right - ARROW - EDGE - ARROW);
      const mid = clamp(r.left + r.width / 2 - x, EDGE + ARROW, w - EDGE - ARROW);
      arrow.style.top = ''; arrow.style.left = (mid - ARROW) + 'px';
    }
    playerPopover.style.left = (window.scrollX + x) + 'px';
    playerPopover.style.top = (window.scrollY + y) + 'px';
  }


  // The big sidebar readout: whole seconds, then tenths in smaller type.
  function renderTick(remainingMs) {
    const tenths = Math.max(0, Math.round(remainingMs / 100));
    document.getElementById('mpTimerFace').textContent = String(Math.floor(tenths / 10));
    document.getElementById('mpTimerFraction').textContent = '.' + (tenths % 10);
  }
  function hideTimer() { renderTick(0); stopClientTickLoop(); game.lastTick = null; }

  /* ================= ROOM HISTORY ================= */
  // As on QB Reader, everything that happens goes at the top of one list
  // under the question: events in italics ("Bob buzzed"), the answer being
  // typed (live) and how it was graded, chat, and each finished question as
  // a collapsed card headed by its answer (k opens the latest, t stars it).
  function historyEl() { return document.getElementById('mpHistory'); }
  function logEvent(who, text) {
    const li = document.createElement('li');
    const i = document.createElement('i');
    const name = document.createElement('span');
    name.className = 'event-username';
    name.textContent = who;
    i.append(name, document.createTextNode(' ' + text));
    li.appendChild(i);
    historyEl().prepend(li);
    return li;
  }
  // The live answer line: [Buzz] or [Interrupt], the name, what they've typed
  // so far, then the grade badges.
  // "Interrupt" for a buzz before the question was all read, "Buzz" for one
  // after (tossups and bonuses alike).
  function buzzLabel(early) { return early ? 'Interrupt' : 'Buzz'; }
  function liveBuzzLine(playerId, name) {
    let li = document.getElementById('live-buzz');
    if (!li) {
      li = document.createElement('li');
      li.id = 'live-buzz';
      const label = buzzLabel(celerityNow() < 1);
      li.innerHTML = `<span class="badge text-light bg-primary">${label}</span> <b></b> <span class="live-answer"></span>`;
      historyEl().prepend(li);
    }
    li.dataset.player = playerId;
    li.querySelector('b').textContent = name;
    return li;
  }
  function finishBuzzLine(playerId, name, correct, userText, close) {
    const li = liveBuzzLine(playerId, name);
    // White text on both (QB Reader uses dark text on the green one).
    const cls = correct ? 'badge text-white bg-success' : 'badge text-white bg-danger';
    li.querySelector('.badge').className = cls;
    li.querySelector('.live-answer').textContent = userText || '';
    const second = document.createElement('span');
    second.className = cls;
    second.textContent = correct ? 'Correct' : 'Incorrect';
    li.appendChild(second);
    if (!correct && close) {
      const hint = document.createElement('span');
      hint.className = 'close-hint';
      hint.textContent = 'Close';
      li.appendChild(hint);
    }
    li.removeAttribute('id');
    li.dataset.buzzPlayer = playerId;
    const pl = game.players.find((pp) => pp.id === playerId);
    if (pl && pl.pid) li.dataset.buzzPid = pl.pid;
    li.dataset.buzzQ = String(game.index);
  }
  // A finished buzz from before you joined, as finishBuzzLine leaves one.
  function pastBuzzLine(a, qtype, qIndex) {
    const li = document.createElement('li');
    const cls = a.correct ? 'badge text-white bg-success' : 'badge text-white bg-danger';
    li.innerHTML = `<span class="${cls}">${buzzLabel(!!a.early)}</span> <b></b> <span class="live-answer"></span><span class="${cls}">${a.correct ? 'Correct' : 'Incorrect'}</span>`;
    li.querySelector('b').textContent = a.playerName || '?';
    li.querySelector('.live-answer').textContent = a.userText || '';
    if (!a.correct && a.close) {
      const hint = document.createElement('span');
      hint.className = 'close-hint';
      hint.textContent = 'Close';
      li.appendChild(hint);
    }
    li.dataset.buzzPlayer = a.playerId;
    if (a.pid) li.dataset.buzzPid = a.pid;
    if (qIndex != null) li.dataset.buzzQ = String(qIndex);
    historyEl().prepend(li);
  }
  // An override re-colours that player's line for this question: green and
  // "Correct", or red and "Incorrect".
  function recolorBuzzLine(playerId, correct) {
    const li = [...historyEl().querySelectorAll('li[data-buzz-player]')]
      .find((x) => x.dataset.buzzPlayer === playerId && x.dataset.buzzQ === String(game.index));
    if (li) paintBuzzLine(li, correct);
  }
  function paintBuzzLine(li, correct) {
    const badges = li.querySelectorAll('.badge');
    badges.forEach((b) => { b.classList.toggle('bg-success', correct); b.classList.toggle('bg-danger', !correct); });
    if (badges.length > 1) badges[badges.length - 1].textContent = correct ? 'Correct' : 'Incorrect';
    const hint = li.querySelector('.close-hint');
    if (hint && correct) hint.remove();
  }
  // Called when the buzzed player's typing arrives.
  function renderBuzzStatus() {
    const li = document.getElementById('live-buzz');
    if (!li || game.phase !== 'answering') return;
    if (game.liveTypingFrom === game.buzzedPlayerId) li.querySelector('.live-answer').textContent = game.liveTypingText;
  }

  // Cards for finished questions. Each log entry gets one card, once; on
  // joining, the whole log is carded (oldest at the bottom).
  const carded = new Set();
  function cardKey(entry) { return `${entry.question.id}:${entry.at || ''}`; }
  function addHistoryCard(entry) {
    const k = cardKey(entry);
    if (carded.has(k)) return;
    carded.add(k);
    const a = entry.answer || {};
    const card = SBPlay.historyCard(entry.question, {
      grade: entry.category,
      answer: { text: a.answerText, letter: a.letter, accept: a.accept, reject: a.reject, sourceUrl: a.sourceUrl },
    });
    historyEl().prepend(card);
  }
  // Every logged question but the one still on screen gets its card.
  function renderQuestionLog() {
    game.log.slice().reverse().forEach((entry, i, arr) => {
      const isCurrent = i === arr.length - 1 && game.phase === 'reveal';
      if (!isCurrent) addHistoryCard(entry);
    });
  }

  function buildRevealSegments(q) {
    const qDisplay = document.getElementById('mpQDisplay');
    qDisplay.classList.remove('mp-waiting-text');
    // Read out as a moderator would: "TOSS-UP Physics Short Answer ...".
    const boxSegments = [{ html: SBData.readoutHTML(q), el: qDisplay, lead: SBReveal.visibleLength(SBData.readoutHeaderHTML(q)) }];
    const choicesDisplay = document.getElementById('mpChoicesDisplay');
    if (q.choices) {
      choicesDisplay.style.display = '';
      LETTERS.forEach((L) => {
        const el = document.getElementById('mpChoiceText' + L);
        // Some old packets print three choices, not four.
        el.parentElement.style.display = q.choices[L] ? '' : 'none';
        boxSegments.push({ html: SBData.renderMathHTML(q.choices[L] || ''), el });
      });
    } else {
      choicesDisplay.style.display = 'none';
    }
    // A visual question's image(s) are up from the start; only the text reveals.
    const figures = document.getElementById('mpQFigures');
    if (q.visual && q.images && q.images.length) {
      figures.replaceChildren(...SBData.questionFigures(q, { eager: true }).children);
      figures.style.display = '';
    } else {
      figures.replaceChildren();
      figures.style.display = 'none';
    }
    return { boxSegments };
  }

  // instant=true renders the full text immediately with no animation (a
  // player joining after the reading is over). startUnits starts the reading
  // part-way through (a player joining mid-question, at the room's point).
  function startLocalReveal(q, instant, onComplete, startUnits) {
    if (revealCtl) revealCtl.stop();
    const { boxSegments } = buildRevealSegments(q);
    // The question and choices are math-rendered HTML from the start, so
    // superscripts and subscripts type in already formatted.
    if (instant) {
      boxSegments.forEach((s) => { s.el.innerHTML = s.html; });
      revealCtl = null;
      if (onComplete) onComplete();
      return;
    }
    revealCtl = SBReveal.startReveal(boxSegments, myState.rate, {
      onComplete: () => { if (onComplete) onComplete(); },
      startUnits: startUnits || 0,
    });
    if (game.paused) revealCtl.pause();
  }

  // The reading runs only while the question is being read and the room
  // isn't paused. Someone answering holds it too, so lifting a pause during
  // an answer mustn't read on and show the others more of the question.
  function syncRevealToState() {
    if (!revealCtl || revealCtl.isDone()) return;
    if (game.phase === 'reading' && !game.paused) revealCtl.resume(); else revealCtl.pause();
  }

  // The room's switches as they stand (activeFilterState mirrors them for
  // every player).
  function roomSetting(key, fallback) {
    return activeFilterState && activeFilterState[key] !== undefined ? activeFilterState[key] : fallback;
  }

  // How a question's source line is labelled ("Toss-up 10").
  function labelOpts() { return undefined; }

  function fullRenderFromState() {
    renderPlayerList(document.getElementById('mpPlayerList'));
    renderQuestionLog();
    renderBuzzStatus();
    const buzzBtn = document.getElementById('mpBuzzBtn');
    const answerRow = document.getElementById('mpAnswerRow');
    const nextBtn = document.getElementById('mpNextBtn');
    const overrideBtn = document.getElementById('mpOverrideBtn');
    const revealBox = document.getElementById('mpRevealBox');
    const pauseBtn = document.getElementById('mpPauseBtn');
    const choicesDisplay = document.getElementById('mpChoicesDisplay');

    choicesDisplay.style.display = game.question && game.question.choices ? '' : 'none';
    document.getElementById('mpQFigures').style.display = game.question && game.question.visual ? '' : 'none';
    document.getElementById('mpQuestionPanel').classList.toggle('mp-lobby-compact', game.phase === 'lobby');
    const info = document.getElementById('mpQuestionInfo');
    if (game.question && game.phase === 'reveal' && game.lastRevealData) SBPlay.linkQuestionInfo(info, game.question, game.lastRevealData.sourceUrl || null, labelOpts());
    else if (game.question && game.phase !== 'lobby') SBPlay.linkQuestionInfo(info, game.question, null, labelOpts());
    else info.textContent = '';
    document.getElementById('mpTimer').classList.toggle('d-none', !roomSetting('timer', true));

    revealBox.style.display = 'none';
    // (Whether your answer box was already open: a repaint while you answer,
    // from someone pausing or changing a setting, mustn't wipe what you've
    // typed or take the keyboard back to it.)
    const answerWasOpen = !answerRow.classList.contains('d-none');
    answerRow.classList.add('d-none');
    overrideBtn.classList.add('d-none');
    // A re-render isn't always a fresh tick (pausing stops the ticks), so
    // redraw the last known tick in a timer-bearing phase rather than
    // zeroing the timer. Nothing counts down while the question is read, so
    // the timer is at 0 there (also when reading picks up again after a
    // wrong interrupt), unless this player's reading has finished and their
    // own countdown has started ahead of the coordinator's word.
    if (game.lastTick && (game.phase === 'buzzwindow' || game.phase === 'answering' || (game.phase === 'reading' && clientTick && clientTick.provisional))) {
      renderTick(game.lastTick.remainingMs);
    } else {
      hideTimer();
    }
    pauseBtn.disabled = game.phase === 'lobby' || game.phase === 'reveal';
    pauseBtn.innerHTML = game.paused ? SBIcons.play : SBIcons.pause;
    pauseBtn.setAttribute('aria-label', game.paused ? 'Resume' : 'Pause');

    const amBuzzed = game.buzzedPlayerId === myState.myId;
    const amLocked = game.lockedOut.has(myState.myId);
    buzzBtn.disabled = !((game.phase === 'reading' || game.phase === 'buzzwindow') && !amLocked);
    nextBtn.disabled = game.phase === 'answering'
      || ((game.phase === 'reading' || game.phase === 'buzzwindow') && !canSkip());
    // As on QB Reader, the first button is a green Start before the game.
    nextBtn.classList.toggle('btn-success', game.phase === 'lobby');
    nextBtn.classList.toggle('btn-primary', game.phase !== 'lobby');

    if (game.phase === 'lobby') {
      nextBtn.textContent = 'Start';
      nextBtn.title = 'Shortcut: n';
      nextBtn.dataset.mode = 'next';
      document.getElementById('mpQDisplay').textContent = connectingText;
      if (connectingText) nextBtn.disabled = true;
    } else if (game.phase === 'reading' || game.phase === 'buzzwindow') {
      nextBtn.textContent = isRealSkip() ? 'Skip' : 'Next';
      nextBtn.dataset.mode = 'skip';
      nextBtn.title = !canSkip() ? 'Skipping is turned off in this room' : isRealSkip() ? 'Shortcut: s' : 'Shortcut: n or s';
    } else if (game.phase === 'answering') {
      nextBtn.textContent = 'Next';
      nextBtn.title = 'Shortcut: n';
      nextBtn.dataset.mode = '';
      if (amBuzzed) {
        answerRow.classList.remove('d-none');
        if (!answerWasOpen) {
          const input = document.getElementById('mpAnswerInput');
          // (anything already typed into the keyboard's stand-in box comes along)
          const px = document.getElementById('mpKeyboardProxy');
          input.value = px && document.activeElement === px ? px.value : '';
          input.focus();
          clearTimeout(keyboardProxyTimer);
        }
      }
    } else if (game.phase === 'reveal') {
      nextBtn.textContent = 'Next';
      nextBtn.title = 'Shortcut: n';
      nextBtn.dataset.mode = 'next';
      showReveal();
    }
    renderOverrideLink();
  }

  // Anyone who buzzed and was graded this question can override their own
  // answer once it's revealed, until someone's been overridden to correct
  // (see hostOverrideLastGrade, SBMpRules.canOverrideOwn), room owner or
  // not. It's QB Reader's blue Toggle Correct badge (which QB Reader gives
  // only a private room's owner), at the end of your buzz's line ("Buzz
  // Henry … Incorrect Toggle Correct"); until December 1, 2026 it was an
  // "I was right" / "I was wrong" link at the line's right.
  function renderOverrideLinkSoon() { setTimeout(renderOverrideLink, 0); }
  function renderOverrideLink() {
    const overrideBtn = document.getElementById('mpOverrideBtn');
    overrideBtn.classList.add('d-none');
    historyEl().querySelectorAll('.mp-inline-override, .mp-past-override').forEach((el) => el.remove());
    renderPastOverrideLinks();
    document.querySelectorAll('#mpRevealBox .answer-report').forEach((el) => el.remove());
    if (game.phase !== 'reveal') return;
    // Report at the right of the answer line, for everyone.
    const q = game.question && ((SBData.byId && SBData.byId.get(game.question.id)) || game.question);
    const ans = document.querySelector('#mpRevealBox .ans-line');
    if (ans && window.SBReports && q) SBPlay.addAnswerReport(ans, q);
    if (!SBMpRules.canOverrideOwn(game.attempts, myState.myId, game.overrideLocked)) return;
    const label = 'Toggle Correct';
    const myLine = [...historyEl().querySelectorAll('li[data-buzz-player]')]
      .find((x) => x.dataset.buzzPlayer === myState.myId && x.dataset.buzzQ === String(game.index));
    if (!myLine) {
      overrideBtn.textContent = label;
      overrideBtn.classList.remove('d-none');
      return;
    }
    const link = document.createElement('a');
    link.href = '#';
    link.className = 'badge text-light bg-primary clickable mp-inline-override';
    link.title = 'Shortcut: q';
    link.textContent = label;
    link.addEventListener('click', (e) => { e.preventDefault(); link.blur(); doOverride(); });
    // (Its line contains it, display: flow-root, so on a phone where the
    // line wraps it stays at the right of the line's last row instead of
    // spilling beside the card below.)
    myLine.appendChild(link);
  }

  // Your latest answer keeps its link once the question is over, until you
  // answer another (see hostOverridePast, SBMpRules.latestOwnAnswerIdx);
  // older answers have none, as on QB Reader.
  function renderPastOverrideLinks() {
    if (!myState.pid) return;
    // An answer on the question being read is your latest: no past link.
    if (game.phase !== 'reveal' && (game.attempts || []).some((a) => a.playerId === myState.myId)) return;
    const latest = SBMpRules.latestOwnAnswerIdx(game.log, myState.pid);
    (game.log || []).forEach((entry) => {
      if (!entry || typeof entry.idx !== 'number' || !Array.isArray(entry.attempts)) return;
      if (entry.idx !== latest) return;
      if (entry.idx === game.index && game.phase === 'reveal') return; // the current question's own link
      const mine = entry.attempts.filter((a) => a.pid === myState.pid).pop();
      if (!mine) return;
      const line = [...historyEl().querySelectorAll('li[data-buzz-q]')]
        .find((x) => x.dataset.buzzQ === String(entry.idx) && x.dataset.buzzPid === myState.pid);
      if (!line || line.querySelector('.mp-past-override')) return;
      const link = document.createElement('a');
      link.href = '#';
      link.className = 'badge text-light bg-primary clickable mp-past-override';
      link.textContent = 'Toggle Correct';
      link.addEventListener('click', (e) => {
        e.preventDefault(); link.blur();
        if (myState.role === 'host') hostOverridePast(myState.myId, entry.idx);
        else if (client) client.send({ type: 'overridePast', idx: entry.idx });
      });
      line.appendChild(link);
    });
  }

  // The answer under the question, as QB Reader shows it.
  function showReveal() {
    const box = document.getElementById('mpRevealBox');
    const r = game.lastRevealData;
    if (!r) { box.style.display = 'none'; return; }
    let html = '';
    html += `<p class="ans-line mb-1"><span class="ans-label">ANSWER:</span> ${SBData.answerLineHTML(r.answerText, r.letter, r.accept, r.reject).replace(/^Answer: /, '')}</p>`;
    box.innerHTML = html;
    // Once it's over, the label above the question links to the packet.
    SBPlay.linkQuestionInfo(document.getElementById('mpQuestionInfo'), game.question, r.sourceUrl || null, labelOpts());
    box.style.display = 'block';
    if (revealCtl && !revealCtl.isDone()) revealCtl.skipToEnd();
  }

  /* ================= CHAT ================= */
  // Every player keeps the room's chat (not lines shown only to them, marked
  // `local`), so whoever takes over the game can carry it on. Events the
  // room should hear about ("Bob joined the game") travel the same way, as
  // system lines, and show in italics. Chat is open in public rooms too.
  let chatMirror = [];
  // The newest settings-change line ({ kind, el, entry }), while it's still
  // the newest chat line.
  let lastKindLine = null;
  function renderChatAppend(entry) {
    if (!entry.local) {
      chatMirror.push(entry);
      while (chatMirror.length > CHAT_HISTORY) chatMirror.shift();
    }
    if (entry.system) {
      // A settings change of the same kind as the line on top ("changed the
      // subjects to ...") rewrites that line rather than adding another.
      const prev = lastKindLine;
      if (entry.replace && entry.kind && prev && prev.kind === entry.kind && prev.el.isConnected) {
        const at = chatMirror.lastIndexOf(prev.entry);
        if (!entry.local && at >= 0) chatMirror.splice(at, 1);
        const fresh = logEvent(entry.name || '', entry.text);
        prev.el.replaceWith(fresh);
        lastKindLine = { kind: entry.kind, el: fresh, entry };
        return;
      }
      const el = logEvent(entry.name || '', entry.text);
      lastKindLine = entry.kind ? { kind: entry.kind, el, entry } : null;
      return;
    }
    lastKindLine = null;
    if (entry.cid) {
      finishedChats.add(entry.cid);
      // The message was shown while it was typed: it becomes the sent one
      // where it stands.
      const live = liveChatEls.get(entry.from);
      if (live && live.dataset.cid === entry.cid) {
        liveChatEls.delete(entry.from);
        live.classList.remove('chat-live');
        live.querySelector('b').textContent = entry.name;
        const text = live.querySelector('.live-chat-text');
        text.textContent = entry.text;
        text.classList.remove('text-muted');
        return;
      }
    }
    const li = document.createElement('li');
    li.className = 'chat-message';
    const b = document.createElement('b');
    b.textContent = entry.name;
    li.append(b, document.createTextNode(' ' + entry.text));
    historyEl().prepend(li);
  }
  function sendChat(text) {
    text = (text || '').trim();
    if (text && cutOff()) return false;
    const cid = myChatId;
    endLiveChat(!text);
    if (!text) return;
    if (myState.role === 'host') {
      const me = hostPlayers.get(myState.myId);
      hostBroadcastChat(myState.myId, me ? me.name : myState.myName, text, false, cid);
    } else if (client) {
      client.send({ type: 'chatSend', text, cid });
    }
  }

  /* Live chat, as on QB Reader: everyone sees a message in the room's
     history while it's being typed. Each message has an ID (cid); the typed
     copy goes straight to every player, and the sent one, from whoever runs
     the game, replaces it where it stands. */
  const liveChatEls = new Map(); // player ID -> their live <li>
  const finishedChats = new Set(); // cids already sent, so a late live copy is dropped
  let myChatId = null;
  let liveChatTimer = null;
  let liveChatPending = null;
  function newChatId() { return Math.random().toString(36).slice(2, 12).replace(/[^a-z0-9]/g, '') || 'c0000'; }
  function chatNameFor(id) {
    const p = game.players.find((x) => x.id === id);
    if (p) return p.name;
    const m = memberInfo.get(id);
    return m ? m.name : (id === myState.myId ? myState.myName : 'Player');
  }
  // As on QB Reader: the line appears as soon as the chat box opens (the name
  // and nothing yet), the text follows in grey as it's typed, and it turns
  // normal once sent. `text` null removes the line (the box was closed).
  function renderLiveChat(playerId, cid, text) {
    if (finishedChats.has(cid)) return;
    let li = liveChatEls.get(playerId);
    if (text === null) {
      if (li && li.dataset.cid === cid) { li.remove(); liveChatEls.delete(playerId); }
      return;
    }
    if (!li || li.dataset.cid !== cid) {
      if (li) li.remove();
      li = document.createElement('li');
      li.className = 'chat-message chat-live';
      li.dataset.cid = cid;
      const span = document.createElement('span');
      span.className = 'live-chat-text text-muted';
      li.append(document.createElement('b'), document.createTextNode(' '), span);
      historyEl().prepend(li);
      liveChatEls.set(playerId, li);
    }
    li.querySelector('b').textContent = chatNameFor(playerId);
    li.querySelector('.live-chat-text').textContent = text;
  }
  function broadcastLiveChat(cid, text) {
    if (mesh) mesh.broadcast({ type: 'chatLive', cid, text: text === null ? null : text.slice(0, SBMpRules.LIMITS.chat) });
  }
  // The chat box opened: everyone sees your (still empty) line.
  function startLiveChat() {
    if (!myChatId) myChatId = newChatId();
    renderLiveChat(myState.myId, myChatId, '');
    broadcastLiveChat(myChatId, '');
  }
  function onChatTyping(text) {
    if (!myChatId) myChatId = newChatId();
    renderLiveChat(myState.myId, myChatId, text);
    liveChatPending = text;
    if (liveChatTimer) return;
    const flush = () => {
      liveChatTimer = null;
      if (liveChatPending === null || !myChatId) return;
      broadcastLiveChat(myChatId, liveChatPending);
      liveChatPending = null;
      liveChatTimer = setTimeout(flush, TYPING_THROTTLE_MS);
    };
    flush();
  }
  // Sent (the sent copy replaces the live one) or dropped (it's removed).
  function endLiveChat(dropped) {
    clearTimeout(liveChatTimer);
    liveChatTimer = null;
    liveChatPending = null;
    const cid = myChatId;
    myChatId = null;
    if (!cid) return;
    if (dropped) {
      renderLiveChat(myState.myId, cid, null);
      broadcastLiveChat(cid, null);
    }
  }
  // A system line for the whole room, from whoever runs the game.
  // kind: for a settings change ('subjects', 'tournaments', 'rounds',
  // 'rate', 'timer', ...: see describeChanges), so the next one of
  // that kind can take its line's place.
  function hostEvent(connId, text, kind) {
    if (myState.role !== 'host') return;
    const p = hostPlayers.get(connId);
    hostBroadcastChat('SYSTEM', p ? p.name : (connId === myState.myId ? myState.myName : 'Someone'), text, true, null, kind, connId);
  }

  /* ================= HOST-ONLY AUTHORITATIVE LOGIC ================= */
  let host = null;
  const hostGame = {
    queue: [], index: -1, phase: 'lobby',
    buzzedConnId: null, buzzedDuringReading: false, anyAttempt: false,
    lockedOutIds: new Set(),
    timer: null, remainingMs: 0, totalMs: 0, timerKind: null, onExpire: null,
    // Wall-clock anchor for the running timer (see hostRunTimer) - remainingMs
    // is derived from Date.now() vs. this anchor rather than trusted as a
    // running tally, so a throttled setInterval (backgrounded tab) can never
    // make it drift slow.
    timerAnchorAt: null, timerRemainingAtAnchor: 0,
    paused: false, lastGrade: null, currentFull: null,
    buzzwindowRemainingMs: null,
    // When the reading finished here, and when the time to buzz ran out
    // (with the timer that ends the question once the slowest player's
    // buzz could have arrived): see hostHandleBuzz.
    readingEndedAt: null, closingAt: null, closingTimer: null,
    // Per-player grade record for the CURRENT question only (cleared each
    // new question) - connId -> { correct, delta, userText, buzzedDuringReading }.
    // Lets any player who buzzed this question override their OWN answer
    // later, not just whoever happened to buzz last.
    gradesByConn: new Map(),
    // Once true (someone's overridden their answer to correct), overriding
    // is locked for the rest of the question - the room already has its
    // winner for this one, so re-litigating other answers doesn't make sense.
    overrideLocked: false,
  };
  const hostPlayers = new Map();
  // Makes sure a newly (or re-)named player doesn't share a display name
  // with someone already in the room - most commonly two people both
  // leaving the name box blank and getting the "Player" default, but this
  // covers any exact-name collision the same way: "Player" becomes
  // "Player 2", a second "Player 2" becomes "Player 3", and so on.
  function uniqueName(desired, excludeConnId) {
    const taken = new Set();
    hostPlayers.forEach((p, id) => { if (id !== excludeConnId) taken.add(p.name); });
    // Offline players still show on the board, so their names stay taken.
    departedPlayers.forEach((d) => taken.add(d.name));
    if (!taken.has(desired)) return desired;
    let n = 2;
    while (taken.has(`${desired} ${n}`)) n++;
    return `${desired} ${n}`;
  }
  const hostChat = [];

  // A copy of a full set of room settings (filters plus mode and switches).
  function copyFilters(f) {
    return {
      // (Rooms only read random questions now; the three fields stay in the
      // settings so players on an older copy still understand them.)
      mode: 'random', setName: '', packetNumbers: '',
      rebuzz: !!f.rebuzz, skip: f.skip !== false, timer: true, isPublic: f.isPublic !== false,
      // Lock room from new players: a private room only (making the room
      // public unlocks it, as on QB Reader).
      locked: f.locked === true && f.isPublic === false,
      // (No toss-up/bonus, format, level or visual filter and no year range:
      // a room has no control for them (the year slider was removed on
      // November 25, 2026), so any kept in a room's saved settings by an
      // older copy are dropped, as cleanHostMessage drops them from messages.)
      subjects: new Set(f.subjects), qtypes: new Set(), formats: new Set(), levels: new Set(), visuals: new Set(),
      tournaments: new Set(f.tournaments || []), roundRange: f.roundRange || null, yearRange: null,
    };
  }

  function resetHostGame() {
    clearHostTimer();
    Object.assign(hostGame, {
      queue: [], index: -1, phase: 'lobby', queueStale: false,
      buzzedConnId: null, buzzedDuringReading: false, anyAttempt: false,
      lockedOutIds: new Set(), remainingMs: 0, totalMs: 0, timerKind: null,
      timerAnchorAt: null, timerRemainingAtAnchor: 0,
      paused: false, lastGrade: null, currentFull: null, buzzwindowRemainingMs: null,
      gradesByConn: new Map(), overrideLocked: false,
    });
    stopClientTickLoop();
    game.paused = false;
    game.buzzedPlayerId = null;
    game.lockedOut = new Set();
    game.lastGrade = null;
    game.attempts = [];
    game.overrideLocked = false;
    game.lastRevealData = null;
    game.liveTypingText = ''; game.liveTypingFrom = null;
  }

  // A player who leaves keeps their score here, by pid, for when they come
  // back. Every player has a copy (see broadcastLobby).
  const DEPARTED_MAX = 500;
  const departedPlayers = new Map();
  function markOffline(p) {
    departedPlayers.delete(p.pid);
    departedPlayers.set(p.pid, { pid: p.pid, name: p.name, score: p.score, correct: p.correct || 0, incorrect: p.incorrect || 0, celSum: p.celSum || 0, celN: p.celN || 0, negs: p.negs || 0, owner: !!p.owner, leftAt: Date.now() });
    while (departedPlayers.size > DEPARTED_MAX) departedPlayers.delete(departedPlayers.keys().next().value);
  }
  // As on QB Reader, offline players stay on the leaderboard until the
  // daily restart (08:00 UTC; SBMpRules.lastRestart), with no timer of
  // their own.
  function pruneDeparted() {
    const now = Date.now();
    departedPlayers.forEach((d, pid) => { if (!SBMpRules.stillOffline(d, now)) departedPlayers.delete(pid); });
  }
  function hostPlayerLeft(connId, quiet) {
    const p = hostPlayers.get(connId);
    if (!p) return;
    if (hostGame.phase === 'answering' && hostGame.buzzedConnId === connId) {
      clearHostTimer();
      buzzedPlayerGone(connId);
    }
    hostPlayers.delete(connId);
    // Everyone who leaves stays on the list, offline, until 08:00 UTC.
    if (p.pid) markOffline(p);
    broadcastLobby();
    if (!quiet) hostBroadcastChat('SYSTEM', p.name, 'left the game', true);
  }

  /* ---------------- Vote kicks (QB Reader's rules, SBMpRules) ---------------- */
  // Said in a popup, as QB Reader does (December 14, 2026; until then a
  // line in the room's history).
  const VOTEKICK_NEEDS_CORRECT = "You can only vote kick once you've answered a question correctly.";
  const votekicks = new Map(); // target id -> { voters: Set, threshold }
  // A vote kick that hasn't got enough votes in 30 seconds ends, and the
  // room hears so; a new one can then be started. (Until December 14, 2026
  // one stayed open for good: a vote cast by mistake could never be undone
  // and could add up with votes cast long after.)
  // (The browser tests shorten it with window.__VOTEKICK_OPEN_MS.)
  const VOTEKICK_OPEN_MS = window.__VOTEKICK_OPEN_MS > 0 ? window.__VOTEKICK_OPEN_MS : 30 * 1000;
  function hostVotekick(voterId, targetId) {
    const voter = hostPlayers.get(voterId);
    const target = hostPlayers.get(targetId);
    if (!voter || !target || voterId === targetId || isOwner(target)) return;
    if (!(voter.correct > 0)) {
      if (voterId === myState.myId) SBSite.alert(VOTEKICK_NEEDS_CORRECT);
      else host.sendTo(voterId, { type: 'votekickRefused', text: VOTEKICK_NEEDS_CORRECT, popup: true });
      return;
    }
    let vk = votekicks.get(targetId);
    // Anyone who has answered correctly can start one, as often as they
    // like (QB Reader's one every 90 seconds was removed on December 14,
    // 2026); each player still votes once per vote kick.
    if (!vk) {
      vk = { voters: new Set([voterId]), threshold: SBMpRules.votekickThreshold(hostPlayers.size) };
      votekicks.set(targetId, vk);
      vk.timer = setTimeout(() => {
        if (votekicks.get(targetId) !== vk) return;
        votekicks.delete(targetId);
        const still = hostPlayers.get(targetId);
        if (still && myState.role === 'host') hostBroadcastChat('SYSTEM', still.name, `was not kicked: the vote kick ran out of time (${vk.voters.size}/${vk.threshold})`, true);
      }, VOTEKICK_OPEN_MS);
      hostEvent(voterId, `started a vote kick against ${target.name} (1/${vk.threshold})`);
    } else {
      if (vk.voters.has(voterId)) return;
      vk.voters.add(voterId);
      hostEvent(voterId, `voted to kick ${target.name} (${vk.voters.size}/${vk.threshold})`);
    }
    if (vk.voters.size >= vk.threshold) hostKick(targetId);
  }
  function hostKick(targetId) {
    const target = hostPlayers.get(targetId);
    const vk = votekicks.get(targetId);
    if (vk) clearTimeout(vk.timer);
    votekicks.delete(targetId);
    if (!target) return;
    const now = Date.now();
    game.kicked = game.kicked.filter((k) => now - k.at < SBMpRules.KICK_BAN_MS);
    if (target.pid) game.kicked.push({ pid: target.pid, at: now });
    hostBroadcastChat('SYSTEM', target.name, 'has been vote kicked from this room', true);
    host.broadcast({ type: 'kicked', playerId: targetId });
    if (targetId === myState.myId) { broadcastLobby(); leaveKicked(); return; }
    hostPlayerLeft(targetId, true);
  }
  // A ban lasts 30 minutes, like a vote kick (QB Reader's BAN_DURATION).
  // A ban with no time (from a player on an older copy of the site) counts
  // from when it's first seen here.
  function pruneBans() {
    const now = Date.now();
    const at = game.bannedAt || {};
    const kept = {};
    game.banned = game.banned.filter((pid) => {
      const t = typeof at[pid] === 'number' ? at[pid] : now;
      if (now - t >= SBMpRules.KICK_BAN_MS) return false;
      kept[pid] = t;
      return true;
    });
    game.bannedAt = kept;
  }
  function isBanned(pid) {
    if (!pid) return false;
    pruneBans();
    return game.banned.includes(pid);
  }
  // Whoever is kicked or banned, as on QB Reader: out of the room at once,
  // a dialog says why, and OK goes to the Multiplayer page. `rejoin` is a
  // player turned away while trying to come back.
  let kickedOut = false;
  function leaveKicked(banned, rejoin) {
    leaveWithAlert(banned
      ? (rejoin ? 'You were banned from this room by the room owner, and cannot rejoin it.' : 'You were banned from this room by the room owner.')
      : (rejoin ? 'You were kicked from this room by room players, and cannot rejoin it.' : 'You were vote kicked from this room by others.'));
  }
  // Turned away while coming in (see joinRefusal): a locked room, or a
  // room that went private after this player's lobby listed it.
  function leaveRefused(reason) {
    leaveWithAlert(reason === 'locked'
      ? 'The room is locked. Only players who have been in it can join.'
      : 'This room is private now.');
  }
  function leaveWithAlert(text) {
    if (kickedOut) return;
    kickedOut = true;
    try { if (mesh) mesh.leave(); } catch (e) { /* gone anyway */ }
    leaveRoomList();
    SBSite.alert(text, () => location.replace(location.pathname));
  }
  function requestVotekick(targetId) {
    const me = game.players.find((p) => p.id === myState.myId);
    if (!me || !(me.correct > 0)) { SBSite.alert(VOTEKICK_NEEDS_CORRECT); return false; }
    if (myState.role === 'host') hostVotekick(myState.myId, targetId);
    else if (client) client.send({ type: 'votekick', targetId });
    return true;
  }

  /* ---------------- The room's owner ----------------
     A named room belongs to the browser that created it, as on QB Reader:
     the owner has a crown and can ban players. The built-in rooms
     have no owner.

     There's no server to vouch for anyone, so the owner proves who they are
     with a signing key (ECDSA P-256, WebCrypto) that only their browser
     holds (localStorage sb_mp_owner_key). The room keeps the key's public
     half (game.ownerKey, and in the room list, so it outlasts the room); on
     joining, the owner signs "<room>|<their connection ID>|<time>", which
     whoever runs the game checks. The signature names the sender's own
     connection and is good for a minute, so it can't be reused by anyone
     else. */
  const OWNER_KEY_STORE = 'sb_mp_owner_key';
  const ECDSA = { name: 'ECDSA', namedCurve: 'P-256' };
  const SIGN = { name: 'ECDSA', hash: 'SHA-256' };
  const PROOF_MAX_AGE_MS = 60 * 1000;
  // How far the room's clock is ahead of this computer's (ms), from the reply
  // that let us in: the owner signs the room's time. A computer whose clock
  // was over a minute off used to lose the crown (until December 22, 2026).
  let roomClockAhead = 0;
  function setRoomClock(info) { roomClockAhead = info && Number.isFinite(info.now) ? info.now - Date.now() : 0; }
  let ownerKeyPromise = null;
  // This browser's key: { pub: 'x.y' (base64url), priv: CryptoKey }, or
  // null without WebCrypto. create: make one if there's none yet.
  function myOwnerKey(create) {
    const subtle = window.crypto && crypto.subtle;
    if (!subtle) return Promise.resolve(null);
    if (ownerKeyPromise) return ownerKeyPromise.then((k) => (k || !create ? k : (ownerKeyPromise = makeOwnerKey())));
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(OWNER_KEY_STORE) || 'null'); } catch (e) { /* none */ }
    if (saved && saved.x && saved.y && saved.d) {
      ownerKeyPromise = subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: saved.x, y: saved.y, d: saved.d, ext: true }, ECDSA, false, ['sign'])
        .then((priv) => ({ pub: `${saved.x}.${saved.y}`, priv }))
        .catch(() => null);
      return myOwnerKey(create);
    }
    if (!create) return Promise.resolve(null);
    ownerKeyPromise = makeOwnerKey();
    return ownerKeyPromise;
  }
  function makeOwnerKey() {
    const subtle = crypto.subtle;
    return subtle.generateKey(ECDSA, true, ['sign', 'verify']).then(async (pair) => {
      const jwk = await subtle.exportKey('jwk', pair.privateKey);
      try { localStorage.setItem(OWNER_KEY_STORE, JSON.stringify({ x: jwk.x, y: jwk.y, d: jwk.d })); } catch (e) { /* this visit only */ }
      return { pub: `${jwk.x}.${jwk.y}`, priv: pair.privateKey };
    }).catch(() => null);
  }
  function b64url(buf) {
    return btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unb64url(str) {
    const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4));
    return Uint8Array.from(bin, (c) => c.charCodeAt(0));
  }
  // What the owner sends with 'join', when this browser holds the room's
  // key (or any key: whoever runs the game compares it with the room's).
  async function ownerProof() {
    const k = await myOwnerKey(false);
    if (!k || !mesh || !mesh.id) return null;
    const ts = Date.now() + roomClockAhead;
    const text = `${roomKey()}|${mesh.id}|${ts}`;
    try {
      const sig = await crypto.subtle.sign(SIGN, k.priv, new TextEncoder().encode(text));
      return { key: k.pub, ts, sig: b64url(sig) };
    } catch (e) { return null; }
  }
  async function verifyOwnerProof(proof, fromId) {
    if (!game.ownerKey || !proof || proof.key !== game.ownerKey || !window.crypto || !crypto.subtle) return false;
    if (Math.abs(Date.now() - proof.ts) > PROOF_MAX_AGE_MS) return false;
    const [x, y] = game.ownerKey.split('.');
    try {
      const pub = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x, y, ext: true }, ECDSA, false, ['verify']);
      return await crypto.subtle.verify(SIGN, pub, unb64url(proof.sig), new TextEncoder().encode(`${roomKey()}|${fromId}|${proof.ts}`));
    } catch (e) { return false; }
  }

  // The owner's tool, from the player menu: ban `target`
  // (a leaderboard row: online with an id, or offline with a pid).
  function requestOwnerAction(action, target) {
    const targetId = target.offline ? null : target.id;
    const targetPid = target.pid || null;
    if (myState.role === 'host') hostOwnerAction(myState.myId, action, targetId, targetPid);
    else if (client) client.send({ type: 'ownerAction', action, targetId, targetPid });
  }
  function hostOwnerAction(connId, action, targetId, targetPid) {
    const by = hostPlayers.get(connId);
    if (!isOwner(by)) return;
    const online = targetId ? hostPlayers.get(targetId) : null;
    const offline = !online && targetPid ? departedPlayers.get(targetPid) : null;
    const target = online || offline;
    if (!target || target.owner || targetId === connId) return;
    if (action !== 'ban') return;
    pruneBans();
    if (target.pid && !game.banned.includes(target.pid)) {
      game.banned = game.banned.concat(target.pid).slice(-500);
      game.bannedAt[target.pid] = Date.now();
    }
    hostBroadcastChat('SYSTEM', target.name, 'was banned by the room owner', true);
    if (online) {
      host.broadcast({ type: 'kicked', playerId: targetId, banned: true });
      if (targetId === myState.myId) { if (target.pid) departedPlayers.delete(target.pid); hostPlayers.delete(targetId); broadcastLobby(); leaveKicked(true); return; }
      hostPlayerLeft(targetId, true);
    }
    // A banned player is taken off the leaderboard too.
    if (target.pid) departedPlayers.delete(target.pid);
    broadcastLobby();
  }

  // Skips: with "Allow skips" off, nobody can skip a question while it's
  // read or open for buzzing, the room's owner included. Only once the
  // reading is over in a room with no timer (where nothing else would end
  // the question) can anyone move on.
  // Moving on is a skip while the question is being read, or open for
  // buzzing on the clock. With the timer off, a question that has been read
  // in full waits for Next: that's the end of it, not a skip.
  function isRealSkip() {
    return game.phase === 'reading' || (game.phase === 'buzzwindow' && roomSetting('timer', true));
  }
  function canSkip() {
    if (roomSetting('skip', true)) return true;
    return game.phase === 'buzzwindow' && !roomSetting('timer', true);
  }

  // The owner's browser keeps the room's record (owner key and bans) in the
  // room list, so the room comes back the same
  // after everyone has left. Only the browser that created the room can
  // change it there; for anyone else saveRoom just answers false.
  // A record counts as saved only once the room list says so. A save that
  // failed for now (saveRoom rejects: no connection, a server error) is
  // tried again, sooner then later, until it goes through or the record
  // changes. One save is out at a time, so an older save's answer never
  // marks a newer record as saved; a change made meanwhile is sent when
  // it's back.
  let settledRecord = '';
  let savingRecord = null;
  let recordRetry = null;
  let recordRetryMs = 0;
  const RECORD_RETRY_MAX_MS = 60000;
  function saveRoomRecord() {
    if (!amOwner() || myState.publicLobby || !game.ownerKey) return;
    const key = roomKey();
    const rec = { isPublic: roomSetting('isPublic', true), ownerKey: game.ownerKey, banned: game.banned.slice() };
    const text = key + '\u0000' + JSON.stringify(rec);
    if (text === settledRecord || savingRecord !== null) return;
    clearTimeout(recordRetry); recordRetry = null;
    savingRecord = text;
    SBRooms.saveRoom(key, rec).then(() => {
      // Saved (true), or nothing a retry would change: this browser didn't
      // create the room (false), or there's no room list for it (null).
      savingRecord = null;
      settledRecord = text;
      recordRetryMs = 0;
      saveRoomRecord();
    }, () => {
      savingRecord = null;
      recordRetryMs = Math.min(RECORD_RETRY_MAX_MS, recordRetryMs ? recordRetryMs * 2 : 2000);
      recordRetry = setTimeout(() => { recordRetry = null; saveRoomRecord(); }, recordRetryMs);
    });
  }

  // Whatever depends on the room: the public switch, the permanent-room
  // note, the record in the room list.
  function refreshOwnerControls() {
    document.getElementById('mpTogglePublic').disabled = !!myState.publicLobby;
    // As on QB Reader, a note says why some settings can't be changed.
    document.getElementById('mpPermanentNote').classList.toggle('d-none', !myState.publicLobby);
    // Skip follows "Allow skips".
    if (game.phase === 'reading' || game.phase === 'buzzwindow') document.getElementById('mpNextBtn').disabled = !canSkip();
    saveRoomRecord();
  }

  function enterGameScreen() {
    document.getElementById('lobbyScreen').style.display = 'none';
    document.getElementById('mpGameScreen').style.display = '';
    document.getElementById('mpButtonBar').style.display = '';
  }

  function broadcastLobby() {
    game.players = [...hostPlayers.values()].map((p) => ({ id: p.id, name: p.name, score: p.score, correct: p.correct || 0, incorrect: p.incorrect || 0, celSum: p.celSum || 0, celN: p.celN || 0, negs: p.negs || 0, pid: p.pid || null, owner: !!p.owner }));
    pruneDeparted();
    pruneBans();
    game.departed = [...departedPlayers.values()];
    renderPlayerList(document.getElementById('mpPlayerList'));
    refreshOwnerControls();
    if (host) host.broadcast({ type: 'lobby', players: game.players, departed: game.departed, kicked: game.kicked, ownerKey: game.ownerKey, banned: game.banned, bannedAt: game.bannedAt, roomCode: myState.roomId });
  }

  // by: the player whose change a settings line reports.
  function hostBroadcastChat(fromId, name, text, system, cid, kind, by) {
    const entry = { from: fromId, name, text: text.slice(0, SBMpRules.LIMITS.chat), ts: Date.now() };
    if (system) entry.system = true;
    if (cid) entry.cid = cid;
    if (system && kind) {
      entry.kind = kind;
      if (by) entry.by = by;
      // The last line is a change of the same kind by the same player, and
      // nothing's been added to the history since: this one replaces it.
      // (Another player's change gets its own line.)
      const last = hostChat[hostChat.length - 1];
      if (last && last.system && last.kind === kind && last.by && last.by === entry.by && lastKindLine && lastKindLine.entry === last
        && historyEl().firstElementChild === lastKindLine.el) {
        entry.replace = true;
        hostChat.pop();
      }
    }
    hostChat.push(entry);
    while (hostChat.length > CHAT_HISTORY) hostChat.shift();
    if (host) host.broadcast({ type: 'chat', entry });
    renderChatAppend(entry);
  }

  // Lets every player (not just the host) seed the room-settings panel with
  // the room's real current filters/rate when they open it, and keeps that
  // local copy fresh afterward - sent whenever those filters actually
  // change (see hostApplySettingsFromValues) and folded into the sync
  // payload below for anyone who joins mid-game.
  function settingsStatePayload() {
    const f = activeFilterState;
    return {
      mode: 'random', setName: '', packetNumbers: '',
      rebuzz: !!f.rebuzz, skip: f.skip !== false, timer: true, isPublic: f.isPublic !== false,
      locked: f.locked === true && f.isPublic === false,
      subjects: [...f.subjects], qtypes: [...f.qtypes], formats: [...f.formats], levels: [...f.levels], visuals: [...(f.visuals || [])],
      tournaments: [...f.tournaments], roundRange: f.roundRange, yearRange: f.yearRange || null,
      rate: myState.rate,
    };
  }
  // `by` and `seq` say whose change this is and which of theirs (see
  // requestApplySettings).
  function broadcastSettingsState(by, seq) {
    if (!host || !activeFilterState) return;
    host.broadcast({ type: 'settingsState', ...settingsStatePayload(), by: by || null, seq: seq || 0 });
    saveRoomSettingsSoon();
  }
  // The room's settings go to the room list (a named room only), a moment
  // after the last change, so the room opens with them again once everyone
  // has left.
  let settingsSaveTimer = null;
  let savedSettingsText = '';
  let savedPublic = null;
  function saveRoomSettingsSoon() {
    if (myState.publicLobby || !myState.roomName || !window.SBRooms || !activeFilterState) return;
    clearTimeout(settingsSaveTimer);
    settingsSaveTimer = setTimeout(() => {
      if (myState.role !== 'host' || !activeFilterState) return;
      // isPublic goes too: from it the room list learns that the room went
      // private (or public) whoever switched it, not only its creator, so a
      // room made private leaves the lobby's list.
      const payload = settingsStatePayload();
      const text = JSON.stringify(payload);
      if (text === savedSettingsText) return;
      SBRooms.saveSettings(roomKey(), myState.pid, payload).then((ok) => {
        if (!ok) return;
        savedSettingsText = text;
        // Saving them sets whether the room is listed: open lobbies hear
        // when that may have changed (this player's first save included).
        if (savedPublic !== payload.isPublic) SBRooms.announce();
        savedPublic = payload.isPublic;
      }).catch(() => {});
    }, 1500);
  }

  // Whether a newcomer is turned away from a private room: 'locked' when
  // it's locked (Lock room from new players, as on QB Reader), 'private'
  // when they came from the lobby's list of public rooms, which was out of
  // date (the room went private after their lobby loaded it). Players who
  // have been in the room (online or offline, by player ID) always get back
  // in, and so does the owner (checked by the caller).
  function joinRefusal(msg) {
    if (!roomIsPrivate() || knownPid(msg.pid)) return null;
    if (roomSetting('locked', false)) return 'locked';
    if (msg.listed) return 'private';
    return null;
  }
  function knownPid(pid) {
    if (!pid) return false;
    pruneDeparted();
    return departedPlayers.has(pid) || [...hostPlayers.values()].some((p) => p.pid === pid);
  }
  // Players whose owner signature is being checked before they're let in.
  const admitting = new Set();
  // A player let into the room: a returning player (same pid, not already
  // in the room) gets their score back.
  function admitPlayer(connId, msg, ownerChecked) {
    const pidInUse = msg.pid && [...hostPlayers.values()].some((p) => p.pid === msg.pid);
    const back = msg.pid && !pidInUse ? departedPlayers.get(msg.pid) : null;
    if (back) departedPlayers.delete(msg.pid);
    hostPlayers.set(connId, { id: connId, name: uniqueName(msg.name, connId), score: back ? back.score : 0, correct: back ? back.correct || 0 : 0, incorrect: back ? back.incorrect || 0 : 0, celSum: back ? back.celSum || 0 : 0, celN: back ? back.celN || 0 : 0, negs: back ? back.negs || 0 : 0, connId, pid: pidInUse ? null : (msg.pid || null), owner: !!ownerChecked });
    broadcastLobby();
    hostEvent(connId, 'joined the game');
    // The room's owner, coming back: their signature says so.
    if (msg.owner && !ownerChecked) verifyOwnerProof(msg.owner, connId).then((ok) => {
      const p = hostPlayers.get(connId);
      if (!ok || !p || myState.role !== 'host') return;
      p.owner = true;
      broadcastLobby();
    });
    // Everything a joiner needs, including the chat and the question log,
    // whether or not the game has started.
    sendSyncTo(connId);
  }

  function sendSyncTo(connId) {
    const full = hostGame.currentFull;
    host.sendTo(connId, {
      type: 'sync',
      index: hostGame.index, total: hostGame.queue.length,
      question: full ? sanitizeQuestion(full) : null,
      phase: hostGame.phase,
      buzzedPlayerId: hostGame.buzzedConnId,
      lockedOut: [...hostGame.lockedOutIds],
      scores: [...hostPlayers.values()].map((p) => ({ id: p.id, score: p.score })),
      log: game.log,
      asked: game.asked,
      paused: hostGame.paused,
      rate: myState.rate,
      settings: activeFilterState ? settingsStatePayload() : null,
      lastRevealData: hostGame.phase === 'reveal' ? game.lastRevealData : null,
      lastGrade: game.lastGrade,
      attempts: game.attempts,
      overrideLocked: hostGame.overrideLocked,
      chat: hostChat.slice(-CHAT_HISTORY),
      // The countdown as it stands, so a newcomer sees the time left (frozen
      // while paused, when no ticks are sent) instead of 0.
      tick: hostGame.timer ? {
        remainingMs: hostGame.paused ? hostGame.timerRemainingAtAnchor : Math.max(0, hostGame.timerRemainingAtAnchor - (Date.now() - hostGame.timerAnchorAt)),
        totalMs: hostGame.totalMs, kind: hostGame.timerKind,
      } : null,
      // How much of the question the room has read, so a newcomer reads on
      // from there instead of seeing it all (and can't buzz on unread text).
      readUnits: revealCtl && !revealCtl.isDone() && (hostGame.phase === 'reading' || hostGame.phase === 'answering') ? revealCtl.units() : null,
    });
  }

  function handleHostMessage(connId, rawMsg) {
    const msg = SBMpRules.cleanHostMessage(rawMsg, SBData.meta);
    if (!msg) return;
    // Everything but 'join' needs a player who has joined.
    if (msg.type !== 'join' && !hostPlayers.has(connId)) return;
    if (msg.type === 'pings') { pingReports.set(connId, { rtts: msg.rtts, bank: msg.bank, at: Date.now() }); return; }
    if (msg.type === 'join') {
      if (hostPlayers.has(connId) || admitting.has(connId)) return;
      if (SBMpRules.isKicked(game.kicked, msg.pid)) { host.sendTo(connId, { type: 'kicked', playerId: connId, rejoin: true }); return; }
      if (isBanned(msg.pid)) { host.sendTo(connId, { type: 'kicked', playerId: connId, banned: true, rejoin: true }); return; }
      const why = joinRefusal(msg);
      if (!why) { admitPlayer(connId, msg); return; }
      // Turned away, unless it's the room's owner (their signature says so).
      if (!msg.owner) { host.sendTo(connId, { type: 'refused', playerId: connId, reason: why }); return; }
      admitting.add(connId);
      verifyOwnerProof(msg.owner, connId).then((ok) => {
        admitting.delete(connId);
        if (myState.role !== 'host' || hostPlayers.has(connId)) return;
        if (ok) admitPlayer(connId, msg, true);
        else host.sendTo(connId, { type: 'refused', playerId: connId, reason: why });
      });
      return;
    }
    if (msg.type === 'buzz') { hostHandleBuzz(connId); return; }
    if (msg.type === 'submitAnswer') { hostHandleAnswer(connId, msg.text); return; }
    if (msg.type === 'typing') {
      if (connId !== hostGame.buzzedConnId) return;
      applyLiveTyping(connId, msg.text, msg.seq);
      // Passed on even when the direct copy got here first: not everyone
      // has a direct link to the player answering.
      host.broadcast({ type: 'typing', playerId: connId, text: msg.text, seq: msg.seq });
      return;
    }
    if (msg.type === 'chatSend') {
      const p = hostPlayers.get(connId);
      hostBroadcastChat(connId, p ? p.name : 'Player', msg.text, false, msg.cid);
      return;
    }
    if (msg.type === 'next') { if (hostGame.phase === 'reveal' || hostGame.phase === 'lobby') { if (hostGame.phase === 'lobby') hostEvent(connId, 'started the game'); hostNextQuestion(); } return; }
    if (msg.type === 'announceRounds') { hostAnnounceRounds(connId); return; }
    if (msg.type === 'togglePause') { if (hostGame.phase !== 'lobby') hostEvent(connId, hostGame.paused ? 'unpaused the game' : 'paused the game'); hostTogglePause(); return; }
    if (msg.type === 'skip') {
      if (!canSkip()) return;
      if (isRealSkip()) hostEvent(connId, 'skipped the question');
      hostSkipQuestion();
      return;
    }
    if (msg.type === 'updateSettings') {
      hostApplySettingsFromValues({
        mode: msg.mode, setName: msg.setName, packetNumbers: msg.packetNumbers, rebuzz: msg.rebuzz, skip: msg.skip, timer: true, isPublic: msg.isPublic, locked: msg.locked,
        subjects: new Set(msg.subjects), qtypes: new Set(msg.qtypes), formats: new Set(msg.formats), levels: new Set(msg.levels), visuals: new Set(msg.visuals || []), tournaments: new Set(msg.tournaments),
        roundRange: msg.roundRange, yearRange: msg.yearRange, rate: msg.rate, seq: msg.seq,
      }, connId);
      // Someone else changed the room's settings: show it in this player's
      // sidebar too (the others hear it as a 'settingsState').
      showSettingsFromState();
      return;
    }
    if (msg.type === 'override') { hostOverrideLastGrade(connId); return; }
    if (msg.type === 'overridePast') { hostOverridePast(connId, msg.idx); return; }
    if (msg.type === 'rename') { hostRenamePlayer(connId, msg.name); return; }
    if (msg.type === 'clearStats') { hostClearStats(connId); return; }
    if (msg.type === 'votekick') { hostVotekick(connId, msg.targetId); return; }
    if (msg.type === 'ownerAction') { hostOwnerAction(connId, msg.action, msg.targetId, msg.targetPid); return; }
  }

  // Any player can rename themselves mid-game. The name is made unique the
  // same way as on joining, and the room is told in chat.
  function hostRenamePlayer(connId, desired) {
    const p = hostPlayers.get(connId);
    if (!p || !desired) return;
    const name = uniqueName(desired, connId);
    if (name === p.name) return;
    const old = p.name;
    p.name = name;
    if (connId === myState.myId) myState.myName = name;
    broadcastLobby();
    hostBroadcastChat('SYSTEM', old, `changed their username to ${name}`, true);
  }

  // Clear stats, as on QB Reader: a player's own score and counts go back to
  // zero, and the room is told.
  function hostClearStats(connId) {
    const p = hostPlayers.get(connId);
    if (!p) return;
    Object.assign(p, { score: 0, correct: 0, incorrect: 0, negs: 0, celSum: 0, celN: 0 });
    broadcastLobby();
    hostEvent(connId, 'cleared their stats');
  }

  function nothingMatches() { return !activeFilterState || !queueFor(activeFilterState).length; }
  function hostNextQuestion() {
    // The bank is still arriving: the game starts on the tournaments already
    // in (the newest come first), and the questions still to come are made
    // again from the whole bank once it's here (onBankLoaded). With nothing
    // in yet that matches the room's settings, the first question waits.
    if (!bankLoaded() && hostGame.index < 0 && !hostGame.queue.length && activeFilterState) {
      const partial = queueFor(activeFilterState, SBData.loadedSoFar()).filter((q) => !game.asked.includes(q.id));
      if (partial.length) {
        hostGame.queue = partial;
        game.total = partial.length;
        hostGame.partialQueue = true;
        SBData.load().then(onBankLoaded).catch(() => {});
      }
    }
    // (Or the part that had arrived has been played through: on to the rest.)
    if (!bankLoaded() && !(hostGame.partialQueue && hostGame.index + 1 < hostGame.queue.length)) {
      if (hostGame.waitingForBank) return;
      hostGame.waitingForBank = true;
      setMatchCountText('Loading questions…');
      SBData.load().then(() => {
        hostGame.waitingForBank = false;
        onBankLoaded();
        if (myState.role === 'host' && (hostGame.phase === 'lobby' || hostGame.phase === 'reveal')) hostNextQuestion();
      }).catch((err) => { hostGame.waitingForBank = false; setMatchCountText(SBData.loadErrorText(err)); });
      return;
    }
    if (hostGame.queueStale || (hostGame.index < 0 && !hostGame.queue.length)) rebuildQueue();
    clearHostTimer();
    // The last question's card comes up for everyone now: noted, so that
    // someone joining later sees it in the same place among the chat.
    if (game.log[0] && !game.log[0].cardAt) game.log[0].cardAt = Date.now();
    hostGame.index++;
    cancelBuzzRace();
    hostGame.readingEndedAt = null;
    hostGame.buzzedConnId = null;
    hostGame.anyAttempt = false;
    hostGame.lockedOutIds = new Set();
    hostGame.lastGrade = null;
    hostGame.gradesByConn = new Map();
    hostGame.overrideLocked = false;
    game.overrideLocked = false;
    hostGame.buzzwindowRemainingMs = null;
    game.lastRevealData = null;
    game.liveTypingText = ''; game.liveTypingFrom = null;

    if (hostGame.index >= hostGame.queue.length) {
      // As on QB Reader: everyone is told they've reached the end and stays
      // in the room, back before the first question; Start (n) begins the
      // set (or the room's questions) again from the top.
      hostGame.phase = 'lobby';
      hostGame.index = -1;
      // Nothing matched the room's settings at all: it says so, as Play does.
      const mode = nothingMatches() ? 'none' : roomSetting('mode', 'random');
      hostGame.queue = [];
      hostGame.queueStale = true;
      hostGame.currentFull = null;
      host.broadcast({ type: 'endOfQuestions', mode });
      applyEndOfQuestionsLocal(mode);
      return;
    }
    const full = hostGame.queue[hostGame.index];
    hostGame.currentFull = full;
    const sanitized = sanitizeQuestion(full);
    hostGame.phase = 'reading';
    host.broadcast({ type: 'question', index: hostGame.index, total: hostGame.queue.length, question: sanitized, rate: myState.rate });
    applyQuestionLocal(hostGame.index, hostGame.queue.length, sanitized);
    SBData.preloadImages(hostGame.queue[hostGame.index + 1]);

    startLocalReveal(sanitized, false, () => hostStartBuzzWindow());
  }

  function hostStartBuzzWindow() {
    if (myState.role !== 'host' || hostGame.phase !== 'reading') return;
    hostGame.phase = 'buzzwindow';
    hostGame.readingEndedAt = Date.now();
    host.broadcast({ type: 'phase', phase: 'buzzwindow' });
    applyPhaseLocal('buzzwindow');
    const full = hostGame.currentFull;
    let ms = full.qtype === 'bonus' ? BONUS_BUZZ_MS : TOSSUP_BUZZ_MS;
    // (After a wrong interrupt, the question read on to here.)
    if (hostGame.anyAttempt) ms = Math.max(ms, AFTER_BUZZ_MS);
    hostRunTimer(ms, 'buzz', buzzWindowOver);
  }

  // A player's lag: how long before their buzz reached this player it was
  // pressed (their shortest recent round trip, see MAX_BUZZ_LAG_MS and
  // SBPeer's minRtt). 0 for this player.
  function buzzLag(id) {
    if (id === myState.myId || !mesh) return 0;
    const r = mesh.minRtt(id);
    return typeof r === 'number' && r > 0 ? Math.min(r, MAX_BUZZ_LAG_MS) : 0;
  }
  // The longest lag among the players who could still buzz, but `except`:
  // how long a buzz pressed now could take to get here.
  function maxBuzzLag(except) {
    let most = 0;
    hostPlayers.forEach((p, id) => {
      if (id !== except && !hostGame.lockedOutIds.has(id) && (id === myState.myId || (mesh && mesh.isUp(id)))) most = Math.max(most, buzzLag(id));
    });
    return most;
  }
  // The buzzes so far, before one is picked: { best, at, timer }, `at` the
  // time the best one was pressed. Once the slowest player's buzz could no
  // longer turn out to be earlier, the earliest one wins.
  let buzzRace = null;
  function cancelBuzzRace() {
    if (buzzRace) clearTimeout(buzzRace.timer);
    buzzRace = null;
    clearTimeout(hostGame.closingTimer);
    hostGame.closingTimer = null;
    hostGame.closingAt = null;
  }
  function hostHandleBuzz(connId) {
    if (hostGame.phase !== 'reading' && hostGame.phase !== 'buzzwindow') return;
    if (hostGame.paused || hostGame.lockedOutIds.has(connId) || hostGame.buzzedConnId) return;
    const at = Date.now() - buzzLag(connId);
    // The time to buzz is up, and this one was pressed after it.
    if (hostGame.closingAt != null && at >= hostGame.closingAt) return;
    if (buzzRace) {
      if (at >= buzzRace.at) return;
      buzzRace.best = connId; buzzRace.at = at;
    } else buzzRace = { best: connId, at, timer: null };
    clearTimeout(buzzRace.timer);
    const wait = buzzRace.at + maxBuzzLag(buzzRace.best) - Date.now();
    if (wait > 0) buzzRace.timer = setTimeout(endBuzzRace, wait);
    else endBuzzRace();
  }
  function endBuzzRace() {
    const race = buzzRace;
    cancelBuzzRace();
    if (race) hostAcceptBuzz(race.best, race.at);
  }
  // The time to buzz ran out: buzzes pressed before then still count, so the
  // answer waits for the slowest player's to arrive.
  function buzzWindowOver() {
    if (buzzRace) { endBuzzRace(); return; }
    const wait = maxBuzzLag(null);
    if (!wait) { hostReveal(); return; }
    hostGame.closingAt = Date.now();
    hostGame.closingTimer = setTimeout(() => {
      hostGame.closingTimer = null;
      if (buzzRace) endBuzzRace();
      else if (hostGame.phase === 'buzzwindow') hostReveal();
    }, wait);
  }
  // `at`: when the buzz was pressed (see hostHandleBuzz).
  function hostAcceptBuzz(connId, at) {
    if (hostGame.phase !== 'reading' && hostGame.phase !== 'buzzwindow') return;
    if (hostGame.lockedOutIds.has(connId) || hostGame.buzzedConnId) return;
    // During the reading, as the player saw it: the reading may have
    // finished here since.
    hostGame.buzzedDuringReading = hostGame.phase === 'reading' || (hostGame.readingEndedAt != null && at < hostGame.readingEndedAt);
    // If this buzz interrupted the buzz-in countdown (not the reading), bank
    // whatever time was left on it so a wrong answer can resume from there
    // instead of restarting the whole countdown from full duration.
    if (hostGame.phase === 'buzzwindow') {
      hostGame.buzzwindowRemainingMs = hostGame.remainingMs;
    }
    hostGame.buzzedConnId = connId;
    hostGame.anyAttempt = true;
    hostGame.phase = 'answering';
    clearHostTimer();
    // Pause (not stop) the reveal — if this buzz is wrong, the rest of the
    // question should keep being revealed for the remaining field.
    if (revealCtl && !revealCtl.isDone()) revealCtl.pause();
    game.liveTypingText = ''; game.liveTypingFrom = null;
    const p = hostPlayers.get(connId);
    // Celerity: how much of the question had been read at this buzz.
    const celerity = hostGame.buzzedDuringReading && revealCtl ? revealCtl.progressAt(at) : 1;
    host.broadcast({ type: 'buzzAccepted', playerId: connId, playerName: p ? p.name : '?', celerity });
    applyBuzzLocal(connId, celerity);
    // If the answer timer runs out, submit whatever they'd typed so far
    // instead of forcing a blank - game.liveTypingText tracks their latest
    // known input for exactly this buzzed player throughout the countdown.
    hostRunTimer(ANSWER_MS, 'answer', () => answerTimeUp(connId));
  }

  function hostHandleAnswer(connId, text) {
    if (hostGame.phase !== 'answering' || connId !== hostGame.buzzedConnId) return;
    clearHostTimer();
    const full = hostGame.currentFull;
    const result = text.trim() ? SBAnswer.checkAnswer(full, text) : { correct: false };
    hostApplyGrade(connId, result.correct, text, !!result.close);
  }

  function hostApplyGrade(connId, correct, userText, close) {
    // The answer clock stops here however the grade came about (the answer
    // itself, time running out, or the player leaving mid-answer).
    clearHostTimer();
    const p = hostPlayers.get(connId);
    let delta = 0;
    if (correct) {
      delta = 4; if (p) { p.score += 4; p.correct = (p.correct || 0) + 1; p.celSum = (p.celSum || 0) + celerityNow(); p.celN = (p.celN || 0) + 1; }
    } else {
      delta = hostGame.buzzedDuringReading ? -4 : 0;
      // A wrong answer while the question was still being read is a neg (-4).
      const kind = delta < 0 ? 'negs' : 'incorrect';
      if (p) { p.score += delta; p[kind] = (p[kind] || 0) + 1; }
      // With rebuzzes allowed, a wrong answer doesn't lock the player out.
      if (!roomSetting('rebuzz', false)) hostGame.lockedOutIds.add(connId);
    }
    hostGame.lastGrade = { connId, correct, delta, userText };
    // Remember this player's own grade (and the buzz-timing context that
    // determines their incorrect-answer penalty) keyed by connId, not just
    // as "the" last grade - so they can still override THEIR OWN answer
    // later even after someone else has buzzed and been graded too.
    hostGame.gradesByConn.set(connId, { correct, delta, userText, buzzedDuringReading: hostGame.buzzedDuringReading, celerity: celerityNow() });
    const scores = [...hostPlayers.values()].map((pp) => ({ id: pp.id, score: pp.score }));
    const counts = countsOf(p);
    host.broadcast({ type: 'graded', playerId: connId, correct, delta, userText, scores, close, counts });
    applyGradeLocal(connId, correct, delta, scores, userText, false, undefined, close, counts);

    if (correct) {
      hostReveal();
      return;
    }
    const remaining = [...hostPlayers.keys()].filter((id) => !hostGame.lockedOutIds.has(id));
    hostGame.buzzedConnId = null;
    game.liveTypingText = ''; game.liveTypingFrom = null;
    if (!remaining.length) {
      hostReveal();
      return;
    }
    const canResumeReading = hostGame.buzzedDuringReading && revealCtl && !revealCtl.isDone();
    if (canResumeReading) {
      // A wrong buzz mid-reading doesn't end the question: keep revealing
      // the rest of it for whoever's left.
      hostGame.phase = 'reading';
      host.broadcast({ type: 'phase', phase: 'reading', lockedOut: [...hostGame.lockedOutIds] });
      applyPhaseLocal('reading', [...hostGame.lockedOutIds]);
      syncRevealToState();
    } else {
      hostGame.phase = 'buzzwindow';
      host.broadcast({ type: 'phase', phase: 'buzzwindow', lockedOut: [...hostGame.lockedOutIds] });
      applyPhaseLocal('buzzwindow', [...hostGame.lockedOutIds]);
      const full = hostGame.currentFull;
      const fullDurationMs = full.qtype === 'bonus' ? BONUS_BUZZ_MS : TOSSUP_BUZZ_MS;
      // Resume the buzz-in countdown from where it was interrupted, rather
      // than restarting the whole question's buzz window at full duration.
      const ms = Math.max(AFTER_BUZZ_MS, hostGame.buzzwindowRemainingMs != null
        ? hostGame.buzzwindowRemainingMs
        : fullDurationMs);
      hostGame.buzzwindowRemainingMs = null;
      // Pass the ORIGINAL full duration as the bar's 100% reference (see
      // hostRunTimer) so picking up with, say, 12 of 20 seconds left shows a
      // partially-drained bar - the portion already spent before the first
      // buzz stays visibly "empty" - instead of rendering as a fresh full bar.
      hostRunTimer(ms, 'buzz', buzzWindowOver, Math.max(fullDurationMs, ms));
    }
  }

  // A player's answer counters as the coordinator has them, sent with every
  // grade so each screen (and whoever takes over the room) copies them
  // instead of counting on its own; an override then corrects them too.
  function countsOf(p) {
    if (!p) return null;
    return { correct: p.correct || 0, incorrect: p.incorrect || 0, negs: p.negs || 0, celSum: p.celSum || 0, celN: p.celN || 0 };
  }

  function hostOverrideLastGrade(requesterConnId) {
    // Players can only override their OWN answer (see canOverrideOwn). The
    // button/shortcut only shows when that's allowed, but a message straight
    // from a client could claim anything, so the host checks it again.
    const g = hostGame.gradesByConn.get(requesterConnId);
    const attempts = [...hostGame.gradesByConn].map(([playerId, gr]) => ({ playerId, correct: gr.correct }));
    if (!g || !SBMpRules.canOverrideOwn(attempts, requesterConnId, hostGame.overrideLocked)) return;
    const p = hostPlayers.get(requesterConnId);
    if (p) p.score -= g.delta;
    const nowCorrect = !g.correct;
    // "I was right" after someone else was graded correct: the question is
    // the requester's, so the other answer is marked wrong (no points, and
    // no penalty: they only got to answer because of the misgrade). Taking
    // the override back gives them their correct answer again.
    const regrade = (connId, gr, correct) => {
      const pp = hostPlayers.get(connId);
      const f = gr.celerity == null ? 1 : gr.celerity;
      if (pp) {
        pp.score += correct ? 4 : -4;
        pp.correct = Math.max(0, (pp.correct || 0) + (correct ? 1 : -1));
        pp.incorrect = Math.max(0, (pp.incorrect || 0) + (correct ? -1 : 1));
        pp.celSum = Math.max(0, (pp.celSum || 0) + (correct ? f : -f));
        pp.celN = Math.max(0, (pp.celN || 0) + (correct ? 1 : -1));
      }
      hostGame.gradesByConn.set(connId, { ...gr, correct, delta: correct ? 4 : 0, displacedBy: correct ? null : requesterConnId });
      return { type: 'graded', playerId: connId, correct, delta: correct ? 4 : 0, userText: gr.userText, override: true, by: requesterConnId, counts: countsOf(pp) };
    };
    const regraded = [];
    for (const [connId, gr] of [...hostGame.gradesByConn]) {
      if (connId === requesterConnId) continue;
      if (nowCorrect && gr.correct) regraded.push(regrade(connId, gr, false));
      else if (!nowCorrect && !gr.correct && gr.displacedBy === requesterConnId) regraded.push(regrade(connId, gr, true));
    }
    if (p) {
      const f = g.celerity == null ? 1 : g.celerity;
      // (a wrong answer that was only wrong because someone else took the
      // question counted as incorrect, not as a neg)
      const wrong = g.buzzedDuringReading && !g.displacedBy ? 'negs' : 'incorrect';
      if (nowCorrect) { p.correct = (p.correct || 0) + 1; p[wrong] = Math.max(0, (p[wrong] || 0) - 1); p.celSum = (p.celSum || 0) + f; p.celN = (p.celN || 0) + 1; }
      else { p[wrong] = (p[wrong] || 0) + 1; p.correct = Math.max(0, (p.correct || 0) - 1); p.celSum = Math.max(0, (p.celSum || 0) - f); p.celN = Math.max(0, (p.celN || 0) - 1); }
    }
    let delta = 0;
    if (nowCorrect) {
      delta = 4;
    } else {
      // Use THIS attempt's own buzz-timing context (captured when it was
      // originally graded), not whatever the most recent buzz happened to
      // be - otherwise overriding an earlier player's answer could apply
      // the wrong player's reading/buzz-window penalty.
      delta = g.buzzedDuringReading ? -4 : 0;
      hostGame.lockedOutIds.add(requesterConnId);
    }
    if (p) p.score += delta;
    const updated = { ...g, correct: nowCorrect, delta, displacedBy: null };
    hostGame.gradesByConn.set(requesterConnId, updated);
    hostGame.lastGrade = { connId: requesterConnId, correct: nowCorrect, delta, userText: g.userText };
    // Changed to correct: locked for everyone else. Taken back: unlocked.
    hostGame.overrideLocked = nowCorrect ? requesterConnId : false;
    game.overrideLocked = hostGame.overrideLocked;
    const scores = [...hostPlayers.values()].map((pp) => ({ id: pp.id, score: pp.score }));
    const counts = countsOf(p);
    host.broadcast({ type: 'graded', playerId: requesterConnId, correct: nowCorrect, delta, userText: g.userText, scores, override: true, overrideLocked: hostGame.overrideLocked, counts });
    applyGradeLocal(requesterConnId, nowCorrect, delta, scores, g.userText, true, hostGame.overrideLocked, undefined, counts);
    regraded.forEach((m) => {
      const out = { ...m, scores, overrideLocked: hostGame.overrideLocked };
      host.broadcast(out);
      applyGradeLocal(out.playerId, out.correct, out.delta, scores, out.userText, true, hostGame.overrideLocked, undefined, out.counts, out.by);
    });
    if (game.log.length) game.log[0].category = nowCorrect || regraded.some((m) => m.correct) ? 'correct' : 'incorrect';
    // (the log keeps each buzz's grade, for "I was right" on it later)
    if (game.log.length && game.log[0].idx === game.index && Array.isArray(game.log[0].attempts)) {
      game.log[0].attempts = game.attempts.map((a) => logAttempt(a));
      game.log[0].overrideLocked = pidOfConn(hostGame.overrideLocked);
    }
    host.broadcast({ type: 'logUpdate', log: game.log });
    if (nowCorrect && hostGame.phase !== 'reveal') hostReveal();
    fullRenderFromState();
  }

  function pidOfConn(connId) {
    if (!connId) return false;
    const p = hostPlayers.get(connId);
    return (p && p.pid) || false;
  }
  function logAttempt(a) {
    const gr = hostGame.gradesByConn.get(a.playerId);
    const p = hostPlayers.get(a.playerId);
    return {
      playerId: a.playerId, pid: (p && p.pid) || a.pid || null, playerName: a.playerName, userText: a.userText,
      correct: !!a.correct, close: !!a.close, at: a.at || 0,
      early: !!(gr && gr.buzzedDuringReading), celerity: gr && typeof gr.celerity === 'number' ? gr.celerity : 1,
      displacedBy: gr && gr.displacedBy ? pidOfConn(gr.displacedBy) || null : null,
    };
  }

  // "I was right" / "I was wrong" on an earlier question (idx), as on the
  // current one: only your own answer, and not once someone else has been
  // overridden to correct on it. Turned right, any other right answer on it
  // is marked wrong (without a penalty) and given back if you take it back.
  // Scores and counts follow, offline players' too; everyone is sent the
  // changed log entry and the new scores. Found by player ID (pid), since a
  // player's connection can have changed since.
  function playerByPid(pid) {
    return [...hostPlayers.values()].find((p) => p.pid === pid) || departedPlayers.get(pid) || null;
  }
  function hostOverridePast(connId, idx) {
    if (idx === game.index && hostGame.phase === 'reveal') { hostOverrideLastGrade(connId); return; }
    const entry = (game.log || []).find((e) => e && e.idx === idx);
    if (!entry || !Array.isArray(entry.attempts)) return;
    const req = hostPlayers.get(connId);
    const pid = req && req.pid;
    if (!pid) return;
    // Only your latest answer can be toggled (SBMpRules.latestOwnAnswerIdx),
    // and not once you've answered the question being read.
    if (SBMpRules.latestOwnAnswerIdx(game.log, pid) !== idx || hostGame.gradesByConn.has(connId)) return;
    const att = entry.attempts.filter((a) => a.pid === pid).pop();
    if (!att) return;
    const nowCorrect = !att.correct;
    const changes = [];
    const deltaOf = (a) => (a.correct ? 4 : (a.displacedBy || !a.early ? 0 : -4));
    const kindOf = (a) => (a.correct ? 'correct' : (a.displacedBy || !a.early ? 'incorrect' : 'negs'));
    const flip = (a, correct, displacedBy) => {
      const p = a.pid ? playerByPid(a.pid) : null;
      const f = typeof a.celerity === 'number' ? a.celerity : 1;
      const before = { delta: deltaOf(a), kind: kindOf(a) };
      a.correct = correct;
      a.displacedBy = displacedBy || null;
      const after = { delta: deltaOf(a), kind: kindOf(a) };
      if (p) {
        p.score = (p.score || 0) + after.delta - before.delta;
        p[before.kind] = Math.max(0, (p[before.kind] || 0) - 1);
        p[after.kind] = (p[after.kind] || 0) + 1;
        if (before.kind === 'correct') { p.celSum = Math.max(0, (p.celSum || 0) - f); p.celN = Math.max(0, (p.celN || 0) - 1); }
        if (after.kind === 'correct') { p.celSum = (p.celSum || 0) + f; p.celN = (p.celN || 0) + 1; }
      }
      changes.push({ pid: a.pid, name: a.playerName, correct, points: after.delta, celerity: f });
    };
    for (const a of entry.attempts) {
      if (a.pid === pid) continue;
      if (nowCorrect && a.correct) flip(a, false, pid);
      else if (!nowCorrect && !a.correct && a.displacedBy === pid) flip(a, true, null);
    }
    flip(att, nowCorrect, null);
    entry.overrideLocked = nowCorrect ? pid : false;
    entry.category = entry.attempts.some((a) => a.correct) ? 'correct' : 'incorrect';
    const msg = { type: 'pastGraded', idx, by: pid, changes, entry };
    host.broadcast(msg);
    broadcastLobby();
    applyPastGradedLocal(msg);
  }

  function hostReveal() {
    clearHostTimer();
    cancelBuzzRace();
    hostGame.phase = 'reveal';
    const full = hostGame.currentFull;
    const revealData = {
      // Prefer the MC choice's own full text over the separate answer-text
      // field, which is sometimes truncated in the source data - see
      // SBData.answerDisplayText.
      answerText: SBData.answerDisplayText(full), letter: full.answer.letter || null,
      accept: SBData.shownAccepts(full.answer), reject: full.answer.reject,
      // The packet link is sent with the answer, not with the question,
      // so nobody can open the packet before the answer is shown.
      sourceUrl: full.sourceUrl || null,
    };
    const grade = hostGame.lastGrade;
    const category = grade && grade.correct ? 'correct' : (hostGame.anyAttempt ? 'incorrect' : 'skipped');
    const answeredByPlayer = grade ? hostPlayers.get(grade.connId) : null;
    const logEntry = {
      question: sanitizeQuestion(full),
      answer: revealData,
      category,
      answeredBy: answeredByPlayer ? answeredByPlayer.name : null,
      userText: grade ? grade.userText : null,
      // every buzz on it, so someone who joins later sees them in the
      // history, with what a later "I was right" on it needs: the player's
      // ID, whether the buzz came while the question was read (a -4 when
      // wrong), its celerity, and who it was displaced by
      attempts: game.attempts.map((a) => logAttempt(a)),
      // which question of the room's run it was (the buzz lines' data-buzz-q)
      idx: game.index,
      overrideLocked: pidOfConn(hostGame.overrideLocked),
      at: Date.now(),
    };
    game.log.unshift(logEntry);
    host.broadcast({ type: 'reveal', ...revealData, logEntry });
    applyRevealLocal(revealData);
    broadcastLobby();
  }

  function hostRunTimer(ms, kind, onExpire, displayTotalMs) {
    clearHostTimer();
    // With the timer off, the buzz window has no end: Next moves on. (The
    // answer timer still runs, hidden, so nobody can stall the room.)
    if (kind === 'buzz' && !roomSetting('timer', true)) return;
    // displayTotalMs lets a resumed countdown (e.g. the buzz window picking
    // back up after a wrong answer) keep the bar's 100%-width reference at
    // the ORIGINAL full duration, rather than at just what's left. Without
    // this, resuming with (say) 12s left of a 20s window reset the bar's own
    // notion of "full" to 12s, so it rendered as a full bar instead of a
    // partially-drained one - it looked like a fresh countdown instead of a
    // pickup, hiding how much time had already been spent before the buzz.
    hostGame.totalMs = displayTotalMs != null ? displayTotalMs : ms;
    hostGame.remainingMs = ms; hostGame.timerKind = kind; hostGame.onExpire = onExpire;
    // Anchored to the wall clock (Date.now()), not to a running tally
    // decremented by a fixed 100ms per interval firing. A backgrounded /
    // inactive browser tab throttles setInterval - sometimes to once a
    // second or slower - and a fixed decrement would assume every
    // firing represented exactly 100ms of real time, so the host's own
    // countdown (and every tick it broadcasts) ran far too SLOW while its
    // tab was in the background. A non-host client interpolates smoothly
    // between ticks based on its own real elapsed time (see onClientTick),
    // so when one of those too-slow ticks finally arrived, it reported a
    // remaining time much HIGHER than what the client had already counted
    // down to on its own - the timer visibly jumping back up. Computing
    // remainingMs from actual elapsed time instead
    // means every tick, however late it fires, reports the true remaining
    // time - it can only ever count down for a client, never jump up.
    hostGame.timerRemainingAtAnchor = ms;
    hostGame.timerAnchorAt = Date.now();
    host.broadcast({ type: 'tick', remainingMs: ms, totalMs: hostGame.totalMs, kind });
    applyTickLocal(ms, hostGame.totalMs, kind);
    hostGame.timer = setInterval(() => {
      if (hostGame.paused) return;
      const elapsed = Date.now() - hostGame.timerAnchorAt;
      hostGame.remainingMs = Math.max(0, hostGame.timerRemainingAtAnchor - elapsed);
      if (hostGame.remainingMs <= 0) {
        hostGame.remainingMs = 0;
        host.broadcast({ type: 'tick', remainingMs: 0, totalMs: hostGame.totalMs, kind: hostGame.timerKind });
        applyTickLocal(0, hostGame.totalMs, hostGame.timerKind);
        clearInterval(hostGame.timer); hostGame.timer = null;
        const fn = hostGame.onExpire; hostGame.onExpire = null;
        if (fn) fn();
        return;
      }
      applyTickLocal(hostGame.remainingMs, hostGame.totalMs, hostGame.timerKind);
      // Broadcast on every firing (rather than every other one, as before)
      // - when the tab is throttled, firings are already sparse, and this
      // is exactly when corrections need to reach clients as soon as they
      // can, not be held back further by a cadence check on top of that.
      host.broadcast({ type: 'tick', remainingMs: hostGame.remainingMs, totalMs: hostGame.totalMs, kind: hostGame.timerKind });
    }, 100);
  }
  function clearHostTimer() {
    if (hostGame.timer) clearInterval(hostGame.timer);
    hostGame.timer = null; hostGame.onExpire = null;
  }

  function hostTogglePause() {
    if (hostGame.phase === 'lobby') return;
    hostGame.paused = !hostGame.paused;
    game.paused = hostGame.paused;
    // Buzzes not yet decided are dropped: buzz again after the pause.
    if (hostGame.paused && buzzRace) cancelBuzzRace();
    // Send the pause/resume flag itself before the tick below, so by the
    // time a client applies that tick it already knows whether to hold it
    // frozen or keep counting down from it.
    host.broadcast({ type: 'pauseState', paused: hostGame.paused });
    if (hostGame.timer) {
      if (hostGame.paused) {
        // Freeze the running timer's remaining time at this instant, so the
        // wall-clock-anchored countdown in hostRunTimer doesn't keep
        // counting down against Date.now() while paused.
        const elapsed = Date.now() - hostGame.timerAnchorAt;
        hostGame.timerRemainingAtAnchor = Math.max(0, hostGame.timerRemainingAtAnchor - elapsed);
        hostGame.remainingMs = hostGame.timerRemainingAtAnchor;
      } else {
        // Resuming: re-anchor to now, keeping the frozen remaining value.
        hostGame.timerAnchorAt = Date.now();
      }
      // The interval that normally drives ticks skips its body entirely
      // while paused (see hostRunTimer), so nothing pushes the freshly
      // frozen value out on its own. Push one now so the host's own render
      // and every client's game.lastTick reflect the frozen time right
      // away, instead of showing whatever was last ticked up to 100ms ago.
      host.broadcast({ type: 'tick', remainingMs: hostGame.remainingMs, totalMs: hostGame.totalMs, kind: hostGame.timerKind });
      applyTickLocal(hostGame.remainingMs, hostGame.totalMs, hostGame.timerKind);
    }
    syncRevealToState();
    fullRenderFromState();
  }

  // Anyone can skip a question that's still being read / open for buzzing
  // (not once someone's actively answering) - jumps straight to reveal with
  // no grade, same as the timer naturally expiring with nobody buzzing in.
  function hostSkipQuestion() {
    if (hostGame.phase !== 'reading' && hostGame.phase !== 'buzzwindow') return;
    // Skipping a paused question goes on unpaused.
    if (hostGame.paused) {
      hostGame.paused = false; game.paused = false;
      host.broadcast({ type: 'pauseState', paused: false });
      syncRevealToState();
    }
    hostReveal();
  }

  /* ---- host applies its own broadcasts to its local render state (host is also a player) ---- */
  function applyQuestionLocal(index, total, sanitized) {
    if (window.SBQuestionStats) SBQuestionStats.flush(); // the last question's play is final
    hideSettingsOnPhone();
    game.index = index; game.total = total; game.question = sanitized;
    if (sanitized && sanitized.id != null && !game.asked.includes(sanitized.id)) game.asked.push(sanitized.id);
    game.phase = 'reading'; game.buzzedPlayerId = null; game.lockedOut = new Set();
    game.lastGrade = null; game.attempts = [];
    game.overrideLocked = false;
    // (The chat box keeps the keyboard if you're typing in it when the
    // question starts: it used to be blurred here, and the rest of what you
    // typed then went to the page as shortcuts, Space buzzing. Enter sends
    // the message and Esc closes the box; then the shortcuts work.)
    fullRenderFromState();
  }
  function applyPhaseLocal(phase, lockedOut) {
    game.phase = phase;
    if (lockedOut) game.lockedOut = new Set(lockedOut);
    game.buzzedPlayerId = null;
    fullRenderFromState();
  }
  function playerName(id) {
    const p = game.players.find((pp) => pp.id === id);
    return p ? p.name : (id === myState.myId ? myState.myName : 'Player');
  }
  // The share of the question read at the current buzz (1 once it's all out).
  function celerityNow() { return typeof game.buzzCelerity === 'number' ? game.buzzCelerity : 1; }
  function applyBuzzLocal(playerId, celerity) {
    game.buzzCelerity = typeof celerity === 'number' && celerity >= 0 && celerity <= 1 ? celerity : 1;
    game.buzzedPlayerId = playerId; game.phase = 'answering';
    game.liveTypingText = ''; game.liveTypingFrom = null;
    // A live line with a Buzz chip and what they type (no separate
    // "Bob buzzed" line: the chip already says so).
    liveBuzzLine(playerId, playerName(playerId));
    fullRenderFromState();
  }
  // by: the player whose own override changed this player's grade (their
  // "I was right" takes the question from whoever was graded correct).
  function applyGradeLocal(playerId, correct, delta, scores, userText, isOverride, overrideLocked, close, counts, by) {
    scores.forEach((s) => { const pl = game.players.find((p) => p.id === s.id); if (pl) pl.score = s.score; });
    const pl = game.players.find((pp) => pp.id === playerId);
    const cleanCounts = counts && typeof counts === 'object'
      && ['correct', 'incorrect', 'negs', 'celSum', 'celN'].every((k) => typeof counts[k] === 'number' && isFinite(counts[k]) && counts[k] >= 0);
    if (pl && cleanCounts) {
      ['correct', 'incorrect', 'negs', 'celSum', 'celN'].forEach((k) => { pl[k] = counts[k]; });
    } else if (pl && !isOverride) {
      // (From a coordinator running an older copy, which sends no counters.)
      if (correct) { pl.correct = (pl.correct || 0) + 1; pl.celSum = (pl.celSum || 0) + celerityNow(); pl.celN = (pl.celN || 0) + 1; } else if (delta < 0) pl.negs = (pl.negs || 0) + 1; else pl.incorrect = (pl.incorrect || 0) + 1;
    }
    if (!correct && !roomSetting('rebuzz', false)) game.lockedOut.add(playerId);
    // The answer clock is over once the answer is graded: back to 0, not
    // stopped on (or still counting down from) what was left of it while
    // the question reads on after a wrong interrupt. A buzz window that
    // picks up again sends its own tick after this.
    if (!isOverride) hideTimer();
    game.lastGrade = { playerId, correct, userText };
    if (isOverride && correct && !by && playerId === myState.myId && window.SBReports && game.question) {
      SBReports.logOverride((SBData.byId && SBData.byId.get(game.question.id)) || game.question, userText, 'mp');
    }
    if (isOverride) {
      recolorBuzzLine(playerId, correct); renderOverrideLinkSoon();
      // (Someone else's override changing this player's grade gets no line:
      // the colours and scores show it.)
      // A player flipping their answer on this question back and forth
      // rewrites the line on top ("changed their answer to ...") rather than
      // adding another; a change on another question always gets its own
      // line (until December 9, 2026 any of the player's lines on top was
      // rewritten, whichever question it was about).
      if (!by || by === playerId) {
        const key = `${playerId}:${game.index}`;
        const top = historyEl().firstElementChild;
        const li = logEvent(playerName(playerId), `changed their answer to ${correct ? 'correct' : 'incorrect'}`);
        li.dataset.answerChange = key;
        if (top && top.dataset.answerChange === key) top.remove();
      }
    }
    else finishBuzzLine(playerId, playerName(playerId), correct, userText, close);
    if (overrideLocked !== undefined) game.overrideLocked = overrideLocked || false;
    // Find THIS player's own attempt row to update, rather than assuming an
    // override always targets whichever attempt happens to be last in the
    // list - a player who buzzed earlier (not last) can now override their
    // own answer too, and each player has at most one attempt per question.
    const existing = isOverride ? game.attempts.find((a) => a.playerId === playerId) : null;
    if (existing) {
      existing.correct = correct;
    } else {
      const p = game.players.find((pp) => pp.id === playerId);
      game.attempts.push({ playerId, playerName: p ? p.name : '?', userText, correct, close: !!close, early: celerityNow() < 1, at: Date.now() });
    }
    renderPlayerList(document.getElementById('mpPlayerList'));
    renderBuzzStatus();
    // Your own answers go to your account's stats.
    if (playerId === myState.myId && game.question && window.SBAccount) {
      recordMyAnswer(correct ? 'correct' : 'incorrect', isOverride, { points: correct ? 4 : (delta < 0 ? -4 : 0), celerity: 1 - celerityNow() });
    }
    // And to the question's community stats (a −4 is an interrupt).
    if (playerId === myState.myId && game.question && window.SBQuestionStats) {
      const play = SBQuestionStats.track(game.question, 'mp', correct ? 'correct' : (delta < 0 ? 'neg' : 'incorrect'), correct ? 1 - celerityNow() : null, game.index);
      if (play) myPlays.set(game.index, play);
    }
  }
  // Your community-stats play for each question, by index, so a change on
  // an earlier question reaches the stats too.
  const myPlays = new Map();
  // One row per question in your account's stats, for how the question
  // ended for you: a wrong answer then a correct rebuzz ends correct, and an
  // override changes it either way. A question you never buzzed on counts as
  // skipped when it's revealed.
  let statsRecordedFor = null;
  let statsAttempt = null;
  // extra: the points and celerity saved with it (see SBAccount.recordAnswer).
  function recordMyAnswer(result, isOverride, extra) {
    const key = game.question.id + ':' + game.index;
    if (statsRecordedFor === key) {
      if (!statsAttempt || statsAttempt.result === result) return;
      // Later attempts only improve it; an override can go either way.
      if (isOverride || result === 'correct') statsAttempt.update(result, extra);
      return;
    }
    statsRecordedFor = key;
    statsAttempt = SBAccount.recordAnswer(game.question, result, 'mp', extra);
    if (statsAttempt) myAnswers.set(game.index, statsAttempt);
  }
  // Your account's record of each question you answered, by its index, so
  // "I was right" on an earlier question changes it too.
  const myAnswers = new Map();
  function applyPastGradedLocal(msg) {
    if (!msg || typeof msg.idx !== 'number' || !Array.isArray(msg.changes)) return;
    const i = (game.log || []).findIndex((e) => e && e.idx === msg.idx);
    if (i >= 0 && msg.entry && typeof msg.entry === 'object') game.log[i] = msg.entry;
    const entry = i >= 0 ? game.log[i] : null;
    msg.changes.forEach((c) => {
      const line = [...historyEl().querySelectorAll('li[data-buzz-q]')]
        .find((x) => x.dataset.buzzQ === String(msg.idx) && x.dataset.buzzPid === c.pid);
      if (line) paintBuzzLine(line, !!c.correct);
      if (c.pid === myState.pid) {
        const rec = myAnswers.get(msg.idx);
        if (rec) rec.update(c.correct ? 'correct' : 'incorrect', { points: c.points, celerity: c.correct ? 1 - c.celerity : null });
        const play = myPlays.get(msg.idx);
        if (play) play.change(c.correct ? 'correct' : (c.points < 0 ? 'neg' : 'incorrect'), c.correct ? 1 - c.celerity : null);
        if (c.correct && msg.by === myState.pid && window.SBReports && entry && entry.question) {
          const att = (entry.attempts || []).filter((a) => a.pid === c.pid).pop();
          SBReports.logOverride((SBData.byId && SBData.byId.get(entry.question.id)) || entry.question, att ? att.userText : '', 'mp');
        }
      }
    });
    const by = msg.changes.find((c) => c.pid === msg.by);
    // The same player flipping the same earlier answer again rewrites the
    // line on top rather than adding another; a different question gets a
    // new line.
    if (by) {
      const key = `${by.pid}:${msg.idx}`;
      const top = historyEl().firstElementChild;
      const li = logEvent(by.name || 'Player', `changed their answer to ${by.correct ? 'correct' : 'incorrect'}`);
      li.dataset.pastAnswerChange = key;
      if (top && top.dataset.pastAnswerChange === key) top.remove();
    }
    renderPlayerList(document.getElementById('mpPlayerList'));
    renderOverrideLinkSoon();
  }
  function applyRevealLocal(revealData) {
    // A question read in full that nobody got, and you didn't buzz on: no
    // answer from you, for its community stats.
    if (game.question && window.SBQuestionStats && game.phase === 'buzzwindow'
        && !game.attempts.some((a) => a.playerId === myState.myId || a.correct)) {
      SBQuestionStats.track(game.question, 'mp', 'unanswered', null, game.index);
    }
    game.phase = 'reveal'; game.lastRevealData = revealData;
    if (game.question && window.SBAccount && !game.attempts.some((a) => a.playerId === myState.myId)) recordMyAnswer('skipped', false, { points: 0, celerity: null });
    fullRenderFromState();
  }
  function applyTickLocal(remainingMs, totalMs, kind) {
    game.lastTick = { remainingMs, totalMs, kind };
    renderTick(remainingMs, totalMs, kind);
  }
  // The questions ran out: back to before the first question, with the
  // same alert Play gives (after the screen has been redrawn).
  function applyEndOfQuestionsLocal(mode) {
    if (revealCtl) { revealCtl.stop(); revealCtl = null; }
    stopClientTickLoop();
    Object.assign(game, { phase: 'lobby', question: null, index: -1, buzzedPlayerId: null, lockedOut: new Set(), lastGrade: null, attempts: [], overrideLocked: false, lastRevealData: null, paused: false, lastTick: null, asked: [] });
    fullRenderFromState();
    const text = mode === 'none' ? 'No questions found' : mode === 'set' ? 'You have reached the end of the set' : 'You have reached the end of the questions that match the room\'s settings';
    // On the page, not window.alert: a browser alert freezes the tab, and
    // when that tab runs the game every timer and message in the room stops
    // with it until OK is clicked.
    setTimeout(() => SBSite.alert(text), 50);
  }

  /* ================= THE ROOM ================= */
  // A room belongs to nobody. Every player is connected to every other
  // (SBPeer.makeMesh) and keeps the whole live game: players, scores, the
  // players who've left, the log, the chat, the settings, and where the
  // current question stands (phase, buzzes, timers). One player, the
  // longest-standing one still here, rules on buzzes, timers and grading -
  // the "coordinator", which is what the host* functions above do. When they
  // leave, everyone already agrees on who's next (SBMpRules.pickCoordinator),
  // and that player carries on from their own copy at once, mid-question
  // included. Anyone who leaves is simply taken off the leaderboard, their
  // score kept for if they come back.
  //
  // The room's code is only its door: the coordinator holds that peer ID and
  // answers newcomers with the list of players to connect to.
  let client = null;
  let mesh = null;
  let term = 0;
  let coordinatorId = null;
  // The coordinator's last word on what the other players can't see for
  // themselves (penalty context, per-player grades); see engineSnapshot.
  let followerEngine = null;
  // Who's connected and what they joined as (from their 'join').
  const memberInfo = new Map();
  let doorLoopRunning = false;
  const DOOR_RETRY_MS = 3000;
  const DOOR_ATTEMPTS = 40;

  // Messages a coordinator sends carry its term, and all but the frequent
  // ones carry the engine state, so whoever takes over next is never more
  // than one message behind.
  const NO_ENGINE = new Set(['tick', 'typing', 'chat']);
  function engineSnapshot() {
    return {
      buzzedDuringReading: hostGame.buzzedDuringReading,
      anyAttempt: hostGame.anyAttempt,
      buzzwindowRemainingMs: hostGame.buzzwindowRemainingMs,
      grades: [...hostGame.gradesByConn],
    };
  }
  function stamp(msg) {
    const out = { ...msg, term };
    // Handed the game (see handOffTo): the term's messages say by whom, so a
    // player who hears from this one before hearing about the handoff can
    // keep them until they do.
    if (handoffFrom && term === handoffTerm) out.hf = handoffFrom;
    if (!NO_ENGINE.has(msg.type)) out.eng = engineSnapshot();
    return out;
  }
  const hostLink = {
    broadcast(msg) { if (mesh) mesh.broadcast(stamp(msg)); },
    sendTo(id, msg) { if (mesh) mesh.send(id, stamp(msg)); },
  };
  const clientLink = {
    send(msg) { if (mesh && coordinatorId) mesh.send(coordinatorId, msg); },
  };

  function isUp(id) { return !!mesh && (id === mesh.id || mesh.isUp(id)); }
  function memberOrder() {
    return SBMpRules.coordinatorOrder(game.players.map((p) => p.id), [...memberInfo.keys(), mesh ? mesh.id : null].filter(Boolean));
  }

  // This player's connection: made once, as early as there's reason to (the
  // lobby makes it ahead of time, so a room opens without waiting for it).
  // Its TURN logins are asked for alongside (see SBPeer.makeMesh).
  const DISCONNECTED_TEXT = 'Disconnected from server';
  let connectionTimer = null;
  let connectionLost = false;
  // While this player's connection is lost, buzzing, answering, starting,
  // skipping, pausing, chat and overriding one's own answer (since December
  // 14, 2026) do nothing but show "Disconnected from
  // server" again, as on QB Reader, where nothing reaches the room until
  // the connection is back. Until December 6, 2026 they all worked: a
  // player cut off from everyone carries on the room from their own copy
  // (takeOver), as when whoever ran it leaves, so they could play on alone
  // in a copy nobody else saw, and lose it all on getting back.
  function cutOff() {
    if (!connectionLost || !myState.role) return false;
    SBSite.alert(DISCONNECTED_TEXT);
    return true;
  }
  function openMesh() {
    if (!mesh) {
      mesh = SBPeer.makeMesh({
        onMessage: onMeshMessage,
        onLeave: onMemberLeft,
        // As QB Reader does when its connection to the room drops: a
        // message in a dialog on the page, with an OK button.
        onDisconnect: () => { connectionLost = true; if (myState.role) SBSite.alert(DISCONNECTED_TEXT); },
        // Reconnected: the "Disconnected" dialog, if still up, goes away,
        // and a player who was carrying on the room alone (cut off from
        // everyone, see cutOff) finds the room again, however long they
        // were away (keepDoor gives up after a couple of minutes).
        onReconnect: () => {
          connectionLost = false;
          if (myState.role === 'host') keepDoor();
          const el = document.getElementById('alert-modal');
          const text = document.getElementById('alert-modal-text');
          if (el && el.classList.contains('show') && text && text.textContent === DISCONNECTED_TEXT) SBSite.hideModal(el);
        },
        doorInfo: () => ({ players: game.players.length, coordinator: coordinatorId, term, now: Date.now() }),
      });
      // (Once: a connection that failed and is made again keeps this one.)
      if (!connectionTimer) connectionTimer = setInterval(connectionTick, HANDOFF_CHECK_MS);
    }
    return mesh.ready;
  }

  function onMeshMessage(from, data) {
    if (!data || typeof data !== 'object' || typeof data.type !== 'string') return;
    if (data.type === 'chatLive') {
      // Straight from the player typing it, not through the game's runner.
      const cid = SBMpRules.cleanChatId(data.cid);
      if (cid && data.text === null) renderLiveChat(from, cid, null);
      else if (cid && typeof data.text === 'string') renderLiveChat(from, cid, data.text.slice(0, SBMpRules.LIMITS.chat));
      return;
    }
    if (data.type === 'typingLive') {
      // Straight from the player answering; anyone else's is ignored.
      if (game.phase !== 'answering' || from !== game.buzzedPlayerId || from === myState.myId) return;
      if (typeof data.text !== 'string' || !Number.isInteger(data.seq)) return;
      applyLiveTyping(from, data.text.slice(0, SBMpRules.LIMITS.answer), data.seq);
      return;
    }
    if (data.type === 'fwd') {
      // A player's message passed on by whoever handed this player the game
      // (see handOffTo): handled as if it had come straight from them.
      if (myState.role === 'host') {
        if (from === handoffFrom && Date.now() - handoffAt < 2 * HANDOFF_FORWARD_MS && typeof data.from === 'string' && data.msg && typeof data.msg === 'object') handleHostMessage(data.from, data.msg);
      } else keepIntent(from, data);
      return;
    }
    if (data.type === 'join') {
      const msg = SBMpRules.cleanHostMessage(data, SBData.meta);
      if (!msg) return;
      memberInfo.set(from, { name: msg.name, pid: msg.pid || null });
      if (myState.role === 'host') handleHostMessage(from, msg);
      return;
    }
    if ('term' in data) {
      // From a coordinator: follow it, or ignore it (see acceptsCoordinator).
      if (!SBMpRules.acceptsCoordinator({ term, coordinatorId, order: memberOrder(), isUp }, from, data.term)) {
        if (data.hf && data.hf === coordinatorId && data.term === term + 1) stashForHandoff(from, data);
        return;
      }
      if (from !== coordinatorId || data.term !== term) followCoordinator(from, data.term);
      // The player handed the game has taken it.
      if (handoffWatch && from === handoffWatch.to && data.term >= handoffWatch.term) { clearTimeout(handoffWatch.timer); handoffWatch = null; }
      if (data.eng) followerEngine = data.eng;
      handleClientMessage(data);
      return;
    }
    if (myState.role === 'host') { handleHostMessage(from, data); return; }
    // Meant for whoever runs the game, which this player isn't (any more,
    // or yet): just handed over, it goes on to the new one; otherwise it's
    // kept a moment, in case the game is being handed to this player.
    if (handedOffTo && Date.now() - handedOffTo.at < HANDOFF_FORWARD_MS && mesh) mesh.send(handedOffTo.to, { type: 'fwd', from, msg: data });
    else keepIntent(from, data);
  }

  function followCoordinator(id, newTerm) {
    if (myState.role === 'host' && mesh) {
      clearHostTimer();
      cancelBuzzRace();
      mesh.releaseDoor();
    }
    term = newTerm;
    coordinatorId = id;
    myState.role = 'client';
    host = null;
    client = clientLink;
    markRole();
  }

  /* ----- Handing the game to the best-connected player -----
     Everyone else's screen waits on the coordinator's connection (every
     buzz, grade and tick goes through it), so the coordinator should be
     whoever is best connected to everyone, not just whoever has been in the
     room longest. Every HANDOFF_CHECK_MS each player reports their round
     trips to the others (from SBPeer's pings) to the coordinator, which
     works out each player's average to everyone (SBMpRules.pickBestConnected).
     When someone else would clearly do better (worthHandingOff) at
     HANDOFF_STRIKES checks in a row, it hands the game over between
     questions: it says so ('handoff'), follows them at once, and they carry
     on from their own copy of the game (takeOver), as when a coordinator
     leaves. Only with three or more players (with two, each is as far from
     the other), only when every player reports (an older copy of the page
     doesn't, and wouldn't follow), and at most once per HANDOFF_COOLDOWN_MS.
     Nobody else sees anything change. */
  const HANDOFF_CHECK_MS = 10 * 1000;
  const HANDOFF_STRIKES = 2;
  const HANDOFF_COOLDOWN_MS = 2 * 60 * 1000;
  let lastHandoffAt = 0;
  let handoffFrom = null; let handoffTerm = null;
  let handoffStrikes = { id: null, n: 0 };
  const pingReports = new Map(); // player -> { rtts, bank, at }
  let handoffStash = [];
  // Making sure a handoff can't lose the game or a message:
  //  - whoever hands the game over passes on what players send it for
  //    HANDOFF_FORWARD_MS after ('fwd'), since they may not have heard yet;
  //  - the player handed it keeps what reaches it shortly before it hears
  //    (keepIntent), and handles it once it has taken over;
  //  - if the player handed it isn't heard from within HANDOFF_WATCH_MS
  //    (they never got the message, or their connection went), everyone
  //    picks the next coordinator as when one leaves, without them.
  const HANDOFF_FORWARD_MS = 5000;
  const HANDOFF_WATCH_MS = 8000;
  let handedOffTo = null; // { to, at }, by whoever handed the game over
  let handoffAt = 0; // when this player was handed it
  let handoffWatch = null; // { to, term, timer }
  let intentStash = [];
  function keepIntent(from, data) {
    const now = Date.now();
    intentStash = intentStash.filter((x) => now - x.at < 2 * HANDOFF_FORWARD_MS).slice(-50);
    intentStash.push({ from, data, at: now });
  }
  function watchHandoff(to, newTerm) {
    if (handoffWatch) clearTimeout(handoffWatch.timer);
    const w = { to, term: newTerm, timer: null };
    w.timer = setTimeout(() => {
      if (handoffWatch !== w) return;
      handoffWatch = null;
      if (myState.role !== 'client' || coordinatorId !== to || term !== newTerm) return;
      const next = SBMpRules.pickCoordinator(memberOrder().filter((x) => x !== to), isUp);
      if (!next || next === mesh.id) { if (bankLoaded()) takeOver(); } else coordinatorId = next; // their first message has a newer term
    }, HANDOFF_WATCH_MS);
    handoffWatch = w;
  }
  function markRole() {
    document.documentElement.dataset.mpRole = myState.role || '';
  }
  function myRtts() {
    const out = {};
    if (mesh) mesh.memberIds().forEach((id) => { const v = mesh.rtt(id); if (v != null) out[id] = v; });
    return out;
  }
  function connectionTick() {
    if (!mesh || !myState.role) return;
    if (myState.role === 'client') {
      if (client) client.send({ type: 'pings', rtts: myRtts(), bank: bankLoaded() });
      return;
    }
    hostConsiderHandoff();
  }
  function hostConsiderHandoff() {
    const now = Date.now();
    const reset = () => { handoffStrikes = { id: null, n: 0 }; };
    const ids = [mesh.id, ...[...hostPlayers.keys()].filter((id) => id !== mesh.id && isUp(id))];
    if (ids.length < 3 || ids.slice(1).some((id) => { const r = pingReports.get(id); return !r || now - r.at > 3 * HANDOFF_CHECK_MS; })) { reset(); return; }
    const rtt = (a, b) => {
      if (a === mesh.id) return mesh.rtt(b);
      const r = pingReports.get(a);
      return r && typeof r.rtts[b] === 'number' ? r.rtts[b] : null;
    };
    const { best, ms } = SBMpRules.pickBestConnected(ids, rtt);
    if (!best || best === mesh.id || !pingReports.get(best).bank || !SBMpRules.worthHandingOff(ms[mesh.id], ms[best])) { reset(); return; }
    handoffStrikes = handoffStrikes.id === best ? { id: best, n: handoffStrikes.n + 1 } : { id: best, n: 1 };
    // Between questions only, and not again too soon.
    if (handoffStrikes.n < HANDOFF_STRIKES || now - lastHandoffAt < HANDOFF_COOLDOWN_MS) return;
    if ((hostGame.phase !== 'lobby' && hostGame.phase !== 'reveal') || hostGame.waitingForBank) return;
    handOffTo(best);
  }
  function handOffTo(id) {
    lastHandoffAt = Date.now();
    handoffStrikes = { id: null, n: 0 };
    pingReports.clear();
    host.broadcast({ type: 'handoff', to: id });
    followCoordinator(id, term + 1);
    handedOffTo = { to: id, at: Date.now() };
    watchHandoff(id, term);
  }
  // A 'handoff' from the coordinator (handleClientMessage).
  function onHandoff(to) {
    lastHandoffAt = Date.now();
    if (to === mesh.id) {
      handoffFrom = coordinatorId;
      handoffTerm = term + 1;
      handoffAt = Date.now();
      handoffStash = [];
      // Take over, then handle what players sent meanwhile.
      const take = () => {
        takeOver();
        const kept = intentStash;
        intentStash = [];
        kept.forEach((x) => onMeshMessage(x.from, x.data));
      };
      if (bankLoaded()) take();
      else SBData.load().then(() => { if (myState.role === 'client' && coordinatorId === handoffFrom) take(); }).catch(() => {});
      return;
    }
    followCoordinator(to, term + 1);
    watchHandoff(to, term);
    // What the new coordinator sent before this arrived.
    const kept = handoffStash.filter((x) => x.from === to && x.data.term === term);
    handoffStash = [];
    kept.forEach((x) => onMeshMessage(x.from, x.data));
  }
  function stashForHandoff(from, data) {
    const now = Date.now();
    handoffStash = handoffStash.filter((x) => now - x.at < 10000).slice(-100);
    handoffStash.push({ from, data, at: now });
  }

  function onMemberLeft(id) {
    memberInfo.delete(id);
    const live = liveChatEls.get(id);
    if (live) { live.remove(); liveChatEls.delete(id); }
    if (!mesh || !myState.role) return;
    if (myState.role === 'host') {
      hostPlayerLeft(id);
      return;
    }
    if (id !== coordinatorId) return;
    const next = SBMpRules.pickCoordinator(memberOrder().filter((x) => x !== id), isUp);
    if (!next || next === mesh.id) {
      // Running the game needs the question bank; a player who has only
      // just come in may still be loading it.
      if (bankLoaded()) takeOver();
      else SBData.load().then(() => { if (myState.role === 'client' && coordinatorId === id) takeOver(); }).catch(() => {});
    } else coordinatorId = next; // they take over; their first message has a newer term
  }

  // Carry on the room from this player's own copy, exactly where it stands.
  function takeOver() {
    admitted = true;
    doneConnecting();
    term += 1;
    coordinatorId = mesh.id;
    myState.role = 'host';
    markRole();
    pingReports.clear();
    handoffStrikes = { id: null, n: 0 };
    if (handoffWatch) { clearTimeout(handoffWatch.timer); handoffWatch = null; }
    host = hostLink;
    client = null;
    const tick = game.lastTick;
    stopClientTickLoop();

    // Players: whoever's still connected stays; anyone else has left.
    const gone = [];
    hostPlayers.clear();
    departedPlayers.clear();
    (game.departed || []).forEach((d) => { if (d && d.pid) departedPlayers.set(d.pid, { ...d }); });
    game.players.forEach((p) => {
      if (isUp(p.id)) hostPlayers.set(p.id, { id: p.id, name: p.name, score: p.score, correct: p.correct || 0, incorrect: p.incorrect || 0, celSum: p.celSum || 0, celN: p.celN || 0, negs: p.negs || 0, connId: p.id, pid: p.pid || null, owner: !!p.owner });
      else if (p.id !== mesh.id) { gone.push(p.name); if (p.pid) markOffline(p); }
    });
    if (!hostPlayers.has(mesh.id)) addPlayer(mesh.id, myState.myName, myState.pid);
    memberInfo.forEach((info, id) => { if (isUp(id) && !hostPlayers.has(id)) addPlayer(id, info.name, info.pid); });
    hostChat.length = 0;
    hostChat.push(...chatMirror);

    // The questions still to come: the room's settings, minus what's been asked.
    if (activeFilterState) withLobbySubjects(activeFilterState);
    const filters = activeFilterState || lobbyFilters(myState.publicLobby || { subjects: SBData.meta.subjects.map((x) => x.key) });
    if (!activeFilterState) activeFilterState = copyFilters(filters);
    const asked = new Set(game.asked);
    const cur = game.question && SBData.byId.get(game.question.id);
    if (cur) asked.add(cur.id);
    // Nothing left is nothing left: the room reaches the end of the
    // questions, as it would have, and starts again only with Start.
    const tail = queueFor(filters).filter((q) => !asked.has(q.id));
    const playing = cur && game.phase !== 'lobby';
    const eng = followerEngine || {};
    clearHostTimer();
    Object.assign(hostGame, {
      queue: playing ? [cur].concat(tail) : tail,
      queueStale: false,
      index: playing ? 0 : -1,
      phase: playing ? game.phase : 'lobby',
      currentFull: playing ? cur : null,
      buzzedConnId: game.buzzedPlayerId || null,
      buzzedDuringReading: !!eng.buzzedDuringReading,
      anyAttempt: !!eng.anyAttempt || game.attempts.length > 0,
      buzzwindowRemainingMs: typeof eng.buzzwindowRemainingMs === 'number' ? eng.buzzwindowRemainingMs : null,
      lockedOutIds: new Set(game.lockedOut),
      gradesByConn: new Map(Array.isArray(eng.grades) ? eng.grades : []),
      overrideLocked: game.overrideLocked || false,
      paused: !!game.paused,
      lastGrade: game.lastGrade ? { connId: game.lastGrade.playerId, correct: game.lastGrade.correct, delta: 0, userText: game.lastGrade.userText } : null,
    });
    game.total = hostGame.queue.length;

    // Pick the question up where it is.
    const left = (kind) => (tick && tick.kind === kind ? tick.remainingMs : null);
    if (hostGame.phase === 'reading') {
      if (!revealCtl || revealCtl.isDone()) hostStartBuzzWindow();
    } else if (hostGame.phase === 'buzzwindow') {
      const full = cur.qtype === 'bonus' ? BONUS_BUZZ_MS : TOSSUP_BUZZ_MS;
      hostRunTimer(left('buzz') ?? full, 'buzz', buzzWindowOver, tick ? tick.totalMs : full);
    } else if (hostGame.phase === 'answering') {
      const who = hostGame.buzzedConnId;
      if (who && hostPlayers.has(who)) hostRunTimer(left('answer') ?? ANSWER_MS, 'answer', () => answerTimeUp(who), ANSWER_MS);
      else buzzedPlayerGone(who);
    }
    broadcastLobby();
    // The player who was running the game left like anyone else: say so
    // (until December 22, 2026 only the others' leaving got its line).
    gone.forEach((name) => hostBroadcastChat('SYSTEM', name, 'left the game', true));
    keepDoor();
  }

  function addPlayer(id, name, pid) {
    const pidInUse = pid && [...hostPlayers.values()].some((p) => p.pid === pid);
    const back = pid && !pidInUse ? departedPlayers.get(pid) : null;
    if (back) departedPlayers.delete(pid);
    hostPlayers.set(id, { id, name: uniqueName(name, id), score: back ? back.score : 0, correct: back ? back.correct || 0 : 0, incorrect: back ? back.incorrect || 0 : 0, celSum: back ? back.celSum || 0 : 0, celN: back ? back.celN || 0 : 0, negs: back ? back.negs || 0 : 0, connId: id, pid: pidInUse ? null : (pid || null) });
  }

  // The coordinator holds the room's code, so newcomers can find the room.
  // When it changes hands, the old holder's ID can take a while to free up
  // (up to a minute if they dropped off rather than leaving), so keep
  // trying. If someone else answers on it, this player has been cut off
  // from the room: rejoin it, score and all.
  async function keepDoor() {
    if (doorLoopRunning) return;
    doorLoopRunning = true;
    try {
      for (let i = 0; i < DOOR_ATTEMPTS && myState.role === 'host' && mesh && !mesh.holdsDoor(); i++) {
        try {
          await mesh.claimDoor(myState.roomId);
          if (myState.role !== 'host') mesh.releaseDoor();
          return;
        } catch (err) {
          if (err && err.type === 'unavailable-id' && myState.role === 'host') {
            try {
              const info = await mesh.join(myState.roomId, { onLateLink: (id) => { if (lastJoinMsg && mesh) mesh.send(id, lastJoinMsg); } });
              if (info.coordinator && info.coordinator !== mesh.id && !hostPlayers.has(info.coordinator) && myState.role === 'host') {
                rejoinRoom(info);
                return;
              }
            } catch (e) { /* nobody there yet */ }
          }
        }
        await sleep(DOOR_RETRY_MS);
      }
    } finally {
      doorLoopRunning = false;
    }
  }
  function rejoinRoom(info) {
    setRoomClock(info);
    followCoordinator(info.coordinator, typeof info.term === 'number' ? info.term : term);
    sendJoin(myState.myName);
  }

  // A player who leaves while answering just stops answering: no penalty,
  // and the question goes on for everyone else.
  function buzzedPlayerGone(connId) {
    hostGame.buzzedDuringReading = false;
    hostApplyGrade(connId, false, '', false);
  }
  function answerTimeUp(connId) {
    let text = game.liveTypingFrom === connId ? game.liveTypingText : '';
    if (connId === myState.myId) text = document.getElementById('mpAnswerInput').value;
    hostHandleAnswer(connId, text);
  }

  // The room's key in the room list: its name, or pub-<key> for a built-in room.
  function roomKey() { return myState.publicLobby ? SBRooms.key('', myState.publicLobby.key) : myState.roomName; }

  function enterRoomAs(roomId, name, lobby) {
    // A link straight into a room leaves the question bank (tens of MB on a
    // first visit) until the room is reached, so its download doesn't
    // compete with connecting. Now it starts: at low priority for a player
    // who joined someone else's game (needed only to take the game over),
    // at once for whoever runs it.
    SBData.load({ lowPriority: myState.role !== 'host' }).catch(() => {});
    myState.myId = mesh.id;
    myState.myName = name;
    myState.publicLobby = lobby || null;
    myState.roomId = roomId;
    enterGameScreen();
    showRoomCode();
    document.getElementById('mpUsername').value = name;
    // Put the room in the address bar, so reloading rejoins it and the URL
    // can be shared as is.
    try { history.replaceState(null, '', inviteLink()); } catch (e) { /* e.g. file:// */ }
    startHeartbeat();
    SBData.load().then(onBankLoaded).catch((err) => setMatchCountText(SBData.loadErrorText(err)));
  }

  // Tells the room list (when there is one) that this player is here, with
  // their name and score; repeated every 30 seconds.
  let heartbeatTimer = null;
  // Whether the room has let this player in: until then (a newcomer waiting
  // for the room's answer) there's no heartbeat, so a player turned away
  // isn't listed as having been in the room, and nobody reports the room's
  // public/private state before they know it.
  let admitted = false;
  // What the last heartbeat said about the room being listed (null: none
  // since entering it), so open lobbies hear when this player comes into a
  // room, or it's made public or private (SBRooms.announce). A private
  // room's newcomer is announced too (since December 21, 2026), as the
  // lobby's active players and rooms count private rooms; the message
  // carries nothing, so nothing about the room gets out.
  let beatPublic = null;
  function beat() {
    if (!myState.role || !admitted) return;
    const me = game.players.find((p) => p.id === myState.myId) || { name: myState.myName, score: 0 };
    const isPublic = myState.publicLobby ? true : roomSetting('isPublic', true);
    const announce = beatPublic === null || beatPublic !== isPublic;
    beatPublic = isPublic;
    SBRooms.heartbeat(roomKey(), {
      isPublic,
      isPermanent: !!myState.publicLobby,
      announce,
    }, { pid: myState.pid, peer: mesh && mesh.id, name: me.name || myState.myName, score: me.score || 0, correct: me.correct || 0, incorrect: me.incorrect || 0, negs: me.negs || 0, celSum: me.celSum || 0, celN: me.celN || 0 }).catch(() => {});
  }
  // After a settings change (a dragged slider makes many): one heartbeat,
  // a second after the last.
  let beatTimer = null;
  function beatSoon() { clearTimeout(beatTimer); beatTimer = setTimeout(beat, 1000); }
  // Leaving the room: no more heartbeats, and the room list stops counting
  // this player as online now (not 90 seconds after the last heartbeat).
  let leftRoomList = null;
  function leaveRoomList() {
    if (!myState.role || leftRoomList) return;
    if (heartbeatTimer) { clearInterval(heartbeatTimer); heartbeatTimer = null; }
    clearTimeout(beatTimer);
    // Open lobbies hear of it whether or not the room is listed: their
    // active counts include private rooms.
    leftRoomList = SBRooms.leave(roomKey(), myState.pid, true).catch(() => {});
  }
  function startHeartbeat() {
    leftRoomList = null;
    beatPublic = null;
    if (heartbeatTimer) clearInterval(heartbeatTimer);
    setTimeout(beat, 300);
    heartbeatTimer = setInterval(beat, 30 * 1000);
  }

  // The players the room list has seen in this room (SBRooms.roomInfo's
  // players), as offline players with their scores; this player's own row
  // gives back their score. `late` (the list answered after the room
  // opened): only players not here already, and this player's score only
  // if they haven't answered yet.
  function addListedPlayers(info, me, late) {
    ((info && info.players) || []).forEach((r) => {
      if (!r || !SBMpRules.cleanPid(r.pid) || game.banned.includes(r.pid)) return;
      // Negs and celerity come back too (they're 0 on a project whose
      // schema predates them).
      const stats = { score: r.score || 0, correct: r.correct || 0, incorrect: r.incorrect || 0, negs: r.negs || 0, celSum: r.cel_sum || 0, celN: r.cel_n || 0 };
      if (r.pid === myState.pid) {
        if (!late || (!me.score && !me.correct && !me.incorrect && !me.negs)) Object.assign(me, stats);
        return;
      }
      if (late && (departedPlayers.has(r.pid) || [...hostPlayers.values()].some((p) => p.pid === r.pid))) return;
      const entry = { pid: r.pid, name: r.username, ...stats, leftAt: Date.parse(r.last_seen) || Date.now() };
      if (SBMpRules.stillOffline(entry, Date.now())) departedPlayers.set(r.pid, entry);
    });
  }

  // Opens the room under `roomId`, with this player first in it, once this
  // player holds its door (enterRoomByDoor). `info` is what the room list
  // keeps about it (SBRooms.roomInfo), or null; `infoLater` the same answer
  // when it comes after `info` was given up on.
  async function startRoom({ roomId, filters, name, rate, lobby, info, infoLater }) {
    term = 1;
    coordinatorId = mesh.id;
    myState.role = 'host';
    markRole();
    host = hostLink;
    client = null;
    myState.rate = rate;
    resetHostGame();
    game.log = [];
    game.asked = [];
    hostPlayers.clear();
    departedPlayers.clear();
    hostChat.length = 0;
    activeFilterState = copyFilters(filters);
    // A named room opens with the settings it had when it was last played
    // (locked or not included).
    let savedLocked = false;
    if (!lobby && info && info.settings && SBData.meta) {
      const saved = SBMpRules.cleanHostMessage({ ...info.settings, type: 'updateSettings' }, SBData.meta);
      if (saved && saved.subjects.length) {
        activeFilterState = copyFilters({ ...saved, isPublic: filters.isPublic });
        myState.rate = saved.rate;
        savedLocked = saved.locked === true;
      }
    }
    // A room the list knows keeps whether it's listed (not what a link says).
    if (!lobby && info && info.exists && typeof info.isPublic === 'boolean') activeFilterState.isPublic = info.isPublic;
    // A public room is never locked.
    activeFilterState.locked = savedLocked && activeFilterState.isPublic === false;
    // The questions are picked when the game starts (rebuildQueue), which
    // waits for the question bank if it's still loading.
    hostGame.queue = [];
    hostGame.queueStale = true;
    game.total = hostGame.queue.length;
    myState.myName = name;
    const me = { id: mesh.id, name, score: 0, correct: 0, incorrect: 0, negs: 0, celSum: 0, celN: 0, connId: mesh.id, pid: myState.pid, owner: false };

    // The owner (named rooms only): the one the room list has, or this
    // player, for a room that's new (or, with no room list, one starting up).
    game.ownerKey = null; game.banned = []; game.bannedAt = {};
    if (!lobby) {
      if (info && info.ownerKey) game.ownerKey = info.ownerKey;
      else if (!info || info.legacy || !info.exists) {
        const k = await myOwnerKey(true);
        if (k) game.ownerKey = k.pub;
      } else {
        // A room from before room owners: its creator's browser can claim it.
        const k = await myOwnerKey(true);
        if (k && await within(SBRooms.saveRoom(myState.roomName, { isPublic: activeFilterState.isPublic, ownerKey: k.pub, banned: info.banned }), 3000, null)) game.ownerKey = k.pub;
      }
      if (info && !info.legacy) {
        game.banned = (info.banned || []).slice();
        game.bannedAt = { ...(info.bannedAt || {}) };
        pruneBans();
      }
      const mine = await myOwnerKey(false);
      me.owner = !!(game.ownerKey && mine && mine.pub === game.ownerKey);
    }

    // As on QB Reader, a room keeps its players after they leave: anyone the
    // room list has seen here comes back as offline, with their score.
    addListedPlayers(info, me);
    hostPlayers.set(mesh.id, me);
    // The room list was slow to answer (enterRoomByDoor waits 4 seconds):
    // its players are added when it does, so the room shows everyone the
    // list counts. (Until December 6, 2026 a room opened without the answer
    // never showed them.)
    if (!info && infoLater) {
      infoLater.then((late) => {
        if (!late || myState.role !== 'host' || myState.roomId !== roomId || hostPlayers.get(mesh.id) !== me) return;
        const before = departedPlayers.size;
        addListedPlayers(late, me, true);
        if (departedPlayers.size !== before) broadcastLobby();
      }).catch(() => {});
    }
    admitted = true;
    enterRoomAs(roomId, name, lobby);
    // A room this player opens (nobody else in it) starts with its settings
    // showing on a phone, as on QB Reader, so the subjects and the rest are
    // there to set before the first question folds them away.
    if (!WIDE.matches) document.getElementById('settings').classList.add('show');
    doneConnecting();
    showSettingsFromState();
    broadcastLobby();
    // The room's first line, as for everyone who comes in after.
    hostEvent(mesh.id, 'joined the game');
    fullRenderFromState();
  }

  // Joins the room behind `roomId` through its door. Needs no questions:
  // the room sends what's on screen.
  async function joinExisting(roomId, name, lobby, hint) {
    // Players whose link comes up after joining finished missed the 'join'
    // message: they get it on its own once it's ready.
    let joinMsgReady;
    const joinMsg = new Promise((r) => { joinMsgReady = r; });
    const info = await mesh.join(roomId, { hint, onLateLink: (id) => joinMsg.then((m) => { if (mesh) mesh.send(id, m); }) });
    setRoomClock(info);
    if (!info.coordinator || !isUp(info.coordinator)) {
      throw new Error('Could not connect to the players in that room. Try again, or try a different network.');
    }
    followCoordinator(info.coordinator, typeof info.term === 'number' ? info.term : 0);
    enterRoomAs(roomId, name, lobby);
    joinMsgReady(await sendJoin(name));
    fullRenderFromState();
  }
  // Tells the room who this is (and, for its owner, proves it).
  async function sendJoin(name) {
    const owner = await ownerProof();
    const msg = { type: 'join', name, pid: myState.pid };
    if (owner) msg.owner = owner;
    if (myState.listed) msg.listed = true;
    mesh.broadcast(msg);
    lastJoinMsg = msg;
    return msg;
  }
  let lastJoinMsg = null;

  // The questions arrived after the room opened: the queue (for whoever
  // runs the game) and the sidebar's count catch up.
  function onBankLoaded() {
    if (myState.role === 'host' && (hostGame.index < 0 || hostGame.partialQueue)) hostGame.queueStale = true;
    hostGame.partialQueue = false;
    if (midGameSettingsWired) updateMidGameMatchCount();
  }

  /* ================= ENTERING A ROOM ================= */
  // Every room's door is a fixed PeerJS ID: sbowl-room-<name> for a named
  // room, sbowl-pub-<key> for a built-in one (SBMpRules). Entering first
  // tries to claim the door and open the room; if someone already holds it,
  // this browser joins them instead. A failed join usually means the holder
  // just left (or the broker hasn't noticed yet), so it goes round again
  // after a short, random wait.
  //
  // Everything that can happen at once does: this player's own connection,
  // the claim on the door, the room's record from the room list and the
  // question bank all start together, and joining someone else's room
  // waits for none of the last two.
  const ROOM_ATTEMPTS = 4;
  let lobbyList = [];
  let joining = false;

  function lobbyLabel(lobby) {
    return lobby.key === 'all' ? 'General' : labelFor(lobby.key);
  }
  function lobbyFilters(lobby) {
    return { ...defaultFilters(true), subjects: new Set(lobby.subjects) };
  }
  function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

  // While connecting, the room is already on screen, saying so: until the
  // room has answered with its settings and players, not only until the link
  // to it is up. (Until December 31, 2026 the message went, and Start looked
  // ready, as soon as the link was: seconds early on a slow connection.)
  function showConnecting(text) {
    connectingText = text;
    enterGameScreen();
    document.getElementById('mpUsername').value = myName();
    const q = document.getElementById('mpQDisplay');
    q.classList.add('mp-waiting-text');
    q.textContent = text;
    ['mpNextBtn', 'mpBuzzBtn', 'mpPauseBtn'].forEach((id) => { document.getElementById(id).disabled = true; });
  }
  // The rest of the room while it connects: its sidebar, with the settings a
  // new room of its kind starts with, your own row and the Pause icon, so the
  // page is whole from the start and hardly moves once you're in. The settings
  // can't be changed until the room's own arrive (doneConnecting). (Until
  // December 31, 2026 the subjects, the question count, the round numbers and
  // the players were missing until then, and the tournaments were an empty box.)
  function showRoomAhead(filters) {
    activeFilterState = withLobbySubjects(copyFilters(filters));
    document.getElementById('mpRoomSettings').inert = true;
    showSettingsFromState(); // (and everything else: fullRenderFromState)
  }
  function doneConnecting() {
    connectingText = '';
    document.getElementById('mpRoomSettings').inert = false;
  }
  // Couldn't get in: back to the lobby, with the reason in a popup, as QB
  // Reader does. (Until December 14, 2026 it was a red line under the Go
  // box, easy to miss.)
  function backToLobby(text) {
    myState.publicLobby = null;
    myState.roomName = '';
    activeFilterState = null; // (showRoomAhead's)
    doneConnecting();
    document.documentElement.classList.remove('mp-direct');
    document.getElementById('mpGameScreen').style.display = 'none';
    document.getElementById('mpButtonBar').style.display = 'none';
    document.getElementById('lobbyScreen').style.display = '';
    document.getElementById('mpQDisplay').textContent = '';
    document.title = 'SBReader - Multiplayer';
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* e.g. file:// */ }
    SBSite.alert(text);
    if (!lobbyRendered) { lobbyRendered = true; renderRoomLists(); } else { watchLobby(); renderRoomLists(true); }
  }

  async function enterRoomByDoor({ peerId, label, lobby, filters, key }) {
    if (joining || myState.role) return;
    joining = true;
    unwatchLobby();
    showConnecting(`Connecting to ${label}…`);
    showRoomAhead(filters);
    document.title = `SBReader - Multiplayer - ${label}`;
    const infoFull = SBRooms.roomInfo(key);
    const infoP = within(infoFull, 4000, null);
    // The players the room list has as in the room right now: joining asks
    // them who's there as well as the door (SBPeer's join).
    const hint = infoP.then((info) => (info && Array.isArray(info.players) ? info.players : [])
      .filter((p) => p && typeof p.peer === 'string' && p.peer && Date.now() - Date.parse(p.last_seen) < SBRooms.ONLINE_MS)
      .sort((a, b) => Date.parse(b.last_seen) - Date.parse(a.last_seen))
      .map((p) => p.peer));
    const name = myName();
    let lastErr = null;
    let askedPlayers = false;
    openMesh().catch(() => {});
    for (let attempt = 0; attempt < ROOM_ATTEMPTS; attempt++) {
      if (attempt) showConnecting(`Still connecting to ${label}…`);
      const [door, self] = await Promise.allSettled([mesh.claimDoor(peerId), mesh.ready]);
      if (self.status === 'rejected') {
        // The connection service couldn't be reached: start afresh next time.
        try { mesh.leave(); } catch (e) { /* never opened */ }
        mesh = null;
        lastErr = self.reason;
        break;
      }
      if (door.status === 'fulfilled' && !askedPlayers && (await hint).length) {
        // The door is free, but the room list saw players in the room a
        // moment ago: whoever runs the game now is most likely still taking
        // the door over from someone who left (it can take a while to free
        // up). Opening a fresh room here would end their question for
        // everyone, so join them through the players instead, and open the
        // room only if none of them answers.
        askedPlayers = true;
        mesh.releaseDoor();
        try {
          await joinExisting(peerId, name, lobby, await hint);
          joining = false;
          return;
        } catch (err) {
          lastErr = err;
          continue;
        }
      }
      if (door.status === 'fulfilled') {
        // Nobody's here: this player opens the room.
        const info = await infoP;
        if (info && info.banned && info.banned.includes(myState.pid)) {
          mesh.releaseDoor();
          joining = false;
          leaveKicked(true, true);
          return;
        }
        // Nobody's in it, but it's locked, or went private since this
        // player's lobby listed it: the same as the room would say.
        const why = !lobby && info && info.exists ? await emptyRoomRefusal(info) : null;
        if (why) {
          mesh.releaseDoor();
          joining = false;
          leaveRefused(why);
          return;
        }
        try {
          await startRoom({ roomId: peerId, filters, name, rate: SBMpRules.readingSpeed(null), lobby, info, infoLater: info ? null : infoFull });
          joining = false;
          return;
        } catch (err) {
          mesh.releaseDoor();
          lastErr = err;
          break;
        }
      }
      lastErr = door.reason;
      if (!lastErr || lastErr.type !== 'unavailable-id') break;
      try {
        await joinExisting(peerId, name, lobby, hint);
        joining = false;
        return;
      } catch (err) {
        lastErr = err;
        if (!err || !(err.type === 'peer-unavailable' || err.isTimeout)) break;
      }
      await sleep(500 + Math.random() * 1000);
    }
    joining = false;
    backToLobby(`Couldn't open ${label}. ${SBPeer.friendlyPeerError(lastErr)}`);
  }
  // joinRefusal, for a room nobody is in, from what the room list keeps:
  // whether it's private, its saved settings (locked or not), its players
  // since the daily reset and its owner.
  async function emptyRoomRefusal(info) {
    if (info.isPublic !== false) return null;
    if ((info.players || []).some((p) => p && p.pid === myState.pid)) return null;
    const locked = !!(info.settings && info.settings.locked === true);
    if (!locked && !myState.listed) return null;
    const mine = info.ownerKey ? await myOwnerKey(false) : null;
    if (mine && mine.pub === info.ownerKey) return null;
    return locked ? 'locked' : 'private';
  }
  function joinPublicLobby(lobby) {
    myState.publicLobby = lobby;
    return enterRoomByDoor({ peerId: lobby.peerId, label: lobbyLabel(lobby), lobby, filters: lobbyFilters(lobby), key: SBRooms.key('', lobby.key) });
  }
  // A named room: opened public unless the link says private=true.
  // `listed`: picked from the lobby's list of public rooms.
  function joinNamedRoom(name, isPrivate, listed) {
    myState.roomName = name;
    myState.listed = !!listed;
    return enterRoomByDoor({ peerId: SBMpRules.roomPeerId(name), label: name, lobby: null, filters: defaultFilters(!isPrivate), key: name });
  }

  function initPublicLobbies() {
    lobbyList = SBMpRules.publicLobbies(SBData.meta);
  }

  function handleClientMessage(raw) {
    // Whoever runs the game can be any player: only a cleaned copy of what
    // they send is applied (see SBMpRules.cleanClientMessage).
    const msg = SBMpRules.cleanClientMessage(raw, SBData.meta);
    if (!msg) return;
    if (msg.type === 'handoff') { if (typeof msg.to === 'string' && msg.to) onHandoff(msg.to); return; }
    if (msg.type === 'lobby') {
      game.players = msg.players;
      game.departed = Array.isArray(msg.departed) ? msg.departed : [];
      if (Array.isArray(msg.kicked)) game.kicked = msg.kicked;
      if ('ownerKey' in msg) game.ownerKey = typeof msg.ownerKey === 'string' ? msg.ownerKey : null;
      if (Array.isArray(msg.banned)) {
        game.banned = msg.banned.filter((x) => typeof x === 'string');
        const at = msg.bannedAt && typeof msg.bannedAt === 'object' ? msg.bannedAt : {};
        const now = Date.now();
        const mine = game.bannedAt || {};
        game.bannedAt = {};
        game.banned.forEach((pid) => { game.bannedAt[pid] = typeof at[pid] === 'number' ? at[pid] : (typeof mine[pid] === 'number' ? mine[pid] : now); });
      }
      const me = game.players.find((p) => p.id === myState.myId);
      if (me) myState.myName = me.name;
      renderPlayerList(document.getElementById('mpPlayerList'));
      refreshOwnerControls();
      return;
    }
    if (msg.type === 'sync') {
      // Let in: the room list hears about this player from now on.
      if (!admitted) { admitted = true; setTimeout(beat, 300); }
      // Joined mid-game: catch up instantly instead of sitting on a waiting screen.
      game.index = msg.index; game.total = msg.total; game.question = msg.question;
      game.phase = msg.phase; game.buzzedPlayerId = msg.buzzedPlayerId;
      game.lockedOut = new Set(msg.lockedOut || []);
      game.paused = msg.paused;
      game.log = msg.log || [];
      // (A player on an older copy sends no list: what the log shows.)
      game.asked = Array.isArray(msg.asked) ? msg.asked.slice() : game.log.map((e) => e.question && e.question.id).filter((x) => x != null);
      game.lastRevealData = msg.lastRevealData || null;
      game.lastGrade = msg.lastGrade || null;
      game.attempts = msg.attempts || [];
      game.overrideLocked = msg.overrideLocked || false;
      game.liveTypingText = ''; game.liveTypingFrom = null;
      myState.rate = SBMpRules.readingSpeed(msg.rate);
      doneConnecting();
      if (msg.settings) { applySettingsStateLocal(msg.settings); showSettingsFromState(); }
      // Rebuild the history from the room's chat and question log together,
      // oldest first, so it reads in the order things happened.
      historyEl().innerHTML = '';
      carded.clear();
      chatMirror = [];
      // Buzzes too: each finished question's (kept with it in the log) and
      // the current question's so far.
      const buzzItems = [];
      (game.log || []).forEach((e) => (e.attempts || []).forEach((a) => buzzItems.push({ t: a.at || (e.at || 0) - 1, buzz: a, qtype: e.question && e.question.qtype, idx: e.idx })));
      if (game.phase !== 'reveal' || !(game.log[0] && game.log[0].attempts)) {
        (game.attempts || []).forEach((a) => buzzItems.push({ t: a.at || Date.now(), buzz: a, qtype: game.question && game.question.qtype, current: true }));
      }
      const items = (msg.chat || []).map((c) => ({ t: c.ts || 0, chat: c }))
        .concat((game.log || []).slice(game.phase === 'reveal' ? 1 : 0).map((e) => ({ t: e.cardAt || e.at || 0, entry: e })))
        .concat(buzzItems);
      items.sort((x, y) => x.t - y.t).forEach((it) => {
        if (it.chat) renderChatAppend(it.chat);
        else if (it.buzz) pastBuzzLine(it.buzz, it.qtype, (it.current || (game.phase === 'reveal' && game.log[0] && (game.log[0].attempts || []).includes(it.buzz))) ? game.index : (typeof it.idx === 'number' ? it.idx : null));
        else addHistoryCard(it.entry);
      });
      if (msg.scores) {
        msg.scores.forEach((s) => { const pl = game.players.find((p) => p.id === s.id); if (pl) pl.score = s.score; });
      }
      const midRead = game.question && (game.phase === 'reading' || game.phase === 'answering')
        && typeof msg.readUnits === 'number' && isFinite(msg.readUnits) && msg.readUnits >= 0;
      if (midRead) {
        // Read on from where the room is; whoever runs the game opens
        // buzzing when their reading finishes, as on a 'question'.
        startLocalReveal(game.question, false, () => hostStartBuzzWindow(), msg.readUnits);
        // Someone is answering mid-question: the reading waits for them.
        if (game.phase === 'answering' && revealCtl) revealCtl.pause();
      } else if (game.question) startLocalReveal(game.question, true);
      if (msg.tick && typeof msg.tick.remainingMs === 'number' && typeof msg.tick.totalMs === 'number') {
        onClientTick(msg.tick.remainingMs, msg.tick.totalMs, msg.tick.kind);
        setClientTickPaused(game.paused);
      }
      fullRenderFromState();
      return;
    }
    if (msg.type === 'question') {
      if (window.SBQuestionStats) SBQuestionStats.flush(); // the last question's play is final
      SBPlay.releaseQuestionSelection();
      hideSettingsOnPhone();
      game.index = msg.index; game.total = msg.total; game.question = msg.question;
      if (msg.question && msg.question.id != null && !game.asked.includes(msg.question.id)) game.asked.push(msg.question.id);
      game.phase = 'reading'; game.buzzedPlayerId = null; game.lockedOut = new Set(); buzzLead = null;
      game.liveTypingText = ''; game.liveTypingFrom = null;
      game.lastGrade = null; game.attempts = [];
      game.overrideLocked = false;
      myState.rate = SBMpRules.readingSpeed(msg.rate);
      fullRenderFromState();
      // Whoever runs the game opens buzzing when their reading finishes;
      // that can become this player at any moment.
      startLocalReveal(msg.question, false, () => { hostStartBuzzWindow(); clientStartBuzzCountdown(msg.question); });
      return;
    }
    if (msg.type === 'phase') {
      game.phase = msg.phase;
      if (msg.lockedOut) game.lockedOut = new Set(msg.lockedOut);
      game.buzzedPlayerId = null;
      if (msg.phase === 'reading') {
        syncRevealToState();
      } else if (revealCtl && !revealCtl.isDone()) {
        // The reading window is over one way or another — make sure the full
        // text is showing, regardless of any local animation drift (this is
        // also what keeps a backgrounded/throttled tab from looking stuck).
        revealCtl.skipToEnd();
      }
      fullRenderFromState();
      return;
    }
    if (msg.type === 'buzzAccepted') {
      if (revealCtl && !revealCtl.isDone()) revealCtl.pause();
      applyBuzzLocal(msg.playerId, msg.celerity);
      return;
    }
    if (msg.type === 'typing') {
      // Your own words come back from the runner a moment late: the line
      // already shows what you've typed since, so leave it alone.
      if (msg.playerId === myState.myId) return;
      if (game.phase !== 'answering' || msg.playerId !== game.buzzedPlayerId) return;
      applyLiveTyping(msg.playerId, typeof msg.text === 'string' ? msg.text.slice(0, SBMpRules.LIMITS.answer) : '', msg.seq);
      return;
    }
    if (msg.type === 'chat') {
      renderChatAppend(msg.entry);
      return;
    }
    if (msg.type === 'kicked') {
      if (msg.playerId === myState.myId) leaveKicked(!!msg.banned, !!msg.rejoin);
      return;
    }
    if (msg.type === 'refused') {
      if (msg.playerId === myState.myId) leaveRefused(msg.reason);
      return;
    }
    if (msg.type === 'votekickRefused' || msg.type === 'notice') {
      if (typeof msg.text !== 'string') return;
      // The one refusal that's a popup (QB Reader's): not yet a correct answer.
      if (msg.type === 'votekickRefused' && msg.popup) SBSite.alert(msg.text.slice(0, 120));
      else logEvent('You', msg.text.slice(0, 120));
      return;
    }
    if (msg.type === 'graded') {
      applyGradeLocal(msg.playerId, msg.correct, msg.delta, msg.scores, msg.userText, msg.override, msg.overrideLocked, msg.close, msg.counts, typeof msg.by === 'string' ? msg.by : undefined);
      if (game.phase === 'reveal') { showReveal(); renderOverrideLink(); }
      return;
    }
    if (msg.type === 'reveal') {
      if (msg.logEntry) game.log.unshift(msg.logEntry);
      applyRevealLocal(msg);
      return;
    }
    if (msg.type === 'pastGraded') {
      applyPastGradedLocal(msg);
      return;
    }
    if (msg.type === 'logUpdate') {
      game.log = msg.log;
      renderQuestionLog();
      return;
    }
    if (msg.type === 'tick') {
      onClientTick(msg.remainingMs, msg.totalMs, msg.kind);
      return;
    }
    if (msg.type === 'pauseState') {
      game.paused = msg.paused;
      syncRevealToState();
      setClientTickPaused(game.paused);
      fullRenderFromState();
      return;
    }
    if (msg.type === 'endOfQuestions') {
      applyEndOfQuestionsLocal(msg.mode);
      return;
    }
    if (msg.type === 'settingsState') {
      applySettingsStateLocal(msg);
      // An echo of an older change of ours: newer ones are on their way.
      if (msg.by === myState.myId && typeof msg.seq === 'number' && msg.seq < settingsSeq) return;
      // The settings in the sidebar show what the room is using now,
      // including a change someone else just made.
      showSettingsFromState();
      return;
    }
  }

  // Keeps this client's local mirror of the room's settings (activeFilterState
  // + myState.rate) in sync with whatever the host last broadcast - used for
  // both the 'settingsState' message and the 'settings' field folded into
  // 'sync'. The host is the only one who ever actually recomputes the
  // question queue from these values (see hostApplySettingsFromValues); this
  // is just every other client's read-only copy, kept fresh so their own
  // settings panel always seeds from the room's real current values instead
  // of stale or default ones.
  // A one-subject public room always uses its subject, whatever settings the
  // room carried over. General's subjects are the room's to pick.
  function fixedSubjectLobby() { return !!myState.publicLobby && myState.publicLobby.key !== 'all'; }
  function withLobbySubjects(f) {
    if (fixedSubjectLobby()) f.subjects = new Set(myState.publicLobby.subjects);
    return f;
  }

  function applySettingsStateLocal(s) {
    activeFilterState = withLobbySubjects(copyFilters(s));
    myState.rate = SBMpRules.readingSpeed(s.rate);
    // Live-apply to whatever's currently typing itself onto the screen, not
    // just the next question, so "change speed mid-question" actually works.
    if (revealCtl && !revealCtl.isDone()) revealCtl.setRate(myState.rate);
  }

  /* ================= SHARED ACTIONS ================= */
  function canBuzzNow() {
    return !game.paused && (game.phase === 'reading' || game.phase === 'buzzwindow') && !game.lockedOut.has(myState.myId);
  }
  // A phone opens its keyboard only for a box focused during the tap
  // itself, but the answer box shows only once the game says this buzz was
  // first, a moment later. So the tap focuses a hidden box at once (the
  // keyboard comes up), and the answer box takes the focus over when it
  // opens; the keyboard stays. If the buzz doesn't win, the hidden box lets
  // go after a few seconds. (Touch screens only; whoever runs the game is
  // answered at once and needs none of this.)
  let keyboardProxyTimer = null;
  function primeKeyboard() {
    if (!window.matchMedia || !matchMedia('(pointer: coarse)').matches) return;
    let px = document.getElementById('mpKeyboardProxy');
    if (!px) {
      px = document.createElement('input');
      px.type = 'text';
      px.id = 'mpKeyboardProxy';
      px.setAttribute('aria-hidden', 'true');
      px.tabIndex = -1;
      px.autocomplete = 'off';
      // 16px, so iOS doesn't zoom in on it; off to the side, invisible.
      px.style.cssText = 'position:fixed;left:0;bottom:0;width:1px;height:1px;opacity:0;font-size:16px;border:0;padding:0;';
      document.body.appendChild(px);
    }
    px.value = '';
    px.focus({ preventScroll: true });
    clearTimeout(keyboardProxyTimer);
    keyboardProxyTimer = setTimeout(() => { if (document.activeElement === px) px.blur(); }, 4000);
  }
  function doBuzz() {
    if (cutOff()) return;
    if (game.paused) return;
    if (game.phase !== 'reading' && game.phase !== 'buzzwindow') return;
    if (game.lockedOut.has(myState.myId)) return;
    if (myState.role === 'host') hostHandleBuzz(myState.myId);
    else if (client) client.send({ type: 'buzz' });
  }
  function doSubmitAnswer(text) {
    if (game.phase !== 'answering' || game.buzzedPlayerId !== myState.myId) return;
    if (cutOff()) return;
    if (myState.role === 'host') hostHandleAnswer(myState.myId, text);
    else if (client) client.send({ type: 'submitAnswer', text });
  }
  function doNext() {
    if (game.phase !== 'reveal' && game.phase !== 'lobby') return;
    if (cutOff()) return;
    if (myState.role === 'host') { if (game.phase === 'lobby') hostEvent(myState.myId, 'started the game'); hostNextQuestion(); }
    else if (client) client.send({ type: 'next' });
  }
  function doSkip() {
    if (game.phase !== 'reading' && game.phase !== 'buzzwindow') return;
    if (cutOff()) return;
    if (!canSkip()) return;
    if (myState.role === 'host') { if (isRealSkip()) hostEvent(myState.myId, 'skipped the question'); hostSkipQuestion(); }
    else if (client) client.send({ type: 'skip' });
  }
  function handleNextBtn() {
    const mode = document.getElementById('mpNextBtn').dataset.mode;
    if (mode === 'skip') doSkip();
    else doNext();
  }
  // On the keyboard, n starts the game or goes on to the next question and
  // never skips one that isn't over; s only skips. With the timer off, a
  // question read in full waits for the button (which says Next there), so
  // either key ends it.
  function nextKey() {
    if (game.phase === 'buzzwindow' && !isRealSkip()) doSkip();
    else doNext();
  }
  function doTogglePause() {
    if (game.phase === 'lobby' || game.phase === 'reveal') return;
    if (cutOff()) return;
    if (myState.role === 'host') { hostEvent(myState.myId, game.paused ? 'unpaused the game' : 'paused the game'); hostTogglePause(); }
    else if (client) client.send({ type: 'togglePause' });
  }
  function doOverride() {
    // Anyone who buzzed this question can override their own graded
    // answer, whenever it happened - the button/shortcut is only ever
    // shown when you have an attempt this question and nobody's overridden
    // to correct yet (see fullRenderFromState), and hostOverrideLastGrade()
    // enforces the same restrictions again on the host side for a message
    // sent straight over the wire.
    if (cutOff()) return;
    if (myState.role === 'host') hostOverrideLastGrade(myState.myId);
    else if (client) client.send({ type: 'override' });
  }

  let typingThrottled = false;
  let pendingTypingText = null;
  let typingSeq = 0;
  // A player's live answer line can reach you twice: straight from them
  // (typingLive) and passed on by whoever runs the game (typing). Each
  // update is numbered, so a late copy of older text never replaces newer.
  function applyLiveTyping(from, text, seq) {
    if (Number.isInteger(seq) && game.liveTypingFrom === from && Number.isInteger(game.liveTypingSeq) && seq <= game.liveTypingSeq) return false;
    game.liveTypingText = text; game.liveTypingFrom = from;
    game.liveTypingSeq = Number.isInteger(seq) ? seq : null;
    renderBuzzStatus();
    return true;
  }
  function sendTypingUpdate(text) {
    const seq = ++typingSeq;
    if (myState.role === 'host') {
      game.liveTypingText = text; game.liveTypingFrom = myState.myId; game.liveTypingSeq = seq;
      host.broadcast({ type: 'typing', playerId: myState.myId, text, seq });
      renderBuzzStatus();
    } else if (client) {
      client.send({ type: 'typing', text, seq });
      // Also straight to everyone else, so what they see doesn't wait on
      // the runner's connection (a slow runner made typing look laggy).
      if (mesh) mesh.broadcast({ type: 'typingLive', text, seq });
    }
  }
  function doTypingInput(text) {
    if (game.phase !== 'answering' || game.buzzedPlayerId !== myState.myId) return;
    // Your own live line follows every keystroke.
    game.liveTypingText = text; game.liveTypingFrom = myState.myId; game.liveTypingSeq = null;
    renderBuzzStatus();
    if (typingThrottled) {
      // Don't drop this keystroke, or what others see can lag behind what
      // was actually typed: bank the latest text and flush it the moment
      // the cooldown ends.
      pendingTypingText = text;
      return;
    }
    typingThrottled = true;
    sendTypingUpdate(text);
    setTimeout(() => {
      typingThrottled = false;
      if (pendingTypingText !== null) {
        const t = pendingTypingText;
        pendingTypingText = null;
        doTypingInput(t);
      }
    }, TYPING_THROTTLE_MS);
  }

  /* ================= ROOM SETTINGS (the sidebar; anyone in the room) ================= */
  // The sidebar shows the room's settings the whole time you're in a room
  // and anyone can change them. midGameFilterState is what the controls
  // show; a change is sent to whoever runs the game (requestApplySettings),
  // applied there (hostApplySettingsFromValues) and sent back to everyone.
  const midGameFilterState = copyFilters({ subjects: [] });
  let midGameRoundSliderApi = null;
  let categories = null;
  let midGameSettingsWired = false;
  // Set while the controls are repainted FROM the room's settings, so that
  // repaint (the round slider's setRange fires onChange) isn't sent back out
  // as a change, which would bounce between players forever.
  let suppressSettingsApplyEcho = false;

  // Copies a full set of settings into midGameFilterState in place (the
  // subject toggles hold on to its subjects Set).
  function loadMidGameState(from) {
    const f = copyFilters(from);
    Object.keys(f).forEach((k) => {
      if (k === 'subjects') { midGameFilterState.subjects.clear(); f.subjects.forEach((x) => midGameFilterState.subjects.add(x)); }
      else midGameFilterState[k] = f[k];
    });
  }

  function tournamentBySlug(slug) { return SBData.meta.tournaments.find((t) => t.slug === slug) || null; }

  function setMatchCountText(text) { document.getElementById('mpSettingsMatchCount').textContent = text; }
  // How many questions a set of settings matches: a plain filter (no
  // shuffling), and the last answer is kept, since one change asks several
  // times (this player's click, the room's echo, the repaint).
  const countCache = { key: null, n: 0 };
  function countFor(v) {
    const key = JSON.stringify([v.mode, v.setName, v.packetNumbers, [...v.subjects].sort(), [...(v.tournaments || [])].sort(), v.roundRange, v.yearRange]);
    if (countCache.key === key) return countCache.n;
    const n = SBData.filterQuestions({
      subjects: v.subjects, roundRange: v.roundRange, yearRange: v.yearRange, tournaments: v.tournaments,
    }).length;
    countCache.key = key;
    countCache.n = n;
    return n;
  }
  function updateMidGameMatchCount() {
    const moved = midGameRoundSliderApi && midGameRoundSliderApi.setMax(SBData.maxRoundFor(midGameFilterState.tournaments));
    if (moved) midGameFilterState.roundRange = moved;
    // Until the question bank is here, there's nothing to count yet.
    if (!bankLoaded()) { setMatchCountText('Loading questions…'); return; }
    const n = countFor(midGameFilterState);
    setMatchCountText(`${n.toLocaleString()} question${n === 1 ? '' : 's'} match the room's settings`);
  }
  function onSettingChange() {
    updateMidGameMatchCount();
    requestApplySettings();
  }

  // "Henry changed the rounds to 6-20": the line now comes with the change
  // itself (describeChanges). An older copy still asks for it when the
  // slider is let go; that rewrites the same player's line, as is.
  function hostAnnounceRounds(connId) {
    if (myState.role !== 'host' || !activeFilterState) return;
    const max = SBData.maxRoundFor(activeFilterState.tournaments);
    const r = activeFilterState.roundRange || [1, max];
    hostEvent(connId, `changed the rounds to ${Math.max(1, r[0])}-${Math.min(r[1], max)}`, 'rounds');
  }

  // Clear all filters: every tournament and round, no subject picked
  // (which plays every subject; a one-subject room keeps its subject),
  // and all of a set's packets; sent as one change.
  function clearRoomFilters() {
    const f = midGameFilterState;
    suppressSettingsApplyEcho = true;
    try {
      f.tournaments = new Set();
      document.getElementById('mpSettingsTournamentSelect').setMultiValues([]);
      if (!fixedSubjectLobby()) {
        f.subjects.clear();
        if (categories) categories.sync();
      }
      f.packetNumbers = '';
      if (midGameRoundSliderApi) { midGameRoundSliderApi.setMax(SBData.maxRoundFor(f.tournaments)); midGameRoundSliderApi.reset(); }
      f.roundRange = null;
    } finally {
      suppressSettingsApplyEcho = false;
    }
    onSettingChange();
  }


  function initMidGameSettings() {
    if (midGameSettingsWired) return;
    midGameSettingsWired = true;
    // Wiring the controls fires their change handlers (the round slider
    // reports its starting range); none of that is anyone's edit.
    suppressSettingsApplyEcho = true;
    try { wireMidGameSettings(); } finally { suppressSettingsApplyEcho = false; }
  }
  function wireMidGameSettings() {

    categories = SBPlay.subjectButtons(document.getElementById('mpSubjectButtons'), SBData.meta.subjects, midGameFilterState.subjects, () => { if (!suppressSettingsApplyEcho) onSettingChange(); });

    const tSelect = document.getElementById('mpSettingsTournamentSelect');
    SBData.meta.tournaments.forEach((t) => {
      const opt = document.createElement('option');
      opt.value = t.slug; opt.textContent = `${t.name} (${t.count})`;
      tSelect.appendChild(opt);
    });
    tSelect.addEventListener('change', () => { midGameFilterState.tournaments = new Set(tSelect.getMultiValues()); onSettingChange(); });
    SBData.enhanceMultiSelect(tSelect);
    const maxRound = Math.max(1, ...(SBData.meta.rounds && SBData.meta.rounds.length ? SBData.meta.rounds : [1]));
    midGameRoundSliderApi = SBData.wireRoundRangeSlider({
      minInput: document.getElementById('mpSettingsRoundMin'),
      maxInput: document.getElementById('mpSettingsRoundMax'),
      fillEl: document.getElementById('mpSettingsRoundSliderFill'),
      labelEl: document.getElementById('mpSettingsRoundRangeLabel'),
      maxRound,
      // Sent as it moves; the room's line for it follows (describeChanges).
      onChange: (lo, hi) => { midGameFilterState.roundRange = [lo, hi]; onSettingChange(); },
    });

    document.getElementById('mpClearFilters').addEventListener('click', (e) => { e.currentTarget.blur(); clearRoomFilters(); });
    document.getElementById('mpClearStats').addEventListener('click', (e) => { e.preventDefault(); e.currentTarget.blur(); doClearStats(); });

    // Room switches (shared).
    [['mpTogglePublic', 'isPublic'], ['mpToggleLock', 'locked'], ['mpToggleRebuzz', 'rebuzz'], ['mpToggleSkip', 'skip']].forEach(([id, key]) => {
      const el = document.getElementById(id);
      el.addEventListener('change', () => {
        midGameFilterState[key] = el.checked;
        // A public room can't be locked: making it public unlocks it.
        if (key === 'isPublic' && el.checked) midGameFilterState.locked = false;
        el.blur();
        onSettingChange();
      });
    });
    const offline = document.getElementById('toggleOfflinePlayers');
    offline.checked = showOffline;
    offline.addEventListener('change', () => {
      showOffline = offline.checked;
      offline.blur();
      try { localStorage.setItem(OFFLINE_KEY, showOffline ? '1' : '0'); } catch (e) { /* not saved */ }
      renderPlayerList(document.getElementById('mpPlayerList'));
    });

    const rateSlider = document.getElementById('mpSettingsRateSlider');
    // Live, as the rounds are: the room reads at the new speed as the slider
    // moves, and the player's "changed the reading speed to ..." line follows.
    rateSlider.addEventListener('input', () => {
      document.getElementById('mpSettingsRateValue').textContent = String(SBMpRules.readingSpeed(rateSlider.value));
      requestApplySettings();
    });
    rateSlider.addEventListener('change', () => rateSlider.blur());
  }

  // Paints the sidebar from the room's current settings: on entering, and
  // whenever they change (activeFilterState is every player's live copy).
  function showSettingsFromState() {
    if (!activeFilterState) return;
    loadMidGameState(activeFilterState);
    initMidGameSettings();
    refreshSettingsPanelFromState();
  }

  function refreshSettingsPanelFromState() {
    const f = midGameFilterState;
    const rateSlider = document.getElementById('mpSettingsRateSlider');
    rateSlider.value = myState.rate;
    document.getElementById('mpSettingsRateValue').textContent = String(myState.rate);
    suppressSettingsApplyEcho = true;
    try {
      document.getElementById('mpSettingsTournamentSelect').setMultiValues(Array.from(f.tournaments));
      if (midGameRoundSliderApi && f.roundRange) midGameRoundSliderApi.setRange(f.roundRange[0], f.roundRange[1]);
      else if (midGameRoundSliderApi) {
        // Every round (someone cleared the filters): the handles go to the
        // ends, and the range stays "none" rather than becoming [1, max].
        const top = SBData.maxRoundFor(f.tournaments);
        midGameRoundSliderApi.setMax(top);
        midGameRoundSliderApi.setRange(1, top);
        f.roundRange = null;
      }
      document.getElementById('mpTogglePublic').checked = f.isPublic;
      document.getElementById('mpToggleLock').checked = f.locked === true && f.isPublic === false;
      document.getElementById('mpToggleRebuzz').checked = f.rebuzz;
      document.getElementById('mpToggleSkip').checked = f.skip !== false;
      // A built-in public room keeps its subject and stays public.
      const lobby = myState.publicLobby;
      document.getElementById('mpTogglePublic').disabled = !!lobby;
      // As on QB Reader, only a private room can be locked.
      document.getElementById('mpToggleLock').disabled = !!lobby || f.isPublic !== false;
      // A one-subject room shows its subject switched on, and can't change it.
      categories.setDisabled(fixedSubjectLobby());
      categories.sync();
    } finally {
      suppressSettingsApplyEcho = false;
    }
    updateMidGameMatchCount();
    refreshOwnerControls();
    fullRenderFromState();
  }

  // What changed, as the room hears it ("Bob made the room private").
  function describeChanges(before, after, rateBefore, rateAfter) {
    const out = [];
    const sameSet = (a, b) => a.size === b.size && [...a].every((x) => b.has(x));
    if (before.packetNumbers !== after.packetNumbers) out.push({ kind: 'packets', text: after.packetNumbers ? `changed the packet numbers to ${after.packetNumbers}` : 'cleared the packet numbers' });
    if (!sameSet(before.subjects, after.subjects)) {
      const names = SBData.meta.subjects.filter((x) => after.subjects.has(x.key)).map((x) => x.label);
      out.push({ kind: 'subjects', text: names.length === SBData.meta.subjects.length ? 'turned on every subject' : names.length ? `changed the subjects to ${names.join(', ')}` : 'cleared the subjects' });
    }
    if (!sameSet(before.tournaments, after.tournaments)) {
      // "selected 3 tournaments (MIT 2025, Stanford 2026, LOST 2)"
      const n = after.tournaments.size;
      const names = SBData.meta.tournaments.filter((t) => after.tournaments.has(t.slug)).map((t) => t.name);
      out.push({ kind: 'tournaments', text: n ? `selected ${n} tournament${n === 1 ? '' : 's'}${n <= 3 && names.length === n ? ` (${names.join(', ')})` : ''}` : 'cleared the tournaments' });
    } else {
      // The rounds, live as the slider moves (the player's line on top
      // follows it). A range that moved only because the tournaments
      // changed isn't a change of its own.
      const roundsOf = (f) => { const max = SBData.maxRoundFor(f.tournaments); const r = f.roundRange || [1, max]; return [Math.max(1, r[0]), Math.min(r[1], max)]; };
      const [b, a] = [roundsOf(before), roundsOf(after)];
      if (b[0] !== a[0] || b[1] !== a[1]) out.push({ kind: 'rounds', text: `changed the rounds to ${a[0]}-${a[1]}` });
    }
    if (before.rebuzz !== after.rebuzz) out.push({ kind: 'rebuzz', text: `${after.rebuzz ? 'enabled' : 'disabled'} multiple buzzes` });
    if (before.skip !== after.skip) out.push({ kind: 'skip', text: `${after.skip ? 'enabled' : 'disabled'} skipping` });
    if (before.timer !== after.timer) out.push({ kind: 'timer', text: `${after.timer ? 'enabled' : 'disabled'} the timer` });
    if (before.isPublic !== after.isPublic) out.push({ kind: 'public', text: `made the room ${after.isPublic ? 'public' : 'private'}` });
    // (Made public, the room is unlocked as well; that line says enough.)
    if (before.locked !== after.locked && !(after.isPublic && !before.isPublic)) out.push({ kind: 'locked', text: `${after.locked ? 'locked' : 'unlocked'} the room` });
    if (rateBefore !== rateAfter) out.push({ kind: 'rate', text: `changed the reading speed to ${rateAfter}` });
    return out;
  }

  // Applies a full set of room settings, wherever they came from: this
  // player's own sidebar, or another player's 'updateSettings'. The queue's
  // not-yet-asked part is rebuilt (unless nothing would match).
  function hostApplySettingsFromValues(values, byConnId) {
    // A built-in public room keeps its subject and stays public.
    if (myState.publicLobby) values = { ...values, isPublic: true };
    if (fixedSubjectLobby()) values = { ...values, subjects: new Set(myState.publicLobby.subjects) };
    const before = activeFilterState ? copyFilters(activeFilterState) : copyFilters(defaultFilters(true));
    const rateBefore = myState.rate;
    myState.rate = SBMpRules.readingSpeed(values.rate);
    if (revealCtl && !revealCtl.isDone()) revealCtl.setRate(myState.rate);

    const next = copyFilters(values);
    if (!bankLoaded()) {
      // The questions aren't here yet: take the settings as they are, and
      // the queue is made from them once they arrive (onBankLoaded).
      activeFilterState = next;
    } else if (countFor(next) > 0) {
      // The questions still to come are made from these settings when the
      // next question is due (rebuildQueue), not on every click: shuffling
      // the whole bank each time made the sidebar lag.
      activeFilterState = next;
      hostGame.queueStale = true;
    } else {
      // Nothing matches yet (someone is still choosing, say a set name not
      // typed yet): the room takes the settings as they are, subjects
      // included, but the questions still to come stay as they were until a
      // change matches some. (Keeping the old filters here undid every
      // subject click while the set name was blank.)
      activeFilterState = next;
    }
    describeChanges(before, activeFilterState, rateBefore, myState.rate).forEach((c) => hostEvent(byConnId || myState.myId, c.text, c.kind));
    // The timer switched during the buzz window: on, the countdown starts
    // (a full one: the question has been read); off, it stops, and the
    // question waits for Next.
    if (before.timer !== activeFilterState.timer && hostGame.phase === 'buzzwindow' && hostGame.currentFull) {
      if (activeFilterState.timer) {
        if (!hostGame.timer) {
          const full = hostGame.currentFull.qtype === 'bonus' ? BONUS_BUZZ_MS : TOSSUP_BUZZ_MS;
          hostRunTimer(full, 'buzz', buzzWindowOver);
        }
      } else if (hostGame.timer) {
        clearHostTimer();
        host.broadcast({ type: 'tick', remainingMs: 0, totalMs: hostGame.totalMs, kind: 'buzz' });
        applyTickLocal(0, hostGame.totalMs, 'buzz');
      }
    }
    broadcastSettingsState(byConnId, values.seq);
    showSettingsFromState();
    beatSoon();
  }

  // The not-yet-asked part of the queue, from the room's current settings
  // (after they've changed; see hostApplySettingsFromValues).
  function rebuildQueue() {
    hostGame.queueStale = false;
    if (!bankLoaded() || !activeFilterState) return;
    const done = hostGame.queue.slice(0, hostGame.index + 1);
    const asked = new Set([...game.asked, ...done.map((q) => q.id)]);
    hostGame.queue = done.concat(queueFor(activeFilterState).filter((q) => !asked.has(q.id)));
    game.total = hostGame.queue.length;
  }

  // Sends the sidebar's settings to whoever runs the game (or applies them,
  // if that's this player).
  // Each change this player sends is numbered. The room echoes every change
  // back; an echo of an older change of ours (we've clicked again since) must
  // not repaint the sidebar, or a quick second click would seem undone and
  // the next click would act on the wrong state.
  let settingsSeq = 0;
  function requestApplySettings() {
    if (suppressSettingsApplyEcho) return;
    const f = midGameFilterState;
    const values = { ...copyFilters(f), rate: SBMpRules.readingSpeed(document.getElementById('mpSettingsRateSlider').value) };
    if (myState.role === 'host') {
      hostApplySettingsFromValues(values, myState.myId);
    } else if (client) {
      settingsSeq++;
      client.send({
        type: 'updateSettings', seq: settingsSeq,
        mode: values.mode, setName: values.setName, packetNumbers: values.packetNumbers,
        rebuzz: values.rebuzz, skip: values.skip, timer: values.timer, isPublic: values.isPublic, locked: values.locked,
        subjects: [...values.subjects], qtypes: [], formats: [], levels: [], visuals: [],
        tournaments: [...values.tournaments], roundRange: values.roundRange, yearRange: values.yearRange,
        rate: values.rate,
      });
    }
  }

  /* ================= SIDEBAR AND CHAT BOX ================= */
  // As in Play: the sidebar is open beside the question on wide screens and
  // folded to the timer above it on narrow ones; the gear (or e) toggles it.
  const WIDE = window.matchMedia('(min-width: 992px)');
  function toggleSidebar() {
    const el = document.getElementById('settings');
    if (WIDE.matches) {
      // As on QB Reader, the question and the button bar widen into the
      // space the sidebar leaves.
      el.classList.toggle('collapsed');
      document.body.classList.toggle('sidebar-collapsed', el.classList.contains('collapsed'));
    } else el.classList.toggle('show');
  }
  // On a phone, as on QB Reader, a new question closes the settings.
  function hideSettingsOnPhone() {
    if (!window.matchMedia('(min-width: 992px)').matches) document.getElementById('settings').classList.remove('show');
  }
  function showChatRow() {
    const row = document.getElementById('mpChatRow');
    row.classList.remove('d-none');
    document.getElementById('mpChatInput').focus();
    startLiveChat();
  }
  function hideChatRow() {
    endLiveChat(true);
    document.getElementById('mpChatRow').classList.add('d-none');
    document.getElementById('mpChatInput').value = '';
    document.getElementById('mpChatInput').blur();
  }

  function doClearStats() {
    if (myState.role === 'host') hostClearStats(myState.myId);
    else if (client) client.send({ type: 'clearStats' });
  }

  /* ================= YOUR NAME ================= */
  // The username box in the sidebar, as on QB Reader: changing it renames
  // you for everyone ("Bob changed their username to Rob"). Emptied (and
  // left, or Enter pressed), it gives you a new random name, as on QB
  // Reader. (Until December 6, 2026 an empty box put your old name back.)
  function submitRename(raw) {
    let name = (raw || '').trim().slice(0, SBMpRules.LIMITS.name);
    if (!name) {
      name = SBNames.playerName().slice(0, SBMpRules.LIMITS.name);
      document.getElementById('mpUsername').value = name;
    }
    saveName(name);
    // Asking for a name the room would make into the one you already have
    // (you are "abc 2" because someone else is "abc", and you delete the 2)
    // changes nothing, so no new player list comes back to refill the box:
    // put your name back in it now (December 17, 2026; it stayed "abc").
    const meNow = game.players.find((p) => p.id === myState.myId);
    if (meNow && roomNameFor(name) === meNow.name) document.getElementById('mpUsername').value = meNow.name;
    if (myState.role === 'host') hostRenamePlayer(myState.myId, name);
    else if (client) client.send({ type: 'rename', name });
    setTimeout(beat, 500);
  }
  // The name the room would give you for the name you ask for: the same
  // rule as uniqueName, from the player list the room last sent.
  function roomNameFor(desired) {
    const taken = new Set(game.players.filter((p) => p.id !== myState.myId).map((p) => p.name));
    (game.departed || []).forEach((d) => taken.add(d.name));
    if (!taken.has(desired)) return desired;
    let n = 2;
    while (taken.has(`${desired} ${n}`)) n++;
    return `${desired} ${n}`;
  }

  // multiplayer.html?room=NAME (&private=true for a new private room) opens
  // that room straight away; a permanent room's name in links (?room=general,
  // ?room=bio) opens it, as do the older ?lobby=KEY links. With neither, this
  // is the lobby page.
  function joinFromLink() {
    let params;
    try { params = new URLSearchParams(location.search); } catch (e) { return false; }
    const roomParam = (params.get('room') || '').trim().toLowerCase();
    const permanentSlug = SBMpRules.publicLobbies(SBData.meta).some((l) => SBMpRules.lobbySlug(l) === roomParam) ? roomParam : null;
    const lobbyKey = params.get('lobby') || permanentSlug;
    if (lobbyKey) {
      const lobby = SBMpRules.findPublicLobby(SBData.meta, lobbyKey);
      if (!lobby) { document.documentElement.classList.remove('mp-direct'); SBSite.alert('That room doesn’t exist. Pick one below.'); return false; }
      joinPublicLobby(lobbyList.find((l) => l.key === lobby.key) || lobby);
      return true;
    }
    const name = SBMpRules.cleanRoomName(params.get('room') || '');
    if (!name) { document.documentElement.classList.remove('mp-direct'); return false; }
    joinNamedRoom(name, params.get('private') === 'true', params.get('listed') === '1');
    return true;
  }

  function wireGameControls() {
    document.getElementById('mpUsername').addEventListener('change', (e) => submitRename(e.target.value));
    document.getElementById('mpUsername').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } });
    document.getElementById('mpBuzzBtn').addEventListener('click', function () { this.blur(); if (canBuzzNow() && myState.role !== 'host') primeKeyboard(); doBuzz(); });
    document.getElementById('mpNextBtn').addEventListener('click', function () { this.blur(); handleNextBtn(); });
    document.getElementById('mpOverrideBtn').addEventListener('click', (e) => { e.preventDefault(); doOverride(); });
    document.getElementById('mpPauseBtn').addEventListener('click', function () { this.blur(); doTogglePause(); });
    document.getElementById('mpSettingsBtn').addEventListener('click', function () { this.blur(); toggleSidebar(); });
    document.getElementById('mpSettingsBtn').innerHTML = SBIcons.gear;
    document.getElementById('mpChatBtn').addEventListener('click', function () {
      this.blur();
      if (document.getElementById('mpChatRow').classList.contains('d-none')) showChatRow(); else hideChatRow();
    });
    document.getElementById('mpRoomCodeDisplay').addEventListener('click', copyRoomCode);
    document.getElementById('mpRoomCodeDisplay').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); copyRoomCode(); }
    });
    document.getElementById('mpSubmitBtn').addEventListener('click', () => doSubmitAnswer(document.getElementById('mpAnswerInput').value));
    document.getElementById('mpAnswerInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); doSubmitAnswer(document.getElementById('mpAnswerInput').value); }
    });
    document.getElementById('mpAnswerInput').addEventListener('input', (e) => doTypingInput(e.target.value));
    const sendFromBox = () => {
      const input = document.getElementById('mpChatInput');
      // (Cut off, the message stays in the box, to send once back.)
      if (sendChat(input.value) === false) return;
      hideChatRow();
    };
    document.getElementById('mpChatSendBtn').addEventListener('click', sendFromBox);
    document.getElementById('mpChatInput').addEventListener('input', (e) => onChatTyping(e.target.value));
    document.getElementById('mpChatInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); sendFromBox(); }
      if (e.key === 'Escape') { e.preventDefault(); hideChatRow(); }
    });
    // The keys: space buzz, n next, s skip, p pause, e settings, enter
    // chat, k show/hide the last question, t star/unstar it; q override.
    document.addEventListener('keydown', (e) => {
      if (document.getElementById('mpGameScreen').style.display === 'none') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (window.SBSite && SBSite.modalOpen()) return;
      if (SBPlay.typingIn(e.target)) return;
      switch ((e.key || '').toLowerCase()) {
        case ' ':
          // Nothing focused (a history card, its star) acts on this Space too.
          e.preventDefault();
          if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
          doBuzz();
          return;
        case 'n': nextKey(); return;
        case 's': doSkip(); return;
        case 'p': doTogglePause(); return;
        case 'e': toggleSidebar(); return;
        case 'k': SBPlay.toggleLatest(historyEl()); return;
        case 't': SBPlay.starLatest(historyEl()); return;
        case 'q': doOverride(); return;
        case 'enter': case '/': e.preventDefault(); showChatRow(); return;
        default:
      }
    });
    // Safety net for the tab-throttling desync bug: when the tab regains
    // focus, force the reveal to catch up to whatever phase we're actually in.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      // (Not while someone answers: the reading waits there, mid-question.)
      if (game.phase !== 'reading' && game.phase !== 'answering' && game.phase !== 'lobby' && revealCtl && !revealCtl.isDone()) {
        revealCtl.skipToEnd();
      }
      fullRenderFromState();
    });
  }

  // Leaving on purpose (closing the tab, navigating away): say goodbye, so
  // everyone takes this player off at once instead of waiting to notice,
  // and free the room's door if this player held it.
  window.addEventListener('pagehide', () => {
    try { if (mesh) mesh.leave(); } catch (e) { /* the page is going anyway */ }
    leaveRoomList();
  });
  // Back on this page with the browser's saved copy, still in the room:
  // heartbeats start again.
  window.addEventListener('pageshow', (e) => { if (e.persisted && myState.role && leftRoomList) startHeartbeat(); });

  // The lobby needs only meta.json, so it shows at once; the question bank
  // (SBData.load, started from <head> on the lobby, on reaching the room
  // from a link) keeps downloading and is waited for only by whoever runs
  // the game.
  let lobbyRendered = false;
  SBData.loadMeta().then(() => {
    myState.pid = myPid();
    initPublicLobbies();
    initLobby();
    wireGameControls();
    if (!joinFromLink()) {
      lobbyRendered = true;
      renderRoomLists();
      // Get ready to play while the lobby is read: the TURN logins and this
      // player's connection, so picking a room only has the room to reach.
      const soon = window.requestIdleCallback || ((fn) => setTimeout(fn, 300));
      soon(() => { if (!myState.role) openMesh().catch(() => {}); });
    }
  }).catch((err) => {
    document.documentElement.classList.remove('mp-direct');
    const msg = document.createElement('p');
    msg.textContent = SBData.loadErrorText(err);
    document.getElementById('lobbyScreen').replaceChildren(msg);
  });
})();
