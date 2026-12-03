const {appOrigin}=require('./content-api-fixtures.cjs');
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),{routeContentApis,readFixture}=require('./content-api-fixtures.cjs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try{
  const context=await browser.newContext({viewport:{width:393,height:852},reducedMotion:'reduce'});await context.addInitScript(()=>localStorage.setItem('tdb.pron','"en"'));await routeContentApis(context);
  const held=[];await context.route(/^https:\/\/api\.alquran\.cloud\/v1\/juz\/\d+\/en\.transliteration$/,route=>{held.push(route)});
  const page=await context.newPage(),requests=[];page.on('request',r=>requests.push(r.url()));await page.goto(appOrigin+'/#page-106');const verse=page.locator('#pgR [data-k="5:1"]');await verse.waitFor();
  assert.equal(await verse.locator('.quran-pronunciation[lang="en"] p').innerText(),'Loading English pronunciation...','Reader is usable while pronunciation is pending');assert.ok(held.length>0);
  for(const route of held)await route.fulfill({status:503,body:'Temporary provider failure'});
  const expected=JSON.parse(readFixture('data/quran-transliteration.json')).verses['5:1'];await page.waitForFunction(text=>document.querySelector('#pgR [data-k="5:1"] .quran-pronunciation[lang="en"] p')?.textContent===text,expected);assert.ok(requests.includes('https://api.alquran.cloud/v1/quran/en.transliteration'));
  console.log('PASS: Quran reader renders before a blocked pronunciation request; exact guide appears through whole-Quran API fallback, without page reload.');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
