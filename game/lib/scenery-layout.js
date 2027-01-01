import { sceneryExtent, TILE as T } from './worldgen.js';
import { choosePlant, tallestPlant } from './flora.js';

// Keep the same variation across camera moves, zooms and island revisits.
export const noise = (x, y, k = 0) => {
  let n = (x * 374761393 + y * 668265263 + k * 2147483647) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

const wet = t => t===T.WATER || t===T.SHALLOW || t===T.PLANK;
const gap = .04;
const reach = Math.ceil(tallestPlant);

// The front plant can finish below its neighbour, or both can fit side
// by side. Keep the smaller one's scale when there is space for it.
function separate(a,b) {
  const across = Math.abs(a.x-b.x)-gap;
  const below = Math.abs(a.y-b.y)-gap;
  const front = a.y>b.y ? a : b;
  if (front.size<=below || (a.size+b.size)/2<=across) return;
  if (below>=across) front.size=below;
  else {
    a.size=Math.min(a.size,2*across-Math.min(b.size,across));
    b.size=Math.min(b.size,2*across-Math.min(a.size,across));
  }
}

// Fit a crown around a fixed silhouette without moving its collision tile.
function clear(p,x,y,size) {
  if (p.y<=y-size) return;
  const across = 2*Math.abs(p.x-x)-size-2*gap;
  p.size = Math.min(p.size,Math.max(across,p.y-y-gap));
}

// A pair of evenly split plots can be too small for either tree to mature.
// Reserve a tile for low growth, then give first choice to the clearest
// plots. A stable tie-break keeps an entire row from leaning the same way.
function plantGroves(map,rows,plots) {
  for (const plot of plots) {
    const {x,y,p}=plot;
    for (let j=y-reach;j<=y+reach;j++) for (let i=x-reach;i<=x+reach;i++) {
      const tile=map.tiles[j]?.[i];
      if (Math.abs(i-x)<=1 && Math.abs(j-y)<=1 &&
          (tile===T.WATER || tile===T.SHALLOW || tile===T.SAND)) plot.habitat='shore';
      if (tile!==T.TREE || (i===x && j===y)) continue;
      const q=rows[j][i];
      clear(p,q.x,q.y,Math.min(1,q.size));
      plot.neighbours.push({q,near:(i-x)**2+(j-y)**2<=10});
    }
  }
  plots.sort((a,b)=>b.p.size-a.p.size || a.rank-b.rank);
  for (const {x,y,p,habitat,neighbours} of plots) {
    const nearby=new Set();
    for (const {q,near} of neighbours) {
      if (!q.plant) continue;
      clear(p,q.x,q.y,q.size);
      if (near) nearby.add(q.plant);
    }
    p.plant=choosePlant(map.climate,p.size,habitat,nearby,noise(x,y,418));
    p.size=Math.min(p.size,p.plant.size);
  }
}

// Build once, in tile units. Drawing and depth sorting both use the same
// root position, even on a sloping bank or a tightly packed ridge.
export function sceneryLayout(map,residents=[]) {
  const rows = map.tiles.map(row=>new Array(row.length));
  const plots=[];
  for (const [y,row] of map.tiles.entries()) for (let x=0;x<row.length;x++) {
    const t=row[x], tree=t===T.TREE, reed=t===T.REED;
    if (!tree && !reed && t!==T.ROCK && t!==T.WALL) continue;
    const left=wet(row[x-1]), right=wet(row[x+1]);
    const bank=left || right || wet(map.tiles[y+1]?.[x]);
    const broadRoots = tree && map.climate==='tropic' && (left || right);
    const dx = bank ? (Number(left)-Number(right))*(broadRoots ? .18 : .12)
      : (noise(x,y,43)-.5)*(reed ? .28 : .15);
    const foot = bank ? (broadRoots ? .58 : .65) : .94-noise(x,y,84)*(reed ? .16 : .09);
    // Reserve room for a mature crown. The plant is chosen once we know
    // how much of that space is clear of paths, neighbours and residents.
    let size = tree ? tallestPlant : reed ? .49+noise(x,y,23)*.49 : t===T.WALL ? .96 : 1.17;
    // Broad roots and boulder bases need extra room along a cut bank.
    // Alpine trees have narrow trunks along the canal banks.
    if (bank) {
      if (broadRoots) size=Math.min(size,left && right ? .75 : 1.04);
      else if (!tree) size=Math.min(size,.96);
      else if (map.climate!=='alpine') size=Math.min(size,left || right ? 1.14 : 1.55);
    }
    const p = {x:x+.5+dx, y:y+foot, size, flip:noise(x,y,115)<.5};
    if (tree) {
      plots.push({x,y,p,habitat:'inland',rank:noise(x,y,59),neighbours:[]});
      for (const s of map.occupiedArt) clear(p,s.x,s.y,s.size);
    } else {
      const extent = sceneryExtent[t] ?? 1; // low gate stones stay in their own tile
      p.size=Math.min(p.size,extent+foot-1,extent-2*Math.abs(dx));
    }
    for (let j=Math.max(0,y-reach);j<=y;j++) for (let i=x-2;i<=x+2;i++) {
      const neighbour=rows[j][i];
      const tile=map.tiles[j][i];
      if (neighbour && !(tree && tile===T.TREE)) separate(p,neighbour);
      if (tile===T.PATH || tile===T.FLOOR || tile===T.PLANK) clear(p,i+.5,j+.9,.8);
    }
    rows[y][x]=p;
  }
  // Resident workplaces depend on the save. Keep them clear without
  // changing either the generated island or the available walking routes.
  for (const o of residents) {
    for (let y=o.y-1;y<=o.y+reach;y++) for (let x=o.x-3;x<=o.x+3;x++) {
      const p=rows[y]?.[x];
      if (!p) continue;
      clear(p,o.x+.5,o.y+.86,o.id==='fern' ? .81 : 1.28);
      if (o.station) clear(p,o.x+.5+(o.cell%2 ? .56 : -.56),o.y+.81,.78);
    }
  }
  plantGroves(map,rows,plots);
  return rows;
}
