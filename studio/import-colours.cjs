// Regenerate from a saved copy of https://api.bitmoji.com/avatar-builder-v3/assets.
// Keep only explicit garment -> swatch-set links. No cross-item inference.
const fs = require("node:fs"),
  assert = require("node:assert/strict");
const source = "https://api.bitmoji.com/avatar-builder-v3/assets";
function extract(data) {
  const m = data.mix_and_match_items,
    groups = {},
    items = {};
  for (const [gender, name] of [
    [1, "male"],
    [2, "female"],
  ]) {
    const list = (items[gender] = {});
    for (const { name: k, garments } of m[name].categories) {
      if (!["top", "bottom", "outerwear", "footwear", "sock"].includes(k))
        continue;
      for (const {
        id,
        color_group_ids: ids,
        default_color_info: d,
      } of garments) {
        assert(Number.isSafeInteger(id) && id > 0 && ids.includes(d.group_id));
        for (const n of ids) {
          assert(Number.isSafeInteger(n));
          const sets = m.metadata.color_group_swatch_sets[n];
          assert(sets?.length > 0);
          const size = k === "sock" ? 4 : 10;
          groups[n] = sets.map((set) => {
            assert.equal(Object.keys(set).length, size);
            return Array.from({ length: size }, (_, i) => {
              const value = set[k + "_tone" + (i + 1)];
              assert(
                Number.isInteger(value) && value >= 0 && value <= 0xffffff,
              );
              return value;
            });
          });
        }
        assert(groups[d.group_id][d.swatch_set_index]);
        list[k + ":" + id] = {
          groups: ids,
          default: [d.group_id, d.swatch_set_index],
        };
      }
    }
    assert(Object.keys(list).length);
  }
  return { source, groups, items };
}
if (require.main === module)
  fs.writeFileSync(
    __dirname + "/colours.json",
    JSON.stringify(
      extract(JSON.parse(fs.readFileSync(process.argv[2], "utf8"))),
    ) + "\n",
  );
module.exports = extract;
