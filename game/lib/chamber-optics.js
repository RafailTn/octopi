// Reverse faces for the thirteen mechanisms after Saltstone. Moving the
// existing dials refreshes the projection without editing a saved answer.
import { s } from '../../app/runtime/dom.js';
import { beam, alarmMass, admissions, oracleScores, risks, strata } from './puzzles.js';
import { chamberRecord } from './chamber-records.js';
import { pairInk, pairMark, routeMark } from './boss-instruments.js';

const gold='#f5d399', deep='#101928', white='#f5eedb', water='#97e3df', rust='#ffad8c', etch='#766950';
const num=(n,places=3)=>+n.toFixed(places);
const pct=x=>num(100*x,2)+'%';
const pair=v=>'('+v.join(', ')+')';
const signed=x=>x>0?'+'+num(x):num(x);

// Integrate θ^k on the same support for all nine prior/likelihood pairs.
// Empty lenses and crossed stops have no defined reading.
export function flashMass([prior,likelihood,lo,hi]) {
  if(!prior || !likelihood || lo>=hi) return null;
  const exponent=prior+likelihood-3;
  const integral=t=>exponent===0?Math.log(t):Math.pow(t,exponent)/exponent;
  return (integral(hi)-integral(lo))/(integral(16)-integral(1));
}

export function relayGain([a,b,c,d,m]) {
  return {via:a*b*m,direct:c*d};
}

export function sporeExample(n) {
  const rates=[3,7,7,7].slice(0,n);
  const average=xs=>xs.reduce((a,b)=>a+b)/xs.length;
  const within=average(rates),between=average(rates.map(x=>(x-within)**2));
  return {rates,within,between,ratio:(within+between)/within};
}

function copperplate(title) {
  const svg=s('svg',{class:'instrument-live chamber-optics',viewBox:'0 0 768 512','aria-hidden':'true'});
  const put=(tag,attrs,text)=>svg.append(s(tag,attrs,text));
  const rect=(x,y,width,height,fill,stroke='none',rx=0)=>put('rect',{x,y,width,height,rx,fill,stroke,'stroke-width':3});
  const path=(d,stroke=gold,w=4,fill='none',flow=false)=>put('path',{d,stroke,fill,'stroke-width':w,
    'stroke-linecap':'round','stroke-linejoin':'round',class:flow?'flow':''});
  const line=(x,y,u,v,colour,w,flow)=>path('M'+x+' '+y+'L'+u+' '+v,colour,w,'none',flow);
  const text=(x,y,txt,fill=white,size=31)=>put('text',{x,y,fill,'text-anchor':'middle','font-size':size,'paint-order':'stroke',stroke:deep,'stroke-width':4},txt);
  const dot=(cx,cy,r,fill=water,stroke=deep)=>put('circle',{cx,cy,r,fill,stroke,'stroke-width':3});
  function strip(x,y,width,t,colour=water) {
    rect(x,y,width,25,deep,etch,4);
    if(t>0) rect(x,y,width*t,25,colour,'none',3);
    for(let i=1;i<10;i++) line(x+i*width/10,y,x+i*width/10,y+8,deep,2);
  }
  rect(8,8,752,496,'#091625ed',gold,9);
  rect(19,19,730,474,'none',etch,6);
  for(const x of [38,730]) for(const y of [40,472]) {
    const d=x===38?1:-1,r=y===40?1:-1;
    dot(x,y,7,gold);
    path('M'+(x+d*25)+' '+y+'q0 '+(r*25)+' '+(-d*25)+' '+(r*25),etch,3);
  }
  for(const y of [78,426]) {
    line(60,y,708,y,etch,2);
    path('M372 '+y+'l12 -7 12 7 -12 7Z',gold,2,deep);
  }
  text(384,57,title,gold,35);
  return {svg,line,text,strip,rect,path,dot};
}

