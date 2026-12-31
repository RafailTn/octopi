import { firstDesk } from './landings.js';
import { fieldKeeper, needsChange } from './territories.js';

// A borrowed record remains useful for study and the district casebook.
// Its home island owns the keeper requirement.
export function itinerary({ view, door, keepers, posts, guardian, ready, canOpen, done, locked, dock, newcomer }) {
  const local = keepers.filter(k => !k.linked && k.territory === view.index);
  const district = guardian ? keepers.filter(k => !k.linked && k.unit === guardian.unit) : [];
  const available = k => !locked(k.unit) && canOpen(k.id) && !done(k.id);
  const first = keepers.find(k => k.id === firstDesk[view.island] && available(k));
  const order = desks => desks.filter(available).sort((a,b) => Number(b === first) - Number(a === first));
  const forGuardian = ready ? [] : order(district);
  // Prefer accessible desks that also count toward the next gate.
  const forDoor = view.readyForVisits || view.lap ? [] : order(local)
    .sort((a,b) => Number(forGuardian.includes(b)) - Number(forGuardian.includes(a)));
  const suggested = new Set([...forGuardian, ...forDoor]);
  const study = keepers.find(k => available(k) && !suggested.has(k));
  const doorReachable = !locked(door.unit);
  const entrance = !view.lap && view.pending && doorReachable ? door : null;
  // A full riddle counter may still need a second visit. A completed
  // commission's desk can supply that visit or another field riddle.
  const here = posts.filter(o => fieldKeeper(o) && o.territory === view.index && !locked(o.unit)
    && (o.kind === 'scout' || canOpen(o.id)));
  const candidates = !view.fieldAvailable ? here : here.filter(o => !needsChange(view,o.id));
  const visit = candidates.find(o => !view.visits.includes(visitKey(o)));
  const tubes = here.filter(k => view.missingPosts.some(p => p.id===k.id));
  const post = tubes.find(k => !needsChange(view,k.id)) || (tubes.length ? candidates[0] : null);
  const field = forDoor[0] || post || (view.lap || view.readyForVisits ? visit || candidates[0] : null);
  const readyGuardian = ready ? guardian : null;
  const next = entrance || readyGuardian || newcomer ||
    (!view.lap && view.readyForVisits && !view.pending && visit) ||
    forDoor[0] || post || forGuardian[0] || (!view.lap && field) || guardian || dock;
  return { next, entrance, readyGuardian, doorReachable, forGuardian, forDoor, tubes, study, field };
}

export const visitKey = o => o.kind + ':' + (o.id ?? o.unit);

export function doorStatus(door, v) {
  if (door.index !== v.index) return door.index < v.position ? 'Cleared' : 'Sealed';
  if (v.lap) return v.pending ? 'Cleared · Rematch open' : 'Cleared · Optional rematch';
  return v.pending ? 'Door open' : 'Sealed';
}
