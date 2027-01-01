import { audio } from './audio.js';
import { destination } from './destination.js';
import { buildings, residentBuilding } from './buildings.js';
import { cases } from './concordance.js';
import { furnitureTarget, questTarget } from './indoor-quests.js';
import { dispatchHandoff,marginFor,wardOffer,emberReply } from './crossings.js';
import { harbourRegister } from './pilot-register.js';
import { districtCase } from './districts.js';
import { districtReport } from './district-report.js';
import { h,button,clear } from '../../app/runtime/dom.js';
import { tales, finished, beatKey, progressOf, storyState, description, readySteps, validEvidence, solveAction } from './quests.js';
import { residents } from './remnants.js';
import { residentName, storyTitle } from './resident-view.js';
import { operatorEmpty, residentPortrait } from './operator.js';
import { mountWell, rubbing } from './sounding.js';
import { mountBench, rainLabel } from './salt-workbench.js';
import { devices } from './quest-devices.js';
import { mountDevice } from './quest-workshop.js';
import { mountChart } from './voyage-chart.js';
import * as P from '../runtime/progress.js';

export function storyLedger() {
  const quests=P.quests(), fresh=!quests.stories;
  const q=storyState(quests,P.memories().voices);
  if(fresh) P.saveQuests();
  return q;
}

export { destination } from './destination.js';

export function leads(q,t,resolved) {
  if(finished(q,t)) return [];
  const steps=readySteps(q,t,resolved);
  if(!steps.length) {
    const next=readySteps(q,t)[0];
    return ['Resolve '+next.resolved+' island cases to bring the next memory into focus. Then visit '+destination(questTarget(t,next),P.progress())+'.'];
  }
  return steps.map(s=>s.verb+' — '+destination(questTarget(t,s),P.progress()));
}

const letterWriters = {
  knocking:'fen', voyage:'orra', boots:'sella', nine:'widow', colour:'prism', brothers:'brother2',
  mountain:'neris', window:'window', unfinished:'blank', cathedral:'shepherd', footprints:'tender',
  children:'pearl', bell:'maro', hands:'courier', plans:'engineer', blanket:'village',
  envelope:'post', ember:'nurse', thimble:'ferry', sounder:'operator'
};
const letters = {
  knocking:'I’ve taken the kettle off the fire. I can make a fresh pot of tea when someone knocks.',
  voyage:'I’ve made it across that channel twice since. I still wouldn’t tell you it’s safe.',
  boots:'Three families have come to stand with me under the awning. I stitched an extra strip to it this morning.',
  nine:'The first stranger filled three pages. I gave her the chair with the good back.',
  colour:'I’ve wound a length of wool around this letter. Hold it against the sky just before rain.',
  brothers:'We bought one pear between us. This time I watched them divide it.',
  mountain:'I put a window into the back wall. There is a whole valley on that side.',
  window:'At the change of watch a folded paper bird came in. I have left the latch alone.',
  unfinished:'I made my second thumb myself. I can hold a pencil now.',
  cathedral:'We sang under the new roof today. At the last note we all fell silent. The thing under the floor carried on.',
  footprints:'I have put the broom away. Little wet feet came through the clearing last night.',
  children:'Nothing grew yesterday. I put that in the book too.',
  bell:'We take the rope in turns. I went home and slept through my own bell.',
  hands:'I wore the coat inside out for the first time. My daughter asked about the sun.',
  plans:'The pavement is clean. For the first time that was my decision.',
  blanket:'The blanket came back smelling of soap. There was a name sewn into every stripe.',
  envelope:'One street left on the round. The people there have asked me to come in for tea.',
  ember:'The first letter had a scorch mark. The second had a name.',
  thimble:'A boy left four buttons on the seat of my boat. Each was still warm.',
  sounder:'My hand opens a little farther every day.'
};
const enclosures={
  knocking:{name:'The rubbing has a place at the table.',hatch:'I hung a hinge by the kettle. Some mornings I answer it.'},
  nine:{name:'I lent her his pen.',source:'I showed her how to find the original dispatch.'},
  brothers:{shared:'I traced the one nick on the stone under our three names.',separate:'Three columns of writing. My line begins where the knife struck.'},
  unfinished:{print:'The first is hard as a plate above the door.',ring:'The first still changes inside its ring.'},
  children:{split:'One page for the peas and one for the beans. I pressed a seed beside each heading.',next:'The peas are in. The beans are still sealed.'},
  plans:{pavement:'They copied the last line just before the rain.',refused:'My neighbour signed the roll before I did.'},
  thimble:{layers:'They look like the rivets holding your four wakes together.',leaves:'I tied one to the spine of each volume.'},
  sounder:{admit:'I’ve left the chair beside me.',listen:'I will say the promise again whenever you ask.'}
};
export function letterFrom(t,q) {
  const id=letterWriters[t.id];
  const choice=q?.done[beatKey(t,t.steps.at(-1))];
  const extra=enclosures[t.id]?.[choice];
  return {id,name:residents.find(p=>p.id===id).name,text:letters[t.id]+(extra?' '+extra:'')};
}

