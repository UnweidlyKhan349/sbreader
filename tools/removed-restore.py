"""Builds data/removed/<slug>.json, the questions a tournament's packets have
that aren't played, from the git history (run once, November 29, 2026; from
then on tools/keycheck.js apply moves a removed question there itself).

  python3 tools/removed-history.py <removed.json>
  python3 tools/removed-restore.py <removed.json> [--force]
  python3 tools/removed-restore.py --add <flat.json>   (tools/keycheck.js apply)

Every question that was ever in the bank and isn't now is restored to its own
tournament's removed file, with the reason it isn't played (`x`), unless:
- its tournament no longer exists (BUMS 2026 and the misfiled "moose" folder
  were the same packets read in twice);
- its slot (round, toss-up or bonus, number) is taken by a question still in
  the bank, or by another restored one (a set read again, or a question read
  twice from one packet).
A question removed as a copy of another (an id in data/bank/aliases.json)
takes the text of the copy that is played, since it was removed before most
of the text clean-ups; it keeps its own id, tournament and slot.
"""
import json, os, re, sys, glob, collections

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
PACKET_KEYS = ('rl', 'r', 'u')
QTYPES = ('tossup', 'bonus')

# Why each commit removed what it removed, in plain words, for questions the
# audit files don't give their own reason for.
DUPLICATE = 'A repeat of a question kept elsewhere in the bank'
COMMIT_REASON = {
    'fd9958f': 'Unreadable after conversion (the formatting pass)',
    '1ecb02f': DUPLICATE, '3740bdb': DUPLICATE, 'f975cbf': DUPLICATE, 'd6bee4e': DUPLICATE,
    '5566f82': DUPLICATE, '3b2e23b': DUPLICATE, '15d5d85': DUPLICATE,
    'afb9ee8': 'Needs a figure the packet does not have, or a joke question',
    '63aa0e2': 'A joke question',
    '8508710': 'Not science (practice-set rule)',
    'c4c097f': 'Removed in the hand read of this set: wrong, doubtful, broken, trivia, dated, a repeat or about a named person',
    'beb39af': 'The answer is an explanation, not a short answer',
    'd2d9c4e': 'The answer is an explanation, not a short answer',
    '41b07d1': 'Dated: the answer has changed or may change',
    'f8d7a25': 'Dated: the answer has changed or may change',
    '9e3c676': 'Not science (trivia)',
    'b37f2ae': 'Not science (place-name geography or minor history)',
}
CHECK_REASON = 'Wrong or unusable: a wrong key, broken text or no single right answer'


def flat_bank():
    meta = json.load(open(os.path.join(ROOT, 'data/meta.json')))
    out = []
    for t in meta['tournaments']:
        for p in json.load(open(os.path.join(ROOT, 'data/bank', t['slug'] + '.json'))):
            for q in p['q']:
                rec = {'i': q['i'], 'ts': t['slug']}
                for k in PACKET_KEYS:
                    if k in p: rec[k] = p[k]
                rec.update({k: v for k, v in q.items() if k != 'i'})
                out.append(rec)
    return meta, out


def audit_reasons():
    """id -> the reason a reader gave for removing it, from docs/audit."""
    out = {}
    for f in glob.glob(os.path.join(ROOT, 'docs/audit/*.txt')):
        for line in open(f, encoding='utf-8'):
            m = re.match(r'^(\d+)\|rm\|\|?(.+)$', line.strip())
            if m and len(m.group(2)) > 10:
                out.setdefault(int(m.group(1)), m.group(2).strip())
    return out


def slot(r):
    return (r['ts'], r.get('rl'), r.get('r'), r.get('qt'), r.get('n'))


