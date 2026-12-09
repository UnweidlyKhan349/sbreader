// frequency-list/ (frequency-list/index.html), as QB Reader's frequency
// lists: a link per subject. Each subject's list is a page of its own under
// it, frequency-list/biology and so on, built ahead of time with the table in the page
// (tools/build-frequency-pages.js). Until December 1, 2026 the lists were
// drawn on this page from ?subject=<key>; an old link like that now opens
// the subject's page. (Round, limit, type and year filters and TXT/CSV
// downloads were on the lists until November 22, 2026; the old links'
// filters are dropped.)
(function () {
  const { escapeHtml } = SBData;
  const root = document.getElementById('freqPage');
  const subject = new URLSearchParams(location.search).get('subject');
  // Keep in step with SLUGS in tools/build-frequency-pages.js.
  const SLUGS = { bio: 'biology', chem: 'chemistry', ess: 'earth-and-space', energy: 'energy', math: 'math', phys: 'physics' };
  // Links are from the site root (the page's <base href="/">).
  const pageOf = (key) => 'frequency-list/' + (SLUGS[key] || key);

  if (subject && SLUGS[subject]) { location.replace(pageOf(subject)); return; }

  SBData.loadMeta().then(() => {
    const items = SBData.meta.subjects.map((s) => `<li class="list-group-item"><a href="${pageOf(s.key)}">${escapeHtml(s.label)}</a></li>`).join('');
    root.innerHTML = (subject ? '<p>No such subject.</p>' : '')
      + '<p class="lead">Choose a link below to view the frequency list for that subject.</p>'
      + `<ul class="text-center list-group list-group-horizontal-md">${items}</ul>`;
  }).catch((err) => { root.innerHTML = `<p>${escapeHtml(SBData.loadErrorText(err))}</p>`; });
})();
