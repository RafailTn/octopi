"""Pack actual game cels and archived idle runs into a network-free viewer."""
from pathlib import Path
import base64, json, re, subprocess, io, argparse
from PIL import Image, ImageDraw
game=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--island',default='')
parser.add_argument('--out',type=Path,default=game/'docs/animation-gallery')
args=parser.parse_args()
out=args.out
out.mkdir(exist_ok=True,parents=True)
cast=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {identities} from './lib/identities.js';
import {campaignCels} from './lib/pilot-cels.js';
import {puzzles} from './lib/puzzles.js';
console.log(JSON.stringify(identities.filter(a=>campaignCels[a.key]).map(({key,name,kind,island,portrait})=>
 ({key,name,kind,island,portrait,labels:kind==="boss"?puzzles[key.slice(5)].controls.map(c=>c.label):[],...campaignCels[key]}))))
"""],cwd=game))
assert len(cast)==85
timing=json.loads((game/'art/originals/timing.json').read_text())
actions={k:(n.strip(),a.strip()) for k,n,a in re.findall(r'\| `([^`]+)` \| ([^|]+)\| ([^|]+)\|', (game/'docs/animation-production-list.md').read_text())}
def local(src): return game/src.removeprefix('/octopi/game/')
def encode(im):
    stream=io.BytesIO()
    im.save(stream,'PNG')
    return 'data:image/png;base64,'+base64.b64encode(stream.getvalue()).decode()
def png(path):
    return 'data:image/png;base64,'+base64.b64encode(path.read_bytes()).decode()
def portrait(ref):
    im=Image.open(local(ref['src'])).convert('RGBA')
    if ref.get('mask'):
        n=im.height
        art=Image.new('RGBA',(n,n))
        for i,col in enumerate(['#19152e','#9985ad','#ffdf9a']):
            layer=Image.new('RGBA',art.size,col)
            layer.putalpha(im.crop((i*n,0,i*n+n,n)).getchannel('A'))
            art.alpha_composite(layer)
        return art.resize((192,192),Image.Resampling.LANCZOS)
    return cell(im,ref['cell'],ref['columns'])
def cell(im,i,cols):
    n=im.width//cols
    x=i%cols*n
    y=i//cols*n
    return im.crop((x,y,x+n,y+n))
def preview(a):
    key=a['key']
    stem=key.replace('/','-')
    n=a['size']
    folder=out/a['island']
    folder.mkdir(exist_ok=True)
    old=game/'art/originals'/(stem+'.png')
    new=local(a['src'])
    name,a['action']=actions[key]
    restored=a.get('originalRig',False)
    if restored:
        # Compare the retired idle with the original 36-tick recording.
        # The chamber itself drives the rig continuously from puzzle input.
        old,new=new,old
        a['retiredIdle']=a['clips']['idle']
        a.update(src='/octopi/game/art/originals/'+stem+'.png',cols=6,rows=6,labels=[],
                 action='Original animation restored. Puzzle controls move the rig in the chamber.',
                 clips={'idle':{'frames':[{'id':i,'ms':timing[key]} for i in range(36)]}})
    before=Image.open(old).convert('RGBA')
    after=Image.open(new).convert('RGBA')
    if a['kind']=='guardian': a['name']='Warden · '+name
    a.update(old=png(old),art=png(new),face=encode(portrait(a.pop('portrait'))),step=timing[key])
    if key=='boss/noise-gremlin':a['beacon']=png(game/'img/pilot/beacon-head.png')
    cols=a['cols']
    contact=Image.new('RGB',(cols*(n+4),a['rows']*(2*n+18)))
    g=ImageDraw.Draw(contact)
    drawings=[]
    for j in range(cols*a['rows']):
        im=cell(after,j,cols)
        drawings.append(im)
        x=j%cols*(n+4)
        y=j//cols*(2*n+18)
        g.rectangle((x,y,x+n+3,y+n+16),'#252c3b')
        contact.paste(im,(x+2,y),im)
        g.text((x+4,y+n),str(j+1),fill='#ffe1a3')
        g.rectangle((x,y+n+17,x+n+3,y+2*n+17),'#dfd7c6')
        contact.paste('#151427',(x+2,y+n+17,x+n+2,y+2*n+17),im.getchannel('A'))
    contact.save(folder/(stem+'.png'))
    frames=[]
    for i in range(36):
        f=Image.new('RGB',(2*n+6,n+16),'#435062')
        previous=cell(before,i%6,7) if restored else cell(before,i,6)
        for x,im in [(1,previous),(n+5,drawings[i*len(drawings)//36])]:
            f.paste(im,(x,0),im)
        g=ImageDraw.Draw(f)
        g.text((4,n),'Retired' if restored else 'Previous',fill='#e8e4d8')
        g.text((n+8,n),'Restored' if restored else 'Revised',fill='#ffe1a3')
        frames.append(f.resize((f.width*2,f.height*2),Image.Resampling.NEAREST) if n==64 else f)
    frames[0].save(folder/(stem+'.gif'),save_all=True,append_images=frames[1:],duration=a['step'],loop=0,disposal=2)
rows=[a for a in cast if not args.island or args.island==a['island']]
for a in rows:preview(a)
template=(game/'tools/animation-gallery.html').read_text()
(out/'index.html').write_text(template.replace('/*ARCHIVE*/[]',json.dumps(rows,separators=(',',':')).replace('</','<\\/')))
print('Exported',len(rows),'characters to',out)
# Keep the roster index readable even on machines without a JS viewer.
lines=['# Animation files by identity','',
       '[Open the offline register](index.html) · [Verification notes](../animation-release.md)','',
       'The GIFs run through atlas order. Restored bosses show their original 36-frame idle on the right. Their chamber animations respond directly to puzzle input.','']
for island,title in [('foundations','Driftwood Isle'),('maths','The Lattice'),('modelling','Golem Reef'),('causal','Arrowhead Keys')]:
    local_rows=[a for a in rows if a['island']==island]
    if not local_rows:continue
    lines.extend(['## '+title,'','| Character | Key | Drawings | Files |','|---|---|---:|---|'])
    for a in local_rows:
        key=a['key']
        stem=island+'/'+key.replace('/','-')
        src='../../'+a['src'].removeprefix('/octopi/game/')
        count=a['rows']*a['cols']
        extra=' · Original rig' if a.get('originalRig') else ''
        if key=='boss/noise-gremlin':
            extra=' · [Beacon](../../img/pilot/beacon-head.png)'
            count+=8
        lines.append(f"| {a['name']} | `{key}` | {count} | [GIF]({stem}.gif) · [Sheet]({stem}.png) · [Atlas]({src}){extra} |")
    lines.append('')
(out/'README.md').write_text('\n'.join(lines))
