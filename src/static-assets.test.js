const test = require("node:test"),
  assert = require("node:assert/strict"),
  zlib = require("node:zlib");
const { prepare, respond } = require("./static-assets");
test("Static assets negotiate compression and revalidate after changes", () => {
  const original = Buffer.from("body{}".repeat(1000));
  const asset = prepare(original, "text/css");
  const request = (headers) =>
    respond({ headers }, null, asset, (_, status, body, extra) => ({
      status,
      body,
      extra,
    }));
  assert.deepEqual(request({}).body, original);
  assert.deepEqual(
    zlib.brotliDecompressSync(request({ "accept-encoding": "br, gzip" }).body),
    original,
  );
  assert.deepEqual(
    zlib.gunzipSync(request({ "accept-encoding": "br;q=0, gzip" }).body),
    original,
  );
  assert.equal(request({ "if-none-match": asset.etag }).status, 304);
  assert.equal(request({ "if-none-match": "old" }).status, 200);
});
