// Direct recruitment. The historical save field is still named gacha,
// and earned duplicate charges from earlier versions stay with their owner.
import { RARITIES, COMPANIONS, byId } from './companions.js';

export const GACHA = {starterInk: RARITIES.common.cost, dupeMax: 2, party: 3};

export const price = c => RARITIES[c.rarity].cost;
export function nextCost(owned) {
  const available = COMPANIONS.filter(c => !owned[c.id]);
  return available.length ? Math.min(...available.map(price)) : null;
}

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

// The first lesson ever finished tops ink up to one recruit.
export function starter(g) {
  if (g.starter || g.pulls > 0) { g.starter = true; return 0; }
  g.starter = true;
  const add = Math.max(0, GACHA.starterInk - g.ink);
  return earn(g, add);
}

// Recruitment is deliberate and duplicate purchases are impossible.
export function recruit(g, id) {
  const c = byId(id);
  if (!c || g.owned[id] || g.ink < price(c)) return null;
  g.ink -= price(c);
  g.pulls++;
  g.owned[id] = {n: 1};
  const joined = g.party.length < GACHA.party;
  if (joined) g.party.push(id);
  return {companion: c, rarity: c.rarity, joined};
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
