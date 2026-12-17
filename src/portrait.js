"use strict";
const art = require("../studio/dist/portrait.json");
let seq = 0;
function unique(template) {
  return template.replaceAll("lockerArtId", "lockerArt"+(++seq)+"x");
}
function decorate(html, style) {
  if (!style) return html;
  const template = Object.hasOwn(art,style.frame) ? art[style.frame] : art.Bare;
  return unique(template).replace("INSERT_FACE", () => html);
}
function banner(style) {
  return unique(Object.hasOwn(art,style?.scene) ? art[style.scene] : art.Vice);
}
module.exports={decorate,banner};
