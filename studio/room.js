import {lift,settle,move,leafTurn} from "./motor";
import {atelierCSS} from "./atelier";
import {museumCSS} from "./museum";
import {reverseFace,jacket,folioCSS} from "./folio";
import {plate,expose} from "./lustre";
import { lab } from "./lab";
import { sets, groups, groupOf, slot, layers, serial, formats, emblem } from "./series";
import { roomCSS } from "./room-design";

const total=sets.length*10;
const defaultOrder=Array.from({length:total},(_,i)=>i);
const escape=s=>String(s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const title=n=>groups[groupOf[Math.floor(n/10)]][0];
const accent=i=>"--acid:"+sets[i][2]+";--deep:"+sets[i][3];
const action=(what,caption,extra="")=>'<button data-room="'+what+'" '+extra+'>'+caption+'</button>';
const valid=n=>Number.isInteger(n)&&n>=0&&n<total;
const keyOf=n=>[Math.floor(n/10),n%10];
const covers=["Graphite","Lagoon","Bordeaux","Champagne"];
const skins=["Classic","Ice","Sunset","Aurora"];
const tints=["#c7f565","#72ddff","#ff948e","#ebbaff"];
const navNames={shelf:"Packs",series:"Series",binder:"Binder",awards:"Awards",lab:"Grading"};

export function collectionRoom({catalog,fx,ui,storageKey,opened,label,printInfo,options,changePage,wear,close,render,readState}){
 const key=storageKey+".room";
 let data={},persist=true,lastRoom,unreadable=false;
 try{lastRoom=localStorage.getItem(key);data=JSON.parse(lastRoom||"{}");if(!data||typeof data!=="object"||Array.isArray(data))throw Error()}catch{data={};unreadable=true;persist=false}
 const list=k=>Array.isArray(data[k])?data[k].filter(valid):[];
 let order=list("order");
 if(typeof data!=="object"||Array.isArray(data))data={};
 if(order.length!==total||new Set(order).size!==total)order=defaultOrder.slice();
 const stars=new Set(list("stars")),viewed=new Set(list("viewed"));
 const unlocked=n=>opened.has(Math.floor(n/10));
 let cover="front",onlyOwned=false;
 let page=0,selected=null,arrange=false,favOnly=false,filter=-1,inspect=0,origin="shelf",yaw=0,zoom=1,angle=0;
 let turning=false,queued=0,turn=0,cleanup,hideClick=false,themeTab="cover";
 const owned=()=>defaultOrder.filter(unlocked);
 const get=(k)=>Number.isInteger(data[k])&&data[k]>=0&&data[k]<=3?data[k]:0;
 const studio=lab({merge(other,empty){
    if(empty)order=other.order.slice();
    other.viewed.forEach(n=>viewed.add(n));
   },ui,data,opened,stars,owned,options,storageKey,cardName,portrait,go,save,printInfo,changePage,inspectCard,close,fx,catalog,label});
 function save(sync=true){
   try{
     if(unreadable)return false;
     if(localStorage.getItem(key)!==lastRoom){
       persist=false;
       const main=ui.querySelector(".room");
       if(main&&!main.querySelector(".conflict"))main.insertAdjacentHTML("afterbegin",'<p class="conflict" role="alert">Binder changed in another window. Reopen the card room before editing.</p>');
       return false;
     }
     delete data.mat;
     const json=JSON.stringify({...data,order,stars:[...stars],viewed:[...viewed]});
     localStorage.setItem(key,json);lastRoom=json;try{studio.snapshot()}catch{const out=ui.querySelector(".lab output");if(out)out.textContent="Binder saved. Offline preview storage is full."}if(sync)studio.queue();return true}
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
    ["Curator",stars.size,3,"Curator medal","Favourite three cards"],
    ["Triptych",Math.max(0,...[...opened].map(i=>[4,5,6].filter(j=>viewed.has(i*10+j)).length)),3,"Ice sleeves","Inspect a complete panorama"],
    ["Stylist",styled?1:0,1,"Sunset sleeves","Wear a hat and glasses from one series together"],
    ["Archivist",distinct.size,100,"Bordeaux cover","Catalogue 100 different items"],
    ["Headliner",[...hats].filter(id=>distinct.has(id)).length,hats.size,"Headliner medal","Collect all hat IDs"],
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
   '<div class="index8">'+(next<0?'All series complete':action("pack:"+next,"Continue with "+sets[next][0]+" →","class=primary"))+
   '<button data-scope="all" aria-pressed="true">All</button><button data-scope="active">In progress</button><button data-scope="new">Unopened</button><button data-scope="done">Complete</button></div>'+
   '<div class="shelves8">'+groups.map(([name,code,count,a,b,tag,start],g)=>{
     const done=progress(g),state=done===count?"done":done?"active":"new";
     return '<details class="vol8" data-state="'+state+'" style="--acid:'+a+';--deep:'+b+'"><summary><div class="jewel8"><strong aria-hidden="true">'+String(g+1).padStart(2,"0")+'</strong><b>'+code+'</b></div><div><small>VOL. '+String(g+1).padStart(2,"0")+'　 /　'+count+' PACKS</small><h2>'+name+'</h2><p>'+tag+'</p><progress max="'+count+'" value="'+done+'"></progress><small>'+done*10+' / '+count*10+' prints</small></div><i aria-hidden="true">+</i></summary><div class="issues8">'+sets.slice(start,start+count).map(([title,caption,ink],j)=>
      action("pack:"+(start+j),'<b>'+title+'</b><small>'+caption+'</small><span>'+(opened.has(start+j)?"✓ Collected":"View →")+'</span>','style="--issue:'+ink+'" aria-label="View '+name+' '+title+'"')).join("")+'</div></details>';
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
 function tile(n,pos){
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
 function awardMark(i){
   const marks=[
    "M5 6h14v14H5zM8 3h13v14M8 10h8M8 14h5",
    "M12 21 3 12C-2 5 7 0 12 7C17 0 26 5 21 12Z",
    "M2 6h5v12H2zM9 3h6v18H9zM17 6h5v12h-5z",
    "M9 3q3 6 6 0l7 4-3 5-2-1v10H7V11l-2 1-3-5z",
    "M3 4h18v5H3zM5 9v12h14V9M10 13h4",
    "M3 14Q4 4 12 4t9 10H3l7 5h11l-4-5M12 4v10",
    "M7 4h10v6q0 6-5 6t-5-6zM7 6H3q0 7 5 7M17 6h4q0 7-5 7M12 16v4M8 21h8",
    "M3 7l5 5 4-8 4 8 5-5-2 11H5zM6 21h12"
   ];
   return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.65"><path d="'+marks[i]+'"/></svg>';
 }
 function awards(){
   const achievementsNow=achievements();
   const choices={cover:covers,sleeve:skins};
   const needed={cover:[-1,0,4,7],sleeve:[-1,2,3,6]};
   const has=k=>k===-1||achievementsNow[k][1]>=achievementsNow[k][2];
   return '<main class="room awards8">'+hero("Personal collection","Awards",achievementsNow.filter((_,i)=>has(i)).length+' of 8 earned · Saved on this device')+
    '<div class="roomTools">'+Object.keys(choices).map(k=>action("theme:"+k,k==="cover"?"Covers":"Sleeves",'aria-pressed="'+(themeTab===k)+'"')).join("")+'</div>'+
    '<div class="roomTools">'+choices[themeTab].map((name,i)=>action("pick:"+i,name+(has(needed[themeTab][i])?"":" · Locked"),'aria-pressed="'+(get(themeTab)===i)+'" '+(has(needed[themeTab][i])?"":"disabled"))).join("")+'</div>'+
    '<div class="badges medals8">'+achievementsNow.map(([name,n,max,reward,desc],i)=>'<article class="'+(n>=max?"won":"")+'" style="--prize:'+groups[i][3]+'"><div class="medal8" aria-hidden="true">'+awardMark(i)+'</div><small>'+(n>=max?"✓ Earned":n+" / "+max)+'</small><h2>'+name+'</h2><p>'+desc+'</p><progress max="'+max+'" value="'+n+'"></progress><b>'+reward+'</b></article>').join("")+'</div></main>';
 }
 function pane(name,set){
   if(name==="lab")return studio.pane();
   
   if(name==="series")return series();
   if(name==="binder")return binder();
   if(name==="inspect")return details();
   if(name==="awards")return awards();
   if(name==="panorama"){
     const start=Math.floor(inspect/10)*10+4;
     return '<main class="room">'+hero("Three-print panorama",title(inspect),"Select any panel to inspect it.")+'<div class="panels" style="'+accent(Math.floor(inspect/10))+'">'+[0,1,2].map(n=>action("inspect:"+(start+n),portrait(start+n)+'<small>'+serial(start+n)+'</small>')).join("")+'</div>'+action('return','← Back')+'</main>';
   }
   return "";
 }
 let color=-1;
 function dispose(){turning=false;queued=0;cleanup?.();cleanup=null}
 function go(view){turn=0;selected=null;changePage(view)}
 function unseal(where){
   const jacket=ui.querySelector(".bookCase");
   const rect=jacket?.getBoundingClientRect();
   const back=where==="end";
   if(where==="resume"&&bookmark()!=null){
     filter=-1;favOnly=onlyOwned=false;page=Math.floor(order.indexOf(bookmark())/span());
   }else page=back?Math.max(0,Math.ceil(filtered().length/span())-1):0;
   cover="";turn=0;render();
   const book=ui.querySelector(".binding");
   if(!jacket||!book||!book.animate)return;
   if(matchMedia("(prefers-reduced-motion:reduce)").matches){
     book.animate([{opacity:.25},{opacity:1}],{duration:210});return;
   }
   const sheet=book.querySelector(back?".leaves":".leaves:last-child");
   const board=jacket.querySelector(".board");
   if(!sheet||!board||!rect.width)return;
   const target=sheet.getBoundingClientRect(),sign=back?1:-1;
   if(!target.width||!target.height)return;
   // Keep the moving cover outside the reflowing grid and its perspective.
   const overlay=document.createElement("div");
   overlay.className="binderOpening";
   overlay.style.cssText="position:fixed;inset:0;display:block;width:100%;height:100%;max-width:none;z-index:100;padding:0;margin:0;pointer-events:none;overflow:hidden;background:none";
   overlay.inert=true;
   ui.append(overlay);overlay.append(jacket);
   Object.assign(jacket.style,{position:"absolute",left:rect.left+"px",top:rect.top+"px",width:rect.width+"px",height:rect.height+"px",margin:"0",transformOrigin:"0 0",animation:"none",transform:"none",pointerEvents:"none",perspective:"1600px",filter:"none"});
   const origin=back?"right center":"left center";
   Object.assign(board.style,{animation:"none",transformOrigin:origin,backfaceVisibility:"hidden",boxShadow:"0 10px 25px #0008,0 3px 0 #999"});
   const lining=document.createElement("div");
   lining.style.cssText="position:absolute;inset:0;backface-visibility:hidden;border:1px solid #ffffff44;border-radius:5%;background:linear-gradient(120deg,#ffffff1c,transparent 52%),repeating-linear-gradient(45deg,#fff1 0 1px,transparent 1px 4px),var(--leather);box-shadow:inset 0 0 0 10px #1117,inset 0 0 0 12px #eee3";
   lining.style.transformOrigin=origin;
   jacket.append(lining);
   const duration=1560;
   const motion=(el,frames)=>el?.animate(frames,{duration,fill:"both",easing:"linear"});
   const frame=(r,t)=>"translate3d("+(r.left-t.left)+"px,"+(r.top-t.top)+"px,0) scale("+(r.width/t.width)+","+(r.height/t.height)+")";
   const ease="cubic-bezier(.42,0,.16,1)";
   motion(jacket,[{transform:"none",easing:ease},{transform:frame(target,rect),offset:.82},{transform:frame(target,rect)}]);
   motion(jacket.querySelector(".zip"),[{opacity:1},{opacity:0,offset:.24},{opacity:0}]);
   const spread=book.getBoundingClientRect();
   book.style.transformOrigin=(target.left-spread.left)+"px "+(target.top-spread.top)+"px";
   const pageMotion=motion(book,[{opacity:0,transform:frame(rect,target),easing:ease},{opacity:1,offset:.3},{opacity:1,transform:"none",offset:.82},{opacity:1,transform:"none"}]);
   const hinge=inside=>[0,6,39,91,154,179.8].map((deg,i)=>({
     offset:[0,.21,.42,.61,.82,1][i],
     transform:"rotateY("+(sign*deg+(inside?180:0))+"deg)"+(inside?" translateX("+(back?"100%":"-100%")+")":""),
     filter:"brightness("+[1,1.12,.94,.68,.95,.86][i]+")",
     opacity:inside?[1,1,1,1,.92,0][i]:1,
     easing:["ease-in","ease-in","linear","ease-out","ease-out","linear"][i]
   }));
   motion(lining,hinge(true));
   const swing=motion(board,hinge(false));
   turning=true;
   swing.finished.catch(()=>{}).then(()=>{
     overlay.remove();pageMotion.cancel();book.style.transformOrigin="";
     if(!book.isConnected)return;
     turning=false;const pending=queued;queued=0;if(pending)flipPage(pending);
   });
 }
 function flipPage(step,progress=0){
   if(turning){queued=step;return}
   if(cover){
     if((cover==="front")!==(step>0)){cover=step>0?"front":"back";render();return}
     return unseal(cover==="front"?"read":"end");
   }
   if(page+step<0||(page+step)*span()>=filtered().length){
     cover=step<0?"front":"back";render();return;
   }
   const book=ui.querySelector(".binding");
   if(!book){page+=step;render();return}
   const root=book.closest(".bindPage");
   const old=lift(book,step,progress);
   page+=step;
   const template=document.createElement("template");
   template.innerHTML=binder();
   const next=template.content;
   const sheets=next.querySelector(".binding");
   expose(sheets);
   book.replaceChildren(...sheets.children);
   root.querySelector('[data-book="page"]').value=String(page);
   const mark=root.querySelector('[data-room="mark"]');
   if(mark)mark.textContent=next.querySelector('[data-room="mark"]').textContent;
   turning=true;
   book.setAttribute("aria-busy","true");
   leafTurn(root,step,old,progress).finally(()=>{
     if(!book.isConnected)return;
     book.removeAttribute("aria-busy");
     turning=false;
     const pending=queued;queued=0;
     if(pending)flipPage(pending);
   });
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
     if(binding&&turn)leafTurn(root,turn,null);
     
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
   if(!persist)root.insertAdjacentHTML("afterbegin",'<p role="alert">Storage unavailable. Changes last for this session.</p>');
   if(name==="lab"){studio.mount();return}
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
   if(name!=="binder")return;
   const surface=root.querySelector(".binding,.bookCase");
   if(!surface)return;
   root.querySelectorAll("select").forEach(el=>el.onchange=()=>{
     if(el.dataset.book==="page"){turn=+el.value>page?1:-1;page=+el.value}
     else{filter=+el.value;page=0}
     render();turn=0;
   });
   let start,drag;
   surface.onpointerdown=e=>{
     if(!e.isPrimary)return;
     if(turning||e.button!==0)return;
     const el=e.target.closest("[data-pos]");
     start={x:e.clientX,y:e.clientY,el};
     if(el&&arrange)el.setPointerCapture(e.pointerId);
   };
   surface.onpointermove=e=>{
     if(!start)return;
     if(!arrange&&!cover){
       const dx=e.clientX-start.x,dy=e.clientY-start.y,step=dx<0?1:-1;
       if(!start.leaf&&(Math.abs(dx)<8||Math.abs(dx)<Math.abs(dy)))return;
       if(start.step!==step)settle(start.leaf);
       if(!surface.hasPointerCapture(e.pointerId))surface.setPointerCapture(e.pointerId);
       start.step=step;
       start.progress=Math.min(.95,Math.abs(dx)/surface.clientWidth*(wide.matches?2:1.15));
       start.leaf=lift(surface,step,start.progress);
       return;
     }
     if(!start.el||!arrange)return;
     const dx=e.clientX-start.x,dy=e.clientY-start.y;
     if(!drag&&Math.hypot(dx,dy)<7)return;
     drag=start.el;drag.style.zIndex="10";drag.style.transform="translate("+dx+"px,"+dy+"px) scale(1.07)";
   };
   surface.onpointercancel=()=>{settle(start?.leaf);if(drag){drag.style.transform="";drag.style.zIndex=""}start=drag=null};
   surface.onlostpointercapture=()=>{if(start)surface.onpointercancel()};
   surface.ondragstart=e=>e.preventDefault();
   surface.onpointerup=e=>{
     if(!start)return;
     const dx=e.clientX-start.x,dy=e.clientY-start.y;
     const moved=drag,progress=start.progress||0;
     const swipe=(cover||!arrange)&&Math.abs(dx)>52&&Math.abs(dx)>Math.abs(dy);
     if(swipe)start.leaf=null;
     surface.onpointercancel();
     if(moved){
       hideClick=true;setTimeout(()=>hideClick=false,200);
       const target=ui.elementFromPoint(e.clientX,e.clientY);
       if(name==="binder"){
         const dest=target?.closest("[data-pos]");
         if(dest)swap(+moved.dataset.pos,+dest.dataset.pos);
       }
     }else if(swipe){
       hideClick=true;setTimeout(()=>hideClick=false,180);flipPage(dx<0?1:-1,progress);
     }
   };
   surface.style.touchAction=arrange?"none":"pan-y";
 }
 function handle(b){
   if(studio.handle(b))return true;
   if(!b.dataset.room)return false;
   const {page:name,set}=readState();
   const [act,arg]=b.dataset.room.split(":"),v=Number(arg);
   if(hideClick&&b.closest(".binding,.bookCase")){hideClick=false;return true}
   if(["read","end","resume"].includes(act)){unseal(act);return true}
   if(["turnCover","front","backCover"].includes(act)){
     cover=act==="front"||act==="turnCover"&&cover==="back"?"front":"back";render();return true;
   }
   if(act==="owned"){onlyOwned=!onlyOwned;page=0;selected=null;render();return true}
   if(act==="mark"){
     const ids=filtered().slice(page*span(),(page+1)*span());
     if(ids.includes(bookmark()))delete data.bookmark;else data.bookmark=ids[0];
     save();render();return true;
   }
   if(act==="slots"){const first=page*span();data.slots=capacity()===9?4:capacity()===4?6:9;page=Math.floor(first/span());save();render()}
   if(act==="grade")studio.begin(inspect);
   if(act==="nav"){go(arg)}
   if(act==="pack")changePage("shelf",v);
   if(act==="custom"){themeTab="cover";go("awards")}
   if(act==="theme"){themeTab=arg;render()}
   if(act==="pick"){data[themeTab]=v;save();go("binder")}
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
 return {studio,nav,pane,mount,handle,dispose,inspectCard,flipPage,css:roomCSS+folioCSS+museumCSS+atelierCSS,portrait};
}
