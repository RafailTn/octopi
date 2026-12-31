"""Verify every district's guardian on the actual world canvas.

Use disposable in-memory progress. Place the traveller at each guardian,
supply completed lesson fixtures, then use the game's checkpoint functions
to bank and finish the final. This tests the renderer, not player grading.
Set OCTOPI_TEST_SHOTS to save native world crops and one screenshot per island.
"""
import base64
import json
import os
from pathlib import Path
import subprocess
import tempfile

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
shots = os.environ.get('OCTOPI_TEST_SHOTS')
if shots:
    shots = Path(shots)
    shots.mkdir(parents=True, exist_ok=True)

# Record only blits on the visible map. Use the actual canvas transform for
# camera position, zoom and device scale, including mobile layouts.
observe = """() => {
  const proto = CanvasRenderingContext2D.prototype, draw = proto.drawImage;
  proto.drawImage = function(img,...args) {
    if (window.guardianTarget && img.dataset?.actor === window.guardianTarget && this.canvas.matches('.world-canvas')) {
      const [x,y,w,h] = args;
      const pt = new DOMPoint(x+w/2,y+h/2).matrixTransform(this.getTransform());
      window.guardianSample = {x:pt.x,y:pt.y};
      window.guardianFrames.add(img.dataset.clip+'/'+img.dataset.cel);
    }
    return draw.call(this,img,...args);
  };
}"""

setup = """async ([island, unit, gate]) => {
  const P=await import('/octopi/game/runtime/progress.js');
  const {findTrack,unitEntries,unitKey}=await import('/octopi/content/course.js');
  const track=findTrack(island), key=unitKey(track,unit);
  const w=__octopi.world, guard=w.find('guardian',unit);
  if(w.island!==island || !guard) throw Error('Missing guardian '+key);
  const save=P.progress(), entries=unitEntries(track,track.units[unit]);
  if(gate==='waiting') {
    // A linked lesson may have been used by the preceding district.
    for(const entry of entries)delete save.lessons[entry.id];
    save.checkpoints[key]={best:.79};
  }
  if(gate==='ready') {
    for(const entry of entries)save.lessons[entry.id]={done:true};
    save.game.battle.foes[island].monster=4;
  }
  if(gate==='pending')P.bankCheckpoint(key,4,5);
  if(gate==='passed')P.finishCheckpoint(key);
  if((P.checkpointState(key).best>=P.PASS)!==(gate==='passed'))throw Error(key+' checkpoint');
  if(!!P.pendingCheckpoint(key)!==(gate==='pending'))throw Error(key+' final');
  window.guardianFrames=new Set();
  window.guardianTarget='guardian/'+island+'-'+unit;
  w.place(guard.x,guard.y+2);
}"""

capture = """() => {
  const map=document.querySelector('.world-canvas'), cv=document.createElement('canvas');
  cv.width=cv.height=224;
  cv.getContext('2d').drawImage(map,Math.round(112-guardianSample.x),Math.round(112-guardianSample.y));
  return cv.toDataURL().split(',')[1];
}"""


def visit(browser, base, reduced):
    page = browser.new_page(viewport={'width': 390 if reduced else 1200, 'height': 820},
                            has_touch=reduced, reduced_motion='reduce' if reduced else 'no-preference')
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(base+'?test#/world')
    page.wait_for_selector('.world-canvas')
    page.evaluate(observe)
    for island, count in [('foundations', 2), ('maths', 10), ('modelling', 8), ('causal', 5)]:
        if page.evaluate('__octopi.world.island') != island:
            page.evaluate("""async island => {
              const P=await import('/octopi/game/runtime/progress.js');
              P.setWorldPos({island,x:-1,y:-1});
            }""", island)
            page.goto(base+'?test#/journal')
            page.wait_for_selector('.world-canvas', state='detached')
            page.goto(base+'?test#/world')
            page.wait_for_selector('.world-canvas')
        for unit in range(count):
            for gate, still in [('waiting', 0), ('ready', 9), ('pending', 12), ('passed', 17)]:
                page.evaluate(setup, [island, unit, gate])
                try:
                    page.wait_for_function('id=>window.guardianFrames.has(id)', arg=f'{gate}/{still}', timeout=7000)
                except Exception:
                    print(island, unit, gate, page.evaluate('[...guardianFrames]'), errors, flush=True)
                    raise
                seen = page.evaluate('[...guardianFrames]')
                assert all(item.startswith(gate+'/') for item in seen), (island, unit, gate, seen)
                if reduced:
                    assert seen == [f'{gate}/{still}'], (island, unit, gate, seen)
                elif gate == 'ready':
                    assert len(seen) >= 3, (island, unit, gate, seen)
                if shots and not reduced:
                    name = f'guardian-{island}-{unit}-{gate}'
                    (shots/f'{name}.png').write_bytes(base64.b64decode(page.evaluate(capture)))
                if shots and not unit and gate == 'ready':
                    page.screenshot(path=str(shots/f"world-{island}-{'mobile' if reduced else 'desktop'}.png"))
        assert not errors and not page.evaluate('window.__octopi.errors'), errors
        print(island, count, 'guardians × four states', 'reduced' if reduced else 'animated', flush=True)
    page.close()


with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    server = subprocess.Popen(['node', str(root/'game/server.mjs'), '--ready-file', '-', '--port', '0',
                               '--no-runtime-file', '--no-idle-exit'], stdout=subprocess.PIPE,
                              text=True, env={**os.environ, 'OCTOPI_GAME_STATE_DIR':state})
    try:
        base = json.loads(server.stdout.readline())['url']
        browser = pw.chromium.launch()
        for reduced in (True, False):
            visit(browser, base, reduced)
        browser.close()
    finally:
        server.terminate()
        server.wait()
