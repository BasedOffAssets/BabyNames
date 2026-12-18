"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {PNG}=require("pngjs");
const {create,sample,url}=require("./tester");
const request=(id,key="hat")=>new URLSearchParams({style:"1-5",key,id:String(id)});
function image(tint){
  const img=new PNG({width:100,height:120});
  for(let i=2000;i<6000;i++){
    img.data[4*i]=i<2350?tint:100;
    img.data[4*i+3]=255;
  }
  return sample(PNG.sync.write(img));
}
const plain=image(0),item=image(130),fallback=image(255);
const allow=()=>true;
function tmp(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"item-"));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  return dir;
}
test("Item tester ignores missing, unchanged, fallback and single-angle renders",async t=>{
  const root=tmp(t);
  const tester=create(root,async address=>{
    const p=new URL(address).searchParams;
    const id=Number(p.get("hat"));
    if(id===11000000)return null;
    if(id===11000001||id===2147483647)return fallback;
    if(id===11000002&&!Number(p.get("rotation"))||id===11000003)return item;
    return plain;
  },0);
  for(const n of [11000000,11000001,11000002,11000004])assert.equal((await tester.check(request(n),allow)).status,"miss");
  assert.deepEqual(tester.items("1-5"),{});
  assert.equal((await tester.check(request(11000003),allow)).status,"found");
  assert.equal((await tester.check(request(11000003),allow)).status,"known");
  assert.deepEqual(create(root).items("1-5"),{hat:[11000003]});
  assert.deepEqual(create(root).items("2-5"),{});
});
test("No requests for invalid input or revoked access, no late write",async t=>{
  let calls=0;
  const tester=create(tmp(t),async address=>{
    calls++;
    return new URL(address).searchParams.get("hat")==="11000000"?item:plain;
  },0);
  for(const form of [request(-1),request("1.1"),request(1,"__proto__"),request(1,"skin_tone"),request(1,"earring")])
    assert.ok((await tester.check(form,allow)).error);
  assert.ok((await tester.check(request(11000000),()=>false)).error);
  assert.equal(calls,0);
  assert.ok((await tester.check(request(11000000),()=>calls<6)).error);
  assert.deepEqual(tester.items("1-5"),{});
  const pair=new URL(url("1-5","dress",123,1)).searchParams;
  assert.equal(pair.get("top"),"123");assert.equal(pair.get("bottom"),"123");
});
test("Concurrent previews merge separate hits and pace request starts",async t=>{
  const times=[];
  const tester=create(tmp(t),async address=>{
    times.push(Date.now());
    const id=new URL(address).searchParams.get("hat");
    await new Promise(r=>setTimeout(r,8));
    if(id==="-1")return plain;
    if(id==="2147483647"||id==="16777214")return null;
    return item;
  },5);
  const ids=[11000001,11000002,11000003];
  const results=await Promise.all(ids.map(id=>tester.check(request(id),allow)));
  assert.ok(results.every(x=>x.status==="found"));
  assert.deepEqual(tester.items("1-5").hat.slice().sort(),ids);
  assert.equal(times.length,12);
  assert.ok(times.at(-1)-times[0]>=36);
});
test("Hat noise, a shifted shoe or blank render cannot be a hat",()=>{
 const {visible}=require("./tester");
 const noisy=structuredClone(plain),foot=structuredClone(plain);
 for(let i=0;i<50;i++)noisy.data[(2000+i)*4]=225;
 for(let i=0;i<300;i++)foot.data[(10000+i)*4]=250;
 assert.equal(visible(noisy,plain,"hat"),false);
 assert.equal(visible(foot,plain,"hat"),false);
 assert.equal(visible(item,plain,"hat"),true);
 assert.equal(visible(null,plain,"hat"),false);
});
test("Continuous tester checkpoints the exact cooldown, recovers and pauses on session loss",async t=>{
 const dir=tmp(t),job=require("./scan-job");
 const command=(action)=>new URLSearchParams({action,first:"11000000",length:"2",continuous:"yes",style:"1-5",scope:"hat"});
 let attempts=0,valid=true;
 const mock={keys:()=>["hat"],check:async form=>{
   if(!attempts++)return {error:"cooling",retry:Date.now()+120};
   return {status:"miss"};
 }};
 const runner=job.create(mock,dir);
 const allowed=()=>valid;
 runner.command(command("start"),allowed);
 await new Promise(r=>setTimeout(r,45));
 assert.equal(runner.status().job.pos,0);
 assert.ok(runner.status().job.retry);
 await new Promise(r=>setTimeout(r,185));
 assert.ok(runner.status().job.pos>=3);
 valid=false;
 await new Promise(r=>setTimeout(r,85));
 assert.equal(runner.status().running,false);
 const copy=job.create(mock,dir);
 assert.equal(copy.status().job.pos,runner.status().job.pos);
 assert.ok(copy.command(command("resume"),allowed).error);
 valid=true;
 assert.ok(copy.command(command("resume"),allowed).running);
 assert.equal(copy.command(command("pause"),allowed).running,false);
});

