import {exportStarted} from "./island-events";
import { storageStyle,csrf } from "./account";
import { useState, useRef } from "react";
import { live, request } from "./account";
import {
  dna,
  presets,
  canon,
  clean,
  slots,
} from "./model";
const prefKey = "locker.club.1." + storageStyle;
const finishes = ["Signal", "Titanium", "Orchid", "Lagoon"];
const paints = ["#ffeb1a", "#d4dbdf", "#e0baff", "#8ef5d3"];
const read = (k, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(k) || "null") ?? fallback;
  } catch {
    return fallback;
  }
};
export function preferences() {
  const p = read(prefKey, null);
  return Array.isArray(p?.pins) && [0,1,2,3].includes(p.finish) && [0,1,2].includes(p.room)
    ? { pins:p.pins, finish:p.finish, room:p.room }
    : { pins: [], finish: 0, room: 0 };
}
export function savePrefs(p) {
  localStorage.setItem(prefKey, JSON.stringify(p));
}
export function seasonal(date) {
  const d = new Date(date),
    m = d.getUTCMonth(),
    n = Math.floor(+d / 86400000);
  return {
    season: ["Winter", "Spring", "Summer", "Autumn"][
      Math.floor(((m + 1) % 12) / 3)
    ],
    special: d.getUTCDay() === 0,
    layout: n % 3,
    day: n,
  };
}
export function showroom(s, p, day) {
  const saved = s.saved;
  const pins = p.pins
    .map((id) => saved.find((l) => dna(l.v) === id))
    .filter(Boolean);
  const out = [...pins];
  for (const list of [saved, presets]) {
    const pool = list.filter((l) => !pins.includes(l));
    for (let j = 0; j < pool.length && out.length < 4; j++) {
      const l = pool[(day + j) % pool.length];
      if (!out.some((x) => canon(x.v) === canon(l.v))) out.push(l);
    }
  }
  return out;
}
export function saveFile(blob, name) {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(blob);
  a.click();exportStarted(a.download);
  setTimeout(() => URL.revokeObjectURL(a.href), 15000);
}
function options(label, list, index, set) {
  return (
    <label>
      {label}
      <select value={index} onChange={(e) => set(+e.target.value)}>
        {list.map((a, i) => (
          <option value={i} key={i}>
            {a}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Pass({ s, p, update, Art }) {
  const [flip, set] = useState(false);
  const milestones = [
    ["Stylist", s.saved.length, 1],
    ["Curator", s.stars.length, 10],
    ["Explorer", s.recent.length, 5],
  ];
  return (
    <div className="passKit">
      <button
        className={"metalPass" + (flip ? " reversePass" : "")}
        style={{ "--tint": paints[p.finish] }}
        onClick={() => set(!flip)}
        aria-label="Flip member pass"
      >
        {flip ? (
          <>
            <b>
              INSIGNIA　/　{milestones.filter(([, n, k]) => n >= k).length} OF {milestones.length}
            </b>
            <strong>
              {milestones.map(([name, n, k]) => (n >= k ? "★" : "☆")).join(" ")}
            </strong>
            <b>LOCKER　 /　 SERIES 03</b>
          </>
        ) : (
          <>
            <b>MOTOR CLUB　 /　 {finishes[p.finish]}</b>
            <strong>MEMBER</strong>
            <b>FIT　/　{dna(s.v)}</b>
            <span className="shot">
              <Art v={s.v} k="glasses" />
            </span>
          </>
        )}
      </button>
      {options("Pass finish", finishes, p.finish, (finish) =>
        update({ finish }),
      )}
      {milestones.map(([name, n, k], i) => (
        <div className="line" key={name}>
          <strong>
            {n >= k ? "★" : "☆"} {name}
          </strong>
          <span>
            {Math.min(n, k)} / {k}{" "}
            {["saved looks", "favourites", "recent items"][i]}
          </span>
        </div>
      ))}
    </div>
  );
}
const union = (a, b) => [...new Set([...a, ...b])];
function unique(a, b, key) {
  const seen = new Set(a.map(key));
  return [
    ...a,
    ...b.filter((x) => {
      const id = key(x);
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    }),
  ];
}
export function validate(raw) {
  const check = (ok) => {
    if (!ok) throw Error("Invalid or incompatible Locker backup.");
  };
  check(raw?.version === 1 && raw.style === live.style);
  const list = (a, n, fn) => {
    check(Array.isArray(a) && a.length <= n && a.every(fn));
    return a;
  };
  const tags = (a) =>
    list(
      a,
      10000,
      (t) => typeof t === "string" && /^[a-zA-Z0-9_]{1,50}:-?\d{1,10}$/.test(t),
    );
  const look = (l) =>
    typeof l.name === "string" &&
    l.name.length <= 160 &&
    /^#[0-9a-f]{6}$/i.test(l.color || "#ffeb1a") &&
    !!clean(l.v);
  const looks = (a) =>
    list(a, 1000, look).map((l) => ({
      v: clean(l.v),
      name: l.name,
      color: l.color || "#ffeb1a",
      star: l.star===true,
      created: l.created||0,
      folders: list(l.folders??(l.folder?[l.folder]:[]),24,f=>typeof f==="string"&&f.trim()&&f.length<=64),
      versions: list(l.versions??[],100,x=>x&&!!clean(x.v)).map(x=>({at:x.at||0,v:clean(x.v)})),
    }));
  const { pins, room, finish } = raw.p;
  check(
      raw.folders &&
      typeof raw.folders === "object" &&
      !Array.isArray(raw.folders),
  );
  list(pins, 4, (t) => typeof t === "string" && /^[A-F0-9]{8}$/.test(t));
  check([0, 1, 2].includes(room) && [0, 1, 2, 3].includes(finish));
  const folders = Object.fromEntries(
    Object.entries(raw.folders).map(([name, items]) => {
      check(
        name.length > 0 &&
          name.length <= 120 &&
          !Object.hasOwn(Object.prototype, name),
      );
      return [name, tags(items)];
    }),
  );
  return {
    p: { room, finish, pins },
    folders,
    sound: !!raw.sound,
    locks: list(raw.locks, 500, (k) => slots.includes(k)),
    recent: tags(raw.recent),
    stars: tags(raw.stars),
    cards: looks(raw.cards === undefined ? [] : raw.cards),
    saved: looks(raw.saved),
    v: clean(raw.v),
  };
}
export function Backups({ s, p, update, next, close, toast, block }) {
  const reading = useRef(0);
  const [file, preview] = useState(null),
    [error, fail] = useState(""),
    [busy, setBusy] = useState(false);
  function backup() {
    try {
      const { v, stars, saved, folders, recent, locks, sound } = s;
      const data = {
        style: live.style,
        version: 1,
        p,
        v,
        stars,
        saved,
        folders,

        recent,
        locks,
        sound,
      };
      validate(data);
      const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
      if (blob.size > 5000000)
        throw Error("Backup exceeds the 5 MB restore limit.");
      saveFile(
        blob,
        "Locker-" + new Date().toISOString().slice(0, 10) + ".json",
      );
    } catch (e) {
      fail(e.message || "Cannot read collection. Check device storage.");
    }
  }
  const additions=unique(s.saved,file?.saved||[],row=>canon(row.v)).slice(s.saved.length);
  const names=new Set(s.saved.map(l=>l.name));
  const renamed=additions.filter(row=>{const known=names.has(row.name);names.add(row.name);return known}).length;
  const prior="locker.beforeRestore."+storageStyle;
  async function restore() {
    block(true);
    setBusy(true);
    fail("");
    const saved = [...s.saved];
    try {
      const folders = Object.fromEntries(
        union(Object.keys(s.folders), Object.keys(file.folders)).map((k) => [
          k,
          union(s.folders[k] || [], file.folders[k] || []),
        ]),
      );
      const shelf = {
        folders,
        stars: union(s.stars, file.stars),
        cards: s.cards,
      };
      if (new Blob([JSON.stringify(shelf)]).size > 500000)
        throw Error("The combined collection exceeds the sync limit.");
      localStorage.setItem(prior,JSON.stringify({style:live.style,version:1,p,v:s.v,stars:s.stars,saved:s.saved,folders:s.folders,recent:s.recent,locks:s.locks,sound:s.sound}));
      if(additions.length){
        const response=await fetch("/studio/restore-looks",{method:"POST",redirect:"error",
          body:new URLSearchParams({_csrf:csrf,style:live.style,looks:JSON.stringify(additions)})});
        const data=await response.json();
        if(!response.ok||!Array.isArray(data.looks))throw Error(data.error||"Check the connected profile.");
        saved.splice(0,saved.length,...data.looks);
      }
      if (!update(file.p))
        throw Error("Studio preferences could not be saved.");
      next({
        saved,
        ...shelf,
        v: file.v,
        locks: file.locks,
        sound: file.sound,
        recent: union(file.recent, s.recent).slice(0, 100),
      });
      close();
      toast("Collections merged. Restored fit staged for review.");
    } catch (e) {
      next({ saved });
      fail("Restore stopped. Any looks already added are kept. " + e.message);
    } finally {
      block(false);
      setBusy(false);
    }
  }
  return (
    <div className="backupHub">
      <p>Portable JSON • Style {live.style} • Keep this file private.</p>
      <b>
        {s.saved.length} looks · {s.stars.length} favourites
      </b>
      <p>
        Includes draft, looks, folders, favourites, recent items, pins, pass
        finish and locks. Excludes messages, credentials, images and cloud history.
      </p>
      <button className="hot" onClick={backup}>
        Download studio backup
      </button>
      <button disabled={busy} onClick={()=>{
        try{preview(validate(JSON.parse(localStorage.getItem(prior)||"null")));fail("")}
        catch{fail("No compatible previous collection on this device.")}
      }}>Preview pre-import copy</button>
      <label>
        Preview a backup
        <input
          disabled={busy}
          type="file"
          accept=".json,application/json"
          onChange={async (e) => {
            const ticket = ++reading.current;
            const f = e.target.files?.[0];
            preview(null);
            fail("");
            if (!f) return;
            try {
              if (f.size > 5000000) throw Error("File exceeds 5 MB.");
              const value = validate(JSON.parse(await f.text()));
              if (ticket === reading.current) preview(value);
            } catch (err) {
              if (ticket === reading.current)
                fail(err.message || "Invalid file");
            }
          }}
        />
      </label>
      {file && (
        <>
          <b>
            {additions.length} to add · {file.saved.length-additions.length} duplicates skipped · {renamed} renamed · 
            {file.stars.length} favourites
          </b>
          <p>
            Merge collections and save missing looks to this account. This replaces the draft, pins,
            locks and display settings. Your live Bitmoji stays
            unchanged.
          </p>
          <button disabled={busy} onClick={()=>preview(null)}>Cancel import</button>
          <button disabled={busy} onClick={restore}>
            {busy ? "Restoring…" : "Merge and restore"}
          </button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
