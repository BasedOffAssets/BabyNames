"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path"),
  crypto = require("node:crypto");
process.env.LOCKER_STORAGE_KEY = crypto.randomBytes(32).toString("hex");
const { create } = require("./friends");
function setup(t, start=Date.now()) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "friends-"));
  t.after(() => fs.rmSync(root, { force: true, recursive: true }));
  const members = ["main", "jess", "lou", "linked"].map((id) => ({
    id,
    name: id,
    login: id !== "linked",
    token: "private",
  }));
  const accounts = { get: (id) => members.find((m) => m.id === id), all: () => members };
  let now = start,
    mute = "",
    db;
  const restart = () =>
    (db = create(
      accounts,
      (id) => id === mute,
      root,
      () => now,
    ));
  restart();
  function run(id, action, args = {}) {
    const result = db.run(id, new URLSearchParams({ action, ...args }), (status, value) => ({ status, ...value }));
    assert.ok(!JSON.stringify(result).includes("private"));
    return result;
  }
  function invite() {
    run("jess", "privacy", { open: "yes" });
    run("lou", "request", { name: "@Jess" });
    return run("jess", "list").people[0].thread;
  }
  return { run, invite, root, restart, db, advance: (n) => (now += n), mute: (id) => (mute = id) };
}
test("Decorations require an explicit selection",t=>{
 const {db,run}=setup(t);
 assert.equal(db.appearance("jess").frame,"Bare");
 run("jess","profile",{scene:"Metro"});
 assert.equal(db.appearance("jess").frame,"Bare");
 run("jess","profile",{scene:"Metro",frame:"Wings"});
 assert.equal(db.appearance("jess").frame,"Wings");
});
test("Opt-in and mutual acceptance, private conversations even from Main", (t) => {
  const { run, invite, mute } = setup(t);
  assert.equal(run("linked", "list").status, 403);
  run("lou", "request", { name: "jess" });
  assert.deepEqual(run("jess", "list").people, []);
  const thread = invite();
  assert.equal(run("lou", "accept", { thread }).status, 403);
  assert.equal(run("jess", "send", { thread, text: "Hi" }).status, 403);
  assert.equal(run("jess", "accept", { thread }).status, 200);
  for (const op of ["read", "accept", "remove", "send", "block", "report"])
    assert.equal(run("main", op, { thread, text: "test" }).status, 403);
  assert.deepEqual(run("main", "list").people, []);
  mute("jess");
  assert.equal(run("jess", "list").status, 403);
  assert.equal(run("lou", "send", { thread, text: "test" }).status, 403);
});
test("Encrypted persistence, attribution, reports and blocking", (t) => {
  const { run, invite, root, restart } = setup(t);
  const thread = invite(),
    text = "a sample-note";
  run("jess", "accept", { thread });
  assert.equal(run("lou", "send", { thread, text, by: "main" }).status, 200);
  assert.ok(!fs.readFileSync(path.join(root, "friends.json"), "utf8").includes(text));
  restart();
  assert.equal(run("jess", "list").people[0].unread, 1);
  const [msg] = run("jess", "read", { thread }).messages;
  assert.equal(msg.mine, false);
  assert.equal(msg.text, text);
  assert.equal(run("jess", "list").people[0].unread, 0);
  assert.equal(run("lou", "report", { thread, message: msg.id }).status, 403);
  assert.equal(run("jess", "report", { thread, message: msg.id }).status, 200);
  assert.equal(run("jess", "block", { thread }).status, 200);
  assert.equal(run("lou", "read", { thread }).status, 403);
  assert.equal(run("lou", "send", { thread, text }).status, 403);
  assert.deepEqual(run("lou", "list").people, []);
  assert.deepEqual(run("jess", "list").blocked, ["lou"]);
  assert.equal(run("jess", "unblock", { name: "lou" }).status, 200);
  assert.equal(run("jess", "read", { thread }).status, 403);
});
test("Limits, expiry, cleanup on deletion and report scope", (t) => {
  const { run, invite, db, advance } = setup(t);
  const thread = invite();
  run("jess", "accept", { thread });
  for (const text of [" ", "x".repeat(4001)]) assert.equal(run("lou", "send", { text, thread }).status, 400);
  for (let i = 0; i < 6; i++) assert.equal(run("lou", "send", { text: "message" + i, thread }).status, 200);
  assert.equal(run("lou", "send", { text: "slow", thread }).status, 429);
  const [m] = run("jess", "read", { thread }).messages;
  run("jess", "report", { thread, message: m.id });
  assert.match(db.reports(String), /message0/);
  assert.doesNotMatch(db.reports(String), /message1/);
  assert.equal(db.review(m.id, "resolve"), true);
  assert.equal(db.review(m.id, "resolve"), false);
  assert.match(db.reports(String), /Resolved/);
  assert.equal(db.review(m.id, "reopen"), true);
  assert.match(db.reports(String), /1 open/);
  advance(31 * 86400000);
  assert.deepEqual(run("jess", "read", { thread }).messages, []);
  assert.doesNotMatch(db.reports(String), /message0/);
  db.erase("lou");
  assert.deepEqual(run("jess", "list").people, []);
});
test("Re-adding after removal creates a new chat, never restores history or portrait access", (t) => {
  const { run, invite, db, restart } = setup(t),
    thread = invite();
  assert.equal(db.portrait("lou", thread), null);
  run("jess", "accept", { thread });
  assert.equal(db.portrait("lou", thread).name, "jess");
  assert.equal(db.portrait("main", thread), null);
  run("lou", "send", { thread, text: "first chat" });
  assert.equal(run("jess", "list", { thread }).messages.length, 1);
  assert.equal(run("main", "list", { thread }).messages, undefined);
  assert.equal(run("lou", "remove", { thread }).status, 200);
  assert.equal(db.portrait("lou", thread), null);
  restart();
  assert.equal(run("lou", "request", { name: "jess" }).sent, true);
  const second = run("jess", "list").people[0].thread;
  assert.notEqual(second, thread);
  run("jess", "accept", { thread: second });
  assert.deepEqual(run("lou", "list", { thread: second }).messages, []);
  assert.equal(run("lou", "read", { thread }).status, 403);
  run("jess", "block", { thread: second });
  assert.ok(!run("lou", "request", { name: "jess" }).sent);
});
test("Declines keep request protection. Pausing chat stops inbox, read and portraits", (t) => {
  const { run, invite, mute, advance, db } = setup(t);
  const first = invite();
  run("jess", "remove", { thread: first });
  assert.ok(!run("lou", "request", { name: "jess" }).sent);
  advance(86400001);
  const thread = invite();
  run("jess", "accept", { thread });
  mute("jess");
  assert.equal(db.portrait("lou", thread), null);
  assert.deepEqual(run("lou", "list", { thread }).people, []);
  assert.equal(run("lou", "read", { thread }).status, 403);
});
test("Quoted replies are scoped to the current accepted thread", (t) => {
  const { run, invite } = setup(t),
    thread = invite();
  run("jess", "accept", { thread });
  run("lou", "send", { thread, text: "How is my hat?" });
  const msg = run("jess", "list", { thread }).messages[0];
  assert.equal(run("jess", "send", { thread, text: "Nice", reply: "missing" }).status, 400);
  assert.equal(run("jess", "send", { thread, text: "Great", reply: msg.id }).status, 200);
  assert.equal(run("lou", "list", { thread }).messages.at(-1).reply, msg.id);
  assert.equal(run("main", "list", { thread }).messages, undefined);
});

