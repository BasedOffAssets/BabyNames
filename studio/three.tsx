import {jewellery,studs,dress} from "../src/wearables";
function piercingName(key:string){
 if(key==="nosering_septum")return "Septum";
 if(key==="tonguering_mid")return "Tongue";
 const side=/L(_|$)/.test(key)?"Left":"Right";
 if(key.startsWith("earring"))return side+" earlobe";
 if(key.startsWith("nosering"))return side+" nostril";
 if(key.startsWith("mouthring"))return side+" lower lip "+key.slice(-2,-1);
 return side+" brow "+key.split("_")[1].replace(/(Top|Bottom)/," · $1");
}
import {AccountBar,syncDisplay} from "./experience";
import { storageStyle } from "./account";
import { selfieRender } from "./selfie-render";
import { LinkPanel } from "./link-panel";
import { extraWearables, linkFolder, linkItems } from "./avatar-link";
import {
  Press,
  Receipt,
  Fitting,
  Pass,
  Backups,
  preferences,
  savePrefs,
  seasonal,
  Front,
} from "./club-tools";
import { House, ChevronLeft, ChevronRight } from "lucide-react";
import { useState, useEffect, useRef, useMemo, type ReactNode } from "react";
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
  Trophy,
  BadgeCheck,
  BookOpen,
  ScanFace,
  Hash,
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
  parts, fillFabric,
  slots,
  bagIds,
  presets,
  resolveLook,
  dna,
} from "./model";
import { live, csrf, request, delta } from "./account";
import { Swatches } from "./swatches";
import { hydrate, useSync } from "./sync";
import { avatarPrints } from "./avatar-prints";
import { choicesFor, paint } from "./palette";
import codes from "./dispatch.json";
import archive from "./archive.json";
import { inspect as inspectCloset, type Piece } from "./closet";
const key = "locker2.studio.settings." + storageStyle;
let loading: Promise<any> | undefined;
function loadPrints() {
  if (!loading)
    loading = new Promise((resolve, reject) => {
      const el = document.createElement("script");
      el.src = "/studio/prints.js";
      el.onload = () => resolve((window as any).LockerPrints);
      el.onerror = () => {
        loading = undefined;
        el.remove();
        reject(Error("Could not load binder"));
      };
      document.head.append(el);
    });
  return loading;
}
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
          { name: "Last device draft", v: clean(draft.v), color: "#ffea22" },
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
  "Card room",
  "Home",
];
const routes = ["wardrobe", "studio", "vault", "looks", "collection", "home"];
const icons = [Shirt, ScanFace, Hash, FolderHeart, Layers3, House];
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
  "hair",
];
const positions=["Nose","Ears","Brows","Lips","Tongue"];
const zone=(x:string)=>x.startsWith("nose")?0:x.startsWith("ear")?1:x.startsWith("brow")?2:x.startsWith("mouth")?3:4;
const categories=live.version===5?["dress","piercings"]:[];
const group=(x:string,n?:number)=>jewellery.includes(x)?"piercings":(x==="top"||x==="bottom")&&n===dress?"dress":x;
const titles: Record<string, string> = {
  ...names,
  dress:"Dresses",piercings:"Piercings",
  ...Object.fromEntries(jewellery.map(x=>[x,piercingName(x)])),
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
  titles[k] || (jewellery.includes(k.split("_tone")[0])?piercingName(k.split("_tone")[0])+" colour "+k.split("_tone")[1]:"") || k.replaceAll("_", " ").replace(/^./, (x) => x.toUpperCase());
const faces = [
  ...new Set([
    "pupil_tone",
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
].filter((k) => !wardrobes.includes(k) && !jewellery.includes(k) && catalog[k]?.length);
const lookup = new Map(codes.map((row) => [tag(row.k, row.id), row.name]));
const archived = new Map(
  archive.map((row) => [
    tag(row.category, row.id),
    row.collection + " · " + row.title,
  ]),
);
const itemName = (k: string, n: number) =>
  jewellery.includes(k)?piercingName(k):group(k,n)==="dress"?"Dress #"+n:lookup.get(tag(k, n)) || archived.get(tag(k, n)) || label(k, n);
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
  a.click();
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
const selfieKey="locker.selfie.tab."+storageStyle;
function savedIcon(){
  try{return selfieRender(sessionStorage.getItem(selfieKey))?.url||""}catch{return ""}
}
const defaultKey="locker.chat.default."+storageStyle;
function readDefault(){
  const empty={url:"",fit:[56,0,50,83]};
  try{
    const data=JSON.parse(localStorage.getItem(defaultKey)||"null");
    const url=selfieRender(data?.url)?.url;
    if(!url)return empty;
    const fit=empty.fit.map((n,i)=>{const v=data.fit?.[i];return Number.isInteger(v)&&v>=[25,-22,20,45][i]&&v<=[110,35,80,100][i]?v:n});
    return {url,fit};
  }catch{return empty}
}
function SelfiePanel({icon,apply}:{icon:string;apply:(url:string)=>void}){
  const [stored,save]=useState(readDefault);
  const saved=stored.url;
  const [source,setSource]=useState(()=>saved||icon);
  const [id,setId]=useState(()=>selfieRender(source)?.id||"35648012");
  const [active,preview]=useState(source);
  const [editing,edit]=useState(!source);
  const [mode,view]=useState("body");
  const [width,size]=useState(stored.fit[0]),[top,move]=useState(stored.fit[1]),[left,shift]=useState(stored.fit[2]),[cut,crop]=useState(stored.fit[3]);
  const fit=[width,top,left,cut];
  const isSaved=saved===active&&fit.every((v,i)=>v===stored.fit[i]);
  const [loaded,ready]=useState(""),[failed,fail]=useState("");
  const [message,tell]=useState("");
  const target=selfieRender(source,id);
  const url=mode==="frame"?selfieRender(active,undefined,true)?.url:active;
  const body=mode==="body";
  function remember(value:string){
    try{
      if(value)localStorage.setItem(defaultKey,JSON.stringify({url:value,fit}));else localStorage.removeItem(defaultKey);
      save(readDefault());
      tell(value?"Default saved on this browser.":"Saved selfie removed.");
    }catch{tell("Browser storage unavailable.")}
  }
  function open(value:string){
    preview(value);ready("");fail("");tell("");
  }
  const inputStyle={minWidth:0,width:"100%"};
  return <details style={{border:"1px solid currentColor",borderRadius:18,padding:16,minWidth:0}}>
    <summary style={{cursor:"pointer",fontWeight:800}}>Chat selfie · Full body</summary>
    <div className="row wrap" style={{marginBlock:14}}>
      {["body","frame","circle"].map((m,i)=><button key={m} aria-pressed={mode===m} className={mode===m?"hot":""} onClick={()=>{view(m);fail("")}}>{["Full body","Full image","Chat circle"][i]}</button>)}
    </div>
    <div style={{position:"relative",isolation:"isolate",overflow:"hidden",borderRadius:20,background:"radial-gradient(ellipse at 50% 30%,#dce6ee,#8193a5)",margin:"0 auto",width:"100%",maxWidth:body?285:420,aspectRatio:body?"3/5":"1"}}>
      {(body||!active)&&<img alt="Connected wardrobe avatar" src={src(live.current,0)} referrerPolicy="no-referrer" style={{position:"absolute",inset:0,width:"100%",height:"100%",objectFit:"contain"}}/>}
      {url&&failed!==url&&<img key={url} alt="Snap expression" referrerPolicy="no-referrer" src={url} onLoad={()=>ready(url)} onError={()=>fail(url)}
        style={{position:"absolute",left:body?left+"%":0,top:body?top+"%":0,width:body?width+"%":"100%",height:body?"auto":"100%",maxWidth:"none",objectFit:"contain",transform:body?"translateX(-50%)":"none",borderRadius:mode==="circle"?"50%":0,clipPath:body?"ellipse(48% "+cut/2+"% at 50% "+cut/2+"%)":"none"}}/>}
    </div>
    <p>{!active?"Your wardrobe avatar is the starting view. Add your own Snapchat render link once to use an expression.":failed===url?"Image unavailable. Try Chat circle or update the link.":body?"Mock-up · Snap selfie layered over your current wardrobe outfit. Adjust the fit below.":mode==="frame"?"Snap image without the circle request. Snap may still crop it at the waist.":"Snap chat portrait"}</p>
    {body&&active&&<details><summary style={{cursor:"pointer"}}>Adjust head position and crop</summary>
      {[["Size",width,size,25,110],["Height",top,move,-22,35],["Horizontal",left,shift,20,80],["Crop",cut,crop,45,100]].map(([label,value,set,min,max]:any)=>
        <label key={label} style={{display:"grid",gap:5,marginBlock:10}}>{label} · {value}%<input style={inputStyle} type="range" min={min} max={max} value={value} onChange={e=>set(+e.target.value)}/></label>)}
      <button onClick={()=>{size(56);move(0);shift(50);crop(83)}}>Reset fit</button>
    </details>}
    <form style={{display:"grid",gap:12,minWidth:0,marginBlock:12}} onSubmit={e=>{e.preventDefault();if(target){if(target.url===active){fail("");return}open(target.url);edit(false)}}}>
      {!editing&&<button type="button" onClick={()=>edit(true)}>Change avatar link</button>}
      {editing&&<label style={{display:"grid",gap:6,minWidth:0}}>Your Snapchat 3D render link
        <input style={inputStyle} autoComplete="off" spellCheck={false} maxLength={4096} placeholder="https://cf-st.sc-cdn.net/3d/render/…" value={source} onChange={e=>{const v=e.target.value;setSource(v);const original=selfieRender(v);if(original)setId(original.id)}}/>
      </label>}
      {source&&!selfieRender(source)&&<small>Paste a 3D .webp link or the full 1x, 2x pair.</small>}
      <label style={{display:"grid",gap:6,minWidth:0}}>Expression ID
        <input style={inputStyle} inputMode="numeric" maxLength={15} value={id} onChange={e=>setId(e.target.value.trim())}/>
      </label>
      <button className="hot" disabled={!target}><Eye/>Preview selfie</button>
    </form>
    {active&&<small>Showing ID {selfieRender(active)?.id}</small>}
    <div className="row wrap" style={{marginTop:12}}>
      {active&&<button disabled={loaded!==url||failed===url||isSaved||target?.url!==active} onClick={()=>remember(active)}>{isSaved?"Default on this browser":"Set as default"}</button>}
      {saved&&active!==saved&&<button onClick={()=>{setSource(saved);setId(selfieRender(saved)!.id);open(saved);size(stored.fit[0]);move(stored.fit[1]);shift(stored.fit[2]);crop(stored.fit[3]);edit(false)}}>Load default</button>}
      {active&&<button disabled={loaded!==url||failed===url} onClick={()=>apply(active)}>Use as Locker icon</button>}
      {icon&&<button onClick={()=>apply("")}>Restore Locker logo</button>}
      {saved&&<button onClick={()=>{open("");setSource("");edit(true);remember("");if(icon)apply("")}}>Forget selfie</button>}
    </div>
    <p role="status">{message}</p>
    <small>Default saves the render link and fit on this browser. The header icon lasts for this tab. Snapchat stays unchanged.</small>
  </details>
}
function Art({
  v,
  k = "",
  r = 0,
  priority = false,
}: {
  v: Fit;
  k?: string;
  r?: number;
  priority?: boolean;
}) {
  const [failed, fail] = useState(""),
    [reload, bump] = useState(0);
  const url = src(v, r);
  const [scale, y] =
    k === "hat"
      ? [197, 18]
      : k === "hair"
        ? [204, 20]
        : jewellery.includes(k) || k === "glasses" || (faces.includes(k) && k !== "body")
          ? [245, 22]
          : k === "top" || k === "outerwear" || k === "bag"
            ? [166, 47]
            : k === "footwear" || k === "sock"
              ? [206, 84]
              : k === "bottom"
                ? [164, 70]
                : [80, 50];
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
    piercings:"M14 4a8 8 0 1 1-6 0M7 4a2 2 0 1 0 4 0 2 2 0 0 0-4 0M13 4a2 2 0 1 0 4 0 2 2 0 0 0-4 0",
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
  useEffect(() => {
    const row = el.current,
      active = row?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (row && active) {
      const left =
        active.getBoundingClientRect().left - row.getBoundingClientRect().left;
      if (left < 0 || left + active.offsetWidth > row.clientWidth - 6)
        row.scrollLeft += left - (row.clientWidth - active.offsetWidth) / 2;
    }
  }, [value]);
  return (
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
  );
}
export default function Locker() {
  const [icon,setIcon]=useState(savedIcon);
  function applyIcon(url:string){
    setIcon(url);
    try{if(url)sessionStorage.setItem(selfieKey,url);else sessionStorage.removeItem(selfieKey)}
    catch{toast("Icon changed for this page only.");return}
    toast(url?"Locker icon updated":"Locker logo restored");
  }
  const [p, prefs] = useState(()=>({...preferences(),...live.display})),
    [issue, setIssue] = useState(null);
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
  function cover(item) {
    setIssue(item);
    show("Cover Studio");
  }
  function pin(look) {
    const pins = toggle(p.pins, dna(look.v)).slice(0, 4);
    update(
      { pins },
      pins.includes(dna(look.v)) ? "Pinned to Home" : "Unpinned",
    );
  }
  const [s, set] = useState<Store>(localState),
    [pg, P] = useState(readPage),
    [category, C] = useState(readPage() === 1 ? "pupil_tone" : "hat");
  const [q, Q] = useState(""),
    [filter, F] = useState("All"),
    [limit, L] = useState(20),
    [rotation, R] = useState(0),
    [zoom, Z] = useState(false);
  const [dialog, show] = useState(""),
    [message, M] = useState(""),
    [busy, B] = useState(false),
    [err, E] = useState("");
  const [back, U] = useState<Fit[]>([]),
    [ahead, A] = useState<Fit[]>([]),
    [peek, T] = useState<Fit | null>(null);
  const [detail, I] = useState<[string, number]>(["hat", 2776]),
    [idKey, K] = useState("hat"),
    [id, N] = useState(""),
    [channel, H] = useState("hat_tone1");
  const [focus,J]=useState("Saved");
  const [placement,setPlacement]=useState("nosering_septum");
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
  const [history, G] = useState<{ text: string; fit: Fit }[]>([]),
    [raw, D] = useState(""),
    [room, O] = useState(0);
  const pendingPack = useRef(false),
    timer = useRef(0),
    drag = useRef<number | null>(null),
    sync = useSync(s, true, set);
  const next = (data: Partial<Store>) => set((prev) => ({ ...prev, ...data }));
  const v = s.v,
    locks = s.locks,
    diff = Object.entries(delta(v)),
    face = pg === 1,
    k = category==="dress"?"top":category,
    rings=jewellery.includes(k),
    tab=rings?"piercings":category;
  const [dk, dn] = detail,
    detailFit = change(v, dk, dn);
  const linked = useMemo(() => {
    const rows = linkItems(s.folders[linkFolder] || []);
    const byCategory: Record<string, number[]> = {};
    for (const { k, id } of rows) (byCategory[k] ||= []).push(id);
    return { rows, byCategory, tags: new Set(rows.map(({ k, id }) => tag(k, id))) };
  }, [s.folders]);
  const wardrobeTabs = wardrobes.concat(
    extraWearables.filter(x => !faces.includes(x) && linked.byCategory[x]?.length),
  );
  const tabs=face?[...faces.slice(0,1),...categories.slice(1),...faces.slice(1)]:[...wardrobeTabs.slice(0,2),...categories,...wardrobeTabs.slice(2)];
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
      ...new Set([...wardrobes, ...jewellery, ...extraWearables, ...faces, ...Object.keys(s.extra)]),
    ]) {
      output[x] = [
        ...new Set([
          ...(linked.byCategory[x] || []),
          ...(live.version === 5
            ? codes.filter((r) => r.k === x).map((r) => r.id)
            : []),
          ...(s.extra[x] || []),
          ...(catalog[x] || []),
          ...(saved.get(x) || []),
          ...(x === "bag" ? bagIds(s) : []),
          ...(live.current[x] != null ? [live.current[x]] : []),
          ...s.recent
            .filter((t) => t.startsWith(x + ":"))
            .map((t) => Number(t.split(":")[1])),
        ]),
      ].filter(Number.isInteger);
    }
    return output;
  }, [s.recent, s.extra, s.stars, s.saved, s.cards, s.folders, s.v.bag, linked]);
  const all = collection;
  const worn = new Set([
    ...Object.entries(live.extra).flatMap(([key, ids]) =>
      ids.map((n) => tag(key, n)),
    ),
    ...[live.current, ...live.history.map((l) => l.v)].flatMap((f) =>
      Object.entries(f).map(([x, n]) => tag(x, n)),
    ),
  ]);
  const locked = (x: string) => locks.includes(x) || locks.includes(root(x));
  function toast(str: string) {
    M(str);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => M(""), 3800);
  }
  function close() {
    if (!busy) {
      show("");
      E("");
      T(null);
      loadItems([]);
    }
  }
  function select(x: string) {
    C(x==="piercings"?"nosering_septum":x);
    F("All");
    Q("");
    L(20);
    T(null);
  }
  function go(page: string, x?: string) {
    const j = pages.indexOf(page);
    P(j);
    select(x || (j === 1 ? "pupil_tone" : "hat"));
    Z(false);
    R(0);
    if (readPage() !== j) window.history.pushState(null, "", "#" + routes[j]);
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    const fn = () => {
      P(readPage());
      select(readPage() === 1 ? "pupil_tone" : "hat");
      R(0);
      Z(false);
    };
    window.addEventListener("hashchange", fn);
    if (live.saved) toast("Bitmoji confirmed your changes.");
    else if (s.history.length)
      toast("Previous draft available in Looks → History.");
    return () => window.removeEventListener("hashchange", fn);
  }, []);
  useEffect(() => {
    try {
      const save = (suffix: string, data: any) =>
        localStorage.setItem(key + suffix, JSON.stringify(data));
      save("", { cards: s.cards, sound: s.sound, locks, events: s.events });
      save(".favourites", s.stars);
      save(".recent", s.recent);
      save(
        ".folders",
        Object.entries(s.folders).map(([name, ids]) => ({ name, ids })),
      );
      if (diff.length) save(".draft", { v });
      else if (back.length || live.saved)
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
    apply(fit, tag(x, n));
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
  async function packs(album = false, tool = "") {
    if(live.controls?.cards)return toast("Card Room is paused by Main.");
    if (pendingPack.current) return;
    pendingPack.current = true;
    let lib;
    try {
      lib = await loadPrints();
    } catch {
      toast("Could not load the binder. Check your connection and try again.");
      return;
    } finally {
      pendingPack.current = false;
    }
    if (!lib) return toast("Reload Locker to open the binder.");
    const { openEditions } = lib;
    const options = avatarPrints({
      current: v,
      notes: ([field, id]: [string, number]) =>
        worn.has(tag(field, id))
          ? "Recorded on this avatar"
          : lookup.has(tag(field, id))
            ? "Listed in the imported code index"
            : undefined,
      looks: s.saved,
      catalog: all,
      locks,
      src,
      change,
      colors: (k: string, id: number) =>
        choicesFor(live.gender, live.version, k, id),
      photo: async (fit: Fit, r: number) =>
        (await request("photo", fit, { rotation: String(r) })).blob(),
      apply(fit: Fit, k: string, id: number) {
        apply(fit, tag(k, id));
        go("Wardrobe", k);
      },
    });
    openEditions({
      album,
      label,
      style: storageStyle,
      catalog: all,
      locks,
      sound: s.sound,
      options: {
        ...options,
        itemImage:(field:string,id:number)=>src(change(v,field,id,[]),0),
        destination:
tool === "Series" ? "series" : tool === "Grading"
              ? "lab"
              : tool === "Awards"
                ? "awards"
                : undefined,
        grading: tool === "Grading",
        pace: 1,
        quiet: false,
        vibrate: false,
        toggle: (sound: boolean) => next({ sound }),
        cloud: async (revision?: number, data?: string, restore?: number) => {
          const res = await fetch("/studio/editions", {
            method: "POST",
            body: new URLSearchParams({
              _csrf: csrf,
              style: live.style,
              ...(restore ? { restore: String(restore) } : {}),
              ...(data ? { data, revision: String(revision) } : {}),
            }),
          });
          if (!res.ok) throw Error(res.status === 409 ? "conflict" : "backup");
          return res.json();
        },
      },
      wear: options.wear,
    });
  }
  const fields = wardrobes.concat(categories,
    faces.filter((x) => !tone(x)),
    extraWearables.filter(x => !faces.includes(x)), "is_tucked",
  );
  const found = (x: string, n: number) =>
    [
      itemName(x, n),
      label(x, n),
      title(x),
      n,
      archived.get(tag(x, n)),
      tone(x) ? hex(n) : "",
    ]
      .join(" ")
      .toLowerCase()
      .includes(
        q
          .trim()
          .toLowerCase()
          .replace(/^#(?=\d+$)/, ""),
      );
  const listFor = (k:string) => (
    filter === "Recent"
      ? s.recent
          .filter((t) => t.startsWith(k + ":"))
          .map((t) => Number(t.split(":")[1]))
      : all[k] || []
  ).filter(
    (n) =>
      (tab==="dress"?n===dress:group(k,n)!=="dress") && found(k, n) &&
      (filter === "All" ||
        (filter === "Favourites" && s.stars.includes(tag(k, n))) ||
        (filter === "With swatches" && choicesFor(live.gender,live.version,k,n).length>0) ||
        (filter === "Worn" && worn.has(tag(k, n))) ||
        (filter === "Imported" && isIndexed(k, n)) ||
        (filter === "Recent" && s.recent.includes(tag(k, n))) ||
        s.folders[filter.slice(2)]?.includes(tag(k, n))),
  );
  const ids=listFor(k);
  const pierceRows=rings?jewellery.filter(x=>zone(k)===zone(x)).flatMap(x=>listFor(x).filter(n=>n>0).map(n=>({x,n}))):[];
  const fav = (x: string, n: number) => (
    <Icon
      className="heart"
      name={s.stars.includes(tag(x, n)) ? "Unfavourite" : "Favourite"}
      aria-pressed={s.stars.includes(tag(x, n))}
      onClick={() => next({ stars: toggle(s.stars, tag(x, n)) })}
    >
      <Heart size={16} />
    </Icon>
  );
  function tile(x: string, n: number) {
    const active = v[x] === n,
      name = itemName(x, n);
    return (
      <article className={"tile" + (active ? " active" : "")} key={tag(x, n)}>
        <button
          className="product"
          title={name + " · #" + n}
          aria-pressed={active}
          aria-label={"Try " + name + " " + n}
          onClick={() => { if(jewellery.includes(x))C(x);equip(x, n); }}
        >
          <span className="shot">
            {n < 0 ? (
              <X />
            ) : (
              <Art v={change(v, x, n)} k={group(x,n)==="dress"?"":x} />
            )}
          </span>
          <span className="description">
            <strong>{name}</strong>
            <small>
              {active ? "Equipped · " : ""}#{n}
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
        placeholder="Search name or ID"
        value={q}
        onChange={(e) => {
          Q(e.target.value);
          L(20);
        }}
      />
    </label>
  );
  const more = (count: number) => (
    <>
      {!count ? (
        <p className="empty">
          No matches. Try another filter or enter an ID in Code index.
        </p>
      ) : limit < count ? (
        <button className="wide" onClick={() => L(limit + 24)}>
          Show more · {count - limit} left
        </button>
      ) : null}
    </>
  );
  const stage = () => {
    const enlarged = ((face && k !== "body")||rings) !== zoom;
    return (
      <section className={"stage scene" + room + (face ? " faceSet" : " wardrobeSet")} aria-label="Your avatar">
        {face ? <div className="portraitWall" aria-hidden="true" /> : <>
          <div className="location" aria-hidden="true"/>
          <div className="glow" aria-hidden="true" />
          <div className="floor" aria-hidden="true" />
        </>}
        <div className="line stageTitle">
          <b>
            <i />
            {peek ? "Comparing" : diff.length ? "In preview" : "On Bitmoji"}
          </b>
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
          className={"model" + (enlarged ? " closeup" : "")}
          onPointerDown={(e) => {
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
          <Icon name="Change lighting" onClick={() => O((room + 1) % 3)}>
            <Palette />
          </Icon>
          <Icon
            name={enlarged ? "Zoom out" : "Zoom in"}
            onClick={() => Z(!zoom)}
          >
            {enlarged ? <ZoomOut /> : <ZoomIn />}
          </Icon>
          <Icon
            name="Compare with Bitmoji"
            aria-pressed={!!peek}
            onClick={() => T(peek ? null : live.current)}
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
        {mini && (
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
              <span className="kicker">Avatar studio</span>
              <h1>{pages[pg]}</h1>
              {!face && (
                <button
                  className="fitLaunch"
                  onClick={() => show("Fitting room")}
                >
                  <Expand /> Fitting room
                </button>
              )}
            </div>
            <div className="row">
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
          <div className="rail">
            <Switcher withIcons items={tabs} value={tab} on={select} />
            <select
              aria-label="All categories"
              value={tab}
              onChange={(e) => select(e.target.value)}
            >
              {tabs.map((x) => (
                <option key={x} value={x}>
                  {title(x)}
                </option>
              ))}
            </select>
            <ChevronDown />
          </div>
          {rings&&<div className="zones22">{positions.map((name,i)=><button key={name} aria-pressed={zone(k)===i} onClick={()=>select(jewellery.find(x=>zone(x)===i&&v[x]>0)||jewellery.find(x=>zone(x)===i))}>{name}</button>)}</div>}
          {tone(k) ? (
            <div className="tintBox">
              <div className="line">
                <h3>{title(k)}</h3>
                <small>{k}</small>
              </div>
              <Colour key={k + v[k]} value={v[k]} on={(n) => equip(k, n)} />
              <p>
                Try a custom colour or choose a catalogue swatch. Check the
                preview before saving.
              </p>
              {k === "pupil_tone" && (
                <div className="row wrap">
                  {[5639732, 16730759, 65535, 0xb78745].map((n) => (
                    <button key={n} onClick={() => equip(k, n)}>
                      <i className="dot" style={{ background: hex(n) }} />
                      {colours(n)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : null}
          <div className="line filters">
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
                ...(!face ? ["With swatches"] : []),
                "Recent",
                "Imported",
                ...Object.keys(s.folders).map((n) => "› " + n),
              ].map((x) => (
                <option key={x} value={x}>
                  {x === "All" ? "All items" : x}
                </option>
              ))}
            </select>
          </div>
          <div className="line sub">
            <span>
              {title(rings?k:tab)} <em>{rings?pierceRows.length:ids.length}</em>
            </span>
            {rings&&v[k]>0&&<button disabled={locked(k)} onClick={()=>equip(k,-1)}>Remove</button>}
            {v[k] != null && (!rings||v[k]>0) && (tab!=="dress"||v.top===dress) && (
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
          <div className={tone(k) ? "colours" : "grid"} key={k}>
            {rings?pierceRows.map(({x,n})=>tile(x,n)):ids.slice(0, limit).map((n) =>
              tone(k) ? (
                <button
                  key={n}
                  aria-pressed={v[k] === n}
                  onClick={() => equip(k, n)}
                >
                  <i style={{ background: n < 0 ? "transparent" : hex(n) }} />
                  {n < 0 ? "None" : colours(n)}
                </button>
              ) : (
                tile(k, n)
              ),
            )}
          </div>
          {!rings&&more(ids.length)}
        </section>
      </div>
    );
  }
  function vault() {
    const seeded=live.version===5?[{k:"top",id:dress},...jewellery.map(k=>({k,id:studs[k][0]}))]:[];
    const index = [
      ...seeded.filter(({k,id})=>!isIndexed(k,id)),
      ...linked.rows.filter(({ k, id }) => !lookup.has(tag(k, id))),
      ...codes,
    ];
    const codeRows = (filter === linkFolder ? linked.rows : index).filter(
      (r) => (filter === "All" || filter === linkFolder || group(r.k,r.id) === filter) && found(r.k, r.id),
    );
    const known = (k: string, id: number) =>
      isIndexed(k, id) || all[k]?.includes(id) ||
      archived.has(tag(k, id)) || worn.has(tag(k, id)) ||
      s.saved.some((l) => l.v[k] === id);
    const valid =
      (idKey!=="dress"||Number(id)===dress) && /^\d+$/.test(id) &&
      Number(id) <=
        (idKey === "bag"
          ? 2147483647
          : Math.max(16777215, ...(all[idKey] || [])));
    return (
      <section className="vault workspace">
        <div className="line">
          <div>
            <span className="kicker">Item library</span>
            <h1>Code index</h1>
          </div>
          <small>{index.length} imported</small>
        </div>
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
              Preview any listed ID, including items marked (Removed). Availability depends on Bitmoji.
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
              if (valid) inspect(idKey==="piercings"?placement:idKey==="dress"?"top":idKey, +id);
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
            {idKey==="piercings"&&<select aria-label="Placement" value={placement} onChange={e=>setPlacement(e.target.value)}>{jewellery.map(x=><option key={x} value={x}>{title(x)}</option>)}</select>}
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
        <SelfiePanel icon={icon} apply={applyIcon}/>
        <div className="line wrap vaultSearch" id="indexFilters">
          {query}
          <Switcher
            items={[
              "All", linkFolder,
              ...new Set(["hat", "outfit", ...categories, "top", "footwear", "glasses", ...linked.rows.map((r) => group(r.k,r.id))]),
            ]}
            value={filter}
            on={(x) => {
              F(x);
              L(20);
            }}
          />
        </div>
        <div className="grid index">
          {codeRows.slice(0, limit).map((r) => tile(r.k, r.id))}
        </div>
        {!codeRows.length && filter===linkFolder && !q.trim()
          ? <p className="empty">Paste an avatar URL above to add new items here.</p>
          : more(codeRows.length)}
      </section>
    );
  }
  function looks() {
    const groups: Record<string, Look[]> = {
      Saved: s.saved,
      History: [
        ...history.map((row) => ({ name: row.text, v: row.fit, color: "" })),
        ...s.history,
        ...live.history,
      ],
      Presets: presets,
    };
    const list = groups[focus];
    return (
      <section className="book workspace">
        <div className="line">
          <div>
            <span className="kicker">Personal archive</span>
            <h1>Looks</h1>
            <button onClick={() => show("Backup centre")}>Backup centre</button>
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
        <div className="runway">
          <div>
            <small>ON THE RACK</small>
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
        </div>
        <Switcher
          items={[...Object.keys(groups), "Favourites"]}
          value={focus}
          on={(x) => {
            J(x);
            L(20);
          }}
        />
        <p>
          {focus === "History"
            ? "Recent edits in this session, device drafts and account backups."
              : focus === "Favourites"
                ? sync.status
                : "Select a look to stage it in the wardrobe."}
        </p>
        {list ? (
          <div className="grid gallery">
            {list.map((look, i) => (
              <article
                key={i}
                style={{ "--ink": look.color || "#65deff" } as any}
              >
                <div className="shot">
                  <Art v={look.v} />
                </div>
                {focus === "Saved" && (
                  <button
                    className="pinLook"
                    aria-pressed={p.pins.includes(dna(look.v))}
                    onClick={() => pin(look)}
                  >
                    {p.pins.includes(dna(look.v))
                      ? "★ Pinned"
                      : "☆ Pin to Home"}
                  </button>
                )}
                <div className="line">
                  <b>{look.name}</b>
                  <small>{dna(look.v).slice(0, 4)}</small>
                </div>
                <div className="row">
                  <button
                    onClick={() => {
                      apply(resolveLook(v, look.v));
                      go("Wardrobe");
                    }}
                  >
                    Try look
                  </button>
                  <Icon
                    name="Compare looks"
                    onClick={() => {
                      T(look.v);
                      show("Compare looks");
                    }}
                  >
                    <SplitSquareHorizontal />
                  </Icon>
                  {(focus === "Saved") && (
                    <Icon
                      name="Remove look"
                      onClick={() => {
                        if (confirm("Remove " + look.name + "?"))
                          task(async () => {
                              if (look.id)
                                await request("remove", v, { id: look.id });
                              next({
                                saved: s.saved.filter((l) => l !== look),
                              });
                          });
                      }}
                    >
                      <Trash2 />
                    </Icon>
                  )}
                </div>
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
        {list && !list.length && (
          <div className="blank">
            <FolderHeart />
            <h3>
              No{" "}
              {focus === "History"
                ? "edits yet"
                  : "saved looks yet"}
            </h3>
            <button onClick={() => J("Presets")}>
              Explore studio presets <ArrowRight />
            </button>
          </div>
        )}
      </section>
    );
  }
  function roomPage() {
    return (
      <section className="room workspace">
        <div className="collectionHero">
          <img src="/club.svg" alt="" />
          <div>
            <span className="kicker">Card room　 /　 76 sets</span>
            <h1>Card room</h1>
            <div className="row wrap">
              <button onClick={() => packs()}>Open packs <ArrowRight/></button>
              <button onClick={() => packs(true)}>
                <BookOpen /> My binder
              </button>
            </div>
          </div>
        </div>
        <div className="stands">
          {["Series", "Grading studio", "Awards"].map((x, i) => (
            <button
              key={x}
              onClick={() =>
                packs(false, i===0?"Series":i===1?"Grading":"Awards")
              }
            >
              <div aria-hidden="true" className={"mock m" + i}>
                {i === 0 ? (
                  <span className="volume21">01</span>
                ) : i === 1 ? (
                  <>
                    <BadgeCheck />
                    <b>10</b><small>GEM<br/>MINT</small>
                  </>
                ) : (
                  <Trophy />
                )}
              </div>
              <span>
                {x}
                <ArrowUpRight />
              </span>
            </button>
          ))}
        </div>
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
      case "Cover Studio":
      case "Photo Booth":
        return (
          <Press
            block={B}
            {...{ s, p, issue, update, collection }}
            booth={dialog === "Photo Booth"}
          />
        );
      case "Member pass":
        return <Pass {...{ s, p, update, Art }} />;
      case "Fit receipt":
        return (
          <Receipt
            {...{ s, title, itemName, inspect, go, close }}
            fields={wardrobeTabs}
          />
        );
      case "Fitting room":
        return <Fitting {...{ s, Art, apply, close }} />;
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
                      apply(id===dress?paint(fit,key,tones,locks):{...fit,...tones},tag(key,id));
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
      case "Studio settings":
        return (
          <>
            <p>{sync.status}</p>
            <button className="wide hot" onClick={() => show("Backup centre")}>
              Backup centre
            </button>
            <button className="wide" onClick={() => sync.again()}>
              Sync favourites
            </button>
            <a className="wide" href="/security">
              Sign-in & security <ArrowUpRight />
            </a>
            <a className="wide" href="/connection">
              Switch accounts · {live.profileName || "Main"} <ArrowUpRight />
            </a>
            <div className="line">
              <span>Card sounds</span>
              <button
                aria-pressed={s.sound}
                onClick={() => next({ sound: !s.sound })}
              >
                {s.sound ? "On" : "Off"}
              </button>
            </div>
            <button className="wide" onClick={() => next({ locks: [] })}>
              Unlock all layers ({locks.length})
            </button>
            <form method="post" action="/logout">
              <input type="hidden" name="_csrf" value={csrf} />
              <button className="wide">Sign out</button>
            </form>
          </>
        );
      case "Review changes":
        return (
          <>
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
              </details>
            })}
            <button
              className="hot wide"
              disabled={busy || !diff.length}
              onClick={() =>
                task(async () => {
                  await request("apply", v, { reviewed: "yes" });
                  try {
                    localStorage.removeItem(key + ".draft");
                  } catch {}
                  location.reload();
                })
              }
            >
              Apply to Bitmoji <ArrowRight />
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
      case "Equipped IDs":
        return (
          <>
            {list(Object.entries(v))}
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
                    <p>{i ? "Saved look" : "Draft"}</p>
                  </div>
                ))}
              </div>
              {list(Object.entries(peek as Fit).filter(([x, n]) => v[x] !== n))}
              <button
                className="wide hot"
                onClick={() => {
                  apply(resolveLook(v, peek));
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
              Paste a Locker appearance code, an L2 pack code or look JSON. Only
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
                  J("Saved");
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
            <input
              required
              placeholder={"Name your look"}
              aria-label="Name"
              name="name"
              maxLength={40}
            />
            <button className="wide hot" disabled={busy}>
              {"Save to Looks"}
            </button>
          </form>
        );
      }
      case "Item study":
      case "Colour channels": {
        const lens = dialog === "Item study",
          fit = lens ? detailFit : v;
        const blocked = locked(subject);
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
                  {worn.has(tag(dk, dn))
                    ? "Previously worn"
                    : linked.tags.has(tag(dk,dn))
                      ? "Avatar link · unverified"
                    : lookup.has(tag(dk, dn))
                      ? "Imported label · unverified"
                      : "Check preview"}
                </p>
                {dn === 10000504 && (
                  <p>Two names in your list use this same shoe ID.</p>
                )}
              </>
            )}
            <div className="shot detail">
              <Art
                v={fit}
                k={subject === "outfit"||group(subject,fit[subject])==="dress" ? "" : subject}
                priority
              />
            </div>
            {lens && (
              <button
                className="wide hot"
                disabled={blocked}
                onClick={() => {
                  equip(dk, dn);
                  close();
                  go(
                    faces.includes(dk) ? "Face studio" : "Wardrobe",
                    group(dk,dn)==="dress"?"dress":wardrobeTabs.includes(dk) || faces.includes(dk)||jewellery.includes(dk)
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
                    onChange={(e) => H(e.target.value)}
                  >
                    {channels.length>1&&<option value="all">Whole item · all colours</option>}
                    {channels.map((t,i) => (
                      <option key={t} value={t}>Detail {i+1}</option>
                    ))}
                  </select>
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
  return (
    <>
      <header className="top">
        <div className="dock">
          <button
            className="brand"
            aria-label="Locker"
            onClick={() => go("Home")}
          >
            {icon?<img src={icon} referrerPolicy="no-referrer" onError={()=>applyIcon("")} width={35} height={35} style={{borderRadius:"50%",objectFit:"contain"}} alt=""/>:<img src="/studio/mark.svg" width={35} alt="" />}
            <span>LOCKER</span>
          </button>
          <nav>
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
                  <span>{name}</span>
                  <small>
                    {["Fits", "Face", "Codes", "Looks", "Cards", "Home"][i]}
                  </small>
                </button>
              );
            })}
          </nav>
          <div className="row">
            <Icon
              name="Studio settings"
              onClick={() => show("Studio settings")}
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
      <main className="shell" key={pg}>
        <AccountBar sync={sync.status}/>
        {live.controls?.editing&&<p role="status">Main has paused avatar saves. You can still preview outfits.</p>}
        {live.notices?.map((n) => (
          <p key={n}>{n}</p>
        ))}
        {pg === 5 ? (
          <ClubHome {...{ s, go, packs, apply, p, update, show, cover }} />
        ) : pg < 2 ? (
          studio()
        ) : pg === 2 ? (
          vault()
        ) : pg === 3 ? (
          looks()
        ) : (
          roomPage()
        )}
      </main>
      {dialog && (
        <Modal name={dialog} close={close}>
          {panel()}
          {busy && <LoaderCircle className="loading" />}
          {err && <p role="alert">{err}</p>}
        </Modal>
      )}
      {message && (
        <div className="toast" role="status">
          {message}
        </div>
      )}
    </>
  );
}
function ClubHome({ s, go, packs, apply, p, update, show, cover }: any) {
  const [day, setDay] = useState(londonDate);
  const [offset, turn] = useState(0);
  const [angle, spin] = useState(0);
  useEffect(()=>{
    const check=()=>{if(londonDate()!==day){setDay(londonDate());turn(0)}};
    const timer=setInterval(check,60000);
    document.addEventListener("visibilitychange",check);
    return ()=>{clearInterval(timer);document.removeEventListener("visibilitychange",check)};
  },[day]);
  const editions = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.parse(day) - 86400000 * i)
      .toISOString()
      .slice(0, 10);
    const n = Math.floor(Date.parse(d) / 86400000) % 7;
    const [first, last, c, b] = [
      ["Full", "Tilt", "#ffed19", "#ff9322"],
      ["Pink", "Slip", "#ffc0ec", "#fc6783"],
      ["Night", "Drive", "#bbadff", "#8173ff"],
      ["Pit", "Stop", "#94efdd", "#18bd96"],
      ["Sun", "Club", "#ffbc69", "#ff6445"],
      ["Blue", "Line", "#9bdfff", "#459afd"],
      ["Fast", "Lane", "#e6ff72", "#67eda4"],
    ][n];
    return (
      { date: d, first, last, colors: [c, b], view: [0, 1, 7][i % 3] }
    );
  });
  const issue = editions[offset],
    v = s.v;
  const style = {
    "--paint": issue.colors[0],
    "--shade": issue.colors[1],
  } as React.CSSProperties;
  const spec = seasonal(issue.date);
  const pinned=p.pins.map(id=>s.saved.find(l=>dna(l.v)===id)).filter(Boolean);
  const [view,rotateFit]=useState(0);
  const [compareLive,baseView]=useState(false);
  const activeFit=compareLive&&Object.keys(delta(v)).length?live.current:v;
  const fitted=activeFit.top===dress?["dress","footwear","piercings"]:activeFit.outfit>=0?["outfit","hat","piercings"]:["top","bottom","footwear"];
  const deck=Array.from(new Set(Object.entries(activeFit).filter(([x,n])=>/_tone1$/.test(x)&&parts.includes(root(x))&&n>=0).map(([,n])=>hex(n)))).slice(0,4);
  const count=Object.keys(delta(v)).length;
  const design = p.designs[issue.date];
  useEffect(() => {
    spin(0);
  }, [design]);
  const selected = {
    ...issue,
    layoutPreview: true,
    view: ((design?.angle ?? issue.view) + angle) % 8,
  };
  const past = Object.keys(p.designs)
    .sort()
    .reverse();
  const jump = (n: number) => {
    turn((offset + n + 7) % 7);
    spin(0);
  };
  return (
    <div className="club" style={style}>
      <aside className="clubSide">
        <b>01　/　PHOTO BOOTH</b>
        <div className="film">
          {[7, 0, 1].map((r, i) => (
            <div key={r} className="shot">
              <Art v={v} k={i === 1 ? "" : "glasses"} r={r} />
              <small>0{i + 1}</small>
            </div>
          ))}
          <b>LKR　/　{dna(v)}</b>
        </div>
        <button onClick={() => show("Photo Booth")}>
          Photo Booth <ArrowRight />
        </button>
        <div className="receipt">
          <b>FIT RECEIPT</b>
          <button onClick={() => show("Fit receipt")}>View items ↗</button>
          {wardrobes
            .filter((k) => v[k] > 0)
            .map((k) => (
              <div key={k}>
                {title(k)} <span>#{v[k]}</span>
              </div>
            ))}
          <i />
        </div>
      </aside>
      <section className="pit">
        <div className="clubLine">
          <b>
            <i /> MY LOCKER
          </b>
          <span>{day.split("-").reverse().join(" / ")}</span>
        </div>
        <div className="coverGrid">
          <article
            className={
              "raceCover variant" +
              spec.layout +
              " " +
              spec.season +
              (spec.special ? " weekend" : "") +
              (design ? " customFront" : "")
            }
            key={issue.date}
          >
            {design ? (
              <Front issue={selected} design={design} v={v} />
            ) : (
              <>
                <b>
                  {spec.special
                    ? "★ SUNDAY SPECIAL"
                    : spec.season.toUpperCase() + "　/　" + issue.date.slice(5)}
                </b>
                <h1>
                  {issue.first}
                  <br />
                  {issue.last}
                  <em>.</em>
                </h1>
                <div className="shot">
                  <Art v={v} r={selected.view} priority />
                </div>
              </>
            )}
            <button
              className="rotateClub"
              aria-label="Rotate avatar"
              onClick={() => spin((angle + 1) % 8)}
            >
              <RotateCw />
            </button>
            <div className="coverControls">
              <button onClick={() => go("Wardrobe")}>
                Edit fit <ArrowRight />
              </button>
              <div>
                <button aria-label="Previous cover" onClick={() => jump(1)}>
                  <ChevronLeft />
                </button>
                <span>{offset === 0 ? "Today" : issue.date.slice(5)}</span>
                <button aria-label="Next cover" onClick={() => jump(-1)}>
                  <ChevronRight />
                </button>
              </div>
            </div>
          </article>
          <button className="pitPass" onClick={() => go("Card room")}>
            <b>COLLECTOR SERIES　/　03</b>
            <strong>
              Motor
              <br />
              Club.
            </strong>
            <img alt="" src="/club.svg" />
            <span>
              Card room <ArrowRight />
            </span>
          </button>
        </div>
        <div className="mobileClub" aria-label="Studio shortcuts">
          {["Cover Studio", "Photo Booth", "Member pass", "Fit receipt"].map(
            (name, i) => (
              <button
                key={name}
                onClick={() => (i ? show(name) : cover(selected))}
              >
                {[<Palette />, <Camera />, <BadgeCheck />, <Rows3 />][i]}
                <span>{name}</span>
                <small>
                  {
                    [
                      issue.date.slice(5),
                      "3 frames",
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
        <section className="fit22" aria-label="Fit check">
          <div className="model22">
            <span aria-hidden="true">{String(view+1).padStart(2,"0")}</span>
            <Art v={activeFit} r={view}/>
            <div><button aria-label="Rotate left" onClick={()=>rotateFit((view+7)%8)}>←</button>
              <small>{view*45}°</small><button aria-label="Rotate right" onClick={()=>rotateFit((view+1)%8)}>→</button></div>
          </div>
          <div className="fitInfo22">
            <div className="flag22"><i/>{count&&!compareLive?"Draft":"On Bitmoji"}</div>
            <h2>Fit check<em>.</em></h2>
            <div className="ink22">{deck.map(ink=><span key={ink} style={{background:ink}}/>)}<small>#{dna(activeFit)}</small></div>
            <div className="layers22">{fitted.map(x=><button key={x} onClick={()=>go("Wardrobe",x)}>
              <CategoryIcon kind={x}/><span>{title(x)}</span><ArrowUpRight/></button>)}</div>
            <div className="fitActions22"><button className="hot" onClick={()=>count?show("Review changes"):go("Wardrobe")}>{count?"Review changes":"Edit fit"} <ArrowRight/></button>
            {count?<button onClick={()=>baseView(!compareLive)}>{compareLive?"See draft":"Compare"}</button>:<button onClick={()=>go("Looks")}>Saved looks</button>}</div>
          </div>
          {!!pinned.length&&<div className="pinned22">{pinned.map(l=><button key={dna(l.v)} onClick={()=>{if(apply(resolveLook(v,l.v))!==false)go("Wardrobe")}}><span className="shot"><Art v={l.v}/></span>{l.name}</button>)}</div>}
        </section>
        <div className="clubLine">
          <h2>
            Studio tools<em>.</em>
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
        {!!past.length && (
          <>
            <div className="clubLine">
              <h2>
                Saved covers<em>.</em>
              </h2>
              <b>EDIT & EXPORT</b>
            </div>
            <div className="printing">
              {past.map((date) => {
                const d = p.designs[date];
                return (
                  <button
                    className="archiveItem oldPrint"
                    key={date}
                    onClick={() =>
                      cover({
                        date,
                        first: d.one,
                        last: d.two,
                        view: d.angle,
                        colors: [d.ink, d.shade || "#ffc521"],
                      })
                    }
                  >
                    <strong style={{ background: d.ink }}>
                      {d.one} {d.two}
                    </strong>{" "}
                    {date.slice(5)} ↗
                  </button>
                );
              })}
            </div>
          </>
        )}
      </section>
      <aside className="clubSide">
        <b>02　/　COVER STUDIO</b>
        <div className="sleeve">
          <b>
            {design?.one ?? issue.first}
            <br />
            {design?.two ?? issue.last}.
          </b>
          <div className="shot">
            <Art v={v} r={selected.view} />
          </div>
        </div>
        <button onClick={() => cover(selected)}>
          Edit cover <ChevronRight />
        </button>
        <button onClick={() => show("Member pass")}>Member pass ↗</button>
        <div className="receipt passClub">
          <b>MEMBER PASS</b>
          <strong>{String(s.saved.length).padStart(2, "0")}</strong>Saved looks
          <strong>{String(s.stars.length).padStart(2, "0")}</strong>Favourites
          <i />
        </div>
        <button onClick={() => packs(true)}>
          Open binder <ArrowRight />
        </button>
      </aside>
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
