// sim: build up the sampling distribution of a statistic by repeated simulation.
//
// params: {
//   controls,                         sliders/selects; changing one restarts the run
//   draw(rng, state) -> number | { stat, sample }   one replicate
//   seed, bins, x: [lo, hi] | (state) => [lo, hi], discrete (integer-valued statistic),
//   batches: [1, 100, 1000],
//   reference(state) -> (x) => density,   optional theoretical curve
//   marks(state) -> [{ x, label, color }],
//   tail(state) -> { from, dir: 'ge' | 'le' | 'abs', label }   shaded region + its share
//   sampleLabel, statLabel, max
// }
// state out: { n, mean, sd, tailFrac, tailCount, last, ...controls }

import { fitPlots, Plot, frame } from './plot.js';
import { buildControls, controlDefaults, resolve } from './base.js';
import { button, h } from '../runtime/dom.js';
import { num } from '../runtime/md.js';
import { RNG } from '../../engine/rng.js';

const defaults = p => ({ ...controlDefaults(p.controls), n: p.n0 || 0 });

function run(p, st, n, into) {
  // deterministic for a given (seed, controls, n): replicate i always uses the same stream
  const key = JSON.stringify((p.controls || []).map(c => st[c.id]));
  if (into.key !== key) { into.key = key; into.values = []; into.samples = []; into.rng = new RNG(`${p.seed ?? 1}|${key}`); }
  if (n < into.values.length) { into.values = []; into.samples = []; into.rng = new RNG(`${p.seed ?? 1}|${key}`); }
  while (into.values.length < n) {
    const d = p.draw(into.rng, st);
    if (typeof d === 'object' && d !== null) { into.values.push(d.stat); into.lastSample = d.sample; }
    else into.values.push(d);
  }
  return into;
}

function summarise(p, st, values) {
  const n = values.length;
  let m = 0, s2 = 0;
  for (const v of values) m += v;
  m = n ? m / n : NaN;
  for (const v of values) s2 += (v - m) ** 2;
  const out = { n, mean: m, sd: n > 1 ? Math.sqrt(s2 / (n - 1)) : NaN, last: n ? values[n - 1] : NaN };
  const t = resolve(p.tail, st);
  if (t) {
    let c = 0;
    for (const v of values) if (t.dir === 'le' ? v <= t.from : t.dir === 'abs' ? Math.abs(v - (t.center ?? 0)) >= Math.abs(t.from - (t.center ?? 0)) : v >= t.from) c++;
    out.tailCount = c;
    out.tailFrac = n ? c / n : NaN;
  }
  return out;
}

function derive(p, st) {
  const box = run(p, st, Math.min(st.n || 0, p.max || 20000), {});
  return summarise(p, st, box.values);
}

