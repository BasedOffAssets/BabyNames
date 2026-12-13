const test=require('node:test'),assert=require('node:assert/strict');
const {observe}=require('./scanner');
const {catalogueViews,editionChange,smartDraft,mutationEngine}=new Function(
  ['mutation.js','discover.js'].map(n=>require('node:fs').readFileSync(require('node:path').join(__dirname,n),'utf8')).join('\n')+
  '\nreturn {catalogueViews,editionChange,smartDraft,mutationEngine}'
)();
test('A return needs a previously missing listing in a covered category',()=>{
  const state={},hat={key:'hat',id:1},other={key:'hat',id:2};
  const scan=(day,...rows)=>observe(state,rows,'Public',null,'2026-01-'+String(day).padStart(2,'0'));
  scan(1,hat,other);scan(2,{key:'hair',id:3});scan(3,hat);
  const h=state.history['hat:1'];
  assert.equal(h.returned,undefined);
  scan(4,other);assert.equal(h.missing,'2026-01-04');
  scan(5,hat);scan(6,hat);assert.equal(h.returned,'2026-01-05');assert.equal(h.missing,undefined);
  observe(state,[hat],'Import',null,'2026-01-07');assert.equal(state.editions.length,6);
  observe(state,[other],'Archive','20200101000000','2026-01-07');
  for(let i=7;i<=20;i++)scan(i,hat);
  scan(20,hat);assert.equal(state.editions.length,13);
  assert.equal(state.editions.find(e=>e.source==='Archive').date,'2020-01-01');
});
test('Frequency and comparison exclude partial dates and uncovered categories',()=>{
  const rows=[{key:'hat',id:1,archive:'2019-04-01'},{key:'bag',id:2,missing:'2025-01-01'}];
  const editions=Array.from({length:5},(_,i)=>({source:'Public',date:'2026-01-0'+(i+1),groups:{hat:i?[3]:[1],...(!i?{bag:[2]}:{})}}));
  const views=catalogueViews(rows,editions);
  assert.equal(rows[0].uncommon,true);assert.equal(rows[1].uncommon,false);
  assert.equal(rows[1].label,'Missing');
  assert.equal(editionChange(views[0],views[4],'hat:1'),'Only comparison');
  assert.equal(editionChange(views[0],views[4],'bag:2'),'');
  assert.equal(editionChange(views[0],views[5],'hat:1'),'');
});
test('Smart previews use style colours, preserve locks and reject unknown terms',()=>{
  const engine=mutationEngine(require('./catalog.json')['1-5'],new Set(['hair']));
  const draft=smartDraft('creepy green alien with purple hair and tiny eyes',engine);
  assert.equal(draft.eye_size,0);assert.equal(draft.skin_tone,engine.nearest('skin_tone','36b64d'));
  assert.equal(draft.hair_tone,undefined);
  assert.deepEqual(smartDraft('unrecognised',engine),{});
  assert.deepEqual(engine.valid(draft),draft);
});
