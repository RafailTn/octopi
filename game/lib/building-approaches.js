import { THEMES } from './islands.js';
import { distances, findPath, TILE } from './worldgen.js';

const maxSpur=6;

// Evaluate a potential front door without moving anything. The route starts
// on its south step and ends just before the existing road. Keep the whole
// approach in view in front of the building, even at a bend in the road.
export function makeApproachPlanner(map) {
  const {tiles,region,width}=map;
  const taken=new Set();
  const reserve=(x,y)=>taken.add(y*width+x);
  for(const p of [...map.objects,...map.props,map.spawn,map.harbourSlot,...map.districts.flatMap(d=>d.gate)]) {
    reserve(p.x,p.y);
    if(p.slot) reserve(p.slot.x,p.slot.y);
    if(p.kind==='monster') for(let dx=-2;dx<=2;dx++) reserve(p.x+dx,p.y+1);
  }
  const road=(x,y)=>tiles[y]?.[x]===TILE.PATH || tiles[y]?.[x]===TILE.FLOOR;
  // Some bridges end in a few flagstones separated from the square by
  // grass. A spur should meet the district network, not a loose fragment.
  const network=distances(map,(x,y)=>!road(x,y) || taken.has(y*width+x),map.rooms.map(r=>r.centre));
  const linked=(x,y)=>network[y*width+x]>=0;
  // Don't lead a player through the wings of a boss hall, under another
  // roof or behind a roadside exhibit, even if the ground is walkable.
  for(const s of map.structures)
    for(let y=Math.floor(s.y-s.size);y<=Math.floor(s.y);y++)
      for(let x=Math.floor(s.x-s.size/2);x<s.x+s.size/2;x++) reserve(x,y);

  const dry=new Set([TILE.GRASS,TILE.SAND,TILE.FLOWER]);
  return door=>{
    const step={x:door.x,y:door.y+1}, room=region[door.y][door.x];
    const blocked=(x,y)=>y<step.y || Math.abs(x-step.x)+y-step.y>maxSpur ||
      region[y]?.[x]!==room || taken.has(y*width+x) ||
      (!road(x,y) && (!dry.has(tiles[y][x]) || tiles[y+1]?.[x]===TILE.TREE));
    if(blocked(step.x,step.y)) return null;
    if(linked(step.x,step.y)) return [];
    const path=findPath(map,step,linked,blocked);
    if(!path || path.length>maxSpur) return null;
    return [step,...path.slice(0,-1)].filter(p=>!road(p.x,p.y));
  };
}

export function connectBuildingApproaches(map) {
  const plan=makeApproachPlanner(map);
  const surface=TILE[THEMES[map.theme].road];
  const doors=[...map.objects.filter(o=>o.kind==='building'),...map.props.filter(o=>o.buildingId)];
  for(const door of doors) {
    const path=plan(door);
    if(path) for(const {x,y} of path) map.tiles[y][x]=surface;
  }
}
