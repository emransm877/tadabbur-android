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
  await page.locator('#homeWaqt [data-waqt="current"]').waitFor();
  const dates=await page.evaluate(()=>{const today=timesFor(localDay(0)),tomorrow=timesFor(localDay(1)),yesterday=timesFor(localDay(-1));return {today:Object.fromEntries(['fajr','sunrise','dhuhr','asr','maghrib','isha'].map(key=>[key,+today[key]])),tomorrowFajr:+tomorrow.fajr,yesterdayIsha:+yesterday.isha}});
  const state=()=>page.locator('#homeWaqt [data-waqt]').evaluateAll(cards=>cards.map(card=>({kind:card.dataset.waqt,prayer:card.dataset.prayer,date:card.querySelector('time').dateTime,day:card.querySelector('small').textContent})));
  async function at(ms,current,next,currentDate,nextDate,currentDay='Today',nextDay='Today'){
   await page.clock.setFixedTime(new Date(ms));
   await page.waitForFunction(({current,next,currentDay,nextDay})=>{const a=document.querySelector('[data-waqt="current"]'),b=document.querySelector('[data-waqt="next"]');return a?.dataset.prayer===current&&b?.dataset.prayer===next&&a.querySelector('small').textContent===currentDay&&b.querySelector('small').textContent===nextDay},{current,next,currentDay,nextDay},{timeout:5000});
   const pair=await state();assert.deepEqual(pair.map(card=>card.kind),['current','next']);assert.equal(+new Date(pair[0].date),currentDate);assert.equal(+new Date(pair[1].date),nextDate);assert.ok(currentDate<=ms&&nextDate>ms);
  }
  const keys=['fajr','dhuhr','asr','maghrib','isha'];
  for(let i=0;i<4;i++)await at(dates.today[keys[i]],keys[i],keys[i+1],dates.today[keys[i]],dates.today[keys[i+1]]);
  await at(dates.today.sunrise,'sunrise','dhuhr',dates.today.sunrise,dates.today.dhuhr);
  assert.equal(await page.locator('[data-waqt="current"] .home-waqt-label').textContent(),'Between prayers');
  assert.equal(await page.locator('#hTimes .cur').count(),1);
  assert.match(await page.locator('#hTimes .cur').innerText(),/Sunrise/);
  console.log('PASS: exact prayer and sunrise boundaries update current/next automatically; sunrise is marked between prayers');
  await at(dates.today.fajr-1,'isha','fajr',dates.yesterdayIsha,dates.today.fajr,'Yesterday');
  assert.equal(await page.locator('#hTimes .cur').count(),0,'Yesterday Isha must not highlight today evening Isha');
  await at(dates.today.isha+1,'isha','fajr',dates.today.isha,dates.tomorrowFajr,'Today','Tomorrow');
  assert.equal(await page.locator('#hTimes .nxt').count(),0,'Tomorrow Fajr must not highlight today morning Fajr');
  await at(+new Date('2026-12-04T23:59:59+06:00'),'isha','fajr',dates.today.isha,dates.tomorrowFajr,'Today','Tomorrow');
  await at(+new Date('2026-12-05T00:00:01+06:00'),'isha','fajr',dates.today.isha,dates.tomorrowFajr,'Yesterday','Today');
  console.log('PASS: pre-Fajr, after-Isha and selected-location midnight dates are correct despite different device timezone');
  await at(dates.today.asr+1,'asr','maghrib',dates.today.asr,dates.today.maghrib);
  for(const [width,height] of [[320,640],[360,800],[393,852],[852,393],[1280,800]]){
   await page.setViewportSize({width,height});
   for(let design=1;design<=15;design++){
    await page.evaluate(id=>document.documentElement.dataset.uiDesign=String(id),design);
    const fit=await page.locator('#homeWaqt').evaluate(el=>{const box=el.getBoundingClientRect();return {overflow:document.documentElement.scrollWidth>innerWidth,children:[...el.children].map(card=>{const r=card.getBoundingClientRect();return r.left>=box.left-1&&r.right<=box.right+1&&card.scrollWidth<=card.clientWidth+1}),sameRow:Math.abs(el.children[0].getBoundingClientRect().top-el.children[1].getBoundingClientRect().top)<1}});
    assert.equal(fit.overflow,false,JSON.stringify({width,design,fit}));assert.ok(fit.children.every(Boolean)&&fit.sameRow,JSON.stringify({width,design,fit}));
   }
   await page.evaluate(()=>document.documentElement.dataset.uiDesign='1');
   if(width===393){await page.evaluate(()=>{const el=document.querySelector('#homeTimesPanel');window.scrollTo(0,el.getBoundingClientRect().top+scrollY-90)});await page.locator('#homeTimesPanel').screenshot({path:path.join(out,'current-next-prayer.png')})}
  }
  console.log('PASS: current/next stay together within five viewport sizes and all fifteen themes');
  assert.deepEqual(errors,[]);await context.close();
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
