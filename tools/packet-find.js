/* The packet's raw text for each question, for tools/packet-wording.js merge:
   from the ingest parser's record (parse.js `raw`) where the question has
   one, else by looking the question up in the packet's extracted text
   (packets laid out in ways the parser doesn't know, and spreadsheets).
   Needs .ingest/ (tools/ingest/README.md).

   find(question, url, parsedRecord, shown) ->
     { s: subject as printed, q, c?, cl?: the choices' printed letters,
       a: the answer line, note: what's printed under it } or null */
const fs = require('fs');
const path = require('path');
const { TEXT, hash, sourceKind } = require('./ingest/lib/common');
const { parsePacketText } = require('./ingest/parse');

const skel = (s) => String(s || '').normalize('NFKC').toLowerCase().replace(/[^a-z0-9]/g, '');
const files = new Map();
// Each file of a link: its text and its letters and digits alone, with
// where each one sits.
function textsOf(url) {
  const u = String(url || '').split('#')[0];
  if (files.has(u)) return files.get(u);
  const out = [];
  const add = (name, raw) => {
    const t = raw.replace(/\r\n?/g, '\n').normalize('NFC');
    let sk = '';
    const map = [];
    for (let i = 0; i < t.length; i++) for (const c of t[i].normalize('NFKC').toLowerCase()) if (/[a-z0-9]/.test(c)) { sk += c; map.push(i); }
    out.push({ name, t, sk, map });
  };
  if (sourceKind(u) === 'drive-folder') {
    const dir = path.join(TEXT, hash(u) + '.dir');
    if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir).sort()) add(f, fs.readFileSync(path.join(dir, f), 'utf8'));
  } else if (fs.existsSync(path.join(TEXT, hash(u) + '.txt'))) add('', fs.readFileSync(path.join(TEXT, hash(u) + '.txt'), 'utf8'));
  files.set(u, out);
  return out;
}

// How much of a question's text (letters and digits) sits in a stretch of
// the packet: the share of its ten-letter pieces found there.
function share(s, region) {
  let n = 0, hit = 0;
  for (let i = 0; i + 10 <= s.length; i += 10) { n++; if (region.includes(s.slice(i, i + 10))) hit++; }
  return n ? hit / n : region.includes(s) ? 1 : 0;
}
// Where a question starts in its packet: the start of its text, or a run
// from its middle or end when the start was reworded. Of several places
// (questions that begin alike), the one that holds most of its text, then
// the one followed by its answer.
function locate(q, url, shown) {
  const s = skel(shown);
  const ans = skel(q.a.t).slice(0, 14);
  const rest = q.c ? skel(['W', 'X', 'Y', 'Z'].map((k) => q.c[k]).join('')) : '';
  let best = null;
  for (const tx of textsOf(url)) {
    for (const [off, len] of [[0, 40], [0, 24], [Math.floor(s.length / 3), 30], [Math.floor(s.length / 2), 24], [Math.max(0, s.length - 32), 32]]) {
      if (s.length < off + 12) continue;
      const pat = s.slice(off, off + len);
      const hits = [];
      for (let i = tx.sk.indexOf(pat); i >= 0 && hits.length < 60; i = tx.sk.indexOf(pat, i + 1)) hits.push(i);
      for (const h of hits) {
        const from = Math.max(0, h - off);
        const region = tx.sk.slice(Math.max(0, from - 10), from + Math.round(s.length * 1.4) + 60);
        const after = tx.sk.slice(from, from + s.length * 2 + rest.length * 2 + 300);
        const score = share(s, region) + (rest ? 0.3 * share(rest, after) : 0) + (ans && after.includes(ans) ? 0.1 : 0);
        if (!best || score > best.score + 1e-9) best = { tx, at: tx.map[from], sk: from, score, off };
      }
    }
  }
  if (!best || share(s, best.tx.sk.slice(Math.max(0, best.sk - 10), best.sk + Math.round(s.length * 1.4) + 60)) < 0.5) return null;
  // Text before it on its line (a word the shown text begins without, a
  // reading guide after the first word) belongs to it: go back to the header.
  const { t } = best.tx;
  if (/\.csv(?:$|\?)/i.test(String(url))) return best;
  const before = t.slice(Math.max(0, best.at - 160), best.at);
  const lead = before.match(/(?:SHORT|MULTIPLE)[ -](?:ANSWER|CHOICE)[ \t]*[-–—:.]?[ \t]*((?:\[[^\]\n]*\]|[^\n?])*)$/i);
  if (lead && lead[1].trim() && lead[1].length < 110) best.at -= lead[1].length;
  return best;
}

