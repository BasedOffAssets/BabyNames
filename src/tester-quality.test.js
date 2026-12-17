"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),os=require("node:os");
const {create,sample}=require("./tester"),jobs=require("./scan-job");
const {PNG}=require("pngjs");
function root(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"quality-"));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));return dir;
}
const yes=()=>true;
const form=(action="start")=>new URLSearchParams({style:"1-5",scope:"hat",key:"hat",first:12000001,id:12000001,length:3,action});
function fixture(tint,w=100){
 const png=new PNG({width:w,height:120});
 for(let i=2000;i<6000;i++){
   png.data[i*4+3]=255;png.data[i*4]=i<2350?tint:100;
 }
 return sample(PNG.sync.write(png));
}
const plain=fixture(0),hat=fixture(140),fallback=fixture(255);
test("Offline classification benchmark • labelled controls, both views, ambiguous and missing renders",async t=>{
 const matrix=[
  [hat,hat,"verified"],[plain,plain,"invalid"],[fallback,fallback,"invalid"],
  [hat,plain,"inconclusive"],[hat,fallback,"inconclusive"],[null,null,"inconclusive"],
  [fixture(140,105),hat,"inconclusive"],[fixture(9),fixture(9),"invalid"],[hat,null,"inconclusive"]
 ];
 let right=0;
 for(const [front,side,expected] of matrix){
   const tester=create(root(t),async url=>{
     const p=new URL(url).searchParams;
     if(p.get("hat")==="2147483647")return fallback;
     if(p.get("hat")!=="12000001")return plain;
     return p.get("rotation")==="1"?side:front;
   },0);
   const result=await tester.check(form(),yes);
   assert.equal(result.classification,expected);
   if(expected==="inconclusive")assert.equal(tester.recent("1-5","hat",12000001),false);
   right++;
 }
 t.diagnostic(right+"/"+matrix.length+" synthetic labels correct");
});
test("Cooldown survives recreation and blocks all categories",async t=>{
 const dir=root(t);
 const first=create(dir,async()=>{throw Object.assign(Error("slow"),{retry:90})},0);
 const r=await first.check(form(),yes);
 assert.ok(r.retry>Date.now()+85000);
 let requests=0;
 const second=create(dir,async()=>{requests++;return plain},0);
 const next=form();next.set("key","top");
 assert.equal((await second.check(next,yes)).retry,r.retry);assert.equal(requests,0);
});
test("Failed first slot preserves later results across restart",async t=>{
 const dir=root(t),calls=[];
 const mock={keys:()=>["hat","bag"],check:async f=>{
   const id=+f.get("id");calls.push(id);
   return calls.length===1?{error:"offline"}:id===12000002?{status:"found"}:{status:"miss",classification:"inconclusive"};
 }};
 async function run(action){
   const runner=jobs.create(mock,dir);
   assert.ok(runner.command(form(action),yes).running);
   for(let n=0;n<100&&runner.status().running;n++)await new Promise(r=>setTimeout(r,5));
   runner.close();return runner.status().job;
 }
 const partial=await run("start");assert.equal(partial.pos,0);assert.equal(partial.added,1);
 const done=await run("resume");assert.equal(done.pos,3);assert.equal(done.added,1);assert.equal(done.tested,3);
 assert.equal(done.stats.inconclusive,2);assert.deepEqual(calls,[12000001,12000002,12000003,12000001]);
});
test("Corrupt catalogue recovers from its backup and damaged checkpoints fail closed",async t=>{
 const dir=root(t);
 const tester=create(dir,async url=>{
   const id=new URL(url).searchParams.get("hat");
   return id==="12000001"?hat:id==="2147483647"?fallback:plain;
 },0);
 assert.equal((await tester.check(form(),yes)).status,"found");
 fs.writeFileSync(path.join(dir,"item-finds.json"),"{");
 const second=create(dir);assert.deepEqual(second.items("1-5").hat,[12000001]);
 const file=path.join(dir,"scan-progress.json");fs.writeFileSync(file,"{");
 const runner=jobs.create(second,dir);assert.ok(runner.command(form(),yes).error);
 assert.equal(fs.readFileSync(file,"utf8"),"{");runner.close();
});
test("Category totals survive restart without double counting later settled slots",async t=>{
 const dir=root(t);
 let fail=true;
 const mock={keys:()=>["hat","top"],check:async f=>{
   const hat=f.get("key")==="hat",id=Number(f.get("id"));
   if(fail&&hat){fail=false;return {error:"offline"}}
   if(id===12000002)return {status:hat?"known":"cached"};
   return hat?{status:"found"}:{status:"miss",classification:"inconclusive"};
 }};
 for(const action of ["start","resume"]){
   const runner=jobs.create(mock,dir),f=form(action);f.set("scope","all");
   assert.ok(runner.command(f,yes).running);
   for(let n=0;n<200&&runner.status().running;n++)await new Promise(r=>setTimeout(r,5));
   runner.close();
 }
 const runner=jobs.create(mock,dir);
 const row=runner.status().history[0];
 assert.equal(row.pos,6);
 assert.deepEqual(row.stats.categories,{
   hat:{tested:2,verified:2,uncertain:0,known:1,cached:0},
   top:{tested:2,verified:0,uncertain:2,known:0,cached:1}
 });
 runner.close();
});
