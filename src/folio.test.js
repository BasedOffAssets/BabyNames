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
        "\nexport {sets,slot,collectionRoom,plate,printInfo}; export {scorePrint} from './lab'; export {holder} from './slab'",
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
  const {scorePrint,holder}=mod.exports;
  const labelArt=decodeURIComponent(holder({title:"A < B & C",grade:10,metal:"Gold",code:"LKR-001",ink:"#ffbb00"},"001","Apex"));
  assert.match(labelArt,/viewBox="0 0 802.5 1357.5"/);
  assert.match(labelArt,/PERSONAL GRADE/);
  assert.match(labelArt,/GEM MINT/);
  assert.ok(!labelArt.includes("A < B"));
  const stale=collectionRoom({opened:new Set([0]),storageKey:"fixture",ui:{querySelector:()=>null},options:{},label:String,printInfo,render(){},readState:()=>({page:"binder",set:0})});
  let writes=0;
  storage.setItem=()=>{writes++};
  slots=6;
  stale.handle({dataset:{room:"slots"}});
  assert.equal(writes,0,"A stale room must not overwrite another window’s binder");
  slots=4;
for(let i=0;i<10000;i++){
 const v=String(i).padStart(4,"0").split("").map(n=>1+Number(n))
 const score=scorePrint(v)
 assert(score>=Math.min(...v)&&score<=Math.min(...v)+1&&score<=Math.max(...v))
 assert.equal(score===10,i===9999)
}
  const label=(key,id)=>key+id;
  const opened=new Set(sets.map((_,i)=>i));
  for(wide of [false,true]) for(slots of [4,6,9]){
    const room=collectionRoom({
      opened,storageKey:"fixture",ui:{querySelector:()=>null},options:{image:()=>""},
      label,printInfo,render(){},readState:()=>({page:"binder",set:0}),
    });
    assert.deepEqual([...room.nav("binder").matchAll(/data-room="nav:(\w+)"/g)].map(m=>m[1]),["shelf","series","binder","awards","lab"]);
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
