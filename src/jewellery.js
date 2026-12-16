const jewels={
  earringL_lobe1:["Left ear",2,4],earringR_lobe1:["Right ear",11,4],
  nosering_septum:["Septum",29,1],nosering_nostrilL:["Left nostril",27,2],
  nosering_nostrilR:["Right nostril",27,2],tonguering_mid:["Tongue",40,1],
};
for(const [side,name] of [["L","Left"],["R","Right"]]){
  for(const pos of [1,2])jewels["mouthring_bottomRing"+pos+side]=[name+" lip "+pos,38,1];
  for(const pos of ["A","B","C"])for(const half of ["Top","Bottom"])
    jewels["browring"+side+"_"+pos+half]=[name+" brow "+pos+" · "+half.toLowerCase(),32,1];
}
const jewelleryFields=Object.entries(jewels).flatMap(([k,[,,count]])=>[k,...Array.from({length:count},(_,i)=>k+"_tone"+(i+1))]);
module.exports={jewels,jewelleryFields};
