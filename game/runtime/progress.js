// Learner progress, stored on disk in the app and in IndexedDB on the web.
//
// Review is a Leitner scheme with expanding gaps: an item answered right on the
// first try moves up one box, a miss moves it down two and brings it back
// tomorrow, and a miss the learner was certain about goes back to the start
// (high-confidence errors are the ones worth correcting soonest).
// Progress is reported as mastery, not points: a lesson is "learned" when most
// of it was right first time and "mastered" when its questions have survived
// about a week of spaced review.
//
// The game layer (under `game`: the monster fight, ink and companions, trial
// records for the problem bank, and where Octopi stands in the world) sits on
// top. It is fed by the same answers but never changes lessons, mastery or the
// review schedule, and trial answers never enter review. Its rules live in
// game/lib/. This is the game's own copy of app/runtime/progress.js; it is
// kept separate from the study app in both editions.

import { browserSaves, readVoyage, writeVoyage, saveFlag } from './saves.js';
import { saveBase } from '../lib/snapshots.js';
import { stepKey, REVIEWABLE } from '../../app/runtime/steps.js';
import * as B from '../lib/battle.js';
import * as Gc from '../lib/gacha.js';
import { byId as companion } from '../lib/companions.js';
import * as Pb from '../lib/problems.js';
import { findLesson, tracks as courseTracks, unitKey } from '../../content/course.js';
import * as Gate from '../lib/gates.js';
import { campaign, guardianStatus, guardianDirections } from '../lib/concordance.js';

// The island (track) a lesson belongs to, from a lesson id or a 'lesson#step' key.
export const islandOf = idOrKey => findLesson(String(idOrKey).split('#')[0])?.track || B.ISLAND_IDS[0];

export const INTERVALS = [1, 3, 7, 16, 35, 90];   // days until the next review, by box
export const MASTERED_BOX = 3;                    // answered right at 1, 3 and 7 days
export const LEARNED_SCORE = 0.8;
export const WEEK_GOAL = 4;                       // active days out of the last seven

const EMPTY = () => ({ version: 2, lessons: {}, review: {}, days: {}, misconceptions: {}, calibration: {}, checkpoints: {}, cases: {}, game: null });
let state = EMPTY();
let saveTimer = null;
let readOnly = false;
let loaded = false;      // false when the saved file could not be read: then nothing is saved on its own

export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (iso, n) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + n); return today(d); };
export const keyOf = (lessonId, stepId) => `${lessonId}#${stepId}`;
export const splitKey = key => { const i = key.indexOf('#'); return [key.slice(0, i), key.slice(i + 1)]; };

// Version 1 keyed review items by step position and counted points. The done
// flags carry over; review items are rebuilt from the lessons (see `requeue`).
function migrate(p) {
  if (p.version === 2) {
    const out = { ...EMPTY(), ...p };
    // Two review items moved when survival analysis became its own lesson.
    for (const sid of ['censored-mean-wait', 'relapse-censoring']) {
      const old = keyOf('m34-multinomial-survival', sid);
      const current = keyOf('m54-censored-survival', sid);
      if (out.review[old]) {
        out.review[current] ??= out.review[old];
        delete out.review[old];
      }
    }
    return out;
  }
  const out = EMPTY();
  for (const [id, l] of Object.entries(p.lessons || {})) out.lessons[id] = { ...l };
  for (const d of Object.keys(p.days || {})) out.days[d] = 1;
  // Even an autosave while lessons are loading must retain the migration work.
  out.reviewMigration = Object.keys(out.lessons);
  return out;
}

export let slot = '1';
export let savedAt = 0;
let writer, base, notify, conflict, changed, sent, saved, pending, failures, attempt;

