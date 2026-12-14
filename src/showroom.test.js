const test=require('node:test'),assert=require('node:assert/strict');
const source=['exhibit.js','showroom.js','appearance.js'].map(n=>require('node:fs').readFileSync(require('node:path').join(__dirname,n),'utf8')).join('\n;\n');
const {exhibitPack,exhibitCode,exhibitRead,challengeToday,pairResult,readSample,sampleCache}=new Function(source+';return {exhibitPack,exhibitCode,exhibitRead,challengeToday,pairResult,readSample,sampleCache}')();
const pack={style:'1-5',title:'Ice ❄',day:'',looks:[{name:'été',values:{hat:4,hair:-1}}]};
test('Link carries selected cosmetics and labels only',()=>{
  const code=exhibitCode({...pack,winner:0,notes:'private',looks:[{...pack.looks[0],folder:'hidden'}]});
  assert.deepEqual(exhibitRead('https://example.org/gallery#'+code),pack);
  assert.throws(()=>exhibitRead(code+'!'));
  assert.throws(()=>exhibitPack({...pack,looks:Array(9).fill(pack.looks[0])}));
  for(const values of [{hat:'x'},{hat:-2},{gender:1},{scale:3},{'hat&x':1},{}])
    assert.throws(()=>exhibitPack({...pack,looks:[{name:'test',values}]}));
});
test('Daily challenge rotates at midnight UTC',()=>{
  const at=s=>challengeToday(new Date(s));
  assert.deepEqual(at('2026-12-14T00:00Z'),at('2026-12-14T23:59Z'));
  assert.notEqual(at('2026-12-15').title,at('2026-12-14').title);
});
test('Compatibility distinguishes two, one, or zero visible changes',()=>{
  assert.match(pairResult([0],[1],[2]),/Both/);
  assert.match(pairResult([0],[0],[2]),/for A/);
  assert.match(pairResult([0],[2],[0]),/for B/);
  assert.match(pairResult([0],[0],[0]),/either/);
});
test('Preview cache reuses hits, closes images and bounds retained pixels',async()=>{
  let requests=0,closed=0;
  const {read,cache}=new Function('fetch','createImageBitmap','document',source+';return {read:readSample,cache:sampleCache}')(
    async()=>{requests++;return {ok:true,blob:async()=>({})};},
    async()=>({close(){closed++;}}),
    {createElement:()=>({getContext:()=>({drawImage(){},getImageData:()=>({data:[1]})})})});
  for(let i=0;i<64;i++)await read(String(i));
  await read('0');await read('64');
  assert.equal(requests,65);assert.equal(closed,65);assert.equal(cache.size,64);
  assert(cache.has('0'));assert(!cache.has('1'));
});
test('Guest remix uses the public page without an owner workspace',async()=>{
  const today=challengeToday(),nodes=[];
  function createElement(tag){
    const node={tag,children:[],append(...x){this.children.push(...x);},replaceChildren(){this.children=[];},add(){},setAttribute(){}};
    nodes.push(node);return node;
  }
  const host=createElement('section'),document={createElement,getElementById:id=>id==='exhibit'?host:{textContent:'{"1-5":{"hat":[3,4]}}'}};
  let link;
  const location={origin:'https://example.org',pathname:'/gallery',hash:'#'+exhibitCode({...pack,...today})};
  new Function('location','document','window','navigator','Option',source)(location,document,{addEventListener(){}},{clipboard:{writeText:async v=>{link=v;}}},class {});
  const select=nodes.find(n=>n.tag==='select');
  select.value='3';select.onchange();
  nodes.find(n=>n.tag==='input').value='Guest';
  const turn=nodes.find(n=>n.textContent==='↷');
  turn.onclick();
  assert.equal(new URL(nodes.find(n=>n.tag==='img').src).searchParams.get('rotation'),'1');
  await nodes.find(n=>n.textContent==='Copy entry link').onclick();
  const result=exhibitRead(link);
  assert.equal(result.day,today.day);assert.equal(result.looks[0].values.hat,3);assert.equal(result.looks[0].name,'Guest');
});
