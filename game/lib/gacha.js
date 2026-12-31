// The Tide Pool uses ink earned in the game. The caller supplies the random
// source so the guarantee, odds and duplicate rewards can be tested exactly.
import { RARITIES, COMPANIONS, byId } from './companions.js';

export const GACHA = {
  cost: 10,
  first: 'bernoulli', // A rare companion who can help with the first commission.
  rates: { legendary: 0.05, rare: 0.25 }, // The remaining 70% are common.
  pity: 30,
  dupeMax: 2,
  dupeRefund: { common: 3, rare: 5, legendary: 7 },
  party: 3,
};

export const INK_REWARDS = { post: 1, boss: 5 };
const pools = Object.fromEntries(Object.keys(RARITIES).map(rarity =>
  [rarity, COMPANIONS.filter(c => c.rarity === rarity)]));

export function fresh() {
  return { ink: 0, earned: 0, starter: false, pulls: 0, sinceLegendary: 0, protection: {}, owned: {}, party: [], charges: { date: '', used: {} } };
}

export function normalise(g) {
  const f = fresh();
  if (!g || typeof g !== 'object') return f;
  const owned = { ...g.owned };
  // A returning party from a save without a summon counter already has a starter.
  const pulls = g.pulls ?? Object.keys(owned).length;
  // Old saves have copy counts but no record of the order of the draws.
  const protection = {};
  for (const [rarity, pool] of Object.entries(pools)) {
    if (g.protection?.[rarity] === true && pool.some(c => owned[c.id]?.n > 1) && pool.some(c => !owned[c.id]))
      protection[rarity] = true;
  }
  return { ...f, ...g, owned, pulls, protection, party: (g.party || []).filter(id => byId(id) && owned[id]), charges: g.charges?.used ? g.charges : f.charges };
}

export const upgrades = (g, id) => Math.min(GACHA.dupeMax, (g.owned[id]?.n ?? 1) - 1);
export const fullyUpgraded = g => COMPANIONS.every(c => upgrades(g, c.id) === GACHA.dupeMax);

export function earn(g, n) {
  if (!(n > 0)) return 0;
  g.ink += n;
  g.earned += n;
  return n;
}

// The first completed lesson tops ink up to one summon.
export function starter(g) {
  if (g.starter || g.pulls > 0) { g.starter = true; return 0; }
  g.starter = true;
  const add = Math.max(0, GACHA.cost - g.ink);
  return earn(g, add);
}

function roll(g, rng) {
  if (g.sinceLegendary >= GACHA.pity - 1) return 'legendary';
  const u = rng.uniform();
  if (u < GACHA.rates.legendary) return 'legendary';
  return u < GACHA.rates.legendary + GACHA.rates.rare ? 'rare' : 'common';
}

export function pull(g, rng) {
  if (g.ink < GACHA.cost || fullyUpgraded(g)) return null;
  let companion;
  if (g.pulls === 0) companion = byId(GACHA.first);
  else {
    const rarity = roll(g, rng);
    // Protection changes only the scientist selected within the rolled tier.
    const pool = g.protection[rarity] ? pools[rarity].filter(c => !g.owned[c.id]) : pools[rarity];
    companion = pool[rng.int(pool.length)];
  }
  const { id, rarity } = companion;
  g.ink -= GACHA.cost;
  g.pulls++;
  g.sinceLegendary = rarity === 'legendary' ? 0 : g.sinceLegendary + 1;
  const copies = g.owned[id]?.n ?? 0;
  g.owned[id] = { n: copies + 1 };
  const duplicate = copies > 0;
  if (duplicate && pools[rarity].some(c => !g.owned[c.id])) g.protection[rarity] = true;
  else delete g.protection[rarity];
  const joined = !duplicate && g.party.length < GACHA.party;
  if (joined) g.party.push(id);
  const extraCharge = duplicate && copies <= GACHA.dupeMax;
  const refund = duplicate && !extraCharge ? earn(g, GACHA.dupeRefund[rarity]) : 0;
  return { companion, rarity, duplicate, extraCharge, refund, joined };
}

export function setParty(g, ids) {
  const out = [];
  for (const id of ids) if (g.owned[id] && byId(id) && !out.includes(id) && out.length < GACHA.party) out.push(id);
  g.party = out;
  return out;
}

export function maxCharges(g, id) {
  const c = byId(id), o = g.owned[id];
  if (!c || !o) return 0;
  return RARITIES[c.rarity].charges + upgrades(g, id);
}

function rollCharges(g, today) {
  if (g.charges.date !== today) g.charges = { date: today, used: {} };
}

export function chargesLeft(g, id, today) {
  rollCharges(g, today);
  return Math.max(0, maxCharges(g, id) - (g.charges.used[id] || 0));
}

// Use one of today's charges. Returns false when none is left.
export function spendCharge(g, id, today) {
  if (chargesLeft(g, id, today) <= 0) return false;
  g.charges.used[id] = (g.charges.used[id] || 0) + 1;
  return true;
}
