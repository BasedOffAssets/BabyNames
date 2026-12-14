"use strict";
const { randomInt } = require("node:crypto");
const covers = [
  ["Solar", "✦", "-12deg", "#ffed34", "#bd8e00", "01"],
  ["Orbit", "☾", "10deg", "#c2acff", "#7152dc", "02"],
  ["Tidal", "≈", "-18deg", "#94eaff", "#2888d6", "03"],
  ["Bloom", "✿", "7deg", "#ffb2d9", "#e74083", "04"],
  ["Circuit", "↯", "-7deg", "#cafd63", "#62af22", "05"],
];
function editions() {
  const deck = [...covers];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck
    .map(
      ([name, icon, angle, colour, edge, id], i) => `
 <input type="radio" name="edition" class="edition" aria-label="${name} locker" id="edition${id}" ${i === 0 ? "checked" : ""}>
 <section class="print" style="--paper:${colour};--edge:${edge};--angle:${angle}">
 <div class="wall" aria-hidden="true">
 <div class="interior">
 <div class="cabinet"><div class="tube"></div><div class="hanger"></div>
 <div class="jersey"><strong>LOCKER</strong><b>03</b></div>
 <div class="shelf"><i></i><i></i></div></div></div>
 <div class="door">
 <div class="vents"></div><div class="plate">LKR – ${id}</div>
 <div class="dial"><div class="wheel">${Array.from({ length: 10 }, (_, n) => '<i style="--r:' + 36 * n + 'deg">' + n * 5 + "</i>").join("")}<b>LKR</b></div></div>
 <div class="sticker">${name.toUpperCase()}</div><div class="seal">${icon}</div><div class="vents end"></div>
 </div></div>
 <div class="editionLabel">LKR® &nbsp; / &nbsp; ${name}</div>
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
