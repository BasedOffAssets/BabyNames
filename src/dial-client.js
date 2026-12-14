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
      w.style.setProperty("--turn", angle * 7.2 + "deg");
      w.parentElement.setAttribute("aria-valuenow", String(number()));
      w.querySelector("b").textContent = active ? pair(number()) : "LKR";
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
    for (const wheel of wheels)
      wheel.getAnimations().forEach((a) => a.cancel());
    spinning = false;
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
    toggle.textContent = on
      ? "Use password"
      : enabled
        ? "Use combination"
        : "Try dial";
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
    if (!delta || spinning || ready()) return;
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
    if (ready() || spinning) return;
    notice = "";
    if (easy || steps.length === 2) {
      finish();
      return;
    }
    if (!steps.length && travel < 150) {
      const start = angle;
      angle += 150;
      travel += 150;
      const w = wheels.find((w) => w.offsetWidth);
      if (
        w &&
        w.animate &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        spinning = true;
        const anim = w.animate(
          [
            { transform: "rotate(" + start * 7.2 + "deg)" },
            { transform: "rotate(" + angle * 7.2 + "deg)" },
          ],
          { duration: 780, easing: "cubic-bezier(.25,.6,.3,1)" },
        );
        anim.onfinish = () => {
          spinning = false;
          draw();
        };
      }
      draw();
      return;
    }
    if (steps.length === 1 && travel < 50) return;
    move(steps.length === 0 ? -1 : 1);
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
  $("#minus").onclick = () => move(-1);
  $("#plus").onclick = () => move(1);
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
    const point = (e) => {
      const box = el.getBoundingClientRect(),
        x = e.clientX - box.left - box.width / 2,
        y = e.clientY - box.top - box.height / 2;
      return {
        bearing: (Math.atan2(y, x) * 180) / Math.PI,
        center: Math.hypot(x, y) < box.width * 0.206,
      };
    };
    el.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0 || spinning) return;
      if (!active) {
        mode(true);
        return;
      }
      el.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, ...point(e), rest: 0 };
    };
    el.onpointermove = (e) => {
      if (!drag || drag.id !== e.pointerId || drag.center) return;
      const p = point(e);
      if (p.center) {
        drag.bearing = null;
        return;
      }
      if (drag.bearing !== null)
        drag.rest += (((p.bearing - drag.bearing + 540) % 360) - 180) / 7.2;
      drag.bearing = p.bearing;
      const delta = Math.trunc(drag.rest);
      if (delta) {
        drag.rest -= delta;
        move(delta);
      }
    };
    el.onpointerup = (e) => {
      if (drag?.id === e.pointerId && drag.center && point(e).center) record();
      drag = null;
    };
    el.onpointercancel = () => (drag = null);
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
      if (delta) move(delta);
      else if (!e.repeat) record();
    };
  }
  form.addEventListener("submit", (e) => {
    if (submit.disabled) e.preventDefault();
  });
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) mode(enabled || setup);
  });
  mode(enabled || setup);
})();
