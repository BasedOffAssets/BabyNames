// Offline fixture: no requests, account data or production storage.
const fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {create,sample}=require("../src/tester");
const {PNG}=require("pngjs");
function image(tint){
 const png=new PNG({width:100,height:120});
 for(let i=2000;i<6000;i++){
   png.data[i*4+3]=255;png.data[i*4]=i<2350?tint:100;
 }
 return sample(PNG.sync.write(png));
}
const plain=image(0),item=image(130),fallback=image(255);
(async()=>{
 for(const n of [4900,100000]){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),"locker-bench-"));
  let checks=0;
  try{
   const ids=Array.from({length:n},(_,i)=>9000000+i);
   fs.writeFileSync(path.join(root,"item-finds.json"),JSON.stringify({"1-5":{hat:ids}}));
   const tester=create(root,async address=>{
    checks++;
    const id=new URL(address).searchParams.get("hat");
    return id==="2147483647"?fallback:id>=12000000&&id<12000100?item:plain;
   },0);
   const start=performance.now();
   tester.health("1-5");
   const warm=performance.now(),times=[];
   for(let i=0;i<30;i++){
    const before=performance.now();
    const result=await tester.check(new URLSearchParams({style:"1-5",key:"hat",id:12000000+i}),()=>true);
    if(result.status!=="found"){console.log(n,result.error);break}
    times.push(performance.now()-before);
   }
   times.sort((a,b)=>a-b);
   console.log({n,initialiseMs:Math.round(warm-start),saved:times.length,checks,medianMs:times[15],p95Ms:times[28]});
   tester.close?.();
  }finally{fs.rmSync(root,{recursive:true,force:true})}
 }
})();
