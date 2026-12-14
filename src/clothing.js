'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {PNG}=require('pngjs');
const secure=require('./security');
const {garmentRefs}=require('./outfits');
const file=path.join(process.env.DATA_DIR||'/data','clothing.json');
const purpose='locker-clothing-v1';
const keys=Object.keys(garmentRefs);
const tag=(k,n)=>k+':'+n;
const valid=(k,n)=>keys.includes(k)&&Number.isSafeInteger(n)&&n>0&&n<=2147483647;
const day=()=>new Date().toISOString().slice(0,10);
function read(){
  try{return secure.unseal(JSON.parse(fs.readFileSync(file,'utf8')),purpose);}
  catch(e){if(e.code!=='ENOENT')throw e;return {};}
}
function write(rows){secure.atomic(file,secure.seal(rows,purpose));}
function include(rows,key,id,source,date=day()){
  if(!valid(key,id))return;
  const t=tag(key,id);
  const row=rows[t] ||= {key,id,first:date,sources:[]};
  if(!row.sources.includes(source))row.sources.push(source);
  if(date<row.first)row.first=date;
  return row;
}
function collect(state,store,entries=[]){
  const rows=read(),prior=JSON.stringify(rows);
  for(const k of keys)for(const n of Object.keys(garmentRefs[k])){
    const r=include(rows,k,+n,'Starter catalogue');
    r.preview ||= r.first;
    r.starter=true;
  }
  for(const r of state.rows)if(valid(r.key,r.id)){
    const row=include(rows,r.key,r.id,r.source,r.added||day());
    if(r.source==='Archive'&&state.history?.[tag(r.key,r.id)]?.archive)row.archive=state.history[tag(r.key,r.id)].archive;
  }
  const pick=(values,source)=>{for(const k of keys)include(rows,k,values?.[k],source);};
  for(const look of store.looks())if(!look.key||look.key.endsWith('-5'))pick(look.option_ids,'Saved look');
  for(const e of entries)if(e.style?.endsWith('-5'))pick(e.values,'Backup');
  const seen=store.seen();
  for(const k of keys)for(const n of seen[k]||[]){
    const row=include(rows,k,n,'Worn history');
    if(row)row.worn=true;
  }
  if(JSON.stringify(rows)!==prior)write(rows);
  return rows;
}
function confirm(changes,after){
  const matches=keys.filter(k=>valid(k,changes[k])&&after[k]===changes[k]);
  if(!matches.length||after.outfit>=0||changes.outfit>=0||after.clothing_type!=null&&after.clothing_type!==1)return;
  const rows=read();
  for(const k of matches){
    const row=include(rows,k,changes[k],'Save readback');
    row.saved=day();row.worn=true;
  }
  write(rows);
}
// Fixed sample. No account fields, arbitrary URLs or caller-supplied query strings.
function url(key,id){
  if(!valid(key,id))throw Error('Unknown garment');
  const params=new URLSearchParams({scale:1,gender:1,style:5,rotation:0,clothing_type:1,beard:-1,beard_tone:1579802,body:0,breast:0,brow:1557,brow_tone:3615014,cheek_details:-1,ear:1428,eye:1615,eyelash:-1,eye_details:1348,eye_size:1,eye_spacing:0,face_lines:-1,face_proportion:7,glasses:-1,hair:1323,hair_tone:12688481,hat:-1,is_tucked:0,jaw:1398,mouth:2337,nose:1455,pupil:2152,pupil_tone:4611439,skin_tone:16691590,version:0,top:61,bottom:134,sock:295,footwear:468,top_tone1:15655132,bottom_tone1:6447975,footwear_tone1:16448250,sock_tone1:15986923,[key]:id});
  return 'https://preview.bitmoji.com/avatar-builder-v3/preview/body?'+params;
}
function fingerprint(buf){
  if(buf.length<33||buf.length>2500000||buf.readUInt32BE(16)>1400||buf.readUInt32BE(20)>1400||buf[28]!==0)throw Error('Unexpected image');
  const {width,height,data}=PNG.sync.read(buf);
  if(width<80||height<100)throw Error('Small image');
  let visible=0;
  for(let i=0;i<data.length;i+=4){
    if(data[i+3]>16)visible++;
    else data.fill(0,i,i+4);
  }
  if(visible<width*height*.025||visible>width*height*.98)throw Error('No transparent avatar');
  return crypto.createHash('sha256').update(width+'x'+height+':').update(data).digest('hex');
}
async function check(key,id){
  const res=await fetch(url(key,id),{signal:AbortSignal.timeout(10000),redirect:'error',credentials:'omit'});
  if(!res.ok||!/^image\/png\b/i.test(res.headers.get('content-type')||''))throw Error('Preview HTTP '+res.status);
  const parts=[];let size=0;
  for await(const part of res.body){
    size+=part.length;
    if(size>2500000)throw Error('Oversize');
    parts.push(part);
  }
  return fingerprint(Buffer.concat(parts));
}
function record(key,id,hash,reason){
  const rows=read(),r=rows[tag(key,id)];
  if(!r)return;
  r.checked=Date.now();
  if(hash){
    r.preview ||= day();r.hash=hash;
    delete r.error;delete r.retry;
  }else{
    r.error=reason;r.retry=Date.now()+6*3600000;
  }
  write(rows);
}
function display(rows){
  const seen=new Map(),result={};
  for(const r of Object.values(rows).sort((a,b)=>Number(!!b.starter)-Number(!!a.starter))){
    const {hash,retry,checked,...info}=r;
    if(hash){
      const t=r.key+':'+hash;
      if(seen.has(t))info.similar=seen.get(t);
      else seen.set(t,r.id);
    }
    result[tag(r.key,r.id)]=info;
  }
  return result;
}
let running=false,nextCheck=0;
async function tick(scanner,store,archive,manual=false){
  if(running)return;
  running=true;
  try{
    const state=scanner.load();
    if(state.paused&&!manual)return;
    const rows=collect(state,store,archive.report().entries);
    if(Date.now()<nextCheck)return;
    const queue=Object.values(rows).filter(r=>!r.hash&&(!r.retry||r.retry<=Date.now()))
      .sort((a,b)=>Number(!!a.starter)-Number(!!b.starter)||Number(!!a.error)-Number(!!b.error));
    let checked=0,passed=0,issue;
    for(const r of queue.slice(0,6)){
      if(!manual&&scanner.load().paused)break;
      checked++;nextCheck=Date.now()+5000;
      try{record(r.key,r.id,await check(r.key,r.id));passed++;}
      catch(e){
        const status=/^Preview HTTP (\d+)$/.exec(e.message)?.[1];
        issue=status?'HTTP '+status:'Image unavailable';
        record(r.key,r.id,null,issue);
        if(!status||![400,404,422].includes(+status)){nextCheck=Date.now()+15*60000;break;}
      }
      if(r!==queue.at(-1))await new Promise(resolve=>setTimeout(resolve,1100));
    }
    if(checked)console.log('Clothing preview checks: '+passed+'/'+checked+(issue?' · '+issue:''));
  }finally{running=false;}
}
function schedule(server,scanner,store,archive){
  const run=()=>tick(scanner,store,archive).catch(()=>console.error('Clothing checks unavailable'));
  const first=setTimeout(run,12000),timer=setInterval(run,120000);
  first.unref();timer.unref();
  server.once('close',()=>{clearTimeout(first);clearInterval(timer);});
  return run;
}
module.exports={keys,valid,read,collect,display,confirm,url,fingerprint,record,tick,schedule};
