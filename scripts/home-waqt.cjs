const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {appOrigin,routeContentApis}=require('./content-api-fixtures.cjs');
const out=path.resolve('../../audit/home-waqt');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  // Device timezone intentionally differs from the selected prayer location.
  const context=await browser.newContext({viewport:{width:393,height:852},timezoneId:'America/New_York',reducedMotion:'reduce'});
  await context.addInitScript(()=>{localStorage.setItem('tdb.loc',JSON.stringify({name:'Dhaka, Bangladesh',cc:'BD',lat:23.81,lon:90.41,tz:'Asia/Dhaka'}));localStorage.setItem('tdb.pron','"off"')});
  await routeContentApis(context);const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.clock.setFixedTime(new Date('2026-12-04T12:00:00+06:00'));
  await page.goto(appOrigin+'/');await page.waitForFunction(()=>!document.querySelector('#intro'));
  await page.locator('#hTimes .cur').waitFor();assert.equal(await page.locator('#homeWaqt,.home-waqt-card').count(),0,'No extra prayer cards');assert.equal(await page.locator('#hTimes .trow').count(),6);
  const dates=await page.evaluate(()=>{const today=timesFor(localDay(0)),tomorrow=timesFor(localDay(1)),yesterday=timesFor(localDay(-1));return {today:Object.fromEntries(['fajr','sunrise','dhuhr','asr','maghrib','isha'].map(key=>[key,+today[key]])),tomorrowFajr:+tomorrow.fajr,yesterdayIsha:+yesterday.isha}});
  const state=()=>page.locator('#hTimes .cur,#hTimes .nxt').evaluateAll(cards=>cards.map(card=>({kind:card.classList.contains('cur')?'current':'next',prayer:card.dataset.prayer,date:card.dataset.prayerAt})));
  async function at(ms,current,next,currentDate,nextDate){
   await page.clock.setFixedTime(new Date(ms));
   await page.waitForFunction(({current,next,currentDate,nextDate})=>{const a=document.querySelector('#hTimes .cur'),b=document.querySelector('#hTimes .nxt');return a?.dataset.prayer===current&&b?.dataset.prayer===next&&+new Date(a.dataset.prayerAt)===currentDate&&+new Date(b.dataset.prayerAt)===nextDate},{current,next,currentDate,nextDate},{timeout:5000});
   const pair=await state(),a=pair.find(card=>card.kind==='current'),b=pair.find(card=>card.kind==='next');assert.equal(+new Date(a.date),currentDate);assert.equal(+new Date(b.date),nextDate);assert.ok(currentDate<=ms&&nextDate>ms);assert.equal(await page.locator('#hTimes .trow').count(),6);
  }
  const keys=['fajr','dhuhr','asr','maghrib','isha'];
  for(let i=0;i<4;i++)await at(dates.today[keys[i]],keys[i],keys[i+1],dates.today[keys[i]],dates.today[keys[i+1]]);
  await at(dates.today.sunrise,'sunrise','dhuhr',dates.today.sunrise,dates.today.dhuhr);
  assert.match(await page.locator('#hTimes .cur').getAttribute('aria-label'),/^Between prayers:/);
  assert.equal(await page.locator('#hTimes .cur').count(),1);
  assert.match(await page.locator('#hTimes .cur').innerText(),/Sunrise/);
  console.log('PASS: exact prayer and sunrise boundaries update current/next automatically; sunrise is marked between prayers');
  await at(dates.today.fajr-1,'isha','fajr',dates.yesterdayIsha,dates.today.fajr,'Yesterday');
  assert.equal(await page.locator('#hTimes .cur').getAttribute('data-prayer-at'),new Date(dates.yesterdayIsha).toISOString(),'Current Isha must use yesterday start');
  await at(dates.today.isha+1,'isha','fajr',dates.today.isha,dates.tomorrowFajr,'Today','Tomorrow');
  assert.equal(await page.locator('#hTimes .nxt').getAttribute('data-prayer-at'),new Date(dates.tomorrowFajr).toISOString(),'Next Fajr must use tomorrow start');
  await at(+new Date('2026-12-04T23:59:59+06:00'),'isha','fajr',dates.today.isha,dates.tomorrowFajr,'Today','Tomorrow');
  await at(+new Date('2026-12-05T00:00:01+06:00'),'isha','fajr',dates.today.isha,dates.tomorrowFajr,'Yesterday','Today');
  console.log('PASS: pre-Fajr, after-Isha and selected-location midnight dates are correct despite different device timezone');
  await at(dates.today.maghrib+1,'maghrib','isha',dates.today.maghrib,dates.today.isha);
  for(const [width,height] of [[320,640],[360,800],[393,852],[852,393],[1280,800]]){
   await page.setViewportSize({width,height});
   for(let design=1;design<=15;design++){
    await page.evaluate(id=>document.documentElement.dataset.uiDesign=String(id),design);
    await page.waitForTimeout(45);
    const fit=await page.locator('#hTimes').evaluate(el=>{const box=el.getBoundingClientRect();return {overflow:document.documentElement.scrollWidth>innerWidth,count:el.children.length,visible:[...el.querySelectorAll('.cur,.nxt')].map(card=>{const r=card.getBoundingClientRect();return r.left>=box.left-2&&r.right<=box.right+2}),extra:document.querySelectorAll('#homeWaqt,.home-waqt-card').length}});
    assert.equal(fit.overflow,false,JSON.stringify({width,design,fit}));assert.ok(fit.count===6&&fit.extra===0&&fit.visible.length===2&&fit.visible.every(Boolean),JSON.stringify({width,design,fit}));
   }
   await page.evaluate(()=>document.documentElement.dataset.uiDesign='1');
   if(width===393){await page.evaluate(()=>{const el=document.querySelector('#homeTimesPanel');window.scrollTo(0,el.getBoundingClientRect().top+scrollY-90)});await page.locator('#homeTimesPanel').screenshot({path:path.join(out,'current-next-prayer.png')})}
  }
  await page.setViewportSize({width:393,height:852});await page.waitForTimeout(100);await page.locator('#hTimes').evaluate(el=>el.scrollLeft=0);await page.waitForTimeout(1200);assert.ok(await page.locator('#hTimes').evaluate(el=>el.scrollLeft<=2),'Manual horizontal scrolling is respected between prayer changes');
  console.log('PASS: only the original six cards; current/next focused at five screen sizes/all15themes; manual scrolling preserved');
  assert.deepEqual(errors,[]);await context.close();
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
