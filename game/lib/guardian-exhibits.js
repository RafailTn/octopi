// The calculation and the historical discovery are distinct beats. The last
// action opens the existing district report, both now and on a deferred visit.
import { h, s } from '../../app/runtime/dom.js';

const readings = {
  foundations: [
    ['“You know what ‘same colour’ leaves out. Look at the word above both lists.” The clerk lays the leaves side by side.', 'Continue'],
    ['The clerk puts the test flags away. “Whose tests never made it into my book?”', 'Check the Weather Station log'],
  ],
  maths: [
    ['The Surveyor nudges the loose slider. The other two slip under his palm. All three readings hold. He sets the frame aside and takes out two scratched plates.', 'Compare the order of the plates'],
    ['You chalk the shortest segment from the old sight to the rail. The Surveyor hangs a plumb line from the sight.', 'Lower the plumb line'],
    ['Light comes through along both axes. The optician puts the calibration lens back in its case. Across the gallery, a separate machine turns on three axles.', 'Inspect the three-axle machine'],
    ['The pointer runs towards the inspection notch. A bent gear tooth catches in the slot.', 'Turn the dials one at a time'],
    ['You lift the panel. A single wire feeds both needles. The crew will have to check the connection. The wire alone can’t tell them the sign or strength of the correlation.', 'Compare the survey heights'],
    ['One new stop bites into the rope. This is the lowest point on the chosen line. A step off that line might take you lower still.', 'Test the brake'],
    ['The penalty helped set the slope. The surveyors keep the fresh ruler strips sealed until you stamp the card.', 'Stamp b = 1.5 on the card'],
    ['The press keeps four fifths of the variation. The chart maker holds a thumb over a fold. “How do we know the part we lost was safe to lose?”', 'Unfold the margin'],
    ['The clerk leaves both grit labels on the bench. “It could be either bed. I’ll have to check the shipping book.” A loose leaf slips out from between two deliveries.', 'Read the separate buoy log'],
    ['The inspector engraves the two margin lines on the bench and seats a lens between them. Two signs come into focus on the ridge.', 'Read the signs through the lens'],
  ],
  modelling: [
    ['The Keeper writes your prediction across the two tiles. The next watch stays sealed until both firings are over.', 'Look beside the sealed log'],
    ['The clerk lays the old scale flat at zero. There’s a date showing through the paper. Twelve new readings stay under a dry cap for the test.', 'Turn the order over'],
    ['“Who pulled the rope?” The clerk lays the hourly orders together. The same loop is torn out of every signature. You step away from the bell and wait.', 'Watch the rope on the hour'],
    ['The gardener takes you past both stakes. “It did well in both beds here. How did it do across the water?” She hands you a record from a village the model never saw.', 'Read the village record'],
    ['The runner passes the same stone again. The Trail Tender bends to look at the clay.', 'Open the runner’s book'],
    ['The dial shows three times the old odds. The probability rose from 1/5 to 3/7. The clerk turns the cracked-pot mould over to cool. Wax glints under its rim.', 'Inspect the seal'],
    ['You’ve updated one village mean. A thread runs down the back of its tank. Until you follow it, you can’t tell how the Foundry uses the other villages’ reports.', 'Tag this village · 3.6'],
    ['The Keeper shades the last lamp. “I know when we stopped watching that lamp. Did anybody write down when we stopped filing quiet nights?”', 'Check the alarm shelf'],
  ],
  causal: [
    ['The Reservoir Tender closes the practice model and opens the dated night book. “The rain was already in my boots when they opened the channels.”', 'Read the entry for that watch'],
    ['The courier warms a bead of wax and presses a thumbprint onto the link from M to Y. “That was my stretch of the road.”', 'Trace the dispatch'],
    ['The clerk sets the practice dispatch aside. “I can trace any message that reached me. Who had a messenger left?” Empty lines run down the list of districts.', 'Read the unanswered entries'],
    ['The physicians file the estimate with the three district returns. One brings out the original admission books. “Look who came through each door.”', 'Compare the two ledgers'],
    ['You fold the tracing over the night book. Four ways of drawing the arrows still fit. Water levels could tell you which way a particular outlet ran that night.', 'Look for water levels on both sides'],
  ],
};

