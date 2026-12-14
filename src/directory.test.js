const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const document={body:{dataset:{}}};
const {pageMatches,pageTrail,installDirectory}=new Function('document',fs.readFileSync(__dirname+'/directory.js','utf8')+';return {pageMatches,pageTrail,installDirectory}')(document);
const pages=[{name:'Colour Lab',key:'colours',group:'Studio',alias:'palette colors'},{name:'Rare Archive',key:'archive',group:'Discover'}];
test('directory supports aliases, multiple terms and groups',()=>{
 assert.deepEqual(pageMatches(pages,'Colors   lab','Studio'),[pages[0]]);
 assert.deepEqual(pageMatches(pages,'lab','Discover'),[]);
 assert.deepEqual(pageMatches(pages,'archive rare',''),[pages[1]]);
});
test('hidden tools remain available through direct search',()=>{
 assert.deepEqual(pageMatches(pages,'','',['archive']),[pages[0]]);
 assert.deepEqual(pageMatches(pages,'rare','',['archive']),[pages[1]]);
});
test('recent history stays bounded and deduplicated',()=>{
 assert.deepEqual(pageTrail(['a','b','c','d'],'b',3),['b','a','c']);
 assert.deepEqual(pageTrail(null,'home'),['home']);
});
test('pin and unpin work across page changes and item search',()=>{
 const data={};
 const el=(tag,cls,textContent)=>({tag,cls,textContent,value:'',children:[],setAttribute(k,v){this[k]=v;},append(...nodes){this.children.push(...nodes);},replaceChildren(...nodes){this.children=nodes;},focus(){}});
 const nav=el('nav'),dialog=el('dialog');
 const api={prefs:{},el,button:(title,click,cls)=>Object.assign(el('button',cls,title),{click}),read:(k,v)=>data[k]??v,write:(k,v)=>data[k]=v,dialog,open:()=>dialog,search:(node,q)=>node.append(el('button','',q))};
 const d=installDirectory(api);
 d.configure({home:'Overview',colours:'Colour Lab'});
 assert.equal(d.mount(nav,'home'),'Wardrobe');nav.children[2].click();
 assert.deepEqual(data.pagePins,['home']);
 d.mount(nav,'colours');d.mount(nav,'home');
 assert.deepEqual(data.pageVisits,['home','colours']);
 d.show();assert.equal(dialog.children[3].children[0].textContent,'Pinned');
 const field=dialog.children[0];field.value='colors';field.oninput();
 assert.equal(dialog.children[3].children[0].textContent,'Studio');
 nav.children[2].click();assert.deepEqual(data.pagePins,[]);
});
