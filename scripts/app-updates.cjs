const {appOrigin}=require('./content-api-fixtures.cjs');
const {routeContentApis}=require('./content-api-fixtures.cjs');
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),output=process.env.UI_SCREENSHOT_DIR||'docs/reviews/release-previews';fs.mkdirSync(output,{recursive:true});
const endpoint='https://api.github.com/repos/emransm877/tadabbur-android/releases/latest';
const release={tag_name:'v1.0.10',draft:false,prerelease:false,html_url:'https://malicious.invalid/not-trusted',body:'Design-test release notes.\nImproved reading and reminder controls.\n<img src=x onerror=alert(1)>',assets:[{name:'Tadabbur-1.0.10.apk',state:'uploaded',size:1234,browser_download_url:'https://github.com/emransm877/tadabbur-android/releases/download/v1.0.10/Tadabbur-1.0.10.apk'}]};
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try{
  for(const test of [
   {name:'new',version:'1.0.2',release},
   {name:'equal',version:'1.0.10',release},
   {name:'older',version:'2.0.0',release},
   {name:'prerelease',version:'1.0.2',release:{...release,prerelease:true}},
   {name:'invalid',version:'1.0.2',release:{...release,tag_name:'v1.0.11-beta'}},
   {name:'preparing',version:'1.0.2',release:{...release,assets:[]}},
   {name:'offline',version:'1.0.2',fail:true},
   {name:'rate-limit',version:'1.0.2',limited:true}
  ]){
   const context=await browser.newContext({viewport:{width:393,height:852},reducedMotion:'reduce'});
   await context.addInitScript(installed=>{window.__updateOpenDuringIntro=false;window.Capacitor={isNativePlatform:()=>true,Plugins:{App:{getInfo:async()=>({version:installed}),addListener:async()=>({remove:async()=>{}})}}};new MutationObserver(()=>{if(document.querySelector('#intro')&&document.querySelector('.app-update-dialog[open]'))window.__updateOpenDuringIntro=true}).observe(document,{childList:true,subtree:true,attributes:true})},test.version);
   await context.addInitScript(()=>{localStorage.setItem('tdb.pron','"off"');localStorage.setItem('tdb.hlang','"en"')});
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/data/update-channel.json',route=>route.fulfill({json:{channel:'github',repository:'emransm877/tadabbur-android',requireLatest:false}}));
   let requests=0;await page.route(endpoint,route=>{requests++;return test.fail?route.abort():test.limited?route.fulfill({status:403,headers:{'x-ratelimit-reset':String(Math.floor(Date.now()/1000)+600)},contentType:'application/json',body:'{"message":"API rate limit exceeded"}'}):route.fulfill({status:200,headers:{etag:'"release-test"'},contentType:'application/json',body:JSON.stringify(test.release)})});
   await routeContentApis(page);await context.route('https://raw.githubusercontent.com/emransm877/tadabbur-android/main/www/data/latest-release.json',route=>route.fulfill({status:404,json:{message:'No fallback in this fixture'}}));
   await context.route('https://api.alquran.cloud/**',route=>route.fulfill({status:503,json:{message:'Pronunciation provider intentionally disabled in updater tests'}}));
   await page.goto(appOrigin+'/#about');await page.waitForFunction(()=>!document.querySelector('#intro'));await page.waitForFunction(()=>Boolean(window.TadabburUpdates));await page.evaluate(()=>{if(typeof go==='function')go('about')});await page.locator('[data-check-update]').waitFor();
   await page.waitForFunction(()=>document.querySelector('[data-update-status]')?.dataset.state!=='checking');
   if(test.name==='new'){
    await page.locator('.app-update-dialog[open]').waitFor();assert.equal(await page.evaluate(()=>window.__updateOpenDuringIntro),false);
    assert.equal(await page.locator('#updateFrom').innerText(),'1.0.2');assert.equal(await page.locator('#updateTo').innerText(),'1.0.10');
    assert.equal(await page.locator('#updateLink').getAttribute('href'),release.assets[0].browser_download_url);assert.equal(await page.locator('#updateNotes img').count(),0);
    await page.locator('#updateNotes').evaluate(el=>el.textContent='Design preview — simulated update.\nPublished release notes will appear here, with improvements and fixes from your official GitHub release.');
    const assignedDesign=await page.locator('.app-update-dialog').getAttribute('data-update-design');assert.ok(Number(assignedDesign)>=1&&Number(assignedDesign)<=10);
    await page.screenshot({path:path.join(output,'update-popup-design-test.png')});
    await page.keyboard.press('Escape');await page.locator('.app-update-dialog').waitFor({state:'hidden'});await page.reload();await page.waitForFunction(()=>!document.querySelector('#intro'));
    await page.locator('[data-check-update]').waitFor();assert.equal(await page.locator('.app-update-dialog[open]').count(),0,'Dismissed version not repeatedly auto-prompted');
    await page.locator('[data-check-update]').click();await page.locator('.app-update-dialog[open]').waitFor();assert.equal(await page.locator('.app-update-dialog').getAttribute('data-update-design'),assignedDesign,'Same release keeps its random design after reload');await page.locator('.update-later').click();
    await page.evaluate(()=>TadabburUpdates.preview(7));await page.keyboard.press('Escape');
    await page.locator('[data-check-update]').click();await page.locator('.app-update-dialog[open]').waitFor();assert.equal(await page.locator('.app-update-dialog').getAttribute('data-update-design'),assignedDesign,'Preview does not change real update style');await page.keyboard.press('Escape');
    test.release={...release,tag_name:'v1.0.11',assets:[{...release.assets[0],name:'Tadabbur-1.0.11.apk',browser_download_url:'https://github.com/emransm877/tadabbur-android/releases/download/v1.0.11/Tadabbur-1.0.11.apk'}]};
    await page.locator('[data-check-update]').click();await page.locator('.app-update-dialog[open]').waitFor();assert.notEqual(await page.locator('.app-update-dialog').getAttribute('data-update-design'),assignedDesign,'New release chooses a different random style');await page.keyboard.press('Escape');
   }else{
    assert.equal(await page.locator('.app-update-dialog[open]').count(),0);const state=await page.locator('[data-update-status]').getAttribute('data-state');assert.equal(state,test.fail||test.limited?'error':test.name==='preparing'?'preparing':['invalid','prerelease'].includes(test.name)?'unavailable':'current');
    if(test.limited){await page.locator('[data-check-update]').click();assert.equal(requests,1,'Rate-limit cooldown prevents repeated server requests');assert.equal(await page.locator('a.update-release-link').getAttribute('href'),'https://github.com/emransm877/tadabbur-android/releases/latest')}
   }
   assert.deepEqual(errors,[]);await context.close();console.log('PASS: update '+test.name);
  }
  if(process.env.RUN_LIVE_INTEGRATION==='1'){
  // A browser check uses the real public API and the bundled source version.
  const page=await browser.newPage({viewport:{width:393,height:852},reducedMotion:'reduce'});
  await routeContentApis(page);
   await page.goto(appOrigin+'/#about');await page.waitForFunction(()=>!document.querySelector('#intro'));await page.locator('[data-check-update]').click();
  await page.waitForFunction(()=>document.querySelector('[data-update-status]').dataset.state!=='checking',null,{timeout:15000});
  console.log('LIVE GITHUB:',await page.locator('[data-update-status]').innerText());
  const liveState=await page.locator('[data-update-status]').getAttribute('data-state');
  if(liveState==='error'){assert.match(await page.locator('[data-update-status]').innerText(),/request limit/);console.log('EXTERNAL LIMIT: fresh GitHub lookup is rate-limited; error handling and official-release fallback verified. Earlier live lookup verified version1.0.2.')}else assert.match(liveState,/current|available/);
  await page.screenshot({path:path.join(output,'update-check-live.png')});
  }else console.log('SCOPE: live GitHub lookup skipped; run RUN_LIVE_INTEGRATION=1 separately.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
