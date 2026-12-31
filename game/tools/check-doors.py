"""Check each boss entrance and interior with isolated, fully unlocked saves."""
import json
import os
from pathlib import Path
import subprocess
import tempfile

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
shots = Path(os.environ.get("OCTOPI_TEST_SHOTS", root / "shots"))
shots.mkdir(exist_ok=True, parents=True)
animated = os.environ.get("OCTOPI_ANIMATED_DOORS") == "1"
islands = ["foundations", "maths", "modelling", "causal"]
passed = {f"{t}/{i}": {"best": 1} for t, n in zip(islands, [2, 10, 8, 5]) for i in range(n)}

boards = json.loads((root/"game/test/boards.json").read_text())

def await_still(sentry):
    return sentry.evaluate("""async el=>{
        const a=el.toDataURL();
        await new Promise(resolve=>setTimeout(resolve,300));
        return el.toDataURL()===a;
    }""")

def check_illustration(board, boss, width):
    """Keep live labels and neighbouring circular controls clear at phone scale."""
    problems = board.evaluate("""el=>{
        const out=[];
        if(el.scrollWidth>el.clientWidth+1)out.push('horizontal overflow');
        const pins=[...el.querySelectorAll('.puzzle-pin')].filter(p=>p.offsetWidth);
        const labels=[...el.querySelectorAll('.instrument-live text')];
        const circle=p=>{
            const r=p.getBoundingClientRect();
            return {x:r.x+r.width/2,y:r.y+r.height/2,r:r.width/2};
        };
        pins.forEach((pin,i)=>{
            const a=circle(pin);
            for(const other of pins.slice(i+1)){
                const b=circle(other);
                if(Math.hypot(a.x-b.x,a.y-b.y)<a.r+b.r-1)out.push([pin.title,other.title]);
            }
            for(const label of labels){
                const r=label.getBoundingClientRect();
                const dx=Math.max(r.left-a.x,0,a.x-r.right),dy=Math.max(r.top-a.y,0,a.y-r.bottom);
                if(Math.hypot(dx,dy)<a.r-1)out.push([pin.title,label.textContent]);
            }
        });
        return out;
    }""")
    assert not problems, (boss, width, problems)

