import { FACADE_SIZE } from './props.js';

// The resident's permanent ID links a facade, its room and saved stories.
// A null exterior cell reuses the district landmark. Keep these coordinates
// in the resident's original district so an errand never changes gates.
function workplace(island,key,id,name,cell,interior) {
  return {island,key,id,name,cell,existing:cell===null,
    size:cell===null ? undefined : FACADE_SIZE,interior:{id,...interior}};
}

// Each backdrop is named after its occupant. The furniture atlas is shared.
// The host's side and row determine the opposing table and collision tiles.
export const buildings = [
  workplace('foundations','x0','fen','Lighthouse',null,{
    cell:0,left:true,row:6,motion:'fire',
    station:{beat:'knocking/wreck',name:'Lighthouse well',
      look:'A brass pipe runs down the shaft. A sounding line hangs from the crank.'},
  }),
  workplace('foundations','x1','net','Net Mender’s Shed',0,{
    cell:1,left:false,row:7,motion:'lantern',
    station:{beat:'voyage/pins',name:'Chart table',
      look:'Two pinholes pierce the chart. The lamplight catches a smear of sealing wax.'},
  }),
  workplace('foundations','x2','post','Drowned Post Office',1,{
    cell:13,left:true,row:7,motion:'rain',
  }),
  workplace('foundations','x0','bottle','Bottle Merchant’s Glasshouse',2,{
    cell:9,left:false,row:6,motion:'rain',
  }),
  workplace('foundations','1','widow','Widow’s Cottage',3,{
    cell:2,left:true,row:7,motion:'lantern',
    station:{beat:'nine/bundle',name:'Writing desk',
      look:'The papers lie face down beneath the lamp. One corner has been folded nine times.'},
  }),
  workplace('maths','x0','window','Frost Lookout',null,{
    cell:3,left:true,row:6,motion:'dome',
    station:{beat:'window/pane',name:'Observatory window',
      look:'The brass catches turn in their sockets. A single pane looks down on the village.'},
  }),
  workplace('maths','0','apprentice','Clockmaker’s Workshop',4,{
    cell:8,left:false,row:6,motion:'gear',
  }),
  workplace('maths','5','neris','Neris’s Cabin',5,{
    cell:14,left:true,row:7,motion:'fire',
  }),
  workplace('maths','8','cartographer','Cartographer’s Map Room',6,{
    cell:1,left:false,row:6,motion:'lantern',
  }),
  workplace('maths','1','prism','Prism Polishing Studio',7,{
    cell:15,left:true,row:6,motion:'gear',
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
  workplace('causal','4','hospital','Transfer Ward',null,{
    cell:7,left:false,row:6,motion:'lantern',
    station:{beat:'blanket/return',name:'Receiving ledger',
      look:'A length of striped cloth holds the receiving book open at the crossings.'},
  }),
  workplace('causal','h','scribe','Scribe’s Office',10,{
    cell:13,left:true,row:7,motion:'lantern',
  }),
  workplace('causal','2','clerk','Court of Petitions',null,{
    cell:6,left:false,row:6,motion:'lantern',
    station:{beat:'plans/outside',name:'Hearing desk',
      look:'From this side of the door the chalk lines end at the threshold.'},
  }),
  workplace('causal','3','village','Village Infirmary',11,{
    cell:7,left:true,row:6,motion:'lantern',
  }),
  workplace('causal','0','rain','Reservoir Watch House',12,{
    cell:5,left:false,row:7,motion:'rain',
    station:{beat:'bell/timeline',name:'Watch desk',
      look:'The night book lies open beside the bell. Each watch has left a slip between the pages.'},
  }),
];

const homes = new Map(buildings.map(b => [b.id,b]));
export const buildingFor = id => homes.get(id);
