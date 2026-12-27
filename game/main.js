// Octopi, the game: the island world, the Atlas (the course map), lesson
// intro, warm-up, lesson player, review sessions, unit checkpoints and trials.
// The game's own copy of app/main.js; lessons, engine and widgets are shared
// with the app and imported from it unchanged.

import { h, clear, button } from '../app/runtime/dom.js';
import { renderInline, renderMd } from '../app/runtime/md.js';
import { initTheme } from '../app/runtime/theme.js';
import * as P from './runtime/progress.js';
import { loadLesson } from '../app/runtime/lessons.js';
import { Player } from './runtime/player.js';
import { val, REVIEWABLE, PHASES, PHASE_LABEL, stepKey, stepIndex } from '../app/runtime/steps.js';
import { cases, investigation } from '../content/investigations.js';
import { RNG } from '../engine/rng.js';
import { tracks, allLessons, findLesson, findTrack, unitEntries, unitKey, pathOrder, BOOKS } from '../content/course.js';
import * as UI from './lib/ui.js';
import { frame as storyFrame } from './lib/story.js';
import { hintFor } from './lib/hints.js';
import { byId as companionById } from './lib/companions.js';
import { typeOfLesson } from './lib/types.js';
import * as Bank from './lib/problems.js';
import { mountWorld } from './lib/world.js';

const app = document.getElementById('app');
const params = new URLSearchParams(location.search);
const TEST = params.has('test');
const WARMUP = 3, REVIEW_SIZE = 10, CHECKPOINT_SIZE = 8, FAST_PATH = 0.9;
let available = new Set();
let current = null;
let tally = UI.newTally();      // the game's tally for the session on screen
let badge = null;               // the monster badge in the session header
let homeDay = '';               // the date the home page was last drawn

window.__octopi = { errors: [], ready: false, view: null, route: '', player: null };
window.addEventListener('error', e => window.__octopi.errors.push(String(e.message || e.error)));
window.addEventListener('unhandledrejection', e => window.__octopi.errors.push(String(e.reason?.message || e.reason)));

