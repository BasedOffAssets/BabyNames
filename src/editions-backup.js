"use strict";
const fs=require("node:fs"),path=require("node:path"),security=require("./security");
const purpose="locker-editions-v1";
const {cleanBinder:clean}=require("./binder-data");
function run(form,reply){
 const style=form.get("style");
 if(!/^\d{1,3}-\d{1,3}$/.test(style))return reply(400,{});
 const file=path.join(require("./profiles").directory(),"editions-"+style+".json");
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
