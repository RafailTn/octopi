"""Shared browser checks for loading a saved voyage from the title."""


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
