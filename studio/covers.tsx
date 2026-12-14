import { useState, useEffect, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, Shuffle, Camera, Palette } from "lucide-react";
import { Art } from "./art";
import { dna, type Fit } from "./model";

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
export function useCovers() {
  const [order] = useState(shuffle),
    [at, set] = useState(0),
    [angle, pose] = useState<number | null>(null);
  const id = order[at],
    [first, last, ink, mid, light, view] = designs[id];
  const step = (delta: number) =>
    set((i) => (i + delta + order.length) % order.length);
  const style = {
    "--paper": ink,
    "--mid": mid,
    "--light": light,
  } as CSSProperties;
  return {
    id,
    first,
    last,
    style,
    angle: angle ?? view,
    pose,
    step,
    at,
    colors: [ink, mid, light],
    count: order.length,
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
  deck: d,
  v,
  rotate,
  random,
  tone,
}: {
  deck: Deck;
  v: Fit;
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
  if (!show) return null;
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
        <button className="railAction" onClick={random}>
          <Shuffle /> Remix fit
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
        <div className={"miniCover print p" + d.id} key={d.id}>
          <strong>
            {d.first}
            <br />
            {d.last}.
          </strong>
          <Art v={v} r={d.angle} />
          <small>EDITION {num(d.id + 1)}</small>
        </div>
        <Switcher deck={d} />
        <div className="swatchRack">
          <div>Match a colour</div>
          {d.colors.map((c) => (
            <button
              key={c}
              aria-label={"Match outfit to " + c}
              style={{ background: c }}
              onClick={() => tone(parseInt(c.slice(1), 16))}
            />
          ))}
        </div>
      </aside>
    </>
  );
}
