// This module only parses the pasted text. Never request or persist the source URL.
import {jewellery} from "../src/wearables";
import { pieces } from "./closet";

export const linkFolder = "Avatar links";
export const extraWearables = [
  "earring",
  "necklace",
  "watch",
  "bracelet",
  "ring",
  "belt",
  "accessory",
];
const wearable = new Set([...pieces, ...jewellery, "hair", ...extraWearables]);
const aliases = new Map(
  Object.entries({
    shirt: "top",
    jacket: "outerwear",
    pants: "bottom",
    trousers: "bottom",
    shoes: "footwear",
    socks: "sock",
    earrings: "earring",
    hairstyle: "hair",
  }),
);
export type ItemID = { k: string; id: number };
const missingIDs =
  "No item IDs found. Use a Bitmoji builder or preview link with fields like top=304. A selfie or profile image alone doesn’t list its clothes.";
const invalidURL = "Paste a complete HTTPS Bitmoji avatar URL.";
function valid(k: string, id: number) {
  return (
    wearable.has(k) &&
    Number.isSafeInteger(id) &&
    id > 0 &&
    id <= (k === "bag" ? 2147483647 : 16777215)
  );
}
export function linkItems(tags: string[]): ItemID[] {
  const rows: ItemID[] = [];
  for (const tag of new Set(tags)) {
    const match = /^([a-zA-Z0-9_]+):([1-9]\d{0,9})$/.exec(tag);
    if (match && valid(match[1], +match[2]))
      rows.push({ k: match[1], id: +match[2] });
  }
  return rows;
}

export function readAvatarLink(text: string): ItemID[] {
  if (text.length > 32768)
    throw Error("This link is too long. Paste one avatar URL.");
  const raw = text.trim().replace(/&amp;/gi, "&");
  if (!/^https:\/\//i.test(raw) || /[\s\\]/.test(raw)) throw Error(invalidURL);
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw Error(invalidURL);
  }
  if (url.username || url.password || url.port) throw Error(invalidURL);
  if (
    url.hostname === "cf-st.sc-cdn.net" &&
    url.pathname.startsWith("/3d/render/")
  )
    throw Error(missingIDs);
  if (!(
    url.hostname === "bitmoji.com" ||
    url.hostname.endsWith(".bitmoji.com") ||
    url.hostname === "render.bitstrips.com"
  ))
    throw Error(invalidURL);

  // Only consider explicit item fields. IDs in paths, colours, face/body fields,
  // session data and unrelated nested objects can never become catalogue entries.
  const values = new Map<string, number>();
  function field(name: string, value: unknown) {
    const key = name.toLowerCase();
    const k = jewellery.find(x=>x.toLowerCase()===key) ?? aliases.get(key) ?? key;
    if (!wearable.has(k) && k !== "clothing_type") return;
    const n =
      typeof value === "string" && /^-?\d{1,10}$/.test(value)
        ? Number(value)
        : typeof value === "number"
          ? value
          : NaN;
    if (n === 0 || n === -1) return;
    if (k === "clothing_type") {
      if (n !== 1 && n !== 3) return;
    } else if (!valid(k, n)) {
      throw Error("An item ID is invalid. Check the link and try again.");
    }
    if (values.has(k) && values.get(k) !== n)
      throw Error(
        "This link contains conflicting IDs. Paste one avatar at a time.",
      );
    values.set(k, n);
  }
  const fragment = url.hash.slice(1).split("?").pop();
  for (const params of [url.searchParams, new URLSearchParams(fragment)]) {
    for (const [key, value] of params) {
      if (key === "option_ids") {
        let list;
        try {
          list = JSON.parse(value);
        } catch {}
        if (!list || typeof list !== "object" || Array.isArray(list))
          throw Error("The item list is incomplete. Copy the full avatar URL.");
        for (const [k, n] of Object.entries(list)) field(k, n);
      } else field(/^option_ids\[([a-z0-9_]+)\]$/i.exec(key)?.[1] ?? key, value);
    }
  }
  // An explicit clothing mode identifies inactive layers. Without it,
  // keep every listed item rather than guessing which mode is active.
  const mode = values.get("clothing_type");
  if (mode === 1) values.delete("outfit");
  else if (mode === 3 && values.has("outfit")) {
    for (const k of ["top", "outerwear", "bottom", "footwear", "sock"])
      values.delete(k);
  }
  values.delete("clothing_type");
  if (!values.size) throw Error(missingIDs);
  return Array.from(values, ([k, id]) => ({ k, id }));
}

export function checkAvatarLink(
  text: string,
  known: (k: string, id: number) => boolean,
) {
  const added: ItemID[] = [],
    existing: ItemID[] = [];
  for (const row of readAvatarLink(text)) {
    (known(row.k, row.id) ? existing : added).push(row);
  }
  return { added, existing };
}
