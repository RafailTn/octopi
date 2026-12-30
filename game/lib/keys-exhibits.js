// The court's practice models use the assumptions printed on the original
// exhibit. Numbers of illustrated possibilities are not empirical counts.
import { h,s } from '../../app/runtime/dom.js';

const ink='#152130',sun='#ecc684',chalk='#f7e7c9',red='#f6a287',sea='#70c9c1';
const stroke=(d,color=sun,width=2,dash)=>s('path',{d,stroke:color,fill:'none','stroke-width':width,'stroke-dasharray':dash});
const box=(x,y,width,height,fill=ink,color=sun)=>s('rect',{x,y,width,height,fill,stroke:color});
const dot=(cx,cy,r,fill=ink,stroke=sun)=>s('circle',{cx,cy,r,fill,stroke,'stroke-width':2});
const text=(x,y,label,fill=chalk)=>s('text',{x,y,fill,'font-size':15,'text-anchor':'middle'},label);
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const at=(x,y,...body)=>s('g',{transform:'translate('+x+' '+y+')'},body);
const hull=()=>[stroke('M-29 1h58l-9 10h-38ZM-2 0v-30L-25 -5h21M3 -22l17 15H3',chalk),
  stroke('M-30 17q8 -5 16 0t16 0t16 0t16 0',sea)];
const stamp=(x,y)=>at(x,y,dot(0,0,9,'#792e25'),stroke('M-4 0l3 4 6 -8',chalk));
const arrow=(x,y,to)=>at(x,y,stroke('M0 0H'+to+'m'+(to>0?-7:7)+' -5l'+(to>0?7:-7)+' 5l'+(to>0?-7:7)+' 5',sea,2));

export function readExhibit(id,n) {
  switch(id) {
    case 'foundations/1':return [
      'The returning crews report a mean delay near two hours. The interval describes the source that could file a return.',
      'The departure roll is missing. Even a narrow interval on the first leaf cannot supply the journeys on the second.',
      'Leave the second column unfilled. An unknown delay is different from a recorded delay of zero.'
    ][n];
    case 'causal/0':return [
      'The tide is high in this model. It triggers both the bell and the flood.',
      'You have cut the bell rope. The water still reaches the quay. A forced silence tells us nothing new about the tide.',
      'With the rope attached, the quiet bell gives information about the tide. Observing quiet differs from cutting the rope.'
    ][n];
    case 'causal/1':return [
      'All four event combinations are possible. Their arrangement describes possibilities, not equally likely outcomes.',
      'Only three combinations cause a dispatch. Neither event occurring leaves the clerk with nothing to deliver.',
      'Among dispatches without a leak, only a strike remains possible. The restriction creates information about the other cause.'
    ][n];
    case 'causal/2':return [
      'Select cracked hulls. Every vessel in this group was towed.',
      'The clerk made another copy. All the copied entries are still in the tow column.',
      'The comparison column contains no untreated cracked hulls. No amount of recopying can reveal their outcomes without towing.'
    ][n];
    case 'causal/3':{
      const k=n===0?1:4;
      return 'Treated share '+k+'/5. Each treated record receives the reciprocal weight 5/'+k+' = '+(5/k)+'. The '+k+' illustrated treated '+(k===1?'record represents':'records together represent')+' five under this rule.';
    }
    case 'causal/4':return [
      'The first dial points to the second. Dependence is compatible with this map.',
      'The second dial points to the first. The same dependence is compatible with the reversed map.',
      'Keep both diagrams. A direction would require further assumptions, timing evidence or intervention.'
    ][n];
  }
}

