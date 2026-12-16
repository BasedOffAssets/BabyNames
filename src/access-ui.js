(() => {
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
  window.addEventListener("pageshow",event=>{if(event.persisted)location.reload()});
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
     post.action=add?"/passkey/finish":"/passkey/login";post.method="post";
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

// A restored sign-in page or a cross-site navigation can omit the Strict cookie.
// Recheck same-origin, retaining all server-side validation and revocation.
(()=>{
 const url=new URL(location.href);
 if(!document.querySelector('form[action^="/signin"] #join-password')||url.searchParams.has("switch")||
   !["/","/signin","/studio","/security","/security/admin","/security/invitations","/connection"].includes(url.pathname))return;
 let checking=false;
 async function resume(){
   if(checking||document.hidden)return;
   checking=true;
   try{
     const res=await fetch("/session/current",{credentials:"same-origin",cache:"no-store",redirect:"error"});
     if(res.status===204&&!document.querySelector("#join-password").value){
       if(url.pathname==="/signin")location.replace("/studio");
       else location.replace(url.href);
     }
   }catch{}finally{checking=false}
 }
 window.addEventListener("pageshow",resume);
 document.addEventListener("visibilitychange",resume);
})();
