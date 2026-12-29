import { h,button } from '../../app/runtime/dom.js';

const key = 'octopi-game-world';
export const prefs = {zoom:1, guide:true, quiet:false, weather:true, particles:true,
  lighting:true, reduced:false, speed:'Normal', scale:100, text:100, preset:'Full', keys:'WASD',
  contrast:false, symbols:false, interact:'On arrival'};
try { Object.assign(prefs,JSON.parse(localStorage.getItem(key))); } catch {}
export function applySettings(){
  const root=document.documentElement;
  root.style.fontSize=prefs.text+'%';
  root.style.setProperty('--game-scale', prefs.scale/100);
  for(const name of ['reduced','contrast','symbols']) root.classList.toggle('game-'+name, prefs[name]);
}
export function savePrefs(){
  try { localStorage.setItem(key,JSON.stringify(prefs)); } catch {}
  applySettings();
}
export function settings(){
  const status=h('p',{role:'status'});
  function row(label,name,options){
    const el=options ? h('select',{},options.map((v,i)=>h('option',{value:i,selected:prefs[name]===v},String(v)))) :
      h('input',{type:'checkbox',checked:prefs[name]});
    el.onchange=()=>{prefs[name]=options ? options[el.selectedIndex] : el.checked;savePrefs();};
    return h('label',{},label,el);
  }
  return h('div',{class:'preferences'},h('h3',{},'Graphics'),
    button('Toggle fullscreen',async()=>{try{await (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen());}
      catch{status.textContent='Fullscreen is unavailable in this browser.';}},'ghost'),status,
    row('Display scale (%)','scale',[85,100,115]),row('Performance','preset',['Full','Economy']),
    row('Detailed lighting','lighting'),row('Weather','weather'),row('Particles','particles'),
    h('h3',{},'Gameplay'),row('Camera zoom (0–2)','zoom',[0,1,2]),row('Guidance','guide'),row('Quiet exploration','quiet'),
    row('Dialogue speed','speed',['Normal','Fast','Instant']),
    h('h3',{},'Accessibility'),row('Reduced motion','reduced'),row('Text size (%)','text',[100,115,130,150]),
    row('High contrast','contrast'),row('Emphasise indicators with symbols','symbols'),
    h('p',{},'Commission marks · + new, … started, ↻ practised, ✓ learned, ★ mastered, – unavailable.'),
    h('h3',{},'Controls'),row('Movement keys','keys',['WASD','ZQSD','ESDF']),row('Tap interaction','interact',['On arrival','Confirm']),
    h('p',{},'Arrow keys also walk. Tap the ground to travel or drag to steer. Enter or Space interacts. M opens the map, J the journal, + and − zoom. Escape closes a window or opens the desk.'));
}
