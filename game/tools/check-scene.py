"""End-to-end check of riddles inside the world: a keeper's lesson, a mob's
review and a guardian's checkpoint all play in the scene over the island,
without changing the route or unmounting the world. Screenshots of a spoken
explanation, a question, a widget step and wrong-answer feedback go to shots/.

Run:  .pixi/envs/default/bin/python game/tools/check-scene.py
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
LESSON = "f01-randomness"
state = pathlib.Path(tempfile.mkdtemp(prefix="octopi-scene-"))
today = datetime.date.today().isoformat()
(state / "octopi-game").mkdir()
store = state / "octopi-game" / "progress.json"
# f02 and f03 done with riddles due, so a mob stands in the first district.
done = {l: {"done": True, "completedAt": today, "lastAt": today, "best": 1, "runs": 1, "step": 0} for l in ["f02-conditional", "f03-discrete"]}
store.write_text(json.dumps({"version": 1, "xp": 0, "days": {}, "lessons": done,
                             "review": {f"{l}#{k}": {"box": 2, "due": "2000-01-01"} for l in done for k in (3, 4)}}))
env = {**os.environ, "XDG_STATE_HOME": str(state)}
server = subprocess.Popen(["/usr/bin/node", str(ROOT / "game/server.mjs"), "--ready-file", "-", "--no-idle-exit", "--port", "0", "--no-runtime-file"], stdout=subprocess.PIPE, text=True, env=env)
base = json.loads(server.stdout.readline())["url"]
shots = pathlib.Path(os.environ.get("OCTOPI_TEST_SHOTS", ROOT / "shots"))
shots.mkdir(exist_ok=True)
problems = []
read = lambda: json.loads(store.read_text())

try:
    with sync_playwright() as pw:
        page = pw.chromium.launch().new_context(viewport={"width": 1280, "height": 900}, bypass_csp=True).new_page()
        errs = []
        page.on("pageerror", lambda e: errs.append(str(e)))
        page.goto(f"{base}#/"); page.wait_for_function("window.__octopi && window.__octopi.ready === true", timeout=20000); page.wait_for_timeout(600)
        if page.locator(".traveller-picker").count():
            page.locator(".traveller-picker .female").click()
            page.wait_for_selector(".world-canvas")
            page.wait_for_timeout(300)
        w = "window.__octopi.world"
        route = lambda: page.evaluate("location.hash")

        def through_dialog(click_primary=True):
            """Click through a world dialog's lines, then its primary choice."""
            page.wait_for_selector(".world-dialog:not([hidden])", timeout=8000)
            for _ in range(30):
                if page.locator(".vn-choices").is_visible(): break
                page.locator(".world-dialog .vn-box").click(position={"x": 30, "y": 30}); page.wait_for_timeout(50)
            if click_primary: page.locator(".vn-choices .btn.primary").first.click()

        def play_scene(limit=60, shots_at=None):
            """Answer every step in the scene. Returns the number of steps."""
            k = 0
            page.wait_for_function("Boolean(window.__octopi.player)", timeout=10000)
            while page.evaluate("Boolean(window.__octopi.player)") and k < limit:
                page.wait_for_function("!window.__octopi.player || window.__octopi.view()", timeout=20000)
                if not page.evaluate("Boolean(window.__octopi.player)"): break
                kind = page.evaluate("window.__octopi.view().step.kind")
                if page.evaluate("window.__octopi.player.game.mode === 'review'"):
                    assert page.evaluate("window.__octopi.player.speaker.kind === 'creature'")
                    assert not page.locator(".scene-lesson .scene-figure").count()
                fig = page.evaluate("Boolean(window.__octopi.view().step.widget)")
                if shots_at is not None:
                    tag = "talk" if page.evaluate("document.querySelector('.scene-lesson').classList.contains('talking')") else "widget" if fig else kind
                    if tag not in shots_at:
                        page.wait_for_timeout(1500); page.screenshot(path=str(shots / f"scene-{tag}.png")); shots_at.add(tag)
                    if kind in ("choice", "numeric") and "wrong" not in shots_at:
                        if page.evaluate("window.__octopi.view().autoWrong()"):
                            page.wait_for_timeout(1500); page.screenshot(path=str(shots / "scene-wrong.png")); shots_at.add("wrong")
                if not page.evaluate("window.__octopi.view().passed"):
                    page.evaluate("window.__octopi.view().autoSolve()")
                page.evaluate("window.__octopi.player.primary()")
                page.wait_for_timeout(60)
                k += 1
            return k

        # 1. a keeper: greeting dialog, the lesson in the scene, the finish dialog
        page.evaluate(f"window.originalWorld = {w}; void 0")
        page.evaluate(f"{w}.travel({w}.find('keeper', '{LESSON}'))")
        through_dialog()
        page.wait_for_selector(".scene:not([hidden]) .scene-lesson", timeout=8000)
        standing = page.evaluate(f"{w}.state()")
        if route() not in ("", "#/"): problems.append(f"the lesson changed the route to {route()}")
        n = play_scene(shots_at=set())
        print(f"lesson steps in the scene: {n}")
        if not page.evaluate(f"Boolean({w})"): problems.append("the world was unmounted during the lesson")
        page.wait_for_timeout(1200)   # saves are batched
        if not read()["lessons"].get(LESSON, {}).get("done"): problems.append("the lesson was not recorded as done")
        page.wait_for_selector(".world-dialog:not([hidden])", timeout=8000)
        through_dialog(click_primary=False)
        labels = page.locator(".vn-choices .btn").all_inner_texts()
        print("finish choices:", labels)
        assert f"Visit the Tide Pool · {read()['game']['gacha']['ink']} ink" in labels
        if not any("Back to the island" in l for l in labels): problems.append("the finish dialog has no way back to the island")
        page.screenshot(path=str(shots / "scene-finish.png"))
        report = page.locator(".vn-choices .voyage-result")
        assert "unaided on the first try" in report.inner_text()
        newly_due = min(v["due"] for k, v in read()["review"].items() if k.startswith(LESSON+"#"))
        interval = (datetime.date.fromisoformat(newly_due) - datetime.date.fromisoformat(today)).days
        expected = "tomorrow" if interval == 1 else f"in {interval} days"
        assert "the first "+expected in report.inner_text(), report.inner_text()
        sources = report.locator("details")
        sources.locator("summary").press("Enter")
        assert sources.locator("li").first.is_visible()
        sources.locator("summary").press("Space")
        assert not sources.locator("li").first.is_visible()
        page.set_viewport_size({"width":390,"height":844})
        box = page.locator(".world-dialog .vn-box")
        assert box.evaluate("el=>el.scrollWidth<=el.clientWidth+1")
        page.screenshot(path=str(shots / "scene-finish-phone.png"))
        page.set_viewport_size({"width":1280,"height":900})
        debrief = page.locator(".vn-choices .pilot-debrief")
        debrief.locator("summary").press("Enter")
        debrief.locator(".debrief-lever").press("Space")
        assert "fair coin" in debrief.locator(".debrief-note").inner_text()
        assert page.evaluate(f"{w}.dialogOpen()")
        page.screenshot(path=str(shots / "scene-signal.png"))
        page.locator(".vn-choices .btn", has_text="Back to the island").click(); page.wait_for_timeout(800)
        assert page.evaluate(f"{w} === window.originalWorld")
        after = page.evaluate(f"{w}.state()")
        assert all(after[k] == standing[k] for k in ("x", "y", "face"))

        # 2. a mob's review encounter
        mob = page.evaluate(f"(() => {{ const m = {w}.actors.find(a => a.kind === 'creature'); return m ? {{ x: m.x, y: m.y }} : null }})()")
        if not mob: problems.append("no mob carrying due riddles stood on the island")
        else:
            page.evaluate(f"{w}.travel({w}.actors.find(a => a.kind === 'creature'))")
            mob_name = page.locator(".world-dialog:not([hidden]) .vn-name").inner_text()
            through_dialog()
            standing = page.evaluate(f"{w}.state()")
            k = play_scene()
            print(f"review riddles in the scene: {k}")
            if route() not in ("", "#/"): problems.append(f"the review changed the route to {route()}")
            page.wait_for_selector(".world-dialog:not([hidden])", timeout=8000)
            through_dialog(click_primary=False)
            assert page.locator(".world-dialog .vn-name").inner_text() == mob_name
            page.locator(".vn-choices .btn", has_text="Back to the island").click(); page.wait_for_timeout(1500)
            assert page.evaluate(f"{w} === window.originalWorld")
            after = page.evaluate(f"{w}.state()")
            assert all(after[k] == standing[k] for k in ("x", "y", "face", "cam"))
            if any(v["due"] == "2000-01-01" for v in read()["review"].values()): problems.append("the review answers were not recorded")

        # 3. a remote keeper writes the greeting and the farewell.
        page.evaluate("""async () => {
            const P = await import('/octopi/game/runtime/progress.js');
            const {findTrack}=await import('/octopi/content/course.js');
            for(const {id} of findTrack('foundations').units[0].lessons)P.progress().lessons[id]={done:true};
            P.progress().game.battle.foes.foundations.monster=2;
            P.recordCheckpoint('foundations/0', 8, 8);
            window.__octopi.world.refreshProgress();
        }""")
        page.wait_for_function(f"{w} && !{w}.busy()")
        page.evaluate(f"{w}.travel({w}.find('keeper', 'f09-power'))")
        dialog = page.locator(".world-dialog:not([hidden])")
        line = dialog.locator(".vn-box > [aria-live]")
        assert "unmanned desk" in line.text_content()
        assert dialog.locator(".vn-name").inner_text() == "Old Turtle"
        for _ in range(2):
            if "unmanned desk" not in line.text_content(): break
            dialog.locator(".vn-box").click(position={"x":30, "y":30})
        assert "Your letter came in on the tide" in line.text_content()
        through_dialog(click_primary=False)
        dialog.get_by_role("button", name="Not now", exact=True).click()
        assert "write when you like" in line.text_content()
        problems += [f"page error: {e}" for e in errs]
finally:
    server.kill()

if problems:
    print("PROBLEMS:"); [print(" -", p) for p in problems]; sys.exit(1)
print("OK")
