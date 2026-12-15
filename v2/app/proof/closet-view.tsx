// @ts-nocheck
import { useState, type ReactNode } from "react";
import {
  fromFit,
  unique,
  pieces,
  type Piece,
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
  preview,
  wear,
}: {
  preview: (row: Piece) => ReactNode;
  wear: (row: Piece) => void;
}) {
  const [mode, select] = useState(0),
    [cat, category] = useState(""),
    [limit, more] = useState(12);
  const all = [equipped, past][mode],
    rows = all.filter((r) => !cat || r.key === cat);
  function switchTo(i: number) {
    select(i);
    category("");
    more(12);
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
        {["Wearing", "Backups"].map((name, i) => (
          <button key={i} aria-pressed={mode === i} onClick={() => switchTo(i)}>
            {name}
          </button>
        ))}
      </div>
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
      {!all.length && (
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
              <div className={"crop " + row.key}>{preview(row)}</div>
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
