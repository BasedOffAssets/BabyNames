'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const lib=vm.runInNewContext(['outfits.js','refine.js'].map(f=>fs.readFileSync(__dirname+'/'+f,'utf8')).join('\n;')+'\n;({garmentRefs,itemDraft,outfitChanges,lockedDraft})');
test('style 5 clothing references work without worn history and respect locks',()=>{
  const current={outfit:927623,clothing_type:3,top:-1};
  for(const [key,count] of Object.entries({top:3,outerwear:1,bottom:5,footwear:2,sock:2})){
    const ids=Object.keys(lib.garmentRefs[key]);
    assert.equal(ids.length,count);
    for(const id of ids){
      const draft=lib.itemDraft({},current,key,+id);
      assert.equal(draft[key],+id);
      assert.equal(draft.outfit,-1);
      assert.equal(draft.clothing_type,1);
      for(const essential of ['top','bottom','footwear'])assert.ok(draft[essential]>0);
      for(const lock of ['outfit','top'])assert.deepEqual({...lib.lockedDraft(draft,{},current,new Set([lock]))},{});
      assert.deepEqual({...lib.outfitChanges(draft,927624)},{outfit:927624});
    }
  }
  const selected=lib.itemDraft({top:304},{bottom:362,footwear:468},'outerwear',531);
  assert.deepEqual({...selected},{top:304,outerwear:531,clothing_type:1});
});