export async function initProgress({ slot: selectedSlot = '1', ephemeral = false, onSaveError = () => {} } = {}) {
  slot = selectedSlot;
  clearTimeout(saveTimer);
  saveTimer = null;
  changed = sent = saved = failures = 0;
  pending = attempt = null;
  conflict = false;
  notify = onSaveError;
  writer = crypto.randomUUID();
  state = EMPTY();
  readOnly = ephemeral;
  loaded = ephemeral;
  if (!ephemeral) {
    try {
      const p = await readVoyage(slot);
      if (!p || typeof p !== 'object' || Array.isArray(p)) throw new Error('Invalid save');
      savedAt = p._save?.time || 0;
      base = saveBase(p);
      state = migrate(p);
      loaded = true;
    } catch {
      notify(browserSaves ? 'Could not load this voyage. Allow site storage and retry. Your saves have been left alone.'
        : 'Could not load your save. Reopen the game to retry. Your files have been left alone.');
      return null;
    }
  }
  state.game = normaliseGame(state.game);
  // Recover every local record, including ones omitted by older two-record
  // counters. Rebuilding the list pays no points or ink.
  for (const [id, l] of Object.entries(state.lessons)) {
    if (l?.done) B.creditCommission(game().battle, islandOf(id), id);
  }
  if (settleGame() && loaded) save();
  return state;
}

function save() {
  if (!loaded || readOnly || conflict) return;
  changed++;
  // Coalesce movement while a write is underway. The acknowledgement
  // schedules the next snapshot if the player moved again.
  if (!pending) scheduleSave(150);
}

function scheduleSave(delay) {
  saveTimer ??= setTimeout(() => flushProgress(true), delay);
}

// A manual save also checks disk access when the last autosave was clean.
export async function saveNow() {
  if (!loaded || readOnly || conflict) return false;
  if (changed === saved) changed++;
  if (pending && changed === sent) attempt.automatic = false;
  return flushProgress();
}

export function flushProgress(automatic = false, leaving = false) {
  clearTimeout(saveTimer);
  saveTimer = null;
  if (!loaded || readOnly || conflict) return Promise.resolve(false);
  // A foreground request may be cancelled during navigation. Supersede it
  // once with a keepalive snapshot, even if both page events fire.
  if (leaving && pending && !attempt.leaving && changed === sent) changed++;
  if (changed <= sent) return pending || Promise.resolve(true);
  sent = changed;
  attempt = { automatic: automatic === true, leaving };
  pending = writeSnapshot(writer, sent, attempt);
  return pending;
}

async function writeSnapshot(session, seq, request) {
  let res;
  try {
    const snapshot = { ...state, _save: { writer:session, seq, time:Date.now() } };
    res = await writeVoyage(slot, snapshot, base, {
      leaving: request.leaving || globalThis.document?.hidden === true,
    });
    await res.text?.();
  } catch {
    // Also yield if fetch threw synchronously before pending was assigned.
    await Promise.resolve();
  }
  if (session !== writer) return false;
  if (request !== attempt) return pending ?? (saved >= seq);
  pending = null;
  if (res?.status === 409) {
    conflict = true;
    notify('Another window changed your save. Progress here is unsaved. Reopen the game to load the latest save.');
    return false;
  }
  if (!res || res.ok === false) {
    sent = saved;
    failures++;
    if (!request.automatic || failures > 1) {
      const reason = browserSaves ? 'Could not save in this browser. Check site storage and available space.' : res ? `Save failed (HTTP ${res.status}).` : 'Cannot reach the game server.';
      notify(reason + ' Progress is unsaved. Keep the game open while it retries.');
    }
    scheduleSave(failures === 1 ? 350 : 2000);
    return false;
  }
  savedAt = Date.now();
  saved = seq;
  failures = 0;
  notify('');
  if (changed > saved) scheduleSave(150);
  return true;
}

export const progress = () => state;
export const lessonState = id => state.lessons[id] || {};
export const isDone = id => Boolean(state.lessons[id]?.done);
export const quests = () => (game().quests ||= {});
export const saveQuests = () => save();
// A companion can still contribute to a fight. Only unaided answers are
// evidence for retention, checkpoint access and independent investigations.
export const independent = result => Boolean(result.firstTry && !result.assist && !result.revealed);
const touch = () => { state.days[today()] = 1; };

