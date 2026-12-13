const assert=require('node:assert/strict');
const test=require('node:test');
const {readFileSync}=require('node:fs');
const catalog=require('./catalog.json');
const {mutationEngine,installMutation,mutationLooks,mutationGroups}=new Function(
  readFileSync(require('node:path').join(__dirname,'mutation.js'),'utf8')+
  '\nreturn {mutationEngine,installMutation,mutationLooks,mutationGroups}'
)();

for(const [style,known] of Object.entries(catalog)){
  test(style+' · ten presets, scopes, catalogue limits and locks',()=>{
    const locked=new Set(),engine=mutationEngine(known,locked);
    const base=Object.fromEntries(Object.entries(known).map(([k,v])=>[k,v[0]]));
    function verify(values){
      assert(Object.keys(values).length);
      for(const [key,id] of Object.entries(values)){
        assert(known[key].includes(id),key+' outside catalogue');
        assert(!engine.held(key));
        assert(!['outfit','top','bottom','footwear','outerwear','hat'].includes(key));
      }
    }
    assert.equal(Object.keys(mutationLooks).length,10);
    for(const name of Object.keys(mutationLooks))verify(engine.preset(name));
    const scope=['Face','Eyes'];
    const full=engine.randomise(base,scope,100);
    verify(full);
    assert(Object.keys(full).every(k=>scope.some(g=>mutationGroups[g].includes(k))));
    assert.equal(Object.keys(engine.randomise(base,scope,20)).length,Math.ceil(Object.keys(full).length*.2));
    locked.add('hair');locked.add('eye_size');locked.add('skin_tone');
    for(const name of Object.keys(mutationLooks))verify(engine.preset(name));
    for(let i=0;i<25;i++)verify(engine.randomise(base,Object.keys(mutationGroups),100));
    assert.deepEqual(engine.valid({outfit:32,eye_size:9999,skin_tone:known.skin_tone[0]}),{});
    for(const key of engine.keys)locked.add(key);
    assert.deepEqual(engine.randomise(base,Object.keys(mutationGroups),100),{});
  });
}
test('Preview, sync, locks, reset, history and cleanup leave pending clothing intact',()=>{
  const baseCatalog=catalog['1-5'];
  const current=Object.fromEntries(Object.entries(baseCatalog).map(([k,v])=>[k,v[0]]));
  let draft={top:'13',hat:'2510',outfit:'5'},records=[];
  const nodes=[];
  function el(tag,cls,textContent=''){
    const n={tag,cls,textContent,children:[],style:{},add(){},setAttribute(){},
      append(...kids){this.children.push(...kids);},
      replaceChildren(...kids){this.children=kids;this.firstChild=kids[0];},
      addEventListener(){},removeEventListener(){}};
    nodes.push(n);return n;
  }
  global.Option=class {};
  const locked=new Set(['skin_tone']);
  const lab=installMutation({el,button:(text,click,cls)=>Object.assign(el('button',cls,text),{click}),
    read:()=>[],write:(k,v)=>{assert.equal(k,'mutations');records=v;},tell(){},typed:()=>({...draft}),
    replace:values=>{draft=values;lab.edited();},current,styleKey:'1-5',locked,
    lookWith:values=>new URL('https://example.org/body?'+new URLSearchParams(values)),
    words:String,baseCatalog,img:el('img')});
  const cleanup=lab.render(el('section'));
  const press=name=>nodes.findLast(n=>n.textContent===name).click();
  const cards=nodes.filter(n=>n.cls==='mutationCard');
  assert.equal(cards.length,10);cards[2].click();
  assert(!('skin_tone' in draft));assert.equal(records.length,1);
  press('All face colours');press('Face only');press('Reset features');
  assert.deepEqual(draft,{top:'13',hat:'2510',outfit:'5'});
  for(let i=0;i<44;i++)press('Face only');
  assert.equal(records.length,40);assert(!('outfit' in records[0].values));
  cleanup();delete global.Option;
});
