"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto");
const security = require("./security");
const atelier=require("./atelier");
const DAY = 86400000;
const purpose = "locker-friends-v1";
const uid = () => crypto.randomBytes(16).toString("hex");
const member = (row) => !!row && (row.id === "main" || !!row.login);
const blank = () => ({ open: [], pairs: [], blocks: [], reports: [], requests: [] });

// Single-writer production volume, like the account registry. Never await
// between checking the relationship and committing the next snapshot.
function create(accounts, paused, root = process.env.DATA_DIR || "/data", now = Date.now) {
  const file = path.join(root, "friends.json");
  let data,
    lastSweep = 0;
  const rates = new Map(),
    typing = new Map(),
    online = new Map();
  let emit = () => {};
  const rooms = (d) => d.pairs.concat(d.groups || []);
  const mediaDir = path.join(root, "connect-media");
  const pref = (d, id) => d.settings?.[id] || {};
  const enabled = (id) => member(accounts.get(id)) && !paused(id);
  const allowed = (p, id) => p?.accepted && p.users.includes(id) && (p.group || p.users.every(enabled));
  const activeStatus = (d, id) => {
    const v = pref(d, id);
    return v.until && v.until <= now() ? {} : v;
  };
  const quiet = (d, id, p) => activeStatus(d, id).presence === "dnd" || p.muted?.includes(id);
  function commit(next) {
    security.atomic(file, security.seal(next, purpose));
    const prev = data;
    data = next;
    const old = new Map(rooms(prev).map((p) => [p.id, p]));
    const changed = new Set();
    for (const p of rooms(next)) {
      const before = old.get(p.id);
      old.delete(p.id);
      if (p === before) continue;
      const last = p.messages.findLast((m) => !m.due);
      for (const id of new Set([...p.users, ...(before?.users || [])])) {
        changed.add(id);
        if (
          last &&
          enabled(id) &&
          last.at > (before?.messages.findLast((m) => !m.due)?.at || 0) &&
          last.by !== id &&
          p.users.includes(id) &&
          !quiet(next, id, p)
        )
          emit(id, "new", p.id, pref(next, id).preview ? last.text.slice(0, 80) : "", next.push?.[id]);
      }
    }
    for (const p of old.values()) for (const id of p.users) changed.add(id);
    for (const id of changed) emit(id, "sync");
  }
  function removeUser(p, id, erase = false) {
    const users = p.users.filter((x) => x !== id);
    return {
      ...p,
      users,
      owner: p.owner === id ? users[0] : p.owner,
      mods: p.mods.filter((x) => x !== id),
      invite: null,
      messages: p.messages
        .filter((m) => m.by !== id || (!erase && !m.due))
        .map((m) => ({
          ...m,
          reactions: (m.reactions || []).filter((x) => x[0] !== id),
          votes: (m.votes || []).filter((x) => x[0] !== id),
          saved: m.saved?.filter((x) => x !== id),
        })),
    };
  }
  function notifyPresence(id) {
    for (const pair of data.pairs) {
      if (!pair.accepted || !pair.users.includes(id)) continue;
      const other = pair.users.find(x => x !== id);
      if (other && !data.blocks.some(b => b.includes(id) && b.includes(other)) && enabled(other))
        emit(other, "presence");
    }
  }
  function setOnline(id, connected) {
    if (online.has(id) === connected) return;
    if (connected) online.set(id, 1);
    else online.delete(id);
    if (!data) return;
    const {presence} = activeStatus(data,id);
    if (presence && presence !== "invisible") notifyPresence(id);
  }
  // The socket heartbeat checks timers even when the user has no open tab.
  let checkedAt = now();
  function checkTimers() {
    const time = now(), previous = checkedAt;
    checkedAt = time;
    if (!data) return;
    for (const [id,s] of Object.entries(data.settings||{})) {
      if (s.until > previous && s.until <= time && s.presence !== "invisible") {
        emit(id, "presence");
        notifyPresence(id);
      }
    }
  }
  function due() {
    if (!data) return;
    const time = now();
    function flush(p) {
      const queued = p.messages.filter((m) => m.due && m.due <= time);
      if (!queued.length) return p;
      const messages = p.messages.filter((m) => !queued.includes(m));
      for (const m of queued)
        if (enabled(m.by) && allowed(p, m.by))
          messages.push({ ...m, due: 0, at: Math.max(time, (messages.at(-1)?.at || 0) + 1) });
      return { ...p, messages };
    }
    if (rooms(data).some((p) => p.messages.some((m) => m.due && m.due <= time)))
      commit({ ...data, pairs: data.pairs.map(flush), groups: data.groups.map(flush) });
  }
  function media(id, key) {
    if (
      !enabled(id) ||
      !/^[a-f0-9]{32}$/.test(key) ||
      !rooms(read()).some((p) => allowed(p, id) && p.messages.some((m) => m.media === key && !m.due))
    )
      return null;
    return security.unseal(JSON.parse(fs.readFileSync(path.join(mediaDir, key), "utf8")), key);
  }
  function read() {
    if (!data) {
      try {
        data = security.unseal(JSON.parse(fs.readFileSync(file, "utf8")), purpose);
      } catch (e) {
        if (e.code !== "ENOENT") throw e;
        data = blank();
      }
      data.groups ||= [];
      for (const profile of Object.values(data.profiles || {})) for(const field of ["accent","theme","effect","music","layout","banner"])delete profile[field];
    }
    due();
    if (now() - lastSweep >= 3600000) {
      const next = structuredClone(data),
        time = now();
      for (const [key, until] of typing) if (until <= time) typing.delete(key);
      next.pairs = next.pairs.filter((p) => p.accepted || time - p.at < 7 * DAY);
      for (const p of rooms(next))
        p.messages = p.messages.filter((m) => m.due || time - m.at < (p.days || 30) * DAY);
      const used = new Set(rooms(next).flatMap((p) => p.messages.map((m) => m.media)));
      if (fs.existsSync(mediaDir))
        for (const k of fs.readdirSync(mediaDir))
          if (/^[a-f0-9]{32}$/.test(k) && !used.has(k)) fs.unlinkSync(path.join(mediaDir, k));
      next.reports = next.reports.filter((r) => time - r.at < 30 * DAY);
      next.requests = next.requests.filter((r) => time - r.at < DAY);
      if (JSON.stringify(next) !== JSON.stringify(data)) commit(next);
      lastSweep = time;
    }
    return data;
  }
  function tick(){
    const d=read(), next=atelier.advance(d,now());
    if(next!==d)commit(next);
    return next;
  }
  function erase(id) {
    const d = read();
    const artVotes={...d.artVotes};
    delete artVotes[id];
    const profiles = { ...d.profiles };
    delete profiles[id];
    const settings = { ...d.settings },
      push = { ...d.push };
    delete settings[id];
    delete push[id];
    online.delete(id);
    commit({
      ...d,
      settings,
      push,
      groups: d.groups
        .map((p) => (p.users.includes(id) ? removeUser(p, id, true) : p))
        .filter((p) => p.users.length),
      profiles,artVotes,
      proposals:d.proposals?.filter(p=>p.by!==id),
      follows:d.follows?.filter(f=>f.by!==id&&f.who!==id),
      posts:d.posts?.filter(p=>p.by!==id&&!d.posts.some(x=>x.id===p.source&&x.by===id)).map(p=>({...p,comments:p.comments.filter(c=>c.by!==id),reactions:p.reactions.filter(c=>c.by!==id)})),
      open: d.open.filter((x) => x !== id),
      pairs: d.pairs.filter((p) => !p.users.includes(id)),
      blocks: d.blocks.filter((b) => !b.includes(id)),
      reports: d.reports.filter((r) => r.by !== id && r.from !== id),
      requests: d.requests.filter((r) => r.by !== id && r.to !== id),
    });
    rates.delete(id);
  }
  function limit(id, kind, max, span) {
    const t = now(),
      bucket = rates.get(id) || new Map();
    rates.set(id, bucket);
    const times = (bucket.get(kind) || []).filter((x) => t - x < span);
    if (times.length >= max) return false;
    bucket.set(kind, [...times, t]);
    return true;
  }
  // Only appearance fields leave the profile for account cards.
  function appearance(id, sharedOnly = false) {
    const p = read().profiles?.[id];
    if (sharedOnly && !p?.visible) return undefined;
    return { scene: p?.scene || "Vice", frame: p?.frame || "Bare" };
  }
  function portrait(id, thread) {
    if (!member(accounts.get(id)) || paused(id)) return null;
    const d = read(),
      p = d.pairs.find((p) => p.id === thread && p.accepted && p.users.includes(id));
    const other = p?.users.find((x) => x !== id);
    if (!other || paused(other) || d.blocks.some((b) => b.includes(id) && b.includes(other))) return null;
    const row = accounts.get(other);
    return member(row) ? row : null;
  }
  function notifications(id) {
    if (!member(accounts.get(id)) || paused(id)) return [];
    const d = read(),
      items = [];
    for (const pair of d.pairs) {
      if (!pair.users.includes(id) || quiet(d, id, pair)) continue;
      const peer = pair.users.find((x) => x !== id),
        row = accounts.get(peer);
      if (!member(row) || paused(peer) || d.blocks.some((b) => b.includes(peer) && b.includes(id))) continue;
      if (!pair.accepted) {
        if (pair.users[1] === id)
          items.push({ kind: "Friends", request: pair.id, text: "@" + row.name + " sent a friend request", at: pair.at });
      } else {
        const unread = pair.messages.filter((m) => !m.due && m.by === peer && m.at > (pair.seen[id] || 0));
        if (unread.length)
          items.push({
            kind: "Messages",
            text: "@" + row.name + " · " + unread.length + " unread",
            at: unread.at(-1).at,
            thread: pair.id, direct:true, message:unread.at(-1).id,
          });
      }
    }
    for (const p of d.groups)
      if (p.users.includes(id) && !quiet(d, id, p)) {
        const unread = p.messages.filter((m) => !m.due && m.by !== id && m.at > (p.seen[id] || 0));
        if (unread.length)
          items.push({
            kind: "Messages",
            text: p.name + " · " + unread.length + " unread",
            at: unread.at(-1).at,
            thread: p.id, message:unread.at(-1).id,
          });
      }
    return items;
  }
  function outfit(raw) {
    if (!raw) return;
    const data = JSON.parse(raw);
    const fields = Object.entries(data);
    if (
      fields.length < 1 ||
      fields.length > 110 ||
      fields.some(
        ([key, n]) =>
          !/^(?:(?:top|bottom|outfit|outerwear|sock|hat|glasses|footwear|bag|watch|belt|necklace|bracelet|ring|accessory)(?:_tone(?:[1-9]|10))?|clothing_type|is_tucked)$/.test(
            key,
          ) ||
          !Number.isSafeInteger(n) ||
          n < -1 ||
          n > (key === "bag" ? 2147483647 : 16777215),
      )
    )
      throw Error();
    return Object.fromEntries(fields);
  }
  function run(id, form, reply) {
    const me = accounts.get(id);
    const deny = (status = 403, error = "This conversation is unavailable.") => reply(status, { error });
    if (!member(me) || paused(id)) return deny(403, "Chat is available to enabled, registered accounts only.");
    if ([...form.keys()].some((k) => form.getAll(k).length !== 1)) return deny(400, "Invalid request.");
    const op = form.get("action"),
      time = now();
    if (
      [...form].some(([k, v]) => k.length > 40 || v.length > (op === "send" && k === "upload" ? 1300000 : 12000))
    )
      return deny(400, "Field too long.");
    if (!limit(id, "all", 240, 60000)) return deny(429, "Please wait a minute.");
    const d = read(),
      handle = form.get("thread") || "";
    const mine = (p) => p.users.includes(id);
    const peer = (p) => p.users.find((x) => x !== id);
    const blocked = (x) => d.blocks.some((b) => b.includes(id) && b.includes(x));
    const pair = rooms(d).find((p) => p.id === handle && mine(p));
    const other = pair && peer(pair);
    const bad = () => deny(400, "Check your selection and try again.");
    const slow = () => deny(429, "Too many attempts. Try again later.");
    const get = (k) => form.get(k) || "",
      ok = (extra = {}) => reply(200, { ok: true, ...extra });
    if(op==="atelier")return atelier.handle({d:tick(),id,get,commit,ok,bad,deny,slow,limit});
    if(op==="showcase"){
      if(!limit(id,"profile",10,60000))return slow();
      let collection;
      if(get("title")){
        if(get("title").length>64)return bad();
        try{
          const rows=JSON.parse(get("fits"));
          if(!Array.isArray(rows)||rows.length<1||rows.length>12)return bad();
          collection={title:get("title"),fits:rows.map(row=>outfit(JSON.stringify(row)))};
        }catch{return bad()}
      }
      const profile={fits:[],visible:false,...d.profiles?.[id],collection};
      commit({...d,profiles:{...d.profiles,[id]:profile}});
      return ok();
    }
    const contacts = (x) =>
      d.pairs.filter((p) => p.accepted && p.users.includes(x)).map((p) => p.users.find((y) => y !== x));
    if (op === "profile") {
      if (!limit(id, "profile", 10, 60000)) return slow();
      const bio = (form.get("bio") || "").trim();
      if (bio.length > 100 || /[\p{Cc}\p{Cf}]/u.test(bio)) return bad();
      let fits;
      try {
        fits = JSON.parse(form.get("fits") || "[]");
        if (!Array.isArray(fits) || fits.length > 3) return bad();
        fits = fits.map((f) => outfit(JSON.stringify(f)));
      } catch {
        return bad();
      }
      const count = Math.min(999, Math.max(0, Number.parseInt(get("count"), 10) || 0));
      const pick=(key,choices)=>choices.includes(get(key))?get(key):choices[0];
      if (id !== "main" && (get("scene")==="Eclipse" || get("frame")==="Regalia")) return deny();
      for(const key of ["scene","frame"]){
        if(/^A[0-9]/.test(get(key))&&!atelier.allowed(d,id,key,get(key)))return deny(409,"This design is unavailable. Reopen Atelier.");
      }
      const scene=/^A[0-9]/.test(get("scene"))?get("scene"):pick("scene",["Vice","Alpine","Bloom","Metro","Eclipse"]);
      const frame=/^A[0-9]/.test(get("frame"))?get("frame"):pick("frame",["Bare","Wings","Crown","Lotus","Inferno","Frost","Regalia"]);
      const profile={scene,frame,badge:d.profiles?.[id]?.badge,collection:d.profiles?.[id]?.collection,bio,fits,count,visible:get("visible")==="yes"};
      commit({ ...d, profiles: { ...d.profiles, [id]: profile } });
      emit(id, "sync");
      if (profile.visible || d.profiles?.[id]?.visible) {
        for (const x of contacts(id)) if (!blocked(x) && enabled(x)) emit(x, "sync");
      }
      return reply(200, { ok: true });
    }
    const name = (x) => accounts.get(x)?.name || "Deleted";
    const group = pair?.group,
      owner = group && pair.owner === id,
      mod = owner || (group && pair.mods.includes(id));
    const replace = (p) => {
      const key = group ? "groups" : "pairs";
      commit({ ...d, [key]: d[key].map((x) => (x === pair ? p : x)) });
    };
    if(["publish","unpost","comment","removeComment","votePost","feed","follow","badge","catalog","suggestLabel","reviewLabel","lookup"].includes(op))
      return require("./community")({op,id,d,handle,pair,get,ok,bad,deny,commit,limit,slow,name,enabled,blocked,uid,time,outfit,allowed});
    const settings = pref(d, id);
    if (op === "pushKey") {
      if (!d.keys) commit({ ...d, keys: require("web-push").generateVAPIDKeys() });
      return ok({ key: data.keys.publicKey });
    }
    if (op === "push") {
      const push = { ...d.push };
      delete push[id];
      if (get("sub")) {
        try {
          const { endpoint, keys } = JSON.parse(get("sub")),
            url = new URL(endpoint);
          if (
            !d.keys ||
            url.protocol !== "https:" ||
            url.port ||
            url.username ||
            url.password ||
            url.href.length > 1500 ||
            !["fcm.googleapis.com", "updates.push.services.mozilla.com", "web.push.apple.com"].includes(
              url.hostname,
            ) ||
            !/^[a-zA-Z0-9_-]{87}$/.test(keys.p256dh) ||
            !/^[a-zA-Z0-9_-]{22}$/.test(keys.auth)
          )
            return bad();
          for (const k in push) if (push[k].endpoint === url.href) delete push[k];
          push[id] = { endpoint: url.href, keys: { p256dh: keys.p256dh, auth: keys.auth } };
        } catch {
          return bad();
        }
      }
      commit({ ...d, push });
      return ok();
    }
    if (op === "delivered") {
      const mark = (p) => {
        if (!allowed(p, id)) return p;
        const at = p.messages.findLast((m) => !m.due && m.by !== id)?.at;
        return at && !(p.delivered?.[id] >= at) ? { ...p, delivered: { ...p.delivered, [id]: at } } : p;
      };
      const pairs = d.pairs.map(mark);
      if (pairs.some((p, i) => p !== d.pairs[i])) commit({ ...d, pairs });
      return ok();
    }
    if (op === "settings") {
      const presence = get("presence"),
        status = get("status").trim(),
        keep = get("hours")==="keep" && !!settings.until,
        hours = keep ? 0 : Number(get("hours"));
      if (
        !["online", "away", "dnd", "invisible"].includes(presence) ||
        status.length > 60 ||
        ![0, 1, 8, 24].includes(hours)
      )
        return bad();
      const values = {
        presence,
        status,
        until: keep ? settings.until : hours ? time + hours * 3600000 : 0,
        receipts: get("receipts") === "yes",
        sound: get("sound") === "yes",
        preview: get("preview") === "yes",
      };
      commit({ ...d, settings: { ...d.settings, [id]: values } });
      emit(id,"presence");
      notifyPresence(id);
      return ok();
    }
    if (op === "create" || op === "join") {
      if (!limit(id, "groups", 10, 60000) || d.groups.filter(mine).length >= 12) return slow();
      if (op === "create") {
        const title = get("name").trim();
        if (!title || title.length > 36 || !/^[⭐🎧🔥💎👟🐊]$/u.test(get("icon"))) return bad();
        const p = {
          id: uid(),
          accepted: true,
          group: true,
          name: title,
          icon: get("icon"),
          at: time,
          owner: id,
          users: [id],
          mods: [],
          messages: [],
          seen: {},
          topics: ["General"],
        };
        commit({ ...d, groups: [...d.groups, p] });
        return ok({ thread: p.id });
      }
      const room = d.groups.find((p) => p.invite?.code === get("code") && p.invite.expires > time);
      if (
        !room ||
        !enabled(room.invite.by) ||
        mine(room) ||
        room.users.length >= 24 ||
        !contacts(id).includes(room.invite.by) ||
        room.users.some(blocked)
      )
        return deny();
      commit({
        ...d,
        groups: d.groups.map((p) =>
          p === room ? { ...p, users: [...p.users, id], seen: { ...p.seen, [id]: time } } : p,
        ),
      });
      return ok({ thread: room.id });
    }
    if (op === "list" || op === "read") {
      const a = allowed(pair, id) ? pair : null;
      if (!a && op === "read") return deny();
      const live = (p) => p.messages.filter((m) => !m.due);
      const last = a && live(a).at(-1)?.at;
      if (last && last > (a.seen[id] || 0) && !get("topic") && !get("query") && !get("filter") && !get("before"))
        replace({ ...a, seen: { ...a.seen, [id]: last } });
      const people = rooms(data)
        .filter(mine)
        .flatMap((p) => {
          const x = peer(p),
            v = activeStatus(d, x);
          if (!p.group && (!enabled(x) || blocked(x))) return [];
          const msg = live(p),
            end = msg.at(-1),
            visible = !p.group && p.accepted && v.presence && v.presence !== "invisible";
          return [
            {
              thread: p.id,
              name: p.group ? p.name : name(x),
              icon: p.icon,
              appearance: !p.group && p.accepted ? appearance(x, true) : undefined,
              admin: !p.group && x === "main",
              state: p.group ? "group" : p.accepted ? "friend" : p.users[0] === id ? "sent" : "incoming",
              muted: !!p.muted?.includes(id),
              presence: visible && online.has(x) ? v.presence : "",
              status: visible && online.has(x) ? v.status : "",
              preview: end ? (end.by === id ? "You · " : "") + end.text.slice(0, 80) : "",
              at: end?.at || p.at,
              unread: msg.filter((m) => m.by !== id && m.at > (p.seen[id] || 0)).length,
            },
          ];
        })
        .sort((a, b) => b.at - a.at);
      const out = {
        push: !!d.push?.[id],
        name: me.name,
        profile: d.profiles?.[id],
        settings: { ...settings, ...(settings.until && settings.until <= time ? { presence: "invisible", status: "" } : {}) },
        open: d.open.includes(id),
        people,
        blocked: d.blocks
          .filter((b) => b[0] === id)
          .map((b) => accounts.get(b[1])?.name)
          .filter(Boolean),
      };
      if (a) {
        const msgs = live(a),
          topic = get("topic"),
          filter = get("filter"),
          query = get("query").toLowerCase();
        const selected = msgs.filter(
          (m) =>
            (!topic || m.topic === topic) &&
            (!query || m.text.toLowerCase().includes(query)) &&
            (!filter ||
              (filter === "media" && m.media) ||
              (filter === "saved" && m.saved?.includes(id)) ||
              (filter === "pins" && m.pin) ||
              (filter === "mentions" && m.text.toLowerCase().includes("@" + me.name.toLowerCase()))),
        );
        const end = get("before") ? selected.findIndex((m) => m.id === get("before")) : selected.length;
        const size = Math.min(200, Math.max(50, Number(get("size")) || 50));
        const page = selected.slice(Math.max(0, end - size), Math.max(0, end));
        const index = new Map(msgs.map((m) => [m.id, m]));
        const view = (m) => ({
          id: m.id,
          at: m.at,
          mine: m.by === id,
          author: name(m.by), ownerName:m.by==="main",
          text: m.text,
          reply: m.reply,
          quoted: index.get(m.reply)?.text.slice(0, 120),
          fit: m.fit,
          media: m.media,
          mime: m.mime,
          edited: m.edited,
          topic: m.topic,
          forward: m.forward,
          pin: m.pin,
          saved: m.saved?.includes(id),
          sticker: m.sticker,
          receipt:
            !group &&
            m.by === id &&
            (pref(d, other).receipts && a.seen[other] >= m.at
              ? "Read"
              : a.delivered?.[other] >= m.at
                ? "Delivered"
                : "Sent"),
          reactions: [...new Set(m.reactions?.map((x) => x[1]))].map((k) => ({
            icon: k,
            count: m.reactions.filter((x) => x[1] === k).length,
            mine: m.reactions.some((x) => x[0] === id && x[1] === k),
          })),
          choices: !group&&m.poll?m.choices:undefined,
          poll: m.poll?.map((label, i) => ({
            label,
            count: m.votes.filter((x) => x[1] === i).length,
            mine: m.votes.some((x) => x[0] === id && x[1] === i),
          })),
        });
        Object.assign(out, {
          messages: page.map(view),
          more: end > size,
          typing: a.users.filter((x) => x !== id && typing.get(handle + x) > time && enabled(x)).map(name),
          scheduled: a.messages
            .filter((m) => m.by === id && m.due)
            .map(({ text, id, due }) => ({ text, id, due })),
          days: a.days || 30,
          since: a.at,
        });
        if (group)
          Object.assign(out, {
            topics: a.topics,
            mod,
            owner,
            invite: mod && a.invite?.expires > time ? { code: a.invite.code, expires: a.invite.expires } : null,
            members: a.users.map((x) => ({
              name: name(x),
              role: a.owner === x ? "Owner" : a.mods.includes(x) ? "Mod" : "Member",
            })),
          });
        else {
          const known = new Set(contacts(id));
          out.mutual = contacts(other)
            .filter((x) => known.has(x) && enabled(x))
            .map(name);
          if(id==="main")out.issuedBadge=d.profiles?.[other]?.badge||"";
          out.following=!!d.follows?.some(f=>f.by===id&&f.who===other);
          if(d.profiles?.[other]?.collection)out.showcase=d.profiles[other].collection;
          if (d.profiles?.[other]?.visible) out.friend = d.profiles[other];
        }
      }
      return reply(200, out);
    }
    if (op === "request") {
      if (!limit(id, "search", 6, 60000)) return slow();
      const name = (form.get("name") || "").trim().replace(/^@/, "").toLowerCase();
      if (!/^[a-z0-9_]{1,128}$/.test(name)) return bad();
      const row = accounts.all().find((x) => member(x) && x.name.toLowerCase() === name);
      const sent = d.requests.filter((r) => r.by === id && time - r.at < DAY);
      if (sent.length >= 15) return slow();
      if (
        row &&
        row.id !== id &&
        d.open.includes(row.id) &&
        !blocked(row.id) &&
        !paused(row.id) &&
        !sent.some((r) => r.to === row.id && !r.closed) &&
        !d.pairs.some((p) => mine(p) && peer(p) === row.id) &&
        [row.id, id].every((x) => d.pairs.filter((p) => p.users.includes(x)).length < 60)
      ) {
        const p = { users: [id, row.id], id: uid(), at: time, accepted: false, messages: [], seen: {} };
        commit({ ...d, pairs: [...d.pairs, p], requests: [...d.requests, { by: id, to: row.id, at: time }] });
        return reply(200, { ok: true, sent: true });
      }
      return reply(200, { ok: true });
    }
    if (op === "privacy") {
      if (!["yes", "no"].includes(form.get("open"))) return bad();
      if (!limit(id, "settings", 10, 60000)) return slow();
      const open = d.open.filter((x) => x !== id);
      if (form.get("open") === "yes") open.push(id);
      commit({ ...d, open, pairs: d.pairs.filter((p) => p.accepted || p.users[1] !== id || open.includes(id)) });
      return reply(200, { ok: true });
    }
    if (op === "unblock") {
      const block = d.blocks.find((b) => b[0] === id && accounts.get(b[1])?.name === form.get("name"));
      if (!block) return deny();
      commit({ ...d, blocks: d.blocks.filter((b) => b !== block) });
      return reply(200, { ok: true });
    }
    if (!pair || (!group && (!member(accounts.get(other)) || blocked(other)))) return deny();
    if(op==="decline"){
      if(group||pair.accepted||pair.users[1]!==id)return deny();
      commit({...d,pairs:d.pairs.filter(p=>p!==pair)});
      return ok();
    }
    if (!group && (op === "remove" || op === "block")) {
      commit({
        ...d,
        pairs: d.pairs.filter((p) => p !== pair),
        follows:d.follows?.filter(f=>!pair.users.includes(f.by)||!pair.users.includes(f.who)),
        posts:d.posts?.filter(p=>p.audience!==handle&&!(p.source&&pair.users.includes(p.by)&&d.posts.some(src=>src.id===p.source&&src.by!==p.by&&pair.users.includes(src.by)))),
        groups:
          op === "block"
            ? d.groups.map((p) => (mine(p) && p.users.includes(other) ? removeUser(p, id) : p))
            : d.groups,
        requests: pair.accepted
          ? d.requests.map((r) =>
              pair.users.includes(r.by) && pair.users.includes(r.to) ? { ...r, closed: true } : r,
            )
          : d.requests,
        blocks: op === "block" ? [...d.blocks, [id, other]] : d.blocks,
      });
      return ok();
    }
    if (!group && op === "accept") {
      if (pair.accepted || pair.users[1] !== id || paused(other)) return deny();
      replace({ ...pair, accepted: true, at: time });
      return ok();
    }
    if (!allowed(pair, id)) return deny();
    if (op === "reply-context" && !group) {
      if (quiet(d,id,pair)) return deny();
      const unread=pair.messages.filter(m=>!m.due&&m.by===other&&m.at>(pair.seen[id]||0));
      const latest=unread.at(-1);
      if(!latest)return deny(409,"There are no unread messages left.");
      return ok({id:latest.id,text:latest.text,author:name(other),single:unread.length===1});
    }
    if (op === "typing") {
      if (activeStatus(d, id).presence === "invisible") return ok();
      if (!limit(id, "typing", 25, 60000)) return slow();
      typing.set(handle + id, time + 4500);
      for (const x of pair.users) if (x !== id) emit(x, "typing");
      return ok();
    }
    const toggle = (list = [], key = id) => (list.includes(key) ? list.filter((x) => x !== key) : [...list, key]);
    if (op === "mute") {
      replace({ ...pair, muted: toggle(pair.muted) });
      return ok();
    }
    if (op === "retention" && (!group || owner)) {
      const days = Number(get("days"));
      if (![1, 7, 30].includes(days)) return bad();
      replace({ ...pair, days, messages: pair.messages.filter((m) => m.due || time - m.at < days * DAY) });
      return ok();
    }
    if (group) {
      if (op === "invite" && mod) {
        const invite = get("revoke") ? null : { code: uid(), expires: time + 86400000, by: id };
        replace({ ...pair, invite });
        return ok();
      }
      if (op === "topic" && mod) {
        const title = get("name").trim();
        if (!/^[\p{L}\p{N} _-]{1,24}$/u.test(title) || pair.topics.includes(title) || pair.topics.length >= 12)
          return bad();
        replace({ ...pair, topics: [...pair.topics, title] });
        return ok();
      }
      const user = pair.users.find((x) => name(x) === get("name"));
      if (op === "role" && owner && user && user !== id) {
        replace({ ...pair, mods: toggle(pair.mods, user), invite: null });
        return ok();
      }
      if (
        op === "leave" ||
        (op === "kick" && mod && user && user !== pair.owner && (owner || !pair.mods.includes(user)))
      ) {
        if (pair.users.length === 1) commit({ ...d, groups: d.groups.filter((p) => p !== pair) });
        else replace(removeUser(pair, op === "leave" ? id : user));
        return ok();
      }
    }
    const messages = pair.messages,
      msg = messages.find((m) => m.id === get("message") && (!m.due || m.by === id));
    const text = get("text").normalize("NFC").trim();
    const valid = (text) =>
      text &&
      text.length <= 4000 &&
      !/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(text);
    if (op === "send") {
      const key = get("key"),
        target = get("reply"),
        topic = get("topic") || "General";
      if ((key && !/^[a-z0-9-]{12,64}$/i.test(key)) || (group && !pair.topics.includes(topic))) return bad();
      if (key && messages.some((m) => m.by === id && m.key === key)) return ok();
      if (target && !messages.some((m) => m.id === target && !m.due)) return bad();
      if (!get("forward") && !get("upload") && !get("fit") && !valid(text)) return bad();
      if (!limit(id, "burst", 6, 10000) || !limit(id, "minute", 25, 60000)) return slow();
      const at = Math.max(time, (messages.at(-1)?.at || 0) + 1);
      const m = { id: uid(), by: id, key, at, text, reply: target || undefined, topic: group ? topic : undefined };
      if (get("forward")) {
        const source = rooms(d).find((p) => allowed(p, id) && p.id === get("source"));
        const orig = source?.messages.find((x) => x.id === get("forward") && !x.due);
        if (!orig || orig.media || orig.poll) return deny();
        Object.assign(m, { forward: true, text: orig.text, fit: orig.fit, sticker: orig.sticker });
      } else if (get("fit")) {
        try {
          m.fit = outfit(get("fit"));
        } catch {
          return bad();
        }
        m.text = get("style") ? "Style this look" : "Shared an outfit";
      } else if (get("poll")) {
        try {
          m.poll = JSON.parse(get("poll"));
        } catch {
          return bad();
        }
        if (
          !Array.isArray(m.poll) ||
          m.poll.length < 2 ||
          m.poll.length > 6 ||
          !m.poll.every((x) => typeof x === "string" && valid(x.trim()) && x.length <= 60)
        )
          return bad();
        if(get("choices")){
          if(process.env.NODE_ENV!=="development"||process.env.LOCKER_LOCAL_TRIAL!=="1"||
             group||!allowed(pair,id)||m.poll.length!==2)return deny();
          try{
            const choices=JSON.parse(get("choices"));
            if(!Array.isArray(choices)||choices.length!==2)return bad();
            m.choices=choices.map(value=>outfit(JSON.stringify(value)));
          }catch{return bad()}
        }
        m.votes = [];
      } else if (get("sticker")) {
        if (!["🔥", "💎", "🐊", "🫶", "👀", "💯", "👟", "⭐"].includes(text)) return bad();
        m.sticker = true;
      } else if (get("upload")) {
        const bytes = Buffer.from(get("upload"), "base64"),
          magic = bytes.subarray(0, 4).toString("hex");
        const mime = magic.startsWith("ffd8ff")
          ? "image/jpeg"
          : { 47494638: "image/gif", "1a45dfa3": "audio/webm", "4f676753": "audio/ogg" }[magic] ||
            (bytes.toString("ascii", 4, 8) === "ftyp" ? "audio/mp4" : null);
        if (!mime || bytes.length > 950000 || bytes.length < 20) return bad();
        const files = rooms(d).flatMap((p) => p.messages.filter((x) => x.media));
        if (files.length >= 250 || files.filter((x) => x.by === id).length >= 40)
          return deny(400, "Media limit reached. Remove older uploads.");
        m.media = uid();
        m.mime = mime;
        m.text = mime.startsWith("audio") ? "Voice note" : "Photo";
        if (
          !limit(id, "upload", 50, 3600000) ||
          (rooms(d).reduce((n, p) => n + p.messages.length, 0) >= 12000 && messages.length < 1500)
        )
          return slow();
        security.atomic(
          path.join(mediaDir, m.media),
          security.seal({ mime, body: bytes.toString("base64") }, m.media),
        );
      } else if (get("due")) {
        m.due = Number(get("due"));
        if (
          !Number.isSafeInteger(m.due) ||
          m.due <= time ||
          m.due > time + 7 * DAY ||
          messages.filter((x) => x.by === id && x.due).length >= 10
        )
          return bad();
      }
      if (!valid(m.text)) return deny(400, "Write a message of up to 4,000 characters.");
      const all = rooms(d).reduce((n, p) => n + p.messages.length, 0);
      if (all >= 12000 && messages.length < 1500) return slow();
      typing.delete(handle + id);
      // A quick reply displays just one message. Preserve other unread messages.
      let seen=pair.seen;
      if(!group&&target&&get("quick")==="yes"){
        const unread=messages.filter(x=>!x.due&&x.by===other&&x.at>(seen[id]||0));
        if(unread.length===1&&unread[0].id===target)seen={...seen,[id]:unread[0].at};
      }
      replace({ ...pair, seen, messages: [...messages, m].slice(-1500) });
      return ok();
    }
    if (!msg || (msg.due && op !== "delete")) return deny();
    const patch = (fields) =>
      replace({ ...pair, messages: messages.map((m) => (m === msg ? { ...m, ...fields } : m)) });
    if (op === "delete" && (msg.by === id || mod))
      replace({ ...pair, messages: messages.filter((m) => m !== msg) });
    else if (
      op === "edit" &&
      msg.by === id &&
      !msg.forward &&
      !msg.poll &&
      !msg.fit &&
      !msg.media &&
      !msg.sticker &&
      valid(text)
    )
      patch({ text, edited: true });
    else if (op === "pin" && (!group || mod)) patch({ pin: !msg.pin });
    else if (op === "save") patch({ saved: toggle(msg.saved) });
    else if (op === "react") {
      const icon = get("icon"),
        old = msg.reactions || [];
      if (!["❤️", "🔥", "😂", "👍", "👎", "👀", "💎"].includes(icon)) return bad();
      const reactions = old.filter((x) => x[0] !== id);
      if (!old.some((x) => x[0] === id && x[1] === icon)) reactions.push([id, icon]);
      patch({ reactions });
    } else if (op === "vote" && msg.poll) {
      const i = Number(get("index"));
      if (!Number.isInteger(i) || !msg.poll[i]) return bad();
      patch({ votes: [...msg.votes.filter((x) => x[0] !== id), [id, i]] });
    } else if (op === "report" && msg.by !== id) {
      if (!d.reports.some((r) => r.id === msg.id)) {
        if (!limit(id, "reports", 10, 3600000) || d.reports.length >= 500) return slow();
        commit({
          ...d,
          reports: [
            { id: msg.id, at: time, by: id, from: msg.by, text: [msg.text, ...(msg.poll || [])].join(" · ") },
            ...d.reports,
          ],
        });
      }
    } else return deny();
    return ok();
  }
  function review(id, status) {
    const d = read(),
      report = d.reports.find((r) => r.id === id);
    if (!report || !["resolve", "reopen"].includes(status) || !!report.closed === (status === "resolve"))
      return false;
    commit({
      ...d,
      reports: d.reports.map((r) => (r === report ? { ...r, closed: status === "resolve" ? now() : 0 } : r)),
    });
    return true;
  }
  function reports(esc, fields = () => "") {
    const list = read()
      .reports.slice()
      .sort((a, b) => Number(!!a.closed) - Number(!!b.closed));
    return (
      `<section class="centre" id="reports28"><h3>Reported messages · ${list.filter((r) => !r.closed).length} open</h3>
   <p>Only the reported message is shown. Reports expire after 30 days. Resolving a report does not restrict a member.</p>` +
      list
        .map(
          (
            r,
          ) => `<details><summary>${r.closed ? "Resolved" : "Open"} · @${esc(accounts.get(r.from)?.name || "Deleted")} · ${new Date(r.at).toISOString().slice(0, 10)}</summary>
   <p>Reported by @${esc(accounts.get(r.by)?.name || "Deleted")}</p>
   <blockquote>${esc(r.text)}</blockquote>
   ${accounts.get(r.from)?.login ? `<a href="#profile-${r.from}">Review member →</a>` : ""}
   <form method="post" action="/security/report-status">
   <input type="hidden" name="report" value="${r.id}"><input type="hidden" name="status" value="${r.closed ? "reopen" : "resolve"}">
   ${fields("report-" + r.id)}<button>${r.closed ? "Reopen" : "Resolve"} report</button></form></details>`,
        )
        .join("") +
      "</section>"
    );
  }
  return {
    keys: () => read().keys,
    media,
    due,
    onChange: (fn) => (emit = fn),
    online: setOnline,
    checkTimers,
    review,
    run,
    notifications,
    appearance,
    portrait,
    erase,
    reports,
    tick,
    sweep: read,
  };
}
module.exports = { create };