test("Private profiles and clothing-only attachments require a live mutual friendship", (t) => {
  const { db, run, invite } = setup(t);
  const thread = invite(),
    outfit = { top: 25, top_tone1: 100, hat: 3, bag: -1 };
  const profile = { visible: "yes", bio: "Favourite fit", accent: "#ffeb11", fits: JSON.stringify([outfit]) };
  assert.equal(run("jess", "profile", profile).status, 200);
  assert.equal(run("lou", "list", { thread }).friend, undefined);
  assert.equal(db.notifications("jess")[0].kind, "Friends");
  assert.equal(run("lou", "send", { thread, fit: JSON.stringify(outfit) }).status, 403);
  run("jess", "accept", { thread });
  assert.deepEqual(run("lou", "list", { thread }).friend.fits, [outfit]);
  for (const bad of [{ hair: 1 }, { token: 5 }, { top: "bad" }, { top: -9 }, { __bad: 1 }]) {
    assert.equal(run("lou", "send", { thread, fit: JSON.stringify(bad) }).status, 400);
  }
  assert.equal(run("lou", "send", { thread, fit: JSON.stringify(outfit) }).status, 200);
  assert.equal(db.notifications("jess")[0].kind, "Messages");
  assert.deepEqual(run("jess", "list", { thread }).messages[0].fit, outfit);
  assert.equal(db.notifications("jess").length, 0);
  run("jess", "profile", { ...profile, visible: "no" });
  assert.equal(run("lou", "list", { thread }).friend, undefined);
  run("jess", "block", { thread });
  assert.equal(run("lou", "send", { thread, fit: JSON.stringify(outfit) }).status, 403);
});

