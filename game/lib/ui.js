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
import { GACHA, INK_REWARDS, upgrades } from './gacha.js';
import { playSummon } from './summon.js';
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

export function progressLabel(v) {
  if (v.pending) return 'Door open';
  const target = v.lap ? `${v.solved}/${v.required} riddles` :
    `${v.commissions}/${v.commissionsRequired} commissions` +
    (v.postsRequired ? ` · ${v.postsRequired-v.missingPosts.length}/${v.postsRequired} ${v.postsRequired===1 ? 'tube' : 'tubes'}` : '');
  return `${target} · ${v.visits.length}/${v.visitsRequired} places`;
}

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
    el.hidden = v.lap > 0;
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

export const poolOffer = v => !v.fullyUpgraded && v.ink >= v.cost
  ? `Visit the Tide Pool · ${v.ink} ink` : null;

// sum: completeLesson's game summary, when the session was a lesson.
export function battleLine(t, { go, sum = null } = {}) {
  const v = P.gameView(t.island || undefined);
  const lines = [];
  if (t.dealt) lines.push(`You earned ${t.dealt} points${t.assists ? ` with ${plural(t.assists, 'companion assist')}` : ''}.`);
  for (const id of t.islands) {
    const room = P.gameView(id);
    if (room.lap) continue;
    lines.push(room.pending ? `${room.hall} is open. Face ${room.monster} inside.`
      : `${room.hall} · ${progressLabel(room)}.`);
  }
  if (sum?.repeat && !v.lap) lines.push('Repeat commissions do not count towards the door.');
  const offer = poolOffer(v);
  if (t.ink || sum?.starterInk) {
    const gift = sum?.starterInk ? ` + ${sum.starterInk} from the keeper` : '';
    lines.push(`Ink earned · ${t.ink}${gift}. You now have ${v.ink} ink.`);
  }
  if (sum && offer && !v.pulls) lines.push(`Summon ${byId(GACHA.first).name} at the Tide Pool for ${v.cost} ink. He can help with Chance questions.`);
  if (!lines.length) return null;
  return h('div', { class: 'battle-line' },
    h('span', { class: 'battle-line-art' }, monsterArt(v.monsterId)),
    h('div', {}, lines.map(l => h('p', {}, l)),
      offer ? button(offer, () => go('/pool'), 'small ghost') : null));
}

// ---- island battle updates ------------------------------------------------------------------

export function worldHud({ visitHall, visitParty, bossClue, discovered, reachable, island, followUp, guardian, options }) {
  const v = P.gameView(island);
  const lead = byId(v.party[0]);
  const hints = v.party.reduce((total,id) => total + P.chargesLeft(id), 0);
  const open = !v.lap && v.pending && reachable;
  const heading = v.lap ? (P.memories().sunrise ? 'First morning' : 'Boss doors · Cleared') : 'Boss door · ' + v.hall;
  const progress = v.pending && !reachable ? 'Door open · Behind a guardian' : progressLabel(v);
  return [h('section', { class:'world-hud', 'aria-label':'Island objectives' },
    h('div', { class:'hud-foe', title:v.lap ? '' : v.monster }, h('b', {},heading),
      !v.lap ? h('span',{class:'hud-progress'},progress) : null),
    h('div',{class:'hud-actions'},
      Object.keys(v.owned).length ? button([
        lead ? portrait(lead, 'portrait-small') : null,
        lead ? `Party · ${plural(hints, 'hint')}` : 'Choose party',
      ], visitParty, 'small ghost hud-party') : null,
      open ? button('Enter boss room',visitHall,'small primary')
        : discovered && reachable && !v.lap ? button('Visit boss room',visitHall,'small ghost') : null,
      followUp ? button(followUp.text, followUp.run, open ? 'small ghost' : 'small primary') : null,
      button(v.lap ? 'Optional rematch' : 'Boss clue',bossClue,'small ghost')),
    options.childElementCount ? h('details',{class:'hud-routes'},
      h('summary',{},guardian ? 'Next guardian · '+guardian : 'All guardians passed',
        h('span',{},' · '+(v.lap && !guardian ? 'Optional study' : 'Requirements'))),options) : null)];
}

// ---- the Tide Pool -------------------------------------------------------------------------

