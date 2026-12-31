"""Fresh slot to sunrise. Fast travel and answer keys accelerate play, never award progress."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import tempfile

from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--reverse','--short',action='store_true',help='Reverse island order and fail and retry a checkpoint.')
parser.add_argument('--web',action='store_true',help='Play the static build with browser saves.')
args=parser.parse_args()
reverse=args.reverse

root = Path(__file__).resolve().parents[2]
boards = json.loads((root / "game/test/boards.json").read_text())
with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    if args.web:
        from web_preview import serve_web
        server,base = serve_web()
    else:
        server = subprocess.Popen(["node", str(root / "game/server.mjs"), "--ready-file", "-", "--port", "0",
                                   "--no-idle-exit", "--no-runtime-file"], stdout=subprocess.PIPE, text=True,
                                  env={**os.environ, "OCTOPI_GAME_STATE_DIR":state})
        base = json.loads(server.stdout.readline())["url"]
    try:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width":1280,"height":900}, reduced_motion="reduce", bypass_csp=True)
        page.set_default_timeout(6500)
        errors = []
        cues = []
        page.on('request',lambda r:cues.append(Path(r.url).stem) if '/game/media/audio/' in r.url else None)
        page.on("pageerror", lambda e: (errors.append(str(e)),print(e.stack)))
        if args.web:
            page.on("response", lambda r: errors.append((r.status, r.url)) if r.status >= 400 else None)
            page.on("request", lambda r: errors.append(r.url) if '/api/' in r.url or r.method != 'GET' else None)
        def click(text):
            page.get_by_role("button", name=text, exact=True).click()

        page.goto(base)
        click("New Voyage")
        page.locator(".slot").first.click()
        click("Female")
        click("Begin voyage")
        click("Skip")
        page.wait_for_selector(".landing-scene")
        tracks = page.evaluate("""async () => {
          const {tracks}=await import('/octopi/content/course.js');
          const {commissionTerritory}=await import('/octopi/game/lib/battle.js');
          window.P=await import('/octopi/game/runtime/progress.js');
          window.finals=(await import('/octopi/game/lib/riddles.js')).guardians;
          window.w=()=>window.__octopi.world;
          window.waitFor=async fn=>{
            for(let i=0;i<500;i++){
              if(fn())return;
              await new Promise(r=>setTimeout(r,10));
            }
            throw Error('Timed out '+fn+' '+document.body.innerText.slice(-400));
          };
          window.choose=async label=>{
            await waitFor(()=>document.querySelector('.world-dialog:not([hidden]) .vn-box'));
            const box=document.querySelector('.world-dialog .vn-box');
            for(let n=0;n<40 && document.querySelector('.vn-choices').hidden;n++)box.click();
            const btn=[...document.querySelectorAll('.vn-choices button')].find(b=>label?b.textContent===label:b.classList.contains('primary'));
            if(!btn) throw Error(label+' '+box.innerText);
            btn.click();
          };
          window.session=async(fail=false)=>{
            const app=window.__octopi;
            await waitFor(()=>app.player);
            for(let i=0;app.player && i<80;i++){
              const player=app.player;
              await player.ready;
              if(fail&&!player.view.passed)player.view.reveal();
              if(!player.view.passed && !player.view.autoSolve().ok)throw Error('step '+player.index);
              player.primary();
            }
            if(app.player)throw Error('session not finished');
          };
          return tracks.map(t=>[t.id,t.units.map(u=>u.lessons.filter(l=>l.id).map(l=>[l.id,commissionTerritory(t.id,l.id)]))]);
        }""")
        def battle(island,index):
            print("  Chamber",island,index,flush=True)
            boss=page.evaluate("""([island,index])=>{
              const v=P.gameView(island);
              if(!v.pending||v.position!==index)throw Error(JSON.stringify(v));
              const g=P.investigations().find(c=>c.id===island).passed.indexOf(false);
              if(P.guardianProgress(island,g).ready)throw Error('Guardian ready before '+v.monster);
              const door=w().map.objects.find(o=>o.kind==='monster'&&o.index===index);
              if(!w().canReach(door.x,door.y+1)) throw Error('Unreachable '+door.title);
              w().place(door.x,door.y+1);
              return v.monsterId;
            }""",[island,index])
            page.keyboard.press("Enter")
            floor=page.locator(".chamber-floor")
            floor.wait_for()
            box=floor.bounding_box()
            floor.click(position={"x":box["width"]*.5,"y":box["height"]*.24})
            click("Start puzzle")
            board=page.locator(".puzzle-board")
            board.locator(".puzzle-controls").evaluate("""(el,answer)=>{
              const controls=el.querySelectorAll('.puzzle-row,.puzzle-tile');
              if(controls.length!==answer.length)throw Error('Missing controls');
              controls.forEach((row,i)=>{
                const value=answer[i],dial=row.querySelector('input');
                if(row.matches('.puzzle-tile')){for(let j=0;j<value;j++)row.click()}
                else if(dial){dial.value=value;dial.dispatchEvent(new Event('input'))}
                else row.querySelectorAll('button')[value].click();
              });
            }""",boards[boss])
            ink=page.evaluate("P.gameView().ink")
            click("Test mechanism")
            assert page.evaluate("P.gameView().ink")==ink+5, boss
            assert "+5 ink" in board.inner_text().lower(), boss
            board.get_by_text("Continue",exact=True).click()
            page.wait_for_function("args=>P.gameView(args[0]).position===args[1]+1 && w() && !document.querySelector('.boss-room')",arg=[island,index])
            if page.locator(".world-dialog:visible").count():
                page.keyboard.press("Escape")

        page.evaluate("()=>choose('Step ashore')")
        total=0
        posts=0
        order=list(enumerate(tracks))
        if reverse:
            order.reverse()
        for n,(island,units) in order:
            total+=sum(map(len,units))
            if page.evaluate("w().island")!=island:
                page.evaluate("()=>w().travel(w().find('dock'))")
                page.locator(".vn-choices button").nth(n).click()
                page.wait_for_function("island=>w()?.island===island",arg=island)
                if n:
                    page.wait_for_selector(".landing-scene")
                    page.evaluate("()=>choose('Step ashore')")
            assert page.evaluate("w().island")==island
            for i,unit in enumerate(units):
                page.evaluate("""async ([island,unit])=>{
                  const world=w();
                  if (P.guardianProgress(island,unit).ready)throw Error('Guardian ready without local keepers');
                  world.travel(world.find('guardian',unit));
                  await waitFor(()=>document.querySelector('.world-dialog:not([hidden]) .vn-box'));
                  const box=document.querySelector('.world-dialog .vn-box');
                  for(let n=0;n<40 && document.querySelector('.vn-choices').hidden;n++)box.click();
                  if([...document.querySelectorAll('.vn-choices button')].some(b=>/Face the guardian|Resume final/.test(b.textContent)))
                    throw Error('Premature challenge at '+island+'/'+unit);
                  await choose('Close');
                  await waitFor(()=>!world.dialogOpen());
                }""",[island,i])
                for j,(lesson,index) in enumerate(unit):
                    page.evaluate("""async id=>{
                      const prior=w();
                      const o=prior.find('keeper',id);
                      if(!o || P.lessonGate(id))throw Error('Unavailable '+id);
                      prior.travel(o);
                      await choose();
                      await session();
                      if(!P.isDone(id))throw Error('Unfiled '+id);
                      if (id==='f02-conditional') {
                        await choose('Mark on map · Beacon Watch');
                        await waitFor(()=>document.querySelector('.world-map-note')?.innerText.includes('Beacon Watch'));
                        document.querySelector('.world-map [data-close]').click();
                      } else await choose('Back to the island');
                      await waitFor(()=>w() && !w().dialogOpen() && !w().sceneOpen());
                    }""",lesson)
                    upcoming=unit[j+1:] or (units[i+1] if i+1<len(units) else [])
                    if j+1==len(unit) or upcoming[0][1]!=index:
                        posts+=page.evaluate("""async ([island,index,unit])=>{
                          const {fieldProblem}=await import('/octopi/game/lib/territories.js');
                          const posts=w().map.objects.filter(o=>o.kind==='scout' && o.territory===index && Math.max(0,o.unit)===unit);
                          for (const post of posts) {
                            const v=P.gameView(island);
                            if (v.pending || !v.missingPosts.some(p=>p.id===post.id) || P.guardianProgress(island,unit).ready)
                              throw Error('Bypassed '+post.title);
                            w().travel(post);
                            await waitFor(()=>document.querySelector('.field-riddle[open] form'));
                            const form=document.querySelector('.field-riddle form');
                            form.querySelector('input').value=fieldProblem(island,index,v.field.attempt)[1].toFixed(6);
                            form.requestSubmit();
                            if(!P.gameView(island).field.cleared.includes(post.id))throw Error(form.innerText);
                            if(P.gameView(island).ink!==v.ink+1 || !form.innerText.includes('+1 ink'))
                              throw Error('Missing speaking tube reward at '+post.title);
                            form.requestSubmit();
                            await waitFor(()=>!w().dialogOpen());
                          }
                          return posts.length;
                        }""",[island,index,i])
                    if not upcoming or upcoming[0][1]!=index:
                        battle(island,index)
                if reverse and island=="causal" and i==0:
                    print("Deliberate checkpoint miss",page.evaluate("""async ()=>{
                      const prior=w();
                      prior.travel(prior.find('guardian',0));
                      await choose('Face the guardian');
                      await session(true);
                      await choose('Back to the island');
                      await waitFor(()=>w() && !w().dialogOpen() && !w().sceneOpen());
                      if(P.checkpointState('causal/0').best!==0||!P.lessonGate('c06-graphs'))throw Error("Bad barrier");
                      return P.checkpointState('causal/0')
                    }"""),flush=True)
                print(island,i,"guardian",flush=True)
                page.evaluate("""async ([island,i])=>{
                  const prior=w();
                  prior.travel(prior.find('guardian',i));
                  await choose('Face the guardian');
                  await session();
                  await waitFor(()=>document.querySelector('.last-riddle[open]'));
                  const form=document.querySelector('.last-riddle form');
                  const help=form.querySelector('.guardian-method');
                  if(!help.hidden)throw Error('Early scaffold');
                  form.querySelector('input').value='-987654';
                  form.requestSubmit();
                  if(help.hidden || !form.innerText.includes('Try again'))throw Error(form.innerText);
                  help.querySelector('summary').click();
                  if(!help.innerText.includes('Related commission'))throw Error(help.innerText);
                  form.querySelector('input').value=finals[island][i][1].toFixed(4);
                  form.requestSubmit();
                  if(!form.querySelector('input').disabled)throw Error(form.innerText);
                  form.requestSubmit();
                  await choose('Back to the island');
                  await waitFor(()=>w() && !w().dialogOpen() && !w().sceneOpen());
                  if(!(P.checkpointState(island+'/'+i)?.best>=.8))throw Error('Missing pass');
                }""",[island,i])
            assert page.evaluate("P.saveNow()")
            print("Filed",page.evaluate("Object.values(P.progress().lessons).filter(l=>l.done).length"),flush=True)
        page.keyboard.press("j")
        page.get_by_text("Sail to the Forgotten Observatory").click()
        page.wait_for_selector(".council-evidence")
        assert page.evaluate("window.__octopi.errors")==[]
        for exhibit,right in zip(["calls","buoy","spool","before","harms","gap"],[1,0,1,0,0,1]):
            page.locator(f".council-evidence input[value='{exhibit}']").check()
            page.locator(".sea-council .council-advice").nth(right).click()
            click("Continue")
        page.get_by_text("End the search",exact=False).click()
        page.wait_for_selector(".sea-finale.dawn")
        click("Return to the island")
        page.wait_for_selector(".world.dawn")
        assert page.evaluate("P.saveNow()")
        page.reload()
        page.wait_for_selector(".world.dawn")
        if args.web:
            saved=page.evaluate("import('/octopi/game/runtime/saves.js').then(s => s.readVoyage(1))")
        else:
            saved=json.loads((Path(state)/"progress.json").read_text())
        assert total==140 and posts==7
        assert sum(bool(l.get("done")) for l in saved["lessons"].values())==total
        assert sum(c.get("best",0)>=.8 for c in saved["checkpoints"].values())==25
        assert saved["game"]["memories"]["council"]==6
        assert all(saved["game"]["battle"]["foes"][island]["monster"]==4 for island,_ in tracks)
        # These are actual game requests, including encounters and discoveries
        # on a fresh voyage, with no synthetic dispatch from the test driver.
        signatures=page.evaluate("import('/octopi/game/lib/audio-manifest.js').then(m=>Object.values(m.creatures).filter(Boolean))")
        expected=set(signatures)|{'tension','solved','correct','again','ink','seal','unlock','drawing','engine','dawn'}
        assert not expected-set(cues), expected-set(cues)
        assert [c for c in cues if c in ('key1','key2','key3','key4')]==['key4','key3','key2','key1']
        assert not errors,errors
        print("Fresh voyage to dawn and reload passed")
    except Exception:
        print(page.evaluate("window.__octopi?.errors"))
        print(page.url,page.locator("body").inner_text()[-600:],flush=True)
        raise
    finally:
        if args.web:
            server.shutdown()
            server.server_close()
        else:
            server.terminate()
            server.wait()
