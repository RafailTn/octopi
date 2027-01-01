import { Mixer } from './audio-mixer.js';
import { islands, rooms, creatures } from './audio-manifest.js';
import { HATCH } from './well.js';

// Keep audio variation independent of the random stream for draws and lessons.
const between = (min,max) => min + (max-min)*crypto.getRandomValues(new Uint32Array(1))[0]/2**32;
export function wellReply(depth) {
  if (depth===HATCH) return {volume:.82,cutoff:18000};
  if (depth>HATCH) return {volume:.29,cutoff:440};
  return {volume:[.12,.15,.18,.23,.38,.56][depth],cutoff:[380,450,520,650,1350,3200][depth]};
}

export class SoundDirector {
  constructor(mixer=new Mixer()) {
    this.mix=mixer;
    mixer.onState=()=>{
      this.changed?.();
      this.refresh();
    };
  }
  layers=new Map();
  effects=new Set();
  last=new Map();
  place='';
  nextTheme=0;
  nextIdle=0;
  get blocked() { return this.mix.blocked; }
  get silent() { return this.studying && this.mix.prefs.studyAudio==='Silence'; }
  configure(prefs) {
    if (!prefs.sound || this.studying && prefs.studyAudio==='Silence') this.cancel();
    this.mix.configure(prefs);
  }
  activate() { this.mix.activate(); }
  film(video) {
    this.cancel();
    return this.mix.cinematic(video);
  }

  // Pending decodes are owned by their layer. A late response cannot bring
  // back a place the player has already left.
  layer(slot,id,volume,cutoff=20000,rate=1,loop=true) {
    const m=this.mix;
    const old=this.layers.get(slot);
    if (old && old.id===id && old.rate===rate) {
      if (old.volume!==volume || old.cutoff!==cutoff) {
        Object.assign(old,{volume,cutoff});
        old.voice?.adjust(volume,cutoff,slot==='near' ? .5 : 1.75);
      }
      return;
    }
    old?.voice?.stop(!this.place ? 0 : this.silent ? .1 : slot==='near' ? .55 : 1.95);
    this.layers.delete(slot);
    if (!id) return;
    const layer={id,rate,cutoff,volume};
    this.layers.set(slot,layer);
    const ended=()=>{
      if (this.layers.get(slot)!==layer) return;
      layer.finished=true;
      layer.voice=null;
      if (id===islands[this.place]?.theme) {
        this.nextTheme=m.now+between(90,150);
        this.layers.delete(slot);
        this.refresh();
      }
    };
    m.load(id).then(buffer=>{
      if (this.layers.get(slot)!==layer) return;
      if (!buffer) return ended();
      let offset=0, fade=slot==='near' ? .5 : 1.85;
      if (id==='title' || id==='tide') {
        // Align both stems to one clock even if one takes longer to decode.
        // Bring up the surf in the first second, then let the theme enter.
        const cycle=56.25;
        fade=1;
        if (id==='title') {
          const padded=m.ctx.createBuffer(buffer.numberOfChannels,Math.round(cycle*buffer.sampleRate),buffer.sampleRate);
          for (let i=0;i<buffer.numberOfChannels;i++)
            padded.copyToChannel(buffer.getChannelData(i),i,buffer.sampleRate);
          buffer=padded;
        }
        offset=(m.now-this.arrival)%cycle;
      }
      layer.voice=m.play(id,buffer,{...layer,loop,offset,fade,ended});
    });
  }

