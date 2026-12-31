import { validBoard, puzzles } from './puzzles.js';
import { needsChange } from './territories.js';
import { bossArea, commissionTerritory } from './clearance.js';
export { commissionTerritory };
// First victories require every local keeper and every field-only post.
// Later laps use the riddle quota. Both require two distinct visits.
// Calendar gaps are neutral. Old save fields remain readable.
export const TUNING = {
  hearts: 3,
  shieldEvery: 4,        // active days per shield
  shieldMax: 2,
  comboStep: 0.1,        // score multiplier gained per active day
  comboMax: 2,
  lapGrowth: 0.5,        // extra riddles per loop of the roster, as a share of the base
  lessonAnswer: 10,      // graded lesson step solved without reveal
  lessonFirstDone: 30,   // finishing a lesson for the first time
  reviewBase: 10,        // times (1 + Leitner box before the answer)
  recallFlat: 10,        // self-rated recall in review, whatever the rating
  checkpointAnswer: 10,
  caseSolved: 50,        // investigation calculated unaided
  trialAnswer: 10,
  assist: { common: 5, rare: 10, legendary: 15 },
};

// Each island (track) has its own monsters and its own fight. Hearts, shields,
// the study bonus is shared; a right answer counts towards the door on the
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
    { id: 'divergence-djinn', name: 'Divergence Djinn', epithet: 'Counts every echo in the cistern as a fresh voice.' },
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
export function creditCommission(b, island, id) {
  const index = commissionTerritory(island, id);
  if (index < 0 || !b.foes[island] || index < b.foes[island].monster) return false;
  const list = (b.commissions[island + '/' + index] ||= []);
  if (list.includes(id)) return false;
  list.push(id);
  return true;
}
function qualifies(b, island, required) {
  const f = b.foes[island], area = bossArea(island, f.monster);
  if (!area) return f.solved >= required;
  const filed = b.commissions[island + '/' + f.monster] || [];
  return area.lessons.every(id => filed.includes(id)) &&
    area.posts.every(p => f.field.cleared.includes(p.id));
}

const explored = (f, required) => f.visits.length >= VISITS || f.legacyCredit >= required;
const newField = () => ({attempt:0, last:null, run:0, cleared:[]});
const freshFoes = () => Object.fromEntries(ISLAND_IDS.map(i => [i, { monster: 0, solved: 0, carried: 0, defeated: 0, visits: [], legacyCredit: 0, field:newField() }]));

