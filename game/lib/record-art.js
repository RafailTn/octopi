// Engraved inserts share a 400 by 156 plate. Every moving mark has a written
// equivalent immediately below it. None of the diagrams is an extra dataset.
import { s } from '../../app/runtime/dom.js';

const brass='#eac27d', ice='#a4ded5', red='#ef947a', paper='#f0ddba', dark='#13232e';
const line=(d,stroke=brass,width=2,dash)=>s('path',{d,fill:'none',stroke,'stroke-width':width,'stroke-dasharray':dash});
const rect=(x,y,width,height,fill,stroke=brass)=>s('rect',{x,y,width,height,fill,stroke});
const disc=(cx,cy,r,fill=dark,stroke=brass)=>s('circle',{cx,cy,r,fill,stroke,'stroke-width':1.5});
const word=(x,y,text,fill=paper)=>s('text',{x,y,fill,'font-size':13,'text-anchor':'middle'},text);
const group=(transform,...items)=>s('g',{transform},items);
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const frame=(name,...items)=>s('svg',{viewBox:'0 0 400 156',role:'img','aria-label':name},
  rect(4,4,392,148,'#10202c','#a68953'),rect(9,9,382,138,'none','#64573e'),
  [16,384].map(x=>[16,140].map(y=>disc(x,y,2,brass))),items);

function calls({strip,roll,playing,aligned}) {
  const offset=aligned?0:22;
  return frame('Manifest binding and a separately recovered distress strip',
    rect(31,26,161,96,paper),rect(208,26,161,96,roll?paper:'#233141'),
    [41,217].map(x=>[44,103].map(y=>disc(x,y,3))),
    repeat(5,i=>line('M55 '+(41+14*i)+'h117','#836748',1)),
    roll?[line('M233 42h114m-114 10h96m-96 10h103','#836748'),word(289,108,'II','#633221')]:word(288,55,'No citation'),
    word(112,111,'I','#633221'),
    strip?group('translate('+offset+' 0)',rect(34,68,310,25,'#613a2e'),
      repeat(14,i=>line('M'+(49+21*i)+' 81h'+(i%3?5:13),paper,4)),
      playing?line('M38 81H64L70 68L76 93L83 81H138L143 68L148 93L156 81H228L233 68L240 93L248 81H340',ice,2):null):null,
    word(200,140,strip?'Wrecklight  ·  Last distress calls':'Empty binding  ·  Distress strip wanted'));
}

function alarms(copy) {
  return frame(copy?'Nine overlapping copies with the same blot':'Twenty separate alarm outlets',
    copy?repeat(9,i=>group('translate('+(45+26*i)+' '+(22+i*3)+')',rect(0,0,97,77,paper),
      line('M9 10h75M9 21h68M9 32h72M9 43h65','#70402d',1),disc(14,55,5,'#4e3025','#4e3025'))):
      repeat(20,i=>group('translate('+(42+35*(i%10))+' '+(45+47*Math.floor(i/10))+')',
        disc(0,0,13),line('M-8 4h16L5 -2Q5 -11 0 -11Q-5 -11 -5 -2Z',ice),disc(0,7,1,brass))),
    word(200,137,copy?'One dispatch · Nine impressions':'Twenty independent tests · 5% each'));
}

function chart({level,leaf,buoy}) {
  const stars=[[41,68],[80,47],[150,70],[209,32],[245,49],[292,34]];
  return frame('Frozen chart, mount and depth axis',
    repeat(7,i=>line('M'+(46+50*i)+' 19v102','#294452',1)),
    repeat(5,i=>line('M26 '+(26+i*21)+'H372','#294452',1)),
    stars.map(([x,y])=>disc(x,y,4,'none','#829792')),
    group('rotate('+(level?0:7)+' 170 62)',line('M41 68L80 47L150 70L209 32L245 49L292 34',ice),
      stars.map(([x,y])=>line('M'+(x-5)+' '+y+'h10m-5 -5v10',paper))),
    line('M30 90H370',brass,1,'4 3'),
    leaf?line('M90 95L253 116l-12 -9m12 9l-13 5',red,3):null,
    buoy?[line('M308 85h48l-8 11h-32ZM332 85V41l12 10h-12M332 96v24',paper),
      disc(332,116,4,ice),line('M314 111l7 -6 5 5 9 -10 8 7 11 -3',ice)]:null,
    word(200,139,(level?'Level sight':'Slipped mount')+(leaf?'  ·  Depth axis visible':'  ·  Compact plate')));
}

