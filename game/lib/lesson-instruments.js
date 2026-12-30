// The working instruments are additional controls on the original course
// widget. Its own getState, grading, solution and seeded draws are authoritative.
// No marks, responses or snapshots outlive the step.
import { h, button } from '../../app/runtime/dom.js';
import { benchPlate } from './bench-art.js';
import { licence, lens, balance, bundle, strip } from './driftwood-devices.js';
import { samplingRegister, shufflePress } from './salt-lesson.js';
import { parse } from '../../engine/dag.js';

const key = (text, fn) => button(text, fn, 'small ghost');
const row = (...children) => h('div', {class:'bench-keys'}, ...children);
const output = () => h('output', {class:'bench-reading'});
const reading = n => Number.isFinite(n) ? String(+n.toFixed(3)) : '—';

export function sampleSettings(spec, state) {
  // Save only raw inputs that the original widget recognises, never a
  // derived answer or validity flag. A restore always reruns its calculations.
  const raw = Object.fromEntries(Object.keys(spec.def.defaults(spec.params))
    .filter(k => Object.hasOwn(state, k)).map(k => [k, state[k]]));
  // Some plots return a zero-based index under the same name as a
  // labelled selector (e.g. M47's treatment axes). Restore its input label.
  for (const {id, options} of spec.params.controls || []) {
    if (!options || !Number.isInteger(raw[id])) continue;
    const values = options.map(o => typeof o === 'object' ? o.value : o);
    if (!values.includes(raw[id]) && values[raw[id]] !== undefined) raw[id] = values[raw[id]];
  }
  return structuredClone(raw);
}

// A short optical echo, local to the active voyage. No lesson data is saved.
let signal = null;
export const currentSignal = () => signal;
export const clearSignal = () => { signal = null; };

function watch(v, body) {
  const message = output();
  let selected = -1;
  const drums = ['A','B','C'].map((name,i) => {
    const drum = key(name, () => {
      selected = i;
      update(v.widget.getState());
    });
    drum.classList.add('watch-roll');
    return drum;
  });
  const stops = [50,500,5000,10000];
  const sizes = stops.map(n => key(n.toLocaleString('en-US')+' flips',
    () => v.widget.setState({n})));
  body.append(h('span',{},'Wind the log to compare the share of heads. Choose a watch to relay its first 16 flips at the beacon.'),
    row(sizes),...drums,message);
  function update(st) {
    const trials = v.ctx.runs(st.again, st.n);
    trials.forEach((run,i) => {
      const bits = strip(run), drum = drums[i];
      drum.setAttribute('aria-pressed',String(selected===i));
      drum.replaceChildren(h('b',{},run.name),h('span',{class:'watch-slots'},
        bits.map(bit=>h('i',{'data-head':bit===1},bit?'H':'T'))),h('span',{},run.final.toFixed(3)));
      drum.setAttribute('aria-label','Watch '+run.name+', share of heads '+run.final.toFixed(3)+', first 16 flips '+bits.map(v=>v?'H':'T').join(' '));
      if (selected===i) {
        signal = bits;
        message.textContent = 'Relaying watch '+run.name+' · H bright, T dim.';
      }
    });
    sizes.forEach((b,i)=>b.setAttribute('aria-pressed',String(st.n===stops[i])));
  }
  return update;
}

function trays(v, body) {
  // The learner chooses the denominator. No correct subset, percentage,
  // answer or automatic submission is supplied by the tray.
  const selected = new Set(), tally = output();
  const tags = v.wstate.labels.map((name,i) => key(bundle(name), () => {
    if (selected.has(i)) selected.delete(i); else selected.add(i);
    update(v.widget.getState());
  }));
  function update(st) {
    for (const [i,tag] of tags.entries()) {
      tag.querySelector('.lamp-bundle span').textContent = st.labels[i] + ' · ' + st.counts[i];
      tag.setAttribute('aria-pressed',String(selected.has(i)));
    }
    const n = [...selected].reduce((total, i) => total + st.counts[i], 0);
    tally.textContent = selected.size ? n+' manuscripts on the tray' : 'Tray empty';
  }
  body.append(h('span',{},'Choose which bundles belong on the inspection tray.'), h('div',{class:'inspection-tray'},tags), tally);
  return update;
}

