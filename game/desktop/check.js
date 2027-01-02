// Only injected into the isolated package copy made by check.sh.
import { audio } from '/octopi/game/lib/audio.js';
import { COMPANIONS } from '/octopi/game/lib/companions.js';
import { playSummon } from '/octopi/game/lib/summon.js';
import { saveFlag, readVoyage } from '/octopi/game/runtime/saves.js';
import { saveNow } from '/octopi/game/runtime/progress.js';

const report = note => saveFlag({lesson:'desktop-test', note});
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const find = name => document.querySelector('button[aria-label^="'+name+'"]');
async function until(test, name) {
  const end = performance.now() + 9000;
  while (!test()) {
    if (performance.now() > end) throw new Error('Timed out waiting for '+name);
    await sleep(50);
  }
}

async function check() {
  await until(() => find('New Voyage'), 'title');
  if (!find('Continue').disabled) {
    if (localStorage.getItem('test-restart') !== 'yes') throw new Error('Settings storage lost on restart');
    find('Continue').click();
    await until(() => window.__octopi?.ready && window.__octopi.world, 'saved island');
    if ((await readVoyage(1)).game.traveller !== 'female') throw new Error('Wrong save');
    await report('resumed');
    return;
  }

  // Measure actual non-silent output before the first interaction.
  await until(() => audio.layers.get('score')?.voice && audio.layers.get('bed')?.voice, 'decoded title audio');
  const analyser = audio.mix.ctx.createAnalyser();
  audio.mix.master.connect(analyser);
  const wave = new Float32Array(analyser.fftSize);
  await until(() => {
    analyser.getFloatTimeDomainData(wave);
    return wave.some(v => Math.abs(v) > .0001);
  }, 'title playback');
  audio.mix.master.disconnect(analyser);
  await report('title audio');
  if (COMPANIONS.length !== 18) throw new Error('Incomplete roster');
  for (const companion of COMPANIONS) {
    playSummon(companion, () => {}, {replay:true});
    const video = document.querySelector('.summon-film video');
    await until(() => video.videoWidth === 1280 && video.currentTime > .1 && !video.paused, companion.id);
    video.currentTime = 6;
    await until(() => !video.seeking && video.currentTime > 6.1 && video.readyState >= 2, companion.id+' reveal');
    document.querySelector('.summon-skip').click();
  }
  await report(COMPANIONS.length+' summons');
  for (const label of ['New Voyage','Voyage 1','Female','Begin voyage']) find(label).click();
  await until(() => document.querySelector('.voyage-intro video')?.currentTime > .2, 'opening film');
  document.querySelector('.intro-skip').click();
  await until(() => window.__octopi?.ready && window.__octopi.world, 'first island');
  if (!await saveNow()) throw new Error('Could not save');
  localStorage.setItem('test-restart','yes');
  await report('saved');
}

check().catch(error => report(String(error))).finally(() => location.replace('/octopi-game?closed'));
