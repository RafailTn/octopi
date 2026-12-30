"""The Bell Sluice. Two dancers, two crosses, one puppeteer."""
from math import sin,cos,tau
from ink import export, paint, keys
# 1–14 vermilion, 15–24 silver, 25–36 mahogany and brass, 37–45 linen
PAL="""
110e24 280d27 430d29 64092b 830d30 a81431 c21c32 df2b34
ef3f34 ff5c3c ff804b ffa76b ffd399 fff1ba
251631 432446 624163 816281 a785a4 c4a5be dec4dc efd8e9 fceff5 fffff7
2c1326 4c2025 72322a 9c4626 bf5f29 dd8132 f3a744 fdc863 ffdf83 fff3ac fffbd9 ffe464
44233a 75404b a56662 be8580 d8a59a eec4ae ffddc5 fff1de fffff3
"""
RED=(3,5,8,10,9,7,5)
SKIN=(4,7,9,11,10,8,6)
BONE=(16,18,21,23,21,19,17)
GOLD=(26,28,30,32,31,29,27)
LINEN=(37,39,42,44,43,41,38)

def step(f,s):
    # The first echo travels across the stage. Both crosses finally rise
    # together, with the feet still trailing the impulse from above.
    a=tau*f/36
    stage=0 if s==1 else 6
    single, tilt=keys((f-stage)%36,(0,0,0),(2,-1,.4),(4,2,-.55),(6,8,-2.8),(7,8,-3),
                      (9,5,-2),(11,1,1.3),(13,0,.4),(15,0,0),(36,0,0))
    lift,flare=keys(f,(0,0,0),(13,0,0),(16,-1,0),(17,0,.15),(19,7,.8),(20,11,1),
                    (22,11,1),(24,7,.65),(27,1,.05),(29,-1,0),(31,0,0),(36,0,0))
    x=21+round(sin(a*2+s)*1.3+flare)
    y=51-round(single+lift)+round(cos(a*2+s)*1.2)
    return x,y,round(tilt+1.5*sin(a+s)+flare*2),single/8,flare

