// The controls stay native, with a matching physical response in the 768 × 512
// space of the mechanism. Only the saved board determines the scene.
import { lampArt } from './customs-lamp.js';
import { s } from '../../app/runtime/dom.js';
import { beam, risks, strata, weights, admissions, oracleScores, alarmMass } from './puzzles.js';

const brass='#ffe09c', blue='#86e4ff', red='#ff977d', ink='#0b1020';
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
  const label=(x,y,text,fill=brass)=>put('text',{x,y,fill,'text-anchor':'middle',stroke:ink,'stroke-width':7,'paint-order':'stroke', 'font-size':26,'font-weight':700},text);
  const path=(d,stroke=brass,width=5,fill='none')=>put('path',{d,fill,stroke,'stroke-width':width,'stroke-linejoin':'round'});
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
    disc(x,y,10); disc(x-105,y-d,15,red);disc(x+105,y+d,15,blue);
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
          line(x,top+57,x,270+b*3,blue);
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
        disc(x,y,13,j<a?brass:ink,ink);
        if(j<a)disc(x,y,5,ink);
      }
      [b,c,d].forEach((open,i)=>{
        const x=[185,340,570][i];
        line(384,240,x,335,open?blue:ink,7,!!open);
        if(a!==20&&i){label(x,452,'?');return;}
        gauge(x,397,masses[i],1,open?blue:brass,110);
        label(x,452,+(100*masses[i]).toFixed(1)+'%');
      });
      break;
    }
    case 'commutator-imp': {
      const [x,y]=beam(a,b), [u,v]=beam(c,d);
      line(104,135,615,135+(3-y)*5,blue,5,true);
      line(104,303,615,303+(3-v)*5,brass,5,true);
      const mark=n=>265+15*n;
      line(160,420,605,420,ink,12);
      line(mark(x-e),390,mark(x-e),436,blue,9);
      line(mark(u),405,mark(u),451,brass,7);
      label(384,485,'x     '+(x-e)+'  /  '+u);
      break;
    }
    case 'singular-shade': {
      const x=384+28*a,y=248-28*b;
      line(244,108,524,248,brass,4);
      for(let i=-5;i<=5;i+=2)disc(384+28*i,248-14*(5-i),6,brass);
      line(384,248,x,y,ink,12);line(384,248,x,y,blue,6);
      disc(x,y,10,blue);
      gauge(169,372,a+2*b+15,30);gauge(602,372,2*a+4*b+30,60);
      break;
    }
    case 'saddle-wyvern': {
      const [x,y]=[[1,0],[1,1],[-1,1],[0,1]][d];
      const z=(a*x*x+2*b*x*y+c*y*y)/2;
      for(let j=-3;j<=3;j++) {
        const v=j/3;
        const row=Array.from({length:13},(_,i)=>{
          const u=(i-6)/6;
          return (i?'L':'M')+(384+145*u+40*v)+' '+(245-45*v-3.5*(a*u*u+2*b*u*v+c*v*v));
        });
        path(row.join(' '),blue,2);
      }
      line(384,245,384+145*x+40*y,245-45*y-7*z,brass,6);
      disc(384+145*x+40*y,245-45*y-7*z,12,z<0?blue:red);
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
        disc(384+310*Math.sin(phi),242-216*Math.cos(phi),i<values[8]?9:6,i<values[8]?blue:ink,brass);
      }
      break;
    case 'flat-prior-phantom': {
      const pow=a+b-4;
      const X=t=>175+27*(t-1);
      const Y=t=>239-120*Math.pow(t,pow)/Math.max(1,Math.pow(16,pow));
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
        for(let k=0;k<n;k++)disc(151+j*431+20*(k%5),242-23*Math.floor(k/5),7,j?blue:brass);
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
        if(loaded&&v)disc(x,306,60*Math.sqrt(v/max),i?brass:blue);
        label(x,315,i?'B':'A');
      });
      break;
    }
    case 'confounder': {
      const [t,u]=risks(a,b);
      [t,u].forEach((n,i)=>{
        const x=219+330*i;
        const q=n*Math.PI/50;
        line(x,229,x-86*Math.sin(q),229+86*Math.cos(q),brass,7);
        if(c===i+1)line(x,298,384,406,blue,9,true);
        label(x,140,+n.toFixed(2)+'%');
      });
      break;
    }
    case 'mediator-mimic':
      for(const [x,y,x2,y2,on] of [[120,238,384,80,e],[384,80,648,238,e],[120,238,648,238,d]]) {
        line(x,y,x2,y2,ink,14);line(x,y,x2,y2,on?blue:brass,6,!!on);
      }
      for(const [x,y,txt] of [[120,238,'X'],[384,80,'M'],[648,238,'Y']]) {disc(x,y,23,ink,brass);label(x,y+9,txt);}
      label(384,451,'Via M   '+a*b+'     Direct   '+c);
      break;
    case 'collider-golem': {
      let i=0;
      values.forEach((v,j)=>{
        for(let k=0;k<admissions[j];k++) {
          const x=124+i++*58,y=[247,390,84,84][v];
          line(x,258,x,y,brass,2);
          disc(x,y,18,[ink,red,blue,brass][v],ink);
          if(v===3)disc(x,y,8,ink,brass);
        }
      });
      break;
    }
    case 'simpsons-chimera': {
      const [p,q]=strata(a,b),[r,t]=strata(c,d);
      balance(384,189,p-q,'Original'); balance(384,337,r-t,'Balanced');
      break;
    }
  }
  return panel;
}

