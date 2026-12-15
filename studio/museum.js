export const museumCSS=`
section:has(.bindPage),.room.bindPage,.room.bindPage.portfolio:has(.back){background:#101114!important}
section:has(.bindPage):before,.room.portfolio:before{display:none!important}
.room .binding .leaves{background:repeating-linear-gradient(112deg,#fff1 0 1px,transparent 1px 3px),linear-gradient(110deg,#282b30,#17181c 33%,#35383e 70%,#121417);gap:3px;padding:5px;aspect-ratio:.71}
.room .binding.slots6 .leaves{aspect-ratio:.49}
.room .binding .leaves:after{z-index:4;opacity:.65;background:linear-gradient(108deg,#eaffff21,transparent 14%,#fff0 38%,#fff2 42%,#fff0 48%,transparent 75%,#e1edff14 94%,transparent)}
.room .binding .pocket,.room .binding .emptySlip,.room .spread .sleeve8{container-type:size;border-radius:3px;padding:0;overflow:hidden;background:linear-gradient(109deg,#ffffff0c,#0002),#17181b;border:1px solid #91969866;box-shadow:inset 1px 2px 3px #08090cba,0 1px 0 #ffffff45;isolation:isolate;transform:none}
.room .sleeve8 .mount8{position:absolute;left:50%;top:51%;translate:-50% -50%;rotate:calc(.21 * var(--tilt));width:min(93cqw,63cqh);aspect-ratio:400/584;container-type:inline-size;pointer-events:none;filter:drop-shadow(1px 2px 2px #000a)}
.room .mount8 .surface.plate{position:absolute;inset:0;border-radius:6% / 4%;overflow:hidden;container-type:inline-size}
.room .mount8 .plate canvas{z-index:auto;mask-image:none}
.room .mount8 .plate .portraitSlot{z-index:1}
.room .binding .pocket:after,.room .binding .emptySlip:after,.room .spread .sleeve8:after{content:"";position:absolute;inset:0;z-index:4;pointer-events:none;mix-blend-mode:normal;background:linear-gradient(101deg,#fffc 0,#fff1 1.2%,transparent 3%,transparent 95%,#ffffff24 99%,#fff4),linear-gradient(131deg,#fff1 4%,transparent 18% 61%,#dbf4ff18 71%,transparent 74%),linear-gradient(#ffffff27,transparent 8%,transparent 93%,#e4efff1c);border-bottom:2px dotted #eff6ff52;box-shadow:inset 0 -2px 2px #080c1255}
.room .binding .pocket:not(.missing):before,.room .spread .sleeve8:before{content:"";position:absolute;z-index:5;inset:1% 1% auto;width:auto;height:5%;border:0;border-top:1px solid #fff9;border-radius:50%;background:linear-gradient(#b4c1cf59,#ffffff02);box-shadow:0 -1px 1px #0009;pointer-events:none}
.room .sleeve8 .tab8{position:absolute;top:0;right:6%;color:#141417;background:var(--sleeve);z-index:6;padding:2px 4px;font-size:11px}
.room .binding .pocket.selected{outline:3px solid var(--sleeve)}
.room .binding .missing{color:#b9c0c8}.room .binding .ghost{opacity:.1}
.room .binding .missing small{font:600 10px monospace;opacity:.8}
.room .binding .pocket:hover{border-color:var(--sleeve)}
.stacks8 .roomHeading,.awards8 .roomHeading{width:100%;text-align:left;padding:12px 0 19px;border-bottom:1px solid #fff3}
.room .index8{display:flex;flex-wrap:wrap;width:100%;gap:6px}
.index8 button{font-size:13px;min-height:44px}.index8 .primary{margin-right:auto}
.shelves8,.room .medals8{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,370px),1fr));align-items:start;gap:14px;width:100%}
.shelves8 .vol8{border-radius:20px;background:linear-gradient(132deg,color-mix(in srgb,var(--deep) 28%,#131418),#191a20 68%);border:1px solid #ffffff21;overflow:hidden;text-align:left}
.vol8 summary{display:grid;grid-template-columns:29% minmax(0,1fr) 22px;align-items:center;gap:4%;cursor:pointer;padding:5%;list-style:none}
.vol8 summary::-webkit-details-marker{display:none}.vol8 summary i{color:var(--acid);font:24px system-ui;transition:rotate .3s}.vol8[open] i{rotate:45deg}
.vol8 summary h2,.room .bench8 h2{font:400 clamp(24px,3.5cqw,40px)/1.1 Anton,Impact,sans-serif;letter-spacing:0;margin:9px 0;color:white}
.vol8 summary small,.issues8 small{font:600 11px/1.35 monospace;color:var(--acid);letter-spacing:.05em}.vol8 summary p{margin:0;font-size:13px;color:#ddd}.vol8 summary progress,.medals8 progress{display:block;width:100%;height:5px;margin:14px 0 7px;accent-color:var(--acid)}
.jewel8{position:relative;aspect-ratio:.71;rotate:-6deg;overflow:hidden;color:var(--acid);border-radius:6px;background:var(--deep);box-shadow:0 9px 18px #0009,3px 2px 0 #888,6px 4px 0 #272732}
.jewel8 canvas,.jewel8 svg{position:absolute;width:100%;height:100%}.jewel8 svg{inset:0;filter:drop-shadow(1px 3px 5px black)}.jewel8 b{position:absolute;bottom:0;left:0;right:0;padding:6px;text-align:center;background:#111a;font:700 13px monospace;letter-spacing:.23em}
.issues8{padding:0 5% 4%;display:grid;gap:4px}
.issues8 button{display:grid;grid-template-columns:minmax(0,1fr) auto;text-align:left;gap:3px 10px;align-items:center;border:0;border-left:3px solid var(--issue);border-radius:0 10px 10px 0;padding:10px 12px;background:#0003;white-space:normal}
.issues8 span{grid-area:1/2/3/3;color:var(--issue);font-size:12px}.issues8 small{color:#c2c3ce}
.room .medals8 article{--acid:var(--prize);position:relative;display:block;text-align:left;min-height:174px;border:1px solid #ffffff1c;padding:21px 18px 19px 124px;border-radius:19px;background:linear-gradient(125deg,#ffffff0c,transparent),#17181e}
.room .medals8 article.won{background:linear-gradient(110deg,color-mix(in srgb,var(--prize) 19%,#111216),#15161c);border-color:var(--prize)}
.medals8 article:not(.won){--acid:#c1c4ce}.medals8 article h2{color:white;font-size:25px;margin:8px 0}.medals8 article p{font-size:13px;margin:0}
.medal8{position:absolute;top:50%;left:17px;translate:0 -50%;width:88px;aspect-ratio:1;display:grid;place-items:center;border-radius:50%;background:repeating-conic-gradient(#fff5 0 1deg,#0004 1deg 3deg),linear-gradient(135deg,#bbb,#444);box-shadow:0 6px 15px #0009;filter:grayscale(1);opacity:.55}
.medals8 .won .medal8{filter:none;opacity:1;background:repeating-conic-gradient(#fff4 0 1deg,#0003 1deg 3deg),linear-gradient(118deg,var(--prize),#fff,#845422,var(--prize))}
.room .medals8 .medal8 svg{position:static;width:87%;height:87%;padding:6%;border-radius:50%;border:2px solid currentColor;background:radial-gradient(circle at 28% 20%,#555a68,#111118);color:var(--acid);opacity:1;transform:none;--deep:#20232b}
.lab8>.roomTools:first-of-type,.awards8>.roomTools{border-radius:17px;padding:5px;display:flex;gap:4px;background:#ffffff0b;max-width:100%;flex-wrap:wrap}
.lab8>.roomTools:first-of-type button{border-radius:12px;font-size:14px;flex:auto;min-height:44px}
.room .bench8{width:100%;display:grid;grid-template-columns:minmax(0,1fr) 25%;align-items:center;gap:10%;text-align:left;overflow:hidden;padding:5% 7%;border-radius:22px;border:1px solid #fff3;background:radial-gradient(circle at 80% 55%,#ffffff30,transparent 33%),repeating-linear-gradient(0deg,#ffffff09 0 1px,transparent 1px 29px),linear-gradient(118deg,#18181e,#272b38)}
.bench8 .roomTools{justify-content:flex-start}.bench8 button:first-child{background:var(--acid);color:#141419}.bench8 p{font-size:13px}
.sample8{width:100%;aspect-ratio:.72;position:relative;rotate:9deg;display:grid;place-items:center;max-width:158px;color:var(--acid);border-radius:10px;background:linear-gradient(120deg,#fafcff4a,#ffffff04 36%,#aaebff22),#111522;border:4px double #d7deed;box-shadow:0 14px 30px #0008,3px 1px 0 #fff5}
.lab8 .mini button{border:1px solid #ffffff21;background:linear-gradient(145deg,#fff1,#fff0),#18191f;border-radius:14px}
@container(max-width:520px){.room .medals8 article{padding-left:94px}.medal8{width:63px}.room .bench8{gap:5%}.bench8 button{font-size:13px}.lab8>.roomTools:first-of-type button{padding:8px;font-size:12px}.room .binding .leaves{padding:3px;gap:2px}}

section:has(.room[data-finish]:not([data-finish=original])) :is(nav button,header button,.roomTools button,.index8 button,.bindHead button,.lab input,.room select,.lab .mini button){border-radius:var(--edge8,14px);font-family:var(--copy8,system-ui);border-color:var(--rule8,#fff2)}
section:has(.room[data-finish]:not([data-finish=original])) :is(nav button[aria-pressed=true],.roomTools button[aria-pressed=true],.index8 button[aria-pressed=true]){color:var(--accentInk,#161616);background:var(--signal,#ccff55)}
section:has(.room[data-finish]:not([data-finish=original]):not(.bindPage,.detail,.desk)){background:var(--sky8,none),var(--bg,#101115);color:var(--face8,#fff)}
.room[data-finish]:not([data-finish=original]) :is(.vol8,.medals8 article,.bench8,.mini button){color:white;border-radius:var(--edge8,14px);box-shadow:var(--depth8,none)}
.room[data-finish=mint] :is(h1,h2){font-family:Georgia,serif;letter-spacing:-.04em}
.room[data-finish=heat] :is(h1,h2){font-style:italic}
.room[data-finish=orbit] :is(h1,h2){font-family:system-ui;font-weight:850;letter-spacing:-.05em}
section:has(.room[data-finish=orbit]) :is(header,nav){background:#172541;color:white}
.room[data-finish=orbit]:not(.bindPage,.detail,.desk) :is(.roomHeading p,.roomHeading small){color:#23314f}
.room[data-finish=orbit]:not(.bindPage,.detail,.desk) :is(.roomTools,.index8,.bindHead,.work,.cabinet,.reel,.mini,.samples){background:#1e2d49;border-radius:18px;color:white;padding:8px}
.room[data-finish=orbit].lab8>h2{color:#15244b}
.room[data-finish=orbit].lab8>small,.room[data-finish=orbit].lab8>p,.room[data-finish=orbit].lab8>label,.room[data-finish=orbit].lab8>output{color:#243558}
.room[data-finish=orbit] .index8 button{color:white}
.room[data-finish=orbit] .index8 .primary{background:#2056de}
.room .index8 button[aria-pressed=true]{background:var(--acid);color:#15151b}
`
