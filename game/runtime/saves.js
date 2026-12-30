// The static build explicitly selects browser storage. A failed disk request
// must never silently start a second, empty save in the local app.
import * as browser from './browser-storage.js';

export const browserSaves = globalThis.document?.documentElement?.dataset?.storage === 'browser';

function slotNumber(slot) {
  if (!/^[123]$/.test(String(slot))) throw new Error('Invalid voyage slot');
  return Number(slot);
}
const url = slot => slot === 1 ? '/api/progress' : '/api/progress?slot=' + slot;

export async function listVoyages() {
  if (browserSaves) return browser.listSlots();
  const response = await fetch('/api/voyages', {cache:'no-store'});
  if (!response.ok) throw new Error('Register unavailable');
  return response.json();
}

export async function readVoyage(slot) {
  const n = slotNumber(slot);
  if (browserSaves) return browser.readSlot(n);
  const response = await fetch(url(n));
  if (response.ok === false) throw new Error('Load failed');
  return response.json();
}

export function writeVoyage(slot, snapshot, base, {replacing = false, leaving = false} = {}) {
  const n = slotNumber(slot);
  // Freeze nested references before the first await, including a queued IDB write.
  const body = JSON.stringify(snapshot);
  if (browserSaves) return browser.writeSlot(n, JSON.parse(body), base, {replacing, leaving});
  const headers = {'Content-Type':'application/json', 'X-Save-Base':base};
  if (replacing) headers['X-New-Voyage'] = 'yes';
  return fetch(url(n), {method:'PUT', headers, body,
    keepalive: leaving && new Blob([body]).size < 64000, signal:AbortSignal.timeout(10000)});
}

export function saveFlag(entry) {
  if (browserSaves) return browser.storeFlag(entry);
  return fetch('/api/flag', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(entry)});
}