function carriage(v, body) {
  const result = output();
  const {range, snap} = v.spec.params;
  const move = (axis, d) => {
    const next = [...v.widget.getState().w];
    next[axis] = Math.max(-range, Math.min(range,next[axis]+snap*d));
    v.widget.setState({w:next});
  };
  body.append(row(key('← Left',()=>move(0,-1)),key('Right →',()=>move(0,1)),
    key('↓ Down',()=>move(1,-1)),key('Up ↑',()=>move(1,1))),result);
  return st => { result.textContent = 'Input ('+st.w.join(', ')+')  →  beam ('+st.ax+', '+st.ay+')'; };
}

// The recorder has one counter for the draw index shared by all chains.
// Its digits echo the existing reading. Pin, swap and reset all repaint it.
function recorder(v, body) {
  const digits = h('span',{class:'bench-digits'});
  const label = v.spec.params.chains > 1 ? 'per chain' : 'draws';
  body.querySelector('strong').append(h('span',{class:'bench-counter','aria-hidden':'true'},digits,label));
  return st => {
    digits.replaceChildren(...Array.from(String(st.n).padStart(4,'0'), digit => h('i',{},digit)));
  };
}

function furnace(v, body) {
  const field = v.spec.params.controls[0], log = new Map(), summary = h('div',{class:'kiln-log'});
  const selector = field.options.map(option => key(option, () => {
    if (v.widget.getState()[field.id] !== option) v.widget.setState({[field.id]:option,n:0});
  }));
  const batch = v.spec.params.batches.at(-1), max = v.spec.params.max || 20000;
  body.append(row(selector, key('Fire '+batch.toLocaleString('en-US')+' replicas', () => {
    v.widget.setState({n:Math.min(max,v.widget.getState().n+batch)});
  })), summary);
  return st => {
    selector.forEach((b,i) => b.setAttribute('aria-pressed',String(field.options[i] === st[field.id])));
    if (st.n) log.set(st[field.id],st.n+' runs · '+(field.id === 'stat' ?
      'share at or above observation '+reading(st.tailFrac) : 'SD '+reading(st.sd)));
    summary.replaceChildren(...Array.from(log,([name,data]) => h('div',{},h('b',{},name+' · '),data)));
  };
}

function dispatch(v, body) {
  const p = v.spec.params;
  const options = parse(p.graph).nodes.filter(id => id !== p.exposure && id !== p.outcome && !p.unobserved?.includes(id));
  const controls = options.map(id => key('Adjust for '+id, () => {
    const prior = v.widget.getState().conditioned;
    v.widget.setState({conditioned: prior.includes(id) ? prior.filter(n=>n!==id) : [...prior,id]});
  }));
  const lines = output();
  body.append(row(controls), lines);
  return st => {
    controls.forEach((b,i) => b.setAttribute('aria-pressed',String(st.conditioned.includes(options[i]))));
    lines.textContent = 'Controls held fixed · '+(st.conditioned.join(', ') || 'none');
  };
}

// The three bench mechanisms move the same boundaries and point as the
// plot handles. The readouts follow the plot even after a drag or a swap.
function ratchet(v, body) {
  body.append(h('span',{},'The harbour issues a licence for every score past the brass gate, including the score at its edge.'));
  const draw = licence(body);
  const meter = output();
  const turn = delta => {
    const {a,n} = v.widget.getState();
    v.widget.setState({a:Math.max(0,Math.min(n,Math.round(a)+delta))});
  };
  body.append(row(key('Lower threshold',()=>turn(-1)),key('Raise threshold',()=>turn(1))),meter);
  return st => { draw(st); meter.textContent = 'At least '+Math.round(st.a)+' correct · probability '+reading(st.prob); };
}

function aperture(v, body) {
  body.append(h('span',{},'The archive ruler has lost its ink. Slide the two blades to isolate a band of heights.'));
  const draw = lens(body,v.spec.params);
  const meter = output(), [lo,hi] = v.spec.params.x;
  const move = (which,delta) => {
    const value = Math.round(v.widget.getState()[which]) + delta;
    v.widget.setState({[which]:Math.max(lo,Math.min(hi,value))});
  };
  for (const [which,label] of [['a','A'],['b','B']]) {
    body.append(row(key(label+' −1 cm',()=>move(which,-1)),key(label+' +1 cm',()=>move(which,1))));
  }
  body.append(meter);
  return st => { draw(st); meter.textContent = 'A '+reading(st.a)+' cm · B '+reading(st.b)+' cm · area '+reading(st.prob)+(v.spec.params.dots ? ' · '+st.dotsIn+' of '+v.spec.params.dots+' dots' : ''); };
}

