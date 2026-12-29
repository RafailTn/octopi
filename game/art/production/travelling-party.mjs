// Run with Node 22+ to verify these native plates. Pass --write to reapply
// the details after a re-export of the source art. This stays out of the game.
import { AVATARS } from '../../lib/follower.js';
import {readFileSync, writeFileSync} from 'node:fs';
import {deflateSync, inflateSync, crc32} from 'node:zlib';
// The night plates use either an indexed palette or 8-bit RGBA. Keep the
// existing colour type, filters, transparency and palette of each source.
function plate(name, width, height) {
  const file = new URL('../../img/night/'+name+'.png', import.meta.url);
  const png = readFileSync(file), chunks = [];
  const w = png.readUInt32BE(16), h = png.readUInt32BE(20);
  const bytes = png[25] === 3 ? 1 : 4;
  if (w !== width || h !== height || png[24] !== 8 || ![3,6].includes(png[25]) || png[28]) throw Error('Unexpected sprite format');
  for (let i=8; i<png.length;) {
    const n=png.readUInt32BE(i);
    chunks.push([png.toString('ascii',i+4,i+8),png.subarray(i+8,i+8+n)]);
    i+=12+n;
  }
  const palette = chunks.find(([k])=>k==='PLTE')?.[1];
  const stride=w*bytes, pixels=Buffer.alloc(h*stride);
  const data=inflateSync(Buffer.concat(chunks.filter(([k])=>k==='IDAT').map(([,v])=>v)));
  // Apply the original row predictors in both directions.
  function filter(encode) {
    for(let i=0; i<pixels.length; i++) {
      const col=i%stride, row=Math.floor(i/stride);
      const a=col<bytes?0:pixels[i-bytes], b=row?pixels[i-stride]:0, c=col<bytes||!row?0:pixels[i-stride-bytes];
      const p=a+b-c, pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);
      const f=[0,a,b,(a+b)>>1,pa<=pb&&pa<=pc?a:pb<=pc?b:c][data[row*(stride+1)]];
      if (encode) data[i+row+1]=pixels[i]-f;
      else pixels[i]=data[i+row+1]+f;
    }
  }
  filter(false);
  const original = Buffer.from(pixels);
  function get(x,y) {
    const i=(y*w+x)*bytes;
    if (palette) return pixels[i] ? palette.readUIntBE(3*pixels[i],3) : null;
    return pixels[i+3] ? pixels.readUIntBE(i,3) : null;
  }
  function put(x,y,colour,alpha) {
    if(get(x,y)===null) throw Error('Outside the drawing at '+[x,y]);
    const i=(y*w+x)*bytes;
    if (palette) {
      let j=1;
      while(j*3<palette.length && palette.readUIntBE(j*3,3)!==colour)j++;
      if(j*3>=palette.length) throw Error('Missing palette colour '+colour.toString(16));
      pixels[i]=j;
    } else {
      pixels.writeUIntBE(colour,i,3);
      if(alpha!==undefined) pixels[i+3]=alpha;
    }
  }
  function finish() {
    if (original.equals(pixels)) return;
    if (!process.argv.includes('--write')) throw Error('Run with --write to update '+name+'.png');
    filter(true);
    const parts=[png.subarray(0,8)];
    let image=deflateSync(data,{level:9});
    for(let [type,body] of chunks) {
      if(type==='IDAT') {
        if(!image) continue;
        body=image; image=null;
      }
      const chunk=Buffer.alloc(12+body.length);
      chunk.writeUInt32BE(body.length);
      chunk.write(type,4);
      body.copy(chunk,8);
      chunk.writeUInt32BE(crc32(chunk.subarray(4,-4)),8+body.length);
      parts.push(chunk);
    }
    writeFileSync(file,Buffer.concat(parts));
  }
  return {w,get,put,finish};
}

const companions = plate('companions',432,72*AVATARS.length);
const travellers = plate('travellers',384,384);
const stride = plate('stride',384,192);
const residents = plate('remnants',768,576);

function pen(sheet, size, index) {
  const x0 = (index*size) % sheet.w, y0 = Math.floor(index*size/sheet.w)*size;
  return (x,y,...colours) => colours.forEach((c,i) => sheet.put(x0+x+i,y0+y,c));
}

// These touch-ups affect the front-facing pose in column zero. Coordinates are local.
const still = name => pen(companions,72,AVATARS.indexOf(name)*6);
const gosset = still('gosset');
gosset(31,19,0xe8a475,0xf4b27a,0xf9bc81);
gosset(38,19,0xde986a,0xf3b480,0xf8b77c,0xe7a673);
gosset(34,20,0xea9d65);
gosset(37,20,0xe89760,0xe59662);

