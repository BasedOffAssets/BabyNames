(() => {
  const profileKey=document.querySelector(".vaultHead")?.dataset.displayProfile;
  if(profileKey){
    try{
      const mode=sessionStorage.getItem("locker.motion34."+profileKey);
      if(mode==="lite")document.documentElement.dataset.lite="true";
      else document.documentElement.dataset.effects="true";
    }catch{}
  }
  const all = selector => Array.from(document.querySelectorAll(selector));
  for(const image of all(".rosterFace img")){
    const reveal=()=>image.classList.toggle("loaded",image.naturalWidth>0);
    image.addEventListener("load",reveal);
    if(image.complete)reveal();
  }
  const erased=document.querySelector("[data-erased]")?.dataset.erased;
  if(erased && /^[a-f0-9]{32}$/.test(erased)){
    try {
      for(const store of [localStorage,sessionStorage])
        for(const k of Object.keys(store))if(k.includes(erased))store.removeItem(k);
      if(indexedDB.databases)indexedDB.databases().then(dbs=>{
        for(const db of dbs)if(db.name?.startsWith("locker-poses-"+erased+"."))indexedDB.deleteDatabase(db.name);
      }).catch(()=>{});
    } catch {}
  }
  // Offline prints are private to the signed-in browsing period.
  if (erased || document.querySelector('form[action^="/signin"],form[action^="/join/"],form[action="/recover"]')) {
    try {
      localStorage.removeItem("locker.reader");
      localStorage.removeItem("locker.offline.owner");
      for(const key of Object.keys(localStorage))
        if(key.startsWith("locker.offline.thumb.")||key.startsWith("locker.reader."))localStorage.removeItem(key);
      new BroadcastChannel("locker-privacy").postMessage("signed-out");
    } catch {}
  }
  for (const input of all('input[type="password"]')) {
    const wrap=document.createElement("div");
    wrap.className="secretWrap";
    input.before(wrap);
    wrap.append(input);
    const toggle=document.createElement("button");
    toggle.type="button";
    toggle.className="revealSecret";
    toggle.textContent="Show";
    toggle.setAttribute("aria-pressed","false");
    toggle.onclick=()=>{
      const visible=input.type==="password";
      input.type=visible?"text":"password";
      toggle.textContent=visible?"Hide":"Show";
      toggle.setAttribute("aria-pressed",String(visible));
      input.focus();
    };
    wrap.append(toggle);
    if (input.autocomplete==="new-password" && input.name!=="repeat") {
      const output=document.createElement("small");
      output.className="strength";
      output.setAttribute("aria-live","polite");
      const location=wrap.closest(".field")||wrap;
      location.after(output);
      input.addEventListener("input",()=>{
        const value=input.value.trim();
        const weak=new Set(value.toLowerCase()).size<6 || /^(password|qwerty|12345|letmein)/i.test(value);
        output.textContent=!value?"":value.length<15?(15-value.length)+" more characters needed":
          weak?"Easy to guess · try unrelated words":value.length>=20?"Strong length · keep it unique":"Good length · a longer phrase is stronger";
        output.dataset.good=String(value.length>=15&&!weak);
      });
    }
  }
  for (const counter of all("[data-until]")) {
    const deadline=Number(counter.dataset.until);
    function tick(){
      const left=Math.max(0,Math.ceil((deadline-Date.now())/1000));
      counter.textContent=left?"Time left · "+Math.floor(left/60)+":"+String(left%60).padStart(2,"0"):"Expired · start again";
      if(left)setTimeout(tick,1000);
    }
    tick();
  }
  const first=all('.joinForm input:not([type=hidden]):not([type=checkbox])').find(n=>!n.value);
  if(first && !matchMedia("(pointer: coarse)").matches) first.focus({preventScroll:true});
  for(const input of all('input[name="repeat"]')){
    const original=input.form.querySelector('[autocomplete="new-password"]');
    if(!original)continue;
    const compare=()=>input.setCustomValidity(input.value && input.value!==original.value?"Passwords do not match.":"");
    input.addEventListener("input",compare);
    original.addEventListener("input",compare);
  }
  window.addEventListener("pageshow",event=>{if(event.persisted&&!document.querySelector('form[action^="/signin"].joinForm'))location.reload()});
})();

