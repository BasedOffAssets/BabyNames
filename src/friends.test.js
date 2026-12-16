"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path"),crypto=require("node:crypto");
process.env.LOCKER_STORAGE_KEY=crypto.randomBytes(32).toString("hex");
const {create}=require("./friends");
function setup(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),"friends-"));
 t.after(()=>fs.rmSync(root,{force:true,recursive:true}));
 const members=["main","jess","lou","linked"].map(id=>({id,name:id,login:id!=="linked",token:"private"}));
 const accounts={get:id=>members.find(m=>m.id===id),all:()=>members};
 let now=Date.now(),mute="",db;
 const restart=()=>db=create(accounts,id=>id===mute,root,()=>now);
 restart();
 function run(id,action,args={}){
   const result=db.run(id,new URLSearchParams({action,...args}),(status,value)=>({status,...value}));
   assert.ok(!JSON.stringify(result).includes("private"));
   return result;
 }
 function invite(){
   run("jess","privacy",{open:"yes"});
   run("lou","request",{name:"@Jess"});
   return run("jess","list").people[0].thread;
 }
 return {run,invite,root,restart,db,advance:n=>now+=n,mute:id=>mute=id};
}
test("Opt-in and mutual acceptance, private conversations even from Main",t=>{
 const {run,invite,mute}=setup(t);
 assert.equal(run("linked","list").status,403);
 run("lou","request",{name:"jess"});
 assert.deepEqual(run("jess","list").people,[]);
 const thread=invite();
 assert.equal(run("lou","accept",{thread}).status,403);
 assert.equal(run("jess","send",{thread,text:"Hi"}).status,403);
 assert.equal(run("jess","accept",{thread}).status,200);
 for(const op of ["read","accept","remove","send","block","report"])
   assert.equal(run("main",op,{thread,text:"test"}).status,403);
 assert.deepEqual(run("main","list").people,[]);
 mute("jess");
 assert.equal(run("jess","list").status,403);
 assert.equal(run("lou","send",{thread,text:"test"}).status,403);
});
test("Encrypted persistence, attribution, reports and blocking",t=>{
 const {run,invite,root,restart}=setup(t);
 const thread=invite(),text="a sample-note";
 run("jess","accept",{thread});
 assert.equal(run("lou","send",{thread,text,by:"main"}).status,200);
 assert.ok(!fs.readFileSync(path.join(root,"friends.json"),"utf8").includes(text));
 restart();
 assert.equal(run("jess","list").people[0].unread,1);
 const [msg]=run("jess","read",{thread}).messages;
 assert.equal(msg.mine,false);assert.equal(msg.text,text);
 assert.equal(run("jess","list").people[0].unread,0);
 assert.equal(run("lou","report",{thread,message:msg.id}).status,403);
 assert.equal(run("jess","report",{thread,message:msg.id}).status,200);
 assert.equal(run("jess","block",{thread}).status,200);
 assert.equal(run("lou","read",{thread}).status,403);
 assert.equal(run("lou","send",{thread,text}).status,403);
 assert.deepEqual(run("lou","list").people,[]);
 assert.deepEqual(run("jess","list").blocked,["lou"]);
 assert.equal(run("jess","unblock",{name:"lou"}).status,200);
 assert.equal(run("jess","read",{thread}).status,403);
});
test("Limits, expiry, cleanup on deletion and report scope",t=>{
 const {run,invite,db,advance}=setup(t);
 const thread=invite();
 run("jess","accept",{thread});
 for(const text of [" ","x".repeat(501)])assert.equal(run("lou","send",{text,thread}).status,400);
 for(let i=0;i<6;i++)assert.equal(run("lou","send",{text:"message"+i,thread}).status,200);
 assert.equal(run("lou","send",{text:"slow",thread}).status,429);
 const [m]=run("jess","read",{thread}).messages;
 run("jess","report",{thread,message:m.id});
 assert.match(db.reports(String),/message0/);assert.doesNotMatch(db.reports(String),/message1/);
 assert.equal(db.review(m.id,"resolve"),true);
 assert.equal(db.review(m.id,"resolve"),false);
 assert.match(db.reports(String),/Resolved/);
 assert.equal(db.review(m.id,"reopen"),true);
 assert.match(db.reports(String),/1 open/);
 advance(31*86400000);
 assert.deepEqual(run("jess","read",{thread}).messages,[]);
 assert.doesNotMatch(db.reports(String),/message0/);
 db.erase("lou");
 assert.deepEqual(run("jess","list").people,[]);
});
test("Re-adding after removal creates a new chat, never restores history or portrait access",t=>{
 const {run,invite,db,restart}=setup(t),thread=invite();
 assert.equal(db.portrait("lou",thread),null);
 run("jess","accept",{thread});
 assert.equal(db.portrait("lou",thread).name,"jess");
 assert.equal(db.portrait("main",thread),null);
 run("lou","send",{thread,text:"first chat"});
 assert.equal(run("jess","list",{thread}).messages.length,1);
 assert.equal(run("main","list",{thread}).messages,undefined);
 assert.equal(run("lou","remove",{thread}).status,200);
 assert.equal(db.portrait("lou",thread),null);
 restart();
 assert.equal(run("lou","request",{name:"jess"}).sent,true);
 const second=run("jess","list").people[0].thread;
 assert.notEqual(second,thread);
 run("jess","accept",{thread:second});
 assert.deepEqual(run("lou","list",{thread:second}).messages,[]);
 assert.equal(run("lou","read",{thread}).status,403);
 run("jess","block",{thread:second});
 assert.ok(!run("lou","request",{name:"jess"}).sent);
});
test("Declines keep request protection. Pausing chat stops inbox, read and portraits",t=>{
 const {run,invite,mute,advance,db}=setup(t);
 const first=invite();
 run("jess","remove",{thread:first});
 assert.ok(!run("lou","request",{name:"jess"}).sent);
 advance(86400001);
 const thread=invite();
 run("jess","accept",{thread});
 mute("jess");
 assert.equal(db.portrait("lou",thread),null);
 assert.deepEqual(run("lou","list",{thread}).people,[]);
 assert.equal(run("lou","read",{thread}).status,403);
});
test("Quoted replies are scoped to the current accepted thread",t=>{
 const {run,invite}=setup(t),thread=invite();
 run("jess","accept",{thread});
 run("lou","send",{thread,text:"How is my hat?"});
 const msg=run("jess","list",{thread}).messages[0];
 assert.equal(run("jess","send",{thread,text:"Nice",reply:"missing"}).status,400);
 assert.equal(run("jess","send",{thread,text:"Great",reply:msg.id}).status,200);
 assert.equal(run("lou","list",{thread}).messages.at(-1).reply,msg.id);
 assert.equal(run("main","list",{thread}).messages,undefined);
});

