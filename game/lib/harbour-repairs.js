// Native display pixels, including the ink at each edge of a support.
// The one-pixel fringe stays under the foot even as the display fades.
export function footShadow(g,left,width,y=0) {
  g.fillStyle='#10102440';
  g.fillRect(left-1,y-1,width+2,2);
  g.fillStyle='#0e0e2299';
  g.fillRect(left,y,width,1);
}

// Final institutional repairs stay in a bay beside the landmark. No new
// collision objects, clickable doubles or movement-dependent state.
export function restoredStand(g,island,x,y,tile,time) {
  g.save();
  g.translate(Math.round(x),Math.round(y));
  g.scale(tile/32,tile/32);
  const ink='#121628',gold='#eabe72',paper='#ffe8b7',sea='#72d9cc',rust='#aa5339';
  const fill=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const board=(c,x,y,w,h)=>{fill(ink,x-1,y-1,w+2,h+2);fill(c,x,y,w,h);};
  const tick=Math.floor(time/600)%4;
  // Broad feet share the ground line with the keepsakes behind the stand.
  for(const a of [-13,13]){
    footShadow(g,a-4,8);
    board('#965944',a-3,-3,6,2);
  }
  board('#704035',-17,-6,34,3);
  fill('#bc7950',-17,-6,34,1);
  switch(island){
    case 'foundations':
      for(const a of [-15,1]){
        board('#905236',a,-17,14,12);
        fill(paper,a+1,-16,12,10);
        for(let i=0;i<3;i++)fill(a<0?'#916443':'#c6a579',a+2,-14+i*3,a<0?8-i:10,1);
      }
      fill(gold,0,-18,1,14);
      for(let i=0;i<6;i++)fill(i<2?ink:sea,8+i,-9-i*2,2,3);
      break;
    case 'maths':
      board('#264459',-13,-24,26,18);
      for(const [a,b] of [[-9,-15],[-3,-20],[5,-16],[9,-21]])fill(paper,a,b,2,2);
      for(let i=0;i<13;i++)fill(sea,i*2-12,Math.floor(i/4)-13,2,1);
      fill(gold,-14+tick*8,-24,2,18);
      break;
    case 'modelling':
      for(const a of [-14,10])board('#cb9758',a,-19,4,13);
      for(let i=0;i<3;i++)for(let j=-10;j<=9;j++)
        fill([rust,paper,sea][i],j,-17+4*i+Math.round(Math.sin(j*.3+tick)),1,1);
      break;
    case 'causal':
      board('#73362e',-14,-20,28,14);
      for(let a=-10;a<=10;a+=5)fill(gold,a,-19,1,13);
      board(ink,-6,-17,12,9);
      fill(sea,-6,-14,4,2);fill(sea,2,-14,4,2);
      break;
  }
  g.restore();
}
