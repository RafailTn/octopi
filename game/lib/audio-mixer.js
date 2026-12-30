import { sounds, soundDefaults } from './audio-manifest.js';

function ramp(param, target, now, seconds) {
  const current=param.value;
  param.cancelScheduledValues(now);
  param.setValueAtTime(current, now);
  param.linearRampToValueAtTime(target, now + seconds);
}

// A voice owns its nodes until ended, including while fading out. Scheduled
// sources and all fades use AudioContext time so backgrounding freezes them.
export class Mixer {
  prefs = soundDefaults;
  cache = new Map();
  pending = new Map();
  voices = new Set();
  channels = {};
  get now() { return this.ctx?.currentTime ?? 0; }
  get active() { return this.ctx && this.prefs.sound && !this.film && !document.hidden; }
  get blocked() { return this.prefs.sound && this.ctx?.state !== 'running'; }

  configure(prefs) {
    this.prefs = {...prefs};
    if (!this.installed) {
      this.installed = true;
      const interact = event => {
        if (event.isTrusted && this.blocked && !event.target.closest?.('.sound-switch')) this.activate();
      };
      for (const type of ['pointerdown','pointerup','keydown','click'])
        window.addEventListener(type, interact, true);
      document.addEventListener('visibilitychange', () => this.update());
      window.addEventListener('pageshow', () => this.update());
    }
    this.update();
  }

  activate() {
    if (!this.prefs.sound || document.hidden || this.film) return;
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext();
        this.master = this.ctx.createGain();
        this.master.connect(this.ctx.destination);
        for (const key of ['ambience','music','effects']) {
          const bus = this.channels[key] = this.ctx.createGain();
          bus.gain.value = this.prefs[key]/100;
          bus.connect(this.master);
        }
        this.ctx.onstatechange = () => this.onState?.();
      } catch { this.ctx = null; return; }
    }
    // A denied resume may stay pending until the next trusted gesture.
    if (this.ctx.state !== 'running') this.ctx.resume().catch(()=>{});
  }

  update() {
    if (this.film) {
      this.film.volume = this.prefs.sound ? this.prefs.cinematics/100 : 0;
      if (document.hidden && !this.film.paused) {
        this.pausedFilm = this.film;
        this.film.pause();
      } else if (!document.hidden && this.pausedFilm === this.film) {
        this.pausedFilm = null;
        this.film.play().catch(()=>{});
      }
    }
    this.activate();
    if (this.ctx) {
      // Cinematics have exclusive output even if suspend() is delayed.
      this.master.gain.value = this.active ? .86 : 0;
      for (const [key,bus] of Object.entries(this.channels)) ramp(bus.gain,this.prefs[key]/100,this.now,.04);
      if (!this.active) this.ctx.suspend().catch(()=>{});
    }
    this.onState?.();
  }

  cinematic(video) {
    this.film = video;
    this.update();
    return () => {
      if (this.film !== video) return;
      this.pausedFilm = this.film = null;
      this.update();
    };
  }

  // Limit retained PCM separately from active voices. Never request an
  // arbitrary URL. A failed decode affects only the cue that asked for it.
  load(id) {
    if (!this.ctx || !Object.hasOwn(sounds,id)) return Promise.resolve(null);
    const cached = this.cache.get(id);
    if (cached) {
      this.cache.delete(id);
      this.cache.set(id,cached);
      return Promise.resolve(cached);
    }
    if (!this.pending.has(id)) {
      const job = fetch(sounds[id].url).then(r => {
        if (!r.ok) throw Error('Audio unavailable');
        return r.arrayBuffer();
      }).then(bytes => this.ctx.decodeAudioData(bytes)).then(buffer => {
        if (buffer.duration < 12) {
          this.cache.set(id,buffer);
          if (this.cache.size > 24) this.cache.delete(this.cache.keys().next().value);
        }
        return buffer;
      }).catch(()=>null).finally(()=>this.pending.delete(id));
      this.pending.set(id,job);
    }
    return this.pending.get(id);
  }

  play(id, buffer, {when=this.now,offset=0,loop=false,rate=1,volume=1,cutoff=20000,
    fade=0,length,group,ended}={}) {
    if (!buffer || !this.ctx) return;
    const c=this.ctx, src=c.createBufferSource(), gain=c.createGain(), filter=c.createBiquadFilter();
    src.buffer=buffer;
    src.loop=loop;
    if (loop && (id==='tide' || id==='title')) src.loopEnd=56.25;
    src.playbackRate.value=rate;
    filter.frequency.value=cutoff;
    filter.Q.value=-3;
    gain.gain.value=fade ? 0 : volume;
    if (fade) ramp(gain.gain,volume,when,fade);
    src.connect(filter).connect(gain).connect(this.channels[sounds[id].bus]);
    const voice = {
      id, group, when,
      adjust:(level,hz,time) => {
        ramp(gain.gain,level,c.currentTime,time);
        ramp(filter.frequency,hz,c.currentTime,time);
      },
      stop:(time=.04) => {
        voice.stopping=true;
        const now=c.currentTime;
        if (time) ramp(gain.gain,0,now,time);
        src.stop(now+time);
      },
    };
    src.onended=()=>{
      this.voices.delete(voice);
      src.disconnect(); filter.disconnect(); gain.disconnect();
      if (!voice.stopping) ended?.();
    };
    this.voices.add(voice);
    src.start(when,offset);
    if (length) {
      const end=when+length;
      gain.gain.setValueAtTime(volume,end-.045);
      gain.gain.linearRampToValueAtTime(0,end);
      src.stop(end);
    }
    return voice;
  }
}
