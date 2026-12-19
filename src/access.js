"use strict";
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const qr = require("qrcode-generator");
const sec = require("./security");
const profiles = require("./profiles");
const archive = require("./archive");
const derive = require("node:util").promisify(crypto.scrypt);
const digest = value => sec.digest(value).toString("hex");
const root = process.env.DATA_DIR || "/data";
const hash = async (password,salt) =>
  (await derive(password,salt,32,{N:32768,r:8,p:3,maxmem:67108864})).toString("hex");
async function credential(value) {
  const salt=sec.random();
  return {salt,hash:await hash(value,salt)};
}
const valid = (value,repeat) => typeof value==="string" && value.length<=256 && Array.from(value.trim()).length>=15 && value===repeat;
const key = () => "LKR-"+crypto.randomBytes(24).toString("hex");
function qrCode(secret,name) {
  const code=qr(0,"M");
  code.addData("otpauth://totp/Locker:"+encodeURIComponent(name)+"?secret="+sec.base32(secret)+"&issuer=Locker&digits=6&period=30");
  code.make();
  return '<div class="qr" aria-label="Authenticator setup QR code">'+code.createSvgTag(5,20)+'</div>';
}
function read(file,purpose,empty) {
  try {return sec.unseal(JSON.parse(fs.readFileSync(path.join(root,file),"utf8")),purpose);}
  catch(e){if(e.code==="ENOENT")return empty;throw e;}
}
const write=(file,purpose,data)=>sec.atomic(path.join(root,file),sec.seal(data,purpose));
const epoch=()=>read("enrol-version.json","enrol-version","");
const revoke=()=>write("enrol-version.json","enrol-version",sec.random());
const expire=name=>name+"=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0";
function browser(req,id) {
  const tag="__Host-lkr-"+digest(id).slice(0,16);
  const raw=(req.headers.cookie||"").split(/;\s*/).find(v=>v.startsWith(tag+"="));
  let known=false;
  if(raw)try{
    const record=sec.unseal({box:Buffer.from(raw.slice(tag.length+1),"base64url").toString("base64")},"browser:"+id);
    known=record.until>Date.now();
  }catch{}
  const proof=sec.seal({until:Date.now()+90*86400000},"browser:"+id);
  return {known,cookie:tag+"="+Buffer.from(proof.box,"base64").toString("base64url")+"; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=7776000"};
}
function create(accounts,sitePassword) {
  const master="main-access.json";
  const binding=digest(sitePassword);
  let main=read(master,"main-access",{});
  if(main.binding!==binding) main={binding};
  const get=id=>id==="main"?main:accounts.get(id)?.login;
  function save(id,data) {
    if(id==="main"){
      write(master,"main-access",data);
      main=data;
    }else accounts.setLogin(id,data);
  }
  function issueKey(id) {
    const value=key();
    save(id,{...get(id),recovery:digest(value)});
    return value;
  }
  const find=value=>value && ["main",...accounts.all().filter(r=>r.login).map(r=>r.id)]
    .find(id=>sec.same(get(id)?.recovery||"",digest(value.trim())));
  async function verify(id,password) {
    const record=get(id);
    // Use the same password work for the initial owner, members and unknown names.
    const result=await hash(password,record?.salt||"unknown");
    if(id==="main" && !record.hash)return record===get(id) && sec.same(password,sitePassword);
    return !!record?.hash && record===get(id) && sec.same(result,record.hash);
  }
  function replace(id,login) {
    const value=key();
    save(id,{...login,...(id==="main"?{binding}:{}),recovery:digest(value)});
    return value;
  }
  // Bound memory use, including requests for names that don't exist.
  const shared=new Map();
  // Keep known-account limits independent of traffic for arbitrary names.
  const unknown=new Map();
  function loginScope(row,name) {
    return row ? "login:"+row.id : "unknown-login:"+digest(name);
  }
  const pool=scope=>scope.startsWith("unknown-login:")?unknown:shared;
  function limited(scope,limit=10) {
    const now=Date.now(), k=digest(scope), buckets=pool(scope);
    let b=buckets.get(k);
    if(!b || b.until<=now){
      if(buckets.size>=4096)buckets.delete(buckets.keys().next().value);
      b={until:now+600000,n:0};buckets.set(k,b);
    }
    return ++b.n>limit;
  }
  const clear=scope=>pool(scope).delete(digest(scope));
  const audit=(id,event)=>profiles.run(id,()=>archive.audit(event),id!=="main");
  return {loginScope,verify,issueKey,find,get,replace,limited,clear,audit};
}
module.exports={create,credential,valid,key,qrCode,epoch,revoke,expire,browser};

