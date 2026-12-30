"""Exercise the recovered island instruments, late testimony and postgame on temporary slots."""
from pathlib import Path
import tempfile, os, json, subprocess
from playwright.sync_api import sync_playwright
from resident_checks import visit_resident, leave_building

root = Path(__file__).resolve().parents[2]
islands = ['foundations','maths','modelling','causal']
passes = {f'{i}/{j}': {'best':.8} for i,n in zip(islands,[2,10,8,5]) for j in range(n)}

def voyage():
    return {'version':2,'checkpoints':passes,'lessons':{'f02-conditional':{'done':True,'best':.8}},
            'game':{'traveller':'female','quests':{'harbour':{'stance':'defer','deskSeen':True}},
                    'battle':{'foes':{t:{'monster':4,'solved':0,'visits':[]} for t in islands}}}}

def save():
    assert page.evaluate("import('/octopi/game/runtime/progress.js').then(P=>P.saveNow())")
    return json.loads(path.read_text())

def open_fold(loc):
    loc.locator(':scope > summary').press('Enter')
    assert loc.evaluate('e=>e.open')

def binding_aligned(plate):
    return plate.evaluate("""e=>{
        const holes=Array.from(e.querySelectorAll('.binding-holes circle'));
        const rings=Array.from(e.querySelectorAll('.binding-strip circle'));
        const centre=el=>new DOMPoint(el.cx.baseVal.value,el.cy.baseVal.value).matrixTransform(el.getScreenCTM());
        return holes.length===4 && holes.every(h=>rings.some(r=>Math.hypot(
            centre(h).x-centre(r).x,centre(h).y-centre(r).y)<.1));
    }""")

def check_plate(plate):
    plate.wait_for()
    assert plate.evaluate('e=>e.scrollWidth<=e.clientWidth+1 && e.querySelector("svg").getBoundingClientRect().width>100')
    assert plate.locator('figcaption').evaluate('e=>e.innerText.trim() && parseFloat(getComputedStyle(e).fontSize)>=14')
    binding=plate.get_attribute('data-plate')=='manifest'
    if binding: assert not binding_aligned(plate)
    for group in plate.locator('[role=group]').all():
        for button in group.locator('button').all():
            button.tap()
            assert button.get_attribute('aria-pressed')=='true'
            assert len(plate.locator('.record-note').inner_text())>10
    if binding: assert binding_aligned(plate)

def shot(loc,name):
    if folder:=os.environ.get('OCTOPI_TEST_SHOTS'):
        Path(folder).mkdir(exist_ok=True,parents=True)
        loc.screenshot(path=str(Path(folder)/(name+'.png')))

