"""Check static play, isolation, recovery and transfers using disposable data."""
import json
import os
from pathlib import Path
import subprocess
import tempfile
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
from voyage_checks import check_continue, check_opening
from web_preview import serve_web

root = Path(__file__).resolve().parents[2]


def click(page, label):
    page.get_by_role('button', name=label, exact=True).click()


def export(page, slot):
    click(page, 'Save Files')
    click(page, 'Export Voyage')
    with page.expect_download() as download:
        page.locator('.slot').nth(slot - 1).click()
    return download.value.path().read_bytes()


def pick_file(page, body):
    with page.expect_file_chooser() as picker:
        click(page, 'Import Voyage')
    picker.value.set_files({'name': 'octopi.json', 'mimeType': 'application/json', 'buffer': body})


def import_slot(page, body, slot):
    pick_file(page, body)
    page.locator('.slot').nth(slot - 1).click()
    click(page, 'Import this voyage')
    page.wait_for_selector('.world-canvas')
    assert f'slot={slot}' in page.url


def return_home(page):
    page.keyboard.press('Escape')
    click(page, 'Save & Return to Title')
    page.wait_for_selector('.title-panel nav')


def check_quest_reload(browser, base):
    """Reload immediately after a puzzle move, before the movement autosave."""
    context = browser.new_context(reduced_motion='reduce')
    page = context.new_page()
    page.set_default_timeout(10000)
    page.goto(base)
    click(page, 'Save Files')
    import_slot(page, json.dumps({
        'version': 2, 'checkpoints': {'foundations/0': {'best': 1}},
        'game': {'traveller': 'female', 'world': {'island': 'foundations', 'x': -1, 'y': -1}},
    }).encode(), 1)

    def open_reports():
        page.locator('.world-places summary').click()
        page.locator('.world-places button').filter(has_text='Enter Widow’s Cottage').click()
        page.locator('.interior-furniture').click()
        page.locator('.world-dialog button[data-beat="nine/bundle"]').click()
        return page.locator('.quest-device input')

    slider = open_reports()
    slider.press('ArrowRight')
    assert slider.input_value() == '1'
    page.reload()
    page.wait_for_selector('.world-canvas')
    assert not page.locator('.interior-room').count()
    assert open_reports().input_value() == '1'
    assert page.locator('.quest-fasten button').is_disabled()

    # A second tab takes ownership. The original tab's interrupted write
    # must not overwrite that newer revision when it reloads.
    other = context.new_page()
    other.goto(page.url)
    other.wait_for_selector('.world-canvas')
    slider.press('ArrowRight')
    assert slider.input_value() == '2'
    page.reload()
    page.wait_for_selector('.world-canvas')
    assert open_reports().input_value() == '1'
    context.close()


def checkpoint_note(browser, base, state=None):
    """Flag a generated card on a retry and inspect the saved lesson note."""
    page = browser.new_page(reduced_motion='reduce')
    page.set_default_timeout(10000)
    page.goto(base + '?slot=2#/reference')
    page.get_by_role('searchbox').wait_for()
    page.evaluate("""async () => {
      const {progress} = await import('/octopi/game/runtime/progress.js');
      const p = progress();
      const {findTrack} = await import('/octopi/content/course.js');
      for (const {id} of findTrack('foundations').units[0].lessons) p.lessons[id] = {done:true};
      p.game.battle.foes.foundations.monster = 2;
      p.checkpoints['foundations/0'] = {best:0, runs:2};
      location.hash = '/checkpoint/foundations/0';
    }""")
    page.get_by_role('button', name='Flag', exact=True).wait_for()
    card = page.evaluate("""async () => {
      const p = __octopi.player;
      p.go(p.items.findIndex(i => i.lesson.steps[i.index].kind === 'choice'));
      await p.ready;
      const {lesson, index, step} = p.view;
      return {lesson:lesson.id, step:index, checkpoint:{
        district:'foundations/0', run:2, id:step.id, body:step.body, options:step.options.map(o => o.text)
      }};
    }""")
    page.once('dialog', lambda prompt: prompt.accept('Check these options'))
    if state:
        with page.expect_response('**/api/flag'):
            click(page, 'Flag')
        saved = json.loads((state/'flags.json').read_text())[-1]
    else:
        click(page, 'Flag')
        saved = page.wait_for_function("""async () => {
          const db = await import('/octopi/game/runtime/browser-storage.js');
          return (await db.readFlags()).at(-1);
        }""").json_value()
    assert saved.pop('at')
    assert saved == {**card, 'note': 'Check these options'}, saved
    page.close()


