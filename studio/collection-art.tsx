// Art is rendered both in React and as cached server templates. Scope all
// paint servers to the instance and keep the composition deterministic.
const copies=(n,draw)=>Array.from({length:n},(_,i)=>draw(i));
const star="M0-9Q1-1 7 0Q1 1 0 9Q-1 1-7 0Q-1-1 0-9";
const rainbow=["#ff419b","#ff883c","#fffa85","#43ffc8","#32dfff","#a67aff","#ff63d3"];
function Paint({id,colors,vertical=false}){
 return <linearGradient id={id} x2={vertical?0:1} y2={vertical?1:.36}>
  {colors.map((c,i)=><stop key={i} offset={i/(colors.length-1)} stopColor={c}/>)}
 </linearGradient>
}
function random(seed){
 return i=>{
  let n=Math.imul(seed+i,0x45d9f3b);
  n=Math.imul(n^(n>>>16),0x45d9f3b);
  return ((n^(n>>>16))>>>0)/4294967296;
 };
}
function Flower({ink,centre}){
 return <g>{copies(5,i=><path key={i} transform={"rotate("+72*i+")"} d="M0 1C-12-8-5-15 0-11C6-15 11-7 0 1" fill={ink} stroke="white" strokeWidth=".65"/>)}<circle r="3" fill={centre}/></g>
}
export function ArtScene({art,id}){
 const {f,v,seed,dark,mid,light,accent,sky=dark}=art;
 const rand=random(seed+v*172),url=k=>"url(#"+id+k+")";
 const royal=f===13,city=f===3||f===12,space=f===0||royal;
 const x=royal?270:f===11?220:260+Math.floor(rand(5)*72),y=royal?68:54+v*2;
 const alpine=[1,5,6,10].includes(f);
 const beam=url("beam"),night=url("night");
 const place=(name,x,y,s=1,key=0)=><use key={key} href={"#"+id+name} transform={"translate("+x+" "+y+") scale("+s+")"}/>;
 return <svg aria-hidden="true" className={"scene27 collection30"+(royal?" prism29":"")} viewBox="0 0 500 160" preserveAspectRatio="xMidYMid slice">
 <defs>
  <Paint id={id+"sky"} colors={[sky,mid,light]} vertical/>
  <Paint id={id+"beam"} colors={royal?rainbow:[accent,"white",light,mid,accent]}/>
  <Paint id={id+"night"} colors={[mid,dark,"#060616"]} vertical/>
  <Paint id={id+"sun"} colors={["#fff",light,accent]} vertical/>
  <radialGradient id={id+"glow"}><stop stopColor={light}/><stop offset="1" stopColor={light} stopOpacity="0"/></radialGradient>
  <pattern id={id+"stars"} width="123" height="74" patternUnits="userSpaceOnUse">
   {copies(20,i=><circle key={i} cx={rand(i)*123} cy={rand(i+31)*74} r={i%5?.6:1.2} fill={i%2?"white":light}/>)}
  </pattern>
  {city&&<pattern id={id+"windows"} width="18" height="22" patternUnits="userSpaceOnUse"><path d="M1 0h4v2H1zM7 4h10v2H7zM2 12h9v2H2z" fill={accent}/><path d="M14 9h3v2h-3zM7 17h4v3H7z" fill={light}/></pattern>}
  {[4,5,6,7,10].includes(f)&&<g id={id+"tree"}><path d="M0-65L-10-41l5-2-12 19 8-2-15 23 22-4v9h4v-9l22 4-16-23 9 2L5-43l6 2Z" fill={dark}/><path d="M0-65l-10 24 11-6-5 1zM-5-42l-12 18 16-7-8 1zM-9-25L-24-3-5-15l-9 2z" fill={f===6?"white":light} opacity=".7"/></g>}
  {(f===8||f===9)&&<g id={id+"palm"} fill={dark}><path d="M-7 0Q5-41-15-87Q10-55 4 0"/>{copies(7,i=><path key={i} transform={"translate(-14 -84) rotate("+(i*43-215)+")"} d="M0 0Q19-24 49 9L31-1l3 6-11-8 2 4Z"/>)}</g>}
  {f===11&&<g id={id+"petal"}><Flower ink={url("sun")} centre="#ff5183"/></g>}
 </defs>
 <rect width="500" height="160" fill={url("sky")}/>
 <circle cx={x} cy={y} r="132" fill={url("glow")} opacity=".8"/>
 <path fill={url("stars")} d="M0 0H500V120H0Z"/>
 <g className="tw27" fill="white">{copies(10,i=><path key={i} d={star} transform={"translate("+rand(22+i)*500+" "+rand(48+i)*92+") scale("+(.24+rand(i)*.54)+")"}/>)}</g>
 {space&&<g className="meteor32" fill="white"><path d="M167 63L280 15 169 66ZM404 38L473 9 405 40Z"/></g>}
 {space?<g transform={"translate("+x+" "+y+") rotate(-13)"}>
  <circle r="55" fill="none" stroke={beam} strokeWidth="2"/>
  <circle r="48" fill={royal?dark:night} stroke={beam} strokeWidth="6"/>
  <circle r="46" fill="none" stroke="white" strokeWidth="1.5"/>
  <g className="spin29"><circle r="67" fill="none" stroke="white" strokeDasharray="70 7 2 12" opacity=".65"/><circle cx="67" r="5" fill={light}/><path transform="translate(-67 0)" fill="white" d={star}/></g>
  <ellipse rx="155" ry="13" fill="none" stroke={beam} strokeWidth="6"/>
  <ellipse rx="208" ry="19" fill="none" stroke={beam} strokeWidth="1.5"/>
  <path d="M-45 2A45 45 0 0 1 45 2" fill={royal?dark:night}/>
  {royal?<path className="tw27" d="M-207 0Q-48-2-39-10Q0-46 39-10Q48-2 207 0Q50 7 31 1Q0-15-31 1Q-50 7-207 0" fill={beam}/>:<path d="M-42-4Q-2-14 37-24M-31-23Q0-23 27-33" fill="none" stroke={light} opacity=".45" strokeWidth="4"/>}
  <path d="M-224 0L0 4 224 0 0 7Z" fill="white"/>
 </g>:<g><circle cx={x} cy={y} r="42" fill={url("sun")}/><circle cx={x} cy={y} r="48" fill="none" stroke="white" opacity=".45"/>
 {f===9&&copies(6,i=><rect key={i} x={x-43} y={y+5+i*6} width="86" height={1+i*.53} fill={mid}/>)}</g>}
 {f===10&&<g className="aur27">{copies(10,i=><path key={i} transform={"translate(0 "+(-i*5)+")"} fill="none" stroke={i<4?accent:light} strokeWidth="6" opacity={.6-i*.06} d="M-65 21C113 167 66-49 212 41S359-14 536 17"/>)}</g>}
 {f===2?<g fill="none" stroke={beam}>
 {copies(9,i=><path key={i} transform={"translate(250 80) scale("+(1+i*.14)+")"} d="M-120 0L0-67 120 0 0 67ZM-180 0L-85-30-55 0-85 30ZM180 0L85-30 55 0 85 30Z" strokeWidth={i%3?.6:2}/>)}
 <path d="M200 66L225 42H275L300 66 250 122Z" fill={night} strokeWidth="4"/><path d="M200 66H300M225 42L250 122 275 42 250 66 225 42" fill={beam}/>
 </g>:<>
 {alpine&&<>
 <path d="M0 102L86 46 132 82 174 61 237 104 353 62 377 75 433 33 500 81V125H0Z" fill={mid} opacity=".8"/>
 <path d="M0 88L52 47 96 74 162 39 205 80 220 70 270 107 333 80 350 89 417 46 500 88V122H0Z" fill={night}/>
 <path d="M52 47L96 74 69 64 73 71ZM162 39L205 80 177 60 179 70 150 53 121 62ZM417 46L371 84 382 68 350 89Z" fill={beam} opacity=".88"/>
 </>}
 {(f===9||f===8||f===11)&&<>
 <path d="M0 91Q52 71 98 92T214 92T350 96T500 70V113H0Z" fill={mid} opacity=".64"/>
 <path d="M0 101Q75 76 135 99T270 107Q370 110 436 89L500 83V113H0Z" fill={night}/>
 <path d="M0 112H500" stroke={light} strokeWidth="2"/>
 </>}
 {f===9&&<g fill={dark}>{copies(22,i=><rect key={i} x={85+i*6} y={101-rand(36+i)*23} width="5" height="34"/>)}</g>}
 {f===7&&<path d="M0 117V93Q118 74 159 98T287 93Q387 78 500 108V118Z" fill={dark}/>}
 {f===4&&<path d="M0 121V83Q105 65 212 103T500 67V124Z" fill={night}/>}
 <rect y="112" width="500" height="48" fill={night}/>
 <ellipse cx={x} cy="123" rx="120" ry="40" fill={url("glow")} opacity=".55"/>
 </>}
 <g className="surf27" fill={beam}>{copies(22,i=><rect key={i} x={x-95+rand(70+i)*158} y={114+rand(i)*44} width={6+rand(i+33)*64} height={i%3?1:2} rx="1"/>)}</g>
 {city&&<>
 {copies(20,i=>{
 const h=18+rand(i)*68;
 return <g key={i} transform={"translate("+i*26+" "+(115-h)+")"}><path d={"M4 0V-12H7V0H20V"+h+"H0V0Z"} fill={dark}/><rect width="19" height={h} fill={url("windows")}/><path d={"M0 0V"+h} stroke={light}/></g>
 })}
 {f===3?<g stroke={accent} fill={dark}><rect y="115" width="500" height="45"/>{copies(13,i=><path key={i} d={"M250 108L"+(i*80-230)+" 160"}/>)}<path d="M0 118H500M0 124H500M0 134H500M0 150H500" stroke={light}/></g>:<>
 <path d="M0 120H500V128H0ZM71 128h14v32H71ZM387 128h14v32H387Z" fill={dark}/>
 <g className="train27"><path d="M0 120V93H188L222 115V120Z" fill={night} stroke={light}/><path d="M0 113H215" stroke={accent} strokeWidth="3"/>{copies(11,i=><rect key={i} x={5+i*17} y="97" width="13" height="10" rx="2" fill={url("sun")}/>)}<path d="M215 115L300 109V119Z" fill="white" opacity=".5"/></g>
 <path d="M0 28Q265 80 500 21M0 17Q210 68 500 10M120 0V160M461 0V160" stroke={dark} strokeWidth="3" fill="none"/>
 </>}
 </>}
 {f===1&&<g transform={"translate("+x+" 0)"}>
 <path d="M-170 123L-74 89-18 42H17L69 91 194 129Z" fill={night}/>
 <path d="M-80 103L-30 67-39 70-18 42H17L53 85 13 54 32 96 1 58-13 87-6 59Z" fill={url("sun")}/>
 <path className="flame27" d="M-18 42Q-11 23-43 16L-7 28 2 0 9 31 40 11 17 42Z" fill={accent}/><ellipse cy="42" rx="19" ry="4" fill="white"/>
 </g>}
 {[4,5,6,7,10].includes(f)&&copies(14,i=>place("tree",i<7?i*26:500-(i-7)*21,123+rand(i)*42,(f===4?1.6:.85)*(.5+rand(i+62)),i))}
 {[5,6,7].includes(f)&&<g transform={"translate("+(x-88)+" 111)"}>
 {copies(f===6?1:3,i=><g key={i} transform={"translate("+(i*26)+" 0) scale(1 "+(i===1?1.34:.85)+")"}><path d="M-17 0V-33H-24L0-65 24-33H17V0Z" fill={dark} stroke={light}/><path d="M-10-25h6v9h-6zM5-25h6v9H5zM-4 0v-12h8V0" fill={accent}/><path d="M-24-33L0-65 24-33 0-55Z" fill="white"/></g>)}
 </g>}
 {f===7&&<g transform={"translate("+(x-61)+" 54)"} fill={dark} stroke={accent}>
 <path d="M-18 0L-6-30 2-13 6-24 17 2ZM-60 31L-51-8-34 28Z"/>
 <path d="M-4-12h4v7h-4Z" fill={accent}/></g>}
 {f===5&&<g className="float27" fill={dark} stroke={light}><path d="M255 70Q334 76 302 15Q333 22 339 57Q360 17 400 15Q369 29 376 53Q353 42 342 66L372 54 367 46 390 57 384 64 371 62Q338 88 310 71Q270 86 255 70"/></g>}
 {f===6&&<><path d="M0 0Q250 62 500 0" fill="none" stroke={dark} strokeWidth="2"/>{copies(16,i=><circle key={i} className={i%2?"tw27":""} cx={i*32} cy={36-((i-8)**2)/2} r="4" fill={i%2?accent:light}/>)}<path d="M0 119Q90 105 208 160H0M500 130Q425 129 365 160H500" fill="white"/></>}
 {f===7&&<g className="rise27" fill={dark}>{copies(6,i=><path key={i} d="M-23-7Q-11-11 0 1Q10-13 23-8Q11-4 13 3Q4 0 0 10Q-5 0-14 3Q-11-4-23-7" transform={"translate("+(250+rand(i)*145)+" "+(13+rand(i+17)*54)+") scale("+(.45+rand(75+i)*.65)+")"}/>)}</g>}
 {f===4&&<>
 <path d="M0 0H500V45Q404 4 415 90L398 59 342 36 394 45 422 14Q260 27 196 3L138 34 120 25 94 76 65 32 0 66Z" fill={dark}/>
 {copies(14,i=><g key={i} transform={"translate("+rand(i)*500+" "+rand(i+11)*135+")"} className={i%2?"tw27":"rise27"}><circle r="15" fill={url("glow")}/><circle r="2" fill="white"/></g>)}
 </>}
 {(f===8||f===9)&&<>
 {place("palm",81,143,1.26)}{place("palm",35,151,.8)}{place("palm",452,148,1.43)}{place("palm",412,141,.78)}
 <path d="M0 115Q94 126 183 160H0M500 113Q426 128 338 160H500" fill={dark}/>
 {f===8&&<g className="float27"><path d="M273 116L306 60V116ZM310 80L335 116H310Z" fill="white"/><path d="M267 119H340L324 129H281Z" fill={dark}/></g>}
 <path d="M188 38q7-2 13 6 4-10 14-10M220 56q5-3 9 4 5-9 11-6" fill="none" stroke={dark} strokeWidth="2"/>
 </>}
 {f===11&&<>
 <path d="M0 93L72 30 33 0 118 18 212 0 82 39 0 126M500 0V100L429 34 318 7 435 20 464 0Z" fill={dark}/>
 <path d="M308 61Q355 69 404 61L396 71H316ZM318 78H393V83H318ZM325 114V70H333V114ZM378 114V70H386V114Z" fill={dark}/>
 {copies(24,i=>place("petal",i%2?rand(i)*176:500-rand(i)*153,rand(i+63)*38-4,.56+rand(i+32),i))}
 </>}
 {royal&&<g fill="none" stroke={beam}>{copies(5,i=><path key={i} className="wave32" style={{animationDelay:-i*.65+"s"}} opacity={.85-i*.13} strokeWidth={1+i*.45} d={"M-20 "+(72+i*12)+"Q120 -20 246 "+(90+i*5)+"T530 38"}/>)}</g>}
 {royal&&copies(14,i=><path key={i} transform={"translate("+(i<7?i*24:500-(i-7)*19)+" 162) rotate("+(rand(i)*48-24)+") scale(1 "+(.25+rand(i))+")"} d="M-22 0L-16-43 0-79 16-43 22 0 0-79 0 0Z" fill={beam} stroke={dark}/>)}
 {[1,6,11,12].includes(f)&&copies(12,i=><g key={i} transform={"translate("+rand(i+55)*490+" 0)"}><path className={f===1?"driftArt emberArt":"driftArt"} style={{animationDelay:-rand(i)*7+"s"}} d={f===12?"M0 0l-5 19 3-2Z":f===11?"M0 0Q13-5 6 6Q-3 7 0 0":"M-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0"} fill={f===1?accent:"white"}/></g>)}
 </svg>
}

