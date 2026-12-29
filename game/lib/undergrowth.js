// A small atlas made once per island. All four species keep a spray of narrow
// blades so a player can still recognise the walkable encounter grass.
const colours = {
  coast: ['#131429','#303043','#57515b','#9c795d','#d5aa72','#f2d598'],
  alpine:['#111933','#2e4262','#4c6789','#779bb6','#b0d7e6','#eff8fb'],
  tropic:['#0d1528','#133143','#16535a','#278987','#64d8bb','#c1ffe4'],
  arid:  ['#201529','#593140','#925245','#bc7953','#ddad73','#ffe3aa']
};

export function groundCover(climate,variant) {
  const tones=colours[climate];
  const pixels=new Uint8Array(32*32);
  function stroke(x,y,n,colour) {
    if(y>=0 && y<32) pixels.fill(colour,32*y+Math.max(0,x),32*y+Math.min(32,x+n));
  }
  // Bent blades catch the light on the upper edge. Each clump has a
  // different prevailing wind, height profile and placement of seed heads.
  for(let i=0;i<16;i++){
    const side=i%2?1:-1, reach=2+(i*7+variant*3)%11;
    const foot=15+side*(1+i%5);
    // Let the individual blade ends define the contact shadow. A solid
    // dark patch here would be shaded a second time by the sprite renderer.
    const root=30-(i+variant)%3;
    const height=27-reach+((i*3+variant*5)%7)-Math.floor(i*.57);
    const tone=2+(i+variant)%3;
    for(let j=height;j>=0;j--){
      const t=j/height, x=foot+Math.round(side*reach*t*t*.75+(variant-1)*t*2);
      const y=root-j;
      if (j===0) stroke(side<0 ? x-1 : x,y,2,1);
      else stroke(x-1,y,3,1);
      stroke(x,y,1,t<.25?2:tone);
      if(t>.75 && i%4===0) stroke(x-1,y,1,5);
      if(j===height && i<6 && climate!=='tropic'){
        const ice=climate==='alpine';
        const length=ice?2:climate==='arid'?5:4;
        for(let a=0;a<length;a++){
          const u=x+side*(a>>1);
          stroke(u-1,y-a,3,ice?4:2);
          stroke(u,y-a,1,ice||a===length-1?6:5);
        }
      }
    }
  }
  if(climate==='tropic'){
    // Gills and a single bright lip under overlapping bell caps.
    for(const [x,y,r] of [[10,11+variant,6],[22,15-variant,5],[14,21,3]].slice(0,variant+1)){
      for(let j=y;j<29;j++) stroke(x+((j-y)>>3),j,2,j<y+3?4:3);
      for(let j=-r;j<=r;j++){
        const top=y-Math.round(Math.sqrt(r*r-j*j)*.8);
        for(let k=top;k<=y;k++) stroke(x+j,k,1,k===top?4:k===y?5:k===y-1 && j%2?4:2);
      }
      stroke(x-2,y-r+2,2,6);
    }
  }
  return {tones,pixels};
}

export function coverAtlas(climate) {
  return [0,1,2].map(variant=>{
    const {tones,pixels}=groundCover(climate,variant);
    const tile=document.createElement('canvas');
    tile.width=tile.height=32;
    const g=tile.getContext('2d');
    pixels.forEach((value,i)=>{
      if(!value)return;
      g.fillStyle=tones[value-1];
      g.fillRect(i%32,i>>5,1,1);
    });
    return tile;
  });
}
