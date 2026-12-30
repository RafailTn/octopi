// table2x2: an editable 2x2 table with the hypergeometric distribution of its
// top-left cell (margins fixed) and Fisher's exact p-value.
//
// params: { a, b, c, d, rows: ['In subfamily', 'Other copies'], cols: ['Hit', 'Not a hit'],
//           alternative: 'greater' | 'less' | 'two-sided', editable: true | ['a','b'] | false,
//           max: largest cell value allowed, showDist: true, lockMargins: false }
// With lockMargins, the learner moves only cell a and the other cells follow.
// state out: { a, b, c, d, p, oddsRatio, hitRate, baseRate, enrichment, minP }

import { fitPlots, Plot, frame } from './plot.js';
import { h } from '../runtime/dom.js';
import { num } from '../runtime/md.js';
import { fisherExact } from '../../engine/tests.js';

const defaults = p => ({ a: p.a ?? 3, b: p.b ?? 0, c: p.c ?? 24, d: p.d ?? 383 });

function derive(p, st) {
  const { a, b, c, d } = st;
  const alt = p.alternative || 'greater';
  const r = fisherExact([[a, b], [c, d]], alt);
  const N = a + b + c + d;
  const hitRate = a + b ? a / (a + b) : NaN, baseRate = N ? (a + c) / N : NaN;
  // the smallest p any table with these margins could give (most extreme a)
  const [lo, hi] = r.support;
  const ext = alt === 'less' ? lo : hi;
  const minP = fisherExact([[ext, a + b - ext], [a + c - ext, d + (ext - a)]], alt).p;
  return { p: r.p, oddsRatio: r.oddsRatio, hitRate, baseRate, enrichment: hitRate / baseRate, minP, N, expected: r.dist.mean };
}

function create(el, p, api) {
  const st = defaults(p);
  const f = frame(el, 'table2x2');
  const rows = p.rows || ['Group', 'Everything else'], cols = p.cols || ['Hit', 'Not a hit'];
  const editable = p.editable === undefined ? true : p.editable;
  const canEdit = k => (p.lockMargins ? k === 'a' : editable === true || (Array.isArray(editable) && editable.includes(k)));
  const inputs = {};
  const cell = k => {
    const input = h('input', { type: 'number', min: 0, max: p.max || 9999, step: 1, value: st[k], 'aria-label': `cell ${k}`, disabled: !canEdit(k) });
    input.addEventListener('input', () => {
      const v = Math.max(0, Math.round(Number(input.value) || 0));
      if (p.lockMargins) {
        const r1 = st.a + st.b, c1 = st.a + st.c, N = st.a + st.b + st.c + st.d;
        const lo = Math.max(0, r1 + c1 - N), hi = Math.min(r1, c1), a = Math.min(hi, Math.max(lo, v));
        Object.assign(st, { a, b: r1 - a, c: c1 - a, d: N - r1 - c1 + a });
      } else st[k] = v;
      render(); emit();
    });
    inputs[k] = input;
    return h('td', {}, input);
  };
  const tot = { r1: h('td', { class: 'tot' }), r2: h('td', { class: 'tot' }), c1: h('td', { class: 'tot' }), c2: h('td', { class: 'tot' }), n: h('td', { class: 'tot' }) };
  const table = h('table', { class: 'grid2' },
    h('thead', {}, h('tr', {}, h('th', {}), h('th', {}, cols[0]), h('th', {}, cols[1]), h('th', { class: 'tot' }, 'Total'))),
    h('tbody', {},
      h('tr', {}, h('th', {}, rows[0]), cell('a'), cell('b'), tot.r1),
      h('tr', {}, h('th', {}, rows[1]), cell('c'), cell('d'), tot.r2),
      h('tr', {}, h('th', { class: 'tot' }, 'Total'), tot.c1, tot.c2, tot.n)));
  f.root.insertBefore(table, f.plot);
  const plot = p.showDist === false ? null : new Plot(f.plot, { width: p.width || 640, height: 220, x: [0, 1], y: [0, 1], xLabel: `${cols[0]} count in "${rows[0]}" if the two rows shared one rate`, yLabel: 'probability' });

  const render = () => {
    const { a, b, c, d } = st;
    for (const k of 'abcd') if (document.activeElement !== inputs[k]) inputs[k].value = st[k];
    tot.r1.textContent = a + b; tot.r2.textContent = c + d; tot.c1.textContent = a + c; tot.c2.textContent = b + d; tot.n.textContent = a + b + c + d;
    const r = derive(p, st);
    if (plot) {
      const fx = fisherExact([[a, b], [c, d]], p.alternative || 'greater');
      const [lo, hi] = fx.support, ks = [], ps = [];
      for (let k = lo; k <= hi; k++) { ks.push(k); ps.push(fx.dist.pdf(k)); }
      plot.setDomain({ x: [lo - 0.6, Math.max(hi, lo + 3) + 0.6], y: [0, Math.max(...ps) * 1.15] });
      const alt = p.alternative || 'greater', pObs = fx.dist.pdf(a);
      const ext = k => (alt === 'greater' ? k >= a : alt === 'less' ? k <= a : fx.dist.pdf(k) <= pObs * (1 + 1e-7));
      const g = plot.layer('main');
      plot.bars(g, ks, ps, { color: ks.map(k => (ext(k) ? 'var(--accent)' : 'var(--s2)')), tipFn: i => `P(${ks[i]}) = <b>${num(ps[i], 4)}</b>` });
      plot.vline(g, a, { label: `observed: ${a}`, dash: '5 4' });
    }
    f.readout.innerHTML = `<span>rate in "${rows[0]}" <b>${num(100 * r.hitRate, 1)}%</b></span><span>overall rate <b>${num(100 * r.baseRate, 1)}%</b></span><span>ratio <b>${num(r.enrichment, 2)}×</b></span><span class="hl">Fisher p (${p.alternative || 'greater'}) = <b>${num(r.p, 4)}</b></span>`;
  };
  const emit = () => api?.emit({ ...st, ...derive(p, st) });
  const stopResize = plot ? fitPlots(f.plot, render, plot) : null;
  if (!plot) render();
  emit();
  return {
    getState: () => ({ ...st, ...derive(p, st) }),
    setState(patch) { Object.assign(st, patch); render(); emit(); },
    destroy() { stopResize?.(); },
  };
}

export default { name: 'table2x2', defaults, derive, create };
