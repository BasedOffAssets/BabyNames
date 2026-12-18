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
test("An in-range fallback is not a find in any category even when the large sentinel returns HTTP 400",async t=>{
 const tester=create(root(t),async address=>{
   const p=new URL(address).searchParams;
   if([...p.values()].includes("2147483647"))return null;
   return [...p.values()].some(n=>n==="12000001"||n==="16777214")?fallback:plain;
 },0);
 for(const k of tester.keys("1-5")){
  const f=form();f.set("key",k);
  assert.equal((await tester.check(f,yes)).status,"miss",k);
 }
});
test("Grey cross-style outfits are excluded, real differences survive both angles and restart",async t=>{
 const dir=root(t);
 const file=path.join(dir,"item-finds.json");
 fs.writeFileSync(file,JSON.stringify({"1-5":{outfit:[1018255,12000001],hat:[9999]}}));
 const body=n=>{const a=structuredClone(plain);for(let i=3400;i<5600;i++)a.data[i*4]=n;return a};
 const grey=body(230),real=body(0);
 for(let i=3400;i<5600;i++)real.data[i*4+1]=200;
 const tester=create(dir,async address=>{
  const p=new URL(address).searchParams;
  if(!p.has("outfit"))return plain;
  if(["2147483647","16777214"].includes(p.get("outfit")))return null;
  return p.get("outfit")==="12000001"?real:grey;
 },0);
 assert.deepEqual(tester.items("1-5").outfit,[]);
 const f=form();f.set("key","outfit");f.set("review","yes");
 f.set("id","1018255");
 assert.equal((await tester.check(f,yes)).reason,"style-default");
 f.set("id","12000001");
 assert.equal((await tester.check(f,yes)).status,"found");
 const saved=create(dir);
 assert.deepEqual(saved.items("1-5"),{outfit:[12000001],hat:[9999]});
 assert.equal(saved.pending("1-5").length,1);
 assert.deepEqual(JSON.parse(fs.readFileSync(file))["1-5"].outfit,[1018255,12000001]);
});
test("Missing outfit controls cannot certify a preview",async t=>{
 const tester=create(root(t),async address=>{
  const p=new URL(address).searchParams;
  if(p.get("clothing_type")==="1")return plain;
  if(p.get("outfit")!=="12000001")return null;
  const body=structuredClone(plain);
  for(let i=3400;i<5600;i++)body.data[i*4+1]=245;
  return body;
 },0);
 const f=form();f.set("key","outfit");
 assert.equal((await tester.check(f,yes)).classification,"inconclusive");
 assert.deepEqual(tester.items("1-5"),{});
});
test("Idle review removes old fallback results without erasing their source IDs",async t=>{
 const dir=root(t);
 const file=path.join(dir,"item-finds.json");
 fs.writeFileSync(file,JSON.stringify({"1-5":{hat:[12000001]}}));
 const tester=create(dir,async()=>plain,0);
 const stop=tester.maintain(yes,1);
 t.after(stop);
 for(let i=0;i<100&&tester.pending("1-5").length;i++)await new Promise(r=>setTimeout(r,5));
 assert.equal(tester.health("1-5").pending,0);
 assert.deepEqual(tester.items("1-5").hat,[]);
 assert.deepEqual(JSON.parse(fs.readFileSync(file))["1-5"].hat,[12000001]);
});

