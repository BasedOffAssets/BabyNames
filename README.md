# Locker

Private wardrobe, studio, collection and clothing discovery. Both / and /studio open the same application. Use Settings for security, the account connection and scanner.

Use Node.js 22 or later. Install with `npm ci`, run `npm test`, then `npm start`. For deployment use `npm run build` before starting. Serve behind HTTPS with the original Host header.

Set SITE_PASSWORD and a stable LOCKER_STORAGE_KEY in your host's secret settings. Use a persistent volume at DATA_DIR (default /data). Keep the existing storage key when upgrading. Never commit credentials or volume contents. Keep backups private.
