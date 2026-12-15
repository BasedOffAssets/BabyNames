// The print colours travel with a set. Navigation stays legible across all sets.
export const pressCSS=`
section[data-glow]{
 --ice:#ffeb1a;--blue:#797979;--line:#ffeb1a35;--ink:#101010;
 background:linear-gradient(#0b0b0be6,#101010b8 50%,#090909eb 90%),url(/studio/circuit.svg) center 68%/cover,#0e0e0e
}
section>header,section>nav{background:#101010dc;border-color:var(--line);backdrop-filter:blur(15px)}
section>header b{color:#f9f9f9;font:800 italic 18px "Manrope Variable",sans-serif;letter-spacing:-.06em;display:flex;gap:7px;align-items:center}
section>header b:before{content:none}
section>header b img{width:31px}
section :is(header button,.roomTools button,.actions button,button.primary,.bindHead button,.room select,.issues button,nav button){border-radius:13px;border-color:var(--line);font-weight:700}
section :is(header button,.roomTools button,.actions button,.bindHead button,.room select,.issues button){background:#232323}
section>nav button{color:#bebebe}
section>nav button[aria-pressed=true],section .room button[aria-pressed=true]{background:#2b2b2b;color:var(--ice);box-shadow:inset 0 0 0 1px #ffeb1a38}
section button.primary,section .opening aside button:first-child,section .actions button.primary{background:linear-gradient(120deg,#ffeb1a,#ffeb1a);color:#0f0f0f;border:none;box-shadow:0 4px 18px #ffeb1a20}
section button.primary:enabled:hover{background:#ffeb1a}
section :is(.roomHeading small,.room h2,.overline,.bookMeta,.volume small){color:var(--ice)}
section :is(.roomHeading h1,.shelf+h1,.reveal h1,.lab h1,.room h2){font-family:"Manrope Variable",sans-serif;font-weight:800;letter-spacing:-.055em;text-transform:none}
section .shelf:before,section .stage:before{background:radial-gradient(ellipse,#95959547,transparent 65%);transform:none}
section .portfolio,section .portfolio:has(.back){background:radial-gradient(ellipse at 50% 44%,#8e8e8e35,transparent 63%)}
section .portfolio:before{background:linear-gradient(108deg,transparent,#ffeb1a14,transparent)}
section .bookCase .board:hover{background:var(--leather)}
.bookCase .board:before{border-color:#e2e2e299}
.bookCase .zip{background:linear-gradient(90deg,#515151,#f6f6f6,#939393,#eeeeee)}
.bookCase .board>.clubCover,.bookCase .board>.rear{
 position:absolute;inset:3.5% 4% 3.5% 9%;border-radius:2.4cqw;overflow:hidden;display:flex;flex-direction:column;align-items:center;color:white;box-shadow:0 0 0 .36cqw #ffeb1a,inset 0 0 1.6cqw #0006
}
.bookCase .board>.clubCover{justify-content:flex-end;padding-bottom:5cqw;background:linear-gradient(transparent 59%,#131313 59%),url(/club.svg) center 22%/98% auto no-repeat,repeating-linear-gradient(125deg,#0000 0 9px,#0001 9px 11px),#ffeb1a}
.clubCover span{font:400 20cqw/1.15 Anton,Impact,sans-serif;letter-spacing:-.035em;transform:skew(-10deg);color:#ffeb1a}
.board .clubCover small,.board .rear small,.board .rear b{font:700 3cqw monospace;letter-spacing:.16em;color:#ffeb1a;text-shadow:0 .4cqw .5cqw #121212}
.bookCase .board>.rear{inset:3.5% 9% 3.5% 4%;padding:10% 3%;justify-content:space-between;background:linear-gradient(#0b0b0bad,transparent 58%,#111111f2 90%),url(/studio/circuit.svg) center/cover}
.rear .stamp{width:68%;aspect-ratio:1;background:url(/studio/mark.svg) center/contain no-repeat}
.rear i{width:46%;height:6%;background:repeating-linear-gradient(90deg,white 0 1px,transparent 1px 3px,white 3px 7px,transparent 7px 9px)}
.card .reverse.imprint,.room .verso.imprint{border:.9cqw solid #ececec;background:linear-gradient(#111111e8,#20202055 60%,#0f0f0fec),url(/studio/circuit.svg) center/cover;color:#ffeb1a}
.imprint .die{width:64%;aspect-ratio:54/44;background:url(/studio/mark.svg) center/contain no-repeat;transform:none}
.imprint .coin{background:#151515d6;box-shadow:0 0 0 1cqw #181818,0 0 0 1.35cqw white,0 0 0 3cqw #ffeb1a22,0 0 12cqw #ffeb1a44}
.imprint>span{font-size:3.55cqw;color:white}
.plate .paper{inset:1.65cqw;border-radius:3.4cqw;background:linear-gradient(148deg,#073353,#06122b 30%,#0d1e39)}
.plate.framed .scenePrint{inset:11% 2% 27%;border-radius:2cqw 2cqw 7cqw 2cqw;box-shadow:0 0 0 .3cqw #b9ecff93}
.plate .mast{height:10%;font-size:5cqw}
.plate .mast>span:first-child{display:flex;align-items:center;font-size:5.5cqw;color:#fff;transform:skew(-8deg)}
.plate .mast>span:first-child:before{content:"";margin-right:1.5cqw;width:8cqw;height:7cqw;background:url(/studio/mark.svg) center/contain no-repeat}
.plate .legend{bottom:3.8%;height:20%}
.plate .editionLine{font-size:3.2cqw;font-weight:700;color:#b7f4ff}
.plate .pieceName{letter-spacing:-.018em}
.plate.plated .paper{box-shadow:0 0 0 .45cqw var(--metal)}
.plate.plated .legend{background:linear-gradient(110deg,#04132de6,#0c1e3ad9);inset:auto 2.5% 2% 2.5%;height:24%;border-radius:2cqw 5cqw 2cqw 2cqw;padding:2cqw 3cqw;border:1px solid #c3edff65}
.plate.plated .serialLine{padding-top:1.2cqw}
[data-motion=full] .reveal .plated .varnish:before{content:"";position:absolute;inset:0;mix-blend-mode:screen;background:linear-gradient(115deg,transparent 33%,#6dd9ff3d 41%,#ffffff9c 49%,#b18aff4f 55%,transparent 65%);animation:glint 4s ease-in-out infinite}
@keyframes glint{0%,30%{transform:translateX(-116%)}80%,100%{transform:translateX(116%)}}
@media(max-width:540px){section>nav button{font-size:11px;padding:6px;min-width:0}section>header b{font-size:0;gap:0}section[data-glow]{background-attachment:scroll}}
.lab .cabinet{border:1px solid #ffd87066;background:linear-gradient(#131313,#252322);box-shadow:inset 0 12px 29px #000b}
.lab .cabinet .mini button{border:1px solid var(--metal);background:radial-gradient(ellipse at 50% 0%,#ffffff29,transparent 62%),#141414;box-shadow:0 5px 0 #dad7bf,0 10px 0 #4b473f,0 15px 9px #0009;transition:transform .3s}
.lab .cabinet .mini button:hover{transform:translateY(-5px)}
.lab .mini em{display:block;font:700 11px monospace;color:var(--metal);white-space:normal}
.lab .caseHead{background:linear-gradient(115deg,#111,#383838,#111);text-shadow:1px 2px #000}
.lab .report9{background:repeating-linear-gradient(110deg,#fff1 0 1px,transparent 1px 5px),#161719}
section[data-glow]:has(.lab){background:radial-gradient(ellipse at 32% 30%,#242729,#101011 65%)}
.lab .sample8.featureSlab{border:none;aspect-ratio:1605/2715;background:none}
.lab .sample8 .shellArt{position:absolute;inset:0;width:100%;height:100%}
.lab[data-panel=Grade]>small,.lab[data-panel=Grade]>h1,.lab output:empty{display:none}
section .lab[data-panel=Grade]{padding-top:10px;gap:10px}
.lab .work .bench{padding:18px 0 30px}
.lab .work .bench .case{width:min(78%,clamp(205px,59dvh - 143px,378px))}
.lab .work .bench.expanded{position:relative;top:auto}
.lab .work .bench.expanded .case{width:min(94%,48dvh,458px)}
.lab .work .editor h2{margin:0;font:700 16px "Manrope Variable",sans-serif}
.lab .work .editor .marks9 label{text-transform:none;letter-spacing:normal}
.lab .mini .study9 .portraitSlot{height:auto}
@container(max-width:680px){
 section .lab .work .bench:not(.expanded) .case{width:clamp(142px,22dvh,221px)}
 .lab .work .bench{padding:9px 0 18px}
 .lab .editor{gap:9px}
 .lab .work .roomTools{gap:4px}
 .lab .work .roomTools button{padding:7px;font-size:12px}
}
@container(max-width:440px){
 section>nav{grid-template-columns:repeat(5,minmax(0,1fr));padding-inline:3px;gap:0}
 section>nav button{padding:4px;font-size:12px}
}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important}}
`;
