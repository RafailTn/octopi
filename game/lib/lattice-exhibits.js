// The Academy's ungraded district exhibits. Each mechanism uses only the
// givens on its card. The native controls never touch a lesson, gate or save.
import { h,s,button } from '../../app/runtime/dom.js';

const brass='#eac27d', ice='#9fe1df', paper='#f6e5c4', ember='#f19a77', dark='#122330', slate='#405667';
const line=(d,stroke=brass,width=2,dash)=>s('path',{d,fill:'none',stroke,'stroke-width':width,'stroke-dasharray':dash});
const ring=(cx,cy,r,stroke=brass,fill=dark)=>s('circle',{cx,cy,r,fill,stroke,'stroke-width':2});
const word=(x,y,text,fill=paper)=>s('text',{x,y,fill,'font-size':16,'text-anchor':'middle'},text);
const block=(x,y,width,height,fill,stroke=brass)=>s('rect',{x,y,width,height,fill,stroke});
const group=(transform,...items)=>s('g',{transform},items);
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const star=(x,y,c=paper)=>line('M'+x+' '+(y-6)+'v12m-6 -6h12m-10 -4l8 8m-8 0l8 -8',c,1.5);
const xy=(x,y)=>'('+x+', '+y+')';
function pin(x,y) {
  return [ring(x,y,4,'#917247','#342e33'),line('M'+(x-2)+' '+(y+2)+'l4 -4',brass,1)];
}
function grid() {
  return repeat(13,i=>repeat(5,j=>s('circle',{cx:36+i*24,cy:23+j*24,r:1.35,fill:slate})));
}
function dial(x,y,angle,title,divisions=12) {
  return group('translate('+x+' '+y+')',
    ring(0,0,46),ring(0,0,40,slate),
    repeat(divisions+1,i=>group('rotate('+(-120+i*240/divisions)+')',
      line('M0 -39v'+(i%3?6:10),i%3?brass:paper,1.5))),
    group('rotate('+angle+')',line('M0 9V-35',ice,3),line('M-3 -28L0 -36L3 -28',ice)),
    ring(0,0,5,brass,dark),word(0,64,title));
}

