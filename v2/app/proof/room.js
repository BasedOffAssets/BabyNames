import {packaging,daybook,atelierCSS} from "./atelier";
import {museumCSS} from "./museum";
import {reverseFace,jacket,folioCSS} from "./folio";
import {plate} from "./lustre";
import { lab } from "./lab";
import { sets, groups, groupOf, slot, layers, serial, formats, emblem } from "./series";
import { roomCSS } from "./room-design";
import { mountDesk } from "./table";

const total=sets.length*10;
const defaultOrder=Array.from({length:total},(_,i)=>i);
const escape=s=>String(s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const title=n=>groups[groupOf[Math.floor(n/10)]][0];
const accent=i=>"--acid:"+sets[i][2]+";--deep:"+sets[i][3];
const action=(what,caption,extra="")=>'<button data-room="'+what+'" '+extra+'>'+caption+'</button>';
const valid=n=>Number.isInteger(n)&&n>=0&&n<total;
const keyOf=n=>[Math.floor(n/10),n%10];
const covers=["Graphite","Lagoon","Bordeaux","Champagne"];
const mats=["Carbon","Walnut","Glacier","Velvet"];
const skins=["Classic","Ice","Sunset","Aurora"];
const tints=["#c7f565","#72ddff","#ff948e","#ebbaff"];
const navNames={shelf:"Packs",boxes:"Boxes",series:"Series",binder:"Binder",desk:"Desk",awards:"Awards",lab:"Lab"};

export function collectionRoom({catalog,fx,ui,storageKey,opened,label,printInfo,options,changePage,openPack,stockFor,wear,close,render,readState}){
 const boxes=packaging(action,opened,render,changePage);
 const key=storageKey+".room";
 let data={},persist=true;
 try{data=JSON.parse(localStorage.getItem(key)||"{}")||{}}catch{persist=false}
 const list=k=>Array.isArray(data[k])?data[k].filter(valid):[];
 let order=list("order");
 if(typeof data!=="object"||Array.isArray(data))data={};
 if(order.length!==total||new Set(order).size!==total)order=defaultOrder.slice();
 const stars=new Set(list("stars")),viewed=new Set(list("viewed"));
 const unlocked=n=>opened.has(Math.floor(n/10));
 let cover="front",onlyOwned=false;
 let page=0,selected=null,arrange=false,favOnly=false,filter=-1,inspect=0,origin="shelf",yaw=0,zoom=1,angle=0;
 let turn=0,cleanup,hideClick=false,deck=false,themeTab="cover",manual=false;
 const owned=()=>defaultOrder.filter(unlocked);
 const get=(k)=>Number.isInteger(data[k])&&data[k]>=0&&data[k]<=3?data[k]:0;
 const studio=lab({merge(other,empty){
    if(empty)order=other.order.slice();
    other.viewed.forEach(n=>viewed.add(n));
   },ui,data,opened,stars,owned,options,storageKey,cardName,portrait,go,save,printInfo,changePage,inspectCard,close,fx,catalog,label});
 function save(sync=true){
   try{localStorage.setItem(key,JSON.stringify({...data,order,stars:[...stars],viewed:[...viewed]}));studio.snapshot();if(sync)studio.queue();return true}
   catch{persist=false;return false}
 }
 function progress(g){return [...opened].filter(i=>groupOf[i]===g).length}
 function achievements(){
   const all=owned(),distinct=new Set(all.map(n=>{let [i,j]=keyOf(n);return sets[i][4][j]}));
   const series=groups.filter((g,i)=>progress(i)===g[2]).length;
   const hats=new Set(sets.flatMap(s=>s[4]).filter(id=>slot(id)==="hat"));
   const tried=Array.isArray(options.looks)?options.looks:[];
   const styled=groups.some((g,i)=>{
     const ids=new Set(all.filter(n=>groupOf[Math.floor(n/10)]===i).map(n=>sets[Math.floor(n/10)][4][n%10]));
     return tried.some(v=>ids.has(v.hat)&&ids.has(v.glasses));
   });
   return [
    ["First page",all.length>=9?1:0,1,"Lagoon cover","Collect nine prints"],
    ["Curator",stars.size,3,"Glacier mat","Favourite three cards"],
    ["Triptych",Math.max(0,...[...opened].map(i=>[4,5,6].filter(j=>viewed.has(i*10+j)).length)),3,"Ice sleeves","Inspect a complete panorama"],
    ["Stylist",styled?1:0,1,"Sunset sleeves","Wear a hat and glasses from one series together"],
    ["Archivist",distinct.size,100,"Bordeaux cover","Catalogue 100 different items"],
    ["Headliner",[...hats].filter(id=>distinct.has(id)).length,hats.size,"Velvet mat","Collect all hat IDs"],
    ["Complete set",series,1,"Aurora sleeves","Finish one series"],
    ["All editions",series,groups.length,"Champagne cover","Finish all nine series"]
   ];
 }
 function nav(current){
   return '<nav aria-label="Editions">'+Object.entries(navNames).map(([id,name])=>action('nav:'+id,name,'aria-pressed="'+(current===id)+'"')).join("")+'</nav>';
 }
 const hero=(k,t,sub)=>'<div class="roomHeading"><small>'+k+'</small><h1>'+t+'</h1><p>'+sub+'</p></div>';
 function series(){
   const next=sets.findIndex((_,i)=>!opened.has(i));
   return '<main class="room stacks8">'+hero("Edition archive　/　"+groups.length+" volumes","Series library",opened.size*10+' of '+total+' prints collected')+
   '<div class="index8">'+(next<0?'All series complete':action("pack:"+next,"Continue with "+sets[next][0]+" ↗","class=primary"))+
   '<button data-scope="all" aria-pressed="true">All</button><button data-scope="active">In progress</button><button data-scope="new">Unopened</button><button data-scope="done">Complete</button></div>'+
   '<div class="shelves8">'+groups.map(([name,code,count,a,b,tag,start],g)=>{
     const done=progress(g),state=done===count?"done":done?"active":"new";
     return '<details class="vol8" data-state="'+state+'" style="--acid:'+a+';--deep:'+b+'"><summary><div class="jewel8"><canvas data-view="'+(start*10)+'" width="330" height="475"></canvas>'+emblem(start)+'<b>'+code+'</b></div><div><small>VOL. '+String(g+1).padStart(2,"0")+'　 /　'+count+' PACKS</small><h2>'+name+'</h2><p>'+tag+'</p><progress max="'+count+'" value="'+done+'"></progress><small>'+done*10+' / '+count*10+' prints</small></div><i aria-hidden="true">＋</i></summary><div class="issues8">'+sets.slice(start,start+count).map(([title,caption,ink],j)=>
      action("pack:"+(start+j),'<b>'+title+'</b><small>'+caption+'</small><span>'+(opened.has(start+j)?"✓ Collected":"View ↗")+'</span>','style="--issue:'+ink+'" aria-label="View '+name+' '+title+'"')).join("")+'</div></details>';
    }).join("")+'</div><p class="no8" hidden>No series in this view yet.</p></main>';
 }
 function cardName(n){
   const [i,j]=keyOf(n),id=sets[i][4][j];return escape(label(slot(id),id));
 }
 function imageFor(n,r=0){
   const [i,j]=keyOf(n);
   return options.image?.(layers(i,j),r)||"";
 }
 function portrait(n,r=0){
   const path=imageFor(n,r);
   return '<span class="portraitSlot">'+emblem(Math.floor(n/10))+(path?'<img data-print="'+n+'" '+(studio.offline()?'crossorigin="anonymous" ':'')+'draggable="false" loading="lazy" decoding="async" alt="" src="'+escape(path)+'">':'')+'</span>';
 }
 function tile(n,pos,spread=false){
   const [i,j]=keyOf(n),p=printInfo(i,j);
   if(!unlocked(n))return action("pack:"+i,'<span class="ghost">'+emblem(i)+'</span><small>#'+serial(n)+'</small>','class="pocket missing" aria-label="Find card '+serial(n)+' in '+sets[i][0]+'"');
   const print=plate(n,p,cardName(n),portrait(n)).replace('width="800" height="1168"','width="320" height="467"');
   return action("inspect:"+n,'<span class="card mount8" aria-hidden="true">'+print+'</span>'+(stars.has(n)?'<span class="tab8">♥</span>':''),
     'class="pocket sleeve8 '+(p.rank===7||p.rank===10?"gilt ":"")+(selected===pos?"selected ":"")+(j>=7?"glint ":"")+'" data-pos="'+pos+'" style="'+accent(i)+';--tint:'+p.tint+';--tilt:'+((pos%5-2)*2)+'deg" aria-label="Inspect '+cardName(n)+' print '+serial(n)+'"');
 }
 function filtered(){
   return order.filter(n=>(!onlyOwned||unlocked(n))&&(!favOnly||stars.has(n))&&(filter<0||groupOf[Math.floor(n/10)]===filter));
 }
 const capacity=()=>[4,6,9].includes(data.slots)?data.slots:9;
 const wide=matchMedia("(min-width: 860px)");
 const span=()=>capacity()*(wide.matches?2:1);
 
 const bookmark=()=>valid(data.bookmark)?data.bookmark:null;
 function binder(){
   if(cover)return jacket(cover,get("cover"),opened.size*10,bookmark(),action,progress);
   const ids=filtered(),pages=Math.max(1,Math.ceil(ids.length/span()));page=Math.min(pages-1,Math.max(0,page));
   const content=ids.slice(page*span(),(page+1)*span());
   const sheet=(items,side)=>'<div class="leaves '+(turn>0&&side==="right"?"nextPage":turn<0&&side==="left"?"lastPage":"")+'">'+
      (items.length?items.map(n=>tile(n,order.indexOf(n))).join(""):!content.length&&(!wide.matches||side==="left")?'<p class="emptyRoom">No cards here. Change the filter or open a pack.</p>':'')+
      (content.length?'<span class="emptySlip"></span>'.repeat(capacity()-items.length):'')+'</div>';
   return '<main class="room bindPage"><div class="roomTools bookLine">'+action("front","Front cover")+action("backCover","Back cover")+action("owned","Collected",'aria-pressed="'+onlyOwned+'"')+(content.length?action("mark",content.includes(bookmark())?"Remove bookmark":"Bookmark page"):"")+(bookmark()!=null?action("resume","Go to bookmark"):"")+'</div><div class="bindHead"><h1>Binder</h1><small>'+opened.size*10+' / '+total+'</small>'+
    action("stars","♥ "+stars.size,'aria-pressed="'+favOnly+'" aria-label="Favourites"')+action("sort",arrange?"Done":"Arrange",'aria-pressed="'+arrange+'"')+action("custom","Design")+action("slots",capacity()+" pockets")+'</div>'+
    '<div class="binding slots'+capacity()+' cover'+get('cover')+(wide.matches?' facing':'')+(arrange?' sorting':'')+'" style="--sleeve:'+tints[get("sleeve")]+'"><div class="rings"></div>'+
    sheet(content.slice(0,capacity()),wide.matches||turn<0?"left":"right")+(wide.matches?sheet(content.slice(capacity()),"right"):"")+
    '</div><div class="roomTools">'+action("prev","←",'aria-label="Previous page"')+
    '<select aria-label="Binder page" data-book="page">'+Array.from({length:pages},(_,i)=>'<option value="'+i+'" '+(page===i?"selected":"")+'>'+(wide.matches?'Spread ':'Page ')+(i+1)+' / '+pages+'</option>').join("")+'</select>'+
    action("next","→",'aria-label="Next page"')+
    '<select aria-label="Series" data-book="filter"><option value="-1">All series</option>'+groups.map(([name],i)=>'<option value="'+i+'" '+(filter===i?"selected":"")+'>'+name+'</option>').join("")+'</select></div>'+
    '<p>'+(arrange?(selected==null?"Drag or tap a print, then another to swap.":"Select a second print on any page."):"Swipe to turn pages · Select a print to inspect")+'</p></main>';
 }
 function details(){
   const [i,j]=keyOf(inspect),g=groupOf[i],p=printInfo(i,j);
   const ids=layers(i,j),enabled=options.canWear(ids),variant=options.variants?.(ids[0])||[];
   const pano=j>=4&&j<=6;
   const faces=plate(inspect,p,cardName(inspect),portrait(inspect,angle),true);
   return '<main class="room detail" style="'+accent(i)+'"><div class="roomTools">'+action("return","← Back")+action("star",stars.has(inspect)?"♥ Saved":"♡ Favourite",'aria-pressed="'+stars.has(inspect)+'"')+action("expand","Full screen")+action("grade","Grade / Create")+'</div>'+
    '<div class="inspectGrid"><div class="showCard"><div class="rotor">'+faces+reverseFace(i,inspect,true)+'</div></div>'+
    '<div class="specs"><small>'+title(inspect)+' / '+formats[j]+'</small><h1>'+cardName(inspect)+'</h1><p>'+p.title+' · '+p.finish+'</p>'+
    '<div class="ids">'+ids.map(([k,id])=>'<span>'+k+' #'+id+'</span>').join("")+'</div>'+
    '<p class="micro">'+(options.notes?.(ids[0])||'Locker catalogue · '+sets[i][0])+'</p>'+
    (variant.length?'<div class="swatchRow">'+variant.map((v,k)=>action("colour:"+k,"",'style="background:'+v+'" aria-label="Colour '+v+'"')).join("")+'</div>':'')+
    (pano?'<div class="roomTools">'+action("panorama","View panorama")+'</div>':'')+
    '<div class="roomTools">'+action("flip","Flip")+action("zoom",zoom===1?"Zoom +":"Zoom −")+action("angle","Rotate avatar")+'</div>'+
    '<div class="roomTools">'+action("wear","Try on",'class="primary" '+(enabled?"":"disabled"))+action("export","PNG ↓")+'</div>'+
    '<p class="micro" role="status">'+(!enabled?"Layer locked or unavailable for this avatar.":"Drag to spin · Pinch or zoom to inspect")+'</p></div></div></main>';
 }
 function awards(){
   const achievementsNow=achievements();
   const choices={cover:covers,mat:mats,sleeve:skins};
   const needed={cover:[-1,0,4,7],mat:[-1,-1,1,5],sleeve:[-1,2,3,6]};
   const has=k=>k===-1||achievementsNow[k][1]>=achievementsNow[k][2];
   return '<main class="room awards8">'+hero("Personal collection","Awards",achievementsNow.filter((_,i)=>has(i)).length+' of 8 earned · Saved on this device')+
    '<div class="roomTools">'+Object.keys(choices).map(k=>action("theme:"+k,k==="cover"?"Covers":k==="mat"?"Playmats":"Sleeves",'aria-pressed="'+(themeTab===k)+'"')).join("")+'</div>'+
    '<div class="roomTools">'+choices[themeTab].map((name,i)=>action("pick:"+i,name+(has(needed[themeTab][i])?"":" · Locked"),'aria-pressed="'+(get(themeTab)===i)+'" '+(has(needed[themeTab][i])?"":"disabled"))).join("")+'</div>'+
    '<div class="badges medals8">'+achievementsNow.map(([name,n,max,reward,desc],i)=>'<article class="'+(n>=max?"won":"")+'" style="--prize:'+groups[i][3]+'"><div class="medal8" aria-hidden="true">'+emblem(groups[i][6])+'</div><small>'+(n>=max?"✓ Earned":n+" / "+max)+'</small><h2>'+name+'</h2><p>'+desc+'</p><progress max="'+max+'" value="'+n+'"></progress><b>'+reward+'</b></article>').join("")+'</div></main>';
 }
 function desk(set){
   const [name,,, ,ids]=sets[set];
   return '<main class="room workbench" style="'+accent(set)+'"><div class="roomTools">'+action("packPrev","←",'aria-label="Previous pack"')+'<b>'+groups[groupOf[set]][0]+' / '+name+'</b>'+action("packNext","→",'aria-label="Next pack"')+'</div>'+
    '<div class="mat mat'+get("mat")+'">'+(deck?'<div class="spread">'+ids.map((_,j)=>tile(set*10+j,j,true)).join("")+'</div>':'<canvas class="table" aria-label="Drag to rotate the pack"></canvas><div class="deskFallback" hidden>'+emblem(set)+'</div>')+'</div>'+
    '<div class="roomTools">'+action("mat","Playmat")+(deck?action("packView","Pack view")+action("nav:binder","Binder"):action("rotate","Turn over")+action("manual",manual?"Manual pull":"Auto pull",'aria-pressed="'+manual+'"')+action("open",opened.has(set)?"Replay":"Open",'class="primary"'))+
    '</div><div class="roomTools">'+action("contents","View contents")+(opened.has(set)&&!deck?action("spread","Spread cards"):"")+'</div><p>'+ (deck?"Drag a card to the binder tray or tap to inspect.":"Drag to turn the pack · Opening adds all 10 prints to your binder.")+'</p>'+(deck?'<div class="tray">↓ Binder tray · Drop here to pin at the front</div>':'')+daybook(set,opened,stars,action)+'</main>';
 }
 function pane(name,set){
   if(name==="boxes")return boxes.view();
   if(name==="lab")return studio.pane();
   
   if(name==="series")return series();
   if(name==="binder")return binder();
   if(name==="inspect")return details();
   if(name==="awards")return awards();
   if(name==="desk")return desk(set);
   if(name==="panorama"){
     const start=Math.floor(inspect/10)*10+4;
     return '<main class="room">'+hero("Three-print panorama",title(inspect),"Select any panel to inspect it.")+'<div class="panels" style="'+accent(Math.floor(inspect/10))+'">'+[0,1,2].map(n=>action("inspect:"+(start+n),portrait(start+n)+'<small>'+serial(start+n)+'</small>')).join("")+'</div>'+action('return','← Back')+'</main>';
   }
   return "";
 }
 let color=-1,rotator=null;
 function dispose(){cleanup?.();cleanup=null;rotator=null}
 function go(view){turn=0;selected=null;changePage(view)}
 function unseal(where){
   const board=ui.querySelector(".bookCase");
   if(board?.classList.contains("unseal"))return;
   const open=()=>{
     if(board&&!board.isConnected)return;
     if(where==="resume"&&bookmark()!=null){
       filter=-1;favOnly=onlyOwned=false;page=Math.floor(order.indexOf(bookmark())/span());
     }else page=where==="end"?Math.max(0,Math.ceil(filtered().length/span())-1):0;
     cover="";turn=where==="end"?-1:1;render();turn=0;
   };
   if(board&&board.closest('[data-motion=full]')&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
     board.classList.add("unseal");const t=setTimeout(open,560);const before=cleanup;cleanup=()=>{before?.();clearTimeout(t)};
   }else open();
 }
 function flipPage(step){
   if(cover){
     if((cover==="front")!==(step>0)){cover=step>0?"front":"back";render();return}
     return unseal(cover==="front"?"read":"end");
   }
   if(page+step<0||(page+step)*span()>=filtered().length){
     cover=step<0?"front":"back";render();return;
   }
   page+=step;turn=step;render();turn=0;
 }
 function swap(a,b){
   if(a===b){selected=null;render();return}
   if(!valid(a)||!valid(b)||!unlocked(order[a])||!unlocked(order[b]))return;
   [order[a],order[b]]=[order[b],order[a]];selected=null;save();render();
   for(const pos of [a,b])ui.querySelector('[data-pos="'+pos+'"]')?.classList.add("slidingIn");
 }
 function inspectCard(n,from){
   if(!valid(n)||!unlocked(n))return;
   if(from!=="inspect"&&from!=="panorama")origin=from;
   inspect=n;yaw=angle=0;zoom=1;color=-1;viewed.add(n);save();go("inspect");
 }
 function refreshPhoto(){
    const img=ui.querySelector(".specimen img");
    const ids=layers(...keyOf(inspect));
    if(img){
      img.parentElement.classList.remove("loaded");img.hidden=false;
      img.src=options.image(ids,angle,color);
    }
 }
 function spin(){
   const rotor=ui.querySelector(".rotor");
   if(!rotor)return;
   rotor.style.transform="scale("+zoom+") rotateY("+yaw+"deg) rotateX("+(-4*Math.sin(yaw/32))+"deg)";
   rotor.style.setProperty("--shine",(50+46*Math.sin(.03*yaw))+"%");
 }
 function mount(name,set){
   const root=ui.querySelector(".room");
   if(root)root.dataset.finish=document.documentElement.dataset.finish||"original";
   if(name==="binder"){
     const binding=root?.querySelector(".binding");
     if(binding)binding.onpointermove=e=>{
       const r=binding.getBoundingClientRect();
       binding.style.setProperty("--sheen",((e.clientX-r.left)/r.width*86+7)+"%");
     };
     const resize=()=>{page=wide.matches?Math.floor(page/2):page*2;render()};
     wide.addEventListener("change",resize);
     cleanup=()=>wide.removeEventListener("change",resize);
   }

   if(!root)return;
   if(name==="series"){
     const controls=root.querySelectorAll("[data-scope]"), volumes=[...root.querySelectorAll(".vol8")];
     for(const btn of controls)btn.onclick=()=>{
       controls.forEach(b=>b.setAttribute("aria-pressed",String(b===btn)));
       volumes.forEach(v=>v.hidden=btn.dataset.scope!=="all"&&v.dataset.state!==btn.dataset.scope);
       root.querySelector(".no8").hidden=volumes.some(v=>!v.hidden);
     };
   }
   if(name==="lab"){studio.mount();return}
   if(!persist)root.insertAdjacentHTML("afterbegin",'<p role="alert">Storage unavailable. Changes last for this session.</p>');
   if(name==="desk"&&!deck){
     rotator=mountDesk(root.querySelector("canvas"),stockFor(set),sets[set]);cleanup=()=>rotator?.dispose();return;
   }
   if(name==="inspect"){
     const stage=root.querySelector(".showCard"),points=new Map();
     let distance=0;
     stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);points.set(e.pointerId,[e.clientX,e.clientY]);distance=0};
     stage.onpointermove=e=>{
       const prev=points.get(e.pointerId);
       if(!prev)return;
       points.set(e.pointerId,[e.clientX,e.clientY]);
       if(points.size===2){
         const [a,b]=[...points.values()],len=Math.hypot(a[0]-b[0],a[1]-b[1]);
         if(distance)zoom=Math.max(.8,Math.min(2.3,zoom*len/distance));
         distance=len;
       }else yaw+=(e.clientX-prev[0])*.85;
       spin();
     };
     stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>points.delete(e.pointerId);
     stage.ondblclick=()=>{zoom=zoom===1?1.55:1;spin()};
     spin();return;
   }
   if(name!=="binder"&&!(name==="desk"&&deck))return;
   const surface=root.querySelector(".binding,.spread,.bookCase");
   if(!surface)return;
   root.querySelectorAll("select").forEach(el=>el.onchange=()=>{
     if(el.dataset.book==="page"){turn=+el.value>page?1:-1;page=+el.value}
     else{filter=+el.value;page=0}
     render();turn=0;
   });
   let start,drag;
   surface.onpointerdown=e=>{
     if(!e.isPrimary)return;
     const el=e.target.closest("[data-pos]");
     start={x:e.clientX,y:e.clientY,el};
     if(el&&(arrange||name==="desk"))el.setPointerCapture(e.pointerId);
   };
   surface.onpointermove=e=>{
     if(!start||!start.el||(!arrange&&name==="binder"))return;
     const dx=e.clientX-start.x,dy=e.clientY-start.y;
     if(!drag&&Math.hypot(dx,dy)<7)return;
     drag=start.el;drag.style.zIndex="10";drag.style.transform="translate("+dx+"px,"+dy+"px) scale(1.07)";
   };
   surface.onpointercancel=()=>{if(drag){drag.style.transform="";drag.style.zIndex=""}start=drag=null};
   surface.onpointerup=e=>{
     if(!start)return;
     const dx=e.clientX-start.x,dy=e.clientY-start.y;
     const moved=drag;surface.onpointercancel();
     if(moved){
       hideClick=true;setTimeout(()=>hideClick=false,200);
       const target=ui.elementFromPoint(e.clientX,e.clientY);
       if(name==="binder"){
         const dest=target?.closest("[data-pos]");
         if(dest)swap(+moved.dataset.pos,+dest.dataset.pos);
       }else if(target?.closest(".tray")){
         const n=+moved.dataset.room.split(":")[1];
         order.splice(order.indexOf(n),1);order.unshift(n);save();cover="";page=0;filter=-1;favOnly=false;go("binder");
       }
     }else if((cover||!arrange)&&name==="binder"&&Math.abs(dx)>52&&Math.abs(dx)>Math.abs(dy)){
       hideClick=true;setTimeout(()=>hideClick=false,180);flipPage(dx<0?1:-1);
     }
   };
   surface.style.touchAction=arrange||name==="desk"?"none":"pan-y";
 }
 function handle(b){
   if(studio.handle(b))return true;
   if(!b.dataset.room)return false;
   const {page:name,set}=readState();
   const [act,arg]=b.dataset.room.split(":"),v=Number(arg);
   if(hideClick){hideClick=false;return true}
   if(act==="benchPack")deck=false;
   if(boxes.handle(act,v))return true;
   if(["read","end","resume"].includes(act)){unseal(act);return true}
   if(["turnCover","front","backCover"].includes(act)){
     cover=act==="front"||act==="turnCover"&&cover==="back"?"front":"back";render();return true;
   }
   if(act==="owned"){onlyOwned=!onlyOwned;page=0;selected=null;render();return true}
   if(act==="mark"){
     const ids=filtered().slice(page*span(),(page+1)*span());
     if(ids.includes(bookmark()))delete data.bookmark;else data.bookmark=ids[0];
     save(false);render();return true;
   }
   if(act==="slots"){const first=page*span();data.slots=capacity()===9?4:capacity()===4?6:9;page=Math.floor(first/span());save();render()}
   if(act==="grade")studio.begin(inspect);
   if(act==="nav"){if(arg==="desk")deck=false;go(arg)}
   if(act==="pack")changePage("shelf",v);
   if(act==="packPrev"||act==="packNext"){deck=false;changePage("desk",(set+(act==="packPrev"?-1:1)+sets.length)%sets.length)}
   if(act==="contents")go("contents");
   if(act==="open")openPack(manual);
   if(act==="rotate")rotator?.flip();
   if(act==="manual"){manual=!manual;b.textContent=manual?"Manual pull":"Auto pull";b.setAttribute("aria-pressed",String(manual))}
   if(act==="spread"||act==="packView"){deck=act==="spread";render()}
   if(act==="mat"||act==="custom"){themeTab=act==="mat"?"mat":"cover";go("awards")}
   if(act==="theme"){themeTab=arg;render()}
   if(act==="pick"){data[themeTab]=v;save();go(themeTab==="mat"?"desk":"binder")}
   if(act==="inspect"){
     if(name==="binder"&&arrange){
       if(selected==null){selected=+b.dataset.pos;render()}
       else swap(selected,+b.dataset.pos);
     }else inspectCard(v,name);
   }
   if(act==="next"||act==="prev")flipPage(act==="next"?1:-1);
   if(act==="sort"){arrange=!arrange;selected=null;render()}
   if(act==="stars"){favOnly=!favOnly;page=0;filter=-1;selected=null;render()}
   if(act==="return")go(name==="panorama"?"inspect":origin);
   if(act==="star"){if(stars.has(inspect))stars.delete(inspect);else stars.add(inspect);save();b.setAttribute("aria-pressed",String(stars.has(inspect)));b.textContent=stars.has(inspect)?"♥ Saved":"♡ Favourite"}
   if(act==="flip"){yaw=Math.round(yaw/180)*180+180;spin()}
   if(act==="zoom"){zoom=zoom===1?1.5:1;spin();b.textContent=zoom===1?"Zoom +":"Zoom −"}
   if(act==="expand"){const full=ui.querySelector(".detail").classList.toggle("expanded");b.textContent=full?"Exit full screen":"Full screen";ui.querySelector(".showCard").scrollIntoView({block:"nearest"})}
   if(act==="angle"){angle=(angle+1)%8;refreshPhoto()}
   if(act==="colour"){
     color=v;refreshPhoto();
     for(const chip of ui.querySelectorAll(".swatchRow button"))chip.setAttribute("aria-pressed",String(chip===b));
     const ids=layers(...keyOf(inspect));
     const chosen=options.variantId?.(ids[0],v);
     if(chosen!=null)ui.querySelector(".ids span").textContent=ids[0][0]+" #"+chosen;
     const wearButton=ui.querySelector('[data-room="wear"]');
     if(wearButton)wearButton.disabled=!options.canWear(ids,color);
   }
   if(act==="panorama")go("panorama");
   if(act==="wear"){const ids=layers(...keyOf(inspect));if(options.canWear(ids)){close(true);wear(ids,color)}}
   if(act==="export"){
     const status=ui.querySelector('.detail [role="status"]');
     const [i,j]=keyOf(inspect);
     b.disabled=true;status.textContent="Preparing PNG…";
     options.exportPrint(layers(i,j),angle,color,sets[i],serial(inspect),printInfo(i,j).title,formats[j])
       .then(()=>status.textContent="PNG ready").catch(()=>status.textContent="Avatar render unavailable. Try another angle.")
       .finally(()=>b.disabled=false);
   }
   return true;
 }
 function afterPull(i){
   deck=true;changePage("desk",i);
 }
 return {studio,nav,pane,mount,handle,dispose,inspectCard,afterPull,flipPage,css:roomCSS+folioCSS+museumCSS+atelierCSS,portrait};
}
