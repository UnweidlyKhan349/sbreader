"""SBST and SBST (Spring): every question as its packet prints it, in its own slot
(December 17, 2026; see docs/data-history.md). Run once:

  python3 tools/sbst-actual-questions-2026-12-17.py

The owner asked that the set list show each packet's actual questions. Read slot by
slot against the packets, the two sets held:

- speriphery.com's versions of packet questions, added from its database on
  September 27 and October 3, 2026: a multi-part or visual bonus split into separate
  questions filed as bonus 1, 2, 3 of the round, a question reworded to ask
  something else ("the difference between the maximum and minimum speeds" for "the
  minimum and maximum speeds"; a speed for a velocity vector; "order these events"
  for "give each event's time period"), or a plain copy in other notation. They
  are taken out, with an alias to the packet's question so a star moves to it when
  that question is played. Where the packet's question wasn't in the bank at all,
  it is added from the packet.
- a speriphery copy that was the only clean copy of its packet question (the
  packet's own record had been left out as unreadable): it keeps its place, in its
  slot, and the unreadable record goes.
- visual bonuses whose figure was never published, added on November 30, 2026
  under made-up slots (toss-up 24 to 31): they go to their own slot (bonus n; in
  these packets a visual bonus takes the place of bonus n). The five of them that
  are played had been reworded to read without the picture ("Triangle ABC has" for
  "Shown in the image is triangle ABC, with"; one had a detail added the packet
  doesn't print); they get the packet's wording back and stay played, since each
  can be answered from its text.
- one bonus the bank had never had (SBST Round 9 Bonus 17).
"""
import re, importlib.util, json, os, subprocess, sys, tempfile

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
spec = importlib.util.spec_from_file_location('rr', os.path.join(ROOT, 'tools', 'removed-restore.py'))
rr = importlib.util.module_from_spec(spec); spec.loader.exec_module(rr)
SOURCES = json.load(open(os.path.join(ROOT, 'tools', 'ingest', 'sources.json')))['tournaments']

def packet(ts, rl):
    """The packet's own (rl, r, u): its link on lebot, not speriphery or a Drive copy."""
    t = next(t for t in SOURCES if t['slug'] == ts)
    for p in t['packets']:
        if p['rl'] == rl and p.get('u') and 'speriphery' not in p['u'] and 'lebot' in p['u']:
            return {'rl': rl, 'r': p['r'], 'u': p['u']}
    raise SystemExit(f'no packet {ts} {rl}')

# Taken out: id -> the packet's question it stands for (a played id, a NEW key, or
# None when the packet's question isn't played, so a star can't move).
DROP = {
    'sbst': {
        85494: 26825,   # integral of |x|: SBST Round 1 Bonus 6 in other notation
        85502: 27188,   # polar graph: SBST Round 8 Bonus 12 in other notation
        85503: 26716,   # Mars history reworded as an ordering (Round 12 Toss-up 21)
        85504: 26728,   # 5^14 mod 7: Round 13 Toss-up 4 in other notation
        85495: 26944,   # the limit of (x - sin x)/x: SBST Round 2 Toss-up 22 in other notation
        73681: 26877,   # iPS cells turned into a one-answer MC (SBST Round 10 Bonus 9)
        73682: 'EGG', 73683: None, 73684: None, 73685: 'LUNG', 73686: 'LUNG',
        73687: 'FRIEDMANN', 73688: 'FRIEDMANN', 85505: 'FRIEDMANN', 73689: 'FERN',
        73690: 26795, 73691: 26795,   # Round 14 Visual Bonus 14's two parts
        69633: 85497,   # SBST Round 9 Toss-up 4, left out as unreadable; 85497 is the clean copy
    },
    'sbst-spring': {
        85474: 27296,   # glycolysis: "classify each" reworded as "which are activators"
        85467: 70294,   # (a - 8) divides a: an open question reworded as identify-all
        85469: 70296,   # marbles: "minimum and maximum speeds" reworded as their difference
        85473: 27839,   # ramp: the velocity vector reworded as a speed
        85470: 27698,   # star: the luminosity-and-flux bonus cut to its second part
        73625: None, 73626: 'POLYNYA', 73627: 'POLYNYA', 73629: 'MOP',
        70295: 85468,   # Round 3 Bonus 23, left out as unreadable; 85468 is the clean copy
    },
}

