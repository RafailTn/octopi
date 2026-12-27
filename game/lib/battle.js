import { validBoard, puzzles } from './puzzles.js';
import { needsChange } from './territories.js';
// The monster fight that stands in for a streak. Pure rules: no DOM, no clock,
// no storage. `today` is always passed in as a local 'YYYY-MM-DD' string, and
// every function changes the battle object it is given.
//
// First-try solves and island visits unlock the boss room. A missed day uses up a
// shield if there is one; an absence with no shield left lets the monster hit
// once, which costs a heart and the combo and brings a curse (redo one weak
// lesson). The game never touches lesson progress, mastery or review schedules.

export const TUNING = {
  hearts: 3,
  shieldEvery: 4,        // active days per shield
  shieldMax: 2,
  comboStep: 0.1,        // score multiplier gained per consecutive active day
  comboMax: 2,
  curseFactor: 0.5,      // score while cursed
  lapGrowth: 0.5,        // extra riddles per loop of the roster, as a share of the base
  lessonAnswer: 10,      // graded lesson step right on the first try
  lessonFirstDone: 30,   // finishing a lesson for the first time
  reviewBase: 10,        // times (1 + Leitner box before the answer)
  recallFlat: 10,        // self-rated recall in review, whatever the rating
  checkpointAnswer: 10,
  caseSolved: 50,        // investigation calculated unaided
  trialAnswer: 10,
  assist: { common: 5, rare: 10, legendary: 15 },
  curseOptions: 3,
  maxWalk: 3660,         // days settled at most in one go
};

// Each island (track) has its own monsters and its own fight. Hearts, shields,
// the combo and the curse are shared; a right answer counts towards the door on the
// island its lesson belongs to. Each roster loops, a little tougher each round.
export const ISLAND_IDS = ['foundations', 'maths', 'modelling', 'causal'];
const LEGACY_HP = [400, 650, 950, 1300];
const RIDDLES = [10, 15, 20, 25];
// Permanent doors in roster order. The same boss returns to its own
// chamber on later laps. Keys refer to islands.js rooms, never the dock.
export const HALLS = {
  foundations: [['x0','Broken Beacon'], ['x1','The Net Loft'], ['x2','Saltstone Customs'], ['1','Wrecklight Keep']],
  maths: [['0','Prism Vault'], ['3','The Still Engine'], ['6','Meridian Spire'], ['x0','Frost Observatory']],
  modelling: [['0','The Hollow Kiln'], ['x0','Spore Cathedral'], ['4','The Spiral Cistern'], ['7','The Sunken Forge']],
  causal: [['x0','The Bell Sluice'], ['1','Courier Tower'], ['3','The Blind Registry'], ['4','The Sunspire']],
};
const roster = (list, targets = RIDDLES) => list.map((m, i) => ({ ...m, riddles: targets[i] }));
export const ROSTERS = {
  foundations: roster([
    { id: 'noise-gremlin', name: 'Noise Gremlin', epithet: 'Feeds on small samples and calls every wobble a pattern.' },
    { id: 'outlier', name: 'The Outlier', epithet: 'One point, far from the rest, pulling every line towards it.' },
    { id: 'base-rate-basilisk', name: 'Base Rate Basilisk', epithet: 'Its stare makes you forget how rare the thing was to begin with.' },
    { id: 'forking-paths-hydra', name: 'Forking Paths Hydra', epithet: 'Cut one analysis and two more grow in its place.' },
  ], [10, 15, 15, 20]),
  maths: roster([
    { id: 'commutator-imp', name: 'Commutator Imp', epithet: 'Swaps every product and swears the order never mattered.' },
    { id: 'singular-shade', name: 'Singular Shade', epithet: 'Squashes space flat, so that nothing can be undone.' },
    { id: 'saddle-wyvern', name: 'Saddle Wyvern', epithet: 'Looks like the bottom from one side and the top from the other.' },
    { id: 'dimension-leviathan', name: 'Dimension Leviathan', epithet: 'Every new dimension it adds leaves the space around you emptier.' },
  ]),
  modelling: roster([
    { id: 'flat-prior-phantom', name: 'Flat Prior Phantom', epithet: 'Claims to know nothing, on every scale at once.' },
    { id: 'overdispersion-ogre', name: 'Overdispersion Ogre', epithet: 'Brings more variation than the model has room for.' },
    { id: 'divergence-djinn', name: 'Divergence Djinn', epithet: 'Hides in the narrow corners of the posterior where the sampler cannot follow.' },
    { id: 'overfit-kraken', name: 'Overfit Kraken', epithet: 'Wraps a tentacle round every data point, noise included.' },
  ]),
  causal: roster([
    { id: 'confounder', name: 'The Confounder', epithet: 'Stands behind two things and makes them move together.' },
    { id: 'mediator-mimic', name: 'Mediator Mimic', epithet: 'Sits on the causal path and begs to be controlled for.' },
    { id: 'collider-golem', name: 'Collider Golem', epithet: 'Built from selected samples. Condition on it and it comes alive.' },
    { id: 'simpsons-chimera', name: "Simpson's Chimera", epithet: 'Every group says one thing, the whole says the opposite.' },
  ]),
};
export const ROSTER = ISLAND_IDS.flatMap(i => ROSTERS[i].map(m => ({ ...m, island: i })));
const islandOf = i => (ROSTERS[i] ? i : ISLAND_IDS[0]);
// The single roster of earlier versions, for moving an old save across.
const OLD = ['noise-gremlin', 'outlier', 'base-rate-basilisk', 'forking-paths-hydra', 'overfit-kraken', 'confounder', 'collider-golem', 'simpsons-chimera'];

