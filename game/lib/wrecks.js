import { TILE } from './worldgen.js';

// Waterlines are relative to the shore of each room. Keep clear of the
// crossings, even if a future island layout moves a bridge into this cove.
export function wrecksFor(map) {
  if (map.track !== 'foundations') return [];
  const coast = key => map.rooms.find(r=>r.key===key).land;
  const point=coast('x0'), flats=coast('x1'), station=coast('x2');
  const sites=[
    {x:point.x1+2.5,y:point.y0+6.05,size:5.7,exposed:.65,flip:false},
    {x:point.x0-3.6,y:point.y0+13,size:6.6,exposed:.52,flip:true},
    {x:flats.x0-3.3,y:flats.y0+14,size:6.9,exposed:.8,flip:false},
    {x:station.x1+4.5,y:station.y0+14,size:6.4,exposed:.61,flip:true}
  ];
  return sites.filter(({x,y,size,exposed})=>{
    for(let j=Math.floor(y-size*exposed);j<=Math.floor(y+.8);j++)
      for(let i=Math.floor(x-size/2);i<=Math.floor(x+size/2);i++)
        if(map.tiles[j]?.[i]!==TILE.WATER)return false;
    return true;
  });
}

// Wrecks stay fixed on the seabed. Break the reflection into drifting
// strips and let foam pass in front of the timbers at the waterline.
export function drawWreck(g, image, wreck, T, time, light) {
  const {x,y,size,exposed,flip}=wreck;
  const width=Math.round(T*size), height=Math.round(width*exposed);
  const cut=Math.floor(image.height*exposed);
  g.save();
  g.translate(Math.round(x*T),Math.round(y*T));
  if(flip)g.scale(-1,1);
  g.drawImage(image,0,0,image.width,cut,-width/2,-height,width,height);
  const step=Math.max(1,Math.round(T*.042));
  for(let i=0;i<15;i++) {
    const shift=Math.round(T*.06*Math.sin(time/730+i*2+x));
    g.globalAlpha=.37*(1-i/15);
    g.drawImage(image,0,cut-2-i*2,image.width,2,-width/2+shift,i*step,width,step);
  }
  g.globalAlpha=1;
  for(let k=0;k<23;k++){
    const swell=Math.sin(time/680+x+k*2.7);
    g.fillStyle=k%3?'#7188ac9c':'#bad7e7c9';
    g.fillRect(Math.round((k-13+swell*.24)*width/31),Math.round((k%4-1+swell)*step),
      Math.round((.12+.05*swell)*T),Math.max(1,Math.floor(step/2)));
  }
  if(exposed>.56) light(g,.415*width,(.513-exposed)*width,T*.8);
  g.restore();
}