function csvRow(text, at) {
  // the fields from the one holding `at`
  let from = text.lastIndexOf('\n', at);
  const rows = [];
  for (let tries = 0; tries < 4 && from >= 0; tries++, from = text.lastIndexOf('\n', from - 1)) if (/^\n\d+\/\d+\/\d{4}/.test(text.slice(from, from + 12))) break;
  let i = from + 1, cell = '', inQ = false, start = i;
  for (; i < text.length; i++) {
    const ch = text[i];
    if (inQ) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else inQ = false; } else cell += ch; continue; }
    if (ch === '"') { inQ = true; continue; }
    if (ch === ',' || ch === '\n') { rows.push({ cell: cell.trim(), start, end: i }); cell = ''; start = i + 1; if (ch === '\n') break; continue; }
    cell += ch;
  }
  return rows;
}

const HEAD = /(?:^|\n|\))[ \t]*(?:\d{1,3}[).][ \t]*)?(?:(?:TOSS[- ]?UP|BONUS)[ \t]*[-–—:]?[ \t]*)?([A-Za-z][A-Za-z&/' -]{1,38}?(?:-\d\d)?[ \t]*(?:\[[^\]\n]*\])?)[ \t]*[-–—:;,]*[ \t\n]*(?:SHORT[ -]ANSWER|MULTIPLE[ -]CHOICE)[ \t]*[-–—:]?[ \t]*(?:\[[^\]\n]*\][ \t]*)?$/i;

// Whether a packet's question is this one, not a neighbour that begins alike
// ("What is the shape of SF4?", "... of PCl5?"): most of its words, its
// choices, and either its last words or its answer.
const list = (c) => ['W', 'X', 'Y', 'Z'].map((k) => (c && c[k]) || '');
const words = (s) => String(s || '').normalize('NFKC').toLowerCase().match(/[a-z]{3,}|\d+/g) || [];
function overlap(a, b) {
  const y = new Set(words(b)), x = words(a);
  return x.length ? x.filter((w) => y.has(w)).length / x.length : 1;
}
function isSame(q, shown, shownC, raw) {
  const inNote = raw.q + ' ' + (raw.note || '');
  const text = Math.max(share(skel(shown), skel(raw.q)), overlap(shown, raw.q));
  if (text < 0.5) return false;
  const mathy = /[\^_√∫∑=]/.test(shown) || !words(shown).length;
  if (shownC && raw.c) {
    const c = Math.max(overlap(list(shownC).join(' '), list(raw.c).join(' ')), share(skel(list(shownC).join('')), skel(list(raw.c).join(''))));
    if (c < 0.4 && words(list(shownC).join(' ')).length >= 4 && !/[\^_√]/.test(list(shownC).join(''))) return false;
    if (c > 0.7) return true;
  }
  if (text > 0.93 && overlap(raw.q.replace(/\[[^\]]*\]|\([^)]*\)/g, ''), shown) > 0.8 && share(skel(shown).slice(-20), skel(raw.q)) > 0) return true;
  if (mathy) return true;
  const ans = String((q.a && q.a.t) || '');
  const said = raw.a || '';
  return overlap(ans, said) >= 0.5 || overlap(said, ans + ' ' + ((q.a && q.a.ac) || []).join(' ')) >= 0.5 || skel(said).includes(skel(ans)) || overlap(shown, inNote) > 0.9 && words(shown).length > 12;
}

