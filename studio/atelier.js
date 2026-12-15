import {sets,emblem} from "./series";

export function daybook(set,opened,action){
 const recent=[...opened].reverse().filter(i=>i!==set).slice(0,3);
 const title=recent.length?"Recently opened":"Up next";
 if(!recent.length)recent.push(...[1,2,3].map(i=>(set+i)%sets.length));
 return `<div class="register"><label>Prints filed <b>${opened.size*10} / ${sets.length*10}</b>
 <progress max="${sets.length}" value="${opened.size}"></progress></label>
 <small>${title}</small><div class="queue">
 ${recent.map(i=>action("benchPack:"+i,emblem(i)+sets[i][0],'style="--tone:'+sets[i][2]+'"')).join("")}</div></div>`
}

export const atelierCSS=`
section .room.workbench{display:grid;grid-template-columns:minmax(0,1fr) minmax(305px,36%);min-height:0;align-items:center;gap:clamp(12px,3cqw,36px);padding-block:clamp(12px,4dvh,56px)}
.workbench .rack,.workbench .station,.register{display:grid;gap:12px;min-width:0}
.workbench .roomTools{display:grid;grid-template-columns:44px auto 44px;justify-content:stretch}
.workbench .roomTools b{font-size:clamp(14px,2cqw,21px);text-align:center}
.workbench .mat{height:clamp(240px,100dvh - 265px,620px)}
.workbench .mat0{background:radial-gradient(ellipse,#ffffff0d,#0007),url(/studio/circuit.svg) center/cover}
.station{position:relative;background:#171719;border:1px solid #ffffff26;border-radius:22px;padding:20px;text-align:left}
.station small,.register label{font:700 11px monospace;text-transform:uppercase;letter-spacing:.1em;color:#ddd}
.station .tools,.queue{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
.station button{border-radius:12px;border:1px solid #fff2;background:#29292b;color:white;font-size:14px;min-height:44px;padding:8px}
.station button.primary,.station .tray{grid-column:1/-1;text-align:center}
.station button.primary{min-height:50px;font-size:16px}
.station .tray{padding:9px}
.register{margin-top:5px}
.register b{float:right;color:#ffeb1a}
.register progress{display:block;width:100%;height:7px;accent-color:#ffeb1a;margin:9px 0}
.queue{grid-template-columns:repeat(3,minmax(0,1fr))}
.queue button{font-size:12px;background:linear-gradient(145deg,color-mix(in srgb,var(--tone) 24%,#141414),#212121);overflow-wrap:anywhere}
.queue button:hover{border-color:var(--tone)}
.queue svg{display:block;margin:0 auto 6px;width:38px;color:var(--tone)}
@container(max-width:740px){
 section .room.workbench{grid-template-columns:minmax(0,1fr);gap:8px;padding:8px 12px 18px}
 .workbench .station,.workbench .rack,.register{gap:6px}
 .workbench .station{padding:10px}
 .workbench .mat,.workbench .mat:has(.spread){height:clamp(148px,100dvh - 530px,390px)}
 .workbench .spread{grid-template-columns:repeat(5,minmax(0,1fr));grid-template-rows:repeat(2,minmax(0,1fr));inset:5%}
 .workbench .spread .pocket:last-child{grid-column:auto}
 .station button,.station button.primary{min-height:41px;font-size:13px}
 .register progress{margin:4px 0}
 .queue button{padding:5px;font-size:11px}
 .queue svg{display:inline-block;width:20px;margin:0 3px 0 0;vertical-align:middle}
}
@media(max-height:680px){.station>small,.queue svg{display:none}.workbench .station{padding:8px;gap:6px}.station .tools{gap:4px}.register{margin-top:0}}
.case.zoom .study9{transform:scale(2.5)}
.case.grid .study9:after{content:"";position:absolute;inset:5%;border:1px dashed #afffff;z-index:4;background:linear-gradient(90deg,transparent 49.7%,#fff8 50%,transparent 50.3%),linear-gradient(transparent 49.7%,#fff8 50%,transparent 50.3%);pointer-events:none}
.case .signed9{z-index:3}
.lab .report9,.lab .marks9,.rubric9{width:100%;color:white;text-align:left}
.lab .report9{display:grid;grid-template-columns:1fr auto;padding:14px;gap:6px;border:1px solid #ffe0aa70;border-radius:10px;background:linear-gradient(115deg,#34343d,#101217);font:10px monospace}
.lab .report9 strong{grid-column:1/-1;font:26px Georgia;color:#ffe0aa}
.report9 small{overflow-wrap:anywhere}
.marks9{display:grid;grid-template-columns:1fr 1fr;gap:7px}
.lab .editor .marks9 label{min-width:0;width:auto;display:grid;grid-template-columns:1fr auto;gap:5px;align-content:start;padding:10px;border-radius:12px;background:#202329;font-size:13px}
.lab .marks9 output{color:var(--acid);font:bold 16px monospace}
.lab .editor .marks9 input,.lab .marks9 small{grid-column:1/-1;min-width:0;width:100%;padding:0}
.lab .marks9 small,.rubric9 p{font-size:12px;color:#c4c7d2;line-height:1.45}
.rubric9{background:#16181d;padding:10px;border-radius:8px}.rubric9 summary{cursor:pointer}
@container(max-width:680px){.lab .work{grid-template-columns:minmax(0,1fr)}.lab .bench{position:relative;top:0}.lab .marks9 label{font-size:12px}}
.case.zoom .stage9{cursor:crosshair}
@container(max-width:680px){.lab .work .bench{position:sticky;top:0;z-index:5;background-color:#14151b}.lab .work .bench .case{width:clamp(129px,21dvh,215px)}}
@media(max-height:590px){.lab .work .bench{position:relative}}
`;
