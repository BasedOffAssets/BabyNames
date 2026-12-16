"use strict";
const fs=require("node:fs"),path=require("node:path"),sec=require("./security");
const web=require("@simplewebauthn/server");
function create(vault){
 const file=path.join(process.env.DATA_DIR||"/data","passkeys.json");
 const binding=()=>sec.digest(JSON.stringify([vault.get("main").binding,vault.get("main").hash])).toString("hex");
 let keys=[];
 try{
   const saved=sec.unseal(JSON.parse(fs.readFileSync(file,"utf8")),"passkeys");
   if(saved.binding===binding())keys=saved.keys;
 }catch(e){if(e.code!=="ENOENT")console.warn("Passkeys unavailable. Use password sign-in.")}
 let generation=binding();
 function list(){
   if(generation!==binding()){keys=[];generation=binding()}
   return keys;
 }
 function save(next){
   sec.atomic(file,sec.seal({binding:binding(),keys:next},"passkeys"));
   keys=next;
 }
 function remove(id){
   const next=list().filter(k=>k.id!==id);
   if(next.length===keys.length)return false;
   save(next);return true;
 }
 // Challenges are random, expire in two minutes and are consumed before verification.
 const challenges=new Map();
 async function begin(req,session,name,label){
   const origin="https://"+req.headers.host,rpID=new URL(origin).hostname;
   const register=!!session;
   const snapshot=binding();
   const options=register?await web.generateRegistrationOptions({
     rpID,rpName:"Locker",userName:name,userID:new Uint8Array(sec.digest("Locker owner")),
     attestationType:"none",authenticatorSelection:{residentKey:"required",userVerification:"required"},
     excludeCredentials:list().map(({id})=>({id}))
   }):await web.generateAuthenticationOptions({rpID,userVerification:"required"});
   const ticket=sec.random();
   for(const [key,c] of challenges)if(c.until<Date.now())challenges.delete(key);
   if(challenges.size>=256)challenges.delete(challenges.keys().next().value);
   challenges.set(ticket,{session,snapshot,origin,rpID,label,challenge:options.challenge,until:Date.now()+120000});
   return {ticket,options};
 }
 async function finish(req,session,form,active){
   const ticket=form.get("ticket"),c=challenges.get(ticket);
   challenges.delete(ticket);
   if(!c||c.session!==session||c.until<Date.now()||c.snapshot!==binding()||c.origin!=="https://"+req.headers.host)return false;
   try{
     const response=JSON.parse(form.get("credential"));
     const args={response,expectedChallenge:c.challenge,expectedOrigin:c.origin,expectedRPID:c.rpID,requireUserVerification:true};
     if(session){
       const result=await web.verifyRegistrationResponse(args);
       if(!result.verified||!active()||binding()!==c.snapshot||list().length>=10)return false;
       const key=result.registrationInfo.credential;
       if(keys.some(k=>k.id===key.id))return false;
       save([...keys,{id:key.id,publicKey:Buffer.from(key.publicKey).toString("base64"),counter:key.counter,label:c.label,created:Date.now()}]);
     }else{
       const key=list().find(k=>k.id===response.id);
       if(!key)return false;
       const result=await web.verifyAuthenticationResponse({...args,credential:{...key,publicKey:new Uint8Array(Buffer.from(key.publicKey,"base64"))}});
       if(!result.verified||!list().includes(key)||binding()!==c.snapshot)return false;
       save(keys.map(k=>k===key?{...k,counter:result.authenticationInfo.newCounter}:k));
     }
     return true;
   }catch{return false}
 }
 return {list,begin,finish,remove};
}
module.exports={create};
