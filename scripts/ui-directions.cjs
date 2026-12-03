const {appOrigin}=require('./content-api-fixtures.cjs');
const {routeContentApis}=require('./content-api-fixtures.cjs');
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const output=process.env.UI_SCREENSHOT_DIR||path.resolve('docs/screenshots/ui-directions');
fs.mkdirSync(output,{recursive:true});
const exe=process.env.CHROME_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
(async()=>{
 const browser=await chromium.launch({executablePath:exe,headless:true});
 const results=[];
 try{
  for(let design=Number(process.env.UI_FIRST||1);design<=Number(process.env.UI_LAST||15);design++){
   const context=await browser.newContext({viewport:{width:393,height:852},deviceScaleFactor:2,timezoneId:'Asia/Dhaka',reducedMotion:'reduce'});
   await context.addInitScript(()=>{
    localStorage.setItem('tdb.loc',JSON.stringify({name:'Dhaka, BD',cc:'BD',lat:23.8103,lon:90.4125,tz:'Asia/Dhaka'}));
    window.__spoken=[];
    window.Capacitor={isNativePlatform:()=>false,Plugins:{ArabicSpeech:{stop:async()=>{},addListener:async()=>({}),speak:async({text})=>{window.__spoken.push(text);return{generation:window.__spoken.length}}}}};
   });
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(10000);
   await routeContentApis(page);
  const visit=async(hash)=>{await page.goto(`${appOrigin}/?design=${design}#${hash}`);await page.waitForFunction(()=>!document.querySelector('#intro'));await page.evaluate(()=>document.fonts.ready);await page.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())));await page.evaluate(()=>scrollTo(0,0));};
   const shot=async(name)=>page.screenshot({path:path.join(output,`ui-${design}-${name}.png`)});
   const noOverflow=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`Design ${design}: horizontal overflow at ${page.url()}`);
   await visit('home');await page.locator('#hTiles .tile').nth(8).waitFor();assert.equal(await page.locator('html').getAttribute('data-ui-design'),String(design));assert.equal(await page.locator('#hTiles .tile').count(),9);
   assert.equal(await page.locator('#homeBookObject canvas').evaluate(el=>el.width),660,'Home uses a real painted clone of the original cover');
   assert.equal(await page.locator('#homeBookObject [id]').count(),0,'Book preview introduces no duplicate IDs');
   await shot('home');await noOverflow();
   await page.locator('#homeContinue').click();await page.locator('#bookv.on').waitFor();assert.equal(await page.locator('#pgRange').inputValue(),'1');
   await visit('cover');await page.waitForFunction(()=>document.querySelector('#coverCv').width>0);await shot('quran');
   assert.equal(await page.locator('#cbook .arT').innerText(),'تدبر');assert.equal(await page.locator('#cbook .t h2').innerText(),'Tadabbur');
   if(process.env.UI_QUICK_ONLY==='1'){assert.deepEqual(errors,[]);console.log(`CAPTURED: design ${design} Home and Quran, with the original painted cover.`);await context.close();continue}
   await page.locator('.cover-detail summary').last().click();await page.locator('.cover-detail').last().scrollIntoViewIfNeeded();await shot('quran-source-details');
   await visit('page-14');await page.locator('[data-k="2:89"]:visible').first().click();await page.locator('#peek [data-go="tafsir"]').waitFor();
   assert.equal(await page.locator('#peek .arabic-transliteration').count(),1);await shot('verse-context');
   await page.locator('#peek [data-go="tafsir"]').click();await page.locator('[data-edition-for="tafSel"]').waitFor();await shot('tafsir');
   await page.locator('[data-edition-for="tafSel"]').click();await page.locator('.edition-filter').fill('Arabic Al-Mukhtasar');await shot('edition-picker');await page.keyboard.press('Escape');await page.locator('.edition-dialog').waitFor({state:'hidden'});
   for(let i=0;i<30&&await page.locator('#tmore button').count();i++)await page.locator('#tmore button').click();
   await page.locator('#drB').evaluate(el=>el.scrollTop=el.scrollHeight);await shot('tafsir-end');
   await visit('prayer');await page.locator('#pToday .trow').first().waitFor();assert.equal(await page.locator('#pToday .trow').count(),6);await shot('prayer');await page.locator('#pMonth').scrollIntoViewIfNeeded();await shot('prayer-month');
   await visit('hadith');await page.locator('[data-col="bukhari"]').waitFor();await shot('hadith');await page.locator('[data-col="bukhari"]').click();await shot('hadith-books');
   await visit('hadith-bukhari-1');await page.locator('[data-hd]').first().waitFor();await shot('hadith-list');await page.locator('[data-hd]').first().click();await page.locator('#drB .arabic-tools').waitFor();await shot('hadith-detail');
   await page.locator('#drB .arabic-tools').getByRole('button',{name:'Listen to Arabic',exact:true}).first().click();await page.waitForFunction(()=>window.__spoken.length>0);assert.equal(await page.locator('#drB .src .arabic-tools,#drB .hadith-meta .arabic-tools').count(),0);
   await page.locator('#drB').evaluate(el=>el.scrollTop=el.scrollHeight);await shot('hadith-detail-end');
   await visit('duas');await page.locator('#dlist button').first().waitFor();await shot('duas');await visit('duas-27');await page.locator('.dua').first().waitFor();await shot('dua-chapter');await page.locator('.dua').last().scrollIntoViewIfNeeded();await shot('dua-chapter-end');
   for(const route of ['tasbih','qibla','calendar','names','explained','notifications','about']){
    await visit(route);
    if(route==='about')await page.locator('#aboutBody .companion-details').first().waitFor();
    if(route==='names')await page.locator('.nm99').first().waitFor();
    await shot(route);await noOverflow();
    if(route==='tasbih'){assert.equal(await page.locator('#tasBody .arabic-tools').count(),0);const n=Number(await page.locator('#tbC').innerText());await page.locator('#tbBtn').click();assert.equal(Number(await page.locator('#tbC').innerText()),n+1)}
    if(route==='notifications')assert.equal(await page.locator('[data-reminder]:checked').count(),4);
    if(route==='about'){await page.locator('#aboutBody .companion-details').last().locator('summary').click();await page.locator('#aboutBody .companion-details').last().scrollIntoViewIfNeeded();await shot('license-detail-end')}
   }
   for(const width of [320,360,620,1280]){
    await page.setViewportSize({width,height:852});await visit('home');await noOverflow();await visit('hadith');await page.locator('[data-col="bukhari"]').waitFor();await noOverflow();
   }
   assert.deepEqual(errors,[],`Design ${design}: no page errors`);
   results.push({design,innerPages:'passed',widths:[320,360,393,620,1280],errors});
   console.log(`PASS: design ${design}, Home + original book + reader + source picker + all tools + deep hadith/tafsir/dua/license pages.`);
   await context.close();
  }
  fs.writeFileSync(path.join(output,'ui-directions-results.json'),JSON.stringify(results,null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
