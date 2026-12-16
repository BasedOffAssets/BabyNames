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
assets.set("/locker-reader-worker.js",["text/javascript",`self.oninstall=()=>self.skipWaiting();self.onactivate=e=>e.waitUntil(Promise.all([caches.delete("locker-reader-private3"),self.registration.unregister()]));`]);
module.exports=assets;