function upgradeLine(v, id) {
  const n = upgrades(v, id);
  return h('span', { class: 'scientist-upgrades' },
    h('span', { 'aria-hidden': 'true' }, '◆'.repeat(n) + '◇'.repeat(GACHA.dupeMax - n)),
    `${n}/${GACHA.dupeMax} upgrades`);
}

function companionCard(c, { owned = true, extra = null, view = P.gameView() } = {}) {
  const o = view.owned[c.id];
  return h('div', { class: `companion-card rarity-${c.rarity}${owned ? '' : ' unknown'}` },
    owned ? portrait(c, 'portrait-large') : h('span', { class: 'portrait portrait-large unknown', 'aria-hidden': 'true' }, h('span', { class: 'portrait-initials', text: '?' })),
    h('div', { class: 'companion-body' },
      h('p', { class: 'companion-rarity' }, `${RARITIES[c.rarity].mark} ${RARITIES[c.rarity].label} · `,
        h('span', {class:'companion-subject'}, subjectMark(c.type), ' '+TYPES[c.type].label)),
      h('h3', {}, owned ? c.name : 'Not yet found'),
      owned ? h('p', { class: 'muted' }, `${c.years}. ${c.epithet}`) : h('p', { class: 'muted' }, `A ${RARITIES[c.rarity].label.toLowerCase()} companion for ${TYPES[c.type].label.toLowerCase()} riddles.`),
      owned && o ? h('p', { class: 'muted small' }, upgradeLine(view, c.id),
        ` · ${plural(P.maxCharges(c.id), 'hint')} a day · ${plural(o.n, 'summon')}`) : null,
      extra));
}

function hintGuide() {
  return h('div', { class: 'note how' },
    h('p', {}, 'On a graded question, select ', h('strong', {}, 'Ask a companion'),
      ' or press ', h('kbd', {}, 'A'), '. The button glows when someone can reply. Choose a scientist who knows the subject for a hint.'),
    h('details', {}, h('summary', {}, 'How hints work'),
      h('ul', {},
        h('li', {}, 'Common scientists point out a key idea. Rare scientists explain a tricky distinction. Legendary scientists also offer a Living Ink example. Open the slate as often as you like for free.'),
        h('li', {}, 'Each request uses one daily hint. Ask outside a scientist’s subject and you’ll get a joke.'),
        h('li', {}, 'A useful hint marks the answer as assisted. Only unaided first tries count towards mastery and checkpoints.'))));
}

function inkShortfall(v) {
  if (v.ink >= v.cost) return '';
  if (!v.pulls && !v.starter) return 'Finish your first commission to get enough ink for a summon.';
  return `Earn ${v.cost-v.ink} more ink to summon ${v.pulls ? 'again' : 'your first scientist'}.`;
}

