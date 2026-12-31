"""Visit every workplace and test Reef exhibits before and after their hosts move in."""
import json
import os
from pathlib import Path
import subprocess
import tempfile
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
islands = ['foundations','maths','modelling','causal']
passes = {f'{i}/{k}':{'best':1} for i,n in zip(islands,[2,10,8,5]) for k in range(n)}
shots = os.environ.get('OCTOPI_TEST_SHOTS')
if shots:
    Path(shots).mkdir(exist_ok=True,parents=True)

def shot(selector,name):
    if shots:
        page.locator(selector).screenshot(path=Path(shots)/(name+'.png'))

def hold(key,until):
    page.keyboard.down(key)
    try:
        page.wait_for_function('()=>{const p=__octopi.world.interior();return '+until+'}')
    finally:
        page.keyboard.up(key)

def inside():
    return page.evaluate('__octopi.world.interior()')

def press_at(x,y,tap=False):
    box=page.locator('.interior-floor').bounding_box()
    p=inside()
    click=page.touchscreen.tap if tap else page.mouse.click
    click(box['x']+p['ox']+x*p['scale'],box['y']+p['oy']+y*p['scale'])

def pose():
    return page.evaluate('()=>{const {x,y,cam,follower}=__octopi.world.state();return {x,y,cam,follower}}')

def still():
    return page.locator('.interior-floor').evaluate("""async canvas=>{
        const frame=canvas.toDataURL();
        await new Promise(resolve=>setTimeout(resolve,370));
        return frame===canvas.toDataURL();
    }""")

def voyage():
    return {'version':2,'checkpoints':passes,'game':{
        'traveller':'female','gacha':{'owned':{'laplace':{'n':1}},'party':['laplace']},
        'battle':{'foes':{t:{'monster':4,'solved':0,'visits':[]} for t in islands}}}}

def inspect_exhibit(desk,restored,tap=False):
    dialog=page.locator('.world-dialog:visible')
    dialog.wait_for()
    assert not dialog.locator('.remnant-portrait').count(),desk['name']
    assert dialog.locator('.vn-name').text_content()==desk['name']
    assert dialog.locator('.vn-text').text_content()==desk['look']
    action=dialog.get_by_role('button',name=desk['action'],exact=True)
    if tap:
        action.tap()
    else:
        action.click()
    assert dialog.locator('.vn-text').text_content()==desk['restored' if restored else 'result']

def walk_up_to(target,key):
    # Both the resident and the desk must stop the player on their near
    # edge, in range of the corresponding keyboard action.
    x,y=target['x']+.5,target['y']+1.5
    press_at(x,y)
    page.wait_for_function("""([x,y])=>{const p=__octopi.world.interior();
        return Math.hypot(p.x-x,p.y-y)<.2}""",arg=[x,y])
    hold('ArrowUp',f"p.y<{target['y']+1.26}")
    assert inside()['y']>=target['y']+1.21
    page.keyboard.press(key)

def check_hosted_reef(slot,bed,restored,phone):
    save=voyage()
    game=save['game']
    game['world']={'island':'modelling','x':-1,'y':-1}
    game['quests']={'stories':{'done':{
        'footprints/boot':True,'footprints/echo':True,'footprints/broom':True,'footprints/trail':True,
        'children/seeds':True,'children/forecast':True,'children/bed':bed}}}
    if not restored:
        game['battle']['foes']['modelling']['monster']=3
    (Path(state)/f'progress-{slot}.json').write_text(json.dumps(save))
    page.set_viewport_size({'width':360,'height':760} if phone else {'width':1280,'height':900})
    page.goto(base+f'?slot={slot}#/world')
    page.wait_for_selector('.world-canvas')
    for door,resident,name in [('bellpress','crier','The Empty Village Crier'),
                               ('archive','student','The Perfect Student'),
                               ('casting','tired','The Exhausted Pilgrim')]:
        print('hosted',door,resident,bed,flush=True)
        building=next(b for b in rooms if b['id']==door)
        desk=building['exhibit']
        labels=page.locator('.world-place-groups button').all_text_contents()
        entries=[s for s in labels if s.startswith('Enter '+building['name'])]
        assert len(entries)==1 and name in entries[0] and desk['name'] in entries[0],entries
        page.evaluate("""([door,resident])=>{
            const w=__octopi.world, o=w.entrance(resident);
            if(!o || o!==w.entrance(door) || w.find('resident',resident))
                throw Error(resident+' must have exactly one address at '+door);
            w.travel(o);
        }""",[door,resident])
        room=page.locator(f'.interior-room[data-resident="{door}"]')
        room.wait_for()
        page.wait_for_function('()=>__octopi.world.interior()?.scale>1')
        start=inside()
        assert start['person']['id']==resident and start['helper'],start
        assert room.evaluate('el=>el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1')
        talk=room.locator('.interior-person')
        use=room.locator('.interior-furniture')
        assert talk.is_visible() and talk.is_enabled() and name.removeprefix('The ') in talk.text_content()
        assert use.is_visible() and use.is_enabled() and use.text_content()==desk['name']
        shot('.interior-room',f'hosted-{door}-{bed}')
        if phone:
            talk.tap()
        else:
            walk_up_to(start['person'],'Enter')
        page.wait_for_selector('.world-dialog:visible .remnant-portrait')
        assert page.locator('.world-dialog:visible .vn-name').text_content()==name
        page.keyboard.press('Escape')
        assert inside()['id']==door
        if phone:
            use.tap()
        else:
            walk_up_to(start['station'],'Space')
        inspect_exhibit(desk,restored,phone)
        helper=inside()['helper']
        assert any(helper[k]!=start['helper'][k] for k in ('x','y'))
        page.keyboard.press('Escape')
        assert inside()['person']['id']==resident
        if phone:
            room.locator('.interior-exit').tap()
        else:
            page.keyboard.press('Escape')
        room.wait_for(state='detached')

