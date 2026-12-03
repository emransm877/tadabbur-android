(function (root) {
  'use strict';
  function digits(text) {
    return String(text || '').replace(/[٠-٩۰-۹০-৯]/g, char => {
      const n = char.charCodeAt(0);
      return String(n >= 0x9e6 ? n - 0x9e6 : n >= 0x6f0 ? n - 0x6f0 : n - 0x660);
    });
  }
  function normalize(text) {
    return digits(text).normalize('NFKD').replace(/[\u064b-\u065f\u0670\u06d6-\u06ed\u0640\u0300-\u036f]/g, '')
      .replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[’‘]/g, "'").toLowerCase().replace(/\s+/g, ' ').trim();
  }
  function tokens(text) { return normalize(text).split(/\s+/).filter(Boolean); }
  function matches(text, words) { const value = normalize(text); return words.every(word => value.includes(word)); }
  function preview(fields, words) {
    const valid = fields.filter(text => typeof text === 'string' && text.trim());
    return valid.find(text => matches(text, words)) || valid.find(text => words.some(word => normalize(text).includes(word))) || valid[0] || '';
  }
  // Preserve original offsets while matching normalized Arabic, Bengali and Latin text.
  function snippet(text, query, radius = 90) {
    const source = String(text || '');
    let normalized = '', positions = [];
    for (let index = 0; index < source.length;) {
      const char = String.fromCodePoint(source.codePointAt(index));
      const value = normalize(char);
      for (let unit = 0; unit < value.length; unit++) { normalized += value[unit]; positions.push({ start: index, end: index + char.length }); }
      if (/\s/.test(char)) { normalized += ' '; positions.push({ start: index, end: index + char.length }); }
      index += char.length;
    }
    let offset = -1, word = '';
    for (const token of tokens(query)) { const found = normalized.indexOf(token); if (found >= 0 && (offset < 0 || found < offset)) { offset = found; word = token; } }
    if (offset < 0) return { before: source.slice(0, 180), match: '', after: '', leading: false, trailing: source.length > 180 };
    const start = positions[offset].start, end = positions[offset + word.length - 1].end;
    const from = Math.max(0, start - radius), to = Math.min(source.length, end + radius);
    return { before: source.slice(from, start), match: source.slice(start, end), after: source.slice(end, to), leading: from > 0, trailing: to < source.length };
  }
  function accumulator(query, limit = 40) {
    let count = 0; const exact = [], other = [];
    return {
      add(result, text) { count++; const target = normalize(text).includes(normalize(query)) ? exact : other; if (target.length < limit) target.push(result); },
      result() { return { n: count, items: exact.concat(other).slice(0, limit) }; }
    };
  }
  function createLoader(fetcher, base, budget = 12 * 1024 * 1024) {
    const cache = new Map(), pending = new Map(); let used = 0;
    // The content client coalesces requests but retains no corpus cache of its own.
    const content = root.TadabburContent, client = content && content.createClient(fetcher);
    return async function load(path) {
      if (cache.has(path)) { const entry = cache.get(path); cache.delete(path); cache.set(path, entry); return entry.value; }
      if (pending.has(path)) return pending.get(path);
      const task = (async () => {
        let value, bytes;
        if (client && content.isContent(path)) {
          value = await client.json(path); bytes = JSON.stringify(value).length * 2;
        } else {
          const response = await fetcher(new URL(path, base).href);
          if (!response.ok) throw new Error('Could not load ' + path);
          const text = await response.text(); value = JSON.parse(text); bytes = text.length * 2;
        }
        if (bytes <= budget) {
          while (used + bytes > budget && cache.size) { const key = cache.keys().next().value; used -= cache.get(key).bytes; cache.delete(key); }
          cache.set(path, { value, bytes }); used += bytes;
        }
        return value;
      })();
      pending.set(path, task);
      try { return await task; } finally { pending.delete(path); }
    };
  }
  async function scanBatches(items, loadItem, consume, current) {
    // Fetch only five chunks at a time; process in source order to preserve ranking.
    for (let offset = 0; offset < items.length && current(); offset += 5) {
      const batch = items.slice(offset, offset + 5);
      const results = await Promise.allSettled(batch.map(loadItem));
      for (let index = 0; index < results.length; index++) {
        if (!current()) return;
        const result = results[index];
        if (result.status === 'rejected') throw result.reason;
        consume(result.value, batch[index]);
      }
      // Cached loads can otherwise keep the worker in a microtask-only loop and
      // prevent queued query/cancel messages from being handled until it finishes.
      await new Promise(resolve => setTimeout(resolve, 0));
    }
  }
  async function search(request, load, emit, current = () => true) {
    const words = tokens(request.q), cats = request.cats, errors = [];
    if (!words.length) { emit({ done: true, errors }); return; }
    for (const cat of ['quran', 'asbab', 'duas', 'names', 'tafsir', 'hadith']) {
      if (!cats[cat] || !current()) continue;
      const acc = accumulator(request.q, request.limits && request.limits[cat] || 40);
      const progress = (label, done, total) => { if (current()) emit({ prog: [label, done, total] }); };
      try {
        if (cat === 'quran') {
          await scanBatches(Array.from({ length: 30 }, (_, index) => index + 1), part => load('data/juz/' + part + '.json'), (source, part) => {
            for (const row of source) {
              const fields = [row[3], row[4], row[5]];
              if (matches(fields.join(' '), words)) acc.add({ t: 'v', k: row[0] + ':' + row[1], p: row[2], txt: preview(fields, words) }, fields.join(' '));
            }
            progress('Qur’an', part, 30);
          }, current);
        } else if (cat === 'asbab') {
          const source = await load('data/asbab.json');
          source.items.forEach((item, index) => { if (matches(item.t, words)) acc.add({ t: 'a', k: item.s + ':' + item.a[0], src: item.src, report: index, verses: item.a, txt: item.t }, item.t); });
        } else if (cat === 'duas') {
          const source = await load('data/duas.json');
          for (const chapter of source.chapters) for (const item of chapter.items) {
            const fields = [item.ar, item.en, item.bn, item.id === 125 ? null : item.tl, chapter.en, chapter.bn, chapter.ar].filter(x => typeof x === 'string');
            if (matches(fields.join(' '), words)) acc.add({ t: 'd', ch: chapter.id, id: item.id, title: chapter.en, txt: preview(fields, words) }, fields.join(' '));
          }
        } else if (cat === 'names') {
          const source = await load('data/names99.json');
          for (const item of source.names) {
            const fields = [item.ar, item.tr, item.en];
            if (matches(fields.join(' '), words)) acc.add({ t: 'n', n: item.n, ar: item.ar, tr: item.tr, en: item.en, txt: preview(fields, words) }, fields.join(' '));
          }
        } else if (cat === 'tafsir') {
          await scanBatches(Array.from({ length: 114 }, (_, index) => index + 1), surah => load('data/tafsir/' + surah + '.json'), (source, surah) => {
            const coverage = new Map();
            source.i.forEach((index, verse) => { if (index >= 0) { if (!coverage.has(index)) coverage.set(index, []); coverage.get(index).push(verse + 1); } });
            source.t.forEach((text, index) => { const verses = coverage.get(index); if (verses && matches(text, words)) acc.add({ t: 'f', k: surah + ':' + verses[0], verses, txt: text }, text); });
            progress('Tafsir Ibn Kathir', surah, 114);
          }, current);
        } else if (cat === 'hadith') {
          const collections = await load('data/hadith/collections.json'), total = collections.reduce((n, collection) => n + collection.chunks.length, 0); let done = 0;
          const chunks = collections.flatMap(collection => collection.chunks.map((_, chunk) => ({ collection, chunk })));
          await scanBatches(chunks, ({ collection, chunk }) => load('data/hadith/' + collection.key + '/' + chunk + '.json'), (source, { collection }) => {
            for (const row of source) {
              const fields = [row[1], row[2]].filter(x => typeof x === 'string');
              if (matches(fields.join(' '), words)) acc.add({ t: 'h', col: collection.key, cn: collection.en, num: row[0], txt: preview(fields, words) }, fields.join(' '));
            }
            progress('Hadith · ' + collection.en, ++done, total);
            if (current()) emit({ cat, ...acc.result(), partial: done < total });
          }, current);
        }
        if (current()) emit({ cat, ...acc.result() });
      } catch (error) { if (current()) { errors.push(cat); emit({ catError: cat, message: String(error.message || error) }); } }
    }
    if (current()) emit({ done: true, errors });
  }
  const api = { digits, normalize, tokens, matches, preview, snippet, createLoader, search };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TadabburSearch = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