document.querySelector("[data-copy-codes]")?.addEventListener("click",async event=>{
  const button=event.currentTarget, list=document.getElementById("newCodes");
  try {
    await navigator.clipboard.writeText(list.textContent);
    button.textContent="Copied";
  } catch {
    window.getSelection().selectAllChildren(list);
    button.textContent="Selected · copy manually";
  }
});


(()=>{
 const search=document.getElementById("search28"),filter=document.getElementById("filter28");
 if(!search||!filter)return;
 const profiles=[...document.querySelectorAll(".person28")];
 function match(){
   let count=0;
   for(const row of profiles){
     row.hidden=!(row.dataset.name.toLowerCase().includes(search.value.trim().replace(/^@/,"").toLowerCase())&&
       (filter.value==="all"||row.dataset.state.split(" ").includes(filter.value)));
     if(!row.hidden)count++;
   }
   document.getElementById("count28").textContent=count+" of "+profiles.length+" profiles";
 }
 search.oninput=filter.onchange=match;
 match();
 function jump(){
   const row=profiles.find(p=>"#"+p.id===location.hash);
   if(!row)return;
   search.value="";filter.value="all";match();row.open=true;
   row.scrollIntoView({block:"start"});
 }
 window.addEventListener("hashchange",jump);
 jump();
 const hints={
   warn:"Shown when the member opens Studio for the next seven days.",
   clear:"Remove the current warning from Studio.",
   chat:"Stop messages and friend requests. Existing messages keep their normal expiry.",
   editing:"Allow previews but prevent saving changes to Bitmoji.",
   signout:"End every current session. The member can sign back in.",
   suspend:"End all sessions and prevent sign-in. The member can request a review.",
   restore:"Allow sign-in again. Separate restrictions remain in effect.",
   unmute:"Remove the chat restriction only.",enable:"Remove the avatar save restriction only."
 };
 for(const form of document.querySelectorAll(".action28")){
   const action=form.elements.operation;
   function update(){
     form.querySelector(".duration28").hidden=!["suspend","editing","chat"].includes(action.value);
     form.querySelector(".explain28").textContent=hints[action.value]||"Choose an action to review its effect.";
     form.elements.confirm.checked=false;
   }
   action.onchange=update;
   form.elements.duration.onchange=()=>form.elements.confirm.checked=false;
   form.elements.reason.oninput=()=>form.elements.confirm.checked=false;
   update();
 }
})();

for(const button of document.querySelectorAll("[data-key-login],[data-key-add]")){
 const form=button.form, add=button.hasAttribute("data-key-add");
 const note=button.nextElementSibling;
 if(!window.PublicKeyCredential?.parseCreationOptionsFromJSON||!PublicKeyCredential.prototype.toJSON){
   button.hidden=true;
   if(add)note.textContent="Passkey setup needs a newer browser with WebAuthn support.";
   continue;
 }
 button.onclick=async()=>{
   if(add&&!form.reportValidity())return;
   button.disabled=true;
   try{
     note.textContent="Waiting for device verification…";
     const body=add?new URLSearchParams(new FormData(form)):new URLSearchParams();
     const res=await fetch(add?"/security/passkey-start":"/passkey/options",{method:"POST",body,redirect:"error"});
     if(!res.ok)throw Error();
     const {ticket,options}=await res.json();
     const result=add?await navigator.credentials.create({publicKey:PublicKeyCredential.parseCreationOptionsFromJSON(options)}):
       await navigator.credentials.get({publicKey:PublicKeyCredential.parseRequestOptionsFromJSON(options)});
     const post=document.createElement("form");
     post.action=add?"/passkey/finish":"/passkey/login?next="+encodeURIComponent(new URL(form.action).searchParams.get("next")||"studio");post.method="post";
     const fields={credential:JSON.stringify(result.toJSON()),ticket};
     if(add)fields._csrf=body.get("_csrf");
     for(const [name,value] of Object.entries(fields)){
       const input=document.createElement("input");input.type="hidden";input.name=name;input.value=value;post.append(input);
     }
     document.body.append(post);post.submit();
   }catch{note.textContent=add?"Setup cancelled or details invalid. Check your password and use a fresh verification code.":"Passkey unavailable. Try again or use your password."}
   finally{button.disabled=false}
 };
 if(add)form.onsubmit=e=>{e.preventDefault();button.click()};
}

