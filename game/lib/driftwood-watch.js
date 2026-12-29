// The harbour observation and the keeper's simulated watch have separate lamps.
const broken = [1,0,1,1,1,0,0,1,0,0,0,1,1,0,1,0];
export const firstWatch = Object.freeze(broken);
const repaired = [1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0];
const letters = bits=>bits.map(b=>b?'H':'T').join(' ');
export function watchNotes(restored,run) {
  const notes=[
    'First watch · bright 1, dim 0 · '+broken.join(' '),
    'Seen from the sea wall. Uneven flashes. No hull in sight. The watchman wrote “empty sea”. How far could he see through that fog?'
  ];
  if(restored) notes.push('After the repair · '+repaired.join(' '),
    'One flash every four beats. In the gaps a distress bell answers offshore. The register gives no name.');
  if(run) notes.push('Index Ray’s practice lamp · H bright, T dim · '+letters(run)+'. This is a simulation, separate from the watchman’s record.');
  return notes;
}
export function watchLamp(g,x,y,T,ms,restored,run,light) {
  const strip=run || (restored?repaired:broken);
  const i=Math.floor(ms/530)%strip.length;
  const bright=strip[i];
  const r=T*.085;
  g.fillStyle='#322435';
  g.fillRect(x-1.6*r,y-2*r,3.2*r,4*r);
  g.fillStyle=bright?'#ffebae':'#9c745a';
  g.fillRect(x-r,y-1.4*r,2*r,2.8*r);
  if(bright) light(g,x,y,T*1.35);
  if(!run) return;
  for(let n=0;n<strip.length;n++) {
    g.fillStyle=strip[n]?'#ffedb9':'#75718a';
    g.fillRect(x+(n-8)*r,y+3*r,.78*r,(strip[n]?1.7:1)*r);
  }
  g.fillStyle='#80e1e9';
  g.fillRect(x+(i-8)*r,y+5*r,r,.55*r);
}
export function skiffBerth(map) {
  if(map.track!=='foundations') return null;
  const point=map.rooms.find(r=>r.key==='x0').land;
  const flats=map.rooms.find(r=>r.key==='x1').land;
  const x=Math.floor((point.x0+point.x1)/2)+.5;
  const boat={x,y:flats.y0-.65,size:3.3};
  // The cove cuts into the Flats directly beneath the hull. Tie up on
  // the sandy point just beyond the starboard edge, clear of the surf.
  const post={x:Math.ceil(x+boat.size/2),y:flats.y0};
  return {boat,post};
}
