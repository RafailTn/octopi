// The controls stay native, with a matching physical response in the 768 × 512
// space of the mechanism. Only the saved board determines the scene.
import { lampArt } from './customs-lamp.js';
import { s } from '../../app/runtime/dom.js';
import { beam, risks, strata, weights, admissions, oracleScores, alarmMass } from './puzzles.js';

const brass='#ffe09c', blue='#86e4ff', red='#ff977d', ink='#0b1020';

// Each paired reading keeps its ink and silhouette when the plate is turned.
export const pairInk=[blue,brass];
export function pairMark(i,x,y,r,on=true) {
  const paint={fill:on?pairInk[i]:ink,stroke:on?ink:'#968970','stroke-width':3};
  return i?s('path',{d:`M${x} ${y-r}l${r} ${r} -${r} ${r} -${r} -${r}Z`,...paint})
    :s('circle',{cx:x,cy:y,r,...paint});
}

// A static arrow or stop stays legible when the flow animation is disabled.
export function routeMark(x,y,u,v,open,colour) {
  const angle=Math.atan2(v-y,u-x)*180/Math.PI;
  return s('path',{transform:`translate(${x} ${y}) rotate(${angle})`,
    d:open?'M-14 -14L16 0L-14 14Z':'M-5 -15H5V15H-5Z',
    fill:open?colour:'#ffac91',stroke:ink,'stroke-width':3});
}

export function weightPosition(values,i) {
  const [picked,replacement]=values;
  const total=60-(weights[picked-1]??0)+(picked?replacement:0);
  const x=126+i*129, f=(x-82)/604, lifted=picked===i+1, sag=total*.78;
  const hook=65+sag*4*f*(1-f);
  return {x,hook,lifted,sag,top:lifted?hook+40:208+weights[i]*4};
}

