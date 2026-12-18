import { createRoot } from "react-dom/client";
import "../src/tap.js";
import Locker from "./three";
createRoot(document.getElementById("studio-root")!).render(<Locker />);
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
