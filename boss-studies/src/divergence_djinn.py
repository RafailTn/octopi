"""Divergence Djinn · out of the bottle · 36 cels at ten drawings per second.

Pixel paths and palettes are authored in this file. Requires NumPy and Pillow.
"""
from pathlib import Path
from math import sin, cos, pi, tau
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parents[1] / 'sprites' / 'divergence-djinn.png'
RAMPS = {
    'i': '110e24 22172b 312035',
    's': '1a1927 292427 443526 685124 99702a c99b33 eabe56 ffe689 fff6d9',
    'g': '18202b 283028 41451b 626c18 89921f a7b42a c5cf35 e1e850 f8fa9b',
    'h': '2d213e 47355f 685083 8f71a2 b59ccb d7bfe2 f2def7 fff7ff',
    'm': '132031 14312c 1a421e 325916 537615 8d9f13 b3cb23 e9f349 fcf986',
    'a': '501935 9b3324 e5651f ffba35 fffaaf',
    'b': '735137 a36532 c08736 f7bf57',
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

def lamp(p,heat):
    # The bowl stays locked to the floor while the spout catches a glint.
    a=p.at(50,116)
    a.tube([(-5,-1,1.3),(-11,-11,1.1),(-16,1,1.2),(-7,2,.8)],'s',INK)
    a.poly(INK,-8,-2,-4,-3,-2,-5,-1,-9,1,-9,2,-5,4,-3,8,-2,11,-4,15,-4,12,-2,7,3,3,5,6,8,-6,8,-3,5,-8,2)
    a.poly('s3',-8,-2,-3,-2,-1,-5,2,-5,4,-2,8,-1,13,-3,8,2,2,5,3,6,5,7,-5,7,-2,5,-7,2)
    a.poly('s4',-7,-2,-1,-3,5,-1,11,-2,6,2,1,4,-5,2)
    a.poly('s5',-6,-1,-1,-3,5,-1,9,-2,5,1,0,3,-4,1)
    a.poly('s6',-4,-1,-1,-2,3,0,0,1,-3,1)
    a.line('s7',-3,-1,0,-1,2,0)
    a.line('s8',-2,-1,-1,0)
    a.line('s6',8,-1,11,-3,14,-3)
    a.line('s4',-3,-3,-1,-5,1,-5,4,-3)
    a.line('s5',0,-7,0,-4)
    a.line('s6',-1,-5,1,-5)
    a.line('s6',-3,7,-1,6,1,6,3,7)
    a.dot('s8',0,-7,-1,6)
    if heat:
        a.line('m6',10,-3,13,-3)
        a.dot('m8',12,-3,13,-4,11,-3)
        a.line('m7',0,-2,4,-1)
        if heat==2:
            a.line('m8',12,-6,12,0)
            a.line('s8',10,-3,14,-3)

def genie_smoke(p,dx,dy,f,charge):
    # The waist, rising vapour and wick are one continuous silhouette.
    # Advect all the folds through the same stream, pinned at both ends.
    t=tau*f/36
    def flow(x,y):
        u=max(0,min(1,(y-55)/57))
        wave=sin(pi*u)
        return p.xy(x+dx*(1-u)+wave*(4.4*sin(2*t-5*u)+1.4*cos(t+u*5)),
                    y+dy*(1-u)**1.55+wave*(2.5*cos(2*t-4*u)+(x-54)*.078*sin(2*t-2*u)))
    def brush(c,*pts,stroke=False):
        seq=arc(list(pairs(pts)),10)
        pixels=[flow(x,y) for x,y in seq]
        if stroke:p.d.line(pixels,COLORS[c])
        else:p.d.polygon(pixels,COLORS[c])

    # The inside edge of the first curl carries on into the negative space
    # beneath the belt. The second, narrower turn leads back to the lamp.
    brush(INK, 46,51, 36,56,35,67,45,71,
        30,65,21,74,25,81, 26,74,34,73,39,78,
        46,84,54,76,58,77, 45,82,30,79,31,91,
        32,105,58,94,66,103, 70,108,58,106,63,113,
        62,108,76,110,71,100, 67,92,44,96,44,91,
        44,87,68,95,78,79, 84,67,67,63,67,52,
        59,55,52,55,46,51)
    brush('m2',46,53, 38,58,35,67,49,72,
        39,70,30,66,26,77, 31,71,37,75,41,78,
        49,83,56,72,61,77, 53,84,31,79,32,91,
        33,103,58,93,67,103, 72,108,59,107,63,112,
        61,108,74,109,70,101, 66,93,43,97,43,91,
        43,85,68,94,77,79, 83,68,66,62,66,53,
        56,58,51,58,46,53)
    # A lit curl breaks away from the back and turns under the shoulder.
    brush('m3',53,70, 32,76,29,60,37,57, 27,57,28,66,32,69,
          36,74,48,75,53,70)
    brush('m5',48,72, 32,73,28,58,37,57,
          29,57,28,66,35,70, 39,72,43,73,48,72)
    brush('m7',31,65, 29,60,34,57,37,57, 33,57,31,62,31,65)
    brush('m3',45,56, 38,62,45,68,57,69,
        72,71,80,81,53,88, 85,88,79,68,65,60,
        58,61,51,61,45,56)
    brush('m4',44,57, 39,66,53,65,63,71,
        73,76,63,86,49,87, 67,88,78,78,70,69,
        62,60,51,68,44,57)
    brush('m5',44,58, 42,68,62,62,66,75,
          59,67,43,72,41,63, 41,61,42,59,44,58)
    brush('m6',43,58, 40,68,54,64,61,71, 51,67,36,68,43,58)
    brush('m7',42,60, 39,66,49,66,54,68, 46,67,39,67,42,60)
    # Inner crest of the upper wave. The dark underside merges into the trunk.
    brush('m3',25,80, 26,65,42,73,51,72, 56,71,62,71,64,76,
          56,72,50,82,43,79, 34,75,31,70,25,80)
    brush('m5',25,80, 27,66,40,73,47,73, 52,73,60,69,63,76,
          55,71,50,81,42,77, 33,72,29,73,25,80)
    brush('m6',25,80, 29,62,44,80,55,72, 44,82,32,65,25,80)
    brush('m7',26,76, 29,69,34,70,40,72, 33,71,29,72,26,76)
    brush('m6',43,77, 49,76,59,67,62,75, 58,71,53,78,43,77)
    brush('m4',68,75, 67,84,48,81,42,83, 29,84,29,98,46,98,
          52,98,65,97,69,105, 70,94,44,97,41,92,
          37,86,65,92,68,75)
    brush('m5',66,77, 60,85,35,78,33,90, 32,98,47,98,53,97,
          39,96,35,92,42,87, 49,83,61,86,66,77)
    brush('m6',64,79, 55,85,29,78,34,94, 31,85,53,89,64,79)
    brush('m7',34,92, 33,86,40,83,49,83, 41,85,36,86,34,92)
    brush('m5',51,86, 64,87,78,79,72,70, 82,78,66,88,51,86)
    brush('m6',59,85, 67,83,73,78,73,74, 74,81,66,84,59,85)
    brush('m5',38,89, 36,99,64,91,69,102, 61,95,33,102,38,89)
    brush('m6',37,90, 36,99,58,92,67,99, 56,95,33,101,37,90)
    brush('m7',38,91, 39,96,51,95,58,96, 46,96,38,97,38,91)
    brush('m5',65,97, 75,102,71,107,65,108, 72,105,68,99,65,97)
    brush('m6',54,96, 69,94,78,106,65,108,
          74,104,67,97,54,96)
    brush('m6',68,107, 66,108,60,108,63,112,stroke=True)
    # One wisp unwinds with the current. Its taper follows the roll.
    brush('m3',43,84, 31,84,30,78,23,82, 16,86,23,93,26,89,
          23,96,14,87,21,81, 28,75,37,83,43,84)
    brush('m6',40,84, 31,84,29,78,22,82,
          19,84,19,88,22,90, 16,87,20,78,27,79,
          33,80,35,82,40,84)
    brush('m7',20,84, 22,79,26,79,31,81, 25,80,23,81,20,84)
    brush('m7',34,93, 36,97,42,98,49,98,stroke=True)
    brush('m8' if charge else 'm7',63,98, 68,99,71,102,69,105,stroke=True)
    # Draw the returning current into the lit side of the main column.
    brush('m4',45,63, 54,67,62,64,69,76,
          65,66,59,64,53,64, 51,64,47,63,45,63)
    brush('m5',50,65, 57,66,66,70,68,76,
          67,70,61,65,50,65)
    brush('m6',43,62, 47,66,55,66,60,70,stroke=True)
    brush('m7',42,63, 44,66,46,66,49,67,stroke=True)
    brush('m3',55,71, 66,70,62,81,56,81,
          50,81,50,77,54,76, 52,80,58,79,58,77,
          59,75,56,74,55,71)
    brush('m5',54,72, 65,71,62,80,55,80,
          51,80,51,78,54,76, 52,80,59,79,59,77,
          60,74,54,73,54,72)
    brush('m6',44,76, 49,77,55,67,61,75,
          55,70,52,79,44,76)
    brush('m7',51,74, 57,70,64,75,57,79,stroke=True)
    brush('m6',53,77, 51,81,60,80,61,77,stroke=True)
    brush('m6',36,72, 40,72,45,77,50,75,stroke=True)
    brush('m7',28,73, 33,69,31,72,36,72,stroke=True)
    brush('m7',66,81, 69,79,69,76,67,73,stroke=True)
    brush('m5',73,81, 71,87,56,88,48,88,stroke=True)
    brush('m6',46,84, 37,86,33,90,39,95,stroke=True)
    brush('m7',38,87, 42,84,48,84,51,84,stroke=True)
    brush('m6',32,91, 33,98,45,100,54,97,
          41,101,32,97,32,91)
    brush('m5',36,96, 41,100,50,100,56,98,stroke=True)
    brush('m4',46,98, 56,97,67,100,68,105,
          66,99,59,97,46,98)
    brush('m7',61,98, 65,99,68,99,69,102,stroke=True)
    if charge:
        brush('m8',36,87, 40,83,53,84,57,82,stroke=True)
        brush('m7',57,96, 64,96,71,99,70,104,stroke=True)

def silk(p,f,charge):
    t=f*tau/18
    w=round(4*sin(t-1))+charge
    v=round(4*cos(t))-charge*2
    # Two ends of the same knotted sash. Light follows lengthwise folds.
    def swath(c,*coords):
        ps=arc(list(pairs(coords)),10)
        p.poly(c,*(v for pt in ps for v in pt))
    x,y=96+w,82+v
    swath(INK,61,53, 72,46,90+w,50+v,90+w,62+v,
          80+w,54+v,77,64,67,61, 64,60,62,57,61,53)
    swath('h3',63,54, 72,47,87+w,51+v,89+w,60+v,
          80+w,54+v,76,63,67,60, 65,59,63,56,63,54)
    swath('h5',65,54, 79,45+v,87+w,55+v,89+w,60+v,
          79+w,50+v,76,59,65,54)
    swath('h7',70,53, 79,48+v,85+w,54+v,87+w,57+v,
          80,52+v,78,53,70,53)
    swath('h1',66,55, 74,58,86+w,49+v,85+w,66+v,
          80,56,70,65,66,55)
    swath('h4',67,56, 74,58,83+w,50+v,84+w,63+v,
          78,56,73,63,67,56)
    swath('h6',70,57, 75,56,82+w,53+v,83+w,60+v,
          80,56,74,59,70,57)
    swath(INK,60,54, 78,54,x+9,y-22,x+9,y-1,
          x+3,y-9,x-7,y+6,x-16,y+5, x-6,y-9,60,76,60,54)
    swath('h2',62,55, 76,54,x+8,y-22,x+8,y-4,
          x+1,y-7,x-5,y+3,x-14,y+3, x-6,y-9,60,73,62,55)
    swath('h4',64,56, 74,57,x+9,y-20,x+7,y-4,
          x,y-12,x-1,y+1,x-13,y+2, x-4,y-11,64,74,64,56)
    swath('h5',64,56, 76,59,x+4,y-21,x+6,y-6,
          x+1,y-13,x-4,y,x-12,y+1, x+1,y-11,65,70,64,56)
    swath('h2',64,56, 73,66,x+1,y-19,x-5,y-3,
          x-4,y-15,68,70,64,56)
    swath('h6',65,57, 74,66,x+4,y-21,x-4,y-3,
          x-2,y-14,73,70,65,57)
    swath('h7',69,61, 76,66,x-3,y-17,x-2,y-9,
          x-6,y-16,76,68,69,61)
    swath('h6',69,58, 78,60,x+6,y-21,x+6,y-6,
          x+3,y-17,76,63,69,58)
    swath('h6',63,58, 69,71,x-4,y-13,x-11,y,
          x-7,y-10,63,72,63,58)
    swath('h3',67,61, 78,71,x-2,y-14,x-9,y+1,
          x-3,y-13,77,74,67,61)
    swath('h3',71,58, 80,62,x+4,y-15,x+3,y-6,
          x+2,y-15,74,64,71,58)
    swath('h7',69,59, 78,65,x+2,y-16,x+1,y-7,
          x,y-15,74,65,69,59)

def belt(p):
    p.poly(INK,43,47,51,50,62,54,71,49,73,55,67,61,51,64,43,61,41,56)
    p.poly('h2',43,48,53,52,61,55,70,50,71,54,64,58,51,60,43,56)
    p.poly('h4',43,49,56,54,66,54,59,57,51,57,44,54)
    p.line('h6',44,50,49,53,55,55)
    p.line('h7',47,52,50,53)
    p.line('h5',44,53,49,55)
    p.poly('s3',43,54,49,57,59,57,65,54,61,61,51,63,45,61)
    p.poly('s4',44,56,50,58,59,57,57,60,49,61,45,59)
    p.line('s6',45,57,50,58,55,58)
    p.line('s5',48,60,51,61,55,60)
    p.line('s2',44,58,49,61,56,62,62,60)
    p.line('s4',46,60,52,62,58,61)
    p.line('s6',47,57,50,59,54,59)
    p.line('s7',48,58,50,58)
    p.poly('h2',66,55,73,54,79,58,74,59,69,58,72,63,66,60)
    p.poly('h4',66,56,72,55,78,58,72,57,69,58,70,61,66,59)
    p.line('h6',67,56,71,56,75,58)
    p.line('h5',67,58,71,62)
    p.bead(64,55,4,5,'s')
    p.line('s7',63,52,62,54,62,56)
    p.line('s3',65,51,66,54,65,58)
    p.dot('s8',62,54,47,57)

def torso(p):
    # Serratus, obliques and pectorals all follow the turn of the ribs.
    p.poly(INK,34,19,51,12,74,19,84,24,80,41,70,50,66,56,52,55,43,51,39,39)
    p.poly('g1',35,20,51,14,73,19,83,24,78,40,67,52,61,56,45,50,41,39)
    p.poly('g3',42,30,50,32,55,43,60,53,48,50)
    for j in range(3):
        q=p.at(42+2*j,33+5*j)
        q.poly('g2',-2,-1,6,1,10,7,5,6,0,3)
        q.poly('g4',0,-1,4,1,8,5,4,4,1,2)
        q.line('g6',1,0,3,1,5,3)
        q.dot('g7',2,1)
    for j in range(3):
        a=p.at(57+j,41+5*j)
        a.bead(0,0,5-j//2,3,'g1 g2 g3 g4 g5 g6 g7',None)
        a.bead(9-j,0,4-j//2,3,'g0 g1 g2 g3 g4 g5',None)
        a.line('g1',0,3,5,2,8,3)
    p.bead(77,34,7,8,'g1 g2 g3 g4 g5 g6 g7',None)
    p.bead(54,31,13,10,'g1 g2 g2 g3 g4 g5 g6 g7 g8',None)
    p.poly('g1',42,24,49,24,57,27,64,37,57,31,48,28)
    p.poly('g4',45,26,54,27,58,31,56,36,52,38,47,35)
    p.poly('g6',46,28,52,27,56,29,55,34,51,34,47,32)
    p.poly('g7',48,28,53,28,55,31,51,32,48,31)
    p.line('g8',49,29,52,29,53,30)
    p.line('g5',49,35,54,37,59,36)
    p.line('g2',53,39,58,39,62,37)
    p.line('g5',50,35,54,36,58,35,60,33)
    p.line('g4',45,35,48,37,52,38)
    p.line('g2',48,40,52,43,59,43)
    p.line('g6',54,40,57,39,59,40)
    p.line('g4',63,40,67,39,70,37)
    p.line('g2',46,42,49,45,50,48)
    p.line('g3',67,41,66,46,63,48)
    p.line('g1',56,47,61,46,66,46)
    p.line('g5',57,48,60,48)
    p.line('g7',56,44,58,44)
    p.line('g2',58,52,62,51)
    p.dot('g8',53,30,50,29,55,40)
    p.bead(46,21,10,8,'g1 g2 g3 g4 g5 g6 g7 g8')
    p.line('g6',41,19,44,17,49,17,52,20)
    p.line('g8',44,16,48,16)

def face(p,shock,blink,f):
    w=round(2*cos(tau*f/18))
    # Layered windswept white locks, shaded roots and parted forelock.
    p.tube([(1,-7,7),(-8,-18,6),(-16,-5+w,5),(-22,-16+w,2.9),
            (-25,-19+w,1.9),(-28,-17+w,1.3),(-29,-16+w,.5)],'h')
    p.tube([(-1,-6,5),(-10,-13,4),(-16,-4+w,3.5),(-20,-8+w,2.5),
        (-24,-12+w,2.1),(-18,-16+w,1.1),(-17,-12+w,.5)],'h',None)
    p.tube([(1,-7,7),(15,-17,6),(10,-2,4.4),(18,-4-w,3.7),
        (22,-5-w,2.5),(19,-10-w,1.5),(18,-7-w,.4)],'h')
    for s in (-1,1):
        a=p.other(s)
        a.poly(INK,4,1,7,-4,12,-7,9,2,6,4)
        a.poly('g3',6,1,8,-3,11,-5,8,2)
        a.line('g6',7,-2,10,-4)
        a.line('s2',8,1,9,3,8,6,6,5)
        a.line('s6',8,2,8,4,7,5)
        a.dot('s8',8,3)
    p.poly(INK,-8,-9,-3,-12,5,-10,8,-4,6,5,3,9,-4,9,-8,4)
    p.poly('g2',-7,-8,-2,-11,5,-9,7,-4,5,5,2,8,-4,8,-7,4)
    p.poly('g4',-6,-7,-2,-10,4,-8,5,-3,0,1,-5,-1)
    p.poly('g6',-6,-8,-3,-8,0,-5,4,-7,2,-3,0,-2,-3,-4)
    for s in (-1,1):
        a=p.other(s)
        a.poly('g1',0,0,4,-3,7,-4,5,1,2,2)
        a.poly(INK,0,0,5,-2,5,0,2,2)
        if not blink:
            a.line('a2' if shock else 'a3',1,1,4,-1)
            a.dot('a2',2,1,4,0)
            a.dot('a4',3,0,4,-1)
            if shock:a.line('a4',1,1,5,-1)
        a.line('g7',0,-1,3,-4,5,-5)
        a.line('g5',1,-1,4,-3,6,-3)
        a.poly('g5',2,2,5,1,4,4,2,5)
        a.dot('g7',4,2)
        a.poly('h2',5,4,7,2,6,8,4,11,0,13,1,8)
        a.line('h5',6,4,5,7,3,9)
        a.line('h6',5,5,4,7)
    p.poly('g3',-2,3,0,0,1,4,-1,5)
    p.line('g7',-1,2,-1,4)
    d=p.at(0,shock)
    d.poly('h1',-6,7,-3,9,2,8,5,6,4,12,-1,17,-4,19,-2,14,-5,12)
    d.poly('h4',-5,7,-2,10,1,9,4,8,2,12,-3,17,-2,13)
    d.poly('h6',-3,9,0,10,3,9,1,12,-1,14,-1,12)
    d.line('h7',-2,10,0,11,0,12)
    d.line('h5',-2,14,-3,17)
    p.poly('h2',-11,-9,-10,-14,-15,-18,-8,-17,-5,-15,-3,-19,3,-20,7,-17,10,-11,10,-5,7,-10,4,-7,-1,-4,-6,-10)
    p.poly('h4',-10,-9,-8,-13,-13,-17,-7,-16,-4,-14,-1,-18,4,-18,8,-14,9,-9,7,-11,3,-7,0,-5,-4,-10)
    p.poly('h6',-9,-11,-7,-14,-11,-16,-6,-15,-3,-12,0,-17,4,-17,7,-14,7,-11,5,-13,3,-9,0,-6,-3,-11)
    p.poly('h7',-6,-14,-2,-12,1,-8,0,-12,-2,-14,2,-13,4,-10,5,-14,3,-17,0,-17,-3,-15)
    p.line('h3',-7,-12,-4,-12,-1,-9,0,-6)
    p.line('h5',-2,-15,2,-14,4,-11)
    p.line('h5',2,-18,5,-17,7,-14)
    p.dot('h7',3,-17,7,-13)
    p.tube([(-5,-11,2.2),(-10,-16,3),(-17,-2+w,2.8),(-22,-11+w,.6)],'h2 h3 h4 h5 h6 h7',None)
    p.tube([(-3,-13,1.9),(-10,-23,2.5),(-15,-11+w,2.3),(-18,-18+w,.42)],'h1 h2 h4 h5 h6 h7',None)
    p.tube([(4,-10,1.5),(15,-19,3.7),(10,-1-w,3.6),(17,-3-w,2.3),
            (22,-5-w,1.7),(17,-9-w,1.1),(17,-6-w,.34)],'h1 h3 h4 h5 h6 h7',None)
    p.line('h6',-16,-9+w,-13,-10+w,-10,-12)
    p.line('h3',-12,-11+w,-9,-14,-8,-14)
    p.line('h7',9,-11,11,-11,12,-9)
    p.line('h5',-4,10,-3,13,-2,14)
    p.line('h4',5,4,4,7,3,9)
    p.line('h6',-5,4,-4,7,-2,9)
    p.dot('h7',-4,4)
    # Keep a hairline shadow between the ivory grin and the silver locks.
    p.dot('h5',-4,5)
    p.line('g2',-3,5,1,5)
    p.dot('g1',2,5)
    p.dot(INK,3,5)
    p.line(INK,-4,6,2,6)
    p.dot('g2',3,6)
    p.line('i1',-3,7,2,7)
    p.dot('h1',-4,7)
    p.dot('g1',3,7)
    p.line('s8',-1,6,1,6)
    p.dot('s7',-2,6)
    if shock:
        p.poly('i1',-3,8,2,8,2,9,-3,9)
        p.dot('h1',-4,8,3,8)
        p.dot('s7',-2,7,1,7)
        p.line('a1',-2,9,1,9)
        p.dot('a2',-1,8,0,8)
    else:
        p.dot('i2',-3,7,2,7)
        p.dot('s7',-2,7,0,7)
        p.dot('s8',-1,7)
    d.line(INK,-2,8,1,8)
    d.dot('h1',-3,8,2,8)
    d.line('g3',-2,9,1,9)
    d.dot('g4',-1,9,0,9)

def bracer(d,x,y,u,v):
    # The bronze gauntlet's three hammered bands turn with the wrist.
    aa,bb=u-x,v-y
    ll=max(1,(aa*aa+bb*bb)**.5)
    c,e=aa/ll,bb/ll
    def at(t,n=0):return (x+t*aa-e*n,y+t*bb+c*n)
    d.tube([(*at(0),7.2),(*at(.32),8.5),(*at(.75),7),(*at(.98),5.6)],'s1 s2 s3 b1 b2 s5 s6 s7',INK)
    d.line('s4',*at(-.24,-5),*at(-.1,-3),*at(-.1,2),*at(-.25,5))
    d.line('s6',*at(-.3,-4),*at(-.21,-2),*at(-.24,2))
    for t in (.15,.45,.82):
        width=7 if t<.7 else 6
        d.line('s2',*at(t,-width),*at(t+.13,-2),*at(t+.12,3),*at(t,width))
        d.line('s5',*at(t-.06,-width+1),*at(t+.07,-3),*at(t+.06,3),*at(t-.06,width-1))
        d.line('s7',*at(t,-width+2),*at(t+.07,-3),*at(t+.08,0))
    d.dot('s8',*at(.22,-3),*at(.51,-2),*at(.87,-3))
    d.line('s3',*at(.33,-2),*at(.53,0),*at(.33,2),*at(.14,0),*at(.33,-2))
    d.line('s6',*at(.33,-1),*at(.43,0),*at(.33,1))
    d.dot('s8',*at(.28,0))

def hand(d,curl):
    # Opposed thumb and three long fingers. The talons continue the last
    # phalanx, tapering into the palm as the hands close around the flame.
    k=curl/5
    fingers=[
        ((3,-2),(8,-4),(11+2*k,-5),(13+2*k,1),(13+2*k,4),(13+2*k,6)),
        ((-4,0),(-11,-1),(-15,5),(-14,9-2*k),(-14,11-2*k),(-12,14-2*k)),
        ((-2,2),(-9,6),(-9,11),(-7,15-k),(-6,17-k),(-4,19-k)),
        ((2,2),(2+2*k,7),(4+4*k,10),(6+3*k,12),(7+3*k,14),(7+3*k,17))]
    for j,(start,b,c,end,tip,point) in enumerate(fingers):
        x,y=end
        u,v=tip
        e,g=point
        d.tube([(*start,3.3),(*b,3.2),(*c,2.1),(x,y,1.65),
                (u,v,1.22),(e,g-1,.72),(e,g,.3)],'g0 g2 g3 g4 g5 g6 g7')
        d.poly('h2',x-1,y,x+1,y-1,u+1,v,e,g,u-1,v)
        d.poly('h5',x-1,y,x+1,y,u,v,e,g-1)
        d.line('h7',x,y,u,v)
        d.dot('g7',x-1,y-1)
    d.poly('g1',-8,0,-6,-5,0,-6,6,-4,8,-2,5,1,6,5,3,7,-4,6,-8,3)
    d.poly('g3',-8,1,-6,-4,0,-6,8,-3,6,0,9,2,3,2,4,6,-1,4,-6,5)
    d.poly('g5',-10,1,-6,-3,-1,-5,5,-3,8,-4,5,0,2,1,4,6,1,3,-2,2,-6,5,-5,1)
    d.poly('g6',-8,0,-4,-3,0,-4,5,-3,0,-2,-1,1,-3,2,-4,0)
    d.line('g7',-6,-1,-3,-3,0,-3)
    d.line('g6',3,0,5,-2,9,-3)
    d.line('g4',-7,-1,-3,-1,0,1,4,2)
    d.line('g3',-6,3,-2,1,2,3)
    d.line('g6',-7,5,-5,3,-3,2)
    d.line('g5',2,3,3,6,4+2*k,9)
    d.dot('g8',-2,-3,-5,-1)

def arm(p,side,ex,ey,hx,hy,curl):
    d=p if side<0 else p.at(127,0,-1)
    if side>0:ex,hx=127-ex,127-hx
    x,y=(41,21) if side<0 else (42,29)
    d.tube([(x,y,9),(x-10,y-5,10),(ex+6,ey-5,7.5),(ex,ey,7)],'g')
    d.bead(x-8,y+1,9,7,'g1 g2 g3 g4 g5 g6 g7 g8',None)
    d.bead(round((x+ex)/2)-2,round((y+ey)/2)+3,9,7,'g0 g1 g2 g3 g4 g5 g6 g7',None)
    d.bead(x-2,y,9,8,'g1 g2 g3 g4 g5 g6 g7',None)
    d.line('g7',x-9,y-4,x-5,y-6,x-1,y-6,x+2,y-4)
    d.line('g6',x-9,y-1,x-5,y-2,x-1,y-1)
    d.line('g3',x-10,y,x-5,y+2,x+1,y+3)
    d.line('g2',x-5,y+4,x-2,y+5,x+4,y+5)
    d.dot('g8',x-6,y-5,x-5,y-5)
    d.line('g4',x-12,y+5,x-8,y+7,x-3,y+7)
    d.line('g2',x-10,y+6,x-6,y+9,x-3,y+9)
    d.line('g6',x-14,y+3,x-12,y+2,x-10,y+2)
    d.line('g7',x-12,y+3,x-11,y+3)
    d.line('g6',x-8,y-2,x-4,y-4,x,y-3)
    d.line('g4',x+3,y,x+2,y+2,x-1,y+3)
    d.bead(ex,ey,7,7,'g',None)
    a=round((hx-ex)*.65)+ex
    b=round((hy-ey)*.65)+ey
    d.tube([(ex,ey,6.6),(a,b,7),(hx-4,hy-2,5),(hx,hy,4.7)],'g')
    bracer(d,ex,ey,a,b)
    hand(d.at(hx,hy),curl)

def flame(d,t,k):
    # Sickle of fire around a bright ivory pit.
    s=round(2*sin(pi*t/5))
    d.poly('m1',-k,0,-3,-k,-1,-k-5,s+4,-k-7,s+2,-k-3,k,-4,k+2,1,k-2,k,1,k+3,-5,k,-k-2,3)
    d.poly('m4',-k,0,-2,-k,0,-k-5,s+3,-k-6,s,-k-2,k-1,-3,k+1,2,k-2,k,0,k+2,-5,k,-k-1,2)
    d.poly('m6',-k+1,0,-1,-k,s+1,-k-4,0,-k+1,k-1,-1,k-1,3,1,k+1,-4,k-1,-k,2)
    d.poly('m7',-k+2,1,0,-k+1,1,-k+4,k-2,-1,k-2,3,0,k,-3,k-1)
    d.poly('s8',-2,1,1,-3,1,1,3,2,1,4,-2,3)
    if k>4:
        d.poly('m6',-k,0,-k-2,-5,-k,-4,-k,-8,-k+3,-5,-k+2,1)
        d.poly('m7',k-3,1,k+1,-7,k,-3,k+2,-4,k+1,0,k-2,3)
        d.line('m8',-k+1,-1,-k,-5)
        d.dot('m7',-k-3,-7,k+2,-8,k+3,1)
        d.dot('s8',-k+1,-3,k-1,-1)
    d.dot('m8',-k-2,-k,k+2,-4,-k,6)

def draw(f):
    img=Image.new('RGBA',(128,128))
    stage=Pen(img)
    clock=f*tau/36
    dx,dy,hx,hy=key(f,[(0,0,0,0,0),(5,2,1,1,1),(8,2,4,0,1),(11,1,7,-1,2),
         (14,0,5,-2,1),(16,-1,1,-2,1),(18,-2,0,-2,-1),(20,-2,0,-2,-1),
         (23,-1,1,-1,1),(26,1,4,1,2),(30,2,2,1,0),(36,0,0,0,0)])
    p=stage.at(dx,dy)
    charge=2 if 16<=f<=21 else int(9<=f<=25)
    for s in (-1,1):
        a=p if s<0 else p.at(127,0,-1)
        v=round(3*sin(clock*2+s))
        a.tube([(43,24,2.2),(38,15,2.3),(25+v,11,1.9),(32+v,8,1.1),
            (40+v,6,.8),(37+v,12,.8),(35+v,10,.4)],'m',None)
        a.tube([(26,32,1.9),(18,26,2),(17+v,19,1.6),(27+v,16,1.2),
            (35+v,14,.9),(26+v,12,.65),(25+v,13,.4)],'m',None)
    genie_smoke(stage,dx,dy,f,charge)
    lamp(stage,charge)
    stage.line('m7' if charge else 'm6',63,110,63,112,62,113)

    stage.dot('s8' if charge else 's7',62,113)
    silk(p,f,charge)
    torso(p)
    belt(p)
    for side,marks in [
      (1,[(0,93,42,104,53,0),(6,94,41,97,54,1),(11,91,47,83,56,4),
            (14,93,43,86,54,5),(17,100,36,101,46,5),(20,101,33,105,38,5),
            (23,100,35,104,41,4),(27,96,44,102,57,1),(32,91,42,106,52,1),(36,93,42,104,53,0)]),
      (-1,[(0,20,28,25,42,0),(6,19,32,29,44,1),(11,21,41,41,55,4),
            (14,20,38,38,56,5),(17,16,29,24,44,5),(20,16,23,22,33,5),
            (23,17,28,22,39,4),(27,20,36,27,51,0),(32,20,29,25,41,1),(36,20,28,25,42,0)])]:
        arm(p,side,*key(f,marks))
    face(p.at(70+hx,25+hy),2 if 15<=f<=22 else 0,f in (10,11,27),f)
    if 11<=f<=25:
        x,y,k=key(f,[(11,60,67,3),(13,56,69,5),(14,51,64,6),(15,44,59,6),
           (16,33,51,7),(17,25,41,7),(18,18,33,7),(19,16,26,7),
           (20,15,21,6),(21,15,19,6),(22,18,17,5),(23,22,17,4),
           (24,27,16,3),(25,32,15,2)])
        for s in (-1,1):
            d=stage if s<0 else stage.at(127,0,-1)
            flame(d.at(x,y+(3 if s>0 else 0)),f,k)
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
