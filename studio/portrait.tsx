import {decode} from "./atelier";
import {ArtScene,ArtFrame} from "./collection-art";
import {Eclipse,Regalia} from "./eclipse";
import {useId,useState} from "react";
import {Check, Bell, BellOff, MailCheck, Volume2, MessageSquareText, Timer} from "lucide-react";

const scenes={
 Vice:["Vice coast","#521898","#fc52a0","#ffc36c","#200d45"],
 Alpine:["Polar sky","#071236","#135695","#72f4d9","#0c173a"],
 Bloom:["Petal lake","#993677","#fc95ac","#ffe0b4","#512344"],
 Metro:["Night rail","#160e46","#492d9e","#f16bcc","#130f34"]
};
export const frames={Wings:"Seraph",Crown:"Royal",Lotus:"Blossom",Inferno:"Wildfire",Frost:"Glacier",Bare:"None"};
const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i));
const star="M0 -9 Q1 -1 7 0 Q1 1 0 9 Q-1 1 -7 0 Q-1 -1 0 -9";
function Flower({x,y,r=1}){
 return <g transform={"translate("+x+" "+y+") scale("+r+")"}>
 {repeat(5,i=><path key={i} d="M0 1Q-10 -6 -3 -11L0 -9L3 -11Q10 -6 0 1" fill={i%2?"#ffd8e4":"#ff91bd"} stroke="#fff1f9" strokeWidth=".7" transform={"rotate("+i*72+")"}/>)}
 <circle r="3" fill="#ffda63"/></g>
}
export function Scene({scene}){
 const id=useId().replace(/[^a-zA-Z0-9]/g,""),[,a,b,c,d]=scenes[scene]||scenes.Vice;
 if(decode(scene))return <ArtScene id={id} art={decode(scene)}/>;
 if(scene==="Eclipse")return <Eclipse id={id}/>;
 const paint=k=>"url(#"+id+k+")";
 return <svg aria-hidden="true" className="scene27" viewBox="0 0 500 160" preserveAspectRatio="xMidYMid slice">
  <defs>
    <linearGradient id={id+"s"} x2="0" y2="1"><stop stopColor={a}/><stop offset=".52" stopColor={b}/><stop offset=".75" stopColor={c}/><stop offset="1" stopColor={b}/></linearGradient>
    <radialGradient id={id+"h"}><stop stopColor="#fffac0" stopOpacity=".85"/><stop offset="1" stopColor={c} stopOpacity="0"/></radialGradient>
    <linearGradient id={id+"a"} x2="0" y2="1"><stop stopColor="#30d3cb" stopOpacity="0"/><stop offset=".8" stopColor="#68ffce" stopOpacity=".62"/><stop offset="1" stopColor="#5ff9ee" stopOpacity="0"/></linearGradient>
  </defs>
  <rect width="500" height="160" fill={paint("s")}/>
  <g className="tw27">{repeat(43,i=><circle key={i} cx={i*173%503} cy={i*41%84} r={i%4===0?1.35:.7} fill="#fff"/>)}</g>
  <circle cx="327" cy="68" r="98" fill={paint("h")}/>
  {scene==="Alpine"?<g className="aur27">{repeat(80,i=><rect key={i} x={i*8-60} y={-48+Math.cos(i/7)*22+Math.sin(i/3)*8} width="9" height={114+i%4*4} fill={paint("a")}/>)}</g>:null}
  <g className="northern32" fill="none" stroke={c} opacity=".23">
   {repeat(7,i=><path key={i} d={"M-20 "+(26+i*3)+"Q74 "+(100-i*5)+" 181 39T530 "+(60+i*6)}/>)}
  </g>
  {scene!=="Bloom"&&[0,1].map(i=><g key={i} transform={"translate("+(110+i*264)+" "+(21+i*24)+")"}>
   <path className="meteor32" style={{animationDelay:-3*i+"s"}} fill="white" d="M0 0L64 -21L2 2Z"/>
  </g>)}
  <g className="rise27"><circle cx="327" cy="68" r={scene==="Vice"?44:31} fill={scene==="Vice"?"#fff884":"#fff5e6"}/>
  {scene==="Vice"&&repeat(7,i=><path key={i} d={"M280 "+(68+i*7)+"h94"} stroke={b} strokeWidth={1+i*.6}/>)}</g>
  {scene!=="Metro"&&<>
   <path fill={d} opacity=".46" d="M0 32L60 80L94 61L141 94L211 50L240 83L266 73L307 109L391 62L411 78L454 47L500 71V122H0Z"/>
   <path fill={d} d="M0 66L56 38L163 109L190 83L208 95L232 80L285 110L340 107L390 87L439 41L500 83V130H0Z"/>
   {scene==="Alpine"&&<path fill="#beeeff" d="M0 66L56 38L120 81L75 60L82 73L56 49L43 68L41 55ZM390 87L439 41L500 83L455 61L468 83L437 52L430 68L426 61ZM165 79L211 50L239 82L211 60L199 74L201 62Z"/>}
   <path fill={b} d="M0 116H500V160H0Z"/>
   <path fill={d} opacity=".55" d="M0 117H500V160H0Z"/>
   <g className="surf27">{repeat(36,i=><rect key={i} x={i%2===0?290+i*29%62:i*73%480} y={117+i*19%45} width={6+i*19%45} height={i%3===0?2:1} fill={i%2?c:"#fff8bd"} opacity={i%2?.45:.88}/>)}</g>
  </>}
  {scene==="Vice"&&[0,1].map(i=><g key={i} transform={i?"translate(498 26) scale(-.93 .93)":"translate(12 3)"} fill={d}>
   <path d="M12 161Q66 105 55 42Q80 103 35 161Z"/>
   <g transform="translate(56 47)"><g className="sway27">{[-165,-130,-85,-40,0,40,76,121].map(n=><path key={n} transform={"rotate("+n+")"} d="M0 0Q29 -32 74 7Q53 -4 49 1L41 -6L44 1L28 -5L31 1L17 -3Z"/>)}</g></g>
   <path d="M-20 115L40 130L163 160H-20Z"/>
  </g>)}
  {scene==="Vice"&&<g fill={d} className="surf27"><path d="M185 129H211L206 133H190ZM198 127V105L186 127ZM200 111V127H209Z"/></g>}
  {scene==="Bloom"&&<g fill="#ffe9a5" className="northern32">
    {repeat(8,i=><g key={i} transform={"translate("+(70+i*51)+" "+(85+i*23%55)+")"}><g className="rise27">
     <rect width="6" height="8" rx="2"/><circle cx="3" cy="4" r="8" opacity=".23"/></g></g>)}
  </g>}
  {scene==="Alpine"&&repeat(15,i=><path key={i} transform={"translate("+(i<8?i*16:510-(i-8)*20)+" 163) scale("+(1.6-i%8*.17)+")"} d="M0 -65L-9 -42L-4 -45L-15 -24L-8 -27L-20 0H20L8 -27L15 -24L4 -45L9 -42Z" fill={d}/>)}
  {scene==="Bloom"&&<><path fill={d} d="M0 2Q70 55 151 13L222 0L161 19L195 38L150 24Q111 47 71 45L114 96L34 48L0 43ZM500 16L391 59L476 41L446 88L500 53Z"/>
  {repeat(42,i=><Flower key={i} x={i<28?i*47%211:500-i*41%110} y={i<28?37-i*17%42:20+i*7%45} r={.6+i%4*.33}/>)}</>}
  {scene==="Metro"&&<>
    {repeat(22,i=><g key={i} transform={"translate("+(i*24-8)+" "+(29+(i*79)%56+(i>9&&i<17?34:0))+")"}>
      <path d="M0 140V0H9V-10H12V0H26V140Z" fill={i%2?d:"#2f2063"}/>
      {repeat(12,j=><path key={j} d={"M4 "+(6+j*7)+"h16"} stroke={j%3?"#f677ec":"#7feaff"} opacity={j%4?.75:.28} strokeWidth="2" strokeDasharray="4 3"/>)}</g>)}
    <path d="M0 113H500V160H0Z" fill={d}/>
    <g className="train27"><path fill="#cabffd" d="M0 85H190L223 106H0Z"/><path stroke="#211850" strokeWidth="9" strokeDasharray="14 4" d="M0 94H194"/><path stroke="#ff347e" strokeWidth="3" d="M0 102H210"/></g>
    <path d="M0 107H500" stroke="#a699ff" strokeWidth="4"/><path d="M0 118H500" stroke="#fce571" strokeWidth="2" strokeDasharray="18 4"/>
    <path d="M0 0Q180 78 500 0M0 20Q220 86 500 12M62 0V160M450 0V160" stroke={d} fill="none" strokeWidth="3"/>
  </>}
  {repeat(scene==="Bloom"?15:8,i=><g key={i} transform={"translate("+(i*137%500)+" "+(i*41%104)+")"}>
   {scene==="Bloom"||scene==="Alpine"?<ellipse className="fall27" style={{animationDelay:-i*.63+"s"}} rx={scene==="Bloom"?5:1.8} ry="2" fill={scene==="Bloom"?"#ffdbe8":"white"}/>:<path d={star} fill="white" className="tw27" style={{animationDelay:-i*.51+"s"}}/>}
  </g>)}
 </svg>
}
export function Frame({frame,children,compact=false}){
 const id="f"+useId().replace(/[^a-zA-Z0-9]/g,"");
 const color=({Wings:"#9a75ff",Crown:"#f99416",Lotus:"#fc539d",Inferno:"#ff3f16",Frost:"#34bcff"})[frame];
 return <span className={"frame27 "+(compact?"mini27":"")}>{children}
 {decode(frame)&&<ArtFrame id={id} art={decode(frame)}/>}
 {frame==="Regalia"&&<Regalia id={id}/>}
 {color&&<svg className="orn27" aria-hidden="true" viewBox="-70 -70 140 140">
 <defs><linearGradient id={id} x2=".35" y2="1"><stop stopColor="#fff"/><stop offset=".3" stopColor={frame==="Crown"?"#ffff72":color}/><stop offset=".58" stopColor="#fff"/><stop offset="1" stopColor={color}/></linearGradient></defs>
 <g fill={"url(#"+id+")"} stroke={color} strokeWidth=".9" strokeLinejoin="round">
 <g className="orb32" fill={color}>
   <circle r="50" fill="none" stroke={color} strokeWidth="1.2" strokeDasharray="20 7 1 8 1 6"/>
   {[0,120,240].map(a=><g key={a} transform={"rotate("+a+") translate(50 0)"}><circle r="6" opacity=".25"/><path d={star} fill="white" transform="scale(.65)"/></g>)}
 </g>
 <circle r="45" fill="none" stroke={"url(#"+id+")"} strokeWidth="4"/>
 {[-1,1].map(side=><g key={side} transform={"scale("+side+" 1)"}>
 {frame==="Wings"&&<g className="flap27"><path d="M38 22Q25 -12 51 -17Q62 -20 68 -38Q75 -13 55 -6Q67 -9 68 -14Q68 6 50 6L62 4Q56 21 38 22Z"/><path d="M39 16Q42 0 59 -12Q47 3 49 10Z" fill="#fff"/></g>}
 {frame==="Wings"&&<g className="pinion32"><path d="M32 24Q48 28 61 9Q56 34 21 40Z"/><path d="M27 36L48 32L20 46Z" fill="#eee2ff"/></g>}
 {frame==="Crown"&&<g>{repeat(6,i=><path key={i} transform={"rotate("+(-10+i*13)+")"} d="M46 0Q41 -9 51 -16Q56 -6 46 0Z"/>)}</g>}
 {frame==="Lotus"&&<g transform="rotate(-30)"><path d="M43 -25Q69 -16 47 4Q63 0 61 20Q37 16 43 -25Z" fill="#65dca7"/><g className="blossom27"><Flower x={45} y={-11} r={1.16}/></g><Flower x={45} y={9} r={.83}/></g>}
 {frame==="Inferno"&&<g className="flame27"><path d="M4 45C57 57 69 9 56 -3Q56 4 50 8C60 -21 35 -27 42 -45C20 -24 61 -1 27 32Z"/><path fill="#ffea69" d="M21 42Q51 28 47 10Q60 35 21 42Z"/></g>}
 {frame==="Inferno"&&<g className="rise27" fill="#ffea66"><path d="M48 -30L51 -41L55 -30L51 -24ZM59 -10L62 -18L65 -10L62 -3Z"/></g>}
 {frame==="Frost"&&<g className="ice27">{[0,22,45,70].map(i=><path key={i} transform={"rotate("+i+")"} d="M41 3L46 -12L61 -25L55 -4L44 7Z"/>)}</g>}
 </g>)}
 {frame==="Crown"&&<g className="float27"><path d="M-23 -41L-31 -61L-13 -51L0 -68L13 -51L31 -61L23 -41Q0 -47 -23 -41Z"/><path d="M-5 -54L0 -61L5 -54L0 -49Z" fill="#ff4073"/></g>}
 {frame==="Wings"&&<ellipse rx="25" ry="6" cy="-53" className="float27" fill="none" stroke="#ffeb82" strokeWidth="3"/>}
 {frame==="Lotus"&&<Flower x={-18} y={41} r={1.2}/>}
 </g>
 {[[29,-38],[-36,-31],[18,44],[-46,12]].map(([x,y],i)=><g key={i} transform={"translate("+x+" "+y+")"}><path className="tw27" style={{animationDelay:-i*.71+"s"}} fill="white" d={star}/></g>)}
 </svg>}</span>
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
export function Picker({scene,frame,setScene,setFrame,owner}){
 return <div className="picker27">
 {owner&&<button type="button" className="owner29" aria-pressed={scene==="Eclipse"&&frame==="Regalia"} onClick={()=>{setScene("Eclipse");setFrame("Regalia")}}>
   <Scene scene="Eclipse"/><b><small>OWNER EXCLUSIVE</small>Prism Eclipse</b>
   <Frame frame="Regalia"><span className="dummy27"/></Frame>
 </button>}
 <h3>Animated banner <small>{scene==="Eclipse"?"Prism Eclipse":decode(scene)?.title||scenes[scene]?.[0]}</small></h3>
 <div className="scenes27">{Object.entries(scenes).map(([key,[title]])=><button key={key} aria-label={title} title={title} aria-pressed={scene===key} onClick={()=>setScene(key)}><Scene scene={key}/>{scene===key&&<Check size={14}/>}</button>)}</div>
 <h3>Avatar decoration <small>{frame==="Regalia"?"Regalia":decode(frame)?.decoration||frames[frame]}</small></h3>
 <div className="frames27">{Object.entries(frames).map(([key,title])=><button key={key} aria-pressed={frame===key} onClick={()=>setFrame(key)}><Frame frame={key}><span className="dummy27"/></Frame>{title}</button>)}</div>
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
