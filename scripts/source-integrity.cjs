const {sourceFile}=require('./content-api-fixtures.cjs');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const receipt='docs/reviews/source-hashes.json';
const digest=file=>crypto.createHash('sha256').update(fs.readFileSync(sourceFile(file))).digest('hex');
const files=['www/data/quran-transliteration.json',...fs.readdirSync(path.dirname(sourceFile('data/hadith-bn/abudawud.json'))).filter(x=>x.endsWith('.json')).map(x=>'www/data/hadith-bn/'+x),...fs.readdirSync(path.dirname(sourceFile('data/pronunciation-bn/1-0.png'))).filter(x=>x.endsWith('.png')).map(x=>'www/data/pronunciation-bn/'+x)].sort();
const recorded=Object.fromEntries(files.map(file=>[file,digest(file)]));
if(process.argv.includes('--record')){fs.mkdirSync(path.dirname(receipt),{recursive:true});fs.writeFileSync(receipt,JSON.stringify({date:'2026-12-04',algorithm:'SHA-256',note:'Frozen downloaded-source snapshot. Origin comparisons and limitations are in content-source-review.md; hashes establish local integrity, not redistribution permission.',files:recorded},null,2)+'\n')}
else{assert.deepEqual(recorded,JSON.parse(fs.readFileSync(receipt,'utf8')).files,'Downloaded source snapshots changed; compare upstream before accepting a new receipt')}
const transliteration=JSON.parse(fs.readFileSync(sourceFile('data/quran-transliteration.json'),'utf8'));assert.equal(Object.keys(transliteration.verses).length,6236);assert.equal(digest('www/data/quran-transliteration.json'),'5c7043102d9ff0b7f3b9c3a17efaf838b133146b1d86b9f225c49d96e0635e5b');
let hadith=0;for(const file of files.filter(x=>x.includes('/hadith-bn/')))hadith+=Object.keys(JSON.parse(fs.readFileSync(sourceFile(file),'utf8')).hadiths).length;assert.equal(hadith,35837);
assert.equal(files.filter(x=>x.endsWith('.png')).length,6237);
assert.ok(!fs.readFileSync('www/lib/arabic-reader.js','utf8').includes('transliterate('),'No generated letter conversion remains');
console.log(`PASS: ${files.length} frozen-source SHA-256 checks, 6236 English guides, 6237 Bengali plates, 35837 Bengali hadith texts; no letter-generated pronunciation.`);
