const {appOrigin}=require('./content-api-fixtures.cjs');
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),{routeContentApis,readFixture}=require('./content-api-fixtures.cjs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try{
  const context=await browser.newContext({viewport:{width:393,height:852},reducedMotion:'reduce'});await context.addInitScript(()=>{localStorage.setItem('tdb.pron','"bn"');localStorage.setItem('tdb.tr','"bn"')});await routeContentApis(context);
  await context.route(/^https:\/\//,route=>{const url=route.request().url();if(url.startsWith('https://quranapibn.sayed.app/'))return route.abort();const match=url.match(/^https:\/\/quran\.gov\.bd\/quran\/bengaliP\/(\d+)\/\1-(\d+)\.png$/);if(match)return route.fulfill({status:200,contentType:'image/png',body:readFixture('data/pronunciation-bn/'+match[1]+'-'+match[2]+'.png',null)});return route.fallback()});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(appOrigin+'/#page-106');const image=page.locator('#pgR [data-k="5:1"] .quran-pronunciation-bn img');await image.waitFor();
  await page.waitForFunction(()=>{const img=document.querySelector('#pgR [data-k="5:1"] .quran-pronunciation-bn img');return img?.naturalWidth>0&&img.dataset.sourceFallback==='true'});
  assert.match(await image.getAttribute('src'),/^https:\/\/quran\.gov\.bd\/quran\/bengaliP\/5\/5-1\.png$/);assert.equal(await image.getAttribute('crossorigin'),null);assert.equal(await image.evaluate(el=>el.hidden),false,'Intact official image remains visible when canvas CORS is unavailable');
  await image.scrollIntoViewIfNeeded();await page.screenshot({path:'D:/LOCO/tadabbur-design-drafts/online-bn-official-fallback.png'});assert.deepEqual(errors,[]);console.log('PASS: unavailable image mirror falls back to the intact official source, no CORS-dependent cropping or generated text.');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
