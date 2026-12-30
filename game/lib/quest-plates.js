// Engraved inserts for the quest desk. The HTML controls and live reading
// carry the same information as the plate, including the state of each layer.
import { s } from '../../app/runtime/dom.js';

const brass='#eebf7c', paper='#f8deb0', slate='#172336', dark='#0c1421', plum='#9b4c42', glass='#83dfda', chalk='#cbd8e8';
const line=(d,stroke=brass,width=2,fill='none',other={})=>s('path',{d,fill,stroke,'stroke-width':width,...other});
const ring=(cx,cy,r,stroke=brass,fill='none',w=1.5)=>s('circle',{cx,cy,r,fill,stroke,'stroke-width':w});
const box=(x,y,width,height,fill=slate,stroke=brass,rx=2)=>s('rect',{x,y,width,height,rx,fill,stroke});
const at=(x,y,...children)=>s('g',{transform:'translate('+x+' '+y+')'},children);
const turn=(a,x,y,...children)=>s('g',{transform:'rotate('+a+' '+x+' '+y+')'},children);
const note=(x,y,text,fill=paper,size=16)=>s('text',{x,y,fill,'font-size':size,'text-anchor':'middle','font-weight':'600'},text);
const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const selected=(d,i)=>d.includes(i)?glass:'#627183';
const wave=(x,y,n=6)=>at(x,y,line('M0 0'+'q8 6 16 0t16 0'.repeat(n),glass,1.3));
const wing=(x,y,c)=>at(x,y,line('M-28 -13L26 0L-8 15L-3 3Z M-3 3L26 0M-8 15L6 7',c,2));
const house=(x,y,lit)=>at(x,y,line('M-12 0V-18L0 -29L12 -18V0ZM-16 -16L0 -33L16 -16',paper,1.5,slate),
  box(-4,-13,8,9,lit?brass:dark,brass,0));
const drop=(x,y,c)=>at(x,y,line('M0 -9Q-11 5 0 7Q11 5 0 -9Z',c,1.5,c));

function reports(n) {
  return [
    ring(117,76,57,'#956742'),ring(117,76,51,brass,brass),
    many(9,i=>at(i<n?77:196+(i-n)*8,i<n?26:33+(i-n)*2,
      s('rect',{width:80,height:100,fill:paper,'fill-opacity':i<n?.36:1,stroke:'#825334'}),
      ring(10,9,2,slate,slate),ring(70,9,2,slate,slate),
      i>=n-1?note(40,22,'№ '+(i+1),plum):null,
      many(5,j=>line('M12 '+(30+j*7)+'h'+[56,48,54,38,53][j],'#856644',1.8)),
      line('M46 81l-10 -7 8 1 4 -8 3 8 13 -2 -5 7 4 9 -10 -4 -6 6 1 -8 -9 1Z',slate,1,slate),
      ring(33,71,2,slate,slate))),
    n===9?[line('M170 76H186M246 76H264M216 40V48M216 104V112',brass,1),ring(216,76,27,brass),
      note(216,82,'9 / 9')]:null
  ];
}

function frame(d,{ready,missed}) {
  // The same three fittings can be engaged in either a jammed or a working frame.
  const wound=d.includes(2),aligned=d.includes(0)&&!missed;
  return [box(33,34,40,78,dark),many(6,i=>line('M38 '+(49+i*(wound?7:10))+'l30 -9',wound?brass:chalk)),
    line('M52 32V22H87',brass,6),ring(88,22,6,brass,plum),
    ring(148,72,46),ring(148,72,41,glass),many(12,i=>turn(i*30,148,72,line('M148 26V32'))),
    line('M73 66H146M73 78H146',paper,2.5),
    turn(missed?-32:aligned?0:24,148,72,box(141,35,14,74,'#45697e',chalk),line('M148 35V109',paper,1.5)),
    line('M212 22V112M239 22V112',brass,1),
    ready?[box(216,17,19,45,plum),line('M155 66L194 72H296M155 78L194 72',glass,3.5)]:
      [line(missed?'M155 66L212 45M155 78L212 89':aligned?'M155 66L216 70M155 78L216 74':'M155 66L216 57M155 78L216 86',glass,2.5),
        turn(missed?-14:0,226,72,box(216,44,19,56,plum),line('M220 50H231M220 94H231',paper,2)),
        missed?line('M234 40l8 -9M240 48l13 -3M242 56l10 5','#ffad8b',3):null],
    note(54,135,'I'),note(148,135,'II'),note(226,135,'III')];
}

