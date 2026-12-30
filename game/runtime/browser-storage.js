// One record per slot. The version check, backup rotation and write share one
// readwrite transaction, so two tabs can never both replace the same revision.
import { describeVoyage, saveAction, validSnapshot } from '../lib/snapshots.js';
import { lessonNote } from '../lib/flags.js';

let connection;
function database() {
  if (!connection) {
    connection = new Promise((resolve, reject) => {
      const open = indexedDB.open('octopi-game', 1);
      open.onupgradeneeded = () => {
        open.result.createObjectStore('voyages', { keyPath: 'slot' });
        open.result.createObjectStore('flags', { autoIncrement: true });
      };
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result;
        db.onclose = db.onversionchange = () => { db.close(); connection = null; };
        resolve(db);
      };
    }).catch(error => { connection = null; throw error; });
  }
  return connection;
}

// Resolve only on commit. A successful put can still be rolled back, for
// example if the browser runs out of storage space.
async function transaction(name, mode, request, handle) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(name, mode);
    const store = tx.objectStore(name);
    let result;
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(tx.error || new Error('Storage unavailable'));
    const read = request(store);
    read.onsuccess = () => {
      try { result = handle(read.result, store); }
      catch (error) { tx.abort(); reject(error); }
    };
  });
}

function readable(record) {
  if (!record) return {data:{}};
  if (validSnapshot(record.current?.data)) return {...record.current, backup:false};
  if (validSnapshot(record.backup?.data)) return {...record.backup, backup:true};
  throw new Error('No readable game save');
}

export function listSlots() {
  return transaction('voyages', 'readonly', store => store.getAll(), records =>
    [1,2,3].map(slot => {
      try {
        const entry = readable(records.find(r => r.slot === slot));
        return describeVoyage(slot, entry.data, entry);
      } catch { return {slot, unreadable:true}; }
    }));
}

// Reload can abort IndexedDB transactions started by pagehide. Keep the
// outgoing write in this tab until it commits. Reuse the normal version
// check on recovery so duplicates and intervening edits cannot be applied.
const pendingKey = slot => 'octopi.pending.' + slot;
function forgetPending(slot, value) {
  try {
    if (sessionStorage.getItem(pendingKey(slot)) === value) sessionStorage.removeItem(pendingKey(slot));
  } catch { /* Session storage is optional. */ }
}

export async function readSlot(slot) {
  let value, pending;
  try {
    value = sessionStorage.getItem(pendingKey(slot));
    pending = JSON.parse(value);
  } catch { /* Missing or unreadable recovery data. */ }
  if (pending?.snapshot?._save && validSnapshot(pending.snapshot)) {
    await writeSlot(slot, pending.snapshot, pending.base);
  }
  if (value) forgetPending(slot, value);
  return transaction('voyages', 'readonly', store => store.get(slot), record => readable(record).data);
}

export async function writeSlot(slot, snapshot, base, {replacing = false, leaving = false} = {}) {
  if (!validSnapshot(snapshot)) throw new Error('Invalid save');
  let value;
  if (leaving) {
    value = JSON.stringify({snapshot, base});
    try { sessionStorage.setItem(pendingKey(slot), value); }
    catch { /* Still attempt IndexedDB if the tab has no space. */ }
  }
  const result = await transaction('voyages', 'readwrite', store => store.get(slot), (record, store) => {
    const prior = readable(record);
    const action = saveAction(prior.data, snapshot, base);
    if (action === 'conflict') return {ok:false, status:409};
    if (action === 'write') {
      const backup = record && {data:prior.data, time:prior.time};
      store.put({slot, current:{data:snapshot, time:Date.now()}, backup,
        previous:replacing ? backup : record?.previous});
    }
    return {ok:true};
  });
  if (value) forgetPending(slot, value);
  return result;
}

export function storeFlag(flag) {
  const entry = lessonNote(flag);
  return transaction('flags', 'readwrite', store => store.add(entry), () => true);
}

export function readFlags() {
  return transaction('flags', 'readonly', store => store.getAll(), entries => entries);
}
