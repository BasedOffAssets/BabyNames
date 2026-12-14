// Avatar rendering stays on the same path as the existing wardrobe.
// The active fit, account data and render URLs are never saved to the binder.
export function avatarPrints({current,looks,catalog,locks,src,change,photo,colors,apply,notes}){
 const available=ids=>ids.every(([key,id])=>catalog[key]?.includes(id));
 const choices=([key,id])=>colors(key,id).slice(0,8);
 function fit(ids,color=-1,review=false){
   if(!available(ids))return null;
   let v=current;
   for(const [key,id] of ids){
     if(review&&locks.includes(key))return null;
     const draft=change(v,key,id,review?locks:[]);
     if(draft[key]!==id)return null;
     v=draft;
   }
   if(color>=0)v={...v,...choices(ids[0])[color]?.values};
   if(review&&locks.some(k=>v[k]!==current[k]))return null;
   return v;
 }
 return {
   looks:[current,...looks.map(l=>l.v)],notes,
   variants:pair=>choices(pair).map(c=>"#"+(c.primary&0xffffff).toString(16).padStart(6,"0")),
   image(ids,r=0,color=-1){const v=fit(ids,color);return v?src(v,r):""},
   canWear:(ids,color=-1)=>!!fit(ids,color,true),
   wear(ids,color=-1){const v=fit(ids,color,true);if(v)apply(v,...ids[0])},
   async exportPrint(ids,r,color,set,serial,rarity,format){
     const v=fit(ids,color);
     if(!v)throw Error("Unavailable");
     const blob=await photo(v,r);
     const img=new Image(),url=URL.createObjectURL(blob);
     try{img.src=url;await img.decode()}finally{URL.revokeObjectURL(url)}
     const canvas=document.createElement("canvas");canvas.width=1500;canvas.height=2100;
     const c=canvas.getContext("2d");
     const [name,code,light,dark]=set;
     const g=c.createRadialGradient(750,940,60,750,980,1200);
     g.addColorStop(0,dark);g.addColorStop(1,"#0c0d18");
     c.fillStyle=light;c.fillRect(0,0,1500,2100);c.fillStyle=g;c.fillRect(24,24,1452,2052);
     c.save();c.beginPath();c.rect(24,24,1452,2052);c.clip();
     c.strokeStyle="#ffffff38";c.lineWidth=4;
     for(let n=0;n<18;n++){c.beginPath();c.ellipse(750,950,430+46*n,225+29*n,-.45,0,Math.PI*2);c.stroke()}
     c.textAlign="center";c.fillStyle=light;c.font="bold 48px monospace";c.fillText("LKR®   /   "+code.toUpperCase()+"    •    "+serial,750,135);
     c.font="340px Anton, Impact, sans-serif";c.fillText(name.toUpperCase(),750,530,1310);
     const k=Math.min(1340/img.width,1380/img.height);
     c.shadowColor="#0008";c.shadowBlur=50;c.shadowOffsetY=30;c.drawImage(img,750-img.width*k/2,1740-img.height*k,img.width*k,img.height*k);
     c.restore();c.textAlign="center";c.fillStyle="#fff";c.font="92px Anton, Impact, sans-serif";c.fillText(rarity.toUpperCase(),750,1875,1350);
     c.font="bold 43px monospace";c.fillStyle=light;c.fillText(format.toUpperCase()+"  /  "+ids.map(([k,n])=>k.toUpperCase()+" "+n).join(" + "),750,1995,1320);
     const png=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
     if(!png)throw Error("PNG");
     const a=document.createElement("a");a.download="Locker-"+serial+".png";a.href=URL.createObjectURL(png);document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
   }
 };
}
