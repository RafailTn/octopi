import { idleFrame, rigFor } from './idle.js';
import { fieldDialog } from './duel.js';
import { fieldKeeper, fieldLimit, fieldProblem, needsChange } from './territories.js';
import {caseTitle} from './records.js';
import {commission} from './commissions.js';
import { territory } from './sea-book.js';
import { residents, conversation } from './remnants.js';
import { localTrack, cases as stories, oath, witness } from './concordance.js';
import { settleResidents, dueOrder } from './worldgen.js';
import { profileCycle, STEP_LENGTH } from './profile.js';
import { enterChamber } from './chamber.js';
// The walkable world uses a night palette and a theme-aware lesson interface.
// Arrow keys or WASD walk in eight directions,
// Enter or Space talks to whatever is in reach, a click or tap walks there
// (hold to steer). Every place is also listed as a button under the map, so
// the island works without the canvas at all.
//
// Movement is continuous (motion.js) and the camera eases after the traveller
// and looks ahead (camera.js). The ground is painted once, in chunks
// (night.js); everything that stands up (trees, crags, reeds, landmarks,
// people) is drawn each frame from back to front, so the traveller passes
// behind things, and a crown that hides them thins out. Talking opens a
// visual-novel dialog (vn.js).
//
// What has been learned shows on the island: a mist lies over a district and
// lifts as its lessons are learned, and the lamps along its road light.
//
// With reduced motion nothing sways, drifts or bobs, and the view does not
// scroll: it cuts to a new view when the traveller nears its edge.

import { h, clear, button } from '../../app/runtime/dom.js';
import * as P from '../runtime/progress.js';
import { onPalette } from '../../app/runtime/theme.js';
import { ticker, reducedMotion } from '../../app/widgets/draw2d.js';
import { encounterSpot, spaced, generate, findPath, walkable, tileAt, around, roomAt, TILE } from './worldgen.js';
import { islandInput, ISLAND_ORDER } from './world-data.js';
import { ISLANDS, keeperOf, creatureFor } from './story.js';
import { guardianOf, mobFor } from './bestiary.js';
import { drawGate, hitsGate } from './gatehouse.js';
import { walkFrame, palette, nightArt, terrain, vista, light } from './night.js';
import { glints, standing } from './engrave.js';
import { keeperFor } from './keepers.js';
import { scenery } from './scenery.js';
import { keeperSpeaker, guardianSpeaker, mobSpeaker, creatureSpeaker } from './speakers.js';
import { line } from './cast.js';
import { drawWalker } from './walker.js';
import { drawProp, LANDMARKS, LAMPS, NAME as PROP_NAME } from './props.js';
import { MOVE, body, step, collides, facing, steer, tileOf, speedOf } from './motion.js';
import { camera, follow } from './camera.js';
import { ambient } from './ambient.js';
import { openMap } from './mapview.js';
import { findById, LOOK } from './discoveries.js';
import { siteById, openSite } from './fieldwork/index.js';
import { vnDialog } from './vn.js';
import { AVATARS, makeFollower, companionCycle, walkIndex } from './follower.js';
import * as UI from './ui.js';
import { tracks, unitEntries, unitKey, findLesson, findTrack } from '../../content/course.js';
import { cases } from '../../content/investigations.js';

const WALK_MS = 210, MAX_CREATURES = 5;
const DIRS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
// Mobs carrying due riddles watch along the path: walk into their line of sight
// and they come over to talk. Reeds hide nameless creatures that rise now and
// then while riddles are due. Either can be put off with "Not now", and a
// quiet walk (the toolbar) keeps both from stopping the traveller at all.
const SIGHT = 4, REED_RATE = 1 / 10, CALM_STEPS = 40;
const CHUNK = 6, ZOOMS = [20, 15, 11.5], REACH = 1.25;
const met = new Set();     // mobs that have already stopped the traveller this visit
let calm = 0;              // steps left before the reeds stir again
const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// what the player has set: zoom, the pointer to the next lesson, quiet walks, the opening hints
const PREFS = 'octopi-game-world';
const prefs = { zoom: 1, guide: true, quiet: false, hints: {}, ...(() => { try { return JSON.parse(localStorage.getItem(PREFS) || '{}'); } catch { return {}; } })() };
const savePrefs = () => { try { localStorage.setItem(PREFS, JSON.stringify(prefs)); } catch {} };

const maps = new Map();
export function islandMap(id) {
  if (!maps.has(id)) {
    const t = localTrack(findTrack(id));
    maps.set(id, generate(...islandInput(t, { tracks, unitEntries, cases })));
  }
  return maps.get(id);
}