const designs={
  'maths/0':{
    title:'Crossed optical plates',hint:'Insert each plate, then exchange their order. Follow the point from the same origin.',
    keys:['Unlit frame','Stretch','Stretch then turn','Turn','Turn then stretch'],
    read(i) {
      const first=i===1||i===2?[2,0]:i>=3?[0,1]:[1,0];
      const last=i===2?[0,2]:first;
      const reading=[ 'The beam enters at (1, 0).','The horizontal coordinate doubles.',
        'The turn takes the lengthened beam up the vertical axis.',
        'The turn brings the horizontal coordinate to zero.',
        'Doubling zero leaves the turned beam in place.'][i];
      return {first,last,text:reading+' Exit '+xy(...last)+'.'};
    },
    draw({first,last}) {
      const spot=([x,y])=>[68+x*43,115-y*43];
      const turn=first[0]===0;
      const [x,y]=spot(last);
      // Use the beam's own origin and unit spacing for the engraved grid.
      return [repeat(3,i=>[line('M'+spot([i,0])[0]+' 17V115',slate,1),
          line('M68 '+spot([0,i])[1]+'H191',slate,1)]),
        line('M38 115H191M68 127V17',brass,1.5),
        [1,2].map(n=>[word(spot([n,0])[0],138,n),word(51,spot([0,n])[1]+5,n)]),
        line('M68 115H111',paper,3),
        first[0]===2?line('M111 115H154',ice,3):null,
        turn?line('M111 115A43 43 0 0 0 68 72',ice,2,'4 3'):
          last[1]===2?line('M154 115A86 86 0 0 0 68 29',ice,2,'4 3'):null,
        line('M68 115L'+x+' '+y,ice,2),ring(x,y,5,ice,dark),word(68,138,'0'),
        ring(261,74,45),ring(261,74,39,slate),star(261,50),
        word(261,84,xy(...last)),word(261,138,'Exit')];
    }
  },
  'maths/1':{
    title:'Mirror rail',hint:'Move the anchor along the horizontal rail. The plumb line marks the old sight.',
    range:['Anchor x',0,6,0,0.25],
    read(x) {
      const distance=Math.hypot(x-3,4);
      return {x,distance,text:'Anchor '+xy(x,0)+' · reach '+Number(distance.toFixed(3))+' units. '+
        (x===3?'The line now meets the rail at a right angle.':'There is a sideways gap of '+Math.abs(x-3)+' units.')};
    },
    draw({x}){
      const a=108+24*x;
      return [grid(),line('M50 119H310',brass,4),line('M180 23V119',slate,3,'4 3'),
        line('M180 23L'+a+' 119',ice,3),star(180,23),word(227,28,'(3, 4)'),
        repeat(7,i=>[line('M'+(108+i*24)+' 115v8',paper),word(108+i*24,140,i)]),
        block(a-8,112,16,12,dark,ice),x===3?line('M180 102h16v16',ice):null];
    }
  },
  'maths/2':{
    title:'Three axles, one shadow',hint:'Move a single axle by one notch. Compare the spatial marker with its image on the glass.',
    keys:['Rest','Shift x','Shift y','Shift z'],
    read(i) {
      const [x,y,z]=[1,2,3].map(n=>Number(i===n));
      return {x,y,z,text:'Displacement ('+[x,y,z].join(', ')+'). Shadow shift '+xy(x,y)+'. '+
        (i===0?'Both pins are on their starting marks.':z?'The brass pin moved in depth. Its shadow stayed put.':'The shadow leaves the old cross.')};
    },
    draw({x,y,z}) {
      const a=77+x*40+z*28,b=93-y*40+z*17;
      return [line('M77 93h68M77 93V22M77 93l50 31',brass),word(153,98,'x'),word(62,30,'y'),word(138,128,'z'),
        block(205,24,109,96,dark,brass),line('M233 93H301M233 93V36',slate),
        line('M'+a+' '+b+'L'+(233+x*40)+' '+(93-y*40),ice,1,'4 4'),
        star(77,93),star(233,93),ring(a,b,7,brass),ring(233+x*40,93-y*40,7,ice),
        word(92,142,'Axles'),word(257,142,'Glass')];
    }
  },
  'maths/3':{
    title:'The orrery clutch',hint:'Each movement starts from rest and changes one dial. The gears show a local approximation.',
    keys:['Rest','I up','I down','II up','II down'],
    read(i) {
      const a=[0,1,-1,0,0][i],b=[0,0,0,1,-1][i],delta=3*a-4*b;
      return {a,b,delta,text:'Local change ≈ 3 × ('+a+') − 4 × ('+b+') = '+delta+' per tick. '+
        (i?'Release the clutch and try a different direction.':'Only one dial can engage at a time.')};
    },
    draw({a,b,delta}){
      return [dial(91,72,20*a,'Dial I'),dial(269,72,20*b,'Dial II'),
        line('M141 72H219',brass,3),ring(180,72,24,brass),word(180,78,(delta>0?'+':'')+delta,ice)];
    }
  },
  'maths/4':{
    title:'Summit error needles',hint:'Try equal displacements on opposite sides of zero. These are dial positions for the rule X².',
    range:['Set X',-3,3,0,1],
    read(x) {
      return {x,square:x*x,text:'X = '+x+' · X² = '+x*x+'. '+(x?'Set the first needle to '+(-x)+' and compare the second.':'At zero both needles read zero.')};
    },
    draw({x,square}){
      return [dial(88,69,x*40,'X = '+x,6),dial(272,69,-120+square*240/9,'X² = '+square,9),
        line('M144 69h72l-10 -6m10 6l-10 6'),word(180,53,'Square')];
    }
  },
  'maths/5':{
    title:'Rope and brake',hint:'Move the brake until its stop catches. The squared gap is the cost.',
    range:['Brake x',0,4,0,.25],
    read(x) {
      const gap=6-x;
      return {x,gap,cost:gap**2,text:'Rope gap '+gap+' · cost '+gap+'² = '+gap**2+'. '+(x===4?'The stop holds here. Mark six is beyond the rail.':'The stop is fixed at four.')};
    },
    draw({x}){
      const here=54+42*x;
      return [line('M54 92H222',ice,5),line('M222 92H306',ember,2,'5 4'),
        repeat(7,i=>[word(54+i*42,117,i,i>4?ember:paper),line('M'+(54+42*i)+' 86v12')]),
        line('M222 35V98',brass,4),word(222,25,'Stop'),word(306,25,'Target'),
        line('M306 35v58',brass),line('M'+here+' 64H306',ice,2),ring(306,64,5),
        block(here-8,58,16,34,dark,brass),line('M'+(here-5)+' 69h10m-10 7h10')];
    }
  },
  'maths/6':{
    title:'Calibration drawer',hint:'Put both rulers on the same set of strips. The ledger records a comparison, without numerical errors.',
    keys:['Old strips','Fresh strips'],
    read(i) {
      return {fresh:!!i,text:i?'On fresh strips the simpler ruler has lower average squared error. The size of the difference is unknown.':
        'Both rulers fit the old strips closely. The fitting drawer cannot settle performance on new sightings.'};
    },
    draw({fresh}){
      return [word(180,30,fresh?'Fresh calibration':'Fitting drawer'),
        ['Simple','Elaborate'].map((name,i)=>group('translate(0 '+(61+44*i)+')',
          word(66,5,name),block(115,-11,109,22,'#674d2b'),repeat(10,j=>line('M'+(119+11*j)+' -10v'+(j%3?7:13),paper,1)),
          i?repeat(3,j=>ring(145+j*28,9,5)):null,word(282,5,fresh?(i?'Higher':'Lower'):'Close',ice)))];
    }
  },
  'maths/7':{
    title:'The folded sky',hint:'Press the schematic chart, then restore its northern offsets. A cross marks a shoal.',
    keys:['Uncut plate','East–west only','Restore north'],
    read(i) {
      // Each pair straddles the mean latitude. This makes cross-covariance
      // exactly zero, so the first principal axis really is east–west.
      const pairs=[73,126,207,260,307].map((x,j)=>{
        const offset=i===1 ? 0 : [9,13,11,15,12][j];
        return {x,north:86-offset,south:86+offset};
      });
      return {flat:i===1,pairs,text:i===1?'The broad east–west spread remains. The paired marks have fallen together.':
        'Each pair is centred on the horizontal line. North–south offsets cancel within pairs, yet the northern mark always identifies a shoal.'};
    },
    draw({pairs,flat}){
      return [grid(),line('M25 86H330M38 110V20',brass,1),word(50,34,'N'),word(335,79,'E'),
        pairs.map(({x,north,south})=>[line('M'+x+' '+south+'V'+north,ice,1,'2 2'),
          ring(x,south,6,ice),star(x,north,ember)]),word(180,135,flat?'One retained axis':'Two retained axes')];
    }
  },
  'maths/8':{
    title:'The sorting drum',hint:'Feed the supplier shares through the same density screen. One disc represents one quarter of the delivery weight.',
    keys:['Supplier shares','Apply equal densities'],
    read(i) {
      return {filtered:!!i,text:i?'The same positive factor multiplies both shares. After normalising, the northern share is still 3/4.':
        'Before inspecting the specimen, three parts of the weight come from the north and one from the south.'};
    },
    draw({filtered}){
      return [word(65,49,'North'),word(65,104,'South'),line('M101 44H318M101 99H318',slate,3),
        block(204,21,15,98,'#385261'),repeat(8,i=>line('M204 '+(25+i*12)+'l15 7',ice,1)),
        repeat(4,i=>ring((filtered?246:117)+i%3*31,i===3?99:44,11,brass)),
        word(181,138,filtered?'After · same density':'Before · delivery weights')];
    }
  },
  'maths/9':{
    title:'Cutting glass',hint:'Rest the square against each cut. The etched segment meets the rail at a right angle.',
    keys:['Cut A','Cut B'],
    read(i) {
      const margin=i?3:1;
      return {margin,text:'Cut '+(i?'B':'A')+' · the nearest lens is '+margin+' mm from the cut. Both cuts separate the sample correctly.'};
    },
    draw({margin}){
      const y=39+24*margin;
      return [ring(153,39,18,ice),ring(153,39,3,ice),line('M153 39V'+y,ice,3),
        line('M42 '+y+'H318',brass,4),line('M153 '+(y-10)+'h10v10'),
        repeat(margin+1,i=>line('M148 '+(39+i*24)+'h10',paper,1)),
        word(217,(39+y)/2+4,margin+' mm'),word(180,139,'Perpendicular clearance')];
    }
  }
};

