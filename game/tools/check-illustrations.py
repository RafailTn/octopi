"""Measure live lesson drawings and success-only guardian plates on disposable progress."""
import json
import os
from pathlib import Path
import subprocess
import tempfile

from playwright.sync_api import sync_playwright


root = Path(__file__).resolve().parents[2]
sizes = [(320, 568), (390, 844), (768, 1024), (1366, 768)]
with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    server = subprocess.Popen(
        ['node', str(root / 'game/server.mjs'), '--ready-file', '-', '--port', '0',
         '--no-idle-exit', '--no-runtime-file'],
        env={**os.environ, 'OCTOPI_GAME_STATE_DIR': state}, text=True, stdout=subprocess.PIPE)
    try:
        base = json.loads(server.stdout.readline())['url']
        browser = pw.chromium.launch()
        page = browser.new_page(reduced_motion='reduce')
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(base)
        page.get_by_role('button', name='New Voyage', exact=True).wait_for()
        page.evaluate("""async () => {
          const {Player} = await import('/octopi/game/runtime/player.js');
          const {present} = await import('/octopi/game/lib/records.js');
          const {assignment} = await import('/octopi/game/lib/districts.js');
          const {loadLesson} = await import('/octopi/app/runtime/lessons.js');
          const {allLessons} = await import('/octopi/content/course.js');
          const {guardianNote} = await import('/octopi/game/lib/guardian-notes.js');
          const {guardians} = await import('/octopi/game/lib/riddles.js');
          const {duel} = await import('/octopi/game/lib/duel.js');
          const app = document.getElementById('app');
          const frame = () => new Promise(requestAnimationFrame);
          const ignore = () => {};
          const course = [];
          for (const {id,track} of allLessons()) {
            const {lesson:source,ctx} = await loadLesson(track,id);
            course.push({id,lesson:present(source,track),ctx,instrument:assignment(id,track)});
          }
          window.inspectCourse = async () => {
            const issues = [];
            let figures = 0, labelled = 0, minimum = Infinity;
            for (const {id,lesson,ctx,instrument} of course) {
              const items = lesson.steps.map((step,index) => ({lesson,ctx,index})).filter(it => lesson.steps[it.index].widget);
              if (!items.length) continue;
              const player = new Player(app,{layout:'scene',title:lesson.title,lesson,game:{instrument},items});
              await player.ready;
              for (const [pos,item] of items.entries()) {
                if (pos) { player.pos = pos; await player.show(); }
                const host = player.view.el, tag = id + '#' + item.index;
                figures++;
                // Allow observer delivery and its scheduled drawing pass.
                await frame(); await frame(); await frame();
                if (host.scrollWidth > host.clientWidth + 2) issues.push([tag,'overflow']);
                if (host.querySelector('.w-readout')?.innerText.includes('<p>')) issues.push([tag,'literal markup']);
                const labels = [...host.querySelectorAll('svg text')].filter(e => e.getBoundingClientRect().width);
                if (labels.length) labelled++;
                const boxes = labels.map(e => e.getBoundingClientRect());
                labels.forEach((e,i) => {
                  const matrix = e.getScreenCTM(), box = boxes[i], outer = e.ownerSVGElement.getBoundingClientRect();
                  const size = Math.hypot(matrix.a,matrix.b) * parseFloat(getComputedStyle(e).fontSize);
                  minimum = Math.min(minimum,size);
                  if (size < 9.99) issues.push([tag,'small label',e.textContent,size]);
                  if (box.left < outer.left-2 || box.right > outer.right+2 ||
                      box.top < outer.top-2 || box.bottom > outer.bottom+2) issues.push([tag,'clipped',e.textContent]);
                  for (let j = 0; j < i; j++) {
                    const b = boxes[j];
                    if (Math.min(box.right,b.right) - Math.max(box.left,b.left) > 1.5 &&
                        Math.min(box.bottom,b.bottom) - Math.max(box.top,b.top) > 2)
                      issues.push([tag,'overlap',e.textContent,labels[j].textContent]);
                  }
                });
                for (const edge of host.querySelectorAll('.dag-edge'))
                  if (edge.getTotalLength() < 12) issues.push([tag,'arrow too short']);
                for (const node of host.querySelectorAll('.dag-node'))
                  if (node.querySelector('text').getBBox().width > node.firstChild.getBBox().width)
                    issues.push([tag,'node text',node.textContent]);
                const grid = host.querySelector('[data-act=grid]');
                if (grid) {
                  const before = JSON.stringify(player.view.widget.getState());
                  const ellipse = () => host.querySelector('.lm-ellipse')?.getAttribute('d');
                  const shape = ellipse(), shown = !!host.querySelector('.lm-grid');
                  const handles = host.querySelectorAll('.handle-xy').length;
                  if (id === 'mm14-svd' && (shown || (item.index === 3 && host.querySelectorAll('.arrow').length !== 2)))
                    issues.push([tag,'basis obscures ellipse']);
                  if (['mm02-matrices','mm04-span-independence','mm06-linear-maps','mm11-determinant-trace'].includes(id) && !shown)
                    issues.push([tag,'missing teaching grid']);
                  grid.click();
                  if (shown === !!host.querySelector('.lm-grid') || ellipse() !== shape ||
                      handles !== host.querySelectorAll('.handle-xy').length)
                    issues.push([tag,'grid switch']);
                  grid.click();
                  if (JSON.stringify(player.view.widget.getState()) !== before) issues.push([tag,'grid changed state']);
                }
                const focus = host.querySelector('.plot-follow:not([hidden]) input');
                if ((id === 'm11-linear-regression' && item.index === 2 && focus?.max !== '100') ||
                    (id === 'c15-matching' && item.index === 3 && focus?.max !== '500'))
                  issues.push([tag,'missing line selector']);
                if (focus) {
                  const before = JSON.stringify(player.view.widget.getState());
                  const marks = () => [...host.querySelectorAll('.marks path, .marks line')].map(e =>
                    e.getAttribute('d') ?? ['x1','y1','x2','y2'].map(k => e.getAttribute(k)).join(',')).join('|');
                  const geometry = marks();
                  focus.value = focus.max;
                  focus.dispatchEvent(new Event('input',{bubbles:true}));
                  if (!host.querySelector('.followed') || !host.querySelector('.receding') || marks() !== geometry)
                    issues.push([tag,'line focus']);
                  if (id === 'c15-matching' && !host.querySelector('.pair-ends'))
                    issues.push([tag,'missing endpoints']);
                  host.querySelector('.plot-follow button').click();
                  if (host.querySelector('.followed,.receding') || JSON.stringify(player.view.widget.getState()) !== before)
                    issues.push([tag,'line focus changed state']);
                }
                if (id === 'mm07-norms-inner-products' && host.querySelector('.handle-xy')) {
                  const ring = host.querySelectorAll('.line')[1]?.getBBox();
                  if (ring && Math.abs(ring.width-ring.height) > 1) issues.push([tag,'unequal units']);
                }
                if (id === 'm27-metropolis' && host.querySelector('.bench-digits')) {
                  const digits = host.querySelector('.bench-digits');
                  const [pin,swap] = host.querySelectorAll('.bench-keys button');
                  pin.click();
                  player.view.widget.setState({n:500});
                  if (digits.textContent !== '0500') issues.push([tag,'counter']);
                  swap.click();
                  if (digits.textContent !== '0000') issues.push([tag,'restored counter']);
                }
                if (id === 'c31-deep-causal' && host.querySelector('.dag-path')) {
                  const before = JSON.stringify(player.view.widget.getState());
                  host.querySelector('.dag-path').focus();
                  if (!host.querySelector('.dag-edge.hl') || JSON.stringify(player.view.widget.getState()) !== before)
                    issues.push([tag,'keyboard trace']);
                }
              }
              player.destroy();
            }
            return {figures,labelled,minimum,issues};
          };
          window.openFinal = (track,i) => {
            const problem = guardians[track][i];
            duel('Guardian',problem,ignore,ignore,ignore,null,null,guardianNote(track,i));
            return String(problem[1]);
          };
          await document.fonts.ready;
        }""")
        for width, height in sizes:
            page.set_viewport_size(dict(width=width, height=height))
            report = page.evaluate('inspectCourse()')
            print(width, report, flush=True)
            assert report['figures'] >= 506 and report['labelled'] >= 475, report
            errors.extend(report['issues'])
            for track, i in [('foundations', 0), ('maths', 7), ('modelling', 7), ('causal', 1)]:
                answer = page.evaluate('([t,i]) => openFinal(t,i)', [track, i])
                dialog = page.locator('dialog.last-riddle')
                plate = dialog.locator('.guardian-diagram')
                field = dialog.get_by_label('Answer', exact=True)
                for value in ['9876543', answer]:
                    assert plate.count() == 0
                    field.fill(value)
                    field.press('Enter')
                assert plate.count() == 1 and plate.is_visible()
                assert dialog.evaluate('d => d.scrollWidth <= d.clientWidth + 1')
                dialog.locator('[type=submit]').press('Enter')
                dialog.wait_for(state='detached')
        assert not errors, errors
        browser.close()
    finally:
        server.terminate()
        server.wait()
