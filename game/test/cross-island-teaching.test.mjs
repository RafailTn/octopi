import test from 'node:test';
import assert from 'node:assert/strict';
import { cases, investigation } from '../../content/investigations.js';
import { grade } from '../../app/runtime/steps.js';
import { fieldCase } from '../lib/records.js';

// Solve from the data the player sees, without reading the generator's answer.
function results(id, body) {
  switch (id) {
    case 'f08-pvalue':
      return [Number(body.match(/reassignments, (\d+) give/)[1]) / 1000];
    case 'mm12-eigenvectors': {
      const [,a,b,c,y0,n] = body.match(/x' = (\d+)x .*y' = (\d+)x \+ (\d+)y.*\(1,(\d+)\).*after (\d+) seasons/s).map(Number);
      let x = 1, y = y0;
      for (let i=0; i<n; i++) [x,y] = [a*x+y,b*x+c*y];
      return [x];
    }
    case 'm08-ppc': {
      const counts = body.split('**')[1].split(', ').map(Number);
      assert.equal(counts.length,12);
      return [counts.filter(v=>v===0).length / counts.length];
    }
    case 'c08-chains-forks-colliders': {
      const [,n,k] = body.match(/1 to (\d+).*at least (\d+)/).map(Number);
      // Count all pairs except the lower triangle, or count the upper triangle directly.
      return [k <= n+1 ? n*n-(k-2)*(k-1)/2 : (2*n-k+1)*(2*n-k+2)/2];
    }
    case 'c10-backdoor':
    case 'tutoring': {
      const [a,a1,a0,b,b1,b0] = [...body.matchAll(/(\d+)%/g)].map(m=>Number(m[1]));
      assert.equal(a+b,100);
      const change = (a*(a1-a0)+b*(b1-b0))/100;
      return id === 'tutoring' ? [change, .2*(a1-a0)+.8*(b1-b0)] : [change];
    }
    default: assert.fail('Add an independent check for '+id);
  }
}

for (const id of Object.keys(cases)) test('Field investigation preserves teaching and visible evidence — '+id, () => {
  for (let run=0; run<12; run++) {
    const source = investigation(id,run);
    const field = fieldCase(source,id);
    assert.equal(field.sourceId,id==='tutoring'?'c10-backdoor':id);
    assert.ok(field.steps[0].plan);
    assert.equal(field.steps.at(-1).kind,'recall');
    assert.ok(field.steps.at(-1).model);
    const mechanics = ({body,title,...rest})=>rest;
    assert.deepEqual(field.steps.map(mechanics),source.steps.map(mechanics));
    const expected = results(id,field.steps[0].body);
    assert.equal(field.steps.length, expected.length+1);
    expected.forEach((value,i)=>{
      const step=field.steps[i];
      assert.equal(grade(step,{},String(value)).ok,true);
      assert.equal(grade(step,{},String(value+1)).ok,false);
    });
  }
});
