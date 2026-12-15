"use client";
import {Themes,Poses} from "./identity";
import { Showroom, tools as projects } from "./workshop";
import { useEffect, useRef, useState } from "react";
import { src, change, label, names } from "./model";
import { bounds, describe, distance, region, rgb, signature } from "./vision";
import { cue } from "./actions";
import { spaceCSS } from "./space-css";

const pages = ["Home", "Wardrobe", "Vault", "Collection", "Studio"];
const caption = (t: string) => {
  const [k, n] = t.split(":");
  return label(k, +n) + " · #" + n;
};
const presets = ["Cinematic", "Standard", "Fast", "Reduced"];
const empty = {
  speed: 1,
  mode: 1,
  enabled: true,
  hand: false,
  tone: 0,
  buzz: false,
  history: [],
  wish: [],
  notes: {},
  covers: {},
  banner: "MY LOCKER",
  colour: "#caff45",
  lens: true,
};
const read = (k: string, fallback: any) => {
  try {
    return JSON.parse(localStorage.getItem(k) || "null") || fallback;
  } catch {
    return fallback;
  }
};
export function useSpace(
  style: string,
  s: any,
  page: string,
  travel: (b: boolean) => void,
) {
  const base = "locker.hub.6." + style;
  const [p, set] = useState<any>(empty),
    [screen, show] = useState(""),
    [piece, pick] = useState(""),
    [fps, rate] = useState(0),
    [errors, log] = useState<string[]>([]);
  const [undo, remember] = useState<string[] | null>(null);
  const origin = useRef<DOMRect | null>(null);
  const [persist, stored] = useState(true);
  function patch(changes: any) {
    const merged = { ...p, ...changes };
    set(merged);
    try {
      localStorage.setItem(base, JSON.stringify(merged));
      stored(true);
    } catch {
      stored(false);
    }
  }
  function inspect(t: string, el?: Element) {
    origin.current = el?.getBoundingClientRect() || null;
    pick(t);
    show("Inspect");
  }
  useEffect(() => {
    set({ ...empty, ...read(base, {}) });
    let frame = 0,
      count = 0,
      start = 0;
    function sample(now: number) {
      if (!start) start = now;
      count++;
      if (now - start < 800) frame = requestAnimationFrame(sample);
      else rate(Math.round((1000 * (count - 1)) / (now - start)));
    }
    frame = requestAnimationFrame(sample);
    const report = (kind: string) =>
      log((old) =>
        [new Date().toLocaleTimeString() + " · " + kind, ...old].slice(0, 30),
      );
    const exception = (e: ErrorEvent) =>
      report(
        e.message ? "Script error · line " + e.lineno : "Resource unavailable",
      );
    const rejection = () => report("Unresolved request");
    const offline = () => report("Connection offline");
    const resource = (e: Event) => {
      if (e.target instanceof HTMLImageElement) report("Image failed to load");
    };
    const key = (e: KeyboardEvent) => {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === "k" &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        show("Commands");
      }
    };
    window.addEventListener("error", exception);
    window.addEventListener("error", resource, true);
    window.addEventListener("unhandledrejection", rejection);
    window.addEventListener("offline", offline);
    window.addEventListener("keydown", key);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("error", exception);
      window.removeEventListener("error", resource, true);
      window.removeEventListener("unhandledrejection", rejection);
      window.removeEventListener("offline", offline);
      window.removeEventListener("keydown", key);
    };
  }, [base]);
  const pace =
    !p.enabled || p.mode === 3 ? 0 : ([1.6, 1, 0.55][p.mode] || 1) / p.speed;
  function effect(name: string, url?: string) {
    if (p.enabled) cue(name, 470 * pace, s.sound, p.buzz, p.tone, url);
  }
  useEffect(() => {
    const d = document.documentElement;
    try{d.dataset.finish=localStorage.getItem("locker.finish")||"original"}catch{}
    d.classList.toggle("lx-on", p.enabled);
    d.classList.toggle("lx-hand", p.enabled && p.hand);
    d.style.setProperty("--lx", pace + "");
    d.classList.toggle("lx-still", p.enabled && !pace);
    const vv = window.visualViewport;
    const adjust = () =>
      d.classList.toggle("lx-key", !!vv && vv.height < innerHeight * 0.74);
    vv?.addEventListener("resize", adjust);
    return () => vv?.removeEventListener("resize", adjust);
  }, [p.enabled, p.hand, pace]);
  const previous = useRef(s.v.hat);
  useEffect(() => {
    const changed = previous.current !== s.v.hat;
    previous.current = s.v.hat;
    if (
      !changed ||
      !pace ||
      s.v.hat < 0 ||
      matchMedia("(prefers-reduced-motion:reduce)").matches
    )
      return;
    const art = document.querySelector<HTMLImageElement>(".figure > img.art");
    if (!art) return;
    const settle = () =>
      art.animate(
        [
          { translate: "0 -10px" },
          { translate: "0 3px", offset: 0.62 },
          { translate: "0 0" },
        ],
        { duration: 370 * pace, easing: "ease-out" },
      );
    art.addEventListener("load", settle, { once: true });
    return () => art.removeEventListener("load", settle);
  }, [s.v.hat, pace]);
  const finger = useRef<number | null>(null);
  useEffect(() => {
    if (!p.enabled || page !== "Wardrobe") return;
    const start = (e: TouchEvent) => {
      if (
        e.touches.length === 2 &&
        !(e.target as Element).closest(".model,dialog,input")
      )
        finger.current = (e.touches[0].clientX + e.touches[1].clientX) / 2;
    };
    const end = (e: TouchEvent) => {
      if (finger.current == null || e.touches.length !== 1) return;
      const dx =
        (e.changedTouches[0].clientX + e.touches[0].clientX) / 2 -
        finger.current;
      finger.current = null;
      if (Math.abs(dx) > 75) travel(dx < 0);
    };
    window.addEventListener("touchstart", start);
    window.addEventListener("touchend", end);
    return () => {
      window.removeEventListener("touchstart", start);
      window.removeEventListener("touchend", end);
    };
  }, [travel, page, p.enabled]);
  return {
    undo,
    remember,
    p,
    patch,
    screen,
    show,
    piece,
    inspect,
    pace,
    effect,
    origin,
    fps,
    errors,
    persist,
    style,
  };
}
function Sheet({
  children,
  close,
  full,
}: {
  children: any;
  close: () => void;
  full: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    touch = useRef(0);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      className={"lx-sheet " + (full ? "lx-full" : "")}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="lx-inner">
        <div
          className="lx-handle"
          onTouchStart={(e) => (touch.current = e.touches[0].clientY)}
          onTouchEnd={(e) => {
            if (e.changedTouches[0].clientY - touch.current > 85) close();
          }}
        >
          <b>LKR　/　07</b>
          <button onClick={close}>Close ×</button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
const toolMap: Record<string, string[]> = {
  Home: ["What's new", "Profile", "Motion"],
  Wardrobe: ["Colour", "Compare", "Versions", "Favourites"],
  Vault: ["Lens", "Wanted", "Museum", "Favourites"],
  Collection: ["Packs", "Binder", "Grading", "Awards", "Favourites"],
  Studio: ["Compare", "Versions"],
};
export function Space({
  historyPanel,
  launch,
  hub: h, pickFit,
  page,
  s,
  next,
  all,
  go,
  packs,
  choose,
  restore,
  openSave,
  travel,
  toast,
  versions,
}: any) {
  const { p, screen, show, patch, inspect, piece } = h;
  const [q, query] = useState(""),
    [limit, more] = useState(24),
    [left, first] = useState(""),
    [right, second] = useState(""),
    [selected, select] = useState<string[]>([]);
  const [paint, tint] = useState("#5588cc"),
    [cat, category] = useState("hat"),
    [matches, rank] = useState<string[]>([]),
    [busy, working] = useState(false),
    [info, notify] = useState("");
  const [crop, cut] = useState([0, 0, 1, 1]),
    [shot, photo] = useState("");
  const [offsetForNext, advance] = useState(0);
  const [scope,scopeTo]=useState(""),
    [wipe, slide] = useState(50);
  const ref = useRef<HTMLImageElement>(null),
    focal = useRef<HTMLImageElement>(null),
    token = useRef(0),
    start = useRef([0, 0]);
  const keys = Object.keys(names).filter((k) => all[k]?.length);
  const items = (k: string): string[] =>
    (all[k] || [])
      .filter((id: number) => id >= 0)
      .map((id: number) => k + ":" + id);
  const url = (t: string) => {
    if (!t) return src(s.v);
    const [k, n] = t.split(":");
    return src(change(s.v, k, +n));
  };
  useEffect(() => {
    const route = () => {
      if (location.hash === "#whats-new") show("What's new");
      else show((before: string) => (before === "What's new" ? "" : before));
    };
    route();
    window.addEventListener("hashchange", route);
    return () => window.removeEventListener("hashchange", route);
  }, []);
  function leaveNews() {
    if (location.hash === "#whats-new")
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search + "#" + page.toLowerCase(),
      );
  }
  function open(name: string) {
    if (name === "Versions") {
      show("");
      historyPanel();
      return;
    }
    if (name === "Camera" || projects.includes(name)) {
      show("");
      launch(name === "Camera" ? "Photoshoot" : name);
      return;
    }
    if (name === "What's new") location.hash = "whats-new";
    else leaveNews();
    query("");
    more(24);
    advance(0);
    notify("");
    rank([]);
    select([]);
    token.current++;
    working(false);
    if (["Packs", "Binder", "Awards", "Grading"].includes(name)) {
      show("");
      packs(name === "Binder", name);
      return;
    }
    if (pages.includes(name)) {
      show("");
      go(name);
      return;
    }
    if (name === "Save fit") {
      show("");
      openSave();
      return;
    }
    show(name);
  }
  useEffect(() => {
    query("");
    more(24);
    advance(0);
    notify("");
    rank([]);
    working(false);
    token.current++;
    if (screen === "Inspect" && piece) {
      const el = focal.current,
        o = h.origin.current;
      if (
        el &&
        o &&
        h.pace &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
      )
        requestAnimationFrame(() => {
          const r = el.getBoundingClientRect();
          if (r.width)
            el.animate(
              [
                {
                  transform:
                    "translate(" +
                    (o.x + o.width / 2 - r.x - r.width / 2) +
                    "px," +
                    (o.y + o.height / 2 - r.y - r.height / 2) +
                    "px) scale(" +
                    o.width / r.width +
                    ")",
                },
                { transform: "none" },
              ],
              { duration: 440 * h.pace, easing: "cubic-bezier(.15,.7,.15,1)" },
            );
        });
    }
  }, [screen, piece]);

  const keydown = (t: string) => {
    h.origin.current = document.activeElement?.getBoundingClientRect() || null;
    if (q.trim())
      patch({
        history: [
          q.trim(),
          ...p.history.filter((v: string) => v !== q.trim()),
        ].slice(0, 12),
      });
    inspect(t, document.activeElement || undefined);
  };
  function rows(list: string[], onClick?: (t: string) => void) {
    const results = list.filter(
      (t) =>
        !q ||
        (t + " " + caption(t))
          .toLowerCase()
          .includes(q.toLowerCase().replace("#", "")),
    );
    return (
      <>
        <small className="count8">{results.length} {results.length===1?"piece":"pieces"}</small><div className="lx-grid">
          {results.slice(0, limit || 24).map((t) => (
            <button
              key={t}
              aria-pressed={selected.includes(t)}
              onClick={(e) =>
                onClick ? onClick(t) : inspect(t, e.currentTarget)
              }
            >
              <img loading="lazy" alt="" src={url(t)} />
              <span>{caption(t).split(" · #")[0]}</span><small>#{t.split(":")[1]}</small>
            </button>
          ))}
        </div>
        {!results.length && <p>No pieces to show here yet.</p>}
        {results.length > (limit || 24) && (
          <button onClick={() => more(limit + 24)}>Next 24</button>
        )}
      </>
    );
  }
  const input = (
    <input
      type="search"
      placeholder="Search by name, category or #ID" autoFocus={screen==="Search"}
      aria-label="Filter pieces"
      value={q}
      onChange={(e) => {
        query(e.target.value);
        more(24);
      }}
    />
  );
  const cats = (
    <select
      aria-label="Category"
      value={cat}
      onChange={(e) => {
        category(e.target.value);
        rank([]);
        notify("");
        token.current++;
        working(false);
      }}
    >
      {keys.map((k) => (
        <option key={k} value={k}>
          {names[k]}
        </option>
      ))}
    </select>
  );
  async function find(kind: string, offset = 0) {
    const seq = ++token.current;
    working(true);
    notify("Sampling previews…");
    try {
      const k = kind === "Similar" ? piece.split(":")[0] : cat;
      const target =
        kind === "Similar"
          ? await signature(url(piece), k)
          : kind === "Lens"
            ? describe(ref.current, crop)
            : null;
      const pool = items(k).filter((t) => t !== piece || kind !== "Similar");
      const batch = pool.slice(offset, offset + 18),
        scores: { t: string; score: number }[] = [];
      let i = 0;
      async function work() {
        while (i < batch.length && seq === token.current) {
          const t = batch[i++];
          try {
            const f = await signature(url(t), k);
            if (f.colours.length)
              scores.push({
                t,
                score: target
                  ? distance(target.vec, f.vec)
                  : distance(rgb(paint), rgb(f.colours[0])),
              });
          } catch {}
        }
      }
      await Promise.all([work(), work(), work()]);
      if (seq !== token.current) return;
      rank(
        scores
          .sort((a, b) => a.score - b.score)
          .slice(0, 6)
          .map((x) => x.t),
      );
      notify(
        scores.length
          ? "Compared " +
              scores.length +
              " previews · Approximate visual matches, not verified IDs."
          : "No readable previews. Try another category or a clearer screenshot.",
      );
      advance(offset + 18 < pool.length ? offset + 18 : 0);
    } catch {
      notify("This image could not be read. Try another source.");
    } finally {
      if (seq === token.current) working(false);
    }
  }
  const test = (kind: string) => (
    <>
      <div className="lx-row">
        <button
          disabled={busy || (kind === "Lens" && !shot)}
          onClick={() => find(kind)}
        >
          Find matches
        </button>
        {info && offsetForNext > 0 && !busy && (
          <button onClick={() => find(kind, offsetForNext)}>
            Compare next 18
          </button>
        )}
      </div>
      {matches.length > 0 && rows(matches)}
    </>
  );
  const bookmark = (t: string) => (
    <button
      onClick={() =>
        patch({
          wish: p.wish.includes(t)
            ? p.wish.filter((x: string) => x !== t)
            : [t, ...p.wish],
        })
      }
    >
      {p.wish.includes(t) ? "★ Wanted" : "☆ Add to Wanted"}
    </button>
  );
  const labelPage = (x: string) =>
    x === "Vault" ? "Discover" : x === "Versions" ? "History" : x;
  const buttons = (list: string[]) => (
    <div className="lx-row">
      {list
        .filter((x) => p.lens || x !== "Lens")
        .map((n) => (
          <button
            className={n === "Favourites" ? "fav-link" : ""}
            key={n}
            onClick={() => open(n)}
          >
            {labelPage(n)}
          </button>
        ))}
    </div>
  );
  const notes = (t: string) => (
    <label>
      Private notes
      <textarea
        maxLength={900}
        value={p.notes[t] || ""}
        onChange={(e) => patch({ notes: { ...p.notes, [t]: e.target.value } })}
      />
    </label>
  );
  function content() {
    switch (screen) {
      case "Themes":return <Themes/>;
      case "Poses":return <Poses fit={s.v} pick={pickFit}/>;
      case "Commands":
        return (
          <>
            <input
              autoFocus
              type="search"
              aria-label="Command"
              placeholder="Jump to a tool or page" onKeyDown={e=>{if(e.key==="Enter")e.currentTarget.parentElement?.querySelector<HTMLButtonElement>(".cmd8 button")?.click()}}
              value={q}
              onChange={(e) => query(e.target.value)}
            />
            <div className="cmd8">
              {Object.entries({Destinations:pages,Collection:["Packs","Binder","Grading","Awards","Favourites","Wanted","Museum"],Wardrobe:["Search","Colour","Compare","Lens","Versions"],Create:projects,Personalise:["Themes","Poses","Profile","Motion","Diagnostics","What's new"]}).map(([section,items])=>{
                const found=items.filter(x=>(p.lens||x!=="Lens")&&labelPage(x).toLowerCase().includes(q.trim().toLowerCase()));
                return found.length?<section key={section}><small>{section}</small>{buttons(found)}</section>:null
              })}
            </div><p className="none8">No commands match that search.</p>
          </>
        );
      case "Search":
        return (
          <>
            {input}
            <div className="lx-row">
              {p.history.map((x: string) => (
                <button key={x} onClick={() => query(x)}>
                  {x}
                </button>
              ))}
              {p.history.length > 0 && (
                <button onClick={() => patch({ history: [] })}>
                  Clear history
                </button>
              )}
            </div>
            <div className="filter8"><select aria-label="Search category" value={scope} onChange={e=>{scopeTo(e.target.value);more(24)}}><option value="">All categories</option>{keys.map(k=><option key={k} value={k}>{names[k]}</option>)}</select><button onClick={()=>{query("");scopeTo("");more(24)}}>Reset</button></div>
            {rows(scope?items(scope):keys.flatMap(items), keydown)}
          </>
        );
      case "Inspect":
        if (!piece) return null;
        return (
          <>
            <Showroom
              key={piece}
              piece={piece}
              s={s}
              all={all}
              next={next}
              go={go}
              choose={choose}
              show={show}
            />
            <div className="lx-row">
              {bookmark(piece)}
              <button
                onClick={() => {
                  first(piece);
                  second("");
                  open("Compare");
                }}
              >
                Compare
              </button>
              <button onClick={() => open("Museum")}>All items</button>
            </div>
            {notes(piece)}
            <h3>Similar pieces</h3>
            {test("Similar")}
          </>
        );
      case "Lens":
        return (
          <>
            <p>
              Choose a screenshot, then drag a box around the accessory. Images
              stay on this device.
            </p>
            <input
              aria-label="Screenshot"
              type="file"
              accept="image/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  const reader = new FileReader();
                  reader.onload = () => photo(String(reader.result));
                  reader.readAsDataURL(f);
                  rank([]);
                  notify("");
                  token.current++;
                  working(false);
                }
              }}
            />
            {shot && (
              <div
                className="lx-crop"
                onPointerDown={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  start.current = [
                    (e.clientX - r.x) / r.width,
                    (e.clientY - r.y) / r.height,
                  ];
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={(e) => {
                  if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                  const r = e.currentTarget.getBoundingClientRect(),
                    x = Math.max(0, Math.min(1, (e.clientX - r.x) / r.width)),
                    y = Math.max(0, Math.min(1, (e.clientY - r.y) / r.height)),
                    [a, b] = start.current;
                  if (Math.abs(x - a) > 0.03 && Math.abs(y - b) > 0.03)
                    cut([
                      Math.min(a, x),
                      Math.min(b, y),
                      Math.max(a, x),
                      Math.max(b, y),
                    ]);
                }}
              >
                <img
                  ref={ref}
                  draggable={false}
                  src={shot}
                  alt="Local crop"
                  onLoad={(e) => cut(bounds(e.currentTarget))}
                />
                <i
                  style={{
                    left: crop[0] * 100 + "%",
                    top: crop[1] * 100 + "%",
                    width: (crop[2] - crop[0]) * 100 + "%",
                    height: (crop[3] - crop[1]) * 100 + "%",
                  }}
                />
              </div>
            )}
            {cats}
            {test("Lens")}
          </>
        );
      case "Colour":
        return (
          <>
            {cats}
            <label>
              Dominant colour
              <input
                type="color"
                value={paint}
                onChange={(e) => tint(e.target.value)}
              />
            </label>
            <div
              className="lx-wheel"
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect(),
                  hue =
                    (Math.atan2(
                      e.clientY - r.y - r.height / 2,
                      e.clientX - r.x - r.width / 2,
                    ) *
                      180) /
                      Math.PI +
                    90;
                const c = document.createElement("canvas").getContext("2d")!;
                c.fillStyle = "hsl(" + hue + ",80%,54%)";
                tint(c.fillStyle);
              }}
            />
            {test("Colour")}
          </>
        );
      case "Museum":
        return (
          <>
            {cats}
            {input}
            <p>Known catalogue · {items(cat).length} items</p>
            {rows(items(cat))}
          </>
        );
      case "Wanted":
        return (
          <>
            {notes("Wanted")}
            {rows(p.wish)}
          </>
        );
      case "Favourites":
        return (
          <>
            <div className="fave8"><b>♥ {s.stars.length}</b><span>{selected.length} selected</span></div>
            {input}
            <div className="lx-row">
              <button onClick={() => select(s.stars.slice())}>
                Select all
              </button>
              <button onClick={() => select([])}>Clear</button>
              <button
                disabled={!selected.length}
                onClick={() => {
                  h.remember(s.stars);
                  next({
                    stars: s.stars.filter((t: string) => !selected.includes(t)),
                  });
                  select([]);
                }}
              >
                Remove {selected.length}
              </button>
              {h.undo && (
                <button
                  onClick={() => {
                    next({ stars: [...new Set([...s.stars, ...h.undo])] });
                    h.remember(null);
                  }}
                >
                  Undo removal
                </button>
              )}
            </div>
            {rows(s.stars, (t: string) =>
              select(
                selected.includes(t)
                  ? selected.filter((x) => x !== t)
                  : [...selected, t],
              ),
            )}
          </>
        );
      case "Compare":
        return (
          <>
            {left && right ? (
              <>
                <div className="lx-row"><button onClick={()=>{first(right);second(left);slide(100-wipe)}}>Swap sides ⇄</button><button onClick={()=>slide(50)}>Centre divider</button></div>
                <div className="lx-side">
                  {[left, right].map((t, i) => (
                    <div key={i}>
                      <img alt="" src={url(t)} />
                      {caption(t)}
                    </div>
                  ))}
                </div>
                <div className="lx-focus">
                  <img alt="" src={url(left)} /><i className="divider8" style={{left:wipe+"%"}}/>
                  <img
                    style={{ clipPath: "inset(0 0 0 " + wipe + "%)" }}
                    alt=""
                    src={url(right)}
                  />
                </div>
                <input
                  type="range"
                  aria-label="Reveal"
                  value={wipe}
                  onChange={(e) => slide(+e.target.value)}
                />
                <button
                  onClick={() => {
                    first("");
                    second("");
                  }}
                >
                  Choose again
                </button>
              </>
            ) : (
              <>
                <p>
                  {left
                    ? caption(left) + " · Choose second piece"
                    : "Choose first piece"}
                </p>
                {cats}
                {input}
                {rows(items(cat), (t) => (left ? second(t) : first(t)))}
              </>
            )}
          </>
        );
      case "Profile":
        return (
          <>
            <div className="lx-profile" style={{ backgroundColor: p.colour }}>
              {p.banner}
            </div>
            <input
              aria-label="Banner title"
              maxLength={22}
              value={p.banner}
              onChange={(e) => patch({ banner: e.target.value })}
            />
            <input
              aria-label="Banner colour"
              type="color"
              value={p.colour}
              onChange={(e) => patch({ colour: e.target.value })}
            />
            {notes("Collection")}
          </>
        );
      case "Diagnostics":
        return (
          <>
            <p>
              {h.fps} FPS at startup · {h.errors.length} events this session
            </p>
            {h.errors.map((e: string, i: number) => (
              <p key={i}>{e}</p>
            ))}
            <button
              onClick={() =>
                navigator.clipboard
                  .writeText([h.fps + " FPS", ...h.errors].join("\n"))
                  .then(() => notify("Copied locally"))
                  .catch(() => notify("Clipboard unavailable"))
              }
            >
              Copy report
            </button>
          </>
        );
      case "What's new":
        return (
          <>
            <h3>Locker 7</h3>
            <p>
              Choose a door at sign-in. Tap your avatar to change layers. Visit
              the workbench for Fit Wall, magazine publishing, local photo
              matching and moving prints.
            </p>
            {buttons(projects)}
            <h3>Grading Studio</h3>
            <p>
              Choose from 11 finishes, move the inspection light and seal your
              favourite cards. In the binder, switch between four, six and nine
              pockets.
            </p>
            <h3>Discover</h3>
            <p>
              Search by dominant colour or compare a screenshot against known
              pieces in Lens.
            </p>
            <h3>Make it yours</h3>
            <p>
              Inspect a piece with ↗. Compare two previews, pin a wish, or build
              a cover. Swipe two fingers across the wardrobe controls for undo
              or redo.
            </p>
            <p>
              In Collection, choose Grading to light, tilt and seal a card. Your
              notes, wishes and appearance settings stay in this browser.
            </p>
            {buttons(["Motion", "Grading", "Profile", "Commands"])}
          </>
        );
      case "Motion":
        return (
          <>
            <div className="lx-row">
              {presets.map((name, i) => (
                <button
                  key={name}
                  aria-pressed={p.mode === i}
                  onClick={() => patch({ mode: i })}
                >
                  {name}
                </button>
              ))}
            </div>
            <label>
              Speed · {p.speed}×
              <input
                type="range"
                min=".6"
                max="2"
                step=".1"
                value={p.speed}
                onChange={(e) => patch({ speed: +e.target.value })}
              />
            </label>
            <div className="lx-row">
              <button
                aria-pressed={s.sound}
                onClick={() => next({ sound: !s.sound })}
              >
                Sound {s.sound ? "on" : "off"}
              </button>
              <button
                aria-pressed={p.buzz}
                onClick={() => {
                  patch({ buzz: !p.buzz });
                  if (!p.buzz) navigator.vibrate?.(15);
                }}
              >
                Vibration {p.buzz ? "on" : "off"}
              </button>
            </div>
            <label>
              Action sound
              <select
                value={p.tone}
                onChange={(e) => patch({ tone: +e.target.value })}
              >
                <option value="0">Low</option>
                <option value="1">Bell</option>
                <option value="2">Bright</option>
              </select>
            </label>
            <div className="lx-row">
              <button
                aria-pressed={p.hand}
                onClick={() => patch({ hand: !p.hand })}
              >
                One-handed mode
              </button>
              <button
                aria-pressed={p.lens}
                onClick={() => patch({ lens: !p.lens })}
              >
                Experimental Lens
              </button>
              <button
                onClick={() => {
                  patch({ enabled: !p.enabled });
                  show("");
                }}
              >
                {p.enabled ? "Use classic interface" : "Use Locker 7"}
              </button>
            </div>
          </>
        );
    }
  }

  return (
    <>
      <style>{spaceCSS}</style>
      {p.enabled && (
        <>
          <div className="lx-strip" key={page}>
            {page !== "Home" && buttons([...(toolMap[page] || []), "Commands"])}
          </div>
          {page === "Wardrobe" && p.hand && (
            <div className="row7">
              <button onClick={() => travel(true)}>Undo</button>
              <button onClick={() => travel(false)}>Redo</button>
            </div>
          )}
        </>
      )}
      {screen && (
        <Sheet
          full={screen === "Inspect"}
          close={() => {
            leaveNews();
            show("");
          }}
        >
          <small className="eyebrow8" data-tool={screen}>Locker　/　{screen==="Commands"?"Quick access":screen==="Search"?"Catalogue":"Personal studio"}</small><h2>{screen}</h2>
          {!h.persist && <p>Storage full · Changes are temporary</p>}
          <div role="status">{info}</div>
          {content()}
          <div className="lx-row">
            {screen !== "Commands" && (
              <button onClick={() => open("Commands")}>All tools</button>
            )}
            <button onClick={() => open("Motion")}>Motion & interface</button>
          </div>
        </Sheet>
      )}
    </>
  );
}
