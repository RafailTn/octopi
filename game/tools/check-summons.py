"""Play the Tide Pool films with temporary desktop and browser saves."""
import json
import os
from pathlib import Path
import subprocess
import tempfile
from urllib.parse import urljoin

from playwright.sync_api import sync_playwright
from web_preview import serve_web

root = Path(__file__).resolve().parents[2]


def check(browser, base, web=False):
    page = browser.new_page(viewport={'width': 1280, 'height': 720}, has_touch=True, reduced_motion='no-preference')
    page.set_default_timeout(12000)
    errors, requests = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: requests.append(r.url) if r.url.endswith('.mp4') else None)
    page.goto(base + '?slot=1#/camp')
    page.wait_for_selector('.companion-grid')
    roster = page.evaluate("""async () => {
      const {COMPANIONS} = await import('/octopi/game/lib/companions.js');
      const P = await import('/octopi/game/runtime/progress.js');
      P.progress().game.gacha.ink = 200;
      return COMPANIONS.map(c => [c.id, c.name, c.rarity]);
    }""")

    def click(label):
        page.get_by_role('button', name=label, exact=True).click()

    def state():
        return page.evaluate("import('/octopi/game/runtime/progress.js').then(p=>p.progress().game.gacha)")

    def playing(filename):
        page.wait_for_function("""file => {
            const v = document.querySelector('.summon-film[open] video');
            return v && v.currentSrc.endsWith('/'+file) && v.videoWidth === 1280 && v.videoHeight === 720
                && !v.paused && v.currentTime > .05 && v.duration > 8;
        }""", arg=filename)

    def shot(name):
        if directory := os.environ.get('OCTOPI_TEST_SHOTS'):
            page.screenshot(path=Path(directory) / (name + '.png'))

    click('Tide Pool')
    summon = page.get_by_role('button', name='Summon · 8 ink', exact=True)
    film = page.locator('.summon-film')
    assert summon.is_enabled() and not requests
    summon.click()
    playing('summon-rare-bernoulli.mp4')
    assert summon.is_disabled() and not page.locator('.pull').count()
    assert state()['ink'] == 192 and state()['owned'] == {'bernoulli': {'n': 1}}
    assert all(r.endswith('/summon-rare-bernoulli.mp4') for r in requests)
    click('Mute')
    assert film.locator('video').evaluate('v => v.muted')
    click('Unmute')
    if web:
        page.set_viewport_size({'width': 390, 'height': 844})
        page.wait_for_function("() => document.querySelector('video').currentTime > 4.4")
        shot('summon-mobile')
        page.locator('.summon-skip').tap()
    else:
        page.wait_for_function("() => document.querySelector('video').currentTime > 4.4")
        shot('summon-desktop')
        # Let the entire first reveal play without a skip.
    film.wait_for(state='detached')
    assert 'Bernoulli joins your party' in page.locator('.pool-result').inner_text()
    assert 'The ink gathers into the outline of a stranger.' in page.locator('.pool-result').inner_text()
    assert 'The dialogue is fictional.' in page.locator('.pool-result .companion-card').inner_text()
    assert page.locator('.pool-result').evaluate('el => document.activeElement === el')
    if not web:
        media = urljoin(base, '/octopi/game/media/summons/summon-rare-bernoulli.mp4')
        size = (root/'game/media/summons/summon-rare-bernoulli.mp4').stat().st_size
        for request, start, end in [('0-1', 0, 1), ('-16', size-16, size-1), (f'{size-4}-', size-4, size-1)]:
            response = page.request.get(media, headers={'Range': 'bytes='+request})
            assert response.status == 206 and response.headers['content-type'] == 'video/mp4'
            assert response.headers['content-range'] == f'bytes {start}-{end}/{size}'
            assert len(response.body()) == end-start+1
        assert page.request.get(media, headers={'Range': f'bytes={size}-'}).status == 416

    # Pick a known rarity and scientist for each draw, exercising the real
    # roll, payment, save, player and result card, including a duplicate.
    for i, (key, name, rarity) in enumerate(roster):
        index = [row[0] for row in roster if row[2] == rarity].index(key)
        page.evaluate("""([roll, index]) => {
          const values = [roll, (index + 0.5) / 6];
          const rand = Math.random;
          Math.random = () => values.shift() ?? rand();
          try { document.querySelector('.pool-draw .primary').click(); }
          finally { Math.random = rand; }
        }""", [{'common': .9, 'rare': .2, 'legendary': .01}[rarity], index])
        playing(f'summon-{rarity}-{key}.mp4')
        if i % 2:
            click('Skip')
        else:
            page.keyboard.press('Escape')
        film.wait_for(state='detached')
        assert page.locator('.pool-result h3').inner_text() == name
        assert 'The ink gathers' not in page.locator('.pool-result').inner_text()
        assert 'The dialogue is fictional.' in page.locator('.pool-result .companion-card').inner_text()
        assert page.locator('.pool-ink b').inner_text() == str(192 - 8*(i+1))
        if key == 'bernoulli':
            assert 'one more hint' in page.locator('.pull-note').inner_text()
    click('Camp')
    card = page.locator('.companion-card', has_text='Jacob Bernoulli')
    replay = card.get_by_role('button', name='Replay animation')
    replay.wait_for()
    before = state()
    assert len(before['owned']) == 18 and before['pulls'] == 19
    replay.click()
    playing('summon-rare-bernoulli.mp4')
    page.keyboard.press('Escape')
    film.wait_for(state='detached')
    assert state() == before
    assert replay.evaluate('el => document.activeElement === el')
    replay.click()
    playing('summon-rare-bernoulli.mp4')
    page.go_back()
    summon.wait_for()
    assert not film.count() and state() == before

    page.emulate_media(reduced_motion='reduce')
    # Keep Summon under both clicks, even once the result scrolls into view.
    page.set_viewport_size({'width': 1366, 'height': 920})
    request_count = len(requests)
    summon.dblclick(delay=50)
    page.locator('.pull').wait_for()
    after = state()
    assert after['pulls'] == 20 and after['ink'] == before['ink'] - 8
    drawn = [name for key, name, _ in roster if after['owned'][key] != before['owned'][key]]
    assert drawn == [page.locator('.pool-result h3').inner_text()]
    # A new activation is still allowed immediately, including from the keyboard.
    summon.press('Enter')
    assert state()['pulls'] == 21
    assert not film.count() and len(requests) == request_count
    page.emulate_media(reduced_motion='no-preference')
    page.route('**/*.mp4', lambda route: route.abort())
    summon.dblclick(delay=50)
    page.locator('.pull').wait_for()
    assert summon.is_enabled() and not film.count() and len(requests) > request_count
    assert state()['pulls'] == 22
    page.reload()
    summon.wait_for()
    assert state()['pulls'] == 22 and not film.count()
    assert not errors and not page.evaluate('window.__octopi.errors')
    print('Web' if web else 'Desktop', 'all 18 films, duplicate, skip, sound, replay, navigation, reduced motion, double-click, keyboard and error recovery passed', flush=True)
    page.close()


with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    server = subprocess.Popen(['node', str(root/'game/server.mjs'), '--ready-file', '-', '--port', '0',
                               '--no-runtime-file', '--no-idle-exit'], env={**os.environ, 'OCTOPI_GAME_STATE_DIR': state},
                              stdout=subprocess.PIPE, text=True)
    try:
        base = json.loads(server.stdout.readline())['url']
        browser = pw.chromium.launch()
        check(browser, base)
        static, url = serve_web()
        try:
            check(browser, url, web=True)
        finally:
            static.shutdown()
            static.server_close()
        browser.close()
    finally:
        server.terminate()
        server.wait()
