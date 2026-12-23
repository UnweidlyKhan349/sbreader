#!/usr/bin/env python3
"""speriphery.com's questions filed inside real tournaments: the packet's own question
wins (December 17, 2026; see docs/data-history.md). Run once:

  python3 tools/speriphery-packet-questions-2026-12-17.py

The questions added from speriphery.com's database on September 27 and October 3,
2026 that sit in a tournament whose packets we have (146; Lexington Biology Bowl,
MOOSE 2021, Yale 2026 and LADWP 2023 have no packets anywhere, and SBST was done in
tools/sbst-actual-questions-2026-12-17.py) were each compared with every question in
that tournament's packets, by a reader given the three closest:

- DROP: the packet's own question is already played (a copy in other notation, or
  speriphery's rewording, split-off part or "identify all" version of it). The
  speriphery record goes, with an alias so a star moves to the packet's question.
- MOVE: the speriphery record is the packet's question (the same words, give or
  take notation) and the only copy in the bank; it moves into the packet's slot
  (its round, its link, toss-up or bonus and number) instead of the speriphery
  search page.
- NEW: speriphery's rewording of a packet question the bank didn't have; the
  packet's question is added (from the packet, cleaned only of extraction damage)
  and the speriphery version goes, with an alias to it.

Left as they are: 67 speriphery questions no packet we have contains (rounds or
versions speriphery had that the packets don't), and two where speriphery corrected
a printed error the bank keeps corrected (BTHS RR 3 Bonus 12's choice Y, AVES DE8
Bonus 6's key)."""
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

# Taken out: id -> the played packet question it stands for (an alias).
DROP = {
    73848: 1767,   # basis-peoria-rounds: same, pi notation only
    73846: 87683,   # basis-peoria-rounds: version, part B only of a two-part probability bonus
    85424: 1135,   # basis-peoria-rounds: version, part B only of a two-limit bonus
    73694: 43604,   # bths-2025: same, notation only (1/a+1/b and a^2 written out in packet); P2 is the same text in RR3
    73650: 5018,   # cast: version, choice 1 changed Net force -> Acceleration and wording "of an inertial frame of reference"
    73651: 5066,   # cast: version, packet asks to name the three tissues in order; speriphery gives them as a numbered list to order
    73652: 5143,   # cast: version, packet classifies each rock; speriphery asks identify-all metamorphic
    73653: 5154,   # cast: version, packet asks which pancreatic cell secretes each hormone; speriphery asks to order by discovery of the cells
    85483: 5147,   # cast: version, packet asks for the roots; speriphery made it identify-all of four listed integers
    73624: 28610,   # smh-2025: version, part 1 only of a two-part YBCO bonus with an image
    73692: 30444,   # wisc-2021: version, packet asks to name all fat-soluble vitamins; speriphery made it identify-all of A, D, E, K
    73693: 30560,   # wisc-2021: version, packet asks increase/decrease for each layer; speriphery asks identify-all that decrease
    73622: 33370,   # mosfet1: same, notation only (fraction spelled out in packet)
    85466: 41336,   # mosfet-2024: same, notation only (logs spelled out in packet)
    85472: 41511,   # mosfet-2024: version, packet asks for the two possible values of sec(a) (±13/5); speriphery asks for their sum (0)
    73658: 86772,   # bash-2025: version, part 3 only of a three-part visual Babcock-model bonus
    73663: 86784,   # bash-2025: version, part 2 only of a three-part visual blood-clotting bonus
    73664: 86784,   # bash-2025: version, part 3 only of a three-part visual blood-clotting bonus
    85488: 47665,   # bash-2025: version, part 1 only of a two-part libration bonus
    85489: 47665,   # bash-2025: version, part 2 only of a two-part libration bonus ("this process" -> "libration")
    85451: 52986,   # brooklyn-tech-invitational: version, packet asks what happens in each layer; speriphery made it match-the-options (key 2, 3, 1)
    74089: 65519,   # nsb-regs: version, packet asks what type of supernova (TYPE TWO); speriphery made it identify-all of Ia/Ib/Ic/II (key 2, 3, 4)
    85346: 66341,   # nsb-regs: same, identical
    85347: 66349,   # nsb-regs: same, identical
    85349: 66647,   # nsb-regs: same, notation only
    85351: 66697,   # nsb-regs: same, notation only
    85430: 65757,   # nsb-regs: same, notation only
    85431: 66018,   # nsb-regs: same, notation only
    85375: 87719,   # nsb-ms-regs: same, identical
    85336: 14104,   # mit-2020: version, packet classifies each mineral; speriphery asks identify-all silicates
    85337: 14026,   # mit-2020: same, identical
    85423: 7025,   # deadbird-invitational: version, shortened: dropped the SI-unit clue (newton-seconds per square meter); "quantity" -> "property"
    85427: 3583,   # deadbird-invitational: same, key adds "GLAND" only
    85484: 18639,   # mosfet-2: version, packet asks for the two properties; speriphery made it identify-all of four listed quantities
}