def test(browser, base, desktop, state):
    errors = []
    context = browser.new_context(reduced_motion='reduce')
    context.set_default_timeout(10000)
    context.on('request', lambda r: errors.append(r.url) if
               r.method != 'GET' or '/api/' in r.url or urlparse(r.url).netloc != urlparse(base).netloc else None)
    context.on('response', lambda r: errors.append((r.status, r.url)) if r.status >= 400 else None)
    context.on('weberror', lambda e: errors.append(str(e.error)))
    web = context.new_page()
    web.goto(base)
    assert web.get_by_role('button', name='Continue').is_disabled()
    if os.environ.get('OCTOPI_TEST_SHOTS'):
        web.screenshot(path=str(Path(os.environ['OCTOPI_TEST_SHOTS']) / 'web-title.png'))
    for slot in (1, 2, 3):
        click(web, 'New Voyage')
        web.locator('.slot').nth(slot - 1).click()
        click(web, 'Female' if slot == 2 else 'Male')
        click(web, 'Begin voyage')
        check_opening(web)
        web.wait_for_selector('.landing-scene')
        click(web, 'Leave')
        assert f'slot={slot}' in web.url
        if slot == 1:
            web.locator('.world-places summary').click()
            web.locator('.world-places button').filter(has_text='Enter Lighthouse').click()
            web.locator('.interior-room[data-resident="fen"]').wait_for()
            web.locator('.interior-person').click()
            web.wait_for_selector('.world-dialog:visible .remnant-portrait')
            web.keyboard.press('Escape')
            assert web.locator('.interior-floor').is_visible()
            click(web, 'Leave building')
        web.evaluate("""async slot => {
          const p = await import('./octopi/game/runtime/progress.js');
          p.markFound('keepsake-' + slot);
          await p.flagStep('f01-randomness', slot, 'Check this clue');
        }""", slot)
        return_home(web)
    web.reload()
    check_continue(web)
    assert 'slot=3' in web.url
    # Another profile cannot load the first player's slots, even on the same host.
    other = browser.new_page(viewport={'width':390, 'height':780})
    other.goto(base)
    assert other.get_by_role('button', name='Continue').is_disabled()
    click(other, 'Load Voyage')
    assert other.locator('.slot:disabled').count() == 3
    click(other, 'Back')

    # Two tabs in the same profile share the data, with stale writes refused.
    second = context.new_page()
    second.goto(web.url)
    second.wait_for_selector('.world-canvas')
    web.keyboard.press('Escape')
    click(web, 'Save & Return to Title')
    web.get_by_text('Save failed. Stay here and retry.').wait_for()
    assert web.locator('.sounding-desk').is_visible()
    web.close()
    return_home(second)
    body = export(second, 2)
    copy = json.loads(body)
    assert copy['game']['traveller'] == 'female'
    assert copy['game']['journal']['found']['keepsake-2']
    with second.expect_download() as flags:
        click(second, 'Export Lesson Notes')
    assert len(json.loads(flags.value.path().read_text())) == 3

    # A bad import never opens the replacement prompt. Import a valid export
    # into the desktop game, then transfer it back to a clean browser profile.
    pick_file(second, b'{"version":2,"game":{"traveller":"male","journal":{"seen":1}}}')
    second.get_by_text('Your saves have not changed.', exact=False).wait_for()
    pick_file(second, body)
    second.locator('.slot').first.click()
    second.get_by_text('Replace voyage 1?').wait_for()
    click(second, 'Back')
    click(second, 'Back')
    click(second, 'Back')
    assert json.loads(export(second, 1))['game']['traveller'] == 'male'
    app = browser.new_page()
    app.set_default_timeout(10000)
    app.goto(desktop)
    click(app, 'Save Files')
    # A broken scientist record must be rejected before the slot picker opens.
    broken = json.loads(body)
    broken['game']['gacha'] = {'owned': {'bernoulli': {}}, 'party': ['bernoulli']}
    pick_file(app, json.dumps(broken).encode())
    app.get_by_text('Your saves have not changed.', exact=False).wait_for()
    assert not app.locator('.slot').count() and not (state/'progress.json').exists()
    import_slot(app, body, 1)
    return_home(app)
    disk = json.loads((state/'progress.json').read_text())
    assert disk['game']['journal']['found']['keepsake-2']
    assert disk['_save']['writer'] != copy['_save']['writer']
    from_disk = export(app, 1)
    click(other, 'Save Files')
    assert other.locator('.title-panel').evaluate('el => el.scrollWidth <= el.clientWidth')
    if os.environ.get('OCTOPI_TEST_SHOTS'):
        other.screenshot(path=str(Path(os.environ['OCTOPI_TEST_SHOTS']) / 'web-files.png'))
    import_slot(other, from_disk, 3)
    return_home(other)
    assert json.loads(export(other, 3))['game']['journal']['found']['keepsake-2']

    # Damage just a disposable primary. Restore the known-good backup in place.
    second.evaluate("""async () => {
      const open = indexedDB.open('octopi-game');
      await new Promise(resolve => open.onsuccess = resolve);
      const tx = open.result.transaction('voyages','readwrite');
      const store = tx.objectStore('voyages'), read = store.get(3);
      read.onsuccess = () => {
        const record = read.result;
        record.current.data = {version:999};
        store.put(record);
      };
      await new Promise(resolve => tx.oncomplete = resolve);
      open.result.close();
    }""")
    second.reload()
    click(second, 'Load Voyage')
    second.locator('.slot').last.click()
    click(second, 'Restore backup')
    second.wait_for_selector('.world-canvas')
    return_home(second)
    assert json.loads(export(second, 3))['game']['journal']['found']['keepsake-3']
    assert not errors, errors
    check_quest_reload(browser, base)
    print('An unfinished quest at the writing desk survived an immediate browser reload.')
    checkpoint_note(browser, base)
    checkpoint_note(browser, desktop, state)
    print('Desktop and web notes identify the exact guardian question and choices.')
    print('Three browser slots, reload, profile isolation, tab conflicts, backup recovery, notes and two-way save transfers passed.')


with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    server, base = serve_web()
    local = subprocess.Popen(['node', str(root / 'game/server.mjs'), '--ready-file', '-', '--port', '0',
                              '--no-idle-exit', '--no-runtime-file'], stdout=subprocess.PIPE, text=True,
                             env={**os.environ, 'OCTOPI_GAME_STATE_DIR':state})
    try:
        browser = pw.chromium.launch()
        test(browser, base, json.loads(local.stdout.readline())['url'], Path(state))
        browser.close()
    finally:
        server.shutdown()
        server.server_close()
        local.terminate()
        local.wait()
