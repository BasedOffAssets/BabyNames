'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'locker-archive-'));
process.env.DATA_DIR=dir;
process.env.LOCKER_STORAGE_KEY=crypto.randomBytes(32).toString('hex');
const archive=require('./archive');
const scan=require('./scanner');
const store=require('./store');
const avatar={gender:1,style:5,option_ids:{hat:10,hair:15,hat_tone1:90000,session:44,token:'synthetic'}};
test('snapshots, save ordering, data separation and cross-style index',async t=>{
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const id=archive.snapshot(avatar,'Manual');
  archive.pin(id,true);
  for(let i=0;i<63;i++)archive.snapshot(avatar,'Manual');
  const rows=archive.report().entries;
  assert.equal(rows.length,61);
  assert.equal(rows.at(-1).id,id);
  assert.deepEqual(rows[0].values,{hat:10,hair:15,hat_tone1:90000});
  const saved=fs.readFileSync(path.join(dir,'wardrobe-history.json'),'utf8');
  assert.ok(!saved.includes('hat_tone1'));
  let saves=0;
  const api={
    fetchAvatar:async()=>saves?{...avatar,option_ids:{hat:18}}:avatar,
    saveAvatar:async payload=>{
      assert.equal(archive.report().entries[0].values.hat,10);
      assert.equal(payload.option_ids.hat,18);
      saves++;return {};
    }
  };
  await assert.rejects(archive.change('fake',{hat:18},'Studio',()=>false,api));
  const result=await archive.change('fake',{hat:18},'Studio',()=>true,api);
  assert.equal(result.after.hat,18);
  assert.equal(avatar.option_ids.hat,10);
  const json=JSON.stringify([{category:'hat',id:999999999,title:'Straw',collection:'Summer'}]);
  await scan.run(new URLSearchParams({from:'1',json}),store);
  archive.checkpoint();
  assert.equal(archive.report().checkpoints.length,1);
  archive.checkpoint();
  assert.equal(archive.report().checkpoints.length,1);
  const db=archive.database();
  assert.ok(db.some(r=>r.styles?.length>1));
  assert.equal(db.find(r=>r.id===999999999).collection,'Summer');
  fs.writeFileSync(path.join(dir,'wardrobe-history.json'),'{');
  await assert.rejects(archive.change('fake',{hat:18},'Studio',()=>true,api),{backup:true});
  assert.equal(saves,1);
});