// Recompute on opening the Journal. The Pilgrim may have reached the Vault
// since the player finished the trail and received the Tender's letter.
function newAddresses(t) {
  const key=beatKey(t,t.steps.at(-1)), state=P.progress();
  return buildings.filter(b=>b.exhibit?.after===key).map(b=>{
    const id=b.exhibit.resident;
    const note=residentBuilding(id,state) ? 'Moved indoors · '+destination(id,state)
      : residents.find(p=>p.id===id).name+' will move to the '+b.name+' when the '+
        cases[b.island].names[b.key].replace(/^The /,'')+' opens.';
    return h('p',{class:'quest-lead'},note);
  });
}
export function sideStories(q,resolved) {
  // The ink mark is visible after the first resolution, even if the
  // Passenger was last visited before that resolution.
  const voices=P.memories().voices;
  const chartLead=voices.orra || voices.net || P.investigations().some(c=>c.id==='foundations' && c.count>=2);
  const known=tales.filter(t=>q.known[t.id] || progressOf(q,t) || (t.id==='sounder' && resolved>=1) ||
    (t.id==='voyage' && chartLead));
  const list=known.sort((a,b)=>Number(finished(q,a))-Number(finished(q,b)));
  return h('section',{id:'side-stories',class:'quest-journal'},
    h('h2',{},'Letters and unfinished business'),
    h('p',{},known.length?'Follow a lead through Places on this island. A diamond at a door marks an action inside.':'Look for residents outdoors and behind lit doors. Three dots mark someone you can talk to.',
      ' A gold speech bubble means someone you’ve met has more to say. Look for the gold dot beside an unread question.'),
    list.map(t=>{
      const done=finished(q,t), letter=letterFrom(t,q);
      const n=progressOf(q,t);
      const margin=marginFor(t.id,q);
      return h('details',{'data-story':t.id},
        h('summary',{},storyTitle(t,q.done)+' · '+(done?'Letter received':n?'In progress':t.id==='voyage'?'Ask Orra about the chart':'New lead')),
        leads(q,t,resolved).map(l=>h('p',{class:'quest-lead'},l)),
        h('ol',{},t.steps.filter(s=>q.done[beatKey(t,s)]).map(s=>h('li',{},description(q,t,s)))),
        done&&t.change?h('p',{},t.change):null,
        done?newAddresses(t):null,
        margin?h('blockquote',{},margin):null,
        t.id==='ember' && wardOffer(q,'village')?h('p',{class:'quest-lead'},'Optional letter · Carry Ember’s thumbprint to '+destination('village',P.progress())+'.'):null,
        done?h('blockquote',{},letter.text,h('footer',{},'— '+letter.name)):null);
    }));
}

