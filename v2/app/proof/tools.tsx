// @ts-nocheck
import { useState, useEffect } from "react";
import { Art } from "./art";
import {
  change,
  match,
  tag,
  dna,
  label,
  type Fit,
  type Look,
  type Store,
} from "./model";
import { palette, paint } from "./palette";
import { live } from "./account";
const moods = ["Favourites", "Midnight", "Summer", "Winter", "Surprise"];
export function Mixer({
  s,
  all,
  apply,
}: {
  s: Store;
  all: Record<string, number[]>;
  apply: (v: Fit) => void;
}) {
  function generate(mood: string) {
    let fit = s.v;
    const pick = (a: number[]) => a[Math.floor(Math.random() * a.length)];
    for (const k of [
      "top",
      "bottom",
      "footwear",
      "outerwear",
      "hat",
      "glasses",
    ]) {
      let ids = (all[k] || []).filter((n) => n >= 0);
      const liked = ids.filter((id) => s.stars.includes(tag(k, id)));
      if (mood === "Favourites") {
        if (!liked.length) continue;
        ids = liked;
      }
      if (mood === "Summer" && k === "outerwear") {
        fit = change(fit, k, -1, s.locks);
        continue;
      }
      if (ids.length) fit = change(fit, k, pick(ids), s.locks);
    }
    if (mood === "Summer" || mood === "Winter")
      fit = match(fit, mood === "Summer" ? 0xffb456 : 0x517ab6, s.locks);
    if (mood === "Midnight")
      for (const k of ["top", "bottom", "footwear", "outerwear"]) {
        const brightness = (n: number) =>
          ((n >> 16) & 255) + ((n >> 8) & 255) + (n & 255);
        const dark = palette(live.gender, live.version, k, fit[k])
          .slice()
          .sort((a, b) => brightness(a.primary) - brightness(b.primary))[0];
        if (dark) fit = paint(fit, k, dark.values, s.locks);
      }
    apply(fit);
  }
  return (
    <section className="mixer">
      <h3>Mix a look</h3>
      <p>
        Try a palette or remix your favourites. Locked layers stay in place.
      </p>
      <div className="chips">
        {moods.map((m) => (
          <button
            key={m}
            disabled={m === "Favourites" && !s.stars.length}
            onClick={() => generate(m)}
          >
            {m}
          </button>
        ))}
      </div>
    </section>
  );
}
export function Timeline({
  s,
  restore,
  compare,
}: {
  s: Store;
  restore: (l: Look) => void;
  compare: (l: Look) => void;
}) {
  const [filter, choose] = useState("All");
  const rows = [...s.history, ...live.history]
    .filter(
      (l) => filter === "All" || (filter === "Backups" ? !!l.time : !l.time),
    )
    .sort((a, b) => (b.time || 0) - (a.time || 0));
  return (
    <>
      <small className="eyebrow8">Look archive　 /　 {rows.length}</small><h2>History</h2>
      <p>Open a draft or backup in preview. Only Apply changes your avatar.</p>
      <div className="chips">
        {["All", "Drafts", "Backups"].map((f) => (
          <button key={f} aria-pressed={filter === f} onClick={() => choose(f)}>
            {f}
          </button>
        ))}
      </div>
      {!rows.length && <p>No looks here yet.</p>}
      {rows.map((l, i) => (
        <div className="timeline time8" key={i}><small>{String(i+1).padStart(2,"0")}</small>
          <button className="history" onClick={() => restore(l)}>
            <Art v={l.v} />
            <span>
              {l.time ? new Date(l.time).toLocaleString() : l.name}
              <small>
                {l.time ? "Backup" : "Draft"} · {dna(l.v)}
              </small>
            </span>
          </button>
          <button onClick={() => compare(l)}>Compare</button>
        </div>
      ))}
    </>
  );
}
export function Recovery({
  status,
  retry,
}: {
  status: string;
  retry: () => void;
}) {
  const [info, set] = useState("Checking backups…");
  useEffect(() => {
    const ctrl = new AbortController();
    Promise.reject("/backups", { signal: ctrl.signal })
      .then((r) => r.json())
      .then(({ checkpoints, entries }) => {
        set(
          entries.length +
            " avatar snapshots · " +
            (checkpoints.length
              ? "Last daily copy " +
                new Date(Math.max(...checkpoints)).toLocaleString()
              : "First daily copy pending"),
        );
      })
      .catch(() => set("Backup status unavailable"));
    return () => ctrl.abort();
  }, []);
  return (
    <div className="mixer">
      <h3>Collection sync</h3>
      <p role="status">{status}</p>
      {status.includes("sync ·") || status.startsWith("Unsaved") ? (
        <button className="round" onClick={retry}>
          Retry sync
        </button>
      ) : null}
      <p>{info}</p>
    </div>
  );
}
export function Stats({ looks }: { looks: Look[] }) {
  const usage = new Map<string, number>();
  for (const l of looks)
    for (const k of ["top", "bottom", "footwear", "outerwear", "outfit"])
      if (l.v[k] >= 0) {
        const name = label(k, l.v[k]);
        usage.set(name, (usage.get(name) || 0) + 1);
      }
  const top = [...usage].sort((a, b) => b[1] - a[1]).slice(0, 3);
  return (
    <section className="mixer">
      <h3>Most used in saved fits</h3>
      {top.map(([name, count]) => (
        <div className="row" key={name}>
          {name}
          <strong>
            {count} / {looks.length}
          </strong>
        </div>
      ))}
    </section>
  );
}

export function usePreferences() {
  const [prefs, update] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("locker.display") || "{}") || {};
    } catch {
      return {};
    }
  });
  useEffect(() => {
    document.documentElement.style.setProperty(
      "--y",
      ["#ffea22", "#bbee80", "#96d4ff", "#c9b3ff", "#ffafd5"].includes(
        prefs.accent,
      )
        ? prefs.accent
        : "#ffea22",
    );
    try {
      localStorage.setItem("locker.display", JSON.stringify(prefs));
    } catch {}
  }, [prefs]);
  return [
    prefs,
    (change: Record<string, unknown>) =>
      update((old: any) => ({ ...old, ...change })),
  ] as const;
}
export function OutfitNotes({ look }: { look: Look }) {
  const [expanded, show] = useState(false);
  const fields = [
    "outfit",
    "top",
    "bottom",
    "outerwear",
    "footwear",
    "hat",
    "glasses",
  ].filter((k) => look.v[k] >= 0);
  return (
    <div className="notes">
      <button aria-expanded={expanded} onClick={() => show(!expanded)}>
        {fields.length} pieces {expanded ? "−" : "+"}
      </button>
      {expanded && (
        <ul>
          {fields.map((k) => (
            <li key={k}>{label(k, look.v[k])}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
