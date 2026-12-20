import { createRoot } from "react-dom/client";
import "../src/tap.js";
import Locker from "./three";
import {live} from "./account";
import TesterWorkspace from "./tester-workspace";
if(live.four){
  try{
    const shade=localStorage.getItem("locker4.shade");
    document.documentElement.dataset.shade=shade==="dark"||shade==="light"?shade:matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light";
  }catch{}
}
createRoot(document.getElementById("studio-root")!).render(live.testerWorkspace && live.isAdmin ? <TesterWorkspace/> : <Locker />);
window.addEventListener("pagehide",event=>{
  if(event.persisted)document.getElementById("studio-root")!.hidden=true;
});
window.addEventListener("pageshow", async (event) => {
  if(!event.persisted)return;
  try{
    const r=await fetch("/studio/resume",{method:"POST",redirect:"error",
      body:new URLSearchParams({_csrf:document.querySelector<HTMLMetaElement>("meta[name=csrf]")!.content}),
      signal:typeof AbortSignal.timeout==="function"?AbortSignal.timeout(8000):undefined});
    if(!r.ok||!(await r.json()).valid)throw Error();
    document.getElementById("studio-root")!.hidden=false;
    window.dispatchEvent(new Event("connect-alerts"));
    window.dispatchEvent(new Event("connect-sync"));
  }catch{location.reload()}
});
