// Print the local action beside the canonical lesson's source notes and widget inputs.
// Run from the repository root with node game/tools/study-sources.mjs > /tmp/plates.tsv
import { readFile } from 'node:fs/promises';
import { findLesson } from '../../content/course.js';
import { configure, loadLesson } from '../../app/runtime/lessons.js';
import { plates } from '../lib/campaign-plates.js';
import { studyRecord, prepareStudy } from '../lib/campaign-study.js';

configure({fetchJson:async path=>JSON.parse(await readFile(new URL('../../content/'+path,import.meta.url)))});
const row=(...values)=>console.log(values.map(x=>String(x).replace(/[\r\n\t]+/g,' ')).join('\t'));
row('appearance','district','home','source notes','step','widget','action','first','second','interpretation','related story');
for(const key of Object.keys(plates)) {
  const [island,id]=key.split('/');
  const record=studyRecord(id,island);
  const home=findLesson(id).track;
  const loaded=await loadLesson(home,id);
  const {spec,positions}=prepareStudy(record,loaded);
  const inputs=positions.map((pos,i)=>(i?record.right:record.left)+' '+JSON.stringify(pos));
  row(key,record.district,home,JSON.stringify(loaded.lesson.sources),record.step,spec.type,record.action,
    ...inputs,record.why,record.tale.title);
}
