/* What a packet page shows for one question: the packet's own words, with
   only the damage of reading the file repaired (December 22, 2026; the
   owner's rule: "packet pages = packet text (question, subject, answer,
   everything)", with obvious typos, formatting and missing symbols as the
   only exceptions). Used by tools/packet-wording.js merge; nothing here reads
   or writes the bank.

   Two texts of the same question are laid side by side, word by word:
     shown   what the page shows now, whose words were read against the
             packet by hand and whose lost symbols (x^2, √, −) were put back
     packet  the parser's `raw` text (tools/ingest/parse.js), nothing taken
             out, but with whatever the file's text layer lost
   and the page gets the packet's capitals, punctuation, reading guides,
   writers' tags and notes, and the shown text's symbols and typo fixes. */
const key = (w) => w.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const splitWords = (s) => String(s || '').split(/\s+/).filter(Boolean);

// The longest run of words the two have in common, as hunks in order:
// { s, p } words that differ (either may be empty), or { s, p, same: true }.
function hunks(A, B) {
  const a = A.map((w) => key(w) || w), b = B.map((w) => key(w) || w);
  let lo = 0;
  while (lo < a.length && lo < b.length && a[lo] === b[lo]) lo++;
  let ea = a.length, eb = b.length;
  while (ea > lo && eb > lo && a[ea - 1] === b[eb - 1]) { ea--; eb--; }
  const out = [];
  const same = (i, j) => out.push({ s: [A[i]], p: [B[j]], j, same: true });
  for (let i = 0; i < lo; i++) same(i, i);
  const n = ea - lo, m = eb - lo, w = m + 1;
  if (n && m) {
    const d = new Uint16Array((n + 1) * w);
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) d[i * w + j] = a[lo + i] === b[lo + j] ? d[(i + 1) * w + j + 1] + 1 : Math.max(d[(i + 1) * w + j], d[i * w + j + 1]);
    let i = 0, j = 0, h = null;
    while (i < n || j < m) {
      if (i < n && j < m && a[lo + i] === b[lo + j]) { h = null; same(lo + i, lo + j); i++; j++; continue; }
      if (!h) { h = { s: [], p: [], j: lo + j }; out.push(h); }
      if (j >= m || (i < n && d[(i + 1) * w + j] >= d[i * w + j + 1])) h.s.push(A[lo + i++]); else h.p.push(B[lo + j++]);
    }
  } else if (n || m) out.push({ s: A.slice(lo, ea), p: B.slice(lo, eb), j: lo });
  for (let k = 0; ea + k < a.length; k++) same(ea + k, eb + k);
  return out;
}

// A bracket's letters with functions and roots written either way (√2, sqrt(2)).
const mathKey = (s) => key(s.replace(/sqrt|root/gi, ''));
const FUNCTIONS = /sqrt|root|arc|sinh?|cosh?|tanh?|csc|sec|cot|log|ln|lim|exp|pi|theta|alpha|beta|det/gi;

// Bracketed text of the packet that the shown text doesn't have: reading
// guides, writers' tags and notes. They're lifted out before the comparison
// and put back after the word they follow.
function liftNotes(packet, shown) {
  const have = key(shown);
  // every bracketed part of the shown text, nested ones too
  const groups = { '[': new Set(), '(': new Set() };
  const open = [];
  for (let i = 0; i < shown.length; i++) {
    if (groups[shown[i]]) open.push(i);
    else if (/[\])]/.test(shown[i]) && open.length) { const o = open.pop(); groups[shown[o]].add(mathKey(shown.slice(o + 1, i))); }
  }
  const notes = [];
  let out = '';
  const pairs = { '[': ']', '(': ')', '<': '>' };
  for (let i = 0; i < packet.length; i++) {
    const close = pairs[packet[i]];
    if (close) {
      let depth = 0, e = i;
      for (; e < packet.length; e++) { if (packet[e] === packet[i]) depth++; else if (packet[e] === close && !--depth) break; }
      const inside = packet.slice(i + 1, e);
      const k = key(inside), mk = mathKey(inside);
      const wordy = packet[i] === '[' ? k.length > 0 : /[A-Za-z]{3}/.test(inside.replace(FUNCTIONS, ''));
      const guide = packet[i] === '(' && /[A-Za-z]-[A-Za-z]/.test(inside) && !groups['('].has(mk);
      if (e < packet.length && wordy && !(packet[i] === '[' ? groups['['].has(mk) : have.includes(k) && !guide) && !(packet[i] === '<' && /\s/.test(inside))) {
        const glued = i > 0 && !/\s/.test(packet[i - 1]);
        out = out.replace(/\s+$/, '');
        const after = (packet.slice(e + 1).match(/^\s*([.,;:?!]+)(?=\s|$)/) || [])[1] || '';
        notes.push({ at: splitWords(out).length, text: packet.slice(i, e + 1), after, glued });
        i = e;
        continue;
      }
    }
    out += packet[i];
  }
  return { text: out, notes };
}

