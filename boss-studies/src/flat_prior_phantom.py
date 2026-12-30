"""The Hollow Kiln. The flash balance hangs between two long hands."""
from math import sin, cos, tau
from ink import export, paint, keys
# 1–14 lapis to mint, 15–24 moonlit hair, 25–32 pearl and flash
PAL = """
110e24 07172f 092740 073c50 075659 08736b 0b9680 19b393
32d1aa 58e8b8 86f4ce b3ffe0 e3fff2 fbfffa
242048 3b376e 524987 7169a4 9188be ada7d6 cfc4ed e8ddf5 f9f1fb fffef9
32366c 495caf 679af4 83dffb b9fafe e1fffe fff2af fff8eb
"""
SEA=(3,5,7,9,10,7,5)
MOSS=(2,3,4,6,5,3)
FROTH=(4,6,8,10,11,9,7)
HIT=((.13,.25,.15,12),(.45,.52,.25,11),(.63,.76,-.11,12))

def wake(p,f,charge,burst):
    # The lower body divides and reunites as the mantle turns. The longest
    # taper lags the shoulder by almost one half cycle.
    a=tau*f/36
    u=sin(a)*4+charge*6
    v=sin(a-1)*6-burst*5
    w=cos(2*a+.5)*7-6*charge
    g=8*charge
    p.ribbon([(56,46,16),(55+u,62,12),(69+v,74,10),(76+v,86,7),(67+w,97,5),(56+w,104,2.4),(50+w,114,.1)],(2,3,4,5,4,3,2))
    p.ribbon([(80,44,9),(68,53,8),(60+u,66,8),(68+v,75,7),(76+v,86,4),(73+w,94,2),(67+w,99,.25)],MOSS,border=2)
    p.ribbon([(56,51,9),(49+u,65,7),(56,73,6),(72+v,77,5),(82+v,84,3),(80+w,93,1),(75+w,98,.1)],SEA,border=2)
    # Separate streaming ends under the cross-fold.
    for s in (-1,1):
        t=p.at(63+int(s==1),0,s)
        a1=sin(a*2+s)*5
        a2=cos(a+s)*4
        t.ribbon([(35,36,6),(28,49,5),(18,54,4),(18+a2,61,3),(28+a1,64,2.5),(35+a2,61,1.3),(41+a1,63,.15)],MOSS)
        t.ribbon([(31,44,3),(17,53,4),(17+a2,58,2),(24+a2,62,1.3),(30+a1,61,.2)],(3,5,6,4),border=None)
        t.ribbon([(21,45,7),(12,52,5),(3,65,4),(9+a2,72,3),(16+a1,74,1.8),(20+a2,80,.1)],(3,5,7,5,4,2))
    p.ribbon([(64,56,8),(50+u,68,7),(48+u,76,6),(58+v,82,6),(71+v,89,6),(70+w,98-g*.3,5),
              (53+w,105-g*.4,4),(42+w,108-g*.6,3),(38+w,115-g*.7,1.8),(42+w,120-g*.8,.15)],SEA,
             glints=[(.27,.40,-.12,10),(.59,.68,-.22,12),(.76,.84,-.13,11)])
    p.ribbon([(74+v,87,1.2),(73+w,97-g*.3,2.3),(64+w,103-g*.5,2.6),(54+w,105-g*.5,2),(46+w,110-g*.6,.2)],
             (6,8,10,12,10,6),border=None)
    p.ribbon([(44,45,7),(47,56,8),(57+u,69,7),(66+v,73,6),(75+w,71,4),(84+w,68,3),(90+w,71,1.4),(92+w,76,.15)],(3,5,7,8,10,7,5),glints=HIT)
    p.ribbon([(42,46,3),(50,58,4),(63+u,64,4),(70+v,70,3),(76+w,70,2),(83+w,68,.4)],FROTH,border=None)
    # Little lit tucks on the moving folded edges.
    p.ribbon([(53,57,1.4),(59+u,63,1.6),(69+v,69,1.4),(74+w,70,.15)],(7,10,12,10),border=None)
    p.ribbon([(45+u,70,.6),(52+u,76,1.9),(60+v,80,2.4),(67+v,85,.18)],(6,9,11,9,5),border=None)
    p.ribbon([(70+v,79,1.8),(77+v,81,2.7),(79+v,86,1.9),(77+w,92,.2)],(3,6,8,6,3),border=None)
    p.ribbon([(50,64,3),(47+u,70,2.7),(51+u,78,2),(57+v,82,.2)],(4,7,9,7,4),border=None)