MOVE = {
    74087: ("Copy of Copy of DE—1", "tossup", 19),   # basis-peoria-rounds: identical
    74085: ("Copy of Copy of DE—1", "bonus", 8),   # basis-peoria-rounds: packet has stray "Assume"/"Assuming" typo only
    74086: ("Copy of Copy of DE—1", "bonus", 13),   # basis-peoria-rounds: capital C in Cochlea only
    73845: ("Copy of Copy of RR—2", "bonus", 8),   # basis-peoria-rounds: identical
    74082: ("Copy of Copy of RR—3", "bonus", 8),   # basis-peoria-rounds: identical
    74084: ("Copy of Copy of RR—4", "bonus", 15),   # basis-peoria-rounds: identical
    85371: ("Copy of Copy of RR—1", "bonus", 8),   # basis-peoria-rounds: choices split out from text; same question
    85372: ("Copy of Copy of RR—1", "bonus", 10),   # basis-peoria-rounds: exponent notation only
    85373: ("Copy of Copy of RR—2", "bonus", 20),   # basis-peoria-rounds: identical
    73654: ("Round 5", "tossup", 3),   # cast: identical text (packet's key is in the choices line)
    85485: ("Round 9", "bonus", 3),   # cast: identical (packet key glued to choices)
    73669: ("Tiebreaks_Replacements", "tossup", 2),   # mosfet1: "genus of algae" corrected to "genus of protozoa"; same question and answer (packet is a Tiebreaks_Replacements question)
    74684: ("Set 15 · Round 8", "bonus", 6),   # nsb-ms-regs: identical ("n th" spacing)
    85374: ("Set 15 · Round 1", "tossup", 11),   # nsb-ms-regs: identical
    85376: ("Set 15 · Round 2", "bonus", 15),   # nsb-ms-regs: identical
    85377: ("Set 15 · Round 4", "bonus", 13),   # nsb-ms-regs: identical
    85378: ("Set 15 · Round 5", "tossup", 11),   # nsb-ms-regs: identical
    85379: ("Set 15 · Round 7", "tossup", 11),   # nsb-ms-regs: identical
    85380: ("Set 15 · Round 7", "bonus", 15),   # nsb-ms-regs: pronunciation note [D3D] dropped only
    85381: ("Set 15 · Round 9", "bonus", 4),   # nsb-ms-regs: identical
    85382: ("Set 15 · Round 10", "tossup", 5),   # nsb-ms-regs: identical
    85338: ("THUMB SE4 (Finals)", "tossup", 30),   # thumb-2025: notation only (sum spelled out in packet)
}

# id -> (round label, toss-up or bonus, number) of the packet slot it moves to.

# Added from the packets: key -> (set, round label, kind, number, subject, the
# speriphery record it replaces, question, answer).
NEW = {
    'BULBS': ('basis-peoria-rounds', 'Copy of Copy of DE—3', 'bonus', 18, 'chem', 74088,
        'Answer the following two questions about light bulbs. A) Rank the following light bulb types from most energy-efficient to least energy-efficient: 1) CFL; 2) Halogen; 3) LED; 4) Incandescent. B) Electricity is passed through the gas-filled tube in a CFL bulb, which produces UV light. A coating, then, absorbs this UV light and produces visible light. What is this coating made from?',
        {'t': 'A) 3, 1, 2, 4; B) PHOSPHORS', 'ac': ['A. 3), 1), 2), 4) B. PHOSPHORS'], 'ax': ['in that order']}),
    'MOLAR': ('basis-peoria-rounds', 'Copy of Copy of RR—1', 'bonus', 14, 'chem', 73844,
        'Assuming R = 8, what is the molar mass of a gas with a density of 1 g/cm^3, temperature of 27 C, and pressure of 16 atm?',
        {'t': '150 g/mol'}),
    'BULLET': ('basis-peoria-rounds', 'Copy of Copy of RR—3', 'bonus', 9, 'phys', 74083,
        'A bullet is fired from a gun with an initial velocity of 9.8 meters per second on Earth. Assuming no air resistance, A) give the angle at which the bullet should be launched for maximum range, and B) find the range when the bullet is launched at this angle, in meters to one decimal place.',
        {'t': 'A) 45 DEGREES; B) 9.8', 'ac': ['I) 45 DEGREES, II) 9.8'], 'ax': ['in that order']}),
    'NWASTE': ('cast', 'Round 9', 'bonus', 17, 'bio', 73656,
        'Identify the forms of nitrogenous waste each of the following three animals excrete: 1) Yellow Bitterns; 2) Platyhelminthes; 3) Toads.',
        {'t': '1) URIC ACID; 2) AMMONIA; 3) UREA', 'ac': ['URIC ACID, AMMONIA, UREA'], 'ax': ['in that order']}),
    'WCYCLE': ('earth-and-space-scrimmage-2025', 'RR5', 'bonus', 21, 'ess', 74378,
        'By name or number, identify all of the following five processes in the water cycle that always involve liquid water: 1) Condensation; 2) Precipitation; 3) Evapotranspiration; 4) Deposition; 5) Evaporation',
        {'t': '1, 3, 5'}),
}

