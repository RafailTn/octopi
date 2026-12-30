// Engraved inserts share a 400 by 156 plate. Every moving mark has a written
// equivalent immediately below it. None of the diagrams is an extra dataset.
import { h,s } from '../../app/runtime/dom.js';

const brass='#eac27d', ice='#a4ded5', red='#ef947a', paper='#f0ddba', dark='#13232e';
const line=(d,stroke=brass,width=2,dash)=>s('path',{d,fill:'none',stroke,'stroke-width':width,'stroke-dasharray':dash});
const rect=(x,y,width,height,fill,stroke=brass)=>s('rect',{x,y,width,height,fill,stroke});
const disc=(cx,cy,r,fill=dark,stroke=brass)=>s('circle',{cx,cy,r,fill,stroke,'stroke-width':1.5});
const word=(x,y,text,fill=paper)=>s('text',{x,y,fill,'font-size':24,'text-anchor':'middle'},text);
const group=(transform,...items)=>s('g',{transform},items);
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
// Captions stay at reading size and wrap independently of the engraved marks.
function frame(name,{labels,caption},...items) {
  return h('figure',{class:'record-print'},
    s('svg',{viewBox:'0 0 400 156',role:'img','aria-label':name},
      rect(4,4,392,148,'#10202c','#a68953'),rect(9,9,382,138,'none','#64573e'),
      [16,384].map(x=>[16,140].map(y=>disc(x,y,2,brass))),items),
    h('figcaption',{},labels?h('div',{class:'record-labels'},labels.map(label=>h('span',{},label))):null,caption));
}

function calls({strip,roll,playing,aligned}) {
  const offset=aligned?0:24;
  const holes=roll?[47,223]:[47];
  return frame('Manifest binding and a separately recovered distress strip',
    {caption:strip?'Wrecklight  ·  Last distress calls':'Empty binding  ·  Distress strip wanted'},
    rect(31,22,161,112,paper),rect(208,22,161,112,roll?paper:'#233141'),
    s('g',{class:'binding-holes'},holes.map(x=>[44,112].map(y=>disc(x,y,6,dark,'#87542b')))),
    repeat(3,i=>line('M89 '+(35+10*i)+'h86','#836748',1.5)),
    roll?[line('M265 35h86m-86 10h68m-68 10h77','#836748'),word(295,125,'II','#633221')]:word(288,52,'No citation'),
    word(112,125,'I','#633221'),
    strip?s('g',{class:'binding-strip',transform:'translate('+offset+' 0)'},
      holes.map(x=>[44,112].map(y=>[
        line('M'+x+' '+(y<78?y+9:y-9)+'V78','#633221',8),
        disc(x,y,9,'none','#633221'),disc(x,y,7.5,'none','#c18945')])),
      rect(34,64,310,29,'#613a2e'),
      repeat(14,i=>line('M'+(49+21*i)+' 79h'+(i%3?5:13),paper,4)),
      playing?line('M38 79H64L70 66L76 92L83 79H138L143 66L148 92L156 79H228L233 66L240 92L248 79H340',ice,2):null):null);
}

function alarms(copy) {
  return frame(copy?'Nine overlapping copies with the same blot':'Twenty separate alarm outlets',
    {caption:copy?'One dispatch · Nine impressions':'Twenty independent tests · 5% each'},
    copy?repeat(9,i=>group('translate('+(45+26*i)+' '+(27+i*3)+')',rect(0,0,97,77,paper),
      line('M9 10h75M9 21h68M9 32h72M9 43h65','#70402d',1),disc(14,55,5,'#4e3025','#4e3025'))):
      repeat(20,i=>group('translate('+(42+35*(i%10))+' '+(54+48*Math.floor(i/10))+')',
        disc(0,0,13),line('M-8 4h16L5 -2Q5 -11 0 -11Q-5 -11 -5 -2Z',ice),disc(0,7,1,brass))));
}

function chart({level,leaf,buoy}) {
  const stars=[[41,68],[80,47],[150,70],[209,32],[245,49],[292,34]];
  return frame('Frozen chart, mount and depth axis',
    {caption:(level?'Level sight':'Slipped mount')+(leaf?'  ·  Depth axis visible':'  ·  Compact plate')},
    repeat(7,i=>line('M'+(46+50*i)+' 19v102','#294452',1)),
    repeat(5,i=>line('M26 '+(26+i*21)+'H372','#294452',1)),
    stars.map(([x,y])=>disc(x,y,4,'none','#829792')),
    group('rotate('+(level?0:7)+' 170 62)',line('M41 68L80 47L150 70L209 32L245 49L292 34',ice),
      stars.map(([x,y])=>line('M'+(x-5)+' '+y+'h10m-5 -5v10',paper))),
    line('M30 90H370',brass,1,'4 3'),
    leaf?line('M90 95L253 116l-12 -9m12 9l-13 5',red,3):null,
    buoy?[line('M308 85h48l-8 11h-32ZM332 85V41l12 10h-12M332 96v24',paper),
      disc(332,116,4,ice),line('M314 111l7 -6 5 5 9 -10 8 7 11 -3',ice)]:null);
}

