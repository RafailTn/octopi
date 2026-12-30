"""Saddle Wyvern · a vault on one wingbeat and a heavy landing."""
PAL = ('110e24 13102e 181849 202060 282b80 363e9c 4b59ba 6178d7 '
       '8293f7 9cabff bec8ff d9dfff f1f4ff ffffff '
       '241347 321a64 49278e 6434aa 8244c8 9e53e6 c575fb eea3ff '
       '421637 7f2048 be2d57 f8546c fe98a2 ffd2ba fff2dc '
       '4c365d 855a7a b98b99 eac0b9 fde2c7 fff7e7 '
       '7d1ba3 be2bdd f958fa ffadfc fff7ff 46b3fa 8eedff ccffff').split()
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

# Lift, wing fold, downstroke, jaw, forward lean, toe curl, tail lag.
MOTION=[
(0,0,.03,.04,2,0,0,0),(3,1,.10,.01,1,.01,0,-1),
(6,0,.27,.12,0,.02,0,-2),(8,-3,.71,.24,1,.03,0,-2),
(10,-6,1,.34,1,.06,.05,-1),(11,-6,1,.32,1,.06,.05,0),
(12,-5,.81,.19,2,.07,.07,1),(13,-3,.42,.02,4,.09,.10,1),
(14,1,.04,-.15,7,.14,.12,3),(15,5,0,-.18,10,.16,.17,3),
(16,10,.01,.04,11,.17,.3,4),(17,15,.07,.53,10,.15,.65,5),
(18,19,.14,.93,9,.11,.93,6),(19,21,.21,1,7,.07,1,8),
(20,21,.25,.98,5,.05,1,10),(22,18,.27,.7,2,.05,.97,12),
(24,12,.14,.17,2,.08,.78,11),(25,8,.07,-.04,3,.12,.52,8),
(26,3,.04,.05,5,.14,.25,6),(27,-4,.15,.35,4,.13,0,3),
(28,-7,.31,.59,0,.07,0,-1),(29,-6,.39,.62,0,.07,0,-3),
(31,-3,.33,.41,1,.03,0,-4),(34,0,.15,.12,2,.00,0,-2),
(36,0,.03,.04,2,0,0,0)]

def wing(m,side,up,fold,beat,i):
    # The first digit carries the wrist spur. Three articulated spars spread
    # a pair of fluted sails. Positive x here points out from the spine.
    fan=sheet()
    p,l,d=pen(fan,lambda x,y:(64+side*x,y))
    wrist=np.array([31-11*fold+beat*2,max(9,16+fold*9+beat*22-up*.48)])
    shoulder=np.array([13,58-up])
    tips=np.array([[19-5*fold,64-up*.6+fold*11+beat*10],
                   [38-6*fold,79-up*.55+fold*14+beat*21],
                   [56-13*fold,85-up*.6+fold*14+beat*28]])
    fly=np.array([57-18*fold,39+fold*15+beat*20-up*.45])
    tips[:,1]+=sin((i+side)*pi/9)*1.3
    def track(a,b,c):
        t=np.linspace(0,1,22)[:,None]
        return a*(1-t)**2+2*np.asarray(b)*t*(1-t)+c*t**2
    # The ribs bow rather than rotate as flat cut-outs.
    bones=[track(wrist,np.array([29-10*fold,46-up*.65+beat*13]),tips[0]),
           track(wrist,np.array([45-13*fold,47-up*.55+beat*19]),tips[1]),
           track(wrist,np.array([59-15*fold,33-up*.43+beat*20]),tips[2]),
           track(wrist,np.array([53-15*fold,21-up*.34+beat*20]),fly)]
    def shape(c,curve):
        p(c,*np.asarray(curve).ravel())
    def edge(c,curve,w=1):
        l(c,*np.asarray(curve).ravel(),w=w)
    for k in range(3):
        Lo,Hi=bones[k:k+2]
        arch=(Lo[-1]+Hi[-1])/2+[0,(-30,-32,-14)[k]+fold*5+beat*4]
        if k==2: arch[0]+=2
        rim=track(Lo[-1],arch,Hi[-1])
        shape(1,np.concatenate([Lo,rim,Hi[::-1]]))
        # Treat the membrane as a curved fan. Span, stiffness and reflected
        # light all vary between the shoulder and the trailing edge.
        def spar(q):
            line=Lo*(1-q)+Hi*q
            t=np.linspace(0,1,len(line))[:,None]
            return line+2*(1-q)*q*(arch-(Lo[-1]+Hi[-1])/2)*t**3
        for j in range(13):
            q=(j+.5)/13
            left,right=spar(j/13),spar((j+1)/13)
            for v in range(2,21):
                hot=(1-abs(q-.45)*1.62)
                value=13.7+v*.232+hot**2*3.35
                if k==2: value-=1.4
                value+=beat*1.6-.7*fold
                if v>=19: value-=.9
                shape(round(max(14,min(21,value))),[left[v],right[v],right[v+1],left[v+1]])
        edge(2,rim)
    # Raised knuckles, cool inner edging and warm pearl claws.
    for k,rib in enumerate(bones):
        edge(1,rib[:-3],5 if k!=3 else 4)
        edge(2,rib[-5:],3)
        edge(4,rib[:-2],3)
        edge(6,rib[2:-2]+[.4,0],2)
        edge(8,rib[2:12]+[.5,-.4])
        edge(10,rib[3:7]+[1,-.5])
        edge(5,rib[11:19]+[-.7,0])
        if k in (1,2):
            edge(4,rib[-5:])
            x,y=rib[-1]
            p(2,x-1,y-2,x-1,y+1,x+1,y+5,x+1,y-2)
            l(6,x,y-5,x,y+1)
            d(9,x,y-4)
    bridge=track(shoulder,[wrist[0]+3,wrist[1]+24-beat*12],wrist)
    edge(1,bridge,9)
    edge(3,bridge,7)
    edge(5,bridge[2:]+[-1,0],4)
    edge(7,bridge[5:]+[-2,0],2)
    edge(9,bridge[6:13]+[-2,0])
    x,y=wrist
    p(2,x-6,y+3,x-3,y-3,x+4,y-3,x+5,y+1,x,y+7,x-4,y+8)
    p(5,x-5,y+3,x-3,y-2,x+3,y-2,x+4,y,x-1,y+5,x-4,y+6)
    p(8,x-3,y+1,x-2,y-2,x+2,y-2,x+3,y,x,y+3)
    p(29,x+1,y+1,x-5,y-4,x-10,y-4,x-13,y-1,x-8,y-2,x-4,y+2,x-2,y+5)
    p(31,x,y,x-4,y-4,x-9,y-4,x-12,y-2,x-6,y-2,x-3,y+2)
    l(34,x-1,y,x-5,y-3,x-9,y-3)
    d(13,x-4,y-3)
    p(31,x,y+1,x+8,y+1,x+5,y+3,x+1,y+3)
    l(33,x+1,y+1,x+6,y+1)
    over(m,fan,False)

