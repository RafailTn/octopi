#!/usr/bin/env node
// Build from the same entry point as the desktop game. No local server, home
// directory, original art, development tools or save files belong in the site.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { allLessons } from '../../content/course.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const out = path.join(root, 'dist');
const marker = '<html lang="en" data-storage="browser">';
const entry = fs.readFileSync(path.join(root, 'game/index.html'), 'utf8')
  .replace('<html lang="en">', marker);
if (!entry.includes(marker)) throw new Error('Missing browser storage marker');

const available = new Set(JSON.parse(fs.readFileSync(path.join(root, 'content/available.json'))));
for (const {id, track} of allLessons()) {
  if (!available.has(id) || !fs.existsSync(path.join(root, 'content/lessons', track, id + '.js'))) {
    throw new Error('Missing commission: ' + id);
  }
}

// Only replace the generated game tree. Review exports can also live in dist.
if (fs.lstatSync(out, {throwIfNoEntry:false})?.isSymbolicLink()) throw new Error('dist must be a real directory');
const index = path.join(out, 'index.html');
const site = path.join(out, 'octopi');
const previous = fs.lstatSync(index, {throwIfNoEntry:false});
if (previous || fs.lstatSync(site, {throwIfNoEntry:false})) {
  if (!previous?.isFile() || !fs.readFileSync(index, 'utf8').includes(marker)) {
    throw new Error('Refusing to overwrite an unrelated dist directory');
  }
  fs.rmSync(site, {recursive:true, force:true});
}

function copy(relative) {
  const src = path.join(root, relative);
  const info = fs.lstatSync(src);
  if (info.isDirectory()) {
    for (const name of fs.readdirSync(src)) if (!name.startsWith('.')) copy(path.join(relative, name));
    return;
  }
  if (!info.isFile() || !/\.(js|mjs|css|json|png|webp|svg|woff2|py|R|mp4|mp3)$/.test(relative)) return;
  const dest = path.join(out, 'octopi', relative);
  fs.mkdirSync(path.dirname(dest), {recursive:true});
  // Keep the desktop server's /octopi/ layout, including absolute URLs
  // used in CSS variables by the canvas and dialogue renderers.
  fs.copyFileSync(src, dest);
}

for (const relative of [
  'assets/icon.svg', 'engine', 'content', 'vendor/katex',
  'app/style.css', 'app/widgets-extra.css', 'app/img', 'app/widgets',
  ...['dom','lessons','md','steps','theme'].map(name => 'app/runtime/' + name + '.js'),
  'game/main.js', 'game/img', 'game/lib', 'game/runtime', 'game/problems', 'game/media/summons',
  'game/media/the-last-ferry.mp4', 'game/media/audio',
  ...fs.readdirSync(path.join(root,'game')).filter(name => name.endsWith('.css')).map(name => 'game/' + name),
]) copy(relative);

fs.writeFileSync(index, entry);
console.log('Built ' + allLessons().length + ' lessons and the game in ' + out);