const route = () => (location.hash.replace(/^#/, '').split('&')[0] || '/').replace(/palette=.*$/, '') || '/';
const go = path => { if (location.hash === `#${path}`) render(); else location.hash = path; };
const trackOf = id => findLesson(id)?.track || '';
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const STATUS_WORD = { new: '', started: 'started', practised: 'practised', learned: 'learned', mastered: 'retained' };

function setCurrent(c) {
  current?.destroy?.();
  current = c;
  window.__octopi.player = c instanceof Player ? c : null;
  window.__octopi.view = c instanceof Player ? () => c.view : null;
  window.__octopi.world = c?.api || null;
}

// ---- the world: the island you walk around ---------------------------------------
function world() {
  setCurrent(null);
  P.settle();
  homeDay = P.today();
  clear(app);
  window.scrollTo(0, 0);
  setCurrent(mountWorld(app, { go, available, nextLesson, eligible: canRedo, titleOf: lessonTitle, rerender: () => render() }));
}

const nextLesson = () => pathOrder().find(l => available.has(l.id) && !P.isDone(l.id) && !P.lessonGate(l.id)) || null;
// A lesson that can be opened now: written, and not behind an unpassed guardian.
const canOpen = id => available.has(id) && !P.lessonGate(id);

// The screen shown instead of anything behind an unpassed guardian.
function lockedScreen(gate, what) {
  setCurrent(null);
  const t = findTrack(gate.track);
  screen('intro',
    button('← Back', () => go('/'), 'ghost'),
    h('h1', {}, 'The way is barred'),
    h('p', {}, `${what} lies beyond the gate guardian of ${gate.title}. Score ${Math.round(P.PASS * 100)}% or more on that district's checkpoint to pass.`),
    h('div', { class: 'intro-actions' }, button(`Face the guardian of ${gate.title}`, () => go(`/checkpoint/${t.id}/${gate.unit}`), 'primary')));
  app.querySelector('.btn.primary')?.focus();
}

// ---- game layer --------------------------------------------------------------
// What the player needs from the game: the header badge, a story line per step,
// and the party to ask. `district` fixes the place named in checkpoint lines.
function gameFor(mode, { district = '', framed = true, island } = {}) {
  badge = UI.makeBadge(island);
  return {
    aside: badge.el,
    frame: it => {
      if (!framed) return '';
      const st = it.lesson.steps[it.index];
      return storyFrame({ mode, lessonId: it.lesson.id, stepId: stepKey(st, it.index), phase: st.phase, kind: st.kind, district: district || findLesson(it.lesson.id)?.unit || '' });
    },
    party: () => UI.partyList(),
    portrait: c => UI.portrait(c, 'portrait-small'),
    ask: (id, it) => {
      const c = companionById(id);
      if (!c || !P.spendHint(id)) return null;
      const st = it.lesson.steps[it.index];
      return hintFor(c, st, it.ctx, typeOfLesson(findLesson(it.lesson.id)), `${it.lesson.id}#${stepKey(st, it.index)}`);
    },
  };
}

function onGameEvent(ev) {
  UI.addToTally(tally, ev);
  if (ev.type !== 'strike') return;
  badge?.update(ev);
  if (ev.assist && current instanceof Player) current.attach(UI.attackNode(ev));
}
const battleLine = sum => UI.battleLine(tally, { go, sum });
const lessonTitle = id => findLesson(id)?.title || id;
const canRedo = id => canOpen(id) && P.isDone(id);

// The mascot: three stacked masks (outline, body, eye whites) cut from one
// sprite and filled with theme colours. See tools/mascot-split.sh.
const mascot = (pose, cls = '') => h('span', { class: `mascot ${cls}`.trim(), 'aria-hidden': 'true', style: { '--img': `url(/octopi/game/img/mascot/${pose}.png)` } }, h('i', {}), h('i', {}), h('i', {}));

function screen(cls, ...children) {
  clear(app).append(h('div', { class: cls }, children));
  window.scrollTo(0, 0);
}

// ---- course map ------------------------------------------------------------
function ring(status, due) {
  const mark = { new: '', started: '', practised: '·', learned: '✓', mastered: '★' }[status];
  return h('span', { class: `ring ring-${status}${due ? ' ring-due' : ''}`, 'aria-hidden': 'true' }, mark);
}

function lessonRow(l, next) {
  const gate = P.lessonGate(l.id);
  const ok = available.has(l.id) && !gate;
  const st = P.lessonStatus(l.id);
  const isNext = next && next.id === l.id;
  const meta = gate ? `locked · ${gate.title} guardian` : !ok ? 'soon' : st.due ? `${plural(st.due, 'review')} due` : STATUS_WORD[st.status] || `${l.minutes} min`;
  return h('li', {}, h('button', {
    class: `lesson-link status-${st.status}${isNext ? ' next' : ''}${st.due ? ' due' : ''}${gate ? ' locked' : ''}`, type: 'button', disabled: !ok,
    title: gate ? `Pass the checkpoint of ${gate.title} at ${Math.round(P.PASS * 100)}% to open this` : ok ? '' : 'Not written yet', onClick: () => go(`/lesson/${l.id}`),
  },
    ring(st.status, st.due),
    h('span', { class: 'lesson-link-title' }, l.title, l.linked ? h('span', { class: 'linked', title: 'Taught once; this unit shares the lesson' }, `in ${findTrack(l.track).short}`) : null),
    h('span', { class: 'lesson-link-meta' }, meta, trialMark(l.id))));
}

// The trial mark: every bank problem right first time on two different days.
function trialMark(id) {
  if (!Bank.hasBank(id) || !P.isDone(id)) return null;
  const n = Bank.bankSize(id), st = P.trialState(id);
  const k = Object.values(st).filter(Bank.settled).length;
  if (k >= n) return h('span', { class: 'trial-mark done', title: 'Trial passed: every bank problem right on two days' }, ' · ⚔\uFE0E trial passed');
  return k ? h('span', { class: 'trial-mark', title: 'Bank problems settled so far' }, ` · ⚔\uFE0E trial ${k} of ${n}`) : null;
}

function home() {
  setCurrent(null);
  P.settle();
  homeDay = P.today();
  const all = allLessons();
  const stats = all.map(l => P.lessonStatus(l.id).status);
  const learned = stats.filter(s => s === 'learned' || s === 'mastered').length;
  const mastered = stats.filter(s => s === 'mastered').length;
  const due = P.dueCount();
  const next = nextLesson();

  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const head = h('header', { class: 'home-head' },
    h('span', { class: 'hero-art' }, mascot('wave')),
    h('div', { class: 'brand' }, h('h1', {}, 'Octopi'), h('p', { class: 'muted' }, 'Statistics, causal inference and the mathematics under them, one small step at a time.')),
    h('dl', { class: 'stats' },
      h('div', { class: 'stat' }, h('dt', {}, 'Learned'), h('dd', {}, h('b', {}, String(learned)), ` of ${all.length}`)),
      h('div', { class: 'stat' }, h('dt', {}, 'Retained'), h('dd', {}, h('b', {}, String(mastered))))));
  const battle = UI.battlePanel({ go, eligible: canRedo, titleOf: lessonTitle, rerender: () => render(), island: next?.track });

  const cards = h('div', { class: 'cards' });
  if (next) {
    const resume = P.lessonState(next.id).step > 0;
    cards.append(h('button', { class: 'card card-next', type: 'button', onClick: () => go(`/lesson/${next.id}`) },
      h('span', { class: 'card-tag' }, resume ? 'Pick up where you left off' : learned ? 'Next lesson' : 'Start here'),
      h('span', { class: 'card-title' }, next.title),
      h('span', { class: 'card-sub' }, `${findTrack(next.track).title} · about ${next.minutes} min`)));
  }
  cards.append(h('button', { class: 'card card-review', type: 'button', disabled: due === 0, onClick: () => go('/review') },
    due ? mascot('think', 'card-mascot') : null,
    h('span', { class: 'card-tag' }, 'Review'),
    h('span', { class: 'card-title' }, due ? `${plural(due, 'question')} due` : 'Nothing due today'),
    h('span', { class: 'card-sub' }, due ? 'Mixed questions from earlier lessons. Meant to feel harder than the lesson did: that effort is what makes it stick.' : 'Questions from finished lessons come back here at growing gaps: 1, 3, 7, 16, 35 and 90 days.')));

  const counts = t => {
    const own = all.filter(l => l.track === t.id);
    const nL = own.filter(l => ['learned', 'mastered'].includes(P.lessonStatus(l.id).status)).length;
    const nM = own.filter(l => P.lessonStatus(l.id).status === 'mastered').length;
    return { n: own.length, nL, nM };
  };
  const meter = c => h('div', { class: 'meter', role: 'img', 'aria-label': `${c.nL} of ${c.n} learned, ${c.nM} retained` },
    h('span', { class: 'meter-mastered', style: { width: `${(100 * c.nM) / c.n}%` } }),
    h('span', { class: 'meter-learned', style: { width: `${(100 * (c.nL - c.nM)) / c.n}%` } }));

  // One track is open at a time: the page stays short, and the choice is kept for the session.
  let openId = sessionStorage.getItem('octopi-track');
  if (!tracks.some(t => t.id === openId)) openId = next ? next.track : tracks[0].id;
  const detail = h('section', { class: 'track', 'aria-live': 'off' });
  const grid = h('div', { class: 'track-grid' });

  const unitBlock = (t, u, i) => {
    const entries = unitEntries(t, u).filter(Boolean);
    const list = h('ol', { class: 'unit-lessons' }, entries.map(l => lessonRow(l, next)));
    const done = entries.filter(l => P.isDone(l.id)).length;
    const learnedHere = entries.filter(l => ['learned', 'mastered'].includes(P.lessonStatus(l.id).status)).length;
    const cp = P.checkpointState(unitKey(t, i));
    const bar = P.unitBarrier(t, i), pass = Math.round(P.PASS * 100);
    const passed = cp && cp.best >= P.PASS;
    const cpMeta = bar >= 0 ? 'locked' : cp ? (passed ? `passed · best ${Math.round(100 * cp.best)}%` : `best ${Math.round(100 * cp.best)}% · pass at ${pass}%`) : done < 2 ? 'after 2 lessons' : 'ready';
    list.append(h('li', {}, h('button', {
      class: `lesson-link checkpoint${cp ? ' taken' : ''}`, type: 'button', disabled: done < 2 || bar >= 0,
      title: done < 2 ? 'Opens after two lessons of this unit' : `Mixed questions from across this unit. ${pass}% or more opens the next unit.`, onClick: () => go(`/checkpoint/${t.id}/${i}`),
    }, h('span', { class: 'ring ring-checkpoint', 'aria-hidden': 'true' }, '◆'), h('span', { class: 'lesson-link-title' }, i + 1 < t.units.length ? 'Gate guardian: checkpoint' : 'Checkpoint: mixed questions'),
    h('span', { class: 'lesson-link-meta' }, cpMeta))));
    const hasNext = next && entries.some(l => l.id === next.id);
    const finished = learnedHere === entries.length && entries.length > 0;
    // Finished units fold away; everything else stays open.
    const barred = P.unitBarrier(t, i);
    return h('details', { class: `unit${hasNext ? ' unit-current' : ''}${barred >= 0 ? ' unit-locked' : ''}`, open: barred < 0 && (!finished || hasNext) },
      h('summary', {}, h('span', { class: 'unit-step', 'aria-hidden': 'true' }, String(i + 1)), h('h3', {}, u.title),
        h('span', { class: 'unit-count' }, barred >= 0 ? `locked · pass the ${t.units[barred].title} guardian` : finished ? 'all learned ✓' : `${learnedHere} of ${entries.length} learned`)),
      list);
  };

  const showTrack = (id, scroll) => {
    openId = id;
    sessionStorage.setItem('octopi-track', id);
    const t = tracks.find(x => x.id === id), c = counts(t);
    for (const b of grid.children) b.setAttribute('aria-pressed', String(b.dataset.track === id));
    clear(detail).append(
      h('div', { class: 'track-head' }, h('h2', {}, t.title), h('span', { class: 'track-count' }, `${c.nL} of ${c.n} learned${c.nM ? `, ${c.nM} retained` : ''}`)),
      h('p', { class: 'muted track-blurb' }, t.blurb),
      h('div', { class: 'units' }, t.units.map((u, i) => unitBlock(t, u, i))),
      h('p', { class: 'map-legend muted' },
        ring('new'), 'new ', ring('started'), 'started ', ring('practised'), 'practised (under 80% first time) ', ring('learned'), 'learned ', ring('mastered'), 'retained through spaced review'));
    if (scroll) detail.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
  };

  for (const t of tracks) {
    const c = counts(t);
    grid.append(h('button', { class: `track-card track-${t.id}`, type: 'button', 'data-track': t.id, 'aria-pressed': 'false', onClick: () => showTrack(t.id, true) },
      h('span', { class: 'track-art' }, h('span', { class: `art art-${t.id}`, 'aria-hidden': 'true' })),
      h('span', { class: 'track-card-body' },
        h('span', { class: 'track-card-title' }, t.title),
        h('span', { class: 'track-card-blurb' }, t.blurb),
        meter(c),
        h('span', { class: 'track-card-count' }, `${c.nL} of ${c.n} lessons learned`))));
  }
  showTrack(openId, false);

  const completed = all.filter(l => P.isDone(l.id) && available.has(l.id));
  const options = Object.keys(cases);
  const unseen = options.filter(id => !P.caseState(id).runs);
  const revisit = options.filter(id => P.caseState(id).due && P.caseState(id).due <= P.today());
  const pool = revisit.length ? revisit : unseen.length ? unseen : options;
  screen('home', TEST ? null : button('← Back to the island', () => go('/world'), 'ghost small home-back'), head, battle, cards,
    completed.length ? button('Search completed lesson summaries', () => go('/reference'), 'ghost') : null,
    h('details', { class: 'unit case-list', open: revisit.length > 0 },
      h('summary', {}, h('h3', {}, 'Independent investigations'), h('span', { class: 'unit-count' }, revisit.length ? revisit.length + ' to revisit' : options.length + ' cases')),
      h('p', { class: 'muted' }, 'Choose a method, calculate and defend a conclusion. Each attempt uses simulated data. Only the calculation is graded.'),
      button('Choose a case for me', () => go('/case/' + pool[Math.floor(Math.random() * pool.length)]), 'primary'),
      Object.entries(cases).map(([id, title]) => {
        const c = P.caseState(id);
        const status = revisit.includes(id) ? 'revisit today' : c.delayed ? 'passed delayed check'
          : c.independent ? 'calculated unaided' : 'try again';
        return button(title + (c.runs ? ' · ' + status : ''), () => go('/case/' + id), 'ghost');
      })),
    h('h2', { class: 'home-section' }, 'Tracks'), grid, detail,
    h('footer', { class: 'home-foot muted' }, 'Keys in a lesson: Enter to check or continue, 1 to 9 to pick an option, H for a hint, A to ask a companion, Esc to return here.'));
}

// ---- a lesson ----------------------------------------------------------------
function sourceText(s) {
  if (s.book) return `${BOOKS[s.book] || s.book}${s.chapter ? `, chapter ${s.chapter}` : ''}${s.section ? `, section ${s.section}` : ''}`;
  if (s.note) return `Your notes: ${s.note}`;
  return s.text || '';
}

async function openLesson(id) {
  if (findLesson(id) && P.lessonGate(id)) return lockedScreen(P.lessonGate(id), findLesson(id).title);
  const meta = findLesson(id);
  if (!meta || !available.has(id)) return go('/');
  setCurrent(null);
  tally = UI.newTally();
  screen('boot', 'Loading lesson…');
  let loaded;
  try { loaded = await loadLesson(meta.track, id); }
  catch (err) {
    window.__octopi.errors.push(`load ${id}: ${err.message}`);
    screen('home', h('p', {}, `This lesson could not be loaded: ${err.message}`), button('Back to the course', () => go('/')));
    return;
  }
  const { lesson, ctx } = loaded;
  const resumeAt = TEST ? 0 : P.lessonState(id).step || 0;
  if (TEST && !params.has('intro')) return playLesson(meta, lesson, ctx, { startAt: 0, skip: new Set() });
  if (resumeAt > 0) return playLesson(meta, lesson, ctx, { startAt: resumeAt, skip: fastPath(lesson) });
  intro(meta, lesson, ctx);
}

// Strong on the prerequisites: the supported practice steps add little (expertise reversal), so skip them.
function fastPath(lesson) {
  const strength = P.prereqStrength(lesson.prereqs || []);
  const skip = new Set();
  if (strength !== null && strength >= FAST_PATH) lesson.steps.forEach((s, i) => { if (s.support) skip.add(i); });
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
    h('button', { class: 'btn ghost small', type: 'button', onClick: () => go('/') }, '← Course'),
    mascot('read', 'intro-mascot'),
    h('p', { class: 'eyebrow' }, `${track.title} · ${meta.unit}`),
    h('h1', {}, lesson.title),
    lesson.question ? h('p', { class: 'intro-question', html: renderInline(lesson.question) }) : null,
    h('p', { class: 'intro-summary' }, h('span', { class: 'label' }, 'After this you can '), h('span', { html: renderInline(lesson.summary.replace(/^[A-Z]/, c => c.toLowerCase())) })),
    phases.length ? h('ol', { class: 'intro-phases', 'aria-label': 'How the lesson runs' }, phases.map(ph => h('li', {}, PHASE_LABEL[ph]))) : null,
    h('p', { class: 'intro-meta muted' }, `About ${lesson.minutes || meta.minutes} minutes, ${n} steps.${st.status !== 'new' && st.status !== 'started' ? ` You have ${STATUS_WORD[st.status]} this lesson.` : ''}`),
    skip.size ? h('p', { class: 'note' }, `You were strong on the prerequisites, so ${plural(skip.size, 'supported practice step')} will be skipped.`) : null,
    P.isDone(meta.id) ? h('p', { class: 'note' }, P.gameView().curse?.options.includes(meta.id)
      ? 'Finishing this lesson again lifts the curse. A repeat run deals no damage.'
      : 'A repeat run of a finished lesson deals no damage to the monster. Its questions in review still do.') : null,
    prereqs.length ? h('div', { class: 'intro-prereqs' }, h('h2', {}, 'Builds on'),
      h('ul', {}, prereqs.map(p => h('li', {}, h('a', { href: `#/lesson/${p.id}` }, p.title), h('span', { class: 'muted' }, P.isDone(p.id) ? ` ${STATUS_WORD[P.lessonStatus(p.id).status]}` : ' not finished yet')))),
      open.length ? h('p', { class: 'note' }, `This lesson uses ${open.length === 1 ? 'an idea' : 'ideas'} from ${open.length === 1 ? 'a lesson' : 'lessons'} you have not finished. You can still go ahead.`) : null) : null,
    h('div', { class: 'intro-actions' },
      button(warm.length ? `Start with ${plural(warm.length, 'warm-up question')}` : 'Start', () => start(true), 'primary'),
      warm.length ? button('Skip the warm-up', () => start(false), 'ghost') : null,
      P.isDone(meta.id) && Bank.hasBank(meta.id) ? button(`Trial · ${plural(Bank.bankSize(meta.id), 'problem')}`, () => go('/trial/' + meta.id), 'ghost') : null),
    warm.length ? h('p', { class: 'muted small' }, 'The warm-up asks about earlier lessons. Recalling them now is what keeps them.') : null);
  app.querySelector('.btn.primary')?.focus();
}

function warmup(keys, then) {
  runMixed({ title: 'Warm-up', keys, finishLabel: 'Start the lesson', onDone: then });
}

function playLesson(meta, lesson, ctx, { startAt, skip }) {
  const items = lesson.steps.map((_, i) => ({ lesson, ctx, index: i })).filter(it => !skip.has(it.index));
  const pos = Math.max(0, items.findIndex(it => it.index >= startAt));
  setCurrent(new Player(app, {
    title: lesson.title, lesson, items, startAt: pos,
    onExit: () => go('/'),
    onStep: i => { if (!TEST) P.saveResume(meta.id, i); },
    onFlag: (l, s, note) => P.flagStep(l, s, note),
    onAnswer: r => P.lessonAnswer(meta.id, r),
    onComplete: results => finished(meta, lesson, results),
    game: gameFor('lesson', { island: meta.track }),
  }));
}

function finished(meta, lesson, results) {
  const sum = P.completeLesson(meta.id, results);
  setCurrent(null);
  const next = nextLesson();
  const st = P.lessonStatus(meta.id);
  const sure = results.filter(r => r.graded && r.confidence === 'certain');
  const sureRight = sure.filter(r => r.firstTry).length;
  const sources = (lesson.sources || []).map(sourceText).filter(Boolean);
  screen('finish',
    mascot(st.status === 'practised' ? 'think' : 'cheer', 'finish-mascot'),
    h('h1', {}, 'Lesson complete'),
    h('p', { class: 'finish-title' }, lesson.title),
    sum.graded ? h('p', { class: 'finish-score' }, `${sum.right} of ${sum.graded} questions right on the first try.`) : null,
    battleLine(sum.game),
    h('p', { class: 'muted' }, st.status === 'practised'
      ? 'Under 80% first time, so this counts as practised, not yet learned. The questions come back tomorrow; a second run in a few days will settle it.'
      : 'Spaced review tracks retention. Try an investigation to practise choosing a method independently.'),
    sum.queued ? h('p', { class: 'muted' }, `${plural(sum.queued, 'question')} queued for review, the first ${sum.right === sum.graded ? 'in three days' : 'tomorrow'}.`) : null,
    sure.length ? h('p', { class: 'muted' }, `When you said you were certain, you were right ${sureRight} of ${sure.length} times.`) : null,
    sources.length ? h('div', { class: 'finish-sources' }, h('h2', {}, 'Where this comes from'), h('ul', {}, sources.map(s => h('li', {}, s)))) : null,
    h('div', { class: 'finish-actions' },
      button('Back to the course', () => go('/'), 'ghost'),
      cases[meta.id] ? button('Investigate · ' + cases[meta.id], () => go('/case/' + meta.id), 'primary') : null,
      Bank.hasBank(meta.id) ? button(`Trial · ${plural(Bank.bankSize(meta.id), 'problem')}`, () => go('/trial/' + meta.id), 'ghost') : null,
      next ? button(`Next: ${next.title}`, () => go(`/lesson/${next.id}`), 'primary') : null));
  app.querySelector('.btn.primary')?.focus();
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
    return { lesson, ctx, index };
  } };
}

