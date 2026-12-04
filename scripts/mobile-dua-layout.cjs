/* Local browser layout checks against frozen publisher text; no build, sync or release. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright-core');
const {routeContentApis,appOrigin,readFixture}=require('./content-api-fixtures.cjs');
const source=JSON.parse(readFixture('data/duas.json'));
const output=process.env.DUA_LAYOUT_OUTPUT||path.resolve('../../audit/mobile-dua');
fs.mkdirSync(output,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const results=[];
 try{
  for(const viewport of [{width:320,height:640},{width:360,height:800},{width:393,height:852},{width:800,height:360},{width:852,height:393}]){
   const context=await browser.newContext({viewport,reducedMotion:'reduce'});await routeContentApis(context);
   await context.addInitScript(()=>{localStorage.setItem('tdb.intro.completed','1');localStorage.setItem('tdb.pron','"off"');localStorage.setItem('tdb.tr','"both"');window.__duaPositions=[];addEventListener('tadabbur-dua-position',event=>window.__duaPositions.push(event.detail))});
   const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
   await page.goto(appOrigin+'/#duas');await page.locator('.dua-chapter-search').waitFor();
   const pill=await page.locator('#duaQ').evaluate(input=>{const field=input.closest('.field').getBoundingClientRect(),wrapper=input.closest('.dua-chapter-search').getBoundingClientRect();return{width:wrapper.width,field:field.width,height:wrapper.height,icon:Boolean(input.parentElement.querySelector('svg')),font:getComputedStyle(input).fontSize}});
   assert.ok(Math.abs(pill.width-pill.field)<2,JSON.stringify(pill));assert.ok(pill.height>=48&&pill.icon);
   await page.locator('#duaQ').fill('wake');await page.locator('[data-ch="1"]').click();await page.locator('.dua-reader-heading').waitFor();await page.waitForTimeout(120);
   const metrics=await page.evaluate(()=>{const body=document.querySelector('#duaBody'),stage=document.querySelector('.dua-deck-stage'),card=stage.querySelector('.dua:not([hidden])'),dock=document.querySelector('#dock');return{viewport:{width:innerWidth,height:innerHeight},body:body.getBoundingClientRect().height,header:document.querySelector('.dua-reader-heading').getBoundingClientRect().height,card:card.getBoundingClientRect().height,bottom:document.querySelector('.dua-deck-nav').getBoundingClientRect().bottom,dockTop:dock.getBoundingClientRect().top,overflow:document.documentElement.scrollWidth>innerWidth,arabicFont:parseFloat(getComputedStyle(card.querySelector('.ar')).fontSize),navBelow:stage.getBoundingClientRect().bottom<=document.querySelector('.dua-deck-nav').getBoundingClientRect().top}});
   assert.ok(metrics.header<=52,JSON.stringify(metrics));assert.ok(!metrics.overflow&&(metrics.navBelow||viewport.width>viewport.height),JSON.stringify(metrics));assert.ok(metrics.arabicFont>=28);
   assert.ok(metrics.card/metrics.body>=.68,JSON.stringify(metrics));
   assert.ok(metrics.bottom<=Math.min(viewport.height,metrics.dockTop)+1,JSON.stringify(metrics));
   for(const selector of ['#dBack','.dua-reader-title>summary','[data-dua-prev]','[data-dua-next]']){const size=await page.locator(selector).boundingBox();assert.ok(size.width>=44&&size.height>=44,selector+JSON.stringify(size))}
   for(const item of source.chapters.find(chapter=>chapter.id===1).items)assert.equal(await page.locator('#dua-'+item.id+' >.ar').textContent(),item.ar);
   assert.equal(await page.locator('article.dua:visible').count(),1);
   await page.locator('.dua-reader-title>summary').click();await page.locator('.dua-reader-chapter-info').waitFor();assert.equal(await page.locator('.dua-reader-chapter-info>b').textContent(),source.chapters.find(chapter=>chapter.id===1).en);await page.locator('.dua-reader-title>summary').click();
   await page.locator('[data-dua-next]').click();await page.waitForFunction(()=>document.querySelector('#dua-2')?.hidden===false);
   await page.locator('.dua-deck-stage').dispatchEvent('pointerdown',{pointerId:1,isPrimary:true,button:0,clientX:250,clientY:180});await page.locator('.dua-deck-stage').dispatchEvent('pointerup',{pointerId:1,isPrimary:true,button:0,clientX:120,clientY:185});await page.waitForFunction(()=>document.querySelector('#dua-3')?.hidden===false);
   await page.evaluate(()=>TadabburDuas.reveal(4));await page.waitForFunction(()=>document.querySelector('#dua-4')?.hidden===false);
   const long=page.locator('#dua-4');assert.ok(await long.evaluate(el=>el.scrollHeight>el.clientHeight));await long.evaluate(el=>{el.scrollTop=el.scrollHeight});
   await page.waitForFunction(()=>window.__duaPositions.some(position=>position.id===4&&position.index===3&&position.scrollTop>0));
   const position=await page.evaluate(()=>TadabburDuas.getPosition());assert.equal(position.chapter,1);assert.equal(position.id,4);assert.equal(position.index,3);assert.ok(position.scrollTop>0&&position.scrollHeight>position.clientHeight);
   assert.ok(await long.locator('.meta').isVisible());assert.equal(await page.locator('[data-dua-player="4"]').count(),1);
   await long.evaluate(el=>{el.scrollTop=0});await page.screenshot({path:path.join(output,'dua-'+viewport.width+'x'+viewport.height+'.png')});
   assert.deepEqual(errors,[]);results.push({...metrics,pill});console.log('PASS: mobile dua reader '+viewport.width+'x'+viewport.height+' · card '+Math.round(metrics.card)+'px / '+Math.round(metrics.body)+'px');
   await page.locator('#dBack').click();await page.locator('.dua-chapter-search').waitFor();assert.equal(await page.locator('.dua-deck-active').count(),0);assert.equal(await page.evaluate(()=>TadabburDuas.getPosition()),null);await context.close();
  }
  const context=await browser.newContext({viewport:{width:320,height:640},reducedMotion:'reduce'});await routeContentApis(context);await context.addInitScript(()=>localStorage.setItem('tdb.intro.completed','1'));
  const page=await context.newPage(),longest=[...source.chapters].sort((a,b)=>b.en.length-a.en.length)[0];
  await page.goto(appOrigin+'/#duas-'+longest.id);await page.locator('.dua-reader-heading').waitFor();await page.waitForTimeout(100);
  for(let design=1;design<=15;design++){
   await page.evaluate(id=>document.documentElement.dataset.uiDesign=String(id),design);
   const fit=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,header:document.querySelector('.dua-reader-heading').getBoundingClientRect().height,card:document.querySelector('.dua:not([hidden])').getBoundingClientRect().height}));
   assert.ok(!fit.overflow&&fit.header<=52&&fit.card>300,'Design '+design+' '+JSON.stringify(fit));
  }
  await page.locator('.dua-reader-title>summary').click();assert.equal(await page.locator('.dua-reader-chapter-info>b').textContent(),longest.en);await context.close();
  console.log('PASS: compact long chapter title and card layout across all 15 designs');
 }finally{await browser.close()}
 fs.writeFileSync(path.join(output,'results.json'),JSON.stringify(results,null,2)+'\n');
})().catch(error=>{console.error(error);process.exitCode=1});
