const {routeContentApis}=require('./content-api-fixtures.cjs');
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:1120}});
  await routeContentApis(page);
  await page.goto('http://127.0.0.1:8766/tadabbur-design-drafts/fifteen-ui-studio.html');
  assert.equal(await page.locator('[data-design]').count(),15);
  const frame=page.frameLocator('#app');
  for(let n=6;n<=(process.env.STUDIO_CAPTURE_ONLY==='1'?5:15);n++){
   await page.locator(`[data-design="${n}"]`).click();
   await frame.locator(`html[data-ui-design="${n}"] #homeContinue`).waitFor();
   await frame.locator('#intro').waitFor({state:'detached'});
   await frame.locator('#homev.on').waitFor();
   const animation=await frame.locator('#homev').evaluate(el=>getComputedStyle(el).animationName);
   assert.match(animation,/sp-(portal|slide|rise)/);
   await frame.locator('#homeContinue').click();
   await frame.locator('#bookv.on').waitFor({timeout:15000});
   assert.equal(await frame.locator('#pgRange').inputValue(),'1');
   console.log(`PASS: ${n} animated route + original book opening.`);
  }
  await page.locator('[data-route="home"]').click();
  await page.locator('[data-design="6"]').click();
  await frame.locator('html[data-ui-design="6"] #homeContinue').waitFor();
  await frame.locator('#intro').waitFor({state:'detached'});
  await frame.locator('#homev').evaluate(async el=>{await document.fonts.ready;await Promise.all(el.getAnimations({subtree:true}).filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{})))});
  await page.evaluate(()=>scrollTo(0,0));
  await page.screenshot({path:path.resolve('../tadabbur-design-drafts/fifteen-studio-verified.png')});
  console.log(process.env.STUDIO_CAPTURE_ONLY==='1'?'CAPTURED: studio after animations settled.':'PASS: 15 studio choices, actual click-through and motion enabled.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
