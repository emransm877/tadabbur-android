/* Published content, fetched on demand. No packaged corpus or generated religious wording. */
(function(root){
 'use strict';
 const snapshot='ef592ee9e807ba962cba094fec61277f2124e4b1';
 const originalBases=['https://raw.githubusercontent.com/emransm877/tadabbur-android/'+snapshot+'/www/','https://cdn.jsdelivr.net/gh/emransm877/tadabbur-android@'+snapshot+'/www/'];
 const books=new Set(['bukhari','muslim','abudawud','tirmidhi','nasai','ibnmajah','malik','nawawi']);
 const original=/^data\/(?:juz\/(?:[1-9]|[12]\d|30)\.json|tafsir\/(?:[1-9]|[1-9]\d|10\d|11[0-4])\.json|hadith\/(?:collections\.json|[a-z]+\/\d+\.json)|(?:hadith|asbab|duas|names99)\.json)$/;
 function describe(path){
  if(original.test(path))return {kind:'original',path,urls:originalBases.map(base=>base+path)};
  let match=path.match(/^data\/hadith-bn\/([a-z]+)\.json$/);
  if(match&&books.has(match[1]))return {kind:'bengali-hadith',book:match[1],urls:['https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ben-'+match[1]+'.json','https://raw.githubusercontent.com/fawazahmed0/hadith-api/1/editions/ben-'+match[1]+'.json']};
  match=path.match(/^data\/quran-transliteration(?:\/(\d+))?\.json$/);
  if(match&&(!match[1]||Number(match[1])>=1&&Number(match[1])<=30))return {kind:'pronunciation',urls:match[1]?['https://api.alquran.cloud/v1/juz/'+Number(match[1])+'/en.transliteration','https://api.alquran.cloud/v1/quran/en.transliteration']:['https://api.alquran.cloud/v1/quran/en.transliteration']};
  return null;
 }
 function adapt(description,data){
  if(description.kind==='bengali-hadith'){
   if(!Array.isArray(data.hadiths))throw Error('Invalid hadith response');
   const hadiths={};for(const item of data.hadiths)if(typeof item.text==='string'&&item.text.trim())hadiths[String(item.hadithnumber)]=item.text;
   if(!Object.keys(hadiths).length)throw Error('Invalid hadith response');
   return {source:description.urls[0],edition:'ben-'+description.book,hadiths};
  }
  if(description.kind==='pronunciation'){
   const verses={};
   if(Array.isArray(data.data?.surahs))for(const surah of data.data.surahs)for(const ayah of surah.ayahs)verses[surah.number+':'+ayah.numberInSurah]=ayah.text;
   else if(Array.isArray(data.data?.ayahs))for(const ayah of data.data.ayahs)verses[ayah.surah.number+':'+ayah.numberInSurah]=ayah.text;
   if(!Object.keys(verses).length||Object.values(verses).some(value=>typeof value!=='string'))throw Error('Invalid pronunciation response');
   return {source:description.urls[0],verses};
  }
  const path=description.path;
  let valid=false;
  if(/^data\/juz\//.test(path))valid=Array.isArray(data)&&data.length>0&&data.every(row=>Array.isArray(row)&&row.length>=6&&typeof row[3]==='string'&&typeof row[4]==='string'&&typeof row[5]==='string');
  else if(/^data\/tafsir\//.test(path))valid=Array.isArray(data?.t)&&data.t.every(text=>typeof text==='string')&&Array.isArray(data.i)&&data.i.every(index=>Number.isInteger(index));
  else if(path==='data/hadith/collections.json')valid=Array.isArray(data)&&data.length>0&&data.every(item=>typeof item.key==='string'&&Array.isArray(item.chunks));
  else if(/^data\/hadith\//.test(path))valid=Array.isArray(data)&&data.every(row=>Array.isArray(row)&&row.length>=3&&typeof row[1]==='string');
  else if(path==='data/hadith.json'||path==='data/asbab.json')valid=Array.isArray(data?.items)&&data.map&&typeof data.map==='object';
  else if(path==='data/duas.json')valid=Array.isArray(data?.chapters)&&data.chapters.every(chapter=>Array.isArray(chapter.items));
  else if(path==='data/names99.json')valid=Array.isArray(data?.names)&&data.names.length>0;
  if(!valid)throw Error('Invalid content response');return data;
 }
 function createClient(fetcher,options={}){
  const pending=new Map(),refreshing=new Map(),jsonPending=new Map();
  const cache=options.cache===false?null:options.cache&&typeof options.cache.get==='function'?options.cache:root.TadabburContentCache||null;
  const namespace='tdb-content:schema1:'+snapshot+':',day=24*60*60*1000;
  const signal=(detail)=>{if(typeof options.onState==='function')options.onState(detail)};
  const readCache=async key=>{try{return await cache?.get(key)}catch{return null}};
  const writeCache=async(key,value)=>{try{await cache?.put(key,value)}catch{}};
  function refresh(key,loader){
   if(refreshing.has(key))return refreshing.get(key);
   const task=Promise.resolve().then(loader).then(async value=>{if(value===undefined)throw Error('Invalid content response');await writeCache(key,value);return value}).finally(()=>refreshing.delete(key));
   refreshing.set(key,task);return task;
  }
  function cached(key,loader,policy={}){
   const identity=namespace+key;if(pending.has(identity))return pending.get(identity);
   const task=(async()=>{
    const record=await readCache(identity);
    if(record&&Object.prototype.hasOwnProperty.call(record,'value')){
     if(!policy.immutable&&(!Number.isFinite(record.at)||Date.now()-record.at>(policy.maxAge??day)))refresh(identity,loader).catch(()=>{});
     return record.value;
    }
    policy.onMiss?.();return refresh(identity,loader);
   })().finally(()=>pending.delete(identity));pending.set(identity,task);return task;
  }
  async function request(description){
   let cause;
   for(const url of description.urls){
    const controller=new AbortController();let timer;
    try{
     const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error('Request timed out'))},options.timeout||12000)});
     const data=await Promise.race([(async()=>{const response=await fetcher(url,{signal:controller.signal,credentials:'omit',cache:'no-store'});if(!response.ok)throw Error('HTTP '+response.status);return response.json()})(),timeout]);
     return adapt(description,data);
    }catch(error){cause=error}finally{clearTimeout(timer)}
   }
   const error=new Error('Online content could not be loaded. Check your connection and retry.');error.code='TADABBUR_CONTENT_UNAVAILABLE';error.cause=cause;throw error;
  }
  function json(path){
   const description=describe(path);if(!description)return Promise.reject(Error('Unknown content path: '+path));
   if(jsonPending.has(path))return jsonPending.get(path);
   const key='json:'+description.urls.join('|');
   const task=cached(key,()=>request(description),{immutable:description.kind==='original',maxAge:day,onMiss:()=>signal({path,state:'loading'})}).then(data=>{signal({path,state:'ready'});return data},error=>{signal({path,state:'error'});throw error}).finally(()=>jsonPending.delete(path));
   jsonPending.set(path,task);return task;
  }
  return {json,cached};
 }
 const api={snapshot,describe,isContent:path=>Boolean(describe(path)),createClient,pronunciationImage:(surah,ayah)=>'https://quranapibn.sayed.app/images/bengaliP/'+surah+'/'+surah+'-'+ayah+'.png',pronunciationImageFallback:(surah,ayah)=>'https://quran.gov.bd/quran/bengaliP/'+surah+'/'+surah+'-'+ayah+'.png'};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 root.TadabburContent=api;
 if(typeof document!=='undefined')api.client=createClient(root.fetch.bind(root),{onState:detail=>document.dispatchEvent(new CustomEvent('tadabbur-content-state',{detail}))});
})(typeof self!=='undefined'?self:globalThis);
