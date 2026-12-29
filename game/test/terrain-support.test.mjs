import test from 'node:test';
import assert from 'node:assert/strict';
import { tracks, unitEntries } from '../../content/course.js';
import { cases } from '../../content/investigations.js';
import { islandInput } from '../lib/world-data.js';
import { generate, TILE } from '../lib/worldgen.js';
import { drawGate } from '../lib/gatehouse.js';

const maps = tracks.map(t => generate(...islandInput(t, { tracks, unitEntries, cases })));

test('the full base of every onshore structure is on dry ground', () => {
  const dry = new Set([TILE.SAND, TILE.GRASS, TILE.FLOWER, TILE.PATH, TILE.FLOOR]);
  for (const map of maps) {
    // The jetty and gatehouses have narrower supports than their silhouettes.
    const dock = map.objects.find(o => o.kind === 'dock');
    const gates = map.districts.flatMap(d => d.gate);
    for (const { x, y, size } of map.structures) {
      if (x === dock.x + .5 && Math.floor(y) === dock.y) continue;
      if (gates.some(g => g.centre === x && g.foot === y)) continue;
      for (let col = Math.floor(x - size / 2); col < x + size / 2; col++) {
        assert.ok(dry.has(map.tiles[Math.floor(y)][col]), map.track + ' at ' + [col, y]);
      }
    }
  }
});

test('both rendered gateposts land on the crossing, including single-tile shortcuts', () => {
  for (const [biome, map] of maps.entries()) for (const { gate } of map.districts) {
    for (const g of gate.filter(p => !p.part)) {
      // Draw at native tile resolution and record the bottom centre of each post.
      const posts = [], shadows = [], sills = [];
      let tx = 0, ty = 0;
      const context = {
        save() {}, restore() {}, scale() {},
        fillRect(x,y,w,h) {
          if (this.fillStyle==='#09091999') shadows.push([x,y+h,w]);
          if (this.fillStyle==='#130f25' && h===7 && w>10) sills.push([x,y+h+1,w]);
        },
        createRadialGradient: () => ({ addColorStop() {} }),
        translate(x, y) { tx += x; ty += y; },
        drawImage(sheet, sx, sy, sw, sh, x, y, w, h) {
          posts.push([Math.floor((tx+x+w/2)/32), Math.floor((ty+y+h)/32)]);
        },
      };
      drawGate(context, g, 32, biome, {});
      assert.equal(shadows.length,2);
      assert.deepEqual(shadows,sills,'shade must end one pixel below the full width of each sill');
      const last = g.span - 1;
      assert.deepEqual(posts, [[g.x, g.y], [g.x + (g.vertical ? 0 : last), g.y + (g.vertical ? last : 0)]],
        map.track + ' gate at ' + [g.x, g.y]);
      for (const [x, y] of posts) {
        assert.ok([TILE.PLANK, TILE.FLOOR, TILE.PATH].includes(map.tiles[y][x]), map.track + ' at ' + [x, y]);
      }
    }
  }
});
