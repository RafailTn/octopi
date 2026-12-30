"""Shared browser checks for starting and loading voyages from the title."""
import os
from pathlib import Path


def check_opening(page, finish='click'):
    film = page.locator('.voyage-intro video')
    skip = page.get_by_role('button', name='Skip', exact=True)
    page.wait_for_function("""() => {
        const v = document.querySelector('.voyage-intro video');
        return v && v.currentSrc.endsWith('/game/media/the-last-ferry.mp4')
          && v.videoWidth === 1280 && v.duration === 12 && v.currentTime > .1 && !v.paused;
    }""")
    assert not film.evaluate('v => v.controls')
    assert not page.locator('.world-canvas').count()
    box = skip.bounding_box()
    assert box['height'] >= 44 and box['width'] >= 44
    before = film.evaluate('v => v.currentTime')
    page.keyboard.press('Escape')
    page.keyboard.press('Enter')
    page.keyboard.press('Space')
    page.mouse.click(box['x'] - 3, box['y'] + box['height']/2)
    page.mouse.dblclick(page.viewport_size['width']/2, page.viewport_size['height']/2)
    if finish == 'tap':
        page.touchscreen.tap(20, 20)
        page.touchscreen.tap(160, 410)
    page.wait_for_function("""t => {
        const v = document.querySelector('.voyage-intro video');
        return v && !v.paused && v.currentTime > t + .15;
    }""", arg=before)
    assert not page.locator('.landing-scene').count()
    if directory := os.environ.get('OCTOPI_TEST_SHOTS'):
        page.screenshot(path=Path(directory) / f'opening-{finish}.png')
    if finish == 'watch':
        video = film.element_handle()
        film.wait_for(state='detached', timeout=20000)
        assert video.evaluate('v => v.ended')
    elif finish == 'tap':
        skip.tap()
    else:
        skip.click()
    film.wait_for(state='detached')


def check_continue(page):
    # Hold the terrain until a placeholder island would have been visible.
    # A full navigation would also lose the reference to the original title.
    pattern = '**/night/ground.png'
    held = []
    page.route(pattern, held.append)
    page.evaluate("window.originalTitle = document.querySelector('.observatory-title')")
    try:
        page.get_by_role('button', name='Continue', exact=True).click()
        page.wait_for_selector('.world-canvas', state='attached')
        page.evaluate('new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))')
        assert held, 'The saved island did not request terrain'
        assert page.evaluate('window.originalTitle?.isConnected'), 'Continue replaced the title too early'
        assert page.locator('.observatory-title').is_visible()
        assert page.locator('.world-canvas').is_hidden()
        assert not page.locator('.boot').count()
        page.keyboard.press('Escape')
        assert not page.locator('.sounding-desk').count()
    finally:
        for request in held:
            request.continue_()
        page.unroute(pattern)
    page.wait_for_selector('.world-canvas')
    assert not page.locator('.observatory-title').count()
    assert page.evaluate("document.activeElement.matches('.world-canvas')")
