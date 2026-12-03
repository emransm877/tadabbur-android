const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),{performance}=require('node:perf_hooks'),{routeContentApis,readFixture}=require('./content-api-fixtures.cjs');
const origin='http://127.0.0.1:8767',read=file=>JSON.parse(readFixture(file)),guide=read('data/quran-transliteration.json').verses['5:1'],hadith=read('data/hadith-bn/abudawud.json').hadiths['392'];
const report={date:'2026-12-04',scope:'Local browser integration with explicit exact-source API fixtures; not an Android device benchmark',checks:[]};
const record=(name,detail)=>{report.checks.push({name,...detail});console.log(name+': '+JSON.stringify(detail))};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try{
  {
   const context=await browser.newContext({viewport:{width:393,height:852},reducedMotion:'reduce'});await context.addInitScript(()=>{localStorage.setItem('tdb.intro.completed','1');localStorage.setItem('tdb.pron','"both"');localStorage.setItem('tdb.tr','"both"');localStorage.setItem('tdb.hlang','"both"')});await routeContentApis(context);
   let offline=false;const unwanted=[];await context.route(/^https:\/\//,route=>{if(offline){unwanted.push(route.request().url());return route.abort()}return route.fallback()});
   const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
   await page.goto(origin+'/#page-106');await page.waitForFunction(text=>document.querySelector('#pgR [data-k="5:1"] .quran-pronunciation[lang="en"] p')?.textContent===text,guide);
   await page.waitForFunction(()=>{const img=document.querySelector('#pgR [data-k="5:1"] .quran-pronunciation-bn img');return img?.naturalWidth>1&&document.querySelector('#pgR [data-k="5:1"] .bn-pronunciation-word')});
   await page.evaluate(()=>TadabburContent.client.json('data/tafsir/1.json'));
   await page.goto(origin+'/#hadith-abudawud-2');await page.locator('[data-hd="abudawud:392"]').click();await page.waitForFunction(text=>document.querySelector('#hBn p')?.textContent===text,hadith);
   await page.locator('#drB .arabic-tools button').first().waitFor();assert.equal(await page.locator('.arabic-guide-availability').count(),0,'No repeated hadith transliteration notice');
   offline=true;await page.goto(origin+'/#page-106');const start=performance.now();await page.reload();
   await page.waitForFunction(text=>document.querySelector('#pgR [data-k="5:1"] .quran-pronunciation[lang="en"] p')?.textContent===text,guide);
   await page.waitForFunction(()=>document.querySelector('#pgR [data-k="5:1"] .quran-pronunciation-bn img')?.naturalWidth>1&&document.querySelector('#pgR [data-k="5:1"] .bn-pronunciation-word'));
   const milliseconds=Math.round(performance.now()-start);assert.deepEqual(unwanted,[],'Cached Quran, guide and image must not request unavailable providers');assert.equal(await page.locator('#intro').count(),0);
   await page.goto(origin+'/#hadith-abudawud-2');await page.locator('[data-hd="abudawud:392"]').click();await page.waitForFunction(text=>document.querySelector('#hBn p')?.textContent===text,hadith);assert.deepEqual(unwanted,[],'Cached narration survives provider outage');
   const tafsir=await page.evaluate(()=>TadabburContent.client.json('data/tafsir/1.json'));assert.deepEqual(tafsir,read('data/tafsir/1.json'));assert.deepEqual(unwanted,[]);assert.deepEqual(errors,[]);
   await page.locator('#drB').evaluate(el=>el.scrollTop=el.scrollHeight);await page.screenshot({path:'D:/LOCO/tadabbur-design-drafts/fast-cached-hadith.png'});
   record('Persistent source cache after reload',{passed:true,cachedQuranGuideAndImageReadyMs:milliseconds,providerRequests:unwanted.length,hadithAndTafsirExact:true});await context.close();
  }
  {
   const context=await browser.newContext({viewport:{width:393,height:852},reducedMotion:'reduce'});await context.addInitScript(()=>{localStorage.setItem('tdb.intro.completed','1');localStorage.setItem('tdb.hlang','"both"')});await routeContentApis(context);
   let blocked=true;await context.route(/^https:\/\//,route=>blocked&&/editions\/ben-abudawud\.json$/.test(route.request().url())?route.abort():route.fallback());const page=await context.newPage();
   await page.goto(origin+'/#hadith-abudawud-2');await page.locator('[data-hd="abudawud:392"]').click();await page.locator('.content-network-error:visible').waitFor();
   const state=await page.evaluate(()=>{window.__retryMarker='same-document';window.__introReturns=0;new MutationObserver(()=>{if(document.querySelector('#intro'))window.__introReturns++}).observe(document.body,{childList:true});document.querySelector('#drB').scrollTop=180;return{time:performance.timeOrigin,hash:location.hash,scroll:document.querySelector('#drB').scrollTop}});
   blocked=false;await page.locator('.content-network-status button').click();await page.waitForFunction(text=>document.querySelector('#hBn p')?.textContent===text,hadith);await page.waitForFunction(()=>!document.querySelector('.content-network-status button')?.disabled);
   const after=await page.evaluate(()=>({marker:window.__retryMarker,time:performance.timeOrigin,hash:location.hash,scroll:document.querySelector('#drB').scrollTop,intros:window.__introReturns,drawer:document.querySelector('#drawer').classList.contains('open')}));
   assert.equal(after.marker,'same-document');assert.equal(after.time,state.time);assert.equal(after.hash,state.hash);assert.equal(after.intros,0);assert.ok(after.drawer);assert.ok(Math.abs(after.scroll-state.scroll)<2);assert.equal(await page.locator('.arabic-guide-availability').count(),0);await page.screenshot({path:'D:/LOCO/tadabbur-design-drafts/fast-inline-retry.png'});
   record('Retry stays in the narration',{passed:true,reloaded:false,introReplayed:false,drawerAndScrollPreserved:true});await context.close();
  }
  {
   const context=await browser.newContext({viewport:{width:393,height:852},reducedMotion:'no-preference'});await context.addInitScript(()=>{window.Capacitor={isNativePlatform:()=>false,Plugins:{}}});await routeContentApis(context);const page=await context.newPage();await page.goto(origin+'/#home',{waitUntil:'domcontentloaded'});await page.locator('#intro').waitFor({state:'visible'});await page.locator('#intro').waitFor({state:'detached'});
   assert.equal(await page.evaluate(()=>localStorage.getItem('tdb.intro.completed')),'1');await page.close();const next=await context.newPage();await next.goto(origin+'/#home',{waitUntil:'domcontentloaded'});assert.equal(await next.locator('#intro').count(),0,'Completed intro stays skipped in a fresh native-style window');record('Returning startup skips completed intro',{passed:true});await context.close();
  }
  report.passed=true;
 }finally{await browser.close()}
})().catch(error=>{report.passed=false;report.error=error.stack;console.error(error);process.exitCode=1}).finally(()=>fs.writeFileSync('docs/reviews/fast-content-results.json',JSON.stringify(report,null,2)+'\n'));
