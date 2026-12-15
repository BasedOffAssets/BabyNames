export const spaceCSS=`
.lx-strip{display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin:12px 0 18px;min-width:0}
.lx-strip summary{cursor:pointer;font-size:13px}.lx-profile{position:relative;isolation:isolate;overflow:hidden;padding:16px 24px;border-radius:17px;color:white;font:900 22px/1.2 system-ui;letter-spacing:-.04em;flex:1 1 280px;overflow-wrap:anywhere}
.lx-profile:before{content:"";position:absolute;inset:-90%;z-index:-1;background:linear-gradient(112deg,#101017 40%,#1112 54%,#111a 62%);animation:lx-glow 7s ease infinite alternate}.lx-profile small{display:block;font:600 12px/1.7 system-ui;letter-spacing:0}
.lx-sheet{margin:auto;border:1px solid #ffffff25;color:#f8faf7;background:#19191f;border-radius:24px;padding:0;width:min(640px,96vw);max-width:100vw;max-height:90dvh;overscroll-behavior:contain;box-shadow:0 30px 110px #0007;animation:lx-up calc(.32s * var(--lx)) ease-out}
.lx-sheet::backdrop{background:#0a0a11a6;backdrop-filter:blur(6px)}
.lx-inner{margin:auto;max-width:850px;padding:0 22px calc(24px + env(safe-area-inset-bottom));font:500 15px/1.5 system-ui}
.lx-inner h2{margin:8px 0 20px;font:900 clamp(28px,5vw,44px)/1 system-ui;letter-spacing:-.05em;color:white}.lx-inner h3{font-size:19px;color:white}.lx-inner p{color:#c7c8cf}
.lx-handle{display:flex;position:sticky;top:0;z-index:4;align-items:center;justify-content:space-between;padding:10px 0;background:#19191f;touch-action:none;color:#ceff54;font:700 12px monospace}.lx-handle:after{content:"";position:absolute;left:46%;top:10px;width:8%;height:4px;background:#ffffff42;border-radius:4px}
.lx-inner label{display:block;margin:14px auto}
.lx-inner :is(input,textarea,select){display:block;accent-color:#caff45;border:1px solid #46464e;background:#111116;color:white;border-radius:12px;min-height:44px;width:100%;padding:10px;margin:6px 0 12px;font:500 16px system-ui;box-sizing:border-box}
.lx-inner input[type=range]{padding:0}.lx-inner textarea{min-height:86px}
.lx-row{display:flex;gap:7px;flex-wrap:wrap;align-items:center}.lx-inner .lx-row{margin:14px 0}
:is(.lx-strip,.lx-inner,.lx-float) button,.tile button.lx-open{border-radius:24px;min-height:42px;padding:10px 15px;font:700 13px/1.2 system-ui;background:#292930;border:1px solid #ffffff21;color:#fff;cursor:pointer}
:is(.lx-inner,.lx-strip) button:is(:hover,[aria-pressed=true]),.lx-float button{color:#151516;background:#caff45}.lx-inner button:disabled{opacity:.5}
.lx-grid,.lx-side{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:16px 0}.lx-side{grid-template-columns:1fr 1fr}
.lx-grid button{border-radius:14px;padding:8px;overflow-wrap:anywhere}.lx-grid img,.lx-side img{width:100%;height:145px;object-fit:contain;display:block;margin-bottom:8px;animation:lx-reveal calc(.5s * var(--lx)) both}
.lx-focus,.lx-canvas{position:relative;overflow:hidden;display:grid;place-items:center;border-radius:20px;background:radial-gradient(ellipse,#595969,#24242b);height:min(46dvh,510px)}
.lx-focus img{position:absolute;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 12px 14px #1116)}
.lx-canvas{aspect-ratio:4/5;height:auto;width:min(100%,360px);margin:auto}.lx-canvas strong{position:absolute;top:6%;font:900 36px system-ui;color:#ffffff50}.lx-canvas img{position:absolute;transform:translate(-50%,-50%);max-width:none}
.lx-crop{position:relative;touch-action:none;width:fit-content;max-width:100%;margin:auto;overflow:hidden}.lx-crop img{display:block;max-width:100%;max-height:44dvh}.lx-crop i{position:absolute;border:2px solid #caff45;box-shadow:0 0 0 800px #0007;pointer-events:none}
.lx-wheel{width:176px;aspect-ratio:1;margin:auto;border-radius:50%;cursor:crosshair;background:conic-gradient(red,yellow,lime,cyan,blue,magenta,red)}
.lx-float{position:fixed;z-index:12;bottom:23px;right:22px;display:flex;gap:6px;filter:drop-shadow(0 5px 12px #0003)}
.lx-cover img{width:54px;height:64px;object-fit:contain}.lx-key .lx-float,body:has(dialog[open]) .lx-float{display:none}
.tile button.lx-open{position:absolute;left:4px;top:5px;z-index:2;width:34px;min-height:34px;padding:0;font-size:16px;background:#15151bbb}
.items .tile{container-type:inline-size;min-width:0}
.tile .lx-open .inspect-label{display:none}
@container (max-width:86px){
 .items .tile button.lx-open{position:static;display:flex;width:100%;min-height:40px;border-radius:9px;background:#ffffff0d}
 .tile button.lx-open svg{display:none}
 .tile button.lx-open .inspect-label{display:inline;font-size:11px}
 .items .tile button.fav{min-width:38px;min-height:38px}
 .items .tile .pick strong,.items .tile .pick small{padding-inline:5px}
}
.lx-on .mast nav button{position:relative}.lx-tab{position:absolute;inset:auto 27% 1px;height:3px;background:currentColor;border-radius:6px}
.lx-cue{position:fixed;z-index:2147483646;pointer-events:none;color:#ff426a;font-size:36px}.lx-cue.shutter{inset:0}.lx-cue i{display:block;height:50%;background:#16161b;animation:lx-snap var(--cue) both}.lx-cue i+i{transform-origin:bottom}.lx-cue i:first-child{transform-origin:top}
.lx-cue:is(.develop,.archive){left:50%;top:50%;background:#f6f3ed;color:#17171c;padding:10px 10px 20px;border-radius:10px;text-align:center;font:bold 12px monospace;box-shadow:0 20px 80px #0008;animation:lx-develop var(--cue) both}.lx-cue.archive{animation-name:lx-away}.lx-cue img{width:180px;height:230px;display:block;background:#dfdbd4;object-fit:contain;margin-bottom:14px}
.lx-on .lx-strip,.lx-on .pick{animation:lx-in calc(.32s * var(--lx)) both}
@keyframes lx-in{from{opacity:0;translate:12px 0}}
@keyframes lx-up{from{opacity:.4;translate:0 48px}}
@keyframes lx-glow{to{translate:13% 3%}}
@keyframes lx-snap{0%,100%{transform:scaleY(0)}43%,52%{transform:scaleY(1)}}
@keyframes lx-reveal{from{filter:brightness(0);opacity:.6}}
@keyframes lx-develop{0%{transform:translate(-50%,-30%) rotate(9deg);filter:brightness(2);opacity:.2}60%{transform:translate(-50%,-50%) rotate(-4deg)}100%{opacity:0;transform:translate(-50%,-60%) scale(.86)}}
@keyframes lx-away{from{transform:translate(-50%,-50%)}to{transform:translate(40%,40%) rotate(12deg) scale(.4);opacity:0}}
@media(max-width:950px){.lx-float{bottom:calc(84px + env(safe-area-inset-bottom));right:12px}.lx-strip>.lx-row{flex-wrap:nowrap;overflow-x:auto;width:100%;scrollbar-width:none}.lx-strip>.lx-row button{flex:none;white-space:nowrap}.lx-strip{margin:9px 0}.lx-on main{padding-bottom:165px}.lx-hand .lx-float{left:12px;justify-content:center}.lx-hand .lx-float button{flex:1;min-height:50px}.lx-hand .lx-strip>.lx-row button{min-height:48px}}
@media(max-width:680px){.lx-sheet{width:100%;margin:auto 0 0;border-radius:22px 22px 0 0;max-height:94dvh}.lx-inner{padding-inline:16px}.lx-grid{grid-template-columns:1fr 1fr}.lx-full{height:100dvh;max-height:100dvh;border-radius:0}.lx-key .mast nav{visibility:hidden}.lx-on .mast nav button{min-width:0;font-size:clamp(9px,2.6vw,12px);padding-inline:2px}}
@media(min-width:681px){.lx-full{width:min(920px,94vw)}.lx-full .lx-inner{display:grid;grid-template-columns:1fr 1fr;gap:8px 20px}.lx-full .lx-inner>*{grid-column:2}.lx-full .lx-inner .lx-handle{grid-column:1/-1}.lx-full .lx-inner .lx-focus{grid-column:1;grid-row:2/12;position:sticky;top:72px;height:61dvh}}
.lx-still *{animation-duration:.001ms!important;animation-iteration-count:1!important;transition-duration:.001ms!important}
@media(prefers-reduced-motion:reduce){.lx-on *{animation-duration:.001ms!important;animation-iteration-count:1!important;transition-duration:.001ms!important}}
`
