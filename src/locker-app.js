"use strict";
const {PNG}=require("pngjs");
const assets=new Map();
for(const size of [192,512]){
 const icon=new PNG({width:size,height:size});
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=(y*size+x)*4,u=x/size*64-5,v=y/size*64-10;
  const base=v>3&&v<40&&u>15-(v-3)*14/37&&(v<28?u<28-(v-3)*9/25:u<50-(v-28)*.75);
  const cut=v>3&&v<23&&u>32-(v-3)*.35&&(v<13?u<44-(v-3)*.4:u<53-(v-13)*.8);
  icon.data.set(base?[116,245,255,255]:cut?[245,252,255,255]:[7,14,28,255],i)
 }
 assets.set("/locker-"+size+".png",["image/png",PNG.sync.write(icon)]);
}
assets.set("/locker.webmanifest",["application/manifest+json",JSON.stringify({name:"Locker 3.0 • Avatar Studio",short_name:"Locker",id:"/",start_url:"/studio",scope:"/",display:"standalone",theme_color:"#070e1c",background_color:"#070e1c",icons:[192,512].map(n=>({src:"/locker-"+n+".png",sizes:n+"x"+n,type:"image/png"}))})]);
assets.set("/locker-reader-worker.js",["text/javascript",`
const version="locker-reader-private3";
self.addEventListener("install",e=>e.waitUntil(caches.open(version).then(c=>c.addAll(["/locker-reader","/locker-reader.js"]))));
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",e=>{
 const u=new URL(e.request.url);
 if(u.origin!==location.origin||e.request.method!=="GET")return;
 if(u.pathname==="/locker-reader.js")e.respondWith(caches.open(version).then(c=>c.match("/locker-reader.js")).then(x=>x||fetch(e.request)));
 if(e.request.mode==="navigate"&&["/","/studio"].includes(u.pathname))e.respondWith(fetch(e.request).catch(()=>caches.open(version).then(c=>c.match("/locker-reader"))));
});
`]);
assets.set("/locker-reader",["text/html; charset=utf-8",`<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Locker • Offline</title><style>body{background:#070e1c;color:white;font:16px system-ui;margin:6vw}h1,a,b{color:#74f5ff}main{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(135px,1fr))}article{padding:18px 10px;border:1px solid #ffffff25;background:linear-gradient(145deg,#203963,#0e1a31);border-radius:14px;overflow-wrap:anywhere}small{display:block;margin-top:16px;color:#ccc}</style><a href="/studio">Reconnect ↗</a><h1>Locker · Offline binder</h1><p>Enable offline access in Packs → Lab on this device.</p><main></main><script src="/locker-reader.js"></script></html>`]);
assets.set("/locker-reader.js",["text/javascript",`
if("BroadcastChannel" in window)new BroadcastChannel("locker-privacy").onmessage=()=>location.reload();
const owner=localStorage.getItem("locker.offline.owner"); const list=owner && JSON.parse(localStorage.getItem("locker.reader."+owner)||"null");
if(Array.isArray(list)){
 document.querySelector("p").textContent=list.length+" saved prints · Read only";
 for(const [number,name,info,star,key] of list){
  const item=document.createElement("article");
  if(key?.startsWith("locker.offline.thumb."+owner+"."))try{
   const jpeg=localStorage.getItem(key);
   if(jpeg){
    const el=document.createElement("canvas");el.width=68;el.height=90;el.style.cssText="float:left;margin-right:14px;border-radius:8px";item.style.display="flow-root";item.append(el);
    const data=Uint8Array.from(atob(jpeg),c=>c.charCodeAt(0));
    createImageBitmap(new Blob([data],{type:"image/jpeg"})).then(img=>{el.getContext("2d").drawImage(img,0,0);img.close()}).catch(()=>el.remove())
   }
  }catch{}
  for(const [tag,text] of [["b",number+(star?" ♥":"")],["div",name],["small",info]]){
   const el=document.createElement(tag);el.textContent=text;item.append(el)
  }
  document.querySelector("main").append(item);
 }
}
`]);
module.exports=assets;
