"use strict";
const {decode,palettes}=require("../studio/atelier");
const DAY=86400000;
const monday=d=>d-(d+3)%7;
function seasonal(day){
 const month=new Date(day*DAY).getUTCMonth()+1;
 return month===12?6:month===10?7:month>=6&&month<=8?8:-1;
}
function random(seed){
 let x=seed>>>0;
 return n=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return Math.floor(x/4294967296*n)};
}
function stats(d){
 const scores=new Map();
 for(const row of d.atelier?.live||[])scores.set(row.code,{worn:0,likes:0,less:0});
 for(const p of Object.values(d.profiles||{})){
  for(const key of new Set([p.scene,p.frame]))if(scores.has(key))scores.get(key).worn++;
 }
 for(const votes of Object.values(d.artVotes||{})){
  for(const [code,value] of Object.entries(votes)){
   if(scores.has(code))scores.get(code)[value===1?"likes":"less"]++;
  }
 }
 return scores;
}
// Shrink sparse feedback toward neutral. Count each account once per set.
function model(d){
 const weights={f:{},m:{},p:{}};
 for(const [code,s] of stats(d)){
  const art=decode(code);
  const score=(2*s.worn+s.likes-s.less)/(5+s.worn+s.likes+s.less);
  for(const k of Object.keys(weights)){
   const bin=weights[k][art[k]]||={sum:0,count:0};
   bin.sum+=score;bin.count++;
  }
 }
 return a=>["f","m","p"].reduce((n,k)=>{
  const b=weights[k][a[k]];
  return n+(b?b.sum/(1+b.count):0);
 },0);
}
function contrast(a,b){
 const lum=x=>x.slice(1).match(/../g).reduce((n,c,i)=>{
  const t=parseInt(c,16)/255;
  return n+[.2126,.7152,.0722][i]*(t<=.04045?t/12.92:((t+.055)/1.055)**2.4);
 },0);
 return (lum(a)+.05)/(lum(b)+.05);
}
function candidate(a,day,fit){
 const roll=random(day*123457+ ++a.serial*7919),season=seasonal(day);
 const existing=[...a.live,...a.queue,...a.retired];
 const used=new Set(existing.map(x=>x.code.slice(0,5)));
 const recent=[...a.live.slice(0,18),...a.queue.slice(-20)].map(x=>decode(x.code));
 const options=[];
 for(let i=0;i<180&&options.length<20;i++){
  const f=season>=0&&roll(4)===0?season:roll(6);
  const p=roll(3)===0?f:roll(palettes.length),v=roll(8),m=roll(3)?f:roll(6);
  const code="A"+f+p.toString(36)+v+m+roll(36**4).toString(36).padStart(4,"0");
  const art=decode(code);
  if(used.has(code.slice(0,5))||recent.some(x=>x.f===f&&x.p===p))continue;
  if(contrast(art.light,art.dark)<4.5||contrast(art.accent,art.dark)<3)continue;
  const novelty=1/(1+recent.filter(x=>x.f===f).length);
  const score=novelty+(f===season ? .52 : 0)+(f===m ? .18 : 0)+roll(100)/200;
  options.push({code,score,rank:score+fit(art)});
 }
 if(!options.length)throw Error("No distinct set available");
 // Keep a portion of the collection exploratory.
 return options.sort((x,y)=>y.rank-x.rank)[a.serial%4?0:roll(options.length)];
}
function add(a,day,fit){
 for(let attempt=0;attempt<8;attempt++){
  const {code,score}=candidate(a,day,fit);
  if(!require("./portrait").validateSet(code))continue;
  a.queue.push({code,day,score});
  return;
 }
 throw Error("Art failed render checks");
}
function release(a,day,fit){
 const order=x=>x.score+fit(decode(x.code))+(x.approved?10:0);
 const pool=a.queue.slice().sort((x,y)=>order(y)-order(x));
 const chosen=[];
 while(chosen.length<3&&pool.length){
  const i=pool.findIndex(x=>x.approved||chosen.every(y=>y.code[1]!==x.code[1]&&y.code[2]!==x.code[2]));
  chosen.push(pool.splice(Math.max(0,i),1)[0]);
 }
 a.live.unshift(...chosen.map(({code})=>({code,day})));
 a.queue=pool.filter(x=>x.approved||x.day===day);
 a.week=monday(day);
}
// Catch up after downtime, retaining only the current week's unpublished pool.
function advance(d,now){
 const today=Math.floor(now/DAY);
 if(d.atelier?.day>=today)return d;
 const fresh=!d.atelier;
 const a=structuredClone(d.atelier||{serial:0,queue:[],live:[],retired:[],day:today-1});
 const fit=model(d);
 for(let day=Math.max(a.day+1,today-7);day<=today;day++){
  for(let j=0;j<10;j++)add(a,day,fit);
  if(fresh||monday(day)>a.week)release(a,day,fit);
  a.day=day;
 }
 return {...d,atelier:a};
}
function allowed(d,id,key,code){
 return d.atelier?.live.some(x=>x.code===code)||d.profiles?.[id]?.[key]===code;
}
function handle({d,id,get,commit,ok,bad,deny,slow,limit}){
 const cmd=get("cmd"),code=get("code"),owner=id==="main";
 if(cmd&&!limit(id,"atelier",40,60000))return slow();
 const a=structuredClone(d.atelier);
 const live=a.live.find(x=>x.code===code);
 if(cmd==="vote"){
  const vote=get("vote");
  if(!live||!["1","0","-1"].includes(vote))return bad();
  const mine={...d.artVotes?.[id]};
  if(vote==="0")delete mine[code];else mine[code]=Number(vote);
  d={...d,artVotes:{...d.artVotes,[id]:mine}};
  commit(d);
 }else if(cmd){
  if(!owner)return deny();
  const draft=a.queue.find(x=>x.code===code);
  if(cmd==="approve"&&draft){
   if(!draft.approved&&a.queue.filter(x=>x.approved).length>=3)return deny(409,"Three sets are already reserved for Monday.");
   draft.approved=!draft.approved;
  }else if(cmd==="regenerate"&&draft){
   add(a,a.day,model(d));
   a.queue=a.queue.filter(x=>x!==draft);
  }else if(cmd==="retire"&&live){
   a.live=a.live.filter(x=>x!==live);a.retired.unshift(live);
  }else if(cmd==="restore"&&a.retired.some(x=>x.code===code)){
   a.live.push(a.retired.find(x=>x.code===code));
   a.retired=a.retired.filter(x=>x.code!==code);
  }else return bad();
  d={...d,atelier:a};commit(d);
 }
 const counts=owner?stats(d):null;
 const fit=owner?model(d):null;
 return ok({next:(a.week+7)*DAY,live:a.live.map(x=>({...x,vote:d.artVotes?.[id]?.[x.code]||0,...counts?.get(x.code)})),
  ...(owner?{queue:a.queue.map(x=>({...x,score:Math.round(100*(x.score+fit(decode(x.code))))})).sort((x,y)=>Number(!!y.approved)-Number(!!x.approved)||y.score-x.score),retired:a.retired}:{})});
}
module.exports={advance,allowed,handle,model,contrast};
