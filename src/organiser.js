"use strict";
const crypto = require("node:crypto");
const styleKey = /^\d{1,3}-\d{1,3}$/;
function project(l, filter) {
  return {
    id: l.id,
    name: l.name,
    v: filter(l.option_ids),
    color: l.color || "#ffea22",
    schema: 2,
    created: l.created || 0,
    folder: l.folder || "",
    folders: [...new Set([l.folder,...(l.folders||[])].filter(Boolean))],
    note: l.note || "",
    tags: l.tags || "",
    star: !!l.star,
    cover: !!l.cover,
    bin: l.bin || 0,
    rev: l.rev || 0,
    versions: (l.versions || []).map((x) => ({ id:x.id||l.id+"-"+x.at, parent:l.id, at: x.at, v: filter(x.v) })),
  };
}
function update(store, studio, form, reply) {
  const all = store.looks(),
    get = (k) => form.get(k) || "",
    style = get("style");
  const fail = (error = "Invalid change.", status = 400) => reply(status, { error });
  if (!styleKey.test(style)) return fail();
  const l = all.find((x) => x.key === style && x.id === get("id"));
  if (!l || String(l.rev || 0) !== get("rev")) return fail("This look changed. Reload Looks.", 409);
  const op = get("op");
  const change = (row, patch) => Object.assign(row, patch, { rev: (row.rev || 0) + 1 });
  if(op==="folders"){
    let folders;
    try{folders=JSON.parse(get("folders"))}catch{return fail()}
    if(!Array.isArray(folders)||folders.length>24||folders.some(x=>typeof x!=="string"||!x.trim()||x.length>64||/[\p{C}]/u.test(x)))return fail();
    const [folder,...others]=new Set(folders.map(x=>x.trim()));
    change(l,{folder:folder||"",folders:others});
  } else if (op === "organise") {
    const [name, folder, note, tags, color] = ["name", "folder", "note", "tags", "color"].map((k) =>
      get(k).trim(),
    );
    if (
      !name ||
      name.length > 40 ||
      folder.length > 64 ||
      note.length > 400 ||
      tags.length > 100 ||
      !/^#[a-f0-9]{6}$/i.test(color) ||
      (folder && folder.split("/").some((x) => !x.trim())) ||
      /[\p{Cf}\u0000]/u.test(name + folder + tags + note)
    )
      return fail();
    const cover = get("cover") === "yes";
    if (cover)
      for (const row of all)
        if (row.key === style && row.folder === folder && row.cover && row !== l) change(row, { cover: false });
    change(l, { name, folder, note, tags, color, cover, star: get("star") === "yes" });
  } else if (op === "move") {
    const to = all.find((x) => x.key === style && x.id === get("to") && !x.bin);
    if (!to || to === l || l.bin) return fail();
    const i = all.indexOf(to);
    all.splice(all.indexOf(l), 1);
    all.splice(i, 0, l);
    change(l, {});
  } else if (op === "duplicate") {
    if (all.length >= store.MAX_LOOKS) return fail("Make space by permanently deleting a look in Bin.", 409);
    all.unshift({
      ...l,
      id: crypto.randomBytes(8).toString("hex"),
      name: l.name.slice(0, 32) + " · Copy",
      cover: false,
      star: false,
      rev: 0,
      versions: [],
      bin: 0,
    });
  } else if (op === "bin" || op === "restore") change(l, { bin: op === "bin" ? Date.now() : 0 });
  else if (op === "version") {
    let values;
    if (get("index") === "draft") {
      try {
        values = studio.changes(form);
      } catch {
        return fail();
      }
    } else if (/^\d{1,2}$/.test(get("index"))) values = l.versions?.[Number(get("index"))]?.v;
    if (!values || !Object.keys(values).length) return fail();
    if((l.versions||[]).length>=100)return fail("Save as a new collection to keep all editions.",409);
    change(l, {
      option_ids: values, created:Date.now(),
      versions: [{ id:crypto.randomBytes(8).toString("hex"), at:l.created||Date.now(), v:l.option_ids }, ...(l.versions || [])],
    });
  } else if (op === "purge" && l.bin) all.splice(all.indexOf(l), 1);
  else return fail();
  if (!store.saveLooks(all)) return fail("Storage unavailable.", 503);
  return reply(200, { looks: all.filter((x) => x.key === style).map((x) => project(x, studio.filter)) });
}
module.exports = { project, update };

// Validate the entire incoming batch before replacing the sealed file once.
// Existing rows (including Bin and other styles) are never overwritten.
function restore(store,studio,style,rows,reply){
  const fail=()=>reply(400,{error:"Invalid or incompatible collection."});
  if(!styleKey.test(style)||!Array.isArray(rows)||rows.length>store.MAX_LOOKS)return fail();
  const original=store.looks();
  const existing=original.filter(l=>l.key===style&&!l.bin);
  const names=new Set(existing.map(l=>l.name));
  const signature=v=>JSON.stringify(Object.entries(studio.filter(v)).sort(([a],[b])=>a.localeCompare(b)));
  const seen=new Set(existing.map(l=>signature(l.option_ids)));
  const id=()=>crypto.randomBytes(8).toString("hex");
  const date=n=>Number.isSafeInteger(n)&&n>0&&n<=Date.now()?n:0;
  function check(v){
    if(!v||typeof v!=="object"||Array.isArray(v)||!Object.keys(v).length||Object.keys(v).length>220||
       Object.keys(studio.filter(v)).length!==Object.keys(v).length)throw Error();
    return studio.filter(v);
  }
  const copies=[];
  try{
    for(const row of rows){
      const {name,v,versions=[],folders=[]}=row;
      if(typeof name!=="string"||!name.trim()||name.length>40||/\p{C}/u.test(name)||
        !Array.isArray(versions)||versions.length>100||!Array.isArray(folders)||folders.length>24||
        folders.some(f=>typeof f!=="string"||!f.trim()||f.length>64||/\p{C}/u.test(f)))return fail();
      const options=check(v);
      const history=versions.map(x=>({id:id(),at:date(x.at),v:check(x.v)}));
      const sig=signature(options);
      if(seen.has(sig))continue;
      let label=name.trim(),i=1;
      while(names.has(label))label=name.slice(0,30)+" · "+(++i);
      names.add(label);seen.add(sig);
      copies.push({id:id(),key:style,name:label,option_ids:options,created:date(row.created),
        color:/^#[a-f0-9]{6}$/i.test(row.color)?row.color:"#fffc00",star:row.star===true,
        folder:folders[0]||"",folders:folders.slice(1),versions:history});
    }
  }catch{return fail()}
  if(copies.length+original.length>store.MAX_LOOKS)return reply(409,{error:"Not enough space. Nothing imported."});
  if(copies.length&&!store.saveLooks([...copies,...original]))return reply(503,{error:"Storage unavailable. Nothing imported."});
  return reply(200,{looks:[...copies,...existing].map(l=>project(l,studio.filter)),added:copies.length});
}
module.exports.restore=restore;
