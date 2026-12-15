// 10 drawing units per mm. The 63 × 88 mm print sits inside a standard-size clear holder.
const safe = (value) =>
  String(value)
    .replace(/[\u0000-\u001f]/g, " ")
    .replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const grades = [
  "",
  "POOR",
  "FAIR",
  "VERY GOOD",
  "VG +",
  "EXCELLENT",
  "EX +",
  "NEAR MINT",
  "NM +",
  "MINT",
  "GEM MINT",
];
export function holder(seal, serial, series) {
  const ink = /^#[0-9a-f]{6}$/i.test(seal.ink) ? seal.ink : "#ffe093";
  const text = (x, y, size, value, width, weight = 700, anchor = "start") => {
    const chars = Array.from(String(value)).length;
    return `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="Arial,sans-serif" font-weight="${weight}" font-size="${size}" ${chars * size * 0.63 > width ? 'textLength="' + width + '" lengthAdjust="spacingAndGlyphs"' : ""}>${safe(value)}</text>`;
  };
  const bars = Array.from(String(seal.code))
    .map(
      (c, i) =>
        '<path d="M' +
        (84 + i * 13) +
        ' 244v38" stroke="#161719" stroke-width="' +
        (2 + (c.charCodeAt(0) % 7)) +
        '"/>',
    )
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1605" height="2715" viewBox="0 0 802.5 1357.5">
 <defs>
 <linearGradient id="edge" x2=".38" y2="1"><stop stop-color="#fff"/><stop offset=".16" stop-color="#93a6b1"/><stop offset=".31" stop-color="#fff"/><stop offset=".52" stop-color="#456070"/><stop offset=".78" stop-color="#d2e0e4"/><stop offset=".91" stop-color="#8595a1"/><stop offset="1" stop-color="white"/></linearGradient>
 <linearGradient id="glass" x2=".95" y2=".35"><stop stop-color="#ebfaff" stop-opacity=".62"/><stop offset=".09" stop-color="#b4c8d0" stop-opacity=".18"/><stop offset=".35" stop-color="#fff" stop-opacity=".49"/><stop offset=".5" stop-color="#e5f3ff" stop-opacity=".22"/><stop offset=".92" stop-color="#9daeb6" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity=".58"/></linearGradient>
 <linearGradient id="foil" x2=".62" y2="1"><stop stop-color="${ink}"/><stop offset=".4" stop-color="#b8fff6"/><stop offset=".56" stop-color="#f0c9fd"/><stop offset=".7" stop-color="white"/><stop offset="1" stop-color="${ink}"/></linearGradient>
 <pattern id="ribs" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 0v6" stroke="#fff" stroke-opacity=".42" stroke-width="2"/></pattern>
 </defs>
 <rect x="7" y="7" width="788" height="1343" rx="34" fill="url(#glass)" stroke="url(#edge)" stroke-width="13"/>
 <rect x="21" y="21" width="760" height="1315" rx="24" fill="none" stroke="#13212d" stroke-opacity=".5" stroke-width="4"/>
 <rect x="28" y="28" width="746" height="1301" rx="20" fill="none" stroke="url(#ribs)" stroke-width="11"/>
 <rect x="42" y="44" width="718" height="282" rx="13" fill="#141922" stroke="url(#edge)" stroke-width="11"/>
 <rect x="52" y="54" width="698" height="262" rx="4" fill="#bc1634"/>
 <rect x="66" y="68" width="670" height="234" fill="#f8f7f1"/>
 <g fill="#15171a">
 ${text(82, 111, 33, "LOCKER • MOTOR CLUB", 480)}
 ${text(82, 155, 37, (seal.title || series).toUpperCase(), 464)}
 ${text(82, 194, 29, series.toUpperCase() + " / " + seal.metal.toUpperCase(), 465, 500)}
 ${text(720, 109, 31, "#" + serial, 152, 700, "end")}
 ${text(720, 149, 28, grades[seal.grade], 162, 700, "end")}
 ${text(720, 224, 82, seal.grade, 145, 900, "end")}
 ${bars}
 <rect x="355" y="229" width="91" height="59" rx="7" fill="url(#foil)" stroke="#777"/>
 ${text(400, 272, 35, "LKR", 79, 900, "middle")}
 ${text(718, 254, 21, "PERSONAL GRADE", 245, 700, "end")}
 ${text(718, 283, 21, seal.code, 255, 700, "end")}
 </g>
 <rect x="60" y="349" width="682" height="932" rx="28" fill="url(#ribs)" stroke="url(#edge)" stroke-width="9"/>
 <rect x="78" y="367" width="646" height="896" rx="22" fill="#17212b" stroke="#ebfaff" stroke-width="4"/>
 <path d="M99 363H703M99 1267H703" stroke="${ink}" stroke-width="4"/>
 <g fill="#fff" opacity=".73">${text(401, 1320, 22, "L  O  C  K  E  R      /      0  3", 375, 800, "middle")}</g>
 </svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
export async function encapsulate(card, seal, serial, series) {
  const shell = new Image();
  shell.src = holder(seal, serial, series);
  await shell.decode();
  const out = document.createElement("canvas");
  out.width = 1605;
  out.height = 2715;
  const c = out.getContext("2d");
  c.drawImage(shell, 0, 0);
  c.save();
  c.beginPath();
  c.roundRect(172, 750, 1260, 1760, 38);
  c.clip();
  c.drawImage(card, 172, 750, 1260, 1760);
  const shine = c.createLinearGradient(0, 0, 1350, 500);
  for (const [p, v] of [
    [0, "#fff0"],
    [0.35, "#fff0"],
    [0.4, "#ffffff32"],
    [0.45, "#fff0"],
    [1, "#fff0"],
  ])
    shine.addColorStop(p, v);
  c.fillStyle = shine;
  c.fillRect(0, 0, out.width, out.height);
  c.restore();
  return out;
}