# Kept, in their slot, in the packet's own packet; `q` restores the packet's wording.
FIX = {
    'sbst': {
        85496: ('SBST Round 4', 'tossup', 3, None),
        85497: ('SBST Round 9', 'tossup', 4, None),
        125667: ('Round 11', 'bonus', 4, None), 125668: ('Round 11', 'bonus', 20, None), 125669: ('Round 11', 'bonus', 23, None),
        125670: ('Round 12', 'bonus', 2, None), 125671: ('Round 12', 'bonus', 16, None),
        125672: ('Round 13', 'bonus', 1, None), 125673: ('Round 13', 'bonus', 11, None), 125674: ('Round 13', 'bonus', 15, None), 125675: ('Round 13', 'bonus', 16, None),
        125676: ('Round 14', 'bonus', 4, None),
    },
    'sbst-spring': {
        85468: ('Spring Tournament Round 3', 'bonus', 23, None),
        73628: ('Spring Tournament Round 14 FINAL', 'bonus', 17, 'Shown in the image is a plastic cube with side length 4 cm and mass 20 grams that floats horizontally in water. If displaced downward, the cube bobs up and down. To two significant digits and in seconds, what is the period of these oscillations?'),
        125699: ('Spring Tournament Round 13 EDITED', 'bonus', 3, 'Shown in the image are two plants of the same species. The plant to the left is wild type and the plant to the right has a loss-of-function mutation in the PIN1 gene. What plant hormone is PIN1 most likely involved with?'),
        125701: ('Spring Tournament Round 13 EDITED', 'bonus', 8, 'Shown in the image is triangle ABC, with AB = 10 and BC = 17. The length of the altitude from B to AC is 8. Answer the following two questions about ABC: 1. What is the sum of all possible lengths of AC? 2. Assume that angle BAC is obtuse. A point P is in the same plane as ABC. What is the minimum sum of the lengths of the altitudes from P to AB, AC, and BC?'),
        125707: ('Spring Tournament Round 14 FINAL', 'bonus', 9, 'Pictured is a cross section of a developing chick leg bud. Fluorescently labelled nucleotide chains have been attached to 3’ ends of DNA fragments. Answer the following three questions pertaining to the image: 1. What biochemical event is taking place in the picture? 2. What is the name of the procedure used in the picture to fluorescently label the DNA? 3. What is the name for a bulge in the plasma membrane that results from a cell undergoing this process?'),
        125708: ('Spring Tournament Round 14 FINAL', 'bonus', 13, 'The truncated cube is formed by cutting off pyramids with equilateral triangle bases from each corner of a cube, as shown in the diagram. In addition, each of the final edges is the same length. If the initial cube had a side length of 1 + √2, what is the new surface area?'),
        125711: ('Spring Tournament Round 14 FINAL', 'bonus', 19, 'ABC is an acute triangle with circumcircle omega. The perpendicular of AB through C meets AB at P and omega again at D, as shown in the diagram. If the area of triangle APC is 9, the area of triangle CPB is 24, and the area of triangle BPD is 16, what is the length of side AD?'),
        125680: ('Spring Tournament Round 10 EDITED', 'bonus', 7, None), 125681: ('Spring Tournament Round 10 EDITED', 'bonus', 9, None),
        125682: ('Spring Tournament Round 10 EDITED', 'bonus', 10, None), 125683: ('Spring Tournament Round 10 EDITED', 'bonus', 20, None),
        125684: ('Spring Tournament Round 11 EDITED', 'bonus', 4, None), 125685: ('Spring Tournament Round 11 EDITED', 'bonus', 6, None),
        125686: ('Spring Tournament Round 11 EDITED', 'bonus', 9, None), 125687: ('Spring Tournament Round 11 EDITED', 'bonus', 16, None),
        125688: ('Spring Tournament Round 11 EDITED', 'bonus', 19, None), 125689: ('Spring Tournament Round 11 EDITED', 'bonus', 20, None),
        125691: ('Spring Tournament Round 11 EDITED', 'bonus', 23, None),
        125692: ('Spring Tournament Round 12 EDITED', 'bonus', 1, None), 125693: ('Spring Tournament Round 12 EDITED', 'bonus', 7, None),
        125694: ('Spring Tournament Round 12 EDITED', 'bonus', 8, None), 125695: ('Spring Tournament Round 12 EDITED', 'bonus', 10, None),
        125696: ('Spring Tournament Round 12 EDITED', 'bonus', 12, None), 125697: ('Spring Tournament Round 12 EDITED', 'bonus', 19, None),
        125698: ('Spring Tournament Round 13 EDITED', 'bonus', 1, None), 125700: ('Spring Tournament Round 13 EDITED', 'bonus', 6, None),
        125702: ('Spring Tournament Round 13 EDITED', 'bonus', 13, None), 125703: ('Spring Tournament Round 13 EDITED', 'bonus', 14, None),
        125704: ('Spring Tournament Round 13 EDITED', 'bonus', 17, None), 125705: ('Spring Tournament Round 13 EDITED', 'bonus', 19, None),
        125706: ('Spring Tournament Round 14 FINAL', 'bonus', 2, None), 125709: ('Spring Tournament Round 14 FINAL', 'bonus', 14, None),
        125710: ('Spring Tournament Round 14 FINAL', 'bonus', 15, None), 125712: ('Spring Tournament Round 14 FINAL', 'bonus', 20, None),
    },
}