// ---- game ------------------------------------------------------------------
const T = B.TUNING;
let listener = null;
// One listener for game events.
export const onGame = fn => { listener = fn; };
const emit = ev => { try { listener?.(ev); } catch (err) { console.error(err); } };

function normaliseGame(g) {
  if (!g || typeof g !== 'object') return null;
  return { trials: {}, world: null, ...g, battle: B.normalise(g.battle, today()), gacha: Gc.normalise(g.gacha) };
}
function game() {
  if (!state.game?.battle) state.game = { battle: B.fresh(today()), gacha: Gc.fresh(), trials: {}, world: null };
  return state.game;
}

function settleGame() {
  return B.settle(game().battle, state.days, today());
}
export function settle() {
  const r = settleGame();
  if (r && loaded) save();
  return r;
}

// Damage and ink for one paying answer. `assist` ({ companion, tier }) comes
// from the player when a companion's useful hint led to this answer.
function fight(source, island, base, ink, key = null, assist = null, solved = true) {
  const g = game();
  settleGame();
  const helper = assist && assist.tier && assist.tier !== 'joke' && g.gacha.owned[assist.companion] ? companion(assist.companion) : null;
  const bonus = helper ? T.assist[helper.rarity] || 0 : 0;
  const ev = B.strike(g.battle, base + bonus, today(), key, island, solved);
  if (!ev) return null;
  ev.ink = Gc.earn(g.gacha, ink);
  Object.assign(ev, { type: 'strike', source, assist: helper ? { companion: helper.id, name: helper.short, rarity: helper.rarity, bonus } : null });
  emit(ev);
  return ev;
}

// The fight as seen from one island (default: the island of the next lesson,
// as the caller knows it; without one, the first island).
export const gameView = (island = B.ISLAND_IDS[0]) => {
  const { battle, gacha } = game();
  return {
    ...B.view(battle, today(), island), islands: B.ISLAND_IDS.map(i => B.view(battle, today(), i)),
    ink: gacha.ink, earned: gacha.earned, starter: gacha.starter, pulls: gacha.pulls,
    sinceLegendary: gacha.sinceLegendary, protection: { ...gacha.protection }, fullyUpgraded: Gc.fullyUpgraded(gacha),
    cost: Gc.GACHA.cost, owned: { ...gacha.owned }, party: [...gacha.party],
  };
};

export function pullCompanion(rng = { uniform: Math.random, int: n => Math.floor(Math.random() * n) }) {
  const r = Gc.pull(game().gacha, rng);
  if (r) { save(); flushProgress(); }
  return r;
}
export function setParty(ids) { const out = Gc.setParty(game().gacha, ids); save(); return out; }
export const chargesLeft = id => Gc.chargesLeft(game().gacha, id, today());
export const maxCharges = id => Gc.maxCharges(game().gacha, id);
// Use one of a companion's charges for today. False when none is left.
export function spendHint(id) {
  const ok = Gc.spendCharge(game().gacha, id, today());
  if (ok) save();
  return ok;
}

// Keep the full set of required outcomes across Leave, reload, Back and a
// change in prerequisite strength. Never store drafts, responses or widget data.
export function beginCommission(lesson, skip = new Set()) {
  const l = state.lessons[lesson.id] ||= {};
  const keys = lesson.steps.map(stepKey);
  const old = l.run;
  const continued = Array.isArray(old?.keys) && keys.length === old.keys.length &&
    keys.every((key, i) => old.keys[i] === key);
  if (!continued) l.run = {
    keys, skipped: keys.filter((_, i) => skip.has(i)),
    required: keys.filter((_, i) => !skip.has(i) && REVIEWABLE.has(lesson.steps[i].kind)),
    results: {}, attempts: {},
  };
  const run = l.run;
  const included = keys.map((key,i) => run.skipped.includes(key) ? -1 : i).filter(i => i >= 0);
  // Pre-update saves only knew the current index. Back up to the first
  // missing assessment, so a recap-only visit cannot award a perfect score.
  const cursor = included.find(i => i >= (l.step || 0)) ?? included[0];
  const missing = included.find(i => i < cursor && run.required.includes(keys[i]) && !run.results[keys[i]]);
  l.step = missing ?? cursor;
  save();
  return { included, startAt: l.step, run };
}

