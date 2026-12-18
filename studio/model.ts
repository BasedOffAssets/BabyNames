import {jewelleryFields} from "../src/jewellery";
import {clearTones,mergeFit,dress,uniformFabric,activeFit} from "../src/wearables";
import { palette, forStyle, paint, observed } from "./palette";
import base from "./base.json";
import { live } from "./account";
import pieces from "./refs.json";
import looks from "./looks.json";
export type Fit = Record<string, number>;
export type Look = {
  time?: number;
  id?: string;
  name: string;
  color: string;
  v: Fit;
};
export const presets: Look[] = looks.map((l) => ({
  ...l,
  v: {
    ...live.current,
    ...Object.fromEntries(
      Object.entries(base).filter(([k]) =>
        /^(top|bottom|sock|footwear)(_tone\d+)?$/.test(k),
      ),
    ),
    outfit: -1,
    clothing_type: 1,
    outerwear: -1,
    ...Object.fromEntries(
      Object.entries(l.v).filter(([k]) => !k.startsWith("hair")),
    ),
  } as Fit,
}));
export const names: Record<string, string> = {
  hat: "Hats",
  top: "Shirts",
  bag: "Bags",
  outerwear: "Jackets",
  bottom: "Bottoms",
  footwear: "Shoes",
  sock: "Socks",
  glasses: "Glasses",
  hair: "Hair",
  necklace: "Necklaces",
  watch: "Watches",
  bracelet: "Bracelets",
  ring: "Rings",
  belt: "Belts",
  accessory: "Accessories",
  outfit: "Outfits",
};
export const refs: Record<string, Record<string, string>> = {
  ...pieces,
  hat: {
    2776: "Gold crown",
    2869: "Cowboy hat",
    2875: "Beret",
    2787: "Hard hat",
    2546: "Baseball cap",
    2571: "Beanie",
  },
  glasses: {
    2841: "Shades",
    2473: "Round frames",
    2453: "Square frames",
    2446: "Aviators",
    2415: "Heart shades",
  },
  outfit: {
    927623: "Santa",
    927624: "Elf",
    1018066: "Snowman",
    1018794: "Robot",
    1018544: "Casual",
    1018545: "Formal",
    1018548: "Winter",
    1018553: "Urban",
    1018554: "Streetwear",
  },
};
export const parts = Object.keys(pieces);
export const isDress=(n:number)=>n===dress || !!live.itemFinds?.dress?.includes(n);
export const catalog: Record<string, number[]> = { ...live.catalog };
for (const k of Object.keys(names)) catalog[k] ||= [];
for (const [k, v] of Object.entries(refs))
  if (live.version === 5)
    catalog[k] = [
      ...new Set([...Object.keys(v).map(Number), ...(catalog[k] || [])]),
    ];
for (const tag of Object.keys(forStyle(live.gender, live.version))) {
  const [k, id] = tag.split(":");
  catalog[k] ||= [];
  if (!catalog[k].includes(+id)) catalog[k].push(+id);
}
if(live.version===5){
  catalog.footwear=[...new Set([0,...catalog.footwear])];
  catalog.top=[...new Set([dress,...catalog.top])];
  catalog.bottom=[...new Set([dress,10068713,...catalog.bottom])];
}
for (const key of ["outerwear", "sock"]) catalog[key].push(-1);
export const slots = [
  ...new Set([
    ...jewelleryFields,
    ...Object.keys(names),
    ...Object.keys(catalog),
    ...Object.keys(base),
    ...Object.keys(live.current),
    ...parts.flatMap((k) =>
      Array.from(
        { length: k === "sock" ? 4 : 10 },
        (_, i) => k + "_tone" + (i + 1),
      ),
    ),
    ...Array.from({ length: 10 }, (_, i) => "hat_tone" + (i + 1)),
    "glasses_tone1",
  ]),
];
export const title = (key: string) =>
  names[key] || key.replaceAll("_", " ").replace(/^./, (t) => t.toUpperCase());
