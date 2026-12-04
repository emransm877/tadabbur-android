/* Source-backed UI and genuine-recording playback; no synthetic audio or transliteration. */
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const {chromium}=require('playwright-core');
const {appOrigin,readFixture,routeContentApis}=require('./content-api-fixtures.cjs');
const source=JSON.parse(readFixture('data/duas.json'));
const media=JSON.parse(fs.readFileSync('www/data/dua-media.json','utf8'));
const evidence=JSON.parse(fs.readFileSync('docs/reviews/dua-audio-api-evidence.json','utf8'));
const pronunciation=JSON.parse(readFixture('data/quran-transliteration.json')).verses;
const sample=fs.readFileSync('test-fixtures/content/audio/hisn-1.mp3');
const sampleUrl='https://www.hisnmuslim.com/audio/ar/1.mp3';
assert.equal(crypto.createHash('sha256').update(sample).digest('hex'),'d63f0c06418eb5df7deb7f98168cc0d133f1cb79a0009d35ebcf3ba520529412','Genuine recording1 bytes fetched from publisher through Edge on2026-12-04');
assert.equal(Object.keys(media.audio).length,267);
assert.equal(evidence.items.length,267);
assert.deepEqual(media.nonPhoneticIds,evidence.nonPhoneticIds);
for(const item of evidence.items){
 assert.equal(media.audio[item.id].url,item.audioSelection.httpsUrl,'Reviewed item-level recording: '+item.id);
 assert.equal(media.audio[item.id].source,item.source[item.audioSelection.sourceLanguage].url,'Recording provenance: '+item.id);
}
for(const id of [72,149,153])assert.equal(media.audio[id].url,evidence.items.find(item=>item.id===id).audioSelection.httpsUrl,'Documented metadata conflict: '+id);
const report={date:'2026-12-04',scope:'Frozen published text and metadata, explicit provider fixtures, actual browser Audio decoding of genuine publisher recording1; no native-phone/audio-acoustic certification',mappedRecordings:267,checks:[]};
const record=message=>{report.checks.push(message);console.log('PASS: '+message)};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try{
  const context=await browser.newContext({viewport:{width:393,height:852},reducedMotion:'reduce'});
  await routeContentApis(context);
  let offline=false;const recordingRequests=[],blockedRequests=[];
  await context.route(/^https:\/\//,route=>{if(offline){blockedRequests.push(route.request().url());return route.abort()}return route.fallback()});
  await context.route(sampleUrl,route=>{recordingRequests.push(route.request().url());return offline?route.abort():route.fulfill({status:200,headers:{'access-control-allow-origin':'*'},contentType:'audio/mpeg',body:sample})});
  await context.route(media.audio[2].url,route=>route.abort()); // Continuous playback requests the next source; playback mechanics are covered by dua-footer.cjs.
  await context.addInitScript(()=>{
   localStorage.setItem('tdb.tr','"both"');
   const OriginalAudio=window.Audio;window.__duaTestAudio=[];
   window.Audio=function(...args){const audio=new OriginalAudio(...args);window.__duaTestAudio.push(audio);return audio};
  });
  const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));page.setDefaultTimeout(20000);
  const visit=async chapter=>{const first=source.chapters.find(item=>item.id===chapter).items[0].id;await page.goto(appOrigin+'/#duas-'+chapter);await page.locator('#dua-'+first).waitFor({state:'attached'});await page.waitForFunction(()=>!document.querySelector('#intro'));await page.evaluate(id=>TadabburDuas.reveal(id),first);await page.locator('#dua-'+first).waitFor()};
  // Check every real chapter's original Arabic and every source-supplied Latin field.
  let latinCount=0,checked=0;
  for(const chapter of source.chapters){
   await visit(chapter.id);
   assert.equal(await page.locator('#duaBody article.dua').count(),chapter.items.length);
   for(const item of chapter.items){
    const card=page.locator('#dua-'+item.id),review=evidence.items.find(entry=>entry.id===item.id);
    assert.equal(await card.locator('.ar').textContent(),item.ar,'Original Arabic remains unchanged: '+item.id);
    const guide=card.locator('.dua-published-pronunciation p');
    if(review.tlClassification==='contains-source-phonetics'){assert.equal(await guide.textContent(),item.tl,'Published complete Latin field: '+item.id);latinCount++}
    else assert.equal(await guide.count(),0,'No fabricated phonetic guide: '+item.id);
    assert.equal(await page.locator('[data-dua-player="'+item.id+'"]').count(),1,'One original player, active controls in the persistent footer: '+item.id);
    checked++;
   }
  }
  assert.equal(checked,267);assert.equal(latinCount,219);
  record('All267 Arabic fields and219 published Latin fields unchanged; all267 reviewed recording mappings, including72/149/153.');
  await visit(35);const missing=page.locator('#dua-125');
  assert.equal(await missing.locator('.dua-published-pronunciation,.dua-quran-pronunciation,.arabic-transliteration').count(),0,'Misfiled TL125 is never presented as pronunciation');
  record('TL125 remains absent from pronunciation; source input is preserved.');
  await visit(27);await page.evaluate(()=>TadabburDuas.reveal(75));const quran=page.locator('#dua-75');await quran.locator('[data-dua-quran]').scrollIntoViewIfNeeded();
  await page.waitForFunction(text=>document.querySelector('#dua-75 [data-pronunciation-key="2:255"] p')?.textContent===text,pronunciation['2:255']);
  assert.equal(await quran.locator('.dua-quran-latin p').textContent(),pronunciation['2:255']);
  assert.equal(await quran.locator('.dua-published-pronunciation').count(),0,'Reading instruction is not relabeled as phonetic text');
  const plate=quran.locator('.quran-pronunciation-bn img');assert.equal(await plate.getAttribute('data-pronunciation-src'),'https://quranapibn.sayed.app/images/bengaliP/2/2-255.png');
  await plate.evaluate(async img=>{if(!img.complete||!img.naturalWidth)await new Promise((resolve,reject)=>{img.addEventListener('load',resolve,{once:true});img.addEventListener('error',reject,{once:true})});await img.decode()});
  assert.ok(await plate.evaluate(img=>img.naturalWidth>0));
  record('Quran-derived dua75 displays exact published2:255 Latin and the corresponding Bengali source plate.');
  await visit(1);
  const play=page.locator('[data-dua-play="1"]'),stop=page.locator('[data-dua-stop="1"]');
  const playing=()=>page.waitForFunction(()=>document.querySelector('[data-dua-play="1"]')?.getAttribute('aria-pressed')==='true');
  const stopped=()=>page.waitForFunction(()=>document.querySelector('[data-dua-play="1"]')?.getAttribute('aria-pressed')==='false');
  await play.click();await playing();
  await page.waitForFunction(()=>window.__duaTestAudio.some(audio=>audio.src.startsWith('blob:')&&!audio.paused&&audio.currentTime>0.05));
  assert.deepEqual(recordingRequests,[sampleUrl]);
  for(const width of [320,393]){
   await page.setViewportSize({width,height:852});
   assert.equal(await play.getAttribute('aria-label'),'Pause Arabic dua audio');
   assert.equal(await play.getAttribute('aria-pressed'),'true');
   assert.ok(await play.evaluate(el=>{const button=el.getBoundingClientRect();return button.width>=44&&button.height>=44&&el.scrollWidth<=el.clientWidth}),'Accessible Pause control fits44px target at'+width+'px');
   assert.ok(await page.locator('.dua-deck-player .dua-audio-controls').evaluate(el=>el.scrollWidth<=el.clientWidth),'Footer audio controls fit at'+width+'px');
   await play.scrollIntoViewIfNeeded();await page.screenshot({path:'docs/screenshots/dua-playing-'+width+'.png'});
  }
  await play.click();await stopped();
  const paused=await page.evaluate(()=>window.__duaTestAudio.find(audio=>audio.src.startsWith('blob:')).currentTime);await page.waitForTimeout(150);
  assert.ok(Math.abs(await page.evaluate(()=>window.__duaTestAudio.find(audio=>audio.src.startsWith('blob:')).currentTime)-paused)<0.08,'Pause holds playback position');
  await play.click();await playing();
  await page.waitForFunction(previous=>window.__duaTestAudio.some(audio=>audio.src.startsWith('blob:')&&audio.currentTime>previous+0.03),paused);
  await page.locator('[data-dua-seek="1"]').evaluate(el=>{el.value='500';el.dispatchEvent(new Event('input',{bubbles:true}))});
  assert.ok(await page.evaluate(()=>window.__duaTestAudio.some(audio=>audio.src.startsWith('blob:')&&Math.abs(audio.currentTime-audio.duration/2)<0.2)),'Seek controls genuine recording');
  await stop.click();await stopped();assert.equal(await stop.isDisabled(),true);
  assert.ok(await page.evaluate(()=>window.__duaTestAudio.every(audio=>audio.paused&&!audio.getAttribute('src'))),'Stop clears actual audio');
  await play.click();await playing();await page.locator('[data-dua-seek="1"]').evaluate(el=>{el.value='995';el.dispatchEvent(new Event('input',{bubbles:true}))});
  await page.waitForFunction(()=>document.querySelector('#dua-2')?.hidden===false);await page.evaluate(()=>TadabburDuas.stop());await visit(1);
  await play.click();await playing();await page.goto(appOrigin+'/#home');await page.locator('#homev.on').waitFor();
  assert.ok(await page.evaluate(()=>window.__duaTestAudio.every(audio=>audio.paused&&!audio.getAttribute('src'))),'Navigation stops the recording');
  record('Genuine recording decodes/advances; footer Play/Pause/Resume/Seek/Stop/next-dua-on-ended/navigation work; controls fit320/393px.');
  await visit(1);offline=true;const before=recordingRequests.length;
  await page.reload();await page.waitForFunction(()=>!document.querySelector('#intro'));await page.locator('[data-dua-play="1"]').waitFor();await play.click();await playing();
  await page.waitForFunction(()=>window.__duaTestAudio.some(audio=>audio.src.startsWith('blob:')&&audio.currentTime>0.03));
  assert.equal(recordingRequests.length,before,'Reloaded cached recording replays without any audio-provider request');
  assert.ok(blockedRequests.every(url=>/^https:\/\/api\.alquran\.cloud\/v1\/(?:juz\/\d+|quran)\/en\.transliteration$/.test(url)),'No visited Dua content or recording needs a provider request');report.unvisitedStartupGuideRequestsBlocked=blockedRequests;
  assert.equal(await page.locator('#intro').count(),0);await stop.click();
  assert.deepEqual(errors,[]);record('Full reload retains the original launch intro; offline replay uses genuine persisted Dua audio without an audio-provider request. Unrelated startup guide attempts are recorded separately.');
  report.passed=true;
 }finally{await browser.close()}
})().catch(error=>{report.passed=false;report.error=error.stack;console.error(error);process.exitCode=1}).finally(()=>fs.writeFileSync('docs/reviews/dua-reader-results.json',JSON.stringify(report,null,2)+'\n'));