with tempfile.TemporaryDirectory() as state,sync_playwright() as pw:
    path=Path(state)/'progress.json'
    path.write_text(json.dumps(voyage()))
    server=subprocess.Popen(['node',str(root/'game/server.mjs'),'--ready-file','-','--port','0',
        '--no-runtime-file','--no-idle-exit'],stdout=subprocess.PIPE,text=True,
        env={**os.environ,'OCTOPI_GAME_STATE_DIR':state})
    try:
        base=json.loads(server.stdout.readline())['url']
        browser=pw.chromium.launch()
        page=browser.new_page(viewport={'width':1280,'height':900},has_touch=True,reduced_motion='reduce')
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.on('response',lambda r: errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
        page.set_default_timeout(6500)
        page.goto(base+'#/world')
        page.wait_for_selector('.world-canvas')
        rooms=page.evaluate("import('/octopi/game/lib/buildings.js').then(m=>m.buildings)")
        assert len(rooms)==29 and sum(bool(b.get('exhibit')) for b in rooms)==3
        rooms.sort(key=lambda b:islands.index(b['island']))
        page.evaluate("""rooms=>Promise.all([...rooms.map(b=>b.id),'exteriors','annexes','furniture'].map(async id=>{
            const image=new Image();
            image.src='/octopi/game/img/interiors/'+id+'.webp';
            await image.decode();
            const grid={exteriors:4,annexes:3,furniture:4}[id];
            if(grid && (image.width!==image.height || image.width%grid))
                throw Error(id+' needs a '+grid+'×'+grid+' atlas');
        }))""",rooms)
        for i,building in enumerate(rooms):
            name=building['id']
            island=building['island']
            exhibit=bool(building.get('exhibit'))
            first_here=i==0 or island!=rooms[i-1]['island']
            if first_here and i:
                page.evaluate("id=>import('/octopi/game/runtime/progress.js').then(P=>P.setWorldPos({island:id,x:-1,y:-1}))",island)
                page.goto(base+'#/journal')
                page.wait_for_selector('.sea-book')
                page.goto(base+'#/world')
                page.wait_for_selector('.world-canvas')
            print(island,name,flush=True)
            labels=page.locator('.world-place-groups button').all_text_contents()
            assert sum(s.startswith('Enter '+building['name']) for s in labels)==1,name
            page.evaluate("id=>{const w=__octopi.world,o=w.entrance(id); w.place(o.x,o.y+1)}",name)
            if shots:
                page.locator('.world-banner').wait_for(state='hidden',timeout=8500)
            for zoom in range(3):
                page.evaluate('z=>__octopi.world.setZoom(z)',zoom)
                page.wait_for_function('z=>__octopi.world.state().zoom===z',arg=zoom)
                page.wait_for_timeout(100)
                shot('.world-stage',f'outside-{name}-{zoom}')
            old=pose()
            canvas=page.locator('.world-canvas')
            canvas.focus()
            if i%4<2:
                page.keyboard.press('Enter' if i%4==0 else 'Space')
            else:
                point=page.evaluate("""id=>{
                    const w=__octopi.world,o=w.entrance(id),{cam,T}=w.state();
                    const r=document.querySelector('.world-canvas').getBoundingClientRect();
                    return [r.left+(o.x+.5-cam.x)*T,r.top+(o.y-.5-cam.y)*T];
                }""",name)
                (page.mouse.click if i%4==2 else page.touchscreen.tap)(*point)
            if building['existing']:
                page.locator('.enter-building').click()
            page.wait_for_selector('.interior-floor')
            page.wait_for_function('()=>__octopi.world.interior()?.scale>1')
            page.wait_for_timeout(240)
            assert inside()['id']==name and inside().get('helper'),(inside(),name)
            shot('.interior-room','room-'+name)
            if name=='fen':
                assert still(), 'Reduced motion must freeze idle room animation'
                # Free movement, a following companion, and a solid back wall.
                origin=inside()
                hold('ArrowUp','p.y<6.26')
                assert inside()['y']>=6.21 and inside()['helper']!=origin['helper']
                hold('d','p.x>11.8')
                hold('ArrowLeft','p.x<10.7')
                hold('s','p.y>6.70')
                page.wait_for_timeout(80)
                assert inside()['y']<6.81,inside()
                page.keyboard.press('Space')
                page.wait_for_selector('.world-dialog:visible')
                page.keyboard.press('Escape')
                assert inside()['id']==name
            # Self-guided rooms have no invisible host or empty Talk button.
            assert bool(inside().get('person'))!=exhibit,name
            assert page.locator('.interior-person').count()==int(not exhibit),name
            if not exhibit:
                p=inside()['person']
                press_at(p['x']+.5,p['y']+.3,i%2==0)
                page.wait_for_selector('.world-dialog:visible .remnant-portrait')
                page.keyboard.press('Escape')
                assert inside()['id']==name
            has_desk=exhibit or bool(building['interior'].get('station'))
            assert page.locator('.interior-furniture').count()==int(has_desk),name
            if has_desk:
                p=inside()['station']
                press_at(p['x']+.5,p['y']-.1,i%2==1)
                page.wait_for_selector('.world-dialog:visible')
                if exhibit:
                    inspect_exhibit(building['exhibit'],restored=True)
                page.keyboard.press('Escape')
                assert inside()['id']==name
            page.set_viewport_size({'width':390,'height':820})
            page.wait_for_timeout(100)
            assert page.locator('.interior-room').evaluate('el=>el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1')
            shot('.interior-room','phone-'+name)
            page.locator('.interior-furniture' if exhibit else '.interior-person').tap()
            page.wait_for_selector('.world-dialog:visible')
            page.keyboard.press('Escape')
            page.set_viewport_size({'width':1280,'height':900})
            page.wait_for_timeout(80)
            if i%3==0:
                page.keyboard.press('Escape')
            elif i%3==1:
                page.locator('.interior-exit').click()
            else:
                press_at(7.5,9.7)
            page.wait_for_selector('.interior-room',state='detached')
            assert pose()==old,(name,pose(),old)
            if name=='fen':
                # The Lighthouse roof runs off the top at close zoom. Its
                # house sign stays visible and takes you directly inside.
                sign=page.evaluate("""()=>{
                    const w=__octopi.world,o=w.entrance('fen'),{cam,T}=w.state();
                    const r=document.querySelector('.world-canvas').getBoundingClientRect();
                    return [r.left+(o.x+.5-cam.x)*T,r.top+T*.35];
                }""")
                page.touchscreen.tap(*sign)
                page.wait_for_selector('.interior-room[data-resident="fen"]')
                hold('s','!p')
                assert not inside()
            if first_here or exhibit:
                page.keyboard.press('m')
                chart=page.locator('.world-map-canvas')
                chart.wait_for()
                point=chart.evaluate("""(c,id)=>{
                    const w=__octopi.world, o=w.entrance(id),r=c.getBoundingClientRect();
                    return [r.left+c.clientLeft+(o.x+.5)*c.clientWidth/w.map.width,
                            r.top+c.clientTop+(o.y+.5)*c.clientHeight/w.map.height];
                }""",name)
                page.mouse.click(*point)
                page.wait_for_function('id=>__octopi.world.interior()?.id===id',arg=name)
                page.keyboard.press('Escape')
                page.wait_for_selector('.interior-room',state='detached')
        page.emulate_media(reduced_motion='no-preference')
        page.goto(base+'#/journal')
        page.wait_for_selector('.sea-book')
        page.goto(base+'#/world')
        page.wait_for_selector('.world-canvas')
        page.evaluate("()=>{const w=__octopi.world;w.travel(w.entrance('rain'))}")
        page.wait_for_selector('.interior-floor')
        page.wait_for_timeout(300)
        assert not still(), 'The night watch should have animated rainfall'
        page.emulate_media(reduced_motion='reduce')
        page.wait_for_timeout(150)
        assert still(), 'Switching to reduced motion inside should stop the rain'
        page.keyboard.press('Escape')
        page.wait_for_selector('.interior-room',state='detached')
        check_hosted_reef(2,'next',restored=False,phone=False)
        check_hosted_reef(3,'split',restored=True,phone=True)
        assert not errors,errors
        print('29 interiors, 87 exterior views, 26 regular hosts, 3 exhibits with and without hosts, 8 quest desks, companion, motion settings, keyboard, touch and mouse passed.')
    finally:
        server.terminate()
        server.wait()
