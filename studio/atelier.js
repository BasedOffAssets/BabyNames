export const atelierCSS=`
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
.lab .work{align-items:start;grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
.lab .work .bench{position:sticky;top:12px;background:radial-gradient(ellipse at var(--beam) 0%,#60686e,#27292d 48%,#131414 95%);isolation:isolate;overflow:hidden;min-width:0;padding:32px 0 44px;border:1px solid #ffffff30;border-radius:22px}
.lab .bench:before{background:linear-gradient(110deg,#313438,#929699,#24262b);width:76%;height:6%;bottom:5%;box-shadow:0 5px 0 #191a1b,0 7px 0 #ffef58,0 22px 30px black}
.lab .work .bench .case,.lab .mini .slabMini{display:block;position:relative;aspect-ratio:1605/2715;isolation:isolate;padding:0;border:0;background:transparent;box-shadow:var(--depth,2px) 3px 1px #becbd2aa,var(--depth,2px) 6px 2px #879ba6aa,0 16px 28px #0009;border-radius:4.5%/2.8%;container-type:inline-size}
.lab .work .bench .case{width:min(78%,40dvh,370px)}
.lab .mini .slabMini{width:min(96%,212px);margin:auto}
.lab .mini .loose9{position:relative;display:block;aspect-ratio:63/88;width:min(95%,170px);margin:auto}
.lab .mini .loose9,.lab .window9{border-radius:4%/3%;overflow:hidden}
.lab .window9{position:absolute;inset:27.624% 10.748% 7.55% 10.717%;background:#141619}
.lab .case .shellArt,.lab .mini .shellArt{display:block;position:absolute;inset:0;width:100%;height:100%;max-width:none;max-height:none;object-fit:fill;transform:none;pointer-events:none;filter:none}
.lab .case .lid{border:1px solid #ffffff80}
.lab .case:after{z-index:4;background:linear-gradient(112deg,transparent 24%,#fff2 29%,transparent 34%),radial-gradient(ellipse at var(--lamp) 0%,#ffffff49,transparent 50%);mix-blend-mode:screen}
.lab .study9{position:absolute;inset:0;width:100%;height:100%;margin:0;container-type:inline-size;pointer-events:none;transition:transform .25s}
.lab .study9 .verso{display:none;transform:none}
.lab .case.rear9 .study9 .verso{display:flex}
.lab .case.rear9 :is(.surface,.signed9){display:none}
.lab .case[data-design="1"] .study9 .paper{background:linear-gradient(120deg,#90234c,#ffd0cf,#85214b)}
.lab .case[data-design="2"] .study9 .paper{background:repeating-linear-gradient(90deg,#fff2 0 1px,transparent 1px 8px),#134689}
.lab .case .signed9{font-size:7cqw;max-width:90%;overflow:hidden}
.lab .mini button{white-space:normal;display:grid;align-content:start;gap:9px;min-width:0;padding:12px 6px}
.lab .mini .study9 .portraitSlot img{max-height:none}
.lab .mini button>b{font-size:12px;display:block}
.lab .work .marks9 label{background:#1c1d20;border-color:#ffffff20}
.lab .work .editor input{accent-color:#ffeb1a}
@container(max-width:680px){
.lab .work{grid-template-columns:minmax(0,1fr);gap:14px}
.lab .work .bench{top:0;padding:10px 0 19px;z-index:5}
.lab .work .bench .case{width:clamp(147px,22dvh,235px)}
.lab .lab8 .mini{gap:7px}
}
@media(max-height:590px){.lab .work .bench{position:relative}}
`;
