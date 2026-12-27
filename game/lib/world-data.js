import { territories, posts } from './territories.js';
import { HALLS, ROSTERS } from './battle.js';
// Turns the course into the input of worldgen.generate for one island. Pure.

export const ISLAND_ORDER = ['foundations', 'maths', 'modelling', 'causal'];

// track: a track from content/course.js. deps: { tracks, unitEntries, cases }.
export function islandInput(track, { tracks, unitEntries, cases }) {
  const units = track.units.map(u => ({ title: u.title, entries: unitEntries(track, u).filter(Boolean).map(e => ({ id: e.id, linked: Boolean(e.linked) })) }));
  const owned = new Set(units.flatMap(u => u.entries.filter(e => !e.linked).map(e => e.id)));
  const lessonIds = new Set(tracks.flatMap(t => t.units.flatMap(u => u.lessons.map(l => l.id || l.ref))));
  const caseIds = Object.keys(cases).filter(id => owned.has(id));
  // Investigations that belong to no lesson wait in the first island's harbour.
  const extraCases = track.id === tracks[0].id ? Object.keys(cases).filter(id => !lessonIds.has(id)) : [];
  const halls = HALLS[track.id]?.map(([key,title],index) => {
    const boss = ROSTERS[track.id][index];
    return { kind:'monster', id:boss.id, name:boss.name, index, key, title, regions:territories[track.id][index] };
  });
  return [{ id: track.id, units }, { caseIds, extraCases, halls, posts:posts[track.id] }];
}
