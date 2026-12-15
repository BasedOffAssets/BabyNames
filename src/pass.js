"use strict";
const destinations = ["Home", "Wardrobe", "Studio", "Vault", "Collection"];
function destination(value) {
  return destinations.includes(value) && value !== "Home"
    ? "/studio#" + value.toLowerCase()
    : "/studio";
}
const picker =
  '<fieldset class="dest"><legend>Open after sign-in</legend>' +
  destinations
    .map(
      (item, i) =>
        '<label><input type="radio" name="start" value="' +
        item +
        '" ' +
        (i === 0 ? "checked" : "") +
        "><span>" +
        (item === "Vault" ? "Discover" : item) +
        "</span></label>",
    )
    .join("") +
  "</fieldset>";
const patches = [
  ["star", "Star", "★"],
  ["heart", "Heart", "♥"],
  ["club", "Club badge", "LKR®"],
  ["bolt", "Lightning", "ϟ"],
  ["smile", "Smiley", "☻"],
];
const tray =
  '<fieldset class="patches"><legend>Sticker pack</legend>' +
  patches
    .map(
      ([id, name, symbol]) =>
        '<label><input type="checkbox" aria-label="' +
        name +
        '" id="pin-' +
        id +
        '"><span class="patch ' +
        id +
        '">' +
        symbol +
        "</span></label>",
    )
    .join("") +
  '<button class="tune" type="button" aria-expanded="false" aria-controls="decor" title="Customise door">✎</button></fieldset><div id="decor" hidden><label>Finish<select id="finish"><option>Enamel</option><option>Steel</option><option>Carbon</option><option>Pearl</option></select></label><label>Hardware<select id="hardware"><option>Chrome</option><option>Black</option><option>Brass</option></select></label><label>Letters<input maxlength="9" id="letters" placeholder="LKR"></label><label>Locker number<input id="numberplate" maxlength="4" placeholder="07"></label><label>Size<input id="size" type="range" min="65" max="150"></label><label>Rotate<input id="tilt" type="range" min="-90" max="90"></label><button type="button" id="plain">Reset</button><label class="pinPhoto">Pin a public photo<input type="file" id="photo7" accept="image/png,image/jpeg,image/webp"></label><button type="button" id="unpin">Remove photo</button><small>Anyone on this browser can see pinned photos before sign-in. Photos stay on this device.</small><small>Tap a sticker to add or remove it. Drag it on the locker. Decorations stay in this browser.</small></div>';
const stickers =
  '<div class="stickers" aria-hidden="true">' +
  patches
    .map(
      ([id, name, symbol]) =>
        '<span class="patch ' + id + '">' + symbol + "</span>",
    )
    .join("") +
  "</div>";
const day = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "2-digit",
  month: "short",
  timeZone: "Europe/London",
});
function ticket() {
  return (
    '<div class="ticket"><span>DAY PASS <b id="arrival">01 / HOME</b></span><time>' +
    day.format(new Date()) +
    "</time><i></i><em>ACCESS GRANTED</em></div>"
  );
}
module.exports = { destination, picker, tray, stickers, ticket };
