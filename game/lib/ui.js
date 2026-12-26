// The game's screens and pieces: the monster badge in a session header, the
// battle panel on the home page, the Tide Pool, the camp, a companion's attack,
// and the lines on finish screens. Everything is drawn from theme tokens, and
// every state is said in words as well as shown.

import { h, s, button } from '../../app/runtime/dom.js';
import * as P from '../runtime/progress.js';
import { COMPANIONS, RARITIES, PAINTED, byId } from './companions.js';
import { TYPES } from './types.js';
import { TUNING } from './battle.js';
import { GACHA } from './gacha.js';
import { ISLANDS } from './story.js';

const plural = (n, word, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

// ---- pictures ------------------------------------------------------------------

// Each monster is a blob with its own number of eyes, spikes and tentacles.
const LOOK = {
  'noise-gremlin': { eyes: 2, spikes: 9, wobble: 0.22, tentacles: 0, ears: true, fill: '--s3' },
  'outlier': { eyes: 1, spikes: 0, wobble: 0.04, tentacles: 0, satellite: true, fill: '--s2' },
  'base-rate-basilisk': { eyes: 2, spikes: 5, wobble: 0.1, tentacles: 0, crest: true, fill: '--s5' },
  'forking-paths-hydra': { eyes: 2, spikes: 0, wobble: 0.08, heads: 3, fill: '--s6' },
  'overfit-kraken': { eyes: 2, spikes: 0, wobble: 0.06, tentacles: 6, fill: '--s4' },
  'confounder': { eyes: 3, spikes: 0, wobble: 0.05, tentacles: 0, arms: true, fill: '--s1' },
  'collider-golem': { eyes: 2, spikes: 4, wobble: 0.0, tentacles: 0, blocky: true, fill: '--s2' },
  'simpsons-chimera': { eyes: 2, spikes: 7, wobble: 0.12, tentacles: 2, heads: 2, fill: '--s3' },
  'commutator-imp': { eyes: 2, spikes: 0, wobble: 0.1, tentacles: 0, ears: true, fill: '--s4' },
  'singular-shade': { eyes: 2, spikes: 0, wobble: 0.03, tentacles: 0, fill: '--s5' },
  'saddle-wyvern': { eyes: 2, spikes: 5, wobble: 0.1, tentacles: 0, crest: true, fill: '--s1' },
  'dimension-leviathan': { eyes: 3, spikes: 0, wobble: 0, tentacles: 0, blocky: true, fill: '--s2' },
  'flat-prior-phantom': { eyes: 2, spikes: 0, wobble: 0.03, tentacles: 0, fill: '--s6' },
  'overdispersion-ogre': { eyes: 2, spikes: 6, wobble: 0.12, tentacles: 0, arms: true, fill: '--s3' },
  'divergence-djinn': { eyes: 2, spikes: 0, wobble: 0.15, tentacles: 2, fill: '--s5' },
  'mediator-mimic': { eyes: 2, spikes: 0, wobble: 0, tentacles: 0, blocky: true, fill: '--s4' },
};

// Monsters with a painted picture in game/img/monsters/<id>.png (three masks
// side by side, made with tools/mascot-split.sh), tinted with their LOOK colour.
// A monster added later is drawn as a blob until its file exists.
export const PAINTED_MONSTERS = new Set(Object.keys(LOOK));
export const monsterFill = id => (LOOK[id] || LOOK['noise-gremlin']).fill;

function blobPath(cx, cy, r, spikes, wobble, blocky) {
  if (blocky) return `M${cx - r},${cy - r * 0.8} h${2 * r} v${1.7 * r} h${-2 * r} z`;
  const n = 48, pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = spikes ? 1 + wobble * Math.cos(a * spikes) : 1 + wobble * Math.sin(a * 3);
    pts.push([cx + r * k * Math.cos(a), cy + r * 0.92 * k * Math.sin(a)]);
  }
  return `M${pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' L')} Z`;
}

