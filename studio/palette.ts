import data from "./colours.json";
import type { Fit } from "./model";
type Link = { groups: number[]; default: number[] };
const links = data.items as Record<number, Record<string, Link>>;
const groups = data.groups as Record<number, number[][]>;
export function forStyle(gender: number, style: number) {
  return style === 5 ? links[gender] || {} : {};
}
const cache = new Map<string, ReturnType<typeof buildPalette>>();
export function palette(gender: number, style: number, k: string, id: number) {
  const key = [gender, style, k, id].join(":");
  if (!cache.has(key)) cache.set(key, buildPalette(gender, style, k, id));
  return cache.get(key)!;
}
function buildPalette(gender: number, style: number, k: string, id: number) {
  const link = forStyle(gender, style)[k + ":" + id];
  if (!link) return [];
  const seen = new Set<string>();
  return link.groups
    .flatMap((group) =>
      groups[group].map((values, index) => ({
        values: Object.fromEntries(
          values.map((n, j) => [k + "_tone" + (j + 1), n]),
        ) as Fit,
        primary: values[0],
        default: group === link.default[0] && index === link.default[1],
      })),
    )
    .sort((a, b) => Number(b.default) - Number(a.default))
    .filter((row) => {
      const key = Object.values(row.values).join(",");
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}
export function paint(v: Fit, k: string, values: Fit, locks: string[]) {
  if (
    locks.includes(k) ||
    Object.keys(values).some(
      (key) => locks.includes(key) && values[key] !== v[key],
    )
  )
    return v;
  return { ...v, ...values };
}
export function observed(v: Fit, k: string, id: number) {
  if (v[k] !== id || id < 0) return {};
  return Object.fromEntries(
    Object.entries(v).filter(
      ([f, n]) =>
        f.startsWith(k + "_tone") &&
        /^([1-9]|10)$/.test(f.slice(k.length + 5)) &&
        Number.isInteger(n) &&
        n >= 0 &&
        n <= 0xffffff,
    ),
  );
}
export function visibleChange(
  a: Uint8ClampedArray,
  b: Uint8ClampedArray,
  width: number,
  k: string,
) {
  if (!width || a.length !== b.length || !a.length)
    throw Error("Could not compare previews.");
  const ranges: Record<string, number[]> = {
    hat: [0, 0.27],
    glasses: [0.1, 0.33],
    top: [0.24, 0.66],
    bottom: [0.48, 0.94],
    outerwear: [0.22, 0.71],
    sock: [0.72, 1],
    footwear: [0.76, 1],
  };
  const [lo, hi] = ranges[k] || [0, 1];
  let visible = 0,
    changed = 0;
  for (
    let i = Math.floor(((a.length / 4) * lo) / width) * width * 4;
    i < a.length * hi;
    i += 4
  ) {
    if (Math.min(a[i + 3], b[i + 3]) < 220) continue;
    visible++;
    if (
      Math.max(
        Math.abs(a[i] - b[i]),
        Math.abs(a[i + 1] - b[i + 1]),
        Math.abs(a[i + 2] - b[i + 2]),
      ) >= 18
    )
      changed++;
  }
  if (visible < 50) throw Error("Item area not visible.");
  return changed >= Math.max(25, visible * 0.006);
}
// Separate IDs in both style-5 catalogues, grouped by matching rendered designs.
// Display colours approximate the preview. These are not editable tone fields.
export const variants: Record<string, Record<number, string>[]> = {
  glasses: [{ 2446: "#4e9dca", 2447: "#ae7750", 2448: "#434a4b" }],
  hat: [
    {
      2335: "#393939",
      2543: "#ffffff",
      2544: "#535c61",
      2545: "#eab980",
      2546: "#3278ff",
      2547: "#ffe5ea",
      2548: "#d33f40",
      2549: "#898951",
    },
    {
      1380: "#363d3e",
      2550: "#ffffff",
      2551: "#aeaeae",
      2552: "#f2bf84",
      2553: "#3279ff",
      2554: "#ffc8c9",
      2555: "#db4041",
      2556: "#8b8b52",
    },
    {
      1381: "#333637",
      2568: "#fcd4d5",
      2569: "#c6d1d5",
      2570: "#efbd83",
      2571: "#39734d",
      2572: "#4a5b71",
      2573: "#743146",
      2574: "#8b8b53",
    },
  ],
};
