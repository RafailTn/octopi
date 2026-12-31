"""End-to-end check of walking the islands, in a real browser against a
throwaway state directory: the first landing, walking speed with and without Shift,
quick changes of direction, corners, click-to-move, talking, the camera, every
place on every island (reachable with the gates off, barred with them on), a
mob's line of sight and "Not now", finds, fieldwork, the journal, the map,
save and reload, three window sizes, reduced motion, and frame times while
moving. Screenshots go to shots/world-*.png.

Run:  .pixi/envs/default/bin/python game/tools/check-world.py
"""
import datetime
import json
import os
import pathlib
import subprocess
import sys
import tempfile

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
shots = pathlib.Path(os.environ.get("OCTOPI_TEST_SHOTS", ROOT / "shots"))
shots.mkdir(exist_ok=True)
today = datetime.date.today().isoformat()
problems, facts = [], {}
W = "window.__octopi.world"
ISLANDS = ["foundations", "maths", "modelling", "causal"]


def serve(progress=None):
    state = pathlib.Path(tempfile.mkdtemp(prefix="octopi-world-"))
    (state / "octopi-game").mkdir()
    if progress is not None:
        (state / "octopi-game" / "progress.json").write_text(json.dumps(progress))
    env = {**os.environ, "XDG_STATE_HOME": str(state)}
    proc = subprocess.Popen(["/usr/bin/node", str(ROOT / "game/server.mjs"), "--ready-file", "-", "--no-idle-exit", "--port", "0", "--no-runtime-file"], stdout=subprocess.PIPE, text=True, env=env)
    return proc, json.loads(proc.stdout.readline())["url"], state / "octopi-game" / "progress.json"


def check(ok, what):
    if not ok:
        problems.append(what)


