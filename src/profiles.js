"use strict";
const { AsyncLocalStorage } = require("node:async_hooks");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const sec = require("./security");

const scope = new AsyncLocalStorage();
const root = process.env.DATA_DIR || "/data";
const id = () => scope.getStore()?.key || "main";
const independent = () => !!scope.getStore()?.independent;
function directory() {
  const key = id();
  if (key === "main") return root;
  if (!/^[a-f0-9]{32}$/.test(key)) throw Error("Invalid profile");
  return path.join(root, "profiles", key);
}
const run = (key, fn, independent = false) => scope.run({key:key || "main", independent}, fn);
const file = path.join(root, "accounts.json");
const purpose = "locker-accounts-v1";

// The original connection keeps its existing storage and configuration.
function registry(state, persist) {
  let extra = [];
  try {
    extra = sec.unseal(JSON.parse(fs.readFileSync(file, "utf8")), purpose);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  function commit(next) {
    sec.atomic(file, sec.seal(next, purpose));
    extra = next;
  }
  const all = () => [{id:"main", name:"Main", token:state.token}, ...extra];
  const get = (key = id()) => all().find(row => row.id === key);
  function update(key, token) {
    if (!get(key)) throw Error("Unknown account");
    if (key === "main") {
      const previous = state.token;
      state.token = token;
      try {
        if (!persist()) throw Error("Storage unavailable");
      } catch (error) {
        state.token = previous;
        throw error;
      }
    } else {
      commit(extra.map(row => row.id === key ? {...row, token} : row));
    }
  }
  function add(name, token, login) {
    const key = crypto.randomBytes(16).toString("hex");
    commit([...extra, {id:key, name, token, login}]);
    return key;
  }
  function setLogin(key,login) {
    if(!get(key)?.login)throw Error("Unknown independent account");
    commit(extra.map(row=>row.id===key?{...row,login}:row));
  }
  function remove(key) {
    if(!get(key)?.login || key!==id() || !independent())throw Error("Wrong profile");
    const folder=directory();
    commit(extra.filter(row=>row.id!==key));
    fs.rmSync(folder,{recursive:true,force:true});
  }
  return {all, get, add, update, setLogin, remove};
}
module.exports = {run, id, directory, registry, independent};
