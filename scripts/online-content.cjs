const {appOrigin}=require('./content-api-fixtures.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {chromium}=require('playwright-core'),api=require('../www/lib/content-api.js'),{readFixture,routeContentApis}=require('./content-api-fixtures.cjs');
const read=file=>JSON.parse(readFixture(file)),expected=JSON.parse(fs.readFileSync('docs/reviews/online-original-snapshot-verification.json','utf8'));
const report={date:'2026-12-04',scope:process.env.RUN_LIVE_INTEGRATION==='1'?'Actual public-provider browser requests; no content fixtures installed':'Deterministic API transport, packaging and outage/retry checks',checks:[],externalLimits:[]};
const record=(name,result)=>{report.checks.push({name,...result});console.log(name+': '+JSON.stringify(result))};
(async()=>{
 for(const item of expected.records){const relative=item.path.replace(/^www\//,'');assert.equal(crypto.createHash('sha256').update(readFixture(relative,null)).digest('hex'),item.sha256);if(api.isContent(relative))assert.equal(fs.existsSync(item.path),false,'No packaged corpus: '+relative)}
 for(const directory of ['hadith-bn','pronunciation-bn'])assert.equal(fs.existsSync('www/data/'+directory),false);
 assert.equal(fs.existsSync('www/data/quran-transliteration.json'),false);
 record('Original source and package boundaries',{passed:true,originalFiles:expected.count});
 const requests=[],states=[];let resolve;
 const client=api.createClient(async url=>{requests.push(url);if(url.includes('raw.githubusercontent'))throw Error('Temporary primary failure');return {ok:true,json:async()=>read('data/juz/1.json')}},{onState:x=>states.push(x)});
 const [a,b]=await Promise.all([client.json('data/juz/1.json'),client.json('data/juz/1.json')]);assert.deepEqual(a,read('data/juz/1.json'));assert.strictEqual(a,b);assert.equal(requests.length,2);assert.deepEqual(states.map(x=>x.state),['loading','ready']);
 const unavailable=api.createClient(()=>new Promise(()=>{}),{timeout:15});await assert.rejects(unavailable.json('data/juz/1.json'),error=>error.code==='TADABBUR_CONTENT_UNAVAILABLE');
 record('API failover, request coalescing and bounded timeout',{passed:true});
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try{
  // A fresh isolated context starts with an empty device cache for each run.
  const context=await browser.newContext({viewport:{width:393,height:852},reducedMotion:'reduce'}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
  if(process.env.RUN_LIVE_INTEGRATION==='1'){
   const localContent=[];page.on('request',r=>{if(r.url().startsWith(appOrigin+'/data/')){const p=new URL(r.url()).pathname.slice(1);if(api.isContent(p))localContent.push(p)}});
   await page.addInitScript(()=>{localStorage.setItem('tdb.pron','"en"');localStorage.setItem('tdb.tr','"both"');localStorage.setItem('tdb.hlang','"both"')});
   await page.goto(appOrigin+'/#page-106');await page.waitForFunction(()=>!document.querySelector('#intro'));
   const verse=page.locator('#pgR [data-k="5:1"]');await verse.waitFor({timeout:45000});
   const original=read('data/juz/6.json').find(row=>row[0]===5&&row[1]===1);assert.ok(original);
   await page.waitForFunction(expected=>document.querySelector('#pgR [data-k="5:1"] .quran-pronunciation[lang="en"] p')?.textContent===expected,read('data/quran-transliteration.json').verses['5:1'],{timeout:45000});
   assert.ok((await verse.innerText()).includes(original[4]));assert.ok((await verse.innerText()).includes(original[5]));assert.equal(await verse.locator('.quran-pronunciation[lang="en"] p').innerText(),read('data/quran-transliteration.json').verses['5:1']);
   await verse.scrollIntoViewIfNeeded();await page.screenshot({path:'D:/LOCO/tadabbur-design-drafts/online-live-quran.png'});record('Live Quran and English pronunciation',{passed:true,verse:'5:1',exactCoreTranslations:true});
   await page.goto(appOrigin+'/#hadith-abudawud-2');await page.locator('[data-hd="abudawud:392"]').click();await page.locator('#hBn p[lang="bn"]').waitFor({timeout:45000});assert.equal(await page.locator('#hBn p').innerText(),read('data/hadith-bn/abudawud.json').hadiths['392']);assert.ok((await page.locator('#hEn').innerText()).length>50);await page.screenshot({path:'D:/LOCO/tadabbur-design-drafts/online-live-hadith.png'});record('Live hadith Arabic/English/Bengali',{passed:true,hadith:'Abu Dawud392'});
   const tafsir=await page.evaluate(async()=>TadabburContent.client.json('data/tafsir/1.json'));assert.deepEqual(tafsir,read('data/tafsir/1.json'));
   await page.goto(appOrigin+'/#page-1');await page.locator('[data-k="1:1"]:visible').first().click();await page.locator('#peek [data-go="tafsir"]').click();await page.locator('#taf').waitFor();
   for(let count=0;await page.locator('#tmore button').count();count++){assert.ok(count<100,'Tafsir pagination terminates');await page.locator('#tmore button').click()}
   const rendered=await page.locator('#taf').evaluate(el=>[...el.children].map(child=>child.textContent).join('\n'));const normalize=text=>text.replace(/\s+/g,' ').trim();assert.equal(normalize(rendered),normalize(tafsir.t[tafsir.i[0]]));
   await page.locator('#drB').evaluate(el=>el.scrollTop=el.scrollHeight);await page.screenshot({path:'D:/LOCO/tadabbur-design-drafts/online-live-tafsir-end.png'});record('Live original Ibn Kathir response and full reader',{passed:true,exactResponse:true,fullPassageRendered:true});
   const image=await page.evaluate(async()=>new Promise(resolve=>{const img=new Image(),timer=setTimeout(()=>{img.src='';resolve({available:false,reason:'Public image endpoint timed out'})},15000);img.crossOrigin='anonymous';img.onload=()=>{clearTimeout(timer);try{const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;const ctx=c.getContext('2d');ctx.drawImage(img,0,0);ctx.getImageData(0,0,1,1);resolve({available:true,canvasReadable:true,width:img.naturalWidth})}catch(e){resolve({available:true,canvasReadable:false,reason:e.message})}};img.onerror=()=>{clearTimeout(timer);resolve({available:false,reason:'Public image network/CORS request failed'})};img.src=TadabburContent.pronunciationImage(5,1)}));
   record('Live Bengali pronunciation image',image);if(!image.available||!image.canvasReadable)report.externalLimits.push('Bengali image live delivery/reflow not fully verified: '+image.reason);
   assert.deepEqual(localContent,[]);assert.deepEqual(errors,[]);
  }else{
   await routeContentApis(context);let blocked=true;
   await context.route(/^https:\/\//,route=>{const url=route.request().url();return blocked&&(/raw\.githubusercontent\.com\/emransm877|cdn\.jsdelivr\.net\/gh\/emransm877|api\.alquran\.cloud/.test(url))?route.abort():route.fallback()});
   await page.goto(appOrigin+'/#home');await page.waitForFunction(()=>!document.querySelector('#intro'));await page.locator('.content-network-error:visible').waitFor();assert.equal(await page.locator('#homeContinue').isVisible(),true,'Home remains usable without source connectivity');
   await page.screenshot({path:'D:/LOCO/tadabbur-design-drafts/online-content-retry.png'});
   let mainFrameNavigations=0;page.on('framenavigated',frame=>{if(frame===page.mainFrame())mainFrameNavigations++});
   await page.evaluate(()=>{window.__contentRetryWindowMarker='retained-window';window.__contentRetryHash=location.hash});const originalHash=new URL(page.url()).hash;
   blocked=false;await page.locator('.content-network-status button').click();await page.locator('#vday .q').waitFor();await page.locator('.content-network-status').waitFor({state:'hidden'});assert.equal(await page.evaluate(()=>window.__contentRetryWindowMarker),'retained-window','Retry preserves the same JS window');assert.equal(mainFrameNavigations,0,'Retry does not reload or navigate the main frame');assert.equal(new URL(page.url()).hash,originalHash,'Retry preserves the selected view');assert.equal(await page.locator('#intro').count(),0,'Retry does not replay the intro');assert.deepEqual(errors,[]);record('Offline opening and in-place retry recovery',{passed:true,sameWindow:true,mainFrameNavigations});
  }
 }finally{await browser.close()}
 report.passed=true;console.log('PASS: online content checks; live availability limits are recorded separately.');
})().catch(error=>{report.passed=false;report.error=error.stack;console.error(error);process.exitCode=1}).finally(()=>{fs.writeFileSync('docs/reviews/online-content-'+(process.env.RUN_LIVE_INTEGRATION==='1'?'live':'transport')+'-results.json',JSON.stringify(report,null,2)+'\n')});
