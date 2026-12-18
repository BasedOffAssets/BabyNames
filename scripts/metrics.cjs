// Input: anonymous session counts by device, plus local timings in ms.
// node scripts/metrics.cjs < aggregate.json
function metrics(data){
 const ratio=(n,d)=>d?n/d:null;
 const {attempts,confirmed,mismatches,refusals,unknown,userReported}=data.saves;
 const saves={accuracy:ratio(confirmed,attempts),attempts,confirmed,mismatches,refusals,unknown,userReported};
 const output={saves};
 for(const device of ["mobile","desktop"]){
   const {shuffled,opened,accidentalApplies,restored,restoreAttempts,homeMs}=data[device];
   const times=homeMs.filter(x=>Number.isFinite(x)&&x>=0).sort((a,b)=>a-b);
   const n=times.length;
   output[device]={mixer:ratio(opened,shuffled),accidentalApplies,recovery:ratio(restored,restoreAttempts),
     n,median:n?(times[Math.floor(n/2)]+times[Math.floor((n-1)/2)])/2:null,p95:times[Math.ceil(.95*n)-1]??null};
 }
 return output;
}
if(require.main===module)console.log(JSON.stringify(metrics(JSON.parse(require("node:fs").readFileSync(0,"utf8")))));
module.exports=metrics;
