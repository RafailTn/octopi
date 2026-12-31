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
      // An older first commission paid 8 ink and used up the one-time bonus.
      Object.assign(P.progress().game.gacha, {ink:8, starter:true});
      return COMPANIONS.map(c => [c.id, c.name, c.rarity]);
    }""")

    def click(label):
        page.get_by_role('button', name=label, exact=True).click()

    def state():
        return page.evaluate("import('/octopi/game/runtime/progress.js').then(p=>p.progress().game.gacha)")

    def revisit_pool(action):
        click('← Island')
        places = page.locator('.world-places')
        places.wait_for()
        if not places.evaluate('el => el.open'):
            places.locator('summary').click()
        places.get_by_role('button', name='The Tide Pool · ' + action, exact=True).click()
        summon.wait_for()

    def draw(key, rarity):
        g = state()
        eligible = [row[0] for row in roster if row[2] == rarity
                    and (not g['protection'].get(rarity) or row[0] not in g['owned'])]
        values = [(eligible.index(key) + .5) / len(eligible)]
        if g['sinceLegendary'] < 29:
            values.insert(0, {'common': .9, 'rare': .2, 'legendary': .01}[rarity])
        page.evaluate("""values => {
          const rand = Math.random;
          Math.random = () => values.shift() ?? rand();
          try { document.querySelector('.pool-draw .primary').click(); }
          finally { Math.random = rand; }
        }""", values)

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
    summon = page.get_by_role('button', name='Summon · 10 ink', exact=True)
    film = page.locator('.summon-film')
    banner = page.locator('.pool-banner')
    banner.evaluate('img => img.decode()')
    assert all(name in banner.get_attribute('alt') for _, name, rarity in roster if rarity == 'legendary')
    assert summon.is_disabled() and state()['ink'] == 8
    assert 'Earn 2 more ink to summon your first scientist.' in page.locator('.pool-draw').inner_text()
    assert '30 summons' in page.locator('.pool-countdown').inner_text()
    assert '0/18 recruited' in page.locator('.pool-collection').inner_text()
    for rarity, ink in [('common', 3), ('rare', 5), ('legendary', 7)]:
        assert f'{ink} ink back' in page.locator('.pool-tier.rarity-' + rarity).inner_text()
    click('Camp')
    page.evaluate("import('/octopi/game/runtime/progress.js').then(p=>{p.progress().game.gacha.ink=250})")
    click('Tide Pool')
    assert summon.is_enabled() and not requests
    summon.click()
    playing('summon-rare-bernoulli.mp4')
    assert summon.is_disabled() and not page.locator('.pull').count()
    assert state()['ink'] == 240 and state()['owned'] == {'bernoulli': {'n': 1}}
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
    assert '29 summons' in page.locator('.pool-countdown').inner_text()
    assert '0/2 upgrades' in page.locator('.pool-result').inner_text()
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
        draw(key, rarity)
        playing(f'summon-{rarity}-{key}.mp4')
        if i % 2:
            click('Skip')
        else:
            page.keyboard.press('Escape')
        film.wait_for(state='detached')
        assert page.locator('.pool-result h3').inner_text() == name
        assert 'The ink gathers' not in page.locator('.pool-result').inner_text()
        assert 'The dialogue is fictional.' in page.locator('.pool-result .companion-card').inner_text()
        assert page.locator('.pool-ink b').inner_text() == str(240 - 10*(i+1))
        if key == 'bernoulli':
            assert 'one more hint' in page.locator('.pull-note').inner_text()
            assert '1/2 upgrades' in page.locator('.pool-result').inner_text()
            assert 'next Rare scientist will be new' in page.locator('.pull-note').inner_text()
            page.reload()
            summon.wait_for()
            assert page.locator('.pool-protected').inner_text() == 'Next Rare is new'
            assert banner.evaluate("""async img => {
              await img.decode();
              const art = img.getBoundingClientRect();
              const caption = document.querySelector('.pool-caption').getBoundingClientRect();
              return img.naturalWidth === 3 * img.naturalHeight && Math.abs(art.width - 3 * art.height) < 1
                && art.left >= 0 && art.right <= innerWidth && caption.top >= art.top + art.height * .75;
            }""")
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            shot('pool-protected-' + ('mobile' if web else 'desktop'))
        if key == 'gosset':
            assert not page.locator('.pool-protected').count()
    assert '18/18 recruited' in page.locator('.pool-collection').inner_text()
    page.get_by_text('Scientist upgrades', exact=True).click()
    assert page.locator('.pool-roster li').count() == 18
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    click('Camp')
    card = page.locator('.companion-card', has_text='Jacob Bernoulli')
    assert '1/2 upgrades' in card.inner_text()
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
    assert after['pulls'] == 20 and after['ink'] == before['ink'] - 10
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

    # The final upgrade closes paid draws, even with ample ink after a reload.
    page.emulate_media(reduced_motion='reduce')
    page.unroute('**/*.mp4')
    click('Camp')
    page.evaluate("""async () => {
      const P = await import('/octopi/game/runtime/progress.js');
      P.chooseTraveller('female');
      const g = P.progress().game.gacha;
      for (const o of Object.values(g.owned)) o.n = 3;
      g.owned.bernoulli.n = 2;
      g.sinceLegendary = 29;
      g.ink = 50;
    }""")
    click('Tide Pool')
    assert 'on the next summon' in page.locator('.pool-countdown').inner_text()
    draw('laplace', 'legendary')
    assert '7 ink back' in page.locator('.pull-note').inner_text() and state()['ink'] == 47
    assert '30 summons' in page.locator('.pool-countdown').inner_text()
    assert not page.locator('.pool-protected').count()
    revisit_pool('summon a scientist')
    draw('bernoulli', 'rare')
    assert summon.is_disabled() and state()['ink'] == 37
    assert '2/2 upgrades' in page.locator('.pool-result').inner_text()
    revisit_pool('view your collection')
    assert summon.is_disabled() and state()['ink'] == 37
    page.reload()
    summon.wait_for()
    assert summon.is_disabled() and 'Collection complete' in page.locator('.pool-next').inner_text()
    assert '18/18 fully upgraded' in page.locator('.pool-collection').inner_text()
    assert page.evaluate("""async () => {
      const P = await import('/octopi/game/runtime/progress.js');
      const UI = await import('/octopi/game/lib/ui.js');
      return P.pullCompanion() === null && UI.poolOffer(P.gameView()) === null;
    }""")
    assert state()['ink'] == 37
    click('Camp')
    before = state()
    replay.click()
    playing('summon-rare-bernoulli.mp4')
    page.keyboard.press('Escape')
    film.wait_for(state='detached')
    assert state() == before
    assert not errors and not page.evaluate('window.__octopi.errors')
    print('Web' if web else 'Desktop', 'all 18 films, protection, refunds, final upgrade, replay, input and error recovery passed', flush=True)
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
