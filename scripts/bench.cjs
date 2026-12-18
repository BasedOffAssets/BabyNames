const jobs=require('../src/scan-job'), fs=require('fs'),os=require('os')
;(async()=>{for(let j=0;j<5;j++){
const d=fs.mkdtempSync(os.tmpdir()+'/bench-');let calls=0;
const runner=jobs.create({keys:()=>['hat'],check:async()=>{calls++;return {status:'miss',classification:'invalid'}}},d)
const t=performance.now()
runner.command(new URLSearchParams({action:'start',style:'1-5',scope:'hat',first:12000001,length:200}),()=>true)
while(runner.status().running)await new Promise(r=>setTimeout(r,2))
require('node:assert/strict').equal(calls,200);console.log(calls,Math.round(performance.now()-t),runner.status().job?.pos)
runner.close();fs.rmSync(d,{recursive:true,force:true})
}})()