function runMixed({ title, keys, finishLabel = 'Finish', record = (r, it) => P.recordReview(it.key, r), onDone, game = gameFor('review') }) {
  setCurrent(new Player(app, {
    title, items: keys.map(itemFor), mixed: true, finishLabel, game,
    onExit: () => go('/'),
    onFlag: (l, s, note) => P.flagStep(l, s, note),
    onAnswer: (r, it) => record(r, it),
    onComplete: results => onDone(results),
  }));
}

function sessionDone(heading, results, extra) {
  setCurrent(null);
  const right = results.filter(r => r.firstTry).length;
  const due = P.dueCount();
  screen('finish',
    mascot('look', 'finish-mascot'),
    h('h1', {}, heading),
    h('p', { class: 'finish-score' }, `${right} of ${results.length} right on the first try.`),
    battleLine(),
    extra ? h('p', { class: 'muted' }, extra) : null,
    h('div', { class: 'finish-actions' },
      button('Back to the course', () => go('/'), due ? 'ghost' : 'primary'),
      due ? button(`${plural(due, 'more question')} due`, () => go('/review'), 'primary') : null));
  app.querySelector('.btn.primary')?.focus();
}

function review() {
  const keys = P.dueReviews(REVIEW_SIZE, { trackOf });
  if (!keys.length) return go('/');
  tally = UI.newTally();
  runMixed({ title: 'Review', keys, onDone: results => sessionDone('Review done', results, 'Right answers move to a longer gap. Misses come back tomorrow.') });
}

