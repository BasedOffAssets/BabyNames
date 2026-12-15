// Avatar rendering stays on the same path as the existing wardrobe.
// The active fit, account data and render URLs are never saved to the binder.
export function avatarPrints({current,looks,catalog,locks,src,change,photo,colors,apply,notes}){
 const available=ids=>ids.every(([key,id])=>catalog[key]?.includes(id));
 const choices=([key,id])=>colors(key,id);
 function fit(ids,color=-1,review=false){
   if(!available(ids))return null;
   let v=current;
   for(const [key,id] of ids){
     if(review&&locks.includes(key))return null;
     const draft=change(v,key,id,review?locks:[]);
     if(draft[key]!==id)return null;
     v=draft;
   }
   if(color>=0){
     const values=choices(ids[0])[color]?.values;
     if(!values)return null;
     if(review&&Object.keys(values).some(k=>locks.includes(k)&&current[k]!==values[k]))return null;
     v={...v,...values};
   }
   if(review&&locks.some(k=>v[k]!==current[k]))return null;
   return v;
 }
 return {
   names:looks.map(l=>l.name),look:i=>src(i?looks[i-1].v:current,0),
   async sample(i){
     const blob=await photo(i?looks[i-1].v:current,0);
     const img=await createImageBitmap(blob);
     const canvas=document.createElement("canvas");canvas.width=80;canvas.height=120;
     const c=canvas.getContext("2d");c.drawImage(img,0,0,80,120);img.close();
     const pixels=c.getImageData(0,36,80,84).data,counts=new Map();
     for(let k=0;k<pixels.length;k+=4){
       if(pixels[k+3]<210)continue;
       const hex="#"+[0,1,2].map(j=>((pixels[k+j]&224)+16).toString(16)).join("");
       counts.set(hex,(counts.get(hex)||0)+1);
     }
     return [...counts].sort((a,b)=>b[1]-a[1]).slice(0,6).map(([hex])=>hex);
   },
   looks:[current,...looks.map(l=>l.v)],notes,
   variantId:(pair,i)=>choices(pair)[i]?.values[pair[0]],
   variants:pair=>choices(pair).map(c=>"#"+(c.primary&0xffffff).toString(16).padStart(6,"0")),
   image(ids,r=0,color=-1){const v=fit(ids,color);return v?src(v,r):""},
   canWear:(ids,color=-1)=>!!fit(ids,color,true),
   wear(ids,color=-1){const v=fit(ids,color,true);if(v)apply(v,ids[0][0],v[ids[0][0]])},
   async exportPrint(ids,r,color,set,serial,rarity,format,seal){
     const v=fit(ids,color);
     if(!v)throw Error("Unavailable");
     const blob=await photo(v,r);
     const img=new Image(),url=URL.createObjectURL(blob);
     try{img.src=url;await img.decode()}finally{URL.revokeObjectURL(url)}
     const canvas=document.createElement("canvas");const scale=seal?2:1;canvas.width=1500*scale;canvas.height=2100*scale;
     const c=canvas.getContext("2d");c.scale(scale,scale);
     const [name,code,light,dark]=set;
     const g=c.createRadialGradient(750,940,60,750,980,1200);
     g.addColorStop(0,seal?.design===1?"#933c58":seal?.design===2?"#13569b":dark);g.addColorStop(1,"#0c0d18");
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
     if(seal){
       const rim=c.createLinearGradient(0,0,1500,2100);
       const stops=seal.frame===10?["#ff95c5","#ffe292","#84ffda","#71beff","#d699ff"]:seal.frame===8?["#8fffd2","#daaaff","#ffffcb","#95efff"]:[seal.ink,"#ffffff","#383d4b",seal.ink,"#ffffff",seal.ink];
       stops.forEach((col,n)=>rim.addColorStop(n/(stops.length-1),col));
       c.strokeStyle=rim;c.lineWidth=38;c.strokeRect(19,19,1462,2062);
       c.fillStyle="#101117";c.fillRect(38,38,1424,205);c.fillRect(38,1765,1424,296);
       c.fillStyle=seal.ink;c.font="bold 58px monospace";c.fillText(seal.title,750,120,1310);
       c.font="bold 38px monospace";c.fillText(seal.metal+" "+seal.grade+"/10 / "+seal.code+" / "+serial,750,195,1320);
       c.font="italic 96px Georgia";c.fillText(seal.sign,750,1895,1300);
       c.font="bold 44px monospace";c.fillText("LOCKER   /   "+rarity+"   /   "+format,750,1995,1290);
     }
     const png=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
     if(!png)throw Error("PNG");
     const a=document.createElement("a");a.download="Locker-"+serial+".png";a.href=URL.createObjectURL(png);document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
   }
 };
}
