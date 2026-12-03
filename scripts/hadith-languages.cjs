const {appOrigin}=require('./content-api-fixtures.cjs');
const {sourceFile,routeContentApis}=require('./content-api-fixtures.cjs');
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs');
const expected=JSON.parse(fs.readFileSync(sourceFile('data/hadith-bn/abudawud.json'),'utf8')).hadiths['392'];assert.match(expected,/[\u0980-\u09ff]/);
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:393,height:852},reducedMotion:'reduce'}),errors=[],remote=[];
  page.on('pageerror',e=>errors.push(e.message));await page.context().route(/^https:\/\//,route=>{remote.push(route.request().url());return route.abort()});
  await page.addInitScript(()=>{if(!localStorage.getItem('tdb.tr'))localStorage.setItem('tdb.tr','"bn"')});
  const content=await routeContentApis(page);
  await page.goto(appOrigin+'/#hadith-abudawud-2');await page.waitForFunction(()=>!document.querySelector('#intro'));await page.locator('[data-hd="abudawud:392"]').click();
  await page.locator('#hBn p[lang="bn"]').waitFor();assert.equal(await page.locator('#hBn p').innerText(),expected);assert.equal(await page.locator('#hEn').isVisible(),false);
  await page.screenshot({path:'D:/LOCO/tadabbur-design-drafts/hadith-392-bengali-fixed.png'});
  await page.locator('[data-hlang="both"]').click();await page.locator('#hEn:visible').waitFor();assert.equal(await page.locator('#hBn p').innerText(),expected);
  await page.screenshot({path:'D:/LOCO/tadabbur-design-drafts/hadith-392-both-languages.png'});
  await page.locator('[data-hlang="en"]').click();await page.locator('#hEn:visible').waitFor();assert.equal(await page.locator('#hBn').count(),0);
  await page.reload();await page.locator('[data-hd="abudawud:392"]').click();await page.locator('#hEn').waitFor();assert.equal(await page.locator('#hBn').count(),0,'Selection persists');
  assert.ok(content.requests.some(url=>url==='https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ben-abudawud.json'),'Bengali text is requested from the real edition API URL');assert.deepEqual(remote,[],'No unrecognized external API is requested');assert.deepEqual(errors,[]);
  console.log('PASS: Abu Dawud 392 exact sourced Bengali via API fixture; বাংলা/English/Both, selection persistence, verified external hadith edition request.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
