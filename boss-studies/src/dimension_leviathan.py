"""Dimension Leviathan · the nested gate sends a pulse up each cube scale."""
PAL = ('110e24 101337 142057 1b3079 204099 2858b4 3275d4 399be9 '
       '53bcff 79ddff 9ef8ff d0ffff f1ffff ffffff '
       '17204e 223679 3451a4 516cd5 6f8aec 96b8ff cbdeff eaf5ff '
       '391e43 622044 99304f dc4b63 ff816e ffc592 ffe1b1 '
       '684154 a06968 c38a7b e6b098 ffd6ac fff8d8 '
       '864632 b55b31 df7929 ffaa38 ffde74 fff3a8 74edff a1fbff 686dff').split()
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

# The hinge draws back to make room for the prism's flight. A wave of
# reflected light travels from the gate to the gills two beats before firing.
# hinge x, y, attitude, bite angle, dorsal bend, gill flare, gate intensity
MOTION=[
(0,34,32,-.03,.22,0,.2,0),(3,35,31,-.08,.12,1,.26,0),
(6,37,33,-.03,.07,2,.14,.05),(8,40,36,.03,.03,3,.04,.5),
(10,43,38,.10,.03,4,.02,1),(12,46,34,.10,.16,5,.3,.92),
(14,48,30,.05,.38,6,.47,.8),(16,49,26,-.04,.59,7,.6,.62),
(18,50,24,-.11,.79,7,.82,.48),(19,50,24,-.15,.88,7,1,.42),
(20,49,25,-.11,.96,6,1,.33),(21,44,28,-.04,.99,5,.91,.26),
(22,39,30,.04,1.0,2,.84,.18),(23,34,32,.08,.82,0,.62,.06),
(24,32,33,.11,.44,-2,.35,0),(25,32,34,.13,.09,-3,.02,0),
(26,33,35,.14,.03,-4,.06,0),(28,35,36,.16,.03,-3,.10,0),
(30,36,35,.08,.12,-2,.25,0),(33,35,34,.02,.22,-1,.29,0),
(36,34,32,-.03,.22,0,.2,0)]

def gate(m,charge,front):
    # Three nested rectangular frames per face, each on its own vanishing axis.
    box=sheet()
    p,l,d=pen(box)
    lift=round(2*charge)
    a=round(3*charge)
    if not front:
        p(1,30,83,60,69,90,83,60,99)
        for t in (0,5,10):
            l(4+a,30+t,83,60,69+t*.44,90-t,83,60,97-t*.47,30+t,83,w=3)
            l(7+a,30+t,82,60,68+t*.44,90-t,82)
        over(m,box)
        return
    for side in (-1,1):
        p,l,d=pen(box,lambda x,y:(60+side*x,y-2))
        # Face coordinates u = across the wall, v = vertical.
        def at(u,v): return u,97+v-u*.46
        def ring(depth):
            v=depth*.87
            return [at(depth,v),at(30-depth,v),at(30-depth,26-v),at(depth,26-v)]
        def xyz(listing): return np.array(listing).ravel()
        p(2,*xyz(ring(0)))
        for k,r in enumerate((0,5,10)):
            pts=ring(r)
            face=xyz(pts+[pts[0]])
            l(1,*face,w=5)
            l(16,*face,w=3)
            hot=round(8+3*max(0,charge-.2*k))
            l(18,*xyz(pts[:3]),w=2)
            l(7+a,*xyz(pts[2:]+[pts[0]]),w=2)
            for x,y in pts:
                d(10+a,x,y)
            l(hot,*xyz(pts[:2]))
            l(9+a,*xyz(pts[2:]))
            if r==0:
                l(8+a,29,83,29,109)
                l(10+a,29,84,29,94)
                l(10+a,1,97,1,109)
            if r==10:
                l(5+a,12,100,18,98,18,101,12,103,12,100)
        l(10+a,0,96,30,82,w=2)
        l(8+a,0,97,30,83)
        l(5+a,0,98,29,85)
        l(11+lift,0,96,8,92)
        l(12,21,86,26,84)
        l(4,1,99,1,120)
        l(18,0,99,0,121)
        d(11,28,83)
        # Bevels catch the charge on the way into the opening.
        l(7+a,2,118,12,113)
        l(19,22,89,22,105)
        l(8+a,28,89,28,103)
        l(9+a,29,92,29,99)
        l(8+a,3,121,13,116)
        l(10+a,3,121,7,119)
        if charge>.55:
            t=round((charge-.55)*26)
            l(10,27,98-t,31,98-t)
            l(12,29,96-t,29,100-t)
            d(13,29,98-t)
    over(m,box,False)

