"""Run the title, menu, conflict and recovery flows against disposable saves."""
from pathlib import Path
import tempfile, os, json, subprocess
from playwright.sync_api import sync_playwright
from voyage_checks import check_continue

root = Path(__file__).resolve().parents[2]
with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    server = subprocess.Popen(['node', str(root/'game/server.mjs'), '--ready-file', '-', '--port', '0',
                               '--no-runtime-file', '--no-idle-exit'], stdout=subprocess.PIPE,
                              text=True, env={**os.environ,'OCTOPI_GAME_STATE_DIR':state})
    try:
        base = json.loads(server.stdout.readline())['url']
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={'width':1366,'height':768})
        page.set_default_timeout(6000)
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        def click(text):
            page.get_by_role('button',name=text,exact=True).click()
        def screen(file):
            if os.environ.get('OCTOPI_TEST_SHOTS'):
                page.screenshot(path=str(Path(os.environ['OCTOPI_TEST_SHOTS'])/(file+'.png')))
        def pause():
            page.wait_for_selector('.world-canvas')
            page.keyboard.press('Escape')
            page.wait_for_selector('.sounding-desk')
        page.goto(base)
        assert page.get_by_text('Continue',exact=True).is_disabled()
        screen('title')
        click('Settings')
        page.get_by_label('Reduced motion').check()
        page.keyboard.press('Escape')
        for n in range(1,4):
            click('New Voyage')
            assert 'false' not in page.locator('.title-panel').inner_text()
            page.locator('.slot').nth(n-1).click()
            click('Female' if n==2 else 'Male')
            click('Begin voyage')
            click('Skip')
            page.wait_for_selector('.world-dialog .vn-box')
            click('Leave')
            pause()
            assert f'slot={n}' in page.url
            assert 'game-reduced' in page.locator('html').get_attribute('class')
            screen('desk')
            page.evaluate("window.beforeDesk=window.__octopi.world.state()")
            page.keyboard.press('j')
            page.wait_for_selector('.journal')
            page.keyboard.press('Escape')
            page.wait_for_selector('.sounding-desk')
            assert page.evaluate('JSON.stringify(beforeDesk)===JSON.stringify(__octopi.world.state())')
            page.keyboard.press('m')
            page.wait_for_selector('.world-map')
            page.keyboard.press('Escape')
            page.wait_for_selector('.sounding-desk')
            click('Settings')
            page.keyboard.press('Escape')
            click('Resume')
            pause()
            click('Save & Return to Title')
            page.wait_for_selector('.title-panel nav')
        click('New Voyage')
        page.locator('.slot').first.click()
        page.wait_for_selector('text=Replace this voyage')
        click('Back')
        click('Back')
        check_continue(page)
        pause()
        assert 'slot=3' in page.url
        competing=browser.new_page()
        competing.goto(page.url)
        competing.wait_for_selector('.world-canvas')
        click('Save & Return to Title')
        page.wait_for_selector('text=Save failed',state='visible')
        assert page.locator('dialog').is_visible()
        competing.close()
        page.goto(base)
        files=[Path(state)/f'progress{suffix}.json' for suffix in ('','-2','-3')]
        assert [json.loads(f.read_text())['game']['traveller'] for f in files]==['male','female','male']
        files[1].write_text('{')
        files[2].write_text('{')
        Path(str(files[2])+'.bak').write_text('{')
        page.set_viewport_size({'width':390,'height':780})
        page.reload()
        click('Load Voyage')
        assert page.locator('.slot img').count()==2
        page.locator('.slot img').evaluate_all('(imgs)=>Promise.all(imgs.map(img=>img.decode()))')
        screen('slots')
        page.locator('.slot').last.click()
        page.wait_for_selector('text=Recovery needed')
        click('Back')
        page.locator('.slot').nth(1).click()
        click('Restore backup')
        pause()
        assert json.loads(files[1].read_text())['game']['traveller']=='female'
        assert files[2].read_text()=='{'
        # A failed disk write must never close the browser or abandon the state.
        page.route('**/api/progress?slot=2',lambda route: route.fulfill(status=503,body='offline'))
        click('Save & Quit')
        page.wait_for_selector('text=Save failed')
        assert page.locator('dialog').is_visible()
        page.unroute('**/api/progress?slot=2')
        page.evaluate('window.close=()=>{}')
        click('Save & Quit')
        page.wait_for_selector('text=You can safely close this tab.')
        click('Return to title')
        click('Continue')
        pause()
        assert 'slot=2' in page.url
        # A long legend used to push Close outside the scrollable map on phones.
        page.set_viewport_size({'width':320,'height':568})
        click('Settings')
        page.get_by_label('Text size (%)').select_option(label='150')
        page.get_by_label('High contrast').check()
        click('Back')
        click('Resume')
        page.get_by_text('Map', exact=True).click()
        page.wait_for_selector('.world-map')
        assert page.locator('.world-overlay').evaluate('el => el.scrollWidth <= el.clientWidth')
        assert page.locator('.world-map-head').evaluate(
            'el => el.getBoundingClientRect().top >= el.closest(".world-overlay").getBoundingClientRect().top')
        page.locator('.world-map [data-close]').click()
        pause()
        click('Save & Return to Title')
        page.set_viewport_size({'width':667,'height':320})
        page.wait_for_selector('.title-panel nav')
        assert page.locator('.title-panel nav button').first.evaluate(
            'el => el.getBoundingClientRect().bottom <= innerHeight')
        assert page.locator('.title-panel').evaluate('el => el.scrollWidth <= el.clientWidth')
        assert not errors,errors
        print('Three voyages, settings, pause, recovery and conflict protection passed.')
    finally:
        server.terminate()
        server.wait()