def solve_machine(page, island, index):
    floor = page.locator(".chamber-floor")
    box = floor.bounding_box()
    floor.click(position={"x": box["width"]*.5, "y": box["height"]*.24})
    portrait = page.locator(".puzzle-intro .duel-portrait")
    portrait.wait_for()
    assert portrait.evaluate("""(el,[col,row])=>{
        const style=getComputedStyle(el);
        return style.backgroundImage.includes('/img/night/bosses.png') &&
            style.backgroundSize==='400% 400%' &&
            Math.abs(parseFloat(style.backgroundPositionX)-col*100/3)<.001 &&
            Math.abs(parseFloat(style.backgroundPositionY)-row*100/3)<.001;
    }""",[index,islands.index(island)]), (island,index)
    if island in ("foundations","maths") and index==3:
        page.set_viewport_size({"width":412,"height":865})
        intro=page.locator(".puzzle-intro")
        assert intro.evaluate("el=>el.scrollWidth<=el.clientWidth+1")
        guess=intro.locator(".boss-prediction")
        guess.locator("button").first.click()
        assert guess.locator("[role=status]").inner_text()
        assert not page.locator(".puzzle-board").count()
        page.screenshot(path=shots/f"prediction-{island}.png")
        page.set_viewport_size({"width":1152,"height":800})
    page.get_by_text("Start puzzle", exact=True).click()
    board = page.locator(".puzzle-board")
    board.wait_for()
    boss = page.evaluate("""async island => (await import('/octopi/game/runtime/progress.js')).gameView(island).monsterId""", island)
    board.locator(".puzzle-machine").evaluate("""async el => {
        const image = new Image();
        image.src = getComputedStyle(el).backgroundImage.slice(5,-2);
        await image.decode();
    }""")
    assert board.locator(".instrument-note").count() == 1
    assert not board.locator(".recovered-piece").count()
    if boss == "flat-prior-phantom":
        label = board.locator(".test-load")
        assert label.is_visible() and "lamp calibration" in label.inner_text().lower()
    if boss == "overdispersion-ogre": assert "North bed" in board.inner_text()
    if boss == "noise-gremlin":
        board.locator(".puzzle-machine.painted").wait_for()
        board.locator(".puzzle-machine canvas[data-cel]").first.wait_for()
        shutters = board.locator(".puzzle-tile")
        assert shutters.count() == 16
        reel = board.locator(".practice-reel")
        reel.locator("summary").press("Enter")
        assert reel.locator(".reel-strip span").count() == 16
        reel.locator("button").press("Space")
        assert "Flip 2 of 16" in reel.inner_text()
        assert shutters.evaluate_all("els=>els.every(el=>el.dataset.state==='0')")
        reel.locator("summary").click()
        shutters.first.press("Space")
        assert shutters.first.get_attribute("data-state") == "1"
        assert board.locator(".puzzle-reading").inner_text() == "1 lit / 16 possible"
        assert "TTTT" in board.locator(".beam-preview").inner_text()
        page.keyboard.press("Escape")
        page.get_by_text("Face Noise Gremlin", exact=True).click()
        page.get_by_text("Resume puzzle", exact=True).click()
        board.locator(".puzzle-machine.painted").wait_for()
        assert shutters.first.get_attribute("data-state") == "1"
        board.get_by_text("Reset", exact=True).click()
    else:
        assert board.locator(".instrument-live > *").count() > 0
        sentry = board.locator(".instrument-sentry canvas")
        board.locator(f".instrument-sentry canvas[data-actor='boss/{boss}']").wait_for()
        assert sentry.get_attribute('data-actor')=='boss/'+boss, boss
        assert sentry.get_attribute('data-motion')==('sheet' if animated else 'rest'),boss
        if animated:
            sentry.wait_for()
            assert sentry.evaluate("""async el=>{
                const initial=el.toDataURL();
                for(let i=0;i<16;i++){
                    await new Promise(resolve=>setTimeout(resolve,85));
                    if(initial!==el.toDataURL())return true;
                }
                return false;
            }"""),boss
        else:
            assert await_still(sentry),boss
    assert not page.evaluate("""()=>performance.getEntriesByType('resource').some(({name})=>
        name.includes('/img/production/boss-') ||
        ['noise-gremlin','outlier','beacon-head'].some(id=>name.endsWith('/img/pilot/'+id+'.png')))"""),boss
    # Probe every fitting in both directions and allow the sprite to respond.
    board.locator(".puzzle-controls").evaluate("""async el=>{
        const rows=el.querySelectorAll('.puzzle-row,.puzzle-tile');
        const tick=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
        for(const row of rows){
            const input=row.querySelector('input');
            function move(){
                if(row.matches('.puzzle-tile'))row.click();
                else if(input){
                    input.value=+input.value===+input.max?input.min:input.max;
                    input.dispatchEvent(new Event('input'));
                }else row.querySelector('button[aria-pressed=false]').click();
            }
            move();await tick();
            move();move();await tick();
        }
    }""")
    board.get_by_text("Reset",exact=True).click()
    # Persist a changed draft, unload the entire scene and find the same
    # chamber again. No mutation of the save other than ordinary controls.
    board.locator(".puzzle-controls").evaluate("""el=>{
        const row=el.querySelector('.puzzle-row,.puzzle-tile');
        const input=row.querySelector('input');
        if(input){
          input.value=+input.value===+input.max?input.min:input.max;
          input.dispatchEvent(new Event('input'));
        }else if(row.matches('.puzzle-tile'))row.click();
        else row.querySelector('button[aria-pressed=false]').click();
    }""")
    draft=page.evaluate("""async island=>{
        const P=await import('/octopi/game/runtime/progress.js');
        if(!await P.saveNow())throw Error('draft save failed');
        return P.gameView(island).puzzle
    }""",island)
    assert draft
    page.reload()
    page.wait_for_selector(".world-canvas")
    assert page.evaluate("""async ([island,index])=>{
        const P=await import('/octopi/game/runtime/progress.js');
        const w=__octopi.world,o=w.map.objects.find(o=>o.kind==='monster'&&o.index===index);
        w.place(o.x,o.y+1);
        return P.gameView(island).puzzle;
    }""",[island,index])==draft,boss
    page.keyboard.press("Enter")
    page.locator(f".chamber-boss canvas[data-actor='boss/{boss}']").wait_for()
    floor=page.locator(".chamber-floor")
    box=floor.bounding_box()
    floor.click(position={"x":box["width"]*.5,"y":box["height"]*.24})
    page.get_by_text("Resume puzzle",exact=True).click()
    board.wait_for()
    board.get_by_text("Reset",exact=True).click()
    has_optics = boss not in ["noise-gremlin", "outlier", "base-rate-basilisk"]
    if has_optics:
        turn = board.locator(".optical-turn")
        read = board.locator(".optical-reading")
        before = page.evaluate("import('/octopi/game/runtime/progress.js').then(P=>P.progress())")
        turn.press("Space")
        assert read.is_visible() and read.inner_text()
        assert board.locator(".chamber-optics").is_visible()
        assert not board.locator(".puzzle-pin:visible").count()
        if boss == "overdispersion-ogre":
            demo = board.locator(".spore-jars")
            assert demo.is_visible() and "Rates 3." in demo.inner_text()
            for _ in range(3): demo.locator("button").press("Enter")
            assert "Rates 3, 7, 7, 7" in demo.inner_text() and "1.5" in demo.inner_text()
            board.locator(".instrument-note summary").press("Enter")
        assert before == page.evaluate("import('/octopi/game/runtime/progress.js').then(P=>P.progress())")
        # Adjust the native control while looking through the reverse face.
        first = board.locator(".puzzle-controls .puzzle-row, .puzzle-controls .puzzle-tile").first
        old = board.locator(".chamber-optics").inner_html()
        if first.locator("input").count():
            first.locator("input").press("ArrowRight")
        elif first.locator("button").count():
            first.locator("button").nth(1).press("Enter")
        else:
            first.press("Space")
        assert old != board.locator(".chamber-optics").inner_html(),boss
        turn.press("Enter")
        board.get_by_text("Reset",exact=True).click()
        assert not read.is_visible() and board.locator(".puzzle-pin:visible").count()
    if boss == "outlier":
        assert "test load" in board.locator(".test-load").text_content()
        board.get_by_label("Lift weight 24", exact=True).click()
        assert "Remaining total 36 across 4 readings" in board.locator(".puzzle-reading").inner_text()
        board.get_by_text("Reset", exact=True).click()
    if boss == "base-rate-basilisk":
        # This territory requires the Weather Station lessons. F02 and resident testimony are optional here.
        assert "worked example" in board.locator(".lamp-order").inner_text()
        board.locator(".instrument-note summary").press("Enter")
        assert "8 / (8 + 9)" in board.locator(".instrument-note").inner_text()
        board.locator(".instrument-note summary").press("Enter")
        board.locator(".lamp-lever").press("Space")
        assert "No flags" in board.locator(".puzzle-reading").inner_text()
        board.get_by_label("True flags", exact=True).press("End")
        assert "cannot take 100" in board.locator(".puzzle-reading").inner_text()
        page.keyboard.press("Escape")
        page.get_by_text("Face Base Rate Basilisk", exact=True).click()
        page.get_by_text("Resume puzzle", exact=True).click()
        assert board.get_by_label("True flags", exact=True).input_value()=="100"
        board.get_by_text("Reset", exact=True).click()
    if boss == "singular-shade":
        dial = board.locator(".puzzle-dial").first
        box = dial.bounding_box()
        x, y = box["x"]+box["width"]/2, box["y"]+box["height"]/2
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x+100, y, steps=6)
        page.mouse.up()
        assert int(page.get_by_label("Crystal x", exact=True).input_value()) > 1
        board.get_by_text("Reset", exact=True).click()
    board.screenshot(path=shots/f"{boss}-start.jpg")
    page.get_by_text("Test mechanism", exact=True).click()
    assert board.locator("[role=status]").inner_text()
    assert board.get_attribute("data-reaction") == "warning"
    board.locator(".puzzle-controls").evaluate("""(el,answer)=>{
        const controls=el.querySelectorAll('.puzzle-row,.puzzle-tile');
        if (controls.length!==answer.length) throw Error('Missing controls');
        controls.forEach((row,i)=>{
            const value=answer[i];
            if(row.matches('.puzzle-tile')) {
                for(let j=0;j<value;j++) row.click();
            } else if(row.querySelector('input')) {
                const dial=row.querySelector('input');
                dial.value=value;
                dial.dispatchEvent(new Event('input'));
            } else row.querySelectorAll('button')[value].click();
        });
    }""", boards[boss])
    if boss == "base-rate-basilisk":
        assert "18 of 20 marked · 49 of 980 unmarked" in board.locator(".puzzle-reading").inner_text()
        board.locator(".lamp-lever").click()
        assert "18/67" in board.locator(".puzzle-reading").inner_text()
    if has_optics:
        page.set_viewport_size({"width":360,"height":800})
        turn.click()
        assert board.evaluate("el=>el.scrollWidth<=el.clientWidth+1"), boss
        sheet=board.locator(".chamber-optics")
        assert sheet.evaluate('''svg=>[...svg.querySelectorAll("text")].every(t=>{
          const b=t.getBBox();return b.x>0 && b.x+b.width<768 && b.y>0 && b.y+b.height<512;
        })'''),boss
        board.locator('.puzzle-view').screenshot(path=shots/f"{boss}-view.png")
        if boss == "commutator-imp":
            assert "shift left 3 → (5, 6)" in sheet.text_content()
        if boss == "simpsons-chimera":
            assert all(label in sheet.text_content() for label in ["Ward I share","Recovery","10%","27%"])
        for width,height in [(320,740),(390,844),(768,900),(1366,920)]:
            page.set_viewport_size({"width":width,"height":height})
            check_illustration(board, boss, width)
        turn.click()
    for width,height in [(320,740),(390,844),(768,900),(1366,920),(1152,800)]:
        page.set_viewport_size({"width":width,"height":height})
        check_illustration(board, boss, width)
        if width in (390,1152):
            board.screenshot(path=shots/f"{boss}-{width}.jpg")
    page.get_by_text("Test mechanism", exact=True).click()
    assert board.get_attribute("data-reaction") == "released"
    assert "null" not in board.locator(".puzzle-desk").inner_text()
    board.locator(".finding-jump").click()
    assert board.locator(".instrument-record").evaluate("el=>el===document.activeElement")
    assert board.locator(".instrument-outcome").inner_text()
    assert board.locator(".island-recovery .lantern-note").count()==int(index==3)
    assert board.locator(".instrument-record").inner_text()
    if has_optics:
        assert not board.locator(".optical-turn").count()
        assert board.locator(".chamber-fragment").is_visible()
        if boss in ["overfit-kraken","simpsons-chimera"]:
            assert not board.locator(".chamber-testimony").is_visible()
            board.locator(".chamber-fragment summary").click()
            assert board.locator(".chamber-testimony").is_visible()
        assert board.locator(".chamber-testimony").inner_text()
        if boss in ["forking-paths-hydra","dimension-leviathan","simpsons-chimera"]:
            assert board.locator(".chamber-finding").inner_text()
    if boss == "outlier": assert "Harbour register" in board.locator(".instrument-outreach").inner_text()
    if boss == "base-rate-basilisk":
        note = board.locator(".instrument-outreach").inner_text()
        assert "specimen" in note and "Sella" not in note
    if boss in ["noise-gremlin","outlier"]:
        page.set_viewport_size({"width":390,"height":844})
        piece = board.locator(".recovered-piece")
        piece.locator("summary").press("Enter")
        assert piece.locator("svg").is_visible()
        assert ("two holes" if index == 0 else "one volume") in piece.inner_text()
        assert "17 and 23" not in piece.inner_text()
        assert board.evaluate("el=>el.scrollWidth<=el.clientWidth+1"), boss
        piece.screenshot(path=shots/f"{boss}-fragment.png")
        page.set_viewport_size({"width":1152,"height":800})
    board.get_by_text("Continue", exact=True).click()
    assert page.evaluate("""async island => (await import('/octopi/game/runtime/progress.js')).gameView(island).position""", island)==index+1


