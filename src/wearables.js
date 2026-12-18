"use strict";
const dress=10000329;
const fabric=[6515283,13875077,6515283,6515283,6515283,11112272,6515283,6515283,3098958,6515283];
const separates=["top","bottom","footwear","outerwear","sock"];
const tinted=[...separates,"hat","glasses","bag"];
function clearTones(fit,key){
 for(const field of Object.keys(fit))if(field.startsWith(key+"_tone")&&/^\d+$/.test(field.slice(key.length+5)))delete fit[field];
}
// Older Locker builds populated every unknown garment channel with this
// placeholder. Never remove it based on colour alone or without a review.
function uniformFabric(fit,key){
 if(!separates.includes(key)||!(fit[key]>0))return false;
 for(let i=1;i<=(key==="sock"?4:10);i++)if(fit[key+"_tone"+i]!==0xf4f3ed)return false;
 return true;
}
function activeFit(fit){
 const result={...fit};
 if(result.clothing_type===1)delete result.outfit;
 if(result.clothing_type===3 && result.outfit>=0){
   for(const k of separates){delete result[k];clearTones(result,k)}
   delete result.is_tucked;
 }
 return result;
}
function mergeFit(base,edits){
 const result={...base};
 for(const key of tinted)if(Object.hasOwn(edits,key)&&edits[key]!==base[key])clearTones(result,key);
 Object.assign(result,edits);
 // -1 on a garment colour means return control to Bitmoji. Do not send a
 // negative RGB value, or merge the old placeholder back into the payload.
 for(const key of separates)for(let i=1;i<=(key==="sock"?4:10);i++){
   const field=key+"_tone"+i;
   if(edits[field]===-1)delete result[field];
 }
 if(edits.clothing_type===1||edits.outfit===-1){
   delete result.outfit;
 }else if(edits.outfit>=0||edits.clothing_type===3){
   for(const k of separates){delete result[k];clearTones(result,k)}
   delete result.is_tucked;
 }
 return result;
}
module.exports={uniformFabric,activeFit,dress,fabric,clearTones,mergeFit};