  refresh() {
    const m=this.mix;
    clearTimeout(this.timer);
    if (!m.active) return;
    const island=islands[this.place], room=rooms[this.inside];
    const quiet=this.studying, indoor=!!room, chamber=!!this.boss;
    const title=this.place==='title', council=this.place==='observatory';
    const exterior=island && !chamber && !quiet;
    const bed=title?'tide':council?'engine':this.place==='morning'?'birds':island?.bed;
    const level=title ? 1 : council ? .49 : chamber ? .085 : quiet ? .16 : indoor ? .26 : .64;
    const trim=bed==='reef' ? .74 : bed==='keys' ? .9 : 1;
    this.layer('bed',this.silent ? null : bed,level*trim,indoor || chamber ? 850 : quiet ? 1750 : 20000);
    this.layer('room',!this.silent && room?.[0],quiet ? .18 : .69,16000,room?.[2]);
    this.layer('near',exterior && !room && this.detail?.id,this.detail?.level,2100);
    this.layer('machinery',chamber?'gears':null,.17,1600,.83);

    let score, volume=.6, loop=true;
    if (quiet) {
      if (m.prefs.studyAudio==='Soft study music') { score='study'; volume=.41; }
    } else if (title) { score='title'; volume=.86; }
    else if (council) { score='council'; loop=false; }
    else if (this.challenge) { score='tension'; volume=.47; }
    else if (exterior && m.now>=this.nextTheme) {
      score=island.theme;
      volume=(indoor ? .27 : .64) * (score==='sky' ? .83 : 1);
      loop=false;
    }
    if (island && this.layers.get('score')?.id===island.theme && score!==island.theme)
      this.nextTheme=m.now+between(90,150);
    this.layer('score',score,volume,20000,1,loop);

    if (island) {
      if (exterior && !indoor && m.now>=this.nextIdle) {
        this.cue('idle',{volume:.28,group:'idle'});
        this.nextIdle=m.now+between(32,68);
      }
      // A suspended context keeps its deadline. State changes call refresh
      // again on resume. Walking need not poll a wall clock every frame.
      const themeDue=exterior && !score ? this.nextTheme : Infinity;
      const idleDue=exterior && !indoor ? this.nextIdle : Infinity;
      const due=Math.min(themeDue,idleDue);
      if (Number.isFinite(due)) this.timer=setTimeout(()=>this.refresh(),Math.max(20,(due-m.now)*1000));
    }
  }

  scene(place) {
    if (this.place!==place) {
      this.cancel();
      // Muted navigation cannot fade on the suspended clock. Retire the
      // previous place now so it cannot bleed through when sound returns.
      if (!this.mix.active) {
        for (const layer of this.layers.values()) layer.voice?.stop(0);
        this.layers.clear();
      }
      this.arrival=this.mix.now;
      this.nextIdle=this.arrival+between(24,52);
      this.nextTheme=0;
      this.place=place;
      this.detail=null;
      this.morning=null;
    }
    this.inside=this.boss=null;
    this.challenge=this.studying=false;
    this.refresh();
  }
  study(on) {
    this.studying=on;
    if (on) this.cancel();
    this.refresh();
  }
  building(id) {
    this.cancel('threshold');
    this.cancel('idle');
    this.endWell();
    this.inside=id;
    this.refresh();
    this.cue(id?'swing':'shut',{volume:.56,group:'threshold'});
  }
  nearby(building,distance) {
    const id=distance<5 && (rooms[building]?.[0] || islands[this.place]?.detail);
    const level=Math.max(0,5-distance)*.061;
    if (this.detail && id===this.detail.id && level===this.detail.level) return;
    this.detail={id,level};
    this.refresh();
  }
  step(surface) {
    this.cue((surface || rooms[this.inside]?.[1] || 'stone')+'1',
      {group:'feet',volume:.45,rate:between(.935,1.065),maxAge:.15,cooldown:.078});
  }
  greet() { this.cue(islands[this.place]?.greeting,{volume:.67,cooldown:3}); }