test("repeat jobs reuse only matching visual misses and manual checks stay fresh",async t=>{
  const dir=tmp(t);
  let calls=0;
  const tester=create(dir,async()=>{calls++;return plain},0);
  const runner=require("./scan-job").create(tester,dir);
  t.after(()=>runner.close());
  async function run(){
    const form=new URLSearchParams({action:"start",style:"1-5",scope:"hat",first:"11000000",length:"30"});
    assert.ok(runner.command(form,allow).running);
    for(let i=0;i<500&&runner.status().running;i++)await new Promise(r=>setTimeout(r,5));
    assert.ok(runner.status().job.done);
    return runner.status().job;
  }
  assert.equal((await run()).tested,30);
  const before=calls;
  assert.equal(tester.recent("2-5","hat",11000000),false);
  assert.equal(tester.recent("1-5","bag",11000000),false);
  assert.equal((await run()).cached,30);
  assert.equal(calls,before);
  assert.equal((await tester.check(request(11000000),allow)).status,"miss");
  assert.ok(calls>before);
});

test("only wardrobe categories can request a preview",async t=>{
  const tester=create(tmp(t),async()=>{assert.fail("unexpected preview")},0);
  const wardrobe=["hat","glasses","top","bottom","footwear","outerwear","sock","hair","outfit"];
  for(const style of Object.keys(require("./catalog.json")))
    assert.deepEqual(tester.keys(style),style.endsWith("-5")?[...wardrobe,"dress"]:wardrobe);
  for(const key of ["bag","necklace","watch","ring","bracelet","belt","accessory","beard","eye","body"])
    assert.match((await tester.check(request(123,key),allow)).error,/supported category/);
});

test("legacy checkpoints retain their next wardrobe item or retire an excluded run",t=>{
  const dir=tmp(t),tester=create(dir);
  function restore(scope,keys,pos){
    fs.writeFileSync(path.join(dir,"scan-progress.json"),JSON.stringify({style:"2-5",scope,keys,pos,total:keys.length*20,recent:[]}));
    const runner=require("./scan-job").create(tester,dir);
    t.after(()=>runner.close());
    return runner.status().job;
  }
  const job=restore("all",["hat","beard","top","watch"],6);
  assert.deepEqual(job.keys,["hat","top"]);
  assert.equal(job.pos,3);
  assert.equal(job.total,40);
  assert.equal(restore("beard",["beard"],2),null);
  assert.equal(restore("bag",["bag"],2),null);
  const mixed=restore("top,bag,hair",["top","bag","hair"],4);
  assert.equal(mixed.scope,"top,hair");
  assert.equal(mixed.pos,3);
  assert.equal(mixed.total,40);
});

test("saved wardrobe and category runs resume independently after a restart",async t=>{
  const dir=tmp(t),scans=require("./scan-job");
  const old=process.env.LOCKER_STORAGE_KEY;
  process.env.LOCKER_STORAGE_KEY=require("node:crypto").randomBytes(32).toString("hex");
  t.after(()=>{if(old===undefined)delete process.env.LOCKER_STORAGE_KEY;else process.env.LOCKER_STORAGE_KEY=old});
  let runner,seen=[];
  const tester={keys:()=>["hat","bag"],check:async form=>{
    seen.push([form.get("key"),form.get("id")]);
    if(seen.length===3)runner.pause();
    return {status:"miss"};
  }};
  const open=()=>scans.create(tester,dir,()=>"owner");
  const cmd=(action,scope,first=11000000,style="1-5")=>runner.command(
    new URLSearchParams({action,scope,style,first,length:20,continuous:scope==="bag"?"yes":"no"}),allow);
  async function batch(action,scope,first,style){
    seen=[];
    assert.ok(cmd(action,scope,first,style).running);
    for(let i=0;i<100&&runner.status().running;i++)await new Promise(r=>setTimeout(r,5));
    assert.equal(runner.status().running,false);
    return seen[0];
  }
  runner=open();
  t.after(()=>runner.close());
  await batch("start","all");
  await batch("start","hat",12000000);
  await batch("start","bag",15000000);
  await batch("start","hat",13000000,"2-5");
  runner.close();
  assert.ok(!fs.readFileSync(path.join(dir,"scan-progress.json"),"utf8").includes("12000000"));
  runner=open();
  assert.equal(runner.status().running,false);
  assert.ok(cmd("resume","top").error);
  assert.ok(cmd("status","all").checkpoints.bag.continuous);
  assert.deepEqual(await batch("resume","all"),["bag","11000001"]);
  assert.deepEqual(await batch("resume","hat"),["hat","12000003"]);
  assert.deepEqual(await batch("resume","bag"),["bag","15000003"]);
  assert.deepEqual(await batch("resume","hat",0,"2-5"),["hat","13000003"]);
  assert.equal(cmd("status","all").checkpoints.all.pos,6);
});

