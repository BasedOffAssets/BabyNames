global.window={removeEventListener(){},addEventListener(){}};
const fs=require('fs'),assert=require('node:assert/strict');
const {installStudio,mergeWardrobe,lockerGradient}=new Function(['outfits.js','wardrobe.js','mutation.js','appearance.js','discover.js','extras.js','exhibit.js','showroom.js','editions.js','archive-ui.js','collectors.js','studio.js'].map(x=>fs.readFileSync(require('node:path').join(__dirname,x),'utf8')).join('\n;\n')+'\nreturn {installStudio,mergeWardrobe,lockerGradient}')();
assert.deepEqual(lockerGradient('#000000','#ffffff',3),[0,8421504,16777215]);
const rows=[{key:"glasses",id:10,live:"2026-01-01",archive:"2022-01-01"},{key:'hat',id:1,first:'2025-01-10',title:'Baseball cap',collection:'Club',missing:'2025-10-01'}];
const current={hat:2,top:6,outfit:8,top_tone1:1,top_tone2:8};
const known={hat:[1,1,2,3],top:[6,7],outfit:[8,9]};
const confirmed={hat:[1]};
const index=mergeWardrobe(rows,known,confirmed,current,'1-5');
assert(index.get('hat:1').worn);assert.equal(index.get('hat:1').title,'Baseball cap');assert(index.has('hat:2776'));
assert.equal([...index.values()].filter(r=>r.key==='hat'&&r.id===1).length,1);
global.Option=class {constructor(text,value){this.text=text;this.value=value;}};
const all=[];
function el(tag,cls='',textContent=''){
 const pen=new Proxy({},{get:()=>()=>({addColorStop(){}})});
 const node={getContext(){return pen;},remove(){},options:[],tag,cls,textContent,children:[],value:'',dataset:{},style:{setProperty(){}},classList:{add(){},toggle(){}},setAttribute(k,v){this[k]=v},append(...items){this.children.push(...items)},replaceChildren(...items){this.children=items},prepend(...items){this.children.unshift(...items)},addEventListener(){},remove(){},add(n){if(!this.children.length)this.value=n.value;this.children.push(n)},querySelector(t){return this.children.find(c=>c.tag===t)}};
 all.push(node);return node;
}
const button=(t,fn,c)=>Object.assign(el('button',c,t),{onclick:fn});
const storage={},read=(k,d)=>storage[k]??d,write=(k,v)=>storage[k]=v;
global.document={createDocumentFragment:()=>el("div"),addEventListener(){},body:el('body'),documentElement:el('html'),querySelector:()=>el('div'),querySelectorAll:()=>[],getElementById:()=>el('div')};
global.fetch=async path=>({ok:true,json:async()=>path==='/database'?rows:{entries:[{time:Date.now(),values:current,style:'1-5'}]}});
const sections={},dialog=el('dialog'),locked=new Set(['hat']);
let edits={top:7};
const ctx={Locker:{motion:{full:()=>true,play(){},celebrate(){}},active(){},$:()=>el('div'),prefs:{}},el,button,read,write,tell:console.log,open:()=>dialog,dialog,download(){},allowed:new Set(Object.keys(current)),lookWith:()=>new URL('https://example.org/'),words:String,typed:()=>edits,replace:v=>{edits=v},choose(){},current,locked,look:el('div'),img:el('img'),saved:'',thumb:()=>el('img'),panel:el('div'),sections,route(){},known,styleKey:'1-5',inspect(){},confirmed};
ctx.baseCatalog=require('./catalog.json')['1-5'];const createDirectory=new Function(fs.readFileSync(require('node:path').join(__dirname,'directory.js'),'utf8')+';return installDirectory')();
ctx.Locker.directory=createDirectory({...ctx,prefs:ctx.Locker.prefs});
const studio=installStudio(ctx);
const find=t=>all.findLast(n=>n.textContent===t),tick=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
for(const name of ['archive','roulette','vault','battle','secrets','evolution','cards','book','photo']){
 all.length=0;studio.render(name);await tick();
 if(find('Retry'))throw Error(all.filter(n=>n.cls==='sub').map(n=>n.textContent).join(' / '));
 if(name==='archive'){assert(find('Visual search'));assert(find('Group identical previews'));}
 if(name==='roulette'){find('Shuffle').onclick();find('Save version').onclick();assert(storage['arc1-5versions'].length);}
 if(name==='vault')assert(find('Trophy cabinet'));
 if(name==='battle'){
  const duel=all.find(n=>n.cls==='arcDuel');duel.children[0].onclick();
  assert(find('Top 10'));assert.equal(Object.keys(storage['arc1-5scores']).length,2);
 }
 if(name==='secrets'){find('Twin mode').onclick();find('Time Capsule').onclick();assert(find('Collection map'));}
 if(name==='evolution'){find('Next look').onclick();assert(all.some(n=>/^Colour DNA · [0-9A-F]{8}$/.test(n.textContent)));}
 if(name==='cards'){find('Save to binder').onclick();assert(storage.plusCards[0].edition);assert(find('Panoramic set'));}
 if(name==='photo')assert(find('Export PNG'));
 console.log(name,'passed');
}
})().catch(e=>{console.error(e);process.exitCode=1;});
