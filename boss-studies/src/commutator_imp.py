"""Commutator Imp · sleight of hand, 36 cels at ten drawings per second.

Run with Python, Pillow and NumPy. Drawing lives in local pixel coordinates.
The atlas is generated solely from this file, without any source bitmaps.
"""
from pathlib import Path
from math import sin, cos, pi, tau
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parents[1] / 'sprites' / 'commutator-imp.png'
# Pigments are shared across materials, e.g. pale ice for the reflected
# light on the horns and the narrowest glints on the gold filigree.
RAMPS = {
    'i': '110e24 211329 351939',
    'p': '512044 7d305d ae4986 de6ba9 f694bd ffbed6 ffe3e3',
    'h': '371633 582044 77315b a14b74 ca6c92 f29eb8',
    'v': '21153e 341d59 4e287b 7134a0 9750c6 c179eb e4a7ff fbd2ff',
    'g': '5e233a 933c28 c76425 f09a29 ffce48 fff489 fffbd3',
    'b': '112657 1a418a 2465c1 3095eb 4acbff 81efff bcffff f6ffff',
    'a': '8a242d e54b1e ff8117',
}
COLORS={r+str(i):tuple(bytes.fromhex(c))+(255,) for r,ramp in RAMPS.items() for i,c in enumerate(ramp.split())}
INK = 'i0'
def pairs(coords): return list(zip(coords[::2],coords[1::2]))
def arc(nodes,n=16):
    """Cubic chain with a radius per control point."""
    start = np.array(nodes[0])
    rows = [start]
    for i in range(1,len(nodes),3):
        a,b,end = (np.array(node) for node in nodes[i:i+3])
        for j in range(1,n+1):
            t=j/n
            rows.append((1-t)**3*start + 3*(1-t)**2*t*a + 3*(1-t)*t*t*b + t**3*end)
        start=end
    return np.array(rows)

class Pen:
    def __init__(self,img,x=0,y=0,s=1):
        self.img,self.x,self.y,self.s=img,x,y,s
        self.d=ImageDraw.Draw(img)
    def at(self,x,y,s=1):
        return Pen(self.img,self.x+self.s*x,self.y+y,s*self.s)
    def xy(self,x,y):
        return (round(self.x+self.s*x),round(self.y+y))
    def poly(self,c,*coords):
        self.d.polygon([self.xy(x,y) for x,y in pairs(coords)], fill=COLORS[c])
    def line(self,c,*coords):
        self.d.line([self.xy(x,y) for x,y in pairs(coords)],fill=COLORS[c])
    def dot(self,c,*coords):
        self.d.point([self.xy(x,y) for x,y in pairs(coords)],fill=COLORS[c])
    def tube(self,nodes,ramp='p',rim=INK,rib=0,cuff=None):
        """Discrete bands under one high left light, along tapered curves."""
        path=arc(nodes)
        path[:,0]=self.x + self.s*path[:,0]
        path[:,1]+=self.y
        x0,y0=np.floor(np.min(path[:,:2]-path[:,2:],axis=0)-2).astype(int)
        x1,y1=np.ceil(np.max(path[:,:2]+path[:,2:],axis=0)+3).astype(int)
        Y,X=np.mgrid[y0:y1,x0:x1]
        dist=np.full(X.shape,1e4)
        along=np.zeros_like(dist)
        vx=np.zeros_like(dist)
        vy=np.zeros_like(dist)
        run=0
        for (x,y,w),(u,v,z) in zip(path,path[1:]):
            a,b=u-x,v-y
            norm=a*a+b*b
            if norm<.0001:continue
            t=np.clip(((X-x)*a+(Y-y)*b)/norm,0,1)
            r=np.maximum(.4,w+(z-w)*t)
            dx,dy=(X-x-a*t)/r,(Y-y-b*t)/r
            cur=dx*dx+dy*dy
            pick=cur<dist
            dist[pick]=cur[pick]
            along[pick]=run+(norm**.5)*t[pick]
            vx[pick]=dx[pick];vy[pick]=dy[pick]
            run+=norm**.5
        solid=dist<=1
        height=np.sqrt(np.clip(1-dist,0,1))
        value=height*.64-vy*.60-vx*.22
        if rib:
            band=(along-1.6*height)%rib
            value+=np.where(band<1,-.28,np.where(band<1.8,.12,0))
        choices=ramp.split() if len(ramp)>1 else [ramp+str(k) for k in range(len(RAMPS[ramp].split()))]
        lut=np.array([COLORS[c] for c in choices],dtype=np.uint8)
        shade=np.digitize(value,np.linspace(-.19,.88,len(choices)-1))
        rgba=lut[shade]
        if cuff:
            # Follow the same centreline as the moving limb so the bands
            # never slide off the contour, even on the throw or catch.
            position,width=cuff
            length=np.hypot(*np.diff(path[:,:2],axis=0).T)
            center=length[:round(16*position)].sum()
            offset=along-center+.8*height
            metal=np.array([COLORS['g'+str(i)] for i in range(7)],dtype=np.uint8)
            luma=(height*.7-vy*.55-vx*.15)
            index=np.digitize(luma,[-.5,-.05,.2,.4,.6,.77,.91])-1
            index=np.clip(index+np.where(abs(offset)>.57*width,0,-1),0,6)
            if width>2.3:
                index=np.clip(index-np.where(abs(offset-.5)<.65,2,0),0,6)
            hit=abs(offset)<=width
            rgba[hit]=metal[index[hit]]
        rgba[~solid]=0
        if rim:
            edge=Image.fromarray(np.uint8(solid)*255).filter(ImageFilter.MaxFilter(3))
            self.img.paste(COLORS[rim],(x0,y0,x1,y1),edge)
        self.img.alpha_composite(Image.fromarray(rgba),(int(x0),int(y0)))