  chamber(boss) {
    this.cancel('creature');
    this.cancel('control');
    this.cancel('idle');
    this.boss=boss;
    this.challenge=false;
    this.refresh();
    this.cue(creatures[boss],{group:'creature',delay:.46,volume:.68});
  }
  puzzle(active) {
    this.challenge=active;
    if (!active) this.cancel('control');
    this.refresh();
  }
  mechanical(id) {
    this.cue(id,{group:'control',volume:id==='release' ? .32 : .46,
      offset:id==='chain' ? .38 : 0,length:.58,cooldown:.32});
  }
  victory(beacon) {
    this.puzzle(false);
    this.cancel('creature');
    this.cue('solved',{volume:.75});
    if (beacon) this.cue('offshore',{delay:5.7,volume:.56});
  }
  discovery(before,after,delay) {
    if (after!==before+1 || after>4) return;
    this.cue('drawing',{delay,volume:.54});
    this.cue('key'+(5-after),{delay:delay+.51,volume:.78});
  }
  well(action,w,value) {
    const group='well';
    if (action==='strike') {
      this.cancel('echo');
      this.cue(['blow','first','second'][value],{group,cooldown:0,volume:.77});
      return;
    }
    if (['depth','pier','cross','reset'].includes(action)) {
      this.cancel('echo');
      this.cancel(group);
      if (action==='pier') {
        this.cue('netting',{group,length:1.5,offset:10.1,volume:.55,cutoff:1200});
      } else if (w.across) {
        this.cue('submerge',{group,length:.45,volume:.29});
        this.cue('reply',{group:'echo',...wellReply(w.depth),delay:.39,cooldown:0});
      }
    } else if (action==='pump'||action==='bridge') {
      this.cue(action==='pump'?'release':'chain',{group,length:1.3,volume:.5});
    }
  }
  endWell() { this.cancel('echo'); this.cancel('well'); }
  answer(ok) { this.cue(ok?'correct':'again',{volume:ok ? .4 : .67}); }
  reward() { this.cue('ink',{delay:1.15,volume:.53,cooldown:1.8}); }

  cancel(group) {
    for (const effect of this.effects) {
      if (group && group!==effect.group) continue;
      this.effects.delete(effect);
      effect.voice?.stop(.035);
    }
  }
  cue(id,{group=id,volume=.72,delay=0,cooldown=.12,maxAge=1,...opts}={}) {
    const m=this.mix;
    if (!id || !m.active || this.silent || this.place==='sunrise') return;
    const now=m.now;
    if (now-(this.last.get(id)??-Infinity)<cooldown) return;
    if (this.effects.size>=8) {
      const oldest=this.effects.values().next().value;
      oldest.voice?.stop();
      this.effects.delete(oldest);
    }
    this.last.set(id,now);
    const effect={group};
    this.effects.add(effect);
    const ended=()=>this.effects.delete(effect);
    m.load(id).then(buffer=>{
      if (!buffer || !this.effects.has(effect) || !m.active || m.now>now+delay+maxAge) return ended();
      effect.voice=m.play(id,buffer,{group,volume,...opts,when:Math.max(m.now,now+delay),ended});
    });
  }

  observatory(sunrise) {
    if (sunrise && this.place==='sunrise') return;
    this.scene(sunrise?'morning':'observatory');
    if (!sunrise && this.mix.active && !this.morning) {
      // Prepare before the last choice. The end button never waits for audio.
      this.morning=Promise.all(['stop','birds','kettle','dawn'].map(id=>this.mix.load(id)));
    }
  }
  async sunrise() {
    const m=this.mix;
    if (this.place!=='observatory') return;
    this.place='sunrise';
    this.layers.clear();
    this.cancel();
    for (const voice of m.voices) voice.stop(.035);
    const prepared=this.morning;
    this.morning=null;
    if (!prepared || !m.active) {
      this.scene('morning');
      return;
    }
    const [stop,birds,kettle,dawn]=await prepared;
    if (this.place!=='sunrise') return;
    const start=m.now+.04, first=start+(stop?.duration??.84)+2;
    // Keep scheduled morning voices under the same ownership as other cues.
    for (const [id,buffer,when,volume,loop] of [
      ['stop',stop,start,.85,false], ['birds',birds,first,.73,true],
      ['kettle',kettle,first+4.38,.66,false], ['dawn',dawn,first+6.07,.72,false],
    ]) {
      if (!buffer) continue;
      const effect={group:'morning'};
      this.effects.add(effect);
      effect.voice=m.play(id,buffer,{when,volume,loop,ended:()=>this.effects.delete(effect)});
    }
  }
}

export const audio=new SoundDirector();
