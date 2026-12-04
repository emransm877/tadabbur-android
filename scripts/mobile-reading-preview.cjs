'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {routeContentApis,appOrigin}=require('./content-api-fixtures.cjs');
const out=path.resolve('../../audit/mobile-ui-preview');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const intro=await browser.newContext({viewport:{width:393,height:852},reducedMotion:'no-preference'});
  await intro.addInitScript(()=>{localStorage.setItem('tdb.intro.completed','1');sessionStorage.setItem('tdb.intro','1');localStorage.setItem('tdb.pron','"off"')});
  await routeContentApis(intro);const opening=await intro.newPage();
  for(let launch=1;launch<=2;launch++){
   const start=Date.now();await opening.goto(appOrigin+'/');await opening.locator('#intro').waitFor({state:'visible'});await opening.waitForTimeout(3000);assert.equal(await opening.locator('#intro').isVisible(),true,'Original intro holds before the logo transition');await opening.waitForFunction(()=>!document.querySelector('#intro'));assert.ok(Date.now()-start>=4300,'Original3.4s hold plus1.05s transition retained');console.log('PASS: original intro plays on launch '+launch);
  }
  await intro.close();
  const context=await browser.newContext({viewport:{width:393,height:852},reducedMotion:'reduce'});await context.addInitScript(()=>{localStorage.setItem('tdb.pron','"off"');localStorage.setItem('tdb.hlang','"en"')});await routeContentApis(context);
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  await page.goto(appOrigin+'/');await page.waitForFunction(()=>!document.querySelector('#intro'));
  await page.locator('#menuBtn').click();await page.locator('#toc [data-s="103"]').click();await page.locator('#readv.on #rlist [data-k="103:3"]').waitFor();
  assert.deepEqual(await page.locator('#rlist [data-k]').evaluateAll(nodes=>[...new Set(nodes.map(node=>node.dataset.k.split(':')[0]))]),['103']);assert.equal(await page.locator('#rlist [data-k]').count(),3);
  await page.locator('#searchBtn').click();await page.locator('#sin').fill('Al-Falaq');await page.locator('[data-result-type="s"][data-result-key="113"]').click();await page.locator('#rlist [data-k="113:5"]').waitFor();assert.equal(await page.locator('#rlist [data-k]').count(),5);assert.deepEqual(await page.locator('#rlist [data-k]').evaluateAll(nodes=>[...new Set(nodes.map(node=>node.dataset.k.split(':')[0]))]),['113']);
  console.log('PASS: list and search open only the selected surah, including a chapter sharing a Mushaf page.');
  await page.evaluate(()=>TadabburMobile.open({kind:'hadith',collection:'abudawud',number:392}));await page.locator('#drawer.open #hEn').waitFor();await page.waitForFunction(()=>TadabburActivity.getLast()?.kind==='hadith');
  const text=await page.locator('#hEn p').textContent();
  await page.locator('#drB').evaluate(el=>{el.scrollTop=(el.scrollHeight-el.clientHeight)*.48;el.dispatchEvent(new Event('scroll',{bubbles:true}))});await page.waitForTimeout(220);const bookmark=await page.evaluate(()=>{TadabburActivity.capture();return TadabburActivity.getLast()});assert.equal(bookmark.number,392);assert.ok(bookmark.progress>40&&bookmark.progress<60,JSON.stringify(bookmark));
  await page.locator('#drX').click();await page.locator('#brandBtn').click();await page.locator('#homev.on').waitFor();await page.waitForFunction(()=>document.querySelector('[data-activity-title]')?.textContent.includes('392'));
  assert.equal(await page.evaluate(()=>TadabburActivity.getLast().number),392);await page.screenshot({path:path.join(out,'home-hadith-resume.png')});
  await page.goto(appOrigin+'/');await page.waitForFunction(()=>!document.querySelector('#intro'));assert.match(await page.locator('[data-activity-title]').textContent(),/392/);await page.locator('[data-activity-open]').click();await page.locator('#drawer.open #hEn').waitFor();await page.waitForFunction(()=>document.querySelector('[data-activity-open]').disabled===false);await page.waitForTimeout(200);
  assert.equal(await page.locator('#hEn p').textContent(),text,'Exact hadith restored');const restored=await page.locator('#drB').evaluate(el=>el.scrollTop);assert.ok(Math.abs(restored-bookmark.scrollTop)<8,JSON.stringify({restored,expected:bookmark.scrollTop}));
  console.log('PASS: last hadith, its own progress and exact scroll position survive a relaunch.');
  await page.locator('#drX').click();await page.evaluate(()=>TadabburMobile.open({kind:'dua',chapter:1,id:4}));await page.locator('#dua-4:visible').waitFor();
  await page.locator('#dua-4').evaluate(el=>{el.scrollTop=(el.scrollHeight-el.clientHeight)*.35;el.dispatchEvent(new Event('scroll',{bubbles:true}))});await page.waitForTimeout(230);const duaBookmark=await page.evaluate(()=>{TadabburActivity.capture();return TadabburActivity.getLast()});assert.equal(duaBookmark.kind,'dua');assert.equal(duaBookmark.id,4);
  await page.locator('#brandBtn').click();await page.waitForTimeout(200);assert.equal(await page.evaluate(()=>TadabburActivity.getLast().id),4);await page.goto(appOrigin+'/');await page.waitForFunction(()=>!document.querySelector('#intro'));await page.locator('[data-activity-open]').click();await page.locator('#dua-4:visible').waitFor();await page.waitForFunction(()=>!document.querySelector('[data-activity-open]').disabled);assert.ok(Math.abs((await page.locator('#dua-4').evaluate(el=>el.scrollTop))-duaBookmark.scrollTop)<8);
  await page.locator('#brandBtn').click();await page.waitForTimeout(200);await page.getByRole('button',{name:'Sunan Abi Dawud 392',exact:true}).click();await page.locator('#drawer.open #hEn').waitFor();
  console.log('PASS: exact Dua card/scroll restores and the earlier hadith remains available in recent reading.');
  await page.locator('#drX').click();await page.evaluate(()=>TadabburMobile.open({kind:'surah',surah:2,anchor:{key:'2:90'}}));await page.locator('#rlist [data-k="2:90"]').waitFor();await page.locator('#rlist [data-k="2:90"]').scrollIntoViewIfNeeded();await page.waitForTimeout(250);await page.evaluate(()=>TadabburActivity.capture());const verseBookmark=await page.evaluate(()=>TadabburActivity.getLast());assert.equal(verseBookmark.kind,'surah');assert.ok(verseBookmark.anchor?.key?.startsWith('2:'));
  await page.locator('#brandBtn').click();await page.waitForTimeout(150);const afterHome=await page.evaluate(()=>TadabburActivity.getLast());assert.equal(afterHome.anchor.key,verseBookmark.anchor.key,'Going home must not overwrite the saved verse with the top of the reader');
  await page.locator('[data-activity-open]').click();await page.locator('#readv.on').waitFor();await page.waitForFunction(()=>!document.querySelector('[data-activity-open]').disabled);const current=await page.evaluate(()=>TadabburActivity.getLast());assert.equal(current.anchor.key,verseBookmark.anchor.key);
  assert.deepEqual(errors,[]);console.log('PASS: Quran resume retains the saved verse across Home navigation.');await context.close();
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
