"""Play all optional stories through the world with disposable gate and battle records."""
from pathlib import Path
import tempfile, os, json, subprocess
from playwright.sync_api import sync_playwright
from resident_checks import interact_inside, visit_resident, leave_building

root = Path(__file__).resolve().parents[2]
islands = ['foundations','maths','modelling','causal']
# Keep the expected desks independent of the runtime's quest routing.
stations = {'knocking/wreck':'fen', 'voyage/pins':'net', 'nine/bundle':'widow',
            'window/pane':'window', 'cathedral/roof':'shepherd', 'bell/timeline':'rain',
            'plans/outside':'clerk', 'blanket/return':'hospital'}
relocations = {'footprints/trail':{'crier':'bellpress','tired':'casting'},
               'children/bed':{'student':'archive'}}


def outdoor_witnesses(page, beat):
    witnesses=page.evaluate("""homes=>{
        const w=window.__octopi.world;
        return Object.entries(homes).map(([id,home])=>{
            const person=w.find('resident',id);
            if(!person || w.entrance(id) || !w.entrance(home)) throw Error('Expected outdoors: '+id);
            return {id,home,name:person.name,x:person.x,y:person.y};
        });
    }""",relocations[beat])
    labels=page.locator('.world-places button').all_text_contents()
    for witness in witnesses:
        assert sum(s.startswith('Talk · '+witness['name']) for s in labels)==1,witness
    return {'world':page.evaluate_handle('window.__octopi.world'),'witnesses':witnesses}


def check_new_homes(page, before):
    # Check every move before travelling anywhere or reopening the island.
    page.evaluate("""({world,witnesses})=>{
        const w=window.__octopi.world;
        if(w!==world) throw Error('The island reloaded');
        for(const {id,home,x,y} of witnesses) {
            const door=w.entrance(id);
            if(door?.id!==home || door!==w.entrance(home)) throw Error('Wrong entrance for '+id);
            if(w.find('resident',id) || w.actors.some(o=>o.kind==='resident' && o.id===id) ||
                !w.canReach(x,y)) throw Error('Outdoor position still occupied by '+id);
        }
    }""",before)


def check_addresses(panel, witnesses, buildings):
    notes=panel.locator('.quest-lead').all_text_contents()
    for witness in witnesses:
        address='Moved indoors · '+witness['name']+' · '+buildings[witness['home']]['name']+' · '
        assert sum(note.startswith(address) for note in notes)==1,(address,notes)


def visit_new_homes(page, before, buildings, bed='split'):
    for witness in before['witnesses']:
        who,name,home=witness['id'],witness['name'],witness['home']
        building=buildings[home]
        places=page.locator('.world-places')
        labels=places.locator('button').all_text_contents()
        entries=[s for s in labels if s.startswith('Enter '+building['name']+' · ')]
        assert len(entries)==1 and name in entries[0],(who,entries)
        assert not any(s.startswith('Talk · '+name) for s in labels),who
        if not places.evaluate('el=>el.open'):
            places.locator('summary').click()
        places.get_by_role('button',name=entries[0],exact=True).tap()
        interact_inside(page,who)
        dialog=page.locator('.world-dialog:visible')
        assert dialog.locator('.vn-name').text_content()==name,who
        assert dialog.locator('img.remnant-portrait').get_attribute('src').endswith('/'+who+'.webp'),who
        if who=='student':
            phrase='peas on the left' if bed=='split' else 'sealed the beans'
            assert phrase in dialog.locator('.vn-text').text_content(),bed
        page.keyboard.press('Escape')
        # A new host must not displace the exhibit's existing interaction.
        interact_inside(page,who,furniture=True)
        desk=building['exhibit']
        dialog.get_by_role('button',name=desk['action'],exact=True).tap()
        assert dialog.locator('.vn-text').text_content()==desk['restored'],home
        page.keyboard.press('Escape')
        leave_building(page,who)
        # A long hover caption must not move the door out from under the pointer.
        page.keyboard.press('m')
        chart=page.locator('.world-map-canvas')
        chart.scroll_into_view_if_needed()
        bounds=chart.bounding_box()
        point=chart.evaluate("""(c,id)=>{
            const w=window.__octopi.world,door=w.entrance(id),r=c.getBoundingClientRect();
            return [r.left+c.clientLeft+(door.x+.5)*c.clientWidth/w.map.width,
                    r.top+c.clientTop+(door.y+.5)*c.clientHeight/w.map.height];
        }""",home)
        page.mouse.move(*point)
        assert page.locator('.world-map-note > span').text_content()==entries[0],home
        assert chart.bounding_box()==bounds,(home,bounds,chart.bounding_box())
        page.mouse.click(*point)
        leave_building(page,who)
        print(name,'moved to',building['name'],flush=True)


