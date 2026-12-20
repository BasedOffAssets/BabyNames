import {Bench,Capsule,IdTray,Fresh,useLockerShelf,taste,logTry,coordinate,modes} from "./workbench";
import {CatalogueEnd} from "./catalogue-end";
import {useRgbEyes,RgbEyes} from "./rgb-eyes";
import {WindowGrid,CachedShot} from "./precision";
import {Wheel,usePortraitHistory,portraitFit} from "./face-tools";
import {refs} from "./model";
import {clothes} from "./social";
import {evidence,Review,useQueue} from "./evidence";
import {Layers} from "lucide-react";
import {Runway,PortraitRoom} from "./stages";
import defaults34 from "./base.json";
import {Frame,Scene,ProfileName} from "./portrait";
import {useAppearance} from "./account";
function ToneIcon({children}){return <Frame compact frame={useAppearance().frame}>{children}</Frame>}
import {Spotlight,Editorial} from "./spotlight";
import {exportStarted} from "./island-events";
import {Settings,Library,Explorer} from "./upgrade";
import {Alerts} from "./social";
import {jewels} from "../src/jewellery";
import {Gem,Cloud,RefreshCw,Shield,LogOut,Unlock,Users} from "lucide-react";
import {isDress} from "./model";
import Friends from "./friends";
import {MessageCircle} from "lucide-react";
import {dress,clearTones} from "../src/wearables";
import {AccountBar,syncDisplay} from "./experience";
import { storageStyle } from "./account";
import { LinkPanel } from "./link-panel";
import { extraWearables, linkFolder, linkItems } from "./avatar-link";
import {
  Pass,
  Backups,
  preferences,
  savePrefs,
} from "./club-tools";
import { House } from "lucide-react";
import { useLayoutEffect, useState, useEffect, useRef, useMemo, type ReactNode } from "react";
import {
  Shirt,
  Backpack,
  Glasses,
  Scissors,
  Smile,
  CircleDot,
  Blend,
  ScanEye,
  FileJson,
  Layers3,
  UserRound,
  EyeClosed,
  FolderHeart,
  Aperture,
  CopyPlus,
  Rows3,
  SwatchBook,
  BadgeCheck,
  Trophy,
  BookOpen,
  ScanFace,
  Hash,
  ChevronLeft, ChevronRight,
  ArrowRight,
  ArrowUpRight,
  Lock,
  LockOpen,
  Heart,
  Check,
  Search,
  X,
  Undo2,
  Redo2,
  Settings2,
  Shuffle,
  Camera,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
  SplitSquareHorizontal,
  BookmarkPlus,
  ChevronDown,
  Expand,
  Download,
  Trash2,
  Plus,
  Palette,
  Eye,
  LoaderCircle,
} from "lucide-react";
import {
  catalog,
  initial,
  type Store,
  type Fit,
  type Look,
  clean,
  change,
  match,
  canon,
  src,
  hex,
  names,
  label,
  tag,
  parts, fillFabric, recoverClothing,
  slots,
  resolveLook,
  dna,
} from "./model";
import { live, csrf, request, delta } from "./account";
import { Swatches } from "./swatches";
import { hydrate, useSync } from "./sync";
import { choicesFor, paint } from "./palette";
import codes from "./dispatch.json";
import archive from "./archive.json";
import { inspect as inspectCloset, type Piece } from "./closet";
const key = "locker2.studio.settings." + storageStyle;
function localState() {
  try {
    const readLocal = (name: string, fallback: any) => {
      const raw = localStorage.getItem(name);
      if (!raw) return fallback;
      try {
        return JSON.parse(raw) ?? fallback;
      } catch {
        return fallback;
      }
    };
    const local = readLocal(key, {});
    // Only adopt the old shared cache for the first avatar style that opens it.
    const owner = "locker2.legacyStyle";
    if (!live.profile && !localStorage.getItem(owner)) localStorage.setItem(owner, live.style);
    const get = (name: string) =>
      readLocal(
        key + "." + name,
        !live.profile && localStorage.getItem(owner) === live.style
          ? readLocal("locker2." + name, [])
          : [],
      );
    const stars = get("favourites"),
      folders = get("folders"),
      recent = get("recent");
    const previous = get("plusCards");
    const loaded = {
      ...initial,
      sound: !!local.sound,
      locks: Array.isArray(local.locks)
        ? local.locks.filter((k: unknown) => typeof k === "string")
        : [],
      events: Array.isArray(local.events)
        ? local.events.filter(Number.isFinite)
        : [],
      stars: Array.isArray(stars)
        ? stars.filter((t) => typeof t === "string")
        : [],
      recent: Array.isArray(recent)
        ? recent.filter((t) => typeof t === "string")
        : [],
      folders: Object.fromEntries(
        Array.isArray(folders)
          ? folders
              .filter(
                (f) => typeof f?.name === "string" && Array.isArray(f.ids),
              )
              .map((f) => [
                f.name,
                f.ids.filter((t: unknown) => typeof t === "string"),
              ])
          : [],
      ),
      cards: Array.isArray(local.cards)
        ? local.cards.filter((c: any) => c?.v && typeof c.name === "string")
        : (Array.isArray(previous) ? previous : [])
            .filter((l: any) => l?.style === live.style && l.values)
            .map((l: any) => ({
              name: l.name || "My card",
              color: "#ffea22",
              v: clean(l.values),
            })),
    };
    try {
      const draft = JSON.parse(localStorage.getItem(key + ".draft") || "null");
      if (draft && canon(draft.v) !== canon(live.current))
        loaded.history = [
          { name: "Last device draft", time:draft.time, v: clean(draft.v), color: "#ffea22" },
        ];
    } catch {}
    return hydrate(loaded);
  } catch {
    return hydrate(initial);
  }
}
const pages = [
  "Wardrobe",
  "Face studio",
  "Code index",
  "Looks",
  "Friends",
  "Home",
  "Settings",
];
const routes = ["wardrobe", "studio", "vault", "looks", "friends", "home","settings"];
const icons = [Shirt, ScanFace, Hash, FolderHeart, MessageCircle, House];
const wardrobes = [
  "hat",
  "outfit",
  "glasses",
  "top",
  "outerwear",
  "bottom",
  "footwear",
  "sock",
  "bag",
];
const categories=live.version===5?["dress"]:[];
const group=(x:string,n?:number)=>(x==="top"||x==="bottom")&&isDress(n)?"dress":x;
const titles: Record<string, string> = {
  ...names,
  piercings:"Piercings",
  ...Object.fromEntries(Object.entries(jewels).flatMap(([key,[label,,count]])=>[[key,label],...Array.from({length:count},(_,i)=>[key+"_tone"+(i+1),label+" colour "+(i+1)])])),
  dress:"Dresses",
  pupil_tone: "Eye colour",
  skin_tone: "Skin",
  hair_treatment_tone: "Highlights",
  brow_tone: "Brows",
  hair_tone: "Hair colour",
  lipstick_tone: "Lipstick",
  eyeshadow_tone: "Eyeshadow",
  blush_tone: "Blush",
  beard_tone: "Beard colour",
  eye: "Eye shape",
  brow: "Brow shape",
  is_tucked: "Tucked shirt",
};
const title = (k: string) =>
  titles[k] || k.replace(/_tone(\d+)$/, " colour $1").replaceAll("_", " ").replace(/^./, (x) => x.toUpperCase());
const faces = [
  ...new Set([
    "pupil_tone",
    "hair",
    "ring",
    "eye",
    "eye_size",
    "eye_spacing",
    "eyelash",
    "eye_details",
    "eyeshadow_tone",
    "hair_tone",
    "hair_treatment_tone",
    "skin_tone",
    "lipstick_tone",
    "blush_tone",
    "beard_tone",
    "brow_tone",
    ...Object.keys(catalog),
  ]),
].filter((k) => !wardrobes.includes(k) && (k==="ring"||k==="hair"||catalog[k]?.length));
const lookup = new Map(codes.map((row) => [tag(row.k, row.id), row.name]));
const codesBySlot=new Map<string,number[]>();
if(live.version===5)for(const {k,id} of codes){
  if(!codesBySlot.has(k))codesBySlot.set(k,[]);
  codesBySlot.get(k)!.push(id);
}
const archived = new Map(
  archive.map((row) => [
    tag(row.category, row.id),
    row.collection + " · " + row.title,
  ]),
);
const itemName = (k: string, n: number) =>
  group(k,n)==="dress"?"Dress #"+n:lookup.get(tag(k, n)) || archived.get(tag(k, n)) || label(k, n);
const readPage = () =>
  routes.indexOf(location.hash.slice(1).toLowerCase()) < 0
    ? 5
    : routes.indexOf(location.hash.slice(1).toLowerCase());
const tone = (k: string) => /_tone\d*$/.test(k);
const toggle = (a: string[], id: string) =>
  a.includes(id) ? a.filter((x) => x !== id) : [id, ...a];
