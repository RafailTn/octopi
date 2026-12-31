"""Dispose of a local v1 voyage after testing interrupted migration and assessment."""
import json
import os
from pathlib import Path
import subprocess
import tempfile

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    path = Path(state) / 'progress.json'
    path.write_text(json.dumps({'version': 1, 'lessons': {
        'f01-randomness': {'done': True, 'best': 1},
        'f02-conditional': {'done': True, 'best': 1},
    }}))
    server = subprocess.Popen(['node', str(root/'game/server.mjs'), '--ready-file', '-', '--port', '0',
                               '--no-idle-exit', '--no-runtime-file'], stdout=subprocess.PIPE,
                              text=True, env={**os.environ, 'OCTOPI_GAME_STATE_DIR': state})
    try:
        url = json.loads(server.stdout.readline())['url']
        browser = pw.chromium.launch()
        page = browser.new_page(reduced_motion='reduce', bypass_csp=True)
        page.set_default_timeout(12000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))

        def disk():
            assert page.evaluate("async () => (await import('/octopi/game/runtime/progress.js')).saveNow()")
            return json.loads(path.read_text())

        def checkpoint():
            page.goto(url + '#/checkpoint/foundations/0')
            page.wait_for_function("window.__octopi?.player?.game?.mode==='checkpoint' && window.__octopi.view?.()")
            return page.evaluate('window.__octopi.player.items.map(i => i.key)')

        def questions():
            return page.evaluate('window.__octopi.player.items.map(i => i.lesson.steps[i.index])')

        def ask_bernoulli():
            assert not page.get_by_role('button', name='Hint', exact=True).count()
            if page.evaluate('Boolean(window.__octopi.view().planning)'):
                page.get_by_role('button', name='Show options', exact=True).click()
            page.get_by_role('button', name='Ask a companion', exact=True).click()
            page.locator('.companion-pick', has_text='Bernoulli').click()
            page.locator('.companion-hint.tier-rare').wait_for()

        manifest = '**/content/available.json'
        lesson = '**/content/lessons/foundations/f02-conditional.js'
        retry = page.get_by_role('button', name='Retry loading commissions')
        page.route(manifest, lambda route: route.abort())
        page.goto(url + '#/reference')
        retry.wait_for()
        assert len(disk()['reviewMigration']) == 2
        page.unroute(manifest)
        page.route(manifest, lambda route: route.fulfill(json=['f01-randomness']))
        retry.click()
        retry.wait_for()
        assert len(disk()['reviewMigration']) == 2
        page.unroute(manifest)
        page.route(lesson, lambda route: route.abort())
        retry.click()
        page.wait_for_function('window.__octopi?.ready')
        partial = disk()
        assert partial['reviewMigration'] == ['f02-conditional'] and len(partial['review']) == 6
        page.unroute(lesson)
        page.reload()
        page.wait_for_function('window.__octopi?.ready')
        recovered = disk()
        assert 'reviewMigration' not in recovered and len(recovered['review']) == 12
        assert all(recovered['review'][k] == v for k, v in partial['review'].items())

        # Resume a legacy seven-question paper drawn when two records sufficed.
        page.evaluate("""async () => {
          const P=await import('/octopi/game/runtime/progress.js');
          const {stepKey,REVIEWABLE}=await import('/octopi/app/runtime/steps.js');
          const {findTrack}=await import('/octopi/content/course.js');
          const keys=[];
          for (const {id} of findTrack('foundations').units[0].lessons) {
            if (P.isDone(id)) {
              const {default:lesson}=await import('/octopi/content/lessons/foundations/'+id+'.js');
              lesson.steps.forEach((s,j)=>{
                if((s.phase==='transfer'||(s.phase==='practice'&&!s.support)) && REVIEWABLE.has(s.kind) && s.kind!=='recall')
                  keys.push(P.keyOf(id,stepKey(s,j)));
              });
            }
            P.progress().lessons[id] ||= {done:true};
          }
          P.checkpointKeys('foundations/0',keys,keys);
          P.progress().game.battle.foes.foundations.monster=2;
          P.progress().game.gacha.ink=10;
          P.setWorldPos({island:'foundations',x:-1,y:-1});
        }""")
        page.goto(url + '#/pool')
        page.get_by_role('button', name='Summon · 10 ink', exact=True).click()
        original = checkpoint()
        assert len(original) == 7
        paper = questions()
        assert len({q['body'] for q in paper}) == 7
        assert any('beacon at Lantern Point' in q['body'] for q in paper)
        assert any('wet powder' in q['body'] for q in paper)
        ask_bernoulli()
        reply = page.locator('.companion-hint.tier-rare')
        original_hint = reply.inner_text()
        charges = disk()['game']['gacha']['charges']
        page.reload()
        assert checkpoint() == original
        if page.evaluate('Boolean(window.__octopi.view().planning)'):
            assert not reply.count()
            page.get_by_role('button', name='Show options', exact=True).click()
        assert reply.inner_text() == original_hint
        assert disk()['game']['gacha']['charges'] == charges
        page.evaluate('window.__octopi.view().autoSolve()')
        scope = 'checkpoint/foundations/0'
        marks = disk()['game']['assessments'][scope]
        assert marks['results'][original[0]]['assist']['companion'] == 'bernoulli'
        page.goto(url + '#/lesson/f03-discrete')
        page.get_by_role('button', name='Skip the warm-up', exact=True).click()
        page.wait_for_function("window.__octopi?.player?.game?.mode==='lesson' && window.__octopi.view?.()")
        complete = """async () => {
          for (let i=0; i<50 && window.__octopi.player; i++) {
            const p = window.__octopi.player;
            await p.ready;
            if (!p.view.passed) p.view.autoSolve();
            p.primary();
          }
        }"""
        page.evaluate(complete)
        assert disk()['lessons']['f03-discrete']['runs']==1
        page.route(lesson, lambda route: route.abort())
        page.goto(url + '#/checkpoint/foundations/0')
        page.reload()
        page.get_by_role('button', name='Retry checkpoint').wait_for()
        interrupted = disk()
        assert not interrupted['checkpoints'] and interrupted['game']['assessments'][scope] == marks
        page.unroute(lesson)
        page.reload()
        assert checkpoint() == original
        assert questions() == paper
        # The first mark persists even after solving that item unaided on replay.
        page.evaluate(complete)
        finished = disk()
        assert finished['game']['finals']['foundations/0'] == {'right': 6, 'total': 7}
        assert scope not in finished['game'].get('assessments', {})
        assert not finished['checkpoints']
        assert not errors and not page.evaluate('window.__octopi.errors')
        print('Missing and partial manifest, partial v1 migration, full recovery, expanded checkpoint pool, '
              'failed reload and retained 6/7 before final passed')

        # Exercise the page and the keeper's dialogue. An outage must neither
        # count as a new problem attempt nor clear a previous hint on retry.
        bank = '**/game/problems/foundations/f01-randomness.js*'
        retry = page.get_by_role('button', name='Retry trial', exact=True)
        back = page.get_by_role('button', name='Back to the island', exact=True)
        trial_ready = "window.__octopi?.player?.game?.mode==='trial' && window.__octopi.view?.()"
        failures = []

        def block_bank(route):
            failures.append(route.request.url)
            route.abort()

        page.route(bank, block_bank)
        page.goto(url + '#/trial/f01-randomness')
        retry.wait_for()
        assert back.is_visible() and disk()['game']['trials'] == finished['game']['trials']
        page.unroute(bank)
        retry.click()
        page.wait_for_function(trial_ready)
        assert len(failures) == 1
        ask_bernoulli()
        trial_hint = reply.inner_text()
        prior = disk()['game']
        scope = 'trial/f01-randomness'
        attempt = prior['assessments'][scope]['attempts']['f01-randomness#all-same']
        assert attempt['asked'] == ['bernoulli'] and attempt['assist']['companion'] == 'bernoulli'
        assert prior['gacha']['charges']['used']['bernoulli'] == 2
        assert not page.evaluate('window.__octopi.errors')

        page.route(bank, block_bank)
        page.reload()
        retry.wait_for()
        back.click()
        page.get_by_role('button', name='Female', exact=True).click()
        page.wait_for_function('window.__octopi.world?.find("keeper","f01-randomness")')
        page.evaluate("""() => {
          const w=window.__octopi.world;
          w.travel(w.find('keeper','f01-randomness'));
        }""")
        page.locator('.world-dialog:not([hidden])').wait_for()
        for _ in range(15):
            if page.locator('.world-dialog .vn-choices').is_visible():
                break
            page.locator('.world-dialog .vn-box').click(position={'x':30,'y':30})
        page.get_by_role('button', name='Trial · 5 problems', exact=True).click()
        retry.wait_for()
        assert back.is_visible() and len(failures) == 3
        interrupted = disk()
        assert interrupted['game']['assessments'][scope] == prior['assessments'][scope]
        assert interrupted['game']['trials'] == prior['trials'] and interrupted['review'] == finished['review']
        page.unroute(bank)
        retry.click()
        page.wait_for_function(trial_ready)
        assert page.evaluate("""window.__octopi.world.sceneOpen() && window.__octopi.view().asked.has('bernoulli')
                              && window.__octopi.view().assist?.companion==='bernoulli'""")
        assert reply.inner_text() == trial_hint
        page.get_by_role('button', name='Ask a companion', exact=True).click()
        bernoulli = page.locator('.companion-pick', has_text='Bernoulli')
        assert bernoulli.is_disabled() and 'Already asked' in bernoulli.inner_text()
        assert disk()['game']['gacha']['charges'] == prior['gacha']['charges']
        assert not errors and not page.evaluate('window.__octopi.errors')
        print('Trial page and keeper retry preserved scientist assistance without spending another hint')
        browser.close()
    finally:
        server.terminate()
        server.wait()