function eyes(g, cx, cy, n, size) {
  const gap = size * 2.4;
  for (let i = 0; i < n; i++) {
    const x = cx + (i - (n - 1) / 2) * gap;
    g.append(s('circle', { cx: x, cy, r: size, style: { fill: 'var(--text-strong)' } }),
      s('circle', { cx: x + size * 0.25, cy: cy + size * 0.2, r: size * 0.48, style: { fill: 'var(--well)' } }));
  }
}

export function monsterArt(id, cls = '') {
  const L = LOOK[id] || LOOK['noise-gremlin'];
  if (PAINTED_MONSTERS.has(id)) return h('span', { class: `monster-art painted ${cls}`.trim(), 'aria-hidden': 'true', style: { '--img': `url(/octopi/game/img/monsters/${id}.png)`, '--pc': `var(${L.fill})` } }, h('i', {}), h('i', {}), h('i', {}));
  const fill = `var(${L.fill})`, edge = 'var(--line-strong)';
  const svg = s('svg', { class: `monster-art ${cls}`.trim(), viewBox: '0 0 100 100', 'aria-hidden': 'true' });
  const body = { style: { fill, stroke: edge, 'stroke-width': '1.5' } };
  if (L.tentacles) for (let i = 0; i < L.tentacles; i++) {
    const x = 50 + (i - (L.tentacles - 1) / 2) * 10;
    svg.append(s('path', { d: `M${x},66 q${i % 2 ? 7 : -7},12 0,24 q${i % 2 ? -5 : 5},5 ${i % 2 ? 4 : -4},8`, style: { fill: 'none', stroke: fill, 'stroke-width': '5', 'stroke-linecap': 'round' } }));
  }
  if (L.arms) for (const d of [-1, 1]) svg.append(s('path', { d: `M${50 + d * 26},52 q${d * 14},-14 ${d * 18},-30`, style: { fill: 'none', stroke: fill, 'stroke-width': '6', 'stroke-linecap': 'round' } }));
  if (L.heads) {
    const n = L.heads;
    for (let i = 0; i < n; i++) {
      const x = 50 + (i - (n - 1) / 2) * 26, y = 30 - (i === (n - 1) / 2 ? 6 : 0);
      svg.append(s('path', { d: `M50,58 Q${x},50 ${x},${y + 8}`, style: { fill: 'none', stroke: fill, 'stroke-width': '8', 'stroke-linecap': 'round' } }));
      const g = s('g', {});
      g.append(s('path', { d: blobPath(x, y, 11, 0, 0.05, false), ...body }));
      eyes(g, x, y - 1, 2, 2.6);
      svg.append(g);
    }
    svg.append(s('path', { d: blobPath(50, 68, 24, L.spikes, L.wobble, false), ...body }));
    return svg;
  }
  if (L.ears) for (const d of [-1, 1]) svg.append(s('path', { d: `M${50 + d * 18},32 l${d * 14},-18 l${-d * 2},22 z`, ...body }));
  if (L.crest) svg.append(s('path', { d: 'M38,26 l6,-14 l6,10 l6,-12 l6,16 z', ...body }));
  svg.append(s('path', { d: blobPath(50, 54, 30, L.spikes, L.wobble, L.blocky), ...body }));
  if (L.satellite) svg.append(s('circle', { cx: 86, cy: 20, r: 6, ...body }));
  eyes(svg, 50, 48, L.eyes, L.eyes === 1 ? 8 : 5.5);
  svg.append(s('path', { d: L.blocky ? 'M40,68 h20' : 'M40,66 q10,7 20,0', style: { fill: 'none', stroke: 'var(--well)', 'stroke-width': '2.5', 'stroke-linecap': 'round' } }));
  return svg;
}

