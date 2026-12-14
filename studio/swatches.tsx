import { useState } from "react";
import { live, request } from "./account";
import { palette, observed, paint, variants, visibleChange } from "./palette";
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
  locks,
  apply,
}: {
  k: string;
  v: Fit;
  previous?: Fit;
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
  const family =
    live.version === 5
      ? variants[k]?.find((group) => Object.hasOwn(group, id))
      : undefined;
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
  if (!family) {
    const seen = new Set(rows.map((r) => canon(r.values)));
    for (const fit of [live.current, ...live.history.map((l) => l.v)]) {
      if (parts.includes(k) && fit.outfit >= 0) continue;
      const values = observed(fit, k, id),
        key = canon(values);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      rows.push({
        values,
        ink: hex(values[k + "_tone1"] ?? Object.values(values)[0]),
        info: "Seen on avatar",
      });
    }
  }
  const selected = rows.findIndex((row) =>
    Object.entries(row.values).every(([key, n]) => v[key] === n),
  );
  const different = previous
    ? Object.keys({ ...previous, ...v }).filter(
        (key) => previous[key] !== v[key],
      )
    : [];
  const comparable =
    previous &&
    different.length > 0 &&
    different.every((key) =>
      family
        ? key === k && Object.hasOwn(family, previous[k])
        : key.startsWith(k + "_tone"),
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
            const active = rows[selected] === row;
            const next =
              row.variant != null
                ? change(v, k, row.variant, locks)
                : paint(v, k, row.values, locks);
            const description =
              row.info + " · " + row.ink + " · " + (rows.indexOf(row) + 1);
            const inks = [...new Set(Object.values(row.values).map(hex))];
            return (
              <button
                key={canon(row.values)}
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
                          row.ink +
                          " 65%," +
                          inks[1] +
                          " 65%)",
                  }}
                />
              </button>
            );
          })}
        </div>
      )}
      <p>
        {family
          ? "Preview-matched variants · choosing a colour switches the item ID."
          : listed
            ? "Bitmoji catalogue · " + listed + " sets for this item."
            : "No published palette found for this item."}
        {!family && rows.length > listed
          ? " Includes colours seen on your avatar."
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
