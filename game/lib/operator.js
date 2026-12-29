// The first Arrowhead victory changes the Operator's testimony. Either
// answer to the optional promise can also put the key down before then.
export function operatorEmpty(victories, done) {
  const choice = done?.['sounder/key'];
  return victories > 0 || choice === 'admit' || choice === 'listen';
}

export const operatorSprite = '/octopi/game/img/night/operator-empty.png';

export function residentPortrait(id, empty = false) {
  const name = id === 'operator' && empty ? 'operator-empty' : id;
  return '/octopi/game/img/dialogue/' + name + '.webp';
}