// Punctuation and quote marks, but not a decimal point or a colon inside a
// number.
const bare = (s) => s.replace(/(\d)[.,:](?=\d)/g, '$1\u0001').replace(/[.,;:?!'"“”‘’`]/g, '').toLowerCase();
// Two writings of the same letters and digits: the packet's when only its
// capitals or punctuation differ, else the shown one (its symbols or
// spacing were repaired).
function choose(shown, packet) {
  if (shown === packet || bare(shown) === bare(packet)) return packet;
  // the packet's capitals, with the spacing or symbol put right
  return /[A-Z]{3}/.test(packet) && !/[a-z]/.test(packet) && !/[\^_√]/.test(shown) ? shown.toUpperCase() : shown;
}
const joined = (ws) => ws.map(key).join('');

// Whether the packet's text can go on the page as it is: it holds the shown
// text's words in the same order, and no symbol the page shows was lost.
const SYMBOLS = /[\^_√∛∫∑∏π−×÷≤≥≠±→⇌°∞Δθλμσωαβγφψρτηεħℏ⁄·]/g;
function verbatim(shown, packet, others = '') {
  if (/(?:^|[^A-Za-zπθ])([a-zπθ])\1(?![A-Za-zπθ])/.test(packet) && !/(?:^|[^A-Za-zπθ])([a-zπθ])\1(?![A-Za-zπθ])/.test(shown)) return false;
  const symbols = shown + ' ' + others;
  const quotes = (x) => (x.match(/\p{L}['’‘`]\p{L}|s['’](?=\s)/gu) || []).length;
  if (quotes(packet) < quotes(shown)) return false; // "Titans atmosphere"
  if (/[?.!]\s+(?:\S{1,2}|\d[\d .]*)$/.test(packet) && !/[?.!]\s+(?:\S{1,2}|\d[\d .]*)$/.test(shown)) return false; // a stray mark after the question
  if (/[\u0000-\u0008\uE000-\uF8FFÂâ€Ã\uFFFD]|\\[a-z]|\\n|"\)|\bCommented\b/.test(packet)) return false;
  // brackets or a fraction's bar the text layer lost: f(x), {1, 2}, ln(x)/x
  for (const c of ['(', '{', '/', '|']) if (shown.split(c).length > packet.split(c).length) return false;
  if ((symbols.match(SYMBOLS) || []).some((c) => !packet.includes(c))) return false;
  if (/\d\s*\/\s*\d/.test(shown) && !/\d\s*\/\s*\d/.test(packet)) return false;
  if ((shown.match(/[√^_]\(/g) || []).length > (packet.match(/[√^_]\s*\(/g) || []).length) return false;
  const a = splitWords(shown).map(key).filter(Boolean).join(' '), b = splitWords(packet).map(key).filter(Boolean).join(' ');
  return !!a && (` ${b} `.includes(` ${a} `) || ` ${splitWords(liftNotes(packet, shown).text).map(key).filter(Boolean).join(' ')} ` === ` ${a} `);
}
const NOPARENS = /[()\s]/g;
// The packet's text for the page, with its spacing put right; the shown one
// where they differ only in the parentheses of its math.
const clean = (s, shown = '') => {
  const t = s.replace(/\s+/g, ' ').replace(/^\s*[:;.,]\s+/, '').replace(/[\u{1D400}-\u{1D7FF}ℎ]/gu, (c) => c.normalize('NFKC')).replace(/(^|\s)\*\*(?=\s|$)/g, '').replace(/([a-z]{3}) \*(?= [a-z]{2})/g, '$1').replace(/([^\s:]) ([?:,;])(?=\s|$)/g, '$1$2').replace(/([\^_])\(([A-Za-z0-9+−])\)/g, '$1$2').trim();
  return /[√\^/]/.test(shown) && t.replace(NOPARENS, '') === shown.replace(NOPARENS, '') ? shown : t;
};

// notes put back into the merged words. out: [{ text, j }] with j the number
// of packet words used so far.
function withNotes(out, notes) {
  const words = [];
  let k = 0;
  const put = () => {
    const n = notes[k++];
    const last = words.length - 1;
    if (n.after && last >= 0 && words[last].endsWith(n.after)) words[last] = words[last].slice(0, -n.after.length) || words[last];
    else n.after = '';
    if (n.glued && last >= 0) words[last] += n.text + n.after; else words.push(n.text + n.after);
  };
  while (k < notes.length && notes[k].at === 0) put();
  out.forEach((o) => {
    if (o.text) words.push(o.text);
    while (k < notes.length && notes[k].at <= o.j) put();
  });
  while (k < notes.length) put();
  return words.join(' ');
}

const lev = (a, b) => {
  const d = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] !== b[j - 1])); p = t; } }
  return d[b.length];
};
// "48 ππ", "4ii": an italic letter some PDFs' text layers give twice
const DOUBLED = /(?:^|[^A-Za-zπθ])([a-zπθ])\1(?![A-Za-zπθ])/;
// Where the words themselves differ and nobody has compared them yet: true
// for the packet's, false where its side is damage from reading the file or
// a spelling slip.
function packetWins(s, p, junk, { own, given } = {}) {
  const a = s.toLowerCase(), b = p.toLowerCase();
  if (!key(p)) return false;
  if (junk && junk(p)) return false;
  if (DOUBLED.test(p) && !DOUBLED.test(s)) return false;
  if (/\\par\b|\\n|Commented|\bPAGE\b|~{4}|_{4}|—{4}|Short$|[Ââ€Ã]|[∑∫⎢⎥]/.test(p)) return false;
  if (/(?:^|\s)[WXYZ]\)/.test(p) && !/(?:^|\s)[WXYZ]\)/.test(s)) return false;
  // the answer or the choices, run into the question
  if (!s && given && key(p).length > 1 && (given.includes(key(p)) || (p === p.toUpperCase() && /[A-Z]{4}/.test(p)))) return false;
  if (!s) return /[A-Za-z]{2}|^\W*I+[).]/.test(p) && !/^[a-z]{1,2}$/.test(p);
  if (a.replace(/\s/g, '').startsWith(b.replace(/\s/g, ''))) return false; // cut off
  if (s.length < 40 && lev(a, b) <= 2) return own || /^\W*[IVX]+[).]$/.test(p) || /^[A-Z]\)$/.test(p) || (/^\d+[\w°]?[?.,]?$/.test(s) && /^\d+[^\Wo]?[?.,]?$|^\d+°[?.,]?$/.test(p));
  if (/[Α-Ω]/.test(p) && !/[Α-Ω]/.test(s)) return false;
  if (/^[ivx]+[).]$/i.test(p) && /^\d[).]$/.test(s)) return true;
  if (/[\^√_]/.test(s) && !/sqrt|root|[A-Za-z]{4}/i.test(p)) return false;
  return /[A-Za-z]{2}/.test(p) || /[A-Za-z]{3}/.test(s);
}
// The text with its square brackets and "(read as: …)" guides taken out.
function withoutGuides(s) {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '[' || (s[i] === '(' && /^\(\s*(?:read|pron|say|open|close)/i.test(s.slice(i, i + 12)))) {
      const close = s[i] === '[' ? ']' : ')';
      let depth = 0, e = i;
      for (; e < s.length; e++) { if (s[e] === s[i]) depth++; else if (s[e] === close && !--depth) break; }
      i = e;
      continue;
    }
    out += s[i];
  }
  return out;
}
const PARENS = /\b(?:open|close|closed|left|right) parenthes[ie]s\b,?/gi;