// ---- trials: extra problems for a finished lesson, outside spaced review ----------
async function trial(id) {
  const meta = findLesson(id);
  if (meta && P.lessonGate(id)) return lockedScreen(P.lessonGate(id), `The trial of ${meta.title}`);
  if (!meta || !available.has(id) || !P.isDone(id) || !Bank.hasBank(id)) return go(meta ? `/lesson/${id}` : '/');
  setCurrent(null);
  screen('boot', 'Loading trial…');
  const bank = await Bank.loadBank(id);
  const order = Bank.trialOrder(bank.problems, P.trialState(id));
  const steps = order.map(p => Bank.instantiate(p, P.trialSeed(id, p.id)));
  const lesson = { id, title: meta.title, misconceptions: bank.misconceptions || {}, steps };
  tally = UI.newTally();
  const before = Bank.settledCount(bank.problems, P.trialState(id));
  setCurrent(new Player(app, {
    title: `Trial · ${meta.title}`, mixed: true, finishLabel: 'Finish',
    items: steps.map((st, index) => ({ key: `${id}#${st.id}`, lesson, ctx: {}, index })),
    game: gameFor('trial', { district: meta.unit, island: meta.track }),
    onExit: () => go('/'),
    onFlag: (l, index, note) => P.flagStep(l, `trial:${steps[index]?.id}`, note),
    onAnswer: (r, it) => P.trialAnswer(id, steps[it.index].id, r),
    onComplete: results => {
      const after = Bank.settledCount(bank.problems, P.trialState(id)), n = bank.problems.length;
      sessionDone('Trial done', results, after >= n
        ? (before < n ? 'Trial passed: every problem right first time on two different days.' : 'Trial already passed. Each problem still pays once a day.')
        : `${after} of ${n} problems settled. A problem settles when you get it right first time on two different days; the numbers change each time.`);
    },
  }));
}

