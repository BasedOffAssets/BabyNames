"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {PNG}=require("pngjs");
const {create,sample,url}=require("./tester");
const request=(id,key="hat")=>new URLSearchParams({style:"1-5",key,id:String(id)});
function image(tint){
  const img=new PNG({width:100,height:120});
  for(let i=2000;i<6000;i++){
    img.data[4*i]=i<2100?tint:100;
    img.data[4*i+3]=255;
  }
  return sample(PNG.sync.write(img));
}
const plain=image(0),item=image(130),fallback=image(220);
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
    if(id==="2147483647")return null;
    return item;
  },5);
  const ids=[11000001,11000002,11000003];
  const results=await Promise.all(ids.map(id=>tester.check(request(id),allow)));
  assert.ok(results.every(x=>x.status==="found"));
  assert.deepEqual(tester.items("1-5").hat.slice().sort(),ids);
  assert.equal(times.length,10);
  assert.ok(times.at(-1)-times[0]>=36);
});