def solve_locally(page, island, index, stop_after_three=False):
    # Exercise the actual choices, numeric inputs and saved counters. Take
    # every miss in the allowance up front, with no lesson or review credit.
    page.evaluate("""async ([island,index,pause])=>{
        const w=window.__octopi.world;
        const P=await import('/octopi/game/runtime/progress.js');
        const {fieldKeeper,fieldLimit,fieldBudget,fieldProblem}=await import('/octopi/game/lib/territories.js');
        const view=()=>P.gameView(island);
        const door=w.map.objects.find(o=>o.kind==='monster' && o.index===index);
        const keepers=w.map.objects.filter(o=>fieldKeeper(o) && w.map.rooms[w.map.region[o.y][o.x]].key===door.key);
        const sleep=()=>new Promise(resolve=>setTimeout(resolve,15));
        async function wait(fn) {
            for(let i=0;i<300;i++) {if(fn())return; await sleep()}
            throw Error(door.title+' timed out '+document.body.innerText.slice(-450));
        }
        const field=()=>document.querySelector('.field-riddle[open]');
        const required=view().required, budget=fieldBudget(required);
        for(let i=view().field.attempt;i<budget;i++){
            const keeper=keepers[Math.floor(i/fieldLimit)%keepers.length];
            if(!field()) {
                w.travel(keeper);
                if(keeper.kind==='keeper') {
                    await wait(()=>document.querySelector('.world-dialog:not([hidden]) .vn-box'));
                    const choices=document.querySelector('.vn-choices');
                    for(let n=0;choices.hidden && n<15;n++) document.querySelector('.vn-box').click();
                    const action=[...choices.children].find(el=>el.textContent.startsWith('Field riddles'));
                    if(!action)throw Error(keeper.id+' '+choices.innerText);
                    action.click();
                }
            }
            await wait(field);
            if (Boolean(field().querySelector('.field-purpose')) !== (i%fieldLimit===0))
                throw Error('A keeper should introduce each field set once');
            const problem=fieldProblem(island,index,i);
            if(!field().innerText.includes(problem[0])) throw Error('Wrong field prompt '+field().innerText);
            if(i===0) {
                field().querySelector('input').value='1/0';
                field().querySelector('button').click();
                if(view().field.attempt!==0 || !field().innerText.includes('No attempt used') ||
                   document.activeElement!==field().querySelector('input')) throw Error('Invalid input spent a turn or lost focus');
            }
            field().querySelector('input').value=i<budget-required?'-9999':problem[1].toFixed(4);
            field().querySelector('form').requestSubmit();
            if(view().field.attempt!==i+1) throw Error('Missing attempt '+i);
            if(field().innerText.includes('left here')) throw Error('Stale turn count after answering');
            field().querySelector('form').requestSubmit();
            if(!field()) await wait(()=>!w.dialogOpen());
            if(pause && i===2) {
                if(!await P.saveNow())throw Error('Failed to save');
                return;
            }
        }
        // Pending speaking tubes keep practice available past the old quota.
        if (field()) {
            field().close();
            await wait(()=>!w.dialogOpen());
        }
        if(view().pending || view().solved!==required)throw Error('Field quota bypassed keepers '+door.title);
        const B=await import('/octopi/game/lib/battle.js');
        for(const k of w.map.objects.filter(o=>o.kind==='keeper' && !o.linked && o.territory===index)){
            P.progress().lessons[k.id]={done:true};
            B.creditCommission(P.progress().game.battle,island,k.id);
        }
        for(const post of view().missingPosts) {
            if(!P.fieldAnswer(view(),post.id,true))throw Error('Missing answer at '+post.title);
        }
        w.refreshProgress();
        if(!view().pending)throw Error('Door still sealed '+door.title);
        await P.saveNow();
    }""", [island,index,stop_after_three])


