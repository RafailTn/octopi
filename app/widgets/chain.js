// chain: watch a Markov chain explore a two-parameter posterior.
//
// params: {
//   target: 'gaussian' | 'banana' | 'funnel' | 'bimodal' | 'ridge'   (engine/mcmc.js targets), or a control with id 'target'
//   targetArg: number | (state) => number     e.g. the correlation for 'gaussian'
//   sampler: 'metropolis' | 'hmc'             or a control with id 'sampler'
//   chains: 1, starts: [[x, y], ...], seed: 1,
//   n: 0 (draws shown at the start), maxN: 2000,
//   scale: 0.5, eps: 0.1, L: 15               defaults; controls with these ids override them
//   controls: [...], showTrace: true, showPaths: true (HMC trajectories and Metropolis rejections for the last few draws)
//   xLabel, yLabel, out(state, result) -> extra derived values
// }
// state:   { n, ...control values }
// derived: { n, acceptRate, divergences, rhat, ess, meanX, meanY, sdX, sdY }
// The chain is recomputed from its seed for the current settings, so the same state always shows the same draws.

import { targets, metropolis, hmc, rhat, ess } from '../../engine/mcmc.js';
import { mean, sd } from '../../engine/summary.js';
import { fitPlots, Plot, frame, color, DASHES, lineFocus } from './plot.js';
import { buildControls, controlDefaults, resolve } from './base.js';
import { s, h } from '../runtime/dom.js';
import { renderMd, num, pct } from '../runtime/md.js';

const defaults = p => ({ n: p.n ?? 0, ...controlDefaults(p.controls) });
const STARTS = [[-2, 2], [2, -2], [2, 2.5], [-2.5, -2]];

function run(p, st, record = false) {
  const name = st.target || p.target || 'gaussian', arg = resolve(p.targetArg, st) ?? st.rho;
  const t = targets[name](arg);
  const sampler = st.sampler || p.sampler || 'metropolis', k = p.chains || 1, n = Math.max(0, Math.round(st.n || 0));
  const res = [];
  for (let c = 0; c < k; c++) {
    const start = (p.starts && p.starts[c]) || STARTS[c % 4], seed = (p.seed ?? 1) * 1000 + c;
    res.push(n === 0 ? { chain: [], acceptRate: NaN, divergences: 0, proposals: [], trajectories: [], start }
      : sampler === 'hmc' ? { ...hmc(t.logp, start, { steps: n, eps: st.eps ?? p.eps ?? 0.1, L: Math.round(st.L ?? p.L ?? 15), seed, grad: t.grad, record, divergenceThreshold: p.divergenceThreshold ?? 10 }), start }
      : { ...metropolis(t.logp, start, { steps: n, scale: st.scale ?? p.scale ?? 0.5, seed, record }), start });
  }
  return { t, sampler, n, res };
}

function derive(p, st) {
  const r = run(p, st), all = r.res.flatMap(c => c.chain), xs = r.res.map(c => c.chain.map(v => v[0]));
  const d = {
    n: r.n, acceptRate: r.n ? mean(r.res.map(c => c.acceptRate)) : NaN, divergences: r.res.reduce((a, c) => a + c.divergences, 0),
    rhat: r.n >= 20 ? rhat(xs) : NaN, ess: r.n >= 20 ? ess(xs) : NaN,
    meanX: all.length ? mean(all.map(v => v[0])) : NaN, meanY: all.length ? mean(all.map(v => v[1])) : NaN,
    sdX: all.length > 1 ? sd(all.map(v => v[0])) : NaN, sdY: all.length > 1 ? sd(all.map(v => v[1])) : NaN,
  };
  return p.out ? { ...d, ...p.out(st, r) } : d;
}

