"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const dir=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"locker-ops-"));
process.env.DATA_DIR=dir;
const ops=require("./operations"),profiles=require("./profiles");
test.after(()=>fs.rmSync(dir,{recursive:true,force:true}));

test("Controls cannot pause Main and display settings belong to one profile",()=>{
 const account="a".repeat(32),accounts={get:key=>key===account};
 assert.equal(ops.change(new URLSearchParams({account:"main",chat:"yes"}),accounts),false);
 assert.equal(ops.change(new URLSearchParams({account,chat:"yes"}),accounts),true);
 assert.equal(ops.permissions(account).chat,true);
 assert.equal(ops.permissions(account).editing,false);
 profiles.run(account,()=>{
   fs.mkdirSync(profiles.directory(),{recursive:true});
   assert.equal(ops.prefs({room:3,finish:0}),false);
   assert.equal(ops.prefs({room:1,finish:2}),true);
   assert.deepEqual(ops.prefs(),{room:1,finish:2});
 });
 assert.equal(ops.prefs(),null);
});

test("Account moderation protects owner and linked slots, checks revision, and expires independently",t=>{
 process.env.LOCKER_STORAGE_KEY=require("crypto").randomBytes(32).toString("hex");
 const id="b".repeat(32),linked="c".repeat(32);
 const accounts={get:k=>k===id?{login:{}}:k===linked?{name:"linked"}:null};
 let clock=Date.now();
 t.mock.method(Date,"now",()=>clock);
 const act=(operation,revision,extra={})=>ops.moderate(new URLSearchParams({account:id,operation,revision,reason:"moderation example",duration:"1",confirm:"yes",...extra}),accounts);
 for(const extra of [{account:"main"},{account:linked},{duration:"invalid"},{confirm:""},{reason:""}])assert.equal(act("suspend",0,extra),false);
 assert.equal(act("warn",0),true);
 assert.equal(act("chat",0),false);
 assert.equal(act("chat",1,{duration:"indefinite"}),true);
 assert.equal(act("editing",2),true);
 assert.equal(act("suspend",3),true);
 assert.equal(ops.permissions(id).suspended,true);
 assert.equal(ops.permissions(id).chat,true);
 assert.ok(ops.notices(id)[0].includes("moderation example"));
 assert.ok(!fs.readFileSync(path.join(dir,"controls.json"),"utf8").includes("moderation example"));
 clock+=3600001;
 assert.equal(ops.permissions(id).suspended,false);
 assert.equal(ops.permissions(id).editing,false);
 assert.equal(ops.permissions(id).chat,true);
 assert.equal(act("unmute",4),true);
 assert.equal(ops.permissions(id).chat,false);
 assert.equal(act("clear",5),true);
 assert.deepEqual(ops.notices(id),[]);
 ops.prune(id);
 assert.ok(!fs.readFileSync(path.join(dir,"controls.json"),"utf8").includes(id));
});
