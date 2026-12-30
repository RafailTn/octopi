"""Forking Paths Hydra · a quarrel in three voices, 36 cels at 100 ms."""
PAL = ('110e24 101a32 0e2d39 104343 0c564e 126e58 188861 20a26b '
       '47bd78 6ada87 9aef9a c2f4a5 e2febe fffff4 '
       '33493c 617041 92974e bec468 e3e37f f8f69f fffec4 fffff2 '
       '421936 88203e ce3952 ff625c ff9487 ffdf9a fff4c7 '
       '583651 995d65 d79883 f6cfa8 ffe9bf fffff9 fe9c43 f7cf51 87ffe5').split()
from math import sin, cos, pi
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

CLEAR=len(PAL)
LUT=np.array([(*bytes.fromhex(c),255) for c in PAL]+[(0,0,0,0)],np.uint8)

def sheet():
    return Image.new('L',(128,128),CLEAR)

def key(i,knots):
    """Piecewise timing with authored holds and quick passing poses."""
    for a,b in zip(knots,knots[1:]):
        if a[0]<=i<=b[0]:
            return tuple(x+(y-x)*(i-a[0])/(b[0]-a[0]) for x,y in zip(a[1:],b[1:]))

def curves(knots,n=25):
    k=np.array([knots[0],*knots,knots[-1]],float)
    t=np.arange(n)[:,None]/n
    out=[]
    for a,b,c,d in zip(k,k[1:],k[2:],k[3:]):
        out.append(b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*b-a-3*c+d))))
    return np.concatenate([*out,k[-2:-1]])

def over(dst,src,shadow=True):
    """One-pixel silhouette and a small occlusion shadow on existing paint."""
    mask=Image.fromarray(np.uint8(np.asarray(src)!=CLEAR)*255)
    if shadow:
        under=np.asarray(dst)
        cast=np.roll(np.array(mask.filter(ImageFilter.MaxFilter(5))),2,axis=0)>0
        shade=np.where(cast&(under<14),np.maximum(1,under.astype(int)-3),under)
        dst.paste(Image.fromarray(shade.astype(np.uint8)))
    dst.paste(0,(0,0,128,128),mask.filter(ImageFilter.MaxFilter(3)))
    dst.paste(src,(0,0),mask)

def pen(image,transform=lambda x,y:(x,y)):
    brush=ImageDraw.Draw(image)
    def pts(xy):
        return [(round(x),round(y)) for x,y in (transform(u,v) for u,v in zip(xy[::2],xy[1::2]))]
    def p(c,*xy):
        brush.polygon(pts(xy),c)
    def l(c,*xy,w=1):
        brush.line(pts(xy),c,width=w,joint='curve')
    def d(c,x,y):
        brush.point(pts((x,y))[0],c)
    return p,l,d

