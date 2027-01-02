"""Refreshes the question counts written in prose: the README's headline
(questions, visual questions and their images, links that open at the page)
and subject table, docs/REFERENCE.md's questions with no round number, and docs/tournaments.md's per-tournament question and
visual counts and totals, from the bank. Run after any change to the bank (tools/keycheck.js apply does);
tests/readme-counts.test.js fails until it has been run.

  python3 tools/doc-counts.py"""
import json, glob, re, collections, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
fmt = lambda n: f'{n:,}'
qs, per, vis = [], collections.Counter(), collections.Counter()
for p in glob.glob('data/bank/*.json'):
    if p.endswith(('index.json', 'aliases.json')): continue
    slug = p.split('/')[-1][:-5]
    for r in json.load(open(p)):
        for q in r['q']:
            qs.append(dict(q, r=r['r'])); per[slug] += 1
            if q.get('im'): vis[slug] += 1
c = collections.Counter(q['s'] for q in qs)
n = len(qs)
tu = sum(q['qt'] == 'tossup' for q in qs); sa = sum(q['f'] == 'SA' for q in qs)
pg = sum(1 for q in qs if 'pg' in q)
meta = json.load(open('data/meta.json'))
s = open('README.md').read()
s, k = re.subn(r'\*\*Current question bank: [\d,]+ questions from (\d+) sets\*\* \([\d,]+ tossups / [\d,]+ bonuses; [\d,]+ short answer / [\d,]+ multiple choice\)',
               lambda m: f'**Current question bank: {fmt(n)} questions from {len(meta["tournaments"])} sets** ({fmt(tu)} tossups / {fmt(n - tu)} bonuses; {fmt(sa)} short answer / {fmt(n - sa)} multiple choice)', s)
assert k == 1
nv = sum(vis.values()); ni = sum(len(q['im']) for q in qs if q.get('im'))
s, k = re.subn(r'including \*\*[\d,]+ visual questions\*\* whose figures \([\d,]+ images\)',
               f'including **{fmt(nv)} visual questions** whose figures ({fmt(ni)} images)', s); assert k == 1
s, k = re.subn(r'and [\d,]+ of those links open the packet', f'and {fmt(pg)} of those links open the packet', s); assert k == 1
for name, key in (('Biology', 'bio'), ('Earth & Space', 'ess'), ('Physics', 'phys'), ('Math', 'math'), ('Chemistry', 'chem'), ('Energy', 'energy')):
    s, k = re.subn(r'^\| %s \| [\d,]+ \|$' % re.escape(name), f'| {name} | {fmt(c[key])} |', s, flags=re.M); assert k == 1, name
open('README.md', 'w').write(s)
s = open('docs/REFERENCE.md').read()
nu = sum(q['r'] is None for q in qs)
s, k = re.subn(r'\([\d,]+ questions have no round number\)', f'({fmt(nu)} questions have no round number)', s); assert k == 1
s, k = re.subn(r'\*\*Rounds still unlabeled on purpose\*\* \([\d,]+ questions\)', f'**Rounds still unlabeled on purpose** ({fmt(nu)} questions)', s); assert k == 1
open('docs/REFERENCE.md', 'w').write(s)
names = {t['name']: t['slug'] for t in meta['tournaments']}
t = open('docs/tournaments.md').read()
def row(m):
    slug = names.get(m.group(1))
    if slug is None: return m.group(0)
    return f'| {m.group(1)} | {fmt(per[slug])} | {fmt(vis[slug]) if vis[slug] else ""} |'
t = re.sub(r'^\| ([^|*]+?) \| ([\d,]+) \| ([\d,]*) \|', row, t, flags=re.M)
open('docs/tournaments.md', 'w').write(t)
print(n, dict(c))
t = open('docs/tournaments.md').read()
t, k = re.subn(r'^\| \*\*Total \((\d+)\)\*\* \| \*\*[\d,]+\*\* \| \*\*[\d,]+\*\* \|', lambda m: f'| **Total ({len(meta["tournaments"])})** | **{fmt(n)}** | **{fmt(nv)}** |', t, flags=re.M); assert k == 1
open('docs/tournaments.md', 'w').write(t)
