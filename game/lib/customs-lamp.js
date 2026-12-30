// The lamp is a reversible view of the three saved dials. A player may
// change the pool size last, so impossible drafts must remain editable.
import { s } from '../../app/runtime/dom.js';

export function inspectionReading([marked, hit, falseAlarm]) {
  const clean=1000-marked, flags=hit+falseAlarm;
  const valid=hit<=marked;
  const sources=hit+' of '+marked+' marked · '+falseAlarm+' of '+clean+' unmarked';
  const tray=!valid ? 'Only '+marked+' bear the mark. The lamp cannot take '+hit+' from that pool.' :
    !flags ? 'No flags yet. The share among flags is undefined when the tray is empty.' :
    hit+' true + '+falseAlarm+' false = '+flags+' flags · Marked share '+hit+'/'+flags;
  return {valid,flags,sources,tray};
}

export function stampRelease(appealed) {
  return 'A traveller holds out a stamped pass. “May I see both columns?” The forked brass stamp fits a different catalogue slot. '+
    (appealed ? 'Sella kept a rubbing of the maker’s mark. The next family can take both impressions to the appeal desk.' :
      'A specimen from the customs desk lets you compare the impressions.')+
    ' Open Harbour register → Saltstone Customs → The second stamp.';
}

// Engraved lamp channels meet under the eye. Each source bar uses its own
// denominator. On the combined tray the entire bar represents all flags.
export function lampArt(values,{pooled=false,dial=0}={}) {
  const [marked,hit,falseAlarm]=values;
  const {valid,flags}=inspectionReading(values);
  const gold='#f5cb83', dark='#09141f', blue='#a7ecff', red='#ffaf89';
  const panel=s('svg',{class:'instrument-live customs-glass',viewBox:'0 0 768 512','aria-hidden':'true'});
  const put=(tag,attrs,text)=>panel.append(s(tag,attrs,text));
  const tag=(x,y,text,fill=gold,size=30)=>put('text',{x,y,fill,'font-size':size,'text-anchor':'middle','font-weight':650},text);
  const plate=(x,y,w,h,stroke)=>put('rect',{x,y,width:w,height:h,fill:dark,stroke,'stroke-width':3,rx:5});
  const bar=(x,y,width,fill)=>put('rect',{x,y,width,height:13,fill});
  for(const [i,n,f,label,colour] of [[1,marked,hit,'Marked',blue],[2,1000-marked,falseAlarm,'Unmarked',red]]) {
    const x=i===1 ? 116 : 652;
    const active=dial===0 || dial===i;
    const d='M384 172 L'+x+' 260 V355 Q'+x+' 372 '+(i===1?150:618)+' 381 L384 433';
    put('path',{d,fill:'none',stroke:dark,'stroke-width':12});
    put('path',{d,fill:'none',stroke:active?colour:'#928169','stroke-width':active?6:3,class:active?'flow':''});
    plate(x-96,218,192,132,active?colour:'#998364');
    if(active) put('path',{d:'M'+(x-12)+' 194 h24 l-12 16 Z',fill:colour});
    tag(x,254,label,colour);
    tag(x,300,f>n?'Overfull':n?f+' / '+n:'Empty','#fff3d4',34);
    bar(x-77,317,154,'#374652');
    if(n && f<=n) bar(x-77,317,154*f/n,colour);
  }
  plate(120,390,528,102,gold);
  if(!valid) tag(384,453,'Too many true flags',red,34);
  else if(pooled) {
    tag(384,437,flags ? hit+' marked among '+flags+' flags' : 'Inspection tray empty','#fff3d4',32);
    bar(151,458,466,'#374652');
    if(flags) {
      const split=466*hit/flags;
      bar(151,458,split,blue);
      bar(151+split,458,466-split,red);
    }
  } else {
    tag(384,430,'1,000 arrivals',gold,30);
    tag(384,472,marked+' marked · '+(1000-marked)+' unmarked','#fff3d4',31);
  }
  return panel;
}
