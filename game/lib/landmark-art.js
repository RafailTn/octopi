// Each island retains one original gold arch. Recolour the brass and
// lamplight on the other three without placing scenery across the masonry.
const copper=[1,.28,.14], jade=[.1,.94,.85], violet=[.77,.52,1];
const trim={
  foundations:[null,jade,violet,copper],
  maths:[violet,copper,jade,null],
  modelling:[copper,violet,jade,null],
  causal:[jade,copper,violet,null],
};

function tintBrass(ctx,size,[red,green,blue]){
  const frame=ctx.getImageData(0,0,size,size), p=frame.data;
  for(let i=0;i<p.length;i+=4){
    const r=p[i], g=p[i+1], b=p[i+2];
    if(!p[i+3] || r<=g || g<=b)continue;
    // Fade the swap into shadows and reddish stone. Keep the original
    // blue channel as the neutral component of each gold highlight.
    const strength=Math.min(1,Math.max(0,(r-95)/70),(g-b)/35);
    const chroma=r-b;
    p[i]+=strength*(b+red*chroma-r);
    p[i+1]+=strength*(b+green*chroma-g);
    p[i+2]+=strength*blue*chroma;
  }
  ctx.putImageData(frame,0,0);
}

// The scales and loom are freestanding. The other designs have hardware
// fitted to one sheet cell. Never stamp a second scenery sprite on top.
const instruments = new Set(['maths/8','modelling/6']);
const fitted = new Set(['maths/4','maths/6','modelling/0']);

// Small brass fittings on the surveying instruments and a half-woven tide
// chart in the village loom. Pixel steps retain their edges at low zoom.
function fittings(ctx,key) {
  const ink='#161528', bronze='#855442', brass='#d39a55', gleam='#ffe0a2';
  const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  function bar(x,y,w,h) {
    rect(x-2,y-2,w+4,h+4,ink);rect(x,y,w,h,bronze);
    rect(x,y,w,1,gleam);rect(x,y,1,h,brass);
  }
  function cord(x,y,dx,dy) {
    for(let i=0;i<dy;i++){
      const u=x+Math.round(i*dx/dy);
      rect(u-1,y+i,3,1,ink);rect(u,y+i,1,1,i%4?brass:gleam);
    }
  }
  if(key==='maths/4') {
    for(const [x,y] of [[58,8],[91,35]]){
      bar(x,y,4,35);bar(x-3,y-3,10,7);rect(x-1,y,4,2,gleam);
    }
  }
  if(key==='maths/6'){
    bar(59,15,62,5);cord(116,20,0,43);
    for(let i=0;i<21;i++){
      const w=Math.min(i+3,21-i);
      rect(115-w,i+61,2*w+2,1,ink);rect(116-w,i+61,w,1,brass);rect(116,i+61,w,1,bronze);
    }
  }
  if(key==='maths/8'){
    bar(43,128,59,7);bar(52,120,41,7);bar(61,113,23,6);
    bar(68,13,9,101);bar(24,28,96,6);bar(64,20,17,20);bar(69,25,7,9);
    for(const [x,h] of [[27,50],[117,50]]){
      for(const dx of [-20,0,20])cord(x,34,dx,h);
      bar(x-21,84,43,4);
      for(let i=0;i<9;i++){
        const w=19-i;rect(x-w-2,90+i,2*w+4,1,ink);rect(x-w,89+i,2*w,1,i%3?bronze:brass);
      }
    }
  }
  if(key==='modelling/0'){
    // Banked coals inside the kiln grate. Leave both brick piers exposed.
    for(const x of [49,56,63,70,77,84,91]){
      const h=7+(x*3)%11;
      rect(x,106-h,4,h,'#7f302e');rect(x,101,4,7,'#e9652f');
      rect(x,105,3,3,gleam);
    }
    rect(53,110,38,7,'#361e2b');
    for(let i=0;i<8;i++)rect(55+i*4,111+i%3,3,2,i%2?bronze:'#ec7a39');
    for(const [x,y,w] of [[51,116,43],[46,120,53],[42,124,60],[49,128,47]]){
      rect(x,y,w,4,'#532c36');rect(x+4,y,w-9,1,bronze);
      for(let j=x+6;j<x+w-4;j+=13){
        rect(j,y,2,4,'#311f32');rect(j+2,y,2,1,'#c58150');
      }
    }
    rect(60,119,23,2,'#ce582e');rect(66,118,10,2,brass);
  }
  if(key==='modelling/6'){
    for(const x of [23,113]){
      bar(x,22,8,109);bar(x-5,128,18,6);bar(x-2,18,12,6);
      rect(x+2,20,4,3,gleam);
    }
    bar(17,29,110,7);bar(20,42,104,4);
    for(let x=34;x<=110;x+=3)cord(x,36,0,29);
    for(let x=39;x<=105;x+=3)cord(x,70,0,59);
    for(let x=39;x<=105;x++){
      const wave=Math.round(4*Math.sin(x*.17));
      for(let y=91+wave;y<127;y++)rect(x,y,1,1,
        ['#392a44','#9b5151','#bc8259','#384366','#346e78','#72bcaf'][Math.floor((y-wave)/4)%6]);
    }
    for(const y of [65,120])bar(20,y,104,6);
    bar(55,99,36,4);
  }
}

const cache=new WeakMap();
export function landmarkArt(art,base,key,hall=false) {
  if(!base)return base;
  let sprites=cache.get(art);
  if(!sprites)cache.set(art,sprites=new Map());
  const id=(hall?'hall/':'site/')+key;
  if(sprites.has(id))return sprites.get(id);
  let colour;
  if(hall){
    const [island,index]=key.split('/');
    colour=trim[island]?.[index];
  }else if(key==='modelling/7' || key==='causal/1')colour=jade;
  if(!colour && (hall || (!instruments.has(key) && !fitted.has(key))))return base;
  const cv=base.ownerDocument.createElement('canvas');
  cv.width=cv.height=colour?base.width:144;
  const ctx=cv.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  if(!instruments.has(key))ctx.drawImage(base,0,0,cv.width,cv.height);
  if(colour)tintBrass(ctx,cv.width,colour);
  else fittings(ctx,key);
  // The bottom crossbar hangs above the paving between the loom's shoes.
  if (key==='modelling/6' && !hall) cv.contactRows=5;
  sprites.set(id,cv);
  return cv;
}