test("Vault renders a previously saved session on first open",()=>{
 const React=require("react"),{renderToStaticMarkup}=require("react-dom/server");
 const dir=path.join(__dirname,"../studio");
 const text=fs.readFileSync(path.join(dir,"tester.tsx"),"utf8");
 const code=require("esbuild").buildSync({
   stdin:{contents:text+'\nexport {ScanHistory}',resolveDir:dir,loader:"tsx"},
   bundle:true,write:false,platform:"node",packages:"external",external:["./account"],jsx:"automatic"
 }).outputFiles[0].text;
 const mod={exports:{}};
 new Function("module","require",code)(mod,k=>k==="./account"?{}:require(k));
 const html=renderToStaticMarkup(React.createElement(mod.exports.ScanHistory,{
   rows:[{scope:"hat",keys:["hat"],first:1,pos:2,total:5,last:2,status:"paused"}],names:k=>k
 }));
 assert.match(html,/Paused/);
 assert.match(html,/#1 – #2/);
});

test("A background 429 defers reviews across restarts while keeping the shared deadline intact",async t=>{
 const dir=root(t);
 fs.writeFileSync(path.join(dir,"item-finds.json"),JSON.stringify({"1-5":{hat:[12000001]}}));
 const tester=create(dir,async()=>{throw Object.assign(Error("limited"),{status:429,retry:120})},0);
 const f=form();f.set("review","yes");
 const result=await tester.check(f,yes);
 assert.ok(result.retry>=Date.now()+119000);
 tester.close();
 let calls=0;
 const next=create(dir,async()=>{calls++;return plain},0);
 const info=next.health("1-5");
 assert.equal(info.reason,"rate");assert.equal(info.source,"review");
 assert.equal(info.cooldown,result.retry);assert.equal(info.reviewAfter,result.retry+900000);
 assert.equal((await next.check(form(),yes)).retry,result.retry);
 next.close();
 fs.writeFileSync(path.join(dir,"preview-cooldown.json"),JSON.stringify({until:Date.now()-500}));
 const resumed=create(dir,async()=>{calls++;return plain},0);
 const stop=resumed.maintain(yes,1);
 t.after(()=>{stop();resumed.close()});
 await new Promise(r=>setTimeout(r,60));
 assert.equal(calls,0);
 assert.equal(resumed.pending("1-5").length,1);
 assert.equal((await resumed.check(form(),yes)).status,"known");
});

test("Snapshot maintenance never initiates background previews",async t=>{
 const dir=root(t);
 fs.writeFileSync(path.join(dir,"item-finds.json"),JSON.stringify({"1-5":{hat:[12000001]}}));
 let calls=0;
 const tester=create(dir,async()=>{calls++;return plain},0);
 t.mock.timers.enable({apis:["setInterval"]});
 const stop=tester.snapshots(yes);
 t.mock.timers.tick(120000);
 stop();
 assert.equal(calls,0);
 assert.equal(tester.health("1-5").pending,1);
 tester.close();
});

for(const status of [429,500,503])test("Classic worker honours HTTP "+status+" cooldown and resumes at the exact failed slot",async t=>{
 const dir=root(t),calls=[];
 let deadline;
 const mock={keys:()=>["hat","hair"],check:async f=>{
   calls.push([f.get("key"),f.get("id"),Date.now()]);
   if(calls.length===1){
      deadline=Date.now()+120;
      return {error:"Preview service paused ("+status+"). Try later.",retry:deadline};
   }
   return {status:"miss"};
 }};
 const start=form();start.set("scope","all");start.set("length","2");
 const runner=jobs.create(mock,dir);
 t.after(()=>runner.close());
 runner.command(start,yes);
 for(let i=0;i<100&&runner.status().running;i++)await new Promise(r=>setTimeout(r,10));
 assert.equal(runner.status().job.done,true);
 assert.equal(runner.status().job.pos,4);
 assert.equal(runner.status().job.tested,4);
 assert.deepEqual(calls.map(([k,id])=>k+":"+id),["hat:12000001","hair:12000001","hat:12000002","hat:12000001","hair:12000002"]);
 assert.ok(calls[3][2]>=deadline);
});

test("Classic worker restores a valid lease and preserves the retry deadline",t=>{
 const dir=root(t);
 const old=process.env.LOCKER_STORAGE_KEY;
 process.env.LOCKER_STORAGE_KEY=require("node:crypto").randomBytes(32).toString("hex");
 t.after(()=>{if(old===undefined)delete process.env.LOCKER_STORAGE_KEY;else process.env.LOCKER_STORAGE_KEY=old});
 const mock={keys:()=>["hat"],health:()=>({reason:"service"})};
 const runner=jobs.create(mock,dir,()=>"owner");
 runner.command(form(),yes);
 runner.close();
 const file=path.join(dir,"scan-progress.json"),sec=require("./security");
 const state=sec.unseal(JSON.parse(fs.readFileSync(file)),"background-job");
 state.job.retry=Date.now()+60000;
 fs.writeFileSync(file,JSON.stringify(sec.seal(state,"background-job")));
 const restored=jobs.create(mock,dir,()=>"owner");
 assert.equal(restored.status().running,true);
 assert.equal(restored.status().job.retry,state.job.retry);
 assert.equal(restored.status().job.pos,0);
 restored.close();
});

test("HTTP errors identify the failed preview without extra requests or saving URLs",async t=>{
 for(const [i,stage] of ["reference","item","comparison"].entries()){
   const dir=root(t);
   let calls=0;
   const tester=create(dir,async()=>{
     if(++calls===i+1)throw Object.assign(Error("private-response"),{retry:60,status:500});
     if(calls===1)return plain;
     const item=structuredClone(plain);
     for(let j=2000;j<2350;j++)item.data[4*j]=255;
     return item;
   },0);
   const result=await tester.check(form(),yes);
   assert.ok(result.retry>Date.now());
   assert.equal(calls,i+1);
   assert.equal(tester.health("1-5").stage,stage);
   assert.equal(result.itemFailure,stage==="item");
   assert.equal(tester.health("1-5").count,0);
   tester.close();
   const saved=JSON.parse(fs.readFileSync(path.join(dir,"preview-cooldown.json")));
   assert.deepEqual(saved,{until:result.retry,reason:"service",source:"test",stage,status:500});
   const restarted=create(dir,async()=>assert.fail("extra request"),0);
   assert.equal(restarted.health("1-5").stage,stage);
   assert.equal((await restarted.check(form(),yes)).retry,result.retry);
   restarted.close();
 }
});

test("An isolated item 500 advances once, preserves the wait and survives restart",async t=>{
 const dir=root(t),seen=[];
 let until;
 const mock={keys:()=>["hat"],check:async f=>{
   const id=Number(f.get("id"));
   seen.push([id,Date.now()]);
   if(seen.length===1){
     until=Date.now()+120;
     return {error:"HTTP 500",itemFailure:true,retry:until};
   }
   if(seen.length<=3)return {error:"Waiting",retry:until};
   return {status:"miss",classification:"invalid"};
 }};
 let runner=jobs.create(mock,dir);
 t.after(()=>runner.close());
 runner.command(form(),yes);
 for(let i=0;i<100&&!runner.status().job.retry;i++)await new Promise(r=>setTimeout(r,5));
 assert.equal(runner.status().job.pos,1);
 assert.equal(runner.status().job.stats.invalid,0);
 runner.close();
 runner=jobs.create(mock,dir);
 runner.command(form("resume"),yes);
 for(let i=0;i<100&&runner.status().running;i++)await new Promise(r=>setTimeout(r,10));
 const j=runner.status().job;
 assert.equal(j.done,true);
 assert.equal(j.stats.inconclusive,1);
 assert.equal(j.stats.invalid,2);
 assert.equal(j.stats.categories.hat.uncertain,1);
 assert.equal(j.added,0);
 assert.equal(runner.status().history[0].stats.deferred[0].id,12000001);
 assert.equal(seen.filter(([id])=>id===12000001).length,1);
 assert.ok(seen[3][1]>=until);
});

test("Repeated failing batches pause without discarding the next failed item",async t=>{
 const dir=root(t);
 let until=0;
 const mock={keys:()=>["hat"],check:async()=>{
   if(until>Date.now())return {error:"Waiting",retry:until};
   until=Date.now()+70;
   return {error:"HTTP 500",itemFailure:true,retry:until};
 }};
 const runner=jobs.create(mock,dir);t.after(()=>runner.close());
 runner.command(form(),yes);
 for(let i=0;i<100&&runner.status().running;i++)await new Promise(r=>setTimeout(r,10));
 assert.equal(runner.status().running,false);
 assert.equal(runner.status().job.pos,1);
 assert.equal(runner.status().job.stats.deferredCount,1);
 assert.match(runner.status().job.message,/Multiple item previews/);
});