export const label = (k: string, id: number) =>
  id === -1 ? "None" : refs[k]?.[id] || (k === "bag" ? "Bag" : title(k)) + " #" + id;
export const hex = (n: number) =>
  "#" + (n & 0xffffff).toString(16).padStart(6, "0");
export const tag = (k: string, id: number) => k + ":" + id;
export function clean(v: unknown): Fit {
  if (!v || typeof v !== "object" || Array.isArray(v))
    throw Error("Invalid look");
  const rows = Object.entries(v).filter(
    ([k, n]) =>
      slots.includes(k) &&
      Number.isSafeInteger(n) &&
      n >= -1 &&
      n <= (k === "bag" ? 2147483647 : Math.max(16777215, ...(catalog[k] || []))),
  );
  if (!rows.length) throw Error("No supported items");
  return Object.fromEntries(rows);
}
export const canon = (v: Fit) =>
  Object.keys(v)
    .sort()
    .map((k) => k + "=" + v[k])
    .join("&");
export function dna(v: Fit) {
  let n = 2166136261;
  for (const c of canon(v)) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return (n >>> 0).toString(16).toUpperCase().padStart(8, "0");
}
export function src(v: Fit, r = 0) {
  const ids = activeFit({ ...v,...live.fixed });
  for(const field of Object.keys(ids))if(ids[field]===-1&&/^(top|bottom|sock|footwear|outerwear)_tone\d+$/.test(field))delete ids[field];
  for (const k of ["outerwear", "sock", "outfit", "bag"])
    if (ids[k] === -1) delete ids[k];
  return (
    "https://preview.bitmoji.com/avatar-builder-v3/preview/body?scale=1&gender=" +
    live.gender +
    "&style=" +
    live.version +
    "&rotation=" +
    r +
    "&" +
    canon(ids)
  );
}
// Complete looks may omit layers that were taken off. Partial codes only replace supplied fields.
export function resolveLook(current: Fit, look: Fit): Fit {
  const next = mergeFit(current,look);
  if (look.clothing_type === 1 && look.top >= 0 && look.bottom >= 0) {
    for (const k of ["outfit", "outerwear", "sock"]) {
      if (look[k] === undefined && current[k] >= 0) next[k] = -1;
    }
  }
  if (look.outfit >= 0) {
    for (const k of Object.keys(next))
      if (parts.includes(k.split("_tone")[0])) delete next[k];
    next.clothing_type = 3;
  }
  // Keep partial codes minimal for unchanged pieces and catalogue styles.
  return fillFabric(next,parts.filter(k=>look[k]>0 && look[k]!==current[k] &&
    (!palette(live.gender,live.version,k,look[k]).length || Object.keys(observed(look,k,look[k])).length)));
}

