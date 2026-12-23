#!/usr/bin/env node
/* Puts back into play the definition and "why" questions that had been left
   out under rule 3 (README, What's left out) although a player can answer
   them in a few words: the owner's ruling of December 16, 2026 is that a
   definition or "why" question stays when its answer can be said and
   checked, like any other question. Each key is cut down to what a player
   says, with the packet's printed answer kept as an accept. See
   docs/data-history.md and docs/audit/rule3-reread-2026-12-16.txt. Run once:

     node tools/restore-definition-answers-2026-12-16.js */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { unpack, pack } = require('./bank.js');

const ROOT = path.join(__dirname, '..');
const REMOVED = path.join(ROOT, 'data', 'removed');
const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'meta.json'), 'utf8'));
const nameOf = new Map(meta.tournaments.map((t) => [t.slug, t.name]));

// id -> the new answer. `ac` is the packet's printed answer, kept as an
// accept (and its own accepts after it); `ax` holds other ways to say it.
const FIX = {
  // Evan Zhong Study Sets
  117363: { t: 'WATER MOLECULES SURROUNDING AN ION', ax: ['SHELL OF WATER MOLECULES AROUND AN ION', 'WATER MOLECULES AROUND A DISSOLVED ION', 'LAYER OF WATER AROUND AN ION', 'SOLVATION SHELL'] },
  117418: { t: 'MOLES OF SOLUTE PER LITER OF SOLUTION; MOLES OF SOLUTE PER KILOGRAM OF SOLVENT', ax: ['MOLES PER LITER; MOLES PER KILOGRAM', 'MOL/L; MOL/KG', 'in that order'] },
  // Mira Loma Question Database
  101856: { t: 'MAXIMUM PARTICLE SIZE IT CAN CARRY', ax: ['MAXIMUM PARTICLE SIZE', 'LARGEST PARTICLE IT CAN CARRY', 'LARGEST PARTICLE SIZE', 'BIGGEST PARTICLE IT CAN CARRY'] },
  111060: { t: 'DNA IS DOUBLE-STRANDED; RNA IS SINGLE-STRANDED', ax: ['DOUBLE-STRANDED VS SINGLE-STRANDED', 'DNA IS DOUBLE-STRANDED', 'DOUBLE STRANDED'] },
  113527: { t: 'ITS NUCLEUS SPLITS', ax: ['NUCLEAR FISSION', 'FISSION', 'THE NUCLEUS SPLITS', 'SPLITTING THE NUCLEUS', 'SPLITTING THE ATOM'] },
  114247: { t: 'NOBLE METALS', ax: ['THEY ARE NOBLE METALS', 'THEY DO NOT CORRODE', 'RESISTANT TO CORROSION', 'THEY RESIST CORROSION'] },
  104139: { t: 'EXIT FOR EGGS', ax: ['GENITAL OPENING', 'REPRODUCTIVE OPENING', 'EGG LAYING', 'RELEASES EGGS', 'LAYING EGGS'] },
  114900: { t: 'NEWBORN TEST FOR PHENYLKETONURIA', ax: ['TEST FOR PHENYLKETONURIA', 'TEST FOR PKU', 'PKU TEST', 'PHENYLKETONURIA SCREENING', 'PKU SCREENING', 'NEWBORN SCREENING FOR PKU'] },
  // National Ocean Sciences Bowl
  117502: { t: 'TOLERATES A WIDE RANGE OF TEMPERATURES', ax: ['WIDE TEMPERATURE TOLERANCE', 'TOLERANT OF A WIDE RANGE OF TEMPERATURES', 'CAN LIVE IN A WIDE RANGE OF TEMPERATURES'] },
  117530: { t: 'NARROW STRIP OF LAND CONNECTING TWO LARGER LANDMASSES', ax: ['NARROW STRIP OF LAND CONNECTING TWO LAND MASSES', 'NARROW LAND BRIDGE BETWEEN TWO LANDMASSES', 'LAND BRIDGE'] },
  117573: { t: 'AN ROV IS TETHERED; AN AUV IS NOT', ax: ['ROV IS TETHERED', 'ROV HAS A CABLE AND AUV DOES NOT', 'AUV IS UNTETHERED', 'TETHER', 'CABLE'] },
  117583: { t: 'SEDIMENTS FROM LAND', ax: ['LAND-DERIVED SEDIMENTS', 'SEDIMENTS ERODED FROM LAND', 'SEDIMENTS FROM THE CONTINENTS'] },
  117753: { t: 'THE OCEAN IS GAINING HEAT', ax: ['OCEAN IS WARMING', 'HEAT IS ENTERING THE OCEAN', 'OCEAN GAINS HEAT', 'THE OCEAN IS WARMING'] },
  117956: { t: 'BASALT HAS SMALLER CRYSTALS', ax: ['CRYSTAL SIZE', 'BASALT COOLED FASTER', 'GABBRO HAS LARGER CRYSTALS', 'GABBRO IS INTRUSIVE AND BASALT IS EXTRUSIVE', 'BASALT IS EXTRUSIVE', 'COOLING RATE'] },
  // NSB MS Regs
  77755: { t: 'BACTERIOPHAGES DO NOT INFECT HUMANS', ax: ['THEY DO NOT INFECT HUMANS', 'THEY ONLY INFECT BACTERIA', 'THEY INFECT BACTERIA'] },
  77031: { t: 'THEY ARE DENSER THAN WATER', ax: ['DENSER THAN WATER', 'HIGHER DENSITY THAN WATER', 'THEY ARE MORE DENSE THAN WATER', 'DENSITY'] },
  // scibowl.com Submissions
  120625: { t: 'BRIGHTNESS', ax: ['A MEASURE OF ITS BRIGHTNESS', 'HOW BRIGHT IT IS', 'ITS BRIGHTNESS'] },
  120651: { t: 'THE POINT FROM WHICH THE METEORS APPEAR TO COME', ax: ['POINT THE METEORS SEEM TO COME FROM', 'POINT WHERE THE METEORS APPEAR TO ORIGINATE', 'WHERE THE METEORS APPEAR TO COME FROM'] },
  120652: { t: 'THE TIME FROM ONE NEW MOON TO THE NEXT', ax: ['TIME BETWEEN NEW MOONS', 'TIME BETWEEN SUCCESSIVE NEW MOONS', 'ONE CYCLE OF LUNAR PHASES', 'TIME BETWEEN FULL MOONS', 'ABOUT 29.5 DAYS'] },
  120665: { t: 'AN OBJECT PASSING IN FRONT OF THE SUN', ax: ['WHEN AN OBJECT PASSES IN FRONT OF THE SUN', 'A PLANET PASSING IN FRONT OF THE SUN', 'AN OBJECT CROSSING THE FACE OF THE SUN'] },
  120826: { t: 'SOLAR RADIATION REACHING THE TOP OF EARTH’S ATMOSPHERE', ax: ['SOLAR ENERGY PER UNIT AREA AT THE TOP OF THE ATMOSPHERE', 'ABOUT 1361 W/m^2', '1361 W/m^2', '1.36 kW/m^2'] },
  120938: { t: 'HOW ELLIPTICAL AN ORBIT IS', ax: ['HOW ELONGATED AN ORBIT IS', 'HOW FAR AN ORBIT DEVIATES FROM A CIRCLE', 'DEVIATION FROM A CIRCLE', 'HOW OVAL AN ORBIT IS'] },
  125964: { t: 'THE CLOSEST DISTANCE A BODY HELD TOGETHER BY ITS OWN GRAVITY CAN COME BEFORE TIDAL FORCES TEAR IT APART', ax: ['DISTANCE WITHIN WHICH TIDAL FORCES TEAR APART A SATELLITE', 'MINIMUM DISTANCE BEFORE TIDAL FORCES TEAR A BODY APART', 'CLOSEST DISTANCE A MOON CAN ORBIT WITHOUT BEING TORN APART'] },
  118413: { t: 'DIFFUSION OF WATER ACROSS A SEMIPERMEABLE MEMBRANE', ax: ['DIFFUSION OF WATER THROUGH A SEMIPERMEABLE MEMBRANE', 'DIFFUSION OF A SOLVENT ACROSS A SEMIPERMEABLE MEMBRANE', 'MOVEMENT OF WATER ACROSS A SELECTIVELY PERMEABLE MEMBRANE'] },
  118537: { t: 'DIVISION OF THE CYTOPLASM', ax: ['SPLITTING OF THE CYTOPLASM', 'CYTOPLASMIC DIVISION', 'DIVIDING THE CYTOPLASM'] },
  126263: { t: 'THE DOSE THAT KILLS HALF OF A POPULATION', ax: ['LETHAL DOSE FOR 50 PERCENT', 'LETHAL DOSE 50%', 'MEDIAN LETHAL DOSE', 'DOSE THAT KILLS 50%', 'DOSE THAT KILLS HALF'] },
  126495: { t: 'DIMETHYL SULFIDE; BACTERIA BREAK DOWN DMSP FROM PHYTOPLANKTON', ax: ['DMS; BREAKDOWN OF DMSP', 'DIMETHYL SULFIDE; BREAKDOWN OF DIMETHYLSULFONIOPROPIONATE', 'DMS; BACTERIA BREAK DOWN DMSP'] },
  119232: { t: 'THE ENTROPY OF THE UNIVERSE INCREASES', ax: ['ENTROPY INCREASES', 'ENTROPY OF AN ISOLATED SYSTEM INCREASES', 'ENTROPY OF THE UNIVERSE ALWAYS INCREASES'] },
  121198: { t: 'WATER VAPOR CONDENSES ON THEM', ax: ['CONDENSATION NUCLEI', 'THEY ARE CONDENSATION NUCLEI', 'NUCLEI FOR CONDENSATION', 'CLOUD CONDENSATION NUCLEI', 'CLOUD FORMATION'] },
  121641: { t: 'MAXIMUM PARTICLE SIZE IT CAN CARRY', ax: ['MAXIMUM PARTICLE SIZE', 'LARGEST PARTICLE IT CAN CARRY', 'LARGEST PARTICLE SIZE', 'BIGGEST PARTICLE IT CAN CARRY'] },
  121738: { t: 'BLIZZARD CONDITIONS WITH NO SNOW FALLING', ax: ['BLOWING SNOW WITH NO SNOW FALLING', 'WIND BLOWING SNOW ALREADY ON THE GROUND', 'BLOWING SNOW FROM THE GROUND'] },
  119640: { t: 'THE ENTROPY OF AN ISOLATED SYSTEM INCREASES', ax: ['ENTROPY INCREASES', 'ENTROPY OF THE UNIVERSE INCREASES', 'ENTROPY OF AN ISOLATED SYSTEM NEVER DECREASES'] },
  126323: { t: 'IS THERE LIFE IN THE DEEP OCEAN', ax: ['WHETHER LIFE EXISTS IN THE DEEP SEA', 'IS THERE LIFE IN THE DEEP SEA', 'LIFE IN THE DEEP SEA', 'AZOIC HYPOTHESIS'] },
  // ScibowlDB HW
  93723: { t: 'RAYLEIGH SCATTERING', ax: ['BLUE LIGHT IS SCATTERED AWAY', 'SCATTERING OF BLUE LIGHT', 'THE ATMOSPHERE SCATTERS BLUE LIGHT'] },
  93724: { t: 'RAYLEIGH SCATTERING THROUGH MORE AIR', ax: ['MORE ATMOSPHERE SCATTERS AWAY BLUE LIGHT', 'LIGHT PASSES THROUGH MORE ATMOSPHERE', 'MORE SCATTERING OF SHORT WAVELENGTHS', 'SCATTERING'] },
  // Science Bowl Subject Sets 1991–93
  90494: { t: 'A STRAINER IN ITS MOUTH', ax: ['FILTER-FEEDING PLATES', 'PLATES THAT FILTER FOOD', 'FILTER', 'STRAINER', 'FILTER FEEDING STRUCTURE'] },
  91918: { t: 'LOSS OF BONE DENSITY', ax: ['LOSS OF CALCIUM FROM BONES', 'WEAKENING OF BONES', 'BRITTLE BONES'] },
  92608: { t: 'POWER IS WORK PER UNIT TIME', ax: ['POWER IS THE RATE OF DOING WORK', 'P = W/t', 'POWER EQUALS WORK DIVIDED BY TIME', 'WORK PER TIME'] },
  92669: { t: 'THEY SUM TO ZERO', ax: ['NET FORCE IS ZERO', 'THEY ARE BALANCED', 'THEY CANCEL OUT', 'NO NET FORCE'] },
  // Stuyvesant Question Bank
  98195: { t: 'RELIEVES SUPERCOILING OF DNA', ax: ['RELIEVES SUPERCOILING', 'UNWINDS DNA', 'KEEPS DNA FROM BEING WOUND TOO TIGHTLY', 'RELIEVES TORSIONAL STRAIN', 'RELAXES SUPERCOILED DNA'] },
  98480: { t: 'CONDITIONING DOGS TO SALIVATE AT THE SOUND OF A BELL', ax: ['CLASSICAL CONDITIONING', 'CONDITIONED RESPONSE', 'DOGS SALIVATING AT A BELL'] },
  98273: { t: 'THE DOMINANT VEGETATION IN A BIOME', ax: ['VEGETATION OF A CLIMAX COMMUNITY', 'FINAL STAGE OF SUCCESSION', 'STABLE VEGETATION AT THE END OF SUCCESSION'] },
  98327: { t: 'LESS OXYGEN IN THE ATMOSPHERE', ax: ['LOWER OXYGEN LEVELS', 'DECREASED ATMOSPHERIC OXYGEN', 'LESS OXYGEN', 'LOWER OXYGEN CONCENTRATION'] },
  99081: { t: 'INCREASES LEFT TO RIGHT; DECREASES TOP TO BOTTOM', ax: ['INCREASES ACROSS A PERIOD; DECREASES DOWN A GROUP', 'INCREASES UP AND TO THE RIGHT'] },
  99275: { t: 'BOUNDARY BETWEEN TWO AIR MASSES', ax: ['BOUNDARY BETWEEN AIR MASSES', 'WHERE TWO AIR MASSES MEET'] },
  99283: { t: 'THE ANGLE AT WHICH SUNLIGHT STRIKES EARTH', ax: ['ANGLE AT WHICH LIGHT HITS THE EARTH', 'ANGLE OF THE SUN’S RAYS', 'ANGLE OF INCIDENCE OF SUNLIGHT'] },
  99308: { t: 'BY THE DIRECTION THEY COME FROM', ax: ['BY THE DIRECTION THEY BLOW FROM', 'THE DIRECTION THEY ORIGINATE FROM', 'BY WHERE THEY COME FROM'] },
  99311: { t: 'THE ARRANGEMENT OF ITS ATOMS', ax: ['INTERNAL ARRANGEMENT OF ATOMS', 'CRYSTAL STRUCTURE', 'ATOMIC STRUCTURE', 'INTERNAL STRUCTURE'] },
};