def doll(p,f,s,fx,fy,angle,k,fl):
    a=tau*f/36+s*.85
    # Body, pivots, ankles and fingertips in local cross coordinates.
    swing=sin(a*2-.55)
    drift=round(2.4*sin(a-.8)+1.2*fl)
    x=fx+drift
    y=fy+20+round(1.7*cos(2*a-.59)+1.5*k-2*fl)
    lean=round(2*sin(a*2)+1.2*k)
    wing=round(2*cos(a*2+.32))
    bx=x-lean
    by=y+13
    # Each wrist has a string to its own tip of the wooden cross.
    wrists=[]
    for sign in (-1,1):
        up=k if sign*s<0 else fl
        v=round(5*sin(a+sign*1.1))
        wx=max(6,min(35,x+sign*(14+wing)+lean))
        wy=y+10+sign*angle+v-round(11*up+fl*3)
        ex=x+sign*10
        ey=round((y+6+wy)/2+1.5+3*cos(a*2+sign))
        wrists.append((sign,wx,wy,ex,ey))
        # Copper glints break the strings into light and shade.
        ax,ay=fx+sign*11,fy+2+sign*angle
        p.l(28,ax,ay,wx,wy)
        p.l(29,ax,ay,(ax+wx)*.5,(ay+wy)*.5)
        if fl>.65:
            p.l(30,ax,ay,wx,wy)
            q=(f-18)*.14
            p.q(34,ax+(wx-ax)*q,ay+(wy-ay)*q)
    p.l(29,fx,fy+1,x,y-4)
    p.l(27,fx+5,fy-1,bx+5,by)
    # Free knee and a pendulum foot alternate leading. Keep both toes in frame.
    for sign in (-1,1):
        high=(.5+.5*sign*sin(2*a+.42))*(.48+.38*k)+.5*fl
        if sign==1: high+=.31
        high=min(1,high)
        hx=bx+sign*3
        knee=(min(38,max(6,round(hx+sign*(1.9+7*high)+wing))),round(by+13-9*high))
        foot=(max(6,min(38,round(hx+wing+2*swing+sign*1.4))),min(118,round(by+26-10*high)))
        kx,ky=knee
        u,v=foot
        p.ribbon([(hx,by,3.8),(kx,ky,2.4)],GOLD,glints=[(.12,.67,.06,33)])
        p.ribbon([(kx,ky,2.3),((kx+u)/2-1,(ky+v)/2,1.9),(u,v,1.05)],(26,28,30,32,29,27),border=25)
        p.oval(27,kx,ky,2,2)
        p.l(31,kx-1,ky-1,kx+1,ky-1)
        p.q(33,kx-1,ky)
        p.p(25,u-2,v,u+1,v-1,u+2,v+3,u+1,v+4,u-1,v+4)
        p.l(29,u-1,v,u,v+3)
        p.l(31,u,v,u+1,v+2)
    for sign,wx,wy,ex,ey in wrists:
        p.ribbon([(bx+sign*4,y+6,3),(ex,ey,2.7),(wx,wy,1.9)],LINEN,
                 border=25,glints=[(.09,.55,.18,45)])
        p.oval(38,wx,wy,2,2)
        p.l(42,wx-1,wy-1,wx+1,wy-1)
        p.l(27,wx,wy+1,wx-sign,wy+5,w=3)
        p.l(30,wx,wy+1,wx-sign,wy+4)
        p.q(43,wx,wy+1,wx+sign,wy+2)
    # Loosely buttoned linen, leather belt and little peg neck.
    p.p(38,x-4,y+3,x+4,y+3,bx+6,by,bx+4,by+3,bx-6,by,bx-6,by-5)
    p.p(41,x-3,y+3,x+4,y+4,bx+4,by,bx-4,by)
    p.p(44,x-4,y+4,bx-2,y+5,bx+2,by-1,bx-3,by-2)
    p.l(43,x+3,y+5,bx+3,by-2)
    p.l(26,bx-5,by,bx+5,by+1,w=2)
    p.l(30,bx-4,by+1,bx+2,by+2)
    p.q(33,bx+1,by,bx+2,by)
    p.l(27,x,y+1,bx,y+6,w=3)
    p.l(31,x,y+1,bx,y+5)
    p.oval(25,x,y-1,4,5)
    p.oval(28,x,y-1,3,4)
    p.p(30,x-3,y-2,x-1,y-4,x+2,y-3,x+3,y-1,x+1,y+2,x-2,y+1)
    p.l(32,x-2,y-3,x+1,y-3,x+2,y-2)
    p.l(26,x-2,y,x+2,y-1)
    p.q(43,x-2,y-2,x-1,y-2,x+1,y,x+2,y-1)
    p.l(29,x-1,y+2,x+1,y+2)
    p.l(43,x-1,y,x,y+1,x+1,y+1)
    p.l(38,x-2,y+5,bx,y+8,bx+2,y+6)
    p.q(45,bx-2,y+5,bx+2,y+5)
    p.q(39,bx,y+9,bx,y+11)

def cross(p,f,s,x,y,angle,k,fl):
    # Bar in front, secondary bar receding behind the ring finger.
    for w in (-1,1):
        y1=y-3*w-angle
        y2=y+3*w+angle
        p.l(1,x-13,y1,x+13,y2,w=5)
        p.l(27,x-13,y1,x+13,y2,w=3)
        p.l(30,x-12,y1-1,x+12,y2-1)
        for side in (-1,1):
            u,v=x+side*12,y1 if side==-1 else y2
            p.oval(26,u,v,2,2)
            p.oval(29,u,v-1,2,1)
            p.l(32,u-1,v-1,u+1,v-1)
            p.q(34,u-1,v-1)
    if f in (6 if s==1 else 12,20,21):p.spark(x-11,y-3-angle,2,32,35)
    p.l(27,x-2,y-1,x+2,y+1,w=2)
    p.q(13,x,y)

