"""Base Rate Basilisk · 36 cels, 100 ms each.

Run with the project's Pixi Python (Pillow + NumPy). Each pose is painted
directly on the 128 px grid. Coordinates in KEYS are the brow centre, relative
head size, jaw drop, tongue reach, crest spread, neck recoil and tail counterbeat.
"""
from math import sin, pi
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

# Shared ink, deep verdigris, warm lacquer, citron enamel, bone and wine.
PAL = ('110e24 10172c 0b2932 0a3b36 07523c 11683c 268231 45972b '
       '6ca825 91be24 b3cf28 d2e63d ecf763 fffba0 fffff1 '
       '356137 657628 929922 c8b930 f9dc59 fff699 '
       '402044 762248 b23251 e64662 ff8783 ffc295 fdecd2 '
       '987692 d2b6b3 68d786 90f4b1 378b70 114338 742035').split()
colors = np.array([(*bytes.fromhex(c),255) for c in PAL]+[(0,0,0,0)], np.uint8)
BLANK=len(PAL)
KEYS = [
# cel   x    y   face   jaw  tongue   plume  pull    tail
(0,    70,  31,  1,      3,    0,       0,     0,     0),
(3,    72,  30,  1,      2,    0,      .5,     1,    -3),
(5,    73,  29,  1,      3,    0,       1,     2,    -5),
(6,    73,  29,  1,      4,    8,       1,     2,    -5),
(7,    73,  29,  1,      4,   15,       1,     2,    -5),
(8,    73,  30,  1,      3,    6,       1,     2,    -4),
(9,    72,  31,  1,      3,    0,      .5,     1,    -3),
(11,   69,  33,  .99,    1,    0,      -1,     0,     0),
(12,   67,  32,  .98,    0,    0,      -2,    -1,     2),
(14,   62,  27,  .96,    2,    0,      -2,    -4,     6),
(16,   58,  24,  .96,    6,    0,       0,    -7,     7),
(17,   57,  24,  .98,    9,    0,       2,    -8,     6),
(18,   58,  24,  1,     12,    0,       4,    -8,     5),
(19,   61,  26,  1.04,  13,    4,       5,    -7,     4),
(20,   71,  41,  1.18,  16,   12,       6,    -6,     3),
(21,   78,  54,  1.32,  15,   25,       4,    -2,     0),
(22,   79,  56,  1.32,  12,   29,       2,     2,    -4),
(23,   78,  55,  1.30,   7,   18,       1,     4,    -7),
(24,   75,  52,  1.23,   3,    6,       2,     6,    -8),
(25,   72,  48,  1.18,   1,    0,       4,     6,    -8),
(27,   67,  37,  1.06,   1,    0,       5,     3,    -5),
(29,   65,  30,  1,      2,    0,       3,     0,    -2),
(31,   66,  28,  1,      4,    0,       0,    -2,     1),
(33,   68,  29,  1,      4,    0,      -1,    -1,     2),
(36,   70,  31,  1,      3,    0,       0,     0,     0),
]
def pose(i):
    for a,b in zip(KEYS,KEYS[1:]):
        if a[0]<=i<=b[0]:
            return tuple(x+(y-x)*(i-a[0])/(b[0]-a[0]) for x,y in zip(a[1:],b[1:]))

def spline(knots, steps=48):
    """Catmull-Rom ribbons. Width keys are radii, not diameters."""
    k=np.array([knots[0],*knots,knots[-1]],float)
    t=np.arange(steps)[:,None]/steps
    out=[]
    for a,b,c,d in zip(k,k[1:],k[2:],k[3:]):
        out.append(b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*b-a-3*c+d))))
    return np.concatenate([*out,k[-2:-1]])

def glaze(target,paint,shade=True):
    """Single opaque-pixel ink and a contact shadow cast onto existing paint."""
    a=np.asarray(paint)!=BLANK
    cut=Image.fromarray(a.astype('uint8')*255)
    if shade:
        ext=cut.filter(ImageFilter.MaxFilter(5))
        shadow=np.roll(np.array(ext),2,axis=0)>0
        below=np.asarray(target)
        dim=np.where((below<15)&shadow,np.maximum(1,below.astype(int)-3),below)
        target.paste(Image.fromarray(dim.astype('uint8')))
    target.paste(0,(0,0,128,128),cut.filter(ImageFilter.MaxFilter(3)))
    target.paste(paint,(0,0),cut)

