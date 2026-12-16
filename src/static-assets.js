"use strict";
const crypto = require("node:crypto");
const zlib = require("node:zlib");

// Precompress only the shared bundle. Account HTML stays private and uncached.
function prepare(body, type) {
  const hash = crypto.createHash("sha256").update(body).digest("hex");
  if (type === "image/webp") return {type,body,etag:'W/"' + hash + '"'};
  return {
    type,
    body,
    etag: 'W/"' + hash + '"',
    br: zlib.brotliCompressSync(body, {
      params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 },
    }),
    gzip: zlib.gzipSync(body),
  };
}
function respond(req, res, asset, send) {
  const headers = {
    "Content-Type": asset.type,
    "Cache-Control": "private, no-cache",
    Vary: "Accept-Encoding",
    ETag: asset.etag,
  };
  if (req.headers["if-none-match"] === asset.etag)
    return send(res, 304, "", headers);
  const accepted = new Map(
    (req.headers["accept-encoding"] || "").split(",").map((part) => {
      const [name, q] = part
        .trim()
        .toLowerCase()
        .split(/\s*;\s*q=/);
      return [name, q == null ? 1 : Number(q)];
    }),
  );
  const encoding = ["br", "gzip"]
    .filter((k) => asset[k] && accepted.get(k) > 0)
    .sort((a, b) => accepted.get(b) - accepted.get(a))[0];
  if (encoding) headers["Content-Encoding"] = encoding;
  return send(res, 200, encoding ? asset[encoding] : asset.body, headers);
}
module.exports = { prepare, respond };
