import test from 'node:test';
import assert from 'node:assert/strict';
import { drawAftermath } from '../lib/quest-traces.js';
import { restoredStand } from '../lib/harbour-repairs.js';
import { tales, beatKey } from '../lib/quests.js';

// Collect the contact pixels after the local translations of each shelf.
// The narrow fringe can extend a pixel beyond the ink on either side.
function display() {
  let x=0,y=0;
  const contacts=[], feet=new Set();
  return {
    contacts,feet,globalAlpha:.4,
    save() {}, restore() { x=y=0; }, translate(a,b) { x+=a; y+=b; },
    scale() {}, beginPath() {}, lineTo() {}, stroke() {},
    fillRect(a,b,w,h) {
      if (this.fillStyle.length===9) {
        if (h===1) contacts.push([x+a,y+b,w]);
      } else if (y+b+h===0) {
        for(let i=0;i<w;i++)feet.add(x+a+i);
      }
    },
  };
}

test('quest rewards cast separate marks under their supports in every ending',()=>{
  const posts={knocking:[[19,2,4]],voyage:[[-21,0,4]],mountain:[[-22,0,4],[18,0,4]]};
  const flat=new Set(['colour','brothers','window','unfinished','cathedral','footprints','envelope']);
  for(const tale of tales) {
    const last=tale.steps.at(-1), key=beatKey(tale,last);
    for(const [choice] of last.choices || [[true]]) for(const time of [0,1680]) {
      const g=display();
      drawAftermath(g,tale.id,false,0,0,32,3,time,{[key]:choice});
      if(posts[tale.id] || flat.has(tale.id)) {
        assert.deepEqual(g.contacts,posts[tale.id] || [],tale.id);
        continue;
      }
      const actual=new Set();
      for(const [x,y,w] of g.contacts) {
        assert.equal(y,0,tale.id);
        for(let i=0;i<w;i++)actual.add(x+i);
      }
      assert.ok(actual.size>0,tale.id);
      assert.deepEqual(actual,g.feet,tale.id+' '+choice);
      assert.equal(g.globalAlpha,.4);
    }
  }
});

test('restoring a harbour stand leaves one contact per foot, including behind keepsakes',()=>{
  for(const [island,id] of [['foundations','thimble'],['maths',null],['modelling','ember'],['causal',null]]) {
    const g=display();
    drawAftermath(g,id,false,0,0,32,3,0,{},0,true);
    restoredStand(g,island,0,0,32,0);
    assert.deepEqual(g.contacts,[[-17,0,8],[9,0,8]],island);
  }
});
