import sharp from "sharp";
import { canon, clean } from "../../model";
import base from "../../base.json";
import { createHash } from "node:crypto";
import { createClient } from "redis";
const cache = new Map<string, Uint8Array>(),
  flights = new Map<string, Promise<Uint8Array>>();
const redis = process.env.REDIS_URL
  ? createClient({
      url: process.env.REDIS_URL,
      socket: { connectTimeout: 1500, reconnectStrategy: false },
    })
  : null;
if (redis) {
  redis.on("error", () => {});
  void redis.connect().catch(() => {});
}
let allowance = 100,
  reset = 0;
async function render(key: string, query: string) {
  if (redis?.isReady)
    try {
      const data = await redis.get(key);
      if (data) return Buffer.from(data, "base64");
    } catch {}
  const res = await fetch(
    "https://preview.bitmoji.com/avatar-builder-v3/preview/body?" + query,
    {
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(14000),
    },
  );
  if (!res.ok || !res.headers.get("content-type")?.startsWith("image/png"))
    throw Error();
  const bytes = Buffer.from(await res.arrayBuffer());
  if (bytes.length > 4000000) throw Error();
  const out = await sharp(bytes, { limitInputPixels: 3000000 })
    .resize(660)
    .webp({ quality: 90 })
    .toBuffer();
  if (redis?.isReady)
    void redis.set(key, out.toString("base64"), { EX: 86400 }).catch(() => {});
  return out;
}
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams,
    r = Number(q.get("r") || 0);
  if (
    !Number.isInteger(r) ||
    r < 0 ||
    r > 7 ||
    q.size > 100 ||
    req.url.length > 3600
  )
    return new Response(null, { status: 400 });
  q.delete("r");
  q.delete("retry");
  try {
    const f = clean(Object.fromEntries([...q].map(([k, v]) => [k, Number(v)])));
    if (q.size !== Object.keys(f).length)
      return new Response(null, { status: 400 });
    const full: Record<string, number> = { ...base, ...f };
    if (full.outfit >= 0) {
      for (const k in full)
        if (/^(top|bottom|outerwear|footwear|sock)(_|$)/.test(k))
          delete full[k];
      full.clothing_type = 3;
    } else {
      delete full.outfit;
      full.clothing_type = 1;
    }
    for (const k of ["outerwear", "sock"]) if (full[k] === -1) delete full[k];
    const query = "scale=1&gender=1&style=5&rotation=" + r + "&" + canon(full);
    const key =
      "locker:media:" + createHash("sha256").update(query).digest("hex");
    let hit = cache.get(key);
    if (!hit) {
      if (Date.now() > reset) {
        reset = Date.now() + 60000;
        allowance = 100;
      }
      if (!flights.has(key)) {
        if (flights.size >= 16 || allowance-- <= 0)
          return new Response(null, { status: 429 });
        flights.set(
          key,
          render(key, query).finally(() => flights.delete(key)),
        );
      }
      hit = await flights.get(key)!;
      if (cache.size >= 240) cache.delete(cache.keys().next().value!);
      cache.set(key, hit);
    }
    return new Response(new Uint8Array(hit), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control":
          "private, max-age=86400, stale-while-revalidate=604800",
      },
    });
  } catch {
    return new Response(null, { status: 422 });
  }
}