// A mixed assessment can contain several lessons with the same step IDs.
// Use the full item key. Trials and scheduled reviews advance per answer.
// Cases and checkpoints keep the original marks until the whole set closes.
export function assessmentRun(scope, retainMarks = false) {
  const prior = game().assessments?.[scope];
  const run = prior || {attempts:{}, results:{}};
  function persist() {
    const g = game();
    if (Object.keys(run.attempts).length || Object.keys(run.results).length)
      (g.assessments ||= {})[scope] = run;
    else if (g.assessments) delete g.assessments[scope];
    save();
  }
  return {
    run,
    onAttempt(key, {tries, confidence, missed, assist, asked, hintsShown}) {
      if (run.results[key]) return;
      run.attempts[key] = {tries, confidence, missed, assist, asked, hintsShown};
      persist();
    },
    answer(key, r) {
      if (!r.graded || run.results[key]) return;
      delete run.attempts[key];
      if (retainMarks) {
        const {id, kind, graded, firstTry, assist, revealed} = r;
        run.results[key] = {id, kind, graded, firstTry, assist, revealed, answeredOn:today()};
      }
      persist();
    },
    finish() {
      if (game().assessments?.[scope] === run) {
        delete game().assessments[scope];
        save();
      }
    },
  };
}

// Keep a checkpoint's original draw until it closes. Finishing another
// commission between visits must not remove a miss or change the denominator.
export function checkpointKeys(district, sample, eligible) {
  const scope = 'checkpoint/' + district;
  const run = assessmentRun(scope, true).run;
  const known = new Set([...Object.keys(run.results), ...Object.keys(run.attempts)]);
  const pool = new Set(eligible);
  if (!sample.length || [...known].some(key => !pool.has(key))) return null;
  if (run.keys !== undefined) {
    const keys = run.keys;
    if (!Array.isArray(keys) || !keys.length || new Set(keys).size !== keys.length ||
        keys.some(key => !pool.has(key)) || [...known].some(key => !keys.includes(key))) return null;
    // A previous draw shorter than today's must include the complete pools
    // of at least two lessons. A truncated assessment cannot count as one.
    const lessons = new Set(keys.map(key => splitKey(key)[0]));
    if (lessons.size < 2 || (keys.length < sample.length &&
        eligible.some(key => lessons.has(splitKey(key)[0]) && !keys.includes(key)))) return null;
    return keys;
  }
  // Earlier versions stored marks but no draw. Retain every touched item
  // and fill the remaining places in the current deterministic sample order.
  const missing = [...known].filter(key => !sample.includes(key));
  const keys = [...sample];
  for (let i = keys.length - 1; i >= 0 && missing.length; i--) {
    if (!known.has(keys[i])) keys[i] = missing.pop();
  }
  run.keys = [...keys, ...missing];
  (game().assessments ||= {})[scope] = run;
  save();
  return run.keys;
}

export function saveAttempt(id, key, trace) {
  const run = lessonState(id).run;
  if (!run || run.results[key] || !run.required.includes(key)) return;
  const {tries, confidence, missed, assist, asked, hintsShown} = trace;
  run.attempts[key] = {tries, confidence, missed, assist, asked, hintsShown};
  save();
}

