"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const dir=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"locker-ops-"));
process.env.DATA_DIR=dir;
const ops=require("./operations"),profiles=require("./profiles");
test.after(()=>fs.rmSync(dir,{recursive:true,force:true}));

test("Controls cannot pause Main and display settings belong to one profile",()=>{
 const account="a".repeat(32),accounts={get:key=>key===account};
 assert.equal(ops.change(new URLSearchParams({account:"main",cards:"yes"}),accounts),false);
 assert.equal(ops.change(new URLSearchParams({account,cards:"yes"}),accounts),true);
 assert.equal(ops.permissions(account).cards,true);
 assert.equal(ops.permissions(account).editing,false);
 profiles.run(account,()=>{
   fs.mkdirSync(profiles.directory(),{recursive:true});
   assert.equal(ops.prefs({room:3,finish:0}),false);
   assert.equal(ops.prefs({room:1,finish:2}),true);
   assert.deepEqual(ops.prefs(),{room:1,finish:2});
 });
 assert.equal(ops.prefs(),null);
});
