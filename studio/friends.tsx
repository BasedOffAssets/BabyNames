import {ProfileName} from "./portrait";
import {updateAppearance,useAppearance} from "./account";
import {Face11} from "./experience";
import {Portrait,Preferences,Frame,presenceLabels} from "./portrait";
import {Feed} from "./community";
import { FeaturedCards,LookSheet,clothes } from "./social";
import { useEffect, useRef, useState } from "react";
import { Shirt, ArrowLeft, ArrowUpRight, Send, UserPlus, Users, X, MoreHorizontal } from "lucide-react";
import { csrf, live } from "./account";
const clock = (t: number) => new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
async function api(action: string, fields: Record<string, string> = {}) {
  if (fields.upload) {
    return new Promise<any>((resolve, reject) => {
      const req = new XMLHttpRequest();
      req.open("POST", "/studio/friends");
      req.timeout = 45000;
      req.upload.onprogress = (e) => {
        if (e.lengthComputable)
          window.dispatchEvent(new CustomEvent("cx-upload", { detail: Math.floor((e.loaded / e.total) * 100) }));
      };
      req.onload = () => {
        let data;
        try {
          data = JSON.parse(req.responseText);
        } catch {}
        if (req.status === 200 && data?.ok) return resolve(data);
        reject(Object.assign(Error(data?.error || "Upload failed."), { status: req.status }));
      };
      req.onerror = req.ontimeout = () => reject(Error("Upload failed. Check your connection."));
      req.send(new URLSearchParams({ _csrf: csrf, action, ...fields }));
    });
  }
  const response = await fetch("/studio/friends", {
    method: "POST",
    cache: "no-store",
    redirect: "error",
    body: new URLSearchParams({ _csrf: csrf, action, ...fields }),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    if (response.status === 401) window.dispatchEvent(new Event("locker-expired"));
    throw Object.assign(Error(data?.error || "Session changed. Reload Locker."), { status: response.status });
  }
  return data;
}
function Badge({ name, thread }: { name: string; thread: string }) {
  const version = Math.floor(Date.now() / 120000);
  const [failed, fail] = useState(-1);
  return (
    <span aria-hidden className={"friendBadge hue" + (name.charCodeAt(0) % 4)}>
      {name.slice(0, 2).toUpperCase()}
      {failed !== version && (
        <img
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          src={"/studio/friend-portrait/" + thread + "?v=" + version}
          onError={() => fail(version)}
        />
      )}
    </span>
  );
}
import {
  Search,
  Plus,
  Mic,
  ChevronRight,
  Bookmark,
  Pin,
  MessagesSquare,
  UsersRound,
  Activity,
  Settings2,
  ArrowDown,
  Image as ImageIcon,
  Clock,
  BarChart3, AtSign, BellOff, Bell, History, UserMinus, Ban, CalendarClock, Library,
} from "lucide-react";
import { src, resolveLook } from "./model";
const tabs = ["Chats", "Friends", "Groups", "Activity"],
  icons = [MessagesSquare, Users, UsersRound, Activity];
const reactions = ["❤️", "🔥", "😂", "👍", "👎", "👀", "💎"];
const rand = () => crypto.randomUUID();
const local = (key: string, value?: string) => {
  try {
    if (value !== undefined) sessionStorage.setItem(key, value);
    return sessionStorage.getItem(key) || "";
  } catch {
    return "";
  }
};
const fmt = (text: string) =>
  text.split(/(`{3}[\s\S]*?`{3}|\*\*[^*]+\*\*|\|\|[^|]+\|\||@[\w]+)/g).map((x, i) =>
    i % 2 === 0 ? (
      x
    ) : x.startsWith("@") ? (
      <strong key={i}>{x}</strong>
    ) : x.startsWith("*") ? (
      <b key={i}>{x.slice(2, -2)}</b>
    ) : x.startsWith("|") ? (
      <button key={i} className="spoiler" onClick={(e) => e.currentTarget.classList.toggle("shown")}>
        {x.slice(2, -2)}
      </button>
    ) : (
      <code key={i}>{x.slice(3, -3)}</code>
    ),
  );
function Modal({ title, close, children }: any) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="cxDialog"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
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
async function encode(file: Blob) {
  let blob = file;
  if (file.type.startsWith("image/") && file.type !== "image/gif") {
    const bitmap = await createImageBitmap(file),
      canvas = document.createElement("canvas"),
      scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    blob = await new Promise<any>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(Error("Cannot compress image"))), "image/jpeg", 0.78),
    );
  }
  if (blob.size > 950000) throw Error("Choose a smaller GIF, photo or recording (950 KB after compression).");
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
function Recorder({ upload }: any) {
  const [state, set] = useState(""),
    rec = useRef<MediaRecorder>(),
    alive = useRef(true);
  const [clip, save] = useState<any>(),
    [wave, bars] = useState<number[]>([]);
  useEffect(
    () => () => {
      alive.current = false;
      rec.current?.stream.getTracks().forEach((t) => t.stop());
    },
    [],
  );
  useEffect(
    () => () => {
      if (clip) URL.revokeObjectURL(clip.url);
    },
    [clip],
  );
  async function record() {
    try {
      set("Opening microphone…");
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      try {
        const r = (rec.current = new MediaRecorder(stream, { audioBitsPerSecond: 64000 })),
          chunks: Blob[] = [];
        r.ondataavailable = (e) => chunks.push(e.data);
        r.onstop = async () => {
          stream.getTracks().forEach((t) => t.stop());
          if (!alive.current) return;
          const blob = new Blob(chunks, { type: r.mimeType });
          save({ blob, url: URL.createObjectURL(blob) });
          set("");
          try {
            const ctx = new AudioContext(),
              data = (await ctx.decodeAudioData(await blob.arrayBuffer())).getChannelData(0);
            bars(
              Array.from({ length: 50 }, (_, i) =>
                data
                  .subarray((i * data.length) / 50, ((i + 1) * data.length) / 50)
                  .reduce((v, x) => Math.max(v, Math.abs(x)), 0),
              ),
            );
            ctx.close();
          } catch {}
        };
        r.start();
        set("Recording");
        setTimeout(() => {
          if (r.state === "recording") r.stop();
        }, 45000);
      } catch (e) {
        stream.getTracks().forEach((t) => t.stop());
        throw e;
      }
    } catch {
      set("Microphone unavailable. Check device permissions.");
    }
  }
  return (
    <>
      {clip ? (
        <>
          <div className="cxWave">
            {wave.map((n, i) => (
              <i key={i} style={{ height: Math.min(40, 3 + n * 65) }} />
            ))}
          </div>
          <audio controls src={clip.url} />
          <button className="gold" onClick={() => upload([clip.blob])}>
            Send recording
          </button>
        </>
      ) : (
        <>
          <p>{state || "Record up to 45 seconds and listen before sending."}</p>
          <button onClick={() => (state === "Recording" ? rec.current?.stop() : record())}>
            <Mic />
            {state === "Recording" ? "Stop recording" : "Record"}
          </button>
        </>
      )}
    </>
  );
}
export default function Friends(props: any) {
  if (live.controls?.linked || live.controls?.chat)
    return (
      <section className="panel">
        <h2>Connect</h2>
        <p>
          {live.controls.linked ? "Switch to your registered profile to open Connect." : "Messaging is paused."}
        </p>
      </section>
    );
  return <Inbox {...props} />;
}
function Inbox({ current, looks, preview, target, saveLook }: any) {
  const style=useAppearance();
  const [feedOpen,setFeed]=useState(false);
  const [box, set] = useState<any>(),
    [thread, pick] = useState(""),
    [tab, change] = useState(0),
    [search, find] = useState(""),
    [query, filterText] = useState(""),
    [filter, view] = useState(""),
    [topic, channel] = useState("");
  const [draft, write] = useState(""),
    [notice, say] = useState(""),
    [sheet, modal] = useState<any>(),
    [look, present] = useState<any>(),
    [reply, quote] = useState<any>(),
    [edit, alter] = useState<any>(),
    [busy, wait] = useState(false),
    [jump, showJump] = useState(false);
  const [older, extend] = useState<any[]>([]),
    [more, next] = useState(false),
    [many, choose] = useState<string[]>([]),
    [progress, bar] = useState(""),
    [failed, queue] = useState<any>(),
    [offline, lost] = useState(!navigator.onLine);
  const feed = useRef<HTMLDivElement>(null),
    pane = useRef<HTMLElement>(null),
    input = useRef<HTMLTextAreaElement>(null),
    seq = useRef(0),
    follow = useRef(true),
    typing = useRef(0),
    hold = useRef<number>(),
    lastTap = useRef(""),
    lock = useRef(false);
  const people = box?.people || [],
    friends = people.filter((p) => p.state === "friend"),
    chats = people.filter((p) => ["friend", "group"].includes(p.state)),
    active = chats.find((p) => p.thread === thread),
    group = active?.state === "group";
  const msgs = [...older.filter((x) => !box?.messages?.some((y) => y.id === x.id)), ...(box?.messages || [])];
  const key = (id = thread) => "cx." + live.profile + "." + id;
  const close = () => modal(null);
  function reset() {
    quote(null);
    alter(null);
    choose([]);
    view("");
    filterText("");
    channel("");
    extend([]);
    next(false);
    close();
    present(null);
    say("");
    follow.current = true;
    showJump(false);
  }
  function open(id: string) {
    seq.current++;
    currentChat.current = id;
    pick(id);
    reset();
    write(local(key(id)));
    try {
      queue(JSON.parse(local(key(id) + ".retry") || "null"));
    } catch {
      queue(null);
    }
    set(
      (x: any) =>
        x && {
          ...x,
          messages: [],
          friend: null,showcase:null,
          typing: [],
          members: [],
          scheduled: [],
          topics: [],
          invite: null,
          mod: false,
          owner: false,
          mutual: [],
        },
    );
  }
  useEffect(() => {
    const value = target?.id ?? new URLSearchParams(location.search).get("connect");
    setFeed(target?.panel==="Feed");
    if(target?.panel==="Feed")open("");
    else if (value){open(value);if(target?.query)filterText(target.query)}
    if(target?.panel==="My profile")present({edit:true,previewFrame:target.previewFrame});
    else if(["Preferences","Add a friend"].includes(target?.panel))modal({title:target.panel});
  }, [target]);
  useEffect(() => {
    const vv = window.visualViewport;
    const size = () => {
      if (vv && vv.scale === 1 && pane.current) {
        pane.current.style.setProperty("--vh", vv.height + "px");
        pane.current.style.setProperty("--vy", vv.offsetTop + "px");
      }
    };
    size();
    vv?.addEventListener("resize", size);
    vv?.addEventListener("scroll", size);
    return () => {
      vv?.removeEventListener("resize", size);
      vv?.removeEventListener("scroll", size);
    };
  }, []);
  function problem(e: any) {
    if ([401, 403].includes(e.status)) {
      set(null);
      open("");
    }
    say(e.message || "Connection lost. Try again.");
  }
  const destination=useRef("");
  useEffect(()=>{destination.current=target?.message||""},[target])
  const currentChat = useRef(thread);
  currentChat.current = thread;
  const fields = { thread, query, filter, topic };
  async function refresh() {
    const token = ++seq.current;
    try {
      const result = await api("list", fields);
      if (token !== seq.current) return;
      lost(false);
      if (thread && !result.messages){open("");say("Conversation unavailable. Check your contacts.")}
      else if(thread&&thread===target?.id&&destination.current){
        const id=destination.current
        destination.current=""
        if(!result.messages.some(m=>m.id===id))say("Message unavailable or outside recent history. Showing the conversation.")
        else requestAnimationFrame(()=>requestAnimationFrame(()=>{
          if(currentChat.current!==thread)return
          const el=feed.current?.querySelector('[data-message="'+CSS.escape(id)+'"]')
          if(el){follow.current=false;el.scrollIntoView({block:"center"});el.classList.add("destination4")}
        }))
      }
      updateAppearance(result.profile);
      set(result);
      if (!older.length) next(result.more);
      local("connect.sound." + live.profile, result.settings.sound ? "yes" : "no");
    } catch (e) {
      if (token === seq.current) {
        lost(true);
        problem(e);
      }
    }
  }
  useEffect(() => {
    let timer: number;
    const wake = () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (!document.hidden) refresh();
      }, 130);
    };
    const off = () => lost(true);
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("connect-sync", wake);
    window.addEventListener("online", wake);
    window.addEventListener("offline", off);
    let last=Date.now();
    const poll = setInterval(()=>{
      if(!document.documentElement.dataset.live||Date.now()-last>=60000){last=Date.now();wake()}
    }, thread ? 8500 : 18000);
    wake();
    return () => {
      seq.current++;
      clearTimeout(timer);
      clearInterval(poll);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("connect-sync", wake);
      window.removeEventListener("online", wake);
      window.removeEventListener("offline", off);
    };
  }, [thread, topic, filter, query, older.length]);
  useEffect(() => {
    if (feed.current && follow.current) feed.current.scrollTop = feed.current.scrollHeight;
  }, [msgs.at(-1)?.id, thread, box?.typing?.length]);
  async function load() {
    const el = feed.current!,
      token = seq.current;
    try {
      const result = await api("list", { ...fields, before: msgs[0].id });
      if (token !== seq.current || !result.messages) return;
      const h = el.scrollHeight;
      follow.current = false;
      extend([...result.messages, ...older]);
      next(result.more);
      requestAnimationFrame(() => (el.scrollTop += el.scrollHeight - h));
    } catch (e) {
      problem(e);
    }
  }
  function compose(value: string) {
    if (failed) {
      queue(null);
      local(key() + ".retry", "");
    }
    write(value);
    if (!edit) local(key(), value);
  }
  async function act(op: string, args: any = {}) {
    if (lock.current || currentChat.current !== thread) return false;
    lock.current = true;
    wait(true);
    say("");
    const body = { thread, topic, ...args };
    if (op === "send") body.key ||= rand();
    try {
      const result = await api(op, body);
      if(op==="profile")updateAppearance(args);
      if (currentChat.current !== thread) return false;
      if (op === "send" || op === "edit") {
        if (body.text && !body.sticker) {
          if (op === "edit") write(local(key()));
          else {
            local(key(), "");
            write("");
            local(key() + ".retry", "");
            queue(null);
          }
          alter(null);
          quote(null);
          if (input.current) input.current.style.height = "auto";
        }
        follow.current = true;
        view("");
        filterText("");
      }
      if (op === "request")
        say(result.sent ? "Request sent." : "No new request. Check their handle and request settings.");
      if (op === "report") say("Reported for review.");
      if (op === "accept" || result.thread) {
        change(0);
        open(result.thread || args.thread);
      }
      if (["remove", "block", "leave"].includes(op) && thread === args.thread) open("");
      if (args.message && older.some((m) => m.id === args.message)) extend([]);
      if (!["role", "kick", "invite", "topic", "mute","push"].includes(op)) close();
      if (currentChat.current === thread) await refresh();
      window.dispatchEvent(new Event("connect-alerts"));
      return true;
    } catch (e: any) {
      if (currentChat.current !== thread) return false;
      if (op === "send" && body.text && !body.sticker && !e.status) {
        local(key() + ".retry", JSON.stringify(body));
        queue(body);
      }
      problem(e);
      return false;
    } finally {
      wait(false);
      lock.current = false;
    }
  }
  useEffect(() => {
    if (failed && !offline && !busy && failed.thread === thread && draft === failed.text) act("send", failed);
  }, [offline, thread]);
  function send(e: any) {
    e.preventDefault();
    if (!draft.trim() || busy) return;
    act(
      edit ? "edit" : "send",
      edit
        ? { message: edit.id, text: draft }
        : failed?.text === draft
          ? failed
          : { text: draft, reply: reply?.id || "" },
    );
  }
  useEffect(()=>{
    const report=(label:string)=>window.dispatchEvent(new CustomEvent("locker-activity",{detail:{key:"upload",label}}));
    report(progress);
    return ()=>{report("")}
  },[progress]);
  async function upload(files: Blob[]) {
    close();
    const percent = (e: any) => bar("Uploading · " + e.detail + "%");
    window.addEventListener("cx-upload", percent);
    try {
      let i = 0;
      for (const f of files.slice(0, 5)) {
        bar("Preparing " + ++i + " / " + Math.min(files.length, 5));
        const upload = await encode(f);
        bar("Sending " + i + " / " + Math.min(files.length, 5));
        if (!(await act("send", { upload }))) break;
      }
    } catch (e) {
      problem(e);
    } finally {
      window.removeEventListener("cx-upload", percent);
      bar("");
    }
  }
  async function push() {
    try {
      if (box.push) {
        await act("push");
        return;
      }
      if (!("PushManager" in window) || (await Notification.requestPermission()) !== "granted")
        throw Error("Enable notifications for Locker. On iPhone, open it from your Home Screen.");
      const { key } = await api("pushKey"),
        reg = await navigator.serviceWorker.register("/connect-worker.js", { scope: "/connect-push/" });
      if (!reg.active)
        await new Promise<void>((resolve, reject) => {
          const worker = reg.installing || reg.waiting;
          worker?.addEventListener("statechange", () => {
            if (worker.state === "activated") resolve();
          });
          setTimeout(() => (reg.active ? resolve() : reject(Error("Push registration timed out."))), 7000);
        });
      const sub =
        (await reg.pushManager.getSubscription()) ||
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }));
      await act("push", { sub: JSON.stringify(sub) });
    } catch (e) {
      problem(e);
    }
  }
  const [folder,folderPick]=useState("All");
  const list = people.filter(
    (p) =>
      (tab === 0
        ? chats.includes(p)&&(folder==="All"|| (folder==="Unread"?p.unread:folder==="Groups"?p.state==="group":!!local(key(p.thread))))
        : tab === 1
          ? p.state !== "group"
          : tab === 2
            ? p.state === "group"
            : p.unread || p.state === "incoming") &&
      p.name.toLowerCase().includes(search.toLowerCase().replace(/^@/, "")),
  );
  const badge = (p) =>
    p.icon ? <span className="groupIcon">{p.icon}</span> : <Badge name={p.name} thread={p.thread} />;
  const heading = (p) => (p.icon ? "" : "@") + p.name + (p.admin ? " ✓" : "");
  const title = sheet?.title,
    m = sheet?.m;
  const action = (op: string, extra = {}) => act(op, { message: m.id, ...extra });
  const form = (fn: any) => (e: any) => {
    e.preventDefault();
    fn(Object.fromEntries(new FormData(e.currentTarget)));
  };
  const filters = { pins: "Pins", saved: "Saved", media: "Media", mentions: "Mentions" };
  const notify = notice && (
    <button className="cxNote" role="status" onClick={() => say("")}>
      {notice} <X />
    </button>
  );
  const detailIcons = {pins:Pin,saved:Bookmark,media:ImageIcon,mentions:AtSign};
  const details = active && (
    <div className="details33">
      <Portrait scene={box.friend?(box.friend.scene||"Vice"):"Metro"} frame={box.friend?(box.friend.frame||"Bare"):"Bare"} name={<ProfileName as="span" owner={active.admin}>{heading(active)}</ProfileName>}
        presence={group?undefined:offline?"offline":active.presence||"offline"} status={active.status}
        detail={group?box.members?.length+" members":"Friends since "+new Date(box.since).toLocaleDateString()}>
        {badge(active)}
      </Portrait>
      {!group && (
        <>
          <button className="follow33" onClick={()=>act("follow",{on:box.following?"no":"yes"})}><Library/>{box.following?"Unfollow collection":"Follow collection"}</button>
          {!live.profile&&<label>Administrator badge<select value={box.issuedBadge||""} onChange={e=>act("badge",{text:e.target.value})}><option value="">None</option>{["Creator","Curator","Founding member","Stylist"].map(b=><option key={b}>{b}</option>)}</select></label>}
          {box.friend && (
            <>
              {box.friend.badge&&<strong>✦ {box.friend.badge}</strong>}

              <p>{box.friend.bio}</p>
              <small>
                {box.friend.count || 0} saved at last update · {box.friend.fits.length} featured
              </small>
            </>
          )}
          {box.showcase&&<><b>{box.showcase.title}</b><div className="cxFits">{box.showcase.fits.map((fit,i)=><button key={i} onClick={()=>{close();present({fit})}}><img src={src(resolveLook(current,fit))} alt={"Shared outfit "+(i+1)}/></button>)}</div></>}
          {box.mutual?.length > 0 && <small>Mutual friends · {box.mutual.join(", ")}</small>}
          {document.documentElement.classList.contains("four")?
            <FeaturedCards key={thread} fits={box.friend?.fits} current={current} open={fit=>{close();present({fit})}}/>:
          <div className="cxFits">
            {box.friend?.fits.map((fit, i) => (
              <button
                key={i}
                onClick={() => {
                  close();
                  present({ fit });
                }}
              >
                <img src={src(resolveLook(current, fit))} alt={"Featured look " + (i + 1)} />
              </button>
            ))}
          </div>}
        </>
      )}
      <div className="links33">
        {Object.entries(filters).map(([k, label]) => {
          const Glyph=detailIcons[k];
          return (
          <button
            key={k}
            onClick={() => {
              view(k);
              extend([]);
              filterText("");
              channel("");
              close();
            }}
          >
            <Glyph/>{label}<ChevronRight/>
          </button>
        )})}
      </div>
      <div className="links33">
        <button onClick={() => act("mute")}>{active.muted?<Bell/>:<BellOff/>}{active.muted ? "Unmute" : "Mute"}</button>
      {group && (
        <button onClick={() => modal({ title: "Manage group" })}>
          Members & invitations <ChevronRight />
        </button>
      )}
      <button onClick={() => modal({ title: "Scheduled" })}><CalendarClock/>Scheduled <span>{box.scheduled?.length || 0}</span></button>
      <button onClick={() => modal({ title: "History" })}><History/>History <span>{box.days} days</span></button>
      </div>
      <div className="danger33">
      {group ? (
        <button onClick={() => modal({ title: "Leave group", op: "leave" })}>Leave group</button>
      ) : (
        <>
          {msgs.some(x=>!x.mine)&&<button onClick={()=>modal({title:"Report message",op:"report",m:[...msgs].reverse().find(x=>!x.mine)})}>Report latest received message</button>}
          {["remove", "block"].map((op) => (
            <button
              key={op}
              onClick={() => modal({ title: op === "block" ? "Block member" : "Remove friend", op })}
            >
              {op==="block"?<Ban/>:<UserMinus/>}{op === "block" ? "Block" : "Remove"}
            </button>
          ))}
        </>
      )}
      </div>
    </div>
  );
  const menu = (m: any) => modal({ title: "Message", m });
  const respond = (m) => {
    quote(m);
    close();
    input.current?.focus();
  };
  const toggle = (m) => choose(many.includes(m.id) ? many.filter((x) => x !== m.id) : [...many, m.id]);
  const selected = msgs.filter((x) => many.includes(x.id));
  const newGroup = (
    <form onSubmit={form((v) => act("create", v))}>
      <label>
        Group name
        <input required maxLength={36} name="name" placeholder="Weekend crew" />
      </label>
      <select name="icon" aria-label="Group icon">
        {["⭐", "🎧", "🔥", "💎", "👟", "🐊"].map((i) => (
          <option key={i}>{i}</option>
        ))}
      </select>
      <button className="gold">Create group</button>
    </form>
  );
  const goTab = (i) => {
    change(i);
    find("");
    open("");
  };
  if(feedOpen&&box)return <Feed {...{Badge,box,looks,current,preview,clothes}} back={()=>setFeed(false)}/>;
  return (
    <section className={"cx" + (active ? " active" : "")} ref={pane} aria-label="Connect">
      <header className="hero34">
        
        <div>
          <small>Messages & community</small>
          <h1>
            Connect
          </h1>
        </div>
        <button className="gold" onClick={()=>{open("");setFeed(true)}}>Feed</button>
        <button onClick={() => present({ edit: true })}>My profile</button>
        <button aria-label="Chat preferences" onClick={() => modal({ title: "Preferences" })}>
          <Settings2 />
        </button>
      </header>
      {!box && !notice && <p>Opening Connect…</p>}
      {!sheet && notify}
      {box && (
        <div className="cxLayout">
          <aside>
            <nav>
              {tabs.map((t, i) => {
                const Icon = icons[i];
                return (
                  <button key={t} aria-pressed={i === tab} onClick={() => goTab(i)}>
                    <Icon />
                    {t}
                    {i === 3 && people.some((x) => x.unread || x.state === "incoming") && <i />}
                  </button>
                );
              })}
            </nav>
            <div className="cxSearch">
              <Search />
              <input
                placeholder={"Search " + tabs[tab].toLowerCase()}
                value={search}
                onChange={(e) => find(e.target.value)}
              />
              <button
                aria-label={tab === 2 ? "Manage groups" : "Add a friend"}
                className="gold"
                onClick={() => modal({ title: tab === 2 ? "Groups" : "Add a friend" })}
              >
                <Plus />
              </button>
            </div>
            {tab === 1 && (
              <button onClick={() => modal({ title: "Add a friend" })}>
                <UserPlus />
                Requests {box.open ? "on" : "off"} · Add friend
              </button>
            )}
            {tab===0&&<div className="tools22">{["All","Unread","Groups","Drafts"].map(n=><button key={n} aria-pressed={folder===n} onClick={()=>folderPick(n)}>{n}</button>)}</div>}
            {tab === 2 && (
              <button onClick={() => modal({ title: "Groups" })}>
                <UsersRound />
                Create or join a group
              </button>
            )}
            {offline && <p>Offline · Reconnecting…</p>}
            {!list.length && (
              <div className="cxBlank">
                <MessagesSquare />
                <h3>
                  {search
                    ? "No matches"
                    : tab === 3
                      ? "All caught up"
                      : tab === 2
                        ? "Start a group"
                        : "Find your people"}
                </h3>
                <p>
                  {search
                    ? "Try a different handle."
                    : tab === 3
                      ? "Requests and unread chats appear here."
                      : tab === 2
                        ? "Invite friends to a private group."
                        : "Add a friend by their exact Locker username."}
                </p>
                {tab !== 3 && !search && (
                  <button className="gold" onClick={() => modal({ title: tab === 2 ? "Groups" : "Add a friend" })}>
                    {tab === 2 ? "Open groups" : "Add a friend"}
                  </button>
                )}
              </div>
            )}
            {list.map((p) =>
              chats.includes(p) ? (
                <button
                  className="cxPerson"
                  aria-current={thread === p.thread}
                  key={p.thread}
                  onClick={() => open(p.thread)}
                >
                  {p.appearance?<Frame compact frame={p.appearance.frame}>{badge(p)}</Frame>:badge(p)}
                  <span>
                    <ProfileName as="b" owner={p.admin}>{heading(p)}</ProfileName>
                    <small>{p.preview || p.status || "Say hello"}</small>
                  </span>
                  <span>
                    <small>
                      {new Date(p.at).toDateString() === new Date().toDateString()
                        ? clock(p.at)
                        : new Date(p.at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                    </small>
                    {p.unread > 0 ? <em>{p.unread}</em> : p.presence ? <i className={p.presence} title={presenceLabels[p.presence]} /> : null}
                  </span>
                </button>
              ) : (
                <div key={p.thread} className="cxReq">
                  <b>@{p.name}</b>
                  {p.state === "incoming" && (
                    <button className="gold" onClick={() => act("accept", { thread: p.thread })}>
                      Accept
                    </button>
                  )}
                  <button onClick={() => act("remove", { thread: p.thread })}>
                    {p.state === "incoming" ? "Decline" : "Cancel"}
                  </button>
                  {p.state === "incoming" && (
                    <button onClick={() => confirm("Block @"+p.name+"? This clears both sides of the chat and you leave every shared group.")&&act("block", { thread: p.thread })}>Block</button>
                  )}
                </div>
              ),
            )}
          </aside>
          {!active ? (
            <div className="cxWelcome">
              <Frame frame={style.frame}><Face11 name={live.profileName||"L"} url={src(live.current)}/></Frame>
              <small>CONNECT / {friends.length} FRIENDS</small>
              <h2>
                Share a look<span>.</span>
              </h2>
              <p>Send a fit, vote on your favourites or try a friend’s look in your wardrobe.</p>
              <button
                className="gold"
                onClick={() => (friends.length ? open(friends[0].thread) : modal({ title: "Add a friend" }))}
              >
                {friends.length ? "Open latest chat" : "Add a friend"} <ArrowUpRight />
              </button>
            </div>
          ) : (
            <article
              onTouchStart={(e) => {
                if (e.touches.length !== 1 || e.touches[0].clientX > 36) return;
                const el = e.currentTarget,
                  y = e.touches[0].clientY;
                el.ontouchend = (ev) => {
                  el.ontouchend = null;
                  if (ev.changedTouches[0].clientX > 130 && Math.abs(ev.changedTouches[0].clientY - y) < 45)
                    open("");
                };
              }}
            >
              <header>
                <button aria-label="Back to chats" onClick={() => open("")}>
                  <ArrowLeft />
                </button>
                <button className="cxIdentity" onClick={() => modal({ title: "Chat details" })}>
                  <Frame frame={active.appearance?.frame||"Bare"} compact>{badge(active)}</Frame>
                  <span>
                    <ProfileName as="b" owner={active.admin}>{heading(active)}</ProfileName>
                    <small>
                      {box.typing?.length
                        ? box.typing.join(", ") + " typing…"
                        : group
                          ? box.members?.length + " members"
                          : presenceLabels[offline?"offline":active.presence||"offline"]}
                    </small>
                  </span>
                </button>
                <button aria-label="Search chat" onClick={() => modal({ title: "Search chat" })}>
                  <Search />
                </button>
                <button aria-label="Chat options" onClick={() => modal({ title: "Chat details" })}>
                  <MoreHorizontal />
                </button>
              </header>
              {group && (
                <div className="cxTopics">
                  {["", ...(box.topics || [])].map((t) => (
                    <button
                      key={t}
                      aria-pressed={topic === t}
                      onClick={() => {
                        channel(t);
                        extend([]);
                      }}
                    >
                      {t ? "# " + t : "All"}
                    </button>
                  ))}
                </div>
              )}
              {(filter || query) && (
                <button
                  className="cxStrip"
                  onClick={() => {
                    view("");
                    filterText("");
                    extend([]);
                  }}
                >
                  {filters[filter] || query} <X />
                </button>
              )}
              {filter === "media" && (
                <div className="cxGallery">
                  {msgs
                    .filter((m) => m.mime?.startsWith("image"))
                    .map((m) => (
                      <button key={m.id} onClick={() => modal({ title: "Photo", m })}>
                        <img loading="lazy" src={"/studio/media/" + m.media} alt="Open shared photo" />
                      </button>
                    ))}
                </div>
              )}
              <div
                className="cxFeed"
                ref={feed}
                onScroll={(e) => {
                  const el = e.currentTarget;
                  follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 95;
                  showJump(!follow.current);
                }}
              >
                {more ? (
                  <button onClick={load}>Load earlier messages</button>
                ) : (
                  <small>
                    {filter || query
                      ? "Results · " + msgs.length
                      : "Keep passwords, codes and account links private."}
                  </small>
                )}
                {!msgs.length && (
                  <div className="cxBlank">
                    {active.appearance?<Frame frame={active.appearance.frame}>{badge(active)}</Frame>:badge(active)}
                    <h3>{filter || query ? "Nothing here yet" : heading(active)}</h3>
                    <p>
                      {filter || query ? "Try another filter." : "Start with a sticker or share your current fit."}
                    </p>
                  </div>
                )}
                {msgs.map((msg, i) => {
                  const path = "/studio/media/" + msg.media;
                  return (
                    <div
                      className={
                        "cxLine " + (msg.mine ? "mine24" : "theirs24") + (many.includes(msg.id) ? " chosen" : "")
                      }
                      key={msg.id} data-message={msg.id}
                    >
                      {(!i || new Date(msg.at).toDateString() !== new Date(msgs[i - 1].at).toDateString()) && (
                        <time>
                          {new Date(msg.at).toLocaleDateString(undefined, {
                            weekday: "short",
                            day: "numeric",
                            month: "short",
                          })}
                        </time>
                      )}
                      <div
                        className={"cxBubble" + (msg.sticker ? " sticker" : "")}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          menu(msg);
                        }}
                        onTouchStart={(e) => {
                          if (e.touches.length !== 1 || e.target.closest("button,audio")) return;
                          const el = e.currentTarget,
                            { clientX: x, clientY: y } = e.touches[0];
                          clearTimeout(hold.current);
                          hold.current = window.setTimeout(() => menu(msg), 550);
                          el.ontouchmove = (ev) => {
                            if (Math.abs(ev.touches[0].clientY - y) > 9 || Math.abs(ev.touches[0].clientX - x) > 9)
                              clearTimeout(hold.current);
                          };
                          el.ontouchend = (ev) => {
                            clearTimeout(hold.current);
                            el.ontouchend = null;
                            if (
                              x > 36 &&
                              ev.changedTouches[0].clientX - x > 75 &&
                              Math.abs(ev.changedTouches[0].clientY - y) < 32
                            )
                              respond(msg);
                          };
                        }}
                        onTouchCancel={() => clearTimeout(hold.current)}
                        onClick={(e) => {
                          if (e.target.closest("button,audio")) return;
                          if (many.length) return toggle(msg);
                          if (lastTap.current === msg.id) {
                            lastTap.current = "";
                            act("react", { message: msg.id, icon: "❤️" });
                          } else {
                            lastTap.current = msg.id;
                            setTimeout(() => (lastTap.current = ""), 340);
                          }
                        }}
                      >
                        {group && (
                          <small>
                            <ProfileName as="b" owner={msg.ownerName}>@{msg.author}</ProfileName> · #{msg.topic}
                          </small>
                        )}
                        {msg.forward && <small>Forwarded</small>}
                        {msg.reply && <blockquote>{msg.quoted || "Original unavailable"}</blockquote>}
                        {msg.media ? (
                          msg.mime.startsWith("audio") ? (
                            <audio controls preload="none" src={path} />
                          ) : (
                            <button className="cxPhoto" onClick={() => modal({ title: "Photo", m: msg })}>
                              <img src={path} alt="Shared photo" loading="lazy" />
                            </button>
                          )
                        ) : (
                          <p dir="auto">{fmt(msg.text)}</p>
                        )}
                        {msg.fit && (
                          <>
                            <button className="cxOutfit" onClick={() => present({ fit: msg.fit, message:msg.id })}>
                              <img loading="lazy" src={src(resolveLook(current, msg.fit))} alt="Outfit preview" />
                              <b>Try outfit ↗</b>
                            </button>
                            <div className="cxRating">
                              {["🔥", "💎", "👀"].map((icon) => (
                                <button key={icon} onClick={() => act("react", { message: msg.id, icon })}>
                                  {icon}
                                </button>
                              ))}
                            </div>
                          </>
                        )}
                        {msg.choices?.map((option,j)=><button key={j} className="cxOutfit" onClick={()=>msg.mine?preview(option):present({fit:option})}>
                          <img loading="lazy" alt={"Look "+(j+1)} src={src(resolveLook(current,option))}/>{msg.mine?"Open as draft":"Preview"} {j+1}
                        </button>)}
                        {msg.poll?.map((v, j) => (
                          <button
                            className="cxVote"
                            aria-pressed={v.mine}
                            key={j}
                            onClick={() => act("vote", { message: msg.id, index: j })}
                          >
                            {v.label}
                            <b>{v.count}</b>
                          </button>
                        ))}
                        <footer>
                          {msg.pin && <Pin />}
                          {msg.saved && <Bookmark />}
                          {msg.edited ? "Edited · " : ""}
                          {clock(msg.at)} {msg.receipt}
                          <button aria-label="Message actions" onClick={() => menu(msg)}>
                            <MoreHorizontal />
                          </button>
                        </footer>
                      </div>
                      {msg.reactions.length > 0 && (
                        <div className="cxReacts">
                          {msg.reactions.map((r) => (
                            <button
                              key={r.icon}
                              aria-pressed={r.mine}
                              onClick={() => act("react", { message: msg.id, icon: r.icon })}
                            >
                              {r.icon} {r.count}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              {jump && (
                <button
                  className="cxJump"
                  aria-label="Latest messages"
                  onClick={() => {
                    feed.current!.scrollTop = feed.current!.scrollHeight;
                  }}
                >
                  <ArrowDown />
                </button>
              )}
              {many.length > 0 ? (
                <div className="cxStrip">
                  <button onClick={() => choose([])}>
                    <X />
                    {many.length}
                  </button>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(selected.map((x) => x.text).join("\n"));
                      choose([]);
                    }}
                  >
                    Copy
                  </button>
                  <button
                    onClick={async () => {
                      for (const x of selected.filter((x) => !x.saved))
                        if (!(await act("save", { message: x.id }))) break;
                      choose([]);
                    }}
                  >
                    Save
                  </button>
                </div>
              ) : (
                <>
                  {(reply || edit) && (
                    <button
                      className="cxStrip"
                      onClick={() => {
                        if (edit) write(local(key()));
                        alter(null);
                        quote(null);
                      }}
                    >
                      {edit ? "Editing" : "Replying"} · {(edit || reply).text.slice(0, 50)} <X />
                    </button>
                  )}
                  {progress && <small>{progress}</small>}
                  {failed && (
                    <button onClick={() => act("send", failed)}>
                      Pending · Retry “{failed.text.slice(0, 35)}”
                    </button>
                  )}
                  <form className="cxCompose" onSubmit={send}>
                    <button type="button" aria-label="Attachments" onClick={() => modal({ title: "Share" })}>
                      <Plus />
                    </button>
                    <button type="button" aria-label="Send outfit" onClick={() => present({ name: active.name })}>
                      <Shirt />
                    </button>
                    <textarea
                      aria-label="Message"
                      placeholder="Message…"
                      rows={1}
                      ref={input}
                      value={draft}
                      maxLength={4000}
                      readOnly={busy}
                      onChange={(e) => {
                        compose(e.target.value);
                        e.target.style.height = "auto";
                        e.target.style.height = Math.min(115, e.target.scrollHeight + 3) + "px";
                        if (Date.now() - typing.current > 3200) {
                          typing.current = Date.now();
                          api("typing", { thread }).catch(() => {});
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && innerWidth > 760)
                          send(e);
                      }}
                    />
                    {draft.trim() ? (
                      <button
                        className="gold"
                        aria-label="Send message"
                        disabled={busy}
                        onPointerDown={(e) => e.preventDefault()}
                      >
                        <Send />
                      </button>
                    ) : (
                      <button type="button" aria-label="Voice note" onClick={() => modal({ title: "Voice note" })}>
                        <Mic />
                      </button>
                    )}
                  </form>
                </>
              )}
            </article>
          )}
          {active && <aside className="cxDetails">{details}</aside>}
        </div>
      )}
      {look && box && (
        <LookSheet
          {...{ box, looks, current, thread, act, preview, saveLook, api, offline }}
          preferences={()=>modal({title:"Preferences"})} error={notice}
          mode={look}
          close={() => present(null)}
        />
      )}
      {sheet && box && (
        <Modal key={title} title={title} close={close}>
          {notify}
          {title === "Add a friend" && (
            <>
              <form onSubmit={form((v) => act("request", v))}>
                <input placeholder="@exact_username" name="name" required autoCapitalize="none" maxLength={129} />
                <button className="gold">Send friend request</button>
              </form>
              <button onClick={() => act("privacy", { open: box.open ? "no" : "yes" })}>
                Allow requests to @{box.name} · {box.open ? "On" : "Off"}
              </button>
              {box.blocked.map((name) => (
                <button key={name} onClick={() => act("unblock", { name })}>
                  Unblock @{name}
                </button>
              ))}
            </>
          )}
          {title==="Preferences"&&<Preferences box={box} push={push} submit={form(v=>act("settings",v))}/>}
          {title === "Groups" && (
            <>
              {newGroup}
              <form onSubmit={form((v) => act("join", v))}>
                <input name="code" required placeholder="Invite code from a friend" />
                <p>Members can see your username. Joining gives access to retained group history.</p>
                <button>Join group</button>
              </form>
            </>
          )}
          {title === "Manage group" && (
            <>
              {box.mod && (
                <>
                  {box.invite && (
                    <>
                      <small>For your friends · expires {new Date(box.invite.expires).toLocaleString()}</small>
                      <input readOnly value={box.invite.code} onFocus={(e) => e.target.select()} />
                      <button onClick={() => navigator.clipboard.writeText(box.invite.code)}>Copy invite</button>
                    </>
                  )}
                  <button onClick={() => act("invite", { revoke: box.invite ? "yes" : "" })}>
                    {box.invite ? "Revoke code" : "Create 24-hour invite"}
                  </button>
                  <form onSubmit={form((v) => act("topic", v))}>
                    <input name="name" placeholder="New topic" maxLength={24} required />
                    <button>Add topic</button>
                  </form>
                </>
              )}
              {box.members?.map((x) => (
                <div className="cxReq" key={x.name}>
                  <b>
                    @{x.name} · {x.role}
                  </b>
                  {box.mod && x.name !== box.name && x.role !== "Owner" && (box.owner || x.role === "Member") && (
                    <>
                      {box.owner && (
                        <button onClick={() => act("role", { name: x.name })}>
                          {x.role === "Mod" ? "Demote" : "Promote"}
                        </button>
                      )}
                      <button onClick={() => act("kick", { name: x.name })}>Remove</button>
                    </>
                  )}
                </div>
              ))}
            </>
          )}
          {title === "Chat details" && details}
          {title === "Search chat" && (
            <form
              onSubmit={form((v) => {
                filterText(v.q);
                view("");
                extend([]);
                close();
              })}
            >
              <input autoFocus name="q" placeholder="Search retained messages" />
              <button className="gold">Search</button>
            </form>
          )}
          {title === "History" && (
            <>
              <p>Up to 1,500 messages. Shortening retention permanently removes older messages for everyone.</p>
              {(!group || box.owner) &&
                [1, 7, 30].map((days) => (
                  <button key={days} onClick={() => modal({ title: "Change retention", op: "retention", days })}>
                    {days} days
                  </button>
                ))}
            </>
          )}
          {title === "Scheduled" && (
            <>
              {!box.scheduled?.length && <p>No messages scheduled. Write a message and tap + to schedule.</p>}
              {box.scheduled?.map((x) => (
                <button key={x.id} onClick={() => act("delete", { message: x.id })}>
                  {new Date(x.due).toLocaleString()} · {x.text} · Cancel
                </button>
              ))}
            </>
          )}
          {title === "Share" && (
            <>
              <div className="cxGrid">
                <label className="cxFile">
                  <ImageIcon /> Photos / GIF
                  <input
                    hidden
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/gif,image/webp"
                    onChange={(e) => upload(Array.from(e.target.files || []))}
                  />
                </label>
                <button onClick={() => modal({ title: "Voice note" })}>
                  <Mic />
                  Voice note
                </button>
                {live.experiments&&active?.state==="friend"&&looks.length>=2&&<button onClick={()=>modal({title:"Help me choose"})}>Help me choose</button>}
                <button onClick={() => modal({ title: "Poll" })}>
                  <BarChart3 />
                  Poll
                </button>
                <button
                  onClick={() => {
                    close();
                    present({ name: active.name, style: true });
                  }}
                >
                  <Shirt />
                  Style request
                </button>
                <button onClick={() => modal({ title: "Schedule" })}>
                  <Clock />
                  Schedule
                </button>
              </div>
              <div className="cxEmoji">
                {["🔥", "💎", "🐊", "🫶", "👀", "💯", "👟", "⭐"].map((text) => (
                  <button onClick={() => act("send", { sticker: "1", text })} key={text}>
                    {text}
                  </button>
                ))}
              </div>
              <small>
                Format with **bold**, ||spoiler|| or triple backticks for code. Send up to five photos at a time.
              </small>
            </>
          )}
          {title === "Voice note" && <Recorder upload={upload} />}
          {title === "Schedule" && (
            <form onSubmit={form((v) => act("send", { text: v.text, due: new Date(v.date).getTime() }))}>
              <textarea required name="text" maxLength={4000} defaultValue={draft} />
              <label>
                Within the next seven days
                <input type="datetime-local" required name="date" />
              </label>
              <button className="gold">Schedule message</button>
            </form>
          )}
          {title==="Help me choose"&&active?.state==="friend"&&<form onSubmit={form(v=>{
            if(v.first===v.second)return say("Choose two different looks.");
            act("send",{text:"Help me choose",poll:JSON.stringify(["Look 1","Look 2"]),
              choices:JSON.stringify([clothes(looks[v.first].v),clothes(looks[v.second].v)])})
          })}>
            {["first","second"].map((name,i)=><label key={name}>Look {i+1}<select name={name} defaultValue={i}>
              {looks.map((row,j)=><option key={j} value={j}>{row.name}</option>)}
            </select></label>)}
            <button>Send privately to @{active.name}</button>
          </form>}
          {title === "Poll" && (
            <form
              onSubmit={form((v) =>
                act("send", { text: v.question, poll: JSON.stringify(v.options.split("\n").filter(Boolean)) }),
              )}
            >
              <input name="question" placeholder="Question" required />
              <textarea name="options" placeholder="2–6 choices, one per line" required />
              <button className="gold">Send poll</button>
            </form>
          )}
          {title === "Photo" && (
            <>
              <img src={"/studio/media/" + m.media} alt="Shared photo" />
              <a href={"/studio/media/" + m.media} download>
                Download
              </a>
            </>
          )}
          {title === "Message" && (
            <>
              <div className="cxEmoji">
                {reactions.map((icon) => (
                  <button key={icon} onClick={() => action("react", { icon })}>
                    {icon}
                  </button>
                ))}
              </div>
              <div className="cxGrid">
                <button onClick={() => respond(m)}>Reply</button>
                <button onClick={() => action("save")}>{m.saved ? "Unsave" : "Save"}</button>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(m.text);
                    close();
                  }}
                >
                  Copy
                </button>
                <button
                  onClick={() => {
                    toggle(m);
                    close();
                  }}
                >
                  Select
                </button>
                {!m.poll && !m.media && <button onClick={() => modal({ title: "Forward", m })}>Forward</button>}
                {(!group || box.mod) && <button onClick={() => action("pin")}>{m.pin ? "Unpin" : "Pin"}</button>}
                {m.mine && !m.fit && !m.sticker && !m.poll && !m.media && !m.forward && (
                  <button
                    onClick={() => {
                      alter(m);
                      quote(null);
                      write(m.text);
                      close();
                    }}
                  >
                    Edit
                  </button>
                )}
                {(m.mine || box.mod) && (
                  <button onClick={() => modal({ title: "Delete for everyone", m, op: "delete" })}>Delete</button>
                )}
                {!m.mine && (
                  <button onClick={() => modal({ title: "Report message", op: "report", m })}>Report</button>
                )}
                {m.media && (
                  <a href={"/studio/media/" + m.media} download>
                    Download
                  </a>
                )}
              </div>
            </>
          )}
          {title === "Forward" &&
            chats.map((p) => (
              <button
                key={p.thread}
                onClick={() => act("send", { thread: p.thread, topic: "", source: thread, forward: m.id })}
              >
                {heading(p)}
              </button>
            ))}
          {sheet.op && (
            <>
              <p>
                {
                  {
                    block: "Block this member? This removes the friendship, clears both sides of this chat and makes you leave every shared group.",
                    remove: "Clear both sides of this chat?",
                    leave: "Leave this group? Existing messages remain.",
                    delete: "Permanently remove this message?",
                    report:
                      "Share the message text and both usernames with the administrator? Attachments are excluded.",
                    retention: "Keep only the last " + sheet.days + " days for everyone?",
                  }[sheet.op]
                }
              </p>
              <button
                className="gold"
                onClick={() => act(sheet.op, { thread, message: m?.id || "", days: sheet.days || "" })}
              >
                Confirm
              </button>
            </>
          )}
        </Modal>
      )}
    </section>
  );
}
