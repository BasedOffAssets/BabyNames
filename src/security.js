'use strict';
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const dir = process.env.DATA_DIR || '/data';
const factorPath = () => {
  const profiles = require('./profiles');
  return path.join(profiles.independent() ? profiles.directory() : dir, 'factor.json');
};
const key = () => {
  const secret = process.env.LOCKER_STORAGE_KEY;
  if (!/^[a-f0-9]{64}$/i.test(secret || '')) throw Error('Missing storage encryption key');
  return Buffer.from(secret,'hex');
};
function atomic(file,data) {
  fs.mkdirSync(path.dirname(file),{recursive:true,mode:0o700});
  const tmp = file+'.'+crypto.randomBytes(10).toString('hex');
  try {
    fs.writeFileSync(tmp,JSON.stringify(data),{flag:'wx',mode:0o600,flush:true});
    fs.renameSync(tmp,file);
  } finally {fs.rmSync(tmp,{force:true});}
}
function seal(data,purpose){
  const iv=crypto.randomBytes(12);
  const cipher=crypto.createCipheriv('aes-256-gcm',key(),iv);
  cipher.setAAD(Buffer.from(purpose));
  const body=Buffer.concat([cipher.update(JSON.stringify(data)),cipher.final()]);
  return {version:1,box:Buffer.concat([iv,cipher.getAuthTag(),body]).toString('base64')};
}
function unseal(record,purpose){
  const raw=Buffer.from(record.box,'base64');
  const cipher=crypto.createDecipheriv('aes-256-gcm',key(),raw.subarray(0,12));
  cipher.setAAD(Buffer.from(purpose));
  cipher.setAuthTag(raw.subarray(12,28));
  return JSON.parse(Buffer.concat([cipher.update(raw.subarray(28)),cipher.final()]).toString());
}
const digest = text=>crypto.createHash('sha256').update(text).digest();
const same=(a,b)=>crypto.timingSafeEqual(digest(a),digest(b));
const random=()=>crypto.randomBytes(32).toString('hex');
function base32(bytes){
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let n=0,bits=0,out='';
  for(const byte of bytes){
    n=(n<<8)|byte;bits+=8;
    while(bits>=5){bits-=5;out+=alphabet[(n>>>bits)&31];}
  }
  if(bits)out+=alphabet[(n<<(5-bits))&31];
  return out;
}
// RFC 6238. Store the highest accepted step to prevent code reuse.
function totp(secret,step){
  const counter=Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const mac=crypto.createHmac('sha1',secret).update(counter).digest();
  const value=mac.readUInt32BE(mac[19]&15)&0x7fffffff;
  return String(value%1000000).padStart(6,'0');
}
function validStep(secret,code,last=-1){
  const now=Math.floor(Date.now()/30000);
  for(const step of [now,now-1,now+1]){
    if(step>last && same(totp(secret,step),code))return step;
  }
  return -1;
}
function factor(){
  try{return unseal(JSON.parse(fs.readFileSync(factorPath(),'utf8')),'factor');}
  catch(e){if(e.code==='ENOENT')return null;throw e;}
}
function saveFactor(value){atomic(factorPath(),seal(value,'factor'));}
function enable(secret,code){
  if(factor())return null;
  const last=validStep(secret,code);
  if(last<0)return null;
  const codes=Array.from({length:8},()=>crypto.randomBytes(10).toString('hex'));
  saveFactor({secret:secret.toString('hex'),last,backups:codes.map(c=>digest(c).toString('hex'))});
  return codes;
}
function verify(code){
  const data=factor();
  if(!data)return true;
  const step=validStep(Buffer.from(data.secret,'hex'),code,data.last);
  if(step>=0)data.last=step;
  else {
    const i=data.backups.indexOf(digest(code).toString('hex'));
    if(i<0)return false;
    data.backups.splice(i,1);
  }
  saveFactor(data);
  return true;
}
function renew(){
  const data=factor();
  if(!data)throw Error("No authenticator");
  const codes=Array.from({length:8},()=>crypto.randomBytes(10).toString("hex"));
  saveFactor({...data,backups:codes.map(c=>digest(c).toString('hex'))});
  return codes;
}
function disable(){fs.unlinkSync(factorPath());}
module.exports={atomic,seal,unseal,same,random,digest,base32,totp,factor,enable,verify,disable,renew};
