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
    if (setup || !window.fetch) return;
    e.preventDefault();
    const body = new URLSearchParams(new FormData(form));
    document.body.classList.add("checkingPass");
    form.setAttribute("aria-busy","true");
    waiting = true;
    submit.disabled = true;
    const status = document.createElement("p");
    status.setAttribute("role", "status");
    status.className = "entryStatus";
    form.querySelector(".entryStatus")?.remove();
    submit.after(status);
    status.textContent = "Signing in…";
    const portal = document.createElement("div");
    portal.className="unlockScene";
    portal.setAttribute("role","status");
    portal.innerHTML='<div class="lockWheel" aria-hidden="true"><i></i><b>LKR</b></div><strong>Checking access</strong><small>LOCKER　 /　 PRIVATE STUDIO</small>';
    document.body.append(portal);
    const began=performance.now();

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
      await new Promise(done=>setTimeout(done,reduced.matches ? 0 : Math.max(0,500-(performance.now()-began))));
      portal.querySelector("strong").textContent="Unlocked";
      portal.classList.add("granted");
      document.body.classList.add("opening");
      document.querySelector("main").inert = true;
      if (
        document.querySelector(".artwork aside").getBoundingClientRect().top < 0
      )
        window.scrollTo(0, 0);
      await new Promise((done) => setTimeout(done, reduced.matches ? 350 : 1170));
      location.replace(destination);
    } catch {
      document.body.classList.remove("opening");
      document.querySelector("main").inert=false;
      status.textContent =
        "Could not finish signing in. Reload Locker to check your connection.";
    } finally {
      if(!document.body.classList.contains("opening"))portal.remove();
      document.body.classList.remove("checkingPass");
      form.removeAttribute("aria-busy");
      if (!document.body.classList.contains("opening")) {
        waiting = false;
        draw();
      }
    }
  });
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) {
      document.querySelector(".unlockScene")?.remove();
      document.body.classList.remove("checkingPass","opening");
      document.querySelector("main").inert=false;
      form.removeAttribute("aria-busy");
      waiting=false;
      mode(enabled || setup);
    }
  });
  mode(enabled || setup);
})();

