const fs=require('node:fs'),assert=require('node:assert/strict');fs.mkdirSync('test-fixtures/content/data/hadith-bn',{recursive:true});
const collections=['bukhari','muslim','abudawud','tirmidhi','nasai','ibnmajah','malik','nawawi'];
(async()=>{for(let i=0;i<collections.length;i+=3)await Promise.all(collections.slice(i,i+3).map(async key=>{
 const source=`https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ben-${key}.json`;
 const r=await fetch(source,{signal:AbortSignal.timeout(45000)});assert.equal(r.status,200,source);const edition=await r.json();
 const hadiths={};for(const h of edition.hadiths){if(h.text?.trim()){assert.match(h.text,/[\u0980-\u09ff]/);hadiths[String(h.hadithnumber)]=h.text}}
 fs.writeFileSync(`test-fixtures/content/data/hadith-bn/${key}.json`,JSON.stringify({source,edition:`ben-${key}`,hadiths}));console.log(`Stored ${key}: ${Object.keys(hadiths).length} Bengali narrations in a test-fixture snapshot outside the APK.`);
}));})().catch(e=>{console.error(e);process.exitCode=1});
