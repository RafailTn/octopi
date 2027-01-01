import { audio } from './audio.js';
import { campaignKey, loadCels } from './pilot-cels.js';
import { markConversation, residentName } from './resident-view.js';
import { conversationFor, unreadConversations } from './resident-news.js';
import { idleFrame, rigFor } from './idle.js';
import { fieldDialog } from './duel.js';
import { INK_REWARDS } from './gacha.js';
import { fieldKeeper, fieldLimit, fieldProblem, needsChange } from './territories.js';
import {caseTitle} from './records.js';
import {commission} from './commissions.js';
import {practiceSignpost} from './boss-guides.js';
import { dispatches } from './dispatches.js';
import { openRecordDesk,dispatchDesk } from './record-table.js';
import { restoredStand } from './harbour-repairs.js';
import { territory } from './sea-book.js';
import { welcome, landings } from './landings.js';
import { itinerary, doorStatus, visitKey } from './navigation.js';
import { morningLine } from './first-morning.js';
import { residents } from './remnants.js';
import { operatorEmpty, operatorSprite } from './operator.js';
import { storyScenes } from './quest-scenes.js';
import { buildingFor, facadeSprite, residentBuilding } from './buildings.js';
import { enterInterior } from './interior.js';
import { doorMarker, speechBubble } from './interior-art.js';
import { furnitureName } from './indoor-quests.js';
import { drawAftermath } from './quest-traces.js';
import { localTrack, cases as stories, oath, witness } from './concordance.js';
import { settleResidents, dueOrder } from './worldgen.js';
import { profileCycle, STEP_LENGTH, walkIndex } from './profile.js';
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
import { ticker } from '../../app/widgets/draw2d.js';
import { encounterSpot, spaced, generate, findPath, walkable, tileAt, around, roomAt, TILE } from './worldgen.js';
import { islandInput, ISLAND_ORDER } from './world-data.js';
import { ISLANDS, keeperOf, creatureFor } from './story.js';
import { guardianOf, mobFor, mobFlourish, REVIEW_SIZE } from './bestiary.js';
import { drawGate, hitsGate } from './gatehouse.js';
import { drawStructure, plantOpacity, travellerSole } from './grounding.js';
import { spareDoor, spareResident, spareDesk } from './world-fallbacks.js';
import { noise, sceneryLayout } from './scenery-layout.js';
import { coverAtlas } from './undergrowth.js';
import { harbourView, walkFrame, palette, nightArt, terrain, vista, light as glow } from './night.js';
import { glints, standing } from './engrave.js';
import { keeperFor, isStation } from './keepers.js';
import { scenery } from './scenery.js';
import { keeperSpeaker, guardianSpeaker, mobSpeaker, creatureSpeaker } from './speakers.js';
import { line } from './cast.js';
import { drawWalker } from './walker.js';
import { wrecksFor, drawWreck } from './wrecks.js';
import { watchLamp, watchNotes, skiffBerth } from './driftwood-watch.js';
import { currentSignal } from './lesson-instruments.js';
import { berth, aboard, drawBerth } from './berth.js';
import { drawProp, lampOpacity, CAMP_SIZE, FACADE_SIZE, landmarkSize, LANDMARKS, LAMPS, NAME as PROP_NAME } from './props.js';
import { MOVE, body, step, collides, facing, steer, tileOf, speedOf } from './motion.js';
import { camera, follow } from './camera.js';
import { ambient } from './ambient.js';
import { openMap, placeRoom } from './mapview.js';
import { findById, LOOK } from './discoveries.js';
import { siteById, openSite } from './fieldwork/index.js';
import { fadeScene, vnDialog } from './vn.js';
import { AVATARS, makeFollower } from './follower.js';
import { makeSpirit } from './spirits.js';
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
export const reviewOffer = n => n===1 ? 'One question is due for review.' :
  `${n} questions are due. We’ll mix ${Math.min(n,REVIEW_SIZE)} this round.`;

import { prefs, savePrefs } from './preferences.js';
import { districtLandmark } from './landmarks.js';
import { landmarkArt } from './landmark-art.js';
import { districtCase } from './districts.js';
import { desk } from './voyage.js';
const direction = code => code.startsWith('Key') ? DIRS['Key'+'WASD'[prefs.keys.indexOf(code.slice(3))]] : DIRS[code];
const light = (...args) => { if(prefs.lighting && prefs.preset==='Full') glow(...args); };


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