with sync_playwright() as pw:
    browser = pw.chromium.launch()

    def open_page(url, width=1280, height=900, **kw):
        page = browser.new_context(viewport={"width": width, "height": height}, bypass_csp=True, **kw).new_page()
        page.errs = []
        page.on("pageerror", lambda e: (page.errs.append(str(e)), print(e.stack, flush=True)))
        page.goto(url)
        page.wait_for_function("window.__octopi && window.__octopi.ready === true", timeout=20000)
        if page.locator(".traveller-picker").count():
            page.locator(".traveller-picker .female").click()
            page.wait_for_selector(".world-canvas")
            page.wait_for_timeout(300)
        page.wait_for_timeout(700)
        return page

    st = lambda page: page.evaluate(f"{W}.state()")
    pos = lambda page: page.evaluate(f"{W}.pos()")

    def settle(page, limit=15000):
        page.wait_for_function(f"!{W}.busy()", timeout=limit)

    # ---------------------------------------------------------------- 1. a first landing
    server, base, store = serve()
    try:
        page = open_page(f"{base}#/")
        check(page.evaluate(f"Boolean({W})"), "#/ did not open the island")
        check(page.locator(".world-hint").is_visible(), "no opening hint on a first landing")
        check(page.locator(".world-banner").is_visible(), "the island's name was not shown on landing")
        page.screenshot(path=str(shots / "world-01-landing.png"))
        s0 = st(page)
        spawn = pos(page)
        page.locator("canvas.world-canvas").focus()

        # walking speed: hold a key for a second, away from anything
        def speed(keys, ms=1000):
            a = st(page)
            for k in keys: page.keyboard.down(k)
            page.wait_for_timeout(120)
            b = st(page); t0 = page.evaluate("performance.now()")
            page.wait_for_timeout(ms)
            c = st(page); t1 = page.evaluate("performance.now()")
            for k in reversed(keys): page.keyboard.up(k)
            page.wait_for_timeout(250)
            d = st(page)
            return {"speed": ((c["x"] - b["x"]) ** 2 + (c["y"] - b["y"]) ** 2) ** 0.5 / ((t1 - t0) / 1000), "stop": ((d["x"] - c["x"]) ** 2 + (d["y"] - c["y"]) ** 2) ** 0.5, "start": ((b["x"] - a["x"]) ** 2 + (b["y"] - a["y"]) ** 2) ** 0.5}

        # the jetty runs inland from the spawn; walk down it
        face = s0["face"]
        key = {(0, 1): "ArrowDown", (0, -1): "ArrowUp", (1, 0): "ArrowRight", (-1, 0): "ArrowLeft"}[tuple(face)]
        back = {"ArrowDown": "ArrowUp", "ArrowUp": "ArrowDown", "ArrowLeft": "ArrowRight", "ArrowRight": "ArrowLeft"}[key]
        walk = speed([key])
        facts["walk tiles/s"] = round(walk["speed"], 2)
        facts["moved in first 120 ms (tiles)"] = round(walk["start"], 2)
        check(3.9 < walk["speed"] < 4.9, f"walking speed {walk['speed']:.2f} tiles/s")
        check(walk["start"] > 0.3, f"slow to start: {walk['start']:.2f} tiles in the first 120 ms")
        check(page.locator(".world-hint").inner_text().startswith("Walk up"), "the first hint did not give way to the second after walking")
        # Shift should leave the return walk at the same pace.
        back_walk = speed(["Shift", back], 650)
        facts["walk with Shift tiles/s"] = round(back_walk["speed"], 2)
        facts["stopping distance (tiles)"] = round(back_walk["stop"], 2)
        check(abs(back_walk["speed"] - walk["speed"]) < 0.5, "Shift changed walking speed")
        check(back_walk["stop"] < 0.35, f"slides {back_walk['stop']:.2f} tiles after letting go")

        # a quick change of direction: how long until the traveller is going the other way
        page.keyboard.down(key); page.wait_for_timeout(300)
        t0 = page.evaluate("performance.now()")
        page.keyboard.up(key); page.keyboard.down(back)
        page.wait_for_function(f"(() => {{ const s = {W}.state(); return Math.sign(s.v{'y' if face[1] else 'x'}) === {-(face[1] or face[0])}; }})()", timeout=2000)
        facts["reverse direction (ms)"] = round(page.evaluate("performance.now()") - t0)
        page.keyboard.up(back)
        check(facts["reverse direction (ms)"] < 160, f"reversing took {facts['reverse direction (ms)']} ms")
        page.wait_for_timeout(300)

        # the camera: no jump from one frame to the next on a long walk
        page.evaluate(f"{W}.walkTo({W}.map.rooms[0].centre.x, {W}.map.rooms[0].centre.y + 1)")
        cams = page.evaluate(f"""() => new Promise(done => {{ const out = []; let last = performance.now(); const f = now => {{ const s = {W}.state(); out.push([now - last, s.cam.x, s.cam.y, s.x, s.y]); last = now; if (out.length < 400 && {W}.busy()) requestAnimationFrame(f); else done(out); }}; requestAnimationFrame(f); }})""")
        jumps = [max(abs(b[1] - a[1]), abs(b[2] - a[2])) for a, b in zip(cams, cams[1:])]
        frames = sorted(c[0] for c in cams[2:])
        facts["camera: largest move in a frame (tiles)"] = round(max(jumps), 3) if jumps else 0
        facts["frame ms while walking (median, p95)"] = [round(frames[len(frames) // 2], 1), round(frames[int(len(frames) * 0.95)], 1)] if frames else []
        check(not jumps or max(jumps) < 0.35, f"the camera jumped {max(jumps):.2f} tiles in one frame")
        check(not frames or frames[int(len(frames) * 0.95)] < 34, f"slow frames while walking: p95 {frames[int(len(frames) * 0.95)]:.1f} ms")
        settle(page)
        centre = page.evaluate(f"({{x: {W}.map.rooms[0].centre.x, y: {W}.map.rooms[0].centre.y + 1}})")
        check(pos(page) == centre, f"click-to-move did not arrive: at {pos(page)}, wanted {centre}")
        page.screenshot(path=str(shots / "world-02-harbour.png"))

        # a click on the map itself walks there, and shows where it is leading
        box = page.locator("canvas.world-canvas").bounding_box()
        s = st(page)
        tx, ty = pos(page)["x"] - 3, pos(page)["y"]
        page.mouse.click(box["x"] + (tx + 0.5 - s["cam"]["x"]) * s["T"], box["y"] + (ty + 0.5 - s["cam"]["y"]) * s["T"])
        page.wait_for_timeout(120)
        check(st(page)["route"] > 0 or pos(page) == {"x": tx, "y": ty}, "a click did not start a walk")
        settle(page)
        check(abs(pos(page)["x"] - tx) <= 1 and abs(pos(page)["y"] - ty) <= 1, f"a click on the ground led to {pos(page)}, not near {tx},{ty}")

        # zoom
        z0 = st(page)["T"]
        page.keyboard.press("-"); page.wait_for_timeout(200)
        check(st(page)["T"] < z0, "zooming out did not shrink the tiles")
        page.screenshot(path=str(shots / "world-03-zoomed-out.png"))
        page.keyboard.press("+"); page.wait_for_timeout(200)

        # the map: only the harbour is filled in so far
        page.keyboard.press("m"); page.wait_for_timeout(300)
        check(page.locator(".world-map").is_visible(), "M did not open the map")
        page.screenshot(path=str(shots / "world-04-map.png"))
        page.keyboard.press("Escape"); page.wait_for_timeout(200)
        check(not page.locator(".world-map").count() or not page.locator(".world-map").is_visible(), "Escape did not close the map")

        # F01 and F02 serve the Beacon. F03 begins the next territory.
        page.evaluate(f"(() => {{ const k = {W}.find('keeper', 'f03-discrete'); {W}.walkTo(k.x, k.y + 1); }})()")
        settle(page, 40000)
        check(st(page)["room"] == "0", "walking into the first district did not change the room")

        # walk back to the first keeper on foot and talk with Enter
        k = page.evaluate(f"(() => {{ const o = {W}.find('keeper', 'f01-randomness'); return {{x: o.x, y: o.y}}; }})()")
        page.evaluate(f"{W}.walkTo({k['x']}, {k['y'] + 1})")
        settle(page, 40000)
        check(pos(page) == {"x": k["x"], "y": k["y"] + 1}, f"could not walk to the first keeper: at {pos(page)}")
        check(st(page)["room"] == "h", "the first lesson should be in the harbour")
        page.screenshot(path=str(shots / "world-05-first-keeper.png"))
        page.keyboard.press("ArrowUp"); page.wait_for_timeout(150)
        check("The Signalman’s Coin" in page.locator(".world-prompt").inner_text(), "no prompt for the keeper in reach")
        page.keyboard.press("Enter"); page.wait_for_timeout(500)
        check(page.evaluate(f"{W}.dialogOpen()"), "Enter did not talk to the keeper")
        page.screenshot(path=str(shots / "world-06-talk.png"))
        # leave the conversation; the position is saved and survives a reload
        page.keyboard.press("Escape"); page.wait_for_timeout(300)
        if page.locator(".scene-top .btn", has_text="Leave").count():
            page.locator(".scene-top .btn", has_text="Leave").click(); page.wait_for_timeout(400)
            page.keyboard.press("Escape"); page.wait_for_timeout(300)
        at = pos(page)
        page.wait_for_timeout(400)
        saved = json.loads(store.read_text())["game"]
        check(saved["world"] == {"island": "foundations", **at, "location":"Harbour", "investigation":"The Archive"}, f"position not saved: {saved['world']} against {at}")
        check("0" in saved["journal"]["seen"]["foundations"] and "h" in saved["journal"]["seen"]["foundations"], "rooms walked into were not noted in the journal")
        page.reload(); page.wait_for_function("window.__octopi && window.__octopi.ready === true"); page.wait_for_timeout(500)
        check(pos(page) == at, "a reload moved the traveller")
        check(not page.locator(".world-hint").is_visible(), "hints came back after a reload")

        # a find: reading it writes it into the journal, once
        page.evaluate(f"{W}.travel({W}.find('find', 'kolmogorov-1933'))"); page.wait_for_timeout(400)
        check(page.evaluate(f"{W}.dialogOpen()"), "a find did not open")
        page.screenshot(path=str(shots / "world-07-find.png"))
        page.wait_for_timeout(400)
        check("kolmogorov-1933" in json.loads(store.read_text())["game"]["journal"]["found"], "the find was not written into the journal")
        page.keyboard.press("Escape"); page.wait_for_timeout(300)

        # the second district is barred: neither its bridge nor the shortcut lets the traveller in
        k2 = page.evaluate(f"(() => {{ const o = {W}.find('keeper', 'f06-sampling-variation'); return {{x: o.x, y: o.y + 1}}; }})()")
        check(not page.evaluate(f"{W}.canReach({k2['x']}, {k2['y']})"), "a barred district can be walked into")
        gates = page.evaluate(f"{W}.actors.filter(a => a.kind === 'gate').length")
        check(gates >= 2, f"expected the gate and the shortcut to be barred, found {gates} barred tiles")
        g = page.evaluate(f"(() => {{ const o = {W}.actors.find(a => a.kind === 'gate' && !a.shortcut); return {{x: o.x, y: o.y}}; }})()")
        page.evaluate(f"{W}.travel({W}.actors.find(a => a.kind === 'gate' && !a.shortcut))"); page.wait_for_timeout(500)
        page.screenshot(path=str(shots / "world-08-barred.png"))
        page.keyboard.press("Escape"); page.wait_for_timeout(200)

        # fieldwork: run a site from start to finish by pressing what it offers
        def fieldwork(site):
            page.evaluate(f"{W}.travel({W}.find('site', '{site}'))"); page.wait_for_timeout(400)
            if not page.locator(".field").count():
                return problems.append(f"fieldwork {site} did not open")
            for step in range(60):
                done = page.locator(".field [data-close].primary")
                if done.count(): break
                nxt = page.locator(".field-options .btn:not(:disabled), .field-row .btn.primary:not(:disabled)")
                if nxt.count(): nxt.first.click()
                elif page.locator(".field-row .btn.link:not(:disabled)").count(): page.locator(".field-row .btn.link:not(:disabled)").first.click()
                page.wait_for_timeout(60)
            page.screenshot(path=str(shots / f"world-field-{site}.png"))
            check(page.locator(".field [data-close].primary").count() == 1, f"fieldwork {site} did not reach its end")
            text = page.locator(".field-body").inner_text()
            check("NaN" not in text and "undefined" not in text, f"fieldwork {site} shows a broken number")
            check("!" not in text, f"fieldwork {site} has an exclamation mark")
            page.locator(".field [data-close].primary").click(); page.wait_for_timeout(300)
            check(not page.evaluate(f"{W}.dialogOpen()"), f"fieldwork {site} did not hand the island back")

        fieldwork("long-run")
        page.wait_for_timeout(400)
        after = json.loads(store.read_text())
        check(after["game"]["journal"]["field"].get("long-run", {}).get("runs") == 1, "fieldwork was not noted in the journal")
        check(not after["lessons"] and not after["review"], "fieldwork touched lessons or review")
        check(after["game"]["gacha"]["ink"] == 0 and not after["game"]["battle"].get("total"), "fieldwork paid ink or dealt damage")
        # the journal page
        page.goto(f"{base}#/journal"); page.wait_for_timeout(500)
        jt = page.locator(".journal").inner_text()
        check("Three lines cut in slate" in jt and "Shells at the tide pool" in jt, "the journal does not show what was found and tried")
        check("%" not in jt, "the journal shows a percentage")
        page.screenshot(path=str(shots / "world-09-journal.png"), full_page=True)
        check(not page.errs, f"page errors: {page.errs}")
        check(not page.evaluate("window.__octopi.errors"), f"app errors: {page.evaluate('window.__octopi.errors')}")
    finally:
        server.terminate()

    # ------------------------------------------- 2. every island, gates off: all of it can be reached
    server, base, store = serve()
    try:
        page = open_page(f"{base}?test#/world")
        for island in ISLANDS:
            page.evaluate(f"import('/octopi/game/runtime/progress.js').then(P => P.setWorldPos({{ island: '{island}', x: -1, y: -1 }}))")
            page.wait_for_timeout(100)
            page.goto(f"{base}?test#/journal"); page.wait_for_function("window.__octopi.ready === true")
            page.goto(f"{base}?test#/world"); page.wait_for_function("window.__octopi.ready === true"); page.wait_for_timeout(600)
            check(page.evaluate(f"{W}.island") == island, f"could not sail to {island}")
            unreachable = page.evaluate(f"""(() => {{ const w = {W}, bad = []; for (const o of w.map.objects) {{ if (![[0,1],[1,0],[0,-1],[-1,0]].some(([dx, dy]) => w.canReach(o.x + dx, o.y + dy))) bad.push(o.kind + ' ' + (o.id ?? o.unit ?? '')); }} return bad; }})()""")
            check(not unreachable, f"{island}: cannot reach {unreachable[:6]}")
            rooms = page.evaluate(f"{W}.map.rooms.map(r => ({{ key: r.key, x: r.centre.x, y: r.centre.y + 1, title: r.title }}))")
            facts[f"{island}: rooms, size"] = [len(rooms), page.evaluate(f"{W}.map.width + 'x' + {W}.map.height")]
            for r in rooms:
                page.evaluate(f"{W}.place({r['x']}, {r['y']})"); page.wait_for_timeout(350)
                page.screenshot(path=str(shots / f"world-{island}-{r['key']}.png"))
            # walk a long way on foot: from the jetty to the last guardian
            page.evaluate(f"(() => {{ const w = {W}; w.place(w.map.spawn.x, w.map.spawn.y); const g = w.map.objects.filter(o => o.kind === 'guardian').pop(); w.walkTo(g.x, g.y); }})()")
            # the walk ends beside the guardian (its own tile is taken); a dialog does not open for a bare walkTo
            page.wait_for_function(f"!{W}.busy()", timeout=120000)
            near = page.evaluate(f"(() => {{ const w = {W}, g = w.map.objects.filter(o => o.kind === 'guardian').pop(), p = w.pos(); return Math.abs(p.x - g.x) + Math.abs(p.y - g.y); }})()")
            check(near <= 2, f"{island}: the walk from the jetty to the last guardian ended {near} tiles away")
            page.keyboard.press("m"); page.wait_for_timeout(300)
            page.screenshot(path=str(shots / f"world-{island}-map.png"))
            page.keyboard.press("Escape"); page.wait_for_timeout(150)
            check(not page.errs, f"{island}: page errors: {page.errs}")
            check(not page.evaluate("window.__octopi.errors"), f"{island}: app errors: {page.evaluate('window.__octopi.errors')}")
            page.errs.clear()
        # the other five fieldwork sites, each on its own island
        for island, site in [("foundations", "two-nets"), ("maths", "beam-frame"), ("modelling", "lighthouse-log"), ("modelling", "tide-gauge"), ("causal", "sluices")]:
            page.evaluate(f"import('/octopi/game/runtime/progress.js').then(P => P.setWorldPos({{ island: '{island}', x: -1, y: -1 }}))")
            page.wait_for_timeout(100)
            page.goto(f"{base}?test#/journal"); page.wait_for_function("window.__octopi.ready === true")
            page.goto(f"{base}?test#/world"); page.wait_for_function("window.__octopi.ready === true"); page.wait_for_timeout(500)
            fieldwork(site)
        check(not page.errs, f"fieldwork: page errors: {page.errs}")
    finally:
        server.terminate()

    # ------------------------------ 3. a mob with due riddles: its line of sight, "Not now", quiet walks
    done = {l: {"done": True, "completedAt": today, "lastAt": today, "best": 1, "runs": 1, "step": 0} for l in ["f01-randomness", "f02-conditional"]}
    server, base, store = serve({"version": 1, "xp": 0, "days": {}, "lessons": done, "review": {f"{l}#{k}": {"box": 2, "due": "2000-01-01"} for l in done for k in (3, 4)}})
    try:
        page = open_page(f"{base}#/")
        mob = page.evaluate(f"(() => {{ const m = {W}.actors.find(a => a.kind === 'creature'); return m ? {{x: m.x, y: m.y, face: m.face}} : null; }})()")
        check(mob, "no mob stands by a keeper with riddles due")
        if mob:
            before = json.loads(store.read_text())["review"]
            # step into its line of sight, three tiles out, coming from the side
            sx, sy = mob["x"] + mob["face"][0] * 3, mob["y"] + mob["face"][1] * 3
            page.evaluate(f"{W}.place({sx - 1}, {sy})"); page.wait_for_timeout(200)
            page.locator("canvas.world-canvas").focus()
            page.screenshot(path=str(shots / "world-10-mob-sight.png"))
            page.keyboard.down("ArrowRight"); page.wait_for_timeout(400); page.keyboard.up("ArrowRight")
            page.wait_for_function(f"{W}.dialogOpen()", timeout=8000)
            page.wait_for_timeout(400)
            page.screenshot(path=str(shots / "world-11-mob-talk.png"))
            for _ in range(20):
                if page.locator(".vn-choices").is_visible(): break
                page.locator(".world-dialog .vn-box").click(position={"x": 30, "y": 30}); page.wait_for_timeout(60)
            check(page.locator(".vn-choices .btn", has_text="Not now").count() == 1, "a mob's offer has no 'Not now'")
            page.locator(".vn-choices .btn", has_text="Not now").click(); page.wait_for_timeout(300)
            check(not page.evaluate(f"{W}.dialogOpen()"), "'Not now' did not close the offer")
            check(json.loads(store.read_text())["review"] == before, "putting a mob off changed the review schedule")
            # it does not stop the traveller again
            page.evaluate(f"{W}.place({sx - 1}, {sy})"); page.wait_for_timeout(150)
            page.keyboard.down("ArrowRight"); page.wait_for_timeout(400); page.keyboard.up("ArrowRight"); page.wait_for_timeout(900)
            check(not page.evaluate(f"{W}.dialogOpen()"), "a mob that was put off stopped the traveller again")
        check(not page.errs, f"mob: page errors: {page.errs}")
    finally:
        server.terminate()

    # Review a single due question, then return to the same live island.
    server, base, store = serve({"version": 2, "game": {"traveller": "female"},
        "lessons": {"f01-randomness": {"done": True, "best": 1}},
        "review": {"f01-randomness#five-heads": {"box": 1, "due": "2000-01-01"}}})
    try:
        page = open_page(base + "#/world", reduced_motion="reduce")
        page.set_default_timeout(5000)
        def choices():
            for _ in range(15):
                if page.locator(".vn-choices").is_visible():
                    return
                page.locator(".world-dialog .vn-box").click(position={"x": 30, "y": 30})
            raise AssertionError("Missing dialog choices")

        page.evaluate(f"window.beforeMob = {W}; {W}.travel({W}.find('creature','f01-randomness'))")
        choices()
        before = st(page)
        page.get_by_role("button", name="Answer the riddles").click()
        page.wait_for_function("window.__octopi.view?.()")
        page.evaluate("window.__octopi.view().autoSolve()")
        page.evaluate("window.__octopi.player.primary()")
        page.wait_for_selector(".world-dialog:not([hidden])")
        choices()
        page.locator(".vn-choices").get_by_text("Back to the island").click()
        after = st(page)
        check(page.evaluate(f"window.beforeMob === {W}"), "review rebuilt the island")
        check(all(before[k] == after[k] for k in ("x", "y", "face")), "review moved the traveller")
        check(page.evaluate(f"!{W}.find('creature','f01-randomness')"), "defeated mob still present")
        page.keyboard.press("Escape")
        page.wait_for_selector(".sounding-desk")
        check("0 reviews" in page.locator(".sounding-desk").inner_text(), "stale review count")
        page.keyboard.press("Escape")

        page.evaluate(f"{W}.travel({W}.find('keeper','f01-randomness'))")
        page.wait_for_selector(".world-dialog:not([hidden])")
        page.locator(".world-dialog .vn-box").click(position={"x": 30, "y": 30})
        inquiry = page.locator(".world-dialog .vn-text").inner_text()
        check("The watch that never failed" in inquiry, f"missing island investigation: {inquiry}")
        page.locator(".world-dialog .vn-box").click(position={"x": 30, "y": 30})
        question = page.locator(".world-dialog .vn-text").inner_text()
        check("chance of getting tails on the next toss" in question, f"keeper question missing: {question}")
        page.evaluate(r"""()=>window.__octopi.world.talk({lines:[
            {text:'A < B & "quoted" $\\frac{1}{2}$', inline:true}]})""")
        check(page.locator(".world-dialog .vn-text .katex").count() == 1, "formula missing or repeated")
        check('A < B & "quoted"' in page.locator(".world-dialog .vn-text").inner_text(), "inline quote missing")
        check(not page.errs and not page.evaluate("window.__octopi.errors"), "review or dialogue error")
    finally:
        server.terminate()

    # A full riddle counter alone cannot open a hall, even after reloading.
    for island in ISLANDS:
        server, base, store = serve({"version": 2, "game": {
            "traveller": "female", "world": {"island": island, "x": -1, "y": -1},
            "battle": {"foes": {island: {"solved": 10, "visits": []}}}}})
        try:
            page = open_page(base + "#/world", reduced_motion="reduce")
            page.set_default_timeout(5000)
            page.get_by_text("Boss clue", exact=True).click()
            # The clue may span several lines when a territory has speaking tubes.
            for _ in range(10):
                if page.locator(".vn-choices").is_visible():
                    break
                page.locator(".vn-box").press("Enter")
            actions = page.locator(".vn-choices .btn")
            assert actions.count() == 2 and actions.first.inner_text().startswith(("Mark desk · ", "Mark speaking tube · "))
            actions.first.click()
            page.wait_for_selector(".world-map-canvas")
            page.keyboard.press("Escape")
            for _ in range(2):
                page.evaluate(f"{W}.travel({W}.find('find','bernoulli-1713'))" if island=="foundations"
                              else f"{W}.travel({W}.find('guardian',0))")
                page.wait_for_selector(".world-dialog:visible")
                page.keyboard.press("Escape")
                assert "1/2 places" in page.locator(".hud-progress").inner_text()
            page.wait_for_timeout(600)
            page.reload()
            page.wait_for_selector(".world-canvas")
            assert "1/2 places" in page.locator(".hud-progress").inner_text()
            page.evaluate(f"{W}.travel({W}.map.objects.find(o=>o.kind==='keeper' && !o.linked && o.unit===0 && o.territory===0))")
            page.wait_for_selector(".world-dialog:visible")
            page.keyboard.press("Escape")
            if page.locator(".world-dialog").is_visible():
                page.keyboard.press("Escape")  # keeper farewell
            assert page.get_by_text("Boss clue",exact=True).is_visible()
            assert not page.locator(".chamber-floor").count()
            # Even two visits and the old riddle quota leave the entrance sealed.
            assert not page.locator(".world-places .door-link").count()
            page.evaluate("""async () => {
                const w=__octopi.world, {island}=w;
                const P=await import('/octopi/game/runtime/progress.js');
                const B=await import('/octopi/game/lib/battle.js');
                for (const k of w.map.objects.filter(o=>o.kind==='keeper'&&!o.linked&&o.territory===0)) {
                  P.progress().lessons[k.id]={done:true};
                  B.creditCommission(P.progress().game.battle,island,k.id);
                }
                for (const p of P.gameView(island).missingPosts)P.fieldAnswer(P.gameView(island),p.id,true);
                w.refreshProgress();
            }""")
            assert page.locator(".world-places .door-link").count() == 1
            page.keyboard.press("m")
            page.locator(".world-map-note .door-link").click()
            page.wait_for_selector(".chamber-floor")
            assert not page.errs, page.errs
            page.close()
        finally:
            server.terminate()

    # ----------------------------------------------- 4. other window sizes, and reduced motion
    server, base, store = serve()
    try:
        for w, hgt in [(820, 1180), (390, 844)]:
            page = open_page(f"{base}#/", w, hgt, has_touch=True)
            box = page.locator("canvas.world-canvas").bounding_box()
            s = st(page)
            check(box["width"] <= w and box["height"] > 250, f"{w}px: the canvas does not fit ({box})")
            check(8 <= box["width"] / s["T"] <= 21, f"{w}px: {box['width'] / s['T']:.1f} tiles across")
            for sel in [".world-where", ".world-tools"]:
                b = page.locator(sel).bounding_box()
                check(b and b["x"] >= 0 and b["x"] + b["width"] <= w + 1, f"{w}px: {sel} runs off the side")
            a, b = page.locator(".world-where").bounding_box(), page.locator(".world-tools").bounding_box()
            check(a["y"] >= b["y"] + b["height"] - 1 or a["x"] + a["width"] <= b["x"] + 1, f"{w}px: the place name and the tools overlap")
            # a tap walks there
            p0 = pos(page)
            page.touchscreen.tap(box["x"] + (p0["x"] + 0.5 - s["cam"]["x"]) * s["T"], box["y"] + (p0["y"] + 3.5 - s["cam"]["y"]) * s["T"])
            page.wait_for_timeout(200)
            settle(page)
            check(pos(page)["y"] != p0["y"] or pos(page)["x"] != p0["x"], f"{w}px: a tap did not walk")
            page.screenshot(path=str(shots / f"world-12-{w}.png"))
            check(not page.errs, f"{w}px: page errors: {page.errs}")
        page = open_page(f"{base}#/", reduced_motion="reduce")
        page.locator("canvas.world-canvas").focus()
        c0 = st(page)["cam"]
        seen = set()
        page.evaluate(f"{W}.walkTo({W}.map.rooms[0].centre.x, {W}.map.rooms[0].centre.y + 1)")
        for _ in range(60):
            c = st(page)["cam"]; seen.add((round(c["x"], 3), round(c["y"], 3)))
            if not page.evaluate(f"{W}.busy()"): break
            page.wait_for_timeout(80)
        facts["reduced motion: views shown over the walk inland"] = len(seen)
        check(len(seen) <= 6, f"with reduced motion the view moved {len(seen)} times: it is scrolling")
        check(len(seen) >= 2 or c0 != st(page)["cam"], "with reduced motion the view never followed the traveller")
        page.screenshot(path=str(shots / "world-13-reduced.png"))
        check(not page.errs, f"reduced motion: page errors: {page.errs}")
    finally:
        server.terminate()

for k, v in facts.items():
    print(f"{k}: {v}")
print("OK" if not problems else "\n".join(problems))
sys.exit(1 if problems else 0)
