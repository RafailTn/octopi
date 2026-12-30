import { firstDesk } from './landings.js';
import { fieldKeeper, needsChange } from './territories.js';

// A completed record counts at its district guardian, including a borrowed
// record. Only a commission's home island can credit it to a boss door.
export function itinerary({ view, door, keepers, posts, guardian, ready, canOpen, done, locked, dock, newcomer }) {
  const local = keepers.filter(k => !k.linked && k.territory === view.index);
  const district = guardian ? keepers.filter(k => k.unit === guardian.unit) : [];
  const available = k => !locked(k.unit) && canOpen(k.id) && !done(k.id);
  const first = keepers.find(k => k.id === firstDesk[view.island] && available(k));
  const order = desks => desks.filter(available).sort((a,b) => Number(b === first) - Number(a === first));
  const forGuardian = ready ? [] : order(district);
  // Prefer one pair that can satisfy both objectives, where possible.
  const forDoor = view.readyForVisits || view.lap ? [] : order(local)
    .sort((a,b) => Number(forGuardian.includes(b)) - Number(forGuardian.includes(a)));
  const suggested = new Set([...forGuardian.slice(0,2), ...forDoor.slice(0,view.commissionsRequired-view.commissions)]);
  const study = keepers.find(k => available(k) && !suggested.has(k));
  const doorReachable = !locked(door.unit);
  const entrance = !view.lap && view.pending && doorReachable ? door : null;
  // A full riddle counter may still need a second visit. A completed
  // commission's desk can supply that visit or another field riddle.
  const here = posts.filter(o => fieldKeeper(o) && o.territory === view.index && !locked(o.unit)
    && (o.kind === 'scout' || canOpen(o.id)));
  const candidates = view.readyForVisits ? here : here.filter(o => !needsChange(view,o.id));
  const visit = candidates.find(o => !view.visits.includes(visitKey(o)));
  const field = forDoor.find(k => !needsChange(view,k.id)) || visit || candidates[0];
  const readyGuardian = ready ? guardian : null;
  const next = entrance || readyGuardian || newcomer ||
    (!view.lap && view.readyForVisits && !view.pending && visit) ||
    forGuardian[0] || (!view.lap && field) || guardian || dock;
  return { next, entrance, readyGuardian, doorReachable, forGuardian, forDoor, study, field };
}

export const visitKey = o => o.kind + ':' + (o.id ?? o.unit);

export function doorStatus(door, v) {
  if (door.index !== v.index) return door.index < v.position ? 'Cleared' : 'Sealed';
  if (v.lap) return v.pending ? 'Cleared · Rematch open' : 'Cleared · Optional rematch';
  return v.pending ? 'Door open' : 'Sealed';
}