// The evidence slots use the same buttons with pointer, touch or keyboard.
// Preserve unfinished arrangements even if the player leaves or changes islands.
function evidenceScene(host,q,t,s,resolved,close,changed,replay=false) {
  const key=beatKey(t,s);
  const indoors=residentBuilding(s.at,P.progress()) || questTarget(t,s)!==s.at;
  const leave=button(indoors?'Return to the room':'Return to the island',close,'ghost small');
  leave.dataset.close='1';
  const heading=h('small',{},storyTitle(t,q.done));
  const box=h('section',{class:'quest-desk',role:'dialog','aria-label':heading.textContent,'data-beat':key});
  const result=h('div',{class:'quest-result',role:'status',tabindex:-1});
  const scene=h('div',{class:'quest-scene'});
  const save=replay?()=>{}:P.saveQuests;
  const portrait=residents.find(p=>p.id===s.at);
  if(portrait) box.classList.add('with-witness');
  clear(host).append(box);
  host.hidden=false;
  box.append(h('header',{},heading,leave),h('h2',{},s.verb));
  const emptyHand=()=>s.at==='operator' && operatorEmpty(P.gameView('causal').position,q.done);
  const face=portrait && h('img',{class:'quest-face',src:residentPortrait(s.at,emptyHand()),alt:residentName(portrait,q.done)});
  if(face) box.append(face);
  box.append(scene,result);
  function confirm(answer) {
    if(!(replay?validEvidence(s,answer):solveAction(q,t,s,answer,resolved))) {
      result.textContent=s.hint;
      result.focus();
      return;
    }
    save();
    if (key==='knocking/wreck') {
      audio.endWell();
      audio.cue('hatch');
      if (!replay && P.gameView('foundations').position>0) audio.cue('offshore',{delay:3.3,volume:.63});
    } else if (!replay) audio.cue(key==='knocking/shell'?'shell':'evidence');
    heading.textContent=storyTitle(t,q.done);
    box.setAttribute('aria-label',heading.textContent);
    if(face) face.alt=residentName(portrait,q.done);
    if(face && emptyHand()) face.src=residentPortrait(s.at,true);
    changed();
    const done=finished(q,t);
    scene.replaceChildren(h('p',{},description(q,t,s)));
    if(key==='knocking/wreck') scene.append(rubbing());
    if(key==='boots/glass') scene.append(rainLabel());
    if(key==='boots/appeal' && P.investigations().find(c=>c.id==='foundations').count>=3)
      scene.append(h('p',{class:'quest-lead'},'Sella sets a rubbing beside the second accession stamp. Compare them in the harbour register.'));
    if(key==='nine/carbon') scene.append(h('p',{class:'quest-lead'},dispatchHandoff(q.done)));
    if(key==='envelope/open') scene.append(h('p',{class:'quest-lead'},
      q.done['window/pane']?'The Keeper leaves the restored latch open. The letter tells you only what her sister asked.':'The envelope rests on the sill beside the empty frame. The dome can be repaired another day.'));
    if(key==='nine/page' && P.investigations().find(c=>c.id==='foundations').count>=4)
      scene.append(h('p',{class:'quest-lead'},'The Hydra had twenty separate chances to raise an alarm. These nine pages repeat one account. The Widow leaves their single dispatch beside your rubbing.'));
    if(!replay && (key==='knocking/wreck' || key==='voyage/pins')) {
      const count=P.investigations().find(c=>c.id==='foundations').count;
      if(key==='knocking/wreck' && count>0) scene.append(h('p',{class:'quest-lead'},
        'As the wave recedes, the hatch falls quiet. The bell carries on offshore. The plate gives no name for the caller.'));
      if(key==='voyage/pins' && count>1) scene.append(h('p',{class:'quest-lead'},
        'You lay the chart over the index from the Loft. The pins pierce entries 17 and 23.'));
    }
    if(replay) scene.append(h('p',{class:'quest-lead'},'Your original account remains in the Journal.'));
    else if(done) {
      const letter=letterFrom(t,q);
      if(t.id==='ember')scene.append(h('p',{class:'quest-lead'},'The nurse makes a second impression for the sick across the strait. You can take it to '+destination('village',P.progress())+'.'));
      scene.append(h('p',{class:'quest-lead'},t.change||'A letter arrives in your field journal.'),
        ...newAddresses(t),
        h('blockquote',{},letter.text,h('footer',{},'— '+letter.name)));
    } else scene.append(...leads(q,t,resolved).map(l=>h('p',{class:'quest-lead'},l)));
    const back=button('Continue',close,'primary');
    result.replaceChildren(back);
    box.scrollTop=0;
    back.focus({preventScroll:true});
  }
  if(!s.prompt && !devices[key]) return confirm();
  if(s.prompt && (!replay || devices[key])) scene.append(h('p',{},s.prompt));
  if(key==='knocking/answer') scene.append(rubbing());
  if(devices[key]) mountDevice({scene,q,step:s,key,save,confirm,replay});
  else if(key==='knocking/wreck') mountWell({scene,q,save,confirm,result,step:s});
  else if(key==='voyage/pins') mountChart({scene,q,save,confirm,result,step:s});
  else if(key==='boots/clean') mountBench({scene,q,save,confirm,result,step:s});
  else if(s.choices) {
    const answers=s.choices.map(([id,text],index)=>button(text,()=>{
      if(key!=='knocking/answer') return confirm(id);
      answers.forEach(b=>b.setAttribute('aria-pressed',String(b===answers[index])));
      const give=button('Tell Fen',()=>confirm(id),'primary tell-fen');
      result.replaceChildren(h('p',{},text+'? You can change your choice until you speak.'),give);
      give.focus();
    },'quest-answer ghost'));
    scene.append(...answers);
  }
  scene.querySelector('input,button:not([disabled]):not([hidden])')?.focus({preventScroll:true});
}

