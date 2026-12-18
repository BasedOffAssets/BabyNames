import {ProfileName} from "./portrait";
import {Atelier} from "./atelier-panel";
import {Portrait,Picker} from "./portrait";
import {Settings2} from "lucide-react";
import { Island } from "./island";
import { Face11 } from "./experience";
import { Plus, Star } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { Shirt, X, Check } from "lucide-react";
import { live, csrf } from "./account";
import { src, resolveLook, canon, clean } from "./model";
export function Alerts(props: any) {
  const [items, set] = useState<any[] | null>(null),
    [error, fail] = useState(false);
  const [activity, task] = useState(null);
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
      timer: number,
      pending = false,
      again = false;
    function schedule(delay: number) {
      clearTimeout(timer);
      if (alive && !document.hidden) timer = window.setTimeout(refresh, delay);
    }
    async function refresh() {
      if (!alive || document.hidden) return;
      if (pending) {
        again = true;
        return;
      }
      pending = true;
      let delay = 30000;
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 12000);
      try {
        const response = await fetch("/studio/inbox", {
          method: "POST",
          signal: controller.signal,
          redirect: "error",
          body: new URLSearchParams({ _csrf: csrf }),
        });
        if (!alive) return;
        if (response.status === 401 || response.status === 403) {
          alive = false;
          set([]);
          task(null);
          fail(true);
          window.dispatchEvent(new Event("locker-expired"));
          return;
        }
        if (!response.ok) throw Error();
        const data = await response.json();
        if (alive) {
          set(data.items);
          props.announce?.(data.items.find(n=>n.kind==="Studio")?.text||"");
          if(data.seen)read(old=>Math.max(old,data.seen));
          task(data.activity || null);
          fail(false);
        }
        if (data.activity?.running && location.hash !== "#vault") delay = 5000;
      } catch {
        if (alive) fail(true);
        delay = 10000;
      } finally {
        clearTimeout(timeout);
        pending = false;
        schedule(again ? 350 : delay);
        again = false;
      }
    }
    const wake = () => schedule(300);
    const taskUpdate = (e: Event) => task((e as CustomEvent).detail);
    window.addEventListener("island-job", taskUpdate);
    window.addEventListener("online", wake);
    window.addEventListener("hashchange", wake);
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("connect-alerts", wake);
    refresh();
    return () => {
      alive = false;
      clearTimeout(timer);
      window.removeEventListener("island-job", taskUpdate);
      window.removeEventListener("online", wake);
      window.removeEventListener("hashchange", wake);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("connect-alerts", wake);
    };
  }, []);
  useEffect(() => {
    window.dispatchEvent(new Event("connect-alerts"));
  }, [props.page]);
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
      clearTimeout(timer);
      ws = new WebSocket("wss://" + location.host + "/studio/live");
      ws.onopen = () => {
        document.documentElement.dataset.live="yes";
        delay = 1000;
        ack();
        window.dispatchEvent(new Event("connect-alerts"));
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
        if (data.type !== "typing" && data.type !== "presence") window.dispatchEvent(new Event("connect-alerts"));
        window.dispatchEvent(new Event("connect-sync"));
      };
      ws.onclose = () => {
        delete document.documentElement.dataset.live;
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
  function mark() {
    const at = Math.max(last, items?.[0]?.at || 0);
    read(at);
    fetch("/studio/inbox",{method:"POST",redirect:"error",keepalive:true,
      body:new URLSearchParams({_csrf:csrf,seen:String(at)})}).catch(()=>{});
    try {
      localStorage.setItem(key, String(at));
    } catch {}
  }
  return <Island {...props} {...{ items, error, activity, last, mark }} />;
}
export const clothes = (v: any) =>
  Object.fromEntries(
    Object.entries(v).filter(
      ([k, n]) =>
        /^(?:(?:top|bottom|outfit|outerwear|sock|hat|glasses|footwear|bag|watch|belt|necklace|bracelet|ring|accessory)(?:_tone(?:[1-9]|10))?|clothing_type|is_tucked)$/.test(
          k,
        ) && Number.isInteger(n),
    ),
  );
export function LookSheet({ offline,api,preferences,error,mode, box, looks, current, thread, act, close, preview, saveLook }: any) {
  const dialog = useRef<HTMLDialogElement>(null);
  const profile = box.profile || {};
  const friendCount=box.people.filter(x=>x.state==="friend").length;
  const [scene,setScene]=useState(profile.scene||"Vice"),[frame,setFrame]=useState(mode.previewFrame||profile.frame||"Bare");
  const [panel,changePanel]=useState("Style");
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
        className="social10 pass11 studio27"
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
          <Portrait {...{scene,frame}} name={<ProfileName as="span" owner={live.isAdmin}>@{box.name}</ProfileName>}
           presence={offline?"offline":box.settings.presence||"invisible"} status={box.settings.status}
           detail={friendCount+(friendCount===1?" friend · ":" friends · ")+fits.length+" featured"}
           label={visible?"Friends only":"Private"} badge={profile.badge}>
             <Face11 name={box.name} url={src(live.current)}/>
          </Portrait>
          <details><summary>Preview as a friend</summary>
            {visible?<Portrait scene={scene} frame={frame} name={<ProfileName owner={live.isAdmin}>@{box.name}</ProfileName>}
              detail={fits.length+" featured"} presence={offline||box.settings.presence==="invisible"?"offline":box.settings.presence||"offline"} status={box.settings.status}>
              <Face11 name={box.name} url={src(live.current)}/>
            </Portrait>:<p>Your featured profile is private.</p>}
          </details>
          <div className="segments27 tabs30">
            {["Style","Atelier","About","Outfits"].map(tab=><button key={tab} aria-pressed={panel===tab} onClick={()=>changePanel(tab)}>{tab}</button>)}
            <button onClick={preferences}><Settings2 size={15}/> Preferences</button>
          </div>
          {panel==="Atelier"&&<Atelier {...{api,scene,frame,setScene,setFrame}} owner={live.isAdmin}><Face11 name={box.name} url={src(live.current)}/></Atelier>}
          {panel==="Style"&&<Picker owner={live.isAdmin} {...{scene,frame,setScene,setFrame}}><Face11 name={box.name} url={src(live.current)}/></Picker>}
          {panel==="About"&&<>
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
          </>}
          {panel==="Outfits"&&<>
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
          </>}
          {error&&<p role="status">{error}</p>}
          <div className="save11">
            <button
              disabled={pending}
              className="hot"
              onClick={() =>
                submit("profile", {
                  scene,frame,bio,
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