// A question's text or one choice. compared: a person has already read this
// question's words against its packet, so where they differ the shown ones
// stay. junk(text): true for page headers. left: the hunks where the words
// differ, with what was taken, for a person to read.
function mergeText(shown, packet, { compared = true, junk, own, given } = {}) {
  shown = String(shown || ''); packet = String(packet || '');
  if (!packet) return { text: shown, left: [] };
  if (key(packet).length < key(shown).length * 1.05 + 1 && verbatim(shown, packet)) return { text: clean(packet, shown), left: [] };
  // "open parenthesis x plus y close parenthesis", shown as (x plus y)
  // (words inside a reading guide, "(read as: open parenthesis …)", aren't it)
  const plain = withoutGuides(packet);
  const said = plain.match(PARENS) || [];
  if (said.length && !PARENS.test(shown.replace(/\[[^\]]*\]/g, '')) && (shown.match(/[()]/g) || []).length === said.length) {
    let k = 0;
    shown = shown.replace(/[()]/g, (c) => (c === '(' ? said[k++] + ' ' : ' ' + said[k++]));
  }
  PARENS.lastIndex = 0;
  let { text, notes } = liftNotes(packet, shown);
  // a guide the page already shows in slightly other words ("2π x", "2 pi x")
  notes.filter((n) => n.text[0] === '[').forEach((n) => {
    const words = new Set(splitWords(n.text).map(key).filter(Boolean));
    shown = shown.replace(/\s*\[[^\]]*\]/g, (g) => { const w = splitWords(g).map(key).filter(Boolean); return w.length > 2 && w.filter((x) => words.has(x)).length >= 0.6 * w.length ? '' : g; });
  });
  const left = [];
  const out = hunks(splitWords(shown), splitWords(text)).map((h, i) => {
    const s = h.s.join(' '), p = h.p.join(' ');
    const j = h.j + h.p.length;
    if (h.same || (joined(h.s) === joined(h.p) && joined(h.s))) return { text: choose(s, p), j };
    if (!joined(h.s) && !joined(h.p)) return { text: s, j };
    const cue = !h.s.length && i === 0 && /visual|moderator note/i.test(p) && !(junk && junk(p));
    const took = cue || ((!compared || own) && packetWins(s, p, junk, { own, given }));
    left.push([s, p, took ? 'packet' : 'shown']);
    return { text: took ? p : s, j };
  });
  return { text: withNotes(out, notes), left };
}

