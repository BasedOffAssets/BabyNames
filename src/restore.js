"use strict";
const path=require("node:path"),fs=require("node:fs"),sec=require("./security"),profiles=require("./profiles");
const types={display:["display-preferences.json",null,"Room and finish preferences"],looks:["looks.json","saved-looks","Saved looks"],collection:["studio-collection.json","studio-collection-v1","Favourites, folders and cards"]};
const at=name=>path.join(profiles.directory(),name);
const cache=new Map();
function contains(file,stamp,name){
 let meta=cache.get(file);
 if(!meta||meta.stamp!==stamp){
   const data=sec.unseal(JSON.parse(fs.readFileSync(file,"utf8")),"catalogue-checkpoint");
   meta={stamp,names:Object.keys(data)};
   if(cache.size>=256)cache.delete(cache.keys().next().value);
   cache.set(file,meta);
 }
 return meta.names.includes(name);
}
function points(){
 const rows=[];
 for(const kind of Object.keys(types)){
  const [name,,label]=types[kind];
  for(const slot of ["undo",0,1,2,3,4,5,6]){
   const file=at(slot==="undo"?"undo-"+kind+".json":"collection-day-"+slot+".json");
   if(!fs.existsSync(file))continue;
   const stamp=Math.floor(fs.statSync(file).mtimeMs);
   try{if(slot!=="undo"&&!contains(file,stamp,name))continue}catch{continue}
   const date=new Date(stamp).toISOString().slice(0,16).replace("T"," ")+" UTC";
   rows.push({id:kind+"-"+slot+"-"+stamp,kind,file,undo:slot==="undo",stamp,label:(slot==="undo"?"Undo · ":"")+date+" · "+label});
  }
 }
 return rows.sort((a,b)=>b.stamp-a.stamp);
}
function restore(id){
 const item=points().find(x=>x.id===id);
 if(!item)return false;
 const {kind,file,undo}=item;
 const [name,purpose]=types[kind],target=at(name);
 const read=f=>JSON.parse(fs.readFileSync(f,"utf8"));
 const snapshot=sec.unseal(read(file),undo?"undo-"+kind:"catalogue-checkpoint");
 if(!snapshot[name])return false;
 if(kind==="display"){
   const prefs=require("./operations").prefs;
   const current=prefs(),next=snapshot[name];
   if(undo&&next.reset===true){
     if(!current)return false;
     sec.atomic(at("undo-display.json"),sec.seal({[name]:current},"undo-display"));
     fs.rmSync(target,{force:true});return true;
   }
   if(![0,1,2].includes(next.room)||![0,1,2,3].includes(next.finish))return false;
   sec.atomic(at("undo-display.json"),sec.seal({[name]:current||{reset:true}},"undo-display"));
   return prefs(next);
 }
 const next=sec.unseal(snapshot[name],purpose);
 const current=fs.existsSync(target)?read(target):sec.seal(kind==="looks"?[]:{},purpose);
 const previous=sec.unseal(current,purpose);
 if(kind==="collection"){
   for(const key of new Set([...Object.keys(next),...Object.keys(previous)])){
     if(!/^\d{1,3}-\d{1,3}$/.test(key))throw Error("Invalid style");
     next[key]??={stars:[],folders:{},cards:[]};
     next[key].revision=Math.max(previous[key]?.revision||0,next[key].revision||0)+1;
     next[key].updated=Date.now();
   }
 }
 sec.atomic(at("undo-"+kind+".json"),sec.seal({[name]:current},"undo-"+kind));
 sec.atomic(target,sec.seal(next,purpose));
 return true;
}
module.exports={restore,points};
