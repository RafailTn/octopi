// Run in a separate Node process. Never contacts a server or writes a save.
// Print the manifest to stdout, or compare it against a reviewed reference.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { relative, join } from 'node:path';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { allLessons, tracks, unitEntries } from '../../content/course.js';
import { configure, loadLesson } from '../../app/runtime/lessons.js';
import { GRADED, REVIEWABLE, stepKey, solve, wrongResponse, grade, widgetSpec,
  optionsOf, fullWidgetState } from '../../app/runtime/steps.js';
import { num } from '../../app/runtime/md.js';
import { present } from '../lib/records.js';
import { guardians } from '../lib/riddles.js';
import * as P from '../runtime/progress.js';

const root = new URL('../../', import.meta.url);
const read = path => readFileSync(new URL(path, root));
const hash = data => createHash('sha256').update(data).digest('hex');
const digest = value => hash(JSON.stringify(value, (_, v) =>
  typeof v === 'function' ? String(v) : typeof v === 'number' && !Number.isFinite(v) ? String(v) : v));
configure({ fetchJson: async path => JSON.parse(read('content/' + path)) });

const manifest = { files: {}, lessons: {}, appearances: [], records: {} };
for (const dir of ['content', 'engine', 'game/problems']) {
  for (const file of readdirSync(new URL(dir + '/', root), {recursive:true,withFileTypes:true})) {
    if (!file.isFile()) continue;
    const name = relative(fileURLToPath(root),join(file.parentPath,file.name)).replaceAll('\\','/');
    manifest.files[name] = hash(read(name));
  }
}
for (const path of ['game/lib/puzzles.js','game/lib/territories.js','game/lib/gates.js']) {
  manifest.files[path] = hash(read(path));
}
manifest.files['game/lib/riddles.js#guardians'] = digest(guardians);
const byLesson = new Map();
for (const {id,track} of allLessons()) {
  const {lesson,ctx} = await loadLesson(track,id);
  byLesson.set(id,{lesson,ctx});
  const steps = lesson.steps.map((s,i) => {
    const key = stepKey(s,i);
    const widget = s.widget ? widgetSpec(s,ctx).type : null;
    const row = [key,s.kind,s.phase,Boolean(s.support),widget];
    if (GRADED.has(s.kind)) {
      const right = solve(s,ctx), wrong = wrongResponse(s,ctx);
      const yes = grade(s,ctx,right), no = grade(s,ctx,wrong);
      assert.ok(yes.ok && !no.ok, id+'#'+key);
      row.push(digest([right,yes,wrong,no]));
    }
    return row;
  });
  manifest.lessons[id] = {track,steps};
}
let claims=0, checks=0;
for (const t of tracks) for (const [i,u] of t.units.entries()) {
  for (const {id,linked} of unitEntries(t,u)) {
    const {lesson,ctx}=byLesson.get(id);
    const local = present(lesson,t.id);
    const mixed = present(lesson,lesson.track,true);
    for (const check of lesson.claims || []) {
      assert.ok(check(ctx), id+' claim');
      claims++;
    }
    for (const [j,step] of local.steps.entries()) {
      if (!GRADED.has(step.kind)) continue;
      const key=id+'#'+stepKey(step,j);
      for (const s of [step,mixed.steps[j]]) {
        assert.ok(grade(s,ctx,solve(s,ctx)).ok && !grade(s,ctx,wrongResponse(s,ctx)).ok,key);
        if (s.kind==='choice') {
          assert.equal(optionsOf(s,ctx).filter((_,k)=>grade(s,ctx,k).ok).length,1,key);
        }
        if (s.kind==='interact') {
          assert.ok(!grade(s,ctx,fullWidgetState(s,ctx,null)).ok,key+' starts solved');
        }
        if (s.kind==='numeric') assert.ok(grade(s,ctx,num(solve(s,ctx),s.digits??4)).ok,key);
        if (s.kind==='table') {
          const displayed=solve(s,ctx).map(row=>row.map(value=>num(value,4)));
          assert.ok(grade(s,ctx,displayed).ok,key);
        }
        checks++;
      }
    }
    manifest.appearances.push([t.id,i,id,Boolean(linked),digest(local)]);
  }
}

// The same local calendar day in every time zone. Fixed inputs allow exact
// comparison of the academic record apart from random writer and combat data.
const Clock = Date;
globalThis.Date = class extends Clock {
  constructor(...args) { super(...(args.length ? args : [2026,0,10,12])); }
  static now() { return new Clock(2026,0,10,12).getTime(); }
};
try {
  for (const [name,extra] of Object.entries({
    independent:{}, missed:{firstTry:false,confidence:'certain',misconceptions:['test']},
    assisted:{assist:{id:'helper'}}, revealed:{revealed:true},
  })) {
    await P.initProgress({ephemeral:true});
    const id = 'f01-randomness';
    const {lesson}=byLesson.get(id);
    const rows = lesson.steps.flatMap((s,i) => REVIEWABLE.has(s.kind) ?
      [{id:stepKey(s,i), kind:s.kind, graded:GRADED.has(s.kind), reviewable:true, firstTry:true, ...extra}] : []);
    P.beginCommission(lesson);
    for (const r of rows) P.lessonAnswer(id,r);
    assert.ok(P.completeLesson(id,rows));
    const key = P.keyOf(id,rows[0].id);
    const initial = structuredClone(P.progress().review);
    for (const r of [rows[0],rows[0],{...rows[0],firstTry:false}]) P.recordReview(key,r);
    P.recordCheckpoint('foundations/0',3,5);
    P.bankCheckpoint('foundations/0',4,5);
    const beforeFinal = structuredClone(P.progress().checkpoints);
    P.finishCheckpoint('foundations/0');
    const {lessons,review,calibration,misconceptions,checkpoints} = P.progress();
    manifest.records[name] = {initial,lessons,review,calibration,misconceptions,beforeFinal,checkpoints,status:P.lessonStatus(id)};
  }
} finally { globalThis.Date = Clock; }

if (process.argv[2]) {
  console.log(claims,'claim evaluations and',checks,'presented and mixed grading checks passed');
  const expected = JSON.parse(readFileSync(process.argv[2]));
  for (const section of Object.keys(manifest)) {
    const actual = JSON.parse(JSON.stringify(manifest[section]));
    assert.deepEqual(Object.keys(actual).sort(),Object.keys(expected[section]).sort(),section);
    for (const [k,v] of Object.entries(actual)) assert.deepEqual(v,expected[section][k],section+' / '+k);
    console.log(section, Object.keys(actual).length, 'matched');
  }
} else console.log(JSON.stringify(manifest,null,0));