# Added from the packet: key -> (set, round, bonus number, subject, printed subject,
# question, answer, played?). A visual bonus is played when its text alone can be
# answered; otherwise it waits in the set list, as the others without a figure do.
NEW = {
    'EGG': ('sbst', 'Round 11', 21, 'ess', 'ess', 'Shown in the image is a visual infrared overlay of the Egg Nebula. The nebula derives its brightness by scattering the light of nearby stars rather than having ionized gas particles. Answer the following two questions: 1) What type of nebula is it; 2) What is the lowest temperature spectral class that is capable of ionizing gas to emit visual wavelengths?',
            {'t': '1) REFLECTION; 2) B', 'ac': ['ANY B TYPE SPECTRAL CLASS'], 'ax': ['in that order']}, True),
    'LUNG': ('sbst', 'Round 13', 8, 'bio', 'bio', 'Depicted in the image is a collapsed lung due to the presence of a hole in the chest wall but not in the lung. Answer the following two questions concerning this image: I. What term is given to this phenomena? II. Identify all of the following three quantities that increase when compared to a normal lung: 1) Intrapleural pressure; 2) Transpulmonary pressure; 3) Chest wall pressure.',
             {'t': 'I) PNEUMOTHORAX; II) 1 AND 3', 'ax': ['in that order']}, True),
    'FRIEDMANN': ('sbst', 'Round 13', 21, 'ess', 'ess', 'Shown in the image is the second Friedmann equation, also known as the Friedmann acceleration equation. Answer the following three questions regarding this equation: 1) The lambda in the last term of the right-hand-side of this equation corresponds to what constant? 2) Rho in this equation stands for the volumetric mass density. The ratio of Rho to the critical density is known as the density parameter, symbolized by what Greek letter? 3) The a in the denominator of the left-hand side stands for what dimensionless factor that parametrizes the relative expansion of the universe?',
                  {'t': '1) COSMOLOGICAL CONSTANT; 2) OMEGA; 3) SCALE FACTOR', 'ax': ['in that order']}, True),
    'FERN': ('sbst', 'Round 14', 2, 'bio', 'bio', 'Shown in the image is a picture of a fern gametophyte that has been separated from its parent sporophyte. Answer the following three questions concerning the gametophyte: 1) What is the term for the male and female gametangia labeled A and B respectively; 2) The fern possesses xylem and phloem and in the Carboniferous period were able to grow hundreds of feet tall due to the presence of what complex organic polymer in the vascular tissue? 3) To what phyla of plants does this fern belong?',
             {'t': '1) ANTHERIDIUM AND ARCHEGONIUM; 2) LIGNIN; 3) MONILOPHYTA', 'ac': ['1) ANTHERIDIA AND ARCHEGONIUM; 2) LIGNIN; 3) MONILOPHYTA'], 'ax': ['in that order']}, True),
    'PYTH': ('sbst', 'SBST Round 9', 17, 'math', 'math', 'How many Pythagorean triples, with numbers all less than or equal to 30, contain at least 1 prime number?', {'t': '5'}, True),
    'PARASEQ': ('sbst-spring', 'Spring Tournament Round 12 EDITED', 22, 'ess', 'ess', 'Shown in the image is a parasequence set. Answer the following two questions about the image: 1. Which law states that the vertical progression of various facies forms as a succession of laterally ordered depositional environments? 2. What type of parasequence set is shown in the image, assuming no strata has been overturned?',
                {'t': '1 – WALTHER’S LAW; 2 – PROGRADATIONAL PARASEQUENCE SET'}, False),
    'POLYNYA': ('sbst-spring', 'Spring Tournament Round 13 EDITED', 22, 'ess', 'ess', 'Shown in the image is an aerial photograph of a polynya off the coast of Antarctica. Answer the following two questions about the image: 1) The formation of coastal polynyas is primarily driven by what winds that flow out from the Antarctic interior? 2) Polynyas are thought to drive the formation of what dense water mass via brine rejection and surface cooling?',
                {'t': '1 – KATABATIC WINDS; 2 – ANTARCTIC BOTTOM WATER', 'ac': ['AABW'], 'ax': ['in that order']}, True),
    'MOP': ('sbst-spring', 'Spring Tournament Round 14 FINAL', 18, 'chem', 'other', 'Scientists at Pacific Northwest National Lab are studying the use of molybdenum phosphide as a catalyst for the electrolysis of water. Shown in the image is a unit cell of molybdenum phosphide. Answer the following two questions about the image: 1. What is the chemical formula of molybdenum phosphide? 2. Molybdenum phosphide is a low-cost alternative to what expensive precious metal, used as a catalyst for the electrolysis of water?',
            {'t': '1 – MoP; 2 – PLATINUM', 'ac': ['Pt'], 'ax': ['in that order']}, True),
}
NO_FIGURE = 'Needs a figure the packet does not have, or a joke question'

