const {appOrigin}=require('./content-api-fixtures.cjs');
const {sourceFile,routeContentApis}=require('./content-api-fixtures.cjs');
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const original=fs.readFileSync(sourceFile('data/duas.json'));
// Byte-for-byte baseline from published snapshot ef592ee9e807ba962cba094fec61277f2124e4b1.
assert.equal(crypto.createHash('sha256').update(original).digest('hex'),'91bd2c60674785cfcfa1cd2e9b7dc6a86d43a594da012a9b8e2a1a4baace70e7','Original religious wording and reference fields are unchanged');
const data=JSON.parse(original),supplement=JSON.parse(fs.readFileSync('www/data/dua-references.json','utf8')),evidence=JSON.parse(fs.readFileSync('docs/reviews/recovered-dua-reference-evidence.json','utf8'));
const missing=data.chapters.flatMap(ch=>ch.items.filter(x=>!x.ref).map(x=>({id:x.id,chapter:ch.id,ar:x.ar})));
assert.equal(missing.length,19);assert.deepEqual(Object.keys(supplement.references).sort(),missing.map(x=>String(x.id)).sort());
for(const item of missing){const recorded=evidence.items.find(x=>x.id===item.id);assert.equal(recorded.localArabic,item.ar);assert.deepEqual(supplement.references[item.id],recorded.sources);assert.ok(recorded.sources.every(x=>x.reference&&x.sourceText&&x.chapter));}
assert.match(supplement.source,/github\.com\/asellam\/HisnElMuslim\/blob\/[a-f0-9]{40}\/hisn\.json$/);
console.log('PASS: all 19 empty reference fields have traceable supplementary citations; original dataset unchanged.');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:320,height:800},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  for(const chapter of [...new Set(missing.map(x=>x.chapter))]){
   await routeContentApis(page);
  await page.goto(appOrigin+'/#duas-'+chapter);await page.waitForFunction(()=>!document.querySelector('#intro'));
   for(const item of missing.filter(x=>x.chapter===chapter)){
    await page.evaluate(id=>TadabburDuas.reveal(id),item.id);const card=page.locator('#dua-'+item.id);await card.waitFor();
    const text=await card.locator('.meta .src').innerText();
    for(const ref of supplement.references[item.id])assert.ok(text.replace(/\s+/g,' ').includes(ref.reference.replace(/\s+/g,' ')),'Recovered reference visible: '+item.id);
    assert.equal(await card.getByRole('link',{name:'Reference source',exact:true}).getAttribute('href'),supplement.source);
    assert.ok(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Card fits at320px: '+item.id);
   }
   if(chapter===13||chapter===27){const item=chapter===13?20:77;await page.evaluate(id=>TadabburDuas.reveal(id),item);await page.locator('#dua-'+item).scrollIntoViewIfNeeded();await page.screenshot({path:'D:/LOCO/tadabbur-design-drafts/dua-recovered-'+item+'.png'});}
  }
  assert.deepEqual(errors,[]);console.log('PASS: 19 recovered references render in their real chapters with source links, no horizontal overflow or runtime errors.');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
