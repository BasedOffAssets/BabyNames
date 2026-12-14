const test=require('node:test'),assert=require('node:assert/strict');
const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'winter.js'),'utf8');
const strand=new Function(src.split('function installWinter')[0]+';return winterStrand')();
test('bulbs keep realistic spacing and stay within the header',()=>{
  for(const width of [280,320,375,430,768,1366,1920]){
    const svg=strand(width,'classic');
    const mounts=[...svg.matchAll(/translate\(([\d.]+) ([\d.]+)\) rotate/g)];
    assert.ok(mounts.length>=5);
    for(const [,x,y] of mounts){
      assert.ok(+x>10&&+x<width-10);
      assert.ok(+y>=2&&+y+8+22<56);
    }
    assert.equal(svg.includes('NaN'),false);
  }
});
test('warm and multicolour modes use distinct glass',()=>{
  assert.ok(strand(400,'classic').includes('#ff4145'));
  assert.ok(!strand(400,'warm').includes('#ff4145'));
});
test('preferences switch decorations off and disable motion independently',()=>{
  const flags={},root={dataset:{},classList:{toggle:(key,val)=>flags[key]=val}},strip={setAttribute(){},clientWidth:400};
  const doc={documentElement:root,querySelector:()=>null,body:{prepend(){}},createElement:()=>strip};
  const apply=new Function('document','window',src+';return winterTheme')(doc,{addEventListener(){}});
  apply({festive:'off'});assert.equal(strip.hidden,true);
  apply({festive:'warm',battery:true});assert.equal(strip.hidden,false);assert.equal(flags.winterStill,true);
  apply({festive:'classic',twinkle:false});assert.equal(flags.winterStill,true);
  apply({festive:'classic',twinkle:true});assert.equal(flags.winterStill,false);
});
