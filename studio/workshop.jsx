import {
  Camera,
  Columns3,
  BookOpen,
  Layers,
  ImagePlus,
  Landmark,
  Clapperboard,
  Shirt,
  Sticker,
} from "lucide-react";
import React, {
  useState as state,
  useEffect as effect,
  useRef as ref,
} from "react";
import {
  scene,
  create,
  download,
  assets,
  render,
  pdf,
  image,
  localPhoto,
  project,
  flush,
  sets,
  products,
  transitions,
  lenticular,
  frame,
  movie,
} from "./printshop";
import { live } from "./account";
import { src, label, change, names, hex, canon } from "./model";
import { Art } from "./art";
import { palette, paint } from "./palette";
import { describe, distance, region, rgb } from "./vision";
export const tools = [
  "Photoshoot",
  "Fit Wall",
  "Magazine",
  "Double Take",
  "Recreate",
  "Exhibition",
  "Motion Cut",
  "Merch",
  "Moodboard",
];
const subtitles = [
  "Stage a portrait",
  "Style three looks",
  "Publish an issue",
  "Flip a foil print",
  "Match a reference",
  "Curate your room",
  "Cut a look film",
  "Print on objects",
  "Collect inspiration",
];
const icons = [
  Camera,
  Columns3,
  BookOpen,
  Layers,
  ImagePlus,
  Landmark,
  Clapperboard,
  Shirt,
  Sticker,
];
const accents = [
  "#99e3ff",
  "#ffeb47",
  "#ff9f7c",
  "#c9b4ff",
  "#bbed97",
  "#ffcf81",
  "#f7aadb",
  "#90e5d7",
  "#e7e3d6",
];
const key = (n) => "L7/" + live.style + "/" + n;
function Switch({ title, list, value, set }) {
  return (
    <label>
      {title}
      <select
        aria-label={title}
        value={value}
        onChange={(e) => set(+e.target.value)}
      >
        {list.map((l, i) => (
          <option key={i} value={i}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}
function Range({ title, value, min = 0, max = 100, set }) {
  return (
    <label>
      {title} <small>{value}</small>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => set(+e.target.value)}
      />
    </label>
  );
}
function LookSelect({ list, value, set, title = "Look" }) {
  return (
    <Switch
      title={title}
      list={["Selected", ...list.map((l) => l.name)]}
      value={list.findIndex((l) => canon(l.v) === canon(value)) + 1}
      set={(i) => i && set(list[i - 1].v)}
    />
  );
}
const layers = [
  "top",
  "bottom",
  "footwear",
  "outerwear",
  "hat",
  "glasses",
  "sock",
  "outfit",
];
function Wall({ list, all, s, p, patch, wear }) {
  const [slot, pick] = state(0),
    [category, cat] = state(0),
    [linked, link] = state(false),
    [q, search] = state(""),
    [limit, more] = state(24),
    [zoom, zoomIn] = state(0);
  const k = layers[category],
    fits = p.stack,
    items = (all[k] || []).filter((n) =>
      (label(k, n) + " " + n).toLowerCase().includes(q.toLowerCase()),
    );
  function edit(id, target = slot) {
    patch({
      stack: fits.map((f, i) =>
        linked || target === i ? change(f, k, id, s.locks) : f,
      ),
    });
  }
  function swap(i) {
    const a = fits.slice();
    [a[slot], a[i]] = [a[i], a[slot]];
    patch({ stack: a });
    pick(i);
  }
  return (
    <>
      <div className="mirrors">
        {fits.map((f, i) => (
          <div
            key={i}
            className={i === slot ? "chosen" : ""}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const donor = e.dataTransfer.getData("application/x-source");
              if (["0", "1", "2"].includes(donor)) {
                const id = fits[+donor][k];
                if (id >= 0) edit(id, i);
                return;
              }
              const t = e.dataTransfer.getData("application/x-mirror");
              if (t && items.includes(+t)) edit(+t, i);
            }}
          >
            <button
              className="reflect"
              draggable
              onDragStart={(e) =>
                e.dataTransfer.setData("application/x-source", String(i))
              }
              aria-label={"Mirror " + (i + 1)}
              onClick={() => pick(i)}
              style={{
                "--m": accents[i],
                "--z": 1 + zoom / 50,
                "--origin": [
                  "51%",
                  "71%",
                  "92%",
                  "51%",
                  "14%",
                  "23%",
                  "86%",
                  "50%",
                ][category],
              }}
            >
              <Art v={f} eager />
              <b>0{i + 1}</b>
            </button>
            <button onClick={() => (i === slot ? wear(f) : swap(i))}>
              {slot === i ? "Try on ↗" : "Swap"}
            </button>
          </div>
        ))}
      </div>
      <div className="panel7">
        <LookSelect
          title={"Mirror 0" + (slot + 1)}
          list={list}
          value={fits[slot]}
          set={(v) =>
            patch({ stack: fits.map((f, i) => (slot === i ? v : f)) })
          }
        />
        <Switch
          title="Piece"
          list={layers.map((x) => names[x])}
          value={category}
          set={(i) => {
            cat(i);
            search("");
            more(24);
          }}
        />
        <Range title="Zoom" value={zoom} set={zoomIn} />
        <button aria-pressed={linked} onClick={() => link(!linked)}>
          {linked ? "Editing all three" : "Link all mirrors"}
        </button>
        <button
          disabled={fits[slot][k] == null}
          onClick={() =>
            patch({
              stack: fits.map((f) => change(f, k, fits[slot][k], s.locks)),
            })
          }
        >
          Copy layer to all
        </button>
        <input
          type="search"
          aria-label="Find piece"
          placeholder="Name or item number"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <p>
          Tap a mirror, then a piece. Drag a piece onto a mirror, or drag
          between mirrors to copy the selected layer. Save project keeps all
          three together. Locked layers stay in place.
        </p>
      </div>
      <div className="pieces7">
        {items.slice(0, limit).map((n) => (
          <button
            draggable
            onDragStart={(e) =>
              e.dataTransfer.setData("application/x-mirror", String(n))
            }
            aria-pressed={fits[slot][k] === n}
            key={n}
            onClick={() => edit(n)}
          >
            <div className={"crop " + k}>
              <Art
                v={change(
                  k === "top"
                    ? change(fits[slot], "outerwear", -1)
                    : fits[slot],
                  k,
                  n,
                )}
              />
            </div>
            {label(k, n)}
          </button>
        ))}
      </div>
      {limit < items.length && (
        <button onClick={() => more(limit + 24)}>More pieces</button>
      )}
    </>
  );
}
function Gallery({ p, list, patch, wear, notify }) {
  const [slot, choose] = state(0),
    [move, drag] = state(false);
  return (
    <>
      <div
        className={"museum7 floor" + p.floor}
        style={{ "--light": p.color }}
        onPointerMove={(e) => {
          if (!move || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
          const r = e.currentTarget.getBoundingClientRect();
          patch({
            positions: p.positions.map((a, i) =>
              i === slot
                ? [
                    Math.min(
                      82,
                      Math.max(18, (100 * (e.clientX - r.x)) / r.width),
                    ),
                    Math.min(
                      73,
                      Math.max(29, (100 * (e.clientY - r.y)) / r.height),
                    ),
                  ]
                : a,
            ),
          });
        }}
        onLostPointerCapture={() => drag(false)}
      >
        {p.stack.map((f, i) => (
          <button
            key={i}
            aria-label={"Exhibit " + (i + 1)}
            aria-pressed={slot === i}
            className={"ex" + p.frames[i]}
            style={{
              left: p.positions[i][0] + "%",
              top: p.positions[i][1] + "%",
            }}
            onPointerDown={(e) => {
              e.currentTarget.parentElement.setPointerCapture(e.pointerId);
              choose(i);
              drag(true);
            }}
            onClick={() => choose(i)}
          >
            {p.artwork?.[i] ? (
              <img className="art" src={p.artwork[i]} alt="Exhibition print" />
            ) : (
              <Art v={f} eager />
            )}
            <small>0{i + 1}　/　LKR</small>
          </button>
        ))}
      </div>
      <div className="panel7">
        <LookSelect
          title={"Exhibit 0" + (slot + 1)}
          list={list}
          value={p.stack[slot]}
          set={(f) =>
            patch({ stack: p.stack.map((a, i) => (i === slot ? f : a)) })
          }
        />
        <Switch
          title="Display"
          list={["Framed print", "Glass case", "Mannequin"]}
          value={p.frames[slot]}
          set={(n) =>
            patch({ frames: p.frames.map((f, i) => (i === slot ? n : f)) })
          }
        />
        <Switch
          title="Floor"
          list={["Walnut", "Concrete", "Checker"]}
          value={p.floor}
          set={(floor) => patch({ floor })}
        />
        <label>
          Spotlight
          <input
            type="color"
            value={p.color}
            onChange={(e) => patch({ color: e.target.value })}
          />
        </label>
        <label>
          Hang a local print
          <input
            type="file"
            accept="image/*"
            onChange={async (e) => {
              try {
                patch({
                  artwork: {
                    ...p.artwork,
                    [slot]: await localPhoto(e.target.files[0]),
                  },
                });
              } catch (e) {
                notify(e.message);
              }
            }}
          />
        </label>
        {p.artwork?.[slot] ? (
          <button
            onClick={() => patch({ artwork: { ...p.artwork, [slot]: null } })}
          >
            Remove print
          </button>
        ) : (
          <button onClick={() => wear(p.stack[slot])}>
            Wear display 0{slot + 1} ↗
          </button>
        )}
        <p>
          Drag the exhibits around the room. Pick a saved look or card for each
          display.
        </p>
      </div>
    </>
  );
}
function Recreate({ s, all, p, patch, wear, notify }) {
  const [slot, choose] = state(0),
    [busy, work] = state(false),
    [results, rank] = state([]),
    [box, select] = state(region("top"));
  const k = layers[slot],
    canvas = ref(),
    gesture = ref(),
    stopped = ref(false);
  effect(
    () => () => {
      stopped.current = true;
    },
    [],
  );
  effect(() => {
    if (!p.photo) return;
    let disposed = false;
    image(p.photo).then((img) => {
      if (disposed) return;
      const c = canvas.current;
      c.width = img.width;
      c.height = img.height;
      c.getContext("2d").drawImage(img, 0, 0);
    });
    return () => {
      disposed = true;
    };
  }, [p.photo]);
  const pt = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    return [
      Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)),
      Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)),
    ];
  };
  async function find() {
    work(true);
    rank([]);
    try {
      const target = describe(canvas.current, box),
        pool = (all[k] || []).filter((n) => n >= 0);
      if (!target.colours.length) throw Error();
      const scores = pool
        .map((id) => {
          let variants = palette(live.gender, live.version, k, id)
            .map((a) => ({
              ...a,
              d: distance(rgb(hex(a.primary)), rgb(target.colours[0])),
            }))
            .sort((a, b) => a.d - b.d);
          let f = change(p.fit, k, id, s.locks);
          if (f === p.fit) return { id, f, d: Infinity };
          if (variants.length) f = paint(f, k, variants[0].values, s.locks);
          return { id, f, d: variants[0]?.d ?? 22000 };
        })
        .filter((a) => Number.isFinite(a.d) && a.f[k] === a.id)
        .sort((a, b) => a.d - b.d)
        .slice(0, 12);
      let found = [];
      for (let i = 0; i < scores.length; i += 2) {
        if (stopped.current) return;
        notify("Checking " + (i + 1) + " / " + scores.length);
        await Promise.all(
          scores.slice(i, i + 2).map(async (a) => {
            try {
              const img = await image(
                k === "top" ? change(a.f, "outerwear", -1) : a.f,
              );
              const d = describe(img, region(k));
              if (d.colours.length)
                found.push({ ...a, score: a.d + distance(target.vec, d.vec) });
            } catch {}
          }),
        );
      }
      if (stopped.current) return;
      rank(found.sort((a, b) => a.score - b.score).slice(0, 5));
      notify(
        found.length
          ? "Approximate matches · Pick one to add it to the outfit."
          : "No matches available. Check locks and previews.",
      );
    } catch {
      notify("Select a larger region of clothing.");
    } finally {
      work(false);
    }
  }
  return (
    <>
      <div className="pair7">
        <div className="ref7">
          {p.photo ? (
            <div style={{ position: "relative" }}>
              <canvas
                ref={canvas}
                onPointerDown={(e) => {
                  gesture.current = pt(e);
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={(e) => {
                  if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                  const [x, y] = gesture.current,
                    [a, b] = pt(e);
                  select([
                    Math.min(x, a),
                    Math.min(y, b),
                    Math.max(x, a),
                    Math.max(y, b),
                  ]);
                  rank([]);
                }}
              />
              <i
                style={{
                  left: box[0] * 100 + "%",
                  top: box[1] * 100 + "%",
                  width: (box[2] - box[0]) * 100 + "%",
                  height: (box[3] - box[1]) * 100 + "%",
                }}
              />
            </div>
          ) : (
            <p>Add a photo, then draw around one garment at a time.</p>
          )}
        </div>
        <div className="reflect">
          <Art v={p.fit} eager />
        </div>
      </div>
      <fieldset disabled={busy} className="panel7">
        <label>
          Local reference
          <input
            type="file"
            accept="image/*"
            onChange={async (e) => {
              try {
                patch({ photo: await localPhoto(e.target.files[0]) });
                rank([]);
              } catch (e) {
                notify(e.message);
              }
            }}
          />
        </label>
        <Switch
          title="Match"
          list={layers.map((x) => names[x])}
          value={slot}
          set={(n) => {
            choose(n);
            select(region(layers[n]));
            rank([]);
          }}
        />
        <button disabled={!p.photo} onClick={find}>
          Match selected region
        </button>
        <button onClick={() => wear(p.fit)}>Try complete outfit ↗</button>
        <p>
          Your photo stays here. Colour and shape narrow the search to up to 12
          catalogue previews per region.
        </p>
      </fieldset>
      <div className="pieces7">
        {results.map((r) => (
          <button key={r.id} onClick={() => patch({ fit: r.f })}>
            <div className={"crop " + k}>
              <Art v={r.f} />
            </div>
            {label(k, r.id)}
          </button>
        ))}
      </div>
    </>
  );
}
function Editor({ p, patch, list, wear, notify, run, busy, switchTo }) {
  const c = ref(),
    cache = ref(),
    drag = ref(),
    [tool, setTool] = state(-1),
    [wipe, setWipe] = state(48),
    [brush, mask] = state(false),
    [radius, size] = state(22),
    [play, preview] = state(false),
    [ready, loaded] = state(false);
  const foil = p.kind === "Double Take",
    cut = p.kind === "Motion Cut",
    board = p.kind === "Moodboard",
    mag = p.kind === "Magazine",
    merch = p.kind === "Merch",
    multi = cut || foil,
    layer = p.layers[tool];
  function update(data) {
    patch({
      layers: p.layers.map((l, j) => (j === tool ? { ...l, ...data } : l)),
    });
  }
  function add(data) {
    setTool(p.layers.length);
    patch({
      layers: [
        ...p.layers,
        { x: 360, y: 436, size: 68, color: p.ink, angle: 0, ...data },
      ],
    });
  }
  const reference = [
    p.photo,
    p.fit,
    p.angle,
    ...p.layers.map((l) => l.photo || l.fit),
    ...p.stack,
  ];
  const [maps, setMaps] = state(),
    [retry, reload] = state(0);
  const previous = ref([]),
    version = ref(0);
  if (
    previous.current.length !== reference.length ||
    reference.some((a, i) => previous.current[i] !== a)
  ) {
    previous.current = reference;
    version.current++;
  }
  const rev = version.current;
  effect(() => {
    let stale = false;
    loaded(false);
    preview(false);
    const timer = setTimeout(async () => {
      try {
        const m = await assets(p);
        if (multi)
          for (let f of p.stack) {
            if (stale) return;
            m.set(f, await image(f, p.angle));
          }
        if (!stale) {
          m.version = rev;
          setMaps(m);
          loaded(true);
          notify("");
        }
      } catch {
        if (!stale) notify("Artwork unavailable. Choose another fit or retry.");
      }
    }, 60);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [rev, retry]);
  effect(() => {
    if (!ready || maps?.version !== rev) return;
    if (multi) {
      cache.current = p.stack.map((f) => {
        let canvas = create();
        render(canvas, p, maps, maps.get(f));
        return canvas;
      });
      if (!foil) frame(c.current, cache.current, 0, 0, 4);
    } else render(c.current, p, maps);
  }, [p, ready, maps]);
  effect(() => {
    if (foil && ready && maps?.version === rev)
      lenticular(c.current, cache.current, wipe);
  }, [wipe, ready, p]);
  effect(() => {
    if (!play || !ready) return;
    let id,
      last = performance.now();
    function show(t) {
      let pos = (t - last) / 1000 / p.seconds;
      if (foil) setWipe(50 - 50 * Math.cos(pos * Math.PI));
      else
        frame(
          c.current,
          cache.current,
          Math.floor(pos) % p.stack.length,
          pos % 1,
          p.transition,
        );
      id = requestAnimationFrame(show);
    }
    id = requestAnimationFrame(show);
    return () => cancelAnimationFrame(id);
  }, [play, ready, p.transition, p.seconds]);
  function move(e) {
    const r = e.currentTarget.getBoundingClientRect(),
      x = Math.round(((e.clientX - r.x) * 720) / r.width),
      y = Math.round(((e.clientY - r.y) * 900) / r.height);
    if (foil) {
      preview(false);
      setWipe(Math.round(Math.max(0, Math.min(100, x / 7.2))));
      return;
    }
    if (brush && p.photo) {
      patch({ strokes: [...p.strokes.slice(-1499), [x, y, radius]] });
      return;
    }
    const item = drag.current;
    if (item >= 0)
      patch({
        layers: p.layers.map((l, j) => (item === j ? { ...l, x, y } : l)),
      });
    else if (!board) patch({ x, y });
  }
  function press(e) {
    e.currentTarget.setPointerCapture(e.pointerId);
    const r = e.currentTarget.getBoundingClientRect(),
      x = ((e.clientX - r.x) * 720) / r.width,
      y = ((e.clientY - r.top) * 900) / r.height;
    let j = p.layers.findLastIndex(
      (l) =>
        Math.abs(x - l.x) <
          (l.text && l.text !== "■"
            ? Math.min(300, l.text.length * l.size * 0.3)
            : l.size * 0.48) && Math.abs(y - l.y) < l.size * 0.55,
    );
    drag.current = j;
    setTool(j);
    move(e);
  }
  const range = (id, title, min = 0, max = 100) => (
    <Range
      title={title}
      value={p[id]}
      min={min}
      max={max}
      set={(v) => patch({ [id]: v })}
    />
  );
  async function upload(e, asLayer) {
    const input = e.target;
    try {
      const photo = await localPhoto(input.files[0]);
      if (asLayer) add({ photo, size: 350 });
      else patch({ photo, strokes: [] });
    } catch (err) {
      notify(err.message);
    }
    input.value = "";
  }
  async function png() {
    const out = multi ? c.current : create(1440, 1800);
    if (!multi) render(out, p, maps);
    const blob = await new Promise((ok) => out.toBlob(ok));
    download(blob, p.kind + ".png");
  }
  async function film(signal) {
    preview(false);
    await movie(
      cache.current,
      p,
      signal,
      (n) => notify("Recording " + n + "% · Keep this tab visible"),
      foil,
    );
    notify(signal.aborted ? "Cancelled" : "Video exported");
  }
  const colours = (
    <>
      <label>
        Paper / tint
        <input
          type="color"
          value={p.color}
          onChange={(e) => patch({ color: e.target.value })}
        />
      </label>
      <label>
        Ink
        <input
          type="color"
          value={p.ink}
          onChange={(e) => patch({ ink: e.target.value })}
        />
      </label>
    </>
  );
  return (
    <div className="layout7">
      <div className="output7">
        <canvas
          ref={c}
          width="720"
          height="900"
          style={{ opacity: ready ? 1 : 0.25 }}
          onPointerDown={press}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e);
          }}
        />
        {foil && (
          <Range
            title="Tilt"
            value={Math.round(wipe)}
            set={(x) => {
              preview(false);
              setWipe(x);
            }}
          />
        )}
        <div className="row7">
          {!ready && (
            <button onClick={() => reload(retry + 1)}>Retry artwork</button>
          )}
          {multi && (
            <button disabled={!ready} onClick={() => preview(!play)}>
              {play ? "Pause" : "Play"}
            </button>
          )}
          <button disabled={!ready || busy} onClick={() => run(png)}>
            Save PNG ↓
          </button>
          {multi && (
            <button disabled={busy || !ready} onClick={() => run(film)}>
              Export video
            </button>
          )}
          {p.kind === "Photoshoot" && (
            <button
              disabled={!ready}
              onClick={() => switchTo("Magazine", c.current.toDataURL())}
            >
              {busy ? "Working…" : "To magazine ↗"}
            </button>
          )}
        </div>
      </div>
      <section className="options7">
        <p>
          {foil
            ? "Drag across the print to reveal the second outfit."
            : board
              ? "Add elements, then drag them around the paper. Select a look to wear it."
              : cut
                ? "Arrange your looks in playback order."
                : "Drag the avatar or a layer on the print to reposition it."}
        </p>
        {multi
          ? p.stack.map((f, i) => (
              <div key={i} className="row7">
                <LookSelect
                  title={"Frame 0" + (i + 1)}
                  list={list}
                  value={f}
                  set={(v) =>
                    patch({ stack: p.stack.map((a, j) => (i === j ? v : a)) })
                  }
                />
                {cut && p.stack.length > 2 && (
                  <button
                    onClick={() =>
                      patch({ stack: p.stack.filter((_, j) => i !== j) })
                    }
                  >
                    Remove
                  </button>
                )}
              </div>
            ))
          : !board &&
            !p.flat && (
              <LookSelect
                list={list}
                value={p.fit}
                set={(fit) => patch({ fit })}
              />
            )}
        {cut && (
          <>
            <div className="row7">
              {p.stack.length < 8 && (
                <button
                  onClick={() => patch({ stack: [...p.stack, list[0].v] })}
                >
                  + Frame
                </button>
              )}
              <Switch
                title="Cut"
                value={p.transition}
                list={transitions}
                set={(transition) => patch({ transition })}
              />
            </div>
            <label>
              Optional audio for export
              <input
                type="file"
                accept="audio/*"
                onChange={(e) => {
                  const audio = e.target.files[0];
                  if (audio?.size > 12000000)
                    return notify("Choose audio under 12 MB");
                  patch({ audio });
                }}
              />
            </label>
          </>
        )}
        {multi && range("seconds", "Seconds per look", 1, 5)}
        {merch && (
          <div className="row7">
            <Switch
              title="Object"
              list={products}
              value={p.product}
              set={(product) => patch({ product })}
            />
            <Switch
              title="Finish"
              list={["Matte", "Woven", "Iridescent"]}
              value={p.finish}
              set={(finish) => patch({ finish })}
            />
          </div>
        )}
        {!board && (
          <>
            <div className="row7">
              <label>
                Title
                <input
                  maxLength={34}
                  value={p.title}
                  onChange={(e) => patch({ title: e.target.value })}
                />
              </label>
              {!merch && (
                <Switch
                  title="Layout"
                  value={p.layout}
                  list={[
                    "Masthead",
                    ...(mag ? ["Four up"] : ["Oversize"]),
                    "Lower title",
                  ]}
                  set={(layout) => patch({ layout })}
                />
              )}
            </div>
            {!merch && (
              <label>
                Caption
                <input
                  maxLength={72}
                  value={p.caption}
                  onChange={(e) => patch({ caption: e.target.value })}
                />
              </label>
            )}
          </>
        )}
        <div className="row7">{colours}</div>
        {!board && !p.flat && (
          <div className="row7">
            <Switch
              title="View"
              list={Array.from({ length: 8 }, (_, i) =>
                i ? "Turn " + i : "Front",
              )}
              value={p.angle}
              set={(angle) => patch({ angle })}
            />
            {range("scale", "Size", 24, 190)}
          </div>
        )}
        {!mag && !board && !merch && (
          <>
            <Switch
              title="Set"
              list={sets}
              value={p.scene}
              set={(scene) => patch({ scene, photo: null, strokes: [] })}
            />
            <div className="row7">
              {range("flash", "Exposure", 55, 165)}
              {range("warmth", "Warmth")}
              {range("grain", "Grain")}
              {range("shadow", "Shadow", 0, 180)}
              {range("reflection", "Reflection")}
              {range("blur", "Set blur", 0, 20)}
            </div>
            <label>
              Custom background
              <input
                type="file"
                accept="image/*"
                onChange={(e) => upload(e, false)}
              />
            </label>
            {p.photo && (
              <>
                <div className="row7">
                  <button aria-pressed={brush} onClick={() => mask(!brush)}>
                    Brush foreground
                  </button>
                </div>
                {brush && (
                  <Range
                    title="Brush size"
                    value={radius}
                    min={4}
                    max={90}
                    set={size}
                  />
                )}
                <div className="row7">
                  <button onClick={() => patch({ strokes: [] })}>
                    Clear mask
                  </button>
                  <button
                    onClick={() => {
                      mask(false);
                      patch({ photo: null, strokes: [] });
                    }}
                  >
                    Remove photo
                  </button>
                </div>
              </>
            )}
          </>
        )}
        {!merch && !multi && (
          <>
            <h3>Layers</h3>
            <div className="row7">
              <button onClick={() => add({ text: "LOCKER" })}>+ Type</button>
              <button onClick={() => add({ text: "✦", size: 145 })}>
                + Sticker
              </button>
              <button
                onClick={() => add({ text: "■", color: "#fa6940", size: 110 })}
              >
                + Swatch
              </button>
              <Switch
                title="Add look"
                value={0}
                list={["Choose…", ...list.map((l) => l.name)]}
                set={(i) => i && add({ fit: list[i - 1].v, size: 420 })}
              />
            </div>
            <label>
              Photo layer
              <input
                type="file"
                accept="image/*"
                onChange={(e) => upload(e, true)}
              />
            </label>
            {p.layers.length > 0 && (
              <Switch
                title="Edit layer"
                list={[
                  "Base",
                  ...p.layers.map(
                    (l, i) =>
                      i +
                      1 +
                      " · " +
                      (l.text || (l.photo ? "Photo" : "Outfit")),
                  ),
                ]}
                value={tool + 1}
                set={(j) => setTool(j - 1)}
              />
            )}
            {layer && (
              <>
                <div className="row7">
                  {layer.text != null && (
                    <>
                      <label>
                        Text
                        <input
                          value={layer.text}
                          maxLength={60}
                          onChange={(e) => update({ text: e.target.value })}
                        />
                      </label>
                      <input
                        aria-label="Layer colour"
                        type="color"
                        value={layer.color}
                        onChange={(e) => update({ color: e.target.value })}
                      />
                    </>
                  )}
                </div>
                <div className="row7">
                  <Range
                    title="Layer size"
                    min={16}
                    max={layer.text ? 280 : 1100}
                    value={layer.size}
                    set={(size) => update({ size })}
                  />
                  <Range
                    title="Angle"
                    min={-180}
                    max={180}
                    value={layer.angle}
                    set={(angle) => update({ angle })}
                  />
                </div>
                <div className="row7">
                  {layer.fit && (
                    <button onClick={() => wear(layer.fit)}>Wear look</button>
                  )}
                  <button
                    onClick={() => {
                      patch({
                        layers: [
                          ...p.layers.filter((_, i) => i !== tool),
                          layer,
                        ],
                      });
                      setTool(p.layers.length - 1);
                    }}
                  >
                    Bring forward
                  </button>
                  <button
                    onClick={() => {
                      patch({ layers: p.layers.filter((_, i) => i !== tool) });
                      setTool(-1);
                    }}
                  >
                    Delete layer
                  </button>
                </div>
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}
function fresh(kind, list) {
  let board = kind === "Moodboard";
  return {
    kind,
    fit: list[0].v,
    stack: list.slice(0, kind === "Double Take" ? 2 : 3).map((l) => l.v),
    positions: [
      [19, 50],
      [50, 46],
      [81, 50],
    ],
    frames: [0, 2, 1],
    floor: 0,
    title: kind === "Merch" ? "LKR®" : "AFTER HOURS",
    caption: "LOCKER   /   PRIVATE EDITION",
    page: 0,
    scene: 2,
    angle: 0,
    x: 360,
    y: kind === "Merch" ? 450 : 483,
    layout: 0,
    color: board ? "#ebe7db" : kind === "Magazine" ? "#ff7755" : "#b9d7ff",
    ink: board || kind === "Merch" ? "#16161a" : "#fffaf0",
    scale: 100,
    flash: 100,
    shadow: 94,
    reflection: 0,
    blur: 0,
    warmth: 0,
    grain: 9,
    product: 0,
    finish: 0,
    seconds: 2,
    transition: 0,
    strokes: [],
    layers: board
      ? [
          { x: 255, y: 452, size: 605, fit: list[0].v, angle: -7 },
          {
            text: "MOOD  /  01",
            x: 383,
            y: 136,
            size: 83,
            color: "#161619",
            angle: 3,
          },
          { text: "✳", x: 535, y: 555, size: 201, color: "#fd683d", angle: 12 },
        ]
      : [],
  };
}
export function Bench({ open, revision, compact = false }) {
  const [last, set] = state([]);
  effect(() => {
    try {
      set(
        JSON.parse(localStorage.getItem(key("recent")) || "[]").filter((n) =>
          tools.includes(n),
        ),
      );
    } catch {}
  }, [revision]);
  return (
    <section className={"bench7 " + (compact ? "compact7" : "")}>
      <div className="line7">
        <h2>
          {compact ? "Make something" : "The workbench"}
          <span>.</span>
        </h2>
        <small>07　/　LOCKER</small>
      </div>
      {!!last.length && (
        <div className="row7">
          <small>Continue</small>
          {last.map((n) => (
            <button key={n} onClick={() => open(n)}>
              {n} ↗
            </button>
          ))}
        </div>
      )}
      <div className="jobs7">
        {tools.map((n, i) => (
          <button
            key={n}
            style={{ "--paper": accents[i] }}
            onClick={() => open(n)}
          >
            <span>0{i + 1}　 /　LKR</span>
            <i aria-hidden="true">
              {React.createElement(icons[i], { strokeWidth: 1.7 })}
            </i>
            <strong>{n}</strong>
            <small>{subtitles[i]} ↗</small>
          </button>
        ))}
      </div>
    </section>
  );
}
export function Workshop({
  name,
  open,
  close,
  s,
  picks,
  current,
  all,
  restore,
  initial,
}) {
  const dialog = ref(),
    [doc, set] = state(null),
    [page, num] = state(0),
    [busy, work] = state(false),
    [msg, notify] = state(""),
    controller = ref(),
    [dirty, mark] = state(false);
  const [wall, loadWall] = state([]);
  const seen = new Set();
  const list = [
    { ...current, name: "Current look" },
    ...wall,
    ...s.saved,
    ...picks,
    ...s.cards,
  ].filter((l) => {
    if (!l?.v || seen.has(canon(l.v))) return false;
    seen.add(canon(l.v));
    return true;
  });
  while (list.length < 3) list.push(current);
  const p = doc?.[page],
    mag = name === "Magazine";
  const undo = ref([]),
    redo = ref([]),
    last = ref(0);
  function remember() {
    undo.current.push({ doc, page });
    if (undo.current.length > 25) undo.current.shift();
    redo.current = [];
    last.current = -Infinity;
    mark(true);
  }
  function patch(data) {
    const now = performance.now();
    if (!undo.current.length || now - last.current > 350) remember();
    last.current = now;
    redo.current = [];
    mark(true);
    set((d) => d.map((x, i) => (i === page ? { ...x, ...data } : x)));
  }
  function step(from, to) {
    if (!from.current.length) return;
    to.current.push({ doc, page });
    const next = from.current.pop();
    set(next.doc);
    num(next.page);
    mark(true);
    last.current = -Infinity;
  }
  function resetHistory() {
    undo.current = [];
    redo.current = [];
  }
  effect(() => {
    if (!dirty) return;
    const guard = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty]);
  function leave() {
    return !dirty || confirm("Leave without saving your latest changes?");
  }
  function exit() {
    if (leave()) {
      controller.current?.abort();
      close();
    }
  }
  function wear(f) {
    if (leave()) {
      close();
      restore({ name: "Workshop", v: f, color: p.color });
    }
  }
  function recent(remove = false) {
    try {
      const id = key("recent"),
        a = JSON.parse(localStorage.getItem(id) || "[]").filter(
          (n) => n !== name,
        );
      localStorage.setItem(
        id,
        JSON.stringify(remove ? a : [name, ...a].slice(0, 9)),
      );
    } catch {}
  }
  effect(() => {
    let live = true;
    const el = dialog.current;
    el.showModal();
    if (name !== "Fit Wall")
      project(key("Fit Wall"))
        .then((saved) => {
          if (live && saved?.[0]?.stack)
            loadWall(
              saved[0].stack.map((v, i) => ({
                v,
                name: "Fit Wall / 0" + (i + 1),
              })),
            );
        })
        .catch(() => {});
    project(key(name))
      .catch(() => {
        notify("Device storage unavailable. Export before leaving.");
      })
      .then((d) => {
        if (!live) return;
        const pages = Array.isArray(d) && d.length ? d : (initial ? [] : [fresh(name, list)]);
        if (initial && pages.length >= 16) {
          notify("Magazine full. Remove a page and save before adding another photo.");
          set(pages);
          return;
        }
        if (initial) {
          pages.push({
            ...fresh(name, list),
            title: "",
            page: pages.length,
            photo: initial,
            flat: true,
            layout: 2,
          });
          num(pages.length - 1);
          mark(true);
        }
        set(pages);
      });
    return () => {
      live = false;
      el.close();
      controller.current?.abort();
      flush();
    };
  }, []);
  async function run(fn) {
    if (busy) return;
    controller.current = new AbortController();
    work(true);
    notify("");
    try {
      await fn(controller.current.signal);
    } catch (e) {
      notify(
        e.message ||
          "Could not finish. Check your preview and browser storage.",
      );
    } finally {
      work(false);
    }
  }
  function save() {
    run(async () => {
      await project(key(name), doc);
      recent();
      mark(false);
      notify("Project saved on this device.");
    });
  }
  async function book(signal) {
    const pages = [];
    for (const a of doc) {
      if (signal.aborted) return;
      notify("Printing page " + (pages.length + 1));
      const c = create(1440, 1800);
      render(c, a, await assets(a));
      const b = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.93));
      pages.push(new Uint8Array(await b.arrayBuffer()));
    }
    download(pdf(pages), "Issue.pdf");
    notify("Issue exported");
  }
  const props = {
    p,
    patch,
    list,
    s,
    all,
    notify,
    run,
    busy,
    wear,
    switchTo: (n, data) => {
      if (leave()) open(n, data);
    },
  };
  return (
    <dialog
      aria-label={name}
      ref={dialog}
      className="work7"
      style={{ "--paper": accents[tools.indexOf(name)] }}
      onCancel={(e) => {
        e.preventDefault();
        exit();
      }}
    >
      <div className="top7">
        <strong>{name}</strong>
        <button disabled={busy || !p} onClick={save}>
          {dirty ? "Save project •" : "Save project"}
        </button>
        <button aria-label="Close workshop" onClick={exit}>
          ✕
        </button>
      </div>
      {msg && (
        <p role="status" className="msg7">
          {msg}
        </p>
      )}
      {p && (
        <>
          <fieldset disabled={busy}>
            <div className="row7 undo7">
              <button
                disabled={!undo.current.length}
                onClick={() => step(undo, redo)}
              >
                ↶ Undo
              </button>
              <button
                disabled={!redo.current.length}
                onClick={() => step(redo, undo)}
              >
                ↷ Redo
              </button>
              <small>DEVICE DRAFT</small>
            </div>
            {mag && (
              <div className="row7">
                {doc.map((_, i) => (
                  <button
                    key={i}
                    aria-pressed={page === i}
                    onClick={() => { last.current = -Infinity; num(i); }}
                  >
                    P.{i + 1}
                  </button>
                ))}
                <button
                  disabled={doc.length >= 16}
                  onClick={() => {
                    remember();
                    set([
                      ...doc,
                      {
                        ...fresh(name, list),
                        title: "ISSUE 07",
                        page: doc.length,
                      },
                    ]);
                    num(doc.length);
                    mark(true);
                  }}
                >
                  + Page
                </button>
                {doc.length > 1 && (
                  <button
                    onClick={() => {
                      remember();
                      set(
                        doc
                          .filter((_, i) => i !== page)
                          .map((a, i) => ({ ...a, page: i })),
                      );
                      num(Math.max(0, page - 1));
                      mark(true);
                    }}
                  >
                    Remove page
                  </button>
                )}
                <button onClick={() => run(book)}>Export PDF ↓</button>
              </div>
            )}
            {name === "Fit Wall" ? (
              <Wall {...props} />
            ) : name === "Exhibition" ? (
              <Gallery {...props} />
            ) : name === "Recreate" ? (
              <Recreate {...props} />
            ) : (
              <Editor key={page} {...props} />
            )}
            <div className="row7 foot7">
              <p>
                One saved project per tool in this browser. Saving replaces its
                previous draft, including any local photos or audio.
              </p>
              <button
                onClick={() => {
                  if (confirm("Delete this tool’s local draft and reset it?"))
                    run(async () => {
                      await project(key(name), null);
                      recent(true);
                      resetHistory();
                      num(0);
                      set([fresh(name, list)]);
                      mark(false);
                      notify("Draft cleared");
                    });
                }}
              >
                Clear project
              </button>
            </div>
          </fieldset>
        </>
      )}
    </dialog>
  );
}
export function Campaign({ n }) {
  const canvas = ref();
  effect(() => {
    scene(canvas.current.getContext("2d"), n, "#ffeb33");
  }, [n]);
  return (
    <canvas
      className="scene7"
      aria-hidden="true"
      width="720"
      height="900"
      ref={canvas}
    />
  );
}
export function Showroom({ piece, s, all, next, choose, go, show }) {
  const [k, id] = piece.split(":"),
    [rot, turn] = state(0),
    [zoom, size] = state(0),
    [tint, select] = state(0);
  const colours = palette(live.gender, live.version, k, +id),
    entry = colours[tint],
    bg = entry ? hex(entry.primary) : "#b2a0ff";
  const base = change(s.v, k, +id),
    f = entry ? paint(base, k, entry.values, s.locks) : base,
    visible = k === "top" ? change(f, "outerwear", -1) : f;
  const affected = s.saved.filter((l) => l.v[k] === +id);
  return (
    <>
      <div
        className="lx-focus"
        style={{
          background:
            "radial-gradient(ellipse at 50% 74%," + bg + ",#17171b 78%)",
        }}
      >
        <img
          alt={label(k, +id)}
          src={src(visible, rot)}
          style={{
            transform: "scale(" + (1 + zoom / 35) + ")",
            transformOrigin: "50% " + (region(k)[1] + region(k)[3]) * 50 + "%",
          }}
        />
      </div>
      <h3>
        {label(k, +id)} · #{id}
      </h3>
      <div className="row7">
        <button onClick={() => turn((rot + 7) % 8)}>←</button>0{rot + 1} / 08
        <button onClick={() => turn((rot + 1) % 8)}>→</button>
        <Range title="Magnify" value={zoom} set={size} />
      </div>
      <div className="sw7">
        {colours.map((c, i) => (
          <button
            key={i}
            aria-pressed={i === tint}
            aria-label={"Tint " + (i + 1)}
            style={{ background: hex(c.primary) }}
            onClick={() => select(i)}
          />
        ))}
      </div>
      <p>
        {affected.length
          ? "Saved in " + affected.map((l) => l.name).join(", ")
          : "Not in your saved looks"}
        {k === "top" && base.outerwear >= 0
          ? " · Jacket hidden for inspection"
          : ""}
        {!all[k]?.includes(+id) ? " · Availability unknown" : ""}
      </p>
      {change(s.v, k, +id, s.locks) === s.v && (
        <p>Unlock affected layers in Wardrobe first.</p>
      )}
      <button
        disabled={change(s.v, k, +id, s.locks) === s.v}
        onClick={() => {
          show("");
          go("Wardrobe");
          choose(k, +id, entry?.values);
        }}
      >
        Try on ↗
      </button>
    </>
  );
}
