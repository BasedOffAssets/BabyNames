import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import pg from "pg";
// Preserve the original encrypted files byte for byte. Do not import account state.
const permitted = [
  "looks.json",
  "seen-ids.json",
  "wardrobe-history.json",
  "clothing.json",
  "scan-results.json",
  ...Array.from({ length: 7 }, (_, i) => "collection-day-" + i + ".json"),
];
export async function gather(dir) {
  const pack = [];
  for (const name of permitted) {
    let data;
    try {
      data = await readFile(join(dir, name));
    } catch (e) {
      if (e.code === "ENOENT") continue;
      throw e;
    }
    const parsed = JSON.parse(data.toString());
    if (
      name === "scan-results.json"
        ? !Array.isArray(parsed.rows)
        : !(parsed.box && parsed.iv)
    )
      throw Error("Unexpected format for " + name);
    pack.push({
      name,
      data,
      hash: createHash("sha256").update(data).digest("hex"),
    });
  }
  if (!pack.length) throw Error("No supported files");
  return pack;
}
export async function migrate(db, pack) {
  await db.query("BEGIN");
  try {
    await db.query(
      "CREATE TABLE IF NOT EXISTS locker_snapshots (name text NOT NULL, digest text NOT NULL, contents bytea NOT NULL, created_at timestamptz DEFAULT now(), PRIMARY KEY(name,digest))",
    );
    for (const { name, data, hash } of pack) {
      await db.query(
        "INSERT INTO locker_snapshots(name,digest,contents) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING",
        [name, hash, data],
      );
      const { rows } = await db.query(
        "SELECT contents FROM locker_snapshots WHERE name=$1 AND digest=$2",
        [name, hash],
      );
      if (!Buffer.from(rows[0].contents).equals(data))
        throw Error("Verification failed for " + name);
    }
    await db.query("COMMIT");
  } catch (e) {
    await db.query("ROLLBACK");
    throw e;
  }
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  if (!process.env.LEGACY_READ_ONLY_DIR)
    throw Error("Missing source directory");
  const pack = await gather(process.env.LEGACY_READ_ONLY_DIR);
  console.log(pack.map(({ name, hash }) => ({ name, hash })));
  if (process.argv.includes("--commit")) {
    if (!process.env.DATABASE_URL) throw Error("Missing database");
    const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await db.connect();
    try {
      await migrate(db, pack);
    } finally {
      await db.end();
    }
  }
}