test("Connect groups require a current friend's invite, roles and membership", (t) => {
  const { run, invite, advance } = setup(t),
    dm = invite();
  run("jess", "accept", { thread: dm });
  const { thread } = run("lou", "create", { name: "Group", icon: "🔥" });
  run("lou", "invite", { thread });
  const { code } = run("lou", "list", { thread }).invite;
  assert.equal(run("main", "join", { code }).status, 403);
  assert.equal(run("main", "send", { thread, text: "no" }).status, 403);
  advance(86400001);
  assert.equal(run("jess", "join", { code }).status, 403);
  run("lou", "invite", { thread });
  assert.equal(run("jess", "join", { code: run("lou", "list", { thread }).invite.code }).thread, thread);
  assert.equal(run("jess", "list", { thread }).invite, null);
  assert.equal(run("jess", "topic", { thread, name: "fits" }).status, 403);
  run("lou", "role", { thread, name: "jess" });
  assert.equal(run("jess", "topic", { thread, name: "fits" }).status, 200);
  assert.equal(run("jess", "kick", { thread, name: "lou" }).status, 403);
  run("jess", "send", { thread, topic: "fits", text: "new look" });
  assert.equal(run("lou", "list", { thread, topic: "General" }).messages.length, 0);
  assert.equal(run("lou", "list", { thread, topic: "fits" }).messages.length, 1);
  run("lou", "block", { thread: dm });
  assert.equal(run("lou", "read", { thread }).status, 403);
});
test("Schedule, notification privacy, retries, edits, reactions and unsend", (t) => {
  const { run, invite, advance, db } = setup(t),
    thread = invite();
  run("jess", "accept", { thread });
  const events = [];
  db.onChange((...args) => events.push(args));
  const key = "retry-0000000001",
    due = Date.now() + 60000;
  for (let i = 0; i < 2; i++) assert.equal(run("lou", "send", { thread, text: "Later", key, due }).status, 200);
  assert.equal(run("lou", "list", { thread }).scheduled.length, 1);
  assert.equal(run("jess", "list", { thread }).messages.length, 0);
  assert.equal(db.notifications("jess").length, 0);
  assert.ok(!JSON.stringify(events).includes("Later"));
  advance(61000);
  db.due();
  const message = run("jess", "list", { thread }).messages[0].id;
  assert.equal(run("jess", "edit", { thread, message, text: "oops" }).status, 403);
  run("lou", "edit", { thread, message, text: "new" });
  run("jess", "react", { thread, message, icon: "🔥" });
  run("jess", "save", { thread, message });
  assert.equal(run("lou", "list", { thread, filter: "saved" }).messages.length, 0);
  const [item] = run("jess", "list", { thread, filter: "saved" }).messages;
  assert.equal(item.text, "new");
  assert.equal(item.reactions[0].count, 1);
  assert.equal(run("jess", "delete", { thread, message }).status, 403);
  run("lou", "delete", { thread, message });
  assert.deepEqual(run("jess", "list", { thread }).messages, []);
});
test("Media is encrypted and inaccessible outside current conversations", (t) => {
  const { run, invite, db, root } = setup(t),
    thread = invite();
  run("jess", "accept", { thread });
  const upload = Buffer.from("GIF89a" + "hello".repeat(20)).toString("base64");
  assert.equal(run("lou", "send", { thread, upload: "invalid" }).status, 400);
  run("lou", "send", { thread, upload });
  const { media } = run("jess", "list", { thread }).messages[0];
  assert.equal(db.media("jess", media).body, upload);
  assert.equal(db.media("main", media), null);
  assert.ok(!fs.readFileSync(path.join(root, "connect-media", media), "utf8").includes(upload));
  run("jess", "block", { thread });
  assert.equal(db.media("jess", media), null);
});
test("Search, paging, receipt consent, polls and expiry", (t) => {
  const { run, invite, advance, db } = setup(t),
    thread = invite();
  run("jess", "accept", { thread });
  for (let i = 0; i < 55; i++) {
    run("lou", "send", { thread, text: "post " + i });
    advance(12000);
  }
  const list = run("jess", "list", { thread });
  assert.equal(list.messages.length, 50);
  assert.equal(run("jess", "list", { thread, before: list.messages[0].id }).messages.length, 5);
  assert.equal(run("jess", "list", { thread, query: "post 20" }).messages.length, 1);
  assert.notEqual(run("lou", "list", { thread }).messages[0].receipt, "Read");
  run("jess", "settings", { presence: "dnd", receipts: "yes" });
  assert.equal(run("lou", "list", { thread }).messages[0].receipt, "Read");
  run("lou", "send", { thread, text: "Choose", poll: '["blue","red"]' });
  assert.equal(db.notifications("jess").length, 0);
  const poll = run("jess", "list", { thread }).messages.at(-1);
  for (const index of [0, 1]) run("jess", "vote", { thread, message: poll.id, index });
  assert.deepEqual(
    run("lou", "list", { thread })
      .messages.at(-1)
      .poll.map((p) => p.count),
    [0, 1],
  );
  run("lou", "retention", { thread, days: 1 });
  advance(86400001);
  assert.equal(run("jess", "list", { thread }).messages.length, 0);
});