test("Private profiles and clothing-only attachments require a live mutual friendship",t=>{
 const {db,run,invite}=setup(t);
 const thread=invite(),outfit={top:25,top_tone1:100,hat:3,bag:-1};
 const profile={visible:"yes",bio:"Favourite fit",accent:"#ffeb11",fits:JSON.stringify([outfit])};
 assert.equal(run("jess","profile",profile).status,200);
 assert.equal(run("lou","list",{thread}).friend,undefined);
 assert.equal(db.notifications("jess")[0].kind,"Friends");
 assert.equal(run("lou","send",{thread,fit:JSON.stringify(outfit)}).status,403);
 run("jess","accept",{thread});
 assert.deepEqual(run("lou","list",{thread}).friend.fits,[outfit]);
 for(const bad of [{hair:1},{token:5},{top:"bad"},{top:-9},{__bad:1}]){
   assert.equal(run("lou","send",{thread,fit:JSON.stringify(bad)}).status,400);
 }
 assert.equal(run("lou","send",{thread,fit:JSON.stringify(outfit)}).status,200);
 assert.equal(db.notifications("jess")[0].kind,"Messages");
 assert.deepEqual(run("jess","list",{thread}).messages[0].fit,outfit);
 assert.equal(db.notifications("jess").length,0);
 run("jess","profile",{...profile,visible:"no"});
 assert.equal(run("lou","list",{thread}).friend,undefined);
 run("jess","block",{thread});
 assert.equal(run("lou","send",{thread,fit:JSON.stringify(outfit)}).status,403);
});