function spool({full,receipt,resolved=true}) {
  return frame(resolved?'Forecast spool and the council printing plate':'Recovered threads on a nacre spool',
    {caption:full?'Full spool · Unequal weights':resolved?'One level in heavy type':'Only one thread visible'},
    [48,349].map(x=>[rect(x-9,28,18,87,'#604939'),disc(x,30,12),disc(x,115,12)]),
    line('M65 70H331',paper,5),
    full?[line('M65 55Q134 36 204 51T332 39',red,2),line('M65 88Q148 121 220 104T332 96',ice,3),
      repeat(11,i=>line('M'+(71+i*25)+' 64v13',dark,1)),word(203,36,'High water',red)]:word(202,45,resolved?'Council circular':'Narrow viewing slit'),
    receipt?group('translate(286 88) rotate(-8)',rect(-26,-27,52,61,paper),disc(0,4,21,'#842f2b'),word(0,12,'XII')):null);
}

function sluice({head,open=true}) {
  const l=[60,90,75][head],r=[90,60,75][head];
  const water=(x,y)=>head===2?[
    rect(x,60,157,57,'none','#608298'),
    repeat(8,i=>line('M'+(x+2+18*i)+' 114l22 -51','#496271',1,'3 4')),
    word(x+78,91,'?')]:[rect(x,y,157,117-y,'#19445a',ice),
    repeat(6,i=>line('M'+(x+10+24*i)+' '+(y+7)+'q6 -5 12 0',ice,1))];
  const gate=open?72:116;
  return frame('Model sluice with two water levels',
    {labels:['Harbour','Outside'],caption:head===2?'Historical levels incomplete':!open?'Model gate shut':head?'Inward flow':'Outward flow'},
    water(29,l),water(214,r),
    line('M174 116V29H226V116M27 118H373',brass,4),
    rect(184,gate-56,32,56,'#66513b'),
    repeat(4,i=>line('M188 '+(gate-48+12*i)+'h24',paper,1)),
    head===2?word(200,137,'?  ·  ?'):open?group(head?'translate(400 0) scale(-1 1)':'',line('M129 104H271l-14 -8m14 8l-14 8',paper,4)):null);
}

function admission({turned}) {
  return frame('The two sides of the Archive and admissions records',
    {labels:turned?['Departures?','Excluded?']:['Returns','Admitted']},
    [35,211].map(x=>[rect(x,32,151,87,paper),repeat(5,j=>line('M'+(x+11)+' '+(45+14*j)+'h129','#815c42',1)),
      turned?line('M'+(x+12)+' 39v70',red):repeat(4,j=>line('M'+(x+16)+' '+(48+14*j)+'q35 8 68 -1t28 -4',dark,2))]));
}

function clock({early}) {
  // Show the sequence without implying that all three events happened at one hour.
  return frame('Evidence available at the time of the decision',
    {labels:['Night book','Decision',early?'':'Later flood'],
      caption:early?'Only evidence available before the order':'Later observations · Hindsight'},
    [107,242].map(x=>group('translate('+x+' 78)',line('M0 0H48L37 -8M48 0L37 8',brass,3))),
    [65,200,335].map(x=>[disc(x,78,40),disc(x,78,35,'none','#75634a')]),
    line('M65 64Q54 59 42 61V93Q54 91 65 96Q76 91 88 93V61Q76 59 65 64V96',ice,3),
    line('M47 70L59 72M47 78L59 80M71 72L83 70M71 80L83 78',ice),
    line('M183 91L187 78L210 55L220 65L197 88ZM187 78L197 88M180 98H221',red,3),
    early?[rect(293,35,84,86,'#27313a'),line('M298 41l74 74M298 115l74 -74',brass,1)]:
      repeat(3,i=>line('M312 '+(65+i*13)+'q6 -7 12 0t12 0t12 0t12 0',ice,3)));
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
    {labels:[sides.left,sides.right].map(turned=>turned?'Impression':'Face')},
    institutions.map((id,i)=>{
      const turned=i?sides.right:sides.left;
      const x=aligned?200:200+(i?18:-18);
      const side=i?1:-1;
      return group('translate('+x+' 73)',rect(i?0:-147,-46,147,92,turned?'#4c3730':'#222f3a'),
        turned?[
          line('M0 -32a32 32 0 0 '+i+' 0 64',brass,4),
          line('M0 -24a24 24 0 0 '+i+' 0 48',paper,1),
          group('translate('+(side*87)+' 0)',line(marks[id],ice,3))]:
          repeat(5,j=>line('M'+(side*20)+' '+(j*13-28)+'h'+(side*101),brass,1)));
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
  const panel=(x,empty)=>group('translate('+x+' 39)',
    rect(0,0,157,72,paper),rect(5,5,147,62,'none','#a48860'),
    repeat(4,i=>line('M16 '+(19+12*i)+'h125','#ac906e',1)),
    empty?[disc(78,36,19,paper,dark),word(78,44,'?',dark)]:etching(x===214));
  return frame(title,{labels:[left,turned?right:'Folded margin']},panel(29,false),
    turned?panel(214,missing):[
      rect(214,39,157,72,'#594333'),rect(219,44,147,62,'none',brass),
      line('M214 39L291 88L371 39',brass),disc(291,84,11,'#8e3c36')]);
}
