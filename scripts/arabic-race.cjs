const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const path = require('node:path');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  try {
    const page = await browser.newPage();
    await page.setContent('<div id="drB"><p lang="ar">الحمد لله</p><p lang="ar">سبحان الله</p></div>');
    await page.evaluate(() => {
      window.__acks = []; window.__spoken = [];
      window.Capacitor = { Plugins: { ArabicSpeech: {
        stop: () => new Promise(resolve => window.__acks.push(resolve)),
        addListener: async () => ({}),
        speak: async ({ text }) => { window.__spoken.push(text); return { generation: 1 }; }
      } } };
    });
    await page.addScriptTag({ path: path.resolve('www/lib/arabic-reader.js') });
    const play = page.getByRole('button', { name: 'Listen to Arabic' });
    await play.nth(0).click(); await play.nth(1).click();
    await page.evaluate(() => window.__acks[1]());
    await page.waitForFunction(() => window.__spoken.length === 1);
    await page.evaluate(() => window.__acks[0]());
    await page.waitForTimeout(100);
    assert.deepEqual(await page.evaluate(() => window.__spoken), ['سبحان الله']);
    await play.nth(0).click();
    await page.locator('.arabic-tools').nth(0).evaluate(el => el.remove());
    await page.evaluate(() => window.__acks[2]());
    await page.waitForTimeout(100);
    assert.deepEqual(await page.evaluate(() => window.__spoken), ['سبحان الله'], 'Detached controls cannot start a pending reading');
    console.log('PASS: the newest Arabic reading wins when native acknowledgements arrive out of order.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
