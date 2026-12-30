import { h, clear, button } from '../../app/runtime/dom.js';
import * as P from '../runtime/progress.js';
import { ISLANDS } from './story.js';
import { cases, letter } from './concordance.js';
import { byId } from './companions.js';
import { audio } from './audio.js';
import { settings, soundSwitch } from './preferences.js';
import { browserSaves, listVoyages, readVoyage, writeVoyage } from '../runtime/saves.js';
import { readFlags } from '../runtime/browser-storage.js';
import { parseVoyage, downloadJSON, MAX_SAVE_BYTES } from './transfer.js';

function action(name,fn) {
  const b=button(name,e=>{
    audio.cue('select',{volume:.46});
    return fn(e);
  },'brass');
  b.setAttribute('aria-label',name);
  return b;
}
const date=t=>t?new Date(t).toLocaleString():'No save yet';
const heading=text=>h('h2',{},text);
const face=id=>h('img',{class:'voyager',alt:'',src:'/octopi/game/img/dialogue/sounder-'+(id==='female'?'female':'male')+'.webp'});
function quit(){
  window.close();
  if(!window.closed) location.replace(location.pathname+'?closed');
}

// Keep the title host in place until the island is ready. No world input or
// dialogue handlers are mounted during the film, and only Skip ends it early.
function playOpening(scene){
  return new Promise(resolve=>{
    const video=h('video',{playsinline:true,disablepictureinpicture:true,
      'aria-label':'The Last Ferry — crossing to Driftwood'});
    const loading=h('p',{role:'status'},'Crossing to Driftwood…');
    const skip=button('Skip',finish,'intro-skip');
    const events=new AbortController();
    const {signal}=events;
    const release=audio.film(video);
    function finish(){
      if(signal.aborted)return;
      events.abort();
      video.pause();
      release();
      skip.remove();
      loading.remove();
      resolve();
    }
    window.addEventListener('pagehide',finish,{signal});
    video.addEventListener('playing',()=>{loading.hidden=true;},{signal});
    video.addEventListener('waiting',()=>{loading.hidden=false;},{signal});
    video.addEventListener('ended',finish,{signal});
    video.addEventListener('error',finish,{signal});
    scene.classList.add('voyage-intro');
    scene.replaceChildren(video,loading,skip);
    video.src='/octopi/game/media/the-last-ferry.mp4';
    video.play().catch(error=>{
      if(signal.aborted)return;
      // Some browsers no longer allow sound after the asynchronous save.
      if(error.name!=='NotAllowedError')return finish();
      video.muted=true;
      video.play().catch(finish);
    });
  });
}

