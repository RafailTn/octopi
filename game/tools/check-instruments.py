"""Exercise the pilot instruments and interrupted scoring on a disposable save."""
import json
import os
from pathlib import Path
import subprocess
import tempfile

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
shots = Path(os.environ.get("OCTOPI_TEST_SHOTS", root / "shots"))
shots.mkdir(exist_ok=True, parents=True)
pilots = {
    "f01-randomness": ("fnplot", "500 flips"),
    "f02-conditional": ("icons", "corrupt, flagged"),
    "f03-discrete": ("dist", "Raise threshold"),
    "f04-continuous": ("dist", "A −1 cm"),
    "f05-summaries": ("fnplot", "Pay out 5"),
    "mm02-matrices": ("linmap", "Right →"),
    "m08-ppc": ("sim", "Fire 1,000 replicas"),
    "c10-backdoor": ("dag", "Adjust for M"),
}
P = "import('/octopi/game/runtime/progress.js')"
advance = """async () => {
    const p = window.__octopi.player;
    if (!p) return;
    if (!p.view.passed && !p.view.autoSolve().ok) throw Error('Could not solve '+p.index);
    p.primary();
    await p.ready;
}"""
with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    server = subprocess.Popen(["node", str(root / "game/server.mjs"), "--ready-file", "-",
                               "--port", "0", "--no-runtime-file", "--no-idle-exit"],
                              env={**os.environ, "OCTOPI_GAME_STATE_DIR":state},
                              stdout=subprocess.PIPE, text=True)
    try:
        base = json.loads(server.stdout.readline())["url"]
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width":1280, "height":900}, has_touch=True, bypass_csp=True, reduced_motion="reduce")
        page.set_default_timeout(12000)
        errors = []
        page.on("pageerror", lambda e: (errors.append(str(e)), print(e, flush=True)))
        page.on("response", lambda r: print(r.status, r.url, flush=True) if r.status >= 400 else None)
        page.on("console", lambda m: print(m.text, flush=True) if m.type == "error" else None)

        def ready():
            page.wait_for_function("window.__octopi?.ready && !!window.__octopi?.view?.()")

        for lesson, (device, action) in pilots.items():
            page.goto(f"{base}?test#/lesson/{lesson}")
            ready()
            page.wait_for_function("id=>window.__octopi?.player?.lesson?.id===id", arg=lesson)
            for _ in range(10):
                if page.locator(f'[data-device="{device}"]').count():
                    break
                page.evaluate(advance)
            instrument = page.locator(f'[data-device="{device}"]')
            instrument.wait_for()
            for width in [1280,390]:
                page.set_viewport_size({"width":width,"height":844})
                page.wait_for_timeout(100)
                assert instrument.evaluate("e=>e.scrollWidth<=e.clientWidth+1"), (lesson,width)
                page.screenshot(path=shots/f"{lesson}-{width}.png", full_page=True)
            pin = instrument.get_by_text("Pin setting", exact=True)
            if pin.count():
                pin.tap()
            instrument.get_by_role("button", name=action).first.tap()
            if pin.count():
                instrument.get_by_text("Swap settings",exact=True).tap()
                instrument.get_by_text("Swap settings",exact=True).tap()
            if lesson == "f01-randomness":
                assert page.evaluate("window.__octopi.view().wstate.n") == 500
                watch = instrument.get_by_role("button", name="Watch B")
                watch.focus()
                page.keyboard.press("Enter")
                assert page.evaluate("""async () => {
                    const {currentSignal,clearSignal} = await import('/octopi/game/lib/lesson-instruments.js');
                    const {RNG} = await import('/octopi/engine/rng.js');
                    const rng = new RNG('f01-run-'+window.__octopi.view().wstate.again+'-1');
                    const signal = currentSignal();
                    clearSignal();
                    return signal.length === 16 && signal.every(v => v===rng.bernoulli(0.5)) && currentSignal()===null;
                }""")
            if lesson == "f02-conditional":
                assert "18 manuscripts" in instrument.inner_text()
                instrument.get_by_role("button", name="intact, flagged").tap()
                assert "67 manuscripts" in instrument.inner_text()
                instrument.get_by_role("button", name="corrupt, flagged").tap()
                assert "49 manuscripts" in instrument.inner_text()
            if lesson == "f03-discrete": assert "At least 3 correct" in instrument.inner_text()
            if lesson == "f04-continuous": assert "A 165 cm" in instrument.inner_text()
            if lesson == "f05-summaries": assert "mean 0.714" in instrument.inner_text()
            if lesson == "m08-ppc": assert "1000 runs" in instrument.inner_text()
            if lesson == "c10-backdoor": assert "Controls held fixed · M" in instrument.inner_text()
            while page.evaluate("!!window.__octopi.player"):
                if page.locator('[data-device="plates"]').count():
                    page.get_by_text("Trace (0, 1)",exact=True).tap()
                    assert page.locator(".beam-column").count()==2
                page.evaluate(advance)
            assert not page.evaluate("window.__octopi.errors"), lesson
            print("Passed",lesson,flush=True)

        # Run both coastal sites with isolated journal callbacks. Place the
        # first four casts in reverse order to exercise the seed mapping.
        for site in ["long-run","two-nets"]:
            page.evaluate("""async id => {
                const {openSite,SITES} = await import('/octopi/game/lib/fieldwork/index.js');
                const host = document.createElement('div');
                document.body.replaceChildren(host);
                window.recorded = [];
                openSite(host,SITES.find(s=>s.id===id),{state:{},lessonDone:()=>true,
                    close:()=>host.remove(),record:e=>window.recorded.push(e)});
            }""",site)
            answer = page.locator(".field-options button:enabled")
            answer.first.tap()
            primary = page.locator(".field-row .btn.primary:enabled")
            if site == "long-run":
                for _ in range(3):
                    primary.first.tap()
                assert page.evaluate("""async () => {
                    const {longRun} = await import('/octopi/game/lib/fieldwork/models.js');
                    const {running}=longRun('long-run#0');
                    return [...document.querySelectorAll('.wave-register meter')].every((m,i)=>m.value===running[10**(i+1)-1]);
                }""")
            else:
                for i in [3,2,1,0]:
                    page.locator(".net-rack button").nth(i).tap()
                assert page.evaluate("""async () => {
                    const {castNet} = await import('/octopi/game/lib/fieldwork/models.js');
                    return [...document.querySelectorAll('.net-rack button')].every((b,i)=>{
                        const r=castNet('two-nets#0#'+i+'#0',i<2?'stage':'lot',i%2?200:20);
                        return b.textContent.includes('· '+r.striped+' striped');
                    });
                }""")
                primary.first.tap()
                primary.first.tap()
            assert page.evaluate("window.recorded.length") == 0
            primary.first.tap()
            assert not page.locator(".field-plot").count()
            answer.first.tap()
            assert page.locator(".field-notes:not([open])").count()==1
            answer.first.tap()
            assert page.evaluate("window.recorded") == [{"runs":1,"applied":True}]
            assert page.locator(".field-body").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
            print("Passed",site,flush=True)

        # A wrong choice gets explanatory feedback. Only a supported finding
        # persists, independently of any lesson, review or campaign totals.
        findings = page.evaluate("""async () => {
            const {reports,districtReport} = await import('/octopi/game/lib/district-report.js');
            const {districtCase} = await import('/octopi/game/lib/districts.js');
            const data = {};
            let saves = 0;
            const ledger = {quests:()=>data,saveQuests:()=>saves++};
            for (const [id,[,supported,alternative,explanation]] of Object.entries(reports)) {
                const [track,i]=id.split('/');
                const file=districtCase(track,+i,()=>true);
                if (districtReport({...file,found:1},ledger).querySelector('button')) throw Error('early '+id);
                const panel = districtReport(file,ledger);
                if(id==='foundations/0'){
                    const tray=panel.querySelector('select');
                    for(const [label,n] of [['flags',20],['corrupt',6]]){
                        tray.value=label;
                        tray.dispatchEvent(new Event('change'));
                        if(panel.querySelectorAll('.page-rack span').length!==n || data.findings?.[id]) throw Error('tray '+label);
                    }
                }
                const choose = text => [...panel.querySelectorAll('button')].find(b=>b.textContent===text).click();
                choose(alternative);
                if (!panel.textContent.includes(explanation) || data.findings?.[id]) throw Error('feedback '+id);
                choose(supported);
                if (!data.findings[id] || panel.querySelector('button')) throw Error('file '+id);
                const reopened = districtReport(file,ledger);
                if (!reopened.textContent.includes(explanation) || reopened.querySelector('button')) throw Error('reload '+id);
            }
            return [saves,Object.keys(data.findings).length,Object.keys(data).length];
        }""")
        assert findings == [25,25,1], findings
        print("All 25 optional findings passed",flush=True)

        if os.environ.get("OCTOPI_ALL_INSTRUMENTS"):
            result = page.evaluate("""async () => {
                const {allLessons} = await import('/octopi/content/course.js');
                const {loadLesson} = await import('/octopi/app/runtime/lessons.js');
                const {StepView} = await import('/octopi/game/runtime/player.js');
                const {present} = await import('/octopi/game/lib/records.js');
                const {assignment} = await import('/octopi/game/lib/districts.js');
                const {sampleSettings} = await import('/octopi/game/lib/lesson-instruments.js');
                const host = document.createElement('main');
                document.body.replaceChildren(host);
                let lessons=0, boards=0, swaps=0, reflections=0;
                for (const meta of allLessons()) {
                    const {lesson:source,ctx} = await loadLesson(meta.track,meta.id);
                    const lesson=present(source), instrument=assignment(meta.id,meta.track);
                    let count=0;
                    for (const [index,step] of lesson.steps.entries()) {
                        if (step.reflection) {
                            const view=new StepView(host,{lesson,ctx,index,instrument});
                            const keys=host.querySelectorAll('.reading-check button');
                            if (!view.passed || view.graded || keys.length!==2) throw Error(meta.id+' gated reading');
                            for(const [i,key] of keys.entries()) {
                                key.click();
                                const message=host.querySelector('.reading-check [role=status]').textContent;
                                if (!message.startsWith(i===step.reflection.correct?'Yes.':'Look again.')) throw Error(meta.id+' feedback');
                            }
                            reflections++;
                            view.destroy();
                        }
                        if (!step.widget || (step.phase!=='explore' && step.kind!=='interact')) continue;
                        const view=new StepView(host,{lesson,ctx,index,instrument});
                        if (host.querySelector('.bench-instrument')) {
                            count++; boards++;
                            const buttons = host.querySelectorAll('.bench-instrument .bench-keys:first-child button');
                            if (buttons.length===2) {
                                const state = () => JSON.stringify(sampleSettings(view.spec,view.widget.getState()));
                                const before = state();
                                buttons[0].click();
                                buttons[1].click();
                                if (state()!==before) throw Error(meta.id+' changed while swapping the same reading');
                                swaps++;
                            }
                            if (!view.autoSolve().ok) throw Error(meta.id+' could not solve instrument '+index);
                        }
                        view.destroy();
                    }
                    if (count) lessons++;
                }
                return {lessons,boards,swaps,reflections};
            }""")
            assert result["lessons"]==140 and result["reflections"]==4, result
            print("Full course",result,flush=True)

        # Real persistence. Miss a question, reload before correcting it, then
        # reload at the recap. Neither reload may reset the original result.
        page.goto(f"{base}#/lesson/f01-randomness")
        page.locator(".intro-actions .btn.primary").click()
        ready()
        while not page.evaluate("window.__octopi.view().graded"):
            page.evaluate(advance)
        # A player with no recruits can complete the first lesson unaided.
        for label in ("Hint", "Another hint", "Ask a companion"):
            assert not page.get_by_role("button", name=label, exact=True).count()
        page.evaluate("document.activeElement.blur()")
        page.keyboard.press("h")
        assert page.evaluate("window.__octopi.view().firstTry")
        assert not page.locator(".step-hints .hint").count()

        # Resume an older save. Its free hint still affects the score, but
        # the lesson must neither replay that hint nor offer another.
        page.evaluate(P+""".then(P=>P.saveAttempt("f01-randomness", "five-heads",
            {tries:0,hintsShown:1,asked:[],missed:[]}))""")
        assert page.evaluate(P+".then(P=>P.saveNow())")
        page.reload()
        ready()
        assert not page.evaluate("window.__octopi.view().firstTry")
        assert not page.locator(".step-hints .hint").count()
        assert not page.get_by_role("button", name="Another hint", exact=True).count()
        assert page.evaluate("window.__octopi.view().autoWrong()")
        assert page.evaluate(P+".then(P=>P.saveNow())")
        page.reload()
        ready()
        assert page.evaluate("window.__octopi.view().tries") == 1
        assert page.evaluate(P+".then(P=>P.progress().lessons['f01-randomness'].run.attempts['five-heads'].hintsShown)") == 1
        assert not page.locator(".step-hints .hint").count()
        while page.evaluate("window.__octopi.view().kind!=='recap'"):
            page.evaluate(advance)
        assert page.evaluate(P+".then(P=>P.saveNow())")
        page.reload()
        ready()
        assert page.evaluate("window.__octopi.view().kind") == "recap"
        page.evaluate(advance)
        assert page.evaluate(P+".then(P=>P.saveNow())")
        file = json.loads((Path(state)/"progress.json").read_text())
        assert file["lessons"]["f01-randomness"]["last"] == 0.8
        assert file["review"]["f01-randomness#five-heads"]["box"] == 0
        assert len(file["review"]) == 6
        assert file["game"]["battle"]["foes"]["foundations"]["solved"] == 4
        assert "From memory." not in json.dumps(file)
        page.goto(f"{base}#/pool")
        assert file["game"]["gacha"]["ink"] == 10
        summon = page.get_by_role("button", name="Summon · 10 ink", exact=True)
        assert "Jacob Bernoulli" in page.locator(".pool-next").inner_text()
        summon.click()
        assert "Bernoulli joins your party" in page.locator(".pool-result").inner_text()
        assert "Ask a companion" in page.locator(".pool-result").inner_text()
        assert summon.is_disabled() and page.locator(".pool-ink b").inner_text() == "0"
        assert page.evaluate(P+".then(P=>P.saveNow())")
        page.reload()
        assert summon.is_disabled()
        page.get_by_role("button", name="Camp", exact=True).click()
        assert "Bernoulli" in page.locator(".camp-party").inner_text()
        assert not errors, errors
        print("Interrupted grading, review and recruitment passed",flush=True)
        browser.close()
    finally:
        server.terminate()
        server.wait()
