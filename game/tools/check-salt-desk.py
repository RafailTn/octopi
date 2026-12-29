"""Exercise both Saltstone discovery orders using temporary v2 saves and the real Journal."""
import json
import os
from pathlib import Path
import subprocess
import tempfile
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
ids = ['f06-sampling-variation', 'f07-clt', 'f08-pvalue']
pilot = {'pin': 'index', 'stance': 'question', 'deskSeen': True}
events = {'boots/'+key: True for key in ['cloth', 'glass', 'clean', 'appeal']}


def fixture(slot):
    return {'version': 2, 'lessons': {key: {'done': True} for key in ids} if slot == 1 else {},
            'checkpoints': {'foundations/0': {'best': .8}} if slot != 3 else {},
            'game': {'traveller': 'female', 'journal': {'field': {'two-nets': {'runs': 3}},
                     'seen': {'foundations': ['sella']}},
                     'quests': {'harbour': pilot if slot == 1 else {},
                                'stories': {'done': events if slot == 1 else {'boots/cloth': True} if slot == 3 else {}}},
                     'battle': {'foes': {'foundations': {'monster': {1: 2, 2: 3, 3: 0}[slot]}}}}}


def snapshot(name):
    if folder := os.environ.get('OCTOPI_TEST_SHOTS'):
        Path(folder).mkdir(exist_ok=True, parents=True)
        page.screenshot(path=str(Path(folder)/(name+'.png')))


def open_desk():
    page.locator('.sea-book').wait_for()
    page.locator('.sea-book > details > summary').filter(has_text='Harbour register ·').tap()
    page.locator('.salt-desk > summary').press('Enter')
    return page.locator('.salt-desk')


def progress():
    return page.evaluate("import('/octopi/game/runtime/progress.js').then(P=>P.progress())")


def advance(script):
    page.evaluate("""async input=>{
      const P=await import('/octopi/game/runtime/progress.js');
      const g=P.progress().game;
      if(input.appeal) Object.assign(g.quests.stories.done,input.appeal);
      if(input.stamp) g.battle.foes.foundations.monster=3;
      if(!await P.saveNow())throw Error('save');
    }""",script)
    page.reload()


