"use strict";
const { WebSocketServer } = require("ws");
const push = require("web-push");
const sameSite = require("./form-origin");
const worker = `
self.addEventListener('push',e=>{
 const {thread,body}=e.data.json();
 e.waitUntil(self.registration.showNotification("Locker · Connect",{body:body||"New message",tag:thread,data:thread}));
});
self.addEventListener("notificationclick",e=>{
 e.notification.close();
 e.waitUntil(clients.openWindow("/studio?connect="+encodeURIComponent(e.notification.data)+"#friends"));
});
`;
function attach(server, db, session, enabled) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 256, perMessageDeflate: false });
  const clients = new Map();
  server.on("upgrade", (req, socket, head) => {
    const a = session(req),
      id = a?.account;
    if (
      req.url !== "/studio/live" ||
      !id ||
      !sameSite(req.headers, process.env.RAILWAY_PUBLIC_DOMAIN) ||
      !enabled(id) ||
      (clients.get(id)?.size || 0) >= 8
    )
      return socket.destroy();
    wss.handleUpgrade(req, socket, head, (ws) => {
      const set = clients.get(id) || new Set();
      clients.set(id, set);
      set.add(ws);
      db.online(id, true);
      ws.valid = () => session(req) === a && a.account === id && enabled(id);
      ws.alive = true;
      ws.on("error", () => ws.terminate());
      ws.on("pong", () => (ws.alive = true));
      ws.on("close", () => {
        set.delete(ws);
        if (!set.size) {
          clients.delete(id);
          db.online(id, false);
        }
      });
    });
  });
  db.onChange((id, type, thread, body, sub) => {
    if (!enabled(id)) return;
    for (const ws of clients.get(id) || []) {
      if (!ws.valid() || ws.bufferedAmount > 8192) {
        ws.terminate();
        continue;
      }
      if (ws.readyState === 1) ws.send(JSON.stringify({ type, thread }));
    }
    if (sub && type === "new") {
      const keys = db.keys();
      push
        .sendNotification(sub, JSON.stringify({ thread, body }), {
          TTL: 300,
          timeout: 8000,
          vapidDetails: { subject: "https://bot-production-2d28331f.up.railway.app", ...keys },
        })
        .catch(() => {});
    }
  });
  const timer = setInterval(() => {
    try {
      db.due();
      db.checkTimers();
      for (const ws of wss.clients) {
        if (!ws.valid() || !ws.alive) ws.terminate();
        else {
          ws.alive = false;
          ws.ping();
        }
      }
    } catch {
      console.error("Connect heartbeat unavailable");
    }
  }, 15000);
  timer.unref();
  server.once("close", () => {
    clearInterval(timer);
    wss.close();
  });
}
module.exports = { attach, worker };