// A portrait in a frame of the companion's rarity: the painted masks, tinted
// with the colour of the companion's riddle type, or initials until it has one.
const initials = c => c.short.split(/[\s-]+/).filter(w => /^[A-Z]/.test(w)).map(w => w[0]).join('').slice(0, 2) || c.short[0];
export function portrait(c, cls = '') {
  return h('span', { class: `portrait rarity-${c.rarity} type-${c.type} ${cls}`.trim(), 'aria-hidden': 'true' },
    PAINTED.has(c.id)
      ? h('span', { class: 'portrait-art', style: { '--img': `url(/octopi/game/img/portraits/${c.id}.png)` } }, h('i', {}), h('i', {}), h('i', {}))
      : h('span', { class: 'portrait-initials', text: initials(c) }),
    h('span', { class: 'portrait-type', text: TYPES[c.type].mark }));
}

const hpMeter = (hp, max, label) => h('div', { class: 'hp', role: 'meter', 'aria-valuemin': 0, 'aria-valuemax': max, 'aria-valuenow': hp, 'aria-label': label },
  h('span', { class: 'hp-fill', style: { width: `${(100 * hp) / max}%` } }));

const marks = (n, max, on, off) => Array.from({ length: max }, (_, i) => (i < n ? on : off)).join('');

// ---- companions as the player sees them ---------------------------------------

export function partyList() {
  const v = P.gameView();
  return v.party.map(id => {
    const c = byId(id);
    return { ...c, left: P.chargesLeft(id), max: P.maxCharges(id), typeLabel: TYPES[c.type].label, rarityLabel: RARITIES[c.rarity].label };
  }).filter(Boolean);
}

// ---- the session badge ------------------------------------------------------------

// island: whose monster to show first; each strike then shows the monster it hit.
export function makeBadge(island) {
  const art = h('span', { class: 'foe-art' });
  const name = h('span', { class: 'foe-name' });
  const meter = h('span', { class: 'foe-meter' });
  const hit = h('span', { class: 'foe-hit', role: 'status' });
  const el = h('div', { class: 'foe-badge' }, art, h('span', { class: 'foe-text' }, name, meter), hit);
  let shown = null;
  const update = (ev = null) => {
    if (ev?.island) island = ev.island;
    const v = P.gameView(island);
    if (shown !== v.monsterId) { art.replaceChildren(monsterArt(v.monsterId)); shown = v.monsterId; }
    name.textContent = v.monster;
    meter.replaceChildren(hpMeter(v.hp, v.maxHp, `${v.monster}: ${v.hp} of ${v.maxHp} health`));
    if (ev?.type === 'strike') {
      hit.textContent = ev.defeated.length ? `✓ ${ev.defeated.join(', ')} defeated` : `✓ Hit ${ev.dealt}`;
      hit.classList.remove('fresh');
      void hit.offsetWidth;            // restart the animation
      hit.classList.add('fresh');
    } else if (!ev) hit.textContent = '';
  };
  update();
  return { el, update };
}

// ---- a companion's attack ------------------------------------------------------------

export function attackNode(ev) {
  const c = byId(ev.assist.companion);
  const verb = { common: 'strikes', rare: 'strikes twice at', legendary: 'unleashes a flourish on' }[c.rarity];
  const line = ev.defeated.length
    ? `${c.short} ${verb} ${ev.target}: ${ev.dealt} damage. ${ev.defeated.join(', ')} ${ev.defeated.length === 1 ? 'is' : 'are'} defeated.`
    : `${c.short} ${verb} ${ev.target}: ${ev.dealt} damage, assist included.`;
  return h('div', { class: `attack attack-${c.rarity}` },
    h('span', { class: 'attack-stage', 'aria-hidden': 'true' },
      h('span', { class: 'attack-hero' }, portrait(c)),
      h('span', { class: 'attack-sweep' }),
      h('span', { class: 'attack-foe' }, monsterArt(ev.targetId || 'noise-gremlin'))),
    h('p', { class: 'attack-line' }, h('span', { class: 'attack-icon', 'aria-hidden': 'true' }, '⚔'), line));
}

// ---- finish screens --------------------------------------------------------------------

