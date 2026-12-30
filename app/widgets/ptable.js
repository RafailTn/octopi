// ptable: ranked p-values against the Benjamini-Hochberg line p(k) <= (k/m) q,
// with optional Bonferroni and raw thresholds.
//
// params: { p: [...], q0: 0.1, qMax: 1, labels: [...], zoom: number of smallest p-values to show (default all),
//           showBonferroni, showRaw: 0.05, draggableQ: true, log: false }
// state out: { q, rejections, threshold, bonferroni, raw, minQ }

import { fitPlots, Plot, frame } from './plot.js';
import { slider, h } from '../runtime/dom.js';
import { num } from '../runtime/md.js';
import { bh, bhRejections } from '../../engine/tests.js';

const defaults = p => ({ q: p.q0 ?? 0.1, zoom: p.zoom || p.p.length });

function derive(p, st) {
  const r = bhRejections(p.p, st.q), m = p.p.length;
  const alpha = p.showRaw ?? 0.05;
  return { rejections: r.k, threshold: r.threshold, bonferroni: p.p.filter(x => x <= alpha / m).length, raw: p.p.filter(x => x < alpha).length, minQ: Math.min(...bh(p.p)), m };
}

function create(el, p, api) {
  const st = defaults(p);
  const f = frame(el, 'ptable');
  const m = p.p.length;
  const order = p.p.map((_, i) => i).sort((i, j) => p.p[i] - p.p[j]);
  const ps = order.map(i => p.p[i]);
  const qs = bh(p.p);
  const plot = new Plot(f.plot, { width: p.width || 640, height: p.height || 300, x: [0, m + 1], y: [0, 1], xLabel: 'rank k (smallest p first)', yLabel: 'p-value' });
  Plot.legend(f.plot, [{ label: 'BH line: (k / m) × q', color: 'var(--accent)' }, { label: 'called', color: 'var(--accent)', kind: 'dot called' }, { label: 'not called', color: 'var(--s2)', kind: 'dot' }]);

  const render = () => {
    const k = Math.min(m, Math.max(5, Math.round(st.zoom)));
    const ymax = Math.min(1, Math.max(ps[k - 1], (k / m) * st.q) * 1.1) || 1;
    plot.setDomain({ x: [0, k + 1], y: [0, ymax] });
    const g = plot.layer('main');
    const d = derive(p, st);
    plot.line(g, [0, k + 1], [0, ((k + 1) / m) * st.q], { color: 'var(--accent)', width: 2 });
    if (p.showRaw !== false) plot.hline(g, p.showRaw ?? 0.05, { dash: '5 4', color: 'var(--muted)', label: `raw p = ${p.showRaw ?? 0.05}` });
    if (p.showBonferroni) plot.hline(g, (p.showRaw ?? 0.05) / m, { dash: '2 3', color: 'var(--muted)', label: 'Bonferroni' });
    const xs = ps.slice(0, k).map((_, i) => i + 1);
    const dots = plot.dots(g, xs, ps.slice(0, k), {
      r: k > 120 ? 2.5 : 4, ring: k <= 120,
      color: xs.map(i => (i <= d.rejections ? 'var(--accent)' : 'var(--s2)')),
      tipFn: i => `${p.labels ? `${p.labels[order[i]]}<br>` : ''}rank ${i + 1} of ${m}<br>p = <b>${num(ps[i], 4)}</b><br>BH q = <b>${num(qs[order[i]], 3)}</b>`,
    });
    dots.slice(0, d.rejections).forEach(dot => dot?.classList.add('called'));
    f.readout.innerHTML = `<span>${m} tests</span><span>raw p &lt; ${p.showRaw ?? 0.05}: <b>${d.raw}</b></span>${p.showBonferroni ? `<span>Bonferroni: <b>${d.bonferroni}</b></span>` : ''}<span class="hl">BH at q = ${num(st.q, 2)}: <b>${d.rejections}</b> called</span>`;
    plot.placeAnnotations();
  };
  const emit = () => api?.emit({ ...st, ...derive(p, st) });
  const qs_ = p.draggableQ === false ? null : slider({ label: 'FDR level <i>q</i>', min: 0.01, max: p.qMax ?? 1, step: 0.01, value: st.q, format: v => num(v, 2), onInput: v => { st.q = v; render(); emit(); } });
  if (qs_) { qs_.input.dataset.ctl = 'q'; f.controls.append(qs_.el); }
  const zs = m > 30 && p.zoomable !== false ? slider({ label: 'show the smallest', min: 10, max: m, step: 1, value: st.zoom, format: v => `${v} of ${m}`, onInput: v => { st.zoom = v; render(); } }) : null;
  if (zs) f.controls.append(zs.el);
  const stopResize = fitPlots(f.plot, render, plot);
  emit();
  return {
    getState: () => ({ ...st, ...derive(p, st) }),
    setState(patch) { Object.assign(st, patch); qs_?.set(st.q); zs?.set(st.zoom); render(); emit(); },
    destroy() { stopResize(); },
  };
}

export default { name: 'ptable', defaults, derive, create };
