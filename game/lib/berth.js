// The dock is the interaction and pathfinding anchor. Its boat floats
// alongside, never on a walkable tile. Coordinates here are in world tiles.
export function berth(dock, spawn) {
  const size = 4.65;
  return {x:dock.x+.5-3.1, y:dock.y+(spawn.face[1] > 0 ? 2.45 : 1.45), size};
}

// Use the hull and sail for pointer input, but leave the water beside the
// mast alone. Keyboard boarding always happens at the head of the pier.
export function aboard(boat, x, y) {
  const u = (x-boat.x)/boat.size, v = (boat.y-y)/boat.size;
  if (v<0 || v>1) return false;
  return Math.abs(u) < (v < .22 ? .31 : v < .64 ? .43 : .15);
}

export function drawBerth(g, dock, boat, image, T, time, lit, light) {
  const edge = (dock.x+.18)*T, end = (dock.y+.52)*T;
  const x = boat.x*T, y = boat.y*T + Math.round(.032*T*Math.sin(time/970));
  const size = boat.size*T;
  g.save();
  g.imageSmoothingEnabled=false;
  // Ripples interrupt the reflection. The visible waterline cuts off the
  // dry keel and its surrounding transparent border on the sprite sheet.
  const sourceHeight = Math.round(image.height*.91);
  for (let k=0;k<11;k++) {
    g.globalAlpha = .32*(1-k/11);
    const wobble = Math.round(T*.074*Math.sin(k*1.7+time/490));
    g.drawImage(image, 0, sourceHeight-3-k*3, image.width, 3,
      x-size/2+wobble, y+k*size/65, size, size/77);
  }
  g.globalAlpha=1;
  g.drawImage(image,0,0,image.width,sourceHeight,x-size/2,y-size*.91,size,size*.91);
  for (let k=0;k<9;k++) {
    const wave = Math.sin(k*8.23+time/670);
    g.fillStyle=k%2?'#a6c4ee98':'#5d83b6bd';
    g.fillRect(x+(k-4)*T*.31+wave*T*.06,y+T*(k%3)*.035,T*(.16+.07*wave),Math.max(1,T*.022));
  }
  // Mooring line and belaying post. Keep the centre of the planks clear.
  for(const [colour,width] of [['#181322',.058],['#bc9467',.023]]){
    g.strokeStyle=colour; g.lineWidth=T*width;
    g.beginPath(); g.moveTo(x+size*.29,y-size*.16);
    g.quadraticCurveTo(edge-T*.56, Math.max(end,y-size*.16)+T*.26,edge,end);
    g.stroke();
  }
  // The iron shoe ends at .20 tiles. Expose one terrain pixel of shade
  // along its bottom edge, keeping both corners on the narrowest plank.
  const shoe=.25;
  for(const [colour,w,h,top] of [['#090b218c',shoe,2/32,.20-1/32],
    ['#21192a',.19,.47,-.27],['#765047',.12,.39,-.25],['#dbaf71',.18,.06,-.27],['#bd986d',.18,.065,-.04],
    ['#21192a',shoe,.085,.115],['#755358',.20,.04,.125]]) {
    g.fillStyle=colour; g.fillRect(edge-T*w/2,end+T*top,T*w,T*h);
  }
  if(lit) light(g,x+size*.296,y-size*.21,T*.88);
  g.restore();
}