def tube(dst,knots,tone=0,scales=0,belly=False,ink=True):
    """Rasterise a tapered, curved limb. Coordinates after the radius optionally
    give the orientation and angular width of ventral armour at this joint."""
    path=curves(knots)
    xp,yp,rp=path[:,:3].T
    vel=np.gradient(path[:,:2],axis=0)
    arc=np.maximum(.0001,np.hypot(*vel.T))
    field=np.full((128,128),np.inf)
    seg=np.zeros((128,128),int)
    yy,xx=np.mgrid[:128,:128]
    for j,(x,y,r) in enumerate(path[:,:3]):
        r=max(.56,r)
        sl=np.s_[max(0,int(y-r)):min(128,int(y+r+2)),max(0,int(x-r)):min(128,int(x+r+2))]
        dist=((xx[sl]-x)**2+(yy[sl]-y)**2)/r**2
        w=dist<field[sl]
        field[sl][w]=dist[w]
        seg[sl][w]=j
    mask=field<=1
    Y,X=np.nonzero(mask)
    j=seg[mask]
    s=arc.cumsum()[j]
    rad=rp[j]
    dx=(X-xp[j])/rad
    dy=(Y-yp[j])/rad
    v=np.clip((dy*vel[j,0]-dx*vel[j,1])/arc[j],-1,1)
    z=np.sqrt(np.clip(1.-field[mask],0,1))
    light=np.clip(z*.64-dx*.46-dy*.61,-1,1)
    shine=1.5*np.maximum(0,(light-.84)*5.5)
    tint=1.75+6.6*np.maximum(light,0)+shine+tone-.45*(z<.38)
    if scales:
        h=np.arcsin(v)*np.minimum(rad,12)/3.7
        row=np.floor(h+.5)
        step=(s/5.2+.5*row)%1
        lip=(h-.48*(1-np.abs(step-.5)*2)+.5)%1
        tint+=scales*np.select([lip<.24,lip>.68],[-2.25,1.35],.15)
        tint+=scales*np.where((lip>.61)&(lip<.89)&(step>.25)&(step<.67)&(light>.49),1.55,0)
    rgb=np.clip(np.rint(tint),1,13).astype('uint8')
    rgb[(z<.33)&(dx>.25)&(light<.06)]=4
    rgb[(z<.21)&(dx>.45)&(dy<.55)]=6
    if belly:
        aim,width=path[j,3:].T
        across=(np.arcsin(v)-aim)/np.maximum(.001,width)
        under=np.abs(across)<1.02
        band=(s/4.55-.24*across**2+.09*across)%1
        colour=16.95+1.12*z+1.6*light-2.85*across**2
        colour+=np.select([band<.20,band<.42,band>.80],[-3.4,-1.05,1.2],0)
        colour+=np.where((band>.54)&(np.abs(across-.04)<.27),.9,0)
        colour-=np.where((np.abs(across)>.88),1.2,0)
        rgb[under]=np.clip(np.rint(colour[under]),14,21).astype('uint8')
    patch=np.full((128,128),CLEAR,np.uint8)
    patch[Y,X]=rgb
    if ink:
        over(dst,Image.fromarray(patch))
    else:
        dst.paste(Image.fromarray(patch),(0,0),Image.fromarray(mask))

# Left, then the low right, then the crown. Each skull has its own lift,
# yaw in profile, hinge angle and perspective scale.
LEFT=[
 (0,20,24,.14,3,1),(3,22,22,.03,2,1),(5,26,21,-.18,4,1),
 (6,28,21,-.39,8,1),(7,28,22,-.43,10,1),(8,20,29,.13,11,1.11),
 (9,18,35,.30,6,1.13),(10,18,35,.27,0,1.11),(12,20,32,.12,1,1),
 (16,23,26,.1,3,1),(20,21,24,0,3,1),(23,19,21,-.23,6,1),
 (25,20,20,-.26,9,1.07),(27,21,21,-.29,8,1.05),(30,24,25,-.11,1,1),
 (33,22,25,.03,1,1),(36,20,24,.14,3,1)]
LOW=[
 (0,99,31,.27,3,1),(5,96,33,.25,1,1),(8,94,34,.21,1,1),
 (10,92,32,.1,3,1),(12,90,30,-.04,8,1),(13,90,30,-.07,10,1),
 (14,102,36,.22,10,1.16),(15,107,43,.4,7,1.18),(16,107,44,.36,0,1.16),
 (18,103,43,.26,1,1.06),(20,99,42,.16,2,1),
 (23,98,43,.36,3,.99),(25,104,46,.39,9,1.05),(27,101,44,.3,7,1.02),
 (30,104,39,.2,2,1),(34,102,33,.28,2,1),(36,99,31,.27,3,1)]
HIGH=[
 (0,86,11,.12,2,1),(4,84,13,.24,2,1),(8,80,14,.32,4,1),
 (11,82,13,.25,2,1),(15,80,12,.18,2,1),(17,77,12,.12,3,1),
 (20,66,13,-.31,7,1.08),(21,66,13,-.33,10,1.1),(22,70,13,-.24,11,1.14),
 (23,80,16,-.04,13,1.19),(24,86,19,.14,14,1.27),
 (25,87,19,.18,14,1.27),(26,88,20,.21,9,1.21),
 (27,94,22,.21,0,1.15),(29,91,19,.17,1,1.08),(33,86,13,.15,2,1),
 (36,86,11,.12,2,1)]