// Date arithmetic on 'YYYY-MM-DD' strings, independent of the time zone.
export const addDays = (iso, n) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export function monsterAt(island, index) {
  const list = ROSTERS[islandOf(island)];
  const lap = Math.floor(index / list.length);
  const m = list[index % list.length];
  return { ...m, island: islandOf(island), lap, required: Math.round(m.riddles * (1 + TUNING.lapGrowth * lap)) };
}
const VISITS = 2;
const explored = (f, required) => f.visits.length >= VISITS || f.legacyCredit >= required;
const newField = () => ({attempt:0, last:null, run:0});
const freshFoes = () => Object.fromEntries(ISLAND_IDS.map(i => [i, { monster: 0, solved: 0, defeated: 0, visits: [], legacyCredit: 0, field:newField() }]));

export function fresh(today) {
  return {
    since: today, settled: addDays(today, -1), engaged: false,
    foes: freshFoes(),
    hearts: TUNING.hearts, shields: 0, shieldDays: 0, combo: 0, absent: false,
    curse: null, report: null,
    day: { date: today, dealt: 0, paid: {} },
    paid: {},
    total: 0, defeated: 0,
  };
}

// Fill in anything missing from a stored battle (older saves, hand edits).
export function normalise(b, today) {
  const f = fresh(today);
  if (!b || typeof b !== 'object') return f;
  const out = { ...f, ...b };
  out.day = b.day && typeof b.day === 'object' ? { ...f.day, ...b.day, paid: { ...(b.day.paid || {}) } } : f.day;
  out.paid = b.paid && typeof b.paid === 'object' ? b.paid : {};
  const foes = freshFoes();
  const stored = { ...b.foes };
  if (!b.foes && Number.isInteger(b.monster)) {
    const lap = Math.floor(b.monster / OLD.length), id = OLD[b.monster % OLD.length];
    const m = ROSTER.find(x => x.id === id);
    const index = lap * ROSTERS[m.island].length + ROSTERS[m.island].findIndex(x => x.id === id);
    stored[m.island] = { monster: index, hp: b.hp };
  }
  for (const i of ISLAND_IDS) {
    const old = stored[i];
    if (!old) continue;
    const f = foes[i];
    f.monster = Number.isSafeInteger(old.monster) && old.monster >= 0 ? old.monster : 0;
    f.defeated = old.defeated ?? 0;
    const id = monsterAt(i, f.monster).id;
    if (old.puzzle?.position === f.monster && validBoard(id, old.puzzle.values)) {
      f.puzzle = { position:f.monster, values:[...old.puzzle.values] };
    }
    const field=old.field;
    if (Number.isSafeInteger(field?.attempt) && field.attempt>0 &&
        typeof field.last==='string' && Number.isSafeInteger(field.run) && field.run>0) {
      f.field={attempt:field.attempt,last:field.last,run:field.run};
    }
    if (Number.isSafeInteger(old.solved)) {
      f.solved = Math.max(0, old.solved);
      // Previously banked full doors stay open. New solves cannot add to this credit.
      if (Array.isArray(old.visits)) {
        f.visits = [...new Set(old.visits.filter(v => typeof v === 'string' && v))].slice(0, VISITS);
        if (Number.isSafeInteger(old.legacyCredit)) f.legacyCredit = Math.max(0, Math.min(old.legacyCredit, f.solved));
      } else f.legacyCredit = f.solved;
      continue;
    }
    // Preserve the fraction completed on old saves, including banked duels.
    let remaining = Number.isSafeInteger(old.overflow) ? Math.max(0, old.overflow) : 0;
    for (let index = f.monster; ; index++) {
      const m = monsterAt(i, index);
      const full = Math.round(LEGACY_HP[index % LEGACY_HP.length] * (1 + TUNING.lapGrowth * m.lap));
      if (index === f.monster) remaining += old.pending ? full : old.hp > 0 ? Math.max(0, full-old.hp) : 0;
      if (remaining < full) {
        f.solved += Math.min(m.required-1, Math.round(m.required * remaining / full));
        break;
      }
      f.solved += m.required;
      remaining -= full;
    }
    f.legacyCredit = f.solved;
  }
  out.foes = foes;
  delete out.monster;
  delete out.hp;
  return out;
}

