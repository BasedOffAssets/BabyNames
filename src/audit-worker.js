"use strict";
// Only open the completed temporary snapshot. Never lock the live catalogue.
const {parentPort,workerData}=require("node:worker_threads");
const {DatabaseSync}=require("node:sqlite");
const db=new DatabaseSync(workerData,{readOnly:true});
try{
 const ok=db.prepare("PRAGMA integrity_check(1)").get().integrity_check==="ok";
 const mismatch=db.prepare(`WITH actual AS (SELECT style,sum(visible) n,sum(decision IS NULL) p FROM finds GROUP BY style)
 SELECT 1 FROM actual FULL JOIN totals USING(style) WHERE n IS NOT count OR p IS NOT pending LIMIT 1`).get();
 if(!ok||mismatch)parentPort.postMessage({failed:true});
 else {
   const groups={};
   for(const r of db.prepare(`SELECT style,category,min(id) a,max(id) b,count(*) n FROM finds
      WHERE visible=1 AND fingerprint IS NOT NULL GROUP BY style,category,fingerprint HAVING count(*)>1 ORDER BY max(seq) DESC`).iterate()){
     const group=groups[r.style]??={total:0,pairs:[]};
     group.total++;
     if(group.pairs.length<8)group.pairs.push({key:r.category,a:r.a,b:r.b,n:r.n});
   }
   parentPort.postMessage({groups});
 }
}finally{db.close()}