def slot(ts, rl):
    """The packet's own (rl, r, u), not the speriphery search page."""
    t = next(t for t in SOURCES if t['slug'] == ts)
    for p in t['packets']:
        if p['rl'] == rl and p.get('u') and 'speriphery' not in p['u']:
            return {'rl': rl, 'r': p['r'], 'u': p['u']}
    raise SystemExit(f'no packet {ts} {rl}')

def run(*args):
    return subprocess.run(args, cwd=ROOT, check=True, capture_output=True, text=True).stdout

def main():
    tmp = tempfile.mkdtemp()
    flat = os.path.join(tmp, 'flat.json')
    run('node', 'tools/bank.js', 'unpack', flat)
    bank = json.load(open(flat))
    byid = {r['i']: r for r in bank}
    used = set(byid)
    for name in os.listdir(os.path.join(ROOT, 'data', 'removed')):
        if name.endswith('.json'):
            used |= {int(m) for m in re.findall(r'"i":(\d+)', open(os.path.join(ROOT, 'data', 'removed', name)).read())}
    used |= {int(k) for k in json.load(open(os.path.join(ROOT, 'data', 'bank', 'aliases.json')))}
    next_id = max(used) + 1

    subjects_path = os.path.join(ROOT, 'data', 'source-subjects.json')
    subjects = json.load(open(subjects_path))

    gone, aliases, added, moved = set(), [], [], []
    for i, to in DROP.items():
        if i not in byid: raise SystemExit(f'{i} is not played')
        if to not in byid: raise SystemExit(f'{i}: {to} is not played')
        gone.add(i); aliases.append((i, to))
    for key, (ts, rl, qt, n, s, old, q, a) in NEW.items():
        o = byid[old]
        rec = {'i': next_id, 't': o['t'], 'ts': ts, **slot(ts, rl), 's': s, 'f': 'SA', 'qt': qt, 'n': n, 'q': q, 'a': a}
        next_id += 1
        added.append(rec); gone.add(old); aliases.append((old, rec['i']))
        subjects[str(rec['i'])] = subjects.get(str(old), s)
    for i, (rl, qt, n) in MOVE.items():
        r = byid[i]
        for k in ('rl', 'r', 'u'): r.pop(k, None)
        r.update(slot(r['ts'], rl)); r['qt'] = qt; r['n'] = n
        moved.append(r)

    bank = [r for r in bank if r['i'] not in gone and r not in moved]
    order = lambda r: ((r.get('n') or 999), 0 if r['qt'] == 'tossup' else 1)
    same = lambda a, b: a['ts'] == b['ts'] and a['rl'] == b['rl'] and a.get('r') == b.get('r') and a.get('u') == b.get('u')
    for rec in moved + added:
        at = next((k for k, r in enumerate(bank) if same(r, rec) and order(r) > order(rec)), None)
        if at is None:
            ks = [k for k, r in enumerate(bank) if same(r, rec)]
            if not ks: raise SystemExit(f'no packet in the bank for {rec["i"]} {rec["ts"]} {rec["rl"]}')
            at = ks[-1] + 1
        bank.insert(at, rec)

    # One question per slot, played and set-list alike.
    for ts in {r['ts'] for r in moved + added}:
        seen = {}
        for r in [x for x in bank if x['ts'] == ts] + rr.read_removed(ts):
            if r.get('n') is None: continue
            k = (r['rl'], r['qt'], r['n'])
            if k in seen and r['i'] in {x['i'] for x in moved + added} | {seen[k]}:
                print(f'  two questions in {ts} {k}: {seen[k]} and {r["i"]}')
            seen[k] = r['i']

    json.dump(bank, open(flat, 'w'))
    run('node', 'tools/bank.js', 'pack', flat)
    body = sorted(subjects.items(), key=lambda kv: int(kv[0]))
    open(subjects_path, 'w').write('{\n' + ',\n'.join(f'"{k}":{json.dumps(v)}' for k, v in body) + '\n}\n')
    print(run('python3', 'tools/keycheck_sync.py', *[f'{a}={b}' for a, b in aliases]).strip())
    print(f'taken out {len(gone)}, moved into their packet slot {len(moved)}, added from the packets {len(added)}: {[r["i"] for r in added]}')

if __name__ == '__main__':
    main()
