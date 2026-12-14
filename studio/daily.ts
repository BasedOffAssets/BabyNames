import {
  change,
  dna,
  match,
  tag,
  type Fit,
  type Store,
  type Look,
} from "./model";

const layers = [
  "top",
  "bottom",
  "footwear",
  "outerwear",
  "hat",
  "glasses",
  "sock",
  "outfit",
];
const colors = [
  "#ff986d",
  "#a5e3ff",
  "#ffbadd",
  "#cef575",
  "#cdb8ff",
  "#ffdd65",
];
const titles = [
  "Replay",
  "Signal",
  "Wave",
  "Circuit",
  "Shift",
  "Pulse",
  "Loop",
  "Echo",
  "Orbit",
  "Rush",
];
export type PickOfDay = Look & { reason: string };
export function dailyPicks(
  day: string,
  s: Pick<Store, "stars" | "recent" | "saved" | "locks">,
  all: Record<string, number[]>,
  base: Fit,
  cover?: string,
  discoveries: Record<string, number[]> = {},
) {
  let seed = parseInt(dna(base), 16);
  for (const c of day) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  function pick<T>(a: T[]) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return a[Math.floor((seed / 4294967296) * a.length)];
  }
  const items = (v: Fit) => layers.map((k) => tag(k, v[k]));
  const sources = [
    [s.stars, "Favourite remix"],
    [s.saved.flatMap((l) => items(l.v)), "From saved fits"],
    [s.recent.slice(0, 18), "Recently tried"],
    [
      layers.flatMap((k) => (discoveries[k] || []).map((n) => tag(k, n))),
      "Vault discovery",
    ],
    [items(base), "Your wardrobe"],
  ] as const;
  const options = Object.fromEntries(
    layers.map((k) => [k, (all[k] || []).filter((n) => n >= 0)]),
  );
  const result: PickOfDay[] = [];
  const seen = new Set([items(base).join()]);
  const offset = colors.indexOf(pick(colors));
  const start = titles.indexOf(pick(titles));
  for (const [tags, reason] of sources) {
    const pool = tags.filter((t) => {
      const [k, n] = t.split(":");
      return (
        layers.includes(k) && options[k].includes(+n) && !s.locks.includes(k)
      );
    });
    const i = result.length;
    const color =
      i === 0 && cover ? cover : colors[(offset + i) % colors.length];
    for (let attempt = 0; attempt < 12; attempt++) {
      const [anchor, value] = (pick(pool) || "").split(":");
      let fit = base;
      if (anchor !== "outfit") {
        if (anchor !== "outerwear" && base.outerwear >= 0)
          fit = change(fit, "outerwear", -1, s.locks);
        for (const k of [
          "top",
          "bottom",
          "footwear",
          i % 2 ? "hat" : "glasses",
          ...(i === 3 && anchor !== "top" ? ["outerwear"] : []),
        ]) {
          if (k !== anchor && options[k].length)
            fit = change(fit, k, pick(options[k]), s.locks);
        }
      } else if (options.hat.length)
        fit = change(fit, "hat", pick(options.hat), s.locks);
      if (anchor) fit = change(fit, anchor, +value, s.locks);
      fit = match(fit, parseInt(color.slice(1), 16), s.locks);
      const key = items(fit).join();
      if (seen.has(key)) continue;
      seen.add(key);
      result.push({
        v: fit,
        color,
        name: titles[(start + i) % titles.length],
        reason: anchor && fit[anchor] === +value ? reason : "Daily mix",
      });
      break;
    }
  }
  return result.length
    ? result
    : [
        {
          v: base,
          color: cover || colors[offset],
          name: "Your fit",
          reason: "Current look",
        },
      ];
}