def tail(m,i,up,lag):
    drift=sin(i*pi/18)
    drop=max(0,up)*.42
    knots=[(67,74-up,6),(92,83-up*.91,5.4),(108+drift*4,92-drop,4.2),
           (108+drift*3,105-drop-lag*.24,3.8),(91,114-drop-lag*.12,3.5),
           (73-lag,112-drop,3),(56-lag*1.6,107-drop*.97,2.4),
           (46-lag*1.4,113-drop*.52,1.8),(53-lag*1.6,122-drop*.32,.7)]
    whip=sheet()
    path=curves(knots)
    p,l,d=pen(whip)
    for j in range(21,179,11):
        x,y,r=path[j]
        vx,vy=np.array(path[j+1,:2]-path[j-1,:2])
        length=max(.001,np.hypot(vx,vy))
        u,v=vx/length,vy/length
        nx,ny=v,-u
        if j>114: nx,ny=-nx,-ny
        a,b=x+nx*r*.54,y+ny*r*.54
        c,e=x+nx*(r+3.8)-u*2,y+ny*(r+3.8)-v*2
        p(3,a-2*u,b-2*v,c,e,a+3*u,b+3*v)
        l(7,a-u,b-v,c,e)
        d(10,c,e)
    tube(whip,knots,.8,.55,ink=False)
    over(m,whip)

