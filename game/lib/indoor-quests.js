import { beatKey } from './quests.js';
import { buildingFor, buildings } from './buildings.js';

// Route by beat, never by district. A single landmark can hold an outdoor
// shortcut and an indoor puzzle without sharing either interaction.
export const furnitureBeat = id => buildingFor(id)?.interior.station?.beat;
export const furnitureName = id => buildingFor(id)?.interior.station?.name;
export const furnitureTarget = id => 'furniture:'+id;
const targets = new Map(buildings.filter(b=>b.interior.station)
  .map(b=>[b.interior.station.beat,furnitureTarget(b.id)]));
export const questTarget = (t,s) => targets.get(beatKey(t,s)) ?? s.at;
