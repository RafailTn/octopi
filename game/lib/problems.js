// The problem bank: extra problems for a finished lesson, practised as a trial
// outside spaced review. A bank lives in game/problems/<track>/<lesson>.js:
//
//   export default {
//     lesson: 'f01-randomness',
//     sources: [{ text: '...' }],          // or per problem
//     misconceptions: { tag: 'label' },    // optional extra tags
//     problems: [
//       { id: 'kebab-id', step: { kind: 'choice', ... } },        // a fixed problem
//       { id: 'kebab-id', make: (rng, E) => ({ kind: 'numeric', ... }) },  // a template
//     ],
//   };
//
// A template returns an ordinary graded step with fresh numbers for each seed.
// Steps here use no lesson context: every value is computed inside `make` (or
// at module load for a fixed problem), so `ctx` is {}.

import { RNG } from '../../engine/rng.js';
import E from '../../engine/index.js';

// A problem's step for one attempt. `seed` makes the numbers reproducible.
export function instantiate(problem, seed) {
  const base = problem.make ? problem.make(new RNG(seed), E) : problem.step;
  return { ...base, id: problem.id };
}

// The seed for a learner's nth attempt at a problem.
export const seedFor = (lessonId, problemId, n) => `${lessonId}#${problemId}#${n}`;

// state: { [problemId]: { n, right, days: ['YYYY-MM-DD', ...] } }
export const TRIAL_DAYS = 2;
export const settled = (st = {}) => (st.days || []).length >= TRIAL_DAYS;

// Unsettled problems first, then the least practised, then in written order.
export function trialOrder(problems, state = {}) {
  return problems.map((p, i) => ({ p, i, s: state[p.id] || {} }))
    .sort((a, b) => Number(settled(a.s)) - Number(settled(b.s)) || (a.s.n || 0) - (b.s.n || 0) || a.i - b.i)
    .map(x => x.p);
}

export function mastered(problems, state = {}) {
  return problems.length > 0 && problems.every(p => settled(state[p.id]));
}

export function settledCount(problems, state = {}) {
  return problems.filter(p => settled(state[p.id])).length;
}

// Record one answer. Returns the problem's new state.
export function record(state, problemId, firstTry, today) {
  const cur = state[problemId] || { n: 0, right: 0, days: [] };
  const days = cur.days.slice();
  if (firstTry && !days.includes(today)) days.push(today);
  state[problemId] = { n: cur.n + 1, right: cur.right + (firstTry ? 1 : 0), days: days.slice(-5) };
  return state[problemId];
}

// ---- loading (browser) -------------------------------------------------------
let index = null;
const banks = new Map();

// The generated list of lessons that have a bank: { lessonId: { track, count } }.
export async function loadIndex(fetchJson = async p => (await fetch(p)).json()) {
  try { index = (await fetchJson('/octopi/game/problems/index.json')).lessons || {}; } catch { index = {}; }
  return index;
}
export const hasBank = id => Boolean(index?.[id]);
export const bankSize = id => index?.[id]?.count || 0;

export async function loadBank(lessonId) {
  const entry = index?.[lessonId];
  if (!entry) return null;
  if (!banks.has(lessonId)) {
    const request = import(`../problems/${entry.track}/${lessonId}.js`).then(({ default: bank }) => {
      if (bank?.lesson !== lessonId || !Array.isArray(bank.problems) ||
          !bank.problems.length || bank.problems.length !== entry.count) throw new Error('Incomplete trial');
      return bank;
    }).catch(error => {
      banks.delete(lessonId);
      throw error;
    });
    banks.set(lessonId, request);
  }
  return banks.get(lessonId);
}
