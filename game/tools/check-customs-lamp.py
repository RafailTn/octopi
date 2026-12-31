"""Resume Saltstone after the appeal on a touch device. All three Weather Station records are filed."""
import json
import os
from pathlib import Path
import subprocess
import tempfile

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
entries = ["f02-conditional", "f06-sampling-variation", "f07-clt", "f08-pvalue"]
actions = {"boots/" + step: True for step in ("cloth", "glass", "clean", "appeal")}
foe = {"monster": 2, "solved": 0, "visits": ["keeper:" + k for k in entries[1:]],
       "puzzle": {"position": 2, "values": [20, 17, 49]}}
fixture = {"version": 2, "lessons": {k: {"done": True} for k in entries},
           "checkpoints": {"foundations/0": {"best": .8}},
           "game": {"traveller": "male", "quests": {"stories": {"done": actions}},
                    "battle": {"foes": {"foundations": foe}, "commissions": {"foundations/2": entries[1:]}}}}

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
            const door=w.map.objects.find(o=>o.kind==='monster' && o.index===2);
            w.place(door.x,door.y+1);
        }""")
        page.keyboard.press("Enter")
        floor = page.locator(".chamber-floor")
        box = floor.bounding_box()
        floor.tap(position={"x":box["width"]*.5,"y":box["height"]*.24})
        page.get_by_text("Resume puzzle", exact=True).tap()
        board = page.locator(".puzzle-board")
        assert "Cartographer" in board.locator(".lamp-order").inner_text()
        assert "17 of 20" in board.locator(".puzzle-reading").inner_text()
        board.locator(".puzzle-dial").nth(1).tap()
        assert board.get_attribute("data-pool") == "marked"
        assert "18 of 20" in board.locator(".puzzle-reading").inner_text()
        board.locator(".lamp-lever").tap()
        assert "18/67" in board.locator(".puzzle-reading").inner_text()
        assert board.evaluate("el=>el.scrollWidth<=el.clientWidth+1")
        board.get_by_text("Test mechanism", exact=True).tap()
        assert "Sella" in board.locator(".instrument-outreach").inner_text()
        assert "maker" in board.locator(".instrument-outreach").inner_text()
        board.get_by_text("Continue",exact=True).tap()
        page.wait_for_selector(".world-canvas:visible")
        assert page.evaluate("import('/octopi/game/runtime/progress.js').then(P=>P.saveNow())")
        saved = json.loads(path.read_text())
        assert saved["game"]["battle"]["foes"]["foundations"]["monster"] == 3
        assert saved["game"]["quests"]["stories"]["done"] == actions
        assert saved["lessons"] == fixture["lessons"]
        assert not errors, errors
        print("Touch lamp, saved dials, full territory access and appeal-first victory OK")
        browser.close()
    finally:
        server.terminate()
        server.wait()
