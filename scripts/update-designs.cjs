const {appOrigin}=require('./content-api-fixtures.cjs');
const {routeContentApis}=require('./content-api-fixtures.cjs');
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const output=process.env.UI_SCREENSHOT_DIR||'D:/LOCO/tadabbur-design-drafts';fs.mkdirSync(output,{recursive:true});
const names=['Bell','Crescent','Lantern','Portal','Minaret','Prism','Scroll','Ripples','Constellation','Horizon'];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:393,height:852},reducedMotion:'reduce'}),errors=[];page.on('pageerror',error=>errors.push(error.message));page.setDefaultTimeout(15000);
  await page.route('https://api.github.com/**',route=>route.fulfill({status:404,json:{message:'No published release'}}));
  await routeContentApis(page);
  const visit=async(theme='light')=>{await page.goto(appOrigin+'/?preview-theme='+theme+'#about');await page.waitForFunction(()=>!document.querySelector('#intro'));await page.locator('.update-design-open').waitFor({state:'attached'});await page.evaluate(()=>document.fonts.ready)};
  const open=async()=>{if(await page.locator('#pop').isHidden())await page.locator('#setBtn').click();await page.locator('.update-design-open').click();await page.locator('.update-design-picker[open]').waitFor()};
  await visit();
  for(const width of [320,393]){
   await page.setViewportSize({width,height:852});
   for(let id=1;id<=10;id++){
    await open();assert.equal(await page.locator('[data-update-style]').count(),10);assert.ok(await page.locator('.update-design-picker').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await page.locator('[data-update-style="'+id+'"]').click();await page.locator('.app-update-dialog[open]').waitFor();assert.equal(await page.locator('.update-design-picker[open]').count(),0);
    assert.equal(await page.locator('.app-update-dialog').getAttribute('data-update-design'),String(id));assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('tdb.update.design'))),id);
    assert.match(await page.locator('.update-eyebrow').innerText(),/DESIGN PREVIEW/);assert.match(await page.locator('.update-source').innerText(),/does not install/);
    assert.ok(await page.locator('.app-update-dialog').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Modal fits '+width+'px style'+id);
    assert.ok(await page.locator('.update-version-track').evaluate(el=>[...el.querySelectorAll('b')].every(text=>text.getBoundingClientRect().left>=el.getBoundingClientRect().left&&text.getBoundingClientRect().right<=el.getBoundingClientRect().right)),'Version labels fit inside track');
    assert.equal(await page.locator('.update-object').evaluate(el=>getComputedStyle(el).animationName),'none','Reduced motion');
    assert.equal(await page.locator('#updateLink').evaluate(el=>el===document.activeElement),true);
    const url=page.url();await page.locator('#updateLink').click();assert.equal(page.url(),url,'Preview does not navigate');
    if(width===393){await page.screenshot({path:path.join(output,`update-design-${id}.png`)});}
    else if([1,5,7,10].includes(id))await page.screenshot({path:path.join(output,`update-design-320-${id}.png`)});
    await page.keyboard.press('Escape');await page.locator('.app-update-dialog').waitFor({state:'hidden'});
    assert.equal(await page.locator('.update-design-open').evaluate(el=>el===document.activeElement),true,'Preview returns focus to Settings');
   }
   console.log('PASS:10 update designs selected, previewed and persisted at '+width+'px; reducedmotion, fit, safe preview and focus return.');
  }
  await page.reload();await page.locator('.update-design-open').waitFor({state:'attached'});assert.equal(await page.evaluate(()=>TadabburUpdates.getDesign()),10,'Style survives reload');
  for(const theme of ['dark','light']){
   await page.setViewportSize({width:1280,height:852});await visit(theme);await open();await page.screenshot({path:path.join(output,`update-design-picker-${theme}.png`)});await page.keyboard.press('Escape');
   for(const id of [2,5,7,9,10]){await page.evaluate(value=>TadabburUpdates.preview(value),id);await page.locator('.app-update-dialog[open]').waitFor();assert.ok(await page.locator('.app-update-dialog').evaluate(el=>el.scrollWidth<=el.clientWidth+1));await page.screenshot({path:path.join(output,`update-design-wide-${theme}-${id}.png`)});await page.keyboard.press('Escape');await page.locator('.app-update-dialog').waitFor({state:'hidden'})}
  }
  await page.emulateMedia({reducedMotion:'no-preference'});await page.setViewportSize({width:320,height:640});const motions=[];
  for(let id=1;id<=10;id++){await page.evaluate(value=>TadabburUpdates.preview(value),id);await page.locator('.app-update-dialog[open]').waitFor();motions.push(await page.locator('.update-object').evaluate(el=>getComputedStyle(el).animationName));await page.locator('.app-update-dialog').evaluate(async el=>Promise.all(el.getAnimations({subtree:true}).filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{}))));assert.ok(await page.locator('.app-update-dialog').evaluate(el=>el.scrollWidth<=el.clientWidth+1));assert.ok(await page.locator('.update-object').evaluate(el=>el.getAnimations().every(a=>a.playState!=='running')),'Icon settles');await page.keyboard.press('Escape');await page.locator('.app-update-dialog').waitFor({state:'hidden'})}
  assert.equal(new Set(motions).size,10,'Each icon has its own motion');assert.deepEqual(errors,[]);
  const board=await browser.newPage({viewport:{width:1200,height:1120},deviceScaleFactor:1});
  await board.setContent('<style>*{box-sizing:border-box}body{margin:0;padding:25px;background:#100e1c;color:#eee9fc;font:14px system-ui}h1{margin:0 0 8px;font-size:25px}p{margin:0 0 20px;color:#bbb0d0}main{display:grid;grid-template-columns:repeat(5,1fr);gap:18px}article{min-width:0}img{width:100%;display:block;border-radius:14px}b{display:block;padding:8px 0 15px;font-size:12px}</style><h1>Tadabbur · Ten update styles</h1><p>Design previews · violet and gold · no update installation</p><main>'+names.map((name,index)=>'<article><img src="data:image/png;base64,'+fs.readFileSync(path.join(output,`update-design-${index+1}.png`)).toString('base64')+'"><b>'+String(index+1).padStart(2,'0')+' · '+name+'</b></article>').join('')+'</main>');
  await board.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())));await board.screenshot({path:path.join(output,'update-designs-contact-board.png'),fullPage:true});
  console.log('PASS: persistence after reload,1280px light/dark,10distinct finiteiconmotions at320×640,10phonecaptures andcontactboard; no runtime errors.');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
