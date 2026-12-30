// Visual-novel dialogs: a speaker standing large at the side, a name plate and
// a text box whose lines type out one at a time. Click, Enter or Space finishes
// the line or moves to the next; after the last line the choices appear.
// With reduced motion each line appears whole. A screen reader hears each line
// once, whole, from a hidden live copy.
//
// A line is a string (spoken by the speaker) or { text, narr: true } (narration,
// set in italics). A speaker is { name, art: { src, fill }, voice } or null;
// the voice (cast.js) sets how fast the text types and how long it rests at
// punctuation.

import { h, clear, button } from '../../app/runtime/dom.js';
import { renderInline } from '../../app/runtime/md.js';
import { reducedMotion } from '../../app/widgets/draw2d.js';
import { bossFigure } from './boss-portrait.js';
import { prefs } from './preferences.js';
import { residentPortrait } from './operator.js';

const PACE = 22, PAUSE = 140;

const lineOf = l => (typeof l === 'string' ? { text: l } : l);

// Hand control back synchronously. Let only the old backdrop dissolve behind
// the next speaker, without retaining a second copy of the lesson or its inputs.
export function fadeScene(root) {
  const stage = root?.closest('.world-stage');
  if (!stage?.animate || prefs.reduced || reducedMotion()) return;
  const scrim = root.querySelector(':scope > .vn-scrim');
  const shade = getComputedStyle(scrim || root);
  const veil = h('div', { class: 'island-return', 'aria-hidden': 'true' });
  if (root === stage) veil.classList.add('from-riddle');
  if (scrim || root.classList.contains('world-overlay')) {
    veil.style.background = shade.background;
    veil.style.imageRendering = shade.imageRendering;
  }
  stage.querySelector(':scope > .island-return')?.remove();
  stage.append(veil);
  const fade = veil.animate([{ opacity: shade.opacity }, { opacity: 0 }], { duration: 180, easing: 'ease-out' });
  fade.onfinish = fade.oncancel = () => veil.remove();
}

// Types text into el in the speaker's rhythm; returns { done(), finish() }.
export function typeInto(el, text, onEnd, { pace = PACE, pause = PAUSE } = {}) {
  if (reducedMotion() || prefs.reduced || prefs.speed==='Instant' || !pace) { el.textContent = text; onEnd?.(); return { done: () => true, finish() {} }; }
  if (prefs.speed==='Fast') { pace*=.4; pause*=.4; }
  let i = 0, timer = 0, ended = false;
  const end = () => { if (ended) return; ended = true; clearTimeout(timer); el.textContent = text; onEnd?.(); };
  const tick = () => {
    i += 1;
    el.textContent = text.slice(0, i);
    if (i >= text.length) return end();
    const c = text[i - 1], next = text[i];
    const rest = /[.?…:]/.test(c) && next === ' ' ? pause : c === ',' || c === ';' ? pause * 0.45 : 0;
    timer = setTimeout(tick, pace + rest);
  };
  timer = setTimeout(tick, pace);
  return { done: () => ended, finish: end };
}

export function portraitOf(sp, cls) {
  if (sp?.residentId) return h('img', { class: cls + ' remnant-portrait', alt: '',
    src: residentPortrait(sp.residentId,sp.emptyHand) });
  if (!sp?.art) return null;
  if (sp.art.boss) return bossFigure(sp.art.boss,cls);
  if (sp.art.image) return h('img',{class:cls,alt:'',src:sp.art.image});
  const { src, fill } = sp.art;
  return h('span', { class: `mask-art ${cls}`, 'aria-hidden': 'true',
    style: { '--img': `url(${src})`, '--pc': `var(${fill})` },
  }, h('i', {}), h('i', {}), h('i', {}));
}