# Each fresh territory must stay sealed through a full run of field practice.
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    for index in range(int(os.environ.get("OCTOPI_FIRST_BOSS", "0")), 4):
        with tempfile.TemporaryDirectory() as state:
            battle = {"foes": {t: {"monster": index, "solved": 0, "visits": []} for t in islands}}
            (Path(state)/"progress.json").write_text(json.dumps({
                "version": 2, "lessons": {}, "checkpoints": passed, "game": {"traveller": "female", "battle": battle}
            }))
            server = subprocess.Popen(["node", str(root/"game/server.mjs"), "--ready-file", "-",
                "--no-idle-exit", "--port", "0", "--no-runtime-file"], stdout=subprocess.PIPE,
                text=True, env={**os.environ, "OCTOPI_GAME_STATE_DIR": state})
            try:
                base = json.loads(server.stdout.readline())["url"]
                page = browser.new_page(viewport={"width": 1152, "height": 800}, reduced_motion="no-preference" if animated else "reduce")
                page.set_default_timeout(12000)
                errors = []
                page.on("pageerror", lambda e: (errors.append(str(e)), print(e, flush=True)))
                page.goto(base+"#/journal")
                for island in islands:
                    page.wait_for_selector(".sea-book")
                    page.evaluate("""id => import('/octopi/game/runtime/progress.js')
                        .then(P=>P.setWorldPos({island:id,x:-1,y:-1}))""", island)
                    page.goto(base+"#/world")
                    page.wait_for_selector(".world-canvas")
                    page.get_by_text("Boss clue", exact=True).wait_for()
                    doors = page.evaluate("window.__octopi.world.map.objects.filter(o=>o.kind==='monster')")
                    assert len(doors) == 4
                    if island=="foundations" and index==0:
                        page.set_viewport_size({"width":390,"height":844})
                        page.keyboard.press("m")
                        page.wait_for_selector(".world-map-canvas")
                        page.screenshot(path=shots/"territory-map.png")
                        page.keyboard.press("Escape")
                        solve_locally(page, island, index, True)
                        page.reload()
                        page.wait_for_selector(".world-canvas")
                        assert page.evaluate("""async()=> (await import('/octopi/game/runtime/progress.js'))
                            .gameView('foundations').field.attempt""")==3
                        page.set_viewport_size({"width":1152,"height":800})
                    print("Checking", island, index, flush=True)
                    solve_locally(page, island, index)
                    for door in [doors[(index+1)%4], doors[index]]:
                        page.evaluate("""o=>{
                            const w=window.__octopi.world;
                            if (!w.canReach(o.x,o.y+1)) throw Error('Blocked entrance '+o.title);
                            w.place(o.x,o.y+1);
                        }""", door)
                        page.keyboard.press("Enter")
                        if door["index"] != index:
                            page.wait_for_selector(".world-dialog:visible")
                            assert not page.locator(".boss-room").count()
                            page.keyboard.press("Escape")
                    room = page.locator(".boss-room")
                    room.wait_for()
                    assert room.get_attribute("aria-label") == door["title"]
                    assert page.locator(".chamber-boss").get_attribute("aria-label") == door["name"]
                    src = page.locator(".chamber-art").evaluate("""async el=>{
                        const img=new Image();
                        img.src=getComputedStyle(el).backgroundImage.slice(5,-2);
                        await img.decode();
                        return img.src;
                    }""")
                    assert src.endswith("chambers.png" if index == 3 else f"chambers-{index}.webp")
                    actor = page.locator(".chamber-boss canvas[data-actor]")
                    actor.wait_for()
                    assert actor.get_attribute('data-motion')==('sheet' if animated else 'rest'),door
                    if not animated:
                        assert actor.get_attribute('data-cel')=='0' and await_still(actor),door
                    assert not page.locator(".victory").count()
                    room.screenshot(path=shots/f"{island}-{index}.jpg")
                    solve_machine(page, island, index)
                    page.wait_for_selector(".world-canvas:visible")
                    page.goto(base+"#/journal")
                assert not errors, errors
                page.close()
                print("Verified roster position", index+1, flush=True)
            finally:
                server.terminate()
                server.wait()
    browser.close()