def horns(p):
    for s in (-1,1):
        d=p.at(0 if s==1 else -1,1,s)
        d.tube([(9,40,5.6),(14,37,5.9),(22,34,4.7),(18,28,4.4),
                (15,23,4.4),(7,21,3.8),(10,14,3.4),
                (13,6,3),(22,5,2.7),(26,11,2.3),
                (31,19,1.8),(20,23,1.2),(20,16,.48)],'h0 h1 h1 h2 h3 h4 h5',rib=5.8)
        d.line('v5',12,12,15,9,20,8)
        d.line('p6',15,9,18,8)
        d.line('v4',13,24,16,27)
        d.line('p5',17,28,18,30)
        d.dot('p6',18,29,25,11)
        d.line('v3',20,32,19,35,17,36)
        d.line('h4',15,30,17,29)
        d.line('h4',10,16,11,19)
        d.line('p5',13,11,14,10)
        d.dot('p5',21,9,23,10,26,13,22,18)
        # Chased gold cuff at the root of each horn
        d.poly('i1',10,33,13,32,17,34,18,38,14,41,12,37)
        d.line('g2',11,33,14,34,16,36,16,39)
        d.line('g5',12,33,14,34)
        d.line('g3',11,35,13,36,14,38,14,40)
        d.dot('g6',13,36)