export function lessonAnswer(id, r) {
  const run = lessonState(id).run;
  if (run?.results[r.id]) return null;
  if (run && r.reviewable) {
    const {id: key, kind, graded, reviewable, firstTry, confidence, misconceptions, rating, assist, revealed} = r;
    run.results[key] = {id: key, kind, graded, reviewable, firstTry, confidence, misconceptions, rating, assist, revealed};
    delete run.attempts[key];
  }
  settleGame();
  touch();
  let ev = null;
  // A correction earns the same ink and points once. A reveal earns none.
  // Only an independent first attempt can advance the riddle counter.
  if (r.graded && !r.revealed && r.id && !isDone(id) && B.payLessonStep(game().battle, id, r.id))
    ev = fight('lesson', islandOf(id), T.lessonAnswer, 1, null, r.assist, independent(r));
  save();
  return ev;
}

// ---- the world: where Octopi stands ({ island, x, y }) --------------------------------
export function fieldAnswer(v, keeper, right) {
  const { battle, gacha } = game();
  const foe = battle.foes[v.island];
  const cleared = foe?.field?.cleared.length;
  if (!B.attemptField(battle,v.island,v.position,v.field.attempt,keeper,right)) return false;
  // Only a first correct answer at a first-lap speaking tube adds a clearance.
  if (foe.field.cleared.length > cleared) Gc.earn(gacha, Gc.INK_REWARDS.post);
  settleGame();
  touch();
  save();
  return true;
}

export function visitBossPlace(island, place, territory) {
  if (B.view(game().battle,today(),island).index!==territory) return false;
  if (!B.visit(game().battle, island, place)) return false;
  save();
  return true;
}

export const worldPos = () => game().world || null;
export function setWorldPos(pos) {
  const g = game();
  if (g.world && g.world.island === pos.island && g.world.x === pos.x && g.world.y === pos.y && g.world.location === pos.location && g.world.investigation === pos.investigation) return;
  g.world = { island: pos.island, x: pos.x, y: pos.y };
  if(pos.location)g.world.location=pos.location;
  if(pos.investigation)g.world.investigation=pos.investigation;
  save();
}

// ---- the journal: what has been seen, found and tried on the islands ------------------
// Kept beside the world position. Nothing here is read by lessons, mastery,
// review, the fight or the gates: it only records exploring.
function journal() {
  const g = game(), j = g.journal && typeof g.journal === 'object' ? g.journal : {};
  g.journal = { seen: j.seen && typeof j.seen === 'object' ? j.seen : {}, found: j.found && typeof j.found === 'object' ? j.found : {}, field: j.field && typeof j.field === 'object' ? j.field : {} };
  return g.journal;
}
export const journalView = () => journal();
export function markSeen(island, roomKey) {
  const j = journal(), list = (j.seen[island] ||= []);
  if (list.includes(roomKey)) return false;
  list.push(roomKey); save();
  return true;
}
export function markFound(id) {
  const j = journal();
  if (j.found[id]) return false;
  j.found[id] = today(); save();
  return true;
}
export function recordField(id, patch) {
  const j = journal();
  j.field[id] = { ...(j.field[id] || {}), ...patch, last: today() };
  save();
  return j.field[id];
}

// ---- trials: the problem bank of a finished lesson ----------------------------------
// Trial answers never enter spaced review. A problem pays once a day.
export const trialState = lessonId => game().trials[lessonId] || {};
export const trialSeed = (lessonId, problemId) => Pb.seedFor(lessonId, problemId, trialState(lessonId)[problemId]?.n || 0);
export function trialAnswer(lessonId, problemId, r) {
  const g = game();
  touch();
  Pb.record((g.trials[lessonId] ||= {}), problemId, independent(r), today());
  const ev = independent(r) ? fight('trial', islandOf(lessonId), T.trialAnswer, 1, `trial:${lessonId}#${problemId}`, r.assist) : null;
  save();
  return ev;
}

// A checkpoint question answered right first time (misses go through recordReview).
export function checkpointAnswer(key, r) {
  touch();
  const ev = independent(r) ? fight('checkpoint', islandOf(key), T.checkpointAnswer, 1, `cp:${key}`, r.assist) : null;
  save();
  return ev;
}

export function saveResume(id, step) {
  state.lessons[id] = { ...(state.lessons[id] || {}), step };
  save();
}

