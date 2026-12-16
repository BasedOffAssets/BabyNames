// Original mono Foley. Short irregular impulses simulate the foil seal separating.
export function sample(kind,rate,rank=0,random=Math.random){
 const duration={grip:.31,tear:.97,snap:.28,slide:.42,draw:.32,turn:.26,tick:.09}[kind]||.2;
 const rare=kind==="draw"&&rank>=2;
 const a=new Float32Array(Math.ceil(rate*(rare?1.65:duration)));
 const jitter=.94+.12*random();
 function brush(at,length,level,cut,body){
   const start=Math.round(at*rate),n=Math.floor(length*rate);
   let lo=0,slow=0;
   for(let j=0;j<n&&start+j<a.length;j++){
     const u=j/n;
     lo+=cut*(random()*2-1-lo);
     slow+=body*(lo-slow);
     a[start+j]+=(lo-slow)*level*Math.min(1,u*18)*Math.pow(1-u,1.7);
   }
 }
 function ring(at,hz,level,decay){
   const start=Math.floor(at*rate),omega=2*Math.PI*hz/rate;
   for(let i=start;i<a.length;i++){
     const t=(i-start)/rate;
     a[i]+=level*Math.sin((i-start)*omega)*Math.min(1,t*380)*Math.exp(-decay*t);
   }
 }
 if(kind==="tear"){
   brush(0,.96,.22,.67,.1);
   for(let t=.005;t<.93;t+=.005+.019*random()){
     const tension=.42+.58*Math.sin(Math.PI*t);
     brush(t,.01+.034*random(),(.14+random()*.4)*tension,.55+.41*random(),.18);
     if(random()<.22)ring(t,(550+t*770)*jitter,.042,92);
   }
 }else if(kind==="grip"||kind==="snap"){
   const snap=kind==="snap";
   for(let i=0;i<12;i++)brush(.13*random(),.025+.075*random(),snap?.22:.11,.78,.16);
   ring(.02,(snap?178:112)*jitter,snap?.23:.12,29);
   if(snap)brush(.011,.06,.55,.94,.09);
 }else{
   const tick=kind==="tick",slide=kind==="slide";
   brush(0,duration,.55,slide?.13:.22,.026);
   brush(tick?.005:.045,.065,.22,.7,.14);
   ring(tick?0:.06,(tick?350:146)*jitter,.16,42);
   if(slide||kind==="turn")brush(.135,.12,.26,.21,.055);
   if(rare){
     const notes=rank>=7?[330,495,660,831,990]:rank>=4?[294,440,587,880]:[392,587,784];
     notes.forEach((f,i)=>{
       const t=.08+i*.074;
       ring(t,f,.062,5.8);ring(t,f*2.006,.017,9);ring(t+.095,f*.999,.012,6);
     });
   }
 }
 for(let i=0;i<a.length;i++)a[i]=.72*Math.tanh(a[i])*Math.min(1,(a.length-i)/160);
 return a;
}
export function play(ctx,kind,rank){
 const samples=sample(kind,ctx.sampleRate,rank);
 const buffer=ctx.createBuffer(1,samples.length,ctx.sampleRate);
 buffer.copyToChannel(samples,0);
 const source=ctx.createBufferSource();
 source.buffer=buffer;source.connect(ctx.destination);source.start();
 return source;
}