def hand(p,f,q,b,delay):
    # Slender three-bone fingers. The thumb and first two fingertips turn
    # to face the pearl before the wrist rotates back into the open pose.
    a=tau*f/36+delay
    x=23+2*cos(a*2)+q*19-b*5
    y=82+2*sin(2*a)-13*q-11*b
    ex=11+q*7+2*sin(a+.8)
    ey=56+q*3-5*b
    p.ribbon([(17,39,5.2),(15,45,4.7),(ex,ey,3.8),(ex+2,ey+7,4),(x-4,y-5,2.2),(x,y,2.3)],(3,6,8,10,8,6,4),glints=((.12,.33,-.1,12),(.6,.81,0,11)))
    p.ribbon([(ex,ey,1.4),(ex+4,ey+7,2.2),(x-2,y-2,.35)],(5,8,10,11,7),border=None)
    p.p(6,ex-3,ey-2,ex+1,ey-5,ex+3,ey-4,ex+4,ey,ex+3,ey+2,ex,ey+4,ex-3,ey+1)
    p.p(8,ex-2,ey-2,ex+1,ey-4,ex+2,ey-3,ex+3,ey,ex+1,ey+3,ex-2,ey+1)
    p.p(10,ex-1,ey-1,ex+1,ey-3,ex+2,ey,ex+1,ey+2)
    p.l(12,ex,ey-1,ex+1,ey,ex+1,ey+2)
    p.q(11,ex+1,ey-3,ex-2,ey-2,ex+2,ey+4)
    p.ribbon([(16,43,1.3),(14+q*2,47,1.8),(ex,ey-1,.35)],(5,9,10,7),border=None)
    p.q(9,ex-2,ey+2,ex,ey+5)
    a0=.05+q*1.52+b*.48
    def coords(u,v):
        return (x+u*cos(a0)+v*sin(a0),y-u*sin(a0)+v*cos(a0))
    def mesh(cl,*uv):
        p.p(cl,*(n for u,v in zip(uv[::2],uv[1::2]) for n in coords(u,v)))
    mesh(2,-5,-1,-3,-5,1,-4,5,0,8,3,7,8,1,10,-4,7)
    mesh(6,-4,-1,-2,-4,1,-3,4,0,7,3,6,7,1,9,-3,6)
    mesh(8,-3,-1,0,-3,6,3,3,7,0,6)
    mesh(10,-2,-2,0,-3,4,2,2,4,0,3)
    # Opposing thumbs curl around the top of the light.
    for j,path in enumerate([
        [(3,1,1.9),(9,-.6,1.3),(14,1,.95),(16,4,.2)],
        [(5,4,2),(12,10,1.55),(18,12,1.2),(21,15,.2)],
        [(2,6,2),(5,14,1.6),(10,19,1),(15,20,.25)],
        [(-1,6,1.9),(-2,14,1.4),(0,21,1),(4,24,.25)]]):
        pts=[]
        for k,(u,v,r) in enumerate(path):
            z=(k/3)**1.5
            u+=z*(1.9*sin(a*2+j*.96)+b*(4-j*2)-q*(5-j))
            v+=z*(2*cos(a*2+j*.7)-q*(4+j))
            # Preserve the air gap between opposing claws.
            px,py=coords(u,v)
            pts.append((min(px,60-j*.45),py,r))
        p.ribbon(pts,(4,7,10,8,5),border=2,glints=[(.18,.46,.05,12)])
        p.q(11,*pts[1][:2])
    p.ribbon([(x-4,y-5,1.3),(x-2,y-2,1.9),(x,y,1.8),(x+2,y+2,.5)],(5,8,10,8,6),border=None)
    mesh(9,-1,-2,2,0,4,5,1,4)
    mesh(11,-1,-2,1,-1,2,1,1,2)

