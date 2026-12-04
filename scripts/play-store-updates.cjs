'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright-core'),{appOrigin,routeContentApis}=require('./content-api-fixtures.cjs');
const assets=path.resolve(process.env.TADABBUR_PLAY_ASSETS||'../../audit/play-web/public');
for(const file of ['lib/app-updates.js','lib/native-updates.js','lib/update-designs.js','data/update-channel.json','data/latest-release.json'])assert.equal(fs.existsSync(path.join(assets,file)),false,'Play bundle excludes '+file);
const html=fs.readFileSync(path.join(assets,'index.html'),'utf8');assert.ok(html.includes('lib/play-updates.js'));assert.ok(!html.includes('src="lib/app-updates.js"'));
assert.equal(JSON.parse(fs.readFileSync(path.join(assets,'data/app-notices.json'))).version,require('../package.json').version);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  for(const scenario of ['current','available','offline','cancelled','restart-failure']){
   const context=await browser.newContext({viewport:{width:393,height:852},reducedMotion:'reduce'});
   await context.addInitScript(({scenario})=>{
    localStorage.setItem('tdb.pron','"off"');localStorage.setItem('tdb.hlang','"en"');window.__playCalls=[];window.__playListeners={};
    window.__playState={store:'play',installedVersion:'1.1.2',availableVersionCode:scenario==='current'?6:7,state:scenario==='current'?'current':'available',message:scenario==='current'?'Tadabbur is up to date on Google Play.':'A new Tadabbur version is available on Google Play.'};
    const plugin={configure:async()=>window.__playState,check:async()=>{window.__playCalls.push('check');if(scenario==='offline')throw Error('No Play connection');return window.__playState},startUpdate:async()=>{window.__playCalls.push('start');return window.__playState={...window.__playState,state:scenario==='cancelled'?'available':'downloading',message:scenario==='cancelled'?'You can continue reading.':'Google Play is downloading the update.'}},completeUpdate:async()=>{window.__playCalls.push('complete');if(scenario==='restart-failure')throw Error('Play service temporarily unavailable');return window.__playState={...window.__playState,state:'downloading',message:'Google Play is restarting Tadabbur.'}},openStore:async()=>{window.__playCalls.push('store');return window.__playState},addListener:async(name,callback)=>{window.__playListeners[name]=callback;return {remove:async()=>{}}}};
    window.Capacitor={isNativePlatform:()=>true,Plugins:{AppUpdater:plugin,App:{getInfo:async()=>({version:'1.1.2'}),addListener:async()=>({remove:async()=>{}})}}};
   },{scenario});
   await routeContentApis(context);await context.route('https://api.alquran.cloud/**',route=>route.fulfill({status:503,json:{message:'Pronunciation outside Play updater test'}}));
   let githubUpdateRequests=0;await context.route(/https:\/\/(?:api\.github\.com\/repos\/emransm877\/tadabbur-android\/releases|raw\.githubusercontent\.com\/emransm877\/tadabbur-android\/main\/www\/data\/latest-release)/,route=>{githubUpdateRequests++;return route.abort()});
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(appOrigin+'/#about');await page.waitForFunction(()=>!document.querySelector('#intro'));await page.evaluate(()=>{if(typeof go==='function')go('about')});
   await page.locator('.play-update-panel').waitFor();await page.waitForFunction(()=>!document.querySelector('[data-play-check]').disabled);
   assert.match(await page.locator('[data-play-current]').textContent(),/1\.1\.2/);
   assert.equal(await page.locator('[data-enable-update-alerts],.update-design-entry,.app-update-dialog').count(),0);
   if(scenario==='current')assert.equal(await page.locator('[data-play-update]').isVisible(),false);
   else if(scenario==='offline')assert.match(await page.locator('[data-play-status]').textContent(),/Open Google Play/);
   else{
    await page.locator('[data-play-update]').click();assert.equal(await page.evaluate(()=>window.__playCalls.includes('start')),true);
    if(scenario==='cancelled')assert.equal(await page.locator('[data-play-update]').isEnabled(),true);
    else{
     await page.evaluate(()=>{window.__playState={...window.__playState,state:'ready',message:'Update ready.'};window.__playListeners.playUpdateStateChange(window.__playState)});
     assert.match(await page.locator('[data-play-update]').textContent(),/Restart/);await page.locator('[data-play-update]').click();
     assert.equal(await page.evaluate(()=>window.__playCalls.includes('complete')),true);
     if(scenario==='restart-failure'){assert.match(await page.locator('[data-play-status]').textContent(),/continue reading/);assert.equal(await page.locator('[data-play-update]').isEnabled(),true)}
    }
   }
   await page.locator('[data-open-play]').click();assert.equal(await page.evaluate(()=>window.__playCalls.includes('store')),true);
   assert.equal(githubUpdateRequests,0);assert.deepEqual(errors,[]);await context.close();console.log('PASS: Play updater '+scenario);
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