test("Collection snapshots are opt-in, clothing only and revocable",t=>{
 const {run,invite}=setup(t),thread=invite();
 run("jess","accept",{thread});
 const share=fits=>run("jess","showcase",{title:"Summer",fits:JSON.stringify(fits)});
 assert.equal(share([{token:3}]).status,400);
 assert.equal(share([{hair:3}]).status,400);
 assert.equal(share([{top:3}]).status,200);
 assert.equal(run("main","list",{thread}).showcase,undefined);
 assert.equal(run("lou","list",{thread}).showcase.fits[0].top,3);
 run("jess","showcase",{title:""});
 assert.equal(run("lou","list",{thread}).showcase,undefined);
});

test("Activity actions stay scoped to live requests and unread direct messages",t=>{
 const {run,db,invite}=setup(t),thread=invite();
 assert.equal(db.notifications("jess")[0].request,thread);
 assert.equal(run("main","decline",{thread}).status,403);
 assert.equal(run("lou","decline",{thread}).status,403);
 assert.equal(run("jess","accept",{thread}).status,200);
 assert.equal(run("jess","decline",{thread}).status,403);
 run("lou","send",{thread,text:"One"});
 const notice=db.notifications("jess")[0];
 assert.equal(notice.direct,true);
 assert.ok(!JSON.stringify(notice).includes("One"));
 assert.equal(run("main","reply-context",{thread}).status,403);
 const context=run("jess","reply-context",{thread});
 assert.equal(context.text,"One");
 assert.equal(db.notifications("jess").length,1);
 const quick={thread,reply:context.id,quick:"yes",text:"Hello",key:"quick-retry-20"};
 run("jess","send",quick);run("jess","send",quick);
 assert.equal(db.notifications("jess").length,0);
 assert.equal(run("lou","list",{thread}).messages.length,2);
 run("lou","send",{thread,text:"Two"});
 run("lou","send",{thread,text:"Three"});
 const latest=run("jess","reply-context",{thread});
 assert.equal(latest.text,"Three");
 run("jess","send",{thread,reply:latest.id,quick:"yes",text:"Hi"});
 assert.equal(db.notifications("jess").length,1);
 run("jess","block",{thread});
 assert.equal(run("jess","reply-context",{thread}).status,403);
});

