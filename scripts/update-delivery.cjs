const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const {appOrigin,routeContentApis}=require('./content-api-fixtures.cjs');
const api='https://api.github.com/repos/emransm877/tadabbur-android/releases/latest';
const feed='https://raw.githubusercontent.com/emransm877/tadabbur-android/main/www/data/latest-release.json';
const release={tag_name:'v1.2.0',draft:false,prerelease:false,body:'A new update',assets:[{name:'Tadabbur-1.2.0.apk',state:'uploaded',size:1234,browser_download_url:'https://github.com/emransm877/tadabbur-android/releases/download/v1.2.0/Tadabbur-1.2.0.apk'}]};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  for(const scenario of ['native-download','fallback','fallback-untrusted','reconnect']){
   const context=await browser.newContext({viewport:{width:393,height:852},reducedMotion:'reduce'});
   await context.addInitScript(({native})=>{
    localStorage.setItem('tdb.pron','"off"');localStorage.setItem('tdb.hlang','"en"');window.__calls=[];window.__state={state:'available',availableVersion:'1.2.0',progress:0,message:'Update available',notificationsEnabled:false};
    const updater=native?{addListener:async(name,handler)=>{window.__nativeListeners=window.__nativeListeners||{};window.__nativeListeners[name]=handler;return {remove:async()=>{}}},configure:async()=>{window.__calls.push('configure');return window.__state},getStatus:async()=>window.__state,check:async()=>window.__state,download:async()=>{window.__calls.push('download');return window.__state={...window.__state,state:'downloading',progress:40,message:'Downloading the official update'}},install:async()=>{window.__calls.push('install');return {...window.__state,needsPermission:true}},requestNotifications:async()=>{window.__calls.push('permission');return window.__state={...window.__state,notificationsEnabled:true,pushConfigured:true,pushEnabled:true,pushSubscribed:true}},setPushEnabled:async({enabled})=>{window.__calls.push('push-'+enabled);return window.__state={...window.__state,pushEnabled:enabled,pushSubscribed:enabled}},notificationSettings:async()=>{window.__calls.push('settings');return window.__state}}:undefined;
    window.Capacitor={isNativePlatform:()=>true,Plugins:{App:{getInfo:async()=>({version:'1.1.0'}),addListener:async()=>({remove:async()=>{}})},AppUpdater:updater}};
   },{native:scenario==='native-download'});
   await routeContentApis(context);await context.route('https://api.alquran.cloud/**',route=>route.abort());
   let apiCalls=0,feedCalls=0,offline=scenario==='reconnect';
   await context.route(api,route=>{apiCalls++;return offline?route.abort():scenario.startsWith('fallback')?route.fulfill({status:429,json:{message:'Rate limited'}}):route.fulfill({json:release})});
   await context.route(feed,route=>{feedCalls++;return offline?route.abort():route.fulfill({json:scenario==='fallback-untrusted'?{...release,assets:[{...release.assets[0],browser_download_url:'https://evil.invalid/update.apk'}]}:release})});
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(appOrigin+'/#about');await page.waitForFunction(()=>!document.querySelector('#intro')&&window.TadabburUpdates);await page.evaluate(()=>{if(typeof go==='function')go('about')});
   await page.locator('[data-update-status]').waitFor();await page.waitForFunction(()=>document.querySelector('[data-update-status]').dataset.state!=='checking');
   if(scenario==='reconnect'){assert.equal(await page.locator('[data-update-status]').getAttribute('data-state'),'error');offline=false;await page.evaluate(()=>dispatchEvent(new Event('online')))}
   if(scenario==='fallback-untrusted'){assert.equal(await page.locator('.app-update-dialog[open]').count(),0);assert.equal(await page.locator('[data-update-status]').getAttribute('data-state'),'error')}
   else{
    await page.locator('.app-update-dialog[open]').waitFor();assert.equal(await page.locator('#updateTo').textContent(),'1.2.0');assert.equal(await page.locator('#appUpdateBanner').count(),1);assert.ok(await page.locator('#dockMore').evaluate(el=>el.classList.contains('has-app-update')));
    if(scenario==='native-download'){
     assert.equal(await page.evaluate(()=>window.__calls.includes('configure')),true);
     const beforePush=apiCalls;await page.evaluate(()=>window.__nativeListeners.releaseStateChange());await page.waitForFunction(()=>document.querySelector('[data-update-status]').dataset.state!=='checking');assert.ok(apiCalls>beforePush,'A verified native release event refreshes foreground discovery immediately');
     await page.locator('#updateLink').click();assert.equal(await page.locator('.app-update-dialog[open]').count(),1);
     await page.waitForFunction(()=>window.__calls.includes('download'));assert.equal(await page.locator('[data-update-progress]').getAttribute('value'),'40');
     await page.evaluate(()=>{window.__state={...window.__state,state:'ready',availableVersion:'1.1.5'};return TadabburNativeUpdates.refresh()});
     assert.equal((await page.locator('#updateLink').textContent()).includes('Install update'),false,'An older native download is not offered for the displayed release');
     await page.locator('#updateLink').click();assert.equal(await page.evaluate(()=>window.__calls.includes('install')),false);
     await page.evaluate(()=>{window.__state.availableVersion='1.2.0'});
     await page.evaluate(()=>{window.__state={...window.__state,state:'ready',message:'Verified update is ready'};return TadabburNativeUpdates.refresh()});await page.waitForFunction(()=>document.querySelector('#updateLink').textContent.includes('Install update'));
     await page.locator('#updateLink').click();await page.waitForFunction(()=>window.__calls.includes('install'));
     assert.match(await page.locator('.native-update-download [data-native-update-status]').textContent(),/return and tap Install update/);
     assert.equal(await page.locator('.update-browser-fallback').getAttribute('href'),release.assets[0].browser_download_url);
     await page.evaluate(()=>document.querySelector('[data-enable-update-alerts]').click());await page.waitForFunction(()=>window.__calls.includes('permission'));
     assert.match(await page.locator('[data-push-state]').textContent(),/connected/);await page.evaluate(()=>document.querySelector('[data-disable-update-push]').click());await page.waitForFunction(()=>window.__calls.includes('push-false'));assert.equal(await page.locator('[data-disable-update-push]').isVisible(),false);
     await page.evaluate(()=>document.querySelector('[data-update-notification-settings]').click());await page.waitForFunction(()=>window.__calls.includes('settings'));
     await page.screenshot({path:'docs/reviews/release-previews/native-update-phone.png'});
    }
   }
   if(scenario.startsWith('fallback'))assert.equal(feedCalls,1);
   if(scenario==='reconnect')assert.equal(apiCalls,2);
   assert.deepEqual(errors,[]);console.log('Passed '+scenario);await context.close();
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
