const instruments=require("./instruments");
const http = require("http");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { fetchAvatar, saveAvatar } = require("./bitmoji");

const security = require("./security");
const accessTools = require("./access");
const scenes=fs.readFileSync(path.join(__dirname,"entry-scene.js"),"utf8");
const uiScript = fs.readFileSync(path.join(__dirname,"tap.js"),"utf8")+"\n"+fs.readFileSync(path.join(__dirname,"access-ui.js"),"utf8")+
  "\nif(document.querySelector('.joinForm')){"+scenes+"\n}";
const uiSource = "'sha256-"+crypto.createHash("sha256").update(uiScript).digest("base64")+"'";
const { Sessions, REMEMBER_MS, valid: validSession } = require("./sessions");
const OWNER_COOKIE_SECONDS=400*86400;
const SESSION_MS = 8 * 60 * 60 * 1000;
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
const archive = require("./archive");
const studio = require("./private-studio");
const edition = require("./edition");
const notices=require("./notices");
const {decorate,banner}=require("./portrait");
const artCSS=fs.readFileSync(path.join(__dirname,"../studio/portrait.css"),"utf8");
const CSS = artCSS + fs.readFileSync(path.join(__dirname, "services.css"), "utf8");

// Bitmoji's own preview renderer draws an avatar from its item IDs. The token is not part of the address.
const PREVIEW = "https://preview.bitmoji.com";
const previewUrl = ({ gender, style, option_ids }) => {
  const ids = Object.entries(option_ids).filter(
    ([k, v]) =>
      Number.isInteger(v) &&
      !(v === -1 && ["outfit", "outerwear", "sock", "bag"].includes(k)),
  );
  return `${PREVIEW}/avatar-builder-v3/preview/body?${new URLSearchParams([["scale", 2], ["gender", gender], ["style", style], ["rotation", 0], ...ids])}`;
};
const note = (message) =>
  message
    ? `<p class="msg${/^(Bitmoji confirms|Token saved|Look saved|Look deleted)/.test(message) ? " good" : ""}" role="status">${esc(message)}</p>`
    : "";

const page = (
  body,
  { narrow = false } = {},
) => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel="icon" href="/sign.svg"><title>Locker 3.0 · Bitmoji studio</title><meta name="description" content="A private panel for changing the item IDs on your own Bitmoji.">
<meta name="theme-color" content="#101011"><style>${gateFonts}${CSS}</style></head><body>
<header class="top"><div class="top-in"><a href="/studio" class="word">${entryArt}Locker</a><a href="/studio#settings" class="settings34">Studio settings</a></div></header>
<main${narrow ? ' class="narrow"' : ""}>
${body}${notices.links}</main><script>${uiScript}</script></body></html>`;
class FormTooLarge extends Error {}
class AmbiguousForm extends Error {}
const policy = require("./password-policy");
const entryArt = fs.readFileSync(
  path.join(__dirname, "../studio/mark.svg"),
  "utf8",
);
const entryFont = (name, file, weight) =>
  `@font-face{font-family:${name};src:url(data:font/woff2;base64,${fs.readFileSync(require.resolve(file)).toString("base64")}) format('woff2');font-weight:${weight};font-display:swap}`;
const gateFonts =
  entryFont(
    "Anton",
    "@fontsource/anton/files/anton-latin-400-normal.woff2",
    "400",
  ) +
  entryFont(
    "Manrope",
    "@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
    "200 800",
  );
const entryCSS=gateFonts+artCSS+fs.readFileSync(path.join(__dirname, "entry.css"), "utf8");
const club = fs.readFileSync(path.join(__dirname,"../studio/club.svg"));

const loginForm = (message, custom=null) => {
  return `<!doctype html><html lang="en" data-effects="true"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#101011"><link rel="icon" href="/sign.svg"><title>Locker · Studio access</title><style>${entryCSS}</style></head>
<body>

<main>
<div class="mast"><div class="brand">${entryArt}Locker</div><span class="entryTag34">Avatar studio</span>
</div>
<div class="access">
<div class="posterDeck" aria-hidden="true">
  <div class="welcome35">
    <div class="frame36">
      <div class="orbit35"><span>✦</span><span>♡</span><span>✦</span></div>
      <strong>Your avatar.<br>Your style.</strong><img src="/club.svg" alt="">
    </div>
    <div class="frame36 selfie46">
      <div class="orbit35"><span>✦</span><span>♡</span><span>✦</span></div>
      <strong>New fit.<br>Post it.</strong>
      <div class="pose46"><img src="/club.svg" alt="">
        <svg viewBox="0 0 660 600" preserveAspectRatio="xMidYMax meet" focusable="false" stroke="#101017" stroke-width="9" stroke-linejoin="round" stroke-linecap="round">
          <g transform="rotate(-14 110 480)">
            <rect x="28" y="313" width="165" height="303" rx="33" fill="#7865d9"/>
            <rect x="21" y="313" width="159" height="303" rx="32" fill="#d4c6ff"/>
            <path d="M43 398v-47q0-15 17-15h80" stroke="white" stroke-width="6" fill="none"/>
            <rect x="40" y="334" width="51" height="93" rx="24" fill="#292339" stroke-width="6"/>
            <circle cx="65" cy="360" r="14" fill="#8785ff"/><circle cx="65" cy="401" r="14" fill="#8785ff"/>
            <circle cx="113" cy="357" r="9" fill="white" stroke-width="4"/>
            <path fill="#fffc00" d="M94 473q-42-41-43-3 1 23 45 52 49-35 43-56-9-26-45 7Z" stroke-width="6"/>
            <path fill="#2ddc85" d="M240 618q5-89-47-117l-40-11q-35 7-17 35l28 10q-43-6-37 22 0 11 24 16-31 1-23 32Z"/>
            <path fill="#2ddc85" d="M24 513q-34-43 0-78 32-12 39 9 4 17-19 31l-20 4"/>
            <path fill="#101017" d="M134 588h108l28 77H124Z"/>
          </g>
          <path fill="#ff639d" d="M60 175C-18 97 51 68 71 113 119 80 137 147 60 175Z" stroke-width="7"/>
          <path stroke="white" stroke-width="6" d="M41 124q-1-11 9-12"/>
        </svg>
      </div>
    </div>
    <div class="frame36 peace46">
      <div class="orbit35"><span>✦</span><span>♡</span><span>✦</span></div>
      <strong>Mix it up.<br>Stand out.</strong>
      <div class="pose46"><img src="/club.svg" alt="">
        <svg viewBox="0 0 660 600" preserveAspectRatio="xMidYMax meet" focusable="false" stroke="#101017" stroke-width="9" stroke-linejoin="round" stroke-linecap="round">
          <g transform="rotate(12 532 516)">
            <path fill="#2ddc85" d="M474 597q-52-49-27-112l44-19-24-104c-6-41 37-44 47-11l24 86 37-98c13-31 55-19 45 15l-38 115q20 84-26 126Z"/>
            <path fill="#0a9869" stroke="none" d="M458 512q24 62 96 50l-12 37-68-12Z"/>
            <path fill="#2ddc85" d="M485 493q-20-48 8-51 20-5 31 36l6 18q3 29-23 22m-41 7q-47-50-12-66 17-7 39 34l7 13q5 28-21 28Z"/>
            <path fill="#39eb94" d="M575 516q5-35-44-38-36 1-25 27 5 10 27 12-23 4-29 24"/>
            <path fill="#161624" d="M452 559l119 13 3 78H418Z"/>
            <path fill="#ffed27" d="M441 585l125 12-4 62H421Z"/>
            <path stroke="white" stroke-width="6" d="M488 359l9 34m98-49-12 32"/>
          </g>
          <path fill="white" stroke-width="5" d="M535 38l9 36 33 8-33 9-9 36-9-36-33-9 33-8Z"/>
        </svg>
      </div>
    </div>
    <div class="slides45"><i></i><i></i><i></i></div>
  </div>
</div>
<form method="post" action="${custom.action}" class="joinForm">
      <div class="signal"><i></i> Locker account</div>
      <h1>${esc(custom.title)}</h1>
      ${message ? '<p class="notice" role="alert">'+esc(message)+'</p>' : ""}
      ${custom.body}</form></div>
