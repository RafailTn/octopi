"""Overfit Kraken • The Sunken Forge. Run with the project's Pixi Python.

Coordinates for one side of the crown are measured from the centre seam.
The arm studies below are anatomical centre lines with a radius at each
key. Each frame is inked and lit at native resolution on a transparent cel.
"""
from pathlib import Path
from math import sin, cos, pi, hypot
import numpy as np
from PIL import Image, ImageDraw

DEST = Path(__file__).resolve().parents[1] / 'sprites' / 'overfit-kraken.png'
# 0 is clear. 1–14 skin, 15–19 underside, 20–25 eyes, 26–33 seawater.
HEX = """
000000 110e24 280f2b 421333 62163b 861e42 a52343 c73248 e4464e
f45d58 ff7862 ff956f ffb991 ffe3bd fff7dc
702945 a84a54 db7666 ffa783 ffd9ac
a33126 f76b15 ffaa10 ffdb2a fffd86 fffff1
153057 1f5378 268aa4 43bacc 6de2de b8f8e6 f3fff1 925582
""".split()
C = [(0,0,0,0)] + [tuple(bytes.fromhex(c))+(255,) for c in HEX[1:]]
TAU = pi*2

def between(frame, keys):
    """Timing is in tenths of a second. Deliberately keep unequal keys."""
    for (a,v),(b,w) in zip(keys, keys[1:]):
        if a <= frame <= b:
            return v+(w-v)*(frame-a)/(b-a)
    return keys[-1][1]