export function fresh(today) {
  return {
    since: today, settled: addDays(today, -1), engaged: false,
    foes: freshFoes(), commissions: {},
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
  const out = { ...f, ...b, commissions: {}, curse: null, report: null, absent: false, hearts: TUNING.hearts };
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
      const area = bossArea(i, f.monster);
      const cleared = area && Array.isArray(field.cleared)
        ? area.posts.filter(p => field.cleared.includes(p.id)).map(p => p.id) : [];
      f.field={attempt:field.attempt,last:field.last,run:field.run,cleared};
    }
    if (Number.isSafeInteger(old.solved)) {
      f.solved = Math.max(0, old.solved);
      // Older voyages kept only a total. Don't guess when those answers were earned.
      if (Number.isSafeInteger(old.carried)) f.carried = Math.max(0, Math.min(old.carried, f.solved));
      // Older full counters keep their visit credit. New solves cannot add to it.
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
  for (const [key, ids] of Object.entries(b.commissions || {})) {
    if (Array.isArray(ids)) for (const id of ids) creditCommission(out, key.split('/')[0], id);
  }
  delete out.monster;
  delete out.hp;
  return out;
}

export function multiplier(b) {
  return Math.min(TUNING.comboMax, 1 + TUNING.comboStep * b.combo);
}

// Award each study day once. No elapsed time can take away progress,
// points, charges, shields or access to a commission.
export function settle(b, days, today) {
  const yesterday = addDays(today, -1);
  if (yesterday <= b.settled) return null;
  let active = 0;
  for (const date of Object.keys(days)) {
    if (date > b.settled && date <= yesterday && days[date]) active++;
  }
  b.combo += active;
  b.engaged ||= active > 0;
  b.settled = yesterday;
  return {active, hit: false};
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
// another desk or speaking tube can break a run. Reopening the dialog does not reset it.
export function attemptField(b, island, position, attempt, keeper, right) {
  const f=b.foes[island];
  if (!f || !keeper || f.monster!==position || attempt!==f.field.attempt ||
      needsChange(f,keeper)) return false;
  const area = bossArea(island, position % ROSTERS[island].length);
  const post = area.posts.some(p => p.id === keeper);
  if (!post && !area.lessons.includes(keeper)) return false;
  const required = monsterAt(island,position).required;
  // A full counter must never strand a post or prevent a change of desk.
  if (f.solved >= required && (position >= ROSTERS[island].length ||
      area.posts.every(p => f.field.cleared.includes(p.id)))) return false;
  f.field={...f.field,attempt:attempt+1,last:keeper,run:f.field.last===keeper?f.field.run+1:1};
  if (right) {
    if (post && position < ROSTERS[island].length && !f.field.cleared.includes(keeper))
      f.field.cleared.push(keeper);
    f.solved++;
  }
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
    solved, opened: m.lap > 0 && solved && f.solved === m.required && explored(f, m.required) };
}

// Only the current open hall can own this island's board, including on later laps.
export function setPuzzle(b, island, position, values) {
  const f = b.foes[island];
  if (!f || f.monster !== position) return false;
  const { id, required } = monsterAt(island, position);
  if (!qualifies(b, island, required) || !explored(f, required) || !validBoard(id, values)) return false;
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
  if (!qualifies(b, island, required) || !explored(f, required)) return false;
  delete f.puzzle;
  f.visits = [];
  f.field = newField();
  f.legacyCredit = Math.max(0, f.legacyCredit - required);
  f.solved = Math.max(0, f.solved - required);
  f.carried = f.solved;
  delete b.commissions[island + '/' + index];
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
export function weakest(lessons, review, today, n = 3, eligible = () => true) {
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

// The fight as seen from one island.
export function view(b, today, island = ISLAND_IDS[0]) {
  island = islandOf(island);
  const f = b.foes[island], m = monsterAt(island, f.monster);
  const area = bossArea(island, f.monster);
  const ids = b.commissions[island + '/' + f.monster] || [];
  const posts = area?.posts || [];
  const missingPosts = posts.filter(p => !f.field.cleared.includes(p.id));
  const readyForVisits = qualifies(b, island, m.required);
  return {
    island, monster: m.name, monsterId: m.id, epithet: m.epithet, lap: m.lap, index: f.monster % ROSTERS[island].length, round: m.lap,
    rosterSize: ROSTERS[island].length,
    hall: HALLS[island][f.monster % ROSTERS[island].length][1], solved: Math.min(f.solved, m.required), required: m.required, position: f.monster,
    carried:Math.min(f.carried, m.required), puzzle:f.puzzle ? [...f.puzzle.values] : null,
    field: {...f.field,cleared:[...f.field.cleared]}, visits: [...f.visits], visitsRequired: VISITS,
    commissions: ids.length, commissionsRequired: area?.lessons.length || 0,
    commissionIds: [...ids], postsRequired:posts.length, missingPosts,
    fieldAvailable: !readyForVisits && (f.solved < m.required || missingPosts.length > 0),
    readyForVisits, pending: readyForVisits && explored(f, m.required),
    hearts: b.hearts, maxHearts: TUNING.hearts,
    shields: b.shields, maxShields: TUNING.shieldMax, shieldDays: b.shieldDays, shieldEvery: TUNING.shieldEvery,
    combo: b.combo, multiplier: multiplier(b),
    dealtToday: b.day?.date === today ? b.day.dealt : 0,
    curse: b.curse ? { since: b.curse.since, options: b.curse.options || [] } : null,
    report: b.report, total: b.total, defeated: b.defeated,
  };
}
