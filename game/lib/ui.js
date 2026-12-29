import { bossFigure, bossPortrait } from './boss-portrait.js';
import { LOOK } from './monster-look.js';
export { PAINTED_MONSTERS, monsterFill } from './monster-look.js';

// The game's screens and pieces: the monster badge in a session header, the
// island status bar, the Tide Pool, the camp, a companion's attack,
// and the lines on finish screens. Everything is drawn from theme tokens, and
// every state is said in words as well as shown.

import { h, s, button } from '../../app/runtime/dom.js';
import * as P from '../runtime/progress.js';
import { COMPANIONS, RARITIES, PAINTED, byId } from './companions.js';
import { TYPES } from './types.js';
import { GACHA, price } from './gacha.js';
import { ISLANDS } from './story.js';

const plural = (n, word, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

// ---- pictures ------------------------------------------------------------------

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
  const portrait=bossPortrait(id);
  if(portrait) return bossFigure(portrait,('monster-art '+cls).trim());
  const L = LOOK[id] || LOOK['noise-gremlin'];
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
// The five-pip die is absent from some system fonts. The adjacent subject
// name remains the accessible label, independent of decorative symbols.
const subjectMark = type => type === 'chance'
  ? h('span', {class:'chance-die', 'aria-hidden':'true'})
  : h('span', {'aria-hidden':'true'}, TYPES[type].mark);
export function portrait(c, cls = '') {
  return h('span', { class: `portrait rarity-${c.rarity} type-${c.type} ${cls}`.trim(), 'aria-hidden': 'true' },
    PAINTED.has(c.id)
      ? h('span', { class: 'portrait-art', style: { '--img': `url(/octopi/game/img/portraits/${c.id}.png)` } }, h('i', {}), h('i', {}), h('i', {}))
      : h('span', { class: 'portrait-initials', text: initials(c) }),
    h('span', { class: 'portrait-type' }, subjectMark(c.type)));
}

export const progressLabel = v => v.pending ? 'Door open'
  : `${v.commissionsRequired ? v.commissions + '/' + v.commissionsRequired + ' commissions or ' : ''}${v.solved}/${v.required} riddles · ${v.visits.length}/${v.visitsRequired} places`;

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
    meter.textContent = progressLabel(v);
    if (ev?.type === 'strike') {
      hit.textContent = ev.opened ? 'Unlocked!' : `+${ev.dealt} points`;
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
  const line = `${c.short} helped you earn ${ev.dealt} points.`;
  return h('div', { class: `attack attack-${c.rarity}` },
    h('span', { class: 'attack-stage', 'aria-hidden': 'true' },
      h('span', { class: 'attack-hero' }, portrait(c)),
      h('span', { class: 'attack-sweep' }),
      h('span', { class: 'attack-foe' }, monsterArt(ev.targetId || 'noise-gremlin'))),
    h('p', { class: 'attack-line' }, h('span', { class: 'attack-icon', 'aria-hidden': 'true' }, '⚔'), line));
}

// ---- finish screens --------------------------------------------------------------------

export const newTally = () => ({ dealt: 0, ink: 0, assists: 0, island: null, islands: new Set() });
export function addToTally(t, ev) {
  if (ev.type === 'strike') {
    t.dealt += ev.dealt; t.ink += ev.ink || 0;
    if (ev.assist) t.assists++;
    t.islands.add(ev.island);
    t.island = ev.island;
  }
}

export const poolOffer = v => v.nextCost != null && v.ink >= v.nextCost
  ? `Visit the Tide Pool · ${v.ink} ink` : null;

// sum: completeLesson's game summary, when the session was a lesson.
export function battleLine(t, { go, sum = null } = {}) {
  const v = P.gameView(t.island || undefined);
  const lines = [];
  if (t.dealt) lines.push(`You earned ${t.dealt} points${t.assists ? ` with ${plural(t.assists, 'companion assist')}` : ''}.`);
  for (const id of t.islands) {
    const room = P.gameView(id);
    lines.push(room.pending ? `${room.hall} is open. Face ${room.monster} inside.`
      : `${room.hall} · ${progressLabel(room)}.`);
  }
  if (sum?.repeat) lines.push('Repeat commissions do not count towards the door.');
  const offer = poolOffer(v);
  if (t.ink || sum?.starterInk) {
    const gift = sum?.starterInk ? ` + ${sum.starterInk} from the keeper` : '';
    lines.push(`Ink earned · ${t.ink}${gift}. You now have ${v.ink} ink.`);
  }
  if (sum && offer && !Object.keys(v.owned).length) lines.push(`You can recruit a Common companion at the Tide Pool for ${RARITIES.common.cost} ink.`);
  if (!lines.length) return null;
  return h('div', { class: 'battle-line' },
    h('span', { class: 'battle-line-art' }, monsterArt(v.monsterId)),
    h('div', {}, lines.map(l => h('p', {}, l)),
      offer ? button(offer, () => go('/pool'), 'small ghost') : null));
}

// ---- island battle updates ------------------------------------------------------------------

export function worldHud({ visitHall, discovered, island, followUp }) {
  const v = P.gameView(island);
  return [h('section', { class:'world-hud', 'aria-label':'The fight' },
    h('span', { class:'hud-foe', title:v.monster }, h('b', {},followUp ? 'Optional rematch · '+v.hall : v.hall),h('span',{class:'hud-progress'},progressLabel(v))),
    h('span',{class:'hud-actions'},
      followUp ? button(followUp.text, followUp.run, 'small primary') : null,
      button(!discovered ? 'Boss clue' : v.pending ? 'Enter boss room' : 'Visit boss room',visitHall,v.pending && !followUp ? 'small primary':'small ghost')))];
}

// ---- the Tide Pool -------------------------------------------------------------------------

function companionCard(c, { owned = true, extra = null } = {}) {
  const o = P.gameView().owned[c.id];
  return h('div', { class: `companion-card rarity-${c.rarity}${owned ? '' : ' unknown'}` },
    owned ? portrait(c, 'portrait-large') : h('span', { class: 'portrait portrait-large unknown', 'aria-hidden': 'true' }, h('span', { class: 'portrait-initials', text: '?' })),
    h('div', { class: 'companion-body' },
      h('p', { class: 'companion-rarity' }, `${RARITIES[c.rarity].mark} ${RARITIES[c.rarity].label} · `,
        h('span', {class:'companion-subject'}, subjectMark(c.type), ' '+TYPES[c.type].label)),
      h('h3', {}, owned ? c.name : 'Not yet found'),
      owned ? h('p', { class: 'muted' }, `${c.years}. ${c.epithet}`) : h('p', { class: 'muted' }, `A ${RARITIES[c.rarity].label.toLowerCase()} companion for ${TYPES[c.type].label.toLowerCase()} riddles.`),
      owned && o?.n > 1 ? h('p', { class: 'muted small' }, `${o.n} bottles found: ${plural(P.maxCharges(c.id), 'hint')} a day.`) : null,
      extra));
}

const HOW = [
  'Each companion has a speciality. Ask about a different subject and you’ll get a joke.',
  'Choose Ask a companion or press A during a question. Common companions suggest a strategy. Rare companions share the keeper’s hints. Legendary companions can rule out answers.',
  'Every request uses one daily hint, even if you get a joke. Useful hints make your answer assisted. Only unaided first tries count towards mastery and checkpoints.',
  'A companion can add bonus points when you solve a new commission question with their help.',
];

export function poolScreen({ go, onPull }) {
  const v = P.gameView();
  const result = h('div', { class: 'pool-result', 'aria-live': 'polite' });
  const choices = COMPANIONS.filter(c => !v.owned[c.id]).sort((a,b) => price(a)-price(b));
  const cards = h('div', {class:'companion-grid pool-choices'});
  const specialties = h('select', {'aria-label':'Filter by subject'},
    h('option',{value:''}, 'All subjects'),
    ...Object.entries(TYPES).map(([id,t]) => h('option',{value:id},t.label)));
  const describe = {common:'A strategy', rare:'A specific hint', legendary:'Narrows the answer'};
  function show() {
    const visible = choices.filter(c => !specialties.value || c.type === specialties.value);
    cards.replaceChildren(...visible.map(c => {
      const choose = button(`Recruit ${c.short} · ${price(c)} ink`, () => {
        const r = P.recruit(c.id);
        if (r) onPull?.(r);
      }, 'primary small');
      choose.disabled = v.ink < price(c);
      return companionCard(c, {extra:h('div', {class:'companion-actions'},
        h('p',{class:'small'}, `${describe[c.rarity]} · ${plural(RARITIES[c.rarity].charges,'hint')} a day`), choose)});
    }));
    if (!visible.length) cards.append(h('p', {class:'muted'}, 'All these companions are at camp.'));
  }
  specialties.addEventListener('change', show);
  show();
  return [
    button('← Island', () => go('/'), 'ghost small'),
    h('p', { class: 'eyebrow' }, ISLANDS.foundations.name),
    h('h1', {}, 'The Tide Pool'),
    h('p', { class: 'intro-question' }, 'An echo rises for every name written in the water. Choose a scientist to travel with you. Their dialogue is imagined.'),
    h('p', { class: 'pool-ink' }, h('b', {}, String(v.ink)), ' ink · '+Object.values(RARITIES).map(r=>r.label+' '+r.cost).join(' · ')),
    h('div', { class: 'intro-actions' }, button('Camp', () => go('/camp'), 'ghost'), specialties),
    choices.length && v.ink < v.nextCost ? h('p', { class: 'muted' }, v.pulls ? `${v.nextCost - v.ink} more ink to recruit again.` : 'Finish your first commission to choose your first companion.') : null,
    result, cards,
  ];
}

export function pullResult(r, { first }) {
  const c = r.companion;
  const note = r.joined ? `${c.short} joins your party.` : `${c.short} waits at camp. Your party is full. Swap companions there.`;
  return h('div', { class: `pull rarity-${c.rarity}` },
    companionCard(c, { extra: h('p', { class: 'companion-greet' }, `“${c.greet}”`) }),
    h('p', { class: 'pull-note' }, note),
    first ? h('div', { class: 'note how' }, h('p', {}, h('b', {}, 'How companions work')), h('ul', {}, HOW.map(t => h('li', {}, t)))) : null);
}

// ---- camp ---------------------------------------------------------------------------------

export function campScreen({ go }) {
  const v = P.gameView();
  let party = v.party;
  const chips = new Map();
  function updateChip(id, chip) {
    const active = party.includes(id);
    chip.disabled = !active && party.length >= GACHA.party;
    chip.setAttribute('aria-pressed', String(active));
    chip.textContent = active ? '✓ In the party' : chip.disabled ? 'Party full' : 'Bring along';
  }
  const toggle = id => {
    party = P.setParty(party.includes(id) ? party.filter(x => x !== id) : [...party, id]);
    // Keep the selected card in view and the keyboard on its button.
    for (const [member, chip] of chips) updateChip(member, chip);
  };
  const owned = COMPANIONS.filter(c => v.owned[c.id]);
  const order = Object.keys(TYPES);
  const all = [...COMPANIONS].sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type) || ['legendary', 'rare', 'common'].indexOf(a.rarity) - ['legendary', 'rare', 'common'].indexOf(b.rarity));
  return [
    button('← Island', () => go('/'), 'ghost small'),
    h('h1', {}, 'Camp'),
    h('p', { class: 'intro-question' }, `Choose up to ${GACHA.party} companions to bring into riddles. ${owned.length} of ${COMPANIONS.length} found.`),
    owned.length ? null : h('p', { class: 'note' }, 'Finish a commission, then choose a companion at the Tide Pool.'),
    h('div', { class: 'intro-actions' }, button('Tide Pool', () => go('/pool'), 'ghost')),
    h('div', { class: 'companion-grid' }, all.map(c => {
      if (!v.owned[c.id]) return companionCard(c, { owned: false });
      const b = h('button', { class: 'chip', type: 'button', onClick: () => toggle(c.id) });
      chips.set(c.id, b);
      updateChip(c.id, b);
      return companionCard(c, { extra: h('div', { class: 'companion-actions' }, b, h('span', { class: 'muted small' }, `${P.chargesLeft(c.id)} of ${plural(P.maxCharges(c.id), 'hint')} left today`)) });
    })),
  ];
}
