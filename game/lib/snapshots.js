import { PASS } from './gates.js';
import { byId, RARITIES } from './companions.js';
import { GACHA } from './gacha.js';

const record=value=>!!value && typeof value==='object' && !Array.isArray(value);
const optionalRecords=(obj,keys)=>keys.every(k=>!(k in obj)||record(obj[k]));
const identifiers = list => Array.isArray(list) && list.every(k => typeof k === 'string' && k.length) &&
  new Set(list).size === list.length;
const validMarks = run => record(run) && record(run.results) && record(run.attempts) &&
  Object.values(run.results).every(r => record(r) && (r.misconceptions === undefined || Array.isArray(r.misconceptions))) &&
  Object.values(run.attempts).every(a => record(a) && ['missed','asked'].every(k => !(k in a) || Array.isArray(a[k])));

function validCommission(run) {
  if (!validMarks(run) || !identifiers(run.keys) || !identifiers(run.skipped) || !identifiers(run.required)) return false;
  const keys = new Set(run.keys);
  return run.skipped.every(k => keys.has(k)) &&
    run.required.every(k => keys.has(k) && !run.skipped.includes(k));
}

function validAssessment(run) {
  // Older interrupted checkpoints kept the marks but did not store their draw.
  return validMarks(run) && (!('keys' in run) || (identifiers(run.keys) && run.keys.length > 0 &&
    run.keys.every(k => k.indexOf('#') > 0 && !k.endsWith('#'))));
}

function validFinal(score) {
  return record(score) && Number.isSafeInteger(score.right) && Number.isSafeInteger(score.total) &&
    score.total > 0 && score.right <= score.total && score.right / score.total >= PASS;
}

// Older voyages may omit the summon counters. A missing copy count or a
// nonnumeric usage count, however, makes the daily hint limit unusable.
function validGacha(g) {
  const count = n => Number.isSafeInteger(n) && n >= 0;
  if (!['ink','earned','pulls','sinceLegendary'].every(k => !(k in g) || count(g[k]))) return false;
  if ('starter' in g && typeof g.starter !== 'boolean') return false;
  if ('protection' in g && (!record(g.protection) || !Object.entries(g.protection).every(
    ([rarity, active]) => Object.hasOwn(RARITIES, rarity) && typeof active === 'boolean'))) return false;
  const { owned = {}, party = [], charges } = g;
  if (!record(owned) || !Object.entries(owned).every(([id, copies]) =>
    byId(id) && record(copies) && count(copies.n) && copies.n > 0)) return false;
  if (!identifiers(party) || party.length > GACHA.party || !party.every(id => Object.hasOwn(owned, id))) return false;
  return charges === undefined || (record(charges) && typeof charges.date === 'string' &&
    record(charges.used) && Object.entries(charges.used).every(([id, used]) => Object.hasOwn(owned, id) && count(used)));
}

// A readable JSON document can still be an unusable voyage. Reject it before
// rotating backups, including files produced by a newer incompatible release.
export function validSnapshot(data){
  if(!record(data))return false;
  if(data.version===undefined ? !record(data.lessons) : ![1,2].includes(data.version))return false;
  if(!optionalRecords(data,['lessons','days','review','misconceptions','calibration','checkpoints','cases']))return false;
  if(['lessons','review'].some(k=>Object.values(data[k]||{}).some(v=>!record(v))))return false;
  if ('reviewMigration' in data && !identifiers(data.reviewMigration)) return false;
  if (Object.values(data.lessons || {}).some(l => l.run != null && !validCommission(l.run))) return false;
  if (Object.values(data.checkpoints || {}).some(c => !record(c) ||
      ('best' in c && (!Number.isFinite(c.best) || c.best < 0 || c.best > 1)))) return false;
  if(data.game!=null && (!record(data.game) || !optionalRecords(data.game,['gacha','battle','memories','quests','journal','trials','assessments','finals'])))return false;
  const {gacha,memories,journal,assessments,finals,quests,trials}=data.game||{};
  if (!Object.values(trials || {}).every(bank => record(bank) &&
      Object.values(bank).every(p => record(p) && Array.isArray(p.days) &&
        p.days.every(day => typeof day === 'string') &&
        Number.isSafeInteger(p.n) && Number.isSafeInteger(p.right) &&
        p.right >= 0 && p.right <= p.n))) return false;
  if (journal && (!optionalRecords(journal,['seen','found','field']) ||
      !Object.values(journal.seen || {}).every(Array.isArray))) return false;
  if (!Object.values(assessments || {}).every(validAssessment) ||
      !Object.values(finals || {}).every(validFinal)) return false;
  if (quests?.stories != null && (!record(quests.stories) ||
      !optionalRecords(quests.stories,['done','known','drafts']))) return false;
  if (gacha && !validGacha(gacha)) return false;
  if(memories && (!optionalRecords(memories,['voices']) ||
      Object.values(memories.voices||{}).some(v=>!record(v)||!Array.isArray(v.lines))))return false;
  if(data._save!==undefined && (typeof data._save?.writer!=='string' || !data._save.writer || !Number.isSafeInteger(data._save.seq)))return false;
  return true;
}

// Both storage backends check the version inside the operation that writes it.
export const saveBase = data => data._save ? data._save.writer + '/' + data._save.seq : 'initial';

export function saveAction(prior, snapshot, base) {
  const current = prior._save, next = snapshot._save;
  if (!next?.writer || !Number.isSafeInteger(next.seq)) return 'conflict';
  if (current?.writer === next.writer) return next.seq <= current.seq ? 'ignore' : 'write';
  return base === saveBase(prior) ? 'write' : 'conflict';
}

export function describeVoyage(slot, data, {time, backup}) {
  if (!time) return {slot, empty:true};
  const g = data.game;
  return {slot, time, backup, traveller:g?.traveller, island:g?.world?.island,
    location:g?.world?.location, investigation:g?.world?.investigation,
    lessons:Object.values(data.lessons || {}).filter(l => l?.done).length,
    documents:Object.values(g?.battle?.foes || {}).filter(f => f?.monster >= 4).length,
    base:saveBase(data)};
}