def leg(m,side,up,tuck,i_glow):
    # The heel folds up first. The three talons curl beneath it only aloft.
    lift=max(up,0)*.98
    ankle=24-6*tuck
    tip=101-lift+4*tuck
    tube(m,[(64+side*13,69-up,9),(64+side*24,79-up,8.75),
         (64+side*(26+4*tuck),86-up,6.1),(64+side*(23+4*tuck),92-lift,4.2),
         (64+side*ankle,tip-1,3.7)],.0,.37)
    fl=sheet()
    p,l,d=pen(fl,lambda x,y:(64+side*x,y-up))
    # Faceted greaves and a little backswept knee thorn.
    p(1,17,75,25,66,29,71,31,76,30,83,27,88,20,85,16,80)
    p(3,18,75,25,68,29,72,30,78,27,86,20,84,17,80)
    p(5,19,76,24,70,28,73,28,79,25,84,20,82)
    p(7,19,76,23,71,26,74,26,79,24,82,20,79)
    p(9,20,76,23,72,24,75,23,80)
    l(11,21,76,23,73)
    l(6,19,78,22,80,26,79,28,76)
    l(8,21,79,24,80,26,78)
    l(5,20,81,24,83,27,82)
    l(8,23,72,25,74,27,75)
    d(12,21,77)
    l(6,25,84,29,81,31,78)
    p(3,27,72,29,65,31,76)
    l(8,28,72,29,67)
    p(4,27,85,34,81,31,87,27,88)
    l(7,28,86,33,83)
    over(m,fl,False)
    claw=sheet()
    p,l,d=pen(claw,lambda u,v:(64+side*(ankle+u),tip+v))
    p(3,-5,-1,-2,-6,3,-4,8,-1,6,2,-6,3)
    p(6,-3,-1,-1,-5,2,-3,3,1,-2,2)
    for u,v in [(8,0),(-6,1),(1,3)]:
        reach=u*(1-.38*tuck)
        p(2,-2,-4,reach+2,v-2,reach+3,v+1,reach,v+3,reach-2,v+2)
        l(4,0,-3,reach,v,w=4)
        l(7,0,-3,reach,v-1,w=2)
        l(10,reach-2,v-2,reach,v-1)
        bend=2.2*(u/6)-3.5*tuck
        p(29,reach-2,v,reach+2,v,reach+bend+2,v+3,reach+bend,v+7,reach-2,v+3)
        p(32,reach-1,v,reach+1,v,reach+bend+1,v+2,reach+bend,v+5)
        l(34,reach-1,v,reach+bend,v+3)
        if i_glow:
            d(42,reach,v)
            l(41,reach+1,v+1,reach+bend,v+3)
    over(m,claw,False)
    p,l,d=pen(m,lambda u,v:(64+side*(ankle+u),tip+v))
    l(5,-1,-8,0,-5,2,-3,w=2)
    l(7,-2,-8,-1,-5,-2,-3)
    l(9,-1,-6,0,-5)
    d(8,1,-7)

def visage(m,i,up,lean,jaw):
    center=round(56-up+lean*28)
    part=sheet()
    f=1+lean*.85
    for side in (-1,1):
        reach=min(f,(center-5)/42)
        p,l,d=pen(part,lambda x,y:(64+side*round(x*f),center+round(y*reach)))
        # A long swept crystal horn, paired with a smaller warm horn.
        p(1,2,-9,5,-18,9,-26,11,-35,7,-42,13,-37,15,-29,13,-20,8,-9)
        p(3,4,-10,7,-19,11,-26,12,-34,8,-41,13,-36,14,-28,12,-20,8,-10)
        p(6,5,-11,7,-19,11,-27,12,-34,10,-39,14,-34,13,-26,10,-17)
        l(9,7,-15,12,-27,13,-32,11,-37,w=2)
        l(12,11,-22,13,-29)
        l(8,9,-20,11,-19)
        l(3,8,-17,10,-16)
        p,l,d=pen(part,lambda x,y:(64+side*round(x*f),center+round(y*f)))
        p(2,7,-8,14,-15,21,-24,20,-16,16,-9,10,-5)
        p(29,9,-9,16,-17,20,-22,18,-15,14,-10)
        p(31,11,-11,16,-17,20,-22,17,-15,13,-11)
        l(34,13,-13,19,-20)
        p(3,7,-1,20,-6,17,-2,12,2,20,6,12,7,10,10,6,8)
        l(8,10,-1,18,-5)
        l(7,12,3,18,5)
        p(5,11,5,16,9,10,8)
    # Jaw and visible inner gums, tongue and paired incisors.
    p,l,d=pen(part,lambda x,y:(64+round(x*f),center+round(y*f)))
    end=14+jaw
    p(2,-12,1,12,1,8,11,4,end,0,end+2,-5,end,-9,12)
    p(5,-9,4,9,4,6,12,3,end,0,end+1,-4,end,-7,11)
    p(1,-9,4,9,4,6,11,3,end-2,-3,end-2,-7,10)
    p(22,-7,5,7,5,5,11,2,end-3,-2,end-3,-6,11)
    p(0,-6,5,6,5,4,11,2,end-5,-2,end-5,-5,11)
    if jaw<2.1:
        p(4,-4,12,0,13,4,12,3,14,0,15,-3,14)
        l(8,-3,12,0,13,3,12)
        l(6,-2,14,0,15,2,14)
    if jaw>2:
        p(24,-4,end-5,-2,end-8,2,end-8,4,end-5,2,end-3,-2,end-3)
        l(26,-2,end-7,1,end-7,2,end-6)
    l(8,-4,end-1,0,end,4,end-1)
    l(10,-2,end,0,end,1,end)
    for side in (-1,1):
        p,l,d=pen(part,lambda x,y:(64+side*round(x*f),center+round(y*f)))
        if jaw>3:
            p(31,4,end-4,5,end-9,6,end-5)
            l(34,5,end-7,5,end-5)
            l(23,6,11,6,end-7)
        p(30,4,6,8,5,7,9,5,13)
        p(33,5,6,7,6,6,9,5,11)
        l(34,5,6,5,9)
        p(2,-1,-13,6,-14,16,-8,14,-1,11,5,6,7,0,8)
        p(4,-1,-11,6,-12,14,-7,12,0,8,5,0,7)
        p(5,3,-9,13,-7,10,0,6,4,1,4)
        p(1,1,0,7,-5,13,-5,10,0,6,4,3,3)
        if i not in (10,11,28):
            p(35,3,0,9,-4,12,-4,10,0,7,2,4,2)
            p(37,4,1,10,-3,9,0,7,2,5,2)
            l(39,5,1,9,-2,w=2 if jaw>5 else 1)
            d(38,7,1)
        else:
            l(6,4,2,8,0,11,-3)
        p(3,0,-1,1,-8,9,-12,16,-12,11,-7,4,-2,2,1)
        p(6,1,-2,4,-9,11,-12,14,-11,9,-7,3,-1)
        p(8,2,-3,7,-9,13,-11,9,-8,4,-3)
        l(11,3,-3,7,-7,11,-10)
        p(4,7,4,13,0,12,4,8,7)
        l(8,7,4,12,1)
        l(6,9,6,13,5)
    p,l,d=pen(part,lambda x,y:(64+round(x*f),center+round(y*f)))
    p(3,-6,-12,-4,-18,0,-28,5,-17,6,-12,0,-3)
    p(6,-5,-13,-2,-20,0,-25,3,-15,0,-5)
    p(8,-3,-14,0,-22,0,-8)
    l(11,-1,-16,0,-20,0,-11)
    l(4,-4,-12,0,-10,4,-12)
    l(9,-3,-13,0,-11,3,-13)
    l(5,-3,-17,0,-15,3,-17)
    l(10,-2,-18,0,-16,2,-18)
    p(3,-4,-10,0,-8,4,-10,0,-3)
    l(9,-3,-9,0,-6,3,-9)
    p(3,-6,4,0,-1,6,5,4,8,0,10,-5,8)
    p(6,-5,4,0,-1,5,4,3,7,0,8,-4,7)
    p(8,-3,4,0,0,3,4,0,7)
    l(11,-2,4,0,2,1,3)
    l(10,-3,7,0,8,2,7)
    l(1,-4,4,-3,5)
    l(1,3,5,4,4)
    over(m,part)

