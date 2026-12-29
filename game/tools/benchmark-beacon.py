"""Compare identical Broken Beacon draw lists, without reading a player's save."""
import json
import os
from pathlib import Path
import subprocess
import tempfile
from urllib.parse import urljoin

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    server = subprocess.Popen(
        ["node", str(root / "game/server.mjs"), "--ready-file", "-", "--port", "0",
         "--no-idle-exit", "--no-runtime-file"], stdout=subprocess.PIPE, text=True,
        env={**os.environ, "OCTOPI_GAME_STATE_DIR":state})
    try:
        base = json.loads(server.stdout.readline())["url"]
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width":1280, "height":900})
        page.goto(urljoin(base, "/octopi/game/tools/beacon-bench.html"))
        renderer = page.evaluate("""() => {
          const g = document.createElement('canvas').getContext('webgl2');
          const info = g?.getExtension('WEBGL_debug_renderer_info');
          return info ? g.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unreported';
        }""")
        print(json.dumps({"chromium":browser.version,"webgl":renderer}),flush=True)
        for width,reverse in [(1152,False),(390,True)]:
            report = page.evaluate("""async options => {
              const {benchmark}=await import('./beacon-bench.js');
              return benchmark(options);
            }""", {"width":width,"reverse":reverse})
            print(json.dumps(report),flush=True)
        browser.close()
    finally:
        server.terminate()
        server.wait()
