import { Face11 } from "./experience";
import { Plus, LockKeyhole, UsersRound, Star } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { Bell, ArrowUpRight, Shirt, X, Check } from "lucide-react";
import { live, csrf, storageStyle } from "./account";
import { src, resolveLook, canon, clean } from "./model";
export function Alerts({ go, select }: any) {
  const [items, set] = useState<any[] | null>(null),
    [error, fail] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const key = "locker.alerts." + (live.profile || "main");
  const [last, read] = useState(() => {
    try {
      return Number(localStorage.getItem(key) || 0);
    } catch {
      return 0;
    }
  });
  useEffect(() => {
    let alive = true,
      timer: number;
    async function refresh() {
      if (!document.hidden)
        try {
          const response = await fetch("/studio/inbox", {
            method: "POST",
            body: new URLSearchParams({ _csrf: csrf }),
          });
          if (response.status === 401 || response.status === 403) {
            if (alive) set([]);
            window.dispatchEvent(new Event("locker-expired"));
            return;
          }
          if (!response.ok) throw Error();
          const data = await response.json();
          if (alive) {
            set(data.items);
            fail(false);
          }
        } catch {
          if (alive) fail(true);
        }
      if (alive) {
        clearTimeout(timer);
        timer = window.setTimeout(refresh, 30000);
      }
    }
    const wake = () => {
      clearTimeout(timer);
      timer = window.setTimeout(refresh, 350);
    };
    window.addEventListener("connect-alerts", wake);
    refresh();
    return () => {
      window.removeEventListener("connect-alerts", wake);
      alive = false;
      clearTimeout(timer);
    };
  }, []);
  useEffect(() => {
    if (live.controls?.linked || live.controls?.chat) return;
    let ws: WebSocket,
      timer: number,
      alive = true,
      delay = 1000;
    const ack = () =>
      fetch("/studio/friends", {
        method: "POST",
        body: new URLSearchParams({ _csrf: csrf, action: "delivered" }),
      }).catch(() => {});
    const connect = () => {
      if (!alive || (ws && ws.readyState < 2)) return;
      ws = new WebSocket("wss://" + location.host + "/studio/live");
      ws.onopen = () => {
        delay = 1000;
        ack();
        window.dispatchEvent(new Event("connect-sync"));
      };
      ws.onmessage = (e) => {
        const data = JSON.parse(e.data);
        if (data.type === "new") {
          ack();
          if (sessionStorage.getItem("connect.sound." + live.profile) === "yes")
            try {
              const ctx = new AudioContext(),
                osc = ctx.createOscillator(),
                gain = ctx.createGain();
              osc.connect(gain).connect(ctx.destination);
              gain.gain.value = 0.025;
              osc.frequency.value = 740;
              osc.start();
              osc.stop(ctx.currentTime + 0.12);
              osc.onended = () => ctx.close();
            } catch {}
        }
        if (data.type !== "typing") window.dispatchEvent(new Event("connect-alerts"));
        window.dispatchEvent(new Event("connect-sync"));
      };
      ws.onclose = () => {
        if (alive) {
          timer = window.setTimeout(connect, delay);
          delay = Math.min(30000, delay * 2);
        }
      };
    };
    connect();
    window.addEventListener("online", connect);
    return () => {
      alive = false;
      clearTimeout(timer);
      ws?.close();
      window.removeEventListener("online", connect);
    };
  }, []);
  const count = items?.filter((x) => x.at > last).length || 0;
  return (
    <>
      <button
        className="bell10"
        aria-label={"Notifications, " + count + " new"}
        onClick={() => ref.current?.showModal()}
      >
        <Bell size={20} />
        {count > 0 && <b>{count > 9 ? "9+" : count}</b>}
      </button>
      <dialog
        className="social10"
        ref={ref}
        onClick={(e) => {
          if (e.target === ref.current) ref.current?.close();
        }}
      >
        <section className="sheet">
          <div className="line">
            <h2>Notifications</h2>
            <button aria-label="Close notifications" onClick={() => ref.current?.close()}>
              <X />
            </button>
          </div>
          {count > 0 && (
            <button
              onClick={() => {
                const at = items?.[0]?.at || Date.now();
                read(at);
                try {
                  localStorage.setItem(key, String(at));
                } catch {}
              }}
            >
              Mark all seen
            </button>
          )}
          {error ? (
            <p>Couldn't refresh. Retrying shortly.</p>
          ) : !items ? (
            <div className="skeleton10" />
          ) : !items.length ? (
            <p>You’re all caught up.</p>
          ) : null}
          {items?.map((x, i) => (
            <button
              key={i}
              disabled={x.kind === "Studio"}
              className="event10"
              data-new={x.at > last}
              onClick={() => {
                ref.current?.close();
                if (x.kind === "Security") location.assign("/security");
                else if (x.kind !== "Studio") {
                  select({ id: x.thread || "", at: Date.now() });
                  go("Friends");
                }
              }}
            >
              <small>
                {x.kind} · {new Date(x.at).toLocaleString()}
              </small>
              <span>{x.text}</span>
              {x.kind !== "Studio" && <ArrowUpRight size={18} />}
            </button>
          ))}
        </section>
      </dialog>
    </>
  );
}
const clothes = (v: any) =>
  Object.fromEntries(
    Object.entries(v).filter(
      ([k, n]) =>
        /^(?:(?:top|bottom|outfit|outerwear|sock|hat|glasses|footwear|bag|watch|belt|necklace|bracelet|ring|accessory)(?:_tone(?:[1-9]|10))?|clothing_type|is_tucked)$/.test(
          k,
        ) && Number.isInteger(n),
    ),
  );