// Recheck a restored login tab even if Safari has autofilled its fields.
// Explicit account switching must always stay on the sign-in form.
(()=>{
 const url=new URL(location.href);
 const form=document.querySelector('form[action^="/signin"].joinForm');
 if(!form||!form.querySelector('#join-password,#join-code'))return;
 const trust=form.querySelector('[data-trust]'),note=form.querySelector('[data-trust-note]');
 const encode=data=>btoa(String.fromCharCode(...new Uint8Array(data)));
 function storage(value){
   return new Promise((resolve,reject)=>{
     const open=indexedDB.open("locker-main-device",1);
     open.onupgradeneeded=()=>open.result.createObjectStore("key");
     open.onerror=open.onblocked=()=>reject(Error());
     open.onsuccess=()=>{
       const db=open.result;
       try{
         const tx=db.transaction("key",value===undefined?"readonly":"readwrite");
         const keys=tx.objectStore("key");
         const q=value===undefined?keys.get("main"):value===null?keys.delete("main"):keys.put(value,"main");
         tx.oncomplete=()=>resolve(q.result);
         tx.onabort=tx.onerror=()=>reject(Error());
       }catch(e){reject(e)}finally{db.close()}
     };
   });
 }
 let submitting=false;
 window.addEventListener("pageshow",event=>{
   if(!event.persisted)return;
   submitting=false;
   form.querySelector('[name="deviceKey"]')?.remove();
   const next=form.querySelector(".joinNext");
   if(next)next.disabled=false;
 });
 if(trust&&window.crypto?.subtle&&window.indexedDB){
   trust.style.removeProperty("display");
   note.hidden=false;
   form.addEventListener("submit",async e=>{
     if(!form.elements.trust.checked){submitting=true;return}
     e.preventDefault();
     if(submitting)return;
     submitting=true;
     form.querySelector(".joinNext").disabled=true;
     note.textContent="Saving this device…";
     try{
       const pair=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},false,["sign","verify"]);
       const deviceKey=encode(await crypto.subtle.exportKey("spki",pair.publicKey));
       await storage({deviceKey,privateKey:pair.privateKey,until:Date.now()+30*86400000});
       const input=document.createElement("input");
       input.type="hidden";input.name="deviceKey";input.value=deviceKey;
       form.append(input);
       HTMLFormElement.prototype.submit.call(form);
     }catch{
       note.textContent="Device storage unavailable. Continue without device restore.";
       form.elements.trust.checked=false;
       form.querySelector(".joinNext").disabled=false;
       submitting=false;
       form.dispatchEvent(new Event('locker-cancel'));
     }
   });
 }
 if(url.searchParams.has("clear")){storage(null).catch(()=>{});return}
 if(url.searchParams.has("switch")||
   !["/","/signin","/studio","/security","/security/admin","/security/tester","/security/invitations","/connection"].includes(url.pathname))return;
 const request=(path,fields)=>fetch(path,{credentials:"same-origin",cache:"no-store",redirect:"error",
   ...(fields?{method:"POST",body:new URLSearchParams(fields)}:{})});
 let checking=false;
 async function resume(){
   if(checking||submitting||document.hidden)return;
   checking=true;
   try{
     let res=await request("/session/current");
     if(res.status===200&&window.crypto?.subtle&&window.indexedDB){
       const record=await storage();
       if(!record||submitting)return;
       if(record.until<=Date.now()){await storage(null);return}
       const challenge=await request("/session/challenge",{deviceKey:record.deviceKey});
       if(!challenge.ok)return;
       const {nonce}=await challenge.json();
       const signature=encode(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},
         record.privateKey,new TextEncoder().encode("Locker restore v1:"+nonce)));
       if(submitting)return;
       const restored=await request("/session/restore",{nonce,deviceKey:record.deviceKey,signature});
       if(restored.status!==204&&restored.status!==409&&restored.status!==401)return;
       // Confirm the new cookie was actually accepted before navigating.
       res=await request("/session/current");
     }
     if(res.status===204&&!submitting){
       const next=url.searchParams.get("next");
       const target=["security","security/admin","security/tester","security/invitations","connection"].includes(next)?"/"+next:"/studio";
       location.replace(url.pathname==="/signin"?target:url.href);
     }
   }catch{}finally{checking=false}
 }
 window.addEventListener("pageshow",resume);
 window.addEventListener("online",resume);
 document.addEventListener("visibilitychange",resume);
})();