async function checkpoint(trackId, i) {
  const t = findTrack(trackId), u = t?.units[Number(i)];
  if (!u) return go('/');
  const bar = P.unitBarrier(t, Number(i));
  if (bar >= 0) return lockedScreen({ track: t.id, unit: bar, title: t.units[bar].title }, `The checkpoint of ${u.title}`);
  setCurrent(null);
  screen('boot', 'Loading checkpoint…');
  const done = unitEntries(t, u).filter(l => l && available.has(l.id) && P.isDone(l.id));
  const pools = [];
  for (const l of done) {
    try {
      const { lesson } = await loadLesson(l.track, l.id);
      const transfer = [], practice = [];
      lesson.steps.forEach((s, j) => {
        if (s.phase === 'transfer' || (s.phase === 'practice' && !s.support)) {
          if (REVIEWABLE.has(s.kind) && s.kind !== 'recall')
            (s.phase === 'transfer' ? transfer : practice).push(P.keyOf(l.id, stepKey(s, j)));
        }
      });
      pools.push({ transfer, practice });
    } catch {}
  }
  const key = unitKey(t, Number(i));
  const rng = new RNG(`${key}#${P.checkpointState(key)?.runs || 0}`);
  const shuffled = rng.shuffle(pools).map(p => [...rng.shuffle(p.transfer), ...rng.shuffle(p.practice)]);
  const keys = [];
  while (keys.length < CHECKPOINT_SIZE && shuffled.some(p => p.length)) for (const p of shuffled) if (p.length && keys.length < CHECKPOINT_SIZE) keys.push(p.shift());
  if (!keys.length) return go('/');
  tally = UI.newTally();
  runMixed({
    title: 'Checkpoint · choose your approach', keys: rng.shuffle(keys),
    game: gameFor('checkpoint', { district: u.title, island: t.id }),
    // A checkpoint only ever pulls a missed question forward; it never postpones one.
    record: (r, it) => (r.firstTry ? P.checkpointAnswer(it.key, r) : P.recordReview(it.key, r)),
    onDone: results => {
      const wasOpen = Number(i) + 1 < t.units.length && P.unitBarrier(t, Number(i) + 1) < 0;
      const right = results.filter(r => r.firstTry).length;
      P.recordCheckpoint(key, right, results.length);
      const nextUnit = t.units[Number(i) + 1];
      const opened = nextUnit && !wasOpen && P.unitBarrier(t, Number(i) + 1) < 0;
      const pass = Math.round(P.PASS * 100);
      sessionDone('Checkpoint done', results, [
        opened ? `The guardian of ${u.title} steps aside: ${nextUnit.title} is open.` : null,
        nextUnit && !opened && !wasOpen ? `The guardian still bars the way to ${nextUnit.title}: it takes ${pass}% or more.` : null,
        'Anything missed here comes back in review tomorrow.',
      ].filter(Boolean).join(' '));
    },
  });
}

