"""Capture each landing and room from the live renderer with a disposable voyage."""
import json
import os
from pathlib import Path
import subprocess
import tempfile

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
shots = Path(os.environ.get("OCTOPI_TEST_SHOTS", root / "shots")) / "landscapes"
shots.mkdir(parents=True, exist_ok=True)
with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    server = subprocess.Popen(
        ["node", str(root / "game/server.mjs"), "--ready-file", "-", "--port", "0",
         "--no-idle-exit", "--no-runtime-file"], stdout=subprocess.PIPE, text=True,
        env={**os.environ, "OCTOPI_GAME_STATE_DIR":state})
    try:
        base = json.loads(server.stdout.readline())["url"]
        browser = pw.chromium.launch()
        page = browser.new_page(bypass_csp=True, viewport={"width":1152,"height":768}, reduced_motion="reduce")
        errors = []
        page.on("pageerror", lambda exc: (errors.append(str(exc)), print(exc.stack, flush=True)))
        page.goto(base+"?test#/world")
        page.wait_for_function("window.__octopi?.ready")
        if page.locator(".traveller-picker").count():
            page.locator(".traveller-picker .female").click()
        canvas = page.locator(".world-canvas")
        canvas.wait_for()
        for island in ("foundations","maths","modelling","causal"):
            page.goto(base+"?test#/journal")
            page.wait_for_selector(".journal")
            page.evaluate("""async island => {
                const P = await import('/octopi/game/runtime/progress.js');
                P.remember({arrival:island});
                P.setWorldPos({island, x:-1, y:-1});
            }""", island)
            page.goto(base+"?test#/world")
            page.wait_for_function("id => window.__octopi.world?.island===id", arg=island)
            page.wait_for_selector(".landing-scene .vn-box")
            page.wait_for_timeout(500)
            page.screenshot(path=str(shots / f"{island}-port.png"))
            page.set_viewport_size({"width":390,"height":820})
            page.wait_for_timeout(150)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), island
            # On phones the box is a static flex item. A positioned sea
            # layer at auto stacking level would paint over all of its text.
            assert page.locator(".landing-scene .vn-scrim").evaluate(
                "el => Number(getComputedStyle(el).zIndex) < 0"), island
            assert page.locator(".landing-scene .vn-text").inner_text().strip()
            page.screenshot(path=str(shots / f"{island}-narrow.png"))
            page.locator(".landing-scene .vn-leave").click()
            page.set_viewport_size({"width":1152,"height":768})
            page.locator(".world-banner").wait_for(state="hidden")
            page.wait_for_timeout(400)
            canvas.screenshot(style=".world-hint,.world-banner{visibility:hidden}",path=str(shots / f"{island}-00.png"))
            rooms = page.evaluate("window.__octopi.world.map.rooms.map(r=>r.centre)")
            for i, centre in enumerate(rooms,1):
                page.evaluate("p=>window.__octopi.world.place(p.x,p.y+1)",centre)
                page.wait_for_timeout(220)
                canvas.screenshot(style=".world-hint,.world-banner{visibility:hidden}",path=str(shots / f"{island}-{i:02}.png"))
            print(island, len(rooms), "rooms and landing", flush=True)
        assert not errors, errors
    finally:
        server.terminate()
