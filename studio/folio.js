import {sets,serial,groups} from "./series";

export function reverseFace(i,n,inspect=false){
 return `<div aria-hidden="true" class="imprint ${inspect?"verso":"reverse"}">
 <div class="coin"><div class="guilloche"></div><div class="die">LKR</div></div>
 <span>LOCKER　✦　${sets[i][0]}</span><span>${n==null?"COLLECTOR SERIES":serial(n)+"　/　760"}</span></div>`;
}
export function jacket(side,colour,count,mark,action,progress){
 const back=side==="back";
 return `<main class="room bindPage portfolio"><div class="bookCase cover${colour} ${side}">
 <button class="board" data-room="${back?"end":"read"}" aria-label="${back?"Open last page":"Open binder"}">
 <span class="bindLabel">L K R　 /　 ARCHIVE　 01</span>
 ${back?`<span class="indexTitle">Series index</span><span class="volumes">${groups.map(([name,,size,ink],j)=>`<span style="--ink:${ink}">${name}<b>${progress(j)} / ${size}</b></span>`).join("")}</span>`:
 `<span class="coin"><span class="guilloche"></span><span class="die">LKR</span></span>
 <span class="bookTitle">COLLECTION</span>`}
 <span class="bindTotal">${count} / 760　 PRINTS</span>
 </button><div class="zip" aria-hidden="true"></div></div>
 <div class="roomTools">${action(back?"end":"read",back?"Last page":"Open binder",'class="primary"')}${action("turnCover",back?"Front cover":"Back cover")}${action("custom","Design")}</div>
 ${mark!=null?action("resume","♢  Bookmark · "+serial(mark),'class="link"'):""}
 </main>`;
}
export const folioCSS=`
.room.portfolio .roomTools button{padding:10px 12px;font-size:14px}
.room.portfolio .roomTools{flex-wrap:wrap}
.bookCase{--leather:#292b35;position:relative;width:min(90%,47dvh,430px);aspect-ratio:.76;container-type:inline-size;isolation:isolate;perspective:1150px;touch-action:pan-y;filter:drop-shadow(0 24px 24px #0008)}
.bookCase.cover1{--leather:#135373}.bookCase.cover2{--leather:#742443}.bookCase.cover3{--leather:#94672a}
.bookCase.back{transform:rotate(1deg)}
.bookCase .board{position:absolute;inset:0;width:100%;height:100%;padding:0;overflow:hidden;color:#fff4cc;border-radius:3cqw 6cqw 6cqw 3cqw;border:1px solid #ffffff42;background:linear-gradient(95deg,#fff2,#0005 6%,#fff2 7%,transparent 8% 90%,#0005),repeating-linear-gradient(40deg,#0003 0 1px,transparent 1px 3px),repeating-linear-gradient(-40deg,#fff1 0 1px,transparent 1px 4px),radial-gradient(ellipse at 53% 20%,var(--leather),#080912);box-shadow:inset 0 1px 6px #ffffff55,0 4px #090912,0 6px #888,0 10px #101018;transform-origin:left;touch-action:pan-y}
.bookCase .board:before{content:"";position:absolute;inset:2.6%;border:1px dashed #f5dcb384;border-radius:3cqw;box-shadow:0 0 0 3px #0003}
.bookCase .board:after,.imprint:after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(114deg,transparent 41%,#ffeabb25 49%,transparent 57%) 120% 0/290% 100%}
.zip{position:absolute;right:-2%;top:9%;height:14%;width:5%;border-radius:1cqw;background:linear-gradient(90deg,#664115,#fff9d1,#a57439,#f2da89);box-shadow:1px 4px 5px #0009;pointer-events:none}
.zip:after{content:"";position:absolute;inset:35% 26% 9%;border-radius:1cqw;background:#161523}
.bindLabel,.bindTotal,.bookTitle,.indexTitle,.volumes{position:absolute;left:10%;right:6%;text-align:center}
.bindLabel,.bindTotal{top:10%;font:700 3.4cqw monospace;letter-spacing:.08em}.bindTotal{top:auto;bottom:9%}
.bookTitle,.indexTitle,.die{font:400 10cqw/1 Anton,Impact,sans-serif;letter-spacing:.06em;color:transparent;background:linear-gradient(117deg,#c98e47,#fff9db 29%,#c18b44 38%,#fff8cb 60%,#daa558 90%);background-clip:text;filter:drop-shadow(0 2px 1px #000)}
.bookTitle{bottom:19%}.indexTitle{top:18%}
.volumes{top:30%;left:16%;right:12%;font:650 3.8cqw/1.9 "Manrope Variable",sans-serif}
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
