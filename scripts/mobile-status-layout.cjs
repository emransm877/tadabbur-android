const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {appOrigin,routeContentApis}=require('./content-api-fixtures.cjs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:393,height:700},reducedMotion:'reduce'});await routeContentApis(page);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(appOrigin+'/');await page.waitForFunction(()=>!document.querySelector('#intro'));
  const state=(kind,p='test-layout')=>page.evaluate(({kind,p})=>document.dispatchEvent(new CustomEvent('tadabbur-content-state',{detail:{state:kind,path:p}})),{kind,p});
  const status=page.locator('#contentStatus');
  await page.waitForFunction(()=>document.querySelector('#contentStatus').hidden);
  await state('loading');await page.waitForTimeout(80);assert.ok(await status.isHidden(),'Fast requests do not flash');await state('success');await page.waitForTimeout(220);assert.ok(await status.isHidden());
  await state('loading');await status.waitFor({state:'visible'});assert.equal(await status.locator('.content-network-message').textContent(),'Loading content…');assert.ok(await status.locator('button').isHidden());
  await state('success');await page.waitForTimeout(400);assert.ok(await status.isHidden(),'Idle status disappears');
  await state('error');await status.waitFor({state:'visible'});
  for(const size of [{width:320,height:568},{width:393,height:700},{width:844,height:390},{width:980,height:390},{width:1280,height:800}]){
   await page.setViewportSize(size);
   for(let design=1;design<=15;design++){
    await page.evaluate(d=>TadabburDesign.set(d),design);
    const bounds=await status.evaluate(el=>{const r=el.getBoundingClientRect(),stage=el.parentElement,view=stage.querySelector('.view.on'),v=view.getBoundingClientRect(),b=el.querySelector('button').getBoundingClientRect();return {x:r.x,right:r.right,top:r.top,bottom:r.bottom,viewTop:v.top,width:innerWidth,button:{w:b.width,h:b.height},position:getComputedStyle(el).position,parent:stage.id}});
    assert.equal(bounds.parent,'stage');assert.equal(bounds.position,'relative');assert.ok(bounds.x>=0&&bounds.right<=bounds.width+1&&bounds.bottom<=bounds.viewTop+1,JSON.stringify({size,design,bounds}));assert.ok(bounds.button.w>=44&&bounds.button.h>=44);
    if(await page.locator('#pop').isHidden())await page.locator('#setBtn').click();
    await page.locator('#pop').evaluate(el=>el.scrollTop=el.scrollHeight);
    const menu=await page.locator('#pop .companion-menu-links').evaluate(el=>{const r=el.getBoundingClientRect(),p=el.closest('#pop').getBoundingClientRect();return {top:r.top,bottom:r.bottom,pTop:p.top,pBottom:p.bottom,gap:getComputedStyle(el).gap,buttons:[...el.querySelectorAll('button')].map(b=>{const x=b.getBoundingClientRect();return {x:x.x,y:x.y,w:x.width,h:x.height,text:b.textContent.trim()}})}});
    assert.equal(menu.buttons.length,2);assert.equal(menu.gap,'10px');assert.ok(menu.top>=menu.pTop&&menu.bottom<=menu.pBottom+1,JSON.stringify(menu));
    for(const b of menu.buttons)assert.ok(b.w>=44&&b.h>=44,JSON.stringify(menu));
    assert.ok(Math.abs(menu.buttons[0].w-menu.buttons[1].w)<=1);assert.match(menu.buttons[0].text,/Reminders/);assert.match(menu.buttons[1].text,/About.*licenses/i);
    if(size.width===320)assert.ok(menu.buttons[1].y>=menu.buttons[0].y+menu.buttons[0].h+9);else assert.equal(menu.buttons[0].y,menu.buttons[1].y);
    await page.locator('#setBtn').click();
   }
   console.log(`PASS: status and settings footer, 15 themes at ${size.width}x${size.height}`);
  }
  await page.setViewportSize({width:393,height:700});await page.evaluate(()=>{window.TadabburRetryContent=paths=>new Promise(resolve=>{window.__statusRetry={paths,resolve}})});
  await status.locator('button').click();assert.equal(await status.locator('.content-network-message').textContent(),'Retrying content…');assert.ok(await status.locator('button').isDisabled());
  assert.deepEqual(await page.evaluate(()=>window.__statusRetry.paths),['test-layout']);await state('loading');await state('success');await page.evaluate(()=>window.__statusRetry.resolve());await page.waitForTimeout(400);assert.ok(await status.isHidden());
  await state('error');await page.setViewportSize({width:844,height:390});assert.ok(await status.evaluate(el=>el.getBoundingClientRect().right<=visualViewport.width+1));
  const out=process.env.TADABBUR_TEST_SCREENSHOTS;if(out){fs.mkdirSync(out,{recursive:true});await page.setViewportSize({width:393,height:700});await page.screenshot({path:path.join(out,'mobile-content-error.png')});await page.locator('#setBtn').click();await page.locator('#pop').evaluate(el=>el.scrollTop=el.scrollHeight);await page.screenshot({path:path.join(out,'mobile-settings-footer.png')});await page.locator('#setBtn').click();await state('loading');await page.screenshot({path:path.join(out,'mobile-content-loading.png')});await state('success')}
  assert.deepEqual(errors,[]);console.log('PASS: delayed loading, idle cleanup, retry state, resize, no browser errors');
  const recovery=await browser.newContext({viewport:{width:393,height:700},reducedMotion:'reduce'});await routeContentApis(recovery);let blocked=true;
  await recovery.route(/^https:\/\//,route=>blocked&&(/raw\.githubusercontent\.com\/emransm877|cdn\.jsdelivr\.net\/gh\/emransm877|api\.alquran\.cloud/.test(route.request().url()))?route.abort():route.fallback());
  const offline=await recovery.newPage();await offline.goto(appOrigin+'/#home');await offline.waitForFunction(()=>!document.querySelector('#intro'));await offline.locator('.content-network-error:visible').waitFor();
  const hash=new URL(offline.url()).hash;await offline.evaluate(()=>window.__sameStatusWindow=true);blocked=false;await offline.locator('#contentStatus button').click();await offline.locator('#vday .q').waitFor();await offline.locator('#contentStatus').waitFor({state:'hidden'});
  assert.equal(await offline.evaluate(()=>window.__sameStatusWindow),true);assert.equal(new URL(offline.url()).hash,hash);assert.equal(await offline.locator('#intro').count(),0);await recovery.close();console.log('PASS: actual content-provider failure and in-place recovery preserve current screen');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
