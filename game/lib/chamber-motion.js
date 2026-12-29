// The order of detents follows puzzles.js. Absolute values pick the limb in
// idle-parts.js (one-based). A negative sign reverses its stroke. The Gremlin
// has its own pupil and shutter renderer in beacon.js.
export const detents={
  outlier:[2,-1],
  'base-rate-basilisk':[1,1,-2],
  'forking-paths-hydra':[-2,1,2,3],
  'commutator-imp':[1,2,-1,-2,1],
  'singular-shade':[1,-2],
  'saddle-wyvern':[1,-1,2,-2],
  'dimension-leviathan':[1,1,2,2,-1,-1,-2,-2,1],
  'flat-prior-phantom':[1,2,-1,-2],
  'overdispersion-ogre':[1,2,-2],
  'divergence-djinn':[1,2,-1,1,-2,2],
  'overfit-kraken':[1,-1,2,2,-2,-1,2],
  confounder:[1,2,-1],
  'mediator-mimic':[1,2,-1,-2,1],
  'collider-golem':[-2,2,-3,3],
  'simpsons-chimera':[1,2,-1,-2]
};

// A control stroke draws the affected part out of its idle cycle, holds for
// two exposures and settles back. Repeated drag events begin at the current
// joint positions. No timer, answer key or saved puzzle state is involved.
export function chamberMotion(id) {
  const gestures=detents[id];
  let previous, start, hold, from, last;
  return (pose,ms,stroke)=>{
    const rest=[pose.gesture,pose.follow,pose.lead];
    if(!gestures || !stroke) {
      previous=null;
      return last=rest;
    }
    if(stroke!==previous) {
      // Consecutive notches during a drag prolong the hold. Restarting
      // every frame would keep a continuously dragged dial at age zero.
      if(previous?.index!==stroke.index || previous.direction!==stroke.direction || ms>hold) {
        start=ms;
        from=last || rest;
      }
      previous=stroke;
      hold=ms+270;
    }
    const age=ms-start;
    if(ms>=hold+310) return last=rest;
    const limb=gestures[stroke.index];
    const target=Math.sign(limb)*stroke.direction;
    const settle=Math.max(0,(ms-hold)/310);
    const reach=Math.min(1,age/170);
    return last=rest.map((idle,i)=>{
      const peak=i===Math.abs(limb)-1 ? (target>0?1:-.48) : idle;
      const held=from[i]+(peak-from[i])*reach;
      return held+(idle-held)*settle;
    });
  };
}
