// The map of the island, opened over the world (M). It is filled in room by
// room as each is first walked into: a room not yet visited shows only as
// hatched paper with its outline, so there is something to be curious about.
// A click on a place in a visited, open room walks the traveller straight
// there, the same as the list of places under the map.

import { h, clear, button } from '../../app/runtime/dom.js';
import { TILE } from './worldgen.js';

// o: { map, island, seen (Set of room keys), at, col, label, lockedUnit, places, next, travel, close }
export function openMap(host, o) {
  const { map, col } = o;
  // the host is still hidden when this runs, so measure the frame it sits in
  const frame = host.parentElement?.getBoundingClientRect() || { width: window.innerWidth, height: window.innerHeight };
  const maxW = Math.max(240, Math.min(frame.width - 60, 1000)), maxH = Math.max(200, frame.height - 150);
  const k = Math.max(2, Math.floor(Math.min(maxW / map.width, maxH / map.height) * 2) / 2);
  const W = map.width * k, H = map.height * k, dpr = Math.min(2, window.devicePixelRatio || 1);
  const canvas = h('canvas', { class: 'world-map-canvas', role: 'img', 'aria-label': `Map of ${o.island}. Rooms you have not visited are blank. The list of places under the island does the same as clicking here.` });
  canvas.width = W * dpr; canvas.height = H * dpr; canvas.style.width = `${W}px`; canvas.style.height = `${H}px`;
  const g = canvas.getContext('2d');
  g.scale(dpr, dpr);
  const FILL = { [TILE.WATER]: col.water, [TILE.SAND]: col.sand, [TILE.GRASS]: col.grass, [TILE.PATH]: col.pathEdge, [TILE.ROCK]: col.rock, [TILE.TREE]: col.canopyDark, [TILE.REED]: col.grassDot, [TILE.PLANK]: col.plank, [TILE.SHALLOW]: col.shallow, [TILE.FLOOR]: col.floorLight, [TILE.FLOWER]: col.grass };
  const seenRoom = r => r && o.seen.has(r.key);
  const roomOf = (x, y) => (map.region[y][x] >= 0 ? map.rooms[map.region[y][x]] : null);
  g.fillStyle = col.water; g.fillRect(0, 0, W, H);
  for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) {
    const t = map.tiles[y][x];
    if (t === TILE.WATER) continue;
    const r = roomOf(x, y);
    // a bridge between rooms shows once either end has been visited
    g.fillStyle = seenRoom(r) || (t === TILE.PLANK && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seenRoom(roomOf(Math.min(map.width - 1, Math.max(0, x + dx * 6)), Math.min(map.height - 1, Math.max(0, y + dy * 6)))))) ? FILL[t] || col.grass : col.well;
    g.fillRect(x * k, y * k, k, k);
  }
  // rooms not yet visited: hatched, with a question mark
  g.strokeStyle = col.ink; g.lineWidth = 1;
  for (const r of map.rooms) {
    if (seenRoom(r)) continue;
    const { x0, y0, x1, y1 } = r.land;
    g.save(); g.beginPath(); g.rect(x0 * k, y0 * k, (x1 - x0 + 1) * k, (y1 - y0 + 1) * k); g.clip();
    g.globalAlpha = 0.35; g.beginPath();
    for (let q = -H; q < W + H; q += 7) { g.moveTo(q, 0); g.lineTo(q - H, H); }
    g.stroke(); g.restore();
    g.fillStyle = col.soft; g.font = `700 ${Math.max(12, k * 4)}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('?', ((x0 + x1 + 1) / 2) * k, ((y0 + y1 + 1) / 2) * k);
  }
  // names of visited rooms, and their places
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const open = r => seenRoom(r) && !(r.unit >= 0 && o.lockedUnit(r.unit));
  const shown = o.places.filter(p => seenRoom(roomOf(p.x, p.y)));
  for (const p of shown) {
    const cx = (p.x + 0.5) * k, cy = (p.y + 0.5) * k, s = Math.max(2.5, k * 0.9);
    g.strokeStyle = col.inkDark; g.lineWidth = 1;
    g.fillStyle = p.kind === 'resident' ? '#ffd4ad' : p.kind === 'keeper' ? col.s3 : p.kind === 'guardian' ? col.accent : p.kind === 'landmark' ? col.strong : p.kind === 'site' || p.kind === 'find' ? col.noteMark : col.s5;
    g.beginPath();
    if (p.kind === 'scout') {
      g.font='bold '+Math.max(13,k*3)+'px system-ui';
      g.fillStyle=col.accent;
      g.fillText('!',cx,cy+s);
      continue;
    }
    if (p.kind === 'monster') {
      g.fillStyle=col.accent;
      for(let i=0;i<10;i++) {
        const a=i*Math.PI/5, radius=s*(i%2 ? .9 : 2);
        g.lineTo(cx+Math.sin(a)*radius,cy-Math.cos(a)*radius);
      }
      g.closePath();
    }
    else if (p.kind === 'resident') { for (const dx of [-1,0,1]) g.rect(cx+dx*s-.28*s,cy-.28*s,.56*s,.56*s); }
    else if (p.kind === 'guardian') { g.moveTo(cx, cy - s * 1.3); g.lineTo(cx + s * 1.1, cy); g.lineTo(cx, cy + s * 1.3); g.lineTo(cx - s * 1.1, cy); g.closePath(); }
    else if (p.kind === 'landmark') g.rect(cx - s * 0.8, cy - s * 0.8, s * 1.6, s * 1.6);
    else g.arc(cx, cy, s, 0, Math.PI * 2);
    g.fill(); g.stroke();
  }
  for (const r of map.rooms) {
    if (!seenRoom(r)) continue;
    if (r.territory===o.active) {
      const {x0,y0,x1,y1}=r.land;
      g.save();
      g.lineWidth=2; g.strokeStyle=col.accent; g.setLineDash([5,4]);
      g.strokeRect(x0*k,y0*k,(x1-x0+1)*k,(y1-y0+1)*k);
      g.restore();
    }
    g.font = `600 ${Math.max(10, Math.min(13, k * 3.2))}px system-ui, sans-serif`;
    const tx = ((r.land.x0 + r.land.x1 + 1) / 2) * k, ty = (r.land.y0 + 1) * k + 9, name = r.title.replace(/\s*\(.*\)$/, '');
    // a name wider than its room is broken over lines, then cut short
    const room = (r.land.x1 - r.land.x0 + 1) * k - 6, lines = [''];
    for (const w of name.split(' ')) { const t = lines.at(-1) ? `${lines.at(-1)} ${w}` : w; if (g.measureText(t).width <= room || !lines.at(-1)) lines[lines.length - 1] = t; else lines.push(w); }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.slice(0, 3).forEach((line, i) => {
      while (line.length > 3 && g.measureText(line).width > room) line = `${line.slice(0, -2)}…`;
      g.lineWidth = 3; g.strokeStyle = col.bg; g.strokeText(line, tx, ty + i * 14);
      g.fillStyle = col.strong; g.fillText(line, tx, ty + i * 14);
    });
  }
  if (o.next) { const cx = (o.next.x + 0.5) * k, cy = (o.next.y + 0.5) * k; g.strokeStyle = col.accent; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, Math.max(6, k * 2.2), 0, Math.PI * 2); g.stroke(); }
  // you
  g.fillStyle = col.mascot; g.strokeStyle = col.strong; g.lineWidth = 2;
  g.beginPath(); g.arc((o.at.x + 0.5) * k, (o.at.y + 0.5) * k, Math.max(4, k * 1.4), 0, Math.PI * 2); g.fill(); g.stroke();

  const note = h('p', { class: 'world-map-note', 'aria-live': 'polite' }, 'Click a place you have visited to go there.');
  const nearest = e => {
    const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / k, y = (e.clientY - r.top) / k;
    let best = null, bd = 3.2;
    for (const p of shown) { const d = Math.hypot(p.x + 0.5 - x, p.y + 0.5 - y); if (d < bd) { best = p; bd = d; } }
    return best;
  };
  canvas.addEventListener('pointermove', e => { const p = nearest(e); canvas.style.cursor = p && open(roomOf(p.x, p.y)) ? 'pointer' : 'default'; note.textContent = p ? `${o.label(p)}${open(roomOf(p.x, p.y)) ? '' : ' · behind a closed gate'}` : 'Click a place you have visited to go there.'; });
  canvas.addEventListener('click', e => { const p = nearest(e); if (p && open(roomOf(p.x, p.y))) o.travel(p); });
  const closeBtn = button('Close', o.close, 'ghost small');
  closeBtn.dataset.close = '1';
  clear(host).append(h('div', { class: 'world-map', role: 'dialog', 'aria-label': `Map of ${o.island}` },
    h('div', { class: 'world-map-head' }, h('h2', {}, o.island), h('span', { class: 'muted small' }, '┄ territory   ● you   ○ keeper   ◆ guardian   ! field keeper   ★ boss   ■ landmark   ··· talk'), closeBtn),
    canvas, note));
  host.hidden = false;
  closeBtn.focus();
}