(() => {
  const $ = (q) => document.querySelector(q),
    all = (q) => [...document.querySelectorAll(q)];
  const radios = all(".edition"),
    dest = all(".dest input"),
    art = $(".artwork"),
    stickers = all(".stickers .patch"),
    pins = all(".patches input");
  const key = "locker.door.7";
  const card = document.createElement("img");
  card.className = "pinCard";
  card.hidden = true;
  card.alt = "";
  card.draggable = false;
  $(".stickers").append(card);
  let settings = {},
    selected = 0,
    room = 0;
  try {
    settings = JSON.parse(localStorage.getItem(key) || "{}") || {};
    if (typeof settings !== "object") settings = {};
  } catch {}
  const save = () => {
    try {
      localStorage.setItem(key, JSON.stringify(settings));
    } catch {}
  };
  const titles = ["Home", "Wardrobe", "Studio", "Discover", "Collection"];
  function visit(n, slide = true) {
    const prev = room;
    room = n;
    radios[n].checked = true;
    if (dest[n]) dest[n].checked = true;
    const wall = radios[n].nextElementSibling;
    $("main").style.setProperty(
      "--key",
      wall.style.getPropertyValue("--paper"),
    );
    $("#arrival").textContent = "0" + (n + 1) + " / " + titles[n];
    if (
      slide &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches &&
      wall.animate
    )
      wall.animate(
        [
          { translate: (n > prev ? 1 : -1) * 75 + "%", opacity: 0.42 },
          { translate: "0", opacity: 1 },
        ],
        { duration: 410, easing: "cubic-bezier(.2,.8,.25,1)" },
      );
  }
  radios.forEach((r, i) => r.addEventListener("change", () => visit(i)));
  dest.forEach((r, i) => r.addEventListener("change", () => visit(i)));
  visit(
    Math.max(
      0,
      dest.findIndex((r) => r.checked),
    ),
    false,
  );
  function paint(i) {
    const a = settings[i] || {},
      el = stickers[i];
    pins[i].checked = !!a.on;
    el.style.left = a.x == null ? "" : a.x + "%";
    el.style.top = a.y == null ? "" : a.y + "%";
    el.style.translate = a.x == null ? "" : "-50% -50%";
    el.style.rotate = (a.angle || 0) + "deg";
    el.style.scale = (a.size || 100) / 100;
  }
  function select(i) {
    selected = i;
    const a = settings[i] || {};
    $("#size").value = a.size || 100;
    $("#tilt").value = a.angle || 0;
  }
  function update(data) {
    settings[selected] = { ...settings[selected], ...data };
    paint(selected);
    save();
  }
  stickers.forEach((el, i) => {
    paint(i);
    pins[i].onchange = () => {
      select(i);
      update({ on: pins[i].checked });
    };
    el.onpointerdown = (e) => {
      select(i);
      el.setPointerCapture(e.pointerId);
    };
    el.onpointermove = (e) => {
      if (!el.hasPointerCapture(e.pointerId)) return;
      const r = el.parentElement.getBoundingClientRect(),
        bound = (x) => Math.max(10, Math.min(90, x * 100));
      settings[i] = {
        ...settings[i],
        x: bound((e.clientX - r.left) / r.width),
        y: bound((e.clientY - r.top) / r.height),
      };
      paint(i);
    };
    el.onlostpointercapture = save;
  });
  function finish() {
    $("#hardware").value = settings.hardware || "Chrome";
    art.dataset.hardware = $("#hardware").value;
    $("#numberplate").value = String(settings.numberplate || "").slice(0, 4);
    all(".plate").forEach(
      (node, i) =>
        (node.textContent =
          "LKR – " + ($("#numberplate").value || "0" + (i + 1))),
    );
    card.hidden = !settings.photo;
    if (
      typeof settings.photo === "string" &&
      settings.photo.startsWith("data:image/jpeg;")
    ) {
      card.src = settings.photo;
      card.style.left = (settings.cx || 23) + "%";
      card.style.top = (settings.cy || 25) + "%";
    }
    $("#finish").value = settings.finish || "Enamel";
    art.dataset.finish = $("#finish").value;
    $("#letters").value = String(settings.letters || "").slice(0, 9);
    all(".sticker").forEach(
      (el, i) =>
        (el.textContent =
          $("#letters").value.toUpperCase() || titles[i].toUpperCase()),
    );
  }
  finish();
  select(0);
  $(".tune").onclick = () => {
    const panel = $("#decor");
    panel.hidden = !panel.hidden;
    $(".tune").setAttribute("aria-expanded", String(!panel.hidden));
  };
  $("#size").oninput = (e) => update({ size: +e.target.value });
  $("#tilt").oninput = (e) => update({ angle: +e.target.value });
  $("#finish").onchange = (e) => {
    settings.finish = e.target.value;
    finish();
    save();
  };
  $("#letters").oninput = (e) => {
    settings.letters = e.target.value;
    finish();
    save();
  };
  $("#numberplate").oninput = (e) => {
    settings.numberplate = e.target.value;
    finish();
    save();
  };
  $("#hardware").onchange = (e) => {
    settings.hardware = e.target.value;
    finish();
    save();
  };
  card.onpointerdown = (e) => card.setPointerCapture(e.pointerId);
  card.onpointermove = (e) => {
    if (!card.hasPointerCapture(e.pointerId)) return;
    const rect = card.parentElement.getBoundingClientRect();
    settings.cx = Math.max(
      13,
      Math.min(87, (100 * (e.clientX - rect.x)) / rect.width),
    );
    settings.cy = Math.max(
      18,
      Math.min(82, (100 * (e.clientY - rect.y)) / rect.height),
    );
    card.style.left = settings.cx + "%";
    card.style.top = settings.cy + "%";
  };
  card.onlostpointercapture = save;
  $("#photo7").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      if (file.size > 12000000 || !/^image\/(png|jpeg|webp)$/.test(file.type))
        throw Error();
      const bitmap = await createImageBitmap(file),
        c = document.createElement("canvas");
      c.width = 256;
      c.height = 288;
      const scale = Math.max(c.width / bitmap.width, c.height / bitmap.height),
        w = bitmap.width * scale,
        h = bitmap.height * scale;
      c.getContext("2d").drawImage(bitmap, (256 - w) / 2, (288 - h) / 2, w, h);
      bitmap.close();
      settings.photo = c.toDataURL("image/jpeg", 0.87);
      finish();
      save();
    } catch {
      alert("Choose a JPG, WebP or PNG under 12 MB.");
    }
    e.target.value = "";
  };
  $("#unpin").onclick = () => {
    delete settings.photo;
    card.removeAttribute("src");
    finish();
    save();
  };
  $("#plain").onclick = () => {
    settings = {};
    stickers.forEach((_, i) => paint(i));
    finish();
    select(0);
    save();
  };
  const show = document.createElement("button");
  show.type = "button";
  show.className = "showKey";
  show.textContent = "Show";
  $("#p").after(show);
  show.onclick = () => {
    const hide = $("#p").type === "text";
    $("#p").type = hide ? "password" : "text";
    show.textContent = hide ? "Show" : "Hide";
  };
  $(".artwork aside").onpointermove = (e) => {
    if (
      e.pointerType === "mouse" &&
      !matchMedia("(prefers-reduced-motion:reduce)").matches
    ) {
      const r = e.currentTarget.getBoundingClientRect();
      art.style.setProperty(
        "--glow",
        ((e.clientX - r.left) / r.width) * 100 + "%",
      );
    }
  };
})();
