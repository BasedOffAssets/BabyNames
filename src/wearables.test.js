const test=require("node:test"),assert=require("node:assert/strict");
const {mergeFit,dress,fabric}=require("./wearables");
const code=require("esbuild").buildSync({stdin:{
 contents:'export {change,fillFabric,resolveLook,resettableFabric,originalFabric,src} from "./studio/model";export {delta} from "./studio/account";export {paint,palette} from "./studio/palette";',
 resolveDir:require("path").join(__dirname,"..")},bundle:true,platform:"node",format:"cjs",write:false}).outputFiles[0].text;
const m={exports:{}};
const current={clothing_type:1,top:689,top_tone1:123,footwear:5,footwear_tone10:32,bottom:134};
new Function("module","document",code)(m,{
 getElementById:()=>({textContent:JSON.stringify({current,gender:1,version:5,catalog:{}})}),
 querySelector:()=>({content:"test"})
});
const {change,delta,paint,sample,fillFabric,resolveLook,palette}=m.exports;
test("Switch from a full outfit to separate pieces without contradictory fields",()=>{
 const parts={clothing_type:1,top:10091337,bottom:134,footwear:892,outerwear:10099142,sock:891};
 assert.deepEqual(mergeFit({outfit:1018545,clothing_type:3},{...parts,outfit:-1}),parts);
 assert.deepEqual(mergeFit(current,{outfit:1018545,clothing_type:3}),{outfit:1018545,clothing_type:3});
});
test("Unlisted items drop old colours but keep explicitly reapplied channels",()=>{
 const fit=change(change(current,"top",509),"footwear",892);
 assert.notEqual(fit.top_tone1,current.top_tone1);
 assert.notEqual(fit.footwear_tone10,current.footwear_tone10);
 for(const key of ["top","footwear"])for(let i=1;i<=10;i++)assert.equal(fit[key+"_tone"+i],undefined);
 const fresh=change(current,"footwear",760);
 const red=paint(fresh,"footwear",Object.fromEntries(Array.from({length:10},(_,i)=>["footwear_tone"+(i+1),0xff0000])),[]);
 const payload=mergeFit(current,delta(red));
 for(let i=1;i<=10;i++)assert.equal(payload["footwear_tone"+i],0xff0000);
 assert.equal(change(fit,"footwear",745).footwear_tone10,undefined);
 const painted=paint(fit,"top",{top_tone1:123},[]);
 assert.deepEqual(mergeFit(current,delta(painted)),painted);
});
test("One dress, two matching pieces and ten paired channels",()=>{
 const fit=change(current,"top",dress);
 assert.equal(fit.bottom,dress);
 for(const k of ["top","bottom"])fabric.forEach((v,i)=>assert.equal(fit[k+"_tone"+(i+1)],v));
 assert.equal(paint(fit,"bottom",{bottom_tone4:0},[]).top_tone4,0);
 assert.equal(change(current,"top",dress,["bottom"]),current);
 assert.notEqual(change(fit,"bottom",134).top,dress);
});
test("Unknown clothing does not get made-up colour channels",()=>{
 for(const [key,id] of Object.entries({top:179,outerwear:531,bottom:362,footwear:574,sock:1036})){
  for(const item of [id,12345678]){
   const next=change(current,key,item);
   const end=key==="sock"?4:10;
   for(let i=1;i<=end;i++)assert.equal(next[key+"_tone"+i],undefined);
   assert.equal(next[key+"_tone"+(end+1)],undefined);
   assert.deepEqual(mergeFit(current,delta(next)),next);
  }
 }
});
test("Repair keeps real palettes, explicit green, black, locked colours and removed items",()=>{
 const preset=palette(1,5,"top",61)[0].values;
 const selected=change(current,"top",61);
 for(const [field,value] of Object.entries(preset))assert.equal(selected[field],value);
 const fit={top:179,top_tone1:0,top_tone2:0x00ff00,outerwear:-1,sock:1036,footwear:0};
 const fixed=fillFabric(fit,undefined,["sock","top_tone4"]);
 assert.equal(fixed.top_tone1,0);
 assert.equal(fixed.top_tone2,0x00ff00);
 assert.equal(fixed.top_tone10,0);
 for(const k of ["sock_tone1","top_tone4","outerwear_tone1","footwear_tone1"])assert.equal(fixed[k],undefined);
 assert.equal(fillFabric(fixed,undefined,["sock","top_tone4"]),fixed);
 assert.equal(fillFabric({...fit,outfit:1018545}).top_tone10,undefined);
});
test("Imported and equipped partial colourways keep their accent colours",()=>{
 const partial={footwear:574,footwear_tone1:0xff0000,footwear_tone3:0};
 for(const fit of [resolveLook(current,partial),change(current,"footwear",574,[],partial),change(partial,"footwear",574)]){
   assert.equal(fit.footwear_tone10,0xff0000);
   assert.equal(fit.footwear_tone3,0);
 }
});
test("Both avatars use known palettes and omit unknown colours across the entire index",()=>{
 const indexed=require("../studio/dispatch.json");
 const refs=require("../studio/refs.json");
 for(const gender of [1,2]){
  const model={exports:{}};
  new Function("module","document",code)(model,{
   getElementById:()=>({textContent:JSON.stringify({current:{},gender,version:5,catalog:{}})}),
   querySelector:()=>({content:"test"})
  });
  const keys=new Set(Object.keys(require("../studio/colours.json").items[gender]));
  for(const {k,id} of indexed)if(refs[k])keys.add(k+":"+id);
  for(const [k,ids] of Object.entries(refs))for(const id of Object.keys(ids))keys.add(k+":"+id);
  for(const tag of keys){
   const [k,id]=tag.split(":");
   const fit=model.exports.change(current,k,+id);
   const swatch=model.exports.palette(gender,5,k,+id)[0]?.values;
   for(let i=1;i<=(k==="sock"?4:10);i++){
     const field=k+"_tone"+i;
     if(!swatch && current[k]!==+id)assert.equal(fit[field],undefined,tag);
     if(swatch&&current[k]!==+id)assert.equal(fit[field],swatch[field],tag);
   }
  }
 }
});
test("Accessory switches drop the previous item's colours and keep deliberate new colours",()=>{
 for(const key of ["hat","glasses","bag"]){
  const before={...current,[key]:2357,[key+"_tone1"]:15591134,[key+"_tone9"]:13416874};
  const next=change(before,key,8770);
  assert.equal(next[key],8770);
  assert.equal(next[key+"_tone1"],undefined);
  assert.equal(next[key+"_tone9"],undefined);
  assert.equal(change(before,key,8770,[],{[key+"_tone1"]:0})[key+"_tone1"],0);
  assert.equal(change(before,key,8770,[key+"_tone1"]),before);
  assert.equal(before[key+"_tone1"],15591134);
 }
});