def skull(canvas,pose,side,blink,hot):
    x,y,pitch,gape,scale=pose
    x,y=round(x),round(y)
    def face(u,v):
        return (x+side*round(scale*(u*cos(pitch)-v*sin(pitch))),
                y+round(scale*(u*sin(pitch)+v*cos(pitch))))
    paint=sheet()
    p,l,d=pen(paint,face)
    # Hinge is fixed behind the cheek. The mandible swings down and inward.
    def lower(u,v):
        a=gape*.055
        return face(-4+(u+4)*cos(a)-(v-2)*sin(a),2+(u+4)*sin(a)+(v-2)*cos(a))
    a,b,c=pen(paint,lower)
    jaw=[face(-5,0),face(10,1),lower(9,3),lower(-4,4)]
    ImageDraw.Draw(paint).polygon(jaw,22)
    if gape>1:
        a(23,-5,2,4,1,9,3,5,4,-5,4)
        b(25,-3,2,2,1,5,2)
        b(26,3,2,6,3)
        a(32,5,3,6,1,7,3)
        c(33,6,1)
    if gape>4:
        a(24,1,1,7,2,9,3,7,4,0,3,-2,1)
        b(26,0,1,5,2,7,3)
        b(28,6,2,7,1)
        c(34,7,0)
        l(23,-3,2,-1,3,3,3)
    a(2,-7,1,-1,3,10,3,9,6,3,6,-5,5)
    a(5,-6,2,-1,4,9,4,8,5,3,5,-4,4)
    b(8,2,4,8,4)
    b(10,7,4,9,4)
    # Two ivory points hanging clear of the upper lip.
    p(29,6,0,10,0,8,5,7,3)
    p(33,6,1,8,1,8,4)
    l(34,7,1,7,2)
    if gape>2:
        p(31,2,0,5,0,4,3)
        d(34,4,2)
    p(2,-8,0,-6,-4,-1,-6,5,-4,8,-3,11,-3,12,0,11,2,4,1,1,2,-4,5,-8,3)
    p(4,-8,-1,-4,-5,1,-5,6,-3,11,-2,11,1,5,0,0,1,-4,4,-7,2)
    p(6,-7,-2,-3,-5,1,-5,6,-3,10,-3,11,0,5,-1,0,1,-4,3,-6,2)
    p(7,-7,-2,-4,-5,0,-5,4,-4,-1,-2,-4,1,-6,0)
    l(10,-6,-3,-3,-5,1,-5,4,-4)
    l(12,-4,-4,-2,-5)
    p(1,-4,-2,-1,-3,4,-2,4,0,2,1,-1,0)
    if not blink:
        l(24,-1,-2,2,-1,3,-1)
        l(36 if hot else 35,0,-2,2,-1)
        d(13,1,-2)
        d(24,0,-1)
        d(0,2,-1)
    else:
        l(7,-3,-2,2,-1,4,-1)
    l(8,-5,-3,-1,-4,4,-2,8,-3)
    l(11,-3,-4,-1,-4,3,-3)
    l(11,7,-3,10,-3,11,-2)
    l(3,8,-1,10,-2)
    d(0,9,-1)
    l(8,-4,0,-1,1,4,1)
    l(7,-6,1,-4,3,-1,2)
    l(9,-6,-1,-4,-1)
    d(11,-5,-2)
    over(canvas,paint)
    # A scalloped cheek flows directly into the nape.
    p,l,d=pen(canvas,face)
    p(4,-9,0,-8,-2,-6,-2,-4,1,-5,3,-8,2)
    l(6,-8,-2,-6,-2,-4,1)
    l(8,-8,-2,-7,-3,-5,-3)
    d(11,-6,-3)
    l(7,-7,1,-5,2)

