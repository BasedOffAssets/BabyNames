"use strict";
// Feed shares reference their original. Every read rechecks both audiences.
function community({op,id,d,handle,pair,get,ok,bad,deny,commit,limit,slow,name,enabled,blocked,uid,time,outfit,allowed}) {
 const posts=d.posts||[],follows=d.follows||[],pairs=d.pairs.filter(p=>allowed(p,id)&&!blocked(p.users.find(x=>x!==id)));
 const peer=p=>p.users.find(x=>x!==id);
 const contact=x=>pairs.find(p=>peer(p)===x);
 const group=t=>d.groups.find(g=>g.id===t&&g.users.includes(id));
 const canSee=p=>{
   if(!p||!enabled(p.by)||blocked(p.by))return false;
   if(p.by===id)return true;
   if(p.audience==="friends")return !!contact(p.by);
   if(p.audience==="only")return false;
   return pairs.some(x=>x.id===p.audience&&peer(x)===p.by)||!!group(p.audience)?.users.includes(p.by);
 };
 const originals=new Map(posts.filter(p=>!p.source).map(p=>[p.id,p]));
 const source=p=>p.source?originals.get(p.source):p;
 const visible=p=>canSee(p)&&canSee(source(p))&&(!p.source||source(p).audience==="friends");
 const text=get("text").trim(),clean=s=>s.length<=240&&!/[\p{Cc}\p{Cf}]/u.test(s);
 if(op==="lookup"){
   if(!text||text.length>80)return bad();
   const matches=s=>s.toLowerCase().includes(text.toLowerCase().replace(/^@/,""));
   const contactsOnly=get("scope")==="contacts";
   const hits=[];
   for(const p of contactsOnly?pairs:[...pairs,...d.groups.filter(g=>g.users.includes(id))]){
     const title=p.group?p.name:name(peer(p));
     const m=contactsOnly||text.length<2?null:p.messages.findLast(m=>!m.due&&!blocked(m.by)&&matches(m.text||""));
     if(matches(title)||m)hits.push({thread:p.id,title,detail:m?.text.slice(0,90)});
     if(hits.length>=12)break;
   }
   return ok({hits});
 }
 if(op==="catalog"){
   const pending=d.proposals||[];
   return ok({labels:d.labels||{},pending:id==="main"?pending:pending.filter(p=>p.by===id).map(({key,label})=>({key,label}))});
 }
 if(!["feed","catalog"].includes(op)&&!limit(id,"community",36,60000))return slow();
 if(op==="suggestLabel"){
   const key=get("item"),pending=d.proposals||[];
   if(!/^[a-z][a-z0-9_]{0,42}:\d{1,10}$/.test(key)||!text||text.length>60||!clean(text))return bad();
   if(pending.length>=300||pending.filter(p=>p.by===id).length>=20)return slow();
   commit({...d,proposals:[{id:uid(),key,label:text,by:id},...pending.filter(p=>p.key!==key||p.by!==id)]});
   return ok();
 }
 if(op==="reviewLabel"){
   if(id!=="main")return deny();
   const p=d.proposals?.find(x=>x.id===get("proposal"));
   if(!p)return bad();
   commit({...d,proposals:d.proposals.filter(x=>x!==p),labels:get("approve")==="yes"?{...d.labels,[p.key]:p.label}:d.labels});
   return ok();
 }
 if(op==="badge"){
   if(id!=="main"||!pairs.includes(pair)||!["","Creator","Curator","Founding member","Stylist"].includes(text))return deny();
   const who=peer(pair);
   commit({...d,profiles:{...d.profiles,[who]:{fits:[],visible:false,...d.profiles?.[who],badge:text}}});
   return ok();
 }
 if(op==="follow"){
   if(!pairs.includes(pair))return deny();
   const who=peer(pair);
   const next=follows.filter(f=>f.by!==id||f.who!==who);
   if(get("on")==="yes")next.push({by:id,who});
   commit({...d,follows:next});return ok();
 }
 const post=posts.find(p=>p.id===get("post"));
 if(op==="feed"){
   const following=new Set(follows.filter(f=>f.by===id&&contact(f.who)).map(f=>f.who));
   const featured=pairs.filter(p=>d.profiles?.[peer(p)]?.visible&&d.profiles[peer(p)].fits?.length).slice(0,12).map(p=>({name:name(peer(p)),...(peer(p)==="main"?{owner:true}:{}),fit:d.profiles[peer(p)].fits[0]}));
   if(get("home")==="yes"){
     const seen=new Set(featured.map(f=>f.name));
     for(const p of posts){
       if(featured.length>=12)break;
       if(p.audience==="friends"&&!p.source&&p.by!==id&&visible(p)&&!seen.has(name(p.by))){
         featured.push({name:name(p.by),...(p.by==="main"?{owner:true}:{}),fit:p.fit});seen.add(name(p.by));
       }
     }
     return ok({featured});
   }
   const collections=pairs.filter(p=>following.has(peer(p))&&d.profiles?.[peer(p)]?.collection).slice(0,24).map(p=>({name:name(peer(p)),...d.profiles[peer(p)].collection}));
   return ok({featured,collections,posts:posts.filter(visible).map(p=>({
     id:p.id,mine:p.by===id,author:name(p.by),owner:p.by==="main",at:p.at,text:p.text,fit:p.fit||source(p).fit,remixed:!!(p.fit&&p.source),
     source:p.source?name(source(p).by):"",following:following.has(p.by),
     audience:p.audience==="friends"?"Friends":p.audience==="only"?"Only me":group(p.audience)?.name||"Direct",
     repostable:!(p.fit&&p.source)&&source(p).audience==="friends"&&p.audience==="friends",
     reactions:p.reactions.filter(x=>!blocked(x.by)).map(x=>({icon:x.icon,mine:x.by===id})),
     comments:p.comments.filter(x=>!blocked(x.by)&&enabled(x.by)).map(x=>({id:x.id,by:name(x.by),owner:x.by==="main",mine:x.by===id,text:x.text}))
   }))});
 }
 if(op==="publish"){
   const audience=get("audience");
   if(!["only","friends"].includes(audience)&&!group(audience)&&!pairs.some(p=>p.id===audience))return deny();
   if(!clean(text))return bad();
   let fit,original;
   if(get("post")){
     if(!visible(post)||post.audience!=="friends")return deny();
     if(post.source&&post.fit)return deny();
     original=source(post).id;
     if(get("remix")){
       if(process.env.NODE_ENV!=="development"||process.env.LOCKER_LOCAL_TRIAL!=="1"||post.source)return deny();
       try{fit=outfit(get("remix"));if(!fit)return bad()}catch{return bad()}
     }
   }else{
     try{fit=outfit(get("fit"));if(!fit)return bad()}catch{return bad()}
   }
   if(posts.length>=300||posts.filter(p=>p.by===id).length>=50)return deny(409,"Feed full. Remove an older post first.");
   commit({...d,posts:[{by:id,id:uid(),at:time,audience,text,fit,source:original,comments:[],reactions:[]},...posts]});return ok();
 }
 if(!post)return bad();
 if(op==="unpost"&&post.by===id){
   commit({...d,posts:posts.filter(p=>p!==post&&p.source!==post.id)});return ok();
 }
 if(!visible(post))return deny();
 const next={...post};
 if(op==="comment"&&text&&clean(text)&&post.comments.length<60){
   next.comments=[...post.comments,{by:id,id:uid(),text}];
 }else if(op==="removeComment"){
   next.comments=post.comments.filter(c=>c.id!==get("comment")||!(post.by===id||c.by===id));
 }else if(op==="votePost"&&["🔥","❤️","👏"].includes(text)){
   next.reactions=post.reactions.filter(x=>x.by!==id);
   if(!post.reactions.some(x=>x.by===id&&x.icon===text))next.reactions.push({by:id,icon:text});
 }else return bad();
 commit({...d,posts:posts.map(p=>p===post?next:p)});return ok();
}
module.exports=community;