// The answer line after "ANSWER:", as printed: letter, words, accept notes,
// tags. key: the answer the page shows now; lists: its accepts and rejects,
// whose repaired symbols replace the packet's damaged ones.
function mergeAnswer({ text, lists = [], mc }, packet, { compared = true, junk, own } = {}) {
  packet = String(packet || '').trim();
  if (!packet) return { text: null, left: [] };
  const repaired = new Map();
  lists.forEach((x) => splitWords(x).forEach((w) => { const k = key(w); if (k && /[\^_√π−×{}/]/.test(w)) repaired.set(k, w.replace(/^[(;,]+|[;,]+$/g, '')); }));
  const fix = (w) => {
    const m = w.match(/^([([]*)(.*?)([)\],;.]*)$/);
    const r = repaired.get(key(m[2]));
    return r && r !== m[2] && !/[\^_√]/.test(m[2]) ? m[1] + r + m[3] : w;
  };
  if (mc && /^\(?[A-Za-z]\)?[.):]?$/.test(packet.replace(/\s*\[[^\]]*\]/g, '').trim())) return { text: packet, left: [] };
  // "Y--FERTILIZATION", "X)42", "W - NaCl": the letter stands apart
  const lead = mc ? (packet.match(/^\(?[A-Za-z]\s*(?:\)|\.|:|--|[-–—])+\s*(?=\S)/) || [''])[0] : '';
  if (lead) {
    packet = packet.slice(lead.length);
    text = text.startsWith(lead) ? text.slice(lead.length) : text;
  }
  // a guide the choice has and the answer line doesn't
  const printed = key(packet);
  text = text.replace(/\s*(?:\[[^\]]*\]|\((?:read|pron|say)[^()]*\)|\([^()\s]*[A-Za-z]-[A-Za-z][^()\s]*\))/gi, (g) => (printed.includes(key(g)) ? g : ''));
  if (verbatim(text, packet, [...repaired.values()].join(' '))) return { text: lead + clean(packet, text), left: [] };
  const lifted = liftNotes(packet, text);
  const left = [];
  const out = hunks(splitWords(text), splitWords(lifted.text)).map((h) => {
    const s = h.s.join(' '), p = h.p.join(' ');
    const j = h.j + h.p.length;
    if (h.same || (joined(h.s) === joined(h.p) && joined(h.s))) return { text: choose(s, p), j };
    if (!h.s.length || !joined(h.s)) return { text: h.p.map(fix).join(' ') || s, j };
    if (!h.p.length && (/^(?:and|or|the|a|an)$/i.test(s) || printed.includes(joined(h.s)))) return { text: '', j };
    // a number the packet prints and the text layer didn't cut short
    const num = /\d/.test(s) && /^[-−–]?[\d.,/πpi: ]+$/.test(p) && !key(s).includes(key(p)) && ['/', 'π', '√', '^'].every((c) => !s.includes(c) || p.includes(c) || (c === 'π' && /pi/.test(p)));
    const took = num || ((mc || !compared || own) && packetWins(s, p, junk, { own }));
    left.push([s, p, took ? 'packet' : 'shown']);
    return { text: took ? h.p.map(fix).join(' ') : s, j };
  });
  lifted.notes.forEach((n) => { n.text = n.text.split(' ').map(fix).join(' '); });
  return { text: lead + withNotes(out, lifted.notes), left };
}

