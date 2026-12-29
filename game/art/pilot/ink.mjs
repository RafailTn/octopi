// Integer ink marks for the editable cel drawings. Node only, no game runtime dependency.
import { deflateSync, crc32 } from 'node:zlib';
import { writeFileSync } from 'node:fs';
export function sheet(file,w,h,cols,poses,draw){
  const W=w*cols,H=h*Math.ceil(poses.length/cols),stride=W*4+1;
  const bytes=Buffer.alloc(stride*H);
  let origin;
  function dot(c,x,y){
    x=Math.round(x);y=Math.round(y);
    if(x>=0&&y>=0&&x<w&&y<h)bytes.writeUInt32BE((c*256+255)>>>0,origin+x*4+y*stride);
  }
  function line(c,...pts){
    for(let i=2;i<pts.length;i+=2){
      const x=pts[i-2],y=pts[i-1],dx=pts[i]-x,dy=pts[i+1]-y,d=Math.max(1,Math.abs(dx),Math.abs(dy));
      for(let j=0;j<=d;j++)dot(c,x+j*dx/d,y+j*dy/d);
    }
  }
  function poly(c,...pts){
    const p=[...pts,pts[0],pts[1]];
    for(let y=0;y<h;y++){
      const xx=[];
      for(let i=2;i<p.length;i+=2){
        const x1=p[i-2],x2=p[i],y1=p[i-1],y2=p[i+1];
        if((y1>y)!==(y2>y))xx.push(x1+(x2-x1)*(y-y1)/(y2-y1));
      }
      xx.sort((a,b)=>a-b);
      for(let i=0;i<xx.length;i+=2)for(let x=Math.ceil(xx[i]);x<=xx[i+1];x++)dot(c,x,y);
    }
    line(c,...p);
  }
  poses.forEach((pose,i)=>{
    origin=1+(i%cols)*w*4+Math.floor(i/cols)*h*stride;
    draw({dot,line,poly},pose,i);
  });
  const num=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b;};
  const chunk=(type,data)=>{const a=Buffer.concat([Buffer.from(type),data]);return Buffer.concat([num(data.length),a,num(crc32(a))]);};
  writeFileSync(new URL('../../img/pilot/'+file+'.png',import.meta.url),Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([num(W),num(H),Buffer.from([8,6,0,0,0])])),
    chunk('IDAT',deflateSync(bytes)),chunk('IEND',Buffer.alloc(0))]));
}
