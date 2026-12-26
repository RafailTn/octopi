// Shared control handling for widgets. A control spec is one of
//   { id, label, min, max, step, value, format }          slider
//   { id, label, options: [..] | [{value,label}], value } select
//   { id, label, type: 'toggle', value }                  checkbox
//   { id, label, type: 'button' }                         counter that increments on click
//   { id, label, type: 'stepper', min, max, value, interval }   a frame number with previous, next and play/pause.
//       Motion only starts on Play and can be paused; with reduced motion, Play jumps to the last frame.
// Control values live in the widget state under their id.

import { h, slider, select, button } from '../runtime/dom.js';
import { renderInline, num } from '../runtime/md.js';

export function controlDefaults(controls = []) {
  const st = {};
  for (const c of controls) st[c.id] = c.type === 'button' ? 0 : c.type === 'stepper' ? c.value ?? c.min ?? 0 : c.value ?? (c.options ? (typeof c.options[0] === 'object' ? c.options[0].value : c.options[0]) : c.min ?? 0);
  return st;
}

export function buildControls(container, controls = [], state, onChange) {
  const refs = {};
  for (const c of controls) {
    if (c.type === 'button') {
      const b = button(c.label, () => { state[c.id] = (state[c.id] || 0) + 1; onChange(c.id); }, c.primary ? 'small primary' : 'small');
      b.dataset.ctl = c.id;
      refs[c.id] = { set() {} };
      container.append(b);
    } else if (c.type === 'stepper') {
      const lo = c.min ?? 0, hi = c.max ?? 10;
      const out = h('output', { text: `${state[c.id]} / ${hi}` });
      let timer = null;
      const stop = () => { clearInterval(timer); timer = null; play.textContent = 'Play'; };
      const set = v => { state[c.id] = Math.max(lo, Math.min(hi, v)); out.textContent = `${state[c.id]} / ${hi}`; onChange(c.id); };
      const prev = button('◀', () => { stop(); set(state[c.id] - 1); }, 'small');
      const next = button('▶', () => { stop(); set(state[c.id] + 1); }, 'small');
      const play = button('Play', () => {
        if (timer) return stop();
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return set(hi);
        if (state[c.id] >= hi) set(lo);
        play.textContent = 'Pause';
        timer = setInterval(() => { if (!document.body.contains(play) || state[c.id] >= hi) return stop(); set(state[c.id] + 1); }, c.interval || 450);
      }, 'small');
      prev.setAttribute('aria-label', `previous ${c.label}`); next.setAttribute('aria-label', `next ${c.label}`);
      container.append(h('span', { class: 'ctl stepper' }, h('span', { class: 'ctl-label', html: renderInline(c.label) }), prev, next, play, out));
      refs[c.id] = { set(v) { out.textContent = `${v} / ${hi}`; } };
    } else if (c.type === 'toggle') {
      const input = h('input', { type: 'checkbox', checked: Boolean(state[c.id]) });
      input.addEventListener('change', () => { state[c.id] = input.checked; onChange(c.id); });
      container.append(h('label', { class: 'ctl toggle' }, input, h('span', { html: renderInline(c.label) })));
      refs[c.id] = { set(v) { input.checked = Boolean(v); } };
    } else if (c.options) {
      const numeric = c.options.every(o => typeof (typeof o === 'object' ? o.value : o) === 'number');
      const sel = select({ label: renderInline(c.label), options: c.options, value: state[c.id], onChange: v => { state[c.id] = numeric ? Number(v) : v; onChange(c.id); } });
      container.append(sel.el);
      refs[c.id] = sel;
    } else {
      const digits = c.digits ?? (String(c.step ?? 1).split('.')[1] || '').length;
      const sl = slider({ label: renderInline(c.label), min: c.min, max: c.max, step: c.step ?? 1, value: state[c.id], format: c.format || (v => num(v, digits)), onInput: v => { state[c.id] = v; onChange(c.id); } });
      sl.input.dataset.ctl = c.id;
      container.append(sl.el);
      refs[c.id] = sl;
    }
  }
  return { sync() { for (const c of controls) refs[c.id]?.set(state[c.id]); } };
}

export const resolve = (v, ...args) => (typeof v === 'function' ? v(...args) : v);
