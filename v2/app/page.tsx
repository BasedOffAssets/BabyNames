"use client";
import {useSpace,Space} from "./workspace";
import {Health,WindowTile,useQuality,qualityCss} from "./quality";
import { useDiscovery, DiscoveryPanel } from "./discovery-panel";
import { avatarPrints } from "./avatar-prints";
import { openEditions } from "./editions";
import { PackageOpen } from "lucide-react";
import archive from "./archive.json";
const archived = new Map(archive.map((r) => [r.id, r]));
import {
  useState,
  useRef,
  useEffect,
  useMemo,
  CSSProperties,
  ReactNode,
} from "react";
import { motion, MotionConfig } from "motion/react";
import {
  House,
  Shirt,
  SlidersHorizontal,
  Vault,
  Layers3,
  ArrowUpRight,
  ArrowRight,
  ChevronRight,
  ChevronLeft,
  Dices,
  Volume2,
  VolumeX,
  X,
  Undo2,
  Redo2,
  Lock,
  LockOpen,
  Heart,
  Check,
  Search,
  ScanLine,
  Plus,
  Minus,
  RotateCcw,
  RotateCw,
  Upload,
  Download,
  Copy,
  FolderPlus,
  Settings2,
  Play,
  Pause,
  History,
  Bookmark,
  Camera,
  Sparkles,
  MoveRight,
  Trash2,
  Maximize2,
  Minimize2,
  Shuffle,
  Repeat2,
  Info,
  RefreshCw,
} from "lucide-react";
import {
  Fit,
  Look,
  Store,
  initial,
  canon,
  dna,
  src,
  presets,
  change,
  match,
  parts,
  catalog,
  names,
  slots,
  title,
  label,
  hex,
  tag,
  clean,
  importData,
  refs,
} from "./model";
const nav = ["Home", "Wardrobe", "Studio", "Vault", "Collection"],
  icons = [House, Shirt, SlidersHorizontal, Vault, Layers3];
