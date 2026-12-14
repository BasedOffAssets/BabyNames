"use strict";
const fs = require("node:fs");
const path = require("node:path");
const {
  Worker,
  isMainThread,
  workerData,
  parentPort,
} = require("node:worker_threads");
const folder = path.join(process.env.DATA_DIR || "/data", "poster-press");
const calendar = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const day = (now = new Date()) =>
  calendar.format(now).split("/").reverse().join("-");
const palettes = [
  ["Soft", "Rush", "ffb4d7", "e63c73", "fff2c4", "793bcb"],
  ["Blue", "Hour", "94e2ff", "365bde", "effffa", "1d296c"],
  ["Wild", "Lime", "dcfb74", "40be86", "fffaa6", "164641"],
  ["Heat", "Haze", "ffc87c", "fa553f", "fff2cd", "ab305f"],
  ["Deep", "Space", "cebaff", "8759ed", "ffdbfd", "342073"],
  ["High", "Tide", "81f1e4", "009cbd", "f0ffbb", "104c92"],
  ["Day", "Glow", "ffec62", "ff8436", "fff9dc", "eb355f"],
  ["Rose", "Dust", "ffc0b1", "da6493", "fff5d6", "693846"],
  ["Mint", "Chip", "adf7cd", "5c91f7", "fff5be", "46438a"],
  ["Cold", "Snap", "bacafc", "5276a5", "f6fbff", "26213c"],
  ["Air", "Wave", "fbb4ff", "a551ee", "e4faff", "3433c4"],
];
function edition(date) {
  const n = Math.floor(Date.parse(date) / 86400000);
  const [first, last, ...colors] =
    palettes[(n * 7 + Math.floor(n / 11)) % palettes.length];
  return {
    date,
    first,
    last,
    colors: colors.map((c) => "#" + c),
    view: [0, 7, 1][n % 3],
  };
}
function random(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
// Coordinate network: four spatial inputs, sinusoidal hidden units and a scalar output.
// Evolve the weights against a small preview before rendering the final print.
function field(weights, x, y) {
  const radius = Math.hypot(x, y),
    cross = x * y;
  let value = 0;
  for (let k = 0; k < weights.length; k += 6)
    value +=
      weights[k + 5] *
      Math.sin(
        x * weights[k] +
          y * weights[k + 1] +
          radius * weights[k + 2] +
          cross * weights[k + 3] +
          weights[k + 4],
      );
  return value;
}
function score(w) {
  const counts = [0, 0, 0, 0, 0, 0],
    prev = new Array(48);
  let edges = 0,
    jumps = 0;
  for (let j = 0; j < 36; j++) {
    let last;
    for (let i = 0; i < 48; i++) {
      const v = field(w, i / 24 - 1, j / 24 - 0.75);
      const bucket = Math.min(5, Math.max(0, Math.floor(v * 1.2 + 3)));
      counts[bucket]++;
      for (const neighbour of [last, prev[i]])
        if (neighbour !== undefined) {
          if (neighbour !== bucket) edges++;
          if (Math.abs(neighbour - bucket) > 1) jumps++;
        }
      last = prev[i] = bucket;
    }
  }
  return (
    -Math.abs(edges - 720) -
    jumps * 4 -
    counts.reduce((sum, c) => sum + Math.abs(c - 288), 0) * 0.6
  );
}
function evolve(rng) {
  let best,
    quality = -Infinity;
  for (let gen = 0; gen < 6; gen++) {
    const base = best;
    for (let i = 0; i < 10; i++) {
      const w = Array.from({ length: 36 }, (_, k) => {
        const scale = [5, 5, 5, 3, 3, 1.2][k % 6];
        return (base?.[k] || 0) + ((2 * rng() - 1) * scale) / (1 + gen * 2);
      });
      const q = score(w);
      if (q > quality) {
        best = w;
        quality = q;
      }
    }
  }
  return best;
}
function render(date, width = 1280) {
  const { PNG } = require("pngjs");
  const rng = random(Math.floor(Date.parse(date) / 86400000));
  const w = evolve(rng),
    height = (width * 3) / 4;
  const image = new PNG({ width, height });
  const [a, b, c, d] = edition(date).colors.map((s) =>
    s
      .slice(1)
      .match(/../g)
      .map((x) => parseInt(x, 16)),
  );
  const inks = [d, b, a, c, a, b, d, c, b, a, c, d];
  const frequency = 0.85 + rng() * 0.65;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const value =
        field(w, (2 * x) / width - 1, (2 * y) / width - 0.75) * frequency + 6;
      const band = Math.floor(value),
        distance = value - band;
      const idx = ((band % inks.length) + inks.length) % inks.length;
      const ink = inks[idx],
        next = inks[(idx + 1) % inks.length];
      const blend = Math.min(1, distance * 1.2) ** 2 * 0.6;
      const dot = ((x % 7) - 3) ** 2 + ((y % 7) - 3) ** 2 < 3 && idx % 3 === 0;
      const paper = -(dot ? 18 : 0) + (distance < 0.022 ? 25 : 0);
      const p = (y * width + x) * 4;
      for (let ch = 0; ch < 3; ch++)
        image.data[p + ch] = Math.max(
          0,
          Math.min(255, ink[ch] * (1 - blend) + next[ch] * blend + paper),
        );
      image.data[p + 3] = 255;
    }
  return PNG.sync.write(image, { colorType: 2, deflateLevel: 5 });
}
const filename = (date) => path.join(folder, date + ".png");
function list(now = day()) {
  try {
    const n = Date.parse(now);
    return fs
      .readdirSync(folder)
      .filter((f) => /^\d{4}-\d\d-\d\d\.png$/.test(f))
      .map((f) => f.slice(0, 10))
      .filter(
        (date) => Date.parse(date) <= n && Date.parse(date) > n - 7 * 86400000,
      )
      .sort()
      .reverse()
      .map(edition);
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
}
function publish(date) {
  fs.mkdirSync(folder, { recursive: true });
  if (fs.existsSync(filename(date))) return;
  const tmp = filename(date) + ".tmp";
  fs.writeFileSync(tmp, render(date), { mode: 0o600 });
  fs.renameSync(tmp, filename(date));
  for (const f of fs.readdirSync(folder)) {
    if (
      /^\d{4}-\d\d-\d\d\.png$/.test(f) &&
      Date.parse(f.slice(0, 10)) <= Date.parse(date) - 7 * 86400000
    )
      fs.unlinkSync(path.join(folder, f));
  }
}
function schedule(server) {
  let worker;
  function check() {
    const date = day();
    if (worker || fs.existsSync(filename(date))) return;
    worker = new Worker(__filename, { workerData: { date } });
    worker.once("message", () => console.log("Daily cover ready", date));
    worker.once("error", () => console.error("Daily cover unavailable"));
    worker.once("exit", () => {
      worker = null;
    });
  }
  const timer = setInterval(check, 30000);
  timer.unref();
  server.once("close", () => {
    clearInterval(timer);
    worker?.terminate();
  });
  check();
}
if (!isMainThread && workerData?.date) {
  publish(workerData.date);
  parentPort.postMessage("ok");
}
module.exports = { day, edition, render, list, filename, schedule };
