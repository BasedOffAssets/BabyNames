const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const source=fs.readFileSync(__dirname+'/refine.js','utf8');
const {lockedDraft,recoverChanges,tileWindow}=new Function(source+';return {lockedDraft,recoverChanges,tileWindow}')();
test('changing outfit preserves locked separates and their colours',()=>{
 const before={top:8,top_tone1:9,sock:3};
 assert.deepEqual(lockedDraft({outfit:1,hat:5},before,{},new Set(['top'])),{hat:5,...before});
 assert.deepEqual(lockedDraft({hat:5,top:6,top_tone1:1},{},{top:9},new Set(['top'])),{hat:5});
});
test('locked outfit blocks replacing it with separates',()=>{
 assert.deepEqual(lockedDraft({top:3,outfit:-1,hat:5},{outfit:8},{},new Set(['outfit'])),{hat:5,outfit:8});
});
test('unlocked changes are unaffected',()=>{
 const input={top:8,hat:4};
 assert.equal(lockedDraft(input,{},{},new Set()),input);
});
test('failed save only restores unapplied fields for a recent matching style',()=>{
 const p={value:{top:'4',hat:'-1',hair:'0'},style:'1-5',time:1000};
 assert.deepEqual(recoverChanges(p,'1-5',{top:4,hair:0},1200),{hat:'-1'});
 for(const [style,t] of [['1-4',1100],['1-5',900],['1-5',1801000]])assert.deepEqual(recoverChanges(p,style,{},t),{});
});
test('search keeps a bounded window covering the visible rows through resize',()=>{
 for(const width of [280,375,780,1600])for(const size of [89,112,155]){
  const n=10001,h=501;
  const {total}=tileWindow(n,width,h,0,size);
  for(const y of [0,500,total/2,total-h]){
   const w=tileWindow(n,width,h,y,size);
   assert.ok(w.offset<=y&&w.last<=n&&w.last-w.first<=w.columns*7);
   assert.ok(Math.ceil(w.last/w.columns)*w.step>=y+h);
   if(y===total-h)assert.equal(w.last,n);
  }
 }
});
test('deferred tools share a request and can retry a failed download',async()=>{
 const scripts=[],document={createElement:()=>({remove(){}}),head:{append:s=>scripts.push(s)}};
 const load=new Function('document','lockerModules',source+';return loadLockerTool')(document,{a:'hash'});
 const first=load('a');assert.equal(load('a'),first);assert.equal(scripts[0].integrity,'hash');
 scripts[0].onerror();await assert.rejects(first);
 const second=load('a');scripts[1].onload();await second;assert.equal(scripts.length,2);
});
