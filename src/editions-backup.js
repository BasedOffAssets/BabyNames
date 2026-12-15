"use strict";
const fs=require("node:fs"),path=require("node:path"),security=require("./security");
const purpose="locker-editions-v1";
const list=(a,max)=>Array.isArray(a)&&a.length<=max&&new Set(a).size===a.length&&a.every(n=>Number.isInteger(n)&&n>=0&&n<max);
function clean(payload){
 const {packs,room:r}=payload||{};
 if(!list(packs,76)||!r||!list(r.order,760)||r.order.length!==760||!list(r.viewed,760)||!list(r.stars,760))throw Error();
 const room={order:r.order,stars:r.stars,viewed:r.viewed,cases:{},dates:{}};
 for(const k of ["cover","mat","sleeve"])if([0,1,2,3].includes(r[k]))room[k]=r[k];
 if([4,6,9].includes(r.slots))room.slots=r.slots;
 for(const [n,v] of Object.entries(r.cases||{})){
   if(!/^(0|[1-9]\d{0,2})$/.test(n)||n>=760||!packs.includes(Math.floor(n/10))||!Number.isInteger(v.frame)||v.frame<0||v.frame>10||typeof v.title!=="string"||typeof v.sign!=="string"||!/^LKR-[A-F0-9]{16}$/.test(v.code))throw Error();
   const marks=Array.isArray(v.marks)&&v.marks.length===4&&v.marks.every(m=>Number.isInteger(m)&&m>=1&&m<=10)?{marks:v.marks}:{};
   room.cases[n]={...marks,frame:v.frame,...([1,2].includes(v.design)?{design:v.design}:{}),grade:Number.isInteger(v.grade)&&v.grade>=1&&v.grade<=10?v.grade:10,title:v.title.slice(0,32),sign:v.sign.slice(0,24),code:v.code};
 }
 for(const i of packs)if(Number.isSafeInteger(r.dates?.[i]))room.dates[i]=r.dates[i];
 return {packs,room};
}
function run(form,reply){
 const style=form.get("style");
 if(!/^\d{1,3}-\d{1,3}$/.test(style))return reply(400,{});
 const file=path.join(process.env.DATA_DIR||"/data","editions-"+style+".json");
 let saved={revision:0};
 try{saved=security.unseal(JSON.parse(fs.readFileSync(file,"utf8")),purpose+style)}catch(e){if(e.code!=="ENOENT")throw e}
 const now=Date.now(),day=86400000;
 const history=(saved.history||[]).filter(x=>x.updated>=now-7*day);
 const summaries=items=>items.map(({updated,revision,packs})=>({updated,revision,count:packs.length}));
 if(!form.has("data")){
   if(form.has("restore")){
     const copy=history.find(x=>x.revision===Number(form.get("restore")));
     return copy?reply(200,copy):reply(404,{});
   }
   return reply(200,{...saved,history:summaries(history)});
 }
 if(form.get("revision")!==String(saved.revision))return reply(409,{});
 let content;
 try{content=clean(JSON.parse(form.get("data")))}catch{return reply(400,{})}
 if(saved.revision&&saved.updated>=now-7*day){
  const {history:ignored,...snapshot}=saved;
  if(!history.some(x=>Math.floor(x.updated/day)===Math.floor(saved.updated/day)))history.unshift(snapshot);
 }
 const next={revision:saved.revision+1,updated:now,...content,history:history.slice(0,7)};
 security.atomic(file,security.seal(next,purpose+style));
 return reply(200,{...next,history:summaries(next.history)});
}
module.exports={run,clean};
