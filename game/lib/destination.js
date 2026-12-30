import { PASS } from './gates.js';
import { districtLandmark } from './landmarks.js';
import { cases } from './concordance.js';
import { ISLANDS } from './story.js';
import { LAYOUTS } from './islands.js';
import { NAME } from './props.js';
import { residents } from './remnants.js';
import { residentName } from './resident-view.js';
import { buildingFor } from './buildings.js';
import { furnitureName } from './indoor-quests.js';

export function destination(at,state,{placeOnly=false}={}) {
  const station=at.startsWith('furniture:') ? at.slice('furniture:'.length) : null;
  const resident=residents.find(p=>p.id===(station || at));
  const building=buildingFor(resident?.id);
  const [island,home]=resident?[resident.island,resident.room]:at.split('/');
  const passed=i=>state?.checkpoints?.[island+'/'+i]?.best>=PASS;
  const moved=at==='tired' && state?.game?.battle?.foes?.modelling?.monster>=3 && [0,1,2,3].every(passed);
  const room=moved?'4':home;
  const layout=LAYOUTS[island], extra=room.startsWith('x')?layout.extras[Number(room.slice(1))]:null;
  const place=station ? furnitureName(station) : resident ? residentName(resident,state?.game?.quests?.stories?.done) :
    districtLandmark(island,room)?.name || NAME[(extra||layout.rooms[room]).landmark];
  const district=at==='tired' && !state?'The Testing Beds or the Aisle of Wandering Feet':
    extra?.name || (room==='h'?'Harbour':cases[island].names[Number(room)]);
  const words=[district,ISLANDS[island].name];
  if(!placeOnly) {
    if(building && building.name!==district.replace(/^The /,'')) words.unshift(building.name);
    words.unshift(place);
  }
  const unit=Number(extra?.of ?? room);
  if(state) for(let i=0;i<unit;i++) if(!passed(i)) {
    words.push('First pass the guardian at '+cases[island].names[i]);
    break;
  }
  return words.join(' · ');
}