const root = (k: string) => k.split("_tone")[0];
function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();exportStarted(a.download);
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function colours(n: number) {
  return hex(n).toUpperCase();
}
function Icon({ name, children, ...props }: any) {
  return (
    <button type="button" title={name} aria-label={name} {...props}>
      {children}
    </button>
  );
}
function Art({
  cache=false,
  v,
  k = "",
  r = 0,
  priority = false,
}: {
  v: Fit;
  k?: string;
  r?: number;
  priority?: boolean;
  cache?: boolean;
}) {
  const [failed, fail] = useState(""),
    [reload, bump] = useState(0);
  const url = src(v, r);
  const [scale, y] =
    k === "hat"
      ? [197, 18]
      : k === "hair"
        ? [204, 20]
        : k === "glasses" || Object.hasOwn(jewels,k) || (faces.includes(k) && k !== "body" && k!=="ring")
          ? [245, 22]
          : k === "bag" ? [120, 52] : k === "top" || k === "outerwear"
            ? [183, 47]
            : k === "footwear" || k === "sock"
              ? [222, 84]
              : k === "bottom"
                ? [180, 70]
                : [80, 50];
  if(cache)return <CachedShot key={url} {...{url,scale,y}}/>;
  return failed === url ? (
    <span className="fail">Preview unavailable</span>
  ) : (
    <img
      alt=""
      referrerPolicy="no-referrer"
      draggable={false}
      key={url + "-" + reload}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      style={{ width: scale + "%", transform: "translate(-50%,-" + y + "%)" }}
      src={url}
      onLoad={(e) => {
        e.currentTarget.dataset.ready = "yes";
      }}
      onError={() => (reload < 1 ? bump(1) : fail(url))}
    />
  );
}
// Keep the grid geometry intact while releasing full-size offscreen previews.
const tiles16=new WeakMap<Element,(visible:boolean)=>void>();
let tileObserver:IntersectionObserver|undefined;
function TileImage({v,k}:{v:Fit;k:string}){
  const node=useRef<HTMLSpanElement>(null);
  const [near,setNear]=useState(!window.IntersectionObserver);
  useEffect(()=>{
    const el=node.current;
    if(!el||!window.IntersectionObserver)return;
    tileObserver??=new IntersectionObserver(entries=>{
      for(const entry of entries)tiles16.get(entry.target)?.(entry.isIntersecting);
    },{rootMargin:innerWidth<=820?"90px 0px":"240px 0px"});
    tiles16.set(el,setNear);
    tileObserver.observe(el);
    return ()=>{tiles16.delete(el);tileObserver?.unobserve(el)};
  },[]);
  return <span ref={node} className="shot">{near&&<Art cache v={v} k={k} priority/>}</span>;
}
function Modal({
  name,
  close,
  children,
}: {
  name: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const swipe=useRef(0);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      aria-label={name}
    >
      <div className="sheet">
        <div className="pull10" aria-hidden="true"
         onTouchStart={e=>{swipe.current=e.touches[0].clientY}}
         onTouchEnd={e=>{if(e.changedTouches[0].clientY-swipe.current>55)close()}}><i/></div>
        <div className="line">
          <h2>{name}</h2>
          <Icon name="Close" onClick={close}>
            <X />
          </Icon>
        </div>
        {children}
      </div>
    </dialog>
  );
}
function Colour({ value, on }: { value?: number; on: (n: number) => void }) {
  const [h, H] = useState(colours(Math.max(0, value ?? 0))),
    [d, D] = useState(String(Math.max(0, value ?? 0)));
  const valid =
    /^#?[a-f0-9]{6}$/i.test(h) && /^\d{1,8}$/.test(d) && +d <= 16777215;
  function edit(a: string, isHex: boolean) {
    const n = isHex ? parseInt(a.replace("#", ""), 16) : Number(a);
    if (isHex) {
      H(a);
      D(/^#?[a-f0-9]{6}$/i.test(a) ? String(n) : "");
    } else {
      D(a);
      H(/^\d{1,8}$/.test(a) && n <= 16777215 ? colours(n) : "");
    }
  }
  return (
    <form
      className="tint"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) on(+d);
      }}
    >
      <input
        type="color"
        aria-label="Colour picker"
        value={valid ? hex(+d) : "#000000"}
        onChange={(e) => edit(e.target.value, true)}
      />
      <label>
        Hex
        <input
          value={h}
          maxLength={7}
          onChange={(e) => edit(e.target.value, true)}
        />
      </label>
      <label>
        Decimal
        <input
          inputMode="numeric"
          value={d}
          maxLength={8}
          onChange={(e) => edit(e.target.value, false)}
        />
      </label>
      <button className="hot" disabled={!valid}>
        Try colour
      </button>
      {!valid && (
        <small>Enter six hex digits or a decimal from 0 to 16777215.</small>
      )}
    </form>
  );
}
function CategoryIcon({ kind }: { kind: string }) {
  const paths: Record<string, string> = {
    dress:"M8 3v3a4 4 0 0 0 8 0V3l2 1-2 7 5 9Q12 23 3 20l5-9-2-7zM8 11h8",
    hat: "M3 14v-2a8 8 0 0 1 16 0v2M12 4V3M3 14l10-2 8 3c2 1 1 3-2 3l-9-2-6 1-1-3ZM13 12c0-4-1-6-3-8",
    outfit:
      "M2 5l5-2 2 2 2-2 5 2-2 4-2-1v6H6V8L4 9 2 5ZM15 12h5l2 9h-3l-2-5-2 5h-3z",
    outerwear:
      "M8 3h8l4 4 2 12-4 1-2-8v9H8v-9L6 20l-4-1L4 7l4-4ZM8 3l4 6 4-6M12 9v12",
    bottom: "M6 3h12l2 18h-5l-3-11-3 11H4L6 3ZM6 7h12",
    footwear:
      "M2 12l2-5c3 2 6 2 8-1l4 5 5 2 1 2v3H2v-6ZM2 15h20M11 11l2-2M14 12l2-1",
    sock: "M9 2h9v13l-9 6c-5 3-9-3-5-6l5-4zM9 6h9m-4 12q-1-5 4-6",
  };
  if (paths[kind])
    return (
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={paths[kind]} />
      </svg>
    );
  const glyphs: Record<string, typeof Shirt> = {
    glasses: Glasses,
    top: Shirt,
    hair: Scissors,
    bag: Backpack,
    piercings:Gem,ring:CircleDot,
    pupil_tone: ScanEye,
    eye: Eye,
    eye_size: CircleDot,
    eye_spacing: Blend,
    eyelash: EyeClosed,
    eye_details: Aperture,
    face_lines: Rows3,
    body: UserRound,
  };
  const Glyph = glyphs[kind] || (tone(kind) ? SwatchBook : Smile);
  return <Glyph />;
}
function Switcher({
  items,
  value,
  on,
  withIcons = false,
}: {
  items: string[];
  withIcons?: boolean;
  value: string;
  on: (i: string) => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const [edges,setEdges]=useState(0);
  useEffect(()=>{
    const row=el.current;
    if(!withIcons||!row)return;
    const measure=()=>{
      const max=row.scrollWidth-row.clientWidth;
      setEdges((row.scrollLeft>1?1:0)|(row.scrollLeft<max-1?2:0));
    };
    const observer=new ResizeObserver(measure);
    observer.observe(row);
    for(const child of row.children)observer.observe(child);
    row.addEventListener("scroll",measure,{passive:true});
    measure();
    return ()=>{observer.disconnect();row.removeEventListener("scroll",measure)};
  },[withIcons,items.length]);
  function page(direction:number){
    const row=el.current!;
    row.scrollBy({left:direction*Math.max(64,row.clientWidth-72),
      behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
  }
  useEffect(() => {
    const row = el.current,
      active = row?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (row && active) {
      const left =
        active.getBoundingClientRect().left - row.getBoundingClientRect().left;
      const inset=withIcons?0:6;
      if (left < 0 || left + active.offsetWidth > row.clientWidth - inset)
        row.scrollLeft += left - (row.clientWidth - active.offsetWidth) / 2;
    }
  }, [value]);
  return (
    <>
    {!!(edges&1)&&<button className="railStep prev" aria-label="Previous categories" onClick={()=>page(-1)}><ChevronLeft/></button>}
    <div className="strip" ref={el}>
      {items.map((i) => (
        <button
          key={i}
          aria-pressed={i === value}
          onClick={(e) => {
            on(i);
          }}
        >
          {withIcons && <CategoryIcon kind={i} />}
          {title(i)}
        </button>
      ))}
    </div>
    {!!(edges&2)&&<button className="railStep next" aria-label="Next categories" onClick={()=>page(1)}><ChevronRight/></button>}
    </>
  );
}
export default function Locker() {
  const [p, prefs] = useState(()=>({...preferences(),...live.display}));
  function update(fields, message = "") {
    const value = { ...p, ...fields };
    try {
      savePrefs(value);
      if(value.room!==p.room||value.finish!==p.finish)syncDisplay(value,toast);
      prefs(value);
      if (message) toast(message);
      return true;
    } catch {
      toast("Could not save preferences. Check device storage.");
      return false;
    }
  }
  function pin(look) {
    const pins = toggle(p.pins, dna(look.v)).slice(0, 4);
    update(
      { pins },
      pins.includes(dna(look.v)) ? "Pinned to Home" : "Unpinned",
    );
  }
  const [discoveries,updateFinds]=useState(live.itemFinds||{});
  const [cursors,setCursors]=useState(live.findCursors||{});
  const [loadingPage,setLoadingPage]=useState(false);
  const fetching=useRef(false);
  const [failedPage,failPage]=useState("");
  const [checkedNames,checkNames]=useState("");
  const [checkedId,checkId]=useState("");
  const appended=useRef(new Map<string,number>());
  async function browse(fields:Record<string,string>,request:string){
    if(fetching.current)return;
    fetching.current=true;
    failPage("");
    setLoadingPage(true);
    try{
      async function post(data){
        const response=await fetch("/studio/discoveries",{method:"POST",redirect:"error",
          signal:typeof AbortSignal.timeout==="function"?AbortSignal.timeout(20000):undefined,
          body:new URLSearchParams({_csrf:csrf,style:live.style,...data})});
        if(!response.ok)throw Error();
        return response.json();
      }
      const result=fields.names?{matches:[]}:await post(fields);
      if(fields.names){
        const tags=fields.names.split(",");
        for(let i=0;i<tags.length;i+=48){
          const page=await post({names:tags.slice(i,i+48).join(",")});
          result.matches.push(...page.matches);
        }
      }
      const next={...live.itemFinds};
      const dates=live.foundAt||={};
      if(fields.category){
        const key=fields.category;
        if(String(result.cursor)===fields.before)throw Error();
        const previous=new Set(next[key]||[]);
        for(const id of result.ids){
          const code=tag(key==="dress"?"top":key,id);
          if(!previous.has(id)&&!appended.current.has(code))appended.current.set(code,appended.current.size+1);
          previous.add(id);
        }
        next[key]=[...previous];
        Object.assign(dates,result.dates);
        for(const id of result.recovered||[])(live.recoveredShirts||={})[id]=true;
        const remaining={...cursors};
        if(result.cursor)remaining[key]=result.cursor;
        else delete remaining[key];
        live.findCursors=remaining;
        setCursors(remaining);

      }else{
        for(const {key,id,at,recovered} of result.matches){
          if(recovered)(live.recoveredShirts||={})[id]=true;
          if(!next[key]?.includes(id))next[key]=[...(next[key]||[]),id];
          if(at)dates[tag(key,id)]=at;
        }
        if(fields.names)checkNames(request);else checkId(fields.id);
      }
      live.itemFinds=next;
      updateFinds(next);
    }catch{failPage(request)}
    finally{fetching.current=false;setLoadingPage(false)}
  }
  const [s, set] = useState<Store>(localState),
    [pg, P] = useState(readPage),
    [category, C] = useState(readPage() === 1 ? "pupil_tone" : "hat");
  const navigation=useRef<HTMLElement>(null);
  useLayoutEffect(()=>{
    const bar=navigation.current;
    if(!bar)return;
    const selected=bar.querySelector<HTMLElement>("[aria-current]");
    if(!selected){delete bar.dataset.lens;return}
    const measure=()=>{
      if(!selected.offsetWidth)return;
      bar.style.setProperty("--lens-x",selected.offsetLeft+"px");
      bar.style.setProperty("--lens-y",selected.offsetTop+"px");
      bar.style.setProperty("--lens-width",selected.offsetWidth+"px");
      bar.style.setProperty("--lens-height",selected.offsetHeight+"px");
      bar.dataset.lens="on";
    };
    measure();
    if(!window.ResizeObserver)return;
    const observer=new ResizeObserver(measure);
    observer.observe(bar);
    for(const child of bar.children)observer.observe(child);
    return ()=>observer.disconnect();
  },[pg]);
  const [q, Q] = useState(""),
    [filter, F] = useState("All"),
    [limit, L] = useState(20),
    [rotation, R] = useState(0),
    [zoom, Z] = useState(false);
  const [target,setTarget]=useState<any>(null);
  const [mainRead,readMain]=useState<{same:boolean,items:Fit}|null>(null);
  const [copyFit,copy]=useState<Fit|null>(null);
  const [dialog, show] = useState(""),
    [message, M] = useState(""),
    [verification,verify] = useState<any>(null),
    [busy, B] = useState(false),
    [err, E] = useState("");
  const [back, U] = useState<Fit[]>([]),
    [ahead, A] = useState<Fit[]>([]),
    [peek, T] = useState<Fit | null>(null);
  const [detail, I] = useState<[string, number]>(["hat", 2776]),
    [idKey, K] = useState("hat"),
    [id, N] = useState(""),
    [highlight,highlightRegion]=useState(""),
    [channel, H] = useState("hat_tone1");
  const [bin,putBin]=useState((live as any).bin||[]);
  const [focus,J]=useState("Saved");
  const [imports, loadItems] = useState<Piece[]>([]),
    [mini, shrink] = useState(false);
  useEffect(() => {
    const node = document.querySelector(".stage");
    if (!node || !window.IntersectionObserver) {
      shrink(false);
      return;
    }
    const obs = new IntersectionObserver(
      ([entry]) => shrink(!entry.isIntersecting),
      { rootMargin: "-64px 0px 0px 0px" },
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, [pg]);
  const [history, G] = useState<{ text: string; time:number; fit: Fit }[]>([]),
    [raw, D] = useState("");
  const timer = useRef(0),
    drag = useRef<number | null>(null),
    sync = useSync(s, true, set);
  const next = (data: Partial<Store>) => set((prev) => ({ ...prev, ...data }));
  const [jewel,setJewel]=useState("earringL_lobe1");
  const [customJewel,setCustomJewel]=useState("");
  const v = s.v,
    locks = s.locks,
    diff = Object.entries(delta(v)),
    face = pg === 1,
    k = category==="piercings"?jewel:category==="dress"?"top":category,
    tab=category;
  const [dk, dn] = detail,
    detailFit = change(v, dk, dn);
  const portraits=usePortraitHistory(v);
  const shelf=useLockerShelf();
  const linked = useMemo(() => {
    const rows = linkItems(s.folders[linkFolder] || []);
    const byCategory: Record<string, number[]> = {};
    for (const { k, id } of rows) (byCategory[k] ||= []).push(id);
    return { rows, byCategory, tags: new Set(rows.map(({ k, id }) => tag(k, id))) };
  }, [s.folders]);
  const wardrobeTabs = wardrobes.concat(
    extraWearables.filter(x => !faces.includes(x) && (linked.byCategory[x]?.length||discoveries[x]?.length)),
  );
  const tabs=face?[faces[0],"piercings",...faces.slice(1)]:[...wardrobeTabs.slice(0,2),...categories,...wardrobeTabs.slice(2)];
  const isIndexed = (k: string, id: number) =>
    lookup.has(tag(k, id)) || linked.tags.has(tag(k, id));
  const collection = useMemo(() => {
    const output: Record<string, number[]> = {};
    const saved = new Map<string, number[]>();
    for (const t of [...s.stars, ...Object.values(s.folders).flat()]) {
      const [category, id] = t.split(":");
      if (!saved.has(category)) saved.set(category, []);
      saved.get(category)!.push(Number(id));
    }
    for (const x of [
      ...new Set([...wardrobes, ...extraWearables, ...faces, ...Object.keys(s.extra)]),
    ]) {
      // Older bag tests matched shirts. A favourite, a recent try-on or
      // a saved draft can carry those IDs even after a fresh server load.
      if(x==="bag"){
        output.bag=[...new Set([live.current.bag,...(live.extra.bag||[]),
          ...(live.history||[]).map(row=>row.v.bag),...(linked.byCategory.bag||[]),
          ...(catalog.bag||[])])].filter(id=>Number.isSafeInteger(id)&&id>0);
        continue;
      }
      output[x] = [
        ...new Set([
          ...(discoveries[x]||[]),
          ...(x==="top"?discoveries.dress||[]:[]),
          ...(linked.byCategory[x] || []),
          ...(codesBySlot.get(x) || []),
          ...(s.extra[x] || []),
          ...(catalog[x] || []),
          ...(saved.get(x) || []),
          ...(live.current[x] != null ? [live.current[x]] : []),
          ...s.recent
            .filter((t) => t.startsWith(x + ":"))
            .map((t) => Number(t.split(":")[1])),
        ]),
      ].filter(Number.isInteger);
    }
    return output;
  }, [s.recent, s.extra, s.stars, s.folders, linked, discoveries, live.current]);
  const all = collection;
  const worn = useMemo(()=>new Set([
    ...Object.entries(live.extra).flatMap(([key, ids]) =>
      ids.map((n) => tag(key, n)),
    ),
    ...Object.entries(live.current).map(([x,n])=>tag(x,n)),
  ]),[live.extra,live.current]);
  const locked = (x: string) => locks.includes(x) || locks.includes(root(x));
  const eyes=useRgbEyes({
    blocked:live.controls?.editing?"Avatar saves are paused.":locked("pupil_tone")?"Unlock eye colour to use RGB.":
      v.pupil_tone!==live.current.pupil_tone?"Apply or discard your eye colour edit first.":
      verification?"Finish checking your last save first.":"",
    hold:busy||!!dialog,
    commit:(before:number,colour:number)=>set(prev=>prev.v.pupil_tone!==before?prev:
      {...prev,v:{...prev.v,pupil_tone:colour}}),
    notify:toast
  });
  function toast(str: string) {
    M(str);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => M(""), 3800);
  }
  function close() {
    if (!busy) {
      copy(null);
      show("");
      E("");
      T(null);
      highlightRegion("");
      loadItems([]);
    }
  }
  function select(x: string) {
    Z(false);C(x);
    F("All");
    Q("");
    L(20);
    T(null);
  }
  const scroll=useRef(new Map<number,{top:number,category:string,filter:string,q:string,limit:number}>());
  const [broadcast,announce]=useState("");
  const [indexVersion,resetIndex]=useState(0);
  const [settingsTab,setSettings]=useState("Account");
  const [menu,context]=useState<any>(null);
  const hold=useRef(0);
  const suppress=useRef(0);
  const haptic=()=>{if(document.documentElement.dataset.motion!=="true"&&document.documentElement.dataset.lite!=="true"&&!matchMedia("(prefers-reduced-motion:reduce)").matches)navigator.vibrate?.(8)};
  useEffect(()=>{return()=>clearTimeout(hold.current)},[]);
  function go(page: string, x?: string) {
    if(page==="Wardrobe" && (x==="hair" || x==="ring"))page="Face studio";
    const j = pages.indexOf(page);
    if(j<0)return;
    if(pg!==j)scroll.current.set(pg,{top:window.scrollY,category,filter,q,limit});
    const previous=pg!==j&&!x?scroll.current.get(j):undefined;
    if(j!==6)setSettings("Account");
    if(j!==4)setTarget(null);
    if(j!==pg)haptic();
    P(j);
    select(x || previous?.category || (j === 1 ? "pupil_tone" : "hat"));
    if(previous&&j<=2){
      const f=previous.filter;
      const stale=f.startsWith("› ")&&!Object.hasOwn(s.folders,f.slice(2))||f==="Imported"&&!linked.rows.length;
      F(stale?"All":f);Q(previous.q);L(previous.limit)
    }
    Z(false);
    R(0);
    if (readPage() !== j) window.history.pushState(null, "", "#" + routes[j]);
    const top=previous?.top||0;
    requestAnimationFrame(()=>window.scrollTo({top,behavior:"instant"}));
  }
  // Browser Back and Forward must restore the same state as the page buttons.
  const navigateFromHash=useRef(go);
  useLayoutEffect(()=>{navigateFromHash.current=go});
  useEffect(() => {
    const fn = () => navigateFromHash.current(pages[readPage()]);
    window.addEventListener("hashchange", fn);
    try{localStorage.removeItem("locker.chat.default."+storageStyle)}catch{}
    if (live.saved) toast("Bitmoji returned the requested items");
    else if (s.history.length)
      toast("Previous draft available in Looks → History.");
    return () => window.removeEventListener("hashchange", fn);
  }, []);
  useEffect(() => {
    try {
      const save = (suffix: string, data: any) =>
        {const text=JSON.stringify(data);if(localStorage.getItem(key+suffix)!==text)localStorage.setItem(key+suffix,text)}
      save("", { cards: s.cards, locks, events: s.events });
      save(".favourites", s.stars);
      save(".recent", s.recent);
      save(
        ".folders",
        Object.entries(s.folders).map(([name, ids]) => ({ name, ids })),
      );
      if (diff.length) {
        const previous=localStorage.getItem(key+".draft");
        let same=false;
        try{same=!!previous&&canon(JSON.parse(previous).v)===canon(v)}catch{}
        if(!same)save(".draft",{v,time:Date.now()});
      }
      else if (back.length)
        localStorage.removeItem(key + ".draft");
    } catch {
      toast("Device storage unavailable. Open Backup centre in Settings.");
    }
  }, [s]);
  function apply(fit: Fit, item?: string) {
    if (canon(fit) === canon(v)) {
      toast(
        item && v[item.split(":")[0]] === Number(item.split(":")[1])
          ? "Already equipped."
          : "No change. Check the layer locks.",
      );
      return;
    }
    if (
      locks.some((x) =>
        Object.keys({ ...fit, ...v }).some(
          (y) => (x === y || root(y) === x) && v[y] !== fit[y],
        ),
      )
    ) {
      toast("Unlock the affected layers first.");
      return false;
    }
    logTry(fit);
    U([v, ...back].slice(0, 60));
    A([]);
    T(null);
    next({
      v: fit,
      ...(item
        ? {
            recent: [item, ...s.recent.filter((t) => t !== item)].slice(0, 100),
          }
        : {}),
    });
    const key =
      Object.keys({ ...fit, ...v }).find(
        (t) => fit[t] !== v[t] && t !== "clothing_type",
      ) || "outfit";
    G(
      [
        {
          time: Date.now(),
          text: item
            ? itemName(item.split(":")[0], +item.split(":")[1])
            : title(key) +
              " · " +
              (tone(key) && fit[key] != null ? colours(fit[key]) : dna(fit)),
          fit,
        },
        ...history,
      ].slice(0, 40),
    );
  }
  function equip(x: string, n: number) {
    const fit = change(v, x, n, locks);
    if(Object.hasOwn(jewels,x)&&n>=0&&fit[x]===n){
      for(let i=1;i<=jewels[x][2];i++)fit[x+"_tone"+i]??=14027008;
    }
    const replaced=["outfit",...parts].filter(k=>k!==x&&v[k]>=0&&fit[k]!==v[k]);
    if(apply(fit,tag(x,n))!==false&&replaced.length)toast(replaced.map(title).join(", ")+" replaced · Undo available");
  }
  // Optional layers have an explicit empty value. Required parts revert to
  // the connected avatar or a clothed default when replacing a dress.
  function removal(key:string){
    if(!(v[key]>=0))return null;
    const optional=catalog[key]?.includes(-1)||Object.hasOwn(jewels,key)||
      extraWearables.includes(key)||["outfit","bag","outerwear","sock","hat","glasses","hair_treatment_tone"].includes(key);
    const original=live.current[key];
    const paired=(key==="top"||key==="bottom")&&isDress(v[key]);
    const fallback=paired||original==null?defaults34[key]:original;
    const n=optional?-1:fallback;
    if(n==null||n===v[key])return null;
    return <button className="remove34" onClick={()=>{
      context(null);
      const fit=change(v,key,n,locks);
      if(fit!==v&&n===-1&&!tone(key))clearTones(fit,key);
      apply(fit);
    }}>{optional||paired?<><Trash2 size={14}/>Remove</>:<><RotateCcw size={14}/>Reset</>}</button>;
  }
  function inspect(x: string, n: number) {
    I([x, n]);
    H("all");
    show("Item study");
  }
  function spin(n: number) {
    R((o) => (o + 8 + n) % 8);
  }
  async function task(op: () => Promise<void>) {
    if (busy) return;
    B(true);
    E("");
    try {
      await op();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Please try again";
      if (dialog) E(msg);
      else toast(msg);
    } finally {
      B(false);
    }
  }
  const fields = wardrobes.concat(categories,
    faces.filter((x) => !tone(x)),
    extraWearables.filter(x => !faces.includes(x)), "is_tucked",
  );
  const localLabels=useMemo(()=>{
    try{return JSON.parse(localStorage.getItem("locker19."+storageStyle+".labels")||"{}")||{}}catch{return {}}
  },[pg]);
  const queryText=q.trim().toLowerCase().replace(/^#(?=\d+$)/,"");
  const piercing=tab==="piercings"?v[k]:undefined;
  const [sort,sortBy]=useState("Default");
  const [chosen,pick]=useState<string[]|null>(null);
  useEffect(()=>pick(null),[pg,tab,filter,queryText]);
  const [removed,rememberRemoved]=useState<string[]>([]);
  const priorFit=useRef(v);
  useEffect(()=>{
    const before=priorFit.current;
    priorFit.current=v;
    const gone=wardrobes.filter(x=>before[x]>0&&before[x]!==v[x]).map(x=>tag(x,before[x]));
    if(gone.length)rememberRemoved(old=>[...new Set([...gone,...old])].slice(0,80));
  },[v]);
  const ids=useMemo(()=>{
    if(tab==="piercings")return [...new Set([-1,jewels[k][1],...(k.startsWith("earring")?[2,11]:[]),
      piercing,live.current[k],...(discoveries[k]||[])].filter(Number.isInteger))];
    const recent=filter==="Recent"||filter==="Removed";
    const source=recent?(filter==="Removed"?removed:s.recent).filter(t=>t.startsWith(k+":")).map(t=>Number(t.split(":")[1])):all[k]||[];
    const bag=recent&&k==="bag"?new Set(all.bag):null;
    const selected=filter==="Favourites"?new Set(s.stars):
      filter.startsWith("› ")?new Set(s.folders[filter.slice(2)]):null;
    const ordered=appended.current.size&&!recent?[...source].sort((a,b)=>(appended.current.get(tag(k,a))||0)-(appended.current.get(tag(k,b))||0)):source;
    const exactItem=!tone(k)&&/^#\d+$/.test(q.trim())?Number(queryText):null;
    const results=ordered.filter(n=>{
      if(bag&&!bag.has(n))return false;
      if(tab==="dress"?!isDress(n):group(k,n)==="dress")return false;
      if(selected&&!selected.has(tag(k,n)))return false;
      if(filter==="Worn"&&!worn.has(tag(k,n)))return false;
      if(filter==="Imported"&&!linked.tags.has(tag(k,n)))return false;
      if(filter==="With swatches"&&!choicesFor(live.gender,live.version,k,n).length)return false;
      if(exactItem!==null)return n===exactItem;
      return !queryText||[localLabels[tag(k,n)],itemName(k,n),label(k,n),title(k),n,archived.get(tag(k,n)),tone(k)?hex(n):""]
        .join(" ").toLowerCase().includes(queryText);
    });
    if(face||sort==="Default")return results;
    const rank=new Map<number,number>();
    if(sort==="Recently worn"){
      for(const fit of [live.current,...(live.history||[]).map(h=>h.v)])if(!rank.has(fit[k]))rank.set(fit[k],rank.size);
    }else for(const n of results){
      if(sort==="Newest")rank.set(n,-(live.foundAt?.[tag(group(k,n),n)]||live.foundAt?.[tag(k,n)]||0));
      else{
        const inks=choicesFor(live.gender,live.version,k,n);
        const ink=inks.find(i=>i.default)||inks[0];
        if(ink)rank.set(n,ink.primary);
      }
    }
    return results.sort((a,b)=>(rank.get(a)??Infinity)-(rank.get(b)??Infinity));
  },[face,localLabels,sort,removed,k,tab,filter,q,queryText,all,linked,worn,discoveries,piercing,s.recent,s.stars,s.folders]);
  const fav = (x: string, n: number) => (
    <Icon
      className="heart"
      name={s.stars.includes(tag(x, n)) ? "Unfavourite" : "Favourite"}
      aria-pressed={s.stars.includes(tag(x, n))}
      onClick={() => {haptic();next({ stars: toggle(s.stars, tag(x, n)) })}}
    >
      <Heart size={16} />
    </Icon>
  );
  function tile(x: string, n: number) {
    const selecting=pg===0&&chosen!==null&&n>=0;
    const active = selecting?chosen.includes(tag(x,n)):v[x] === n,
      name = pg===0&&typeof localLabels[tag(x,n)]==="string"?localLabels[tag(x,n)]:itemName(x, n);
    return (
      <article className={"tile" + (active ? " active" : "")} key={tag(x, n)}>
        <button
          className="product"
          title={name + " · #" + n}
          aria-pressed={active}
          aria-label={(selecting?"Select ":"Try ") + name + " " + n}
          onContextMenu={e=>{e.preventDefault();clearTimeout(hold.current);context({x,n,name})}}
          onPointerDown={e=>{
            if(e.pointerType==="mouse")return;
            clearTimeout(hold.current);
            hold.current=window.setTimeout(()=>{haptic();suppress.current=Date.now()+700;context({x,n,name})},520)
          }}
          onPointerMove={e=>{if(Math.abs(e.movementX)+Math.abs(e.movementY)>5)clearTimeout(hold.current)}}
          onPointerCancel={()=>clearTimeout(hold.current)}
          onPointerUp={()=>clearTimeout(hold.current)}
          disabled={pg===0&&chosen!==null&&n<0}
          onClick={()=>{
            if(Date.now()<suppress.current)return;
            if(selecting)pick(toggle(chosen,tag(x,n)));
            else equip(x,n);
          }}
        >
          {n<0?<span className="shot"><X/></span>:
            <TileImage v={change(v,x,n)} k={group(x,n)==="dress"?"":x}/>}
          <span className="description">
            <strong>{name}</strong>
            <small>
              {active ? "Equipped · " : x==="top"&&live.recoveredShirts?.[n]?"Recovered · ":""}#{n}
            </small>
          </span>
        </button>
        {fav(x, n)}
        <Icon
          name={"Inspect " + name + " " + n}
          className="magnify"
          onClick={() => inspect(x, n)}
        >
          <Expand size={15} />
        </Icon>
        {active && <Check className="tick" size={18} />}
      </article>
    );
  }
  const query = (
    <label className="search">
      <Search size={17} />
      <input
        type="search"
        aria-label="Search name or ID"
        placeholder="Search name or ID"
        value={q}
        onChange={(e) => {
          Q(e.target.value);
          L(20);
        }}
      />
    </label>
  );
  function catalogueEnd(count:number,mode="All",labels=localLabels){

    const section=pg===2?filter:tab==="dress"?"dress":k;
    const pending=Object.keys(cursors).filter(key=>section==="All"||key===section);
    const exact=/^\d{1,10}$/.test(queryText)?queryText:"";
    const local=pg===2&&limit<count;
    const remote=pending.length && (pg===2?["All","Category","Found","Newest","Colours"].includes(mode):["All","With swatches"].includes(filter));
    if(exact&&Object.keys(cursors).length&&checkedId!==exact){
      return <CatalogueEnd key={"id"+exact} exact={exact} loading={loadingPage} failed={failedPage===exact} advance={()=>browse({id:exact},exact)}/>;
    }
    // Names are shipped in small dictionaries. Check matching keys against the
    // full SQL catalogue, including pages that have never been downloaded.
    if(queryText&&!exact&&pending.length){
      const named=new Map<string,string>();
      function add(code,name){named.set(code,(named.get(code)||"")+" "+name)}
      for(const [slot,entries] of Object.entries(refs))for(const [id,name] of Object.entries(entries))add(slot+":"+id,name);
      for(const [code,name] of [...lookup,...archived,...Object.entries(labels)])add(code,name);
      const tags=[...named].filter(([code,name])=>pending.includes(code.split(":")[0])&&/^[a-z_]+:\d{1,10}$/.test(code)&&name.toLowerCase().includes(queryText)).map(([code])=>code);
      const request="names:"+tags.join(",");
      if(tags.length&&checkedNames!==request)return <CatalogueEnd key={request} exact={request} loading={loadingPage} failed={failedPage===request} advance={()=>browse({names:tags.join(",")},request)}/>;
    }
    if(local)return <CatalogueEnd key={"rows"+limit} exact="" loading={false} failed={false} advance={()=>L(limit+48)}/>;
    if(!remote||exact)return !count?<p className="empty">No matches. Try another filter or ID.</p>:null;
    // A text filter can leave the sentinel visible across hundreds of pages.
    // Do not walk the entire database for a missing name on every keystroke.
    const category=pending.find(x=>!queryText||[title(x),x,label(x,0)].some(name=>name.toLowerCase().includes(queryText)));
    if(!category)return count?null:<p className="empty">No matches in loaded items or indexed names. Try an exact ID.</p>;
    const before=String(cursors[category]),request=category+":"+before;
    return <CatalogueEnd key={request+":"+queryText} exact="" delay={queryText?500:0} loading={loadingPage} failed={failedPage===request}
      advance={()=>browse({category,before},request)}/>;
  }
  const more = (count:number) => limit<count ?
    <CatalogueEnd key={"next"+limit} exact="" loading={false} failed={false} advance={()=>L(n=>n+32)}/> : null;
  const stage = () => {
    const enlarged = (face && k !== "body" && k!=="ring") !== zoom;
    return (
      <section className={face ? "stage faceSet" : "stage wardrobeSet"} aria-label="Your avatar">
        <div className="set15" aria-hidden="true">
          {face?<PortraitRoom/>:<Runway/>}
        </div>
        <div className="line stageTitle">
          {peek||diff.length ? <b><i />{peek ? "Comparing" : "Draft on this device"}</b> : <span/>}
          <div className="row">
            <Icon
              name="Undo"
              disabled={!back.length}
              onClick={() => {
                A([v, ...ahead]);
                next({ v: back[0] });
                U(back.slice(1));
                T(null);
              }}
            >
              <Undo2 />
            </Icon>
            <Icon
              name="Redo"
              disabled={!ahead.length}
              onClick={() => {
                U([v, ...back]);
                next({ v: ahead[0] });
                A(ahead.slice(1));
                T(null);
              }}
            >
              <Redo2 />
            </Icon>
          </div>
        </div>
        <div
          style={{"--light44":(Math.sin(rotation*Math.PI/4)*9+2)+"px"} as React.CSSProperties}
          data-focus={face?(k==="hair"||k.startsWith("hair_")?"hair":/eye|pupil|brow/.test(k)?"eyes":/lip|mouth|beard/.test(k)?"mouth":"face"):undefined}
          className={"model" + (enlarged ? " closeup" : "")}
          onPointerDown={(e) => {
            if(!e.isPrimary||(window.visualViewport?.scale??1)>1.01){drag.current=null;return}
            drag.current = e.clientX;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (
              drag.current !== null &&
              Math.abs(e.clientX - drag.current) > 46
            ) {
              spin(e.clientX > drag.current ? 1 : -1);
              drag.current = e.clientX;
            }
          }}
          onLostPointerCapture={() => (drag.current = null)}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        >
          <Art v={peek || v} r={rotation} priority />
          {!face && !enlarged && (
            <div aria-hidden="true" className="reflection">
              <Art v={peek || v} r={rotation} />
            </div>
          )}
        </div>
        <div className="tools">
          <Icon
            name={enlarged ? "Zoom out" : "Zoom in"}
            onClick={() => Z(!zoom)}
          >
            {enlarged ? <ZoomOut /> : <ZoomIn />}
          </Icon>
          <Icon
            name="Compare with Bitmoji"
            aria-pressed={!!peek}
            onClick={() => T(peek ? null : face?portraitFit(v,live.current):live.current)}
          >
            <SplitSquareHorizontal />
          </Icon>
          <Icon
            name="Download preview"
            disabled={busy}
            onClick={() =>
              task(async () =>
                download(
                  await (
                    await request("photo", peek || v, {
                      rotation: String(rotation),
                    })
                  ).blob(),
                  "Locker-" + dna(peek || v) + ".png",
                ),
              )
            }
          >
            <Camera />
          </Icon>
        </div>
        <div className="turn">
          <Icon name="Rotate left" onClick={() => spin(-1)}>
            <RotateCcw />
          </Icon>
          <div className="angle">
            <div aria-hidden="true">
              {Array.from({ length: 17 }, (_, i) => (
                <i
                  key={i}
                  className={i === ((rotation + 4) % 8) * 2 ? "point" : ""}
                />
              ))}
            </div>
            <span>{rotation * 45}°</span>
          </div>
          <Icon name="Rotate right" onClick={() => spin(1)}>
            <RotateCw />
          </Icon>
        </div>
        <div className="stageActions">
          <button className="hot" onClick={() => show("Save look")}>
            <BookmarkPlus /> Save look
          </button>
          <button onClick={() => show("Equipped IDs")}>
            <ScanFace />
            Inspect
          </button>
        </div>
      </section>
    );
  };
  const lockButton = (x: string) => (
    <Icon
      name={locked(x) ? "Unlock " + title(x) : "Lock " + title(x)}
      aria-pressed={locked(x)}
      onClick={() =>
        next({ locks: toggle(locks, locks.includes(root(x)) ? root(x) : x) })
      }
    >
      {locked(x) ? <Lock /> : <LockOpen />}
    </Icon>
  );
  function studio() {
    return (
      <div className="edit">
        {stage()}
        {mini && !tone(k) && (
          <button
            className="floatPreview"
            aria-label="Return to avatar"
            onClick={() => window.scrollTo(0, 0)}
          >
            <span className="shot">
              <Art v={peek || v} k={face ? "glasses" : ""} />
            </span>
          </button>
        )}
        <section className="panel">
          <div className="line">
            <div>
              <span className="kicker">{face?"Appearance":"Your closet"}</span>
              <h1>{pages[pg]}</h1>
            </div>
            <div className="row">
              {live.isAdmin&&!face&&(
                <Icon name="Main account recovery" onClick={()=>{readMain(null);show("Main account recovery")}}>
                  <RefreshCw />
                </Icon>
              )}
              {lockButton(k)}
              <Icon
                name={"Shuffle " + title(k)}
                disabled={locked(k) || !ids.some((n) => n !== v[k])}
                onClick={() => {
                  const pool = ids.filter((n) => n !== v[k]);
                  equip(k, pool[Math.floor(Math.random() * pool.length)]);
                }}
              >
                <Shuffle />
              </Icon>
              {slots.some((t) => tone(t) && root(t) === k) ? (
                <Icon
                  name="Edit colour channels"
                  onClick={() => {
                    H("all");
                    show("Colour channels");
                  }}
                >
                  <Palette />
                </Icon>
              ) : null}
            </div>
          </div>
          <button className="deck32" onClick={()=>{shelf.say("");show("Studio deck")}}><Layers size={17}/> {face?"Face presets":"Studio deck"} <small>3 drafts · Compare · Colour Lab</small></button>
          {!face&&v.outfit>=0&&parts.includes(k)&&<small className="hint32">Choosing a separate piece replaces your one-piece outfit. Undo restores it.</small>}
          <div className="rail">
            <Switcher withIcons items={tabs} value={tab} on={select} />
          </div>
          {face&&!!portraits.length&&<div className="tools31">
            <button aria-pressed={!!peek} onClick={()=>T(peek?null:portraitFit(v,live.current))}>{peek?"See edits":"See original face"}</button>
            <select aria-label="Face history" value="" onChange={e=>{if(e.target.value)apply(portraitFit(v,portraits[+e.target.value]))}}>
              <option value="">Face history</option>
              {portraits.map((step,i)=>{
                const newer=portraits[i-1]||v;
                const field=Object.keys(step).find(x=>step[x]!==newer[x]);
                return <option key={i} value={i}>{i+1} · {field?title(field)+" "+(tone(field)&&step[field]>=0?hex(step[field]):"#"+step[field]):"Earlier face"}</option>
              })}
            </select>
          </div>}
          {tone(k) ? (
            <div className="tintBox">
              <div className="line">
                <h3>{title(k)}</h3>

              </div>
              <Colour key={k + v[k]} value={v[k]} on={(n) => equip(k, n)} />

              {face&&<Wheel key={k} value={v[k]} on={n=>equip(k,n)} toast={toast}/>}
              {k==="pupil_tone"&&<RgbEyes cycle={eyes} restore={n=>equip(k,n)}/>}
              {k === "pupil_tone" && (
                <div className="row wrap">
                  {[5639732, 16730759, 65535, 0xb78745].map((n) => (
                    <button key={n} aria-pressed={v[k]===n} onClick={() => equip(k, n)}>
                      <i className="dot" style={{ background: hex(n) }} />
                      {colours(n)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : null}
          {tab==="ring"&&<form className="ring36" onSubmit={e=>{
            e.preventDefault();
            const raw=String(new FormData(e.currentTarget).get("ring"));
            if(/^[0-9]{1,8}$/.test(raw)&&Number(raw)<=16777215)equip("ring",Number(raw));
            else toast("Enter a valid ring ID.");
          }}><input name="ring" inputMode="numeric" required maxLength={8} placeholder="Ring ID" aria-label="Ring ID"/><button className="hot">Try ID</button></form>}
          {tab==="piercings"?<div className="jewels26">
            <label>Placement<select value={jewel} onChange={e=>{setJewel(e.target.value);setCustomJewel("")}}>
              {Object.entries(jewels).map(([key,[label]])=><option key={key} value={key}>{label}</option>)}
            </select></label>
            <form onSubmit={e=>{e.preventDefault();if(/^\d{1,8}$/.test(customJewel)&&+customJewel<=16777215)equip(k,+customJewel)}}>
              <input inputMode="numeric" placeholder="Custom piercing ID" aria-label="Piercing ID" value={customJewel} onChange={e=>setCustomJewel(e.target.value)}/>
              <button className="hot" disabled={!/^\d{1,8}$/.test(customJewel)||+customJewel>16777215}>Try ID</button>
            </form>
            {v[k]>=0&&<div className="row wrap">{[0xd60700,0xffd55e,0xdddddf,0x202023,0xff83ab].map(n=><button aria-pressed={v[k+"_tone1"]===n} aria-label={"Metal "+hex(n)} key={n} onClick={()=>apply({...v,...Object.fromEntries(Array.from({length:jewels[k][2]},(_,i)=>[k+"_tone"+(i+1),n]))})}><i className="dot" style={{background:hex(n)}}/></button>)}</div>}
          </div>:<div className="line filters">
            {query}
            <select
              aria-label="Filter results"
              value={filter}
              onChange={(e) => {
                F(e.target.value);
                L(20);
              }}
            >
              {[
                "All",
                "Favourites",
                "Worn",
                ...(!face&&removed.some(t=>t.startsWith(k+":"))?["Removed"]:[]),
                ...(!face ? ["With swatches"] : []),
                "Recent",
                ...(linked.rows.length?["Imported"]:[]),
                ...Object.keys(s.folders).filter(n=>n!==linkFolder).map((n) => "› " + n),
              ].map((x) => (
                <option key={x} value={x}>
                  {x === "All" ? "All items" : x}
                </option>
              ))}
            </select>
          </div>}
          {!face&&<div className="tools31">
            <select value={sort} aria-label="Sort items" onChange={e=>sortBy(e.target.value)}>
              {["Default","Newest","Colour","Recently worn"].map(x=><option key={x} value={x}>{x==="Default"?"Sort":x}</option>)}
            </select>
            <button onClick={()=>pick(chosen?null:[])}>{chosen?"Cancel":"Select items"}</button>
            {!!chosen?.length&&chosen.some(t=>!s.stars.includes(t))&&<button onClick={()=>{
              next({stars:Array.from(new Set([...chosen,...s.stars]))});pick(null);toast("Favourites updated")
            }}><Heart size={15}/> Favourite {chosen.length}</button>}
            {!!chosen?.length&&chosen.every(t=>s.stars.includes(t))&&<button onClick={()=>{
              next({stars:s.stars.filter(t=>!chosen.includes(t))});pick(null)
            }}>Unfavourite {chosen.length}</button>}
          </div>}
          <div className={tone(k)?"line sub toneHeader":"line sub"}>
            {tone(k)&&<button className="tonePortrait" aria-label="Return to avatar" onClick={()=>window.scrollTo(0,0)}>
              <ToneIcon><span className="shot"><Art v={peek||v} k={face?"glasses":""} r={rotation}/></span></ToneIcon>
            </button>}
            <span>
              {title(tab)} {!!ids.length&&<em>{ids.length}</em>}
            </span>
            {(tab!=="dress"||isDress(v.top))&&removal(k)}
            {v[k] != null && v[k]>=0 && (tab!=="dress"||isDress(v.top)) && (
              <button
                onClick={() =>
                  tone(k) ? show("Equipped IDs") : inspect(k, v[k])
                }
              >
                Current {tone(k) ? colours(v[k]) : "#" + v[k]}{" "}
                <ArrowUpRight size={15} />
              </button>
            )}
          </div>
          {tone(k)?<div className="colours" key={k}>
            {ids.map((n) =>
              (
                <button
                  key={n}
                  title={n<0?"None":colours(n)}
                  aria-label={n<0?"No colour":colours(n)}
                  aria-pressed={v[k] === n}
                  onClick={() => equip(k, n)}
                >
                  <i aria-hidden="true" className={n<0?"noTone":""} style={n<0?undefined:{background:hex(n)}} />

                </button>
              )
            )}
          </div>:<WindowGrid key={k} ids={ids} render={n=>tile(k,n)}/>}
          {k==="bag"&&!all.bag.length?<p className="empty">No bags found in your avatar history or imported links.</p>:
          tab==="ring"&&!ids.length?<p className="empty">Try a ring ID above or import a look with rings.</p>:catalogueEnd(ids.length)}
        </section>
      </div>
    );
  }
  function vault() {
    const seeded=live.version===5?[{k:"top",id:dress}]:[];
    const index = [
      ...Object.entries(discoveries).flatMap(([key,ids])=>ids.map(id=>({k:key==="dress"?"top":key,id}))).filter(({k,id})=>!isIndexed(k,id)),
      ...seeded.filter(({k,id})=>!isIndexed(k,id)),
      ...linked.rows.filter(({ k, id }) => !lookup.has(tag(k, id))),
      ...codes,
    ];
    // Keep previously visible pieces ahead of newly fetched pages.
    if(appended.current.size)index.sort((a,b)=>(appended.current.get(tag(a.k,a.id))||0)-(appended.current.get(tag(b.k,b.id))||0));
    const codeRows = (filter === linkFolder ? linked.rows : index).filter(
      (r) => (filter === "All" || filter === linkFolder || group(r.k,r.id) === filter),
    );
    const known = (k: string, id: number) =>
      isIndexed(k, id) || all[k]?.includes(id) ||
      archived.has(tag(k, id)) || worn.has(tag(k, id)) ||
      s.saved.some((l) => l.v[k] === id);
    const valid =
      (idKey!=="dress"||isDress(Number(id))) && /^\d+$/.test(id) &&
      Number(id) <=
        (idKey === "bag"
          ? 2147483647
          : (all[idKey]||[]).reduce((max,n)=>Math.max(max,n),16777215));
    return (
      <section className="vault workspace">
        <div className="line hero34">
          <div>
            <span className="kicker">Item library</span>
            <h1>Code index</h1>
          </div>
          <button className="jump34" onClick={()=>document.getElementById("indexFilters")?.scrollIntoView({block:"center"})}><Hash/>{index.length.toLocaleString()} {Object.keys(cursors).length?"loaded":"items"} <ChevronDown/></button>
        </div>
        <IdTray {...{all,inspect,title,shelf}}/>
        <LinkPanel
          store={s}
          status={sync.status}
          known={known}
          save={(folders) => {
            next({ folders });
            Q("");
            F("All");
            L(20);
          }}
          view={() => {
            Q("");
            F(linkFolder);
            L(20);
            document.getElementById("indexFilters")?.scrollIntoView({block:"start"});
          }}
        />
        <div className="consoleBox">
          <div>
            <h2>Try an item by ID</h2>
            <p>
              Preview availability depends on Bitmoji.
            </p>
            <div className="row wrap">
              <button onClick={() => show("Wardrobe file")}>
                <FileJson />
                Load wardrobe JSON
              </button>
              <button
                onClick={() => {
                  D("");
                  show("Import appearance");
                }}
              >
                <CopyPlus />
                Import L2 code
              </button>
            </div>
          </div>
          <form
            className="codeForm"
            onSubmit={(e) => {
              e.preventDefault();
              if (valid) inspect(idKey==="dress"?"top":idKey, +id);
            }}
          >
            <select
              aria-label="ID category"
              value={idKey}
              onChange={(e) => {K(e.target.value);N(e.target.value==="dress"?String(dress):"")}}
            >
              {fields.map((x) => (
                <option key={x} value={x}>
                  {title(x)}
                </option>
              ))}
            </select>
            <input
              aria-label="Item ID"
              placeholder={idKey==="dress"?"Dress ID "+dress:"Enter item ID"}
              inputMode="numeric"
              value={id}
              onChange={(e) => N(e.target.value.trim())}
            />
            <button className="hot" disabled={!valid}>
              <Eye />
              Preview ID
            </button>
          </form>
        </div>
        <div className="line wrap vaultSearch" id="indexFilters">
          {query}
          <Switcher
            items={[
              "All", linkFolder,
              ...new Set(["hat", "outfit", ...categories, ...Object.keys(discoveries), "top", "footwear", "glasses", ...linked.rows.map((r) => group(r.k,r.id))]),
            ]}
            value={filter}
            on={(x) => {
              F(x);
              L(20);
            }}
          />
        </div>
        <Explorer key={indexVersion} rows={codeRows} {...{q,Q,F,filter,limit,L,tile,more:catalogueEnd,s,next,toast,itemName,discoveries,inspect}}/>
      </section>
    );
  }
  function looks() {
    const groups: Record<string, Look[]> = {
      Saved: s.saved,
      History: [
        ...history.map((row) => ({ name: row.text, time:row.time, v: row.fit, color: "" })),
        ...s.history,
        ...live.history,
      ],
    };
    const list = groups[focus];
    return (
      <section className="book workspace">
        <div className="line hero34">
          <div>
            <span className="kicker">Personal archive</span>
            <h1>Looks</h1>
            <button className="backup34" onClick={() => show("Backup centre")}><Cloud size={16}/>Backup centre</button>
          </div>
          <div className="row">
            <Icon
              name="Import appearance"
              onClick={() => show("Import appearance")}
            >
              <Plus />
            </Icon>
            <Icon
              name="Export appearance"
              onClick={() =>
                download(
                  new Blob([JSON.stringify({ style: live.style, v })], {
                    type: "application/json",
                  }),
                  "Look-" + dna(v) + ".json",
                )
              }
            >
              <Download />
            </Icon>
            <button className="hot" onClick={() => show("Save look")}>
              Save look
            </button>
          </div>
        </div>
        <Capsule {...{s,shelf,title,Art,inspect}} peek={fit=>{T(fit);show("Compare looks")}}/>
        {focus==="Saved"&&<div className="runway">
          <div>
            <h2>{diff.length ? "Your draft" : "Current look"}</h2>
            <div className="row">
              <button onClick={() => go("Wardrobe")}>
                <Shirt /> Edit look
              </button>
              <button onClick={() => show("Equipped IDs")}>
                <Hash />
                Inspect
              </button>
            </div>
          </div>
          <div className="mannequins" aria-hidden="true">
            {[7, 0, 1].map((r) => (
              <Art key={r} r={r} v={v} />
            ))}
          </div>
        </div>}
        <Switcher
          items={[...Object.keys(groups), "Favourites"]}
          value={focus}
          on={(x) => {
            J(x);
            L(20);
          }}
        />

        {focus==="Saved"?<Library {...{s,bin,Art,pin,pins:p.pins,dna,itemName,toast}} update={rows=>{putBin(rows.filter(l=>l.bin));next({saved:rows.filter(l=>!l.bin)})}} apply={l=>{if(apply(resolveLook(v,l.v))!==false)go("Wardrobe")}} compare={l=>{T(l.v);show("Compare looks")}}/>:list ? (
          <div className="grid gallery">
            {list.map((look, i) => (
              <article
                key={i}
                style={{ "--ink": look.color || "#65deff" } as any}
              >
                <div className="shot">
                  <Art v={look.v} />
                </div>
                <div className="line">
                  <b>{look.name}</b>
                  <small>{dna(look.v).slice(0, 4)}</small>
                </div>
                <small className="historySource">
                  {i<history.length?"Session edit":i<history.length+s.history.length?"Device draft":"Account backup"}
                  {look.time&&Number.isFinite(new Date(look.time).getTime())?
                    " · "+new Date(look.time).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}):null}
                </small>
                <button onClick={()=>{T(resolveLook(v,look.v));show("Compare looks")}}>
                  <SplitSquareHorizontal/> Preview
                </button>
              </article>
            ))}
          </div>
        ) : (
          <div className="grid index">
            {s.stars.slice(0, limit).map((x) => {
              const [c, n] = x.split(":");
              return tile(c, +n);
            })}
          </div>
        )}
        {!list && more(s.stars.length)}
        {((focus==="History"&&!list.length)||(focus==="Favourites"&&!s.stars.length)) && (
          <div className="blank">
            <FolderHeart />
            <h3>
              No{" "}
              {focus === "History"
                ? "edits yet"
                  : "favourite items yet"}
            </h3>
            <button onClick={() => go("Wardrobe")}>Open Wardrobe <ArrowRight /></button>
          </div>
        )}
      </section>
    );
  }
  function panel() {
    const subject = dialog === "Colour channels" ? k : dk;
    const channels = slots.filter((t) => tone(t) && root(t) === subject)
      .sort((a,b)=>a.localeCompare(b,"en",{numeric:true}));
    const repaired=dialog==="Colour channels"&&parts.includes(k)?fillFabric(v,parts,locks):v;
    const whole=channel==="all"&&channels.length>1;
    const inkKey = channels.includes(channel) ? channel : channels[0];
    function list(rows: [string, number][]) {
      return (
        <div className="audit">
          {rows.map(([x, n]) => (
            <div className="line" key={x}>
              <b>{title(x)}</b>
              <span>
                {tone(x) && n >= 0 && (
                  <i className="dot" style={{ background: hex(n) }} />
                )}
                {dialog === "Review changes" &&
                  (live.current[x] ?? "—") + " → "}
                {n}
                {tone(x) && n >= 0 ? " · " + colours(n) : ""}
              </span>
            </div>
          ))}
        </div>
      );
    }
    switch (dialog) {
      case "Studio deck":return <Bench {...{shelf,v,face,apply,Art,close,title,locks,rotation,spin,category}}/>;
      case "Member pass":
        return <Pass {...{ s, p, update, Art }} />;
      case "Backup centre":
        return <Backups block={B} {...{ s, p, next, update, close, toast }} />;
      case "Wardrobe file":
        return (
          <>
            <p>
              Choose JSON containing an explicit Closet or Wardrobe list. The
              file stays in this tab. Only IDs you choose to save go to your
              collection.
            </p>
            <input
              type="file"
              aria-label="Wardrobe JSON"
              accept=".json"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                E("");
                loadItems([]);
                try {
                  if (f.size > 8388608) throw Error();
                  const rows = inspectCloset(await f.text()).items;
                  if (!rows.length)
                    return E("No explicit wardrobe entries found.");
                  loadItems(rows);
                } catch {
                  E("Choose valid wardrobe JSON up to 8 MB.");
                }
              }}
            />
            {imports.length > 0 && (
              <>
                <p>
                  {imports.length} distinct pieces or colourways. Select a row
                  to preview.
                </p>
                <button
                  className="wide hot"
                  onClick={() => {
                    const saved = [
                      ...new Set([
                        ...(s.folders["File imports"] || []),
                        ...imports.map((i) => tag(i.key, i.id)),
                      ]),
                    ];
                    if (saved.length > 1200)
                      return E("Choose a smaller file to save as a folder.");
                    next({ folders: { ...s.folders, "File imports": saved } });
                    toast("Choose File imports in the wardrobe filter.");
                    close();
                  }}
                >
                  Save IDs to folder
                </button>
                {imports.slice(0, limit).map(({ key, id, tones }, i) => (
                  <button
                    className="wide"
                    key={i}
                    onClick={() => {
                      const fit = change(v, key, id, locks, tones);
                      if (fit[key] !== id || locked(key))
                        return E("Check layer locks.");
                      apply(isDress(id)?paint(fit,key,tones,locks):{...fit,...tones},tag(key,id));
                      go("Wardrobe", key);
                      close();
                    }}
                  >
                    {title(key)} #{id}{" "}
                    {Object.values(tones as Fit)
                      .slice(0, 4)
                      .map((n, j) => (
                        <i
                          key={j}
                          className="dot"
                          style={{ background: hex(n) }}
                        />
                      ))}
                  </button>
                ))}
                {more(imports.length)}
              </>
            )}
          </>
        );
      case "Main account recovery": {
        if(!live.isAdmin)return null;
        const previous=live.history.flatMap(row=>{
          const restored=recoverClothing(live.current,row.v);
          return restored&&canon(restored)!==canon(live.current)?[{...row,v:restored}]:[];
        }).filter((row,i,all)=>all.findIndex(other=>canon(other.v)===canon(row.v))===i);
        const changed=mainRead&&Array.from(new Set([...Object.keys(mainRead.items),...Object.keys(live.current)]))
          .filter(k=>/^(clothing_type|outfit|top|bottom|footwear|sock|outerwear|hat|glasses|bag)$/.test(k)
            &&mainRead.items[k]!==live.current[k]);
        return <>
          <p>Keep this page open. In Snapchat, save a different standard shirt on your main account. Then check whether Locker sees it.</p>
          <button className="hot wide" disabled={busy} onClick={()=>task(async()=>{
            readMain(null);
            const res=await fetch("/studio/main-check",{method:"POST",redirect:"error",cache:"no-store",
              body:new URLSearchParams({_csrf:csrf,_base:live.base})});
            const result=await res.json().catch(()=>null);
            if(!res.ok||!result?.items)throw Error(result?.error||"Check failed. Reload Locker.");
            readMain(result);
          })}>Check main connection</button>
          {mainRead&&<div className="result38" role="status">
            <strong>{changed?.length?"New clothing data received":mainRead.same?"No change detected":"Avatar changed, clothing IDs unchanged"}</strong>
            {changed?.map(x=><p key={x}>{title(x)} · {live.current[x]??"—"} → {mainRead.items[x]??"—"}</p>)}
            {!changed?.length&&<p>If you changed your shirt and the IDs stayed the same, check which account is connected before saving again.</p>}
            {!mainRead.same&&<button disabled={busy} onClick={()=>location.reload()}>Reload from Bitmoji{diff.length?" · draft in History":""}</button>}
          </div>}
          <a className="main38" href="/connection?repair=main">Manage main connection <ArrowRight size={16}/></a>
          <h3>Recover earlier clothing</h3>
          <p>Pick a backup from before the issue. Only clothing changes. Review the preview before applying it.</p>
          {diff.length>0?<p>Finish or reset your draft first.</p>:mainRead?.same===false?<p>Reload before restoring.</p>:previous.length?
            previous.map(row=><button className="recover38" key={canon(row.v)} disabled={busy} onClick={()=>{
              if(apply(row.v)!==false)show("Review changes");
              else E("Unlock the affected clothing layers first.");
            }}><span className="shot"><Art v={row.v}/></span><span>{new Date(row.time!).toLocaleString()}<br/>Preview clothing</span><ArrowRight size={17}/></button>)
            :<p>No different clothing backups for this avatar style.</p>}
        </>;
      }
      case "Review changes":
        return (
          <>
            <strong>{live.profileName||"Connected profile"}</strong>
            {verification&&verification.signature!==canon(v)&&<p>This result concerns your earlier save. Newer edits remain on this device.</p>}
            {verification&&<section className="releaseBox" role="status">
              <b>{verification.waiting?"Waiting for Bitmoji":verification.rows.filter(r=>r.matched).length+" of "+verification.rows.length+" changes confirmed"}</b>
              {verification.rows.map(r=><p key={r.field}>{title(r.field)} · {r.matched?"Matched":"Different"}</p>)}
              <details><summary>Details</summary>{verification.rows.map(r=><p key={r.field}>{r.field} · requested {r.wanted}, returned {r.returned??"none"}</p>)}</details>
              <p>Recheck reads the previous save only. Reload to refresh the connected avatar before another save.</p>
              {!verification.waiting&&Array.from(new Set<string>(verification.rows.filter(r=>!r.matched).map(r=>
                faces.includes(r.field)?r.field:group(root(r.field),r.wanted)
              ))).map(field=>{
                const page=faces.includes(field)?"Face studio":wardrobes.includes(field)||categories.includes(field)?"Wardrobe":"";
                return page?<button key={field} disabled={busy} onClick={()=>{close();go(page,field)}}>Edit {title(field)}</button>:null;
              })}
              <button onClick={()=>location.reload()}>Refresh profile and keep device draft</button>
            </section>}
            <div className="compare">
              {[live.current, v].map((f, i) => (
                <div key={i}>
                  <div className="shot">
                    <Art v={f} />
                  </div>
                  <p>{i ? "Draft" : "Bitmoji"}</p>
                </div>
              ))}
            </div>
            <p>
              This updates your connected Bitmoji. Custom colours and imported
              IDs may be ignored. Locker checks the returned values after
              saving.
            </p>
            {list(diff.filter(([x])=>!tone(x)))}
            {Array.from(new Set(diff.filter(([x])=>tone(x)).map(([x])=>root(x)))).map(key=>{
              const edits=diff.filter(([x])=>tone(x)&&root(x)===key);
              return <details key={key} className="tones22">
                <summary>{title(key)} · {edits.length} colour {edits.length===1?"change":"changes"}{" "}
                  {Array.from(new Set(edits.map(([,n])=>n))).map(n=><i key={n} className="dot" style={{background:hex(n)}}/>)}
                </summary>{list(edits)}
                {["hat","glasses","bag"].includes(key)&&v[key]!==live.current[key]&&<button disabled={busy} onClick={()=>{
                  const cleanFit={...v};
                  clearTones(cleanFit,key);
                  if(apply(cleanFit)!==false)E("");
                }}>Use default colours for {title(key).toLowerCase()}</button>}
              </details>
            })}
            <button
              className="hot wide"
              disabled={busy || eyes.saving || (!verification&&!diff.length)}
              onClick={() =>
                task(async () => {
                  try{
                    if(verification){
                      const result=await (await request("recheck",v,{check:verification.id})).json();
                      if(!result.ok){verify({...verification,rows:result.rows,waiting:false});return}
                    }else await request("apply", v, { reviewed: "yes" });
                  }catch(error){
                    if(!error.verification)throw error;
                    verify({...error.verification,signature:canon(v)});return;
                  }
                  try {
                    const stored=JSON.parse(localStorage.getItem(key+".draft")||"null");
                    if(stored?.v&&canon(stored.v)===(verification?.signature||canon(v)))
                      localStorage.removeItem(key+".draft");
                  } catch {}
                  location.reload();
                })
              }
            >
              {verification?"Recheck":"Apply to Bitmoji"} <ArrowRight />
            </button>
            <button
              className="wide"
              disabled={busy}
              onClick={() => {
                U([v, ...back]);
                A([]);
                next({ v: live.current });
                close();
              }}
            >
              Reset draft
            </button>
          </>
        );
      case "Equipped IDs": {
        const entries=Object.entries(v);
        const palette=new Map<number,string[]>();
        for(const [field,id] of entries){
          if(!tone(field)||id<0)continue;
          if(!palette.has(id))palette.set(id,[]);
          palette.get(id)!.push(field);
        }
        return (
          <>
            {list(entries.filter(([field,id])=>!tone(field)&&id>=0))}
            {!!palette.size&&<details className="equippedPalette">
              <summary>Colours · {palette.size} unique</summary>
              {[...palette].map(([id,fields])=><div key={id}>
                <strong><i className="dot" style={{background:hex(id)}}/>{colours(id)} · {id}</strong>
                <small>{fields.sort((a,b)=>a.localeCompare(b,"en",{numeric:true})).map(title).join(", ")}</small>
              </div>)}
            </details>}
            <button
              className="wide"
              onClick={() => {
                D("L2." + btoa(JSON.stringify(v)));
                show("Import appearance");
              }}
            >
              View appearance code
            </button>
          </>
        );
      }
      case "Compare looks":
        return (
          peek && (
            <>
              <div className="compare">
                {[v, peek].map((f, i) => (
                  <div key={i}>
                    <div className="shot">
                      <Art v={f} />
                    </div>
                    <p>{i ? (pg===3&&focus==="History"?"History preview":"Saved look") : "Draft"}</p>
                  </div>
                ))}
              </div>
              {list(Object.entries(peek as Fit).filter(([x, n]) => v[x] !== n))}
              <button
                className="wide hot"
                onClick={() => {
                  if(apply(resolveLook(v, peek))===false)return;
                  close();
                  go("Wardrobe");
                }}
              >
                Try this look
              </button>
            </>
          )
        );
      case "Import appearance":
        return (
          <>
            <p>
              Paste a Locker appearance code, an L2 code or look JSON. Only
              supported numeric properties will be staged.
            </p>
            <textarea
              aria-label="Appearance code"
              rows={6}
              value={raw}
              maxLength={16000}
              onChange={(e) => D(e.target.value)}
            />
            <input
              type="file"
              aria-label="Upload appearance"
              accept=".json"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f && f.size < 16000) D(await f.text());
                else E("Choose a JSON file smaller than 16 KB.");
              }}
            />
            <button
              className="wide hot"
              onClick={() => {
                try {
                  const code = raw.trim();
                  const obj = JSON.parse(
                    code.startsWith("L2.") ? atob(code.slice(3)) : code,
                  );
                  if (obj.style && obj.style !== live.style)
                    return E("Different avatar style");
                  const data = clean(obj.v || obj);
                  apply(resolveLook(v, data));
                  close();
                  go("Wardrobe");
                } catch {
                  E("Check your appearance code.");
                }
              }}
            >
              Preview look
            </button>
          </>
        );
      case "Save look": {
        const v=copyFit??s.v;
        const signature=(look:Fit)=>canon(Object.fromEntries(Object.entries(clothes(look)).filter(([k,n])=>!tone(k)&&n>=0)));
        const existing=s.saved.find(row=>signature(row.v)===signature(v));
        const suggestion=["hat","top","outfit","footwear"].filter(k=>v[k]>0).map(k=>itemName(k,v[k])).slice(0,2).join(" + ").slice(0,40);
        return (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              const name = String(form.get("name")).trim() || "My look",
                color = String(form.get("color") || "#65deff");
              task(async () => {
                  const { id } = await (
                    await request("fit", v, { name })
                  ).json();
                  next({ saved: [{ id, name, v, color }, ...s.saved] });
                  J("Saved");copy(null);
                show("");
                toast("Saved to Looks");
              });
            }}
          >
            <div className="print">
              <div className="shot">
                <Art v={v} />
              </div>
              <b>LOCKER / {dna(v)}</b>
            </div>
            <p>Private · Only you can see this copy.</p>
            {existing&&<p>Same clothing as {existing.name}. You can save a colour variation.</p>}
            <input
              required
              defaultValue={suggestion}
              placeholder={"Name your look"}
              aria-label="Name"
              name="name"
              maxLength={40}
            />
            <button className="wide hot" disabled={busy}>
              {existing?"Save another version":"Save to Looks"}
            </button>
          </form>
        );
      }
      case "Item study":
      case "Colour channels": {
        const lens = dialog === "Item study",
          fit = lens ? detailFit : v;
        const blocked = locked(subject);
        const ids=lens?all[dk]||[]:[];
        const pos=ids.indexOf(dn);
        const found=live.foundAt?.[tag(group(dk,dn),dn)]??live.foundAt?.[tag(dk,dn)];
        return (
          <>
            {lens && (
              <>
                <div className="line">
                  <h3>{itemName(dk, dn)}</h3>
                  {fav(dk, dn)}
                </div>
                <p>
                  {title(dk)} · #{dn} ·{" "}
                  {evidence(dk,dn)}
                </p>
                {dn>0&&<button aria-pressed={shelf.data.list.includes(tag(dk,dn))} onClick={()=>{const list=toggle(shelf.data.list,tag(dk,dn));shelf.update({list},"Wishlist updated")}}><Heart size={16}/>{shelf.data.list.includes(tag(dk,dn))?"Remove from wishlist":"Add to wishlist"}</button>}
                {found>0&&<small>Discovered {new Date(found).toLocaleDateString()}</small>}
                {pos>=0&&<div className="strip32">{ids.slice(Math.max(0,pos-2),pos+3).filter(n=>n>0&&n!==dn).map(n=><button key={n} onClick={()=>inspect(dk,n)}>#{n}</button>)}</div>}
                {dn>0&&<Review slot={dk} id={dn}/>}
                {dn === 10000504 && (
                  <p>Two names in your list use this same shoe ID.</p>
                )}
              </>
            )}
            <div className="shot detail" onTouchStart={e=>{
              if(!lens||pos<0||e.touches.length!==1)return;
              const {clientX:x,clientY:y}=e.touches[0];
              e.currentTarget.ontouchend=ev=>{
                const dx=ev.changedTouches[0].clientX-x,id=ids[pos+(dx<0?1:-1)];
                if(!ev.touches.length&&Math.abs(dx)>65&&Math.abs(ev.changedTouches[0].clientY-y)<32&&id>0)inspect(dk,id);
              }
            }}>
              <Art
                v={highlight===inkKey&&highlight?{...fit,[inkKey]:fit[inkKey]===0xff00ff?0x00ffff:0xff00ff}:fit}
                k={subject === "outfit"||group(subject,fit[subject])==="dress" ? "" : subject}
                priority
              />
            </div>
            {lens && (
              <button
                className="wide hot"
                disabled={blocked}
                onClick={() => {
                  if(Object.hasOwn(jewels,dk))setJewel(dk);
                  equip(dk, dn);
                  close();
                  go(
                    Object.hasOwn(jewels,dk)||faces.includes(dk) ? "Face studio" : "Wardrobe",
                    Object.hasOwn(jewels,dk)?"piercings":group(dk,dn)==="dress"?"dress":wardrobeTabs.includes(dk) || faces.includes(dk)
                      ? dk
                      : "hat",
                  );
                }}
              >
                {blocked ? "Locked" : "Try in wardrobe"}
                <ArrowRight />
              </button>
            )}
            {repaired!==v&&<button className="wide" onClick={()=>{apply(repaired);close()}}>
              Fill missing colours across outfit
            </button>}
            <Swatches
              k={subject}
              v={fit}
              locks={locks}
              previous={back[0]}
              saved={s.saved}
              apply={(f, item) => {
                if (locked(subject)) return E("Unlock the layer first.");
                apply(f, item);
                close();
              }}
            />
            {channels.length > 0 &&
              (!parts.includes(subject) ||
                fit.outfit == null ||
                fit.outfit < 0) && (
                <>
                  <p>
                    {channels.length>1?"Whole item changes every editable colour. Fixed artwork can stay the same.":"This item has one editable colour."}
                  </p>
                  <select
                    aria-label="Colour channel"
                    value={whole?"all":inkKey}
                    onChange={(e) => {highlightRegion("");H(e.target.value)}}
                  >
                    {channels.length>1&&<option value="all">Whole item · all colours</option>}
                    {channels.map((t,i) => (
                      <option key={t} value={t}>Detail {i+1}</option>
                    ))}
                  </select>
                  {!whole&&<button aria-pressed={highlight===inkKey} onClick={()=>highlightRegion(highlight===inkKey?"":inkKey)}>
                    {highlight===inkKey?"End region check · preview only":"Highlight this region in preview"}
                  </button>}
                  <details><summary>Channel values and resets</summary>
                    {[...new Set(channels.map(t=>fit[t]))].map(value=><details key={String(value)}>
                      <summary>{value==null?"Default":"#"+value.toString(16).padStart(6,"0")} · {channels.filter(t=>fit[t]===value).length} channels</summary>
                      {channels.filter(t=>fit[t]===value).map(t=><div key={t}>{t} · {value??"default"}
                        {!lens&&v[t]!==live.current[t]&&<button onClick={()=>{
                          const copy={...v};
                          if(live.current[t]==null)delete copy[t];else copy[t]=live.current[t];
                          if(apply(copy)!==false)H(t);
                        }}>Reset {t}</button>}
                      </div>)}
                    </details>)}
                  </details>
                  <Colour
                    key={inkKey + fit[inkKey]}
                    value={fit[inkKey]}
                    on={(n) => {
                      if (locked(subject) || locked(inkKey))
                        return E("Unlock the layer first.");
                      const painted=paint(fit,subject,Object.fromEntries((whole?channels:[inkKey]).map(t=>[t,n])),locks);
                      if(painted===fit)return E("Unlock the affected colour channels first.");
                      apply(painted);
                      close();
                    }}
                  />
                  <button
                    className="wide"
                    onClick={() => {
                      apply(match(fit, fit[inkKey] ?? 0x65deff, locks));
                      close();
                    }}
                  >
                    Match clothing to this tone
                  </button>
                </>
              )}
            {lens && (
              <>
                <form
                  className="line"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const name = String(
                      new FormData(e.currentTarget).get("folder"),
                    ).trim();
                    if (!name || name in Object.prototype) return;
                    next({
                      folders: {
                        ...s.folders,
                        [name]: [
                          ...new Set([
                            ...(s.folders[name] || []),
                            tag(dk, dn),
                          ]),
                        ],
                      },
                    });
                    close();
                    toast("Added to " + name);
                  }}
                >
                  <input
                    name="folder"
                    placeholder="Folder name"
                    maxLength={35}
                    required
                  />
                  <button>Add to folder</button>
                </form>
                <div className="row wrap">
                  {Object.keys(s.folders).map((x) => (
                    <button
                      key={x}
                      aria-pressed={s.folders[x].includes(tag(dk, dn))}
                      onClick={() =>
                        next({
                          folders: {
                            ...s.folders,
                            [x]: toggle(s.folders[x], tag(dk, dn)),
                          },
                        })
                      }
                    >
                      {x}
                    </button>
                  ))}
                </div>
              </>
            )}
          </>
        );
      }
    }
  }
  function shortcuts(){
    if(pg===5)return null;
    const actions:[string,string[],(x:string)=>void][]=[
      ["Quick picks",["hat","outfit","footwear"],select],
      ["Details",["hair","piercings","ring"],select],
      ["Look up",["hat","outfit","bag"],x=>{K(x);N("");document.querySelector(".codeForm")?.scrollIntoView({block:"center"})}],
      ["Library",["Saved","History","Favourites"],x=>{J(x);window.scrollTo(0,0)}],
      ["Connect",["My profile","Feed","Add a friend"],panel=>setTarget({panel})],
      ["",[],()=>{}],
      ["Controls",["Privacy","Performance","Accessibility"],x=>{setSettings(x);window.scrollTo(0,0)}]
    ];
    const [heading,items,act]=actions[pg];
    if(pg===4&&(live.controls?.linked||live.controls?.chat))return null;
    const destinations=[[1,3],[0,2],[0,1],[0,4],[3,6],[],[4,5]][pg];
    return <>
      <aside className="edge36 left36"><h3>{heading}</h3>
        {items.map(x=><button key={x} onClick={()=>{act(x);if(pg<2)window.scrollTo(0,0)}}>{pg<3?title(x):x}<ArrowUpRight/></button>)}
      </aside>
      <aside className="edge36 right36">
        <div className="shot"><Art v={v} k={pg===1?"glasses":""} r={pg===0?1:0}/></div>
        <h3>{diff.length?"Your draft":"Current look"}</h3>
        <button onClick={()=>show(diff.length?"Review changes":"Equipped IDs")}>{diff.length?"Review edits":"Inspect IDs"}<ScanEye/></button>
        {destinations.map(i=>{const Icon=icons[i]||Rows3;return <button key={i} onClick={()=>go(pages[i])}>{i===4?"Connect":pages[i]}<Icon/></button>})}
      </aside>
    </>
  }
  return (
    <>
      {shortcuts()}
      <header className="top">
        <div className="dock">
          <button
            className="brand"
            aria-label="Locker"
            onClick={() => go("Home")}
          >
            <img src="/studio/mark.svg" width={35} alt="" />
            <span>Locker</span>
          </button>
          <nav ref={navigation} aria-label="Locker pages">
            {[5, 0, 1, 2, 3, 4].map((i) => {
              const name = pages[i];
              const Glyph = icons[i];
              return (
                <button
                  key={i}
                  aria-current={pg === i ? "page" : undefined}
                  onClick={() => go(name)}
                >
                  <Glyph />
                  <span>{i===4?"Connect":name}</span>
                  <small>
                    {["Fits", "Face", "Codes", "Looks", "Connect", "Home"][i]}
                  </small>
                </button>
              );
            })}
          </nav>
          <div className="row">
            <Spotlight partial={!!Object.keys(cursors).length} searchIndex={text=>{
              resetIndex(x=>x+1);go("Code index","hat");Q(text);F("All");L(20);
              requestAnimationFrame(()=>document.getElementById("indexFilters")?.scrollIntoView({block:"start"}));
            }} previewLook={l=>{T(resolveLook(v,l.v));show("Compare looks")}} {...{pages,go,all,title,inspect,show}} name={itemName} looks={s.saved} target={setTarget} settings={tab=>{setSettings(tab);go("Settings")}}/>
            <Alerts announce={announce} go={go} select={setTarget} sync={sync} page={pg} busy={busy} message={message} draft={diff.length} review={()=>show("Review changes")}/>
            <Icon
              name="Studio settings"
              onClick={() => go("Settings")}
            >
              <Settings2 />
            </Icon>
            <button
              className="hot review"
              disabled={!diff.length||live.controls?.editing}
              onClick={() => show("Review changes")}
            >
              {diff.length ? "Review · " + diff.length : "In sync"}
              {diff.length ? <ArrowRight /> : <Check />}
            </button>
          </div>
        </div>
      </header>
      {menu&&<Modal name={menu.name.replace(new RegExp(" #"+menu.n+"$"),"")} close={()=>context(null)}>
        <div className="quick34">
          <span className="shot">{menu.n<0?<X/>:<Art v={change(v,menu.x,menu.n)} k={group(menu.x,menu.n)==="dress"?"":menu.x} priority/>}</span>
          <div><small>{title(menu.x)} · #{menu.n}</small><b>{v[menu.x]===menu.n?"Equipped":"Preview"}</b>
            {s.stars.includes(tag(menu.x,menu.n))&&<span>In favourites</span>}</div>
        </div>
        <div className="actions26">
          {v[menu.x]===menu.n&&removal(menu.x)}
          <button onClick={()=>{context(null);equip(menu.x,menu.n)}}><Shirt/>Try on</button>
          <button onClick={()=>{context(null);inspect(menu.x,menu.n)}}><ScanEye/>Inspect details</button>
          <button onClick={()=>{context(null);next({stars:toggle(s.stars,tag(menu.x,menu.n))})}}><Heart/>{s.stars.includes(tag(menu.x,menu.n))?"Remove favourite":"Add favourite"}</button>
          <button onClick={()=>context(null)}>Cancel</button>
        </div>
      </Modal>}
      <main className="shell" data-view={routes[pg]} key={pg} onTouchStart={e=>{
        e.currentTarget.ontouchend=null;
        if(pg===6||(window.visualViewport?.scale??1)>1.01||e.touches.length!==1||e.target.closest("button,input,select,textarea,a,dialog,.rail,.feed24,.reel12,.stage,.cx,.friends24,.row"))return;
        const {clientX:x,clientY:y}=e.touches[0],node=e.currentTarget;
        for(let el=e.target;el&&el!==node;el=el.parentElement)if(el.scrollWidth>el.clientWidth+5&&["auto","scroll"].includes(getComputedStyle(el).overflowX))return;
        node.ontouchend=ev=>{
          node.ontouchend=null;
          const t=ev.changedTouches[0],dx=t.clientX-x,dy=t.clientY-y;
          if(!dialog&&!ev.touches.length&&(window.visualViewport?.scale??1)<=1.01&&innerWidth<=820&&Math.abs(dx)>100&&Math.abs(dx)>3*Math.abs(dy)){
            const order=[5,0,1,2,3,4],page=order[order.indexOf(pg)+(dx<0?1:-1)];
            if(page!==undefined)go(pages[page]);
          }
        };
        node.ontouchcancel=()=>{node.ontouchend=null};
      }}>
        <AccountBar showPass={()=>show("Member pass")} sync={/^(Collection synced ·|Ready to sync)/.test(sync.status)?"":sync.status}/>
        {eyes.enabled&&(!face||k!=="pupil_tone")&&<div className="eyeNotice">
          <span>RGB eyes · {eyes.saving?"Saving…":"Active"}</span>
          <button onClick={eyes.toggle}>Stop RGB</button>
        </div>}
        {live.controls?.editing&&<p role="status">Avatar saves are paused. You can still preview outfits.</p>}
        {live.notices?.map((n) => (
          <p key={n}>{n}</p>
        ))}
        {pg===6?<Settings key={settingsTab} initial={settingsTab} {...{s,show,go,sync,next,toast,setTarget}}/>:pg === 5 ? (
          <ClubHome preview={fit=>{T(fit);show("Compare looks")}} {...{ broadcast,copy,all,s, go, apply, p, show,inspect,setTarget }} />
        ) : pg < 2 ? (
          studio()
        ) : pg === 2 ? (
          vault()
        ) : pg === 3 ? (
          looks()
        ) : (
          <Friends saveLook={(fit:Fit)=>task(async()=>{
            const outfit=resolveLook(v,fit),name="Connect look";
            const {id}=await (await request("fit",outfit,{name})).json();
            next({saved:[{id,name,v:outfit,color:"#ffed30"},...s.saved]});toast("Saved to Looks");
          })} current={v} looks={s.saved} target={target} preview={(fit:Fit)=>{if(apply(resolveLook(v,fit))!==false)go("Wardrobe")}}/>
        )}
      </main>
      {dialog && (
        <Modal name={dialog} close={close}>
          {panel()}
          {busy && <LoaderCircle className="loading" />}
          {err && <p role="alert">{err}</p>}
        </Modal>
      )}
      {message && pg!==4 && (
        <div className="toast" role="status">
          {message}
        </div>
      )}
    </>
  );
}
function randomView(last=-1){
  const views=[0,1,7,2,6,3,5,4].filter(n=>n!==last);
  return views[Math.floor(Math.random()*views.length)];
}
function CoverSlide({issue,v,leaving}:any){

  return <article aria-hidden={leaving}
    data-season={Math.floor(((Number(issue.date.slice(5,7)))%12)/3)} className={"raceCover"+(leaving?" leaving12":"")}>
      <b><Shirt/>Daily style</b>
      <h1>{issue.first}<br/>{issue.last}</h1>
      <div className="shot"><Art v={v} r={issue.view} priority/></div>
  </article>
}
function ClubHome({ preview,broadcast,copy,all,s, go, apply, p, show,inspect,setTarget }: any) {
  const appearance=useAppearance();
  const [day, setDay] = useState(londonDate);
  const [offset, turn] = useState(0);
  const [pose, setPose] = useState(()=>randomView());
  const [upcoming,queuePose]=useState(()=>randomView(pose));
  const lite=document.documentElement.dataset.lite==="true";
  const [previous,leave]=useState<any>(null);
  const [direction,move]=useState(1);
  const [visible,watch]=useState(false);
  const stage=useRef<HTMLDivElement>(null);

  useEffect(()=>{
    const el=stage.current!;
    const observer=new IntersectionObserver(([entry])=>watch(entry.intersectionRatio>=.4),{threshold:[0,.4]});
    observer.observe(el);
    return ()=>observer.disconnect();
  },[]);
  useEffect(()=>{
    const check=()=>{if(londonDate()!==day){setDay(londonDate());turn(0);setPose(upcoming);queuePose(randomView(upcoming))}};
    const timer=setInterval(check,60000);
    document.addEventListener("visibilitychange",check);
    return ()=>{clearInterval(timer);document.removeEventListener("visibilitychange",check)};
  },[day,upcoming]);
  const editions = useMemo(()=>Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.parse(day) - 86400000 * i)
      .toISOString()
      .slice(0, 10);
    const n = Math.floor(Date.parse(d) / 86400000) % 7;
    const [first, last] = [
      ["Your", "look"],
      ["Soft", "glow"],
      ["After", "dark"],
      ["Fresh", "fit"],
      ["Golden", "hour"],
      ["Blue", "sky"],
      [["Frost","bite"],["Fresh","bloom"],["Sun","kissed"],["Cosy","days"]][Math.floor(Number(d.slice(5,7))%12/3)],
    ][n];
    return (
      { date: d, first, last }
    );
  }),[day]);
  const issue = editions[offset],
    v = s.v;
  const pinned=useMemo(()=>{
    if(!p.pins.length)return [];
    const byId=new Map(s.saved.map(l=>[dna(l.v),l]));
    return p.pins.map(id=>byId.get(id)).filter(Boolean);
  },[p.pins,s.saved]);
  const [view,rotateFit]=useState(0);
  const [compareLive,baseView]=useState(false);
  const count=Object.keys(delta(v)).length;
  const activeFit=compareLive&&count?live.current:v;
  const fitted=isDress(activeFit.top)?["dress","footwear","hat"]:activeFit.outfit>=0?["outfit","hat","glasses"]:["top","bottom","footwear"];
  const deck=Array.from(new Set(Object.entries(activeFit).filter(([x,n])=>/_tone1$/.test(x)&&parts.includes(root(x))&&n>=0).map(([,n])=>hex(n)))).slice(0,4);
  const selected={...issue,view:pose};
  const jump=(step:number)=>{
    move(step);
    leave(selected);
    turn((offset+step+editions.length)%editions.length);
    setPose(upcoming);
    queuePose(randomView(upcoming));
  };
  useEffect(()=>{
    if(!previous)return;
    const id=setTimeout(()=>leave(null),950);
    return ()=>clearTimeout(id);
  },[previous]);
  useEffect(()=>{
    if(lite||!visible)return;
    const id=setInterval(()=>{
      if(!document.hidden&&!document.querySelector("dialog[open]")
        &&!stage.current?.matches(":focus-visible, :has(:focus-visible)"))jump(1);
    },6500);
    return ()=>clearInterval(id);
  },[lite,visible,offset,pose,day,upcoming]);
  // Warm only the upcoming frame so the avatar arrives with the cover.
  const nextImage=src(v,upcoming);
  useEffect(()=>{
    if(lite||!visible||document.hidden||(navigator as any).connection?.saveData)return;
    const id=setTimeout(()=>{
      const image=new Image();
      image.referrerPolicy="no-referrer";
      image.src=nextImage;
    },900);
    return ()=>clearTimeout(id);
  },[nextImage,lite,visible]);
  return (
    <div className="club season26">
      <aside className="clubSide">
        <div className="user35">
          <Scene scene={appearance.scene}/>
          <Frame frame={appearance.frame}><span className="shot"><Art v={v} k="glasses"/></span></Frame>
          <ProfileName as="strong" owner={live.isAdmin}>@{live.profileName}</ProfileName>
          <button onClick={()=>show("Member pass")}><BadgeCheck/>Member pass</button>
        </div>
        <RecentPieces recent={s.recent} v={v} inspect={inspect}/>
      </aside>
      <section className="pit">
        <div className="clubLine"><h2>Home</h2></div>
        {broadcast&&<aside className="broadcast26" role="status"><strong>Studio news</strong>{broadcast}</aside>}
        <div className="coverGrid">
          <div className={"reel12"+(previous?" moving12":"")+(direction<0?" reverse12":"")}
            ref={stage} role="region" aria-label="Weekly covers">
            {previous&&<CoverSlide key={previous.date} issue={previous} v={v} leaving/>}
            <CoverSlide key={selected.date} issue={selected} v={v} leaving={false}/>
            <div className="coverControls">
              <button onClick={()=>go("Wardrobe")}>Edit fit <ArrowRight/></button>
              <button className="mixJump" onClick={reachMixer}><Shuffle size={16}/>Mix a fit</button>

            </div>
          </div>
          <button className="pitPass" onClick={() => {setTarget({panel:"Feed"});go("Friends")}}>
            <b><MessageCircle/> Connect</b>
            <strong>
              Outfit feed
            </strong>
            <img alt="" src="/club.svg" />
            <span>
              Explore <ArrowRight />
            </span>
          </button>
        </div>
        <div className="mobileClub" aria-label="Locker shortcuts">
          {["Member pass", "Equipped IDs"].map(
            (name, i) => (
              <button
                key={name}
                onClick={() => show(name)}
              >
                {[<BadgeCheck />, <Rows3 />][i]}
                <span>{name}</span>
                <small>
                  {
                    [
                      s.saved.length +
                        (s.saved.length === 1 ? " look" : " looks"),
                      wardrobes.filter((k) => v[k] > 0).length + " pieces",
                    ][i]
                  }
                </small>
              </button>
            ),
          )}
        </div>
        <Fresh {...{s,go,show,inspect,preview}}/>
        <Editorial looks={s.saved} day={day} {...{v,go,inspect,apply,setTarget}} name={itemName}/>
        <section className="fit22" aria-label="Fit check">
          <div className="model22">
            <span aria-hidden="true">{String(view+1).padStart(2,"0")}</span>
            <Art v={activeFit} r={view}/>
            <div><button aria-label="Rotate left" onClick={()=>rotateFit((view+7)%8)}>←</button>
              <small>{view*45}°</small><button aria-label="Rotate right" onClick={()=>rotateFit((view+1)%8)}>→</button></div>
          </div>
          <div className="fitInfo22">
            <div className="flag22"><i/>{count&&!compareLive?"Draft":"Loaded avatar"}</div>
            <h2>Fit check</h2>
            <div className="ink22">{deck.map(ink=><span key={ink} style={{background:ink}}/>)}<small>#{dna(activeFit)}</small></div>
            <div className="layers22">{fitted.map(x=><button key={x} onClick={()=>go("Wardrobe",x)}>
              <CategoryIcon kind={x}/><span>{title(x)}</span><ArrowUpRight/></button>)}</div>
            <div className="fitActions22"><button className="hot" onClick={()=>count?show("Review changes"):show("Equipped IDs")}>{count?"Review changes":"Inspect IDs"} <ArrowRight/></button>
            {count?<button onClick={()=>baseView(!compareLive)}>{compareLive?"See draft":"Compare"}</button>:<button onClick={()=>go("Looks")}>Saved looks</button>}</div>
          </div>
          {!!pinned.length&&<div className="pinned22">{pinned.map(l=><button key={dna(l.v)} onClick={()=>{if(apply(resolveLook(v,l.v))!==false)go("Wardrobe")}}><span className="shot"><Art v={l.v}/></span>{l.name}</button>)}</div>}
        </section>
        <div className="clubLine">
          <h2>
            Studio tools
          </h2>
        </div>
        <div className="pitLinks">
          {pages.slice(0, 4).map((page, i) => {
            const Glyph = icons[i];
            return (
              <button key={page} onClick={() => go(page)}>
                <Glyph />
                {page}
                <ArrowRight />
              </button>
            );
          })}
        </div>
      </section>
      <FitMixer {...{v,go,apply,copy,s,all,locks:s.locks,show}}/>
    </div>
  );
}
function londonDate() {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })
    .format()
    .split("/")
    .reverse()
    .join("-");
}