def ribbon(target,knots,*,belly=False,tail=False,gloss=0,tone=0,turn=0):
    """Paint the round of a coil, then tile small, offset shield scales over it.
    The keel has its own articulated stack of broad belly plates."""
    curve=spline(knots)
    xp,yp,rp=curve[:,:3].T
    arc=np.hypot(*np.gradient(curve[:,:2],axis=0).T)
    u=arc.cumsum()
    direction=np.gradient(curve[:,:2],axis=0)/arc[:,None]
    # Nearest point of contact for each pixel along each independent coil.
    field=np.full((128,128),np.inf)
    seg=np.zeros((128,128),int)
    yy,xx=np.mgrid[:128,:128]
    for j,(x,y,r) in enumerate(curve[:,:3]):
        sl=np.s_[max(0,int(y-r)):min(128,int(y+r+2)),max(0,int(x-r)):min(128,int(x+r+2))]
        dist=((xx[sl]-x)**2+(yy[sl]-y)**2)/r**2
        w=dist<field[sl]
        field[sl][w]=dist[w]
        seg[sl][w]=j
    mask=field<=1
    Y,X=np.nonzero(mask)
    j=seg[mask]
    s=u[j]
    rad=rp[j]
    dx=(X-xp[j])/rad
    dy=(Y-yp[j])/rad
    nx,ny=-direction[j,1],direction[j,0]
    v=np.clip(dx*nx+dy*ny,-1,1)
    z=np.sqrt(np.clip(1.-field[mask],0,1))
    # Broad bands of light. The light is high and to the player's left.
    lit=np.clip(z*.68-dx*.29-dy*.74,-1,1)
    shine=1.6*np.maximum(0,(lit-.83)*5.5)
    tint=2.35+5.8*np.maximum(lit,0)+shine+tone-.35*(z<.35)
    if tail:
        tint+=.65
    # Alternating rows interlock. Each bright lip is backed by a dark seam.
    spread=4.3 if not tail else 3.8
    row=np.arcsin(v)*np.minimum(rad,12)/spread
    stair=np.floor(row+.5)
    h=row-stair
    pitch=(6.2 if not tail else 4.7)
    a=s/pitch+.5*stair+turn
    at=a-np.floor(a)
    lobed=h-.56*(1-np.abs(at-.5)*2)
    cut=lobed-np.floor(lobed+.5)
    fleck=np.cos((np.floor(a)*19.+stair*7.)*1.9)
    tint+=np.where(cut<-.215,-2.75,np.where(cut>.15,1.95,.25))
    tint+=np.where((cut>.12)&(cut<.36)&(at>.21)&(at<.65)&(lit>.4),1.25,0)
    tint+=.35*fleck
    tint+=np.where((cut>.16)&(abs(at-.44)<.19)&(lit>.67)&(fleck>.3),1.3,0)
    if gloss:
        tint+=np.maximum(0,1-np.abs(X-gloss)/6)*2.8*(lit>.52)
    paint=np.clip(np.rint(tint),1,13).astype('uint8')
    paint[(z<.36)&(dx>.45)&(dy<.55)]=3
    paint[(z<.235)&(dx>.56)&(dy<.32)]=5
    # A thin cool counterlight on the shadow side of each turn.
    paint[(z<.42)&(dy>.38)&(lit<.03)&(cut>.24)]=5
    paint[(z<.30)&(dy>.38)&(lit<.06)&(cut>.12)&(dx>.16)]=32
    if belly:
        # The ventral scutes roll out of sight at both bends of the S.
        knots=np.array(knots)
        track=np.interp(j/48,np.arange(len(knots)),knots[:,3])
        hr=np.interp(j/48,np.arange(len(knots)),knots[:,4])
        angular=np.arcsin(v)
        across=(angular-track)/np.maximum(.001,hr)
        under=np.abs(across)<1.02
        scute=s/5.65-.30*across**2+.09*across
        band=scute-np.floor(scute)
        colour=8.8+1.15*z+1.35*lit-4.05*across**2
        colour+=np.select([band<.19,band<.40,band>.79],[-4.45,-1.25,1.85],0)
        colour+=np.where((band>.51)&(np.abs(across-.04)<.28),.95,0)
        colour+=np.where((band>.78)&(np.abs(across-.04)<.19),.8,0)
        colour-=np.where((np.abs(across)>.88),2.,0)
        colour-=np.clip((j/48-4.2)*1.3,0,3)
        colour-=np.clip((1.35-j/48)*2.25,0,3)
        paint[under]=np.clip(np.rint(colour[under]),2,14).astype('uint8')
    patch=np.full((128,128),BLANK,np.uint8)
    patch[Y,X]=paint
    glaze(target,Image.fromarray(patch))
    return np.where(mask,seg/48,-1)

