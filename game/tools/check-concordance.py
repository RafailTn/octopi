"""Exercise all optional conversations and the ending with disposable pre-story saves."""
import json
import os
from pathlib import Path
import subprocess
import tempfile
from playwright.sync_api import sync_playwright
from resident_checks import visit_resident, leave_building

root = Path(__file__).resolve().parents[2]
shots = Path(os.environ.get("OCTOPI_TEST_SHOTS", root / "shots"))
shots.mkdir(exist_ok=True, parents=True)
islands = ["foundations", "maths", "modelling", "causal"]
w = "window.__octopi.world"
with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    path = Path(state) / "progress.json"
    passes = {f"{t}/{i}": {"best": .8} for t, n in zip(islands,[2,10,8,5]) for i in range(n)}
    path.write_text(json.dumps({"version":2, "checkpoints":passes, "game":{"traveller":"female","memories":{"voices":{},"arrival":None},
        "battle":{"foes":{t:{"monster":4,"solved":0,"visits":[]} for t in islands}}}}))
    server = subprocess.Popen(["node", str(root/"game/server.mjs"), "--ready-file", "-", "--no-idle-exit",
        "--port", "0", "--no-runtime-file"], stdout=subprocess.PIPE, text=True, env={**os.environ,"OCTOPI_GAME_STATE_DIR":state})
    try:
        base = json.loads(server.stdout.readline())["url"]
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width":1280,"height":900},has_touch=True,reduced_motion="reduce")
        page.set_default_timeout(6000)
        errors=[]
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.goto(base+"#/world")
        page.wait_for_selector(".world-canvas")
        for island,expected,hosted in zip(islands,[9,15,14,10],[5,10,6,5]):
            # A pre-building voyage can be standing where a new door now sits.
            legacy=page.evaluate("""async island=>{
                const {islandMap}=await import('/octopi/game/lib/world.js');
                const P=await import('/octopi/game/runtime/progress.js');
                const {x,y}=islandMap(island).objects.find(o=>o.kind==='building');
                P.setWorldPos({island,x,y});
                return {x,y};
            }""",island)
            page.goto(base+"#/journal")
            page.wait_for_selector(".sea-book")
            page.goto(base+"#/world")
            page.wait_for_selector(".world-canvas")
            returned=page.evaluate(f"{w}.pos()")
            assert sum(abs(returned[k]-legacy[k]) for k in ('x','y'))==1,(island,legacy,returned)
            people=page.evaluate("""async island=>{
                const {residents}=await import('/octopi/game/lib/remnants.js');
                return residents.filter(r=>r.island===island).map(r=>r.id);
            }""",island)
            assert len(people)==expected
            outside=page.evaluate(f"{w}.actors.filter(a=>a.kind==='resident').map(a=>a.id)")
            assert len(outside)==len(set(outside))==expected-hosted
            assert set(outside).issubset(people)
            for i,person in enumerate(people):
                inside=visit_resident(page,person)
                assert inside==(person not in outside),person
                page.wait_for_selector(".world-dialog:visible .remnant-portrait")
                portrait=page.locator(".world-dialog:visible img.remnant-portrait")
                portrait.evaluate("img => img.decode()")
                # This save has cleared all four Arrowhead encounters.
                plate = "operator-empty" if person == "operator" else person
                assert portrait.get_attribute("src")==f"/octopi/game/img/dialogue/{plate}.webp", person
                assert portrait.evaluate("img => img.naturalWidth >= 384 && img.naturalHeight >= 384")
                assert not page.locator(".world-tools").is_visible()
                if i==0:
                    page.wait_for_timeout(350)
                    page.screenshot(path=shots/f"{island}-talk.png")
                    page.set_viewport_size({"width":390,"height":820})
                    page.wait_for_timeout(150)
                    page.locator(".world-stage").screenshot(path=shots/f"{island}-talk-narrow.png")
                    page.set_viewport_size({"width":1280,"height":900})
                    page.locator(".vn-box").tap(position={"x":20,"y":20})
                if i==0: page.locator(".vn-leave").tap()
                else: page.keyboard.press("Escape")
                if inside: leave_building(page,person)
                assert not page.evaluate(f"{w}.dialogOpen()")
                if i==0:
                    page.wait_for_timeout(150)
                    page.screenshot(path=shots/f"{island}-walk.png")
            page.evaluate(f"{w}.setZoom(2)")
            page.wait_for_timeout(150)
            page.screenshot(path=shots/f"{island}-zoom.png")
        assert page.evaluate("import('/octopi/game/runtime/progress.js').then(P=>P.saveNow())")
        save=json.loads(path.read_text())
        assert len(save['game']['memories']['voices'])==48, list(save['game']['memories']['voices'])
        assert not save['review'] and not save['lessons']
        assert all(not foe['visits'] and not foe['solved'] for foe in save['game']['battle']['foes'].values())
        page.keyboard.press("j")
        page.wait_for_selector(".sea-book")
        # A player returning to a heard line can find the person's workplace.
        headings=page.locator('.sea-book summary').all_text_contents()
        names=page.evaluate("""async()=>{
            const {buildings}=await import('/octopi/game/lib/buildings.js');
            const {residents}=await import('/octopi/game/lib/remnants.js');
            return buildings.filter(b=>!b.exhibit).map(b=>residents.find(p=>p.id===b.id).name+' · '+b.name+' · ');
        }""")
        assert len(names)==26
        for prefix in names:
            assert sum(h.startswith(prefix) for h in headings)==1,prefix
        page.get_by_text("Lantern drawings",exact=False).click()
        assert page.locator(".sea-book > .lantern-memory").count()==1
        assert page.locator(".sea-book details .lantern-memory").count()==4
        page.locator(".sea-pages").screenshot(path=shots/"drawings.png")
        page.get_by_text("Sail to the Forgotten Observatory").click()
        page.wait_for_selector(".sea-council")
        page.wait_for_timeout(400)
        page.screenshot(path=shots/"council.png")
        for i,right in enumerate([1,0,1,0,0,1]):
            exhibit=["calls","buoy","spool","before","harms","gap"][i]
            choices=page.locator(".sea-council .council-advice")
            assert not page.locator(".witness-voice").count()
            if i==4:
                assert "Last safe departure" in page.locator(".sea-council").inner_text()
            if i==5:
                assert not page.locator(".sounder-memory").count()
                for key in page.locator(".sounder-desk button").all(): key.tap()
                assert "Your hand reaches" in page.locator(".sounder-desk").inner_text()
                engine=page.locator('[data-plate="engine"]')
                assert "drains the harbour" in engine.inner_text()
                engine.get_by_text("Sea higher",exact=True).tap()
                assert "admits seawater" in engine.inner_text()
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            page.locator(f".council-evidence input:not([value='{exhibit}'])").first.check()
            choices.nth(right).click()
            assert "Reconsider your evidence" in page.locator(".sea-council [role=status]").inner_text()
            page.locator(f".council-evidence input[value='{exhibit}']").check()
            if i==2:
                assert page.evaluate("import('/octopi/game/runtime/progress.js').then(P=>P.saveNow())")
                page.reload()
                page.wait_for_selector(".sea-council")
                assert page.locator(f".council-evidence input[value='{exhibit}']").is_checked()
                page.set_viewport_size({"width":390,"height":820})
                page.screenshot(path=shots/"narrow.png")
            choices.nth(1-right).click()
            assert "Reconsider" in page.locator(".sea-council [role=status]").inner_text()
            choices.nth(right).tap()
            assert page.locator(".hearing-reply").inner_text()
            if i==5: assert "First Sounder" in page.locator(".sounder-memory").inner_text()
            page.get_by_text("Continue",exact=True).click()
        assert "All home." in page.locator(".sea-council").inner_text()
        assert "A night when they all came home." in page.locator(".sea-council").inner_text()
        for width in (1280,412):
            page.set_viewport_size({"width":width,"height":865})
            scene=page.locator(".sea-council").inner_text()
            assert "tide wheel" in scene and "memory of the sea" in scene and "null" not in scene
            assert "operator lays a hand" not in scene and "promise comes back" not in scene
        page.get_by_text("End the search",exact=False).click()
        page.wait_for_selector(".sea-finale.dawn")
        page.screenshot(path=shots/"dawn.png")
        page.get_by_text("Return to the island").click()
        page.wait_for_selector(".world.dawn")
        page.reload()
        page.wait_for_selector(".world.dawn")
        # Play a full keeper encounter on each island in the post-ending save.
        for island,record in zip(islands,["f02-conditional","mm02-matrices","m21-entropy","c01-confounding"]):
            page.evaluate("id=>import('/octopi/game/runtime/progress.js').then(P=>P.setWorldPos({island:id,x:-1,y:-1}))",island)
            page.goto(base+"#/journal")
            page.wait_for_selector(".sea-book")
            page.goto(base+"#/world")
            page.wait_for_selector(".world.dawn")
            page.evaluate(f"id=>{w}.travel({w}.find('keeper',id))",record)
            page.wait_for_selector(".world-dialog:visible")
            for _ in range(15):
                if page.locator(".vn-choices").is_visible(): break
                page.locator(".vn-box").click(position={"x":20,"y":20})
            page.locator(".vn-choices .btn.primary").first.click()
            page.wait_for_function("Boolean(window.__octopi.player)")
            for step in range(45):
                if not page.evaluate("Boolean(window.__octopi.player)"): break
                page.wait_for_function("!!window.__octopi.view()")
                assert page.evaluate("""[...document.querySelectorAll('.scene-card,.scene-choices,.scene-top,.scene-box')]
                    .every(el=>el.getBoundingClientRect().right<=innerWidth+1 && el.getBoundingClientRect().bottom<=innerHeight+1)"""),(record, step)
                if step==2:
                    page.wait_for_timeout(300)
                    page.screenshot(path=shots/f"{record}.png")
                page.evaluate("if(!window.__octopi.view().passed) window.__octopi.view().autoSolve()")
                page.evaluate("window.__octopi.player.primary()")
                page.wait_for_timeout(80)
            assert not page.evaluate("Boolean(window.__octopi.player)"),record
            assert page.evaluate("import('/octopi/game/runtime/progress.js').then(P=>P.saveNow())")
            assert json.loads(path.read_text())["lessons"][record]["done"]
        assert not page.evaluate('window.__octopi.errors'),page.evaluate('window.__octopi.errors')
        assert not errors,errors
        print("48 conversations (26 indoors, 22 outdoors), reload, council and dawn OK")
    finally:
        server.terminate()
