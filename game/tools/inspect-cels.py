"""Measure distinctness, alpha components, edge ink and exposure deltas.
Print exceptions for art review. A connected silhouette alone cannot prove anatomy.
"""
from pathlib import Path
from PIL import Image,ImageChops
import json,subprocess
game=Path(__file__).resolve().parents[1]
specs=json.loads(subprocess.check_output(['node','--input-type=module','-e',
    "import {campaignCels} from './lib/pilot-cels.js'; console.log(JSON.stringify(campaignCels))"],cwd=game))
specs['tower']={'src':'/octopi/game/img/pilot/beacon-head.png','cols':4,'rows':2,'size':128}
def components(alpha,n):
    pixels={i for i,v in enumerate(alpha.resize((n,n),Image.Resampling.BILINEAR).tobytes()) if v>30}
    groups=[]
    while pixels:
        first=pixels.pop()
        queue=[first]
        for pos in queue:
            for x in range(max(0,pos%n-1),min(n,pos%n+2)):
                for y in range(max(0,pos//n-1),min(n,pos//n+2)):
                    k=y*n+x
                    if k in pixels:
                        pixels.remove(k)
                        queue.append(k)
        groups.append(len(queue))
    return sorted(groups,reverse=True)
total=0
for key,s in specs.items():
    img=Image.open(game/s['src'].removeprefix('/octopi/game/')).convert('RGBA')
    n=s['size']
    assert img.size==(n*s['cols'],n*s['rows'])
    seen=set()
    edges=[]
    parts={}
    prev=None
    jumps=[]
    floor=[]
    for i in range(s['rows']*s['cols']):
        x,y=i%s['cols']*n,i//s['cols']*n
        cell=img.crop((x,y,x+n,y+n))
        alpha=cell.getchannel('A')
        bounds=alpha.getbbox()
        assert bounds and cell.tobytes() not in seen,(key,i)
        seen.add(cell.tobytes())
        floor.append(bounds[3])
        if min(bounds[:2])==0 or max(bounds[2:])==n:edges.append(i)
        if prev is not None:
            diff=ImageChops.difference(prev,alpha)
            jumps.append((round(sum(diff.tobytes())/sum(alpha.tobytes()),2),i))
        prev=alpha
        for size in ([32,48,64] if n==64 else [80,128,192]):
            groups=components(alpha,size)
            if len(groups)>1:parts.setdefault(size,[]).append((i,sum(groups[1:])))
    assert not parts,(key,parts)
    if key.startswith('guardian/') or (key.startswith('keeper/') and key!='keeper/foundations/4'):
        assert min(floor)==max(floor),(key,floor)
    if key.startswith('guardian/') and '/production/' in s['src']:
        assert not edges,(key,edges)
    # The toad leaves its two stones in the travelling drawings. The
    # moth folds nearly edge-on. Track these exceptions separately.
    limit={'creature/modelling-1':1.2,'creature/modelling-0':.85}.get(key,.65)
    assert max(jumps)[0]<=limit,(key,max(jumps))
    total+=len(seen)
    print(key,'floor',min(floor),max(floor),'edge',len(edges),'max delta',max(jumps),'groups', {n:(len(v),max(v,key=lambda p:p[1])) for n,v in parts.items()},flush=True)
assert total==1594
print('Distinct atlas drawings:',total)
