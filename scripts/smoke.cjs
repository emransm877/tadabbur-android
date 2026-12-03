const {appOrigin}=require('./content-api-fixtures.cjs');
const {routeContentApis}=require('./content-api-fixtures.cjs');
const { chromium } = require('playwright-core');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
  });
  const errors = [], missing = [], checks = [];
  const context = await browser.newContext({ viewport: { width: 393, height: 852 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.url().startsWith(appOrigin+'/') && r.status() >= 400) missing.push(r.url()); });
  const screenshots = path.resolve('docs/screenshots');
  fs.mkdirSync(screenshots, { recursive: true });
  const screenshot = async name => {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(screenshots, name + '-phone.png') });
  };
  try {
    await routeContentApis(page);
  await page.goto(appOrigin+'/', { waitUntil: 'networkidle' });
    await page.waitForFunction(() => !document.querySelector('#intro'));
    assert.equal(await page.title(), 'Tadabbur');
    await screenshot('home');
    checks.push('Home loads at 393 x 852');
    for (const section of ['cover', 'prayer', 'hadith', 'duas', 'tasbih', 'names', 'calendar', 'qibla']) {
      // The dock overflow changes with available width; use the actual visible menu.
      let button = page.locator('#dock [data-go="' + section + '"]');
      if (!(await button.isVisible())) {
        await page.locator('#dockMore').click();
        button = page.locator('[role="menuitem"][data-go="' + section + '"]');
      }
      await button.click();
      await page.waitForTimeout(600);
      assert.ok(await page.locator('#stage').innerText());
      checks.push(section + ' opens');
      await screenshot(section);
      if (section === 'cover') {
        await page.locator('#startBtn').click();
        await page.locator('[data-k="1:1"]:visible').first().waitFor();
        await screenshot('mushaf');
        await page.locator('#nextBtn').click();
        await page.locator('[data-k="2:1"]:visible').first().waitFor();
        checks.push('Mushaf opens and turns to Al-Baqarah');
      }
    }
    await page.locator('#searchBtn').click();
    await page.waitForTimeout(250);
    assert.equal(await page.locator('#sov').isVisible(), true);
    await page.locator('#sin').fill('2:255');
    await page.waitForTimeout(1500);
    assert.ok((await page.locator('#sov').innerText()).includes('255'));
    checks.push('Search opens');
    await page.keyboard.press('Escape');
    for (const width of [360, 393, 768, 1280]) {
      await page.setViewportSize({ width, height: 852 });
      const sizes = await page.evaluate(() => ({ width: innerWidth, content: document.documentElement.scrollWidth }));
      assert.ok(sizes.content <= sizes.width + 1, 'Horizontal overflow at ' + width + ': ' + JSON.stringify(sizes));
      checks.push('No page overflow at width ' + width);
    }
    assert.deepEqual(errors, []);
    assert.deepEqual(missing, []);
    console.log(JSON.stringify({ checks, errors, missing }, null, 2));
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