with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    for slot, filename in enumerate(['progress.json', 'progress-2.json', 'progress-3.json'],1):
        (Path(state)/filename).write_text(json.dumps(fixture(slot)))
    server = subprocess.Popen(['node',str(root/'game/server.mjs'),'--ready-file','-','--port','0',
        '--no-runtime-file','--no-idle-exit'],stdout=subprocess.PIPE,text=True,
        env={**os.environ,'OCTOPI_GAME_STATE_DIR':state})
    try:
        base=json.loads(server.stdout.readline())['url']
        browser=pw.chromium.launch()
        page=browser.new_page(viewport={'width':390,'height':844},has_touch=True,reduced_motion='reduce')
        page.set_default_timeout(6000)
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.on('console',lambda msg: print(msg.text) if msg.type=='error' else None)
        page.goto(base+'?slot=1#/journal')
        desk=open_desk()
        assert 'Sella’s appeal' in desk.inner_text() and not desk.locator('.salt-accession').count()
        before=progress()
        assert 'Weather Station' in page.locator('.harbour-lead').inner_text()
        assert page.locator('[data-evidence="casts"]').count()==1
        assert not page.locator('[data-evidence="waves"]').count()
        for i,key in enumerate(ids):
            study=desk.locator(f'[data-lesson="{key}"]')
            study.locator('summary').press('Enter')
            study.locator('.salt-plate svg').wait_for()
            def tap(text):
                study.get_by_role('button',name=text,exact=True).tap()
            if i==0:
                assert 'Field run 3' in study.inner_text()
                tap('200 fish')
                assert '70%' in study.inner_text()
                tap('Lots across the bay')
                assert '30%' in study.inner_text()
            elif i==1:
                tap('Reverse')
                tap('Individual values')
                assert 'Check what' in study.inner_text()
                tap('Sample means')
                assert 'no universal rule' in study.inner_text()
            else:
                tap('Lay observed mark')
                assert 'of 2,000' in study.inner_text()
                tap('The maker is guilty')
                assert 'no evidence' in study.inner_text()
                tap('Labels exchangeable under the null')
                assert 'no probability' in study.inner_text()
            assert study.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
            study.scroll_into_view_if_needed()
            snapshot('salt-study-'+str(i+6))
            study.locator('summary').press('Enter')
        assert progress()==before
        advance({'stamp':True})
        desk=open_desk()
        desk.locator('.salt-accession > summary').tap()
        assert 'Sella identified' in desk.inner_text()
        desk.get_by_role('button',name='Returns',exact=True).tap()
        assert 'catch on the rim' in desk.inner_text()
        desk.get_by_role('button',name='Unlabelled').press('Enter')
        assert 'Both teeth fit' in desk.inner_text()
        desk.locator('.salt-accession').scroll_into_view_if_needed()
        snapshot('salt-stamp')
        advance({})
        desk=open_desk()
        desk.locator('.salt-accession > summary').tap()
        assert 'Both teeth fit' in desk.inner_text()
        assert progress()['game']['quests']['harbour']=={**pilot,'accession':'other'}
        page.set_viewport_size({'width':1280,'height':900})
        page.goto(base+'?slot=2#/journal')
        desk=open_desk()
        desk.locator('.salt-accession > summary').press('Enter')
        assert 'Archive supplies' in desk.inner_text() and 'Sella' not in desk.inner_text()
        assert not desk.locator('.salt-study').count()
        desk.get_by_role('button',name='Unlabelled').tap()
        advance({'appeal':events})
        desk=open_desk()
        desk.locator('.salt-accession > summary').tap()
        assert 'Both teeth fit' in desk.inner_text() and 'Sella identified' in desk.inner_text()
        page.goto(base+'?slot=3#/journal')
        desk=open_desk()
        assert 'salt-stained cloth' in desk.inner_text() and not desk.locator('.salt-study,.salt-accession').count()
        assert not progress()['checkpoints'].get('foundations/0')
        # Revisit the physical desk with a completed pilot and exactly one new lesson.
        page.goto('about:blank')
        for cloth in [True,False]:
            legacy=fixture(1)
            legacy['lessons']={k:{'done':True} for k in ['f01-randomness','f02-conditional','f03-discrete','f04-continuous','f05-summaries']}
            legacy['game']['quests']['stories']['done']={'boots/cloth':True} if cloth else {}
            (Path(state)/'progress.json').write_text(json.dumps(legacy))
            def at_stones(count):
                page.goto(base+'?slot=1#/world')
                page.wait_for_selector('.world-canvas')
                page.evaluate("""()=>{
                  const w=window.__octopi.world;
                  const m=w.map.props.find(p=>p.landmark&&w.map.rooms[p.room].key==='0');
                  w.travel({...m,kind:'landmark',prop:m.kind});
                }""")
                for _ in range(12):
                    if page.locator('.open-register').is_visible(): break
                    page.locator('.vn-box').press('Enter')
                page.locator('.open-register').tap()
                page.locator('[data-source="page"]').tap()
                assert page.locator('.harbour-correction').is_visible()
                assert page.locator('.salt-margins p').count()==count
                page.locator('.salt-desk > summary').tap()
                assert bool(page.locator('.salt-witness').count())==cloth
                assert page.locator('.salt-study').count()==count
                if count:
                    assert 'Barnacled Librarian' in page.locator('.salt-margins').inner_text()
                assert page.evaluate("import('/octopi/game/runtime/progress.js').then(P=>P.saveNow())")
                page.keyboard.press('Escape')
            at_stones(0)
            page.evaluate("id=>{const w=window.__octopi.world;w.travel(w.find('keeper',id))}",ids[0])
            def advance_dialog():
                page.wait_for_selector('.world-dialog:visible')
                for _ in range(30):
                    if page.locator('.vn-choices').is_visible(): break
                    page.locator('.vn-box').press('Enter')
            advance_dialog()
            page.locator('.vn-choices .btn.primary').first.click()
            page.wait_for_function('!!window.__octopi.player && !!window.__octopi.view()')
            page.evaluate("""async()=>{
              for(let i=0;i<20 && window.__octopi.player;i++){
                const p=window.__octopi.player;
                if(!p.view.passed && !p.view.autoSolve().ok) throw Error('Lesson stalled');
                p.primary();
                await p.ready;
              }
            }""")
            advance_dialog()
            page.wait_for_selector('.vn-choices .salt-study')
            page.goto(base+'?slot=1#/journal')
            page.wait_for_selector('.sea-book')
            assert page.evaluate("import('/octopi/game/runtime/progress.js').then(P=>P.saveNow())")
            at_stones(1)
            assert progress()['game']['quests']['harbour']['stance']=='question'
            page.goto('about:blank')
        assert not errors,errors
        print('Saltstone desk passed: early cloth, pilot stance, replay, all three studies, both stamp orders, no F02, touch, keyboard and reload.')
        browser.close()
    finally:
        server.terminate()
        server.wait()