function stair(d) {
  return [
    line('M25 121H59V101H93V81H127V61H161V41H195V21H229M25 84H59V64H93V44H127V24H161','#667e98',3),
    line('M136 101L207 30L219 41L185 75L182 70L178 81L148 111ZM141 106L116 131',selected(d,0),4),
    many(3,i=>at(221+i*10,74,line('M0 -18Q18 0 0 18',selected(d,1)))),
    line('M56 114L69 103M56 103L69 114M56 59L69 48M56 48L69 59',selected(d,2),3),
    line('M227 114Q185 104 223 97T251 113T279 122M211 122L206 137H273L278 122',selected(d,3),3),
    note(88,24,'?'),note(290,126,'?')];
}

const cairns=[[252,30],[57,99],[152,74]];
function slope(d) {
  return [line('M18 127L57 99L99 117L152 74L199 90L252 30L302 126Z','#869eb7',2,'#243951'),
    line('M209 79L252 30L279 82L255 63L243 71L239 61Z',chalk,2,'#4e637d'),
    wave(18,132,9),line('M30 22V119M25 119L30 126L35 119Z',brass,2,brass),
    line('M30 126'+d.map(i=>'L'+cairns[i].join(' ')).join(''),brass,3),
    cairns.map(([x,y],i)=>at(x,y,ring(0,0,5,brass,d.includes(i)?brass:dark),note(0,-11,[110,40,65][i])))];
}

function windowPlate(d) {
  return [line('M59 128V75Q59 35 160 14Q261 35 261 75V128Z',brass,4,'#293952'),
    many(7,i=>ring(98+i*21,54+(i*29)%40,1.3,paper,paper)),
    line('M59 107L111 72L141 94L201 62L261 104V127H59Z',chalk,1,'#172436'),
    d.includes(0)||d.includes(2)?many(3,i=>house(124+36*i,121,d.includes(2))):null,
    d.includes(1)?[box(98,73,125,51,paper),line('M101 76L218 120M101 120L218 76','#ac815e',1)]:null,
    line('M160 16V77M63 68H257',brass,3),ring(160,41,12),box(153,34,14,14,slate,brass,0)];
}

function kiln(d) {
  return [line('M48 132V72Q48 18 105 18H215Q272 18 272 72V132Z','#ae7965',4,'#492d37'),
    line('M79 132V78C79 19 241 19 241 78V132Z',brass,3,dark),
    many(5,i=>at(100+30*i,129,line('M-10 0Q-16 -10 0 -26Q-1 -16 8 -11L11 0Z',plum,1,plum))),
    ring(160,77,39,selected(d,1),'#875042',5),ring(160,77,30,selected(d,1),'#503238',2),
    line('M149 93C132 44 179 40 177 71Q177 91 161 97Z',selected(d,0),3,d.includes(0)?'#ac7055':dark)];
}

function roof(d,{missed}) {
  // Both the bent timber and the suspended load use the same attachment point.
  const joints=[[59,58],[112,49],[160,46]];
  const ribs=[
    y=>'M26 120Q26 81 59 '+y+'Q99 32 160 22Q294 53 294 120',
    y=>'M56 120Q59 68 112 '+y+'Q135 40 160 34Q260 61 264 120',
    y=>'M86 120Q89 66 160 '+y+'Q231 66 234 120'
  ];
  const sag=i=>missed&&i===d.length-1?24:0;
  return [wave(30,124,8),wave(62,132,6),
    joints.map(([,y],i)=>[
      sag(i)?line(ribs[i](y),chalk,1.5,'none',{'stroke-dasharray':'4 5'}):null,
      line(ribs[i](y+sag(i)),['#b4855e','#d1ac7a','#f0d7a1'][i],7-i*2)]),
    joints.map(([x,y],i)=>at(x,y+sag(i),
      line('M0 0v12'),ring(0,12,3),d[i]!=null?[
        line('M0 12l-11 8q-8 25 11 25q19 0 11 -25Z',brass,2,plum),note(0,38,[4,9,1][d[i]],paper,16)]:null)),
    many(4,i=>ring(204+i*14,115+(i%2)*4,2,glass,glass))];
}

