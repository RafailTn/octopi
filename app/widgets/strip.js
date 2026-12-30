// strip: groups of observations as jittered dots with an optional box summary
// and a draggable threshold. Used for controls vs. candidates, replicates, nulls.
//
// params: {
//   groups: [{ label, values: [..], color, tips: [..] }] | (state) => groups,
//   controls, threshold: initial value | null, thresholdLabel,
//   x: [lo, hi], xLabel, xLog, box: true, marks(state) -> [{ x, label }],
//   out(state, groups) -> extra derived values
// }
// state out: { threshold, above: [count per group], frac: [share per group], n: [..] }

import { fitPlots, Plot, frame } from './plot.js';
import { buildControls, controlDefaults, resolve } from './base.js';
import { num } from '../runtime/md.js';
import { quantile, sorted } from '../../engine/summary.js';
import { RNG } from '../../engine/rng.js';

function defaults(p) {
  const st = controlDefaults(p.controls);
  if (p.threshold !== null && p.threshold !== undefined) st.threshold = p.threshold;
  return st;
}

function derive(p, st) {
  const groups = resolve(p.groups, st);
  const out = { n: groups.map(g => g.values.length) };
  if (st.threshold !== undefined) {
    out.above = groups.map(g => g.values.filter(v => v >= st.threshold).length);
    out.frac = groups.map((g, i) => (g.values.length ? out.above[i] / g.values.length : NaN));
  }
  return { ...out, ...(p.out ? p.out(st, groups) : {}) };
}

function create(el, p, api) {
  const st = defaults(p);
  const f = frame(el, 'strip');
  const g0 = resolve(p.groups, st);
  const all = g0.flatMap(g => g.values);
  const xd = p.x || [Math.min(...all), Math.max(...all)];
  const rowH = p.rowHeight || 64;
  const labelW = Math.min(220, 18 + 7.2 * Math.max(...g0.map(g => g.label.length)));
  const plot = new Plot(f.plot, {
    width: p.width || 640, height: 52 + rowH * g0.length, x: xd, y: [g0.length - 0.5, -0.5], xLabel: p.xLabel || '', xLog: p.xLog,
    yTicks: g0.map((_, i) => i), yTickFormat: t => g0[t]?.label ?? '', grid: false, margin: { left: labelW },
  });
  let handle = null;

  const render = () => {
    const groups = resolve(p.groups, st);
    const g = plot.layer('main');
    groups.forEach((grp, gi) => {
      const rng = new RNG(`strip${gi}`);
      const col = grp.color ?? gi;
      const vals = grp.values;
      if (p.box !== false && vals.length >= 5) {
        const s = sorted(vals), q1 = quantile(s, 0.25, true), q2 = quantile(s, 0.5, true), q3 = quantile(s, 0.75, true);
        plot.rect(g, q1, gi - 0.3, q3, gi + 0.3, { fill: 'none', stroke: 'var(--muted)', 'stroke-width': 1, rx: 3 });
        plot.segment(g, q2, gi - 0.3, q2, gi + 0.3, { color: 'var(--foreground)', width: 2 });
      }
      const ys = vals.map(() => gi + (rng.uniform() - 0.5) * 0.5);
      const clipped = vals.map(v => Math.min(plot.xd[1], Math.max(plot.xd[0], v)));
      const dim = st.threshold !== undefined;
      plot.dots(g, clipped, ys, {
        r: vals.length > 300 ? 2.5 : 4, color: col, ring: vals.length <= 300,
        opacity: vals.map(v => (dim && v < st.threshold ? 0.35 : 0.9)),
        tipFn: i => `${grp.tips ? `${grp.tips[i]}<br>` : ''}<b>${num(vals[i], 3)}</b>`,
      });
    });
    (resolve(p.marks, st) || []).forEach((m, i) => plot.vline(g, m.x, { label: m.label, dash: '5 4', labelY: i }));
    if (handle) { handle.set(st.threshold); handle.redraw(); }
    const d = derive(p, st);
    if (st.threshold !== undefined) {
      f.readout.innerHTML = `<span>${p.thresholdLabel || 'threshold'} <b>${num(st.threshold, 2)}</b></span>` + groups.map((grp, i) => `<span>${grp.label}: <b>${d.above[i]}</b> of ${d.n[i]} at or above (${num(100 * d.frac[i], 1)}%)</span>`).join('');
    } else f.readout.innerHTML = p.readout ? resolve(p.readout, st, groups) : '';
    plot.placeAnnotations();
  };
  const emit = () => api?.emit({ ...st, ...derive(p, st) });
  const ctl = buildControls(f.controls, p.controls, st, () => { render(); emit(); });
  render();
  if (st.threshold !== undefined) {
    handle = plot.handle({ axis: 'x', x: st.threshold, label: p.thresholdLabel || 'threshold', onDrag: x => { st.threshold = x; render(); emit(); } });
  }
  const stopResize = fitPlots(f.plot, render, plot);
  emit();
  return {
    getState: () => ({ ...st, ...derive(p, st) }),
    setState(patch) { Object.assign(st, patch); ctl.sync(); render(); emit(); },
    destroy() { stopResize(); },
  };
}

export default { name: 'strip', defaults, derive, create };
