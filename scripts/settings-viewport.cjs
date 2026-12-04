const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const {appOrigin,routeContentApis}=require('./content-api-fixtures.cjs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:393,height:700},reducedMotion:'reduce'});await routeContentApis(page);
  await page.goto(appOrigin+'/');await page.waitForFunction(()=>!document.querySelector('#intro'));
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  for(const size of [{width:320,height:568},{width:393,height:700},{width:844,height:390},{width:900,height:500},{width:980,height:390},{width:981,height:390},{width:1280,height:800}]){
   await page.setViewportSize(size);
   for(let design=1;design<=15;design++){
    await page.evaluate(design=>TadabburDesign.set(design),design);
    if(await page.locator('#pop').isHidden())await page.locator('#setBtn').click();
    const bounds=await page.locator('#pop').evaluate(el=>{const r=el.getBoundingClientRect(),dock=document.querySelector('#dock').getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,height:el.clientHeight,scroll:el.scrollHeight,dockTop:dock.top,width:innerWidth,viewport:innerHeight,scrollbar:getComputedStyle(el).scrollbarWidth}});
    assert.ok(bounds.left>=0&&bounds.right<=bounds.width+1&&bounds.top>=0&&bounds.bottom<=bounds.viewport,JSON.stringify({size,design,bounds}));
    if(size.width<=980)assert.ok(bounds.bottom<=bounds.dockTop,JSON.stringify({size,design,bounds}));
    assert.equal(bounds.scrollbar,'none');
    await page.locator('#pop').evaluate(el=>el.scrollTop=el.scrollHeight);
    const end=await page.locator('#pop').evaluate(el=>{const button=[...el.querySelectorAll('button')].at(-1),r=button.getBoundingClientRect(),p=el.getBoundingClientRect();return {buttonTop:r.top,panelTop:p.top,buttonBottom:r.bottom,panelBottom:p.bottom,atEnd:el.scrollTop+el.clientHeight>=el.scrollHeight-2}});
    assert.ok(end.atEnd&&end.buttonTop>=end.panelTop&&end.buttonBottom<=end.panelBottom+1,JSON.stringify(end));
    await page.locator('#setBtn').click();
   }
   console.log('PASS: settings stays in bounds and end controls are reachable for all 15 themes at '+size.width+'x'+size.height);
  }
  await page.setViewportSize({width:393,height:852});await page.locator('#setBtn').click();await page.setViewportSize({width:844,height:390});
  assert.ok(await page.locator('#pop').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight),'Resizing an open panel keeps it on screen');
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
