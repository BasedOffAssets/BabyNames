const spectrum=["#ff4978","#ff973a","#ffef80","#50ffb4","#39ecff","#756aff","#ed56ff","#ff4978"];
const glint="M0-8Q.8-.8 6 0Q.8.8 0 8Q-.8.8-6 0Q-.8-.8 0-8";
const series=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
function Spectrum({id}){
 return <linearGradient id={id} x1="0" y1=".18" x2="1" y2=".82">
  {spectrum.map((c,i)=><stop key={i} offset={i/7} stopColor={c}/>)}
 </linearGradient>
}
export function Eclipse({id}){
 const url=k=>"url(#"+id+k+")";
 const ring=url("r");
 const tower=(i:number,side:number)=>{
  const x=i*12, h=14+((i*37+side*19)%35)+Math.pow(i/14,2)*34;
  return <g key={i} transform={"translate("+x+" "+(-h)+")"}>
   <path d={"M0 "+h+"V4L10 0V"+h} fill="#08071b" stroke={i%2?"#665bf5":"#326290"} strokeWidth=".55"/>
   <path d={"M3 8V"+h+"M7 6V"+h} stroke={i%3?"#6d97ff":"#ff5ac7"} opacity=".8" strokeWidth="1.5" strokeDasharray={i%2?"1 3":"3 4"}/>
   {i%4===0&&<path d="M5 2V-12" stroke="#71ffff"/>}
  </g>
 };
 return <svg className="scene27 prism29" aria-hidden="true" viewBox="0 0 500 160" preserveAspectRatio="xMidYMid slice">
  <defs>
   <Spectrum id={id+"r"}/>
   <radialGradient id={id+"sky"} cx=".52" cy=".55" r=".62">
    <stop stopColor="#ffc2ff"/><stop offset=".19" stopColor="#a246fa"/><stop offset=".4" stopColor="#4530af"/><stop offset=".7" stopColor="#0d1245"/><stop offset="1" stopColor="#020318"/>
   </radialGradient>
   <radialGradient id={id+"core"} cx=".48" cy=".37" r=".65">
    <stop stopColor="#010010"/><stop offset=".7" stopColor="#08001f"/><stop offset=".91" stopColor="#462578"/><stop offset="1" stopColor="#ffa9fa"/>
   </radialGradient>
   <linearGradient id={id+"lake"} x2="0" y2="1"><stop stopColor="#6736b0"/><stop offset=".35" stopColor="#170e45"/><stop offset="1" stopColor="#03031c"/></linearGradient>
   <linearGradient id={id+"halo"} x2="1" y2=".5"><stop stopColor="#00eeff"/><stop offset=".48" stopColor="white"/><stop offset="1" stopColor="#ff37bc"/></linearGradient>
   <filter id={id+"blur"} x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="4"/></filter>
  </defs>
  <rect width="500" height="160" fill={url("sky")}/>
  <g fill="white">{series(80,i=><circle key={i} cx={(i*167)%499} cy={(i*i*23+13)%106} r={i%5?.54:1.1} opacity={.45+i%4*.17}/>)}</g>
  <g className="northern32" fill="none" stroke={ring}>
   {series(12,i=><path key={i} d={'M-42 '+(20+i*5)+' C114 -13 123 '+(145-i*7)+' 255 65 S375 '+(i*5-16)+' 565 63'} opacity={.09+i*.024} strokeWidth={i%4===0?2:.7}/>)}
  </g>
  {[0,1,2].map(i=><g key={i} transform={'translate('+(95+148*i)+' '+(35+i%2*16)+')'}>
   <path className="meteor32" style={{animationDelay:-i*2.6+"s"}} d="M-1 1L70 -31L1 2Z" fill="white"/>
  </g>)}
  <g transform="translate(264 60)">
   <circle r="41" fill="none" stroke={ring} strokeWidth="14" filter={url("blur")}/>
   <circle r="41" fill={url("core")} stroke="white" strokeWidth="1.4"/>
   <g className="spin29" fill="none" stroke={ring}>
    <circle r="49" strokeWidth="2.5" strokeDasharray="74 12 2 4 2 6"/>
    <circle r="54" strokeWidth="4" strokeDasharray=".8 4"/>
    {series(8,i=><path key={i} transform={'rotate('+45*i+') translate(52 0)'} fill="white" d="M-5 0L0 -2L6 0L0 2Z"/>)}
   </g>
   <g transform="rotate(-13)" fill="none">
    <path d="M-40 -11C-245 -7 -98 26 10 17S178 -14 40 -11" stroke={ring} strokeWidth="12" filter={url("blur")}/>
    {series(7,i=><path key={i} transform={'scale('+(1+i*.075)+' '+(1+i*.06)+')'} d="M-40 -11C-245 -7 -98 26 10 17S178 -14 40 -11" stroke={i===3?"white":url("halo")} strokeWidth={i===3?2:.75} opacity={i%2?1:.55}/>)}
   </g>
   <g className="crown32" stroke="#fff" strokeWidth=".8" strokeLinejoin="round">
    <path d="M-18 -11L-8 -6L0 -19L8 -6L18 -11L12 2H-12Z" fill={ring}/>
    <path d="M-12 6H12" stroke={url("halo")} strokeWidth="2"/>
    <path d="M0 -13L4 -6L0 0L-4 -6Z" fill="#25074a"/>
   </g>
   <path d={glint} transform="translate(32 -29) scale(1.7)" fill="#fff" className="tw27"/>
  </g>
  {[-1,1].map(side=><g key={side} transform={'translate(264 118) scale('+side+' 1)'}>
    <path d="M0 0L36 -11L69 -9L100 -31L116 -25L163 -55L295 -27V0Z" fill="#161047"/>
    <g transform="translate(72 0)">{series(16,i=>tower(i,side))}</g>
    <path d="M35 0L91 -11L115 -18L122 -12L172 -30L199 -21L228 -33L292 -22V0Z" fill="#030420"/>
    <path d="M35 0L91 -11L115 -18M122 -12L172 -30M199 -21L228 -33" fill="none" stroke={ring}/>
  </g>)}
  <rect y="118" width="500" height="42" fill={url("lake")}/>
  <path d="M0 118H500" stroke={ring} strokeWidth="2"/>
  <g className="surf27">{series(58,i=><rect key={i} x={i%3?245+(i*37%57-29)*(1+i*.034):i*73%496} y={119+i*.73} width={7+i*13%47} height={i%3?1:1.6} fill={i%7?ring:"white"} opacity={1-i*.013}/>)}</g>
  <path d="M0 118L130 121L90 130L174 142L104 160H0ZM500 118L397 120L451 129L364 148L403 160H500Z" fill="#040417"/>
 </svg>
}
export function Regalia({id}){
 const colour="url(#"+id+")";
 return <svg className="orn27 prism29" aria-hidden="true" viewBox="-70 -70 140 140">
  <defs><Spectrum id={id}/></defs>
  <g className="spin29" fill="none" stroke={colour}>
   <circle r="45" strokeWidth="9" opacity=".36"/><circle r="45" strokeWidth="5"/>
   <circle r="49" strokeWidth="2" strokeDasharray="47 6 2 5"/>
  </g>
  <circle r="42.5" stroke="#fff" fill="none" strokeWidth="1.3"/>
  {[-1,1].map(side=><g key={side} transform={'scale('+side+' 1)'}>
   <g className="pinion32" fill={colour} stroke="#fff" strokeWidth=".72" strokeLinejoin="round">
    <path d="M39 -14Q61 -25 67 -40Q69 -15 56 -4L65 -8L57 12L37 28L46 5Z"/>
    {series(4,i=><g key={i} transform={'rotate('+i*13+' 0 0)'}>
     <path d="M45 4L51 -11L64 -25L58 -7L46 7Z"/>
     <path d="M45 4L64 -25L58 -7Z" fill="#fff" opacity=".68"/>
     <path d="M46 7L58 -7L48 9Z" fill="#311557" stroke="none"/>
    </g>)}
    <path d="M40 -10L51 -3L44 13L37 4Z" fill="#131035"/>
    <path d="M43 -6L48 -2L44 7L40 2Z"/>
   </g>
   <path className="tw27" transform="translate(54 -17)" fill="white" d={glint}/>
  </g>)}
  <g className="crown32" stroke="white" strokeLinejoin="round" strokeWidth="1.1">
   <path fill={colour} d="M-24 -39L-32 -59L-19 -51L-16 -60L-10 -52L0 -68L10 -52L16 -60L19 -51L32 -59L24 -39Q0 -46 -24 -39Z"/>
   <path fill="#201342" d="M-22 -44L-26 -53L-13 -46ZM22 -44L26 -53L13 -46Z"/>
   <path d="M0 -64L9 -54L0 -43L-9 -54Z" fill="#27084e"/><path fill={colour} d="M0 -61L6 -54L0 -47L-6 -54Z"/>
   <path d="M-21 -40Q0 -47 21 -40" fill="none" strokeWidth="2"/>
  </g>
  <path d="M-25 39L0 45L25 39L0 60Z" fill={colour} stroke="white"/>
  <path d="M-11 45L0 40L11 45L0 57Z" fill="#190932" stroke="white"/>
  <path d={glint} transform="translate(0 47)" fill="white"/>
 </svg>
}
