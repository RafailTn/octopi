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
islands = ["foundations", "maths", "modelling", "causal"]
passed = {f"{t}/{i}": {"best": 1} for t, n in zip(islands, [2, 10, 8, 5]) for i in range(n)}

boards = json.loads((root/"game/test/boards.json").read_text())

def solve_machine(page, island, index):
    floor = page.locator(".chamber-floor")
    box = floor.bounding_box()
    floor.click(position={"x": box["width"]*.5, "y": box["height"]*.24})
    page.get_by_text("Start puzzle", exact=True).click()
    board = page.locator(".puzzle-board")
    board.wait_for()
    boss = page.evaluate("""async island => (await import('/octopi/game/runtime/progress.js')).gameView(island).monsterId""", island)
    board.locator(".puzzle-machine").evaluate("""async el => {
        const image = new Image();
        image.src = getComputedStyle(el).backgroundImage.slice(5,-2);
        await image.decode();
    }""")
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
    for width,height in [(390,844),(1152,800)]:
        page.set_viewport_size({"width":width,"height":height})
        assert board.evaluate("el=>el.scrollWidth<=el.clientWidth+1"), boss
        board.screenshot(path=shots/f"{boss}-{width}.jpg")
    page.get_by_text("Test mechanism", exact=True).click()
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
            const problem=fieldProblem(island,index,i);
            if(!field().innerText.includes(problem[0])) throw Error('Wrong field prompt '+field().innerText);
            field().querySelector('input').value=i<budget-required?'-9999':problem[1].toFixed(4);
            field().querySelector('form').requestSubmit();
            if(view().field.attempt!==i+1) throw Error('Missing attempt '+i);
            field().querySelector('form').requestSubmit();
            if(!field()) await wait(()=>!w.dialogOpen());
            if(pause && i===2) {
                if(!await P.saveNow())throw Error('Failed to save');
                return;
            }
        }
        if(!view().pending || view().solved!==required)throw Error('Door still sealed '+door.title);
        await P.saveNow();
    }""", [island,index,stop_after_three])


lesson_ids = json.loads(subprocess.check_output([
    "node", "--input-type=module", "-e",
    "import {allLessons} from './content/course.js'; console.log(JSON.stringify(allLessons().map(l=>l.id)))"
], cwd=root))
finished = {key: {"done": True, "best": 1, "step": 0} for key in lesson_ids}
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    for index in range(int(os.environ.get("OCTOPI_FIRST_BOSS", "0")), 4):
        with tempfile.TemporaryDirectory() as state:
            battle = {"foes": {t: {"monster": index, "solved": 0, "visits": []} for t in islands}}
            (Path(state)/"progress.json").write_text(json.dumps({
                "version": 2, "lessons": finished, "checkpoints": passed, "game": {"traveller": "female", "battle": battle}
            }))
            server = subprocess.Popen(["node", str(root/"game/server.mjs"), "--ready-file", "-",
                "--no-idle-exit", "--port", "0", "--no-runtime-file"], stdout=subprocess.PIPE,
                text=True, env={**os.environ, "OCTOPI_GAME_STATE_DIR": state})
            try:
                base = json.loads(server.stdout.readline())["url"]
                page = browser.new_page(viewport={"width": 1152, "height": 800}, reduced_motion="reduce")
                page.set_default_timeout(6000)
                errors = []
                page.on("pageerror", lambda e: errors.append(str(e)))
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
