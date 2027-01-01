// Distance in tiles covered by one half-cycle of the side walk.
export const STEP_LENGTH = 1.25;

export const WALK_FRAMES = 32;

export function walkIndex(phase) {
  return Math.round(phase * WALK_FRAMES / (2*Math.PI)) % WALK_FRAMES;
}

// Right-facing poses in the 96px traveller cell. Each row gives the ankle
// offset, heel lift, boot angle and knee position. First half bears weight,
// second half recovers. The opposite leg starts eight poses later.
const walk = [
  [14,1,-9, 8,66], [13.5,0,0, 9,66], [12.5,0,0, 10,67], [10,0,0, 9,67],
  [0,0,0, 4,66], [-10,0,0, -2,66], [-12.5,1,7, -3,65], [-14,2,14, -4,65],
  [-14,3,21, -3,66], [-13,5,26, -1,66], [-10,7,27, 2,66], [-6,8,23, 5,65],
  [0,7,15, 8,64], [6,5,5, 10,64], [10,3,-5, 10,64], [13,2,-10, 9,65],
];

export function footPose(phase) {
  const pos = (phase * 8 / Math.PI % 16 + 16) % 16;
  const i = Math.floor(pos);
  const [x,lift,degrees,kneeX,kneeY] = walk[i].map((v,j) =>
    v + (walk[(i+1)%16][j]-v)*(pos-i));
  return { x, lift, pitch: degrees*Math.PI/180, kneeX: 48+kneeX, kneeY };
}

function leg(g, foot, far, drop, idle) {
  const { kneeX, kneeY } = foot, x = 48+foot.x, y = 84-foot.lift;
  const ink = '#151324';
  function stroke(col, width, ax,ay,bx,by) {
    g.strokeStyle = col; g.lineWidth = width;
    g.beginPath(); g.moveTo(ax,ay); g.lineTo(bx,by); g.stroke();
  }
  g.lineCap = 'round';
  stroke(ink,11,48,52+drop,kneeX,kneeY);
  stroke(far ? '#262035' : '#44324b',8,48,52+drop,kneeX,kneeY);
  stroke(ink,9,kneeX,kneeY,x,y);
  stroke(far ? '#332330' : '#59404a',6,kneeX,kneeY,x,y);
  stroke(far ? '#47303a' : '#8c6156',2,kneeX+2,kneeY+1,x+2,y-2);
  // Reuse the leather boot from the resting pose, stopping before the second toe.
  g.save();
  g.translate(x,y); g.rotate(foot.pitch);
  if (far) g.filter = 'brightness(68%)';
  // Only the toe projects beyond the shaft. Mask out the other ankle.
  g.beginPath();
  g.moveTo(-4,-7); g.lineTo(4,-7); g.lineTo(4,0);
  g.lineTo(8,2); g.lineTo(8,5); g.lineTo(-4,5); g.closePath();
  g.clip();
  g.drawImage(idle,41,77,12,12,-4,-7,12,12);
  g.restore();
}

// Contact, compression, passing, rise. The lantern arm swings opposite the
// near leg. The coat hem trails the hip and the lantern hangs below the hand.
export function profileCycle(idle) {
  const drops = [0,1,1,0,-.5,-1,-1,-.5];
  // The coat ends at column 59, with one more stitch beside the handle.
  // Isolate the lantern once so the counter-rotation never lifts that seam.
  const lamp = document.createElement('canvas');
  lamp.width = 14; lamp.height = 16;
  const light = lamp.getContext('2d');
  light.drawImage(idle,62,47,12,3,2,0,12,3);
  light.drawImage(idle,60,50,14,13,0,3,14,13);
  return Array.from({length:WALK_FRAMES}, (_,i) => {
    const frame = document.createElement('canvas');
    frame.width = frame.height = 96;
    const g = frame.getContext('2d'), phase = i*2*Math.PI/WALK_FRAMES;
    const j = Math.floor(i/2)%8;
    const drop = i%2 ? (drops[j]+drops[(j+1)%8])/2 : drops[j];
    leg(g,footPose(phase+Math.PI),true,drop,idle);
    leg(g,footPose(phase),false,drop,idle);

    g.translate(48,52+drop);
    g.rotate(.026 + .014*Math.sin(phase*2));
    g.translate(-48,-52);
    g.save();
    g.translate(48,52);
    g.rotate(.09*Math.cos(phase-.45) + .04);
    g.drawImage(idle,25,48,35,27,-23,-4,35,27);
    g.restore();
    g.drawImage(idle,0,0,96,39,0,0,96,39);
    g.drawImage(idle,0,39,59,15,0,39,59,15);
    g.translate(51,34);
    g.rotate(.23*Math.cos(phase-.15));
    g.drawImage(idle,46,31,23,17,-5,-3,23,17);
    g.translate(13,12);
    g.rotate(-.22*Math.cos(phase-.42));
    g.drawImage(lamp,-4,1);
    return frame;
  });
}
