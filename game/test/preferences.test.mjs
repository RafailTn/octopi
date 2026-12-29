import test from 'node:test';
import assert from 'node:assert/strict';
import { restorePrefs } from '../lib/preferences.js';

test('damaged controls and dimensions recover without losing valid preferences', () => {
  const damaged = {keys:null, zoom:99, text:0, scale:'oops', symbols:1, particles:'false',
    speed:[], preset:{}, interact:42, quiet:true, guide:false, reduced:true, obsolete:1};
  const prefs = restorePrefs(damaged);
  assert.deepEqual(prefs, {...restorePrefs(), quiet:true, guide:false, reduced:true});
  assert.equal(prefs.keys,'WASD');
  assert.equal(prefs.zoom,1);
  assert.equal(prefs.scale,100);
  assert.equal(prefs.text,100);
  for (const invalid of [null, [], 0, 'not an object', {zoom:1.5}, {keys:'ASDF'}, {scale:Infinity}]) {
    assert.deepEqual(restorePrefs(invalid), restorePrefs());
  }
});

test('saved menu choices and the first voyage’s old hints survive loading', () => {
  const choices = {scale:[85,100,115], text:[100,115,130,150], zoom:[0,1,2], keys:['WASD','ZQSD','ESDF'],
    preset:['Full','Economy'], speed:['Normal','Fast','Instant'], interact:['On arrival','Confirm']};
  const custom = {guide:false, quiet:true, weather:false, particles:false, lighting:false, reduced:true,
    contrast:true, symbols:true, hints:{move:true, talk:false, map:true}};
  for (const [key, values] of Object.entries(choices)) {
    for (const value of values) {
      const current = {...custom, [key]:value};
      assert.deepEqual(restorePrefs(current), {...restorePrefs(), ...current});
    }
  }
  assert.deepEqual(restorePrefs({hints:{map:true, talk:'yes', other:true}}).hints, {map:true});
});