def face(p,blink=0,grin=0,gaze=0,ears=0):
    horns(p)
    for s in (-1,1):
        a=p.at(0 if s==1 else -1,0,s)
        # Long ears opening on the rake of the brows.
        tip=39+ears
        a.poly('i0',10,46,16,42,23,tip,30,tip-1,26,tip+3,22,51,17,55,12,56)
        a.poly('p2',12,47,17,43,23,tip+1,28,tip,24,tip+4,21,50,17,54,13,55)
        a.poly('p5',13,46,17,43,23,tip+1,28,tip,23,tip+3,16,47)
        a.poly('h0',13,48,18,45,24,tip+3,21,tip+7,18,52,14,53)
        a.poly('p1',14,51,19,47,22,tip+4,18,51,15,53)
        a.line('p4',15,53,18,52,21,48)
        a.line('p6',20,tip+3,24,tip+1)
        a.line('v5',15,44,19,42)
        a.line('g1',17,54,17,56,19,57,20,56,20,53)
        a.line('g4',17,54,17,56,19,56,20,55)
        a.dot('g6',17,54)
    # Skull & jaw. The high temples tuck under the flaring flame crest.
    jaw=65+grin
    p.poly(INK,-15,43,-9,34,-1,30,8,34,14,43,13,51,14,56,7,61,3,jaw,-4,jaw,-8,61,-15,56,-14,51)
    p.poly('p0',-14,43,-8,35,0,32,7,35,13,43,12,52,13,55,5,61,2,jaw-1,-3,jaw-1,-6,61,-14,55,-13,52)
    p.poly('p2',-13,44,-7,34,0,32,8,35,12,43,10,53,12,55,5,60,2,jaw-2,-3,jaw-2,-6,60,-13,55,-11,52)
    for s in (-1,1):
        a=p.at(0 if s==1 else -1,0,s)
        a.poly('v4',0,33,6,34,11,40,13,44,6,47,0,54)
        a.poly('p4',0,38,5,37,9,42,3,47,0,53)
        a.poly('i2',0,51,7,44,14,43,12,51,8,55,2,55)
        a.poly('i0',1,52,8,45,13,45,11,52,7,55,3,55)
        a.poly('p4',12,51,12,55,7,59,1,61,0,54,4,56,8,55)
        a.poly('p5',12,53,11,55,7,57,1,58,0,55,5,56,9,55)
        a.line('p6',8,56,10,55,11,53)
        a.line('p3',11,57,7,60)
        # Flames under the brow, two-frame squint/blink.
        lid=blink
        if lid<5:
            a.poly('a0',2,52,9,45+lid,11,46+lid,10,51,7,54,4,54)
            a.poly('a1',3,52,9,46+lid,10,46+lid,10,50,7,53,4,53)
            a.poly('g3',4,52,9,47+lid,9,50,7,53,5,53)
            a.poly('g4',5,52,8,48+lid,9,49+lid//2,8,51,6,52)
            if lid<3:
                a.line('g5',6+s*gaze,51,8+s*gaze,49+lid)
                a.dot('g6',7+s*gaze,50+lid//2)
        else:
            a.line('p2',3,53,8,52,10,50)
        # Bladelike brow ridge.
        a.poly('p1',0,50,5,43+lid,10,41+lid,14,42+lid,10,45+lid,6,47+lid,1,53)
        a.poly('p4',0,49,6,42+lid,10,41+lid,14,42+lid,9,44+lid,5,47+lid,1,51)
        a.poly('p5',1,48,8,42+lid,12,42+lid,7,44+lid,2,50)
        a.line('p6',4,46+lid,8,43+lid,10,43+lid)
        a.dot('v7',13,42+lid)
    # Split, faceted crest.
    p.poly(INK,-8,36,-9,31,-6,33,-5,27,-3,29,-1,22,3,27,5,26,6,31,9,30,8,36,5,40,-1,46)
    p.poly('v3',-8,33,-6,35,-5,29,-3,31,-1,24,3,30,4,28,5,34,8,32,7,37,0,46,-7,38)
    p.poly('v5',-7,35,-3,38,-5,31,-3,33,-1,25,2,30,2,34,4,30,4,36,7,34,4,40,0,46,-4,41)
    p.poly('v6',-6,36,-2,39,-4,34,-2,35,-1,28,1,32,1,37,3,35,3,39,5,37,0,45,-3,41)
    p.poly('v7',-2,34,-1,30,0,35,0,40,-2,38)
    p.line('p6',-1,43,-3,40)
    p.line('p5',0,46,2,43)
    p.dot('p6',-1,45,-1,46,0,45)
    # Nose, wicked smile and individual fangs.
    p.poly('p3',-4,55,-1,52,0,52,3,55,0,57,-1,57)
    p.line('p6',-2,54,-1,53,0,53,1,54)
    p.line('p1',-3,55,-1,56,0,56,2,55)
    p.poly('i1',-11,55,-6,57,5,57,10,55,5,60+grin,1,62+grin,-2,62+grin,-6,60+grin)
    p.poly('h2',-4,60+grin,3,60+grin,1,61+grin,-2,61+grin)
    p.line('p4',-2,62+grin,1,62+grin)
    for s in (-1,1):
        a=p.at(0 if s==1 else -1,0,s)
        a.poly('p6',0,58,3,58,7,57,5,59,4,60,4,59,1,59)
        a.line('p5',6,58,5,60)
        a.line('g6',5,58,5,59)
        a.dot('p1',2,59)
        a.line('p6',0,63+grin,2,63+grin)
        a.line('p4',3,60+grin,2,61+grin)
        a.dot('h1',4,60+grin)
        a.dot('p0',10,54)

def cape(p,wind):
    # The rear hem is one billowing S curve. Dark return fold underneath.
    dx,dy=wind
    d=p.at(dx,dy)
    d.poly(INK,-10-dx,61-dy,-19-dx,59-dy,-27,74,-34,79,-43,81,-50,85,-54,92,-53,98,-49,103,-42,106,-35,105,-32,101,-37,102,-40,99,-36,97,-32,100,-18,100,6,92,16,96,24,94,19,73,18-dx,58-dy,2-dx,68-dy)
    d.poly('v0',-14-dx,64-dy,-24,74,-34,81,-42,84,-50,89,-51,97,-43,101,-38,95,-34,95,-30,98,-20,99,-5,93,15,93,23,92,17,64,5,74)
    d.poly('v1',-24,76,-40,85,-43,92,-40,95,-36,93,-29,97,-25,97,-31,92,-31,89,-26,87,-20,79)
    d.poly('v2',-33,90,-32,93,-28,95,-31,91)
    d.poly('v1',15,66,21,89,14,87,9,71)
    d.poly('v2',-17-dx,63-dy,-26,76,-34,80,-43,82,-49,86,-53,92,-52,98,-48,102,-42,105,-36,104,-34,102,-39,103,-42,100,-42,96,-39,92,-34,90,-26,88,-14,81,-8,68)
    d.poly('v3',-21,71,-25,77,-31,80,-43,83,-49,87,-52,93,-50,99,-46,102,-40,104,-45,100,-45,95,-41,90,-35,88,-25,84)
    d.poly('v5',-40,83,-47,87,-50,91,-51,95,-50,98,-49,92,-43,87,-37,84)
    d.line('v6',-48,89,-45,87,-43,87)
    d.poly('v4',-20,72,-25,80,-29,84,-38,88,-43,93,-45,98,-44,93,-39,88,-33,85,-27,82)
    d.line('v5',-36,87,-29,83,-27,81)
    d.line('v4',-45,99,-43,102,-39,103,-37,103)
    d.line('v2',15,71,16,80,19,85)

def tail(p,f,stretch):
    sway=round(4*sin(tau*f/36+.6))+stretch
    flick=round(5*cos(tau*f/18)) - stretch
    p.tube([(9,88,4.6),(18,87,4),(22,112+sway,4.9),(39,107+sway,3.8),
        (50+stretch,104+sway,3.4),(55,91+flick,2.9),(48,82+flick,2.7),
        (39,72+flick,2.3),(29+stretch,87+flick,1.8),(38+stretch,89+flick,1.1),
        (40+stretch,89+flick,.8),(42+stretch,87+flick,.8),(42+stretch,86+flick,.4)],
        'v0 v1 v2 v3 v4 v5')
    p.line('v6',40,80+flick,43,80+flick,46,82+flick)

def legs(p,kick,drift):
    # Imp's right knee is tucked up. Left knee hangs down, trailing the toss.
    x,y=kick
    a,b=drift
    d=p.at(-1,0,-1)
    d.tube([(8,89,6),(15,88+y,5.8),(17+x,84+y,6.1),(22+x,85+y,5.8),
            (28+x,88+y,5.8),(16+x,98+y,3),(12+a,103+b,2.8),
            (8+a,107+b,2.9),(19+a,111+b,3.3),(22+a,110+b,2.5),
            (31+a,107+b,2.3),(30+a,120+b,1.6),(24+a,119+b,.8),
            (22+a,119+b,.7),(21+a,118+b,.5),(21+a,117+b,.4)],
           'h0 h1 p1 p2 p3 p4 p5',cuff=(1.87,1.6))
    d=d.at(x,y)
    d.poly('p4',24,83,21,81,18,81,14,84,21,83,25,87)
    d.line('p5',20,82,22,82,24,84,24,85)
    d.dot('p6',23,83,24,85)
    d.line('p3',23,88,22,86,19,85,16,85)
    d.line('p5',25,86,25,87)
    d.line('p2',25,90,23,93)
    d.dot('p1',14,88,15,88)
    d.line('p1',16,88,19,87,21,88,21,90)
    d.line('p3',19,89,19,92,16,96)
    d.line('p4',18,91,17,93)
    d=p.at(0,0)
    # Land the raised toes farther out as the thigh compresses.
    ty=max(0,p.y)+2+round(y*.5)
    x=x+max(0,round(p.y*.75))
    b=max(-2,b)
    d.tube([(7,88,6),(11,88,5.5),(19-a,94-b,5),(21-a,97-b,4.9),
            (23-a,101-b,4.5),(10-a,105-b,3),(7-x,111-ty,2.9),
            (4-x,115-ty,2.8),(9-x,120-ty,2.6),(12-x,117-ty,2.5),
            (18-x,111-ty,2.5),(21-x,123-ty,1.6),(15-x,123-ty,.9),
            (13-x,123-ty,.7),(13-x,122-ty,.5),(13-x,121-ty,.4)],
           'h0 h1 p1 p2 p3 p4 p5',cuff=(1.84,1.6))
    d=p.at(-a,-b)
    d.poly('p3',19,95,24,96,24,99,21,101,15,102,18,99)
    d.line('p4',19,97,22,97,23,98)
    d.line('p5',20,98,22,98)
    d.line('p4',16,102,19,100)
    d.line('p2',20,102,22,101,23,100)
    d.dot('p6',22,98)

def gem(p,x,y,large=True,flash=0):
    a=p.at(x,y)
    if large:
        a.poly('i1',-5,0,-2,-5,1,-5,5,0,1,6,-2,6)
        a.poly('g1',-4,0,-2,-4,1,-4,4,0,1,5,-2,5)
        a.poly('g3',-4,0,-2,-4,1,-4,3,0,0,5)
        a.line('g5',-4,0,-2,-4,0,-4)
        a.line('g4',0,4,3,0)
        a.dot('g6',-3,-2,2,1)
    a.poly('g2',-3,-1,-1,-3,1,-3,3,0,1,3,-2,3,-3,1)
    a.poly('b1',-2,-1,-1,-2,1,-2,2,0,0,3,-2,1)
    a.poly('b4',-2,-1,-1,-2,1,-1,1,1,-1,1)
    a.line('b6',-1,-1,0,-1)
    a.dot('b3',0,2)
    if flash:a.dot('b7',0,0,1,0,-1,0,0,1,0,-1)

def vest(p,fold):
    r,t=fold
    # Sash returns behind the hip, then catches light on a pair of flutes.
    d=p.at(r,t)
    d.poly(INK,4-r,78-t,19,82,28,90,30,96,26,102,25,97,22,94,15,96,7,99,3,98)
    d.poly('v1',4-r,80-t,17,82,27,90,29,96,27,99,26,96,22,93,15,95,8,97,4,97)
    d.poly('v3',6-r,81-t,17,84,25,89,28,94,22,92,17,93,11,96,6,96)
    d.poly('v2',9,83,14,89,22,91,15,91,11,90)
    d.poly('v4',10,82,16,86,22,88,18,88,14,87)
    d.line('v5',12,84,15,86,19,87)
    d.poly('v5',8,85,11,90,15,92,11,92)
    d.line('g2',6,97,12,96,21,92,24,93)
    d.line('g4',12,96,18,93)
    d.dot('g5',16,94)
    # Front tabard.
    p.poly(INK,-17,76,-7,79,11,77,8,93,3+r,108+t,-1+r,106+t,-8,101,-14,88)
    p.poly('v1',-15,77,-7,80,10,78,7,93,3+r,106+t,-1+r,104+t,-7,99,-13,88)
    p.poly('v3',-12,80,-4,86,3+r,105+t,-5,99,-8,93)
    p.poly('v2',4,84,9,83,6,92,3+r,104+t,0,96)
    p.poly('v4',6,87,8,85,4+r,103+t,3+r,105+t,4,94)
    p.line('v5',6,91,5,96,3+r,103+t)
    p.line('g1',-15,78,-11,91,-6,98,1+r,105+t)
    p.line('g3',-14,78,-10,90,-6,97,1+r,104+t)
    p.line('g5',-10,89,-8,93)
    p.line('v5',-7,91,-3,97)
    p.poly('v3',-3,90,3,90,1,97)
    p.line('v4',-2,91,0,94,2,91)
    p.line('v2',-5,95,-3,98,1+r,101+t)
    p.dot('v6',0,94)
    # Bolero and paired chains.
    p.poly(INK,-20,62,-8,55,7,55,20,62,11,78,11,82,3,88,-5,88,-11,82,-11,78)
    p.poly('v0',-18,62,-9,59,9,59,18,62,9,78,10,81,2,86,-4,86,-10,81,-10,77)
    for s in (-1,1):
        a=p.at(0 if s==1 else -1,0,s)
        a.poly('h1',2,75,12,61,17,61,12,72,8,78,3,81)
        a.poly('p1',4,75,11,67,13,68,9,76,5,78)
        a.line('p2',8,72,10,71,12,68)
        a.poly('h2',3,76,8,74,10,71,8,76,4,78)
        a.line('h3',5,76,8,74)
        a.line('h1',2,80,5,80,9,77)
        a.dot('p3',8,74)
        a.line('v2',1,82,3,80,7,79)
        a.poly('v2',0,67,9,63,5,70,0,73)
        a.line('v4',2,68,5,67)
        a.line('g0',0,76,7,72,12,66,13,62)
        a.line('g2',0,75,7,71,11,66,12,61)
        a.line('g4',0,74,6,70,10,66,11,61)
        a.line('g6',6,70,8,68)
        a.line('g1',2,84,8,81,10,79)
        a.line('g3',2,83,7,81,10,78)
        a.line('g5',6,81,8,80)
        a.dot('g5',10,66,3,72)
    gem(p,-1,75,False)
    gem(p,0,85,True)

def arm(p,hand,elbow,open_hand):
    x,y=hand
    ex,ey=elbow
    p.tube([(14,63,4.6),(18,63,5.0),(ex-6,ey-1,4.6),(ex,ey,3.6),
            (ex+4,ey,4.7),(x-4,y+3,3.9),(x,y,2.85)],'h0 h1 p1 p2 p3 p4 p5',cuff=(1.55,3.3))
    p.line('p5',ex-4,ey-3,ex-2,ey-2)
    palm(p.at(x,y),open_hand)
    # Shoulder mantle, high on the collar.
    p.poly(INK,10,58,18,53,24,55,30,61,26,61,23,65,17,64,13,62)
    p.poly('v1',12,58,18,54,23,56,28,60,25,60,22,64,16,62)
    p.poly('v3',14,57,19,54,22,55,26,59,19,59,14,60)
    p.poly('v5',16,57,19,55,22,56,24,58,20,57)
    p.line('v6',18,56,20,56)
    p.line('g1',13,60,21,62,26,60)
    p.line('g3',13,59,21,61,26,60)
    p.line('g5',18,60,21,61)
    p.dot('g6',20,60)
    p.poly('g1',14,62,18,64,17,68,14,70,12,66)
    p.line('g4',14,62,16,65,14,68)
    p.dot('g6',15,64,15,65)

def palm(d,op):
    # Thumb, index, middle and little finger. Offset the curl on release.
    w=round(op*2)
    reach=round(op*3)
    for pts in [
        [(3,-2,1.9),(11,-4,1.9),(11+w,-10,1.3),(7+w,-13-reach,.52)],
        [(0,-2,1.9),(5,-7,1.9),(4+w,-11,1.45),(1+w,-14-reach,.55)],
        [(-2,-2,1.8),(-1,-6,1.5),(-3,-11,1.35),(-6-w,-13-reach,.52)],
        [(-2,0,2.1),(-6,0,1.65),(-7-w,-4,1.25),(-7-w,-7-reach,.45)]
    ]:
        d.tube(pts,'h0 p1 p2 p3 p4 p5')
        tx,ty,_=pts[-1]
        d.dot('b6',tx,ty)
    d.poly('p1',-4,-3,0,-6,5,-4,4,-1,1,2,-3,2)
    d.poly('p3',-4,-4,-1,-6,2,-4,5,-5,4,-2,1,0,-2,1)
    d.poly('p4',-3,-3,-1,-5,1,-4,4,-5,2,-3,0,-2)
    d.line('p5',-2,-4,0,-4,2,-5)
    d.line('p2',-3,-2,0,0,2,-1)
    d.dot('v7',-1,-5,3,-5)

def sparkle(d,x,y,size):
    if size<1:return
    if size==1:d.dot('b4',x,y)
    else:
        d.line('b3',x-size+1,y,x+size-1,y)
        d.line('b4',x,y-size+1,x,y+size-1)
        if size>2:d.line('b6',x,y-1,x,y+1)
        d.dot('b7',x,y)

def cube(p,f,u):
    # A shift of specular colour distinguishes the two flights. At rest
    # their identical cuts make the switch almost impossible to spot.
    cx,cy=flight(f,u)
    a=p.at(cx,cy)
    shift=round((sin((f-12)*pi/4)*4 if 12<=f<=24 else 0)*(-1 if u else 1))
    w=10
    q=shift
    a.poly('b0',-w-1,-6,-q,-12,w+1,-6,w+1,6,q,12,-w-1,6)
    a.poly('b2',-w,-5,-q,-11,w,-5,w,5,q,11,-w,5)
    a.poly('b3',-w,-5,q,0,q,11,-w,5)
    a.poly('b1',q,0,w,-5,w,5,q,11)
    a.poly('b4',-w,-5,-q,-11,w,-5,q,1)
    a.poly('b5',-w+1,-5,-q,-10,w-1,-5,q,0)
    a.poly('b6',-6,-5,-q,-9,6,-5,q,0)
    a.poly('b7',q-4,-4,-q,-8,q+3,-3,q,0)
    a.line('b6',-w,-5,q,0,w,-5)
    a.line('b7',-w+2,-5,q,-1,w-2,-5)
    for s in (-1,1):
        a.poly('b4',s*9,-3,s*8,3,q,9,q,1)
        a.poly('b3',s*9,-3,s*8,3,s*5,1)
        a.poly('b5',s*9,-3,q,0,s*5,1)
        a.poly('b2',s*9,4,s*6,1,q,4,q,5)
        a.line('b1',s*8,3,s*6,2,s*4,2)
        a.line('b5',s*8,4,q,0)
        a.line('b4',s*7,4,q,1)
        a.poly('b3',s*9,5,q,6,q,10)
        a.line('b5',s*9,5,q,10)
        a.line('b4',s*8,5,q,6)
        a.line('b5',s*7,6,q,4)
        a.line('b4',s*4,6,q,9)
        a.line('b4',s*10,-4,s*10,5)
        a.line('b5',s*9,-3,s*9,1)
    a.line('b5',q,-1,q,10)
    a.line('b7',q,-1,q,4)
    a.line('b6',q,6,q,9)
    a.dot('b7',-7,-6,-8,-5,7,-4)
    if 13<=f<=23:
        a.line('b6' if u else 'b4',-q,-10,8,-5)
        a.line('b6' if u else 'b3',8,-4,8,-1)
    angle=(f%18)*tau/18 + (pi/2 if u else 0)
    if 13<=f<=23:
        sparkle(a,-7,-5,(f+u*3)%3+1)
    else:
        for i in range(5):
            phi=angle+tau*i/5
            sx,sy=round(14*cos(phi)),round(14*sin(phi))
            if 5<=cx+sx<=122 and 5<=cy+sy<=118:
                # Swap which arc has picked up a glint when it crosses.
                sparkle(a,sx,sy,(1,1,2,3,2,1,0,0,1)[(f+3*i)%9])

# End keys are closed at 36. Motion in the hands leads the centre of mass.
def key(f,marks):
    for (a,*pa),(b,*pb) in zip(marks,marks[1:]):
        if a<=f<=b:
            t=(f-a)/(b-a)
            return tuple(round(u+(v-u)*t) for u,v in zip(pa,pb))
    raise ValueError(f)

def flight(f,u):
    # The left block sails up across the crown. The right cuts low across
    # the vest, so both arcs read when their horizontal positions coincide.
    high=[(0,21,32),(4,22,28),(7,21,33),(9,20,41),(10,20,45),
        (11,21,43),(12,21,34),(13,23,24),(14,28,19),(15,36,16),
        (16,46,15),(17,58,15),(18,70,15),(19,82,17),(20,92,20),
        (21,100,24),(22,105,32),(23,106,39),(24,107,43),(25,107,41),
        (26,106,36),(27,105,31),(28,104,29),(30,105,31),(34,106,34),(36,106,34)]
    low=[(0,106,34),(4,106,38),(7,106,36),(9,107,42),(10,107,46),
        (11,106,47),(12,106,41),(13,106,35),(14,106,31),(15,101,39),
        (16,95,49),(17,81,63),(18,67,74),(19,51,72),(20,38,63),
        (21,27,52),(22,20,43),(23,19,36),(24,19,34),(25,20,38),
        (26,21,43),(27,21,41),(28,21,37),(30,21,33),(34,21,33),(36,21,32)]
    return key(f,low if u else high)

def accents(p,f,u):
    # Bent slivers and cast-off pixels mark the faster fourths of the arcs.
    if not 14<=f<=23:return
    x,y=flight(f,u)
    for i in (0,1):
        x1,y1=flight(f-1-i,u)
        x2,y2=flight(f-2-i,u)
        x3,y3=flight(f-3-i,u)
        m=1 if u else -1
        p.line(('b4','b2')[i],x1,y1+m*4,x2,y2+m*4)
        if i==0:
            p.line('b3',x1,y1-m*5,(x1+x2)//2,(y1+y2)//2-m*5)
            p.dot('b6',x2,y2+m*4)
        elif 3<y3<121:
            sparkle(p,x3,y3,1+f%2)

def draw(f):
    img=Image.new('RGBA',(128,128))
    stage=Pen(img)
    clock=tau*f/36
    dx,dy=key(f,[(0,0,0),(4,-1,-1),(7,0,0),(10,1,4),(11,1,4),
      (13,-1,-2),(15,-2,-2),(18,0,1),(20,2,1),(22,2,0),(24,1,2),
      (26,-1,3),(29,-1,-1),(31,0,-1),(36,0,0)])
    p=stage.at(64+dx,dy)
    wind=round(-2*cos(clock*2+.8))
    tail(p,f,wind)
    cape(p,(wind,round(3*sin(clock*2-1.6))))
    kx,ky=key(f,[(0,0,0),(4,1,-1),(8,0,0),(11,-1,-3),(14,3,3),(18,0,2),
                  (24,-1,-1),(27,-2,-3),(30,0,2),(36,0,0)])
    legs(p,(kx,ky),(round(2*sin(clock*2)),round(2*cos(clock*2))-dy))
    vest(p,(round(1.5*sin(clock*2-.5)),round(2*cos(clock*2-1))))
    # Global palm positions relative to screen, local elbow positions.
    for s,keys in [
      (-1,[(0,21,60,31,71,0),(4,22,57,32,68,0),(7,21,61,31,71,0),
         (10,20,71,30,74,-1),(11,21,69,32,74,-1),(12,21,61,32,71,1),
         (13,20,52,34,65,2),(14,19,49,35,62,3),(16,19,55,34,65,2),
         (18,16,64,34,71,1),(21,18,74,30,77,2),(23,19,65,33,73,2),
         (24,19,62,33,70,1),(26,21,70,29,75,-1),(29,21,61,31,72,0),
         (32,21,59,32,70,0),(36,21,60,31,71,0)]),
      (1,[(0,106,62,31,71,0),(4,106,65,30,74,0),(7,106,63,31,72,0),
         (10,107,72,30,75,-1),(11,106,73,30,75,-1),(12,106,69,31,74,0),
         (13,106,63,32,72,1),(14,106,59,33,68,1),(16,111,63,34,71,3),
         (18,108,66,33,73,2),(21,104,57,34,68,2),(22,105,59,34,69,1),
         (24,107,71,30,74,-1),(26,106,64,32,72,0),(28,104,58,32,68,1),
         (31,105,60,32,69,0),(36,106,62,31,71,0)])]:
        hx,hy,ex,ey,spread=key(f,keys)
        a=p.at(0 if s==1 else -1,0,s)
        arm(a,(s*(hx-a.x),hy-dy),(ex,ey),spread/3)
    nx,ny,ears=key(f,[(0,0,0,0),(5,-1,0,-1),(8,0,1,0),(10,0,2,3),
      (12,-1,1,1),(14,-2,0,-2),(16,-1,0,-1),(19,1,0,1),
      (22,2,0,-1),(24,1,2,2),(26,-1,1,2),(29,-1,0,-1),(36,0,0,0)])
    blink={8:1,9:3,10:5,11:2,25:1,31:2,32:5,33:1}.get(f,0)
    grin=2 if 13<=f<=19 else int(12<=f<=23)
    face(p.at(nx,ny),blink,grin,nx//2,ears)
    for u in (0,1):
        accents(stage,f,u)
        cube(stage,f,u)
    return img

def build():
    atlas=Image.new('RGBA',(128*6,128*6))
    for f in range(36):
        cel=draw(f)
        x,y,w,h=cel.getbbox()
        assert min(x,y,128-w,128-h)>=3,(f,cel.getbbox())
        atlas.paste(cel,(f%6*128,f//6*128))
    OUT.parent.mkdir(exist_ok=True,parents=True)
    atlas.save(OUT,optimize=True)

if __name__=='__main__':build()
