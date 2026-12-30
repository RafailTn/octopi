// dist: look at a probability distribution, move its parameters, shade a region.
//
// params: {
//   family: 'normal' | 'binomial' | ... (engine/dist.js) or families: [...] to offer a picker,
//   controls: sliders for the distribution's parameters, ids matching `args`,
//   args(state) -> array of constructor arguments (default: control values in order),
//   x: [lo, hi] | (state) => [lo, hi]  (default: the distribution's own range),
//   shade: 'none' | 'upper' | 'lower' | 'between' | 'two-sided', handles: initial handle value(s) [a] or [a, b],
//   compare(state) -> [{ family, args, label }]   extra curves,
//   dots: 20   (continuous families) draw the distribution as that many quantile dots, so a
//              probability is read by counting dots; adds `dotsIn` (dots in the shaded region) to the state,
//   yMax
// }
// state out: { a, b, prob, mean, sd, ...controls }

import { fitPlots, Plot, frame, tip } from './plot.js';
import { buildControls, controlDefaults, resolve } from './base.js';
import { num } from '../runtime/md.js';
import { families } from '../../engine/dist.js';

function defaults(p) {
  const st = controlDefaults(p.controls);
  const hs = p.handles || [];
  if (hs.length > 0) st.a = hs[0];
  if (hs.length > 1) st.b = hs[1];
  const mode = p.shade || 'none';
  if (mode !== 'none' && st.a === undefined) { const d = make(p, st); st.a = d.mean + Math.sqrt(d.variance); if (mode === 'between') st.b = d.mean - Math.sqrt(d.variance); }
  return st;
}

function make(p, st) { return families[resolve(p.family, st)](...(p.args ? p.args(st) : (p.controls || []).filter(c => !c.options && c.type !== 'toggle').map(c => st[c.id]))); }

function probOf(d, p, st) {
  const mode = p.shade || 'none';
  if (mode === 'none') return NaN;
  if (d.discrete) {
    const a = Math.round(st.a), b = Math.round(st.b ?? st.a);
    if (mode === 'upper') return 1 - d.cdf(a - 1);
    if (mode === 'lower') return d.cdf(a);
    if (mode === 'between') return d.cdf(Math.max(a, b)) - d.cdf(Math.min(a, b) - 1);
    return NaN;
  }
  if (mode === 'upper') return 1 - d.cdf(st.a);
  if (mode === 'lower') return d.cdf(st.a);
  if (mode === 'between') return d.cdf(Math.max(st.a, st.b)) - d.cdf(Math.min(st.a, st.b));
  if (mode === 'two-sided') { const c = d.mean, t = Math.abs(st.a - c); return d.cdf(c - t) + 1 - d.cdf(c + t); }
  return NaN;
}

const quantileDots = (d, n) => Array.from({ length: n }, (_, i) => d.quantile((i + 0.5) / n));
function shaded(p, st, d, x) {
  const mode = p.shade || 'none';
  if (mode === 'upper') return x >= (d.discrete ? Math.round(st.a) : st.a);
  if (mode === 'lower') return x <= (d.discrete ? Math.round(st.a) : st.a);
  if (mode === 'between') { const lo = Math.min(st.a, st.b), hi = Math.max(st.a, st.b); return d.discrete ? x >= Math.round(lo) && x <= Math.round(hi) : x >= lo && x <= hi; }
  if (mode === 'two-sided') return Math.abs(x - d.mean) >= Math.abs(st.a - d.mean);
  return false;
}

function derive(p, st) {
  const d = make(p, st);
  const out = { prob: probOf(d, p, st), mean: d.mean, sd: Math.sqrt(d.variance) };
  if (p.dots && !d.discrete) out.dotsIn = quantileDots(d, p.dots).filter(x => shaded(p, st, d, x)).length;
  return out;
}

