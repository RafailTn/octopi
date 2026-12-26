// Ink, the Tide Pool and the party. Pure: the random source and the date are
// passed in. Ink is only ever earned by studying; there is nothing to buy.

import { COMPANIONS, RARITIES, byId } from './companions.js';

export const GACHA = {
  cost: 10,
  starterInk: 10,          // finishing the first lesson guarantees one pull
  first: 'bernoulli',      // the first pull is always this rare companion of the first unit's type
  rates: { legendary: 0.05, rare: 0.25 },   // the rest are common
  pity: 30,                // a legendary at least once in this many pulls
  dupeMax: 2,              // extra daily charges from duplicates
  dupeRefund: 3,           // ink back for a duplicate past that
  party: 3,
};

export function fresh() {
  return { ink: 0, earned: 0, starter: false, pulls: 0, sinceLegendary: 0, owned: {}, party: [], charges: { date: '', used: {} } };
}

export function normalise(g) {
  const f = fresh();
  if (!g || typeof g !== 'object') return f;
  return { ...f, ...g, owned: { ...(g.owned || {}) }, party: (g.party || []).filter(id => byId(id) && g.owned?.[id]), charges: g.charges?.used ? g.charges : f.charges };
}

export function earn(g, n) {
  if (!(n > 0)) return 0;
  g.ink += n;
  g.earned += n;
  return n;
}

// The first lesson ever finished tops ink up to one pull.
export function starter(g) {
  if (g.starter || g.pulls > 0) { g.starter = true; return 0; }
  g.starter = true;
  const add = Math.max(0, GACHA.starterInk - g.ink);
  return earn(g, add);
}

const pool = rarity => COMPANIONS.filter(c => c.rarity === rarity);

function roll(g, rng) {
  if (g.sinceLegendary >= GACHA.pity - 1) return 'legendary';
  const u = rng.uniform();
  return u < GACHA.rates.legendary ? 'legendary' : u < GACHA.rates.legendary + GACHA.rates.rare ? 'rare' : 'common';
}

// One pull. Returns null without enough ink, else
// { companion, rarity, duplicate, extraCharge, refund, joined }.
export function pull(g, rng) {
  if (g.ink < GACHA.cost) return null;
  g.ink -= GACHA.cost;
  let c;
  if (g.pulls === 0) c = byId(GACHA.first);
  else {
    const list = pool(roll(g, rng));
    c = list[rng.int(list.length)];
  }
  g.pulls++;
  g.sinceLegendary = c.rarity === 'legendary' ? 0 : g.sinceLegendary + 1;
  const had = g.owned[c.id];
  let extraCharge = false, refund = 0, joined = false;
  if (!had) {
    g.owned[c.id] = { n: 1 };
    if (g.party.length < GACHA.party) { g.party.push(c.id); joined = true; }
  } else {
    had.n++;
    if (had.n - 1 <= GACHA.dupeMax) extraCharge = true;
    else refund = earn(g, GACHA.dupeRefund);
  }
  return { companion: c, rarity: c.rarity, duplicate: Boolean(had), extraCharge, refund, joined };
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
  return RARITIES[c.rarity].charges + Math.min(GACHA.dupeMax, o.n - 1);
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
