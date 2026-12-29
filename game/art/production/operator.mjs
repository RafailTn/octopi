// Offline source for the empty hand. Input images are the original 420px
// Operator portrait and the full night-time resident sheet. No runtime import.
export function operatorPlates(faceIm, mapIm) {
  function surface(size) {
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=size;
    const ctx=canvas.getContext('2d');
    ctx.imageSmoothingEnabled=false;
    return ctx;
  }
  const sprite=surface(96), portrait=surface(420);
  sprite.drawImage(mapIm,6*96,5*96,96,96,0,0,96,96);
  portrait.drawImage(faceIm,0,0);

  // Empty-handed field cel. Keep the standing sleeve and finger highlights.
  sprite.clearRect(62,32,28,16);
  sprite.clearRect(64,48,26,4);
  sprite.clearRect(66,52,24,2);
  sprite.clearRect(69,62,20,28);
  const inks={
    i:'#1b1b2c',u:'#342a35',s:'#704740',m:'#b97c5d',p:'#eaac81',
    l:'#f3c79a',d:'#132037',b:'#22314a',j:'#314665',h:'#435775',k:'#8b7665'
  };
  function row(x,y,line) {
   [...line].forEach((ch,i)=>{
     if(ch===' ')return;
     sprite.fillStyle=inks[ch];sprite.fillRect(x+i,y,1,1);
   });
  }
  row(69,52,'iuuuii');
  row(68,53,'ismmplmi');
  row(68,54,'umppplpsu');
  row(68,55,'smssmmmms');
  row(69,58,'ssmmmms');
  row(69,61,'ussmmsu');
  row(68,62,'kbuuuui');
  row(68,63,'hkbbdi');
  row(68,64,'jjbdi');
  row(68,65,'bbdi');
  row(68,66,'bdi');
  row(68,67,'di');
  row(68,68,'i');
  // Preserve the cape and the outside fold below the gap under the elbow.
  row(68,78,'i');row(68,79,'i');row(68,80,'i');row(68,81,'i');

  // Remove the bow and neck of the key, following the thumb and index knuckle.
  const g=portrait;
  function cut(path) {g.save();g.clip(new Path2D(path));g.clearRect(0,0,420,420);g.restore()}
  function ink(path,colour,width=1) {
    g.lineWidth=width;g.lineCap='round';g.lineJoin='round';
    g.strokeStyle=colour;g.stroke(new Path2D(path));
  }
  function paint(path,colour) {g.fillStyle=colour;g.fill(new Path2D(path))}
  cut('M280 15 H420 V202 H363 L361 208 Q355 205 351 205 Q342 205 331 218 L330 210 H325 V201 H280 Z');
  ink('M331 219 Q342 207 350 206 Q355 205 362 209','#211824',2.4);
  ink('M333 219 Q345 206 351 208','#804735',1.25);
  // The hand overlaps the cuff, which in turn sits over the three sleeve folds.
  // Take the fabric from the opposite sleeve, preserving its engraved hatching.
  const orig=g.getImageData(0,0,420,420);
  g.save();g.globalCompositeOperation='source-atop';
  g.drawImage(faceIm,54,313,66,90,328,280,66,130);
  g.fillStyle='rgba(8,19,40,.28)';g.fillRect(328,280,66,130);
  g.restore();
  ink('M334 391 Q338 360 335 315 L333 296','#071425b0',3.5);
  ink('M343 397 Q343 373 360 353 Q369 341 371 324','#0b1a2ed9',3.4);
  ink('M345 394 Q357 358 369 348','#49607a88',1.2);
  ink('M366 385 Q372 366 383 358','#0e1929a6',2);
  ink('M348 334 Q357 328 363 316','#475972a1',1.7);
  // Restore the shirt return and the heel of the hand below the closed fingers.
  paint('M333 282 Q333 305 350 316 Q357 319 367 305 L367 283 Z','#211e2c');
  paint('M334 281 Q335 299 351 313 Q359 314 368 301 L371 285 Z','#907361');
  paint('M335 282 Q337 296 351 302 Q361 298 369 288 L367 297 Q362 305 351 307 Q340 303 334 292 Z','#ddb990');
  ink('M334 287 Q343 306 352 305 Q361 303 367 297','#f4e3bf',1.25);
  ink('M345 303 L351 308 L351 313 M355 310 L362 304','#694d46',1);
  const palm=g.createLinearGradient(336,265,366,286);
  palm.addColorStop(0,'#663b35');palm.addColorStop(.32,'#bc7859');palm.addColorStop(.6,'#cb8968');palm.addColorStop(1,'#975c4b');
  paint('M334 261 Q335 275 340 286 Q344 295 358 297 Q370 291 373 281 L375 266 L365 263 L355 260 Z',palm);
  ink('M334 261 Q333 276 340 287 Q345 295 357 298 Q364 296 367 289','#231825',2.2);
  ink('M335 265 Q336 274 342 283 T355 295','#5a332d',1.35);
  ink('M341 274 Q349 281 355 281 M345 284 L351 288 M353 270 Q359 274 365 271','#5c302fa6',1.3);
  ink('M334 261 Q347 256 357 262 Q363 264 369 261','#2b1d26',2.5);
  ink('M335 259 Q345 255 354 259','#edaf82',1.5);
  ink('M340 265 Q349 262 358 266','#61362d88',1.8);
  // Fine broken lines carry the short stippled shadow on the hand into the cuff.
  for(let i=0;i<46;i++){
    const x=342+i*13%21,y=268+(i*17%20);
    ink('M'+x+' '+y+'l1.5 1',i%3?'#512f293b':'#f8c1994a',.8);
  }
  // Keep the original shadow at the heel of the hand. Feather the copied
  // folds into the rest of the forearm outside the key's old silhouette.
  const pixels=g.getImageData(0,0,420,420);
  const at=(x,y)=>(y*420+x)*4;
  const falloff=(d,n)=>Math.max(0,Math.min(1,1-d/n));
  for(let y=256;y<410;y++)for(let x=328;x<395;x++){
    const k=at(x,y);
    const shank=Math.max(332+(y-260)*.032-x,x-360,Math.max(0,y-398));
    const teeth=Math.max(351-x,x-386,330-y,y-377);
    const sleeve=falloff(Math.min(shank,teeth),8);
    const mask=y<280?falloff(x-356,13):Math.max(sleeve,falloff(x-356,13)*falloff(y-280,15)*falloff(335-x,5));
    for(let channel=0;channel<3;channel++){
      let value=pixels.data[k+channel];
      if(y>=263 && y<296 && x>=337 && x<368){
        // The original palm texture survives to the right of the shaft.
        const sample=at(360+Math.floor(Math.abs(357-x)*.35),y);
        const strength=.35*falloff(y-284,12)*falloff(268-y,6);
        value+=(orig.data[sample+channel]-value)*strength;
      }
      pixels.data[k+channel]=orig.data[k+channel]*(1-mask)+value*mask;
    }
    pixels.data[k+3]=orig.data[k+3];
  }
  g.putImageData(pixels,0,0);
  return {field:sprite.canvas, portrait:portrait.canvas};
}