function reference() {
  setCurrent(null);
  const search = h('input', { type: 'search', class: 'recall', placeholder: 'Search by lesson or track', 'aria-label': 'Search lesson summaries' });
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
          body.append(button('Open lesson', () => go('/lesson/' + meta.id), 'ghost'));
        } catch { body.textContent = 'Unable to load this summary.'; }
      });
      list.append(card);
    }
    if (!list.childNodes.length) list.append(h('p', {}, 'No matching completed lessons.'));
  }
  search.addEventListener('input', filter);
  screen('intro', button('← Course', () => go('/'), 'ghost'), h('h1', {}, 'Lesson summaries'), search, list);
  filter();
  search.focus();
}

function runCase(id) {
  if (findLesson(id) && P.lessonGate(id)) return lockedScreen(P.lessonGate(id), `The investigation ${cases[id]}`);
  const lesson = investigation(id, P.caseState(id).runs);
  const ctx = { caseNotes: {} };
  tally = UI.newTally();
  setCurrent(new Player(app, {
    title: 'Independent investigation', mixed: true, game: gameFor('lesson', { framed: false }),
    onFlag: (_, index, note) => P.flagStep(id, index, note),
    items: lesson.steps.map((_, index) => ({ lesson, ctx, index })),
    onExit: () => go('/'),
    onComplete: results => {
      const c = P.recordCase(id, results);
      setCurrent(null);
      screen('finish', h('h1', {}, lesson.title),
        h('p', { class: 'finish-score' }, c.independent ? 'Calculated unaided on the first try' : 'Completed with help or retries'),
        battleLine(),
        h('p', {}, c.delayed ? 'You have also solved a later version unaided.' : 'A follow-up version will be highlighted on ' + c.due + '.'),
        h('p', {}, 'Your report self-assessment · ' + ({got:'Got it', partly:'Partly', missed:'Missed it'})[c.rating]),
        h('p', { class: 'muted' }, 'Only the calculation was graded. Your writing stays private and is discarded.'),
        h('div', { class: 'finish-actions' },
          button('Course', () => go('/'), 'ghost'),
          id === 'tutoring' ? null : button('Review the lesson', () => go('/lesson/' + id), 'ghost'),
          button('Try another version', () => runCase(id), 'primary')));
    },
  }));
}

