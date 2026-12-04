const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {appOrigin,routeContentApis}=require('./content-api-fixtures.cjs');
const endpoint='https://api.github.com/repos/emransm877/tadabbur-android/releases/latest';
const output=process.env.UI_SCREENSHOT_DIR||'docs/reviews/release-previews';fs.mkdirSync(output,{recursive:true});
const releaseFor=tag=>({tag_name:tag,draft:false,prerelease:false,body:'A newer signed Tadabbur is ready. <img src=x onerror=alert(1)>',html_url:'https://malicious.invalid/ignored',assets:[{name:'Tadabbur-'+tag.slice(1)+'.apk',state:'uploaded',size:1234,browser_download_url:'https://github.com/emransm877/tadabbur-android/releases/download/'+tag+'/Tadabbur-'+tag.slice(1)+'.apk'}]});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  for(const test of [
   {name:'required',current:'1.0.2',release:releaseFor('v1.1.0'),required:true},
   {name:'existing-dialog',current:'1.0.2',release:releaseFor('v1.1.0'),required:true,otherDialog:true},
   {name:'current',current:'1.1.0',release:releaseFor('v1.1.0')},
   {name:'newer-installed',current:'1.2.0',release:releaseFor('v1.1.0')},
   {name:'missing-apk',current:'1.0.2',release:{...releaseFor('v1.1.0'),assets:[]},state:'preparing'},
   {name:'untrusted-host',current:'1.0.2',release:{...releaseFor('v1.1.0'),assets:[{...releaseFor('v1.1.0').assets[0],browser_download_url:'https://malicious.invalid/app.apk'}]},state:'preparing'},
   {name:'wrong-repository',current:'1.0.2',release:{...releaseFor('v1.1.0'),assets:[{...releaseFor('v1.1.0').assets[0],browser_download_url:'https://github.com/other/repo/releases/download/v1.1.0/Tadabbur-1.1.0.apk'}]},state:'preparing'},
   {name:'wrong-tag',current:'1.0.2',release:{...releaseFor('v1.1.0'),assets:[{...releaseFor('v1.1.0').assets[0],browser_download_url:'https://github.com/emransm877/tadabbur-android/releases/download/v9.0.0/Tadabbur-1.1.0.apk'}]},state:'preparing'},
   {name:'prerelease',current:'1.0.2',release:{...releaseFor('v1.1.0'),prerelease:true},state:'unavailable'},
   {name:'offline',current:'1.0.2',offline:true,state:'error'},
   {name:'rate-limit',current:'1.0.2',limited:true,state:'error'},
   {name:'resume',current:'1.1.0',release:releaseFor('v1.1.0'),resume:true}
  ]){
   console.log('Checking: '+test.name);
   const context=await browser.newContext({viewport:{width:393,height:852},reducedMotion:'reduce'});
   await context.addInitScript(({version,otherDialog})=>{
    localStorage.setItem('tdb.pron','"off"');localStorage.setItem('tdb.hlang','"en"');
    localStorage.setItem('tdb.update.dismissed',JSON.stringify({tag:'v1.1.0',at:Date.now()}));
    window.__appListeners={};window.Capacitor={isNativePlatform:()=>true,Plugins:{App:{getInfo:async()=>({version}),addListener:async(name,callback)=>{const previous=window.__appListeners[name];const listener=event=>{previous?.(event);callback(event)};window.__appListeners[name]=listener;return{remove:async()=>{if(window.__appListeners[name]===listener)window.__appListeners[name]=previous}}}}}};
    if(otherDialog)addEventListener('DOMContentLoaded',()=>{const other=document.createElement('dialog');other.id='otherDialog';other.textContent='Another app panel';document.body.append(other);other.showModal()});
   },{version:test.current,otherDialog:test.otherDialog});
   const page=await context.newPage(),errors=[];page.on('pageerror',error=>{errors.push(error.message);console.error('Browser:',error.message)});
   await routeContentApis(page);await context.route('https://raw.githubusercontent.com/emransm877/tadabbur-android/main/www/data/latest-release.json',route=>route.fulfill({status:404,json:{message:'No fallback in this fixture'}}));
   await context.route('https://api.alquran.cloud/**',route=>route.fulfill({status:503,json:{message:'Pronunciation provider intentionally disabled in updater tests'}}));
   let calls=0;
   await page.route(endpoint,route=>{calls++;return test.offline?route.abort():test.notFound?route.fulfill({status:404,json:{message:'No release'}}):test.limited?route.fulfill({status:429,headers:{'retry-after':'600'},json:{message:'rate limit'}}):route.fulfill({status:200,json:test.release})});
   await page.goto(appOrigin+'/#about');await page.waitForFunction(()=>!document.querySelector('#intro'));
   await page.waitForFunction(()=>Boolean(window.TadabburUpdates));await page.evaluate(()=>{if(typeof go==='function')go('about')});
   try{await page.locator('[data-update-status]').waitFor()}catch(error){console.error(await page.evaluate(()=>({url:location.href,body:document.body.innerText.slice(0,900),about:document.querySelector('#aboutBody')?.innerHTML.slice(0,500)})));throw error}
   await page.waitForFunction(()=>document.querySelector('[data-update-status]')?.dataset.state!=='checking');
   if(test.resume){
    test.release=releaseFor('v1.1.1');
    await page.evaluate(()=>{const cache=JSON.parse(localStorage.getItem('tdb.update.release'));cache.checkedAt=0;localStorage.setItem('tdb.update.release',JSON.stringify(cache));window.__appListeners.appStateChange({isActive:true})});
    await page.locator('.app-update-dialog[data-update-required="true"][open]').waitFor();
    assert.equal(await page.locator('#updateTo').textContent(),'1.1.1');assert.equal(calls,2);
    test.release=releaseFor('v1.1.2');
    await page.evaluate(()=>{const cache=JSON.parse(localStorage.getItem('tdb.update.release'));cache.checkedAt=0;localStorage.setItem('tdb.update.release',JSON.stringify(cache));window.__appListeners.appStateChange({isActive:true})});
    await page.waitForFunction(()=>document.querySelector('#updateTo').textContent==='1.1.2');
    assert.equal(await page.locator('#updateLink').getAttribute('href'),test.release.assets[0].browser_download_url);
    test.release={...releaseFor('v1.1.2'),assets:[]};await page.evaluate(()=>TadabburUpdates.check(true));
    assert.equal(await page.locator('.app-update-dialog[open]').count(),0);assert.equal(await page.evaluate(()=>TadabburUpdates.isRequired()),false);
    test.release=releaseFor('v1.1.2');await page.evaluate(()=>TadabburUpdates.check(true));
    await page.locator('.app-update-dialog[open]').waitFor();
    test.release=releaseFor('v1.1.0');await page.evaluate(()=>TadabburUpdates.check(true));
    assert.equal(await page.locator('.app-update-dialog[open]').count(),0);
    test.release=releaseFor('v1.1.2');await page.evaluate(()=>TadabburUpdates.check(true));
    await page.locator('.app-update-dialog[open]').waitFor();
    test.notFound=true;await page.evaluate(()=>TadabburUpdates.check(true));assert.equal(await page.locator('.app-update-dialog[open]').count(),0);
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('tdb.update.release'))),null);
    const before404=calls;await page.evaluate(()=>TadabburUpdates.check(false));assert.equal(calls,before404+1);assert.equal(await page.locator('.app-update-dialog[open]').count(),0,'Withdrawn release is not resurrected from cache');
    test.notFound=false;test.release=releaseFor('v1.1.2');await page.evaluate(()=>TadabburUpdates.check(true));await page.locator('.app-update-dialog[open]').waitFor();
    test.release={...releaseFor('v1.1.2'),prerelease:true};await page.evaluate(()=>TadabburUpdates.check(true));assert.equal(await page.locator('.app-update-dialog[open]').count(),0);
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('tdb.update.release'))),null);
    const beforeInvalid=calls;await page.evaluate(()=>TadabburUpdates.check(false));assert.equal(calls,beforeInvalid+1);assert.equal(await page.locator('.app-update-dialog[open]').count(),0);
   }else if(test.required){
    await page.locator('.app-update-dialog[data-update-required="true"][open]').waitFor();
    assert.equal(await page.locator('#updateTitle').textContent(),'Update required');
    assert.equal(await page.locator('#updateFrom').textContent(),test.current);
    assert.equal(await page.locator('#updateLink').getAttribute('href'),test.release.assets[0].browser_download_url);
    assert.equal(await page.locator('#updateNotes img').count(),0);
    assert.equal(await page.locator('.update-close').isVisible(),false);assert.equal(await page.locator('.update-later').isVisible(),false);
    assert.equal(await page.evaluate(()=>TadabburUpdates.close()),false);
    await page.keyboard.press('Escape');assert.equal(await page.locator('.app-update-dialog[open]').count(),1);
    await page.mouse.click(2,2);assert.equal(await page.locator('.app-update-dialog[open]').count(),1);
    await page.evaluate(()=>window.__appListeners.backButton?.());assert.equal(await page.locator('.app-update-dialog[open]').count(),1);
    await page.evaluate(()=>{location.hash='#home'});await page.waitForTimeout(100);assert.equal(await page.locator('.app-update-dialog[open]').count(),1);
    await page.evaluate(()=>TadabburUpdates.preview(7));assert.equal(await page.locator('#updateTitle').textContent(),'Update required');
    if(test.otherDialog)assert.equal(await page.locator('#otherDialog[open]').count(),0);
    await context.route('https://github.com/**/releases/download/**',route=>route.fulfill({status:200,contentType:'text/plain',body:'Test download destination'}));
    const opened=context.waitForEvent('page');await page.locator('#updateLink').click();const popup=await opened;await popup.waitForLoadState();
    assert.equal(popup.url(),test.release.assets[0].browser_download_url);assert.equal(await page.locator('.app-update-dialog[open]').count(),1);await popup.close();
    if(test.name==='required')await page.screenshot({path:path.join(output,'required-update-phone.png')});
   }else{
    assert.equal(await page.locator('.app-update-dialog[open]').count(),0);
    assert.equal(await page.locator('[data-update-status]').getAttribute('data-state'),test.state||'current');
    if(test.name==='current'){
     await page.evaluate(()=>TadabburUpdates.preview(3));await page.keyboard.press('Escape');assert.equal(await page.locator('.app-update-dialog[open]').count(),0);
    }
   }
   assert.deepEqual(errors,[]);await context.close();console.log('PASS: '+test.name);
  }
  const context=await browser.newContext({viewport:{width:393,height:852},reducedMotion:'no-preference'});
  await context.addInitScript(()=>{localStorage.setItem('tdb.pron','"off"');localStorage.setItem('tdb.hlang','"en"');window.Capacitor={isNativePlatform:()=>true,Plugins:{App:{getInfo:async()=>({version:'1.1.0'}),addListener:async()=>({remove:async()=>{}})}}}});
  const page=await context.newPage();await routeContentApis(page);await context.route('https://raw.githubusercontent.com/emransm877/tadabbur-android/main/www/data/latest-release.json',route=>route.fulfill({status:404,json:{message:'No fallback in this fixture'}}));
  await context.route('https://api.alquran.cloud/**',route=>route.fulfill({status:503,json:{message:'Pronunciation disabled in updater test'}}));
  let pending=false,respond,arrived;let next=releaseFor('v1.1.0');
  await page.route(endpoint,async route=>{if(pending)await new Promise(resolve=>{respond=resolve;arrived()});await route.fulfill({status:200,json:next})});
  await page.goto(appOrigin+'/#about');await page.waitForFunction(()=>!document.querySelector('#intro'));
  await page.waitForFunction(()=>Boolean(window.TadabburUpdates));await page.evaluate(()=>{if(typeof go==='function')go('about')});
  await page.waitForFunction(()=>document.querySelector('[data-update-status]')?.dataset.state==='current');
  await page.evaluate(()=>TadabburUpdates.preview(2));
  const reached=new Promise(resolve=>arrived=resolve);pending=true;next=releaseFor('v1.2.0');
  await page.evaluate(()=>{TadabburUpdates.check(true)});await reached;
  await page.evaluate(()=>TadabburUpdates.close());respond();
  await page.locator('.app-update-dialog[data-update-required="true"][open]').waitFor();
  await page.waitForTimeout(300);assert.equal(await page.locator('.app-update-dialog[open]').count(),1,'Stale preview animation cannot dismiss required update');
  assert.equal(await page.locator('#updateTo').textContent(),'1.2.0');
  await context.close();console.log('PASS: required notice survives a pending preview close animation with normal motion.');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
