(function (root) {
  'use strict';
  // Extract complete source sentences. Never generate a new historical claim.
  function synopsis(text) {
    const source = String(text || '').replace(/\s+/g, ' ').trim();
    if (!source) return [];
    const arabic = (source.match(/[\u0600-\u06ff]/g) || []).length > source.length * 0.4;
    const sentences = typeof Intl.Segmenter === 'function'
      ? [...new Intl.Segmenter(arabic ? 'ar' : 'en', { granularity: 'sentence' }).segment(source)].map(x => x.segment.trim())
      : source.split(/(?<=[.!?\u061f])\s+/);
    const candidates = sentences.map((text, index) => ({ text, index })).filter(x => x.text.length >= 55 && x.text.length <= 1100);
    if (!candidates.length) return [source];
    const chosen = new Set([candidates[0].index]);
    const cause = /reveal|because|occasion|asked|complain|happened|sent down|\u0646\u0632\u0644|\u0633\u0623\u0644|\u0634\u0643\u0627|\u0644\u0645\u0627/iu;
    const qualification = /disagree|however|differ|another|opinion|also reported|\u0627\u062e\u062a\u0644|\u0644\u0643\u0646|\u0631\u0648\u0627\u064a\u0629 \u0623\u062e\u0631\u0649/iu;
    const relevant = candidates.slice(1).map(x => ({ ...x, score: (cause.test(x.text) ? 3 : 0) + (qualification.test(x.text) ? 5 : 0) + x.index / sentences.length }));
    relevant.sort((a, b) => b.score - a.score);
    let length = sentences[candidates[0].index].length;
    for (const item of relevant) {
      if (chosen.size >= 3) break;
      if (length + item.text.length > 1500) continue;
      chosen.add(item.index);
      length += item.text.length;
    }
    return [...chosen].sort((a, b) => a - b).map(i => sentences[i]);
  }
  const api = { synopsis };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TadabburOccasions = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
