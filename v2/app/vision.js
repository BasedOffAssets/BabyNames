// Only images the browser can read are sampled. No screenshot or crop is uploaded.
export function cropCanvas(image,box){
 const c=document.createElement("canvas");c.width=c.height=64;
 const g=c.getContext("2d",{willReadFrequently:true});
 const w=image.naturalWidth||image.width,h=image.naturalHeight||image.height;
 const [x,y,r,b]=box||[0,0,1,1];
 g.drawImage(image,w*x,h*y,w*(r-x),h*(b-y),0,0,64,64);
 return c
}
export function describe(image,box){
 const px=cropCanvas(image,box).getContext("2d").getImageData(0,0,64,64).data;
 const samples=Array.from({length:16},()=>[0,0,0,0]),hist=new Map();
 for(let i=0;i<4096;i++){
  const k=i*4;if(px[k+3]<80)continue;
  const q=samples[Math.floor(i/1024)*4+Math.floor(i%64/16)];
  let colour="#";
  for(let j=0;j<3;j++){q[j]+=px[k+j];colour+=((px[k+j]&224)+16).toString(16)}
  q[3]++;hist.set(colour,(hist.get(colour)||0)+1)
 }
 return {vec:samples.flatMap(a=>a.slice(0,3).map(n=>n/(a[3]||1))),colours:[...hist].sort((a,b)=>b[1]-a[1]).slice(0,6).map(([h])=>h)}
}
export function distance(a,b){
 return a.reduce((v,n,i)=>v+(n-b[i])**2,0)
}
export function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))}
export function bounds(image){
 const c=cropCanvas(image),p=c.getContext("2d").getImageData(0,0,64,64).data;
 let l=64,t=64,r=0,b=0;
 for(let i=0;i<4096;i++){
  const k=i*4;
  if(p[k+3]<60||Math.abs(p[k]-p[0])+Math.abs(p[k+1]-p[1])+Math.abs(p[k+2]-p[2])<70)continue;
  const x=i%64,y=Math.floor(i/64);
  l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
 }
 return l>=r||t>=b?[0,0,1,1]:[l,t,r+1,b+1].map(v=>v/64)
}
export function region(cat){
 return ({hat:[.12,0,.88,.24],glasses:[.16,.12,.84,.32],top:[.17,.3,.83,.61],footwear:[.15,.82,.85,1],bottom:[.24,.57,.76,.88]})[cat]||[0,0,1,1]
}
const cache=new Map();
export async function signature(url,cat){
 const key=cat+url;
 if(cache.has(key))return cache.get(key);
 const image=new Image();image.crossOrigin="anonymous";image.src=url;
 await image.decode();
 if(cache.size>=200)cache.delete(cache.keys().next().value);
 const value=describe(image,region(cat));cache.set(key,value);return value
}
export async function canvasPrint(url,cfg){
 const img=new Image();img.crossOrigin="anonymous";img.src=url;await img.decode();
 const canvas=document.createElement("canvas");canvas.width=1440;canvas.height=1800;
 const g=canvas.getContext("2d");
 const grad=g.createRadialGradient(720,820,50,720,820,1150);
 grad.addColorStop(0,cfg.color);grad.addColorStop(1,"#14141e");g.fillStyle=grad;g.fillRect(0,0,1440,1800);
 g.textAlign="center";g.font="bold 170px sans-serif";g.fillStyle="#ffffff50";g.fillText(cfg.title,720,310,1320);
 g.shadowColor="#0009";g.shadowBlur=42;g.shadowOffsetY=20;
 const h=cfg.scale*14,w=h*img.width/img.height;
 g.drawImage(img,cfg.x*14.4-w/2,cfg.y*18-h/2,w,h);
 g.shadowBlur=0;g.shadowOffsetY=0;g.fillStyle="white";g.font="bold 40px monospace";g.fillText("LKR   /   PERSONAL EDITION",720,1710);
 const a=document.createElement("a");a.href=canvas.toDataURL();a.download="Locker-look.png";a.click()
}
