const {appOrigin}=require('./content-api-fixtures.cjs');
const {sourceFile,routeContentApis}=require('./content-api-fixtures.cjs');
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs');
const bundled=JSON.parse(fs.readFileSync(sourceFile('data/quran-transliteration.json'),'utf8'));
assert.equal(Object.keys(bundled.verses).length,6236);
assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync(sourceFile('data/quran-transliteration.json'))).digest('hex'),'5c7043102d9ff0b7f3b9c3a17efaf838b133146b1d86b9f225c49d96e0635e5b','Frozen source edition must match the independently verified API snapshot');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try{
  for(const language of ['bn','en','both','off']){
   const context=await browser.newContext({viewport:{width:393,height:852},reducedMotion:'reduce'});
   await context.addInitScript(tr=>{localStorage.setItem('tdb.tr',JSON.stringify(tr));if(!localStorage.getItem('tdb.pron'))localStorage.setItem('tdb.pron','"en"')},language);
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.context().route(/^https:\/\//,route=>route.abort());
   const content=await routeContentApis(page);
  await page.goto(appOrigin+'/#page-106');await page.waitForFunction(()=>!document.querySelector('#intro'));
   const verse=page.locator('#pgR [data-k="5:1"]');await verse.waitFor();
   await page.waitForFunction(expected=>document.querySelector('#pgR [data-k="5:1"] .quran-pronunciation[lang="en"] p')?.textContent===expected,bundled.verses['5:1']);
   assert.equal(await verse.locator('.quran-pronunciation p').innerText(),bundled.verses['5:1']);
   assert.equal(await verse.locator('.quran-pronunciation').isVisible(),true);
   if(language==='bn'||language==='both')assert.ok(await verse.locator('.tr.bn').count());
   await verse.scrollIntoViewIfNeeded();await page.screenshot({path:`D:/LOCO/tadabbur-design-drafts/quran-pronunciation-${language}.png`});
   await page.locator('#setBtn').click();await page.locator('[data-set="pron"] [data-v="off"]').click();
   assert.equal(await page.locator('#pgR .quran-pronunciation').count(),0);
   await page.reload();await page.waitForFunction(()=>!document.querySelector('#intro'));await page.locator('#pgR [data-k]').first().waitFor();
   assert.equal(await page.locator('#pgR .quran-pronunciation').count(),0,'Hide preference survives reload');
   await page.locator('#setBtn').click();await page.locator('[data-set="pron"] [data-v="en"]').click();await page.locator('#setBtn').click();
   await page.goto(appOrigin+'/#surah-5');await page.locator('#rlist [data-k="5:1"] .quran-pronunciation').waitFor();
   await page.waitForFunction(expected=>document.querySelector('#rlist [data-k="5:1"] .quran-pronunciation[lang="en"] p')?.textContent===expected,bundled.verses['5:1']);
   assert.equal(await page.locator('#rlist [data-k="5:1"] .quran-pronunciation p').innerText(),bundled.verses['5:1']);
   await page.goto(appOrigin+'/#home');await page.locator('#vday .quran-pronunciation').waitFor();
   const dailyGuide=page.locator('#vday .quran-pronunciation[lang="en"] p'),dailyKey=await page.locator('#vday .quran-pronunciation[lang="en"]').getAttribute('data-pronunciation-key');assert.ok(bundled.verses[dailyKey],'Daily verse has a published source guide');
   await page.waitForFunction(expected=>document.querySelector('#vday .quran-pronunciation[lang="en"] p')?.textContent===expected,bundled.verses[dailyKey]);assert.equal(await dailyGuide.innerText(),bundled.verses[dailyKey]);
   assert.ok(content.requests.some(url=>/^https:\/\/api\.alquran\.cloud\/v1\/(?:juz\/\d+|quran)\/en\.transliteration$/.test(url)),'English guide uses the real public API URL');assert.deepEqual(errors,[]);await context.close();
   console.log(`PASS: ${language}, visible sourced guide in Mushaf, reading view and daily verse, through API fixtures, persistent Show/Hide.`);
  }
  console.log('PASS: all 6,236 transliterations exactly match the downloaded source edition.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
