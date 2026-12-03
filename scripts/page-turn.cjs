const {appOrigin}=require('./content-api-fixtures.cjs');
const {routeContentApis}=require('./content-api-fixtures.cjs');
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  try {
    for (const scenario of [{ width: 393, reducedMotion: 'no-preference' }, { width: 1280, reducedMotion: 'no-preference' }, { width: 393, reducedMotion: 'reduce' }]) {
      const context = await browser.newContext({ viewport: { width: scenario.width, height: 852 }, reducedMotion: scenario.reducedMotion });
      await context.addInitScript(() => {
        window.__paperSounds = 0;
        const NativeAudioContext = window.AudioContext;
        window.AudioContext = class extends NativeAudioContext {
          createBufferSource() {
            const source = super.createBufferSource(), start = source.start.bind(source);
            source.start = (...args) => { window.__paperSounds++; return start(...args); };
            return source;
          }
        };
      });
      const page = await context.newPage(), errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await routeContentApis(page);
  await page.goto(appOrigin+'/#cover');
      await page.waitForFunction(() => !document.querySelector('#intro'));
      await page.locator('#startBtn').click();
      await page.locator('[data-k="1:1"]:visible').first().waitFor();
      const before = await page.evaluate(() => window.__paperSounds);
      await page.locator('#nextBtn').click();
      if (scenario.reducedMotion !== 'reduce') {
        await page.locator('#spread > .leaf').waitFor();
        await page.waitForTimeout(160);
        assert.notEqual(await page.locator('#spread > .leaf').evaluate(el => getComputedStyle(el).transform), 'none');
      }
      await page.waitForFunction(() => !document.querySelector('#spread > .leaf'));
      await page.waitForFunction(text => document.querySelector('#whereP').textContent.startsWith(text), scenario.width < 860 ? 'Page 2' : 'Page 3');
      assert.equal(await page.evaluate(() => window.__paperSounds), before + 1);
      await page.locator('#prevBtn').click();
      await page.waitForFunction(() => document.querySelector('#whereP').textContent.startsWith('Page 1'));
      assert.equal(await page.evaluate(() => window.__paperSounds), before + 2);
      await page.locator('#setBtn').click();
      await page.locator('[data-set="sound"] [data-v="off"]').click();
      await page.locator('#setBtn').click();
      await page.locator('#nextBtn').click();
      await page.waitForFunction(text => document.querySelector('#whereP').textContent.startsWith(text), scenario.width < 860 ? 'Page 2' : 'Page 3');
      assert.equal(await page.evaluate(() => window.__paperSounds), before + 2, 'Sound off is respected');
      assert.equal(await page.locator('#spread > .leaf').count(), 0);
      assert.deepEqual(errors, []);
      console.log('PASS: 3D turns, next/previous page, sound and mute at width ' + scenario.width + ', motion ' + scenario.reducedMotion);
      await context.close();
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
