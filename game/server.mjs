#!/usr/bin/env node

// Octopi game server: the standalone game, on its own loopback port, with its
// own progress file (~/.local/state/octopi-game), so it never touches the
// app's. Adapted from server/server.mjs, which it does not use or change: the
// page is game/index.html at /octopi-game, and the shared lessons, engine and
// widgets are served from the repository under /octopi/ as for the app.
// Zero dependencies.

import http from 'node:http';
import { FALLBACK_PALETTE } from './lib/palette.js';
import { describeVoyage } from './lib/snapshots.js';
import { lessonNote } from './lib/flags.js';
import { pipeline } from 'node:stream';
import {readProgress,saveProgress,validSnapshot} from './storage.mjs';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOME = process.env.HOME;
const STATE_HOME = process.env.XDG_STATE_HOME || path.join(HOME, '.local', 'state');
const STATE_DIR = process.env.OCTOPI_GAME_STATE_DIR || path.join(STATE_HOME, 'octopi-game');
const PROGRESS_FILE = path.join(STATE_DIR, 'progress.json');
const FLAGS_FILE = path.join(STATE_DIR, 'flags.json');
const RUNTIME_DIR = process.env.XDG_RUNTIME_DIR || path.join(STATE_HOME, 'octopi-game', 'run');
const RUNTIME_FILE = path.join(RUNTIME_DIR, 'octopi-game.json');
const THEME_CURRENT_DIR = path.join(STATE_HOME, 'omarchy', 'current');
const PREFERRED_PORT = 47412;
const PREFIX = '/octopi';        // shared files
const PAGE = '/octopi-game';     // the game's page
const STATIC_DIRS = new Set(['app', 'engine', 'content', 'vendor', 'assets', 'game']);
const MAX_BODY = 4 * 1024 * 1024;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
  '.py': 'text/plain; charset=utf-8',
  '.r': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

let readyFile = '';
let noIdleExit = false;
let portArg = null;
let writeRuntime = true;
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (a === '--ready-file' && process.argv[i + 1]) readyFile = process.argv[++i];
  else if (a === '--no-idle-exit') noIdleExit = true;
  else if (a === '--port' && process.argv[i + 1]) portArg = Number(process.argv[++i]);
  else if (a === '--no-runtime-file') writeRuntime = false;
}

fs.mkdirSync(STATE_DIR, { recursive: true, mode: 0o700 });
fs.mkdirSync(RUNTIME_DIR, { recursive: true, mode: 0o700 });

// ---- palette ---------------------------------------------------------------
const HEX = /^#[0-9a-fA-F]{6}$/;

function readPalette() {
  const palette = { ...FALLBACK_PALETTE };
  try {
    const out = execFileSync('omarchy-theme-color', ['--all'], { timeout: 3000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    for (const line of out.split('\n')) {
      const [key, value] = line.split('\t');
      if (!key || !value) continue;
      const k = key.trim(), v = value.trim();
      if (HEX.test(v) || k === 'mode') palette[k] = v;
    }
  } catch {}
  if (!palette.mode || !/^(dark|light)$/.test(palette.mode)) palette.mode = luminance(palette.background) < 0.5 ? 'dark' : 'light';
  return palette;
}

function luminance(hex) {
  const n = parseInt(hex.slice(1), 16);
  return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
}

// ---- SSE -------------------------------------------------------------------
const sseClients = new Set();
let idleTimer = null;
let shuttingDown = false;

function broadcast(msg) {
  const line = `data: ${JSON.stringify(msg)}\n\n`;
  for (const res of sseClients) { try { res.write(line); } catch {} }
}

function watchTheme() {
  let debounce = null;
  let watcher = null;
  const arm = () => {
    try { watcher?.close(); } catch {}
    if (!fs.existsSync(THEME_CURRENT_DIR)) return;
    try {
      watcher = fs.watch(THEME_CURRENT_DIR, { persistent: false }, () => {
        clearTimeout(debounce);
        debounce = setTimeout(() => {
          broadcast({ type: 'palette', palette: readPalette() });
          arm();
        }, 200);
      });
      watcher.on('error', () => {});
    } catch {}
  };
  arm();
}

// A suspended browser can lose its theme stream while the game is still
// open. Allow time for EventSource to reconnect and count saves as activity.
function armIdleExit(delayMs = 60000) {
  if (noIdleExit) return;
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { if (sseClients.size === 0) shutdown(); }, delayMs);
}

function cleanupRuntimeFile() {
  try {
    if (JSON.parse(fs.readFileSync(RUNTIME_FILE, 'utf8')).pid === process.pid) fs.unlinkSync(RUNTIME_FILE);
  } catch {}
}

function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  if (writeRuntime) cleanupRuntimeFile();
  for (const res of sseClients) { try { res.end(); } catch {} }
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 500).unref();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
// The native window holds the write end of this pipe. EOF also covers a crash
// of the parent, so the private server cannot outlive its desktop session.
if (process.argv.includes('--exit-on-stdin-end')) {
  process.stdin.on('end', shutdown);
  process.stdin.resume();
}