def fins(m,base,heading,flap,size=1):
    """Five ice-bright fan rays, with scalloped webbing behind each one."""
    x,y=base
    fan=sheet()
    def turn(u,v):
        return x+size*(u*cos(heading)-v*sin(heading)),y+size*(u*sin(heading)+v*cos(heading))
    p,l,d=pen(fan,turn)
    tips=[(11+flap,-12-flap),(15+flap,-7-flap*.3),
          (17+flap,-1),(15+flap,6+flap*.4),(12+flap,11+flap*.6),(7,14+flap*.6)]
    for j in range(5):
        a,b=tips[j]; c,e=tips[j+1]
        mid=((a+c)*.43,(b+e)*.42)
        p(3,-3,-5+j*2,a,b,*mid,c,e,-4,-1+j*2)
        p(6,0,-5+j*2,a-2,b+1,*mid,c-2,e-1,2,-1+j*2)
        p(7,5,-4+j*2,a-1,b+1,*mid,c-1,e-1,3,-2+j*2)
        p(9,10,-4+j*2,a-1,b+1,*mid,c-1,e-1)
        l(11,a-2,b+1,*mid)
    for j,(a,b) in enumerate(tips):
        p(2,-4,-6+2*j,a,b,1,-3+2*j)
        l(5,-3,-5+2*j,a,b)
        l(4,1,-5+2*j,a-1,b)
        l(7,7,-5+2*j,a-2,b)
        l(11,a-2,b,a,b)
    over(m,fan,False)

def spines(m,path,angles,stretch,phase):
    p,l,d=pen(m)
    for index,factor in enumerate(angles):
        j=round(factor*25)
        x,y,r=path[j]
        dx,dy=path[j+1,:2]-path[j-1,:2]
        length=max(.001,np.hypot(dx,dy))
        u,v=dx/length,dy/length
        nx,ny=v,-u
        if factor>3.5: nx,ny=-nx,-ny
        a,b=x+nx*r*.74,y+ny*r*.74
        length=stretch+(index%3)-1+phase*.6
        h,k=x+nx*(r+length)-u*5,y+ny*(r+length)-v*5
        k=max(4,k)
        p(2,a-u*3,b-v*3,h,k,a+u*3,b+v*3)
        p(5,a-u*2,b-v*2,h,k,a+u,b+v)
        l(8,a+u,b+v,h,k)
        d(10,h,k)

def tail(m,i,bend):
    wave=sin((i+4)*pi/18)
    x,y=105+wave*2.7,59+bend*.85
    pts=[(70,87,7),(87,82,5.5),(94,66+bend*.6,4.2),(x,y,3.8),
         (x+7,y+6,3.4),(x+3,y+13,2.4),(x-3,y+17,1.8),
         (x-4-wave*4,y+24,.7)]
    skin=sheet()
    path=curves(pts)
    spines(skin,path,np.arange(1.05,3.4,.22),3.7,wave)
    tube(skin,pts,.3,.84,ink=False)
    over(m,skin)
    fins(m,(x+1,y),.86+wave*.19,wave*.7,.70)

