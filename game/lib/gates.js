// Gate guardians. Within one track (one book), a district (unit) opens only
// once the checkpoint of every district before it has been passed at PASS or
// better. The first district of every track is always open, and tracks do not
// lock each other. Pure: checkpoint scores come in through best(unitKey).
//
// A locked lesson cannot be opened, even if it was started or finished
// before; its questions still come back in spaced review.

export const PASS = 0.8;

// The unit whose guardian bars unit i of `track`, or -1 when it is open.
export function barrier(track, i, best, unitKey) {
  for (let j = 0; j < i; j++) if (!((best(unitKey(track, j)) ?? 0) >= PASS)) return j;
  return -1;
}

// Journal directions and resident moves also run outside the live island.
export function savedBarrier(state,island,unit) {
  return barrier(island,unit,key=>state?.checkpoints?.[key]?.best,(id,i)=>id+'/'+i);
}

// Where a lesson is taught: its own track and unit (not a unit that links to it).
export function home(tracks, lessonId) {
  for (const t of tracks) for (const [i, u] of t.units.entries()) if (u.lessons.some(l => l.id === lessonId)) return { track: t, unit: i };
  return null;
}

// null when the lesson is open, otherwise { track, unit: the guarding unit index, title }.
export function lessonGate(tracks, lessonId, best, unitKey) {
  const at = home(tracks, lessonId);
  if (!at) return null;
  const j = barrier(at.track, at.unit, best, unitKey);
  return j < 0 ? null : { track: at.track.id, unit: j, title: at.track.units[j].title };
}
