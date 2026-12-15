import { request } from "./account";
import { src } from "./model";
export const sets = [
  "Garage",
  "Infinity",
  "Sunset",
  "Underground",
  "Court",
  "Arcade",
  "Concrete",
  "Corridor",
  "Backstage",
  "Night rain",
];
export const products = [
  "Tee",
  "Hoodie",
  "Phone",
  "Stickers",
  "Frame",
  "Badge",
  "Keyring",
  "Box",
];
export const transitions = [
  "Flash",
  "Shutter",
  "Lift",
  "Slide",
  "Match cut",
  "Film strip",
];
export const create = (w = 720, h = 900) =>
  Object.assign(document.createElement("canvas"), { width: w, height: h });
export function download(blob, name) {
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = "Locker-" + name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
const cache = new Map();
export async function image(input, angle = 0) {
  const local = typeof input === "string",
    key = local ? input : src(input, angle);
  if (cache.has(key)) return cache.get(key);
  const promise = (async () => {
    let url;
    try {
      const img = new Image();
      if (local) img.src = input;
      else {
        try {
          img.crossOrigin = "anonymous";
          img.src = key;
          await img.decode();
          return img;
        } catch {
          img.removeAttribute("crossorigin");
          url = URL.createObjectURL(
            await (
              await request("photo", input, { rotation: String(angle) })
            ).blob(),
          );
          img.src = url;
        }
      }
      await img.decode();
      return img;
    } finally {
      if (url) URL.revokeObjectURL(url);
    }
  })();
  cache.set(key, promise);
  if (cache.size > 16) cache.delete(cache.keys().next().value);
  try {
    return await promise;
  } catch (e) {
    cache.delete(key);
    throw e;
  }
}
export function flush() {
  cache.clear();
}
export async function localPhoto(file) {
  if (
    !file ||
    !/^image\/(jpeg|png|webp|avif)$/.test(file.type) ||
    file.size > 20000000
  )
    throw Error("Choose a JPG, PNG, AVIF or WebP under 20 MB.");
  const img = await createImageBitmap(file),
    scale = Math.min(1, 1600 / Math.max(img.width, img.height)),
    c = create(Math.max(1, img.width * scale), Math.max(1, img.height * scale));
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  img.close();
  return c.toDataURL("image/webp", 0.9);
}
export function project(key, value) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("locker-art-7", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("work");
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const db = req.result,
        t = db.transaction(
          "work",
          value === undefined ? "readonly" : "readwrite",
        ),
        s = t.objectStore("work");
      const action =
        value === undefined
          ? s.get(key)
          : value === null
            ? s.delete(key)
            : s.put(value, key);
      t.oncomplete = () => {
        resolve(action.result);
        db.close();
      };
      t.onabort = () => {
        reject(t.error);
        db.close();
      };
    };
  });
}
export function art(g, img, x, y, h) {
  const w = (h * img.width) / img.height;
  g.drawImage(img, x - w / 2, y - h / 2, w, h);
}
function fill(g, img) {
  const scale = Math.max(720 / img.width, 900 / img.height);
  art(g, img, 360, 450, img.height * scale);
}
function text(g, str, x, y, size, color = "#fff", max = 645) {
  g.fillStyle = color;
  g.font = size + "px Anton";
  g.textAlign = "center";
  g.fillText(str, x, y, max);
}
function rect(g, x, y, w, h, col, r = 0) {
  g.fillStyle = col;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}
