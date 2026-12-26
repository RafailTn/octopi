#!/usr/bin/env node

// Octopi local server: serves the course on one loopback port, keeps progress
// on disk, and pushes the Omarchy palette to the page when the theme changes.
// Zero dependencies. Shape follows Omarchy's Game Vibes server.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOME = process.env.HOME;
const STATE_HOME = process.env.XDG_STATE_HOME || path.join(HOME, '.local', 'state');
const STATE_DIR = process.env.OCTOPI_STATE_DIR || path.join(STATE_HOME, 'octopi');
const PROGRESS_FILE = path.join(STATE_DIR, 'progress.json');
const FLAGS_FILE = path.join(STATE_DIR, 'flags.json');
const RUNTIME_DIR = process.env.XDG_RUNTIME_DIR || path.join(STATE_HOME, 'octopi', 'run');
const RUNTIME_FILE = path.join(RUNTIME_DIR, 'octopi.json');
const THEME_CURRENT_DIR = path.join(STATE_HOME, 'omarchy', 'current');
const PREFERRED_PORT = 47411;
const PREFIX = '/octopi';
const STATIC_DIRS = new Set(['app', 'engine', 'content', 'vendor', 'assets']);
const MAX_BODY = 4 * 1024 * 1024;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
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

// The app used to be called Statpath. Copy its progress across once; the old
// files are left where they were.
if (!process.env.OCTOPI_STATE_DIR) {
  const OLD_DIR = path.join(STATE_HOME, 'statpath');
  for (const name of ['progress.json', 'progress.json.bak', 'flags.json']) {
    const from = path.join(OLD_DIR, name), to = path.join(STATE_DIR, name);
    try { if (fs.existsSync(from) && !fs.existsSync(to)) fs.copyFileSync(from, to); } catch {}
  }
}

// ---- palette ---------------------------------------------------------------
const FALLBACK_PALETTE = {
  mode: 'dark', background: '#2b2a26', dark_background: '#1e1d1a', darker_background: '#161512',
  lighter_background: '#3a3832', selection: '#4e4b42', foreground: '#dad4bb',
  bright_foreground: '#ece7d2', dark_foreground: '#8f8a78', accent: '#cd664d',
  muted: '#7f7a69', red: '#cd664d', green: '#a3ab78', yellow: '#d2b56a',
  blue: '#8f9fb0', magenta: '#b0889a', cyan: '#8fb0a3', orange: '#d08a55',
};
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

function armIdleExit(delayMs) {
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

// ---- disk helpers ----------------------------------------------------------
function writeAtomic(file, text) {
  const tmp = `${file}.${process.pid}.${crypto.randomBytes(6).toString('hex')}`;
  fs.writeFileSync(tmp, text, { flag: 'wx', mode: 0o600 });
  fs.renameSync(tmp, file);
}

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}

function readProgress() {
  const main = readJson(PROGRESS_FILE, null);
  if (main && typeof main === 'object') return main;
  const bak = readJson(PROGRESS_FILE + '.bak', null);
  return bak && typeof bak === 'object' ? bak : {};
}

function saveProgress(obj) {
  try { if (fs.existsSync(PROGRESS_FILE)) fs.copyFileSync(PROGRESS_FILE, PROGRESS_FILE + '.bak'); } catch {}
  writeAtomic(PROGRESS_FILE, JSON.stringify(obj));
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
  let url;
  try { url = new URL(req.url, origin); } catch { return send(res, 400, 'Bad request'); }
  const p = decodeURIComponent(url.pathname);

  try {
    if (p === '/api/palette' && req.method === 'GET') return sendJson(res, 200, readPalette());

    if (p === '/api/progress') {
      if (req.method === 'GET') return sendJson(res, 200, readProgress());
      if (req.method === 'PUT') {
        if (mutationBlocked(req)) return send(res, 403, 'Forbidden');
        const obj = JSON.parse(await readBody(req));
        if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return send(res, 400, 'Bad progress');
        saveProgress(obj);
        return sendJson(res, 200, { ok: true });
      }
    }

    if (p === '/api/flag' && req.method === 'POST') {
      if (mutationBlocked(req)) return send(res, 403, 'Forbidden');
      const obj = JSON.parse(await readBody(req));
      const flags = readJson(FLAGS_FILE, []);
      flags.push({
        at: new Date().toISOString(),
        lesson: String(obj.lesson || '').slice(0, 80),
        step: Number(obj.step) || 0,
        note: String(obj.note || '').slice(0, 2000),
      });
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
        if (sseClients.size === 0) armIdleExit(4000);
      });
      return;
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed');

    if (p === '/' ) return send(res, 302, '', { Location: PREFIX });
    if (p === PREFIX || p === PREFIX + '/') {
      const html = fs.readFileSync(path.join(ROOT, 'app', 'index.html'));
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
    if (!real.startsWith(ROOT + path.sep) || !fs.statSync(real).isFile()) return send(res, 404, 'Not found');
    res.writeHead(200, { ...BASE_HEADERS, 'Content-Type': mime });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(real).pipe(res);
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

const url = `${origin}${PREFIX}`;
const readyLine = JSON.stringify({ url, origin, port, pid: process.pid }) + '\n';
if (readyFile === '-' || readyFile === '/dev/stdout') process.stdout.write(readyLine);
else if (readyFile) { try { fs.writeFileSync(readyFile, readyLine); } catch {} }
