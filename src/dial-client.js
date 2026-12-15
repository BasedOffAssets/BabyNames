(() => {
  const $ = (s) => document.querySelector(s);
  const form = $("form"),
    panel = $("#combination"),
    setup = form.action.endsWith("/security/dial");
  const count = Number(panel.dataset.count),
    legacy = count === 10,
    enabled = panel.dataset.enabled === "yes";
  const password = $("#p"),
    submit = $("#unlock"),
    toggle = $("#mode"),
    add = $("#add"),
    simple = $("#simple");
  const pair = (n) => String(n).padStart(2, "0");
  const index = (n) => ((n % 50) + 50) % 50;
  const wheels = [...document.querySelectorAll(".wheel")];
  let active = false,
    easy = legacy,
    steps = [],
    first = "",
    drag = null,
    angle = 0,
    travel = 0,
    notice = "",
    clicks = false,
    sound,
    spinning = false;
  const number = () => index(-angle);
  // The rim tracks fractions of a notch. Only crossed detents reach the combination logic.
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let position = 0,
    frame = 0;
  function paint(value) {
    position = value;
    for (const w of wheels) w.style.setProperty("--turn", value * 7.2 + "deg");
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (spinning) {
      spinning = false;
      draw();
    }
  }
  function track(value) {
    paint(value);
    // A small dead band keeps hand tremor from registering a reversal.
    if (Math.abs(value - angle) >= 0.62) move(Math.round(value) - angle);
  }
  function animate(target, duration, advance, automatic = false) {
    stop();
    const start = position,
      started = performance.now();
    if (reduced.matches || Math.abs(target - start) < 0.001) {
      if (advance) track(target);
      else paint(target);
      return;
    }
    spinning = automatic;
    if (automatic) draw();
    function update(now) {
      const t = Math.min(1, Math.max(0, (now - started) / duration));
      const progress = automatic
        ? 1 - (1 - t) ** 3 * (1 + 3 * t)
        : 1 - (1 - t) ** 3;
      const value = start + (target - start) * progress;
      if (advance) track(value);
      else paint(value);
      if (t < 1) frame = requestAnimationFrame(update);
      else {
        frame = 0;
        spinning = false;
        draw();
      }
    }
    frame = requestAnimationFrame(update);
  }
  function settle(speed) {
    // Slow releases stay on the displayed number. A deliberate flick coasts briefly.
    const fast = Math.max(0, Math.abs(speed) - 0.045);
    const extra = Math.min(7, fast * fast * 380);
    const target =
      extra > 0.5 ? Math.round(position + Math.sign(speed) * extra) : angle;
    animate(target, 105 + Math.abs(target - angle) * 28, true);
  }
  function step(delta) {
    if (ready() || drag) return;
    stop();
    move(delta);
    animate(angle, 95, false);
  }
  function tick() {
    if (!clicks || !sound) return;
    const osc = sound.createOscillator(),
      gain = sound.createGain(),
      now = sound.currentTime;
    osc.frequency.value = number() % 5 === 0 ? 900 : 610;
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);
    osc.connect(gain).connect(sound.destination);
    osc.start();
    osc.stop(now + 0.025);
  }
  $("#sound").onclick = () => {
    try {
      sound ??= new AudioContext();
      sound.resume();
      clicks = !clicks;
      $("#sound").textContent = clicks ? "Sound on" : "Sound off";
      $("#sound").setAttribute("aria-pressed", String(clicks));
      tick();
    } catch {
      $("#sound").textContent = "No audio";
    }
  };
  const ready = () => steps.length === count;
  function guide() {
    if (notice) return notice;
    if (ready())
      return setup
        ? "Confirmed. Enter your password to save."
        : enabled
          ? "Combination entered. Finish signing in."
          : "Practice complete. Sign in with your password to set up.";
    if (easy) return "Turn to a number and press the centre to add it.";
    if (steps.length === 0)
      return travel < 150
        ? "Turn right three full turns, or tap Spin."
        : "Continue right to your first number. Reverse to set it.";
    if (steps.length === 1)
      return travel < 50
        ? "Turn left one full turn past the first number."
        : "Continue left to your second number. Reverse to set it.";
    return "Turn right to the last number, then pull.";
  }
  function draw() {
    for (const w of wheels) {
      w.parentElement.setAttribute("aria-valuenow", String(number()));
    }
    $("#value").textContent = pair(number());
    $("#dots").textContent =
      "●".repeat(steps.length) + "○".repeat(count - steps.length);
    $("#progress").textContent =
      (setup ? (first ? "Repeat · " : "Choose · ") : "") +
      steps.length +
      " / " +
      count;
    $("#sequence").value = active && ready() ? steps.map(pair).join("") : "";
    $("#repeat").value = first;
    submit.disabled =
      active && ((!enabled && !setup) || !ready() || (setup && !first));
    const clearing = !easy && !steps.length && travel < 150;
    $("#turns").hidden = easy || ready();
    const marks = steps.length === 0 ? 3 : 1;
    [...$("#turns").children].forEach((bar, i) => {
      bar.hidden = i >= marks;
      bar.style.setProperty(
        "--done",
        Math.min(100, Math.max(0, 2 * (travel - i * 50))) + "%",
      );
    });
    add.textContent = easy
      ? "Add number"
      : clearing
        ? "Spin ↻"
        : steps.length < 2
          ? "Reverse"
          : "Pull";
    add.disabled =
      ready() || spinning || (!easy && steps.length === 1 && travel < 50);
    $("#undo").hidden = !easy;
    $("#undo").disabled = !steps.length;
    simple.hidden = legacy;
    simple.textContent = easy ? "Real dial" : "Simple entry";
    const text = guide();
    if ($("#hint").textContent !== text) $("#hint").textContent = text;
  }
  function clear() {
    steps = [];
    angle = 0;
    travel = 0;
    drag = null;
    notice = "";
    stop();
    paint(0);
  }
  function mode(on) {
    active = on;
    first = "";
    clear();
    panel.hidden = !on;
    document.body.classList.toggle("dialMode", on);
    const hide =
      on && !setup && (!enabled || legacy || panel.dataset.factor === "yes");
    $("#passwordBox").hidden = hide;
    password.disabled = hide;
    toggle.querySelector("span").textContent = on
      ? "Use password"
      : enabled
        ? "Use combination dial"
        : "Try combination dial";
    $("#sequence").disabled = !on;
    $("#repeat").disabled = !setup;
    draw();
  }
  function finish() {
    steps.push(number());
    if (setup && ready()) {
      const value = steps.map(pair).join("");
      if (!first) {
        first = value;
        clear();
      } else if (first !== value) {
        first = "";
        clear();
        notice = "Combinations differed. Start again.";
      }
    }
    draw();
  }
  function move(delta) {
    if (!delta || ready()) return;
    notice = "";
    if (!easy) {
      const direction = steps.length === 1 ? -1 : 1;
      if (Math.sign(delta) !== direction) {
        if (steps.length < 2 && travel >= (steps.length ? 50 : 150)) {
          steps.push(number());
          travel = 0;
        } else if (!steps.length) {
          travel = 0;
          angle += delta;
          tick();
          draw();
          return;
        } else {
          steps = [];
          travel = 0;
          notice = "Direction changed too soon. Spin right to start over.";
        }
      }
      if (
        (steps.length === 1 && travel + Math.abs(delta) > 100) ||
        (steps.length === 2 && travel + Math.abs(delta) > 50)
      ) {
        steps = [];
        travel = 0;
        notice = "Extra turn. Spin right to start over.";
      }
      if (Math.sign(delta) === (steps.length === 1 ? -1 : 1))
        travel += Math.abs(delta);
    }
    angle += delta;
    tick();
    draw();
  }
  function record() {
    if (!active) {
      mode(true);
      return;
    }
    if (ready() || spinning || drag) return;
    stop();
    paint(angle);
    notice = "";
    if (easy || steps.length === 2) {
      finish();
      return;
    }
    if (!steps.length && travel < 150) {
      animate(angle + 150, 760, true, true);
      return;
    }
    if (steps.length === 1 && travel < 50) return;
    step(steps.length === 0 ? -1 : 1);
  }
  toggle.hidden = setup;
  toggle.onclick = () => mode(!active);
  $("#reset").onclick = () => mode(true);
  simple.onclick = () => {
    easy = !easy;
    mode(true);
  };
  $("#undo").onclick = () => {
    steps.pop();
    draw();
  };
  add.onclick = record;
  $("#minus").onclick = () => step(-1);
  $("#plus").onclick = () => step(1);
  for (const w of wheels) {
    const el = w.parentElement;
    el.tabIndex = 0;
    el.role = "slider";
    el.setAttribute(
      "aria-label",
      "Combination dial. Left and right turn, Enter activates centre.",
    );
    el.setAttribute("aria-valuemin", "0");
    el.setAttribute("aria-valuemax", "49");
    const point = (e, box = el.getBoundingClientRect()) => {
      const radius = box.width / 2,
        x = e.clientX - box.left - box.width / 2,
        y = e.clientY - box.top - box.height / 2;
      return {
        bearing: (Math.atan2(y, x) * 180) / Math.PI,
        center: Math.hypot(x, y) < radius * 0.4,
        pivot: Math.hypot(x, y) < Math.max(4, radius * 0.075),
      };
    };
    el.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0 || drag || ready()) return;
      const box = el.getBoundingClientRect(),
        initial = point(e, box),
        wasActive = active;
      if (!active) mode(true);
      stop();
      el.setPointerCapture(e.pointerId);
      drag = {
        id: e.pointerId,
        box,
        startX: e.clientX,
        startY: e.clientY,
        moved: false,
        bearing: initial.pivot ? null : initial.bearing,
        center: initial.center,
        wasActive,
        speed: 0,
        time: e.timeStamp,
      };
    };
    function follow(e) {
      // The grip turns with the scale. Ignore the singularity at the exact axle.
      if (!drag.moved) {
        const distance = Math.hypot(
          e.clientX - drag.startX,
          e.clientY - drag.startY,
        );
        if (drag.center && distance < (e.pointerType === "touch" ? 4 : 1.5))
          return;
        drag.moved = true;
      }
      const p = point(e, drag.box);
      if (p.pivot) {
        drag.bearing = null;
        drag.speed = 0;
        return;
      }
      if (drag.bearing !== null) {
        const delta = (((p.bearing - drag.bearing + 540) % 360) - 180) / 7.2;
        const dt = e.timeStamp - drag.time;
        if (dt > 0) {
          const weight = 1 - Math.exp(-dt / 32);
          drag.speed += (delta / dt - drag.speed) * weight;
        }
        track(position + delta);
      }
      drag.bearing = p.bearing;
      drag.time = e.timeStamp;
    }
    el.onpointermove = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const samples = e.getCoalescedEvents?.();
      if (samples?.length) for (const sample of samples) follow(sample);
      else follow(e);
    };
    el.onpointerup = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const held = drag;
      drag = null;
      if (held.center && !held.moved) {
        if (held.wasActive && point(e, held.box).center) record();
        else settle(0);
      } else
        settle(
          held.speed *
            Math.exp(-Math.max(0, e.timeStamp - held.time - 12) / 24),
        );
    };
    el.onlostpointercapture = el.onpointercancel = (e) => {
      if (drag?.id === e.pointerId) {
        drag = null;
        settle(0);
      }
    };
    el.onkeydown = (e) => {
      const delta = {
        ArrowLeft: -1,
        ArrowDown: -1,
        ArrowUp: 1,
        ArrowRight: 1,
        PageUp: 5,
        PageDown: -5,
      }[e.key];
      if (!delta && e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      if (!active) mode(true);
      if (delta) step(delta);
      else if (!e.repeat) record();
    };
  }
  let waiting = false;
  form.addEventListener("submit", async (e) => {
    if (submit.disabled || waiting) {
      e.preventDefault();
      return;
    }
    if (
      setup ||
      document.body.classList.contains("still") ||
      reduced.matches ||
      !window.fetch
    )
      return;
    e.preventDefault();
    const body = new URLSearchParams(new FormData(form));
    document.body.classList.add("checkingPass");
    form.setAttribute("aria-busy", "true");
    waiting = true;
    submit.disabled = true;
    const status = document.createElement("p");
    status.setAttribute("role", "status");
    status.className = "entryStatus";
    form.querySelector(".entryStatus")?.remove();
    submit.after(status);
    status.textContent = "Signing in…";
    try {
      const res = await fetch(form.action, {
        method: "POST",
        headers: { Accept: "application/json" },
        body,
        signal:
          typeof AbortSignal.timeout === "function"
            ? AbortSignal.timeout(25000)
            : undefined,
      });
      if (!res.ok) {
        status.textContent =
          res.status === 429
            ? "Too many attempts. Please wait before trying again."
            : res.status === 401
              ? "Sign-in failed. Check your details and try again."
              : "Something went wrong. Try again.";
        if (active) mode(true);
        return;
      }
      const { destination } = await res.json();
      password.value = "";
      if ($("#code")) $("#code").value = "";
      status.textContent = "Opening Locker…";
      if (clicks) {
        tick();
        setTimeout(tick, 100);
        setTimeout(tick, 220);
        setTimeout(tick, 685);
      }
      document.body.classList.add("opening");
      document.querySelector("main").inert = true;
      if (window.scrollY > 0) window.scrollTo(0, 0);
      await new Promise((done) => setTimeout(done, 1160));
      location.replace(destination);
    } catch {
      status.textContent =
        "Could not finish signing in. Reload Locker to check your connection.";
    } finally {
      document.body.classList.remove("checkingPass");
      form.removeAttribute("aria-busy");
      if (!document.body.classList.contains("opening")) {
        waiting = false;
        draw();
      }
    }
  });
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) mode(enabled || setup);
  });
  mode(enabled || setup);
})();