function spool({full,receipt,resolved=true}) {
  return frame(resolved?'Forecast spool and the council printing plate':'Recovered threads on a nacre spool',
    [48,349].map(x=>[rect(x-9,28,18,87,'#604939'),disc(x,30,12),disc(x,115,12)]),
    line('M65 70H331',paper,5),
    full?[line('M65 55Q134 11 204 37T332 39',red,2),line('M65 88Q148 121 220 104T332 96',ice,3),
      repeat(11,i=>line('M'+(71+i*25)+' 64v13',dark,1)),word(203,24,'High water',red)]:word(202,48,resolved?'Council circular':'Narrow viewing slit'),
    receipt?group('translate(289 71) rotate(-8)',rect(-20,-20,42,52,paper),disc(0,6,11,'#842f2b'),word(0,11,'XII')):null,
    word(200,139,full?'Full spool · Unequal weights':resolved?'One level in heavy type':'Only one thread visible'));
}

function sluice({head,open=true}) {
  const l=[60,90,75][head],r=[90,60,75][head];
  const water=(x,y)=>head===2?[
    rect(x,60,157,57,'none','#608298'),
    repeat(8,i=>line('M'+(x+2+18*i)+' 114l22 -51','#496271',1,'3 4')),
    word(x+78,91,'?')]:[rect(x,y,157,117-y,'#19445a',ice),
    repeat(6,i=>line('M'+(x+10+24*i)+' '+(y+7)+'q6 -5 12 0',ice,1))];
  const gate=open?72:116;
  return frame('Model sluice with two water levels',water(29,l),water(214,r),
    line('M174 116V29H226V116M27 118H373',brass,4),
    rect(184,gate-56,32,56,'#66513b'),
    repeat(4,i=>line('M188 '+(gate-48+12*i)+'h24',paper,1)),
    word(92,43,'Harbour'),word(301,43,'Outside'),
    head===2?word(200,105,'?  ·  ?'):open?group(head?'translate(400 0) scale(-1 1)':'',line('M129 104H271l-14 -8m14 8l-14 8',paper,4)):null,
    word(200,138,head===2?'Historical levels incomplete':!open?'Model gate shut':head?'Inward flow':'Outward flow'));
}

function admission({turned}) {
  return frame('The two sides of the Archive and admissions records',
    [35,211].map((x,i)=>[rect(x,26,151,87,paper),repeat(5,j=>line('M'+(x+11)+' '+(39+14*j)+'h129','#815c42',1)),
      turned?line('M'+(x+12)+' 33v70',red):repeat(4,j=>line('M'+(x+16)+' '+(42+14*j)+'q35 8 68 -1t28 -4',dark,2)),
      word(x+75,137,(turned?['Departures?','Excluded?']:['Returns','Admitted'])[i])]));
}

function clock({early}) {
  return frame('Evidence available at the time of the decision',
    line('M39 81H361',brass,3),[61,197,336].map((x,i)=>[disc(x,81,18),disc(x,81,11),
      line('M'+x+' 72v9l6 3',i===1?red:ice),word(x,53,['Night book','Decision','Later flood'][i])]),
    early?[rect(275,28,103,92,'#27313a'),line('M280 35l92 79M280 114l92 -79',brass,1),word(199,138,'Only evidence available before the order')]:
      word(200,138,'Later observations · Hindsight'));
}

