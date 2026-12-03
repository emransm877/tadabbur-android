const {appOrigin}=require('./content-api-fixtures.cjs');
const {routeContentApis}=require('./content-api-fixtures.cjs');
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const output='D:/LOCO/tadabbur-design-drafts/opening-fix';fs.mkdirSync(output,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try{
  for(const scenario of [{width:393,design:1},{width:393,design:6},{width:1280,design:1},{width:393,design:15,motion:'reduce'}]){
   const context=await browser.newContext({viewport:{width:scenario.width,height:852},reducedMotion:scenario.motion||'no-preference'});
   await context.addInitScript(()=>{localStorage.setItem('tdb.page','106');localStorage.setItem('tdb.tr','"off"')});
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await routeContentApis(page);
  await page.goto(`${appOrigin}/?design=${scenario.design}#home`);
   await page.waitForFunction(()=>!document.querySelector('#intro'));
   await page.locator('#homeContinue').scrollIntoViewIfNeeded();await page.evaluate(()=>document.fonts.ready);
   await page.evaluate(()=>{
    window.__flightFrames=[];window.__flightStart=performance.now();
    const sample=()=>{const flight=document.querySelector('.mushaf-flight');window.__flightFrames.push({t:performance.now()-window.__flightStart,flight:!!flight,cover:document.querySelector('#cover').classList.contains('on'),content:flight?.querySelectorAll('[data-k]').length||0});if(performance.now()-window.__flightStart<1000)requestAnimationFrame(sample)};
    requestAnimationFrame(sample);
   });
   await page.locator('#homeContinue').click();
   if(!scenario.motion){
    await page.locator('.mushaf-flight [data-k]').first().waitFor();
    await page.screenshot({path:`${output}/${scenario.width}-${scenario.design}-moving.png`});
    assert.equal(await page.locator('.mushaf-flight').count(),1);
    assert.ok(await page.locator('.mushaf-flight canvas').evaluate(canvas=>canvas.width>0&&canvas.getContext('2d').getImageData(canvas.width/2,canvas.height/2,1,1).data[3]>0),'Original cover artwork survives the flight');
    await page.evaluate(()=>document.querySelector('#homeContinue').click());
    assert.equal(await page.locator('.mushaf-flight').count(),1,'Repeated taps do not stack transitions');
   }
   await page.waitForFunction(()=>document.querySelector('#bookv').classList.contains('on')&&!document.querySelector('.mushaf-flight')&&!document.documentElement.classList.contains('mushaf-opening'));
   assert.equal(await page.locator('#pgRange').inputValue(),'106');
   assert.ok(await page.locator('#pgR [data-k]').count()>0);
   await page.screenshot({path:`${output}/${scenario.width}-${scenario.design}-reader.png`});
   const frames=await page.evaluate(()=>window.__flightFrames);
   assert.ok(frames.every(f=>!f.cover),'Home goes directly into the reader without a cover screen');
   assert.ok(frames.filter(f=>f.flight).every(f=>f.content>0),'Every rendered flight frame contains the actual Arabic page');
   if(!scenario.motion){const moving=frames.filter(f=>f.flight);assert.ok(moving.length>0);const ms=moving.at(-1).t-moving[0].t;assert.ok(ms<700,`No long blank hold: ${ms}ms`);console.log(`PASS: ${scenario.width}px design ${scenario.design}, saved page 106, continuous flight ${Math.round(ms)}ms, no empty frame.`)}
   assert.deepEqual(errors,[]);await context.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
