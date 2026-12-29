// Compose contact shading at the source resolution. A tightly cropped
// sprite needs a few extra rows beneath its lowest support.
export function buildingBase(sprite,box,bottom,bottoms) {
  const kind=sprite.dataset?.footing;
  const layer=sprite.ownerDocument.createElement('canvas');
  layer.width=box.w;
  layer.height=Math.max(box.h,bottom+3);
  const g=layer.getContext('2d');
  function block(c,x,y,w=1,h=1) {
    g.fillStyle=c;
    g.fillRect(x,y,w,h);
  }
  // Narrow, broken penumbra following the hem, snow and masonry. Leave
  // gaps between the supports open to the colour of the underlying tile.
  for (const [x,y] of bottoms.entries()) {
    if (!y) continue;
    block('#10102440',x,y-1,1,3);
    block('#0e0e22a8',x,y-1,1,2);
    if ((x*13)%7<3) block('#17152b29',x,y+2);
  }
  g.drawImage(sprite,box.x,box.y,box.w,bottom,0,0,box.w,bottom);
  // Extra ground details on the two 96 px places cells.
  if (kind==='observatory') {
    // The bottom tread meets a course of darker stone between the drifts.
    block('#352e42',56,91,21);
    block('#796577',57,91,8);
    block('#625466',66,91,7);
    block('#b59887',60,91,4);
    block('#3b354b',57,92,18);
    // Low, uneven snow lips along the two wings and the edge of the steps.
    for (const [x,y,w] of [[5,87,9],[17,90,8],[30,91,7],[47,93,7],[74,91,6],[81,87,10]]) {
      block('#383b59',x-1,y,w+1);
      block('#62678c',x+1,y,w-2);
      block('#959cc1',x+1,y-1,w-3);
      block('#c1c6e5',x+2,y-1,2);
    }
    for (const [x,y,w] of [[9,89,2],[13,90,1],[27,92,2],[40,93,2],[52,94,1],[78,93,2],[86,89,3],[91,88,1]])
      block('#aab7da96',x,y,w);
  } else if (kind==='camp') {
    // A worn strip of ground beneath the open flaps and two buried pegs.
    block('#362335a6',44,82,19,3);
    block('#82543594',46,84,11,2);
    block('#b8834c7a',50,85,5);
    for (const [x,y] of [[7,82],[90,79]]) {
      block('#171427',x-1,y-3,3,5);
      block('#906448',x,y-2,1,3);
      block('#d3a66b',x-1,y-3,2);
      block('#241a27aa',x-2,y+2,5);
    }
    for (const [x,y,w] of [[10,85,3],[17,87,2],[30,88,3],[43,89,2],[48,86,3],[55,87,2],[70,87,3],[82,85,2],[88,83,2]]) {
      block('#211929ac',x-1,y,w+1);
      block('#997657b3',x,y-1,w-1);
    }
  }
  return layer;
}
