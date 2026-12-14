const test=require('node:test'),assert=require('node:assert/strict');
const source=['archive-ui.js','refine.js','directory.js','motion.js'].map(file=>require('node:fs').readFileSync(require('node:path').join(__dirname,file),'utf8')).join('\n;\n');
const {lockerSections,accessoryShelf,similarPieces,motionLevel}=new Function(source+';return {lockerSections,accessoryShelf,similarPieces,motionLevel}')();
test('five destinations have unique routes and stable landing pages',()=>{
  assert.deepEqual(Object.keys(lockerSections),['Home','Customise','Discover','Collection','Profile']);
  assert.deepEqual(Object.values(lockerSections).map(keys=>keys[0]),['home','picker','archive','vault','profile']);
  const all=Object.values(lockerSections).flat();
  assert.equal(all.length,new Set(all).size);
});
test('a reference accessory is not treated as rare',()=>{
  const rows=[{id:1,key:'hat',title:'Crown',referenceStyle:'5'},{id:2,key:'hat',missing:'yesterday'}];
  const allowed=new Set(['hat']);
  assert.deepEqual(accessoryShelf(rows,allowed,'1-5'),{featured:false,items:[rows[0]]});
  assert.deepEqual(accessoryShelf(rows,allowed,'1-4').items,[]);
});
test('shelf observes category, style and evidence',()=>{
  const rows=[{key:'hat',id:1,title:'Cotton'},{key:'hat',id:2,archive:'2020'},{key:'top',id:3,archive:'2020'},{key:'bag',id:4,limitedSource:'catalogue'}];
  assert.deepEqual(accessoryShelf(rows,new Set(['hat','top']),'1-5'),{featured:true,items:[rows[1]]});
});
test('similar pieces favour matching colours and collections',()=>{
  const rows=[{id:4,key:'hat'},{key:'hat',id:2,colour:'Blue'},{key:'hat',id:3,colour:'Blue',collection:'A'},{key:'hat',id:1,colour:'Blue',collection:'A'},{key:'top',id:3}];
  assert.deepEqual(similarPieces(rows,'hat',1,2).map(r=>r.id),[3,2]);
});
test('battery mode respects disabled motion',()=>{
  assert.equal(motionLevel({battery:true,motion:'cinematic'},false),'minimal');
  assert.equal(motionLevel({battery:true,motion:'off'},false),'off');
  assert.equal(motionLevel({battery:true},true),'off');
});
