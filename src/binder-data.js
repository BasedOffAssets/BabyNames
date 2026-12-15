"use strict";
const list = (a, max) =>
  Array.isArray(a) &&
  a.length <= max &&
  new Set(a).size === a.length &&
  a.every((n) => Number.isInteger(n) && n >= 0 && n < max);
function clean(payload) {
  const { packs, room: r } = payload || {};
  if (
    !list(packs, 76) ||
    !r ||
    !list(r.order, 760) ||
    r.order.length !== 760 ||
    !list(r.viewed, 760) ||
    !list(r.stars, 760)
  )
    throw Error();
  const room = {
    order: r.order,
    stars: r.stars,
    viewed: r.viewed,
    cases: {},
    dates: {},
  };
  for (const k of ["cover", "mat", "sleeve"])
    if ([0, 1, 2, 3].includes(r[k])) room[k] = r[k];
  if ([4, 6, 9].includes(r.slots)) room.slots = r.slots;
  for (const [n, v] of Object.entries(r.cases || {})) {
    if (
      !/^(0|[1-9]\d{0,2})$/.test(n) ||
      n >= 760 ||
      !packs.includes(Math.floor(n / 10)) ||
      !Number.isInteger(v.frame) ||
      v.frame < 0 ||
      v.frame > 10 ||
      typeof v.title !== "string" ||
      typeof v.sign !== "string" ||
      !/^LKR-[A-F0-9]{16}$/.test(v.code)
    )
      throw Error();
    const marks =
      Array.isArray(v.marks) &&
      v.marks.length === 4 &&
      v.marks.every((m) => Number.isInteger(m) && m >= 1 && m <= 10)
        ? { marks: v.marks }
        : {};
    room.cases[n] = {
      ...marks,
      frame: v.frame,
      ...([1, 2].includes(v.design) ? { design: v.design } : {}),
      grade:
        Number.isInteger(v.grade) && v.grade >= 1 && v.grade <= 10
          ? v.grade
          : 10,
      title: v.title.slice(0, 32),
      sign: v.sign.slice(0, 24),
      code: v.code,
    };
  }
  for (const i of packs)
    if (Number.isSafeInteger(r.dates?.[i])) room.dates[i] = r.dates[i];
  if (Number.isInteger(r.bookmark) && r.bookmark >= 0 && r.bookmark < 760)
    room.bookmark = r.bookmark;
  return { packs, room };
}
module.exports = { cleanBinder: clean };