export function instrument(id,values,view) {
  if(id==='base-rate-basilisk') return lampArt(values,view);
  const panel=s('svg',{class:'instrument-live',viewBox:'0 0 768 512','aria-hidden':'true'});
  const put=(tag,attrs,text)=>panel.append(s(tag,attrs,text));
  const line=(x1,y1,x2,y2,stroke=brass,width=5,flow=false)=>{
    put('line',{x1,y1,x2,y2,stroke,'stroke-width':width,'stroke-linecap':'round',class:flow?'flow':''});
  };
  const disc=(cx,cy,r,fill=brass,stroke=ink)=>put('circle',{cx,cy,r,fill,stroke,'stroke-width':3});
  const label=(x,y,text,fill=brass,size=26)=>put('text',{x,y,fill,'text-anchor':'middle',stroke:ink,'stroke-width':7,'paint-order':'stroke', 'font-size':size,'font-weight':700},text);
  const path=(d,stroke=brass,width=5,fill='none')=>put('path',{d,fill,stroke,'stroke-width':width,'stroke-linejoin':'round'});
  function plate(x,y,width,height,rx=10) {
    put('rect',{x,y,width,height,rx,fill:'#091727',stroke:'#c19d62','stroke-width':3});
    put('rect',{x:x+7,y:y+7,width:width-14,height:height-14,rx:rx-5,fill:'none',stroke:'#655439','stroke-width':2});
    for(const i of [x+14,x+width-14])for(const j of [y+14,y+height-14])disc(i,j,5);
  }
  function gauge(x,y,value,max,colour=blue,h=120) {
    put('rect',{x:x-10,y:y-h,width:20,height:h,fill:ink,stroke:brass,'stroke-width':2,rx:6});
    const depth=h*Math.max(0,Math.min(1,value/max));
    put('rect',{x:x-7,y:y-depth,width:14,height:depth,fill:colour,rx:3});
    line(x-12,y-depth,x+12,y-depth,brass,3);
  }
  function balance(x,y,delta,caption) {
    const d=Math.max(-36,Math.min(36,delta*.48));
    line(x-105,y-d,x+105,y+d,ink,14);
    line(x-105,y-d,x+105,y+d,brass,7);
    disc(x,y,10);
    panel.append(pairMark(0,x-105,y-d,15),pairMark(1,x+105,y+d,18));
    label(x,y+57,caption+' '+(+delta.toFixed(2))+' pp');
  }
  const [a,b,c,d,e]=values;
  switch(id) {
    case 'outlier': {
      const rope='M82 65 Q384 '+(65+2*weightPosition(values,0).sag)+' 686 65';
      path(rope,ink,15);path(rope,brass,6);
      weights.forEach((w,i)=>{
        const {x,hook,lifted,top}=weightPosition(values,i);
        line(x,hook,x,top,ink,11);line(x,hook,x,top,brass,4);
        disc(x,hook,7);
        const r=26+w*.64;
        path('M'+(x-12)+' '+(top-12)+' h24 l'+(r-12)+' 24 v45 h-'+(2*r)+' v-45 Z',lifted?blue:brass,5,lifted?'#244658':'#382014');
        line(x-r+4,top+47,x+r-4,top+47,lifted?blue:brass,3);
        if(lifted) {
          line(x,top+82,x,270+b*3,blue,4,true);
          disc(x,270+b*3,29,ink,blue);label(x,279+b*3,b,blue);
        }
      });
      break;
    }
    case 'forking-paths-hydra': {
      const masses=alarmMass(a);
      // A collar for each test, irrespective of how many single-alarm
      // positions the current draft assumes. Never draw a 21st test.
      for(let j=0;j<20;j++){
        const theta=(j/19-.5)*Math.PI;
        const x=384+302*Math.sin(theta),y=228-176*Math.cos(theta);
        disc(x,y,13,j<a?brass:ink,j<a?ink:'#ae9b7a');
        if(j<a)disc(x,y,5,ink);
      }
      [b,c,d].forEach((open,i)=>{
        const x=[185,340,570][i];
        line(384,179,x,335,open?blue:ink,7,!!open);
        if(a!==20&&i){label(x,452,'?');return;}
        gauge(x,397,masses[i],1,open?blue:brass,110);
        label(x,452,+(100*masses[i]).toFixed(1)+'%');
      });
      break;
    }
    case 'commutator-imp': {
      const [x,y]=beam(a,b), [u,v]=beam(c,d);
      // Cover the painted crossing. Separate input rails feed one common
      // coordinate plane, so matching x alone cannot merge the two marks.
      plate(53,36,662,292,18);
      const X=n=>562+16*n, Y=n=>294-16*n;
      // Unit dots keep the output plane calibrated without a second set
      // of continuous lines behind the two light paths.
      line(X(0),90,X(0),294,'#997d54',3);
      line(452,Y(0),702,Y(0),'#997d54',3);
      for(let i=-6;i<=8;i++) {
        line(X(i),290,X(i),298,'#997d54',2);
        for(let j=1;j<=12;j++) if(i) put('circle',{cx:X(i),cy:Y(j),r:1.75,fill:'#536e82'});
      }
      for(let j=1;j<=12;j++)line(558,Y(j),566,Y(j),'#997d54',2);
      label(154,79,'I');label(323,79,'II');
      [[x-e,y],[u,v]].forEach(([p,q],i)=>{
        const row=i?266:138, colour=pairInk[i];
        const trace=`M74 ${row}H385C423 ${row} 420 ${Y(q)} ${X(p)} ${Y(q)}`;
        for(const lx of [154,323]){
          disc(lx,row,50,'#152c41','#96794a');
          disc(lx,row,42,'#122335',colour);
        }
        path(trace,ink,11);path(trace,colour,5);
        panel.append(routeMark(239,row,320,row,true,colour));
        label(184+i*400,392,i?'Lower':'Upper',colour);
        label(184+i*400,438,`(${p}, ${q})`,colour,34);
      });
      if(e){
        put('line',{x1:X(x),y1:Y(y),x2:X(x-e),y2:Y(y),stroke:blue,'stroke-width':3,'stroke-dasharray':'5 5'});
        disc(X(x),Y(y),5,ink,blue);
      }
      const aligned=x-e===u&&y===v;
      disc(X(x-e),Y(y),aligned?16:9,ink,blue);
      panel.append(pairMark(1,X(u),Y(v),11));
      label(384,370,'Shift ←');
      break;
    }
    case 'singular-shade': {
      const x=384+28*a,y=248-28*b;
      line(244,108,524,248,brass,4);
      for(let i=-5;i<=5;i+=2)disc(384+28*i,248-14*(5-i),6,brass);
      line(384,248,x,y,ink,12);line(384,248,x,y,blue,6);
      disc(x,y,10,blue);
      [169,602].forEach((gx,i)=>{
        gauge(gx,351,a+2*b+15,30,blue,150);
        const side=i?1:-1;
        for(const target of [0,5]){
          const gy=276-5*target;
          line(gx+side*12,gy,gx+side*28,gy,brass,4);
          label(gx+side*51,gy+(target?5:12),target*(i+1));
        }
      });
      break;
    }
    case 'saddle-wyvern': {
      const [x,y]=[[1,0],[1,1],[-1,1],[0,1]][d];
      const height=(u,v)=>(a*u*u+2*b*u*v+c*v*v)/2;
      const point=(u,v,z=height(u,v))=>[384+124*(u-v),248-43*(u+v)-5.5*z];
      // Occlude the fixed saddle in the painting. Only the live surface
      // belongs inside the aperture, including the initially flat plane.
      const arch='M78 342V233Q78 25 384 25T690 233V342Z';
      path(arch,ink,13);path(arch,'#c19d62',4,'#091727');
      path('M93 330V233Q93 40 384 40T675 233V330','#635336',2);
      const trace=points=>points.map((p,i)=>(i?'L':'M')+p.join(' ')).join('');
      const base=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>point(u,v,0));
      path(trace(base)+'Z','#b59363',3,'#e7be7010');
      for(let j=0;j<=20;j++){
        const t=Math.PI*j/20;
        const sx=291*Math.cos(t),sy=193*Math.sin(t);
        const f=j%5===0?.92:.96;
        line(384+sx,233-sy,384+f*sx,233-f*sy,'#b59363',j%5===0?4:2);
      }
      // A coarser wireframe leaves the selected direction easy to trace.
      // Keep the full curve sampling along each wire and along the step.
      const half=3;
      for(const swap of [false,true])for(let j=-half;j<=half;j++){
        const row=Array.from({length:21},(_,i)=>{
          const u=(i-10)/10, v=j/half;
          return swap?point(v,u):point(u,v);
        });
        if(!swap&&j<half){
          const next=row.map((_,i)=>point((10-i)/10,(j+1)/half));
          path(trace(row.concat(next))+'Z','none',0,j%2?'#264f6a99':'#193d5299');
        }
        path(trace(row),j?'#6dc1db':blue,j?2:3);
      }
      const [px,py]=point(x,y),[ox,oy]=point(x,y,0);
      const step=trace(Array.from({length:13},(_,i)=>point(x*i/12,y*i/12)));
      line(ox-16,oy,ox+16,oy,brass,4);
      line(ox,oy,px,py,brass,3,true);
      path(step,ink,12);path(step,brass,6);
      disc(384,248,9,ink,brass);disc(px,py,10,height(x,y)<0?blue:red);
      label(384,276,'0');
      ['xx','xy / yx','yy','Step'].forEach((name,i)=>label(768*(i+1)/5,380,name));
      break;
    }
    case 'dimension-leviathan':
      values.slice(0,8).forEach((v,i)=>{
        if(!v)return;
        const t=i*Math.PI/4;
        const x=384+205*Math.sin(t),y=205-126*Math.cos(t);
        if(v===2)disc(x,y,54,ink,red);
        else line(384,205,x,y,blue,5,true);
      });
      for(let i=0;i<30;i++) {
        const phi=i*Math.PI/15;
        const x=384+310*Math.sin(phi),y=242-216*Math.cos(phi);
        disc(x,y,13,ink,'#ac956e');
        if(i<values[8])path(`M${x-6} ${y+6}l12 -12m-10 0h10v10`,brass,4);
        else line(x-5,y,x+5,y,'#ac956e',3);
      }
      break;
    case 'flat-prior-phantom': {
      const pow=a+b-4;
      const X=t=>175+27*(t-1);
      const Y=t=>239-120*Math.pow(t,pow)/Math.max(1,Math.pow(16,pow));
      plate(151,88,453,177);
      line(X(1),241,X(16),241,brass,3);
      for(let t=1;t<=16;t++)line(X(t),241,X(t),t%5===1?254:248,'#9c8b73',2);
      if(a&&b){
        const curve=(lo,hi)=>Array.from({length:(hi-lo)*4+1},(_,i)=>{
          const t=lo+i/4;
          return 'L'+X(t)+' '+Y(t);
        }).join(' ');
        const area=(lo,hi,colour)=>path('M'+X(lo)+' 241 '+curve(lo,hi)+' L'+X(hi)+' 241 Z','none',0,colour);
        area(1,16,'#071024cc');
        if(d>c) area(c,d,'#86e4ffaa');
        path('M'+X(1)+' '+Y(1)+' '+curve(1,16));
      }
      for(const stop of [c,d]) line(X(stop),106,X(stop),253,brass,4);
      break;
    }
    case 'overdispersion-ogre':
      [a,b].forEach((n,j)=>{
        const x=192+384*j;
        label(x,88,j?'Between':'Within',pairInk[j]);
        put('rect',{x:x-80,y:201,width:160,height:97,rx:10,fill:'#0a172ef5',stroke:'#b89a65','stroke-width':3});
        for(let k=0;k<15;k++)panel.append(pairMark(j,x-56+28*(k%5),278-28*Math.floor(k/5),12,k<n));
      });
      gauge(384,233,a+b,30,blue,120);
      label(384,455,(a+b)+' ÷ '+c);
      break;
    case 'divergence-djinn':
      [d,e,values[5]].forEach((on,j)=>{
        const x=180+j*204;
        if(on) line(x,387,384,215,j===1?brass:blue,8,true);
      });
      [a,b,c].forEach((n,j)=>{
        const r=172-48*j;
        put('ellipse',{cx:384,cy:216,rx:r*1.35,ry:r*.75,fill:'none',stroke:n?blue:ink,'stroke-width':n?24*2**(-n)+2:3});
      });
      break;
    case 'overfit-kraken': {
      const [left,right]=oracleScores(values);
      const max=Math.max(.001,left,right);
      const loaded=values.slice(0,5).some(Boolean);
      [left,right].forEach((v,i)=>{
        const x=236+i*296;
        disc(x,306,65,'#09152bba',values[6]===i+1?brass:ink);
        if(loaded&&v)disc(x,306,60*Math.sqrt(v/max),pairInk[i]);
        disc(x,306,31,ink,ink);
        label(x,316,i?'B':'A',pairInk[i],30);
        panel.append(pairMark(i,x,214,15));
      });
      break;
    }
    case 'confounder': {
      const [t,u]=risks(a,b);
      [t,u].forEach((n,i)=>{
        const x=219+330*i;
        const q=n*Math.PI/50;
        line(x,229,x-86*Math.sin(q),229+86*Math.cos(q),ink,13);
        line(x,229,x-86*Math.sin(q),229+86*Math.cos(q),brass,7);
        disc(x,229,10);
        if(c===i+1)line(x,298,384,394,blue,9,true);
        label(x,114,+n.toFixed(2)+'%',brass,32);
        label(x,485,i?'Untreated':'Treated');
      });
      label(384,485,'Report');
      break;
    }
    case 'mediator-mimic':
      for(const [x,y,x2,y2,on,t,colour] of [[120,238,384,80,e,.72,blue],[384,80,648,238,e,.32,blue],[120,238,648,238,d,.78,red]]) {
        line(x,y,x2,y2,ink,14);line(x,y,x2,y2,on?colour:'#ac956e',6,!!on);
        panel.append(routeMark(x+(x2-x)*t,y+(y2-y)*t,x2,y2,on,colour));
      }
      for(const [x,y,txt] of [[120,238,'X'],[384,80,'M'],[648,238,'Y']]) {disc(x,y,23,ink,brass);label(x,y+9,txt);}
      label(384,451,'Potential · Via M '+a*b+'   ·   Direct '+c);
      break;
    case 'collider-golem': {
      let i=0;
      values.forEach((v,j)=>{
        for(let k=0;k<admissions[j];k++) {
          const x=124+i++*58,y=[245,425,84,84][v];
          line(x,258,x,y,brass,2);
          disc(x,y,22,ink,['#ae9b7a',red,blue,brass][v]);
          if(j%2)line(x-8,y-9,x-8,y+9,blue,5);
          if(j>=2)disc(x+6,y,6,brass,brass);
        }
      });
      break;
    }
    case 'simpsons-chimera': {
      const [p,q]=strata(a,b),[r,t]=strata(c,d);
      label(154,99,'Treated',blue);label(614,99,'Control',brass);
      balance(384,184,p-q,'Original'); balance(384,353,r-t,'Balanced');
      break;
    }
  }
  return panel;
}