export function guardianReading({district, heelCopied}) {
  const [island, unit] = district.split('/');
  const [text, action] = readings[island][unit];
  if (district === 'modelling/4' && heelCopied) return {
    text: 'The Trail Tender fits your rubbing over the mark by the stone. “Two crescents. I’d know that split heel anywhere. Here he comes again.”',
    action,
  };
  return { text, action };
}

function strip(...labels) {
  return h('div', {class:'guardian-strip'}, labels.map(label => h('span',{},label)));
}

function diagram(label, ...lines) {
  return s('svg', {class:'guardian-diagram', viewBox:'0 0 300 92', role:'img', 'aria-label':label}, lines);
}
const path = (d, attrs = {}) => s('path',{d,fill:'none',stroke:'#9ccad6','stroke-width':2,...attrs});
const text = (x,y,label) => s('text',{x,y,fill:'#fff1d2','font-size':13},label);
const gold = {stroke:'#ffd27b','stroke-width':3};

function mirror(solved) {
  // 32 px per unit on both axes. The perpendicular runs from (3,1) to (1,2).
  return diagram(solved ? 'Shortest segment from the old sight at (3, 1) to (1, 2) on the chalk line.' : 'The old sight at (3, 1) beside a chalk line through (0, 0) and (1, 2).',
    path('M60 86 L100 6'), text(8,83,'(0, 0)'), text(105,16,'Chalk'),
    s('circle',{cx:156,cy:54,r:4,fill:'#ffd27b'}), text(165,58,'Old sight (3, 1)'),
    solved && path('M156 54 L92 22',gold), solved && text(45,21,'(1, 2)'));
}

// Explanatory plates are installed only in the existing solved branch of
// the duel. None of these marks or their descriptions appear on a retry.
function matchingPairs() {
  const tiles = [[1,2],[1,3],[2,3],[1,2]].map((pair,i) => {
    const white = i < 3, x = 10 + 71*i;
    return s('g',{},s('rect',{x,y:14,width:65,height:44,rx:5,fill:'#242e3e',stroke:'#9c7d57'}),
      pair.map((n,j) => {
        const cx = x + 18 + j*29;
        return s('g',{},s('circle',{cx,cy:36,r:12,fill:white?'#f5ebd0':'#101320',stroke:'#edcc95'}),
          s('text',{x:cx,y:41,'text-anchor':'middle','font-size':14,fill:white?'#101320':'#f5ebd0'},n));
      }));
  });
  return h('div',{},diagram('Three possible white pairs, 1 and 2, 1 and 3, 2 and 3. One possible black pair, 1 and 2.',
    tiles,path('M11 63V67H217V63M224 63V67H289V63'),text(73,83,'White pairs'),text(236,83,'Black')),
    strip('Leaf I · Returns', 'Leaf II · Returns'));
}

function skyPress() {
  return diagram('The first component accounts for eight of the ten units of variance. The other accounts for two.',
    Array.from({length:10},(_,i) => s('rect',{x:11+28*i,y:28,width:25,height:33,rx:2,
      stroke:i<8?'#ffd27b':'#9ccad6',fill:i<8?'#a7713d':'#1c2a43'})),
    path('M11 23V19H232V23M235 23V19H288V23',gold),
    path('M238 56L256 33M266 56L284 33'),
    text(95,81,'PC1 · 8'),text(239,81,'PC2 · 2'));
}

function lampWatch() {
  // Twenty-eight pixels per observed hour, ending at each lamp's own stop.
  const rows = [2,5,3].map((hours,i) => {
    const y = 16 + 30*i, x = 43 + 28*hours;
    return s('g',{},text(8,y+5,hours+' h'),
      path('M43 '+y+'H'+x,gold),
      Array.from({length:hours},(_,k) => path('M'+(43+k*28)+' '+(y-5)+'v10',{stroke:'#c29b6a'})),
      i === 2 ? s('circle',{cx:x,cy:y,r:6,fill:'#101321',stroke:'#ffd27b','stroke-width':3})
        : path('M'+(x-5)+' '+(y-5)+'l10 10m0 -10l-10 10'),
      text(x+13,y+5,i === 2 ? 'Still lit at last check' : 'Went out'));
  });
  return diagram('The first two lamps went out at two and five hours. Observation of the third ended at three hours while it was still lit.', rows);
}