test("Declining in Activity removes only an incoming request",t=>{
 const {run,invite,db}=setup(t),thread=invite();
 assert.equal(run("jess","decline",{thread}).status,200);
 assert.deepEqual(db.notifications("jess"),[]);
 assert.equal(run("lou","send",{thread,text:"hello"}).status,403);
 assert.equal(run("jess","accept",{thread}).status,403);
});
test("Feed checks both audiences after restart and removes reposts with their source",t=>{
 const {run,invite,restart}=setup(t),thread=invite();
 run("jess","accept",{thread});
 const share={fit:JSON.stringify({top:23}),audience:"friends"};
 assert.equal(run("lou","publish",{...share,fit:'{"token":45}'}).status,400);
 assert.equal(run("lou","publish",share).status,200);
 const post=run("jess","feed").posts[0].id;
 assert.equal(run("main","comment",{post,text:"no"}).status,403);
 run("jess","comment",{post,text:"cool"});
 run("jess","votePost",{post,text:"🔥"});
 run("jess","publish",{post,audience:"friends"});
 run("main","request",{name:"jess"});
 run("jess","accept",{thread:run("jess","list").people.find(x=>x.name==="main").thread});
 run("jess","publish",{...share,audience:"only"});
 run("jess","publish",{...share,audience:thread});
 restart();
 assert.equal(run("main","feed").posts.length,0);
 const feed=run("lou","feed").posts;
 assert.equal(feed.length,3);
 assert.equal(feed[2].comments[0].text,"cool");
 assert.equal(feed[2].reactions.length,1);
 assert.equal(run("lou","publish",{post:feed[0].id,audience:"friends"}).status,403);
 run("lou","unpost",{post});
 assert.equal(run("lou","feed").posts.length,1);
});
test("Group outfit posts require active membership",t=>{
 const {run,invite}=setup(t);
 run("jess","accept",{thread:invite()});
 const {thread}=run("lou","create",{name:"Club",icon:"🔥"});
 run("lou","invite",{thread});
 run("jess","join",{code:run("lou","list",{thread}).invite.code});
 const data={audience:thread,fit:'{"hat":23}'};
 assert.equal(run("main","publish",data).status,403);
 assert.equal(run("lou","publish",data).status,200);
 assert.equal(run("jess","feed").posts[0].audience,"Club");
 run("lou","kick",{thread,name:"jess"});
 assert.equal(run("jess","feed").posts.length,0);
});
test("Only approved corrections become public. Profiles, collections and search respect contacts",t=>{
 const {run,invite}=setup(t),thread=invite();
 run("jess","accept",{thread});
 run("jess","send",{thread,text:"turquoise"});
 assert.equal(run("main","lookup",{text:"turquoise"}).hits.length,0);
 assert.equal(run("lou","lookup",{text:"turquoise"}).hits[0].thread,thread);
 assert.equal(run("lou","lookup",{text:"turquoise",scope:"contacts"}).hits.length,0);
 assert.equal(run("lou","lookup",{text:"jess",scope:"contacts"}).hits[0].thread,thread);
 assert.equal(run("lou","badge",{thread,text:"Creator"}).status,403);
 run("jess","profile",{scene:"Alpine",frame:"Frost",visible:"yes",fits:'[{"hat":4}]'});
 run("jess","showcase",{title:"Best",fits:'[{"hat":4}]'});
 run("lou","follow",{thread,on:"yes"});
 assert.equal(run("lou","feed").collections.length,1);
 assert.equal(run("lou","feed").featured.length,1);
 assert.equal(run("main","feed").featured.length,0);
 run("lou","suggestLabel",{item:"hat:4",text:"Sun hat"});
 const proposal=run("main","catalog").pending[0].id;
 assert.equal(run("jess","reviewLabel",{proposal,approve:"yes"}).status,403);
 assert.deepEqual(run("jess","catalog").labels,{});
 run("main","reviewLabel",{proposal,approve:"yes"});
 assert.equal(run("jess","catalog").labels["hat:4"],"Sun hat");
});
test("Removing a friend drops direct posts, follows and the friend's reposts",t=>{
 const {run,invite}=setup(t),thread=invite();
 run("jess","accept",{thread});
 run("jess","follow",{thread,on:"yes"});
 run("lou","publish",{audience:"friends",fit:'{"top":22}'});
 assert.equal(run("jess","feed",{home:"yes"}).featured[0].fit.top,22);
 run("jess","publish",{audience:"friends",post:run("jess","feed").posts[0].id});
 run("jess","publish",{audience:thread,fit:'{"hat":3}'});
 run("lou","remove",{thread});
 assert.deepEqual(run("jess","feed").posts,[]);
 assert.equal(run("lou","feed").posts.length,1);
});
test("Profile scenes and frames persist and only reach friends with visibility enabled",t=>{
 const {run,invite,restart}=setup(t),thread=invite();
 run("jess","accept",{thread});
 run("jess","profile",{scene:"Metro",frame:"Lotus",visible:"yes",music:"Neon",theme:"Orbit",badge:"Creator"});
 restart();
 const friend=run("lou","list",{thread}).friend;
 assert.deepEqual(run("lou","list").people[0].appearance,{scene:"Metro",frame:"Lotus"});
 assert.equal(friend.scene,"Metro");
 assert.equal(friend.frame,"Lotus");
 for(const k of ["music","theme","effect","badge"])assert.equal(friend[k],undefined);
 run("jess","profile",{scene:"bogus",frame:"bad"});
 assert.equal(run("lou","list",{thread}).friend,undefined);
 assert.equal(run("lou","list").people[0].appearance,undefined);
 assert.equal(run("jess","list").profile.scene,"Vice");
 assert.equal(run("jess","list").profile.frame,"Bare");
});
test("Untimed presence and an existing expiry survive edits to chat preferences",t=>{
 const {run,advance}=setup(t);
 run("jess","settings",{presence:"away",hours:0,status:"Busy"});
 advance(10000);
 assert.equal(run("jess","list").settings.status,"Busy");
 run("jess","settings",{presence:"online",hours:1});
 const until=run("jess","list").settings.until;
 advance(300000);
 run("jess","settings",{presence:"online",hours:"keep",sound:"yes"});
 assert.equal(run("jess","list").settings.until,until);
 advance(3300001);
 assert.equal(run("jess","list").settings.presence,"invisible");
});
test("Owner art is reserved independently of names and client role claims",t=>{
 const {run,restart}=setup(t);
 for(const fields of [{scene:"Eclipse"},{frame:"Regalia"}]){
   assert.equal(run("jess","profile",{...fields,isAdmin:"true",name:"main"}).status,403);
 }
 assert.equal(run("main","profile",{scene:"Eclipse",frame:"Regalia"}).status,200);
 restart();
 const {scene,frame}=run("main","list").profile;
 assert.deepEqual([scene,frame],["Eclipse","Regalia"]);
});

