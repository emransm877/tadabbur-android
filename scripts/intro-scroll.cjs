const {appOrigin}=require('./content-api-fixtures.cjs');
const {routeContentApis}=require('./content-api-fixtures.cjs');
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, reducedMotion: 'no-preference' });
    await context.addInitScript(() => localStorage.setItem('tdb.pron', '"off"'));
    const page = await context.newPage();
    await routeContentApis(page);
    await context.route('https://api.alquran.cloud/**', route => route.fulfill({status:503,json:{message:'Pronunciation disabled in intro layout test'}}));
  await page.goto(appOrigin+'/', { waitUntil: 'domcontentloaded' });
    await page.locator('#intro').waitFor({ state: 'visible' });
    const scrollbars = await page.evaluate(() => [...document.querySelectorAll('html,body,.rail,.bp-body,.peek,.db')].map(el => ({ element: el.id || el.tagName, width: getComputedStyle(el).scrollbarWidth })));
    assert.ok(scrollbars.length >= 4);
    assert.ok(scrollbars.every(x => x.width === 'none'), 'Scrollbar chrome is hidden throughout the app: ' + JSON.stringify(scrollbars));
    await page.mouse.move(190, 500);
    await page.mouse.wheel(0, 500);
    await page.waitForTimeout(150);
    assert.equal(await page.evaluate(() => scrollY), 0, 'Wheel scrolls the page behind the intro');
    const cdp = await context.newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 190, y: 650 }] });
    for (const y of [550, 450, 350, 250]) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 190, y }] });
      await page.waitForTimeout(30);
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(150);
    assert.equal(await page.evaluate(() => scrollY), 0, 'Swipe scrolls the page behind the intro');
    await page.waitForFunction(() => !document.querySelector('#intro'));
    await page.mouse.wheel(0, 500);
    await page.waitForTimeout(200);
    assert.ok(await page.evaluate(() => scrollY > 0), 'Normal scrolling resumes after the intro');
    const beforeSwipe = await page.evaluate(() => scrollY);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 190, y: 650 }] });
    for (const y of [550, 450, 350, 250]) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 190, y }] });
      await page.waitForTimeout(30);
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(150);
    assert.ok(await page.evaluate(top => scrollY > top, beforeSwipe), 'Swipe scrolling resumes after the intro');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(250);
    assert.equal(await page.locator('#intro').count(), 1, 'Repeat launch restores the full intro');
    const repeatedPosition = await page.evaluate(() => scrollY);
    await page.mouse.wheel(0, 400);
    await page.waitForTimeout(150);
    assert.equal(await page.evaluate(() => scrollY), repeatedPosition, 'Repeat intro keeps the restored page position locked');
    await page.waitForFunction(() => !document.querySelector('#intro'));
    await page.mouse.wheel(0, 400);
    await page.waitForTimeout(200);
    assert.ok(await page.evaluate(() => scrollY > 0), 'Normal scrolling resumes after the repeated intro');
    console.log('PASS: full intro repeats on launch, blocks wheel and touch scrolling, and restores scrolling after completion.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
