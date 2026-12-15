export function cue(name,ms,sound,buzz,tone,url){
 if(typeof window==="undefined")return;
 if(buzz)navigator.vibrate?.(name==="develop"?28:10);
 if(sound)try{
  const AC=window.AudioContext;if(AC){
   const ctx=new AC(),at=ctx.currentTime;
   const base=[392,523,660][tone]||392;
   for(const [i,f] of [base,base*1.5].entries()){
    const o=ctx.createOscillator(),g=ctx.createGain();
    o.frequency.value=f;const t=at+i*.07;g.gain.setValueAtTime(.035,t);g.gain.exponentialRampToValueAtTime(.0001,t+.24);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+.25)
   }
   setTimeout(()=>ctx.close().catch(()=>{}),600)
  }
 }catch{}
 if(!ms||matchMedia("(prefers-reduced-motion:reduce)").matches)return;
 const focus=document.activeElement;
 const start=focus?.getBoundingClientRect();
 const target=document.querySelector(".mast nav [aria-current=page]")?.getBoundingClientRect();
 const icon=document.createElement("div");icon.className="lx-cue "+name;
 const root=document.querySelector("dialog[open]")||document.body;
 if(name==="shutter"){
   icon.innerHTML="<i></i><i></i>";
 }else if(name==="develop"||name==="archive"){
   const img=new Image();img.src=url;icon.append(img,document.createTextNode(name==="develop"?"LKR   /   SAVED":"LKR   /   RECOVERY"));
 }else{
   icon.textContent="♥";icon.style.left=(start?.width?start.x+start.width/2:innerWidth/2)+"px";icon.style.top=(start?.width?start.y:innerHeight/2)+"px";
 }
 root.append(icon);
 const end=document.querySelector(".fav-link")?.getBoundingClientRect()||target;
 if(name==="heart")icon.animate([{transform:"scale(.3)"},{transform:"translateY(-36px) scale(1.7)",offset:.3},{transform:"translate("+((end?.x||innerWidth*.85)-parseFloat(icon.style.left))+"px,"+((end?.y||60)-parseFloat(icon.style.top))+"px) scale(.45)",opacity:0}],{duration:ms*1.4,easing:"ease-out",fill:"both"});
 else icon.style.setProperty("--cue",ms*(name==="shutter"?.68:2.3)+"ms");
 setTimeout(()=>icon.remove(),ms*2.5+80)
}
