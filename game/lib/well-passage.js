import {s} from '../../app/runtime/dom.js';

// Side elevation, looking through the salt cellar towards the beacon well.
// The two enamelled marks on the gate register the two strokes of the pump.
export function passage() {
  const brass='#d7a464', chalk='#ffdf99', iron='#536070', dark='#141724', blue='#86cdce';
  const path=(d,fill='none',stroke=iron,width=1)=>s('path',{d,fill,stroke,'stroke-width':width,'stroke-linejoin':'round'});
  const disc=(cx,cy,r,fill,stroke)=>s('circle',{cx,cy,r,fill,stroke});
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
  const arm=s('g',{},path('M-28 3 L35-16 L38-12 L-26 7Z','#87513c',brass),path('M20-10l20-6',dark,chalk,3),disc(0,0,4,dark,brass));
  const bridge=s('g',{},path('M134 85H304V92H134Z','#613e34',brass),
    path('M134 92L155 100H286L304 92M155 100L177 92L199 100L221 92L243 100L265 92L286 100','none','#976953',2),
    repeat(14,i=>path('M'+(138+i*12)+' 86v5','none','#291e26',2)));
  const tide=s('g',{},path('M0 0H440V144H0Z','url(#cellar-water)','#81bfbe'),
    repeat(45,i=>path('M'+((i*97)%437)+' '+(2+i*i%43)+'h'+(2+i%13),'none',i%3?'#3c737e':'#8fc1bc',.8)));
  const lamp=s('g',{},disc(0,0,37,'url(#cellar-flame)'),
    path('M-4-7Q0-17 4-7L7-5H-7ZM-5 5H5L7 8H-7Z',dark,brass),
    path('M-4-4H4V4H-4Z','#fff2c3',chalk),path('M0-4V4','none','#bd6e47'));
  const pier=s('g',{},[7,12,17].map(r=>s('circle',{cx:39,cy:62,r,stroke:chalk,fill:'none'})));
  const svg=s('svg',{viewBox:'0 0 440 142','aria-hidden':'true',class:'well-passage'},
    s('defs',{},s('linearGradient',{id:'cellar-water',x2:0,y2:1},
      s('stop',{offset:'0%','stop-color':'#265367'}),s('stop',{offset:'35%','stop-color':'#0e2031'})),
    s('radialGradient',{id:'cellar-flame'},s('stop',{offset:'0%','stop-color':'#ec913c','stop-opacity':.82}),
      s('stop',{offset:'100%','stop-color':'#e08141','stop-opacity':0}))),
    s('rect',{width:440,height:142,fill:'#242737'}),
    repeat(11,i=>path('M0 '+i*13+'h440' + repeat(13,j=>'M'+(j*36+(i%2)*18)+' '+i*13+'v13').join(''),'none','#141b2a')),
    repeat(4,i=>s('g',{transform:'translate('+(i*110+55)+' 0)'},
      path('M-46 134V58Q-46 27 0 6Q46 27 46 58V134Z','#121a29','#444256',5),
      path('M-39 121V60Q-39 31 0 13Q39 31 39 60V121','#101726','#34354a',2),
      path('M-51 49H-40V55H-51ZM40 49H51V55H40Z','#373846'),
      path('M-5 1H5L3 15H-3Z','#665150','#947759'))),
    path('M144 0V13Q219 89 296 13V0M144 10Q220 66 296 10','none','#836a54',1.5),
    path('M220 0V40','none',brass),
    disc(220,36,9,dark,brass),disc(220,36,6,'#724b3b',brass),disc(220,36,2,brass),
    path('M0 77H134V142H0ZM304 77H440V142H304Z','#292938'),
    path('M0 77H135V83H0M440 77H303V83H440','#414051','#8d8276',2),
    ...[0,304].map(x=>s('g',{transform:'translate('+x+' 84)'},repeat(5,i=>path('M0 '+i*14+'h134'+repeat(4,j=>'M'+(j*34+(i%2)*16)+' '+i*14+'v14').join(''),'none','#141522',2)))),
    path('M34 33L44 31L45 124H32ZM36 47L36 79M40 43L41 58','#573c36','#98765a'),
    path('M31 38L46 37M31 42L46 41M31 70H46','none',brass,2),pier,
    path('M84 76V70L89 67V37H99V67L104 70V76ZM89 45H76V52H81V49H89Z','#74503d',brass,1.5),
    path('M91 43V65M86 71H102M85 38H103M88 64H101','none',chalk),
    arm,
    path('M326 77V28H367L372 34H333V77Z','#63483e',brass),
    disc(366,31,6,dark,brass),disc(366,31,2,brass),
    path('M371 32V74M334 54L353 35M340 72H403V79H340Z','#393342',brass),
    path('M354 66V57Q371 47 388 57V66Z','#294653','#8aafad'),
    s('svg',{x:134,y:81,width:170,height:22,viewBox:'134 81 170 22',overflow:'hidden'},bridge),tide,
    path('M151 69V131H173V69Z',dark,brass),
    ...[77,95].map((y,i)=>s('g',{},path('M152 '+y+'h8','none',blue,2),
      s('text',{x:162,y:y+4,'font-size':11,fill:chalk},i?'I':'II'))),
    lamp);
  for(const node of [tide,bridge,lamp]) node.classList.add('well-moving');
  function paint(w) {
    tide.setAttribute('transform','translate(0 '+(113-w.water*18)+')');
    bridge.setAttribute('transform',w.bridge?'translate(0 0)':'translate(-170 0)');
    arm.setAttribute('transform','translate(94 35) rotate('+(w.water===1?38:0)+')');
    lamp.setAttribute('transform','translate('+(w.across?316:120)+' 68)');
    pier.setAttribute('opacity',w.pier?1:0);
  }
  return {svg,paint};
}