def shell():
    return Image.new('L',(128,128),BLANK)

def coils(canvas,i,hx,hy,bend,tail):
    # The tip keeps moving after the strike, while the base stays planted.
    pulse=sin(i*pi/18)
    crash=max(0,(hy-35)/21)
    spring=max(0,-bend/8)
    wake=max(0,1-abs(i-24)/5)
    flash=(i-17)*17 if 18<=i<=23 else 0
    # Coil the tip up behind the crown two beats after the head lunges.
    whip=max(0,1-abs(i-23)/6.7)
    ribbon(canvas,[(97,75,7),(109+whip*2,64,5.6),(106+tail*.42+whip*3,54,4.7),
         (99+tail*.68-whip*6,44-whip*5,3.8),(99+tail*.72-whip*10,36+spring-whip*11,3.1),
         (106+tail*.9-8*whip,30+pulse*3-whip*13,2.2),(113+tail*.88-5*whip,31+pulse*3-whip*13,1.25),
         (117+tail*.7-4*whip,35+pulse*3-whip*9,.58)],tail=True,tone=-.6*whip)
    # Back of the coil, the dark inner fold, then the return to the right.
    ribbon(canvas,[(15,100,10),(19,79,10),(32,69+spring*2,9.7),(47,69+spring*2,9.5),
         (64,74,9),(87,71,10),(103,74,10),(110,84,10),(102,95,11)],tone=-.55,gloss=flash)
    ribbon(canvas,[(26,99,10),(38,85,9),(60,82,9),(80,86,9),(98,92,10),(105,103,10)],tone=-1.1)
    ribbon(canvas,[(49,101,11),(75,96+wake,11),(95+crash*1.5,89,11),
         (103+crash,80+wake*2,10.5),(96,72+wake*2,10),(85,70+wake*2,9.5)],tone=-.3,gloss=flash)
    neck=shell()
    # Neck drawn from the shoulder up to the back of the skull.
    lift=(hy-31)*.39
    ribbon(neck,[(37,97,11,-.86,.25),(56+bend*.55,89,12,-.54,.56),
         (68+bend*.72,76+crash*4,13,.08,.74),(63+bend*.55,60+lift*.7,12.3,.24,.68),
         (44+bend*.63,48+lift,11,.16,.59),(41+bend*.52,34+lift*1.45,10,-.32,.42),
         (51+bend*.67,26+lift*1.89,9.7,-.85,.22),(hx-2,hy,8,-1.6,.01)],belly=True,gloss=flash)
    # Front roll and lowest visible return. The lowest three knots never move.
    ribbon(canvas,[(24,93,11),(16,102,11),(23,109,11),(45,111,11),
         (80,111,11),(102,109,11),(112,101,10),(107,91,9.8)],tone=-.9,turn=.37)
    front=ribbon(canvas,[(57,75+spring,9.7),(38,77+spring,9.8),(28,82+spring,10.3),(25-wake,91,11.3),
         (33-wake,100,11.7),(55,104+wake,12.8),(83,104+wake,12.5),
         (103,98,11.8),(108,84,10.5),(95,72+wake*2,9.8),(78,71+wake*2,9.8),(60,74,9.8)],gloss=flash,turn=.33)

    # Cross the neck over the *back* part of the curl only. The mask
    # follows the actual near-side scales through every contact pose.
    near=(front>=3.3)&(front<7.7)
    plaster=Image.fromarray(np.uint8(near)*255).filter(ImageFilter.MaxFilter(3))
    under=canvas.copy()
    ink=np.asarray(neck)
    no_contour=Image.fromarray(np.where(ink==0,BLANK,ink).astype(np.uint8))
    glaze(canvas,no_contour)
    canvas.paste(under,(0,0),plaster)

