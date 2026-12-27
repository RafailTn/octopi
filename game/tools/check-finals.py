"""Exercise both travellers, a pending boss and a deferred guardian on a disposable save."""
import json
import os
import pathlib
import subprocess
import tempfile

from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parents[2]
shots = pathlib.Path(os.environ.get("OCTOPI_TEST_SHOTS", root / "shots"))
shots.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    store = pathlib.Path(state) / "progress.json"
    store.write_text(json.dumps({"version": 2, "game": {
        "world": {"island":"modelling", "x":-1, "y":-1},
        "battle": {"foes":{"modelling":{"hp":0,"overflow":17,"pending":True}}},
        "finals":{"foundations/0":{"right":4,"total":5}}}}))
    server = subprocess.Popen(["node", str(root/"game/server.mjs"), "--ready-file", "-", "--no-idle-exit", "--port", "0", "--no-runtime-file"], stdout=subprocess.PIPE, text=True, env={**os.environ,"OCTOPI_GAME_STATE_DIR":state})
    try:
        base = json.loads(server.stdout.readline())["url"]
        page = pw.chromium.launch().new_page(viewport={"width":1152,"height":800})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.set_default_timeout(6000)
        def check_walk():
            page.wait_for_selector(".world-canvas")
            page.wait_for_timeout(450)
            page.focus(".world-canvas")
            # Track distinct source frames that the renderer actually paints.
            page.evaluate("""() => {
              if (window.steps) return;
              window.steps = new Set();
              const proto = CanvasRenderingContext2D.prototype, draw = proto.drawImage;
              proto.drawImage = function(src,...args) {
                if (this.canvas.matches('.world-canvas') && args.length === 8 && args[5] === -args[7] &&
                    Math.abs(args[6] - window.__octopi.world.state().T * 1.48) < .01)
                  window.steps.add(src);
                return draw.call(this,src,...args);
              };
            }""")
            for key in ["ArrowDown","ArrowUp"]:
                page.evaluate("window.steps.clear()")
                page.keyboard.down(key)
                page.wait_for_timeout(550)
                page.keyboard.up(key)
                page.wait_for_timeout(250)
                assert page.evaluate("window.steps.size") == 3, (key, page.evaluate("window.steps.size"),errors)
                page.evaluate("window.steps.clear()")
                page.wait_for_timeout(180)
                assert page.evaluate("window.steps.size") == 1, "feet still moving at rest"

        page.goto(base+"#/")
        page.wait_for_selector(".traveller-picker")
        page.wait_for_timeout(350)
        page.screenshot(path=str(shots/"travellers.png"))
        page.click(".traveller-picker .male")
        check_walk()
        page.get_by_text("Final riddle",exact=True).click()
        page.fill(".last-riddle input","0.5")
        page.keyboard.press("Enter")
        page.wait_for_selector(".last-riddle [role=status]:not(:empty)")
        page.keyboard.press("Escape")
        page.wait_for_timeout(450)
        page.reload()
        page.get_by_text("Final riddle",exact=True).click()
        page.screenshot(path=str(shots/"phantom.png"))
        page.fill(".last-riddle input","2/5")
        page.keyboard.press("Enter")
        page.click(".last-riddle .primary")
        page.wait_for_selector(".victory")
        page.wait_for_timeout(450)
        game = json.loads(store.read_text())["game"]
        assert game["traveller"] == "male"
        assert game["battle"]["foes"]["modelling"]["hp"] == 633
        page.goto(base+"#/camp")
        page.get_by_text("Change traveller").click()
        page.click(".traveller-picker .female")
        check_walk()
        page.wait_for_selector(".world-canvas")
        page.goto(base+"#/checkpoint/foundations/0")
        page.click(".last-riddle .ghost")
        page.wait_for_timeout(400)
        assert not json.loads(store.read_text())["checkpoints"].get("foundations/0")
        page.goto(base+"#/checkpoint/foundations/0")
        page.fill(".last-riddle input","3/4")
        page.keyboard.press("Enter")
        page.click(".last-riddle .primary")
        page.wait_for_timeout(500)
        saved = json.loads(store.read_text())
        assert saved["checkpoints"]["foundations/0"]["best"] == .8
        assert saved["game"]["traveller"] == "female"
        assert not errors, errors
        print("OK")
    finally:
        server.terminate()