def arm(p,f,s,x,y,angle,k,fl,bob):
    a=tau*f/36
    ex=round(16-4*fl-2*k+sin(a+s)*1.35)
    ey=round(19-2*k-4*fl+bob)
    root=37
    # Upper arm, long extensor and angular elbow.
    p.ribbon([(root,17+bob,5.6),(26,16+bob-fl,4.7),(ex,ey,3.8)],SKIN,
             glints=[(.23,.66,-.1,12),(.72,.86,0,11)])
    p.ribbon([(ex,ey-1,3.4),(ex+1,(y+ey-14)/2,3.8),(x-2,y-14,2.4),(x,y-11,2.5)],
             SKIN,glints=[(.1,.45,.17,12),(.57,.76,-.16,11)])
    p.oval(6,ex,ey,3,3)
    p.p(9,ex-3,ey,ex-1,ey-3,ex+3,ey-2,ex+1,ey+4,ex-2,ey+4)
    p.l(11,ex-2,ey,ex-1,ey-2,ex+2,ey-2)
    p.q(12,ex-1,ey-1,ex,ey-2)
    p.l(10,ex,ey+3,x-3,y-15)
    p.l(8,ex+1,ey-2,ex+5,ey-4,ex+9,ey-3)
    p.l(11,ex+3,ey-2,ex+6,ey-3,ex+9,ey-3)
    p.q(12,ex+5,ey-2,ex+6,ey-2)
    p.l(5,ex+3,ey,ex+7,ey+1,ex+10,ey)
    p.l(7,ex+2,ey+1,ex+7,ey+2)
    p.l(11,ex-1,ey+5,x-3,y-14)
    p.l(6,ex+3,ey+4,x-1,y-14)
    p.p(5,x-4,y-15,x+2,y-14,x+7,y-9,x+5,y-6,x-5,y-6,x-7,y-8)
    p.p(8,x-3,y-15,x+1,y-14,x+5,y-9,x+2,y-6,x-4,y-7,x-6,y-9)
    p.p(10,x-2,y-15,x,y-14,x+2,y-10,x-4,y-8)
    # Four independently bent fingers end on a rail. Ivory nails show in front.
    for i,(dx,day) in enumerate([(-9,-2),(-3,1),(3,1),(9,-2)]):
        u=x+dx
        v=y+day+round(angle*dx/12)
        m=u+round(sin(a*2+i)*1.35)
        p.ribbon([(x+dx*.38,y-10,1.9),(m,v-5.8,1.6),(u,v,1.15)],(5,8,10,11,8),border=2,
                 glints=[(.09,.48,.33,12)])
        p.l(12,u,v-1,u,v+1)
        p.q(23,u,v+1)
    p.l(11,x-3,y-12,x-1,y-10,x+1,y-9)
    p.q(12,x-2,y-12,x+1,y-11)

