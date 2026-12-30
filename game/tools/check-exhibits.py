"""Exercise district exhibits and fieldwork diagrams, including narrow layouts."""
import json, os, subprocess, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright


def check_labels(device, width, key):
    collisions = device.evaluate("""e=>{
        const svg=e.querySelector('svg'), frame=svg.getBoundingClientRect();
        const labels=[...svg.querySelectorAll('text')].map(t=>[t.textContent,t.getBoundingClientRect()]);
        const problems=[];
        for(const [i,[word,r]] of labels.entries()) {
          if(r.left<frame.left || r.top<frame.top || r.right>frame.right || r.bottom>frame.bottom)
            problems.push([word,'clipped']);
          for(const [other,b] of labels.slice(i+1)) {
            if(Math.min(r.right,b.right)-Math.max(r.left,b.left)>1 &&
               Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)>2) problems.push([word,other]);
          }
        }
        return problems;
    }""")
    assert not collisions, (width, key, collisions)


def check_fieldwork(page):
    # Inspect displayed marks in logical pixels, independently of pixel ratio.
    # Keep the actual canvas methods and data generator in place.
    page.evaluate("""async()=>{
      const {openSite, SITES}=await import('/octopi/game/lib/fieldwork/index.js');
      const host=document.createElement('div');
      host.className='world-overlay';
      document.body.replaceChildren(host);
      const ctx=CanvasRenderingContext2D.prototype;
      for (const name of ['clearRect','arc','fillText']) {
        const paint=ctx[name];
        ctx[name]=function(...args){
          if(this.canvas.matches('.field-plot')){
            if(name==='clearRect') window.chart={dots:[],labels:[]};
            if(name==='arc') chart.dots.push(args.slice(0,3));
            if(name==='fillText') chart.labels.push([...args.slice(0,3),parseFloat(this.font.match(/(\\d+)px/)[1])]);
          }
          return paint.apply(this,args);
        };
      }
      window.openExperiment=(id,runs)=>{
        window.records=[];
        openSite(host,SITES.find(s=>s.id===id),{state:{runs},lessonDone:()=>true,
          close:()=>{},record:data=>records.push(data)});
      };
    }""")
    answer = page.locator('.field-options button:enabled').first
    advance = page.locator('.field-row .btn.primary:enabled').first
    plot = page.locator('.field-plot')
    for width, height in [(320,568), (390,844), (768,1024), (1366,768)]:
        page.set_viewport_size({'width':width, 'height':height})
        for key, steps in [('long-run',3), ('two-nets',2), ('lighthouse-log',4),
                           ('tide-gauge',0), ('sluices',2), ('beam-frame',0)]:
            # Run 82 has a genuine observed A > 11 outside the original axes.
            runs = 82 if key == 'sluices' else 0
            page.evaluate('args=>openExperiment(...args)',[key,runs])
            if runs:
                answer.press('Enter')
                advance.press('Enter')
            if key == 'tide-gauge':
                page.locator('.field-slider input').last.press('End')
                advance.press('Enter')
            answer.press('Enter')
            if key == 'two-nets':
                for net in page.locator('.net-rack button').all():
                    net.press('Enter')
            if key == 'beam-frame':
                cranks = page.locator('.field-crank')
                cranks.nth(0).locator('button').first.press('Enter')
                cranks.nth(1).locator('button').last.press('Enter')
                assert page.evaluate("""()=>{
                    const tips=chart.labels.filter(([t])=>t==='e₁'||t==='e₂');
                    return tips.length===2 && tips[0][1]!==tips[1][1];
                }""")
                page.locator('.field-row .btn.link').press('Enter')
            for step in range(steps):
                advance.press('Enter')
            page.locator('.field-results').wait_for()
            assert plot.evaluate("""el=>{
                const r=el.getBoundingClientRect(), body=el.parentElement.getBoundingClientRect();
                return r.top>=body.top && r.bottom+30<body.bottom && chart.labels.length &&
                  chart.labels.every(([,x,y,size])=>size>=12 && x>=0 && x<r.width && y>=0 && y<r.height);
            }"""), (key,width,'diagram or explanation out of view')
            if key == 'two-nets':
                assert page.evaluate("""()=>chart.dots.length===20 && chart.dots.every(([x,y,r],i)=>
                    chart.dots.slice(i+1).every(([a,b,s])=>Math.hypot(a-x,b-y)>r+s))""")
            if key == 'sluices':
                assert plot.evaluate("""el=>chart.dots.length===40 && chart.dots.every(([x,y,r])=>
                    x>=r && x+r<=el.clientWidth && y>=r && y+r<=el.clientHeight)""")
            if folder:=os.environ.get('OCTOPI_TEST_SHOTS'):
                Path(folder).mkdir(exist_ok=True,parents=True)
                page.screenshot(path=str(Path(folder)/f'field-{key}-{width}.png'))
            assert not page.evaluate('records.length')
            advance.press('Enter')
            assert not plot.count()
            answer.press('Enter')
            assert page.locator('.field-notes:not([open])').count()==1
            answer.press('Enter')
            assert page.evaluate('records')==[{'runs':runs+1,'applied':True}]
            assert page.locator('.field-body').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        print(width,'px, six fieldwork diagrams, recall and application',flush=True)