def foot(canvas,x,y,size,far=False):
    paw=sheet()
    p,l,d=pen(paw,lambda u,v:(x+u*size,y+v*size))
    sub=2 if far else 0
    p(3,-3,-4,-1,-7,3,-5,4,-2,7,1,3,3,-3,4,-7,2)
    p(6-sub,-3,-4,0,-6,2,-4,2,0,4,1,-3,2)
    for k,j in enumerate([-9,-3,3,9]):
        v=2 if k in (0,3) else 4
        p(3,j*.23,-3,j+1,v-2,j+2,v,j+1,v+2,j-1,v+2,j-2,v)
        l(6-sub,j*.25,-2,j-1,v-1,j,v+1,w=3)
        l(8-sub,j*.25,-3,j-1,v,j,v+1)
        l(11-sub,j-1,v-1,j,v)
        reach=1 if j>0 else -1
        p(29,j-2,v+1,j+1,v,j+2,v+2,j+reach,v+5,j-2,v+3)
        p(31,j-1,v+1,j+1,v+1,j+1,v+3,j+reach,v+4,j-1,v+3)
        l(32 if far else 33,j-1,v+1,j,v+3)
        d(34,j-1,v+1)
    over(canvas,paw)
    p,l,d=pen(canvas,lambda u,v:(x+u*size,y+v*size))
    p(4-sub,-3,-7,-1,-9,2,-8,2,-5,0,-1,-3,-2)
    l(6-sub,-2,-9,-2,-6,-4,-1,w=2)
    l(8-sub,-2,-7,-1,-6,-1,-4,-3,-1)
    l(5-sub,0,-8,0,-5,2,-1)
    d(10-sub,-2,-5)

