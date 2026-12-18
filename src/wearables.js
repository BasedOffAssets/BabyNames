"use strict";
const dress=10000329;
const fabric=[6515283,13875077,6515283,6515283,6515283,11112272,6515283,6515283,3098958,6515283];
const separates=["top","bottom","footwear","outerwear","sock"];
const tinted=[...separates,"hat","glasses","bag"];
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
module.exports={dress,fabric,clearTones,mergeFit};