def stance(p,f,bob,fl):
    # Draw each leg from the flank all the way through the planted foot.
    # Sample the same motion at every fold, tendon and point of reflected light.
    a=tau*f/36
    lean,nod=keys(f,(0,0,0),(6,-1.7,-.5),(12,1.6,.5),(16,.4,2),
                         (21,0,-1.4),(24,-.6,-1),(28,-1,1),(32,-.6,0),(36,0,0))
    def point(x,y):
        waist=max(0,min(1,(108-y)/43))
        bend=max(0,1-abs(y-73)/34)
        side=-1 if x<63 else 1
        return (round(x+waist*lean+bend*(1.15*sin(2*a+.5*side)+fl*side)),
                round(y+waist*bob+bend*nod))
    def path(seq):
        return [point(x,y) for x,y in zip(seq[::2],seq[1::2])]
    def pose(c,*xy):p.d.polygon(path(xy),fill=c)
    def line(c,*xy):p.d.line(path(xy),fill=c)
    def grain(c,*xy):p.d.point(path(xy),fill=c)
    # Back foot. The far knee emerges from the lower, overhanging point.
    pose(1,63,46,74,42,82,52,80,68,78,78,76,83,74,86,72,93,69,101,68,109,
        70,114,74,117,80,119,81,121,79,122,62,123,60,120,61,114,61,105,
        60,98,61,91,65,84,67,79,66,74,63,68,61,56)
    pose(4,64,47,73,43,81,53,79,67,77,78,75,83,72,86,70,95,67,104,
        67,111,70,115,74,118,79,120,80,121,63,122,61,119,62,114,62,103,
        61,97,62,91,66,84,68,79,66,71,63,65)
    pose(6,65,54,76,51,80,58,77,71,76,80,73,84,71,88,67,102,
        66,110,67,114,73,118,78,121,63,121,62,117,64,112,
        63,102,62,95,65,88,69,81,69,76,66,69)
    pose(8,67,56,74,55,77,65,75,76,76,79,71,86,68,93,65,104,64,112,
         63,97,64,91,69,82,70,78,68,73,66,65)
    pose(9,68,61,74,57,76,66,73,74,74,79,72,82,69,84,71,79,70,74,68,70)
    pose(10,69,63,74,59,75,65,72,76,74,78,72,80,70,80,71,77,70,72)
    pose(11,70,65,72,63,73,65,71,73)
    line(12,71,65,71,68)
    line(7,75,69,73,75,75,78)
    line(6,68,74,69,77,68,81)
    line(11,70,79,71,77,73,77)
    line(12,71,78,72,78)
    line(8,69,83,72,82,75,79)
    line(5,70,85,73,83,74,81)
    pose(9,69,83,68,88,66,96,64,106,64,111,63,99,63,93,66,87)
    line(10,68,86,65,93,64,99,64,106)
    line(11,66,89,65,92,65,95)
    line(7,69,91,66,100,65,107,65,111)
    line(5,62,97,63,102,63,111)
    pose(8,64,105,66,110,66,113,70,117,75,119,70,120,66,119,63,120,63,115)
    line(10,64,111,65,114,68,117,73,119)
    line(9,63,115,64,114,66,115)
    grain(11,64,113,66,115,70,118)
    # Foreground leg. One line of light describes the quadriceps, turns
    # the kneecap and runs down the inner edge of the shin.
    pose(1,43,36,51,34,59,43,63,57,61,68,60,73,55,80,52,88,49,94,
         45,105,44,111,45,115,46,120,44,123,26,123,25,120,31,117,
         36,112,38,105,39,95,40,87,43,80,48,74,49,71,46,65,42,59,39,50)
    pose(4,44,37,51,35,58,44,62,57,60,68,59,74,54,80,51,88,48,94,
         44,105,43,111,45,118,44,122,27,122,27,120,32,118,37,112,
         39,105,40,95,41,87,44,80,49,74,50,71,47,65,43,59,40,50)
    pose(6,44,42,50,37,57,44,61,59,59,68,59,72,55,77,51,85,46,98,
         43,106,43,113,44,117,42,121,28,122,30,119,35,116,39,110,40,103,
         41,90,44,82,49,76,51,71,47,63,44,60,42,51)
    pose(8,45,42,52,39,57,49,59,61,56,68,58,71,56,74,52,78,49,86,44,96,
         42,106,41,112,43,117,37,119,30,120,36,115,39,110,
         41,96,42,88,46,81,51,75,52,71,47,60,44,54)
    pose(9,46,48,52,43,56,49,57,60,55,67,56,70,56,73,54,75,52,75,54,70,
         51,66,47,60,45,54)
    pose(10,47,52,51,46,54,48,56,55,54,65,55,70,53,72,53,68,49,63,47,58)
    pose(11,48,54,51,50,54,53,53,65,51,62,49,59)
    line(12,49,55,50,53,51,53,52,56,52,61)
    line(10,46,56,48,61,51,64)
    line(7,46,60,48,64,51,68,52,71)
    line(5,51,72,53,67,54,63)
    line(7,57,57,56,64,56,67)
    pose(9,50,75,52,70,56,68,58,70,56,73,52,75,49,82,45,85)
    pose(10,51,74,52,70,55,68,57,70,55,72,53,72)
    line(11,52,72,54,70,56,70,57,71)
    grain(12,54,70,55,70,55,71)
    line(7,52,74,55,74,58,72)
    line(5,55,76,58,74,59,71)
    pose(9,52,75,50,82,47,89,44,97,42,107,42,95,43,86,47,80)
    pose(10,51,76,49,83,45,91,43,101,43,92,44,85,46,81)
    line(11,50,78,46,84,44,92,43,100,41,107)
    line(12,46,85,45,89)
    line(6,42,87,42,93,40,100,40,107)
    line(8,51,83,48,91,45,96)
    line(7,50,81,47,90,44,98,42,106)
    line(9,43,97,42,104,41,110)
    pose(9,41,105,42,112,44,116,41,118,39,117,34,120,30,120,37,114,39,110)
    pose(10,40,108,41,112,40,115,35,118,32,119,37,115)
    line(11,40,109,40,112,38,115,34,118)
    line(10,41,113,43,115,43,117)
    grain(12,40,112,36,117)
    # Toe tendons continue through the arch. The inner toe takes more weight.
    for side,ankle in ((1,41),(-1,66)):
        for j in range(4):
            x=ankle+side*(1-4*j)
            y=121+int(j in (1,2))
            pose(2,x-2*side,y-2,x+side,y-4,x+3*side,y-1,x+2*side,y+1,x-side,y+1)
            pose(7,x-2*side,y-2,x+side,y-4,x+2*side,y-2,x+side,y,x-side,y)
            line(9,x+side,y-4,x-side,y-2,x-side,y)
            line(11,x+side,y-3,x-side,y-1)
            grain(13,x-side,y,x,y)
            line(9,x+side,y-4,ankle+side*(1-j),115+j//2)

    # Overlapping cloth grows out of the collar and folds over the thighs.
    # The curved cast shadow is confined to the hem, above the exposed knees.
    pose(3,40,25,54,25,65,34,82,24,87,24,84,44,87,59,83,72,
         80,80,78,70,74,64,71,64,67,70,63,81,60,62,55,54,51,52,
         46,58,42,70,38,64,38,49,42,38)
    pose(5,41,27,51,31,63,44,83,27,81,39,85,56,81,74,79,66,74,60,68,65,
         63,76,61,59,54,50,50,49,44,57,41,65,39,56,42,42,45,35)
    pose(7,43,30,52,34,63,47,75,37,82,29,79,39,83,55,82,65,78,60,72,58,
         67,63,64,69,64,54,58,49,52,45,48,47,42,56,39,59,44,41,48,36)
    pose(8,45,30,53,34,61,44,55,41,51,38,46,43,41,53,42,45,46,36)
    pose(9,42,49,46,37,49,35,53,37,59,44,51,39,48,40)
    line(10,43,46,48,37,50,37,56,42)
    line(11,46,40,48,38,50,38)
    pose(4,39,60,44,47,50,41,54,42,62,51,65,65,56,49,51,45,46,48)
    pose(8,41,59,44,50,49,45,53,45,58,48,62,57,57,51,52,48,47,50)
    line(9,41,58,46,50,50,47,54,47,59,52)
    line(11,43,55,48,49,51,47,54,48)
    line(12,48,49,51,48)
    line(7,39,56,39,62,42,69)
    line(9,40,55,40,61,41,65)
    line(5,44,60,45,56,49,52,53,51,58,55)
    line(6,49,55,52,53,55,54,58,58)
    pose(8,64,48,72,41,81,33,78,42,82,50,76,46,72,47,67,51,64,57)
    pose(9,73,43,82,32,76,43,78,45,73,44,68,49)
    line(10,71,45,75,42,81,34)
    pose(5,65,55,70,49,75,47,80,51,84,61,80,56,75,51,70,53,65,61)
    pose(8,64,66,67,56,72,51,76,51,81,56,82,64,78,58,74,55,70,57)
    pose(9,65,64,68,56,73,53,76,54,80,58,74,56,69,58)
    line(10,67,60,70,56,74,54,78,57)
    line(11,70,56,73,55,75,55)
    line(8,81,58,83,62,81,72)
    line(6,69,67,71,64,74,63,77,66)
    line(5,67,71,71,64,74,62,77,65)
    line(7,64,71,64,77,62,83)
    line(9,63,67,63,76,62,79)
    pose(4,48,30,64,36,78,28,74,40,65,51,64,57,58,46)
    pose(6,49,34,60,41,65,44,76,35,70,43,64,51,60,46)
    line(8,48,34,55,40,64,47,70,42,75,36)
    line(9,55,40,61,46,64,48,68,46,72,41)
    line(10,60,46,63,48,65,48,67,46)
    line(5,55,36,62,42,66,42,73,36)
    line(3,60,37,64,41,72,34)
    line(5,63,53,65,58,64,67)
    # Narrow returns under the folds carry a little reflected vermilion.
    pose(5,40,47,45,36,51,30,46,39,42,49,39,57)
    line(7,40,47,44,38,47,35)
    line(9,43,41,46,36,49,34)
    line(7,45,42,50,39,54,42,59,48)
    line(6,42,55,47,50,51,49,55,50,59,54)
    line(8,41,65,41,58,44,53)
    line(6,41,68,43,62,47,56)
    line(8,43,62,46,56,48,54)
    line(7,46,57,48,55,50,54)
    line(8,53,54,55,55,57,58)
    line(4,60,55,61,61,60,67)
    line(7,61,58,62,65,61,70)
    line(5,65,51,69,46,74,44,80,48)
    line(6,71,48,75,47,80,52,83,60)
    line(7,70,49,74,48,77,49,82,54)
    line(8,69,52,74,49,78,51)
    line(9,69,59,74,56,76,57)
    line(6,66,67,70,60,73,58,79,62)
    line(4,68,68,70,65,73,63,76,64)
    line(7,69,68,71,65,74,64,77,67)
    line(8,69,69,71,66,73,65,76,68)
    line(8,79,65,81,70,80,75)
    line(5,65,67,66,71,65,76)
    line(6,65,72,63,81,62,84)
    grain(11,63,48,64,48,68,45)

def cape(p,f,bob,fl):
    a=tau*f/36
    u=round(cos(a*2)*4)
    # A deep lining and staggered, torn tails in the opening between the shins.
    p.p(1,37,18,42,12,53,6,63,11,74,7,92,16,85,41,82,60,78,78,72+u,97,62+u,109,55+u,91,47,83,40,65,41,42)
    p.p(3,37,19,49,10,65,14,81,11,89,20,78,67,74,82,69+u,96,63+u,105,58,87,46,74,40,50)
    for i in range(5):
        x=52+i*6
        k=sin(a*2+i*.9)*3
        v=round(91-3*abs(i-2)+(11 if i==2 else 1)+5*cos(a+i)-fl*8)
        p.ribbon([(x,48,5),(x-3,62,4),(x+k,74,3.8),(x+k*1.6,v-8,2.4),(x+k+u,v,.1)],
                 (2,4,6,7,4,3),border=2,glints=[(.36,.6,0,8),(.74,.87,0,8)])
    for s in (-1,1):
        m=p.at(0 if s==1 else 127,round(bob),s)
        for i in range(4):
            x=29+4*i
            v=34+i*4-7*fl+sin(a*2+.4*i+s)*5
            m.ribbon([(x,18,4),(x+3,24,3),(x+2+u*.44,v-4,2),(x+4+u*.6,v,.15)],
                     (3,5,7,5,3),border=2)
        m.p(3,27,15,34,11,42,10,48,4,56,7,64,14,64,51,48,56,41,37,33,25)
        m.p(5,29,14,40,11,46,6,51,5,59,9,64,17,53,41,43,35,34,23)
        m.p(6,38,12,47,5,54,9,58,16,49,26,43,23)
        m.p(8,41,11,47,5,51,6,55,12,52,21,48,23)
        m.p(10,44,9,47,6,50,6,52,9,50,15,47,17)
        m.p(11,46,8,48,6,51,8,50,12)
        m.l(12,46,8,48,7,50,8)
        m.l(5,39,13,44,16,48,24)
        m.l(8,40,13,45,21,49,25)
        m.ribbon([(27,14,1.5),(32,13,3),(39,18,4.6),(47,24,4.4),(54,26,2),(61,28,.2)],(3,5,7,9,8,5),
                 glints=[(.12,.25,.2,11),(.34,.48,.12,10)])
        m.ribbon([(29,14,.2),(34,19,2),(40,25,3.4),(47,28,2.6),(56,29,.18)],(3,6,8,6,4),border=3)
        m.l(10,31,14,36,17,42,23,48,26)
        m.l(9,34,21,39,25,46,28)
        m.l(7,38,28,43,30,51,31)
        m.q(12,33,14,36,16,37,17)
        m.l(6,33,23,36,32,36,36)
        m.l(7,40,27,42,33,43,37)
        m.l(8,43,29,44,34)
        m.l(4,36,25,42,30,47,31)
        m.l(8,35,22,39,26,45,29)
    stance(p,f,bob,fl)

def mask(p,f,fl):
    # A high bony forehead, narrow sneer and receding temples.
    a=tau*f/36
    for s in (-1,1):
        h=p.at(0 if s<0 else 1,0,s)
        h.p(1,0,8,8,12,11,19,8,29,5,36,0,39)
        h.p(4,0,11,6,13,8,19,6,28,4,34,0,36)
        h.p(6,0,12,5,15,7,22,4,28,3,33,0,35)
        h.p(9,0,13,5,17,6,21,2,23,0,22)
        h.p(10,0,14,3,16,4,20,0,21)
        h.p(11,0,15,2,16,3,19,1,18)
        h.l(8,0,20,4,21,6,20)
        h.l(5,0,22,3,22,7,20)
        h.p(1,0,24,5,22,7,22,6,25,3,27,1,26)
        h.l(10,1,23,5,21)
        h.l(6,2,27,5,27,7,25)
        h.l(9,5,27,4,28,3,29)
        h.l(11,0,24,0,28)
        h.q(12,0,28,5,26,4,22)
        h.p(3,0,29,4,29,3,33,0,34)
        h.l(12,0,30,3,30)
        h.l(9,0,32,2,32,3,31)
        h.l(10,0,34,2,34)
        if f not in (2,3,15,16,30):
            h.q(11,3,25,4,24)
            if fl>.2:
                h.l(33,1,25,6,23)
                h.l(35,2,25,4,24)
                if fl>.7:h.l(13,5,24,10,23)
        # The front locks bend inward, the outer strands trail the head turn.
        for j in (3,2,1,0):
            tip=round(40-j*4+5*cos(a*2+s*.7-.7*j)+fl*4)
            reach=round(8+j*2.5+2*sin(a*2+j+s)+fl*3)
            h.ribbon([(1,10+j*.6,2.9),(5+j,11+j*.7,3.5),(8+j*2.15,16+j,3.3),
                      (9+j*2,22,2.7),(reach+1,tip-6,1.7),(reach,tip,.2)],
                      (17,21,23,22,21,19) if j!=2 else (16,20,22,21,19,17),border=15,
                      glints=[(.14,.28,.05,24),(.48,.62,.25,22),(.72,.86,.12,22)])
        h.ribbon([(0,9,2.8),(3,10,3.4),(6,14,3.2),(9,20,2.6),(9,26,2.2),
                  (7+sin(a+s)*2,33,1.6),(8+2*sin(a+s),39+sin(a*2+s)*3,.1)],
                 (17,19,22,23,21,18),border=16,glints=[(.13,.36,.15,24),(.58,.68,0,23)])
        h.ribbon([(4,10,1.3),(8,12,1.8),(10,17,1.3),(11+sin(a+s),22,.1)],(18,21,23,20),border=None)
        h.l(24,1,9,4,10,6,12)
        h.l(21,3,13,7,18,7,22)
        h.l(20,0,8,0,12)
        h.q(24,3,11,9,19,8,17)
        h.l(6,1,21,3,22,6,20)
        h.l(10,1,22,4,21,5,20)
        h.l(9,2,27,5,26,6,25)
        h.l(7,1,28,3,27,5,28)
        h.l(9,2,31,3,30,4,29)
        h.q(11,1,28,5,26)
        h.l(4,0,31,3,31)
        h.l(9,0,33,2,33)
        if f not in (2,3,15,16,30) and fl<.2:
            h.l(12,2,25,5,24)
            h.q(14,3,25)
    p.l(11,-1,17,1,17)
    p.l(9,-1,22,2,22)

def compose(p,f):
    a=tau*f/36
    _,_,_,_,fl=step(f,1)
    bob=max(-1,round(1.3*sin(2*a)-fl))
    for side in (-1,1):
        t=p.at(0 if side==1 else 127,0,side)
        coords=step(f,side)
        doll(t,f,side,*coords)
        cross(t,f,side,*coords)
        arm(t,f,side,*coords,bob)
    cape(p,f,bob,fl)
    shift,nod=keys(f,(0,0,0),(6,-3,1),(8,-3,1),(12,3,1),(14,3,2),(16,0,4),
                    (19,0,-1),(21,0,-3),(24,0,-2),(28,-1,3),(32,0,1),(36,0,0))
    mask(p.at(63+round(shift),max(-2,round(nod+bob*.5))),f,fl)

def draw(f):
    return paint(PAL,compose,f)

if __name__=='__main__':export('confounder',draw)
