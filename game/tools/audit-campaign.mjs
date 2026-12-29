// Run with node game/tools/audit-campaign.mjs from the repository root.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { allLessons, tracks, unitEntries } from '../../content/course.js';
import { GRADED, stepKey } from '../../app/runtime/steps.js';
import { cases } from '../lib/concordance.js';
import { assignment, districtCase } from '../lib/districts.js';
import { keeperFor, isStation } from '../lib/keepers.js';
import { commission } from '../lib/commissions.js';
import { present } from '../lib/records.js';
import { ISLANDS } from '../lib/story.js';

const ledger = new URL('../docs/campaign-commission-ledger.md', import.meta.url);

// Ignore introductory prose and whitespace. Consume each district in course order
// so a misplaced appearance cannot be hidden by an unchanged island total.
export function checkLedger(markdown) {
  const lines = markdown.split(/\r?\n/).map((text, i) => ({text:text.trim(), line:i+1}))
    .filter(({text}) => text);
  let cursor = lines.findIndex(({text}) => /^(##|\||\*\*Guardian)/.test(text));
  assert.ok(cursor >= 0, 'No campaign ledger found');
  let scope = 'campaign';
  const where = () => `${scope}, ledger line ${lines[cursor]?.line ?? 'EOF'}`;
  function expect(expected) {
    const actual = lines[cursor]?.text;
    assert.equal(actual, expected, `${where()}: expected "${expected}", found "${actual}"`);
    cursor++;
  }

  const appearances = [], homes = new Set();
  let districts = 0;
  for (const track of tracks) {
    const island = track.id;
    scope = island;
    expect('## ' + ISLANDS[island].name);
    for (const [i, unit] of track.units.entries()) {
      const file = districtCase(island, i);
      scope = file.id;
      districts++;
      expect('### ' + cases[island].names[i] + ' · ' + file.instrument);
      expect(file.question);
      expect('| Record | Keeper | Commission | Comparison |');
      expect('| --- | --- | --- | --- |');
      for (const entry of unitEntries(track, unit)) {
        const {id} = entry, linked = Boolean(entry.linked);
        scope = file.id + ' ' + id;
        const row = lines[cursor]?.text ?? '';
        const cells = row.split('|').map(s => s.trim());
        assert.ok(cells.length === 6 && !cells[0] && !cells[5], where() + ': expected a four-column row');
        const keeper = keeperFor(id, island).name + (isStation(id, island) ? ' (station)' : '');
        const expected = [id + (linked ? ' **linked**' : ''), keeper, commission(id).title];
        for (const [j, field] of ['record', 'keeper', 'commission'].entries()) {
          assert.equal(cells[j+1], expected[j], `${where()}: ${field} expected "${expected[j]}", found "${cells[j+1]}"`);
        }
        assert.ok(cells[4], where() + ': missing comparison');
        assert.equal(assignment(id, island).id, file.id, where() + ': wrong playable district');
        if (!linked) {
          assert.ok(!homes.has(id), where() + ': duplicate home');
          homes.add(id);
        }
        appearances.push({id, island, linked});
        cursor++;
      }
      scope = file.id;
      expect('**Guardian discovery** — ' + cases[island].clues[i]);
    }
  }
  assert.equal(cursor, lines.length, where() + ': unexpected extra ledger content');
  assert.deepEqual(homes, new Set(allLessons().map(m => m.id)), 'Missing or extra home records');
  for (const {id} of appearances) assert.ok(homes.has(id), id + ': no home record');
  return {districts, appearances, homes:homes.size};
}

export async function auditCampaign(markdown = readFileSync(ledger, 'utf8')) {
  const {districts, appearances, homes} = checkLedger(markdown);
  const totals = {islands:tracks.length, districts, appearances:appearances.length, homes,
    linked:appearances.length - homes, steps:0, graded:0, widgets:0};
  const originals = new Map();
  for (const {id, track} of allLessons()) {
    const {default:lesson} = await import(`../../content/lessons/${track}/${id}.js`);
    assert.equal(lesson.id, id);
    originals.set(id, lesson);
    totals.steps += lesson.steps.length;
    totals.graded += lesson.steps.filter(s => GRADED.has(s.kind)).length;
    totals.widgets += lesson.steps.filter(s => s.widget).length;
  }
  for (const {id, island, linked} of appearances) {
    const lesson = originals.get(id), local = present(lesson, island);
    const label = island + '/' + id;
    assert.equal(local.id, id, label);
    assert.deepEqual(local.sources, lesson.sources, label);
    assert.equal(local.steps.length, lesson.steps.length, label);
    if (linked) assert.notEqual(local.question, present(lesson).question, label + ': missing local interpretation');
    for (const [i, step] of lesson.steps.entries()) {
      const played = local.steps[i], key = stepKey(step, i);
      assert.equal(stepKey(played, i), key, label);
      for (const field of ['kind','answer','check']) {
        assert.equal(played[field], step[field], `${label} ${key}: changed ${field}`);
      }
      assert.equal(Boolean(played.widget), Boolean(step.widget), label + ' ' + key + ': widget drift');
    }
  }
  assert.deepEqual(totals, {islands:4, districts:25, appearances:151, homes:140, linked:11,
    steps:1932, graded:792, widgets:506});
  return totals;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.table(await auditCampaign());
}
