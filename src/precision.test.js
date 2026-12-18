const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),os=require("node:os");
const {DatabaseSync}=require("node:sqlite");
const {open}=require("./discoveries");
function temp(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),"locker-audit-"));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 return root;
}
test("Snapshot isolates matching previews by category, style and visibility",async t=>{
 const db=open(temp(t));t.after(()=>db.close());
 for(const id of [1,2,3])db.set("1-5","hat",id,"verified",100,"same");
 db.set("1-5","hat",3,"invalid",100,"same");
 db.set("2-5","hat",4,"verified",100,"same");
 db.set("1-5","hair",6,"verified",100,"same");
 await db.snapshot();
 const row=db.health("1-5");
 assert.ok(row.checkedAt);
 assert.deepEqual(row.matches,{total:1,pairs:[{key:"hat",a:1,b:2,n:2}]});
 assert.equal(row.count,3);
 assert.equal(db.health("2-5").matches,undefined);
});
test("Inconsistent totals cannot overwrite a healthy snapshot",async t=>{
 const root=temp(t),file=path.join(root,"discoveries.sqlite");
 let db=open(root);db.set("1-5","hat",1,"verified");await db.snapshot();db.close();
 const copy=fs.readFileSync(file+".bak");
 const bad=new DatabaseSync(file);bad.exec("UPDATE totals SET count=count+1");bad.close();
 db=open(root);await db.snapshot();
 assert.equal(db.health("1-5").corrupt,true);db.close();
 assert.deepEqual(fs.readFileSync(file+".bak"),copy);
});
test("Coverage combines overlapping checkpoints and respects the last partial ID",async()=>{
 const {coverage}=await import("../studio/coverage.mjs");
 const rows=[{first:10,keys:["hat","hair"],pos:5},{first:12,keys:["hat"],pos:2},{first:16,keys:["hat"],pos:2}];
 assert.deepEqual(coverage(rows,"hat",11,16),{merged:[[11,13],[16,16]],count:4,gap:14});
 assert.equal(coverage(rows,"hair",10,12).gap,12);
 assert.equal(coverage(rows,"hair",10,11).gap,null);
 assert.equal(coverage(rows,"top",10,11).count,0);
});
test("A pre-upgrade SQLite catalogue retains its existing rows and accepts new signatures",async t=>{
 const root=temp(t);
 let db=open(root);
 db.set("1-5","hat",77,"verified",321);
 db.close();
 const previous=new DatabaseSync(path.join(root,"discoveries.sqlite"));
 previous.exec("ALTER TABLE finds DROP COLUMN fingerprint");
 previous.close();
 db=open(root);
 t.after(()=>db.close());
 assert.equal(db.get("1-5","hat",77).found,321);
 db.set("1-5","hat",78,"verified",322,"another");
 assert.equal(db.health("1-5").count,2);
 await db.snapshot();
 assert.equal(db.health("1-5").corrupt,false);
});