test("Review an existing uniform fallback without swapping garments, changing hair or ignoring locks",()=>{
 const worn={top:1234567,bottom:2345678,footwear:3456789,sock:4567890,clothing_type:1,hair:5};
 for(const k of ["top","bottom","footwear","sock"])
   for(let i=1;i<=(k==="sock"?4:10);i++)worn[k+"_tone"+i]=0xf4f3ed;
 const api={exports:{}};
 new Function("module","document",code)(api,{
   getElementById:()=>({textContent:JSON.stringify({current:worn,gender:1,version:5,catalog:{}})}),
   querySelector:()=>({content:"test"})
 });
 const {originalFabric,resettableFabric,src,delta}=api.exports;
 assert.equal(resettableFabric(worn).length,4);
 const next=originalFabric(worn);
 const edits=delta(next);
 assert.equal(Object.keys(edits).length,34);
 assert.ok(Object.values(edits).every(v=>v===-1));
 assert.deepEqual(mergeFit(worn,edits),{top:1234567,bottom:2345678,footwear:3456789,sock:4567890,clothing_type:1,hair:5});
 assert.ok(!src(next).includes("_tone"));
 assert.equal(originalFabric(worn,["top_tone1"]).top_tone2,0xf4f3ed);
 assert.equal(originalFabric({...worn,sock_tone1:0}).sock_tone2,0xf4f3ed);
});
test("Hidden separates cannot satisfy an active outfit check",()=>{
 const {activeFit}=require("./wearables");
 const both={...current,outfit:123};
 assert.deepEqual(activeFit(both),current);
 assert.deepEqual(activeFit({...both,clothing_type:3}),{clothing_type:3,outfit:123});
});
