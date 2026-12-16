"use strict";
const origin="https://cf-st.sc-cdn.net/3d/render/";
const pattern=/^https:\/\/cf-st\.sc-cdn\.net\/3d\/render\/([1-9]\d{0,14})-(\d{1,24}_\d{1,10}-s\d{1,3}-v\d{1,3}\.webp)(?:\?([a-zA-Z0-9=&._%-]*))?$/;
export function selfieRender(input, replacement, full=false) {
  if(typeof input!=="string" || input.length>4096)return null;
  const first=input.trim().split(/[\s,]+/)[0];
  const match=pattern.exec(first);
  if(!match)return null;
  const id=replacement??match[1];
  if(typeof id!=="string"||!/^[1-9]\d{0,14}$/.test(id))return null;
  const ua=new URLSearchParams(match[3]||"").get("ua");
  const suffix=(full?"?":"?trim=circle&")+"scale=1&ua="+(ua&&/^\d{1,3}$/.test(ua)?ua:"2");
  return {id,url:origin+id+"-"+match[2]+suffix};
}
