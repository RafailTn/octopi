// Passage positions are local to the inspection chamber. The dry course route
// and its guardian gates never move when the tide changes here.
const key='knocking/wreck';
export const HATCH=6;

export function readWell(q) {
  const prior=q.well;
  const water=[0,1,2].includes(prior?.water)?prior.water:2;
  const bridge=water===0 && prior?.bridge===true;
  // A flooded bridge tile or a broken save returns to the pump ledge.
  const across=bridge && prior?.pier===true && prior?.across===true;
  const draft=q.drafts?.[key];
  return {water,bridge,across,pier:prior?.pier===true,
    depth:Number.isInteger(q.depth)&&q.depth>=0&&q.depth<=8?q.depth:0,
    pick:Array.isArray(draft)?draft.filter(i=>[0,1,2].includes(i)).slice(0,3):[]};
}

export function storeWell(q,{water,bridge,across,pier,depth,pick}) {
  q.well={version:1,water,bridge,across,pier};
  q.depth=depth;
  q.drafts[key]=[...pick];
}

export function route(w) {
  const contact=w.across && w.depth===HATCH;
  return {pier:!w.across,pump:!w.across && w.water>0,
    bridge:!w.across && !w.water,cross:w.bridge && !w.water && w.pier,
    depth:w.across,strike:contact && w.pick.length<3,
    answer:contact && w.pick.length===3,undo:w.across && !!w.pick.length,
    clear:w.across && !!w.pick.length,reset:true};
}

export function operate(w,action,value) {
  if(!route(w)[action]) return w;
  switch(action) {
    case 'pier': return {...w,pier:true};
    case 'pump': return {...w,water:w.water-1};
    case 'bridge': return {...w,bridge:!w.bridge};
    case 'cross': return {...w,across:!w.across};
    case 'depth': return Number.isInteger(value)&&value>=0&&value<=8?{...w,depth:value}:w;
    case 'strike': return [0,1,2].includes(value)?{...w,pick:[...w.pick,value]}:w;
    case 'undo': return {...w,pick:w.pick.slice(0,-1)};
    case 'clear': return {...w,pick:[]};
    case 'reset': return readWell({});
    default: return w;
  }
}