// After the version change: queue the reviewable steps of every finished lesson.
// `stepsOf(id)` resolves to the lesson's step ids, to null when the lesson has
// left the course, or to undefined when it cannot be read just now (then
// nothing about it is touched).
export async function requeue(stepsOf) {
  if (!state.reviewMigration) return;
  const pendingIds = [];
  for (const id of state.reviewMigration) {
    let have;
    try { have = await stepsOf(id); } catch { have = undefined; }
    if (have === null) { delete state.lessons[id]; continue; }
    if (!state.lessons[id]?.done) continue;
    if (!have?.length) { pendingIds.push(id); continue; }
    for (const sid of have) if (!state.review[keyOf(id, sid)]) state.review[keyOf(id, sid)] = { box: 0, due: today(), n: 0 };
  }
  if (pendingIds.length) state.reviewMigration = pendingIds;
  else delete state.reviewMigration;
  save();
}

// A review item whose step no longer exists (the lesson was revised).
export function dropReview(key) { if (state.review[key]) { delete state.review[key]; save(); } }

function logAnswer(r) {
  for (const tag of r.misconceptions || []) {
    const m = state.misconceptions[tag] || { n: 0 };
    state.misconceptions[tag] = { n: m.n + 1, last: today() };
  }
  if (r.confidence && r.graded) {
    const c = state.calibration[r.confidence] || [0, 0];
    state.calibration[r.confidence] = [c[0] + (independent(r) ? 1 : 0), c[1] + 1];
  }
}

// results: [{ id, graded, reviewable, firstTry, confidence, misconceptions }]
export function completeLesson(id, results) {
  const prev = state.lessons[id] || {};
  if (prev.run) {
    const run = prev.run;
    if (run.required.some(k => !run.results[k])) return null;
    results = run.required.map(k => run.results[k]);
  }
  const graded = results.filter(r => r.graded);
  if (!graded.length) return null;
  const right = graded.filter(independent).length;
  const score = right / graded.length;
  const wasDone = Boolean(prev.done);
  state.lessons[id] = { done: true, completedAt: prev.completedAt || today(), lastAt: today(), best: Math.max(prev.best || 0, score), last: score, runs: (prev.runs || 0) + 1, step: 0 };
  let queued = 0, firstReview = null;
  for (const r of results) {
    if (r.graded) logAnswer(r);
    if (!r.reviewable || !r.id) continue;
    const key = keyOf(id, r.id);
    // First exposure: right first time comes back in three days, anything else tomorrow.
    if (!state.review[key]) {
      const box = independent(r) ? 1 : 0;
      const days = INTERVALS[box];
      state.review[key] = { box, due: addDays(today(), days), n: 0 };
      firstReview = Math.min(firstReview ?? days, days);
      queued++;
    }
  }
  touch();
  // The game: a first completion pays a bonus; a repeat pays nothing.
  const g = game();
  let bonus = null, starterInk = 0;
  if (!wasDone) {
    bonus = fight('lesson', islandOf(id), T.lessonFirstDone, 3, null, null, false);
    B.lessonDone(g.battle, id);
    starterInk = Gc.starter(g.gacha);
  }
  B.creditCommission(g.battle, islandOf(id), id);
  save();
  flushProgress();
  return { score, graded: graded.length, right, queued, firstReview, game: { repeat: wasDone, bonus, starterInk } };
}

const isDue = v => v.due <= today();

// Due items, most overdue first, then dealt round-robin across tracks so a
// session mixes topics (the learner has to recognise which idea applies).
export function dueReviews(limit = 10, { trackOf = () => '', exclude = null } = {}) {
  const due = Object.entries(state.review).filter(([k, v]) => isDue(v) && splitKey(k)[0] !== exclude).sort((a, b) => (a[1].due < b[1].due ? -1 : a[1].due > b[1].due ? 1 : a[0] < b[0] ? -1 : 1));
  const byTrack = new Map();
  for (const [key] of due) { const t = trackOf(splitKey(key)[0]); if (!byTrack.has(t)) byTrack.set(t, []); byTrack.get(t).push(key); }
  const out = [], queues = [...byTrack.values()];
  while (out.length < limit && queues.some(q => q.length)) for (const q of queues) { if (q.length && out.length < limit) out.push(q.shift()); }
  return out;
}
export const dueCount = () => Object.values(state.review).filter(isDue).length;

