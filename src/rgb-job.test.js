"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),os=require("node:os"),path=require("node:path"),crypto=require("node:crypto");
process.env.DATA_DIR=fs.mkdtempSync(path.join(os.tmpdir(),"locker-eyes-"));
process.env.LOCKER_STORAGE_KEY=crypto.randomBytes(32).toString("hex");
const profiles=require("./profiles"),{create}=require("./rgb-job");
test.after(()=>fs.rmSync(process.env.DATA_DIR,{recursive:true,force:true}));
function setup(t){
  fs.rmSync(process.env.DATA_DIR,{recursive:true,force:true});
  const rows=[{id:"main"},{id:"a".repeat(32),login:true}];
  const writes=[];
  const opts={accounts:{all:()=>rows,get:id=>rows.find(r=>r.id===id)},
    authorised:(id,binding)=>binding==="credential-reference-"+id,
    now:()=>clock,available:()=>true,
    apply:async(base,colour,valid)=>{
      assert.equal(valid(),true);
      writes.push({base,colour,id:profiles.id()});
      return {base:"base"+writes.length,original:0x121212};
    }};
  let clock=1000000,job;
  const restart=()=>{job?.close();job=create(opts);return job};
  const start=()=>job.command("start",{base:"start",binding:"credential-reference-"+profiles.id(),colour:0});
  t.after(()=>job.close());
  return {restart,start,writes,opts,rows,advance:ms=>clock+=ms};
}
test("one schedule per profile across restarts, no catch-up bursts or writes after stopping",async t=>{
  const x=setup(t);
  let job=x.restart();
  await Promise.all([x.start(),x.start()]);
  assert.equal(x.writes.length,1);
  assert.equal(job.status().original,0x121212);
  assert.ok(!fs.readFileSync(path.join(process.env.DATA_DIR,"rgb-cycle.json"),"utf8").includes("credential-reference"));
  job=x.restart();
  x.advance(59999);await job.tick();assert.equal(x.writes.length,1);
  x.advance(1);await Promise.all([job.tick(),job.tick()]);
  assert.deepEqual(x.writes[1],{id:"main",base:"base1",colour:0xff8626});
  x.advance(86400000);await job.tick();await job.tick();assert.equal(x.writes.length,3);
  await job.command("stop");
  job=x.restart();
  x.advance(60000);await job.tick();
  assert.equal(job.status().enabled,false);
  assert.equal(x.writes.length,3);
});
test("independent cycles respect profile boundaries, busy saves and revoked permissions",async t=>{
  const x=setup(t),job=x.restart(),second=x.rows[1].id;
  await x.start();
  await profiles.run(second,x.start,true);
  x.advance(60000);
  job.stop("main","unrelated");
  assert.ok(job.status().enabled);
  job.stop("main","credential-reference-main");
  assert.equal(job.status().enabled,false);
  await job.tick();
  assert.deepEqual(x.writes.map(r=>r.id),["main",second,second]);
  x.opts.authorised=()=>false;
  const restored=x.restart();
  assert.equal(profiles.run(second,restored.status,true).enabled,false);
  x.advance(60000);await restored.tick();
  assert.equal(x.writes.length,3);
});
test("an interrupted or revoked write cannot replay after restart",async t=>{
  const x=setup(t);
  let release;
  x.opts.apply=async(base,colour,valid)=>{
    await new Promise(r=>{release=r});
    assert.ok(!valid());
    return {error:"Cancelled"};
  };
  const job=x.restart();
  const pending=x.start();
  assert.equal(job.status().saving,true);
  const restored=x.restart();
  release();await pending;
  assert.match(restored.status().error,/interrupted/);
  assert.equal(restored.status().enabled,false);
  x.advance(60000);await restored.tick();
  assert.equal(x.writes.length,0);
});
test("provider refusal stops the schedule and preserves cooldown",async t=>{
  const x=setup(t);
  let calls=0;
  x.opts.apply=async()=>{calls++;return {error:"Rate limited",retryAt:x.opts.now()+300000}};
  let job=x.restart();
  assert.equal((await x.start()).enabled,false);
  x.advance(60000);
  job=x.restart();
  await job.tick();
  assert.match((await x.start()).error,/cooldown/);
  assert.equal(calls,1);
});
test("a confirmed outfit save advances the baseline and a manual eye change stops RGB",async t=>{
  const x=setup(t),job=x.restart();
  await x.start();
  job.manualSave("base1","outfit",false);
  x.advance(60000);
  await job.tick();
  assert.equal(x.writes.at(-1).base,"outfit");
  job.manualSave("base2","manual",true);
  x.advance(60000);await job.tick();
  assert.equal(x.writes.length,2);
  assert.equal(job.status().enabled,false);
});
test("an unavailable writer waits without queuing duplicates and stop cancels a pending save",async t=>{
  const x=setup(t);
  let busy=false,release;
  x.opts.available=()=>!busy;
  const apply=x.opts.apply;
  x.opts.apply=async(base,colour,valid)=>{
    if(base==="start")return apply(base,colour,valid);
    await new Promise(r=>{release=r});
    if(!valid())return {error:"Access changed"};
    return apply(base,colour,valid);
  };
  const job=x.restart();
  await x.start();
  busy=true;x.advance(60001);await job.tick();
  assert.equal(job.status().saving,false);
  busy=false;
  const pending=job.tick();
  assert.equal(job.status().saving,true);
  await job.command("stop");
  release();await pending;
  assert.equal(job.status().enabled,false);
  assert.equal(x.writes.length,1);
});
test("reverse rotation and slower intervals survive a restart",async t=>{
  const x=setup(t);
  let job=x.restart();
  await job.command("start",{base:"start",binding:"credential-reference-main",colour:0,minutes:5,reverse:true});
  assert.equal(x.writes[0].colour,0xff368d);
  job=x.restart();
  assert.equal(job.status().minutes,5);
  assert.equal(job.status().reverse,true);
  x.advance(299999);await job.tick();assert.equal(x.writes.length,1);
  x.advance(1);await job.tick();assert.equal(x.writes[1].colour,0xe348ff);
});
test("unrecognised RGB intervals cannot shorten the minimum",async t=>{
  const x=setup(t),job=x.restart();
  const result=await job.command("start",{base:"start",binding:"credential-reference-main",minutes:-1});
  assert.equal(result.due-result.now,60000);
});
