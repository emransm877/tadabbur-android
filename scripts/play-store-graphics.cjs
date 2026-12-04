'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core'),{appOrigin,routeContentApis}=require('./content-api-fixtures.cjs');
const out=path.resolve('docs/release/play-store/graphics');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const art=await browser.newPage({viewport:{width:512,height:512},deviceScaleFactor:1});
  await art.setContent('<style>html,body{margin:0;width:512px;height:512px;background:#211650}body{display:grid;place-items:center}img{width:470px;height:470px}</style><img src="'+appOrigin+'/logo.svg" alt="Tadabbur">');await art.locator('img').evaluate(img=>img.decode());await art.screenshot({path:path.join(out,'icon-512.png')});
  await art.setViewportSize({width:1024,height:500});
  await art.setContent('<style>@font-face{font-family:Jakarta;src:url('+appOrigin+'/fonts/plus-jakarta-sans-latin-700-normal.woff2)}*{box-sizing:border-box}html,body{margin:0;width:1024px;height:500px}body{display:flex;align-items:center;gap:60px;padding:60px;color:#faf7ff;background:radial-gradient(ellipse at 5% 0,#6b4bbb80,transparent 60%),radial-gradient(ellipse at 100% 100%,#d4aa5220,transparent 55%),#171236;font-family:Jakarta,system-ui}.icon{width:250px;height:250px;filter:drop-shadow(0 24px 26px #07041488)}h1{font-size:82px;letter-spacing:-4px;line-height:1.1;margin:0 0 20px}p{font-size:29px;color:#e7d8af;margin:0 0 26px}small{font-size:18px;color:#c9bfdc;letter-spacing:1px}.line{width:56px;height:4px;background:#dfbd72;margin-bottom:30px;border-radius:4px}</style><img class="icon" src="'+appOrigin+'/logo.svg" alt=""><div><div class="line"></div><h1>Tadabbur</h1><p>Read. Reflect. Remember.</p><small>QURAN · TAFSIR · HADITH · DUAS</small></div>');await art.evaluate(()=>document.fonts.ready);await art.locator('img').evaluate(img=>img.decode());await art.screenshot({path:path.join(out,'feature-1024x500.png')});await art.close();
  const context=await browser.newContext({viewport:{width:360,height:640},deviceScaleFactor:3,reducedMotion:'reduce',timezoneId:'Asia/Dhaka'});
  await context.addInitScript(()=>{localStorage.setItem('tdb.pron','"off"');localStorage.setItem('tdb.hlang','"en"');localStorage.setItem('tdb.loc',JSON.stringify({name:'Dhaka, BD',cc:'BD',lat:23.8103,lon:90.4125,tz:'Asia/Dhaka'}));window.Capacitor={isNativePlatform:()=>true,Plugins:{App:{getInfo:async()=>({version:'1.1.2'}),addListener:async()=>({remove:async()=>{}})},AppUpdater:{configure:async()=>({store:'play',state:'current',installedVersion:'1.1.2',message:'Tadabbur is up to date on Google Play.'}),check:async()=>({store:'play',state:'current',installedVersion:'1.1.2',message:'Tadabbur is up to date on Google Play.'}),addListener:async()=>({remove:async()=>{}})}}}});
  await routeContentApis(context);
  const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(appOrigin+'/');await page.waitForFunction(()=>!document.querySelector('#intro'));await page.evaluate(()=>document.fonts.ready);
  const shot=async name=>{await page.evaluate(()=>window.scrollTo(0,0));await page.waitForTimeout(400);await page.screenshot({path:path.join(out,name+'.png')})};
  await shot('01-home');
  await page.evaluate(()=>{location.hash='#cover'});await page.locator('#startBtn').waitFor({state:'visible'});await page.locator('#startBtn').click();await page.locator('[data-k="1:1"]:visible').first().waitFor();await shot('02-mushaf');
  await page.evaluate(()=>{location.hash='#hadith'});await page.waitForFunction(()=>document.querySelector('#stage')?.innerText.includes('Hadith'));await shot('03-hadith');
  await page.evaluate(()=>{location.hash='#duas'});await page.locator('#duaQ').waitFor();await page.locator('[data-ch="1"]').click();await page.locator('article.dua:visible').first().waitFor();await shot('04-duas');
  await page.evaluate(()=>{location.hash='#prayer'});await page.waitForFunction(()=>document.querySelector('#stage')?.innerText.includes('Fajr'));await shot('05-prayer');
  assert.deepEqual(errors,[]);await context.close();
  fs.writeFileSync(path.join(out,'README.txt'),'Store assets: icon 512x512; feature graphic 1024x500; phone screenshots 1080x1920. Screenshots show the actual Play web interface with explicit pinned publisher-data fixtures and a mocked current Play update status. They are not Android device captures. No synthetic religious text is inserted.\n');
  console.log('PASS: exported store icon, feature graphic and five phone screenshots.');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