function draw(id,n) {
  switch(id){
    case 'foundations/1':return [
      at(55,70,hull()),box(95,18,211,91,'#ead3a5'),stroke('M198 19v90','#784532'),
      text(146,41,'Returns',ink),text(146,75,'≈ 2 hours',ink),stroke('M118 85h56m-43 -4v8m30 -8v8','#784532'),
      n?[text(251,41,'Departures',ink),stroke('M212 58h80M212 77h80M212 96h80','#88593d',1,'3 3'),n===2?text(251,74,'Unknown',ink):null]:
        box(198,18,108,91,'#57332c'),n===0?stamp(251,63):null];
    case 'causal/0':return [
      box(31,82,92,27,'#64452e'),box(18,n===2?100:72,280,n===2?12:40,'#246472',sea),
      stroke('M196 98V26h54v72M210 59h26l-4 -9q0 -22 -9 -22t-9 22z',sun,3),dot(223,63,3,sun),
      stroke('M238 45H278V98',n===1?red:chalk,2,n===1?'11 13':null),
      n===0?stroke('M205 40q-6 7 0 15M242 40q6 7 0 15',sea):null,
      n===1?stroke('M272 78l12 -12m-12 0l12 12',red,3):null,
      text(77,51,n===2?'Low tide':'High tide')];
    case 'causal/1':return repeat(4,i=>{
      const visible=n===0 || (n===1?i>0:i===1);
      return at(13+i*76,22,box(0,0,67,86,visible?'#28424a':ink,visible?sun:red),
        text(33,22,i&2?'Leak':'Dry'),text(33,42,i&1?'Strike':'Work'),
        i>0?stamp(33,65):text(33,71,'—'),visible?null:stroke('M47 64l14 14m0 -14l-14 14',red,3));
    });
    case 'causal/2':return [text(85,26,'Towed'),text(237,26,'Untreated'),
      box(18,34,136,75),box(166,34,136,75),
      n===1?[at(50,78,hull()),at(119,78,hull())]:at(85,78,hull()),
      n===2?[stroke('M193 62l18 18m0 -18l-18 18',red,3),text(247,77,'Empty')]:null];
    case 'causal/3':return [
      text(160,27,'Treatment probability · Ward '+(n?'II':'I')),
      repeat(5,i=>at(48+56*i,60,dot(0,0,17,i<(n?4:1)?'#30575b':ink),
        i<(n?4:1)?stroke('M-7 0h14M0 -7v14',chalk,3):stroke('M-5 0h10',sun))),
      repeat(n?4:1,i=>box(30+i*260/(n?4:1),92,260/(n?4:1)-2,11,'#468582',chalk))];
    case 'causal/4':return (n===2?[0,1]:[n]).map((v,i)=>at(0,n===2?39+i*54:67,
      [70,250].map((x,j)=>[dot(x,0,20),text(x,5,j?'B':'A')]),arrow(v?222:98,0,v?-124:124)));
  }
}

const controls={
  'foundations/1':['Departure roll','Read returns','Open binding','Mark unknown'],
  'causal/0':['Bell rope','Tide rises','Cut the rope','Observe quiet'],
  'causal/1':['Dispatch rule','All events','Dispatches','Then rule out leaks'],
  'causal/2':['Cracked hull register','Original','Copy entries','Inspect gap'],
  'causal/3':['Ward ledger','One in five','Four in five'],
  'causal/4':['Direction of the link','A → B','B → A','Retain both']
};

export function keysExhibit(id) {
  if(!controls[id])return null;
  const [title,...options]=controls[id];
  const plate=s('svg',{viewBox:'0 0 320 128','aria-hidden':'true'});
  const note=h('p',{class:'record-note','aria-live':'polite'});
  const lever=h('input',{type:'range',min:0,max:options.length-1,step:1,value:0,'aria-label':title});
  const index=h('output',{});
  function show(){
    const n=Number(lever.value);
    plate.replaceChildren(box(3,3,314,122),s('g',{},draw(id,n)));
    note.textContent=readExhibit(id,n);
    lever.setAttribute('aria-valuetext',options[n]);
    index.textContent=options[n];
  }
  lever.oninput=show;show();
  return h('section',{class:'record-instrument court-dial'},h('h4',{},title),h('div',{class:'record-engraving'},plate),
    h('label',{},index,lever),h('div',{class:'court-stops'},options.map(title=>h('span',{},title))),note);
}
