const test=require("node:test"),assert=require("node:assert/strict");
const {mergeFit,jewellery,studs,dress,fabric}=require("./wearables");
const {changes}=require("./private-studio");
const code=require("esbuild").buildSync({stdin:{
 contents:'export {change,fillFabric,resolveLook} from "./studio/model";export {delta} from "./studio/account";export {paint,palette} from "./studio/palette";export {sample} from "./studio/foley";',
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
 for(const key of ["top","footwear"])for(let i=1;i<=10;i++)assert.equal(fit[key+"_tone"+i],0xf4f3ed);
 const fresh=change(current,"footwear",760);
 const red=paint(fresh,"footwear",Object.fromEntries(Array.from({length:10},(_,i)=>["footwear_tone"+(i+1),0xff0000])),[]);
 const payload=mergeFit(current,delta(red));
 for(let i=1;i<=10;i++)assert.equal(payload["footwear_tone"+i],0xff0000);
 assert.equal(change(fit,"footwear",745).footwear_tone10,0xf4f3ed);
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
test("Only confirmed piercing fields pass draft review",()=>{
 let v=current;
 for(const k of jewellery)v=change(v,k,studs[k][0]);
 const parse=x=>changes(new URLSearchParams({changes:JSON.stringify(x)}));
 assert.equal(jewellery.length,22);
 assert.deepEqual(parse(delta(v)),delta(v));
 assert.throws(()=>parse({browringL_ATop_tone8:9}));
});
test("Pack audio samples are bounded, audible and longer for rare reveals",()=>{
 for(const kind of ["grip","tear","snap","slide","draw","turn","tick"]){
  const samples=sample(kind,44100);
  assert.ok(samples.every(x=>Math.abs(x)<1)&&samples.some(x=>Math.abs(x)>.01));
 }
 assert.ok(sample("draw",48000,2).length>sample("draw",48000,1).length);
});
test("Missing fabric channels are filled for every garment class, without an ID list",()=>{
 for(const [key,id] of Object.entries({top:179,outerwear:531,bottom:362,footwear:574,sock:1036})){
  for(const item of [id,12345678]){
   const next=change(current,key,item);
   const end=key==="sock"?4:10;
   for(let i=1;i<=end;i++)assert.equal(next[key+"_tone"+i],0xf4f3ed);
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
test("All locally indexed garment previews have a complete colour set for both avatars",()=>{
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
   for(let i=1;i<=(k==="sock"?4:10);i++)assert.ok(Number.isInteger(fit[k+"_tone"+i]),tag);
  }
 }
});
