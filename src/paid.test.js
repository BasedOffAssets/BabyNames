"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
process.env.DATA_DIR=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"prices-"));
const paid=require("./paid"),profiles=require("./profiles");
test.after(()=>fs.rmSync(process.env.DATA_DIR,{recursive:true,force:true}));

test("only explicit item-specific evidence matching the submitted slot and ID qualifies",async t=>{
  const fit={hat:44,top:55,hair:1};
  for(const text of ["", "Forbidden","{}",'{"message":"purchase failed"}','{"code":"NOT_OWNED"}','{"error":"PAYMENT_FAILED"}'])
    assert.equal(paid.purchase(text,fit),undefined);
  assert.deepEqual(paid.purchase('{"error":{"code":"PURCHASE_REQUIRED"}}',fit),[]);
  const rows=[["hat",44],["hat",44],["top",44],["hair",1],["top","55"],["hat_tone1",44]]
    .map(([slot,item_id])=>({slot,item_id,code:"ITEM_PURCHASE_REQUIRED"}));
  assert.deepEqual(paid.purchase(JSON.stringify({errors:rows}),fit),["hat:44","top:55"]);
  assert.deepEqual(paid.purchase(JSON.stringify({items:[{slot:"hat",id:44,purchase_required:true},{slot:"top",id:55,purchase_required:false}]}),fit),["hat:44"]);
  let calls=0;
  t.mock.method(global,"fetch",async()=>{
    calls++;
    return new Response(JSON.stringify({error:{code:"PURCHASE_REQUIRED",item:{slot:"top",id:55}},message:"private"}),{status:403});
  });
  await assert.rejects(require("./bitmoji").saveAvatar({option_ids:fit},"fixture"),e=>{
    assert.deepEqual(e.purchase,["top:55"]);
    assert.ok(!JSON.stringify(e).includes("private"));
    return true;
  });
  assert.equal(calls,1);
});
test("style and personal labels stay isolated, shared labels survive personal clearing",()=>{
  const style="1-5";
  paid.update(style,["hat:44"],"catalogue",true);
  paid.update(style,["top:44"],"personal");
  assert.deepEqual(paid.list("2-5"),{});
  profiles.run("a".repeat(32),()=>{
    assert.deepEqual(paid.list(style),{"hat:44":"catalogue"});
    paid.update(style,["hat:44"],"purchase");
    assert.equal(paid.list(style)["hat:44"],"purchase");
    paid.update(style,["hat:44"],null);
    assert.equal(paid.list(style)["hat:44"],"catalogue");
  },true);
  paid.update(style,["hat:44"],null,true);
  assert.deepEqual(paid.list(style),{"top:44":"personal"});
});
