
(() => {
  const q = (s) => document.querySelector(s);
  const time = q("time"),
    fmt = new Intl.DateTimeFormat(undefined, {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
  const tick = () => (time.textContent = fmt.format(new Date()));
  tick();
  setInterval(tick, 15000);
  const toggle = q("#motion"),
    canvas = q("canvas"),
    ctx = canvas.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = reduced.matches,
    raf = 0,
    last = 0,
    w = 0,
    h = 0,
    drops = [];
  function size() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w;
    canvas.height = h;
    drops = Array.from(
      { length: Math.min(240, Math.round((w * h) / 5800)) },
      () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        z: 0.32 + Math.random() * 0.65,
      }),
    );
  }
  function draw(t) {
    if (paused || document.hidden || !ctx) return;
    raf = requestAnimationFrame(draw);
    const dt = Math.min(48, t - last);
    if (dt < 30) return;
    last = t;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = "#abefff";
    for (const d of drops) {
      d.y += dt * d.z * 1.32;
      d.x -= dt * 0.09 * d.z;
      if (d.y > h + 30) {
        d.y = -26;
        d.x = Math.random() * (w + 65);
      }
      ctx.lineWidth = d.z;
      ctx.globalAlpha = d.z * 0.46;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 2 * d.z, d.y + 25 * d.z);
      ctx.stroke();
    }
  }
  function refresh() {
    cancelAnimationFrame(raf);
    document.body.classList.toggle("still", paused);
    const label = paused ? "Play animation" : "Pause animation";
    toggle.setAttribute("aria-label", label);
    toggle.title = label;
    toggle
      .querySelector("path")
      .setAttribute("d", paused ? "M7 4L19 12 7 20Z" : "M8 6v12M16 6v12");
    if (ctx) ctx.clearRect(0, 0, w, h);
    if (!paused && !document.hidden) raf = requestAnimationFrame(draw);
  }
  toggle.hidden = false;
  toggle.onclick = () => {
    paused = !paused;
    refresh();
  };
  window.addEventListener("resize", size);
  reduced.addEventListener?.("change", (e) => {
    paused = e.matches;
    refresh();
  });
  document.addEventListener("visibilitychange", refresh);
  size();
  refresh();
  const audio = q("#rainAudio");
  if (!window.AudioContext) return;
  let ac;
  audio.hidden = false;
  audio.onclick = async () => {
    try {
      if (!ac) {
        ac = new AudioContext();
        const buf = ac.createBuffer(2, ac.sampleRate * 5, ac.sampleRate);
        for (let i = 0; i < 2; i++) {
          const data = buf.getChannelData(i);
          let wind = 0;
          for (let j = 0; j < data.length; j++) {
            const n = Math.random() * 2 - 1;
            wind = 0.96 * wind + 0.04 * n;
            data[j] = 0.16 * n + 0.75 * wind;
          }
        }
        const stream = ac.createBufferSource(),
          gain = ac.createGain(),
          low = ac.createBiquadFilter();
        stream.loop = true;
        stream.buffer = buf;
        low.type = "lowpass";
        low.frequency.value = 5000;
        gain.gain.value = 0.26;
        stream.connect(low).connect(gain).connect(ac.destination);
        stream.start();
      }
      if (audio.getAttribute("aria-pressed") === "false") await ac.resume();
      else await ac.suspend();
      audio.setAttribute("aria-pressed", String(ac.state === "running"));
    } catch {
      audio.hidden = true;
    }
  };
  window.addEventListener("pagehide", () => {
    ac?.suspend();
    audio.setAttribute("aria-pressed", "false");
  });
})();

;(() => {
  const liveryButton = document.getElementById("livery");
  if (!liveryButton) return;
  const poster = liveryButton.closest(".poster");
  const titles = [["FAST","LANE"],["HIGH","TIDE"],["CLUB","VIP"]];
  let i = 0;
  function choose(n) {
    i = n;
    const [a,b] = titles[n];
    document.getElementById("headline").replaceChildren(a, document.createElement("br"), b);
    poster.dataset.paint = String(n);
    liveryButton.querySelector("b").textContent = "0" + (n + 1) + " / 03";
    poster.querySelector(".edition b").textContent = "№ 0" + (n + 1);
  }
  liveryButton.hidden = false;
  liveryButton.onclick = () => {
    choose((i + 1) % titles.length);

  };
})();

