import type { Fit, Look } from "./model";
import {useSyncExternalStore} from "react";
type Appearance = {scene:string,frame:string};
type Account = {
  experiments?:boolean;
  firstVisit?: boolean;
  isAdmin: boolean;
  appearance: Appearance;
  paid?:Record<string,"personal"|"catalogue"|"purchase">;
  rememberedUntil?:number;
  rgbEyes?:import("./rgb-eyes").EyeStatus;
  scanKeys?: string[];
  findCursors?:Record<string,number>;
  foundAt?: Record<string,number>;
  recoveredShirts?: Record<number,boolean>;
  itemFinds?: Record<string,number[]>;
  controls?: {linked?: boolean; chat?: boolean; editing?: boolean};
  display?: {room:number;finish:number};
  switchable?: {id:string,name:string,connected:boolean,appearance:Appearance}[];
  profile?: string;
  profileName?: string;
  collection: import("./sync").RecordState | null;
  saved: boolean;
  current: Fit;
  fixed?: Fit;
  gender: number;
  version: number;
  style: string;
  base: string;
  history: Look[];
  looks: Look[];
  catalog: Record<string, number[]>;
  extra: Record<string, number[]>;
  notices: string[];
};
export const live: Account = JSON.parse(
  document.getElementById("account-view")!.textContent!,
);
export const storageStyle = live.profile ? live.profile + "." + live.style : live.style;
export const csrf =
  document.querySelector<HTMLMetaElement>("meta[name=csrf]")!.content;
export function delta(v: Fit) {
  const result: Fit = {};
  for (const [k, n] of Object.entries(v))
    if (live.current[k] !== n || (k.includes("_tone") && v[k.split("_tone")[0]] !== live.current[k.split("_tone")[0]])) result[k] = n;
  for (const k of ["outerwear", "sock", "outfit"]) {
    if (k !== "outfit" && v.outfit >= 0) continue;
    if (v[k] === undefined && live.current[k] >= 0) result[k] = -1;
  }
  return result;
}
export async function request(
  route: "paid" | "recheck" | "apply" | "fit" | "remove" | "photo",
  v: Fit,
  fields: Record<string, string> = {},
) {
  const res = await fetch("/studio/" + route, {
    method: "POST",
    body: new URLSearchParams({
      ...fields,
      _csrf: csrf,
      _base: live.base,
      changes: JSON.stringify(delta(v)),
    }),
  });
  if(res.status===401)window.dispatchEvent(new Event("locker-expired"));
  if (res.status === 401 || res.status === 403)
    throw Error("Session expired. Reload and sign in again.");
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw Object.assign(Error(data?.error || "Request failed. Reload and check your avatar."),{verification:data?.verification,paid:data?.paid});
  }
  return res;
}


const listeners = new Set<()=>void>();
function subscribe(fn:()=>void) {
  listeners.add(fn);
  return ()=>{listeners.delete(fn)};
}
export function useAppearance(){
  return useSyncExternalStore(subscribe,()=>live.appearance);
}
export function updateAppearance({scene="Vice",frame="Bare"}={}) {
  if(scene===live.appearance?.scene && frame===live.appearance?.frame)return;
  live.appearance={scene,frame};
  listeners.forEach(fn=>fn());
}
