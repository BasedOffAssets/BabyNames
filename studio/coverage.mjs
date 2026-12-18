// Each checkpoint position belongs to one category. A partial final ID is
// included only for the categories actually visited.
export function coverage(rows,key,first,last){
 const ranges=[];
 for(const r of rows){
   const i=r.keys.indexOf(key);
   if(i<0||r.pos<=i)continue;
   const a=Math.max(first,r.first),b=Math.min(last,r.first+Math.floor((r.pos-1-i)/r.keys.length));
   if(a<=b)ranges.push([a,b]);
 }
 const merged=[];
 for(const [a,b] of ranges.sort((x,y)=>x[0]-y[0])){
   const prev=merged.at(-1);
   if(prev&&a<=prev[1]+1)prev[1]=Math.max(prev[1],b);
   else merged.push([a,b]);
 }
 const count=merged.reduce((n,[a,b])=>n+b-a+1,0);
 const gap=merged[0]?.[0]===first?merged[0][1]+1:first;
 return {merged,count,gap:gap<=last?gap:null};
}
