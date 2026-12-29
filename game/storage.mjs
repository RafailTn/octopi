import fs from 'node:fs';
import { PASS } from './lib/gates.js';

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
  if(gacha && (!optionalRecords(gacha,['owned']) || ('party' in gacha && !Array.isArray(gacha.party))))return false;
  if(memories && (!optionalRecords(memories,['voices']) ||
      Object.values(memories.voices||{}).some(v=>!record(v)||!Array.isArray(v.lines))))return false;
  if(data._save!==undefined && (typeof data._save?.writer!=='string' || !data._save.writer || !Number.isSafeInteger(data._save.seq)))return false;
  return true;
}

export function readProgress(pathname, metadata = {}) {
  let found = false;
  for (const file of [pathname, pathname + '.bak']) {
    let text;
    try { text = fs.readFileSync(file, 'utf8'); }
    catch (err) { if (err.code === 'ENOENT') continue; throw err; }
    found = true;
    try {
      const data = JSON.parse(text);
      if (validSnapshot(data)) {
        metadata.backup = file !== pathname;
        metadata.time = fs.statSync(file).mtimeMs;
        return data;
      }
    } catch { /* try the previous snapshot */ }
  }
  if (found) throw new Error('No readable game save');
  return {};
}

// A new window may only replace the snapshot it opened. Within a window,
// sequence numbers keep a late request from undoing a newer one.
export function saveProgress(file, obj, base, writeAtomic, replacing=false) {
  if(!validSnapshot(obj))return false;
  const prior = readProgress(file);
  const current = prior._save;
  const next = obj._save;
  if (!next?.writer || !Number.isSafeInteger(next.seq)) return false;
  if (current?.writer === next.writer) {
    if (next.seq <= current.seq) return true;
  } else if (base !== (current ? current.writer + '/' + current.seq : 'initial')) return false;
  if(replacing && Object.keys(prior).length)writeAtomic(file+'.previous',JSON.stringify(prior));
  // Back up the validated snapshot, even when it came from the backup itself.
  if (Object.keys(prior).length) writeAtomic(file + '.bak', JSON.stringify(prior));
  writeAtomic(file, JSON.stringify(obj));
  return true;
}

