import test from 'node:test';
import assert from 'node:assert/strict';
import { describeVoyage, saveAction } from '../lib/snapshots.js';
import { parseVoyage } from '../lib/transfer.js';
import { chargesLeft, normalise, spendCharge } from '../lib/gacha.js';

const voyage = {
  version:2, _save:{writer:'original', seq:3, time:100},
  lessons:{f01:{done:true}, f02:{step:4}},
  game:{traveller:'female', world:{island:'maths', x:3, y:5},
    battle:{foes:{foundations:{monster:4}, maths:{monster:2}}}},
};

test('a transfer keeps campaign and study data, discarding the original writer', () => {
  const { _save, ...expected } = voyage;
  assert.deepEqual(parseVoyage(JSON.stringify(voyage)), expected);
  assert.deepEqual(parseVoyage(JSON.stringify(expected)), expected);
});

test('reject incomplete, unsupported or malformed imports before selecting a destination', () => {
  for (const invalid of [
    '{', 'null', '[]', '{}', '{"version":2,"lessons":{}}',
    '{"version":2,"game":{"traveller":"male","__proto__":{}}}',
    JSON.stringify({...voyage, version:3}),
    JSON.stringify({...voyage, game:{traveller:'female', world:{island:'elsewhere'}}}),
    JSON.stringify({...voyage, game:{traveller:'female', journal:{seen:{maths:1}}}}),
    JSON.stringify({...voyage, lessons:{f01:{run:{keys:[]}}}}),
  ]) assert.throws(() => parseVoyage(invalid));
});

test('reject broken scientist counts and hint records before importing a voyage', () => {
  const roster = {owned:{bernoulli:{n:1}}, party:['bernoulli']};
  const charges = {date:'2026-01-10', used:{bernoulli:1}};
  for (const invalid of [
    {owned:{bernoulli:{}}}, {owned:{bernoulli:{n:0}}}, {owned:{bernoulli:{n:'1'}}},
    {owned:{unknown:{n:1}}, party:[]}, {party:['bernoulli','bernoulli']}, {party:['pascal']},
    {charges:null}, {charges:{date:'2026-01-10'}}, {charges:{...charges, used:{pascal:1}}},
    {charges:{...charges, used:'bad'}}, {charges:{...charges, used:[]}},
    ...[-1, 0.5, '2', null].map(n => ({charges:{...charges, used:{bernoulli:n}}})),
    {ink:'8'}, {earned:-1}, {pulls:1.5}, {sinceLegendary:null}, {starter:'false'},
    {protection:null}, {protection:[]}, {protection:{rare:1}}, {protection:{unknown:true}},
  ]) {
    const data = {...voyage, game:{...voyage.game, gacha:{...roster, ...invalid}}};
    assert.throws(() => parseVoyage(JSON.stringify(data)), /Invalid voyage/, JSON.stringify(invalid));
  }
});

test('saved duplicate protection survives a voyage transfer', () => {
  const gacha = {owned:{bernoulli:{n:2}}, pulls:2, protection:{rare:true}};
  const data = parseVoyage(JSON.stringify({...voyage, game:{...voyage.game, gacha}}));
  assert.deepEqual(normalise(data.game.gacha).protection, {rare:true});
});

test('direct recruitment saves keep the party and remaining daily hints without a summon counter', () => {
  const date = '2026-01-10';
  const gacha = {owned:{bernoulli:{n:1}}, party:['bernoulli'], charges:{date, used:{bernoulli:1}}};
  const data = parseVoyage(JSON.stringify({...voyage, game:{...voyage.game, gacha}}));
  const restored = normalise(data.game.gacha);
  assert.deepEqual(restored.party, ['bernoulli']);
  assert.equal(restored.pulls, 1);
  assert.equal(chargesLeft(restored, 'bernoulli', date), 1);
  assert.equal(spendCharge(restored, 'bernoulli', date), true);
  assert.equal(spendCharge(restored, 'bernoulli', date), false);
});

test('slot summaries and replacement checks agree on the revision of a backup', () => {
  const summary = describeVoyage(2, voyage, {backup:true, time:100});
  assert.equal(summary.base,'original/3');
  assert.equal(summary.lessons,1);
  assert.equal(summary.documents,1);
  assert.equal(summary.backup,true);
  const next = {...voyage, _save:{writer:'new', seq:1}};
  assert.equal(saveAction(voyage, next, summary.base),'write');
  assert.equal(saveAction(voyage, next, 'original/2'),'conflict');
  assert.equal(saveAction(voyage, voyage, summary.base),'ignore');
  assert.equal(saveAction(next, voyage, summary.base),'conflict');
});