export const newTally = () => ({ dealt: 0, ink: 0, defeated: [], assists: 0, lifted: false, target: null, island: null, targets: new Set() });
export function addToTally(t, ev) {
  if (ev.type === 'strike') {
    t.dealt += ev.dealt; t.ink += ev.ink || 0; t.defeated.push(...ev.defeated);
    if (ev.assist) t.assists++;
    t.target ||= ev.target;
    t.targets.add(ev.target);
    t.island = ev.island;
  } else if (ev.type === 'curse-lifted') t.lifted = true;
}

// sum: completeLesson's game summary, when the session was a lesson.
export function battleLine(t, { go, sum = null } = {}) {
  const v = P.gameView(t.island || undefined);
  const lines = [];
  const to = t.targets.size > 1 ? ' across the islands' : t.target ? ` to ${t.target}` : '';
  if (t.dealt) lines.push(`You dealt ${t.dealt} damage${to}${t.assists ? `, ${plural(t.assists, 'companion strike')} among it` : ''}.`);
  for (const name of t.defeated) lines.push(`${name} is defeated.`);
  if (!t.defeated.length && t.dealt) lines.push(`${v.monster} has ${v.hp} of ${v.maxHp} health left.`);
  if (sum?.repeat) lines.push('Repeat runs of a finished lesson deal no damage.');
  if (t.lifted || sum?.lifted) lines.push('The curse is lifted. Damage is back to full strength.');
  if (t.ink) lines.push(`You collected ${t.ink} ink.`);
  if (sum?.starterInk) lines.push('A first ink bottle has washed up at the Tide Pool.');
  if (!lines.length) return null;
  return h('div', { class: 'battle-line' },
    h('span', { class: 'battle-line-art' }, monsterArt(v.monsterId)),
    h('div', {}, lines.map(l => h('p', {}, l)),
      v.ink >= v.cost ? button(`Visit the Tide Pool · ${v.ink} ink`, () => go('/pool'), 'small ghost') : null));
}

// ---- home: the battle panel ------------------------------------------------------------------

function reportNote(r, v, onDismiss) {
  const parts = [];
  if (r.shieldsUsed) parts.push(`${plural(r.shieldsUsed, 'shield')} took the ${r.shieldsUsed === 1 ? 'blow' : 'blows'} for the days you missed${r.hit ? '' : ', and your combo is safe'}.`);
  if (r.hit) parts.push(`The monsters struck while you were away. You lost a heart${r.comboLost ? ` and your ${r.comboLost}-day combo` : ''}.`);
  if (r.healed) parts.push('With your last heart gone, every monster recovered to full health, and your hearts were restored.');
  return h('div', { class: 'note battle-report', role: 'status' },
    h('p', {}, h('b', {}, 'While you were away. '), parts.join(' ')),
    button('OK', onDismiss, 'small ghost'));
}

