import {decode} from "./atelier";
import {ArtScene,ArtFrame} from "./collection-art";
import {Eclipse,Regalia} from "./eclipse";
import {useId,useState} from "react";
import {Check, Bell, BellOff, MailCheck, Volume2, MessageSquareText, Timer} from "lucide-react";

const scenes={
 Vice:["Vice coast","#521898","#fc52a0","#ffc36c","#200d45","#ff679c",9],
 Alpine:["Polar sky","#071236","#135695","#72f4d9","#0c173a","#56ffae",10],
 Bloom:["Petal lake","#993677","#fc95ac","#ffe0b4","#512344","#ff8caa",11],
 Metro:["Night rail","#160e46","#492d9e","#f16bcc","#130f34","#61ecff",12]
};
export const frames={Wings:"Seraph",Crown:"Royal",Lotus:"Blossom",Inferno:"Wildfire",Frost:"Glacier",Bare:"None"};
const metals={
 Wings:["#21124a","#8055e8","#d7faff","#ffb6f9",9],
 Crown:["#481324","#b75005","#ffdf63","#ff2057",10],
 Lotus:["#501147","#d83580","#ffbedb","#fff2b7",11],
 Inferno:["#511036","#ed1b22","#ff9e0a","#fff593",12],
 Frost:["#111c60","#2171e8","#70f9ff","#d8f6ff",13]
};
export function Scene({scene}){
 const id="s"+useId().replace(/[^a-zA-Z0-9]/g,"");
 if(scene==="Eclipse")return <Eclipse id={id}/>;
 const key=Object.hasOwn(scenes,scene)?scene:"Vice";
 const [,sky,mid,light,dark,accent,f]=scenes[key];
 return <ArtScene id={id} art={decode(scene)||{f,sky,mid,light,dark,accent,seed:813,v:2}}/>;
}
export function Frame({frame,children,compact=false}){
 const id="f"+useId().replace(/[^a-zA-Z0-9]/g,"");
 let art:any=decode(frame);
 if(Object.hasOwn(metals,frame)){
  const [dark,mid,light,accent,m]=metals[frame];
  art={m,dark,mid,light,accent,v:3,seed:575};
 }
 return <span className={"frame27 "+(compact?"mini27":"")}>{children}
 {frame==="Regalia"?<Regalia id={id}/>:art&&<ArtFrame id={id} art={art}/>}
 </span>
}
export function ProfileName({owner,children,as:Tag="span"}:any){
 return <Tag className={owner?"owner36":undefined} style={{overflowWrap:"anywhere"}}>{children}</Tag>
}
export const presenceLabels={online:"Online",away:"Away",dnd:"Do not disturb",invisible:"Invisible",offline:"Offline"};
export function Portrait({scene,frame,name,detail,label,badge,children,presence,status}:any){
 const art=decode(scene)||decode(frame);
 return <div className="portrait27" style={art?{background:"linear-gradient(115deg,"+art.dark+",#15151ef5),"+art.mid,boxShadow:"inset 0 0 0 1px "+art.light+"55","--accent30":art.light}:undefined}><Scene scene={scene}/><div className="meta27"><Frame frame={frame}>{children}</Frame>
 <div><strong>{name}</strong>
 {presence&&<span className="presence31" role="status"><i aria-hidden="true" className={presence}/>{presenceLabels[presence]}</span>}
 {status&&presence!=="invisible"&&presence!=="offline"&&<small className="status31">{status}</small>}
 <small>{detail}</small>{badge&&<b>✦ {badge}</b>}</div></div>
 {label&&<span className="access27">{label}</span>}</div>
}
export function Picker({scene,frame,setScene,setFrame,owner,children}){
 return <div className="picker27">
 {owner&&<button type="button" className="owner29" aria-pressed={scene==="Eclipse"&&frame==="Regalia"} onClick={()=>{setScene("Eclipse");setFrame("Regalia")}}>
   <Scene scene="Eclipse"/><b><small>OWNER EXCLUSIVE</small>Prism Eclipse</b>
   <Frame frame="Regalia">{children}</Frame>
 </button>}
 <h3>Animated banner <small>{scene==="Eclipse"?"Prism Eclipse":decode(scene)?.title||scenes[scene]?.[0]}</small></h3>
 <div className="scenes27">{Object.entries(scenes).map(([key,[title]])=><button key={key} aria-label={String(title)} title={String(title)} aria-pressed={scene===key} onClick={()=>setScene(key)}><Scene scene={key}/>{scene===key&&<Check size={14}/>}</button>)}</div>
 <h3>Avatar decoration <small>{frame==="Regalia"?"Regalia":decode(frame)?.decoration||frames[frame]}</small></h3>
 <div className="frames27">{Object.entries(frames).map(([key,title])=><button key={key} aria-pressed={frame===key} onClick={()=>setFrame(key)}><Frame frame={key}>{children}</Frame>{title}</button>)}</div>
 </div>
}
export function Preferences({box,push,submit}){
 const s=box.settings,[presence,set]=useState(s.presence||"invisible");
 const timed=s.until>Date.now();
 return <form className="prefs27" onSubmit={submit}>
  <fieldset><legend>Presence</legend>
   <div className="modes27">{Object.entries({online:"Online",away:"Away",dnd:"Do not disturb",invisible:"Invisible"}).map(([key,title])=>
    <button key={key} type="button" aria-pressed={presence===key} onClick={()=>set(key)}><i className={key}/>{title}</button>)}</div>
   <input type="hidden" name="presence" value={presence}/>
   <label>Custom status<input name="status" maxLength={60} defaultValue={s.status} placeholder="What's on your mind?"/></label>
   <label><span><Timer size={16}/> Return to invisible</span>
    <select name="hours" defaultValue={timed?"keep":"0"}>
     {timed&&<option value="keep">Keep timer · {new Date(s.until).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}</option>}
     {[0,1,8,24].map(h=><option key={h} value={h}>{h===0?"Until changed":h===1?"After 1 hour":"After "+h+" hours"}</option>)}
    </select>
   </label>
   <small>{presence==="invisible"?"Friends won’t see your presence or status.":presence==="dnd"?"Push alerts are muted while this is active.":"Only friends can see your status."}</small>
  </fieldset>
  <fieldset><legend>Messages</legend>
  {([["receipts","Share read receipts",MailCheck],["sound","Message sound",Volume2],["preview","Show message text in alerts",MessageSquareText]] as const).map(([key,title,Icon])=>
   <label key={key} className="toggle27"><Icon size={18}/>{title}<input type="checkbox" role="switch" name={key} value="yes" defaultChecked={s[key]}/></label>)}
  </fieldset>
  <div className="push27"><button type="button" onClick={push}>{box.push?<BellOff/>:<Bell/>}{box.push?"Disable push":"Enable push on this device"}</button><small>One device per account. Disable before leaving a shared device.</small></div>
  <button className="gold">Save preferences</button>
 </form>
}