export function latticeReading(id,value) {
  return designs[id]?.read(value);
}

export function latticeExhibit(id) {
  if(!Object.hasOwn(designs,id)) return null;
  const design=designs[id];
  const canvas=s('svg',{viewBox:'0 0 360 156','aria-hidden':'true'});
  const controls=h('div',{class:'lattice-fittings'});
  const note=h('output',{class:'lattice-reading','aria-live':'polite'});
  function show(value) {
    const reading=latticeReading(id,value);
    canvas.replaceChildren(block(3,3,354,150,dark,'#9b7952'),block(8,8,344,140,'none','#64573e'),
      ...[15,345].flatMap(x=>[15,141].map(y=>pin(x,y))).flat(),...design.draw(reading).flat(Infinity).filter(Boolean));
    note.textContent=reading.text;
    if(design.keys) Array.from(controls.children).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===value)));
  }
  if(design.range) {
    const [label,min,max,value,step]=design.range;
    const input=h('input',{type:'range',min,max,step,value,'aria-label':label});
    const number=h('span',{},value);
    input.oninput=()=>{number.textContent=input.value;show(Number(input.value));};
    controls.append(h('label',{},h('span',{},label,' · ',number),input));
    show(value);
  } else {
    controls.append(...design.keys.map((name,i)=>button(name,()=>show(i),'ghost small')));
    show(0);
  }
  return h('section',{class:'lattice-exhibit','data-exhibit':id,'aria-label':design.title},
    h('h5',{},design.title),h('p',{},design.hint),canvas,controls,note);
}