def run(*args):
    return subprocess.run(args, cwd=ROOT, check=True, capture_output=True, text=True).stdout

def main():
    tmp = tempfile.mkdtemp()
    flat = os.path.join(tmp, 'flat.json')
    run('node', 'tools/bank.js', 'unpack', flat)
    bank = json.load(open(flat))
    removed = {ts: rr.read_removed(ts) for ts in DROP}
    used = {r['i'] for r in bank} | {r['i'] for ts in removed for r in removed[ts]}
    used |= {int(k) for k in json.load(open(os.path.join(ROOT, 'data', 'bank', 'aliases.json')))}
    # Every tournament's removed questions keep their ids too.
    for name in os.listdir(os.path.join(ROOT, 'data', 'removed')):
        if name.endswith('.json'):
            used |= {int(m) for m in re.findall(r'"i":(\d+)', open(os.path.join(ROOT, 'data', 'removed', name)).read())}
    next_id = max(used) + 1
    names = {r['ts']: r['t'] for r in bank}

    # New records first, so aliases can name them.
    new_ids, new_played, subjects = {}, [], {}
    for key, (ts, rl, n, s, printed, q, a, played) in NEW.items():
        rec = {'i': next_id, 't': names[ts], 'ts': ts, **packet(ts, rl), 's': s, 'f': 'SA', 'qt': 'bonus', 'n': n, 'q': q, 'a': a}
        new_ids[key] = next_id; next_id += 1
        if played: new_played.append(rec); subjects[rec['i']] = printed
        else: removed[ts].append({**{k: v for k, v in rec.items() if k != 't'}, 'x': NO_FIGURE})

    aliases, gone = [], set()
    for ts, drops in DROP.items():
        for i, to in drops.items():
            to = new_ids.get(to, to)
            gone.add(i)
            if to is not None: aliases.append((i, to))
    found = {r['i'] for r in bank if r['i'] in gone} | {r['i'] for ts in removed for r in removed[ts] if r['i'] in gone}
    if found != gone: raise SystemExit(f'not found: {sorted(gone - found)}')
    bank = [r for r in bank if r['i'] not in gone]
    for ts in removed: removed[ts] = [r for r in removed[ts] if r['i'] not in gone]

    def fix(r, ts):
        rl, qt, n, q = FIX[ts][r['i']]
        r.update(packet(ts, rl)); r['qt'] = qt; r['n'] = n
        if q: r['q'] = q
    moved = []
    for r in bank:
        if r['i'] in FIX.get(r['ts'], {}): fix(r, r['ts']); moved.append(r)
    for ts in removed:
        for r in removed[ts]:
            if r['i'] in FIX[ts]: fix(r, ts)
    done = {r['i'] for r in moved} | {r['i'] for ts in removed for r in removed[ts] if r['i'] in FIX[ts]}
    want = {i for ts in FIX for i in FIX[ts]}
    if done != want: raise SystemExit(f'not fixed: {sorted(want - done)}')

    # Each moved or new played record goes beside its packet, in slot order.
    order = lambda r: ((r.get('n') or 999), 0 if r['qt'] == 'tossup' else 1)
    same = lambda a, b: a['ts'] == b['ts'] and a['rl'] == b['rl'] and a.get('r') == b.get('r') and a.get('u') == b.get('u')
    bank = [r for r in bank if r not in moved]
    for rec in moved + new_played:
        at = next((k for k, r in enumerate(bank) if same(r, rec) and order(r) > order(rec)), None)
        if at is None:
            ks = [k for k, r in enumerate(bank) if same(r, rec)]
            at = ks[-1] + 1
        bank.insert(at, rec)

    # One question per slot, played and set-list alike.
    for ts in DROP:
        seen = {}
        for r in [x for x in bank if x['ts'] == ts] + removed[ts]:
            if r.get('n') is None: continue
            k = (r['rl'], r['qt'], r['n'])
            if k in seen: print(f'  two questions in {ts} {k}: {seen[k]} and {r["i"]}')
            seen[k] = r['i']

    json.dump(bank, open(flat, 'w'))
    run('node', 'tools/bank.js', 'pack', flat)
    for ts in removed: rr.write_removed(ts, removed[ts])
    played = {r['i'] for r in bank}
    pairs = [f'{a}={b}' for a, b in aliases if b in played]
    print(run('python3', 'tools/keycheck_sync.py', *pairs).strip())

    # The printed subject of each added question (data/source-subjects.json).
    path = os.path.join(ROOT, 'data', 'source-subjects.json')
    lines = open(path).read().rstrip('\n').split('\n')
    body = [l.rstrip(',') for l in lines[1:-1]] + [f'"{i}":{json.dumps(s)}' for i, s in subjects.items()]
    body.sort(key=lambda l: int(l.split(':', 1)[0].strip('"')))
    open(path, 'w').write('{\n' + ',\n'.join(body) + '\n}\n')
    print(f'taken out {len(gone)}, aliases {len(pairs)}, added {len(NEW)} ({len(new_played)} played: {sorted(r["i"] for r in new_played)}), slots fixed {len(want)}')

if __name__ == '__main__':
    main()