export function multiplier(b) {
  const combo = Math.min(TUNING.comboMax, 1 + TUNING.comboStep * b.combo);
  return combo * (b.curse ? TUNING.curseFactor : 1);
}

function mergeReport(old, r) {
  if (!old) return r;
  return {
    from: old.from < r.from ? old.from : r.from, to: r.to,
    shieldsUsed: old.shieldsUsed + r.shieldsUsed, shieldsEarned: old.shieldsEarned + r.shieldsEarned,
    hit: old.hit || r.hit, healed: old.healed || r.healed,
    comboLost: Math.max(old.comboLost, r.comboLost), hearts: r.hearts, cursed: old.cursed || r.cursed,
  };
}

// Judge every day after the last settled one, up to yesterday. `days` is the
// map of active days ({ 'YYYY-MM-DD': 1 }). Returns what happened, or null when
// there was nothing to judge (including a clock that has gone backwards).
// A report worth showing (a shield used or a hit) is also kept in b.report
// until dismissed.
export function settle(b, days, today) {
  const yesterday = addDays(today, -1);
  if (yesterday <= b.settled) return null;
  let d = addDays(b.settled, 1);
  const floor = addDays(today, -TUNING.maxWalk);
  if (d < floor) d = floor;
  const r = { from: d, to: yesterday, active: 0, missed: 0, shieldsUsed: 0, shieldsEarned: 0, hit: false, healed: false, comboLost: 0, hearts: b.hearts, cursed: false };
  for (; d <= yesterday; d = addDays(d, 1)) {
    if (days[d]) {
      r.active++;
      b.engaged = true;
      b.absent = false;
      b.combo++;
      if (++b.shieldDays >= TUNING.shieldEvery) {
        b.shieldDays = 0;
        if (b.shields < TUNING.shieldMax) { b.shields++; r.shieldsEarned++; }
      }
      continue;
    }
    r.missed++;
    if (!b.engaged || b.absent) continue;
    if (b.shields > 0) { b.shields--; r.shieldsUsed++; continue; }
    // One hit for the whole absence, however long it runs.
    r.hit = true;
    r.comboLost = Math.max(r.comboLost, b.combo);
    b.combo = 0;
    b.absent = true;
    b.hearts--;
    if (!b.curse) { b.curse = { since: today, options: null }; r.cursed = true; }
    if (b.hearts <= 0) {
      b.hearts = TUNING.hearts;
      r.healed = true;
    }
  }
  b.settled = yesterday;
  r.hearts = b.hearts;
  if (r.shieldsUsed || r.hit) b.report = mergeReport(b.report, r);
  return r;
}

function rollDay(b, today) {
  if (b.day?.date !== today) b.day = { date: today, dealt: 0, paid: {} };
}

// Only interactions on the island count. Resuming a question never records a visit.
export function visit(b, island, place) {
  const f = b.foes[island];
  if (!f || !place || f.visits.includes(place) || explored(f, monsterAt(island, f.monster).required)) return false;
  f.visits.push(place);
  return true;
}

// Consume the exact outstanding prompt once, including on a miss. Only
// another keeper can break a run. Reopening the dialog does not reset it.
export function attemptField(b, island, position, attempt, keeper, right) {
  const f=b.foes[island];
  if (!f || !keeper || f.monster!==position || attempt!==f.field.attempt ||
      needsChange(f,keeper) || f.solved>=monsterAt(island,position).required) return false;
  f.field={attempt:attempt+1,last:keeper,run:f.field.last===keeper?f.field.run+1:1};
  if (right) f.solved++;
  return true;
}

// Score bonuses and combos never change the number of riddles solved.
export function strike(b, base, today, key = null, island = ISLAND_IDS[0], solved = true) {
  island = islandOf(island);
  const f = b.foes[island];
  rollDay(b, today);
  if (key) {
    if (b.day.paid[key]) return null;
    b.day.paid[key] = 1;
  }
  const dealt = Math.max(1, Math.round(base * multiplier(b)));
  const m = monsterAt(island, f.monster);
  if (solved) f.solved++;
  b.day.dealt += dealt;
  b.total += dealt;
  return { dealt, island, target: m.name, targetId: m.id, defeated: [], monster: m.name, monsterId: m.id,
    solved, opened: solved && f.solved === m.required && explored(f, m.required) };
}

