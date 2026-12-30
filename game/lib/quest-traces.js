import { footShadow } from './harbour-repairs.js';

// The origin is the centre of the structure or its reserved side display.
// All motion derives from the scene clock. Reduced motion uses 0.
const fitted=new Set(['colour','brothers','window','unfinished','cathedral','envelope']);
export function drawAftermath(g,id,active,x,y,tile,size,time=0,done={},baseline=y,standRestored=false) {
  if(!id&&!active) return;
  g.save();
  // Only details attached to the masonry follow the padded sprite.
  g.translate(Math.round(x),Math.round(fitted.has(id)?baseline:y));
  g.scale(tile/32,tile/32);
  g.lineJoin='round';
  g.lineCap='round';
  const ink='#121628',gold='#efbb74',pale='#ffe9b7',sea='#71cabc',wine='#9f525b',
    oak='#965940',shadow='#54333b',cream='#d49f64',blue='#6a97bf';
  const tick=Math.floor(time/560)%8, breeze=[0,1,1,0,0,-1,-1,0][tick];
  function stroke(col,w,points) {
    g.strokeStyle=col; g.lineWidth=w; g.beginPath();
    for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
    g.stroke();
  }
  function line(col,...points) { stroke(ink,3.8,points);stroke(col,1.8,points); }
  function dot(col,a,b,w=1,h=1) { g.fillStyle=col;g.fillRect(a,b,w,h); }
  function rect(col,a,b,w,h) { dot(ink,a-1,b-1,w+2,h+2);dot(col,a,b,w,h); }
  function page(a,b) {
    rect(pale,a,b,10,12);
    dot(cream,a,b,1,12);
    dot(cream,a+1,b+10,9,2);
  }
  // The final harbour stand shades the feet it shares with the keepsake.
  function foot(a) {
    if(!standRestored)footShadow(g,a-3,6);
    rect(shadow,a-2,-3,4,2);dot(cream,a-2,-3,3);
  }
  function shelf(a,b,w) {
    for(const x of [a+3,a+w-3]) {
      rect(oak,x-1,b+2,2,-b-4);foot(x);
    }
    rect(shadow,a,b,w,3);dot(gold,a,b,w,1);
  }
  switch(id) {
    case 'knocking':
      footShadow(g,19,4,2);
      line(gold,8,-30,16,-24,16,-3,21,0); line(pale,6,-34,11,-29,6,-25);
      for(const b of [-21,-13,-6])rect(cream,14,b,5,2);
      if(done['knocking/answer']==='name'){
        rect(gold,0,-16,11,7);dot(oak,2,-13,7,1);
      }else line(oak,0,-7,4+breeze,-14,10,-16);
      if(tick===1||tick===3||tick===6)dot(pale,4,-32,tick===6?4:2,2);
      break;
    case 'voyage':
      footShadow(g,-21,4);
      line(gold,-19,-2,-19,-28);
      line(wine,-18,-27,-5,-23+breeze,-18,-19,-18,-27);line(pale,-16,-25,-12,-23+breeze,-16,-21);
      for(let j=0;j<3;j++)line(cream,-16+j*3,-9,-18+j*3,-5,-16+j*3,-3);
      break;
    case 'boots':
      g.translate(-15,0);
      line(oak,6,-3,6,-22,24,-22,24,-3);
      for(let i=0;i<5;i++){
        dot(ink,3+i*5,-24,6,8);dot(i%2?shadow:wine,4+i*5,-23,5,6);
        dot(cream,4+i*5,-23,5,1);
      }
      shelf(5,-6,20);
      for(const a of [9,17]){
        rect(oak,a,-14,4,7);rect(cream,a,-10,6,3);
        dot(pale,a+1,-14,3);dot(ink,a,-7,6);
      }
      break;
    case 'nine':
      g.translate(-12,0);
      shelf(1,-10,20);
      for(let i=0;i<3;i++)rect(i%2?cream:wine,2+i*3,-19,2,8);
      page(11,-23);
      if(done['nine/page']==='name'){
        stroke(wine,1,[13,-16,14,-20,15,-16,17,-20,18,-16]);
        line(gold,19,-14,22,-23,19,-29);
      }else{
        dot(oak,13,-21,6,2);dot(wine,12,-16,4,2);dot(wine,14,-18,2,5);
      }
      break;
    case 'colour':
      for(let i=0;i<3;i++) stroke([pale,sea,blue][i],2,[0,-27,20,-7+i*2,28,-6+i*2]);
      rect(gold,-3,-30,6,5);dot(sea,-1,-29,2,3);
      dot(pale,8+tick*2,-16+Math.min(tick*2,11),2,2);
      break;
    case 'brothers':
      rect('#665464',-12,-28,24,16);
      for(const a of [-8,-1,6]){
        if(done['brothers/stone']==='separate')dot(ink,a-2,-27,1,14);
        stroke(pale,1.6,[a,-21,a,-16,a+3,-21,a+3,-16]);
      }
      if(done['brothers/stone']==='shared')line(gold,-8,-25,0,-25,2,-23,3,-25,9,-25);
      break;
    case 'mountain':
      footShadow(g,-22,4);footShadow(g,18,4);
      line(oak,-20,-2,-20,-16);line(oak,20,-2,20,-33);
      line(gold,-20,-15,0,-20,20,-32);
      for(const [a,b] of [[-20,-15],[0,-20],[20,-32]])rect(cream,a-2,b-2,4,4);
      line(wine,0,-18,4+breeze,-12,1+breeze,-9);
      break;
    case 'window': {
      g.translate(-22,-17);
      const w=[12,10,7,3,2,5,9,12][tick];
      rect(oak,-14,-39,28,21);rect(ink,-12,-37,24,17);
      dot(gold,-w,-36,2*w,15);dot(pale,-w,-36,w,14);
      dot(oak,-12,-30,24,2);dot(oak,-1,-37,2,17);
      dot(gold,10,-29,4,3);
      if(done['envelope/open']){rect(blue,14,-21,9,6);stroke(pale,1,[14,-21,18,-18,22,-21]);}
      break;
    }
    case 'unfinished':
      g.translate(0,-39);
      rect(oak,-12,-26,24,17);rect(cream,-10,-24,20,13);
      rect(wine,-5,-22,10,9);dot(wine,-3,-23,6,11);
      if(done['unfinished/fire']==='ring'){
        dot(shadow,-3,-20,6,5);dot(oak,-2,-21,4,7);
      }else{dot(pale,-2,-20,2,5);dot(cream,0,-21,2,2);}
      break;
    case 'cathedral':
      for(const a of [-2,1,4])line(a===1?gold:wine,-19,-11+a,-13,-23+a,0,-30+a,13,-23+a,19,-11+a);
      for(const [a,b,w] of [[-14,-19,6],[12,-20,4],[0,-26,2]]){
        line(cream,a,b,a,b+5);
        rect(oak,a-w/2,b+6,w,w+1);dot(gold,a-w/2,b+6,w);
      }
      break;
    case 'footprints':
      for(let i=0;i<5;i++){
        const a=-18+i*8,b=-4-i*2-i%2*4;
        rect(cream,a,b,3,4);dot(i===tick?pale:cream,a+2,b-2,3,1);
      }
      break;
    case 'children':
      g.translate(-13,0);
      shelf(1,-8,24);
      for(const a of [3,15]) {
        if(a===15 && done['children/bed']==='next'){
          page(a,-21);dot(wine,a+3,-17,4,4);dot(gold,a+4,-17,2,2);
        }else{
          rect(oak,a,-13,9,4);dot(shadow,a,-13,9,1);
          if(a===3){
            line(sea,a+4,-14,a+4,-19,a+8+breeze,-21);stroke(sea,2,[a+4,-17,a+1,-19]);
          }
        }
      }
      break;
    case 'bell':
      line(gold,-16,-3,-16,-27,16,-27,16,-3);
      foot(-16);foot(16);
      line(cream,-4,-27,-4+breeze,-17);
      rect(gold,-8+breeze,-17,9,7);rect(cream,-10+breeze,-12,13,2);
      line(pale,6,-27,6,-4);
      for(const b of [-9,-14,-20])dot(wine,4,b,5,2);
      break;
    case 'hands':
      g.translate(-12,0);
      shelf(2,-9,21);rect(oak,3,-21,18,11);
      rect(shadow,5,-19,14,2);dot(gold,4,-14,16,1);
      rect(wine,10,-16,5,5);dot(pale,12,-15,1,2);
      dot(pale,7,-24,10,6);dot(oak,9,-22,6,1);
      break;
    case 'plans':
      shelf(-18,-10,36);page(-13,-23);page(4,-23);
      if(done['plans/outside']==='pavement')line(sea,-11,-15,-6,-15,-6,-20,11,-20,11,-17);
      else for(const a of [-11,6])for(const b of [-20,-17,-14])dot(wine,a,b,5,1);
      break;
    case 'blanket':
      line(pale,-20,-3,-20,-25,0,-21,20,-25,20,-3);
      foot(-20);foot(20);
      for(const a of [-15,2]){
        rect(pale,a,-22,13,15);dot(cream,a,-8,13,2);
        for(let i=0;i<3;i++)stroke(wine,2,[a+1,-20+i*4,a+11+breeze,-20+i*4]);
      }
      break;
    case 'ember':
      // A warm nameplate above the Foundry's spool.
      for(const x of [-12,12]){rect(shadow,x-1,-32,2,30);foot(x);}
      rect(oak,-14,-42,28,12);rect(shadow,-13,-41,26,10);
      for(const [a,rows] of [[-11,[7,4,6,4,7]],[-6,[5,7,5,5,5]],[-1,[6,5,6,5,6]],[4,[7,4,6,4,7]],[9,[6,5,6,5,5]]])
        for(let j=0;j<5;j++)for(let bit=0;bit<3;bit++)
          if(rows[j]&(4>>bit))dot(gold,a+bit,j-39);
      dot(tick===2||tick===5?pale:wine,-2,-33,4,1);
      break;
    case 'envelope':
      rect(oak,11,-19,16,2);rect(blue,14,-26,9,6);stroke(pale,1,[14,-26,18,-23,22,-26]);
      break;
    case 'thimble':
      // Leave the central book to the Archive. Bind the four accounts
      // along the back of the stand, even if visited before restoration.
      for(const x of [-15,15]){rect(shadow,x-1,-23,2,21);foot(x);}
      rect(oak,-17,-24,34,2);
      for(let i=0;i<4;i++){
        const col=[wine,blue,pale,sea][i];
        if(done['thimble/file']==='leaves') {
          rect(col,-14+7*i,-34,5,9);dot(gold,-14+7*i,-32,5);
        }else{
          rect(col,-9+i,-34+i*2,16,3);dot(gold,-8+i,-33+i*2,3);
        }
      }
      break;
    case 'sounder':
      if(done['sounder/key']==='admit'){
        for(const a of [-16,4]){
          footShadow(g,a-1,4);footShadow(g,a+8,4);
          rect(oak,a,-22,11,14);rect(wine,a-1,-11,13,4);
          rect(cream,a,-6,2,5);rect(cream,a+9,-6,2,5);
        }
      }else{
        footShadow(g,-11,22);
        rect(shadow,-10,-4,20,3);dot(cream,-9,-4,18);
        rect(oak,-7,-24,14,19);
        rect(gold,-3,-22,6,6);dot(ink,-2,-21,4,4);dot(gold,-1,-16,2,9);
        dot(gold,0,-10,4,2);dot(gold,0,-8,3);
      }
      break;
  }
  if(active) {
    const top=-size*32;
    line(pale,0,top-5,4,top,0,top+5,-4,top,0,top-5);
  }
  g.restore();
}