def armour(m,path,i):
    # A row of raised cuboids on the dorsal surface. Each cuboid retains its
    # square edges while its depth compresses around the two return bends.
    p,l,d=pen(m)
    indices=[.35,.96,1.54,2.21,2.82,3.31,3.85,4.40,4.94,5.52,6.12,6.64,7.27,7.87,8.48]
    for k,index in enumerate(indices):
        j=round(index*25)
        x,y,r=path[j]
        dx,dy=path[j+1,:2]-path[j-1,:2]
        length=max(.001,np.hypot(dx,dy))
        x+=1.2
        y-=1.4
        roll=np.clip(dy/length,-1,1)
        w=7+min(2,r-9)-abs(roll)*1.6
        h=2.3+abs(roll)*1.0
        dee=8.5-abs(roll)*1.3
        light=max(0,1-abs((i-8)*1.37-k)/2.8)
        f=round(3*light)
        x,y=round(x),round(y)
        y-=round(light*2)
        y0=y-3
        def corner(u,v):
            return x+u,y0+v+u*roll*.24
        P=lambda arr: np.array([corner(*item) for item in arr]).ravel()
        p(1,*P([(-w,-1),(0,-h-1),(w,-1),(w,dee),(0,dee+h),(-w,dee)]))
        p(4+f,*P([(-w,.1),(0,h),(0,h+dee),(-w,dee-1)]))
        p(2+f,*P([(0,h),(w,0),(w,dee-1),(0,h+dee)]))
        p(6+f,*P([(-w,0),(0,-h),(w,0),(0,h+1)]))
        p(8+f,*P([(-w+1,0),(0,-h+1),(w-1,0),(0,h)]))
        l(9+f,*P([(-w,0),(0,h),(w,0)]))
        l(10+f,*P([(-w+1,0),(0,h-1),(w-1,0)]))
        l(7+f,*P([(0,h),(0,dee+h-1)]))
        l(5+f,*P([(1,h+1),(1,dee+h-2)]))
        l(6+f,*P([(-w,1),(-w,dee-2)]))
        l(4+f,*P([(w,1),(w,dee-2)]))
        l(3+f,*P([(2,h+2),(w-1,3)]))
        l(4+f,*P([(-w+1,dee-2),(-2,dee+h-2)]))
        # Chamfered fronts on the cuboid scales.
        l(5+f,*P([(-w+2,2),(-2,h+2),(-2,h+dee-2)]))
        l(6+f,*P([(-w+2,1),(-2,h+1)]))
        l(3+f,*P([(-w+2,4),(-w+2,dee-2),(-3,h+dee-2)]))
        l(5+f,*P([(2,h+2),(w-2,3)]))
        l(4+f,*P([(w-2,4),(w-2,dee-3),(2,h+dee-3)]))
        l(7+f,*P([(0,h+1),(0,h+3)]))
        l(10+f,*P([(w-3,1),(w-1,0)]))
        l(11+min(2,f),*P([(-2,h-1),(1,h)]))
        if light>.7:
            l(12,*P([(0,-h),(0,h+3)]))
            d(13,x,y0-4)

def neck(m,i,x,y,bend,flare):
    pts=[(60,94,10.5),(52,82,11.3),(38+bend*.33,73,11.2),
         (41+bend*.65,63,11.5),(60+bend*.62,56,11.6),(81+bend*.4,48,11),
         (96+bend*.55,35+bend*.25,10),(92+bend*.45,24+bend*.3,9.3),
         (76+bend*.57,21+bend*.6,9.3),(x+14,y-5,10.5),(x+3,y,9)]
    skin=sheet()
    path=curves(pts)
    spines(skin,path,np.arange(1.75,3.81,.18),4,.3)
    spines(skin,path,np.arange(5.5,8.64,.18),5.7,flare)
    tube(skin,pts,-.27,.68,ink=False)
    over(m,skin)
    armour(m,path,i)