def head(canvas,i,hx,hy,f,jaw,tongue,plume,bend):
    """Build the crown in three planes, with each tine bent at its own joint."""
    plate=shell()
    brush=ImageDraw.Draw(plate)
    def pt(x,y):
        return round(hx)+round(f*x),round(hy)+round(f*y)
    def poly(ink,*v,side=1):
        brush.polygon([pt(x*side,y) for x,y in zip(v[::2],v[1::2])],ink)
    def line(ink,*v,side=1,width=1):
        brush.line([pt(x*side,y) for x,y in zip(v[::2],v[1::2])],ink,width=width)
    def dot(ink,x,y,side=1):
        brush.point(pt(x*side,y),ink)
    def quill(side,base,elbow,tip,width,hue):
        """Long, swept leaf. Points are the root, outer ridge and lance tip."""
        a=np.array(base)
        b=np.array(elbow)
        c=np.array(tip)
        d=c-a
        normal=np.array((-d[1],d[0]))/np.hypot(*d)
        if abs(d[0])>abs(d[1]) and normal[1]<0:
            normal*=-1
        times=np.linspace(0,1,7)
        def edge(t,offset):
            k=(1-t)**2*a+2*(1-t)*t*b+t**2*c
            return pt(side*(k[0]+offset*normal[0]),k[1]+offset*normal[1])
        def blade(ink,lo,hi,limit=1):
            t=times*limit
            q=[edge(v,width*(1-v**1.25)*lo) for v in t]
            q.extend(edge(v,width*(1-v**1.25)*hi) for v in t[::-1])
            brush.polygon(q,ink)
        blade(0,-1.34,1.34)
        blade(3,-1.10,1)
        blade(hue-2,-.97,.56,.94)
        blade(hue,-.85,.1,.91)
        blade(hue+2,-.5,.04,.79)
        brush.line([edge(t,-width*(1-t)*.52) for t in [.24,.35,.47,.59]],hue+3)
        brush.line([edge(t,width*(1-t)*.47) for t in [0,.16,.3,.49]],hue-3)
    # Back fan: outermost tines trail the tilt of the head.
    drift=1.4*sin((i-3)*pi/9)+.6*max(0,f-1)*12
    tilt=1.5*sin((i+4)*pi/18)
    for side in (-1,1):
        out=plume
        s=side
        quill(s,(11,3),(18, -1-out*.43),(23+out*.6,-.8+drift*s),2.9,8)
        quill(s,(9,0),(19,-7-out*.25),(26+out*.6,-6.8+drift*s),3.4,8)
        quill(s,(8,-3),(18,-14-out*.32),(26+out*.61,-13+drift*s),3.7,9)
        quill(s,(5,-6),(10,-17-out*.16),(18+out*.62,-19.2+tilt*s+.32*out),3.5,10)
        quill(s,(2,-5),(6,-13),(6+out*.58,-18.5+tilt*s*.5),3.4,9)
    quill(1,(-.7,-5),(2,-14),(-4-drift,-20.4+.35*plume),3.8,10)
    # Throat, hinges and mobile lower mandible.
    j=max(0,jaw-2.8) if jaw<=4 else jaw-1
    y=11+j
    for s in (-1,1):
        def p(col,*xy): poly(col,*xy,side=s)
        def l(col,*xy): line(col,*xy,side=s)
        p(0,-.8,3,11,3,10,8,7,y-3,4,y,2,y+1,-1,y+1)
        p(4,0,6,9,5,8,10,6,y-3,3,y,0,y)
        p(7,8,8,8,11,5,y-2,2,y-1,4,y-4)
        l(10,8,8,6,y-4,4,y-2,1,y-2)
        p(1,-1,4,9,4,7,9,5,y-5,3,y-3,-1,y-3)
        p(21,-1,5,7,6,6,10,4,y-5,0,y-3)
        p(0,-1,5,6,6,4,y-7,1,y-5,-1,y-5)
        if j>4:
            l(16,6,y-3,4,y,1,y)
    poly(9,-4,y-2,0,y-1,4,y-2,2,y,-2,y)
    line(12,-2,y-1,1,y-1)
    if j<=1.25:
        # Seal the lower lip between the fangs.
        poly(4,-6,9,-3,8,2,8,6,9,4,11,0,12,-4,11)
        poly(8,-5,9,0,10,5,9,3,11,0,12,-3,11)
        line(10,-2,10,0,11,2,10)
        line(0,-5,8,-2,9,2,9,5,8)
    else:
        for s in (-1,1):
            # A ridge of claret gums sits inside the mandible.
            poly(22,4,9,9,6,7,y-6,4,y-2,2,y-2,5,y-7,side=s)
            line(24,7,10,6,y-7,4,y-4,side=s)
            line(21,3,10,4,11,4,y-7,2,y-6,side=s)
            line(25,6,y-6,5,y-5,side=s)
            if j>7:
                poly(28,5,y-4,6,y-10,7,y-6,side=s)
                line(27,5,y-5,6,y-9,side=s)
                line(14,5,y-6,5,y-5,side=s)
        poly(23,-4,y-5,-2,y-7,2,y-7,4,y-5,2,y-3,-2,y-3)
        line(25,-3,y-5,-1,y-6,1,y-6)
    # Twin cheek shields, deeply inset sockets, and steep blade brows.
    for s in (-1,1):
        def p(col,*xy): poly(col,*xy,side=s)
        def l(col,*xy): line(col,*xy,side=s)
        p(1,0,-8,6,-11,11,-8,15,-5,17,1,12,6,8,8,4,6,0,7)
        p(4,-.4,-7,8,-9,12,-7,15,-2,14,2,9,6,5,5,0,6)
        p(6,-1,-8,4,-11,10,-8,15,-1,13,2,8,4,3,5,-.5,6)
        p(8,10,3,15,-1,13,3,9,5,7,5)
        p(10,12,2,15,-1,13,2,11,3)
        l(3,14,3,12,5,9,6)
        p(4,13,2,18,-1,16,2,12,5,8,6)
        l(9,13,3,17,0)
        l(12,14,2,16,1)
        p(3,8,6,14,4,11,7,7,8,6,7)
        l(7,8,6,12,5)
        p(0,1,-1,5,-4,12,-6,13,-3,11,0,9,2,5,3,3,2)
        p(21,3,0,11,-4,10,0,8,1,4,2)
        if i not in (11,12,26):
            iris=19 if i in (17,18,19,20,21,22) else 27
            p(iris,4,0,11,-4,10,-1,8,1,5,1)
            p(13 if 17<=i<=22 else 14,5,0,10,-3,8,0,6,1)
            l(24 if 17<=i<=22 else 28,5,1,8,1,10,-1)
            l(0,8,-2,7,1)
            dot(0,7,0,s)
            dot(14,9,-2,s)
        else:
            p(7,3,0,11,-4,10,-1,7,1,4,2)
            l(10,4,0,11,-4)
            l(1,3,1,7,0,11,-3)
        p(3,0,-1,4,-7,12,-10,17,-9,11,-6,5,-1,3,1)
        p(8,1,-2,5,-7,12,-10,17,-10,11,-6,4,-1,3,0)
        p(11,2,-3,6,-7.2,12,-9,8,-6,4,-2,3,-1)
        l(13,3,-3,5,-5,9,-7)
        l(12,9,-7,13,-9)
        l(14,5,-5,7,-6)
        l(5,3,1,6,-2,11,-5)
        l(4,9,3,7,4,4,4)
        l(10,10,2,8,3,6,3)
        # Dark triangular stripe sweeping back from the corner of the eye.
        l(1,12,-3,15,-4,18,-6)
        l(6,13,-1,16,-3,19,-4)
        l(10,14,-2,16,-3)
        l(4,9,5,14,3)
        l(8,9,5,11,4)
        # Upper gum, the foreshortened fang and a tiny second tooth.
        p(0,2,6,9,5,8,8,6,12,4,14,3,9)
        p(22,2,6,8,5,7,8,3,8)
        l(24,4,7,6,6,8,6)
        p(29,3.8,7,7,7,6,11,4,13)
        p(27,4,7,6,7,5,10,4,12)
        l(14,4,7,4,10)
        p(28,8,6,9,6,8,9)
        if j>4:
            p(22,0,8,3,7,4,9,1,10,0,9)
            l(23,1,8,3,8)
            l(25,2,8,3,8)
            dot(27,8,7,s)
    # Central forehead ridge and angular nose. The notch is split by a hard
    # citron glint. These planes deliberately stay asymmetrical under light.
    poly(4,-5,-9,-3,-12,0,-10,3,-12,5,-9,2,-4,0,2,-2,-4)
    poly(7,-4,-10,0,-14,4,-10,2,-5,0,0,-2,-5)
    poly(10,-3,-9,0,-13,1,-10,0,-5,-1,-4)
    line(12,-2,-10,0,-12,0,-8)
    poly(4,-4,-5,0,-3,4,-5,3,-2,0,2,-3,-2)
    poly(9,-3,-5,0,-4,3,-5,0,-1)
    poly(4,-2,-8,0,-10,2,-8,0,-5)
    poly(11,-1,-8,0,-10,1,-8,0,-6)
    dot(13,0,-9)
    line(12,-2,-5,0,-4,1,-4)
    poly(2,-5,2,-2,0,0,-1,3,0,6,3,7,5,3,8,-3,8,-7,5)
    poly(7,-5,2,-2,0,2,0,5,2,6,5,3,6,0,7,-4,6,-6,5)
    poly(9,-5,2,-1,0,2,0,5,2,3,4,2,5,-1,6,-4,4)
    poly(11,-3,2,-1,0,1,0,3,2,0,5)
    line(13,-2,2,0,1,1,2)
    line(12,-4,5,-2,6,0,6)
    line(5,1,5,2,5,4,4)
    for s in (-1,1):
        line(0,3,4,4,3,side=s)
        dot(4,3,5,s)
    if tongue:
        # Forked tongue: two successive loose turns give a whip-tip lag.
        th=tongue/f
        wave=sin((i-4.5)*1.58)
        root=max(y-5,9)
        end=root+th
        reach=th*.43*(1 if i>15 else -.65)
        pts=[(0,root),(reach*.25+wave*1.1,root+th*.31),
             (reach*.46+wave*2.7,root+th*.63),(reach,root+th*.91)]
        stroke=spline(pts,6)
        vertices=[pt(*p) for p in stroke]
        brush.line(vertices,0,width=5 if f>1.16 else 4,joint='curve')
        for s in (-1,1):
            a=reach+s*(3+th*.055)
            verts=[vertices[-3],pt(reach+s*2,end),pt(a,end+3.8+wave*s*1.2)]
            brush.line(verts,0,width=3)
            brush.line(verts,24,width=1)
        brush.line(vertices,23,width=3 if f>1.16 else 2,joint='curve')
        brush.line([(x-1,y) for x,y in vertices],25,width=1)
        brush.line(vertices[:6],26,width=1)
    glaze(canvas,plate)

def draw(i):
    frame=shell()
    x,y,f,j,t,p,n,k=pose(i)
    coils(frame,i,x,y,n,k)
    head(frame,i,x,y,f,j,t,p,n)
    return Image.fromarray(colors[np.asarray(frame)])

def main():
    sheet=Image.new('RGBA',(768,768))
    for i in range(36):
        cel=draw(i)
        left,top,right,bottom=cel.getbbox()
        assert min(left,top,128-right,128-bottom)>=2, (i,cel.getbbox())
        sheet.paste(cel,(128*(i%6),128*(i//6)))
    path=Path(__file__).resolve().parents[1]/'sprites'/'base-rate-basilisk.png'
    path.parent.mkdir(parents=True,exist_ok=True)
    sheet.save(path,optimize=True)

if __name__=='__main__':
    main()
