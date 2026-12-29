// An appearance is local to a district. The lesson and the data it reads
// remain canonical. Only completed records can place these plates on a desk.
import { findLesson } from '../../content/course.js';
import { val, stepIndex, widgetSpec } from '../../app/runtime/steps.js';
import { plates } from './campaign-plates.js';
import { cases } from './concordance.js';
import { assignment } from './districts.js';
import { tales, beatKey } from './quests.js';
import { PASS } from './gates.js';
import { comments } from './quest-voices.js';

const links={
  foundations:['knocking','nine'],
  maths:['colour','colour','brothers','brothers','mountain','mountain','mountain','window','window','window'],
  modelling:['unfinished','cathedral','cathedral','footprints','footprints','footprints','children','children'],
  causal:['bell','hands','plans','blanket','blanket']
};
// When a resident speaks about this exercise, the same comparison should
// carry their story. Borrowed appearances always look for a local witness.
const witnesses=new Map();
for(const tale of tales) if(tale.island) for(const step of tale.steps) {
  const id=comments[step.at]?.[0];
  if(id) witnesses.set(tale.island+'/'+id,tale);
}

export function studyRecord(id,island=findLesson(id)?.track) {
  const local=plates[island+'/'+id];
  if(!local) return null;
  const [step,action,left,right,why]=local;
  const file=assignment(id,island,()=>false);
  const index=Number(file.id.split('/')[1]);
  const tale=witnesses.get(island+'/'+id) || tales.find(t=>t.id===links[island][index]);
  return {id,island,step,action,left,right,why,district:file.id,index,instrument:file.instrument,tale};
}

// No new quest log. Testimony must be earned separately, even on borrowed shelves.
export function studyContext(record,state) {
  const {district,island,index,tale}=record;
  const passed=state.checkpoints?.[district]?.best;
  const step=tale.steps.at(-1), key=beatKey(tale,step);
  const done=state.game?.quests?.stories?.done?.[key];
  const witnessed=step.choices?step.choices.some(([id])=>id===done):done===true;
  return {clue:Number.isFinite(passed)&&passed>=PASS&&passed<=1?cases[island].clues[index]:null,
    testimony:witnessed?tale.change:null};
}

// Raw positions only. For most investigations the contrast is the starting
// plate and the original guided demonstration. Do not mount these in a step.
function settings(record,step,ctx) {
  const {id}=record;
  const example=()=>val(step.solution,ctx);
  switch(id.split('-')[0]){
    case 'f09':return [{cut:ctx.zCrit},{cut:ctx.strictCut}];
    case 'f11':return [{set:'A',show:true},{set:'C',show:true}];
    case 'mm02':return [{matrix:ctx.FG,w:[1,0]},{matrix:ctx.GF,w:[1,0]}];
    case 'mm06':return [{matrix:ctx.I2,w:ctx.xT},{matrix:ctx.B,w:ctx.cT}];
    case 'mm21':return [{x0:165,rho:.8},{x0:185,rho:.8}];
    case 'mm23':return [{lr:.3,steps:15},{lr:.05,steps:15}];
    case 'mm38':return [{n:0,draw:8,band:'line and noise'},example()];
    case 'mm29':return [{k:2,view:'original table'},{k:2,view:'what is lost'}];
    case 'm01':case 'm08':case 'm09':return [{n:3000},example()];
    case 'm03':return [{n:1},example()];
    case 'm06':return [{data:'3 W in 3 tosses'},{data:'3 W in 3 tosses',show:'HPDI'}];
    case 'm07':return [{loss:'absolute',d:ctx.bestAbs},{loss:'squared',d:ctx.bestSq}];
    case 'm11':return [{draw:20,band:true},example()];
    case 'm18':return [{x:-1},{x:1}];
    case 'm17':return [{protect:.4},{protect:0}];
    case 'c06':return [{edges:[['S','R'],['R','W'],['W','L']]},example()];
    case 'm20':return [{deg:4,drop:0},{deg:4,drop:7}];
    case 'm23':return [{diff:false},{diff:true}];
    // Keep group intercepts and the displayed draw count in both fits.
    case 'm25':return [{model:'separate intercepts',draw:20},example()];
    case 'm26':return [{level:-1,inter:true,draw:20},{level:1,inter:true,draw:20}];
    case 'm29':return [{n:100},example()];
    // Vary only the zero-generating probability or dyadic correlation.
    case 'm36':return [{...example(),p:0},example()];
    case 'm44':return [{...example(),rho_d:0},example()];
    case 'm39':return [{t:1},{t:0}];
    case 'm40':return [{sims:true},example()];
    case 'm48':return [{y:2},{y:5}];
    case 'c03':return [{k:80},example()];
    case 'c08':if(record.island==='causal')return [{edges:[['A','B'],['B','C']]},{edges:[['B','A'],['B','C']] }];break;
    case 'c13':return [ctx.good,ctx.naive].map(a=>({analysis:a.key,refuter:'placebo treatment'}));
    case 'c18':return [{learner:'T-learner'},{learner:'X-learner'}];
    case 'c19':return [{wo:true,wp:false},{wo:false,wp:true}];
    case 'c27':return [{dir:'X on Y (reversed)'},example()];
    case 'c33':return [{n:20},{n:200}];
  }
  return [{},example()];
}

export function prepareStudy(record,{lesson,ctx}) {
  const step=lesson.steps[stepIndex(lesson,record.step)];
  const spec=widgetSpec(step,ctx);
  const start=spec.def.defaults(spec.params);
  const positions=settings(record,step,ctx).map(p=>structuredClone({...start,...p}));
  // Both source figures name their original fixed columns in the readout.
  // This bench can exchange matrices so take every displayed column from
  // the current transformation instead. Reset goes to the first position.
  if(['mm02-matrices','mm06-linear-maps'].includes(record.id)) {
    const lens=record.id==='mm02-matrices';
    spec.params={...spec.params,matrixName:lens?'M':'B',matrix:positions[0].matrix,
      range:lens?Math.max(...ctx.FG.flat(),...ctx.GF.flat())+1:spec.params.range,
      vectors:spec.params.vectors.map(v=>({...v,value:positions[0].w})),
      readout:(st,info)=>'Input ('+st.w.join(', ')+') · columns ('+info.columns[0].join(', ')+') and ('+info.columns[1].join(', ')+') · image **('+info.images.w.join(', ')+')**'};
  }
  return {spec,positions,caption:val(step.title,ctx)};
}
