// Pure step logic shared by the player (browser) and the validator (Node):
// resolving a step against the lesson context, grading a response, and
// producing a correct and an incorrect response for automated walk-throughs.

import { widgets } from '../widgets/index.js';
import { RNG } from '../../engine/rng.js';

export const KINDS = ['read', 'choice', 'numeric', 'predict', 'order', 'table', 'interact', 'explore', 'example', 'recall', 'recap'];
// Graded steps count towards the lesson score. Reviewable steps come back in spaced review.
export const GRADED = new Set(['choice', 'numeric', 'order', 'table', 'interact']);
export const REVIEWABLE = new Set([...GRADED, 'recall']);

// Every lesson runs through the same phases, in this order: commit to a
// prediction, test it in a figure, name the idea, study a worked example,
// practise with support fading out, transfer to a new setting, recall.
export const PHASES = ['hook', 'explore', 'name', 'example', 'practice', 'transfer', 'recap'];
export const PHASE_LABEL = { hook: 'Predict', explore: 'Explore', name: 'The idea', example: 'Example', practice: 'Practice', transfer: 'Transfer', recap: 'Recall' };
export const RATINGS = [{ value: 'got', label: 'Got it' }, { value: 'partly', label: 'Partly' }, { value: 'missed', label: 'Missed it' }];

// Stable identity of a step inside its lesson (review items are keyed by it).
export const stepKey = (step, index) => step.id || `s${index}`;
export const stepIndex = (lesson, key) => lesson.steps.findIndex((s, i) => stepKey(s, i) === key);

export const val = (v, ...args) => (typeof v === 'function' ? v(...args) : v);

export function widgetSpec(step, ctx) {
  if (!step.widget) return null;
  const w = val(step.widget, ctx);
  const params = val(w.params, ctx) || {};
  const def = widgets[w.type];
  if (!def) throw new Error(`unknown widget type "${w.type}"`);
  return { type: w.type, params, def };
}

export function optionsOf(step, ctx) { return val(step.options, ctx) || []; }

// Deterministic display order for `order` steps (never the solved order).
export function shuffledOrder(step, ctx, lessonId = '', index = 0) {
  const items = val(step.items, ctx);
  const n = items.length;
  const rng = new RNG(`${lessonId}#${index}`);
  let perm = rng.permutation(n);
  if (perm.every((v, i) => v === i) && n > 1) perm = [...perm.slice(1), perm[0]];
  return perm;
}

export function numericTarget(step, ctx) {
  const a = val(step.answer, ctx);
  const t = typeof a === 'number' ? { value: a } : a;
  const tol = Math.max(t.tol ?? 0, (t.rel ?? 0) * Math.abs(t.value), t.tol === undefined && t.rel === undefined ? 1e-9 : 0);
  return { value: t.value, tol, min: t.min, max: t.max };
}

export function parseNumber(str) {
  if (typeof str === 'number') return str;
  let s = String(str).trim().replace(/,/g, '').replace(/×10\^?/g, 'e').replace(/\s/g, '');
  let scale = 1;
  if (s.endsWith('%')) { scale = 0.01; s = s.slice(0, -1); }
  const frac = s.match(/^(-?[\d.]+(?:e-?\d+)?)\/(-?[\d.]+(?:e-?\d+)?)$/i);
  if (frac) return (Number(frac[1]) / Number(frac[2])) * scale;
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) return NaN;
  return Number(s) * scale;
}

