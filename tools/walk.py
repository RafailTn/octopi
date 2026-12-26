"""Walks every step of every available lesson in a headless browser.

For each step: submit a wrong answer and check that wrong-answer feedback
appears, then the right answer, then continue. Fails on any console error or
page error. Optionally saves a screenshot of every step.

    pixi run python tools/walk.py                 all available lessons
    pixi run python tools/walk.py r08 f01         ids containing these strings
    pixi run python tools/walk.py --shots r08     also write shots/<id>-<step>.png
    pixi run python tools/walk.py --light r08     use a light palette
    pixi run python tools/walk.py --home          only screenshot the course map
    pixi run python tools/walk.py --narrow r08    720px-wide viewport (stacked layout)
    pixi run python tools/walk.py --intro r08     also screenshot the lesson's intro screen
"""
import json
import pathlib
import subprocess
import sys
import urllib.parse

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
args = [a for a in sys.argv[1:] if not a.startswith("--")]
flags = {a for a in sys.argv[1:] if a.startswith("--")}
SHOTS = "--shots" in flags or "--home" in flags
LIGHT = {
    "mode": "light", "background": "#eff1f5", "dark_background": "#e6e9ef", "darker_background": "#dce0e8",
    "lighter_background": "#ccd0da", "selection": "#bcc0cc", "foreground": "#4c4f69", "bright_foreground": "#1e2030",
    "dark_foreground": "#6c6f85", "accent": "#1e66f5", "muted": "#8c8fa1", "red": "#d20f39", "green": "#40a02b",
    "yellow": "#df8e1d", "blue": "#1e66f5", "magenta": "#8839ef", "cyan": "#179299", "orange": "#fe640b",
}

server = subprocess.Popen(
    ["/usr/bin/node", str(ROOT / "server" / "server.mjs"), "--ready-file", "-", "--no-idle-exit", "--port", "0", "--no-runtime-file"],
    stdout=subprocess.PIPE, text=True,
)
base = json.loads(server.stdout.readline())["url"]
palette = "&palette=" + urllib.parse.quote(json.dumps(LIGHT)) if "--light" in flags else ""
suffix = ("-light" if "--light" in flags else "") + ("-narrow" if "--narrow" in flags else "")
WIDTH = 720 if "--narrow" in flags else 1280
shots = ROOT / "shots"
if SHOTS:
    shots.mkdir(exist_ok=True)

available = json.loads((ROOT / "content" / "available.json").read_text())
if args:
    # named lessons are walked whether or not they have been validated yet
    on_disk = sorted(p.stem for p in (ROOT / "content" / "lessons").glob("*/*.js"))
    targets = [i for i in on_disk if any(i.startswith(a) for a in args)]
    extra = "&all=1"
else:
    targets = list(available)
    extra = ""
failures = []
total_steps = 0

try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_context(viewport={"width": WIDTH, "height": 900}, bypass_csp=True).new_page()
        console_errors = []
        page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: console_errors.append(str(e)))

        def wait_ready():
            page.wait_for_function("window.__octopi && window.__octopi.ready === true", timeout=20000)

        page.goto(f"{base}?test=1{extra}#/{palette}")
        wait_ready()
        if SHOTS:
            page.screenshot(path=str(shots / f"home{suffix}.png"), full_page=True)
        if "--home" in flags:
            targets = []

        for lid in targets:
            console_errors.clear()
            if "--intro" in flags:
                page.goto(f"{base}?test=1&intro=1{extra}#/lesson/{lid}{palette}")
                page.reload()
                wait_ready()
                page.screenshot(path=str(shots / f"{lid}-00-intro{suffix}.png"), full_page=True)
            page.goto(f"{base}?test=1{extra}#/lesson/{lid}{palette}")
            page.reload()
            wait_ready()
            n = page.evaluate("window.__octopi.player ? window.__octopi.player.items.length : 0")
            if not n:
                failures.append(f"{lid}: lesson did not open ({page.evaluate('window.__octopi.errors')})")
                continue
            for i in range(n):
                total_steps += 1
                where = f"{lid} step {i + 1}"
                info = page.evaluate("(() => { const v = window.__octopi.view(); return { kind: v.step.kind, index: window.__octopi.player.pos, passed: v.passed, graded: v.graded }; })()")
                if info["index"] != i:
                    failures.append(f"{where}: player is on step {info['index'] + 1}")
                    break
                if SHOTS:
                    page.wait_for_timeout(120)
                    page.screenshot(path=str(shots / f"{lid}-{i + 1:02d}{suffix}.png"), full_page=True)
                if info["graded"]:
                    w = page.evaluate("window.__octopi.view().autoWrong()")
                    if w is None:
                        failures.append(f"{where}: no wrong answer could be submitted")
                    elif w["ok"]:
                        failures.append(f"{where}: a wrong answer was accepted")
                    elif not page.locator(".feedback.wrong").count():
                        failures.append(f"{where}: no wrong-answer feedback shown")
                    elif len(page.locator(".feedback.wrong .feedback-body").inner_text().strip()) < 12:
                        failures.append(f"{where}: wrong-answer feedback is empty")
                    if SHOTS and info["kind"] != "choice":
                        page.wait_for_timeout(220)
                        page.screenshot(path=str(shots / f"{lid}-{i + 1:02d}-wrong{suffix}.png"), full_page=True)
                if not info["passed"]:
                    s = page.evaluate("window.__octopi.view().autoSolve()")
                    if not s or not s.get("ok"):
                        failures.append(f"{where} ({info['kind']}): the solution did not pass")
                        break
                    if info["kind"] in ("explore", "choice", "numeric", "predict", "order", "table", "interact", "example", "recall"):
                        fb = page.locator(".step-feedback .feedback-body")
                        if not fb.count() or len(fb.first.inner_text().strip()) < 12:
                            failures.append(f"{where} ({info['kind']}): no explanation shown after the right answer")
                    if SHOTS:
                        page.wait_for_timeout(80)
                        page.screenshot(path=str(shots / f"{lid}-{i + 1:02d}-done{suffix}.png"), full_page=True)
                # layout: nothing wider than the viewport, no clipped maths
                overflow = page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 2")
                if overflow:
                    failures.append(f"{where}: page overflows horizontally")
                if page.locator(".math-error").count():
                    failures.append(f"{where}: a formula failed to render")
                page.evaluate("window.__octopi.player.primary()")
                page.wait_for_timeout(30)
            else:
                if not page.locator(".finish").count():
                    failures.append(f"{lid}: no completion screen after the last step")
                elif SHOTS:
                    page.screenshot(path=str(shots / f"{lid}-finish{suffix}.png"))
            errs = page.evaluate("window.__octopi.errors") + console_errors
            if errs:
                failures.append(f"{lid}: errors: {errs[:3]}")
            print(("✗ " if any(f.startswith(lid) for f in failures) else "✓ ") + lid, flush=True)
        browser.close()
finally:
    server.terminate()

print(f"\n{len(targets)} lessons, {total_steps} steps walked, {len(failures)} problems.")
for f in failures:
    print("  " + f)
sys.exit(1 if failures else 0)