export function poolScreen({ go }) {
  const balance = h('b');
  const next = h('p', { class: 'pool-next' });
  const countdown = h('p', { class: 'pool-countdown' });
  const collection = h('p', { class: 'pool-collection small' });
  const tiers = h('div', { class: 'pool-tiers' });
  const roster = h('ul', { class: 'pool-roster small' });
  const scientists = h('details', { class: 'pool-odds' }, h('summary', {}, 'Scientist upgrades'), roster);
  const { rare, legendary } = GACHA.rates;
  const rates = { common: 1 - rare - legendary, rare, legendary };
  const shortfall = h('p', { class: 'muted small' });
  const result = h('div', { class: 'pool-result', tabindex: -1, role: 'region', 'aria-label': 'Summon result' });
  let revealing = false;
  const summon = button(`Summon · ${GACHA.cost} ink`, event => {
    // A skipped or failed film can finish before the second click of a
    // double-click. Keyboard activations have a click count of zero.
    if (revealing || event.detail > 1) return;
    const r = P.pullCompanion();
    if (!r) return;
    const first = P.gameView().pulls === 1;
    revealing = true;
    result.replaceChildren();
    summon.disabled = true;
    playSummon(r.companion, () => {
      revealing = false;
      if (!result.isConnected) return;
      update();
      result.replaceChildren(pullResult(r, first));
      result.focus({ preventScroll: true });
      result.scrollIntoView({ block: 'nearest' });
    });
  }, 'primary');
  function update() {
    const v = P.gameView();
    balance.textContent = v.ink;
    summon.disabled = v.fullyUpgraded || v.ink < v.cost;
    shortfall.hidden = v.fullyUpgraded || v.ink >= v.cost;
    shortfall.textContent = v.fullyUpgraded ? '' : inkShortfall(v);
    const remaining = Math.max(1, GACHA.pity - v.sinceLegendary);
    next.textContent = v.fullyUpgraded ? 'Collection complete! Every scientist is fully upgraded.'
      : !v.pulls ? `Your first summon brings ${byId(GACHA.first).name}, a Rare scientist who helps with Chance questions.` : '';
    countdown.textContent = v.fullyUpgraded ? 'Visit Camp to change your party or replay a summon.'
      : remaining === 1 ? 'Guaranteed Legendary on the next summon.'
      : `Guaranteed Legendary within ${remaining} summons.`;
    const owned = COMPANIONS.filter(c => v.owned[c.id]);
    const maxed = c => upgrades(v, c.id) === GACHA.dupeMax;
    collection.textContent = `${owned.length}/${COMPANIONS.length} recruited · ${owned.filter(maxed).length}/${COMPANIONS.length} fully upgraded`;
    tiers.replaceChildren(...Object.entries(RARITIES).map(([rarity, { label, mark }]) => {
      const pool = COMPANIONS.filter(c => c.rarity === rarity);
      const found = pool.filter(c => v.owned[c.id]).length;
      const status = v.protection[rarity] ? `Next ${label} is new`
        : pool.every(maxed) ? 'Fully upgraded' : found === pool.length ? 'All recruited' : `${found}/${pool.length} recruited`;
      return h('div', { class: `pool-tier rarity-${rarity}` },
        h('b', {}, `${mark} ${label} · ${Math.round(rates[rarity] * 100)}%`),
        h('span', { class: v.protection[rarity] ? 'pool-protected' : '' }, status),
        h('span', { class: 'muted' }, `${GACHA.dupeRefund[rarity]} ink back`));
    }));
    scientists.hidden = !owned.length;
    roster.replaceChildren(...owned.map(c => h('li', {}, c.name, upgradeLine(v, c.id))));
  }
  update();
  return [
    button('← Island', () => go('/'), 'ghost small'),
    h('header', {class:'pool-header'},
      h('img', { class:'pool-banner', src:'/octopi/game/img/night/tide-pool.webp', width:2172, height:724,
        alt:'Six Legendary scientists gather around a glowing bottle of Living Ink. From left to right, Pierre-Simon Laplace, Thomas Bayes, Emmy Noether, Leonhard Euler, Carl Friedrich Gauss and Sewall Wright.' }),
      h('div', {class:'pool-caption'},
        h('div', {}, h('p', {class:'eyebrow'}, ISLANDS.foundations.name), h('h1', {}, 'The Tide Pool')),
        h('p', { class:'pool-ink', 'aria-live':'polite', 'aria-atomic':'true' }, balance, ' Living Ink'))),
    h('div', {class:'pool-draw'},
      h('div', { 'aria-live': 'polite' }, next, countdown, collection),
      h('div', { class: 'intro-actions' }, summon, button('Camp', () => go('/camp'), 'ghost')),
      shortfall,
      h('div', { class: 'pool-guide small' },
        h('p', {}, `The first ${GACHA.dupeMax} duplicates each add one daily hint. Later copies return ink based on rarity.`),
        tiers,
        h('p', {}, 'After a duplicate, the next scientist of that rarity is new if any are still missing.'))),
    result,
    scientists,
    h('details', {class:'pool-odds'}, h('summary', {}, 'Summon odds and duplicates'),
      h('p', {}, `The usual odds shown above apply after your first summon. After ${GACHA.pity-1} summons without a Legendary, the next one is guaranteed. Any Legendary resets the count.`),
      h('p', {}, 'A duplicate protects only its own rarity. For example, a Rare duplicate guarantees a new scientist the next time you draw a Rare, even if you draw Commons first. Once you have everyone of that rarity, you can still get upgrades and refunds.'),
      h('p', {}, 'Summoning ends when every scientist has both upgrades. You can always replay their animations for free at Camp.'),
      h('p', {class:'muted small'}, `Earn ink from commissions, reviews, checkpoints, trials and investigations. Each speaking tube pays ${INK_REWARDS.post} ink for your first correct answer. Each boss pays ${INK_REWARDS.boss} ink for your first victory.`)),
  ];
}

