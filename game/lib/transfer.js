import { validSnapshot } from './snapshots.js';

// The disk server limits a save to 4 MiB. Keep transfers readable by both
// editions and treat imported JSON as data, never as DOM or executable code.
export const MAX_SAVE_BYTES = 4 * 1024 * 1024;

export function parseVoyage(text) {
  const data = JSON.parse(text, (key, value) => {
    if (['__proto__', 'prototype', 'constructor'].includes(key)) throw new Error('Invalid key');
    return value;
  });
  const game = data?.game;
  if (!validSnapshot(data) || data.version !== 2 || !['male','female'].includes(game?.traveller) ||
      (game.world != null && (typeof game.world !== 'object' || Array.isArray(game.world) ||
       !['foundations','maths','modelling','causal'].includes(game.world.island)))) {
    throw new Error('Invalid voyage');
  }
  // An imported snapshot is a new writer, even on the original device.
  delete data._save;
  return data;
}

export function downloadJSON(name, data) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(data)], {type:'application/json'}));
  link.download = name + '.json';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
