// A static solver report shared by lessons and review. Only fitted coefficients
// and point identities reach the report. The learner supplies both summaries.
import { h } from '../runtime/dom.js';

export function svmReport({ fits, points }) {
  const title = fit => 'C = ' + fit.C;
  const cards = fits.map(fit => h('section', { class: 'fit-card' },
    h('h3', {}, title(fit)),
    h('div', {}, 'w = (' + fit.w.map(x => x.toFixed(6)).join(', ') + ')'),
    h('strong', {}, 'Support point IDs'),
    h('div', {}, fit.support.map(i => i + 1).join(', '))));
  const table = h('table', {},
    h('caption', {}, 'Is this point a support vector?'),
    h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'ID'),
      h('th', { scope: 'col' }, '(x₁, x₂)'),
      fits.map(fit => h('th', { scope: 'col' }, title(fit))))),
    h('tbody', {}, points.map((point, i) => h('tr', {},
      h('th', { scope: 'row' }, i + 1), h('td', {}, '(' + point.join(', ') + ')'),
      fits.map(fit => fit.support.includes(i) ? h('td', {}, h('strong', {}, 'Yes')) : h('td', {}, 'No'))))));
  return h('div', { class: 'fit-report' },
    h('div', { class: 'fit-cards' }, cards),
    h('details', {}, h('summary', {}, 'Compare support status for all ' + points.length + ' points'),
      h('div', { class: 'fit-table', role: 'region', 'aria-label': 'Support status by point and fit', tabindex: 0 }, table)));
}