// ---- disk helpers ----------------------------------------------------------
function writeAtomic(file, text) {
  const tmp = `${file}.${process.pid}.${crypto.randomBytes(6).toString('hex')}`;
  fs.writeFileSync(tmp, text, { flag: 'wx', mode: 0o600 });
  fs.renameSync(tmp, file);
}

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', c => {
      size += c.length;
      if (size > MAX_BODY) { reject(new Error('too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

// ---- http ------------------------------------------------------------------
let host = '';
let origin = '';

const BASE_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
};
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; worker-src 'self';";

function send(res, status, body, headers = {}) {
  res.writeHead(status, { ...BASE_HEADERS, ...headers });
  res.end(body);
}
function sendJson(res, status, obj) {
  send(res, status, JSON.stringify(obj), { 'Content-Type': MIME['.json'] });
}

function mutationBlocked(req) {
  const site = req.headers['sec-fetch-site'];
  if (site && site !== 'same-origin' && site !== 'none') return true;
  const o = req.headers.origin;
  if (o && o !== origin) return true;
  return false;
}

const server = http.createServer(async (req, res) => {
  if (req.headers.host !== host) return send(res, 403, 'Forbidden', { 'Content-Type': 'text/plain' });
  let url, p;
  try {
    url = new URL(req.url, origin);
    p = decodeURIComponent(url.pathname);
  } catch { return send(res, 400, 'Bad request'); }

  try {
    if (p === '/api/palette' && req.method === 'GET') return sendJson(res, 200, readPalette());

    const files = [PROGRESS_FILE, ...[2,3].map(n=>path.join(STATE_DIR, `progress-${n}.json`))];
    if (p === '/api/voyages' && req.method === 'GET') {
      return sendJson(res, 200, files.map((file,i)=>{
        const slot = i+1, meta = {slot};
        try {
          const data = readProgress(file, meta);
          return describeVoyage(slot, data, meta);
        } catch { return {slot, unreadable:true}; }
      }));
    }
    if (p === '/api/progress') {
      const slot = url.searchParams.get('slot') ?? '1';
      if (!/^[123]$/.test(slot)) return sendJson(res,400,{error:'Invalid slot'});
      const file = files[Number(slot)-1];
      if (!sseClients.size) armIdleExit();
      if (req.method === 'GET') return sendJson(res, 200, readProgress(file));
      if (req.method === 'PUT') {
        if (mutationBlocked(req)) return send(res, 403, 'Forbidden');
        const obj = JSON.parse(await readBody(req));
        if (!validSnapshot(obj)) return send(res, 400, 'Bad progress');
        if (!saveProgress(file, obj, req.headers['x-save-base'], writeAtomic, req.headers['x-new-voyage']==='yes')) return send(res, 409, 'Progress changed');
        return sendJson(res, 200, { ok: true });
      }
    }

    if (p === '/api/flag' && req.method === 'POST') {
      if (mutationBlocked(req)) return send(res, 403, 'Forbidden');
      const obj = JSON.parse(await readBody(req));
      const flags = readJson(FLAGS_FILE, []);
      flags.push(lessonNote(obj));
      writeAtomic(FLAGS_FILE, JSON.stringify(flags, null, 1));
      return sendJson(res, 200, { ok: true });
    }

    if (p === '/api/events' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
      res.write(': connected\n\n');
      sseClients.add(res);
      clearTimeout(idleTimer);
      req.on('close', () => {
        sseClients.delete(res);
        if (sseClients.size === 0) armIdleExit();
      });
      return;
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed');

    if (p === '/' || p === PREFIX || p === PREFIX + '/') return send(res, 302, '', { Location: PAGE });
    if (p === PAGE || p === PAGE + '/') {
      const html = fs.readFileSync(path.join(ROOT, 'game', 'index.html'));
      return send(res, 200, html, { 'Content-Type': MIME['.html'], 'Content-Security-Policy': CSP });
    }
    if (!p.startsWith(PREFIX + '/')) return send(res, 404, 'Not found');

    const rel = p.slice(PREFIX.length + 1);
    const top = rel.split('/')[0];
    if (!STATIC_DIRS.has(top)) return send(res, 404, 'Not found');
    const target = path.resolve(ROOT, rel);
    if (!target.startsWith(ROOT + path.sep)) return send(res, 403, 'Forbidden');
    const mime = MIME[path.extname(target).toLowerCase()];
    if (!mime) return send(res, 403, 'Forbidden');
    let real;
    try { real = fs.realpathSync(target); } catch { return send(res, 404, 'Not found'); }
    if (!real.startsWith(ROOT + path.sep)) return send(res, 404, 'Not found');
    const stat = fs.statSync(real);
    if (!stat.isFile()) return send(res, 404, 'Not found');
    const headers = { ...BASE_HEADERS, 'Content-Type': mime, 'Content-Length': stat.size };
    let range;
    if (mime === 'video/mp4' || mime === 'audio/mpeg') {
      // Some media players request the header and the rest of the file separately.
      headers['Accept-Ranges'] = 'bytes';
      const match = req.method === 'GET' && /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
      if (match && (match[1] || match[2])) {
        const start = match[1] ? Number(match[1]) : Math.max(0, stat.size - Number(match[2]));
        const end = match[1] && match[2] ? Math.min(Number(match[2]), stat.size - 1) : stat.size - 1;
        if (start > end) return send(res, 416, '', { 'Content-Range': `bytes */${stat.size}` });
        range = { start, end };
        headers['Content-Length'] = end - start + 1;
        headers['Content-Range'] = `bytes ${start}-${end}/${stat.size}`;
      }
    }
    res.writeHead(range ? 206 : 200, headers);
    if (req.method === 'HEAD') return res.end();
    // The file can disappear after stat or the browser can leave mid-load.
    // pipeline closes both ends on failure. Headers are already committed.
    pipeline(fs.createReadStream(real, range), res, () => {});
  } catch (err) {
    send(res, 500, 'Server error');
  }
});

await new Promise((resolve, reject) => {
  const wanted = Number.isInteger(portArg) ? portArg : PREFERRED_PORT;
  const onErr = err => {
    if (err.code === 'EADDRINUSE' && wanted !== 0) server.listen(0, '127.0.0.1', resolve);
    else reject(err);
  };
  server.once('error', onErr);
  server.listen(wanted, '127.0.0.1', () => { server.off('error', onErr); resolve(); });
});

const port = server.address().port;
host = `127.0.0.1:${port}`;
origin = `http://${host}`;
armIdleExit(30000);
watchTheme();

if (writeRuntime) writeAtomic(RUNTIME_FILE, JSON.stringify({ pid: process.pid, port }));

const url = `${origin}${PAGE}`;
const readyLine = JSON.stringify({ url, origin, port, pid: process.pid }) + '\n';
if (readyFile === '-' || readyFile === '/dev/stdout') process.stdout.write(readyLine);
else if (readyFile) { try { fs.writeFileSync(readyFile, readyLine); } catch {} }
