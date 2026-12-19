import { useState, useEffect, useRef } from "react";
import {
  Bell,
  Activity,
  ArrowUpRight,
  Check,
  CloudCheck,
  CloudOff,
  Download,
  MessageCircle,
  UserPlus,
  ScanLine,
  Shield,
  Megaphone,
  X,
  Reply,
  Send,
  RefreshCw,
  ChevronRight,
  Shirt,
} from "lucide-react";
import { csrf, live } from "./account";

type Notice = { message?:string; kind: string; text: string; at: number; thread?: string; request?: string; direct?: boolean };
const glyph = { Friends: UserPlus, Messages: MessageCircle, Security: Shield, Studio: Megaphone };
const stamp = (at: number) =>
  new Date(at).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
const describe = { Messages: "New chat", Friends: "Request", Studio: "News", Security: "Security" };
const refresh = () => window.dispatchEvent(new Event("connect-alerts"));

export function Island({
  items,
  activity: job,
  mark,
  last,
  error,
  sync,
  page,
  busy,
  message,
  draft,
  review,
  go,
  select,
}: any) {
  const lastPosition=useRef(0);
  const dialog = useRef<HTMLDialogElement>(null),
    trigger = useRef<HTMLButtonElement>(null);
  const [open, expand] = useState(false),
    [online, connected] = useState(navigator.onLine);
  const [pulse, flash] = useState<any>(),
    [exports, log] = useState<any[]>([]);
  const [reply, to] = useState<Notice>(),
    [body, write] = useState(""),
    [result, say] = useState(""),
    [working, wait] = useState(false);
  const [saved, confirmSave] = useState("");
  const [context, preview] = useState<any>();
  const retry = useRef(""),
    pending = useRef(false),
    latest = useRef(0),
    previous = useRef(false);
  const notices: Notice[] = items || [],
    fresh = notices.filter((n) => n.at > last),
    top = fresh[0];
  const saving = sync.status.startsWith("Saving"),
    problem = /unavailable|Pending|Unsaved/i.test(sync.status);
  const percent = job?.total && !job.continuous ? Math.min(100, Math.floor((job.pos / job.total) * 100)) : null;
  const progress = job?.continuous ? job.pos.toLocaleString() + " checks" : percent + "%";
  const jobLabel = job?.stopping
    ? "Pausing"
    : job?.cooling
      ? "Cooling down"
      : job?.running
        ? "Testing"
        : job?.done
          ? "Complete"
          : "Paused";
  const [focus, setFocus] = useState("All");
  const [activities,track]=useState<Record<string,string>>({});
  useEffect(()=>{
    const change=(e:CustomEvent)=>track(current=>({...current,[e.detail.key]:e.detail.label}));
    window.addEventListener("locker-activity",change);
    return ()=>window.removeEventListener("locker-activity",change);
  },[]);
  const running=Object.values(activities).filter(Boolean);
  const [query,search]=useState("");
  const filtered = notices.filter(n=>n.text.toLowerCase().includes(query.trim().toLowerCase())).filter(
    (n) =>
      focus === "All" || focus===n.kind ||
      (focus === "New" && n.at > last) ||
      (focus === "Social" && ["Messages", "Friends"].includes(n.kind)),
  );
  useEffect(() => {
    const net = () => connected(navigator.onLine);
    const exported = (name: string) => {
      const event = { title: "Download", detail: name || "File", icon: Download, at: Date.now() };
      flash(event);
      log((rows) => [event, ...rows].slice(0, 4));
    };
    const file = (e: CustomEvent) => exported(e.detail);
    const click = (e: MouseEvent) => {
      const link = (e.target as Element)?.closest?.("a[download]");
      if (link) exported("Chat attachment");
    };
    window.addEventListener("online", net);
    window.addEventListener("offline", net);
    window.addEventListener("island-download", file);
    document.addEventListener("click", click);
    return () => {
      window.removeEventListener("online", net);
      window.removeEventListener("offline", net);
      window.removeEventListener("island-download", file);
      document.removeEventListener("click", click);
    };
  }, []);
  useEffect(() => {
    if (message && /^(Saved to Looks|Bitmoji confirmed|Archive updated)/i.test(message)) {
      confirmSave(message);
      flash({ title: "Saved", icon: Check });
    }
  }, [message]);
  useEffect(() => {
    if (!items) return;
    if (top && latest.current && top.at > latest.current)
      flash({ title: describe[top.kind] || "New", icon: glyph[top.kind] || Bell });
    latest.current = Math.max(latest.current, items[0]?.at || 1);
  }, [items]);
  useEffect(() => {
    if (previous.current && job && !job.running) flash({ title: jobLabel, icon: ScanLine });
    previous.current = !!job?.running;
  }, [job?.running]);
  useEffect(() => {
    if (!pulse) return;
    const t = setTimeout(() => flash(null), 4400);
    return () => clearTimeout(t);
  }, [pulse]);
  const offline = !online || error;
  const [label, Icon, tone]: [string, typeof Activity, string] = offline
    ? [online ? "Retrying" : "Offline", CloudOff, "warn"]
    : problem
      ? ["Sync issue", CloudOff, "warn"]
      : pulse
        ? [pulse.title, pulse.icon, "pulse"]
        : running.length ? [running[0],RefreshCw,"work"] : busy || saving
          ? [saving ? "Saving" : "Working", RefreshCw, "work"]
          : job?.running
            ? [job.cooling || job.stopping ? jobLabel : job.continuous ? "Testing" : progress, ScanLine, "job"]
            : top
              ? [describe[top.kind] || "Activity", glyph[top.kind] || Bell, "new"]
              : [items ? "Live" : "Loading", Activity, "ready"];
  useEffect(() => {
    preview(null);
    if (!open || !reply) return;
    const controller = new AbortController();
    const thread = reply.thread!;
    async function load() {
      try {
        const r = await fetch("/studio/friends", {
          method: "POST",
          redirect: "error",
          signal: controller.signal,
          body: new URLSearchParams({ _csrf: csrf, action: "reply-context", thread }),
        });
        if (!r.ok) throw Error();
        const data = await r.json();
        if (!controller.signal.aborted) preview(data);
      } catch {
        if (!controller.signal.aborted) say("Message unavailable. Open Connect to check the chat.");
      }
    }
    load();
    return () => controller.abort();
  }, [open, reply]);
  function close() {
    dialog.current?.close();
  }
  function reveal() {
    const el = dialog.current!;
    if (el.open) return;
    refresh();
    say("");
    setFocus("All");
    expand(true);
    el.showModal();
    requestAnimationFrame(()=>{el.scrollTop=lastPosition.current});
    const place = () => {
      const rect = trigger.current!.getBoundingClientRect(),
        w = el.offsetWidth;
      const x = Math.max(10, Math.min(innerWidth - w - 10, rect.right - w));
      el.style.left = x + "px";
      el.style.top = rect.bottom + 8 + "px";
      el.style.transformOrigin = rect.left + rect.width / 2 - x + "px 0";
      const available = Math.min(innerHeight, window.visualViewport?.height || innerHeight);
      el.style.setProperty("--room20", Math.max(130, available - rect.bottom - 22) + "px");
    };
    place();
    window.addEventListener("resize", place);
    window.visualViewport?.addEventListener("resize", place);
    el.addEventListener(
      "close",
      () => {
        window.removeEventListener("resize", place);
        window.visualViewport?.removeEventListener("resize", place);
      },
      { once: true },
    );
  }
  function visit(n: Notice) {
    lastPosition.current=dialog.current?.scrollTop||0;
    if(n.kind==="Studio"){say(n.text);dialog.current?.scrollTo({top:0});return}
    close();
    if (n.kind === "Security") location.assign("/security");
    else {
      select({ id: n.thread || "", message:n.message, at: Date.now() });
      go("Friends");
    }
  }
  async function act(n: Notice, action: "accept" | "decline" | "send") {
    if (pending.current) return;
    pending.current = true;
    wait(true);
    say("");
    try {
      const params = new URLSearchParams({ _csrf: csrf, thread: n.thread || n.request || "", action });
      if (action === "send") {
        if (!body.trim() || !context?.id) return;
        retry.current ||= crypto.randomUUID();
        params.set("quick", "yes");
        params.set("reply", context.id);
        params.set("key", retry.current);
        params.set("text", body);
      }
      const response = await fetch("/studio/friends", { method: "POST", redirect: "error", body: params });
      const data = await response.json().catch(() => null);
      if (response.status === 401) window.dispatchEvent(new Event("locker-expired"));
      if (!response.ok || !data?.ok) throw Error(data?.error || "That update is no longer available.");
      if (action === "send") {
        to(undefined);
        write("");
        retry.current = "";
      }
      say(action === "accept" ? "Friend added" : action === "decline" ? "Request declined" : "Reply sent");
      window.dispatchEvent(new Event("connect-sync"));
    } catch (e) {
      say(e instanceof TypeError ? "Could not confirm. Check your connection and retry." : e.message);
    } finally {
      refresh();
      pending.current = false;
      wait(false);
    }
  }
  const canReply = context && reply && notices.some((n) => n.thread === reply.thread && n.direct);
  const badge = fresh.length > 99 ? "99+" : String(fresh.length);
  return (
    <div className="island20">
      <button
        type="button"
        ref={trigger}
        onClick={reveal}
        className="cap20"
        data-tone={tone}
        aria-label={"Notifications, " + fresh.length + " new · " + label}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="activity20"
      >
        <span className="signal20" key={tone==="job"?tone:tone+label}>
          <Icon size={17} />
          <span>{label}</span>
        </span>
        {fresh.length ? <b>{badge}</b> : <i />}
        {job?.running&&job.continuous&&!job.cooling&&!job.stopping&&<span aria-hidden="true" className="line20 sweep44"/>}
        {job?.running && percent !== null && <span className="line20" style={{ width: percent + "%" }} />}
      </button>
      <span className="spoken20" role="status">
        {offline ? label : pulse?.title || ""}
      </span>
      <dialog
        id="activity20"
        ref={dialog}
        aria-labelledby="island-title20"
        onClose={() => {
          expand(false);
          preview(null);
          if (!body.trim()) to(undefined);
        }}
        onClick={(e) => {
          if (e.target === dialog.current) close();
        }}
      >
        <section>
          <header>
            <div>
              <small>
                <i data-off={offline} />
                LOCKER / {offline ? "OFFLINE" : "LIVE"}
              </small>
              <h2 id="island-title20">
                {document.documentElement.classList.contains("four")?"Inbox":"Activity"}<span>.</span>
              </h2>
            </div>
            <button aria-label="Close activity" onClick={close}>
              <X />
            </button>
          </header>
          <div className="summary20">
            {running.map(x=><p key={x} role="status">{x}</p>)}
            <div>
              {offline || problem ? <CloudOff /> : <CloudCheck />}
              <div>
                <b>
                  {!online
                    ? "You’re offline"
                    : error
                      ? "Inbox unavailable"
                      : problem
                        ? "Check sync"
                        : saving
                          ? "Saving collection"
                          : "Connected"}
                </b>
                <small>{offline ? "Showing the last available updates" : sync.status}</small>
              </div>
              <button
                aria-label="Refresh status"
                onClick={() => {
                  refresh();
                  if (problem) sync.again();
                }}
              >
                <RefreshCw />
              </button>
            </div>
            {live.isAdmin && job && (
              <div>
                <ScanLine />
                <div>
                  <b>ID Finder · {jobLabel}</b>
                  <small>
                    {progress} · {job.added} found
                    {job.updatedAt&&<time className="stamp44">Checkpoint · {stamp(job.updatedAt)}</time>}
                  </small>
                  {percent !== null && (
                    <progress value={job.pos} max={job.total} aria-label="ID tester progress" />
                  )}
                </div>
                <button onClick={()=>location.assign("/security/tester")}>View</button>
              </div>
            )}
            {draft > 0 && (
              <div>
                <Shirt />
                <div>
                  <b>Wardrobe draft</b>
                  <small>
                    {draft} unsaved {draft === 1 ? "change" : "changes"}
                  </small>
                </div>
                <button
                  onClick={() => {
                    close();
                    review();
                  }}
                >
                  Review
                </button>
              </div>
            )}
            {saved && (
              <div>
                <Check />
                <div>
                  <b>Last save</b>
                  <small>{saved}</small>
                </div>
              </div>
            )}
            {exports.length > 0 && (
              <details>
                <summary>
                  <Download />
                  Downloads started · {exports.length}
                </summary>
                {exports.map((x, i) => (
                  <small key={i}>
                    {x.detail} · {stamp(x.at)}
                  </small>
                ))}
              </details>
            )}
          </div>
          <input className="search22" type="search" aria-label="Search notifications" placeholder="Search notifications" value={query} onChange={e=>search(e.target.value)}/>
          <div className="filter20" style={{overflowX:"auto"}}>
            {Array.from(new Set(["All","New","Social",...notices.map(n=>n.kind)])).map((k) => (
              <button key={k} aria-pressed={focus === k} onClick={() => setFocus(k)}>
                {k}
                {k === "New" && fresh.length ? " " + badge : ""}
              </button>
            ))}
            {fresh.length > 0 && (
              <button className="mark20" onClick={mark}>
                Mark all seen
              </button>
            )}
          </div>
          {reply && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (canReply && !offline) act(reply, "send");
              }}
            >
              <b>Reply to {context ? "@" + context.author : reply.text.split(" · ")[0]}</b>
              {canReply && <blockquote dir="auto">{context.text}</blockquote>}
              <textarea
                aria-label="Quick reply"
                autoFocus
                rows={2}
                maxLength={4000}
                value={body}
                disabled={working}
                onChange={(e) => {
                  retry.current = "";
                  write(e.target.value);
                }}
              />
              {context && !canReply && <small>Chat changed. Open Connect to review.</small>}
              <div>
                <button
                  type="button"
                  disabled={working}
                  onClick={() => {
                    to(undefined);
                    write("");
                    retry.current = "";
                  }}
                >
                  Cancel
                </button>
                <button className="hot" disabled={working || !canReply || !body.trim() || offline}>
                  <Send />
                  Send
                </button>
              </div>
            </form>
          )}
          {result && <p role="status">{result}</p>}
          {!items ? (
            <p>{error ? "Waiting to reconnect…" : "Checking activity…"}</p>
          ) : !filtered.length ? (
            <p>{focus === "Social" ? "No pending chats or requests." : "You’re all caught up."}</p>
          ) : null}
          {filtered.map((n) => {
            const Glyph = glyph[n.kind] || Bell;
            return (
              <article key={[n.kind, n.request || n.thread, n.at, n.text].join("/")} data-new={n.at > last}>
                <button className="notice20" onClick={() => visit(n)}>
                  <span>
                    <Glyph />
                  </span>
                  <div>
                    <small>
                      {n.kind} · {stamp(n.at)}
                    </small>
                    <strong>{n.text}</strong>
                  </div>
                  {n.kind !== "Studio" && <ChevronRight />}
                </button>
                {n.direct && n.thread && !reply && (
                  <div>
                    <button
                      onClick={() => {
                        preview(null);
                        to(n);
                        say("");
                        requestAnimationFrame(() =>
                          dialog.current?.querySelector("textarea")?.scrollIntoView({ block: "nearest" }),
                        );
                      }}
                    >
                      <Reply />
                      Quick reply
                    </button>
                  </div>
                )}
                {n.request && (
                  <div>
                    <button disabled={working || offline} className="hot" onClick={() => act(n, "accept")}>
                      Accept
                    </button>
                    <button disabled={working || offline} onClick={() => act(n, "decline")}>
                      Decline
                    </button>
                  </div>
                )}
              </article>
            );
          })}
          <footer>
            <button
              onClick={() => {
                close();
                select({ id: "", panel: "Preferences", at: Date.now() });
                go("Friends");
              }}
            >
              Notification settings <ArrowUpRight />
            </button>
          </footer>
        </section>
      </dialog>
    </div>
  );
}
