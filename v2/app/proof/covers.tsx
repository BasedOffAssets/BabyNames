// @ts-nocheck
import { useState, useEffect, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, Shuffle, Camera, Palette } from "lucide-react";
import { live, type Print } from "./account";
import { Art } from "./art";
import { PoseArt } from "./identity";
import { dna, label, type Look, type Fit } from "./model";

const designs = [
  ["Fit", "Check", "#ffea22", "#ffb900", "#fff9c2", 0],
  ["Moon", "Club", "#bfaaff", "#8260ff", "#fee5ff", 1],
  ["Hot", "Lap", "#ff8559", "#ff403c", "#ffddae", 7],
  ["Ice", "Wave", "#89deff", "#4290ff", "#edffff", 0],
  ["Acid", "Pop", "#cdf951", "#6acb30", "#fff996", 1],
  ["Pink", "Noise", "#ffadd4", "#ff579a", "#ffe5fa", 7],
  ["Off", "Grid", "#e3dfd7", "#87968c", "#fcffde", 0],
  ["Sun", "Daze", "#ffcd66", "#ff695e", "#fff1a4", 1],
] as const;
function shuffle() {
  const a = designs.map((_, i) => i);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const num = (n: number) => String(n).padStart(2, "0");
const calendar = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const londonDay = () =>
  calendar.format(new Date()).split("/").reverse().join("-");
export function useCovers() {
  const [day, setDay] = useState(londonDay);
  const [order] = useState(shuffle),
    [at, set] = useState(0),
    [angle, pose] = useState<number | null>(null);
  const [prints, publish] = useState<Print[]>(live.prints || []);
  useEffect(() => {
    let busy = false,
      dead = false;
    let nextAttempt = 0,
      backoff = 30000;
    async function check() {
      const today = londonDay();
      setDay(today);
      if (
        busy ||
        Date.now() < nextAttempt ||
        document.hidden ||
        today === prints[0]?.date
      )
        return;
      busy = true;
      nextAttempt = Date.now() + backoff;
      backoff = Math.min(900000, backoff * 2);
      try {
        const response = await Promise.reject("/studio/prints/index", {
          signal:
            typeof AbortSignal.timeout === "function"
              ? AbortSignal.timeout(15000)
              : undefined,
        });
        if (response.status === 401) {
          nextAttempt = Infinity;
          return;
        }
        if (!response.ok) return;
        const data: Print[] = await response.json();
        if (!dead && data.length && data[0].date !== prints[0]?.date) {
          publish(data);
          set(0);
        }
      } catch {
        /* Keep the existing posters while offline. */
      } finally {
        busy = false;
      }
    }
    const timer = setInterval(check, 30000);
    const boot = setTimeout(check, 1500);
    document.addEventListener("visibilitychange", check);
    return () => {
      dead = true;
      clearInterval(timer);
      clearTimeout(boot);
      document.removeEventListener("visibilitychange", check);
    };
  }, [prints]);
  const count = order.length + prints.length;
  const daily = prints[at];
  const id = daily
    ? designs.length + at
    : (order[at - prints.length] ?? order[0]);
  const [first, last, ink, mid, light, view] = daily
    ? ([
        daily.first,
        daily.last,
        daily.colors[0],
        daily.colors[1],
        daily.colors[2],
        daily.view,
      ] as const)
    : designs[id];
  const step = (delta: number) => set((i) => (i + delta + count) % count);
  const style = {
    "--paper": ink,
    "--mid": mid,
    "--light": light,
    ...(daily
      ? { "--print": 'url("/studio/prints/' + daily.date + '.png")' }
      : {}),
  } as CSSProperties;
  return {
    id,
    day,
    today: prints[0]?.date === day ? prints[0] : undefined,
    edition: daily
      ? new Date(daily.date + "T12:00:00Z")
          .toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            timeZone: "Europe/London",
          })
          .toUpperCase()
      : "",
    first,
    last,
    style,
    override: angle ?? undefined,
    angle: angle ?? view,
    pose,
    step,
    at,
    colors: [ink, mid, light],
    count,
  };
}
type Deck = ReturnType<typeof useCovers>;
export function Switcher({ deck: d }: { deck: Deck }) {
  return (
    <div className="switcher" role="group" aria-label="Poster gallery">
      <button aria-label="Previous poster" onClick={() => d.step(-1)}>
        <ArrowLeft />
      </button>
      <span aria-live="polite" aria-atomic="true">
        <span className="sr-only">
          {d.first} {d.last}{" "}
        </span>
        {num(d.at + 1)} / {num(d.count)}
      </span>
      <button aria-label="Next poster" onClick={() => d.step(1)}>
        <ArrowRight />
      </button>
    </div>
  );
}
export function Wings({
  launch,
  deck: d,
  v,
  looks,
  preview,
  history,
  save,
  stars,
  saved,
  rotate,
  random,
  tone,
}: {
  launch: (n: string) => void;
  deck: Deck;
  v: Fit;
  looks: Look[];
  preview: (l: Look) => void;
  history: () => void;
  save: () => void;
  stars: number;
  saved: number;
  rotate: (r: number) => void;
  random: () => void;
  tone: (n: number) => void;
}) {
  const [show, visible] = useState(false);
  useEffect(() => {
    const media = matchMedia("(min-width: 1660px) and (min-height: 620px)");
    const check = () => visible(media.matches);
    check();
    media.addEventListener("change", check);
    return () => media.removeEventListener("change", check);
  }, []);
  const [space, setSpace] = useState(0);
  useEffect(() => {
    const center = document.querySelector("main.wrap");
    if (!show || !center) return;
    const markers = Array.from(document.querySelectorAll(".wing .railMarker"));
    const measure = () => {
      const used = Math.max(
        ...markers.map(
          (m) =>
            m.getBoundingClientRect().top - center.getBoundingClientRect().top,
        ),
      );
      setSpace(Math.floor(center.getBoundingClientRect().height - used - 112));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(center);
    for (const item of document.querySelectorAll(
      ".wing .receipt,.wing .railPass,.wing .film,.wing .miniCover",
    ))
      observer.observe(item);
    return () => observer.disconnect();
  }, [show]);
  if (!show) return null;
  const pieces = [
    "outfit",
    "top",
    "bottom",
    "outerwear",
    "footwear",
    "hat",
    "glasses",
  ].filter((k) => v[k] >= 0);
  const count = Math.min(
    space < 150 ? 0 : Math.ceil(space / 310),
    looks.length * 2,
  );
  const cardHeight = Math.min(292, Math.floor(space / Math.max(count, 1)) - 18);
  const picks = Array.from(
    { length: count },
    (_, i) => looks[i % looks.length],
  );
  return (
    <>
      <aside className="wing leftWing" aria-label="Photo booth">
        <div className="railHead">
          <Camera /> Photo booth
        </div>
        <div className="film">
          {[7, 0, 1].map((r, i) => (
            <button
              className="frame"
              aria-label={["Left angle", "Front angle", "Right angle"][i]}
              key={r}
              aria-pressed={d.angle === r}
              onClick={() => {
                d.pose(r);
                rotate(r);
              }}
            >
              <Art v={v} r={r} />
              <small>0{i + 1}</small>
            </button>
          ))}
          <div className="filmCode">LKR / {dna(v)}</div>
        </div>
        <button className="railAction" onClick={() => launch("Photoshoot")}>
          <Camera /> Photoshoot
        </button>
        <button className="railAction" onClick={() => launch("Moodboard")}>
          Open moodboard ↗
        </button>
        <section className="receipt">
          <small>LOCKER / {dna(v)}</small>
          <h3>Fit receipt</h3>
          {pieces.map((k) => (
            <div key={k}>
              <span>{label(k, v[k])}</span>
              <b>×1</b>
            </div>
          ))}
          <button onClick={save}>Save this fit ↗</button>
        </section>
        <div className="railMarker" aria-hidden="true" />
        {picks.map((l, i) => (
          <button
            className="railLook"
            key={i}
            onClick={() => preview(l)}
            style={{ background: l.color, height: cardHeight }}
          >
            <small>
              {i < looks.length ? "LOOKBOOK" : "REVERSE"} / {num(i + 1)}
            </small>
            <Art v={l.v} r={i < looks.length ? 0 : 4} />
            <strong>{l.name} ↗</strong>
          </button>
        ))}
        <button className="railEnd" onClick={() => window.scrollTo(0, 0)}>
          ↑ Back to top
        </button>
      </aside>
      <aside
        className="wing rightWing"
        aria-label="Cover studio"
        style={d.style}
      >
        <div className="railHead">
          <Palette /> Cover studio
        </div>
        <div
          className={
            "miniCover print p" + d.id + (d.edition ? " dailyPrint" : "")
          }
          key={d.id}
        >
          <strong>
            {d.first}
            <br />
            {d.last}.
          </strong>
          <PoseArt v={v} position={d.id} r={d.override} />
          <small>
            {d.edition ? "LKR / " + d.edition : "EDITION " + num(d.id + 1)}
          </small>
        </div>
        <Switcher deck={d} />
        <button className="railAction" onClick={() => launch("Magazine")}>
          Make an issue ↗
        </button>
        <div className="swatchRack">
          <div>Match a colour <small> / 03</small></div>
          {d.colors.map((c) => (
            <button
              key={c}
              aria-label={"Match outfit to " + c}
              style={{ "--sample":c } as CSSProperties} title={c}
              onClick={() => tone(parseInt(c.slice(1), 16))}
            ><span>{c}</span>↗</button>
          ))}
        </div>
        <section className="railPass">
          <small>STUDIO PASS</small>
          <strong>{num(saved)}</strong> saved fits
          <strong>{num(stars)}</strong> favourites
          <button onClick={history}>Open history ↗</button>
        </section>
        <div className="railMarker" aria-hidden="true" />
        {picks.map((l, i) => {
          const design = designs[(i + d.id + 1) % designs.length];
          return (
            <section
              className="railPalette"
              key={i}
              style={
                { "--hint": design[2], height: cardHeight } as CSSProperties
              }
            >
              <small>COLOUR STUDY / {num(i + 1)}</small>
              <h3>
                {design[0]} {design[1]}
              </h3>
              <div>
                {design.slice(2, 5).map((c) => (
                  <button
                    key={c}
                    title={String(c)} style={{ background: String(c) }}
                    aria-label={"Try " + c}
                    onClick={() => tone(parseInt(String(c).slice(1), 16))}
                  ><small>{String(c)}</small></button>
                ))}
              </div>
              <span>Apply a shade ↗</span>
            </section>
          );
        })}
        <button className="railEnd" onClick={() => window.scrollTo(0, 0)}>
          ↑ Back to top
        </button>
      </aside>
    </>
  );
}