test("custom groups test only selected categories and resume regardless of tap order",async t=>{
  const dir=tmp(t),scans=require("./scan-job"),seen=[];
  let runner;
  const tester={keys:()=>["hat","top","footwear","bag"],check:async form=>{
    seen.push([form.get("key"),form.get("id")]);
    if(seen.length===3)runner.pause();
    return {status:"miss"};
  }};
  const cmd=(scope,action="start",first=11000000)=>runner.command(
    new URLSearchParams({action,scope,first,length:3,style:"2-5"}),allow);
  async function settle(){
    for(let i=0;i<100&&runner.status().running;i++)await new Promise(r=>setTimeout(r,5));
    assert.equal(runner.status().running,false);
  }
  runner=scans.create(tester,dir);
  t.after(()=>runner.close());
  for(const bad of ["hat,hat","hat,","all,top","beard,hat","","hat,accessory"])
    assert.ok(cmd(bad).error);
  assert.ok(cmd("hat,bag","start",17000000).error);
  const group=cmd("footwear,hat");
  assert.equal(group.job.scope,"hat,footwear");
  assert.equal(group.job.total,6);
  await settle();
  assert.equal(runner.status().job.pos,3);
  assert.ok(cmd("hat").running);
  runner.pause();
  assert.equal(cmd("hat,top,bag,footwear").job.scope,"all");
  runner.pause();
  runner.close();
  runner=scans.create(tester,dir);
  assert.ok(cmd("hat,footwear","resume").running);
  await settle();
  assert.deepEqual(seen,[0,1,2].flatMap(i=>["hat","footwear"].map(k=>[k,String(11000000+i)])));
  const rows=runner.status().checkpoints;
  assert.ok(rows["hat,footwear"].done);
  assert.equal(rows.all.pos,0);
  assert.equal(rows.hat.pos,0);
});

test("session history retains completed and partial ranges across replacements and restart",async t=>{
 const dir=tmp(t),scans=require("./scan-job");
 const mock={keys:()=>["hat","top"],recent:()=>true,check:async()=>({status:"miss"})};
 let runner=scans.create(mock,dir);
 t.after(()=>runner.close());
 const start=(first,length)=>runner.command(new URLSearchParams({scope:"all",style:"1-5",action:"start",first,length}),allow);
 const finish=async()=>{
   for(let i=0;i<100&&runner.status().running;i++)await new Promise(r=>setTimeout(r,10));
   assert.equal(runner.status().running,false);
 };
 assert.ok(start(1,1000).running);
 await finish();
 const [first]=runner.status().history;
 assert.equal(first.first,1);assert.equal(first.last,1000);
 assert.equal(first.status,"complete");assert.equal(first.partial,0);
 assert.equal(first.cached+first.skipped,2000);
 assert.ok(first.updatedAt>=first.startedAt);
 start(1001,1000);
 for(let i=0;i<100&&!runner.status().job.pos;i++)await new Promise(r=>setTimeout(r,5));
 runner.pause();
 const pos=runner.status().job.pos;
 start(5000,5);await finish();
 runner.close();
 runner=scans.create(mock,dir);
 const history=runner.status().history;
 assert.equal(history.length,3);
 assert.equal(history[0].last,5004);
 assert.equal(history[1].status,"replaced");
 assert.equal(history[1].last,1001+Math.floor((pos-1)/2));
 assert.equal(history[1].partial,pos%2);
 assert.equal(history[2].last,1000);
 assert.deepEqual(runner.status("2-5").history,[]);
});

test("history is bounded and a resume does not duplicate a range",t=>{
 const dir=tmp(t),runner=require("./scan-job").create({keys:()=>["hat"]},dir);
 t.after(()=>runner.close());
 const command=(action,first)=>runner.command(new URLSearchParams({action,style:"1-5",scope:"hat",first,length:10}),allow);
 for(let i=1;i<=52;i++){assert.ok(command("start",i).running);runner.pause()}
 assert.ok(command("resume",52).running);
 runner.pause();
 const rows=runner.status().history;
 assert.equal(rows.length,50);
 assert.equal(rows[0].first,52);
 assert.equal(rows[49].first,3);
 assert.equal(rows.filter(r=>r.first===52).length,1);
 assert.equal(rows[0].last,null);
});

test("legacy bag results stay in storage without entering active clothing lists",async t=>{
  const dir=tmp(t),style="1-5",id=12000003;
  const index=require("./discoveries").open(dir);
  index.set(style,"bag",id,"verified",321);
  index.set(style,"top",id,"verified",456);
  index.close();
  let calls=0;
  const tester=create(dir,async()=>{calls++;return item},0);
  t.after(()=>tester.close());
  assert.match((await tester.check(request(id,"bag"),allow)).error,/supported category/);
  assert.equal(calls,0);
  assert.deepEqual(tester.firstPage(style).itemFinds,{top:[id]});
  assert.deepEqual(tester.lookup(style,id),[{key:"top",id,at:456}]);
  assert.deepEqual(tester.page(style,"bag").ids,[]);
  assert.equal(tester.active(style,"bag",id),false);
  assert.deepEqual(tester.items(style).bag,[id]);
});
