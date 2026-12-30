"""The Still Engine. A gridded shroud pulled through a singular projection."""
from math import sin, cos, tau, pi
import numpy as np
from ink import Ink, export, paint, keys, spline
from PIL import Image,ImageDraw

# 1–15 silk, 16–25 depths of the mask, 26–33 ghost light
PAL="""
110e24 13182a 242d32 35442f 4d5c31 68782f 889334 a6ac3c
c2c74d dbe162 eef277 f7f989 fcfda8 fffecf fffff2
210f27 391931 61223f 903650 c65261 ed8282 ffb597 ffe3bf fff9e7 f74a60
53325e 994e88 f485ab ffcbc0 fff6dc bfc75b 24414a 578071
"""

class Loom(Ink):
    """Project the actual drawing points onto the axis between the two hands."""
    def __init__(self,img,pinch,x=0,y=0):
        super().__init__(img,x,y)
        self.pinch=pinch
    def at(self,x=0,y=0):
        return Loom(self.im,self.pinch,x+self.x,y+self.y)
    def xy(self,x,y):
        x+=self.x
        y+=self.y
        v=(y-64+.59*(x-64))*self.pinch/1.3481
        along=x-.59*v+2.6*self.pinch
        return round(64+(along-64)*(1-.03*self.pinch)),round(y-v)
    def ribbon(self,knots,colours,**kwargs):
        flat=[(*self.xy(x,y),r*(1-.89*self.pinch)) for x,y,r in knots]
        Ink(self.im).ribbon(flat,colours,**kwargs)

