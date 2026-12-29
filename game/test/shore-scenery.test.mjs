import test from 'node:test';
import assert from 'node:assert/strict';
import { tracks, unitEntries } from '../../content/course.js';
import { cases } from '../../content/investigations.js';
import { islandInput } from '../lib/world-data.js';
import { generate, TILE } from '../lib/worldgen.js';
import { berth, drawBerth } from '../lib/berth.js';
import { skiffBerth } from '../lib/driftwood-watch.js';

test('all mooring posts stand on the pier or beach, clear of the hull and the walking lane', () => {
  for (const track of tracks) {
    const map = generate(...islandInput(track,{tracks,unitEntries,cases}));
    const dock = map.objects.find(o=>o.kind==='dock');
    const ferry = {post:dock, boat:berth(dock,map.spawn)};
    for (const site of [ferry,skiffBerth(map)].filter(Boolean)) for (const tile of [34,64,84]) {
      const {post,boat} = site;
      const label = track.id+(site===ferry ? ' ferry' : ' skiff');
      const support = site===ferry ? TILE.PLANK : TILE.SAND;
      let rope, contact, shoe;
      const g = {
        save() {}, restore() {}, drawImage() {},
        beginPath() {}, moveTo() {}, stroke() {},
        quadraticCurveTo(a,b,x,y) { rope = [x,y]; },
        fillRect(x,y,w,h) {
          if (this.fillStyle==='#090b218c') contact={x,y,w,h};
          if (this.fillStyle==='#21192a' && w===tile*.25) shoe={x,y,w,h};
        },
      };
      drawBerth(g,post,boat,{width:96,height:96},tile,0,false);
      assert.ok(contact && rope && shoe,label);
      const {x,y,w,h} = contact;
      assert.equal(rope[0],x+w/2,label);
      assert.equal(x,shoe.x,label);
      assert.equal(w,shoe.w,label);
      assert.ok(y<shoe.y+shoe.h && Math.abs(y+h-(shoe.y+shoe.h)-tile/32)<1e-8,label);
      assert.ok(rope[1]<y && x>(boat.x+boat.size/2)*tile,label);
      if (site===ferry) assert.ok(x+w<(dock.x+.5)*tile,label);
      for (const col of [x,x+w]) for (const row of [y,y+h])
        assert.equal(map.tiles[Math.floor(row/tile)][Math.floor(col/tile)],support,label);
    }
  }
});
