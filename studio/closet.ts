import type { Fit } from "./model";
export const pieces = [
  "hat",
  "glasses",
  "outfit",
  "top",
  "outerwear",
  "bottom",
  "footwear",
  "sock",
];
export type Piece = { key: string; id: number; tones: Fit; date?: string };
export type Scan = { items: Piece[]; count?: number };
export const maxBytes = 8 * 1024 * 1024;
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
        !["hat", "glasses", "outfit"].includes(key)) ||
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
// Recognise explicit fashion records only. Never infer an item from a price,
// an order number, a generic ID, an outfit count or a message.
export function inspect(text: string): Scan {
  if (text.length > maxBytes)
    throw Error("Select a smaller JSON file (8 MB max).");
  let data: unknown;
  try {
    data = JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch {
    throw Error("Choose an extracted JSON file, not the ZIP or HTML page.");
  }
  const found: Piece[] = [];
  const normal = (s: string) => s.toLowerCase().replace(/[ _-]/g, "");
  const sections = new Set([
    "closet",
    "bitmojicloset",
    "wardrobe",
    "bitmojiwardrobe",
    "fashion",
    "bitmojifashion",
    "savedoutfits",
    "saveditems",
    "purchaseditems",
    "claimeditems",
    "inventory",
    "bitmojiinventory",
  ]);
  const containers = new Set([
    "items",
    "garments",
    "outfits",
    "entries",
    "options",
    "optionids",
    "values",
    "assets",
    "item",
    "outfit",
    "appearance",
  ]);
  let count: number | undefined,
    visited = 0;
  function walk(o: unknown, depth: number, inside: boolean) {
    if (++visited > 100000 || depth > 18 || found.length > 3000)
      throw Error(
        "This file is too complex. Choose only the Bitmoji JSON file.",
      );
    if (!o || typeof o !== "object") return;
    if (Array.isArray(o)) {
      for (const val of o) walk(val, depth + 1, inside);
      return;
    }
    const entries = Object.entries(o).map(
      ([key, val]) => [normal(key), val] as const,
    );
    const fields = Object.fromEntries(entries);
    if (inside) {
      const category =
        fields.category ?? fields.itemtype ?? fields.garmenttype ?? fields.type;
      const id = number(
        fields.itemid ?? fields.garmentid ?? fields.optionid ?? fields.id,
      );
      if (
        typeof category === "string" &&
        pieces.includes(normal(category)) &&
        valid(id)
      )
        found.push({ key: normal(category), id, tones: {} });
      const fit: Fit = {};
      for (const k of pieces) {
        fit[k] = number(fields[k] ?? fields[k + "id"]);
        for (let i = 1; i <= 10; i++)
          fit[k + "_tone" + i] = number(fields[k + "tone" + i]);
      }
      fit.clothing_type = number(fields.clothingtype);
      found.push(...fromFit(fit));
    }
    for (const [k, v] of entries) {
      if (
        [
          "numberofoutfitssaved",
          "numberofsavedoutfits",
          "savedoutfitcount",
          "outfitssaved",
          "savedoutfits",
        ].includes(k) &&
        Number.isSafeInteger(number(v)) &&
        number(v) >= 0
      )
        count = number(v);
      if (sections.has(k)) walk(v, depth + 1, true);
      else if (inside && containers.has(k)) walk(v, depth + 1, true);
      else if (
        [
          "bitmoji",
          "bitmojiusagehistory",
          "bitmojidata",
          "data",
          "purchasehistory",
          "purchaseandshophistory",
          "bitmojipurchases",
        ].includes(k)
      )
        walk(v, depth + 1, false);
    }
  }
  walk(data, 0, false);
  return { items: unique(found), count };
}