// The world's dialog. Use show() to enter a scene and reply() for another
// turn with the same speaker, backdrop and close handler.
export function vnDialog(host, { onClose }) {
  let lines = [], at = 0, typing = null, isOpen = false, speaker = null, after = null, farewell = null;
  const portrait = h('div', { class: 'vn-portrait' });
  const name = h('div', { class: 'vn-name' });
  const title = h('div', { class: 'vn-title' });
  const text = h('p', { class: 'vn-text', 'aria-hidden': 'true' });
  const live = h('p', { class: 'sr-only', 'aria-live': 'polite' });
  const more = h('span', { class: 'vn-more', 'aria-hidden': 'true' }, '▼');
  const choices = h('div', { class: 'vn-choices' });
  const box = h('div', { class: 'vn-box', tabindex: 0 }, name, title, text, live, more, choices);
  const leave = button('Leave', () => {
    // “Not now” still plays the keeper's farewell. Leave exits directly.
    farewell = null;
    controller.close();
  }, 'ghost small vn-leave');
  clear(host).append(h('div', { class: 'vn-scrim' }), portrait, box, leave);
  host.classList.add('vn');

  function render() {
    box.scrollTop = 0;
    const l = lineOf(lines[at]);
    text.classList.toggle('narr', Boolean(l.narr));
    more.hidden = true; choices.hidden = true;
    // Render lesson markup once. Plain lines still type letter by letter,
    // but a formula must stay intact, including its accessible MathML.
    if (l.inline) live.innerHTML = renderInline(l.text);
    else live.textContent = l.text;
    const complete = () => {
      if (!isOpen || !host.isConnected) return;
      l.onRead?.();
      if (at < lines.length - 1) { more.hidden = false; return; }
      choices.hidden = false;
      // On a short screen the end of the line may fill the entire box.
      // Keep that text in view until the player tabs or advances to the choices.
      const first = choices.querySelector('button:enabled');
      if (first && first.getBoundingClientRect().bottom <= Math.min(innerHeight, box.getBoundingClientRect().bottom)) {
        first.focus({ preventScroll: true });
      }
    };
    if (live.childElementCount) {
      text.replaceChildren(...live.cloneNode(true).childNodes);
      typing = null;
      complete();
    } else {
      typing = typeInto(text, live.textContent, complete, l.narr ? {} : speaker?.voice || {});
    }
  }
  function advance() {
    if (!isOpen) return;
    if (typing && !typing.done()) return typing.finish();
    if (at < lines.length - 1) { at += 1; render(); }
    else choices.querySelector('button:enabled')?.focus();
  }
  box.addEventListener('click', e => { if (!e.target.closest('.btn')) advance(); });
  box.addEventListener('keydown', e => {
    if (e.target.closest('button, summary, input, select, textarea, a[href]')) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); advance(); }
  });

  function showTurn(opts) {
    isOpen = false;
    typing?.finish();
    isOpen = true;
    farewell = opts.farewell || null;
    leave.hidden = !speaker || opts.closeLabel === null;
    name.textContent = speaker?.name || opts.title || '';
    title.textContent = speaker?.name && opts.title && opts.title !== speaker.name ? opts.title : '';
    title.hidden = !title.textContent;
    host.setAttribute('aria-label', opts.title || speaker?.name || 'Dialog');
    lines = (opts.lines || []).filter(Boolean);
    if (!lines.length) lines = [''];
    at = 0;
    choices.replaceChildren(...(opts.actions || []).filter(Boolean));
    if (opts.report) choices.prepend(opts.report);
    if (opts.closeLabel !== null) choices.append(button(opts.closeLabel || 'Close', () => controller.close(), 'ghost'));
    if (opts.debrief) choices.append(opts.debrief);
    render();
    box.focus({ preventScroll: true });
  }

  const controller = {
    reply(opts) { if (isOpen) showTurn(opts); },
    // show({ title, speaker, lines, actions, closeLabel, farewell, onClose }): actions
    // are buttons; a close button is added unless closeLabel is null
    show(opts) {
      after = opts.onClose || null;
      speaker = opts.speaker;
      clear(portrait);
      host.classList.toggle('has-speaker', Boolean(speaker?.art || speaker?.residentId));
      const pic = portraitOf(speaker, 'vn-figure');
      if (pic) portrait.append(pic);
      host.hidden = false;
      // restart the entrance animation
      host.classList.remove('vn-in'); void host.offsetWidth; host.classList.add('vn-in');
      showTurn(opts);
      box.scrollIntoView({ block: 'nearest' });
    },
    close(animate = true) {
      if (!isOpen) return;
      // Declining a commission gives the keeper one last line before we leave.
      if (farewell) return showTurn({ lines: [farewell] });
      isOpen = false;
      typing?.finish();
      if (animate) fadeScene(host);
      host.hidden = true;
      const then = after; after = null;
      onClose?.();
      then?.();
    },
    // close without running the dialog's own onClose (an action took over)
    dismiss() { after = farewell = null; this.close(false); },
    get open() { return isOpen; },
  };
  return controller;
}

// The riddle line above a step on a standalone page: the setter's portrait,
// name plate and the line typed out. frame is { text, speaker } or a string.
export function riddleFrame(frame) {
  const f = typeof frame === 'string' ? { text: frame } : frame;
  const sp = f.speaker;
  const text = h('p', { class: 'vn-text narr', 'aria-hidden': 'true' });
  const el = h('div', { class: `riddle-vn${sp?.art ? ' has-speaker' : ''}` },
    portraitOf(sp, 'riddle-vn-figure'),
    h('div', { class: 'vn-box' },
      sp?.name ? h('div', { class: 'vn-name' }, sp.name) : null,
      text,
      h('p', { class: 'sr-only' }, f.text)));
  const t = typeInto(text, f.text, null, { pace: 14, pause: 60 });
  el.addEventListener('click', () => t.finish());
  return el;
}
