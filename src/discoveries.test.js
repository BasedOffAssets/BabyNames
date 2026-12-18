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

test("historic bag scans become paged shirt candidates without overwriting actual shirt decisions",t=>{
 const dir=temp(t),style="1-5",db=open(dir);
 for(let id=1;id<=PAGE+6;id++)db.set(style,"bag",id,"verified",1000+id);
 db.set(style,"top",1,"verified",99);
 db.set(style,"top",2,"invalid");
 db.set(style,"dress",3,"verified");
 db.set(style,"bag",4,"invalid");
 db.set(style,"bag",2147483647,"verified");
 db.set("2-5","bag",7000,"verified");
 db.close();
 const tester=create(dir,async()=>{throw Error("unexpected preview")},0);
 t.after(()=>tester.close());
 const first=tester.firstPage(style);
 const second=tester.page(style,"top",first.findCursors.top);
 const shirts=[...first.itemFinds.top,...second.ids];
 assert.equal(shirts.length,PAGE+3);
 assert.equal(new Set(shirts).size,shirts.length);
 assert.equal(first.recoveredShirts[1],undefined);
 assert.equal(first.recoveredShirts[PAGE+6],true);
 assert.deepEqual(second.recovered,[7,6,5]);
 assert.equal(second.dates["top:5"],1005);
 assert.equal(second.cursor,null);
 assert.deepEqual(tester.lookup(style,5),[{key:"top",id:5,at:1005,recovered:true}]);
 for(const n of [2,3,4,7000,2147483647])assert.ok(!shirts.includes(n));
 assert.deepEqual(tester.items(style).top,[1]);
 assert.equal(tester.active(style,"top",5),false);
});