// eligible(id): a lesson that can be opened now. titleOf(id): its title.
// island: the island to show first (the next lesson's).
export function battlePanel({ go, eligible, titleOf, rerender, island }) {
  const v = P.gameView(island);
  const curse = v.curse ? P.curseChoices(eligible) : [];
  const nextShield = v.shields >= v.maxShields ? 'shields full' : `next in ${plural(v.shieldEvery - v.shieldDays, 'active day')}`;
  const mult = Math.round(v.multiplier * 100) / 100;
  const facts = h('dl', { class: 'battle-facts' },
    h('div', {}, h('dt', {}, 'Hearts'), h('dd', {}, h('span', { class: 'marks hearts', 'aria-hidden': 'true' }, marks(v.hearts, v.maxHearts, '♥', '♡')), ` ${v.hearts} of ${v.maxHearts}`)),
    h('div', {}, h('dt', {}, 'Shields'), h('dd', {}, h('span', { class: 'marks shields', 'aria-hidden': 'true' }, marks(v.shields, v.maxShields, '◈', '◇')), ` ${v.shields} of ${v.maxShields}, ${nextShield}`)),
    h('div', {}, h('dt', {}, 'Damage'), h('dd', {}, `×${mult}`, v.combo ? ` · ${plural(v.combo, 'day')} in a row` : '', v.curse ? ' · halved by the curse' : '')),
    h('div', {}, h('dt', {}, 'Today'), h('dd', {}, `${v.dealtToday} damage`)));
  const panel = h('section', { class: `battle${v.curse ? ' cursed' : ''}`, 'aria-label': 'The fight' },
    h('div', { class: 'battle-art' }, monsterArt(v.monsterId)),
    h('div', { class: 'battle-main' },
      h('p', { class: 'eyebrow' }, `${ISLANDS[v.island].name} · monster ${v.index + 1} of ${v.rosterSize}${v.lap ? ` · round ${v.lap + 1}` : ''}`),
      h('h2', { class: 'battle-name' }, v.monster),
      h('p', { class: 'muted battle-epithet' }, v.epithet),
      hpMeter(v.hp, v.maxHp, `${v.monster}: ${v.hp} of ${v.maxHp} health`),
      h('p', { class: 'battle-hp' }, h('b', {}, String(v.hp)), ` of ${v.maxHp} health left`),
      facts,
      h('ul', { class: 'battle-islands', 'aria-label': 'The other islands' }, v.islands.filter(o => o.island !== v.island).map(o =>
        h('li', {}, h('span', { class: 'battle-islands-art' }, monsterArt(o.monsterId)), h('span', {}, `${ISLANDS[o.island].name}: ${o.monster}, ${o.hp} of ${o.maxHp}`))))),
    h('div', { class: 'battle-side' },
      h('p', { class: 'battle-ink' }, h('span', { class: 'ink-mark', 'aria-hidden': 'true' }, '✒'), h('b', {}, String(v.ink)), ' ink'),
      button(v.ink >= v.cost ? 'Tide Pool · a bottle is ready' : 'Tide Pool', () => go('/pool'), v.ink >= v.cost ? 'primary' : 'ghost'),
      button(v.party.length ? `Camp · ${plural(v.party.length, 'companion')}` : 'Camp', () => go('/camp'), 'ghost')));
  const out = [];
  if (v.report) out.push(reportNote(v.report, v, () => { P.dismissReport(); rerender(); }));
  out.push(panel);
  if (curse.length) out.push(curseNote(curse, { go, titleOf }));
  else if (!v.total && !v.report) out.push(h('p', { class: 'muted battle-hint' },
    `Every question you get right on the first try hits ${v.monster}. Questions coming back in review hit harder the longer they have survived. Study on consecutive days to build a combo; every ${TUNING.shieldEvery} days of study earns a shield against a missed day.`));
  return out;
}

function curseNote(curse, { go, titleOf }) {
  return h('div', { class: 'note curse' },
    h('p', {}, h('b', {}, 'Cursed. '), `Damage is halved until you finish one of these lessons again. The redo itself deals no damage, but it counts as a day of study.`),
    h('div', { class: 'curse-choices' }, curse.map(id => button(titleOf(id), () => go(`/lesson/${id}`), 'ghost small'))));
}