def slab(p,f,q,b):
    # Mantle plane. Bright rolled front edge over a darker underside.
    u=round(4*q-1*b)
    for s in (-1,1):
        a=p.at(63+int(s>0),0,s)
        a.p(1,0,19,45-u,19,59-u,40,59-u,44,50-u,46,32,49,18,55,0,60)
        a.p(3,0,21,44-u,21,58-u,41,57-u,43,38,45,28,49,12,53,0,58)
        a.p(4,0,22,44-u,22,57-u,41,33,43,24,49,9,54,0,56)
        a.p(6,0,22,43-u,22,57-u,40,0,40)
        a.p(5,0,26,38-u,23,48-u,28,51-u,33,0,37)
        for j in range(5):
            n=24+j*3
            k=43-u+j*2
            a.l(7,24,n,k-1,n-1,k,n)
            a.q(9,k-5,n-1,k-11,n,k-19,n)
            a.l(4,k-12,n+1,k-3,n+1)
        a.p(7,29,39,49,35,53-u,35,57-u,40,1,40)
        a.l(10,44-u,22,57-u,40,47-u,39)
        a.l(9,56-u,40,0,40)
        a.l(11,56-u,40,43-u,40)
        a.l(4,2,42,58-u,42)
        a.l(8,29,42,43,42)
        for k in range(22,51,7):
            a.q(11,k,40,k+1,40)
            a.q(6,k,41)
        if q>.4:
            a.l(11,13,40,int(13+39*q),40)
            a.q(14,round(13+39*q),40)
        a.l(8,56-u,41,45-u,41)
        a.l(13,54-u,38,55-u,40,51-u,40)
        # Pleats run under the lip and turn inward toward the spine.
        a.p(2,3,45,34,43,27,51,20,54,13,57,0,64)
        a.p(5,5,48,30,44,25,51,13,54,0,61)
        a.p(7,13,53,25,45,23,50,18,53)
        a.p(8,7,56,15,49,19,47,15,52)
        a.l(10,14,52,22,47,23,45)
        a.p(6,8,47,15,44,11,49,5,55)
        a.l(8,10,48,14,45)
        a.l(9,24,51,29,46)
        a.l(7,24,52,27,51,31,46)
        a.l(5,4,55,7,48)
        a.l(9,5,55,7,51)
        a.q(11,11,47,24,50,17,51)
        a.l(11,22,47,20,49)
        a.l(4,7,50,16,46,19,45)
        a.l(6,1,58,9,50)
        a.l(8,30,45,26,48)
        a.l(3,24,45,21,48,15,50)

def head(p,f,q,b):
    a=tau*f/36
    j=round(q*4-b*3)
    for s in (-1,1):
        h=p.at(63+int(s>0),j,s)
        # Wind rolls from the hairline to the outermost wisps.
        for n in (0,1,2,3):
            e=sin(2*a-1.6*n+s*.7)
            bend=round(2.2*e)
            fly=round(6*b+q*4)
            dest=[41,47,51,44][n]
            y=[22,25,31,37][n]-j
            h.ribbon([(0,22+n*3,4.5),(6,20+n*3,4.1),(13,23+n*3.4-b*4,3.8-n*.35),
                      (21,24+n*3.7+bend-fly*.48,3.7-n*.43),(28,22+n*3.8-fly*.67+2.25*cos(2*a+n*1.6+s),3.2-n*.35),
                      (34,23+n*3-bend-fly,2.3),(dest-4,y+e*3-fly,1.4),(dest,y+2+e*4-fly,.18)],
                     (17,21,23,22,20,17) if n!=1 else (16,19,21,23,21,18),
                     border=16,edges=(-1,-.82,-.5,-.05,.48,.8,1),glints=[(.1,.24,-.25,24),(.48,.62,-.51,24),(.72,.79,-.67,22)])
        h.p(1,0,25,6,27,9,33,9,40,6,47,3,52,0,53)
        h.p(4,0,26,6,29,8,34,8,41,5,46,3,50,0,51)
        h.p(7,0,27,5,29,7,34,7,41,4,45,3,48,0,50)
        h.p(9,0,28,4,30,6,34,3,38,0,39)
        h.p(10,0,29,4,31,4,35,0,36)
        h.p(11,0,30,2,31,3,33,1,34,0,33)
        h.l(8,0,34,4,36,7,35)
        h.l(5,1,37,5,36,7,35)
        h.p(1,1,37,4,36,7,37,8,39,6,42,3,42,1,40)
        h.l(8,1,36,5,35,7,36)
        h.l(11,1,35,4,34)
        h.l(5,2,43,5,44,7,42)
        h.p(15,2,38,5,37,7,39,6,41,3,41)
        h.p(10,2,44,5,42,7,42,6,44,4,45,3,47)
        h.l(12,4,43,6,42)
        h.l(4,2,40,2,43,1,44)
        h.p(6,0,42,2,44,0,45)
        h.l(11,0,38,0,42,1,43)
        h.p(3,0,45,2,46,3,45,2,48,0,48)
        h.l(1,0,46,2,46,3,45)
        h.l(11,0,49,1,49)
        h.l(8,4,44,3,45)
        h.q(13,0,43,4,43)
        h.l(9,0,48,2,48)
        h.q(7,0,47,1,47)
        # Lids hold the light in until the pearl has formed.
        if f in (7,8,15,16,17):
            h.l(5,2,38,7,38)
            h.l(9,2,39,4,40,6,39)
            h.l(2,3,41,7,40)
        elif 18<=f<=24:
            h.p(27,2,38,5,37,7,38,6,41,3,41)
            h.l(29,2,38,6,39,5,40,3,40)
            h.l(14,3,39,6,39)
            if f in (21,22): h.l(29,6,39,15,38)
        else:
            h.p(18,3,38,6,38,6,40,4,41,3,40)
            h.l(22,4,38,5,38,5,40)
            h.q(24,4,39,5,39)
        # Widow's peak and a pair of white curls in front of the ears.
        h.ribbon([(0,22,3),(5,22,4),(9,26,3.4),(11,32,2.8),(15,36,2.2),
                  (19,36+bend*.6,1.6),(23,33+bend*.6,.2)],(16,18,21,23,21,19),
                 border=16,glints=[(.12,.29,.2,24),(.6,.73,.01,24)])
        h.l(19,0,21,0,25,1,27)
        h.l(24,2,22,5,22,7,24)
        h.q(24,8,26,9,27)

