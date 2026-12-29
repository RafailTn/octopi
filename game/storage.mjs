import fs from 'node:fs';
import { validSnapshot, saveAction } from './lib/snapshots.js';
export { validSnapshot };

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
  const action = saveAction(prior, obj, base);
  if (action !== 'write') return action === 'ignore';
  if(replacing && Object.keys(prior).length)writeAtomic(file+'.previous',JSON.stringify(prior));
  // Back up the validated snapshot, even when it came from the backup itself.
  if (Object.keys(prior).length) writeAtomic(file + '.bak', JSON.stringify(prior));
  writeAtomic(file, JSON.stringify(obj));
  return true;
}

