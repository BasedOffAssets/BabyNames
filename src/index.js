"use strict";
const store = require("./store");
const { startWeb } = require("./web");
if (!process.env.SITE_PASSWORD) throw Error("SITE_PASSWORD is required");
if (!require("./private-studio").available)
  throw Error("Run npm run build before starting Locker");
const state = {
  token: store.load().token || process.env.BITMOJI_TOKEN || null,
};
store.history();
if (state.token) store.logToken(state.token, "added");
startWeb({
  password: process.env.SITE_PASSWORD,
  port: process.env.PORT || 3000,
  state,
  persist: () => store.save({ token: state.token }),
  store,
});
