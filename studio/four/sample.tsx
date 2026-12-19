import {useId} from 'react'
import {createRoot} from 'react-dom/client'
import {Four} from './studio'

const colors=['#ffe617','#e2e3df','#535867','#ae9bfc','#59bfad','#ff6847','#408ae8','#e89cad','#b29975','#9fcd47','#cb3757','#7baabd']
const names={
 outerwear:['Circuit 04','Alpine shell','Night shift','Orchid varsity','Sea glass','Pit lane','Team blue','Cherry bloom','Dune','Lime club','Crimson','Glacier'],
 bottom:['Graphite cargo','Bone utility','Midnight','Lilac jogger','Forest','Fire track','Indigo denim','Rose','Desert','Acid wash','Clay','Pale denim'],
 footwear:['Cloud 01','Blacktop','Sprint','Violet','Mint','Race day','Blue line','Bubblegum','Canvas','Volt','Cherry','Powder'],
 hat:['Onyx cap','No cap','Tour cap','Lavender','Green club','Speedway','Ocean','Blush','Sandstone','Lime','Redline','Sky'],
 glasses:['Jet shades','No glasses','Amber lens','Violet lens','Mint lens','Ember lens','Deep blue','Rose lens','Coffee lens','Citrus lens','Berry lens','Sky lens']
}
const rows=Object.fromEntries(Object.entries(names).map(([k,v])=>[k,v.map((name,id)=>({id,name}))]))
function Art({v,part}){
 const id=useId().replace(/:/g,'')
 const fill=(s)=>'url(#'+id+s+')'
 const a=v.outerwear,b=v.bottom,f=v.footwear,h=v.hat,g=v.glasses
 const tint=(k,base)=>v[k+'_tone1']==null?base:'#'+v[k+'_tone1'].toString(16).padStart(6,'0')
 const ink='#16161f', coat=tint('outerwear',colors[a]),pants=tint('bottom',b===0?'#424451':colors[b]),shoe=tint('footwear',f===0?'#fbf9ea':f===1?ink:colors[f-2])
 const crop={outerwear:'38 134 244 204',bottom:'64 287 192 184',footwear:'44 435 230 74',hat:'50 -10 220 108',glasses:'58 80 204 62'}
 return <svg viewBox={crop[part]||'0 -4 320 525'} xmlns="http://www.w3.org/2000/svg" className="f-art" aria-hidden="true" strokeLinejoin="round" strokeLinecap="round">
 <defs>
 <linearGradient id={id+'s'} x2=".9" y2=".35"><stop stopColor="#fff" stopOpacity=".35"/><stop offset=".35" stopColor="#fff" stopOpacity="0"/><stop offset=".69" stopColor="#181022" stopOpacity=".04"/><stop offset="1" stopColor="#15101e" stopOpacity=".39"/></linearGradient>
 <linearGradient id={id+'l'} x2=".28" y2="1"><stop stopColor={g?colors[g-2]:'#505168'}/><stop offset="1" stopColor={ink}/></linearGradient>
 <radialGradient id={id+'skin'} cx=".38" cy=".33" r=".69"><stop stopColor="#ffc794"/><stop offset=".8" stopColor="#e79660"/><stop offset="1" stopColor="#b55a39"/></radialGradient>
 </defs>
 {(!part||part==='bottom')&&<g stroke={ink} strokeWidth="4">
 <path fill={pants} d="M101 291h118l15 75-1 29 6 37-6 25-62 1-11-95-11 95-61-1-6-27 6-39-3-26Z"/>
 {[0,1].map(t=><g key={t} transform={t?'translate(320) scale(-1 1)':''}>
 <path fill={fill('s')} stroke="none" d="M101 293h59v68l-11 95H88l-5-26 5-39-3-26Z"/>
 <path d="M91 441l57 3-1 14H91Z" fill={ink}/>
 <path d="M90 326l17 8 29-17M90 424l34 9-33 3M149 405l-17 7 16 3" fill="none" opacity=".5"/>
 {b%2===0?<><path d="M84 355l41 5-3 42-40-6Z" fill={pants}/><path d="M84 355l41 5-1 13-42-5Z" fill={fill('s')}/><path d="M93 378l11 2" stroke="#ddd" strokeWidth="3"/></>:<path d="M100 337l-3 45 4 30-4 16" fill="none" stroke="#fff" strokeWidth="6" opacity=".7"/>}
 </g>)}</g>}
 {(!part||part==='footwear')&&[0,1].map(t=><g key={t} transform={t?'translate(320) scale(-1 1)':''} stroke={ink} strokeWidth="4">
 <path fill={shoe} d="M91 450q6-9 20 3l30 2 7 28q1 13-24 14H69q-15-1-9-16 3-7 21-14Z"/>
 <path d="M61 481q41 6 86-2l2 13q-6 8-74 7-21 0-14-18Z" fill="#ecece9"/>
 <path d="M81 468l21 4m-15-11 21 4" fill="none"/><path fill={f===0?'#bbbcc4':'#fff'} d="M104 478l19-19 18 8-21 11Z" stroke="none"/>
 </g>)}
 {!part&&<g fill={fill('skin')} stroke={ink} strokeWidth="4"><path d="M137 135h46v55h-46Z"/><path d="M63 282q-10 19 6 31 13 9 21-6l2-22ZM257 282q10 19-6 31-13 9-21-6l-2-22Z"/></g>}
 {(!part||part==='outerwear')&&<g stroke={ink} strokeWidth="4">
 <path d="M105 172Q92 130 160 150Q229 129 215 172L166 220Z" fill={ink}/>
 {[0,1].map(t=><g key={t} transform={t?'translate(320) scale(-1 1)':''}>
 <path d="M120 164Q76 164 68 204L49 268 60 292 93 299 112 246Z" fill={a%3===0?coat:a%3===1?'#eeeef5':coat}/>
 <path d="M120 164Q76 164 68 204L49 268 60 292 93 299 112 246Z" fill={fill('s')}/>
 <path d="M70 201l37 12-5 18-37-13Z" fill={ink}/><path d="M67 209l38 12" stroke="white" strokeWidth="3"/>
 <path d="M56 276l38 9-4 14-32-6Z" fill={ink}/>
 <path d="M67 241l21 10-20 2m6 14 18-5" strokeWidth="3" opacity=".47" fill="none"/>
 </g>)}
 <path fill={coat} d="M101 182l20-26 39 25 39-25 20 26 9 84-4 38q-65 17-128 0l-4-38Z"/>
 <path fill={fill('s')} stroke="none" d="M101 182l20-26 39 25 39-25 20 26 9 84-4 38q-65 17-128 0l-4-38Z"/>
 <path d="M98 298q67 12 124 0l1 11q-64 12-126 0Z" fill={ink}/>
 <path d="M102 176l20-20 38 25-21 20ZM218 176l-20-20-38 25 21 20Z" fill={coat}/>
 <path d="M160 182v124M107 277l24-21m83 21-24-21" fill="none"/>
 <path d="M114 208h30v12h-30Z" fill={ink}/><path d="M119 214h14" stroke="#fff" strokeWidth="3"/>
 <text x="172" y="240" fontSize="37" fontStyle="italic" fontWeight="900" strokeWidth="1" fill={ink} fontFamily="Arial,sans-serif">{['04','07','88'][a%3]}</text>
 <path d="M99 283q58 14 122 0" stroke="#fff" opacity=".6" fill="none"/>
 </g>}
 {!part&&<g stroke={ink} strokeWidth="4">
 <ellipse cx="160" cy="86" rx="77" ry="69" fill="#24212a"/>
 <path d="M102 102q-27-23-25 3 4 26 25 18M218 102q27-23 25 3-4 26-25 18" fill="#df855b"/>
 <path d="M96 82C96 18 223 18 224 82l-4 40q-4 43-60 48-57-4-61-47Z" fill={fill('skin')}/>
 <path d="M113 88l27-5m40 0 27 5" strokeWidth="7"/>
 {[129,191].map(x=><g key={x}><ellipse cx={x} cy="105" rx="14" ry="12" fill="#fff"/><ellipse cx={x} cy="105" rx="7" ry="9" fill={ink}/><circle cx={x-2} cy="102" r="3" stroke="none" fill="#fff"/></g>)}
 <path d="M160 115l-6 9 10 1" stroke="#9a543b" strokeWidth="3" fill="none"/>
 <path d="M140 136q19 6 42-3-14 25-42 3Z" fill="white" strokeWidth="3"/>
 <path d="M85 114v13m150-13v13" stroke="white" strokeWidth="6"/>
 {[95,111,129,148,166,187,204,220].map((x,i)=><circle key={x} cx={x} cy={i===0||i===7?73:60+i%3*4} r="16" fill="#26232c" stroke="none"/>)}
 </g>}
 {(!part||part==='hat')&&h!==1&&<g stroke={ink} strokeWidth="4">
 <path d="M87 68Q86 11 157 8 218 7 232 58l-12 16Q159 53 87 68Z" fill={h?colors[h-2]:'#30303b'}/>
 <path d="M87 68Q86 11 157 8 218 7 232 58l-12 16Q159 53 87 68Z" fill={fill('s')}/>
 <path d="M87 65Q132 41 220 60l33 12q-2 14-64 6-56-13-102-8Z" fill={h?colors[h-2]:'#282730'}/>
 <path d="M150 27h11l-6 16h15l-3 8h-26Z" stroke="none" fill="#fffc00"/>
 </g>}
 {(!part||part==='glasses')&&g!==1&&<g stroke={ink} strokeWidth="6" fill={fill('l')}>
 <path d="M91 94l139 1"/>{[0,1].map(t=><g key={t} transform={t?'translate(320) scale(-1 1)':''}>
 <path d="M98 94q25-7 56 1-2 30-24 29-28 2-32-30Z"/><path d="M107 99l25-2" stroke="#fff" strokeWidth="3" opacity=".56"/>
 </g>)}</g>}
 </svg>
}
createRoot(document.getElementById('preview')!).render(<Four Art={Art} rows={rows} initial={{outerwear:0,hat:0,glasses:0,bottom:0,footwear:0}} change={(v,k,id,locks,tones={})=>{
 const out={...v,[k]:id}
 if(v[k]!==id)delete out[k+'_tone1']
 return {...out,...tones}
}} swatches={k=>['outerwear','bottom','footwear'].includes(k)?colors.map(c=>({primary:parseInt(c.slice(1),16),values:{[k+'_tone1']:parseInt(c.slice(1),16)}})):[]} recolor={(v,k,t)=>({...v,...t})} scope="sample"/>)
