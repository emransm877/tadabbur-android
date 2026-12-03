const assert=require('node:assert/strict'),path=require('node:path');
const cacheApi=require('../www/lib/content-cache.js'),content=require('../www/lib/content-api.js');
const {chromium}=require('playwright-core');
const tick=()=>new Promise(resolve=>setTimeout(resolve,5));
(async()=>{
 const records=new Map(),cache={get:async key=>records.get(key)||null,put:async(key,value)=>{records.set(key,{value,at:Date.now()});return true}};
 let calls=0,fail=false;const states=[];
 const client=content.createClient(async()=>{calls++;if(fail)throw Error('offline');return{ok:true,json:async()=>({names:[{n:1,ar:'source',tr:'Source',en:'Original source'}]})}},{cache,onState:event=>states.push(event)});
 const first=await client.json('data/names99.json');assert.equal(calls,1);fail=true;assert.deepEqual(await client.json('data/names99.json'),first);assert.equal(calls,1,'Pinned source is cache-first offline');assert.ok([...records.keys()][0].includes(content.snapshot));assert.ok([...records.keys()][0].includes(content.describe('data/names99.json').urls[0]));assert.deepEqual(states.map(event=>event.state),['loading','ready','ready']);
 let refreshed=0;assert.deepEqual(await client.cached('https://example.test/moving',async()=>({edition:1})),{edition:1});const movingKey=[...records.keys()].find(key=>key.endsWith('https://example.test/moving'));records.get(movingKey).at=Date.now()-25*60*60*1000;
 let completeRefresh;const stale=await client.cached('https://example.test/moving',()=>{refreshed++;return new Promise(resolve=>completeRefresh=resolve)});assert.deepEqual(stale,{edition:1});assert.equal(refreshed,1);assert.deepEqual(await client.cached('https://example.test/moving',()=>{throw Error('duplicate refresh')}),{edition:1});completeRefresh({edition:2});await tick();assert.deepEqual(await client.cached('https://example.test/moving',()=>{throw Error('still fresh')}),{edition:2});
 records.get(movingKey).at=0;assert.deepEqual(await client.cached('https://example.test/moving',async()=>{throw Error('offline refresh')}),{edition:2});await tick();assert.deepEqual(records.get(movingKey).value,{edition:2},'Quiet refresh failure preserves cached value');
 let reads=0;const uncached=content.createClient(async()=>({ok:true,json:async()=>{reads++;return{names:[{n:1}]}}}),{cache:false});await uncached.json('data/names99.json');await uncached.json('data/names99.json');assert.equal(reads,2);
 const invalidRecords=new Map(),invalid=content.createClient(async()=>({ok:true,json:async()=>({error:'not corpus'})}),{cache:{get:async()=>null,put:async(key,value)=>invalidRecords.set(key,value)}});await assert.rejects(invalid.json('data/names99.json'));assert.equal(invalidRecords.size,0);
 const disabled=cacheApi.createCache({indexedDB:null});assert.equal(await disabled.get('x'),null);assert.equal(await disabled.put('x',{value:1}),false);
 const throwing=content.createClient(async()=>({ok:true,json:async()=>({names:[{n:1}]})}),{cache:{get:async()=>{throw Error('unavailable')},put:async()=>{throw Error('quota')}}});assert.deepEqual(await throwing.json('data/names99.json'),{names:[{n:1}]});
 console.log('PASS: pinned offline reuse, source/schema identity, TTL stale refresh/coalescing/failure, cache:false, invalid-response rejection, disabled/quota storage fallback.');
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try{
  const page=await browser.newPage();await page.route(/^https:\/\//,route=>route.abort());await page.goto('http://127.0.0.1:8767/');await page.addScriptTag({path:path.resolve('www/lib/content-cache.js')});
  const dbName='tdb-cache-test-'+Date.now();
  const result=await page.evaluate(async name=>{
   const cache=TadabburContentCache.createCache({name,budget:140});
   const a={text:'a'.repeat(45)},b={text:'b'.repeat(45)},c={text:'c'.repeat(45)};
   const writes=[await cache.put('a',a),await cache.put('b',b)];await new Promise(resolve=>setTimeout(resolve,5));await cache.get('a');await new Promise(resolve=>setTimeout(resolve,5));await cache.put('c',c);
   const retained={a:!!await cache.get('a'),b:!!await cache.get('b'),c:!!await cache.get('c')};
   const huge=await cache.put('huge','x'.repeat(200));const blob=new Blob(['cached image bytes'],{type:'image/png'});const blobWrite=await cache.put('png',blob),stored=await cache.get('png');
   await cache.put('persist',{ok:true});return{writes,retained,huge,blobWrite,blobType:stored.value.type,blobText:await stored.value.text(),at:stored.at};
  },dbName);
  assert.deepEqual(result.writes,[true,true]);assert.deepEqual(result.retained,{a:true,b:false,c:true});assert.equal(result.huge,false);assert.equal(result.blobWrite,true);assert.equal(result.blobType,'image/png');assert.equal(result.blobText,'cached image bytes');assert.ok(result.at>Date.now()-60000);
  await page.reload();await page.addScriptTag({path:path.resolve('www/lib/content-cache.js')});assert.deepEqual(await page.evaluate(async name=>(await TadabburContentCache.createCache({name,budget:140}).get('persist')).value,dbName),{ok:true});
  const workerResult=await page.evaluate(async name=>new Promise((resolve,reject)=>{const source='importScripts("'+location.origin+'/lib/content-cache.js");TadabburContentCache.createCache({name:'+JSON.stringify(name)+',budget:140}).get("persist").then(value=>postMessage(value));';const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'})),worker=new Worker(url);worker.onmessage=event=>{worker.terminate();URL.revokeObjectURL(url);resolve(event.data)};worker.onerror=error=>{worker.terminate();URL.revokeObjectURL(url);reject(Error(error.message))}}),dbName);assert.deepEqual(workerResult.value,{ok:true});
  console.log('PASS: real IndexedDB JSON/Blob storage, metadata LRU eviction, oversized-response refusal, persistence across reload and shared worker read.');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
