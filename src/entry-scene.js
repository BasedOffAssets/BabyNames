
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
 form.addEventListener("submit",e=>{
  if(e.submitter?.formNoValidate)return;
  label.textContent="Signing in…";
  try{sessionStorage.setItem("locker.entry19",String(Date.now()))}catch{}
  setTimeout(()=>{label.textContent="Locker account";update()},6000);
 });
})();
