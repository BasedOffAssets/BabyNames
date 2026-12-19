"use strict";
const fs=require("node:fs"),path=require("node:path"),profiles=require("./profiles"),security=require("./security");
const slots=new Set("hat glasses outfit top bottom outerwear footwear sock bag necklace watch bracelet ring belt accessory".split(" "));
function key(slot,id){
  if(!slots.has(slot)||!/^([1-9]\d{0,9})$/.test(String(id))||Number(id)>2147483647)return null;
  return slot+":"+id;
}

// Accept only explicit purchase evidence from a rejected write. Never infer
// price from a status code, a missing preview, or the last field edited.
function purchase(text,fit){
  if(typeof text!=="string"||text.length>65536)return;
  let data;
  try{data=JSON.parse(text)}catch{return}
  const items=new Set();
  let required=false;
  function match(row){
    const slot=row?.slot??row?.category??row?.option_type??row?.field;
    const id=row?.item_id??row?.option_id??row?.id;
    if(!["number","string"].includes(typeof id))return;
    const k=key(slot,id);
    if(k&&fit[slot]===Number(id))items.add(k);
  }
  function read(row){
    if(!row||typeof row!=="object")return;
    const code=row.code??row.error_code??row.errorCode??row.error;
    if(row.purchase_required!==true&&row.purchaseRequired!==true&&
       !(typeof code==="string"&&/^(?:ITEM_|FASHION_ITEM_|BITMOJI_ITEM_)?PURCHASE_REQUIRED$/i.test(code)))return;
    required=true;
    match(row);
    match(row.item);
    match(row.details);
    if(Array.isArray(row.paid_items))row.paid_items.forEach(match);
  }
  read(data);read(data?.error);
  // Per-item flags are safe even when other items in the same response are free.
  for(const rows of [data?.items,data?.error?.items])if(Array.isArray(rows))rows.forEach(read);
  if(Array.isArray(data?.errors))data.errors.forEach(read);
  if(required)return [...items];
}

function file(shared){
  return shared?path.join(process.env.DATA_DIR||"/data","paid-catalogue.json"):
    path.join(profiles.directory(),"paid-personal.json");
}
function load(shared){
  try{
    const rows=JSON.parse(fs.readFileSync(file(shared),"utf8"));
    if(!rows||typeof rows!=="object"||Array.isArray(rows))throw Error("Invalid price labels");
    return rows;
  }catch(e){if(e.code!=="ENOENT")throw e;return {}}
}
function list(style){
  const result={};
  for(const shared of [true,false]){
    for(const [k,value] of Object.entries(load(shared))){
      if(!k.startsWith(style+":"))continue;
      const item=k.slice(style.length+1);
      if(key(...item.split(":"))!==item)continue;
      // The owner can manage a shared label even if they also marked it privately.
      if(result[item]==="catalogue"&&profiles.id()==="main")continue;
      if(value==="catalogue"||value==="personal"||value==="purchase")result[item]=value;
    }
  }
  return result;
}
function update(style,keys,source,shared=false){
  if(!/^\d{1,3}-\d{1,3}$/.test(style)||keys.some(k=>!k||key(...k.split(":"))!==k))throw Error("Invalid price label");
  const rows=load(shared);
  for(const item of keys){
    const k=style+":"+item;
    if(source)rows[k]=source;
    else delete rows[k];
  }
  if(Object.keys(rows).length>(shared?50000:5000))throw Error("Price label limit");
  security.atomic(file(shared),rows);
}
module.exports={key,purchase,list,update};