export function projectBoard(id,values) {
  const {svg,line,text,strip,rect,path,dot}=copperplate(chamberRecord(id).title);
  const [a,b,c,d,e,f]=values;
  const finish=(caption,reading)=>{
    text(384,470,caption,gold,30);
    return {svg,reading};
  };
  switch(id) {
    case 'forking-paths-hydra': {
      const weights=alarmMass(a);
      for(let j=0;j<20;j++) {
        const x=96+64*(j%10), y=122+62*Math.floor(j/10);
        path('M'+(x-22)+' '+(y+13)+'q9 -8 8 -20q14 -28 28 0q-1 12 8 20Z',gold,3,j<a?gold:deep);
        if(j<a)dot(x,y,7,deep);
        dot(x,y+21,4,gold);
      }
      const slots=['None','One','Two or more'];
      [b,c,d].forEach((open,i)=>{
        const x=164+220*i;
        line(x,222,x,257,open?water:etch,6,open);
        path('M'+(x-40)+' 246h80l-16 20h-48Z',open?water:etch,3,open?water:deep);
        text(x,306,slots[i]);
        text(x,350,a!==20&&i?'?':pct(weights[i]),open?water:white,36);
        text(x,396,open?'OPEN':'SHUT',open?water:rust,27);
      });
      return finish(a>20?(a-20)+' pins beyond the last bell':a+' single positions fitted',
        a!==20?(a>20?'Some pins have no bell.':'Check that each bell has a pin.'):
        'Fitted outlets · '+slots.map((label,i)=>label+' '+pct(weights[i])).join(' · ')+'. '+
        'Choose the outlets matching the requested event.');
    }
    case 'commutator-imp': {
      const rows=[[a,b],[c,d]].map(([first,second],j)=>{
        const y=159+159*j, colour=j?gold:water;
        const names=['—','A','B'];
        const stops=[[2,3],beam(first,0),beam(first,second)];
        for(const x of [115,355]) line(x+60,y,x+180,y,colour,5,true);
        [first,second].forEach((v,i)=>{
          const x=237+240*i;
          path('M'+x+' '+(y-42)+'q38 42 0 84q-38 -42 0 -84Z',colour,4,deep);
          text(x,y+10,names[v],colour);
        });
        stops.forEach((v,i)=>text(115+240*i,y+11,pair(v),white,34));
        return stops.map(pair).join(' → ');
      });
      const [x,y]=beam(a,b);
      return finish('Top · shift left '+e+' → '+pair([x-e,y]), 'Upper '+rows[0]+' → after shift '+pair([x-e,y])+'. Lower '+rows[1]+'. Shift is applied after both lenses.');
    }
    case 'singular-shade': {
      // Equal x and y units are essential here: length is the comparison.
      const X=x=>230+x*29, Y=y=>248-y*29;
      line(X(0),Y(-5),X(0),Y(5),gold,3);
      line(X(-5),Y(0),X(5),Y(0),gold,3);
      for(let i=-5;i<=5;i++) {
        line(X(i),Y(0)-4,X(i),Y(0)+4,gold,2);
        line(X(0)-4,Y(i),X(0)+4,Y(i),gold,2);
        for(let j=-5;j<=5;j++)if(i&&j)dot(X(i),Y(j),2.2,etch,'none');
      }
      line(X(-5),Y(5),X(5),Y(0),water,5);
      for(let i=-5;i<=5;i+=2)dot(X(i),Y((5-i)/2),7,water);
      line(X(0),Y(0),X(a),Y(b),rust,6);
      dot(X(a),Y(b),12,deep,rust);
      text(547,154,'x + 2y = 5',water,35);
      text(547,230,'Ray '+pair(values));
      text(547,287,'Length² '+(a*a+b*b),gold);
      const match=a+2*b===5;
      text(547,360,match?'On the line':'Off the line',match?water:rust);
      return finish('Each dot casts the same shadow',match?'Both gauges match. Slide between the dots and compare squared lengths.':
        'Blue line · x + 2y = 5. The crystal is '+Math.abs(a+2*b-5)+' units from the first gauge target.');
    }
    case 'saddle-wyvern': {
      const heights=[a,a+2*b+c,a-2*b+c,c].map(x=>x/2);
      const names=['East','NE','NW','North'];
      const m=Math.max(...heights.map(Math.abs),1);
      heights.forEach((z,i)=>{
        const x=133+167*i, y=252-z/m*107, colour=z<0?water:rust;
        if(i===d)rect(x-74,97,148,308,'#34435880',gold,8);
        line(x-55,252,x+55,252,etch,3);
        path('M'+(x-54)+' 252q54 0 108 '+(y-252),colour,6);
        dot(x+54,y,8,colour);
        text(x,135,names[i],i===d?gold:white);
        text(x,395,signed(z),colour,33);
      });
      return finish('Height from the origin',names.map((name,i)=>name+' '+signed(heights[i])).join(' · ')+'. A negative height means a descent.');
    }
    case 'dimension-leviathan': {
      const seats=values.slice(0,8), mean=seats.filter(v=>v===2).length,active=seats.filter(v=>v===1).length;
      seats.forEach((v,i)=>{
        const x=93+i*83;
        rect(x-30,110,60,74,deep,v===2?rust:v?water:etch,5);
        text(x,157,['–','○','μ'][v],v===2?rust:water,39);
      });
      const rank=values[8];
      for(let i=0;i<30;i++) {
        const x=99+63*(i%10),y=242+65*Math.floor(i/10);
        dot(x,y,22,deep,etch);
        if(i<rank) {
          const colour=i<active?gold:rust;
          line(x-10,y+10,x+10,y-10,colour,4);
          path('M'+(x-2)+' '+(y-10)+'h12v12',colour,4);
        }
        else line(x-8,y,x+8,y,etch,3);
      }
      return finish('○ '+active+' direction slots   ·   μ '+mean+' mean slots',
        mean+' mean '+(mean===1?'slot':'slots')+' · '+active+' direction slots · proposed rank '+rank+'. '+
        (rank>active?'More directions requested than slots available.':'Each arrow represents a direction of variation across the stars.'));
    }
    case 'flat-prior-phantom': {
      const X=t=>86+(t-1)*596/15, U=t=>86+Math.log2(t)*149;
      text(384,125,'Equal turns on log θ',water);
      for(const t of [1,2,4,8,16]){
        line(U(t),186,X(t),318,etch,3);
        dot(U(t),186,7,water); dot(X(t),318,7,gold);
        text(U(t),166,t);text(X(t),360,t);
      }
      line(86,186,682,186,water,3);line(86,318,682,318,gold,3);
      if(c<d)path('M'+U(c)+' 186L'+U(d)+' 186L'+X(d)+' 318L'+X(c)+' 318Z',water,3,'#80e1e638');
      text(384,406,'Distance on θ',gold);
      const mass=flashMass(values);
      const shape=['—','1/θ','1','θ'];
      return finish(mass===null?'Prior '+shape[a]+'   ×   Flash '+shape[b]:'Posterior mass · '+pct(mass),
        mass===null?'Fit both lenses and order the stops.':'The same interval from '+c+' to '+d+' covers '+pct(Math.log(d/c)/Math.log(16))+' of the log scale and '+pct((d-c)/15)+' of the θ scale. Its mass under these lenses is '+pct(mass)+'.');
    }
    case 'overdispersion-ogre': {
      [a,b].forEach((v,i)=>{
        const x=198+i*372,colour=pairInk[i];
        text(x,131,i?'Between sites':'Within sites',colour);
        path('M'+(x-65)+' 162h130v22l36 32v93q0 12 -12 12h-178q-12 0 -12 -12v-93l36 -32Z',colour,4,deep);
        for(let j=0;j<15;j++)svg.append(pairMark(i,x-68+34*(j%5),296-34*Math.floor(j/5),13,j<v));
        text(x,371,v+' units',colour);
      });
      text(384,267,'+',white,50);
      return finish('('+a+' + '+b+') ÷ '+c+' = '+num((a+b)/c),
        'Within '+a+' plus between '+b+' gives '+(a+b)+' units of variance. Divide the total by the count mean. A separate jar demonstration is in the field note.');
    }
    case 'divergence-djinn': {
      const lag=[a,b,c].map(i=>i?2**-i:0);
      const tail=lag[0]+lag[1]+2*lag[2];
      [-1,1].forEach(side=>{
        const on=side<0?d:f;
        const colour=on?water:etch;
        text(384+side*184,135,side<0?'Past':'Future',colour);
        lag.concat(lag[2]).forEach((v,i)=>{
          const x=384+side*(85+i*64);
          const h=180*v;
          rect(x-20,330-h,40,Math.max(2,h),i===3?deep:colour,colour);
          text(x,376,['1','2','3','Tail'][i],white);
        });
      });
      line(56,330,712,330,gold,3);
      if(e)rect(358,150,52,180,deep,gold,5);
      text(384,e?250:308,e?1:0,e?gold:etch,37);
      text(384,376,0,gold);
      return finish('Lag 3 and the remaining tail',
        'With the halving rule the sum beyond lag 3 equals lag 3. Past '+num(d*tail)+' + centre '+e+' + future '+num(f*tail)+'. Divergence is a separate diagnostic.');
    }
    case 'overfit-kraken': {
      const [x,y]=oracleScores(values);
      const n=a+b+c+d+e;
      const leak=a+d;
      const rows=[['Old','.99','.20'],['New','.80','.40'],['New','.50','.40'],['Old','.90','.10'],['New','.25','.40']];
      pairInk.forEach((colour,i)=>{
        svg.append(pairMark(i,66,182+i*92,13));
        text(66,221+i*92,i?'B':'A',colour,34);
      });
      rows.forEach(([when,p,q],i)=>{
        const x=154+i*124;
        rect(x-53,109,106,267,values[i]?'#283c4d':deep,values[i]&&when==='Old'?rust:etch,6);
        text(x,162,when,when==='Old'?rust:gold);
        text(x,221,p,pairInk[0]);text(x,313,q,pairInk[1]);
        text(x,355,values[i]?'✓':'–',white,35);
      });
      return finish(leak?leak+' old tides in the forge':n+' unseen tides in the forge',
        !n?'No observations selected.':leak?'Old tides were used to fit the oracles. Scoring those again leaks training information.':
          !f?'Adding probabilities does not give a joint probability for independent outcomes.':
          'Log scores in bits · A '+num(Math.log2(x))+' · B '+num(Math.log2(y))+'. '+(values[6]?'Crown '+(values[6]===1?'A':'B')+'.':'The crown remains empty.'));
    }
    case 'confounder': {
      const rates=risks(a,b);
      [a,b].forEach((high,i)=>{
        const y=128+162*i, low=100-high;
        text(384,y,(i?'Untreated':'Treated')+(c===i+1?' · estimate selected':''),gold);
        rect(86,y+23,596,36,rust);
        rect(86,y+23,596*low/100,36,water);
        path('M'+(86+596*low/100-10)+' '+(y+59)+'h20l-10 11Z',deep,2,gold);
        line(86+596*.7,y+11,86+596*.7,y+71,white,5);
        text(384,y+110,low+'% low   /   '+high+'% high   →   '+num(rates[i])+'%');
      });
      return finish('White notch · target mix',
        'Treated '+a+'% high risk · Untreated '+b+'% high risk. '+(a===b?'The two mixes match.':'The two streams still represent different populations.')+
        (c?' Report the '+(c===1?'treated':'untreated')+' risk estimate.':''));
    }
    case 'mediator-mimic': {
      const {via,direct}=relayGain(values);
      const block=(x,y,txt)=>{dot(x,y,39,deep,gold);text(x,y+12,txt,gold,36);};
      line(97,270,384,146,e?water:etch,7,e);
      line(384,146,675,270,e?water:etch,7,e);
      line(97,270,675,270,d?rust:etch,7,d);
      svg.append(routeMark(295,184,384,146,e,water),routeMark(577,228,675,270,e,water),routeMark(556,270,675,270,d,rust));
      block(97,270,'X');block(384,146,'M');block(675,270,'Y');
      text(202,177,signed(a),water);text(565,177,signed(b),water);
      text(384,254,signed(c),rust);
      text(384,383,'Delivered · Via M '+signed(via)+'   ·   Direct '+signed(direct));
      return finish('Hold M fixed · '+signed(direct)+' delivered',
        'Open routes deliver '+signed(direct+via)+'. Clamp M and only the open direct contribution remains, '+signed(direct)+'.');
    }
    case 'collider-golem': {
      const names=['Neither','A only','B only','Both'];
      const trays=['Waiting','Refused','Inside','Double'];
      const deposited=[0,0,0,0];
      values.forEach((v,i)=>{
        const y=135+i*77;
        text(139,y,names[i],gold);
        for(let k=0;k<admissions[i];k++){
          const x=272+62*k;
          rect(x-22,y-29,44,41,deep,etch,4);
          if(i%2)line(x-11,y-20,x-11,y+4,water,6);
          if(i>=2)dot(x+7,y-8,8,gold);
        }
        text(601,y,trays[v],[white,rust,water,gold][v]);
        deposited[v]+=admissions[i];
      });
      const inside=deposited[2]+deposited[3];
      return finish('Inside '+inside+'   ·   Outside '+deposited[1]+'   ·   Waiting '+deposited[0],
        'The full ledger contains one double seal among ten. The current inside tray has '+deposited[3]+' labelled double among '+inside+'. '+deposited[0]+' await a decision.');
    }
    case 'simpsons-chimera': {
      text(347,115,'Ward I share',gold);
      text(616,115,'Recovery',gold);
      const readings=[[a,b],[c,d]].map(([t,u],j)=>{
        const y=158+j*148, [tRate,uRate]=strata(t,u);
        text(384,y,(j?'Balanced':'Original')+'   ·   '+signed(tRate-uRate)+' pp',gold);
        [t,u].forEach((v,i)=>{
          const h=y+16+i*45;
          svg.append(pairMark(i,61,h+13,13));
          text(145,h+23,i?'Control':'Treated',pairInk[i]);
          strip(238,h,166,v/100,pairInk[i]);
          text(466,h+23,v+'%',pairInk[i]);
          text(616,h+23,num(i?uRate:tRate)+'%');
        });
        return 'Ward I shares '+t+'% / '+u+'% give '+num(tRate)+'% / '+num(uRate)+'% success.';
      });
      return finish('Gap · treated minus control',readings.join(' '));
    }
  }
}
