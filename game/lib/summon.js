import { audio } from './audio.js';
import { button, h } from '../../app/runtime/dom.js';
import { reducedMotion } from '../../app/widgets/draw2d.js';
import { prefs } from './preferences.js';

let muted = false;

export function summonClip({ rarity, id }) {
  return `/octopi/game/media/summons/summon-${rarity}-${id}.mp4`;
}

// The pull is already saved. Playback and replays never touch the ink or roster.
export function playSummon(companion, onFinish, { replay = false } = {}) {
  if (!replay && (prefs.reduced || reducedMotion())) return onFinish();

  const video = h('video', { playsinline: true, disablepictureinpicture: true, 'aria-hidden': 'true' });
  const loading = h('p', { role: 'status' }, 'Uncorking the bottle…');
  const skip = button('Skip', () => finish(), 'summon-skip');
  skip.autofocus = true;
  const sound = button('', () => {
    muted = !video.muted;
    setMuted(muted);
  }, 'summon-sound');
  function setMuted(value) {
    video.muted = value;
    sound.textContent = value ? 'Unmute' : 'Mute';
  }
  setMuted(muted);
  const film = h('dialog', { class: 'summon-film', 'aria-label': 'Tide Pool summoning' },
    loading, video, skip, sound);
  const events = new AbortController();
  const { signal } = events;
  const release=audio.film(video);
  let timeout;
  function waiting() {
    clearTimeout(timeout);
    timeout = setTimeout(() => finish(true), 8000);
  }
  function finish(failed = false) {
    if (signal.aborted) return;
    events.abort();
    clearTimeout(timeout);
    video.pause();
    release();
    video.removeAttribute('src');
    video.load();
    film.close();
    film.remove();
    onFinish(failed);
  }
  film.addEventListener('cancel', e => { e.preventDefault(); finish(); }, { signal });
  window.addEventListener('hashchange', () => finish(), { signal });
  window.addEventListener('pagehide', () => finish(), { signal });
  video.addEventListener('error', () => finish(true), { signal });
  video.addEventListener('waiting', waiting, { signal });
  video.addEventListener('playing', () => {
    clearTimeout(timeout);
    loading.hidden = true;
  }, { signal });
  video.addEventListener('ended', () => finish(), { signal });

  document.body.append(film);
  film.showModal();
  waiting();
  video.src = summonClip(companion);
  video.play().catch(error => {
    if (signal.aborted) return;
    if (error.name !== 'NotAllowedError' || video.muted) return finish(true);
    setMuted(true);
    video.play().catch(() => finish(true));
  });
}
