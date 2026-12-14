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
        item +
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
  "</fieldset>";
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
    '<div class="ticket"><span>✳ &nbsp; DAY PASS</span><time>' +
    day.format(new Date()) +
    "</time><i></i></div>"
  );
}
module.exports = { destination, picker, tray, stickers, ticket };
