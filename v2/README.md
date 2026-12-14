# Locker studio preview

This branch deploys the v2 directory alone. The original site stays on main. The preview is a public sample studio. Never mount the production volume or copy production authentication variables to this service.

## Local checks

Run npm ci, npm test, npm run build and npm start with Node 22.14 or newer. The build decodes six sample avatar images into public assets. The samples use the same Style 5 cosmetic coordinates as app/looks.json. Historical outfit references come from the existing Locker studio catalogue. Preview availability and account eligibility can differ.

## Data boundary

The preview keeps fits, cards, favourites and drafts in browser storage on its own origin. Settings can merge compatible JSON exports. Export before clearing site data. Wardrobe selections use a same-origin renderer which forwards cosmetic fields to the fixed Bitmoji preview service. Do not send account secrets. The renderer uses an bounded in-process cache with optional Redis via REDIS_URL. The live discovery link opens the original authenticated service.

## Migration rehearsal

On a private runner with an offline copy of the old data directory, set LEGACY_READ_ONLY_DIR and run node scripts/migrate.mjs for a manifest. This only reads allowlisted collection files. On a private staging database with DATABASE_URL set, node scripts/migrate.mjs --commit inserts content-addressed snapshots transactionally and compares the stored bytes. Repeating the same import does not duplicate files. Encrypted files still require the original key in the private environment.

The preview does not serve this database. Before any cutover, implement and test the private authenticated adapter, reconcile saved look and discovery counts against a fresh backup, verify account write and readback with the owner, and test recovery. Keep the existing service and volume until that is complete. The preview service can be taken offline independently.