// Self-ratings schedule retrieval, but they cannot certify a correct answer.
export function reviewSummary(results) {
  const graded = results.filter(r => r.graded);
  const recalls = results.filter(r => r.kind === 'recall').length;
  return [
    graded.length ? `${graded.filter(independent).length} of ${graded.length} questions right unaided on the first try.` : '',
    recalls ? `${recalls} self-rated recall ${recalls === 1 ? 'prompt' : 'prompts'} reviewed separately.` : '',
  ].filter(Boolean).join(' ');
}

export function recordReview(key, r) {
  const cur = state.review[key] || { box: 0, n: 0 };
  const ok = independent(r);
  const box = ok ? Math.min(INTERVALS.length - 1, cur.box + 1) : r.confidence === 'certain' ? 0 : Math.max(0, cur.box - 2);
  state.review[key] = { box, due: addDays(today(), ok ? INTERVALS[box] : 1), n: (cur.n || 0) + 1, last: ok ? 1 : 0 };
  logAnswer(r);
  touch();
  // Longer gaps hit harder. A self-rated recall pays the same whatever the rating.
  const was = cur.box || 0;
  if (r.kind === 'recall') fight('review', islandOf(key), T.recallFlat, 1, null, null, false);
  else if (ok) fight('review', islandOf(key), T.reviewBase * (1 + was), 1 + was, null, r.assist);
  save();
  return state.review[key];
}

// 'new' | 'started' | 'practised' (finished, under 80% first time) | 'learned' | 'mastered', and whether review is due.
export function lessonStatus(id) {
  const l = state.lessons[id] || {};
  const items = Object.entries(state.review).filter(([k]) => splitKey(k)[0] === id).map(([, v]) => v);
  const due = items.filter(isDue).length;
  let status = 'new';
  if (l.done) status = items.length && items.every(v => v.box >= MASTERED_BOX) ? 'mastered' : (l.best ?? 1) >= LEARNED_SCORE ? 'learned' : 'practised';
  else if (l.step > 0) status = 'started';
  return { status, due, items: items.length, best: l.best };
}

export function weekDays() {
  let n = 0;
  const d = new Date();
  for (let i = 0; i < 7; i++) { if (state.days[today(d)]) n++; d.setDate(d.getDate() - 1); }
  return n;
}

// Share of answers right first time at each stated confidence: { guess: [right, total], ... }.
export const calibration = () => state.calibration;
export const misconceptions = () => Object.entries(state.misconceptions).sort((a, b) => b[1].n - a[1].n).map(([tag, v]) => ({ tag, ...v }));

// Use the same requirements for the island, the journal and direct links.
// Already passed guardians stay passed. Banked scores resume when eligible.
export const guardianProgress = (island, unit) => guardianStatus(game(), cpBest, isDone, island, Number(unit));
export const guardianInstructions = (island, unit) => guardianDirections(guardianProgress(island,unit));

function canChallenge(key) {
  const [island, unit] = key.split('/');
  const track = courseTracks.find(t=>t.id===island);
  return !!track?.units[unit] && unitBarrier(track, Number(unit)) < 0 && guardianProgress(island, unit).ready;
}

