// Shared controls use legacy fixed colours. Compile a separate palette, leaving
// the original bundle and user-defined avatar colours untouched.
module.exports=function palette(css){
 return css.replace(/#([a-f0-9]{3,8})\b/gi,(token,raw)=>{
   if(![3,4,6,8].includes(raw.length))return token;
   const full=raw.length<5?[...raw].map(c=>c+c).join(""):raw;
   const [r,g,b,a=255]=full.match(/../g).map(n=>parseInt(n,16));
   if(a===0)return token;
   let role;
   if(r>231&&g>202&&b<105)role="--key";
   else if(Math.max(r,g,b)-Math.min(r,g,b)<28){
     if(a<150&&r<70)return token;
     role=r<22?"--ivory":r<38?"--card4":r<80?"--mist":r<220?"--muted":"--ink";
   }else return token;
   return a===255?"var("+role+")":"color-mix(in srgb,var("+role+") "+Math.round(a/2.55)+"%,transparent)";
 }).replace(/(:|\s)white(?=[;} ,])/g,"$1var(--ink)");
};