// response shapes: choice -> index; numeric -> number; order -> array of item
// indices in the learner's order; table -> 2-D array of numbers; interact/explore -> widget state.
export function grade(step, ctx, response) {
  const fb = (which, ...extra) => val(step.feedback?.[which], ctx, ...extra) || '';
  switch (step.kind) {
    case 'example':
    case 'choice': {
      const opts = optionsOf(step, ctx), o = opts[response];
      const ok = Boolean(o && o.correct);
      return { ok, why: o ? val(o.why, ctx) || '' : '', misconception: !ok && o ? o.misconception || null : null, feedback: fb(ok ? 'right' : 'wrong', response) };
    }
    case 'recall':
      return { ok: true, close: response === 'got', feedback: val(step.model, ctx) || '' };
    case 'numeric': {
      const t = numericTarget(step, ctx), x = parseNumber(response);
      const ok = Number.isFinite(x) && (t.min !== undefined ? x >= t.min && x <= t.max : Math.abs(x - t.value) <= t.tol);
      return { ok, invalid: !Number.isFinite(x), feedback: fb(ok ? 'right' : 'wrong', x), target: t };
    }
    case 'predict': {
      if ((step.input || 'choice') === 'numeric') {
        const t = numericTarget(step, ctx), x = parseNumber(response);
        return { ok: true, invalid: !Number.isFinite(x), close: Math.abs(x - t.value) <= t.tol, feedback: val(step.reveal, ctx, x) || '', target: t };
      }
      const opts = optionsOf(step, ctx), o = opts[response];
      return { ok: true, close: Boolean(o && o.correct), why: o ? val(o.why, ctx) || '' : '', feedback: val(step.reveal, ctx, response) || '' };
    }
    case 'order': {
      const items = val(step.items, ctx);
      // Check the expected positions, since every() on the response skips
      // holes and would accept an empty or truncated prefix.
      const ok = Array.isArray(response) && response.length === items.length &&
        items.every((_, i) => response[i] === i);
      return { ok, feedback: fb(ok ? 'right' : 'wrong', response) };
    }
    case 'table': {
      const cells = val(step.cells, ctx);
      let ok = true;
      const wrong = [];
      cells.forEach((row, i) => row.forEach((c, j) => {
        if (!c || c.given) return;
        const x = parseNumber(response?.[i]?.[j]);
        const tol = Math.max(c.tol ?? 0, (c.rel ?? 0) * Math.abs(c.value), c.tol === undefined && c.rel === undefined ? 1e-9 : 0);
        if (!Number.isFinite(x) || Math.abs(x - c.value) > tol) { ok = false; wrong.push([i, j]); }
      }));
      return { ok, wrong, feedback: fb(ok ? 'right' : 'wrong', response) };
    }
    case 'interact': {
      const r = step.check(ctx, response);
      const ok = typeof r === 'object' ? Boolean(r.ok) : Boolean(r);
      return { ok, why: typeof r === 'object' ? r.msg || '' : '', feedback: !ok && typeof r === 'object' && r.msg ? '' : fb(ok ? 'right' : 'wrong', response) };
    }
    case 'explore': {
      const ok = step.done ? Boolean(step.done(ctx, response)) : true;
      return { ok, feedback: ok ? fb('right', response) : '' };
    }
    default:
      return { ok: true, feedback: '' };
  }
}

// A completed exploration stays complete. Only explanations that make sense
// away from the goal may be reused there (in particular, a reset simulation
// can have no observations left from which to compute a statistic).
export function exploreReading(step, ctx, state) {
  if (!step.explainAfterGoal && !step.done(ctx, state)) {
    return 'You reached the goal earlier. The figure now shows a different setting. You can keep exploring or continue.';
  }
  return val(step.feedback?.right, ctx, state) || 'Goal reached.';
}

function fullWidgetState(step, ctx, patch) {
  const spec = widgetSpec(step, ctx);
  const st = { ...spec.def.defaults(spec.params), ...(patch || {}) };
  return { ...st, ...spec.def.derive(spec.params, st) };
}

// The widget-state patch that solves an interact/explore step.
export function solutionPatch(step, ctx) { return step.solution ? val(step.solution, ctx) : null; }

export function solve(step, ctx) {
  switch (step.kind) {
    case 'example':
    case 'choice': return optionsOf(step, ctx).findIndex(o => o.correct);
    case 'recall': return 'got';
    case 'numeric': { const t = numericTarget(step, ctx); return t.min !== undefined ? (t.min + t.max) / 2 : t.value; }
    case 'predict': return (step.input || 'choice') === 'numeric' ? numericTarget(step, ctx).value : Math.max(0, optionsOf(step, ctx).findIndex(o => o.correct));
    case 'order': return val(step.items, ctx).map((_, i) => i);
    case 'table': return val(step.cells, ctx).map(row => row.map(c => (c ? c.value : null)));
    case 'interact':
    case 'explore': return step.widget ? fullWidgetState(step, ctx, solutionPatch(step, ctx)) : {};
    default: return null;
  }
}

export function wrongResponse(step, ctx) {
  switch (step.kind) {
    case 'example':
    case 'choice': return optionsOf(step, ctx).findIndex(o => !o.correct);
    case 'numeric': { const t = numericTarget(step, ctx); return (t.max ?? t.value) + Math.max(1, 10 * t.tol, Math.abs(t.value)); }
    case 'order': { const n = val(step.items, ctx).length; const a = Array.from({ length: n }, (_, i) => i); [a[0], a[n - 1]] = [a[n - 1], a[0]]; return a; }
    case 'table': return val(step.cells, ctx).map(row => row.map(c => (c ? c.value + Math.max(1, Math.abs(c.value)) : null)));
    case 'interact': return step.widget ? fullWidgetState(step, ctx, step.wrongExample ? val(step.wrongExample, ctx) : null) : null;
    default: return null;
  }
}

export { fullWidgetState };
