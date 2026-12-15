// Edition colours and finish ranks belong to the print, independently of the chrome.
export const pressCSS=`
section[data-glow]{background:radial-gradient(ellipse at 50% 42%,#303034 0,#131315 56%,#101011 82%)}
section>header,section>nav{background:#111113;border-color:#333336}
section>header b{color:#ff6129;font-weight:800;letter-spacing:2px}
section>header button,section .roomTools button,section .actions button,section button.primary,section>nav button{border-radius:9px}
section>nav button[aria-pressed=true],section .room button[aria-pressed=true],section button.primary,section .opening aside button:first-child{background:#ff6129;color:#101011}
section .roomHeading small,section .room h2,section .overline{color:#ff8456}
section .roomHeading h1,.shelf+h1,.reveal h1{font-family:"Manrope Variable",sans-serif;font-weight:800;letter-spacing:-.06em;text-transform:none}
section main:has(.shelf){position:relative;isolation:isolate}
section main:has(.shelf):before{content:"03";position:absolute;top:8%;left:50%;translate:-50% 0;color:#ffffff09;font:56dvh/1 Anton,Impact,sans-serif;z-index:-1}
section .shelf:before{opacity:.5}
section .portfolio,section .portfolio:has(.back){background:transparent}
section .portfolio:before{background:linear-gradient(108deg,transparent,#ffffff06,transparent)}
.bookCase .board>.starCover,.bookCase .board>.rear{position:absolute;inset:3.5% 4% 3.5% 8%;border-radius:2.2cqw;overflow:hidden;display:flex;flex-direction:column;color:white;box-shadow:0 0 0 .4cqw #ddd,inset 0 0 1.6cqw #0006}
.bookCase .board>.starCover{align-items:center;justify-content:flex-end;padding-bottom:5cqw;background:linear-gradient(transparent 58%,#09090be0 96%),url(/star.webp) center/cover}
.starCover span{font:400 20cqw/1.1 Anton,Impact,sans-serif;letter-spacing:-.025em;background:linear-gradient(#fff,#c3c3c5 37%,#858582 42%,#eee 55%,white 82%);background-clip:text;color:transparent;filter:drop-shadow(0 .8cqw .6cqw #000)}
.board .starCover small,.board .rear small,.board .rear b{font:700 3cqw monospace;letter-spacing:.13em;color:var(--gold)}
.bookCase .board>.rear{inset:3.5% 8% 3.5% 4%;padding:11% 3%;justify-content:space-between;align-items:center;background:repeating-linear-gradient(125deg,#fff1 0 1px,transparent 1px 8px),linear-gradient(135deg,var(--leather),#0c0c0e)}
.rear .stamp{width:72%;aspect-ratio:1;background:linear-gradient(40deg,var(--gold),#fff 43%,#777 48%,#eee 56%,var(--gold));mask:url(/studio/mark.svg) center/contain no-repeat}
.rear i{width:46%;height:6%;background:repeating-linear-gradient(90deg,white 0 1px,transparent 1px 3px,white 3px 7px,transparent 7px 9px)}
.card .reverse.imprint,.room .verso.imprint{border:.7cqw solid #eee;background:repeating-linear-gradient(32deg,#0002 0 3px,#fff1 3px 4px),linear-gradient(145deg,#18181e 15%,var(--deep),#111114 86%)}
.imprint .die{font:normal 57cqw/.95 sans-serif;background:linear-gradient(125deg,#fff 20%,var(--acid) 33%,#fff 41%,#767679 56%,#fff 59%,var(--acid));background-clip:text;transform:rotate(-10deg);letter-spacing:0}
.imprint .coin{background:#101014af}
.imprint>span{font-size:3.65cqw;color:white}
.plate .paper{inset:1.9cqw;border-radius:3.4cqw;background:#111114}
.plate.framed .scenePrint{inset:11% 2% 27%;border-radius:1.4cqw;box-shadow:none}
.plate .mast{height:10%;font-size:5.2cqw}
.plate .mast>span:first-child{font-size:6cqw;color:#fff;transform:none}
.plate .mast>span:first-child:before{content:"★ ";color:var(--acid)}
.plate .legend{bottom:3.6%;height:21%}
.plate .editionLine{font-size:3.2cqw;font-weight:700}
.plate .pieceName{letter-spacing:-.018em}
.plate.plated .paper{box-shadow:0 0 0 .45cqw var(--metal)}
.plate.plated .legend{background:linear-gradient(110deg,#0e0e13d9,#17171be3);inset:auto 2.5% 2% 2.5%;height:24%;border-radius:2cqw;padding:2.2cqw 3cqw;border:1px solid #ffffff4f}
.plate.plated .serialLine{padding-top:1.3cqw}
[data-motion=full] .reveal .plated .varnish:before{content:"";position:absolute;inset:0;mix-blend-mode:screen;background:linear-gradient(115deg,transparent 33%,#6dd9ff3d 41%,#ffffff9c 49%,#ffe3874f 55%,transparent 65%);animation:glint3 4s ease-in-out infinite}
@keyframes glint3{0%,30%{transform:translateX(-116%)}80%,100%{transform:translateX(116%)}}
@media(max-width:620px){section>header b:before{content:none}}
@media(max-width:540px){section>nav button{font-size:11px;padding:6px;min-width:0}section>header b{font-size:10px;letter-spacing:.04em}}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important}}
`;
