// code: a read-only excerpt of the learner's own code (or their notes' code),
// with line numbers and optional highlighted lines.
//
// params: { file: 'name.py' (under content/snippets/), text, highlight: [line numbers], caption, start: first line number }

import { h } from '../runtime/dom.js';

const defaults = () => ({});
const derive = () => ({});

function create(el, p, api) {
  const root = h('div', { class: 'w code' });
  const pre = h('pre', {});
  if (p.caption) root.append(h('div', { class: 'code-caption', text: p.caption }));
  root.append(pre);
  el.append(root);
  const show = text => {
    const hi = new Set(p.highlight || []);
    const start = p.start || 1;
    pre.replaceChildren(...text.replace(/\n$/, '').split('\n').map((l, i) => h('span', { class: `code-line${hi.has(i + start) ? ' hl' : ''}` }, h('span', { class: 'ln' }, String(i + start)), h('span', { class: 'src' }, l || ' '))));
  };
  if (p.text) show(p.text);
  else if (p.file) fetch(`/octopi/content/snippets/${p.file}`).then(r => (r.ok ? r.text() : `# missing snippet: ${p.file}`)).then(show).catch(() => show(`# could not load ${p.file}`));
  api?.emit({});
  return { getState: () => ({}), setState() {}, destroy() {} };
}

export default { name: 'code', defaults, derive, create };
