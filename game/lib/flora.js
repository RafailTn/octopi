// Each row of flora.png runs from low plants to full crowns. The original
// trees and the Reef's great mushroom keep their own atlas cells.
// The traveller stands about 1.4 tiles tall. Allow for the clear margins
// on each cell when setting the height of its painted silhouette.
const plants = {
  coast: [
    {name:'Sea thrift',     cell:0, size:.8, habitat:'shore'},
    {name:'Sea holly',      cell:1, size:.95},
    {name:'Sea buckthorn',  cell:2, size:1.48, habitat:'inland'},
    {name:'Lichen snag',    cell:3, size:1.88, habitat:'shore'},
    {name:'Shore pine',     cell:4, size:2.48, habitat:'shore', leaves:true},
    {name:'Silver willow',  cell:5, size:2.87, leaves:true},
    {name:'Bare tree',      cell:8, size:2.73, habitat:'inland', sheet:'places'},
  ],
  alpine: [
    {name:'Edelweiss',      cell:6, size:.72},
    {name:'Heather',        cell:7, size:1, habitat:'inland'},
    {name:'Dwarf juniper',  cell:8, size:1.72, habitat:'inland'},
    {name:'Frost fern',     cell:9, size:1.34, habitat:'shore'},
    {name:'White birches',  cell:10, size:2.65, habitat:'shore'},
    {name:'Rowan',          cell:11, size:2.48},
    {name:'Snow spruce',    cell:9, size:2.75, habitat:'inland', sheet:'places'},
  ],
  tropic: [
    {name:'Shelf fungi',    cell:12, size:.86, habitat:'inland'},
    {name:'Cup fungi',      cell:13, size:.67, habitat:'shore'},
    {name:'Fiddleheads',    cell:14, size:1.02},
    {name:'Pitcher plant',  cell:15, size:1.55, habitat:'shore'},
    {name:'Tree fern',      cell:16, size:2.48, habitat:'inland', leaves:true},
    {name:'Bell caps',      cell:17, size:1.91},
    {name:'Mangrove',       cell:10, size:2.6, habitat:'shore', sheet:'places', leaves:true},
    {name:'Giant fungus',   cell:2, size:2.73, habitat:'inland', sheet:'relics'},
  ],
  arid: [
    {name:'Agave',          cell:18, size:.96, habitat:'shore'},
    {name:'Barrel cacti',   cell:19, size:.85, habitat:'inland'},
    {name:'Prickly pear',   cell:20, size:1.72, habitat:'inland'},
    {name:'Bougainvillea',  cell:21, size:1.83},
    {name:'Dragon tree',    cell:22, size:2.62, habitat:'inland'},
    {name:'Olive',          cell:23, size:2.52},
    {name:'Palm',           cell:11, size:2.81, habitat:'shore', sheet:'places'},
  ],
};

export const tallestPlant = Math.max(...Object.values(plants).flat().map(p=>p.size));

// Give the few clearings that can support a canopy to a mature species
// when possible. Keep the same habitat and variety rules for both tiers.
export function choosePlant(climate,room,habitat,nearby,roll) {
  const species=plants[climate];
  const fit=species.filter(p=>p.size<=room);
  // A future map may have a gap tighter than even the smallest clump.
  if (!fit.length) fit.push(species.reduce((a,b)=>a.size<b.size ? a : b));
  const fresh=fit.filter(p=>!nearby.has(p));
  const canopy=fresh.filter(p=>p.size>2);
  const choices=canopy.length ? canopy : fresh.length ? fresh : fit;
  const weight=p=>p.size**2*(p.habitat===habitat ? 2 : 1);
  let pick=roll*choices.reduce((sum,p)=>sum+weight(p),0);
  return choices.find(p=>(pick-=weight(p))<0) ?? choices.at(-1);
}
