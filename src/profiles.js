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
  let extra = [], invites = [], mainName="1", former=[];
  const {status,hash}=require("./invitations");
  try {
    const saved = sec.unseal(JSON.parse(fs.readFileSync(file, "utf8")), purpose);
    // Existing lockers used an array before invitation tracking.
    if(Array.isArray(saved))extra=saved;
    else ({accounts:extra,invites,mainName="1",former=[]}=saved);
    if(!Array.isArray(extra)||!Array.isArray(invites))throw Error("Invalid registry");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  function commit(next, rows=invites, handle=mainName, history=former) {
    sec.atomic(file, sec.seal({accounts:next,invites:rows,mainName:handle,former:history}, purpose));
    mainName=handle;
    former=history;
    extra = next;
    invites = rows;
  }
  const all = () => [{id:"main", name:mainName, token:state.token}, ...extra];
  const get = (key = id()) => all().find(row => row.id === key);
  function taken(name,key) {
    const hash=sec.digest(name).toString("hex");
    return all().some(row=>row.id!==key && row.name.toLowerCase()===name) ||
      former.some(entry=>entry.id!==key && entry.hash===hash);
  }
  function rename(key,raw) {
    const row=get(key), name=require("./handles").parse(raw,key==="main");
    if(!row || (key!=="main"&&!row.login) || !name || name===row.name || taken(name,key))return false;
    const old=sec.digest(row.name.toLowerCase()).toString("hex");
    const history=former.some(e=>e.hash===old)?former:[...former,{id:key,hash:old}];
    commit(extra.map(r=>r.id===key?{...r,name}:r),invites,key==="main"?name:mainName,history);
    return true;
  }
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
  function available(id) {
    return invites.find(r=>r.id===id && status(r)==="Active");
  }
  function lookup(code) {
    const digest=hash(code);
    return invites.find(r=>r.hash===digest && status(r)==="Active");
  }
  function issue(rows) {
    commit(extra,[...rows,...invites]);
  }
  function revoke(id) {
    if(id!==undefined && !available(id))return false;
    const now=Date.now();
    commit(extra,invites.map(r=>(id===undefined || r.id===id) && status(r,now)==="Active"?{...r,revoked:now}:r));
    return true;
  }
  function add(name, token, login, invitation) {
    const key = crypto.randomBytes(16).toString("hex");
    let rows=invites;
    if(login) {
      // Check and redeem in the same synchronous registry write as the new login.
      const invite=available(invitation);
      if(!invite)return null;
      rows=invites.map(row=>row===invite?{...row,uses:[...row.uses,{account:key,at:Date.now()}]}:row);
    }
    commit([...extra, {id:key, name, token, login}],rows);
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
  return {all, get, rename, taken, add, update, setLogin, remove, invitations:()=>invites, available, lookup, issue, revoke};
}
module.exports = {run, id, directory, registry, independent};
