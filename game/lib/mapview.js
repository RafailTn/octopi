// The map of the island, opened over the world (M). It is filled in room by
// room as each is first walked into. A pin and the current open door can
// both be shown on the hatching without revealing other unvisited places.
// The map and Places share the same travel action and district gates.

import { h, clear, button } from '../../app/runtime/dom.js';
import { TILE, roomAt } from './worldgen.js';
import { speechBubble } from './interior-art.js';

// The end of the jetty lies outside the harbour's land region.
export const placeRoom = (map, p) => p.kind === 'dock' ? map.rooms[0] : roomAt(map, p.x, p.y);

export function openMap(host, o) {
  const { map, col } = o;
  // the host is still hidden when this runs, so measure the frame it sits in
  const frame = host.parentElement?.getBoundingClientRect() || { width: window.innerWidth, height: window.innerHeight };
  const maxW = Math.max(240, Math.min(frame.width - 60, 1000)), maxH = Math.max(200, frame.height - 150);
  const k = Math.max(2, Math.floor(Math.min(maxW / map.width, maxH / map.height) * 2) / 2);
  const W = map.width * k, H = map.height * k, dpr = Math.min(2, window.devicePixelRatio || 1);
  const canvas = h('canvas', { class: 'world-map-canvas', role: 'img', 'aria-label': `Map of ${o.island}. Unvisited rooms are hatched. Close the map to use Places on this island.` });
  canvas.width = W * dpr; canvas.height = H * dpr; canvas.style.width = `${W}px`; canvas.style.height = 'auto';
  const g = canvas.getContext('2d');
  g.scale(dpr, dpr);
  const FILL = { [TILE.WATER]: col.water, [TILE.SAND]: col.sand, [TILE.GRASS]: col.grass, [TILE.PATH]: col.pathEdge, [TILE.ROCK]: col.rock, [TILE.WALL]: col.rock, [TILE.TREE]: col.canopyDark, [TILE.REED]: col.grassDot, [TILE.PLANK]: col.plank, [TILE.SHALLOW]: col.shallow, [TILE.FLOOR]: col.floorLight, [TILE.FLOWER]: col.grass };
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
  // A named destination is already available through Places, even in an
  // unexplored room. Make its ring usable without revealing the rest.
  const allowed = p => {
    const room = placeRoom(map, p);
    return room && (room.unit < 0 || !o.lockedUnit(room.unit));
  };
  const shown = o.places.filter(p => p === o.entrance || p === o.next || seenRoom(placeRoom(map, p)));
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
    if (p === o.entrance) continue; // Paint the open door over the labels.
    if (p.kind === 'monster' && p.index < o.cleared) {
      g.font = 'bold '+Math.max(13,k*3)+'px system-ui';
      g.fillStyle = col.okMark;
      g.fillText('✓',cx,cy+s);
      continue;
    }
    if (p.kind === 'monster') {
      g.fillStyle=col.soft;
      for(let i=0;i<10;i++) {
        const a=i*Math.PI/5, radius=s*(i%2 ? .9 : 2);
        g.lineTo(cx+Math.sin(a)*radius,cy-Math.cos(a)*radius);
      }
      g.closePath();
    }
    else if (p.kind==='building') {
      g.fillStyle=col.noteMark;
      g.moveTo(cx-1.3*s,cy);g.lineTo(cx,cy-1.4*s);g.lineTo(cx+1.3*s,cy);
      g.lineTo(cx+s,cy+s);g.lineTo(cx-s,cy+s);g.closePath();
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
  // Standing beside a door can cover the entire marker on a small chart.
  // Move the balloon clear of the player and keep the balloon itself tappable.
  const px=(o.at.x+.5)*k, py=(o.at.y+.5)*k, radius=Math.max(4,k*1.4);
  const bubbles=[], scale=Math.min(1,k*.3);
  for(const p of shown)if(o.hasConversation(p) && allowed(p)) {
    const x=(p.x+.5)*k;
    let y=(p.y+.5)*k;
    if(Math.abs(x-px)<radius+8*scale && Math.abs(y-py)<radius+9*scale) {
      y=y<=py ? py-radius-9*scale-1 : py+radius+6*scale+1;
    }
    speechBubble(g,x,y,scale);
    bubbles.push({x,y,p});
  }
  if (o.next) { const cx = (o.next.x + 0.5) * k, cy = (o.next.y + 0.5) * k; g.strokeStyle = col.accent; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, Math.max(6, k * 2.2), 0, Math.PI * 2); g.stroke(); }
  // you
  g.fillStyle = col.mascot; g.strokeStyle = col.strong; g.lineWidth = 2;
  g.beginPath(); g.arc(px,py,radius,0,Math.PI*2); g.fill(); g.stroke();

  // The door has its own symbol even if a different lead is pinned. Keep
  // both the star and the room name legible on a small, scaled canvas.
  const door = o.entrance;
  let doorLabel;
  if (door) {
    const cx = (door.x+.5)*k, cy = (door.y+.5)*k, radius = Math.max(9, k*2.2);
    g.save();
    g.beginPath();
    for (let i=0; i<10; i++) {
      const a=i*Math.PI/5, r=radius*(i%2 ? .46 : 1);
      g.lineTo(cx+Math.sin(a)*r,cy-Math.cos(a)*r);
    }
    g.closePath();
    g.lineWidth=2; g.strokeStyle=col.inkDark; g.fillStyle='#ffda78';
    g.stroke(); g.fill();
    g.font='bold 12px system-ui, sans-serif'; g.textAlign='center'; g.textBaseline='middle';
    const half=g.measureText(door.title).width/2+5;
    const x=Math.max(half,Math.min(W-half,cx)), y=cy+(cy>radius+22 ? -1 : 1)*(radius+11);
    doorLabel = {x,y,half};
    g.fillStyle=col.inkDark; g.fillRect(x-half,y-8,half*2,16);
    g.fillStyle='#ffda78'; g.fillText(door.title,x,y);
    g.restore();
  }

  const marked = o.next && shown.includes(o.next) && allowed(o.next);
  const showTarget = marked && o.next !== door;
  const hint = marked ? (o.unpin ? 'Pinned · ' : 'Ring · ') + placeRoom(map, o.next).title
    : 'Click a place in a visited room to go there.';
  const caption = h('span', { 'aria-live': 'polite' }, hint);
  const lookout = o.lookout && shown.some(p=>p.x===o.lookout.x && p.y===o.lookout.y) && allowed(o.lookout);
  const note = h('div', { class: 'world-map-note' },
    door ? h('div',{class:'map-entrance'},o.gate ? '★ '+door.title+' · '+o.gate :
      button('★ Go to '+door.title+' · '+door.name, () => o.travel(door), 'link door-link')) : null,
    lookout ? h('div',{},button('■ Go to '+o.label(o.lookout), () => o.travel(o.lookout), 'link')) : null,
    caption,
    showTarget ? button('Go to ' + o.label(o.next), () => o.travel(o.next), 'link') : null,
    o.unpin ? [showTarget ? ' · ' : null,button('Unpin',o.unpin,'link')] : null);
  const nearest = e => {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left - canvas.clientLeft) * map.width / canvas.clientWidth;
    const y = (e.clientY - r.top - canvas.clientTop) * map.height / canvas.clientHeight;
    if (doorLabel && Math.abs(x*k-doorLabel.x) <= doorLabel.half && Math.abs(y*k-doorLabel.y) <= 8) return door;
    const bubble=bubbles.find(b=>Math.abs(x*k-b.x)<=8*scale && Math.abs(y*k-b.y)<=6*scale);
    if(bubble)return bubble.p;
    let best = null, bd = 3.2;
    for (const p of shown) { const d = Math.hypot(p.x + 0.5 - x, p.y + 0.5 - y); if (d < bd) { best = p; bd = d; } }
    return best;
  };
  canvas.addEventListener('pointermove', e => { const p = nearest(e); canvas.style.cursor = p && allowed(p) ? 'pointer' : 'default'; caption.textContent = p && p !== o.next ? `${o.label(p)}${allowed(p) ? '' : ' · behind a closed gate'}` : hint; });
  canvas.addEventListener('pointerleave', () => { caption.textContent = hint; });
  canvas.addEventListener('click', e => { const p = nearest(e); if (p && allowed(p)) o.travel(p); });
  const closeBtn = button('Close', o.close, 'ghost small');
  closeBtn.dataset.close = '1';
  clear(host).append(h('div', { class: 'world-map', role: 'dialog', 'aria-label': `Map of ${o.island}` },
    h('div', { class: 'world-map-head' }, h('h2', {}, o.island), h('span', { class: 'muted small' }, '┄ territory   ● you   ○ keeper   ◆ guardian   ! field keeper   ★ boss   ✓ cleared   ■ landmark   ⌂ enter   ··· talk'), closeBtn),
    canvas, note));
  host.hidden = false;
  closeBtn.focus();
}
