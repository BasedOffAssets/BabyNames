"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const esbuild = require("esbuild");

test("Binder pockets use the reveal plate for every print and layout", () => {
  const dir = path.resolve(__dirname, "../studio");
  const compiled = esbuild.buildSync({
    stdin: {
      contents: fs.readFileSync(path.join(dir, "editions.js"), "utf8") +
        "\nexport {sets,slot,collectionRoom,plate,printInfo}",
      resolveDir: dir,
    },
    bundle: true, platform: "node", format: "cjs", write: false,
  });
  const mod = {exports:{}};
  let wide=false, slots=4;
  const media = () => ({matches:wide});
  const storage = {getItem:k=>k==="fixture.room"?JSON.stringify({slots}):null, setItem(){}};
  new Function("module","matchMedia","localStorage",compiled.outputFiles[0].text)(mod,media,storage);
  const {sets,slot,collectionRoom,plate,printInfo} = mod.exports;
  const label=(key,id)=>key+id;
  const opened=new Set(sets.map((_,i)=>i));
  for(wide of [false,true]) for(slots of [4,6,9]){
    const room=collectionRoom({
      opened,storageKey:"fixture",ui:{querySelector:()=>null},options:{image:()=>""},
      label,printInfo,render(){},readState:()=>({page:"binder",set:0}),
    });
    room.handle({dataset:{room:"read"}});
    let n=0;
    const perPage=slots*(wide?2:1);
    for(let page=0;page<Math.ceil(760/perPage);page++){
      const html=room.pane("binder",0);
      const count=(html.match(/data-pos=/g)||[]).length;
      assert.equal(count,Math.min(perPage,760-n));
      for(let j=0;j<count;j++,n++){
        const i=Math.floor(n/10),id=sets[i][4][n%10];
        const front=plate(n,printInfo(i,n%10),label(slot(id),id),room.portrait(n));
        const normalise=s=>s.replace(/width="\d+" height="\d+"/g,"");
        assert.ok(normalise(html).includes(normalise(front)), "Print "+n);
      }
      room.flipPage(1);
    }
    assert.equal(n,760);
    assert.equal(room.pane("series",0).match(/aria-label="View /g).length,sets.length);
    assert.equal(room.pane("awards",0).match(/class="medal8"/g).length,8);
  }
});
