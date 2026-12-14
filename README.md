# Locker

A private single-user wardrobe, outfit studio and collection manager. Both / and /studio open the same application. Settings contains sync status, history, backup export, account connection and scanner controls.

## Run and verify

Use Node.js 22 or later. Run `npm ci`, `npm test`, then `npm start`. Run `npm run build` before starting a production deployment. Serve behind HTTPS with the original Host header. The GET /healthz endpoint reports studio asset readiness only.

Set SITE_PASSWORD and a stable LOCKER_STORAGE_KEY in your host’s secret settings. Mount a persistent volume at DATA_DIR (default /data). Keep the existing key across upgrades. Never commit credentials, browser data or volume contents.

## Data and recovery

Use a single writer on the volume. The web service schedules monitoring and daily rotating checkpoints. Checkpoints include studio-collection.json and are read back after writing. They share the production volume and do not replace an independent backup. Keep private volume backups separately.

Favourites, folders and cards sync per avatar style. Reload to fetch remote edits. Concurrent edits use a revision check and three-way merge. Cached pending changes retry on reconnect. Check Settings before clearing site data. A device draft is available from History after reload. Export JSON before switching domains. Imported fits can be tried on and saved individually.

Production uses main at the repository root. The independent locker-v2-preview branch builds /v2 and uses a different renderer. Test preview rendering there and run the main build separately. When rolling back, redeploy the prior successful version without replacing the volume or changing its key.