function tracks(d) {
  return [line('M132 118C1 132 22 17 102 26C211 38 187 107 132 118Z',brass,2,'none',{'stroke-dasharray':'5 5'}),
    many(5,i=>turn(72*i,107,74,line('M91 48Q75 29 91 26M105 48Q124 29 105 26',chalk,3))),
    line('M162 85Q189 77 163 66',selected(d,0),5),line('M149 85Q127 77 149 66',selected(d,2),5),
    many(5,i=>ring(243+i*7,34+i*3,5-i*.45,selected(d,1),selected(d,1))),
    line('M223 86C206 114 242 123 241 94Z',selected(d,3),3,selected(d,3)),
    line('M202 116L272 20',brass,1,'none',{'stroke-dasharray':'4 6'})];
}

function nursery(d) {
  return [box(28,27,132,95,slate),box(160,27,132,95,slate),
    note(94,46,'Yesterday'),note(226,46,'Tomorrow'),
    many(3,i=>[line('M40 '+(63+20*i)+'h104M176 '+(63+20*i)+'h104','#726657',1),
      d.includes(0)?many(4,j=>drop(54+j*25,58+20*i,glass)):null,
      d.includes(1)?many(4,j=>box(182+j*25,53+20*i,12,12,dark,brass,0)):null]),
    line('M158 22V127M162 22V127',brass,1)];
}

function rope(d) {
  return [line('M22 112H298M22 119H298',brass,3),[4,5,6].map((t,i)=>at(70+i*90,112,
    note(0,23,t+' h'),ring(0,3,7,brass,d[i]!==undefined?plum:dark),
    d[i]===0?[line('M-25 -22C-6 -38 -28 -76 0 -76C28 -76 6 -38 25 -22Z',brass,3,'#765c36'),ring(0,-16,5,brass,brass)]:
    d[i]===1?many(4,j=>drop(-20+14*j,-42+(j%2)*12,glass)):
    d[i]===2?[line('M0 -84V-18',brass,6),wave(-32,-49,2),wave(-32,-43,2),line('M0 -43V-18',glass,6)]:
    note(0,-42,'—')))];
}

function wax(d) {
  return [line('M45 77H275',brass,3),note(160,21,'→',paper,18),
    [0,1,2].map(i=>at(66+94*i,77,ring(0,0,36,brass,slate),d[i]===undefined?note(0,4,i+1):
      d[i]===0?[many(5,j=>line('M'+(-20+j*10)+' -20v40',chalk,3)),line('M-26 -13H26M-26 13H26',brass,5)]:
      turn(d[i]===1?180:0,0,0,ring(0,0,28,plum,plum),ring(0,0,15,paper),
        many(8,j=>turn(j*45,0,0,line('M0 -17V-23',paper,2))),line('M-5 -7L7 0L-5 7Z',paper,2,paper))))];
}

function gate(d) {
  return [box(28,25,264,100,'#222d43'),line('M160 25V125M28 75H292',brass,2),
    note(94,20,'Wealth'),note(226,20,'Neither'),
    d.includes(0)?[[94,50],[94,100],[226,100]].map(([x,y])=>at(x,y,ring(0,0,13,brass),line('M-7 0L-2 5L7 -7',glass,3))):null,
    d.includes(1)?[line('M50 110H123V64H209V41H294L286 34M294 41L286 48',chalk,3),ring(226,50,16,chalk)]:null,
    note(94,142,'Both'),note(226,142,'Gift')];
}

