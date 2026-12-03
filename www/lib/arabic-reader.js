(function (root) {
  'use strict';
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
    document.querySelectorAll('#drB .item > p.rtl[lang="ar"],#drB #taf,#drB #ltaf').forEach(element => {
      if (element.matches('p') && element.closest('#taf,#ltaf')) return;
      if (element.closest('.src,.hadith-meta,#tasBody') || element.dataset.arabicReady || element.matches('.dq') || element.closest('.arabic-tools') || element.parentElement.closest('[lang="ar"]')) return;
      const paragraphs = element.matches('#taf,#ltaf') ? [...element.querySelectorAll('p.rtl,p[lang="ar"]')] : [...element.children].filter(child => child.tagName === 'P');
      if (element.matches('#taf,#ltaf') && !paragraphs.length) return;
      const text = (paragraphs.length ? paragraphs.map(child => child.textContent).join('\n\n') : element.textContent).trim();
      if (!/[\u0621-\u064a]/.test(text)) return;
      element.dataset.arabicReady = 'true';
      const tools = document.createElement('div');
      tools.className = 'arabic-tools';
      const play = document.createElement('button');
      play.type = 'button'; play.className = 'btn sm ghost'; play.textContent = 'Listen to Arabic'; play.title = 'Read the original Arabic with your device voice';
      play.addEventListener('click', () => speak(text, tools));
      const stopButton = document.createElement('button');
      stopButton.type = 'button'; stopButton.className = 'btn sm ghost stop-arabic'; stopButton.textContent = 'Stop';
      stopButton.addEventListener('click', stop);
      tools.append(play, stopButton);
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
  root.TadabburArabic = { stop };
  enhance();
})(typeof globalThis !== 'undefined' ? globalThis : this);
