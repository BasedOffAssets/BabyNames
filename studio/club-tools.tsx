import { storageStyle } from "./account";
import { useState, useEffect, useRef } from "react";
import { live, request } from "./account";
import {
  src,
  dna,
  resolveLook,
  presets,
  canon,
  clean,
  slots,
  match,
} from "./model";
import { cleanBinder } from "../src/binder-data";
const editionKey = "locker.editions.1." + storageStyle;
const prefKey = "locker.club.1." + storageStyle;
const finishes = ["Signal", "Titanium", "Orchid", "Lagoon"];
const paints = ["#ffeb1a", "#d4dbdf", "#e0baff", "#8ef5d3"];
const layouts = ["Track", "Mirror", "Billboard"];
const fonts = ["Anton", "Manrope Variable", "Georgia"];
const stamps = ["None", "★", "✦", "03", "L"];
const lights = ["Studio", "Warm", "Mono", "Violet"];
const filters = [
  "none",
  "sepia(36%) saturate(135%)",
  "grayscale(100%)",
  "hue-rotate(32deg) saturate(120%)",
];
const read = (k, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(k) || "null") ?? fallback;
  } catch {
    return fallback;
  }
};
const packList = () => {
  const packs = read(editionKey, []);
  return Array.isArray(packs) ? packs : [];
};
export function preferences() {
  const p = read(prefKey, null);
  return Array.isArray(p?.pins) && p.designs && typeof p.designs === "object"
    ? p
    : { pins: [], finish: 0, room: 0, designs: {} };
}
function atmosphere(data = read("locker.fx.2."+storageStyle, {})) {
  return {
    theme: [0, 1, 2].includes(data.theme) ? data.theme : 0,
    buzz: data.buzz === true,
    cursor: data.cursor === true,
  };
}
export function savePrefs(p) {
  localStorage.setItem(prefKey, JSON.stringify(p));
}
export function seasonal(date) {
  const d = new Date(date),
    m = d.getUTCMonth(),
    n = Math.floor(+d / 86400000);
  return {
    season: ["Winter", "Spring", "Summer", "Autumn"][
      Math.floor(((m + 1) % 12) / 3)
    ],
    special: d.getUTCDay() === 0,
    layout: n % 3,
    day: n,
  };
}
export function showroom(s, p, day) {
  const saved = s.saved;
  const pins = p.pins
    .map((id) => saved.find((l) => dna(l.v) === id))
    .filter(Boolean);
  const out = [...pins];
  for (const list of [saved, presets]) {
    const pool = list.filter((l) => !pins.includes(l));
    for (let j = 0; j < pool.length && out.length < 4; j++) {
      const l = pool[(day + j) % pool.length];
      if (!out.some((x) => canon(x.v) === canon(l.v))) out.push(l);
    }
  }
  return out;
}
export function saveFile(blob, name) {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(blob);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 15000);
}
async function png(canvas, name) {
  const b = await new Promise<Blob | null>((r) => canvas.toBlob(r));
  if (!b) throw Error("Could not encode the picture");
  saveFile(b, "Locker-" + name + ".png");
}
async function image(url) {
  const im = new Image();
  im.referrerPolicy = "no-referrer";
  im.src = url;
  await im.decode();
  return im;
}
async function photo(v, r) {
  const url = URL.createObjectURL(
    await (await request("photo", v, { rotation: String(r) })).blob(),
  );
  try {
    return await image(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}
function draw(c, im, x, y, h, light = 0) {
  c.save();
  c.filter = filters[light];
  const w = (h * im.naturalWidth) / im.naturalHeight;
  c.drawImage(im, x - w / 2, y, w, h);
  c.restore();
}
function text(c, value, x, y, size, width, font = 0) {
  c.font = (font === 1 ? "800 " : "400 ") + size + 'px "' + fonts[font] + '"';
  c.fillText(value, x, y, width);
}
function compose(c, d, issue, im, bg) {
  const { season, special } = seasonal(issue.date);
  const mirror = d.layout === 1,
    wide = d.layout === 2;
  const x = mirror ? 1130 : 70;
  const grad = c.createLinearGradient(0, 0, 1200, 750);
  grad.addColorStop(0, d.ink);
  grad.addColorStop(1, issue.colors[1]);
  c.fillStyle = grad;
  c.fillRect(0, 0, 1200, 750);
  c.save();
  if (bg) {
    c.globalAlpha = 0.36;
    c.drawImage(bg, 0, 0, 1200, 750);
    c.globalAlpha = 1;
  }
  c.strokeStyle = "#15151524";
  c.lineWidth = 3;
  c.save();
  c.fillStyle = "#ffffff77";
  for (let i = 0; i < 56; i++) {
    const x = (i * 173) % 1200,
      y = (i * 113) % 689;
    if (season === "Winter") {
      c.fillRect(x - 5, y, 14, 3);
      c.fillRect(x, y - 5, 3, 14);
    }
    if (season === "Spring") {
      c.beginPath();
      c.ellipse(x, y, 12, 4, -0.9, 0, Math.PI * 2);
      c.fill();
    }
    if (season === "Summer") {
      c.beginPath();
      c.arc(x, y, 6, 0, Math.PI * 2);
      c.fill();
    }
    if (season === "Autumn") {
      c.fillRect(x, y, 30, 4);
    }
  }
  c.restore();
  for (let i = 1; i <= 32; i++) {
    c.beginPath();
    if (wide) {
      c.moveTo(i * 50, 0);
      c.lineTo(i * 50 - 350, 750);
    } else c.arc(mirror ? 325 : 875, 370, i * 23, 0, Math.PI * 2);
    c.stroke();
  }
  c.restore();
  c.fillStyle = "#111";
  c.textAlign = mirror ? "right" : "left";
  text(
    c,
    "LKR    /    " +
      season.toUpperCase() +
      "    " +
      issue.date +
      "    " +
      (special ? "SUNDAY SPECIAL" : "MOTOR CLUB"),
    x,
    66,
    24,
    620,
    1,
  );
  if (wide) {
    c.textAlign = "center";
    text(c, d.one.toUpperCase(), 600, 345, 295, 1100, d.font);
  }
  const cx = (wide ? 600 : mirror ? 335 : 865) + d.x;
  draw(c, im, cx, wide ? 138 : 72, d.zoom, d.light);
  c.fillStyle = "#111";
  if (!wide) text(c, d.one.toUpperCase(), x, 327, 213, 563, d.font);
  text(
    c,
    d.two.toUpperCase(),
    wide ? 600 : x,
    wide ? 663 : 532,
    wide ? 236 : 211,
    wide ? 1040 : 563,
    d.font,
  );
  if (d.stamp) {
    c.save();
    c.translate(d.sx, d.sy);
    c.rotate(-0.24);
    c.fillStyle = "#fff";
    c.strokeStyle = "#111";
    c.lineWidth = 7;
    c.beginPath();
    for (let i = 0; i < 28; i++) {
      const t = (Math.PI * i) / 14,
        r = i % 2 ? 69 : 82;
      c.lineTo(Math.cos(t) * r, Math.sin(t) * r);
    }
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = "#111";
    c.textAlign = "center";
    text(c, stamps[d.stamp], 0, 28, 80, 100);
    c.restore();
  }
  c.fillStyle = "#111";
  c.fillRect(0, 689, 1200, 61);
  c.fillStyle = "#fff";
  c.textAlign = "left";
  text(
    c,
    "LOCKER    /    " +
      issue.date.replaceAll("-", "   ") +
      "      +      " +
      layouts[d.layout].toUpperCase(),
    54,
    729,
    23,
    800,
    1,
  );
  for (let i = 0; i < 39; i++) c.fillRect(902 + i * 6, 705, i % 3 ? 2 : 5, 30);
}
function options(label, list, index, set) {
  return (
    <label>
      {label}
      <select value={index} onChange={(e) => set(+e.target.value)}>
        {list.map((a, i) => (
          <option value={i} key={i}>
            {a}
          </option>
        ))}
      </select>
    </label>
  );
}
function slider(label, min, max, value, set) {
  return (
    <label>
      {label}
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => set(+e.target.value)}
      />
    </label>
  );
}
const angles = Array.from({ length: 8 }, (_, i) => i * 45 + "°");
function strip(c, d, ims) {
  c.fillStyle = "#fffbed";
  c.fillRect(0, 0, 640, 1640);
  for (let i = 0; i < 3; i++) {
    const y = 30 + i * 488;
    c.save();
    c.fillStyle = paints[(d.finish + i) % 4];
    c.fillRect(30, y, 580, 467);
    c.beginPath();
    c.rect(30, y, 580, 467);
    c.clip();
    draw(c, ims[i], 320, y + 13, [440, 880, 1530][d.frames[i]], d.light);
    c.fillStyle = "#111";
    c.fillRect(41, y + 405, 52, 52);
    c.fillStyle = "white";
    text(c, "0" + (i + 1), 48, y + 444, 34, 43);
    c.restore();
  }
  c.fillStyle = "#111";
  text(c, "LOCKER", 30, 1590, 93, 350);
  text(c, "MOTOR CLUB   /   03", 351, 1584, 25, 260, 1);
}
export function Press({ s, issue, p, update, booth, collection, block }) {
  const [saved, notice] = useState("");
  const [d, set] = useState(() =>
    booth
      ? {
          frames: [2, 0, 2],
          angles: [7, 0, 1],
          mouths: [0, 0, 0],
          finish: 0,
          light: 0,
        }
      : {
          one: issue.first,
          two: issue.last,
          layout: seasonal(issue.date).layout,
          font: 0,
          light: 0,
          zoom: 1280,
          x: 0,
          stamp: seasonal(issue.date).special ? 1 : 0,
          sx: 610,
          sy: 550,
          ink: issue.colors[0],
          angle: issue.view,
          ...p.designs[issue.date],
          ...(issue.printed !== undefined && issue.layoutPreview
            ? { angle: issue.view }
            : {}),
        },
  );
  const [error, fail] = useState(""),
    [busy, setBusy] = useState(false),
    [ready, done] = useState(false),
    [frame, choose] = useState(0);
  const ref = useRef(null),
    cache = useRef(new Map());
  const patch = (x) => {
    notice("");
    set((prev) => ({ ...prev, ...x }));
    done(false);
  };
  const mouths = [
    s.v.mouth,
    ...(collection.mouth || []).filter((n) => n >= 0 && n !== s.v.mouth),
  ];
  const shots = booth
    ? d.angles.map((a, i) => [
        d.mouths[i] ? { ...s.v, mouth: mouths[d.mouths[i]] } : s.v,
        a,
      ])
    : [[s.v, d.angle]];
  async function render(out, exporting, valid) {
    const load = (url) => {
      if (!cache.current.has(url)) {
        if (cache.current.size > 14)
          cache.current.delete(cache.current.keys().next().value);
        cache.current.set(
          url,
          image(url).catch((e) => {
            cache.current.delete(url);
            throw e;
          }),
        );
      }
      return cache.current.get(url);
    };
    const imgs = await Promise.all(
      shots.map(([v, a]) => (exporting ? photo(v, a) : load(src(v, a)))),
    );
    const bg =
      !booth && issue.printed
        ? await load("/studio/prints/" + issue.date + ".png")
        : null;
    await Promise.all(
      fonts.slice(0, 2).map((f) => document.fonts.load('40px "' + f + '"')),
    );
    if (!valid()) return;
    out.width = booth ? 640 : 1200;
    out.height = booth ? 1640 : 750;
    if (booth) strip(out.getContext("2d"), d, imgs);
    else compose(out.getContext("2d"), d, issue, imgs[0], bg);
  }
  useEffect(() => {
    let valid = true;
    fail("");
    render(ref.current, false, () => valid)
      .then(() => {
        if (valid) done(true);
      })
      .catch(() => {
        if (valid)
          fail(
            "Preview unavailable. Check your connection or choose another angle.",
          );
      });
    return () => {
      valid = false;
    };
  }, [d]);
  async function exportArt() {
    block(true);
    setBusy(true);
    fail("");
    try {
      const out = document.createElement("canvas");
      await render(out, true, () => true);
      await png(out, booth ? "strip" : issue.date);
    } catch (e) {
      fail("Could not export. " + e.message);
    } finally {
      block(false);
      setBusy(false);
    }
  }
  const replace = (k, n) =>
    patch({ [k]: d[k].map((v, i) => (i === frame ? n : v)) });
  return (
    <div className="workroom">
      <div className=" proof">
        <canvas
          ref={ref}
          aria-label={booth ? "Photo strip" : "Magazine cover"}
          onPointerDown={(e) => {
            if (booth) return;
            const r = e.currentTarget.getBoundingClientRect();
            patch({
              stamp: d.stamp || 1,
              sx: Math.round(85 + (1030 * (e.clientX - r.left)) / r.width),
              sy: Math.round(85 + (515 * (e.clientY - r.top)) / r.height),
            });
          }}
        />
      </div>
      <fieldset disabled={busy}>
        <div className="toolsGrid">
          {booth ? (
            <>
              {options("Edit frame", ["01", "02", "03"], frame, choose)}
              {options("Camera", angles, d.angles[frame], (n) =>
                replace("angles", n),
              )}
              {options(
                "Framing",
                ["Full body", "Portrait", "Close-up"],
                d.frames[frame],
                (n) => replace("frames", n),
              )}
              {options(
                "Expression",
                mouths.map((n, i) => (i ? "Mouth " + n : "Original")),
                d.mouths[frame],
                (n) => replace("mouths", n),
              )}
              {options("Backdrop", finishes, d.finish, (n) =>
                patch({ finish: n }),
              )}
            </>
          ) : (
            <>
              {["one", "two"].map((k, i) => (
                <label key={k}>
                  Headline {i + 1}
                  <input
                    value={d[k]}
                    maxLength={13}
                    onChange={(e) => patch({ [k]: e.target.value })}
                  />
                </label>
              ))}
              {options("Layout", layouts, d.layout, (n) =>
                patch({ layout: n }),
              )}
              {options("Type", fonts, d.font, (n) => patch({ font: n }))}
              {options("Pose", angles, d.angle, (n) => patch({ angle: n }))}
              {options("Sticker", stamps, d.stamp, (n) => patch({ stamp: n }))}
              {slider("Crop", 590, 1850, d.zoom, (n) => patch({ zoom: n }))}
              {slider("Position", -280, 280, d.x, (n) => patch({ x: n }))}
              <label>
                Paper
                <input
                  type="color"
                  value={d.ink}
                  onChange={(e) => patch({ ink: e.target.value })}
                />
              </label>
            </>
          )}
          {options("Light", lights, d.light, (n) => patch({ light: n }))}
        </div>
        {!booth && (
          <>
            <p>Tap the cover to place your sticker.</p>
            <button
              onClick={() =>
                notice(
                  update({
                    designs: {
                      ...p.designs,
                      [issue.date]: { ...d, shade: issue.colors[1] },
                    },
                  })
                    ? "Saved on this device"
                    : "Storage unavailable",
                )
              }
            >
              {saved || "Save edition"}
            </button>
          </>
        )}
        <button className="hot" disabled={!ready} onClick={exportArt}>
          {busy
            ? "Rendering…"
            : booth
              ? "Download printable strip"
              : "Download cover PNG"}
        </button>
        {error && <p role="alert">{error}</p>}
      </fieldset>
    </div>
  );
}

export function Fitting({ s, Art, apply, close }) {
  const week = Math.floor(Date.now() / 604800000);
  const palette = week % 4;
  const drops = Array.from({ length: Math.min(4, presets.length) }, (_, i) => {
    const l = presets[(week + i) % presets.length];
    return { ...l, v: match(l.v, parseInt(paints[palette].slice(1), 16), []) };
  });
  const looks = [
    { name: "Draft", v: s.v },
    { name: "On Bitmoji", v: live.current },
    ...drops,
    ...s.saved,
  ];
  const [blocked, warn] = useState(false);
  const [left, a] = useState(0),
    [right, b] = useState(2),
    [angle, turn] = useState(0),
    [lighting, light] = useState(0);
  const staged = (i) => (i < 2 ? looks[i].v : resolveLook(s.v, looks[i].v));
  return (
    <div className="fitting">
      <div className="line">
        <b>{finishes[palette]}　/　Weekly drop</b>
        <button onClick={() => light((lighting + 1) % 3)}>Change light</button>
      </div>
      <div className={"mirrors lighting" + lighting}>
        {[left, right].map((i, j) => (
          <div key={j}>
            {options(
              j ? "Try on" : "Compare with",
              looks.map((l) => l.name),
              i,
              j ? b : a,
            )}
            <div className="shot">
              <Art v={staged(i)} r={angle} priority />
            </div>
          </div>
        ))}
      </div>
      <div className="line">
        <button
          aria-label="Rotate both left"
          onClick={() => turn((angle + 7) % 8)}
        >
          ←
        </button>
        <button
          className="hot"
          onClick={() => {
            if (apply(staged(right)) !== false) close();
            else warn(true);
          }}
        >
          Stage right look
        </button>
        <button
          aria-label="Rotate both right"
          onClick={() => turn((angle + 1) % 8)}
        >
          →
        </button>
      </div>
      {blocked && (
        <p role="alert">
          Unlock affected layers in Wardrobe before staging this look.
        </p>
      )}
      <div className="dropRow" style={{ "--accent": paints[palette] }}>
        {drops.map((l, i) => (
          <button
            key={i}
            aria-pressed={right === i + 2}
            onClick={() => b(i + 2)}
          >
            <div className="shot">
              <Art v={l.v} />
            </div>
            {l.name}
          </button>
        ))}
      </div>
    </div>
  );
}
export function Receipt({ s, fields, title, itemName, go, close, inspect }) {
  const rows = fields.filter((x) => s.v[x] > 0);
  const receipt = rows.map(
    (x) => title(x) + "   " + itemName(x, s.v[x]) + "   #" + s.v[x],
  );
  return (
    <div className="ticket">
      <h3>LOCKER　/　{dna(s.v)}</h3>
      <p>Inspect any piece or replace its layer in Wardrobe.</p>
      {rows.map((x, i) => (
        <div className="line" key={x}>
          <button onClick={() => inspect(x, s.v[x])}>{receipt[i]}</button>
          <button
            onClick={() => {
              close();
              go("Wardrobe", x);
            }}
          >
            Replace
          </button>
        </div>
      ))}
      <button
        onClick={() =>
          saveFile(
            new Blob([receipt.join("\n")], { type: "text/plain" }),
            "Receipt-" + dna(s.v) + ".txt",
          )
        }
      >
        Download receipt
      </button>
      <button
        onClick={() =>
          saveFile(
            new Blob([JSON.stringify({ style: live.style, v: s.v })], {
              type: "application/json",
            }),
            "Fit-" + dna(s.v) + ".json",
          )
        }
      >
        Save rebuild file
      </button>
      <p>Use Import appearance in Looks to rebuild this outfit.</p>
    </div>
  );
}
export function Pass({ s, p, update, Art }) {
  const [flip, set] = useState(false);
  const milestones = [
    ["Stylist", s.saved.length, 1],
    ["Curator", s.stars.length, 10],
    ["Collector", packList().length, 5],
    ["Editor", Object.keys(p.designs).length, 1],
  ];
  return (
    <div className="passKit">
      <button
        className={"metalPass" + (flip ? " reversePass" : "")}
        style={{ "--tint": paints[p.finish] }}
        onClick={() => set(!flip)}
        aria-label="Flip member pass"
      >
        {flip ? (
          <>
            <b>
              INSIGNIA　/　{milestones.filter(([, n, k]) => n >= k).length} OF 4
            </b>
            <strong>
              {milestones.map(([name, n, k]) => (n >= k ? "★" : "☆")).join(" ")}
            </strong>
            <b>LOCKER　 /　 SERIES 03</b>
          </>
        ) : (
          <>
            <b>MOTOR CLUB　 /　 {finishes[p.finish]}</b>
            <strong>MEMBER</strong>
            <b>FIT　/　{dna(s.v)}</b>
            <span className="shot">
              <Art v={s.v} k="glasses" />
            </span>
          </>
        )}
      </button>
      {options("Pass finish", finishes, p.finish, (finish) =>
        update({ finish }),
      )}
      {milestones.map(([name, n, k], i) => (
        <div className="line" key={name}>
          <strong>
            {n >= k ? "★" : "☆"} {name}
          </strong>
          <span>
            {Math.min(n, k)} / {k}{" "}
            {["saved looks", "favourites", "packs", "saved covers"][i]}
          </span>
        </div>
      ))}
    </div>
  );
}
function binder() {
  const packs = packList(),
    room = read(editionKey + ".room", {});
  return cleanBinder({
    packs,
    room: {
      order: Array.from({ length: 760 }, (_, i) => i),
      stars: [],
      viewed: [],
      ...room,
    },
  });
}
const union = (a, b) => [...new Set([...a, ...b])];
function unique(a, b, key) {
  const seen = new Set(a.map(key));
  return [
    ...a,
    ...b.filter((x) => {
      const id = key(x);
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    }),
  ];
}
export function validate(raw) {
  const check = (ok) => {
    if (!ok) throw Error("Invalid or incompatible Locker backup.");
  };
  check(raw?.version === 1 && raw.style === live.style);
  const list = (a, n, fn) => {
    check(Array.isArray(a) && a.length <= n && a.every(fn));
    return a;
  };
  const tags = (a) =>
    list(
      a,
      10000,
      (t) => typeof t === "string" && /^[a-z0-9_]{1,50}:-?\d{1,10}$/.test(t),
    );
  const look = (l) =>
    typeof l.name === "string" &&
    l.name.length <= 160 &&
    /^#[0-9a-f]{6}$/i.test(l.color || "#ffeb1a") &&
    !!clean(l.v);
  const looks = (a) =>
    list(a, 1000, look).map((l) => ({
      v: clean(l.v),
      name: l.name,
      color: l.color || "#ffeb1a",
    }));
  const { pins, room, finish, designs } = raw.p;
  check(
    designs &&
      typeof designs === "object" &&
      !Array.isArray(designs) &&
      raw.folders &&
      typeof raw.folders === "object" &&
      !Array.isArray(raw.folders),
  );
  list(pins, 4, (t) => typeof t === "string" && /^[A-F0-9]{8}$/.test(t));
  check([0, 1, 2].includes(room) && [0, 1, 2, 3].includes(finish));
  for (const [date, d] of Object.entries<any>(designs)) {
    check(
      (!d.shade || /^#[a-f0-9]{6}$/i.test(d.shade)) &&
        /^\d{4}-\d\d-\d\d$/.test(date) &&
        [d.one, d.two].every((v) => typeof v === "string" && v.length <= 13) &&
        /^#[a-f0-9]{6}$/i.test(d.ink),
    );
    for (const [k, min, max] of [
      ["font", 0, 2],
      ["layout", 0, 2],
      ["light", 0, 3],
      ["angle", 0, 7],
      ["stamp", 0, 4],
      ["zoom", 590, 1850],
      ["x", -280, 280],
      ["sx", 0, 1200],
      ["sy", 0, 750],
    ])
      check(Number.isInteger(d[k]) && d[k] >= min && d[k] <= max);
  }
  const folders = Object.fromEntries(
    Object.entries(raw.folders).map(([name, items]) => {
      check(
        name.length > 0 &&
          name.length <= 120 &&
          !Object.hasOwn(Object.prototype, name),
      );
      return [name, tags(items)];
    }),
  );
  return {
    fx: atmosphere(raw.fx),
    p: { room, finish, pins, designs },
    folders,
    sound: !!raw.sound,
    locks: list(raw.locks, 500, (k) => slots.includes(k)),
    recent: tags(raw.recent),
    stars: tags(raw.stars),
    cards: looks(raw.cards),
    saved: looks(raw.saved),
    v: clean(raw.v),
    binder: cleanBinder(raw.binder),
  };
}
export function Backups({ s, p, update, next, close, toast, block }) {
  const reading = useRef(0);
  const [file, preview] = useState(null),
    [error, fail] = useState(""),
    [busy, setBusy] = useState(false);
  function backup() {
    try {
      const { v, stars, saved, folders, cards, recent, locks, sound } = s;
      const data = {
        style: live.style,
        version: 1,
        fx: atmosphere(),
        p,
        v,
        stars,
        saved,
        folders,
        cards,
        recent,
        locks,
        sound,
        binder: binder(),
      };
      validate(data);
      if (new Blob([JSON.stringify(data)]).size > 5000000)
        throw Error("Backup exceeds the 5 MB restore limit.");
      saveFile(
        new Blob([JSON.stringify(data)], { type: "application/json" }),
        "Locker-" + new Date().toISOString().slice(0, 10) + ".json",
      );
    } catch (e) {
      fail(e.message || "Cannot read collection. Check device storage.");
    }
  }
  async function restore() {
    block(true);
    setBusy(true);
    fail("");
    const saved = [...s.saved];
    try {
      const old = binder(),
        a = old.room,
        b = file.binder.room;
      const room = {
        ...b,
        ...(old.packs.length ? a : {}),
        cases: { ...b.cases, ...a.cases },
        dates: { ...b.dates, ...a.dates },
        stars: union(a.stars, b.stars),
        viewed: union(a.viewed, b.viewed),
      };
      const folders = Object.fromEntries(
        union(Object.keys(s.folders), Object.keys(file.folders)).map((k) => [
          k,
          union(s.folders[k] || [], file.folders[k] || []),
        ]),
      );
      const shelf = {
        folders,
        stars: union(s.stars, file.stars),
        cards: unique(s.cards, file.cards, (c) => canon(c.v) + c.color),
      };
      if (new Blob([JSON.stringify(shelf)]).size > 500000)
        throw Error("The combined collection exceeds the sync limit.");
      for (const l of file.saved) {
        if (saved.some((x) => canon(x.v) === canon(l.v))) continue;
        const { id } = await (
          await request("fit", l.v, { name: l.name })
        ).json();
        saved.push({ ...l, id });
      }
      const writes = [
        [editionKey, union(old.packs, file.binder.packs)],
        [editionKey + ".room", room],
        ["locker.fx.2."+storageStyle, { ...read("locker.fx.2."+storageStyle, {}), ...file.fx }],
      ];
      const previous = writes.map(([k]) => localStorage.getItem(k));
      try {
        writes.forEach(([k, val]) =>
          localStorage.setItem(k, JSON.stringify(val)),
        );
      } catch (e) {
        writes.forEach(([k], i) =>
          previous[i] === null
            ? localStorage.removeItem(k)
            : localStorage.setItem(k, previous[i]),
        );
        throw e;
      }
      if (!update({ ...file.p, designs: { ...file.p.designs, ...p.designs } }))
        throw Error("Binder merged but studio preferences could not be saved.");
      next({
        saved,
        ...shelf,
        v: file.v,
        locks: file.locks,
        sound: file.sound,
        recent: union(file.recent, s.recent).slice(0, 100),
      });
      close();
      toast("Collections merged. Restored fit staged for review.");
    } catch (e) {
      next({ saved });
      fail("Restore stopped. Any looks already added are kept. " + e.message);
    } finally {
      block(false);
      setBusy(false);
    }
  }
  return (
    <div className="backupHub">
      <p>Portable JSON • Style {live.style} • Keep this file private.</p>
      <b>
        {s.saved.length} looks　/　{s.cards.length} portraits　/　
        {packList().length * 10} prints
      </b>
      <p>
        Includes draft, looks, folders, favourites, recent items, pins, pass
        finish, cover designs, sound, locks, lab effects, binder and grading
        cases. Excludes credentials, image files, cloud history and offline
        cache.
      </p>
      <button className="hot" onClick={backup}>
        Download studio backup
      </button>
      <label>
        Preview a backup
        <input
          disabled={busy}
          type="file"
          accept=".json,application/json"
          onChange={async (e) => {
            const ticket = ++reading.current;
            const f = e.target.files?.[0];
            preview(null);
            fail("");
            if (!f) return;
            try {
              if (f.size > 5000000) throw Error("File exceeds 5 MB.");
              const value = validate(JSON.parse(await f.text()));
              if (ticket === reading.current) preview(value);
            } catch (err) {
              if (ticket === reading.current)
                fail(err.message || "Invalid file");
            }
          }}
        />
      </label>
      {file && (
        <>
          <b>
            {file.saved.length} looks · {file.binder.packs.length} packs ·{" "}
            {file.stars.length} favourites
          </b>
          <p>
            Merge collections and save missing looks to this account. Existing
            cases and designs win conflicts. This replaces the draft, pins,
            locks, display and sound settings. Your live Bitmoji stays
            unchanged.
          </p>
          <button disabled={busy} onClick={restore}>
            {busy ? "Restoring…" : "Merge and restore"}
          </button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
export function Front({ issue, design, v }) {
  const ref = useRef(null),
    [err, set] = useState(false);
  useEffect(() => {
    let alive = true;
    set(false);
    Promise.all([
      image(src(v, issue.view)),
      issue.printed ? image("/studio/prints/" + issue.date + ".png") : null,
      document.fonts.ready,
    ])
      .then(([im, bg]) => {
        if (alive) compose(ref.current.getContext("2d"), design, issue, im, bg);
      })
      .catch(() => {
        if (alive) set(true);
      });
    return () => {
      alive = false;
    };
  }, [issue.date, issue.view, issue.printed, design, v]);
  return (
    <>
      <canvas
        ref={ref}
        width="1200"
        height="750"
        aria-label={design.one + " " + design.two}
      />
      {err && <b>Preview unavailable</b>}
    </>
  );
}
