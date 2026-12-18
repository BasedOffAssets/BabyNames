
import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import { live, csrf, storageStyle } from "./account";
async function readCollection():Promise<RecordState>{
  const response=await fetch("/studio/collection",{
    method:"POST",redirect:"error",signal:typeof AbortSignal.timeout==="function"?AbortSignal.timeout(12000):undefined,
    body:new URLSearchParams({_csrf:csrf,style:live.style,op:"read"})
  });
  if(!response.ok)throw Error("Collection unavailable");
  return response.json();
}
import { canon, type Store } from "./model";
export type Shelf = Pick<Store, "stars" | "folders" | "cards">;
export type RecordState = Shelf & { revision: number; updated?: number };
const localKey = "locker.shelf." + storageStyle;
const empty: Shelf = { stars: [], cards: [], folders: {} };
function shelf({ stars, folders, cards }: Shelf) {
  return { stars, folders, cards };
}
function same(a: Shelf, b: Shelf) {
  return JSON.stringify(shelf(a)) === JSON.stringify(shelf(b));
}
function combine<T>(
  before: T[],
  mine: T[],
  remote: T[],
  key: (v: T) => string,
) {
  const old = new Set(before.map(key)),
    local = new Set(mine.map(key));
  const result = new Map(
    remote
      .filter((x) => !old.has(key(x)) || local.has(key(x)))
      .map((x) => [key(x), x]),
  );
  for (const x of mine) if (!old.has(key(x))) result.set(key(x), x);
  return [...result.values()];
}
export function merge(base: Shelf, mine: Shelf, remote: Shelf): Shelf {
  const keys = new Set([
    ...Object.keys(remote.folders),
    ...Object.keys(mine.folders),
  ]);
  const folders = Object.fromEntries(
    [...keys].map((k) => [
      k,
      combine(
        base.folders[k] || [],
        mine.folders[k] || [],
        remote.folders[k] || [],
        String,
      ),
    ]),
  );
  return {
    folders,
    stars: combine(base.stars, mine.stars, remote.stars, String),
    cards: combine(
      base.cards,
      mine.cards,
      remote.cards,
      (c) => canon(c.v) + c.color,
    ),
  };
}
export function hydrate(local: Store) {
  let data;
  try {
    data = JSON.parse(localStorage.getItem(localKey) || "null");
  } catch {}
  const usable = (x: Shelf) =>
    x &&
    Array.isArray(x.stars) &&
    x.stars.every((t) => typeof t === "string") &&
    Array.isArray(x.cards) &&
    x.cards.every((c) => c?.v && typeof c.name === "string") &&
    x.folders &&
    typeof x.folders === "object" &&
    Object.values(x.folders).every(
      (a) => Array.isArray(a) && a.every((t) => typeof t === "string"),
    );
  if (!usable(data?.mine) || (data.base && !usable(data.base))) data = null;
  const remote = live.collection;
  if (!remote) return data ? { ...local, ...shelf(data.mine) } : local;
  const mine = data?.mine || local;
  return {
    ...local,
    ...(same(data?.base || empty, mine)
      ? shelf(remote)
      : merge(data?.base || empty, mine, remote)),
  };
}
export function useSync(
  s: Store,
  ready: boolean,
  set: Dispatch<SetStateAction<Store>>,
) {
  const base = useRef(live.collection),
    busy = useRef(false);
  const [status, report] = useState("Checking sync…"),
    [attempt, retry] = useState(0);
  const again = () => retry((n) => n + 1);
  useEffect(() => {
    let active=true,loading=false;
    const pull=async()=>{
      if(document.hidden||!navigator.onLine||busy.current||loading)return;
      loading=true;
      try{
        const previous=base.current,latest=await readCollection();
        if(!active||busy.current||previous!==base.current||!Number.isInteger(latest.revision)||latest.revision<=(previous?.revision??-1))return;
        base.current=latest;
        set(o=>({...o,...merge(previous||empty,o,latest)}));again();
      }catch{}finally{loading=false}
    };
    const reconnect=()=>{again();void pull()};
    const timer=setInterval(pull,60000);
    window.addEventListener("focus",pull);
    window.addEventListener("online", reconnect);
    return () => {active=false;clearInterval(timer);window.removeEventListener("focus",pull);window.removeEventListener("online", reconnect)};
  }, []);
  useEffect(() => {
    if (!ready) return;
    const remote = base.current,
      mine = shelf(s);
    let cached = true;
    try {
      localStorage.setItem(localKey, JSON.stringify({ base: remote, mine }));
    } catch {
      cached = false;
    }
    if (!remote) {
      report("Sync unavailable · reload to reconnect");
      return;
    }
    if (busy.current) {
      report("Saving collection…");
      return;
    }
    if (same(remote, mine)) {
      report(
        remote.updated
          ? "Collection synced · " + new Date(remote.updated).toLocaleString()
          : "Collection ready",
      );
      return;
    }

    report("Saving collection…");
    const timer = setTimeout(async () => {
      if(remote!==base.current)return;
      busy.current = true;
      try {
        const res = await fetch("/studio/collection", {
          method: "POST",
          signal:
            typeof AbortSignal.timeout === "function"
              ? AbortSignal.timeout(20000)
              : undefined,
          body: new URLSearchParams({
            _csrf: csrf,
            style: live.style,
            revision: String(remote.revision),
            data: JSON.stringify(mine),
          }),
        });
        if (res.status === 401 || res.status === 403) {
          report(
            cached
              ? "Pending sync · sign in again"
              : "Unsaved · export a backup",
          );
          return;
        }
        if (res.status !== 200 && res.status !== 409) throw Error();
        const latest: RecordState = await res.json();
        if (!Number.isInteger(latest.revision)) throw Error();
        base.current = latest;
        if (res.status === 409)
          set((o) => ({ ...o, ...merge(remote, o, latest) }));
        again();
      } catch {
        report(
          cached
            ? "Pending sync · saved on device"
            : "Unsaved · export a backup",
        );
      } finally {
        busy.current = false;
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [s.stars, s.cards, s.folders, ready, attempt]);
  return { status, again };
}