// ---- the Tide Pool and camp -------------------------------------------------------
function pool(last = null) {
  setCurrent(null);
  const children = UI.poolScreen({ go, onPull: r => pool({ r, first: P.gameView().pulls === 1 }) });
  screen('intro game-screen', children);
  if (last) app.querySelector('.pool-result')?.append(UI.pullResult(last.r, { first: last.first }));
  (app.querySelector('.pool-result .companion-card') || app.querySelector('.btn.primary:not(:disabled)'))?.scrollIntoView?.({ block: 'nearest' });
}

function camp() {
  setCurrent(null);
  screen('intro game-screen', UI.campScreen({ go, rerender: camp }));
}

async function render() {
  const r = route();
  window.__octopi.route = r;
  window.__octopi.ready = false;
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
    else if (r === '/world' || (r === '/' && !TEST)) world();
    else home();
    if (current instanceof Player) await current.ready;
  } catch (err) {
    window.__octopi.errors.push(String(err?.stack || err));
    console.error(err);
  }
  window.__octopi.ready = true;
}

async function boot() {
  await initTheme();
  await P.initProgress({ ephemeral: TEST });
  // The test tools play every lesson on an empty file: no guardians unless asked for.
  if (TEST && !params.has('locks')) P.setGates(false);
  try { available = new Set(await (await fetch('/octopi/content/available.json')).json()); } catch { available = new Set(); }
  if (TEST && params.has('all')) available = new Set(allLessons().map(l => l.id));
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
  P.onGame(onGameEvent);
  P.settle();
  // Coming back to an open window on a new day: judge the days and redraw home.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && ['/', '/atlas', '/world'].includes(route()) && P.today() !== homeDay) render();
  });
  window.addEventListener('hashchange', render);
  await render();
}
boot();
