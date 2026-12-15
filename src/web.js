const http = require("http");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { fetchAvatar, saveAvatar } = require("./bitmoji");

const security = require("./security");
const SESSION_MS = 8 * 60 * 60 * 1000;
const MAX_FAILS = 10;
const FAIL_WINDOW_MS = 15 * 60 * 1000;

const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const sha = (s) => crypto.createHash("sha256").update(s).digest();
const same = (a, b) => crypto.timingSafeEqual(sha(a), sha(b));
const date = (ms) =>
  new Date(ms).toLocaleString("en-GB", {
    timeZone: "Europe/London",
    dateStyle: "medium",
    timeStyle: "short",
  });

const archive = require("./archive");
const studio = require("./private-studio");
const dailyArt=require("./daily-art");
const CSS = fs.readFileSync(path.join(__dirname, "services.css"), "utf8");

// Bitmoji's own preview renderer draws an avatar from its item IDs. The token is not part of the address.
const PREVIEW = "https://preview.bitmoji.com";
const previewUrl = ({ gender, style, option_ids }) => {
  const ids = Object.entries(option_ids).filter(
    ([k, v]) =>
      Number.isInteger(v) &&
      !(v === -1 && ["outfit", "outerwear", "sock"].includes(k)),
  );
  return `${PREVIEW}/avatar-builder-v3/preview/body?${new URLSearchParams([["scale", 2], ["gender", gender], ["style", style], ["rotation", 0], ...ids])}`;
};
const note = (message) =>
  message
    ? `<p class="msg${/^(Bitmoji confirms|Token saved|Look saved|Look deleted)/.test(message) ? " good" : ""}" role="status">${esc(message)}</p>`
    : "";

