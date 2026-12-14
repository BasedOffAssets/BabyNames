import { useState, useRef, type ReactNode } from "react";
import {
  fromFit,
  unique,
  inspect,
  maxBytes,
  pieces,
  type Piece,
  type Scan,
} from "./closet";
import { live } from "./account";
import { label, title, hex } from "./model";
const equipped = fromFit(live.current);
const past = unique(
  live.history.flatMap((l) =>
    fromFit(l.v, l.name.match(/\d{4}-\d{2}-\d{2}/)?.[0]),
  ),
);
export function Closet({
  scan,
  update,
  preview,
  wear,
}: {
  scan: Scan | null;
  update: (s: Scan | null) => void;
  preview: (row: Piece) => ReactNode;
  wear: (row: Piece) => void;
}) {
  const [mode, select] = useState(scan ? 2 : 0),
    [cat, category] = useState(""),
    [message, notify] = useState(""),
    [limit, more] = useState(12);
  const picker = useRef<HTMLInputElement>(null);
  const all = [equipped, past, scan?.items || []][mode],
    rows = all.filter((r) => !cat || r.key === cat);
  function switchTo(i: number) {
    select(i);
    category("");
    more(12);
  }
  async function open(file: File) {
    update(null);
    notify("Checking on this device…");
    try {
      if (!/\.json$/i.test(file.name) || file.size > maxBytes)
        throw Error("Choose one extracted JSON file up to 8 MB.");
      const result = inspect(await file.text());
      update(result);
      notify("");
      switchTo(2);
    } catch (e) {
      notify(e instanceof Error ? e.message : "Could not read this file.");
    }
  }
  return (
    <section className="myCloset">
      <h2>
        My closet<span>.</span>
      </h2>
      <p className="small">
        Locker shows your current Bitmoji and earlier backups. Only Snapchat can
        confirm your full Closet.
      </p>
      <div className="tabs">
        {["Wearing", "Backups", "Check export"].map((name, i) => (
          <button key={i} aria-pressed={mode === i} onClick={() => switchTo(i)}>
            {name}
          </button>
        ))}
      </div>
      {mode === 2 && (
        <div className="checkFile">
          <strong>Snapchat My Data</strong>
          <p>
            <a
              href="https://accounts.snapchat.com/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Request your export ↗
            </a>
          </p>
          <p>
            Extract your ZIP and select the Bitmoji or purchase history JSON.
            Locker checks this file on your device. It may contain only a count.
          </p>
          <input
            hidden
            type="file"
            accept=".json,application/json"
            ref={picker}
            aria-label="Snapchat JSON"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) open(file);
            }}
          />
          <button className="cta" onClick={() => picker.current?.click()}>
            Choose JSON
          </button>
          {scan && (
            <button
              className="round"
              onClick={() => {
                update(null);
                notify("");
                switchTo(2);
              }}
            >
              Clear
            </button>
          )}
          <p role="status">
            {message ||
              (scan
                ? (scan.count != null
                    ? "Saved outfits reported: " + scan.count + ". "
                    : "") +
                  (scan.items.length
                    ? scan.items.length +
                      " possible items. Ownership is unverified. Trying one sends its appearance to the preview service."
                    : "No recognised item IDs. Your Snapchat Closet may still contain items.")
                : "The file stays private. Results clear on reload.")}
          </p>
        </div>
      )}
      {mode === 1 && (
        <p className="small">
          Dates show the earliest matching backup still in Locker. Different
          colours appear separately.
        </p>
      )}
      {all.length > 0 && (
        <div className="closetFilters">
          <b>
            {rows.length} {rows.length === 1 ? "piece" : "pieces"}
          </b>
          <select
            aria-label="Filter closet"
            value={cat}
            onChange={(e) => {
              category(e.target.value);
              more(12);
            }}
          >
            <option value="">All categories</option>
            {pieces
              .filter((k) => all.some((r) => r.key === k))
              .map((k) => (
                <option key={k} value={k}>
                  {title(k)}
                </option>
              ))}
          </select>
        </div>
      )}
      {mode !== 2 && !all.length && (
        <p className="empty">
          {mode
            ? "No clothing in your backups yet."
            : "No recognised clothing on the connected avatar."}
        </p>
      )}
      <div className="items vaultGrid">
        {rows.slice(0, limit).map((row) => (
          <div
            className="tile"
            key={row.key + row.id + JSON.stringify(row.tones)}
          >
            <button className="pick" onClick={() => wear(row)}>
              {mode !== 2 ? (
                <div className={"crop " + row.key}>{preview(row)}</div>
              ) : (
                <div className="exportId">#{row.id}</div>
              )}
              <strong>{label(row.key, row.id)}</strong>
              <small>
                #{row.id} · {row.date || (mode === 0 ? "Wearing" : "Try on")}
              </small>
              <span className="closetDots">
                {[...new Set(Object.values(row.tones))].slice(0, 5).map((n) => (
                  <i key={n} style={{ background: hex(n) }} />
                ))}
              </span>
            </button>
          </div>
        ))}
      </div>
      {rows.length > limit && (
        <button className="round more" onClick={() => more(limit + 12)}>
          Show more
        </button>
      )}
    </section>
  );
}