// Missing channels render as green on some builder garments. Never infer
// missing data from a colour value (including black or intentional green).
export function fillFabric(fit:Fit,keys=parts,locks:string[]=[]):Fit {
  if(live.version!==5 || fit.outfit>=0)return fit;
  let out=fit;
  for(const key of keys){
    const id=fit[key];
    if(!parts.includes(key)||!(id>0)||locks.includes(key))continue;
    const explicit=observed(fit,key,id);
    const worn=observed(live.current,key,id);
    const defaults=palette(live.gender,live.version,key,id)[0]?.values;
    const primary=explicit[key+"_tone1"]??worn[key+"_tone1"];
    // A preview colour is not a catalogue swatch. Unknown items use the
    // builder defaults until the wearer actually picks a colour.
    if(primary==null && !defaults)continue;
    const missing:Fit={};
    for(let i=1;i<=(key==="sock"?4:10);i++){
      const field=key+"_tone"+i;
      if(fit[field]!==-1&&explicit[field]===undefined&&!locks.includes(field))
        missing[field]=worn[field]??defaults?.[field]??primary??defaults![key+"_tone1"];
    }
    if(Object.keys(missing).length)out={...out,...missing};
  }
  return out;
}
export function resettableFabric(v:Fit,locks:string[]=[]){
  return parts.filter(k=>uniformFabric(v,k)&&!palette(live.gender,live.version,k,v[k]).length
    &&!locks.some(x=>x===k||x.startsWith(k+"_tone")));
}
export function originalFabric(v:Fit,locks:string[]=[]){
  const next={...v};
  for(const key of resettableFabric(v,locks)){
    clearTones(next,key);
    // Explicit reset only when the old item would otherwise retain its tones.
    if(v[key]===live.current[key])for(let i=1;i<=(key==="sock"?4:10);i++){
      const field=key+"_tone"+i;
      if(live.current[field]>=0)next[field]=-1;
    }
  }
  return next;
}
export function change(v: Fit, k: string, n: number, locks: string[] = [], tones:Fit={}) {
  const restored:string[]=[];
  const root = k.split("_tone")[0],
    out = { ...v };
  if (locks.includes(k) || locks.includes(root)) return v;
  if((k==="top"||k==="bottom")&&isDress(n)){
    if(["outfit","top","bottom"].some(x=>locks.includes(x)))return v;
    delete out.outfit;out.clothing_type=1;
    if(!(out.footwear>=0))out.footwear=0;
    if(v.top===n&&v.bottom===n)return fillFabric(out,["top","bottom"],locks);
    for(const part of ["top","bottom"]){
      clearTones(out,part);
      out[part]=n;
      Object.assign(out,palette(live.gender,live.version,part,n)[0]?.values);
    }
    return out;
  }
  if((k==="top"||k==="bottom")&&isDress(v.top)&&v.bottom===v.top){
    const other=k==="top"?"bottom":"top";
    if(locks.includes(other))return v;
    restored.push(other);
    clearTones(out,other);out[other]=base[other];
    Object.assign(out,palette(live.gender,live.version,other,base[other])[0]?.values);
  }
  if (k === "outfit" && n >= 0) {
    if (locks.some((x) => parts.includes(x.split("_tone")[0]))) return v;
    for (const key in out)
      if (parts.includes(key.split("_tone")[0])) delete out[key];
    out.clothing_type = 3;
  } else if (parts.includes(root) || k === "outfit") {
    if (v.outfit >= 0 && locks.includes("outfit")) return v;
    delete out.outfit;
    out.clothing_type = 1;
    for (const key of ["top", "bottom", "footwear"] as const)
      if (!(out[key] >= 0)){ restored.push(key);clearTones(out,key);
        out[key] = live.current[key] >= 0 ? live.current[key] : base[key]; }
  }
  // Do not carry palette channels from an unrelated accessory into a save.
  if(["hat","bag","glasses"].includes(k)&&v[k]!==n){
    if(locks.some(x=>x.startsWith(k+"_tone")&&x in v))return v;
    clearTones(out,k);
    if(n>=0)Object.assign(out,observed({...tones,[k]:n},k,n));
  }
  if(parts.includes(k)&&v[k]!==n){
    if(locks.some(x=>x.startsWith(k+"_tone")&&x in v))return v;
    clearTones(out,k);
  }
  if (n === -1 && ["outfit", "outerwear", "sock"].includes(k)) delete out[k];
  else out[k] = n;
  if(parts.includes(k)&&n>0&&Object.keys(tones).length){
    clearTones(out,k);
    Object.assign(out,observed({...tones,[k]:n},k,n));
  }
  if(parts.includes(root)&&!restored.includes(root))restored.push(root);
  return restored.length?fillFabric(out,restored,locks):out;
}
export function match(v: Fit, hue: number, locks: string[]) {
  let out = v;
  for (const k of ["top", "outerwear", "bottom", "footwear"]) {
    if(k==="bottom"&&isDress(v.top)&&v.bottom===v.top)continue;
    if (v[k] == null || v[k] < 0 || v.outfit >= 0) continue;
    const target =
      k === "bottom" ? 0x202127 : k === "footwear" ? 0xf7f5e9 : hue;
    const distance = (n: number) =>
      [0, 8, 16].reduce(
        (a, i) => a + (((n >> i) & 255) - ((target >> i) & 255)) ** 2,
        0,
      );
    const nearest = palette(live.gender, live.version, k, v[k])
      .slice()
      .sort((a, b) => distance(a.primary) - distance(b.primary))[0];
    if (nearest) out = paint(out, k, nearest.values, locks);
  }
  return out;
}
export type Store = {
  v: Fit;
  stars: string[];
  saved: Look[];
  cards: Look[];
  history: Look[];
  folders: Record<string, string[]>;
  extra: Record<string, number[]>;
  recent: string[];
  events: number[];
  locks: string[];
  sound: boolean;
};
export function bagIds(s: Store) {
  const ids = [
    s.v.bag, live.current.bag, ...(s.extra.bag || []), ...catalog.bag,
    ...[...s.saved, ...s.cards, ...(live.history || [])].map(l => l.v.bag),
    ...[...s.stars, ...s.recent, ...Object.values(s.folders).flat()]
      .filter(t => /^bag:\d+$/.test(t)).map(t => Number(t.slice(4))),
  ];
  return [...new Set(ids.filter(id => Number.isSafeInteger(id) && id > 0 && id <= 2147483647))];
}
export const initial: Store = {
  v: live.current,
  stars: [],
  saved: live.looks,
  cards: [],
  history: [],
  folders: {},
  extra: live.extra,
  recent: [],
  events: [],
  locks: [],
  sound: false,
};
export function importData(raw: any, s: Store): Store {
  if (raw?.version === "locker-studio-1" && raw.style && raw.style !== live.style)
    throw Error("Different avatar style");
  const result = structuredClone(s);
  const items = (arr: any) =>
    Array.isArray(arr)
      ? arr.filter(
          (t) =>
            typeof t === "string" &&
            /^[a-z_]+:\d{1,9}$/.test(t) &&
            Object.hasOwn(catalog, t.split(":")[0]),
        )
      : [];
  let recognised = false;
  if (raw?.version === 2 || raw?.version === "locker-studio-1") {
    recognised = true;
    result.stars = [
      ...new Set([...s.stars, ...items(raw.favourites || raw.stars)]),
    ];
    for (const f of Array.isArray(raw.folders)
      ? raw.folders
      : Object.entries(raw.folders || {}).map(([name, ids]) => ({
          name,
          ids,
        }))) {
      if (!f || !Array.isArray(f.ids)) continue;
      const name = String(f.name || "Imported").slice(0, 40);
      if (Object.hasOwn(Object.prototype, name)) continue;
      result.folders[name] = [
        ...new Set([...(result.folders[name] || []), ...items(f.ids)]),
      ];
    }
  }
  for (const field of ["saved", "cards", "history"] as const) {
    const rows =
      field === "saved"
        ? Array.isArray(raw)
          ? raw
          : raw.looks || raw.saved || raw.presets
        : field === "cards"
          ? raw.cards || raw.plusCards
          : raw.history || raw.entries;
    if (!Array.isArray(rows)) continue;
    for (const r of rows.slice(0, 500)) {
      if (
        !r ||
        (r.style && r.style !== live.style) ||
        (r.key && r.key !== live.style)
      )
        continue;
      try {
        const v = clean(r.v || r.values || r.option_ids);
        recognised = true;
        if (!result[field].some((l) => canon(l.v) === canon(v)))
          result[field].push({
            v,
            name: String(r.name || r.title || "Imported").slice(0, 40),
            color: /^#[a-f0-9]{6}$/i.test(r.color) ? r.color : "#ffe721",
          });
      } catch {}
    }
  }
  if (!recognised) throw Error("No compatible records");
  return result;
}

