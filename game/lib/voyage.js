import { h, clear, button } from '../../app/runtime/dom.js';
import * as P from '../runtime/progress.js';
import { ISLANDS } from './story.js';
import { cases, letter } from './concordance.js';
import { byId } from './companions.js';
import { settings } from './preferences.js';

const action=(name,fn)=>{const b=button(name,fn,'brass');b.setAttribute('aria-label',name);return b;};
const date=t=>t?new Date(t).toLocaleString():'No save yet';
const heading=text=>h('h2',{},text);
const face=id=>h('img',{class:'voyager',alt:'',src:'/octopi/game/img/dialogue/sounder-'+(id==='female'?'female':'male')+'.webp'});
const enter=n=>location.replace(location.pathname+'?slot='+n+'#/world');
function quit(){
  window.close();
  if(!window.closed) location.replace(location.pathname+'?closed');
}

export async function titleScreen(app){
  const panel=h('section',{class:'title-panel'});
  const scene=h('main',{class:'observatory-title'},['wake','mist','sound','lamp','lantern'].map(c=>h('i',{class:c,'aria-hidden':'true'})),panel);
  clear(app).append(scene);
  let back, busy=false;
  function show(parent,...nodes){
    back=parent;
    panel.classList.toggle('folio',!!parent);
    clear(panel).append(...nodes,parent?action('Back',parent):[]);
    panel.scrollTop=0;
    panel.querySelector('button:enabled')?.focus({preventScroll:true});
  }
  window.addEventListener('keydown',e=>{
    if(busy)return;
    if(e.key==='Escape')back?.();
    if(['ArrowDown','ArrowUp'].includes(e.key)&&e.target.tagName==='BUTTON'){
      const items=[...panel.querySelectorAll('button:enabled')];
      e.preventDefault();items[(items.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)+items.length)%items.length]?.focus();
    }
  });
  if(location.search.includes('closed'))return show(null,heading('The Observatory is closed'),h('p',{},'You can safely close this tab.'),action('Return to title',()=>location.replace(location.pathname)));
  let slots;
  try{
    const r=await fetch('/api/voyages',{cache:'no-store'});
    if(!r.ok)throw Error();
    slots=await r.json();
  }catch{return show(null,heading('The register could not be read'),action('Retry',()=>location.reload()));}
  const recent=slots.filter(s=>s.time).sort((a,b)=>b.time-a.time)[0];
  scene.style.setProperty('--windows',Math.min(1,(recent?.lessons||0)/30));
  function home(){
    const resume=action('Continue',()=>load(recent));
    resume.disabled=!recent;
    show(null,h('header',{},h('h1',{},'OCTOPI'),h('p',{},'The Sea of Unwritten Things')),
      h('nav',{'aria-label':'Main menu'},resume,action('New Voyage',()=>list(true)),action('Load Voyage',()=>list(false)),
      action('Settings',()=>show(home,heading('Settings'),settings())),
      action('Credits',()=>show(home,heading('Credits'),h('p',{},'Octopi · Game design, development and illustrations by the Octopi project, with Codex and OpenAI image generation.'),
        h('p',{},'Statistical Rethinking · Richard McElreath'),h('p',{},'Mathematics for Machine Learning · Marc Peter Deisenroth, A. Aldo Faisal and Cheng Soon Ong'),
        h('p',{},'Causal Inference and Discovery in Python · Aleksander Molak'),
        h('p',{},'Learning design draws on research into guided discovery, intrinsic integration, retrieval practice and spacing. Mathematics typeset with KaTeX.'))),action('Quit',quit)));
  }
  function load(s){
    if(s.backup)return show(()=>list(false),heading('Recover voyage '+s.slot),h('p',{},'The main file is unreadable. The last readable backup is from '+date(s.time)+'.'),action('Restore backup',()=>enter(s.slot)));
    enter(s.slot);
  }
  function list(fresh){
    show(home,heading(fresh?'New Voyage':'Load Voyage'),...slots.map(s=>{
      const id=s.island||'foundations';
      const b=action('Voyage '+s.slot,()=>{
        if(s.unreadable)return show(()=>list(fresh),heading('Recovery needed'),h('p',{},'Neither the save nor its backup could be read. Both files are protected. Restore a known good copy in the game data folder and retry.'),action('Retry',()=>location.reload()));
        if(!fresh)return load(s);
        if(s.empty)return choose(s);
        show(()=>list(true),heading('Replace voyage '+s.slot+'?'),h('p',{},'Beginning a new voyage here replaces this traveller’s discoveries and study record.'),action('Replace this voyage',()=>choose(s)));
      });
      b.classList.add('slot');
      b.disabled=!fresh&&!!s.empty;
      if(s.traveller)b.prepend(face(s.traveller));
      b.append(h('small',{},s.empty?'Empty':s.unreadable?'Unreadable · Recovery':[
        ISLANDS[id]?.name,s.location,s.investigation||cases[id]?.house,s.lessons+'/140 lessons',s.documents+'/4 records',date(s.time),s.backup?'Backup available':''].filter(Boolean).join(' · ')));
      b.setAttribute('aria-label','Voyage '+s.slot+' · '+b.lastChild.textContent);
      return b;
    }));
  }
  function choose(s){
    show(()=>list(true),heading('Who will carry the lantern?'),...['male','female'].map(id=>{
      const b=action(id==='male'?'Male':'Female',()=>show(()=>choose(s),heading('A letter in your own hand'),h('blockquote',{},letter),action('Begin voyage',()=>start(s,id))));
      b.prepend(face(id));return b;
    }));
  }
  async function start(s,traveller){
    if(busy)return;
    busy=true;clear(panel).append(heading('Binding the log…'));
    try{
      const response=await fetch('/api/progress?slot='+s.slot,{method:'PUT',headers:{'Content-Type':'application/json','X-New-Voyage':'yes','X-Save-Base':s.base||'initial'},
        body:JSON.stringify({version:2,game:{traveller,memories:{arrival:"foundations",voices:{}}},_save:{writer:crypto.randomUUID(),seq:1,time:Date.now()}}),signal:AbortSignal.timeout(10000)});
      if(response.ok)return enter(s.slot);
      throw Error(response.status===409?'Another window changed this voyage.':'Could not save this voyage.');
    }catch(error){busy=false;show(null,heading(error.message),action('Reload register',()=>location.reload()));}
  }
  home();
}