with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    path = Path(state) / 'progress.json'
    passes = {f'{t}/{i}':{'best':.8} for t,n in zip(islands,[2,10,8,5]) for i in range(n)}
    path.write_text(json.dumps({'version':2,'checkpoints':passes,'game':{'traveller':'female',
        'battle':{'foes':{t:{'monster':4,'solved':0,'visits':[]} for t in islands}}}}))
    server = subprocess.Popen(['node', str(root/'game/server.mjs'), '--ready-file', '-', '--port', '0',
                               '--no-runtime-file', '--no-idle-exit'], stdout=subprocess.PIPE,
                              text=True, env={**os.environ,'OCTOPI_GAME_STATE_DIR':state})
    try:
        base = json.loads(server.stdout.readline())['url']
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={'width':1280,'height':900},has_touch=True,reduced_motion='reduce')
        page.set_default_timeout(7000)
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.on('console',lambda msg: print(msg.text,flush=True) if msg.type=='error' else None)
        page.goto(base+'#/world')
        page.wait_for_selector('.world-canvas')
        def screen(file):
            if os.environ.get('OCTOPI_TEST_SHOTS'):
                shots=Path(os.environ['OCTOPI_TEST_SHOTS'])
                shots.mkdir(exist_ok=True,parents=True)
                page.screenshot(path=str(shots/(file+'.png')))
        def plate_geometry():
            # A different number, colour or feedback line alone cannot show a bent rib or jam.
            return page.locator('.quest-plate svg').evaluate("""svg=>Array.from(
                svg.querySelectorAll('path,g[transform]'), e=>e.getAttribute('d') || e.getAttribute('transform'))""")
        def save():
            assert page.evaluate("import('/octopi/game/runtime/progress.js').then(P=>P.saveNow())")
            return json.loads(path.read_text())
        def resume_indoors(at,beat):
            position=page.evaluate('window.__octopi.world.pos()')
            save()
            page.reload()
            page.wait_for_selector('.world-canvas')
            assert not page.locator('.interior-room').count()
            assert page.evaluate('window.__octopi.world.pos()')==position,beat
            visit(at,beat)
        def advance():
            page.wait_for_selector('.world-dialog:visible')
            for _ in range(12):
                if page.locator('.vn-choices').is_visible(): break
                page.locator('.vn-box').press('Enter')
            page.wait_for_selector('.vn-choices:visible')
        def visit(at,beat=None,from_places=None):
            inside=None
            if beat in stations:
                inside=stations[beat]
                if from_places:
                    page.locator('.world-places summary').click()
                    page.locator('.world-places button').filter(has_text=from_places).tap()
                    interact_inside(page,inside,furniture=True)
                else:
                    visit_resident(page,inside,furniture=True)
            elif '/' in at:
                key=at.split('/')[1]
                page.evaluate("""key=>{
                    const w=window.__octopi.world;
                    const marker=w.map.props.find(p=>p.landmark&&w.map.rooms[p.room].key===key);
                    const place={...marker,kind:'landmark',prop:marker.kind};
                    w.travel(place);
                }""",key)
            elif visit_resident(page,at):
                inside=at
            advance()
            return inside
        stories=page.evaluate("import('/octopi/game/lib/quests.js').then(m=>m.tales)")
        people=page.evaluate("import('/octopi/game/lib/remnants.js').then(m=>Object.fromEntries(m.residents.map(p=>[p.id,p.island])))")
        buildings=page.evaluate("import('/octopi/game/lib/buildings.js').then(m=>Object.fromEntries(m.buildings.map(b=>[b.id,b])))")
        moved=[]
        # A player who closes Fen's first line should not receive any of the later dialogue.
        assert visit_resident(page,'fen')
        page.keyboard.press('Escape')
        leave_building(page,'fen')
        assert len(save()['game']['memories']['voices']['fen']['lines'])==1
        # A recovered tag suggests the captain, even before the first conversation.
        page.goto(base+'#/journal')
        page.wait_for_selector('#side-stories')
        assert 'Ask Orra about the chart' in page.locator('[data-story="voyage"] summary').text_content()
        archive=page.locator(".sea-book details").filter(has=page.locator(".recovered-piece")).first
        archive.locator('summary').first.click()
        archive.get_by_text('Fit the spine to the rubbing',exact=True).click()
        assert 'Ask Old Fen' in archive.locator('.recovered-piece').first.inner_text()
        page.goto(base+'#/world')
        page.wait_for_selector('.world-canvas')
        # An interrupted visit stays marked across a refresh. Read the actual
        # questions one by one, without filing a quest or taking a second visit.
        lighthouse=page.locator('.world-places button').filter(has_text='Enter Lighthouse')
        assert 'New conversation' in lighthouse.text_content()
        visit('fen')
        questions=page.locator('.vn-choices .resident-topic.new-conversation')
        assert any('Gremlin' in label for label in questions.all_text_contents())
        count=save()['game']['memories']['voices']['fen']['count']
        for _ in range(questions.count()):
            questions.first.tap()
            advance()
        assert not questions.count()
        assert save()['game']['memories']['voices']['fen']['count']==count
        page.keyboard.press('Escape')
        leave_building(page,'fen')
        assert 'New conversation' not in lighthouse.text_content()
        # A question on the menu is not testimony until you ask it.
        visit('orra')
        before=save()['game']['memories']['voices']['orra']
        assert not any('Thimble' in line for line in before['lines'])
        page.get_by_role('button',name='What do you remember of the Thimble?',exact=True).click()
        advance()
        after=save()['game']['memories']['voices']['orra']
        assert after['count']==before['count'] and any('Thimble' in line for line in after['lines'])
        page.keyboard.press('Escape')
        visit('passenger')
        page.locator('.open-register').click()
        assert 'All home' in page.locator('.harbour-paper').inner_text()
        assert not page.locator('.harbour-folio .pilot-debrief').count()
        page.keyboard.press('Escape')
        visit('foundations/0')
        page.locator('.open-register').click()
        assert 'Collect two records' in page.locator('.quest-desk').inner_text()
        folio=page.locator('.harbour-folio')
        assert not folio.locator('[data-evidence="match"]').count()
        folio.locator('[data-source="index"]').click()
        folio.get_by_text('At the Heron’s desk',exact=False).click()
        folio.locator('[data-stance="defer"]').press('Enter')
        assert save()['game']['quests']['harbour']['stance']=='defer'
        page.locator('.quest-desk [data-close]').click()
        for story in stories:
            for step in story['steps']:
                at=step['at']
                island=people.get(at,at.split('/')[0])
                if page.evaluate('window.__octopi.world.island')!=island:
                    page.evaluate("id=>import('/octopi/game/runtime/progress.js').then(P=>P.setWorldPos({island:id,x:-1,y:-1}))",island)
                    page.goto(base+'#/journal')
                    page.wait_for_selector('#side-stories')
                    page.goto(base+'#/world')
                    page.wait_for_selector('.world-canvas')
                key=story['id']+'/'+step['id']
                if key in relocations:
                    old_places=outdoor_witnesses(page,key)
                if key=='children/bed':
                    # Preserve a second voyage just before planting, while the
                    # student is outdoors and both planting choices are open.
                    before_planting=save()
                if key in stations:
                    # The original outdoor target still has its other actions.
                    # Only the matching furnishing can run this step.
                    original=visit(at)
                    assert not page.locator(f'button.quest-action[data-beat="{key}"]').count(),key
                    page.keyboard.press('Escape')
                    if original: leave_building(page,original)
                if key=='knocking/wreck':
                    page.set_viewport_size({'width':390,'height':820})
                    inside=visit(at,key,from_places=step['verb'])
                else: inside=visit(at,key)
                action=page.locator(f'button.quest-action[data-beat="{key}"]')
                if key=='nine/carbon':
                    post=page.locator('.world-places button').filter(has_text='Drowned Postman')
                    assert '2 actions' in post.text_content()
                if key=='ember/offer':
                    assert 'Enter Naming House · The Golem Seeking a Name' in page.locator('.world-places').text_content()
                action.click()
                page.wait_for_selector('.quest-desk')
                if inside:
                    assert page.locator('.quest-desk [data-close]').text_content()=='Return to the room',key
                if story['id']=='ember':
                    title='Ember' if key=='ember/offer' else 'A Name That Carries'
                    assert page.locator('.quest-desk header small').text_content()==title,key
                if key=='boots/glass':
                    label=page.locator('.salt-label')
                    label.locator('button').press('Enter')
                    assert 'Back' in label.inner_text()
                device=page.locator('.quest-device')
                has_device=bool(device.count())
                if has_device:
                    page.set_viewport_size({'width':390,'height':844})
                    assert device.locator('.quest-fasten button').first.is_disabled(),key
                    assert device.evaluate('e=>e.scrollWidth<=e.clientWidth+1'),key
                    slide=device.locator('input')
                    pieces=device.locator('button.quest-piece')
                    if slide.count():
                        slide.press('ArrowRight')
                        if key=='nine/bundle':
                            resume_indoors(at,key)
                            action.click()
                            assert slide.input_value()=='1'
                            assert not device.locator('.quest-stack').is_visible()
                            slide.press('ArrowRight')
                            assert 'How many witnesses' in device.locator('.quest-reading').inner_text()
                            assert device.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
                            device.get_by_role('button',name='Perhaps different witnesses',exact=False).tap()
                            assert slide.input_value()=='3'
                            assert device.locator('.quest-fasten button').first.is_disabled()
                            assert 'Copies of one dispatch' in device.locator('.quest-stack').inner_text()
                            device.locator('.quest-stack').tap()
                            assert slide.input_value()=='9'
                        else: slide.press('End')
                    elif 'choices' in step:
                        for i in reversed(range(pieces.count())): pieces.nth(i).tap()
                        if key=='thimble/file':
                            patterns=device.locator('.quest-route-sample path').evaluate_all(
                                "paths=>paths.map(p=>p.getAttribute('stroke-dasharray'))")
                            assert len(set(patterns))==4
                            strokes=device.locator('.quest-plate path[stroke-dasharray]').evaluate_all(
                                "paths=>paths.map(p=>p.getAttribute('stroke-dasharray'))")
                            assert sorted(patterns)==sorted(strokes)
                    else:
                        if key in ['colour/light','cathedral/roof','blanket/return']:
                            trial=[0,1] if key=='blanket/return' else reversed(step['order'])
                            for i in trial: pieces.nth(i).press('Enter')
                            assert device.locator('.quest-fasten button').first.is_disabled(),key
                            failed=plate_geometry()
                            screen(key.replace('/','-')+'-miss')
                        else:
                            wrong=next(i for i in range(len(step['pieces'])) if i not in step['order'][:1])
                            pieces.nth(wrong).tap()
                            failed=None
                        device.locator('.quest-reset').tap()
                        assert not device.locator('[aria-pressed=true]').count()
                        for i in step['order']: pieces.nth(i).tap()
                        if failed is not None: assert failed!=plate_geometry(),key
                    assert device.locator('.quest-fasten button').first.is_enabled(),key
                    assert device.evaluate('e=>e.scrollWidth<=e.clientWidth+1'),key
                    device.locator('.quest-plate').scroll_into_view_if_needed()
                    screen(key.replace('/','-'))
                    if 'choices' not in step:
                        device.locator('.quest-fasten .primary').press('Enter')
                    page.set_viewport_size({'width':1280,'height':900})
                elif 'order' in step:
                    parts=page.locator('button.quest-piece')
                    if key=='knocking/wreck':
                        for control in ['pier','pump','pump','bridge','cross']:
                            page.locator(f'[data-well="{control}"]').tap()
                        line=page.locator('.quest-sounding input')
                        line.press('End')
                        assert 'silt' in page.locator('.quest-sounding output').inner_text()
                        line.press('ArrowLeft')
                        line.press('ArrowLeft')
                        assert 'touches the hatch' in page.locator('.quest-sounding output').inner_text()
                        for i in [0,1,2]: parts.nth(i).tap()
                        page.locator('.quest-scene .primary').click()
                        assert step['hint'] in page.locator('.quest-result').inner_text()
                        page.get_by_text('Start over',exact=True).click()
                        parts.nth(1).tap()
                        screen('wreck-puzzle')
                        resume_indoors(at,key)
                        action.click()
                        assert 'First knuckle' in page.locator('.quest-slots li').first.inner_text()
                        assert line.input_value()=='6'
                        page.locator('[data-well="undo"]').tap()
                    if key=='voyage/pins':
                        page.set_viewport_size({'width':390,'height':820})
                        assert 'Reprint' not in page.locator('.quest-scene').inner_text()
                        for n in [0,2,3,1]:
                            page.locator(f'.chart-evidence[data-record="{n}"]').tap()
                            if n==1:
                                page.locator('.chart-check').tap()
                                assert 'Your pins are right' in page.locator('.quest-result').inner_text()
                                page.locator('.chart-light').tap()
                                assert 'ink blot' in page.locator('.chart-leaf').inner_text()
                                page.locator('.chart-link').tap()
                            else: page.locator('.chart-pin').tap()
                        page.locator('.chart-check').tap()
                        def buoy(mark,lane):
                            page.locator(f'.chart-buoy[data-buoy="{mark}"][data-lane="{lane}"]').tap()
                        buoy(0,0)
                        buoy(1,0)
                        page.locator('.chart-sail').tap()
                        page.get_by_text('Grounded at keel',exact=False).wait_for()
                        assert page.locator('.quest-desk').evaluate("""desk=>{
                            const bounds=desk.getBoundingClientRect();
                            const chart=desk.querySelector('.chart-sea').getBoundingClientRect();
                            const error=desk.querySelector('.chart-grounding').getBoundingClientRect();
                            return chart.top>=bounds.top && error.bottom<=bounds.bottom && chart.bottom<=error.top;
                        }""")
                        screen('channel-grounded')
                        resume_indoors(at,key)
                        action.click()
                        buoy(0,2)
                        page.locator('.chart-sail').press('Enter')
                        page.set_viewport_size({'width':1280,'height':900})
                    elif key=='boots/clean':
                        page.set_viewport_size({'width':390,'height':820})
                        bench=page.locator('.salt-workbench')
                        def tool(i):
                            return bench.locator(f'[data-tool="{i}"]')
                        tool(0).tap()
                        assert step['hint'] in bench.inner_text()
                        tool(1).tap()
                        assert 'Oil traps salt' in bench.inner_text()
                        assert key not in save()['game']['quests']['stories']['drafts']
                        tool(2).tap()
                        bench.locator('.salt-reset').tap()
                        assert 'Dry salt' in bench.inner_text()
                        tool(2).tap()
                        screen('salt-rinse')
                        assert save()['game']['quests']['stories']['drafts'][key]==[2]
                        page.reload()
                        page.wait_for_selector('.world-canvas')
                        visit(at,key)
                        action.click()
                        assert tool(2).is_disabled()
                        tool(0).press('Enter')
                        tool(1).tap()
                        assert not bench.locator('.salt-keep').is_visible()
                        bench.locator('.salt-align').tap()
                        assert 'The outer circles line up' in bench.inner_text()
                        assert bench.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
                        screen('salt-marks')
                        assert save()['game']['quests']['stories']['drafts'][key]['overlay']
                        page.reload()
                        page.wait_for_selector('.world-canvas')
                        visit(at,key)
                        action.click()
                        bench.locator('.salt-keep').press('Enter')
                        page.set_viewport_size({'width':1280,'height':900})
                    else:
                        for i in step['order']: parts.nth(i).click()
                        page.locator('.quest-scene .primary').click()
                if 'choices' in step:
                    if key=='knocking/answer':
                        page.locator('.quest-answer').last.click()
                        assert key not in save()['game']['quests']['stories']['done']
                    page.locator('.quest-answer').first.click()
                    if key=='knocking/answer': page.locator('.tell-fen').click()
                page.locator('.quest-result .primary').wait_for()
                if key in relocations:
                    check_new_homes(page,old_places)
                    check_addresses(page.locator('.quest-scene'),old_places['witnesses'],buildings)
                assert page.locator('.quest-desk').evaluate('el=>el.scrollWidth<=el.clientWidth+1'),key
                if key=='knocking/answer':
                    screen('fen-letter')
                    page.set_viewport_size({'width':1280,'height':900})
                page.locator('.quest-result .primary').click()
                if key=='ember/offer':
                    assert page.locator('.interior-person').text_content()=='Talk to Ember'
                if inside: leave_building(page,inside)
                if key in relocations:
                    visit_new_homes(page,old_places,buildings)
                    moved.extend(old_places['witnesses'])
                if key=='nine/carbon':
                    post=page.locator('.world-places button').filter(has_text='Drowned Postman')
                    assert '2 actions' not in post.text_content()
                    assert 'Accept the blue envelope' in post.text_content()
                if key=='ember/offer':
                    assert 'Enter Naming House · Ember' in page.locator('.world-places').text_content()
                    assert visit('name')=='name'
                    assert page.locator('.world-dialog:visible .vn-name').text_content()=='Ember'
                    page.keyboard.press('Escape')
                    leave_building(page,'name')
                if has_device:
                    before=save()['game']['quests']['stories']
                    visit(at,key)
                    page.locator(f'button[data-replay="{key}"]').click()
                    if slide.count(): slide.press('End')
                    else:
                        ids=step.get('order',list(range(pieces.count())))
                        for i in ids: pieces.nth(i).press('Enter')
                    # The letter can be reread but an inscription cannot be
                    # changed by replaying the old desk on a later voyage.
                    assert device.locator('.quest-fasten button').count()==1,key
                    device.locator('.quest-fasten button').press('Enter')
                    assert 'original account' in page.locator('.quest-scene').inner_text()
                    page.locator('.quest-result .primary').click()
                    if inside: leave_building(page,inside)
                    assert save()['game']['quests']['stories']==before,key
                    if key in relocations: check_new_homes(page,old_places)
            if story['id'] in ['knocking','voyage','boots']:
                before=save()['game']['quests']['stories']
                replay={'knocking':'knocking/wreck','voyage':'voyage/pins','boots':'boots/clean'}[story['id']]
                inside=visit(story['landmark'],replay)
                page.locator('.quest-replay').click()
                page.locator({'knocking':'.well-panel','voyage':'.voyage-chart','boots':'.salt-workbench'}[story['id']]).wait_for()
                if story['id']=='knocking':
                    line.press('End')
                    line.press('ArrowLeft')
                    line.press('ArrowLeft')
                    for i in [1,2,0]: page.locator(f'[data-strike="{i}"]').click()
                    page.locator('[data-well="answer"]').click()
                elif story['id']=='boots':
                    for i in [2,0,1]: tool(i).click()
                    bench.locator('.salt-align').click()
                    bench.locator('.salt-keep').click()
                else:
                    buoy(0,2)
                    buoy(1,0)
                    page.locator('.chart-sail').click()
                page.locator('.quest-result .primary').click()
                if inside: leave_building(page,inside)
                assert save()['game']['quests']['stories']==before
            if story.get('shortcut'):
                a,b,_=story['shortcut']
                visit(story['island']+'/'+a)
                page.locator('.quest-route').click()
                advance()
                assert page.evaluate('window.__octopi.world.state().room')==b
                page.keyboard.press('Escape')
            print(story['title'],'OK',flush=True)
        visit('village')
        page.locator('.ward-letter').press('Enter')
        assert '41' in page.locator('.quest-desk blockquote').inner_text()
        page.locator('.quest-desk [data-close]').click()
        leave_building(page,'village')
        assert save()['game']['quests']['stories']['wardReply'] is True
        page.reload()
        page.wait_for_selector('.world-canvas')
        visit('village')
        assert not page.locator('.ward-letter').count()
        page.keyboard.press('Escape')
        leave_building(page,'village')
        record=save()
        q=record['game']['quests']['stories']
        assert len(q['done'])==sum(len(t['steps']) for t in stories)
        assert not q['drafts'] and not record['review'] and not record['lessons']
        assert q['done']['children/bed']=='split'
        assert record['checkpoints']==passes
        assert all(not f['solved'] and not f['visits'] and f['monster']==4 for f in record['game']['battle']['foes'].values())
        page.goto(base+'#/journal&quests')
        page.wait_for_selector('#side-stories')
        assert page.locator('#side-stories details').count()==20
        assert page.locator('[data-story="ember"] summary').text_content().startswith('Ember ·')
        headings=page.locator('.sea-book summary').all_text_contents()
        assert len(moved)==3
        check_addresses(page.locator('#side-stories'),moved,buildings)
        for witness in moved:
            title=witness['name']+' · '+buildings[witness['home']]['name']+' · Golem Reef'
            assert headings.count(title)==1,title
        assert 'Ember · Naming House · Golem Reef' in headings
        assert 'The morning bell · The Golem Seeking a Name' in headings
        assert '41' in page.locator('[data-story="ember"]').text_content()
        assert 'four ships' in page.locator('[data-story="thimble"]').text_content()
        page.get_by_text('Harbour signal strip · Driftwood',exact=True).click()
        page.get_by_text('After the repair',exact=False).wait_for()
        page.set_viewport_size({'width':390,'height':844})
        page.get_by_text('Harbour register · Driftwood',exact=True).tap()
        assert folio.locator('[data-source="index"]').get_attribute('aria-pressed')=='true'
        assert '17' in folio.locator('.harbour-paper').inner_text()
        assert 'Both keel stamps' in folio.locator('.harbour-reading').inner_text()
        assert folio.locator('[data-evidence="match"]').count()==1
        assert folio.locator('[data-evidence="echo"]').count()==1
        folio.get_by_text('At the Heron’s desk',exact=False).tap()
        assert folio.locator('[data-stance="defer"]').get_attribute('aria-pressed')=='true'
        folio.locator('[data-stance="question"]').tap()
        assert folio.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        screen('harbour-desk')
        pin=save()['game']['quests']['harbour']
        assert pin=={'pin':'index','stance':'question','deskSeen':True},pin
        assert save()['game']['quests']['tables']['register']['original']=='defer'
        page.set_viewport_size({'width':1280,'height':900})
        page.goto(base+'#/observatory')
        page.get_by_text('Witnesses at the table',exact=False).click()
        assert page.locator('.council-letter').count()==4
        screen('council-witnesses')
        # The same choices succeed as on the voyage with no letters. Each
        # witness is heard at just one hearing, including on a later reload.
        responses=[]
        for i,(exhibit,right,letters,phrase) in enumerate([
                ('calls',1,4,'Orra'),('buoy',0,4,'Last Cartographer'),
                ('spool',1,4,'Pearl sends'),('before',0,3,'Maro'),
                ('harms',0,2,'patient 41'),('gap',1,3,'second chair')]):
            assert page.locator('.witness-voice').is_visible()
            if i: page.get_by_text('Witnesses at the table',exact=False).click()
            assert page.locator('.council-letter:visible').count()==letters
            page.locator(f'.council-evidence input[value="{exhibit}"]').check()
            page.locator('.council-advice').nth(right).click()
            reply=page.locator('.hearing-reply').inner_text()
            assert phrase in reply,reply
            responses.append(reply)
            page.get_by_text('Continue',exact=True).click()
        for width in (412,1280):
            page.set_viewport_size({'width':width,'height':865})
            scene=page.locator('.sea-council').inner_text()
            assert 'null' not in scene and 'memory of the sea' in scene
            assert 'operator lays a hand' in scene or 'promise comes back' in scene
        page.get_by_text('End the search',exact=False).click()
        page.wait_for_selector('.sea-finale.dawn')
        minutes=save()['game']['quests']['advice']
        assert sorted(k for row in minutes.values() for k in row['letters'])==sorted(s['id'] for s in stories)
        page.reload()
        page.wait_for_selector('.sea-finale.dawn')
        assert 'before it could come back' in page.locator('.first-reply').inner_text()
        assert page.locator('.morning-post [data-from="name"] strong').text_content()=='Ember'
        assert all(reply in page.locator('.sea-council').text_content() for reply in responses)
        assert not page.evaluate('window.__octopi.errors')
        assert not errors,errors
        print('All 20 stories, four shortcuts, transcript interruption, persistence and witness table OK')

        # Plant only the peas on a separate voyage. The student still moves in.
        page.close()
        path=Path(state)/'progress-2.json'
        path.write_text(json.dumps(before_planting))
        page=browser.new_page(viewport={'width':390,'height':844},has_touch=True,reduced_motion='reduce')
        page.set_default_timeout(7000)
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.goto(base+'?slot=2#/world')
        page.wait_for_selector('.world-canvas')
        old_places=outdoor_witnesses(page,'children/bed')
        visit('pearl')
        page.locator('button.quest-action[data-beat="children/bed"]').tap()
        for piece in page.locator('.quest-device button.quest-piece').all(): piece.tap()
        page.locator('.quest-answer').last.tap()
        check_new_homes(page,old_places)
        check_addresses(page.locator('.quest-scene'),old_places['witnesses'],buildings)
        page.locator('.quest-result .primary').tap()
        visit_new_homes(page,old_places,buildings,bed='next')
        assert save()['game']['quests']['stories']['done']['children/bed']=='next'
        page.close()

        # Repeat on the near side of the Strand gate and with a pilot amendment.
        # Neither path earns a solve or needs a lesson to witness the appeal.
        boots=next(t for t in stories if t['id']=='boots')
        for slot,amended in [(2,False),(3,True)]:
            path=Path(state)/f'progress-{slot}.json'
            initial={'version':2,'checkpoints':{},'game':{'traveller':'female','battle':{'foes':{
                'foundations':{'monster':2 if amended else 0,'solved':0,'visits':[]}}}}}
            if amended:
                initial['checkpoints']['foundations/0']={'best':.8}
                initial['game']['quests']={'harbour':pin}
            path.write_text(json.dumps(initial))
            page=browser.new_page(viewport={'width':390,'height':844},has_touch=True,reduced_motion='reduce')
            page.set_default_timeout(7000)
            page.on('pageerror',lambda e: errors.append(str(e)))
            page.goto(f'{base}?slot={slot}#/world')
            page.wait_for_selector('.world-canvas')
            for step in boots['steps']:
                inside=visit(step['at'])
                if step['id']=='cloth':
                    lines=' '.join(save()['game']['memories']['voices']['sella']['lines'])
                    assert ('correction in a book' in lines)==amended,lines
                    assert ('stand witness' in lines)!=amended,lines
                    assert 'stepped down' not in lines
                    screen('sella-amendment' if amended else 'sella-prepass')
                page.locator('button.quest-action[data-beat="boots/'+step['id']+'"]').tap()
                if step['id']=='clean':
                    for i in [2,0,1]: page.locator(f'.salt-tools [data-tool="{i}"]').tap()
                    page.locator('.salt-align').tap()
                    page.locator('.salt-keep').tap()
                page.locator('.quest-result .primary').tap()
                if inside: leave_building(page,inside)
            end=save()
            assert end['checkpoints']==initial['checkpoints'] and not end['lessons'] and not end['review']
            assert end['game']['quests'].get('harbour')==(pin if amended else None)
            assert end['game']['quests']['stories']['done']=={'boots/'+step['id']:True for step in boots['steps']}
            foe=end['game']['battle']['foes']['foundations']
            assert not foe['visits'] and not foe['solved'] and foe['monster']==(2 if amended else 0)
            page.close()
        assert not errors,errors
        print('Sella pre-pass and post-amendment appeals preserved all teaching records, boss and desk progress')
    finally:
        server.terminate()