const page = (
  body,
  { narrow = false, action = "" } = {},
) => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect%20width%3D%2240%22%20height%3D%2240%22%20rx%3D%2213%22%20fill%3D%22%23ffed24%22/%3E%3Cpath%20d%3D%22M12%2018v-4a8%208%200%200116%200v4%22%20stroke%3D%22%23101010%22%20fill%3D%22none%22%20stroke-width%3D%223.5%22/%3E%3Crect%20x%3D%227%22%20y%3D%2216%22%20width%3D%2226%22%20height%3D%2218%22%20rx%3D%227%22%20fill%3D%22%23101010%22/%3E%3Cpath%20d%3D%22M15%2022v5m10-5v5%22%20stroke%3D%22%23ffed24%22%20stroke-width%3D%224%22%20stroke-linecap%3D%22round%22/%3E%3C/svg%3E"><title>Locker · Bitmoji studio</title><meta name="description" content="A private panel for changing the item IDs on your own Bitmoji.">
<meta name="theme-color" content="#101011"><style>${CSS}</style></head><body>
<header class="top"><div class="top-in"><h1><svg width="37" height="37" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="13" fill="currentColor"/><path d="M12 18v-4a8 8 0 0116 0v4" stroke="#101010" fill="none" stroke-width="3.5"/><rect x="7" y="16" width="26" height="18" rx="7" fill="#101010"/><path d="M15 22v5m10-5v5" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>Locker</h1><span class="brand">Avatar studio</span>${action}</div></header>
<main${narrow ? ' class="narrow"' : ""}>
${body}</main></body></html>`;
const scanner = require("./scanner");
const clothing = require("./clothing");
function clothingPage(query) {
  const rows = Object.values(clothing.display(clothing.read()));
  const paused = scanner.load().paused;
  const filters = {
    all: () => true,
    new: (r) =>
      !r.starter &&
      r.preview &&
      Date.now() - Date.parse(r.preview) < 7 * 86400000,
    ready: (r) => r.preview,
    pending: (r) => !r.preview && !r.error,
    retry: (r) => r.error,
    similar: (r) => r.similar,
    saved: (r) => r.saved,
  };
  const mode = Object.hasOwn(filters, query.get("view"))
    ? query.get("view")
    : "all";
  const list = rows
    .filter(filters[mode])
    .sort(
      (a, b) =>
        b.first.localeCompare(a.first) ||
        Number(!!a.starter) - Number(!!b.starter),
    );
  const pages = Math.max(1, Math.ceil(list.length / 36));
  const n = Math.min(pages, Math.max(1, parseInt(query.get("p"), 10) || 1));
  const pager = (p) => "/clothing?view=" + mode + "&amp;p=" + p;
  const tabs = Object.entries({
    all: "All",
    new: "New this week",
    ready: "Preview verified",
    pending: "Queued",
    retry: "Retry later",
    similar: "Lookalikes",
    saved: "Save confirmed",
  })
    .map(
      ([k, v]) =>
        '<a class="filter" aria-current="' +
        (mode === k ? "page" : "false") +
        '" href="/clothing?view=' +
        k +
        '">' +
        v +
        " " +
        rows.filter(filters[k]).length +
        "</a>",
    )
    .join("");
  const cards = list
    .slice(36 * (n - 1), 36 * n)
    .map((r) => {
      const badges = [
        r.preview ? "Preview verified" : r.error ? "Retry later" : "Queued",
        r.worn ? "Previously worn" : "",
        r.saved ? "Save confirmed" : "",
      ].filter(Boolean);
      return (
        "<article>" +
        (r.preview
          ? '<img loading="lazy" alt="" src="' +
            esc(clothing.url(r.key, r.id)) +
            '">'
          : "") +
        "<h3>" +
        esc(r.key) +
        " #" +
        r.id +
        '</h3><div class="proofs">' +
        badges.map((b) => "<span>" + b + "</span>").join("") +
        "</div>" +
        "<p>" +
        esc(r.sources.join(" · ")) +
        " · " +
        esc(r.first) +
        "</p>" +
        (r.similar
          ? "<p>Matches #" + r.similar + " on the sample avatar.</p>"
          : "") +
        (r.error
          ? "<p>" + esc(r.error) + " · queued for another check</p>"
          : "") +
        (r.preview
          ? '<a href="/studio#try=' + r.key + ":" + r.id + '">Try on ↗</a>'
          : "") +
        "</article>"
      );
    })
    .join("");
  return page(
    '<nav><a href="/">Wardrobe</a><a href="/scanner">Scanner</a></nav><div class="serviceMark">Style 5</div><h2>Clothing discovery</h2>' +
      '<p class="sub intro">' +
      (paused
        ? "Automatic checks paused. "
        : "Checks run in small batches every two minutes. ") +
      "Previews use a sample avatar. A matching image can hide differences. Only a save read back from Bitmoji earns Save confirmed.</p>" +
      '<form method="post" action="/clothing"><button class="primary">Check next batch</button> <a href="/scanner">Import appearances ↗</a></form>' +
      '<div class="chips">' +
      tabs +
      '</div><p role="status">' +
      (query.has("check")
        ? "Check requested. Refresh for updated results. "
        : "") +
      list.length +
      " pieces · Page " +
      n +
      " of " +
      pages +
      ' · <a href="' +
      pager(n) +
      '">Refresh</a></p>' +
      '<div class="pieceReport">' +
      (cards || "<p>No matching pieces yet.</p>") +
      '</div><div class="pager">' +
      (n > 1 ? '<a href="' + pager(n - 1) + '">Previous</a>' : "") +
      (n < pages ? '<a href="' + pager(n + 1) + '">Next</a>' : "") +
      "</div>",
  );
}
const scanLink =
  (studio.available
    ? '<a style="margin-left:auto" href="/studio">Locker 2.0 ↗</a>'
    : "") +
  '<a href="/scanner" style="margin-left:auto;padding:12px 4px">Scanner</a>';
const scanErrors = [];
function scanPage(store, results, query, message = "", avatar) {
  const state = scanner.load();
  const rows = [...state.rows].reverse();
  const mode = query.get("view") || "";
  const selected = query.get("category") || "";
  const keys = [...new Set([...scanner.categories, ...rows.map((r) => r.key)])]
    .filter(scanner.item)
    .sort();
  const options =
    '<option value="">All categories</option>' +
    keys
      .map(
        (k) =>
          "<option " +
          (selected === k ? "selected" : "") +
          ' value="' +
          k +
          '">' +
          k.replace(/_/g, " ") +
          "</option>",
      )
      .join("");
  const menu =
    '<nav><a href="/">Wardrobe</a><a href="/clothing">Clothing</a><a href="/scanner">Scan</a><a href="/results">Results (' +
    rows.length +
    ")</a></nav>";
  const log =
    "<details><summary>Debug log</summary>" +
    [...scanErrors, ...state.logs]
      .sort()
      .reverse()
      .slice(0, 20)
      .map(
        (l) =>
          '<p style="padding:10px 0;overflow-wrap:anywhere">' + esc(l) + "</p>",
      )
      .join("") +
    "</details>";
  if (!results)
    return page(
      menu +
        note(message) +
        `
    <div class="serviceMark">Discovery</div><h2>Catalogue scan</h2><div id="metrics"></div>
    <p class="sub intro">Search the public Bitmoji catalogue or paste a list below. Only listed IDs are checked. Matches are unverified.</p>
    <form method="post" action="/scanner">
    <div class="grid"><div><label for="from">Start ID</label><input name="from" id="from" type="number" required min="0" value="1"></div>
    <div><label for="to">End ID</label><input name="to" id="to" type="number" min="0" placeholder="No limit"></div></div>
    <label for="scope">Category</label><select style="width:100%;max-width:none" name="category" id="scope">${options}</select>
    <label for="year">Source</label>
    <select id="year" name="year" style="width:100%;max-width:none"><option value="">Live public catalogue</option>
    ${Array.from(
      { length: new Date().getUTCFullYear() - 2017 },
      (_, i) =>
        '<option value="' +
        (2018 + i) +
        '">Wayback · ' +
        (2018 + i) +
        "</option>",
    )
      .reverse()
      .join("")}</select>
    <details><summary>Import community JSON or CSV instead</summary>
    <p class="sub">Paste an appearance with option_ids, a JSON list or two-column CSV with a category,id header. Pasted data overrides the source. JSON records can include category, id, title, collection, colour, sourceURL, limitedSource, unavailableSource and checked (YYYY-MM-DD). Cite public HTTPS sources for release claims. Import only trusted public lists.</p>
    <label for="json">Category map or array of item records · 1 MB encoded request limit</label>
    <textarea id="json" name="json" rows="5" style="width:100%;padding:12px;background:#191919;color:white" placeholder='{"hat":[123],"hair":[456]}'></textarea></details>
    <button class="primary">Start Scan</button></form>
    <p class="sub intro">The live list is checked daily and one archive year weekly, when available. Last live check: ${esc(state.checked || "pending")}. Clothing goes through preview checks before appearing on your next wardrobe load. Your avatar stays unchanged.</p>` +
        log,
      { action: scanLink },
    );
  const list = rows.filter((r) => {
    if (selected && r.key !== selected) return false;
    const h = state.history?.[scanner.pair(r.key, r.id)];
    if (mode === "missing") return h?.missing;
    if (mode === "archive") return h?.archive || r.source === "Archive";
    if (mode === "recent")
      return r.added && Date.now() - Date.parse(r.added) < 30 * 86400000;
    if (mode === "import") return r.source === "Import";
    return true;
  });
  const pages = Math.max(1, Math.ceil(list.length / 60));
  const n = Math.min(pages, Math.max(1, parseInt(query.get("p"), 10) || 1));
  const url =
    "/results?category=" +
    encodeURIComponent(selected) +
    "&amp;view=" +
    encodeURIComponent(mode) +
    "&amp;p=";
  const cards = list
    .slice((n - 1) * 60, n * 60)
    .map((r) => {
      const h = state.history?.[scanner.pair(r.key, r.id)];
      let status = "Unverified";
      if (h?.missing) status = "Missing since " + h.missing;
      else if (h?.live) status = "Listed";
      else if (h?.archive) status = "Historical";
      if (clothing.keys.includes(r.key))
        return (
          '<li class="tile"><h3>' +
          esc(r.key) +
          " #" +
          r.id +
          "</h3><p>" +
          esc(r.source) +
          " · " +
          esc(r.added) +
          '</p><a href="/clothing">Check status ↗</a></li>'
        );
      const photo = avatar
        ? '<img loading="lazy" alt="Preview unavailable" src="' +
          esc(
            previewUrl({
              ...avatar,
              option_ids: { ...avatar.option_ids, [r.key]: r.id },
            }),
          ) +
          '">'
        : "";
      return (
        '<li class="tile">' +
        photo +
        '<span class="sub">' +
        esc(r.key) +
        "</span><h3>#" +
        r.id +
        "</h3>" +
        esc(r.source) +
        "<p>" +
        esc(status) +
        "</p>" +
        (h
          ? '<p class="sub">First seen ' +
            esc(h.first) +
            "<br>Last seen " +
            esc(h.last) +
            "</p>"
          : r.added
            ? "<p>Added " + esc(r.added) + "</p>"
            : "") +
        '<a style="display:block;padding:12px 0;text-decoration:underline" href="/studio#try=' +
        r.key +
        ":" +
        r.id +
        '">Try on ↗</a></li>'
      );
    })
    .join("");
  return page(
    menu +
      '<div class="serviceMark">Collection</div><h2>Saved IDs</h2><p class="sub intro">Dates reflect observed listings. Missing means absent from a later catalogue check. Rarity and wearability are unverified.</p>' +
      '<div class="chips">' +
      Object.entries({
        all: "All",
        recent: "Last 30 days",
        archive: "Archived",
        missing: "Missing",
        import: "Community",
      })
        .map(
          ([value, title]) =>
            '<a class="filter" aria-current="' +
            ((mode || "all") === value) +
            '" href="/results?view=' +
            value +
            "&amp;category=" +
            encodeURIComponent(selected) +
            '">' +
            title +
            "</a>",
        )
        .join("") +
      "</div>" +
      '<form class="name-row" method="get" action="/results"><input type="hidden" name="view" value="' +
      esc(mode) +
      '"><select aria-label="Category" name="category">' +
      options +
      "</select><button>Filter</button></form>" +
      '<p class="intro">' +
      list.length +
      ' results</p><ul class="tiles">' +
      cards +
      "</ul>" +
      '<div class="pager">' +
      (n > 1 ? '<a href="' + url + (n - 1) + '">Previous</a>' : "") +
      "<span>" +
      n +
      " / " +
      pages +
      "</span>" +
      (n < pages ? '<a href="' + url + (n + 1) + '">Next</a>' : "") +
      "</div>" +
      log,
    { action: scanLink },
  );
}

const entryArt = fs.readFileSync(
  path.join(__dirname, "../studio/mark.svg"),
  "utf8",
);
const entryFont = (name, file, weight) =>
  `@font-face{font-family:${name};src:url(data:font/woff2;base64,${fs.readFileSync(require.resolve(file)).toString("base64")}) format('woff2');font-weight:${weight};font-display:swap}`;
const entryCSS =
  entryFont(
    "Anton",
    "@fontsource/anton/files/anton-latin-400-normal.woff2",
    "400",
  ) +
  entryFont(
    "Manrope",
    "@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
    "200 800",
  ) +
  fs.readFileSync(path.join(__dirname, "entry.css"), "utf8");
const pass = require("./pass");
const dial = require("./dial");
const dialScript = fs.readFileSync(path.join(__dirname,"dial-client.js"),"utf8");
const dialSource = "'sha256-"+crypto.createHash("sha256").update(dialScript).digest("base64")+"'";

const loginForm = (
  message, setup=false,
) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#101011"><title>Unlock Locker · Private studio</title><style>${entryCSS}</style></head>
<body><main>
${require("./editions").margins}
<div class="spine" aria-hidden="true">LKR® / 03 <i></i> WARDROBE &nbsp; ✳ &nbsp; STUDIO &nbsp; ✳ &nbsp; COLLECTION</div>
<div class="artwork"><aside aria-label="Locker artwork" role="radiogroup">${require("./editions")()}${pass.stickers}</aside>
${pass.tray}</div>
<form method="post" action="${setup?"/security/dial":"/login"}">
<div class="brand">${entryArt}Locker <small>MEMBER ACCESS</small></div>
<h1>${setup?"Set dial":"Welcome <br>back"}<span>.</span></h1>
${message ? '<p role="alert" class="notice">' + esc(message) + "</p>" : setup?"<p>Choose three numbers from 00 to 49, then repeat. Sign-in also needs your authenticator or, if it’s off, your password.</p>":"<p>Sign in to open your wardrobe.</p>"}
${setup?"":pass.picker}
<div id="combination" data-count="${setup?3:dial.size()}" data-factor="${security.factor()?"yes":"no"}" data-enabled="${dial.enabled()?"yes":"no"}" hidden>
<header><span id="dots" aria-hidden="true"></span><span id="progress" role="status"></span></header>
<div id="turns"><i></i><i></i><i></i></div>
<div class="dialRow"><button type="button" id="minus" aria-label="Turn left">↶</button><output id="value">00</output><button type="button" id="plus" aria-label="Turn right">↷</button></div>
<div class="dialActions"><button type="button" id="undo">Undo</button><button type="button" id="add">Pull</button><button type="button" id="reset">Reset</button></div>
<p id="hint" role="status"></p>
<div class="dialOptions"><button type="button" id="simple">Simple entry</button><button type="button" id="sound" aria-pressed="false">Sound off</button></div>
${setup?"":dial.enabled()?dial.size()===10?"<small>Legacy combination · Switch to three numbers in Security.</small>":!security.factor()?"<small>Enter your password as well, or set up an authenticator in Security.</small>":"":"<small>Practice only · Set your combination in Security.</small>"}
<input type="hidden" id="sequence" name="sequence" disabled><input type="hidden" id="repeat" name="repeat" disabled>
</div>
<div id="passwordBox"><label for="p">${setup?"Current site password":"Locker password"}</label>
<input id="p" placeholder="Enter your password" name="password" type="password" autocomplete="current-password" required></div>
${security.factor() ? '<label for="code">Locker authenticator or recovery code</label><input name="code" id="code" required maxlength="32" autocapitalize="none" autocomplete="one-time-code">' : ""}
<button id="unlock" ${setup?"disabled":""}>${setup?"Save combination":"Unlock studio"} <span aria-hidden="true">→</span></button>
<button type="button" id="mode" hidden>Try dial</button>
${setup?'<a href="/security" style="display:block;color:white;margin-top:12px">Cancel</a>':""}
${pass.ticket()}</form></main><script>${dialScript}</script></body></html>`;

