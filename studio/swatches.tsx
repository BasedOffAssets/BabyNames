import { useState } from "react";
import { live, request } from "./account";
import { palette, observed, paint, familyFor, visibleChange } from "./palette";
import { hex, canon, parts, change, type Fit } from "./model";

async function pixels(v: Fit) {
  const res = await request("photo", v, { rotation: "0" });
  const bitmap = await createImageBitmap(await res.blob());
  try {
    const c = document.createElement("canvas");
    c.width = bitmap.width;
    c.height = bitmap.height;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(bitmap, 0, 0);
    return ctx.getImageData(0, 0, c.width, c.height);
  } finally {
    bitmap.close();
  }
}
function Check({ before, after, k }: { before: Fit; after: Fit; k: string }) {
  const [status, set] = useState("");
  async function check() {
    set("Checking…");
    try {
      const a = await pixels(before),
        b = await pixels(after);
      if (a.width !== b.width || a.height !== b.height)
        throw Error("Preview sizes differ.");
      set(
        visibleChange(a.data, b.data, a.width, k)
          ? "Visible change in preview"
          : "No clear change in preview",
      );
    } catch (e) {
      set(e instanceof Error ? e.message : "Preview unavailable.");
    }
  }
  return (
    <div className="colourCheck">
      <button type="button" onClick={check} disabled={status === "Checking…"}>
        Check preview
      </button>
      <span role="status">
        {status || "Compare with your last colour. No save."}
      </span>
    </div>
  );
}
export function Swatches({
  k,
  v,
  previous,
  saved = [],
  locks,
  apply,
}: {
  k: string;
  v: Fit;
  previous?: Fit;
  saved?: {v: Fit}[];
  locks: string[];
  apply: (v: Fit, item?: string) => void;
}) {
  const [expand, show] = useState(false);
  const id = v[k];
  if (![...parts, "hat", "glasses"].includes(k)) return null;
  if (!(id >= 0) || (parts.includes(k) && v.outfit >= 0))
    return (
      <p className="small">Select a piece to see its available colours.</p>
    );
  const family = familyFor(live.version,k,id);
  const sets = palette(live.gender, live.version, k, id);
  const rows: { values: Fit; ink: string; info: string; variant?: number }[] =
    [];
  if (family)
    for (const [item, ink] of Object.entries(family)) {
      if (live.catalog[k]?.includes(+item))
        rows.push({
          values: { [k]: +item },
          ink,
          info: "Variant #" + item,
          variant: +item,
        });
    }
  for (const set of sets)
    rows.push({
      values: set.values,
      ink: hex(set.primary),
      info: set.default ? "Catalogue default" : "Catalogue",
    });
  const listed = rows.length;
  {
    const seen = new Set(rows.map((r) => canon(r.values)));
    for (const fit of [live.current, ...live.history.map((l) => l.v), ...saved.map(l=>l.v)]) {
      if (parts.includes(k) && fit.outfit >= 0) continue;
      const values = observed(fit, k, id),
        key = canon(values);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      rows.push({
        values,
        ink: hex(values[k + "_tone1"] ?? Object.values(values)[0]),
        info: "Avatar or saved look",
      });
    }
  }
  const exact = rows.findIndex((row) => row.variant == null &&
    Object.entries(row.values).every(([key, n]) => v[key] === n),
  );
  const selected = exact >= 0 ? exact : rows.findIndex(row=>row.variant===id);
  const different = previous
    ? Object.keys({ ...previous, ...v }).filter(
        (key) => previous[key] !== v[key],
      )
    : [];
  const comparable =
    previous &&
    different.length > 0 &&
    different.every((key) =>
      key.startsWith(k + "_tone") || (family && key === k && Object.hasOwn(family, previous[k])),
    );
  const visible = expand ? rows : rows.slice(0, 10);
  if (!expand && selected >= 10) visible[9] = rows[selected];
  return (
    <section className="itemColours" aria-label="Item colours">
      <div className="shadeHeading">
        <strong>Colours · #{id}</strong>
        {rows.length > 10 && (
          <button onClick={() => show(!expand)}>
            {expand ? "Show less" : "All " + rows.length + " colours"}
          </button>
        )}
      </div>
      {rows.length > 0 && (
        <div
          className={
            "shadeList" +
            (expand ? " spread" : rows.length <= 8 ? " short" : "")
          }
        >
          {visible.map((row) => {
            const active = row.variant != null ? row.variant===id : rows[selected] === row;
            const next =
              row.variant != null
                ? change(v, k, row.variant, locks)
                : paint(v, k, row.values, locks);
            const description =
              row.info + " · " + row.ink + " · " + (rows.indexOf(row) + 1);
            const inks = [...new Set(Object.values(row.values).map(hex))];
            return (
              <button
                key={row.info+canon(row.values)}
                title={description}
                aria-label={description}
                aria-pressed={active}
                disabled={active || next === v}
                onClick={() =>
                  apply(
                    next,
                    row.variant != null ? k + ":" + row.variant : undefined,
                  )
                }
              >
                <i
                  style={{
                    background:
                      row.variant || inks.length < 2
                        ? row.ink
                        : "linear-gradient(135deg," +
                          inks.map((ink,j)=>ink+" "+(100*j/inks.length)+"% "+(100*(j+1)/inks.length)+"%").join(",") + ")",
                  }}
                />
                <span>{row.ink.toUpperCase()}</span>
              </button>
            );
          })}
        </div>
      )}
      <p>
        {family
          ? listed+" preview-matched IDs. Swatches are approximate. Choose one to switch items."
          : listed
            ? "Bitmoji catalogue · " + listed + " sets for this item."
            : "No verified palette stored for this ID. Some pieces use fixed artwork."}
        {rows.length > listed
          ? " Also showing tones recorded with this ID. Check the preview for a visible change."
          : ""}
        {locks.includes(k)
          ? " Layer locked."
          : selected >= 0 && !family
            ? " " +
              rows[selected].info +
              " · " +
              rows[selected].ink.toUpperCase()
            : ""}
      </p>
      {parts.includes(k) && !family && live.version===5 && <details>
        <summary>Custom colours · experimental</summary>
        <p>Repaint all channels together. Check the preview before applying. Some items ignore custom tones.</p>
        <div className="inks21">{["faf8f2","222127","79838f","b48a62","be3141","007854","3366cc"].map(code=>{
          const values=Object.fromEntries(Array.from({length:k==="sock"?4:10},(_,i)=>[k+"_tone"+(i+1),parseInt(code,16)]));
          const next=paint(v,k,values,locks);
          return <button key={code} aria-pressed={Object.entries(values).every(([key,n])=>v[key]===n)} aria-label={"Try #"+code} style={{background:"#"+code}} disabled={next===v} onClick={()=>apply(next)}/>;
        })}</div>
      </details>}
      {comparable && (
        <Check
          key={canon(previous) + "/" + canon(v)}
          before={previous}
          after={v}
          k={k}
        />
      )}
    </section>
  );
}
