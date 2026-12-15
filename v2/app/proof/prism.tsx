// @ts-nocheck
import { useRef, useEffect, useState } from "react";
import { dna, src, type Look } from "./model";

// The binder and high-resolution export use the same 600 × 946 print layout.
export function printCard(
  canvas: HTMLCanvasElement,
  l: Look,
  img: HTMLImageElement,
  scale = 2,
) {
  const g = canvas.getContext("2d")!,
    id = dna(l.v),
    t = l.color;
  canvas.width = 600 * scale;
  canvas.height = 946 * scale;
  g.scale(scale, scale);
  let seed = parseInt(id, 16);
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  type Ink = string | CanvasGradient;
  function blend(
    x: number,
    y: number,
    w: number,
    h: number,
    ...inks: string[]
  ) {
    const a = g.createLinearGradient(x, y, w, h);
    inks.forEach((s, i) => a.addColorStop(i / (inks.length - 1), s));
    return a;
  }
  function box(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    ink: Ink,
    stroke?: Ink,
  ) {
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fillStyle = ink;
    g.fill();
    if (stroke) {
      g.strokeStyle = stroke;
      g.stroke();
    }
  }
  function label(
    text: string,
    x: number,
    y: number,
    size: number,
    ink: Ink,
    width: number,
    font = "Anton",
  ) {
    g.fillStyle = ink;
    g.font =
      (font === "Anton" ? "" : "bold ") + size + "px " + font + ",sans-serif";
    g.fillText(text, x, y, width);
  }
  const steel = blend(
    0,
    0,
    580,
    940,
    "#ffffff",
    "#808690",
    "#f8fbff",
    "#494e5a",
    "#ccd9eb",
    "#fcffff",
    "#777c8a",
  );
  const spectrum = [
    "#92fffd",
    "#b598ff",
    "#ffaada",
    "#fff49c",
    "#93fff5",
    "#9ba2ff",
    "#fff",
  ];
  const prism = blend(0, 200, 600, 840, ...spectrum),
    dark = "#121529";
  g.lineWidth = 2;
  box(2, 2, 596, 942, 33, steel, "#fff9");
  box(8, 8, 584, 930, 28, "#3c414b", "#242630");
  box(
    13,
    13,
    574,
    920,
    25,
    blend(
      0,
      0,
      600,
      946,
      "#a3adb9",
      "#eef7ff",
      "#67717e",
      "#c7d0db",
      "#8b93a3",
    ),
    steel,
  );
  box(21, 21, 558, 162, 13, "#4a505a", "#fff");
  box(26, 26, 548, 152, 9, "#f5f4eb");
  box(32, 32, 536, 140, 5, "#ce2733");
  box(40, 40, 520, 124, 2, "#fffdfa");
  label("LOCKER  /  02   •   PRISM", 55, 72, 22, dark, 286, "monospace");
  label(l.name.toUpperCase(), 55, 107, 29, dark, 306, "Arial");
  for (let x = 56; x < 215;) {
    let n = 1 + Math.floor(rand() * 5);
    box(x, 119, n, 30, 0, dark);
    x += n + 1 + Math.floor(rand() * 4);
  }
  label(id, 228, 142, 21, dark, 125, "monospace");
  box(368, 54, 2, 95, 0, "#ddd");
  box(382, 73, 62, 61, 10, prism, "#c1c0cc");
  label("LKR", 390, 121, 35, "#232945", 47);
  label("GEM MT", 463, 72, 20, dark, 83, "Arial");
  label("10", 474, 147, 76, dark, 68);
  box(22, 192, 556, 732, 21, "#4b535f", steel);
  box(30, 199, 540, 718, 17, "#151931", "#222");
  box(34, 203, 532, 710, 15, prism, steel);
  box(42, 211, 516, 694, 12, dark);
  g.save();
  g.clip();
  // Sunset, etched orbital rings and a seeded star field for each fit.
  box(
    42,
    211,
    516,
    694,
    0,
    blend(
      0,
      211,
      0,
      752,
      "#14152d",
      "#323a86",
      "#ac79cf",
      t,
      "#ffeac9",
      "#252552",
    ),
  );
  for (let i = 0; i < 165; i++) {
    const x = 43 + rand() * 514,
      y = 216 + rand() * 345,
      r = rand() * 1.7;
    box(x, y, r * 1.5, r * 1.5, 1, "#ffffffa0");
    if (i % 12 === 1) {
      g.save();
      g.translate(x, y);
      g.rotate(0.24);
      g.fillStyle = "#fff";
      g.fill(new Path2D("M0 -12 Q1 -1 9 0 Q1 1 0 12 Q-1 1 -9 0 Q-1 -1 0 -12"));
      g.restore();
    }
  }
  for (let i = 0; i < 13; i++) {
    g.strokeStyle = i % 4 ? "#ffffff35" : "#fff9";
    g.lineWidth = i % 4 ? 0.7 : 1.4;
    g.beginPath();
    g.arc(300, 511, 181 + i * 9, 0, Math.PI * 2);
    g.stroke();
  }
  g.save();
  g.beginPath();
  g.arc(300, 511, 172, 0, Math.PI * 2);
  g.clip();
  box(
    120,
    335,
    360,
    360,
    0,
    blend(220, 340, 350, 670, "#fffef1", t, "#ff8688"),
  );
  for (let i = 0; i < 20; i++)
    box(120, 460 + i * 10, 360, i * 0.37, 0, "#63277587");
  g.restore();
  for (let j = 0; j < 3; j++) {
    const color = ["#755693", "#3e3271", "#1a1e45"][j];
    for (let x = 38; x < 560; x += 2) {
      const edge = Math.abs(x - 300) / 260;
      const h =
        604 +
        j * 37 -
        edge * (150 - j * 19) +
        Math.cos(x * 0.049 + j * 4) * 24 +
        Math.sin(x * 0.14) * 5 +
        rand() * 8;
      box(x, h, 2.3, 740 - h, 0, color);
      if (j < 2)
        box(
          x,
          h,
          2.3,
          2 + rand() * 6 + Math.max(0, Math.sin(x * 0.049 + j * 4) * 17),
          0,
          j ? "#a59cdd" : "#ffe7dd",
        );
    }
  }
  box(
    42,
    656,
    516,
    120,
    0,
    blend(0, 656, 0, 770, "#ad97d5", "#333472", "#101427"),
  );
  for (let i = 0; i < 170; i++)
    box(
      44 + rand() * 496,
      656 + rand() * 88,
      rand() * 50,
      rand() * 2,
      0,
      "#ffe6fc77",
    );
  g.save();
  g.translate(300, 714);
  g.scale(0.82, 0.13);
  g.fillStyle = "#100d2680";
  g.beginPath();
  g.arc(0, 0, 126, 0, Math.PI * 2);
  g.fill();
  g.restore();
  // The portrait sits above the diffraction layer to preserve skin and fabric colours.
  g.globalCompositeOperation = "screen";
  g.globalAlpha = 0.13;
  box(42, 211, 516, 694, 0, prism);
  g.globalAlpha = 1;
  g.globalCompositeOperation = "source-over";
  const h = 463,
    w = (h * img.naturalWidth) / img.naturalHeight;
  g.shadowColor = "#15122e88";
  g.shadowBlur = 10 * scale;
  g.shadowOffsetY = 6 * scale;
  g.drawImage(img, 300 - w / 2, 267, w, h);
  g.shadowColor = "transparent";
  box(42, 211, 516, 83, 0, blend(42, 211, 42, 294, "#0d0b28ed", "#14142800"));
  label(l.name.toUpperCase(), 61, 266, 45, "white", 338);
  label("✦ ✦ ✦", 427, 258, 27, prism, 110, "Arial");
  box(
    42,
    732,
    516,
    175,
    0,
    blend(0, 732, 0, 888, "#12142900", "#11132a", "#0c1022"),
  );
  label("PRISM", 61, 816, 52, prism, 155);
  label("SERIES  01", 63, 844, 20, "#fbfaff", 162, "monospace");
  const stats = [
    ["HAIR", l.v.hair],
    [
      l.v.outfit >= 0 ? "OUTFIT" : "TOP",
      l.v.outfit >= 0 ? l.v.outfit : l.v.top,
    ],
  ];
  stats.forEach(([k, n], i) => {
    const x = 270 + i * 146;
    label(String(k), x, 788, 17, "#bcbdd8", 116, "monospace");
    label(
      typeof n === "number" && n >= 0 ? "#" + n : "—",
      x,
      830,
      32,
      "#fff",
      121,
    );
  });
  box(62, 857, 476, 1, 0, prism);
  label("LKR   /   " + id, 63, 886, 19, "#fff", 241, "monospace");
  label("FULL ART    ◆    02", 344, 886, 19, "#fff", 194, "monospace");
  g.restore();
}
export function Prism({ look, mini = false }: { look: Look; mini?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [portrait, ready] = useState<{
    url: string;
    image: HTMLImageElement;
  } | null>(null);
  const [failure, fail] = useState(false);
  const url = src(look.v),
    id = dna(look.v);
  useEffect(() => {
    const c = ref.current!;
    let active = true;
    fail(false);
    c.width = 600;
    c.height = 946;
    const a = new Image();
    a.onload = async () => {
      await document.fonts.load("40px Anton").catch(() => {});
      if (active) ready({ url, image: a });
    };
    a.onerror = () => {
      if (active) fail(true);
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
          a.src = url;
        }
      },
      { rootMargin: "240px" },
    );
    observer.observe(c);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [url]);
  useEffect(() => {
    if (portrait?.url !== url) return;
    const frame = requestAnimationFrame(() =>
      printCard(ref.current!, look, portrait.image, mini ? 1 : 2),
    );
    return () => cancelAnimationFrame(frame);
  }, [portrait, url, look.name, look.color, mini]);
  return (
    <div
      className="slab"
      role="img"
      aria-label={look.name + " • Prism series, grade 10 • " + id}
      onPointerMove={(e) => {
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const el = e.currentTarget,
          b = el.getBoundingClientRect(),
          x = (e.clientX - b.left) / b.width,
          y = (e.clientY - b.top) / b.height;
        el.style.transform =
          "perspective(1000px) rotateY(" +
          (x - 0.5) * 23 +
          "deg) rotateX(" +
          (y - 0.5) * -20 +
          "deg)";
        el.style.setProperty("--x", x * 100 + "%");
        el.style.setProperty("--ypos", y * 100 + "%");
      }}
      onPointerLeave={(e) => {
        e.currentTarget.removeAttribute("style");
      }}
      onPointerCancel={(e) => e.currentTarget.removeAttribute("style")}
    >
      <canvas ref={ref} width={600} height={946} />
      {failure ? (
        <span className="lost">Preview unavailable</span>
      ) : (
        <>
          <i />
          <b />
        </>
      )}
    </div>
  );
}