def crown(d, x, y, f):
    # The mantle tapers into the bridge between the two brow ridges.
    for s in (-1,1):
        def xy(p):
            return [(x+int(s>0)+s*u,y+v) for u,v in zip(p[0::2],p[1::2])]
        def p(col,*a):
            d.polygon(xy(a),fill=col)
        def l(col,*a):
            d.line(xy(a),fill=col)
        def dot(col,*a):
            d.point(xy(a),fill=col)
        lit = s < 0
        hot = int(lit)
        # Barbed fins at the mantle's edge
        p(1,0,0,3,1,7,5,11,6,13,3,15,4,19,10,26,8,26,13,25,17,28,21,30,29,30,34,28,40,
          31,38,31,43,29,49,25,53,19,57,16,61,11,63,0,61)
        p(3,10,9,13,4,16,7,18,14,24,10,24,17,27,24,29,29,28,35,25,41,20,45,17,52,10,54)
        p(6,12,10,13,5,15,7,16,11,20,12,24,10,23,17,25,22,22,24,14,23)
        l(8+hot,12,9,13,5,16,10)
        p(8+hot,20,13,24,10,22,16)
        l(11+hot,21,12,24,10,23,12)
        dot(12,13,6,14,7)
        p(4,8,13,14,9,21,14,25,19,28,25,29,32,28,37,23,43,19,46,15,51,7,50)
        p(5,19,17,24,20,27,26,26,34,23,38,17,41,21,33)
        p(6+hot,21,17,25,22,26,28,24,34,20,37,22,31,22,24)
        l(10 if lit else 33,24,18,27,24,28,28)
        l(33,28,33,27,37,24,40)
        l(4,19,20,22,25,22,30,17,38)
        # Paired shutters around the central lance
        p(3,0,3,7,5,12,8,18,13,22,20,23,29,20,35,16,40,9,44,0,50)
        p(6,3,5,8,6,16,12,20,18,21,24,21,29,18,35,13,38,9,42,4,36)
        p(7+hot,6,7,11,9,17,14,20,21,19,29,16,33,12,35,9,29,6,22)
        p(8+hot,8,9,15,13,18,18,19,23,17,28,13,31,9,23)
        p(9+hot,10,11,15,14,17,18,17,23,15,26,14,21)
        p(6,6,11,12,16,15,22,15,28,18,30,17,32,12,30,8,23)
        l(10+hot,13,13,16,16,17,19)
        l(9,17,30,17,32,15,34)
        l(8,19,34,17,37,14,39)
        dot(11+hot,15,15,18,21,18,22,17,24,20,28)
        dot(7,20,24,19,26,17,27,22,33,24,30)
        # The central spearhead rises in three overlapping scales.
        p(4,0,0,5,4,10,10,13,17,14,25,12,29,13,35,10,42,5,49,0,55)
        p(7,0,1,3,3,7,7,11,14,12,20,12,27,9,33,0,28)
        p(8+hot,0,1,5,6,9,12,10,18,6,14,0,11)
        p(10,0,2,2,4,5,9,0,6)
        l(11+hot,0,3,2,5)
        l(6,0,8,5,11,8,14)
        p(8,0,10,5,13,10,18,11,23,11,27,8,25,4,22,0,21)
        p(9+hot,0,11,6,15,9,19,9,24,4,21,0,20)
        p(10+hot,0,12,4,15,7,20,4,18,0,17)
        if lit:
            p(12,1,13,5,16,5,18,2,16,0,15)
            l(13,2,14,4,15)
            dot(14,5,17,8,21,17,18,16,17)
        l(5,0,21,4,23,10,28,12,31)
        p(7,0,22,5,25,10,30,11,36,7,42,0,50)
        p(8+hot,0,23,5,27,9,31,9,35,5,40,0,43)
        p(10,0,24,5,28,7,32,4,30,0,29)
        l(11+hot,0,25,3,27)
        l(7,0,31,4,33,7,37)
        p(9,0,32,4,35,6,38,3,44,0,48)
        p(10+hot,0,33,3,36,3,39,0,43)
        l(12,0,35,1,37)
        dot(11,7,31,5,39,2,45)
        # Pearl-like markings catch the light in sequence as the mantle lifts.
        for j,(u,v) in enumerate([(6,37),(8,34),(11,30),(15,27),(18,23),(20,19)]):
            z=f-10-j
            tint=([9,11,13,14,12,10,8][z] if 0<=z<=6 else 8)
            dot(tint,u,v,u+1,v+1)
            dot(min(14,tint+1),u+1,v)
            dot(6,u,v+1)
            if z in (2,3) and j in (1,4):
                l(12,u-1,v,u+2,v)
                l(13,u+1,v-1,u+1,v+1)
                dot(25,u+1,v)
        # Shell spurs flank the eyes.
        p(2,15,47,19,41,24,38,28,39,30,39,30,43,26,50,21,53,15,54)
        p(5,17,47,24,42,30,39,28,44,25,48,20,51,17,51)
        p(7,21,46,26,42,29,40,27,45,23,47)
        l(10+hot,23,44,29,40)
        l(33,29,44,26,48,24,49)
        # Cheek plates, deep sockets and lower lid.
        p(2,0,52,6,45,11,42,17,41,23,45,22,50,18,56,17,60,12,63,6,65,0,63)
        p(4,0,57,10,51,22,48,19,54,18,58,14,61,9,63,6,64,0,63)
        p(1,0,56,5,49,15,47,21,48,17,53,16,57,13,60,8,62,3,61,0,59)
        l(7,17,56,15,60,12,62,8,63)
        l(9,15,60,13,61)
        l(5,19,54,18,59,16,60)
        # Upper lid controls the gaze, including a fast blink before winding up.
        eye = {5:2,6:6,7:3,11:1,12:2,13:2,14:3,15:3,16:4,17:3,18:1,23:1,24:1}.get(f,0)
        glare=18<=f<=22
        p(20,3,59,6,55,14,50,15,55,13,59,10,60,6,60)
        p(21,4,59,8,54,13,51,14,55,12,58,9,60,6,60)
        p(22,5,58,8,55,13,52,13,56,10,59,6,59)
        p(23,6,58,9,54,12,53,12,56,9,59,6,59)
        p(24,7,58,9,55,11,54,11,57,9,58)
        if glare:
            p(25,4,59,9,54,14,51,13,56,10,59)
            l(23,14,53,21,52,24,51)
            l(25,12,54,18,53)
            dot(24,25,51,28,50)
        else:
            l(25,10,55,8,57)
            dot(25,12,54,7,58)
        if eye:
            p(1,2,57,14,48,17,49,14,50+eye,11,53+eye,6,57+eye//2,2,60)
            if eye==6:
                p(3,2,58,10,54,16,52,14,58,11,61,5,61)
                l(1,4,60,11,58,15,55)
        # Pronounced overhanging ridges. The lower edge follows the blink.
        b = eye//2
        p(3,0,50,6,42,12,38,17,39,23,44,22,48,14,50+b,6,57+b,2,60,0,58)
        p(6,0,51,5,45,12,40,16,40,21,44,22,46,15,47+b,9,52+b,4,57+b,1,58)
        p(8,1,51,7,45,12,41,16,41,21,45,15,46+b,9,51+b,4,56+b,1,57)
        p(9+hot,2,51,8,45,12,42,16,42,19,45,14,46+b,9,50+b,4,55+b)
        p(11,5,50,10,45,13,43,16,43,17,45,13,45+b,9,49+b,5,53+b)
        l(12+hot,8,49,12,45,15,44)
        dot(13+hot,10,47,11,46,16,44,7,50,5,54)
        l(7,1,48,4,44,8,41)
        dot(9,2,48,6,44,7,43,9,41)
        # Muscle fan over the arm roots
        p(4,0,60,4,62,7,64,5,69,0,73)
        p(6,0,61,4,64,5,67,0,71)
        p(8,0,62,2,63,3,67,0,69)
        l(9,1,64,1,66)
        l(5,0,68,0,72)
        l(7,12,63,15,62,18,59)
        l(8,14,64,17,62,19,59)
        dot(10,16,63,18,61)
        l(4,0,59,1,61,3,62)


# Five arm pairs. The four main keys are rest, raised, sweep and impact.
# Mirror the anatomical keys for the other side, then give it a later cue.
ARMS = [
    [
        [(46,64,7),(30,62,7),(20,57,6),(18,48,5),(26,41,4),(30,34,3.3),(26,28,2.7),(19,29,2.2),(17,34,1.3),(20,37,.7)],
        [(44,58,7),(28,54,7),(23,45,6),(24,33,5),(27,20,4),(24,13,3.4),(17,11,2.6),(12,15,2),(14,20,1.5),(18,20,.7)],
        [(46,65,7),(29,63,7),(19,56,6),(16,44,5),(18,33,4),(14,29,3.4),(9,31,2.6),(7,37,2),(9,41,1.5),(12,40,.7)],
        [(43,72,7),(29,75,7),(19,74,6),(12,67,5),(11,58,4),(16,51,3.4),(22,49,2.6),(26,52,2),(26,57,1.5),(22,58,.7)]
    ],[
        [(49,70,8),(33,77,7.8),(21,74,7),(13,72,5.6),(8,76,4.7),(7,84,3.7),(11,91,2.9),(18,91,2.1),(20,86,1.4),(17,84,.7)],
        [(50,64,8),(38,70,7.7),(29,71,7),(20,64,5.6),(14,61,4.7),(10,63,3.7),(8,70,2.9),(11,75,2.1),(15,76,1.4),(18,73,.7)],
        [(53,69,8),(40,74,7.7),(27,74,7),(18,69,5.6),(13,65,4.7),(8,66,3.7),(6,71,2.9),(9,77,2.1),(15,78,1.4),(16,74,.7)],
        [(47,76,8),(34,80,7.7),(22,83,7),(14,88,5.6),(10,96,4.7),(13,102,3.7),(20,104,2.9),(27,101,2.1),(28,96,1.4),(25,94,.7)]
    ],[
        [(50,66,8.5),(36,68,8.5),(28,65,7.5),(21,58,6.6),(14,55,5.1),(8,58,4.1),(7,64,3.1),(11,68,2.4),(16,67,1.5),(17,64,.7)],
        [(46,62,8.5),(33,59,9),(22,50,8),(14,39,7.8),(11,27,6.9),(14,18,6),(23,14,4.5),(30,18,3.4),(29,24,2.2),(25,25,.9)],
        [(47,67,8.5),(35,68,9),(23,63,9),(14,54,8.3),(11,44,7),(13,33,6),(21,27,4.5),(28,29,3.3),(31,34,2),(28,38,.9)],
        [(45,77,8.5),(30,82,9),(19,90,8.5),(16,101,8),(20,108,7),(29,112,6),(39,112,4.5),(46,111,3.3),(51,113,2),(53,116,.9)]
    ],[
        [(54,68,8.5),(44,76,8.9),(30,82,8.5),(22,91,7.4),(21,102,6.3),(17,110,5.1),(11,113,3.9),(6,110,2.7),(6,105,1.9),(9,103,.8)],
        [(54,65,8.5),(41,72,8.9),(26,78,8.5),(19,86,7.4),(20,95,6.3),(28,102,5.1),(36,102,3.9),(39,97,2.7),(37,93,1.9),(33,93,.8)],
        [(52,68,8.5),(40,76,8.9),(29,83,8.5),(24,93,7.4),(27,102,6.3),(34,107,5.1),(42,105,3.9),(45,100,2.7),(43,96,1.9),(39,96,.8)],
        [(54,78,8.5),(43,86,8.9),(37,93,8.5),(39,101,7.4),(47,107,6.3),(52,111,5.1),(51,117,3.9),(45,120,2.7),(39,118,1.9),(39,114,.8)]
    ],[
        [(61,70,8.5),(55,80,8.6),(44,87,8.3),(39,95,7.5),(43,103,6.8),(49,109,5.4),(47,116,4.4),(39,119,3.2),(32,116,2.1),(31,111,1.3),(34,109,.7)],
        [(60,62,8.5),(54,73,8.6),(46,80,8.3),(45,88,7.5),(51,96,6.8),(53,104,5.4),(48,111,4.4),(40,113,3.2),(34,111,2.1),(32,107,1.3),(34,105,.7)],
        [(60,68,8.5),(56,77,8.6),(49,84,8.3),(48,92,7.5),(52,99,6.8),(52,106,5.4),(46,113,4.4),(37,115,3.2),(31,112,2.1),(31,108,1.3),(35,107,.7)],
        [(61,79,8.5),(55,89,8.6),(46,94,8.3),(36,95,7.5),(28,91,6.8),(25,84,5.4),(30,78,4.4),(37,78,3.2),(40,83,2.1),(37,87,1.3),(33,86,.7)]
    ]
]
# One low coil sits behind the larger pair. The two sides of the mantle
# often hide its base. The last two pairs are always in front of the face.
def arm_keys(i,s,f,bob):
    k=f-(.85 if s>0 else 0)-[1.8,1,0,1.1,2.1][i]
    rise=between(k,[(-5,0),(7,0),(9,.06),(11,.28),(13,.7),(15,1),(16,1),(17,0),(40,0)])
    whip=between(k,[(-5,0),(16,0),(17,1),(18,.45),(19,0),(40,0)])
    fall=between(k,[(-5,0),(17,0),(18,.55),(19,1),(20,1),(21,.99),(23,.9),(26,.6),(29,.24),(33,0),(40,0)])
    base,up,mid,down=map(np.array,ARMS[i])
    pose=base*(1-rise-whip-fall)+up*rise+mid*whip+down*fall
    # Delayed twist, decaying towards roots. Offset the rhythm of each pair.
    for j in range(len(pose)):
        u=j/(len(pose)-1)
        w=f*TAU/36*2 - u*2.7 + i*1.35 + (1.45 if s>0 else 0)
        wave=1-.83*fall-.25*rise
        pose[j,0]+=wave*u*(2.4*sin(w)+1.2*sin(w/2+i))
        pose[j,1]+=wave*u*(3.25*cos(w)+1.8*sin(w/2+i))
        pose[j,1]+=(bob-9)*(1-u)**1.5*(1-rise-whip-fall)
    # At a reversal, specify the curl between the extremes. In particular
    # the rising tip goes *round* the wrist, unfurling on the downswing.
    def arc(weight,points,source,goal):
        if 0 < weight < 1:
            n=len(points)
            linear=(source[-n:,:2]+goal[-n:,:2])/2
            pose[-n:,:2]+=(np.array(points)-linear)*(1-abs(weight*2-1))
    if i==0:
        arc(fall,[(16,47),(21,38),(27,37),(31,40),(30,45),(26,45)],base,down)
    if i==2:
        arc(rise,[(19,48),(10,40),(10,33),(15,29),(21,31),(23,36),(21,40),(18,39)],base,up)
        if whip:
            arc(fall,[(21,76),(13,82),(9,89),(10,98),(14,104),(23,108),(33,109),(39,107)],mid,down)
        else:
            arc(fall,[(26,75),(16,78),(10,85),(11,94),(17,98),(25,96),(28,91),(26,89)],base,down)
    if i==3:
        arc(rise,[(19,97),(19,106),(24,112),(30,112),(33,107),(31,104)],base,up)
    if i==4:
        arc(fall,[(39,88),(32,95),(33,104),(42,109),(50,106),(52,99),(49,95),(44,96),(44,100)],base,down)
        pose[:,1]-=np.linspace(0,3,len(pose))
    # Clear room for the ink at both outward extrema.
    pose[:,0]=np.maximum(pose[:,0],pose[:,2]+4)
    pose[:,1]=np.minimum(pose[:,1],122-pose[:,2])
    return pose

def curve(nodes):
    # Piecewise cubic spline through every arm joint.
    n=np.concatenate(([2*nodes[0]-nodes[1]],nodes,[2*nodes[-1]-nodes[-2]]))
    a,b,c,d=n[:-3],n[1:-2],n[2:-1],n[3:]
    t=np.arange(32)[None,:,None]/32
    vals=b[:,None]+.5*t*((c-a)[:,None]+t*((2*a-5*b+4*c-d)[:,None]+t*(-a+3*b-3*c+d)[:,None]))
    return np.vstack((vals.reshape((-1,3)),nodes[-1]))

def arm(i,nodes,s,frame):
    """Sweep a lit skin and an exposed, foreshortened sucker row along the limb."""
    crv=curve(nodes)
    # Work in the left-hand coordinate space for both sides.
    z=np.zeros((128,128),np.uint8)
    dist=np.full((128,128),128.)
    owner=np.zeros((128,128),int)
    for k,(x,y,r) in enumerate(crv):
        a,b=max(0,int(x-r-2)),max(0,int(y-r-2))
        u,v=min(128,int(x+r+3)),min(128,int(y+r+3))
        diff=np.hypot(np.arange(b,v)[:,None]-y,np.arange(a,u)-x)-r
        block=dist[b:v,a:u]
        owner[b:v,a:u][diff<block]=k
        np.minimum(block,diff,out=block)
    z[dist<1.10]=1
    yy,xx=np.where(dist<=0)
    k=owner[yy,xx]
    arc=np.r_[0,np.cumsum(np.hypot(*np.diff(crv[:,:2],axis=0).T))]
    cx,cy,r=crv[k].T
    dx,dy=np.gradient(crv[:,:2],axis=0)[k].T
    mag=np.hypot(dx,dy)
    # Normal oriented toward the dorsal stripe.
    nx,ny=-dy/mag,dx/mag
    h=np.clip(((xx-cx)*nx+(yy-cy)*ny)/r,-1,1)
    t=k/(len(crv)-1)
    ex=np.sqrt(1-h*h)
    ang=(-ny*.76+nx*s*.34)
    # Darken the distant coils and surfaces below the brow.
    power=[-2.8,-3.8,.15,.15,.4][i] - np.clip((15-arc[k])/5,0,3.3)
    power+=.3*np.sin(t*14+i)+.12*np.cos(t*25)
    b=.58*ex+.32*ang*h+.13*ang
    tone=np.clip(np.floor(3.35+7.7*b+power),2,11)
    # A quiet cabernet rim on the lower side and a broken wet highlight.
    tone=np.where((h>.88)&(tone<5),5,tone)
    shine=.30+.21*ang+.10*np.sin(21*t)
    lit=(np.abs(h-shine)<.14)&(t>.13)&(t<.84)&(ang>-.44)
    tone+=lit*(1+((np.sin(t*21+i)>.2)&(tone>8)).astype(int))
    wet=(np.abs(h-shine)<.092)&(np.sin(t*29+i)>.4)&(t>.19)&(t<.67)
    tone+=wet*(1+(tone>8).astype(int))
    tone-=np.where((h<-.14)&(t>.52),1,0)
    tone=np.clip(tone,2,13)
    # A turning arm shows less of its underside near the tip.
    edge=-.44-.14*np.cos(5*t+i*.45)-.19*np.sin(7*t+i)
    edge=np.clip(edge,-.8,-.12)
    edge-=np.maximum(0,(t-.73)*1.8)
    blush=(h<edge)
    underside=np.clip(np.floor(14.8+3.1*ex+power*.82-.55*ang*h),4,19).astype(int)
    underside=np.where(underside<15,4,underside)
    tone=np.where(blush,underside,tone)
    z[yy,xx]=tone
    # Pairs of damp highlights follow the lit length of the two leading arms.
    if i in (2,3,4):
        for station,width,pigment in [(.245,5,11),(.276,2,12),(.314,1,11),(.41,5,12),(.56,2,10)]:
            j=round(station*(len(crv)-1))
            for q in range(j,j+width):
                x,y,r=crv[q]
                dx,dy=crv[q+1,:2]-crv[q-1,:2]
                m=hypot(dx,dy)
                a,b=round(x-.51*r*dy/m),round(y+.51*r*dx/m)
                if z[b,a]>=7:z[b,a]=pigment-(i==2)
    # Ring-shaped cups. Small ones are clusters of three to five pixels.
    # Place by anatomical station so that they don't slide during the strike.
    for j,station in enumerate([.174,.265,.358,.454,.552,.646,.732,.807]):
        at=round((len(crv)-1)*station)
        x,y,rad=crv[at]
        dx,dy=crv[at+1,:2]-crv[at-1,:2]
        length=hypot(dx,dy)
        dx,dy=dx/length,dy/length
        x,y=x+dy*rad*.70,y-dx*rad*.70
        a,b=round(x),round(y)
        rx,ry=rad*.355,rad*.30
        if rad<2.35: continue
        if station<.22 and i==4 and frame in range(18,27):continue
        far=i<2
        for v in range(max(0,b-4),min(128,b+5)):
            for u in range(max(0,a-4),min(128,a+5)):
                h=((u-x)*dx+(v-y)*dy)/rx
                m=(-(u-x)*dy+(v-y)*dx)/ry
                q=h*h+m*m
                if q>1.75: continue
                if q>1.13: col=4 if far else 15
                elif q>.30: col=(17 if far else (19 if m>-.15 else 18))
                else: col=(4 if far else (15 if m>.08 else 16))
                if q<1.13 and q>.23 and (v-y)<-.45:col=17 if far else 14
                if rx<1.2 and q<1:col=16 if far else 19
                if q>1.13 and z[v,u]==0:col=1
                z[v,u]=col
    return z if s<0 else z[:,::-1]

def underskirt(f,y):
    # Scallops of the dark web behind the two foreground arms.
    g=Image.new("L",(128,128))
    d=ImageDraw.Draw(g)
    for s in (-1,1):
        def p(col,*a):
            d.polygon([(63+int(s>0)+s*u,y+v) for u,v in zip(a[::2],a[1::2])],fill=col)
        p(1,0,45,19,44,28,61,23,73,16,85,11,89,6,83,0,82)
        p(3,0,55,18,55,28,61,22,72,17,76,12,83,9,83,0,79)
        p(2,0,65,21,68,16,77,12,83,9,83,4,79,0,80)
        p(4,1,71,16,71,13,75,9,75,6,77)
        p(5,0,72,6,73,0,75)
        # Recessed tendrils, with the wave travelling down the fringe.
        r=TAU*f/36
        a=round(4*sin(2*r+s*1.6))
        b=round(3*cos(2*r+s*1.6))
        p(1,4,71,13,73,12+a,81,6+a,88,5+b,93,7+b,98,
          3+b,96,1+b,91,2+a,86,6+a,80)
        p(3,6,74,12,74,10+a,81,5+a,88,3+b,92,5+b,96,
          2+b,93,2+b,90,4+a,85,7+a,80)
        p(4,11,76,10+a,81,5+a,87,7+a,82)
    return np.array(g)

def brine(d,f):
    """Two offset impacts, then gravity brings the free beads back down."""
    for side in (-1,1):
        t=f-19-int(side>0)
        if not -2<=t<11: continue
        def xy(p):
            return [(u if side<0 else 127-u,v) for u,v in zip(p[0::2],p[1::2])]
        def p(col,*a):
            d.polygon(xy(a),fill=col)
        def l(col,*a):
            d.line(xy(a),fill=col)
        def dot(col,*a):
            d.point(xy(a),fill=col)
        if t==-2:
            l(11,7,33,6,36,6,42)
            l(8,5,39,5,50)
            dot(10,8,31,5,52)
        if t==-1:
            # One-frame broken sweep at the outside of the winding arm.
            p(8,10,57,6,73,4,91,5,99,7,102,7,85)
            l(11,10,57,8,67,6,77,6,86)
            l(13,5,79,5,86)
            dot(12,10,54,7,64,5,90)
        if t==0:
            p(29,6,111,12,114,15,113,22,116,43,117,54,115,49,120,31,122,15,120)
            p(31,7,112,23,117,40,118,52,116,46,119,24,120,16,118)
            l(32,12,114,24,117,36,117)
            l(30,10,118,27,122,40,122)
            l(28,45,121,52,120)
            dot(32,5,110,14,112,18,114,41,116,46,116,55,115)
        if t==1:
            p(27,4,98,9,101,14,109,14,103,20,114,25,113,34,118,43,116,53,107,51,114,57,111,54,118,44,121,27,123,14,119,9,114)
            p(29,4,98,9,102,15,112,14,104,20,114,25,113,33,118,43,116,53,107,50,115,57,111,51,118,38,120,26,121,13,117)
            p(31,4,98,9,102,12,110,9,106,7,104)
            p(31,14,104,21,114,25,113,32,118,23,116,19,116)
            p(31,40,117,47,113,53,107,49,114)
            l(32,15,107,20,114,23,114)
            l(31,11,114,17,118,24,119)
            l(30,31,123,40,122,47,121)
            l(30,50,116,56,112)
            dot(32,6,98,7,100,10,100,14,101,25,110,52,106,57,110,44,114)
        if t==2:
            p(28,5,101,9,106,16,114,23,118,34,120,43,118,49,117,59,109,56,116,47,120,34,122,24,121,14,118,8,111)
            p(30,5,101,10,107,14,115,10,111)
            p(31,15,109,18,113,23,116,30,118,25,118,20,116)
            p(30,46,117,50,115,54,110,54,114)
            l(31,8,109,12,114,18,118)
            l(31,40,120,50,118,57,114)
            l(30,20,121,32,122,39,122)
            dot(32,7,99,11,104,14,108,21,113,27,117,36,119,54,108,58,111)
        if 3<=t<=8:
            j=t-3
            # Broken, outward travelling wavelets.
            l(29 if j<3 else 28,6+j,116+j,15+j,119+j//2,23+j,120+j//2)
            l(30 if j<2 else 28,17+j,121,33-j,122)
            l(29,40+j,121,49+j,120,54+j,118)
            if t<=5:
                l(31,12+j,116,19+j,118)
                l(31,50,117,55+j,114)
                l(28,32,120,38,120)
                dot(30,6,112+j,8,113+j,27,120,29,121,57,116,59,115)
        # Each droplet has its own release point, velocity and lifetime.
        for j,(x0,y0,u,v,life,sz) in enumerate([
              (12,112,-.85,10,8,1),(24,114,-1.7,7,6,2),(15,111,.1,9,7,1),
              (17,113,-1.2,6,5,1),(48,114,1.3,9,8,2),(50,115,1.7,6,6,1),
              (35,114,.25,6,5,1),(42,113,-.4,8,7,1),(31,115,-.6,4,4,1)]):
            age=t-j%2
            if not 0<age<=life: continue
            x=round(x0+u*age)
            y=round(y0-v*age+age*age*(v+.3)/life)
            if sz==2 and age<life-1:
                p(28,x-1,y,x,y-2,x+1,y,x+1,y+1,x,y+2,x-1,y+1)
                l(31,x,y-1,x,y)
                dot(29,x+1,y, x,y+1)
            else:
                dot(30,x,y)
                if age<life-2: dot(32,x,y-1)
                if age==1: dot(29,x,y+1,x,y+2)


def render(f):
    y=round(between(f,[(0,10),(3,8),(5,8),(9,12),(11,12),(14,6),(15,5),(16,5),(17,7),(18,13),(19,19),(20,20),(21,18),(22,16),(24,14),(27,9),(29,8),(32,10),(34,11),(36,10)]))
    out=np.zeros((128,128),np.uint8)
    def paste(pixels):
        mask=pixels>0
        out[mask]=pixels[mask]
    paste(underskirt(f,y))
    for i in [0,1,3,2,4]:
        for s in [-1,1]:
            paste(arm(i,arm_keys(i,s,f,y),s,f))
    layer=Image.new('L',(128,128))
    crown(ImageDraw.Draw(layer),63,y,f)
    brine(ImageDraw.Draw(layer),f)
    paste(np.array(layer))
    return Image.fromarray(np.array(C,dtype='uint8')[out])

if __name__=='__main__':
    sheet=Image.new('RGBA',(768,768))
    for f in range(36):
        cel=render(f)
        sheet.paste(cel,(f%6*128,f//6*128))
    DEST.parent.mkdir(parents=True,exist_ok=True)
    sheet.save(DEST,optimize=True)