function create(el, p, api) {
  const st = defaults(p), maxN = p.maxN || 2000;
  const f = frame(el, 'chainw');
  const t0 = targets[st.target || p.target || 'gaussian'](resolve(p.targetArg, st) ?? st.rho);
  const plot = new Plot(f.plot, { width: 640, height: 330, x: t0.range[0], y: t0.range[1], xLabel: p.xLabel || 'parameter 1', yLabel: p.yLabel || 'parameter 2' });
  const legendEl = h('div', { class: 'legend' });
  f.plot.append(legendEl);
  const trace = p.showTrace === false ? null : new Plot(f.plot, { width: 640, height: 194, x: [0, 100], y: t0.range[0], xLabel: 'draw number', yLabel: p.xLabel || 'parameter 1' });

  const traceKey = h('div');
  if (trace) f.plot.append(traceKey);
  const follow = lineFocus(f);
  const render = () => {
    const r = run(p, st, true), [xr, yr] = r.t.range;
    plot.setDomain({ x: xr, y: yr });
    // density as shaded cells (one hue, stronger = more probable)
    const g = plot.layer('density'), nx = 44, ny = 30, dx = (xr[1] - xr[0]) / nx, dy = (yr[1] - yr[0]) / ny;
    const lp = [];
    let top = -Infinity;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const v = r.t.logp([xr[0] + (i + 0.5) * dx, yr[0] + (j + 0.5) * dy]); lp.push(v); if (v > top) top = v; }
    let k = 0;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const dens = Math.exp(lp[k++] - top);
      if (dens > 0.004) plot.rect(g, xr[0] + i * dx, yr[0] + j * dy, xr[0] + (i + 1) * dx, yr[0] + (j + 1) * dy, { fill: 'var(--foreground)', opacity: 0.03 + 0.2 * Math.sqrt(dens) });
    }
    const gm = plot.layer('draws');
    const groups = r.res.map((c, ci) => {
      const group = s('g');
      gm.append(group);
      const show = c.chain.slice(-600).filter(v => v[0] >= xr[0] && v[0] <= xr[1] && v[1] >= yr[0] && v[1] <= yr[1]);   // draws outside the frame are not drawn
      plot.dots(group, show.map(v => v[0]), show.map(v => v[1]), { r: 2.6, color: ci, opacity: 0.55, ring: false });
      plot.dots(group, [c.start[0]], [c.start[1]], { r: 5, color: ci, opacity: 1 });
      if (p.showPaths !== false && r.n > 0 && r.n <= 400) {
        if (r.sampler === 'hmc') for (const tr of c.trajectories.slice(-3)) plot.line(group, tr.path.map(v => v[0]), tr.path.map(v => v[1]), { color: ci, width: 1.5, opacity: tr.accepted ? 0.9 : 0.45, dash: tr.accepted ? '' : '3 3' });
        else for (const pr of c.proposals.slice(-8)) plot.segment(group, pr.from[0], pr.from[1], pr.to[0], pr.to[1], { color: ci, width: 1.3, opacity: pr.accepted ? 0.9 : 0.5, dash: pr.accepted ? '' : '3 3' });
      }
      if (c.chain.length) { const last = c.chain[c.chain.length - 1]; if (last[0] >= xr[0] && last[0] <= xr[1] && last[1] >= yr[0] && last[1] <= yr[1]) group.append(s('circle', { cx: plot.sx(last[0]), cy: plot.sy(last[1]), r: 6, fill: 'none', stroke: color(ci), 'stroke-width': 2 })); }
      return [group];
    });
    const items = r.res.length > 1 ? r.res.map((_, ci) => ({ label: `chain ${ci + 1}`, color: ci, kind: 'dot' })) : [];
    legendEl.replaceChildren();
    Plot.legend(legendEl, [...items, { label: r.sampler === 'hmc' ? 'solid path = accepted trajectory, dotted = rejected' : 'solid step = accepted proposal, dotted = rejected', color: 'var(--muted)' }]);
    if (trace) {
      traceKey.replaceChildren();
      if (items.length) Plot.legend(traceKey, items.map((item, i) => ({...item, kind:'line', dash:DASHES[i % DASHES.length]})));
      trace.setDomain({ x: [0, Math.max(50, r.n)], y: xr });
      const gt = trace.layer('trace');
      r.res.forEach((c, ci) => {
        const stride = Math.max(1, Math.floor(c.chain.length / 600));
        const idx = c.chain.map((_, i) => i).filter(i => i % stride === 0);
        groups[ci].push(trace.line(gt, idx.map(i => i + 1), idx.map(i => c.chain[i][0]),
          { color: ci, width: items.length ? 1.1 : 1.65, opacity: items.length ? .74 : .95, dash: DASHES[ci % DASHES.length] }));
      });
    }
    if (items.length) follow(groups, 'chain');
    const d = derive(p, st);
    f.readout.innerHTML = renderMd(p.readout ? resolve(p.readout, st, d) : r.n === 0 ? 'No draws yet. Press **+1** to take one step at a time.'
      : `**${r.n}** draw${r.n > 1 ? 's' : ''}${r.res.length > 1 ? ` per chain × ${r.res.length} chains` : ''} · accepted ${pct(d.acceptRate, 0)}${r.sampler === 'hmc' ? ` · divergent ${d.divergences}` : ''}${Number.isFinite(d.ess) ? ` · effective sample size ≈ ${num(d.ess, 0)}` : ''}${r.res.length > 1 && Number.isFinite(d.rhat) ? ` · $\\hat R$ = ${num(d.rhat, 2)}` : ''}`);
  };
  const emit = () => api?.emit({ ...st, ...derive(p, st) });
  const ctl = buildControls(f.controls, p.controls, st, () => { render(); emit(); });
  const add = (label, fn, cls = 'small') => { const b = h('button', { class: cls, type: 'button' }, label); b.addEventListener('click', () => { fn(); render(); emit(); }); f.controls.append(b); };
  add('+1', () => { st.n = Math.min(maxN, st.n + 1); }, 'small primary');
  add('+50', () => { st.n = Math.min(maxN, st.n + 50); });
  add('+500', () => { st.n = Math.min(maxN, st.n + 500); });
  add('Reset', () => { st.n = 0; });
  const stopResize = fitPlots(f.plot, render, plot, trace); emit();
  return { getState: () => ({ ...st, ...derive(p, st) }), setState(patch) { Object.assign(st, patch); ctl.sync(); render(); emit(); }, destroy() { stopResize(); } };
}

export default { name: 'chain', defaults, derive, create };