function ballast(v, body) {
  body.append(h('span',{},'Six weights are riveted to the rail. Haul the seventh and compare the balance with the middle rank.'));
  const draw = balance(body,v.ctx,v.spec.params.view(v.widget.getState()).x);
  const meter = output();
  const shift = delta => {
    const [point] = v.widget.getState().points;
    const [lo,hi] = v.spec.params.view(v.widget.getState()).x;
    v.widget.setState({points:[{...point,x:Math.max(lo,Math.min(hi,point.x+delta))}]});
  };
  body.append(row(key('Haul in 5',()=>shift(-5)),key('Pay out 5',()=>shift(5))),meter);
  const initial = v.ctx.stats(v.ctx.start);
  return st => {
    draw(st);
    meter.textContent = 'Seventh weight '+reading(st.outlier)+' · change from launch · mean '+reading(st.mean-initial.mean)+' · median '+reading(st.median-initial.median);
  };
}

// The controls work on the original guided simulation only. They never
// evaluate a response, set a target state or run in a checkpoint.
function wreckRail(v,body) {
  const meter=output(),get=()=>v.widget.getState(),set=patch=>v.widget.setState(patch);
  switch(v.lesson.id) {
    case 'f09-power':{
      const threshold=sign=>{
        const [lo,hi]=v.spec.params.handles[0].clamp;
        set({cut:Math.min(hi,Math.max(lo,get().cut+sign*.1))});
      };
      body.append(row(key('Loosen bell',()=>threshold(-1)),key('Tighten bell',()=>threshold(1))),meter);
      return st=>{meter.textContent='False bell under the null · '+reading(st.alpha)+'   /   Missed call at d = '+st.d+' · '+reading(st.beta);};
    }
    case 'f10-intervals':{
      const cast=n=>set({study:Math.min(v.ctx.K,get().study+n)});
      body.append(row(key('Next survey',()=>cast(1)),key('Unroll ten',()=>cast(10))),meter);
      return st=>{meter.textContent=st.shown+' intervals · '+st.misses+' missed the reference · mean width '+reading(st.width);};
    }
    case 'f11-correlation':{
      const plates=['A','B','C'].map(setId=>key('Plate '+setId,()=>set({set:setId})));
      body.append(row(...plates,key('Turn the ruler',()=>set({show:!get().show}))),meter);
      return st=>{
        plates.forEach((b,i)=>b.setAttribute('aria-pressed',String('ABC'[i]===st.set)));
        meter.textContent=st.show?'Plate '+st.set+' · correlation '+reading(st.r):'Ruler face down · compare the point patterns.';
      };
    }
    case 'f12-many-tests':{
      let whole=false;
      const show=key('Return quiet tests',()=>{whole=true;draw(get());});
      const hide=key('File only alarms',()=>{whole=false;draw(get());});
      function draw(st){
        meter.textContent=whole?st.calls+' alarms and '+(st.m-st.calls)+' quiet tests · '+st.m+' in all':
          st.calls+' alarms · '+st.falseCalls+' from true nulls';
        show.setAttribute('aria-pressed',String(whole));
        hide.setAttribute('aria-pressed',String(!whole));
      }
      body.append(row(show,hide,meter));
      return draw;
    }
  }
}

const custom = {
  'f09-power': {fnplot:['Night-watch bells',wreckRail,v=>v.step.kind==='explore' && Object.hasOwn(v.wstate,'cut')]},
  'f10-intervals': {fnplot:['Survey reel',wreckRail,v=>v.step.kind==='explore' && Object.hasOwn(v.wstate,'study')]},
  'f11-correlation': {fnplot:['Botanist’s ruler',wreckRail,v=>v.step.kind==='explore' && Object.hasOwn(v.wstate,'set')]},
  'f12-many-tests': {fnplot:['Alarm docket',wreckRail,v=>v.step.id==='mixture-false-share' && v.step.phase==='explore']},
  'f06-sampling-variation': {sim:['The Librarian’s sample press',samplingRegister,v=>v.step.kind==='explore']},
  'f07-clt': {sim:['The Hermit’s bell register',samplingRegister,v=>v.step.kind==='explore']},
  'f08-pvalue': {sim:['The Copyist’s shuffle press',shufflePress,v=>v.step.kind==='explore']},
  'f03-discrete': {dist:['Threshold ratchet', ratchet, v=>v.step.id==='tail-five']},
  'f04-continuous': {dist:['Measuring aperture', aperture, v=>v.spec.params.shade==='between']},
  'f05-summaries': {fnplot:['Ballast line', ballast, v=>v.spec.params.points?.length===1]},
  'f01-randomness': {fnplot:['Signal watch', watch]},
  'f02-conditional': {icons:['Inspection lamp', trays]},
  'mm02-matrices': {linmap:['Beam carriage', carriage]},
  'm08-ppc': {sim:['Replica kiln', furnace]},
  'c10-backdoor': {dag:['Dispatch board', dispatch]},
};

