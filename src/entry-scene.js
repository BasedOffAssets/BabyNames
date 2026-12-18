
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
})();
;(()=>{
 const q=s=>document.querySelector(s),form=q(".joinForm"),deck=q(".posterDeck");
 if(!form||!deck||!(form.getAttribute("action")||"").includes("/signin"))return;
 const profile=q(".profileChoices [aria-current]");
 const label=q(".signal");
 if(profile){
  label.textContent="Welcome back, @"+profile.querySelector("b").textContent;

 }

 const pause=document.createElement("button");
 pause.type="button";
 pause.className="posterPause";
 q(".mast").append(pause);
 function playback(paused){
   document.body.classList.toggle("paused",paused);
   pause.textContent=paused?"Play posters":"Pause posters";
 }
 playback(!!q(".notice"));
 pause.onclick=()=>playback(!document.body.classList.contains("paused"));
 const original=label.cloneNode(true);
 label.setAttribute("role","status");
 const cancel=document.createElement("a");
 cancel.href="/signin?switch=1";
 cancel.textContent="Cancel sign-in";
 cancel.hidden=true;
 cancel.className="cancelEntry";
 let pending=false,timer;
 function reset(){
   clearTimeout(timer);
   pending=false;
   const passkey=q("[data-key-login]");if(passkey)passkey.disabled=false;
   cancel.hidden=true;
   label.replaceChildren(...original.cloneNode(true).childNodes);
   form.removeAttribute("aria-busy");
 }
 window.addEventListener("pageshow",reset);
 form.addEventListener("locker-cancel",reset);
 form.addEventListener("submit",e=>{
   if(pending){e.preventDefault();e.stopImmediatePropagation();return}
   if(e.submitter?.formNoValidate)return;
   pending=true;
   const passkey=q("[data-key-login]");if(passkey)passkey.disabled=true;
   form.setAttribute("aria-busy","true");
   label.textContent="Signing in…";
   try{sessionStorage.setItem("locker.entry19",String(Date.now()))}catch{}
   timer=setTimeout(()=>{
     label.textContent="Still signing in…";
     label.append(cancel);
     cancel.hidden=false;
   },6000);
 },true);
})();