const reveal = document.getElementById("reveal");
reveal.hidden = false;
reveal.onclick = () => {
  const input = document.getElementById("p");
  input.type = input.type === "password" ? "text" : "password";
  const hide = input.type === "text";
  reveal.setAttribute("aria-label", hide ? "Hide password" : "Show password");
  reveal
    .querySelector("path")
    .setAttribute(
      "d",
      "M2 12C6 3 18 3 22 12C18 21 6 21 2 12ZM12 9a3 3 0 1 0 .01 0" +
        (hide ? "M4 4L20 20" : ""),
    );
};

// Local scene controls are independent of authentication.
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
  const dial = document.getElementById("livery");
  if (!dial) return;
  const poster = dial.closest(".poster");
  const titles = [["FAST","LANE"],["HIGH","TIDE"],["CLUB","VIP"]];
  let i = 0;
  function choose(n) {
    i = n;
    const [a,b] = titles[n];
    document.getElementById("headline").replaceChildren(a, document.createElement("br"), b);
    poster.dataset.paint = String(n);
    dial.querySelector("b").textContent = "0" + (n + 1) + " / 03";
    poster.querySelector(".edition b").textContent = "№ 0" + (n + 1);
  }
  dial.hidden = false;
  try {
    const n = Number(localStorage.getItem("locker.poster"));
    if (Number.isInteger(n) && n >= 0 && n < titles.length) choose(n);
  } catch {}
  dial.onclick = () => {
    choose((i + 1) % titles.length);
    try {localStorage.setItem("locker.poster",String(i))} catch {}
  };
})();