export function LookSheet({ mode, box, looks, current, thread, act, close, preview, saveLook }: any) {
  const dialog = useRef<HTMLDialogElement>(null);
  const profile = box.profile || {};
  const [theme, pickTheme] = useState(profile.theme || "Orbit");
  const [bio, write] = useState(profile.bio || "");
  const [visible, toggle] = useState(!!profile.visible),
    [fits, set] = useState<any[]>(profile.fits || []);
  const [angle, turn] = useState(0),
    [compare, show] = useState(false);
  const [selected, pick] = useState(0),
    [pending, wait] = useState(false);
  const choices = [{ name: "Current preview", v: current }, ...looks]
    .map((x) => ({ ...x, v: clothes(x.v) }))
    .filter((x) => Object.keys(x.v).length);
  const raw = mode.fit || choices[selected]?.v;
  let fit;
  try {
    if (raw) fit = clean(raw);
  } catch {}
  const index = fits.findIndex((x) => canon(x) === canon(fit || {}));
  useEffect(() => {
    const d = dialog.current!;
    d.showModal();
    return () => d.close();
  }, []);
  const submit = async (op: string, fields: any) => {
    wait(true);
    const ok = await act(op, fields);
    wait(false);
    if (ok) close();
  };
  if (mode.edit)
    return (
      <dialog
        ref={dialog}
        className="social10 pass11"
        aria-label="My profile"
        onCancel={close}
        onClick={(e) => {
          if (e.target === dialog.current) close();
        }}
      >
        <section>
          <div className="heading11">
            <div>
              <small>LOCKER / CONNECT</small>
              <h2>My profile</h2>
            </div>
            <button aria-label="Close profile" onClick={close}>
              <X />
            </button>
          </div>
          <div className={"cover11 " + theme}>
            <div>
              <small>
                {visible ? (
                  <>
                    <UsersRound size={14} /> FRIENDS
                  </>
                ) : (
                  <>
                    <LockKeyhole size={14} /> PRIVATE
                  </>
                )}
              </small>
              <b>@{box.name}</b>
              <span>
                {box.people.filter((x) => x.state === "friend").length} friends · {fits.length} featured
              </span>
            </div>
            <Face11 name={box.name} url={src(live.current)} />
          </div>
          <div className="cxThemes">
            {["Orbit", "Lagoon", "Sunset"].map((t) => (
              <button key={t} aria-pressed={theme === t} onClick={() => pickTheme(t)}>
                {t}
              </button>
            ))}
          </div>
          <label className="bio11">
            Bio <small>{bio.length}/100</small>
            <input
              maxLength={100}
              placeholder="Your style in a sentence"
              value={bio}
              onChange={(e) => write(e.target.value)}
            />
          </label>
          <label className="share11">
            <span>
              <b>Friends only</b>
              <small>Show your bio, saved count and looks to accepted friends</small>
            </span>
            <input type="checkbox" role="switch" checked={visible} onChange={(e) => toggle(e.target.checked)} />
          </label>
          <div className="rail11">
            <h3>Featured looks</h3>
            <small>{fits.length} / 3</small>
          </div>
          <div className="slots11">
            {[0, 1, 2].map((i) => {
              const saved = fits[i];
              return saved ? (
                <button
                  key={i}
                  aria-label={"Remove look " + (i + 1)}
                  onClick={() => set(fits.filter((_, j) => j !== i))}
                >
                  <Shirt size={23} />
                  <img
                    key={src(resolveLook(current, saved))}
                    onError={(e) => (e.currentTarget.hidden = true)}
                    src={src(resolveLook(current, saved))}
                    alt=""
                    referrerPolicy="no-referrer"
                  />
                  <span>0{i + 1}</span>
                  <X size={14} />
                </button>
              ) : (
                <button
                  key={i}
                  aria-label={"Feature look in slot " + (i + 1)}
                  disabled={!fit || index >= 0 || i !== fits.length}
                  onClick={() => set([...fits, fit])}
                >
                  <Plus size={20} />
                  <small>0{i + 1}</small>
                </button>
              );
            })}
          </div>
          {choices.length > 0 && (
            <div className="pick11">
              <select aria-label="Choose an outfit" value={selected} onChange={(e) => pick(+e.target.value)}>
                {choices.map((x, i) => (
                  <option key={i} value={i}>
                    {x.name}
                  </option>
                ))}
              </select>
              <button disabled={!fit || index >= 0 || fits.length >= 3} onClick={() => set([...fits, fit])}>
                <Star size={15} />
                {index >= 0 ? "Featured" : "Feature this look"}
              </button>
            </div>
          )}
          <div className="save11">
            <button
              disabled={pending}
              className="hot"
              onClick={() =>
                submit("profile", {
                  bio,
                  theme,
                  count: String(looks.length),
                  visible: visible ? "yes" : "no",
                  fits: JSON.stringify(fits),
                })
              }
            >
              <Check size={18} />
              {pending ? "Saving…" : "Save profile"}
            </button>
          </div>
        </section>
      </dialog>
    );
  return (
    <dialog
      ref={dialog}
      className="social10"
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <section className="sheet">
        <div className="line">
          <h2>{mode.fit ? "Try this look" : "Send outfit"}</h2>
          <button onClick={close} aria-label="Close">
            <X />
          </button>
        </div>
        {!mode.fit && !!choices.length && (
          <select aria-label="Choose an outfit" value={selected} onChange={(e) => pick(+e.target.value)}>
            {choices.map((x, i) => (
              <option key={i} value={i}>
                {x.name}
              </option>
            ))}
          </select>
        )}
        {fit ? (
          <>
            <div className="try10">
              {compare && <img alt="Current look" style={{ width: "46%" }} src={src(current, angle)} />}
              <img
                style={{ width: compare ? "46%" : "100%" }}
                alt="Outfit on your avatar"
                referrerPolicy="no-referrer"
                src={src(resolveLook(current, clean(fit)), angle)}
              />
            </div>
            <div className="line">
              <button onClick={() => turn((angle + 1) % 8)}>Rotate ↻</button>
              <button onClick={() => show(!compare)}>{compare ? "Solo" : "Compare"}</button>
            </div>
          </>
        ) : (
          <p>No clothing available.</p>
        )}
        <p>
          {mode.fit
            ? "Preview on your avatar. Review changes before saving."
            : "Only clothing and accessory IDs and colours are shared. Your face and account details stay private."}
        </p>
        {mode.fit ? (
          <>
            <button className="hot" disabled={!fit} onClick={() => preview(fit)}>
              Preview in Wardrobe
            </button>
            <button
              disabled={!fit}
              onClick={() => {
                close();
                saveLook(fit);
              }}
            >
              Save to Looks
            </button>
          </>
        ) : (
          <button
            className="hot"
            disabled={!fit || pending}
            onClick={() => submit("send", { thread, style: mode.style ? "yes" : "", fit: JSON.stringify(fit) })}
          >
            <Shirt /> Send to @{mode.name}
          </button>
        )}
      </section>
    </dialog>
  );
}