const readRemoved = (slug) => JSON.parse(fs.readFileSync(path.join(REMOVED, slug + '.json'), 'utf8'));
// Written as JSON first, then laid out again by tools/removed-restore.py's
// writer (one question a line), so the files keep one layout.
const rewritten = new Set();
const writeRemoved = (slug, packets) => {
  fs.writeFileSync(path.join(REMOVED, slug + '.json'), JSON.stringify(packets.filter((p) => p.q.length)));
  rewritten.add(slug);
};
function relayout() {
  const py = 'import importlib.util, sys\n'
    + 'spec = importlib.util.spec_from_file_location("rr", sys.argv[1]); rr = importlib.util.module_from_spec(spec); spec.loader.exec_module(rr)\n'
    + 'for ts in sys.argv[2:]: rr.write_removed(ts, rr.read_removed(ts))\n';
  if (rewritten.size) execFileSync('python3', ['-c', py, path.join(ROOT, 'tools', 'removed-restore.py'), ...rewritten], { cwd: ROOT, stdio: 'inherit' });
}

// Take the restored questions out of data/removed/, as flat records.
const back = [];
const touched = new Map();
for (const f of fs.readdirSync(REMOVED)) {
  if (!f.endsWith('.json')) continue;
  const slug = f.slice(0, -5);
  const packets = readRemoved(slug);
  let changed = false;
  for (const p of packets) {
    p.q = p.q.filter((q) => {
      if (FIX[q.i]) {
        const { x, ...rest } = q; // eslint-disable-line no-unused-vars
        const fix = FIX[q.i];
        const old = q.a;
        const ac = [old.t, ...(old.ac || [])].filter((s, k, all) => s !== fix.t && all.indexOf(s) === k);
        const a = { t: fix.t };
        if (ac.length) a.ac = ac;
        const ax = [...(old.ax || []), ...fix.ax].filter((s, k, all) => all.indexOf(s) === k);
        if (ax.length) a.ax = ax;
        if (old.rj) a.rj = old.rj;
        const rec = { i: q.i, t: nameOf.get(slug), ts: slug, rl: p.rl, r: p.r, u: p.u, ...rest, a };
        back.push(rec);
        changed = true;
        return false;
      }
      return true;
    });
  }
  if (changed) touched.set(slug, packets);
}
const missing = Object.keys(FIX).filter((id) => !back.some((r) => r.i === +id));
if (missing.length) throw new Error('not in data/removed: ' + missing.join(', '));