const sprites = new Map();
// Any three-mask picture, tinted with a palette variable; null until loaded
// (or if it fails to load, in which case the caller draws its plain shape).
function tintedSprite(src, fillVar, makeImage, onReady, engraved = false) {
  const cs = getComputedStyle(document.documentElement);
  const fill = Array.isArray(fillVar) ? fillVar : hex(cs.getPropertyValue(fillVar)) || [200, 80, 80];
  const k = `${src}|${fill}`;
  if (sprites.has(k)) return sprites.get(k);
  sprites.set(k, null);
  const img = makeImage();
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
// opts: { go, play, available, nextLesson, eligible, titleOf, rerender, returnPose }
export function mountWorld(host, opts) {
  const { go, available } = opts;
  const saved = P.worldPos();
  const next = opts.nextLesson();
  const island = ISLAND_ORDER.includes(saved?.island) ? saved.island : next?.track || ISLAND_ORDER[0];
  const map = islandMap(island);
  const track = localTrack(findTrack(island));
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduced = motion.matches || prefs.reduced;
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
    const g = P.guardianProgress(island,i);
    return g.passed ? 'passed' : g.ready ? 'ready' : 'waiting';
  };
  const guardInstructions = i => P.guardianInstructions(island,i);
  const GUARD_FILL = { passed: '--s5', ready: '--s1', waiting: '--s2' };
  const mobName = id => mobFor(id)?.name || creatureFor(id);
  // how much of each room has been learned (0 to 1): thins its mist and lights its lamps
  const roomProgress = () => map.rooms.map(r => {
    if (r.unit < 0) return 1;
    const info = unitInfo(r.unit);
    return guardState(r.unit) === 'passed' ? 1 : info.entries.length ? info.learned / info.entries.length : 1;
  });
  let learnedShare = roomProgress();
  // a keeper's number within its district, shown on a plaque over its head
  const orderOf = new Map();
  track.units.forEach((u, i) => unitEntries(track, u).filter(Boolean).forEach((e, k) => orderOf.set(`${i}#${e.id}`, k + 1)));

  // Each boss keeps its own door, even when the roster wraps.
  const keepers = map.objects.filter(o => o.kind === 'keeper').sort((a, b) => Number(a.linked) - Number(b.linked));
  const remote=new Set(keepers.filter(o=>isStation(o.id,island)));
  const postVoice=o=>o.kind==='scout' ? {name:o.title+' · Speaking tube',art:scenery('desk')} : keeperSpeaker(o.id,island);
  const dock = map.objects.find(o=>o.kind==='dock');
  const boat = berth(dock,map.spawn);
  const wrecks = wrecksFor(map);
  const skiff=skiffBerth(map);
  const camp = map.objects.find(o=>o.kind==='camp');
  const halls = map.objects.filter(o=>o.kind==='monster');
  const currentHall = () => halls[P.gameView(island).index];
  const discovered = o => !!P.memories().doors?.[o.id];
  // Charting an entrance never marks its room explored or removes a gate.
  const known = o => {
    if (o.kind !== 'monster' || discovered(o)) return true;
    const v = P.gameView(island);
    return o.index < v.position || (o.index === v.index && v.pending);
  };
  const savedPin = P.memories().chartPins?.[island];
  let mark = map.objects.find(o => savedPin === visitKey(o) && known(o) && !lockedUnit(o.unit)) || null;
  function pin(o) {
    mark = o;
    P.remember({chartPins:{...P.memories().chartPins, [island]:o ? visitKey(o) : null}});
    dirty = true;
  }
  function discover() {
    const door=halls.find(o=>!discovered(o) && roomAt(map,o.x,o.y)===room &&
      Math.hypot(me.tile.x-o.x,me.tile.y-o.y)<=3);
    if (!door) return;
    audio.cue('chirp');
    P.remember({doors:{...P.memories().doors,[door.id]:true}});
    places.querySelector('.world-place-groups').replaceWith(placeList());
    refreshObjectives();
    announce(door.title+' · '+door.name);
  }
  const victories=P.gameView(island).position;
  const islanders=residents.filter(p=>p.island===island);
  const tenants=new Map(), indoors=new Set();
  function houseResidents() {
    const state=P.progress();
    for(const person of islanders) {
      if(indoors.has(person.id))continue;
      const home=residentBuilding(person.id,state);
      if(!home)continue;
      tenants.set(home.id,person);
      indoors.add(person.id);
    }
  }
  houseResidents();
  // An old save can stand exactly where a new resident would go. Remember
  // that exception so the workplace stays put when the traveller moves on.
  const exclusions=P.memories().exclusions || {};
  const reserved=exclusions[island] || [];
  // Filter after placement so everyone else keeps their plot across reloads.
  const settle=()=>settleResidents(map,islanders,null,victories,i=>!lockedUnit(i),reserved)
    .filter(p=>!indoors.has(p.id));
  let locals=settle();
  if(saved?.island===island && locals.some(p=>p.x===saved.x && p.y===saved.y)) {
    reserved.push(saved.y*map.width+saved.x);
    P.remember({exclusions:{...exclusions,[island]:reserved}});
    locals=settle();
  }
  const sceneryFrames = sceneryLayout(map,locals);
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
  let casesHere = P.investigations();
  let currentCase = casesHere.find(c => c.id === island);
  const landmarks = map.props.filter(p => p.landmark).map(p => ({ ...p, prop: p.kind, kind: 'landmark',
    site:districtLandmark(island,map.rooms[p.room].key,currentCase.complete) }));
  // A reused facade has one collision tile. Its exterior retains shortcuts,
  // repairs and records, and its entrance routes directly to the room.
  const sharedDoors=landmarks.filter(o=>o.buildingId).map(o=>({
    kind:'building',id:o.buildingId,x:o.x,y:o.y,room:o.room,unit:map.rooms[o.room].unit,
  }));
  const entrances=new Map([...map.objects.filter(o=>o.kind==='building'),...sharedDoors].map(o=>[o.id,o]));
  const soundSources=[...entrances.values(),...landmarks.filter(o=>!o.buildingId)];
  const doorSigns=new Map();
  const stationFor=id=>({kind:'furniture',id});
  const availableInside=id=>tenants.has(id) &&
    (storiesHere.offersHere(tenants.get(id)) || storiesHere.offersHere(stationFor(id)));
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
  // Saves use whole tiles. During a live rebuild (e.g. after unlocking a gate)
  // keep the exact point only if it still belongs to the same safe tile.
  const pose = opts.returnPose;
  const returning = pose?.island === island && start === saved &&
    Math.floor(pose.x) === start.x && Math.floor(pose.y) === start.y &&
    !collides(pose.x, pose.y, blocked);
  const me = { b: returning ? body(pose.x, pose.y) : body(start.x + 0.5, start.y + 0.5),
    face: returning ? pose.face : start === map.spawn && map.spawn.face ? map.spawn.face : [0, 1],
    phase: 0, moving: false, tile: { x: start.x, y: start.y }, idle: 0 };
  let route = null, pending = null, dest = null, dirty = true, open = false, clock = 0;
  let heldDirs = [], lock = false, stick = null, pointerDown = null, snapCam = true;
  const effects = [];        // footprints, ripples, rustling reeds, "!" bubbles: { kind, x, y, t0, ms, who? }
  let avatar = -1, lead = null;
  const cam = returning ? { ...pose.cam } : camera();
  let holdView = returning;
  const files=track.units.map((_,i)=>districtCase(island,i).title);
  function logPosition(){
    const area=roomAt(map,me.tile.x,me.tile.y);
    P.setWorldPos({island,...me.tile,location:area?.title,investigation:files[area?.unit]||stories[island].house});
    return area;
  }
  let room = logPosition();
  if (room) P.markSeen(island, room.key);

  // ---- DOM
  const canvas = h('canvas', { class: 'world-canvas', tabindex: 0, role: 'img' });
  function describeCanvas() {
    canvas.setAttribute('aria-label', `Map of ${ISLANDS[island].name}. Arrow keys or ${prefs.keys.split('').join(' ')} walk, Enter talks to whatever is in reach, M opens the map, or use the list of places below.`);
  }
  describeCanvas();
  const where = h('p', { class: 'world-where' });
  const prompt = h('p', { class: 'world-prompt', 'aria-live': 'polite', hidden: true });
  const banner = h('p', { class: 'world-banner', 'aria-hidden': 'true', hidden: true });
  const announcement = h('p', { class: 'sr-only', role: 'status', 'aria-atomic': 'true' });
  const hint = h('div', { class: 'world-hint', role: 'status', hidden: true });
  const dialog = h('div', { class: 'world-dialog', role: 'dialog', 'aria-modal': 'true', hidden: true });
  const vn = vnDialog(dialog, { onClose: () => { if (!sceneOpen) { setOpen(false); if(!interior)canvas.focus({ preventScroll: true }); } dirty = true; } });
  // the scene: lessons and riddles play here, over the island (main.js, player.js)
  const sceneEl = h('div', { class: 'scene', role: 'region', 'aria-label': 'Riddle', hidden: true });
  const overlay = h('div', { class: 'world-overlay', hidden: true });
  const storiesHere=storyScenes({island,map,overlay,landmarks,lockedUnit,
    openScene(){ vn.dismiss(); halt(); setOpen(true); stage.scrollIntoView({block:'nearest'}); },
    closeScene:closeOverlay,
    travel(to){ vn.dismiss(); travel(to); },
    changed(){
      moveResidentsInside();
      refreshPlaces();
      dirty=true;
    }});
  // Keep dialogue generation out of the paint loop. Doors and their indoor
  // hosts share one flag even when the building and the resident have different IDs.
  let conversations=unreadConversations(currentCase,P.progress());
  function hasConversation(o) {
    if(o.kind==='resident')return conversations.has(o.id);
    return o.kind==='building' && conversations.has(tenants.get(o.id)?.id);
  }
  function refreshPlaces(onlyNews=false) {
    const next=unreadConversations(currentCase,P.progress());
    if(onlyNews && next.size===conversations.size && [...next.keys()].every(id=>conversations.has(id)))return;
    conversations=next;
    places.querySelector('.world-place-groups').replaceWith(placeList());
    dirty=true;
  }
  let sceneOpen = false, chamber = null, interior = null;
  function updateMotion() {
    reduced=motion.matches || prefs.reduced;
    dirty=true;
  }
  motion.addEventListener('change',updateMotion);
  const tool = (label, title, fn, pressed = null) => { const b = button(label, fn, 'small ghost'); b.title = title; b.setAttribute('aria-label', title); if (pressed !== null) b.setAttribute('aria-pressed', String(pressed)); return b; };
  let paused=false, disposeDesk;
  function pause(){
    if(open || lock || paused || chamber || sceneOpen)return;
    paused=true;onBlur();clearTimeout(hintTimer);
    disposeDesk=desk({island,where:where.textContent,investigation:P.worldPos()?.investigation,go:opts.fromDesk,map:()=>showMap(null,true),resume(){
      paused=false;updateMotion();describeCanvas();showHint();
      canvas.focus({preventScroll:true});
    }});
  }
  const tools = h('div', { class:'world-tools',role:'toolbar','aria-label':'Map tools' },
    tool('Map','Map of the island (M)',()=>showMap()),tool('Journal','Field journal (J)',()=>go('/journal')),tool('Menu','Menu (Escape)',pause));
  const stage = h('div', { class: 'world-stage' }, canvas, where, prompt, banner, announcement, hint, tools, sceneEl, dialog, overlay);
  const places = h('details', { class: 'world-places' }, h('summary', {}, 'Places on this island'), placeList());
  // The final guardian has no gate beyond it, but still holds a campaign clue.
  const nextUnit = currentCase.passed.indexOf(false);
  const guardian = map.objects.find(o => o.kind === 'guardian' && o.unit === nextUnit);
  function directions() {
    const view = P.gameView(island);
    const ready = guardian && guardState(nextUnit) === 'ready';
    const unfinished = casesHere.find(c => !c.complete);
    const newcomer = island === 'causal' && !view.position && nextUnit === 0 && !P.memories().voices.maro
      ? locals.find(o => o.id === 'maro') : null;
    return itinerary({view, door:halls[view.index], keepers, posts:map.objects, guardian, ready,
      canOpen, done:P.isDone, locked:lockedUnit, dock:currentCase.complete && unfinished ? dock : null, newcomer});
  }
  let plan = directions();
  function visitHall() {
    if (open || lock || paused) return;
    const door = currentHall();
    if (known(door) && !lockedUnit(door.unit)) return travel(door);
    hallClue(door);
  }
  function hudContents() {
    const v = P.gameView(island), memory = P.memories();
    const unfinished = casesHere.find(c => !c.complete);
    const g = guardian && P.guardianProgress(island,nextUnit);
    const ready = g?.ready;
    const goal = ready ? g.pending ? 'Final riddle' : 'Ready'
      : g?.missing.length ? (g.total-g.missing.length)+'/'+g.total+' keepers'
      : g?.posts[0]?.title || g?.opponents[0];
    const replies = memory.sunrise && residents.some(r => morningLine(r.id,memory,storiesHere.q.done));
    const visit = o => () => travel(o);
    const followUp = ready ? {text: g.pending ? 'Resume final riddle' : 'Visit guardian', run:visit(guardian)}
      : !v.lap ? null
      : guardian ? {text:'Find a keeper', run:visit(plan.forGuardian[0] || guardian)}
      : unfinished ? {text:'Dock · '+ISLANDS[unfinished.id].name, run:visit(dock)}
      : memory.sunrise ? {text:replies ? 'Read replies' : 'Return to the sunrise', run:()=>go(replies ? '/journal&morning' : '/observatory')}
      : {text:'Journal · Forgotten Observatory',run:()=>go('/journal')};
    const study = plan.study;
    const practice = practiceSignpost(v.monsterId);
    const options = h('div',{class:'hud-options'},
      !v.lap ? h('div',{},h('b',{},'Boss door · '+v.hall),
        practice ? h('p',{},practice) : null,
        v.commissionIds.length ? h('p',{},'Filed here · '+v.commissionIds.map(id=>commission(id).title).join(' · ')) : null,
        !v.readyForVisits ? h('p',{},bossInstructions(v),
          deskLinks([...plan.forDoor.slice(0,2), ...plan.tubes])) : null,
        !v.pending && v.visits.length < v.visitsRequired ? h('p',{},visitInstructions(v)) : null,
        !plan.doorReachable ? h('p',{},gateHint(currentHall())) : null) : null,
      guardian ? h('div',{},h('b',{},'Next guardian · '+track.units[nextUnit].title),
        h('p',{},guardInstructions(nextUnit),
          deskLinks(plan.forGuardian.filter(k=>!plan.forDoor.includes(k)).slice(0,2)))) : null,
      study ? h('div',{},h('b',{},'Optional study'),deskLinks([study])) : null);
    return UI.worldHud({island, visitHall, followUp, options,
      guardian: guardian && track.units[nextUnit].title+' · '+goal,
      discovered:discovered(currentHall()), reachable:plan.doorReachable, bossClue:()=>{ if (!open && !lock && !paused) hallClue(currentHall()); },
      visitParty:()=>{ if (!open && !lock && !paused) go('/camp'); } });
  }
  function deskLinks(desks) {
    return desks.map(k=>button('Mark · '+(k.title || commission(k.id).title),()=>showMap(k),'link'));
  }
  function bossInstructions(v) {
    if (v.lap) return 'Solve '+plural(v.required-v.solved,'more riddle')+' on the first try.';
    const steps = [];
    if (v.commissions < v.commissionsRequired) steps.push('Finish every local commission in this territory.');
    if (v.missingPosts.length) steps.push('Solve one field riddle at each remaining speaking tube — '+v.missingPosts.map(p=>p.title).join(', ')+'.');
    return steps.join(' ');
  }
  function gateHint(o) {
    return 'First pass the guardian of '+track.units[barrier(o.unit)].title+'.';
  }
  function visitInstructions(v) {
    const n=v.visitsRequired-v.visits.length;
    const previous=halls[(v.index+halls.length-1)%halls.length];
    const start=v.position ? ' Visits count from your victory over '+previous.name+'. You can revisit a desk.' : '';
    return 'Visit '+(n===1?'one more place':'two different places')+' in this territory.'+start;
  }
  function refreshObjectives() {
    plan = directions();
    const expanded = !!hud.querySelector('details[open]');
    hud.replaceChildren(...hudContents());
    const routes = hud.querySelector('details');
    if (expanded && routes) routes.open = true;
  }
  const hud = h('div', { class: 'world-top' }, hudContents());
  let mapScroll = 0;
  function setOpen(value) {
    if(interior) {
      interior.setModal(value);
      return;
    }
    // Focusing a long reply or a riddle can scroll the document on short screens.
    // Preserve the walking view through nested replies and scene changes.
    if (value && !open) mapScroll = window.scrollY;
    if (!value && open && window.scrollY !== mapScroll) window.scrollTo(0, mapScroll);
    open = value;
    // Keep keyboard and pointer navigation out of the background during dialogue.
    canvas.inert = hint.inert = tools.inert = places.inert = hud.inert = leadPanel.inert = value;
  }
  const leadContents = () => [h('summary',{},stories[island].house+' · '+stories[island].question),
    currentCase.complete?null:h('p',{},witness(currentCase)),
    h('p',{},guardian && guardState(nextUnit)==='ready' ? 'Return to the guardian at '+track.units[nextUnit].title+'. '+guardInstructions(nextUnit) : currentCase.lead),button('Read the letter and evidence',()=>go('/journal'),'ghost small')].filter(Boolean);
  const leadPanel = h('details',{class:'sea-lead'}, leadContents());
  const root = h('div', { class: P.memories().sunrise && !P.memories().night ? 'world dawn' : 'world' }, hud, stage, leadPanel, places);
  let title = host.querySelector(':scope > .observatory-title');
  if (title) root.style.visibility = 'hidden'; // Still measure the real viewport for the first draw.
  else clear(host);
  host.append(root);
  if (returning) window.scrollTo(0, pose.scrollY);
  let col = colours(map.climate);
  const sketches = new Map();
  const offPalette = onPalette(() => { col = colours(map.climate); sketches.clear(); ground = null; dirty = true; });
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { dirty = true; }) : null;
  ro?.observe(stage);

  // ---- what things are called and what they do
  function landmarkName(o) {
    return (o.site?.name || PROP_NAME[o.prop] || 'A landmark') + (o.prop==='observatory' ? ' · Records' : '');
  }
  function label(o,styled=false) {
    const text=placeName(o);
    if(!hasConversation(o))return text;
    const news='New conversation';
    return styled ? [text,' · ',h('span',{class:'place-news'},news)] : text+' · '+news;
  }
  function placeName(o) {
    switch (o.kind) {
      case 'scout': {
        const v = P.gameView(island);
        const cleared = o.territory < v.position || v.field.cleared.includes(o.id);
        return o.title+' · Field riddles · '+(cleared ? 'Cleared' : 'One correct answer needed · +'+INK_REWARDS.post+' ink')+' · '+halls[o.territory].name;
      }
      case 'resident': return 'Talk · ' + residentName(o,storiesHere.q.done)+storiesHere.prompt(o);
      case 'building': {
        const person=tenants.get(o.id), building=buildingFor(o.id);
        const host=person && residentName(person,storiesHere.q.done)+storiesHere.prompt(person);
        return ['Enter '+building.name,host,building.exhibit?.name].filter(Boolean).join(' · ')+
          storiesHere.prompt(stationFor(o.id));
      }
      case 'keeper': {
        const gate = P.lessonGate(o.id);
        const status = gate ? ' · Locked · Pass '+stories[gate.track].names[gate.unit]+' on '+ISLANDS[gate.track].name
          : !available.has(o.id) ? ' · Unavailable' : P.isDone(o.id) ? ' · Filed' : ' · Open';
        return `${remote.has(o)?'Correspondence · ':''}${cap(keeperOf(o.id, island))} · ${commission(o.id).title}${status}`;
      }
      case 'guardian': return `Gate guardian of ${track.units[o.unit].title} · ${P.guardianProgress(island,o.unit).pending ? 'Resume final riddle' : guardState(o.unit)}`;
      case 'sign': return `Signpost · ${track.units[o.unit].title}`;
      case 'case': return `Investigation · ${caseTitle(o.id)}`;
      case 'dock': return 'The dock · sail to another island';
      case 'pool': return P.gameView(island).fullyUpgraded
        ? 'The Tide Pool · view your collection' : 'The Tide Pool · summon a scientist';
      case 'camp': return 'Camp · choose your party';
      case 'monster': {
        const v = P.gameView(island);
        return `★ ${o.title} · Boss door · ${o.name} · ${doorStatus(o,v)}`;
      }
      case 'gate': return `A barred ${o.shortcut ? 'shortcut' : 'gate'} · ${track.units[o.unit].title}`;
      case 'creature': return `${mobName(o.id)} with ${plural(o.due, 'riddle')} due`;
      case 'find': return P.journalView().found[o.id] ? `Found · ${findById(o.id)?.title || o.id}` : 'Something left here';
      case 'site': return `Fieldwork · ${siteById(o.id)?.title || o.id}`;
      case 'landmark': return (o.buildingId?'Inspect · ':'')+landmarkName(o)+storiesHere.prompt(o);
      default: return o.kind;
    }
  }

  // A dialog: lines are spoken by the speaker ({ name, art }) or, as
  // { text, narr: true }, narrated; a place with no speaker is all narration.
  function inspectRecords(desk) {
    if(!desk)return;
    vn.dismiss();halt();setOpen(true);
    clear(overlay).append(desk);overlay.hidden=false;
    desk.querySelector('[data-close]').focus({preventScroll:true});
  }
  function show(title, lines, actions, speaker = null, closeLabel = 'Close') {
    setOpen(true);
    halt();
    vn.show({ title, speaker, actions, closeLabel, lines: lines.filter(Boolean).map(l => (speaker || typeof l !== 'string' ? l : { text: l, narr: true })) });
  }
  const narr = text => (text ? { text, narr: true } : null);
  const readSignalStrip = () => vn.reply({
    title: 'The sea wall', lines: watchNotes(victories>0,currentSignal()).map(narr)
  });
  function halt() {
    heldDirs = []; route = null; pending = null; dest = null; stick = null; me.b.vx = me.b.vy = 0;
    holdView = true;
  }

  function enterBuilding(o) {
    if(interior || lockedUnit(o.unit))return;
    halt();
    pointerDown=null;
    setOpen(true);
    stage.classList.add('in-interior');
    hud.hidden=places.hidden=true;
    interior=enterInterior(stage,buildingFor(o.id),tenants.get(o.id),{
      done:storiesHere.q.done,party:!!lead,stop:halt,offers:storiesHere.offersHere,hasConversation,
      get reduced(){return reduced;},
      paint:{
        resident(g,T,person){underfoot(g,person,T);thing(g,person,T);},
        hero(g,T,hero){
          actorShadow(g,hero.b.x*T,(hero.b.y+MOVE.hh)*T,T*.3,T*.1);
          traveller(g,T,hero);
        },
        follower,
      },
      talk:interact,
      inspect(station){
        const {exhibit,interior}=buildingFor(station.id);
        if(exhibit){
          const response=currentCase.complete ? exhibit.restored : exhibit.result;
          return show(exhibit.name,[exhibit.look],[button(exhibit.action,()=>
            vn.reply({title:exhibit.name,lines:[narr(response)]}),'primary')]);
        }
        show(furnitureName(station.id),[interior.station.look],storiesHere.actions(station));
      },
      leave(){
        halt();
        interior.destroy();
        interior=null;
        audio.building(null);
        stage.classList.remove('in-interior');
        hud.hidden=places.hidden=false;
        setOpen(false);
        refreshEncounters();
      },
    });
    audio.building(o.id);
  }

  function enterRoom(v) {
    halt();
    pointerDown = null;
    setOpen(true);
    stage.classList.add('in-chamber');
    hud.hidden = places.hidden = true;
    const paint = (g, T, hero, helper) => {
      actorShadow(g,hero.b.x*T,(hero.b.y+MOVE.hh)*T,T*.3,T*.1);
      if (helper && helper.p.y <= hero.b.y) follower(g,T,hero,helper);
      traveller(g,T,hero);
      if (helper && helper.p.y > hero.b.y) follower(g,T,hero,helper);
    };
    chamber = enterChamber(stage, v, !!lead, paint, halt, () => {
      halt();
      chamber.destroy();
      chamber = null;
      audio.chamber(null);
      stage.classList.remove('in-chamber');
      hud.hidden = places.hidden = false;
      setOpen(false);
      if(v.position!==P.gameView(island).position) return opts.rerender();
      refreshEncounters();
    });
    audio.chamber(v.monsterId);
  }

  function hallClue(door) {
    const v=P.gameView(island);
    const district=roomAt(map,door.x,door.y);
    const {field, forDoor, doorReachable} = directions();
    const regions=door.regions.map(key=>map.rooms.find(r=>r.key===key).title);
    const target = v.pending ? door : field;
    const named = forDoor.slice(0,2).map(o=>'“'+commission(o.id).title+'”');
    const choices = named.length ? ' Try '+named.join(' and ')+'.' : '';
    return show(v.lap ? v.hall+' · Cleared' : v.hall, [
      narr([`${v.lap ? 'Optional rematch' : 'Boss door'} · ${v.monster} in ${district.title}. ${v.epithet}`,
        practiceSignpost(v.monsterId)].filter(Boolean).join(' ')),
      !doorReachable ? narr(gateHint(door)) : null,
      narr('Territory · '+regions.join(' · ')+'. '+UI.progressLabel(v)+'. '+(v.lap && v.carried ? plural(v.carried,'answer')+' carried forward. ' : '')+
        (!v.pending && v.visits.length < v.visitsRequired ? visitInstructions(v)+' Keepers, speaking tubes, guardians, finds, investigations and fieldwork count.'
          : 'You’ve explored enough for this boss.')),
      !v.readyForVisits ? narr(bossInstructions(v)+choices+
        (v.fieldAvailable ? ' After three field attempts, switch to another local desk or speaking tube.' : '')) : null,
    ], [
      target && (!v.pending || doorReachable) ? button(v.pending ? 'Mark entrance' :
        `Mark ${target.kind==='scout'?'speaking tube':'desk'} · ${target.title || commission(target.id).title}`,
        () => { vn.dismiss(); showMap(target); }, 'primary') : null,
      (!doorReachable || !target) && guardian ? button('Mark guardian · '+track.units[nextUnit].title,
        () => { vn.dismiss(); showMap(guardian); }, 'ghost') : null,
    ], null, 'Back to the island');
  }

  function localKeepers(v) {
    return map.objects.filter(k=>fieldKeeper(k) && k.territory===v.index && !lockedUnit(k.unit)
      && (k.kind==='scout' || canOpen(k.id)));
  }

  function fieldDirections(o,v) {
    const others=localKeepers(v).filter(k=>k.id!==o.id);
    const alternative=others.find(k=>!v.visits.includes(visitKey(k))) || others[0];
    const change=alternative ? 'Try '+(alternative.title || commission(alternative.id).title)+' in '+
      roomAt(map,alternative.x,alternative.y).title+'.' : 'Find another desk or speaking tube in this territory.';
    return {alternative,change};
  }
  function fieldReferral(o,v) {
    const {alternative,change}=fieldDirections(o,v);
    return {title:v.hall, lines:['Answer one field riddle at a different desk or speaking tube in this territory before returning. '+change],
      actions:alternative?[button('Mark '+(alternative.kind==='scout'?'speaking tube':'desk'),()=>{ vn.dismiss(); showMap(alternative); },'primary')]:[]};
  }
  function startField(o) {
    const speaker=postVoice(o);
    const v=P.gameView(island);
    if(!v.fieldAvailable) return hallClue(currentHall());
    if(needsChange(v,o.id)) {
      const {title,lines,actions}=fieldReferral(o,v);
      return show(title,lines,actions,speaker);
    }
    const {change}=fieldDirections(o,v);
    halt();
    setOpen(true);
    fieldDialog(speaker,()=>{
      const before=P.gameView(island);
      const left=fieldLimit-(before.field.last===o.id?before.field.run:0);
      return {
        island, first: left===fieldLimit,
        problem:fieldProblem(island,before.position,before.field.attempt),
        status:before.monster+' · '+UI.progressLabel(before)+' · '+left+(left===1?' turn':' turns')+' left here',
        answer:right=>{
          if(!P.fieldAnswer(before,o.id,right)) return null;
          refreshObjectives();
          const after=P.gameView(island);
          const cleared=right && before.missingPosts.some(p=>p.id===o.id);
          const more=after.fieldAvailable && !cleared && !needsChange(after,o.id);
          const progress=after.pending ? after.hall+' is open!' :
            after.readyForVisits ? 'Visit a different place in this territory.' :
            UI.progressLabel(after)+(after.fieldAvailable && !cleared && !more ? '. '+change : '');
          const message=cleared ? o.title+' cleared · +'+INK_REWARDS.post+' ink. '+progress : progress;
          return {more,message};
        },
      };
    },()=>{ closeRiddle(); refreshProgress(); });
  }

  function closeRiddle() {
    fadeScene(stage);
    setOpen(false);
    canvas.focus({preventScroll:true});
    dirty=true;
  }

  function interact(o) {
    halt(); // Stop at the point of interaction, before any record starts loading.
    if(!interior){
      const dx = o.x + 0.5 - me.b.x, dy = o.y + 0.5 - me.b.y;
      me.face = Math.abs(dx) >= Math.abs(dy) ? [Math.sign(dx) || 1, 0] : [0, Math.sign(dy) || 1];
    }
    dirty = true;
    hintDone('talk');
    if (o === mark) pin(null);
    const eligible = o.kind==='scout' || (o.kind === 'keeper' && canOpen(o.id)) || ['guardian', 'site', 'case', 'find'].includes(o.kind);
    if (eligible && P.visitBossPlace(island, visitKey(o), o.territory)) {
      refreshObjectives();
      places.querySelector('.world-place-groups').replaceWith(placeList());
      const room = P.gameView(island);
      if (!room.lap) announce(room.pending ? room.hall + ' is open!' : UI.progressLabel(room));
    }
    const v = P.gameView(island);
    const pass = Math.round(P.PASS * 100);
    switch (o.kind) {
      case 'building': return enterBuilding(o);
      case 'scout': {
        const speaker=postVoice(o);
        if(o.territory!==v.index) return show(o.title,[
          'I keep watch for '+halls[o.territory].name+'. Your current trail leads to '+v.hall+'.'
        ],[],speaker);
        return startField(o);
      }
      case 'resident': {
        if (o.id===landings[island].id) audio.greet();
        setOpen(true);
        stage.scrollIntoView({block:'nearest'});
        const story=P.investigations().find(c=>c.id===island);
        const {lines,topics,unheard}=conversationFor(o,story,P.progress(),storiesHere.lead(o));
        const questions=new Map();
        const spoken=(text,i)=>typeof text==='string' ? {text,onRead:()=>{
          storiesHere.heard(o,text,i);
          if(i===0) refreshObjectives();
          if(unheard.delete(text))for(const [ask,topic] of questions)
            markConversation(ask,topic.lines.some(line=>unheard.has(line)));
          refreshPlaces(true);
        }} : text;
        const actions = storiesHere.actions(o);
        // A topic is another turn within this visit. Keep the other choices
        // available and never count opening a topic as a fresh encounter.
        for(const topic of topics) {
          const ask=button(topic.label,()=>vn.reply({
            title:topic.label,lines:topic.lines.map(text=>spoken(text,1)),
            actions:actions.filter(b=>b!==ask)
          }),'ghost small resident-topic');
          questions.set(ask,topic);
          markConversation(ask,topic.lines.some(text=>unheard.has(text)));
          actions.push(ask);
        }
        const papers=dispatches(o,P.isDone);
        if(papers.length)actions.push(button('Compare field notes · '+papers.length,
          ()=>inspectRecords(dispatchDesk(o,papers,closeOverlay)),'ghost compare-dispatches'));
        if(o.id==='passenger') actions.push(button('Read the harbour signal strip',readSignalStrip,'ghost small'));
        if (o.id===landings[island].id) actions.push(button('Recall the crossing',()=>portScene(false),'ghost small'));
        return show(territory(o),lines.map(spoken),actions,{name:residentName(o,storiesHere.q.done),residentId:o.id,
          emptyHand:o.id==='operator' && operatorEmpty(story.count,storiesHere.q.done)});
      }
      case 'find': {
        const f = findById(o.id);
        if (!f) return;
        const first = P.markFound(o.id);
        if (first) audio.cue('evidence');
        return show(f.title, [first ? narr(f.where) : null, ...f.text, narr(`${f.source}${first ? ' Written into your field journal.' : ''}`)],
          [button('Open the journal', () => { vn.dismiss(); go('/journal'); }, 'ghost')]);
      }
      case 'site': {
        const st = siteById(o.id);
        if (!st) return;
        setOpen(true); halt();
        return openSite(overlay, st, { lessonDone: id => P.isDone(id), record: patch => P.recordField(o.id, patch), state: P.journalView().field[o.id] || {}, titleOf: id => commission(id).title,
          close: closeOverlay });
      }
      case 'landmark': {
        setOpen(true);
        stage.scrollIntoView({block:'nearest'});
        const actions=storiesHere.actions(o), repair=storiesHere.repair(o);
        if(o.buildingId){
          const door=entrances.get(o.buildingId);
          actions.unshift(button(label(door),()=>{vn.dismiss();enterBuilding(door);},'primary enter-building'));
        }
        const siteKey=map.rooms[o.room].key;
        if(currentCase.visited) {
          actions.push(button('Consult '+currentCase.house.replace(/^The /,'the ')+' records',
            ()=>inspectRecords(openRecordDesk(island,map.rooms[o.room],closeOverlay)),'ghost open-case-table'));
        }
        if(skiff && map.rooms[o.room].key==='x0') actions.push(button('Read the harbour signal strip',readSignalStrip,'ghost small'));
        return show(landmarkName(o), [repair?.change || o.site?.look || LOOK[o.prop] || 'It has stood here longer than the shelves.',
          actions.length?null:witness(P.investigations().find(c=>c.id===island))],actions);
      }
      case 'gate': {
        const g = track.units[o.guard], cp = P.checkpointState(unitKey(track, o.guard));
        const pendingFinal = P.guardianProgress(island,o.guard).pending;
        return show(`The way to ${track.units[o.unit].title} is barred`, [
          `The gate guardian of ${g.title} holds it shut. ${guardInstructions(o.guard)}`,
          cp ? `Best so far: ${Math.round(100 * cp.best)}%.` : null,
        ], [guardState(o.guard) === 'ready' ? button(pendingFinal ? 'Resume final riddle' : `Face the guardian of ${g.title}`, () => { vn.dismiss(); opts.play('checkpoint', { track: track.id, unit: o.guard }); }, 'primary') : null]);
      }
      case 'pool': return go('/pool');
      case 'camp': return go('/camp');
      case 'keeper': {
        // an open shelf: the keeper's greeting and the lesson itself are one conversation (main.js)
        const gate = P.lessonGate(o.id), sp = keeperSpeaker(o.id, island);
        if (available.has(o.id) && !gate) return opts.play('lesson', o.id);
        return show(commission(o.id).title, [
          line(sp.voice, 'greetFirst', o.id, { title: commission(o.id).title }),
          gate ? `This commission is beyond the gate guardian of ${stories[gate.track].names[gate.unit]} on ${ISLANDS[gate.track].name}. ${P.guardianInstructions(gate.track,gate.unit)}`
            : 'This one is not written yet. Come back another time.',
        ], [], sp);
      }
      case 'guardian': {
        const u = track.units[o.unit], { done } = unitInfo(o.unit), cp = P.checkpointState(unitKey(track, o.unit));
        const nextU = track.units[o.unit + 1], passed = cp && cp.best >= P.PASS;
        const {pending:pendingFinal,ready} = P.guardianProgress(island,o.unit);
        const sp = guardianSpeaker(track.id, o.unit, u.title, GUARD_FILL[guardState(o.unit)]), gv = sp.voice, vars = { district: u.title, n: done, pass };
        return show(`Gate guardian of ${u.title}`, [
          narr(sp.look),
          passed ? stories[island].clues[o.unit] : oath,
          passed ? line(gv, 'passed', u.title) : line(gv, 'greet', u.title, vars),
          passed || pendingFinal ? null : line(gv, ready ? 'ready' : 'waiting', u.title, vars),
          !passed ? narr(guardInstructions(o.unit) + (nextU ? ` Then the way to ${nextU.title} opens.` : ' You’ll earn the last district clue.')) : null,
          cp ? narr(`Your best so far is ${Math.round(100 * cp.best)}%.`) : null,
        ], [ready ? button(pendingFinal ? 'Resume final riddle' : passed ? 'Face the guardian again' : 'Face the guardian', () => { vn.dismiss(); opts.play('checkpoint', { track: track.id, unit: o.unit }); }, 'primary') : null], sp);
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
            const b = button(`${ISLANDS[id].name} · ${stories[id].house}`, () => { const m = islandMap(id);
              if (!P.journalView().seen[id]?.length) P.remember({arrival:id});
              P.setWorldPos({ island: id, ...m.spawn });
              opts.rerender(); }, id === island ? 'ghost' : 'primary');
            if (id === island) b.disabled = true;
            return b;
          }));
      case 'monster': {
        discover();
        if (o.index!==v.index) return show(o.title+' · '+doorStatus(o,v), [
          narr(o.index<v.position ? o.name+' has fallen. The chamber is quiet.' : o.name+' waits here. The door is sealed.'),
          narr((v.lap ? 'Optional rematch · ' : v.puzzle ? 'First finish the puzzle with ' : 'Your current quarry is ')+v.monster+' at '+v.hall+'.')
        ],[]);
        if (v.pending) return enterRoom(v);
        return hallClue(o);
      }
      case 'creature': {
        me.face = [-o.face[0], -o.face[1]];
        const sp = mobSpeaker(o.id), mv = sp.voice, title = 'the fading register';
        return show(sp.name, [
          narr(mobFlourish(o.id)),
          line(mv, 'spot', `${o.id}#${P.today()}`),
          line(mv, 'carry', o.id, { questions: plural(o.due, 'question'), title }),
          narr(reviewOffer(P.dueCount())),
        ], [button('Answer the riddles', () => { vn.dismiss(); opts.play('review', null, sp); }, 'primary')], sp, 'Not now');
      }
    }
  }

  // ---- moving
  const solid = (i, j) => !walkable(map, i, j) || occ.has(tileKey(i, j));
  // the keys held, as a direction: the newest key on each axis wins
  function heldInput() {
    let x = 0, y = 0;
    for (const c of heldDirs) { const d = direction(c); if (d[0]) x = d[0]; else y = d[1]; }
    return x || y ? { x, y } : null;
  }
  // On each new tile: save the spot, stir the reeds, and see who has noticed.
  function soundNearby() {
    let distance=5, id;
    for (const o of soundSources) {
      const d=Math.hypot(me.tile.x-o.x,me.tile.y-o.y);
      if (d<distance) { distance=d; id=o.buildingId || o.id; }
    }
    audio.nearby(id,distance);
  }
  function arrived() {
    soundNearby();
    const r = logPosition();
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
    m.steps=0;
    m.route = [];
    for (let k = 1; k < dist; k++) m.route.push({ x: m.x + m.face[0] * k, y: m.y + m.face[1] * k });
    m.wait = clock + (reduced ? 0 : 700);
  }
  function arrive(m) {
    m.route = null;
    m.settleUntil=clock+685;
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
        narr(reviewOffer(n)),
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
        m.steps++;
        m.from = null; m.vx = m.x; m.vy = m.y;
      }
      const n = m.route.shift();
      // A moving watcher must leave the same detour as a stationary one.
      const pinched=n && [-1,0,1].some(dx=>[-1,0,1].some(dy=>{
        const x=n.x+dx,y=n.y+dy;
        return (x!==m.x || y!==m.y) && blocked(x,y);
      }));
      if (!n || pinched || !spaced(n.x,n.y,people,m) ||
          collides(me.b.x, me.b.y, (x,y) => x === n.x && y === n.y)) { arrive(m); continue; }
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
    if (open || lock || paused || !known(o)) return;
    const spot = around(o.x, o.y).map(p => ({ p, path: blocked(p.x, p.y) ? null : findPath(map, me.tile, (a, b) => a === p.x && b === p.y, blocked) }))
      .filter(c => c.path).sort((a, b) => a.path.length - b.path.length)[0];
    if (!spot && !around(o.x, o.y).some(p => p.x === me.tile.x && p.y === me.tile.y)) return;   // out of reach, behind a closed gate
    if (spot) { halt(); me.b = body(spot.p.x + 0.5, spot.p.y + 0.5); me.tile = { ...spot.p }; if (lead) lead = makeFollower(me.b, blocked); snapCam = true; arrivedQuietly(); }
    if (lock) return;
    interact(o);
  }
  function arrivedQuietly() {
    const r = logPosition();
    if (r) { room = r; P.markSeen(island, r.key); }
  }

  // Most activity changes the records, lamps and guide on this same map.
  // Changing the gates or the roster also changes who can stand on each tile.
  function refreshProgress() {
    P.settle();
    const cases = P.investigations();
    const updated = cases.find(c => c.id === island);
    if (victories !== P.gameView(island).position ||
        updated.passed.some((passed,i) => passed !== currentCase.passed[i])) {
      // The old stage goes away when a gate opens. Let its fade finish on the new one.
      const veil = stage.querySelector(':scope > .island-return');
      opts.rerender();
      if (veil) host.querySelector('.world-stage')?.append(veil);
      return;
    }
    casesHere = cases;
    currentCase = updated;
    learnedShare = roomProgress();
    leadPanel.replaceChildren(...leadContents());
    refreshEncounters();
  }

  function removeActor(actor) {
    occ.delete(tileKey(actor.x,actor.y));
    for(const list of [actors,people,all])list.splice(list.indexOf(actor),1);
  }

  // A quest can finish while this island is still mounted. Retire the
  // outdoor sprite, interaction and collision together, without a camera cut.
  function moveResidentsInside() {
    const before=indoors.size;
    houseResidents();
    if(indoors.size===before)return;
    locals=locals.filter(person=>{
      if(!indoors.has(person.id))return true;
      removeActor(person);
      return false;
    });
  }

  // Reviews change the due list, not the terrain. Keep the traveller,
  // follower and camera where they stopped, even halfway across a tile.
  function refreshEncounters() {
    storiesHere.refresh();
    moveResidentsInside();
    for (const mob of [...actors]) {
      if (mob.kind !== 'creature') continue;
      mob.due = P.lessonStatus(mob.id).due;
      if (mob.due) continue;
      removeActor(mob);
    }
    // If more than five lessons were due, bring in the next waiting mobs.
    const count = actors.length;
    fillEncounters(me.tile);
    for (const mob of actors.slice(count)) {
      all.push(mob);
      people.push(mob);
      occ.set(tileKey(mob.x, mob.y), mob);
    }
    refreshObjectives();
    refreshPlaces();
    dirty = true;
    if (!open) canvas.focus({ preventScroll: true });
  }

  function placeList() {
    const roomsInOrder = [map.rooms[0], ...map.rooms.filter(r => r.kind === 'district'), ...map.rooms.filter(r => r.kind === 'extra')];
    const found = P.journalView().found;
    const v = P.gameView(island);
    const door = halls[v.index];
    const here = v.pending ? placeRoom(map,door) : null;
    if (here) roomsInOrder.sort((a,b)=>Number(b===here)-Number(a===here));
    return h('div', { class: 'world-place-groups' }, roomsInOrder.map(r => {
      const bar = r.unit >= 0 ? barrier(r.unit) : -1;
      if (bar >= 0) {
        const gateObj = r.kind === 'district' && gates[0] && r.unit === gates[0].unit ? gates.find(g => !g.shortcut) : null;
        return h('div', { class: 'world-place-group locked' }, h('h3', {}, r.title),
          here===r ? h('p',{},label(door)) : null,
          h('p', { class: 'muted small' }, `Behind the gate guardian of ${track.units[bar].title}. ${guardInstructions(bar)}`),
          gateObj ? h('ul', {}, h('li', {}, button(label(gateObj), () => travel(gateObj), 'link'))) : null);
      }
      const items = [...map.objects, ...actors.filter(a => a.kind !== 'gate'), ...sharedDoors, ...landmarks].filter(o => known(o) && placeRoom(map, o) === r && (o.kind !== 'find' || found[o.id]));
      if (r===here) items.sort((a,b)=>Number(b===door)-Number(a===door));
      return h('div', { class: 'world-place-group' }, h('h3', {}, r.title+' · '+halls[r.territory].name),
        h('ul', {}, items.map(o => h('li', {}, button(label(o,true), () => travel(o), o===door && v.pending ? 'link door-link' : 'link'),
          o.kind==='keeper' && canOpen(o.id) && !P.isDone(o.id) ? h('small',{},
            (o.linked ? 'Borrowed · '+ISLANDS[findLesson(o.id).track].name : 'Local · '+halls[o.territory].title)+
            (!o.linked && o.unit>=0 && guardState(o.unit)==='waiting' ? ' · Guardian of '+track.units[o.unit].title : '')) : null))));
    }));
  }

  // ---- the view: zoom, the map, the name of a place newly entered, the opening hints
  function zoom(d) { prefs.zoom = Math.max(0, Math.min(ZOOMS.length - 1, prefs.zoom + d)); savePrefs(); snapCam = true; dirty = true; }
  function showMap(marker = null, fromDesk=false, redraw=false) {
    if (open || lock) return;
    if (!redraw) audio.cue('map');
    if (marker) {
      pin(marker);
      const routes = hud.querySelector('.hud-routes');
      if (routes) routes.open = false;
    }
    setOpen(true); halt();
    const v = P.gameView(island);
    const door = halls[v.index];
    const entrance = v.pending && (!v.lap || mark===door) ? door : null;
    plan = directions();
    openMap(overlay, { map, active:v.lap && !mark ? null : v.index, island: ISLANDS[island].name, seen: new Set(P.journalView().seen[island] || []), at: me.tile, col, label, lockedUnit,
      hasConversation,
      places: [...map.objects, ...locals, ...landmarks.map(o=>entrances.get(o.buildingId)||o)].filter(o => known(o) && (o.kind !== 'find' || P.journalView().found[o.id])),
      lookout:landmarks.find(o=>o.prop==='observatory'),
      entrance, cleared:v.position, gate: entrance && lockedUnit(door.unit) ? gateHint(door) : null,
      next: mark || (prefs.guide ? guideTarget() : null),
      unpin: mark ? () => { pin(null); closeOverlay(); showMap(null,fromDesk,true); } : null,
      travel: o => { closeOverlay(); travel(o); }, close: () => { closeOverlay(); if(fromDesk)pause(); } });
  }
  function closeOverlay() {
    audio.endWell();
    fadeScene(overlay);
    overlay.hidden = true;
    clear(overlay);
    refreshPlaces(true);
    setOpen(false);
    if(!interior)canvas.focus({ preventScroll: true });
    dirty = true;
  }
  let bannerTimer = 0;
  discover();
  function announce(title, detail = '') {
    const duration = detail ? 6500 : 2600;
    banner.textContent = title;
    if (detail) banner.append(' ', h('small', {}, detail));
    announcement.textContent = banner.textContent;
    banner.style.setProperty('--banner-duration', duration + 'ms');
    banner.hidden = false;
    banner.classList.remove('show'); void banner.offsetWidth; banner.classList.add('show');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => { banner.hidden = true; }, duration);
  }
  function announceIsland() {
    announce(ISLANDS[island].name+' · '+stories[island].house);
  }
  // Three one-line hints for a first landing, each gone as soon as it is done.
  const HINTS = [
    ['move', () => 'Arrow keys or '+prefs.keys.split('').join(' ')+' to walk. A click or tap walks there.'],
    ['talk', 'Walk up to anyone and press Enter (or tap them). The arrow at the edge points to your first commission.'],
    ['map', 'M opens the map, J your field journal. Not everything worth finding is on the road.'],
  ];
  // Only an existing first voyage can inherit the pre-slot browser hints.
  // Record an empty set on a fresh voyage too, so a reload cannot inherit them.
  const pastHints = P.memories().landingHints;
  const hints = new Set(Array.isArray(pastHints) ? pastHints : []);
  const allHints = HINTS.map(([k])=>k);
  if (!fresh && !pastHints && P.slot==='1') {
    for (const k of allHints) if (prefs.hints?.[k]) hints.add(k);
  }
  if (!fresh && Object.keys(P.progress().lessons || {}).length) {
    for (const k of allHints) hints.add(k);
  }
  if (!pastHints || hints.size!==pastHints.length) P.remember({landingHints:[...hints]});
  let hintMoved = 0, hintTimer = 0;
  const hintNow = () => HINTS.find(([k]) => !hints.has(k)) || null;
  function showHint() {
    const now = hintNow();
    clearTimeout(hintTimer);
    if (!now) { hint.hidden = true; return; }
    clear(hint).append(h('span', {}, typeof now[1]==='function' ? now[1]() : now[1]), button('Skip', () => {
      hintDone(...allHints);
      canvas.focus({ preventScroll: true });
    }, 'link small'));
    hint.hidden = false;
    if (now[0] === 'map') hintTimer = setTimeout(() => hintDone('map'), 9000);
  }
  function hintDone(...keys) {
    const before = hints.size;
    for (const k of keys) hints.add(k);
    if (hints.size===before) return;
    P.remember({landingHints:[...hints]});
    showHint();
  }
  // The chosen destination survives a map close, gate change or return voyage.
  function guideTarget() {
    return mark || plan.next;
  }

  // ---- input
  const onKey = e => {
    if(paused || sceneOpen)return;
    if (document.querySelector('.last-riddle[open]')) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (chamber || (interior && !vn.open && overlay.hidden)) {
      if ((chamber||interior).key(e, direction(e.code))) {
        e.preventDefault();
        if (!e.repeat) heldDirs = heldDirs.filter(c => c !== e.code).concat(e.code);
      }
      return;
    }
    const tag = e.target?.tagName;
    if (open) {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (e.repeat) return;
        if (!overlay.hidden) overlay.querySelector('[data-close]')?.click();
        else vn.close();
      }
      if (e.key === 'Tab') {
        const modal = vn.open ? dialog : overlay.querySelector('.world-map');
        if (!modal) return; // Fieldwork and the other scenes manage their own controls.
        const stops = [...modal.querySelectorAll('button, input, select, textarea, a[href], summary, [tabindex]')]
          .filter(el => el.tabIndex >= 0 && !el.matches(':disabled') && !el.closest('[inert]') && el.getClientRects().length);
        const edge = e.shiftKey ? stops[0] : stops.at(-1);
        if (!stops.length || e.target === edge || !stops.includes(e.target)) {
          e.preventDefault();
          (e.shiftKey ? stops.at(-1) : stops[0])?.focus();
        }
      }
      return;
    }
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if(e.key==='Escape'){e.preventDefault();if(!e.repeat)pause();return;}
    const onMap = e.target === canvas || e.target === document.body;
    if (!onMap) return;
    const d = direction(e.code);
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
    if (aboard(boat,fx,fy)) return dock;
    if(skiff && storiesHere.q.done['voyage/pins'] && aboard(skiff.boat,fx,fy)) {
      const key=me.b.y<skiff.boat.y-1.5?'x0':'x1';
      return landmarks.find(o=>map.rooms[o.room].key===key);
    }
    const here = objectAt(x,y);
    if (here) return here;
    for (const [door,middle] of doorSigns) {
      const width=hasConversation(door)?Math.max(.8,26/view.T):.65;
      if (Math.abs(fx-door.x-.5)<width && Math.abs(fy-middle)<.4) return door;
    }
    const onFacade = (o,size,width) => Math.abs(fx-o.x-.5)<size*width &&
      fy>o.y+FOOT-size*.9 && fy<o.y+FOOT;
    for (const o of halls) if (onFacade(o,FACADE_SIZE,.4)) return o;
    for (const o of entrances.values()) if (o.size && onFacade(o,o.size,.45))return o;
    if (onFacade(camp,CAMP_SIZE,.32)) return camp;
    for (const o of landmarks) {
      if (onFacade(o,landmarkSize(o.prop,o.site),.31)) return o;
      const d=o.display;
      if(d && Math.abs(fx-d.x)<d.size/2 && fy>d.y-d.size && fy<d.y && displayState(o).visible)return o;
    }
    return gates.find(p => !p.part && hitsGate(p, fx, fy)) || (fy - y < 0.75 ? objectAt(x, y + 1) : null);
  }
  // The inert canvas passes background taps to the stage. Keep the current
  // line and keyboard focus until the player uses a dialogue control.
  stage.addEventListener('pointerdown', e => {
    if (vn.open && e.target === stage) e.preventDefault();
  });
  const onPointer = e => {
    if (open || lock || (e.pointerType === 'touch' && !e.isPrimary)) return;
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture?.(e.pointerId);
    const { fx, fy } = tileUnder(e);
    pointerDown = { t: clock, x: e.clientX, y: e.clientY, id: e.pointerId };
    heldDirs = [];
    const o = pick(fx, fy);
    if (o) {
      const current=target();
      const inReach=current===o || (o.kind==='building' && current?.buildingId===o.id);
      walkTo(o.x,o.y,prefs.interact==='Confirm' && !inReach ? null : o);
    } else walkTo(Math.floor(fx), Math.floor(fy));
  };
  // holding the pointer down steers towards it, like a stick
  const onPointerMove = e => {
    if (!pointerDown || e.pointerId !== pointerDown.id || open || lock) return;
    if (clock - pointerDown.t < 220 && Math.hypot(e.clientX - pointerDown.x, e.clientY - pointerDown.y) < 14) return;
    const { fx, fy } = tileUnder(e);
    stick = { x: fx, y: fy }; route = null; pending = null; dest = null;
  };
  const onPointerUp = e => {
    if (e.pointerId !== pointerDown?.id) return;
    pointerDown = null;
    stick = null;
    // A pinch or system gesture can cancel a tap before it becomes a drag.
    // Discard the provisional route as well as steering in that case.
    if (e.type !== 'pointerup') halt();
  };
  canvas.addEventListener('pointerdown', onPointer);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('lostpointercapture', onPointerUp);

  // ---- drawing
  const view = { T: 32, w: 0, h: 0 };
  let ground = null;
  const amb = ambient(map,sceneryFrames);
  function draw(dt) {
    const w = stage.clientWidth, hh = canvas.clientHeight;
    if (!w || !hh) return;
    const dpr = Math.min(prefs.preset==='Economy'?1:2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(hh * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(hh * dpr); snapCam = true; }
    // Reserve an eight-pixel step either side of the normal view, even on
    // a phone or at the largest display scale. Keep the near limit at 84.
    const level = prefs.zoom;
    const T = Math.max(26 + level*8, Math.min(68 + level*8, Math.round(w * prefs.scale / 100 / ZOOMS[level])));
    if (T !== view.T) snapCam = true; // Settings can also change the view while paused.
    // A replacement canvas needs sizing, but that alone isn't a camera cut.
    if (returning && !view.w && pose.view.w === w && pose.view.h === hh && pose.view.T === T) snapCam = false;
    view.T = T; view.w = w; view.h = hh;
    const g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.imageSmoothingEnabled = false;
    if (!holdView || snapCam) follow(cam, { x: me.b.x, y: me.b.y - 0.35, vx: me.b.vx, vy: me.b.vy }, { w: w / T, h: hh / T }, { w: map.width, h: map.height }, dt / 1000, { reduced, walk: MOVE.walk, snap: snapCam });
    snapCam = false;
    const ox = Math.round(cam.x * T * dpr) / dpr, oy = Math.round(cam.y * T * dpr) / dpr;
    g.fillStyle = col.water;
    g.fillRect(0, 0, w, hh);
    g.save();
    if (!reduced && prefs.weather && clock%23000<160) g.globalAlpha=.72;
    vista(g, art.sky, w, hh, ox, oy, T, map);
    g.restore();
    g.save();
    g.translate(-ox, -oy);
    const x0 = Math.max(0, Math.floor(ox / T) - 1), x1 = Math.min(map.width - 1, Math.ceil((ox + w) / T));
    const y0 = Math.max(0, Math.floor(oy / T) - 1), y1 = Math.min(map.height - 1, Math.ceil((oy + hh) / T) + 2);
    // Cache pixel terrain in square chunks,
    // as they come into view; the ring of chunks round the view is engraved
    // ahead when the browser is idle
    // Chunks stay at the native atlas density. Zoom, display scale and
    // unrelated image loads change the composition, never the material.
    if (!ground || ground.col !== col || ground.sheet !== art.ground)
      ground = { col, sheet:art.ground, chunks: new Map() };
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
    if (!reduced && prefs.particles) {
      const firstWave = map.spawn.face[1]===1 ? Math.max(y0,map.spawn.y-1) : y0;
      for(let y=firstWave;y<=y1;y++) for(let x=x0;x<=x1;x++)
        if(map.tiles[y]?.[x]===TILE.WATER) glints(g,x,y,T,clock,col);
    }
    if (art.relics) for (const wreck of wrecks) {
      const {x,y,size,exposed}=wreck;
      if(x+size/2<x0 || x-size/2>x1 || y+1<y0 || y-size*exposed>y1)continue;
      drawWreck(g,art.relics[0],wreck,T,reduced?0:clock,light);
    }
    if(skiff && storiesHere.q.done['voyage/pins'] && art.places &&
        skiff.post.x+1>=x0 && skiff.boat.x-3<=x1 && skiff.post.y+1>=y0 && skiff.boat.y-4<=y1)
      drawBerth(g,skiff.post,skiff.boat,art.places[2],T,reduced?0:clock,prefs.lighting,light);
    groundMarks(g, T);
    standingScene(g, T, x0, x1, y0, y1);
    if(prefs.weather) mist(g, T, x0, x1, y0, y1);
    if (!reduced && prefs.weather && prefs.preset==='Full') amb.draw(g, T, clock, col, { x0, x1, y0, y1 });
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
  // Only collect images requested by the initial scene. Later exploration
  // and live world rebuilds can keep drawing while their artwork streams in.
  const { index: bossIndex, pending: openDoor } = P.gameView(island);
  let openingImages = title ? [] : null;
  function makeImage(sheet) {
    const img = new Image();
    // The chamber can only be seen through an open boss door.
    if (sheet === 'chambers' && !openDoor) img.fetchPriority = 'low';
    else openingImages?.push(img);
    return img;
  }
  const sprite = (src, fill, engraved) => tintedSprite(src, fill, makeImage, redraw, engraved);
  const localsArt = makeImage();
  localsArt.onload=redraw;
  localsArt.src='/octopi/game/img/night/remnants.png';
  const operatorArt = island==='causal' ? makeImage() : null;
  if (operatorArt) {
    operatorArt.onload=redraw;
    operatorArt.src=operatorSprite;
  }
  const art = nightArt(redraw, bossIndex, map.climate, makeImage);
  const reeds=coverAtlas(map.climate);
  const biome = ['coast', 'alpine', 'tropic', 'arid'].indexOf(map.climate);
  const restored = track.units.every((_, i) => guardState(i) === 'passed');
  const building = [0, 4, 5, 6][biome];
  function sceneryArt(name, x, y, plant) {
    if(name==='reeds') return reeds[Math.floor(noise(x,y,711)*reeds.length)];
    const tile = plant ? art[plant.sheet ?? 'flora']?.[plant.cell] : art.places?.[12];
    if (tile) return tile;
    const tree = name==='tree', variant = Math.floor(noise(x,y,7)*(tree ? 3 : 2));
    const key = `${name}-${variant}`, a = scenery(key);
    const tinted = a && sprite(a.src,(tree ? col.treeRgb : col.cragRgb) || a.fill);
    if (tinted) return tinted;
    // Keep the same roots, scale and flip while the artwork loads.
    // Each island needs at most three tree sketches and two crags.
    if (!sketches.has(key)) {
      const cell=document.createElement('canvas');
      cell.width=cell.height=80;
      const ctx=cell.getContext('2d');
      ctx.translate(24,42); // room for the crown above a 32 px tile
      standing(ctx,tree ? TILE.TREE : TILE.ROCK,variant,0,32,col);
      cell.box=opaqueBox(ctx,cell.width);
      if (tree) cell.contactRows=3; // exclude low branches on the fir
      sketches.set(key,cell);
    }
    return sketches.get(key);
  }
  // ---- standing things
  // Each stands with its feet a little above the tile's lower edge. Sizes are
  // the box (in tiles) the trimmed picture is fitted into.
  const FOOT = 0.86;
  const SIZE = {
    scout: [1.15, 1.2], keeper: [1.15, 1.2], guardian: [1.45, 1.6], monster: [FACADE_SIZE, FACADE_SIZE], creature: [1.0, 0.95],
    sign: [1.0, 1.05], case: [1.2, 1.1], camp: [CAMP_SIZE, CAMP_SIZE], pool: [1.85, 1.55],
  };
  const characters = new Set(['keeper','scout','guardian','creature','resident']);
  const isActor = o => characters.has(o.kind) && o.kind!=='scout' && !remote.has(o);
  const idles = new WeakMap(), atlases = new Map();
  function performanceFor(rig,box) {
    const key=campaignKey(rig);
    if(!key)return;
    if(!atlases.has(key))atlases.set(key,loadCels(key,redraw));
    return atlases.get(key)?.actor(box);
  }
  function idleSprite(o,source) {
    if ((reduced || o.from) && o.kind==='resident')return source;
    let entry=idles.get(o);
    if (entry?.source!==source) {
      let cell=o.unit, home=island, sx=0, sy=0, size=source.width;
      if (o.kind==='resident') {
        cell=o.cell;
        size=96;
        if (source===localsArt) {
          sx=cell%8*size;
          sy=Math.floor(cell/8)*size;
        }
      } else if (o.kind==='creature') {
        const mob=mobFor(o.id);
        home=mob.island;
        cell=mob.cell;
      } else if (o.kind!=='guardian') cell=keeperFor(o.id,island).cell;
      const rig=rigFor(o.kind,home,cell,o.id);
      if (source===operatorArt) rig.accent=null;
      entry={source, rig, sx, sy, size, actor:performanceFor(rig,source.box)};
      idles.set(o,entry);
    }
    if(entry.actor){
      const state={still:reduced};
      if(o.kind==='keeper') {
        const d=Math.hypot(me.b.x-o.x-.5,me.b.y-o.y-.5);
        if(o.id==='f03-discrete')state.record=guardState(0)==='passed';
        // Hysteresis prevents repeated greetings at the edge of a desk.
        state.near=entry.near=d<(entry.near?2.45:1.9);
      }else if(o.kind==='guardian'){
        state.gate=guardState(o.unit);
        if(state.gate==='ready' && P.pendingCheckpoint(unitKey(track,o.unit)))state.gate='pending';
      }else{
        state.mode=o.from?'walk':o.route?'alert':clock<o.settleUntil?'settle':'idle';
        state.distance=(o.steps||0)+(o.from?o.t:0);
        state.right=o.face[0]>0;
      }
      const cel=entry.actor(clock,state);
      if(cel){entry.frame=null;return cel;}
    }
    if(reduced||o.from)return source;
    entry.frame??=idleFrame(source,entry.sx,entry.sy,entry.size,entry.rig);
    return entry.frame(clock);
  }
  // a sprite fitted into w × h tiles with its feet at (fx, fy); returns its top and width
  function stand(g, sp, fx, fy, T, [w, hgt]) {
    const b = sp.box || { x: 0, y: 0, w: sp.width, h: sp.height };
    const k = Math.min((w * T) / b.w, (hgt * T) / b.h), dw = b.w * k, dh = b.h * k;
    g.imageSmoothingEnabled = false;
    // Allow head and arm motion past the resting silhouette.
    if (sp.idle) {
      // At distant zoom a nearest-neighbour sample can skip a whole
      // chain or shin. Filter reductions only, retaining crisp enlarged art.
      const reduce=sp.dataset?.actor && k*g.getTransform().a<1;
      if(reduce)g.imageSmoothingEnabled=true;
      g.drawImage(sp,fx-dw/2-b.x*k,fy-dh-b.y*k,sp.width*k,sp.height*k);
      if(reduce)g.imageSmoothingEnabled=false;
    }
    else g.drawImage(sp, b.x, b.y, b.w, b.h, fx - dw / 2, fy - dh, dw, dh);
    return { top: fy - dh, w: dw };
  }
  // Only moving characters use an oval. Scenery follows its painted edge.
  function actorShadow(g, cx, cy, rx, ry) {
    g.save();
    g.fillStyle = '#090b21';
    g.globalAlpha *= .36;
    for (const scale of [1,.72]) {
      g.beginPath();
      g.ellipse(cx,cy,rx*scale,ry*scale,0,0,Math.PI*2);
      g.fill();
    }
    g.restore();
  }
  // the picture for an object, or null while it loads (or if it has none)
  function spriteOf(o) {
    if(remote.has(o)||o.kind==='scout'){
      const desk=scenery('desk');
      return art.places?.[15] || sprite(desk.src,desk.fill) || spareDesk();
    }
    const cell = { camp: 3, case: 15 }[o.kind];
    if (cell != null && art.places) return art.places[cell];
    if (art.keepers) {
      if (o.kind === 'sign') return art.keepers[9];
      if (o.kind === 'pool') return art.keepers[10];
    }
    switch (o.kind) {
      case 'keeper': {
        const { art: portrait } = keeperFor(o.id, island);
        return sprite(portrait.src, portrait.fill, true);
      }
      case 'guardian': { const gd = guardianOf(track.id, o.unit); return gd.painted ? sprite(gd.img, GUARD_FILL[guardState(o.unit)], true) : null; }
      case 'creature': { const m = mobFor(o.id); return m?.painted ? sprite(m.img, '--s3', true) : null; }
      case 'sign': case 'pool': case 'camp': { const a = scenery(o.kind); return a && sprite(a.src, a.fill); }
      case 'case': { const a = scenery('desk'); return a && sprite(a.src, a.fill); }
      default: return null;
    }
  }
  // Actors can move independently of their shadow. Stationary structures
  // draw their contact shadows with the sprite, including any occlusion fade.
  const posOf = o => [o.vx ?? o.x, o.vy ?? o.y];
  const mePos = () => [me.b.x - 0.5, me.b.y + MOVE.hh - FOOT];
  function underfoot(g, o, T) {
    const [ox, oy] = posOf(o), fx = (ox + 0.5) * T, fy = (oy + FOOT) * T, [w] = SIZE[o.kind] || [1, 1];
    actorShadow(g,fx,fy-.035*T,T*w*.29,T*.087);
  }
  function displayState(o) {
    const repair=storiesHere.repair(o);
    const roomKey=map.rooms[o.room].key;
    const done=storiesHere.q.done;
    const keepsake=island==='foundations'&&roomKey==='h'&&done['thimble/file']?'thimble':
      island==='causal'&&roomKey==='x0'&&done['sounder/key']?'sounder':
      island==='modelling'&&roomKey==='h'&&done['ember/offer']?'ember':
      island==='maths'&&roomKey==='x0'&&done['envelope/open']&&!repair?'envelope':repair?.id;
    const standRestored=currentCase.complete && roomKey==='h';
    return {keepsake,standRestored,visible:o.display && (standRestored || keepsake)};
  }
  function drawEntrance(g,o,x,y,top,T) {
    const door=entrances.get(o.buildingId || o.id);
    const active=availableInside(door.id) || (o.buildingId && storiesHere.offersHere(o));
    const middle=doorMarker(g,x,y,top,T,active,light,cam.y*T,hasConversation(door));
    doorSigns.set(door,middle/T);
  }
  function thing(g, o, T) {
    const [ox, oy] = posOf(o), r = T * 0.36;
    const fx = (ox + 0.5) * T, fy = (oy + FOOT) * T, cx = fx, cy = (oy + 0.5) * T;
    if (o.kind === 'resident') {
      const size=(o.id==='fern' ? .81 : 1.28)*T;
      g.save();
      g.imageSmoothingEnabled=false;
      const trace=art.traces?.[biome*4+o.index];
      if(!o.indoors && o.station && trace && !(o.id==='sella' && victories>=3)) {
        const side=o.cell%2 ? 1 : -1;
        drawStructure(g,trace,fx+side*T*.56,fy-.05*T,T,[.78,.78]);
      }
      const empty=o.id==='operator' && operatorEmpty(victories,storiesHere.q.done);
      const source=empty ? operatorArt : localsArt;
      if (source?.naturalWidth) {
        if (reduced) {
          const cell=empty ? 0 : o.cell;
          g.drawImage(source,cell%8*96,Math.floor(cell/8)*96,96,96,fx-size/2,fy-size,size,size);
        } else g.drawImage(idleSprite(o,source),fx-size/2,fy-size,size,size);
      } else stand(g,spareResident(),fx,fy,T,[size/T,size/T]);
      g.fillStyle='#ffdfab'; g.strokeStyle='#171d38'; g.lineWidth=2;
      g.font='bold '+Math.round(.38*T)+'px serif'; g.textAlign='center';
      const quest=storiesHere.offersHere(o), news=hasConversation(o);
      const gap=Math.max(9,.3*T);
      if(news)speechBubble(g,fx-(quest?gap:0),fy-size-.18*T,Math.max(1,T/34));
      if(!news || quest) {
        const marker=quest?'◇':'···', x=fx+(news?gap:0);
        g.strokeText(marker,x,fy-size); g.fillText(marker,x,fy-size);
      }
      g.restore();
      return;
    }
    if (o.kind==='dock' && art.places) {
      drawBerth(g,o,boat,art.places[2],T,reduced?0:clock,prefs.lighting,light);
      return;
    }
    if (o.kind === 'gate') return drawGate(g, o, T, biome, art.gateposts);
    if(o.kind==='building') {
      const sprite=facadeSprite(art,o.id) || spareDoor();
      g.save();
      if(fy>(me.b.y+MOVE.hh)*T && fy-me.b.y*T<o.size*T && Math.abs(me.b.x*T-fx)<o.size*T*.5)g.globalAlpha=.4;
      const {top}=drawStructure(g,sprite,fx,fy,T,[o.size,o.size]);
      drawEntrance(g,o,fx,fy,top,T);
      g.restore();
      return;
    }
    if (o.kind === 'landmark') {
      const [sheet, cell] = o.site?.sprite ?? LANDMARKS[o.prop];
      const size = landmarkSize(o.prop,o.site);
      const sprite = landmarkArt(art,art[sheet]?.[cell],o.site?.design);
      if (!sprite) {
        drawProp(g, o.prop, fx, fy, T, col, { lit: true, clock, still: reduced });
        if(o.buildingId)drawEntrance(g,o,fx,fy,fy-T*size,T);
        if (skiff && map.rooms[o.room].key==='x0' && o.prop==='lighthouse')
          watchLamp(g,fx,fy-T*89/32,T,reduced?0:clock,victories>0,currentSignal(),light);
        return;
      }
      g.save();
      if (fy > (me.b.y + MOVE.hh) * T && fy - me.b.y*T < size*T && Math.abs(me.b.x*T-fx) < size*T*.45) g.globalAlpha = .4;
      const {baseline,top} = drawStructure(g,sprite,fx,fy,T,[size,size]);
      if(skiff && map.rooms[o.room].key==='x0')
        watchLamp(g,fx,baseline-T*size*.72,T,reduced?0:clock,victories>0,currentSignal(),light);
      const {keepsake,standRestored,visible}=displayState(o);
      const time=reduced?0:clock;
      const displayX=o.display ? o.display.x*T : fx;
      if(visible && fy>(me.b.y+MOVE.hh)*T && fy-me.b.y*T<o.display.size*T &&
        Math.abs(me.b.x-o.display.x)<o.display.size/2)g.globalAlpha=.4;
      drawAftermath(g,keepsake,false,displayX,fy,T,size,time,storiesHere.q.done,o.display ? fy : baseline,standRestored);
      if(standRestored)restoredStand(g,island,displayX,fy,T,time);
      // Interaction diamonds stay centred over their destination.
      if(o.buildingId)drawEntrance(g,o,fx,fy,top,T);
      else if(storiesHere.offersHere(o))drawAftermath(g,null,true,fx,fy,T,size,time);
      const district = map.rooms[o.room].unit;
      if (prefs.particles && district >= 0 && guardState(district)==='passed') {
        const angle = reduced ? 0 : clock/1400;
        for(let k=0;k<6;k++){
          const a=angle+k*Math.PI/3;
          g.fillStyle='#ffdc85';
          g.fillRect(fx+Math.cos(a)*T*.67,fy-T*.55+Math.sin(a)*T*.23,T*.055,T*.055);
        }
      }
      if (restored || (district >= 0 && learnedShare[o.room] === 1)) light(g,fx,baseline-T*size*.55,T*1.25,'96,220,255');
      g.restore();
      return;
    }
    if (o.kind === 'find') return findMark(g, o, cx, (oy + 0.7) * T, T);
    if (o.kind === 'site') return siteMark(g, o, fx, fy, T);
    if (o.kind === 'monster') {
      const facade = landmarkArt(art,art.strongholds?.[biome],island+'/'+o.index,true) || spareDoor();
      const size = SIZE.monster;
      g.save();
      if (me.b.y + MOVE.hh < oy+FOOT && me.b.y > oy-3.1 && Math.abs(me.b.x-ox-.5)<1.73) g.globalAlpha = .45;
      const {baseline,top} = drawStructure(g,facade,fx,fy,T,size);
      const boss=P.gameView(island);
      if (o.index===boss.index && boss.pending) {
        // Reveal a lit passage in place of the sealed portcullis.
        const width = T*.75, height = T*1.11;
        const bottom = baseline - T*[.36,.38,.46,.39][biome];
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
      if (o.index < boss.position || (o.index === boss.index && boss.pending)) {
        const name = o.index < boss.position ? '✓ '+o.title+' · Cleared' : '★ '+o.title;
        g.font = 'bold '+Math.max(12,Math.min(16,T*.42))+'px system-ui, sans-serif';
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.lineWidth = 4; g.strokeStyle = col.inkDark; g.fillStyle = '#ffda78';
        g.strokeText(name,fx,top-10); g.fillText(name,fx,top-10);
      }
      g.restore();
      return;
    }
    // Keep feet on the path. Light the silhouette while a riddle is due.
    const fight = o.kind==='scout' ? P.gameView(island) : null;
    const ready = (fight && o.territory===fight.index && !needsChange(fight,o.id) && (fight.lap ? fight.fieldAvailable : fight.missingPosts.some(p=>p.id===o.id))) ||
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
      const dim = o.kind === 'keeper' && !available.has(o.id);
      if (dim || (o.kind==='camp' && me.b.y+MOVE.hh<oy+FOOT && me.b.y>oy-2 && Math.abs(me.b.x-ox-.5)<1.28)) g.globalAlpha = 0.5;
      const top = o.kind==='pool' ? stand(g,sp,fx,(o.y+1)*T,T,SIZE.pool)
        : isActor(o) ? stand(g,idleSprite(o,sp),fx,fy,T,SIZE[o.kind])
        : drawStructure(g,sp,fx,fy,T,SIZE[o.kind]);
      if (ready) g.restore();
      g.globalAlpha = 1;
      badge(g, o, fx + top.w * 0.32, o.kind==='scout' ? top.top + r * 0.35 : top.top - view.T * 0.24, r, top);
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
    // Two sloping page edges meet at the spine.
    g.strokeStyle='#090b2180'; g.lineWidth=Math.max(1,s*.30);
    g.beginPath(); g.moveTo(cx-s*1.6,cy+s*.25); g.lineTo(cx,cy+s*.65);
    g.lineTo(cx+s*1.6,cy+s*.25); g.stroke();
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
      drawStructure(g,art.places[13],fx,fy,T,[1.15,1.15]);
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
    if (o.kind === 'keeper' && o === mark) {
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
      if (prefs.symbols) {
        const symbol = {new:'+',started:'…',practised:'↻',learned:'✓',mastered:'★',soon:'–'}[status];
        g.save();
        g.textAlign='center'; g.textBaseline='middle';
        g.font='bold '+Math.max(14,Math.round(view.T*.36))+'px sans-serif';
        g.lineWidth=4; g.strokeStyle=col.inkDark; g.fillStyle=col.strong;
        g.strokeText(symbol,bx,by); g.fillText(symbol,bx,by);
        g.restore();
      } else if (status === 'learned' || status === 'mastered') { g.fillStyle = ringColour(col, status); g.beginPath(); g.arc(bx, by, r * 0.34, 0, Math.PI * 2); g.fill(); }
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
    const status = available.has(o.id) ? P.lessonStatus(o.id).status : 'soon', s = Math.max(15, T * 0.34), cx = (o.x + 0.5) * T - top.w * 0.36, cy = top.top - s * 0.68;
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
    if (art.travellers && art.stride) {
      const [dx,dy] = actor.face;
      const step = actor.moving ? Math.sin(actor.phase) : 0;
      const frame = walkFrame(P.traveller() === 'female', dx, dy, actor.phase, actor.moving);
      const lift = reduced ? 0 : actor.moving ? (dx ? 0 : Math.abs(step)*.04) : Math.sin(clock/520)*.014;
      g.save();
      g.translate(Math.round(fx),Math.round(fy-lift*T));
      if (dx<0) g.scale(-1,1);
      light(g, (dy>0 && !dx?-.25:.25)*T,-.35*T,T*1.75);

      const sheet = dx ? art.stride : art.travellers;
      let pose = sheet[frame];
      if (dx && actor.moving) {
        if (!cycles.has(frame)) cycles.set(frame, profileCycle(art.stride[frame]));
        // Begin with the feet passing under the coat, halfway between contacts.
        pose = cycles.get(frame)[walkIndex(actor.phase + Math.PI/2)];
      }
      // Register the planted boot at the shadow without scaling the pose.
      const u = T * 1.48 / pose.height;
      g.translate(0, (pose.height - travellerSole(pose)) * u);
      // Draw the trailing boot bent under the hem in front/back contact poses.
      if (!dx && frame % 4) {
        const farFoot = frame % 4 === 1 ? 49 : 40;
        g.drawImage(sheet[frame - frame % 4], farFoot, 76, 8, 16,
          (farFoot - 48) * u, -21 * u, 8 * u, 12 * u);
      }
      stand(g,pose,0,0,T,[1.48,1.48]);
      g.restore();
      return;
    }
    drawWalker(g, fx, fy, T * 1.05, { face: actor.face, phase: actor.phase, moving: actor.moving, idle: reduced ? 0 : actor.idle, col, wading: actor === me && tileAt(map, actor.tile.x, actor.tile.y) === TILE.SHALLOW });
  }

  let companions = null, turns = null, spirit = null;
  function syncFollower() {
    const next = AVATARS.indexOf(P.gameView(island).party[0]);
    if (avatar === next) return;
    avatar = next;
    // Drop the previous lead's layers but keep the path on a Camp swap.
    spirit = null;
    dirty = true;
    me.idle = 0;
    if (avatar < 0) { lead = null; return; }
    lead ??= makeFollower(me.b, blocked);
    if (!companions) {
      companions = makeImage();
      companions.onload = redraw;
      companions.src = '/octopi/game/img/night/spirits.png';
      turns = makeImage();
      turns.onload = redraw;
      turns.src = '/octopi/game/img/night/spirit-turns.webp';
    }
  }
  syncFollower();
  function follower(g, T, actor = me, companion = lead) {
    if (avatar < 0 || !companions?.naturalWidth) return;
    spirit ??= makeSpirit(companions, avatar, turns);
    const {x,y} = companion.p;
    spirit(g, x*T, (y + MOVE.hh - .83)*T, 1.08*T, clock, actor, reduced, prefs.particles, companion.p);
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
    doorSigns.clear();
    const items = all.filter(o => !o.part && o.x >= x0 - 3 && o.x <= x1 + (o===dock?6:3) && o.y >= y0 - (o===dock?4:1) && o.y <= y1 + 5);
    for (const o of items) if (isActor(o)) underfoot(g, o, T);
    const [, myY] = mePos();
    actorShadow(g, me.b.x * T, (me.b.y + MOVE.hh) * T, T * 0.3, T * 0.1);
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
        // Mirror the hanging lamps outwards. The post is .12 tiles left
        // of the cell centre, putting both feet .34 tiles from the midline.
        const ly = (map.spawn.y+map.spawn.face[1]*2.4)*T;
        g.save();
        g.translate(jetty*T,ly);
        g.scale(side,1);
        const {baseline} = drawStructure(g,art.places[14],.46*T,0,T,[.88,1.18]);
        light(g,.60*T,baseline-.72*T,T*1.25);
        g.restore();
      }
      order.push({ y, draw: () => {
        g.save();
        if (Math.abs(me.b.x-x)<size*.5 && me.b.y<y && me.b.y>y-size) g.globalAlpha=.34;
        const {baseline} = drawStructure(g,art.places[building],x*T,y*T,T,[size,size]);
        light(g,x*T,baseline-1.1*T,T*1.7);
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
        g.save();
        g.globalAlpha=lampOpacity(p,me.b.x,me.b.y+MOVE.hh,lit);
        if (!sprite) drawProp(g,p.kind,x,y,T,col,{lit,clock,still:reduced});
        else {
          const {baseline} = drawStructure(g,sprite,x,y,T,[size,size]);
          if (lit) light(g,x+dx*T,baseline-dy*T,T*1.5,p.kind === 'stone' ? '115,214,255' : undefined);
        }
        g.restore();
      } });
    }
    // Keep low ridge stones behind the gate. Sort taller scenery by its
    // planted feet and fade it only while it obscures the traveller.
    // A mature crown can enter from either side before its trunk does.
    for (let y = y0; y <= Math.min(map.height - 1, y1 + 1); y++) for (let x = x0-1; x <= x1+1; x++) {
      const frame = sceneryFrames[y][x];
      if (!frame) continue;
      const t = map.tiles[y][x];
      const name = t===TILE.TREE ? 'tree' : t===TILE.REED ? 'reeds' : 'crag';
      const {x:fx,y:fy,size,flip} = frame;
      const draw = () => {
        const sp = sceneryArt(name, x, y, frame.plant);
        g.save();
        if (t===TILE.REED) g.globalAlpha=.55+.45*noise(x,y,296);
        else if (frame.plant) g.globalAlpha=plantOpacity(sp,frame,me.b.x,me.b.y+MOVE.hh);
        else if (t!==TILE.WALL && fy>me.b.y+MOVE.hh && fy-size<me.b.y+MOVE.hh &&
          Math.abs(fx-me.b.x)<size*.5+.17) g.globalAlpha=.35;
        g.translate(Math.round(fx*T),Math.round(fy*T));
        if (flip) g.scale(-1,1);
        drawStructure(g,sp,0,0,T,[size,size]);
        g.restore();
      };
      if (t===TILE.WALL) draw();
      else order.push({y:fy,draw});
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
    if ((!prefs.guide && !mark) || open) return;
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
    const p = o ? o.buildingId ? label(entrances.get(o.buildingId))+' · Enter or tap for options' :
      label(o)+(o.kind==='building' || o.kind==='pool' ? ' · Enter or tap' : ' · Enter or tap to talk') : '';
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
      holdView = false;
      me.idle = 0;
      // advance by distance travelled so the cadence follows acceleration
      const length = me.face[0] ? STEP_LENGTH : .80;
      const contactOffset = me.face[0] ? .5 : 0;
      const wasFoot = Math.floor(me.phase / Math.PI + contactOffset);
      me.phase += (went / length) * Math.PI;
      hintMoved += went; if (hintMoved > 3) hintDone('move');
      const foot = Math.floor(me.phase / Math.PI + contactOffset);
      if (foot !== wasFoot) {
        const pos=tileOf(me.b), tile=tileAt(map,pos.x,pos.y);
        audio.step(tile===TILE.PLANK ? 'wood' : map.climate==='alpine' ? 'snow' :
          tile===TILE.SAND || tile===TILE.SHALLOW ? 'sand' : tile===TILE.PATH || tile===TILE.FLOOR ? 'stone' : 'grass');
        if (!reduced && prefs.particles) footfall(foot % 2 ? 1 : -1);
      }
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
  const meter=new URLSearchParams(location.search).has('perf') ? h('output',{class:'frame-meter'}) : null;
  if(meter)stage.append(meter);
  const samples=[];
  const loop = ticker(dt => {
    if (paused || sceneOpen || document.hidden || host.inert) return; // Freeze the world while Save & Quit awaits disk confirmation.
    if(meter && samples.push(dt)===120){
      meter.textContent=Math.round(120000/samples.reduce((a,b)=>a+b))+' fps · p95 '+samples.sort((a,b)=>a-b)[113].toFixed(1)+' ms';
      samples.length=0;
    }
    clock += dt;
    if (chamber) return chamber.tick(dt, heldInput());
    if (interior) return interior.tick(dt,heldInput());
    move(dt);
    moveActors(dt);
    for (let i = effects.length - 1; i >= 0; i--) if (clock - effects[i].t0 > effects[i].ms) effects.splice(i, 1);
    if (dirty || !reduced) { draw(dt); words(); dirty = false; }
  });
  async function reveal() {
    if (title) {
      draw(16); // Request the sprites at the saved position behind the title.
      const loaded = Promise.all(openingImages.map(img => new Promise(resolve => {
        img.addEventListener('load', resolve, {once:true});
        img.addEventListener('error', resolve, {once:true});
      })));
      openingImages = null;
      // Keep the existing fallback art usable if a request stalls.
      let timeout;
      await Promise.race([loaded, new Promise(resolve => { timeout = setTimeout(resolve, 4000); })]);
      clearTimeout(timeout);
      if (!root.isConnected) return;
    }
    draw(16); words();
    root.style.visibility = '';
    audio.scene(island);
    soundNearby();
    title?.remove();
    title = null;
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    loop.start();
    canvas.focus({ preventScroll: true });
    if (P.memories().arrival===island) portScene(true);
    else {
      if (fresh || saved?.x<0) announceIsland();
      showHint();
    }
  }
  function markKeeper(id) {
    const keeper = keepers.find(o => o.id === id && !lockedUnit(o.unit) && canOpen(id))
      || map.objects.find(o => o.kind === 'scout' && o.id === id && !lockedUnit(o.unit));
    if (keeper) return showMap(keeper);
    const m = findLesson(id), other = m && ISLANDS[m.track];
    if (other) show('The next shelf', [narr(`“${commission(m.id).title}” is kept on ${other.name}. The dock in the harbour sails there.`)], []);
  }
  function portScene(first) {
    if (first) audio.greet();
    dialog.style.setProperty('--landfall','url('+harbourView(map.climate)+')');
    dialog.classList.add('landing-scene');
    setOpen(true);
    halt();
    welcome(island,{vn,button,
      heard(id){ P.remember({portClues:{...P.memories().portClues,[id]:true}}); },
      leave(){
        dialog.classList.remove('landing-scene');
        if (first) {
          P.remember({arrival:null});
          // Start the reading time only once the crossing has left the screen.
          if (skiff && !victories) announce('A flash on the sea wall. No ship in sight.', 'Signal strip added to Investigations.');
          else announceIsland();
        }
        showHint();
      }
    });
  }

  const api = {
    island, map, actors, refreshEncounters, refreshProgress, refreshObjectives, markKeeper, directions, visitHall,
    visitGuardian: () => { if (guardian) travel(guardian); },
    returnPose: () => ({
      island, x:me.b.x, y:me.b.y, face:[...me.face], cam:{...cam}, view:{...view},
      scrollY:open ? mapScroll : window.scrollY,
    }),
    suspend(){ paused=true;onBlur();halt();clearTimeout(hintTimer); },
    resume(reopenDesk){
      paused=false;
      syncFollower();
      api.refreshProgress();
      if (!canvas.isConnected) return; // A changed gate or boss replaced this island.
      if (!interior) { audio.scene(island); soundNearby(); }
      if (reopenDesk) pause();
      else showHint();
    },
    fieldAction(id) {
      const v=P.gameView(island);
      const o=keepers.find(k=>k.id===id && fieldKeeper(k) && k.territory===v.index &&
        Math.hypot(me.tile.x-k.x,me.tile.y-k.y)<2);
      if (!o || !v.fieldAvailable) return null;
      if(needsChange(v,id)) return {label:'Find another desk or speaking tube',reply:fieldReferral(o,v)};
      return {label:(v.lap ? 'Optional rematch · ' : '')+'Field riddles · '+v.monster,run:()=>startField(o)};
    },
    pos: () => ({ x: me.tile.x, y: me.tile.y }),
    // for the checks: exact position, speed, the camera and the tile size
    state: () => ({ x: me.b.x, y: me.b.y, vx: me.b.vx, vy: me.b.vy, face: me.face, follower: lead?.p, cam: { x: cam.x, y: cam.y }, T: view.T, zoom: prefs.zoom, route: route ? route.length : 0, room: room?.key ?? null, lock }),
    find: (kind, id) => all.find(o => o.kind === kind && (id === undefined || o.id === id || o.unit === id)) || null,
    entrance: id=>entrances.get(id) ?? entrances.get(residentBuilding(id,P.progress())?.id),
    interior: ()=>interior?.state() ?? null,
    travel: o => travel(o),
    walkTo: (x, y) => walkTo(x, y),
    place: (x, y) => { halt(); me.b = body(x + 0.5, y + 0.5); me.tile = { x, y }; snapCam = true; arrivedQuietly(); dirty = true; },
    canReach: (x, y) => Boolean(findPath(map, me.tile, (a, b) => a === x && b === y, blocked)),
    setZoom: z => { prefs.zoom = Math.max(0, Math.min(ZOOMS.length - 1, z)); snapCam = true; dirty = true; },
    dialogOpen: () => interior ? vn.open || !overlay.hidden : open,
    sceneOpen: () => sceneOpen,
    scene: {
      wait() { halt(); setOpen(true); },
      closeRiddle,
      open() {
        if (vn.open) vn.dismiss();
        setOpen(true); sceneOpen = true; halt();
        clear(sceneEl);
        hud.hidden = true;
        sceneEl.hidden = false;
        stage.classList.add('in-scene');
        return sceneEl;
      },
      close() {
        sceneOpen = false;
        clear(sceneEl);
        sceneEl.hidden = true;
        refreshObjectives();
        hud.hidden = false;
        stage.classList.remove('in-scene');
        setOpen(false);
        canvas.focus({ preventScroll: true });
        dirty = true;
      },
    },
    // Actions either supply the next reply or leave the conversation to run a task.
    talk({ title = '', speaker = null, lines = [], actions = [], closeLabel = 'Close', farewell = null, onClose = null, debrief = null, report = null }) {
      setOpen(true); halt();
      vn.show({ title, speaker, closeLabel, farewell, onClose, lines, debrief, report,
        actions: actions.map(a => button(a.label, () => {
          if (a.reply) return vn.reply(a.reply);
          if (a.returnToMap) fadeScene(dialog);
          vn.dismiss();
          a.run();
        }, a.primary ? 'primary' : 'ghost')) });
    },
    busy: () => lock || speedOf(me.b) > 0.01 || Boolean(route),
  };
  return {
    api,
    ready: reveal(),
    destroy() {
      loop.stop();
      ground=null;
      for(const atlas of atlases.values())atlas?.dispose();
      atlases.clear();
      art.dispose();
      localsArt.onload=null;
      if(operatorArt)operatorArt.onload=null;
      if(companions)companions.onload=null;
      if(turns)turns.onload=null;
      chamber?.destroy();
      interior?.destroy();
      motion.removeEventListener('change',updateMotion);
      offPalette();
      ro?.disconnect();
      clearTimeout(bannerTimer); clearTimeout(hintTimer);
      disposeDesk?.();
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    },
  };
}