def draw(i):
    m=sheet()
    a,b,c=key(i,LEFT),key(i,HIGH),key(i,LOW)
    pulse=sin(i*pi/18)
    dip,lurch=key(i,[(0,0,0),(4,-1,0),(7,-2,1),(9,2,-2),(12,0,-1),(15,2,2),
         (18,1,1),(21,-3,-1),(23,-1,1),(25,2,3),(27,3,2),(31,1,0),(36,0,0)])
    # A delicate hook at the tip of a substantial curled tail.
    flair=sin((i-3)*pi/9)
    tube(m,[(69,89+dip,13),(88,95,10),(105,101-dip,8),(116,96-dip,6.6),
          (112,86,5.1),(97+flair*3,78+dip,4),(96+flair*4,71+pulse*5,2.7),
          (105+flair*4,67+pulse*5,1.95),(114+flair*3,69+pulse*4,1.35),
          (118+flair*2,74+pulse*4,.62)],-.3,.7)
    # Far pair and the recessed edge of the belly.
    tube(m,[(56,89,10),(45,97+dip,7.5),(40,102,6),(44,106,4),(39,111,3)],-1.6,.24)
    foot(m,38,111,.83,True)
    tube(m,[(39,77+dip,9),(28+lurch,83+dip,8),(18+lurch,96+dip,6),(15,103,4.7),(15,113,3.8)],-.15,.67)
    p,l,d=pen(m,lambda x,y:(x+lurch,y+dip))
    l(4,17,90,22,89,26,86)
    l(8,17,92,20,90,23,90)
    l(11,17,94,19,92)
    foot(m,15,113,.94)
    tube(m,[(45,82+dip,14),(61,85+dip,17.4),(73,90+dip*.7,15.7),(82,95,11)],-.45,.72)
    # Near haunch, shin and its overlapping folded heel.
    tube(m,[(82,85+dip,9),(85,93+dip,11),(94+lurch*.5,102,6),(96,110,3.6),(95,114,3.5)],.12,.48)
    p,l,d=pen(m,lambda x,y:(x,y+dip))
    l(5,75,90,79,87,85,87,89,89)
    l(8,76,91,81,88,85,88)
    l(11,77,91,79,89)
    l(4,78,96,83,98,89,99,93,103)
    l(7,79,95,83,97,88,97)
    l(8,91,100,94,103)
    foot(m,96,114,1)
    # The high neck coils behind the low one. Its root vanishes in the fork.
    ax,ay=a[:2]; bx,by=b[:2]; cx,cy=c[:2]
    base=48+lurch
    fy=51+dip
    tube(m,[(base,fy,6,-.7,.37),(61+lurch,fy-9,5.9,-.6,.43),
         (bx-13,by+19,5.15,.30,.39),(bx-11,by+5,4.85,.56,.45),
         (bx-4,by,4.6,.92,.35)],-.2,.65,True)
    tube(m,[(base,fy,6.3,.28,.52),(37+lurch,fy-7,5.9,.46,.54),
        (ax+14,ay+10,5.55,.55,.49),(ax+9,ay+2,5,.53,.42),(ax+3,ay,4.1,.69,.32)],
        .0,.75,True)
    # One uninterrupted ventral band from sternum to the low right jaw.
    tube(m,[(63+lurch,96+dip,9,-1.1,.28),(47+lurch,89+dip,12.6,-.89,.52),
        (43+lurch,76+dip,12.4,-.23,.56),(base,fy+2,8.35,-.11,.48),
        (base+13,fy-10,6.6,.39,.45),((base+cx)/2+4,cy+1,5.65,.62,.40),
        (cx-12,cy-2,5,.95,.39),(cx-4,cy,4.5,.75,.32)],.1,.78,True)
    # Near deltoid rolls over the brace of the forearm.
    tube(m,[(61+lurch,79+dip,9),(64+lurch,87+dip,8.7),(69+lurch,96+dip,6.4),
         (63+lurch,103+dip*.5,5.8),(60,110,4.2),(59,114,3.4)],.1,.47)
    arm=sheet()
    p,l,d=pen(arm,lambda x,y:(x+lurch,y+dip))
    p(3,50,82,52,75,57,72,64,71,69,75,70,81,66,85,62,85,68,88,69,92,62,94,57,90,53,88)
    p(5,51,82,54,76,58,73,65,73,69,77,68,81,64,84,58,83,64,88,60,91,55,87)
    p(6,52,81,56,75,62,73,67,75,68,80,63,83,56,82,57,87,53,85)
    p(8,54,79,56,76,59,74,65,74,66,77,64,79,58,79,54,82)
    l(10,55,78,59,75,64,75)
    l(12,56,77,59,76)
    l(8,54,84,56,81,61,81)
    l(7,60,86,64,87,67,90)
    l(9,59,86,62,87)
    l(5,53,81,55,80,57,79,60,79)
    l(7,55,82,57,80,62,80,64,81)
    l(10,55,82,56,81)
    l(7,62,75,64,76,67,76)
    l(11,63,74,65,75)
    d(9,65,78)
    d(9,63,77)
    d(8,61,78)
    over(m,arm,False)
    p,l,d=pen(m,lambda x,y:(x+lurch,y+dip))
    p(4,61,91,63,88,67,88,71,92,72,95,67,97,64,96)
    p(6,63,91,65,89,69,90,71,93,69,95,66,94)
    l(8,63,91,65,90,68,90,69,91)
    l(5,71,93,69,96,65,99)
    l(7,68,96,65,98,63,100)
    l(8,65,97,63,99)
    d(11,65,90)
    d(9,66,92)
    foot(m,59,114,1)
    skull(m,b,1,i in (8,29),18<=i<=27)
    skull(m,a,-1,i in (11,31),5<=i<=10 or 23<=i<=28)
    skull(m,c,1,i in (4,17),12<=i<=16 or 24<=i<=27)
    return Image.fromarray(LUT[np.asarray(m)])

def main():
    atlas=Image.new('RGBA',(768,768))
    assert len(PAL)<=48
    unique=set()
    for i in range(36):
        cel=draw(i)
        left,top,right,bottom=cel.getbbox()
        assert min(left,top,128-right,128-bottom)>=3,(i,cel.getbbox())
        unique.add(cel.tobytes())
        atlas.paste(cel,(128*(i%6),128*(i//6)))
    assert len(unique)==36
    out=Path(__file__).resolve().parents[1]/'sprites'/(Path(__file__).stem.replace('_','-')+'.png')
    out.parent.mkdir(parents=True,exist_ok=True)
    atlas.save(out,optimize=True)

if __name__=='__main__':
    main()