// Put each beside its packet neighbours: before the first question of the
// same packet numbered after it, else after the packet's last question,
// else after the tournament's last question.
const recs = unpack();
const samePacket = (a, b) => a.ts === b.ts && a.rl === b.rl && a.r === b.r && a.u === b.u;
for (const rec of back) {
  if (recs.some((r) => r.i === rec.i)) throw new Error(`id ${rec.i} is already in the bank`);
  let at = rec.n ? recs.findIndex((r) => samePacket(r, rec) && r.qt === rec.qt && r.n > rec.n) : -1;
  if (at < 0) { const last = recs.map((r, k) => (samePacket(r, rec) ? k : -1)).filter((k) => k >= 0).pop(); if (last != null) at = last + 1; }
  if (at < 0) { const last = recs.map((r, k) => (r.ts === rec.ts ? k : -1)).filter((k) => k >= 0).pop(); if (last == null) throw new Error(`no ${rec.ts} in the bank`); at = last + 1; }
  recs.splice(at, 0, rec);
}

pack(recs);
for (const [slug, packets] of touched) writeRemoved(slug, packets);

relayout();

// The subject files (data/source-subjects.json) and the derived lists.
console.log(execFileSync('python3', [path.join(ROOT, 'tools', 'keycheck_sync.py')], { cwd: ROOT, encoding: 'utf8' }).trim());
console.log(`Restored ${back.length} questions.`);
