"use strict";
const crypto = require("node:crypto");
const styleKey = /^\d{1,3}-\d{1,3}$/;
function project(l, filter) {
  return {
    id: l.id,
    name: l.name,
    v: filter(l.option_ids),
    color: l.color || "#ffea22",
    folder: l.folder || "",
    note: l.note || "",
    tags: l.tags || "",
    star: !!l.star,
    cover: !!l.cover,
    bin: l.bin || 0,
    rev: l.rev || 0,
    versions: (l.versions || []).map((x) => ({ at: x.at, v: filter(x.v) })),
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
  if (op === "organise") {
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
    } else if (/^\d$/.test(get("index"))) values = l.versions?.[Number(get("index"))]?.v;
    if (!values || !Object.keys(values).length) return fail();
    change(l, {
      option_ids: values,
      versions: [{ at: Date.now(), v: l.option_ids }, ...(l.versions || [])].slice(0, 6),
    });
  } else if (op === "purge" && l.bin) all.splice(all.indexOf(l), 1);
  else return fail();
  if (!store.saveLooks(all)) return fail("Storage unavailable.", 503);
  return reply(200, { looks: all.filter((x) => x.key === style).map((x) => project(x, studio.filter)) });
}
module.exports = { project, update };
