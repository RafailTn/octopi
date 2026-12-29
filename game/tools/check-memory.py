"""Look for retained world and dialog instances after repeated scene transitions."""
import json, os, subprocess, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    server = subprocess.Popen(['node', str(root/'game/server.mjs'), '--ready-file', '-', '--port', '0',
                               '--no-runtime-file', '--no-idle-exit'], stdout=subprocess.PIPE,
                              text=True, env={**os.environ,'OCTOPI_GAME_STATE_DIR':state})
    try:
        url=json.loads(server.stdout.readline())['url']
        page=pw.chromium.launch().new_page(reduced_motion='reduce',bypass_csp=True)
        page.set_default_timeout(6000)
        cdp=page.context.new_cdp_session(page)
        page.goto(url+'?test#/world')
        samples=[]
        for i in range(16):
            page.wait_for_function("!!document.querySelector('.world-canvas')")
            page.evaluate("document.querySelector('.world-tools button:last-child').click()")
            page.locator('.sounding-desk').wait_for()
            page.keyboard.press('Escape')
            page.evaluate("document.querySelector('.world-tools button:nth-child(2)').click()")
            page.wait_for_function("!!document.querySelector('.journal')")
            page.keyboard.press('Escape')
            page.wait_for_function("!!document.querySelector('.world-canvas')")
            page.wait_for_timeout(200)
            if i%3==0:
                cdp.send('Runtime.discardConsoleEntries')
                cdp.send('HeapProfiler.collectGarbage')
                stats=cdp.send('Memory.getDOMCounters')
                stats['jsMiB']=round(cdp.send('Runtime.getHeapUsage')['usedSize']/1048576,2)
                samples.append(stats)
        print(samples,flush=True)
        if os.environ.get('OCTOPI_HEAP'):
            with open(os.environ['OCTOPI_HEAP'],'w') as stream:
                cdp.on('HeapProfiler.addHeapSnapshotChunk',lambda part:stream.write(part['chunk']))
                cdp.send('HeapProfiler.takeHeapSnapshot')
        for key in ('nodes','jsEventListeners','jsMiB'):
            assert samples[-1][key] <= max(s[key] for s in samples[1:3])*1.25, key
        assert page.locator('.world-canvas').count()==1
        assert not page.locator('dialog[open]').count()
        assert not page.evaluate('window.__octopi.errors')
    finally:
        server.terminate()
        server.wait()
