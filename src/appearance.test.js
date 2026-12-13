const test=require('node:test');
const assert=require('node:assert/strict');
const catalog=require('./catalog.json');
const {mutationEngine,rotateColour,parsePalette,dominantColours,pixelDistance,experimentVariants}=new Function(
  ['mutation.js','appearance.js'].map(n=>require('node:fs').readFileSync(require('node:path').join(__dirname,n),'utf8')).join('\n')+
  '\nreturn {mutationEngine,rotateColour,parsePalette,dominantColours,pixelDistance,experimentVariants}'
)();
test('Palette codes, hue rotation and local extraction',()=>{
  assert.deepEqual(parsePalette('LC1.000000.ffffff'),[0,0xffffff]);
  for(const bad of ['LC1.123','LC1.xxxxxx','LC1'+'.abcdef'.repeat(7)])assert.equal(parsePalette(bad),null);
  assert.equal(rotateColour(0xff0000,.5),0xffff);
  assert.equal(rotateColour(0xffffff,.3),0xffffff);
  assert.deepEqual(dominantColours([0,0,0,0,255,0,0,255,253,0,0,255,0,0,255,255]),[0xfe0000,255]);
  assert.equal(pixelDistance([1,2],[3,2]),1);
  assert.equal(pixelDistance([2],[2]),0);
});
for(const [style,c] of Object.entries(catalog))test(style+' experiments respect catalogue and locks',()=>{
  const locks=new Set(),engine=mutationEngine(c,locks);
  const values=Object.fromEntries(Object.entries(c).map(([k,ids])=>[k,ids.find(n=>n>=0)]));
  const rows=experimentVariants(engine,values);
  assert.equal(rows.length,8);
  for(const row of rows.filter(r=>!r.reason)){
    assert.deepEqual(engine.valid(row.changes),row.changes);
    assert.ok(Object.keys(row.changes).some(k=>row.changes[k]!==values[k]));
  }
  if(style==='1-5')assert.ok(rows.filter(r=>!r.reason).length>=3);
  engine.keys.forEach(k=>locks.add(k));
  assert.ok(experimentVariants(engine,values).every(r=>r.reason));
});