function create(el, p, api) {
  const st = defaults(p);
  const f = frame(el, 'dist');
  const plot = new Plot(f.plot, { width: p.width || 640, height: p.height || 280, x: [0, 1], y: [0, 1], xLabel: p.xLabel || 'value', yLabel: p.yLabel || '', ...(p.dots ? { yAxis: false } : {}) });
  const handles = [];
  const legendEl = document.createElement('div');
  f.plot.append(legendEl);
  const mode = p.shade || 'none';
  const inShade = (x, d) => shaded(p, st, d, x);

  const render = () => {
    const d = make(p, st);
    const xd = resolve(p.x, st) || d.range();
    const g = plot.layer('main');
    let ymax = 0;
    if (d.discrete) {
      const ks = [], ps = [];
      for (let k = Math.ceil(xd[0]); k <= Math.floor(xd[1]); k++) { ks.push(k); ps.push(d.pdf(k)); }
      ymax = Math.max(...ps);
      plot.setDomain({ x: [xd[0] - 0.6, xd[1] + 0.6], y: [0, p.yMax || ymax * 1.15] });
      const bars = plot.bars(g, ks, ps, { width: 1, color: ks.map(k => (inShade(k, d) ? 'var(--accent)' : 'var(--s2)')), gap: ks.length > 40 ? 1 : 2, maxPx: 34, tipFn: i => `P(X = ${ks[i]}) = <b>${num(ps[i], 4)}</b>` });
      bars.forEach((bar,i) => { if (bar && inShade(ks[i], d)) bar.classList.add('marked'); });
    } else if (p.dots) {
      plot.setDomain({ x: xd, y: [0, 1] });
      plot.dotstack(g, quantileDots(d, p.dots), { bins: p.dotBins || Math.min(40, Math.max(16, p.dots)), color: 'var(--s2)', mark: mode === 'none' ? null : x => inShade(x, d), tipFn: v => `one of ${p.dots} equally likely values: <b>${num(v, 2)}</b>` });
    } else {
      const xs = [], ys = [];
      for (let i = 0; i <= 300; i++) { const x = xd[0] + ((xd[1] - xd[0]) * i) / 300; xs.push(x); ys.push(Math.min(d.pdf(x), 1e6)); }
      ymax = Math.max(...ys.filter(Number.isFinite));
      const top = p.yMax || Math.min(ymax, (p.yCap ?? Infinity)) * 1.15;
      plot.setDomain({ x: xd, y: [0, top] });
      if (mode !== 'none') {
        const sx = [], sy = [];
        xs.forEach((x, i) => { if (inShade(x, d)) { sx.push(x); sy.push(ys[i]); } else if (sx.length && sx[sx.length - 1] !== null) { sx.push(null); sy.push(null); } });
        let cx = [], cy = [];
        const flush = () => { if (cx.length > 1) plot.area(g, cx, cy, { color: 'var(--accent)', opacity: 0.46 }); cx = []; cy = []; };
        sx.forEach((x, i) => { if (x === null) flush(); else { cx.push(x); cy.push(sy[i]); } });
        flush();
      }
      plot.line(g, xs, ys, { color: 'var(--s2)' });
    }
    const legend = [];
    (resolve(p.compare, st) || []).forEach((c, i) => {
      const dc = families[c.family](...c.args);
      if (dc.discrete) { const ks = []; const ps = []; for (let k = Math.ceil(xd[0]); k <= Math.floor(xd[1]); k++) { ks.push(k); ps.push(dc.pdf(k)); } plot.dots(g, ks, ps, { r: 3.5, color: i + 2 }); }
      else { const xs = [], ys = []; for (let j = 0; j <= 300; j++) { const x = xd[0] + ((xd[1] - xd[0]) * j) / 300; xs.push(x); ys.push(dc.pdf(x)); } plot.line(g, xs, ys, { color: i + 2, dash: '6 4' }); }
      if (c.label) legend.push({ label: c.label, color: i + 2, dash: !dc.discrete, kind: dc.discrete ? 'dot' : 'line' });
    });
    legendEl.replaceChildren();
    if (legend.length) Plot.legend(legendEl, [{ label: p.label || 'this distribution', color: 1 }, ...legend]);
    for (const m of resolve(p.marks, st) || []) plot.vline(g, m.x, { label: m.label, dash: '5 4' });
    handles.forEach((hd, i) => { hd.set(i === 0 ? st.a : st.b); hd.redraw(); });
    const pr = probOf(d, p, st);
    const label = { upper: d.discrete ? `P(X ≥ ${Math.round(st.a)})` : `P(X ≥ ${num(st.a, 2)})`, lower: d.discrete ? `P(X ≤ ${Math.round(st.a)})` : `P(X ≤ ${num(st.a, 2)})`, between: `P(${num(Math.min(st.a, st.b), d.discrete ? 0 : 2)} ≤ X ≤ ${num(Math.max(st.a, st.b), d.discrete ? 0 : 2)})`, 'two-sided': `P(at least as far from ${num(d.mean, 2)} as ${num(st.a, 2)})` }[mode];
    f.readout.innerHTML = `<span>mean <b>${num(d.mean, 3)}</b></span><span>SD <b>${num(Math.sqrt(d.variance), 3)}</b></span>${label ? `<span class="hl">${label} = <b>${num(pr, 4)}</b></span>` : ''}${p.dots && !d.discrete && label ? `<span class="hl"><b>${quantileDots(d, p.dots).filter(x => inShade(x, d)).length}</b> of ${p.dots} dots</span>` : ''}`;
    plot.placeAnnotations();
  };
  const emit = () => api?.emit({ ...st, ...derive(p, st) });
  const ctl = buildControls(f.controls, p.controls, st, () => { render(); emit(); });
  render();
  if (mode !== 'none') {
    const d0 = make(p, st);
    const mk = key => plot.handle({ axis: 'x', x: st[key], label: 'shade boundary', snap: d0.discrete ? 1 : undefined, onDrag: x => { st[key] = x; render(); emit(); } });
    handles.push(mk('a'));
    if (mode === 'between') handles.push(mk('b'));
    render();
  }
  const stopResize = fitPlots(f.plot, render, plot);
  emit();
  return {
    getState: () => ({ ...st, ...derive(p, st) }),
    setState(patch) { Object.assign(st, patch); ctl.sync(); render(); emit(); },
    destroy() { stopResize(); },
  };
}

export default { name: 'dist', defaults, derive, create };
