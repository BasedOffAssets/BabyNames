// The print colours travel with a set. Navigation stays legible across all sets.
export const pressCSS=`
section[data-glow]{
 --ice:#8befff;--blue:#169bdc;--line:#b2dfff35;--ink:#071122;
 background:linear-gradient(#040b19e6,#071022b8 50%,#030915eb 90%),url(/studio/roof.webp) center 68%/cover,#070d20
}
section>header,section>nav{background:#071123dc;border-color:var(--line);backdrop-filter:blur(15px)}
section>header b{color:#f5faff;font:800 italic 18px "Manrope Variable",sans-serif;letter-spacing:-.06em;display:flex;gap:7px;align-items:center}
section>header b:before{content:none}
section>header b img{width:31px}
section :is(header button,.roomTools button,.actions button,button.primary,.bindHead button,.room select,.issues button,nav button){border-radius:13px;border-color:var(--line);font-weight:700}
section :is(header button,.roomTools button,.actions button,.bindHead button,.room select,.issues button){background:#142341}
section>nav button{color:#adbfdf}
section>nav button[aria-pressed=true],section .room button[aria-pressed=true]{background:#12314b;color:var(--ice);box-shadow:inset 0 0 0 1px #83eaff38}
section button.primary,section .opening aside button:first-child,section .actions button.primary{background:linear-gradient(120deg,#a4faff,#64cfff);color:#071021;border:none;box-shadow:0 4px 18px #6ed4ff20}
section button.primary:enabled:hover{background:#b3faff}
section :is(.roomHeading small,.room h2,.overline,.bookMeta,.volume small){color:var(--ice)}
section :is(.roomHeading h1,.shelf+h1,.reveal h1,.lab h1,.room h2){font-family:"Manrope Variable",sans-serif;font-weight:800;letter-spacing:-.055em;text-transform:none}
section .shelf:before,section .stage:before{background:radial-gradient(ellipse,#4ea1ff47,transparent 65%);transform:none}
section .portfolio,section .portfolio:has(.back){background:radial-gradient(ellipse at 50% 44%,#459aff35,transparent 63%)}
section .portfolio:before{background:linear-gradient(108deg,transparent,#a4ebff14,transparent)}
section .bookCase .board:hover{background:var(--leather)}
.bookCase .board:before{border-color:#c6ecff99}
.bookCase .zip{background:linear-gradient(90deg,#3a537c,#eff9ff,#7196ce,#daf7ff)}
.bookCase .board>.nightCover,.bookCase .board>.rear{
 position:absolute;inset:3.5% 4% 3.5% 9%;border-radius:2.4cqw;overflow:hidden;display:flex;flex-direction:column;align-items:center;color:white;box-shadow:0 0 0 .36cqw #a0cefb,inset 0 0 1.6cqw #0006
}
.bookCase .board>.nightCover{justify-content:flex-end;padding-bottom:5cqw;background:linear-gradient(transparent 44%,#09152d35 61%,#050e22fa 96%),url(/studio/airtime.webp) center/cover}
.nightCover span{font:400 21cqw/1.1 Anton,Impact,sans-serif;letter-spacing:-.035em;transform:skew(-11deg);background:linear-gradient(#ffffff,#c2d1ff 48%,#72caff 49%,#edfcff 83%);background-clip:text;color:transparent;filter:drop-shadow(0 .75cqw .6cqw #000)}
.board .nightCover small,.board .rear small,.board .rear b{font:700 3cqw monospace;letter-spacing:.16em;color:var(--gold);text-shadow:0 .4cqw .5cqw #04142d}
.bookCase .board>.rear{inset:3.5% 9% 3.5% 4%;padding:10% 3%;justify-content:space-between;background:linear-gradient(#030a21ad,transparent 58%,#03112ff2 90%),url(/studio/roof.webp) center/cover}
.rear .stamp{width:68%;aspect-ratio:1;background:linear-gradient(40deg,var(--gold),#fff 43%,#71beee 48%,#eee 56%,var(--gold));mask:url(/studio/mark.svg) center/contain no-repeat}
.rear i{width:46%;height:6%;background:repeating-linear-gradient(90deg,white 0 1px,transparent 1px 3px,white 3px 7px,transparent 7px 9px)}
.card .reverse.imprint,.room .verso.imprint{border:.9cqw solid #e3edff;background:linear-gradient(#05112be8,#08234955 60%,#071021ec),url(/studio/roof.webp) center/cover;color:#adf3ff}
.imprint .die{width:64%;aspect-ratio:54/44;background:linear-gradient(125deg,#fff 20%,var(--acid) 33%,#fff 41%,#899ade 56%,#fff 59%,#8dffff);mask:url(/studio/mark.svg) center/contain no-repeat;transform:none}
.imprint .coin{background:#061535d6;box-shadow:0 0 0 1cqw #081938,0 0 0 1.35cqw white,0 0 0 3cqw #88d6ff22,0 0 12cqw #61c9ff44}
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
@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important}}
`;