function RecentPieces({recent,v,inspect}:{recent:string[],v:Fit,inspect:(key:string,id:number)=>void}){
  const items=Array.from(new Set(recent)).filter(t=>{
    const [key,id]=t.split(":");
    return wardrobes.includes(key)&&Number.isSafeInteger(+id)&&+id>0;
  }).slice(0,3);
  if(!items.length)return null;
  return <section className="rail35 history43">
    <h3>Recently tried</h3>
    <div>{items.map(t=>{
      const [key,id]=t.split(":");
      const name=itemName(key,+id);
      return <button key={t} aria-label={name} title={name} onClick={()=>inspect(key,+id)}>
        <span className="shot"><Art v={change(v,key,+id)} k={group(key,+id)==="dress"?"":key}/></span>
      </button>
    })}</div>
  </section>
}

function reachMixer(){
  const heading=document.getElementById("mixTitle");
  heading?.focus({preventScroll:true});
  heading?.scrollIntoView({block:"start"});
}
const mixerGroups=[["top","bottom","footwear","sock"],["hat","glasses","bag","outerwear"]];
function FitMixer({v,apply,go,copy,s,all,locks,show}){
  const reports=useQueue();
  const [mode,setMode]=useState("Surprise");
  const [rolls,offer]=useState<Fit[]>([]);
  const favourites=useMemo(()=>taste(s),[s.stars,s.saved,s.recent]);
  const [held,hold]=useState<string[]>([]);
  const [excluded,exclude]=useState<string[]>([]);
  const [extras,onlyExtras]=useState(false);
  const [group,selectGroup]=useState(0);
  const [previous,undo]=useState<{pieces:Fit,fromDraft:boolean}|null>(null);
  const history=useRef<string[]>([]);
  const pools=useMemo(()=>Object.fromEntries(mixerGroups.flat().map(k=>{
    const trusted=new Set([...(live.extra[k]||[]),...(live.itemFinds?.[k]||[]).filter(n=>k!=="top"||!live.recoveredShirts?.[n]),live.current[k]]);
    const known=new Set(catalog[k]);
    const ids=all[k]?.filter(n=>n>0&&!reports[k+":"+n]&&!((live as any).recentMisses?.[k+":"+n]>Date.now())&&
      (trusted.has(n)||known.has(n))&&(!["top","bottom"].includes(k)||!isDress(n)))||[];
    const preferred=ids.filter(n=>trusted.has(n));
    return [k,preferred.length>1?preferred:ids];
  })),[all,reports]);
  const permanent=(k:string)=>locks.some(x=>x===k||root(x)===k||
    (parts.includes(k)&&((x==="outfit"&&v.outfit>=0)||(isDress(v.top)&&["top","bottom"].includes(x)))));
  const keys=mixerGroups.flat().filter(k=>pools[k].length&&!excluded.includes(k)&&
    !(extras&&mixerGroups[0].includes(k)));
  const pick=(k:string,prev:number)=>{
    let options=pools[k].filter(id=>id!==prev);
    if(mode==="Style DNA"){
      const preferred=favourites.filter(t=>t.startsWith(k+":")).map(t=>+t.split(":")[1]).filter(id=>options.includes(id)).slice(0,5);
      if(preferred.length)options=preferred;
    }
    return options[Math.floor(Math.random()*options.length)]??prev;
  };
  const [pieces,setPieces]=useState<Fit>(()=>Object.fromEntries(keys.map(k=>[k,pick(k,v[k])])));
  const [fromDraft,startHere]=useState(false);
  const heldModes=useRef<Record<string,string>>({});
  const build=(values:Fit)=>keys.reduce((out,k)=>permanent(k)||!pools[k].includes(values[k])||out[k]===values[k]?
    out:coordinate(change(out,k,values[k],locks),k,held.includes(k)?heldModes.current[k]:mode,locks),v);
  const fit=useMemo(()=>fromDraft?v:build(pieces),[v,fromDraft,pieces,locks,pools,excluded,extras,mode]);
  const canRoll=(k:string)=>!held.includes(k)&&!permanent(k)&&pools[k].some(id=>id!==fit[k]);
  useEffect(()=>offer([]),[mode,held,excluded,extras,v,locks.join(",")]);
  function generate(seen:string[]){
    let next,signature;
    const recent=[...seen,canon(fit),...history.current.slice(0,8)];
    for(let i=0;i<8;i++){
      next={...pieces};
      for(const k of keys)if(canRoll(k))next[k]=pick(k,fit[k]);
      signature=canon(build(next));
      if(!recent.includes(signature))break;
    }
    return next;
  }
  function choose(next){
    history.current=[canon(fit),...history.current].slice(0,8);
    offer([]);
    undo({pieces,fromDraft});
    startHere(false);
    setPieces(next);
  }
  function shuffle(){choose(generate([]))}
  function roulette(){
    const rows=[],seen=[canon(fit)];
    for(let i=0;i<3;i++){
      const piece=generate(seen),id=canon(build(piece));
      if(!seen.includes(id)){rows.push(piece);seen.push(id)}
    }
    offer(rows);
  }
  const groups=mixerGroups.map(list=>list.filter(k=>keys.includes(k)&&fit[k]>0));
  const active=groups[group].length?group:1-group;
  const ready=keys.some(canRoll);
  const unavailable=mixerGroups.flat().filter(k=>!pools[k].length);
  const optional=["sock","hat","glasses","bag","outerwear"].filter(k=>pools[k].length&&(!extras||k!=="sock"));
  const lockCount=keys.filter(k=>held.includes(k)||permanent(k)).length;
  return <aside className="clubSide mixer43" aria-label="Fit mixer">
    <section>
      <div className="poster43">
        <h3 id="mixTitle" tabIndex={-1}>Fit mixer</h3>
        <button aria-label="Shuffle unlocked clothes and accessories" disabled={!ready} onClick={shuffle}><Shuffle/></button>
        <div className="shot"><Art v={fit}/></div>
      </div>
      <div className="list43">
        {groups.every(g=>g.length>0)&&<div className="switch47" role="group" aria-label="Show pieces">
          {["Clothes","Extras"].map((name,i)=><button key={name} aria-current={active===i} onClick={()=>selectGroup(i)}>{name}</button>)}
        </div>}
        <select className="mode32" aria-label="Mix style" value={mode} onChange={e=>{setMode(e.target.value);undo(null)}}>
         {[...Object.keys(modes),"Style DNA"].map(m=><option key={m}>{m}</option>)}
        </select>
        {mode==="Style DNA"&&<p>{favourites.length?"Shuffle to favour your saved and recent pieces.":"Try or favourite pieces to personalise shuffles."}</p>}
        {modes[mode]?.length>0&&<div className="strip32" title="Closest available colours">{modes[mode].map(n=><i key={n} style={{background:hex(n)}}/>)}<small>Palette</small></div>}
        {mode==="Style DNA"&&<small>{favourites.length?"Shuffle to favour your saved, starred and recent pieces.":"Star pieces or save looks to personalise your next shuffle."}</small>}
        <p aria-live="polite">{keys.filter(canRoll).length} changing · {lockCount} locked</p>
        <button disabled={!ready} className="roulette32" onClick={roulette}>Outfit roulette</button>
        {rolls.length>0&&<div className="rolls32">{rolls.map((r,i)=><button key={i} aria-label={"Choose mix "+(i+1)} onClick={()=>choose(r)}><span className="shot"><Art v={build(r)}/></span></button>)}</div>}
        {previous&&<button onClick={()=>{offer([]);setPieces(previous.pieces);startHere(previous.fromDraft);undo(null)}}>Undo last shuffle</button>}
        <details><summary>Mix options</summary>
          <p>Mixer locks last here. Wardrobe locks stay on.</p>
          <button onClick={()=>{offer([]);setPieces({...v});startHere(true);undo(null);hold([])}}>Start from this look</button>
          <label><input type="checkbox" checked={extras} onChange={()=>{onlyExtras(!extras);undo(null)}}/> Only change extras</label>
          {optional.map(k=><label key={k}><input type="checkbox" disabled={held.includes(k)||permanent(k)} checked={!excluded.includes(k)} onChange={()=>{exclude(toggle(excluded,k));undo(null)}}/> {title(k)}</label>)}
          {unavailable.length>0&&<p>No eligible suggestions for {unavailable.map(title).join(", ")}</p>}
        </details>
        {!ready&&<p>{lockCount&&lockCount===keys.length?"All pieces locked. Unlock a piece to shuffle.":"No other matches. Change your mix options."}</p>}
        {groups[active].map(key=>{
          const locked=held.includes(key)||permanent(key);
          const Icon=locked?Lock:LockOpen;
          return <button key={key} disabled={permanent(key)} aria-pressed={locked} onClick={()=>{if(!locked)heldModes.current[key]=mode;hold(locked?held.filter(x=>x!==key):[...held,key])}}>
            <span className="shot"><Art v={fit} k={key}/></span>
            <span>{title(key)}<small>#{fit[key]} {permanent(key)&&"· Wardrobe lock"}</small></span>
            <Icon size={16} aria-label="Keep"/>
          </button>
        })}
        <details><summary>Item evidence</summary>{groups[active].map(k=><p key={k}>{title(k)} · {evidence(k,fit[k])}</p>)}</details>
        <button onClick={()=>{copy(fit);show("Save look")}}>Save a copy</button>
        <button className="try43" onClick={()=>{if(apply(fit)!==false)go("Wardrobe",groups[active][0])}}>{previous?"Keep editing":"Try in Wardrobe"} <ArrowRight size={16}/></button>
      </div>
    </section>
  </aside>
}
