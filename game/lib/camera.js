// The camera over the island. Pure: the world calls follow() once a frame with
// where the traveller is and how fast they are going, and reads back the top
// left corner of the view. All lengths are in tiles.
//
// It looks a little ahead of the way the traveller is going, leaves a small
// window in which they can shuffle without the view moving, eases towards
// where it wants to be, and stops at the edge of the map. With reduced motion
// it does not scroll at all: it stays put until the traveller nears the edge
// of the view and then cuts to a new view centred on them.

export const CAM = {
  lead: 1.4,        // tiles looked ahead at full walking speed
  leadTime: 0.55,   // seconds for the look-ahead to swing round
  window: 0.35,     // half the side of the still window
  ease: 0.18,       // seconds, the time constant of the follow
  edge: 2.2,        // reduced motion: cut when the traveller is this close to the view's edge
};

export const camera = () => ({ x: 0, y: 0, lx: 0, ly: 0, fx: null, fy: null });

// t: { x, y, vx, vy } the traveller; view: { w, h } in tiles; map: { w, h } in
// tiles; walk: the walking speed, to scale the look-ahead. Returns cam.
export function follow(cam, t, view, map, dt, { reduced = false, walk = 5, snap = false, c = CAM } = {}) {
  const clampX = x => (map.w <= view.w ? (map.w - view.w) / 2 : Math.max(0, Math.min(map.w - view.w, x)));
  const clampY = y => (map.h <= view.h ? (map.h - view.h) / 2 : Math.max(0, Math.min(map.h - view.h, y)));
  if (reduced) {
    const off = cam.fx === null || t.x < cam.x + c.edge || t.x > cam.x + view.w - c.edge || t.y < cam.y + c.edge || t.y > cam.y + view.h - c.edge;
    // only cut when a cut would actually move the view (not while pressed against the map's edge)
    if (off || snap) {
      const nx = clampX(t.x - view.w / 2), ny = clampY(t.y - view.h / 2);
      if (cam.fx === null || snap || Math.abs(nx - cam.x) > 0.5 || Math.abs(ny - cam.y) > 0.5) { cam.x = nx; cam.y = ny; }
    }
    cam.x = clampX(cam.x); cam.y = clampY(cam.y);
    cam.fx = t.x; cam.fy = t.y; cam.lx = cam.ly = 0;
    return cam;
  }
  if (cam.fx === null || snap) { cam.fx = t.x; cam.fy = t.y; cam.lx = cam.ly = 0; }
  // the look-ahead swings slowly, so a quick change of direction does not throw the view
  const kl = 1 - Math.exp(-dt / c.leadTime);
  const wantX = Math.max(-1.4, Math.min(1.4, t.vx / walk)) * c.lead, wantY = Math.max(-1.4, Math.min(1.4, t.vy / walk)) * c.lead * 0.75;
  cam.lx += (wantX - cam.lx) * kl; cam.ly += (wantY - cam.ly) * kl;
  // the still window: the focus moves only as far as the traveller pushes it
  if (t.x > cam.fx + c.window) cam.fx = t.x - c.window; else if (t.x < cam.fx - c.window) cam.fx = t.x + c.window;
  if (t.y > cam.fy + c.window) cam.fy = t.y - c.window; else if (t.y < cam.fy - c.window) cam.fy = t.y + c.window;
  const gx = clampX(cam.fx + cam.lx - view.w / 2), gy = clampY(cam.fy + cam.ly - view.h / 2);
  if (snap) { cam.x = gx; cam.y = gy; return cam; }
  const k = 1 - Math.exp(-dt / c.ease);
  cam.x = clampX(cam.x + (gx - cam.x) * k); cam.y = clampY(cam.y + (gy - cam.y) * k);
  return cam;
}
