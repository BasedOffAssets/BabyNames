"use strict";
const rooms = ["Home", "Wardrobe", "Studio", "Discover", "Collection"];
const covers = [
  ["Solar", "✦", "-12deg", "#ffed34", "#bd8e00", "01"],
  ["Orbit", "☾", "10deg", "#c2acff", "#7152dc", "02"],
  ["Tidal", "≈", "-18deg", "#94eaff", "#2888d6", "03"],
  ["Bloom", "✿", "7deg", "#ffb2d9", "#e74083", "04"],
  ["Circuit", "↯", "-7deg", "#cafd63", "#62af22", "05"],
];
function editions() {
  const deck = covers;
  return deck
    .map(
      ([name, icon, angle, colour, edge, id], i) => `
 <input type="radio" name="edition" class="edition" aria-label="${name} locker" id="edition${id}" ${i === 0 ? "checked" : ""}>
 <section class="print" style="--paper:${colour};--edge:${edge};--angle:${angle}">
 <div class="wall" aria-hidden="true">
 <div class="neighbour left"></div><div class="neighbour right"></div>
 <div class="interior">
 <div class="cabinet"><div class="tube"></div>${i === 1 ? '<div class="hanger"></div>' : ""}
 <div class="roomArt r${i}"><strong>${["LOCKER", "KIT", "FLASH", "INDEX", "LKR®"][i]}</strong><b>${["07", "02", "✦", "✳", "★"][i]}</b></div>
 <div class="shelf"><i></i><i></i></div></div></div>
 <div class="door">
 <div class="vents"></div><div class="plate">LKR – ${id}</div>
 <i class="metalPull"></i><i class="hinge"></i><div class="dial"><div class="wheel">${Array.from({ length: 10 }, (_, n) => '<i style="--r:' + 36 * n + 'deg">' + n * 5 + "</i>").join("")}<b>LKR</b></div></div>
 <div class="sticker">${rooms[i].toUpperCase()}</div><div class="seal">${icon}</div><div class="vents end"></div>
 </div></div>
 <div class="editionLabel">LKR® &nbsp; / &nbsp; ${name} · ${id}</div>
 <div class="picker">
 <label for="edition${deck[(i + deck.length - 1) % deck.length][5]}" aria-label="Previous locker" title="Previous locker">←</label>
 <span>0${i + 1} / 0${deck.length}</span>
 <label for="edition${deck[(i + 1) % deck.length][5]}" aria-label="Next locker" title="Next locker">→</label>
 </div></section>`,
    )
    .join("");
}
editions.margins = require("./margins")(covers);
module.exports = editions;
