"""Replay a pre-campaign Harbour desk in isolated Chromium voyages."""
import argparse
import itertools
import json
import os
from pathlib import Path
import subprocess
import tempfile

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--pilot-only', action='store_true', help='run against the original pilot without comparisons')
args = parser.parse_args()
districts = {'foundations': 2, 'maths': 10, 'modelling': 8, 'causal': 5}
harbour = {'pin': 'index', 'stance': 'question', 'deskSeen': True}
lessons = ['f01-randomness', 'f02-conditional', 'f03-discrete', 'f04-continuous', 'f05-summaries']
events = {'knocking/shell': True, 'knocking/code': True, 'knocking/crossing': True,
          'knocking/wreck': True, 'knocking/answer': 'name', 'voyage/chart': True,
          'voyage/wreckage': True, 'voyage/pins': True}


def fixture(count):
    if count == 1:
        pending = fixture(2)
        pending['checkpoints']['maths/9']['best'] = .79
        return pending
    islands = list(districts)[:count]
    return {'version': 2, 'lessons': {key: {'done': True} for key in lessons},
            'checkpoints': {f'{key}/{i}': {'best': .8} for key in islands
                            for i in range(districts[key])}
                           if count else {'foundations/0': {'best': .8}},
            'game': {'traveller': 'female', 'quests': {'harbour': harbour,
                     'stories': {'done': events, 'known': {}, 'drafts': {}}},
                     'battle': {'foes': {key: {'monster': 4 if count else 2, 'solved': 0, 'visits': []}
                                         for key in islands or ['foundations']}}}}


def save(page, path):
    assert page.evaluate("import('/octopi/game/runtime/progress.js').then(P=>P.saveNow())")
    data = json.loads(path.read_text())
    data.pop('_save', None)  # Server revisions change with each explicit save.
    return data


def snapshot(page, name):
    if folder := os.environ.get('OCTOPI_TEST_SHOTS'):
        Path(folder).mkdir(exist_ok=True, parents=True)
        page.screenshot(path=str(Path(folder) / f'{name}.png'))


def verify(page, slot, count):
    page.goto(f'{base}?slot={slot}#/journal')
    page.wait_for_selector('.sea-book')
    path = paths[slot]
    before = save(page, path)
    assert before['checkpoints'] == fixture(count)['checkpoints']
    assert before['game']['quests']['harbour'] == harbour
    assert before['game']['quests']['stories']['done'] == events
    if not count:
        page.get_by_text('Harbour register · Driftwood', exact=True).tap()
        folio = page.locator('.harbour-folio')
        assert folio.locator('[data-source="index"]').get_attribute('aria-pressed') == 'true'
        assert 'Both keel stamps' in folio.locator('.harbour-reading').inner_text()
        folio.get_by_text('At the Heron’s desk', exact=False).tap()
        assert folio.locator('[data-stance="question"]').get_attribute('aria-pressed') == 'true'
        folio.locator('[data-stance="question"]').scroll_into_view_if_needed()
        snapshot(page, 'pilot-desk')
    for attempt in range(2):
        table = page.locator('.campaign-table')
        if count < 2:
            assert table.count() == 0
            assert 'Two kinds of absence' not in page.locator('.sea-book').text_content()
        elif not args.pilot_only:
            table.wait_for()
            actual = table.locator('details[data-pair]').evaluate_all('els=>els.map(e=>e.dataset.pair)')
            expected = ['+'.join(pair) for pair in itertools.combinations(list(districts)[:count], 2)]
            assert sorted(actual) == sorted(expected), actual
            for key in expected:
                item = table.locator(f'details[data-pair="{key}"]')
                summary = item.locator('summary').first
                if not item.evaluate('e=>e.open'):
                    if count == 2:
                        summary.tap()
                    else:
                        summary.press('Enter')
                assert item.evaluate('e=>e.open && e.innerText.trim().length > e.querySelector("summary").innerText.trim().length')
                clues = item.locator('.source-slips blockquote').all_inner_texts()
                assert len(clues) == 2 and all(c.strip() for c in clues)
                if key == 'foundations+maths':
                    assert 'Two kinds of absence' in summary.inner_text()
                    notes = item.locator('.source-slips details')
                    assert notes.count() == 1
                    notes.locator('summary').tap()
                    assert notes.locator('p').inner_text().strip()
                assert table.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
            snapshot(page, f'comparisons-{count}')
        assert save(page, path) == before, f'slot {slot} changed while reading'
        if not attempt:
            page.reload()
            page.wait_for_selector('.sea-book')
    print(f'Slot {slot}: {count} completed islands, read-only after reload', flush=True)


with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    paths = {i: Path(state) / ('progress.json' if i == 1 else f'progress-{i}.json') for i in (1, 2, 3)}
    counts = {1: 0, 2: 2, 3: 4}
    for slot, path in paths.items():
        path.write_text(json.dumps(fixture(counts[slot])))
    server = subprocess.Popen(['node', str(root / 'game/server.mjs'), '--ready-file', '-', '--port', '0',
                               '--no-runtime-file', '--no-idle-exit'], stdout=subprocess.PIPE,
                              text=True, env={**os.environ, 'OCTOPI_GAME_STATE_DIR': state})
    try:
        base = json.loads(server.stdout.readline())['url']
        browser = pw.chromium.launch()
        errors = []
        context = browser.new_context(has_touch=True, reduced_motion='reduce')
        for slot, count in [*counts.items(), (1, 1)]:
            if count == 1:
                # A separate old save in the same browser after viewing all pairs.
                paths[slot].write_text(json.dumps(fixture(count)))
            others = {p: p.read_bytes() for i, p in paths.items() if i != slot}
            page = context.new_page()
            page.set_viewport_size({'width': 1280, 'height': 900} if slot == 3 else {'width': 390, 'height': 844})
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.set_default_timeout(6000)
            verify(page, slot, count)
            page.close()
            assert all(p.read_bytes() == data for p, data in others.items()), 'cross-slot write'
        assert not errors, errors
        browser.close()
    finally:
        server.terminate()
        server.wait()
