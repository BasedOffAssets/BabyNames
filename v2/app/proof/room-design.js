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
section[data-glow="1"]:before,section[data-glow="2"]:before{content:"";position:fixed;inset:0;z-index:8;pointer-events:none;opacity:.14;background:linear-gradient(120deg,#35fff2,transparent 35%,#ff76ff,transparent 70%,#c3ff55);background-size:250% 100%}
section[data-glow="2"]:before{background:radial-gradient(ellipse at top left,var(--weather,#70daff),transparent 70%),radial-gradient(ellipse at bottom right,var(--weather,#70daff),transparent 60%)}
@media(prefers-reduced-motion:no-preference){section[data-glow="1"][data-motion=full]:before{animation:glowSweep 9s infinite alternate}}
@keyframes glowSweep{to{background-position:100% 0}}
.lab{width:min(980px,100%);margin:auto;justify-content:flex-start;padding:26px 14px 90px;gap:14px}
.lab>*{max-width:100%}.lab h1{font:clamp(34px,8cqw,68px)/1.1 Anton,Impact,sans-serif;text-transform:uppercase;letter-spacing:0;margin:0}
.lab h2{font:700 18px/1.4 Arial,sans-serif;margin:15px 0 0}
.lab p{color:#bbbccc;max-width:48ch;margin:5px auto;font-size:13px}
.lab output,.lab small{color:var(--acid);font:700 12px monospace;letter-spacing:.08em}
.lab output:empty{display:none}.lab output{position:sticky;top:10px;background:#171722;padding:12px;z-index:4;border-radius:10px}
.lab label{display:grid;gap:6px;text-align:left;font-size:13px;width:100%;max-width:420px}
.lab input{border:1px solid #ffffff32;border-radius:10px;background:#11131d;padding:10px;color:white;width:100%;font-size:16px;min-height:44px;accent-color:var(--acid)}
.lab .roomTools button{min-height:44px;padding:9px 12px}.lab .roomTools button[data-lab=save],.lab .roomTools button[data-lab=create]{background:var(--acid);color:#101117}
.work{width:100%;display:grid;grid-template-columns:1fr 1fr;gap:24px;align-items:center}
.editor{display:grid;justify-items:center;gap:12px;min-width:0}
.plinth{position:relative;display:grid;place-items:center;perspective:900px;padding:18px 0 36px;background:radial-gradient(ellipse at 50% 70%,#52566d66,transparent 70%);touch-action:pan-y;cursor:grab}
.plinth:before{content:"";position:absolute;bottom:12px;width:80%;height:45px;border-radius:50%;background:linear-gradient(110deg,#555662,#171820 32%,#686a75);box-shadow:0 6px #222329,0 7px #909099,0 16px 20px #0009}
.case{position:relative;width:min(290px,70cqw,36dvh);aspect-ratio:.66;display:grid;grid-template-rows:21% 1fr 6%;gap:2%;padding:12px;transform-style:preserve-3d;border:2px solid #ffffffba;border-radius:15px;box-shadow:inset 0 0 0 4px #fff3,inset 0 0 18px #fff4,2px 3px #868897,4px 5px #464958,0 18px 24px #0009;background:linear-gradient(118deg,#ffffff14,#fff8 29%,#ffffff1c 40%,#fff2 54%,#fff7 70%,#fff1);background-size:200% 100%;background-position:center;user-select:none}
.caseHead{display:grid;align-content:space-evenly;text-align:left;padding:3px 10px;background:#14141d;color:var(--metal);border:2px solid;border-radius:5px;transform:translateZ(3px);min-width:0}
.caseHead strong,.lab .case small{font:bold clamp(9px,2.4cqw,11px) monospace;color:var(--metal);letter-spacing:.03em}
.caseHead b,.case .signed9,.mini b{white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
.case .art{position:relative;inset:auto;transform:translateZ(4px);filter:none;border:4px double var(--metal);border-radius:9px;background:repeating-radial-gradient(ellipse at 25% 40%,transparent 0 14px,#ffffff14 15px 16px),radial-gradient(circle,color-mix(in srgb,var(--metal) 55%,#181925),#10111d);overflow:hidden}
.case .portraitSlot{position:absolute;inset:0}.case .signed9{position:absolute;bottom:2%;right:4%;font:italic 25px Georgia;color:white;text-shadow:0 2px 4px #000;max-width:90%}
.case:after{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 26%,#fff3 38%,transparent 43%,transparent 76%,#fff2 81%,transparent);pointer-events:none;border-radius:inherit;transform:translateZ(6px)}
.lab .mini{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(138px,100%),1fr));width:100%;gap:9px;margin:10px auto}
.lab #results{width:100%}.lab .mini button,.reel button{display:grid;gap:6px;min-width:0;justify-self:center;width:100%;max-width:196px;border:1px solid var(--metal,#ffffff44);background:linear-gradient(145deg,#313442,#12131a);border-radius:10px;padding:10px 6px;font-size:12px}
.mini img,.mini .portraitSlot,.reel .portraitSlot{height:140px;width:100%;object-fit:contain}
.reel,.samples{display:flex;gap:9px;max-width:100%;overflow:auto;scroll-snap-type:x mandatory}.reel button{flex:0 0 138px;scroll-snap-align:start}
.split{position:relative;width:min(100%,390px);height:min(47dvh,500px);border-radius:18px;background:radial-gradient(#444955,#191a22);overflow:hidden;--cut:50%}
.split img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}.split img+img{clip-path:inset(0 calc(100% - var(--cut)) 0 0)}.split:after{position:absolute;content:"";left:var(--cut);width:2px;top:0;bottom:0;background:white}
.lab #wipe{max-width:390px}.samples{font:12px monospace;flex-wrap:wrap;justify-content:center}
.victory{position:fixed;top:15%;left:50%;transform:translateX(-50%);z-index:45;padding:20px 26px;border-radius:18px;box-shadow:0 0 80px var(--acid);color:black;background:var(--acid);text-align:center;pointer-events:none}
[data-motion=full] .victory{animation:celebrate .7s ease-out}
@keyframes celebrate{from{transform:translateX(-50%) scale(.2) rotate(-8deg)}70%{transform:translateX(-50%) scale(1.12)}}
@container(max-width:680px){.work{grid-template-columns:100%;gap:0}.lab .mini{grid-template-columns:repeat(3,minmax(0,1fr))}.mini img,.mini .portraitSlot{height:103px}.lab .mini small{font-size:10px;overflow-wrap:anywhere}.lab .roomTools{gap:4px}.lab .roomTools button{font-size:12px;padding:7px}.lab select{max-width:40cqw}.lab input{min-width:0}nav button{padding:6px 4px;font-size:11px}nav{justify-content:space-around}}

nav button,.roomTools button,header button{min-height:44px;min-width:44px;touch-action:manipulation}
@container(max-width:440px){nav{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px;padding:4px 8px}nav button{font-size:13px}.room{padding-bottom:calc(42px + env(safe-area-inset-bottom))}}
@media(max-height:530px){nav{display:flex;overflow-x:auto;justify-content:flex-start;flex-wrap:nowrap}.room .mat{height:68dvh;min-height:205px}.lab .case{width:180px}.opening aside{bottom:6px}}
.slots4 .leaves{grid-template:repeat(2,1fr)/repeat(2,minmax(0,1fr))}.slots6 .leaves{grid-template:repeat(3,1fr)/repeat(2,minmax(0,1fr))}
.bench{--beam:36%;background:radial-gradient(ellipse at var(--beam) 10%,#cccfff50,transparent 56%),repeating-linear-gradient(0deg,#fff1 0 1px,transparent 1px 32px),repeating-linear-gradient(90deg,#fff1 0 1px,transparent 1px 32px),#0c0e14;border:1px solid #ffffff29;border-radius:22px}
.case{--lamp:36%;border-color:var(--metal);box-shadow:inset 0 0 0 4px #fff3,inset 0 0 21px var(--metal),2px 3px #878996,5px 7px #414456,0 23px 35px #000b}
.case:after{background:radial-gradient(ellipse at var(--lamp) 4%,#fffa,transparent 36%),linear-gradient(118deg,transparent 20%,#fff4 29%,#fff1 32%,transparent 50%,#fff3 74%,transparent 80%);background-size:100%,240% 100%;background-position:center,var(--lamp) 0}
.case[data-frame="3"]{background:linear-gradient(130deg,#cff6,#fff1,#cfff)}
.case[data-frame="4"]{background:repeating-conic-gradient(#080911,#434652 25%,#090a14 50%) 0/32px 32px}
.case[data-frame="5"]{background:linear-gradient(123deg,#7a443a,#ffcbba,#b76251,#fff8dc)}
.case[data-frame="6"]{background:repeating-linear-gradient(87deg,#98a0ae,#54677e 2px,#d2d7e2 3px)}
.case[data-frame="7"]{background:repeating-conic-gradient(#15161c 0 25%,#444754 0 50%) 0/9px 9px}
.case[data-frame="8"]{background:linear-gradient(130deg,#ffdcfc,#82f8ce,#aea7ff,#ffeca6);background-size:220%}
.case[data-frame="9"]{background:#eef8ff9c;backdrop-filter:blur(10px)}
.case[data-frame="10"]{background:conic-gradient(#ffabbd,#fbfaaa,#7dfacc,#98cbff,#dfa3ff,#ffabbd)}
.case[data-design="1"] .art{background:radial-gradient(circle,#ffbeaf,#942752 60%,#280921)}
.case[data-design="2"] .art{background:repeating-linear-gradient(90deg,#fff2 0 1px,transparent 1px 14px),repeating-linear-gradient(0deg,#fff2 0 1px,transparent 1px 14px),#144882}
.case .lid{position:absolute;inset:0;border:2px solid #fffc;border-radius:inherit;transform:translateZ(8px);pointer-events:none}
.cabinet{width:100%;background:linear-gradient(#090910,#222638);padding:17px;border-radius:18px;border:1px solid #373846}
.cabinet .mini{row-gap:26px}.cabinet .mini button{box-shadow:0 6px 0 #ffffff39,0 10px 0 #474c61,0 -5px 23px #aadaff23,inset 0 0 12px #fff2;border:3px double var(--metal)}
@media(prefers-reduced-motion:no-preference){
[data-motion=full] .unfold:after{content:"LKR   /   COLLECTION";position:absolute;inset:0;z-index:4;pointer-events:none;display:grid;place-items:center;font:800 clamp(14px,4cqw,24px) monospace;letter-spacing:.09em;color:var(--sleeve);border-radius:18px;background:repeating-linear-gradient(38deg,#1111 0 1px,transparent 1px 4px),linear-gradient(110deg,#101017,var(--leather) 33%,#ffffff29 52%,var(--leather) 70%),var(--leather);box-shadow:inset 10px 0 17px #0007,inset 0 0 0 2px #fff2,0 10px 28px #0008;transform-origin:left;backface-visibility:hidden;animation:lx-cover-turn calc(var(--pace,1)*1.14s) cubic-bezier(.59,.04,.27,.94) both}
@keyframes lx-cover-turn{0%,13%{transform:perspective(1300px) rotateY(0)}99%{opacity:1}100%{transform:perspective(1300px) rotateY(-128deg);opacity:0}}
@media(prefers-reduced-motion:reduce){[data-motion=full] .unfold:after{display:none}}
.bench .case{animation:placeCard calc(var(--pace,1)*.55s) ease-out}
.case.seal .lid{animation:clampLid calc(var(--pace,1)*1s) both}
.case.seal .caseHead{animation:stampIn calc(var(--pace,1)*.5s) calc(var(--pace,1)*.82s) both}
.case.seal .art{animation:seat calc(var(--pace,1)*.52s) both}
.case.seal:after{animation:sweep calc(var(--pace,1)*1.6s) both}
.cabinet .mini button{animation:placeCard calc(var(--pace,1)*.6s) both}
[data-motion=full] .victory:before{content:"";position:absolute;inset:-130px;pointer-events:none;background:repeating-conic-gradient(#fff9 0 1deg,transparent 1deg 14deg);mask-image:radial-gradient(transparent 39%,black 48%,transparent 65%);animation:spinBurst 3s linear}
}
@keyframes spinBurst{to{rotate:60deg}}
@keyframes unfold{from{transform:perspective(1200px) rotateY(-84deg);opacity:.2}75%{transform:perspective(1200px) rotateY(3deg)}}
@keyframes placeCard{from{translate:0 -32px;opacity:0;rotate:-5deg}}
@keyframes seat{from{transform:translate3d(-20px,-38px,100px) rotate(-9deg)}}
@keyframes clampLid{0%,28%{transform:translate3d(0,-75px,190px) rotateX(32deg);opacity:0}65%{opacity:1;background:#fff3}89%{transform:translateZ(3px)}}
@keyframes stampIn{from{transform:translate3d(0,-36px,40px);opacity:0}80%{transform:translateY(3px)}}
@keyframes sweep{0%,50%{background-position:center,0 0}to{background-position:center,100% 0}}
@container(max-width:680px){.bench{position:sticky;top:0;z-index:4;width:100%;padding:10px 0 20px}.bench .case{width:clamp(142px,23dvh,224px)}.bench .caseHead{padding:1px 3px;font-size:11px}.bench .caseHead small{font-size:8px}.bench:before{height:25px}.lab .editor select{max-width:100%}.editor label{min-width:0}}
@media(max-height:540px){.bench{position:relative}}
`;
