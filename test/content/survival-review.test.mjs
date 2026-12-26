import test from 'node:test';
import assert from 'node:assert/strict';
import { initProgress } from '../../app/runtime/progress.js';

test('splitting survival preserves schedules and leaves newer reviews intact', async t => {
  const prior = { box: 3, n: 5, due: '2026-12-30' };
  const newer = { box: 4, n: 6, due: '2027-01-30' };
  const review = {
    'm34-multinomial-survival#censored-mean-wait': prior,
    'm34-multinomial-survival#relapse-censoring': prior,
    'm54-censored-survival#relapse-censoring': newer,
    'm34-multinomial-survival#repivot-slopes': prior,
  };
  t.mock.method(globalThis, 'fetch', async () => ({ json: async () => ({ version: 2, review }) }));
  for (let i = 0; i < 2; i++) {
    assert.deepEqual((await initProgress()).review, {
      'm54-censored-survival#censored-mean-wait': prior,
      'm54-censored-survival#relapse-censoring': newer,
      'm34-multinomial-survival#repivot-slopes': prior,
    });
  }
});