def pearl(p,f):
    # A flash throws a line across the balance. The beads fall independently.
    if f<9 or f>31:return
    r,wing,light=keys(f,(9,0,0,0),(13,3,7,0),(17,7,9,0),(20,6,12,0),(21,4,10,0),
                     (22,10,44,1),(23,7,52,1),(24,4,39,1),(25,1,25,0),(27,0,4,0),(31,0,0,0))
    y=round(76+3*cos((f-11)*.4))
    if r>0:
        p.oval(25,64,y,r+1,r+1)
        p.oval(27,64,y,r,r)
        p.oval(28,64,y,r*.79,r*.78)
        p.oval(29,63,y-1,r*.59,r*.59)
        p.oval(14,63,y-2,r*.33,r*.32)
        p.spark(64,y,round(r*.9),29,14)
    if f in (22,23,24,25,26):
        for s in (-1,1):
            t=p.at(63+(s>0),y,s)
            t.p(27,0,-2,wing,0,0,2)
            t.l(29,0,0,wing-4,0)
            t.l(14,0,0,wing-11,0)
            if f<25:t.spark(int(wing)-4,0,2,28,14)
        p.spark(64,y,round(r*1.35),30,14)
    for i in range(10):
        age=f-21-i%3
        if age<0 or age>7:continue
        x=64+(1 if i%2 else -1)*(5+i%4+age*(1.9+(i%5)*.8))
        v=y+(i//2-2)*(age+1)*1.5+age*(age-4)*.68
        if age in (2,3) and i%3:p.spark(x,v,1,28,14)
        else:p.q(30 if age<5 else 27,x,v)

def compose(p,f):
    q,b,y=keys(f,(0,0,0,0),(4,0,0,-2),(7,0,0,0),(9,.12,0,1),(13,.55,0,3),
               (16,1,0,4),(18,.96,0,3),(20,1,0,3),(21,1,0,3),(22,.25,.88,-2),
               (23,0,1,-5),(24,0,.92,-5),(27,0,.37,-3),(30,0,.06,0),(33,0,0,1),(36,0,0,0))
    t=p.at(0,round(y))
    wake(t,f,q,b)
    for side in (-1,1):
        hand(t.at(127 if side<0 else 0,0,side),f,q,b,.57*side)
    slab(t,f,q,b)
    head(t,f,q,b)
    pearl(t,f)

def draw(f):
    return paint(PAL,compose,f)

if __name__=='__main__':export('flat-prior-phantom',draw)
