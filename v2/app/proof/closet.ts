// @ts-nocheck
import type { Fit } from "./model";
export const pieces = [
  "hat",
  "glasses",
  "bag",
  "outfit",
  "top",
  "outerwear",
  "bottom",
  "footwear",
  "sock",
];
export type Piece = { key: string; id: number; tones: Fit; date?: string };
const number = (n: unknown) =>
  typeof n === "string" && /^\d{1,10}$/.test(n)
    ? Number(n)
    : typeof n === "number"
      ? n
      : NaN;
const valid = (n: number) =>
  Number.isSafeInteger(n) && n > 0 && n <= 2147483647;
export function fromFit(v: Fit, date?: string): Piece[] {
  const result: Piece[] = [];
  for (const key of pieces) {
    const id = number(v[key]);
    if (
      !valid(id) ||
      (v.outfit > 0 &&
        v.clothing_type !== 1 &&
        !["hat", "glasses", "bag", "outfit"].includes(key)) ||
      (key === "outfit" && v.clothing_type === 1)
    )
      continue;
    const tones: Fit = {};
    for (let i = 1; i <= 10; i++) {
      const field = key + "_tone" + i,
        n = number(v[field]);
      if (Number.isInteger(n) && n >= 0 && n <= 0xffffff) tones[field] = n;
    }
    result.push({ key, id, tones, ...(date ? { date } : {}) });
  }
  return result;
}
export function unique(rows: Piece[]) {
  const result = new Map<string, Piece>();
  for (const row of rows) {
    const tag =
      row.key +
      ":" +
      row.id +
      ":" +
      Object.values(row.tones).join(",") +
      Object.keys(row.tones).join(",");
    const prev = result.get(tag);
    if (!prev || (row.date && (!prev.date || row.date < prev.date)))
      result.set(tag, row);
  }
  return [...result.values()];
}