const grassmann = still('grassmann');
grassmann(33,32,0x382735,0x392937);
grassmann(35,33,0x231830,0x2d2035,0x382536,0x392738,0x2d1f34,0x25172e);
grassmann(41,32,0x3c2b39,0x332332);

const lagrange = still('lagrange');
lagrange(29,24,0xe1a950);
lagrange(42,24,0xd39844);

const gauss = still('gauss');
gauss(27,6,0x764942,0x916049);
gauss(29,5,0x95604b,0x99624c,0x90604c);
gauss(32,4,0x83564a,0x905e4a,0x895746,0x7d5144,0x63413e);

const wright = still('wright');
wright(39,34,0xf7c785,0xffcf8a);
wright(38,35,0xf3bd78,0xbe793f);
wright(40,38,0x56353a,0x664035,0x653c32,0x58363a,0x462b31);
wright(41,39,0x432831);

const snow = still('snow');
snow(32,22,0x855742);
snow(32,23,0xba7a52,0xd79767);
snow(33,24,0xa76546,0xca875d);
snow(34,25,0x865039);
snow(42,23,0xc28355);

// Reuse the night palette. Hold the same brim shadow, cheek lights and
// lower jaw through both front contacts. The lantern and scarf stay fixed.
for (const frame of [0,1,2]) {
  const draw=pen(travellers,96,frame);
  draw(45,19,0x573837,0x68453a,0x754c45,0x865a49,0x754c45,0x68453a,0x573837);
  draw(45,20,0x865a49,0xa67a65,0xa77856,0xb48a6e,0x9b7359,0x956958,0x774739);
  draw(45,21,0xa86b50,0xd3a997,0xc49569,0x956958,0xb48a6e,0xc99b8a,0x865a49);
  draw(45,22,0x865a49,0xb48a6e,0xa77856,0x86573a,0x9b7359,0xa67a65,0x754c45);
  draw(46,23,0x865a49,0x956958,0x68453a,0x886457,0x754c45);
  draw(46,24,0x573837,0x754c45,0x865a49,0x68453a,0x4a322b);
}
for (const frame of [0,1,2,3]) {
  const draw=pen(stride,96,frame);
  draw(56,21,0x724d46,0x66443b,0x5c413c);
  draw(55,22,0x785449,0x9b725b,0x946a58,0xb6887b,0x785449);
  draw(55,23,0x946a58,0xa5796a,0xb6887b,0xc59787,0x946a58);
  draw(54,24,0x785449,0x946a58,0xa5796a,0x9b725b,0x724d46);
  draw(55,25,0x66443b,0x785449,0x724d46,0x5c413c);
  draw(56,26,0x563939,0x5c413c);
}

// Move each tied end one pixel away from the coat during a long front step.
// Copy the adjacent fabric into the vacated pixel. Roots and rest stay still.
for (const frame of [9,10]) {
  const draw=pen(travellers,96,frame);
  const read=(x,y)=>travellers.get((frame%4)*96+x,192+y);
  // Both source drawings have the same copper knot. Locate it before
  // shifting so a second build never moves the ends another pixel.
  if (read(41,41) === 0xa35a4b) continue;
  if (read(42,41) !== 0xa35a4b) throw Error('Check the position of the braid in frame '+frame);
  for (let y=40;y<=44;y++) {
    draw(39,y,...[40,41,42,43,44].map(x=>read(x,y)));
    draw(56,y,...[55,56,57,58,59].map(x=>read(x,y)));
  }
}

// These two details belong to the still plate as well as the moving rig.
// Close the translucent break where the postman's torn hem meets its thread.
residents.put(7*96+21,45,0x26373e,208);
residents.put(7*96+21,46,0x36464c,199);
residents.put(7*96+65,82,0x26303a,220);
residents.put(7*96+66,82,0x202c33,166);
residents.put(7*96+66,83,0x263138,225);

// Fern occupies only 21 pixels at distant zoom. Keep the amber eye
// under the brim, with a single row of deep shadow beneath it.
const fern = pen(residents,96,34);
fern(62,37,0x322323,0xb26a2c,0xd38a35,0xffcb65,0xffcb65,0xffcb65,0xffcb65,0xd38a35,0x322323);
fern(62,38,0x322323,0xb26a2c,0xd38a35,0xd38a35,0xd38a35,0xd38a35,0xd38a35,0xc3782c,0x322323);
fern(62,39,...Array(9).fill(0x322323));

for (const image of [companions, travellers, stride, residents]) image.finish();
