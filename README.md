# Locker

A private, multi-profile wardrobe, outfit studio and collection manager. Both / and /studio open the same application. Settings contains sync status, history, backup export, and account connection.

## Run and verify

Use Node.js 22.16 or later with built-in SQLite enabled. Run `npm ci`, `npm test`, then `npm start`. Run `npm run build` before starting a production deployment. Serve behind HTTPS with the original Host header. GET /healthz checks studio assets and reports whether the discovery database can be opened and queried.

Set SITE_PASSWORD and a stable LOCKER_STORAGE_KEY in your host’s secret settings. Mount a persistent volume at DATA_DIR (default /data). Keep the existing key across upgrades. Never commit credentials, browser data or volume contents.

## Data and recovery

Use a single writer on the volume. The web service schedules daily rotating checkpoints. Checkpoints include studio-collection.json and are read back after writing. They share the production volume and do not replace an independent backup. Keep private volume backups separately.

Favourites, folders and cards sync per avatar style. Reload to fetch remote edits. Concurrent edits use a revision check and three-way merge. Cached pending changes retry on reconnect. Check Settings before clearing site data. A device draft is available from History after reload. Export JSON before switching domains. Imported fits can be tried on and saved individually.

Production uses main at the repository root. The independent locker-v2-preview branch builds /v2 and uses a different renderer. Test preview rendering there and run the main build separately. When rolling back, redeploy the prior successful version without replacing the volume or changing its key.

## Discovery storage

Locker opens `discoveries.sqlite` under DATA_DIR with one writer. Keep the database and its WAL on the same persistent volume. The first open imports `item-finds.json`, `finds-review-v2.json` and `discovery-times.json` in a transaction. The importer uses the legacy catalogue backup if needed and leaves the original files intact. If the migration fails, repair the original files and retry. Completed migrations do not run again.

The wardrobe loads 256 discoveries per category at a time. Exact ID lookup and avatar import checks use the local index. The export includes all visible pages. The worker stores decisions and timestamps together and the review loop reads at most 64 queued rows at once while idle. Existing progress and cooldown files remain independent.

When there are changes, an idle timer takes a SQLite snapshot at most once per five minutes to `discoveries.sqlite.bak`. This copy is on the same volume. For recovery, stop the writer, preserve the database and sidecars separately, verify the snapshot with SQLite integrity_check, then copy the snapshot to a clean database path without stale WAL or SHM files before restarting. A rollback to a JSON-only version sees the pre-migration files only. Preserve the SQLite database and reconcile any subsequent legacy edits before upgrading again.

Run `node scripts/catalogue-bench.cjs` and `node scripts/bench.cjs` for local synthetic benchmarks. The browser check is `node scripts/browser.cjs catalogue` with Playwright and Chromium available.

## Active code and verification

The browser entry point is `studio/main.tsx`. It loads `studio/three.tsx` and the current studio components. `studio/build.cjs` combines the stylesheets, embeds the fonts and compiles the portrait renderer used by account pages. The server starts at `src/index.js`. Keep the studio assets and server on the same revision.

Run `npm test` for the complete Node suite. With Playwright available and CHROME set to a Chromium executable, run `node scripts/browser.cjs catalogue` and `node scripts/browser.cjs precision` for offline catalogue fixtures, search, filters, scrolling and backup checks. Each run starts a temporary server with simulated avatar data. The legacy interface and tests for removed routes are available in Git history before the cleanup.
