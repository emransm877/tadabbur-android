const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const core = require('../www/lib/search-core.js');
const root = path.resolve('www');
const load = async file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
const categories = ['quran', 'hadith', 'tafsir', 'asbab', 'duas', 'names'];

(async () => {
  assert.equal(core.digits('٢:٢٥٥ ২:২৫৫ ۴۲'), '2:255 2:255 42');
  assert.equal(core.normalize('ٱلْفَاتِحَة'), core.normalize('الفاتحة'));
  const events = [], files = new Set();
  await core.search({ q: 'mercy', cats: Object.fromEntries(categories.map(cat => [cat, true])) }, async file => { files.add(file); return load(file); }, event => events.push(event));
  const groups = Object.fromEntries(events.filter(event => event.cat).map(event => [event.cat, event]));
  assert.deepEqual(events.at(-1).errors, []);
  const literalHit = text => String(text || '').toLowerCase().includes('mercy');
  const counts = Object.fromEntries(categories.map(cat => [cat, 0]));
  for (let j = 1; j <= 30; j++) counts.quran += (await load('data/juz/' + j + '.json')).filter(row => [row[3], row[4], row[5]].some(literalHit)).length;
  const asbab = await load('data/asbab.json'); counts.asbab = asbab.items.filter(item => literalHit(item.t)).length;
  const duas = await load('data/duas.json'); counts.duas = duas.chapters.reduce((n, chapter) => n + chapter.items.filter(item => [item.ar, item.en, item.bn, item.tl, chapter.en].some(literalHit)).length, 0);
  const names = await load('data/names99.json'); counts.names = names.names.filter(item => [item.ar, item.tr, item.en].some(literalHit)).length;
  for (let surah = 1; surah <= 114; surah++) {
    const tafsir = await load('data/tafsir/' + surah + '.json');
    counts.tafsir += tafsir.t.filter((text, index) => tafsir.i.includes(index) && literalHit(text)).length;
  }
  const collections = await load('data/hadith/collections.json');
  for (const collection of collections) for (let chunk = 0; chunk < collection.chunks.length; chunk++) counts.hadith += (await load('data/hadith/' + collection.key + '/' + chunk + '.json')).filter(row => [row[1], row[2]].some(literalHit)).length;
  for (const category of categories) assert.equal(groups[category].n, counts[category], category + ' count matches a separate literal scan');
  for (const group of Object.values(groups)) for (const item of group.items) {
    assert.ok(literalHit(item.txt), 'The displayed source field contains the match');
    if (item.t === 'h') assert.equal(typeof item.num, 'number');
    if (item.t === 'f') assert.ok(item.verses.length && item.verses[0] > 0);
  }
  const parts = core.snippet('رَبِّ الْعَالَمِينَ', 'رب');
  assert.equal(core.normalize(parts.match), 'رب');
  assert.equal(core.snippet('x😀 mercy', 'mercy').match, 'mercy');
  const chapter = duas.chapters.find(item => item.id === 27), chapterEvents = [];
  await core.search({ q: chapter.bn, cats: { duas: true } }, load, event => chapterEvents.push(event));
  const chapterResults = chapterEvents.find(event => event.cat === 'duas');
  for (const item of chapter.items) assert.ok(chapterResults.items.some(result => result.id === item.id), 'Bengali chapter title finds its own duas');
  let attempts = 0;
  const retry = core.createLoader(async () => {
    attempts++;
    if (attempts === 1) throw new Error('Simulated temporary failure');
    return { ok: true, text: async () => '{"retried":true}' };
  }, 'http://localhost/');
  await assert.rejects(retry('test.json'));
  assert.deepEqual(await retry('test.json'), { retried: true });
  assert.equal(attempts, 2);
  let cancelled = true;
  const stopped = [];
  await core.search({ q: 'mercy', cats: { hadith: true } }, load, event => stopped.push(event), () => !cancelled);
  assert.deepEqual(stopped, []);
  console.log(JSON.stringify({ result: 'PASS', query: 'mercy', independentCounts: counts, bundledFilesRead: files.size, retryAndCancellation: 'passed' }, null, 2));
})().catch(error => { console.error(error); process.exitCode = 1; });