def chips(m,i):
    # The tips scratch ice off the ridge. Each fragment has its own takeoff.
    for side in (-1,1):
        p,l,d=pen(m,lambda x,y:(64+x*side,y))
        for index,(offset,vx,vy) in enumerate([(0,3.8,5.6),(0,5.3,3.3),(1,3.25,4.7),
                                                (2,4,2.1),(0,-2.7,3.4),(1,-1.7,4.6)]):
            t=i-26-offset
            if not 0<t<7: continue
            x=24+t*vx+side*1.05
            y=109-vy*t+.82*t*t
            if y>115: continue
            if t<=3 and index in (0,2,4):
                p(5,x-2,y+2,x+1,y-2,x+2,y,x+1,y+2)
                l(40,x-1,y+1,x+1,y-1)
                d(42,x+1,y-1)
            else:
                d(41 if t<4 else 8,x,y)
                d(6,x+1,y+1)
        if i in (27,28):
            r=9+(i-27)*5
            l(7,25+r-4,109,25+r+2,109,25+r+6,108)
            l(41,25+r,109,25+r+3,108)
            d(10,25+r+9,108)

def draw(i):
    m=sheet()
    up,fold,beat,jaw,lean,tuck,lag=key(i,MOTION)
    for s in (-1,1):
        wing(m,s,up,fold,beat,i)
    tail(m,i,up,lag)
    tube(m,[(64,55-up,16),(64,67-up,18),(64,78-up,12),(64,91-up,1.5)],-.6,.51)
    for s in (-1,1): leg(m,s,up,tuck,23<=i<=30)
    for s in (-1,1):
        p,l,d=pen(m,lambda x,y:(64+s*x,y-up))
        for t in range(3):
            y=84-5*t
            x=4+t*3
            p(2,0,y+7,x,y-1,x+3,y-6,0,y)
            p(4,0,y+5,x,y-2,x+1,y-4,0,y+1)
            l(7,0,y+3,x,y-3)
            d(9,1,y+2)
    visage(m,i,up,lean,jaw)
    if i>=27: chips(m,i)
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