def main(removed_path):
    # (data/removed/ is kept up to date by tools/keycheck.js from here on: a
    # second full run would drop what was added since, so it asks for --force)
    if glob.glob(os.path.join(ROOT, 'data/removed/*.json')) and '--force' not in sys.argv:
        sys.exit('data/removed/ already exists; rerun with --force to rebuild it from the history')
    removed = json.load(open(removed_path))
    meta, bank = flat_bank()
    names = {t['slug']: t['name'] for t in meta['tournaments']}
    by_id = {r['i']: r for r in bank}
    aliases = {int(k): v for k, v in json.load(open(os.path.join(ROOT, 'data/bank/aliases.json'))).items()}
    reasons = audit_reasons()
    taken = {slot(r) for r in bank}
    out = collections.defaultdict(list)
    skipped = collections.Counter()
    for x in reversed(removed):          # the latest removal of a slot wins
        r = dict(x['rec'])
        if r['ts'] not in names: skipped['tournament gone'] += 1; continue
        if r['i'] in by_id: skipped['id back in the bank'] += 1; continue
        if slot(r) in taken: skipped['slot taken'] += 1; continue
        taken.add(slot(r))
        kept = by_id.get(aliases.get(r['i']))
        if kept:
            for k in ('q', 'c', 'a', 's', 'f', 'im'):
                if k in kept: r[k] = kept[k]
                else: r.pop(k, None)
            where = 'this set' if kept['ts'] == r['ts'] else names[kept['ts']]
            r['x'] = f'Also asked in {where}, where it is played (question {kept["i"]})'
        else:
            r['x'] = reasons.get(r['i']) or COMMIT_REASON.get(x['commit']) or CHECK_REASON
        r.pop('t', None)
        out[r['ts']].append(r)
    os.makedirs(os.path.join(ROOT, 'data/removed'), exist_ok=True)
    for f in glob.glob(os.path.join(ROOT, 'data/removed/*.json')):
        os.remove(f)
    total = 0
    for ts, recs in out.items():
        write_removed(ts, recs)
        total += len(recs)
    print('restored', total, 'into', len(out), 'tournaments; skipped', dict(skipped))


def packet_key(r):
    return (r.get('r') if isinstance(r.get('r'), int) else 10 ** 6, str(r.get('rl') or ''),
            r.get('n') if isinstance(r.get('n'), int) else 10 ** 6, QTYPES.index(r['qt']) if r.get('qt') in QTYPES else 9, r['i'])


def write_removed(ts, recs):
    """One tournament's removed file, in the bank's layout: packets (rl, r, u)
    holding their questions under q, one question a line."""
    path = os.path.join(ROOT, 'data/removed', ts + '.json')
    if not recs:  # every question is played again: no file
        if os.path.exists(path): os.remove(path)
        return
    recs = sorted(recs, key=packet_key)
    packets = []
    for r in recs:
        head = {k: r[k] for k in PACKET_KEYS if k in r}
        if not packets or packets[-1][0] != head:
            packets.append((head, []))
        packets[-1][1].append({'i': r['i'], **{k: v for k, v in r.items() if k not in PACKET_KEYS + ('i', 'ts')}})
    lines = ['[']
    for pi, (head, qs) in enumerate(packets):
        h = json.dumps(head, ensure_ascii=False)[:-1]
        lines.append((h + ',' if head else '{') + '"q":[')
        lines.append(',\n'.join(json.dumps(q, ensure_ascii=False, separators=(',', ':')) for q in qs))
        lines.append(']}' + (',' if pi < len(packets) - 1 else ''))
    lines.append(']')
    open(path, 'w').write('\n'.join(lines) + '\n')
    json.load(open(path))


def read_removed(ts):
    """A tournament's removed file as flat records (ts and packet fields on each)."""
    path = os.path.join(ROOT, 'data/removed', ts + '.json')
    if not os.path.exists(path): return []
    out = []
    for p in json.load(open(path)):
        for q in p['q']:
            rec = {'i': q['i'], 'ts': ts}
            for k in PACKET_KEYS:
                if k in p: rec[k] = p[k]
            rec.update({k: v for k, v in q.items() if k != 'i'})
            out.append(rec)
    return out


def add(path):
    """--add <flat.json>: flat records with `x`, moved here from the bank."""
    by_t = collections.defaultdict(list)
    for r in json.load(open(path)):
        assert r.get('x'), r['i']
        r = {k: v for k, v in r.items() if k != 't'}
        by_t[r['ts']].append(r)
    for ts, recs in by_t.items():
        have = read_removed(ts)
        ids = {r['i'] for r in recs}
        write_removed(ts, [r for r in have if r['i'] not in ids] + recs)
    print('moved', sum(map(len, by_t.values())), 'to data/removed/')


if __name__ == '__main__':
    if sys.argv[1] == '--add': add(sys.argv[2])
    else: main(sys.argv[1])