// What a packet prints under an answer line: the rest of a long answer, the
// writer's tag, a solution or a comment for the moderator. Page headers, the
// next question's heading and the loose pieces of a fraction aren't it.
const NEXT = /^(?:ANS|Ans(?:wer)?\b|TOSS|Toss|BONUS|Bonus|LONG BONUS|VIS|Visual|Short Answer|Multiple Choice|Halftime|End of|Lightning|ESTIMATION|Commented|Click here|[WXYZ][).])/;
function noteLines(note, answer, { junk, slug } = {}) {
  const out = [];
  const list = /(?:^|\s)(?:1|A|I|W|X)[).:]/.test(answer);
  for (const raw of String(note || '').split('\n')) {
    const l = raw.replace(/\s+/g, ' ').trim();
    if (!l) continue;
    if (/^[~_—–\-=*.\s#·•]+$/.test(l)) { if (l.length > 4) break; continue; }
    if (NEXT.test(l) || /[●○]|Topics:|REPLACE|\b(?:Short Answer|Multiple Choice|True-False)\b/i.test(l) || (/\?$/.test(l) && !/^\(|sol/i.test(l)) || (/^\d{1,3}[).]\s*[A-Za-z]/.test(l) && !list)) break;
    const byline = /^\[[^\]]+\]$|^<\S+>$|^Written by|^\w+#\d{3,4}\b/.test(l) || (slug === 'mira-loma-question-database' && /^[A-Z][a-z]+ [A-Z][a-z]+(?: \d+)?$/.test(l));
    if (byline) { out.push(l); continue; }
    if (slug === 'mira-loma-question-database' && !/accept/i.test(l)) break;
    if (junk && junk(l)) continue;
    if (slug === 'science-bowl-subject-sets-1991-93' && /[a-z]{3}/.test(l)) break;
    if (slug === 'mit-ms-study-guides' && !out.length && !/^\(/.test(l)) break;
    if (/[A-Za-z]{3}/.test(l) || (out.length && /[)\]]$/.test(l))) out.push(l);
  }
  return out.join(' ');
}

// The last touches to any merged text: marks of the file, not of the writer.
// Math typed for a program to draw (`sqrt(3) xx 2`, \\sqrt{3}) as it was drawn.
const drawn = (m) => m.replace(/\bxx\b/g, '×').replace(/~~/g, '≈').replace(/\bpi/g, 'π').replace(/-:/g, '÷').replace(/sqrt\(([^()]+)\)/g, (x, y) => (/^\w+$/.test(y) ? '√' + y : `√(${y})`));
const tidy = (s) => s.replace(/`([^`]*)`/g, (x, m) => drawn(m)).replace(/`/g, '')
  .replace(/\(\\circ\)/g, '').replace(/\\\((.*?)\\\)/g, '$1').replace(/\\sqrt\{([^{}]+)\}/g, (x, y) => (/^\w+$/.test(y) ? '√' + y : `√(${y})`))
  .replace(/([a-z])=9[67](?=[A-Za-z])/g, '$1–').replace(/à\s*(?=[\uF0AE\uF0E0])/g, '').replace(/\uF0AE|\uF0E0/g, '→').replace(/\uF02B/g, '+').replace(/\uF0B7/g, '·').replace(/[\uE000-\uF8FF]/g, '').replace(/&radic;/g, '√').replace(/\s*(?:~{4,}|—{5,}).*$/, '').replace(/\s+20\d\d [HM]S Page \d+$/, '').replace(/\^\(\s*\)|_\(\s*\)/g, '')
  .replace(/^\[\]\s*|\s*\[\]$/g, '').replace(/\uF03D/g, '=').replace(/\uF0B4/g, '×').replace(/ à /g, (x, at, all) => (/\d/.test(all) ? ' → ' : x)).replace(/\s+/g, ' ').trim();

module.exports = { tidy, noteLines, packetWins, mergeText, mergeAnswer, hunks, liftNotes, key };
