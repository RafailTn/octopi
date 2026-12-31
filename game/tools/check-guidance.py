"""Check map travel, guarded navigation and post-boss guidance in disposable voyages."""
import json
import os
from pathlib import Path
import subprocess
import tempfile

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    final = {"version": 2, "game": {"traveller": "male",
             "battle": {"foes": {"foundations": {"monster": 4}}},
             "finals": {"foundations/1": {"right": 4, "total": 5}}},
             "checkpoints": {"foundations/0": {"best": .8}}}
    # A deferred final with local records completed before reloading.
    final['lessons'] = {k:{'done':True} for k in ('f06-sampling-variation','f07-clt','f08-pvalue',
        'f09-power','f10-intervals','f11-correlation','f12-many-tests')}
    Path(state, "progress-2.json").write_text(json.dumps(final))
    del final["game"]["finals"]
    final["checkpoints"]["foundations/1"] = {"best": .8}
    Path(state, "progress-3.json").write_text(json.dumps(final))
    server = subprocess.Popen(["node", str(root / "game/server.mjs"), "--ready-file", "-", "--port", "0",
                               "--no-runtime-file", "--no-idle-exit"], stdout=subprocess.PIPE,
                              text=True, env={**os.environ, "OCTOPI_GAME_STATE_DIR": state})
    try:
        base = json.loads(server.stdout.readline())["url"]
        page = pw.chromium.launch().new_page(reduced_motion="reduce")
        page.set_default_timeout(6000)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))

        def click(name):
            page.get_by_role("button", name=name, exact=True).click()

        page.goto(base)
        click("New Voyage")
        page.locator(".slot").first.click()
        click("Female")
        click("Begin voyage")
        click("Skip")
        page.wait_for_selector(".landing-scene")
        assert page.locator(".world-places").evaluate("el=>el.inert")
        assert page.evaluate("""() => {
          const w=window.__octopi.world, was=w.pos();
          w.travel(w.find('scout'));
          return w.pos().x===was.x && w.pos().y===was.y && w.dialogOpen();
        }""")
        click("Leave")
        assert not page.locator(".world-places").evaluate("el=>el.inert")
        assert "The dock" in page.locator(".world-places").text_content()
        blocked = page.locator(".world-place-group.locked").first.text_content()
        assert all(term in blocked for term in ["0/5 filed", "Beacon Watch", "Catch Ledger", "Net Survey", "Noise Gremlin", "Outlier"])
        assert page.evaluate("""() => {
          const w=window.__octopi.world, was=w.pos();
          w.travel(w.find('keeper','f06-sampling-variation'));
          return w.pos().x===was.x && w.pos().y===was.y && !w.dialogOpen();
        }""")
        page.keyboard.press("m")
        canvas = page.locator(".world-map-canvas")
        canvas.wait_for()
        page.set_viewport_size({"width": 390, "height": 820})
        point = canvas.evaluate("""c=>{
          const w=window.__octopi.world, k=w.find('keeper','f01-randomness');
          return {x:(k.x+.5)*c.clientWidth/w.map.width, y:(k.y+.5)*c.clientHeight/w.map.height};
        }""")
        canvas.click(position=point)
        page.wait_for_selector(".world-dialog:visible")
        assert "Signalman" in page.locator(".world-dialog").inner_text()

        page.goto(base + "?slot=2#/world")
        page.wait_for_selector(".world-canvas")
        assert "Optional rematch" in page.locator(".world-hud").inner_text()
        page.keyboard.press("m")
        mark = page.locator(".world-map-note button")
        assert "Resume final riddle" in mark.inner_text()
        mark.click()
        page.wait_for_selector(".world-dialog:visible")
        assert page.evaluate("window.__octopi.world.state().room") == "1"
        page.keyboard.press("Escape")
        page.locator(".hud-actions .primary").click()
        page.wait_for_selector(".world-dialog:visible")
        assert page.evaluate("window.__octopi.world.state().room") == "1"

        for _ in range(12):
            if page.locator(".vn-choices").is_visible():
                break
            page.locator(".vn-box").press("Enter")
        page.locator(".vn-choices").get_by_text("Resume final riddle", exact=True).click()
        page.wait_for_selector(".last-riddle[open]")

        page.goto(base + "?slot=3#/world")
        page.wait_for_selector(".world-canvas")
        assert "Dock" in page.locator(".hud-actions .primary").inner_text()
        page.keyboard.press("m")
        assert "dock" in mark.inner_text()
        mark.click()
        page.wait_for_selector(".world-dialog:visible")
        assert "Where to?" in page.locator(".world-dialog").inner_text()
        # Return through the public Places list without repeating the arrival.
        for port in ["The Lattice", "Golem Reef", "Arrowhead Keys", "Driftwood Isle"]:
            page.locator(".vn-choices button", has_text=port).click()
            page.wait_for_selector(".world-canvas")
            if port == "Driftwood Isle":
                assert page.locator(".world-dialog").is_hidden()
                break
            page.wait_for_selector(".landing-scene")
            click("Leave")
            page.keyboard.press("m")
            expected = {"The Lattice":"Keeper of the Last Cube","Golem Reef":"Antlered Witness","Arrowhead Keys":"Maro"}
            assert expected[port] in mark.inner_text(), mark.inner_text()
            page.keyboard.press("Escape")
            page.locator(".world-places summary").click()
            page.locator(".world-places button", has_text="The dock · sail").click()
            page.wait_for_selector(".world-dialog:visible")
        assert not errors, errors
        print("Welcome, resized map, locked routes, final guardian and dock guidance passed.")
    finally:
        server.terminate()
        server.wait()
