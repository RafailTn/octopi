import { FACADE_SIZE } from './props.js';
import { savedBarrier } from './gates.js';

// Permanent workplaces share their resident's ID. Exhibits keep their own
// IDs and furniture even after someone moves in.
// The first 13 facades are on exteriors.webp, the rest on annexes.webp.
function workplace(island,key,id,name,cell,interior,exhibit) {
  return {island,key,id,name,cell,existing:cell===null,exhibit,
    size:cell===null ? undefined : FACADE_SIZE,interior:{id,...interior}};
}

// Each backdrop is named after its room ID. The furniture atlas is shared.
// The host's side and row determine the opposing table and collision tiles.
export const buildings = [
  workplace('foundations','x0','fen','Lighthouse',null,{
    cell:0,left:true,row:6,motion:'fire',
    station:{beat:'knocking/wreck',name:'Lighthouse well',
      look:'A brass pipe runs down the shaft. A sounding line hangs from the crank.'},
  }),
  workplace('foundations','0','net','Net Mender’s Shed',0,{
    cell:1,left:false,row:7,
    station:{beat:'voyage/pins',name:'Chart table',
      look:'Two pinholes pierce the chart. The lamplight catches a smear of sealing wax.'},
  }),
  workplace('foundations','x2','post','Drowned Post Office',1,{
    cell:13,left:true,row:7,motion:'rain',
  }),
  workplace('foundations','h','bottle','Bottle Merchant’s Glasshouse',2,{
    cell:9,left:false,row:6,motion:'rain',
  }),
  workplace('foundations','1','widow','Widow’s Cottage',3,{
    cell:2,left:true,row:7,
    station:{beat:'nine/bundle',name:'Writing desk',
      look:'The papers lie face down beneath the lamp. One corner has been folded nine times.'},
  }),
  workplace('maths','x0','window','Frost Lookout',null,{
    cell:3,left:true,row:6,
    station:{beat:'window/pane',name:'Observatory window',
      look:'The brass catches turn in their sockets. A single pane looks down on the village.'},
  }),
  workplace('maths','0','apprentice','Clockmaker’s Workshop',4,{
    cell:8,left:false,row:6,
  }),
  workplace('maths','5','neris','Neris’s Cabin',5,{
    cell:14,left:true,row:7,motion:'fire',
  }),
  workplace('maths','8','cartographer','Cartographer’s Map Room',6,{
    cell:1,left:false,row:6,
  }),
  workplace('maths','1','prism','Prism Polishing Studio',7,{
    cell:15,left:true,row:6,
  }),
  workplace('maths','h','astronomer','Harbour Star House',13,{
    cell:5,left:true,row:7,
  }),
  workplace('maths','2','miner','Miner’s Lodge',14,{
    cell:14,left:false,row:6,
  }),
  workplace('maths','4','pilgrim','Wayfarer’s Rest',15,{
    cell:1,left:true,row:6,
  }),
  workplace('maths','7','pockets','Lost Property Office',16,{
    cell:13,left:false,row:7,
  }),
  workplace('maths','9','snow','Snow Sculptor’s Studio',17,{
    cell:15,left:true,row:7,
  }),
  workplace('modelling','7','garden','Seed Nursery',null,{
    cell:10,left:true,row:7,motion:'spores',
  }),
  workplace('modelling','0','mould','Mould Workshop',8,{
    cell:11,left:false,row:6,motion:'fire',
  }),
  workplace('modelling','1','shepherd','Rain Nave',null,{
    cell:4,left:false,row:7,motion:'spores',
    station:{beat:'cathedral/roof',name:'Roof braces',
      look:'Ropes loop around three hollow ribs. A low note travels along the broadest one.'},
  }),
  workplace('modelling','x0','counter','Gauge House',null,{
    cell:12,left:true,row:6,motion:'spores',
  }),
  workplace('modelling','6','nurse','Kiln Nurse’s Cottage',9,{
    cell:11,left:true,row:7,motion:'fire',
  }),
  workplace('modelling','h','name','Naming House',18,{
    cell:11,left:false,row:6,motion:'spores',
  }),
  workplace('modelling','2','bellpress','Bell Press',19,{
    cell:2,left:true,row:6,
  },{
    resident:'crier',after:'footprints/trail',
    name:'Stamping desk', action:'Slip a leaf under the stamp',
    look:'A jar of red ink stands open. Someone has swept a pile of stamped orchard leaves under the desk.',
    result:'The bell trembles. A village signs your leaf in red, right down to the little break in the last loop.',
    restored:'You wait a whole watch. A caterpillar crosses the leaf, leaving the only mark.',
  }),
  workplace('modelling','3','archive','Weather Archive',20,{
    cell:5,left:false,row:7,motion:'rain',
  },{
    resident:'student',after:'children/bed',
    name:'Forecast book', action:'Unfold the last village',
    look:'The book awards a gold star for every correct forecast. One page is folded into a narrow boat.',
    result:'Inside the folds, the tallest row of gold stars ends in a blur of rain. The forecast for this village was sunshine.',
    restored:'The boat carries a note in fresh ink. “We leave one village folded until we’ve written our forecasts. This time we packed coats.”',
  }),
  workplace('modelling','5','casting','Casting Library',21,{
    cell:11,left:true,row:6,motion:'spores',
  },{
    resident:'tired',after:'footprints/trail',
    name:'Clay listening post', action:'Pluck the golden thread',
    look:'A fine thread passes through the foot of a clay figure. It runs along the wall and disappears into a row of pots.',
    result:'Three pots answer in different keys. You put a hand on the smallest one and feel the others humming through the clay.',
    restored:'A sleepy voice travels up the thread. “If that’s the Foundry, I’m still on holiday.” The little pot chuckles against your palm.',
  }),
  workplace('causal','4','hospital','Transfer Ward',null,{
    cell:7,left:false,row:6,
    station:{beat:'blanket/return',name:'Receiving ledger',
      look:'A length of striped cloth holds the receiving book open at the crossings.'},
  }),
  workplace('causal','h','scribe','Scribe’s Office',10,{
    cell:13,left:true,row:7,
  }),
  workplace('causal','2','clerk','Court of Petitions',null,{
    cell:6,left:false,row:6,
    station:{beat:'plans/outside',name:'Hearing desk',
      look:'From this side of the door the chalk lines end at the threshold.'},
  }),
  workplace('causal','3','village','Village Infirmary',11,{
    cell:7,left:true,row:6,
  }),
  workplace('causal','0','rain','Reservoir Watch House',12,{
    cell:5,left:false,row:7,motion:'rain',
    station:{beat:'bell/timeline',name:'Watch desk',
      look:'The night book lies open beside the bell. Each watch has left a slip between the pages.'},
  }),
];

const byId = new Map(buildings.map(b => [b.id,b]));
export const buildingFor = id => byId.get(id);

// Derive occupancy from the original quest records on every voyage. Clearing
// the trail can precede access to the Vault, so the two moves are independent.
const homes = new Map(buildings.map(b => [b.exhibit?.resident ?? b.id,b]));
export function residentBuilding(id,state) {
  const b=homes.get(id);
  if(!b?.exhibit)return b;
  if(state?.game?.quests?.stories?.done?.[b.exhibit.after] &&
     savedBarrier(state,b.island,Number(b.key))<0)return b;
}

export function facadeSprite(art,id) {
  const {cell}=buildingFor(id);
  return cell<13 ? art.exteriors?.[cell] : art.annexes?.[cell-13];
}