function pullResult(r, first) {
  const c = r.companion;
  const note = r.duplicate
    ? r.extraCharge ? `${c.short} can now give one more hint each day.` : `${c.short} already has the maximum number of daily hints. You got ${r.refund} ink back.`
    : r.joined ? `${c.short} joins your party.` : `Your party is full. Swap someone out at Camp to bring ${c.short} along.`;
  return h('div', { class: `pull rarity-${c.rarity}` },
    first ? h('p', {}, 'The ink gathers into the outline of a stranger. Living Ink remembers how people thought. Apparently, it also remembers how they complained.') : null,
    h('p', { class: 'pull-note' }, note, P.gameView().protection[c.rarity]
      ? ` Your next ${RARITIES[c.rarity].label} scientist will be new.` : ''),
    companionCard(c, { extra: [
      h('p', { class: 'companion-greet' }, `“${c.greet}”`),
      h('p', { class: 'muted small' }, 'An echo of a real scientist. The dialogue is fictional.'),
    ] }),
    hintGuide());
}

// ---- camp ---------------------------------------------------------------------------------

export function campScreen({ go }) {
  const v = P.gameView();
  let party = v.party;
  const chips = new Map();
  const travelling = h('p', {class:'camp-party', 'aria-live':'polite'});
  function showParty() {
    travelling.textContent = party.length
      ? `Travelling with you · ${party.map(id => byId(id).short).join(', ')}`
      : 'You’re travelling alone. Select Bring along to add a scientist to your party.';
  }
  showParty();
  function updateChip(id, chip) {
    const active = party.includes(id);
    chip.disabled = !active && party.length >= GACHA.party;
    chip.setAttribute('aria-pressed', String(active));
    chip.textContent = active ? '✓ In the party' : chip.disabled ? 'Party full' : 'Bring along';
  }
  const toggle = id => {
    party = P.setParty(party.includes(id) ? party.filter(x => x !== id) : [...party, id]);
    showParty();
    // Keep the selected card in view and the keyboard on its button.
    for (const [member, chip] of chips) updateChip(member, chip);
  };
  const owned = COMPANIONS.filter(c => v.owned[c.id]);
  // Keep the scientists you can bring along above the undiscovered ones.
  // Each group follows the subject and rarity order in the roster.
  const all = [...owned, ...COMPANIONS.filter(c => !v.owned[c.id])];
  return [
    button('← Island', () => go('/'), 'ghost small'),
    h('h1', {}, 'Camp'),
    h('p', { class: 'intro-question' }, `Bring up to ${GACHA.party} scientists. The first floats beside you as a spirit. Stand still to see what they do. ${owned.length} of ${COMPANIONS.length} found.`),
    owned.length ? [travelling, hintGuide()] : h('p', { class: 'note' }, `Summon a scientist at the Tide Pool for ${GACHA.cost} ink. ${inkShortfall(v)}`),
    h('div', { class: 'intro-actions' }, button('Tide Pool', () => go('/pool'), 'ghost')),
    h('div', { class: 'companion-grid' }, all.map(c => {
      if (!v.owned[c.id]) return companionCard(c, { owned: false, view: v });
      const b = h('button', { class: 'chip', type: 'button', onClick: () => toggle(c.id) });
      chips.set(c.id, b);
      updateChip(c.id, b);
      const status = h('span', { role: 'status', class: 'muted small' });
      const replay = button('Replay animation', () => {
        status.textContent = '';
        playSummon(c, failed => {
          if (failed) status.textContent = 'This animation couldn’t play.';
        }, { replay: true });
      }, 'small link');
      return companionCard(c, { view: v, extra: h('div', { class: 'companion-actions' }, b,
        h('span', { class: 'muted small' }, `${P.chargesLeft(c.id)} of ${plural(P.maxCharges(c.id), 'hint')} left today`),
        replay, status) });
    })),
  ];
}
