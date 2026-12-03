(function (root) {
  'use strict';
  const letters = { 'ء':'ʾ','آ':'ā','أ':'ʾ','إ':'ʾ','ؤ':'ʾ','ئ':'ʾ','ا':'ā','ٱ':'a','ب':'b','ت':'t','ث':'th','ج':'j','ح':'ḥ','خ':'kh','د':'d','ذ':'dh','ر':'r','ز':'z','س':'s','ش':'sh','ص':'ṣ','ض':'ḍ','ط':'ṭ','ظ':'ẓ','ع':'ʿ','غ':'gh','ف':'f','ق':'q','ك':'k','ل':'l','م':'m','ن':'n','ه':'h','و':'w','ي':'y','ى':'ā','ة':'h','پ':'p','چ':'ch','ژ':'zh','گ':'g','ڤ':'v','،':',','؛':';','؟':'?' };
  const vowels = { 'َ':'a','ِ':'i','ُ':'u','ً':'an','ٍ':'in','ٌ':'un','ْ':'','ٰ':'ā' };
  function transliterate(input) {
    const text = String(input).normalize('NFKC').replace(/ـ/g, '');
    let out = '', last = '';
    for (let i = 0; i < text.length; i++) {
      const char = text[i], next = text[i + 1];
      const atWordStart = i === 0 || !/[\u0621-\u065f\u0670]/.test(text[i - 1]);
      const divineName = atWordStart && text.slice(i).match(/^[اٱ]ل[\u064b-\u065f\u0670]*ل[\u064b-\u065f\u0670]*ه([\u064b-\u065f\u0670]*)/);
      if (divineName) {
        out += 'allāh' + [...divineName[1]].map(mark => vowels[mark] || '').join('');
        i += divineName[0].length - 1; last = 'h'; continue;
      }
      if (char === 'ّ') {
        out = /(?:an|in|un|[aiuāīū])$/.test(out) ? out.replace(/(an|in|un|[aiuāīū])$/, last + '$1') : out + last;
        continue;
      }
      if (char === 'َ' && (next === 'ا' || next === 'ى')) { out += 'ā'; i++; continue; }
      if (char === 'ِ' && next === 'ي' && !/[َُِّ]/.test(text[i + 2] || '')) { out += 'ī'; i++; continue; }
      if (char === 'ُ' && next === 'و' && !/[َُِّ]/.test(text[i + 2] || '')) { out += 'ū'; i++; continue; }
      if (Object.prototype.hasOwnProperty.call(vowels, char)) { out += vowels[char]; continue; }
      if (/[\u06d6-\u06ed\u0610-\u061a]/.test(char)) continue;
      if (Object.prototype.hasOwnProperty.call(letters, char)) { last = char === 'ة' && /[ًٌٍَُِ]/.test(next || '') ? 't' : char === 'ا' && atWordStart ? 'a' : letters[char]; out += last; }
      else if (/[٠-٩]/.test(char)) out += String(char.charCodeAt(0) - 0x660);
      else { out += char; if (/\s/.test(char)) last = ''; }
    }
    return out.replace(/\s+/g, ' ').trim();
  }
  if (typeof module === 'object' && module.exports) { module.exports = { transliterate }; return; }
  let active = null, speechRun = 0, nativeSubscribed = false, nativeGeneration = null;
  const native = () => root.Capacitor && root.Capacitor.Plugins && root.Capacitor.Plugins.ArabicSpeech;
  const clear = () => { if (active) active.classList.remove('speaking'); active = null; };
  async function cancelPlayback() {
    clear(); nativeGeneration = null;
    if (root.speechSynthesis) root.speechSynthesis.cancel();
    const plugin = native();
    if (plugin) await plugin.stop().catch(() => {});
  }
  async function stop() { speechRun++; await cancelPlayback(); }
  async function speak(text, tools) {
    const run = ++speechRun;
    await cancelPlayback();
    if (run !== speechRun || !tools.isConnected || !tools.getClientRects().length) return;
    root.dispatchEvent(new CustomEvent('tadabbur-arabic-start'));
    const status = tools.querySelector('[role="status"]');
    status.textContent = '';
    active = tools;
    tools.classList.add('speaking');
    try {
      const plugin = native();
      if (plugin) {
        if (!nativeSubscribed) {
          await plugin.addListener('speechState', event => { if (['done', 'error'].includes(event.state) && event.generation === nativeGeneration) clear(); });
          nativeSubscribed = true;
        }
        if (run !== speechRun || !tools.isConnected || !tools.getClientRects().length) { if (run === speechRun) clear(); return; }
        const result = await plugin.speak({ text });
        if (run === speechRun) nativeGeneration = result && result.generation;
      } else {
        const voices = root.speechSynthesis && root.speechSynthesis.getVoices();
        const voice = voices && voices.find(v => /^ar(?:-|$)/i.test(v.lang));
        if (!voice) throw new Error('Enable an Arabic speech voice in your device settings to listen.');
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.voice = voice;
        utterance.lang = voice.lang;
        utterance.rate = 0.85;
        utterance.onend = utterance.onerror = () => { if (run === speechRun) clear(); };
        root.speechSynthesis.speak(utterance);
      }
    } catch (error) {
      if (run === speechRun) { status.textContent = error.message || 'Enable an Arabic speech voice in your device settings.'; clear(); }
    }
  }
  function enhance() {
    document.querySelectorAll('#drB [lang="ar"],.dua > .ar,.nm99 > .a,.tbtn .ph').forEach(element => {
      if (element.dataset.arabicReady || element.matches('.dq') || element.closest('.arabic-tools') || element.parentElement.closest('[lang="ar"]')) return;
      const paragraphs = [...element.children].filter(child => child.tagName === 'P');
      const text = (paragraphs.length ? paragraphs.map(child => child.textContent).join('\n\n') : element.textContent).trim();
      if (!/[\u0621-\u064a]/.test(text)) return;
      element.dataset.arabicReady = 'true';
      const tools = document.createElement('div');
      tools.className = 'arabic-tools';
      const play = document.createElement('button');
      play.type = 'button'; play.className = 'btn sm ghost'; play.textContent = 'Listen to Arabic';
      play.addEventListener('click', () => speak(text, tools));
      const stopButton = document.createElement('button');
      stopButton.type = 'button'; stopButton.className = 'btn sm ghost stop-arabic'; stopButton.textContent = 'Stop';
      stopButton.addEventListener('click', stop);
      tools.append(play, stopButton);
      if (!element.parentElement.querySelector(':scope > .tl,:scope > .t')) {
        const details = document.createElement('details'), label = document.createElement('summary'), pronunciation = document.createElement('p'), note = document.createElement('small');
        details.className = 'arabic-transliteration'; label.textContent = 'Transliteration';
        pronunciation.dir = 'ltr'; pronunciation.textContent = transliterate(text);
        note.textContent = 'Follows the source’s written letters and vowel marks.';
        details.append(label, pronunciation, note); tools.append(details);
      }
      const status = document.createElement('span'); status.setAttribute('role', 'status'); tools.append(status);
      element.after(tools);
    });
  }
  let queued = false;
  document.addEventListener('toggle', () => { if (active && !active.getClientRects().length) stop(); }, true);
  new MutationObserver(() => {
    if (active && !active.isConnected) stop();
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; enhance(); });
  }).observe(document.body, { childList: true, subtree: true });
  root.TadabburArabic = { stop, transliterate };
  enhance();
})(typeof globalThis !== 'undefined' ? globalThis : this);
