"""Exercise both travellers, a pending boss and a deferred guardian on a disposable save."""
import json
import os
import pathlib
import subprocess
import tempfile

from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parents[2]
shots = pathlib.Path(os.environ.get("OCTOPI_TEST_SHOTS", root / "shots"))
shots.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    store = pathlib.Path(state) / "progress.json"
    store.write_text(json.dumps({"version": 2, "game": {
        "world": {"island":"modelling", "x":-1, "y":-1},
        "battle": {"foes":{"modelling":{"hp":0,"overflow":17,"pending":True}}},
        "finals":{"foundations/0":{"right":4,"total":5}}}}))
    server = subprocess.Popen(["node", str(root/"game/server.mjs"), "--ready-file", "-", "--no-idle-exit", "--port", "0", "--no-runtime-file"], stdout=subprocess.PIPE, text=True, env={**os.environ,"OCTOPI_GAME_STATE_DIR":state})
    try:
        base = json.loads(server.stdout.readline())["url"]
        page = pw.chromium.launch().new_page(viewport={"width":1152,"height":800})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.set_default_timeout(6000)
        def check_walk():
            page.wait_for_selector(".world-canvas")
            page.wait_for_timeout(450)
            page.focus(".world-canvas")
            # Track distinct source frames that the renderer actually paints.
            page.evaluate("""async () => {
              if (window.steps) return;
              window.steps = new Set();
              window.footGaps = [];
              const {MOVE} = await import('/octopi/game/lib/motion.js');
              const proto = CanvasRenderingContext2D.prototype, draw = proto.drawImage;
              proto.drawImage = function(src,...args) {
                if (this.canvas.matches('.world-canvas') && window.__octopi.world && args.length === 8 && args[5] === -args[7] &&
                    Math.abs(args[6] - window.__octopi.world.state().T * 1.48) < .01) {
                  window.steps.add(src);
                  const {face,y,cam,T,vx} = window.__octopi.world.state();
                  if (face[0] && vx) {
                    // Measure the actual painted boot against the shadow centre,
                    // independently of the game's calculation of the sole.
                    const pixels = src.getContext('2d').getImageData(0,0,96,96).data;
                    let i = pixels.length-1;
                    while (i > 0 && pixels[i] < 128) i -= 4;
                    const bottom = Math.floor(i/(4*96))+1;
                    const foot = this.getTransform().f + args[5] + bottom*args[7]/96;
                    window.footGaps.push(Math.abs(foot - ((y+MOVE.hh)*T - Math.round(cam.y*T))));
                  }
                }
                return draw.call(this,src,...args);
              };
            }""")
            for key in ["ArrowDown","ArrowUp"]:
                # Ignore the old facing direction while the key event is still in transit.
                page.evaluate("window.addEventListener('keydown', () => window.steps.clear(), {once:true})")
                page.keyboard.down(key)
                page.wait_for_timeout(550)
                page.keyboard.up(key)
                page.wait_for_timeout(250)
                assert page.evaluate("window.steps.size") == 3, (key, page.evaluate("window.steps.size"),errors)
                page.evaluate("window.steps.clear()")
                page.wait_for_timeout(180)
                assert page.evaluate("window.steps.size") == 1, "feet still moving at rest"
            for key, x in [('ArrowLeft', 25), ('ArrowRight', 21)]:
                page.evaluate('x => { __octopi.world.place(x,9); footGaps.length=0; }', x)
                page.keyboard.down(key)
                try:
                    page.wait_for_function('() => footGaps.length >= 12')
                finally:
                    page.keyboard.up(key)
                page.wait_for_function('() => !__octopi.world.busy()')
                gap = page.evaluate('Math.max(...footGaps)')
                assert gap <= 1.8, (key, 'boot gap in pixels', gap)

        page.goto(base+"#/")
        page.wait_for_selector(".traveller-picker")
        page.wait_for_timeout(350)
        page.screenshot(path=str(shots/"travellers.png"))
        page.click(".traveller-picker .male")
        check_walk()
        page.get_by_text("Boss clue",exact=True).wait_for()
        # A legacy pending door must wait for all the local commissions.
        page.evaluate("""async () => {
            const P=await import('/octopi/game/runtime/progress.js');
            const B=await import('/octopi/game/lib/battle.js');
            const {findTrack}=await import('/octopi/content/course.js');
            if(P.gameView('modelling').pending)throw Error('Legacy quota bypass');
            for(const {id} of findTrack('modelling').units[0].lessons)if(id) {
              P.progress().lessons[id]={done:true};
              B.creditCommission(P.progress().game.battle,'modelling',id);
            }
            window.__octopi.world.refreshProgress();
        }""")
        page.evaluate("""() => {
            const w=window.__octopi.world, door=w.find('monster');
            w.place(door.x-1,door.y+1);
            w.walkTo(door.x,door.y+1);
        }""")
        page.get_by_text("Enter boss room",exact=True).wait_for()
        for _ in range(60):
            if not page.evaluate("window.__octopi.world.busy()"): break
            page.wait_for_timeout(50)
        position = page.evaluate("window.__octopi.world.pos()")
        page.keyboard.press("Enter")
        floor = page.locator(".chamber-floor")
        floor.wait_for()
        sprite = page.locator(".chamber-boss")
        assert "bosses.png" in sprite.evaluate("el => getComputedStyle(el).backgroundImage")
        boss = sprite.bounding_box()
        stage = floor.bounding_box()
        feet = (boss["y"] + boss["height"] - stage["y"]) / stage["height"]
        assert .32 < feet < .42, "boss should stand on the dais"
        page.keyboard.press("Enter")
        assert not page.locator(".last-riddle").count()
        page.wait_for_timeout(350)
        page.screenshot(path=str(shots/"chamber-entry.png"))
        page.keyboard.down("ArrowUp")
        page.wait_for_selector(".chamber-action:visible")
        page.keyboard.up("ArrowUp")
        page.keyboard.press("Enter")
        page.get_by_text("Start puzzle",exact=True).click()
        page.locator(".puzzle-pin").first.click()
        page.get_by_text("Test mechanism",exact=True).click()
        page.wait_for_selector(".puzzle-board [role=status]:not(:empty)")
        page.keyboard.press("Escape")
        assert floor.is_visible() and not page.locator("dialog, .chamber-challenge").count()
        page.keyboard.down("ArrowDown")
        page.wait_for_selector(".world-canvas:visible")
        page.keyboard.up("ArrowDown")
        assert page.evaluate("window.__octopi.world.pos()") == position
        page.wait_for_timeout(450)
        page.reload()
        page.get_by_text("Enter boss room",exact=True).click()
        page.wait_for_selector(".chamber-art.modelling .chamber-boss")
        box = floor.bounding_box()
        floor.click(position={"x": box["width"]*.5,"y":box["height"]*.24})
        assert not page.locator(".chamber-challenge").count()
        page.wait_for_selector(".chamber-challenge")
        page.get_by_text("Resume puzzle",exact=True).click()
        assert page.locator(".puzzle-key[aria-pressed=true]").first.inner_text() == "1/θ"
        page.get_by_text("θ",exact=True).last.click()
        page.get_by_role("slider",name="Lower stop",exact=True).press("ArrowRight")
        for _ in range(8):
            page.get_by_role("slider",name="Upper stop",exact=True).press("ArrowLeft")
        page.screenshot(path=str(shots/"phantom.png"))
        page.get_by_text("Test mechanism",exact=True).click()
        page.get_by_text("Continue",exact=True).click()
        page.wait_for_selector(".victory")
        page.wait_for_timeout(450)
        game = json.loads(store.read_text())["game"]
        assert game["traveller"] == "male"
        assert game["battle"]["foes"]["modelling"]["solved"] == 0
        assert game["battle"]["foes"]["modelling"]["monster"] == 1
        page.goto(base+"#/camp")
        page.get_by_text("Change traveller").click()
        page.click(".traveller-picker .female")
        check_walk()
        page.wait_for_selector(".world-canvas")
        # A banked checkpoint cannot skip an unfinished territory, even via URL.
        page.goto(base+"#/checkpoint/foundations/0")
        page.get_by_text("The guardian waits",exact=True).wait_for()
        assert not page.locator(".last-riddle").count()
        # Both pilot fragments are present, but a banked checkpoint is not a pass.
        page.evaluate("""async ()=>{
            const P=await import('/octopi/game/runtime/progress.js');
            const {findTrack}=await import('/octopi/content/course.js');
            for(const {id} of findTrack('foundations').units[0].lessons)P.progress().lessons[id]={done:true};
            P.progress().game.battle.foes.foundations.monster=2;
        }""")
        page.goto(base+"#/journal")
        page.wait_for_selector(".journal")
        assert page.locator(".harbour-choices").count()==0
        page.goto(base+"#/checkpoint/foundations/0")
        page.click(".last-riddle .ghost")
        page.wait_for_timeout(400)
        assert not json.loads(store.read_text())["checkpoints"].get("foundations/0")
        page.goto(base+"#/checkpoint/foundations/0")
        assert "Harbour register" not in page.locator(".last-riddle").inner_text()
        page.fill(".last-riddle input","3/0")
        page.click(".last-riddle .primary")
        assert "nonzero denominator" in page.locator(".last-riddle [role=status]").inner_text()
        assert page.locator(".last-riddle input").evaluate("el=>el===document.activeElement && el.selectionEnd-el.selectionStart===3")
        page.keyboard.type("1/2")
        page.keyboard.press("Enter")
        assert "Try again" in page.locator(".last-riddle [role=status]").inner_text()
        page.fill(".last-riddle input","3/4")
        page.keyboard.press("Enter")
        assert "Harbour register" in page.locator(".last-riddle").inner_text()
        page.click(".last-riddle .primary")
        # A deferred victory must show the same clue and lead as a fresh one.
        summary = page.locator(".finish").inner_text()
        assert "4 of 5 questions right unaided on the first try" in summary, summary
        assert "Guardian of Strand of Lost Ledgers" in summary, summary
        assert "Lantern Point logged a call" in summary, summary
        assert "Court of a Hundred Witnesses is open" in summary, summary
        page.wait_for_timeout(500)
        saved = json.loads(store.read_text())
        assert saved["checkpoints"]["foundations/0"]["best"] == .8
        assert saved["checkpoints"]["foundations/0"]["runs"] == 1
        assert "foundations/0" not in saved["game"]["finals"]
        assert saved["game"]["traveller"] == "female"
        # If all four fragments already exist, a deferred last guardian
        # restores the document and shows the lantern memory in the same scene.
        page.evaluate("""async ()=>{
            const P=await import('/octopi/game/runtime/progress.js');
            const {findTrack}=await import('/octopi/content/course.js');
            for(const {id} of findTrack('foundations').units[1].lessons)P.progress().lessons[id]={done:true};
            P.progress().game.battle.foes.foundations.monster=4;
            P.bankCheckpoint('foundations/1',7,8);
        }""")
        page.goto(base+"#/checkpoint/foundations/1")
        page.fill(".last-riddle input","9/25")
        page.click(".last-riddle .primary")
        page.click(".last-riddle .primary")
        page.locator(".finish-score", has_text="7 of 8").wait_for()
        summary = page.locator(".finish").inner_text()
        assert "second catalogue number" in summary, summary
        assert "The Heron opens a new register" in summary, summary
        assert "The octopus draws a little brass key" in summary, summary

        # A final can refer to an earlier district. Inspect an ungraded
        # example, go to that commission, leave it and come back after reload.
        page.set_viewport_size({"width":360,"height":700})
        page.evaluate("""async ()=>{
            const P=await import('/octopi/game/runtime/progress.js');
            const {findTrack}=await import('/octopi/content/course.js');
            for(const unit of findTrack('causal').units.slice(0,4))
              for(const {id} of unit.lessons)if(id)P.progress().lessons[id]={done:true};
            P.progress().game.battle.foes.causal.monster=3;
            P.recordCheckpoint('causal/0',8,8);
            P.recordCheckpoint('causal/1',7,8);
            P.bankCheckpoint('causal/2',8,8);
        }""")
        page.goto(base+"#/checkpoint/causal/2")
        dialog = page.locator(".last-riddle")
        dialog.wait_for()
        assert dialog.locator(".guardian-method").is_hidden()
        assert dialog.evaluate("el=>el.scrollWidth<=el.clientWidth && el.scrollTop===0")
        dialog.get_by_text("Try another example",exact=False).click()
        dialog.get_by_text("Check the example",exact=True).click()
        assert "20 percentage points" in dialog.inner_text()
        assert dialog.locator(".guardian-method").is_hidden()
        dialog.get_by_text("Back to the riddle",exact=True).click()
        assert dialog.locator("input").evaluate("el=>el===document.activeElement")
        dialog.get_by_role("link",name="The Messenger’s Route").click()
        page.locator(".intro").get_by_text("Return to the riddle",exact=False).click()
        dialog.get_by_role("link",name="The Messenger’s Route").click()
        page.locator(".intro-actions .primary").click()
        page.locator(".lesson-head").get_by_role("button",name="Return to the riddle").click()
        dialog.wait_for()
        page.reload()
        dialog.wait_for()
        assert "8/8" in dialog.inner_text()
        assert dialog.locator(".guardian-method").is_hidden()
        dialog.locator("input").fill("1/4")
        dialog.locator(".primary").click()
        assert dialog.locator(".guardian-method").is_visible()
        dialog.locator("input").fill("9/25")
        dialog.locator(".primary").click()
        assert "Who had a messenger left?" in dialog.inner_text()
        dialog.locator(".primary").click()
        page.locator(".finish-score", has_text="8 of 8").wait_for()
        page.evaluate("""async ()=>{
            const P=await import('/octopi/game/runtime/progress.js');
            if(P.checkpointState('causal/2').runs!==1)throw Error('Repeated checkpoint');
            P.bankCheckpoint('causal/3',7,8);
        }""")
        page.goto(base+"#/checkpoint/causal/3")
        dialog.locator(".guardian-returns").wait_for()
        assert dialog.get_by_role("columnheader").count()==4
        assert dialog.evaluate("el=>el.scrollWidth<=el.clientWidth")
        page.screenshot(path=str(shots/"guardian-returns.png"))
        assert not errors, errors
        print("OK")
    finally:
        server.terminate()