function create(el, p, api) {
  const st = defaults(p);
  const box = {};
  const f = frame(el, 'sim');
  const sampleEl = p.sampleLabel ? h('div', { class: 'w-sample' }) : null;
  if (sampleEl) f.root.insertBefore(sampleEl, f.plot);
  const xd0 = resolve(p.x, st) || [0, 1];
  const plot = new Plot(f.plot, { width: p.width || 640, height: p.height || 280, x: xd0, y: [0, 1], xLabel: p.statLabel || 'statistic', yLabel: 'replicates' });
  const max = p.max || 20000;

  const render = () => {
    run(p, st, Math.min(st.n, max), box);
    const xd = resolve(p.x, st) || xd0;
    const bins = p.discrete ? Math.round(xd[1] - xd[0]) + 1 : p.bins || 40;
    const lo = p.discrete ? xd[0] - 0.5 : xd[0], hi = p.discrete ? xd[1] + 0.5 : xd[1];
    const w = (hi - lo) / bins;
    const counts = new Array(bins).fill(0);
    for (const v of box.values) { const b = Math.floor((v - lo) / w); if (b >= 0 && b < bins) counts[b]++; }
    const n = box.values.length;
    const ref = resolve(p.reference, st);
    let ymax = Math.max(4, ...counts);
    if (ref && n) for (let i = 0; i < bins; i++) ymax = Math.max(ymax, ref(lo + (i + 0.5) * w) * n * w);
    plot.setDomain({ x: [lo, hi], y: [0, ymax * 1.12] });
    const g = plot.layer('main');
    const t = resolve(p.tail, st);
    const centers = counts.map((_, i) => lo + (i + 0.5) * w);
    const inTail = x => t && (t.dir === 'le' ? x <= t.from : t.dir === 'abs' ? Math.abs(x - (t.center ?? 0)) >= Math.abs(t.from - (t.center ?? 0)) - 1e-12 : x >= t.from);
    const bars = plot.bars(g, centers, counts, { width: w, color: centers.map(x => (inTail(p.discrete ? x : x + (t?.dir === 'le' ? w / 2 : -w / 2)) ? 'var(--accent)' : 'var(--s2)')), gap: bins > 60 ? 0.5 : 2, maxPx: 60, tipFn: i => `${p.discrete ? num(centers[i]) : `${num(centers[i] - w / 2, 2)} to ${num(centers[i] + w / 2, 2)}`}: <b>${counts[i]}</b> of ${n}` });
    bars.forEach(bar => { if (bar?.getAttribute('fill') === 'var(--accent)') bar.classList.add('marked'); });
    if (ref && n) {
      const xs = [], ys = [];
      if (p.discrete) for (let k = Math.round(xd[0]); k <= xd[1]; k++) { xs.push(k); ys.push(ref(k) * n); }
      else for (let i = 0; i <= 200; i++) { const x = lo + ((hi - lo) * i) / 200; xs.push(x); ys.push(ref(x) * n * w); }
      if (p.discrete) plot.dots(g, xs, ys, { r: 3.5, color: 'var(--foreground)' }); else plot.line(g, xs, ys, { color: 'var(--foreground)', width: 1.5, dash: '5 4' });
    }
    (resolve(p.marks, st) || []).forEach((m, i) => plot.vline(g, m.x, { color: m.color ?? 'var(--foreground)', label: m.label, labelY: i, dash: m.dash ? '5 4' : '' }));
    const sum = summarise(p, st, box.values);
    if (sampleEl) sampleEl.innerHTML = box.lastSample && n ? `<span class="muted">${p.sampleLabel}:</span> ${box.lastSample.slice(0, 40).map(v => (typeof v === 'number' ? num(v, p.sampleDigits ?? 1) : v)).join(p.sampleJoin ?? ', ')}${box.lastSample.length > 40 ? ' …' : ''} <span class="muted">→ ${p.statLabel || 'statistic'} = <b>${num(sum.last, 3)}</b></span>` : `<span class="muted">${p.sampleLabel}: press a button below to draw one.</span>`;
    let txt = `<span><b>${n.toLocaleString('en-US')}</b> replicates</span>`;
    if (n > 1) txt += `<span>mean <b>${num(sum.mean, 3)}</b></span><span>SD <b>${num(sum.sd, 3)}</b></span>`;
    if (t && n) txt += `<span class="hl">${t.label || 'in the shaded tail'}: <b>${sum.tailCount}</b> of ${n} = <b>${num(sum.tailFrac, 4)}</b></span>`;
    f.readout.innerHTML = txt;
    plot.placeAnnotations();
    return sum;
  };
  const emit = () => api?.emit({ ...st, ...summarise(p, st, box.values) });
  const ctl = buildControls(f.controls, p.controls, st, () => { st.n = 0; render(); emit(); });
  const row = h('div', { class: 'w-buttons' });
  for (const b of p.batches || [1, 100, 1000]) row.append(button(`+${b.toLocaleString('en-US')}`, () => { st.n = Math.min(max, st.n + b); render(); emit(); }, 'small'));
  row.append(button('Reset', () => { st.n = 0; render(); emit(); }, 'small ghost'));
  f.controls.append(row);
  const stopResize = fitPlots(f.plot, render, plot);
  emit();
  return {
    getState: () => ({ ...st, ...summarise(p, st, box.values) }),
    setState(patch) { Object.assign(st, patch); ctl.sync(); render(); emit(); },
    destroy() { stopResize(); },
  };
}

export default { name: 'sim', defaults, derive, create };
