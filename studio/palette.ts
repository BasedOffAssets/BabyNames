import {live} from "./account";
import {dress,fabric} from "../src/wearables";
import data from "./colours.json";
import type { Fit } from "./model";
type Link = { groups: number[]; default: number[] };
const links = data.items as Record<number, Record<string, Link>>;
const groups = data.groups as Record<number, number[][]>;
export function forStyle(gender: number, style: number) {
  return style === 5 ? links[gender] || {} : {};
}
// Discovery pages replace the dress array. Rebuild once per page, not per tile.
let dressPage:number[]|undefined;
let dressIds=new Set<number>();
export function isDress(id:number){
  const page=live.itemFinds?.dress;
  if(page!==dressPage){
    dressPage=page;
    dressIds=new Set(page);
  }
  return id===dress||dressIds.has(id);
}
const cache = new Map<string, ReturnType<typeof buildPalette>>();
export function palette(gender: number, style: number, k: string, id: number) {
  const key = [gender, style, k, id].join(":");
  const prior=cache.get(key);
  if(prior)return prior;
  const rows=buildPalette(gender,style,k,id);
  // IDs without a published palette can be unbounded.
  if(rows.length)cache.set(key,rows);
  return rows;
}
function buildPalette(gender: number, style: number, k: string, id: number) {
  if(style===5&&id===dress&&(k==="top"||k==="bottom"))
    return [{primary:fabric[0],default:true, values:Object.fromEntries(fabric.map((n,i)=>[k+"_tone"+(i+1),n])) as Fit}];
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
  if(isDress(v.top)&&v.bottom===v.top&&(k==="top"||k==="bottom")){
    const other=k==="top"?"bottom":"top";
    if(locks.includes(other))return v;
    values={...values};
    for(const [key,val] of Object.entries(values))if(key.startsWith(k+"_tone"))values[other+key.slice(k.length)]=val;
  }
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
  glasses: [
    { 2446: "#4e9dca", 2447: "#ae7750", 2448: "#434a4b", 2449: "#9c512d" },
    { 1367: "#27272a", 2401: "#f5cece", 2402: "#ffffff", 2403: "#303e8c" },
    { 2436: "#242429", 2438: "#f9dce0", 2439: "#ffffff", 2440: "#995732" },
    { 1368: "#383b3a", 2453: "#ffec58", 2454: "#888a96" },
    { 2455: "#ac7937", 2456: "#f8dc32", 2457: "#ffffff" },
    { 2458: "#8b8c94", 2459: "#26272b", 2460: "#212323", 2461: "#ffffff", 2462: "#777982" },
    { 2463: "#b6344b", 2464: "#b72437", 2465: "#ffffff" },
    { 2466: "#29282b", 2467: "#77452d", 2468: "#ffffff", 2469: "#242629" },
    { 2470: "#ffefcc", 2471: "#ffffff", 2472: "#fff5e5" },
    { 1369: "#373633", 2479: "#ffe565", 2480: "#a8a8ab" },
    { 2362: "#28272b", 2363: "#c32a38", 2364: "#905731" },
    { 2365: "#1e2024", 2366: "#232527", 2367: "#94562e", 2368: "#efc9cd", 2369: "#a2bbbf" },
    { 2370: "#ecefff", 2371: "#babbc0", 2372: "#38abe6", 2373: "#6b188f", 2374: "#27272a" },
    { 1371: "#282829", 2375: "#3827bf", 2376: "#ffd741", 2377: "#bc4f20" },
    { 2378: "#ffffff", 2379: "#9f5c35", 2380: "#3c88df" },
    { 2381: "#469540", 2382: "#2c2f36", 2383: "#27282a" },
    { 1373: "#29292d", 2384: "#90492e", 2385: "#8a9090", 2386: "#885330", 2387: "#f7ffff" },
    { 2388: "#242424", 2389: "#7e422a", 2390: "#864a30" },
    { 2391: "#948c89", 2392: "#84bc67", 2393: "#4764bc" },
    { 2394: "#593727", 2396: "#9b5632" },
    { 2397: "#262629", 2398: "#252931" },
    { 2404: "#28282a", 2405: "#2c96df", 2406: "#443582", 2407: "#7a4c33", 2408: "#f8d7dc" },
    { 1374: "#28282a", 2409: "#232327", 2410: "#c69058", 2411: "#cee556", 2412: "#e74255", 2413: "#87533a" },
    { 2416: "#282829", 2417: "#242524", 2418: "#ad734b" },
    { 2420: "#232226", 2421: "#2a3030", 2422: "#90532a", 2423: "#d6434a", 2424: "#efb4bd" },
    { 2425: "#333537", 2426: "#252626", 2427: "#8b9099" },
    { 2428: "#d4a645", 2429: "#252627", 2430: "#1b1b20", 2431: "#87542b", 2432: "#eeeeff" },
    { 2433: "#414649", 2435: "#29292d" },
    { 2474: "#27272a", 2475: "#71442d", 2476: "#409a95" },
    { 2477: "#fbf051", 2478: "#a56d36" },
    { 2900: "#222326", 2901: "#765334" },
    { 2841: "#1b1a1c", 2842: "#532322" },
    { 2853: "#303035", 2854: "#932932", 2855: "#2938af" },
  ],
  hat: [
    { 1376: "#657c55", 2488: "#c59a62", 2489: "#454a50", 2490: "#efefef" },
    { 2332: "#303235", 2491: "#ffffff", 2492: "#3465fd", 2493: "#702436" },
    { 2333: "#2a3031", 2494: "#ffffff", 2495: "#3466ff", 2496: "#6f2035" },
    { 2336: "#f78632", 2497: "#b33130", 2498: "#56f58b", 2499: "#353737", 2500: "#ffffff", 2501: "#3163fb", 2502: "#f8a1bb", 2503: "#ffe547" },
    { 1377: "#c83838", 2504: "#ffffff", 2505: "#789878", 2506: "#e7ac61" },
    { 1378: "#299352", 2511: "#cbd7de", 2512: "#efbb76", 2513: "#77354a" },
    { 1379: "#39a85c", 2349: "#a1aeb3", 2350: "#e7b775", 2351: "#712c42" },
    { 1382: "#49494c", 2560: "#ffca27", 2561: "#c43232", 2562: "#374b64" },
    { 1385: "#b73231", 2557: "#313131", 2558: "#ffe242", 2559: "#3262ed" },
    { 2346: "#895637", 2347: "#343434", 2522: "#ffffff", 2348: "#763785" },
    { 1386: "#c03e38", 2519: "#282828", 2520: "#ffe94c", 2521: "#386cfb" },
    { 2525: "#373738", 2526: "#3665f4", 2527: "#276445", 2528: "#fedc30" },
    { 2529: "#c23743", 2530: "#33343a", 2531: "#74369a", 2532: "#3561e7" },
    { 2533: "#bd332b", 2534: "#242426", 2535: "#ffdc31", 2536: "#ec90aa" },
    { 2537: "#f6b4aa", 2538: "#db7194", 2539: "#896e50" },
    { 2563: "#424243", 2564: "#633e2d", 2565: "#f298b4", 2566: "#c69bdf" },
    { 2359: "#ffffff", 2361: "#252629", 2360: "#96dbfc", 2485: "#c7d0d3", 2484: "#f594b9", 2486: "#773c8f", 2487: "#712139" },
    { 1375: "#313231", 2352: "#ffffff", 2353: "#b8c3ca", 2354: "#e3b579", 2355: "#3466ff", 2356: "#fed2d2", 2358: "#c33232", 2357: "#89884b" },
    { 2507: "#303233", 2508: "#27714f", 2509: "#b33237", 2510: "#ce7237" },
    { 2868: "#2c2c30", 2869: "#733d2d", 2870: "#a06a39", 2871: "#ffefc7" },
    { 2856: "#303032", 2857: "#643429", 2858: "#9d6835", 2859: "#fff5d3" },
    { 2864: "#28282a", 2865: "#713a2b", 2866: "#a16d3f", 2867: "#ffefc9" },
    { 2860: "#2d2d2f", 2861: "#753f31", 2862: "#a06c37", 2863: "#fff1d2" },
    { 2880: "#826744", 2878: "#b7885d", 2879: "#969696" },
    { 2874: "#2d2c30", 2876: "#919191", 2875: "#b42e35" },
    { 2882: "#303033", 2883: "#9b9b9d", 2884: "#f8c3cd" },
    { 2835: "#242425", 2836: "#ac9463", 2838: "#483833", 2839: "#2567db" },
    { 2787: "#ffd833", 2788: "#ffffff", 2789: "#2b58bc" },
    { 2790: "#f894b5", 2791: "#ffec53", 2792: "#387eee", 2793: "#d43542" },
    { 2794: "#f4d693", 2795: "#434344", 2796: "#ffecbc", 2797: "#bebfc2" },
    { 2798: "#323335", 2799: "#f4d9b4", 2800: "#ffffff", 2801: "#273968" },
    { 2783: "#3248ab", 2784: "#262526" },
    { 2777: "#292b2d", 2778: "#6f6f70", 2779: "#d4d4d4", 2785: "#6f2334" },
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

// Accessory variants replace a catalogue ID. Garment palettes change tone channels.
export function familyFor(style:number,k:string,id:number) {
  return style===5 ? variants[k]?.find(group=>Object.hasOwn(group,id)) : undefined;
}
export function choicesFor(gender:number,style:number,k:string,id:number) {
  const family=familyFor(style,k,id);
  if(!family)return palette(gender,style,k,id);
  return Object.entries(family).map(([item,ink])=>({
    primary:parseInt(ink.slice(1),16), values:{[k]:Number(item)}, default:Number(item)===id,
  }));
}
