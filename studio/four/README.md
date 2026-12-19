# Locker 4.0 Studio preview

On the preview branch, open Home and choose **Try Locker 4.0** or visit `/studio#four` while signed in. The studio uses the active profile’s catalogue, supported colour choices, saved looks and initial clothing locks. **Use draft** returns the edited outfit to Wardrobe. Applying it to the connected avatar still requires the existing review flow.

New preview looks, lighting and favourites stay in the current browser, keyed by profile and avatar style. Browser storage is local to the device and can be cleared. Export individual outfits as JSON for reference. This preview does not synchronise new looks across devices.

## Offline sample

Run `node studio/four/export.cjs Locker-4-Preview.html` from the repository root after installing the project dependencies. Open the resulting file in a browser. The sample uses original SVG artwork, 60 catalogue choices and no network connection. It saves locally when the browser allows it. Its IDs are for the sample only.

## Verification

Run `npm test`. With Playwright available and CHROME pointing to Chromium, run `node scripts/browser.cjs four` for the integrated fixture and `node studio/four/sample-check.cjs Locker-4-Preview.html` for the offline sample. The browser fixtures simulate remote images and account data.