// Only the optional quest namespace and heard-line transcript are writable here.
export function storyScenes({island,map,overlay,openScene,closeScene,changed,travel,landmarks,lockedUnit}) {
  const q=storyLedger();
  let resolved;
  const at=o=>o.kind==='resident'?o.id:o.kind==='furniture'?furnitureTarget(o.id):island+'/'+map.rooms[o.room].key;
  const hasLetter=o=>o.kind==='resident' && wardOffer(q,o.id);
  const destinations=new Map(landmarks.map(o=>[map.rooms[o.room].key,o]));
  let current,repairs;
  function refresh() {
    resolved=P.investigations().filter(c=>c.complete).length;
    current=new Map();
    repairs=new Map();
    for(const t of tales) {
      if(t.island===island && finished(q,t)) repairs.set(t.landmark,t);
      for(const s of readySteps(q,t,resolved)) {
        const target=questTarget(t,s);
        if(!current.has(target)) current.set(target,[]);
        current.get(target).push({t,s});
      }
    }
  }
  refresh();
  function actions(o) {
    const buttons=(current.get(at(o))||[]).map(({t,s})=>{
      const b=button(s.verb,()=>{
        openScene();
        evidenceScene(overlay,q,t,s,resolved,closeScene,()=>{refresh();changed();});
      },'primary quest-action');
      b.dataset.beat=beatKey(t,s);
      return b;
    });
    if(hasLetter(o))buttons.push(button('Deliver Ember’s thumbprint',()=>{
      if(!hasLetter(o))return;
      openScene();
      q.wardReply=true;
      P.saveQuests();
      changed();
      const back=button('Return to the room',closeScene,'primary');
      back.dataset.close='1';
      clear(overlay).append(h('section',{class:'quest-desk',role:'dialog','aria-label':'Ember’s letter'},
        h('h2',{},'A voice across the strait'),h('blockquote',{},emberReply(q)),
        h('p',{},'Read the reply under Ember in Letters and unfinished business.'),back));
      overlay.hidden=false;
      back.focus();
    },'ghost ward-letter'));
    if(o.kind==='landmark') {
      const key=map.rooms[o.room].key;
      for(const t of tales.filter(t=>t.island===island&&t.shortcut&&finished(q,t))) {
        const [a,b,name]=t.shortcut;
        const to=destinations.get(key===a?b:key===b?a:null);
        if(to&&!lockedUnit(map.rooms[to.room].unit)) buttons.push(button(name+' · '+map.rooms[to.room].title,()=>travel(to),'ghost quest-route'));
      }
    }
    if(island==='foundations' && ['foundations/0','passenger'].includes(at(o))) {
      const strand=at(o)==='foundations/0';
      buttons.push(button(strand?'Open the inspection register':'Unfold the harbour rubbing',()=>{
        openScene();
        const file=districtCase(island,0,P.isDone);
        const leave=button('Return to the island',closeScene,'ghost small');
        leave.dataset.close='1';
        const desk=h('section',{class:'quest-desk',role:'dialog','aria-label':file.title},
          h('header',{},h('small',{},file.instrument),leave),h('h2',{},strand?file.title:'The blank line'),
          strand?h('p',{},file.question):null,
          harbourRegister(P.investigations().find(c=>c.id===island)),
          strand?h('p',{},file.found+' of '+file.total+' records recovered'):null,
          strand?districtReport(file,P):null);
        clear(overlay).append(desk);
        overlay.hidden=false;
        leave.focus({preventScroll:true});
      },'ghost open-register'));
    }
    for(const t of tales) for(const s of t.steps) {
      const id=beatKey(t,s);
      if(!devices[id] || !q.done[id] || questTarget(t,s)!==at(o)) continue;
      const revisit=button('Revisit · '+storyTitle(t,q.done),()=>{
        openScene();
        const copy=structuredClone(q);
        delete copy.drafts[id];
        evidenceScene(overlay,copy,t,s,resolved,closeScene,()=>{},true);
      },'ghost quest-replay');
      revisit.dataset.replay=id;
      buttons.push(revisit);
    }
    if(island==='foundations' && (o.kind==='landmark'||o.kind==='furniture')) {
      for(const [id,label] of [['knocking/wreck','Listen again at the well'],['voyage/pins','Plot the channel again'],['boots/clean','Examine the boots again']]) {
        if(!q.done[id]) continue;
        const t=tales.find(t=>t.id===id.split('/')[0]);
        const s=t.steps.find(s=>beatKey(t,s)===id);
        if(questTarget(t,s)!==at(o)) continue;
        buttons.push(button(label,()=>{
          openScene();
          const copy=structuredClone(q);
          delete copy.drafts[id];
          delete copy.skiff;
          evidenceScene(overlay,copy,t,s,resolved,closeScene,()=>{},true);
        },'ghost quest-replay'));
      }
    }
    return buttons;
  }
  function heard(o,line,i) {
    const voices=P.memories().voices;
    if(i===0) {
      for(const t of tales.filter(t=>t.steps.some(s=>s.at===o.id))) {
        if((t.steps[0].resolved||0)<=resolved) q.known[t.id]=true;
      }
      P.hear(o.id,[line]);
    } else if(!voices[o.id].lines.includes(line)) {
      voices[o.id].lines.push(line);
      P.remember({voices});
    }
  }
  function offersHere(o) { return current.has(at(o)) || hasLetter(o); }
  function prompt(o) {
    const steps=current.get(at(o)) || [];
    const count=steps.length+(hasLetter(o)?1:0);
    if(count>1) return ' · ◇ '+count+' actions';
    return count?' · ◇ '+(steps[0]?.s.verb || 'Deliver Ember’s thumbprint'):'';
  }
  function lead(o) {
    // When a later witness is met first, name the person who still holds
    // the previous memory. A local task must never displace this lead.
    const sounder=tales.find(t=>t.id==='sounder');
    const next=readySteps(q,sounder,resolved)[0];
    if(next && sounder.steps.some(s=>s.at===o.id) && next.at!==o.id)
      return 'Familiar handwriting · '+leads(q,sounder,resolved)[0];
    if(offersHere(o)) return null;
    const t=tales.find(t=>t.island===island&&t.index===o.index&&!finished(q,t));
    return t?leads(q,t,resolved)[0]:null;
  }
  return {q,refresh,actions,heard,offersHere,prompt,lead,repair:o=>repairs.get(at(o))};
}
