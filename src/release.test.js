const {test}=require("node:test"),assert=require("node:assert/strict");
const {sample,score}=require("../scripts/quality.cjs");
test("Offline review isolates validation, flags missed items and never counts unanswered previews as confirmations",()=>{
 const rows=[];
 for(const category of ["hat","top","bottom","footwear","outfit"])
   for(const [i,set] of ["found","excluded","control"].entries())
     for(let j=1;j<=6;j++)rows.push({id:10*i+j,category,set,style:"1-5"});
 const {review,validation}=sample(rows);
 assert.deepEqual(sample(rows.reverse()),{review,validation});
 assert.equal(review.length,45);
 assert.equal(new Set([...review,...validation].map(x=>x.category+x.id)).size,90);
 assert.throws(()=>sample([...rows,rows[0]]));
 review[0].label="changed";review[1].label="fallback";review[15].label="changed";
 const scored=score(review);
 assert.equal(scored[0].precision,.5);assert.equal(scored[0].unanswered,1);
 assert.equal(scored[1].missed,1);assert.equal(scored[1].restored,0);
 assert.equal(score(validation)[0].precision,null);
});
test("Aggregate-only weekly calculations retain empty denominators and exclude identifying inputs",()=>{
 const metrics=require("../scripts/metrics.cjs");
 const device={shuffled:2,opened:1,restored:0,restoreAttempts:0,homeMs:[310,100,220,200],name:"fixture"};
 const out=metrics({saves:{confirmed:4,attempts:5},mobile:device,desktop:device});
 assert.equal(out.saves.accuracy,.8);
 assert.equal(out.mobile.mixer,.5);
 assert.equal(out.mobile.median,210);
 assert.equal(out.desktop.p95,310);
 assert.equal(out.mobile.recovery,null);
 assert.ok(!JSON.stringify(out).includes("fixture"));
});