<footer>${notices.links}<time></time></footer>
</main>
<script>${uiScript}</script></body></html>`;

};
function startWeb({ password, port, state, persist, store }) {
  if(typeof password!=="string"||!password.trim())throw Error("Locker requires a non-empty site password.");
  const sessions = new Sessions(password);
  const profiles = require("./profiles");
  const accounts = profiles.registry(state, persist);
  const enrol = require("./enrol");
  const vault=accessTools.create(accounts,password);
  const centre=require("./centre").create();
  const passkeys=require("./passkeys").create(vault);
  const restores=require("./restore");
  const locked=()=>centre.get().locked;
  function resetSessions(id) {
    if(id==="main")scans.pause();
    access.cancel(id);
    for(const [key,auth] of sessions)if(owner(auth.account)===id)sessions.delete(key);
  }
  function logout(res,location="/signin",wipe=false) {
    return send(res,303,"",{Location:location,"Set-Cookie":[cookie("",0),
      accessTools.expire("__Host-enrol"),accessTools.expire("__Host-locker-check"),
      ...(wipe?[accessTools.expire("__Host-locker-profiles")]:[])],
      ...(wipe?{"Clear-Site-Data":'"storage", "cache"'}:{})});
  }
  const owner = key => accounts.get(key || "main")?.login ? key : "main";
  const sameOwner = auth => owner(auth.account) === owner(profiles.id());
  const allowedAccounts = () => accounts.all().filter(row => owner(row.id) === owner(profiles.id()));
  function endSessions(except) {
    for (const [id,auth] of sessions)
      if (id !== except && sameOwner(auth)) sessions.delete(id);
  }
  function checkPassword(value) {
    return vault.verify(owner(profiles.id()),value);
  }
  const activeToken = () => accounts.get()?.token;
  function replaceConnection(req, key, token) {
    // A replacement can change the identity behind this slot. Invalidate
    // other sessions using it before allowing a different credential.
    for (const [id, auth] of sessions)
      if (id !== sessionId(req) && (auth.account || "main") === key)
        sessions.delete(id);
    portraits.delete(session(req));
    eyes.stop(key);
    accounts.update(key, token);
    friendCache.delete(key);
    if(key==="main")session(req).alert="Main connection updated. Your Locker profile and saved looks were kept.";
  }
  function selectAccount(req, res, account) {
    const auth = session(req);
    if (!auth || !accounts.get(account) || owner(account) !== owner(auth.account)) return send(res, 409, "Reload your accounts.");
    // Rotate the form secret. Tabs opened before the switch cannot post on
    // behalf of the newly selected account, even for identical avatars.
    eyes.stop(auth.account,eyeBinding(auth));
    sessions.set(sessionId(req), {
      ...auth, account, firstVisit:false, resumeKey:null, resumeUntil:0, csrf: security.random(), setup: undefined,
    });
    return send(res, 303, "", { Location: "/studio" });
  }
  let busy = false;
  const rawSession = (req) => {
    const raw = /(?:^|;\s*)__Host-locker=([a-f0-9]{64})(?:;|$)/.exec(
      req.headers.cookie || "",
    )?.[1];
    return raw;
  };
  const sessionId=req=>{
    const raw=rawSession(req);
    return raw && sha(raw).toString("hex");
  };
  function session(req) {
    const id = sessionId(req);
    const value = sessions.get(id);
    const now = Date.now();
    if (!value || !accounts.get(value.account || "main")) return null;
    if ((locked()&&value.account!=="main")||!validSession(value, now)||ops.permissions(value.account).suspended) {
      sessions.delete(id);
      return null;
    }
    if(req.url!=="/security/measurements"&&!/^\/studio\/(live|friends|scan-job|friend-portrait|inbox|rgb-eyes)(?:[/?]|$)/.test(req.url))value.active = now;
    return value;
  }
  const signedIn = (req) => Boolean(session(req));
  function issue(req, res, location = "/", remember = false, account = profiles.id(), fresh = false, shortcut = null, newKey = null, resumeKey = null) {
    if(locked()&&account!=="main")return send(res,503,page('<p>Member access is paused.</p><a href="/signin">Back to sign-in</a>'));
    if(ops.permissions(account).suspended){
      const reason=ops.notices(account)[0];
      return send(res,403,page('<h2>Access suspended</h2><p>'+esc(reason)+'</p><a href="/contact">Request a review</a> · <a href="/signin?manual">Sign in to another account</a>'));
    }
    const permanent=account==="main";
    if(!permanent||!deviceKey(resumeKey))resumeKey=null;
    if(permanent)remember=true;
    const duration = permanent ? OWNER_COOKIE_SECONDS*1000 : remember ? REMEMBER_MS : SESSION_MS;
    const id = security.random(),
      now = Date.now();
    sessions.delete(sessionId(req));
    for (const [key, v] of sessions)
      if (!validSession(v, now)) sessions.delete(key);
    const mine = [...sessions].filter(([,v])=>owner(v.account)===owner(account));
    while (!permanent && mine.length >= 4) sessions.delete(mine.shift()[0]);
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
    const identity=owner(account);
    if(fresh)centre.count("joins");
    const browser=accessTools.browser(req,identity);
    vault.audit(identity,"Signed in · "+device);
    if(!browser.known){
      vault.audit(identity,"New device · "+device);
      for(const v of sessions.values())if(owner(v.account)===identity)
        v.alert="New sign-in on "+device+" · "+new Date(now).toISOString().slice(0,16).replace("T"," ")+" UTC. Review devices in Security.";
    }
    sessions.set(sha(id).toString("hex"), {
      newKey, resumeKey, resumeUntil:resumeKey?now+REMEMBER_MS:undefined,
      remember, account, fresh, firstVisit:fresh,
      device:device+" · "+(/Edg/.test(agent)?"Edge":/Firefox|FxiOS/.test(agent)?"Firefox":/Chrome|CriOS/.test(agent)?"Chrome":/Safari/.test(agent)?"Safari":"Web"),
      ref: security.random(),
      created: now,
      expiry: permanent ? Number.MAX_SAFE_INTEGER : now + duration,
      active: now,
      csrf: security.random(),
      attempts: [],
    });
    return send(res, 303, "", {
      Location: location,
      "Set-Cookie": [cookie(id,duration/1000),browser.cookie,accessTools.expire("__Host-locker-check"),...(shortcut?[shortcut]:[]),...(fresh?[accessTools.expire("__Host-enrol")]:[])],
    });
  }
  function guard(req, form) {
    const auth = session(req);
    if (!auth || form.getAll("_csrf").length!==1 || (auth.account || "main") !== profiles.id() || !same(form.get("_csrf") || "", auth.csrf)) return false;
    return true;
  }
  const passwordField =
    '<label for="confirm-password">Current Locker password</label><input id="confirm-password" type="password" name="password" autocomplete="current-password" required>';
  const otpField =
    '<label for="otp">Authenticator or recovery code</label><input id="otp" name="code" autocomplete="one-time-code" autocapitalize="none" maxlength="32" required>';
  const ops=require("./operations");
  const friends=require("./friends").create(accounts,id=>ops.permissions(id).chat);
  const tester=require("./tester").create();
  const catalogueStyles=new WeakMap();
  const scans=require("./scan-job").create(tester,undefined,()=>{
    const token=accounts.get("main").token;
    return locked()||!token?null:security.digest(JSON.stringify([token,vault.get("main").binding,vault.get("main").hash])).toString("hex");
  });
  function jobAccess(sid,auth,token){
    return ()=>sessions.get(sid)===auth&&auth.account==="main"&&validSession(auth)&&accounts.get("main")?.token===token&&!!token;
  }
  const invitations=require("./invitations");
  const generated=new WeakMap();
  // Require a session explicitly issued for Main as well as the active Main profile.
  const isAdmin = auth => auth?.account === "main" && profiles.id()==="main" && !profiles.independent();
  function appearance(id,shared=false) {
    try { return friends.appearance(id,shared); }
    catch { return shared ? undefined : {scene:"Vice",frame:"Bare"}; }
  }
  const portraits=new WeakMap(), roster=new WeakMap();
  const friendCache=new Map();
  async function friendPortrait(req,res,thread){
    const auth=session(req),id=auth?.account;
    if(!id||id!==profiles.id()||!validSession(auth))return send(res,401,"");
    const row=friends.portrait(id,thread);
    if(!row?.token)return send(res,404,"");
    const stamp=sha(row.token).toString("hex");
    let cached=friendCache.get(row.id);
    if(!cached||cached.stamp!==stamp||cached.until<Date.now()){
      if(friendCache.size>=120)friendCache.delete(friendCache.keys().next().value);
      cached={stamp,until:Date.now()+90000,url:fetchAvatar(row.token).then(portraitUrl).catch(()=>null)};
      friendCache.set(row.id,cached);
    }
    const url=await cached.url;
    if(!url||session(req)!==auth||!validSession(auth)||friends.portrait(id,thread)?.token!==row.token)return send(res,404,"");
    return send(res,302,"",{Location:url,"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer"});
  }
  async function memberPortrait(req,res,id,linked=false){
    const auth=session(req);
    const allowed=()=>linked ? !!auth&&owner(auth.account)===owner(id)&&!!accounts.get(id) : isAdmin(auth);
    if(!allowed())return send(res,auth?403:401,"");
    const row=accounts.get(id);
    if(!row?.token)return send(res,404,"");
    // A new connection creates a new registry row. Coalesce concurrent thumbnail requests.
    let cached=roster.get(row);
    if(!cached||cached.until<=Date.now()){
      cached={until:Date.now()+120000,url:fetchAvatar(row.token).then(portraitUrl).catch(()=>null)};
      roster.set(row,cached);
    }
    const url=await cached.url;
    if(session(req)!==auth||!allowed())return send(res,403,"");
    if(!url||accounts.get(id)?.token!==row.token||roster.get(row)!==cached)return send(res,404,"");
    return send(res,302,"",{Location:url,"Referrer-Policy":"no-referrer"});
  }
  const portraitUrl=avatar=>previewUrl({...avatar,option_ids:studio.filter(avatar.option_ids)});
  function profileHeader(req,admin){
    const auth=req&&session(req),profile=accounts.get(),main=isAdmin(auth);
    const url=profile.token?(portraits.get(auth)||"/security/portrait"):"/sign.svg";
    const style=appearance(profiles.id());
    const role=main?"Administrator":profile.login?"Member":"Linked profile";
    return `<div class="vaultHead" data-display-profile="${esc(profiles.id())}">
      <nav><a href="/studio">← Locker</a><a href="/security" ${!admin?'aria-current="page"':""}>Security</a>${main?`<a href="/security/admin" ${admin?'aria-current="page"':""}>Admin</a>`:""}</nav>
      <div class="memberPass art28">${decorate(`<div class="passFace"><img src="${esc(url)}" referrerpolicy="no-referrer" alt=""></div>`,style)}
      <div><small>${role}</small><b class="${main?"owner36":""}">@${esc(profile.name)}</b><span>${ops.connection(profile)}</span></div>
      <a href="/connection">Accounts →</a>${banner(style)}</div>
      <div class="title34"><h2>${admin?"Administration":"Security Centre"}</h2>
      <nav aria-label="Jump to section">${(admin?
        [["overview34","Overview"],["members34","Members"],["reports28","Reports"],["office","Inbox"],["/security/tester","ID tester ↗"],["/security/invitations","Invitations ↗"]]:
        [["section01","Password"],["section02","Two-factor"],["section03","Devices"],["section04","Events"],["section05","Backups"],["section06","Privacy"]]
      ).map(([to,text])=>`<a href="${to.startsWith("/")?to:"#"+to}">${text}</a>`).join("")}</nav></div></div>`;
  }
  function manager(req,res){
    const auth=session(req);
    if(!auth)return access.login(res,"Please sign in to continue.",401,false);
    if(!isAdmin(auth))return send(res,403,page('<a href="/security">Access denied</a>'));
    if(req.url.split("?")[0]==="/security/admin"){
      const fields=id=>passwordField.replaceAll("confirm-password","admin-"+id)+(security.factor()?otpField.replaceAll('"otp"','"otp-'+id+'"'):"");
      return send(res,200,page(profileHeader(req,true)+instruments.panel(fields,ops.schedule())+centre.dashboard(esc,fields)+ops.dashboard(accounts,esc,fields,[...sessions].filter(([,v])=>validSession(v)).map(([,v])=>v),portraits.get(auth)||"/security/portrait",(id,html)=>decorate(html,appearance(id,id!==profiles.id())))+friends.reports(esc,fields)+notices.office(esc,fields)));
    }
    const batch=generated.get(auth);
    generated.delete(auth);
    const credentials=id=>passwordField.replaceAll("confirm-password","password-"+id)+
      (security.factor()?otpField.replaceAll('"otp"','"otp-'+id+'"'):"");
    return send(res,200,page(invitations.dashboard(accounts,esc,credentials,req.url,batch?.until>Date.now()?batch.codes:[])));
  }
  function securityPage(message = "", req) {
    const now = Date.now();
    const points=restores.points();
    const latest=points.find(p=>!p.undo);
    const activeDevices = [...sessions].filter(([, v]) => sameOwner(v) && validSession(v, now));
    const current=req&&sessionId(req);
    const devices = activeDevices.sort(([a,x],[b,y])=>Number(b===current)-Number(a===current)||y.active-x.active)
      .map(
        ([id, v]) =>
          '<div class="part"><span>' +
          esc(v.label?v.label+" · "+v.device:v.device) +
          (v.expiry===Number.MAX_SAFE_INTEGER ? " · Until signed out" : v.remember ? " · Remembered until " + new Date(v.expiry).toISOString().slice(0,10) : "") +
          (v.resumeKey&&v.resumeUntil>now?" · Device restore through "+new Date(v.resumeUntil).toISOString().slice(0,10):"")+
          " · Last active " +
          new Date(v.active).toISOString().slice(0, 16).replace("T", " ") +
          " UTC</span>" +
          '<details><summary>Rename device</summary><form method="post" action="/security/device"><input type="hidden" name="deviceRef" value="'+v.ref+'"><label>Device name<input name="label" maxlength="40" required value="'+esc(v.label||"")+'"></label><button>Save name</button></form></details>'+
          (req && sessionId(req) === id
            ? " · This session"
            : '<form method="post" action="/security/revoke"><input type="hidden" name="ref" value="' +
              v.ref +
              '"><button>Sign out</button></form>') +
          "</div>",
      )
      .join("");
    let events = "";
    try {
      events = profiles.run(owner(profiles.id()),()=>archive.report(),profiles.independent())
        .events.filter((e) =>
          /^(Signed|Sign-in|Session|Two-factor|Account connection|New device|Password|Recovery|Registration)/.test(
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

    const factor=security.factor();
    const id=owner(profiles.id());
    const row=accounts.get(id);
    const action=(name,label,body="",warning=false)=>`<details class="control"><summary>${label}</summary>
      <form method="post" action="/security/${name}">${body}
      ${passwordField.replaceAll("confirm-password","password-"+name)}
      ${factor?otpField.replaceAll('"otp"','"otp-'+name+'"'):""}
      <button class="${warning?"danger":"primary"}">${label}</button></form></details>`;
    const group=(number,name,body)=>`<section class="centre" id="section${number}"><h3><em>${number}</em>${name}</h3>${body}</section>`;

    const count=factor?.backups?.length||0;
    const alert=req && session(req)?.alert;
    return page(
      profileHeader(req,false)+note(message || alert || "")+
      `<div class="guards">
        <article><small>Two-factor sign-in</small><b>${factor?"Enabled":"Off"}</b></article>
        <article><small>Recovery key</small><b>${vault.get(id).recovery?"Created":"Not set"}</b></article>
        <article><small>Active sessions</small><b>${[...sessions.values()].filter(v=>sameOwner(v)&&validSession(v,now)).length}</b></article>
      </div><div class="securityGrid">`+
      group("01","Password & recovery",
        '<p>Use a unique password. Save the recovery key in a password manager for username lookup and password resets.</p>'+
        (profiles.id()===id?action("username","Change username",`<p>Current handle <b>@${esc(row.name)}</b>. Changing it updates sign-in and Friends. Previous handles stay reserved.</p>
        <label>New Locker username<input name="handle" required autocomplete="off" autocapitalize="none" spellcheck="false" minlength="${id==="main"?1:3}" maxlength="${id==="main"?128:32}" pattern="[a-zA-Z0-9_]+" placeholder="${id==="main"?"Username":"3–32 characters"}"></label>
        <small>Letters, digits and underscores. Names are saved in lowercase.</small>`):"")+
        action("password","Change password",'<label>New password · 15+ characters<input name="next" type="password" required minlength="15" maxlength="256" autocomplete="new-password"></label><label>Repeat password<input name="repeat" type="password" required minlength="15" maxlength="256" autocomplete="new-password"></label>')+
        action("key",vault.get(id).recovery?"Replace recovery key":"Create recovery key","<p>Any previous key will stop working.</p>"))+
      group("02","Two-factor sign-in",
        (factor?`<p>Enabled · ${count} recovery codes left</p>`:'<p>Optional. Scan a QR code with your authenticator.</p>')+
        (factor?action("codes","Regenerate recovery codes","<p>Replaces all existing backup codes.</p>")+action("disable","Disable two-factor sign-in","",true):action("start","Set up authenticator")))+
      (isAdmin(req&&session(req))?group("PK","Passkeys",
        '<p>Use a device passkey instead of your password at sign-in. Two-factor verification stays on if enabled. Changing or resetting your password clears enrolled keys.</p>'+
        passkeys.list().map(key=>action("passkey-remove","Remove "+esc(key.label)+' · '+new Date(key.created).toISOString().slice(0,10),'<input type="hidden" name="id" value="'+esc(key.id)+'">',true)).join("")+
        '<details><summary>Add a passkey</summary><form method="post" action="/security/passkey-start"><label>Device name<input name="label" required maxlength="40" placeholder="My phone"></label>'+passwordField+(factor?otpField:"")+'<button type="button" class="primary" data-key-add>Register passkey</button><p role="status"></p></form></details>'):"")+
      group("03","Active sessions",
        '<p>'+activeDevices.length+' active · '+activeDevices.filter(([,v])=>v.active>now-300000).length+' seen in the last 5 minutes</p>'+
        (activeDevices.length>1?'<details><summary>Sign out other sessions</summary><form method="post" action="/security/others"><button>Keep only this session</button></form></details>':"")+
        (id==="main"?"<p>Owner devices stay signed in until revoked or signed out.</p>":"<p>30 minutes idle or eight hours total. Remembered browsers stay signed in for up to 30 days.</p>")+devices+
        '<form method="post" action="/security/end"><button>Sign out on all devices</button></form>')+
      group("04","Recent security events",events||"<p>No recent activity.</p>")+
      group("05","Encrypted backups",
        "<p>@"+esc(accounts.get().name)+" · Latest point · "+(latest?points.filter(p=>p.file===latest.file).map(p=>p.label).join(" / "):"None yet")+"</p>"+
        "<p>Restore one category at a time. Device drafts, review reports, chat, login details and the connected avatar are excluded.</p>"+
        "<p>Daily on this server, up to seven days. Close other tabs before restoring. Restore affects this profile only. You can undo the last restore per category.</p>"+
        action("backup","Back up now","<p>Updates today’s restore point for this profile.</p>")+action("restore","Restore a backup",'<label>Restore point<select required name="point"><option value="">Choose a date and category</option>'+points.map(x=>'<option value="'+x.id+'">'+x.label+'</option>').join("")+'</select></label><label><input required type="checkbox" name="confirm" value="yes"> Replace this category with its saved version</label>',true))+
      group("06","Privacy & access",
        '<form method="post" action="/security/forget"><button>Revoke setup on this browser</button></form>'+
        (id==="main"?action("revoke-setup","Revoke all setup permissions","<p>Revokes all active invitations and unfinished setups. Existing accounts stay active.</p>"):"")+
        '<a href="/connection">Manage Bitmoji connection ↗</a>'+
        '<details class="control"><summary>Clear this browser</summary><p>Signs you out and removes cached Locker data, including unsynced local projects for every account in this browser.</p><form method="post" action="/security/clear"><button class="danger">Clear data and sign out</button></form></details>'+
        (profiles.independent()?action("delete","Delete independent account",
          `<p>Permanently delete this Locker login, saved connection and server wardrobe. Snapchat is unaffected. Local data for this profile will be removed from this browser. Clear other devices separately.</p><label>Type DELETE ${esc(row.name)}<input name="confirmation" autocomplete="off" required></label>`,true):""))+
      '</div><form class="exitClub" method="post" action="/logout"><button>Sign out</button></form>'
    );
  }
  async function changeAccess(req, res, path, form) {
    const auth = session(req);
    const identity=owner(profiles.id());
    const managing=["/security/passkey-start","/security/passkey-remove","/security/announce","/security/lockdown","/security/moderate","/security/report-status","/security/privacy","/security/controls","/security/invitation-create","/security/invitation-revoke"].includes(path);
    if(managing && !isAdmin(auth))return send(res,403,securityPage("Access denied.",req));
    if([...form.keys()].some(k=>form.getAll(k).length!==1))return send(res,400,"Invalid form.");
    if(path==="/security/device"){
      const name=(form.get("label")||"").trim();
      const entry=[...sessions].find(([,v])=>sameOwner(v)&&v.ref===form.get("deviceRef"));
      if(!entry||!name||name.length>40||/[\p{Cc}\p{Cf}]/u.test(name))return send(res,400,securityPage("Check the device name.",req));
      const [key,v]=entry;v.label=name;sessions.set(key,v);
      return send(res,303,"",{Location:"/security"});
    }
    if(path==="/security/forget")
      return send(res,303,"",{Location:"/security","Set-Cookie":accessTools.expire("__Host-enrol")});
    if(path==="/security/clear"){
      sessions.delete(sessionId(req));
      return logout(res,"/signin?clear",true);
    }
    if(path==="/security/others"){
      const current=req&&sessionId(req);
      if(!current||sessions.get(current)!==auth)return send(res,403,"Session changed.");
      endSessions(current);
      archive.audit("Session revoked · Other devices");
      return send(res,303,"",{Location:"/security#section03"});
    }
    if (path === "/security/revoke") {
      for (const [id, v] of sessions)
        if (sameOwner(v) && v.ref === form.get("ref") && id !== sessionId(req)) {
          sessions.delete(id);
          archive.audit("Session revoked");
        }
      return send(res, 303, "", { Location: "/security" });
    }
    if (path === "/security/end") {
      archive.audit("Signed out on all devices");
      endSessions();
      access.cancel(identity);
      if(identity==="main"){accessTools.revoke();scans.pause();}
      return logout(res);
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
    function setupForm(retry){
      return send(
        res,
        retry?400:200,
        page(
          (retry?'<p role="alert">Invalid code. Try a fresh code from the same authenticator.</p>':'')+'<h2>Connect authenticator</h2><p>Scan this QR code in your authenticator app, or enter the setup key below. Keep both private.</p>'+
            accessTools.qrCode(auth.setup.secret,accounts.get(identity).name)+
            '<small data-until="'+auth.setup.until+'">Ten minutes to confirm</small><code style="overflow-wrap:anywhere">' +
            security.base32(auth.setup.secret) +
            "</code>" +
            '<form method="post" action="/security/confirm"><label for="code">Six-digit code</label><input id="code" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" required><button class="primary">Confirm and enable</button></form><a href="/security">Cancel</a>',
        ),
      );
    }
    if (path === "/security/confirm") {
      const pending = auth.setup;
      const codes =
        pending &&
        pending.until > Date.now() &&
        security.enable(pending.secret, form.get("code") || "");
      if(!codes && pending && pending.until>Date.now() && !security.factor())return setupForm(true);
      if (!codes)
        return send(
          res,
          400,
          securityPage("Code invalid or setup expired. Start again."),
        );
      endSessions(sessionId(req));
      access.cancel(identity);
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
    const onboarding = path === "/security/start" && auth.fresh && form.get("onboarding")==="yes" &&
      Date.now()-auth.created < 300000;
    if ((!onboarding && !await checkPassword(form.get("password") || "")) || session(req)!==auth)
      return send(res, 403, securityPage("Could not confirm your identity."));
    auth.fresh = false; delete auth.newKey;
    if(managing || ["/security/backup","/security/restore","/security/username","/security/password","/security/key","/security/codes","/security/delete","/security/revoke-setup"].includes(path)){
      const fail=message=>send(res,400,securityPage(message,req));
      const value=form.get("next");
      if(path==="/security/username"){
        if(profiles.id()!==identity || (identity==="main" && !isAdmin(auth)))return fail("Switch to your sign-in profile first.");
        const handle=require("./handles").parse(form.get("handle"),identity==="main");
        if(!handle || handle===accounts.get(identity).name || accounts.taken(handle,identity))
          return fail("Choose a different username. That name is invalid, reserved or taken.");
      }
      if(path==="/security/password" && (!accessTools.valid(value,form.get("repeat")) || value===form.get("password") || value===activeToken()))
        return fail("Choose a new, matching password of at least 15 characters.");
      if(path==="/security/password" && policy.predictable(value,accounts.get(identity).name))
        return fail(policy.guidance);
      if(path==="/security/delete" && (!profiles.independent() || busy || form.get("confirmation")!=="DELETE "+accounts.get().name))
        return fail("Check the confirmation text and finish any pending save.");
      if(path==="/security/revoke-setup" && identity!=="main")return fail("Access denied.");
      const next=path==="/security/password"?await accessTools.credential(value):null;
      if(session(req)!==auth || (managing && !isAdmin(auth)) || !security.verify((form.get("code")||"").trim()))
        return fail("Could not confirm your identity.");
      auth.attempts=[];
      if(path==="/security/passkey-start"){
        const label=(form.get("label")||"").trim();
        if(!label||label.length>40||/[\p{Cc}\p{Cf}]/u.test(label)||passkeys.list().length>=10)return fail("Add a name or remove an older passkey.");
        const result=await passkeys.begin(req,auth,accounts.get().name,label);
        return send(res,200,JSON.stringify(result),{"Content-Type":"application/json"});
      }
      if(path==="/security/passkey-remove"){
        if(!passkeys.remove(form.get("id")))return fail("Passkey unavailable.");
        access.cancel("main");archive.audit("Passkey removed");
        return send(res,303,"",{Location:"/security"});
      }
      if(path==="/security/backup"||path==="/security/restore"){
        if(busy)return fail("Finish saving before changing backups.");
        if(path==="/security/backup"){
          archive.checkpoint(true);
          return send(res,200,securityPage("Backup checked. Restore points appear after you save a look or sync your collection.",req));
        }
        if(form.get("confirm")!=="yes"||!restores.restore(form.get("point")))return fail("This category is unavailable at that restore point.");
        archive.audit("Restored wardrobe backup");
        return send(res,200,securityPage("Category restored. Reopen the studio to see it.",req));
      }
      if(path==="/security/lockdown"||path==="/security/announce"){
        if(path==="/security/announce"){
          const notice=(form.get("message")||"").trim();
          if(notice.length>280)return fail("Shorten the announcement.");
          centre.change({notice,at:Date.now()});archive.audit("Updated announcement");
        }else{
          if(!["on","off"].includes(form.get("state")))return fail("Choose a state.");
          centre.change({locked:form.get("state")==="on"});
          if(locked()){
            scans.pause();accessTools.revoke();
            for(const row of accounts.all())if(row.id!=="main")access.cancel(row.id);
            for(const [key,v] of sessions)if(v.account!=="main")sessions.delete(key);
          }
          archive.audit(locked()?"Lockdown enabled":"Lockdown lifted");
        }
        return send(res,303,"",{Location:"/security/admin"});
      }
      if(path==="/security/username"){
        if(!accounts.rename(identity,form.get("handle")))return fail("Choose a different username. That name is invalid, reserved or taken.");
        access.cancel(identity);
        archive.audit("Account username changed");
        return send(res,303,"",{Location:"/security"});
      }
      if(path==="/security/moderate"){
        const target=form.get("account"),op=form.get("operation");
        if(!ops.moderate(form,accounts,profiles.id()))return fail("Action not applied. Check your selection, reason and confirmation, then reload the dashboard.");
        if(op==="suspend"||op==="signout")resetSessions(target);
        archive.audit("Member action · "+op);
        return send(res,303,"",{Location:"/security/admin#profile-"+target});
      }
      if(path==="/security/report-status"){
        if(!friends.review(form.get("report"),form.get("status")))return fail("Report unavailable. Reload the dashboard.");
        archive.audit("Updated message report status");
        return send(res,303,"",{Location:"/security/admin#reports28"});
      }
      if(path==="/security/privacy"){
        if(!notices.update(form))return fail("Check the public operator details or request reference.");
        archive.audit("Updated privacy administration");
        return send(res,303,"",{Location:"/security/admin#office"});
      }
      if(path==="/security/controls"){
        if(!ops.change(form,accounts))return fail("Check the selected account or UTC maintenance dates.");
        archive.audit("Updated studio controls");
        return send(res,303,"",{Location:"/security/admin"});
      }
      if(managing){
        if(path==="/security/invitation-create"){
          const batch=invitations.batch(form);
          if(!batch)return fail("Check the label, expiry, usage limit and quantity (1–100).");
          accounts.issue(batch.rows);
          generated.set(auth,{codes:batch.codes,until:Date.now()+60000});
          archive.audit("Generated "+batch.codes.length+" setup codes");
        }else{
          if(!accounts.revoke(form.get("id")))return fail("Invitation unavailable.");
          archive.audit("Revoked invitation");
        }
        return send(res,303,"",{Location:"/security/invitations"});
      }
      if(path==="/security/revoke-setup"){
        accounts.revoke();
        accessTools.revoke();
        archive.audit("Registration permissions revoked");
        return send(res,200,securityPage("All setup permissions revoked.",req));
      }
      if(path==="/security/delete"){
        ops.prune(identity);
        friends.erase(identity);
        resetSessions(identity);
        const removeCookie=access.forget(req,identity);
        accounts.remove(identity);
        return send(res,200,page(`<h2>Account deleted</h2><p data-erased="${identity}">Your independent Locker account has been removed.</p><a href="/signin">Return to sign-in</a>`),
          {"Set-Cookie":[cookie("",0),accessTools.expire("__Host-enrol"),accessTools.expire("__Host-locker-check"),...(removeCookie?[removeCookie]:[])]});
      }
      if(path==="/security/codes"){
        if(!security.factor())return fail("Enable two-factor sign-in first.");
        const codes=security.renew();
        access.cancel(identity);
        archive.audit("Recovery codes replaced");
        return send(res,200,page('<h2>Save these codes</h2><p>Shown once. The old backup codes no longer work.</p><pre>'+codes.join("\n")+'</pre><a href="/security">Security Centre</a>'));
      }
      if(next)resetSessions(identity);
      const key=next?vault.replace(identity,next):vault.issueKey(identity);
      vault.audit(identity,next?"Password changed":"Recovery key replaced");
      return send(res,200,page(`<h2>Save your recovery key</h2><p>${next?"Password changed. Sign in again on all devices. ":""}This replaces your old key. Store it privately.</p><pre>${key}</pre><a href="${next?"/signin":"/security"}">${next?"Sign in":"Security Centre"}</a>`),next?{"Set-Cookie":cookie("",0)}:{});
    }
    if (path === "/security/start" && !security.factor()) {
      auth.setup = {
        secret: crypto.randomBytes(20),
        until: Date.now() + 600000,
      };
      auth.attempts.pop();
      return setupForm(false);
    }
    if (
      path === "/security/disable" &&
      security.factor() &&
      security.verify(form.get("code") || "")
    ) {
      security.disable();
      archive.audit("Two-factor disabled");
      endSessions();
      return issue(req, res);
    }
    return send(res, 400, securityPage("Could not confirm that change."));
  }

  // The changes typed into the form, as { category: id }.
  // Compare the rendered base with the fresh avatar immediately before writing.
  const revision = (avatar) =>
    sha(
      JSON.stringify([
        profiles.id(),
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
  function connection(message = "", repair = false) {
    const rows = allowedAccounts();
    const current = accounts.get();
    const list = rows.map(row => {
      const here = current?.id === row.id;
      return `<form class="profileRow" method="post" action="/accounts/switch">
        <input type="hidden" name="account" value="${row.id}">
        <div><strong class="${row.id==="main"?"owner36":""}">${esc(row.name)}</strong><small>${here ? "Selected" : "Saved profile"}${row.token ? "" : " · Disconnected"}</small></div>
        ${here ? '<span aria-label="Selected">●</span>' : '<button>Switch</button>'}
      </form>`;
    }).join("");
    const controls = security.factor() ? `
      <form class="profileEditor" method="post" action="/token">
        <label for="action">Connection</label>
        <select id="action" name="action">
          ${profiles.independent() ? "" : '<option value="add">Add another account</option>'}
          <option value="refresh"${repair?" selected":""}>Reconnect ${esc(current.name)}</option>
          ${current.id !== "main" && current.token ? '<option value="disconnect">Disconnect this account</option>' : ""}
        </select>
        <p>Use Reconnect only for the same account. It keeps that profile’s wardrobe. Disconnect removes its token and keeps its saved looks.</p>
        ${profiles.independent() ? "" : '<label for="nickname">Name for a new account (optional)</label><input id="nickname" name="nickname" maxlength="32" placeholder="e.g. Second account" autocomplete="off">'}
        <label for="t">Bitmoji token</label>
        <p>The administrator can see connected portraits. Read <a href="/privacy">Privacy</a> and the <a href="/terms">Terms</a> before connecting.</p>
        <input id="t" name="token" type="password" placeholder="Leave blank to disconnect" autocomplete="off" maxlength="6000">
        ${passwordField}${otpField}
        <button class="primary">Confirm connection</button>
      </form>` : '<p>Enable two-factor sign-in in Security before adding or reconnecting an account.</p>';
    return page(
      '<a href="/studio">← Locker</a><h2>Accounts</h2>' + note(message) +
      '<p class="intro">Switching reloads this device. Use a separate sign-in for accounts with their own password.</p>' +
      list + '<div class="accountLinks34"><a href="/signin?switch=1">Sign in to another account</a><a href="/join">Create account</a></div>' + controls +
      '<a href="/security">Sign-in &amp; security</a><form method="post" action="/logout"><button>Sign out</button></form>',
      { narrow: true },
    );
  }
  const currentAvatar = async () => {
    if (!activeToken()) return undefined;
    try {
      const avatar = await fetchAvatar(activeToken());
      ops.record("Verified");
      try {
        store.addSeen(avatar.option_ids);
      } catch {
        console.warn("Worn history unavailable");
      }
      return avatar;
    } catch (error) {
      ops.record(error.auth?"Renew connection":"Check unavailable");
      if(error.auth) return null;
      return undefined;
    }
  };

  function eyeBinding(auth){
    const token=accounts.get(auth.account)?.token;
    return token&&auth.ref?sha(JSON.stringify([auth.account,auth.ref,token])).toString("hex"):null;
  }
  const eyes=require("./rgb-job").create({
    accounts,available:()=>!busy,
    authorised(id,binding){
      const limits=ops.permissions(id);
      if(!binding||locked()||limits.suspended||limits.editing||limits.maintenance)return false;
      for(const auth of sessions.values()){
        if(auth.account===id&&validSession(auth)&&eyeBinding(auth)===binding)return true;
      }
      return false;
    },
    async apply(base,colour,authorised){
      busy=true;
      try{
        const report={rgb:true,authorised};
        const message=await applyChanges(new URLSearchParams({_base:base}),{pupil_tone:colour},null,report);
        if(!message.startsWith("Bitmoji confirms"))return {error:message,retryAt:report.retryAt};
        if(!report.returnedBase||report.expectedBase!==report.returnedBase)
          return {error:"Other avatar settings changed. Reload before continuing."};
        return {base:report.returnedBase,original:report.original};
      }finally{busy=false}
    }
  });
  const pendingChecks = new WeakMap();
  // An acknowledgement is valid only for the same session and returned fields.
  const confirmations = new WeakMap();
  function readback(expected, actual) {
    return Object.entries(expected).map(([field,wanted])=>({
      field,wanted,returned:actual[field]??null,
      matched:actual[field]===wanted||(wanted===-1&&actual[field]==null)
    }));
  }
  async function applyChanges(form, changes, req, report) {
    if (!activeToken()) return "Add your token first.";
    const token = activeToken();
    let submitted = false, accepted = false;
    try {
      const expected = report.expected = { ...changes };

      if (!Object.keys(changes).length)
        throw new Error("Pick at least one thing to change.");
      const { after } = await archive.change(
        token,
        changes,
        report.rgb?"RGB eyes":"Studio",
        () => activeToken() === token && (!report.rgb||report.authorised()),
        {
          async fetchAvatar(t) {
            const avatar = await fetchAvatar(t);
            if(submitted)report.returnedBase=revision(avatar);
            if(report.rgb&&!submitted){
                report.original=avatar.option_ids.pupil_tone;
                report.expectedBase=revision({...avatar,option_ids:{...avatar.option_ids,...changes}});
            }
            if (!submitted && stale(form, avatar))
              throw Object.assign(Error(conflict), { stale: true });
            return avatar;
          },
          async saveAvatar(payload, t) {
            // A tone readback alone cannot confirm that the intended item is still equipped.
            for (const field of Object.keys(changes)) {
              const root = field.match(/^([a-zA-Z0-9_]+)_tone(?:10|[1-9])$/)?.[1];
              if (root && payload.option_ids[root] >= 0) {
                expected[root] = payload.option_ids[root];
                for (const [key, value] of Object.entries(payload.option_ids)) {
                  if (key.startsWith(root + "_tone") && value >= 0)
                    expected[key] = value;
                }
              }
            }
            if(!(report.rgb?report.authorised():guard(req,form))||ops.permissions(profiles.id()).editing)throw Error("Access changed.");
            centre.count("attempts");
            submitted = true;
            const result=await saveAvatar(payload,t); accepted=true;return result;
          },
        },
      );
      friendCache.delete(profiles.id());
      roster.delete(accounts.get());
      for(const auth of sessions.values())if(auth.account===profiles.id())portraits.delete(auth);
      store.logToken(token, "ok");
      report.rows=readback(expected,after);
      const missed = Object.entries(expected)
        .filter(([k, v]) => after[k] !== v && !(v===-1 && after[k]==null))
        .map(([k, v]) => `${k} (wanted ${v}, now ${after[k]})`);
      centre.count(missed.length?"mismatches":"matches");
      return missed.length
        ? `Bitmoji accepted the save but did NOT apply: ${missed.join(", ")}.`
        : `Bitmoji confirms: ${Object.keys(changes).join(", ")} changed.`;
    } catch (e) {
      if(report.rgb&&e.status===429)report.retryAt=e.retryAt||Date.now()+60000;
      if (e.stale) return conflict;
      if (e.backup)
        return "No changes made. Check storage before saving again.";
      if(accepted){report.waiting=true;centre.count("delayed")}
      else if(submitted)centre.count(e.status>=400&&e.status<500?"refusals":"unknown");
      if(!e.backup&&!e.stale)centre.count("providerErrors");
      if(accepted)return "Bitmoji accepted the update but verification failed. Reload before trying another save.";
      if(e.status===429)return "Bitmoji is rate limiting requests. Wait before trying again.";
      if(!e.auth){
        if(!submitted)return "Could not check your current Bitmoji. No changes were sent. Reload to reconnect.";
        if([400,422].includes(e.status))return "Bitmoji rejected this combination (HTTP "+e.status+"). Try the default colours or remove the last item. Your draft is still here.";
        return "Save could not be confirmed"+(e.status?" (HTTP "+e.status+")":"")+". Reload to check your avatar before retrying.";
      }
      if(submitted && e.status===403){
        ops.record("Bitmoji declined an avatar update");
        return "Bitmoji refused this save (HTTP 403). Your avatar was readable, but a preview does not confirm permission to wear an item. Check availability in Snapchat or remove the last change. Your draft and connection were kept.";
      }
      store.logToken(token, "rejected", e.status);
      if (activeToken() === token) {
        ops.record("Save rejected · check connection");
      }
      return `Bitmoji declined this save (HTTP ${e.status}). Your connection was retained. Reload to check it.`;
    }
  }

  const send = (res, status, html, extra = {}) => {
    html=edition.style(res.req,html);
    const auth = sessions.get(sessionId(res.req));
    if (
      auth && (auth.account || "main") === profiles.id() && validSession(auth) &&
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
    // Refresh the device cookie on first use after a restart and about once per day.
    if(auth?.account==="main" && validSession(auth) && !extra["Set-Cookie"] && !extra["Cache-Control"] &&
        (!auth.renewed || Date.now()-auth.renewed>86400000)){
      auth.renewed=Date.now();
      auth.remember=true;
      auth.expiry=Number.MAX_SAFE_INTEGER;
      sessions.set(sessionId(res.req),auth);
      extra={...extra,"Set-Cookie":cookie(rawSession(res.req),OWNER_COOKIE_SECONDS)};
    }
    if(status>=500&&!locked()&&!ops.permissions(profiles.id()).maintenance)centre.count("errors");
    res.writeHead(status, {
      "Strict-Transport-Security": "max-age=31536000",
      "Permissions-Policy":
        "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cross-Origin-Resource-Policy": "same-origin",
      "X-Frame-Options": "DENY",
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Content-Security-Policy": `default-src 'none'; worker-src 'self'; manifest-src 'self'; img-src 'self' ${PREVIEW} data:; connect-src 'self' ${PREVIEW}; script-src ${typeof html==="string"&&html.includes("<script>"+uiScript+"</script>")?uiSource:"'none'"}; font-src data:; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'`,
      "Referrer-Policy": "same-origin",
      "X-Content-Type-Options": "nosniff",
      "X-DNS-Prefetch-Control": "off",
      "X-Permitted-Cross-Domain-Policies": "none",
      ...extra,
    });
    res.end(html);
  };
  const cookie = (value, maxAge) =>
    `__Host-locker=${value}; HttpOnly; Secure; SameSite=Strict; Path=/; Expires=${new Date(maxAge?Date.now()+maxAge*1000:0).toUTCString()}; Max-Age=${maxAge}`;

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
            new FormTooLarge(
              "Request too large. Split the input into smaller files.",
            ),
          );
      });
      req.on("end", () => {
        if(size>limit)return;
        const form=new URLSearchParams(body);
        const route=req.url.split("?")[0];
        if(/^\/(signin|join|recover|passkey|session|token|accounts|security|logout)(?:\/|$)/.test(route)){
          const seen=new Set();
          for(const key of form.keys()){
            if(seen.has(key))return reject(new AmbiguousForm());
            seen.add(key);
          }
        }
        resolve(form);
      });
      req.on("error", reject);
    });

  // The browser stores a non-exportable private key. The server only keeps its
  // public half in the existing revocable session, never a separate login grant.
  const pendingRestores=new Map();
  function deviceKey(data){
    if(typeof data!=="string"||data.length!==124)return null;
    try{
      const der=Buffer.from(data,"base64");
      const key=crypto.createPublicKey({key:der,format:"der",type:"spki"});
      return key.asymmetricKeyType==="ec"&&key.asymmetricKeyDetails?.namedCurve==="prime256v1"&&
        key.export({format:"der",type:"spki"}).toString("base64")===data?key:null;
    }catch{return null}
  }
  function resumeDevice(req,res,path,form,reply){
    const denied=()=>reply(401,{error:"Sign in to continue."});
    if(session(req))return reply(409,{error:"Already signed in."});
    const now=Date.now();
    const encoded=form.get("deviceKey");
    if(!encoded||encoded.length!==124)return denied();
    if(path==="/session/challenge"){
      const nonce=security.random();
      for(const [id,entry] of pendingRestores)if(entry.until<=now)pendingRestores.delete(id);
      if(pendingRestores.size>=256)pendingRestores.delete(pendingRestores.keys().next().value);
      // Capture the exact session generation. Parallel tabs cannot rotate
      // the same cookie twice. Unrecognised keys get an identical challenge.
      const match=[...sessions].find(([,a])=>a.account==="main"&&a.resumeKey===encoded&&a.resumeUntil>now);
      pendingRestores.set(nonce,{id:match?.[0],until:now+60000});
      return reply(200,{nonce});
    }
    const nonce=form.get("nonce"),entry=pendingRestores.get(nonce);
    pendingRestores.delete(nonce);
    if(!entry?.id||entry.until<=now)return denied();
    const oldId=entry.id,auth=sessions.get(oldId);
    if(!auth||auth.account!=="main"||auth.resumeKey!==encoded||!(auth.resumeUntil>now)||
       !validSession(auth,now)||ops.permissions("main").suspended||!accounts.get("main"))return denied();
    const sig=Buffer.from(form.get("signature")||"","base64");
    const key=deviceKey(encoded);
    if(!key||sig.length!==64||!crypto.verify("sha256",Buffer.from("Locker restore v1:"+nonce),
      {key,dsaEncoding:"ieee-p1363"},sig))return denied();
    const raw=security.random();
    sessions.rotate(oldId,sha(raw).toString("hex"),{...auth,active:now,renewed:now,
      csrf:security.random(),fresh:false,newKey:null,setup:undefined});
    vault.audit("main","Session restored · "+auth.device);
    return send(res,204,"",{"Set-Cookie":cookie(raw,OWNER_COOKIE_SECONDS)});
  }
  const access = enrol.create({
    decorateShortcut:(id,html)=>decorate(html,appearance(id)), 
    locked, accounts, send, issue, readForm, session, previewUrl, esc, vault, resetSessions,
    render: (action,title,body,message,req) => edition.active(req)
      ? edition.login(req,{action,title:esc(title),body,message:esc(message),script:uiScript,fonts:gateFonts+artCSS,links:notices.links})
      : loginForm(message,{action,title,body}),
  });
  async function handle(req, res) {
    const path = req.url.split("?")[0];
    if(edition.route(req,res,path,send))return;
    const reply = (status, data) =>
      send(res, status, JSON.stringify(data), {
        "Content-Type": "application/json",
        "Referrer-Policy": "no-referrer",
      });
    if(req.method==="GET"&&["/privacy","/cookies","/terms","/contact"].includes(path))
      return send(res,200,page(notices.notice(path,esc)));
    if(req.method==="GET"&&path==="/session/current")
      return send(res,signedIn(req)?204:200,"");
    if(req.method==="GET"&&path==="/signin"&&!new URL(req.url,"https://locker.invalid").searchParams.has("switch")&&signedIn(req))
      return send(res,303,"",{Location:"/studio"});
    const workspace=path==="/security/tester";
    const reviewer=workspace&&session(req);
    if(workspace){
      if(!reviewer)return access.login(res,"Please sign in to continue.",401,false);
      if(!isAdmin(reviewer))return send(res,403,page('<a href="/security">Access denied</a>'));
    }
    const limits=ops.permissions(profiles.id());
    if(limits.maintenance && signedIn(req) && (workspace||path==="/"||path==="/studio"||path.startsWith("/studio/"))){
      if(workspace||path==="/"||path==="/studio")return send(res,503,page('<h2>Studio maintenance</h2><p>Please try again later.</p><a href="/security">Security Centre</a>'));
      return reply(503,{error:"Studio maintenance. Try again later."});
    }

    if(req.method==="GET" && path==="/locker-reader" && !signedIn(req))
      return send(res,401,page('<a href="/signin">Sign in to Locker</a>'));
    if(req.method==="GET"&&(path.startsWith("/locker-")||path==="/locker.webmanifest")){
      const resource=require("./locker-app").get(path);
      if(resource)return send(res,200,resource[1],{"Content-Type":resource[0],"Content-Security-Policy":"default-src 'none'; script-src 'self'; connect-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'"});
    }
    if(req.method==="GET"&&path==="/healthz"){
      const catalogueReady=tester.ready();
      const ready=studio.available&&catalogueReady;
      return reply(ready?200:503,{ready,catalogueReady});
    }
    if (req.method === "GET" && Object.hasOwn(studio.assets, path)) {
      if (!signedIn(req)) return send(res, 401, "");
      const asset = studio.assets[path];
      return require("./static-assets").respond(req,res,asset,send);
    }
    if (req.method === "GET" && path === "/sign.svg")
      return send(res,200,entryArt,{"Content-Type":"image/svg+xml","Cache-Control":"public, max-age=86400"});
    if (req.method === "GET" && path === "/club.svg") return send(res,200,club,{"Content-Type":"image/svg+xml","Cache-Control":"public, max-age=3600"});
    if (req.method === "GET" && path === "/login")
      return send(res, 303, "", { Location: "/" });
    if (req.method === "GET" && (workspace || ["/", "/studio"].includes(path))) {
      if (!signedIn(req)) return access(req,res,"/signin");
      if (!studio.available)
        return send(res, 503, page("Studio build unavailable."));
      if (!activeToken()) return send(res, 200, connection());
      const token = activeToken(),
        avatar = await currentAvatar();
      if(workspace&&(session(req)!==reviewer||!isAdmin(reviewer)||token!==activeToken()))
        return access.login(res,"Please sign in to continue.",401,false);
      if (!signedIn(req) || (session(req).account || "main") !== profiles.id() || token !== activeToken())
        return access.login(res,"Sign in again.",401);
      if (!avatar)
        return send(
          res,
          503,
          page(
            (avatar===null?'<h2>Reconnect Bitmoji</h2><p>Locker is signed in. Your Bitmoji connection needs renewing.</p>':'<h2>Avatar unavailable</h2><p>Try again later. No changes were made.</p>')+
            '<a href="/studio">Retry</a> · <a href="/connection">Account connection</a> · <a href="/security">Security Centre</a><form method="post" action="/logout"><button>Sign out</button></form>',
          ),
        );
      const preview=portraitUrl(avatar);
      portraits.set(session(req),preview);
      if(profiles.id()!=="main")roster.set(accounts.get(),{until:Date.now()+120000,url:Promise.resolve(preview)});
      const view = studio.studioState(avatar, store, revision);
      if(edition.active(req))view.four=true;
      try{
        Object.assign(view,tester.firstPage(view.style));
        catalogueStyles.set(session(req),view.style);
      }
      catch{view.notices.push("Item catalogue unavailable.")}
      if(workspace){
        // Avoid consuming pending save confirmations and alerts from the studio.
        const {style,gender,version,current,fixed,extra,catalog,itemFinds,findCursors,foundAt,recoveredShirts}=view;
        return send(res,200,studio.html({
          four:view.four,testerWorkspace:true,isAdmin:true,profileName:accounts.get().name,
          scanKeys:tester.keys(style),style,gender,version,current,fixed,extra,catalog,itemFinds,findCursors,foundAt,recoveredShirts,
        }),{"Content-Security-Policy":studio.csp,"Referrer-Policy":"no-referrer"});
      }
      if(isAdmin(session(req))){
        view.recentMisses=tester.recentMisses(view.style);
      }
      view.rgbEyes=eyes.status();
      view.profile = profiles.id() === "main" ? "" : profiles.id();
      view.notices.push(...ops.notices(profiles.id()));
      view.controls={...limits,linked:profiles.id()!=="main"&&!profiles.independent()};view.display=ops.prefs();
      view.isAdmin=isAdmin(session(req));
      view.appearance=appearance(profiles.id());
      view.switchable=allowedAccounts().map(({id,name,token})=>({id,name,connected:!!token,appearance:appearance(id)}));
      view.profileName = accounts.get().name;
      if (profiles.independent() || profiles.id()==="main") access.refresh(req,avatar);
      const viewer = session(req);
      if(profiles.independent()&&viewer.account!=="main")view.rememberedUntil=viewer.remember?viewer.expiry:0;
      if(viewer.alert){view.notices.push(viewer.alert);delete viewer.alert;}
      view.experiments=process.env.NODE_ENV==="development"&&process.env.LOCKER_LOCAL_TRIAL==="1";
      view.firstVisit = !!viewer.firstVisit;
      const verified=confirmations.get(viewer);
      view.saved=!!verified&&verified.until>Date.now()&&verified.token===token&&
        verified.account===profiles.id()&&readback(verified.expected,avatar.option_ids).every(row=>row.matched);
      confirmations.delete(viewer);
      centre.count("visits");
      if(profiles.independent())centre.count("active",profiles.id());
      return send(res, 200, studio.html(view), {
        "Content-Security-Policy": studio.csp,
        "Permissions-Policy":"microphone=(self), camera=(), geolocation=(), payment=(), usb=()",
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
        ? send(res, 200, connection("",isAdmin(session(req))&&req.url==="/connection?repair=main"))
        : access.login(res,"Please sign in to continue.",401,false);
    if (req.method === "POST") {
      if (!require("./form-origin")(req.headers, process.env.RAILWAY_PUBLIC_DOMAIN)) {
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
    if(req.method==="POST"&&(path==="/session/challenge"||path==="/session/restore"))
      return resumeDevice(req,res,path,await readForm(req,1600),reply);
    if(req.method==="POST"&&path.startsWith("/passkey/")){
      const form=await readForm(req,48000);
      if(path==="/passkey/options"){
        if(vault.limited("key-options:"+req.socket.remoteAddress,100))return reply(429,{});
        return reply(200,await passkeys.begin(req,null));
      }
      if(path==="/passkey/login"&&await passkeys.finish(req,null,form)){
        return access.passkey(req,res);
      }
      if(path==="/passkey/finish"){
        const a=session(req);
        if(isAdmin(a)&&guard(req,form)&&await passkeys.finish(req,a,form,()=>session(req)===a&&isAdmin(a))){
          archive.audit("Passkey enrolled");
          return send(res,303,"",{Location:"/security"});
        }
        return send(res,400,page('<a href="/security">Setup expired. Return to Security.</a>'));
      }
      return access.login(res,"Passkey unavailable. Sign in with your password.",401,false);
    }
    if(locked()&&(path==="/join"||path.startsWith("/join/")))return send(res,503,page('<p>Registration paused.</p><a href="/signin">Sign in</a>'));
    if(req.method==="POST"&&path==="/contact"){
      const form=await readForm(req,22000);
      if(vault.limited("privacy-inbox",40))return send(res,429,page('<p>Too many requests. Please try again in ten minutes.</p>'+notices.notice(path,esc)));
      const ref=notices.submit(form);
      if(!ref)return send(res,ref===false?503:400,page('<p role="alert">'+(ref===false?"Inbox full. Use the published contact address.":"Check the email, topic and message.")+'</p>'+notices.notice(path,esc)));
      return send(res,200,page(`<h2>Request received</h2><p>Locker received your message on ${new Date().toISOString().slice(0,10)}. Keep this reference for follow-up.</p><code>${ref}</code><p>The administrator will review it and can reply by email. Check your spam folder. No email has been sent automatically.</p>`));
    }
    if (["GET","POST"].includes(req.method) && (path === "/signin" || path === "/recover" || path === "/join" || path.startsWith("/join/")))
      return access(req,res,path);
    if(req.method==="GET"&&path==="/connect-worker.js")return send(res,200,require("./connect-live").worker,{"Content-Type":"text/javascript"});
    const mediaPath=path.match(/^\/studio\/media\/([a-f0-9]{32})$/);
    if(req.method==="GET"&&mediaPath){
      const id=session(req)?.account;
      const item=id&&!ops.permissions(id).maintenance&&friends.media(id,mediaPath[1]);
      if(!item)return send(res,404,"");
      return send(res,200,Buffer.from(item.body,"base64"),{"Content-Type":item.mime,"Content-Disposition":"inline; filename=attachment"});
    }
    if(req.method==="GET"&&path==="/security/measurements"){
      if(!isAdmin(session(req)))return reply(403,{});
      return reply(200,instruments.get());
    }
    const friendPath=path.match(/^\/studio\/friend-portrait\/([a-f0-9]{32})$/);
    if(req.method==="GET"&&friendPath)return friendPortrait(req,res,friendPath[1]);
    const linkedPath=path.match(/^\/security\/linked-portrait\/(main|[a-f0-9]{32})$/);
    if(req.method==="GET"&&linkedPath)return memberPortrait(req,res,linkedPath[1],true);
    const rosterPath=path.match(/^\/security\/admin\/portrait\/([a-f0-9]{32})$/);
    if(req.method==="GET"&&rosterPath)return memberPortrait(req,res,rosterPath[1]);
    if(req.method==="GET" && path==="/security/portrait"){
      const auth=session(req),token=activeToken();
      if(!auth||auth.account!==profiles.id())return send(res,401,"");
      if(token&&!portraits.has(auth)){
        try{
          const avatar=await fetchAvatar(token);
          if(auth===session(req)&&token===activeToken())portraits.set(auth,portraitUrl(avatar));
        }catch{}
      }
      return send(res,302,"",{Location:auth===session(req)&&token===activeToken()?portraits.get(auth)||"/sign.svg":"/sign.svg","Referrer-Policy":"no-referrer"});
    }
    if(req.method==="GET" && ["/security/invitations","/security/admin"].includes(path))return manager(req,res);
    if (req.method === "GET" && path === "/security")
      return signedIn(req)
        ? send(res, 200, securityPage("", req))
        : access.login(res,"Please sign in to continue.",401,false);
    if (req.method === "GET" && path === "/backups") {
      if (!signedIn(req)) return send(res, 401, "");
      return reply(200, archive.report());
    }
    if (req.method !== "POST")
      return send(
        res,
        404,
        page('<h2>Page not found</h2><a href="/">Back to Locker</a>'),
      );

    if (path === "/login") return send(res,404,"Use /signin.");
    if (!signedIn(req)) return access.login(res,"Please sign in to continue.",401,false);
    const form = await readForm(req, path==="/studio/organise"?40000:path==="/studio/collection" ? 1600000 : path==="/studio/friends"?1500000:10000);

    if (!guard(req, form))
      return send(
        res,
        403,
        page('<a href="/">Session changed. Reload Locker.</a>'),
      );
    if(ops.permissions(profiles.id()).maintenance && path.startsWith("/studio/"))return reply(503,{error:"Studio maintenance."});
    if(path==="/studio/apply"&&ops.permissions(profiles.id()).editing)return reply(403,{error:"Avatar saves are paused."});
    if(path==="/studio/remember"){
      const viewer=session(req);
      if(!viewer||viewer.account==="main"||!profiles.independent()||form.get("remember")!=="yes")
        return reply(403,{error:"Sign in to a member account first."});
      if(viewer.remember)return reply(200,{rememberedUntil:viewer.expiry});
      // Rotate the browser cookie but preserve the device ref used for RGB and revocation.
      const raw=security.random(),expiry=Date.now()+REMEMBER_MS;
      sessions.rotate(sessionId(req),sha(raw).toString("hex"),{...viewer,remember:true,expiry});
      return send(res,200,JSON.stringify({rememberedUntil:expiry}),{
        "Content-Type":"application/json","Set-Cookie":cookie(raw,REMEMBER_MS/1000)});
    }
    if(path==="/studio/rgb-eyes"){
      const viewer=session(req),account=profiles.id(),action=form.get("action");
      if(!["start","status","stop"].includes(action))return reply(400,{error:"Unknown RGB action."});
      if(action==="start"&&(form.get("reviewed")!=="yes"||!(/^[a-f0-9]{64}$/.test(form.get("_base")||""))||
          !activeToken()||ops.permissions(account).editing||locked()))
        return reply(403,{error:"Check your connection and reload before enabling RGB."});
      const colour=Number(form.get("colour"));
      const result=await eyes.command(action,{binding:eyeBinding(viewer),base:form.get("_base"),
        minutes:Number(form.get("minutes")),reverse:form.get("reverse")==="yes",
        colour:Number.isInteger(colour)&&colour>=0&&colour<=0xffffff?colour:undefined});
      if(session(req)!==viewer||!guard(req,form))return reply(409,{error:"Session changed. Reload Locker."});
      return reply(200,result);
    }
    if(path==="/studio/recheck"){
      const auth=session(req),pending=pendingChecks.get(auth);
      const valid=()=>pending && pending.id===form.get("check") && pendingChecks.get(auth)===pending &&
        session(req)===auth && guard(req,form) && pending.token===activeToken() &&
        pending.account===profiles.id() && pending.until>Date.now() && !busy;
      if(!valid())return reply(409,{error:"Check expired or profile changed. Reopen the original profile."});
      if(pending.reading)return reply(409,{error:"A check is already running."});
      pending.reading=true;
      try{
        const avatar=await fetchAvatar(pending.token);
        if(!valid()||!avatar?.option_ids)return reply(409,{error:"Reopen the original profile to continue."});
        const rows=readback(pending.expected,avatar.option_ids);
        const ok=rows.every(row=>row.matched);
        if(ok){
          pendingChecks.delete(auth);
          confirmations.set(auth,{expected:pending.expected,token:pending.token,account:pending.account,until:Date.now()+60000});
        }
        return reply(200,{ok,rows});
      }catch{
        return reply(502,{error:"Could not verify. Keep this draft and check again later."});
      }finally{pending.reading=false}
    }
    if(path==="/studio/main-check"){
      const auth=session(req),token=activeToken();
      if(!isAdmin(auth))return reply(403,{error:"Switch to the main profile first."});
      if(!token)return reply(409,{error:"No Bitmoji connected."});
      if(busy)return reply(409,{error:"Finish saving first."});
      try{
        const avatar=await fetchAvatar(token);
        if(session(req)!==auth||!guard(req,form)||!isAdmin(auth)||activeToken()!==token||busy)
          return reply(409,{error:"The active session changed. Reload Locker."});
        const fields=Object.entries(studio.filter(avatar.option_ids)).filter(([k])=>
          /^(clothing_type|outfit|top|bottom|footwear|sock|outerwear|hat|glasses|bag)$/.test(k));
        if(!fields.length)return reply(502,{error:"No clothing data returned."});
        return reply(200,{same:!stale(form,avatar),items:Object.fromEntries(fields)});
      }catch{
        return reply(502,{error:"Could not read your Bitmoji. Your connection was kept."});
      }
    }
    if(path==="/studio/resume")return reply(200,{valid:true});
    if(path==="/studio/display")return reply(ops.prefs({room:Number(form.get("room")||NaN),finish:Number(form.get("finish")||NaN)})?200:400,{});
    if(path==="/studio/discoveries"){
      const style=catalogueStyles.get(session(req));
      if(!style||style!==form.get("style"))return reply(409,{error:"Reload your profile."});
      const key=form.get("category"),before=Number(form.get("before"));
      try{
        if(form.has("names")){
          const tags=[...new Set(form.get("names").split(","))];
          const permitted=new Set(tester.keys(style));
          if(tags.length>48||tags.some(t=>!/^[a-z_]+:\d{1,10}$/.test(t)||!permitted.has(t.split(":")[0])))return reply(400,{});
          return reply(200,{matches:tester.named(style,tags)});
        }
        if(form.has("items")){
          const tags=form.get("items").split(",");
          if(tags.length>24||tags.some(tag=>! /^[a-z_]+:\d{1,10}$/.test(tag)))return reply(400,{});
          return reply(200,{existing:tags.filter(tag=>{
            const [k,id]=tag.split(":");
            return tester.active(style,k,+id)||(k==="top"&&tester.active(style,"dress",+id));
          })});
        }
        if(form.has("id")){
          const raw=form.get("id");
          if(!/^\d{1,10}$/.test(raw))return reply(400,{});
          return reply(200,{matches:tester.lookup(style,Number(raw))});
        }
        if(!tester.keys(style).includes(key)||!Number.isSafeInteger(before)||before<1)return reply(400,{});
        return reply(200,tester.page(style,key,before));
      }catch{return reply(503,{error:"Catalogue unavailable."})}
    }
    if(path==="/studio/scan-job"){
      const auth=session(req);
      if(!isAdmin(auth))return reply(403,{error:"Access denied."});
      const result=scans.command(form,jobAccess(sessionId(req),auth,activeToken()));
      if(result.job&&!result.storage?.blocked&&result.job.style===form.get("style")&&result.job.recent?.length){
        result.job={...result.job,recent:result.job.recent.filter(x=>tester.active(result.job.style,x.key,x.id))};
      }
      return reply(result.error?400:200,result);
    }
    if(path==="/studio/test-item"){
      const auth=session(req);
      if(!isAdmin(auth))return reply(403,{error:"Access denied."});
      if(scans.status().running)return reply(409,{error:"Pause the active scan first."});
      const allowed=()=>isAdmin(auth) && session(req)===auth && validSession(auth) && !!activeToken() && !res.destroyed;
      if(!allowed())return reply(403,{error:"Access denied."});
      const result=await tester.check(form,allowed);
      return reply(result.error?400:200,result);
    }
    if(path==="/studio/inbox"){
      const id=profiles.id(),state=centre.get();
      const items=friends.notifications(id);
      if(state.notice)items.push({kind:"Studio",text:state.notice,at:state.at});
      for(const event of archive.events().filter(e=>/^(New device|Password|Two-factor|Recovery|Account username|Passkey|Session revoked|Restored)/.test(e.action)).slice(0,8))
        items.push({kind:"Security",text:event.action,at:event.time});
      const receipt=require("node:path").join(profiles.directory(),"inbox-seen.json");
      let seen=0;
      try{seen=Number(fs.readFileSync(receipt,"utf8"))||0}catch(e){if(e.code!=="ENOENT")throw e}
      const mark=Number(form.get("seen"));
      if(mark>seen&&items.some(n=>n.at===mark)){
        seen=mark;
        security.atomic(receipt,seen);
      }
      return reply(200,{seen,items:items.sort((a,b)=>b.at-a.at),activity:isAdmin(session(req))?scans.activity():undefined});
    }
    if(path==="/studio/friends"){
      const auth=session(req);
      if(!auth||auth.account!==profiles.id()||!validSession(auth))return reply(401,{error:"Sign in again."});
      if(ops.permissions(auth.account).maintenance)return reply(503,{error:"Studio maintenance."});
      if(!["list","read","delivered"].includes(form.get("action")))auth.active=Date.now();
      return friends.run(auth.account,form,reply);
    }
    if (path === "/studio/collection") {
      const collection = require("./collection");
      const style = form.get("style");
      if (!/^\d{1,3}-\d{1,3}$/.test(style)) return reply(400, {});
      const op=form.get("op");
      if(op==="read")return reply(200,collection.get(style));
      if(op)return reply(400,{});
      const status = collection.put(style, Number(form.get("revision")), form.get("data"));
      return reply(status, status === 400 ? {} : collection.get(style));
    }
    if (["/studio/apply", "/studio/fit", "/studio/photo"].includes(path)) {
      const base = form.get("_base");
      if (!base || !activeToken())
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
        if(form.get("mode")==="rgb-eyes")return reply(409,{error:"Reload Locker to use background RGB."});
        if(busy)return reply(409,{error:"A save is already in progress."});
        busy = true;
        try {
          const viewer=session(req), token=activeToken(),account=profiles.id(),report={};
          confirmations.delete(viewer);
          pendingChecks.delete(viewer);
          const message = await applyChanges(form, delta, req,report);
          if(session(req)!==viewer||!guard(req,form)||activeToken()!==token||account!==profiles.id())
            return reply(409,{error:"Profile changed. Reopen the original profile."});
          if (!message.startsWith("Bitmoji confirms")){
            if(report.rows||report.waiting){
              const id=security.random();
              pendingChecks.set(viewer,{id,token,account,expected:report.expected,until:Date.now()+900000});
              return reply(409,{error:message,verification:{id,rows:report.rows||[],waiting:!!report.waiting}});
            }
            return reply(409, { error: message });
          }
          eyes.manualSave(base,report.returnedBase,Object.hasOwn(delta,"pupil_tone"));
          confirmations.set(viewer,{expected:report.expected,token,account,until:Date.now()+60000});
          return reply(200, { ok: true });
        } finally {
          busy = false;
        }
      }
      const token = activeToken(),
        avatar = await currentAvatar();
      if (
        !avatar ||
        !guard(req,form) ||
        activeToken() !== token ||
        stale(form, avatar)
      )
        return reply(409, { error: conflict });
      const values = require("./wearables").mergeFit(avatar.option_ids,delta);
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
          error: "Saved fits are full. Remove a fit in Looks.",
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
    if(path==="/studio/organise")return require("./organiser").update(store,studio,form,reply);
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
    if (path === "/logout") {
      eyes.stop(profiles.id(),eyeBinding(session(req)));
      archive.audit("Signed out");
      sessions.delete(sessionId(req));
      return logout(res);
    }
    if (path === "/accounts/switch") {
      if (busy) return send(res,409,connection("Finish saving before switching."));
      return selectAccount(req, res, form.get("account"));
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
      // Reserve an attempt before awaiting password verification.
      auth.attempts.push(Date.now());
      if (!await checkPassword(form.get("password") || "") || session(req)!==auth) {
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
        return send(
          res,
          403,
          securityPage(
            "Set up Locker two-factor sign-in and confirm the change with a fresh Locker code.",
            req,
          ),
        );
      }
      auth.attempts=[];
      const action = form.get("action");
      const account = profiles.id();
      if (profiles.independent() && action === "add") return send(res,403,connection("Create a separate login instead."));
      if (busy) return send(res,409,connection("Finish saving before changing accounts."));
      if (action === "disconnect" && account !== "main") {
        replaceConnection(req, account, null);
        archive.audit("Disconnected account");
        return selectAccount(req,res,profiles.independent() ? account : "main");
      }
      if (action !== "add" && action !== "refresh")
        return send(res,400,connection("Choose Add or Reconnect."));
      const token = (form.get("token") || "").trim();
      if (!/^[\x21-\x7e]{1,6000}$/.test(token))
        return send(res,400,connection("Enter a Bitmoji token."));
      try {
        const avatar = await fetchAvatar(token);
        if (!Object.keys(studio.filter(avatar.option_ids)).length) throw Error();
      } catch {
        return send(res,400,connection("Could not verify this Bitmoji. No connections changed."));
      }
      if (busy || session(req) !== auth || !guard(req, form))
        return send(res,409,"Session changed. Reload Locker.");
      const rows = accounts.all();
      const duplicate = rows.find(row => row.token && same(row.token,token));
      if (duplicate && owner(duplicate.id) !== owner(account))
        return send(res,409,connection("Already connected. Use that account’s own sign-in."));
      if(action==="refresh" && account==="main" && duplicate){
        if(duplicate.id!==account)return send(res,409,connection("That connection belongs to a different profile. Main has not changed."));
        return send(res,200,connection("This is already the main connection. Bitmoji accepted the read check. Nothing was replaced."));
      }
      if (duplicate) return selectAccount(req,res,duplicate.id);
      let selected = account;
      if (action === "add") {
        const name = (form.get("nickname") || "").trim().slice(0,32) || "Account " + (rows.length + 1);
        if (token.startsWith(name) || accounts.taken(name.toLowerCase()))
          return send(res,400,connection("Choose a different account name."));
        selected = accounts.add(name,token);
      } else {
        replaceConnection(req, account, token);
      }
      store.logToken(token, "added");
      profiles.run(selected, () => archive.audit("Account connected"));
      return selectAccount(req,res,selected);
    }
    return send(res, 404, page("<p>Not found.</p>"));
  }

  const server = http.createServer((req, res) => {
    instruments.watch(req,res);
    const key = session(req)?.account || "main";
    profiles.run(key, () => handle(req, res), owner(key) !== "main").catch((e) => {
      if (e instanceof AmbiguousForm && !res.headersSent) return send(res,400,"Invalid form.");
      if (e instanceof FormTooLarge && !res.headersSent)
        return send(res, 413, "Request too large.");
      console.error("Web request failed", e.name);
      if (!res.headersSent)
        send(res, 500, page("<p>Something went wrong.</p>"));
    });
  });
  require("./connect-live").attach(server,friends,session,id=>!ops.permissions(id).chat&&!ops.permissions(id).maintenance);
  server.maxHeadersCount = 64;
  server.headersTimeout = 10000;
  server.requestTimeout = 30000;
  server.keepAliveTimeout = 5000;
  server.maxRequestsPerSocket = 100;
  const stopSnapshots=tester.snapshots(()=>!locked()&&!scans.activity()?.running);
  server.once("close",stopSnapshots);
  server.once("close",eyes.close);
  const cleanCases=()=>{try{notices.prune();friends.sweep();ops.prune()}catch{console.error("Privacy retention check unavailable")}};
  cleanCases();
  const refreshArt=()=>{try{friends.tick()}catch{console.error("Atelier update unavailable. Will retry.")}};
  refreshArt();
  const artTimer=setInterval(refreshArt,60000);
  artTimer.unref();
  server.once("close",()=>clearInterval(artTimer));
  const rollup=setInterval(centre.flush,60000);rollup.unref();
  server.once("close",()=>{clearInterval(rollup);centre.flush();scans.close();tester.close()});
  const retention=setInterval(cleanCases,86400000);
  retention.unref();
  server.once("close",()=>clearInterval(retention));
  archive.schedule(server, () => accounts.all().slice(1).map(row => row.id));
  server.listen(port, () => console.log(`Website listening on port ${port}`));
  return server;
}

module.exports = { startWeb };

