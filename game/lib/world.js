// The walkable world: one island at a time, drawn on a canvas from the live
// theme colours. Arrow keys or WASD walk, Enter or Space talks to whatever
// Octopi faces, a click or tap walks there. Every place is also listed as a
// button under the map, so the island works without the canvas at all.
// With reduced motion Octopi jumps from tile to tile and nothing bobs.

import { h, clear, button } from '../../app/runtime/dom.js';
import * as P from '../runtime/progress.js';
import { onPalette } from '../../app/runtime/theme.js';
import { ticker, reducedMotion } from '../../app/widgets/draw2d.js';
import { generate, findPath, blockedFn, walkable, around, districtAt, TILE } from './worldgen.js';
import { islandInput, ISLAND_ORDER } from './world-data.js';
import { ISLANDS, keeperOf, creatureFor } from './story.js';
import { guardianOf, mobFor } from './bestiary.js';
import { engraveGround, glints } from './engrave.js';
import { scenery, keeperArt, octopiArt } from './scenery.js';
import * as Bank from './problems.js';
import * as UI from './ui.js';
import { tracks, unitEntries, unitKey, findLesson, findTrack } from '../../content/course.js';
import { cases } from '../../content/investigations.js';

const STEP_MS = 130, MAX_CREATURES = 5;
const DIRS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0], W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0] };
const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const STATUS = { new: 'Not started yet.', started: 'Started, not finished.', practised: 'Practised: under 80% right first time.', learned: 'Learned.', mastered: 'Retained through spaced review.' };

const maps = new Map();
export function islandMap(id) {
  if (!maps.has(id)) {
    const t = findTrack(id);
    maps.set(id, generate(...islandInput(t, { tracks, unitEntries, cases })));
  }
  return maps.get(id);
}

