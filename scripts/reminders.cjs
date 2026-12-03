const {appOrigin}=require('./content-api-fixtures.cjs');
const {routeContentApis}=require('./content-api-fixtures.cjs');
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try{
  const context=await browser.newContext({viewport:{width:393,height:852},timezoneId:'Asia/Dhaka',reducedMotion:'reduce'});
  await context.addInitScript(()=>{
   window.__notificationCalls={permissionRequests:0,schedules:[],cancels:[],channels:[],action:null};
   let granted=false;
   window.Capacitor={isNativePlatform:()=>true,Plugins:{LocalNotifications:{
    checkPermissions:async()=>({display:granted?'granted':'prompt'}),
    requestPermissions:async()=>{window.__notificationCalls.permissionRequests++;granted=true;return{display:'granted'}},
    createChannel:async channel=>window.__notificationCalls.channels.push(channel),
    getPending:async()=>({notifications:[{id:1001},{id:6001},{id:900000}]}),
    cancel:async value=>window.__notificationCalls.cancels.push(value),
    schedule:async value=>window.__notificationCalls.schedules.push(value),
    addListener:async(name,fn)=>{window.__notificationCalls.action=fn;return{remove:async()=>{}}}
   }}};
  });
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await routeContentApis(page);
  await page.goto(appOrigin+'/#notifications');await page.waitForFunction(()=>!document.querySelector('#intro'));
  assert.equal(await page.locator('[data-reminder]:checked').count(),4);
  assert.equal(await page.locator('#verseTime').inputValue(),'08:00');assert.equal(await page.locator('#hadithTime').inputValue(),'20:00');assert.equal(await page.locator('#fridayTime').inputValue(),'09:00');
  // Scheduling must not ask for permission just because a screen or app opens.
  await page.waitForTimeout(1700);assert.equal(await page.evaluate(()=>window.__notificationCalls.permissionRequests),0);
  await page.locator('#enableReminders').click();await page.waitForFunction(()=>window.__notificationCalls.schedules.length>0);
  assert.equal(await page.evaluate(()=>window.__notificationCalls.permissionRequests),1);
  const scheduled=await page.evaluate(()=>window.__notificationCalls.schedules.at(-1).notifications);
  assert.ok(scheduled.some(x=>x.id>=6000&&x.id<6100),'Daily verse works without setting a city');
  assert.ok(scheduled.some(x=>x.id>=6100&&x.id<6200),'Daily hadith works without setting a city');
  assert.equal(new Set(scheduled.map(x=>x.id)).size,scheduled.length);
  assert.ok(scheduled.every(x=>new Date(x.schedule.at)>new Date()));
  assert.deepEqual(await page.evaluate(()=>window.__notificationCalls.cancels.at(-1).notifications.map(x=>x.id)),[1001,6001],'Unrelated notifications are never cancelled');
  const plans=await page.evaluate(async()=>{const list=await TadabburCompanion.buildNotifications(new Date('2026-12-03T07:00:00+06:00'));return list.map(item=>({...item,hour:item.schedule.at.getHours(),weekday:item.schedule.at.getDay()}))});
  assert.equal(plans.filter(x=>x.extra.kind==='verse').length,30);assert.equal(plans.filter(x=>x.extra.kind==='hadith').length,30);
  assert.ok(plans.filter(x=>x.extra.kind==='verse').every(x=>x.hour===8));assert.ok(plans.filter(x=>x.extra.kind==='hadith').every(x=>x.hour===20));
  assert.ok(plans.filter(x=>x.id>=6200&&x.id<6300).every(x=>x.weekday===5&&x.hour===9));
  const calendar=await page.evaluate(async()=>{const list=await TadabburCompanion.buildNotifications(new Date('2027-02-01T07:00:00+06:00'));return list.filter(x=>x.extra.view==='calendar').map(x=>({body:x.body,hour:x.schedule.at.getHours()}))});
  assert.ok(calendar.length>0);assert.ok(calendar.every(x=>x.hour===18&&x.body.includes('local moon-sighting')));
  // Notification text is taken from the same bundled source as the reading destination.
  const verse=scheduled.find(x=>x.extra.kind==='verse');
  await page.evaluate(extra=>window.__notificationCalls.action({notification:{extra}}),verse.extra);
  await page.locator(`[data-k="${verse.extra.verse}"]:visible`).first().waitFor();
  const sourceVerse=await page.locator(`[data-k="${verse.extra.verse}"]:visible`).first().locator('.tr').innerText();
  assert.equal(sourceVerse.trim(),verse.body.trim());
  const hadith=scheduled.find(x=>x.extra.kind==='hadith');await page.evaluate(extra=>window.__notificationCalls.action({notification:{extra}}),hadith.extra);
  await page.locator('#drawer.open').waitFor();assert.match(await page.locator('#drT').innerText(),/Nawawi/i);
  assert.ok((await page.locator('#drB').innerText()).includes(hadith.body.slice(0,80)));
  await page.goto(appOrigin+'/#notifications');await page.locator('#verseTime').fill('09:30');await page.locator('#verseTime').blur();
  await page.reload();await page.waitForFunction(()=>!document.querySelector('#intro'));assert.equal(await page.locator('#verseTime').inputValue(),'09:30');
  assert.deepEqual(errors,[]);
  console.log('PASS: default-on categories, chosen local times, no automatic permission prompt, 30-day schedules without a city, Friday/calendar dates, unique IDs, cancellation ownership, exact source text, notification tap destinations and persisted preferences.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
