"use strict";
const {PNG}=require("pngjs");
const assets=new Map();
for(const size of [192,512]){
 const icon=new PNG({width:size,height:size});
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=(y*size+x)*4,u=x/size+.14*(y/size-.5),v=y/size;
  const lit=u>.28&&u<.75&&v>.23&&v<.77&&(u<.43||v>.63||v<.35&&u>.59);
  icon.data.set(lit?[203,255,64,255]:[16,17,23,255],i)
 }
 assets.set("/locker-"+size+".png",["image/png",PNG.sync.write(icon)]);
}
assets.set("/locker.webmanifest",["application/manifest+json",JSON.stringify({name:"Locker • Avatar Studio",short_name:"Locker",id:"/",start_url:"/studio",scope:"/",display:"standalone",theme_color:"#101117",background_color:"#101117",icons:[192,512].map(n=>({src:"/locker-"+n+".png",sizes:n+"x"+n,type:"image/png"}))})]);
assets.set("/locker-reader-worker.js",["text/javascript",`
const version="locker-reader-v2";
self.addEventListener("install",e=>e.waitUntil(caches.open(version).then(c=>c.addAll(["/locker-reader","/locker-reader.js"]))));
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",e=>{
 const u=new URL(e.request.url);
 if(u.origin!==location.origin||e.request.method!=="GET")return;
 if(u.pathname==="/locker-reader.js")e.respondWith(caches.open(version).then(c=>c.match("/locker-reader.js")).then(x=>x||fetch(e.request)));
 if(e.request.mode==="navigate"&&["/","/studio"].includes(u.pathname))e.respondWith(fetch(e.request).catch(()=>caches.open(version).then(c=>c.match("/locker-reader"))));
});
`]);
assets.set("/locker-reader",["text/html; charset=utf-8",`<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Locker • Offline</title><style>body{background:#101117;color:white;font:16px system-ui;margin:6vw}h1,a,b{color:#cbff40}main{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(135px,1fr))}article{padding:18px 10px;border:1px solid #ffffff25;background:linear-gradient(145deg,#344152,#17191e);border-radius:14px;overflow-wrap:anywhere}small{display:block;margin-top:16px;color:#ccc}</style><a href="/studio">Reconnect ↗</a><h1>LOCKER / Offline</h1><p>Enable offline access in Packs → Lab on this device.</p><main></main><script src="/locker-reader.js"></script></html>`]);
assets.set("/locker-reader.js",["text/javascript",`
const list=JSON.parse(localStorage.getItem("locker.reader")||"null");
if(Array.isArray(list)){
 document.querySelector("p").textContent=list.length+" saved prints · Read only";
 for(const [number,name,info,star,key] of list){
  const item=document.createElement("article");
  if(key?.startsWith("locker.offline.thumb."))try{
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