const tones = [
  "#ffeb22",
  "#c9b3ff",
  "#ff805e",
  "#96d4ff",
  "#bbee80",
  "#ffafd5",
  "#f7f7f5",
  "#1b1b21",
];
const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
const vars = (c: string) => ({ "--tint": c }) as CSSProperties;
const key = "locker.studio.preview.1";
function download(blob: Blob, name: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}
import { Art } from "./art";
function Sticker() {
  return (
    <svg className="sticker" viewBox="0 0 100 100" aria-hidden>
      <path
        d="M50 5 61 14 76 11 81 25 95 33 91 48 97 61 84 72 80 87 64 87 50 97 37 88 21 88 17 73 4 64 9 49 4 34 18 26 23 11 39 14Z"
        fill="#fafafa"
        stroke="#111"
        strokeWidth="3"
      />
      <g fill="#111">
        <ellipse cx="40" cy="40" rx="5" ry="10" />
        <ellipse cx="61" cy="40" rx="5" ry="10" />
      </g>
      <path
        d="M26 55Q51 91 75 55M22 58l8-6m41 0 8 6"
        fill="none"
        stroke="#111"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
}
function Dialog({
  children,
  close,
}: {
  children: ReactNode;
  close: () => void;
}) {
  const slideY=useRef<number|null>(null);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="sheet" onTouchStart={e=>{slideY.current=e.touches.length===1&&e.currentTarget.scrollTop===0&&e.touches[0].clientY-e.currentTarget.getBoundingClientRect().top<55?e.touches[0].clientY:null}} onTouchEnd={e=>{if(slideY.current!==null&&e.changedTouches[0].clientY-slideY.current>100)close();slideY.current=null}}>
        <button className="circle close" aria-label="Close" onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  );
}
export default function Locker() {
  const [s, set] = useState<Store>(initial),
    [ready, start] = useState(false),
    [page, P] = useState("Home"),
    [modal, M] = useState(""),
    [msg, T] = useState(""),
    [cat, C] = useState("top"),
    [filter, F] = useState("All"),
    [q, Q] = useState(""),
    [limit, L] = useState(12),
    [tab, B] = useState("My fits"),
    [folder, G] = useState(""),
    [tint, H] = useState(tones[0]),
    [rot, R] = useState(0),
    [zoom, Z] = useState(1),
    [ghost, A] = useState(false),
    [wide, W] = useState(false),
    [drop, D] = useState(1),
    [chosen, J] = useState<Look>(presets[0]),
    [code, K] = useState(""),
    [name, N] = useState(""),
    [slide, S] = useState(0),
    [playing, Y] = useState(false),
    [prop, U] = useState("hair"),
    [redo, E] = useState<Look[]>([]),
    [missing, hide] = useState<string[]>([]),
    [pending, I] = useState(false);
  const [height, resize] = useState(24),
    drag = useRef([0, 0]),
    swipe = useRef([0, 0]);
  const timer = useRef<any>(0),
    audio = useRef<AudioContext | null>(null),
    file = useRef<HTMLInputElement>(null);
  const [term,find]=useState("");
  const quality=useQuality(page);
  const hub=useSpace("preview",s,page,travel);
  const recoveryKey="locker.recovery.2." + "preview";
  const [trash,bin]=useState<{when:number;fit?:Look;item?:string}[]>([]);
  const tap=useRef({id:"",time:0});
  useEffect(()=>{try{const saved=JSON.parse(localStorage.getItem(recoveryKey)||"[]");if(Array.isArray(saved)){const recent=saved.filter(r=>r?.when>Date.now()-604800000);bin(recent);if(recent.length!==saved.length)localStorage.setItem(recoveryKey,JSON.stringify(recent))}}catch{}},[recoveryKey]);
  function keep(row:{fit?:Look;item?:string}){
   const copy=[{...row,when:Date.now()},...trash].filter(r=>r.when>Date.now()-604800000).slice(0,60);
   bin(copy);try{localStorage.setItem(recoveryKey,JSON.stringify(copy))}catch{toast("Recovery is only available in this session")}
  }
  async function recover(l:Look){
   if(s.saved.some(a=>canon(a.v)===canon(l.v)))return toast("Already saved");
   try{
    const id=undefined;
    set(o=>({...o,saved:[{...l,id},...o.saved]}));toast("Fit restored")
   }catch{toast("Restore failed. Your recovery copy is still available.")}
  }
  const v = s.v,
    locks = s.locks,
    hero = presets[drop],
    current: Look = {
      name:
        s.saved.find((a) => canon(a.v) === canon(v))?.name ||
        "Fit " + dna(v).slice(0, 4),
      color: tint,
      v,
    };
  const discovery = useDiscovery({catalog,groups:names,extra:s.extra,fits:s.saved,
    style:"preview",current:v,history:s.history,discoveries:s.extra,badges:{}});
  const all = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(catalog).map(([k, a]) => [
          k,
          [...new Set([...(discovery.indexed[k] || []), ...(s.extra[k] || []), ...a])],
        ]),
      ) as typeof catalog,
    [s.extra,discovery.indexed],
  );
  const fits = s.saved.length ? s.saved : presets;
  const next = (p: Partial<Store>) => set((o) => ({ ...o, ...p }));
  function toast(t: string) {
    T(t);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => T(""), 3300);
  }
  function go(p: string) {
    if(p==="Vault"&&page!=="Vault")F("All");
    location.hash = p.toLowerCase();
    P(p);
    Q("");
    L(12);
    W(false);
    M("");
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) set({ ...initial, ...JSON.parse(raw) });
    } catch {
      toast("Local storage unavailable");
    }
    const hash = () => {
      P(nav.find((n) => n.toLowerCase() === location.hash.slice(1)) || "Home");
      Q("");
      L(12);
      M("");
      W(false);
    };
    hash();
    start(true);
    D(1 + (Math.floor(Date.now() / 86400000) % 5));
    window.addEventListener("hashchange", hash);
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production")
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    return () => window.removeEventListener("hashchange", hash);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(key, JSON.stringify(s));
      } catch {
        toast("Storage full. Export your collection.");
      }
  }, [s, ready]);
  useEffect(() => {
    if (playing && modal === "show") {
      const i = setInterval(() => S((a) => (a + 1) % fits.length), 2600);
      return () => clearInterval(i);
    }
  }, [playing, modal, fits.length]);
  function beep() {
    if (!s.sound || !window.AudioContext) return;
    const c = (audio.current ??= new AudioContext()),
      o = c.createOscillator(),
      g = c.createGain();
    o.connect(g);
    g.connect(c.destination);
    o.frequency.value = 690;
    g.gain.value = 0.035;
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.09);
    o.start();
    o.stop(c.currentTime + 0.1);
  }
  function apply(f: Fit, item = "") {
    if (canon(v) === canon(f)) return;
    if(!item)hub.effect("shutter");
    next({
      v: f,
      history: [current, ...s.history].slice(0, 60),
      recent: item
        ? [item, ...s.recent.filter((t) => t !== item)].slice(0, 100)
        : s.recent,
      events: [Date.now(), ...s.events].slice(0, 2000),
    });
    E([]);
    beep();
  }
  function restore(l: Look) {
    if (
      locks.some((k) =>
        Object.keys({ ...l.v, ...v }).some(
          (field) =>
            (field === k || field.startsWith(k + "_tone")) &&
            v[field] !== l.v[field],
        ),
      )
    )
      return toast("Unlock protected features before loading this look.");
    apply(l.v);
    H(l.color);
    R(0);
    go("Wardrobe");
  }
  function travel(back: boolean) {
    const l = back ? s.history[0] : redo[0];
    if (!l) return;
    E(back ? [current, ...redo] : redo.slice(1));
    next({
      v: l.v,
      history: back ? s.history.slice(1) : [current, ...s.history],
    });
    H(l.color);
  }
  function choose(k: string, id: number) {
    const f = change(v, k, id, locks);
    if (f === v) return toast("Unlock the affected layer first.");
    apply(f, id >= 0 ? tag(k, id) : "");
  }
  function random() {
    let f = v;
    for (const k of [
      "hat",
      "top",
      "bottom",
      "footwear",
      "outerwear",
      "glasses",
    ])
      f = change(f, k, pick(all[k].filter((n) => n !== v[k])), locks);
    apply(f);
  }
  const lock = (k: string) =>
    next({
      locks: locks.includes(k) ? locks.filter((a) => a !== k) : [...locks, k],
    });
  const star = (id: string) => {
    if(!s.stars.includes(id))hub.effect("heart");
    if(s.stars.includes(id))keep({item:id});
    next({
      stars: s.stars.includes(id)
        ? s.stars.filter((t) => t !== id)
        : [id, ...s.stars],
    });};
  function save(card = false) {
    const field = card ? "cards" : "saved";
    if (
      s[field].some((l) => dna(l.v) === dna(v) && (!card || l.color === tint))
    )
      return toast("Already in your collection.");
    next({
      [field]: [{ ...current, name: name.trim() || current.name }, ...s[field]],
    });
    M("");
    N("");
    hub.effect("develop",src(v));
        toast(card ? "Card added to binder" : "Look saved on this device");
  }
  const openSave = () => {
    N("");
    M("save");
  };
  const openCard = (l: Look) => {
    J(l);
    M("card");
  };
  function folderAdd() {
    const n = name.trim();
    if (!n || Object.hasOwn(Object.prototype, n) || Object.hasOwn(s.folders, n))
      return toast("Choose a different folder name.");
    next({ folders: { ...s.folders, [n]: [] } });
    G(n);
    F("Favourites");
    M("");
    N("");
  }
  async function photo(l: Look, card = false) {
    I(true);
    try {
      const a = new Image();
      a.src = src(l.v, card ? 0 : rot);
      await a.decode();
      const c = document.createElement("canvas");
      c.width = 1080;
      c.height = 1440;
      const g = c.getContext("2d")!;
      g.fillStyle = "#101011";
      g.fillRect(0, 0, 1080, 1440);
      const grad = g.createLinearGradient(0, 0, 1080, 1440);
      [l.color, "#fff", l.color, "#c0c9fa", l.color].forEach((x, i) =>
        grad.addColorStop(i / 4, x),
      );
      g.fillStyle = card ? grad : l.color;
      g.fillRect(28, 28, 1024, 1384);
      g.fillStyle = "#101011";
      g.font = "56px Anton";
      g.fillText("LOCKER   /   " + (card ? "EDITION 01" : "STUDIO"), 74, 125);
      g.save();
      g.translate(540, 708);
      g.fillStyle = "#ffffff55";
      for (let i = 0; i < 24; i++) {
        g.rotate(Math.PI / 12);
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(680, 0);
        g.lineTo(680, 55);
        g.fill();
      }
      g.restore();
      g.drawImage(a, 40, 14, 1000, 1333);
      g.fillStyle = "#121212";
      g.fillRect(28, 1200, 1024, 212);
      g.fillStyle = "white";
      g.font = "84px Anton";
      g.fillText(l.name.toUpperCase(), 74, 1302, 920);
      g.font = "34px monospace";
      g.fillText(
        "FIT DNA   " + dna(l.v) + "   /   " + (card ? "PRISM 10" : "PHOTO"),
        74,
        1370,
      );
      c.toBlob((b) => b && download(b, "locker-" + dna(l.v) + ".png"));
    } catch {
      toast("Preview unavailable. Try a different look.");
    } finally {
      I(false);
    }
  }
  const touches = useRef(new Map<number, { x: number; y: number }>()),
    startX = useRef(0),
    pinch = useRef(1);
  const dist = () => {
    const [a, b] = [...touches.current.values()];
    return b ? Math.hypot(a.x - b.x, a.y - b.y) : 1;
  };
  const turn = (step: number) => R((o) => (o + step + 8) % 8);
  function stage() {
    return (
      <div
        className={"stage " + (wide ? "expanded" : "")}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes("application/x-locker"))
            e.preventDefault();
        }}
        onDrop={(e) => {
          e.preventDefault();
          const [k, n] = e.dataTransfer
            .getData("application/x-locker")
            .split(":");
          if (Object.hasOwn(all, k) && all[k].includes(+n)) choose(k, +n);
        }}
        style={{ ...vars(tint), "--height": height + "dvh" } as CSSProperties}
      >
        <div className="stageTop">
          <button
            className="round"
            onClick={() => {
              A(!ghost);
            }}
            disabled={!s.history.length}
            aria-pressed={ghost}
          >
            <ScanLine />
            Ghost
          </button>
          <button
            className="circle"
            aria-label="Full screen"
            onClick={() => W(!wide)}
          >
            {wide ? <Minimize2 /> : <Maximize2 />}
          </button>
        </div>
        <div className="plinth" />
        <div
          className="model"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
            startX.current = e.clientX;
            pinch.current = dist() / zoom;
          }}
          onPointerMove={(e) => {
            if (!touches.current.has(e.pointerId)) return;
            touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
            if (touches.current.size === 2)
              Z(Math.min(2.4, Math.max(0.8, dist() / pinch.current)));
            else if (Math.abs(e.clientX - startX.current) > 42) {
              turn(Math.sign(e.clientX - startX.current));
              startX.current = e.clientX;
            }
          }}
          onLostPointerCapture={(e) => touches.current.delete(e.pointerId)}
        >
          <div className="figure" style={{ transform: "scale(" + zoom + ")" }}>
            {ghost && s.history[0] && (
              <div className="ghost">
                <Art v={s.history[0].v} r={rot} />
              </div>
            )}
            <Art v={v} r={rot} eager />
          </div>
        </div>
        <div className="cameraBar">
          {[RotateCcw, Minus, Plus, RotateCw].map((Icon, i) => (
            <button
              key={i}
              aria-label={["Turn left", "Zoom out", "Zoom in", "Turn right"][i]}
              onClick={() =>
                [
                  () => turn(-1),
                  () => Z(Math.max(0.8, zoom - 0.22)),
                  () => Z(Math.min(2.4, zoom + 0.22)),
                  () => turn(1),
                ][i]()
              }
            >
              <Icon />
            </button>
          ))}
        </div>
      </div>
    );
  }
  const search = (
    <label className="search">
      <Search />
      <input
        type="search"
        value={q}
        placeholder="Search by name or ID"
        onChange={(e) => {
          Q(e.target.value);
          L(12);
        }}
      />
    </label>
  );
  function categories() {
    return (
      <div className="tabs">
        {Object.keys(names).map((k) => (
          <button
            key={k}
            aria-pressed={cat === k}
            onClick={() => {
              C(k);
              Q("");
              L(12);
            }}
          >
            {names[k]}
          </button>
        ))}
      </div>
    );
  }
  const matching = (k: string, id: number) =>
    (
      label(k, id) +
      " " +
      id +
      " " +
      title(k) +
      " " +
      (k === "outfit"
        ? (archived.get(id)?.collection || "") +
          " " +
          (archived.get(id)?.title || "")
        : "")
    )
      .toLowerCase()
      .includes(q.trim().toLowerCase().replace("#", ""));
  function tiles(vault = false) {
    const fav = filter === "Favourites",
      group = folder && s.folders[folder];
    let ids = all[cat].map((n) => tag(cat, n));
    if (vault) {
      if (fav) ids = s.stars;
      if (filter === "Folders") ids = group || [];
      if (filter === "Archive")
        ids = archive.map((row) => tag("outfit", row.id));
      if (filter === "Recent") ids = s.recent;
      if (filter === "Imported")
        ids = Object.entries(s.extra).flatMap(([k, arr]) =>
          arr.map((n) => tag(k, n)),
        );
      if (filter === "Discoveries")
        ids = [...new Set([...Object.entries(discovery.indexed).flatMap(([k, arr]) =>
          arr.map((n) => tag(k,n))), ...Object.entries(s.extra).flatMap(([k,arr])=>arr.map(n=>tag(k,n)))])];
      if (filter === "Reviewed")
        ids = parts.flatMap((k) => Object.keys(refs[k]).map((n) => tag(k, +n)));
    }
    ids = ids.filter((t) => {
      const [k, n] = t.split(":");
      return matching(k, +n) && !missing.includes(t);
    });
    return (
      <>
        <div className="quality-controls">{quality.controls}<button onClick={()=>{F("All");Q("");G("");L(12);hide([]);}}>Reset filters</button></div>
        <div className="row small">
          <span>{ids.length} items</span>
          {!vault ? (
            <button onClick={() => lock(cat)}>
              {locks.includes(cat) ? <Lock /> : <LockOpen />}
              {locks.includes(cat) ? "Locked" : "Lock layer"}
            </button>
          ) : (
            <button onClick={() => M("cleanup")}>
              <RefreshCw />
              Review previews
            </button>
          )}
        </div>
        <div
          className={"items " + (vault ? "vaultGrid" : "")}
          onTouchStart={(e) => {
            swipe.current = [e.touches[0].clientX, e.touches[0].clientY];
          }}
          onTouchEnd={(e) => {
            if (vault || !e.changedTouches.length) return;
            const dx = e.changedTouches[0].clientX - swipe.current[0],
              dy = e.changedTouches[0].clientY - swipe.current[1];
            if (Math.abs(dx) > 75 && Math.abs(dy) < 35) {
              const a = Object.keys(names),
                k = a[(a.indexOf(cat) + a.length - Math.sign(dx)) % a.length];
              C(k);
              L(12);
              Q("");
              requestAnimationFrame(() =>
                document
                  .querySelector(".controls .tabs [aria-pressed=true]")
                  ?.scrollIntoView({ block: "nearest", inline: "center" }),
              );
            }
          }}
        >
          {ids.slice(0, limit).map((t) => {
            const [k, num] = t.split(":"),
              id = +num,
              active = (v[k] ?? -1) === id,
              tone = k.includes("_tone"),
              on = group && group.includes(t);
            return (
              <WindowTile selected={active} key={t}>
                <button
                  className={vault&&filter==="Discoveries"?"pick lx-found":"pick"}
                  draggable={!vault}
                  onDragStart={(e) =>
                    e.dataTransfer.setData("application/x-locker", t)
                  }
                  onClick={() => {
                    if(!vault){
                      const now=performance.now();
                      if(tap.current.id===t&&now-tap.current.time<320){tap.current.time=0;star(t);return}
                      tap.current={id:t,time:now}
                    }
                    choose(k, id);
                    if (vault) go("Wardrobe");
                  }}
                >
                  <div className={"crop " + k}>
                    {id < 0 ? (
                      <X />
                    ) : tone ? (
                      <div style={{ background: hex(id) }} />
                    ) : (
                      <Art
                        v={change(
                          k === "top" ? change(v, "outerwear", -1) : v,
                          k,
                          id,
                        )}
                      />
                    )}
                  </div>
                  <strong>
                    {k === "outfit" && archived.has(id)
                      ? archived.get(id)?.collection
                      : label(k, id)}
                  </strong>
                  <small>
                    {id >= 0 ? "#" + id : "Remove"}
                    {parts.includes(k) && refs[k]?.[id] ? " · Verified" : ""}
                  </small>
                </button>
                {id >= 0 && (
                  <button
                    aria-label={"Favourite " + label(k, id)}
                    className="fav"
                    aria-pressed={s.stars.includes(t)}
                    onClick={() => star(t)}
                  >
                    <Heart />
                  </button>
                )}
                {vault && group && (
                  <button
                    className="file"
                    onClick={() =>
                      next({
                        folders: {
                          ...s.folders,
                          [folder]: on
                            ? group.filter((x) => x !== t)
                            : [...group, t],
                        },
                      })
                    }
                  >
                    {on ? <Check /> : <Plus />}
                    {folder}
                  </button>
                )}
              {hub.p.enabled&&id>=0&&<button className="lx-open" aria-label={"Inspect "+label(k,id)} onClick={e=>hub.inspect(t,e.currentTarget.parentElement||e.currentTarget)}>↗</button>}
              </WindowTile>
            );
          })}
        </div>
        {!ids.length && (
          <p className="empty">
            {fav
              ? "Tap a heart on an item to save it here."
              : filter === "Folders"
                ? "Select a folder and add pieces from the catalogue."
                : filter==="Discoveries"?"No discoveries match yet. Start Discovery or reset filters.":"No matching items."}
          </p>
        )}
        {ids.length > limit && (
          <button className="round more" onClick={() => L(limit + 12)}>
            Show more <Plus />
          </button>
        )}
      </>
    );
  }
  function editor() {
    return (
      <div className="editor">
        <div className="preview">
          {stage()}
          <div className="bar">
            <button
              aria-label="Undo"
              disabled={!s.history.length}
              onClick={() => travel(true)}
            >
              <Undo2 />
            </button>
            <button
              aria-label="Redo"
              disabled={!redo.length}
              onClick={() => travel(false)}
            >
              <Redo2 />
            </button>
            <button aria-label="Randomise" onClick={random}>
              <Dices />
            </button>
            <button className="cta" onClick={openSave}>
              Save fit
              <Bookmark />
            </button>
          </div>
          <button
            className="dragbar"
            aria-label="Adjust avatar height"
            onPointerDown={(e) => {
              drag.current = [e.clientY, height];
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId))
                resize(
                  Math.max(
                    18,
                    Math.min(
                      46,
                      drag.current[1] +
                        ((e.clientY - drag.current[0]) * 100) /
                          window.innerHeight,
                    ),
                  ),
                );
            }}
            onClick={(e) => {
              if (!e.detail || Math.abs(e.clientY - drag.current[0]) < 4)
                resize(height > 25 ? 19 : 36);
            }}
          >
            <i />
          </button>
        </div>
        <div className="controls">
          {page === "Wardrobe" ? (
            <>
              <div className="row">
                <h2>Pick a piece</h2>
                <button
                  className="round"
                  onClick={() => {
                    U(cat);
                    go("Studio");
                  }}
                >
                  Advanced
                  <SlidersHorizontal />
                </button>
              </div>
              {categories()}
              {cat === "top" && v.outerwear >= 0 && (
                <button
                  className="peek"
                  onClick={() => choose("outerwear", -1)}
                >
                  Tops shown without jacket · Remove jacket <X />
                </button>
              )}
              {search}
              {parts.includes(cat) && (
                <div className="tones">
                  <b>Colour</b>
                  {tones.map((c) => (
                    <button
                      aria-label={"Use " + c}
                      key={c}
                      style={{ background: c }}
                      onClick={() =>
                        choose(cat + "_tone1", parseInt(c.slice(1), 16))
                      }
                    />
                  ))}
                </div>
              )}
              {tiles()}
            </>
          ) : (
            studio()
          )}
        </div>
      </div>
    );
  }
  function studio() {
    const field = prop,
      opts = all[field] || [],
      tone = field.includes("_tone");
    return (
      <>
        <div className="row">
          <h2>Layer editor</h2>
          <button
            className="round"
            onClick={() => {
              K("L2." + btoa(JSON.stringify(v)));
              M("code");
            }}
          >
            Fit DNA
            <ScanLine />
          </button>
        </div>
        <div className="tools">
          <button
            onClick={() => {
              J(fits.find((l) => canon(l.v) !== canon(v)) || fits[0]);
              M("compare");
            }}
          >
            <Repeat2 />
            Compare
          </button>
          <button onClick={() => M("history")}>
            <History />
            Time Machine
          </button>
          <button onClick={() => photo(current)} disabled={pending}>
            <Camera />
            Photo
          </button>
        </div>
        <p className="small">
          Colour match · choose an accent for your separates
        </p>
        <div className="tones">
          {tones.map((c) => (
            <button
              key={c}
              aria-label={"Coordinate " + c}
              style={{ background: c }}
              onClick={() => {
                H(c);
                apply(match(v, parseInt(c.slice(1), 16), locks));
              }}
            />
          ))}
        </div>
        <div className="editbox">
          <div className="row">
            <b>{title(field)}</b>
            <button onClick={() => lock(field)}>
              {locks.includes(field) ? <Lock /> : <LockOpen />}{" "}
              {locks.includes(field) ? "Unlock" : "Lock"}
            </button>
          </div>
          <form
            key={field + v[field]}
            onSubmit={(e) => {
              e.preventDefault();
              choose(field, Number(new FormData(e.currentTarget).get("id")));
            }}
          >
            {tone && (
              <input
                type="color"
                aria-label="Layer colour"
                value={hex(v[field] ?? 0)}
                onChange={(e) =>
                  choose(field, parseInt(e.target.value.slice(1), 16))
                }
              />
            )}
            <input
              name="id"
              aria-label="Layer ID"
              type="number"
              min="-1"
              max="16777215"
              required
              defaultValue={v[field] ?? ""}
              placeholder="Item ID"
            />
            <button className="round">Apply</button>
            <button
              type="button"
              aria-label="Randomise layer"
              onClick={() =>
                choose(
                  field,
                  opts.length
                    ? pick(opts)
                    : Math.floor(Math.random() * 16777216),
                )
              }
              disabled={!tone && !opts.length}
            >
              <Dices />
            </button>
          </form>
        </div>
        {search}
        <div className="properties">
          {slots
            .filter(
              (k) =>
                k !== "clothing_type" &&
                (title(k) + " " + k + " " + v[k])
                  .toLowerCase()
                  .includes(q.toLowerCase()),
            )
            .map((k) => (
              <button key={k} onClick={() => U(k)} aria-pressed={prop === k}>
                {title(k)} {locks.includes(k) && <Lock />}
                <code>{v[k] ?? "—"}</code>
              </button>
            ))}
        </div>
      </>
    );
  }
  function gallery(list: Look[], editable = false) {
    return (
      <div className="posters">
        {list.map((l, i) => (
          <article key={i} style={vars(l.color)}>
            <button className="poster" onClick={() => restore(l)}>
              <span className="serial">
                LKR / {String(i + 1).padStart(2, "0")}
              </span>
              <span className="bigtype">{l.name.split(" ")[0]}</span>
              <Art v={l.v} />
              <span className="open">
                <ArrowUpRight />
              </span>
            </button>
            <div className="row">
              <button onClick={() => restore(l)}>{l.name}</button>
              {editable ? (
                <button
                  aria-label="Remove saved fit"
                  onClick={() => {
                    if (confirm("Remove this saved fit from this browser?"))
                      {hub.effect("archive",src(l.v));keep({fit:l});next({ saved: s.saved.filter((a) => a !== l) });}
                  }}
                >
                  <Trash2 />
                </button>
              ) : (
                <button aria-label="View card" onClick={() => openCard(l)}>
                  <Layers3 />
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    );
  }
  function packs(album = false,tool="") {
    const options = avatarPrints({
      current:v,looks:s.saved,catalog:all,locks,src,change,
      colors: ()=>[], notes: ()=>"",
      photo: async (fit:Fit,r:number)=>(await fetch(src(fit,r))).blob(),
      apply(fit:Fit,k:string,id:number){
        apply(fit,tag(k,id));
        C(k);
        F("All");
        go("Wardrobe");
      }
    });
    openEditions({
      album,label,style:"preview",catalog:all,locks,sound:s.sound,
      options:{...options,destination:tool==="Grading"?"lab":tool==="Awards"?"awards":undefined,grading:tool==="Grading",pace:hub.p.enabled?hub.pace:1,quiet:hub.p.enabled&&!hub.pace,vibrate:hub.p.buzz,toggle:(sound:boolean)=>next({sound}),},wear:options.wear,
    });
  }
  function home() {
    const liked = s.stars.map((t) => t.split(":")[0]);
    const score = (look: Look) =>
      Object.entries(look.v).reduce(
        (n, [k, id]) =>
          n +
          (s.stars.includes(tag(k, id))
            ? 6
            : liked.includes(k) && id === v[k]
              ? 1
              : 0),
        0,
      );
    const recommended = [...presets]
      .filter((l) => canon(l.v) !== canon(v))
      .sort((a, b) => score(b) - score(a))[0];
    return (
      <>
        <div className="row intro">
          <span>
            <i />
            Preview studio
          </span>
          <button onClick={() => M("wrapped")}>
            {s.saved.length} saved fits <span>/</span> {s.stars.length}{" "}
            favourites <ChevronRight />
          </button>
        </div>
        <div className="tools">
          <button onClick={()=>quality.shortcut==="Packs"?packs():go(quality.shortcut)}>★ {hub.p.enabled&&quality.shortcut==="Vault"?"Discover":quality.shortcut}</button>
          <button onClick={()=>{if(hub.p.enabled){M("");hub.show("Search")}else M("findAll")}}>Search</button>
          <button onClick={() => packs()}><PackageOpen /> Packs</button>
        </div>
        <div className="billboards">
          <section className="hero">
            <div className="dots" />
            <div className="stamp">
              LKR® <span /> 02
            </div>
            <div className="heroText">
              <div className="micro">
                <span className="bars" />
                Your avatar
              </div>
              <h1>
                FIT
                <br />
                CHECK<span>.</span>
              </h1>
              <button className="cta black" onClick={() => go("Wardrobe")}>
                Edit my fit <ArrowUpRight />
              </button>
            </div>
            <div className="portrait">
              <Art v={v} eager />
            </div>
            <Sticker />
            <svg className="rays" viewBox="0 0 110 100">
              <path
                d="M10 62 48 78 M39 14 63 54 M89 7 86 45"
                stroke="currentColor"
                strokeWidth="10"
                strokeLinecap="round"
              />
            </svg>
            <button
              className="heroShuffle circle"
              aria-label="Shuffle outfit"
              onClick={random}
            >
              <Shuffle />
            </button>
          </section>
          <section className="daily" style={vars(hero.color)}>
            <div className="row">
              <b>
                <Sparkles />
                Daily rotation
              </b>
              <span className="micro">0{drop} / 05</span>
            </div>
            <div className="disk">
              <div className="sun" />
              <motion.div
                key={drop}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="dailyArt"
              >
                <Art v={hero.v} eager />
              </motion.div>
            </div>
            <div className="dailyArrows">
              {[ChevronLeft, ChevronRight].map((Ic, i) => (
                <button
                  key={i}
                  aria-label={i ? "Next fit" : "Previous fit"}
                  className="circle"
                  onClick={() => D(((drop + (i ? 5 : 3)) % 5) + 1)}
                >
                  <Ic />
                </button>
              ))}
            </div>
            <div className="row dailyTitle">
              <div>
                <span className="micro">Stylist pick</span>
                <h2>{hero.name}</h2>
              </div>
              <button className="round" onClick={() => restore(hero)}>
                Try on <ArrowUpRight />
              </button>
            </div>
          </section>
        </div>
        <div className="row subhead">
          <h2>
            The lineup<span>.</span>
          </h2>
          <button
            onClick={() => {
              B("Lookbook");
              go("Collection");
            }}
          >
            Open lookbook <MoveRight />
          </button>
        </div>
        {gallery([...s.saved, ...presets.slice(1)].slice(0, 5))}
        {s.stars.length > 0 && (
          <div className="suggest row">
            <div>
              <strong>Style pick · {recommended.name}</strong>
              <p>Based on your favourite pieces and current layers</p>
            </div>
            <button className="round" onClick={() => restore(recommended)}>
              Try on <ArrowUpRight />
            </button>
          </div>
        )}
        <div className="row subhead">
          <h2>
            Recently tried<span>.</span>
          </h2>
          <button onClick={() => go("Vault")}>
            Explore {hub.p.enabled?"Discover":"Vault"} <ArrowRight />
          </button>
        </div>
        <div className="recent">
          {s.recent.slice(0, 8).map((t) => {
            const [k, n] = t.split(":");
            return (
              <button
                key={t}
                onClick={() => {
                  choose(k, +n);
                  go("Wardrobe");
                }}
              >
                {label(k, +n)}
                <ArrowUpRight />
              </button>
            );
          })}
          {!s.recent.length && (
            <span>Your last eight picks will appear here.</span>
          )}
        </div>
      </>
    );
  }
  function vault() {
    const total = Object.keys(names).flatMap((k) =>
      all[k].filter((n) => n >= 0).map((n) => tag(k, n)),
    );
    const progress = total.filter(
      (t) =>
        s.stars.includes(t) ||
        s.recent.includes(t) ||
        s.saved.some((l) => {
          const [k, n] = t.split(":");
          return l.v[k] === +n;
        }),
    ).length;
    return (
      <>
        <DiscoveryPanel scan={discovery} names={names} />
        <div className="tools">
          <button onClick={() => M("map")}>
            <ScanLine />
            Collection map · {progress} / {total.length}
          </button>
          <button
            onClick={() => {
              N("");
              M("folder");
            }}
          >
            <FolderPlus />
            New folder
          </button>
          <button onClick={() => M("data")}>
            <Upload />
            Import
          </button>
          <a
            href="https://bot-production-2d28331f.up.railway.app/clothing"
            target="_blank"
            rel="noreferrer"
          >
            Live discovery <ArrowUpRight />
          </a>
        </div>
        <div className="tabs">
          {[
            "All",
            "Reviewed",
            "Archive",
            "Favourites",
            "Folders",
            "Recent",
            "Imported",
            "Discoveries",
          ].map((t) => (
            <button
              key={t}
              aria-pressed={filter === t}
              onClick={() => {
                F(t);
                L(12);
                Q("");
              }}
            >
              {t}
            </button>
          ))}
        </div>
        {Object.keys(s.folders).length > 0 && (
          <label className="folder">
            {hub.p.enabled&&hub.p.covers[folder]&&<button type="button" className="lx-cover" onClick={()=>hub.show("Folders")}><img alt={"Cover for "+folder} src={src(change(v,hub.p.covers[folder].split(":")[0],+hub.p.covers[folder].split(":")[1]))}/></button>}
            Organise into
            <select value={folder} onChange={(e) => G(e.target.value)}>
              <option value="">Select a folder</option>
              {Object.keys(s.folders).map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </label>
        )}
        {filter === "Archive" && (
          <p className="small">
            68 historical outfit references · Search by collection or ID.
            Availability varies.
          </p>
        )}
        {filter === "All" && categories()}
        {search}
        {tiles(true)}
      </>
    );
  }
  function card(l: Look) {
    return (
      <div
        className="slab"
        style={vars(l.color)}
        onPointerMove={(e) => {
          const el = e.currentTarget,
            b = el.getBoundingClientRect(),
            x = (e.clientX - b.left) / b.width,
            y = (e.clientY - b.top) / b.height;
          el.style.transform =
            "perspective(950px) rotateY(" +
            (x - 0.5) * 24 +
            "deg) rotateX(" +
            (y - 0.5) * -24 +
            "deg)";
          el.style.setProperty("--shine", x * 100 + "%");
        }}
        onPointerLeave={(e) => (e.currentTarget.style.transform = "")}
      >
        <div className="grade">
          <div>
            LOCKER · 02
            <br />
            {dna(l.v)}
          </div>
          <div className="barcode" />
          <b>10</b>
        </div>
        <div className="foil">
          <strong>{l.name}</strong>
          <div className="sun" />
          <Art v={l.v} />
          <div className="cardBottom">
            PRISM SERIES <span>✦ ✦ ✦</span>
          </div>
        </div>
      </div>
    );
  }
  function collection() {
    return (
      <>
        <div className="tabs">
          {["My fits", "Cards", "Lookbook", "Photoshoot", "Wrapped"].map(
            (t) => (
              <button key={t} aria-pressed={tab === t} onClick={() => B(t)}>
                {t}
              </button>
            ),
          )}
        </div>
        <div className="tools">
          <button onClick={() => packs(true)}><PackageOpen /> Card binder</button>
        </div>
        {tab === "My fits" && (
          <>
            <div className="row subhead">
              <h2>My fits · {s.saved.length}</h2>
              <button className="cta" onClick={openSave}>
                Save current <Plus />
              </button>
            </div>
            {s.saved.length ? (
              gallery(s.saved, true)
            ) : (
              <div className="empty">
                Save a look here to start your own lineup.
              </div>
            )}
            <h2 className="subhead">Studio picks</h2>
            {gallery(presets)}
          </>
        )}
        {tab === "Cards" && (
          <>
            <div className="split">
              {card({ ...current, name: name.trim() || current.name })}
              <div>
                <p className="micro">Prism series / 01</p>
                <h2>Make your card.</h2>
                <p className="muted">
                  Tilt the card to catch the light. Pick a foil colour and give
                  your look a name.
                </p>
                <div className="tones">
                  {tones.map((c) => (
                    <button
                      key={c}
                      aria-label={"Foil " + c}
                      style={{ background: c }}
                      onClick={() => H(c)}
                    />
                  ))}
                </div>
                <input
                  placeholder="Card name"
                  aria-label="Card name"
                  maxLength={24}
                  value={name}
                  onChange={(e) => N(e.target.value)}
                />
                <button className="cta" onClick={() => save(true)}>
                  Add to binder <Plus />
                </button>
              </div>
            </div>
            <h2 className="subhead">Binder · {s.cards.length}</h2>
            <div className="binder">
              {s.cards.map((l, i) => (
                <button key={i} onClick={() => openCard(l)}>
                  {card(l)}
                </button>
              ))}
            </div>
          </>
        )}
        {tab === "Lookbook" && (
          <>
            <div className="row subhead">
              <h2>{s.saved.length ? "Your rotation" : "Studio looks"}</h2>
              <button
                className="cta"
                onClick={() => {
                  S(0);
                  Y(true);
                  M("show");
                }}
              >
                Play <Play />
              </button>
            </div>
            {gallery(fits)}
          </>
        )}
        {tab === "Photoshoot" && (
          <div className="split">
            {stage()}
            <div>
              <h2>Set the scene.</h2>
              <div className="tones">
                {tones.map((c) => (
                  <button
                    aria-label={"Backdrop " + c}
                    key={c}
                    style={{ background: c }}
                    onClick={() => H(c)}
                  />
                ))}
              </div>
              <p className="muted">
                The poster captures your chosen angle against a full-length
                sunburst backdrop.
              </p>
              <button
                className="cta"
                disabled={pending}
                onClick={() => photo(current)}
              >
                Download poster
                <Download />
              </button>
            </div>
          </div>
        )}
        {tab === "Wrapped" && wrapped()}
      </>
    );
  }
  function wrapped() {
    const events = s.events.filter((t) => Date.now() - t < 30 * 86400000);
    return (
      <div className="wrapped">
        <p className="micro">Last 30 days / this device</p>
        <h2>{events.length} edits.</h2>
        <p>
          {new Set(events.map((t) => new Date(t).toDateString())).size} active
          days
        </p>
        <div className="chart">
          {Array.from({ length: 30 }, (_, i) => {
            const count = events.filter(
              (t) => Math.floor((Date.now() - t) / 86400000) === 29 - i,
            ).length;
            return (
              <i
                key={i}
                title={count + " edits"}
                style={{ height: Math.min(100, count * 6 + 3) + "%" }}
              />
            );
          })}
        </div>
        <p>
          {s.saved.length} saved fits · {s.cards.length} cards in your
          collection
        </p>
      </div>
    );
  }
  async function cleanup() {
    I(true);
    const bad: string[] = [];
    for (const t of [...new Set([...s.stars, ...s.recent])].slice(0, 12)) {
      const [k, n] = t.split(":");
      if (k.includes("_tone")) continue;
      try {
        const img = new Image();
        img.src = src(change(v, k, +n));
        await img.decode();
      } catch {
        bad.push(t);
      }
    }
    const failed:string[]=[];
    await Promise.all(bad.map(async t=>{
      const [k,n]=t.split(":");
      try{const retry=new Image();retry.src=src(change(v,k,+n));await retry.decode()}catch{failed.push(t)}
    }));
    bad.splice(0,bad.length,...failed);
    hide([]);
    I(false);
    toast(
      bad.length
        ? bad.length + " previews still unavailable. Items kept."
        : "No unavailable previews found.",
    );
  }
  function dialog() {
    switch (modal) {
      case "findAll":{
        const query=term.trim().toLowerCase().replace("#","");
        const found=Object.entries(all).flatMap(([k,ids])=>ids.filter(n=>n>=0&&(!query||String(n).includes(query)||label(k,n).toLowerCase().includes(query))).map(n=>tag(k,n)));
        const results=query?found:[...new Set([...s.recent.filter(t=>found.includes(t)),...found])];
        return <><h2>Search Locker</h2><input autoFocus type="search" aria-label="Search all items" placeholder="Name or ID" value={term} onChange={e=>find(e.target.value)}/>
        <p>{query?found.length+(found.length===1?" match":" matches"):"Recently viewed and catalogue"}</p><div className="tools">{results.slice(0,24).map(t=>{const [k,n]=t.split(":");return <button key={t} onClick={()=>{M("");C(k);choose(k,+n);go("Wardrobe")}}>{label(k,+n)} · #{n}</button>})}</div></>
      }
      case "save":
      case "folder":
        return (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              modal === "save" ? save() : folderAdd();
            }}
          >
            <h2>{modal === "save" ? "Save your fit" : "New folder"}</h2>
            <input
              aria-label="Name"
              autoFocus
              placeholder={modal === "save" ? current.name : "Folder name"}
              maxLength={32}
              value={name}
              onChange={(e) => N(e.target.value)}
            />
            <button className="cta">
              Save <Check />
            </button>
          </form>
        );
      case "wrapped":
        return wrapped();
      case "compare":
        return (
          <>
            <h2>Side by side</h2>
            <div className="compare">
              {[current, chosen].map((l, i) => (
                <div key={i}>
                  <Art v={l.v} />
                  <strong>{i ? l.name : "Current"}</strong>
                </div>
              ))}
            </div>
            <select
              aria-label="Compare with"
              value={dna(chosen.v)}
              onChange={(e) =>
                J(fits.find((l) => dna(l.v) === e.target.value) || fits[0])
              }
            >
              {fits.map((l, i) => (
                <option key={i} value={dna(l.v)}>
                  {l.name}
                </option>
              ))}
            </select>
            <button className="round" onClick={() => restore(chosen)}>
              Try on
            </button>
            {slots
              .filter((k) => v[k] !== chosen.v[k])
              .map((k) => (
                <div className="row track" key={k}>
                  {title(k)}
                  <code>
                    {v[k] ?? "—"} → {chosen.v[k] ?? "—"}
                  </code>
                </div>
              ))}
          </>
        );
      case "map":
        return (
          <>
            <h2>Collection map</h2>
            <p>Pieces tried, favourited or saved on this device.</p>
            {Object.keys(names).map((k) => {
              const list = all[k].filter((n) => n >= 0),
                count = list.filter(
                  (n) =>
                    s.recent.includes(tag(k, n)) ||
                    s.stars.includes(tag(k, n)) ||
                    s.saved.some((l) => l.v[k] === n),
                ).length;
              return (
                <div className="row track" key={k}>
                  {names[k]}
                  <meter value={count} max={list.length} />
                  {count}/{list.length}
                </div>
              );
            })}
          </>
        );
      case "history":
        return (
          <>
            <h2>Time Machine</h2>
            <p>Restore one of your last 60 drafts.</p>
            {s.history.map((l, i) => (
              <button key={i} className="history" onClick={() => restore(l)}>
                <Art v={l.v} />
                {l.name}
                <code>{dna(l.v)}</code>
                <History />
              </button>
            ))}
          </>
        );
      case "cleanup":
        return (
          <>
            <h2>Preview review</h2>
            <p>
              Check up to 12 favourite and recent items. Failed previews are
              retried once. Your items stay visible and saved.
            </p>
            <button className="cta" disabled={pending} onClick={cleanup}>
              {pending ? "Checking…" : "Check previews"}
            </button>
            {missing.length > 0 && (
              <button className="round" onClick={() => hide([])}>
                Show hidden items
              </button>
            )}
          </>
        );
      case "code":
        return (
          <>
            <h2>Fit DNA · {dna(v)}</h2>
            <p>Copy this appearance code or paste one to preview it.</p>
            <textarea
              aria-label="Appearance code"
              rows={5}
              value={code}
              onChange={(e) => K(e.target.value)}
            />
            <div className="tools">
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(code);
                    toast("Copied");
                  } catch {
                    toast("Select the code to copy it manually");
                  }
                }}
              >
                <Copy />
                Copy
              </button>
              <button
                onClick={() => {
                  try {
                    if (!code.startsWith("L2.")) throw Error();
                    restore({
                      ...current,
                      v: clean(JSON.parse(atob(code.slice(3)))),
                    });
                  } catch {
                    toast("Check the appearance code");
                  }
                }}
              >
                Load fit <ArrowRight />
              </button>
            </div>
          </>
        );
      case "card":
        return (
          <>
            {card(chosen)}
            <div className="tools">
              <button disabled={pending} onClick={() => photo(chosen, true)}>
                <Download />
                Card PNG
              </button>
              <button onClick={() => restore(chosen)}>
                Wear fit
                <ArrowUpRight />
              </button>
            </div>
          </>
        );
      case "show": {
        const l = fits[slide % fits.length];
        return (
          <>
            <motion.div
              key={slide}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="slide"
              style={vars(l.color)}
            >
              <Art v={l.v} />
              <h2>{l.name}</h2>
            </motion.div>
            <div className="row tools">
              <button
                aria-label="Previous"
                onClick={() => S((slide + fits.length - 1) % fits.length)}
              >
                <ChevronLeft />
              </button>
              <button aria-label="Play or pause" onClick={() => Y(!playing)}>
                {playing ? <Pause /> : <Play />}
              </button>
              <button
                aria-label="Next"
                onClick={() => S((slide + 1) % fits.length)}
              >
                <ChevronRight />
              </button>
            </div>
          </>
        );
      }
      default:
        return (
          <>
            <h2>Locker settings</h2><button onClick={()=>{M("");hub.show("Motion")}}>Motion & interface</button>
            <div className="tools"><button onClick={()=>{if(hub.p.enabled){M("");hub.show("Search")}else M("findAll")}}>Search Locker</button></div>{quality.preferences}
            <Health status={"Preview · device only"} styleID={"preview"} reset={()=>{hide([]);discovery.repair();toast("Index checked")}}/>
            <details className="rescue"><summary>Recovery · last 7 days ({trash.length})</summary>
             {!trash.length&&<p>Removed fits and favourites appear here on this device.</p>}
             <div className="tools">{trash.map((r,i)=>r.fit?<button key={i} onClick={()=>recover(r.fit!)}>Restore {r.fit.name}</button>:r.item?<button key={i} disabled={s.stars.includes(r.item)} onClick={()=>star(r.item!)}>Restore ♥ {r.item}</button>:null)}</div>
            </details>
            <p>Preview workspace · Style 5</p>
            <p>
              Changes stay in this browser. Previews send cosmetic IDs to
              Bitmoji. Your live avatar and account are untouched.
            </p>
            <div className="tools">
              <button onClick={() => next({ sound: !s.sound })}>
                {s.sound ? <Volume2 /> : <VolumeX />} Sound{" "}
                {s.sound ? "on" : "off"}
              </button>
              <button onClick={() => M("history")}>
                <History />
                History
              </button>
            </div>
            <h3>Bring your collection</h3>
            <p>
              Merge a Locker backup, exported item list or compatible saved
              looks. Only supported items and looks are imported. Keep your
              original backup.
            </p>
            <input
              hidden
              ref={file}
              type="file"
              accept=".json"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                try {
                  if (f.size > 5000000) throw Error();
                  const data = importData(JSON.parse(await f.text()), s);
                  const count =
                    data.saved.length +
                    data.stars.length +
                    data.cards.length +
                    data.history.length +
                    Object.values(data.extra).flat().length -
                    s.saved.length -
                    s.stars.length -
                    s.cards.length -
                    s.history.length -
                    Object.values(s.extra).flat().length;
                  set(data);
                  toast(count + " records added. Folders merged.");
                } catch {
                  toast("Choose a compatible JSON file under 5 MB.");
                }
              }}
            />
            <div className="tools">
              <button onClick={() => file.current?.click()}>
                <Upload />
                Merge JSON
              </button>
              <button
                onClick={() =>
                  download(
                    new Blob(
                      [JSON.stringify({ version: "locker-studio-1", ...s })],
                      { type: "application/json" },
                    ),
                    "locker-backup.json",
                  )
                }
              >
                <Download />
                Export
              </button>
            </div>
            <a
              href="https://bot-production-2d28331f.up.railway.app/"
              className="round"
            >
              Open original Locker <ArrowUpRight />
            </a>
          </>
        );
    }
  }
  return (
    <MotionConfig reducedMotion="user">
      <style>{qualityCss}</style>
      {page!=="Vault"&&["running","paused"].includes(discovery.phase)&&<button className="scan-track" onClick={()=>go("Vault")}>Discovery · {discovery.phase} {discovery.stats.checked}/{discovery.stats.total}</button>}
      <header>
        <div className="wrap mast">
          <button className="brand" onClick={() => go("Home")}>
            <img src="/mark.svg" alt="" />
            LOCKER
          </button>
          <nav>
            {(hub.p.enabled?["Home","Wardrobe","Vault","Collection","Studio"]:nav).map((n) => {
              const Icon = icons[nav.indexOf(n)];
              return (
                <button
                  key={n}
                  aria-current={page === n ? "page" : undefined}
                  onClick={() => quality.navigate(n,go)}
                >
                  <Icon />
                  {hub.p.enabled&&n==="Vault"?"Discover":n}{hub.p.enabled&&page===n&&<motion.span className="lx-tab" layoutId="lx-tab" transition={{duration:hub.pace*.28}}/>}
                </button>
              );
            })}
          </nav>
          <div className="account">
            <button
              className="circle"
              aria-label="Settings and backups"
              onClick={() => M("data")}
            >
              <Settings2 />
            </button>
            <button
              aria-label="Current look"
              className="avatar"
              onClick={() => {
                K("L2." + btoa(JSON.stringify(v)));
                M("code");
              }}
            >
              <Art v={v} />
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        <Space hub={hub} page={page} s={s} next={next} all={all} scan={discovery} go={go} packs={packs} choose={choose} restore={restore} openSave={openSave} travel={travel} toast={toast} versions={[]}/>
        <motion.div
          key={page}
          transition={{duration:hub.p.enabled?.24*hub.pace:.24}}
            initial={ready ? { opacity: 0.6, y: 9 } : false}
          animate={{ opacity: 1, y: 0 }}
        >
          {page !== "Home" && (
            <div className="pageTitle row">
              <h1>
                {hub.p.enabled&&page==="Vault"?"Discover":page}
                <span>.</span>
              </h1>
              <button
                onClick={() => {
                  K("L2." + btoa(JSON.stringify(v)));
                  M("code");
                }}
                className="id"
              >
                <ScanLine /> {dna(v)}
              </button>
            </div>
          )}
          {page === "Home"
            ? home()
            : page === "Vault"
              ? vault()
              : page === "Collection"
                ? collection()
                : editor()}
        </motion.div>
        <footer>
          <span>LOCKER / 02</span>
          <button onClick={() => M("data")}>
            <Info /> Preview · Saved on this device
          </button>
        </footer>
      </main>
      {modal && (
        <Dialog close={() => M("")}>
          {dialog()}
          {msg && <p role="status">{msg}</p>}
        </Dialog>
      )}
      {msg && !modal && (
        <div role="status" className="toast">
          {msg}
        </div>
      )}
    </MotionConfig>
  );
}
