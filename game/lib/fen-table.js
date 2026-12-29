// Occupies Fen’s existing workbench footprint, including on an old save.
// No extra map object, collision, timer or input target.
export function drawFenTable(g,x,y,T,answer) {
  g.save();
  g.translate(Math.round(x),Math.round(y));
  g.scale(T/46,T/46);
  const wood='#613f33', edge='#b97e50', ink='#161828', cream='#ffe5af', shade='#89a2ab';
  function rect(fill,x,y,w,h){g.fillStyle=fill;g.fillRect(x,y,w,h);}
  rect('#090e1b44',-22,-3,44,4);
  rect('#090e1b77',-19,-4,38,5);
  for(const x of [-16,11]) {
    rect(ink,x,-16,6,16);
    rect(wood,x+1,-13,4,12);
    rect(edge,x+1,-12,1,9);
    rect('#352439',x+1,-12,4,3);
    rect('#342437',x,-3,6,2);
    rect('#a68356',x+1,-3,3,1);
  }
  rect(ink,-20,-20,40,9);
  rect(wood,-19,-19,38,7);
  rect(edge,-19,-18,38,3);
  rect('#f1c581',-18,-18,36,1);
  rect('#a16844',-14,-9,27,2);
  rect('#453037',-18,-14,36,2);
  rect('#826048',-16,-14,12,1);
  rect('#c38551',2,-14,7,1);
  for (const x of [-18,15]) {
    rect('#312837',x,-17,3,6);
    rect('#b86e43',x,-16,2,4);
    rect('#fac480',x,-16,2,1);
  }
  if(answer==='name'){
    rect(ink,-19,-36,17,18);
    rect('#bda17a',-18,-35,15,16);
    rect(cream,-16,-34,12,13);
    rect('#aa7d54',-13,-34,3,1);
    rect('#d9ab76',-8,-32,4,7);
    rect('#826347',-14,-31,9,2);
    rect('#826347',-14,-27,6,1);
    rect('#826347',-12,-24,5,1);
  }
  for(const x of [-15,7]) {
    rect(ink,x-1,-25,11,9);
    rect(ink,x-4,-23,5,5);
    rect(shade,x-3,-22,4,3);
    rect(wood,x-2,-21,2,1);
    rect(shade,x,-24,9,6);
    rect(cream,x,-24,9,2);
    rect(cream,x+1,-22,2,4);
    rect('#5f677a',x+7,-22,2,4);
    rect('#5b4244',x+2,-23,5,1);
    rect('#8c5142',x+2,-24,5,1);
  }
  if(answer==='hatch'){
    rect(ink,-5,-22,11,6);
    rect(ink,-3,-25,7,10);
    rect('#d08466',-4,-21,9,4);
    rect('#ffbf8d',-2,-24,5,7);
    rect(cream,0,-23,2,4);
  }
  g.restore();
}
