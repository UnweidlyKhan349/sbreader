#!/usr/bin/env node
/* Both answer scans on the sets given: right answers the grader refuses
   (tools/false-negatives.js) and wrong ones it takes (false-positives.js).
   Every ingestion runs it (the owner's rule, December 23, 2026), and
   npm test fails while a tournament holds more questions than its last scan.

     node tools/answer-scan.js <slug> [<slug>…]        both scans; read every line
     node tools/answer-scan.js                         the sets that still need it
     node tools/answer-scan.js read <slug>… | all      note them as scanned and read

   A line is a mistake to fix (the grader, or the question's accepts), or
   the same answer in other words, or something README's Answer grading says
   is Close or wrong on purpose. The note is docs/audit/answer-scans.json:
   each tournament's question count when its scans were last read. */
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const root = path.join(__dirname, '..');
const NOTE = path.join(root, 'docs', 'audit', 'answer-scans.json');
const counts = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(root, 'data', 'meta.json'), 'utf8')).tournaments.map((t) => [t.slug, t.count]));
const noted = fs.existsSync(NOTE) ? JSON.parse(fs.readFileSync(NOTE, 'utf8')) : {};
const waiting = () => Object.keys(counts).filter((s) => !(noted[s] >= counts[s]));

function run(tool, slugs, shard) {
  return new Promise((done, fail) => {
    const p = spawn(process.execPath, [path.join(__dirname, tool), '--only', slugs.join(','), '--shard', shard], { stdio: ['ignore', 'pipe', 'inherit'] });
    let out = '';
    p.stdout.on('data', (d) => { out += d; });
    p.on('close', (code) => (code ? fail(new Error(`${tool} stopped (${code})`)) : done(out.trim())));
  });
}

async function main() {
  const args = process.argv.slice(2);
  const read = args[0] === 'read' && args.shift();
  const slugs = read && args[0] === 'all' ? Object.keys(counts) : args;
  const unknown = slugs.filter((s) => !(s in counts));
  if (unknown.length) throw new Error(`not in meta.json: ${unknown.join(', ')} (run tools/meta-counts.js first)`);
  if (read) {
    for (const s of slugs) noted[s] = counts[s];
    const kept = Object.keys(noted).filter((s) => s in counts).sort();
    fs.writeFileSync(NOTE, `${JSON.stringify(Object.fromEntries(kept.map((s) => [s, noted[s]])), null, 1)}\n`);
    console.log(`${slugs.length} noted; still to scan: ${waiting().join(', ') || 'none'}`);
  } else if (!slugs.length) {
    console.log(`to scan: ${waiting().join(', ') || 'none'}`);
  } else {
    const [no, yes] = await Promise.all(['false-negatives.js', 'false-positives.js'].map((t) => Promise.all(['0/2', '1/2'].map((s) => run(t, slugs, s)))));
    console.log(`Right answers not taken:\n${no.filter(Boolean).join('\n') || 'none'}\n\nWrong answers taken:\n${yes.filter(Boolean).join('\n') || 'none'}`);
    console.log(`\nWhen every line is read and settled: node tools/answer-scan.js read ${slugs.join(' ')}`);
  }
}
if (require.main === module) main().catch((e) => { console.error(e.message); process.exitCode = 1; });
module.exports = { waiting };