function find(q, url, parsed, shown, shownC, sure) {
  const own = parsed && parsed.raw ? trim(split(q, { ...parsed.raw, s: parsed.raw.s || parsed.ps })) : null;
  if (own && (sure || isSame(q, shown, shownC, own))) return own;
  const other = lookUp(q, url, shown);
  if (other && (sure || isSame(q, shown, shownC, other))) return other;
  return own || other ? { ...(own || other), unsure: true } : null;
}
function lookUp(q, url, shown) {
  const hit = locate(q, url, shown);
  if (!hit) return null;
  const { t } = hit.tx;
  if (/\.csv(?:$|\?)/i.test(String(url))) {
    const row = csvRow(t, hit.at);
    const k = row.findIndex((c) => hit.at >= c.start && hit.at <= c.end);
    if (k < 0) return null;
    // the form's columns: question, W, X, Y, Z, letter; or question, answer
    const cell = (n) => (row[n] ? row[n].cell : '').replace(/\s+/g, ' ');
    const out = { s: cell(2), q: cell(k), note: '', found: true };
    if (q.c) Object.assign(out, { c: { W: cell(k + 1), X: cell(k + 2), Y: cell(k + 3), Z: cell(k + 4) }, a: cell(k + 5) });
    else out.a = cell(k + 1);
    return out;
  }
  // the bank's export of scibowl.com's list, and rich text, aren't readable as text
  if (/^\s*[[{]/.test(t) || /\\rtf1|\\insrsid/.test(t)) return null;
  let body = t.slice(hit.at, hit.at + shown.length * 1.5 + 1800);
  if (/Question Text:/.test(t)) {
    // the ocean bowl's form: "Question Text:", "Answer W:" ..., "Correct Answer:"
    const m = q.c ? body.match(/^([\s\S]*?)\nAnswer W:([\s\S]*?)\nAnswer X:([\s\S]*?)\nAnswer Y:([\s\S]*?)\nAnswer Z:([\s\S]*?)\nCorrect Answer:\s*(\S+)/) : body.match(/^([\s\S]*?)\n(?:Correct )?Answer:([\s\S]*?)(?=\n(?:\d{4} Buzzer|Question|Category|Pair|Competition|Round)\b|$)/);
    if (!m || m.some((x) => /Question #|Competition:|Question Type|Buzzer Question/.test(x))) return null; // its cells are out of order in the text
    const one = (x) => x.replace(/\s+/g, ' ').trim();
    const cat = t.slice(Math.max(0, hit.at - 400), hit.at).match(/Category:\s*([^\n]+)(?![\s\S]*Category:)/);
    return q.c ? { s: cat && one(cat[1]), q: one(m[1]), c: { W: one(m[2]), X: one(m[3]), Y: one(m[4]), Z: one(m[5]) }, a: m[6], note: '', found: true } : { s: cat && one(cat[1]), q: one(m[1]), a: one(m[2]), note: '', found: true };
  }
  body = body.replace(/\n[ \t]*(?:Answers?|Ans|ANS)\s*[:.]/g, '\nANSWER:').replace(/([^\s(])([WXYZ]\)\s)/g, '$1\n$2');
  const a = body.search(/ANSWER\s*[:)]/i);
  if (a < 0) return null;
  // the next question's first line ends this one
  const rest = body.slice(a + 6);
  const next = rest.search(/\n[ \t\f]*(?:(?:VISUAL |HS \w+ )?(?:TOSS[- ]?UP|BONUS)\b|\d{1,3}[).][ \t]*(?:[A-Za-z]|\n)|[^\n]{0,50}(?:SHORT|MULTIPLE)[ -](?:ANSWER|CHOICE)|~{5}|_{5})/i);
  if (next >= 0) body = body.slice(0, a + 6 + next);
  const rec = parsePacketText(`TOSS-UP\n1) BIOLOGY ${q.f === 'MC' ? 'Multiple Choice' : 'Short Answer'} ${body}`)[0];
  if (!rec || !rec.raw.a) return null;
  const head = t.slice(Math.max(0, hit.at - 130), hit.at).match(HEAD);
  return trim(split(q, { ...rec.raw, s: head ? head[1].replace(/\s+/g, ' ').trim() : null, found: true }));
}
// An answer line the parser took for part of the question or its last choice
// ("ANSWER Y) ..." without its colon, "Toss Up Answer Y Bonus 1) ...").
const SPILL = /\s*(?:\b(?:Toss[- ]Up|Bonus)\s+Answer\s+|\b(?:ANSWE?R|ANWER|ANASWER|ANSER|SWER|ANS|Answers?|ANSWERS)\s*[:;)]\s*|\bANSWE?R\s+-?\s*|\bAnswer\s?(?=[WXYZ]\)))([\s\S]*)$/;
const LABEL = /^[\s,]*(?:(?:toss[- ]?up|bonus|(?:short|multiple)[ -](?:answer|choice)|biology|chemistry|physics|math(?:ematics)?|energy|earth and space(?: science)?|astronomy|general science)\s*:\s*)+/i;
function trim(raw) {
  const out = { ...raw, q: raw.q.replace(LABEL, '').replace(/^(?:Short Answer|Multiple Choice)\s+(?=[A-Z])/, '').replace(/\s*Science Bowl [A-Z]+ [A-Za-z]+ - \d+$/, '') };
  // Google Docs comments printed in the margin
  const uncomment = (x) => x.replace(/\s*Commented\s*(?:\[[^\]]*\])?\s*:?[\s\S]*$/, '').replace(/(\S)\s*\[\d{1,3}\]\s*$/, comments ? '$1' : '$&');
  const comments = /\bCommented\b/.test(JSON.stringify(raw));
  out.q = uncomment(out.q); if (out.a) out.a = uncomment(out.a); if (out.note) out.note = uncomment(out.note);
  if (out.c) { out.c = { ...out.c }; for (const L in out.c) out.c[L] = uncomment(out.c[L]); }
  const cut = (x) => {
    const m = x.match(SPILL);
    if (!m) return x;
    if (!out.a) out.a = m[1].replace(/\s+(?:TOSS[- ]?UP|BONUS|Bonus \d+\)|Toss[- ]Up \d+\)|~{5}|_{5}|—{5})[\s\S]*$/, '').trim();
    return x.slice(0, m.index).trim();
  };
  if (out.c) out.c = { ...out.c, Z: cut(out.c.Z) }; else out.q = cut(out.q);
  if (out.a) out.a = out.a.replace(/\s+(?:(?:toss[- ]?up|bonus)\s+\d+\)|[A-Z]{4}-9\d; ?(?:Short|Multiple|True))[\s\S]*$/i, '').replace(/ à /g, ' → ');
  return out;
}
// Choices run into the question's text.
function split(q, raw) {
  if (q.c && !raw.c) {
    const m = raw.q.match(/^([\s\S]*?)\s*\(?(W|w|A|a)[).]\s*([\s\S]*?)\s*\(?(?:X|x|B|b)[).]\s*([\s\S]*?)\s*\(?(?:Y|y|C|c)[).]\s*([\s\S]*?)\s*\(?(?:Z|z|D|d)[).]\s*([\s\S]*)$/);
    if (m && skel(m[1]).length > 8) {
      raw = { ...raw, q: m[1], c: { W: m[3], X: m[4], Y: m[5], Z: m[6] } };
      if (m[2] !== 'W') raw.cl = { w: 'wxyz', a: 'abcd', A: 'ABCD' }[m[2]];
    }
  }
  return raw;
}

// Lines a file repeats (page headers and footers), digits aside.
const repeated = new Map();
function furniture(url) {
  const u = String(url || '').split('#')[0];
  if (!repeated.has(u)) {
    const n = new Map();
    textsOf(u).forEach((f) => f.t.split(/[\n\f]/).forEach((l) => { const k = skel(l).replace(/\d+/g, '#'); if (/[a-z]{2}/.test(k)) n.set(k, (n.get(k) || 0) + 1); }));
    repeated.set(u, new Set([...n].filter(([, c]) => c >= 3).map(([k]) => k)));
  }
  return repeated.get(u);
}
function isFurniture(text, url) {
  const k = skel(text).replace(/\d+/g, '#');
  return !k || /\bpage\s*#?\d*/i.test(text) || /^round|Late Regionals|^MULTIPLE CHOICE: tossup|^Short Answer\W*$|^Answer$|^Science Bowl [A-Z]+/i.test(text.trim()) || (furniture(url).has(k) && !/^(which|what|how|identify|name|rank|order)/.test(k));
}

module.exports = { find, locate, textsOf, skel, share, isFurniture };
