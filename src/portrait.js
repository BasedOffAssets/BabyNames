"use strict";
const art = require("../studio/dist/portrait.json");
const {decode}=require("../studio/atelier");
const cache=new Map();
function generated(code,frame){
  const key=(frame?"f":"s")+code;
  if(!cache.has(key)){
    const {Frame,Scene}=require("../studio/dist/portrait.cjs");
    const {createElement}=require("react");
    const {renderToStaticMarkup}=require("react-dom/server");
    const node=frame?createElement(Frame,{frame:code,children:"INSERT_FACE"}):createElement(Scene,{scene:code});
    if(cache.size>=64)cache.delete(cache.keys().next().value);
    cache.set(key,renderToStaticMarkup(node,{identifierPrefix:"lockerArtId"}));
  }
  return cache.get(key);
}
let seq = 0;
function unique(template) {
  return template.replaceAll("lockerArtId", "lockerArt"+(++seq)+"x");
}
function decorate(html, style) {
  if (!style) return html;
  const template = decode(style.frame)?generated(style.frame,true):Object.hasOwn(art,style.frame) ? art[style.frame] : art.Bare;
  return unique(template).replace("INSERT_FACE", () => html);
}
function banner(style) {
  return unique(decode(style?.scene)?generated(style.scene,false):Object.hasOwn(art,style?.scene) ? art[style.scene] : art.Vice);
}
module.exports={decorate,banner};

// Run before admitting a recipe to the queue. Both renderers share fixed
// coordinate systems and animation classes tested across the full motif list.
module.exports.validateSet=function(code){
 if(!decode(code))return false;
 const scene=generated(code,false),frame=generated(code,true);
 return scene.includes('viewBox="0 0 500 160"')&&frame.includes('viewBox="-70 -70 140 140"')&&
  frame.includes("INSERT_FACE")&&scene.includes("surf27")&&frame.includes("spin29")&&
  [scene,frame].every(svg=>svg.length<32000&&(svg.match(/<\w/g)||[]).length<230&&
   !/NaN|Infinity|undefined/.test(svg)&&[...svg.matchAll(/url\(#([^)]+)\)/g)].every(m=>svg.includes('id="'+m[1]+'"')));
};
