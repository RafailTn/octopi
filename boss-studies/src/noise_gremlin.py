"""Noise Gremlin · the double downbeat · 36 cels at ten drawings per second.

Pixel paths and palettes are authored in this file. Requires NumPy and Pillow.
"""
from pathlib import Path
from math import sin, cos, pi, tau
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parents[1] / 'sprites' / 'noise-gremlin.png'
RAMPS = {
    'i': '110e24 261127 391928 4e222b',
    'g': '45202a 632c28 883b21 a95723 ce7529 e99532 f2b345 ffd369 fff0a7',
    'r': '5c2126 7f2a24 a63b26 d54e2e f16c3b ff9c54 ffb968 ffd78b',
    'b': '35172b 522133 732d2d 904125 b4592e d78041 f4b763',
    'w': '5b3140 89504a b57b64 dca080 fccba2 ffedd1 fffdee',
    'e': '88152a ba2615 ef4510 ff7814 ffa11d ffc926 fff643 fffec4',
    'v': '5a314c 915178 d68793',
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
    def tube(self,nodes,ramp='g',rim=INK,rib=0):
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
        rgba[~solid]=0
        if rim:
            edge=Image.fromarray(np.uint8(solid)*255).filter(ImageFilter.MaxFilter(3))
            self.img.paste(COLORS[rim],(x0,y0,x1,y1),edge)
        self.img.alpha_composite(Image.fromarray(rgba),(int(x0),int(y0)))


    def other(self,s):
        return self.at(-1 if s==-1 else 0,0,s)
    def oval(self,c,x,y,rx,ry):
        u,v=self.xy(x,y)
        self.d.ellipse((u-rx,v-ry,u+rx,v+ry),fill=COLORS[c])
    def bead(self,x,y,rx,ry,ramp='g',rim=INK):
        # Bulging facets under the same high left light as the long forms.
        u,v=self.xy(x,y)
        if rim:self.oval(rim,x,y,rx+1,ry+1)
        shades=ramp.split() if len(ramp)>1 else [ramp+str(k) for k in range(len(RAMPS[ramp].split()))]
        yy,xx=np.mgrid[-ry:ry+1,-rx:rx+1]
        xx,yy=xx/(rx+.4),yy/(ry+.4)
        zz=1-xx*xx-yy*yy
        value=np.sqrt(np.clip(zz,0,1))*.67-yy*.62-xx*.3
        lut=np.array([COLORS[c] for c in shades],dtype=np.uint8)
        shade=np.digitize(value,np.linspace(-.20,.91,len(shades)-1))
        rgba=lut[shade]
        rgba[zz<0]=0
        self.img.alpha_composite(Image.fromarray(rgba),(int(u-rx),int(v-ry)))

def key(f,marks):
    for (a,*pa),(b,*pb) in zip(marks,marks[1:]):
        if a<=f<=b:
            t=(f-a)/(b-a)
            return tuple(round(u+(v-u)*t) for u,v in zip(pa,pb))
    raise ValueError(f)

def ear(p,bend):
    # Three struts carry the bat membrane. Each scallop lags the tip.
    if bend>4:
        b=bend-4
        x=57-round(b*.22)
        y=33+round(1.48*b)
        p.poly(INK,13,48,20,40,27,37,35,37+b//3,46,34+b,x-3,y-2,x+1,y,x-5,y+5,45,51+b,39,51+b,35,58+b//2,33,65+b//3,23,68,16,63)
        p.poly('r0',16,49,21,41,27,38,35,38+b//3,46,35+b,x,y,x-6,y+5,44,50+b,38,50+b,34,58+b//2,32,64+b//3,23,67,17,63)
        p.poly('r2',21,49,32,44+b//2,45,41+b,49,y+2,43,48+b,37,50+b,32,62+b//3,25,66,21,62)
        p.poly('r4',30,56,39,46+b,45,y+3,42,49+b,36,49+b,32,62,27,64)
        p.line('r5',33,62,34,58+b//3,40,45+b,46,42+b)
        p.line('r6',44,46+b,41,49+b,37,49+b)
        p.line('r6',28,63,31,61,33,56+b//3)
        p.line('r3',25,54,23,61,26,63)
        p.poly('b1',18,46,24,40,33,39+b//4,52,y,40,43+b,31,54+b//2,24,54)
        p.poly('g3',17,45,24,40,30,38,40,38+b//2,47,35+b,x-1,y,45,40+b,32,51+b//2,23,50)
        p.poly('g5',20,44,27,40,32,39,43,37+b,51,y,43,40+b,31,48+b//2,25,47)
        p.line('g7',24,44,29,42,35,41+b//3,44,38+b,49,y)
        p.line('g6',26,46,31,46+b//4,38,42+b//2)
        p.line('g8',28,42,32,41+b//6)
        return
    h=28+bend
    x=57-abs(bend)//3
    v=46+round(bend*.77)
    u=59+round(bend*.45)
    p.poly(INK,13,44,22,37,35,h+6,47,h-1,x-3,h-2,x+1,h+1,
           x-6,h+5,x-10,v-4,x-8,v+2,43,v+4,39,u-2,40,u+3,34,u+3,28,69,16,67)
    p.poly('r0',16,45,33,h+9,x,h+1,x-8,h+7,x-11,v-3,x-9,v+1,41,v+4,38,u-2,39,u+2,33,u+2,27,67,16,64)
    p.poly('r2',24,51,43,h+8,x-12,v-1,x-10,v+1,41,v+3,37,u-3,38,u+1,31,u,27,65,21,64)
    p.poly('r3',36,v,43,h+9,x-13,v-2,x-11,v+1,40,v+3,37,u-5)
    p.poly('r4',30,u-2,37,v+5,35,u-2,37,u+1,32,u+1,27,65,24,64)
    p.poly('r1',22,51,34,v+2,30,u-3,26,u,24,63,20,64)
    p.line('r4',x-11,h+7,x-13,v-5,x-12,v-1)
    p.line('r5',39,v+1,x-13,v-2,x-11,v)
    p.line('r6',x-13,v-1,x-11,v+1)
    p.line('r4',35,v-2,35,v+2,32,u-2)
    p.line('r6',36,v+2,34,u-2,37,u+1)
    p.line('r5',34,u-2,33,u+1,28,65)
    p.line('r3',21,54,24,59,25,63)
    # Burnished fur on the heavy leading edge.
    p.poly('b1',15,44,23,38,39,h+5,x-1,h+1,45,h+6,28,53,22,53)
    p.poly('g2',16,43,22,39,37,h+6,47,h,x-3,h-1,x-1,h+1,46,h+3,36,h+12,26,50)
    p.poly('g4',20,42,30,37+bend//3,46,h+1,x-4,h,44,h+4,35,h+12,26,48)
    p.poly('g6',24,42,39,h+6,47,h+1,53-abs(bend)//3,h+1,45,h+4,34,h+11,31,43)
    p.poly('g7',29,41+bend//2,40,h+6,45,h+4,38,h+10)
    p.line('g8',36,h+9,43,h+5,47,h+4)
    p.line('g5',22,45,28,45,32,42+bend//2)
    p.dot('g7',25,44,26,44,32,39+bend//2)

def crest(d,t):
    # Split locks ripple out of the centre part.
    d.poly(INK,-13,45,-20,35,-14,37,-17,29,-9,34,-8,27,-4,30,
           0,25+t,8,21+t,4,30+t,10,29+t,19,23+t,15,34,21,32,13,44)
    d.poly('g1',-12,44,-18,36,-12,39,-15,32,-8,36,-8,30,-5,34,-1,27+t,6,23+t,1,34,11,30+t,17,26+t,13,36,19,34,10,43)
    d.poly('g3',-12,41,-14,35,-8,39,-6,32,-4,35,0,29+t,4,26+t,1,35,8,33+t,15,28+t,12,37,17,35,8,43,-5,43)
    d.poly('g5',-11,37,-4,40,-2,34,0,29+t,3,27+t,1,33,1,37,7,34,14,29+t,10,36,6,40,13,37,5,45)
    d.poly('g7',-3,34,0,30+t,-1,36,2,40,-1,39)
    d.poly('g6',1,40,7,34+t,12,31+t,7,37,4,42,3,47)
    d.line('g8',2,39,4,36,7,34+t)
    d.line('g5',-10,35,-7,38,-4,39)
    d.line('g2',5,42,10,39,14,38)

def grin(d,gap):
    b=85+gap
    d.poly(INK,-20,68,-17,76,-9,b-3,-4,b+1,3,b+1,8,b-3,16,76,19,68)
    d.poly('g2',-19,68,-16,75,-9,b-4,-3,b,2,b,8,b-4,15,75,18,68)
    d.poly('g5',-18,69,-14,76,-8,b-4,-3,b-1,2,b-1,8,b-4,13,76,17,69)
    d.poly('i1',-18,70,-12,72,-5,73,4,73,11,72,17,70,13,76,8,b-6,4,b-4,-5,b-4,-10,b-6,-15,75)
    d.poly(INK,-14,73,-8,74,7,74,13,73,10,b-8,5,b-5,-6,b-5,-11,b-8)
    if gap>=3:
        for s in (-1,1):
            a=d.other(s)
            a.poly('b0',9,77,14,73,10,b-6,6,b-5,8,b-9)
            a.poly('r1',11,76,12,75,10,b-9,8,b-8)
            a.line('g3',14,76,11,b-6,6,b-3)
            a.line('g5',14,76,11,b-7,10,b-6)
            a.line('r2',9,b-7,11,b-13)
        n=min(4,(gap-2)//2)
        d.poly('e0',-9,b-7,-5,b-10-n,0,b-9-n,3,b-10-n,8,b-9,7,b-5,-7,b-5)
        d.poly('r3',-8,b-7,-5,b-9-n,-3,b-10-n,0,b-8-n,3,b-9-n,6,b-9,5,b-7,-5,b-6)
        d.line('r4',-7,b-8,-3,b-9-n,0,b-8-n)
        d.line('r5',-5,b-9-n,-3,b-9-n)
        d.line('r2',0,b-9-n,1,b-8)
    for s in (-1,1):
        a=d.other(s)
        for j,(x,y) in enumerate(((0,75),(3,75),(6,74),(9,73),(12,72))):
            h=(2,2,2,4,1)[j]
            a.poly('w2',x,y,x+2,y-(1 if j>=2 else 0),x+1,y+h)
            a.line('w5',x,y,x+1,y)
            a.dot('w4',x+1,y+1)
            if j==3:
                a.line('w5',10,73,10,75,9,76)
                if gap>4:a.line('w4',9,76,9,78)
                a.dot('w6',10,73)
        for x,t in ((0,0),(3,0),(6,1),(8,2)):
            y=b-5-t
            a.line('w2',x,y,x+1,y)
            a.line('w4',x,y-1,x+1,y-1)
            if x==6:a.dot('w5',x,y-2)
        a.line('g4',0,b-2,4,b-2,9,b-5)
        a.line('g7',0,b-2,3,b-2)
        a.line('w5',6,73,12,71)
        a.line('b1',14,73,17,70)
        a.dot('g7',8,b-5)

def head(d,tilt,tuft,shut,gap,shine):
    for s in (-1,1):ear(d.other(s),tilt[s>0])
    d.poly(INK,-22,64,-23,54,-20,47,-14,42,-7,40,7,40,15,42,20,48,22,56,21,68,17,74,-18,74)
    d.poly('g1',-21,63,-21,53,-16,45,-8,41,7,41,16,46,20,55,20,68,15,73,-16,73)
    d.poly('g3',-20,61,-18,50,-13,45,-7,42,6,42,15,46,17,51,19,63,16,71,0,74,-16,71)
    grin(d,gap)
    for s in (-1,1):
        a=d.other(s)
        a.poly('g4',0,46,6,42,12,43,17,50,16,56,3,65,0,63)
        a.poly('g5',0,48,6,44,11,44,15,50,10,55,3,61,0,59)
        a.poly('g6',0,50,6,45,10,45,14,49,10,48,7,51,1,57)
        a.poly('g7',0,52,7,46,10,46,7,48,1,55)
        a.line('g8',3,51,6,48)
        a.line('g2',2,60,7,54,13,50)
        # Cheek ruffs and the shadowed socket.
        a.poly('i1',16,63,21,60,22,63,28,66,22,67,26,72,20,70,18,75,15,74,10,68)
        a.poly('g2',15,63,21,63,25,65,20,66,23,70,19,68,17,72,13,69)
        a.line('g4',16,64,19,64,21,65)
        a.poly('g5',12,68,16,65,19,67,16,70,9,73)
        a.line('g7',13,69,16,67)
        a.poly('b1',1,64,5,59,14,54,19,59,17,66,13,70,5,72,2,69)
        a.poly('i1',1,66,8,59,15,56,18,60,16,66,12,69,6,71,2,69)
        a.poly(INK,2,66,9,59,15,58,16,62,15,66,11,69,5,70,2,68)
        h=shut
        if h<6:
            a.poly('e0',3,67,12,59+h,15,60+h,14,65,11,69,5,70)
            a.poly('e2',4,67,12,60+h,14,60+h,13,66,10,69,6,69)
            a.poly('e3',5,67,11,61+h,13,62+h//2,12,66,10,68,6,69)
            a.poly('e5',6,67,11,62+h,12,65,10,68,7,68)
            a.line('e6',7,67,11,63+h)
            if h<3:
                a.poly('e6',7,66,10,63+h,10,66,8,67)
                a.line('e7',9,66,10,64+h)
                if shine:
                    a.line('e7',6,67,11,62+h)
                    a.dot('e7',8,67,11,65)
        else:
            a.line('g3',3,68,9,68,14,65)
        a.poly('g2',0,60,7,53+h,15,49+h,21,54+h,28,53+h,22,59+h,16,59+h,13,57+h,7,62+h,2,67+h//2)
        a.poly('g4',0,60,7,54+h,14,50+h,21,55+h,26,54+h,22,57+h,17,58+h,13,55+h,7,60+h,2,65+h//2)
        a.poly('g6',1,60,8,55+h,14,51+h,20,55+h,24,55+h,20,56+h,14,54+h,7,59+h,3,63+h//2)
        a.line('g7',3,61+h//2,8,56+h,14,52+h,19,55+h)
        a.line('g8',6,58+h,10,55+h,13,54+h)
        a.dot('g7',21,56+h,18,53+h)
        a.poly('g5',0,67,3,69,5,71,12,70,8,73,0,74)
        a.line('g7',0,71,4,72,8,72,13,70)
        a.dot('w5',4,72,6,72)
    crest(d,tuft)
    d.poly('r3',-4,71,-2,69,1,69,4,71,0,73,-1,73)
    d.line('g7',-3,70,-1,69,1,69,2,70)
    d.line('r1',-3,71,-1,72,0,72,2,71)
    d.dot('w5',-1,69,0,69)

def hindleg(p,lift,s):
    # A bent haunch bearing the whole body's weight. Compress at the hip,
    # turn back under the patella and keep the three toes on the same floor.
    knee=24+round(lift*.47)+s
    level=88+lift+s
    a=knee
    b=level
    def fill(c,*xy):
        xy=arc(list(pairs(xy)),8)
        p.poly(c,*xy.flatten())
    fill(INK, 5,b-11, 12,b-15,a-5,b-12,a+3,b-9,
         a+10,b-6,a+10,b+4,a+4,b+8,
         a+1,b+11,19,101,18,106,
         20,107,21,111,21,113,
         14,113,11,113,7,111,
         7,108,10,106,11,104,
         12,101,a-10,b+12,a-8,b+7,
         a-12,b+7,9,b+10,5,b+8, 6,b,5,b-5,5,b-11)
    fill('b1',6,b-10, 12,b-13,a-6,b-11,a+3,b-8,
         a+9,b-5,a+8,b+4,a+3,b+7, a-1,b+10,18,101,17,107,
         19,108,20,110,20,112, 16,112,12,112,8,111,
         9,107,11,107,12,104, 13,100,a-8,b+11,a-7,b+6,
         13,b+7,9,b+8,6,b+7, 5,b+2,6,b-6,6,b-10)
    # Outer fur, edge light and a continuous band along the folded calf.
    fill('g2',a-8,b+5, a-1,b+5,a+6,b+2,a+6,b-4,
         a+10,b+6,18,99,16,107,
         15,107,13,108,11,109, 16,101,a-5,b+9,a-8,b+5)
    fill('g3',a+5,b+1, a+4,b+8,18,99,16,106,
         15,106,14,106,13,107, 17,98,a+1,b+7,a+5,b+1)
    p.line('g2',a+4,b+4,19,101,17,104,17,106)
    p.line('g4',a+4,b+3,a-2,b+8,17,102,15,105)
    p.line('b1',a-5,b+5,a+1,b+4,a+5,b+2)
    # A short plane of light rounds the knee into the belly shadow.
    fill('b3',7,b-4, a-7,b-7,a+6,b-13,a+7,b-1,
         a+6,b+4,a-2,b+6,a-8,b+5, 11,b+4,10,b+4,7,b+3, 6,b,7,b-1,7,b-4)
    fill('g2',10,b+1, a-9,b-5,a+6,b-15,a+6,b-1,
         a+5,b+3,a-3,b+6,a-10,b+3, 12,b+3,12,b+1,10,b+1)
    fill('g3',a-11,b+3, a-8,b-4,a+4,b-14,a+5,b,
         a+3,b-4,a+1,b+3,a-6,b+3, a-3,b,a-7,b+3,a-11,b+3)
    p.poly('g4',a-8,b+1,a-4,b-5,a+1,b-7,a+4,b-4,a+4,b-2,a+1,b-4,
           a+2,b-2,a-4,b+1,a-2,b-2)
    p.poly('g5',a-4,b-4,a-1,b-6,a+2,b-6,a+3,b-4,a,b-5,a-2,b-3)
    p.line('g6',a-3,b-4,a-1,b-6,a+1,b-6)
    p.line('g4',a-7,b+2,a-3,b+1,a-1,b-1)
    p.line('b2',a-9,b+4,a-6,b+4,a-2,b+3,a+2,b+1)
    p.line('g3',a+4,b-5,a+6,b-1,a+5,b+2)
    p.line('g5',a+2,b-3,a+3,b-2)
    p.line('g4',a+4,b-1,a+4,b+1,a+1,b+4)
    p.line('g3',a+2,b+4,a-1,b+7,17,101)
    p.line('b2',a-6,b+6,a-4,b+7,15,101)
    p.line('g1',a-6,b+5,a-3,b+5,a+1,b+3)
    p.line('g4',a+3,b+3,a+1,b+5)
    p.dot('g7' if s<0 else 'g6',a-2,b-5)
    p.line('g3',14,101,12,104,11,107)
    p.line('g4',15,102,13,105,12,107)
    # Three smaller claws recede behind the forepaws.
    for j,(u,v,x) in enumerate(((19,110,2),(13,112,0),(8,111,-2))):
        p.poly(INK,13,104,17,104,u+3,v-2,u+x+1,v+4,u+x-1,v+4,u-3,v-1)
        p.poly('b2',13,104,17,105,u+2,v-2,u+1,v+1,u-2,v,u-2,v-3)
        p.poly('g3',14,105,16,105,u+2,v-2,u,v,u-2,v-2)
        p.line('g4',14,106,u,v-4,u-1,v-2)
        p.line('g5',u-1,v-2,u,v-3,u+1,v-2)
        p.poly('w1',u-2,v,u,v-1,u+1,v,u+x,v+3)
        p.line('w3',u-1,v,u,v,u+x,v+2)
        p.dot('w4',u-1,v,u,v+1)
    p.poly('g3',12,104,15,102,16,105,18,108,14,107,11,108,9,108)
    p.line('g4',13,104,14,103,16,103)
    p.line('g5',12,106,14,105,16,106)
    p.line('g2',16,104,16,106,18,108)

def body(p,lift):
    for s in (-1,1):
        hindleg(p.other(s),lift,s)
    d=p.at(0,lift-7)
    for s in (-1,1):
        a=d.other(s)
        a.poly('i1',0,65,16,70,20,80,16,87,16,92,12,91,11,97,5,101,0,103)
        a.poly('b1',0,67,13,70,18,79,14,85,15,91,10,90,9,97,0,102)
        a.poly('b2',0,69,11,73,16,79,11,85,12,91,7,91,5,97,0,98)
        a.poly('b3',0,75,12,79,13,84,7,89,6,94,0,96)
        a.line('b2',16,79,18,81,15,87,16,89)
        a.line('g2',13,76,15,80,12,84)
        a.poly('b2',8,89,13,87,15,90,20,89,17,94,12,97,9,97)
        a.poly('g2',12,89,16,92,20,90,18,93,15,95,11,94)
        a.line('g3',14,91,16,93,19,91)
        a.line('g2',11,87,15,92,15,94)
        a.poly('i1',0,85,11,82,16,91,13,90,15,98,10,96,9,104,6,101,0,108)
        a.poly('g1',0,85,10,84,14,90,11,89,13,96,9,94,8,101,6,99,0,106)
        a.poly('g2',0,86,8,86,12,90,8,89,9,95,6,93,6,99,4,97,0,104)
        a.poly('g3',0,87,5,87,9,90,5,90,6,95,4,93,1,100,0,95)
        a.poly('g4',0,90,4,89,5,92,3,91,2,95,0,99)
        a.line('g5',0,92,2,90,4,90)
        a.line('g4',6,88,8,89,10,92)
        a.line('g3',8,93,9,96,8,98)
        a.line('g2',4,97,3,100,2,101)
        a.line('g4',6,94,6,96)
        a.line('g5',2,93,1,96)
        a.dot('g6',1,92,2,91,7,89)

def claw(d,x,y,dx,dy):
    d.poly('i1',x-3,y,x-1,y-3,x+2,y-2,x+dx+1,y+dy,x+dx,y+dy+1)
    d.poly('w1',x-2,y,x-1,y-2,x+1,y-2,x+dx,y+dy)
    d.poly('w3',x-1,y-1,x+1,y-1,x+dx,y+dy-1)
    d.line('w5',x,y-1,x+dx,y+dy-1)
    d.dot('w6',x,y-1)

def paw(p,arc,spread,stretch):
    # Four distinct knuckles fan from each wrist. The leading finger lands
    # a frame before the outside pair. Bright tips kick out on each impact.
    w=spread-1
    tips=[(-14-w,8-arc,-2,4),(-5,13+stretch,-1,4),(7+w,12-arc,1,4),(16+w,8-arc,2,4)]
    for j,(u,v,x,y) in enumerate(tips):
        k=(-5,-2,2,5)[j]
        p.tube([(k,2,3.8),(k*1.4,6,3.5),(u-x,v-6-arc,2.7),(u,v,1.9)],
            'b0 b2 g2 g4 g5 g6 g7')
        claw(p,u,v,x,y)
        p.line('g7',u-x,v-3,u,v-1)
    p.bead(0,1,7,5,'b1 g2 g3 g4 g5 g6 g7',None)
    p.poly('g5',-6,2,-4,-1,0,-4,6,0,5,3,1,2,-2,4)
    p.poly('g6',-4,1,0,-3,3,0,5,1,1,1,-1,3)
    p.line('g7',-2,0,0,-2,2,-1)
    p.line('g3',-4,4,-3,2,-1,3)
    p.line('g4',2,3,5,2)
    p.dot('g8',0,-1)
    p.line('g5',-10,4,-7,3,-4,4)
    p.line('g6',-9,4,-7,3)
    p.line('g7',-4,5,-4,7)
    p.line('g6',5,4,7,5,8,7)
    p.line('g4',9,4,12,5)

def arm(p,shoulder,hx,hy,arc,spread,stretch):
    ex=43+round((hx-34)*.32)
    ey=76+round((hy-104)*.42)
    p.tube([(14,71+shoulder,8.2),(25,69+shoulder,8.9),(ex-9,ey-7,6.8),(ex,ey,5.6)],
           'b0 b1 b2 b3 b4 g4 g5')
    m=round((ey+72+shoulder)/2)-2
    p.poly('g3',20,m-3,24,m-5,29,m-5,34,m-3,30,m-2,33,m,28,m+1,25,m+3,22,m)
    p.poly('g4',22,m-3,25,m-4,30,m-4,32,m-2,27,m-3,24,m)
    p.line('g6',24,m-3,27,m-4,29,m-3)
    p.line('g2',24,m+2,28,m+4,33,m+3)
    p.line('b2',21,m+1,22,m+4,26,m+6)
    p.dot('g5',26,m-2,29,m-2)
    p.poly('b2',16,m+1,24,m+2,29,m+4,36,m+3,34,m+6,25,m+5,19,m+3)
    p.line('g2',21,m+1,25,m+3,30,m+4,34,m+3)
    p.line('g3',23,m+1,27,m+2,31,m+2)
    p.line('g5',24,m-2,28,m-3,31,m-1)
    a=p.at(ex,ey)
    a.poly(INK,-8,-3,-12,-12,-4,-9,4,-12,3,-8,13,-5,9,-4,15,4,8,2,12,11,6,7,5,15,0,9,-4,13,-3,7,-9,6)
    a.poly('g1',-7,-4,-9,-10,-3,-7,3,-10,1,-7,11,-5,6,-4,12,2,6,1,10,9,5,5,5,12,0,7,-2,10,-3,5,-8,5)
    a.poly('g3',-7,-6,-2,-5,1,-8,1,-6,8,-5,4,-3,9,1,4,0,7,6,3,3,4,10,0,6,-5,4)
    a.poly('g5',-7,-6,-1,-5,2,-6,6,-5,2,-4,7,0,2,-2,4,3,-2,0)
    a.line('g7',-5,-6,-2,-5,1,-4)
    a.line('g5',5,1,7,4)
    p.tube([(ex-2,ey,5.8),(ex-3,ey+8,6),(hx+1,hy-8,3.7),(hx,hy,4.1)],
        'g0 g2 g3 g4 g5 g6 g7',rim=None)
    p.line('g6',ex-5,ey,ex-4,ey-2,ex-2,ey-3)
    p.line('g7',ex-4,ey-1,ex-3,ey-3)
    p.dot('g8',ex-3,ey-2,ex-1,ey-4)
    # Tapered ridges on the forearm follow its changing angle.
    mx=round((ex+hx)/2)
    my=round((ey+hy)/2)
    p.poly('g3',ex+1,ey-1,ex+3,ey+1,mx+2,my+1,mx+2,my-2,hx+3,hy-2,hx+1,hy,mx,my+1)
    p.poly('g5',ex-4,ey,ex-2,ey-1,mx+1,my-4,mx,my-1,hx,hy-2,mx-2,my)
    p.poly('g6',ex-4,ey,ex-2,ey+1,mx-1,my-3,mx-2,my,mx-4,my+1)
    p.line('g7',ex-4,ey,ex-3,ey+2,mx-3,my-1)
    p.line('g6',mx-1,my+2,hx-1,hy-4)
    p.line('g2',mx+3,my,mx+2,my+3,hx+3,hy-3)
    p.dot('g8',ex-3,ey+2,mx-3,my-1)
    paw(p.at(hx,hy),arc,spread,stretch)

def draw(f):
    img=Image.new('RGBA',(128,128))
    stage=Pen(img,64,0)
    dx,dy,tuft,gap=key(f,[(0,0,0,0,0),(4,-2,1,-1,0),(6,-2,4,0,1),
        (9,2,1,-1,2),(11,2,4,1,0),(13,0,6,-1,0),(15,0,1,1,4),
        (18,0,-11,-1,12),(20,0,-11,0,12),(21,0,-8,1,10),
        (23,0,8,3,0),(24,0,9,3,0),(26,0,1,-3,3),
        (28,1,-2,0,2),(31,1,2,0,1),(36,0,0,0,0)])
    l,r=key(f,[(0,0,1),(3,-12,4),(5,-9,4),(7,5,0),(9,3,-13),
      (11,3,-8),(13,12,12),(15,3,3),(18,-10,-10),(20,-8,-8),
      (22,2,2),(23,19,19),(24,17,17),(27,-4,-6),(30,1,2),(33,-2,3),(36,0,1)])
    # Lift the ribs off the floor to leave room for the weight-bearing feet.
    # Preserve the high ear-tip keys on the shriek.
    dy=max(-12,round(dy*.7-6))
    lift=round((dy+6)*.8)
    body(stage,lift)
    for s,beat in [(-1,6),(1,11)]:
        hx,hy,arc,spread=key(f,[(0,28,104,0,0),(beat-4,28,104,0,0),
         (beat-2,32,89,2,-1),(beat-1,31,93,2,0),(beat,28,106,0,2),
         (beat+1,28,105,0,1),(13,26,105,1,-1),(15,30,94,2,-2),
         (18,35,78,3,-3),(20,35,77,2,-2),(21,34,80,2,-1),(22,32,93,1,1),
         (23,30,106,0,3),(24,30,106,0,3),(26,29,101,1,1),
         (28,28,103,0,0),(31,28,105,0,0),(36,28,104,0,0)])
        stretch=round(sin(tau*f/12+s)*1.5) if hy<104 else 0
        hx+=round(7*min(1,max(.25,(hy-72)/24)))
        arm(stage.other(s),round(dy*.7),hx,hy,arc,spread,stretch)
    blink={12:2,13:5,14:3,23:5,24:6,25:2,31:2,32:6,33:1}.get(f,0)
    head(stage.at(dx,dy),(l,r),tuft,blink,gap,16<=f<=21)
    for s,beat in [(-1,6),(1,11)]:
        a=stage.other(s)
        for hit in (beat,23):
            age=f-hit
            if age in (0,1,2):
                size=2 if hit==23 else 0
                x=50+age*2+size
                y=115-age*3
                a.line('g5',x,y,x+5-age,y-3+age)
                a.line('g7',x,y,x+2-age,y-1)
                a.dot('g8',x+2,y-5,x+4,y)
                if hit==23:a.line('g4',x+1,y+4,x+4,y+3)
    return img

def build():
    atlas=Image.new('RGBA',(768,768))
    unique=set()
    for f in range(36):
        cel=draw(f)
        x,y,r,b=cel.getbbox()
        assert min(x,y,128-r,128-b)>=3,(f,cel.getbbox())
        unique.add(cel.tobytes())
        atlas.paste(cel,(f%6*128,f//6*128))
    assert len(unique)==36
    assert len(atlas.getcolors(50))<=49
    assert atlas.getchannel('A').getcolors()==[(n,c) for n,c in atlas.getchannel('A').getcolors() if c in (0,255)]
    OUT.parent.mkdir(exist_ok=True,parents=True)
    atlas.save(OUT,optimize=True)

if __name__=='__main__':build()