def cloth(p,f,wind,drag):
    """The hood, left sleeve and lower train share one fabric surface.
    Each knot gives position and light, with longer crests under the arms.
    The warp threads are inked after the light has crossed the whole robe."""
    a=tau*f/36
    rows=[
        [(12,27,9),(20,13,12),(26,7,13),(36,12,11),(45,20,10),(55,24,10),(63,21,10),(70,15,12),(77,13,11),(84,14,9),(87,17,5)],
        [(12,36,6),(20,26,6),(28,21,6),(39,22,6),(47,26,7),(54,29,8),(60,29,9),(66,26,9),(71,22,10),(75,17,8),(79,15,6)],
        [(7,45,9),(16,39,7),(27,39,6),(38,37,5),(48,35,8),(56,36,9),(62,36,8),(66,34,8),(70,30,7),(72,25,5),(74,22,3)],
        [(6,53,6),(14,46,6),(25,47,5),(37,46,6),(47,45,8),(57,46,9),(63,45,8),(67,42,6),(70,38,5),(73,35,4),(76,33,3)],
        [(7,61,8),(16,52,10),(26,54,9),(37,58,8),(47,57,9),(57,56,10),(65,55,9),(70,52,8),(73,48,6),(74,44,4),(77,41,3)],
        [(6,74,10),(16,64,12),(28,66,9),(39,71,7),(50,70,7),(60,67,8),(69,65,10),(76,62,11),(82,60,10),(86,57,8),(83,52,5)],
        [(42,80,6),(46,81,6),(49,81,8),(55,80,9),(62,78,10),(69,76,11),(76,72,11),(83,68,10),(90,65,8),(95,63,6),(98,61,5)],
        [(43,90,4),(47,90,7),(52,90,9),(58,89,10),(65,87,9),(73,82,8),(81,77,8),(89,73,7),(95,69,6),(100,65,5),(104,59,5)],
        [(38,101,6),(45,100,8),(51,99,10),(59,97,9),(68,95,9),(76,90,8),(84,84,8),(91,78,7),(97,71,6),(103,62,5),(109,54,5)],
        [(29,109,8),(38,108,9),(46,108,10),(56,105,11),(65,104,11),(74,99,9),(82,92,7),(90,83,7),(98,72,5),(104,61,5),(110,53,4)],
        [(24,119,7),(33,114,8),(43,115,9),(56,107,11),(66,112,7),(76,103,7),(86,93,6),(94,83,6),(101,70,5),(107,59,5),(112,51,5)]]
    n=np.asarray(rows,float)
    for i,row in enumerate(n):
        for j,(x,y,light) in enumerate(row):
            tail=max(0,(y-58)/64)
            neck=max(0,1-y/45)
            billow=sin(2*a-y*.060+x*.046)
            width=min(1,max(0,(x-4)/13))
            row[j,0]+=width*(billow*1.35+neck*sin(a*2)*1.6+tail*(7*drag+wind*3))
            row[j,1]+=cos(2*a-y*.042+x*.05)*(.95+tail*2.2)+sin(a)*.74-4.3*wind*tail
            if i>=9 and j<3:
                row[j,1]-=1.6*tail*(1+sin(a*2-.5))*min(1,j)
            row[j,2]+=sin(a*2+.6*j-.88*i)*.74
    def satin(cols,scale):
        return spline(cols.reshape(len(cols),-1),scale).reshape(-1,cols.shape[1],3)
    # A gust rolls along the scalloped lower edge. The facing beneath it
    # stays in shadow until the cloth lifts away from the back.
    x,y,_=n[10,3]
    u,v,_=n[10,4]
    p.p(1,x-10,y-4,u+9,v-7,u+1,v+2,u-5,v+3,x-5,y+2)
    p.p(4,x-5,y-3,u+6,v-7,u,v+1,u-5,v+2,x-3,y+1)
    p.l(6,x-3,y,x+1,y+2,u-5,v,u-2,v)
    p.l(8,x,y+1,u-6,v,u-3,v)
    # The upper tip comes to a single brush hair, continuing the outside edge.
    x,y,_=n[7,10]
    flick=sin(a*2+.55)*3
    k=wind*4
    p.ribbon([(x-6,y+5,4),(x,y,3.8),(111+flick*.45,52+k*.45,2.4),(119,41+k*.38,1.65),(120,29+k*.26,1.43),
              (114+flick*.5,19+flick,1.1),(104+flick,12+flick,.7),(96+flick,12+flick,.12)],(3,5,8,7,4),border=1,
             glints=[(.04,.31,.15,11),(.4,.55,.15,9)])
    # Halfway across each fold the lighting can change direction. The
    # near shoulder ridges flow into the chest, then turn towards the tail.
    profiles=[
        [0,0,0,0, .8,.8,1,1,.75,-.5,-1],
        [0,0,0,0, .5,.8,1,1,.6,-.6,-1],
        [1.1,.4,.1,0, .4,1,1.3,1,.5,-.4,-1],
        [2,3,1.9,1,1.6,1.7,1.6,1,.4,-.25,-1],
        [1,2.2,1.3,.7,.5,1.4,1.5,.9,.4,0,-.8],
        [0,0,0,0, .9,1.7,2.1,1.8,1,.5,-.3],
        [0,.5,1,1.1,1.2,.9,1,.8,.5,0,-.5],
        [.6,1,1.6,1.9,1.5,1,1.2,.7,.6,0,-.5],
        [1,1.3,1.4,1,1.6,1.2,1.2,1.3,.7,.1,-.4],
        [1.2,.8,1,1,1.8,.7,.8,.8,.4,-.4,-.7]]
    scale=9
    mesh=satin(satin(n,scale).transpose(1,0,2),scale).transpose(1,0,2)
    # Turn under the outer lip on a smooth arc. Draw the underside
    # behind it so the arm can reach through the open sleeve.
    for j in range(4*scale):
        for i in range(5*scale+1,6*scale):
            t=(i-5*scale)/scale
            r=1-j/(4*scale)
            x=mesh[i,j,0]
            mesh[i,j,1]-=sin(t*pi)*r*(9.6 if x<22 else max(0,9.6-(x-22)*.45))
    mesh[36:46,0,0]=np.linspace(n[4,0,0],n[5,0,0],10)
    # Roll the cuff forward. Do not let the first spline knot swing past
    # the edge of the sleeve when the far end of the hem is pulled.
    mesh[:,:,0]=np.maximum(mesh[:,:,0],4.5)
    pix=np.array([[p.xy(x,y) for x,y,_ in row] for row in mesh])
    edge=[*pix[0],*pix[1:,-1],*pix[-1,-2::-1],*pix[-2::-1,0]]
    edge=list(map(tuple,edge))
    p.d.polygon(edge,fill=4)
    p.d.line(edge+[edge[0]],fill=1,width=3)
    rows_light=np.array([spline(np.column_stack((s,s)),scale)[:,0] for s in profiles])
    for i in range(len(mesh)-1):
        u=(i%scale+.5)/scale
        crest=sin(pi*u)
        vals=mesh[i,:,2]+rows_light[i//scale]*crest
        x=mesh[i,:,0]
        y=mesh[i,:,1]
        vals-=.75+1.1*np.exp(-((y-86)/23)**2)+.9*np.exp(-((x-47)/17)**2)
        vals+=1.1*np.exp(-((x-51)/19)**2-((y-72)/12)**2)
        vals-=1.4*np.exp(-((x-17)/12)**2-((y-59)/7)**2)
        vals+=1.05*np.exp(-((x-76)/15)**2-((y-65)/11)**2)+.9*np.sin((y+.47*x)*.27-.4*np.cos(a))
        if i>=45:
            vals-=np.clip((49-x)/10,0,1)*max(0,1-abs(i-51)/6)*1.6
        vals+=.75*np.cos(1.7+x*.18-y*.04+sin(a*2)*.53)
        vals+=.45*np.cos(1.2+x*.47-y*.09)

        vals-=max(0,1-crest*1.45)*(1.5 if i<scale*6 else 1.15)
        vals=np.clip(np.rint(vals),3,13).astype(int)
        for j in range(len(mesh[i])-1):
            p.d.polygon([tuple(pix[i,j]),tuple(pix[i+1,j]),tuple(pix[i+1,j+1]),tuple(pix[i,j+1])],int(vals[j]))
    # Thread is dyed by the light already on the fabric. It fades at
    # the hood and on the underside, never closing a dark box around a cell.
    threads=Image.new('L',p.im.size)
    pen=ImageDraw.Draw(threads)
    for i,x0 in enumerate([0,31,34,21,9,10,5,1,1,2]):
        if i:pen.line(list(map(tuple,pix[i*scale,x0:])),2)
    for j in (1,2,3,4,5,6,7,8,9):
        start={1:5*scale+3,2:4*scale,3:3*scale+1,4:2*scale+5,5:4,6:3,7:4,8:5,9:5}[j]
        end=10*scale+1
        pen.line(list(map(tuple,pix[start:end,j*scale])),2)
    base=np.array(p.im)
    th=np.asarray(threads)
    shade=(th!=0)&(base>=4)&(base<15)
    base[shade]=np.maximum(3,base[shade]-2-(base[shade]>=8))
    p.im.paste(Image.fromarray(base))
    # Tiny edge glints on the few folds turned into the light.
    def hem(i,start,stop,col):
        p.d.line(list(map(tuple,pix[i,start:stop])),col)
    hem(0,15,37,12)
    hem(0,56,75,12)
    hem(0,62,70,14)
    # Traces of the key light follow the long ridges into the body.
    hem(39,5,14,12)
    hem(39,8,11,13)
    hem(31,2,9,10)
    hem(30,8,14,11)
    hem(30,14,18,10)
    hem(50,58,66,12)
    hem(48,53,57,12)
    hem(69,32,36,11)
    hem(77,28,34,11)
    hem(86,23,27,11)
    hem(90,0,36,9)
    hem(90,5,13,12)
    hem(89,24,34,13)
    p.d.line(list(map(tuple,pix[57:76,1])),7)
    p.d.line(list(map(tuple,pix[57:71,2])),6)
    p.d.line(list(map(tuple,pix[68:83,0])),9)
    p.d.line(list(map(tuple,pix[73:86,0])),11)
    # The tendril narrows from the same lit ridge that crosses the ribs.
    x,y,_=n[7,10]
    p.ribbon([(*n[6,6,:2],.3),(*n[6,8,:2],1.3),(x,y,1.9),(112+flick*.55,51+k*.4,.5)],
             (6,9,11,9,7),border=None)

def folds(p,f,reach):
    # At the far arm the cut edge turns away behind the wrist. The trailing
    # highlight runs around that turn and down into the adjacent pleat.
    a=tau*f/36
    u=sin(2*a)
    y=30+u*2+10*reach
    k=3*reach
    p.p(4,70,43,72,31,76,27,82,30,87,y+1,84,y+7,80,y+10,79,47,83,53,76,48)
    p.p(6,67,44,71,35,75,29,81,31,88,y+1,85,y+5,78,43,80,49,74,44,73,39)
    p.p(8,69,40,73,32,78,31,88,y+2,83,y+5,76,38,74,44,73,37)
    p.p(10,71,38,76,33,81,32,87,y+2,82,y+4,77,36,74,39)
    p.l(11,73,36,77,34,82,33,88,y+2,93+k,y+1)
    p.l(13,77,34,81,33,84,y+2)
    p.l(7,67,43,71,41,75,36,79,35)
    p.l(5,70,46,74,40,77,38,84,y+6,91+k,y+3)
    p.l(8,72,44,74,41,77,39,82,y+6)
    p.l(5,74,41,75,46,80,51,83,53)
    p.l(6,78,40,77,44,81,49)
    p.l(9,74,33,77,31,81,31,84,y+1)
    p.l(6,68,31,72,27,76,26,80,29)
    p.l(8,68,31,72,28,77,27,79,29)
    p.l(9,70,27,72,22,75,18)
    p.l(10,66,27,69,21,74,17)
    p.l(6,62,29,66,26,69,22)
    # A lit edge rolled back over the nearer palm. The folds lose contrast
    # toward the inside of the robe, so they read as the same cloth.
    v=round(cos(a*2-.5))
    p.p(4,6,73,11,66+v,17,62+v,26,66+v,33,70+v,40,74,44,79,
          36,76,29,71+v,19,68+v,12,70+v,7,76)
    p.p(8,6,73,11,65+v,17,61+v,24,64+v,34,70+v,41,74,34,73+v,
          27,69+v,17,66+v,10,71+v,6,75)
    p.p(10,6,73,11,65+v,16,61+v,22,62+v,26,65+v,34,70+v,27,68+v,
          18,65+v,14,66+v,9,70+v)
    p.l(12,6,73,10,67+v,15,63+v,20,63+v,26,66+v,32,69+v)
    p.l(13,9,68+v,14,64+v,18,63+v,22,64+v)
    p.l(14,12,66+v,15,64+v,18,64+v)
    p.l(9,22,65+v,27,67+v,33,71+v,38,72+v)
    p.l(6,25,66+v,28,64+v,31,61+v)
    p.l(8,23,58+v,29,61+v,33,65+v)
    p.l(10,8,63+v,13,59+v,18,58+v,25,61+v)
    p.l(12,10,61+v,14,59+v,18,59+v)
    p.l(9,8,55+v,12,52+v,17,51+v,23,54+v)
    p.l(11,9,53+v,14,51+v,18,51+v)
    p.l(6,12,46+v,16,44+v,24,48+v,30,52+v)
    p.l(8,8,46+v,14,42+v,19,43+v,24,47+v)
    p.l(10,8,46+v,13,43+v)
    p.l(7,40,74,43,78,45,83,44,87)
    p.l(6,32,74,38,77,42,82,42,86)
    p.l(8,35,76,39,79,41,83)
    p.l(6,7,70,10,66+v,14,63+v,19,62+v,23,63+v)
    p.l(8,6,69,11,63+v,15,62+v,18,62+v)
    p.l(10,9,65+v,14,62+v,20,62+v,23,63+v)
    p.l(6,7,73,9,71+v,14,68+v,19,67+v)
    p.l(11,10,68+v,15,65+v,21,65+v,25,66+v)
    p.l(5,13,70+v,17,68+v,23,68+v,28,71+v)
    p.l(6,28,70+v,35,73+v,43,76,47,77)
    p.l(8,29,69+v,36,72+v,41,73,47,74)
    p.l(9,29,68+v,34,71+v,39,72+v)
    p.l(6,35,74+v,40,75+v,45,79,46,84)
    p.l(7,15,74+v,16,77+v,18,79+v)

def face(p,f,cry):
    # Mouth corners sag as the hood is drawn taut.
    d=round(cry*6)
    p.p(8,10,27,18,15,23,9,29,8,37,13,44,21,47,26,40,26,34,20,23,16,19,26,12,34)
    p.p(10,10,27,17,17,22,10,28,8,34,11,41,17,44,21,32,16,25,13,21,17,17,26,12,31)
    p.p(12,13,23,19,14,23,10,28,9,32,11,26,11,21,16,18,22,14,26)
    p.p(14,18,18,22,11,26,10,24,12)
    p.l(13,25,10,29,10,35,13,38,16)
    p.l(6,23,12,32,14,41,21,51,26)
    p.l(9,28,14,35,16,46,25)
    p.p(5,12,32,21,17,25,14,30,17,39,21,44,29,43,38,38,43,41,47,34,46,29,49,22,42,19,33)
    p.p(3,12,28,21,16,24,13,28,15,36,19,43,24,39,27,32,26,26,23,22,23,20,28,14,32)
    p.p(1,13,28,22,17,24,16,22,23,19,27,15,28)
    p.p(1,25,15,30,18,39,21,36,24,30,23,26,20)
    p.p(2,13,29,19,28,17,32,15,33)
    p.l(10,12,31,18,29,22,26,24,19,26,22,32,25,39,25)
    p.l(13,24,12,24,16,26,20)
    p.l(9,21,20,18,22,15,26)
    p.l(12,26,22,30,24,36,25)
    p.q(14,25,18,23,21,22,24,16,28,33,25)
    p.p(7,22,30,26,25,31,26,37,31,40,39+d,36,44+d,31,42+d,26,45+d)
    p.p(10,23,31,26,26,30,26,34,29,38,38+d,34,37+d,30,39+d,28,43+d,24,38)
    p.l(12,23,31,26,27,30,27,34,30)
    p.p(16,25,32,27,28,31,28,34,31,37,38+d,34,37+d,29,39+d,28,41+d,25,36)
    p.p(1,26,33,28,30,32,30,35,35+d,35,37+d,31,37+d,28,39+d)
    p.p(18,28,37+d,32,34+d,35,36+d,34,38+d,30,39+d)
    p.p(20,30,37+d,32,36+d,34,37+d,30,39+d)
    p.p(22,25,32,27,29,31,29,33,31,28,31,26,34)
    p.l(24,26,32,28,30,31,30)
    p.l(23,29,39+d,32,37+d,35,37+d)
    p.l(14,29,41+d,33,39+d,36,39+d)
    p.l(11,20,31,21,37,26,44+d,30,46+d)
    p.l(6,18,33,20,41,24,46+d,29,49+d)
    p.l(9,31,43+d,35,42+d,39,44+d,42,49+d)
    p.l(3,29,47+d,33,44+d,37,44+d,41,48+d)
    p.l(11,38,29,43,33,48,34,52,36)
    p.l(8,39,32,44,36,51,39)
    p.l(5,42,38,46,41,51,42)
    # Contour the sunken cheek and continue the temple fold into the robe.
    p.p(7,38,26,43,29,52,32,49,33,45,33,42,30)
    p.l(10,38,25,42,28,47,30,51,30)
    p.l(6,35,27,38,29,41,37,44,40,47,41)
    p.l(9,43,37,47,39,52,40)
    p.l(11,14,33,18,30,19,30)
    p.l(5,14,34,16,37,21,41)
    p.l(8,11,37,15,41,20,43)
    p.l(6,38,14,44,20,53,25,57,25)
    p.l(9,38,16,44,22,51,25,56,26)
    p.l(11,39,16,46,22,51,24)
    p.l(7,10,32,12,38,19,42,25,47+d)
    p.l(9,11,32,13,37,18,39,22,44+d)
    p.l(5,14,33,19,36,23,43+d,28,47+d)
    p.l(8,22,37,25,42+d,29,45+d)
    p.l(10,27,45+d,31,43+d,35,42+d,39,45+d)
    p.l(12,29,43+d,33,41+d,36,41+d)
    p.l(7,34,27,38,32,41,39+d,46,43+d)
    p.l(9,39,29,42,34,48,37,54,38)
    p.l(8,40,26,47,30,54,31)
    p.l(6,41,25,48,28,56,29)
    p.l(12,20,20,18,24,16,27)
    p.l(9,28,17,33,20,39,22)
    p.l(6,29,19,32,22,36,23)
    p.q(13,40,17,14,33,42,29,46,30,32,41+d)
    if f not in (7,8):
        for x,y in [(19,25),(32,21)]:
            p.l(27,x-1,y+1,x,y-1)
            p.q(28,x,y,x+1,y)
            p.q(29,x,y)
            if 12<=f<=18 or 23<=f<=25:p.spark(x,y,2,28,30)

SILK=(3,5,8,11,13,9,6)
DIGIT=(4,7,10,12,10)
def hands(p,f,reach):
    a=tau*f/36
    u=sin(a*2)
    k=reach
    # Far sleeve and arm reach above the grid. The claws bite into the line.
    tip=97+4*k
    y=30+u*2+10*k
    p.ribbon([(65,39,9),(72,32,8),(80,34,6),(90+3*k,y+4,4),(tip,y,3)],SILK,
             glints=[(.08,.27,.15,12),(.45,.87,.13,14)])
    p.p(6,84,38,91+3*k,y,tip,y-3,tip+2,y,tip-3,y+5,91+3*k,y+6)
    p.p(10,86,37,93+3*k,y,tip,y-2,tip,y+1,93+3*k,y+4)
    for i,coords in enumerate([
            [(92,2),(95,-8),(100,-13),(105,-12)],
            [(98,0),(104,-5),(109,-5),(113,-1)],
            [(97,2),(104,3),(109,6),(111,11)],
            [(89,4),(93,9),(96,14),(98,18)]]):
        pts=[(x+3*k+e*.55*u,y+v+cos(a*2+i)*e*.9+k*(1-i*.62)*e*3,r)
             for e,((x,v),r) in enumerate(zip(coords,(2.75,2,1.3,.22)))]
        p.ribbon(pts,DIGIT,glints=[(.06,.68,.38,14)])
    p.p(5,74,31,86,y,92+3*k,y,98+3*k,y-2,100+3*k,y+4,93+3*k,y+5,84,y+10,77,47)
    p.p(7,73,30,85,y,92+3*k,y+1,95+3*k,y-2,96+3*k,y+2,91+3*k,y+4,82,y+9,77,45)
    p.p(9,75,31,84,y,90+3*k,y+1,95+3*k,y-2,93+3*k,y+2,83,y+6,76,41)
    p.p(11,78,33,86,y+1,95+3*k,y,91+3*k,y+2,86,y+3,81,y+5)
    p.l(12,79,36,86,y+2,92+3*k,y+1,98+3*k,y)
    p.l(10,89+3*k,y+2,94+3*k,y+3,96+3*k,y+4)
    p.l(8,92+3*k,y,98+3*k,y+1,100+3*k,y+2)
    p.l(11,94+3*k,y-1,96+3*k,y-2)
    p.q(13,91+3*k,y+1,94+3*k,y-1)
    x=21+sin(a*2-.5)*2-2*k
    v=80+cos(a*2)*2+8*k
    p.ribbon([(17,60,7),(18,70,6),(x,v-4,4),(x+1,v,5)],SILK,glints=[(.33,.79,.07,14)])
    for i,coords in enumerate([
            [(-3,-1),(-7,6),(-12,10),(-13,15),(-12,19)],
            [(-1,1),(-3,6),(-5,12),(-5,18),(-3,23)],
            [(2,-1),(4,6),(8,11),(9,17),(8,20)],
            [(3,-2),(10,1),(15,2),(19,5),(21,10)]]):
        pts=[(max(6,x+dx+k*j*(i-1)*.52+sin(a*2+i)*j*.32),
              v+dy+cos(a*2+i)*j*.65-k*j*.7,r)
             for j,((dx,dy),r) in enumerate(zip(coords,(3.4,2.8,2,1.25,.25)))]
        p.ribbon(pts,SILK,glints=[(.14,.66,.2,14)])
    p.p(7,x-5,v-6,x-1,v-9,x+5,v-4,x+5,v+1,x+1,v+4,x-5,v+1)
    p.p(10,x-3,v-8,x+1,v-6,x+3,v,x+1,v+3,x-3,v+1)
    p.l(13,x-2,v-5,x-1,v,x+1,v+3)
    p.l(9,x+2,v-3,x+5,v-1,x+7,v+1)
    p.p(9,15,65,21,65,x+3,v-6,x+6,v-1,x+1,v+2,x-4,v+5,x-3,v-1)
    p.p(11,16,65,21,67,x,v-3,x+2,v+2,x,v,x-4,v+4,x-2,v-3)
    p.l(13,18,67,x-1,v-3,x-3,v+2)
    p.l(10,x+1,v-2,x+4,v-1,x+8,v+1)
    p.l(12,x+1,v-4,x+6,v,x+8,v+1)
    p.l(12,x,v-2,x+2,v+1,x+3,v+5)
    p.l(8,x-1,v+1,x-3,v+5)
    p.l(7,14,68,16,75,x-3,v-2,x-5,v+2)
    p.q(14,18,70,x-1,v-3)

def compose(g,f):
    pull,pinch,cry,w,y=keys(f,(0,0,0,.4,0,0),(4,.1,0,.15,.4,-2),(7,-.12,0,0,.65,0),
                            (10,-.1,0,.6,.35,1),(13,.55,0,1,.4,-1),(15,.92,0,1,.6,-1),
                            (16,1,.06,.96,.8,0),(17,1,.22,.85,1,0),(18,1,.63,.6,1,0),
                            (19,1,.95,.1,.9,0),(20,1,1,0,.7,0),(21,1,.96,.1,.68,0),
                            (22,.85,.67,.5,.5,0),(23,.6,.25,.7,.2,0),(24,.32,.04,1,0,0),
                            (25,.06,0,1,-.38,-1),(28,0,0,.68,-.32,-1),(32,.1,0,.35,-.19,1),(36,0,0,.4,0,0))
    p=Loom(g.im,pinch,0,y+1)
    a=tau*f/36
    # Shadowed lining is behind the hand, with a bright reflected edge.
    p.p(1,6,56,17,50,30,58,40,72,43,82,41,97,36,87,28,80,17,85,10,83,5,77)
    p.p(4,7,61,17,54,30,62,38,72,42,82,40,94,37,85,29,79,16,84,10,82,6,76)
    p.p(2,7,74,16,61,23,63,38,72,41,86,26,76,15,82)
    p.l(6,7,75,8,79,13,83)
    p.l(7,11,81,14,82)
    hands(p,f,pull)
    cloth(p,f,w,sin(a*2))
    folds(p,f,pull)
    face(p.at(round(1.7*sin(a*2)),round(sin(a)*1.5)-round(cry)),f,cry)
    if 13<=f<=26:
        # Projector ray with a travelling knot, then a short, bright crease.
        span,t=keys(f,(13,3,21),(15,16,34),(17,37,52),(19,57,64),(21,57,64),
                      (23,35,84),(25,9,105),(26,3,116))
        x0=max(5,round(t-span));x1=min(122,round(t+span))
        def axis(x):return round(64-.59*(x-64))
        if pinch>.6:
            g.l(8,x0,axis(x0),x1,axis(x1),w=3)
            g.l(12,x0+3,axis(x0+3),x1-3,axis(x1-3),w=2)
        g.l(15,x0,axis(x0),x1,axis(x1))
        g.spark(t,axis(t),2+round(pinch*3),13,15)
        if f in (18,19,20,21,22):
            for x in [18,37,79,103]:
                g.spark(x,axis(x),2,11,15)
        if 19<=f<=25:
            for i in range(10):
                u=(i*17)%90+19
                r=(f-18)*(i%3+1)*1.25
                v=axis(u)+(-1 if i%2 else 1)*r
                g.q(13 if f<23 else 9,u,v)
                if i%3==0 and f<23:g.q(14,u+1,v)

def draw(f):
    return paint(PAL,compose,f)

if __name__=='__main__':export('singular-shade',draw)
