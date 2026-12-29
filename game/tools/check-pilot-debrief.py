"""Check reversible post-lesson comparisons in a disposable browser session."""
from pathlib import Path
import tempfile, os, subprocess, json

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
ids = ["f01-randomness", "f02-conditional", "f03-discrete", "f04-continuous", "f05-summaries"]
with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    server = subprocess.Popen(
        ["node", str(root / "game/server.mjs"), "--ready-file", "-", "--port", "0",
         "--no-runtime-file", "--no-idle-exit"],
        env={**os.environ, "OCTOPI_GAME_STATE_DIR":state}, stdout=subprocess.PIPE, text=True)
    try:
        base = json.loads(server.stdout.readline())["url"]
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width":390, "height":820},has_touch=True,reduced_motion="reduce")
        page.set_default_timeout(10000)
        errors=[]
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(base+"?test#/journal")
        page.wait_for_selector(".journal")
        page.evaluate("""async ids=>{
            const P=await import('/octopi/game/runtime/progress.js');
            const {pilotDebrief}=await import('/octopi/game/lib/pilot-debrief.js');
            const {clearSignal}=await import('/octopi/game/lib/lesson-instruments.js');
            clearSignal();
            if(ids.some(id=>pilotDebrief(id))) throw Error('unearned comparison');
            const state=P.progress();
            for(const id of ids) state.lessons[id]={done:true};
            state.lessons['f06-sampling-variation']={done:true};
            if(pilotDebrief('f06-sampling-variation')) throw Error('wrong district');
            window.mountNotes = () => {
                const shelf=document.createElement('section');
                shelf.className='finish';
                document.body.replaceChildren(shelf);
                window.snapshot = JSON.stringify(state);
                for(const id of ids) shelf.append(pilotDebrief(id));
            };
            window.mountNotes();
        }""", ids)
        assert page.locator(".debrief-reel").count()==1
        for id in ids:
            box=page.locator(f'.pilot-debrief[data-lesson="{id}"]')
            box.locator("summary").press("Enter")
            lever=box.locator('.debrief-lever')
            original=box.inner_text()
            lever.tap()
            assert lever.get_attribute('aria-pressed')=='true'
            assert box.inner_text()!=original
            assert box.evaluate("e=>e.scrollWidth<=e.clientWidth+1")
            if id==ids[2]: assert "suggests asking" in box.inner_text()
            if id==ids[4]: assert "recovered tag" not in box.inner_text()
            lever.press('Space')
            assert box.inner_text()==original
        assert page.evaluate("import('/octopi/game/runtime/progress.js').then(P=>window.snapshot===JSON.stringify(P.progress()))")
        page.evaluate("""async ()=>{
            const P=await import('/octopi/game/runtime/progress.js');
            P.quests().stories={done:{'voyage/chart':true,'voyage/wreckage':true}};
            P.progress().game.battle.foes.foundations.monster=2;
            window.mountNotes();
        }""")
        for id,phrase in zip(ids[1:],["shutters","I was lucky","keel stamps","recovered tag"]):
            box=page.locator(f'.pilot-debrief[data-lesson="{id}"]')
            box.locator("summary").tap()
            box.locator('.debrief-lever').press('Enter')
            assert phrase in box.inner_text(),box.inner_text()
        assert page.evaluate("import('/octopi/game/runtime/progress.js').then(P=>window.snapshot===JSON.stringify(P.progress()))")
        # A fresh commission has its own live course context. No practice run
        # is selected, so the initial seeded watch is available after recall.
        page.goto("about:blank")
        page.goto(base+"?test#/lesson/f01-randomness")
        page.wait_for_selector(".step")
        for _ in range(40):
            if not page.evaluate("!!window.__octopi.player"): break
            assert not page.locator(".pilot-debrief").count()
            page.evaluate("""async () => {
                const p=window.__octopi.player;
                if(!p.view.passed && !p.view.autoSolve().ok) throw Error('step '+p.index);
                p.primary();
                await p.ready;
            }""")
        page.locator(".finish .pilot-debrief summary").press("Enter")
        assert page.locator(".debrief-reel").count()==2
        assert 'first run' in page.locator(".debrief-reel").last.inner_text()
        assert not errors,errors
        print('Five reversible comparisons, absent practice strip, early/late evidence and unchanged saves passed')
    finally:
        server.terminate()
