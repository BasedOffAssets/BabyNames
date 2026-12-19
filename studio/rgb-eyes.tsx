import {useEffect,useRef,useState} from "react";
import {csrf,live} from "./account";

const hex=(n:number)=>"#"+n.toString(16).padStart(6,"0").toUpperCase();
export type EyeStatus={
  enabled:boolean; saving?:boolean; cycle?:string; due?:number; now?:number;
  original?:number; colour?:number; base?:string; error?:string;
};
function localTime(s:EyeStatus){
  return {...s,due:s.due&&s.now?Date.now()+s.due-s.now:0};
}

// The browser only controls and observes the job. It never schedules a save.
export function useRgbEyes({blocked,hold,commit,notify}){
  const [state,set]=useState(()=>localTime(live.rgbEyes||{enabled:false}));
  const [pending,wait]=useState(false);
  const [unknown,warn]=useState(false);
  const [minutes,pace]=useState(state.minutes||1);
  const [reverse,direction]=useState(!!state.reverse);
  const sequence=useRef(0);
  const latest=useRef({commit,notify,state});
  latest.current={commit,notify,state};
  async function command(action:"status"|"start"|"stop"){
    const seq=++sequence.current;
    if(action!=="status")wait(true);
    try{
      const body=new URLSearchParams({_csrf:csrf,action});
      if(action==="start"){
        body.set("_base",live.base);
        body.set("minutes",String(minutes));
        body.set("reverse",reverse?"yes":"no");
        body.set("colour",String(live.current.pupil_tone));
        body.set("reviewed","yes");
      }
      const res=await fetch("/studio/rgb-eyes",{method:"POST",redirect:"error",body,
        signal:AbortSignal.timeout(45000)});
      if(res.status===401)window.dispatchEvent(new Event("locker-expired"));
      const data:EyeStatus=await res.json();
      if(seq!==sequence.current)return;
      if(!res.ok||typeof data.enabled!=="boolean")throw Error();
      const prev=latest.current.state;
      // Never advance a stale draft to another session's unrelated revision.
      if(data.base&&data.base!==live.base&&data.colour!=null&&!data.error&&
         (action==="start"||prev.cycle===data.cycle&&prev.base===live.base)){
        const before=live.current.pupil_tone;
        live.base=data.base;
        live.current={...live.current,pupil_tone:data.colour};
        latest.current.commit(before,data.colour);
      }
      set(localTime(data));
      warn(false);
      if(data.error&&prev.error!==data.error)latest.current.notify(data.error);
    }catch{
      if(seq===sequence.current){
        warn(true);
        if(action!=="status")latest.current.notify("RGB status unknown. Reconnect and check the switch.");
      }
    }finally{if(seq===sequence.current)wait(false)}
  }
  useEffect(()=>{
    if(pending)return;
    function refresh(){if(!document.hidden)void command("status")}
    const delay=unknown?15000:state.saving?2500:state.enabled?
      Math.max(2500,Math.min(15000,state.due-Date.now()+3000)):60000;
    const timer=window.setInterval(refresh,delay);
    document.addEventListener("visibilitychange",refresh);
    window.addEventListener("pageshow",refresh);
    return ()=>{
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange",refresh);
      window.removeEventListener("pageshow",refresh);
    };
  },[state,pending,unknown]);
  function toggle(){
    if(pending)return;
    if(unknown||state.enabled)void command("stop");
    else if(!hold&&!blocked)void command("start");
  }
  return {...state,minutes:state.enabled?state.minutes||1:minutes,reverse:state.enabled?state.reverse:reverse,pace,direction,unknown,toggle,saving:pending||state.saving,blocked,hold,pending};
}

function RememberDevice({busy}){
  const [until,setUntil]=useState(live.rememberedUntil);
  const [pending,setPending]=useState(false);
  const [failed,setFailed]=useState(false);
  if(until==null)return null;
  if(until)return <p role="status">Signed in until {new Date(until).toLocaleString()}.</p>;
  async function remember(){
    setPending(true);
    setFailed(false);
    try{
      const res=await fetch("/studio/remember",{method:"POST",redirect:"error",
        body:new URLSearchParams({_csrf:csrf,remember:"yes"}),signal:AbortSignal.timeout(15000)});
      if(res.status===401)window.dispatchEvent(new Event("locker-expired"));
      if(!res.ok)throw Error();
      const data=await res.json();
      if(!Number.isSafeInteger(data.rememberedUntil)||data.rememberedUntil<=0)throw Error();
      live.rememberedUntil=data.rememberedUntil;
      setUntil(data.rememberedUntil);
    }catch{setFailed(true)}
    finally{setPending(false)}
  }
  return <>
    <p>This session ends after 30 minutes idle. To keep RGB running longer, stay signed in on a private device.</p>
    <button type="button" disabled={pending||busy} onClick={remember}>{pending?"Remembering…":"Stay signed in for 30 days"}</button>
    {failed&&<p role="alert">Couldn’t confirm sign-in. Reload Locker to check.</p>}
  </>;
}

export function RgbEyes({cycle,restore}){
  const {enabled,toggle,saving,due,blocked,hold,original,error,unknown,pending}=cycle;
  const [now,time]=useState(Date.now);
  useEffect(()=>{
    time(Date.now());
    if(!due||due<=Date.now())return;
    const timer=window.setInterval(()=>{
      time(Date.now());
      if(Date.now()>=due)window.clearInterval(timer);
    },1000);
    return ()=>window.clearInterval(timer);
  },[due]);
  const left=Math.max(0,Math.ceil((due-now)/1000));
  return <div className="eyeCycle">
    <div className="eyeHeading">
      <i aria-hidden="true"/><strong>RGB eyes</strong>
      {unknown?<button disabled={pending} onClick={toggle}>Stop RGB</button>:
      <button role="switch" aria-label="RGB eyes" aria-checked={enabled}
        disabled={pending||(!enabled&&(saving||!!blocked||hold||left>0))} onClick={toggle}><span/></button>}
    </div>
    <div className="tools31">
      <select aria-label="RGB interval" disabled={enabled||saving||unknown} value={cycle.minutes} onChange={e=>cycle.pace(+e.target.value)}>
        {[1,2,5].map(n=><option key={n} value={n}>Every {n===1?"minute":n+" minutes"}</option>)}
      </select>
      <select aria-label="RGB direction" disabled={enabled||saving||unknown} value={cycle.reverse?"reverse":"forward"} onChange={e=>cycle.direction(e.target.value==="reverse")}>
        <option value="forward">Forward</option><option value="reverse">Reverse</option>
      </select>
    </div>
    <p>Updates your Bitmoji immediately and runs while signed in, even with Locker closed. Stop to keep the last colour or change settings.</p>
    <RememberDevice busy={pending||saving}/>
    <div role="status" aria-live="off">{unknown?"Status unknown. RGB may still be running.":saving?"Saving and checking…":enabled?
      "Background on · "+(cycle.colour!=null?hex(cycle.colour)+" · ":"")+(left?"Next in "+left+"s":"Checking…"):
      [error||blocked,left?"Restart in "+left+"s":""].filter(Boolean).join(" · ")||"First colour applies immediately."}</div>
    {!enabled&&!saving&&!unknown&&Number.isInteger(original)&&original>=0&&original!==live.current.pupil_tone&&
      <button disabled={!!blocked||hold} onClick={()=>restore(original)}>Preview original {hex(original)}</button>}
  </div>
}