test("Atelier generates ten per day and releases three once per UTC Monday, including approvals",t=>{
 const {run,advance,restart,db}=setup(t,Date.parse("2026-12-17T17:00:00Z"));
 const day=86400000;
 db.tick();
 const launch=run("main","atelier");
 assert.equal(launch.live.length,3);
 assert.equal(launch.queue.length,7);
 assert.equal(launch.next,Date.parse("2026-12-21T00:00:00Z"));
 const code=launch.queue[0].code;
 for(let i=0;i<3;i++)assert.equal(run("main","atelier",{cmd:"approve",code:launch.queue[i].code}).status,200);
 assert.equal(run("main","atelier",{cmd:"approve",code:launch.queue[3].code}).status,409);
 advance(day);restart();
 assert.equal(run("main","atelier").queue.length,17);
 advance(3*day);
 const weekly=run("main","atelier");
 assert.equal(weekly.live.length,6);
 assert.ok(weekly.live.some(x=>x.code===code));
 restart();
 assert.deepEqual(run("main","atelier"),weekly);
 advance(14*day);
 const caught=run("main","atelier");
 assert.equal(caught.live.length,12);
 assert.equal(new Set(caught.live.map(x=>x.code.slice(0,5))).size,12);
});
test("Atelier keeps drafts and moderation private, supports retirement without changing saved looks",t=>{
 const {run,db}=setup(t);
 const {live,queue}=run("main","atelier");
 const code=live[0].code;
 assert.equal(run("jess","atelier").queue,undefined);
 for(const cmd of ["approve","retire","regenerate","restore"])assert.equal(run("jess","atelier",{cmd,code}).status,403);
 assert.equal(run("jess","profile",{scene:queue[0].code}).status,409);
 assert.equal(run("jess","profile",{scene:code,frame:code}).status,200);
 const changed=run("main","atelier",{cmd:"regenerate",code:queue[0].code});
 assert.equal(changed.queue.length,7);
 assert.ok(!changed.queue.some(x=>x.code===queue[0].code));
 run("main","atelier",{cmd:"retire",code});
 assert.equal(run("jess","profile",{scene:code,frame:code,bio:"hello"}).status,200);
 assert.equal(run("lou","profile",{scene:code}).status,409);
 assert.equal(db.appearance("jess").frame,code);
 run("main","atelier",{cmd:"restore",code});
 assert.equal(run("lou","profile",{frame:code}).status,200);
});
test("Feedback is reversible, counts a set once per wearer, and changes model preferences",t=>{
 const {run,db}=setup(t);
 const code=run("jess","atelier").live[0].code;
 const rate=vote=>run("jess","atelier",{cmd:"vote",code,vote});
 const fit=()=>require("./atelier").model(db.sweep())(require("../studio/atelier").decode(code));
 assert.equal(fit(),0);
 rate("-1");assert.ok(fit()<0);
 rate("1");rate("1");assert.ok(fit()>0);
 assert.equal(run("main","atelier").live[0].likes,1);
 assert.equal(run("lou","atelier").live[0].vote,0);
 assert.equal(run("lou","atelier").live[0].likes,undefined);
 rate("0");assert.equal(fit(),0);
 run("jess","profile",{frame:code,scene:code});rate("1");
 assert.equal(run("main","atelier").live[0].worn,1);
 db.erase("jess");assert.equal(fit(),0);
});
test("Each collection renders bounded SVG with unique IDs and contrasting colours",()=>{
 const {validateSet,decorate,banner}=require("./portrait");
 const {palettes}=require("../studio/atelier"),{contrast}=require("./atelier");
 for(const [,dark,,light,accent] of palettes){
  assert.ok(contrast(light,dark)>=4.5&&contrast(accent,dark)>=3);
 }
 for(let i=0;i<9;i++){
  const code="A"+i+"07"+i+"zzzz";
  assert.equal(validateSet(code),true);
  const card=()=>banner({scene:code})+decorate("<img>",{frame:code});
  const ids=[...(card()+card()).matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);
  assert.ok(ids.length>0);
  assert.equal(new Set(ids).size,ids.length);
 }
});

