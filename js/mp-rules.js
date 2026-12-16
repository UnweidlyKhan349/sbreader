/* SB Reader - multiplayer rules with no DOM or network code, so they can be
   tested in Node.

   cleanHostMessage: anyone with the room code can connect and send arbitrary
   data, so the player running the game (the coordinator) only ever acts on
   the cleaned copy this returns - known
   type, string fields cut to length, settings limited to values that exist
   in meta.json. */
(function (global) {
  const LIMITS = { name: 24, answer: 200, chat: 300 };
  // Reading speed, as on QB Reader: 0 (slowest) to 100, 50 by default.
  const RATE_MIN = 0;
  const RATE_MAX = 100;
  const RATE_DEFAULT = 50;
  function readingSpeed(v) {
    const n = typeof v === 'string' && v.trim() === '' ? NaN : Number(v == null ? NaN : v);
    return isFinite(n) ? Math.round(Math.max(RATE_MIN, Math.min(RATE_MAX, n))) : RATE_DEFAULT;
  }

  function str(v, max) {
    return typeof v === 'string' ? v.slice(0, max) : '';
  }
  function knownValues(v, allowed) {
    if (!Array.isArray(v)) return [];
    return [...new Set(v.filter((x) => typeof x === 'string' && allowed.has(x)))];
  }
  function clampNumber(v, lo, hi, fallback) {
    const n = typeof v === 'number' ? v : parseFloat(v);
    return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : fallback;
  }

  function settingsFromMeta(meta) {
    const keyOf = (s) => (typeof s === 'string' ? s : s.key);
    const rounds = meta.rounds && meta.rounds.length ? meta.rounds : [1];
    return {
      subjects: new Set((meta.subjects || []).map(keyOf)),
      qtypes: new Set(meta.qtypes || []),
      formats: new Set(meta.formats || []),
      levels: new Set(meta.levels || ['hs', 'ms']),
      visuals: new Set(['visual', 'text']),
      tournaments: new Set((meta.tournaments || []).map((t) => t.slug)),
      maxRound: Math.max(1, ...rounds),
      years: yearsOf(meta),
    };
  }
  // The first and last of the tournaments' years.
  function yearsOf(meta) {
    const ys = (meta.tournaments || []).map((t) => parseInt(String(t.date || '').slice(0, 4), 10)).filter((y) => y > 0);
    return ys.length ? [Math.min(...ys), Math.max(...ys)] : null;
  }

  // announceRounds: the sender let go of the round slider; the room says what
  // the rounds are now (from its own settings, not the message).
  const NO_FIELDS = new Set(['buzz', 'next', 'togglePause', 'skip', 'override', 'announceRounds', 'announceYears', 'clearStats']);

  // A player's ID for the life of their browser, sent with 'join' so a
  // player who drops out and comes back gets their score back. Not a secret: it only ever guards a practice score.
  const PID_RE = /^[A-Za-z0-9_-]{8,40}$/;
  function cleanPid(v) {
    return typeof v === 'string' && PID_RE.test(v) ? v : '';
  }

  /* Who runs the game. Every player holds the whole live game, but buzzes,
     timers and grading still need one player to rule on them, the
     "coordinator". It's simply the longest-standing player still connected,
     so when they leave, everyone agrees at once on who carries on, and that
     player continues from their own copy without missing a beat.

     coordinatorOrder: the room's player IDs in joining order, then anyone
     connected who isn't on the list yet (in ID order). */
  function coordinatorOrder(playerIds, extraIds) {
    const out = [];
    const seen = new Set();
    const add = (id) => { if (typeof id === 'string' && !seen.has(id)) { seen.add(id); out.push(id); } };
    (playerIds || []).forEach(add);
    [...(extraIds || [])].sort().forEach(add);
    return out;
  }
  function pickCoordinator(order, isUp) {
    return order.find((id) => isUp(id)) || null;
  }
  // Who should run the game: the player with the shortest average round
  // trip to everyone else. `ids` are the players online; `rtt(a, b)` is a
  // round trip in ms or null (either direction will do). A player with a
  // missing figure can't be judged and isn't picked. Returns
  // { best, bestMs, ms: { id: average } }.
  function pickBestConnected(ids, rtt) {
    const ms = {};
    ids.forEach((c) => {
      const others = ids.filter((o) => o !== c);
      if (!others.length) { ms[c] = 0; return; }
      let sum = 0;
      for (const o of others) {
        const v = rtt(c, o) ?? rtt(o, c);
        if (typeof v !== 'number') { ms[c] = null; return; }
        sum += v;
      }
      ms[c] = sum / others.length;
    });
    let best = null;
    ids.forEach((c) => { if (ms[c] != null && (best == null || ms[c] < ms[best])) best = c; });
    return { best, bestMs: best == null ? null : ms[best], ms };
  }
  // Whether to hand the game over: only for a clear gain (at least
  // HANDOFF_GAIN_MS on average, and to at most HANDOFF_RATIO of the time
  // now), so that ordinary jitter never moves it.
  const HANDOFF_GAIN_MS = 80;
  const HANDOFF_RATIO = 0.6;
  function worthHandingOff(currentMs, bestMs) {
    if (typeof currentMs !== 'number' || typeof bestMs !== 'number') return false;
    return currentMs - bestMs >= HANDOFF_GAIN_MS && bestMs <= currentMs * HANDOFF_RATIO;
  }

  // QB Reader keeps rooms and players in its server's memory, and the
  // server restarts every day at 08:00 UTC: that's when offline players'
  // scores and idle rooms go. The same hour is kept here (and in
  // supabase/schema.sql, mp_last_restart). This is the latest restart at or
  // before `now`, in ms.
  const RESTART_HOUR_UTC = 8;
  function lastRestart(now) {
    const d = new Date(now);
    const t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), RESTART_HOUR_UTC);
    return t <= now ? t : t - 24 * 60 * 60 * 1000;
  }
  // Players who leave stay in the room's player list, marked offline, with
  // their score, until the next restart (there's no timer per player). This
  // checks the entry is well formed and from after the last one.
  function stillOffline(entry, now) {
    return !!entry && typeof entry.leftAt === 'number' && entry.leftAt >= lastRestart(now);
  }

  // Rooms are named, as on QB Reader (multiplayer.html?room=<name>). A name
  // is kept to letters, digits and dashes (spaces become dashes), lower
  // case, at most 32 characters; its PeerJS door is sbowl-room-<name>.
  // "pub-" is the built-in rooms' prefix in the room list ("pub-all" is
  // General), so a name can't start with it: "pub-all" becomes "all".
  const ROOM_PREFIX = 'sbowl-room-';
  function cleanRoomName(name) {
    return (typeof name === 'string' ? name : '').toLowerCase().trim()
      .replace(/\s+/g, '-').replace(/[^a-z0-9-]+/g, '').replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '').replace(/^(?:pub(?:-|$))+/, '').replace(/^-+/, '')
      .slice(0, 32).replace(/-+$/, '');
  }
  function roomPeerId(name) {
    const clean = cleanRoomName(name);
    return clean ? ROOM_PREFIX + clean : '';
  }

  function rankIn(order, id) {
    const i = order.indexOf(id);
    return i < 0 ? Infinity : i;
  }
  // Every message from a coordinator is stamped with its term, which goes up
  // by one each time a new player takes over. Follow a message when it's our
  // coordinator's (same term), or when it's a legitimate takeover:
  //   - the sender is a member of the room (in `order`),
  //   - the term is newer, but by at most MAX_TERM_STEP (a takeover adds
  //     one; a few in quick succession can add a little more), and
  //   - our coordinator has gone (isUp says so), or the sender is the one
  //     the room would pick next without it (the first player still up in
  //     the order, the same rule onMemberLeft uses).
  // So a larger number alone doesn't make anyone the coordinator. If two
  // players took over in the same term, the one earlier in the order wins.
  // Before we have a coordinator (just joined, when nobody is a member yet
  // to us), the first player to speak with a term is followed; once we've
  // named the next coordinator ourselves (ours left), its newer term is.
  // view: { term, coordinatorId, order, isUp(id) }
  const MAX_TERM_STEP = 3;
  function acceptsCoordinator(view, from, term) {
    if (typeof term !== 'number' || !Number.isFinite(term) || term < 0) return false;
    const order = view.order || [];
    if (view.coordinatorId == null) return true;
    if (from === view.coordinatorId) return term >= view.term && term - view.term <= MAX_TERM_STEP;
    if (!order.includes(from)) return false;
    if (term > view.term) {
      if (term - view.term > MAX_TERM_STEP) return false;
      const isUp = typeof view.isUp === 'function' ? view.isUp : () => true;
      if (!isUp(view.coordinatorId)) return true;
      return pickCoordinator(order.filter((id) => id !== view.coordinatorId), isUp) === from;
    }
    if (term < view.term) return false;
    const a = rankIn(order, from);
    const b = rankIn(order, view.coordinatorId);
    return a < b || (a === b && from < view.coordinatorId);
  }

  // Vote kicks, as on QB Reader: a player who has answered a question
  // correctly can start one (with no 90-second wait between them since
  // December 14, 2026); it needs three quarters of the players online, and
  // at least two votes; a kicked player can't come back for 30 minutes.
  const KICK_BAN_MS = 30 * 60 * 1000;
  function votekickThreshold(online) { return Math.max(Math.floor((online || 0) * 3 / 4), 2); }
  function isKicked(kicked, pid, now) {
    if (!pid || !Array.isArray(kicked)) return false;
    const t = now == null ? Date.now() : now;
    return kicked.some((k) => k && k.pid === pid && t - k.at < KICK_BAN_MS);
  }

  // A room owner's proof, sent with 'join' (see the room owner section of
  // js/multiplayer.js): their public key ("x.y", base64url), the time, and
  // a signature, which whoever runs the game checks.
  const B64URL = /^[A-Za-z0-9_-]+$/;
  function cleanOwnerProof(v) {
    if (!v || typeof v !== 'object') return null;
    const key = typeof v.key === 'string' && v.key.length <= 200 && /^[A-Za-z0-9_-]{20,100}\.[A-Za-z0-9_-]{20,100}$/.test(v.key) ? v.key : '';
    const sig = typeof v.sig === 'string' && v.sig.length <= 200 && B64URL.test(v.sig) ? v.sig : '';
    const ts = typeof v.ts === 'number' && Number.isFinite(v.ts) ? v.ts : NaN;
    return key && sig && Number.isFinite(ts) ? { key, ts, sig } : null;
  }
  // What a room's owner can do to another player.
  const OWNER_ACTIONS = new Set(['ban']);

  // Returns a cleaned copy of `msg`, or null when it should be ignored.
  // A chat message's ID ties its live, still-being-typed copy to the sent one.
  function cleanChatId(v) { return typeof v === 'string' && /^[a-z0-9]{4,16}$/.test(v) ? v : null; }

  function cleanHostMessage(msg, meta) {
    if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') return null;
    const { type } = msg;
    if (NO_FIELDS.has(type)) return { type };
    // "I was right" on an earlier question: which one (its index in the run)
    if (type === 'overridePast') {
      const idx = msg.idx;
      return typeof idx === 'number' && Number.isInteger(idx) && idx >= 0 && idx < 1000000 ? { type, idx } : null;
    }
    if (type === 'join') {
      const out = { type, name: str(msg.name, LIMITS.name).trim() || 'Player' };
      const pid = cleanPid(msg.pid);
      if (pid) out.pid = pid;
      const owner = cleanOwnerProof(msg.owner);
      if (owner) out.owner = owner;
      // Came from the lobby's list of public rooms (which may be out of
      // date): a room that has gone private since turns them away.
      if (msg.listed === true) out.listed = true;
      return out;
    }
    if (type === 'ownerAction') {
      if (!OWNER_ACTIONS.has(msg.action)) return null;
      const targetId = str(msg.targetId, 80);
      const targetPid = cleanPid(msg.targetPid);
      if (!targetId && !targetPid) return null;
      return { type, action: msg.action, targetId: targetId || null, targetPid: targetPid || null };
    }
    if (type === 'votekick') {
      const targetId = str(msg.targetId, 80);
      return targetId ? { type, targetId } : null;
    }
    if (type === 'rename') {
      const name = str(msg.name, LIMITS.name).trim();
      return name ? { type, name } : null;
    }
    if (type === 'pings') {
      // A player's round-trip times to the others (ms, by peer ID), and
      // whether they have the question bank, for picking who runs the game
      // (see pickBestConnected).
      const rtts = {};
      if (msg.rtts && typeof msg.rtts === 'object' && !Array.isArray(msg.rtts)) {
        Object.keys(msg.rtts).slice(0, 64).forEach((id) => {
          const v = msg.rtts[id];
          if (/^[A-Za-z0-9_-]{1,64}$/.test(id) && typeof v === 'number' && Number.isFinite(v) && v >= 0 && v < 60000) rtts[id] = Math.round(v);
        });
      }
      return { type, rtts, bank: msg.bank === true };
    }
    if (type === 'submitAnswer') return { type, text: str(msg.text, LIMITS.answer) };
    if (type === 'typing') {
      const out = { type, text: str(msg.text, LIMITS.answer) };
      if (Number.isInteger(msg.seq) && msg.seq > 0) out.seq = msg.seq;
      return out;
    }
    if (type === 'chatSend') {
      const text = str(msg.text, LIMITS.chat).trim();
      if (!text) return null;
      const cid = cleanChatId(msg.cid);
      return cid ? { type, text, cid } : { type, text };
    }
    if (type === 'updateSettings') {
      const known = settingsFromMeta(meta);
      let roundRange = null;
      if (Array.isArray(msg.roundRange) && msg.roundRange.length === 2) {
        const lo = Math.round(clampNumber(msg.roundRange[0], 1, known.maxRound, 1));
        const hi = Math.round(clampNumber(msg.roundRange[1], 1, known.maxRound, known.maxRound));
        roundRange = [Math.min(lo, hi), Math.max(lo, hi)];
      }
      // A year range within the bank's years; the whole span means no limit.
      let yearRange = null;
      if (known.years && Array.isArray(msg.yearRange) && msg.yearRange.length === 2) {
        const [first, last] = known.years;
        const lo = Math.round(clampNumber(msg.yearRange[0], first, last, first));
        const hi = Math.round(clampNumber(msg.yearRange[1], first, last, last));
        yearRange = [Math.min(lo, hi), Math.max(lo, hi)];
        if (yearRange[0] === first && yearRange[1] === last) yearRange = null;
      }
      return {
        type,
        // Questions are always random ones matching the filters. (Reading a
        // set's packets in order was a mode once; a message from an older
        // copy that still asks for it gets random questions.)
        mode: 'random',
        setName: '',
        packetNumbers: '',
        rebuzz: msg.rebuzz === true,
        // Allow skips (on unless turned off).
        skip: msg.skip !== false,
        // The timer is always on (Enable timer was a room setting once).
        timer: true,
        isPublic: msg.isPublic !== false,
        // Lock room from new players (as on QB Reader): private rooms only.
        locked: msg.locked === true && msg.isPublic === false,
        subjects: knownValues(msg.subjects, known.subjects),
        qtypes: knownValues(msg.qtypes, known.qtypes),
        formats: knownValues(msg.formats, known.formats),
        levels: knownValues(msg.levels, known.levels),
        visuals: knownValues(msg.visuals, known.visuals),
        tournaments: knownValues(msg.tournaments, known.tournaments),
        roundRange,
        yearRange,
        includeUnlabeled: msg.includeUnlabeled !== false,
        rate: readingSpeed(msg.rate),
        // The sender's count of its own changes, echoed back so it can tell
        // a stale echo from its latest change.
        seq: Number.isSafeInteger(msg.seq) && msg.seq >= 0 ? msg.seq : 0,
      };
    }
    return null;
  }

  // Whether a player may flip their own grade on the current question:
  // they were graded, and nobody else has been overridden to correct.
  // Someone who was marked wrong may say "I was right" even after another
  // player was graded correct: the question is theirs then, and the other
  // player's answer is marked wrong (two players can't both score on one
  // question; see hostOverrideLastGrade). attempts: [{ playerId, correct }].
  // overrideLocked is the ID of the player overridden to correct (false if
  // none): only they may still take it back ("I was wrong"). A bare `true`
  // locks everyone.
  // Anyone who buzzed can override their own answer, also after someone
  // else has been overridden to correct (there's no lock since November 22,
  // 2026: each "I was right" takes the question from whoever had it).
  // `overrideLocked` is still passed by older callers and ignored.
  function canOverrideOwn(attempts, playerId, overrideLocked) { // eslint-disable-line no-unused-vars
    return attempts.some((a) => a.playerId === playerId);
  }

  /* cleanClientMessage: what whoever runs the game (the coordinator) sends
     the other players. Any player can come to run the game (the next in
     line takes over at once), so the others take a cleaned copy too: known
     type, every field of the type it should be, strings cut to length,
     lists cut to size, entries of the wrong shape dropped. A malformed
     message used to be applied as it came, and one with, say, a player list
     that wasn't a list, or a phase that doesn't exist, left the room stuck
     for everyone, even after its sender had gone (fixed on December 16,
     2026). Returns the cleaned copy, or null when it should be ignored. */
  const PHASES = new Set(['lobby', 'reading', 'buzzwindow', 'answering', 'reveal']);
  const TICK_KINDS = new Set(['buzz', 'answer']);
  const CATEGORIES = new Set(['correct', 'incorrect', 'skipped']);
  const CLIENT_LIMITS = { id: 80, name: 40, question: 20000, choice: 2000, answer: 4000, list: 500, log: 5000, players: 200 };
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const num = (v, lo, hi, fb) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fb);
  const count = (v) => Math.round(num(v, 0, 1e7, 0));
  const strOrNull = (v, max) => (typeof v === 'string' ? v.slice(0, max) : null);
  const idOf = (v) => (typeof v === 'string' && v && v.length <= CLIENT_LIMITS.id ? v : null);
  const list = (v, max, clean) => (Array.isArray(v) ? v.slice(0, max).map(clean).filter((x) => x != null) : []);
  const strings = (v, max, len) => list(v, max, (x) => (typeof x === 'string' ? x.slice(0, len) : null));
  const smallNum = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' && v.length <= 20 ? v : null);

  function cleanPlayer(p, needId) {
    if (!isObj(p)) return null;
    const id = idOf(p.id);
    if (needId && !id) return null;
    const out = {
      id, name: str(p.name, CLIENT_LIMITS.name) || 'Player', score: Math.round(num(p.score, -1e7, 1e7, 0)),
      correct: count(p.correct), incorrect: count(p.incorrect), negs: count(p.negs), celN: count(p.celN), celSum: num(p.celSum, 0, 1e7, 0),
      pid: cleanPid(p.pid) || null, owner: p.owner === true,
    };
    if (idOf(p.connId)) out.connId = p.connId;
    if (typeof p.leftAt === 'number' && Number.isFinite(p.leftAt)) out.leftAt = p.leftAt;
    if (p.offline === true) out.offline = true;
    return out;
  }
  function cleanImage(im) {
    return isObj(im) && typeof im.src === 'string' && im.src.length <= 300 ? { src: im.src, w: num(im.w, 0, 10000, 0), h: num(im.h, 0, 10000, 0) } : null;
  }
  // A question as the coordinator sends it (its sanitizeQuestion: no answer).
  function cleanQuestion(q) {
    if (!isObj(q) || typeof q.question !== 'string') return null;
    const choices = isObj(q.choices)
      ? { W: str(q.choices.W, CLIENT_LIMITS.choice), X: str(q.choices.X, CLIENT_LIMITS.choice), Y: str(q.choices.Y, CLIENT_LIMITS.choice), Z: str(q.choices.Z, CLIENT_LIMITS.choice) }
      : null;
    return {
      id: typeof q.id === 'number' && Number.isFinite(q.id) ? q.id : typeof q.id === 'string' ? q.id.slice(0, CLIENT_LIMITS.id) : null,
      tournament: str(q.tournament, 200), roundLabel: strOrNull(q.roundLabel, 100), round: smallNum(q.round), num: smallNum(q.num),
      subject: str(q.subject, 40), format: str(q.format, 40), qtype: q.qtype === 'bonus' ? 'bonus' : 'tossup', level: str(q.level, 40),
      question: q.question.slice(0, CLIENT_LIMITS.question), visual: q.visual === true, images: list(q.images, 10, cleanImage),
      packetSize: typeof q.packetSize === 'number' && Number.isFinite(q.packetSize) ? q.packetSize : undefined,
      choices,
    };
  }
  // The answer shown at the end of a question.
  function cleanReveal(r) {
    if (!isObj(r)) return null;
    return {
      answerText: str(r.answerText, CLIENT_LIMITS.answer), letter: strOrNull(r.letter, 4),
      accept: strings(r.accept, 50, CLIENT_LIMITS.answer), reject: strings(r.reject, 50, CLIENT_LIMITS.answer),
      sourceUrl: strOrNull(r.sourceUrl, 500),
    };
  }
  // A buzz (on the question being read, or kept with a finished one).
  function cleanAttempt(a) {
    if (!isObj(a)) return null;
    const out = {
      playerId: idOf(a.playerId), pid: cleanPid(a.pid) || null, playerName: str(a.playerName, CLIENT_LIMITS.name),
      userText: str(a.userText, LIMITS.answer), correct: a.correct === true, close: a.close === true, at: num(a.at, 0, 1e15, 0),
      early: a.early === true, celerity: num(a.celerity, 0, 1, 1), displacedBy: cleanPid(a.displacedBy) || null,
    };
    if (typeof a.delta === 'number' && Number.isFinite(a.delta)) out.delta = a.delta;
    return out;
  }
  const lockOf = (v) => (typeof v === 'string' && v.length <= CLIENT_LIMITS.id ? v : false);
  // A finished question in the room's log.
  function cleanLogEntry(e) {
    if (!isObj(e)) return null;
    const question = cleanQuestion(e.question);
    if (!question) return null;
    const out = {
      question, answer: cleanReveal(e.answer) || cleanReveal({}), category: CATEGORIES.has(e.category) ? e.category : 'skipped',
      answeredBy: strOrNull(e.answeredBy, CLIENT_LIMITS.name), userText: strOrNull(e.userText, LIMITS.answer),
      attempts: list(e.attempts, 100, cleanAttempt), idx: Math.round(num(e.idx, -1, 1e6, -1)), overrideLocked: lockOf(e.overrideLocked),
      at: num(e.at, 0, 1e15, 0),
    };
    if (typeof e.cardAt === 'number' && Number.isFinite(e.cardAt)) out.cardAt = e.cardAt;
    return out;
  }
  function cleanChatEntry(c) {
    if (!isObj(c) || typeof c.text !== 'string') return null;
    const out = { from: idOf(c.from), name: str(c.name, CLIENT_LIMITS.name), text: c.text.slice(0, LIMITS.chat), ts: num(c.ts, 0, 1e15, 0) };
    if (c.system === true) out.system = true;
    const cid = cleanChatId(c.cid);
    if (cid) out.cid = cid;
    if (typeof c.kind === 'string' && /^[a-z]{1,20}$/.test(c.kind)) out.kind = c.kind;
    if (idOf(c.by)) out.by = c.by;
    if (c.replace === true) out.replace = true;
    return out;
  }
  const cleanScores = (v) => list(v, CLIENT_LIMITS.players, (s) => (isObj(s) && idOf(s.id) ? { id: s.id, score: Math.round(num(s.score, -1e7, 1e7, 0)) } : null));
  const cleanIds = (v) => list(v, CLIENT_LIMITS.players, idOf);
  function cleanCounts(c) {
    return isObj(c) ? { correct: count(c.correct), incorrect: count(c.incorrect), negs: count(c.negs), celSum: num(c.celSum, 0, 1e7, 0), celN: count(c.celN) } : null;
  }
  function cleanTick(t) {
    if (!isObj(t)) return null;
    return { remainingMs: num(t.remainingMs, 0, 600000, 0), totalMs: num(t.totalMs, 1, 600000, 1), kind: TICK_KINDS.has(t.kind) ? t.kind : 'buzz' };
  }
  // The room's settings: the same rules as a player's request to change them.
  function cleanSettings(s, meta) {
    if (!isObj(s) || !meta) return null;
    const out = cleanHostMessage({ ...s, type: 'updateSettings' }, meta);
    delete out.type; delete out.seq;
    return out;
  }
  function cleanLobby(msg) {
    const out = { type: 'lobby', players: list(msg.players, CLIENT_LIMITS.players, (p) => cleanPlayer(p, true)), departed: list(msg.departed, CLIENT_LIMITS.players, (p) => cleanPlayer(p, false)) };
    if (Array.isArray(msg.kicked)) out.kicked = list(msg.kicked, CLIENT_LIMITS.list, (k) => (isObj(k) && cleanPid(k.pid) && typeof k.at === 'number' && Number.isFinite(k.at) ? { pid: k.pid, at: k.at } : null));
    if ('ownerKey' in msg) out.ownerKey = typeof msg.ownerKey === 'string' && msg.ownerKey.length <= 250 ? msg.ownerKey : null;
    if (Array.isArray(msg.banned)) {
      out.banned = list(msg.banned, CLIENT_LIMITS.list, (x) => cleanPid(x) || null);
      out.bannedAt = {};
      if (isObj(msg.bannedAt)) out.banned.forEach((pid) => { const t = msg.bannedAt[pid]; if (typeof t === 'number' && Number.isFinite(t)) out.bannedAt[pid] = t; });
    }
    if (typeof msg.roomCode === 'string') out.roomCode = msg.roomCode.slice(0, 80);
    return out;
  }
  function cleanClientMessage(msg, meta) {
    if (!isObj(msg) || typeof msg.type !== 'string') return null;
    const { type } = msg;
    switch (type) {
      case 'handoff': return idOf(msg.to) ? { type, to: msg.to } : null;
      case 'lobby': return cleanLobby(msg);
      case 'sync': {
        const out = {
          type, index: Math.round(num(msg.index, -1, 1e6, -1)), total: Math.round(num(msg.total, 0, 1e6, 0)), question: cleanQuestion(msg.question),
          phase: PHASES.has(msg.phase) ? msg.phase : 'lobby', buzzedPlayerId: idOf(msg.buzzedPlayerId), lockedOut: cleanIds(msg.lockedOut),
          scores: cleanScores(msg.scores), log: list(msg.log, CLIENT_LIMITS.log, cleanLogEntry),
          // (None from a coordinator on an older copy: the log says.)
          asked: Array.isArray(msg.asked) ? list(msg.asked, 100000, (x) => ((typeof x === 'number' && Number.isFinite(x)) || (typeof x === 'string' && x.length <= CLIENT_LIMITS.id) ? x : null)) : undefined,
          paused: msg.paused === true, rate: readingSpeed(msg.rate), settings: cleanSettings(msg.settings, meta),
          lastRevealData: cleanReveal(msg.lastRevealData),
          lastGrade: isObj(msg.lastGrade) ? { playerId: idOf(msg.lastGrade.playerId), correct: msg.lastGrade.correct === true, userText: str(msg.lastGrade.userText, LIMITS.answer) } : null,
          attempts: list(msg.attempts, 100, cleanAttempt), overrideLocked: lockOf(msg.overrideLocked),
          chat: list(msg.chat, CLIENT_LIMITS.list, cleanChatEntry), tick: cleanTick(msg.tick),
          readUnits: typeof msg.readUnits === 'number' && Number.isFinite(msg.readUnits) && msg.readUnits >= 0 ? msg.readUnits : null,
        };
        // Nothing to read without a question: back before the first one.
        if (!out.question && out.phase !== 'lobby') { out.phase = 'lobby'; out.index = -1; }
        return out;
      }
      case 'question': {
        const question = cleanQuestion(msg.question);
        return question ? { type, index: Math.round(num(msg.index, 0, 1e6, 0)), total: Math.round(num(msg.total, 0, 1e6, 0)), question, rate: readingSpeed(msg.rate) } : null;
      }
      case 'phase': {
        if (!PHASES.has(msg.phase)) return null;
        const out = { type, phase: msg.phase };
        if (Array.isArray(msg.lockedOut)) out.lockedOut = cleanIds(msg.lockedOut);
        return out;
      }
      case 'buzzAccepted': return idOf(msg.playerId) ? { type, playerId: msg.playerId, playerName: str(msg.playerName, CLIENT_LIMITS.name), celerity: num(msg.celerity, 0, 1, 1) } : null;
      case 'typing': {
        if (!idOf(msg.playerId)) return null;
        const out = { type, playerId: msg.playerId, text: str(msg.text, LIMITS.answer) };
        if (Number.isSafeInteger(msg.seq) && msg.seq > 0) out.seq = msg.seq;
        return out;
      }
      case 'chat': { const entry = cleanChatEntry(msg.entry); return entry ? { type, entry } : null; }
      case 'kicked': return idOf(msg.playerId) ? { type, playerId: msg.playerId, banned: msg.banned === true, rejoin: msg.rejoin === true } : null;
      case 'refused': return idOf(msg.playerId) ? { type, playerId: msg.playerId, reason: str(msg.reason, 200) } : null;
      case 'votekickRefused': case 'notice': return typeof msg.text === 'string' ? { type, text: msg.text.slice(0, 120), popup: msg.popup === true } : null;
      case 'graded': {
        if (!idOf(msg.playerId)) return null;
        const out = {
          type, playerId: msg.playerId, correct: msg.correct === true, delta: num(msg.delta, -100, 100, 0), userText: str(msg.userText, LIMITS.answer),
          scores: cleanScores(msg.scores), close: msg.close === true, counts: cleanCounts(msg.counts),
        };
        if (msg.override === true) out.override = true;
        if ('overrideLocked' in msg) out.overrideLocked = lockOf(msg.overrideLocked);
        if (idOf(msg.by)) out.by = msg.by;
        return out;
      }
      case 'reveal': {
        const out = { type, ...cleanReveal(msg) };
        if (msg.logEntry != null) { const e = cleanLogEntry(msg.logEntry); if (e) out.logEntry = e; }
        return out;
      }
      case 'pastGraded': {
        if (typeof msg.idx !== 'number' || !Number.isInteger(msg.idx)) return null;
        return {
          type, idx: msg.idx, by: cleanPid(msg.by) || null, entry: cleanLogEntry(msg.entry),
          changes: list(msg.changes, 100, (c) => (isObj(c) ? { pid: cleanPid(c.pid) || null, name: str(c.name, CLIENT_LIMITS.name), correct: c.correct === true, points: num(c.points, -100, 100, 0), celerity: num(c.celerity, 0, 1, 1) } : null)),
        };
      }
      case 'logUpdate': return { type, log: list(msg.log, CLIENT_LIMITS.log, cleanLogEntry) };
      case 'tick': return { type, ...cleanTick(msg) };
      case 'pauseState': return { type, paused: msg.paused === true };
      case 'endOfQuestions': return { type, mode: msg.mode === 'set' ? 'set' : 'random' };
      case 'settingsState': {
        const out = cleanSettings(msg, meta);
        if (!out) return null;
        return { type, ...out, by: idOf(msg.by), seq: Number.isSafeInteger(msg.seq) && msg.seq >= 0 ? msg.seq : 0 };
      }
      default: return null;
    }
  }

  // Which question a player's Toggle Correct is on: the newest one in the
  // room's log (newest first) they answered, or null. As on QB Reader, only
  // your latest answer can be toggled; it keeps its badge through questions
  // you don't answer, and loses it when you answer another (December 16,
  // 2026; every past answer kept one before).
  function latestOwnAnswerIdx(log, pid) {
    if (!pid || !Array.isArray(log)) return null;
    const e = log.find((x) => x && typeof x.idx === 'number' && Array.isArray(x.attempts) && x.attempts.some((a) => a && a.pid === pid));
    return e ? e.idx : null;
  }

  // Public lobbies: rooms with a fixed, well-known code that anyone can join
  // from the lobby list. There's no server to keep them open: the first
  // player in opens one, and like any room it lasts as long as anyone is in
  // it. General lets the room pick its subjects and starts with every
  // subject but Energy; each subject but Energy also has its own room, fixed
  // to that subject.
  const PUBLIC_PREFIX = 'sbowl-pub-';
  const NO_PUBLIC_LOBBY = new Set(['energy']);
  function publicLobbies(meta) {
    const keys = (meta.subjects || []).map((s) => (typeof s === 'string' ? s : s.key));
    return [{ key: 'all', subjects: keys.filter((k) => !NO_PUBLIC_LOBBY.has(k)) }].concat(
      keys.filter((k) => !NO_PUBLIC_LOBBY.has(k)).map((k) => ({ key: k, subjects: [k] }))
    ).map((l) => ({ ...l, peerId: PUBLIC_PREFIX + l.key }));
  }
  // A lobby's name in links: "general" for General (key 'all', which its door
  // and room-list entry keep), the subject key for the others.
  function lobbySlug(lobby) { return lobby.key === 'all' ? 'general' : lobby.key; }
  function findPublicLobby(meta, key) {
    let k = typeof key === 'string' ? key.trim().toLowerCase() : '';
    if (k === 'general') k = 'all'; // ?lobby=general (and old ?lobby=all links)
    return publicLobbies(meta).find((l) => l.key === k) || null;
  }

  global.SBMpRules = { cleanOwnerProof, cleanChatId, votekickThreshold, isKicked, KICK_BAN_MS, cleanRoomName, roomPeerId, ROOM_PREFIX, cleanHostMessage, cleanClientMessage, canOverrideOwn, latestOwnAnswerIdx, cleanPid, stillOffline, lastRestart, coordinatorOrder, pickCoordinator, acceptsCoordinator, pickBestConnected, worthHandingOff, MAX_TERM_STEP, publicLobbies, findPublicLobby, lobbySlug, LIMITS, RATE_MIN, RATE_MAX, RATE_DEFAULT, readingSpeed };
})(typeof window !== 'undefined' ? window : globalThis);
