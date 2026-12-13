// Presses Save in the real bitmoji.com outfit editor, which is what makes a change "live".
const { chromium } = require('playwright');

const EDITOR_URL = process.env.EDITOR_URL || 'https://www.bitmoji.com/avatar/outfit/';

async function findSave(page, timeoutMs) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    for (const frame of page.frames()) {
      const el = frame.getByText(/^\s*save\s*$/i).first();
      if (await el.count().catch(() => 0)) return el;
    }
    await page.waitForTimeout(500);
  }
  return null;
}

async function publish(token) {
  const browser = await chromium.launch({
    args: ['--no-sandbox'],
    executablePath: process.env.CHROMIUM_PATH || undefined,
  });
  try {
    const context = await browser.newContext({ locale: 'en-GB', viewport: { width: 1280, height: 900 } });
    await context.addCookies([{ name: 'bitmoji_bsauth_token', value: token, domain: '.bitmoji.com', path: '/', secure: true, sameSite: 'None' }]);
    const page = await context.newPage();
    await page.goto(EDITOR_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });

    const save = await findSave(page, 40000);
    if (!save) {
      const e = new Error(`could not find the Save button (page: ${new URL(page.url()).pathname})`);
      e.auth = /login|accounts/.test(page.url());
      throw e;
    }
    await page.waitForTimeout(2000); // let the editor finish loading your avatar
    const saved = page.waitForResponse(
      r => r.url().includes('/avatar-builder-v3/avatar') && r.request().method() === 'POST',
      { timeout: 20000 },
    );
    await save.click();
    const res = await saved;
    if (!res.ok()) throw new Error(`the editor's Save returned ${res.status()}`);
  } finally {
    await browser.close();
  }
}

module.exports = { publish };
