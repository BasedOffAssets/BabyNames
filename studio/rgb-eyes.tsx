import {useEffect,useRef,useState} from "react";
import {csrf,live} from "./account";

const colours=[0xff304d,0xff8626,0xffe735,0x55ee47,0x00e7b6,0x00ceff,0x3971ff,0x995aff,0xe348ff,0xff368d];
const minute=60_000;
const hex=(n:number)=>"#"+n.toString(16).padStart(6,"0").toUpperCase();

// This timer belongs to the open studio. Never persist permission to write
// across a reload, logout, or a profile switch.
export function useRgbEyes({blocked,hold,commit,notify}){
  const [enabled,enable]=useState(false);
  const [saving,save]=useState(false);
  const [message,say]=useState("");
  const [due,schedule]=useState(0);
  const inFlight=useRef(false);
  const original=useRef<number|undefined>(undefined);
  const latest=useRef({blocked,hold,commit,notify});
  latest.current={blocked,hold,commit,notify};

  function stop(reason=""){
    enable(false);
    say(reason);
    if(reason)latest.current.notify(reason);
  }
  function toggle(){
    if(enabled){stop();return}
    if(blocked||hold||inFlight.current)return;
    if(!due||due<=Date.now())original.current=live.current.pupil_tone;
    say("");
    enable(true);
  }
  useEffect(()=>{
    if(!enabled)return;
    if(blocked){stop(blocked);return}
    let timer=0,disposed=false;
    function plan(){
      window.clearTimeout(timer);
      if(disposed||document.hidden||inFlight.current)return;
      timer=window.setTimeout(tick,Math.max(0,due-Date.now()));
    }
    async function tick(){
      const state=latest.current;
      if(disposed||document.hidden||inFlight.current)return;
      if(state.blocked){stop(state.blocked);return}
      if(state.hold){timer=window.setTimeout(tick,1000);return}
      const before=live.current.pupil_tone;
      const colour=colours[(colours.indexOf(before)+1)%colours.length];
      const next=Date.now()+minute;
      inFlight.current=true;
      save(true);
      try{
        // Bypass the draft serializer. It would include unrelated pending edits.
        const res=await fetch("/studio/apply",{method:"POST",redirect:"error",
          body:new URLSearchParams({_csrf:csrf,_base:live.base,reviewed:"yes",mode:"rgb-eyes",
            changes:JSON.stringify({pupil_tone:colour})})});
        if(res.status===401)window.dispatchEvent(new Event("locker-expired"));
        const data=await res.json();
        if(!res.ok||!data.ok||!data.base||data.colour!==colour)
          throw Error(data.error||"Reload to check your Bitmoji.");
        live.base=data.base;
        live.current={...live.current,pupil_tone:colour};
        latest.current.commit(before,colour);
        say("Applied "+hex(colour));
      }catch(e){
        stop("RGB stopped. "+(e instanceof Error&&e.name==="Error"?e.message:"Reload to check your Bitmoji."));
      }finally{
        inFlight.current=false;
        save(false);
        schedule(next);
      }
    }
    function expire(){stop()}
    plan();
    document.addEventListener("visibilitychange",plan);
    window.addEventListener("locker-expired",expire);
    window.addEventListener("pagehide",expire);
    return ()=>{
      disposed=true;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange",plan);
      window.removeEventListener("locker-expired",expire);
      window.removeEventListener("pagehide",expire);
    };
  },[enabled,due,blocked]);
  return {enabled,toggle,saving,message,due,blocked,hold,original:original.current};
}

export function RgbEyes({cycle,restore}){
  const {enabled,toggle,saving,message,due,blocked,hold,original}=cycle;
  const [now,time]=useState(Date.now);
  useEffect(()=>{
    if(!enabled&&!saving&&due<=Date.now())return;
    const timer=window.setInterval(()=>{
      time(Date.now());
      if(Date.now()>=due)window.clearInterval(timer);
    },1000);
    return ()=>window.clearInterval(timer);
  },[enabled,due,saving]);
  const left=Math.max(0,Math.ceil((due-now)/1000));
  return <div className="eyeCycle">
    <div className="eyeHeading">
      <i aria-hidden="true"/><strong>RGB eyes</strong>
      <button role="switch" aria-label="RGB eyes" aria-checked={enabled}
        disabled={!enabled&&(saving||!!blocked||hold)} onClick={toggle}><span/></button>
    </div>
    <p>Applies a new eye colour to your Bitmoji every minute while Locker is visible. Closing or reloading stops the cycle and keeps the last colour.</p>
    <div role="status" aria-live="off">{saving?"Saving and checking…":enabled?
      (message?message+" · ":"")+(hold?"Paused during edits":left?"Next in "+left+"s":"Starting…"):
      message||blocked||(left?"Next change available in "+left+"s":"First colour applies immediately.")}</div>
    {!enabled&&!saving&&Number.isInteger(original)&&original>=0&&original!==live.current.pupil_tone&&
      <button disabled={!!blocked||hold} onClick={()=>restore(original)}>Preview original {hex(original)}</button>}
  </div>
}
