import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { auditCampaign, checkLedger } from '../tools/audit-campaign.mjs';

const ledger = readFileSync(new URL('../docs/campaign-commission-ledger.md', import.meta.url), 'utf8');

test('campaign ledger covers every playable commission and counts each source lesson once', async () => {
  const totals = await auditCampaign();
  assert.equal(totals.appearances, totals.homes + totals.linked);
  assert.equal(totals.graded, 792);
});

test('each visiting record needs its link marker and named remote keeper', () => {
  const links = ledger.split('\n').filter(line => line.includes('**linked**'));
  assert.equal(links.length, 11);
  for (const row of links) {
    assert.throws(() => checkLedger(ledger.replace(row, row.replace(' **linked**', ''))), /ledger line \d+: record expected/);
    assert.throws(() => checkLedger(ledger.replace(row, row.replace(' (station)', ''))), /ledger line \d+: keeper expected/);
  }
});

test('ledger reports local drift, including order, missing comparisons and extra records', () => {
  const rows = ledger.split('\n').filter(line => /^\| f\d/.test(line));
  const [first, second] = rows;
  const swapped = ledger.replace(first + '\n' + second, second + '\n' + first);
  assert.throws(() => checkLedger(swapped), /foundations\/0 f01-randomness, ledger line \d+: record expected/);
  for (const [pattern, replacement, diagnostic] of [
    ['Signal register', 'Wrong instrument', /expected "###/],
    ['Index Ray', 'Other keeper', /keeper expected/],
    ['The Signalman’s Coin', 'Other title', /commission expected/],
    [first, first.replace(/[^|]+\|$/, ' |'), /missing comparison/],
    ['**Guardian discovery**', '**Lost**', /expected "\*\*Guardian discovery/]
  ]) assert.throws(() => checkLedger(ledger.replace(pattern, replacement)), diagnostic);
  assert.throws(() => checkLedger(ledger + '\n' + first), /unexpected extra ledger content/);
});
