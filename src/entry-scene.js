
(() => {
  const q = (s) => document.querySelector(s);
  if(document.body.classList.contains("edition4"))return;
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
 if(profile&&!document.body.classList.contains("edition4")){
  label.textContent="Welcome back, @"+profile.querySelector("b").textContent;

 }

 if(q(".notice"))document.body.classList.add("paused");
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

;(()=>{
 if(!document.body.classList.contains("edition4"))return;
 const form=document.querySelector(".joinForm"),intro=document.querySelector(".intro");
 if(intro){
   document.activeElement?.blur();
   form.hidden=true;
   intro.hidden=false;
   intro.querySelector("[data-enter]").onclick=()=>{
     intro.hidden=true;form.hidden=false;
     form.querySelector("input[name=username]")?.focus();
   };
 }
 const profile=form.querySelector(".profileChoices [aria-current]");
 if(profile){
   form.querySelector("h1").textContent="Welcome back";
   const pass=form.querySelector("[data-key-login]");
   if(!pass||pass.hidden||form.querySelector(".notice"))return;
   const password=document.createElement("button");
   password.type="button";password.textContent="Use password";password.className="passwordChoice";
   const note=pass.nextElementSibling;
   profile.parentNode.after(pass,note,password);
   form.classList.add("keyFirst");
   password.onclick=()=>{
     form.classList.remove("keyFirst");password.remove();
     form.querySelector("#join-password").focus();
   };
 }
})();
