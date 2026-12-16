"use strict";
// Only ASCII input is folded. Unicode folding can otherwise turn lookalikes into valid letters.
const reserved=new Set(("main admin administrator owner root system support staff moderator moderation mod official locker security help contact account accounts api auth login signin signup join logout register recover settings studio friends privacy cookies terms undefined null true false nan infinity then prototype constructor proto tostring tolocalestring valueof hasownproperty isprototypeof propertyisenumerable definegetter definesetter lookupgetter lookupsetter").split(" "));
function parse(input,admin=false){
  if(typeof input!=="string" || !/^[a-zA-Z0-9_]+$/.test(input))return null;
  // Bound the admin input for storage, QR and request size, separately from the member policy.
  if(admin ? input.length>128 : input.length<3 || input.length>32)return null;
  const name=input.toLowerCase(),compact=name.replaceAll("_","");
  if(!compact||reserved.has(compact)||(!admin && /^0*1$/.test(compact)))return null;
  return name;
}
module.exports={parse};
