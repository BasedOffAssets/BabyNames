
(() => {
  const q = (s) => document.querySelector(s);
  const time = q("time"),
    fmt = new Intl.DateTimeFormat(undefined, {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
  const tick = () => (time.textContent = fmt.format(new Date()));
  tick();
  setInterval(tick, 15000);
  const canvas = q("canvas"),
    ctx = canvas.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = reduced.matches,
    raf = 0,
    last = 0,
    w = 0,
    h = 0,
    drops = [];
  function size() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w;
    canvas.height = h;
    drops = Array.from(
      { length: Math.min(240, Math.round((w * h) / 5800)) },
      () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        z: 0.32 + Math.random() * 0.65,
      }),
    );
  }
  function draw(t) {
    if (paused || document.hidden || !ctx) return;
    raf = requestAnimationFrame(draw);
    const dt = Math.min(48, t - last);
    if (dt < 30) return;
    last = t;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = "#abefff";
    for (const d of drops) {
      d.y += dt * d.z * 1.32;
      d.x -= dt * 0.09 * d.z;
      if (d.y > h + 30) {
        d.y = -26;
        d.x = Math.random() * (w + 65);
      }
      ctx.lineWidth = d.z;
      ctx.globalAlpha = d.z * 0.46;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 2 * d.z, d.y + 25 * d.z);
      ctx.stroke();
    }
  }
  function refresh() {
    cancelAnimationFrame(raf);
    document.body.classList.toggle("still", paused);
    if (!paused && !document.hidden) raf = requestAnimationFrame(draw);
  }
  window.addEventListener("resize", size);
  reduced.addEventListener?.("change", (e) => {
    paused = e.matches;
    refresh();
  });
  document.addEventListener("visibilitychange", refresh);
  size();
  refresh();
})();
;(()=>{
 const q=s=>document.querySelector(s),form=q(".joinForm"),deck=q(".posterDeck");
 if(!form||!deck||!(form.getAttribute("action")||"").includes("/signin"))return;
 const user=form.elements.username,profile=q(".profileChoices [aria-current]"),second=!!q("#join-code"),reduced=matchMedia("(prefers-reduced-motion: reduce)");
 const dial=document.createElement("div");
 dial.className="dial19";dial.setAttribute("aria-hidden","true");
 dial.innerHTML='<div><i></i><b>LKR</b></div>';
 const disc=dial.firstChild;
 for(let i=0;i<10;i++){const n=document.createElement("span");n.textContent=i*5;n.style.transform="rotate("+36*i+"deg)";disc.append(n)}
 deck.append(dial);
 let offset=0,last=0;
 function phase(){
  const n=user?.value?.length||0,step=second?2:form.elements.password?.value?2:n?1:0;
  disc.style.rotate=offset+step*96+"deg";
  dial.dataset.step=String(step);
 }
 const angle=e=>{const b=dial.getBoundingClientRect();return Math.atan2(e.clientY-b.y-b.height/2,e.clientX-b.x-b.width/2)*180/Math.PI};
 dial.onpointerdown=e=>{last=angle(e);dial.setPointerCapture(e.pointerId);disc.style.transition="none"};
 dial.onpointermove=e=>{if(!dial.hasPointerCapture(e.pointerId))return;const a=angle(e);offset+=(a-last+540)%360-180;last=a;phase()};
 dial.onlostpointercapture=()=>{offset=Math.round(offset/7.2)*7.2;disc.style.transition="";phase()};
 const label=q(".signal");
 if(profile){
  label.textContent="WELCOME BACK · @"+profile.querySelector("b").textContent;
  const seed=Array.from(user.value).reduce((n,ch)=>n+ch.charCodeAt(0),0)%3;
  deck.querySelectorAll(".poster").forEach((p,i)=>p.dataset.paint=String((i+seed)%3));
 }
 const track=document.createElement("div");track.className="progress19";track.innerHTML="<i></i><i></i><i></i>";
 label.after(track);
 const update=()=>{phase();track.dataset.step=dial.dataset.step};
 form.addEventListener("input",update);update();
 form.addEventListener("submit",e=>{
  if(e.submitter?.formNoValidate)return;
  offset+=360;phase();track.dataset.step="3";label.textContent="CHECKING ACCESS…";
  try{sessionStorage.setItem("locker.entry19",String(Date.now()))}catch{}
  setTimeout(()=>{label.textContent="PRIVATE STUDIO";update()},6000);
 });
 if(!reduced.matches)deck.addEventListener("pointermove",e=>{
   if(e.pointerType!=="mouse")return;
   const r=deck.getBoundingClientRect();deck.style.setProperty("--beam",100*(e.clientX-r.left)/r.width+"%");
 });
})();
