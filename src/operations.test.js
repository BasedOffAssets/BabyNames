"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const {once}=require("node:events"),{Worker}=require("node:worker_threads");
const dir=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"locker-ops-"));
process.env.DATA_DIR=dir;
const ops=require("./operations"),profiles=require("./profiles"),press=require("./daily-art");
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
test("The daily worker publishes a readable PNG and rotates expired posters",async()=>{
 const date=press.day(),file=press.filename(date);
 fs.mkdirSync(path.dirname(file),{recursive:true});
 const old=press.filename("2000-01-01");fs.writeFileSync(old,"old");
 const worker=new Worker(require.resolve("./daily-art"),{workerData:{date}});
 assert.deepEqual(await once(worker,"exit"),[0]);
 assert.equal(press.list()[0].date,date);
 assert.equal(fs.existsSync(old),false);
 const print=require("pngjs").PNG.sync.read(fs.readFileSync(file));
 assert.ok(print.width>=720&&print.height>=720);
});