;(()=>{
 const q=id=>document.getElementById(id);
 if(!q("deploy19"))return;
 let running=false;
 const refresh=async()=>{
  if(document.hidden||running)return;
  running=true;
  try{
   const response=await fetch("/security/measurements",{cache:"no-store",redirect:"error"});
   if(!response.ok)throw Error();
   const data=await response.json(),disk=data.disk;
   q("deploy19").textContent=data.service+" · "+(data.commit||"Local build")+" · Up "+Math.floor(data.uptime/3600)+"h "+Math.floor(data.uptime/60)%60+"m";
   [data.p95+" ms",data.memory+" MB",disk?(disk.free/1073741824).toFixed(2)+" GB":"—",data.failures].forEach((v,i)=>q("metric19-"+i).textContent=v);
   const peak=Math.max(...data.times,1);
   q("plot19").replaceChildren(...data.times.map(ms=>{const bar=document.createElement("i");bar.title=ms+" ms";bar.style.height=Math.max(4,100*ms/peak)+"%";return bar}));
   q("legend19").textContent="Last "+data.times.length+" requests · peak "+peak+" ms · totals over "+data.total+" responses · "+new Date().toLocaleTimeString();
   q("errors19").textContent=data.errors.map(e=>new Date(e.at).toLocaleString()+" · "+e.section+" · HTTP "+e.status).join("\n")||"No server errors recorded since startup.";
  }catch{q("deploy19").textContent="Live measurements unavailable. Reload to check access."}
  finally{running=false}
 };
 refresh();setInterval(refresh,15000);
})();

(()=>{
 const count=document.querySelector("[data-review-count]");
 if(!count)return;
 try{
   let n=0;
   for(const key of Object.keys(localStorage)){
     if(/^locker\.review\.1\.\d+-\d+$/.test(key))
       n+=Object.keys(JSON.parse(localStorage.getItem(key)||"{}")).length;
   }
   count.textContent=String(n);
 }catch{count.textContent="Storage unavailable"}
})();

(()=>{
 const demo=document.querySelector("#sample4");
 if(!demo)return;
 const get=s=>demo.querySelector(s),parts=[get("#sampleCap"),get("#sampleJacket")];
 const palette=["#9d91ff","#fffc00","#f67263","#70e7b9","#f6f6f9","#454457"];
 let current=1,compare=false,locked=[false,false],paint=[0,1];
 try{
   const sample=JSON.parse(localStorage.getItem("locker.sample4"));
   if(sample?.paint?.length===2&&sample.paint.every(n=>Number.isInteger(n)&&palette[n])&&sample.locked?.length===2&&sample.locked.every(x=>typeof x==="boolean"))({locked,paint}=sample);
 }catch{}
 function draw(){
   parts.forEach((part,i)=>{
     part.setAttribute("fill",palette[compare?i:paint[i]]);
     get('[data-piece="'+i+'"]').setAttribute("aria-pressed",String(i===current));
   });
   get("[data-lock]").textContent=locked[current]?"Unlock":"Lock";
   get("[data-compare]").textContent=compare?"View sample draft":"Compare";
   get("[role=status]").textContent=compare?"Sample original":"Sample · "+palette[paint[current]]+(locked[current]?" · Locked":"");
   Array.from(get(".paints4").children).forEach((b,i)=>{b.disabled=locked[current]||compare;b.setAttribute("aria-pressed",String(i===paint[current]))});
 }
 palette.forEach((hex,i)=>{
   const button=document.createElement("button");
   button.type="button";button.style.background=hex;button.setAttribute("aria-label","Select "+hex);
   button.onclick=()=>{paint[current]=i;draw()};
   get(".paints4").append(button);
 });
 demo.querySelectorAll("[data-piece]").forEach(b=>b.onclick=()=>{current=+b.dataset.piece;draw()});
 get("[data-lock]").onclick=()=>{locked[current]=!locked[current];draw()};
 get("[data-compare]").onclick=()=>{compare=!compare;draw()};
 get("[data-keep]").onclick=()=>{
   try{localStorage.setItem("locker.sample4",JSON.stringify({paint,locked}));get("[role=status]").textContent="Sample saved on this device only."}
   catch{get("[role=status]").textContent="Local storage unavailable."}
 };
 get("[data-exit]").onclick=()=>demo.close();
 document.querySelector("#sampleOpen").onclick=()=>{draw();demo.showModal()};
})();