test("Live profile presence respects friendship, socket state, invisibility and timed expiry",t=>{
 const {run,invite,db,advance}=setup(t),thread=invite(),events=[];
 db.onChange((id,type)=>events.push([id,type]));
 const friend=()=>run("lou","list").people[0];
 const hidden=()=>assert.deepEqual([friend().presence,friend().status],["",""]);
 run("jess","settings",{presence:"away",status:"Studying"});
 db.online("jess",true);
 hidden();
 run("jess","accept",{thread});
 assert.deepEqual([friend().presence,friend().status],["away","Studying"]);
 events.length=0;
 db.online("jess",false);
 hidden();
 assert.deepEqual(events,[["lou","presence"]]);
 db.online("jess",true);
 db.online("jess",true);
 assert.equal(events.length,2);
 run("jess","settings",{presence:"dnd",status:"Busy",hours:"1"});
 assert.equal(friend().presence,"dnd");
 events.length=0;
 advance(3600001);
 db.checkTimers();db.checkTimers();
 hidden();
 assert.deepEqual(events,[["jess","presence"],["lou","presence"]]);
 run("jess","settings",{presence:"invisible",status:"Hidden"});
 events.length=0;
 db.online("jess",false);db.online("jess",true);
 hidden();
 assert.deepEqual(events,[]);
});
test("Only me stays private after restart and two-look polls require mutual consent",t=>{
 const {run,invite,restart}=setup(t),thread=invite();
 const fit=JSON.stringify({hat:123});
 const fields={thread,text:"Choose",poll:'["A","B"]',choices:'[{"hat":123},{"top":456}]'};
 const env={...process.env};
 t.after(()=>{for(const key of ["NODE_ENV","LOCKER_LOCAL_TRIAL","LOCKER_SOCIAL_TOOLS"])if(env[key]===undefined)delete process.env[key];else process.env[key]=env[key]});
 process.env.NODE_ENV="development";process.env.LOCKER_LOCAL_TRIAL="1";
 assert.equal(run("lou","send",fields).status,403);
 run("jess","accept",{thread});
 assert.equal(run("lou","publish",{fit,audience:"only"}).status,200);
 restart();
 assert.equal(run("lou","feed").posts.length,1);
 assert.equal(run("jess","feed").posts.length,0);
 process.env.NODE_ENV="production";
 process.env.LOCKER_SOCIAL_TOOLS="off";
 assert.equal(run("lou","send",fields).status,403);
 delete process.env.LOCKER_SOCIAL_TOOLS;
 assert.equal(run("lou","publish",{fit,audience:"friends"}).status,200);
 const post=run("jess","feed").posts[0].id;
 const remix={post,remix:'{"hat":123,"top":999}',audience:"only"};
 assert.equal(run("jess","publish",remix).status,200);
 const own=run("jess","feed").posts[0];
 assert.equal(own.source,"lou");
 assert.equal(own.fit.top,999);
 assert.equal(run("lou","feed").posts.some(p=>p.id===own.id),false);
 run("lou","unpost",{post});
 assert.equal(run("jess","feed").posts.length,0);
 assert.equal(run("lou","send",{...fields,choices:'[{"hair":123},{"top":456}]'}).status,400);
 assert.equal(run("lou","send",fields).status,200);
 const msg=run("jess","list",{thread}).messages[0];
 assert.deepEqual(msg.choices,JSON.parse(fields.choices));
 assert.equal(run("jess","vote",{thread,message:msg.id,index:1}).status,200);
 assert.equal(run("lou","list",{thread}).messages[0].poll[1].count,1);
 run("jess","block",{thread});restart();
 assert.equal(run("lou","list",{thread}).messages,undefined);
});