def head(m,i,x,y,att,gape,flare):
    # Local horizontal axis points back along the creature. The jaw swings
    # about the pink hinge behind the jaw teeth, independent of the skull.
    x,y=round(x),round(y)
    def world(u,v):
        return x+round(u*cos(att)+v*sin(att)),y+round(-u*sin(att)+v*cos(att))
    fins(m,world(10,-1),.10-att,flare*3,1.04)
    face=sheet()
    p,l,d=pen(face,world)
    def low(u,v):
        angle=gape*.8
        return world(u*cos(angle)+v*sin(angle),-u*sin(angle)+v*cos(angle))
    a,b,c=pen(face,low)
    jaw=[world(-23,-2),world(3,-2),world(4,2),low(-21,6),low(-22,4)]
    ImageDraw.Draw(face).polygon(jaw,22)
    p(1,-21,-1,-1,-1,0,3,-5,6,-14,3,-18,2)
    if gape>.32:
        l(23,-17,2,-9,3,-5,5)
        l(24,-11,2,-6,3,-3,5)
    if gape>.25:
        a(23,1,2,-5,1,-13,1,-18,4,-17,6,1,8)
        a(25,-3,3,-6,2,-13,2,-16,4,-10,5,-4,4)
        b(26,-15,3,-9,2,-7,3)
        b(24,-7,4,-10,4,-11,5)
    a(2,4,0,5,4,-4,9,-16,11,-24,14,-26,9,-25,4,-22,4)
    a(4,3,2,2,5,-7,8,-18,11,-24,13,-24,8,-25,6,-22,5)
    a(6,0,5,-10,8,-20,10,-23,10,-25,6,-20,7)
    b(8,-21,10,-14,9,-8,7,-4,7)
    b(7,-24,12,-24,9,-22,9)
    b(29,-24,5,-16,5,-10,4,-5,3,-2,3,w=3)
    b(32,-24,5,-16,5,-10,4,-5,3)
    for n,u in enumerate([-23,-20,-17,-14,-11,-8,-5]):
        v=5-round((u+23)/11)
        depth=2+(n%3==1)+(n==0)+int(gape>0.34)
        a(30,u-1,v,u,v-depth,u+1,v)
        b(33 if n%2 else 32,u,v-1,u,v-depth)
        c(34,u,v-depth)
    # Back-swept brow fins. Keep their tips separate from the body spikes.
    for n in range(3):
        q=-1+5*n
        height=min(y-8,19+n*2+flare*3)
        p(2,q-6,-7,q+1,-14,q+10,-height,q+4,-13,q+3,-6)
        p(5,q-3,-8,q+1,-14,q+10,-height,q+3,-12)
        l(8,q,-12,q+3,-15,q+9,-height)
        l(11,q+6,-height+1,q+9,-height)
    p(2,-24,-2,-18,-9,-9,-11,1,-14,10,-13,15,-9,11,-2,13,1,3,7,-7,9,0,2,-7,0,-20,-3)
    p(4,-25,-4,-21,-8,-12,-10,0,-13,9,-13,11,-8,8,-1,11,0,3,4,-1,5,1,0,-19,-4)
    p(6,-24,-5,-19,-8,-11,-9,-2,-12,7,-12,3,-8,-6,-5,-16,-4)
    # Pale upper gum and the broken rhythm of the teeth.
    l(29,-25,-2,-20,-3,-13,-2,-7,0,-3,2,w=3)
    l(32,-25,-2,-20,-3,-13,-2,-7,0,-3,2)
    for n,u in enumerate([-25,-22,-19,-16,-13,-10,-7,-4]):
        v=-2+(n>3)+(n>4)+(n>5)+(n>6)
        length=(4,6,3,4,3,4,3,2)[n] if gape>.28 else (3,5,2,3,2,2,2,2)[n]
        p(29,u-1,v,u+1,v,u,v+length)
        l(32,u,v,u,v+length-1)
        d(34,u,v+length-1)
    l(6,-26,-3,-24,-5,-18,-6,-12,-5,-4,-2,0,0,w=2)
    l(10,-25,-4,-22,-6,-18,-6,-14,-5)
    l(8,-14,-5,-8,-4,-3,-1)
    l(2,-1,3,7,-4,13,-7)
    l(7,-2,5,5,-1,11,-4)
    l(8,0,5,6,1,11,-1)
    l(5,3,5,10,2,13,2)
    p(2,-12,-6,-4,-10,6,-11,0,-5,-3,-3)
    p(1,-9,-6,-3,-8,4,-9,0,-5,-4,-4)
    p(37,-7,-6,-1,-8,3,-9,-2,-5)
    l(40,-6,-6,-2,-7,1,-8)
    d(34,-4,-6)
    d(35,-2,-6)
    l(8,-12,-7,-6,-9,4,-11)
    l(9,-10,-7,-6,-8,1,-10)
    l(6,-12,-5,-5,-3,0,-4,6,-8)
    p(4,-25,-5,-24,-8,-19,-9,-17,-7,-21,-6)
    l(1,-24,-6,-22,-7)
    l(9,-23,-8,-20,-8)
    # Gold lateral line breaks into smaller markings on the cheek.
    for k,(u,v) in enumerate([(-19,-8),(-16,-9),(-13,-10),(-9,-11),(-5,-12),
          (-1,-13),(3,-13),(-17,-7),(-14,-7),(-11,-8),(-8,-9),(-4,-10),
          (0,-11),(4,-11),(-6,-3),(-3,-2),(0,-3),(3,-5),(6,-7)]):
        l(36,u-1,v,u+1,v)
        d(38 if (k+round(flare*4))%4 else 39,u,v)
        if k in (3,5,7,17): d(40,u,v-1)
    over(m,face)

