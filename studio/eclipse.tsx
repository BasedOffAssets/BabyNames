const spectrum=["#ff4978","#ff973a","#ffef80","#50ffb4","#39ecff","#756aff","#ed56ff","#ff4978"];
const glint="M0-8Q.8-.8 6 0Q.8.8 0 8Q-.8.8-6 0Q-.8-.8 0-8";
const series=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
function Spectrum({id}){
 return <linearGradient id={id} x1="0" y1=".18" x2="1" y2=".82">
  {spectrum.map((c,i)=><stop key={i} offset={i/7} stopColor={c}/>)}
 </linearGradient>
}
export function Eclipse({id}){
 const rainbow="url(#"+id+"r)";
 return <svg className="scene27 prism29" aria-hidden="true" viewBox="0 0 500 160" preserveAspectRatio="xMidYMid slice">
  <defs>
   <Spectrum id={id+"r"}/>
   <radialGradient id={id+"light"}>
    <stop stopColor="white"/><stop offset=".32" stopColor="#92e8ff"/><stop offset=".52" stopColor="#7850ff" stopOpacity=".65"/><stop offset="1" stopColor="#2c0959" stopOpacity="0"/>
   </radialGradient>
   <linearGradient id={id+"rock"} x2=".9" y2=".1"><stop stopColor="#040315"/><stop offset=".6" stopColor="#271555"/><stop offset="1" stopColor="#97b7ff"/></linearGradient>
  </defs>
  <rect width="500" height="160" fill="#06051a"/>
  <ellipse cx="268" cy="72" rx="250" ry="116" fill={"url(#"+id+"light)"}/>
  <g className="tw27" fill="white">{series(66,i=><circle key={i} cx={(i*147)%501} cy={i*i*11%103} r={i%5?.65:1.4}/>)}</g>
  <g fill="none" stroke={rainbow}>
   {series(11,i=><path key={i} opacity={.13+i*.032} strokeWidth={i===10?2:.75} d={'M-20 '+(8+i*6)+' C125 '+(156-i*5)+' 149 '+(-60+i*9)+' 271 67 S421 '+(28+i*9)+' 525 '+(-44+i*6)}/>)}
  </g>
  <g transform="translate(269 62)">
   <circle r="43" fill="#07041b" stroke={rainbow} strokeWidth="5"/>
   <circle r="40" stroke="white" strokeWidth="1.5" fill="none"/>
   <g className="spin29" stroke={rainbow} fill="none">
    <circle r="50" strokeDasharray="53 16 1 4 2 3" strokeWidth="1.6"/>
    <circle r="55" strokeDasharray=".9 5.5" strokeWidth="3"/>
   </g>
   <g transform="rotate(-15)" fill="none">
    <path d="M-42 -9C-178 -9 -90 15 0 15S178 -9 42 -9" stroke={rainbow} strokeWidth="5"/>
    <path d="M-42 -9C-178 -9 -90 15 0 15S178 -9 42 -9" stroke="white" strokeWidth="1.1"/>
   </g>
   <path d="M-13 -10L-6 -5L0 -17L6 -5L13 -10L9 2H-9Z" fill={rainbow} stroke="#fff" strokeWidth=".65"/>
   <path d={glint} transform="translate(31 -30) scale(1.8)" fill="white" className="tw27"/>
  </g>
  {[-1,1].map(side=><g key={side} transform={'translate(265 109) scale('+side+' 1)'}>
   {series(10,i=><g key={i} transform={'translate('+(48+22*i)+' 0) scale(1 '+(.27+(i*7%5)*.13+i*.04)+')'}>
    <path d="M-28 2L23 -79L36 -20L50 2Z" fill={"url(#"+id+"rock)"}/>
    <path d="M-28 2L23 -79L1 -9Z" fill={rainbow} opacity=".74"/>
    <path d="M-28 2L23 -79L16 -64Z" fill="white"/>
   </g>)}
  </g>)}
  <path d="M0 109H500V160H0Z" fill="#080519"/>
  <path d="M0 109H500" stroke={rainbow} strokeWidth="2"/>
  <g className="surf27">{series(32,i=><rect key={i} x={250+(i*37%61-30)*(1+i*.056)} y={111+i*1.55} width={8+i*13%47} height={i%3?1:2} fill={i%6?rainbow:"white"} opacity={1-i*.023}/>)}</g>
 </svg>
}
export function Regalia({id}){
 const colour="url(#"+id+")";
 return <svg className="orn27 prism29" aria-hidden="true" viewBox="-70 -70 140 140">
  <defs><Spectrum id={id}/></defs>
  <g className="spin29" fill="none" stroke={colour}>
   <circle r="45" strokeWidth="5"/><circle r="50" strokeWidth="2" strokeDasharray="15 4 1 6"/>
  </g>
  <circle r="42.5" stroke="#fff" fill="none" strokeWidth="1.3"/>
  {[-1,1].map(side=><g key={side} transform={'scale('+side+' 1)'}>
   <g className="flap27" fill={colour} stroke="#fff" strokeWidth=".7">
    <path d="M43 -6L67 -35L59 0L43 15Z"/><path d="M40 14L65 -3L51 21L32 32Z"/>
    <path d="M36 28L53 22L30 41L17 43Z"/>
    <path d="M43 -6L67 -35L50 1L43 15ZM40 14L65 -3L43 20L32 32Z" fill="#fff" opacity=".6"/>
   </g>
   <path className="tw27" transform="translate(52 -17)" fill="white" d={glint}/>
  </g>)}
  <g className="float27" stroke="white" strokeLinejoin="round" strokeWidth="1.2">
   <path fill={colour} d="M-23 -40L-31 -60L-12 -50L0 -68L12 -50L31 -60L23 -40Q0 -48 -23 -40Z"/>
   <path d="M-23 -40L-12 -50L-31 -60M23 -40L12 -50L31 -60" fill="#fff" opacity=".52"/>
   <path d="M0 -64L8 -54L0 -46L-8 -54Z" fill="#220b50"/><path fill="white" d="M0 -64V-46L-8 -54Z"/>
  </g>
  <path d="M-13 45L0 39L13 45L0 57Z" fill={colour} stroke="white"/>
  <path d={glint} transform="translate(0 47)" fill="white"/>
 </svg>
}
