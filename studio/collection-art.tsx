const series=(n,draw)=>Array.from({length:n},(_,i)=>draw(i));
const star="M0 -8Q1 -1 6 0Q1 1 0 8Q-1 1 -6 0Q-1 -1 0 -8Z";
const wing="M0 5Q-8 -18 -32 -20L-20 -5L-30 -8Q-20 8 0 7Q20 8 30 -8L20 -5L32 -20Q8 -18 0 5";
const pine="M0 -86L-15 -55H-10L-22 -32H-15L-30 0H30L15 -32H22L10 -55H15Z";
export function ArtScene({art,id}){
 const {f,v,seed,dark,mid,light,accent}=art;
 const url=k=>"url(#"+id+k+")";
 const rand=i=>{
  let n=Math.imul(seed+i,0x45d9f3b);
  n=Math.imul(n^(n>>>16),0x45d9f3b);
  return ((n^(n>>>16))>>>0)/4294967296;
 };
 const cx=201+seed%108,cy=48+v*3;
 const landscape=[0,1,4,5,6,7,8].includes(f);
 return <svg aria-hidden="true" className="scene27 collection30" viewBox="0 0 500 160" preserveAspectRatio="xMidYMid slice">
  <defs>
   <linearGradient id={id+"sky"} x2="0" y2="1"><stop stopColor={dark}/><stop offset=".48" stopColor={mid}/><stop offset=".76" stopColor={accent}/><stop offset="1" stopColor={dark}/></linearGradient>
   <radialGradient id={id+"aura"}><stop stopColor={light}/><stop offset="1" stopColor={accent} stopOpacity="0"/></radialGradient>
   <linearGradient id={id+"sun"} x2=".25" y2="1"><stop stopColor="#fff"/><stop offset=".4" stopColor={light}/><stop offset="1" stopColor={accent}/></linearGradient>
  </defs>
  <rect width="500" height="160" fill={url("sky")}/>
  <ellipse cx={cx} cy={cy} rx="172" ry="105" fill={url("aura")} opacity=".82"/>
  <g className="northern32" fill="none" stroke={light} opacity=".24">
   {series(5,i=><path key={i} d={'M-10 '+(20+i*3)+' C140 '+(v*9)+' 274 '+(93-i*6)+' 556 '+(25-i*3)}/>)}
  </g>
  <g transform={'translate('+cx+' 29)'}><path className="meteor32" fill={light} d="M0 2L92 -27L1 4Z"/></g>
  <g fill="#fff" className="tw27">{series(40,i=><circle key={i} cx={rand(i)*500} cy={rand(i+45)*97} r={i%5?.74:1.42}/>)}</g>
  {[0,4,6].includes(f)&&<g className="aur27">
   {series(11,i=><path key={i} d={'M-55 '+(22+i*2)+' Q92 '+(83+i*3)+' 169 '+(31+i)+' T356 '+(23+i*2)+' T540 0'} fill="none" stroke={i<6?light:accent} strokeWidth="2.2" opacity={.06+i*.01}/>)}
  </g>}
  <g transform={'translate('+cx+' '+cy+')'}>
   {f!==2&&<g className="rise27">
    <circle r={23+v*2} fill={url("sun")}/>
    {f===0&&<g transform="rotate(-24)"><ellipse rx="70" ry="10" fill="none" stroke={accent} strokeWidth="5"/><ellipse rx="84" ry="14" fill="none" stroke="#fff"/></g>}
    {f===3&&series(6,i=><path key={i} d={'M-42 '+(i*5)+'h84'} stroke={mid} strokeWidth={1+i*.6}/>)}
    {f===7&&<path fill={dark} d="M-29 -11L-9 -6L-16 3ZM29 -11L9 -6L16 3ZM-20 8L-9 14L-6 10L5 12L12 8L18 10Q0 30 -20 8"/>}
   </g>}
   {f===2&&<g fill="none" stroke={light}>
    {series(10,i=><rect key={i} width={58+i*14} height={58+i*14} x={-29-i*7} y={-29-i*7} transform={'rotate('+(45+v*i/3)+')'} opacity={1-i*.075}/>)}
    <g className="rise27"><path fill={url("sun")} d="M-39 -6L-21 -24H21L39 -6L0 35Z"/><path stroke={mid} d="M-39 -6H39M-21 -24L0 35L21 -24M-16 -6L0 -24L16 -6"/></g>
   </g>}
   {f===5&&<g className="rise27" fill={dark} stroke={accent}>
    <path d={wing} transform="translate(0 5) scale(2.25 1.8)"/><path d="M-5 7L0 -11L6 -6L3 -5L7 8L0 35Z"/>
   </g>}
  </g>
  {landscape&&[0,1].map(j=><path key={j} fill={dark} opacity={j?.93:.53} d={'M0 130'+series(19,i=>'L'+i*28+' '+(55+rand(i+89+j*21)*33+Math.sin(i*.175)*24+j*12)).join('')+'V134Z'}/>)}
  {f===1&&<g><path fill={dark} d="M80 130L228 48H260L384 130Z"/><path fill={url("sun")} d="M228 48H260L289 92L260 77L273 112L246 73L211 113L228 69L188 92Z"/><path className="tw27" fill={accent} d="M228 48L212 10L238 30L241 0L251 29L277 9L260 48Z"/></g>}
  {f===3&&series(22,i=><g key={i} transform={'translate('+i*24+' '+(21+rand(i+10)*57+Math.sin(i*.15)*27)+')'}>
   <rect width="24" height="115" fill={dark}/><path d="M0 92V0H23V40" fill="none" stroke={light}/><path d="M6 6V68M16 4V66" stroke={i%2?accent:light} strokeWidth="5" strokeDasharray="2 6"/>
  </g>)}
  {[4,6,7].includes(f)&&series(16,i=><g key={i} transform={'translate('+(i<8?i*20:500-(i-8)*20)+' 126) scale('+(1.05-(i%8)*.09+rand(i)*.43)+')'}>
   <path d={pine} fill={dark} stroke={mid} strokeWidth=".7"/>
   {f===6&&<><path d="M-9 -67L0 -86L9 -67L3 -72L-3 -68ZM-20 -35L-10 -55L-4 -57L-10 -45ZM-27 -6L-15 -32L-9 -33L-14 -23Z" fill="#fff"/><path d="M-12 -49L16 -40L-16 -28L22 -16" stroke={i%2?light:accent} strokeWidth="3" strokeDasharray="2 5" fill="none"/></>}
  </g>)}
  {f===6&&<g transform={'translate('+(cx-35)+' 116)'}>
   <path fill={dark} d="M0 0V-18L18 -33L39 -18V0Z M24 -24V-33H29V-20Z"/>
   <path stroke="white" strokeWidth="3" fill="none" d="M-4 -16L18 -34L43 -16"/>
   <path fill="#ffe496" d="M7 -16H14V-9H7Z M24 -16H31V-9H24Z M17 -24H21V-20H17Z"/>
  </g>}
  {f===4&&<g fill={light} className="tw27">{series(18,i=><circle key={i} cx={rand(i+134)*500} cy={70+rand(i+177)*54} r={rand(i+213)*2.4}/>)}</g>}
  {f===8&&[-1,1].map(side=><g key={side} fill={dark} transform={'translate('+(side===1?86:424)+' 46) scale('+side+' 1)'}>
    <path d="M0 0Q-36 40 -34 88H-18Q-26 46 4 0"/>
    <g className="sway27">{series(8,i=><path key={i} transform={'rotate('+i*45+')'} d="M0 0Q20 -33 60 -8L42 -10L39 -6L35 -11L29 -6L28 -10Z"/>)}</g>
  </g>)}
  <path fill={dark} d="M0 123H500V160H0Z"/>
  {landscape&&<path d="M0 123H500" stroke={light} opacity=".65"/>}
  <g className="surf27" fill={url("sun")}>{series(22,i=><rect key={i} x={cx-82+rand(i+16)*125} y={124+i*1.6} width={rand(i)*68+5} height={i%4?1:2} opacity={1-i*.032}/>)}</g>
  {f===3&&<g stroke={accent} opacity=".7">{series(15,i=><path key={i} d={'M'+cx+' 123L'+(i*55-148)+' 160'}/>)}</g>}
  {landscape&&<path fill={dark} opacity=".7" d="M0 110L152 142L104 160H0ZM500 110L334 138L396 160H500Z"/>}
  {series(12,i=><g key={i} transform={'translate('+rand(i+66)*500+' '+rand(i+32)*125+')'} fill={i%2?light:"#fff"}>
   {f===6||f===4?<ellipse className="fall27" rx={f===6?2:5} ry="2" style={{animationDelay:-i*.51+"s"}}/>:<path className="tw27" d={star} style={{animationDelay:-i*.32+"s"}}/>}
  </g>)}
 </svg>
}
const ornaments=[
 "M-12 0Q-4 -2 0 -15Q2 -3 12 0Q3 2 0 15Q-2 2 -12 0",
 "M0 12Q-19 3 -6 -12L-4 -4L5 -20Q3 -8 10 -5Q14 6 0 12",
 "M-13 -3L-6 -11H6L13 -3L0 12Z",
 "M-13 -9L1 -9L5 -15L14 -15L4 0L-3 0L-8 12H-17L-7 -4Z",
 "M0 0Q-20 -7 -7 -10Q0 -21 4 -9Q20 -8 10 2Q14 18 0 10Q-16 17 -10 3Z",
 "M-6 11Q-16 -4 10 -17L6 -6L15 -9L7 4L-2 11Z",
 "M0 -16L4 -5L14 -8L8 0L14 8L4 5L0 16L-4 5L-14 8L-8 0L-14 -8L-4 -5Z",
 "M-14 -8L-4 -4L-2 -10L2 -5L5 -10L6 -4L16 -9L12 5L6 4L0 10L-6 4L-13 6Z",
 "M-10 6Q-15 -13 7 -13Q-3 -5 5 0L13 -5Q10 14 -10 6Z"
];
export function ArtFrame({id,art}){
 const {m,v,light,accent,mid}=art,metal="url(#"+id+")";
 return <svg className="orn27" aria-hidden="true" viewBox="-70 -70 140 140">
  <defs><linearGradient id={id} x2=".32" y2="1"><stop stopColor="white"/><stop offset=".3" stopColor={light}/><stop offset=".56" stopColor={accent}/><stop offset=".82" stopColor={light}/><stop offset="1" stopColor="white"/></linearGradient></defs>
  <g className="orb32">
    {series(3,i=><g key={i} transform={'rotate('+i*120+') translate(52 0)'}><circle r="6" fill={light} opacity=".32"/><circle r="2.3" fill="white"/></g>)}
  </g>
  <circle r="45" fill="none" stroke={metal} strokeWidth="4"/>
  <circle className="spin29" r="49" fill="none" stroke={light} strokeWidth="1.6" strokeDasharray={(6+v*2)+" 5 1 5"}/>
  {[-1,1].map(side=><g key={side} transform={'scale('+side+' 1)'}>
   <g className="pinion32" fill={metal} stroke={mid} strokeWidth=".8">
    {[1,5,7].includes(m)?<path d="M42 -5L65 -34L59 -11L65 -14L56 10L38 24Z"/>:
      [0,2,3].includes(m)?<path d="M42 12L54 -26L61 -7L55 17L38 32Z"/>:
      <path d="M35 26Q68 7 48 -30Q53 -5 38 9Q47 4 52 -3Q48 10 35 26Z"/>}
   </g>
   {[0,1,2].map(i=><g key={i} transform={'rotate('+(-34+i*40+v*2)+') translate(49 0) scale('+(i===1?1:.72)+')'}>
    <path d={ornaments[m]} stroke={mid} strokeWidth="1.3" fill={metal}/><path d={star} fill="white" className="tw27"/>
   </g>)}
  </g>)}
  <g className="crown32"><path d={ornaments[m]} transform="translate(0 -50) scale(.84)" fill={metal} stroke="white"/></g>
 </svg>
}
