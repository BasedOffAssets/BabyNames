import React,{useState,useRef} from "react";
import {live} from "./account";

const text=new TextEncoder();
const header=text.encode("LOCKER01");
async function unlock(pass:string,salt:Uint8Array){
 const raw=await crypto.subtle.importKey("raw",text.encode(pass),"PBKDF2",false,["deriveKey"]);
 return crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",iterations:600000,salt},raw,
   {name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
}
function save(blob:Blob,name:string){
 const link=document.createElement("a");link.href=URL.createObjectURL(blob);link.download=name;link.click();
 setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
export function Backup({getCatalogue,active}){
 const [busy,wait]=useState(false),[message,say]=useState("");
 const password=useRef<HTMLInputElement>(null),file=useRef<HTMLInputElement>(null);
 async function run(read:boolean){
   const pass=password.current!.value;
   if(pass.length<12)return say("Use at least 12 characters.");
   wait(true);say("");
   try{
     if(read){
       const source=file.current?.files?.[0];
       if(!source||source.size>128*1024*1024)return say("Select a Locker backup up to 128 MB.");
       const data=new Uint8Array(await source.arrayBuffer());
       if(data.length<52||!header.every((v,i)=>data[i]===v))throw Error();
       const key=await unlock(pass,data.slice(8,24));
       const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:data.slice(24,36)},key,data.subarray(36));
       const parsed=JSON.parse(new TextDecoder().decode(plain));
       if(!parsed.catalogue||!parsed.style)throw Error();
       save(new Blob([plain],{type:"application/json"}),"Locker-recovered.json");
       say("Verified and downloaded a readable copy. No live data changed.");
     }else{
       const catalogue=await getCatalogue();
       const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
       const key=await unlock(pass,salt);
       const data=text.encode(JSON.stringify({style:live.style,at:Date.now(),catalogue}));
       const encrypted=await crypto.subtle.encrypt({name:"AES-GCM",iv},key,data);
       save(new Blob([header,salt,iv,encrypted],{type:"application/octet-stream"}),"Locker-"+Date.now()+".locker");
       say("Encrypted copy prepared. Keep the passphrase separate.");
     }
     password.current!.value="";
   }catch{say(read?"Could not verify the file. Check the passphrase and file.":"Backup unavailable. Check your connection and sign-in.")}
   finally{wait(false)}
 }
 return <details className="safe44"><summary>Encrypted catalogue backup</summary>
   <p>Saved item IDs for this style only. Keep a copy away from the server. The passphrase stays on this device and cannot be recovered.</p>
   <input type="password" ref={password} autoComplete="new-password" aria-label="Backup passphrase" placeholder="Passphrase · 12+ characters" disabled={busy}/>
   <button disabled={busy||active} onClick={()=>run(false)}>{active?"Pause to back up":"Download encrypted copy"}</button>
   <input type="file" accept=".locker" ref={file} disabled={busy} aria-label="Encrypted backup"/>
   <button disabled={busy} onClick={()=>run(true)}>Verify & download readable JSON</button>
   <p role="status">{busy?"Working…":message}</p>
 </details>
}