// The world's heads-up display: the fight in one line, then ways out.
// due: reviews due now. Returns a list of nodes (report and curse notes first).
export function worldHud({ go, eligible, titleOf, rerender, due, island }) {
  const v = P.gameView(island);
  const curse = v.curse ? P.curseChoices(eligible) : [];
  const mult = Math.round(v.multiplier * 100) / 100;
  const out = [];
  if (v.report) out.push(reportNote(v.report, v, () => { P.dismissReport(); rerender(); }));
  if (curse.length) out.push(curseNote(curse, { go, titleOf }));
  out.push(h('section', { class: `world-hud${v.curse ? ' cursed' : ''}`, 'aria-label': 'The fight' },
    h('span', { class: 'hud-art' }, monsterArt(v.monsterId)),
    h('span', { class: 'hud-foe' }, h('b', {}, v.monster), hpMeter(v.hp, v.maxHp, `${v.monster}: ${v.hp} of ${v.maxHp} health`), h('span', { class: 'hud-hp' }, `${v.hp} of ${v.maxHp}`)),
    h('span', { class: 'hud-fact', title: 'Hearts' }, h('span', { class: 'marks hearts', 'aria-hidden': 'true' }, marks(v.hearts, v.maxHearts, '♥', '♡')), h('span', { class: 'sr-only' }, `${v.hearts} of ${v.maxHearts} hearts`)),
    h('span', { class: 'hud-fact', title: 'Shields' }, h('span', { class: 'marks shields', 'aria-hidden': 'true' }, marks(v.shields, v.maxShields, '◈', '◇')), h('span', { class: 'sr-only' }, `${v.shields} of ${v.maxShields} shields`)),
    h('span', { class: 'hud-fact' }, `×${mult}${v.curse ? ' cursed' : ''}`),
    h('span', { class: 'hud-fact' }, h('span', { class: 'ink-mark', 'aria-hidden': 'true' }, '✒'), ` ${v.ink} ink`),
    h('span', { class: 'hud-actions' },
      due ? button(`Review · ${due}`, () => go('/review'), 'small primary') : null,
      button(v.ink >= v.cost ? 'Tide Pool · ready' : 'Tide Pool', () => go('/pool'), 'small ghost'),
      button('Camp', () => go('/camp'), 'small ghost'),
      button('Atlas', () => go('/atlas'), 'small ghost'))));
  return out;
}

// ---- the Tide Pool -------------------------------------------------------------------------

function companionCard(c, { owned = true, extra = null } = {}) {
  const o = P.gameView().owned[c.id];
  return h('div', { class: `companion-card rarity-${c.rarity}${owned ? '' : ' unknown'}` },
    owned ? portrait(c, 'portrait-large') : h('span', { class: 'portrait portrait-large unknown', 'aria-hidden': 'true' }, h('span', { class: 'portrait-initials', text: '?' })),
    h('div', { class: 'companion-body' },
      h('p', { class: 'companion-rarity' }, `${RARITIES[c.rarity].mark} ${RARITIES[c.rarity].label} · ${TYPES[c.type].mark} ${TYPES[c.type].label}`),
      h('h3', {}, owned ? c.name : 'Not yet found'),
      owned ? h('p', { class: 'muted' }, `${c.years}. ${c.epithet}`) : h('p', { class: 'muted' }, `A ${RARITIES[c.rarity].label.toLowerCase()} companion for ${TYPES[c.type].label.toLowerCase()} riddles.`),
      owned && o?.n > 1 ? h('p', { class: 'muted small' }, `${o.n} bottles found: ${plural(P.maxCharges(c.id), 'hint')} a day.`) : null,
      extra));
}

const HOW = [
  'Companions help with riddles of their own type: chance, inference, algebra, calculus, models or causes. Ask the wrong one and you get a joke.',
  'During a question, press Ask a companion (or A). Common companions give a strategy, rare ones the keeper\'s own hints, legendary ones cross out options or narrow the answer down.',
  'Their hints are free: an answer after one still counts as right first time. Each companion has a few hints a day, and asking uses one even if it turns out to be a joke.',
  'If the next answer after a useful hint is right, the companion attacks the monster with you and adds a little damage of its own.',
];

