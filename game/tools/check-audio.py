"""Check actual Web Audio decoding and transport in disposable browser profiles."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
from time import monotonic
from playwright.sync_api import sync_playwright
from web_preview import serve_web

root = Path(__file__).resolve().parents[2]


def playback_flags(state, base, env):
    autoplay = '--autoplay-policy=no-user-gesture-required'
    if not all(shutil.which(tool) for tool in ('bash', 'jq', 'setsid', 'mkfifo')):
        return [autoplay]  # Browser-only checks without the Linux launcher.

    # Capture the actual launcher arguments without opening a desktop window.
    launcher = Path(state) / 'omarchy-launch-or-focus-webapp'
    launcher.write_text('#!/bin/bash\nprintf "%s\\0" "$@"\n')
    launcher.chmod(0o700)
    data = Path(state) / 'app data'
    args = subprocess.check_output([root/'game/bin/octopi-game'], text=True, env={
        **env, 'PATH': state + os.pathsep + env['PATH'], 'XDG_DATA_HOME': str(data),
    }).rstrip('\0').split('\0')
    assert args[1] == base and autoplay in args
    # Playwright supplies an isolated data directory of its own.
    args.remove(f'--user-data-dir={data}/octopi-game/browser')
    return args[2:]


def wait(page, expression):
    # Poll from the driver so the desktop content security policy stays active.
    deadline = monotonic() + 10
    while not page.evaluate('Boolean(' + expression + ')'):
        if monotonic() > deadline:
            raise TimeoutError(expression)
        page.wait_for_timeout(40)


def attach(page):
    page.wait_for_selector('.sound-switch', state='attached')
    page.evaluate("""async () => {
      window.director=(await import('/octopi/game/lib/audio.js')).audio;
      window.mix=director.mix;
      window.manifest=await import('/octopi/game/lib/audio-manifest.js');
    }""")


def check(browser, base, web):
    page = browser.new_page(reduced_motion='reduce', has_touch=True)
    page.set_default_timeout(10000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(base)
    # Playwright evaluation can activate a page. Check for playback first.
    page.get_by_role('button', name='Mute sound', exact=True).wait_for()
    attach(page)
    wait(page, """mix.ctx.state==='running' &&
      director.layers.get('score')?.voice && director.layers.get('bed')?.voice""")
    # Verify an audible signal, including when a device has no speakers.
    page.evaluate("""() => {
      window.meter=mix.ctx.createAnalyser();
      mix.master.connect(meter);
      window.peak=()=>{
        const x=new Float32Array(meter.fftSize);
        meter.getFloatTimeDomainData(x);
        return Math.max(...x.map(Math.abs));
      };
    }""")
    wait(page, 'peak()>.001')
    result = page.evaluate("""async () => {
      const bad=[], ids=Object.keys(manifest.sounds);
      for(const id of ids) {
        const r=await fetch(manifest.sounds[id].url);
        const b=await mix.ctx.decodeAudioData(await r.arrayBuffer());
        if (!r.ok || !r.headers.get('content-type').includes('audio/mpeg') ||
            !b.duration || b.numberOfChannels!==2 || !b.getChannelData(0).some(v=>v!==0)) bad.push(id);
        if (id==='tide'||id==='title') {
          const expected=id==='title'?36.25:56.25;
          if(Math.abs(b.duration-expected)>.04) bad.push(id+' length '+b.duration);
        }
      }
      return {total:ids.length,bad};
    }""")
    assert result['total'] == 85 and not result['bad'], result
    if not web:
        part = page.request.get(base.split('/octopi')[0]+'/octopi/game/media/audio/tide.mp3',
                                headers={'Range': 'bytes=0-31'})
        assert part.status == 206 and len(part.body()) == 32
    page.get_by_role('button', name='Mute sound', exact=True).click()
    wait(page, "mix.ctx.state==='suspended' && !mix.prefs.sound")
    page.reload()
    attach(page)
    assert page.evaluate('!mix.prefs.sound && !mix.ctx')
    page.get_by_role('button', name='Unmute sound', exact=True).click()
    wait(page, "mix.ctx.state==='running' && !!director.layers.get('score')?.voice")
    page.get_by_role('button', name='Settings', exact=True).click()
    for name, value in [('Music', 28), ('Sound effects', 46), ('Ambience', 30), ('Cinematics', 51)]:
        page.get_by_role('slider', name=name, exact=True).fill(str(value))
    page.get_by_label('Study audio').select_option(label='Soft study music')
    page.reload()
    attach(page)
    assert page.evaluate("""['music','ambience','effects','cinematics','studyAudio'].map(k=>mix.prefs[k])""") == [
        28, 30, 46, 51, 'Soft study music']
    page.evaluate("""() => {
      window.hiddenForTest=true;
      Object.defineProperty(document,'hidden',{configurable:true,get:()=>hiddenForTest});
      document.dispatchEvent(new Event('visibilitychange'));
    }""")
    wait(page, "mix.ctx.state==='suspended'")
    page.evaluate("hiddenForTest=false; document.dispatchEvent(new Event('visibilitychange'))")
    wait(page, "mix.ctx.state==='running'")
    page.evaluate("""() => {
      window.played=[];
      const play=mix.play.bind(mix);
      mix.play=(id,buffer,opts)=>{
        played.push([id,opts.when,buffer.duration]);
        return play(id,buffer,opts);
      };
      for (const id of Object.keys(manifest.islands)) director.scene(id);
      director.scene('foundations');
    }""")
    wait(page, "director.layers.get('score')?.voice?.id==='harbour'")
    assert page.evaluate("!played.some(([id])=>['sky','kiln','gates'].includes(id))")
    page.evaluate("window.theme=director.layers.get('score').voice; director.building('fen')")
    wait(page, "director.layers.get('room')?.voice?.id==='hearth'")
    page.evaluate("director.building(null)")
    assert page.evaluate("director.layers.get('score').voice===theme && !theme.stopping")
    page.evaluate('director.study(true)')
    wait(page, "director.layers.get('score')?.voice?.id==='study'")
    page.evaluate("""director.configure({...mix.prefs,studyAudio:'Silence'});director.answer(true)""")
    assert page.evaluate('!director.layers.size && !director.effects.size')
    page.evaluate("director.study(false);director.observatory(false)")
    wait(page, "director.layers.get('bed')?.voice?.id==='engine'")
    page.evaluate("async()=>{await director.sunrise();await director.sunrise()}")
    morning = page.evaluate("played.filter(([k])=>['stop','birds','kettle','dawn'].includes(k))")
    assert [row[0] for row in morning] == ['stop', 'birds', 'kettle', 'dawn'], morning
    assert abs(morning[1][1]-morning[0][1]-morning[0][2]-2) < 1e-6
    page.evaluate("director.scene('maths')")
    assert page.evaluate("![...mix.voices].some(v=>v.group==='morning' && !v.stopping)")
    page.route('**/media/audio/tide.mp3', lambda route: route.abort())
    page.reload()
    attach(page)
    wait(page, "director.layers.get('score')?.voice && director.layers.get('bed')?.finished")
    page.get_by_role('button', name='New Voyage', exact=True).click()
    assert page.locator('.slot').count() == 3
    # Begin a real voyage with the failed ambience, exercise the film and
    # walk on the lighthouse floor with particles and animation disabled.
    def click(label):
        page.get_by_role('button', name=label, exact=True).click()

    page.locator('.slot').first.click()
    click('Female')
    click('Begin voyage')
    wait(page, "mix.film && !mix.film.paused && mix.ctx.state==='suspended'")
    assert page.evaluate('mix.master.gain.value===0 && Math.abs(mix.film.volume-.51)<.001')
    click('Skip')
    wait(page, "!mix.film && mix.ctx.state==='running' && director.place==='foundations'")
    click('Leave')
    page.evaluate("""async () => {
      const {prefs,savePrefs}=await import('/octopi/game/lib/preferences.js');
      prefs.particles=false;
      savePrefs();
      const P=await import('/octopi/game/runtime/progress.js');
      window.heard=[];
      const play=mix.play.bind(mix);
      mix.play=(id,buffer,opts)=>{heard.push(id);return play(id,buffer,opts)};
      await P.saveNow();
      const world=window.__octopi.world, door=world.entrance('fen');
      world.place(door.x,door.y+1);
    }""")
    page.locator('.world-canvas').focus()
    page.keyboard.press('Enter')
    page.locator('.enter-building').click()
    wait(page, "heard.includes('swing') && heard.includes('hearth')")
    page.keyboard.down('ArrowUp')
    try:
        wait(page, "heard.includes('stone1')")
    finally:
        page.keyboard.up('ArrowUp')
    for target, press in [(11.5, page.mouse.click), (6.5, page.touchscreen.tap)]:
        page.evaluate('heard.length=0')
        room = page.evaluate('window.__octopi.world.interior()')
        box = page.locator('.interior-floor').bounding_box()
        press(box['x']+room['ox']+target*room['scale'], box['y']+room['oy']+8.5*room['scale'])
        wait(page, f"Math.abs(__octopi.world.interior().x-{target})<.45 && heard.includes('stone1')")
    page.wait_for_timeout(350)
    step_count = page.evaluate("heard.filter(id=>id==='stone1').length")
    page.wait_for_timeout(600)
    assert page.evaluate("heard.filter(id=>id==='stone1').length") == step_count
    click('Leave building')
    wait(page, "heard.includes('shut')")
    page.keyboard.press('m')
    wait(page, "heard.includes('map')")
    page.keyboard.press('Escape')
    page.keyboard.press('j')
    wait(page, "heard.includes('journal')")
    page.keyboard.press('Escape')
    page.wait_for_selector('.world-canvas')
    page.keyboard.press('Escape')
    assert not page.evaluate("heard.includes('save')")
    click('Save')
    wait(page, "heard.includes('save')")
    assert page.evaluate('window.__octopi.errors') == []
    assert not errors, errors
    print('Web' if web else 'Desktop', result['total'], 'stereo decodes, output, controls, suspension, navigation, dawn, missing audio, film, footsteps and manual save passed')
    page.close()


def blocked(pw, base):
    browser = pw.chromium.launch(args=['--autoplay-policy=document-user-activation-required'])
    for explicit in [True, False]:
        page = browser.new_page()
        page.goto(base)
        # An evaluated Playwright predicate can grant user activation.
        # Let both title stems load before inspecting the visible button.
        page.wait_for_load_state('networkidle')
        assert page.locator('.sound-switch').text_content() == 'Enable sound'
        if explicit:
            page.locator('.sound-switch').click()
        else:
            page.get_by_role('button', name='Settings', exact=True).click()
        attach(page)
        wait(page, "mix.ctx.state==='running' && mix.prefs.sound")
        page.close()
    browser.close()
    print('Both autoplay fallbacks passed')


with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    env = {**os.environ, 'OCTOPI_GAME_STATE_DIR':state, 'XDG_RUNTIME_DIR':state}
    desktop = subprocess.Popen(['node', str(root/'game/server.mjs'), '--ready-file', '-', '--port', '0',
                                '--no-idle-exit'], stdout=subprocess.PIPE, text=True, env=env)
    web, address = serve_web()
    try:
        base = json.loads(desktop.stdout.readline())['url']
        browser = pw.chromium.launch(args=playback_flags(state, base, env))
        check(browser, base, False)
        check(browser, address, True)
        browser.close()
        blocked(pw, address)
    finally:
        desktop.terminate()
        desktop.wait()
        web.shutdown()
        web.server_close()
