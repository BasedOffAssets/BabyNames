// Offline only: node scripts/quality.cjs sample|score|validation < records.json
// Source rows {category,id,style,set:"found"|"excluded"|"control"}.
// Label the review sheet by hand with "changed", "fallback" or "unanswered".
// Export the holdout once. Never tune on the validation sheet.
const fs=require("node:fs"), crypto=require("node:crypto");
const categories=["hat","top","bottom","footwear","outfit"];
const sets=["found","excluded","control"];
function sample(rows,limit=20){
 const review=[],validation=[],seen=new Map();
 for(const r of rows){
   if(!categories.includes(r.category)||!sets.includes(r.set)||!Number.isSafeInteger(r.id)||!/^\d+-\d+$/.test(r.style))throw Error("Invalid sample row");
   const key=[r.category,r.style,r.id].join("/");
   if(seen.has(key))throw Error("Repeated item across samples");
   seen.set(key,{category:r.category,style:r.style,id:r.id,set:r.set,hash:crypto.createHash("sha256").update(key).digest("hex")});
 }
 const ordered=[...seen.values()].sort((a,b)=>a.hash.localeCompare(b.hash));
 for(const set of sets){
   const groups=categories.map(k=>ordered.filter(x=>x.set===set&&x.category===k));
   const n=Math.min(limit,...groups.map(g=>Math.floor(g.length/2)));
   if(!n)throw Error("Need at least two "+set+" rows per category for independent review and validation");
   for(const g of groups)g.slice(0,n*2).forEach(({hash,...r},i)=>(i<n?review:validation).push(r));
 }
 return {review,validation};
}
function score(rows){
 const out=[];
 for(const category of categories)for(const set of sets){
   const group=rows.filter(r=>r.category===category&&r.set===set);
   const count=label=>group.filter(r=>r.label===label).length;
   const changed=count("changed"),fallback=count("fallback"),reviewed=changed+fallback;
   out.push({category,set,reviewed,changed,fallback,unanswered:group.length-reviewed,
     precision:set==="found"&&reviewed?changed/reviewed:null,
     missed:set==="excluded"?changed:undefined,restored:set==="excluded"?group.filter(r=>r.label==="changed"&&r.restored===true).length:undefined});
 }
 return out;
}
if(require.main===module){
 const data=JSON.parse(fs.readFileSync(0,"utf8")),mode=process.argv[2];
 console.log(JSON.stringify(mode==="sample"?sample(data):score(mode==="validation"?data.validation:data.review),null,2));
}
module.exports={sample,score};