with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    path=Path(state)/'progress.json'
    path.write_text(json.dumps(voyage()))
    later=voyage()
    later['game']['quests']['advice']={'0':{'exhibit':'calls','choice':1,'letters':[]}}
    later['game']['memories']={'sunrise':True,'council':6,'voices':{'fen':{'count':1,'lines':['The second cup.']}}}
    second=Path(state)/'progress-2.json'
    second.write_text(json.dumps(later))
    server=subprocess.Popen(['node',str(root/'game/server.mjs'),'--ready-file','-','--port','0','--no-runtime-file','--no-idle-exit'],
      env={**os.environ,'OCTOPI_GAME_STATE_DIR':state},stdout=subprocess.PIPE,text=True)
    try:
        base=json.loads(server.stdout.readline())['url']
        browser=pw.chromium.launch()
        page=browser.new_page(viewport={'width':390,'height':844},has_touch=True,reduced_motion='reduce')
        page.set_default_timeout(8000)
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.goto(base+'?slot=1#/journal')
        page.wait_for_selector('.sea-book')
        before=save()
        for key in islands:
            table=page.locator(f'.record-table[data-house="{key}"]')
            open_fold(table)
            for plate in table.locator('.record-instrument').all(): check_plate(plate)
            if key=='foundations':
                assert 'Withhold judgment' in table.inner_text()
                table.get_by_text('Invite family accounts',exact=True).tap()
                assert not table.get_by_text('Postman’s copies',exact=True).count()
            shot(table,'institution-'+key)
        for row in page.locator('.campaign-table [data-pair]').all():
            open_fold(row)
            check_plate(row.locator(':scope > .record-instrument'))
            turn=row.locator(':scope > details')
            open_fold(turn)
            check_plate(turn.locator('.record-instrument'))
            assert 'circle runs across' in turn.inner_text()
            assert 'Lantern note' in turn.inner_text()
            turn.locator('[role=group]').first.get_by_text('Face',exact=True).click()
        assert page.locator('.campaign-table [data-pair]').count()==6
        after=save()
        assert all(before[k]==after[k] for k in ['lessons','review','checkpoints','days','cases'])
        for k in ['battle','gacha']: assert before['game'][k]==after['game'][k]
        assert after['game']['quests']['tables']['register']=={'original':'defer','revision':'family'}
        page.reload()
        page.wait_for_selector('.sea-book')
        founding=page.locator('.record-table[data-house=foundations]')
        open_fold(founding)
        assert 'Each family' in founding.inner_text()
        assert 'holes coincide' in founding.inner_text()
        assert binding_aligned(founding.locator('[data-plate=manifest]'))
        # The F02 home rubbing belongs to the pilot, but the linked plate belongs to the Academy.
        linked=page.locator('.record-studies')
        assert linked.count()==1
        linked.evaluate("el=>{for(let n=el.parentElement;n;n=n.parentElement)if(n.tagName==='DETAILS')n.open=true}")
        open_fold(linked)
        exercise=linked.locator('.campaign-study[data-lesson="f02-conditional"][data-island=maths]')
        open_fold(exercise)
        exercise.locator('.plate-widget').wait_for()
        exercise.locator('.plate-keys button').last.tap()
        assert save()['lessons']==before['lessons']
        page.goto(base+'?slot=1#/observatory')
        origin=page.locator('.sea-council .record-table')
        open_fold(origin)
        assert page.get_by_text('Your lantern note · Who could testify?',exact=True).count()==1
        assert 'holes coincide' in origin.inner_text()
        assert 'Each family' in origin.inner_text()
        page.goto(base+'?slot=1#/world')
        for island in islands:
            page.evaluate("id=>import('/octopi/game/runtime/progress.js').then(P=>P.setWorldPos({island:id,x:-1,y:-1}))",island)
            page.goto(base+'?slot=1#/journal')
            page.wait_for_selector('.sea-book')
            page.goto(base+'?slot=1#/world')
            page.wait_for_selector('.world-canvas')
            page.evaluate("""()=>{
              const w=window.__octopi.world;
              const m=w.map.props.find(p=>p.landmark&&w.map.rooms[p.room].key==='h');
              w.travel({...m,kind:'landmark',prop:m.kind});
            }""")
            for _ in range(20):
                if page.locator('.open-case-table').is_visible(): break
                page.locator('.vn-box').press('Enter')
            page.locator('.open-case-table').tap()
            page.wait_for_selector('.island-desk')
            assert page.locator('.island-desk [data-house]').get_attribute('data-house')==island
            assert page.locator('.island-desk [data-pair]').count()==3
            page.keyboard.press('Escape')
            assert not page.locator('.island-desk').count()
            extras=page.evaluate("window.__octopi.world.map.rooms.filter(r=>r.kind==='extra').map(r=>[r.key,r.title,r.unit])")
            for key,title,unit in extras:
                page.evaluate('''key=>{
                    const w=window.__octopi.world;
                    const m=w.map.props.find(p=>p.landmark&&w.map.rooms[p.room].key===key);
                    w.travel({...m,kind:'landmark',prop:m.kind});
                }''',key)
                for _ in range(20):
                    if page.locator('.open-case-table').is_visible(): break
                    page.locator('.vn-box').press('Enter')
                page.locator('.open-case-table').tap()
                desk=page.locator('.island-desk')
                assert desk.locator(':scope > h2').inner_text()==title
                if unit>=0:
                    assert desk.locator(':scope > h3').count()==1
                if island=='foundations' and key=='x2':
                    assert desk.locator('[data-plate="manifest"]').count()==1
                page.keyboard.press('Escape')
            if island=='maths':
                # A cross-listed record can be discussed even without
                # completing that resident's independent request.
                person=page.evaluate("import('/octopi/game/lib/dispatches.js').then(D=>D.recipients('maths').find(x=>x.record.id==='f02-conditional').person.id)")
                inside=visit_resident(page,person)
                for _ in range(20):
                    if page.locator('.compare-dispatches').is_visible(): break
                    page.locator('.vn-box').press('Enter')
                page.locator('.compare-dispatches').press('Enter')
                open_fold(page.locator('.dispatch-desk > details'))
                open_fold(page.locator('.dispatch-desk .campaign-study'))
                page.wait_for_selector('.dispatch-desk .plate-widget')
                assert 'no testimony' in page.locator('.dispatch-desk').inner_text()
                page.keyboard.press('Escape')
                assert not page.locator('.dispatch-desk').count()
                if inside: leave_building(page,person)
                assert save()['lessons']==before['lessons']
        page.goto(base+'?slot=2#/observatory')
        for completed in (False,True):
            page.wait_for_selector('.morning-post')
            assert ('Later correspondence' in page.locator('.sea-council').text_content())==completed
            post=page.locator('.morning-post')
            open_fold(post)
            assert post.locator('article').count()==1
            open_fold(post.locator('details').first)
            assert ('rubbing dry' in post.inner_text())==completed
            sun=page.locator('.sea-sun').element_handle()
            for label,night in [('Keep the islands moonlit',True),('Show the morning on the islands',False)]:
                page.get_by_role('button',name=label).click()
                assert sun.evaluate('el=>el.isConnected'), 'Changing island lighting restarted the drawing'
                assert post.evaluate('el=>el.open && el.querySelector("details").open')
                assert page.evaluate("import('/octopi/game/runtime/progress.js').then(P=>P.memories().night)")==night
            if not completed:
                page.evaluate("""async()=>{
                  const P=await import('/octopi/game/runtime/progress.js');
                  Object.assign(P.quests().stories.done,{'knocking/shell':true,'knocking/code':true,
                   'knocking/crossing':true,'knocking/wreck':true,'knocking/answer':'name'});
                  if(!await P.saveNow()) throw Error('save');
                }""")
                page.reload()
        assert not errors,errors
        page.goto(base+'?slot=2#/journal')
        journal=page.locator('.sea-book').text_content()
        assert 'last connected octopus is free' in journal
        assert 'lantern holds the last connected octopus' not in journal
        print('Four harbour desks, six outposts, six paired margins, linked F02, Wrecklight revisions, council continuity and late dawn mail passed.')
        browser.close()
    finally:
        server.terminate()
        server.wait()
