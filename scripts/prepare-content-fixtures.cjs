/* Explicit test-only provisioning. Never writes content into www or runs an Android build. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),archive=path.join(root,'test-fixtures/content');
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
function destination(relative){assert.ok(relative.startsWith('data/')&&!relative.split('/').includes('..'));const file=path.resolve(archive,relative);assert.ok(file.startsWith(archive+path.sep));return file}
async function save(relative,expected,download){
 const file=destination(relative);if(fs.existsSync(file)&&hash(fs.readFileSync(file))===expected)return;
 const metadata=path.join(root,'www',relative);
 const bytes=fs.existsSync(metadata)&&hash(fs.readFileSync(metadata))===expected?fs.readFileSync(metadata):await download();
 assert.equal(hash(bytes),expected,'Source changed; independently review before updating receipt: '+relative);
 fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,bytes);
}
async function get(url){const response=await fetch(url,{signal:AbortSignal.timeout(45000)});assert.equal(response.status,200,url);return Buffer.from(await response.arrayBuffer())}
async function batches(items,worker){for(let i=0;i<items.length;i+=5)await Promise.all(items.slice(i,i+5).map(worker))}
(async()=>{
 const original=JSON.parse(fs.readFileSync(path.join(root,'docs/reviews/online-original-snapshot-verification.json'),'utf8'));
 await batches(original.records,record=>save(record.path.replace(/^www\//,''),record.sha256,()=>get(record.url)));
 console.log('PASS: '+original.count+' exact original JSON fixtures ready outside www.');
 if(!process.argv.includes('--all'))return;
 const frozen=JSON.parse(fs.readFileSync(path.join(root,'docs/reviews/source-hashes.json'),'utf8')).files;
 const api=require('../www/lib/content-api.js'),client=api.createClient(fetch);
 const pronunciation='www/data/quran-transliteration.json';
 await save(pronunciation.replace(/^www\//,''),frozen[pronunciation],async()=>{
  const url='https://api.alquran.cloud/v1/quran/en.transliteration',data=JSON.parse(await get(url)),verses={};
  for(const surah of data.data.surahs)for(const ayah of surah.ayahs)verses[surah.number+':'+ayah.numberInSurah]=ayah.text;
  return Buffer.from(JSON.stringify({edition:data.data.edition,source:url,retrieved:'2026-12-04',verses}));
 });
 await batches(Object.entries(frozen).filter(([file])=>file.includes('/hadith-bn/')),async([file,expected])=>save(file.replace(/^www\//,''),expected,async()=>Buffer.from(JSON.stringify(await client.json(file.replace(/^www\//,''))))));
 await batches(Object.entries(frozen).filter(([file])=>file.endsWith('.png')),async([file,expected])=>save(file.replace(/^www\//,''),expected,()=>{const m=file.match(/\/(\d+)-(\d+)\.png$/);return get(api.pronunciationImage(Number(m[1]),Number(m[2])))}));
 console.log('PASS: all '+Object.keys(frozen).length+' frozen pronunciation/hadith fixtures ready, hashes verified, not packaged.');
})().catch(error=>{console.error(error);process.exitCode=1});