function startWeb({ password, port, state, persist, store }) {
  const sessions = new Map();
  let checkingDial = false;
  let fails = [];
  let lastFailureEvent = 0;
  let busy = false;
  const sessionId = (req) =>
    /(?:^|;\s*)__Host-locker=([a-f0-9]{64})(?:;|$)/.exec(
      req.headers.cookie || "",
    )?.[1];
  function session(req) {
    const id = sessionId(req);
    const value = sessions.get(id);
    const now = Date.now();
    if (!value) return null;
    if (now >= value.expiry || now - value.active >= 30 * 60000) {
      sessions.delete(id);
      return null;
    }
    if (req.url !== "/collection") value.active = now;
    return value;
  }
  const signedIn = (req) => Boolean(session(req));
  function issue(req, res, location = "/") {
    const id = security.random(),
      now = Date.now();
    sessions.delete(sessionId(req));
    for (const [key, v] of sessions)
      if (now >= v.expiry || now - v.active >= 30 * 60000) sessions.delete(key);
    while (sessions.size >= 4) sessions.delete(sessions.keys().next().value);
    const agent = req.headers["user-agent"] || "";
    const device = /iPhone|iPad/.test(agent)
      ? "iOS"
      : /Android/.test(agent)
        ? "Android"
        : /Windows/.test(agent)
          ? "Windows"
          : /Macintosh/.test(agent)
            ? "Mac"
            : /Linux/.test(agent)
              ? "Linux"
              : "Browser";
    sessions.set(id, {
      device,
      ref: security.random(),
      created: now,
      expiry: now + SESSION_MS,
      active: now,
      csrf: security.random(),
      attempts: [],
    });
    if (req.url === "/login" && req.headers.accept === "application/json") {
      return send(res,200,JSON.stringify({destination:location}),{
        "Content-Type":"application/json",
        "Set-Cookie":cookie(id,SESSION_MS/1000)
      });
    }
    return send(res, 303, "", {
      Location: location,
      "Set-Cookie": cookie(id, SESSION_MS / 1000),
    });
  }
  function guard(req, form) {
    const auth = session(req);
    if (!auth || !same(form.get("_csrf") || "", auth.csrf)) return false;
    return true;
  }
  const passwordField =
    '<label for="confirm-password">Current site password</label><input id="confirm-password" type="password" name="password" autocomplete="current-password" required>';
  const otpField =
    '<label for="otp">Authenticator or recovery code</label><input id="otp" name="code" autocomplete="one-time-code" autocapitalize="none" maxlength="32" required>';
  function securityPage(message = "", req) {
    const now = Date.now();
    const devices = [...sessions]
      .filter(([, v]) => now < v.expiry && now - v.active < 1800000)
      .map(
        ([id, v]) =>
          '<div class="part"><span>' +
          v.device +
          " · Last active " +
          new Date(v.active).toISOString().slice(0, 16).replace("T", " ") +
          " UTC</span>" +
          (req && sessionId(req) === id
            ? "This session"
            : '<form method="post" action="/security/revoke"><input type="hidden" name="ref" value="' +
              v.ref +
              '"><button>Sign out</button></form>') +
          "</div>",
      )
      .join("");
    let events = "";
    try {
      events = archive
        .report()
        .events.filter((e) =>
          /^(Signed|Sign-in|Session|Two-factor|Account connection)/.test(
            e.action,
          ),
        )
        .slice(0, 12)
        .map(
          (e) =>
            '<p class="sub">' +
            new Date(e.time).toISOString().slice(0, 16).replace("T", " ") +
            " UTC · " +
            esc(e.action) +
            "</p>",
        )
        .join("");
    } catch {
      events = "<p>History unavailable</p>";
    }

    const active = !!security.factor();
    return page(
      '<a href="/">← Locker</a><div class="serviceMark">Private studio</div><h2>Security</h2>' +
        note(message) +
        '<p class="intro">Two-factor sign-in is ' +
        (active ? "on" : "off") +
        ". Sessions expire after 30 minutes idle or 8 hours total.</p>" +
        '<form method="post" action="/security/' +
        (active ? "disable" : "start") +
        '">' +
        passwordField +
        (active ? otpField : "") +
        '<button class="primary">' +
        (active ? "Disable two-factor sign-in" : "Set up authenticator") +
        "</button></form>" +
        '<h3>Combination dial</h3><p>Choose three dial positions. Use them with an authenticator code, or with your password when two-factor sign-in is off. Your original password remains available.</p><a href="/security/dial">'+
        (dial.enabled()?"Change combination":"Set combination")+'</a>'+
        (dial.enabled()?'<form method="post" action="/security/dial-off">'+passwordField.replaceAll("confirm-password","dial-password")+(active?otpField.replace('for="otp"','for="dial-otp"').replace('id="otp"','id="dial-otp"'):"")+'<button>Turn off dial sign-in</button></form>':"")+
        "<h3>Active sessions</h3>" +
        devices +
        '<label><input type="checkbox" id="erase-local"> Clear local drafts, favourites and preferences on explicit sign-out here</label>' +
        '<form method="post" action="/security/end"><button class="quiet">Sign out on all devices</button></form><h3>Recent security events</h3>' +
        events,
    );
  }
  async function changeAccess(req, res, path, form) {
    const auth = session(req);
    if (path === "/security/revoke") {
      for (const [id, v] of sessions)
        if (v.ref === form.get("ref") && id !== sessionId(req)) {
          sessions.delete(id);
          archive.audit("Session revoked");
        }
      return send(res, 303, "", { Location: "/security" });
    }
    if (path === "/security/end") {
      archive.audit("Signed out on all devices");
      sessions.clear();
      return send(res, 303, "", { Location: "/", "Set-Cookie": cookie("", 0) });
    }
    auth.attempts = auth.attempts.filter(
      (t) => Date.now() - t < FAIL_WINDOW_MS,
    );
    if (auth.attempts.length >= 5)
      return send(
        res,
        429,
        securityPage("Wait 15 minutes before trying again."),
      );
    auth.attempts.push(Date.now());
    if (path === "/security/confirm") {
      const pending = auth.setup;
      const codes =
        pending &&
        pending.until > Date.now() &&
        security.enable(pending.secret, form.get("code") || "");
      if (!codes)
        return send(
          res,
          400,
          securityPage("Code invalid or setup expired. Start again."),
        );
      for (const id of sessions.keys())
        if (id !== sessionId(req)) sessions.delete(id);
      archive.audit("Two-factor enabled");
      delete auth.setup;
      auth.attempts = [];
      return send(
        res,
        200,
        page(
          '<h2>Two-factor sign-in enabled</h2><p class="intro">Save these single-use recovery codes in your password manager. They will only appear once. Other sessions have been signed out.</p><pre>' +
            codes.join("\n") +
            '</pre><a href="/">Return to Locker</a>',
        ),
      );
    }
    if (!same(form.get("password") || "", password))
      return send(res, 403, securityPage("Could not confirm your identity."));
    if(path==="/security/dial"||path==="/security/dial-off"){
      const off=path==="/security/dial-off";
      const record=off?null:await dial.prepare(form.get("sequence"),form.get("repeat"));
      if((!off&&!record)||session(req)!==auth||!security.verify((form.get("code")||"").trim()))
        return send(res,400,securityPage("Could not confirm the change. Your dial settings are unchanged."));
      if(off)dial.remove();else dial.save(record);
      auth.attempts=[];
      archive.audit(off?"Sign-in dial disabled":"Sign-in dial changed");
      return send(res,303,"",{Location:"/security"});
    }
    if (path === "/security/start" && !security.factor()) {
      auth.setup = {
        secret: crypto.randomBytes(20),
        until: Date.now() + 600000,
      };
      auth.attempts.pop();
      return send(
        res,
        200,
        page(
          '<h2>Connect authenticator</h2><p class="intro">In your authenticator app, add a time-based account named Locker. Enter this setup key manually. Keep it private.</p><code style="overflow-wrap:anywhere">' +
            security.base32(auth.setup.secret) +
            "</code>" +
            '<form method="post" action="/security/confirm"><label for="code">Six-digit code</label><input id="code" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" required><button class="primary">Confirm and enable</button></form><a href="/security">Cancel</a>',
        ),
      );
    }
    if (
      path === "/security/disable" &&
      security.factor() &&
      security.verify(form.get("code") || "")
    ) {
      security.disable();
      archive.audit("Two-factor disabled");
      sessions.clear();
      return issue(req, res);
    }
    return send(res, 400, securityPage("Could not confirm that change."));
  }

  // The changes typed into the form, as { category: id }.
  // Compare the rendered base with the fresh avatar immediately before writing.
  const revision = (avatar) =>
    sha(
      JSON.stringify([
        avatar.gender,
        avatar.style,
        Object.entries(avatar.option_ids).sort(([a], [b]) =>
          a < b ? -1 : a > b ? 1 : 0,
        ),
      ]),
    ).toString("hex");
  const stale = (form, avatar) =>
    form.has("_base") && form.get("_base") !== revision(avatar);
  const conflict =
    "Your avatar changed elsewhere. Review the preview before saving again.";
  function connection(message = "") {
    const tokenForm = `<form method="post" action="/token"><label for="t">bitmoji_bsauth_token cookie value</label>
<input id="t" name="token" type="password" autocomplete="off" required>${passwordField}${security.factor() ? otpField : "<p>Set up Locker two-factor sign-in in Security before changing the connection.</p>"}<button class="${state.token ? "quiet" : "primary"}">Save token</button></form>`;
    return page(
      '<a href="/">← Locker</a><h2>Account connection</h2>' +
        note(message) +
        '<a href="/security">Security</a>' +
        tokenForm,
      { narrow: true },
    );
  }
  const currentAvatar = async () => {
    if (!state.token) return undefined;
    try {
      const avatar = await fetchAvatar(state.token);
      store.addSeen(avatar.option_ids); // whatever you are wearing is known to work
      return avatar;
    } catch {
      return undefined;
    }
  };

  async function applyChanges(form, changes) {
    if (!state.token) return "Add your token first.";
    const token = state.token;
    try {
      let submitted = false;
      const expected = { ...changes };

      if (!Object.keys(changes).length)
        throw new Error("Pick at least one thing to change.");
      const { after } = await archive.change(
        token,
        changes,
        "Studio",
        () => state.token === token,
        {
          async fetchAvatar(t) {
            const avatar = await fetchAvatar(t);
            if (!submitted && stale(form, avatar))
              throw Object.assign(Error(conflict), { stale: true });
            return avatar;
          },
          saveAvatar(payload, t) {
            // A tone readback alone cannot confirm that the intended item is still equipped.
            for (const field of Object.keys(changes)) {
              const root = field.match(/^([a-z_]+)_tone(?:10|[1-9])$/)?.[1];
              if (root && payload.option_ids[root] >= 0) {
                expected[root] = payload.option_ids[root];
                for (const [key, value] of Object.entries(payload.option_ids)) {
                  if (key.startsWith(root + "_tone") && value >= 0)
                    expected[key] = value;
                }
              }
            }
            submitted = true;
            return saveAvatar(payload, t);
          },
        },
      );
      store.logToken(token, "ok");
      const missed = Object.entries(expected)
        .filter(([k, v]) => after[k] !== v)
        .map(([k, v]) => `${k} (wanted ${v}, now ${after[k]})`);
      return missed.length
        ? `Bitmoji accepted the save but did NOT apply: ${missed.join(", ")}.`
        : `Bitmoji confirms: ${Object.keys(changes).join(", ")} changed.`;
    } catch (e) {
      if (e.stale) return conflict;
      if (e.backup)
        return "No changes made. Check storage before saving again.";
      if (!e.auth)
        return "Could not save. Check the item values and try again.";
      store.logToken(token, "rejected", e.status);
      if (state.token === token) {
        state.token = null;
        persist();
      }
      return `Bitmoji rejected your token (HTTP ${e.status}). Add a fresh one.`;
    }
  }

  const send = (res, status, html, extra = {}) => {
    const auth = sessions.get(sessionId(res.req));
    if (
      auth &&
      typeof html === "string" &&
      html.startsWith("<!doctype html>")
    ) {
      const hidden =
        '<input type="hidden" name="_csrf" value="' + auth.csrf + '">';
      html = html
        .replace(
          "<head>",
          '<head><meta name="csrf" content="' + auth.csrf + '">',
        )
        .replace(/<form\b[^>]*method="post"[^>]*>/g, (tag) => tag + hidden);
    }
    res.writeHead(status, {
      "Strict-Transport-Security": "max-age=31536000",
      "Permissions-Policy":
        "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cross-Origin-Resource-Policy": "same-origin",
      "X-Frame-Options": "DENY",
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Content-Security-Policy": `default-src 'none'; worker-src 'self'; manifest-src 'self'; img-src 'self' ${PREVIEW} data:; connect-src 'self' ${PREVIEW}; script-src ${typeof html==="string"&&html.includes('<script>'+dialScript+'</script>')?dialSource:"'none'"}; font-src data:; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'`,
      "Referrer-Policy": "same-origin",
      "X-Content-Type-Options": "nosniff",
      ...extra,
    });
    res.end(html);
  };
  const cookie = (value, maxAge) =>
    `__Host-locker=${value}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAge}`;

  const readForm = (req, limit = 10000) =>
    new Promise((resolve, reject) => {
      req.setEncoding("utf8");
      let body = "",
        size = 0;
      req.on("data", (chunk) => {
        if (size > limit) return;
        size += Buffer.byteLength(chunk);
        if (size <= limit) body += chunk;
        if (size > limit)
          reject(
            new scanner.Notice(
              "Request too large. Split the input into smaller files.",
            ),
          );
      });
      req.on("end", () => resolve(new URLSearchParams(body)));
      req.on("error", reject);
    });

  async function handle(req, res) {
    const path = req.url.split("?")[0];
    const reply = (status, data) =>
      send(res, status, JSON.stringify(data), {
        "Content-Type": "application/json",
        "Referrer-Policy": "no-referrer",
      });
    if(req.method==="GET"&&(path.startsWith("/locker-")||path==="/locker.webmanifest")){
      const resource=require("./locker-app").get(path);
      if(resource)return send(res,200,resource[1],{"Content-Type":resource[0],"Content-Security-Policy":"default-src 'none'; script-src 'self'; connect-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'"});
    }
    if (req.method === "GET" && path === "/healthz") return reply(studio.available ? 200 : 503, {ready:studio.available});
    if(req.method==="GET"&&path.startsWith("/studio/prints/")){
      if(!signedIn(req))return send(res,401,"");
      const prints=dailyArt.list();
      if(path==="/studio/prints/index")return reply(200,prints);
      const poster=prints.find(item=>path==="/studio/prints/"+item.date+".png");
      if(!poster)return send(res,404,"");
      const body=await fs.promises.readFile(dailyArt.filename(poster.date));
      return send(res,200,body,{"Content-Type":"image/png","Cache-Control":"private, max-age=86400"});
    }
    if (req.method === "GET" && Object.hasOwn(studio.assets, path)) {
      if (!signedIn(req)) return send(res, 401, "");
      const asset = studio.assets[path];
      return require("./static-assets").respond(req,res,asset,send);
    }
    if (req.method === "GET" && ["/", "/studio"].includes(path)) {
      if (!signedIn(req)) return send(res, 200, loginForm());
      if (!studio.available)
        return send(res, 503, page("Studio build unavailable."));
      if (!state.token) return send(res, 200, connection());
      const token = state.token,
        avatar = await currentAvatar();
      if (!signedIn(req) || token !== state.token)
        return send(res, 401, loginForm("Sign in again."));
      if (!avatar)
        return send(
          res,
          503,
          page(
            '<h2>Avatar unavailable</h2><p>Your Bitmoji could not be loaded. No changes were made.</p><a href="/studio">Retry</a> · <a href="/connection">Account connection</a>',
          ),
        );
      const view = studio.studioState(avatar, store, revision);
      try{view.prints=dailyArt.list()}catch{view.prints=[]}
      const viewer = session(req);
      view.saved = !!viewer.studioSaved;
      delete viewer.studioSaved;
      return send(res, 200, studio.html(view), {
        "Content-Security-Policy": studio.csp,
        "Referrer-Policy": "same-origin",
      });
    }
    if (req.method === "GET" && path === "/locker-worker.js")
      return send(
        res,
        200,
        "self.oninstall=()=>self.skipWaiting();self.onactivate=e=>e.waitUntil(self.registration.unregister());",
        { "Content-Type": "text/javascript" },
      );
    if (req.method === "GET" && path === "/connection")
      return signedIn(req)
        ? send(res, 200, connection())
        : send(res, 401, loginForm());
    if (req.method === "POST") {
      const host = process.env.RAILWAY_PUBLIC_DOMAIN || req.headers.host;
      const source = req.headers.origin;
      if (
        !host ||
        source !== "https://" + host ||
        (req.headers["sec-fetch-site"] &&
          req.headers["sec-fetch-site"] !== "same-origin")
      ) {
        return send(
          res,
          403,
          page(
            '<p>Open Locker directly and try again.</p><a href="/">Reload</a>',
          ),
        );
      }
      if (
        !/^application\/x-www-form-urlencoded(?:;|$)/i.test(
          req.headers["content-type"] || "",
        )
      )
        return send(res, 415, "Unsupported form");
    }
    if(req.method==="GET"&&path==="/security/dial")
      return signedIn(req)?send(res,200,loginForm("",true)):send(res,401,loginForm("Sign in, then open Security."));
    if (req.method === "GET" && path === "/security")
      return signedIn(req)
        ? send(res, 200, securityPage("", req))
        : send(
            res,
            401,
            loginForm("Sign in, then open the shield icon for Security."),
          );
    if (req.method === "GET" && path === "/clothing") {
      if (!signedIn(req))
        return send(res, 401, loginForm("Sign in to view clothing."));
      return send(
        res,
        200,
        clothingPage(new URLSearchParams(req.url.split("?")[1])),
      );
    }
    if (req.method === "GET" && ["/backups", "/database"].includes(path)) {
      if (!signedIn(req)) return send(res, 401, "");
      let data = path === "/backups" ? archive.report() : archive.database();
      if (path === "/database") {
        const verified = clothing.read();
        data = data.filter(
          (r) =>
            !clothing.keys.includes(r.key) ||
            r.worn ||
            verified[scanner.pair(r.key, r.id)]?.preview ||
            verified[scanner.pair(r.key, r.id)]?.saved,
        );
      }
      return send(res, 200, JSON.stringify(data), {
        "Content-Type": "application/json",
      });
    }
    if (req.method === "GET" && path === "/collection") {
      if (!signedIn(req)) return send(res, 401, "");
      const data = scanner.load();
      const summary = {
        latest: data.rows.slice(-8).reverse(),
        count: data.rows.length,
        checked: data.checked,
        logs: data.logs,
        paused: !!data.paused,
        runs: data.runs || [],
      };
      if (req.url === "/collection?editions")
        summary.editions = data.editions || [];
      if (req.url === "/collection?export")
        summary.rows = data.rows.map((row) => ({
          ...row,
          ...data.history?.[scanner.pair(row.key, row.id)],
        }));
      return send(res, 200, JSON.stringify(summary), {
        "Content-Type": "application/json",
      });
    }
    if (path === "/scanner" || path === "/results") {
      if (!signedIn(req)) return send(res, 401, loginForm("Please sign in."));
      const query = new URLSearchParams(req.url.split("?")[1]);
      try {
        if (req.method === "GET")
          return send(
            res,
            200,
            scanPage(
              store,
              path === "/results",
              query,
              "",
              path === "/results" && state.token ? await currentAvatar() : null,
            ),
          );
        if (req.method !== "POST" || path !== "/scanner")
          return send(res, 405, page("<p>Method not allowed.</p>"));
        const params = await readForm(req, 1000000);
        if (!guard(req, params))
          return send(
            res,
            403,
            page('<a href="/">Session changed. Reload Locker.</a>'),
          );
        await scanner.run(params, store);
        checkClothing();
        return send(res, 303, "", { Location: "/results" });
      } catch (err) {
        const userError = err instanceof scanner.Notice;
        const message = userError
          ? err.message
          : "Scan failed. Check storage permissions and saved JSON files.";
        scanErrors.unshift(new Date().toISOString() + " · " + message);
        scanErrors.splice(20);
        console.error("[scanner]", message, err.code || err.name);
        if (userError)
          return send(res, 400, scanPage(store, false, query, message));
        return send(
          res,
          500,
          page(note(message) + '<a href="/">Back to wardrobe</a>'),
        );
      }
    }
    if (req.method !== "POST")
      return send(
        res,
        404,
        page('<h2>Page not found</h2><a href="/">Back to Locker</a>'),
      );

    if (path === "/login") {
      const form = await readForm(req);
      fails = fails.filter((t) => Date.now() - t < FAIL_WINDOW_MS);
      if (fails.length >= MAX_FAILS)
        return send(res, 429, loginForm("Too many tries. Wait 15 minutes."));
      let confirmed=false;
      if(form.has("sequence")){
        if(checkingDial)return send(res,429,loginForm("Another dial check is in progress. Try again."));
        checkingDial=true;
        try{
          const value=form.get("sequence")||"";
          confirmed = await dial.verify(value);
          if (value.length === 6 && !security.factor()) {
            confirmed = confirmed && same(form.get("password") ?? "", password);
          }
        }finally{checkingDial=false}
      }else confirmed=same(form.get("password")??"",password);
      if (
        !confirmed ||
        !security.verify((form.get("code") || "").trim())
      ) {
        fails.push(Date.now());
        if (Date.now() - lastFailureEvent >= 30000) {
          archive.audit("Sign-in failed");
          lastFailureEvent = Date.now();
        }
        return send(
          res,
          401,
          loginForm("Sign-in failed. Check your details and try again."),
        );
      }
      fails = [];
      archive.audit("Signed in");
      return issue(req, res, studio.available && state.token ? pass.destination(form.get("start")) : "/");
    }

    if (!signedIn(req)) return send(res, 401, loginForm("Please sign in."));
    const form = await readForm(req, ["/studio/collection","/studio/editions"].includes(path) ? 1600000 : 10000);

    if (!guard(req, form))
      return send(
        res,
        403,
        page('<a href="/">Session changed. Reload Locker.</a>'),
      );
    if(path==="/studio/discover"){
      let partial=false;
      try{
        await scanner.run(new URLSearchParams({from:"0"}),store);
      }catch(error){
        if(!(error instanceof scanner.Notice))throw error;
        partial=true;
      }
      if(!signedIn(req))return reply(401,{});
      const latest=partial?null:scanner.load().runs?.[0];
      return reply(200,{partial,read:latest?.matched||0,added:latest?.added||0,ids:scanner.wardrobe()});
    }
    if(path==="/studio/editions")return require("./editions-backup").run(form,reply);
    if (path === "/studio/collection") {
      const collection = require("./collection");
      const style = form.get("style");
      if (!/^\d{1,3}-\d{1,3}$/.test(style)) return reply(400, {});
      const status = collection.put(style, Number(form.get("revision")), form.get("data"));
      return reply(status, status === 400 ? {} : collection.get(style));
    }
    if (["/studio/apply", "/studio/fit", "/studio/photo"].includes(path)) {
      const base = form.get("_base");
      if (!base || !state.token)
        return reply(409, { error: "Reload your connected avatar first." });
      let delta;
      try {
        delta = studio.changes(form);
      } catch {
        return reply(400, { error: "Unsupported item or ID." });
      }
      if (path === "/studio/apply") {
        if (form.get("reviewed") !== "yes" || !Object.keys(delta).length)
          return reply(400, { error: "Review the changes first." });
        if (busy)
          return reply(409, { error: "A save is already in progress." });
        busy = true;
        try {
          const message = await applyChanges(form, delta);
          if (!message.startsWith("Bitmoji confirms"))
            return reply(409, { error: message });
          const viewer = session(req);
          if (viewer) viewer.studioSaved = true;
          return reply(200, { ok: true });
        } finally {
          busy = false;
        }
      }
      const token = state.token,
        avatar = await currentAvatar();
      if (
        !avatar ||
        !signedIn(req) ||
        state.token !== token ||
        stale(form, avatar)
      )
        return reply(409, { error: conflict });
      const values = { ...avatar.option_ids, ...delta };
      if (path === "/studio/photo") {
        const rotation = Number(form.get("rotation"));
        if (!Number.isInteger(rotation) || rotation < 0 || rotation > 7)
          return reply(400, { error: "Invalid rotation" });
        const u = new URL(
          previewUrl({ ...avatar, option_ids: studio.filter(values) }),
        );
        u.searchParams.set("rotation", String(rotation));
        u.searchParams.set("scale", "1");
        try {
          const image = await fetch(u, {
            signal: AbortSignal.timeout(15000),
            redirect: "error",
            credentials: "omit",
          });
          if (
            !image.ok ||
            !image.headers.get("content-type")?.startsWith("image/png")
          )
            throw Error();
          const chunks = [];
          let size = 0;
          for await (const part of image.body) {
            size += part.length;
            if (size > 5000000) throw Error();
            chunks.push(part);
          }
          return send(res, 200, Buffer.concat(chunks), {
            "Content-Type": "image/png",
          });
        } catch {
          return reply(502, { error: "Preview unavailable." });
        }
      }
      const list = store.looks();
      if (list.length >= store.MAX_LOOKS)
        return reply(409, {
          error: "Saved fits are full. Remove a fit in Collection.",
        });
      const look = {
        id: crypto.randomBytes(8).toString("hex"),
        key: avatar.gender + "-" + avatar.style,
        name: (form.get("name") || "").trim().slice(0, 40) || "My fit",
        option_ids: studio.filter(values),
      };
      if (!store.saveLooks([...list, look]))
        return reply(503, {
          error: "Storage unavailable. Your fit was not saved.",
        });
      archive.audit("Saved a studio fit");
      return reply(200, { ok: true, id: look.id });
    }
    if (path === "/studio/remove") {
      const id = form.get("id"),
        list = store.looks();
      if (!id || !list.some((l) => l.id === id))
        return reply(404, {
          error: "Fit already removed. Reload your collection.",
        });
      if (!store.saveLooks(list.filter((l) => l.id !== id)))
        return reply(503, { error: "Could not remove fit." });
      archive.audit("Removed a saved fit");
      return reply(200, { ok: true });
    }
    if (path.startsWith("/security/"))
      return changeAccess(req, res, path, form);
    if (path === "/backups") {
      if (form.get("action") === "pin") {
        if (!archive.pin(form.get("id"), form.get("on") === "1"))
          return send(res, 409, "Unavailable or pin limit reached");
      } else if (form.get("action") === "create") {
        const avatar = await currentAvatar();
        if (!avatar) return send(res, 409, "Avatar unavailable");
        archive.snapshot(avatar, "Manual");
      } else return send(res, 400, "Unknown action");
      return send(res, 200, JSON.stringify(archive.report()), {
        "Content-Type": "application/json",
      });
    }
    if (path === "/clothing") {
      clothing
        .tick(scanner, store, archive, true)
        .catch(() => console.error("Clothing check unavailable"));
      return send(res, 303, "", { Location: "/clothing?check=1" });
    }
    if (path === "/monitor") {
      const data = scanner.load();
      data.paused = form.get("paused") === "1";
      scanner.save(data);
      return send(res, 303, "", { Location: "/scanner" });
    }
    if (path === "/logout") {
      archive.audit("Signed out");
      sessions.delete(sessionId(req));
      return send(res, 303, "", { Location: "/", "Set-Cookie": cookie("", 0) });
    }
    if (path === "/token") {
      const auth = session(req);
      auth.attempts = auth.attempts.filter(
        (t) => Date.now() - t < FAIL_WINDOW_MS,
      );
      if (auth.attempts.length >= 5)
        return send(
          res,
          429,
          securityPage("Wait 15 minutes before trying again."),
        );
      if (!same(form.get("password") || "", password)) {
        auth.attempts.push(Date.now());
        return send(
          res,
          403,
          securityPage(
            "Password confirmation failed. Return to Locker and try again.",
          ),
        );
      }
      if (
        !security.factor() ||
        !security.verify((form.get("code") || "").trim())
      ) {
        auth.attempts.push(Date.now());
        return send(
          res,
          403,
          securityPage(
            "Set up Locker two-factor sign-in and confirm the change with a fresh Locker code.",
            req,
          ),
        );
      }
      const token = (form.get("token") ?? "").trim();
      // Header values must be printable ASCII.
      if (!/^[\x21-\x7e]+$/.test(token))
        return send(res, 400, connection("That does not look like a token."));
      for (const id of sessions.keys())
        if (id !== sessionId(req)) sessions.delete(id);
      archive.audit("Account connection changed");
      state.token = token;
      store.logToken(token, "added");
      const stored = persist();
      return stored
        ? send(res, 303, "", { Location: "/studio" })
        : send(
            res,
            503,
            connection("Connection active until restart only. Check storage."),
          );
    }
    return send(res, 404, page("<p>Not found.</p>"));
  }

  const server = http.createServer((req, res) => {
    handle(req, res).catch((e) => {
      if (e instanceof scanner.Notice && !res.headersSent)
        return send(res, 413, "Request too large.");
      console.error("Web request failed", e.name);
      if (!res.headersSent)
        send(res, 500, page("<p>Something went wrong.</p>"));
    });
  });
  server.maxHeadersCount = 64;
  server.headersTimeout = 10000;
  server.requestTimeout = 30000;
  server.keepAliveTimeout = 5000;
  server.maxRequestsPerSocket = 100;
  try {
    clothing.collect(scanner.load(), store, archive.report().entries);
  } catch {
    console.error("Clothing index unavailable");
  }
  const checkClothing = clothing.schedule(server, scanner, store, archive);
  archive.schedule(server);
  dailyArt.schedule(server);
  server.once("close", scanner.monitor(store));
  server.listen(port, () => console.log(`Website listening on port ${port}`));
  return server;
}

module.exports = { startWeb };
