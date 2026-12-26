"""End-to-end check of the standalone game, against a throwaway state
directory: migration from the old format, spaced review, gate guardians, the
warm-up before a lesson, lesson completion, a unit checkpoint and the world.
Adapted from tools/check-review.py; runs game/server.mjs.

Run:  .pixi/envs/default/bin/python game/tools/check-game.py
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
LESSON = "f08-pvalue"
state = pathlib.Path(tempfile.mkdtemp(prefix="octopi-state-"))
today = datetime.date.today().isoformat()
(state / "octopi-game").mkdir()
store = state / "octopi-game" / "progress.json"
# A version-1 file: points, a streak, review items keyed by step position.
store.write_text(json.dumps({
    "version": 1, "xp": 40, "days": {today: 13},
    "lessons": {LESSON: {"done": True, "completedAt": today, "lastAt": today, "best": 1, "runs": 1, "step": 0},
                "r08-bh-fdr": {"done": True, "completedAt": today, "best": 1, "runs": 1, "step": 0}},
    "review": {f"{LESSON}#3": {"box": 2, "due": today}},
}))
env = {**os.environ, "XDG_STATE_HOME": str(state)}
server = subprocess.Popen(["/usr/bin/node", str(ROOT / "game/server.mjs"), "--ready-file", "-", "--no-idle-exit", "--port", "0", "--no-runtime-file"], stdout=subprocess.PIPE, text=True, env=env)
base = json.loads(server.stdout.readline())["url"]
shots = pathlib.Path(os.environ.get("OCTOPI_TEST_SHOTS", ROOT / "shots"))
shots.mkdir(exist_ok=True)
problems = []
read = lambda: json.loads(store.read_text())


def due_all():
    s = read()
    for v in s["review"].values():
        v["due"] = "2000-01-01"
    store.write_text(json.dumps(s))


try:
    with sync_playwright() as pw:
        page = pw.chromium.launch().new_context(viewport={"width": 1280, "height": 900}, bypass_csp=True).new_page()
        errs = []
        page.on("pageerror", lambda e: errs.append(str(e)))
        ready = lambda: page.wait_for_function("window.__octopi && window.__octopi.ready === true", timeout=20000)
        player = lambda: page.evaluate("Boolean(window.__octopi.player)")

        def run_session(limit=40):
            """Answer every step of the session on screen. Returns the number answered."""
            k = 0
            while player() and k < limit:
                page.wait_for_function("!window.__octopi.player || window.__octopi.view()", timeout=20000)
                if not player():
                    break
                if not page.evaluate("window.__octopi.view().passed"):
                    page.evaluate("window.__octopi.view().autoSolve()")
                page.evaluate("window.__octopi.player.primary()")
                page.wait_for_timeout(60)
                k += 1
            return k

        # 1. migration: done flags kept, the retired lesson dropped, review rebuilt from step ids
        page.goto(f"{base}#/atlas"); ready(); page.wait_for_timeout(500)
        s = read()
        if s.get("version") != 2: problems.append("progress was not migrated to version 2")
        if not s["lessons"].get(LESSON, {}).get("done"): problems.append("migration lost a finished lesson")
        if "r08-bh-fdr" in s["lessons"]: problems.append("migration kept a lesson that left the course")
        if "xp" in s: problems.append("points survived the migration")
        if not (s.get("game") or {}).get("battle"): problems.append("no game state after the migration")
        keys = list(s["review"])
        if not keys or any("#" not in k or k.split("#")[1].isdigit() for k in keys): problems.append(f"review items were not rebuilt from step ids: {keys[:3]}")
        page.screenshot(path=str(shots / "home-progress.png"))

        # 1b. gate guardians: the second Foundations district is barred until the first checkpoint is passed at 80%,
        # even for a lesson finished before (strict lock), and opens once it is
        page.goto(f"{base}#/lesson/{LESSON}"); ready(); page.wait_for_timeout(200)
        if "barred" not in page.locator("h1").inner_text(): problems.append("a lesson behind an unpassed guardian was not locked")
        page.evaluate("import('/octopi/game/runtime/progress.js').then(P => P.recordCheckpoint('foundations/0', 9, 10))")
        page.wait_for_timeout(300)
        page.goto(f"{base}#/atlas"); ready()
        page.goto(f"{base}#/lesson/{LESSON}"); ready(); page.wait_for_timeout(200)
        if page.locator("h1").count() and "barred" in page.locator("h1").inner_text(): problems.append("passing the checkpoint did not open the next district")
        if (read().get("checkpoints") or {}).get("foundations/0", {}).get("best", 0) < 0.8: problems.append("the passed checkpoint was not saved")

        # 2. a review session reschedules what it asks
        page.goto(f"{base}#/review"); ready(); page.wait_for_timeout(200)
        page.screenshot(path=str(shots / "review-01.png"), full_page=True)
        answered = run_session()
        page.wait_for_timeout(500)
        page.screenshot(path=str(shots / "review-done.png"))
        after = read()
        still = [k for k, v in after["review"].items() if v["due"] <= today]
        print(f"review items: {len(keys)}, answered: {answered}, still due: {len(still)}")
        if answered == 0: problems.append("review session showed no questions")
        if len(still) >= len(keys): problems.append("answering reviews did not reschedule them")
        if not (state / "octopi-game" / "progress.json.bak").exists(): problems.append("no backup file written")
        game = after.get("game") or {}
        if not game.get("battle", {}).get("total"): problems.append("review answers dealt no damage")
        if not game.get("gacha", {}).get("ink"): problems.append("review answers earned no ink")
        print(f"damage dealt: {game.get('battle', {}).get('total')}, ink: {game.get('gacha', {}).get('ink')}")

        # 3. the intro offers a warm-up from other lessons, then the lesson runs and is recorded
        due_all()
        available = json.loads((ROOT / "content" / "available.json").read_text())
        other = next(i for i in available if i != LESSON)
        page.goto(f"{base}#/lesson/{other}"); page.reload(); ready()
        page.screenshot(path=str(shots / "intro-warmup.png"))
        start = page.locator(".intro-actions .btn.primary")
        if not start.count() or "warm-up" not in start.inner_text(): problems.append("intro did not offer a warm-up")
        else:
            start.click(); page.wait_for_timeout(300)
            if "Warm-up" not in page.locator(".lesson-name").inner_text(): problems.append("warm-up did not start")
            page.screenshot(path=str(shots / "warmup-01.png"))
            n = run_session(3)
            page.wait_for_timeout(300)
            if not player(): problems.append("lesson did not start after the warm-up")
            run_session(40)
            page.wait_for_timeout(500)
            page.screenshot(path=str(shots / "lesson-finish.png"))
            s = read()
            if not s["lessons"].get(other, {}).get("done"): problems.append("lesson completion was not saved")
            if not any(k.startswith(other + "#") for k in s["review"]): problems.append("finished lesson queued nothing for review")
            if (s.get("game") or {}).get("gacha", {}).get("ink", 0) < 10: problems.append("the first finished lesson did not leave ink for a pull")
            print(f"warm-up questions: {n}; {other} done; review items now {len(s['review'])}")

        # 4. a unit checkpoint
        page.goto(f"{base}#/checkpoint/foundations/1"); ready(); page.wait_for_timeout(300)
        if not player(): problems.append("checkpoint did not open")
        else:
            page.screenshot(path=str(shots / "checkpoint-01.png"))
            n = run_session()
            page.wait_for_timeout(500)
            if not read()["checkpoints"].get("foundations/1"): problems.append("checkpoint result was not saved")
            print(f"checkpoint questions: {n}")
        page.goto(f"{base}#/atlas"); page.reload(); ready()
        page.screenshot(path=str(shots / "home-after.png"), full_page=True)

        # 5. the world: #/ opens the island, a keeper opens its lesson, the position is kept
        page.goto(f"{base}#/"); page.reload(); ready(); page.wait_for_timeout(300)
        w = "window.__octopi.world"
        if not page.evaluate(f"Boolean({w})"): problems.append("#/ did not open the world")
        else:
            page.evaluate(f"{w}.travel({w}.find('keeper', '{LESSON}'))"); page.wait_for_timeout(300)
            if LESSON not in page.evaluate("document.querySelector('.world-dialog')?.innerText || ''") and "p-value" not in page.locator(".world-dialog h2").inner_text():
                problems.append("talking to a keeper did not open its dialog")
            pos = page.evaluate(f"{w}.pos()")
            page.locator(".world-dialog .btn.primary").click(); ready()
            if page.evaluate("window.__octopi.route") != f"/lesson/{LESSON}": problems.append("the keeper's button did not open the lesson")
            page.goto(f"{base}#/"); ready(); page.wait_for_timeout(300)
            if page.evaluate(f"{w}.pos()") != pos: problems.append("the world did not keep Octopi's position")
            if (read().get("game") or {}).get("world", {}).get("x") != pos["x"]: problems.append("the world position was not saved")
            page.screenshot(path=str(shots / "world.png"))
        problems += [f"page error: {e}" for e in errs]
        problems += [f"app error: {e}" for e in page.evaluate("window.__octopi.errors")]
finally:
    server.terminate()
print("OK" if not problems else "\n".join(problems))
sys.exit(1 if problems else 0)
