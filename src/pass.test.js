const test = require("node:test");
const assert = require("node:assert/strict");
const { destination } = require("./pass");
test("Login destination matches a studio tab, defaulting to Home", () => {
  for (const tab of ["Studio", "Wardrobe", "Collection", "Vault"])
    assert.equal(destination(tab), "/studio#" + tab.toLowerCase());
  for (const other of ["Home", "", null, "Other"])
    assert.equal(destination(other), "/studio");
});
