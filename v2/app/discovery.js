// One category + ID per entry. Observing a number never means ownership.
export function makeIndex(catalog,extra,groups,sources,badges){
 const categories=new Set(Object.keys(groups).filter(k=>Object.hasOwn(catalog,k)));
 const known=new Set(),seen=new Map(),added={},rows=[];
 let checked=0,duplicates=0,invalid=0,total=0;
 const jobs=[];
 for(const [source,fields] of sources){
  for(const [k,values] of Object.entries(fields||{})){
   if(!categories.has(k))continue;
   const list=Array.isArray(values)?values:[values];
   total+=list.length;jobs.push({source,k,list});
  }
 }
 for(const k of categories)for(const n of [...catalog[k],...(extra[k]||[])])known.add(k+":"+n);
 let j=0,i=0;
 function step(limit=512){
  while(j<jobs.length&&limit>0){
   const {k,source,list}=jobs[j];
   if(i===list.length){i=0;j++;continue}
   const id=list[i++];checked++;limit--;
   if(!Number.isSafeInteger(id)||id<0||id>2147483647){invalid++;continue}
   const tag=k+":"+id;
   if(seen.has(tag)){duplicates++;seen.get(tag).sources.add(source);continue}
   const fresh=!known.has(tag);
   const entry={tag,k,id,sources:new Set([source]),fresh,badges:badges[tag]||[]};
   seen.set(tag,entry);
   if(fresh){(added[k]||=[]).push(id);rows.push(entry)}
  }
  return {total,checked,duplicates,invalid,unique:seen.size,count:rows.length,done:checked===total};
 }
 return {step,added,rows,seen};
}