export function desk({island,where,investigation,resume,map,go}){
  const dialog=h('dialog',{class:'sounding-desk','aria-label':'The Sounder’s Desk'});
  document.body.append(dialog);
  let busy=false,sub=false;
  function close(){if(busy)return;dialog.close();dialog.remove();resume();}
  function back(){if(!busy)sub?main():close();}
  dialog.onkeydown=e=>{
    if(sub||busy||e.ctrlKey||e.metaKey||e.altKey)return;
    const index={j:1,m:2}[e.key.toLowerCase()];
    if(index){e.preventDefault();e.stopPropagation();dialog.querySelectorAll('nav button')[index].click();}
  };
  dialog.oncancel=e=>{e.preventDefault();back();};
  const link=(name,path)=>action(name,()=>{close();go(path);});
  function main(){
    sub=false;
    const v=P.gameView(island);
    const status=h('small',{role:'status'},'Last saved · '+date(P.savedAt));
    async function write(mode){
      if(busy)return;
      busy=true;dialog.inert=true;status.textContent='Saving…';
      const ok=await P.saveNow().catch(()=>false);
      dialog.inert=false;busy=false;
      status.textContent=ok?'Saved · '+date(P.savedAt):'Save failed. Stay here and retry.';
      if(ok&&mode==='return')location.replace(location.pathname);
      if(ok&&mode==='quit')quit();
    }
    clear(dialog).append(heading('The Sounder’s Desk'),h('p',{},where),
      h('small',{},[v.party.map(id=>byId(id)?.name).join(', ')||'Travelling alone',v.ink+' ink',P.dueCount()+' reviews',investigation||cases[island].house].join(' · ')),
      h('nav',{},action('Resume',close),link('Field Journal · J','/journal'),action('World Map · M',()=>{close();map();}),
      link('Investigations & Quests','/journal&quests'),link('Summoning · Tide Pool','/pool'),link('Camp & Companions','/camp'),
      link('Scholar’s Index','/reference'),link('Review','/review'),action('Settings',()=>{
        sub=true;clear(dialog).append(heading('Settings'),action('Back',back),settings());dialog.scrollTop=0;dialog.querySelector('button').focus();
      })),h('footer',{},action('Save',()=>write()),action('Save & Return to Title',()=>write('return')),action('Save & Quit',()=>write('quit'))),status);
    dialog.querySelector('button').focus();
  }
  main();dialog.showModal();
  return ()=>dialog.remove();
}