function washing(d) {
  return [line('M19 18Q155 59 301 18M26 16V134M294 16V134',brass,3),
    d.map((n,i)=>at(62+110*i,33,box(0,0,85,84,paper),
      // The four close stitches and the single far stitch reverse together.
      s('g',{transform:n===1?'translate(85 0) scale(-1 1)':null},
        [10,20,30,40,73].map(x=>line('M'+x+' 3v74',plum,5)),
        line('M6 69H44M68 69H78',plum,3)),
      line('M5 80H80','#875042',1.5,'none',{'stroke-dasharray':'3 4'}),
      box(16,20,53,35,slate),note(42,45,n===1?'14':'41',paper,21),note(42,102,n===2?'Return':'Out',paper,16)))];
}

function pane(n) {
  return [box(53,16,214,119,'#24445a'),line('M160 16V135M53 73H267',chalk,3),
    wing(160,41,glass),at(160,113-n*18,box(-64,-22,128,44,'#1c366d',chalk),
      line('M-64 -22L0 7L64 -22M-64 22L-19 -3M64 22L19 -3',chalk,1),
      wing(0,0,n===4?glass:brass))];
}

function tube(n) {
  return [line('M88 75H241',brass,24),line('M88 75H241',slate,18),
    line('M88 64L44 36V114L88 86M241 64L277 36V114L241 86',brass,3,'#765c36'),
    many(3,i=>at(111+i*50,75,box(-9,-16,18,32,slate),
      turn(i<n?0:90,0,0,line('M-10 0H10',i<n?glass:plum,5)))),
    wave(54,75,1),n===3?[wave(244,75,2),note(160,122,'Em · ber',glass,20)]:note(160,122,n===2?'Em …':'…',paper,18)];
}

const traces=[
  ['M56 96Q104 28 243 38L264 24','#ff9c82','12 5'],
  ['M56 96Q154 134 216 50L230 26','#93d2ff','8 4 2 4'],
  ['M56 96Q114 84 178 31L214 21',paper,'2 5'],
  ['M56 96Q263 151 245 68C207 15 26 39 36 102L25 90M36 102L48 89',glass,'none']
];
function trace(i,path=traces[i][0]) {
  return line(path,traces[i][1],3,'none',{'stroke-dasharray':traces[i][2],'stroke-linecap':'butt'});
}
export function routeSample(i) {
  return s('svg',{class:'quest-route-sample',viewBox:'0 0 54 8','aria-hidden':'true'},trace(i,'M1 4H53'));
}
function routes(d) {
  return [line('M15 115L35 86L51 89L56 96L69 122L83 131M227 15L248 44L296 76L291 104L304 120',chalk,2),
    wave(92,64,3),wave(126,91,2),ring(56,96,6,brass,brass),
    d.map(i=>trace(i))];
}

function promise(d) {
  return [ring(67,75,34,brass),ring(67,75,25,brass),line('M101 68H289V82H271V106H240V82H216V104H185V82H155V102H124V82H101Z',brass,3),
    d.includes(0)?[line('M55 75C45 56 85 48 78 71S52 86 55 75M78 64Q76 105 59 91',glass,3),box(126,85,27,15,glass)]:null,
    d.includes(1)?[line('M185 61V29H214V61M185 48H214',glass,3),box(187,85,27,17,glass)]:null,
    d.includes(2)?[drop(255,45,glass),box(242,85,27,19,glass)]:null];
}

export const plates={
  'nine/bundle':reports,'colour/light':frame,'brothers/stone':stair,'mountain/traverse':slope,'window/pane':windowPlate,
  'unfinished/fire':kiln,'cathedral/roof':roof,'footprints/trail':tracks,'children/bed':nursery,
  'bell/timeline':rope,'hands/relay':wax,'plans/outside':gate,'blanket/return':washing,
  'envelope/open':pane,'ember/nurse':tube,'thimble/file':routes,'sounder/key':promise
};

export function questPlate(key,draft,reading) {
  return s('svg',{viewBox:'0 0 320 150','aria-hidden':'true','stroke-linejoin':'round','stroke-linecap':'round'},
    box(2,2,316,146,dark,'#997552',7),box(6,6,308,138,slate,'#674f3e',4),
    many(13,i=>line('M15 '+(15+i*10)+'h290','#243044',1)),
    [14,306].map(x=>[14,136].map(y=>at(x,y,ring(0,0,4,brass,'#866442'),line('M-2 2L2 -2',dark,1.2)))),
    plates[key](draft,reading));
}
