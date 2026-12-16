"use strict";
// Confirmed builder slots, preserving the case used by Bitmoji.
const silver=14027008;
const studs={
  earringL_lobe1:[2,16763909,16775671,16774126,12174536],
  earringR_lobe1:[11,15855859,15855859,15855859,15855859],
  nosering_septum:[29,silver],tonguering_mid:[40,silver]
};
for(const side of ["L","R"]){
  studs["nosering_nostril"+side]=[27,silver,silver];
  for(const n of [1,2])studs["mouthring_bottomRing"+n+side]=[38,silver];
  for(const pos of ["A","B","C"])for(const end of ["Top","Bottom"])
    studs["browring"+side+"_"+pos+end]=[32,silver];
}
const dress=10000329;
const fabric=[6515283,13875077,6515283,6515283,6515283,11112272,6515283,6515283,3098958,6515283];
const jewellery=Object.keys(studs);
const fields=new Set(jewellery.flatMap(k=>studs[k].map((_,i)=>i?k+"_tone"+i:k)));
const separates=["top","bottom","footwear","outerwear","sock"];
const tinted=[...separates,"hat","glasses","bag",...jewellery];
function clearTones(fit,key){
 for(const field of Object.keys(fit))if(field.startsWith(key+"_tone")&&/^\d+$/.test(field.slice(key.length+5)))delete fit[field];
}
function mergeFit(base,edits){
 const result={...base};
 for(const key of tinted)if(Object.hasOwn(edits,key)&&edits[key]!==base[key])clearTones(result,key);
 Object.assign(result,edits);
 if(edits.clothing_type===1||edits.outfit===-1){
   delete result.outfit;
 }else if(edits.outfit>=0||edits.clothing_type===3){
   for(const k of separates){delete result[k];clearTones(result,k)}
   delete result.is_tucked;
 }
 return result;
}
module.exports={studs,jewellery,fields,dress,fabric,clearTones,mergeFit};