root = Path(__file__).resolve().parents[2]
with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    server = subprocess.Popen(['node',str(root/'game/server.mjs'),'--ready-file','-','--port','0',
        '--no-runtime-file','--no-idle-exit'],stdout=subprocess.PIPE,text=True,
        env={**os.environ,'OCTOPI_GAME_STATE_DIR':state})
    try:
        base=json.loads(server.stdout.readline())['url']
        browser=pw.chromium.launch()
        page=browser.new_page(viewport={'width':360,'height':800},has_touch=True,reduced_motion='reduce')
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.goto(base+'?test#/journal')
        page.wait_for_selector('.sea-book')
        ids=page.evaluate("""async()=>{
          const {districtCase}=await import('/octopi/game/lib/districts.js');
          const {districtReport,reports}=await import('/octopi/game/lib/district-report.js');
          const P=await import('/octopi/game/runtime/progress.js');
          const host=document.createElement('main');
          host.className='sea-book';
          document.body.replaceChildren(host);
          window.pack=(id,small)=>{
            const [island,i]=id.split('/');
            const file=districtCase(island,+i,()=>true);
            const data={};
            window.writes=0;
            const game={quests:()=>data,saveQuests:()=>window.writes++};
            host.className=small?'quest-desk island-desk':'sea-book';
            host.replaceChildren(districtReport(file,game));
            window.fileAgain=()=>host.replaceChildren(districtReport(file,game));
            window.claim=right=>[...host.querySelectorAll('.report-choices button')].find(b=>b.textContent===reports[id][right?1:2]).click();
          };
          window.same=JSON.stringify(P.progress());
          return Object.keys(reports);
        }""")
        assert len(ids)==25
        for width in [320,390,768,1366]:
            page.set_viewport_size({'width':width,'height':844})
            for id in ids:
                page.evaluate('args=>window.pack(...args)',[id,width<500])
                panel=page.locator('.district-report')
                if id=='foundations/0':
                    panel.locator('select').select_option('flags')
                else:
                    panel.locator('.exhibit-device > summary').press('Enter')
                    device=panel.locator('.exhibit-device')
                    device.locator('svg').first.wait_for()
                    assert device.locator('svg').first.evaluate('s=>s.querySelectorAll("path,circle,rect,line,polygon,text").length>1 && !s.textContent.includes("[object ")'),id
                    assert device.locator('input,button,select').count(),id
                    check_labels(device,width,id)
                    for ctrl in device.locator('input[type=range]').all():
                        if ctrl.is_visible():
                            ctrl.press('Home')
                            ctrl.press('ArrowRight')
                            check_labels(device,width,id)
                            ctrl.press('End')
                            check_labels(device,width,id)
                    for ctrl in device.locator('button').all():
                        if ctrl.is_visible() and ctrl.is_enabled():
                            if width<500: ctrl.tap()
                            else: ctrl.press('Enter')
                            check_labels(device,width,id)
                    if width==320 and (folder:=os.environ.get('OCTOPI_TEST_SHOTS')):
                        Path(folder).mkdir(exist_ok=True,parents=True)
                        device.screenshot(path=str(Path(folder)/('exhibit-'+id.replace('/','-')+'.png')))
                assert panel.evaluate('e=>e.scrollWidth<=e.clientWidth+1'),(width,id,'overflow')
                assert page.evaluate('window.writes')==0,(id,'instrument credited')
                page.evaluate('window.claim(false)')
                assert page.evaluate('window.writes')==0,id
                page.evaluate('window.claim(true)')
                page.evaluate('window.fileAgain()')
                assert page.evaluate('window.writes')==1 and not panel.locator('.report-choices button').count(),id
            print(width,'px, 25 district exhibits with reversible practice and one saved finding each',flush=True)
        check_fieldwork(page)
        assert page.evaluate("import('/octopi/game/runtime/progress.js').then(P=>JSON.stringify(P.progress())===window.same)")
        assert not errors,errors
        browser.close()
    finally:
        server.terminate()
        server.wait()