export function recordCheckpoint(key, right, total) {
  if (!canChallenge(key)) return;
  const prev = state.checkpoints[key] || {};
  state.checkpoints[key] = { best: Math.max(prev.best || 0, total ? right / total : 0), last: today(), runs: (prev.runs || 0) + 1 };
  touch();
  save();
}
// Passing attempts can be resumed at the final riddle without replaying
// review items. Existing passed checkpoints retain their original best.
export function bankCheckpoint(key, right, total) {
  if (!canChallenge(key)) return;
  const g = game();
  (g.finals ||= {})[key] = {right, total};
  save();
}
export const pendingCheckpoint = key => game().finals?.[key];
export function finishCheckpoint(key) {
  const result = pendingCheckpoint(key);
  if (!result || !canChallenge(key)) return;
  delete game().finals[key];
  recordCheckpoint(key, result.right, result.total);
}
export function savePuzzle(island, position, values) {
  if (!B.setPuzzle(game().battle, island, position, values)) return false;
  save();
  return true;
}
export function finishBoss(island, position) {
  const { battle, gacha } = game();
  if (!B.completePuzzle(battle, island, position)) return false;
  if (position < B.ROSTERS[island].length) Gc.earn(gacha, Gc.INK_REWARDS.boss);
  save();
  flushProgress();
  return true;
}
export const checkpointState = key => state.checkpoints[key] || null;

// Gate guardians: a district opens once every earlier checkpoint of its track
// is passed at 80%. lessonGate(id) is null for an open lesson.
// setGates(false) turns the locks off (the test tools, which play every lesson
// on an empty progress file).
const cpBest = key => state.checkpoints[key]?.best;
let gatesOn = true;
export const setGates = on => { gatesOn = Boolean(on); };
export const lessonGate = id => (gatesOn ? Gate.lessonGate(courseTracks, id, cpBest, unitKey) : null);
export const unitBarrier = (track, i) => (gatesOn ? Gate.barrier(track, i, cpBest, unitKey) : -1);
export const PASS = Gate.PASS;

// First-try accuracy over the finished prerequisites, or null when any is unfinished.
export function prereqStrength(ids = []) {
  if (!ids.length || !ids.every(isDone)) return null;
  return ids.reduce((s, id) => s + (state.lessons[id].best ?? 0), 0) / ids.length;
}

export function flagStep(lesson, step, note, checkpoint) {
  return saveFlag({lesson, step, note, checkpoint}).catch(() => {});
}


// Case attempts are separate from scheduled review. Never persist free text.
export const caseState = id => state.cases[id] || { runs: 0 };
export function recordCase(id, results) {
  const prior = caseState(id);
  const checks = results.filter(r => r.graded);
  const unaided = checks.length > 0 && checks.every(independent);
  const rating = results.find(r => r.kind === 'recall')?.rating;
  // An immediate retry is useful practice but cannot demonstrate delayed application.
  const date = today();
  const due = prior.due || addDays(date, 7);
  const delayed = Boolean(prior.delayed || (unaided && date >= due &&
    checks.every(r => (r.answeredOn || date) >= due)));
  state.cases[id] = { runs: prior.runs + 1, date, independent: unaided, rating, delayed,
    due: delayed ? null : date >= due ? addDays(date, 1) : due };
  touch();
  if (unaided) fight('case', islandOf(id), T.caseSolved, 5, `case:${id}`);
  save();
  return state.cases[id];
}

export const traveller = () => game().traveller;
export function chooseTraveller(value) {
  if (value !== 'male' && value !== 'female') return;
  game().traveller = value;
  save();
}

// Fiction has its own save namespace. A conversation never calls the reward hooks.
export const investigations = () => campaign(game(), cpBest, isDone);
export function memories() {
  // New Voyage writes arrival and voices before the first world mount.
  // Fill missing fields individually, preserving signed hearings on reload.
  const history = game().memories ||= {};
  history.council ??= 0;
  history.sunrise ??= false;
  history.voices ||= {};
  return history;
}
export function remember(patch) {
  Object.assign(memories(),patch);
  save();
}
export function hear(id, lines) {
  const voices = memories().voices;
  const past = voices[id] || { count:0, lines:[] };
  voices[id] = { count:past.count+1, lines:[...new Set([...past.lines,...lines])] };
  save();
}
