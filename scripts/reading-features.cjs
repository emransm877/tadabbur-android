const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { synopsis } = require('../www/lib/occasions.js');
const { transliterate } = require('../www/lib/arabic-reader.js');
const data = JSON.parse(fs.readFileSync('www/data/asbab.json', 'utf8'));
const normalize = text => text.replace(/\s+/g, ' ').trim();
for (const item of data.items) {
  const passages = synopsis(item.t);
  assert.ok(passages.length);
  assert.ok(passages.every(p => normalize(item.t).includes(p)), 'Synopsis preserves exact source passages');
}
assert.equal(transliterate('إِنَّ'), 'ʾinna');
assert.equal(transliterate('بِسْمِ اللَّهِ'), 'bismi allāhi');
assert.equal(transliterate('رَبِّ'), 'rabbi');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
    await context.addInitScript(() => {
      window.__spoken = []; window.__stops = 0;
      window.Capacitor = { isNativePlatform: () => true, Plugins: { ArabicSpeech: {
        stop: async () => { window.__stops++; },
        speak: async ({ text }) => { window.__spoken.push(text); return { generation: window.__spoken.length }; },
        addListener: async () => ({ remove: async () => {} })
      } } };
      window.__audio = [];
      window.Audio = function () {
        const audio = document.createElement('audio'); let src = '', paused = true;
        Object.defineProperty(audio, 'src', { get: () => src, set: value => { src = value; } });
        Object.defineProperty(audio, 'paused', { get: () => paused });
        audio.play = async () => { paused = false; audio.dispatchEvent(new Event('play')); };
        audio.pause = () => { paused = true; audio.dispatchEvent(new Event('pause')); };
        const remove = audio.removeAttribute.bind(audio);
        audio.removeAttribute = name => { if (name === 'src') src = ''; remove(name); };
        window.__audio.push(audio); return audio;
      };
    });
    const page = await context.newPage(), errors = [];
    page.on('pageerror', e => { errors.push(e.message); console.error('Browser:', e.message); });
    await page.goto('http://127.0.0.1:8765/#page-604');
    await page.waitForFunction(() => !document.querySelector('#intro'));
    await page.locator('[data-k="114:1"]:visible').first().waitFor();
    const layout = await page.evaluate(() => {
      const box = id => { const r = document.getElementById(id).getBoundingClientRect(); return { x: r.x, y: r.y, bottom: r.bottom }; };
      return ['nextBtn', 'recBtn', 'prevBtn', 'pgRange'].map(box);
    });
    assert.equal(layout[0].y, layout[1].y); assert.equal(layout[1].y, layout[2].y);
    assert.ok(layout[3].y >= layout[0].bottom);
    const dockTop = await page.locator('#dock').evaluate(el => el.getBoundingClientRect().top);
    assert.ok(layout[3].bottom <= dockTop, 'The page slider stays above the bottom navigation');
    await page.locator('[data-k="114:1"]:visible').first().click();
    await page.locator('#peek [data-listen]').click();
    await page.waitForFunction(() => window.__audio[0].src.endsWith('001001.mp3'));
    await page.evaluate(() => window.__audio[0].dispatchEvent(new Event('ended')));
    for (let verse = 1; verse <= 6; verse++) {
      await page.waitForFunction(suffix => window.__audio[0].src.endsWith(suffix), '114' + String(verse).padStart(3, '0') + '.mp3');
      await page.evaluate(() => window.__audio[0].dispatchEvent(new Event('ended')));
    }
    await page.waitForFunction(() => window.__audio[0].src === '');
    assert.equal(await page.locator('#player').isVisible(), false, 'Stops at the surah endpoint');
    await page.locator('#recBtn').click();
    await page.waitForFunction(() => !window.__audio[0].paused);
    await page.locator('#recBtn').click();
    assert.equal(await page.evaluate(() => window.__audio[0].paused), true);
    const pausedSrc = await page.evaluate(() => window.__audio[0].src);
    await page.evaluate(() => window.__audio[0].dispatchEvent(new Event('ended')));
    await page.waitForTimeout(100);
    assert.equal(await page.evaluate(() => window.__audio[0].src), pausedSrc, 'Paused playback does not advance');
    await page.locator('#recBtn').click();
    assert.equal(await page.evaluate(() => window.__audio[0].src), pausedSrc, 'Resume retains the current verse');
    await page.locator('#player [data-p="x"]').click();

    await page.setViewportSize({ width: 393, height: 852 });
    await page.goto('http://127.0.0.1:8765/#page-14');
    await page.waitForFunction(() => !document.querySelector('#intro'));
    await page.locator('[data-k="2:89"]:visible').first().click();
    await page.locator('#peek [data-go="story"]').click();
    const reports = data.map['2:89'].map(i => data.items[i]);
    const ordered = [...reports.filter(r => r.src === 'sahih'), ...reports.filter(r => r.src === 'wahidi')];
    await page.waitForFunction(count => document.querySelectorAll('.occasion-report').length === count, ordered.length);
    const rendered = await page.locator('.occasion-report .full-report').evaluateAll(elements => elements.map(el => [...el.children].map(p => p.textContent).join('\n')));
    assert.deepEqual(rendered.map(normalize), ordered.map(r => normalize(r.t)), 'All complete reports remain intact');
    await page.screenshot({ path: 'docs/screenshots/occasions-phone.png' });
    await page.locator('.occasion-full summary').first().click();
    const listen = page.locator('.occasion-full .arabic-tools button').filter({ hasText: 'Listen to Arabic' }).first();
    await listen.click();
    await page.waitForFunction(() => window.__spoken.length > 0);
    assert.equal(normalize(await page.evaluate(() => window.__spoken[0])), normalize(ordered[0].t), 'Reads the complete Arabic report');
    const transliteration = page.locator('.occasion-full .arabic-transliteration').first();
    await transliteration.locator('summary').click();
    assert.equal(await transliteration.locator('p').textContent(), transliterate(normalize(ordered[0].t)));
    await page.screenshot({ path: 'docs/screenshots/arabic-guide-phone.png' });
    const beforeClose = await page.evaluate(() => window.__stops);
    await page.locator('#drX').click();
    await page.waitForFunction(count => window.__stops > count, beforeClose);
    await page.goto('http://127.0.0.1:8765/#hadith-bukhari-1');
    await page.waitForFunction(() => !document.querySelector('#intro'));
    await page.locator('[data-hd="bukhari:1"]').click();
    await page.locator('#drT').filter({ hasText: 'Sahih al-Bukhari 1' }).waitFor();
    await page.waitForTimeout(400);
    assert.equal(await page.locator('#drawer .tabs').isVisible(), false, 'Hadith drawer keeps its own controls after fast navigation');
    const hadithArabic = JSON.parse(fs.readFileSync('www/data/hadith/bukhari/0.json', 'utf8')).find(row => row[0] === 1)[2];
    const beforeHadith = await page.evaluate(() => window.__spoken.length);
    await page.locator('#drB .item > .arabic-tools button').filter({ hasText: 'Listen to Arabic' }).first().click();
    await page.waitForFunction(count => window.__spoken.length > count, beforeHadith);
    assert.equal(normalize(await page.evaluate(() => window.__spoken.at(-1))), normalize(hadithArabic));
    await page.locator('#drB .item > .arabic-tools .arabic-transliteration summary').first().click();
    await page.screenshot({ path: 'docs/screenshots/hadith-arabic-phone.png' });
    assert.deepEqual(errors, []);
    console.log('PASS: 748 faithful source synopses; compact controls; complete-surah audio, pause/resume/stop; full Arabic speech and transliteration controls.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
