// Learner progress, kept on disk by the server (survives browser resets).
//
// Review is a Leitner scheme with expanding gaps: an item answered right on the
// first try moves up one box, a miss moves it down two and brings it back
// tomorrow, and a miss the learner was certain about goes back to the start
// (high-confidence errors are the ones worth correcting soonest).
// Progress is reported as mastery, not points: a lesson is "learned" when most
// of it was right first time and "mastered" when its questions have survived
// about a week of spaced review.

export const INTERVALS = [1, 3, 7, 16, 35, 90];   // days until the next review, by box
export const MASTERED_BOX = 3;                    // answered right at 1, 3 and 7 days
export const LEARNED_SCORE = 0.8;
export const WEEK_GOAL = 4;                       // active days out of the last seven

const EMPTY = () => ({ version: 2, lessons: {}, review: {}, days: {}, misconceptions: {}, calibration: {}, checkpoints: {}, cases: {} });
let state = EMPTY();
let saveTimer = null;
let readOnly = false;
let needsRequeue = false;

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
  needsRequeue = true;
  return out;
}

export async function initProgress({ ephemeral = false } = {}) {
  readOnly = ephemeral;
  if (ephemeral) return state;
  try {
    const p = await (await fetch('/api/progress')).json();
    if (p && typeof p === 'object') state = migrate(p);
  } catch {}
  return state;
}

function save() {
  if (readOnly) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    fetch('/api/progress', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(state), keepalive: true }).catch(() => {});
  }, 150);
}

export const progress = () => state;
export const lessonState = id => state.lessons[id] || {};
export const isDone = id => Boolean(state.lessons[id]?.done);
const touch = () => { state.days[today()] = 1; };

export function saveResume(id, step) {
  state.lessons[id] = { ...(state.lessons[id] || {}), step };
  save();
}

// After the version change: queue the reviewable steps of every finished lesson.
// `stepsOf(id)` resolves to the lesson's step ids, to null when the lesson has
// left the course, or to undefined when it cannot be read just now (then
// nothing about it is touched).
export async function requeue(stepsOf) {
  if (!needsRequeue) return;
  for (const id of Object.keys(state.lessons)) {
    let have;
    try { have = await stepsOf(id); } catch { have = undefined; }
    if (have === null) { delete state.lessons[id]; continue; }
    if (!have || !state.lessons[id].done) continue;
    for (const sid of have) if (!state.review[keyOf(id, sid)]) state.review[keyOf(id, sid)] = { box: 0, due: today(), n: 0 };
  }
  needsRequeue = false;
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
    state.calibration[r.confidence] = [c[0] + (r.firstTry ? 1 : 0), c[1] + 1];
  }
}

// results: [{ id, graded, reviewable, firstTry, confidence, misconceptions }]
export function completeLesson(id, results) {
  const graded = results.filter(r => r.graded);
  const right = graded.filter(r => r.firstTry).length;
  const score = graded.length ? right / graded.length : 1;
  const prev = state.lessons[id] || {};
  state.lessons[id] = { done: true, completedAt: prev.completedAt || today(), lastAt: today(), best: Math.max(prev.best || 0, score), last: score, runs: (prev.runs || 0) + 1, step: 0 };
  let queued = 0;
  for (const r of results) {
    if (r.graded) logAnswer(r);
    if (!r.reviewable || !r.id) continue;
    const key = keyOf(id, r.id);
    // First exposure: right first time comes back in three days, anything else tomorrow.
    if (!state.review[key]) { state.review[key] = { box: r.firstTry ? 1 : 0, due: addDays(today(), r.firstTry ? INTERVALS[1] : INTERVALS[0]), n: 0 }; queued++; }
  }
  touch();
  save();
  return { score, graded: graded.length, right, queued };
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

export function recordReview(key, r) {
  const cur = state.review[key] || { box: 0, n: 0 };
  const ok = Boolean(r.firstTry);
  const box = ok ? Math.min(INTERVALS.length - 1, cur.box + 1) : r.confidence === 'certain' ? 0 : Math.max(0, cur.box - 2);
  state.review[key] = { box, due: addDays(today(), ok ? INTERVALS[box] : 1), n: (cur.n || 0) + 1, last: ok ? 1 : 0 };
  logAnswer(r);
  touch();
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

export function recordCheckpoint(key, right, total) {
  const prev = state.checkpoints[key] || {};
  state.checkpoints[key] = { best: Math.max(prev.best || 0, total ? right / total : 0), last: today(), runs: (prev.runs || 0) + 1 };
  touch();
  save();
}
export const checkpointState = key => state.checkpoints[key] || null;

// First-try accuracy over the finished prerequisites, or null when any is unfinished.
export function prereqStrength(ids = []) {
  if (!ids.length || !ids.every(isDone)) return null;
  return ids.reduce((s, id) => s + (state.lessons[id].best ?? 0), 0) / ids.length;
}

export function flagStep(lesson, step, note) {
  return fetch('/api/flag', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lesson, step, note }) }).catch(() => {});
}


// Case attempts are separate from scheduled review. Never persist free text.
export const caseState = id => state.cases[id] || { runs: 0 };
export function recordCase(id, results) {
  const prior = caseState(id);
  const checks = results.filter(r => r.graded);
  const independent = checks.length > 0 && checks.every(r => r.firstTry);
  const rating = results.find(r => r.kind === 'recall')?.rating;
  // An immediate retry is useful practice but cannot demonstrate delayed application.
  const date = today();
  const due = prior.due || addDays(date, 7);
  const delayed = Boolean(prior.delayed || (independent && date >= due));
  state.cases[id] = { runs: prior.runs + 1, date, independent, rating, delayed,
    due: delayed ? null : date >= due ? addDays(date, 1) : due };
  touch();
  save();
  return state.cases[id];
}
