"""Chart all 16 doors after clearing their territories, with and without a different pinned lead."""
import json
import os
from pathlib import Path
import subprocess
import tempfile

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    server = subprocess.Popen(["node", str(root / "game/server.mjs"), "--ready-file", "-", "--port", "0",
                               "--no-runtime-file", "--no-idle-exit"], stdout=subprocess.PIPE, text=True,
                              env={**os.environ, "OCTOPI_GAME_STATE_DIR":state})
    try:
        base = json.loads(server.stdout.readline())["url"]
        page = pw.chromium.launch().new_page(reduced_motion="reduce", viewport={"width":412, "height":865})
        page.set_default_timeout(6000)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(base+"?test&all&locks#/world")
        page.wait_for_selector(".world-canvas")
        page.evaluate("""async () => {
          window.P = await import('/octopi/game/runtime/progress.js');
          window.B = await import('/octopi/game/lib/battle.js');
          window.w = () => __octopi.world;
          const {tracks}=await import('/octopi/content/course.js');
          window.tracks=tracks;
          window.islandUnits=Object.fromEntries(tracks.map(t=>[t.id,t.units.length]));
          window.prepare = (island, index) => {
            const state = P.progress(), b = B.fresh(P.today());
            b.foes[island].monster = index;
            state.game.battle = b;
            state.game.journal = {};
            state.game.memories = {voices:{},landingHints:['move','talk','map']};
            state.lessons = {};
            state.checkpoints = {};
            for (let i=0;i<islandUnits[island];i++) state.checkpoints[island+'/'+i] = {best:1};
            P.setWorldPos({island,x:-1,y:-1});
            location.hash='/world';
          };
        }""")
        for island in ["foundations","maths","modelling","causal"]:
            for index in range(4):
                for mode in ["commission","field"]:
                    page.evaluate("location.hash='/journal'")
                    page.wait_for_selector(".sea-book")
                    page.evaluate("args=>prepare(...args)", [island,index])
                    page.wait_for_function("() => w() && __octopi.ready")
                    hall = page.evaluate("""mode => {
                      const world = w(), {island} = world, v = P.gameView(island);
                      const door = world.find('monster',v.monsterId);
                      const desks = world.map.objects.filter(o=>o.kind==='keeper'&&!o.linked&&o.territory===v.index);
                      const b = P.progress().game.battle;
                      const start = world.pos();
                      world.travel(door);
                      if (world.dialogOpen() || world.pos().x!==start.x || world.pos().y!==start.y)
                        throw Error('Sealed, undiscovered door allowed travel');
                      if(mode==='field') {
                        const other = world.map.objects.find(o=>o.kind==='keeper'&&!o.linked&&o.territory!==v.index);
                        world.markKeeper(other.id);
                        document.querySelector('.world-map [data-close]').click();
                      }
                      for (const k of desks.slice(0,2)) {
                        P.visitBossPlace(island,'keeper:'+k.id,k.territory);
                        if(mode==='commission') B.creditCommission(b,island,k.id);
                      }
                      if(mode==='field') for(let i=0;i<v.required;i++) {
                        if(!P.fieldAnswer(P.gameView(island),desks[i%2].id,true)) throw Error('Field answer refused');
                      }
                      if(P.gameView(island).pending) throw Error('Partial territory opened '+door.title);
                      for(const k of desks) {
                        P.progress().lessons[k.id]={done:true};
                        B.creditCommission(b,island,k.id);
                      }
                      for(const post of P.gameView(island).missingPosts) {
                        if(!P.fieldAnswer(P.gameView(island),post.id,true)) throw Error(post.title);
                      }
                      world.refreshProgress();
                      if (!P.gameView(island).pending || P.memories().doors?.[door.id] || P.journalView().seen[island].includes(door.key))
                        throw Error('Unlock changed discovery state '+door.title);
                      return door.title;
                    }""",mode)
                    assert hall in page.locator(".world-places .door-link").text_content()
                    page.keyboard.press("m")
                    link = page.locator(".map-entrance button")
                    assert hall in link.inner_text()
                    assert ("Pinned" in page.locator(".world-map-note").inner_text()) == (mode=="field")
                    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                    page.keyboard.press("Escape")
                    shade = island == "maths" and index == 1
                    practice = "Projection practice · The Nearest Reflection"
                    assert (practice in page.locator(".hud-options").text_content()) == shade
                    page.get_by_text("Boss clue",exact=True).click()
                    if shade:
                        assert practice in page.locator(".vn-box").inner_text()
                    page.locator(".vn-box").press("Enter")
                    page.get_by_text("Mark entrance",exact=True).click()
                    assert hall in link.inner_text()
                    if mode == "commission":
                        link.click()
                    else:
                        page.keyboard.press("Escape")
                        page.locator(".world-places summary").click()
                        page.locator(".world-places .door-link").click()
                    page.locator(".chamber-floor").wait_for()
                    page.locator(".chamber-exit").click()
                    page.evaluate("""() => {
                      const {island} = w(), v = P.gameView(island);
                      if (!B.defeat(P.progress().game.battle,island,v.position)) throw Error('Defeat failed');
                      w().refreshProgress();
                    }""")
                    page.wait_for_function("() => w() && __octopi.ready && document.querySelector('.world-prompt:not([hidden])')")
                    door = page.locator(".world-places button",has_text=hall+" · Boss door")
                    assert "Cleared" in door.text_content(), (island,index,mode)
                    assert "Cleared" in page.locator(".world-prompt").inner_text(), (island,index,mode)
            print(island, "· All four doors charted by both pinned states and cleared.",flush=True)
        # Reproduce the investigation and commission HUD mismatches. Only
        # one meter is visible during play. The island updates before return.
        page.evaluate("location.hash='/journal'")
        page.wait_for_selector(".sea-book")
        page.evaluate("""() => {
          prepare('modelling',1);
          P.progress().checkpoints = {};
          for(const {id} of tracks.find(t=>t.id==='modelling').units[0].lessons)
            if(id && id!=='m02-forking-data')P.progress().lessons[id]={done:true,best:1};
          Object.assign(P.progress().game.battle.foes.modelling,{solved:6,carried:6});
        }""")
        page.wait_for_function("() => w() && __octopi.ready")
        assert "0/10 commissions" in page.locator(".hud-progress").inner_text()
        page.locator(".hud-routes summary").click()
        assert "victory over Flat Prior Phantom" in page.locator(".hud-options").inner_text()
        page.locator(".hud-routes summary").click()
        for kind, identifier, action in [("case","m08-ppc","Investigate"),("keeper","m02-forking-data","Start")]:
            page.evaluate("args => w().travel(w().find(...args))",[kind,identifier])
            page.locator(".world-dialog:visible").wait_for()
            page.locator(".vn-box").evaluate("box=>{for(let i=0;i<20 && box.querySelector('.vn-choices').hidden;i++) box.click()}")
            page.locator(".vn-choices").get_by_text(action,exact=True).click()
            page.wait_for_selector(".scene-lesson")
            assert "Overdispersion Ogre" in page.locator(".scene-top .foe-name").inner_text()
            assert not page.locator(".world-hud").is_visible()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            page.evaluate("""async () => {
              const {progressLabel} = await import('/octopi/game/lib/ui.js');
              for (let i=0; __octopi.player && i<80; i++) {
                const player = __octopi.player;
                await player.ready;
                if (!player.view.passed && !player.view.autoSolve().ok) throw Error('Cannot solve step '+i);
                const expected=progressLabel(P.gameView('modelling'));
                if (document.querySelector('.foe-meter').textContent!==expected ||
                   !document.querySelector('.hud-progress').textContent.startsWith(expected))
                  throw Error('Incorrect boss meter on step '+i);
                player.primary();
              }
            }""")
            page.locator(".world-dialog:visible").wait_for()
            page.locator(".vn-box").evaluate("box=>{for(let i=0;i<20 && box.querySelector('.vn-choices').hidden;i++) box.click()}")
            if kind=="case":
                assert "0/10 commissions" in page.locator(".hud-progress").inner_text()
                assert page.evaluate("P.gameView('modelling').solved") == 7
                page.locator(".vn-choices").get_by_text("Back to the island",exact=True).click()
            else:
                primary = page.locator(".vn-choices .btn.primary")
                assert "Next guardian · Wood of First Firing" in primary.inner_text()
                primary.click()
                assert page.locator(".world-dialog:visible").get_attribute("aria-label") == "Gate guardian of Wood of First Firing"
        print("Investigation and commission counters agree. A ready guardian is the next action.")
        page.evaluate("location.hash='/journal'")
        page.wait_for_selector(".sea-book")
        page.evaluate("""() => {
          prepare('maths',3);
          // The boss requirement is met but the final district is barred.
          delete P.progress().checkpoints['maths/8'];
          const b=P.progress().game.battle;
          Object.assign(b.foes.maths,{solved:25,visits:['keeper:a','keeper:b']});
          for(const unit of tracks.find(t=>t.id==='maths').units.slice(7))
            for(const {id} of unit.lessons)if(id) {
              P.progress().lessons[id]={done:true};
              B.creditCommission(b,'maths',id);
            }
          for(const post of P.gameView('maths').missingPosts)P.fieldAnswer(P.gameView('maths'),post.id,true);
        }""")
        page.wait_for_function("() => w() && __octopi.ready")
        assert "Golem Reef" in page.locator(".world-places button",has_text="Yesterday’s Champion").text_content()
        assert "Arrowhead Keys" in page.locator(".world-places button",has_text="The Directorate’s Wiring").text_content()
        assert not page.locator(".world-hud").get_by_text("Enter boss room",exact=True).count()
        page.keyboard.press("m")
        assert "First pass the guardian of Winter Sorting House" in page.locator(".map-entrance").inner_text()
        assert not page.locator(".map-entrance button").count()
        page.keyboard.press("Escape")
        page.evaluate("location.hash='/journal'")
        page.wait_for_selector(".sea-book")
        page.evaluate("""() => {
          prepare('foundations',4);
          const state=P.progress();
          for(const [id,n] of Object.entries(islandUnits)) {
            state.game.battle.foes[id].monster=4;
            for(let i=0;i<n;i++) state.checkpoints[id+'/'+i]={best:1};
          }
          P.remember({sunrise:true,night:true,voices:{fen:{count:1,lines:[]}}});
          state.game.quests={stories:{done:{'nine/bundle':true}}};
        }""")
        page.wait_for_function("() => w() && __octopi.ready")
        assert "2 actions" in page.locator(".world-places button",has_text="Postman").text_content()
        assert "First morning" in page.locator(".world-hud").inner_text()
        assert "riddles" not in page.locator(".world-hud").inner_text()
        page.get_by_text("Read replies",exact=True).click()
        page.wait_for_selector(".morning-post[open]")
        assert page.locator(".morning-post [data-from=fen]").count()
        print("Closed gates, borrowed records, the Postman and moonlit morning replies passed.")
        assert not errors and not page.evaluate("__octopi.errors"), errors
    finally:
        server.terminate()
        server.wait()