export async function titleScreen(app, startVoyage){
  const panel=h('section',{class:'title-panel'});
  const scene=h('main',{class:'observatory-title'},['wake','mist','sound','lamp','lantern'].map(c=>h('i',{class:c,'aria-hidden':'true'})),panel);
  clear(app).append(scene);
  let back, busy=false;
  function show(parent,...nodes){
    back=parent;
    panel.classList.toggle('folio',!!parent);
    clear(panel).append(...nodes.filter(Boolean));
    if(parent) panel.append(action('Back',parent));
    panel.scrollTop=0;
    panel.querySelector('input:enabled:not([hidden]),button:enabled')?.focus({preventScroll:true});
  }
  function onKey(e){
    if(busy)return;
    if(e.key==='Escape')back?.();
    if(['ArrowDown','ArrowUp'].includes(e.key)&&e.target.tagName==='BUTTON'){
      const items=[...panel.querySelectorAll('button:enabled')];
      e.preventDefault();items[(items.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)+items.length)%items.length]?.focus();
    }
  }
  window.addEventListener('keydown',onKey);
  async function enter(slot,opening=false){
    if(panel.inert)return;
    busy=true;
    panel.inert=true;
    window.removeEventListener('keydown',onKey);
    // Keep this scene on screen while the selected voyage and its island load.
    history.replaceState(null,'',location.pathname+'?slot='+slot+'#/world');
    if(opening) {
      audio.scene('');
      await playOpening(scene);
    }
    const timer=setTimeout(()=>scene.append(h('p',{class:'voyage-loading',role:'status'},'Opening voyage…')),500);
    try { await startVoyage(String(slot)); }
    finally { clearTimeout(timer); }
  }
  if(location.search.includes('closed'))return show(null,heading('The Observatory is closed'),h('p',{},'You can safely close this tab.'),action('Return to title',()=>location.replace(location.pathname)));
  audio.scene('title');
  scene.append(soundSwitch());
  let slots;
  try{
    slots=await listVoyages();
  } catch {
    return show(null,heading('The register could not be read'),
      browserSaves && h('p',{},'Allow this site to store data in your browser, then try again.'),
      action('Retry',()=>location.reload()));
  }
  const recent=slots.filter(s=>s.time).sort((a,b)=>b.time-a.time)[0];
  scene.style.setProperty('--windows',Math.min(1,(recent?.lessons||0)/30));
  function home(){
    const resume=action('Continue',()=>load(recent));
    resume.disabled=!recent;
    show(null,h('header',{},h('h1',{},'OCTOPI'),h('p',{},'The Sea of Unwritten Things')),
      h('nav',{'aria-label':'Main menu'},resume,action('New Voyage',()=>list('New')),action('Load Voyage',()=>list('Load')),
      action('Save Files',()=>files()),
      action('Settings',()=>show(home,heading('Settings'),settings())),
      action('Credits',()=>show(home,heading('Credits'),h('p',{},'Octopi · Game design, development and illustrations by the Octopi project, with Codex and OpenAI image generation.'),
        h('p',{},'Statistical Rethinking · Richard McElreath'),h('p',{},'Mathematics for Machine Learning · Marc Peter Deisenroth, A. Aldo Faisal and Cheng Soon Ong'),
        h('p',{},'Causal Inference and Discovery in Python · Aleksander Molak'),
        h('p',{},'Learning design draws on research into guided discovery, intrinsic integration, retrieval practice and spacing. Mathematics typeset with KaTeX.'))),!browserSaves && action('Quit',quit)));
  }
  function load(s){
    if(s.backup)return show(()=>list('Load'),heading('Recover voyage '+s.slot),h('p',{},'The main file is unreadable. The last readable backup is from '+date(s.time)+'.'),action('Restore backup',()=>enter(s.slot)));
    enter(s.slot);
  }
  function files(message='') {
    const input=h('input',{type:'file',accept:'.json,application/json',hidden:true});
    input.onchange=async()=>{
      const file=input.files[0];
      if(!file || busy)return;
      if(file.size > MAX_SAVE_BYTES)return files('This file exceeds the 4 MB save limit.');
      busy=true;
      try {
        const snapshot=parseVoyage(await file.text());
        list('Import',snapshot);
      } catch { files('Choose a valid Octopi voyage JSON file. Your saves have not changed.'); }
      finally { busy=false; }
    };
    show(home,heading('Save Files'),
      h('p',{},browserSaves
        ? 'Voyages stay in this browser. Export a copy before clearing site data or changing devices.'
        : 'Export a voyage to play in the browser, or import a copy you saved online.'),
      h('p',{},'Each file contains one voyage and its study record.'),
      message && h('p',{role:'status'},message),input,
      action('Export Voyage',()=>list('Export')),action('Import Voyage',()=>input.click()),
      browserSaves && action('Export Lesson Notes',async()=>{
        try {
          const notes=await readFlags();
          if(!notes.length)return files('You haven’t flagged any lesson steps in this browser.');
          downloadJSON('octopi-lesson-notes',notes);
        } catch { files('Could not read notes in this browser.'); }
      }));
  }
  async function exportSlot(s) {
    if(busy)return;
    busy=true;
    try {
      const data=await readVoyage(s.slot);
      if(!data.game?.traveller)return files('Choose a traveller in this voyage before exporting it.');
      downloadJSON('octopi-voyage-'+s.slot,data);
      files('Voyage '+s.slot+' is ready to download.');
    } catch { files('Could not export this voyage. Your saves have not changed.'); }
    finally { busy=false; }
  }
  function list(mode,snapshot) {
    const importing=mode==='Import', exporting=mode==='Export';
    const again=()=>list(mode,snapshot);
    show(importing||exporting?()=>files():home,heading(mode+' Voyage'),
      importing && h('p',{},'Choose a slot for the imported voyage.'),
      mode==='New' && browserSaves && h('p',{},'This browser saves your progress. Use Save Files on the title screen to keep a copy.'),
      ...slots.map(s=>{
      const id=s.island||'foundations';
      const b=action('Voyage '+s.slot,()=>{
        if(busy)return;
        if(s.unreadable)return show(again,heading('Recovery needed'),h('p',{},browserSaves
          ? 'Neither the save nor its backup could be read. Import a saved file into another slot.'
          : 'Neither the save nor its backup could be read. Both files are protected. Restore a known good copy in the game data folder and retry.'),action('Retry',()=>location.reload()));
        if(exporting)return exportSlot(s);
        if(importing)return show(again,heading((s.empty?'Import into voyage ':'Replace voyage ')+s.slot+'?'),
          h('p',{},s.empty?'This slot is empty.':'This will replace the discoveries and study record in this slot.'),
          action(s.empty?'Import this voyage':'Replace this voyage',()=>start(s,snapshot)));
        if(mode==='Load')return load(s);
        if(s.empty)return choose(s);
        show(again,heading('Replace voyage '+s.slot+'?'),h('p',{},'Beginning a new voyage here replaces this traveller’s discoveries and study record.'),action('Replace this voyage',()=>choose(s)));
      });
      b.classList.add('slot');
      b.disabled=(mode==='Load'||exporting)&&!!s.empty;
      if(s.traveller)b.prepend(face(s.traveller));
      b.append(h('small',{},s.empty?'Empty':s.unreadable?'Unreadable · Recovery':[
        ISLANDS[id]?.name,s.location,s.investigation||cases[id]?.house,s.lessons+'/140 lessons',s.documents+'/4 records',date(s.time),s.backup?'Backup available':''].filter(Boolean).join(' · ')));
      b.setAttribute('aria-label','Voyage '+s.slot+' · '+b.lastChild.textContent);
      return b;
    }));
  }
  function choose(s){
    show(()=>list('New'),heading('Who will carry the lantern?'),...['male','female'].map(id=>{
      const b=action(id==='male'?'Male':'Female',()=>show(()=>choose(s),heading('A letter in your own hand'),h('blockquote',{},letter),action('Begin voyage',()=>start(s,{
        version:2,game:{traveller:id,memories:{arrival:'foundations',voices:{}}}
      },{opening:true}))));
      b.prepend(face(id));return b;
    }));
  }
  async function start(s,snapshot,{opening=false}={}){
    if(busy)return;
    busy=true;clear(panel).append(heading('Binding the log…'));
    try{
      const data={...snapshot,_save:{writer:crypto.randomUUID(),seq:1,time:Date.now()}};
      const response=await writeVoyage(s.slot,data,s.base||'initial',{replacing:true});
      if(response.ok)return enter(s.slot,opening);
      throw Error(response.status===409?'Another window changed this voyage.':'Could not save this voyage.');
    } catch(error) {
      busy=false;
      show(null,heading('Could not begin the voyage'),h('p',{},error.message),
        browserSaves && h('p',{},'Check that this site can store data and that the browser has space available.'),
        action('Reload register',()=>location.reload()));
    }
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
      if(ok) audio.cue('save');
      if(ok&&mode==='return')location.replace(location.pathname);
      if(ok&&mode==='quit')quit();
    }
    clear(dialog).append(heading('The Sounder’s Desk'),h('p',{},where),
      h('small',{},[v.party.map(id=>byId(id)?.name).join(', ')||'Travelling alone',v.ink+' ink',P.dueCount()+' reviews',investigation||cases[island].house].join(' · ')),
      h('nav',{},action('Resume',close),link('Field Journal · J','/journal'),action('World Map · M',()=>{close();map();}),
      link('Investigations & Quests','/journal&quests'),link('Summoning · Tide Pool','/pool'),link('Camp & Companions','/camp'),
      link('Scholar’s Index','/reference'),link('Review','/review'),action('Settings',()=>{
        sub=true;clear(dialog).append(heading('Settings'),action('Back',back),settings());dialog.scrollTop=0;dialog.querySelector('button').focus();
      })),h('footer',{},action('Save',()=>write()),action('Save & Return to Title',()=>write('return')),browserSaves
        ? action('Export Voyage',()=>downloadJSON('octopi-voyage-'+P.slot,P.progress()))
        : action('Save & Quit',()=>write('quit'))),soundSwitch(),status);
    dialog.querySelector('button').focus();
  }
  main();dialog.showModal();
  return ()=>dialog.remove();
}
