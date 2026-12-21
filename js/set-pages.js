// A set's page and a packet's page, as QB Reader's set and packet pages.
//   /sets/<slug>/     the set's packets, with their counts
//   /sets/<slug>/<N>  every question in packet N, read in order, each with
//                     its answer line
// Both list every question the packets have, the ones that aren't played
// (data/removed/, SBData.loadRemoved) too, shown and counted like the rest
// (until December 1, 2026 they were dimmed, with why, in a column of their
// own).
// Each question's header names the subject its packet prints, even where
// the bank files it under another (data/packet-subjects/; December 20,
// 2026): a question the packet printed as General Science reads General
// Science here, and Biology in Play.
// The deployed site has a page at each of those addresses, built by
// tools/build-pages.js from set.html and packet.html, with the content
// already in the HTML (for search engines) and data-set / data-packet on
// #setPage; this script then redraws it with the interactive parts.
// set.html and packet.html themselves, with no content, are served at those
// addresses when a built page isn't there (offline, by the service worker;
// locally, by the test server), and then read the set and packet from the
// address.
// Each set and packet has only that one address (since December 7, 2026):
// the old ones, set?set=<slug> and packet?set=<slug>&packet=<N>, go on to it.
(function () {
  const { escapeHtml } = SBData;
  const params = new URLSearchParams(location.search);
  const root = document.getElementById('setPage');
  const isPacket = document.body.dataset.page === 'packet';
  const where = location.pathname.match(/\/sets\/([^/]+)\/(?:(\d+)(?:\.html)?|index\.html)?$/);
  const slug = root.dataset.set || (where ? decodeURIComponent(where[1]) : '');
  const packetNum = parseInt(root.dataset.packet || (where && where[2]), 10);
  const setHref = (s) => `sets/${encodeURIComponent(s)}/`;
  const packetHref = (s, n) => `sets/${encodeURIComponent(s)}/${n}`;
  if (!slug) {
    const old = params.get('set');
    const n = parseInt(params.get('packet'), 10);
    location.replace(!old ? 'set-list' : isPacket && n > 0 ? packetHref(old, n) : setHref(old));
    return;
  }
  function fail(text) {
    root.innerHTML = `<p>${escapeHtml(text)}</p><p><a href="set-list">Back to all sets</a></p>`;
  }
  // The page's main heading, for screen readers (it isn't shown): the set's
  // or packet's name once it's known.
  function setPageHeading(text) {
    const h = document.getElementById('pageHeading');
    if (h) h.textContent = text;
  }
  function heading(html) {
    return `<div class="float-row mb-3"><span class="float-start">${html}</span><a class="float-end" href="set-list">Back to all sets</a></div>`;
  }

  function renderSet(t, packets) {
    document.title = `SBReader - ${t.name}`;
    setPageHeading(t.name);
    // Every question the packets have, played or not, counts alike (until
    // December 1, 2026 the ones not played had their own column).
    const rows = packets.map((p, i) => {
      const tu = p.questions.filter((q) => q.qtype === 'tossup').length;
      const b = p.questions.length - tu;
      return `<tr><td>${i + 1}</td><td><a href="${packetHref(t.slug, i + 1)}">${escapeHtml(p.label)}</a></td><td>${tu}</td><td>${b}</td></tr>`;
    }).join('');
    root.innerHTML = heading(`View ${escapeHtml(t.name)} here:`)
      + SBData.tournamentSourceHTML(t, packets)
      + '<div class="table-responsive"><table class="table table-hover"><thead><tr><th scope="col">#</th><th scope="col">Packet Name</th><th scope="col"># of Toss-ups</th><th scope="col"># of Bonuses</th>'
      + `</tr></thead><tbody class="table-group-divider">${rows}</tbody></table></div>`;
  }

  function renderPacket(t, packets, n) {
    const p = packets[n - 1];
    if (!p) { fail('No such packet.'); return; }
    document.title = `SBReader - ${t.name} ${p.label}`;
    setPageHeading(`${t.name} ${p.label}`);
    root.innerHTML = heading(`Packet ${n} (${escapeHtml(p.label)}) of <a href="${setHref(t.slug)}">${escapeHtml(t.name)}</a>:`)
      + SBData.packetSourceHTML(p);
    p.questions.forEach((q, i) => {
      const item = document.createElement('div');
      item.className = 'packet-question';
      const text = document.createElement('div');
      text.className = 'q-text';
      text.innerHTML = `${escapeHtml(String(q.num || i + 1))}. ` + SBData.readoutHTML(q);
      item.appendChild(text);
      if (q.visual) item.appendChild(SBData.questionFigures(q));
      if (q.choices) {
        const ch = document.createElement('div');
        ch.innerHTML = ['W', 'X', 'Y', 'Z'].filter((L) => q.choices[L]).map((L) => `${L}) ${SBData.renderMathHTML(q.choices[L])}`).join('<br>');
        item.appendChild(ch);
      }
      const a = q.answer || {};
      const ans = document.createElement('div');
      ans.innerHTML = 'ANSWER: ' + SBData.answerLineHTML(SBData.answerDisplayText(q), a.letter, SBData.shownAccepts(a), a.reject).replace(/^Answer: /, '');
      item.appendChild(ans);
      root.appendChild(item);
      if (i < p.questions.length - 1) root.appendChild(document.createElement('hr'));
    });
  }

  SBData.loadSet(slug).then((t) => (t ? Promise.all([t, SBData.loadRemoved(t), SBData.loadPacketSubjects(t), SBData.loadPacketWording(t)]) : [null])).then(([t, removed, printed, wording]) => {
    if (!t) { fail('No set with that name.'); return; }
    const packets = SBPlay.packetsOf(t.slug, removed);
    // Each question's subject as its packet prints it (December 20, 2026).
    packets.forEach((p) => SBData.applyPacketSubjects(p.questions, printed));
    // And its wording, where the bank changed the words (December 21, 2026).
    packets.forEach((p) => SBData.applyPacketWording(p.questions, wording));
    if (isPacket) renderPacket(t, packets, packetNum);
    else renderSet(t, packets);
  }).catch((err) => fail(SBData.loadErrorText(err)));
})();
