/* Explicit deterministic API responses for browser tests. Never loaded by production. */
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const appOrigin=new URL(process.env.TADABBUR_TEST_URL||'http://127.0.0.1:8767').origin;
const commit='ef592ee9e807ba962cba094fec61277f2124e4b1';
const corpusBases=[`https://raw.githubusercontent.com/emransm877/tadabbur-android/${commit}/www/`,`https://cdn.jsdelivr.net/gh/emransm877/tadabbur-android@${commit}/www/`];
function sourceFile(file){
 const relative=String(file).replace(/^www\//,'').replace(/\\/g,'/');
 if(!relative.startsWith('data/')||relative.split('/').includes('..'))throw Error('Invalid content fixture path: '+file);
 const archived=path.join(root,'test-fixtures/content',relative);
 if(fs.existsSync(archived))return archived;
 return path.join(root,'www',relative);
}
function readFixture(file,encoding='utf8'){return fs.readFileSync(sourceFile(file),encoding)}
function corpusPath(url){for(const base of corpusBases)if(url.startsWith(base)){const relative=url.slice(base.length);if(/^data\/(?:juz\/\d+|tafsir\/\d+|hadith\/(?:collections|[a-z]+\/\d+)|asbab|duas|names99|hadith)\.json$/.test(relative))return relative}return null}
async function routeContentApis(pageOrContext){
 const context=typeof pageOrContext.context==='function'?pageOrContext.context():pageOrContext;
 const requests=[];
 const headers={'access-control-allow-origin':'*'};
 const respond=async route=>{
  const url=route.request().url(),relative=corpusPath(url);
  if(relative){requests.push(url);return route.fulfill({status:200,contentType:'application/json',headers,body:readFixture(relative)})}
  let match=/^https:\/\/(?:cdn\.jsdelivr\.net\/gh\/fawazahmed0\/hadith-api@1|raw\.githubusercontent\.com\/fawazahmed0\/hadith-api\/1)\/editions\/ben-([a-z]+)\.json$/.exec(url);
  if(match){const stored=JSON.parse(readFixture('data/hadith-bn/'+match[1]+'.json'));requests.push(url);return route.fulfill({status:200,contentType:'application/json',headers,body:JSON.stringify({hadiths:Object.entries(stored.hadiths).map(([hadithnumber,text])=>({hadithnumber:Number(hadithnumber),text}))})})}
  match=/^https:\/\/api\.alquran\.cloud\/v1\/juz\/(\d+)\/en\.transliteration$/.exec(url);
  if(match){
   const stored=JSON.parse(readFixture('data/quran-transliteration.json')),rows=JSON.parse(readFixture('data/juz/'+match[1]+'.json'));
   const ayahs=rows.map(row=>({surah:{number:row[0]},numberInSurah:row[1],text:stored.verses[row[0]+':'+row[1]]}));
   requests.push(url);return route.fulfill({status:200,contentType:'application/json',headers,body:JSON.stringify({code:200,status:'OK',data:{ayahs}})})
  }
  if(url==='https://api.alquran.cloud/v1/quran/en.transliteration'){
   const stored=JSON.parse(readFixture('data/quran-transliteration.json')),surahs=new Map();
   for(const [key,text]of Object.entries(stored.verses)){const [number,numberInSurah]=key.split(':').map(Number);if(!surahs.has(number))surahs.set(number,{number,ayahs:[]});surahs.get(number).ayahs.push({numberInSurah,text})}
   requests.push(url);return route.fulfill({status:200,contentType:'application/json',headers,body:JSON.stringify({code:200,status:'OK',data:{surahs:[...surahs.values()]}})})
  }
  match=/^https:\/\/quranapibn\.sayed\.app\/images\/bengaliP\/(\d+)\/\1-(\d+)\.png$/.exec(url);
  if(match){requests.push(url);return route.fulfill({status:200,contentType:'image/png',headers,body:readFixture(`data/pronunciation-bn/${match[1]}-${match[2]}.png`,null)})}
  return route.fallback();
 };
 // Context routing covers dedicated search-worker fetches as well as page requests.
 await context.route(/^https:\/\//,respond);
 return {requests,corpusPath};
}
module.exports={appOrigin,sourceFile,readFixture,routeContentApis,corpusPath,corpusBases};
