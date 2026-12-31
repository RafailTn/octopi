// A territory can span several gated districts. Its boss must fall before
// leaving its last district, once every keeper in the territory is reachable.
// Harbour keepers belong to district zero. Borrowed desks remain optional.
import { tracks } from '../../content/course.js';
import { LAYOUTS } from './islands.js';
import { territories, posts, postId, outpostLessons } from './territories.js';

const byLesson = new Map();
const areas = {}, districts = {};
for (const {id, units} of tracks) {
  const regions = territories[id];
  const unitOf = key => {
    const parent = key.startsWith('x') ? LAYOUTS[id].extras[Number(key.slice(1))].of : key;
    return parent === 'h' ? 0 : Number(parent);
  };
  areas[id] = regions.map(keys => ({
    last: Math.max(...keys.map(unitOf)), lessons: [], posts: [],
  }));
  districts[id] = units.map((unit, index) => {
    const lessons = unit.lessons.filter(l => !l.ref).map(l => l.id);
    for (const [offset, lesson] of lessons.entries()) {
      // Driftwood splits each of its two districts over two boss territories.
      let boss = regions.findIndex(keys => keys.includes(String(index)));
      if (id === 'foundations') {
        const firstGroup = index === 0 ? 2 : outpostLessons.foundations.x2;
        if (offset < firstGroup) boss--;
      }
      areas[id][boss].lessons.push(lesson);
      byLesson.set(lesson, { island:id, boss });
    }
    return { lessons, posts:[], bosses:areas[id].filter(a => a.last <= index).length };
  });
  for (const [key, title] of posts[id]) {
    const boss = regions.findIndex(keys => keys.includes(key));
    const post = { id:postId(id,key), title, boss };
    areas[id][boss].posts.push(post);
    districts[id][unitOf(key)].posts.push(post);
  }
}

export function commissionTerritory(island, id) {
  const entry = byLesson.get(id);
  return entry?.island === island ? entry.boss : -1;
}

export const bossArea = (island, index) => areas[island][index];

export function districtProgress(island, unit, foe, done) {
  const district = districts[island][unit];
  const missing = district.lessons.filter(id => !done(id));
  // A prior victory also covers its speaking tubes on older voyages, which
  // did not store their individual results and can no longer challenge them.
  const posts = district.posts.filter(p => p.boss > foe.monster ||
    (p.boss === foe.monster && !foe.field?.cleared?.includes(p.id)));
  const bosses = Math.max(0, district.bosses - foe.monster);
  return { missing, total:district.lessons.length, posts, bosses,
    ready:!missing.length && !posts.length && !bosses };
}
