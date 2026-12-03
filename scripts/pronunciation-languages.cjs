const {appOrigin}=require('./content-api-fixtures.cjs');
const {readFixture,routeContentApis}=require('./content-api-fixtures.cjs');
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const expectedGuide=JSON.parse(readFixture('data/quran-transliteration.json')).verses['5:1'];
const waitForGuide=page=>page.waitForFunction(expected=>document.querySelector('#pgR [data-k="5:1"] .quran-pronunciation[lang="en"] p')?.textContent===expected,expectedGuide);
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:393,height:852},reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.context().route(/^https:\/\//,route=>route.abort());
  await page.addInitScript(()=>{if(!localStorage.getItem('tdb.tr'))localStorage.setItem('tdb.tr','"bn"')});
  const content=await routeContentApis(page);
  await page.goto(appOrigin+'/#page-106');await page.waitForFunction(()=>!document.querySelector('#intro'));
  const verse=page.locator('#pgR [data-k="5:1"]');await verse.waitFor();
  assert.equal(await verse.locator('.quran-pronunciation-bn').count(),1,'Bengali readers start with Bengali pronunciation');
  for(const language of ['en','both','bn','off']){
   await page.locator('#setBtn').click();await page.locator(`[data-set="pron"] [data-v="${language}"]`).click();
   if(language==='both')await page.screenshot({path:'D:/LOCO/tadabbur-design-drafts/pronunciation-language-settings.png'});
   await page.locator('#setBtn').click();
   const imgs=verse.locator('.quran-pronunciation-bn img');
   assert.equal(await imgs.count(),['bn','both'].includes(language)?1:0);
   assert.equal(await verse.locator('.quran-pronunciation[lang="en"] p').count(),['en','both'].includes(language)?1:0);
   if(['en','both'].includes(language)){await waitForGuide(page);assert.equal(await verse.locator('.quran-pronunciation[lang="en"] p').innerText(),expectedGuide);}
   if(await imgs.count()){await page.waitForFunction(()=>document.querySelector('#pgR [data-k="5:1"] .quran-pronunciation-bn img')?.naturalWidth>0);assert.equal(await imgs.first().evaluate(async img=>{await img.decode();return img.naturalWidth>0}),true);assert.match(await imgs.first().getAttribute('src'),/^blob:/,'Successful source image is delivered from the device-cache Blob');}
   if(await imgs.count()){await verse.locator('.bn-pronunciation-word').first().waitFor({state:'attached'});assert.ok(await verse.locator('.bn-pronunciation-word').count()>0,'Bengali source is reflowed at readable size');}
   assert.deepEqual(await verse.locator('.bn-pronunciation-word').evaluateAll(words=>words.filter(word=>word.getBoundingClientRect().width+1<parseFloat(word.style.width)).map(word=>({actual:word.getBoundingClientRect().width,source:parseFloat(word.style.width)}))),[],'Bengali source words are never clipped');
   await verse.scrollIntoViewIfNeeded();await page.screenshot({path:`D:/LOCO/tadabbur-design-drafts/pronunciation-language-${language}.png`});
   await page.reload();await page.locator('#pgR [data-k="5:1"]').waitFor();
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('tdb.pron'))),language);
   if(['en','both'].includes(language)){await waitForGuide(page);assert.equal(await verse.locator('.quran-pronunciation[lang="en"] p').innerText(),expectedGuide);}
  }
  await page.locator('#setBtn').click();await page.locator('[data-set="pron"] [data-v="bn"]').click();await page.locator('#setBtn').click();
  await page.goto(appOrigin+'/#page-1');await page.locator('#pgR [data-k="1:1"]').waitFor();
  assert.match(await page.locator('#pgR [data-k="1:1"] .quran-pronunciation-bn img').getAttribute('data-pronunciation-src'),/1-0.png$/);
  const final=page.locator('#pgR [data-k="1:7"] .quran-pronunciation-bn img');
  assert.equal(await final.count(),2);assert.match(await final.nth(0).getAttribute('data-pronunciation-src'),/1-6.png$/);assert.match(await final.nth(1).getAttribute('data-pronunciation-src'),/1-7.png$/);
  assert.ok(content.requests.some(url=>/^https:\/\/api\.alquran\.cloud\/v1\/(?:juz\/\d+|quran)\/en\.transliteration$/.test(url)),'English guide uses the real public API URL');assert.ok(content.requests.some(url=>url.startsWith('https://quranapibn.sayed.app/images/bengaliP/')),'Bengali plates use the source image URL');assert.deepEqual(errors,[]);console.log('PASS: বাংলা / English / Both / Off, immediate changes, persisted selection, source API images, correct Al-Fatihah numbering.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