function courierRoute() {
  const nodes = {Z:[150,18],X:[30,61],M:[150,61],Y:[270,61],C:[150,104]};
  const arrows = ['ZX','ZY','XM','MY','XC','YC'].map(([a,b]) => {
    const [x,y] = nodes[a], [u,v] = nodes[b];
    const length = Math.hypot(u-x,v-y) - 17;
    const stroke = a === 'Z' ? gold.stroke : '#9ccad6';
    return s('g',{transform:`translate(${x} ${y}) rotate(${Math.atan2(v-y,u-x)*180/Math.PI})`},
      path('M16 0H'+length,{stroke}),s('path',{d:`M${length} 0l-9 -4v8Z`,fill:stroke}));
  });
  return s('svg',{class:'guardian-diagram',viewBox:'0 0 300 122',role:'img',
    'aria-label':'Adjusting for Z blocks X ← Z → Y. The X → M → Y route stays open. Both X and Y lead to C.'},
    arrows, Object.entries(nodes).map(([name,[x,y]]) => s('g',{},
      name === 'Z' ? s('rect',{x:x-14,y:y-14,width:28,height:28,rx:2,fill:'#ffd27b'})
        : s('circle',{cx:x,cy:y,r:14,fill:'#212d3e',stroke:'#9ccad6'}),
      s('text',{x,y:y+5,'text-anchor':'middle','font-size':15,fill:name==='Z'?'#22172a':'#fff1d2'},name))));
}

export function guardianExhibit(district, solved) {
  switch (district) {
    case 'foundations/0': return solved && matchingPairs();
    case 'maths/1': return mirror(solved);
    case 'maths/2': return solved && strip('Calibration · 4 and 3', 'Gallery · three axles');
    case 'maths/3': return diagram(solved ? 'The pointer moves from (1, 2) towards the inspection notch at (4, 6).' : 'Pointer at (1, 2). The inspection notch is at (4, 6).',
      path('M18 72 H110 M155 12 H282',{'stroke-dasharray':'4 4'}),
      path('M110 72 L155 12',{stroke:'#62647f'}),
      path('M148 9 L155 16 L162 9',gold), text(10,64,'Start (1, 2)'), text(170,35,'Notch (4, 6)'),
      solved ? path('M110 72 L149 20 M139 23 L149 20 L149 30',gold) : s('circle',{cx:110,cy:72,r:4,fill:'#ffd27b'}));
    case 'maths/4': return solved && diagram('The X and Y needles share one feed wire.',
      text(32,23,'Needle X'), text(206,23,'Needle Y'), path('M60 30 V53 H238 V30 M149 53 V82', gold), text(160,78,'One wire'));
    case 'maths/5': return solved && diagram('A single stop crimped on the descent rope at step size 5/18.',
      path('M15 22 L285 79', {'stroke-width':5}),path('M15 22 L285 79',{'stroke-dasharray':'2 4',stroke:'#394053'}),
      path('M147 38 L142 61 M154 40 L149 63',gold),text(160,33,'Stop · 5/18'));
    case 'maths/7': return solved && skyPress();
    case 'maths/9': return solved && diagram('The engraved margins are 0.4 units apart. The centre line bisects the gap.',
      path('M25 14 H275 M25 78 H275',gold), path('M25 46 H275',{'stroke-dasharray':'5 5'}),text(82,35,'Full distance · 0.4'));
    case 'modelling/0': return strip(solved ? 'Both firings · 3/11' : 'Tile I · blank',solved ? 'Prediction filed' : 'Tile II · blank','Next watch · sealed');
    case 'modelling/3': return strip('West stake · z = −1', 'East stake · z = 2');
    case 'modelling/7': return solved && lampWatch();
    case 'causal/0': return !solved && strip('Practice · simulated watch');
    case 'causal/1': return solved && courierRoute();
    case 'causal/2': return solved && strip('District I · no reply', 'District II · no reply');
    case 'causal/4': return !solved && strip('Junctions · A — B — C — D');
    default: return null;
  }
}
