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

# Moving joints, in source pixels. The stock violet metal stroke belongs
# on tools, but should never fill a sleeve, wing or articulated arm.
joint_boxes={
    'keeper/foundations/3':(32,31,53,45), 'keeper/maths/5':(6,17,26,40),
    'keeper/causal/2':(24,9,53,28), 'keeper/causal/4':(38,8,56,22),
    'keeper/causal/3':(11,9,23,21), 'keeper/causal/5':(39,19,52,35),
    'keeper/causal/6':(25,24,42,38), 'keeper/causal/7':(25,17,45,27),
    'keeper/modelling/2':(36,18,51,30), 'keeper/modelling/3':(24,23,50,39),
    'keeper/modelling/4':(6,10,26,26), 'keeper/modelling/6':(36,18,49,29),
}
metal={(80,67,102),(120,105,135),(169,155,179)}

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
        if key in joint_boxes:
            area=cell.crop(joint_boxes[key])
            violet=sum(count for count,rgba in area.getcolors(area.width*area.height)
                       if rgba[:3] in metal and rgba[3])
            assert violet < area.width*area.height//10,(key,i,'metal across joint',violet)
        if key == 'keeper/causal/5':
            # A vertical cut used to leave only a strip of the right boot.
            boot=alpha.crop((40,57,55,63))
            assert boot.histogram()[255]>=36,(key,i,'clipped boot')
        if key == 'keeper/causal/6':
            # Check underneath the glove even when it lifts clear of the hip.
            assert alpha.crop((30,34,35,43)).getextrema()[0]==255,(key,i,'missing thigh')
        if key == 'keeper/modelling/5' and i in (7,8):
            assert all(alpha.getpixel((x,12))==255 for x in (36,37)),(key,i,'hole in closed jaw')
        if key == 'guardian/maths-4' and i in (8,9):
            # The hood drops one pixel during the lift. The hand and marble
            # must leave both amber eyes visible, including the ready hold.
            eye_y=8 if i==8 else 9
            eyes=[cell.getpixel((x,eye_y)) for x in (34,37)]
            assert all(r>190 and g>120 and b<170 and a>190 for r,g,b,a in eyes),(key,i,'hidden eye')
        if key == 'keeper/causal/0':
            # The far sleeve sits behind the warm engraved coat. The old
            # violet arm covered the chest even though its outline was joined.
            shoulder=[cell.getpixel((x,y)) for y in range(16,23) for x in range(35,44)]
            warm=sum(a>0 and r>=b for r,g,b,a in shoulder)
            assert 2*warm>=len(shoulder),(key,i,'sleeve covers coat',warm)
        # A connected outline can still hide a hollow prism. Sample the
        # interior, allowing the gold eye to grow during the greeting.
        if key == 'keeper/maths/6':
            core = [cell.getpixel((x,y)) for y in range(15,35)
                    for x in range(32-(36-y)*6//10,33+(36-y)*6//10)]
            assert all(a == 255 for r,g,b,a in core), (key,i,'hole in prism')
            assert sum(b > max(r,g) for r,g,b,a in core) >= .7*len(core), (key,i,'prism hue')
        if key == 'guardian/maths-8':
            # Follow three separate amber faces across the whole turn. A
            # fixed box per hood only works for the reduced-motion hold.
            pixels = cell.load()
            faces=[]
            previous_gold=0
            for x in range(n):
                column=(pixels[x,y] for y in range(3,21))
                gold=sum(r>190 and g>120 and b<170 and a>190 for r,g,b,a in column)
                if gold:
                    if not previous_gold:faces.append(0)
                    faces[-1]+=gold
                previous_gold=gold
            assert sum(area>=14 for area in faces)==3,(key,i,'obscured face',faces)
        if key == 'boss/mediator-mimic':
            # Sample between the eyes, above the gum, as the lid descends.
            lift=[0,1,2,2,1,0,-2,-4,1,6,-1,-5,-11,-15,1,3,5,6,-4,3,9,7,3,0,-4,-10,-15,-19][i]
            gap=cell.crop((52,46-lift,74,51-lift))
            assert not any(r>=170 and b>g+18 for _,(r,g,b,a) in gap.getcolors()),(key,i,'tongue above jaw')
        if key == 'boss/noise-gremlin':
            # The smallest pose still has more than 3,400 warm gold pixels.
            pixels = cell.load()
            colors = (pixels[x,y] for x in range(n) for y in range(n))
            gold = sum(r > g > b+25 and r > 135 and a > 200 for r,g,b,a in colors)
            assert gold > 3000, (key,i,'gold silhouette')
        body=alpha
        # The Widow sheds two discrete spores as she shakes her cap.
        # Verify their colour and trajectory before testing the body alone.
        if key=='keeper/modelling/1' and i in (6,7,8):
            body=alpha.copy()
            x,y={6:(48,22),7:(51,26),8:(55,31)}[i]
            for u,v in [(x,y),(x-3,y+3)]:
                for a in range(u,u+2):
                    for b in range(v,v+2):
                        assert cell.getpixel((a,b))==(212,161,95,255),(key,i,'spore',a,b)
                        body.putpixel((a,b),0)
        floor.append(bounds[3])
        if min(bounds[:2])==0 or max(bounds[2:])==n:edges.append(i)
        if prev is not None:
            diff=ImageChops.difference(prev,alpha)
            jumps.append((round(sum(diff.tobytes())/sum(alpha.tobytes()),2),i))
        prev=alpha
        for size in ([32,48,64] if n==64 else [80,128,192]):
            groups=components(body,size)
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
