import { audio } from './lib/audio.js';
import { deskInvitation } from './lib/pilot-evidence.js';
import {isStation} from './lib/keepers.js';
import { titleScreen } from './lib/voyage.js';
import { loadSettings } from './lib/preferences.js';
import { canSkipPractice } from './lib/territories.js';
import {commission} from './lib/commissions.js';
import { assignment } from './lib/districts.js';
import {present,fieldCase,caseTitle} from './lib/records.js';
import {saltKeeper} from './lib/salt-lesson.js';
import {campaignDebrief,campaignKeeper} from './lib/campaign-debrief.js';
import {saltDebrief} from './lib/salt-desk.js';
import {pilotDebrief} from './lib/pilot-debrief.js';
import {seaBook,observatory} from './lib/sea-book.js';
import {letter,localTrack,cases as stories,lanternMemory} from './lib/concordance.js';
import { duel } from './lib/duel.js';
import { fadeScene } from './lib/vn.js';
import { guardians } from './lib/riddles.js';
import { guardianNote } from './lib/guardian-notes.js';
import { guardianItem } from './lib/checkpoints/index.js';
// Octopi, the game: the island world, lesson
// intro, warm-up, lesson player, review sessions, unit checkpoints and trials.
// The game's own copy of app/main.js; lessons, engine and widgets are shared
// with the app and imported from it unchanged.

import { h, clear, button } from '../app/runtime/dom.js';
import { renderInline, renderMd } from '../app/runtime/md.js';
import { initTheme, applyPalette } from '../app/runtime/theme.js';
import { browserSaves } from './runtime/saves.js';
import { FALLBACK_PALETTE } from './lib/palette.js';
import * as P from './runtime/progress.js';
import { loadLesson } from '../app/runtime/lessons.js';
import { Player } from './runtime/player.js';
import { val, REVIEWABLE, PHASES, PHASE_LABEL, stepKey, stepIndex } from '../app/runtime/steps.js';
import { cases, investigation } from '../content/investigations.js';
import { RNG } from '../engine/rng.js';
import { allLessons, findLesson, findTrack, unitEntries, unitKey, BOOKS } from '../content/course.js';
import * as UI from './lib/ui.js';
import { frame as storyFrame } from './lib/story.js';
import { keeperSpeaker, guardianSpeaker, mobSpeaker, creatureSpeaker } from './lib/speakers.js';
import { REVIEW_SIZE } from './lib/bestiary.js';
import { line, keeperCue } from './lib/cast.js';
import { hintFor } from './lib/hints.js';
import { byId as companionById } from './lib/companions.js';
import { typeOfLesson } from './lib/types.js';
import * as Bank from './lib/problems.js';
import { mountWorld, islandMap } from './lib/world.js';
import { ISLAND_ORDER } from './lib/world-data.js';
import { ISLANDS } from './lib/story.js';
import { findById as findEntry } from './lib/discoveries.js';
import { siteById } from './lib/fieldwork/index.js';

const app = document.getElementById('app');
const params = new URLSearchParams(location.search);
const TEST = !browserSaves && params.has('test');
const WARMUP = 3, CHECKPOINT_SIZE = 8, FAST_PATH = 0.9;
let available = new Set();
let current = null;
let tally = UI.newTally();      // the game's tally for the session on screen
let badge = null;               // the monster badge in the session header
let worldDay = '';               // the date the world was last drawn

window.__octopi = { errors: [], ready: false, view: null, route: '', player: null };
window.addEventListener('error', e => window.__octopi.errors.push(String(e.message || e.error)));
window.addEventListener('unhandledrejection', e => window.__octopi.errors.push(String(e.reason?.message || e.reason)));

