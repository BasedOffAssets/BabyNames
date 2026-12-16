const test=require("node:test"),assert=require("node:assert/strict");
const {mergeFit,jewellery,studs,dress,fabric}=require("./wearables");
const {changes}=require("./private-studio");
const code=require("esbuild").buildSync({stdin:{
 contents:'export {change} from "./studio/model";export {delta} from "./studio/account";export {paint} from "./studio/palette";export {sample} from "./studio/foley";',
 resolveDir:require("path").join(__dirname,"..")},bundle:true,platform:"node",format:"cjs",write:false}).outputFiles[0].text;
const m={exports:{}};
const current={clothing_type:1,top:689,top_tone1:123,footwear:5,footwear_tone10:32,bottom:134};
new Function("module","document",code)(m,{
 getElementById:()=>({textContent:JSON.stringify({current,gender:1,version:5,catalog:{}})}),
 querySelector:()=>({content:"test"})
});
const {change,delta,paint,sample}=m.exports;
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
