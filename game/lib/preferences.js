import { audio } from './audio.js';
import { soundDefaults } from './audio-manifest.js';
import { h,button } from '../../app/runtime/dom.js';

const key = 'octopi-game-world';
const defaults = {...soundDefaults, zoom:1, guide:true, quiet:false, weather:true, particles:true,
  lighting:true, reduced:false, speed:'Normal', scale:100, text:100, preset:'Full', keys:'WASD',
  contrast:false, symbols:false, interact:'On arrival'};
// The menu and storage share the same choices. Reject a bad value in
// isolation so a damaged zoom cannot also reset a player's controls.
const volumes = {music:'Music', ambience:'Ambience', effects:'Sound effects', cinematics:'Cinematics'};
const choices = {
  studyAudio:['Quiet ambience','Soft study music','Silence'],
  scale:[85,100,115], preset:['Full','Economy'], zoom:[0,1,2], speed:['Normal','Fast','Instant'],
  text:[100,115,130,150], keys:['WASD','ZQSD','ESDF'], interact:['On arrival','Confirm'],
};
export function restorePrefs(saved) {
  const result = {...defaults};
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return result;
  for (const name of Object.keys(defaults)) {
    const value = saved[name], options = choices[name];
    if (Object.hasOwn(volumes,name)) {
      if (Number.isInteger(value) && value>=0 && value<=100) result[name]=value;
    } else if (options ? options.includes(value) : typeof value === 'boolean') result[name] = value;
  }
  // Voyage one still imports hint history from the pre-slot browser save.
  for (const name of ['move','talk','map']) {
    if (typeof saved.hints?.[name] === 'boolean') (result.hints ??= {})[name] = saved.hints[name];
  }
  return result;
}
export let prefs = restorePrefs();
export function loadSettings(){
  // Preferences can change in another window while the title is open.
  try { prefs = restorePrefs(JSON.parse(localStorage.getItem(key))); } catch {}
  applySettings();
}
function applySettings(){
  audio.configure(prefs);
  const root=document.documentElement;
  root.style.fontSize=prefs.text+'%';
  root.style.setProperty('--game-scale', prefs.scale/100);
  for(const name of ['reduced','contrast','symbols']) root.classList.toggle('game-'+name, prefs[name]);
}
export function savePrefs(){
  try { localStorage.setItem(key,JSON.stringify(prefs)); } catch {}
  applySettings();
}
function soundLabel() {
  return !prefs.sound ? 'Unmute sound' : audio.blocked ? 'Enable sound' : 'Mute sound';
}
audio.changed=()=>{
  for (const b of document.querySelectorAll('.sound-switch')) b.textContent=soundLabel();
};
export function soundSwitch() {
  return button(soundLabel(),()=>{
    if (audio.blocked) audio.activate();
    else { prefs.sound=!prefs.sound; savePrefs(); }
  },'sound-switch');
}
function volume(name) {
  const value=h('span',{'aria-hidden':'true'},prefs[name]+'%');
  const control=h('input',{type:'range',min:0,max:100,value:prefs[name],'aria-label':volumes[name]});
  control.oninput=()=>{
    prefs[name]=control.valueAsNumber;
    value.textContent=prefs[name]+'%';
    savePrefs();
  };
  return h('label',{class:'volume'},volumes[name],control,value);
}
export function settings(){
  const status=h('p',{role:'status'});
  function row(label,name){
    const options = choices[name];
    const el=options ? h('select',{},options.map((v,i)=>h('option',{value:i,selected:prefs[name]===v},String(v)))) :
      h('input',{type:'checkbox',checked:prefs[name]});
    el.onchange=()=>{prefs[name]=options ? options[el.selectedIndex] : el.checked;savePrefs();};
    return h('label',{},label,el);
  }
  return h('div',{class:'preferences'},h('h3',{},'Sound'),
    row('Master sound','sound'),Object.keys(volumes).map(volume),row('Study audio','studyAudio'),
    h('h3',{},'Graphics'),
    button('Toggle fullscreen',async()=>{try{await (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen());}
      catch{status.textContent='Fullscreen is unavailable in this browser.';}},'ghost'),status,
    row('Display scale (%)','scale'),row('Performance','preset'),
    row('Detailed lighting','lighting'),row('Weather','weather'),row('Particles','particles'),
    h('h3',{},'Gameplay'),row('Camera zoom (0–2)','zoom'),row('Guidance','guide'),row('Quiet exploration','quiet'),
    row('Dialogue speed','speed'),
    h('h3',{},'Accessibility'),row('Reduced motion','reduced'),row('Text size (%)','text'),
    row('High contrast','contrast'),row('Emphasise indicators with symbols','symbols'),
    h('p',{},'Commission marks · + new, … started, ↻ practised, ✓ learned, ★ mastered, – unavailable.'),
    h('h3',{},'Controls'),row('Movement keys','keys'),row('Tap interaction','interact'),
    h('p',{},'Arrow keys also walk. Tap the ground to travel or drag to steer. Enter or Space interacts. M opens the map, J the journal, + and − zoom. Escape closes a window or opens the desk.'));
}
