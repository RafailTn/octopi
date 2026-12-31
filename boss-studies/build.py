"""Repaint all 16 studies and export shareable loops and an offline review kit."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from runpy import run_path
import json
import sys
import numpy as np
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
NIGHT = HERE.parent / 'game' / 'img' / 'night'
sys.path.insert(0,str(HERE/'src'))
# A normal script tag lets the gallery load metadata even from a file URL.
def roster_value(name):
    value=(HERE/'roster.js').read_text().split('const '+name+' =',1)[1].lstrip()
    return json.JSONDecoder().raw_decode(value)[0]

BOSSES=roster_value('roster')
REVISED=roster_value('revised')
N=128
COUNT=36
MS=100
# Narrow 5x7 display capitals for the reel. Each row is a five-bit mask.
TYPE = {
'A':[14,17,17,31,17,17,17], 'B':[30,17,17,30,17,17,30],
'C':[15,16,16,16,16,16,15], 'D':[30,17,17,17,17,17,30],
'E':[31,16,16,30,16,16,31], 'F':[31,16,16,30,16,16,16],
'I':[14,4,4,4,4,4,14], 'K':[17,18,20,24,20,18,17],
'L':[16,16,16,16,16,16,31], 'M':[17,27,21,21,17,17,17],
'N':[17,25,25,21,19,19,17], 'O':[14,17,17,17,17,17,14],
'P':[30,17,17,30,16,16,16], 'R':[30,17,17,30,20,18,17],
'S':[15,16,16,14,1,1,30], 'T':[31,4,4,4,4,4,4],
'U':[17,17,17,17,17,17,14], 'V':[17,17,17,17,17,10,4],
'G':[15,16,16,23,17,17,15], 'H':[17,17,17,31,17,17,17],
'J':[7,2,2,2,2,18,12], 'W':[17,17,17,21,21,21,10],
'Y':[17,17,10,4,4,4,4], "'":[4,4,8,0,0,0,0], ' ': [0]*7,
}

def title(d,x,y,words,ink):
    step=lambda letter: 4 if letter in 'I ' else 6
    x-=(sum(map(step,words))-1)//2
    for letter in words.upper():
        for r,bits in enumerate(TYPE[letter]):
            for k in range(5):
                if bits & 16>>k:
                    d.point((x+k-int(letter=='I'),y+r),ink)
        x+=step(letter)

def panel(name,accent):
    # Small enamel corner fittings and a pooled shadow. Keep every graphic
    # on the sprite's logical grid before enlarging the finished reel.
    tile=Image.new('RGB',(158,158),'#101629')
    d=ImageDraw.Draw(tile)
    d.rectangle((0,0,157,157),outline='#2b3652')
    for radius,col in [(75,'#131a30'),(65,'#161d35'),(54,'#192139'),(42,'#1c253e')]:
        d.ellipse((79-radius,72-radius*.88,79+radius,72+radius*.88),col)
    for sx in [-1,1]:
        for sy in [-1,1]:
            def pos(i,j):
                return (i if sx>0 else 157-i,j if sy>0 else 157-j)
            d.line([pos(0,14),pos(0,5),pos(5,0),pos(14,0)],'#997456')
            d.line([pos(1,7),pos(7,1)],'#523e3f')
            for i,j in [(0,0),(0,1),(1,0),(3,3),(5,5)]:
                d.point(pos(i,j),'#edc586')
    d.ellipse((28,124,130,133),'#0c1123')
    d.ellipse((41,126,117,131),'#0a0e1e')
    title(d,79,141,name.upper(),accent)
    return tile

def get_frames(slug):
    with Image.open(HERE/'sprites'/f'{slug}.png') as sheet:
        assert sheet.size==(768,768) and sheet.mode=='RGBA'
        frames=[]
        for i in range(COUNT):
            x,y=N*(i%6),N*(i//6)
            cel=sheet.crop((x,y,x+N,y+N))
            l,t,r,b=cel.getbbox()
            assert min(l,t,N-r,N-b)>=3,(slug,i,l,t,r,b)
            assert all(a in (0,255) for n,a in cel.getchannel('A').getcolors())
            frames.append(cel)
    assert len({im.tobytes() for im in frames})==COUNT
    return frames

def gif(path,frames,zoom,transparent=False):
    # One exact palette for every exposure. Index zero is reserved for clear.
    colours=sorted({rgb[:3] for im in frames for count,rgb in im.getcolors()
                    if len(rgb)==3 or rgb[3]})
    assert len(colours)<256
    palette=[0,0,0]+[v for c in colours for v in c]
    colour_index={c:i+1 for i,c in enumerate(colours)}
    pages=[]
    for im in frames:
        indices=bytes((colour_index[c[:3]] if len(c)==3 or c[3] else 0)
                      for c in im.get_flattened_data())
        page=Image.frombytes('P',im.size,indices)
        page.putpalette(palette)
        pages.append(page.resize((im.width*zoom,im.height*zoom),Image.Resampling.NEAREST))
    opts=dict(transparency=0,disposal=2) if transparent else dict(disposal=1)
    pages[0].save(path,save_all=True,append_images=pages[1:],duration=MS,
                  loop=0,optimize=False,**opts)
    # Check decoded playback, including how the next frame erases the last one.
    with Image.open(path) as check:
        assert check.n_frames==COUNT and check.info['loop']==0
        for i,expected in enumerate(frames):
            check.seek(i)
            assert check.info['duration']==MS
            actual=check.convert(expected.mode).resize(expected.size,Image.Resampling.NEAREST)
            assert actual.tobytes()==expected.tobytes(),(path.name,i)

def ensemble(rows,columns,frames):
    layout=Image.new('RGB',(6+columns*162,6+len(rows)//columns*162),'#090f1d')
    for i,(_,name,_,_,_,accent,*_) in enumerate(rows):
        layout.paste(panel(name,accent),(5+i%columns*162,5+i//columns*162))
    result=[]
    for f in range(COUNT):
        page=layout.copy()
        for i,row in enumerate(rows):
            pose=frames[row[0]][(f+row[8])%COUNT]
            page.paste(pose,(20+i%columns*162,11+i//columns*162),pose)
        result.append(page)
    return result

def preview_palette(frames):
    """Only the 12-up GIF exceeds 255 inks. Merge nearby colours across
    the entire loop to keep small highlights stable and avoid dithering."""
    from collections import Counter
    freq=Counter()
    for page in frames:
        freq.update({c:n for n,c in page.getcolors(65536)})
    colours=np.array(list(freq),dtype=float)
    weights=np.sqrt(list(freq.values()))
    groups=[[i] for i in range(len(freq))]
    while len(groups)>255:
        # Minimum increase in weighted squared error for each pair of inks.
        d=(colours[:,None]-colours[None,:])**2
        dist=(d[:,:,0]+d[:,:,1]+d[:,:,2])/(1/weights[:,None]+1/weights[None,:])
        np.fill_diagonal(dist,np.inf)
        a,b=np.unravel_index(dist.argmin(),dist.shape)
        colours[a]=np.average(colours[[a,b]],axis=0,weights=weights[[a,b]])
        weights[a]+=weights[b]
        colours=np.delete(colours,b,axis=0)
        weights=np.delete(weights,b)
        groups[a].extend(groups.pop(b))
    table=np.empty((len(freq),3),dtype=np.uint8)
    for indices,c in zip(groups,colours):
        table[indices]=np.rint(c)
    mapping={c:bytes(rgb) for c,rgb in zip(freq,table)}
    return [Image.frombytes('RGB',page.size,b''.join(map(mapping.__getitem__,page.get_flattened_data())))
            for page in frames]

def build():
    (HERE/'loops').mkdir(exist_ok=True)
    (HERE/'sprites').mkdir(exist_ok=True)
    assert [r[4] for r in BOSSES]==list(range(16))
    assert len({r[0] for r in BOSSES})==16
    all_frames={}
    records={}
    for slug,name,island,room,cell,accent,note,beats,offset,pilot in BOSSES:
        assert len(beats)==5 and all(0<=f<COUNT for f,_ in beats)
        run_path(str(HERE/'src'/(slug.replace('-','_')+'.py')),run_name='__main__')
        frames=get_frames(slug)
        gif(HERE/'loops'/f'{slug}.gif',frames,3,True)
        all_frames[slug]=frames
        records[slug]=dict(name=name,dialogueCell=cell,sheet=f'sprites/{slug}.png',
                           loop=f'loops/{slug}.gif',reelStartFrame=offset,island=island,
                           chamber=room,originalPilot=pilot,poses=dict((label,f) for f,label in beats))
        print(f'{name}   36 distinct poses, clear edges and exact GIF playback')
    pilots=[r for r in BOSSES if r[9]]
    new=[r for r in BOSSES if not r[9]]
    assert len(pilots)==4 and len(new)==12
    gif(HERE/'bosses.gif',ensemble(pilots,2,all_frames),2)
    revised=[r for r in BOSSES if r[0] in REVISED]
    assert len(revised)==4 and len({r[2] for r in revised})==4
    gif(HERE/'revised-bosses.gif',ensemble(revised,2,all_frames),2)
    # One column per island, in the same order as the gallery.
    rows=[new[i*3+j] for j in range(3) for i in range(4)]
    gif(HERE/'new-bosses.gif',preview_palette(ensemble(rows,4,all_frames)),2)
    details=dict(width=N,height=N,columns=6,rows=6,frames=COUNT,frameMs=MS,
                 layout='row-major',indexBase=0,loop=True,bosses=records)
    (HERE/'sprites'/'manifest.json').write_text(json.dumps(details,indent=2)+'\n')
    if (HERE/'index.html').exists():
        dist=HERE.parent/'dist'
        dist.mkdir(exist_ok=True)
        dest=dist/'Octopi-Boss-Studies.zip'
        with ZipFile(dest,'w',compression=ZIP_DEFLATED) as z:
            for path in sorted(HERE.rglob('*')):
                if path.name in {'index.html','README.md'}:
                    # The portable kit uses the drawings and loops from this build.
                    archive='https://raw.githubusercontent.com/RafailTn/octopi/art-review-ca4d5fa/boss-studies/'
                    text=path.read_text().replace('../game/img/bosses/','sprites/').replace(archive,'')
                    z.writestr(path.relative_to(HERE.parent).as_posix(),text)
                elif path.suffix in {'.py','.gif','.html','.js','.md','.png','.json'}:
                    z.write(path,path.relative_to(HERE.parent))
            for path in [NIGHT/'bosses.png',NIGHT/'chambers.png',*sorted(NIGHT.glob('chambers-*.webp'))]:
                z.write(path,path.relative_to(HERE.parent))
        print(dest)

if __name__=='__main__':build()