def prism(m,i):
    # A cube crystallises between the teeth. The far face turns through
    # ninety degrees, then the crystal breaks into a spray of corners.
    if not 16<=i<=28: return
    x,y,r=key(i,[(16,42,29,1),(18,39,30,3),(20,34,32,5),
                 (21,26,34,6),(22,19,37,7),(23,15,39,7),(24,13,41,5),
                 (25,12,41,3),(28,12,41,0)])
    if i<25:
        shape=sheet()
        p,l,d=pen(shape)
        turn=(i-16)*pi/12+.49
        def point(a,b,c):
            return x+r*(a*cos(turn)-b*sin(turn))*.9,y+r*((a*sin(turn)+b*cos(turn))*.40+.84*c)
        corners=[point(a,b,c) for c in (-1,1) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]]
        for j in sorted(range(4),key=lambda j:corners[j][1]):
            a,b=j,(j+1)%4
            q=np.array([corners[a],corners[b],corners[b+4],corners[a+4]])
            p((3,6,43,4)[j],*q.ravel())
            l(10,*np.concatenate([q,q[:1]]).ravel())
        p(8,*np.array(corners[:4]).ravel())
        l(12,*np.array(corners[:4]+[corners[0]]).ravel())
        middle=[(x+(u-x)*.47,y+(v-y)*.47) for u,v in corners]
        for j in range(4):
            q=np.array([middle[j],middle[(j+1)%4],middle[4+(j+1)%4],middle[j+4]])
            l(42,*q.ravel())
            l(8,*corners[j+4],*middle[j+4])
        l(12,*np.array(middle[:4]+[middle[0]]).ravel())
        d(13,x,y)
        over(m,shape,False)
    if i>=24:
        p,l,d=pen(m)
        for k in range(7):
            a=pi*.145+k*.76
            t=i-23
            dx=cos(a)*min(7,t*2.7)
            dy=sin(a)*t*2.75
            xx,yy=x+dx,y+dy+.55*t*t
            if (i+k)%4==0: continue
            l(8,xx,yy,xx+dx/t*.65,yy+dy/t*.65)
            d(12 if i<27 else 9,xx,yy)

def draw(i):
    m=sheet()
    x,y,att,gape,bend,flare,charge=key(i,MOTION)
    tail(m,i,bend)
    gate(m,charge,False)
    neck(m,i,x,y,bend,flare)
    gate(m,charge,True)
    head(m,i,x,y,att,gape,flare)
    prism(m,i)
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