export function ArtFrame({art,id}){
 const {m,v,seed,dark,mid,light,accent}=art;
 const rand=random(seed+v*241),royal=m===14;
 const ink="url(#"+id+"edge)",foil="url(#"+id+"foil)",gem="url(#"+id+"gem)";
 const wing=[5,9,14].includes(m),fire=m===1||m===12,ice=m===6||m===13,petals=m===4||m===11;
 const orbit=(angle,r,scale=1)=>"rotate("+angle+") translate(0 "+(-r)+") scale("+scale+")";
 const sides=draw=>[1,-1].map(side=><g key={side} transform={"scale("+side+" 1)"}>{draw(side)}</g>);
 const jewel=(angle,r,s=1,key=0)=><use key={key} href={"#"+id+"cut"} transform={orbit(angle,r,s)}/>;
 return <svg className={"orn27"+(royal?" prism29":"")} aria-hidden="true" viewBox="-70 -70 140 140">
 <defs>
  <Paint id={id+"edge"} colors={royal?rainbow:[mid,light,"white",accent,mid,light]}/>
  <Paint id={id+"foil"} colors={royal?rainbow:[light,"white",light,mid,dark]} vertical/>
  <Paint id={id+"gem"} colors={[accent,"white",accent,mid]} vertical/>
  <g id={id+"cut"} strokeLinejoin="round">
   <path d="M0-13L8-2 0 11-8-2Z" fill={foil} stroke={light} strokeWidth="1.4"/>
   <path d="M0-13L-8-2 0 2 8-2Z" fill={gem}/><path d="M0 11L8-2 0 2Z" fill={mid}/>
   <path d="M0-13L-8-2 0 2-4-2Z" fill="white"/>
  </g>
  {petals&&<g id={id+"bloom"}><Flower ink={foil} centre={accent}/></g>}
 </defs>
 <circle r="46" fill="none" stroke={dark} strokeWidth="6"/>
 <circle r="46" fill="none" stroke={ink} strokeWidth={fire?7:4}/>
 <circle r="43" fill="none" stroke="white" strokeWidth="1" opacity=".86"/>
 <g className="spin29">
  <circle r="49" fill="none" stroke={ink} strokeWidth={m===3?5:1.6} strokeDasharray={(15+v*3)+" 6 3 4"}/>
  {copies(m===0?6:3,i=><path key={i} d={star} fill="white" transform={orbit(rand(i)*360,49,.48+rand(i+12)*.45)}/>)}
 </g>
 {m===0&&<g transform="rotate(-24)">
  <path d="M-42-11C-110 8-12 32 53 10Q79 1 42-11Q95 1 48 15C-21 39-117 4-42-11" fill={ink}/>
  <g transform="translate(33 -35)"><circle r="14" fill={foil} stroke={light}/><path d="M-12-5C-50 10 44 12 12-5C56 13-54 17-12-5" fill={accent}/></g>
  <path d="M-50 17Q-29 14-37 36Q-21 25-31 12Z" fill={accent}/>
 </g>}
 {fire&&<g>{copies(m===1?11:7,i=><g key={i} transform={orbit(m===1?i*33:90+i*30,46,.78+rand(i)*.29)}>
  <g className="flame27" style={{animationDelay:-i*.24+"s"}}>
   <path d="M-17 5Q-1 3-10-14Q-2-12 0-6Q5-8 2-22Q19-12 10-3L17-8Q16 10-17 5" fill={foil} stroke={mid}/>
   <path d="M-11 5Q2 3-3-5L2 0 7-12Q14 5-11 5" fill={accent}/>
  </g>
 </g>)}{m===12&&sides(()=> <path d="M28-32Q53-46 42-54Q32-49 29-39L32-56Q12-47 19-35Z" fill={ink} stroke={mid}/>)}</g>}
 {(m===2||m===10||royal)&&<>
 {sides(()=> <g fill={foil} stroke={light} strokeWidth="1">
 {copies(6,i=><path key={i} transform={orbit(38+i*23,48,.86)} d="M0 6Q-17-4-4-16L0-4 7-9Q9-1 0 6"/>)}
 </g>)}
 {m===2?copies(8,i=>jewel(45*i,52,i%2?.74:1.15,i)):<g className="crown32">
 <path d="M-32-37L-35-56-17-47-14-60-7-48 0-66 9-48 16-60 18-47 35-56 31-36Q0-45-32-37" fill={foil} stroke={light} strokeWidth="1.8"/>
 <path d="M-31-39Q0-50 31-39" fill="none" stroke={dark} strokeWidth="3"/>
 {jewel(0,53,1.08)}{sides(()=>jewel(21,49,.48))}
 </g>}
 {m!==2&&jewel(180,51,1.14)}
 </>}
 {m===3&&<>
 {copies(4,i=><g key={i} transform={"rotate("+(i*90+v*5)+")"}>
 <path d="M-27-40L-16-55H19L26-45H12L7-50H-9L-14-41Z" fill={foil} stroke={light}/><path d="M-4-59H27L35-48" fill="none" stroke={accent} strokeWidth="3"/><circle cx="35" cy="-48" r="4" fill={light}/></g>)}
 <path d="M-35 36H-20L-27 45H-16L-41 62-34 49H-43Z" fill={accent}/>
 </>}
 {petals&&<>
 {sides(()=> <g>{copies(5,i=><path key={i} transform={orbit(45+i*25,48)} d="M0 2Q-14-12 6-16Q10-2 0 2" fill={i%2?accent:ink} stroke="white"/>)}</g>)}
 {(m===4?[53,90,135,204,241,311]:[20,46,75,142,169,201,229,283,311]).map((a,i)=><g key={i} transform={orbit(a,49,i%3===1?1.32:.85)}><use href={"#"+id+"bloom"} className="blossom27"/></g>)}
 {m===4&&<g className="crown32" fill={light} stroke={dark} strokeWidth="1.5">
 <path d="M-19-45Q-23-50-16-54C-19-65-6-67-4-59H4C6-67 19-65 16-54Q23-50 19-45Q0-38-19-45"/>
 {sides(()=> <><circle cx="10" cy="-56" r="2.4" fill={dark}/><ellipse cx="12" cy="-50" rx="3" ry="1.8" stroke="none" fill={accent}/></>)}
 <path d="M-5-51Q0-46 5-51" fill="none"/></g>}
 </>}
 {wing&&<>
 {sides(()=> <g className="pinion32" stroke={light} strokeLinejoin="round">
 {royal?<g>
 <path d="M40 1L64-41 58-9 68-18 61 7 67 3 48 28 38 19Z" fill={ink}/>
 <path d="M42 16L64-41 53-3 68-18 49 16 61 7 41 26Z" fill={dark}/>
 <path d="M44 10L60-26 48 11 62-8 44 17Z" fill="white"/>
 </g>:m===5?<path d="M42 18Q53-5 35-39Q54-32 56-11L60-27Q76 8 42 28Q51 19 53 3Z" fill={foil}/>:
 copies(4,i=><path key={i} transform={"rotate("+(-i*13)+" 40 5)"} d="M39 25C66 16 69-7 63-23Q59-10 48-8Q42 8 39 25" fill={foil} stroke={mid} strokeWidth="1.2"/>)}
 <path d="M32 31Q50 17 52 0Q64 7 46 29L51 27Q49 36 32 31" fill={ink}/>
 {jewel(109,48,.66)}
 </g>)}
 {m===9&&<g className="crown32"><ellipse cy="-54" rx="28" ry="6" fill="none" stroke={ink} strokeWidth="4"/><path transform="translate(12 -59)" d={star} fill="white"/></g>}
 {m===5?<path d="M-16 44L-6 51-10 63 0 55 8 65 6 51 16 44Q8 27-5 37L3 39Z" fill={foil} stroke={accent}/>:m===9&&jewel(180,49)}
 </>}
 {ice&&<g className="ice27">
 {copies(m===6?12:9,i=>jewel(m===6?i*30:80+i*25,49,i%3===1?1.23:.72,i))}
 {m===13&&<g stroke="white" strokeWidth="2.4" transform="translate(0 -47)">{copies(6,i=><path key={i} transform={"rotate("+60*i+")"} d="M0 0V-18M-6-15L0-9 6-15" fill="none"/>)}</g>}
 </g>}
 {m===7&&sides(side=><g transform={"translate(43 "+(side>0?23:-20)+") rotate(23)"}><g className="float27">
 <path d="M-13 16V-3A13 13 0 0 1 13-3V16L5 11 0 16-6 11Z" fill={foil} stroke={light}/><path d="M-6-6V1M5-6V1" stroke={dark} strokeLinecap="round" strokeWidth="4"/><circle cy="5" r="2" fill={dark}/></g></g>)}
 {m===8&&copies(3,i=><g key={i} transform={"rotate("+120*i+")"}><path d="M-44-18Q-26-60 1-56Q19-52 14-37Q9-45 1-40Q-17-47-44-18" fill={foil} stroke={light}/><path d="M-22-45Q3-65 14-37Q12-54-8-49" fill="white"/><circle className="rise27" cx="-18" cy="-53" r="4" fill={accent}/></g>)}
 {royal&&<g>
   <g className="gem32" stroke="white" strokeWidth=".8" strokeLinejoin="round">
     <path d="M-23-61L-10-54 0-68 10-54 23-61 17-42Q0-48-17-42Z" fill={foil}/>
     <path d="M0-68L7-55 0-46-7-55Z" fill={dark}/><path d="M0-66V-48L6-55Z" fill={ink}/>
   </g>
   {copies(10,i=><circle key={i} className="dust32" style={{animationDelay:-i*.37+"s"}} r={i%2?1.5:1} cx={Math.sin(i*.63)*59} cy={Math.cos(i*.63)*55} fill="white"/>)}
 </g>}
 <g className="tw27" fill="white">{copies(6,i=><path key={i} transform={orbit(i*60+rand(i+28)*35,56,i%2?.55:.94)} d={star}/>)}</g>
 </svg>
}
