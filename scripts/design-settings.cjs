const {appOrigin}=require('./content-api-fixtures.cjs');
const {routeContentApis}=require('./content-api-fixtures.cjs');
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const output=process.env.UI_SCREENSHOT_DIR||'D:/LOCO/tadabbur-design-drafts';fs.mkdirSync(output,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:393,height:852},reducedMotion:'reduce'}),errors=[];page.on('pageerror',error=>errors.push(error.message));page.setDefaultTimeout(15000);
  await page.route('https://api.github.com/**',route=>route.fulfill({status:404,json:{message:'No release'}}));
  await page.addInitScript(()=>{localStorage.setItem('tdb.loc',JSON.stringify({name:'Dhaka, BD',cc:'BD',lat:23.8103,lon:90.4125,tz:'Asia/Dhaka'}))});
  await routeContentApis(page);
  const visit=async(route='home',query='')=>{await page.goto(appOrigin+'/'+query+'#'+route);await page.waitForFunction(()=>!document.querySelector('#intro'));await page.evaluate(()=>document.fonts.ready)};
  const open=async()=>{if(await page.locator('#pop').isHidden())await page.locator('#setBtn').click();await page.locator('.design-settings-open').click();await page.locator('.design-settings-dialog[open]').waitFor()};
  const noOverflow=async(selector='html')=>assert.ok(await page.locator(selector).evaluate(el=>el.scrollWidth<=el.clientWidth+1),selector+' fits width');
  await visit();assert.equal(await page.locator('html').getAttribute('data-ui-design'),'1');
  await page.evaluate(()=>window.__themeReviewSentinel=42);
  for(const width of [320,393,1280]){
   await page.setViewportSize({width,height:852});
   for(let design=1;design<=15;design++){
    await open();assert.equal(await page.locator('[data-design-choice]').count(),15);await noOverflow('.design-settings-dialog');
    await page.locator('[data-design-choice="'+design+'"]').click();
    assert.equal(await page.locator('html').getAttribute('data-ui-design'),String(design));assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('tdb.design'))),design);
    assert.equal(await page.locator('html').getAttribute('data-future-ui'),design>=6?'true':null);
    assert.equal(await page.locator('[data-design-choice="'+design+'"]').getAttribute('aria-checked'),'true');
    assert.equal(await page.evaluate(()=>window.__themeReviewSentinel),42,'Theme applies without reloading');
    if([1,6,15].includes(design))await page.screenshot({path:path.join(output,`themes-${width}-${design}.png`)});
    await page.locator('.design-settings-done').click();assert.equal(await page.locator('.design-settings-open').evaluate(el=>el===document.activeElement),true);
    await page.locator('#setBtn').click();await noOverflow();
    assert.ok(await page.locator('#homeBookObject canvas').evaluate(el=>el.width>=330&&el.getContext('2d').getImageData(el.width/2,el.height/2,1,1).data[3]>0),'Original painted cover remains intact');
   }
   console.log('PASS: all15 theme selections at '+width+'px, CSS previews fit, no reload, persistence and original cover.');
  }
  await open();await page.keyboard.press('Home');assert.equal(await page.locator('html').getAttribute('data-ui-design'),'1');await page.keyboard.press('ArrowLeft');assert.equal(await page.locator('html').getAttribute('data-ui-design'),'15');await page.keyboard.press('Escape');assert.equal(await page.locator('.design-settings-open').evaluate(el=>el===document.activeElement),true);
  await page.locator('#setBtn').click();await visit('hadith-abudawud-2','?design=6');assert.equal(await page.locator('html').getAttribute('data-ui-design'),'6');assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('tdb.design'))),15,'Preview does not overwrite saved theme');
  await open();await page.locator('[data-design-choice="3"]').click();assert.equal(new URL(page.url()).searchParams.has('design'),false);assert.equal(new URL(page.url()).hash,'#hadith-abudawud-2');await page.keyboard.press('Escape');await page.locator('#setBtn').click();await page.reload();await page.locator('[data-hd="abudawud:392"]').waitFor();assert.equal(await page.locator('html').getAttribute('data-ui-design'),'3','Saved choice survives reload');
  for(const theme of ['light','dark']){
   await page.setViewportSize({width:320,height:852});
   for(const design of [1,6,10,15]){
    await visit('hadith-abudawud-2','?preview-theme='+theme);await page.evaluate(value=>TadabburDesign.set(value),design);
    await page.locator('[data-hd="abudawud:392"]').click();await page.locator('#drB .hadith-language').waitFor();await noOverflow('#drB');await page.locator('#drB').evaluate(el=>el.scrollTop=el.scrollHeight);await noOverflow('#drB');
    await page.screenshot({path:path.join(output,`theme-deep-${theme}-${design}.png`)});await visit('duas-27');await page.locator('.dua').last().waitFor({state:'attached'});await page.evaluate(()=>TadabburDuas.reveal(Number(document.querySelector('.dua:last-of-type').id.replace('dua-',''))));await page.locator('.dua').last().scrollIntoViewIfNeeded();await noOverflow();
   }
   await open();await page.locator('[data-design-choice="15"]').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(output,`themes-320-${theme}-end.png`)});await page.keyboard.press('Escape');
  }
  assert.deepEqual(errors,[]);console.log('PASS: keyboard selection/Escape/focus, URL preview override, saved reload, representative deep Hadith/dua light+dark at320px, no page errors.');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