// ---- colours ---------------------------------------------------------------------
const hex = v => { const m = /^#([0-9a-f]{6})$/i.exec(v.trim()); return m ? [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16)) : null; };
const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
const mixv = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
function colours(climate = 'coast') {
  const cs = getComputedStyle(document.documentElement);
  const get = (name, fb) => hex(cs.getPropertyValue(name)) || hex(fb);
  const bg = get('--background', '#1e1e2e'), fg = get('--text', '#cdd6f4');
  const blue = hex(cs.getPropertyValue('--blue')) || hex(cs.getPropertyValue('--cyan')) || get('--s2', '#89b4fa'), ok = get('--ok', '#a6e3a1'), note = get('--note', '#f9e2af');
  const acc = get('--accent-mark', '#f38ba8'), s3 = get('--s3', '#cba6f7');
  const rgb = c => `rgb(${c.join(',')})`;
  // the three tones every engraved sprite is printed in: shadow, body, highlight
  const tone = c => [mix(c, [21, 18, 15], 0.78), rgb(c), mix(c, [255, 255, 255], 0.94)];
  // the traveller is printed in one of the theme's own colours, as every sprite is
  const mascot = hex(cs.getPropertyValue('--s2')) || hex(cs.getPropertyValue('--mascot')) || [30, 102, 245];
  // what the climate does to the ground, the water and what grows: all mixed
  // from the theme's own colours, so every palette keeps its four climates apart
  const sea = mixv(blue, ok, 0.5), dry = mixv(note, acc, 0.38), frost = mixv(fg, blue, 0.22);
  const K = {
    coast: { tree: ok, reed: ok, crag: null },
    alpine: { grass: [frost, 0.44], grassDot: [frost, 0.64], water: [mixv(blue, fg, 0.3), 0.24], wave: [frost, 0.5], shallow: [frost, 0.46], sand: [fg, 0.2], sandDot: [fg, 0.34],
      tree: mixv(mixv(ok, blue, 0.5), fg, 0.2), reed: mixv(note, fg, 0.5), crag: frost, petal: [frost, 0.85], petal2: [blue, 0.7] },
    tropic: { grass: [ok, 0.25], grassDot: [ok, 0.46], water: [sea, 0.36], wave: [sea, 0.62], shallow: [sea, 0.5], sand: [note, 0.27], sandDot: [note, 0.45],
      tree: mixv(ok, sea, 0.25), reed: ok, crag: null, petal: [acc, 0.85], petal2: [s3, 0.8] },
    arid: { grass: [dry, 0.2], grassDot: [dry, 0.4], water: [blue, 0.26], wave: [blue, 0.48], shallow: [mixv(blue, note, 0.5), 0.36], sand: [note, 0.29], sandDot: [note, 0.48],
      tree: mixv(ok, note, 0.38), reed: mixv(note, ok, 0.25), crag: dry, petal: [note, 0.8], petal2: [acc, 0.6] },
  }[climate] || {};
  const over = Object.fromEntries(Object.entries(K).filter(([, v]) => Array.isArray(v) && Array.isArray(v[0])).map(([k, [c, t]]) => [k, mix(bg, c, t)]));
  const tree = K.tree || ok, reed = K.reed || ok;
  return {
    climate, treeRgb: tree, reedRgb: reed, cragRgb: K.crag || null, treeTone: tone(tree), cragTone: tone(K.crag || hex(cs.getPropertyValue('--text-soft')) || fg),
    me: tone(mascot), meShade: mix(mascot, [21, 18, 15], 0.45),
    bg: rgb(bg), text: rgb(fg),
    water: mix(bg, blue, 0.3), wave: mix(bg, blue, 0.55),
    shallow: rgb(mixv(mixv(bg, blue, 0.3), mixv(bg, note, 0.3), 0.45)),
    sand: mix(bg, note, 0.2), sandDot: mix(bg, note, 0.38),
    grass: mix(bg, ok, 0.16), grassDot: mix(bg, ok, 0.32),
    path: mix(bg, fg, 0.13), pathEdge: mix(bg, fg, 0.2), floor: mix(bg, fg, 0.16), floorLight: mix(bg, fg, 0.27),
    rock: mix(bg, fg, 0.34), rockTop: mix(bg, fg, 0.48),
    canopy: mix(bg, ok, 0.5), canopyDark: mix(bg, ok, 0.32), trunk: mix(bg, note, 0.45),
    reed: mix(bg, ok, 0.6), plank: mix(bg, note, 0.42), plankEdge: mix(bg, note, 0.25),
    petal: mix(bg, acc, 0.75), petal2: mix(bg, note, 0.8),
    glow: `rgba(${note.join(',')},0.34)`, glow0: `rgba(${note.join(',')},0)`,
    mist: mixv(bg, fg, 0.42), noteRgb: note,
    well: cs.getPropertyValue('--well').trim() || rgb(bg), raised: cs.getPropertyValue('--raised').trim() || rgb(bg),
    accent: cs.getPropertyValue('--accent-mark').trim() || '#f38ba8', bad: cs.getPropertyValue('--bad').trim() || '#f38ba8',
    okMark: cs.getPropertyValue('--ok').trim() || rgb(ok), noteMark: cs.getPropertyValue('--note').trim() || rgb(note),
    soft: cs.getPropertyValue('--text-soft').trim() || rgb(fg), line: cs.getPropertyValue('--line-strong').trim() || rgb(fg),
    mascot: cs.getPropertyValue('--mascot').trim() || '#1e66f5', s3: rgb(s3),
    s5: cs.getPropertyValue('--s5').trim() || '#94e2d5', strong: cs.getPropertyValue('--text-strong').trim() || rgb(fg),
    // engraving lines: ink on paper in light themes, light scratches in dark ones
    ink: mix(bg, fg, 0.5), waveHi: mix(bg, fg, 0.75),
    ...over, ...palette(climate),
    ...(climate === 'coast' ? {} : { canopy: mix(bg, tree, 0.5), canopyDark: mix(bg, tree, 0.32), reed: mix(bg, reed, 0.6) }),
    // the traveller: a coat in the mascot's blue, a dark hat, outlined in near-black ink
    inkDark: 'rgb(21,18,15)', hat: 'rgb(58,47,40)',
    coatShade: (() => { const m = hex(cs.getPropertyValue('--mascot')) || [30, 102, 245]; return mix(m, [21, 18, 15], 0.35); })(),
  };
}
const ringColour = (c, status) => ({ new: c.line, started: c.soft, practised: c.noteMark, learned: c.okMark, mastered: c.accent, soon: c.line })[status];
const noise = (x, y, k = 0) => { let n = (x * 374761393 + y * 668265263 + k * 2147483647) | 0; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

const sprites = new Map();
// Any three-mask picture, tinted with a palette variable; null until loaded
// (or if it fails to load, in which case the caller draws its plain shape).
function sprite(src, fillVar, onReady, engraved = false) {
  const cs = getComputedStyle(document.documentElement);
  const fill = Array.isArray(fillVar) ? fillVar : hex(cs.getPropertyValue(fillVar)) || [200, 80, 80];
  const k = `${src}|${fill}`;
  if (sprites.has(k)) return sprites.get(k);
  sprites.set(k, null);
  const img = new Image();
  img.onload = () => {
    const n = img.height, out = document.createElement('canvas');
    out.width = out.height = n;
    const og = out.getContext('2d');
    const layers = ['#19152e', mix(fill, [131, 109, 178], .52), '#ffdf9a'];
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
    const pixel = document.createElement('canvas');
    const resolution = engraved ? 64 : 36;
    pixel.width = pixel.height = resolution;
    const pg = pixel.getContext('2d');
    if (!engraved) pg.imageSmoothingQuality = 'high';
    pg.drawImage(out, 0, 0, resolution, resolution);
    // Character engravings retain soft edges and the full range of the original tint.
    if (!engraved) {
      const image = pg.getImageData(0,0,resolution,resolution);
      const data = image.data;
      for (let i=0; i<data.length; i+=4) {
        data[i+3] = data[i+3] < 86 ? 0 : 255;
        for (let c=i;c<i+3;c++) data[c] = Math.round(data[c]/24)*24;
      }
      pg.putImageData(image,0,0);
    }
    pixel.box = opaqueBox(pg, resolution);
    sprites.set(k, pixel);
    onReady?.();
  };
  img.src = src;
  return null;
}

// The part of a sprite that is not transparent, so it can stand on its feet
// whatever empty margin its picture has.
function opaqueBox(g, n) {
  const d = g.getImageData(0, 0, n, n).data;
  let x0 = n, y0 = n, x1 = -1, y1 = -1;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (d[(y * n + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  return x1 < 0 ? { x: 0, y: 0, w: n, h: n } : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

// ---- the island ------------------------------------------------------------------
// opts: { go, play, available, nextLesson, eligible, titleOf, rerender, mark }
export function mountWorld(host, opts) {
  const { go, available } = opts;
  const saved = P.worldPos();
  const next = opts.nextLesson();
  const island = ISLAND_ORDER.includes(saved?.island) ? saved.island : next?.track || ISLAND_ORDER[0];
  const map = islandMap(island);
  const track = localTrack(findTrack(island));
  const reduced = reducedMotion();
  const fresh = !saved;            // the very first landing

  // Gate guardians: district i is barred while any earlier checkpoint of this
  // track is below the pass mark. Closed gates stand on its bridges and gaps.
  const barrier = i => P.unitBarrier(track, i);
  const lockedUnit = i => barrier(i) >= 0;
  const gates = map.districts.filter(d => d.unit > 0 && lockedUnit(d.unit))
    .flatMap(d => d.gate.map(g => ({ kind: 'gate', unit: d.unit, guard: barrier(d.unit), ...g })));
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
  let mark = opts.mark || null;    // the next commission's keeper, marked after a finish
  // how much of each room has been learned (0 to 1): thins its mist and lights its lamps
  const learnedShare = map.rooms.map(r => {
    if (r.unit < 0) return 1;
    const info = unitInfo(r.unit);
    return guardState(r.unit) === 'passed' ? 1 : info.entries.length ? info.learned / info.entries.length : 1;
  });
  // a keeper's number within its district, shown on a plaque over its head
  const orderOf = new Map();
  track.units.forEach((u, i) => unitEntries(track, u).filter(Boolean).forEach((e, k) => orderOf.set(`${i}#${e.id}`, k + 1)));

  // Each boss keeps its own door, even when the roster wraps.
  const keepers = map.objects.filter(o => o.kind === 'keeper').sort((a, b) => Number(a.linked) - Number(b.linked));
  const nextKeeper = keepers.find(o => !o.linked && canOpen(o.id) && !P.isDone(o.id));
  const firstGate = gates[0] && map.objects.find(o => o.kind === 'guardian' && o.unit === gates[0].guard);
  const halls = map.objects.filter(o=>o.kind==='monster');
  const currentHall = () => halls[P.gameView(island).index];
  const known = o => o.kind!=='monster' || !!P.memories().doors?.[o.id];
  function discover() {
    const door=halls.find(o=>!known(o) && roomAt(map,o.x,o.y)===room &&
      Math.hypot(me.tile.x-o.x,me.tile.y-o.y)<=3);
    if (!door) return;
    P.remember({doors:{...P.memories().doors,[door.id]:true}});
    places.querySelector('.world-place-groups').replaceWith(placeList());
    hud.replaceChildren(...hudContents());
    announce(door.title+' · '+door.name);
  }
  const victories=P.gameView(island).position;
  // An old save can stand exactly where a new resident would go. Remember
  // that exception so the workplace stays put when the traveller moves on.
  const exclusions=P.memories().exclusions || {};
  const reserved=exclusions[island] || [];
  const settle=()=>settleResidents(map,residents,null,victories,i=>!lockedUnit(i),reserved);
  let locals=settle();
  if(saved?.island===island && locals.some(p=>p.x===saved.x && p.y===saved.y)) {
    reserved.push(saved.y*map.width+saved.x);
    P.remember({exclusions:{...exclusions,[island]:reserved}});
    locals=settle();
  }
  const actors = [...gates, ...locals];
  function fillEncounters(position) {
    const seen = new Set(actors.filter(a => a.kind === 'creature').map(a => a.id));
    for (const k of dueOrder(keepers.filter(k=>!lockedUnit(k.unit) && P.lessonStatus(k.id).due),actors)) {
      if (actors.filter(a=>a.kind==='creature').length >= MAX_CREATURES) break;
      if (seen.has(k.id) || !available.has(k.id) || lockedUnit(k.unit)) continue;
      seen.add(k.id);
      const due = P.lessonStatus(k.id).due;
      if (!due) continue;
      const spot = encounterSpot(map, k, actors, position, true);
      if (spot) actors.push({ kind: 'creature', id: k.id, unit:k.unit, due, ...spot });
    }
  }
  fillEncounters(saved);
  const landmarks = map.props.filter(p => p.landmark).map(p => ({ ...p, prop: p.kind, kind: 'landmark' }));
  const lamps = map.props.filter(p => !p.landmark);
  const all = [...map.objects, ...actors, ...landmarks];
  const people = all.filter(o => ['keeper','scout','guardian','creature','monster','resident'].includes(o.kind));
  // who stands where; mobs move, so this is kept up to date as they walk
  const tileKey = (x, y) => y * map.width + x;
  const occ = new Map([...lamps, ...all].map(o => [tileKey(o.x, o.y), o]));
  const objectAt = (x, y) => { const o = occ.get(tileKey(x, y)); return o && o.kind !== 'lamp' && !o.lamp ? o : null; };
  const blocked = (x, y) => !walkable(map, x, y) || occ.has(tileKey(x, y));

  // A saved spot that is now out of reach (behind a closed gate) sends the traveller back to the jetty.
  const reachable = p => Boolean(findPath(map, map.spawn, (a, b) => a === p.x && b === p.y, blocked));
  // A new clearing can put an NPC on a legacy save. Stay nearby if possible.
  const safe = p => !blocked(p.x,p.y) && reachable(p);
  const start = saved?.island === island && walkable(map,saved.x,saved.y)
    ? [saved,...around(saved.x,saved.y)].find(safe) || map.spawn : map.spawn;
  const me = { b: body(start.x + 0.5, start.y + 0.5), face: start === map.spawn && map.spawn.face ? map.spawn.face : [0, 1], phase: 0, moving: false, tile: { x: start.x, y: start.y }, idle: 0 };
  let route = null, pending = null, dest = null, dirty = true, open = false, clock = 0;
  let heldDirs = [], lock = false, stick = null, pointerDown = null, snapCam = true;
  const effects = [];        // footprints, ripples, rustling reeds, "!" bubbles: { kind, x, y, t0, ms, who? }
  const avatar = AVATARS.indexOf(P.gameView(island).party[0]);
  let lead = avatar < 0 ? null : makeFollower(me.b, blocked);
  const cam = camera();
  P.setWorldPos({ island, x: me.tile.x, y: me.tile.y });
  let room = roomAt(map, me.tile.x, me.tile.y);
  if (room) P.markSeen(island, room.key);

  // ---- DOM
  const canvas = h('canvas', { class: 'world-canvas', tabindex: 0, role: 'img',
    'aria-label': `Map of ${ISLANDS[island].name}. Arrow keys or W A S D walk, Enter talks to whatever is in reach, M opens the map, or use the list of places below.` });
  const where = h('p', { class: 'world-where' });
  const prompt = h('p', { class: 'world-prompt', 'aria-live': 'polite', hidden: true });
  const banner = h('p', { class: 'world-banner', 'aria-hidden': 'true', hidden: true });
  const hint = h('div', { class: 'world-hint', role: 'status', hidden: true });
  const dialog = h('div', { class: 'world-dialog', role: 'dialog', 'aria-modal': 'false', hidden: true });
  const vn = vnDialog(dialog, { onClose: () => { if (!sceneOpen) { open = false; canvas.focus({ preventScroll: true }); } dirty = true; } });
  // the scene: lessons and riddles play here, over the island (main.js, player.js)
  const sceneEl = h('div', { class: 'scene', role: 'region', 'aria-label': 'Riddle', hidden: true });
  const overlay = h('div', { class: 'world-overlay', hidden: true });
  let sceneOpen = false, chamber = null;
  const tool = (label, title, fn, pressed = null) => { const b = button(label, fn, 'small ghost'); b.title = title; b.setAttribute('aria-label', title); if (pressed !== null) b.setAttribute('aria-pressed', String(pressed)); return b; };
  const quietBtn = tool('Quiet', 'Quiet walk: mobs and reeds do not stop you', () => { prefs.quiet = !prefs.quiet; savePrefs(); quietBtn.setAttribute('aria-pressed', String(prefs.quiet)); dirty = true; }, prefs.quiet);
  const guideBtn = tool('Guide', 'Point the way to the next commission', () => { prefs.guide = !prefs.guide; savePrefs(); guideBtn.setAttribute('aria-pressed', String(prefs.guide)); dirty = true; }, prefs.guide);
  const tools = h('div', { class: 'world-tools', role: 'toolbar', 'aria-label': 'Map tools' },
    tool('−', 'Zoom out (−)', () => zoom(-1)), tool('+', 'Zoom in (+)', () => zoom(1)),
    tool('Map', 'Map of the island (M)', () => showMap()), tool('Journal', 'Field journal (J)', () => go('/journal')), guideBtn, quietBtn);
  const stage = h('div', { class: 'world-stage' }, canvas, where, prompt, banner, hint, tools, sceneEl, dialog, overlay);
  const places = h('details', { class: 'world-places' }, h('summary', {}, 'Places on this island'), placeList());
  const hudContents = () => UI.worldHud({ ...opts, island, due: P.dueCount(), rerender: refreshEncounters,
    discovered: known(currentHall()),
    visitHall: () => {
      if (open || lock) return;
      const door=currentHall();
      if (known(door) && !lockedUnit(door.unit)) return travel(door);
      hallClue(door);
    } });
  const hud = h('div', { class: 'world-top' }, hudContents());
  const currentCase=P.investigations().find(c=>c.id===island);
  clear(host).append(h('div', { class: P.memories().sunrise && !P.memories().night ? 'world dawn' : 'world' }, hud, stage, h('details',{class:'sea-lead'}, h('summary',{},stories[island].house+' · '+stories[island].question),
    currentCase.complete?null:h('p',{},witness(currentCase)),
    h('p',{},currentCase.lead),button('Read the letter and evidence',()=>go('/journal'),'ghost small')), places));
  let col = colours(map.climate);
  const offPalette = onPalette(() => { col = colours(map.climate); ground = null; dirty = true; });
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { dirty = true; }) : null;
  ro?.observe(stage);

  // ---- what things are called and what they do
  function label(o) {
    switch (o.kind) {
      case 'scout': return o.title+' · Field riddles · '+halls[o.territory].name;
      case 'resident': return 'Talk · ' + o.name;
      case 'keeper': return `${cap(keeperOf(o.id, island))} · ${commission(o.id).title}`;
      case 'guardian': return `Gate guardian of ${track.units[o.unit].title} · ${guardState(o.unit)}`;
      case 'sign': return `Signpost · ${track.units[o.unit].title}`;
      case 'case': return `Investigation · ${caseTitle(o.id)}`;
      case 'dock': return 'The dock · sail to another island';
      case 'pool': return 'The Tide Pool · uncork ink bottles';
      case 'camp': return 'Camp · choose your party';
      case 'monster': {
        const v = P.gameView(island);
        if (o.index!==v.index) return o.title+' · '+o.name+' · '+(o.index<v.index?'Cleared':'Sealed');
        return `${v.hall} · ${v.monster} · ${v.pending ? 'Enter' : UI.progressLabel(v)}`;
      }
      case 'gate': return `A barred ${o.shortcut ? 'shortcut' : 'gate'} · ${track.units[o.unit].title}`;
      case 'creature': return `${mobName(o.id)} with ${plural(o.due, 'riddle')} due`;
      case 'find': return P.journalView().found[o.id] ? `Found · ${findById(o.id)?.title || o.id}` : 'Something left here';
      case 'site': return `Fieldwork · ${siteById(o.id)?.title || o.id}`;
      case 'landmark': return PROP_NAME[o.prop] || 'A landmark';
      default: return o.kind;
    }
  }

  // A dialog: lines are spoken by the speaker ({ name, art }) or, as
  // { text, narr: true }, narrated; a place with no speaker is all narration.
  function show(title, lines, actions, speaker = null, closeLabel = 'Close') {
    open = true;
    halt();
    vn.show({ title, speaker, actions, closeLabel, lines: lines.filter(Boolean).map(l => (speaker || typeof l !== 'string' ? l : { text: l, narr: true })) });
  }
  const close = () => vn.close();
  const narr = text => (text ? { text, narr: true } : null);
  function halt() { heldDirs = []; route = null; pending = null; dest = null; stick = null; me.b.vx = me.b.vy = 0; }

  function enterRoom(v) {
    halt();
    pointerDown = null;
    open = true;
    stage.classList.add('in-chamber');
    hud.hidden = places.hidden = true;
    const paint = (g, T, hero, helper) => {
      shadow(g,hero.b.x*T,(hero.b.y+MOVE.hh)*T,T*.3,T*.1,T);
      if (helper && helper.p.y <= hero.b.y) follower(g,T,hero,helper);
      traveller(g,T,hero);
      if (helper && helper.p.y > hero.b.y) follower(g,T,hero,helper);
    };
    chamber = enterChamber(stage, v, !!lead, paint, halt, () => {
      halt();
      chamber.destroy();
      chamber = null;
      stage.classList.remove('in-chamber');
      hud.hidden = places.hidden = false;
      open = false;
      if(v.position!==P.gameView(island).position) return opts.rerender();
      refreshEncounters();
    });
  }

  function hallClue(door) {
    const v=P.gameView(island);
    const district=roomAt(map,door.x,door.y);
    const needsVisits = v.visits.length < v.visitsRequired;
    const options=localKeepers(v).filter(o=>!needsChange(v,o.id));
    const lesson=options.find(o=>o.kind==='keeper' && !P.isDone(o.id));
    const target=(v.solved<v.required && lesson) || options.find(o=>!v.visits.includes(visitKey(o))) || options[0];
    const regions=door.regions.map(key=>map.rooms.find(r=>r.key===key).title);
    return show(v.hall, [
      narr(`Look for ${v.monster} in ${district.title}. ${v.epithet}`),
      lockedUnit(door.unit) ? narr('First pass the guardian of '+track.units[barrier(door.unit)].title+'.') : null,
      narr('Territory · '+regions.join(' · ')+'. '+UI.progressLabel(v)+'. '+(needsVisits
        ? 'Visit two different places here. Keepers, guardians, finds, investigations and fieldwork count.'
        : 'You’ve explored enough for this boss.')),
      v.solved < v.required ? narr(`Solve ${plural(v.required-v.solved, 'more riddle')} on the first try. Start with local commissions. If you miss a question or run out of commissions, ask a keeper for field riddles.`) : null,
    ], [
      target && !v.pending ? button(`Mark keeper · ${target.title || commission(target.id).title}`, () => {
        mark = target.id;
        vn.dismiss();
        showMap(target);
      }, 'primary') : null,
    ], null, 'Back to the island');
  }

  function localKeepers(v) {
    return map.objects.filter(k=>fieldKeeper(k) && k.territory===v.index && !lockedUnit(k.unit)
      && (k.kind==='scout' || canOpen(k.id)));
  }

  function startField(o) {
    const speaker=keeperSpeaker(o.id,island);
    const v=P.gameView(island);
    if(v.solved>=v.required) return hallClue(currentHall());
    const others=localKeepers(v).filter(k=>k.id!==o.id);
    const alternative=others.find(k=>!v.visits.includes(visitKey(k))) || others[0];
    const change=alternative ? 'Try '+(alternative.title || commission(alternative.id).title)+' in '+
      roomAt(map,alternative.x,alternative.y).title+'.' : 'Find another local keeper.';
    if(needsChange(v,o.id)) return show(v.hall,[
      'Another keeper must take the next answer. '+change
    ],alternative?[button('Mark keeper',()=>{ mark=alternative.id; vn.dismiss(); showMap(alternative); },'primary')]:[],speaker);
    halt();
    open=true;
    fieldDialog(speaker,()=>{
      const before=P.gameView(island);
      const left=fieldLimit-(before.field.last===o.id?before.field.run:0);
      return {
        problem:fieldProblem(island,before.position,before.field.attempt),
        status:before.monster+' · '+UI.progressLabel(before)+' · '+left+' left here',
        answer:right=>{
          if(!P.fieldAnswer(before,o.id,right)) return null;
          const after=P.gameView(island);
          const more=after.solved<after.required && !needsChange(after,o.id);
          const message=after.pending ? after.hall+' is open!' :
            after.solved>=after.required ? 'Visit a different place in this territory.' :
            UI.progressLabel(after)+(more?'':'. '+change);
          return {more,message};
        },
      };
    },()=>{
      open=false;
      hud.replaceChildren(...hudContents());
      places.querySelector('.world-place-groups').replaceWith(placeList());
      dirty=true;
      canvas.focus({preventScroll:true});
    });
  }

  const visitKey = o => o.kind + ':' + (o.id ?? o.unit);
  function interact(o) {
    const dx = o.x + 0.5 - me.b.x, dy = o.y + 0.5 - me.b.y;
    me.face = Math.abs(dx) >= Math.abs(dy) ? [Math.sign(dx) || 1, 0] : [0, Math.sign(dy) || 1];
    dirty = true;
    hintDone('talk');
    const eligible = o.kind==='scout' || (o.kind === 'keeper' && canOpen(o.id)) || ['guardian', 'site', 'case', 'find'].includes(o.kind);
    if (eligible && P.visitBossPlace(island, visitKey(o), o.territory)) {
      hud.replaceChildren(...hudContents());
      places.querySelector('.world-place-groups').replaceWith(placeList());
      const room = P.gameView(island);
      announce(room.pending ? room.hall + ' is open!' : UI.progressLabel(room));
    }
    const v = P.gameView(island);
    const pass = Math.round(P.PASS * 100);
    switch (o.kind) {
      case 'scout': {
        if(mark===o.id) mark=null;
        const speaker=keeperSpeaker(o.id,island);
        if(o.territory!==v.index) return show(o.title,[
          'I keep watch for '+halls[o.territory].name+'. Your current trail leads to '+v.hall+'.'
        ],[],speaker);
        return startField(o);
      }
      case 'resident': {
        const story=P.investigations().find(c=>c.id===island);
        const lines=conversation(o,story,P.memories(),v.party);
        P.hear(o.id,lines);
        return show(territory(o),lines,[],{name:o.name,residentId:o.id});
      }
      case 'find': {
        const f = findById(o.id);
        if (!f) return;
        const first = P.markFound(o.id);
        return show(f.title, [first ? narr(f.where) : null, ...f.text, narr(`${f.source}${first ? ' Written into your field journal.' : ''}`)],
          [button('Open the journal', () => { vn.dismiss(); go('/journal'); }, 'ghost')]);
      }
      case 'site': {
        const st = siteById(o.id);
        if (!st) return;
        open = true; halt();
        return openSite(overlay, st, { lessonDone: id => P.isDone(id), record: patch => P.recordField(o.id, patch), state: P.journalView().field[o.id] || {}, titleOf: id => commission(id).title,
          close: () => { overlay.hidden = true; clear(overlay); open = false; canvas.focus({ preventScroll: true }); dirty = true; } });
      }
      case 'landmark':
        return show(PROP_NAME[o.prop] || 'A landmark', [LOOK[o.prop] || 'It has stood here longer than the shelves.',
          witness(P.investigations().find(c=>c.id===island))], []);
      case 'gate': {
        const g = track.units[o.guard], { done } = unitInfo(o.guard), cp = P.checkpointState(unitKey(track, o.guard));
        return show(`The way to ${track.units[o.unit].title} is barred`, [
          `The gate guardian of ${g.title} holds it shut. Score ${pass}% or more on that district's checkpoint and solve its final riddle.`,
          cp ? `Best so far: ${Math.round(100 * cp.best)}%.` : done < 2 ? `The guardian waits until you have finished two commissions at ${g.title} (${done} so far).` : null,
        ], [done >= 2 ? button(`Face the guardian of ${g.title}`, () => { vn.dismiss(); opts.play('checkpoint', { track: track.id, unit: o.guard }); }, 'primary') : null]);
      }
      case 'pool': return go('/pool');
      case 'camp': return go('/camp');
      case 'keeper': {
        // an open shelf: the keeper's greeting and the lesson itself are one conversation (main.js)
        const gate = P.lessonGate(o.id), sp = keeperSpeaker(o.id, island);
        if (o.id === mark) mark = null;
        if (available.has(o.id) && !gate) return opts.play('lesson', o.id);
        return show(commission(o.id).title, [
          line(sp.voice, 'greetFirst', o.id, { title: commission(o.id).title }),
          gate ? `But it lies beyond the gate guardian of ${stories[gate.track].names[gate.unit]} on ${ISLANDS[gate.track].name}. Score ${pass}% or more on that checkpoint and solve the final riddle.`
            : 'This one is not written yet. Come back another time.',
        ], [], sp);
      }
      case 'guardian': {
        const u = track.units[o.unit], { done } = unitInfo(o.unit), cp = P.checkpointState(unitKey(track, o.unit));
        const nextU = track.units[o.unit + 1], passed = cp && cp.best >= P.PASS;
        const sp = guardianSpeaker(track.id, o.unit, u.title, GUARD_FILL[guardState(o.unit)]), gv = sp.voice, vars = { district: u.title, n: done, pass };
        return show(`Gate guardian of ${u.title}`, [
          narr(sp.look),
          passed ? stories[island].clues[o.unit] : oath,
          passed ? line(gv, 'passed', u.title) : line(gv, 'greet', u.title, vars),
          done < 2 ? line(gv, 'waiting', u.title, vars) : passed ? null : line(gv, 'ready', u.title, vars),
          nextU && !passed ? narr(`Score ${pass}% or more and solve my final riddle. Then the way to ${nextU.title} opens.`) : null,
          cp ? narr(`Your best so far is ${Math.round(100 * cp.best)}%.`) : null,
        ], [done >= 2 ? button(P.pendingCheckpoint(unitKey(track,o.unit)) ? 'Resume final riddle' : passed ? 'Face the guardian again' : 'Face the guardian', () => { vn.dismiss(); opts.play('checkpoint', { track: track.id, unit: o.unit }); }, 'primary') : null], sp);
      }
      case 'sign': {
        const u = track.units[o.unit], info = unitInfo(o.unit);
        return show(u.title, [stories[island].question, guardState(o.unit)==='passed' ? stories[island].clues[o.unit] : null, `District ${o.unit + 1} of ${track.units.length} on ${ISLANDS[island].name}. ${info.learned} of ${plural(info.entries.length, 'commission')} learned.`], []);
      }
      case 'case': {
        const c = P.caseState(o.id);
        return show(caseTitle(o.id), [
          'An investigation: choose a method, calculate and defend a conclusion, on fresh simulated data each time. Only the calculation is graded.',
          c.runs ? (c.independent ? 'You have solved it unaided before.' : 'You have tried it before.') : null,
        ], [button('Investigate', () => { vn.dismiss(); opts.play('case', o.id); }, 'primary')]);
      }
      case 'dock':
        return show('The dock', [`You are on ${ISLANDS[island].name}. Where to?`],
          ISLAND_ORDER.map(id => {
            const b = button(`${ISLANDS[id].name} · ${stories[id].house}`, () => { const m = islandMap(id); P.setWorldPos({ island: id, ...m.spawn }); opts.rerender(); }, id === island ? 'ghost' : 'primary');
            if (id === island) b.disabled = true;
            return b;
          }));
      case 'monster': {
        discover();
        if (o.index!==v.index) return show(o.title, [
          narr(o.index<v.index ? o.name+' has fallen. The chamber is quiet.' : o.name+' waits here. The door is sealed.'),
          narr((v.puzzle ? 'First finish the puzzle with ' : 'Your current quarry is ')+v.monster+' at '+v.hall+'.')
        ],[]);
        if (v.pending) return enterRoom(v);
        return hallClue(o);
      }
      case 'creature': {
        me.face = [-o.face[0], -o.face[1]];
        const sp = mobSpeaker(o.id), mv = sp.voice, title = 'the fading register';
        return show(sp.name, [
          line(mv, 'spot', `${o.id}#${P.today()}`),
          line(mv, 'carry', o.id, { n: o.due, title }),
          narr(`A review session brings back every due riddle, ${P.dueCount()} in all, mixed together.`),
        ], [button('Answer the riddles', () => { vn.dismiss(); opts.play('review', null, sp); }, 'primary')], sp, 'Not now');
      }
    }
  }

  // ---- moving
  const solid = (i, j) => !walkable(map, i, j) || occ.has(tileKey(i, j));
  // the keys held, as a direction: the newest key on each axis wins
  function heldInput() {
    let x = 0, y = 0;
    for (const c of heldDirs) { const d = DIRS[c]; if (d[0]) x = d[0]; else y = d[1]; }
    return x || y ? { x, y } : null;
  }
  // On each new tile: save the spot, stir the reeds, and see who has noticed.
  function arrived() {
    P.setWorldPos({ island, x: me.tile.x, y: me.tile.y });
    const r = roomAt(map, me.tile.x, me.tile.y);
    if (r && r !== room) { room = r; if (P.markSeen(island, r.key)) announce(r.title); }
    discover();
    const t = tileAt(map, me.tile.x, me.tile.y);
    if (t === TILE.REED && !reduced) effects.push({ kind: 'rustle', x: me.tile.x, y: me.tile.y, t0: clock, ms: 420 });
    if (calm > 0) calm -= 1;
    if (prefs.quiet || lock) return;
    for (const m of actors) {
      const k = m.kind === 'creature' ? sight(m) : 0;
      if (k) return spotted(m, k);
    }
    if (t === TILE.REED && calm <= 0 && P.dueCount() > 0 && Math.random() < REED_RATE) stir();
  }
  // How many tiles away the traveller stands in a mob's line of sight, or 0.
  function sight(m) {
    if (met.has(m.id) || m.route) return 0;
    for (let k = 1; k <= SIGHT; k++) {
      const x = m.x + m.face[0] * k, y = m.y + m.face[1] * k;
      if (x === me.tile.x && y === me.tile.y) return k;
      if (blocked(x, y)) return 0;
    }
    return 0;
  }
  // A mob has seen the traveller: "!" over its head, then it walks up and talks.
  function spotted(m, dist) {
    met.add(m.id);
    lock = true; halt();
    effects.push({ kind: 'alert', who: m, t0: clock, ms: 700 });
    m.route = [];
    for (let k = 1; k < dist; k++) m.route.push({ x: m.x + m.face[0] * k, y: m.y + m.face[1] * k });
    m.wait = clock + (reduced ? 0 : 700);
  }
  function arrive(m) {
    m.route = null;
    lock = false;
    interact(m);
  }
  // Something rises out of the reeds while riddles are due.
  function stir() {
    calm = CALM_STEPS;
    lock = true; halt();
    effects.push({ kind: 'alert', who: me, t0: clock, ms: 600 });
    const n = P.dueCount(), at = `${me.tile.x},${me.tile.y}`;
    setTimeout(() => {
      lock = false;
      const sp = creatureSpeaker(`reeds#${at}#${P.today()}`);
      show(sp.name, [
        narr(line(sp.voice, 'rise', at)),
        narr(`It is one of ${plural(n, 'riddle')} due for review. A review session brings them all back, mixed together.`),
      ], [button('Answer the riddles', () => { vn.dismiss(); opts.play('review', null, sp); }, 'primary')], sp, 'Not now');
    }, reduced ? 0 : 600);
  }
  // a mob on its way over: one tile at a time, at walking pace
  function moveActors(dt) {
    for (const m of actors) {
      if (!m.route || clock < m.wait) continue;
      if (m.from) {
        m.t += dt / WALK_MS;
        if (m.t < 1) { m.vx = m.from.x + (m.x - m.from.x) * m.t; m.vy = m.from.y + (m.y - m.from.y) * m.t; dirty = true; continue; }
        m.from = null; m.vx = m.x; m.vy = m.y;
      }
      const n = m.route.shift();
      // A moving watcher must leave the same detour as a stationary one.
      const pinched=n && [-1,0,1].some(dx=>[-1,0,1].some(dy=>{
        const x=n.x+dx,y=n.y+dy;
        return (x!==m.x || y!==m.y) && blocked(x,y);
      }));
      if (!n || pinched || !spaced(n.x,n.y,people,m) || (n.x === me.tile.x && n.y === me.tile.y)) { arrive(m); continue; }
      occ.delete(tileKey(m.x, m.y));
      m.from = { x: m.x, y: m.y }; m.x = n.x; m.y = n.y; m.t = 0;
      occ.set(tileKey(m.x, m.y), m);
      if (reduced) { m.from = null; m.vx = m.x; m.vy = m.y; }
      dirty = true;
    }
  }
  // What can be talked to from here: whatever stands in the tile ahead, or
  // else the nearest thing in reach that is not behind the traveller.
  function target() {
    const ahead = objectAt(Math.floor(me.b.x + me.face[0] * 0.8), Math.floor(me.b.y + me.face[1] * 0.8));
    if (ahead) return ahead;
    // things to the front and sides come first; someone right behind still answers
    let best = null, bd = Infinity;
    for (let j = me.tile.y - 1; j <= me.tile.y + 1; j++) for (let i = me.tile.x - 1; i <= me.tile.x + 1; i++) {
      const o = objectAt(i, j);
      if (!o) continue;
      const dx = i + 0.5 - me.b.x, dy = j + 0.5 - me.b.y, d = Math.hypot(dx, dy);
      if (d >= REACH) continue;
      const score = d + (dx * me.face[0] + dy * me.face[1] > -0.2 ? 0 : 2);
      if (score < bd) { best = o; bd = score; }
    }
    return best;
  }
  function walkTo(x, y, then = null) {
    pending = then; stick = null;
    const from = me.tile;
    let path;
    if (then) {
      if (Math.hypot(then.x + 0.5 - me.b.x, then.y + 0.5 - me.b.y) < REACH) { pending = null; route = null; dest = null; return interact(then); }
      const near = new Set(around(then.x, then.y).map(p => tileKey(p.x, p.y)));
      path = findPath(map, from, (a, b) => near.has(tileKey(a, b)), blocked);
    } else if (!blocked(x, y)) path = findPath(map, from, (a, b) => a === x && b === y, blocked);
    else path = findPath(map, from, (a, b) => Math.max(Math.abs(a - x), Math.abs(b - y)) <= 1 && !blocked(a, b), blocked);   // a tree or the sea: as near as can be
    if (!path) { pending = null; route = null; dest = null; effects.push({ kind: 'no', x: x + 0.5, y: y + 0.5, t0: clock, ms: 420 }); return; }
    route = path.length ? path : null;
    const end = path[path.length - 1] || from;
    dest = { x: end.x + 0.5, y: end.y + 0.5, t0: clock, to: then };
    if (!route && then) { pending = null; dest = null; interact(then); }
  }
  // Jump straight beside a place and talk to it (the list of places, the map).
  function travel(o) {
    if (!known(o)) return;
    const spot = around(o.x, o.y).map(p => ({ p, path: blocked(p.x, p.y) ? null : findPath(map, me.tile, (a, b) => a === p.x && b === p.y, blocked) }))
      .filter(c => c.path).sort((a, b) => a.path.length - b.path.length)[0];
    if (!spot && !around(o.x, o.y).some(p => p.x === me.tile.x && p.y === me.tile.y)) return;   // out of reach, behind a closed gate
    if (spot) { halt(); me.b = body(spot.p.x + 0.5, spot.p.y + 0.5); me.tile = { ...spot.p }; if (lead) lead = makeFollower(me.b, blocked); snapCam = true; arrivedQuietly(); }
    if (lock) return;
    interact(o);
  }
  function arrivedQuietly() {
    P.setWorldPos({ island, x: me.tile.x, y: me.tile.y });
    const r = roomAt(map, me.tile.x, me.tile.y);
    if (r) { room = r; P.markSeen(island, r.key); }
  }

  // Reviews change the due list, not the terrain. Keep the traveller,
  // follower and camera where they stopped, even halfway across a tile.
  function refreshEncounters() {
    for (const mob of [...actors]) {
      if (mob.kind !== 'creature') continue;
      mob.due = P.lessonStatus(mob.id).due;
      if (mob.due) continue;
      occ.delete(tileKey(mob.x, mob.y));
      for (const list of [actors, people, all]) list.splice(list.indexOf(mob), 1);
    }
    // If more than five lessons were due, bring in the next waiting mobs.
    const count = actors.length;
    fillEncounters(me.tile);
    for (const mob of actors.slice(count)) {
      all.push(mob);
      people.push(mob);
      occ.set(tileKey(mob.x, mob.y), mob);
    }
    hud.replaceChildren(...hudContents());
    places.querySelector('.world-place-groups').replaceWith(placeList());
    dirty = true;
    if (!open) canvas.focus({ preventScroll: true });
  }

  function placeList() {
    const roomsInOrder = [map.rooms[0], ...map.rooms.filter(r => r.kind === 'district'), ...map.rooms.filter(r => r.kind === 'extra')];
    const found = P.journalView().found;
    return h('div', { class: 'world-place-groups' }, roomsInOrder.map(r => {
      const bar = r.unit >= 0 ? barrier(r.unit) : -1;
      if (bar >= 0) {
        const gateObj = r.kind === 'district' && gates[0] && r.unit === gates[0].unit ? gates.find(g => !g.shortcut) : null;
        return h('div', { class: 'world-place-group locked' }, h('h3', {}, r.title),
          h('p', { class: 'muted small' }, `Behind the gate guardian of ${track.units[bar].title}. Score ${Math.round(P.PASS * 100)}% on its checkpoint to open.`),
          gateObj ? h('ul', {}, h('li', {}, button(label(gateObj), () => travel(gateObj), 'link'))) : null);
      }
      const items = [...map.objects, ...actors.filter(a => a.kind !== 'gate')].filter(o => known(o) && roomAt(map, o.x, o.y) === r && (o.kind !== 'find' || found[o.id]));
      return h('div', { class: 'world-place-group' }, h('h3', {}, r.title+' · '+halls[r.territory].name),
        h('ul', {}, items.map(o => h('li', {}, button(label(o), () => travel(o), 'link')))));
    }));
  }

  // ---- the view: zoom, the map, the name of a place newly entered, the opening hints
  function zoom(d) { prefs.zoom = Math.max(0, Math.min(ZOOMS.length - 1, prefs.zoom + d)); savePrefs(); snapCam = true; dirty = true; }
  function showMap(marker = null) {
    if (open || lock) return;
    open = true; halt();
    openMap(overlay, { map, active:currentHall().index, island: ISLANDS[island].name, seen: new Set(P.journalView().seen[island] || []), at: me.tile, col, label, lockedUnit,
      places: [...map.objects, ...locals, ...landmarks].filter(o => known(o) && (o.kind !== 'find' || P.journalView().found[o.id])),
      next: marker || (prefs.guide ? guideTarget() : null),
      travel: o => { closeOverlay(); travel(o); }, close: closeOverlay });
  }
  function closeOverlay() { overlay.hidden = true; clear(overlay); open = false; canvas.focus({ preventScroll: true }); dirty = true; }
  let bannerTimer = 0;
  discover();
  function announce(title) {
    banner.textContent = title; banner.hidden = false;
    banner.classList.remove('show'); void banner.offsetWidth; banner.classList.add('show');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => { banner.hidden = true; }, 2600);
  }
  // Three one-line hints for a first landing, each gone as soon as it is done.
  const HINTS = [
    ['move', 'Arrow keys or W A S D to walk. A click or tap walks there.'],
    ['talk', 'Walk up to anyone and press Enter (or tap them). The arrow at the edge points to your first commission.'],
    ['map', 'M opens the map, J your field journal. Not everything worth finding is on the road.'],
  ];
  // Someone with lessons already finished is not shown them; what has been done is remembered.
  if (!fresh && Object.keys(P.progress().lessons || {}).length) for (const [k] of HINTS) prefs.hints[k] = true;
  let hintMoved = 0, hintTimer = 0;
  const hintNow = () => HINTS.find(([k]) => !prefs.hints[k]) || null;
  function showHint() {
    const now = hintNow();
    clearTimeout(hintTimer);
    if (!now) { hint.hidden = true; return; }
    clear(hint).append(h('span', {}, now[1]), button('Skip', () => { for (const [k] of HINTS) prefs.hints[k] = true; savePrefs(); showHint(); canvas.focus({ preventScroll: true }); }, 'link small'));
    hint.hidden = false;
    if (now[0] === 'map') hintTimer = setTimeout(() => hintDone('map'), 9000);
  }
  function hintDone(what) { if (prefs.hints[what]) return; prefs.hints[what] = true; savePrefs(); showHint(); }
  // where the pointer points: the lesson marked after a finish, or the next one that can be opened here
  function guideTarget() {
    const k = (mark && map.objects.find(o => fieldKeeper(o) && o.id === mark)) || nextKeeper;
    if (k) return k;
    return firstGate || null;
  }

  // ---- input
  const onKey = e => {
    if (document.querySelector('.last-riddle[open]')) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (chamber) {
      if (chamber.key(e, DIRS[e.code])) {
        e.preventDefault();
        if (!e.repeat) heldDirs = heldDirs.filter(c => c !== e.code).concat(e.code);
      }
      return;
    }
    const tag = e.target?.tagName;
    if (open) { if (e.key === 'Escape') { e.preventDefault(); if (!overlay.hidden) overlay.querySelector('[data-close]')?.click(); else close(); } return; }   // Enter and Space belong to the dialog
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const onMap = e.target === canvas || e.target === document.body;
    if (!onMap) return;
    const d = DIRS[e.code];
    if (d) {
      e.preventDefault();
      if (e.repeat) return;
      route = null; pending = null; dest = null; stick = null;          // a key takes over from a click
      heldDirs = heldDirs.filter(c => c !== e.code); heldDirs.push(e.code);
      if (!lock) { me.face = d; dirty = true; }                        // even the briefest tap turns the traveller
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const o = !lock && target();
      if (o) interact(o);
    } else if (e.key === 'm' || e.key === 'M') { e.preventDefault(); hintDone('map'); showMap(); }
    else if (e.key === 'j' || e.key === 'J') { e.preventDefault(); go('/journal'); }
    else if (e.key === '+' || e.key === '=') { e.preventDefault(); zoom(1); }
    else if (e.key === '-' || e.key === '_') { e.preventDefault(); zoom(-1); }
    else if (e.key === 'Escape') { route = null; pending = null; dest = null; }
  };
  const onKeyUp = e => { heldDirs = heldDirs.filter(c => c !== e.code); };
  const onBlur = () => { heldDirs = []; stick = null; pointerDown = null; };
  const tileUnder = e => {
    const r = canvas.getBoundingClientRect();
    return { fx: (e.clientX - r.left) / view.T + cam.x, fy: (e.clientY - r.top) / view.T + cam.y };
  };
  // what a click means: the thing drawn there (things stand taller than their tile), else the ground
  function pick(fx, fy) {
    const x = Math.floor(fx), y = Math.floor(fy);
    for (const monster of halls) if (Math.abs(fx-monster.x-.5) < 1.15 && fy > monster.y-1.6 && fy < monster.y+.9 && !objectAt(x,y)) return monster;
    return objectAt(x, y) || gates.find(p => !p.part && hitsGate(p, fx, fy)) || (fy - y < 0.75 ? objectAt(x, y + 1) : null);
  }
  const onPointer = e => {
    if (open) { if (overlay.hidden) close(); return; }
    if (lock) return;
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture?.(e.pointerId);
    const { fx, fy } = tileUnder(e);
    pointerDown = { t: clock, x: e.clientX, y: e.clientY, id: e.pointerId };
    heldDirs = [];
    const o = pick(fx, fy);
    if (o) walkTo(o.x, o.y, o); else walkTo(Math.floor(fx), Math.floor(fy));
  };
  // holding the pointer down steers towards it, like a stick
  const onPointerMove = e => {
    if (!pointerDown || e.pointerId !== pointerDown.id || open || lock) return;
    if (clock - pointerDown.t < 220 && Math.hypot(e.clientX - pointerDown.x, e.clientY - pointerDown.y) < 14) return;
    const { fx, fy } = tileUnder(e);
    stick = { x: fx, y: fy }; route = null; pending = null; dest = null;
  };
  const onPointerUp = e => { if (pointerDown && e.pointerId === pointerDown.id) { pointerDown = null; stick = null; } };
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointerdown', onPointer);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);

  // ---- drawing
  const view = { T: 32, w: 0, h: 0 };
  let ground = null;
  const amb = ambient(map);
  function draw(dt) {
    const w = stage.clientWidth, hh = canvas.clientHeight;
    if (!w || !hh) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(hh * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(hh * dpr); snapCam = true; }
    const T = view.T = Math.max(34, Math.min(84, Math.round(w / ZOOMS[prefs.zoom])));
    view.w = w; view.h = hh;
    const g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.imageSmoothingEnabled = false;
    follow(cam, { x: me.b.x, y: me.b.y - 0.35, vx: me.b.vx, vy: me.b.vy }, { w: w / T, h: hh / T }, { w: map.width, h: map.height }, dt / 1000, { reduced, walk: MOVE.walk, snap: snapCam });
    snapCam = false;
    const ox = Math.round(cam.x * T * dpr) / dpr, oy = Math.round(cam.y * T * dpr) / dpr;
    g.fillStyle = col.water;
    g.fillRect(0, 0, w, hh);
    g.save();
    if (!reduced && clock%23000<160) g.globalAlpha=.72;
    vista(g, art.sky, w, hh, ox, oy, T, map);
    g.restore();
    g.save();
    g.translate(-ox, -oy);
    const x0 = Math.max(0, Math.floor(ox / T) - 1), x1 = Math.min(map.width - 1, Math.ceil((ox + w) / T));
    const y0 = Math.max(0, Math.floor(oy / T) - 1), y1 = Math.min(map.height - 1, Math.ceil((oy + hh) / T) + 2);
    // Cache pixel terrain in square chunks,
    // as they come into view; the ring of chunks round the view is engraved
    // ahead when the browser is idle
    if (!ground || ground.T !== T || ground.col !== col || ground.dpr !== dpr) ground = { T, col, dpr, chunks: new Map() };
    const c0 = Math.floor(x0 / CHUNK), c1 = Math.floor(x1 / CHUNK), r0 = Math.floor(y0 / CHUNK), r1 = Math.floor(Math.min(y1, map.height - 1) / CHUNK);
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) g.drawImage(chunk(c, r), c * CHUNK * T, r * CHUNK * T, CHUNK * T, CHUNK * T);
    for (const k of ground.chunks.keys()) { const c = k % 1000, r = (k - c) / 1000; if (c < c0 - 2 || c > c1 + 2 || r < r0 - 2 || r > r1 + 2) ground.chunks.delete(k); }
    if (!ground.busy) {
      const want = [];
      for (let r = r0 - 1; r <= r1 + 1; r++) for (let c = c0 - 1; c <= c1 + 1; c++) if (c >= 0 && r >= 0 && c * CHUNK < map.width && r * CHUNK < map.height && !ground.chunks.has(r * 1000 + c)) want.push([c, r]);
      if (want.length) {
        const gr = ground; gr.busy = true;
        const later = window.requestIdleCallback || (f => setTimeout(f, 30));
        later(() => { gr.busy = false; if (ground === gr) { const [c, r] = want[0]; chunk(c, r); if (want.length > 1) dirty = true; } });
      }
    }
    if (!reduced) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (map.tiles[y]?.[x] === TILE.WATER) glints(g, x, y, T, clock, col);
    groundMarks(g, T);
    standingScene(g, T, x0, x1, y0, y1);
    mist(g, T, x0, x1, y0, y1);
    if (!reduced) amb.draw(g, T, clock, col, { x0, x1, y0, y1 });
    alerts(g, T);
    g.restore();
    pointer(g, T, w, hh);
  }
  function chunk(c, r) {
    const k = r * 1000 + c, have = ground.chunks.get(k);
    if (have) return have;
    const layer = terrain(map, ground.col, c, r, CHUNK, noise, art.ground);
    ground.chunks.set(k, layer);
    return layer;
  }
  // trees, crags and reeds as engraved sprites, with code shapes until each picture arrives
  const redraw = () => { dirty = true; };
  const localsArt = new Image();
  localsArt.onload=redraw;
  localsArt.src='/octopi/game/img/night/remnants.png';
  const art = nightArt(() => { ground = null; redraw(); }, P.gameView(island).index);
  const biome = ['coast', 'alpine', 'tropic', 'arid'].indexOf(map.climate);
  const restored = track.units.every((_, i) => guardState(i) === 'passed');
  const building = [0, 4, 5, 6][biome];
  function sceneryArt(name, x, y) {
    const tile = name === 'reeds' ? art.keepers?.[12] : art.places?.[name === 'tree' ? 8 + biome : 12];
    if (tile) return tile;
    const n = { tree: 3, crag: 2 }[name], a = scenery(n ? `${name}-${Math.floor(noise(x, y, 7) * n)}` : name);
    // what grows takes the climate's colour: frosted on the heights, olive on the dry keys
    return a ? sprite(a.src, (name === 'tree' ? col.treeRgb : name === 'reeds' ? col.reedRgb : col.cragRgb) || a.fill, redraw) : null;
  }
  // ---- standing things
  // Each stands with its feet a little above the tile's lower edge. Sizes are
  // the box (in tiles) the trimmed picture is fitted into.
  const FOOT = 0.86;
  const SIZE = {
    scout: [1.15, 1.2], keeper: [1.15, 1.2], guardian: [1.45, 1.6], monster: [2.85, 2.85], creature: [1.0, 0.95],
    sign: [1.0, 1.05], case: [1.2, 1.1], camp: [1.8, 1.65], dock: [2.4, 2.2], pool: [1.4, 1.2],
  };
  const FLAT = new Set(['dock', 'pool']);          // lie on the ground: no shadow of their own
  const characters = new Set(['keeper','scout','guardian','creature','resident']);
  const idles = new WeakMap();
  function idleSprite(o,source) {
    if (reduced || o.from || !characters.has(o.kind)) return source;
    let entry=idles.get(o);
    if (entry?.source!==source) {
      let cell=o.unit, home=island, sx=0, sy=0, size=source.width;
      if (o.kind==='resident') {
        cell=o.cell;
        size=96;
        sx=cell%8*size;
        sy=Math.floor(cell/8)*size;
      } else if (o.kind==='creature') {
        const mob=mobFor(o.id);
        home=mob.island;
        cell=mob.cell;
      } else if (o.kind!=='guardian') cell=keeperFor(o.id,island).cell;
      const rig=rigFor(o.kind,home,cell,o.id);
      entry={source, frame:idleFrame(source,sx,sy,size,rig)};
      idles.set(o,entry);
    }
    return entry.frame(clock);
  }
  // a sprite fitted into w × h tiles with its feet at (fx, fy); returns its top and width
  function stand(g, sp, fx, fy, T, [w, hgt]) {
    const b = sp.box || { x: 0, y: 0, w: sp.width, h: sp.height };
    const k = Math.min((w * T) / b.w, (hgt * T) / b.h), dw = b.w * k, dh = b.h * k;
    g.imageSmoothingEnabled = false;
    // Allow head and arm motion past the resting silhouette.
    if (sp.idle) g.drawImage(sp,fx-dw/2-b.x*k,fy-dh-b.y*k,sp.width*k,sp.height*k);
    else g.drawImage(sp, b.x, b.y, b.w, b.h, fx - dw / 2, fy - dh, dw, dh);
    return { top: fy - dh, w: dw };
  }
  // a hatched ellipse in ink, like the engraved trees' shadows
  function shadow(g, cx, cy, rx, ry, T) {
    g.save();
    g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.clip();
    g.fillStyle = col.inkDark; g.globalAlpha = 0.18; g.fill();
    g.globalAlpha = 0.55; g.strokeStyle = col.ink; g.lineWidth = Math.max(0.8, T / 40);
    const st = Math.max(2.5, T / 12);
    g.beginPath();
    for (let k = -rx - ry; k < rx + ry; k += st) { g.moveTo(cx + k - ry, cy + ry); g.lineTo(cx + k + ry, cy - ry); }
    g.stroke();
    g.restore();
  }
  // the picture for an object, or null while it loads (or if it has none)
  function spriteOf(o) {
    const cell = { dock: 2, camp: 3, case: 15 }[o.kind];
    if (cell != null && art.places) return art.places[cell];
    if (art.keepers) {
      if (o.kind === 'sign') return art.keepers[9];
      if (o.kind === 'pool') return art.keepers[10];
    }
    switch (o.kind) {
      case 'scout':
      case 'keeper': {
        const { art: portrait } = keeperFor(o.id, island);
        return sprite(portrait.src, portrait.fill, redraw, true);
      }
      case 'guardian': { const gd = guardianOf(track.id, o.unit); return gd.painted ? sprite(gd.img, GUARD_FILL[guardState(o.unit)], redraw, true) : null; }
      case 'creature': { const m = mobFor(o.id); return m?.painted ? sprite(m.img, '--s3', redraw, true) : null; }
      case 'sign': case 'dock': case 'pool': case 'camp': { const a = scenery(o.kind); return a && sprite(a.src, a.fill, redraw); }
      case 'case': { const a = scenery('desk'); return a && sprite(a.src, a.fill, redraw); }
      default: return null;
    }
  }
  // Ground pass for scenery only. Character status lives above the sprite.
  const posOf = o => [o.vx ?? o.x, o.vy ?? o.y];
  const mePos = () => [me.b.x - 0.5, me.b.y + MOVE.hh - FOOT];
  function underfoot(g, o, T) {
    const [ox, oy] = posOf(o), fx = (ox + 0.5) * T, fy = (oy + FOOT) * T, [w] = SIZE[o.kind] || [1, 1];
    if (characters.has(o.kind) || FLAT.has(o.kind) || o.kind==='gate' || o.kind==='find') return;
    shadow(g, fx, fy, T * w * 0.34, T * 0.11, T);
  }
  function thing(g, o, T) {
    const [ox, oy] = posOf(o), r = T * 0.36;
    const fx = (ox + 0.5) * T, fy = (oy + FOOT) * T, cx = fx, cy = (oy + 0.5) * T;
    if (o.kind === 'resident') {
      const size=(o.id==='fern' ? .81 : 1.28)*T;
      g.save();
      g.imageSmoothingEnabled=false;
      const trace=art.traces?.[biome*4+o.index];
      if(o.station && trace && !(o.id==='sella' && victories>=3)) {
        const side=o.cell%2 ? 1 : -1;
        stand(g,trace,fx+side*T*.56,fy-.05*T,T,[.78,.78]);
      }
      if (localsArt.naturalWidth) {
        if (reduced) g.drawImage(localsArt,o.cell%8*96,Math.floor(o.cell/8)*96,96,96,fx-size/2,fy-size,size,size);
        else g.drawImage(idleSprite(o,localsArt),fx-size/2,fy-size,size,size);
      }
      g.fillStyle='#ffdfab'; g.strokeStyle='#171d38'; g.lineWidth=2;
      g.font='bold '+Math.round(.38*T)+'px serif'; g.textAlign='center';
      g.strokeText('···',fx,fy-size); g.fillText('···',fx,fy-size);
      g.restore();
      return;
    }
    if (o.kind === 'gate') return drawGate(g, o, T, biome, art.gateposts);
    if (o.kind === 'landmark') {
      const [sheet, cell, size] = LANDMARKS[o.prop];
      const sprite = art[sheet]?.[cell];
      if (!sprite) return drawProp(g, o.prop, fx, fy, T, col, { lit: true, clock, still: reduced });
      g.save();
      if (fy > (me.b.y + MOVE.hh) * T && fy - me.b.y*T < size*T && Math.abs(me.b.x*T-fx) < size*T*.45) g.globalAlpha = .4;
      stand(g, sprite, fx, fy, T, [size, size]);
      const district = map.rooms[o.room].unit;
      if (district >= 0 && guardState(district)==='passed') {
        const angle = reduced ? 0 : clock/1400;
        for(let k=0;k<6;k++){
          const a=angle+k*Math.PI/3;
          g.fillStyle='#ffdc85';
          g.fillRect(fx+Math.cos(a)*T*.67,fy-T*.55+Math.sin(a)*T*.23,T*.055,T*.055);
        }
      }
      if (restored || (district >= 0 && learnedShare[o.room] === 1)) light(g,fx,fy-T*size*.55,T*1.25,'96,220,255');
      g.restore();
      return;
    }
    if (o.kind === 'find') return findMark(g, o, cx, (oy + 0.7) * T, T);
    if (o.kind === 'site') return siteMark(g, o, fx, fy, T);
    if (o.kind === 'monster') {
      const facade = art.strongholds?.[biome];
      if (!facade) return;
      const size = SIZE.monster;
      g.save();
      if (me.b.y + MOVE.hh < oy+FOOT && me.b.y > oy-2 && Math.abs(me.b.x-ox-.5)<1.2) g.globalAlpha = .45;
      stand(g, facade, fx, fy, T, size);
      const boss=P.gameView(island);
      if (o.index===boss.index && boss.pending) {
        // Reveal a lit passage in place of the sealed portcullis.
        const width = T*.55, height = T*.82;
        const bottom = fy - T*[.27,.28,.34,.29][biome];
        const gradient = g.createLinearGradient(0,bottom-height,0,bottom);
        gradient.addColorStop(0,'#2c1737');
        gradient.addColorStop(.65,'#bf5c29');
        gradient.addColorStop(1,'#ffec9e');
        g.fillStyle = gradient;
        g.beginPath();
        g.roundRect(fx-width/2,bottom-height,width,height,[width/2,width/2,0,0]);
        g.fill();
        if (art.chambers) {
          const w = art.chambers.width/2, h = art.chambers.height/2;
          const crop = h * width/height;
          g.save();
          g.clip();
          g.drawImage(art.chambers, (biome%2)*w + (w-crop)/2, Math.floor(biome/2)*h,
            crop, h, fx-width/2, bottom-height, width, height);
          g.restore();
        }
        light(g,fx,bottom-T*.14,T*1.1);
      }
      g.restore();
      return;
    }
    // Keep feet on the path. Light the silhouette while a riddle is due.
    const fight = o.kind==='scout' ? P.gameView(island) : null;
    const ready = (fight && o.territory===fight.index && !needsChange(fight,o.id) && fight.solved<fight.required) ||
      (o.kind === 'creature' && o.due > 0) ||
      (o.kind === 'guardian' && guardState(o.unit) === 'ready');
    const sp = spriteOf(o);
    if (ready) {
      const strength = reduced ? .9 : .78 + .22 * Math.sin(clock / 520);
      const height = SIZE[o.kind][1] * T;
      g.save();
      g.globalAlpha = strength;
      light(g, fx, fy - height * .48, height * 1.05, '255,194,71');
      g.restore();
      if (sp) {
        g.save();
        g.shadowColor = `rgba(255,214,105,${strength})`;
        g.shadowBlur = T * .19 * g.getTransform().a;
      }
    }
    g.lineWidth = 2.5;
    if (sp) {
      if (o.kind === 'keeper' && P.isDone(o.id)) light(g,fx,fy-T*.4,T);
      if (o.kind === 'camp' || o.kind === 'case') light(g,fx,fy-T*.45,T*1.4);
      if (o.kind === 'pool') light(g,fx,fy-T*.3,T,'87,211,255');
      if (o.kind === 'guardian' && guardState(o.unit)==='passed') light(g,fx,fy-T*.55,T*1.6,'101,239,210');
      const lying = FLAT.has(o.kind), dim = o.kind === 'keeper' && !available.has(o.id);
      if (dim) g.globalAlpha = 0.5;
      const top = stand(g, idleSprite(o,sp), fx, lying ? (o.y + 1) * T : fy, T, SIZE[o.kind]);
      if (ready) g.restore();
      g.globalAlpha = 1;
      badge(g, o, fx + top.w * 0.32, top.top + r * 0.35, r, top);
      return;
    }
    // ---- the shapes drawn until a picture loads, or for one that has none
    if (o.kind === 'keeper') {
      const ok = available.has(o.id), status = ok ? P.lessonStatus(o.id).status : 'soon';
      g.globalAlpha = ok ? 1 : 0.5;
      g.fillStyle = col.raised; g.strokeStyle = ringColour(col, status);
      if (o.linked) g.setLineDash([4, 3]);
      g.beginPath(); g.roundRect(cx - r, cy - r, 2 * r, 2 * r, 6); g.fill(); g.stroke(); g.setLineDash([]);
      g.fillStyle = col.strong;
      g.beginPath(); g.moveTo(cx, cy + r * 0.45); g.lineTo(cx - r * 0.62, cy + r * 0.25); g.lineTo(cx - r * 0.62, cy - r * 0.4); g.lineTo(cx, cy - r * 0.2); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(cx, cy + r * 0.45); g.lineTo(cx + r * 0.62, cy + r * 0.25); g.lineTo(cx + r * 0.62, cy - r * 0.4); g.lineTo(cx, cy - r * 0.2); g.closePath(); g.fill();
      g.globalAlpha = 1;
      badge(g, o, cx + r, cy - r, r, { top: cy - r, w: 2 * r });
    } else if (o.kind === 'guardian') {
      const st = guardState(o.unit);
      g.fillStyle = st === 'passed' ? col.okMark : st === 'ready' ? col.accent : col.raised; g.strokeStyle = st === 'passed' ? col.okMark : col.line;
      g.beginPath(); g.moveTo(cx, cy - r * 1.1); g.lineTo(cx + r, cy); g.lineTo(cx, cy + r * 1.1); g.lineTo(cx - r, cy); g.closePath(); g.fill(); g.stroke();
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
    } else if (o.kind === 'creature') {
      g.fillStyle = col.s3; g.globalAlpha = 0.85; g.beginPath();
      g.moveTo(cx - r * 0.7, cy + r * 0.8); g.quadraticCurveTo(cx - r * 0.9, cy - r, cx, cy - r); g.quadraticCurveTo(cx + r * 0.9, cy - r, cx + r * 0.7, cy + r * 0.8);
      g.lineTo(cx + r * 0.25, cy + r * 0.5); g.lineTo(cx, cy + r * 0.85); g.lineTo(cx - r * 0.25, cy + r * 0.5); g.closePath(); g.fill();
      g.globalAlpha = 1; g.fillStyle = col.strong;
      for (const dx of [-0.25, 0.25]) { g.beginPath(); g.arc(cx + dx * r, cy - r * 0.25, r * 0.12, 0, Math.PI * 2); g.fill(); }
    }
  }
  // Something left to be found: a glint in the grass until it is read, a small open book after.
  function findMark(g, o, cx, cy, T) {
    const got = Boolean(P.journalView().found[o.id]), s = T * 0.16;
    g.save();
    g.strokeStyle = col.inkDark; g.lineWidth = Math.max(1, T / 30); g.lineJoin = 'round';
    g.fillStyle = col.raised;
    g.beginPath(); g.moveTo(cx, cy + s * 0.5); g.lineTo(cx - s * 1.6, cy + s * 0.1); g.lineTo(cx - s * 1.6, cy - s * 1.1); g.lineTo(cx, cy - s * 0.7); g.lineTo(cx + s * 1.6, cy - s * 1.1); g.lineTo(cx + s * 1.6, cy + s * 0.1); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(cx, cy - s * 0.7); g.lineTo(cx, cy + s * 0.5); g.stroke();
    if (!got) {
      // a four-pointed glint that turns slowly
      const p = reduced ? 1 : 0.7 + 0.3 * Math.sin(clock / 420 + o.x), gy = cy - s * 2.6;
      g.fillStyle = col.noteMark; g.globalAlpha = 0.95;
      g.beginPath();
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, rr = (k % 2 ? 0.28 : 1) * s * 1.25 * p; g.lineTo(cx + Math.cos(a) * rr, gy + Math.sin(a) * rr); }
      g.closePath(); g.fill(); g.stroke();
    }
    g.restore();
  }
  // A fieldwork site: a brass instrument on a tripod, with a mark until it has been tried.
  function siteMark(g, o, fx, fy, T) {
    const u = T / 32, tried = Boolean(P.journalView().field[o.id]?.runs);
    if (art.places) {
      if (tried) light(g,fx,fy-T*.83,T,'87,231,247');
      stand(g,art.places[13],fx,fy,T,[1.15,1.15]);
      if (!tried) { g.fillStyle=col.accent; g.fillRect(fx-2*u,fy-43*u,4*u,4*u); }
      return;
    }
    g.save(); g.translate(fx, fy); g.scale(u, u);
    g.strokeStyle = col.inkDark; g.lineWidth = 1.3; g.lineJoin = 'round'; g.lineCap = 'round';
    for (const x of [-9, 0, 9]) { g.beginPath(); g.moveTo(0, -20); g.lineTo(x, 0); g.stroke(); }
    g.fillStyle = col.noteMark; g.beginPath(); g.roundRect(-9, -29, 18, 9, 2); g.fill(); g.stroke();
    g.fillStyle = col.well; g.beginPath(); g.arc(-9, -24.5, 3.4, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = col.s5; g.beginPath(); g.arc(4, -31, 3, 0, Math.PI * 2); g.fill(); g.stroke();
    if (!tried) {
      const bob = reduced ? 0 : Math.sin(clock / 300) * 1.5;
      g.fillStyle = col.accent; g.beginPath(); g.moveTo(0, -38 + bob); g.lineTo(-4.5, -45 + bob); g.lineTo(4.5, -45 + bob); g.closePath(); g.fill(); g.stroke();
    }
    g.restore();
  }
  // What floats over a head: a keeper's learned mark, a guardian's state,
  // with shapes as well as colours.
  function badge(g, o, bx, by, r, top) {
    if (o.kind==='scout') {
      g.fillStyle=col.accent; g.strokeStyle=col.inkDark; g.lineWidth=2;
      g.font='bold '+Math.round(view.T*.42)+'px serif'; g.textAlign='center';
      g.strokeText('!',bx,by); g.fillText('!',bx,by);
    }
    if (o.kind === 'keeper' && o.id === mark && !o.linked) {
      // the next lesson, marked from a finish dialog: an ink arrow bobbing over the keeper
      const cx = (o.x + 0.5) * view.T, y = top.top - view.T * (0.35 + (reduced ? 0 : 0.08 * Math.sin(clock / 260)));
      g.save(); g.fillStyle = col.accent; g.strokeStyle = col.inkDark; g.lineWidth = Math.max(1.5, view.T / 26);
      g.beginPath(); g.moveTo(cx, y); g.lineTo(cx - r * 0.55, y - r * 0.6); g.lineTo(cx - r * 0.2, y - r * 0.6); g.lineTo(cx - r * 0.2, y - r * 1.2);
      g.lineTo(cx + r * 0.2, y - r * 1.2); g.lineTo(cx + r * 0.2, y - r * 0.6); g.lineTo(cx + r * 0.55, y - r * 0.6); g.closePath(); g.fill(); g.stroke();
      g.restore();
    }
    if (o.kind === 'keeper') {
      if (!o.linked) plaque(g, o, view.T, top);
      const status = available.has(o.id) ? P.lessonStatus(o.id).status : 'soon';
      if (status === 'learned' || status === 'mastered') { g.fillStyle = ringColour(col, status); g.beginPath(); g.arc(bx, by, r * 0.34, 0, Math.PI * 2); g.fill(); }
    } else if (o.kind === 'guardian') {
      const st = guardState(o.unit);
      if (st === 'waiting') return;
      g.fillStyle = col.raised; g.strokeStyle = st === 'passed' ? col.okMark : col.accent; g.lineWidth = 2;
      g.beginPath(); g.arc(bx, by, r * 0.38, 0, Math.PI * 2); g.fill(); g.stroke();
      g.beginPath();
      if (st === 'passed') { g.moveTo(bx - r * 0.18, by); g.lineTo(bx - r * 0.05, by + r * 0.15); g.lineTo(bx + r * 0.2, by - r * 0.15); g.stroke(); }
      else { g.fillStyle = col.accent; g.arc(bx, by, r * 0.14, 0, Math.PI * 2); g.fill(); }
    }
  }
  // a keeper's number in its district, on a small plaque, in the colour of how well it is learned
  function plaque(g, o, T, top) {
    const n = orderOf.get(`${o.unit}#${o.id}`);
    if (!n) return;
    const status = available.has(o.id) ? P.lessonStatus(o.id).status : 'soon', s = Math.max(15, T * 0.34), cx = (o.x + 0.5) * T - top.w * 0.36, cy = top.top + s * 0.2;
    g.save();
    g.globalAlpha = available.has(o.id) ? 1 : 0.55;
    g.fillStyle = col.raised; g.strokeStyle = ringColour(col, status); g.lineWidth = Math.max(1.5, T / 24);
    g.beginPath(); g.roundRect(cx - s / 2, cy - s / 2, s, s, s * 0.22); g.fill(); g.stroke();
    g.fillStyle = col.strong; g.font = `700 ${Math.round(s * 0.62)}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(n), cx, cy + s * 0.04);
    g.restore();
  }
  const cycles = new Map();
  function traveller(g, T, actor = me) {
    const fx = actor.b.x * T, fy = (actor.b.y + MOVE.hh) * T;
    if (art.travellers && art.stride && art.cast) {
      const [dx,dy] = actor.face;
      const step = actor.moving ? Math.sin(actor.phase) : 0;
      const frame = walkFrame(P.traveller() === 'female', dx, dy, actor.phase, actor.moving);
      const lift = reduced ? 0 : actor.moving ? (dx ? 0 : Math.abs(step)*.04) : Math.sin(clock/520)*.014;
      g.save();
      g.translate(Math.round(fx),Math.round(fy-lift*T));
      if (dx<0) g.scale(-1,1);
      light(g, (dy>0 && !dx?-.25:.25)*T,-.35*T,T*1.75);

      if (dx && actor.moving) {
        if (!cycles.has(frame)) cycles.set(frame, profileCycle(art.stride[frame]));
        const frames = cycles.get(frame);
        // Begin with the feet passing under the coat, halfway between contacts.
        const pose = walkIndex(actor.phase + Math.PI/2);
        stand(g,frames[pose],0,0,T,[1.48,1.48]);
      } else {
        const sheet = dx ? art.stride : art.travellers;
        // The trailing boot disappears behind the coat in the front/back
        // contact poses. Draw it bent under the hem, behind the leading foot.
        if (!dx && frame % 4) {
          const farFoot = frame % 4 === 1 ? 49 : 40;
          const u = T * 1.48 / 96;
          g.drawImage(sheet[frame - frame % 4], farFoot, 76, 8, 16,
            (farFoot - 48) * u, -21 * u, 8 * u, 12 * u);
        }
        stand(g,sheet[frame],0,0,T,[1.48,1.48]);
      }
      g.restore();
      return;
    }
    drawWalker(g, fx, fy, T * 1.05, { face: actor.face, phase: actor.phase, moving: actor.moving, idle: reduced ? 0 : actor.idle, col, wading: actor === me && tileAt(map, actor.tile.x, actor.tile.y) === TILE.SHALLOW });
  }
  const companionStrips = new Map(), companionIdles = new Map();
  const companions = lead && new Image();
  if (companions) {
    companions.onload = redraw;
    companions.src = '/octopi/game/img/night/companions.png';
  }
  function follower(g, T, actor = me, companion = lead) {
    if (!companions.naturalWidth) return;
    const p = companion.p, swing = actor.moving ? Math.sin(actor.phase) : 0;
    const [dx,dy] = p.face;
    const column = dx ? 4 : dy < 0 ? 2 : 0;
    const lift = reduced || dx ? 0 : Math.abs(swing) * .015;
    const x = p.x*T, y = (p.y + MOVE.hh)*T, size = 1.18*T;
    g.save();
    g.translate(Math.round(x), Math.round(y - lift*T));
    if (dx < 0) g.scale(-1,1);
    g.imageSmoothingEnabled = false;
    if (actor.moving) {
      if (!companionStrips.has(column)) companionStrips.set(column, companionCycle(companions, avatar, column));
      g.drawImage(companionStrips.get(column), walkIndex(actor.phase)*72, 0, 72, 72, -size/2, -size, size, size);
    } else if (!reduced) {
      if (!companionIdles.has(column)) {
        const rig=rigFor('companion','',avatar,AVATARS[avatar]);
        companionIdles.set(column,idleFrame(companions,column*72,avatar*72,72,rig));
      }
      g.drawImage(companionIdles.get(column)(clock),-size/2,-size,size,size);
    } else {
      g.drawImage(companions, column*72, avatar*72, 72, 72, -size/2, -size, size, size);
    }
    g.restore();
  }
  // What lies on the ground: footprints, ripples and bent reeds; where a
  // click is leading and the way there; and the ground a watching mob can see.
  function groundMarks(g, T) {
    g.save();
    g.fillStyle='#ffdc9d';
    for (const o of locals) for (const [i,p] of o.trail.entries()) {
      g.globalAlpha=.31-i*.028;
      const x=(p.x+.5)*T, y=(p.y+.5)*T;
      for(const side of [-1,1]) {
        g.beginPath();
        g.ellipse(x+side*.095*T,y+side*.09*T,.044*T,.082*T,-.26,0,Math.PI*2);
        g.fill();
      }
    }
    g.restore();
    if (!prefs.quiet) for (const m of actors) {
      if (m.kind !== 'creature' || met.has(m.id) || m.route) continue;
      g.save(); g.strokeStyle = col.accent; g.globalAlpha = 0.5; g.lineWidth = Math.max(1, T / 32);
      for (let k = 1; k <= SIGHT; k++) {
        const x = m.x + m.face[0] * k, y = m.y + m.face[1] * k;
        if (blocked(x, y)) break;
        g.save(); g.beginPath(); g.rect(x * T + 3, y * T + 3, T - 6, T - 6); g.clip();
        g.beginPath();
        for (let q = -T; q < T; q += Math.max(5, T / 6)) { g.moveTo(x * T + q, y * T + T); g.lineTo(x * T + q + T, y * T); }
        g.stroke(); g.restore();
      }
      g.restore();
    }
    if (dest) {
      const p = reduced ? 0.5 : ((clock - dest.t0) / 900) % 1, cx = dest.x * T, cy = dest.y * T;
      g.save(); g.strokeStyle = col.strong; g.fillStyle = col.strong; g.lineWidth = Math.max(1.5, T / 24);
      if (route && route.length > 1) {
        g.globalAlpha = 0.5; g.setLineDash([2, T * 0.22]); g.lineCap = 'round';
        g.beginPath(); g.moveTo(me.b.x * T, me.b.y * T);
        for (const q of route) g.lineTo((q.x + 0.5) * T, (q.y + 0.5) * T);
        g.stroke(); g.setLineDash([]);
      }
      if (!dest.to) {
        g.globalAlpha = 0.85 - p * 0.5;
        g.beginPath(); g.ellipse(cx, cy, T * (0.2 + p * 0.14), T * (0.1 + p * 0.07), 0, 0, Math.PI * 2); g.stroke();
        g.globalAlpha = 0.9; g.beginPath(); g.arc(cx, cy, T * 0.045, 0, Math.PI * 2); g.fill();
      } else if (!characters.has(dest.to.kind)) {
        // Mark destinations on the ground only for scenery.
        g.globalAlpha = 0.8; g.strokeStyle = col.accent;
        g.beginPath(); g.ellipse((dest.to.x + 0.5) * T, (dest.to.y + FOOT) * T, T * (0.5 + 0.04 * Math.sin(p * Math.PI * 2)), T * 0.19, 0, 0, Math.PI * 2); g.stroke();
      }
      g.restore();
    }
    for (const e of effects) {
      const p = (clock - e.t0) / e.ms;
      if (e.kind === 'rustle') {
        g.save(); g.strokeStyle = col.reed; g.lineWidth = Math.max(1.2, T / 28); g.globalAlpha = 1 - p;
        const cx = (e.x + 0.5) * T, cy = (e.y + 0.8) * T, sway = Math.sin(p * Math.PI * 4) * T * 0.08;
        g.beginPath();
        for (const k of [-0.28, -0.1, 0.1, 0.28]) { g.moveTo(cx + k * T, cy); g.quadraticCurveTo(cx + k * T + sway, cy - T * 0.25, cx + k * T * 1.3 + sway * 1.6, cy - T * (0.42 + Math.abs(k) * 0.3)); }
        g.stroke(); g.restore();
      } else if (e.kind === 'print') {
        g.save(); g.fillStyle = col.inkDark; g.globalAlpha = 0.3 * (1 - p);
        g.translate(e.x * T, e.y * T); g.rotate(e.a);
        g.beginPath(); g.ellipse(0, 0, T * 0.045, T * 0.085, 0, 0, Math.PI * 2); g.fill();
        g.restore();
      } else if (e.kind === 'ripple') {
        g.save(); g.strokeStyle = col.waveHi; g.globalAlpha = 0.7 * (1 - p); g.lineWidth = Math.max(1, T / 30);
        g.beginPath(); g.ellipse(e.x * T, e.y * T, T * (0.12 + p * 0.38), T * (0.05 + p * 0.16), 0, 0, Math.PI * 2); g.stroke();
        g.restore();
      } else if (e.kind === 'blade') {
        g.save(); g.strokeStyle = col.ink; g.globalAlpha = 0.7 * (1 - p); g.lineWidth = Math.max(1, T / 34);
        g.beginPath();
        for (const k of [-1, 1]) { g.moveTo(e.x * T, e.y * T); g.quadraticCurveTo((e.x + k * 0.1) * T, (e.y - 0.1) * T, (e.x + k * (0.14 + p * 0.1)) * T, (e.y - 0.14 + p * 0.05) * T); }
        g.stroke(); g.restore();
      } else if (e.kind === 'no') {
        g.save(); g.strokeStyle = col.soft; g.globalAlpha = 0.8 * (1 - p); g.lineWidth = Math.max(1.5, T / 22); g.lineCap = 'round';
        const s = T * 0.13;
        g.beginPath(); g.moveTo(e.x * T - s, e.y * T - s); g.lineTo(e.x * T + s, e.y * T + s); g.moveTo(e.x * T + s, e.y * T - s); g.lineTo(e.x * T - s, e.y * T + s); g.stroke();
        g.restore();
      }
    }
  }
  function alerts(g, T) {
    for (const e of effects) {
      if (e.kind !== 'alert') continue;
      const p = Math.min(1, (clock - e.t0) / 140), [ox, oy] = e.who === me ? mePos() : posOf(e.who);
      const tall = e.who === me ? 1.45 : (SIZE[e.who.kind] || [1, 1.2])[1] + 0.3;
      const cx = (ox + 0.5) * T, cy = (oy + FOOT - tall) * T - T * 0.18, s = T * 0.2 * (0.6 + 0.4 * p);
      g.save();
      g.fillStyle = col.raised; g.strokeStyle = col.inkDark; g.lineWidth = Math.max(1.5, T / 26);
      g.beginPath(); g.roundRect(cx - s, cy - s * 1.25, 2 * s, 2.5 * s, s * 0.5); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(cx - s * 0.3, cy + s * 1.2); g.lineTo(cx, cy + s * 1.7); g.lineTo(cx + s * 0.3, cy + s * 1.2); g.fill();
      g.fillStyle = col.accent; g.font = `800 ${Math.round(s * 1.9)}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('!', cx, cy + s * 0.05);
      g.restore();
    }
  }
  // Everything on screen that stands up, back to front: scenery, lamps,
  // landmarks, people and the traveller, sorted by where their feet are.
  function standingScene(g, T, x0, x1, y0, y1) {
    const items = all.filter(o => !o.part && o.x >= x0 - 2 && o.x <= x1 + 2 && o.y >= y0 - 1 && o.y <= y1 + 3);
    for (const o of items) if (o.kind !== 'landmark') underfoot(g, o, T);
    const [, myY] = mePos();
    shadow(g, me.b.x * T, (me.b.y + MOVE.hh) * T, T * 0.3, T * 0.1, T);
    // Keep the portcullis solid and the approaching traveller visible on either bank.
    const order = items.map(o => ({
      y: o.kind === 'gate' ? Math.min(o.foot, myY + FOOT) : posOf(o)[1] + FOOT,
      draw: () => thing(g, o, T),
    }));
    // The research lodge sits on the harbour shore, outside the jetty.
    if (art.places && Math.abs(map.spawn.y-me.b.y)<20 && Math.abs(map.spawn.x-me.b.x)<20) {
      const { x, y, size } = map.lodge;
      const jetty = map.spawn.x+.5;
      for (const side of [-1,1]) {
        const lx = (jetty + side*.58)*T, ly = (map.spawn.y+map.spawn.face[1]*2.4)*T;
        stand(g,art.places[14],lx,ly,T,[.88,1.18]);
        light(g,lx+.14*T,ly-.72*T,T*1.25);
      }
      order.push({ y, draw: () => {
        g.save();
        if (Math.abs(me.b.x-x)<1.55 && me.b.y<y && me.b.y>y-3) g.globalAlpha=.34;
        stand(g,art.places[building],x*T,y*T,T,[size,size]);
        light(g,x*T,(y-1.1)*T,T*1.7);
        // Lit panes along the quay record completed lessons in course order.
        const lessons = track.units.flatMap(u => unitEntries(track,u)).filter(Boolean);
        const cols = Math.min(16,lessons.length);
        const pane = Math.min(.13,2.4/cols)*T;
        lessons.forEach((l,i) => {
          if (!P.isDone(l.id)) return;
          const px=x*T+(i%cols-cols/2)*pane, py=y*T-Math.floor(i/cols)*pane;
          g.fillStyle='#141327'; g.fillRect(px,py,pane+1,pane+1);
          g.fillStyle='#ffe199'; g.fillRect(px+1,py+1,pane-2,pane-2);
        });
        g.restore();
      } });
    }
    order.push({ y: myY + FOOT + 0.01, draw: () => traveller(g, T) });
    if (lead) order.push({ y: lead.p.y + MOVE.hh, draw: () => follower(g, T) });
    for (const p of lamps) if (p.x >= x0 - 1 && p.x <= x1 + 1 && p.y >= y0 - 1 && p.y <= y1 + 2) {
      const lit = p.n < Math.round(learnedShare[p.room] * map.rooms[p.room].lamps + 1e-9);
      order.push({ y: p.y + 0.95, draw: () => {
        const x=(p.x+.5)*T, y=(p.y+.95)*T;
        const [sheet, cell, size, dx, dy] = LAMPS[p.kind];
        const sprite = art[sheet]?.[cell];
        if (!sprite) return drawProp(g,p.kind,x,y,T,col,{lit,clock,still:reduced});
        g.save();
        if (!lit) g.globalAlpha=.55;
        stand(g,sprite,x,y,T,[size,size]);
        if (lit) light(g,x+dx*T,y-dy*T,T*1.5,p.kind === 'stone' ? '115,214,255' : undefined);
        g.restore();
      } });
    }
    // scenery: a tree or crag that stands in front of the traveller and would
    // hide them is drawn thin. Only reeds move in the wind.
    for (let y = y0; y <= Math.min(map.height - 1, y1 + 1); y++) for (let x = x0; x <= x1; x++) {
      const t = map.tiles[y][x];
      if (t !== TILE.TREE && t !== TILE.ROCK && t !== TILE.REED) continue;
      const name = t === TILE.ROCK ? 'crag' : t === TILE.TREE ? 'tree' : 'reeds';
      const hides = t !== TILE.REED && y + 0.98 > me.b.y + MOVE.hh && y - me.b.y < 1.25 && Math.abs(x + 0.5 - me.b.x) < 0.85;
      order.push({ y: y + 0.98, draw: () => {
        const sp = sceneryArt(name, x, y);
        const sway = !reduced && t === TILE.REED ? Math.sin(clock / 700 + x * 1.3 + y * 0.7) * 0.05 : 0;
        if (sp && (art.places?.includes(sp) || art.keepers?.includes(sp))) {
          const size = t === TILE.TREE ? 1.65 + noise(x,y)*.64 : t === TILE.ROCK ? 1.17 : .56 + noise(x,y,23)*.38;
          g.save();
          if (hides || (t===TILE.TREE && y>me.b.y && y-me.b.y<1.9 && Math.abs(x+.5-me.b.x)<1)) g.globalAlpha=.35;
          // Keep the trunk on its collision tile but break up repeated silhouettes.
          const spread = t === TILE.REED ? .35 : .19;
          g.translate(Math.round((x+.5+sway+(noise(x,y,43)-.5)*spread)*T),
            Math.round((y+.98-noise(x,y,84)*spread*.65)*T));
          if (noise(x,y,115) < .5) g.scale(-1,1);
          stand(g,sp,0,0,T,[size,size]);
          g.restore();
          return;
        }
        if (!hides && !sway) return standing(g, t, x, y, T, col, sp, 'body');
        g.save();
        if (hides) g.globalAlpha = 0.42;
        if (sway) { const bx = (x + 0.5) * T, by = (y + 0.98) * T; g.translate(bx, by); g.transform(1, 0, -sway, 1, 0, 0); g.translate(-bx, -by); }
        standing(g, t, x, y, T, col, sp, 'body');
        g.restore();
      } });
    }
    order.sort((a, b) => a.y - b.y);
    for (const it of order) it.draw();
  }
  // The mist that lies over a district not yet learned: a few slow drifts of
  // pale haze, fewer and fainter as its lessons are learned.
  function mist(g, T, x0, x1, y0, y1) {
    for (const r of map.rooms) {
      const d = 1 - learnedShare[r.index];
      if (d <= 0.02 || r.land.x1 < x0 || r.land.x0 > x1 || r.land.y1 < y0 || r.land.y0 > y1) continue;
      const w = r.land.x1 - r.land.x0, hgt = r.land.y1 - r.land.y0, n = Math.round(4 + d * 5);
      for (let k = 0; k < n; k++) {
        const drift = reduced ? 0 : clock / 26000;
        const fx = r.land.x0 + ((noise(r.index, k, 3) + drift * (0.6 + noise(r.index, k, 5))) % 1) * w, fy = r.land.y0 + noise(r.index, k, 4) * hgt + (reduced ? 0 : Math.sin(clock / 5000 + k) * 0.4);
        if (fx < x0 - 5 || fx > x1 + 5 || fy < y0 - 5 || fy > y1 + 5) continue;
        const rad = (3 + noise(r.index, k, 6) * 2.5) * T;
        const gr = g.createRadialGradient(fx * T, fy * T, 0, fx * T, fy * T, rad);
        gr.addColorStop(0, `rgba(${col.mist.join(',')},${(0.2 * d).toFixed(3)})`); gr.addColorStop(1, `rgba(${col.mist.join(',')},0)`);
        g.fillStyle = gr;
        g.save(); g.translate(fx * T, fy * T); g.scale(1.7, 0.7); g.translate(-fx * T, -fy * T);
        g.beginPath(); g.arc(fx * T, fy * T, rad, 0, Math.PI * 2); g.fill();
        g.restore();
      }
    }
  }
  // An arrow at the edge of the view towards the next lesson, when it is off screen.
  function pointer(g, T, w, hh) {
    if (!prefs.guide || open) return;
    const o = guideTarget();
    if (!o) return;
    const sx = (o.x + 0.5 - cam.x) * T, sy = (o.y + 0.3 - cam.y) * T, m = 34;
    if (sx > m && sx < w - m && sy > m && sy < hh - m) return;
    const cx = w / 2, cy = hh / 2, dx = sx - cx, dy = sy - cy, k = Math.min((cx - m) / Math.abs(dx || 1e-6), (cy - m) / Math.abs(dy || 1e-6));
    const px = cx + dx * k, py = cy + dy * k, a = Math.atan2(dy, dx), s = 11;
    g.save(); g.translate(px, py); g.rotate(a);
    g.fillStyle = col.accent; g.strokeStyle = col.inkDark; g.lineWidth = 1.5; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(s, 0); g.lineTo(-s * 0.7, -s * 0.75); g.lineTo(-s * 0.3, 0); g.lineTo(-s * 0.7, s * 0.75); g.closePath(); g.fill(); g.stroke();
    g.restore();
  }

  // ---- the loop
  let lastWhere = '', lastPrompt = '';
  function words() {
    const w = `${ISLANDS[island].name} · ${room ? room.title : 'At sea'}`;
    if (w !== lastWhere) { where.textContent = w; lastWhere = w; }
    const o = open || lock ? null : target();
    const p = o ? `${label(o)} · Enter or tap to talk` : '';
    if (p !== lastPrompt) { prompt.textContent = p; prompt.hidden = !p; lastPrompt = p; }
  }
  function move(dt) {
    let input = null;
    if (!lock && !open) {
      input = heldInput();
      if (!input && stick) { const dx = stick.x - me.b.x, dy = stick.y - me.b.y, d = Math.hypot(dx, dy); input = d > 0.35 ? { x: dx / d, y: dy / d } : null; }
      if (!input && route) {
        const d = steer(me.b, route, solid);
        if (d) input = d;
        else { route = null; dest = null; if (pending) { const o = pending; pending = null; interact(o); } }
      }
    }
    const before = speedOf(me.b);
    const went = step(me.b, input || { x: 0, y: 0 }, dt / 1000, solid);
    // never left standing inside something that has just moved onto the tile
    if (collides(me.b.x, me.b.y, solid)) { me.b.x += (me.tile.x + 0.5 - me.b.x) * 0.35; me.b.y += (me.tile.y + 0.5 - me.b.y) * 0.35; }
    if (input) me.face = facing(me.face, input);
    const moving = went > 1e-4;
    // a click's route that is going nowhere (something stepped in the way) is dropped
    if (route && input && !moving) { me.stuck = (me.stuck || 0) + dt; if (me.stuck > 350) { route = null; dest = null; pending = null; } } else me.stuck = 0;
    if (moving) {
      me.idle = 0;
      // advance by distance travelled so the cadence follows acceleration
      const length = me.face[0] ? STEP_LENGTH : .80;
      const contactOffset = me.face[0] ? .5 : 0;
      const wasFoot = Math.floor(me.phase / Math.PI + contactOffset);
      me.phase += (went / length) * Math.PI;
      hintMoved += went; if (hintMoved > 3) hintDone('move');
      const foot = Math.floor(me.phase / Math.PI + contactOffset);
      if (foot !== wasFoot && !reduced) footfall(foot % 2 ? 1 : -1);
      lead?.advance(me.b);
      dirty = true;
    } else if (before > 0 || me.moving) dirty = true;
    else me.idle += dt;
    if (moving !== me.moving) { me.moving = moving; if (!moving) me.phase = 0; }
    const t = tileOf(me.b);
    if (t.x !== me.tile.x || t.y !== me.tile.y) { me.tile = t; arrived(); }
  }
  // each footfall leaves its mark, by the ground under it
  function footfall(side) {
    const t = tileAt(map, me.tile.x, me.tile.y), px = me.b.x + (me.face[1] ? side * 0.09 : 0), py = me.b.y + MOVE.hh + (me.face[0] ? side * 0.05 : 0);
    if (t === TILE.SAND) effects.push({ kind: 'print', x: px, y: py, a: Math.atan2(me.face[0], -me.face[1]), t0: clock, ms: 5000 });
    else if (t === TILE.SHALLOW) effects.push({ kind: 'ripple', x: px, y: py, t0: clock, ms: 800 });
    else if (t === TILE.GRASS || t === TILE.FLOWER) effects.push({ kind: 'blade', x: px, y: py, t0: clock, ms: 380 });
  }
  const loop = ticker(dt => {
    if (host.inert) return; // Freeze the world while Save & Quit awaits disk confirmation.
    clock += dt;
    if (chamber) return chamber.tick(dt, heldInput());
    move(dt);
    moveActors(dt);
    for (let i = effects.length - 1; i >= 0; i--) if (clock - effects[i].t0 > effects[i].ms) effects.splice(i, 1);
    if (dirty || !reduced) { draw(dt); words(); dirty = false; }
  });
  loop.start();
  draw(16); words();
  showHint();
  if (fresh || saved?.x<0) announce(ISLANDS[island].name+' · '+stories[island].house);
  // a marked lesson on another island: say where it is
  if (mark && !map.objects.some(o => fieldKeeper(o) && o.id === mark)) {
    const m = findLesson(mark), other = m && ISLANDS[m.track];
    if (other) setTimeout(() => show('The next shelf', [narr(`“${commission(m.id).title}” is kept on ${other.name}. The dock in the harbour sails there.`)], []), 0);
    mark = null;
  }
  canvas.focus({ preventScroll: true });

  const api = {
    island, map, actors, refreshEncounters,
    fieldAction(id) {
      const v=P.gameView(island);
      const o=keepers.find(k=>k.id===id && fieldKeeper(k) && k.territory===v.index &&
        Math.hypot(me.tile.x-k.x,me.tile.y-k.y)<2);
      if (!o || v.solved>=v.required) return null;
      return {label:needsChange(v,id)?'Find another keeper':'Field riddles · '+v.monster,run:()=>startField(o)};
    },
    pos: () => ({ x: me.tile.x, y: me.tile.y }),
    // for the checks: exact position, speed, the camera and the tile size
    state: () => ({ x: me.b.x, y: me.b.y, vx: me.b.vx, vy: me.b.vy, face: me.face, cam: { x: cam.x, y: cam.y }, T: view.T, zoom: prefs.zoom, route: route ? route.length : 0, room: room?.key ?? null, lock }),
    find: (kind, id) => all.find(o => o.kind === kind && (id === undefined || o.id === id || o.unit === id)) || null,
    travel: o => travel(o),
    walkTo: (x, y) => walkTo(x, y),
    place: (x, y) => { halt(); me.b = body(x + 0.5, y + 0.5); me.tile = { x, y }; snapCam = true; arrivedQuietly(); dirty = true; },
    canReach: (x, y) => Boolean(findPath(map, me.tile, (a, b) => a === x && b === y, blocked)),
    setZoom: z => { prefs.zoom = Math.max(0, Math.min(ZOOMS.length - 1, z)); snapCam = true; dirty = true; },
    dialogOpen: () => open,
    sceneOpen: () => sceneOpen,
    scene: {
      open() {
        if (vn.open) vn.dismiss();
        open = true; sceneOpen = true; halt();
        clear(sceneEl);
        sceneEl.hidden = false;
        stage.classList.add('in-scene');
        return sceneEl;
      },
      close() {
        sceneOpen = false; open = false;
        clear(sceneEl);
        sceneEl.hidden = true;
        stage.classList.remove('in-scene');
        canvas.focus({ preventScroll: true });
        dirty = true;
      },
    },
    // a dialog from main.js: actions are { label, run, primary }
    talk({ title = '', speaker = null, lines = [], actions = [], closeLabel = 'Close', onClose = null }) {
      open = true; halt();
      vn.show({ title, speaker, closeLabel, onClose, lines,
        actions: actions.map(a => button(a.label, () => { vn.dismiss(); a.run(); }, a.primary ? 'primary' : 'ghost')) });
    },
    busy: () => lock || speedOf(me.b) > 0.01 || Boolean(route),
  };
  return {
    api,
    destroy() {
      loop.stop();
      chamber?.destroy();
      offPalette();
      ro?.disconnect();
      clearTimeout(bannerTimer); clearTimeout(hintTimer);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    },
  };
}
