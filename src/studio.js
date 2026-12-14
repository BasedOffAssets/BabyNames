'use strict';
// The editor only stages cosmetic values. Saving is always an explicit action.
function installStudio(ctx){
  const {Locker,form,el,button,read,write,tell,open,dialog,download,copy,allowed,lookWith,words,typed,replace,choose,current,locked,look,img,saved,thumb,panel,sections,route,known,discovered,styleKey,frame,inspect,confirmed}=ctx;
  const $=Locker.$, prefs=Locker.prefs;
  const group=(...nodes)=>{const g=el('div','tools');g.append(...nodes);return g;};
  const head=(text)=>el('h3','subhead',text);
  const desc=text=>el('p','sub',text);
  const entries=o=>Object.entries(o);
  const slug=(key,id)=>key+':'+id;
  const valueMap=()=>Object.fromEntries(entries({...current,...typed()}).filter(([key])=>allowed.has(key)).map(([k,v])=>[k,Number(v)]));
  const colours=()=>entries(valueMap()).filter(([k])=>/_tone\d*$/.test(k));
  const hex=id=>'#'+(id&0xffffff).toString(16).padStart(6,'0');
  const day=time=>new Date(time).toLocaleString(prefs.locale||'en-GB');
  function input(type,value,title){
    const n=el('input');n.type=type;n.value=value;n.setAttribute('aria-label',title);return n;
  }
  function select(options,name){
    const n=el('select');n.setAttribute('aria-label',name);
    for(const [key,title] of entries(options))n.add(new Option(title,key));
    return n;
  }
  function field(title,node){
    const n=el('label','control',title);n.append(node);return n;
  }
  function preview(values){
    const pic=el('img','preview');pic.alt='Avatar preview';pic.loading='lazy';pic.decoding='async';pic.src=lookWith(values).href;
    return pic;
  }
  function stage(values,style){
    if(style && style!==styleKey)return tell('This look uses another avatar style.');
    const filtered=entries(values).filter(([key,id])=>allowed.has(key)&&Number.isSafeInteger(id)&&id>=-1);
    if(!filtered.length)return tell('No compatible properties.');
    replace(Object.fromEntries(filtered.filter(([key,id])=>current[key]!==id)));
    tell(filtered.length===Object.keys(values).length?'Preview ready · Save to apply':'Only supported fields were restored');
  }
  function jsonFile(callback){
    const f=input('file','','Load JSON');f.accept='.json,application/json';
    f.onchange=async()=>{
      try{
        const file=f.files[0];if(!file||file.size>500000)throw Error();
        const data=JSON.parse(await file.text());
        if(!data?.values||typeof data.values!=='object'||Array.isArray(data.values))throw Error();
        callback(data);
      }catch{tell('Choose a valid Locker snapshot.');}
    };f.click();
  }
  async function request(path,options={}){
    const r=await fetch(path,options);
    if(!r.ok)throw Error(r.status===401?'Session expired. Sign in again.':'Could not load this data. Check storage and try again.');
    return r.json();
  }
  const post=body=>request('/backups',{method:'POST',body:new URLSearchParams({...body,_csrf:document.querySelector('meta[name="csrf"]').content})});
  const discovery={discover:'Rarity inspector',history:'Catalogue time machine',tracker:'New item tracker',combos:'Combination finder',timeline:'Avatar timeline',compare:'Before & after',smart:'Smart search'};
  const extras={plus:'Advanced settings',binder:'Card binder',match:'Photo match',signals:'Rare finds',past:'Time machine',profile:'Profile',debug:'Diagnostics',app:'Install & offline'};
  const specials={...extras,museum:'Collection museum',dna:'Avatar DNA',room:'Scene settings',god:'Layer editor',inspector:'Inspector',cards:'Card Workshop',book:'Lookbook',research:'Research'};
  const historic=[{"category":"outfit","id":1017862,"title":"bareft04","collection":"Forever 21"},{"category":"outfit","id":1017896,"title":"bareft04 hat","collection":"Forever 21"},{"category":"outfit","id":1017883,"title":"bareft04b","collection":"Forever 21"},{"category":"outfit","id":1017897,"title":"bareft04b hat","collection":"Forever 21"},{"category":"outfit","id":1017885,"title":"bareft04c","collection":"Forever 21"},{"category":"outfit","id":1017898,"title":"bareft04c hat","collection":"Forever 21"},{"category":"outfit","id":1017863,"title":"bareft05","collection":"Forever 21"},{"category":"outfit","id":1017887,"title":"bareft05b","collection":"Forever 21"},{"category":"outfit","id":1017888,"title":"bareft05c","collection":"Forever 21"},{"category":"outfit","id":1017864,"title":"bareft06","collection":"Forever 21"},{"category":"outfit","id":1017899,"title":"bareft06 hat","collection":"Forever 21"},{"category":"outfit","id":1017889,"title":"bareft06b","collection":"Forever 21"},{"category":"outfit","id":1017900,"title":"bareft06b hat","collection":"Forever 21"},{"category":"outfit","id":1017891,"title":"bareft06c","collection":"Forever 21"},{"category":"outfit","id":1017901,"title":"bareft06c hat","collection":"Forever 21"},{"category":"outfit","id":923271,"title":"baresm4","collection":"Steve Madden"},{"category":"outfit","id":944134,"title":"baresm4b","collection":"Steve Madden"},{"category":"outfit","id":923273,"title":"baresm5","collection":"Steve Madden"},{"category":"outfit","id":944135,"title":"baresm5b","collection":"Steve Madden"},{"category":"outfit","id":923275,"title":"baresm6","collection":"Steve Madden"},{"category":"outfit","id":944136,"title":"baresm6b","collection":"Steve Madden"},{"category":"outfit","id":971782,"title":"Batman","collection":"Batman v Superman"},{"category":"outfit","id":971785,"title":"Superman","collection":"Batman v Superman"},{"category":"outfit","id":971786,"title":"Wonder Woman","collection":"Batman v Superman"},{"category":"outfit","id":1017859,"title":"bareft01","collection":"Forever 21"},{"category":"outfit","id":1017874,"title":"bareft01b","collection":"Forever 21"},{"category":"outfit","id":1017875,"title":"bareft01c","collection":"Forever 21"},{"category":"outfit","id":1017860,"title":"bareft02","collection":"Forever 21"},{"category":"outfit","id":1017893,"title":"bareft02 hat","collection":"Forever 21"},{"category":"outfit","id":1017876,"title":"bareft02b","collection":"Forever 21"},{"category":"outfit","id":1017894,"title":"bareft02b hat","collection":"Forever 21"},{"category":"outfit","id":1017878,"title":"bareft02c","collection":"Forever 21"},{"category":"outfit","id":1017895,"title":"bareft02c hat","collection":"Forever 21"},{"category":"outfit","id":1017861,"title":"bareft03","collection":"Forever 21"},{"category":"outfit","id":1017881,"title":"bareft03b","collection":"Forever 21"},{"category":"outfit","id":1017882,"title":"bareft03c","collection":"Forever 21"},{"category":"outfit","id":975592,"title":"barebm18c","collection":"Fall Fashion"},{"category":"outfit","id":923267,"title":"baresm1","collection":"Steve Madden"},{"category":"outfit","id":944142,"title":"baresm1b","collection":"Steve Madden"},{"category":"outfit","id":923268,"title":"baresm2","collection":"Steve Madden"},{"category":"outfit","id":944143,"title":"baresm2b","collection":"Steve Madden"},{"category":"outfit","id":923270,"title":"baresm3","collection":"Steve Madden"},{"category":"outfit","id":944144,"title":"baresm3b","collection":"Steve Madden"},{"category":"outfit","id":944145,"title":"baresm3c","collection":"Steve Madden"},{"category":"outfit","id":957105,"title":"barejo4","collection":"Joie"},{"category":"outfit","id":957109,"title":"barejo4b","collection":"Joie"},{"category":"outfit","id":957110,"title":"barejo4c","collection":"Joie"},{"category":"outfit","id":957106,"title":"barejo5","collection":"Joie"},{"category":"outfit","id":957113,"title":"barejo5c","collection":"Joie"},{"category":"outfit","id":957107,"title":"barejo6","collection":"Joie"},{"category":"outfit","id":957114,"title":"barejo6b","collection":"Joie"},{"category":"outfit","id":944137,"title":"barejo1b","collection":"Joie"},{"category":"outfit","id":944138,"title":"barejo1c","collection":"Joie"},{"category":"outfit","id":944139,"title":"barejo1d","collection":"Joie"},{"category":"outfit","id":901027,"title":"barejo2","collection":"Joie"},{"category":"outfit","id":944140,"title":"barejo2b","collection":"Joie"},{"category":"outfit","id":944141,"title":"barejo2c","collection":"Joie"},{"category":"outfit","id":901028,"title":"barejo3","collection":"Joie"},{"category":"outfit","id":901029,"title":"barett1","collection":"Tanya Taylor"},{"category":"outfit","id":901030,"title":"barett2","collection":"Tanya Taylor"},{"category":"outfit","id":901031,"title":"barett3","collection":"Tanya Taylor"},{"category":"outfit","id":901032,"title":"barewm1","collection":"W Magazine"},{"category":"outfit","id":901033,"title":"barewm2","collection":"W Magazine"},{"category":"outfit","id":901034,"title":"barewm3","collection":"W Magazine"},{"category":"outfit","id":901021,"title":"barebg1","collection":"Bergdorf Goodman"},{"category":"outfit","id":901022,"title":"barebg2","collection":"Bergdorf Goodman"},{"category":"outfit","id":901023,"title":"barebg3","collection":"Bergdorf Goodman"},{"category":"outfit","id":901024,"title":"barebg4","collection":"Bergdorf Goodman"}];
  const sky={Aurora:'#166559',Galaxy:'#352454',Lightning:'#304469',Snowfall:'#405567',Neon:'#65204d'};
  let refresh;
  const palette=v=>[...new Set(entries(v).filter(([k,id])=>/_tone\d*$/.test(k)&&id>=0).sort(([k],[l])=>Number(garment.test(l))-Number(garment.test(k))).map(([,id])=>hex(id)))];
  const root=document.documentElement;
  let beforeTint;
  let adaptive=read('adaptive',false);
  function tint(){
    if(!adaptive)return;
    beforeTint ||= ["--panel","--accent","--contrast"].map(k=>[k,root.style.getPropertyValue(k)]);
    const color=palette(valueMap())[0]||'#8793af';
    const rgb=color.slice(1).match(/../g).map(x=>parseInt(x,16));
    const accent=rgb.map(n=>Math.round(n*.56+112));
    root.style.setProperty('--accent','rgb('+accent.join(',')+')');
    root.style.setProperty('--contrast','#09090b');
    root.style.setProperty('--panel','rgb('+rgb.map(n=>Math.round(15+n*.08)).join(',')+')');
  }
  const css=el('style','',`
    .nightnav{display:flex;max-width:100%;margin:0 0 12px;gap:6px;overflow:auto;padding:8px 0;scrollbar-width:thin}
    .toolDirectory{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(142px,100%),1fr));gap:7px}
    .toolDirectory h3,.toolDirectory p{grid-column:1/-1;margin:14px 0 3px}
    .toolDirectory button{min-height:44px;text-align:left;padding:9px 12px;overflow-wrap:anywhere}
    .toolDirectory button:hover,.toolDirectory button:focus-visible{border-color:var(--accent)}
    .nightnav button{white-space:nowrap;flex:none;font-size:13px;min-height:38px}
    .nightnav button[aria-pressed=true],.bay[aria-pressed=true]{border-color:var(--accent);color:var(--accent)}
    .rack .cell,.tiles .cell,.spec{content-visibility:auto;contain-intrinsic-size:auto 150px}
    .spec{display:grid;grid-template-columns:minmax(95px,1fr) minmax(85px,1fr) auto auto;align-items:center;gap:6px;border-bottom:1px solid var(--line);padding:9px 0;contain-intrinsic-size:auto 64px;overflow-wrap:anywhere}
    .spec input{min-width:0;width:100%}.spec button{padding:9px;font-size:13px}
    .galleryRoom{background:linear-gradient(#0c0d12 76%,#35353d 76%,#101115);display:flex;overflow:auto;gap:12px;padding:22px 18px 34px;perspective:900px;scroll-snap-type:x proximity}
    .bay{flex:1 0 152px;scroll-snap-align:center;position:relative;overflow:hidden;background:radial-gradient(ellipse at 50% 85%,#ffffff36,transparent 28%),#141519;color:white;box-shadow:0 12px 14px #0009;display:grid;justify-items:center;white-space:normal}
    .bay img{width:100%;height:240px;object-fit:contain;position:relative}.bay:hover{border-color:var(--accent)}
    .bay:before,.look[data-sky]:before{content:'';position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 0%,var(--accent),transparent 58%);background-size:165% 130%;opacity:.38;animation:glide 8s ease-in-out alternate infinite}
    .bay:nth-child(even):before{animation-delay:-4s}
    .look[data-sky=Aurora]:before{background:linear-gradient(119deg,transparent 20%,#58ffdf,transparent 45%,#9265ff,transparent 70%);background-size:200% 150%}
    .look[data-sky=Galaxy]:before,.look[data-sky=Snowfall]:before{background:radial-gradient(white 1px,transparent 2px) 0 0/37px 53px,radial-gradient(#fff9 2px,transparent 3px) 0 0/73px 87px;animation:drift 15s linear infinite}
    .look[data-sky=Galaxy]:before{animation-duration:95s;background-color:#622aa8}
    .look[data-sky=Lightning]:before{background:linear-gradient(115deg,transparent 30%,#bee1ff 47%,white 50%,transparent 65%);clip-path:polygon(68% 0,47% 38%,61% 33%,30% 100%,45% 48%,34% 53%);animation:pulse 5s ease infinite}
    .look[data-sky=Neon]:before{box-shadow:inset 0 0 65px #ff32ae,inset 0 -90px 100px #19cfff}
    @keyframes glide{from{background-position:0% 0%}to{background-position:100% 50%}}
    @keyframes drift{to{background-position:37px 159px,-73px 174px}}
    @keyframes pulse{0%,60%,100%{opacity:.06}78%{opacity:.54}}
    html:is([data-motion=off],[data-motion=minimal]) :is(.look,.bay):before{animation:none}
    .swatches{display:flex;gap:5px;margin:12px 0;flex-wrap:wrap}.swatches span{width:32px;height:23px;border-radius:5px;border:1px solid #fff5}
    @media(max-width:500px){.spec{grid-template-columns:1fr 1fr}.spec input{font-size:16px}}
    @media(prefers-reduced-motion:reduce){.look[data-sky]:before,.bay:before{animation:none}}
  `);
  css.textContent+=`    .inside .rail button[data-name]{order:var(--order);min-height:46px}
    .inside .rail button[aria-current=true]{box-shadow:inset 0 0 0 1px #ffffff30;background:#ffffff14;color:var(--accent)}
    .inside .nightnav{scroll-snap-type:x proximity;position:relative;flex-wrap:wrap;border:0;padding:16px 0;gap:5px}
    .nightnav button{scroll-snap-align:start;border-radius:24px;padding:10px 14px}
    .inside .nightnav button[aria-pressed=true]{color:var(--contrast);background:var(--accent)}
    .bench .workpage h2{letter-spacing:-.055em}
    .editionGrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(145px,100%),1fr));gap:12px;margin:18px 0}
    .editionGrid button{display:grid;justify-items:center;gap:8px;min-width:0;padding:14px;background:linear-gradient(145deg,#ffffff0e,transparent);white-space:normal}
    .editionGrid img{width:100%;height:160px;object-fit:contain}
    .identity{font:600 12px monospace;letter-spacing:.11em;border-block:1px solid var(--line);padding:18px 0;margin:14px 0}
    @media(max-width:760px){
      .inside .rail button[data-name]{min-width:0;flex:1;padding:6px 0;font-size:clamp(9px,2.6vw,11px);letter-spacing:-.03em}
      .inside .rail{gap:0;justify-content:space-evenly;background:var(--ink);border-top:1px solid var(--line)}
      .inside .nightnav{flex-wrap:nowrap;padding:9px 0;scrollbar-width:thin}
      .nightnav button,.workpage button{min-height:44px}
      .workpage :is(input,select,textarea){font-size:16px;max-width:100%}
      body.printMode .look,body.printMode .grip{display:none}
      body.printMode .bench{display:block}
      .workpage .spec{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
    }
`;
  css.textContent+=`    .inside .nightnav select{margin-left:auto;text-overflow:ellipsis}
    .inside .rail button[hidden]{display:none!important}
    .inside .nightnav{display:flex;flex-wrap:nowrap;align-items:center;overflow-x:auto;min-width:0;scrollbar-width:thin}
    .inside .nightnav select{width:auto;min-width:85px;max-width:55%;flex:0 1 auto;border-radius:24px}
    .bench .panel :is(.tools,.part,.control,.pair,.workpage,.heading,.sixDaily)>*{min-width:0;max-width:100%;overflow-wrap:anywhere}
    .bench .panel .workpage{min-width:0;overflow-wrap:anywhere}
    @media(max-width:760px){
      .inside .bench{display:block}
      .inside .bench .look:not(.expanded):not(.cinema){
        display:grid;grid-template-columns:62px minmax(0,1fr) 70px;
        grid-template-rows: minmax(0,1fr) 42px 44px;gap:3px 4px;
        height:clamp(242px,var(--height),min(51dvh,420px));padding:6px;min-height:0;top:0
      }
      .inside .bench .look:not(.expanded):not(.cinema)>*{min-width:0}
      .bench .look:not(.expanded):not(.cinema) .stage{grid-area:1/2/3/3;width:100%;height:100%;margin:0}
      .bench .look:not(.expanded):not(.cinema) .camera,.bench .look:not(.expanded):not(.cinema) .turn{
        position:static;display:flex;flex-direction:column;align-items:stretch;flex-wrap:nowrap;gap:2px;margin:0;padding:0;justify-content:center}
      .bench .look:not(.expanded) .camera{grid-area:1/3/3/4}
      .bench .look:not(.expanded) .turn{grid-area:1/1/2/2}
      .bench .look:not(.expanded) :is(.turn,.camera) button{width:100%;flex:1;max-height:46px;min-height:40px;padding:0;letter-spacing:0;border-radius:10px}
      .bench .look:not(.expanded) .turn span{display:none}
      .bench .look:not(.expanded):not(.cinema) .cinema-toggle{position:static;grid-area:2/1/3/2;letter-spacing:0;font-size:10px;padding:0;min-height:40px}
      .bench .look:not(.expanded):not(.cinema) .look-head{position:absolute;inset:auto 78px 54px 72px;width:auto;pointer-events:none;text-align:center}
      .bench .look:not(.expanded) .look-head>:not(#look-hint){display:none}
      .bench .look:not(.expanded) #look-hint{margin:0;background:#0009;border-radius:6px;font-size:11px}
      .bench .look:not(.expanded) #look-hint:empty{display:none}
      .bench .look .actions{grid-area:3/1/4/-1;flex-wrap:nowrap;gap:4px;margin:0}
      .bench .look.expanded .actions{grid-row:5}
      .bench .look .actions button{min-height:44px;min-width:0;padding:6px;flex:1 1 auto;font-size:13px}
      .inside .bench :is(input,select,textarea),.inside .sheet :is(input,select,textarea){font-size:16px;max-width:100%}
      .inside .bench .panel{padding:0 12px 32px}
      .bench .workpage .tools{gap:6px;margin:10px 0}
      .bench .workpage .control{min-width:0;flex-wrap:wrap}
      .bench .workpage .control :is(input:not([type=checkbox]),select){min-width:0;width:100%}
      .inside .nightnav{margin:0;padding:6px 0 10px;gap:5px}
      .inside .nightnav button{padding:8px 12px;min-height:44px}
      .inside .top-in .jump{font-size:0}.inside .top-in .jump:before{content:'Search';font-size:12px}
      .inside .bench .look.expanded{min-height:0;overflow:auto;z-index:60}
      .inside .bench .look.cinema{z-index:60}
      .inside .rail{z-index:15}
      .inside .rail button[data-name]{overflow:hidden;letter-spacing:-.04em}
      .inside .bench .panel .spec input{width:100%}
    }
    @media(max-width:760px) and (max-height:530px){.inside .bench .look:not(.expanded):not(.cinema){position:relative}}
`;
  css.textContent+=`
    /* Series 01 — dimensions relative to the clear outer holder. */
    .vaultSlab{container-type:inline-size;isolation:isolate;position:relative;margin:22px auto;width:min(100%,406px);aspect-ratio:100/168;box-sizing:border-box;touch-action:pan-y;transition:transform .18s ease-out;filter:drop-shadow(0 20px 20px #0006);font-family:Arial,Helvetica,sans-serif;color:#12131b}
    .vaultSlab *{box-sizing:border-box}
    .vaultSlab .shell{position:absolute;inset:0;border-radius:4cqw;border:1px solid #fff9;padding:4cqw;background:linear-gradient(118deg,#b4c5d055,#40536338 24%,#e6f3fa44 46%,#313c4744 72%,#adbfcd66);box-shadow:inset 0 0 0 .55cqw #c3d6e26b,inset 0 0 0 1.05cqw #0b16217a,inset 0 0 0 1.32cqw #eef7ff85,inset 0 0 2.4cqw 1cqw #c5dbea6b,0 .6cqw 0 #74828e}
    .shell:after{content:'';position:absolute;inset:1.9cqw;pointer-events:none;z-index:9;border-radius:2.4cqw;border:1px solid #fff5;background:linear-gradient(117deg,transparent 29%,#fff1 38%,transparent 45%,transparent 69%,#ffffff0d 79%,transparent 85%);background-size:145% 100%;background-position:var(--glint,75%) 0}
    .vaultSlab .ticket{position:absolute;inset:4cqw 4cqw auto;height:28cqw;background:#fbfaf4;color:#131620;border:1.75cqw solid #b51927;box-shadow:0 0 0 .45cqw #fff9,0 0 0 .95cqw #22313c99,0 1.45cqw 0 #e2f3ff66;display:grid;grid-template-columns:1fr 25%;gap:1cqw;padding:1.55cqw 2.2cqw;border-radius:.9cqw;line-height:1.05;text-transform:uppercase}
    .ticket .labText{display:flex;flex-direction:column;justify-content:space-between;min-width:0}
    .ticket .labText b,.ticket .labText span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block;font:800 3.15cqw/1.04 Arial;letter-spacing:-.04em}
    .ticket .labText span{font:700 2.65cqw/1.1 Arial;letter-spacing:0}
    .ticket .bars{height:4.65cqw;width:88%;background:repeating-linear-gradient(90deg,#141820 0 .3cqw,transparent .3cqw .7cqw,#141820 .7cqw 1.45cqw,transparent 1.45cqw 1.75cqw,#141820 1.75cqw 2cqw,transparent 2cqw 2.7cqw,#141820 2.7cqw 3.2cqw,transparent 3.2cqw 3.55cqw)}
    .ticket .rating{display:grid;align-content:space-between;text-align:right;white-space:nowrap;font:800 2.8cqw/1 Arial}
    .ticket .rating b{font:900 7.2cqw/.92 Arial;letter-spacing:-.055em}
    .ticket .rating small{font:700 2.45cqw/1 monospace}
    .ticket .stamp{position:absolute;bottom:-1.25cqw;left:46%;font:italic 1000 3.25cqw/1 Arial;color:#162955;background:linear-gradient(126deg,#e3fcff,#9dabc4,#fff,#adcbea);padding:.55cqw .9cqw;border:1px solid #999}
    .vaultSlab .sleeve{position:absolute;top:36.3cqw;left:4.8cqw;right:4.8cqw;aspect-ratio:5/7;padding:2.05cqw;background:var(--metal);border-radius:4cqw;box-shadow:0 0 0 .5cqw #eef8ff86,0 0 0 1.1cqw #121f2cc2,0 0 0 1.55cqw #fff5,0 .8cqw 2cqw #0008,inset 0 0 0 .25cqw #fffe}
    .vaultSlab .stock{height:100%;isolation:isolate;position:relative;overflow:hidden;border-radius:2.35cqw;background:#15223a;box-shadow:0 0 0 .25cqw #1118}
    .vaultSlab .land{position:absolute;inset:0;background:var(--vista) center/100% 100% no-repeat;z-index:-1}
    .vaultSlab .portrait{position:absolute;left:6%;width:88%;height:64%;top:7%;object-fit:contain;filter:drop-shadow(0 .75cqw 0 #fff9) drop-shadow(0 2cqw 2cqw #021321aa);z-index:1}
    .vaultSlab .nameplate small{font:900 2.2cqw Arial;align-self:center}
    .vaultSlab .nameplate{display:flex;position:absolute;top:0;left:0;right:0;align-items:center;gap:1.1cqw;padding:1.5cqw 2cqw 2.5cqw;background:linear-gradient(#ffffffe0,#ffffffaa 62%,transparent);color:#111420;z-index:2}
    .nameplate .tier{font:900 italic 2.15cqw Arial;padding:.55cqw 1.2cqw;background:linear-gradient(#fff,#979daa,#eee);border-radius:2cqw;box-shadow:0 .2cqw .4cqw #0006}
    .nameplate .moniker{font:900 italic 5.2cqw/1.2 Arial;letter-spacing:-.045em;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-shadow:0 .22cqw white}
    .nameplate .hp{font:900 4.6cqw Arial;letter-spacing:-.06em}
    .vaultSlab .orb{width:4.8cqw;height:4.8cqw;border-radius:50%;background:radial-gradient(circle at 32% 24%,white,var(--aura) 44%,#171629 97%);display:inline-grid;place-items:center;font:900 3cqw Arial;color:#0d1422;box-shadow:0 0 0 .24cqw white,0 .38cqw .5cqw #0005}
    .vaultSlab .moves{position:absolute;bottom:0;left:0;right:0;padding:3.6cqw 3.2cqw 1.6cqw;background:linear-gradient(transparent,#ffffffcb 14%,#f8faf2ee 66%,#ffffffc4);color:#101324;z-index:2}
    .vaultSlab .attack{display:flex;gap:1.1cqw;align-items:center;font:900 4.1cqw/1.1 Arial;letter-spacing:-.045em}
    .attack b{margin-left:auto;font-size:4.7cqw}
    .vaultSlab .skill{display:inline-block;background:linear-gradient(#b82e43,#780c18);border:.3cqw solid #f8e3b9;color:#fff;padding:.4cqw 1.8cqw;border-radius:3cqw;font:italic 800 2.6cqw Arial}
    .vaultSlab .rule{margin:1.1cqw 0 2.3cqw;font:500 2.8cqw/1.12 Arial;letter-spacing:-.012em}
    .vaultSlab .marks{border-top:.3cqw solid #1117;margin-top:2.3cqw;padding:1.4cqw 0;display:flex;justify-content:space-between;align-items:center;font:800 2.3cqw/1 Arial}
    .vaultSlab .marks i{display:inline-block;width:2.8cqw;height:2.8cqw;vertical-align:middle;border:1px solid #28253577;border-radius:50%;margin-left:.3cqw}
    .vaultSlab .imprint{font:800 2.15cqw/1.25 Arial;display:flex;justify-content:space-between;gap:1cqw;text-transform:uppercase}
    .vaultSlab .imprint span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .vaultSlab .stock:before,.vaultSlab .stock:after,.vaultSlab .sleeve:after{content:'';inset:0;position:absolute;pointer-events:none;border-radius:inherit}
    .vaultSlab[data-finish=Solar] .stock:after{filter:sepia(.7)}
    .vaultSlab[data-finish=Void] .stock:after{opacity:.58;filter:hue-rotate(31deg)}
    .vaultSlab[data-finish=Glacier] .stock:after{filter:hue-rotate(28deg) saturate(.7)}
    .vaultSlab .stock:before{background:var(--etch) center/100% 100%;opacity:.32;mix-blend-mode:overlay}
    .vaultSlab .stock:after{background:repeating-linear-gradient(117deg,#b666fb 0%,#00c1ff 5%,#80ffe4 8%,#ffed84 12%,#fa6da9 16%,#b666fb 20%);background-size:270% 155%;background-position:var(--glint,40%) var(--gy,50%);mask:var(--etch) center/100% 100%;mix-blend-mode:color-dodge;opacity:.92;animation:iridescence 10s ease-in-out infinite alternate}
    .vaultSlab .sleeve:after{background:radial-gradient(ellipse at var(--gx,28%) var(--gy,22%),#fff4,transparent 46%),linear-gradient(113deg,transparent 39%,#fff1 42%,#fff5 47%,#fff1 49%,transparent 56%);background-size:100% 100%,235% 100%;background-position:center,var(--glint,65%) center;mix-blend-mode:screen;animation:glassLight 10s ease-in-out infinite alternate}
    .vaultSlab.tracking :is(.sleeve,.stock):after,html:is([data-motion=off],[data-motion=minimal]) .vaultSlab :is(.sleeve,.stock):after{animation:none}
    @keyframes iridescence{from{background-position:23% 34%}to{background-position:77% 60%}}
    @keyframes glassLight{from{background-position:center,95% center}to{background-position:center,5% center}}
    @media(prefers-reduced-motion:reduce){.vaultSlab :is(.sleeve,.stock):after{animation:none}}
  `;
  css.textContent+=editionCSS+`
    .showFloor .leaveStage{display:none}
    .showFloor.stageFull{position:fixed!important;inset:0;height:100dvh;width:100vw;margin:0;z-index:10000}
    .stageFull .leaveStage{display:block;position:absolute;right:16px;top:calc(12px + env(safe-area-inset-top));z-index:9}
    .showFloor[data-platform=none] .podium:before{display:none}
    .showFloor[data-platform=glass] .podium:before{background:linear-gradient(175deg,#fff9,#ffffff05);box-shadow:0 9px 0 #ffffff30}
    .showFloor .podium[data-side="0"] img.preview{transform:scale(var(--lens,1));filter:drop-shadow(var(--shadow,0px) 15px 10px #0008)}
    .showFloor[data-skyroom=aurora]:before{background:linear-gradient(130deg,transparent 10%,#42ecd754,transparent 55%,#c88afe66)}
    .showFloor:is([data-skyroom=snow],[data-skyroom=stars]):before{background:radial-gradient(#fff9 1px,transparent 2px) 0 0/43px 39px,radial-gradient(#fff6 1px,transparent 2px) 0 0/71px 62px}
    @media(prefers-reduced-motion:no-preference){html:is([data-motion=smooth],[data-motion=cinematic]) .showFloor[data-skyroom=snow]:before{animation:fallRoom 14s linear infinite}}
    @keyframes fallRoom{to{background-position:43px 390px,-71px 372px}}
    .layerMap{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:12px;background:radial-gradient(ellipse at 25% 55%,#a6c1ff27,transparent 70%);border:1px solid var(--line);border-radius:20px}
    .layerMap img.preview{grid-row:1/6;height:246px;width:100%;object-fit:contain}
    .layerMap button,.spec button,.findCard button{min-height:44px}
    .spec[hidden]{display:none!important}
    .spec input[type=color]{height:44px}
    .vaultSlab[data-case] .stock:after{opacity:var(--strength)!important}
    .vaultSlab[data-case] .portrait{cursor:move}
    .vaultSlab[data-case] .nameplate,.vaultSlab[data-case] .moves{pointer-events:none}
    .vaultSlab[data-case] .ticket{touch-action:pan-y}
    .printEdition{touch-action:pan-y}
    .workpage .spec>div{min-width:0;overflow-wrap:anywhere}
    .workpage .spec>div button{display:block}
    .workpage .tools input[type=range]{max-width:100%}
    .workpage .tools select{min-width:0;max-width:100%}
    .vaultSlab[data-case=smoke] .shell{background:#252731ef}
    .vaultSlab[data-case=gold] .shell{background:linear-gradient(125deg,#fff2ca,#917345,#e9c49c)}
    .vaultSlab[data-font=serif] :is(.moniker,.ticket,.moves){font-family:Georgia,serif}
    .vaultSlab[data-font=mono] :is(.moniker,.ticket,.moves){font-family:monospace}
    @media print{
      body:has(.printEdition) *{visibility:hidden}
      body .printEdition,body .printEdition *{visibility:visible!important;animation:none!important;print-color-adjust:exact}
      .printEdition{position:fixed;left:12mm;top:12mm;width:80mm}
      .printEdition .vaultSlab{width:80mm!important;max-width:none!important;transform:none!important}
      .printEdition .backPrint{display:none!important}
    }
  `;
  document.body.append(css);
  const nav=el('nav','nightnav');nav.setAttribute('aria-label','Avatar tools');
  const hubs={
    Wardrobe:{picker:'Items',roulette:'Smart Stylist',home:'Dashboard',outfits:'Outfits',studio:'Equipped',stars:'Favourites',wishlist:'Wishlist',manual:'Exact IDs'},
    Discover:{archive:'Discovery',match:'Visual search',signals:'Screenshot IDs',compatibility:'Compatibility',database:'Database',history:'Catalogue history',results:'Saved IDs'},
    Studio:{god:'Layer editor',showroom:'Character Studio',cards:'Card Workshop',photo:'Photo booth',book:'Lookbook',inspector:'Inspector'},
    Collection:{vault:'My vault',evolution:'Timeline',looks:'Saved fits',binder:'Binder',battle:'Fit battles',creators:'Collections',challenge:'Daily challenge',museum:'Museum',secrets:'Extras',backups:'Backups',profile:'Profile'}
  };
  Locker.toolNames=Object.assign({},...Object.values(hubs));
  Locker.toolGroups={...hubs,Advanced:{dna:'Avatar DNA',app:'Install & offline',debug:'Diagnostics',mutation:'Mutation',lab:'Lab',experiments:'Experiments',features:'Features',research:'Research',scan:'Catalogue updates',combos:'Combinations',smart:'Smart search',discover:'Rarity',finds:'Worn finds',tracker:'Tracker',compare:'Compare'}};
  Locker.advanced=box=>{
    const adv=el('details');adv.append(el('summary','','Advanced tools'));
    for(const [k,label] of entries(Locker.toolGroups.Advanced))adv.append(button(label,()=>{dialog.close();if(k==='scan')location.assign('/scanner');else route('#'+k);}));
    plus.controls(adv);box.append(adv);
  };
  Locker.redrawTools=()=>{if(tab==='home')render(tab);else if(tab)subnav(tab);};
  const railButtons=[...document.querySelectorAll('.rail button[data-name]')];
  let section='Wardrobe';
  for(const b of railButtons){
    const k=b.dataset.name,i=[...Object.keys(hubs),'Settings'].indexOf(k);
    b.hidden=i<0;b.style.setProperty('--order',String(i));
    if(Object.hasOwn(hubs,k))b.onclick=()=>{section=k;route('#'+Object.keys(hubs[k])[0]);};
  }
  const previousActive=Locker.active;
  const narrowScreen=typeof matchMedia==='function'&&matchMedia('(max-width:760px)');
  narrowScreen?.addEventListener?.('change',()=>{if(tab)subnav(tab);});
  Locker.active=name=>previousActive(section||name);
  function subnav(name){
    if(Object.hasOwn(extras,name)&&!Object.hasOwn(hubs[section],name)&&!Object.values(hubs).some(h=>Object.hasOwn(h,name)))section='Collection';
    else if(!Object.hasOwn(hubs[section],name))section=Object.keys(hubs).find(k=>Object.hasOwn(hubs[k],name))||'Wardrobe';
    document.body.classList.toggle('printMode',['cards','book'].includes(name));
    document.body.classList.toggle('plusFull',['bedroom','binder','app','debug','profile','plus','past','signals'].includes(name));
    nav.replaceChildren();
    const extra=button('Tools',()=>Locker.commands(),'plusEntry');
    extra.setAttribute('aria-label','Find all tools');nav.append(extra);
    const links=entries(hubs[section]).filter(([k],i)=>!i||k===name||!prefs.hiddenTools?.includes(k));
    const visit=key=>{if(key==='scan'||key==='results')location.assign(key==='scan'?'/scanner':'/results');else route('#'+key);};
    const count=narrowScreen?.matches?1:2;
    for(const [key,label] of links.slice(0,count)){
      const b=button(label,()=>visit(key));
      b.setAttribute('aria-pressed',String(key===name));nav.append(b);
    }
    if(links.length>count){
      const more=select({'':'More…',...Object.fromEntries(links.slice(count))},section+' tools');
      more.value=links.slice(count).some(([key])=>key===name)?name:'';
      more.onchange=()=>{if(more.value)visit(more.value);};nav.append(more);
    }
    nav.scrollLeft=0;
  }
  function serial(v){
    let h=2166136261;
    for(const c of JSON.stringify([styleKey,...entries(v).filter(([k])=>allowed.has(k)).sort().map(([k,id])=>[k,+id])]))h=Math.imul(h^c.charCodeAt(0),16777619);
    return (h>>>0).toString(16).padStart(8,'0').toUpperCase();
  }
  function dna(box){
    const library=looksList().slice(1),ref=select(Object.fromEntries(library.map((p,i)=>[i,p.name])),'Reference fit');
    const details=el('div'),pick=new Set(),fused=el('div');
    function draw(){
      const v=valueMap(),other=library[+ref.value||0].values;
      const keys=[...new Set([...Object.keys(v),...Object.keys(other)])].filter(k=>allowed.has(k));
      const changed=keys.filter(k=>+v[k]!==+other[k]);
      const merge=()=>{const out={...typed()};for(const k of pick)if(!locked.has(k)&&other[k]!=null)out[k]=other[k];return out;};
      const redraw=()=>fused.replaceChildren(group(preview(v),preview(merge())),button('Preview fusion',()=>replace(merge()),'primary'));
      details.replaceChildren(el('div','identity','LK / '+serial(v)+' · '+Math.round(100*(1-changed.length/(keys.length||1)))+'% MATCH'),swatches(v),desc('Select features from the reference. Locked and missing values stay unchanged.'));
      for(const k of changed){
        const n=input('checkbox','',words(k));n.disabled=locked.has(k)||other[k]==null;n.checked=pick.has(k);
        n.onchange=()=>{if(n.checked)pick.add(k);else pick.delete(k);redraw();};
        details.append(field(words(k)+'   '+(v[k]??'–')+' → '+(other[k]??'–'),n));
      }
      redraw();
    }
    box.append(field('Compare or combine with',ref),fused,details);
    refresh=ref.onchange=()=>{pick.clear();draw();};draw();
  }
  function museum(box){
    const fits=looksList().slice(1),counts=new Map(),tones=new Map();
    const add=(map,key)=>map.set(key,(map.get(key)||0)+1);
    for(const p of fits){
      for(const [k,id] of entries(p.values))if(garment.test(k)&&!/_tone/.test(k)&&id>=0)add(counts,words(k)+' #'+id);
      for(const c of palette(p.values))add(tones,c);
    }
    const ranked=m=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([k,n])=>k+' × '+n).join(' · ');
    const daily=historic[Math.floor(Date.now()/86400000)%historic.length];
    box.append(head('Daily discovery'),desc(daily.collection+' · '+daily.title+' · Historical reference, availability unknown'),group(button('Try #'+daily.id,()=>choose('outfit',daily.id)),button('Surprise me',()=>choose('outfit',historic[Math.floor(Math.random()*historic.length)].id))),head('Your collection'),el('div','identity',fits.length+' LOOKS INCLUDING ORIGINAL / '+counts.size+' GARMENTS'),desc(ranked(counts)),desc(ranked(tones)));
    const wall=el('div','editionGrid');box.append(head('Historical outfits'),wall);
    const list=historic.slice().sort((a,b)=>a.collection.localeCompare(b.collection));
    let cursor=0;
    const more=button('Next exhibits',()=>{
      for(const r of list.slice(cursor,cursor+8)){
        const tile=button('',()=>choose('outfit',r.id));
        tile.append(preview({outfit:r.id}),el('span','',r.collection),desc(r.title+' · #'+r.id));wall.append(tile);
      }
      cursor+=8;more.hidden=cursor>=list.length;
    });
    box.append(more);more.click();
  }

  panel.prepend(nav);
  function looksList(){
    const list=[{name:'Live look',values:valueMap()},{name:'Original',values:current}];
    for(const n of document.querySelectorAll('.wear[data-look]')){
      try{list.push({name:n.querySelector('span').textContent,values:JSON.parse(n.dataset.look)});}catch{}
    }
    for(const p of presets)if(p.values&&(!p.style||p.style===styleKey))list.push({name:p.title||p.name||'Preset',values:p.values});
    return list;
  }
  function swatches(v){
    const row=el('div','swatches');
    for(const c of palette(v)){const chip=el('span');chip.style.background=c;chip.title=c;row.append(chip);}
    return row;
  }
  function room(box){
    const toggle=input('checkbox','','Adaptive theme');toggle.checked=adaptive;
    toggle.onchange=()=>{adaptive=toggle.checked;write('adaptive',adaptive);if(adaptive)tint();else {for(const [k,v] of beforeTint||[])root.style.setProperty(k,v);beforeTint=null;}};
    const theme=select({Theme:'Default',...Object.fromEntries(Object.keys(sky).map(k=>[k,k]))},'Environment');
    theme.value=Object.hasOwn(sky,scene.value)?scene.value:'Theme';theme.onchange=()=>{scene.value=theme.value;backdrop(theme.value);};
    const light=input('color',/^#[0-9a-f]{6}$/i.test(read('light',''))?read('light',''):'#213647','Custom light');
    light.oninput=()=>{write('light',light.value);if(!Object.hasOwn(sky,theme.value))theme.value=scene.value='Aurora';backdrop(theme.value);};
    box.append(group(field('Environment',theme),field('Light',light),field('Match avatar',toggle),button('Reset light',()=>{write('light','');backdrop(scene.value);})));
    const hall=el('div','galleryRoom');
    for(const p of looksList()){
      const bay=button('',()=>{for(const b of hall.children)b.setAttribute('aria-pressed',String(b===bay));stage(p.values);},'bay');
      bay.append(preview(p.values),el('span','',p.name));hall.append(bay);
    }
    box.append(hall,desc('Choose a display to preview it. Save more fits to fill the room.'));
  }
  function god(box){
    const search=input('search','','Search properties');search.placeholder='Property or equipped ID';
    const list=el('div'),rows=[];
    const zones={all:'All',head:'Head',face:'Face',body:'Body',clothes:'Clothing',extras:'Accessories',tones:'Colours'};
    const zone=select(zones,'Layer group');
    const region=k=>/^(hair|hat|headwear)/.test(k)?'head':/^(earring|necklace|glasses|watch|bag|bracelet|belt|ring)/.test(k)?'extras':garment.test(k)?'clothes':/^(body|skin|breast)/.test(k)?'body':'face';
    const silhouette=el('div','layerMap'),figure=preview(valueMap());
    silhouette.append(figure);
    for(const k of ['head','face','clothes','extras','body']){
      const b=button(zones[k],()=>{zone.value=k;search.value='';sync();});silhouette.append(b);
    }
    const quick=el('div','tools'),bookmark='layerSets'+styleKey;
    function savedLayers(){
      quick.replaceChildren(button('Save combination',()=>{
        const name=prompt('Name this combination')?.trim();if(!name)return;
        write(bookmark,[{name:name.slice(0,36),v:valueMap()},...read(bookmark,[])].slice(0,12));savedLayers();
      }));
      for(const p of read(bookmark,[]))quick.append(button(p.name,()=>stage(p.v,styleKey)));
    }
    savedLayers();box.append(silhouette,zone,quick,group(button('Palette & presets',()=>route('#lab')),button('Colour tools',()=>route('#colours'))));

    const sync=()=>{const v=valueMap();figure.src=lookWith(v).href;for(const {key,n,row,roll,lock,tone} of rows){
      if(tone)tone.value=hex(v[key]||0);
      if(document.activeElement!==n)n.value=v[key]??'';
      row.hidden=!(key+' '+words(key)+' '+(v[key]??'')).toLowerCase().includes(search.value.trim().toLowerCase());
      if(zone.value&&zone.value!=='all'&&(zone.value==='tones'?!tone:region(key)!==zone.value))row.hidden=true;
      if(tone)tone.disabled=locked.has(key)||locked.has(key.replace(/_tone[0-9]*$/,''));
      n.disabled=roll.disabled=locked.has(key)||!!tone?.disabled;lock.textContent=n.disabled?'Unlock':'Lock';
    }};
    zone.onchange=sync;search.oninput=sync;
    const importCode=()=>{try{
      const code=prompt('Paste L2 appearance code');if(!code)return;
      if(!code.startsWith('L2.')||code.length>16000)throw Error();
      const v=JSON.parse(atob(code.slice(3)));
      if(!v||typeof v!=='object'||Array.isArray(v)||!Object.keys(v).length||entries(v).some(([k,id])=>!allowed.has(k)||!/^(-1|\d+)$/.test(String(id))||!Number.isSafeInteger(+id)))throw Error();
      const now=valueMap();for(const k of locked){delete v[k];if(k in now)v[k]=now[k];}
      replace(v);
    }catch{tell('Invalid or incompatible appearance code.');}};
    box.append(group(button('Undo',()=>ctx.undoBtn.click()),button('Redo',()=>ctx.redoBtn.click()),button('Export code',()=>copy('L2.'+btoa(JSON.stringify(valueMap())))),button('Import code',importCode)),search,desc('Enter an ID and press Enter or leave the field to preview. Locks protect edits, rolls and imports here. Undo and redo restore complete drafts.'),list);
    for(const key of [...allowed].sort()){
      const row=el('div','spec'),n=input('number','',words(key));n.min=-1;n.placeholder='Unset';
      const set=id=>{if(locked.has(key))return;const v=typed();if(id==='')delete v[key];else v[key]=id;replace(v);};
      n.onchange=()=>set(n.value);n.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();n.blur();}};
      const roll=button('Roll',()=>{
        const present=valueMap()[key];const ids=[...new Set([...(known[key]||[]),...(confirmed[key]||[]),...(discovered[key]||[]),...[...index.values()].filter(r=>r.key===key).map(r=>r.id)])].filter(id=>id>=0&&id!==present);
        if(ids.length)set(ids[Math.floor(Math.random()*ids.length)]);
        else if(/_tone\d*$/.test(key))set(Math.floor(Math.random()*16777216));
        else tell('No alternative ID in the catalogue.');
      });
      const lock=button('Lock',()=>{if(locked.has(key))locked.delete(key);else locked.add(key);sync();});
      const tone=/_tone[0-9]*$/.test(key)?input('color','#000000',words(key)+' colour'):null;
      const label=el('div','',words(key));
      if(tone){tone.onchange=()=>set(parseInt(tone.value.slice(1),16));label.append(tone);}
      const past=button('Options',()=>{
        const modal=open(words(key)+' · Recent values');
        const ids=[...new Set([current[key],...(ctx.previous||[]).slice().reverse().map(s=>Number(JSON.parse(s)[key])),...read('recent',[]).filter(t=>t.startsWith(key+':')).map(t=>+t.split(':')[1]),...(confirmed[key]||[]),...(known[key]||[])])].filter(Number.isSafeInteger).slice(0,18);
        const grid=el('div','findGrid');
        for(const id of ids){
          const b=button('#'+id,()=>{dialog.close();set(id);});
          b.prepend(preview({...valueMap(),[key]:id}));b.onpointerenter=()=>figure.src=lookWith({...typed(),[key]:id}).href;b.onpointerleave=sync;grid.append(b);
        }
        modal.append(desc('Current, recent, worn and catalogue options'),grid);
      });
      label.append(past);row.append(label,n,roll,lock);list.append(row);rows.push({row,key,n,roll,lock,tone});
    }
    refresh=sync;sync();allRows().catch(()=>{});
  }
  function inspector(box){
    const fits=looksList().slice(1),compare=select(Object.fromEntries(fits.map((p,i)=>[i,p.name])),'Compare with');
    const stats=desc(''),results=el('div');
    let status='Loading catalogue…';
    function draw(){
      const v=valueMap(),p=fits[+compare.value]||fits[0],other=p.values;
      const counts={},chips=palette(v);let changed=0;
      results.replaceChildren(swatches(v),desc(chips.join('  ')),group(preview(v),preview(other)),head('Live / '+p.name));
      for(const k of [...new Set([...Object.keys(v),...Object.keys(other)])].sort()){
        const id=v[k],r=index.get(slug(k,id)),tone=/_tone\d*$/.test(k);
        const label=id==null||id<0?'Off':tone?hex(id):r?.missing?'Missing from list':r?.archive||r?.source==='Archive'?'Historical':r?.source==='Reference'?'Reference':known[k]?.includes(id)?'Listed':'Unclassified';
        if(!tone&&id>=0)counts[label]=(counts[label]||0)+1;
        const line=el('div','spec');
        if(id!==other[k]){changed++;line.style.color='var(--accent)';}
        line.append(el('span','',words(k)),el('span','',label),el('code','',String(id??'–')),el('code','',String(other[k]??'–')));results.append(line);
      }
      stats.textContent=changed+' differences · '+entries(counts).map(([k,n])=>k+' '+n).join(' · ')+' '+status;
    }
    box.append(field('Compare with',compare),head('Catalogue rarity'),desc('Listing history is a clue only. Ownership rates are unknown. Colours come from equipped tone IDs.'),stats,results);
    compare.onchange=refresh=draw;draw();
    allRows().then(()=>{status='';draw();}).catch(()=>{status='Local data only';draw();});
  }
  // A fixed engraving plate. The light moves across it, the printed pattern stays still.
  const plates=new Map();
  function engraving(id,finish){
    const key=id+finish;
    if(plates.has(key))return plates.get(key);
    let state=parseInt(id,16)||7;
    const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
    let line='',dots='';
    const center=finish==='Solar'?220:finish==='Glacier'?48:146;
    for(let i=0;i<170;i++){
      const r=i*3+1;
      line+='<ellipse cx="'+center+'" cy="129" rx="'+r+'" ry="'+(r*.82).toFixed(1)+'"/>';
    }
    for(let i=0;i<205;i++){
      const t=i*.21,r=1+t*1.17,spiral=i<68;
      const x=spiral?63+r*Math.cos(t):random()*320;
      const y=spiral?79+r*Math.sin(t):random()*300;
      const size=spiral?.48+random()*.88:.26+Math.pow(random(),5)*2.6;
      dots+='<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="'+size.toFixed(2)+'" opacity="'+(.26+.74*random()).toFixed(2)+'"/>';
    }
    const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 300" preserveAspectRatio="none"><g fill="none" stroke="white" stroke-width=".84" opacity=".76" transform="rotate(-23 160 150)">'+line+'</g><g fill="white">'+dots+'</g></svg>';
    const url='url("data:image/svg+xml;base64,'+btoa(svg)+'")';
    if(plates.size>=8)plates.delete(plates.keys().next().value);
    plates.set(key,url);return url;
  }
  function vista(id,hue){
    let seed=parseInt(id,16)>>>0;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 420" preserveAspectRatio="none"><defs><linearGradient id="air" x2="0" y2="1"><stop stop-color="#101638"/><stop offset=".45" stop-color="'+hue+'"/><stop offset=".63" stop-color="#ffddad"/><stop offset="1" stop-color="#12142e"/></linearGradient></defs><path fill="url(#air)" d="M0 0H300V420H0Z"/>';
    for(let i=0;i<90;i++)svg+='<circle cx="'+Math.floor(random()*300)+'" cy="'+Math.floor(random()*190)+'" r="'+(.22+random()*.73).toFixed(2)+'" fill="#fff" opacity=".78"/>';
    svg+='<circle cx="199" cy="130" r="69" fill="#ffefc5" opacity=".89"/>';
    for(let i=0;i<4;i++)svg+='<circle cx="199" cy="130" r="'+(72+i*5)+'" fill="none" stroke="white" stroke-width=".55" opacity=".68"/>';
    for(let j=0;j<3;j++){
      let path='M-10 300';
      for(let x=-10;x<=320;x+=10)path+='L'+x+' '+Math.round(194+j*23-Math.abs(x-150)*.36+random()*26+Math.sin(x*.04+j)*16);
      svg+='<path d="'+path+'V420H-10Z" fill="'+['#6865a4','#282e64','#0f1531'][j]+'" stroke="#ffddbc" stroke-width=".8" opacity="'+(.6+j*.17)+'"/>';
    }
    svg+='<path fill="#162042" d="M0 244H300V420H0Z"/>';
    for(let i=0;i<110;i++)svg+='<path d="M'+Math.floor(random()*300)+' '+Math.floor(244+random()*55)+'h'+Math.floor(3+random()*33)+'" stroke="'+(i%3?hue:'#ffedbb')+'" stroke-width=".7" opacity=".6"/>';
    svg+='<ellipse cx="150" cy="280" rx="85" ry="9" fill="#070d22" stroke="'+hue+'"/></svg>';
    return 'url("data:image/svg+xml;base64,'+btoa(svg)+'")';
  }
  function collectible(box,book){
    const fits=looksList(),chosen=new Set([fits[0]]),title=input('text',book?'After hours':'Locker Ace','Title');
    const stored=book?null:read('openCard',null),opened=stored?.style===styleKey&&stored.values?stored:null;
    if(opened&&opened.style===styleKey&&opened.values){write('openCard',null);fits.unshift({name:opened.name,values:opened.values});chosen.clear();chosen.add(fits[0]);title.value=opened.name;}
    const signature=input('text',opened?.signature||'','Signature'),ability=input('text',opened?.ability||'','Ability'),flavour=input('text',opened?.flavour||'','Card text');
    signature.maxLength=24;ability.maxLength=18;flavour.maxLength=54;
    const signField=signature,customAbility=ability;
    title.maxLength=22;
    const frame=el('div'),speed=select({2:'2 seconds',4:'4 seconds',6:'6 seconds'},'Slide time');
    const finishes={
      Prism:['#b32146','linear-gradient(125deg,#a6ffff,#8d77f5,#ef96e2,#ffeeb0,#6ee9d3,#aaabff)'],
      Solar:['#98600a','linear-gradient(135deg,#8e4704,#ffe9a0,#cf8738,#fff5ce,#c18b27)'],
      Void:['#211d38','linear-gradient(130deg,#11101b,#7972a9,#242235,#928fe4,#15141b)'],
      Glacier:['#075783','linear-gradient(135deg,#a2deff,#286ebf,#ccffff,#55b0e9,#ddeaff)'],
      Avatar:['#32364b','linear-gradient(120deg,var(--foil),#fff,var(--foil),#7994ac)']
    };
    const editions=['Black Diamond','Liquid Mercury','24K Gold','Crystal Ice','Cosmic Nebula','Blood Moon','First Edition','Secret Rare','Negative Foil','Sumi'];
    const hues=['#424359','#cbd8dd','#f5bd48','#81faff','#9864ff','#ff424f','#d3ab70','#ff97fc','#66ffb9','#db3145'];
    editions.forEach((k,i)=>finishes[k]=[hues[i],'linear-gradient('+(113+i*12)+'deg,#10131c,'+hues[i]+',#fff,'+hues[i]+',#1b172d)']);
    Object.assign(finishes,foilStyles);
    const finish=select(Object.fromEntries(Object.keys(finishes).map(k=>[k,k])),'Foil');
    finish.value=Object.hasOwn(finishes,read('foil','Prism'))?read('foil','Prism'):'Prism';
    if(opened&&Object.hasOwn(finishes,opened.finish))finish.value=opened.finish;
    let cursor=0,timer;
    let effects;
    const layout=opened?.layout||{};
    const foil=input('range',layout.foil??70,'Foil intensity'),zoom=input('range',layout.zoom??100,'Artwork scale');
    zoom.min=60;zoom.max=160;zoom.value=layout.zoom??100;
    const font=select({system:'Modern',serif:'Classic',mono:'Technical'},'Lettering'),slab=select({clear:'Crystal',smoke:'Smoke',gold:'Champagne'},'Slab');
    font.value=layout.font||'system';slab.value=layout.slab||'clear';
    const tier=input('text',layout.tier||'◆','Edition symbol');tier.maxLength=5;
    let x=Number(layout.x)||0,y=Number(layout.y)||0;
    const design=()=>({x,y,foil:foil.value,zoom:zoom.value,font:font.value,slab:slab.value,tier:tier.value});
    const position=pic=>pic.style.transform='translate('+x+'%,'+y+'%) scale('+(+zoom.value/100)+')';

    function card(p){
      const node=el('article','vaultSlab'),colors=palette(p.values);
      node.style.setProperty('--foil',colors[0]||'#475473');
      const pic=preview(p.values);pic.loading='eager';pic.alt=p.name;
      const parts=entries(p.values).filter(([k,id])=>allowed.has(k)&&id>=0&&!/_tone/.test(k));
      const type=finish.value||'Prism',id=serial(p.values);
      const [,metal]=finishes[type];
      const [aura,signature,move]=({
        Prism:['#78dbff','Spectrum Shift','Prism Rush'],
        Solar:['#ffae39','Solar Charge','Daybreak'],
        Glacier:['#8feeff','Cold Front','Polar Pulse'],
        Void:['#bd88ff','After Dark','Midnight Drift'],
        Avatar:[colors[0]||'#85ebb9','Signature Fit','Colour Burst']
      })[type]||[finishes[type][0],type,'Spectrum Rush'];
      node.dataset.finish=type;
      if(Object.hasOwn(foilStyles,type))node.classList.add('newFoil');
      node.style.setProperty('--fleck',parseInt(id.slice(-2),16)%100+'%');
      node.style.setProperty('--metal',metal);
      node.style.setProperty('--aura',aura);
      const shell=el('div','shell'),ticket=el('div','ticket'),lab=el('div','labText'),rating=el('div','rating');
      const number=1+parseInt(id.slice(-4),16)%999,num=String(number).padStart(3,'0');
      const name=title.value.trim()||'Locker Ace';
      lab.append(el('b','','LOCKER  •  SERIES 01'),el('b','',name),el('span','',type+' holo  /  full art'),el('div','bars'));
      rating.append(el('span','','#'+num),el('span','',effects.grade.value),el('b','','10'),el('small','',effects.edition));
      ticket.append(lab,rating,el('div','stamp','LKR'));
      const sleeve=el('div','sleeve'),stock=el('div','stock'),land=el('div','land');
      land.style.setProperty('--vista',vista(id,aura));
      stock.style.setProperty('--etch',engraving(id,type));
      pic.className='portrait';position(pic);
      node.dataset.case=slab.value;node.dataset.font=font.value;node.style.setProperty('--strength',String(+foil.value/100));
      if(!book){
        let start;pic.draggable=false;pic.style.touchAction='none';pic.style.pointerEvents='auto';
        pic.onpointerdown=e=>{start=[x,y,e.clientX,e.clientY];pic.setPointerCapture(e.pointerId);};
        pic.onpointermove=e=>{if(!start)return;e.stopPropagation();
          x=Math.max(-40,Math.min(40,start[0]+100*(e.clientX-start[2])/pic.offsetWidth));
          y=Math.max(-40,Math.min(40,start[1]+100*(e.clientY-start[3])/pic.offsetHeight));position(pic);
        };
        pic.onpointerup=pic.onpointercancel=pic.onlostpointercapture=()=>start=null;
      }
      const pieces=parts.filter(([k])=>wearSlot(k)),worn=pieces.filter(([k,v])=>current[k]===+v||confirmed[k]?.includes(+v)).length;
      const header=el('div','nameplate'),hp=el('span','hp',String(pieces.length));
      header.append(el('span','tier',tier.value),el('b','moniker',name),el('small','','Items'),hp,el('span','orb','+'));
      const moves=el('div','moves'),ability=el('div','attack'),attack=el('div','attack');
      ability.append(el('span','skill','Edition'),el('span','',customAbility.value||signature));
      attack.append(el('span','orb','+'),el('span','orb','+'),el('span','','Worn before'),el('b','',worn+' / '+pieces.length));
      const marks=el('div','marks'),chips=el('span','','Palette ');
      for(const color of colors.slice(0,6)){const dot=el('i');dot.style.background=color;chips.append(dot);}
      marks.append(el('span','','Outfit '+(p.values.outfit??'—')),chips,el('span','',parts.length+' traits'));
      const line=el('div','imprint');
      line.append(el('span','','LK01  '+num+'/999  ◆◆'),el('span','',p.name),el('span','','Locker • digital'));
      moves.append(ability,el('div','rule',flavour.value||'This look draws power from '+colors.length+' equipped colours.'),attack,marks,line);
      stock.append(land,pic,header,moves);sleeve.append(stock);shell.append(ticket,sleeve);node.append(shell);
      const reverse=el('div','shell backPrint');
      reverse.append(el('small','',type.toUpperCase()+' / '+id+' / '+effects.edition),el('b','','LOCKER'),el('em','',signField.value||name),el('small','','DIGITAL COLLECTIBLE'));
      node.append(reverse);
      node.onpointermove=e=>{
        if(!Locker.motion.full())return;
        const r=node.getBoundingClientRect(),x=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),y=Math.max(0,Math.min(1,(e.clientY-r.top)/r.height));
        node.style.transform='perspective(900px) rotateY('+(x-.5)*14+'deg) rotateX('+(0.5-y)*12+'deg)';
        node.classList.add('tracking');node.style.setProperty('--gx',x*100+'%');node.style.setProperty('--gy',y*100+'%');
        node.style.setProperty('--glint',(1-x)*100+'%');
      };
      node.onpointerleave=node.onpointerup=node.onpointercancel=()=>{node.classList.remove('tracking');node.style.transform='';for(const k of ['--gx','--gy','--glint'])node.style.removeProperty(k);};
      return node;
    }
    const draw=()=>{const all=[...chosen];cursor%=Math.max(1,all.length);frame.replaceChildren(all.length?card(all[cursor]):desc('Select a look.'));};
    const stop=()=>{clearInterval(timer);timer=null;play.textContent='Play';};
    const next=()=>{cursor++;draw();if(Locker.motion.full())frame.animate?.([{opacity:.3,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:450});};
    const play=button('Play',()=>{if(timer)return stop();if(chosen.size<2)return tell('Choose at least two looks.');timer=setInterval(next,+speed.value*1000);play.textContent='Pause';});
    speed.onchange=stop;title.oninput=draw;
    signature.oninput=ability.oninput=flavour.oninput=draw;
    const save=button(book?'Download lookbook':'Download card',async()=>{
      if(!chosen.size)return tell('Select a look first.');
      save.disabled=true;
      try{
        const cards=[...chosen].map(card),seconds=+speed.value||3,total=seconds*cards.length;
        let external=false;
        for(const [i,node] of cards.entries()){
          const pic=node.querySelector('img');
          try{
            const r=await fetch(pic.src,{credentials:'omit',cache:'force-cache',signal:AbortSignal.timeout(6000)});
            if(!r.ok||!/^image\/(png|jpeg|webp|avif)\b/.test(r.headers.get('content-type')))throw Error();
            const file=await r.blob();
            pic.src=await new Promise((ok,bad)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=bad;reader.readAsDataURL(file);});
          }catch{external=true;}
          if(cards.length>1)node.style.animationDelay=i*seconds+'s';
        }
        const slides=cards.length>1?'@media(prefers-reduced-motion:no-preference){body{display:grid;place-items:center}article{grid-area:1/1;opacity:0;animation:slide '+total+'s infinite}}@keyframes slide{0%{opacity:0;transform:translateY(12px)}'+8/cards.length+'%, '+90/cards.length+'%{opacity:1;transform:none}'+100/cards.length+'%,100%{opacity:0}}':'';
        const html='<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><meta name=referrer content=no-referrer><title>Locker edition</title><style>'+css.textContent+'*{box-sizing:border-box}body{background:#09090b;color:white;font:16px system-ui;min-height:96vh}article{width:min(90vw,360px)!important}'+slides+'</style><body>'+cards.map(n=>n.outerHTML).join('');
        download(book?'lookbook.html':'card.html',new Blob([html],{type:'text/html'}));
        tell(external?'Open online. Some images link to Bitmoji previews.':'Self-contained HTML exported.');
      }catch{tell('Could not export this selection.');}finally{save.disabled=false;}
    },'primary');
    finish.onchange=()=>{write('foil',finish.value);draw();};
    const choice=select(Object.fromEntries(fits.map((p,i)=>[i,p.name])),'Card appearance');
    choice.onchange=()=>{chosen.clear();chosen.add(fits[+choice.value]);draw();};
    box.append(group(field('Title',title),field('Finish',finish)));
    if(!book){
      for(const control of [foil,zoom,font,slab,tier])control.oninput=draw;
      box.append(group(field('Foil',foil),field('Scale',zoom)),group(field('Slab',slab),field('Font',font),field('Symbol',tier)),group(button('Centre art',()=>{x=y=0;draw();}),button('Print / PDF',()=>window.print())),desc('Drag the avatar to position it. Print at actual size with backgrounds on.'));
      frame.classList.add('printEdition');
      const edits=el('details');edits.append(el('summary','','Card details'),field('Edition label',ability),field('Card text',flavour),field('Signature on back',signature));
      box.append(field('Appearance',choice),edits,group(button('Flip',()=>frame.querySelector('.vaultSlab')?.classList.toggle('reverse')),button('Save to binder',()=>{
        const p=[...chosen][0];if(!p)return;
        const row={style:styleKey,name:title.value||'Locker Ace',id:serial(p.values),layout:design(),grade:effects.grade.value,edition:effects.edition,finish:finish.value,values:p.values,ability:ability.value,flavour:flavour.value,signature:signature.value};
        const rows=read('plusCards',[]);
        if(rows.length>=80)return tell('Binder is full. Remove a card first.');
        if(rows.some(old=>old.edition===row.edition))row.edition=crypto.randomUUID().split('-')[0].toUpperCase();
        effects.edition=row.edition;write('plusCards',[row,...rows]);draw();tell('Saved to local binder');
      }),button('Binder',()=>route('#binder'))));
    }
    const movie=button('Export motion poster',async()=>{
      movie.disabled=true;movie.textContent='Recording…';
      try{await lockerFilm([...chosen].map(p=>lookWith(p.values).href),title.value,finish.value,download,tell);}
      finally{movie.disabled=false;movie.textContent='Export motion poster';}
    });
    box.append(movie,desc('Video uses a simplified animated poster with up to 12 looks. Keep this tab open.'));
    box.append(desc('Locker fan edition · The grade and symbols are decorative. No third-party certification.'),frame,book?group(play,button('Next',next),speed,save):group(save),desc('HTML export includes the selected appearances. Images may require an internet connection.'));
    if(book){
      box.append(head('Select in playback order'));
      for(const p of fits){
        const check=input('checkbox','',p.name);check.checked=chosen.has(p);
        check.onchange=()=>{stop();if(check.checked)chosen.add(p);else chosen.delete(p);cursor=0;draw();};
        box.append(field(p.name,check));
      }
    }
    effects=cardExtras(frame,{el,button,group,input,field,opened,serial,chosen,finish,title,download,tell,draw,Locker,card,fits,book,box,vista});
    refresh=()=>{fits[opened?1:0].values=valueMap();draw();};draw();return ()=>{effects.stop();stop();};
  }
  function research(box){
    const source=el('a','','JoshCheek / bitmoji.json ↗');source.href='https://github.com/JoshCheek/bitmoji/blob/master/bitmoji.json';source.target='_blank';source.rel='noopener noreferrer';
    const list=el('div'),status=desc('Checking catalogue…');
    box.append(source,desc('Historical outfit references. Availability and rarity are unverified. Import runs the standard duplicate check and reloads the page.'),status,list);
    allRows().then(()=>{
      const missing=historic.filter(r=>!index.has(slug('outfit',r.id)));
      status.textContent=missing.length+' of '+historic.length+' absent from the current index';
      if(missing.length)list.append(button('Import missing outfits',()=>{
        const f=el('form');f.method='post';f.action='/scanner';
        for(const [name,value] of entries({from:1,json:JSON.stringify(missing),_csrf:document.querySelector('meta[name="csrf"]').content})){
          const n=input('hidden',value,name);n.name=name;f.append(n);
        }
        document.body.append(f);f.submit();
      }));
      for(const r of historic)list.append(group(button('Try #'+r.id,()=>choose('outfit',r.id)),desc(r.collection+' · '+r.title+(missing.includes(r)?'':' · Indexed'))));
    }).catch(()=>status.textContent='Catalogue unavailable. Reopen Research to retry.');
  }
  const pages={museum,dna,room,god,inspector,cards:b=>collectible(b,false),book:b=>collectible(b,true),research};
  let showroom;
  const rooms={showroom:'Character Studio',creators:'Creator collections',challenge:'Daily challenge',compatibility:'Compatibility inspector'};
  const names={...archiveNames,...rooms,...specials,...discovery,colours:'Colour Lab',features:'Feature Explorer',experiments:'Experiments',mutation:'Mutation Lab',home:'Dashboard',wishlist:'Wishlist',journal:'Journal',lab:'The Lab',database:'Item database',photo:'Photo studio',backups:'Backups',activity:'Activity'};
  for(const name of Object.keys(names)){const n=el('section','workpage');n.hidden=true;sections[name]=n;panel.append(n);}
  const paper=el('div','poster','Locker');paper.setAttribute('aria-hidden','true');look.prepend(paper);
  const scenes={...sky,Carbon:'#18191c',Chalk:'#787978',Merlot:'#4d202f',Harbour:'#24354b',Pine:'#20362f',Dusk:'#4c394b'};
  const backdrop=name=>{
    if(Object.hasOwn(scenes,name))look.style.setProperty('--studio',scenes[name]);
    else look.style.removeProperty('--studio');
    if(Object.hasOwn(sky,name)){
      look.dataset.sky=name;
      const light=read('light','');if(/^#[a-f0-9]{6}$/i.test(light))look.style.setProperty('--studio',light);
    }else delete look.dataset.sky;
    write('scene',name);
  };
  if(read('scene',''))backdrop(read('scene',''));
  const cinema=button('Cinema',()=>look.classList.toggle('cinema'),'cinema-toggle');
  look.append(cinema);

  const annotated=read('annotations',{}),results=read('previews',{});
  let saveTimer,hoverTimer,hover,revision=0,tab='',databasePromise;
  let index=mergeWardrobe([],known,confirmed,current,styleKey);
  const allRows=()=>databasePromise ||= request('/database').then(rows=>{
    index=mergeWardrobe(rows,known,confirmed,current,styleKey);
    mergedPool=null;
    return [...index.values()];
  }).catch(e=>{databasePromise=null;throw e;});
  function bind(tile,key,id){
    tile.dataset.item=slug(key,id);
    const pic=tile.querySelector('img');
    if(!pic||id<0)return;
    const mark=status=>{
      results[styleKey+':'+slug(key,id)]={status,time:Date.now()};
      clearTimeout(saveTimer);
      saveTimer=setTimeout(()=>write('previews',Object.fromEntries(entries(results).sort((a,b)=>b[1].time-a[1].time).slice(0,1500))),500);
    };
    pic.addEventListener('load',()=>{mark('Preview loaded');tile.classList.add('loaded');});
    pic.addEventListener('error',()=>mark('Preview failed'));
    const reset=()=>{clearTimeout(hoverTimer);hover?.remove();hover=null;};
    tile.addEventListener('pointerenter',e=>{
      if(!prefs.hover||e.pointerType!=='mouse')return;
      reset();hoverTimer=setTimeout(()=>{
        if(!tile.isConnected)return;
        hover=preview({...typed(),[key]:id});hover.className='ghost';hover.onload=event=>event.currentTarget.classList.add('ready');$('stage').append(hover);
      },450);
    });
    for(const event of ['pointerleave','click','contextmenu'])tile.addEventListener(event,reset);
  }
  function annotate(box,key,id){
    const tag=slug(key,id),record=annotated[tag]||{};
    const editor=el('details');editor.append(el('summary','','Notes & tags'));
    const colour=input('text',record.colour||'','Colour'),brand=input('text',record.brand||'','Brand');
    colour.maxLength=brand.maxLength=50;
    const note=input('text',record.note||'','Private note'),tags=input('text',record.tags||'','Tags');
    note.maxLength=240;tags.maxLength=100;
    editor.append(field('Brand',brand),field('Colour name or HEX',colour),field('Note',note),field('Tags · separate with commas',tags),button('Save notes',()=>{
      annotated[tag]={note:note.value,tags:tags.value,colour:colour.value,brand:brand.value};write('annotations',annotated);mergedPool=null;editor.open=false;
    }));
    box.append(editor);
    box.append(button('Inspect listing history',()=>{dialog.close();route('#discover');sections.discover.querySelector('input')?.dispatchEvent(new CustomEvent('lookup',{detail:tag}));}));
    const extra=desc('Loading source details…');box.append(extra);
    allRows().then(rows=>{
      const r=index.get(tag);
      const status=results[styleKey+':'+tag];
      const slots=colours().filter(([k])=>k.startsWith(key+'_')).map(([k])=>words(k));
      extra.textContent=[r?.title,r?.collection,r?.source||'Local catalogue',r?.first&&'First seen '+r.first,r?.last&&'Last seen '+r.last,r?.missing&&'Missing since '+r.missing,r?.added&&'Added '+r.added,r?.referenceStyle&&'Reference style '+r.referenceStyle,r?.styles?.length?'Listed styles '+r.styles.join(', '):null,r?.worn?'Worn':null,status&&status.status+' · '+day(status.time),slots.length?'Colours: '+slots.join(', '):null].filter(Boolean).join(' / ')||'No further source details.';
    }).catch(()=>extra.textContent='Source details unavailable.');
    box.append(button('Similar items',()=>{dialog.close();databaseQuery(key,id);route('#database');}));
  }
  const palettes={Halloween:['#ff721a','#24102f','#76a134'],Strange:['#b9ff22','#d500ee','#35e3ff'],Monochrome:['#202020','#777777','#dddddd'],Chaos:['#ff3569','#05dfdc','#fff120'],Dark:['#141416','#292933','#44444b'],Streetwear:['#24242c','#e45e37','#e5ddcc'],Luxury:['#1c1714','#b38a54','#fff0cf'],Sportswear:['#152e59','#eb493e','#efeff8'],Vintage:['#754332','#d8b275','#988067'],Winter:['#1a2535','#7896b8','#dedee9'],Summer:['#ff9169','#fff0c3','#427975'],Minimalist:['#e5e4db','#888985','#292922'],Historical:[]};
  const garment=/^(hat|top|bottom|footwear|sock|outfit|outerwear|glasses|bag|belt|watch|necklace|earring|ring|bracelet)(_|$)/;
  const face=/^(eye|nose|ear|beard|brow|mouth|jaw|face|lip|cheek|hair|eyelash)/;
  const savedPresets=read('presets',[]);
  const presets=Array.isArray(savedPresets)?savedPresets:[];
  const personal=installWardrobe(ctx,{head,desc,group,preview,stage,request,day,field,input,select,presets,annotated,allRows});
  let aesthetic='Dark';
  const disabledParts=new Set();
  function lab(box){
    const options=select(Object.fromEntries(Object.keys(palettes).map(k=>[k,k])),'Palette');
    options.value=aesthetic;
    const chips=el('div','swatches');
    const toggles=el('div','checklist');
    const choices=[];
    for(const k of [...allowed].filter(k=>garment.test(k)&&!k.includes('_tone'))){
      const inputBox=input('checkbox',k,k);inputBox.checked=!locked.has(k)&&!disabledParts.has(k);inputBox.disabled=locked.has(k);
      inputBox.onchange=()=>inputBox.checked?disabledParts.delete(k):disabledParts.add(k);
      toggles.append(field(words(k)+(locked.has(k)?' · locked':''),inputBox));choices.push(inputBox);
    }
    const repaint=()=>{
      chips.replaceChildren();
      for(const color of palettes[options.value]){
        const swatch=button(color,()=>copy(color));swatch.style.setProperty('--swatch',color);chips.append(swatch);
      }
    };
    options.onchange=()=>{aesthetic=options.value;repaint();};repaint();
    const toneLocked=k=>locked.has(k)||locked.has(k.split('_tone')[0]);
    box.append(head('Colour reference'),options,chips,toggles,button('Smart Stylist',()=>route('#roulette')));
    const slots=el('div','tones');
    const match=select(Object.fromEntries(colours().map(([k])=>[k,words(k)])),'Match from');
    const palette=el('div','paintShelf');
    const pins=read('pins',[]), recent=read('recentColours',[]);
    function refreshShelf(){
      palette.replaceChildren();
      for(const [label,values] of [['Pinned',pins],['Recent',recent]]){
        if(!values.length)continue;
        const row=group(el('span','sub',label));
        for(const colour of values){
          const chip=button('',()=>{
            if(!match.value)return;
            choose(match.value,parseInt(colour.slice(1),16));
            const target=match.value;
            render('lab');
            const next=box.querySelector('[aria-label="Match from"]');
            if(next)next.value=target;
          });
          chip.title='Apply '+colour;
          chip.setAttribute('aria-label',chip.title);
          chip.style.backgroundColor=colour;
          row.append(chip);
        }
        palette.append(row);
      }
    }
    refreshShelf();
    for(const [key,id] of colours()){
      const picker=input('color',hex(id),key),code=input('text',id<0?'Default':hex(id),key+' hex or RGB');
      const row=el('div','tone');
      const pin=button('',()=>{
        const index=pins.indexOf(picker.value);
        if(index>=0)pins.splice(index,1);
        else pins.unshift(picker.value);
        pins.splice(16);
        write('pins',pins);refreshShelf();syncPins();
      });
      pin.title='Pin or unpin '+words(key);
      pin.setAttribute('aria-label',pin.title);
      pin.dataset.pin=key;
      function syncPins(){
        for(const item of slots.querySelectorAll('[data-pin]')){
          const active=pins.includes(item.closest('.tone').querySelector('input[type=color]').value);
          item.textContent=active?'★':'☆';
          item.setAttribute('aria-pressed',String(active));
        }
      }
      pin.textContent=pins.includes(picker.value)?'★':'☆';
      picker.onchange=()=>{
        code.value=picker.value;
        const i=recent.indexOf(picker.value);
        if(i>=0)recent.splice(i,1);
        recent.unshift(picker.value);recent.splice(10);write('recentColours',recent);
        refreshShelf();syncPins();choose(key,parseInt(picker.value.slice(1),16));
      };
      code.onchange=()=>{
        const rgb=code.value.split(',').map(x=>x.trim());
        if(rgb.length===3&&rgb.every(x=>/^\d{1,3}$/.test(x)&&Number(x)<=255))picker.value='#'+rgb.map(x=>Number(x).toString(16).padStart(2,'0')).join('');
        else if(/^#?[a-f0-9]{6}$/i.test(code.value))picker.value='#'+code.value.replace('#','');
        else return tell('Use #112233 or 17,34,51');
        picker.onchange();
      };
      const title=el('span','',words(key));title.append(pin);row.append(title,picker,code,button('Reset',()=>{choose(key,current[key]);render('lab');}));slots.append(row);
    }
    box.append(head('Colour studio'),desc('Pin colours with ☆. Select a slot below to apply a pinned or recent colour. Only the current avatar’s colour slots appear.'));
    if(colours().length)box.append(palette,group(match,button('Coordinate clothing',()=>{
      const values=valueMap(),base=values[match.value];
      if(base<0)return tell('Select a colour first.');
      let n=0;
      for(const [key] of colours())if(garment.test(key)&&!toneLocked(key)){
        const gain=[1,.68,1.23][n++%3];
        values[key]=[16,8,0].reduce((v,shift)=>v+(Math.min(255,Math.round(((base>>shift)&255)*gain))<<shift),0);
      }
      if(!n)return tell('No unlocked garment colour slots.');
      stage(values);render('lab');
    })),slots);
    const from=input('color','#151515','Start shade'),to=input('color','#eeeeee','End shade');
    box.append(head('Layer colours'),desc('Spread a colour transition across unlocked garment slots. Each slot receives one solid colour.'),group(from,to,button('Blend across layers',()=>{
      const keys=colours().map(([k])=>k).filter(k=>garment.test(k)&&!toneLocked(k)&&!disabledParts.has(k.split('_tone')[0]));
      if(keys.length<2)return tell('Two unlocked garment colour slots are needed.');
      const values=valueMap(),blend=lockerGradient(from.value,to.value,keys.length);
      keys.forEach((key,i)=>values[key]=blend[i]);stage(values);render('lab');
    })));
    const detail=el('details');detail.append(el('summary','','Face, hair & properties'));
    for(const [key,id] of entries(valueMap()).sort(([a],[b])=>Number(face.test(b))-Number(face.test(a)))){
      const row=el('div','part');row.append(el('code','',key+' · '+id),button('Copy',()=>copy(id)),button('Reset',()=>{choose(key,current[key]??-1);render('lab');}));
      if([...$('category').options].some(o=>o.value===key))row.append(button('Browse',()=>{route('#picker');$('category').value=key;$('category').dispatchEvent(new Event('change'));}));
      detail.append(row);
    }
    box.append(detail,head('Local presets'));
    const save=button('Save preview',()=>{
      const title=prompt('Name this preset')?.trim().slice(0,40);if(!title)return;
      presets.unshift({title,time:Date.now(),style:styleKey,values:valueMap()});write('presets',presets);render('lab');
    });
    box.append(group(save,button('Organise in Journal',()=>route('#journal')),button('Import preview',()=>jsonFile(r=>stage(r.values,r.style))),button('Export preview',()=>download('look.json',JSON.stringify({style:styleKey,values:valueMap()})))));
    for(const preset of presets.filter(p=>p?.style===styleKey&&p.values)){
      box.append(group(button(preset.title,()=>{stage(preset.values,preset.style);render('lab');}),button('Delete',()=>{presets.splice(presets.indexOf(preset),1);write('presets',presets);render('lab');})));
    }
  }

  let targetItem;
  function databaseQuery(key,id){targetItem={key,id};}
  function database(box,rows){
    const q=input('search','','Search items');q.placeholder='Name, ID, category, brand, colour or tag';
    const categories=[...new Set(rows.map(r=>r.key))].sort();
    const filter=select({all:'Any category',...Object.fromEntries(categories.map(key=>[key,words(key)]))},'Category');
    const state=select({all:'Any status',wishlist:'Wishlist',recent:'Dated discoveries',reference:'Special references',rare:'Archive or missing',worn:'Worn',seen:'Preview loaded',failed:'Preview failed',missing:'Missing',archive:'Historical',import:'Community',cross:'Other styles',shared:'Multiple styles'},'Status');
    const brand=select({all:'All brands & collections'},'Brand or collection');
    const shade=select({all:'All colours'},'Colour');
    const labelOf=r=>annotated[slug(r.key,r.id)]||{};
    const brandOf=r=>labelOf(r).brand||r.collection;
    const colourOf=r=>labelOf(r).colour||r.colour||r.color;
    for(const [control,get] of [[brand,brandOf],[shade,colourOf]]){
      for(const value of [...new Set(rows.map(get).filter(x=>typeof x==='string'&&x))].sort())control.add(new Option(value,value));
    }
    const order=select({latest:'Newest first',name:'Name',id:'Item ID'},'Sort items');
    const result=el('div','tiles'),total=desc(''),more=button('Load next 24',()=>draw(true));
    const looks=el('div','sixChoices'),similar=desc('');
    let matches=[],offset=0,target=null;
    function draw(append=false){
      if(!append){
        const text=q.value.trim().toLowerCase();
        const terms=text.replace('#','').split(/\s+/);
        offset=0;result.replaceChildren();
        matches=rows.filter(r=>{
          if(brand.value!=='all'&&brandOf(r)!==brand.value||shade.value!=='all'&&colourOf(r)!==shade.value)return false;
          if(filter.value!=='all'&&r.key!==filter.value)return false;
          const tag=slug(r.key,r.id),status=results[styleKey+':'+tag]?.status;
          if(state.value!=='all'&&!({reference:!!r.referenceStyle,wishlist:personal.wish.has(tag),recent:r.added||r.first,rare:r.missing||r.archive||r.source==='Archive',worn:r.worn,seen:status==='Preview loaded',failed:status==='Preview failed',missing:r.missing,archive:r.archive||r.source==='Archive',import:r.source==='Import',cross:r.styles&&!r.styles.includes(styleKey),shared:r.styles?.length>1})[state.value])return false;
          const haystack=[tag.replace(':',' '),words(r.key),r.title,r.collection,colourOf(r),searchText(tag)].join(' ').toLowerCase();
          return !text||terms.every(term=>haystack.includes(term));
        });
        matches.sort((a,b)=>order.value==='id'?a.id-b.id:order.value==='name'?(a.title||a.key).localeCompare(b.title||b.key):String(b.added||b.first||'').localeCompare(String(a.added||a.first||'')));
        const ref=target!==null&&matches.find(r=>r.id===target);
        if(ref){
          const score=r=>Number(r===ref)*100+Number(!!r.collection&&r.collection===ref.collection)*10+
            Number(!!r.source&&r.source===ref.source)+Number(r.styles?.some(s=>ref.styles?.includes(s))||false);
          matches.sort((a,b)=>score(b)-score(a));
        }
        total.textContent=matches.length.toLocaleString()+(matches.length===1?' item':' items')+' · style listings do not guarantee compatibility';
        if(!matches.length)result.append(el('p','empty','No items match these filters.'));
      }
      for(const r of matches.slice(offset,offset+24)){
        const tile=button('',()=>inspect(r.key,r.id),'tile');
        tile.append(thumb(r.key,r.id),(r.title||words(r.key))+' #'+r.id,desc(r.worn?'Worn':r.missing?'Missing':r.archive?'Historical':r.source||'Catalogue'));
        bind(tile,r.key,r.id);result.append(tile);
      }
      offset+=24;more.hidden=offset>=matches.length;
    }
    if(targetItem){filter.value=targetItem.key;target=targetItem.id;targetItem=null;similar.textContent='Grouped by category, source and collection. Compare loaded pictures for visual matches.';}
    for(const n of [filter,q,state,brand,shade,order])n.oninput=()=>{target=null;similar.textContent='';draw();};
    const compare=button('Compare visible thumbnails',async()=>{
      const pics=[...result.querySelectorAll('img')].filter(p=>p.complete&&p.naturalWidth).slice(0,24);
      if(pics.length<2)return tell('Wait for two previews to load.');
      const samples=[];
      compare.disabled=true;
      for(const pic of pics){
        try{
          const bitmap=await createImageBitmap(await (await fetch(pic.src,{credentials:'omit',cache:'force-cache'})).blob());
          const canvas=el('canvas');canvas.width=canvas.height=16;
          const c=canvas.getContext('2d');c.drawImage(bitmap,0,0,16,16);bitmap.close();
          const bytes=c.getImageData(0,0,16,16).data;
          samples.push({bytes,name:pic.closest('button').dataset.item});
        }catch{break;}
      }
      compare.disabled=false;
      if(samples.length<2)return similar.textContent='Pixel comparison requires permission from the image provider.';
      const pairs=[];
      samples.forEach((a,i)=>samples.slice(i+1).forEach(b=>{
        let distance=0;
        for(let j=0;j<a.bytes.length;j++)distance+=Math.abs(a.bytes[j]-b.bytes[j]);
        pairs.push({distance,text:a.name+' / '+b.name});
      }));
      similar.textContent='Closest preview pairs · '+pairs.sort((a,b)=>a.distance-b.distance).slice(0,3).map(p=>p.text+(p.distance===0?' (identical sample)':'')).join(' · ');
    });
    looks.append(filter,state,brand,shade,order);
    const shortcut=(text,value)=>button(text,()=>{state.value=value;state.oninput();});
    box.append(q,looks,group(shortcut('Archive & missing','rare'),shortcut('Special items','reference'),shortcut('New arrivals','recent'),shortcut('Wishlist','wishlist'),button('Compare selected',personal.shortlist)),
      desc('Missing means absent from a later listing. Dates and brands appear where recorded. Add personal colour and brand labels in Notes & tags.'),
      total,similar,result,more,compare);draw();
  }
  function backups(box,data){
    box.append(group(button('Visual timeline',()=>route('#timeline')),button('Before & after',()=>route('#compare'))));
    const rows=data.entries;
    const run=async body=>{try{await post(body);render('backups');}catch(e){tell(e.message);}};
    box.append(desc('Automatic snapshots before saves from the studio and Discord. Keep up to 60 recent and 60 pinned looks. Restore always opens a preview.'));
    box.append(group(button('Back up now',()=>run({action:'create'}),'primary'),button('Import',()=>jsonFile(r=>stage(r.values,r.style))),button('Export all',()=>download('locker-snapshots.json',JSON.stringify(rows)))));
    if(!rows.length)return box.append(el('p','empty','No backups yet. Back up the current look to start.'));
    const opts=Object.fromEntries(rows.map((r,i)=>[r.id,(i+1)+' · '+day(r.time)]));
    const left=select(opts,'First snapshot'),right=select({current:'Current preview',...opts},'Second snapshot');
    const diff=el('div','difference');
    const show=()=>{
      const a=rows.find(r=>r.id===left.value),b=rows.find(r=>r.id===right.value)||{style:styleKey,values:valueMap()};
      diff.replaceChildren();
      if(a.style===styleKey&&b.style===styleKey){
        const pair=el('div','pair');for(const entry of [a,b]){const side=el('div');side.append(preview(entry.values));pair.append(side);}diff.append(pair);
      }
      const keys=[...new Set([...Object.keys(a.values),...Object.keys(b.values)])].filter(k=>a.values[k]!==b.values[k]);
      diff.append(desc(keys.length+' changed fields'));
      for(const key of keys)diff.append(el('p','summaryline',key+' · '+(a.values[key]??'–')+' → '+(b.values[key]??'–')));
    };
    left.onchange=right.onchange=show;
    box.append(head('Compare'),group(left,right),diff);show();
    for(const [i,r] of rows.entries()){
      const row=el('article','snapshot');
      if(r.style===styleKey)row.append(preview(r.values));
      const side=el('div');side.append(el('strong','',opts[r.id]),desc(r.source+' · '+r.style),group(button('Restore preview',()=>stage(r.values,r.style)),button(r.pinned?'Unpin':'Pin',()=>run({action:'pin',id:r.id,on:r.pinned?'0':'1'})),button('JSON',()=>download('look-'+(i+1)+'.json',JSON.stringify(r)))));
      row.append(side);box.append(row);
    }
  }
  function activity(box,data,scan){
    const size=Object.values(data.storage).reduce((n,v)=>n+v,0);
    box.append(desc('Tracked data · '+(size/1024).toFixed(1)+' KB · Server up '+Math.floor(data.uptime/60)+' min'));
    const events=data.events.concat(scan.runs.map(r=>({time:r.time,action:r.source+' · '+r.added+' found in '+r.ms+' ms'})));
    const analytics={};
    for(const r of scan.runs)analytics[r.source]=(analytics[r.source]||0)+r.added;
    const latest=Math.max(...data.checkpoints,0);
    box.append(desc(latest?'Latest daily recovery point · '+day(latest)+' · '+data.checkpoints.length+' of 7 local slots':'Daily recovery point pending'));
    box.append(head('Discoveries by source'));
    for(const [source,n] of entries(analytics))box.append(el('p','summaryline',source+' / '+n));
    box.append(head('Recent activity'));
    for(const r of events.sort((a,b)=>b.time-a.time).slice(0,120))box.append(el('p','summaryline',day(r.time)+' · '+r.action));
    if(!events.length)box.append(desc('Activity begins with the next sign-in, scan or save.'));
    box.append(button('Export wardrobe data',async()=>{
      try{
        const collection=await request('/collection?export');
        download('locker-data.json',JSON.stringify({backups:data.entries,collection,notes:annotated,presets}));
      }catch(e){tell(e.message);}
    }));
  }
  function photo(box){
    const canvas=el('canvas','artboard'),c=canvas.getContext('2d');
    const format=select({...boothLayouts,magazine:'Magazine',record:'Album cover',instant:'Instant print',passport:'ID portrait',square:'Profile · 1080 × 1080',story:'Story · 1080 × 1920',banner:'Banner · 1500 × 500',card:'Outfit card',pair:'Before & after',custom:'Custom size'},'Layout');
    format.value='magazine';
    const choices=looksList(),options=Object.fromEntries(choices.map((p,i)=>[i,p.name]));
    const first=select(options,'First look'),second=select(options,'Second look');second.value=String(Math.min(1,choices.length-1));
    const pairControls=group(field('First look',first),field('Second look',second));
    let photos=[],job=0;
    const caption=input('text','LOCKER','Cover title');caption.maxLength=30;
    const width=input('number',1080,'Width'),height=input('number',1080,'Height');
    const dimensions=group(field('Width',width),field('Height',height));
    const background=input('color','#24252a','Background'),transparent=input('checkbox','','Transparent');
    const gradient=input('checkbox','','Gradient'),endColour=input('color','#825df5','Gradient end');
    const lighting=select({Studio:'Studio',Flat:'Flat',Rim:'Rim light'},'Lighting');
    const zoom=input('range',100,'Scale'),x=input('range',50,'Horizontal'),y=input('range',50,'Vertical'),blur=input('range',0,'Background blur');
    zoom.min=30;zoom.max=250;zoom.value=100;blur.max=40;
    let avatar,original,wall,active=true;
    const upload=input('file','','Upload background');upload.accept='image/png,image/jpeg,image/webp';
    const fallback=input('file','','Local avatar image');fallback.accept=upload.accept;
    const status=desc('Loading preview…');
    async function local(f){
      const file=f.files[0];if(!file||file.size>12000000)throw Error();
      return createImageBitmap(file);
    }
    upload.onchange=async()=>{try{wall=await local(upload);paint();}catch{tell('Choose an image up to 12 MB.');}};
    fallback.onchange=async()=>{try{avatar=await local(fallback);status.textContent='Using your local image.';paint();}catch{tell('Could not open image.');}};
    function paint(){
      const sizes={strip:[720,2160],football:[1080,1350],campaign:[1080,1440],cinema:[1080,1620],wallpaper:[1290,2796],cutout:[1080,1080],stickers:[1500,2000],duo:[1600,1100],magazine:[1080,1440],record:[1080,1080],instant:[1080,1310],passport:[700,900],square:[1080,1080],story:[1080,1920],banner:[1500,500],card:[1080,1350],pair:[1600,1000]};
      dimensions.hidden=format.value!=='custom';
      const clamp=v=>Math.max(128,Math.min(3072,Math.floor(Number(v)||1080)));
      const [w,h]=sizes[format.value]||[clamp(width.value),clamp(height.value)];
      canvas.width=w;canvas.height=h;
      if(!transparent.checked){
        const blend=c.createLinearGradient(0,0,w,h);
        blend.addColorStop(0,background.value);blend.addColorStop(1,endColour.value);
        c.fillStyle=gradient.checked?blend:background.value;c.fillRect(0,0,w,h);
        if(wall){
          const scale=Math.max(w/wall.width,h/wall.height);
          c.save();c.filter='blur('+blur.value+'px)';c.drawImage(wall,(w-wall.width*scale)/2,(h-wall.height*scale)/2,wall.width*scale,wall.height*scale);c.restore();
        }
        if(lighting.value!=='Flat'){
          const g=c.createRadialGradient(w*.5,h*.35,0,w*.5,h*.35,Math.max(w,h)*.72);
          g.addColorStop(0,lighting.value==='Rim'?'#bbd6ff99':'#ffffff40');g.addColorStop(1,'#00000066');c.fillStyle=g;c.fillRect(0,0,w,h);
        }
      }
      pairControls.hidden=!['duo','strip','stickers'].includes(format.value);
      if(Object.hasOwn(boothLayouts,format.value)){
        const sources=pairControls.hidden?[avatar]:photos;
        paintBooth(c,format.value,sources.length?sources:[avatar],w,h,caption.value,Number(zoom.value)/100);
        save.disabled=pairControls.hidden?!avatar:photos.length<2;
        return;
      }
      const pair=format.value==='pair',card=format.value==='card';
      function draw(pic,offset){
        if(!pic)return;
        const W=pair?w/2:w,H=card?h*.78:h;
        const k=Math.min(W/pic.width,H/pic.height)*Number(zoom.value)/100;
        c.save();c.beginPath();c.rect(offset,0,W,H);c.clip();
        c.drawImage(pic,offset+W*x.value/100-pic.width*k/2,H*y.value/100-pic.height*k/2,pic.width*k,pic.height*k);c.restore();
      }
      if(pair)draw(original,0);draw(avatar,pair?w/2:0);
      if(card||pair){
        c.fillStyle='#0c0c0e';c.fillRect(0,h*(card?.78:.92),w,h*.22);
        c.fillStyle='white';c.font='bold 36px sans-serif';
        if(pair){c.fillText('ORIGINAL',40,h-26);c.fillText('PREVIEW',w/2+40,h-26);}
        else{
          c.fillText('LOCKER  /  FIT',40,h-235);
          c.font='23px monospace';
          entries(valueMap()).filter(([k,id])=>garment.test(k)&&!k.includes('tone')&&id>=0).slice(0,12).forEach(([k,id],i)=>c.fillText(words(k)+' #'+id,40+i%2*510,h-185+Math.floor(i/2)*32,490));
        }
      }
      if(avatar&&['magazine','record','instant','passport'].includes(format.value)){
        c.save();c.textAlign='center';c.fillStyle='#fff';c.strokeStyle='#fff';
        if(format.value==='instant'){c.lineWidth=78;c.strokeRect(0,0,w,h);c.fillRect(0,h-220,w,220);c.fillStyle='#151515';c.font='italic 64px Georgia';c.fillText(caption.value,w/2,h-85,w*.9);}
        if(format.value==='magazine'){c.font='900 200px Arial';c.fillText(caption.value,w/2,190,w*.94);c.font='700 32px monospace';c.fillText('THE STYLE ISSUE   /   '+serial(valueMap()),w/2,h-54);}
        if(format.value==='record'){c.fillStyle='#101012';c.fillRect(0,h-150,w,150);c.fillStyle='#fff';c.font='bold 70px Arial';c.fillText(caption.value,w/2,h-50,w*.9);}
        if(format.value==='passport'){c.lineWidth=10;c.strokeRect(16,16,w-32,h-32);}
        c.restore();
      }
      save.disabled=!avatar||(pair&&!original);
    }
    const save=button('Export PNG',()=>canvas.toBlob(blob=>blob?download('locker-'+format.value+'.png',blob):tell('Export unavailable.')),'primary');
    for(const n of [caption,format,width,height,lighting,background,gradient,endColour,transparent,zoom,x,y,blur])n.oninput=paint;
    const source=el('a','filter','Open source image');source.href=img.src;source.target='_blank';source.rel='noreferrer';
    box.append(canvas,status,group(format,lighting),pairControls,field('Cover title',caption),dimensions,group(field('Background',background),field('Gradient',gradient),field('End colour',endColour),field('Transparent',transparent)),field('Scale',zoom),field('Horizontal',x),field('Vertical',y),field('Local background',upload),field('Background blur',blur),field('Use local avatar image',fallback),group(save,source));
    paint();
    const image=async url=>{const r=await fetch(url,{credentials:'omit',cache:'force-cache'});if(!r.ok)throw Error();return createImageBitmap(await r.blob());};
    async function loadPair(){
      const token=++job;paint();
      if(pairControls.hidden)return;
      photos.forEach(pic=>pic.close());photos=[];save.disabled=true;
      status.textContent='Loading selected looks…';
      const results=await Promise.allSettled([first,second].map(n=>image(lookWith(choices[Number(n.value)].values).href)));
      const loaded=results.filter(r=>r.status==='fulfilled').map(r=>r.value);
      if(token!==job||!active||loaded.length<2){
        loaded.forEach(p=>p.close());
        if(active&&job===token)status.textContent='One or more looks could not be rendered. Choose another pair.';
        return;
      }
      photos=loaded;status.textContent='Selected looks ready';paint();
    }
    first.onchange=second.onchange=format.onchange=loadPair;
    const url=img.src;
    image(url).then(async pic=>{
      if(!active){pic.close();return;}
      if(!avatar)avatar=pic;if(pairControls.hidden)status.textContent='Local editing · PNG export';
      paint();
      try{original=url===saved?pic:await image(saved);paint();}catch{status.textContent='Original unavailable for comparison.';}
    }).catch(()=>{if(!avatar)status.textContent='The renderer did not provide an editable image. Open the source and load a saved image locally.';});
    return ()=>{active=false;photos.forEach(pic=>pic.close());avatar?.close();wall?.close();if(original!==avatar)original?.close();};
  }
  const release=mountArchive(ctx,{group,head,desc,field,input,select,preview,stage,valueMap,palette,serial,looksList,allRows,day,request,garment,annotated,historic});
  const plus=plusSuite(ctx,{group,head,desc,field,input,select,preview,stage,valueMap,palette,serial,looksList,allRows,day,request,garment});
  let mutation,appearance,cleanup;
  function render(name){
    refresh=null;
    subnav(name);
    paper.textContent=section==='Wardrobe'?'Locker':section==='Collection'?'Vault':section;
    const seq=++revision;tab=name;cleanup?.();cleanup=null;
    for(const [key] of entries(names))if(key!==name)sections[key].replaceChildren();
    if(!Object.hasOwn(names,name))return;
    const box=sections[name],tag=el('p','tag',section),title=el('h2','',names[name]);
    const art={
      Wardrobe:'M14 24 30 15q10 14 20 0l16 9-7 14-8-4v26H29V34l-8 4z',
      Studio:'M40 10Q44 36 69 40Q44 44 40 70Q36 44 11 40Q36 36 40 10Z',
      Discover:'M40 11a29 29 0 1 0 .1 0M53 27 45 45 27 53 35 35Z',
      Collection:'M18 15h31v43H18zM32 22h30v43H32zM47 32v22M36 43h22'
    };
    const sticker=el('span','clubSticker');sticker.setAttribute('aria-hidden','true');
    sticker.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 80 80"><path fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" d="'+art[section]+'"/></svg>');
    title.append(sticker);box.replaceChildren(tag,title);
    paper.textContent=({Wardrobe:'Locker',Studio:'Studio',Collection:'Vault',Discover:'Explore'})[section]||'Locker';
    const chunk=Object.hasOwn(rooms,name)&&typeof installShowroom==='undefined'?'showroom.js':
      Object.hasOwn(discovery,name)&&typeof renderDiscovery==='undefined'?'discover.js':null;
    if(chunk){
      box.append(el('p','refLoad','Loading '+names[name]+'…'));
      loadLockerTool(chunk).then(()=>{
        if(seq!==revision)return;
        if(chunk==='showroom.js'?typeof installShowroom!=='function':typeof renderDiscovery!=='function')throw Error();
        render(name);
      }).catch(()=>{
        if(seq===revision)box.replaceChildren(desc('Could not load '+names[name]+'. Check your connection.'),button('Retry',()=>render(name)));
      });
      return;
    }
    if(name==='vault')box.append(group(button('Timeline',()=>route('#evolution')),button('Discovery',()=>route('#archive'))));
    if(Object.hasOwn(archiveNames,name)){cleanup=release.render(name,box);return;}
    if(Object.hasOwn(extras,name)){cleanup=plus.render(name,box);return;}
    if(Object.hasOwn(pages,name)){cleanup=pages[name](box);return;}
    if(['home','journal','wishlist'].includes(name))return personal[name](box);
    if(Object.hasOwn(rooms,name)){
      showroom ||= installShowroom(ctx,{group,desc,head,select,input,preview,stage});
      cleanup=showroom.render(name,box);return;
    }
    if(Object.hasOwn(discovery,name)){
      mutation ||= installMutation(ctx);
      cleanup=renderDiscovery(name,box,ctx,{group,head,desc,input,select,preview,stage,day,request,allRows,mutation});
      return;
    }
    if(['mutation','colours','features','experiments'].includes(name)){
      mutation ||= installMutation(ctx);

      if(name==='mutation')cleanup=mutation.render(box);
      else {appearance ||= installAppearance(ctx,mutation);cleanup=appearance.render(name,box);}
      return;
    }
    if(name==='lab')return lab(box);
    if(name==='photo'){cleanup=photo(box);return;}
    const wait=desc('Loading…');box.append(wait);
    const task=name==='database'?allRows():name==='activity'?Promise.all([request('/backups'),request('/collection')]):request('/backups');
    task.then(data=>{
      if(seq!==revision)return;
      wait.remove();
      if(name==='database')database(box,data);
      if(name==='activity')activity(box,...data);
      if(name==='backups')backups(box,data);
    }).catch(e=>{if(seq===revision)box.append(desc(e.message),button('Retry',()=>render(name)));});
  }
  const scene=select({Theme:'Theme',...Object.fromEntries(Object.keys(scenes).map(k=>[k,k]))},'Studio environment');
  scene.value=read('scene','Theme');scene.onchange=()=>backdrop(scene.value);
  scene.className='scene';document.querySelector('.look-head').append(scene);
  const check=desc('');check.className='compat';
  document.querySelector('.look-head').append(check);
  img.addEventListener('load',()=>check.textContent='Preview available');
  img.addEventListener('error',()=>check.textContent='Preview failed');
  function searchText(tag){
    const entry=annotated[tag];
    const r=index.get(tag);
    return [r?.title,r?.collection,r?.colour,entry?.note,entry?.tags,entry?.colour,entry?.brand].join(' ').toLowerCase();
  }
  let mergedPool;
  const itemPool=pool=>{
    if(!index.size)return pool;
    return mergedPool ||= [...new Set([...pool,...[...index.keys()].filter(t=>allowed.has(t.split(':')[0]))])];
  };
  tint();
  return {personal,itemPool,loadIndex:()=>allRows().catch(()=>{}),render,bind,annotate,searchText,edited(){check.textContent='';tint();refresh?.();mutation?.edited();appearance?.edited();}};
}
