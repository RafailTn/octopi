"""Simpson’s Chimera · a chorus of three · 36 cels at ten drawings per second.

Pixel paths and palettes are authored in this file. Requires NumPy and Pillow.
"""
from pathlib import Path
from math import sin, cos, pi, tau
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parents[1] / 'sprites' / 'simpsons-chimera.png'
RAMPS = {
    'i': '110e24 27152b 462028',
    'g': '52242a 74301c 994416 be601c dc8023 fba735 ffc850 ffe57c fff3bd',
    'l': '472233 60312d 8b4e38 b1714f d19261 f1b879 ffd697',
    'w': '503242 825354 aa7765 d19e88 fccba7 ffe6cc fffae9',
    'e': '89192a bf2620 ef431d ff741a ffb521 fff955',
    's': '14202d 123539 1c5546 327255 48935f 6eb978 a2d588',
    't': '665130 917134 b09547 d4bd5e f5e287 fff8be',
    'r': 'b44057 e86d69 ff9e8d',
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

def goat(p,x,y,bleat,brow):
    d=p.at(x,y)
    # Back horn and neck disappear behind the forward curl of the beard.
    p.tube([(36,76,10),(31,64,10),(x+18,y+13,11),(x+5,y+5,9)],'l0 l1 l2 l3 l4 w4 w5')
    d.tube([(-5,-6,4),(-13,-12,3.8),(-8,-27,3.2),(-2,-24,2.4),
           (1,-24,1.9),(1,-21,1.3),(0,-20,.5)],'g0 g2 g4 g6 g7 g8',rib=4.5)
    d.poly('i1',-5,1,-11,-4,-17,0,-20,6,-14,3,-8,6)
    d.poly('w2',-6,1,-11,-3,-16,0,-19,4,-14,2,-9,4)
    d.poly('w4',-6,0,-11,-2,-15,0,-18,3,-14,1,-10,2)
    d.line('w6',-13,0,-10,-1,-8,0)
    # Three neck locks with coloured reflected light from the lion.
    d.poly('i1',0,4,8,-9,16,-7,22,0,15,-1,22,9,13,8,17,17,11,15,12,26,8,24,3,36,-4,30,-5,23)
    d.poly('w1',0,6,9,-7,16,-6,20,-1,13,-2,19,7,11,5,14,15,10,13,11,22,7,20,3,32,-3,29,-3,22)
    d.poly('w3',1,5,8,1,10,8,9,14,6,13,7,20,2,27,2,31,-1,27,-2,23)
    d.poly('w4',2,3,8,1,8,8,6,12,4,11,4,17,-1,24,0,17)
    d.line('w5',5,5,6,10,2,17,1,21)
    d.line('w6',5,8,4,12,2,15)
    d.line('w4',11,0,14,3,15,5)
    d.line('w3',8,20,6,23,5,28)
    # Blunt muzzle and hinged lower jaw.
    d.poly(INK,-10,5,-4,6,4,6,0,11+bleat,-5,16+bleat,-8,14+bleat,-10,12+bleat)
    d.poly('w1',-10,10+bleat,-5,12+bleat,2,6,-1,12+bleat,-5,15+bleat,-9,13+bleat)
    d.poly('w4',-9,11+bleat,-5,12+bleat,-2,10+bleat,-5,14+bleat,-8,13+bleat)
    d.poly('w1',-6,14+bleat,-4,14+bleat,-5,20+bleat,-8,16+bleat)
    d.line('w5',-6,15+bleat,-6,17+bleat)
    if bleat:
        d.line('r0',-8,11+bleat,-5,10+bleat,-3,10+bleat)
        d.line('w5',-8,11,-7,12)
    d.poly(INK,-12,8,-9,0,-10,-7,-4,-12,5,-12,11,-7,10,-1,4,5,-5,11,-10,11)
    d.poly('w2',-11,7,-8,-1,-9,-6,-4,-11,5,-11,10,-6,9,-1,4,4,-5,10,-10,10)
    d.poly('w4',-11,8,-8,1,-8,-6,-4,-10,4,-10,8,-6,4,1,-1,4,-5,9,-10,9)
    d.poly('w5',-11,7,-8,0,-7,-5,-4,-9,0,-10,3,-8,-2,-3,-5,2,-7,7)
    d.poly('w6',-10,7,-7,0,-6,-6,-4,-8,-4,-5,-5,0,-8,6)
    d.line('w3',-8,-2,-8,2,-10,4)
    d.poly('w1',-5,0,3,-7,9,-6,5,-1,-1,3)
    d.poly('i1',-4,0,2,-4,6,-4,3,0,-1,2)
    if brow<2:
        d.poly('e1',-2,0,1,-3,4,-3,2,0,-1,1)
        d.line('e3',0,0,3,-2)
        d.line('e5',1,-1,2,-2)
    d.line('w5',-4,-1+brow,1,-6+brow,6,-7+brow)
    d.line('w6',-2,-3+brow,2,-6+brow)
    d.line('w4',-2,3,3,1,5,-1)
    d.line('w5',-6,6,-3,4,-1,4)
    d.poly('w2',-11,7,-8,8,-5,7,-7,10,-10,10)
    d.line('g0',-11,8,-9,9,-7,8)
    d.dot('w6',-9,7,-7,6)
    d.poly(INK,5,-8,14,-11,23,-7,19,-6,13,-2,7,-3)
    d.poly('w3',5,-7,13,-10,21,-7,15,-6,10,-3,7,-3)
    d.poly('w5',5,-7,14,-9,20,-7,13,-7,8,-5)
    d.line('w6',8,-7,13,-9,16,-8)
    d.line('w0',10,-4,15,-6,17,-6)
    d.line('r0',12,-5,14,-6)
    # Scalloped keratin bands in the long front horn.
    d.tube([(1,-10,4.4),(10,-29,4.2),(25,-30,2.9),(31,-16,.6)],
           'g0 g1 g2 g3 g4 g6 g7 g8',INK,rib=5.1)
    d.line('g7',5,-20,10,-24,16,-26)
    d.line('g8',9,-23,12,-24)
    d.line('g6',18,-26,22,-24,25,-22)
    d.line('w6',-3,-9,-6,-4)
    d.line('w5',-3,-6,-5,-3,-5,1)
    d.line('w4',6,-1,6,2,2,5,-2,7)
    d.line('w2',7,0,6,4,0,9)
    d.line('w6',3,2,1,3)
    d.dot('w6',-7,1,-8,3)
    d.line('g2',-8,-13,-6,-12,-4,-12)
    d.line('g4',-5,-21,-3,-23,0,-22)
    d.line('g8',-7,-18,-6,-20)

def snake(p,x,y,openjaw,flick):
    # The belly follows the outer curve in the lower S and emerges under
    # the chin. Its short crossbars stay normal to the neck line.
    neck=[(95,83,8.5),(112,79,8.6),(123,60,7.8),(108,50,6.6),
          (93,41,6.4),(x-22,y+7,5.5),(x-11,y+1,4.6),
          (x-8,y-1,4.7),(x-4,y-2,5),(x,y,4.7)]
    p.tube(neck,'s0 s1 s2 s3 s4 s5 s6')
    belly=[(100,84,3.3),(117,76,3.1),(122,60,2.9),(109,48,2.5),
           (100,42,2.1),(x-20,y+10,1.8),(x-10,y+4,2.2),
           (x-5,y+1,2),(x-3,y+1,2.2),(x,y+3,1.8)]
    p.tube(belly,'t',None,rib=4.5)
    p.tube([(102,76,1.25),(114,69,1.6),(116,61,1.4),(105,53,.42)],'s1 s3 s4 s5',None)
    for u,v in [(109,51),(112,54),(114,58),(114,63),(111,69),(108,73),(104,76)]:
        p.line('s2',u-4,v+1,u-2,v+2,u+1,v+1)
        p.line('s4',u-3,v,u-2,v+1,u,v)
        p.dot('s5',u-2,v)
    p.line('s4',107,72,109,71,110,69)
    p.line('s3',109,54,112,58,112,61)
    p.line('t4',115,58,116,62,116,65)
    p.line('t1',114,67,117,68)
    p.line('t1',112,71,115,72)
    p.line('t1',110,74,112,76)
    p.line('t1',106,77,109,79)
    p.line('t5',115,61,115,63)
    p.line('s5',110,67,111,65)
    p.dot('s6',111,65,112,63,110,58)
    d=p.at(x,y)
    d.line('s4',-14,0,-13,-2,-10,-3)
    d.line('s3',-10,0,-8,-2,-5,-3)
    d.line('s5',-12,-1,-10,-1)
    d.dot('s6',-12,-1,-9,-3)
    j=openjaw
    d.poly(INK,-5,0,8,3,8,7+j,11,8+j,10,12+j,6,12+j,0,8+j)
    d.poly('e0',-3,2,5,3,7,8+j,10,9+j,9,11+j,6,11+j,0,8+j)
    d.poly('i1',-3,2,6,3,5,6+j,8,9+j,4,8+j,1,6+j)
    d.poly('t1',-4,2,0,6+j,5,10+j,10,10+j,8,12+j,5,12+j,1,9+j)
    d.line('t4',-3,3,1,8+j,5,11+j,8,11+j)
    d.line('e2',2,7+j,5,9+j,8,9+j)
    d.dot('r2',5,8+j,6,8+j)
    if flick:
        d.line('e1',5,8+j,10,9+j,12,10+j,14,12+j)
        d.line('r1',8,9+j,12,10+j,15,8+j)
    d.poly(INK,-9,-2,-5,-7,1,-7,6,-5,10,-1,14,4,12,6,4,5,-4,3)
    d.poly('s2',-8,-2,-4,-6,1,-6,6,-4,10,0,13,4,11,5,4,4,-5,2)
    d.poly('s4',-7,-3,-4,-5,2,-5,7,-2,10,1,12,4,5,3,-3,1)
    d.poly('s5',-6,-4,-3,-5,2,-4,7,-2,8,0,2,-1,-3,0)
    d.line('s6',-7,-3,-4,-4,-1,-4)
    d.poly('s1',-3,-3,3,-2,7,1,4,3,-1,1)
    d.line('t4',-3,-3,1,-3,6,0)
    d.line('t5',0,-3,3,-2)
    d.poly('e1',0,-2,4,0,3,1,1,1)
    d.dot('e5',1,-1,2,0,3,0)
    d.poly('t3',-5,1,1,2,6,3,12,4,11,5,5,5,-1,3)
    d.line('t5',0,2,6,4,11,4)
    d.line('t4',7,5,7,8)
    d.line('w6',7,5,7,7)
    d.line('w5',11,5,10,7)
    d.dot('s0',9,2,10,2)
    d.line('s6',6,-1,8,1)

def foot(p,front):
    # The forward pads and their ivory tips keep a constant contact row.
    x,y=(31,113) if front else (48,96)
    a=p.at(x,y)
    a.bead(0,0,12 if front else 9,6,'g0 g1 g2 g3 g4 g5 g6 g7',None)
    r=9 if front else 7
    a.poly('g4',-r,-4,-5,-6,5,-6,r,-3,r,0,-r,0)
    a.poly('g5',-6,-4,-4,-7,4,-7,7,-4,4,-2,-3,-2)
    a.poly('g6',-4,-6,-1,-9,3,-7,4,-4,-2,-3)
    a.line('g7',-2,-7,0,-8,1,-7)
    for j in range(4):
        t=(-11,-4,4,11)[j] if front else (-8,-3,3,8)[j]
        v=(2,4,4,2)[j] if front else (1,2,2,1)[j]
        a.tube([(t*.53,-2,4.4 if front else 3.2),(t*.72,-1,4.6 if front else 3.5),
            (t,0,4 if front else 3),(t,v,3.4 if front else 2.8)],'g0 g2 g3 g4 g5 g6 g7',None)
        a.line('g2',t-3,v+1,t-3,v-1,t-2,v-3)
        a.line('g3',t+3,v+1,t+3,v-2,t+1,v-4)
        a.line('g6',t-1,v-1,t,v-3,t+1,v-3)
        a.poly('i1',t-3,v+1,t,v-1,t+3,v+1,t+2,v+5,t,v+7,t-2,v+5)
        a.poly('w2',t-2,v+1,t,v,t+2,v+1,t+1,v+4,t,v+6,t-1,v+4)
        a.poly('w4',t-2,v+1,t,v,t+1,v+1,t,v+5)
        a.line('w6',t-1,v+1,t,v,t,v+3)
        a.line('g7',t-1,v-2,t+1,v-2)

def haunch(d,bend):
    d.tube([(28,71+bend,11),(42,66+bend,12),(50,80,7.7),(48,93,4.4)],'g0 g1 g2 g3 g4 g5 g6')
    d.bead(43,80+bend,7,9,'g0 g1 g2 g3 g4 g5 g6',None)
    d.line('g6',39,79+bend,42,75+bend,45,75+bend)
    d.line('g3',42,82+bend,45,85+bend,46,89)
    d.line('g7',41,77+bend,43,76+bend)
    d.line('g5',46,79+bend,47,83+bend,47,86)
    d.line('g2',41,82+bend,42,85+bend,44,87)
    foot(d,False)
    d.tube([(22,77+bend,11),(28,86+bend,12),(36,92+bend,8),(31,110,6.6)],
           'g0 g1 g2 g3 g4 g5 g6 g7')
    d.bead(28,92+bend,9,11,'g0 g1 g2 g3 g4 g5 g6 g7',None)
    d.poly('g4',22,94+bend,27,87+bend,33,90+bend,32,97+bend,30,103,26,98+bend)
    d.poly('g6',25,93+bend,28,89+bend,31,91+bend,32,94+bend,30,99+bend,28,98+bend)
    d.line('g7',27,94+bend,29,91+bend,30,94+bend)
    d.line('g5',34,95+bend,33,100,31,104)
    d.line('g6',31,101,28,105,28,109)
    d.line('g3',24,98+bend,27,102,27,105)
    d.line('g2',25,97+bend,28,100+bend)
    d.line('g6',27,93+bend,27,96+bend,30,99+bend)
    d.line('g4',25,95+bend,26,98+bend,28,100+bend)
    d.line('g7',32,94+bend,32,97+bend)
    d.line('g3',34,97+bend,33,102,34,106)
    d.line('g4',28,100+bend,30,103,30,106)
    foot(d,True)

def lock(d,a,b,c,w,lit=0,dark=0):
    """Build a lance-shaped lock, then chisel a central ridge toward the tip."""
    x,y=a
    xx,yy=b
    u,v=c
    dx=u-x
    dy=v-y
    size=max(1,(dx*dx+dy*dy)**.5)
    nx,ny=-dy/size,dx/size
    def mark(t,r):
        return ((1-t)**2*x+2*t*(1-t)*xx+t*t*u+r*w*nx,
                (1-t)**2*y+2*t*(1-t)*yy+t*t*v+r*w*ny)
    def shade(k):return 'g'+str(max(0,min(8,k+lit-dark)))
    d.poly('i1',*a,*mark(.25,1),*mark(.53,1.08),*mark(.76,.67),*c,
           *mark(.78,-.7),*mark(.51,-1.07),*mark(.27,-1),*mark(.04,-.48))
    d.poly(shade(1),*a,*mark(.25,.83),*mark(.57,.87),*mark(.77,.49),*mark(.95,0),
           *mark(.67,-.73),*mark(.38,-.9),*mark(.12,-.6))
    d.poly(shade(3),*mark(.04,-.14),*mark(.2,.52),*mark(.48,.62),*mark(.72,.42),*mark(.91,0),
           *mark(.65,-.45),*mark(.41,-.69),*mark(.2,-.55))
    d.poly(shade(5),*mark(.03,-.12),*mark(.22,.25),*mark(.43,.42),*mark(.74,.12),*mark(.83,0),
           *mark(.52,-.4),*mark(.33,-.48),*mark(.13,-.25))
    d.poly(shade(6),*mark(.14,-.12),*mark(.28,.11),*mark(.42,.16),*mark(.7,.04),
           *mark(.46,-.24),*mark(.32,-.32))
    d.line(shade(7),*mark(.2,-.13),*mark(.33,-.13),*mark(.48,-.04))
    if w>=6:
        d.line(shade(4),*mark(.2,.49),*mark(.45,.65),*mark(.65,.52))
        d.line(shade(2),*mark(.4,-.79),*mark(.61,-.58))
        d.dot(shade(8),*mark(.31,-.15))

def mane(p,f,spread,heat):
    # Outer silhouette first. Every lock has a separate sweep and tip.
    q=round(2*sin(f*tau/18))
    p.poly(INK,-31,47,-25,37,-12,30,16,30,29,44,37,59,32,79,22,93,12,105,1,112,-15,105,-28,89,-35,68)
    p.bead(0,68,31,34,'g0 g0 g1 g2 g3',None)
    for s in (-1,1):
        a=p.other(s)
        z=s*q
        lock(a,(4,76),(22,94),(11+z,107),6,0,2)
        lock(a,(12,62),(35,73),(29+spread,94),9,0,1)
        lock(a,(16,49),(33,46),(39+spread,64+z),7,0,1)
        lock(a,(12,43),(30,36),(38+spread,50+z),6,0,1)
        lock(a,(13,59),(34,57),(36+spread,80+z),8,heat,1)
    lock(p,(0,70),(-5,96),(-4+q,111),9,0,2)
    lock(p,(2,72),(10,95),(2+q,107),7,0,1)
    lock(p,(-3,79),(-3,97),(-2+q,104),6,heat,0)
    # Parting winds up like a flame. The locks fall out of phase on release.
    lock(p,(-4,49),(-17,37),(-12+q,24-spread),7,heat,1)
    lock(p,(-3,41),(-9,27),(3+q,19-spread),6,heat,0)
    lock(p,(2,44),(3,28),(15+q,23-spread),7,heat,0)
    for s in (-1,1):
        a=p.other(s)
        z=s*q
        lock(a,(4,47),(13,30),(25+spread,29+z),6,heat,1)
        lock(a,(8,46),(20,31),(33+spread,41+z),6,heat)
        # Velvet cup of the ear, edged in fur.
        a.poly('i1',9,54,10,47,14,43,20,42,23,44,23,50,20,55)
        a.poly('g4',11,51,13,46,16,44,21,44,21,50,19,53)
        a.poly('l0',14,50,16,46,20,45,20,49,17,53)
        a.line('g7',11,50,14,46,17,44,20,44)
        a.line('g3',16,49,19,47)
        lock(a,(8,55),(24,48),(35+spread,62+z),6,heat)
        lock(a,(8,60),(25,57),(30+spread,77+z),7,heat)
        lock(a,(9,66),(25,70),(21+spread,87+z),7,heat)
        lock(a,(7,72),(17,81),(13+spread,96+z),7,heat)
        lock(a,(2,78),(11,88),(6+spread,100+z),5,heat,1)
        lock(a,(0,52),(7,37),(20,37+z),5,heat)
    lock(p,(0,81),(-1,94),(1+q,103),5,heat,0)

def lion(p,gap,blink,heat):
    b=84+gap
    p.poly('i1',-16,59,-12,51,0,49,12,52,15,62,9,73,6,b-2,3,b+1,-4,b+1,-8,b-3,-11,72)
    p.poly('g2',-13,60,-11,53,0,50,11,53,13,61,9,70,6,b-3,3,b,-3,b,-7,b-4,-10,72)
    p.poly(INK,-9,67,-5,70,4,70,8,66,7,b-7,4,b-4,-5,b-4,-8,b-7)
    if gap>1:
        for s in (-1,1):
            a=p.other(s)
            a.poly('i2',5,73,8,71,7,b-8,3,b-5,5,b-11)
            a.line('g2',8,74,8,b-8,6,b-4)
            a.line('e0',6,b-10,6,b-7,4,b-6)
            a.line('g4',9,74,9,b-11,7,b-6)
    p.poly('e0',-6,b-9,-3,b-11,4,b-11,6,b-8,4,b-5,-4,b-5)
    p.poly('e1',-5,b-8,-2,b-11,2,b-11,5,b-8,3,b-6,-3,b-6)
    p.line('e2',-4,b-8,-2,b-10,1,b-10,3,b-8)
    p.dot('r2',-2,b-9,-1,b-9)
    p.poly('g5',-6,b-6,-3,b-4,2,b-4,5,b-6,4,b-2,1,b,-3,b-1)
    p.line('g8',-4,b-4,-2,b-3,2,b-3,4,b-4)
    for s in (-1,1):
        a=p.other(s)
        a.poly('g4',0,54,6,51,12,54,14,61,12,65,8,70,0,69)
        a.poly('g5',0,54,5,52,11,56,11,61,6,66,0,65)
        a.poly('g7',0,56,4,52,8,55,4,58,1,64)
        a.poly('g1',2,62,7,57,14,55,12,62,8,66,4,66)
        a.poly('i1',2,63,8,58,13,57,10,62,7,65,4,65)
        if blink<3:
            a.poly('e1',3,63,9,59+blink,11,59+blink,9,63,7,65,4,65)
            a.poly('e3',4,63,9,60+blink,9,62,7,64,5,64)
            a.line('e4',5,63,8,61+blink)
            a.line('e5',6,63,8,62)
            if heat:
                a.line('w6',5,63,8,61)
                a.line('e5',3,63,5,63)
        a.poly('g4',0,59,6,53+blink,14,54+blink,17,56+blink,12,56+blink,6,59+blink,2,63)
        a.poly('g6',0,59,6,54+blink,12,54+blink,14,55+blink,8,56+blink,3,61+blink)
        a.line('g8',2,59+blink,6,56+blink,9,55+blink)
        a.poly('g6',9,64,12,61,12,65,9,69,6,67)
        a.line('g7',9,66,11,63)
        a.line('g3',4,65,9,66,12,64)
        a.line('w3',1,b-5,4,b-5)
        a.line('w5',4,b-5,5,b-8)
        a.poly('w2',3,71,7,70,5,77,4,78)
        a.poly('w5',4,71,6,71,5,76,4,77)
        a.line('w6',4,72,4,75)
        if gap>=4:
            a.line('w5',4,74,4,77,3,79)
            a.dot('w6',4,76)
        # Supersized whisker pads, then the dark velvet nose.
        a.poly('g3',0,65,6,65,10,68,8,72,4,74,0,71)
        a.poly('g6',0,66,6,66,9,68,7,72,4,73,0,71)
        a.poly('g7',0,66,5,66,8,68,7,70,4,72,1,71)
        a.poly('g8',1,66,4,66,7,68,5,70,2,70)
        a.dot('g4',5,68,6,70,7,69)
        a.line('g7',0,60,1,63,3,65)
    p.poly('g1',-5,66,4,66,1,70,-2,70)
    p.poly('e0',-4,67,3,67,0,70,-1,70)
    p.line('i1',-4,67,-1,70,0,70,3,67)
    p.line('l4',-2,67,1,67)
    p.line('g8',-3,65,2,65)
    p.line('g7',-3,55,0,57,3,55)
    p.line('g5',-4,54,-1,55,1,55,4,53)

def draw(f):
    img=Image.new('RGBA',(128,128))
    stage=Pen(img)
    clock=tau*f/36
    sway=round(3*sin(clock*2))
    # A separate tail behind the goat and the raised serpent.
    stage.tube([(23,84,4.7),(4,83,3.6),(5,66+sway,3.2),(15,62+sway,3.5),
        (29,58+sway,3.3),(25,45,2),(18,50,.6)],'g0 g1 g2 g3 g4')
    dx,dy,spread,gap=key(f,[(0,0,0,0,0),(5,-1,1,0,-1),(8,-2,2,0,-1),
          (12,1,0,0,0),(16,2,2,0,-1),(18,1,4,0,-2),(20,0,5,-1,-2),
          (22,0,-1,2,4),(24,0,-6,5,10),(26,0,-6,5,10),
          (28,0,-3,3,7),(30,0,2,1,1),(32,0,1,0,-1),(36,0,0,0,0)])

    gx,gy,bleat=key(f,[(0,26,34,0),(2,28,37,0),(4,24,33,1),(5,24,32,4),
         (7,25,32,4),(9,27,36,1),(12,26,35,0),(17,28,34,0),
         (20,29,38,0),(23,24,34,3),(26,25,32,3),(31,28,36,0),(36,26,34,0)])
    goat(stage,gx,gy,bleat,2 if f in (2,18,19,30) else 0)
    sx,sy,j=key(f,[(0,105,25,1),(5,104,28,0),(8,101,28,0),(11,103,19,2),
         (13,108,17,4),(14,109,20,4),(16,109,29,1),(18,105,32,0),
         (21,103,27,1),(24,108,18,4),(27,108,21,4),(31,104,28,0),(36,105,25,1)])
    snake(stage,sx,sy,j,f in (13,14,15,24,25,26))
    for s in (-1,1):haunch(stage.at(64,0).other(s),round(dy*.46))
    d=stage.at(65+dx,dy)
    heat=int(22<=f<=28)
    mane(d,f,spread,heat)
    lion(d,gap,3 if f in (8,19,20,31) else 0,heat)
    # One dark pixel around the outside ties the pads and fur tips together.
    silhouette=img.getchannel('A').filter(ImageFilter.MaxFilter(3))
    outline=Image.new('RGBA',img.size)
    outline.paste(COLORS[INK],(4,90,124,125),silhouette.crop((4,90,124,125)))
    outline.alpha_composite(img)
    return outline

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
