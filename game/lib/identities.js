// Canonical production references, also consumed by the comparison viewer.
import { residents } from './remnants.js';
import { tales } from './quests.js';
import { keeperFor,keeperHomes } from './keepers.js';
import { GUARDIANS, MOBS, guardianOf } from './bestiary.js';
import { ROSTERS } from './battle.js';
import { bossPortrait,bossSprite } from './boss-portrait.js';
import { COMPANIONS } from './companions.js';
import { AVATARS } from './follower.js';
import { COLUMNS } from './spirit-art.js';
import { rigFor } from './idle.js';

const root='/octopi/game/img/';
const sheet=(file,cell,columns)=>({src:root+'night/'+file+'.png',cell,columns});
const mask=src=>({src,mask:true});
const person=(kind,island,cell,id,name,history,portrait,sprite=portrait)=>({
  key:kind+'/'+id,kind,island,cell,name,history,portrait,sprite,
  motion:kind==='companion'?'float':kind==='traveller'?'stride':rigFor(kind,island,cell,id).move
});
export const identities=[
  ...residents.map(r=>({
    ...person('resident',r.island,r.cell,r.id,r.name,r.first,
      {src:root+'dialogue/'+r.id+'.webp'},sheet('remnants',r.cell,8)),
    stories:tales.filter(t=>t.steps.some(s=>s.at===r.id)).map(t=>t.id),after:r.changed
  })),
  ...[...keeperHomes].map(([key,id])=>{
    const island=key.split('/')[0], k=keeperFor(id,island);
    return {...person('keeper',island,k.cell,key,k.name,k.description,mask(k.art.src)),home:id};
  }),
  ...Object.keys(GUARDIANS).map(key=>{
    const [island,i]=key.split('-'),g=guardianOf(island,+i);
    return person('guardian',island,+i,key,'Warden of '+key,g.look,mask(g.img));
  }),
  ...Object.entries(ROSTERS).flatMap(([island,list])=>list.map((b,i)=>
    person('boss',island,i,b.id,b.name,b.epithet,
      bossPortrait(b.id),bossSprite(b.id)))),
  ...COMPANIONS.map(c=>person('companion',null,AVATARS.indexOf(c.id),c.id,c.name,c.years+' · '+c.epithet,
    mask(root+'portraits/'+c.id+'.png'),sheet('spirits',AVATARS.indexOf(c.id),COLUMNS))),
  ...Object.entries(MOBS).flatMap(([island,list])=>list.map((name,i)=>
    person('creature',island,i,island+'-'+i,name,'Review encounter · '+island,mask(root+'mobs/'+island+'-'+i+'.png')))),
  ...['male','female'].map((id,i)=>({...person('traveller',null,i,id,'Sounder · '+id,'A letter in your own hand.',{src:root+'dialogue/sounder-'+id+'.webp'},sheet('travellers',8*i,4)),
    profile:sheet('stride',4*i,4),back:sheet('travellers',8*i+4,4)}))
];

// Optical centres in the 128 px comparison square. Field of view can be
// adjusted in the viewer for anatomy which spans more than one head.
const centres={
  resident:[
    [79,33],[73,43],[77,42],[75,39],[76,45],[57,39],[77,46],[79,52],[76,33],
    [77,46],[70,48],[68,51],[64,39],[75,43],[74,40],[70,40],[76,38],[76,45],
    [74,44],[77,40],[65,44],[70,41],[63,42],[59,29],[79,36],[64,47],[66,40],
    [70,43],[49,39],[80,40],[67,51],[72,56],[75,45],[74,51],[80,49],[77,51],
    [79,32],[62,38],[68,52],[69,43],[89,42],[80,46],[69,47],[73,50],[73,32],
    [72,45],[65,37],[68,54]
  ],
  keeper:[
    [43,27],[39,73],[83,39],[55,52],[34,58],[71,33],[40,57],[23,85],
    [59,29],[62,54],[70,29],[72,22],[64,18],[68,20],[66,44],[61,18],
    [68,25],[74,26],[69,23],[66,35],[64,30],[77,24],[72,13],[84,23],
    [72,14],[64,50],[22,40],[52,37],[56,25],[71,14],[84,26],[72,16]
  ],
  guardian:[
    [66,11],[67,17],[61,19],[68,17],[64,12],[61,31],[64,18],[72,19],[68,17],[63,29],[67,22],[64,22],
    [64,14],[62,17],[63,23],[57,18],[46,18],[61,11],[64,24],[64,16],[65,20],[58,23],[62,17],[44,18],[62,12]
  ],
  creature:[[46,79],[63,49],[25,70],[42,57],[98,98],[64,68],[64,56],[94,39],[20,12],[23,97],[22,85],[21,18]],
  boss:[[66,67],[82,41],[66,36],[28,22],[65,53],[34,30],[64,56],[25,34],[64,38],[66,29],[70,32],[65,61],[62,31],[64,63],[64,27],[65,69]],
  companion:[[57,45],[54,46],[51,43],[51,47],[57,43],[70,47],[71,46],[57,46],[69,40],[59,48],[54,45],[59,41],[68,45],[54,46],[56,40],[67,41],[67,44],[54,48]]
};
for(const kind of Object.keys(centres)){
  const group=identities.filter(p=>p.kind===kind);
  group.sort((a,b)=>Object.keys(ROSTERS).indexOf(a.island)-Object.keys(ROSTERS).indexOf(b.island)||a.cell-b.cell);
  group.forEach((p,i)=>p.focus=centres[kind][i]);
}
for(const p of identities){
  p.diameter={resident:44,keeper:39,guardian:28,creature:46,boss:47,companion:58,traveller:48}[p.kind];
  if(p.kind==='traveller')p.focus=[73,60];
  if(p.key==='keeper/maths/1')p.diameter=76;
  if(p.key==='creature/modelling-2')p.diameter=34;
}
