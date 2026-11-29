"""Finds every question that was ever in the bank and isn't any more, from the
git history (data/questions.json until October 16, 2026, then data/bank/).

  python3 tools/removed-history.py <out.json>

Writes, for each such id, its last recorded version (the flat record, as
tools/bank.js unpack writes it) and the commit that removed it:
[{"rec": {...}, "commit": "abc1234", "date": "2026-10-02", "subject": "..."}].
Needs the full history (git fetch --unshallow on a shallow clone).
"""
import json, subprocess, sys, os

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
PACKET_KEYS = ('rl', 'r', 'u')


def git(*args):
    return subprocess.run(['git', *args], cwd=ROOT, capture_output=True, check=True).stdout


class Blobs:
    """Reads blobs through one `git cat-file --batch` process."""
    def __init__(self):
        self.p = subprocess.Popen(['git', 'cat-file', '--batch'], cwd=ROOT, stdin=subprocess.PIPE, stdout=subprocess.PIPE)

    def read(self, sha):
        self.p.stdin.write((sha + '\n').encode()); self.p.stdin.flush()
        header = self.p.stdout.readline().split()
        size = int(header[2])
        data = self.p.stdout.read(size); self.p.stdout.read(1)
        return data


def bank_records(slug, packets):
    out = []
    for p in packets:
        for q in p['q']:
            rec = {'i': q['i'], 'ts': slug}
            for k in PACKET_KEYS:
                if k in p: rec[k] = p[k]
            rec.update({k: v for k, v in q.items() if k != 'i'})
            out.append(rec)
    return out


def main(out_path):
    commits = git('log', '--reverse', '--format=%H %ad %s', '--date=short', '--', 'data/questions.json', 'data/bank').decode().splitlines()
    blobs = Blobs()
    cache = {}          # blob sha -> list of records
    last = {}           # id -> last record seen
    gone_at = {}        # id -> (commit, date, subject) where it last disappeared
    prev = set()
    for line in commits:
        sha, date, subject = line.split(' ', 2)
        tree = git('ls-tree', '-r', sha, '--', 'data/questions.json', 'data/bank').decode().splitlines()
        recs = []
        for t in tree:
            meta, path = t.split('\t')
            blob = meta.split()[2]
            name = os.path.basename(path)
            if name in ('index.json', 'aliases.json'): continue
            if blob not in cache:
                data = json.loads(blobs.read(blob))
                if path == 'data/questions.json':
                    cache[blob] = data
                else:
                    cache[blob] = bank_records(name[:-5], data)
            recs.extend(cache[blob])
        now = set()
        for r in recs:
            now.add(r['i']); last[r['i']] = r
            gone_at.pop(r['i'], None)
        for i in prev - now:
            gone_at[i] = (sha[:7], date, subject)
        prev = now
        print(date, sha[:7], len(now), 'gone so far', len(gone_at), file=sys.stderr)
    out = [{'rec': last[i], 'commit': c, 'date': d, 'subject': s} for i, (c, d, s) in sorted(gone_at.items())]
    json.dump(out, open(out_path, 'w'), ensure_ascii=False)
    print(len(out), 'questions removed over the history')


if __name__ == '__main__':
    main(sys.argv[1])
