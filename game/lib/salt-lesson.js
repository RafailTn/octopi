// The experiment runs wholly inside the original sim widget. The brass
// controls send raw inputs only. No drawing or reading is a saved answer.
import { h, button } from '../../app/runtime/dom.js';

const format = x => Number.isFinite(x) ? String(+x.toFixed(3)) : '—';
const key = (label, fn) => button(label, fn, 'small ghost');
const row = (...items) => h('div',{class:'bench-keys'},...items);

export function saltKeeper(id, game={}, filed=false) {
  const done=game?.quests?.stories?.done || {};
  switch(id) {
    case 'f06-sampling-variation':
      if (!filed) return game?.journal?.field?.['two-nets']?.runs
        ? 'I have five casts from each of your four rigs on file. Try a school survey on the brass register before we return to the bay.'
        : 'Two surveys, two answers. The court wants to strike one from the record. Try the school’s practice rolls before you sign.';
      return done['voyage/pins']
        ? 'The mender counted three vessels. Did every vessel have a chance to enter the harbour book? Lay the two nets beside the page at the customs stones.'
        : 'Take these nets to the customs stones. The Net Mender can show you which waters each net reaches.';
    case 'f07-clt':
      if (!filed) return 'Someone tore the label off the bell plot. I have a help desk exercise that might show us what the label should say.';
      return done['nine/bundle']
        ? 'The Widow has her reports. A row of averages cannot give her the story of each crossing. Show her the two labels in the Court.'
        : 'Hang both labels at the customs stones. The Widow at the Court will want to know what a single dot can tell her.';
    case 'f08-pvalue':
      if (!filed && done['boots/clean']) return 'Keep the two rubbings by the lamp. The inspector wants a verdict. Let me show you what a test can actually tell us.';
      if (!filed) return done['boots/cloth']
        ? 'Leave Sella’s cloth wrapped. Test this press on the sixteen practice slips first. What may we shuffle?'
        : 'The court wants my seal on a suspicion. Try the sixteen practice slips first. What may we shuffle?';
      return done['boots/appeal']
        ? 'Keep the assumption attached to the test. Sella’s appeal rests on the leather and her testimony. The exercise cannot judge her husband.'
        : 'Take the test back to the customs stones with its assumption attached. A rare result alone cannot tell you who made a mark.';
    default: return null;
  }
}

// A turn of the register changes the sample size, with a separate counter
// per setting. A native reset clears that side. Returning to it reconstructs
// exactly the same stream from the widget's seed and parent controls.
export function samplingRegister(v,body) {
  const bell=v.lesson.id==='f07-clt';
  const sizes=bell?[1,30]:v.index===2?[10]:[10,40];
  const saved=new Map();
  const label=size=>bell ? (size===1?'Individuals':'Means of '+size) : size+' pupils';
  const marks=sizes.map(size=>{
    const value=h('span');
    const select=key(label(size),()=>{
      const st=v.widget.getState();
      if(st.size!==size) v.widget.setState({size,n:saved.get(size)?.n || 0});
    });
    return {size,value,select};
  });
  const result=h('output',{class:'bench-reading'});
  const draw=batch=>key(batch===1?'Stamp one':'Stamp 1,000',()=>{
    const {n}=v.widget.getState();
    v.widget.setState({n:Math.min(v.spec.params.max||20000,n+batch)});
  });
  body.append(h('span',{},bell?'Turn the brass leaves to compare one observation with a mean. Each stamp adds one value to the plot.':
    'Stamp one mean for each simulated school sample. Read the spread of the stamped means in score points.'),
    h('div',{class:'salt-register'},marks.map(m=>h('div',{},m.select,m.value))),
    row(draw(1),draw(1000)),result);
  let parent;
  return st=>{
    if(parent!==st.parent) { saved.clear(); parent=st.parent; }
    if(sizes.includes(st.size)) saved.set(st.size,{n:st.n,sd:st.sd});
    for(const {size,value,select} of marks) {
      const reading=saved.get(size);
      select.setAttribute('aria-pressed',String(st.size===size));
      value.textContent=(reading?.n||0)+' stamps · SD '+format(reading?.sd);
    }
    const units=bell ? (st.size===1?'one observation':'mean of '+st.size) : 'mean of '+st.size+' scores';
    result.textContent=(bell?st.parent+' · ':'')+'Last stamp · '+units+' · '+format(st.last);
  };
}

export function shufflePress(v,body) {
  const {params}=v.spec;
  const [lo,hi]=params.x;
  const observed=v.ctx.observed;
  const scale=x=>100*Math.max(0,Math.min(1,(x-lo)/(hi-lo)))+'%';
  const marker=h('i',{class:'press-needle'});
  const tally=h('output',{class:'bench-reading'});
  const lever=n=>key(n===1?'Shuffle once':'Shuffle 1,000',()=>{
    v.widget.setState({n:Math.min(params.max||20000,v.widget.getState().n+n)});
  });
  body.append(h('span',{},'Assume no treatment effect and random assignment. The sixteen values stay fixed. Move eight treated and eight control labels.'),
    h('div',{class:'salt-press','aria-hidden':'true'},
      h('span',{},lo), h('div',{},h('b',{style:{left:scale(observed)}}),marker),h('span',{},hi)),
    row(lever(1),lever(1000)),tally);
  return st=>{
    marker.hidden=!st.n;
    if(st.n) marker.style.left=scale(st.last);
    tally.textContent='Seal ◆ observed '+observed.toFixed(4)+' · Needle ↓ last shuffle '+(st.n?st.last.toFixed(4):'—')+
      (st.n?' · '+st.tailCount+' of '+st.n+' at or above the observed difference.':'');
  };
}
