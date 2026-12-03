const {appOrigin}=require('./content-api-fixtures.cjs');
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs');
assert.equal(fs.readFileSync('www/privacy.html','utf8'),fs.readFileSync('docs/release/privacy-policy.html','utf8'));
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try{
  const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  for(const width of [320,1280]){
   await page.setViewportSize({width,height:850});const response=await page.goto(process.env.POLICY_URL||appOrigin+'/privacy.html');assert.equal(response.status(),200);
   assert.equal(await page.locator('h1').innerText(),'Tadabbur Privacy Policy');assert.equal(await page.locator('a[href="mailto:emransm877@gmail.com"]').count(),1);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Policy fits');if(!process.env.POLICY_URL)assert.equal(await page.locator('script').count(),0);
   assert.ok(await page.locator('a').evaluateAll(links=>links.every(a=>/^(https:|mailto:)/.test(a.href))));
   if(width===320)await page.screenshot({path:'docs/release/privacy-policy-mobile.png',fullPage:true});
  }
  assert.deepEqual(errors,[]);console.log('PASS: '+(process.env.POLICY_URL?'public hosted':'local script-free')+' privacy page renders at320/1280px, real email link, no overflow/runtime errors; offline and publication source copies match.');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