// Only the current open hall can own this island's board, including on later laps.
export function setPuzzle(b, island, position, values) {
  const f = b.foes[island];
  if (!f || f.monster !== position) return false;
  const { id, required } = monsterAt(island, position);
  if (f.solved < required || !explored(f, required) || !validBoard(id, values)) return false;
  f.puzzle = {position, values:[...values]};
  return true;
}

export function completePuzzle(b, island, position) {
  const f = b.foes[island];
  if (f?.puzzle?.position !== position || !puzzles[monsterAt(island,position).id].solved(f.puzzle.values)) return false;
  return defeat(b, island, position);
}

// Extra answers carry forward, but each boss still requires its own final.
export function defeat(b, island, index) {
  const f = b.foes[island];
  if (!f || f.monster !== index) return false;
  const { required } = monsterAt(island, index);
  if (f.solved < required || !explored(f, required)) return false;
  delete f.puzzle;
  f.visits = [];
  f.field = newField();
  f.legacyCredit = Math.max(0, f.legacyCredit - required);
  f.solved -= required;
  f.monster++;
  f.defeated++;
  b.defeated++;
  b.hearts = Math.min(TUNING.hearts, b.hearts + 1);
  return true;
}

// A lesson step pays once, however often the lesson is resumed or stepped back
// through. Returns true the first time.
export function payLessonStep(b, lessonId, stepId) {
  const paid = (b.paid[lessonId] ||= []);
  if (paid.includes(stepId)) return false;
  paid.push(stepId);
  return true;
}
export function lessonDone(b, lessonId) { delete b.paid[lessonId]; }

// The weakest finished lessons: lowest best first-try score, then lowest mean
// review box, then most overdue items, then longest since last run.
// lessons: state.lessons; review: state.review ('lesson#step' -> { box, due }).
export function weakest(lessons, review, today, n = TUNING.curseOptions, eligible = () => true) {
  const items = {};
  for (const [key, v] of Object.entries(review)) {
    const id = key.slice(0, key.indexOf('#'));
    (items[id] ||= []).push(v);
  }
  const rows = Object.entries(lessons)
    .filter(([id, l]) => l?.done && eligible(id))
    .map(([id, l]) => {
      const its = items[id] || [];
      const box = its.length ? its.reduce((s, v) => s + (v.box || 0), 0) / its.length : Infinity;
      const overdue = its.filter(v => v.due && v.due <= today).length;
      return { id, best: l.best ?? 1, box, overdue, last: l.lastAt || l.completedAt || '' };
    });
  rows.sort((a, b) => a.best - b.best || a.box - b.box || b.overdue - a.overdue || (a.last < b.last ? -1 : a.last > b.last ? 1 : 0) || (a.id < b.id ? -1 : 1));
  return rows.slice(0, n).map(r => r.id);
}

// Keep the curse's offered lessons valid. `ids` is a fresh weakest() list,
// already limited to lessons that can be opened. Returns the offered ids, or
// null when the curse has been dropped because nothing can be redone.
export function ensureCurseOptions(b, ids, eligible = () => true) {
  if (!b.curse) return null;
  const still = (b.curse.options || []).filter(eligible);
  b.curse.options = still.length ? still : ids.slice(0, TUNING.curseOptions);
  if (!b.curse.options.length) { b.curse = null; return null; }
  return b.curse.options;
}

// Finishing any offered lesson lifts the curse. Returns true if it did.
export function completeForCurse(b, lessonId) {
  if (!b.curse?.options?.includes(lessonId)) return false;
  b.curse = null;
  return true;
}

// The fight as seen from one island.
export function view(b, today, island = ISLAND_IDS[0]) {
  island = islandOf(island);
  const f = b.foes[island], m = monsterAt(island, f.monster);
  return {
    island, monster: m.name, monsterId: m.id, epithet: m.epithet, lap: m.lap, index: f.monster % ROSTERS[island].length, round: m.lap,
    rosterSize: ROSTERS[island].length,
    hall: HALLS[island][f.monster % ROSTERS[island].length][1], solved: Math.min(f.solved, m.required), required: m.required, position: f.monster,
    puzzle:f.puzzle ? [...f.puzzle.values] : null,
    field: {...f.field}, visits: [...f.visits], visitsRequired: VISITS, pending: f.solved >= m.required && explored(f, m.required),
    hearts: b.hearts, maxHearts: TUNING.hearts,
    shields: b.shields, maxShields: TUNING.shieldMax, shieldDays: b.shieldDays, shieldEvery: TUNING.shieldEvery,
    combo: b.combo, multiplier: multiplier(b),
    dealtToday: b.day?.date === today ? b.day.dealt : 0,
    curse: b.curse ? { since: b.curse.since, options: b.curse.options || [] } : null,
    report: b.report, total: b.total, defeated: b.defeated,
  };
}