// ---- colours ---------------------------------------------------------------------
const hex = v => { const m = /^#([0-9a-f]{6})$/i.exec(v.trim()); return m ? [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16)) : null; };
const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
function colours() {
  const cs = getComputedStyle(document.documentElement);
  const get = (name, fb) => hex(cs.getPropertyValue(name)) || hex(fb);
  const bg = get('--background', '#1e1e2e'), fg = get('--text', '#cdd6f4');
  const blue = hex(cs.getPropertyValue('--blue')) || hex(cs.getPropertyValue('--cyan')) || get('--s2', '#89b4fa'), ok = get('--ok', '#a6e3a1'), note = get('--note', '#f9e2af');
  const rgb = c => `rgb(${c.join(',')})`;
  return {
    bg: rgb(bg), text: rgb(fg),
    water: mix(bg, blue, 0.3), wave: mix(bg, blue, 0.55),
    sand: mix(bg, note, 0.2), sandDot: mix(bg, note, 0.38),
    grass: mix(bg, ok, 0.16), grassDot: mix(bg, ok, 0.32),
    path: mix(bg, fg, 0.13), pathEdge: mix(bg, fg, 0.2),
    rock: mix(bg, fg, 0.34), rockTop: mix(bg, fg, 0.48),
    canopy: mix(bg, ok, 0.5), canopyDark: mix(bg, ok, 0.32), trunk: mix(bg, note, 0.45),
    reed: mix(bg, ok, 0.6), plank: mix(bg, note, 0.42), plankEdge: mix(bg, note, 0.25),
    well: cs.getPropertyValue('--well').trim() || rgb(bg), raised: cs.getPropertyValue('--raised').trim() || rgb(bg),
    accent: cs.getPropertyValue('--accent-mark').trim() || '#f38ba8', bad: cs.getPropertyValue('--bad').trim() || '#f38ba8',
    okMark: cs.getPropertyValue('--ok').trim() || rgb(ok), noteMark: cs.getPropertyValue('--note').trim() || rgb(note),
    soft: cs.getPropertyValue('--text-soft').trim() || rgb(fg), line: cs.getPropertyValue('--line-strong').trim() || rgb(fg),
    mascot: cs.getPropertyValue('--mascot').trim() || '#1e66f5', s3: cs.getPropertyValue('--s3').trim() || '#cba6f7',
    s5: cs.getPropertyValue('--s5').trim() || '#94e2d5', strong: cs.getPropertyValue('--text-strong').trim() || rgb(fg),
    // engraving lines: ink on paper in light themes, light scratches in dark ones
    ink: mix(bg, fg, 0.5), waveHi: mix(bg, fg, 0.75),
  };
}
const ringColour = (c, status) => ({ new: c.line, started: c.soft, practised: c.noteMark, learned: c.okMark, mastered: c.accent, soon: c.line })[status];
const noise = (x, y, k = 0) => { let n = (x * 374761393 + y * 668265263 + k * 2147483647) | 0; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

// ---- painted monsters on the canvas ------------------------------------------------
// The three masks of game/img/monsters/<id>.png, filled with the monster's
// theme colour like the CSS version, composed once per id and colour.
const sprites = new Map();
function monsterSprite(id, onReady) {
  if (!UI.PAINTED_MONSTERS.has(id)) return null;
  return sprite(`/octopi/game/img/monsters/${id}.png`, UI.monsterFill(id), onReady);
}
// Any three-mask picture, tinted with a palette variable; null until loaded
// (or if it fails to load, in which case the caller draws its plain shape).
function sprite(src, fillVar, onReady) {
  const cs = getComputedStyle(document.documentElement);
  const fill = hex(cs.getPropertyValue(fillVar)) || [200, 80, 80];
  const k = `${src}|${fill}`;
  if (sprites.has(k)) return sprites.get(k);
  sprites.set(k, null);
  const img = new Image();
  img.onload = () => {
    const n = img.height, out = document.createElement('canvas');
    out.width = out.height = n;
    const og = out.getContext('2d');
    const layers = [mix(fill, [21, 18, 15], 0.78), `rgb(${fill.join(',')})`, mix(fill, [255, 255, 255], 0.94)];
    layers.forEach((colour, i) => {
      const t = document.createElement('canvas');
      t.width = t.height = n;
      const tg = t.getContext('2d');
      tg.drawImage(img, -i * n, 0);
      tg.globalCompositeOperation = 'source-in';
      tg.fillStyle = colour;
      tg.fillRect(0, 0, n, n);
      og.drawImage(t, 0, 0);
    });
    sprites.set(k, out);
    onReady?.();
  };
  img.src = src;
  return null;
}

// ---- the island ------------------------------------------------------------------
// opts: { go, available, nextLesson, eligible, titleOf, rerender }
export function mountWorld(host, opts) {
  const { go, available } = opts;
  const saved = P.worldPos();
  const next = opts.nextLesson();
  const island = ISLAND_ORDER.includes(saved?.island) ? saved.island : next?.track || ISLAND_ORDER[0];
  const map = islandMap(island);
  const track = findTrack(island);
  const reduced = reducedMotion();

  // Gate guardians: district i is barred while any earlier checkpoint of this
  // track is below the pass mark. Closed gates stand in the ridge gaps.
  const barrier = i => P.unitBarrier(track, i);
  const lockedUnit = i => barrier(i) >= 0;
  const gates = map.districts.filter(d => d.unit > 0 && lockedUnit(d.unit))
    .flatMap(d => d.gate.map(g => ({ kind: 'gate', unit: d.unit, guard: barrier(d.unit), x: g.x, y: g.y })));
  const canOpen = id => available.has(id) && !P.lessonGate(id);
  const unitInfo = i => {
    const entries = unitEntries(track, track.units[i]).filter(Boolean);
    return { entries, done: entries.filter(l => P.isDone(l.id)).length, learned: entries.filter(l => ['learned', 'mastered'].includes(P.lessonStatus(l.id).status)).length };
  };
  // A guardian's state in words: passed, ready to face, or waiting.
  const guardState = i => {
    const cp = P.checkpointState(unitKey(track, i));
    return cp && cp.best >= P.PASS ? 'passed' : unitInfo(i).done >= 2 ? 'ready' : 'waiting';
  };
  const GUARD_FILL = { passed: '--s5', ready: '--s1', waiting: '--s2' };
  const mobName = id => mobFor(id)?.name || creatureFor(id);
  // The three-mask picture beside a dialog's title.
  const art = (src, fillVar) => h('span', { class: 'world-dialog-art', 'aria-hidden': 'true', style: { '--img': `url(${src})`, '--pc': `var(${fillVar})` } }, h('i', {}), h('i', {}), h('i', {}));


  // This island's monster stands by the next lesson of this island that can be
  // opened, or else at the first closed gate; creatures by keepers whose questions are due.
  const keepers = map.objects.filter(o => o.kind === 'keeper').sort((a, b) => Number(a.linked) - Number(b.linked));
  const nextKeeper = keepers.find(o => !o.linked && canOpen(o.id) && !P.isDone(o.id));
  const firstGate = gates[0] && map.objects.find(o => o.kind === 'guardian' && o.unit === gates[0].guard);
  const monster = { kind: 'monster', ...(nextKeeper ? nextKeeper.slot : firstGate ? { x: firstGate.x - 1, y: firstGate.y + 1 } : map.harbourSlot) };
  if (!nextKeeper && firstGate && !walkable(map, monster.x, monster.y)) Object.assign(monster, map.harbourSlot);
  const actors = [monster, ...gates];
  const seen = new Set();
  for (const k of keepers) {
    if (actors.length - gates.length > MAX_CREATURES || seen.has(k.id) || !available.has(k.id) || lockedUnit(k.unit)) continue;
    seen.add(k.id);
    const due = P.lessonStatus(k.id).due;
    if (due && !(k.slot.x === monster.x && k.slot.y === monster.y)) actors.push({ kind: 'creature', id: k.id, due, x: k.slot.x, y: k.slot.y });
  }
  const blocked = blockedFn(map, actors);
  const all = [...map.objects, ...actors];
  const objectAt = (x, y) => all.find(o => o.x === x && o.y === y) || null;

  // A saved spot that is now out of reach (behind a closed gate) sends Octopi back to the harbour.
  const reachable = p => Boolean(findPath(map, map.spawn, (a, b) => a === p.x && b === p.y, blocked));
  const start = saved?.island === island && !blocked(saved.x, saved.y) && reachable(saved) ? saved : map.spawn;
  const me = { x: start.x, y: start.y, vx: start.x, vy: start.y, face: [0, 1], from: null, t0: 0 };
  let queue = [], pending = null, held = null, cool = 0, dirty = true, open = false, clock = 0;
  P.setWorldPos({ island, x: me.x, y: me.y });

  // ---- DOM
  const canvas = h('canvas', { class: 'world-canvas', tabindex: 0, role: 'img',
    'aria-label': `Map of ${ISLANDS[island].name}. Arrow keys or W A S D walk, Enter talks, or use the list of places below the map.` });
  const where = h('p', { class: 'world-where' });
  const prompt = h('p', { class: 'world-prompt', 'aria-live': 'polite', hidden: true });
  const dialog = h('div', { class: 'world-dialog', role: 'dialog', 'aria-modal': 'false', hidden: true });
  const stage = h('div', { class: 'world-stage' }, canvas, where, prompt, dialog);
  const places = h('details', { class: 'world-places' }, h('summary', {}, 'Places on this island'), placeList());
  const hud = h('div', { class: 'world-top' }, UI.worldHud({ ...opts, island, due: P.dueCount() }));
  clear(host).append(h('div', { class: 'world' }, hud, stage, places));
  let col = colours();
  const offPalette = onPalette(() => { col = colours(); dirty = true; });
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { dirty = true; }) : null;
  ro?.observe(stage);

  // ---- what things are called and what they do
  function label(o) {
    switch (o.kind) {
      case 'keeper': return `${cap(keeperOf(o.id))} · ${findLesson(o.id)?.title || o.id}`;
      case 'guardian': return `Gate guardian of ${track.units[o.unit].title} · ${guardState(o.unit)}`;
      case 'sign': return `Signpost · ${track.units[o.unit].title}`;
      case 'case': return `Investigation · ${cases[o.id]}`;
      case 'dock': return 'The dock · sail to another island';
      case 'pool': return 'The Tide Pool · uncork ink bottles';
      case 'camp': return 'Camp · choose your party';
      case 'monster': return `${P.gameView(island).monster} · the monster of ${ISLANDS[island].name}`;
      case 'gate': return `A barred gate · ${track.units[o.unit].title}`;
      case 'creature': return `${mobName(o.id)} with ${plural(o.due, 'riddle')} due`;
      default: return o.kind;
    }
  }

  function show(title, paras, actions, picture = null) {
    open = true;
    held = null; queue = []; pending = null;
    clear(dialog).append(
      picture,
      h('h2', {}, title),
      ...paras.filter(Boolean).map(t => h('p', {}, t)),
      h('div', { class: 'world-dialog-actions' }, ...actions.filter(Boolean), button('Close', close, 'ghost')));
    dialog.setAttribute('aria-label', title);
    dialog.hidden = false;
    dialog.querySelector('.btn')?.focus({ preventScroll: true });
  }
  function close() {
    open = false;
    dialog.hidden = true;
    canvas.focus({ preventScroll: true });
    dirty = true;
  }

  function interact(o) {
    me.face = [Math.sign(o.x - me.x), Math.sign(o.y - me.y)];
    dirty = true;
    const v = P.gameView(island);
    const pass = Math.round(P.PASS * 100);
    switch (o.kind) {
      case 'gate': {
        const g = track.units[o.guard], { done } = unitInfo(o.guard), cp = P.checkpointState(unitKey(track, o.guard));
        return show(`The way to ${track.units[o.unit].title} is barred`, [
          `The gate guardian of ${g.title} holds it shut. Score ${pass}% or more on that district's checkpoint to open it.`,
          cp ? `Best so far: ${Math.round(100 * cp.best)}%.` : done < 2 ? `The guardian waits until you have finished two lessons of ${g.title} (${done} so far).` : null,
        ], [done >= 2 ? button(`Face the guardian of ${g.title}`, () => go(`/checkpoint/${island}/${o.guard}`), 'primary') : null]);
      }
      case 'pool': return go('/pool');
      case 'camp': return go('/camp');
      case 'keeper': {
        const meta = findLesson(o.id), st = P.lessonStatus(o.id), gate = P.lessonGate(o.id), ok = available.has(o.id) && !gate, done = P.isDone(o.id);
        const bank = ok && done && Bank.hasBank(o.id);
        const settled = bank ? Object.values(P.trialState(o.id)).filter(Bank.settled).length : 0;
        return show(meta.title, [
          `${cap(keeperOf(o.id))} looks after this shelf.`,
          o.linked ? `This lesson belongs to ${findTrack(meta.track).title}; its keeper visits this district as well.` : null,
          gate ? `This shelf lies beyond the gate guardian of ${gate.title} in ${findTrack(gate.track).title}. Score ${pass}% or more on that checkpoint to open it.`
            : ok ? STATUS[st.status] + (st.due ? ` ${plural(st.due, 'riddle')} due in review.` : '') : 'The keeper is asleep: this lesson is not written yet.',
          bank ? `Trial: ${settled} of ${Bank.bankSize(o.id)} problems settled.` : null,
        ], [
          ok ? button(done ? 'Open the lesson again' : 'Open the lesson', () => go(`/lesson/${o.id}`), 'primary') : null,
          bank ? button(`Trial · ${plural(Bank.bankSize(o.id), 'problem')}`, () => go(`/trial/${o.id}`), 'ghost') : null,
        ]);
      }
      case 'guardian': {
        const u = track.units[o.unit], { done } = unitInfo(o.unit), cp = P.checkpointState(unitKey(track, o.unit));
        const nextU = track.units[o.unit + 1], passed = cp && cp.best >= P.PASS;
        const gd = guardianOf(track.id, o.unit);
        return show(`Gate guardian of ${u.title}`, [
          gd.look,
          done < 2 ? `The guardian waits until you have finished two lessons of this district (${done} so far).` : `Mixed riddles from across ${u.title}, chosen from the lessons you have finished.`,
          nextU ? (passed ? `You have passed: the way to ${nextU.title} is open.` : `Score ${pass}% or more and the guardian opens the way to ${nextU.title}.`) : null,
          cp ? `Best so far: ${Math.round(100 * cp.best)}%.` : null,
        ], [done >= 2 ? button('Face the guardian', () => go(`/checkpoint/${island}/${o.unit}`), 'primary') : null], gd.painted ? art(gd.img, GUARD_FILL[guardState(o.unit)]) : null);
      }
      case 'sign': {
        const u = track.units[o.unit], info = unitInfo(o.unit);
        return show(u.title, [`District ${o.unit + 1} of ${track.units.length} on ${ISLANDS[island].name}. ${info.learned} of ${plural(info.entries.length, 'lesson')} learned.`], []);
      }
      case 'case': {
        const c = P.caseState(o.id);
        return show(cases[o.id], [
          'An investigation: choose a method, calculate and defend a conclusion, on fresh simulated data each time. Only the calculation is graded.',
          c.runs ? (c.independent ? 'You have solved it unaided before.' : 'You have tried it before.') : null,
        ], [button('Investigate', () => go(`/case/${o.id}`), 'primary')]);
      }
      case 'dock':
        return show('The dock', [`You are on ${ISLANDS[island].name}. Where to?`],
          ISLAND_ORDER.map(id => {
            const b = button(`${ISLANDS[id].name} · ${findTrack(id).title}`, () => { const m = islandMap(id); P.setWorldPos({ island: id, ...m.spawn }); opts.rerender(); }, id === island ? 'ghost' : 'primary');
            if (id === island) b.disabled = true;
            return b;
          }));
      case 'monster':
        return show(v.monster, [v.epithet, `${v.hp} of ${v.maxHp} health left.`, `Every riddle from ${ISLANDS[island].name} that you answer right on the first try strikes it. Riddles coming back in review strike hardest.`], [
          nextKeeper ? button(`Next lesson here · ${findLesson(nextKeeper.id).title}`, () => go(`/lesson/${nextKeeper.id}`), 'primary')
            : firstGate ? button(`Face the guardian of ${track.units[firstGate.unit].title}`, () => go(`/checkpoint/${island}/${firstGate.unit}`), 'primary') : null,
          P.dueCount() ? button(`Review · ${P.dueCount()}`, () => go('/review'), 'ghost') : null,
        ]);
      case 'creature':
        const mob = mobFor(o.id);
        return show(mob ? `A ${mob.name}` : cap(creatureFor(o.id)), [
          `It carries ${plural(o.due, 'riddle')} from “${findLesson(o.id)?.title}” that ${o.due === 1 ? 'is' : 'are'} due for review.`,
          `A review session brings back every due riddle, ${P.dueCount()} in all, mixed together.`,
        ], [button('Answer the riddles', () => go('/review'), 'primary')], mob?.painted ? art(mob.img, '--s3') : null);
    }
  }

  // ---- moving
  function step(dx, dy) {
    me.face = [dx, dy];
    dirty = true;
    const nx = me.x + dx, ny = me.y + dy;
    if (blocked(nx, ny)) return false;
    me.from = { x: me.x, y: me.y };
    me.x = nx; me.y = ny; me.t0 = clock;
    if (reduced) { me.vx = nx; me.vy = ny; me.from = null; }
    cool = STEP_MS;
    P.setWorldPos({ island, x: me.x, y: me.y });
    return true;
  }
  function target() {
    const f = objectAt(me.x + me.face[0], me.y + me.face[1]);
    if (f) return f;
    for (const p of around(me.x, me.y)) { const o = objectAt(p.x, p.y); if (o) return o; }
    return null;
  }
  function walkTo(x, y, then = null) {
    pending = then;
    if (then) {
      if (Math.abs(then.x - me.x) + Math.abs(then.y - me.y) === 1) { pending = null; return interact(then); }
      const near = new Set(around(then.x, then.y).map(p => `${p.x},${p.y}`));
      queue = findPath(map, me, (a, b) => near.has(`${a},${b}`), blocked) || [];
    } else queue = blocked(x, y) ? [] : findPath(map, me, (a, b) => a === x && b === y, blocked) || [];
    if (!queue.length && then) pending = null;
  }
  // Jump straight beside a place and talk to it (the list of places).
  function travel(o) {
    const spot = around(o.x, o.y).map(p => ({ p, path: blocked(p.x, p.y) ? null : findPath(map, me, (a, b) => a === p.x && b === p.y, blocked) }))
      .filter(c => c.path).sort((a, b) => a.path.length - b.path.length)[0];
    if (!spot && !around(o.x, o.y).some(p => p.x === me.x && p.y === me.y)) return;   // out of reach, behind a closed gate
    if (spot) { me.x = me.vx = spot.p.x; me.y = me.vy = spot.p.y; me.from = null; queue = []; P.setWorldPos({ island, x: me.x, y: me.y }); }
    interact(o);
  }

  function placeList() {
    const groups = [{ title: 'Harbour', items: map.objects.filter(o => !('unit' in o) && o.kind !== 'case' || (o.kind === 'case' && !findLesson(o.id))) }];
    track.units.forEach((u, i) => groups.push({ title: u.title, items: map.objects.filter(o => o.unit === i || (o.kind === 'case' && findLesson(o.id) && map.objects.some(k => k.kind === 'keeper' && k.id === o.id && k.unit === i && !k.linked))) }));
    groups[0].items.push(...actors.filter(a => a.kind !== 'gate'));
    const unitOfGroup = i => i - 1;
    return h('div', { class: 'world-place-groups' }, groups.map((g, gi) => {
      const u = unitOfGroup(gi), bar = u >= 0 ? barrier(u) : -1;
      if (bar >= 0) {
        const gateObj = gates.find(x => x.unit === u) || null;
        return h('div', { class: 'world-place-group locked' }, h('h3', {}, g.title),
          h('p', { class: 'muted small' }, `Behind the gate guardian of ${track.units[bar].title}. Score ${Math.round(P.PASS * 100)}% on its checkpoint to open.`),
          gateObj && unitOfGroup(gi) === gates[0].unit ? h('ul', {}, h('li', {}, button(label(gateObj), () => travel(gateObj), 'link'))) : null);
      }
      return h('div', { class: 'world-place-group' }, h('h3', {}, g.title),
        h('ul', {}, g.items.map(o => h('li', {}, button(label(o), () => travel(o), 'link')))));
    }));
  }

  // ---- input
  const onKey = e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = e.target?.tagName;
    if (open) { if (e.key === 'Escape') { e.preventDefault(); close(); } return; }
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const onMap = e.target === canvas || e.target === document.body;
    if (DIRS[e.key] && onMap) {
      e.preventDefault();
      queue = []; pending = null;
      if (!held || held.key !== e.key) { held = { key: e.key, d: DIRS[e.key] }; if (cool <= 0) step(...held.d); }
    } else if ((e.key === 'Enter' || e.key === ' ') && onMap) {
      e.preventDefault();
      const o = target();
      if (o) interact(o);
    }
  };
  const onKeyUp = e => { if (held && (e.key === held.key || e.key.toLowerCase() === held.key.toLowerCase())) held = null; };
  const onBlur = () => { held = null; };
  const onPointer = e => {
    if (open) close();
    const r = canvas.getBoundingClientRect();
    const x = Math.floor((e.clientX - r.left + view.cx) / view.T), y = Math.floor((e.clientY - r.top + view.cy) / view.T);
    canvas.focus({ preventScroll: true });
    const o = objectAt(x, y);
    if (o) walkTo(o.x, o.y, o); else walkTo(x, y);
  };
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointerdown', onPointer);

  // ---- drawing
  const view = { T: 32, cx: 0, cy: 0 };
  let ground = null;
  function draw() {
    const w = stage.clientWidth, hh = canvas.clientHeight;
    if (!w || !hh) return;
    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(hh * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(hh * dpr); }
    const T = view.T = Math.max(26, Math.min(44, Math.floor(w / (map.width + 2))));
    const g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const mw = map.width * T, mh = map.height * T;
    view.cx = mw <= w ? (mw - w) / 2 : Math.max(0, Math.min(mw - w, (me.vx + 0.5) * T - w / 2));
    view.cy = mh <= hh ? (mh - hh) / 2 : Math.max(0, Math.min(mh - hh, (me.vy + 0.5) * T - hh / 2));
    g.fillStyle = col.water;
    g.fillRect(0, 0, w, hh);
    g.save();
    g.translate(-Math.round(view.cx), -Math.round(view.cy));
    const x0 = Math.max(0, Math.floor(view.cx / T) - 1), x1 = Math.min(map.width - 1, Math.ceil((view.cx + w) / T));
    const y0 = Math.max(0, Math.floor(view.cy / T) - 1), y1 = Math.min(map.height - 1, Math.ceil((view.cy + hh) / T));
    // the sea beyond the map edge
    for (let y = y0; y <= y1; y++) for (let x = Math.floor(view.cx / T) - 1; x <= Math.ceil((view.cx + w) / T); x++) if (x < 0 || x >= map.width) waves(g, x, y, T);
    // the ground is engraved once per tile size and palette, then copied
    if (!ground || ground.T !== T || ground.col !== col) {
      const layer = engraveGround(map, T, col, (cw, ch) => { const c = document.createElement('canvas'); c.width = Math.ceil(cw * dpr); c.height = Math.ceil(ch * dpr); c.getContext('2d').scale(dpr, dpr); return c; }, groundArt);
      ground = { T, col, layer };
    }
    g.drawImage(ground.layer, 0, 0, mw, mh);
    if (!reduced) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (map.tiles[y][x] === TILE.WATER) glints(g, x, y, T, clock, col);
    for (const o of all) if (o.x >= x0 && o.x <= x1 && o.y >= y0 && o.y <= y1) thing(g, o, T);
    octopus(g, (me.vx + 0.5) * T, (me.vy + 0.5) * T, T);
    g.restore();
  }
  // trees, crags and reeds as engraved sprites; the ground is engraved again
  // as each picture arrives, with code shapes until then
  function groundArt(name, x, y) {
    const n = { tree: 3, crag: 2 }[name], a = scenery(n ? `${name}-${Math.floor(noise(x, y, 7) * n)}` : name);
    return a ? sprite(a.src, a.fill, () => { ground = null; dirty = true; }) : null;
  }
  // a landmark's sprite, or null so the caller draws its shape
  function standing(g, a, cx, cy, size, lift = 0.6) {
    const sp = a && sprite(a.src, a.fill, () => { dirty = true; });
    if (!sp) return false;
    g.imageSmoothingQuality = 'high';
    g.drawImage(sp, cx - size / 2, cy - size * lift, size, size);
    return true;
  }
  function waves(g, x, y, T) {
    if (noise(x, y) < 0.25) { g.strokeStyle = col.wave; g.lineWidth = 1.5; g.beginPath(); const px = x * T + T * 0.25, py = y * T + T * 0.55; g.moveTo(px, py); g.quadraticCurveTo(px + T * 0.25, py - T * 0.15, px + T * 0.5, py); g.stroke(); }
  }
  function tile(g, t, x, y, T) {
    const px = x * T, py = y * T;
    const base = { [TILE.WATER]: col.water, [TILE.SAND]: col.sand, [TILE.GRASS]: col.grass, [TILE.PATH]: col.path, [TILE.ROCK]: col.grass, [TILE.TREE]: col.grass, [TILE.REED]: col.grass, [TILE.PLANK]: col.water }[t];
    g.fillStyle = base;
    g.fillRect(px, py, T + 0.5, T + 0.5);
    if (t === TILE.WATER) return waves(g, x, y, T);
    if (t === TILE.SAND || t === TILE.GRASS) {
      g.fillStyle = t === TILE.SAND ? col.sandDot : col.grassDot;
      for (let k = 0; k < 3; k++) if (noise(x, y, k) < 0.5) g.fillRect(px + noise(x, y, k + 3) * (T - 3), py + noise(x, y, k + 6) * (T - 3), 2, 2);
    } else if (t === TILE.PATH) {
      g.fillStyle = col.pathEdge;
      for (let k = 0; k < 2; k++) g.fillRect(px + noise(x, y, k) * (T - 4), py + noise(x, y, k + 2) * (T - 4), 3, 2);
    } else if (t === TILE.ROCK) {
      g.fillStyle = col.rock;
      g.beginPath(); g.moveTo(px + 2, py + T - 3); g.lineTo(px + T * 0.3, py + T * 0.25); g.lineTo(px + T * 0.7, py + T * 0.15); g.lineTo(px + T - 2, py + T - 3); g.closePath(); g.fill();
      g.fillStyle = col.rockTop;
      g.beginPath(); g.moveTo(px + T * 0.3, py + T * 0.25); g.lineTo(px + T * 0.7, py + T * 0.15); g.lineTo(px + T * 0.62, py + T * 0.45); g.closePath(); g.fill();
    } else if (t === TILE.TREE) {
      g.fillStyle = col.trunk; g.fillRect(px + T * 0.44, py + T * 0.6, T * 0.12, T * 0.32);
      g.fillStyle = col.canopyDark; g.beginPath(); g.arc(px + T / 2, py + T * 0.45, T * 0.36, 0, Math.PI * 2); g.fill();
      g.fillStyle = col.canopy; g.beginPath(); g.arc(px + T * 0.45, py + T * 0.4, T * 0.27, 0, Math.PI * 2); g.fill();
    } else if (t === TILE.REED) {
      g.strokeStyle = col.reed; g.lineWidth = 1.5; g.beginPath();
      for (const k of [0.3, 0.5, 0.7]) { g.moveTo(px + T * k, py + T * 0.85); g.lineTo(px + T * (k + (noise(x, y) - 0.5) * 0.2), py + T * 0.45); }
      g.stroke();
    } else if (t === TILE.PLANK) {
      g.fillStyle = col.plank; g.fillRect(px + 4, py, T - 8, T + 1);
      g.strokeStyle = col.plankEdge; g.lineWidth = 1;
      for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(px + 4, py + (k * T) / 4); g.lineTo(px + T - 4, py + (k * T) / 4); g.stroke(); }
    }
  }
  const bob = o => (reduced ? 0 : Math.sin(clock / 420 + o.x * 1.7 + o.y) * 1.6);
  function thing(g, o, T) {
    const cx = (o.x + 0.5) * T, cy = (o.y + 0.5) * T + bob(o), r = T * 0.36;
    g.lineWidth = 2.5;
    const ka = o.kind === 'keeper' ? keeperArt(keeperOf(o.id)) : null;
    if (ka && sprite(ka.src, ka.fill, () => { dirty = true; })) {
      const ok = available.has(o.id), status = ok ? P.lessonStatus(o.id).status : 'soon';
      g.globalAlpha = ok ? 1 : 0.5;
      // the status ring at its feet: dashed for a lesson linked to another island
      g.strokeStyle = ringColour(col, status); g.lineWidth = 3;
      if (o.linked) g.setLineDash([4, 3]);
      g.beginPath(); g.ellipse(cx, cy + r * 0.85, r * 1.05, r * 0.38, 0, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
      standing(g, ka, cx, cy, T * 1.2, 0.68);
      if (status === 'learned' || status === 'mastered') { g.fillStyle = ringColour(col, status); g.beginPath(); g.arc(cx + r, cy - r, r * 0.38, 0, Math.PI * 2); g.fill(); }
      g.globalAlpha = 1;
    } else if (o.kind === 'keeper') {
      const ok = available.has(o.id), status = ok ? P.lessonStatus(o.id).status : 'soon';
      g.globalAlpha = ok ? 1 : 0.5;
      g.fillStyle = col.raised; g.strokeStyle = ringColour(col, status);
      if (o.linked) g.setLineDash([4, 3]);
      g.beginPath(); g.roundRect(cx - r, cy - r, 2 * r, 2 * r, 6); g.fill(); g.stroke(); g.setLineDash([]);
      // an open book
      g.fillStyle = col.strong;
      g.beginPath(); g.moveTo(cx, cy + r * 0.45); g.lineTo(cx - r * 0.62, cy + r * 0.25); g.lineTo(cx - r * 0.62, cy - r * 0.4); g.lineTo(cx, cy - r * 0.2); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(cx, cy + r * 0.45); g.lineTo(cx + r * 0.62, cy + r * 0.25); g.lineTo(cx + r * 0.62, cy - r * 0.4); g.lineTo(cx, cy - r * 0.2); g.closePath(); g.fill();
      if (status === 'learned' || status === 'mastered') { g.fillStyle = ringColour(col, status); g.beginPath(); g.arc(cx + r, cy - r, r * 0.38, 0, Math.PI * 2); g.fill(); }
      g.globalAlpha = 1;
    } else if (o.kind === 'guardian' && guardianOf(track.id, o.unit).painted && sprite(guardianOf(track.id, o.unit).img, GUARD_FILL[guardState(o.unit)], () => { dirty = true; })) {
      const sp = sprite(guardianOf(track.id, o.unit).img, GUARD_FILL[guardState(o.unit)]), size = T * 1.3, st = guardState(o.unit);
      g.drawImage(sp, cx - size / 2, cy - size * 0.62, size, size);
      // state as a shape, not only a colour: a tick when passed, a dot when ready
      if (st !== 'waiting') {
        g.fillStyle = col.raised; g.strokeStyle = st === 'passed' ? col.okMark : col.accent; g.lineWidth = 2;
        g.beginPath(); g.arc(cx + r, cy - r, r * 0.38, 0, Math.PI * 2); g.fill(); g.stroke();
        g.beginPath();
        if (st === 'passed') { g.moveTo(cx + r * 0.82, cy - r); g.lineTo(cx + r * 0.95, cy - r * 0.85); g.lineTo(cx + r * 1.2, cy - r * 1.15); g.stroke(); }
        else { g.fillStyle = col.accent; g.arc(cx + r, cy - r, r * 0.14, 0, Math.PI * 2); g.fill(); }
      }
    } else if (o.kind === 'guardian') {
      const ready = unitInfo(o.unit).done >= 2, cp = P.checkpointState(unitKey(track, o.unit)), passed = cp && cp.best >= P.PASS;
      g.fillStyle = passed ? col.okMark : ready ? col.accent : col.raised; g.strokeStyle = passed ? col.okMark : col.line;
      g.beginPath(); g.moveTo(cx, cy - r * 1.1); g.lineTo(cx + r, cy); g.lineTo(cx, cy + r * 1.1); g.lineTo(cx - r, cy); g.closePath(); g.fill(); g.stroke();
    } else if (o.kind === 'sign' && standing(g, scenery('sign'), cx, cy, T * 1.05)) {
    } else if (o.kind === 'case' && standing(g, scenery('desk'), cx, cy, T * 1.15)) {
    } else if (o.kind === 'dock' && standing(g, scenery('dock'), cx, cy, T * 1.5, 0.55)) {
    } else if (o.kind === 'pool' && standing(g, scenery('pool'), cx, cy, T * 1.35, 0.55)) {
    } else if (o.kind === 'camp' && standing(g, scenery('camp'), cx, cy, T * 1.4)) {
    } else if (o.kind === 'gate' && standing(g, scenery('gate'), (o.x + 0.5) * T, (o.y + 0.5) * T, T * 1.15, 0.58)) {
    } else if (o.kind === 'sign') {
      g.fillStyle = col.trunk; g.fillRect(cx - 2, cy - r * 0.2, 4, r * 1.2);
      g.fillStyle = col.plank; g.strokeStyle = col.plankEdge; g.beginPath(); g.roundRect(cx - r, cy - r * 0.9, 2 * r, r * 0.9, 3); g.fill(); g.stroke();
    } else if (o.kind === 'case') {
      g.strokeStyle = col.s5; g.lineWidth = 3;
      g.beginPath(); g.arc(cx - r * 0.15, cy - r * 0.15, r * 0.55, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(cx + r * 0.25, cy + r * 0.25); g.lineTo(cx + r * 0.8, cy + r * 0.8); g.stroke();
    } else if (o.kind === 'dock') {
      g.fillStyle = col.plank; g.fillRect(o.x * T + 4, o.y * T, T - 8, T);
      g.fillStyle = col.trunk; g.fillRect(cx - r, cy - r * 0.2, 2 * r, r * 0.7);
      g.strokeStyle = col.strong; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy - r * 0.2); g.lineTo(cx, cy - r * 1.2); g.lineTo(cx + r * 0.7, cy - r * 0.5); g.closePath(); g.stroke();
    } else if (o.kind === 'pool') {
      g.fillStyle = col.wave; g.beginPath(); g.ellipse(cx, cy + r * 0.3, r * 1.1, r * 0.6, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = col.accent; g.beginPath(); g.roundRect(cx - r * 0.28, cy - r * 0.9, r * 0.56, r * 1.1, 3); g.fill();
      g.fillStyle = col.strong; g.fillRect(cx - r * 0.14, cy - r * 1.15, r * 0.28, r * 0.3);
    } else if (o.kind === 'camp') {
      g.fillStyle = col.accent; g.beginPath(); g.moveTo(cx, cy - r); g.lineTo(cx + r, cy + r * 0.8); g.lineTo(cx - r, cy + r * 0.8); g.closePath(); g.fill();
      g.fillStyle = col.well; g.beginPath(); g.moveTo(cx, cy - r * 0.2); g.lineTo(cx + r * 0.3, cy + r * 0.8); g.lineTo(cx - r * 0.3, cy + r * 0.8); g.closePath(); g.fill();
    } else if (o.kind === 'gate') {
      const px = o.x * T, py = o.y * T;
      g.fillStyle = col.rock; g.fillRect(px, py + T * 0.15, T, T * 0.12); g.fillRect(px, py + T * 0.7, T, T * 0.12);
      g.fillStyle = col.line;
      for (const k of [0.2, 0.5, 0.8]) g.fillRect(px + T * k - 2, py + 2, 4, T - 4);
    } else if (o.kind === 'monster' && monsterSprite(P.gameView(island).monsterId, () => { dirty = true; })) {
      const sp = monsterSprite(P.gameView(island).monsterId), size = T * 1.15;
      g.drawImage(sp, cx - size / 2, cy - size * 0.55, size, size);
      const v = P.gameView(island);
      g.fillStyle = col.well; g.fillRect(cx - r, cy + size * 0.47, 2 * r, 4);
      g.fillStyle = col.bad; g.fillRect(cx - r, cy + size * 0.47, (2 * r * v.hp) / v.maxHp, 4);
    } else if (o.kind === 'monster') {
      g.fillStyle = col.bad; g.beginPath();
      for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2, k = 1 + 0.14 * Math.cos(a * 7 + clock / 300 * (reduced ? 0 : 1)); g.lineTo(cx + r * 1.1 * k * Math.cos(a), cy + r * k * Math.sin(a)); }
      g.fill();
      for (const dx of [-0.38, 0.38]) { g.fillStyle = col.strong; g.beginPath(); g.arc(cx + dx * r, cy - r * 0.15, r * 0.22, 0, Math.PI * 2); g.fill(); g.fillStyle = col.well; g.beginPath(); g.arc(cx + dx * r, cy - r * 0.1, r * 0.1, 0, Math.PI * 2); g.fill(); }
      const v = P.gameView(island);
      g.fillStyle = col.well; g.fillRect(cx - r, cy - r * 1.55, 2 * r, 4);
      g.fillStyle = col.bad; g.fillRect(cx - r, cy - r * 1.55, (2 * r * v.hp) / v.maxHp, 4);
    } else if (o.kind === 'creature' && mobFor(o.id)?.painted && sprite(mobFor(o.id).img, '--s3', () => { dirty = true; })) {
      const size = T * 0.95;
      g.drawImage(sprite(mobFor(o.id).img, '--s3'), cx - size / 2, cy - size * 0.55, size, size);
    } else if (o.kind === 'creature') {
      g.fillStyle = col.s3; g.globalAlpha = 0.85; g.beginPath();
      g.moveTo(cx - r * 0.7, cy + r * 0.8); g.quadraticCurveTo(cx - r * 0.9, cy - r, cx, cy - r); g.quadraticCurveTo(cx + r * 0.9, cy - r, cx + r * 0.7, cy + r * 0.8);
      g.lineTo(cx + r * 0.25, cy + r * 0.5); g.lineTo(cx, cy + r * 0.85); g.lineTo(cx - r * 0.25, cy + r * 0.5); g.closePath(); g.fill();
      g.globalAlpha = 1; g.fillStyle = col.strong;
      for (const dx of [-0.25, 0.25]) { g.beginPath(); g.arc(cx + dx * r, cy - r * 0.25, r * 0.12, 0, Math.PI * 2); g.fill(); }
    }
  }
  function octopus(g, cx, cy, T) {
    const a = octopiArt(me.face), sp = a.src && sprite(a.src, a.fill, () => { dirty = true; });
    if (sp) {
      const size = T * 1.15, lift = reduced ? 0 : Math.abs(Math.sin(clock / 180)) * T * 0.04;
      g.save(); g.translate(cx, cy - lift); if (a.flip) g.scale(-1, 1);
      g.imageSmoothingQuality = 'high';
      g.drawImage(sp, -size / 2, -size * 0.62, size, size);
      g.restore();
      return;
    }
    const r = T * 0.3;
    g.strokeStyle = col.mascot; g.lineWidth = 3; g.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const x = cx + (i - 1.5) * r * 0.55, sway = reduced ? 0 : Math.sin(clock / 160 + i) * 2;
      g.beginPath(); g.moveTo(x, cy + r * 0.3); g.quadraticCurveTo(x + sway, cy + r * 0.9, x + (i - 1.5) * 2 + sway, cy + r * 1.35); g.stroke();
    }
    g.fillStyle = col.mascot; g.beginPath(); g.ellipse(cx, cy - r * 0.1, r, r * 0.9, 0, 0, Math.PI * 2); g.fill();
    const [fx, fy] = me.face;
    for (const dx of [-0.35, 0.35]) {
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx + dx * r + fx * 2, cy - r * 0.15 + fy * 2, r * 0.26, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#111111'; g.beginPath(); g.arc(cx + dx * r + fx * 4, cy - r * 0.12 + fy * 4, r * 0.12, 0, Math.PI * 2); g.fill();
    }
  }

  // ---- the loop
  let lastWhere = '', lastPrompt = '';
  function words() {
    const d = districtAt(map, me.y);
    const w = `${ISLANDS[island].name} · ${d ? d.title : 'Harbour'}`;
    if (w !== lastWhere) { where.textContent = w; lastWhere = w; }
    const o = open ? null : target();
    const p = o ? `${label(o)} · Enter or tap to talk` : '';
    if (p !== lastPrompt) { prompt.textContent = p; prompt.hidden = !p; lastPrompt = p; }
  }
  const loop = ticker(dt => {
    clock += dt;
    if (cool > 0) cool -= dt;
    if (me.from) {
      const k = Math.min(1, (clock - me.t0) / STEP_MS);
      me.vx = me.from.x + (me.x - me.from.x) * k; me.vy = me.from.y + (me.y - me.from.y) * k;
      if (k >= 1) me.from = null;
      dirty = true;
    }
    if (!open && cool <= 0 && !me.from) {
      if (held) step(...held.d);
      else if (queue.length) {
        const n = queue.shift();
        if (!step(n.x - me.x, n.y - me.y)) { queue = []; pending = null; }
      } else if (pending) { const o = pending; pending = null; interact(o); }
    }
    if (dirty || !reduced) { draw(); words(); dirty = false; }
  });
  loop.start();
  draw(); words();
  canvas.focus({ preventScroll: true });

  const api = {
    island, map, actors,
    pos: () => ({ x: me.x, y: me.y }),
    find: (kind, id) => all.find(o => o.kind === kind && (id === undefined || o.id === id || o.unit === id)) || null,
    travel: o => travel(o),
    walkTo: (x, y) => walkTo(x, y),
    dialogOpen: () => open,
  };
  return {
    api,
    destroy() {
      loop.stop();
      offPalette();
      ro?.disconnect();
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    },
  };
}
