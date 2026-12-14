const test=require('node:test'),assert=require('node:assert/strict');
const source=['appearance.js','outfits.js','archive-ui.js','collectors.js','editions.js','motion.js'].map(n=>require('node:fs').readFileSync(require('node:path').join(__dirname,n),'utf8')).join('\n;\n');
const {wardrobeMix,archiveStyles,lookStats,archiveFamily,evidenceFor,battleVote,recipeDocument,boothLayouts,paintBooth,foilStyles}=new Function(source+';return {wardrobeMix,archiveStyles,lookStats,archiveFamily,evidenceFor,battleVote,recipeDocument,boothLayouts,paintBooth,foilStyles}')();
test('Only sourced, recent observations can mark an item unavailable',()=>{
  const now=Date.parse('2026-12-14');
  assert.deepEqual(evidenceFor({missing:'2026-12-06'},now),['Unknown']);
  assert.deepEqual(evidenceFor({live:'2026-10-30',missing:'2026-12-06'},now),['Archived']);
  const r={unavailableSource:'https://example.org/1',checked:'2026-12-01'};
  assert.deepEqual(evidenceFor(r,now),['Unavailable']);
  assert.deepEqual(evidenceFor({...r,checked:'2025-12-01'},now),['Unknown']);
  assert.deepEqual(evidenceFor({...r,live:'2026-12-12',worn:true},now),['Confirmed','Standard']);
  assert.deepEqual(evidenceFor({limitedSource:'https://example.org/1'},now),['Limited']);
});
test('Import retains documented item metadata with supported fields',()=>{
  const {extract}=require('./scanner');
  const [r]=extract([{category:'hat',id:13,title:'Red Cap',colour:'red',limitedSource:'https://example.org/item',sourceURL:'invalid',brand:'Club'}],true);
  assert.equal(r.collection,'Club');assert.equal(r.colour,'red');
  assert.equal(r.limitedSource,'https://example.org/item');assert.equal(r.sourceURL,undefined);
  assert.equal(archiveFamily(r),archiveFamily({...r,title:'Blue Cap'}));
});
test('Ten styles respect full outfits, component locks and colour locks',()=>{
  assert.equal(Object.keys(archiveStyles).length,10);
  const orig={outfit:5,top:2,top_tone1:1,bottom:3,hat:88,hat_tone1:67};
  const picks=[{key:'outfit',id:22},{key:'hat',id:10}];
  for(const palette of Object.values(archiveStyles)){
    const v=wardrobeMix(orig,picks,new Set(['hat']),palette);
    assert.equal(v.hat,88);assert.equal(v.hat_tone1,67);assert.equal(v.outfit,22);assert.equal(v.top,undefined);
    const locked=wardrobeMix(orig,picks,new Set(['top','hat_tone1']),palette);
    assert.equal(locked.top,2);assert.equal(locked.outfit,5);assert.equal(locked.hat_tone1,67);
    const layer=wardrobeMix(orig,[{key:'top',id:30}],new Set(),palette);
    assert.equal(layer.outfit,-1);assert.equal(layer.top,30);
  }
  assert.equal(orig.top,2);
});
test('Fit battles update both ratings and preserve total points',()=>{
  let scores={};for(let i=0;i<15;i++)scores=battleVote(scores,'A','B');
  assert.equal(scores.A.wins,15);assert.equal(scores.B.wins,0);assert.equal(scores.A.points+scores.B.points,2000);
});
test('History uses consecutive samples, skips unset tones and counts exact accessories',()=>{
  const s=lookStats([1,1,2,1].map(outfit=>({values:{hat:9,outfit,hair_tone:0xabcdef,lipstick_tone:-1}})));
  assert.equal(s.longest,2);assert.equal(s.count,2);assert.equal(s.colors[0][0],'#abcdef');assert.equal(s.pieces[0][1],4);
  const html=recipeDocument({hat:3,bag:-1,hair_tone:12},'AABB');
  assert(html.includes('#3'));assert(!html.includes('bag'));assert(html.includes('#00000c'));
});
test('All eight new canvas templates paint and all nine finishes have unique patterns',()=>{
  assert.equal(Object.keys(boothLayouts).length,8);assert.equal(new Set(Object.values(foilStyles).map(v=>v[1])).size,9);
  for(const layout of Object.keys(boothLayouts)){
    let count=0;
    const pen=new Proxy({drawImage(pic,...args){assert(pic);assert(args.every(Number.isFinite));count++;}},{get:(o,k)=>o[k]||(()=>{})});
    const img={width:100,height:200};paintBooth(pen,layout,[img,img],720,1080,'Locker',1);
    assert.equal(count,({duo:2,strip:3,stickers:12})[layout]||1);
  }
});
