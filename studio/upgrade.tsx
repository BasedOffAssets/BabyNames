import {useAppearance} from "./account";
import {Scene,Frame} from "./portrait";
import {Face11} from "./experience";
import {useCommunity} from "./community";
import {exportStarted} from "./island-events";
import { useEffect, useRef, useState } from "react";
import {
  Bookmark,
  ArrowUpRight,
  Archive,
  Check,
  ChevronRight,
  Contrast,
  Database,
  FolderHeart, UserRound, LockKeyhole, Bell, Gauge,
  LayoutGrid,
  List,
  Monitor,
  Search,
  Settings2,
  Shield,
  Star,
  Trash2,
  Users,
  X,
  Download,
  Heart,
} from "lucide-react";
import { csrf, live, storageStyle, request } from "./account";
import { src, change } from "./model";
import { choicesFor } from "./palette";
const base = "locker19." + storageStyle + ".";
function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(base + key) || "null") || fallback;
  } catch {
    return fallback;
  }
}
function store(key, data) {
  try {
    localStorage.setItem(base + key, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
function sendFile(data, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  a.download = name + ".json";
  a.click();exportStarted(a.download);
  setTimeout(() => URL.revokeObjectURL(a.href), 15000);
}
async function post(route, fields) {
  const r = await fetch("/studio/" + route, {
    method: "POST",
    redirect: "error",
    body: new URLSearchParams({ _csrf: csrf, ...fields }),
  });
  const data = await r.json().catch(() => null);
  if (!r.ok || !data) throw Error(data?.error || "Could not save. Reload and try again.");
  return data;
}
function Sheet({ title, children, close }) {
  const el = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = el.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      className="sheet19"
      ref={el}
      onCancel={close}
      onClick={(e) => {
        if (e.target === el.current) close();
      }}
    >
      <section>
        <header>
          <h2>{title}</h2>
          <button onClick={close} aria-label="Close">
            <X />
          </button>
        </header>
        {children}
      </section>
    </dialog>
  );
}
const visibleClothes = (v) =>
  Object.fromEntries(
    Object.entries(v).filter(([k]) =>
      /^(?:(?:top|bottom|outfit|outerwear|sock|hat|glasses|footwear|bag|watch|belt|necklace|bracelet|ring|accessory)(?:_tone(?:[1-9]|10))?|clothing_type|is_tucked)$/.test(
        k,
      ),
    ),
  );
export function Library({ s, bin, update, apply, compare, Art, pin, pins, dna, itemName, toast }) {
  const [folder, select] = useState(""),
    [term, search] = useState(""),
    [layout, view] = useState("Grid"),
    [editing, edit] = useState<any>(),
    [fav, only] = useState(false),
    [trash, recycle] = useState(false),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [sharing, ask] = useState(false),
    [shared, show] = useState("");
  const list = trash ? bin : s.saved;
  const folders = Array.from(
    new Set<string>(
      s.saved.flatMap((l) => {
        const parts = (l.folder || "").split("/");
        return parts.map((_, i) => parts.slice(0, i + 1).join("/")).filter(Boolean);
      }),
    ),
  );
  const results = list.filter(
    (l) =>
      (!folder || l.folder === folder || l.folder?.startsWith(folder + "/")) &&
      (!fav || l.star) &&
      (!term ||
        [
          l.name,
          l.folder,
          l.tags,
          l.note,
          ...Object.entries(l.v).map(([k, n]) => k + " " + itemName(k, n) + " " + n),
        ]
          .join(" ")
          .toLowerCase()
          .includes(term.toLowerCase().replace(/^#/, ""))),
  );
  const drag = useRef<any>();
  const clear = () => {
    select("");
    only(false);
    search("");
  };
  const close = () => {
    edit(null);
    ask(false);
    fail("");
  };
  async function run(l, op, more = {}) {
    if (busy) return;
    wait(true);
    fail("");
    try {
      const data = await post("organise", { id: l.id, style: live.style, rev: l.rev || 0, op, ...more });
      update(data.looks);
      close();
      if (["duplicate", "restore", "organise"].includes(op)) clear();
      if (op === "restore") recycle(false);
      if (op !== "move") toast(op === "bin" ? "Moved to Bin" : op === "purge" ? "Deleted" : "Archive updated");
    } catch (e) {
      if (editing) fail(e.message);
      else toast(e.message);
    } finally {
      wait(false);
    }
  }
  async function printCard(l) {
    wait(true);
    fail("");
    try {
      const photo = await (await request("photo", l.v, { rotation: "0" })).blob();
      const img = await createImageBitmap(photo);
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1350;
      const c = canvas.getContext("2d")!;
      c.fillStyle = "#111114";
      c.fillRect(0, 0, 1080, 1350);
      const grad = c.createLinearGradient(0, 0, 1000, 1150);
      grad.addColorStop(0, "#fff");
      grad.addColorStop(0.5, l.color || "#ffeb23");
      grad.addColorStop(1, "#e5e5ea");
      c.fillStyle = grad;
      c.fillRect(32, 32, 1016, 1080);
      c.strokeStyle = "#12121533";
      for (let r = 100; r < 530; r += 42) {
        c.beginPath();
        c.arc(540, 568, r, 0, Math.PI * 2);
        c.stroke();
      }
      const scale = Math.min(895 / img.width, 1020 / img.height);
      c.drawImage(
        img,
        (1080 - img.width * scale) / 2,
        1112 - img.height * scale,
        img.width * scale,
        img.height * scale,
      );
      img.close();
      await document.fonts.ready;
      c.fillStyle = "#101012";
      c.font = "italic 56px Anton";
      c.fillText("LOCKER", 70, 116);
      c.fillStyle = "#ffed30";
      c.font = "bold 23px monospace";
      c.fillText("LOOK   /   " + dna(l.v), 55, 1185);
      c.fillStyle = "#fff";
      c.font = "82px Anton";
      c.fillText(l.name.toUpperCase(), 55, 1290, 970);
      const url = canvas.toDataURL("image/png"),
        a = document.createElement("a");
      a.href = url;
      a.download = "Look-" + dna(l.v) + ".png";
      a.click();exportStarted(a.download);
    } catch (e) {
      fail(e.message || "Card preview unavailable.");
    } finally {
      wait(false);
    }
  }
  async function share(remove = false) {
    wait(true);
    try {
      const title = remove ? "" : folder || "Selected looks";
      await post("friends", {
        action: "showcase",
        title,
        fits: remove ? "[]" : JSON.stringify(results.map((l) => visibleClothes(l.v))),
      });
      show(title);
      close();
      toast(remove ? "Shared collection removed" : "Shared with friends");
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (!live.controls?.linked && !live.controls?.chat)
      post("friends", { action: "list" })
        .then((r) => show(r.profile?.collection?.title || ""))
        .catch(() => {});
  }, []);
  return (
    <div className="library19 u19">
      <div className="shelf19">
        <button
          className={!trash && !folder && !fav ? "selected" : ""}
          onClick={() => {
            clear();
            recycle(false);
          }}
        >
          <Archive />
          All looks <b>{s.saved.length}</b>
        </button>
        <button
          aria-pressed={fav}
          onClick={() => {
            recycle(false);
            select("");
            only(!fav);
          }}
        >
          <Star />
          Favourites
        </button>
        {folders.map((f) => {
          const group = s.saved.filter((l) => l.folder === f || l.folder?.startsWith(f + "/")),
            cover = group.find((l) => l.cover) || group[0];
          return (
            <button
              key={f}
              aria-pressed={folder === f}
              onClick={() => {
                clear();
                select(f);
                recycle(false);
              }}
            >
              <span style={{ background: cover.color }}>
                <img src={src(cover.v)} alt="" />
              </span>
              {f} <b>{group.length}</b>
            </button>
          );
        })}
        <button
          aria-pressed={trash}
          onClick={() => {
            clear();
            recycle(!trash);
          }}
        >
          <Trash2 />
          Bin · {bin.length}
        </button>
      </div>
      <div className="bar19">
        <label>
          <Search />
          <input
            type="search"
            aria-label="Search looks"
            placeholder="Look, item ID, notes or tags"
            value={term}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <button onClick={() => view(layout === "Grid" ? "List" : "Grid")}>
          {layout === "Grid" ? <List /> : <LayoutGrid />}
          {layout === "Grid" ? "List" : "Grid"}
        </button>
        {!trash && !live.controls?.linked && !live.controls?.chat && (
          <button onClick={() => ask(true)}>
            <Users />
            {shared ? "Manage sharing" : "Share collection"}
          </button>
        )}
      </div>
      <p>
        {trash
          ? "Bin items count towards your 24 saved slots until permanently deleted."
          : results.length +
            (results.length === 1 ? " look" : " looks") +
            " · Organise a look to create folders. Drag cards to reorder."}
      </p>
      <div className={"looks19 " + layout}>
        {results.map((l, i) => (
          <article
            key={l.id}
            draggable={!trash && !busy}
            onDragStart={(e) => {
              drag.current = l;
              e.dataTransfer.setData("text/plain", l.id);
            }}
            onDragEnd={() => (drag.current = null)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (drag.current && drag.current !== l) run(drag.current, "move", { to: l.id });
            }}
            style={{ "--cover": l.color } as any}
          >
            <button
              className="frame19"
              onClick={() => (trash ? null : apply(l))}
              disabled={trash}
              aria-label={"Try " + l.name}
            >
              <img loading="lazy" draggable="false" alt="" src={src(l.v)} />
              <small>
                {l.star ? "★ " : ""}LKR / {String(i + 1).padStart(2, "0")}
              </small>
            </button>
            <div>
              <small>
                {l.folder || "Personal"} · {dna(l.v).slice(0, 5)}
              </small>
              <h3>{l.name}</h3>
              {l.tags && <p>{l.tags}</p>}
              <div className="buttons19">
                {trash ? (
                  <>
                    <button onClick={() => run(l, "restore")}>Restore</button>
                    <button
                      onClick={() => confirm("Delete permanently from your current archive?") && run(l, "purge")}
                    >
                      Delete permanently
                    </button>
                  </>
                ) : (
                  <>
                    <button className="hot" onClick={() => apply(l)}>
                      Try look
                    </button>
                    <button onClick={() => edit(l)}>Organise</button>
                    <button onClick={() => compare(l)}>Compare</button>
                    <button
                      aria-label="Pin to Home"
                      title="Pin to Home"
                      aria-pressed={pins.includes(dna(l.v))}
                      onClick={() => pin(l)}
                    >
                      <Star />
                    </button>
                    <button aria-label="Remove look" onClick={() => run(l, "bin")}>
                      <Trash2 />
                    </button>
                  </>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
      {!results.length && (
        <p className="empty">
          {trash
            ? "Nothing in the bin."
            : s.saved.length
              ? "No matching looks."
              : "Save your first look above to start a collection."}
        </p>
      )}
      {sharing && (
        <Sheet title="Friends-only collection" close={close}>
          <p>{shared ? "Currently shared · " + shared : "No collection shared"}</p>
          <p>
            Share the current selection ({results.length} of 12) with all accepted friends, even if your bio is
            hidden. This replaces any previous collection. Only the folder title and clothing selections are
            shared. Remove this snapshot here to stop sharing.
          </p>
          <button
            className="hot"
            disabled={busy || !results.length || results.length > 12}
            onClick={() => share()}
          >
            Share selection
          </button>
          {shared && (
            <button disabled={busy} onClick={() => share(true)}>
              Stop sharing
            </button>
          )}
          {error && <p role="alert">{error}</p>}
        </Sheet>
      )}
      {editing && (
        <Sheet title="Organise look" close={close}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run(editing, "organise", Object.fromEntries(new FormData(e.currentTarget)));
            }}
          >
            <label>
              Name
              <input name="name" required maxLength={40} defaultValue={editing.name} />
            </label>
            <label>
              Folder / subfolder
              <input
                name="folder"
                maxLength={64}
                list="folders19"
                defaultValue={editing.folder}
                placeholder="Summer/Beach"
              />
            </label>
            <datalist id="folders19">
              {folders.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </datalist>
            <label>
              Tags
              <input name="tags" maxLength={100} defaultValue={editing.tags} />
            </label>
            <label>
              Private notes
              <textarea name="note" maxLength={400} defaultValue={editing.note} />
            </label>
            <label>
              Card colour
              <input type="color" name="color" defaultValue={editing.color} />
            </label>
            <label>
              <input type="checkbox" name="star" value="yes" defaultChecked={editing.star} />
              Favourite
            </label>
            <label>
              <input type="checkbox" name="cover" value="yes" defaultChecked={editing.cover} />
              Use as folder cover
            </label>
            <button className="hot" disabled={busy}>
              Save details
            </button>
          </form>
          {error && <p role="alert">{error}</p>}
          <div className="buttons19">
            <button onClick={() => run(editing, "duplicate")}>Duplicate</button>
            <button onClick={() => sendFile({ style: live.style, v: editing.v }, "Locker-" + dna(editing.v))}>
              Export look
            </button>
            <button disabled={busy} onClick={() => printCard(editing)}>
              Download PNG card
            </button>
            {[-1, 1].map((n) => {
              const dest = s.saved[s.saved.indexOf(editing) + n];
              return (
                <button key={n} disabled={!dest} onClick={() => run(editing, "move", { to: dest.id })}>
                  {n === 1 ? "Move later" : "Move earlier"}
                </button>
              );
            })}
          </div>
          <h3>Version history</h3>
          <p>Keep the previous six versions. Changes here never apply to your live avatar.</p>
          <button
            onClick={() =>
              confirm("Replace this saved look with the current wardrobe preview?") &&
              run(editing, "version", { index: "draft", changes: JSON.stringify(s.v) })
            }
          >
            Save current preview as next version
          </button>
          {editing.versions?.map((x, i) => (
            <button key={i} onClick={() => run(editing, "version", { index: i })}>
              <img width="42" src={src(x.v)} alt="" />
              Restore · {new Date(x.at).toLocaleString()}
            </button>
          ))}
        </Sheet>
      )}
    </div>
  );
}
const displayKeys = ["motion","contrast","large","lite","effects"];
const storedDisplay = read("display", {});
const prefs = Object.fromEntries(displayKeys.map(k=>[k,storedDisplay[k]===true]));
function display(d) {
  const el = document.documentElement;
  for (const key of displayKeys)
    el.dataset[key] = String(d[key] || "");
  // Server-rendered account pages share this tab but do not load the studio.
  try{
    sessionStorage.setItem("locker.motion34."+(live.profile||"main"),
      d.motion||d.lite?"off":d.effects?"on":"system");
  }catch{}
}
display(prefs);
try {
  const t = Number(sessionStorage.getItem("locker.entry19"));
  sessionStorage.removeItem("locker.entry19");
  if (Date.now() - t < 90000 && !prefs.motion) document.documentElement.classList.add("unlock19");
} catch {}
export function Settings({ s, show, go, sync, next, toast, setTarget, initial }) {
  const style=useAppearance();
  const [options, set] = useState(prefs),
    [tab, pick] = useState(initial||"Account"),
    [space, refresh] = useState(0);
  const [systemReduced,system]=useState(()=>matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(()=>{
    const mq=matchMedia("(prefers-reduced-motion: reduce)");
    const onChange=()=>system(mq.matches);
    mq.addEventListener("change",onChange);
    return ()=>mq.removeEventListener("change",onChange);
  },[]);
  const [query,search]=useState("");
  const sections = [
    "Account",
    "Security",
    "Privacy",
    "Notifications",
    "Storage",
    "Performance",
    "Accessibility",
    "Data",
  ];
  const symbols=[UserRound,Shield,LockKeyhole,Bell,Database,Gauge,Contrast,Archive];
  const summaries=["Your identity and linked profiles","Sign-in methods and active devices","Who can find you and see your looks","How Connect gets your attention","Local files and recent activity","Rendering effects and layer locks","Reading and motion preferences","Backups and transfers"];
  const CurrentIcon=symbols[sections.indexOf(tab)]||Settings2;
  const results=sections.filter((name,i)=>[name,["username linked profile admin","password devices passkey recovery MFA authenticator","visibility friends","messages alerts sound","cache","memory motion","contrast text RGB animation effects motion","backup restore export"][i]].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  function update(k, v) {
    const d = { ...options, [k]: v };
    if(k==="effects"&&v){d.motion=false;d.lite=false}
    if((k==="motion"||k==="lite")&&v)d.effects=false;
    display(d);
    Object.assign(prefs, d);
    set(d);
    if (!store("display", d)) toast("Only applied for this visit");
  }
  const paused=options.motion||options.lite||(systemReduced&&!options.effects);
  const motionPanel=<div className="motion34">
    <i aria-hidden="true"/><div><b>RGB & animation · {paused?"Paused":"On"}</b>
    <small>{options.motion?"Reduce motion is on.":options.lite?"Lightweight mode is on.":systemReduced&&!options.effects?"Your device requests reduced motion.":options.effects?"You enabled animated lighting and profile art on this browser.":"Following your device’s motion preference."}</small>
    {paused&&<small>Enabling effects turns off Locker’s motion and performance limits for this profile.</small>}</div>
    {(paused||options.effects)&&<button onClick={()=>update("effects",!options.effects)}>{options.effects?"Follow device":"Enable effects"}</button>}
  </div>;
  const check = (k, label, hint) => (
    <label className="setting19">
      <span>
        <b>{label}</b>
        <small>{hint}</small>
      </span>
      <input type="checkbox" role="switch" checked={!!options[k]} onChange={(e) => update(k, e.target.checked)} />
    </label>
  );
  const link = (href, title, summary) => (
    <a href={href}>
      <span>
        <b>{title}</b>
        <small>{summary}</small>
      </span>
      <ArrowUpRight />
    </a>
  );
  const connect = (title) => {
    setTarget({ id: "", panel: title, at: Date.now() });
    go("Friends");
  };
  let bytes = 0;
  try {
    for (const k of Object.keys(localStorage))
      if (k.startsWith(base) || k.startsWith("locker2.studio.settings." + storageStyle))
        bytes += 2 * (k.length + localStorage.getItem(k).length);
  } catch {}
  return (
    <section className="workspace u19 settings19">
      <div className="heading33 hero34">
        <div><small className="kicker">Studio preferences</small><h1>Settings</h1></div>
        <label><Search/><input type="search" className="search22" placeholder="Search settings" aria-label="Find settings" value={query} onChange={e=>search(e.target.value)}/></label>
      </div>
      {query.trim()&&<div className="tools22">{results.length===0&&<small>No matching settings</small>}{results.map(name=><button key={name} onClick={()=>{pick(name);search("")}}>{name} ↗</button>)}</div>}
      <div className="columns19">
        <aside>
          <div className="pass19 art28">
            <Scene scene={style.scene}/>
            <Frame frame={style.frame}><Face11 name={live.profileName||"L"} url={src(live.current)}/></Frame>
            <b className={live.isAdmin?"owner36":""}>@{live.profileName}</b>
            <small>{sync.status}</small>
          </div>
          {sections.map((name,i) => {
            const Symbol=symbols[i];
            return <button key={name} aria-pressed={tab === name} onClick={() => pick(name)}>
              <Symbol/>{name}<ChevronRight />
            </button>
          })}
        </aside>
        <div className="panel19">
          <header>
            <CurrentIcon/>
            <div><h2>{tab}</h2><small>{summaries[sections.indexOf(tab)]}</small></div>
          </header>
          {tab === "Account" && (
            <>
              {link("/security#section01", "Username & recovery", "Update your Locker handle or password")}
              {link("/connection", "Manage connections", "Manage linked avatars and login details")}
              {!live.profile &&
                link(
                  "/security/admin",
                  "Administrator dashboard",
                  "Live service measurements and member controls",
                )}
              <button onClick={() => connect("My profile")}>
                My Connect profile <ArrowUpRight />
              </button>
              <form method="post" action="/logout">
                <input type="hidden" name="_csrf" value={csrf} />
                <button>Sign out</button>
              </form>
            </>
          )}
          {tab === "Security" && (
            <>
              {link("/security#section02", "Two-factor sign-in", "Authenticator and recovery codes")}
              {!live.profile && link("/security#sectionPK", "Passkeys", "Manage passkeys on supported devices")}
              {link("/security#section03", "Trusted devices", "Review and revoke sessions")}
              {link("/security#section04", "Security history", "Review recent activity")}
            </>
          )}
          {tab === "Privacy" && (
            <>
              <button onClick={() => connect("Add a friend")}>
                Requests & blocked accounts <ArrowUpRight />
              </button>
              <button onClick={() => connect("My profile")}>
                Profile visibility & featured looks <ArrowUpRight />
              </button>
              {link("/privacy", "Privacy notice", "Review storage and retention")}
            </>
          )}
          {tab === "Notifications" && (
            <>
              <button onClick={() => connect("Preferences")}>
                Push, sound, previews & Do Not Disturb <ArrowUpRight />
              </button>
              <p>Mute individual conversations from Chat details.</p>
            </>
          )}
          {tab === "Storage" && (
            <>
              <h3>{(bytes / 1024).toFixed(1)} KB · studio & index preferences</h3>
              <p>
                {s.saved.length} saved looks · {s.stars.length} favourite items · {s.recent.length} recent items
              </p>
              <button
                onClick={() => {
                  next({ recent: [] });
                  try {
                    localStorage.removeItem(base + "recentSearch");
                    refresh(space + 1);
                  } catch {}
                  toast("Recent items and searches cleared");
                }}
              >
                Clear recent items & searches
              </button>
              <button
                onClick={() => {
                  try {
                    if (localStorage.getItem("locker.offline.owner") === "locker.editions.1." + storageStyle) {
                      for (const key of Object.keys(localStorage))
                        if (key.startsWith("locker.offline.thumb.")) localStorage.removeItem(key);
                    }
                    toast("Preview cache cleared");
                  } catch {
                    toast("Storage unavailable");
                  }
                }}
              >
                Clear cached thumbnails
              </button>
              <button onClick={() => sync.again()}>Sync favourites</button>
            </>
          )}
          {tab === "Performance" && (
            <>
              {motionPanel}
              {check("lite", "Lightweight mode", "Hide decorative side artwork and reduce rendering effects")}
              <button disabled={!s.locks.length} onClick={() => next({ locks: [] })}>
                Unlock all layers · {s.locks.length}
              </button>
            </>
          )}
          {tab === "Accessibility" && (
            <>
              {motionPanel}
              {check("motion", "Reduce motion", "Disable decorative animations and transitions")}
              {check("contrast", "High contrast", "Brighten secondary labels and outlines")}
              {check("large", "Larger text", "Enlarge descriptions and controls")}
            </>
          )}
          {tab === "Data" && (
            <>
              <button onClick={() => show("Backup centre")}>
                Backup centre <Archive />
              </button>
              {link("/security#section05", "Encrypted backups", "Create or restore a snapshot")}
              <button
                onClick={() =>
                  sendFile(
                    {
                      looks: s.saved,
                      favourites: s.stars,
                      folders: s.folders,
                      notes: read("notes", {}),
                      labels: read("labels", {}),
                      searches: read("savedSearch", []),
                    },
                    "Locker-archive",
                  )
                }
              >
                Export studio data <Download />
              </button>
              {link("/security#section06", "Privacy & access", "Manage account deletion")}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
export function Explorer({
  rows,
  q,
  Q,
  F,
  filter,
  limit,
  L,
  tile,
  more,
  s,
  next,
  toast,
  itemName,
  discoveries,
  inspect,
}) {
  const {data:community,send,busy,error}=useCommunity("catalog");
  const [labels,label]=useState(()=>read("labels",{})),[date,since]=useState("");
  const [notes, set] = useState(() => read("notes", {})),
    [recent, remember] = useState(() => read("recentSearch", [])),
    [saved, save] = useState(() => read("savedSearch", [])),
    [picked, pick] = useState<string[]>([]),
    [mode, choose] = useState("All"),
    [item, edit] = useState<any>(),
    [name, folder] = useState("");
  const key = (r) => r.k + ":" + r.id;
  const unique = new Map<string, any>(rows.map((r) => [key(r), r]));
  const duplicates = rows.length - unique.size;
  if (mode === "No preview" && filter === "All")
    for (const k of Object.keys((live as any).recentMisses || {})) {
      const [category, id] = k.split(":");
      if (k.includes(q.toLowerCase().trim().replace(/^#/, ""))) unique.set(k, { k: category, id: Number(id) });
    }
  const verifiedIds = new Set(Object.entries(discoveries).flatMap(([k,ids])=>ids.map(n=>(k==="dress"?"top":k)+":"+n)));
  const verified = r=>verifiedIds.has(key(r));
  const unavailable = (r) => (live as any).recentMisses?.[key(r)] > Date.now();
  const [variant, selectVariant] = useState<any>();
  const stamp=r=>live.foundAt?.[key(r)]|| (r.k==="top"?live.foundAt?.["dress:"+r.id]:0)||0;
  const list = [...unique.values()].filter(r=>
    (!date||stamp(r)>=new Date(date+"T00:00:00").getTime())&&
    (!q.trim()||[itemName(r.k,r.id),r.k,r.id,labels[key(r)],community.labels?.[key(r)],notes[key(r)]].join(" ").toLowerCase().includes(q.trim().toLowerCase().replace(/^#/,"")))
  ).filter(
    (r) =>
      mode === "All" ||
      (mode === "Annotated" && (notes[key(r)]||labels[key(r)])) ||
      ((mode === "Found"||mode==="Newest") && verified(r)) ||
      (mode === "No preview" && unavailable(r)) ||
      (mode === "Recent" && s.recent.includes(key(r))) ||
      (mode === "Colours" && choicesFor(live.gender, live.version, r.k, r.id).length) ||
      (mode === "Selected" && picked.includes(key(r))),
  );
  const filtered =
    mode==="Newest"?list.sort((a,b)=>stamp(b)-stamp(a)):mode === "Recent" ? list.sort((a, b) => s.recent.indexOf(key(a)) - s.recent.indexOf(key(b))) : list;
  function record(pin) {
    const word = q.trim().slice(0, 80);
    if (!word) return;
    const prev = pin ? saved : recent,
      values = [word, ...prev.filter((x) => x !== word)].slice(0, pin ? 20 : 8);
    const result = pin && prev.includes(word) ? prev.filter((x) => x !== word) : values;
    if (!store(pin ? "savedSearch" : "recentSearch", result)) toast("Device storage unavailable");
    (pin ? save : remember)(result);
  }
  useEffect(() => {
    if (!q.trim()) return;
    const t = setTimeout(() => record(false), 950);
    return () => clearTimeout(t);
  }, [q]);
  const act = (r) => {
    const k = key(r);
    pick(picked.includes(k) ? picked.filter((x) => x !== k) : [...picked, k].slice(-25));
  };
  const row = (k) => {
    const [category, n] = k.split(":");
    return { k: category, id: +n };
  };
  function organise() {
    const n = name.trim();
    if (!n || ["constructor", "prototype", "__proto__"].includes(n) || Object.hasOwn(Object.prototype, n))
      return toast("Choose another folder name.");
    next({ folders: { ...s.folders, [n]: [...new Set([...(s.folders[n] || []), ...picked])] } });
    pick([]);
    folder("");
    toast("Added to " + n);
  }
  return (
    <div className="u19 explorer19">
      <div className="catalog26">
        <label>Discovered since<input type="date" value={date} onChange={e=>{since(e.target.value);L(20)}}/></label>
        <button onClick={()=>{since("");Q("");F("All");choose("All");L(20)}}>Reset filters</button>
      </div>
      {error&&<p role="alert">{error}</p>}
      {!live.profile&&!!community.pending?.length&&<details><summary>Review corrections · {community.pending.length}</summary>{community.pending.map(p=><div className="tools22" key={p.id}><b>{p.key} → {p.label}</b>{["Approve","Reject"].map(a=><button key={a} disabled={busy} onClick={()=>send("reviewLabel",{proposal:p.id,approve:a==="Approve"?"yes":"no"})}>{a}</button>)}</div>)}</details>}
      {mode==="Newest"&&<p>Most recently verified first. Finds from before date tracking appear last.</p>}
      <div className="buttons19">
        {[
          "All",
          "Newest",
          "Found",
          ...(Object.keys((live as any).recentMisses || {}).length ? ["No preview"] : []),
          "Recent",
          "Colours",
          "Annotated",
          "Selected",
        ].map((x) => (
          <button
            key={x}
            aria-pressed={mode === x}
            onClick={() => {
              choose(x);
              if (x === "No preview") F("All");
              L(20);
            }}
          >
            {x}
          </button>
        ))}
        <button disabled={!q.trim()} onClick={() => record(true)}>
          <Bookmark />
          {saved.includes(q.trim()) ? "Unsave" : "Save search"}
        </button>
      </div>
      {saved.length + recent.length > 0 && (
        <details>
          <summary>Saved searches & recent keywords</summary>
          <div className="buttons19">
            {[...new Set([...saved, ...recent])].map((word) => (
              <button
                key={word}
                onClick={() => {
                  Q(word);
                  F("All");
                  L(20);
                  choose("All");
                }}
              >
                {saved.includes(word) ? "★ " : ""}
                {word}
              </button>
            ))}
            <button
              onClick={() => {
                remember([]);
                store("recentSearch", []);
              }}
            >
              Clear history
            </button>
          </div>
        </details>
      )}
      <small>
        {filtered.length} results · {duplicates} duplicates hidden · Found uses previous positive results only
      </small>
      {picked.length > 0 && (
        <div className="tray19">
          <div className="shelf19">
            {picked.map((k) => {
              const r = row(k);
              return (
                <button key={k} onClick={() => act(r)}>
                  <img src={src(change(s.v, r.k, r.id))} alt="" />
                  {itemName(r.k, r.id)}
                  <X />
                </button>
              );
            })}
          </div>
          <div className="buttons19">
            <input
              aria-label="Folder name"
              value={name}
              maxLength={60}
              onChange={(e) => folder(e.target.value)}
              placeholder="Wardrobe folder"
            />
            <button className="hot" onClick={organise}>
              Add {picked.length}
            </button>
            <button disabled={picked.length < 2} onClick={() => edit("compare")}>
              Compare
            </button>
            <button onClick={() => pick([])}>Clear</button>
          </div>
        </div>
      )}
      <div className="grid index">
        {filtered.slice(0, limit).map((r) => (
          <div className="entry19" key={key(r)}>
            {tile(r.k, r.id)}
            <section className="status26">
              <b>{labels[key(r)]||community.labels?.[key(r)]||r.k.toUpperCase()}</b>
              <small>{unavailable(r)?"No recent preview":verified(r)?"✓ Previously verified":"Unconfirmed"}{stamp(r)?" · "+new Date(stamp(r)).toLocaleDateString():""}</small>
            </section>
            <div>
              <button
                onClick={() => {
                  selectVariant(null);
                  edit(r);
                }}
              >
                {notes[key(r)] ? "Notes" : "Details"}
              </button>
              <button
                aria-label={"Select " + r.k + " " + r.id}
                aria-pressed={picked.includes(key(r))}
                onClick={() => act(r)}
              >
                <Check />
              </button>
            </div>
          </div>
        ))}
      </div>
      {more(filtered.length)}
      {item && (
        <Sheet close={() => edit(null)} title={item === "compare" ? "Compare items" : itemName(item.k, item.id)}>
          {item === "compare" ? (
            <div className="compare19">
              {picked.map((k) => {
                const r = row(k);
                return (
                  <div key={k}>
                    <img src={src(change(s.v, r.k, r.id))} alt={itemName(r.k, r.id)} />
                    <b>{itemName(r.k, r.id)}</b>
                    <small>
                      {r.k} #{r.id}
                    </small>
                  </div>
                );
              })}
            </div>
          ) : (
            <>
              <small>
                {item.k} #{item.id} ·{" "}
                {unavailable(item)
                  ? "Recent test returned no preview"
                  : verified(item)
                    ? "Previously found"
                    : "No recorded positive result"}
              </small>
              <div className="compare19">
                <img src={src(s.v)} alt="Current" />
                <img src={src({ ...change(s.v, item.k, item.id), ...variant?.values })} alt="Preview" />
              </div>
              <div className="buttons19">
                {choicesFor(live.gender, live.version, item.k, item.id).map((x, i) => (
                  <button
                    key={i}
                    style={{ background: "#" + x.primary.toString(16).padStart(6, "0") }}
                    aria-label={"Inspect colour " + (i + 1)}
                    aria-pressed={variant === x}
                    onClick={() => selectVariant(x)}
                  />
                ))}
              </div>
              <button
                onClick={() => {
                  edit(null);
                  inspect(item.k, item.id);
                }}
              >
                Open item study
              </button>
              <form onSubmit={async e=>{
                e.preventDefault();const text=String(new FormData(e.currentTarget).get("label")||"").trim();
                const copy={...labels,[key(item)]:text};
                if(store("labels",copy)){label(copy);toast("Personal label saved")}else toast("Storage unavailable")
              }}>
                <label>Personal label<input name="label" maxLength={60} defaultValue={labels[key(item)]||""}/></label>
                <button>Save label</button>
              </form>
              {!live.controls?.linked&&!live.controls?.chat&&<form onSubmit={async e=>{
                e.preventDefault();const el=e.currentTarget;
                if(await send("suggestLabel",{item:key(item),text:new FormData(el).get("correction")})){el.reset();toast("Sent for approval")}
              }}>
                <label>Suggest a catalogue correction<input required name="correction" maxLength={60} placeholder="Correct item name"/></label>
                <button disabled={busy}>Submit for review</button>
                {community.pending?.some(p=>p.key===key(item))&&<small>Awaiting administrator review</small>}
                {error&&<small>{error}</small>}
              </form>}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const updated = { ...notes },
                    v = String(new FormData(e.currentTarget).get("text")).trim();
                  if (v) updated[key(item)] = v;
                  else delete updated[key(item)];
                  if (store("notes", updated)) {
                    set(updated);
                    edit(null);
                  } else toast("Device storage unavailable");
                }}
              >
                <label>
                  Notes on this device
                  <textarea name="text" maxLength={400} defaultValue={notes[key(item)]} />
                </label>
                <button className="hot">Save note</button>
              </form>
            </>
          )}
        </Sheet>
      )}
    </div>
  );
}
