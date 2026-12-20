"use strict";
const fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,file));
const assets=new Map([["/fold.svg",[read("../studio/fold.svg"),"image/svg+xml"]],
 ...["blue","apricot","sage"].map(name=>["/look-"+name+".webp",[read("../studio/"+name+".webp"),"image/webp"]])]);
const gate=read("gate-four.css"),service=read("services-four.css");
const active=req=>/(?:^|;\s*)__Host-locker-view=4(?:;|$)/.test(req?.headers.cookie||"");
function route(req,res,uri,send){
 if(req.method!=="GET")return false;
 if(assets.has(uri)){
   const [file,type]=assets.get(uri);
   send(res,200,file,{"Content-Type":type,"Cache-Control":"public, max-age=86400"});
   return true;
 }
 const classic=uri==="/v3";
 if(!classic&&uri!=="/v4"&&uri!=="/v4/login")return false;
 // Presentation preference only. Session and profile cookies remain untouched.
 send(res,303,"",{Location:uri==="/v4/login"?"/signin?switch=1&welcome=1":"/studio#home",
   "Set-Cookie":"__Host-locker-view="+(classic?"3":"4")+"; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age="+(classic?0:2592000)});
 return true;
}
function login(req,{action,title,body,message,script,fonts,links}){
 const url=new URL(req.url,"https://locker.invalid");
 const picker=body.includes('class="profileChoices"');
 const welcome=req.method==="GET"&&body.includes('data-key-login')&&!picker&&!message&&
   !url.searchParams.has("manual")&&(!url.searchParams.has("switch")||url.searchParams.has("welcome"));
 const art=["blue","apricot","sage"].map((x,i)=>'<img class="portrait" fetchpriority="'+(i?"low":"high")+'" src="/look-'+x+'.webp" alt="">').join("");
 return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#c6cbff"><link rel="icon" href="/fold.svg"><title>Locker 4.0 · ${title}</title>
<style>${fonts}${gate}</style></head><body class="edition4${picker?" returning":""}"><main>
<a class="wordmark" href="/v4"><img src="/fold.svg" alt="">Locker</a>
<div class="access"><div class="posterDeck" aria-hidden="true">${art}</div><div class="auth">
${welcome?'<section class="intro" hidden><h1>Your style,<br>unlocked.</h1><button type="button" class="joinNext" data-enter>Sign in</button><a href="/join">Create account</a></section>':""}
<form method="post" action="${action}" class="joinForm">
<div class="signal" role="status"></div><h1>${title}</h1>
${message?'<p class="notice" role="alert">'+message+'</p>':""}${body}</form>
<footer><a class="classic" href="/v3">Locker 3.1</a>${links}<time></time></footer>
</div></div></main><script>${script}</script></body></html>`;
}
function style(req,html){
 if(typeof html!=="string"||!html.startsWith("<!doctype html>")||!active(req))return html;
 if(html.includes('<title>Locker 3.0 · Bitmoji studio</title>'))
   return html.replace('Locker 3.0 ·','Locker 4.0 ·').replace('</style>',()=>service+'</style>').replace('/sign.svg','/fold.svg');
 return html;
}
module.exports={route,active,style,login};
