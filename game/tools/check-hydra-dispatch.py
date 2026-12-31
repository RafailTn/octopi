"""A saved draft at Wrecklight before the second guardian, after the Postman."""
import json
import os
from pathlib import Path
import subprocess
import tempfile

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
entries = ["f09-power", "f10-intervals", "f11-correlation", "f12-many-tests"]
actions = {"nine/bundle":True,"nine/carbon":True,"envelope/take":True}
foe = {"monster":3, "solved":0, "visits":["keeper:"+k for k in entries],
       "puzzle":{"position":3,"values":[19,0,0,1]}}
fixture = {"version":2, "lessons":{k:{"done":True} for k in entries},
           "checkpoints":{"foundations/0":{"best":.8},"foundations/1":{"best":.79}},
           "game":{"traveller":"female","quests":{"stories":{"done":actions}},
                   "battle":{"foes":{"foundations":foe},"commissions":{"foundations/3":entries}}}}

with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    path = Path(state) / "progress.json"
    path.write_text(json.dumps(fixture))
    server = subprocess.Popen(
        ["node", str(root / "game/server.mjs"), "--ready-file", "-", "--port", "0",
         "--no-runtime-file", "--no-idle-exit"],
        env={**os.environ, "OCTOPI_GAME_STATE_DIR":state}, stdout=subprocess.PIPE, text=True)
    try:
        base = json.loads(server.stdout.readline())["url"]
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width":360,"height":800}, has_touch=True)
        page.set_default_timeout(7000)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(base+"#/world")
        page.wait_for_selector(".world-canvas")
        page.evaluate("""() => {
            const w=window.__octopi.world;
            const door=w.map.objects.find(o=>o.kind==='monster' && o.index===3);
            w.place(door.x,door.y+1);
        }""")
        page.keyboard.press("Enter")
        floor = page.locator(".chamber-floor")
        box = floor.bounding_box()
        floor.tap(position={"x":box["width"]*.5,"y":box["height"]*.24})
        page.get_by_text("Resume puzzle", exact=True).tap()
        board = page.locator(".puzzle-board")
        board.locator(".optical-turn").tap()
        assert "19 single positions" in board.locator(".chamber-optics").text_content()
        board.get_by_label("Single-alarm positions", exact=True).press("ArrowRight")
        assert "26.42%" in board.locator(".optical-reading").inner_text()
        board.get_by_text("Test mechanism", exact=True).tap()
        assert "catalogue number is missing" in board.locator(".chamber-finding").inner_text()
        papers = board.locator(".dispatch-pair")
        assert "Nine papers" in papers.inner_text()
        papers.locator("button").tap()
        assert "one dispatch" in papers.inner_text()
        papers.locator("button").press("Space")
        assert "Nine papers" in papers.inner_text()
        assert board.evaluate("el=>el.scrollWidth<=el.clientWidth+1")
        if folder := os.environ.get('OCTOPI_TEST_SHOTS'):
            Path(folder).mkdir(exist_ok=True,parents=True)
            board.locator(".chamber-fragment").screenshot(path=str(Path(folder)/"hydra-dispatch.png"))
        board.get_by_text("Continue",exact=True).tap()
        page.wait_for_selector(".world-canvas:visible")
        assert page.evaluate("import('/octopi/game/runtime/progress.js').then(P=>P.saveNow())")
        saved=json.loads(path.read_text())
        assert saved["game"]["battle"]["foes"]["foundations"]["monster"] == 4
        assert saved["game"]["quests"]["stories"]["done"] == actions
        assert saved["lessons"]==fixture["lessons"] and saved["checkpoints"]==fixture["checkpoints"]
        assert not errors,errors
        print("Hydra before guardian, twenty bells vs one dispatch, testimony and save isolation OK")
        browser.close()
    finally:
        server.terminate()
        server.wait()
