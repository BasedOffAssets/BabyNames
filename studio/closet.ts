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

// Only read explicit wardrobe arrays. Never walk chats, orders or profile data.
export function inspect(raw: string) {
  if (raw.length > 8 * 1024 * 1024) throw Error("Choose a file under 8 MB.");
  const doc = JSON.parse(raw);
  if (!doc || typeof doc !== "object")
    throw Error("Choose a wardrobe JSON file.");
  const usage = number(
    doc["Bitmoji Usage History"]?.["Number of outfits saved"],
  );
  const rows: Piece[] = [];
  for (const group of [doc, doc.Bitmoji, doc.bitmoji]) {
    if (!group || typeof group !== "object") continue;
    for (const key of ["Closet", "closet", "Wardrobe", "wardrobe"]) {
      if (!Array.isArray(group[key])) continue;
      for (const item of group[key]) {
        if (!item || typeof item !== "object") continue;
        if (item.option_ids && typeof item.option_ids === "object")
          rows.push(...fromFit(item.option_ids));
        const field =
          typeof item.category === "string" ? item.category.toLowerCase() : "";
        const id = number(item.itemId);
        if (pieces.includes(field) && valid(id))
          rows.push({ key: field, id, tones: {} });
        if (rows.length > 10000) throw Error("Choose a smaller wardrobe.");
      }
    }
  }
  return {
    count: Number.isSafeInteger(usage) && usage >= 0 ? usage : null,
    items: unique(rows),
  };
}
