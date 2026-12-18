import {memo} from "react";

// The stage has its own coordinate space. Keep the horizon and floor tied
// to the model's percentage anchors across the portrait and square layouts.
const range=(length:number)=>Array.from({length},(_,i)=>i);
const mirror=(side:number)=>side?"translate(720 0) scale(-1 1)":undefined;
function sky(seed:number){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
function Ramp({id,stops,horizontal=false}:{id:string,stops:string[],horizontal?:boolean}){
  return <linearGradient id={id} x2={horizontal?1:0} y2={horizontal?0:1}>
    {stops.map((color,i)=><stop key={i} offset={i/(stops.length-1)} stopColor={color}/>)}
  </linearGradient>
}
function Light({id,color}:{id:string,color:string}){
  return <radialGradient id={id}><stop stopColor={color}/><stop offset=".4" stopColor={color} stopOpacity=".46"/><stop offset="1" stopColor={color} stopOpacity="0"/></radialGradient>
}
function Skyline(){
  const rand=sky(970);
  return <g id="wkCity">
    {[0,1,2].map(layer=>{
      let x=-10;
      return <g key={layer} opacity={[.31,.68,1][layer]}>
        {range(30).map(i=>{
          const left=x,w=18+rand()*35;
          x+=w+rand()*5;
          if(left>720)return null;
          const y=330+layer*75+rand()*132+(Math.abs(left-340)<110?54:0);
          const accent=["#ff8ee0","#88f6ff","#ffe5ba"][i%3];
          return <g key={i} transform={`translate(${left} ${y})`}>
            {i%3===0&&<path d={`M6 1v-10h${w/3}v10M10 0v-28`} fill="#191941" stroke="#201942" strokeWidth="2"/>}
            <rect width={w} height={640-y} fill={layer===2?"#0b1026":"#27224f"}/>
            <rect x={w*.72} width={w*.28} height={640-y} fill="#594379" opacity=".38"/>
            <rect x="2" y="5" width={w-4} height={635-y} fill={`url(#wkGlass${i%3})`}/>
            {i%2===0&&<path d={`M1 4V1h${w-2}v${(640-y)*.6}`} fill="none" stroke={accent} strokeWidth="1.6"/>}
          </g>
        })}
      </g>
    })}
  </g>
}
export const Runway=memo(function Runway(){
  const rand=sky(42);
  return <svg className="room41 runway41" viewBox="0 0 720 960" preserveAspectRatio="none" focusable="false">
    <defs>
      <Ramp id="wkSky" stops={["#06091e","#222060","#8f55cc","#ff92b7","#463182"]}/>
      <Ramp id="wkDeck" stops={["#171937","#454268","#171a32","#05060d"]}/>
      <Ramp id="wkCarpet" horizontal stops={["#4a527b","#161931","#444763","#20213f","#504260"]}/>
      <Ramp id="wkBeam" stops={["#d5f9ff99","#b2e0ff30","#cdf1ff00"]}/>
      <Ramp id="wkRoof" stops={["#03040b","#101127","#060619"]}/>
      <Ramp id="wkShade" stops={["#05051600","#06071144","#060710ee"]}/>
      <Light id="wkGlow" color="#75ecff"/><Light id="wkRose" color="#ff70da"/><Light id="wkShadow" color="#03040e"/>
      <path id="wkSpark" d="M0 -12Q1 -1 8 0Q1 1 0 12Q-1 1 -8 0Q-1 -1 0 -12" fill="white"/>
      {["#a0d5ff","#ffd5a2","#e7b4ff"].map((fill,i)=><pattern id={"wkGlass"+i} key={i} width="32" height="56" patternUnits="userSpaceOnUse">
        {range(28).map(j=>rand()<.46?<rect key={j} x={8*(j%4)} y={Math.floor(j/4)*8} width={i===1?6:4} height={i===2?4:2.4} fill={fill} opacity={.22+.73*rand()}/>:null)}
      </pattern>)}
      <clipPath id="wkFloor"><rect y="633" width="720" height="327"/></clipPath>
      <filter id="wkSoft" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="6"/></filter>
    </defs>
    <rect width="720" height="650" fill="url(#wkSky)"/>
    <ellipse cx="395" cy="415" rx="315" ry="244" fill="url(#wkRose)" opacity=".56"/>
    {range(76).map(i=><circle key={i} cx={rand()*720} cy={120+rand()*290} r={rand()*1.5} fill="#fff" opacity={rand()}/>)}
    <Skyline/>
    <rect y="633" width="720" height="327" fill="url(#wkDeck)"/>
    <g clipPath="url(#wkFloor)">
      <use href="#wkCity" transform="translate(0 1300) scale(1 -1.04)" opacity=".65" filter="url(#wkSoft)"/>
      {range(8).map(i=><path key={i} d={`M0 ${638+i*i*6}h720`} stroke="#becbff" strokeOpacity=".15"/>)}
      <path d="M246 633H474L810 960H-90Z" fill="url(#wkCarpet)"/>
      <ellipse cx="360" cy="672" rx="260" ry="140" fill="url(#wkGlow)" opacity=".29"/>
      <ellipse cx="360" cy="744" rx="175" ry="36" fill="url(#wkShadow)" className="contact41"/>
    </g>
    <path d="M0 0H720V169L518 109H202L0 169Z" fill="url(#wkRoof)"/>
    {range(2).map(side=><g key={side} transform={mirror(side)}>
      {range(9).map(i=><path key={i} d={`M${i*40-235} 0L${24+i*25} ${162-i*7}`} stroke="#444066" strokeWidth="2" opacity=".55"/>)}
      <path d="M0 140L200 91H360" fill="none" stroke="#7776a5" strokeWidth="2"/>
      <path d="M0 165L202 108H360" fill="none" stroke="#060916" strokeWidth="13"/>
      <path d="M0 164L202 107H360" fill="none" stroke="#e7edff" strokeWidth="3"/>
      <path d="M0 155L43 145V639H0Z" fill="#080b1e"/>
      <path d="M38 150V633M189 112V633" stroke="#10142c" strokeWidth="10"/>
      <path d="M46 150V633M195 112V633" stroke="#b0d8ff" opacity=".45" strokeWidth="2"/>
      <path d="M0 578H360V633H0Z" fill="#13132d" opacity=".66"/>
      <path d="M0 578H360" stroke="#d4dfff" strokeWidth="2"/>
      <path d="M0 617H360" stroke="#0a0b1c" strokeWidth="30"/>
      <path d="M0 609H360" stroke="#ababcc" strokeWidth="2"/>
      <g className="lights41">
        <ellipse cx="25" cy="393" rx="114" ry="408" fill={side?"url(#wkRose)":"url(#wkGlow)"} opacity=".52"/>
        <path d="M25 128V618H246L-84 960" fill="none" stroke={side?"#ff61e9":"#38dfff"} strokeWidth="21" filter="url(#wkSoft)"/>
        <path d="M25 128V618H246V633L-84 960" fill="none" stroke={side?"#ffd8fa":"#cefdff"} strokeWidth="5"/>
        <path d="M223 633L-98 929" stroke="white" strokeWidth="1.5"/>
        {[96,215].map((x,i)=><g key={x} transform={`translate(${x} ${i?105:136})`}>
          <path className={i?"beam41 inner41":"beam41"} d="M-13 0H13L342 537H-42Z" fill="url(#wkBeam)"/>
          <ellipse rx="78" ry="62" fill="url(#wkGlow)" opacity=".78"/>
          <rect x="-25" y="-14" width="50" height="15" rx="6" fill="#14162b"/>
          <ellipse rx="19" ry="5" fill="white"/>
        </g>)}
      </g>
      {[0,1,2,3,4].map(i=><g key={i} transform={`translate(${218-12*i*i} ${645+12*i*i})`}>
        <ellipse rx={22+i*7} ry="17" fill="url(#wkGlow)"/>
        <ellipse rx={8+i*2} ry={2+i*.5} fill="#efffff"/>
      </g>)}
    </g>)}
    {[[85,310],[578,257],[154,495],[655,368],[518,555]].map(([x,y],i)=><use key={x} className="twinkle41" href="#wkSpark" x={x} y={y} style={{animationDelay:-i*1.37+"s"}}/>)}
    <rect y="713" width="720" height="247" fill="url(#wkShade)"/>
  </svg>
});

function Palm(){
  return <g id="ptPalm">
    <path d="M-7 440Q64 144 0 0Q83 149 23 440Z" fill="url(#ptBark)"/>
    {[-160,-124,-83,-48,-10,22,59,93,132,161].map((a,i)=><g key={a} transform={`rotate(${a}) scale(${.68+.1*(i%4)})`}>
      {range(24).map(j=>{
        const t=j/24,x=220*t,y=-210*t+300*t*t;
        const h=Math.sin(t*Math.PI)*42+8;
        return <path key={j} d={`M${x} ${y}q8 19 ${h*.33} ${h}q5 -19 -2 -${h}q15 -3 ${h*.72} ${-h*.58}q-20 1 -${h*.72+8} ${h*.58}Z`} fill={i%2?"#285452":"#376b62"}/>
      })}
      <path d="M0 0Q110 -105 220 90" stroke="#234946" fill="none" strokeWidth="5"/>
    </g>)}
  </g>
}
export const PortraitRoom=memo(function PortraitRoom(){
  const rand=sky(300);
  return <svg className="room41 portrait41" viewBox="0 0 720 960" preserveAspectRatio="none" focusable="false">
    <defs>
      <Ramp id="ptSky" stops={["#6aaee8","#9fd9f8","#ffe1cb","#fff2cb"]}/>
      <Ramp id="ptWater" stops={["#5eafb9","#8fdfda","#e7f8dd"]}/>
      <Ramp id="ptWall" horizontal stops={["#ad644b","#ffbea1","#ffe6c9","#ffc29f","#b7644e"]}/>
      <Ramp id="ptGold" horizontal stops={["#985732","#ffdc94","#b37237","#fff5cf","#b07940"]}/>
      <Ramp id="ptBark" horizontal stops={["#573f37","#9d6847"]}/>
      <Ramp id="ptFloor" stops={["#ffecdc","#eebfa2","#af6856"]}/>
      <Ramp id="ptFade" stops={["#56261b00","#391812ac"]}/>
      <Light id="ptSun" color="#fffde2"/><Light id="ptShade" color="#6b331e"/>
      <clipPath id="ptWindow"><path d="M65 651V357a295 285 0 0 1 590 0V651Z"/></clipPath>
      <filter id="ptBlur"><feGaussianBlur stdDeviation="2.5"/></filter>
      <Palm/>
      <path id="ptCloud" fill="#fff9ee" d="M0 0q17 -13 34 -10q19 -37 55 -19q57 -77 103 -10q36 -10 47 21q34 0 44 18Z"/>
      <g id="ptBulb"><circle r="17" fill="url(#ptGold)"/><circle r="39" fill="url(#ptSun)" opacity=".84"/><circle r="13" fill="#fffef6"/></g>
    </defs>
    <rect width="720" height="960" fill="url(#ptWall)"/>
    <path d="M-60 348L470 0H720V64L0 535ZM0 599L720 130V164L0 650Z" fill="#ffeccc" opacity=".48"/>
    <path d="M65 652V357a295 285 0 0 1 590 0V652" fill="none" stroke="#ffe7c9" strokeWidth="60"/>
    <path d="M65 652V357a295 285 0 0 1 590 0V652" fill="none" stroke="url(#ptGold)" strokeWidth="32"/>
    <path d="M65 652V357a295 285 0 0 1 590 0V652" fill="none" stroke="#ae6c4d" strokeWidth="18"/>
    <g clipPath="url(#ptWindow)">
      <rect width="720" height="540" fill="url(#ptSky)"/>
      <circle cx="520" cy="320" r="220" fill="url(#ptSun)"/>
      <circle cx="520" cy="320" r="42" fill="#fffbe4"/>
      <g className="cloud41" opacity=".73">
        <use href="#ptCloud" transform="translate(2 337) scale(.9 .7)"/>
        <use href="#ptCloud" transform="translate(432 380) scale(1.1 .47)"/>
        <use href="#ptCloud" transform="translate(204 194) scale(.5 .33)"/>
      </g>
      <path d="M17 468Q120 356 262 452T511 442T732 405V520H17Z" fill="#e7a796"/>
      <path d="M0 441Q103 404 165 451T370 499Q550 498 721 401V516H0Z" fill="#987999"/>
      <rect y="504" width="720" height="160" fill="url(#ptWater)"/>
      <path d="M0 505H720" stroke="#fff6e0" strokeWidth="4"/>
      {range(102).map(i=><rect key={i} x={i%2?rand()*720:460+rand()*130} y={509+rand()*132} width={rand()*36} height={rand()*3} fill="white" opacity={.28+rand()*.7}/>)}
      <g className="sail41" transform="translate(153 538)">
        <path d="M0 0h52l-9 8H9Z" fill="#975d54"/><path d="M2 -4h23v-51Zm27 -43v43h17Z" fill="#fff9e6"/>
      </g>
      <g fill="none" stroke="#796581" strokeLinecap="round" strokeWidth="3">
        <path d="M405 190q12 -2 21 7q4 -11 19 -14M444 214q9 0 15 7q5 -9 15 -9"/>
      </g>
      <g filter="url(#ptBlur)">
        <use href="#ptPalm" transform="translate(86 272) rotate(8) scale(.83)"/>
        <use href="#ptPalm" transform="translate(625 228) rotate(-6) scale(-.82 1.03)"/>
      </g>
      <path d="M130 0H265L20 470V230ZM635 0H685L407 651H357Z" fill="white" opacity=".11"/>
    </g>
    <path d="M0 630H720V960H0Z" fill="url(#ptFloor)"/>
    <path d="M0 630H720V650H0Z" fill="#fff3de"/>
    <path d="M0 650H720V660H0Z" fill="url(#ptGold)"/>
    <path d="M461 661H592L121 960H0ZM646 661H681L254 960H202Z" fill="#fff5ce" opacity=".45"/>
    {range(2).map(side=><g key={side} transform={mirror(side)}>
      {[335,423,511,599].map(y=><use key={y} href="#ptBulb" x="30" y={y}/>)}
      <path d="M-5 75Q54 114 122 58L234 -4H0Z" fill="#fff4dc" opacity=".3"/>
      <path d="M0 744H720" stroke="#ffeedc" opacity=".45"/>
    </g>)}
    <g transform="translate(56 726)">
      {range(11).map(i=><g key={i} transform={`rotate(${-78+i*15}) scale(${.6+rand()*.65})`}>
        <path d="M0 0Q-41 -63 7 -146Q43 -71 0 0" fill={["#215353","#326b5f","#549378"][i%3]}/>
        <path d="M0 0L7 -140" stroke="#a6c78f" opacity=".58" strokeWidth="2"/>
      </g>)}
      <path d="M-55 -10H55L37 79H-37Z" fill="url(#ptWall)"/>
      <path d="M-55 -9H55" stroke="url(#ptGold)" strokeWidth="9"/>
    </g>
    <ellipse className="contact41" cx="360" cy="747" rx="165" ry="29" fill="url(#ptShade)" opacity=".6"/>
    <rect width="720" height="215" y="745" fill="url(#ptFade)"/>
  </svg>
});