export const plateArt={calls,alarms,chart,spool,sluice,admission,clock};

// A shared circular embossing crosses both margins. The four institutional
// cuts stay distinct even without colour or animation.
const marks={
  foundations:'M-24 13v-24q0 -8 8 -8h32q8 0 8 8v24l-8 -7m-40 7l8 -7',
  maths:'M-24 18l40 -40 6 6 -40 40zM-5 -13l18 18',
  modelling:'M-20 -19h40v6h-40zM-13 -13v26M13 -13v26M-20 13h40v6h-40zM-13 -8l26 7 -26 5 26 5',
  causal:'M0 -23l20 12v22L0 23l-20 -12v-22zM-10 -9v17M0 -13v26M10 -9v17'
};
export function impressedPair(pair,sides) {
  const institutions=pair.split('+');
  const aligned=sides.left && sides.right;
  return frame('Backs of the documents · '+(aligned?'Both half circles align':'Inspect each margin'),
    institutions.map((id,i)=>{
      const turned=i?sides.right:sides.left;
      const x=aligned?200:200+(i?18:-18);
      const side=i?1:-1;
      return group('translate('+x+' 73)',rect(i?0:-147,-46,147,92,turned?'#4c3730':'#222f3a'),
        turned?[
          line('M0 -32a32 32 0 0 '+i+' 0 64',brass,4),
          line('M0 -24a24 24 0 0 '+i+' 0 48',paper,1),
          group('translate('+(side*87)+' 0)',line(marks[id],ice,3))]:
          repeat(5,j=>line('M'+(side*20)+' '+(j*13-28)+'h'+(side*101),brass,1)),
        word(side*75,65,turned?'Impression':'Face'));
    }));
}

// Directorate folios. The blank half represents a missing record, never a
// measured zero. Index cards are schematic and carry no invented case counts.
export function directorateFolio({id,title,left,right,turned,missing=false}) {
  const etching=(back)=>{
    switch(id){
      case 'keys-relay':return back?[
        line('M17 37h123m-46 -14l16 14l-16 14',dark,2),[30,79,128].map(x=>disc(x,37,8,'#863527',dark))]
        :[line('M51 47q10 -4 10 -21a18 18 0 0 1 36 0q0 17 10 21zM65 53h28M79 9v-4',dark,3),disc(79,56,4,dark,dark)];
      case 'keys-petitions':return [
        line('M18 60h120M32 54V24h92v30M24 24L78 9l54 15z',dark,2),
        repeat(5,i=>line('M'+(42+i*18)+' 28v26',dark,4))];
      case 'keys-ward':return [
        repeat(3,i=>line('M17 '+(17+15*i)+'q8 -5 16 0t21 -2t14 1h'+(18+10*i),dark,1.3)),
        line('M104 9v54m9 -54v54m11 -54v54m10 -54v54',back?'#8e3c36':'#375266',4,back?'3 3':undefined)];
      case 'keys-carbon':return [
        line('M42 56V15h73v41M36 58h85M52 22h52M52 31h52M52 40h52M52 49h52',dark,3),
        disc(116,51,13,'#8e3c36'),line('M110 51l5 4l7 -8',paper,2)];
    }
  };
  const panel=(x,label,empty)=>group('translate('+x+' 39)',
    rect(0,0,157,72,paper),rect(5,5,147,62,'none','#a48860'),
    repeat(4,i=>line('M16 '+(19+12*i)+'h125','#ac906e',1)),
    empty?[disc(78,36,19,paper,dark),word(78,41,'?',dark)]:etching(x===214),
    word(78,94,label));
  return frame(title,word(200,27,title),panel(29,left,false),
    turned?panel(214,right,missing):[
      rect(214,39,157,72,'#594333'),rect(219,44,147,62,'none',brass),
      line('M214 39L291 88L371 39',brass),disc(291,84,11,'#8e3c36'),word(292,133,'Folded margin')]);
}
