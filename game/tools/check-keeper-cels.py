"""Visit every keeper's home in Chromium and observe actual world draws.

Run with .pixi/envs/default/bin/python game/tools/check-keeper-cels.py.
OCTOPI_TEST_SHOTS selects the directory for full-map greeting captures.
"""
import json
import os
from pathlib import Path
import subprocess
import tempfile

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
SHOTS = Path(os.environ.get("OCTOPI_TEST_SHOTS", ROOT / "shots"))
SHOTS.mkdir(exist_ok=True, parents=True)

# Record only cels composited onto the map, never offscreen atlas reads.
OBSERVER = """() => {
  const ctx=CanvasRenderingContext2D.prototype, draw=ctx.drawImage;
  window.draws={};
  ctx.drawImage=function(img,...args){
    const actor=img.dataset?.actor;
    if(actor?.startsWith('keeper/') && this.canvas.classList.contains('world-canvas')){
      const {clip,cel}=img.dataset;
      (draws[actor]??=new Set()).add(clip+'/'+cel);
    }
    return draw.call(this,img,...args);
  };
}"""


def visit(browser, base, still):
    context = browser.new_context(viewport={"width": 1024, "height": 780},
                                  reduced_motion="reduce" if still else "no-preference",
                                  bypass_csp=True)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script(f"({OBSERVER})()")
    page.goto(base + "?test#/world")
    page.wait_for_function("window.__octopi?.ready")
    if page.locator(".traveller-picker").count():
        page.locator(".traveller-picker .female").click()
    page.wait_for_selector(".world-canvas")
    homes = page.evaluate("""async()=>{
      const {identities}=await import('/octopi/game/lib/identities.js');
      return identities.filter(p=>p.kind==='keeper').map(({island,key,home})=>({island,key,home}));
    }""")
    assert len({k["key"] for k in homes}) == 32
    for island in dict.fromkeys(k["island"] for k in homes):
        page.evaluate("""async island=>{
          const P=await import('/octopi/game/runtime/progress.js');
          P.setWorldPos({island,x:-1,y:-1});
        }""", island)
        page.goto(base + "?test#/journal")
        page.wait_for_selector(".journal")
        page.goto(base + "?test#/world")
        page.wait_for_function("island=>window.__octopi.world?.island===island", arg=island)
        for keeper in (k for k in homes if k["island"] == island):
            key = keeper["key"]

            def place(distance):
                page.evaluate("""([id,distance])=>{
                  const w=__octopi.world,o=w.find('keeper',id);
                  window.draws={};
                  w.place(o.x+distance,o.y+1);
                }""", [keeper["home"], distance])

            def wait_for(clip):
                try:
                    page.wait_for_function("""([key,clip])=>Array.from(draws[key]||[])
                      .some(s=>s.startsWith(clip))""", arg=[key, clip], timeout=5000)
                except Exception as error:
                    seen = page.evaluate("k=>[...(draws[k]||[])]", key)
                    raise AssertionError((key, clip, seen)) from error

            place(1)
            wait_for("greet/13")
            if still:
                assert page.evaluate("k=>[...draws[k]]", key) == ["greet/13"], key
            else:
                page.screenshot(path=SHOTS / (key.replace("/", "-") + ".png"))
            place(3)
            if not still:
                wait_for("resume/")
            wait_for("work/0" if still else "work/")
            if still:
                assert page.evaluate("k=>[...draws[k]]", key) == ["work/0"], key
        print(island, "reduced" if still else "animated", "OK", flush=True)
    assert not errors, errors
    context.close()


with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    proc = subprocess.Popen(
        ["node", str(ROOT / "game/server.mjs"), "--ready-file", "-", "--no-idle-exit",
         "--port", "0", "--no-runtime-file"], stdout=subprocess.PIPE, text=True,
        env={**os.environ, "XDG_STATE_HOME": state})
    try:
        base = json.loads(proc.stdout.readline())["url"]
        browser = pw.chromium.launch()
        for still in (False, True):
            visit(browser, base, still)
        browser.close()
    finally:
        proc.terminate()
        proc.wait(timeout=10)
