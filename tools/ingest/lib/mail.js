/* The text of a saved email: its body (plain text if it has one) and every
   attached file, each through the given extract(buffer) -> text or null.
   The headers (senders' and readers' addresses) aren't part of it. */
function decodeBody(body, enc) {
  if (/base64/i.test(enc)) return Buffer.from(body.replace(/[^A-Za-z0-9+/=]/g, ''), 'base64');
  if (/quoted-printable/i.test(enc)) return Buffer.from(body.replace(/=\r?\n/g, '').replace(/=([0-9A-F]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))), 'latin1');
  return Buffer.from(body, 'latin1');
}
function part(raw) {
  const m = raw.match(/\r?\n\r?\n/);
  const head = (m ? raw.slice(0, m.index) : raw).replace(/\r?\n[ \t]+/g, ' ');
  const field = (n) => (head.match(new RegExp(`^${n}:\\s*(.*)$`, 'im')) || [])[1] || '';
  return { type: field('Content-Type'), enc: field('Content-Transfer-Encoding'), body: m ? raw.slice(m.index + m[0].length) : '' };
}
const isMail = (buf) => /^(?:Delivered-To|Return-Path|Received|MIME-Version|From|X-\S+):/i.test(buf.toString('latin1', 0, 200)) && /^(?:MIME-Version|Content-Type|Subject):/im.test(buf.toString('latin1', 0, 20000));
const HTML = [[/<(?:br|\/p|\/div|\/tr|\/li)[^>]*>/gi, '\n'], [/<[^>]+>/g, ''], [/&nbsp;/g, ' '], [/&lt;/g, '<'], [/&gt;/g, '>'], [/&amp;/g, '&']];
function mailText(buf, extract) {
  const out = [];
  const walk = (p) => {
    const b = (p.type.match(/boundary="?([^";]+)"?/i) || [])[1];
    if (/^multipart\//i.test(p.type) && b) {
      let parts = p.body.split('--' + b).slice(1).filter((x) => !x.startsWith('--')).map((x) => part(x.replace(/^\r?\n/, '')));
      if (/^multipart\/alternative/i.test(p.type)) { const plain = parts.find((x) => /^text\/plain/i.test(x.type)); if (plain) parts = [plain]; }
      parts.forEach(walk);
      return;
    }
    const data = decodeBody(p.body, p.enc);
    const text = data.toString(/utf-?8/i.test(p.type) ? 'utf8' : 'latin1');
    if (/^text\/html/i.test(p.type)) out.push(HTML.reduce((t, [a, r]) => t.replace(a, r), text));
    else if (!p.type || /^text\//i.test(p.type)) out.push(text);
    else { const t = extract(data); if (t) out.push(t); }
  };
  walk(part(buf.toString('latin1')));
  return out.join('\n\f\n');
}
module.exports = { isMail, mailText };
