(() => {
  const $ = (s) => document.querySelector(s);
  const form = $("form"),
    panel = $("#combination"),
    setup = form.action.endsWith("/security/dial");
  const enabled = panel.dataset.enabled === "yes";
  const toggle = $("#mode"),
    password = $("#p"),
    submit = $("#unlock");
  let active = false,
    number = 0,
    steps = [],
    first = "",
    drag = null;
  const pair = (n) => String(n).padStart(2, "0");
  function draw() {
    document.querySelectorAll(".wheel").forEach((w) => {
      w.style.setProperty("--turn", -number * 7.2 + "deg");
      w.parentElement.setAttribute("aria-valuenow", String(number));
      w.querySelector("b").textContent = active ? pair(number) : "LKR";
    });
    $("#value").textContent = pair(number);
    $("#dots").textContent =
      "●".repeat(steps.length) + "○".repeat(10 - steps.length);
    $("#progress").textContent =
      (setup ? (first ? "Repeat · " : "Choose · ") : "") +
      steps.length +
      " / 10";
    $("#sequence").value = active ? steps.map(pair).join("") : "";
    $("#repeat").value = first;
    submit.disabled =
      active &&
      ((!enabled && !setup) || steps.length !== 10 || (setup && !first));
    $("#add").disabled = steps.length === 10;
    $("#undo").disabled = !steps.length;
  }
  function mode(on) {
    active = on;
    steps = [];
    first = "";
    number = 0;
    panel.hidden = !on;
    document.body.classList.toggle("dialMode", on);
    $("#passwordBox").hidden = on && !setup;
    password.disabled = on && !setup;
    toggle.textContent = on
      ? "Use password"
      : enabled
        ? "Use combination"
        : "Try dial";
    $("#sequence").disabled = !on;
    $("#repeat").disabled = !setup;
    draw();
  }
  function select(n) {
    number = ((n % 50) + 50) % 50;
    draw();
  }
  function record() {
    if (!active) {
      mode(true);
      return;
    }
    if (steps.length >= 10) return;
    steps.push(number);
    number = 0;
    if (setup && steps.length === 10) {
      if (!first) {
        if (new Set(steps).size < 5) {
          steps = [];
          $("#hint").textContent =
            "Use at least five distinct numbers. Start again.";
        } else {
          first = steps.map(pair).join("");
          steps = [];
          $("#hint").textContent = "Repeat your ten numbers in the same order.";
        }
      } else if (first !== steps.map(pair).join("")) {
        first = "";
        steps = [];
        $("#hint").textContent =
          "Combinations differed. Choose a new sequence.";
      } else
        $("#hint").textContent =
          "Match confirmed. Enter your current password to save.";
    } else if (steps.length === 10)
      $("#hint").textContent = enabled
        ? "Ready to unlock."
        : "Practice complete. Use your password, then open Security to set a combination.";
    draw();
  }
  const instructions = $("#hint").textContent;
  toggle.hidden = setup;
  toggle.onclick = () => {
    mode(!active);
    $("#hint").textContent = instructions;
  };
  $("#reset").onclick = () => {
    mode(true);
    $("#hint").textContent = instructions;
  };
  $("#undo").onclick = () => {
    steps.pop();
    $("#hint").textContent = instructions;
    draw();
  };
  $("#add").onclick = record;
  $("#minus").onclick = () => select(number - 1);
  $("#plus").onclick = () => select(number + 1);
  document.querySelectorAll(".dial").forEach((el) => {
    el.tabIndex = 0;
    el.role = "slider";
    el.setAttribute(
      "aria-label",
      "Combination dial. Arrow keys turn, Enter adds a number.",
    );
    el.setAttribute("aria-valuemin", "0");
    el.setAttribute("aria-valuemax", "49");
    const point = (e) => {
      const box = el.getBoundingClientRect(),
        x = e.clientX - box.left - box.width / 2,
        y = e.clientY - box.top - box.height / 2;
      return {
        angle: (Math.atan2(y, x) * 180) / Math.PI,
        center: Math.hypot(x, y) < el.offsetWidth * 0.22,
      };
    };
    el.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      if (!active) mode(true);
      el.setPointerCapture(e.pointerId);
      const p = point(e);
      drag = { id: e.pointerId, ...p, offset: number };
    };
    el.onpointermove = (e) => {
      if (!drag || drag.id !== e.pointerId || drag.center) return;
      const p = point(e);
      if (p.center) return;
      drag.offset -= (((p.angle - drag.angle + 540) % 360) - 180) / 7.2;
      drag.angle = p.angle;
      select(Math.round(drag.offset));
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
      if (delta) select(number + delta);
      else if (!e.repeat) record();
    };
  });
  form.addEventListener("submit", (e) => {
    if (submit.disabled) e.preventDefault();
  });
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) mode(enabled || setup);
  });
  mode(enabled || setup);
})();