function line(g, x, y, u, v, c, w = 2) {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(u, v);
  g.stroke();
}
function gradient(g, a, b) {
  const l = g.createLinearGradient(0, 0, 0, 870);
  l.addColorStop(0, a);
  l.addColorStop(1, b);
  return l;
}
export function scene(g, n, tint) {
  const light = [1, 4, 6].includes(n),
    hi = light ? "#17181c" : "#fff";
  rect(
    g,
    0,
    0,
    720,
    900,
    gradient(
      g,
      [
        "#242529",
        "#fcfbf1",
        "#51428c",
        "#071523",
        "#8edaff",
        "#200849",
        "#b4b5b8",
        "#545980",
        "#240e1b",
        "#080c23",
      ][n],
      [
        "#686a69",
        "#bbc4d2",
        "#ff9151",
        "#016a73",
        "#ffedc0",
        "#f74180",
        "#ebdfd6",
        "#aaaab3",
        "#df2955",
        "#6246aa",
      ][n],
    ),
  );
  if (n === 1) {
    let l = g.createRadialGradient(330, 390, 20, 370, 370, 530);
    l.addColorStop(0, tint);
    l.addColorStop(1, "#fff0");
    rect(g, 0, 0, 720, 900, l);
    return;
  }
  if ([2, 4, 9].includes(n)) {
    g.fillStyle = n === 9 ? "#dbdffd" : "#fff9c8";
    g.beginPath();
    g.arc(505, 240, 110, 0, 7);
    g.fill();
    for (let j = 0; j < 2; j++)
      for (let k = 0; k < 20; k++) {
        const y = 344 + ((k * 137 + j * 89) % 190) + j * 75;
        rect(g, k * 42, y, 45, 700, j ? "#16172a" : "#34324c88");
        for (let m = 0; m < 7; m++)
          rect(
            g,
            k * 42 + 8,
            y + m * 26 + 9,
            11,
            4,
            (m + k) % 3 ? "#ffecaa66" : "#242536",
          );
      }
  } else {
    for (let i = 0; i < 6; i++) {
      let d = 45 + i * 60;
      line(g, 0, i * 55, 360, d + 100, "#0003", 7);
      line(g, 720, i * 55, 360, d + 100, "#0003", 7);
    }
    for (let i of [0, 1])
      for (let j = 4; j >= 0; j--) {
        const w = 85 - j * 12,
          h = 530 - j * 70,
          x = i ? 720 - j * 72 - w : j * 72,
          y = 600 - h - j * 22;
        rect(
          g,
          x,
          y,
          w,
          h + 100,
          gradient(g, n === 6 ? "#999" : "#111119", "#0003"),
        );
        rect(
          g,
          x + 6,
          y + 50,
          w - 12,
          54,
          n === 0 ? tint : n === 6 ? "#878688" : "#eeeeee26",
        );
        if (n === 7)
          for (let q = 0; q < 4; q++)
            rect(g, x + 10, y + 12 + 6 * q, w - 20, 3, "#08090d");
        if ([3, 5, 8].includes(n)) {
          g.shadowBlur = 22;
          g.shadowColor = tint;
          rect(g, x + 9, y, 6, h, tint);
          g.shadowBlur = 0;
        }
      }
    if (n === 0) text(g, "P 7", 43, 162, 36, "#121318", 62);
    if (n === 3)
      for (let y = 310; y < 600; y += 42) line(g, 80, y, 640, y, "#fff4");
    if (n === 5) text(g, "OPEN 24 H", 360, 320, 76, tint);
    if (n === 8)
      for (let i = 0; i < 8; i++)
        for (const x of [96, 624])
          rect(g, x, 146 + i * 56, 26, 26, "#fffad3", 13);
    for (let i = 0; i < 3; i++) {
      g.shadowBlur = 24;
      g.shadowColor = "#fff";
      rect(g, 135 + i * 55, 50 + i * 55, 450 - i * 110, 12 - i * 3, "#fff");
      g.shadowBlur = 0;
    }
  }
  rect(
    g,
    0,
    626,
    720,
    274,
    gradient(g, hi, n === 4 ? "#bb5231" : light ? "#9b9892" : "#13141b"),
  );
  for (let i = -6; i <= 6; i++)
    line(
      g,
      360 + i * 55,
      626,
      360 + i * 165,
      900,
      n === 4 ? "#fff8" : "#15161b55",
      3,
    );
  for (let i = 0; i < 6; i++)
    line(g, 0, 626 + i * i * 11, 720, 626 + i * i * 11, "#1113");
  if (n === 4) {
    g.beginPath();
    g.ellipse(360, 790, 315, 115, 0, 0, 7);
    g.strokeStyle = "white";
    g.lineWidth = 6;
    g.stroke();
    rect(g, 44, 260, 160, 104, "#fff9");
    rect(g, 79, 350, 90, 9, "#fd4c2c");
  }
  if (n === 9)
    for (let i = 0; i < 300; i++) {
      const x = (i * 137) % 720,
        y = (i * i * 7) % 910;
      line(g, x, y, x - 6, y + 26, "#fff5", 1);
    }
}
function product(g, p, img) {
  const c = p.color,
    k = p.product;
  rect(g, 0, 0, 720, 900, gradient(g, "#f5f2ea", "#99969f"));
  g.shadowBlur = 30;
  g.shadowOffsetY = 18;
  g.shadowColor = "#0005";
  if (k < 2) {
    if (k === 1) rect(g, 202, 59, 316, 280, c, 125);
    const path = new Path2D(
      k === 0
        ? "M252 135L90 201 15 391 135 441 170 375 164 755H556L550 375 585 441 705 391 630 201 468 135Q360 215 252 135Z"
        : "M244 157L92 228 19 693 133 700 167 432 156 775H564L553 432 587 700 701 693 628 228 476 157Q360 297 244 157Z",
    );
    g.fillStyle = c;
    g.fill(path);
    g.shadowColor = "transparent";
    g.save();
    g.clip(path);
    for (let i = 0; i < 720; i += 3)
      line(g, i, 100, i + 7, 790, "#0000000c", 1);
    for (let i of [175, 527, 217, 485]) rect(g, i, 205, 14, 550, "#0001", 8);
    if (k === 1) {
      rect(g, 230, 580, 260, 117, "#0002", 26);
      for (let x of [300, 420]) line(g, x, 198, x, 310, "#eee", 5);
    }
    line(g, 150, 733, 570, 733, "#0002", 5);
  } else {
    const box = [
      [0],
      [0],
      [175, 90, 370, 708, 65],
      [50, 60, 620, 780, 18],
      [64, 70, 592, 758, 0],
      [67, 162, 586, 586, 293],
      [137, 235, 446, 446, 223],
      [123, 150, 474, 626, 6],
    ][k];
    if (k === 6) {
      g.beginPath();
      g.arc(360, 153, 93, 0, 7);
      g.strokeStyle = "#888";
      g.lineWidth = 18;
      g.stroke();
    }
    if (k === 7) rect(g, 175, 124, 444, 624, "#343337", 6);
    const [x, y, w, h, r] = box;
    rect(g, x, y, w, h, k === 3 ? "white" : c, r);
    g.shadowColor = "transparent";
    g.save();
    g.clip();
    if (k === 2) {
      rect(g, 197, 114, 142, 140, "#16171b", 37);
      for (const [u, v] of [
        [238, 151],
        [295, 187],
        [238, 215],
      ]) {
        rect(g, u - 27, v - 27, 54, 54, "#55555a", 27);
        rect(g, u - 22, v - 22, 44, 44, "#121123", 22);
      }
    }
    if (k === 4) rect(g, 97, 104, 526, 690, "#fff9");
  }
  const h = (300 * p.scale) / 100;
  if (k === 3) {
    for (let i = 0; i < 9; i++) {
      g.save();
      g.translate(158 + (i % 3) * 204, 180 + Math.floor(i / 3) * 255);
      g.rotate(((i % 3) - 1) * 0.12);
      g.shadowColor = "#0008";
      g.shadowBlur = 8;
      g.shadowOffsetY = 1;
      art(g, img, p.x - 360, p.y - 450, h * 0.69);
      g.restore();
    }
  } else {
    art(g, img, p.x, p.y, h);
    text(g, p.title, p.x, p.y + h / 2 + 24, 30, p.ink, 280);
  }
  if (p.finish === 1)
    for (let i = 0; i < 910; i += 4) line(g, 0, i, 720, i + 3, "#0002", 1);
  if (p.finish === 2) {
    let l = g.createLinearGradient(0, 0, 720, 650);
    ["#ffffff00", "#ffe8ff77", "#fff0", "#6da5ff66", "#fff8", "#fff0"].forEach(
      (s, i) => l.addColorStop(i / 5, s),
    );
    rect(g, 0, 0, 720, 900, l);
  }
  g.restore();
  text(
    g,
    products[k].toUpperCase() + "    /    LKR   07",
    360,
    866,
    23,
    "#161619",
  );
}
export async function assets(p) {
  const map = new Map();
  for (const a of [
    p.photo,
    p.flat ||
    p.kind === "Moodboard" ||
    p.kind === "Motion Cut" ||
    p.kind === "Double Take"
      ? null
      : p.fit,
    ...p.layers.map((l) => l.photo || l.fit),
  ].filter(Boolean))
    if (!map.has(a)) map.set(a, await image(a, a === p.fit ? p.angle : 0));
  return map;
}
export function render(canvas, p, map, img = map.get(p.fit)) {
  const g = canvas.getContext("2d");
  g.save();
  g.setTransform(canvas.width / 720, 0, 0, canvas.height / 900, 0, 0);
  g.clearRect(0, 0, 720, 900);
  const board = p.kind === "Moodboard",
    mag = p.kind === "Magazine";
  if (p.kind === "Merch") {
    product(g, p, img);
    g.restore();
    return;
  }
  if (board) {
    rect(g, 0, 0, 720, 900, p.color);
    for (let j = 0; j < 900; j += 26)
      for (let i = 0; i < 720; i += 26) rect(g, i, j, 2, 2, "#15151944");
  } else if (mag) rect(g, 0, 0, 720, 900, p.color);
  else {
    g.save();
    g.filter = "blur(" + p.blur + "px)";
    scene(g, p.scene, p.color);
    g.restore();
  }
  if (p.photo) {
    g.save();
    g.filter = "blur(" + p.blur + "px)";
    fill(g, map.get(p.photo));
    g.restore();
  }
  if (!board) {
    if (p.layout !== 2)
      text(
        g,
        p.title.toUpperCase(),
        360,
        p.layout ? 215 : 177,
        p.layout ? 205 : 145,
        p.ink,
      );
    const h = (644 * p.scale) / 100,
      y = p.y + h / 2;
    if (p.flat) {
      /* Flattened shoot sent to the magazine */
    } else if (!mag || p.layout !== 1) {
      g.fillStyle = "#0006";
      g.save();
      g.filter = "blur(12px)";
      g.beginPath();
      g.ellipse(p.x, y - 7, (h * 0.19 * p.shadow) / 100, h * 0.037, 0, 0, 7);
      g.fill();
      g.restore();
      if (p.reflection) {
        g.save();
        g.globalAlpha = p.reflection / 175;
        g.translate(0, 2 * y - 12);
        g.scale(1, -1);
        g.filter = "blur(3px)";
        art(g, img, p.x, p.y, h);
        g.restore();
      }
      g.save();
      g.filter = "brightness(" + p.flash + "%) sepia(" + p.warmth + "%)";
      art(g, img, p.x, p.y, h);
      g.restore();
    } else
      for (let j = 0; j < 4; j++) {
        rect(
          g,
          42 + (j % 2) * 324,
          236 + Math.floor(j / 2) * 310,
          312,
          296,
          "#0002",
        );
        art(g, img, 198 + (j % 2) * 324, 387 + Math.floor(j / 2) * 310, 248);
      }
    if (p.photo && p.strokes.length) {
      g.save();
      g.beginPath();
      for (let [x, y, r] of p.strokes) {
        g.moveTo(x + r, y);
        g.arc(x, y, r, 0, 7);
      }
      g.clip();
      fill(g, map.get(p.photo));
      g.restore();
    }
    if (p.layout === 2) text(g, p.title, 360, 811, 110, p.ink);
    if (p.title) {
      text(
        g,
        "L K R    /    " +
          (mag ? "ISSUE   0" + (p.page + 1) : sets[p.scene].toUpperCase()),
        360,
        50,
        18,
        p.ink,
      );
      rect(g, 54, 840, 612, 2, p.ink);
      text(g, p.caption, 360, 876, 22, p.ink);
    }
    if (p.grain) {
      g.fillStyle = "#ffffff38";
      for (let j = 0; j < p.grain * 320; j++)
        g.fillRect((j * 7483.14) % 720, (j * j * 138.91) % 900, 1.6, 1.6);
    }
  }
  for (const l of p.layers) {
    g.save();
    g.translate(l.x, l.y);
    g.rotate((l.angle * Math.PI) / 180);
    const h = l.size;
    if (l.photo || l.fit) {
      g.shadowColor = "#0004";
      g.shadowBlur = 12;
      art(g, map.get(l.photo || l.fit), 0, 0, h);
    } else if (l.text === "■") rect(g, -h / 2, -h / 2, h, h, l.color, 5);
    else text(g, l.text, 0, h * 0.4, h, l.color, 640);
    g.restore();
  }
  g.restore();
}
export function pdf(pages) {
  const chunks = [];
  let size = 0;
  const offsets = [0];
  function add(data) {
    const b = typeof data === "string" ? new TextEncoder().encode(data) : data;
    chunks.push(b);
    size += b.length;
  }
  function obj(id, data) {
    offsets[id] = size;
    add(id + " 0 obj\n" + data + "\nendobj\n");
  }
  add("%PDF-1.4\n");
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(
    2,
    "<< /Type /Pages /Count " +
      pages.length +
      " /Kids [" +
      pages.map((_, i) => 3 + i * 3 + " 0 R").join(" ") +
      "] >>",
  );
  pages.forEach((b, i) => {
    const n = 3 + i * 3,
      cmd = "q 576 0 0 720 0 0 cm /Im Do Q";
    obj(
      n,
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 576 720] /Resources << /XObject << /Im " +
        (n + 1) +
        " 0 R >> >> /Contents " +
        (n + 2) +
        " 0 R >>",
    );
    offsets[n + 1] = size;
    add(
      n +
        1 +
        " 0 obj\n<< /Type /XObject /Subtype /Image /Width 1440 /Height 1800 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " +
        b.length +
        " >>\nstream\n",
    );
    add(b);
    add("\nendstream\nendobj\n");
    obj(n + 2, "<< /Length " + cmd.length + " >>\nstream\n" + cmd);
  });
  const start = size;
  add("xref\n0 " + offsets.length + "\n0000000000 65535 f \n");
  for (let n of offsets.slice(1))
    add(String(n).padStart(10, "0") + " 00000 n \n");
  add(
    "trailer\n<< /Size " +
      offsets.length +
      " /Root 1 0 R >>\nstartxref\n" +
      start +
      "\n%%EOF",
  );
  return new Blob(chunks, { type: "application/pdf" });
}
export function frame(c, frames, index, progress, type) {
  const g = c.getContext("2d"),
    w = c.width,
    h = c.height;
  const a = frames[index],
    b = frames[(index + 1) % frames.length],
    t = Math.max(0, (progress - 0.6) * 2.5);
  g.drawImage(a, 0, 0);
  if (!t || type === 4) return;
  const s = Math.sin(Math.PI * t);
  if (type === 0) {
    if (t > 0.5) g.drawImage(b, 0, 0);
    g.globalAlpha = s;
    rect(g, 0, 0, w, h, "white");
    g.globalAlpha = 1;
  }
  if (type === 1 || type === 2) {
    if (t > 0.5) g.drawImage(b, 0, 0);
    if (type === 1) {
      rect(g, 0, 0, w, (h * s) / 2, "black");
      rect(g, 0, h - (h * s) / 2, w, (h * s) / 2, "black");
    } else {
      for (let x of [0, w - (w * s) / 2])
        rect(g, x, 0, (w * s) / 2, h, "#303036");
    }
  }
  if (type === 3) {
    g.drawImage(a, -w * t, 0);
    g.drawImage(b, w * (1 - t), 0);
  }
  if (type === 5) {
    g.drawImage(a, 0, -h * t);
    g.drawImage(b, 0, h * (1 - t));
    rect(g, 0, h * (1 - t) - 16, w, 32, "#111");
  }
}
export async function movie(frames, p, signal, progress, foil = false) {
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream)
    throw Error(
      "Video recording is unavailable in this browser. Use PNG instead.",
    );
  const c = create(),
    stream = c.captureStream(30),
    mime = ["video/webm;codecs=vp9", "video/webm", "video/mp4"].find((t) =>
      MediaRecorder.isTypeSupported(t),
    ),
    blobs = [];
  let audio, ctx, rec;
  try {
    if (p.audio) {
      ctx = new AudioContext();
      await ctx.resume();
      audio = ctx.createBufferSource();
      audio.buffer = await ctx.decodeAudioData(await p.audio.arrayBuffer());
      const dest = ctx.createMediaStreamDestination();
      audio.connect(dest);
      stream.addTrack(dest.stream.getAudioTracks()[0]);
    }
    rec = new MediaRecorder(stream, mime ? { mimeType: mime } : {});
    const done = new Promise((resolve) => {
      rec.ondataavailable = (e) => {
        if (e.data.size) blobs.push(e.data);
      };
      rec.onstop = resolve;
    });
    const length = frames.length * p.seconds * 1000,
      start = performance.now();
    rec.start();
    audio?.start();
    while (!signal.aborted && rec.state === "recording") {
      const elapsed = performance.now() - start,
        r = (elapsed / length) * frames.length;
      if (elapsed >= length) break;
      if (foil) lenticular(c, frames, 50 - 50 * Math.cos(r * Math.PI));
      else frame(c, frames, Math.floor(r), r % 1, p.transition);
      progress(Math.round((elapsed / length) * 100));
      await new Promise((ok) => setTimeout(ok, 32));
    }
    if (rec.state !== "inactive") rec.stop();
    await done;
    if (signal.aborted) return;
    if (!blobs.length)
      throw Error("No frames recorded. Try a different browser.");
    download(
      new Blob(blobs, { type: rec.mimeType }),
      rec.mimeType.includes("mp4") ? "motion.mp4" : "motion.webm",
    );
  } finally {
    stream.getTracks().forEach((t) => t.stop());
    ctx?.close();
  }
}
export function lenticular(c, frames, n) {
  const g = c.getContext("2d"),
    w = c.width,
    h = c.height;
  g.drawImage(frames[0], 0, 0, w, h);
  for (let x = 0; x < w; x += 12) {
    let width = Math.round(
      Math.max(0, Math.min(1, (n / 100) * 1.55 - (0.55 * x) / w)) * 12,
    );
    if (width) g.drawImage(frames[1], x, 0, width, h, x, 0, width, h);
    rect(g, x, 0, 1, h, "#ffffff32");
    rect(g, x + 10, 0, 2, h, "#10101733");
  }
  const l = g.createLinearGradient(n * 11 - 470, 0, n * 11 + 220, 280);
  l.addColorStop(0, "#fff0");
  l.addColorStop(0.55, "#9affff44");
  l.addColorStop(0.72, "#ffaaff30");
  l.addColorStop(1, "#fff0");
  rect(g, 0, 0, w, h, l);
}
