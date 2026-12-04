/* Local UI mechanics: genuine publisher recording #1 bytes decode for each explicitly routed audio fixture.
   URL selection is checked against source mappings; these fixtures do not claim word-level synchronization. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright-core');const {routeContentApis,appOrigin,readFixture}=require('./content-api-fixtures.cjs');
const source=JSON.parse(readFixture('data/duas.json')),chapter=source.chapters.find(chapter=>chapter.id===1),media=JSON.parse(fs.readFileSync('www/data/dua-media.json','utf8'));
const sample=fs.readFileSync('test-fixtures/content/audio/hisn-1.mp3'),output=path.resolve('../../audit/mobile-dua/footer');fs.mkdirSync(output,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const context=await browser.newContext({viewport:{width:393,height:852},reducedMotion:'reduce'});await routeContentApis(context);
  const requested=[];await context.route('https://www.hisnmuslim.com/audio/ar/*.mp3',route=>{requested.push(route.request().url());return route.fulfill({status:200,contentType:'audio/mpeg',headers:{'access-control-allow-origin':'*'},body:sample})});
  await context.addInitScript(()=>{localStorage.setItem('tdb.intro.completed','1');localStorage.setItem('tdb.pron','"off"');const OriginalAudio=Audio;window.__duaAudio=[];window.Audio=function(...args){const audio=new OriginalAudio(...args);window.__duaAudio.push(audio);return audio}});
  const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
  const visit=async()=>{await page.goto(appOrigin+'/#duas-1');await page.locator('.dua-deck-player [data-dua-play="1"]').waitFor();await page.waitForTimeout(100)};
  const play=async id=>{await page.locator('.dua-deck-player [data-dua-play="'+id+'"]').click();await page.waitForFunction(id=>document.querySelector('.dua-deck-player [data-dua-play="'+id+'"]')?.getAttribute('aria-pressed')==='true',id);await page.waitForFunction(()=>window.__duaAudio.some(audio=>audio.src.startsWith('blob:')&&audio.duration>0&&!audio.paused))};
  const jump=ratio=>page.evaluate(ratio=>{const audio=window.__duaAudio.find(audio=>audio.src.startsWith('blob:'));audio.currentTime=audio.duration*ratio;audio.dispatchEvent(new Event('timeupdate'))},ratio);
  const finish=async()=>{await page.waitForFunction(()=>window.__duaAudio.some(audio=>audio.src.startsWith('blob:')&&Number.isFinite(audio.duration)&&audio.duration>0));await page.evaluate(()=>{const audio=window.__duaAudio.find(audio=>audio.src.startsWith('blob:'));audio.currentTime=Math.max(0,audio.duration-.04)})};
  await visit();
  for(const item of chapter.items){assert.equal(await page.locator('#dua-'+item.id+'>.ar').textContent(),item.ar);assert.equal(await page.locator('[data-dua-player="'+item.id+'"]').count(),1)}
  assert.equal(await page.locator('article.dua:visible [data-dua-player]').count(),0,'The visible card contains no duplicate recording controls');
  await page.evaluate(()=>TadabburDuas.reveal(4));await play(4);await jump(.5);
  await page.waitForFunction(()=>document.querySelector('#dua-4').scrollTop>30);
  const progress=await page.locator('#dua-4').evaluate(card=>{const ar=card.querySelector('.ar'),end=Math.max(0,ar.getBoundingClientRect().bottom-card.getBoundingClientRect().top+card.scrollTop-card.clientHeight+16);return{top:card.scrollTop,end,all:card.scrollHeight-card.clientHeight}});
  assert.ok(progress.top<=progress.end+1&&progress.end<progress.all,'Follow stays in the Arabic range, before translation/source text');
  await page.screenshot({path:path.join(output,'playing-393.png')});
  await page.locator('.dua-deck-stage').dispatchEvent('wheel',{deltaY:100});await page.locator('#dua-4').evaluate(card=>{card.scrollTop=75});await jump(.8);await page.waitForTimeout(350);assert.ok(Math.abs(await page.locator('#dua-4').evaluate(card=>card.scrollTop)-75)<2,'Manual wheel cancels follow for this dua');
  for(const viewport of [{width:320,height:640},{width:360,height:800},{width:800,height:360},{width:852,height:393}]){
   await page.setViewportSize(viewport);await page.waitForTimeout(100);
   const fit=await page.evaluate(()=>{const prev=document.querySelector('[data-dua-prev]').getBoundingClientRect(),next=document.querySelector('[data-dua-next]').getBoundingClientRect(),play=document.querySelector('.dua-deck-player [data-dua-play]').getBoundingClientRect(),seek=document.querySelector('.dua-deck-player [data-dua-seek]').getBoundingClientRect(),stop=document.querySelector('.dua-deck-player [data-dua-stop]').getBoundingClientRect(),dock=document.querySelector('#dock').getBoundingClientRect();return{inside:play.left>=prev.right&&stop.right<=next.left,targets:[prev,next,play,seek,stop].every(r=>r.height>=44),visible:Math.max(prev.bottom,next.bottom,play.bottom,seek.bottom,stop.bottom)<=Math.min(innerHeight,dock.top),overflow:document.documentElement.scrollWidth>innerWidth}});
   assert.ok(fit.inside&&fit.targets&&fit.visible&&!fit.overflow,JSON.stringify({viewport,fit}));await page.screenshot({path:path.join(output,'playing-'+viewport.width+'x'+viewport.height+'.png')});
  }
  await page.locator('.dua-deck-player [data-dua-stop]').click();
  await page.setViewportSize({width:393,height:852});await page.evaluate(()=>TadabburDuas.reveal(1));await play(1);await jump(.5);await page.waitForTimeout(200);assert.equal(await page.locator('#dua-1').evaluate(card=>card.scrollTop),0,'Fitting Arabic does not move just because translation continues below');
  await page.locator('.dua-deck-player [data-dua-play="1"]').click();await finish();await page.waitForTimeout(180);assert.equal(await page.locator('#dua-1').isVisible(),true);assert.ok(await page.evaluate(()=>window.__duaAudio.find(audio=>audio.src.startsWith('blob:')).paused),'Pause prevents next-dua playback');
  await page.locator('.dua-deck-player [data-dua-stop]').click();await play(1);
  for(const id of [2,3,4]){await finish();await page.waitForFunction(id=>document.querySelector('.dua-deck-player [data-dua-play="'+id+'"]')?.getAttribute('aria-pressed')==='true',id)}
  await finish();await page.waitForFunction(()=>window.__duaAudio.every(audio=>audio.paused&&!audio.getAttribute('src')));assert.equal(await page.locator('#dua-4').isVisible(),true);assert.ok(await page.locator('[data-dua-next]').isDisabled(),'Stops at chapter boundary');
  for(const item of chapter.items)assert.ok(requested.includes(media.audio[item.id].url),'Requested the actual published source URL for dua '+item.id);
  await page.evaluate(()=>TadabburDuas.reveal(1));await play(1);await page.locator('[data-dua-next]').click();assert.equal(await page.locator('#dua-2').isVisible(),true);assert.ok(await page.evaluate(()=>window.__duaAudio.every(audio=>audio.paused&&!audio.getAttribute('src'))),'Manual navigation stops continuous playback');
  await play(2);await page.evaluate(()=>dispatchEvent(new CustomEvent('tadabbur-arabic-start')));assert.ok(await page.evaluate(()=>window.__duaAudio.every(audio=>audio.paused&&!audio.getAttribute('src'))),'Another Arabic reader interrupts Dua playback');
  await play(2);await page.goto(appOrigin+'/#home');await page.locator('#homev.on').waitFor();assert.ok(await page.evaluate(()=>window.__duaAudio.every(audio=>audio.paused&&!audio.getAttribute('src'))),'View navigation stops playback');
  await visit();await page.evaluate(()=>TadabburDuas.reveal(4));await play(4);await jump(.3);await page.waitForFunction(()=>document.querySelector('#dua-4').scrollTop>30);
  await page.locator('.dua-deck-stage').dispatchEvent('pointerdown',{pointerId:9,pointerType:'touch',isPrimary:true,button:0,clientX:100,clientY:200});await page.locator('.dua-deck-stage').dispatchEvent('pointercancel',{pointerId:9});await page.locator('#dua-4').evaluate(card=>{card.scrollTop=40});await jump(.7);await page.waitForTimeout(250);assert.ok(Math.abs(await page.locator('#dua-4').evaluate(card=>card.scrollTop)-40)<2,'Manual touch cancels follow for the current dua');
  await page.goto(appOrigin+'/#duas');await page.locator('#duaQ').waitFor();await page.evaluate(()=>{const original=TadabburDuas.tools;TadabburDuas.tools=item=>original(item.id===2?{...item,recording:null}:item)});await page.locator('#duaQ').fill('wake');await page.locator('[data-ch="1"]').click();await play(1);await finish();await page.locator('#dua-2').waitFor();await page.locator('.dua-audio-unavailable').waitFor();assert.ok(await page.evaluate(()=>window.__duaAudio.every(audio=>audio.paused&&!audio.getAttribute('src'))),'A missing next recording stops the sequence on that dua without skipping text');
  assert.deepEqual(errors,[]);console.log('PASS: persistent footer, 44px controls at five sizes, original source URLs, real audio progress, Arabic-only follow/manual override, pause/stop/manual navigation, continuous chapter playback and chapter boundary');await context.close();
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
