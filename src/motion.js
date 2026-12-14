// Cosmetic effects only. No form values, avatar data or server writes.
function motionLevel(prefs,reduced){
  if(reduced||prefs.still)return 'off';
  if(prefs.battery&&prefs.motion!=='off')return 'minimal';
  if(!prefs.motion&&typeof navigator!=='undefined'&&(navigator.connection?.saveData||navigator.deviceMemory<=2||navigator.hardwareConcurrency<=2))return 'minimal';
  return ['off','minimal','smooth','cinematic'].includes(prefs.motion)?prefs.motion:'smooth';
}
function installMotion({$,el,prefs,dialog},toast){
  const root=document.documentElement,media=matchMedia('(prefers-reduced-motion: reduce)');
  const full=()=>['smooth','cinematic'].includes(root.dataset.motion);
  const cinematic=()=>root.dataset.motion==='cinematic';
  const running=new Set();
  function play(node,frames,duration,done){
    if(!node?.animate||!full()||document.hidden){done?.();return;}
    const a=node.animate(frames,{duration:cinematic()?duration*1.25:duration,easing:'cubic-bezier(.2,.75,.27,1)'});
    running.add(a);
    a.oncancel=a.onfinish=()=>{running.delete(a);done?.();};
    return a;
  }
  let hover,raf=0,lastDot=0,notice,light;
  function clearHover(){
    if(!hover)return;
    hover.classList.remove('fxHover');
    for(const p of ['--dx','--dy','--rx','--ry','--shine'])hover.style.removeProperty(p);
    hover=null;
  }
  function sync(){
    const level=motionLevel(prefs,media.matches);
    root.dataset.motion=level;
    root.classList.toggle('still',level==='off');
    if(!full()){
      for(const a of running)a.cancel();
      clearHover();$('introFx')?.remove();
      if($('figure'))$('figure').style.transform='';
      document.dispatchEvent(new Event('locker-motion-stop'));
    }
  }
  media.addEventListener?.('change',sync);sync();
  const avatar=$('avatar'),stage=$('stage');
  if(avatar&&stage){
    const glow=el('div','fxGlow'),sparkles=el('div','fxStars');
    glow.setAttribute('aria-hidden','true');sparkles.setAttribute('aria-hidden','true');
    stage.prepend(glow,sparkles);
    for(let i=0;i<14;i++){
      const star=el('i');star.style.left=(i*37%97)+'%';star.style.top=(i*43%93)+'%';
      star.style.animationDelay=-i*.83+'s';sparkles.append(star);
    }
    if(full()){
      const intro=el('div','fxIntro');intro.id='introFx';intro.setAttribute('aria-hidden','true');
      for(const [i,c] of [...'LOCKER'].entries()){
        const glyph=el('span','',c);glyph.style.animationDelay=i*42+'ms';intro.append(glyph);
      }
      document.body.append(intro);setTimeout(()=>intro.remove(),1100);
    }
    let previous=new URL(avatar.src);
    avatar.addEventListener('load',()=>{
      const next=new URL(avatar.src);
      if(previous.href===next.href)return;
      const changed=[...new Set([...previous.searchParams.keys(),...next.searchParams.keys()])].filter(k=>previous.searchParams.get(k)!==next.searchParams.get(k));
      previous=next;
      for(const k of changed.filter(k=>/_tone\d*$/.test(k))){
        const v=Number(next.searchParams.get(k));
        if(!Number.isInteger(v)||v<0||v>0xffffff)continue;
        const tint='#'+v.toString(16).padStart(6,'0');
        if(light!==tint){glow.style.setProperty('--aura',tint);light=tint;}
      }
      if(!full())return;
      if(changed.length===1&&changed[0]==='rotation'){
        play(avatar,[{opacity:.68,scale:'.97 1'},{opacity:1,scale:'1'}],180);return;
      }
      const sweep=el('div','fxSweep');stage.append(sweep);
      play(sweep,[{transform:'translateX(-140%) skewX(-18deg)'},{transform:'translateX(360%) skewX(-18deg)'}],520,()=>sweep.remove());
      play($('hop'),[{transform:'scale(.96)'},{transform:'translateY(-7px) scale(1.018)',offset:.55},{transform:'none'}],350);
      tone('pop');
    });
  }
  let audio;
  function tone(type){
    if(!prefs.sound||document.hidden)return;
    try{
      audio ||= new AudioContext();
      if(audio.state==='suspended')audio.resume().catch(()=>{});
      const now=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();
      const [start,end,len]=type==='ok'?[520,880,.16]:type==='pop'?[330,580,.095]:[630,470,.045];
      o.frequency.setValueAtTime(start,now);o.frequency.exponentialRampToValueAtTime(end,now+len);
      g.gain.setValueAtTime(.0001,now);g.gain.linearRampToValueAtTime(.024,now+.005);g.gain.exponentialRampToValueAtTime(.0001,now+len);
      o.connect(g).connect(audio.destination);o.start();o.stop(now+len);
    }catch{}
  }
  function dot(x,y,kind,dx=0,dy=0){
    const n=el('i','fxDot '+kind);
    n.style.left=x+'px';n.style.top=y+'px';
    (dialog.open?dialog:document.body).append(n);
    play(n,[{opacity:.82,transform:'scale(.6)'},{opacity:0,transform:'translate('+dx+'px,'+dy+'px) scale('+(kind==='ring'?5:1.4)+')'}],kind==='burst'?750:360,()=>n.remove());
  }
  function celebrate(){
    if(!full()||document.hidden)return;
    const count=cinematic()?32:16;
    for(let i=0;i<count;i++){
      const theta=i*2*Math.PI/count,r=60+Math.random()*110;
      dot(innerWidth/2,innerHeight*.66,'burst',Math.cos(theta)*r,Math.sin(theta)*r);
    }
    tone('ok');
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest?.('button');
    if(b)tone(b.classList.contains('primary')?'ok':'click');
    if(full()&&e.detail&&(b||prefs.trail))dot(e.clientX,e.clientY,'ring');
  },true);
  document.addEventListener('pointermove',e=>{
    if(!full()||e.pointerType!=='mouse'||e.buttons||raf)return;
    raf=requestAnimationFrame(now=>{
      raf=0;if(!full())return;
      const node=e.target.closest?.('.tile,.findCard,.faceTile,.wear,button:not(.grip)');
      if(node!==hover)clearHover();
      if(prefs.trail&&now-lastDot>35){lastDot=now;dot(e.clientX,e.clientY,'trail',0,8);}
      if(!node?.isConnected||node.disabled)return;
      hover=node;
      const rect=node.getBoundingClientRect();
      const x=(e.clientX-rect.left)/rect.width-.5,y=(e.clientY-rect.top)/rect.height-.5;
      node.classList.add('fxHover');
      const amount=cinematic()?10:5;
      for(const [key,val] of Object.entries({dx:x*amount+'px',dy:y*amount+'px',rx:-y*amount*2+'deg',ry:x*amount*2+'deg',shine:(x+.5)*100+'%'}))node.style.setProperty('--'+key,val);
    });
  },{passive:true});
  document.addEventListener('pointerleave',clearHover);
  window.addEventListener('blur',clearHover);
  document.addEventListener('scroll',clearHover,true);
  function notify(hide){
    notice?.cancel();
    if(hide&&!full()){toast.hidden=true;return;}
    const small={opacity:0,scale:'.66 .84',translate:'0 12px'},big={opacity:1,scale:'1',translate:'0 0'};
    notice=play(toast,hide?[big,small]:[small,{...big,scale:'1.03'},big],hide?170:325);
    if(hide&&notice){const run=notice;run.finished.then(()=>{if(run===notice)toast.hidden=true;},()=>{if(run===notice)toast.hidden=true;});}
    else if(hide)toast.hidden=true;
  }
  function count(node,value){
    if(!full()||!value)return;
    const start=performance.now();
    function tick(t){
      if(!node.isConnected)return;
      const p=full()?Math.min(1,Math.max(0,(t-start)/520)):1;
      node.textContent=Math.round(value*(1-(1-p)**3)).toLocaleString();
      if(p<1)requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  for(const event of ['load','error'])document.addEventListener(event,e=>{
    if(e.target.tagName==='IMG')e.target.classList.add('fxReady');
  },true);
  for(const pic of document.images)if(pic.complete)pic.classList.add('fxReady');
  return {full,sync,notify,celebrate,play,count};
}
