import {sets,serial,groups} from "./series";

export function reverseFace(i,n,inspect=false){
 return `<div aria-hidden="true" class="imprint ${inspect?"verso":"reverse"}">
 <div class="coin"><div class="guilloche"></div><div class="die">LKR</div></div>
 <span>LOCKER　✦　${sets[i][0]}</span><span>${n==null?"COLLECTOR SERIES":serial(n)+"　/　760"}</span></div>`;
}
function relief(back,count){
 const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join("");
 const scene=back?`
 <circle cx="200" cy="231" r="91" stroke-dasharray="1 4" stroke-width="5"/>
 <circle cx="200" cy="231" r="78"/>
 <path fill="currentColor" d="M225 166 A70 70 0 1 0 263 258 A80 80 0 0 1 225 166"/>
 ${repeat(6,i=>`<ellipse cx="200" cy="231" rx="139" ry="${29+i*6}" transform="rotate(-24 200 231)" opacity=".65"/>`)}
 <circle cx="313" cy="167" r="7" fill="currentColor"/>
 <text x="200" y="382" font-size="15" letter-spacing="6">NIGHTFALL</text>
 <text x="200" y="411" font-size="12" letter-spacing="2">${count} / 760　PRINTS</text>
 <path d="M138 452h124" stroke-width="21" stroke-dasharray="2 2 1 4 5 2 1 2"/>
 <text x="200" y="485" font-size="10" letter-spacing="3">LKR　/　VOL. 01</text>`:`
 ${repeat(72,i=>`<path d="M200 107v${i%6?16:30}" transform="rotate(${5*i} 200 243)"/>`)}
 <circle cx="200" cy="243" r="92" stroke-dasharray="1 3"/>
 <circle cx="200" cy="243" r="78" fill="currentColor"/>
 ${repeat(18,i=>`<path d="M41 ${322+i*4}L115 ${247+i*6}L142 ${264+i*5}L209 ${198+i*6}L277 ${275+i*4}L300 ${249+i*6}L359 ${315+i*4}V393H41Z" fill="var(--leather)" stroke-width="1.6"/>`)}
 <text x="200" y="446" font-size="49" font-weight="700" letter-spacing="3">LOCKER</text>
 <text x="200" y="476" font-size="14" letter-spacing="6">FIRST LIGHT</text>`;
 return `<svg class="relief9" viewBox="0 0 400 534" aria-hidden="true" fill="none" stroke="currentColor">
 <rect x="35" y="35" width="330" height="464" rx="12"/><rect x="41" y="41" width="318" height="452" rx="9" stroke-dasharray="1 4"/>
 <text x="200" y="79" font-size="11" letter-spacing="5">✦　ARCHIVE　01　✦</text>
 ${scene}
 </svg>`
}
export function jacket(side,colour,count,mark,action,progress){
 const back=side==="back";
 return `<main class="room bindPage portfolio">
 <div class="bookCase cover${colour} ${side}">
 <button class="board" data-room="${back?"end":"read"}" aria-label="${back?"Nightfall · Open last page":"First light · Open binder"}">
 ${relief(back,count)}
 </button><div class="zip" aria-hidden="true"></div></div>
 <div class="bookMeta">${back?"Nightfall":"First light"}　 /　 ${count} of 760 prints</div>
 <div class="roomTools">${action(back?"end":"read",back?"Last page":"Open binder",'class="primary"')}${action("turnCover",back?"Front cover":"Back cover")}${action("custom","Design")}</div>
 ${mark!=null?action("resume","♢  Bookmark · "+serial(mark),'class="link"'):""}
 ${back?`<details class="bookIndex"><summary>Series index</summary><div class="volumes">${groups.map(([name,,size,ink],j)=>`<span style="--ink:${ink}">${name}<b>${progress(j)} / ${size}</b></span>`).join("")}</div></details>`:""}
 </main>`;
}
export const folioCSS=`
.room.portfolio .roomTools button{padding:10px 12px;font-size:14px}
.room.portfolio .roomTools{flex-wrap:wrap}
.portfolio{position:relative;isolation:isolate;gap:12px;background:radial-gradient(ellipse at 50% 42%,#174f70 0%,#0f2239 36%,#080b14 74%)}
.portfolio:has(.back){background:radial-gradient(ellipse at 50% 42%,#973620,#38152b 38%,#0b0911 75%)}
.portfolio:before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(#ffe6a68c 1px,transparent 1.6px) 0 0/69px 97px,radial-gradient(#fff8 .7px,transparent 1.3px) 0 0/103px 57px;mask-image:linear-gradient(transparent,#000 36% 62%,transparent)}
.bookCase{--leather:#161e31;--gold:#ffdfa1;position:relative;width:min(87%,49dvh,470px);aspect-ratio:.75;container-type:inline-size;isolation:isolate;perspective:1150px;touch-action:pan-y;filter:drop-shadow(0 21px 21px #0009)}
.bookCase.cover1{--leather:#064e61;--gold:#aef9ff}.bookCase.cover2{--leather:#711731;--gold:#ffc7c7}.bookCase.cover3{--leather:#986529;--gold:#fff4b6}
.bookCase .board{position:absolute;inset:0;width:100%;height:100%;padding:0;overflow:hidden;color:var(--gold);border-radius:2.8cqw 6cqw 6cqw 2.8cqw;border:1px solid #ffffff64;background:var(--leather);box-shadow:0 3px #090912,0 5px #887e6d,0 9px var(--leather),0 10px #fff4;transform-origin:left;touch-action:pan-y}
.jacketArt{position:absolute;inset:0;background:linear-gradient(0deg,#050b1cf5,#050b1c75 17%,transparent 36%),url(/studio/celestial.webp) right center/200% 100%;box-shadow:inset 0 0 1.3cqw #000,inset 0 0 3px white}
.back .jacketArt{background-position:0 0;transform:none}
.bookCase.back .board{border-radius:6cqw 2.8cqw 2.8cqw 6cqw;transform-origin:right}
.bookCase .board:before{content:"";position:absolute;inset:2.1%;border:1px dashed #fff4c6ac;border-radius:3cqw;z-index:1;box-shadow:0 0 0 2px #0003}
.bookCase .board:after,.imprint:after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(114deg,transparent 41%,#ffeabb36 49%,transparent 57%) 120% 0/290% 100%}
.spineFoil{writing-mode:vertical-rl;position:absolute;left:0;top:0;height:100%;width:7%;display:grid;place-items:center;background:linear-gradient(90deg,#fff2,#0001 40%,#0009 88%,#fff4),var(--leather);border-right:1px solid currentColor;font:600 2.4cqw monospace;letter-spacing:.29em}
.back .spineFoil{left:auto;right:0;transform:rotate(180deg)}
.foilStamp{position:absolute;top:5%;left:11%;border:.55cqw double currentColor;border-radius:1cqw;background:#941d15;box-shadow:0 0 0 .45cqw #741510;font:bold 5cqw/1.45 serif;width:8cqw}
.back .foilStamp{left:auto;right:11%}
.titleFoil,.volumeName{position:absolute;left:7%;right:0;text-align:center}
.titleFoil{bottom:10%;font:400 17cqw/1 Anton,Impact,sans-serif;transform:skew(-10deg);letter-spacing:.015em;color:transparent;background:linear-gradient(164deg,#c59241 27%,#fffce1 41%,var(--gold) 49%,#b07728 52%,#fffce4 62%);background-clip:text;filter:drop-shadow(0 .65cqw #251500) drop-shadow(0 0 1cqw #000)}
.volumeName{bottom:5%;font:700 3.2cqw monospace;letter-spacing:.28em;text-shadow:0 1px 4px #000}
.colophon{position:absolute;bottom:6%;left:7%;font:700 3.1cqw monospace;letter-spacing:.1em;text-shadow:0 2px 4px black}
.codeBars{display:block;background:repeating-linear-gradient(90deg,currentColor 0 .6cqw,transparent .6cqw 1.2cqw,currentColor 1.2cqw 1.5cqw,transparent 1.5cqw 2cqw,currentColor 2cqw 3.1cqw,transparent 3.1cqw 3.6cqw);height:6cqw;margin-top:1.4cqw}
.zip{position:absolute;right:-2%;top:9%;height:14%;width:5%;border-radius:1cqw;background:linear-gradient(90deg,#664115,#fff9d1,#a57439,#f2da89);box-shadow:1px 4px 5px #0009;pointer-events:none}
.back .zip{right:auto;left:-2%}
.zip:after{content:"";position:absolute;inset:35% 26% 9%;border-radius:1cqw;background:#161523}
.bookMeta{margin-top:9px;color:#f4e4c8;font:700 12px monospace;text-transform:uppercase;letter-spacing:.12em}
.bookIndex{width:min(340px,90%);padding:12px;font-size:14px}.bookIndex summary{cursor:pointer}
.volumes{padding:10px 0;text-align:left;font:650 14px/2 "Manrope Variable",sans-serif}
.die{font:400 10cqw/1 Anton,Impact,sans-serif;color:transparent;filter:drop-shadow(0 2px 1px #000)}
@media(prefers-reduced-motion:no-preference){
[data-motion=full] .portfolio:before{animation:celestialDust 19s linear infinite alternate}
[data-motion=full] .bookCase.back{animation-name:phoenixTurn}
}
@keyframes celestialDust{to{background-position:40px -97px,-44px -57px}}
@keyframes phoenixTurn{from{transform:rotateY(86deg);opacity:.25}}
.volumes>span{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #fff2}
.volumes b{color:var(--ink);font:600 3.7cqw monospace}
.coin{position:absolute;inset:20% 13% auto 17%;aspect-ratio:1;display:grid;place-items:center;border:1px solid currentColor;border-radius:50%;box-shadow:0 0 0 1cqw #0005,0 0 0 1.3cqw currentColor,0 0 0 3cqw #ffffff12}
.guilloche{position:absolute;inset:1%;border-radius:50%;background:repeating-conic-gradient(currentColor 0deg,transparent 1.3deg 3deg),repeating-radial-gradient(circle,currentColor 0 .24cqw,transparent .38cqw 1cqw);mask-image:radial-gradient(black 0,transparent 35%,black 68%)}
.die{font-size:28cqw;transform:skew(-10deg) rotate(-12deg);letter-spacing:-.04em}
.card .reverse.imprint,.room .verso.imprint{container-type:inline-size;display:flex;justify-content:space-between;padding:11% 0;overflow:hidden;color:var(--acid);border:.18em solid #dee0ee;background:repeating-conic-gradient(from 12deg,#ffffff13 0 1deg,transparent 1deg 6deg),radial-gradient(circle,#101124 17%,var(--deep),#090a18 71%);box-shadow:inset 0 0 0 3px #10101c,inset 0 0 0 4px var(--acid)}
.imprint .coin{inset:50% 13% auto;transform:translateY(-50%)}
.imprint .die{background:linear-gradient(130deg,#fff,var(--acid) 38%,white 50%,var(--acid) 66%);background-clip:text}
.imprint>span{font:700 4.3cqw monospace;text-transform:uppercase;letter-spacing:.09em}
.bookCase.closing .board{transform-origin:right}
.bindPage .pocket:not(.missing):before{content:"";position:absolute;inset:3% auto 3% 2%;width:3%;background:#ffffff26;border-right:1px solid #fff4;pointer-events:none}
.bindPage .leaves{border:1px solid #fff5;box-shadow:1px 2px #889,2px 4px #282830,3px 6px #aab,4px 9px #262630}
.swatchRow{max-height:190px;overflow-y:auto;padding:5px}.swatchRow button[aria-pressed=true]{outline:2px solid white;outline-offset:2px}
.room .bookLine{display:flex;flex-wrap:wrap;gap:5px;justify-content:center}
.room .bookLine button{font-size:12px;padding:8px 12px}
.bindPage .binding{touch-action:pan-y}
.bindPage .binding.sorting{touch-action:none}
.binding.facing{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:32px;width:min(100%,94dvh,1010px);padding:14px;background:linear-gradient(95deg,#ffffff09,transparent 45%,#0009 50%,transparent 55%,#ffffff0b),var(--leather)}
.binding.facing .rings{left:calc(50% - 15px)}
.facing .leaves:nth-child(2){transform-origin:right}
.emptySlip{border:1px solid #ffffff30;border-radius:5px;background:linear-gradient(112deg,#ffffff0e,transparent 50%,#ffffff15),#101018a6;box-shadow:inset 3px 0 #ffffff12}
.leaves .emptyRoom{grid-column:1/-1}
@media(prefers-reduced-motion:no-preference){
[data-motion=full] .pocket.slidingIn{animation:sideLoad .4s ease-out}
}
@keyframes sideLoad{from{opacity:0;translate:35% 0;rotate:5deg}}
@keyframes bookSwing{from{transform:rotateY(-88deg);opacity:.15}}
@keyframes openBoard{to{transform:rotateY(-110deg);opacity:0}}
@keyframes unzip{to{transform:translateY(465%)}}
@keyframes coinSpin{to{transform:rotate(1turn)}}
@keyframes polishCover{0%,20%{background-position:120% 0}65%,100%{background-position:-20% 0}}
@keyframes driftPrint{to{transform:scale(1.055) translateX(-1%)}}
@keyframes film{from{transform:translateX(-78%)}to{transform:translateX(78%)}}
@media(prefers-reduced-motion:no-preference){
[data-motion=full] .bookCase{animation:bookSwing .48s ease-out}
[data-motion=full] .bookCase.unseal .board{animation:openBoard .4s .16s ease-in both}
[data-motion=full] .unseal .zip{animation:unzip .22s ease-in both}
[data-motion=full] .guilloche{animation:coinSpin 46s linear infinite}
[data-motion=full] :is(.board,.imprint):after{animation:polishCover 6s ease-in-out infinite}
[data-motion=full] .plate .scenePrint canvas{animation:driftPrint 8s ease-in-out infinite alternate}
[data-motion=full] .scenePrint:after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 25%,#fff2 50%,transparent 65%);animation:film 4.6s ease-in-out infinite alternate}
[data-motion=full] .shelf .object.printed:after{animation:polishCover 5.8s ease-in-out infinite}
[data-motion=full] .leaves.nextPage{animation:bookSwing .49s cubic-bezier(.18,.72,.32,1)}
}
`;
