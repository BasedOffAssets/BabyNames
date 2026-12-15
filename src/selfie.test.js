const test=require('node:test');
const assert=require('node:assert/strict');
const {fetchAvatar,profileSelfie}=require('./bitmoji');
test('selfie fields are optional, isolated and read only',async t=>{
  let data;
  t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>data}));
  const read=async fields=>{
    data={...fields,avatar:{gender:1,style:5,option_ids:{hat:123}}};
    const a=await fetchAvatar('fixture');
    assert.deepEqual(JSON.parse(JSON.stringify(a)),{gender:1,style:5,mode:'edit',option_ids:{hat:123}});
    return profileSelfie(a);
  };
  assert.deepEqual(await read({selfie_id:35648012}),{id:'35648012'});
  const url='https://preview.bitmoji.com/example.png';
  assert.deepEqual(await read({currentSelfie:{id:'42',url}}),{id:'42',url});
  assert.equal(await read({selfie_url:'https://example.org/a.png',selfie_id:'unknown'}),null);
  assert.equal(await read({bitmojiSelfie:url,history:[{selfie_id:42}]}),null);
  assert.equal(await read({}),null);
});
