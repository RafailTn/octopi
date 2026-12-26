// Tiny DOM helpers shared by the shell and the widgets.

const SVG_NS = 'http://www.w3.org/2000/svg';

function apply(node, attrs, children) {
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') node.setAttribute('class', v);
    else if (k === 'html') node.innerHTML = v;
    else if (k === 'text') node.textContent = v;
    else if (k === 'style' && typeof v === 'object') { for (const [sk, sv] of Object.entries(v)) { if (sk.startsWith('--')) node.style.setProperty(sk, sv); else node.style[sk] = sv; } }
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    node.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return node;
}

export const h = (tag, attrs, ...children) => apply(document.createElement(tag), attrs, children);
export const s = (tag, attrs, ...children) => apply(document.createElementNS(SVG_NS, tag), attrs, children);
export const clear = node => { while (node.firstChild) node.firstChild.remove(); return node; };

// A labelled range slider. Returns { el, get value, set(v) }.
export function slider({ label, min, max, step = 1, value, format = v => String(v), onInput }) {
  const out = h('output', { text: format(value) });
  const input = h('input', { type: 'range', min, max, step, value, 'aria-label': label });
  input.addEventListener('input', () => { out.textContent = format(Number(input.value)); onInput?.(Number(input.value)); });
  const el = h('label', { class: 'ctl' }, h('span', { class: 'ctl-label', html: label }), input, out);
  return {
    el, input,
    get value() { return Number(input.value); },
    set(v) { input.value = v; out.textContent = format(Number(input.value)); },
  };
}

export function button(label, onClick, cls = '') {
  return h('button', { class: `btn ${cls}`.trim(), type: 'button', onClick }, label);
}

export function select({ label, options, value, onChange }) {
  const sel = h('select', { 'aria-label': label }, options.map(o => {
    const opt = typeof o === 'object' ? o : { value: o, label: o };
    return h('option', { value: opt.value, selected: String(opt.value) === String(value) }, opt.label);
  }));
  sel.addEventListener('change', () => onChange?.(sel.value));
  return { el: h('label', { class: 'ctl' }, h('span', { class: 'ctl-label', html: label }), sel), input: sel, get value() { return sel.value; }, set(v) { sel.value = v; } };
}