// The same viewport is used during a commission and in its Journal replay.
// Zoom never remounts the widget or emits a response.
export function mountPlotZoom(host) {
  const plot = host.querySelector('.w-plot:has(> svg.plot)');
  if (!plot) return;
  const zoom = button('Enlarge plot', () => {
    const large = plot.classList.toggle('enlarged');
    zoom.textContent = large ? 'Fit plot' : 'Enlarge plot';
    zoom.setAttribute('aria-pressed', String(large));
    if (large || plot.classList.contains('wide-grid')) plot.tabIndex = 0;
    else plot.removeAttribute('tabindex');
  }, 'small ghost plot-zoom');
  zoom.setAttribute('aria-pressed','false');
  plot.before(zoom);
}

export function mountInstrument(v) {
  const {lesson, step, spec, instrument} = v;
  if (!instrument || !spec || !['explore','interact','numeric'].includes(step.kind) ||
      (step.phase !== 'explore' && step.kind !== 'interact')) return null;
  const {type, params} = spec;
  const customView = custom[lesson.id]?.[type];
  const [name, install] = customView && (!customView[2] || customView[2](v)) ? customView : [instrument.instrument];
  const island = instrument.id?.split('/')[0];
  const plate = benchPlate(island);
  const header = row(h('strong',{},plate,name));
  const body = h('div',{class:'bench-instrument','data-device':type},header);
  if (plate) body.dataset.island = island;
  v.figureEl.prepend(body);
  const fit = type === 'chain' && !params.readout ? recorder : install;
  const fitted = fit && (type !== 'dag' || (params.mode || 'condition') === 'condition') ? fit(v,body) : null;
  const initial = sampleSettings(spec, v.widget.getState());
  if (Object.keys(initial).length && v.widget.setState) {
    let captured;
    const message = h('span',{class:'bench-status',role:'status'});
    const recall = key('Swap settings', () => {
      const now = sampleSettings(spec,v.widget.getState());
      v.widget.setState(captured);
      captured = now;
      body.classList.toggle('bench-swapped');
      message.textContent = 'Previous setting restored. Swap again to compare.';
    });
    recall.disabled = true;
    const pin = key('Pin setting', () => {
      captured = sampleSettings(spec,v.widget.getState());
      recall.disabled = false;
      body.classList.add('bench-pinned');
      body.classList.remove('bench-swapped');
      message.textContent = 'Setting pinned for this step. Change a control, then swap to compare.';
    });
    header.append(pin,recall);
    body.append(message);
  }
  fitted?.(v.wstate);
  return fitted;
}

// A plate is a route through two mappings. Selecting one input sends the
// learner's proposed table through the light path. The solution stays hidden.
export function mountPlates(v) {
  if (!v.instrument || v.lesson.id !== 'mm02-matrices' || !['product-fg','product-gf'].includes(v.step.id)) return;
  const route = v.step.id === 'product-fg' ? ['G','F'] : ['F','G'];
  const rays = output(), order = h('b');
  const current = [1,0];
  const update = () => {
    order.textContent = 'Plate order · '+route.join(' → ');
    const column = current[0] ? 0 : 1;
    const pair = v.readTable().map(r => r[column]?.trim() || '…');
    rays.textContent = 'Your table sends ('+current.join(', ')+') to ('+pair.join(', ')+')';
    v.cellEls.forEach(r => r.forEach((e,i) => e?.classList.toggle('beam-column',i===column)));
  };
  const set = n => { current[0] = 1-n; current[1] = n; update(); };
  v.inputEl.prepend(h('div',{class:'bench-instrument','data-device':'plates'},order,
    row(key('Trace (1, 0)',()=>set(0)),key('Trace (0, 1)',()=>set(1))),rays));
  v.inputEl.addEventListener('input',update);
  update();
}
