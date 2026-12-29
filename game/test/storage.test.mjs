import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {validSnapshot,saveProgress,readProgress} from '../storage.mjs';

function slot(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'voyage-test-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  return path.join(dir,'progress.json');
}
const snapshot=(writer,seq=1)=>({version:2,game:{traveller:'female'},_save:{writer,seq}});
test('recover only from a structurally usable save',t=>{
  const file=slot(t);
  const old=snapshot('before');
  fs.writeFileSync(file+'.bak',JSON.stringify(old));
  for(const broken of ['{"version":2,"game":{"gacha":{"party":{}}}}',
      '{"version":2,"game":{"memories":{"voices":{"pip":{"lines":42}}}}}', '{}','{"version":3}', '{"version":2,"lessons":null}', '{"version":2,"game":{"journal":[]}}','[','null']){
    fs.writeFileSync(file,broken);
    const meta={};
    assert.deepEqual(readProgress(file,meta),old);
    assert.ok(meta.backup);
    assert.equal(fs.readFileSync(file,'utf8'),broken);
  }
  assert.ok(saveProgress(file,snapshot('after'),'before/1',fs.writeFileSync));
  assert.deepEqual(JSON.parse(fs.readFileSync(file+'.bak')),old);
});
test('never rotate two unreadable copies, including during replacement',t=>{
  const file=slot(t);
  for(const suffix of ['','.bak'])fs.writeFileSync(file+suffix,'{');
  assert.throws(()=>saveProgress(file,snapshot('after'),'initial',fs.writeFileSync,true));
  assert.equal(fs.readFileSync(file+'.bak','utf8'),'{');
  assert.equal(fs.readFileSync(file,'utf8'),'{');
});
test('replacing a voyage retains its original state through subsequent autosaves',t=>{
  const file=slot(t);
  const old={lessons:{a:{done:true}}};
  assert.ok(validSnapshot(old));
  fs.writeFileSync(file,JSON.stringify(old));
  assert.ok(saveProgress(file,snapshot('new'),'initial',fs.writeFileSync,true));
  assert.ok(saveProgress(file,snapshot('new',2),'new/1',fs.writeFileSync));
  assert.equal(saveProgress(file,snapshot('other'),'initial',fs.writeFileSync,true),false);
  assert.deepEqual(readProgress(file+'.previous'),old);
  assert.deepEqual(readProgress(file),snapshot('new',2));
});