export function poolScreen({ go, onPull }) {
  const v = P.gameView();
  const result = h('div', { class: 'pool-result', 'aria-live': 'polite' });
  const pullBtn = button(`Uncork a bottle · ${v.cost} ink`, () => {
    const r = P.pullCompanion();
    if (!r) return;
    onPull?.(r);
  }, 'primary');
  pullBtn.disabled = v.ink < v.cost;
  const pity = GACHA.pity - (v.sinceLegendary || 0);
  return [
    button('← Course', () => go('/'), 'ghost small'),
    h('p', { class: 'eyebrow' }, ISLANDS.foundations.name),
    h('h1', {}, 'The Tide Pool'),
    h('p', { class: 'intro-question' }, 'Ink bottles wash up here, each holding the echo of a scientist. Ink comes only from right answers.'),
    h('p', { class: 'pool-ink' }, h('span', { class: 'ink-mark', 'aria-hidden': 'true' }, '✒'), h('b', {}, String(v.ink)), ` ink. A bottle costs ${v.cost}.`),
    h('div', { class: 'intro-actions' }, pullBtn, button('Camp', () => go('/camp'), 'ghost')),
    v.ink < v.cost ? h('p', { class: 'muted' }, v.pulls ? `${v.cost - v.ink} more ink for the next bottle.` : 'Finish your first lesson to find your first bottle.') : null,
    result,
    h('p', { class: 'muted small' }, `Common ${100 - 100 * (GACHA.rates.rare + GACHA.rates.legendary)}%, rare ${100 * GACHA.rates.rare}%, legendary ${100 * GACHA.rates.legendary}%. A legendary within ${plural(Math.max(1, pity), 'bottle')} at most.`),
  ];
}

export function pullResult(r, { first }) {
  const c = r.companion;
  const note = r.duplicate
    ? (r.extraCharge ? `You already had ${c.short}. Another bottle gives one more hint a day.` : `You already had ${c.short} at full strength. ${r.refund} ink flows back into the pool.`)
    : r.joined ? `${c.short} joins your party.` : `${c.short} waits at camp. Your party is full; swap companions there.`;
  return h('div', { class: `pull rarity-${c.rarity}` },
    companionCard(c, { extra: h('p', { class: 'companion-greet' }, `“${c.greet}”`) }),
    h('p', { class: 'pull-note' }, note),
    first ? h('div', { class: 'note how' }, h('p', {}, h('b', {}, 'How companions work')), h('ul', {}, HOW.map(t => h('li', {}, t)))) : null);
}

// ---- camp ---------------------------------------------------------------------------------

export function campScreen({ go, rerender }) {
  const v = P.gameView();
  const party = new Set(v.party);
  const toggle = id => {
    const next = party.has(id) ? v.party.filter(x => x !== id) : [...v.party, id];
    P.setParty(next);
    rerender();
  };
  const owned = COMPANIONS.filter(c => v.owned[c.id]);
  const order = Object.keys(TYPES);
  const all = [...COMPANIONS].sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type) || ['legendary', 'rare', 'common'].indexOf(a.rarity) - ['legendary', 'rare', 'common'].indexOf(b.rarity));
  return [
    button('← Course', () => go('/'), 'ghost small'),
    h('h1', {}, 'Camp'),
    h('p', { class: 'intro-question' }, `Choose up to ${GACHA.party} companions to bring into riddles. ${owned.length} of ${COMPANIONS.length} found.`),
    owned.length ? null : h('p', { class: 'note' }, 'No companions yet. Finish a lesson, then uncork a bottle at the Tide Pool.'),
    h('div', { class: 'intro-actions' }, button('Tide Pool', () => go('/pool'), 'ghost')),
    h('div', { class: 'companion-grid' }, all.map(c => {
      if (!v.owned[c.id]) return companionCard(c, { owned: false });
      const inParty = party.has(c.id);
      const full = !inParty && v.party.length >= GACHA.party;
      const b = h('button', { class: 'chip', type: 'button', 'aria-pressed': String(inParty), disabled: full, onClick: () => toggle(c.id) }, inParty ? '✓ In the party' : full ? 'Party full' : 'Bring along');
      return companionCard(c, { extra: h('div', { class: 'companion-actions' }, b, h('span', { class: 'muted small' }, `${P.chargesLeft(c.id)} of ${plural(P.maxCharges(c.id), 'hint')} left today`)) });
    })),
  ];
}
