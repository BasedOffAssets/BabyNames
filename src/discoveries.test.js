"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const path=require("node:path"),fs=require("node:fs"),os=require("node:os");
const {open,PAGE}=require("./discoveries");
const {create}=require("./tester");
function temp(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"locker-finds-"));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 return dir;
}
test("Migration preserves dates, deduplicates by style/category, and paginates across inserts",async t=>{
 const dir=temp(t),style="1-5";
 const ids=Array.from({length:100000},(_,i)=>9000000+i);
 const original=JSON.stringify({[style]:{hat:[...ids,ids[0]],outfit:[34,56],top:[ids[0]]},"2-5":{hat:[ids[0]]}});
 const file=path.join(dir,"item-finds.json");
 fs.writeFileSync(file,original);
 fs.writeFileSync(path.join(dir,"discovery-times.json"),JSON.stringify({[style]:{"hat:9000000":123}}));
 fs.writeFileSync(path.join(dir,"finds-review-v2.json"),JSON.stringify({"1-5:outfit:34":"invalid","1-5:outfit:56":"verified"}));
 const index=open(dir);
 assert.equal(index.health(style).count,100002);
 assert.equal(index.health("2-5").count,1);
 assert.equal(index.get(style,"outfit",34).visible,0);
 let page=index.page(style,"hat");
 assert.equal(page.ids.length,PAGE);
 assert.equal(page.dates["hat:9000000"],123);
 index.set(style,"hat",12000001,"verified",234);
 index.set(style,"hat",12000001,"verified",345);
 const seen=page.ids;
 while(page.cursor){
   page=index.page(style,"hat",page.cursor);
   seen.push(...page.ids);
 }
 assert.deepEqual(seen,ids);
 assert.equal(index.health(style).count,100003);
 assert.equal(index.get(style,"hat",12000001).found,234);
 index.set(style,"hat",9000000,"invalid");
 assert.equal(index.health(style).count,100002);
 assert.equal(index.health(style).pending,100000);
 await index.snapshot();
 index.close();
 assert.equal(fs.readFileSync(file,"utf8"),original);
 const restored=temp(t);
 fs.copyFileSync(path.join(dir,"discoveries.sqlite.bak"),path.join(restored,"discoveries.sqlite"));
 for(const folder of [dir,restored]){
   const tester=create(folder,async()=>{throw Error("Unexpected preview")},0);
   const form=new URLSearchParams({style,key:"hat",id:12000001});
   assert.equal((await tester.check(form,()=>true)).status,"known");
   assert.equal(tester.health(style).count,100002);
   assert.equal(tester.firstPage(style).itemFinds.hat[0],12000001);
   assert.deepEqual(tester.items(style).outfit,[56]);
   tester.close();
 }
});
test("Invalid migration rolls back, can retry from legacy backup, and retains hidden discoveries",t=>{
 const dir=temp(t),file=path.join(dir,"item-finds.json");
 fs.writeFileSync(file,"{");
 assert.throws(()=>open(dir));
 fs.writeFileSync(file+".bak",JSON.stringify({"1-5":{hat:[2009,99],outfit:[77]}}));
 const index=open(dir);
 assert.equal(index.health("1-5").recovered,true);
 assert.deepEqual(index.all("1-5").items,{hat:[99],outfit:[]});
 assert.equal(index.get("1-5","hat",2009).visible,0);
 assert.equal(index.get("1-5","outfit",77).decision,null);
 index.close();
});
