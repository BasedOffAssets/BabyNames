global.window={addEventListener(){}};
const fs=require('fs'),assert=require('node:assert/strict');
const {installStudio,mergeWardrobe,lockerGradient}=new Function(['outfits.js','wardrobe.js','extras.js','exhibit.js','showroom.js','editions.js','archive-ui.js','collectors.js','studio.js'].map(x=>fs.readFileSync(require('node:path').join(__dirname,x),'utf8')).join('\n;\n')+'\nreturn {installStudio,mergeWardrobe,lockerGradient}')();
assert.deepEqual(lockerGradient('#000000','#ffffff',3),[0,8421504,16777215]);
const rows=[{key:'hat',id:1,first:'2025-01-10',title:'Baseball cap',collection:'Club',missing:'2025-10-01'}];
const current={hat:2,top:6,outfit:8,top_tone1:1,top_tone2:8};
const known={hat:[1,1,2,3],top:[6,7],outfit:[8,9]};
const confirmed={hat:[1]};
const index=mergeWardrobe(rows,known,confirmed,current,'1-5');
assert(index.get('hat:1').worn);assert.equal(index.get('hat:1').title,'Baseball cap');assert(index.has('hat:2776'));
assert.equal([...index.values()].filter(r=>r.key==='hat'&&r.id===1).length,1);
global.Option=class {constructor(text,value){this.text=text;this.value=value;}};
const all=[];
function el(tag,cls='',textContent=''){
 const node={options:[],tag,cls,textContent,children:[],value:'',dataset:{},style:{setProperty(){}},classList:{add(){},toggle(){}},setAttribute(k,v){this[k]=v},append(...items){this.children.push(...items)},replaceChildren(...items){this.children=items},prepend(...items){this.children.unshift(...items)},addEventListener(){},remove(){},add(n){if(!this.children.length)this.value=n.value;this.children.push(n)},querySelector(t){return this.children.find(c=>c.tag===t)}};
 all.push(node);return node;
}
const button=(t,fn,c)=>Object.assign(el('button',c,t),{onclick:fn});
const storage={},read=(k,d)=>storage[k]??d,write=(k,v)=>storage[k]=v;
global.document={addEventListener(){},body:el('body'),documentElement:el('html'),querySelector:()=>el('div'),querySelectorAll:()=>[],getElementById:()=>el('div')};
global.fetch=async path=>({ok:true,json:async()=>path==='/database'?rows:{entries:[{time:Date.now(),values:current,style:'1-5'}]}});
const sections={},dialog=el('dialog'),locked=new Set(['hat']);
let edits={};
const ctx={Locker:{active(){},$:()=>el('div'),prefs:{}},el,button,read,write,tell:console.log,open:()=>dialog,dialog,download(){},allowed:new Set(Object.keys(current)),lookWith:()=>new URL('https://example.org/'),words:String,typed:()=>edits,replace:v=>{edits=v},choose(){},current,locked,look:el('div'),img:el('img'),saved:'',thumb:()=>el('img'),panel:el('div'),sections,route(){},known,styleKey:'1-5',inspect(){},confirmed};
const createDirectory=new Function(fs.readFileSync(require('node:path').join(__dirname,'directory.js'),'utf8')+';return installDirectory')();
ctx.Locker.directory=createDirectory({...ctx,prefs:ctx.Locker.prefs});
const studio=installStudio(ctx);
const find=t=>all.findLast(n=>n.textContent===t),tick=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
 studio.render('home');await tick();assert(find('Today’s pick'));assert(find('Daily challenge'));assert(find('Showroom'));
 studio.render('lab');const palette=all.findLast(n=>n['aria-label']==='Palette');palette.value='Halloween';palette.onchange();
 await find('Generate look').onclick();assert(!edits.hat);assert([3000008,3000012,1018794].includes(edits.outfit));
 find('Blend across layers').onclick();assert.equal(edits.top_tone1,0x151515);assert.equal(edits.top_tone2,0xeeeeee);
 studio.render('database');await tick();assert(find('Archive & missing'));find('Archive & missing').onclick();assert(all.some(n=>n.textContent.startsWith('1 item ·')));
 assert(studio.searchText('hat:1').includes('club'));assert(studio.searchText('hat:1').includes('baseball cap'));
 for(let i=1;i<=7;i++){
   studio.personal.actions(dialog,'hat',i);
   find('Add to comparison').onclick();
   if(i===1)find('Add to wishlist').onclick();
 }
 assert.equal(studio.personal.compare.size,6);assert.deepEqual(storage.wishlist,['hat:1']);
 studio.render('wishlist');assert(find('Remove'));studio.render('journal');await tick();
 assert(find('Show whole month'));assert.equal(all.findLast(n=>n.cls==='sixCalendar').children.filter(c=>c.tag==='button'&&!c.disabled).length,1);
 console.log('Dashboard, catalogue, archive, generator, locks, colour blend, six-item limit, wishlist and calendar passed');
})().catch(e=>{console.error(e);process.exitCode=1});
