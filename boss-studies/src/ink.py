"""Small indexed drawing kit for the three spirits. Draw directly at 1×."""
from pathlib import Path
from math import hypot
import numpy as np
from PIL import Image, ImageDraw

def keys(f, *poses):
    """Piecewise linear exposure chart, including the last return to frame 0."""
    for a,b in zip(poses,poses[1:]):
        if a[0]<=f<=b[0]:
            t=(f-a[0])/(b[0]-a[0])
            return tuple(v+(w-v)*t for v,w in zip(a[1:],b[1:]))
    return poses[-1][1:]

def spline(knots, steps=7):
    n=np.asarray(knots, dtype=float)
    n=np.concatenate(([2*n[0]-n[1]],n,[2*n[-1]-n[-2]]))
    a,b,c,d=n[:-3],n[1:-2],n[2:-1],n[3:]
    t=np.arange(steps)[None,:,None]/steps
    v=b[:,None]+.5*t*((c-a)[:,None]+t*((2*a-5*b+4*c-d)[:,None]+t*(-a+3*b-3*c+d)[:,None]))
    return np.vstack((v.reshape(-1,n.shape[1]),knots[-1]))

class Ink:
    def __init__(self,img,x=0,y=0,s=1):
        self.im=img
        self.d=ImageDraw.Draw(img)
        self.x,self.y,self.s=x,y,s

    def at(self,x=0,y=0,s=1):
        return Ink(self.im,self.x+self.s*x,self.y+y,s*self.s)

    def xy(self,x,y):
        return round(self.x+self.s*x),round(self.y+y)

    def pts(self,a):
        return [self.xy(u,v) for u,v in zip(a[::2],a[1::2])]

    def p(self,c,*a):
        self.d.polygon(self.pts(a),fill=c)

    def l(self,c,*a,w=1):
        self.d.line(self.pts(a),fill=c,width=w,joint='curve')

    def q(self,c,*a):
        self.d.point(self.pts(a),fill=c)

    def oval(self,c,x,y,rx,ry):
        u,v=self.xy(x,y)
        self.d.ellipse((u-round(rx),v-round(ry),u+round(rx),v+round(ry)),fill=c)

    def spark(self,x,y,r,base,light):
        self.l(base,x-r,y,x+r,y)
        self.l(base,x,y-r-1,x,y+r+1)
        if r>=3:
            self.p(base,x-2,y,x,y-2,x+2,y,x,y+2)
            self.l(light,x,y-2,x,y+2)
            self.l(light,x-1,y,x+1,y)
        self.q(light,x,y)

    def ribbon(self, knots, colours, *, border=1, edges=None, glints=(),steps=6):
        """Draw the two hems, then fill ribbons of flat colour between them.
        Every knot is (x,y,half-width). Glints follow the local surface normal.
        """
        path=spline(knots,steps)
        spine=path[:,:2]
        velocity=np.gradient(spine,axis=0)
        normal=np.column_stack((-velocity[:,1],velocity[:,0]))
        normal/=np.maximum(.001,np.hypot(*velocity.T)[:,None])
        width=np.maximum(.12,path[:,2:3])
        def offset(k,add=0):
            arr=spine+normal*(width+add)*k
            arr[:,0]=self.x+self.s*arr[:,0]
            arr[:,1]+=self.y
            return list(map(tuple,np.rint(arr).astype(int).tolist()))
        def band(a,b,col):
            self.d.polygon(a+b[::-1],fill=col)
        if border is not None:
            band(offset(-1,1),offset(1,1),border)
        if edges is None:
            edges=np.linspace(-1,1,len(colours)+1)
        # Overpainting preserves uninterrupted diagonals even on a narrow tip.
        left=offset(edges[0])
        for j,c in enumerate(colours):
            right=offset(edges[j+1])
            band(left,right,c)
            left=right
        for start,end,place,c in glints:
            pts=offset(place)[round(start*(len(path)-1)):round(end*(len(path)-1))+1]
            if len(pts)>1:self.d.line(pts,fill=c)

def paint(palette,func,f):
    layer=Image.new('L',(128,128))
    func(Ink(layer),f)
    rgba=[(0,0,0,0)]+[tuple(bytes.fromhex(c))+(255,) for c in palette.split()]
    return Image.fromarray(np.asarray(rgba,dtype='uint8')[np.array(layer)])

def export(slug,draw):
    out=Path(__file__).resolve().parents[1]/'sprites'/(slug+'.png')
    out.parent.mkdir(exist_ok=True,parents=True)
    sheet=Image.new('RGBA',(768,768))
    for f in range(36):
        a=draw(f)
        l,t,r,b=a.getbbox()
        assert min(l,t,128-r,128-b)>=3,(slug,f,a.getbbox())
        sheet.paste(a,(f%6*128,f//6*128))
    sheet.save(out,optimize=True)
