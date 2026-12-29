import fs from 'node:fs';

const record=value=>!!value && typeof value==='object' && !Array.isArray(value);
const optionalRecords=(obj,keys)=>keys.every(k=>!(k in obj)||record(obj[k]));

// A readable JSON document can still be an unusable voyage. Reject it before
// rotating backups, including files produced by a newer incompatible release.
export function validSnapshot(data){
  if(!record(data))return false;
  if(data.version===undefined ? !record(data.lessons) : ![1,2].includes(data.version))return false;
  if(!optionalRecords(data,['lessons','days','review','misconceptions','calibration','checkpoints','cases']))return false;
  if(['lessons','review'].some(k=>Object.values(data[k]||{}).some(v=>!record(v))))return false;
  if(data.game!=null && (!record(data.game) || !optionalRecords(data.game,['gacha','battle','memories','quests','journal','trials'])))return false;
  const {gacha,memories}=data.game||{};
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

