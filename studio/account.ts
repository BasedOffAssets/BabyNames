import type { Fit, Look } from "./model";
export type Print = {
  date: string;
  first: string;
  last: string;
  colors: string[];
  view: number;
};
type Account = {
  controls?: {cards?: boolean; editing?: boolean};
  display?: {room:number;finish:number};
  switchable?: {id:string,name:string}[];
  profile?: string;
  profileName?: string;
  prints?: Print[];
  collection: import("./sync").RecordState | null;
  saved: boolean;
  current: Fit;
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
    if (live.current[k] !== n) result[k] = n;
  for (const k of ["outerwear", "sock", "outfit"]) {
    if (k !== "outfit" && v.outfit >= 0) continue;
    if (v[k] === undefined && live.current[k] >= 0) result[k] = -1;
  }
  return result;
}
export async function request(
  route: "apply" | "fit" | "remove" | "photo",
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
    throw Error(data?.error || "Request failed. Reload and check your avatar.");
  }
  return res;
}
