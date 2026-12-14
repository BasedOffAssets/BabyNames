export const roomCSS=`
section{container-type:inline-size}
header{padding:10px 3%;min-height:60px}
header button{font-size:13px;padding:10px 16px}
nav,.roomTools,.bindHead,.issues,.ids,.swatchRow{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:7px}
nav{padding:9px 3px;gap:1px;border-bottom:1px solid #fff2;background:#09090e77}
nav button,.roomTools button,.bindHead button,.issues button,.room select{border-radius:12px;min-height:42px;padding:8px 15px;font-size:13px}
nav button{border:none;background:none;color:#bbbcc9}
nav button[aria-pressed=true],.room button[aria-pressed=true]{background:var(--acid);color:#121217}
main{min-height:calc(100dvh - 128px);padding:12px}
main:has(.shelf){min-height:0;padding-top:18px}
.shelf{--w:min(29dvh,52cqw,300px);margin-block:3.6dvh}
.shelf h1,.shelf+h1{font-size:clamp(32px,5dvh,52px)}
.shelf+.link,.shelf~.link{margin:0 0 6px;padding:10px}
.shelf~.actions{margin-bottom:9px}
.motion-choice{margin-top:9px}
.opening{min-height:calc(100dvh - 70px)}
.opening aside{bottom:max(4%,calc(100% - 78dvh + 52px));pointer-events:auto}.opening aside button{min-height:44px;background:#202128;color:white}.opening aside button:first-child{background:#d6ff38;color:#101014}
.room{width:min(1100px,100%);margin:auto;justify-content:flex-start;padding:24px clamp(12px,3cqw,32px) max(32px,env(safe-area-inset-bottom));gap:15px}
.roomHeading small,.specs>small,.room .volume small{color:var(--acid)}
.roomHeading h1,.specs h1{margin-top:9px;line-height:1.08;font-size:clamp(38px,5.5cqw,64px)}
.roomHeading p,.room p{margin:4px 0 6px;color:#cccdd7;font-size:14px}
.room h2{font-size:clamp(25px,3.2cqw,38px);line-height:1.15;color:var(--acid)}
.library,.badges{display:grid;width:100%;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.room article{position:relative;display:block;text-align:left;border:1px solid #fff3;padding:21px;width:100%;margin:0;isolation:isolate;overflow:hidden;background:linear-gradient(150deg,color-mix(in srgb,var(--deep) 68%,#12121b),#16161e 62%)}
.volume>svg{position:absolute;width:55%;right:-16%;top:-9%;transform:rotate(-20deg);z-index:-1;opacity:.38;color:var(--acid)}
.room article h2{margin:14px 0 5px}
.room progress{display:block;width:100%;height:6px;accent-color:var(--acid);margin:16px 0 8px}
.issues{justify-content:flex-start;gap:5px;margin-top:16px}
.issues button{padding:6px 10px;min-height:36px;font-size:12px;background:#0909117a}
.issues button:hover{color:var(--acid);border-color:var(--acid)}
.room .badges article{background:#19191f}
.room .badges .won{background:linear-gradient(145deg,#263725,#12141c);border-color:var(--acid)}
.badges small,.badges b{color:var(--acid);font-size:12px}
.bindHead h1{font-size:34px}
.bindHead small{margin-inline:5px}
.bindPage{gap:10px;padding-top:14px;perspective:1100px}
.binding{--leather:#35353e;position:relative;border-radius:19px;padding:14px 14px 14px 38px;background:repeating-linear-gradient(40deg,#0001 0 1px,transparent 1px 4px),linear-gradient(90deg,#101017,var(--leather) 4%,#090911 7%,var(--leather) 10%);box-shadow:0 15px 40px #0008,inset 0 1px 3px #ffffff6e;width:min(100%,52dvh,570px);min-width:min(100%,335px);border:1px solid #ffffff38}
.cover1{--leather:#12637b}.cover2{--leather:#72223c}.cover3{--leather:#a58043}
.rings{position:absolute;left:4px;top:13%;height:74%;width:30px;z-index:2;display:flex;flex-direction:column;justify-content:space-between;pointer-events:none}
.rings:before,.rings:after{content:"";height:9px;background:linear-gradient(#565863,#f5f7fc,#9899a2,#292932);box-shadow:0 3px 4px #000a,0 17px 0 -2px #b6b6bd;border-radius:20px}
.leaves{display:grid;grid-template:repeat(3,1fr)/repeat(3,minmax(0,1fr));aspect-ratio: .81;gap:5px;padding:6px;background:linear-gradient(118deg,#ffffff57,#ffffff13 40%,#ffffff33);border-radius:9px;transform-origin:left;box-shadow:1px 2px #84858a,2px 4px #25252a,3px 6px #96969b}
.nextPage{animation:leaf .45s ease-out}.lastPage{animation:leafBack .45s ease-out}
@keyframes leaf{from{transform:perspective(1000px) rotateY(78deg);opacity:.25}}
@keyframes leafBack{from{transform:perspective(1000px) rotateY(-72deg);opacity:.25}}
.emptyRoom{grid-area:1/1/4/4;align-self:center}
.pocket,.entry{position:relative}
button.pocket,.room .pocket:hover{display:flex;flex-direction:column;justify-content:space-between;align-items:stretch;isolation:isolate;overflow:hidden;min-width:0;min-height:0;border-radius:7px;padding:6%;border:1px solid color-mix(in srgb,var(--sleeve,#fff) 45%,transparent);background:radial-gradient(ellipse at 55% 40%,var(--deep),#0f101c);touch-action:inherit;user-select:none;-webkit-user-select:none}
.pocket.selected{outline:3px solid var(--acid);outline-offset:-4px}
.pocket .portraitSlot,.pocket .ghost{position:absolute;inset:13% 0 15%;z-index:-1}
.pocket b,.pocket small{font-size:clamp(9px,1.1cqw,13px);text-overflow:ellipsis;overflow:hidden;white-space:nowrap}
.pocket small{color:var(--acid);font-size:10px}
.pocket:after,.leaves:after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(117deg,#fff2,transparent 20% 48%,#fff2 51%,#fff1 53%,transparent 70%);mix-blend-mode:screen}
.leaves{position:relative}
.leaves:after{background:linear-gradient(114deg,#fafcff24,transparent 32% 61%,#ceeaff20 72%,transparent 90%)}
.pocket.missing,.room .pocket.missing:hover{justify-content:center;align-items:center;background:#08090fac;border-style:dashed}
.pocket.missing small{color:#fff9}
.ghost{opacity:.22;color:#777}
.ghost svg,.portraitSlot svg{width:100%;height:100%;object-fit:contain}
.portraitSlot{display:block;position:relative;overflow:hidden;color:var(--acid)}
.portraitSlot img,.portraitSlot svg{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none}
.portraitSlot.loaded svg{visibility:hidden}
.portraitSlot img{opacity:0;transition:opacity .28s;filter:drop-shadow(0 6px 9px #0006)}
.loaded img{opacity:1}
.portraitSlot svg{opacity:.65}
.room select{color:white;background:#24242b;border:1px solid #ffffff40;max-width:155px;font:inherit;font-size:13px}
.bindPage .roomTools{margin-top:5px}
.bindPage .roomTools button{font-size:20px;min-width:42px;padding:5px}
.inspectGrid{display:grid;align-items:center;width:100%;grid-template-columns:1.05fr 1fr;gap:16px}
.showCard{display:grid;place-items:center;height:min(65dvh,640px);perspective:1200px;cursor:grab;touch-action:none;overflow:hidden;user-select:none;-webkit-user-select:none}
.rotor{position:relative;transform-style:preserve-3d;transition:transform .32s cubic-bezier(.2,.72,.2,1);width:min(77%,36dvh,338px);aspect-ratio:5/7}
.showCard:active .rotor{transition:none}
.specimen,.verso{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:space-between;align-items:center;overflow:hidden;backface-visibility:hidden;border-radius:6%/4%;background:radial-gradient(circle at 50% 42%,var(--deep),#10111c 76%);border:5px solid #bbc0cc;box-shadow:inset 0 0 0 2px #0008,0 14px 25px #0008;padding:6%;isolation:isolate;container-type:inline-size}
.specimen{transform:translateZ(1px)}
.verso{transform:rotateY(180deg) translateZ(1px);background:repeating-radial-gradient(ellipse,#ffffff18 1px,transparent 3px 9px),linear-gradient(150deg,#14141c,var(--deep))}
.verso svg{color:var(--acid);width:87%;margin:auto}
.specimen .portraitSlot{position:absolute;inset:14% 1% 15%;z-index:-1}
.specimen strong{font:400 28cqw/1 Anton,Impact,sans-serif;position:absolute;color:var(--acid);opacity:.44;top:10%;z-index:-2;text-transform:uppercase;transform:skew(-8deg);text-shadow:0 1px white}
.caption{display:flex;flex-direction:column;text-shadow:0 2px #090916;width:100%}
.caption b{font:400 10cqw/1.2 Anton,Impact,sans-serif;text-transform:uppercase}
.caption small,.specimen small{font-size:4.6cqw;letter-spacing:.04em}
.specimen:after,.glint:after{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 24%,#99ffd033 40%,#ffd7f89c 46%,#ffffeaaf 49%,#ffd9ac4a 53%,transparent 66%) var(--shine,64%) 50%/270% 100%;mix-blend-mode:screen;pointer-events:none}
.glint{border-color:var(--acid)}
.glint:after{animation:polish 5s infinite alternate}
@keyframes polish{0%,15%{background-position:105% 50%}70%,100%{background-position:0% 50%}}
.specimen.glint:after{animation:none}
.specimen.type1{background:linear-gradient(#fff2 1px,transparent 1px) 0 0/17px 17px,linear-gradient(90deg,#fff2 1px,transparent 1px) 0 0/17px 17px,#18447d}
.specimen.type2:before{content:"Lkr.";font:italic 18cqw Georgia;color:white;position:absolute;right:6%;bottom:19%;transform:rotate(-21deg)}
.specimen.type3{background:linear-gradient(120deg,var(--deep) 50%,#141725 50%)}
.specimen:is(.type4,.type5,.type6),.panels{background:radial-gradient(circle at 50% 35%,#ffe392 0 11%,transparent 11.4%),linear-gradient(160deg,transparent 50%,#12172e 50.3%),linear-gradient(30deg,transparent 46%,var(--deep) 46.3%),linear-gradient(#15103a,var(--acid));background-size:300% 100%;background-position:var(--offset) center}
.specimen.type7{background:repeating-conic-gradient(from 20deg,var(--deep) 0deg 7deg,#1d1932 8deg 15deg)}
.specimen.type8 .portraitSlot{animation:floatcard 3s ease-in-out infinite alternate}
@keyframes floatcard{to{transform:translateY(-5%) scale(1.05)}}
.specimen.type9{border-color:#fae49a;background:repeating-radial-gradient(circle,#ffe19438 0 1px,transparent 2px 5px),linear-gradient(130deg,#251706,#a06727,#43220a)}
.specs{text-align:left}
.specs .roomTools,.ids,.swatchRow{justify-content:flex-start;margin-top:12px}
.ids span{border:1px solid #fff3;padding:7px 11px;font:12px monospace;border-radius:8px}
.room .micro{font-size:12px;color:#bfbfca;margin-top:12px}
.swatchRow button{width:38px;height:38px;min-height:0;padding:0;border:2px solid #fff8}
.detail.expanded{position:fixed;inset:0;background:#101018;z-index:20;justify-content:center;width:100%;max-width:none;overflow:auto}
.expanded .inspectGrid{display:block}.expanded .specs{display:none}.expanded .showCard{height:80dvh}.expanded .rotor{width:min(89%,51dvh)}
.panels{display:grid;grid-template-columns:repeat(3,1fr);width:min(100%,820px);background-size:100% 100%;border-radius:16px;overflow:hidden}
.panels button{height:min(46dvh,46cqw);border-radius:0;background:none;padding:0;display:flex;flex-direction:column}
.panels .portraitSlot{width:100%;height:80%}
.mat{width:min(100%,850px);height:clamp(300px,54dvh,630px);border-radius:26px;position:relative;isolation:isolate;box-shadow:0 22px 40px #0007,inset 0 0 25px #0007;background:repeating-linear-gradient(45deg,#ffffff08 0 2px,#0001 2px 4px),radial-gradient(#3b424c,#181923)}
.mat:before{content:"";position:absolute;inset:10px;pointer-events:none;border:2px dashed #fff3;border-radius:20px}
.mat1{background:repeating-linear-gradient(87deg,#0002 0 1px,transparent 2px 8px),linear-gradient(30deg,#381f17,#805133,#372319)}
.mat2{background:radial-gradient(#298497,#11304c)}.mat3{background:radial-gradient(#a64563,#330f29)}
.table{width:100%;height:100%;touch-action:none;cursor:grab;filter:drop-shadow(8px 20px 13px #0009)}
.deskFallback{position:absolute;inset:15%;color:var(--acid)}
.deskFallback svg{height:100%}
.spread{position:absolute;inset:8% 5%;display:grid;grid-template-columns:repeat(5,1fr);grid-template-rows:repeat(2,1fr);gap:9px;align-content:center;touch-action:none}
.spread .pocket{transform:rotate(var(--tilt));overflow:hidden}
.tray{border:1px dashed var(--acid);color:var(--acid);border-radius:14px;padding:16px;margin-top:3px;width:min(100%,500px)}
.room button:disabled{opacity:.48}
@container(max-width:850px){.library,.badges{grid-template-columns:repeat(2,minmax(0,1fr))}}
@container(max-width:650px){
 header{padding:8px 10px;gap:3px;min-height:51px}header button{font-size:12px;padding:10px 12px}header b{font-size:0}header b:before{content:"LKR";font-size:14px}
 nav{justify-content:space-evenly;padding:4px 3px;flex-wrap:nowrap}nav button{padding:6px 8px;font-size:12px}
 .room{gap:11px;padding-top:15px}
 .library,.badges{grid-template-columns:minmax(0,1fr)}
 .roomTools button,.bindHead button,.room select{padding:8px 10px;font-size:12px}
 .bindHead{gap:5px}.bindHead small{font-size:10px}.bindHead h1{font-size:24px}
 .binding{padding:10px 8px 10px 26px}.rings{width:20px}
 .pocket b{font-size:10px}.room .roomTools{gap:5px}
 .inspectGrid{display:block}.showCard{height:clamp(260px,42dvh,480px)}.rotor{width:min(63%,25dvh)}
 .specs{text-align:center}.specs h1{font-size:30px;margin-top:4px}
 .specs .roomTools,.ids,.swatchRow{justify-content:center;margin-top:7px}
 .specs .micro{margin:6px 0}.specs small{font-size:11px}
 .workbench .roomTools{width:100%}.workbench b{font-size:13px}
 .mat:has(.spread){height:max(480px,60dvh)}
 .spread{grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(4,1fr);inset:5%;gap:4px}
 .spread .pocket:last-child{grid-column:2}
 .shelf{--w:min(28dvh,53cqw)}.reveal .stage{--w:min(29dvh,52cqw)}
 .room select{max-width:118px}.roomHeading h1{font-size:35px}
 .opening aside{font-size:12px}
 .reveal .actions button{min-height:44px;padding-inline:10px}
 .reveal .row .link{padding:10px}
 .album article{grid-template-columns:repeat(2,minmax(0,1fr))}
 .album button[data-item]{flex-direction:column}
}
@container(max-width:365px){nav button{font-size:11px;padding:6px}.bindHead small{display:none}.room select{max-width:96px}.shelf~.actions button{padding-inline:15px}.roomTools button{font-size:11px}}
[data-motion=gentle] :is(.rotor,.leaves,.glint:after,.portraitSlot,.specimen,.pocket,.card .art){animation:none!important;transition:none!important}

.cardPortrait{position:absolute;inset:10% 2% 18%;filter:drop-shadow(0 6px 2px #0004)}
.cardPortrait .portraitSlot{width:100%;height:100%}
.card .print strong{top:10%;opacity:.6}
.card .print .bottom{bottom:4%;text-shadow:0 2px 4px #000}
.card .print em{font-size:8cqw}
.card .print .bottom small{font-size:3.8cqw}
.tier1 .surface{border:3px solid #88e6be}
.tier2 .print i{animation:orbit 7s linear infinite}
.tier3 .cardPortrait{filter:drop-shadow(5px 0 4px #8864ff) drop-shadow(-5px 0 8px #df7bff)}
.tier4 .surface{box-shadow:0 0 28px #d4eeff88}
:is(.tier5,.tier6) .print:before{animation:parallax 5s infinite alternate}
.tier6 .cardPortrait,.tier9 .cardPortrait{animation:floatcard 3s infinite alternate}
.tier7 .surface,.tier10 .surface{box-shadow:0 0 40px #ffd35896,inset 0 0 12px gold}
.tier8 .sparks i,.tier9 .sparks i,.tier10 .sparks i{animation-iteration-count:2}
.tier10 .surface:after{animation:polish 3.1s infinite alternate}
@keyframes orbit{to{transform:rotate(328deg)}}
@keyframes parallax{from{translate:-5%}to{translate:10%}}
header,.opening aside{padding-left:max(10px,env(safe-area-inset-left));padding-right:max(10px,env(safe-area-inset-right))}
header{padding-top:max(8px,env(safe-area-inset-top))}
.shelf~.motion-choice{margin-bottom:env(safe-area-inset-bottom)}
@container(max-width:500px){.opening aside{gap:5px;flex-wrap:wrap}.opening aside button{padding:10px}.opening aside span{font-size:10px}.reveal .row .link{padding:9px 10px}.album .entry span{width:60%}.room .extras{font-size:11px}}
[data-motion=gentle] :is(.room *, .room *:after, .room *:before, .stage *:after, .stage *:before){animation:none!important}
`;