const route = () => (location.hash.replace(/^#/, '').split('&')[0] || '/').replace(/palette=.*$/, '') || '/';
const go = path => { if (location.hash === `#${path}`) render(); else location.hash = path; };
const trackOf = id => findLesson(id)?.track || '';
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const STATUS_WORD = { new: '', started: 'started', practised: 'practised', learned: 'learned', mastered: 'retained' };

function setCurrent(c) {
  endSession();
  current?.destroy?.();
  current = c;
  surface = c?.api ? worldSurface(c.api) : null;
  expose();
}
const activePlayer = () => session || (current instanceof Player ? current : null);
function expose() {
  const p = activePlayer();
  window.__octopi.player = p;
  window.__octopi.view = p ? () => p.view : null;
  window.__octopi.world = current?.api || null;
}

// ---- where a session is shown ---------------------------------------------------
// On a standalone page or in the world's scene, without
// leaving the island. Lessons, reviews, checkpoints, trials and investigations
// run the same way on either; only how they start, end and are left differs.
let surface = null;     // the world's scene while the world is on screen, else null (the page)
let session = null;     // the player running in the world's scene
function endSession() {
  if (!session) return;
  session.destroy();
  session = null;
  expose();
}
function startPlayer(opts) {
  audio.study(true);
  if (surface) return surface.play(opts);
  setCurrent(new Player(app, { ...opts, returnToGuardian: Boolean(guardianReturn()) }));
}
// A preparation commission may belong to an earlier district. Return to
// the guardian who offered it, while that guardian's mark is still banked.
function guardianReturn() {
  const key = location.hash.match(/^#\/lesson\/[a-z0-9-]+&guardian=([a-z]+\/\d+)$/)?.[1];
  return key && P.pendingCheckpoint(key) ? '/checkpoint/' + key : null;
}
function leaveSession() { if (surface) surface.leave(); else go(guardianReturn() || '/'); }
function loading(text) {
  const host = surface, path = route();
  if (host) host.wait();
  else { setCurrent(null); screen('boot', text); }
  // A slow response must not replace a different page or a new island.
  return () => host === surface && path === route();
}
function endScreen(spec) { if (surface) surface.end(spec); else pageEnd(spec); }

// The island stays mounted through the questions, farewell and return.
function worldSurface(w) {
  function closePlayer() {
    if (!session) return;
    fadeScene(session.root);
    endSession();
    w.scene.close();
    audio.study(false);
  }
  return {
    wait() { closePlayer(); w.scene.wait(); },
    closeRiddle: w.scene.closeRiddle,
    refresh: w.refreshProgress,
    play(opts) {
      endSession();
      session = new Player(w.scene.open(), { ...opts, layout: 'scene' });
      expose();
    },
    leave() {
      const sp = session?.speaker;
      closePlayer();
      const said = sp?.voice ? line(sp.voice, 'leave', Date.now()) : '';
      if (said) w.talk({ speaker: sp, lines: [said], onClose: w.refreshProgress });
      else w.refreshProgress();
    },
    end(spec) {
      closePlayer();
      const lines = [...(spec.say || []).filter(Boolean)];
      // Keep the keeper's voice. Put counters and references together so
      // the player needn't advance through each one to reach the next action.
      const rewards=Array.from(spec.battle?.querySelectorAll('p') || []);
      const notes=(spec.notes || []).filter(Boolean);
      if(!lines.length && spec.score) lines.push({text:spec.score,narr:true});
      const report=h('div',{class:'voyage-result',role:'region','aria-label':spec.heading},
        spec.say?.length && spec.score ? h('strong',{},spec.score) : null,
        spec.lead ? h('p',{class:'result-lead'},spec.lead) : null,
        rewards, notes.map(text=>h('p',{},text)),
        spec.sources?.length ? h('details',{},h('summary',{},'Where this comes from'),
          h('ul',{},spec.sources.map(text=>h('li',{},text)))) : null);
      w.talk({
        title: spec.heading, speaker: spec.speaker || null, lines, report, debrief: spec.debrief,
        actions: (spec.actions || []).map(a => ({
          label: sceneLabel(a), primary: a.kind === 'primary',
          returnToMap: a.to.startsWith('/lesson/') || a.to.startsWith('/post/'), run: () => sceneGo(a.to),
        })),
        closeLabel: 'Back to the island', onClose: w.refreshProgress,
      });
    },
    talk(o) { closePlayer(); w.talk(o); },
  };
}
const sceneLabel = a => (a.to.startsWith('/lesson/') ? `Mark on map · ${a.label}` : a.label);
// Where a finish choice leads, from inside the world: more scenes, or a mark on the map.
function sceneGo(to) {
  current.api.refreshProgress();
  const m = to.match(/^\/(lesson|post|trial|case)\/([a-z0-9-]+)$/);
  if (m?.[1] === 'lesson' || m?.[1] === 'post') return current.api.markKeeper(m[2]);
  if (to === '/entrance') return current.api.visitHall();
  if (to.startsWith('/checkpoint/')) return current.api.visitGuardian();
  if (m?.[1] === 'trial') return trial(m[2]);
  if (m?.[1] === 'case') return runCase(m[2]);
  if (to === '/review') return review();
  if (to === '/pool') return go('/pool');
}
// Started from something on the island.
function playInWorld(kind, arg, setter) {
  if (kind === 'lesson') return openLesson(arg);
  if (kind === 'review') return review({ setter });
  if (kind === 'checkpoint') return checkpoint(arg.track, arg.unit);
  if (kind === 'trial') return trial(arg);
  if (kind === 'case') return runCase(arg);
}

// A finish screen on the page.
function pageEnd(spec) {
  setCurrent(null);
  screen('finish',
    spec.pose ? mascot(spec.pose, 'finish-mascot') : null,
    h('h1', {}, spec.heading),
    spec.title ? h('p', { class: 'finish-title' }, spec.title) : null,
    spec.speaker?.kind === 'guardian' && spec.say?.length ? h('p', {}, spec.speaker.name + ' · “' + spec.say.join(' ') + '”') : null,
    spec.score ? h('p', { class: 'finish-score' }, spec.score) : null,
    spec.lead ? h('p', {}, spec.lead) : null,
    spec.battle || null,
    ...(spec.notes || []).filter(Boolean).map(n => h('p', { class: 'muted' }, n)),
    spec.sources?.length ? h('div', { class: 'finish-sources' }, h('h2', {}, 'Where this comes from'), h('ul', {}, spec.sources.map(x => h('li', {}, x)))) : null,
    spec.debrief,
    h('div', { class: 'finish-actions' }, (spec.actions || []).map(a => button(a.label, () => go(a.to), a.kind || 'ghost'))));
  app.querySelector('.btn.primary')?.focus();
}

// ---- the world: the island you walk around ---------------------------------------
function chooseTraveller() {
  setCurrent(null);
  const option = (id, name) => {
    const b = button(name, () => { P.chooseTraveller(id); go('/'); }, 'ghost ' + id);
    b.prepend(h('span', { 'aria-hidden': 'true' }));
    return b;
  };
  screen('traveller-picker', h('h1', {}, 'Octopi — The Sea of Unwritten Things'),
    h('p', {}, 'Sounder, you arrive with a letter in your own hand.'),
    h('blockquote',{},letter),h('p', {}, 'Who will carry the lantern?'),
    h('div', {}, option('male','Male'), option('female','Female')),
    h('p', {}, 'You can change your appearance at camp.'));
}
// Direct shortcuts return to the island. Links from the pause menu reopen
// the desk over the same walking scene, even after changing companions.
let parked=null, returnFromPage=null;
const deskPages=new Set(['/journal','/pool','/camp','/reference']);
function parkWorld(reopenDesk){
  current.api.suspend();
  parked={world:current,node:app.firstElementChild,reopenDesk,scrollY:window.scrollY};
  current=surface=null;
  expose();
}
function fromDesk(path){
  if(path==='/review')return review();
  parkWorld(true);
  go(path);
}
function retireParked(){
  returnFromPage={...parked.world.api.returnPose(),scrollY:parked.scrollY};
  parked.world.destroy();
  parked=null;
}
function world() {
  if(parked){
    const old=parked, pos=old.world.api.pos(), saved=P.worldPos();
    if(worldDay===P.today() && old.world.api.island===saved?.island && pos.x===saved.x && pos.y===saved.y){
      parked=null;
      clear(app).append(old.node);
      setCurrent(old.world);
      current.api.resume(old.reopenDesk);
      window.scrollTo(0,old.scrollY);
      return;
    }
    retireParked();
  }
  if (!TEST && !P.traveller()) return chooseTraveller();
  const returnPose=current?.api?.returnPose() ?? returnFromPage;
  returnFromPage=null;
  setCurrent(null);
  P.settle();
  worldDay = P.today();
  window.scrollTo(0, 0);
  setCurrent(mountWorld(app, { go, fromDesk, play: playInWorld, returnPose, available, nextLesson, eligible: canRedo, titleOf: lessonTitle, rerender: () => render() }));
}

const nextLesson = island => allLessons().find(l => (!island || l.track === island) && available.has(l.id) && !P.isDone(l.id) && !P.lessonGate(l.id)) || null;
// A lesson that can be opened now: written, and not behind an unpassed guardian.
const canOpen = id => available.has(id) && !P.lessonGate(id);

// The screen shown instead of anything behind an unpassed guardian.
function lockedScreen(gate, what) {
  setCurrent(null);
  const t = localTrack(findTrack(gate.track));
  const {ready} = P.guardianProgress(t.id,gate.unit);
  screen('intro',
    button('← Back', () => go('/'), 'ghost'),
    h('h1', {}, 'The way is barred'),
    h('p', {}, `${what} lies beyond the gate guardian of ${stories[gate.track].names[gate.unit]}. Score ${Math.round(P.PASS * 100)}% or more on that district's checkpoint, then solve the final riddle.`),
    !ready && h('p', {}, P.guardianInstructions(t.id,gate.unit)),
    h('div', { class: 'intro-actions' }, ready ? button(`Face the guardian of ${stories[gate.track].names[gate.unit]}`, () => go(`/checkpoint/${t.id}/${gate.unit}`), 'primary') : button('Return to the island', () => go('/world'), 'primary')));
  app.querySelector('.btn.primary')?.focus();
}

// ---- game layer --------------------------------------------------------------
// What the player needs from the game: the header badge, who sets each riddle
// and what they say (the framing line and their reaction to an answer, in
// their own voice, cast.js), and the party to ask. `district` fixes the place
// named in checkpoint lines. A mob can close a mixed review, but its name
// and portrait would give away the subject of individual questions.
const localKeeper = id => keeperSpeaker(id, current?.api?.island);
function gameFor(mode, { district = '', framed = true, island, unit, setter = null } = {}) {
  // A mixed review must not reveal the subject of its next question.
  badge = mode === 'review' ? null : UI.makeBadge(island);
  const subject = it => typeOfLesson(findLesson(it.lesson.sourceId || it.lesson.id));
  const portrait = c => UI.portrait(c, 'portrait-small');
  // A paid reply still belongs to this attempt if the scientist has since
  // returned to Camp. Rebuild it from the original question and scientist.
  const reply = (id, it, spend = false) => {
    const c = companionById(id);
    if (!c || !P.maxCharges(id)) return null;
    const st = it.lesson.steps[it.index];
    const hint = hintFor(c, st, it.ctx, subject(it), `${it.lesson.id}#${stepKey(st, it.index)}`, mode);
    if (!hint || (spend && !P.spendHint(id))) return null;
    return {
      companion: { ...c, left: P.chargesLeft(id), portrait: portrait(c) },
      hint,
    };
  };
  let said = 0;
  const speaker = it => {
    if (mode === 'review') return creatureSpeaker(`${it.key || it.lesson.id}`);
    if (setter) return setter;
    if (mode === 'checkpoint') return guardianSpeaker(island, unit, district);
    if (!framed) return null;
    return localKeeper(it.lesson.id);
  };
  return {
    mode, subject, aside: badge?.el,
    speaker,
    frame: it => {
      if (!framed) return '';
      const st = it.lesson.steps[it.index], sp = speaker(it), seed = `${mode}#${it.lesson.id}#${stepKey(st, it.index)}`;
      if (st.kind === 'read' && !surface) return '';
      const text = sp?.kind === 'keeper' ? keeperCue(sp.voice, st, seed)
        : sp?.voice?.frame ? line(sp.voice, 'frame', seed)
        : storyFrame({ mode, island: current?.api?.island, lessonId: it.lesson.id, stepId: stepKey(st, it.index), phase: st.phase, kind: st.kind, district: district || stories[sp?.island || island]?.house || '' });
      return text ? { text, speaker: sp } : '';
    },
    react: (it, kind) => {
      const sp = speaker(it);
      if (!sp?.voice || kind === null || kind === undefined || (kind !== true && kind !== false)) return '';
      said += 1;
      return line(sp.voice, kind ? 'right' : 'wrong', `${it.lesson.id}#${it.index}#${said}`);
    },
    party: () => UI.partyList(),
    portrait,
    restoreHint: reply,
    ask: (id, it) => P.gameView().party.includes(id) ? reply(id, it, true) : null,
  };
}

function onGameEvent(ev) {
  UI.addToTally(tally, ev);
  if (ev.type !== 'strike') return;
  if (ev.ink>0) audio.reward();
  badge?.update(ev);
  if (current?.api?.island === ev.island) current.api.refreshObjectives();
  if (ev.assist && activePlayer()) activePlayer().attach(UI.attackNode(ev));
}
const battleLine = sum => UI.battleLine(tally, { go, sum });
const lessonTitle = id => commission(id).title;
const canRedo = id => canOpen(id) && P.isDone(id);

// The mascot: three stacked masks (outline, body, eye whites) cut from one
// sprite and filled with theme colours. See tools/mascot-split.sh.
const mascot = (pose, cls = '') => h('span', { class: `mascot ${cls}`.trim(), 'aria-hidden': 'true', style: { '--img': `url(/octopi/game/img/mascot/${pose}.png)` } }, h('i', {}), h('i', {}), h('i', {}));

function screen(cls, ...children) {
  clear(app).append(h('div', { class: cls }, children));
  window.scrollTo(0, 0);
}

// ---- a lesson ----------------------------------------------------------------
function sourceText(s) {
  if (s.book) return `${BOOKS[s.book] || s.book}${s.chapter ? `, chapter ${s.chapter}` : ''}${s.section ? `, section ${s.section}` : ''}`;
  if (s.note) return `Your notes: ${s.note}`;
  return s.text || '';
}

async function openLesson(id) {
  if (findLesson(id) && P.lessonGate(id)) return lockedScreen(P.lessonGate(id), lessonTitle(id));
  const meta = findLesson(id);
  if (!meta || !available.has(id)) return go('/');
  tally = UI.newTally();
  const stillHere = loading('Unsealing the record…');
  let loaded;
  try { loaded = await loadLesson(meta.track, id); }
  catch (err) {
    if (!stillHere()) return;
    window.__octopi.errors.push(`load ${id}: ${err.message}`);
    if (surface) return surface.talk({ title: meta.title, lines: [{ text: `This commission could not be loaded: ${err.message}`, narr: true }] });
    screen('home', h('p', {}, `This commission could not be loaded: ${err.message}`), button(guardianReturn() ? 'Return to the riddle' : 'Back to the island', leaveSession));
    return;
  }
  if (!stillHere()) return;
  const {ctx}=loaded;
  const lesson=present(loaded.lesson,current?.api?.island);
  lesson.inquiry = assignment(meta.id, current?.api?.island || meta.track, P.isDone);
  const resumeAt = TEST ? 0 : P.lessonState(id).step || 0;
  if (surface) return keeperIntro(meta, lesson, ctx, resumeAt);
  if (TEST && !params.has('intro')) return playLesson(meta, lesson, ctx, { startAt: 0, skip: new Set() });
  if (resumeAt > 0) return playLesson(meta, lesson, ctx, { startAt: resumeAt, skip: fastPath(lesson) });
  intro(meta, lesson, ctx);
}

// Strong on the prerequisites: the supported practice steps add little (expertise reversal), so skip them.
function fastPath(lesson) {
  const skip = new Set();
  const strength = P.prereqStrength(lesson.prereqs || []);
  if (strength !== null && strength >= FAST_PATH) lesson.steps.forEach((s, i) => { if (canSkipPractice(lesson.track, s)) skip.add(i); });
  return skip;
}

function intro(meta, lesson, ctx) {
  const track = findTrack(meta.track);
  const skip = fastPath(lesson);
  const warm = TEST ? [] : P.dueReviews(WARMUP, { trackOf, exclude: meta.id });
  const prereqs = (lesson.prereqs || []).map(findLesson).filter(Boolean);
  const open = prereqs.filter(p => !P.isDone(p.id));
  const n = lesson.steps.length - skip.size;
  const st = P.lessonStatus(meta.id);
  const start = withWarmup => (withWarmup && warm.length ? warmup(warm, () => playLesson(meta, lesson, ctx, { startAt: 0, skip })) : playLesson(meta, lesson, ctx, { startAt: 0, skip }));
  const phases = PHASES.filter(ph => lesson.steps.some(s => s.phase === ph));
  screen('intro',
    button(guardianReturn() ? '← Return to the riddle' : '← Island', leaveSession, 'ghost small'),
    mascot('read', 'intro-mascot'),
    h('p', { class: 'eyebrow' }, `${ISLANDS[track.id].name} · ${stories[track.id].names[Number(meta.unitKey.split('/')[1])]}`),
    h('h1', {}, lesson.title),
    h('p', {class:'case-brief'}, h('b', {}, lesson.inquiry.title), lesson.inquiry.question),
    lesson.question ? h('p', { class: 'intro-question', html: renderInline(lesson.question) }) : null,
    h('p', { class: 'intro-summary' }, h('span', { class: 'label' }, 'You’ll learn to '), h('span', { html: renderInline(lesson.summary.replace(/^[A-Z]/, c => c.toLowerCase())) })),
    phases.length ? h('ol', { class: 'intro-phases', 'aria-label': 'How the commission runs' }, phases.map(ph => h('li', {}, PHASE_LABEL[ph]))) : null,
    h('p', { class: 'intro-meta muted' }, `About ${lesson.minutes || meta.minutes} minutes, ${n} steps.${st.status !== 'new' && st.status !== 'started' ? ` You have ${STATUS_WORD[st.status]} this commission.` : ''}`),
    skip.size ? h('p', { class: 'note' }, `You’ve already shown you know the basics. We’ll skip ${plural(skip.size, 'guided practice step')}.`) : null,
    P.isDone(meta.id) ? h('p', { class: 'note' }, 'This record is already filed. Repeat commissions earn no extra credit.') : null,
    prereqs.length ? h('div', { class: 'intro-prereqs' }, h('h2', {}, 'Builds on'),
      h('ul', {}, prereqs.map(p => h('li', {}, h('a', { href: `#/lesson/${p.id}` }, lessonTitle(p.id)), h('span', { class: 'muted' }, P.isDone(p.id) ? ` ${STATUS_WORD[P.lessonStatus(p.id).status]}` : ' not finished yet')))),
      open.length ? h('p', { class: 'note' }, 'You can start now or finish the earlier work first.') : null) : null,
    h('div', { class: 'intro-actions' },
      button(warm.length ? `Start with ${plural(warm.length, 'warm-up question')}` : 'Start', () => start(true), 'primary'),
      warm.length ? button('Skip the warm-up', () => start(false), 'ghost') : null,
      P.isDone(meta.id) && Bank.hasBank(meta.id) ? button(`Trial · ${plural(Bank.bankSize(meta.id), 'problem')}`, () => go('/trial/' + meta.id), 'ghost') : null),
    warm.length ? h('p', { class: 'muted small' }, 'The optional warm-up helps you remember earlier commissions.') : null);
  app.querySelector('.btn.primary')?.focus();
}

// The lesson's opening in the world: its keeper greets the traveller in their
// own voice and puts the lesson's question; the choices start it.
function keeperIntro(meta, lesson, ctx, resumeAt) {
  const sp = localKeeper(meta.id), v = sp.voice, done = P.isDone(meta.id);
  const skip = resumeAt > 0 || TEST ? (TEST ? new Set() : fastPath(lesson)) : fastPath(lesson);
  const warm = TEST || resumeAt > 0 ? [] : P.dueReviews(WARMUP, { trackOf, exclude: meta.id });
  const prereqs = (lesson.prereqs || []).map(findLesson).filter(Boolean);
  const open = prereqs.filter(p => !P.isDone(p.id));
  const st = P.lessonStatus(meta.id);
  const vars = { title: lesson.title };
  const greet = line(v, done ? 'greetDone' : resumeAt > 0 || st.status === 'started' ? 'greetAgain' : 'greetFirst', `${meta.id}#${P.today()}`, vars);
  const island = lesson.inquiry.id.split('/')[0];
  const remote = isStation(meta.id, island);
  const context = resumeAt > 0 ? null : saltKeeper(meta.id,P.progress().game,done) || campaignKeeper(meta.id,island,done);
  const start = withWarmup => {
    const begin = () => playLesson(meta, lesson, ctx, { startAt: resumeAt > 0 ? resumeAt : 0, skip });
    if (withWarmup && warm.length) warmup(warm, begin); else begin();
  };
  const lines = [
    remote ? {text:'A pen scratches across the unmanned desk. A reply arrives in the hand of '+sp.name+'.',narr:true} : null,
    remote || !context ? greet : null,
    context,
    {text: lesson.inquiry.title + ' · ' + lesson.inquiry.question, narr:true},
    resumeAt > 0 ? null : lesson.question ? { text: `${line(v, 'intro', meta.id)} ${lesson.question}`, inline: true } : null,
    open.length ? { text: `This commission builds on ${open.map(p => `“${lessonTitle(p.id)}”`).join(' and ')}, which you have not finished. You can still go ahead.`, narr: true } : null,
    skip.size && resumeAt === 0 ? { text: `You’ve already shown you know the basics. We’ll skip ${plural(skip.size, 'guided practice step')}.`, narr: true } : null,
    done ? { text: 'This record is already filed. Repeat commissions earn no extra credit.', narr: true } : null,
    warm.length ? { text: `You can warm up with ${plural(warm.length, 'riddle')} from earlier commissions.`, narr: true } : null,
    { text: `About ${lesson.minutes || meta.minutes} minutes, ${plural(lesson.steps.length - skip.size, 'step')}.`, narr: true },
  ];
  surface.talk({
    title: lesson.title, speaker: sp, lines,
    actions: [
      { label: resumeAt > 0 ? 'Carry on' : warm.length ? `Start with ${plural(warm.length, 'warm-up riddle')}` : 'Start', primary: true, run: () => start(true) },
      warm.length ? { label: 'Skip the warm-up', run: () => start(false) } : null,
      current?.api?.fieldAction(meta.id),
      done && Bank.hasBank(meta.id) ? { label: `Trial · ${plural(Bank.bankSize(meta.id), 'problem')}`, run: () => trial(meta.id) } : null,
    ].filter(Boolean),
    closeLabel: 'Not now',
    farewell: line(v, 'farewell', `${meta.id}#bye`),
  });
}

function warmup(keys, then) {
  runMixed({ title: 'Warm-up', keys, finishLabel: 'Start the commission', onDone: then, game: gameFor('review', { setter: surface ? creatureSpeaker('warm-up') : null }) });
}

function playLesson(meta, lesson, ctx, { startAt, skip }) {
  const { included, run, startAt: cursor } = P.beginCommission(lesson, skip);
  const items = included.map(index => ({ lesson, ctx, index }));
  const pos = Math.max(0, included.indexOf(cursor));
  startPlayer({
    title: lesson.title, lesson, items, startAt: pos, run,
    onAttempt: (key, trace) => P.saveAttempt(meta.id, key, trace),
    onExit: leaveSession,
    onStep: i => { if (!TEST) P.saveResume(meta.id, i); },
    onFlag: (l, s, note) => P.flagStep(l, s, note),
    onAnswer: r => P.lessonAnswer(meta.id, r),
    onComplete: results => finished(meta, lesson, results, ctx),
    game: { ...gameFor('lesson', { island: meta.track }), instrument: lesson.inquiry },
  });
}

function finished(meta, lesson, results, ctx) {
  const sum = P.completeLesson(meta.id, results);
  if (!sum) return openLesson(meta.id);
  if (!sum.game.repeat) audio.cue('seal',{delay:.18});
  const file = assignment(meta.id, current?.api?.island || meta.track, P.isDone);
  const [island,unit] = file.id.split('/');
  const plan = current?.api?.directions();
  const next = plan ? plan.forDoor[0] || plan.forGuardian[0] || plan.study : nextLesson(island);
  const entrance = plan?.entrance;
  const post = plan?.tubes.includes(plan.next) ? plan.next : null;
  const back = guardianReturn();
  const nextUnit = plan?.readyGuardian?.unit ?? Number(unit);
  const district = stories[island].names[nextUnit];
  const checkpoint = island+'/'+nextUnit;
  const ready = plan ? plan.readyGuardian : !(P.checkpointState(checkpoint)?.best >= P.PASS)
    && P.guardianProgress(island,nextUnit).ready && P.unitBarrier(findTrack(island), nextUnit)<0;
  const lead = post ? 'Solve one field riddle at '+post.title+'.'
    : !ready ? null : P.pendingCheckpoint(checkpoint)
    ? 'Return to the guardian at '+district+' for the final riddle. Your checkpoint score is saved.'
    : 'The guardian at '+district+' is ready. Score '+Math.round(P.PASS*100)+'% on the checkpoint, then solve the final riddle.';
  const optional = ready || entrance || back || (plan && next === plan.study);
  const practised = sum.score < P.LEARNED_SCORE;
  const offer = surface && UI.poolOffer(P.gameView());
  const sure = results.filter(r => r.graded && r.confidence === 'certain');
  const sureRight = sure.filter(P.independent).length;
  const sp = localKeeper(meta.id);
  endScreen({
    pose: practised ? 'think' : 'cheer', lead,
    heading: 'Commission complete', title: lesson.title,
    debrief: campaignDebrief(meta.id,island,{lesson,ctx}) || pilotDebrief(meta.id,ctx) || saltDebrief(meta.id),
    score: sum.graded ? `${sum.right} of ${sum.graded} questions right unaided on the first try.` : null,
    speaker: sp,
    say: [sum.game.repeat ? 'Your best score is on file. Repeating the commission leaves your scheduled reviews in place.'
      : line(sp.voice, practised ? 'finishPractised' : 'finishLearned', meta.id, { right: sum.right, of: sum.graded }),
      isStation(meta.id,island) ? line(sp.voice, 'farewell', meta.id) : null],
    battle: battleLine(sum.game),
    notes: [
      saltKeeper(meta.id,P.progress().game,true) || campaignKeeper(meta.id,island,true) || commission(meta.id).outcome,
      `${file.title} · ${file.found} of ${file.total} records filed in the Journal.`,
      practised && !sum.game.repeat
        ? 'Practised. Missed and assisted questions return in review.'
        : surface ? null : 'Spaced review tracks retention. Try an investigation to practise choosing a method independently.',
      sum.queued ? `${plural(sum.queued, 'question')} queued for review, the first ${sum.firstReview === 1 ? 'tomorrow' : 'in '+sum.firstReview+' days'}.` : null,
      sure.length ? `When you said you were certain, you were right ${sureRight} of ${sure.length} times.` : null,
    ],
    sources: (lesson.sources || []).map(sourceText).filter(Boolean),
    actions: [
      surface ? null : { label: 'Back to the island', to: '/', kind: 'ghost' },
      back ? { label:'Return to the riddle', to:back, kind:'primary' } : null,
      entrance ? { label:'Boss door · '+entrance.title, to:'/entrance', kind:'primary' } : null,
      ready && !back ? { label:'Next guardian · '+district, to:'/checkpoint/'+checkpoint, kind:entrance ? 'ghost' : 'primary' } : null,
      post ? { label:'Mark on map · '+post.title, to:'/post/'+post.id, kind:'primary' } : null,
      next && !post ? { label: (optional ? 'Optional study' : 'Next commission')+' · '+lessonTitle(next.id), to: `/lesson/${next.id}`, kind: optional ? 'ghost' : 'primary' } : null,
      offer ? { label: offer, to: '/pool', kind: 'ghost' } : null,
      cases[meta.id] ? { label: 'Investigate · ' + caseTitle(meta.id), to: '/case/' + meta.id, kind: 'ghost' } : null,
      Bank.hasBank(meta.id) ? { label: `Trial · ${plural(Bank.bankSize(meta.id), 'problem')}`, to: '/trial/' + meta.id, kind: 'ghost' } : null,
    ].filter(Boolean),
  });
}

// ---- mixed sessions: review, warm-up, checkpoint -------------------------------
function itemFor(key) {
  const [id, sid] = P.splitKey(key);
  return { key, load: async () => {
    const meta = findLesson(id);
    if (!meta || !available.has(id)) throw new Error('gone');
    const { lesson, ctx } = await loadLesson(meta.track, id);
    const index = stepIndex(lesson, sid);
    if (index < 0) { P.dropReview(key); throw new Error('step gone'); }
    return { lesson:present(lesson,meta.track,true), ctx, index };
  } };
}

function runMixed({ title, keys, items = keys.map(itemFor), checkpointKey, finishLabel = 'Finish', record = (r, it) => P.recordReview(it.key, r), onDone, game = gameFor('review') }) {
  const marks = P.assessmentRun(checkpointKey ? 'checkpoint/'+checkpointKey : 'review', Boolean(checkpointKey));
  startPlayer({
    run: marks.run, onAttempt: marks.onAttempt,
    title, items, mixed: true, finishLabel, game,
    onExit: leaveSession,
    onFlag: P.flagStep,
    onAnswer: (r, it) => { marks.answer(it.key,r); record(r, it); },
    onComplete: results => {
      if (checkpointKey && results.length === keys.length) marks.finish();
      onDone(results);
    },
  });
}

// speaker and say: who closes the session in the world, and what they say
function sessionDone(heading, results, extra, { speaker = null, say = null, score = P.reviewSummary(results) } = {}) {
  const due = P.dueCount();
  endScreen({
    pose: 'look', heading, speaker, score,
    say: say ? [say] : null,
    battle: results ? battleLine() : null,
    notes: [extra],
    actions: [
      surface ? null : { label: 'Back to the island', to: '/', kind: due ? 'ghost' : 'primary' },
      due ? { label: `${plural(due, 'more question')} due`, to: '/review', kind: 'primary' } : null,
    ].filter(Boolean),
  });
}

function review({ setter = null } = {}) {
  const keys = P.dueReviews(REVIEW_SIZE, { trackOf });
  if (!keys.length) return surface ? surface.talk({ lines: [{ text: 'Nothing is due for review today.', narr: true }] }) : go('/');
  tally = UI.newTally();
  runMixed({
    title: 'Review', keys, game: gameFor('review', { setter }),
    onDone: results => sessionDone('Review done', results, 'You’ll see missed questions again tomorrow. Correct answers come back later.', setter?.voice ? { speaker: setter, say: line(setter.voice, 'done', results.length) } : {}),
  });
}

// ---- trials: extra problems for a finished lesson, outside spaced review ----------
async function trial(id) {
  const meta = findLesson(id);
  if (meta && P.lessonGate(id)) return lockedScreen(P.lessonGate(id), `The trial of ${lessonTitle(id)}`);
  if (!meta || !available.has(id) || !P.isDone(id) || !Bank.hasBank(id)) return go(meta ? `/lesson/${id}` : '/');
  const stillHere = loading('Loading trial…');
  const bank = await Bank.loadBank(id).catch(() => null);
  if (!stillHere()) return;
  if (!bank) {
    const text = 'The trial problems could not be opened. Your trial record is unchanged.';
    const retry = () => trial(id);
    if (surface) return surface.talk({
      title: 'Trial interrupted', lines: [{ text, narr: true }],
      actions: [{ label: 'Retry trial', run: retry, primary: true }], closeLabel: 'Back to the island',
    });
    screen('home', h('p', { role: 'alert' }, text), button('Retry trial', retry, 'primary'),
      button('Back to the island', () => go('/')));
    app.querySelector('button').focus();
    return;
  }
  const order = Bank.trialOrder(bank.problems, P.trialState(id));
  const steps = order.map(p => Bank.instantiate(p, P.trialSeed(id, p.id)));
  const lesson = { id, title: lessonTitle(id), misconceptions: bank.misconceptions || {}, steps };
  tally = UI.newTally();
  const marks = P.assessmentRun('trial/'+id);
  const before = Bank.settledCount(bank.problems, P.trialState(id));
  startPlayer({
    run: marks.run, onAttempt: marks.onAttempt,
    title: `Trial · ${lessonTitle(id)}`, mixed: true, finishLabel: 'Finish',
    items: steps.map((st, index) => ({ key: `${id}#${st.id}`, lesson, ctx: {}, index })),
    game: gameFor('trial', { district: stories[meta.track].house, island: meta.track }),
    onExit: leaveSession,
    onFlag: (l, index, note) => P.flagStep(l, `trial:${steps[index]?.id}`, note),
    onAnswer: (r, it) => { marks.answer(it.key,r); P.trialAnswer(id, steps[it.index].id, r); },
    onComplete: results => {
      const after = Bank.settledCount(bank.problems, P.trialState(id)), n = bank.problems.length;
      sessionDone('Trial done', results, after >= n
        ? (before < n ? 'Trial passed: every problem right first time on two different days.' : 'Trial already passed. Each problem still pays once a day.')
        : `${after} of ${n} problems settled. A problem settles when you get it right first time on two different days; the numbers change each time.`,
      { speaker: localKeeper(id), say: line(localKeeper(id).voice, 'farewell', `${id}#trial`) });
    },
  });
}

function completedRecords(t,u) {
  return unitEntries(t,u).filter(l => l && available.has(l.id) && P.isDone(l.id));
}

async function checkpoint(trackId, i) {
  const t = localTrack(findTrack(trackId)), u = t?.units[Number(i)];
  if (!u) return go('/');
  const bar = P.unitBarrier(t, Number(i));
  if (bar >= 0) return lockedScreen({ track: t.id, unit: bar, title: t.units[bar].title }, `The checkpoint of ${u.title}`);
  const key = unitKey(t, Number(i));
  const returnToIsland = () => surface ? surface.refresh() : go('/world');
  const nextUnit = t.units[Number(i) + 1];
  const wasOpen = nextUnit && P.unitBarrier(t, Number(i) + 1) < 0;
  const wasPassed = P.checkpointState(key)?.best >= P.PASS;
  const gsp = guardianSpeaker(t.id, Number(i), u.title);
  // A deferred final stores totals only. Give it the same discovery and
  // directions without replaying marks or showing a previous battle tally.
  function summary({ right, total }, results) {
    const passed = P.checkpointState(key)?.best >= P.PASS;
    const opened = nextUnit && !wasOpen && P.unitBarrier(t, Number(i) + 1) < 0;
    const investigations = P.investigations(), island = investigations.find(c => c.id === t.id);
    sessionDone('Checkpoint done', results, [
      passed ? stories[t.id].clues[i] : null,
      passed && !nextUnit ? island.lead : null,
      !wasPassed && island.complete && !P.memories().sunrise ? lanternMemory(investigations.filter(c => c.complete).length) : null,
      opened ? `The guardian of ${u.title} steps aside. ${nextUnit.title} is open.` : null,
      !passed ? `Try the guardian again. You need ${Math.ceil(P.PASS*total)} of ${total} right unaided on the first try (${Math.round(P.PASS*100)}% or more), then the final riddle.` : null,
      results && right < total ? 'For each missed or assisted answer, you’ll review the keeper’s original question tomorrow.' : null,
      !nextUnit && investigations.every(c=>c.complete) && !P.memories().sunrise
        ? 'Open the Journal and sail to the Forgotten Observatory.' : null,
    ].filter(Boolean).join(' '), {
      speaker: gsp, say: line(gsp.voice, right / total >= P.PASS ? 'passed' : 'failed', key),
      score: `${right} of ${total} questions right unaided on the first try.`,
    });
  }
  function finalRiddle(results) {
    if (surface) surface.wait(); else setCurrent(null);
    const done = action => () => { surface?.closeRiddle(); action(); };
    const score = P.pendingCheckpoint(key);
    const invite=key==='foundations/0' && P.gameView(t.id).position>=2 && !P.quests().harbour?.stance;
    duel('Guardian of ' + u.title + ' · ' + score.right + '/' + score.total, guardians[t.id][Number(i)],
      done(() => summary(score, results)), done(returnToIsland), () => {
        const count=()=>P.investigations().filter(c=>c.complete).length;
        const before=count();
        P.finishCheckpoint(key);
        if (!wasPassed && nextUnit && !wasOpen && P.unitBarrier(t,Number(i)+1)<0)
          audio.cue('unlock',{delay:.8,volume:.56});
        if (!P.memories().sunrise) audio.discovery(before,count(),1.1);
      }, gsp, invite?deskInvitation:null, guardianNote(t.id,i,P.quests()));
  }
  if (!P.guardianProgress(t.id,i).ready) {
    const text = P.guardianInstructions(t.id,i);
    if (surface) return surface.talk({title:'The guardian waits',lines:[{text,narr:true}]});
    setCurrent(null);
    return screen('intro', h('h1', {}, 'The guardian waits'), h('p', {}, text), button('Return to the island', () => go('/world'), 'primary'));
  }
  if (P.pendingCheckpoint(key)) return finalRiddle();
  const done = completedRecords(t,u);
  const stillHere = loading('Loading checkpoint…');
  const unavailable = () => {
    if (!stillHere()) return;
    const text = 'A checkpoint record could not be opened. The guardian has left the score unchanged. Try again when the record is available.';
    if (surface) return surface.talk({ title: 'Checkpoint interrupted', lines: [{text,narr:true}] });
    screen('home', h('p', {}, text), button('Retry checkpoint', () => checkpoint(trackId,i)), button('Back to the island', () => go('/')));
  };
  if (!done.length) return unavailable();
  const pools = [];
  const sources = new Map();
  for (const l of done) {
    try {
      const source = await loadLesson(l.track, l.id);
      if (!stillHere()) return;
      const transfer = [], practice = [];
      source.lesson.steps.forEach((s, j) => {
        if (s.phase === 'transfer' || (s.phase === 'practice' && !s.support)) {
          if (REVIEWABLE.has(s.kind) && s.kind !== 'recall') {
            const id = P.keyOf(l.id, stepKey(s, j));
            sources.set(id, { source, slot: transfer.length + practice.length });
            (s.phase === 'transfer' ? transfer : practice).push(id);
          }
        }
      });
      pools.push({ transfer, practice });
    } catch { return unavailable(); }
  }
  const run = P.checkpointState(key)?.runs || 0;
  const rng = new RNG(`${key}#${run}`);
  const shuffled = rng.shuffle(pools).map(p => [...rng.shuffle(p.transfer), ...rng.shuffle(p.practice)]);
  const sample = [];
  while (sample.length < CHECKPOINT_SIZE && shuffled.some(p => p.length)) for (const p of shuffled) if (p.length && sample.length < CHECKPOINT_SIZE) sample.push(p.shift());
  const keys = P.checkpointKeys(key, rng.shuffle(sample), [...sources.keys()]);
  if (!keys) return unavailable();
  // Prepare the entire paper before accepting a mark. A missing variant
  // must never shorten the checkpoint or fall back to a keeper's answer.
  const items = [], used = new Set();
  try {
    for (const id of keys) {
      const { source, slot } = sources.get(id);
      items.push(guardianItem(key, run, id, source, slot, used));
    }
  } catch (error) {
    console.error(error);
    return unavailable();
  }
  tally = UI.newTally();
  runMixed({
    title: 'Checkpoint · Target '+Math.ceil(P.PASS*keys.length)+' of '+keys.length+' right unaided on the first try', checkpointKey:key, keys, items,
    game: gameFor('checkpoint', { district: u.title, island: t.id, unit: Number(i) }),
    // A checkpoint only ever pulls a missed question forward; it never postpones one.
    record: (r, it) => (P.independent(r) ? P.checkpointAnswer(it.key, r) : P.recordReview(it.key, r)),
    onDone: results => {
      if (results.length !== keys.length) return unavailable();
      const right = results.filter(P.independent).length;
      if (right >= P.PASS * results.length && results.length && !(P.checkpointState(key)?.best >= P.PASS)) {
        P.bankCheckpoint(key, right, results.length);
        return finalRiddle(results);
      }
      P.recordCheckpoint(key, right, results.length);
      summary({ right, total: results.length }, results);
    },
  });
}

function reference() {
  setCurrent(null);
  const search = h('input', { type: 'search', class: 'recall', placeholder: 'Search by subject or track', 'aria-label': 'Search the Scholar’s Index' });
  const list = h('div', { class: 'units' });
  const completed = allLessons().filter(l => P.isDone(l.id) && available.has(l.id));
  function filter() {
    clear(list);
    for (const meta of completed) {
      const track = findTrack(meta.track).title;
      if (!(track + ' ' + meta.title).toLowerCase().includes(search.value.trim().toLowerCase())) continue;
      const body = h('div', { class: 'prose' });
      const card = h('details', { class: 'unit' }, h('summary', {}, meta.title), body);
      card.addEventListener('toggle', async () => {
        if (!card.open || body.childNodes.length) return;
        body.textContent = 'Loading…';
        try {
          const { lesson, ctx } = await loadLesson(meta.track, meta.id);
          body.innerHTML = renderMd(val(lesson.steps.at(-1).body, ctx));
          body.append(...(lesson.sources||[]).map(sourceText).filter(Boolean).map(s=>h('p',{class:'source'},s)),button('Revisit the keeper', () => go('/lesson/' + meta.id), 'ghost'));
        } catch { body.textContent = 'Unable to load this summary.'; }
      });
      list.append(card);
    }
    if (!list.childNodes.length) list.append(h('p', {}, 'No matching completed records.'));
  }
  search.addEventListener('input', filter);
  screen('intro', button('← Island', () => go('/'), 'ghost'), h('h1', {}, 'Scholar’s Index'), search, list);
  filter();
  search.focus();
}

function runCase(id) {
  if (findLesson(id) && P.lessonGate(id)) return lockedScreen(P.lessonGate(id), `The investigation ${caseTitle(id)}`);
  const lesson = fieldCase(investigation(id, P.caseState(id).runs),id);
  const ctx = { caseNotes: {} };
  const marks = P.assessmentRun(lesson.id,true);
  tally = UI.newTally();
  startPlayer({
    run: marks.run, onAttempt: marks.onAttempt,
    onAnswer: r => marks.answer(r.id,r),
    title: lesson.title, mixed: true, game: gameFor('lesson', { island:P.islandOf(id), framed: false, setter:localKeeper(id==='tutoring'?'f01-randomness':id) }),
    onFlag: (_, index, note) => P.flagStep(id, index, note),
    items: lesson.steps.map((_, index) => ({ lesson, ctx, index })),
    onExit: leaveSession,
    onComplete: results => {
      const c = P.recordCase(id, results.map(r=>marks.run.results[r.id] || r));
      marks.finish();
      endScreen({
        heading: lesson.title,
        score: c.independent ? 'Calculated unaided on the first try' : 'Completed with help or retries',
        battle: battleLine(),
        notes: [
          c.delayed ? 'You have also solved a later version unaided.' : 'A follow-up version will be highlighted on ' + c.due + '.',
          'Your report self-assessment · ' + ({ got: 'Got it', partly: 'Partly', missed: 'Missed it' })[c.rating],
          'Only the calculation was graded. Your writing stays private and is discarded.',
        ],
        actions: [
          surface ? null : { label: 'Back to the island', to: '/', kind: 'ghost' },
          id === 'tutoring' || surface ? null : { label: 'Revisit the commission', to: '/lesson/' + id, kind: 'ghost' },
          { label: 'Try another version', to: '/case/' + id, kind: 'primary' },
        ].filter(Boolean),
      });
    },
  });
}

// ---- the Tide Pool and camp -------------------------------------------------------
function pool() {
  setCurrent(null);
  screen('intro game-screen tide-pool', UI.poolScreen({ go }));
}

function camp() {
  setCurrent(null);
  screen('intro game-screen', UI.campScreen({ go }), button('Change traveller', chooseTraveller, 'ghost'));
}

// ---- the field journal: what has been found and tried on the islands --------------
// A record of exploring, not of learning: it shows no totals and no
// percentages, and nothing here changes a lesson, mastery or review.
function journal() {
  setCurrent(null);
  const j = P.journalView();
  const sections = ISLAND_ORDER.map(id => {
    const map = islandMap(id), seen = new Set(j.seen[id] || []);
    if (!seen.size) return h('section', {}, h('h2', {}, ISLANDS[id].name), h('p', { class: 'journal-blank' }, 'Not yet visited. The dock in any harbour sails there.'));
    const rooms = map.rooms.filter(r => seen.has(r.key)).map(r => {
      const here = map.objects.filter(o => o.room === r.index && (o.kind === 'find' || o.kind === 'site'));
      if (!here.length) return null;
      return h('div', {}, h('h3', {}, r.title), here.map(o => {
        if (o.kind === 'site') {
          const st = siteById(o.id), f = j.field[o.id];
          if (!st) return null;
          return f?.runs
            ? h('div', { class: 'journal-entry journal-field' }, h('h4', {}, `Fieldwork · ${st.title}`),
              h('p', {}, `Tried ${f.runs === 1 ? 'once' : `${f.runs} times`}, last on ${f.last}. It is the idea behind “${lessonTitle(st.lesson)}”.${f.applied ? '' : P.isDone(st.lesson) ? ' There is one more question waiting at the site.' : ''}`))
            : h('p', { class: 'journal-blank' }, 'An instrument stands here, not yet tried.');
        }
        const e = findEntry(o.id);
        if (!e) return null;
        return j.found[o.id]
          ? h('div', { class: 'journal-entry' }, h('h4', {}, e.title), e.text.map(t => h('p', {}, t)), h('p', { class: 'source' }, e.source))
          : h('p', { class: 'journal-blank' }, 'Something was left here, not yet found.');
      }));
    }).filter(Boolean);
    const unseen = map.rooms.some(r => !seen.has(r.key));
    return h('section', {}, h('h2', {}, ISLANDS[id].name), h('p', { class: 'muted' }, ISLANDS[id].blurb), rooms,
      unseen ? h('p', { class: 'journal-blank' }, 'Parts of this island are still unvisited.') : null);
  });
  screen('journal',
    button('← Back to the island', () => go('/'), 'ghost small'),
    h('h1', {}, 'Field journal'),seaBook(go),
    allLessons().some(l => available.has(l.id) && P.isDone(l.id))
      ? button('Scholar’s Index · Search completed records', () => go('/reference'), 'ghost small') : null,
    h('h2',{},'Field Notes'),h('p',{},'Historical sources and field experiments'),
    sections);
}

async function render() {

  const r = route();
  if (r!=='/observatory' && r!=='/' && r!=='/world') {
    const island=P.worldPos()?.island || 'foundations';
    if (!parked && !current?.api?.interior?.()) audio.scene(island);
    if (r==='/journal' && window.__octopi.route!==r) audio.cue('journal');
  }
  if (current?.api && deskPages.has(r) && !session && !current.api.dialogOpen()) parkWorld(false);
  if (parked && !deskPages.has(r) && r!=='/' && r!=='/world') retireParked();
  window.__octopi.route = r;
  window.__octopi.ready = false;
  // a page route while the island is on screen: leave the island for the page
  if (current?.api && !(r === '/world' || r === '/')) setCurrent(null);
  const m = r.match(/^\/lesson\/([a-z0-9-]+)$/), tr = r.match(/^\/trial\/([a-z0-9-]+)$/), c = r.match(/^\/checkpoint\/([a-z]+)\/(\d+)$/);
  try {
    if (r.startsWith('/case/') && Object.hasOwn(cases, r.slice(6))) runCase(r.slice(6));
    else if (m) await openLesson(m[1]);
    else if (tr) await trial(tr[1]);
    else if (c) await checkpoint(c[1], c[2]);
    else if (r === '/review') review();
    else if (r === '/reference') reference();
    else if (r === '/pool') pool();
    else if (r === '/camp') camp();
    else if (r === '/journal') {
      journal();
      if(location.hash.endsWith('&quests')) document.getElementById('side-stories')?.scrollIntoView();
      if(location.hash.endsWith('&morning')) {
        const post = app.querySelector('.morning-post');
        if (post) {
          post.open = true;
          post.querySelector('summary')?.focus({preventScroll:true});
          post.scrollIntoView();
        }
      }
    }
    else if (r === '/observatory') {setCurrent(null);observatory(app,go);}
    else if (r === '/world' || r === '/') world();
    else {
      history.replaceState(null, '', '#/world');
      window.__octopi.route = '/world';
      world();
    }
    if (activePlayer()) await activePlayer().ready;
    else if (current?.ready) await current.ready;
  } catch (err) {
    window.__octopi.errors.push(String(err?.stack || err));
    console.error(err);
  }
  window.__octopi.ready = true;
}

async function boot() {
  if (browserSaves) applyPalette(FALLBACK_PALETTE);
  else await initTheme();
  const slot = params.get('slot');
  if (browserSaves && slot !== null && !/^[123]$/.test(slot)) return location.replace(location.pathname);
  if (!TEST && !location.hash && slot === null) {
    loadSettings();
    return titleScreen(app, startVoyage);
  }
  return startVoyage(slot);
}

async function startVoyage(slot) {
  loadSettings();
  const warning = h('div', { class: 'save-warning', role: 'alert', hidden: true });
  document.body.append(warning);
  const loaded = await P.initProgress({ slot: slot ?? '1', ephemeral: TEST, onSaveError(message) {
    if (warning.textContent === message) return;
    warning.textContent = message;
    warning.hidden = !message;
  } });
  if (!loaded) {
    clear(app);
    app.append(button('Retry loading progress', () => location.reload(), 'primary'));
    return;
  }
  window.addEventListener('pagehide', () => P.flushProgress(false,true));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) P.flushProgress(false,true);
  });
  // The test tools play every lesson on an empty file: no guardians unless asked for.
  if (TEST && !params.has('locks')) P.setGates(false);
  if (TEST && params.has('all')) available = new Set(allLessons().map(l => l.id));
  else {
    try {
      const response = await fetch('/octopi/content/available.json');
      if (!response.ok) throw new Error('Course list unavailable');
      const ids = await response.json();
      if (!Array.isArray(ids)) throw new Error('Invalid course list');
      available = new Set(ids);
      // Developer previews can use a partial course. A live voyage needs
      // the complete list so that missing items never shrink a checkpoint.
      if (!TEST && allLessons().some(l => !available.has(l.id))) throw new Error('Incomplete course list');
    } catch {
      screen('home', h('p', {role:'alert'}, 'The full commission list could not be loaded. Your voyage is on file.'),
        button('Retry loading commissions', () => location.reload(), 'primary'));
      app.querySelector('button').focus();
      return;
    }
  }
  await Bank.loadIndex();
  if (!TEST) {
    await P.requeue(async id => {
      const meta = findLesson(id);
      if (!meta) return null;
      if (!available.has(id)) return undefined;
      const { lesson } = await loadLesson(meta.track, id);
      return lesson.steps.map((s, i) => (REVIEWABLE.has(s.kind) ? stepKey(s, i) : null)).filter(Boolean);
    });
  }
  if (!TEST && slot !== null && P.traveller()) await P.saveNow();
  P.onGame(onGameEvent);
  P.settle();
  // Coming back to an open window on a new day: judge the days and redraw the world.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && ['/', '/world'].includes(route()) && P.today() !== worldDay) render();
  });
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape' && !e.defaultPrevented && deskPages.has(route()) && !document.querySelector('dialog[open]')){
      e.preventDefault();go('/');
    }
  });
  window.addEventListener('hashchange', render);
  await render();
}
boot();
