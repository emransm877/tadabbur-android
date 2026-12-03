(function () {
  'use strict';
  const targets = '#tafSel,#xtrSel,#pMethod,#pMadhab,#pHlr,#recSel,#hAdj';
  const models = new WeakMap();
  const titles = {tafSel:'Choose a tafsir',xtrSel:'Choose a translation',pMethod:'Prayer calculation method',pMadhab:'Asr calculation',pHlr:'High-latitude rule',recSel:'Choose a reciter',hAdj:'Local sighting adjustment'};
  const style = document.createElement('style');
  style.textContent = `
    .edition-native{display:none!important}
    .edition-trigger{position:relative;overflow:hidden;display:flex;align-items:center;justify-content:space-between;gap:16px;width:100%;min-height:48px;padding:12px 14px;border:1px solid var(--line-2);border-radius:13px;background:var(--panel-2);color:var(--fg);text-align:left;font:400 14px/1.6 var(--f-ui);cursor:pointer;transition:transform .12s,box-shadow .2s}
    .edition-trigger:active{transform:scale(.985);box-shadow:0 0 0 4px var(--accent-soft)}
    .edition-trigger-pressed:after{content:"";position:absolute;left:var(--edition-tap-x,50%);top:var(--edition-tap-y,50%);width:28px;height:28px;border-radius:50%;background:var(--accent-soft);pointer-events:none;animation:edition-tap .45s ease-out both}
    .edition-trigger>span{min-width:0;white-space:normal;overflow-wrap:anywhere}
    .edition-trigger svg{width:16px;height:16px;flex:none;fill:none;stroke:var(--muted);stroke-width:1.8}
    .edition-trigger:focus-visible,.edition-choice:focus-visible,.edition-close:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
    .edition-dialog{position:fixed;inset:0;margin:auto;width:min(560px,calc(100% - 24px));max-width:calc(100% - 24px);max-height:calc(100dvh - 32px);padding:0;border:1px solid var(--glass-edge);border-radius:24px;background:var(--glass);-webkit-backdrop-filter:blur(20px) saturate(1.4);backdrop-filter:blur(20px) saturate(1.4);color:var(--fg);box-shadow:inset 0 1px 0 var(--glass-edge),var(--shadow);overflow:hidden;z-index:150}
    .edition-dialog:not([open]){display:none}
    .edition-dialog::backdrop{background:#080a1629;-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px)}
    .edition-dialog{transform-origin:var(--edition-origin-x,50%) var(--edition-origin-y,25%)}
    .edition-entering{animation:edition-reveal .4s cubic-bezier(.16,1,.3,1) both}
    .edition-entering::backdrop{animation:edition-backdrop-in .3s ease-out both}
    .edition-entering .edition-picker-head{animation:edition-content-in .28s .035s ease-out both}
    .edition-entering .edition-list{animation:edition-content-in .3s .065s ease-out both}
    .edition-leaving{pointer-events:none;animation:edition-dismiss .18s cubic-bezier(.4,0,1,1) both}
    .edition-leaving::backdrop{animation:edition-backdrop-out .18s ease-in both}
    @keyframes edition-reveal{0%{transform:translate(var(--edition-travel-x,0px),var(--edition-travel-y,16px)) scale(.88);border-radius:32px}72%{transform:translate(0,0) scale(1.006)}100%{transform:translate(0,0) scale(1);border-radius:24px}}
    @keyframes edition-dismiss{from{opacity:1;transform:translate(0,0) scale(1)}to{opacity:0;transform:translate(var(--edition-travel-x,0px),var(--edition-travel-y,16px)) scale(.94)}}
    @keyframes edition-content-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
    @keyframes edition-backdrop-in{from{opacity:0}to{opacity:1}}
    @keyframes edition-backdrop-out{from{opacity:1}to{opacity:0}}
    @keyframes edition-tap{from{opacity:.9;transform:translate(-50%,-50%) scale(.5)}to{opacity:0;transform:translate(-50%,-50%) scale(22)}}
    @media(prefers-reduced-motion:reduce){.edition-trigger{transition:none}.edition-entering,.edition-entering::backdrop,.edition-entering .edition-picker-head,.edition-entering .edition-list,.edition-leaving,.edition-leaving::backdrop,.edition-trigger-pressed:after{animation:none}}
    .edition-picker-head{padding:18px 20px 16px;border-bottom:1px solid var(--line)}
    .edition-picker-title-row{display:flex;justify-content:space-between;align-items:center;gap:16px;margin-bottom:14px}
    .edition-picker-title-row h2{margin:0;font:700 20px/1.4 var(--f-ui);letter-spacing:-.03em}
    .edition-close{display:grid;place-items:center;width:40px;height:40px;flex:none;border:1px solid var(--line-2);border-radius:13px;background:var(--glass);color:var(--muted);font:24px/1 var(--f-ui);cursor:pointer}
    .edition-filter{display:block;width:100%;height:44px;padding:10px 12px;background:var(--glass);border:1px solid var(--line-2);border-radius:12px;color:var(--fg);font:14px var(--f-ui)}
    .edition-filter:focus{outline:2px solid var(--accent);outline-offset:1px}
    .edition-list{padding:8px 12px 16px;overflow-y:auto;overflow-x:hidden;max-height:calc(100dvh - 225px);overscroll-behavior:contain}
    .edition-group{font:700 11px/1.6 var(--f-ui);letter-spacing:.04em;color:var(--muted);margin:18px 10px 8px}
    .edition-choice{display:flex;align-items:flex-start;gap:12px;width:100%;padding:13px 12px;min-height:48px;border:1px solid transparent;border-radius:13px;background:transparent;text-align:left;color:var(--fg);font:400 14px/1.65 var(--f-ui);cursor:pointer}
    .edition-choice:active{background:var(--accent-soft)}
    .edition-choice[aria-checked=true]{border-color:var(--line-2);background:var(--accent-soft);color:var(--accent)}
    .edition-choice-text{display:block;flex:1;min-width:0;white-space:normal;overflow-wrap:anywhere}
    .edition-check{display:grid;place-items:center;flex:none;width:18px;height:18px;margin-top:3px;border:1px solid var(--line-2);border-radius:50%;font:700 11px var(--f-ui)}
    .edition-choice[aria-checked=true] .edition-check{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
    .edition-empty{padding:24px 12px;margin:0;color:var(--muted);font:14px var(--f-ui)}
  `;
  document.head.append(style);
  const dialog = document.createElement('dialog');
  dialog.className = 'edition-dialog';
  dialog.setAttribute('aria-labelledby', 'edition-picker-title');
  dialog.innerHTML = '<div class="edition-picker-head"><div class="edition-picker-title-row"><h2 id="edition-picker-title"></h2><button class="edition-close" type="button" aria-label="Close edition picker">×</button></div><input class="edition-filter" type="search" placeholder="Search editions…" aria-label="Search editions"></div><div class="edition-list" role="radiogroup" aria-labelledby="edition-picker-title"></div>';
  document.body.append(dialog);
  const title = dialog.querySelector('h2');
  const search = dialog.querySelector('input');
  const list = dialog.querySelector('.edition-list');
  let activeSelect = null;
  let opener = null;
  let closeTimer = null;
  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  function finishClose() {
    clearTimeout(closeTimer);
    closeTimer = null;
    if (typeof dialog.close === 'function') dialog.close();
    else { dialog.removeAttribute('open'); dialog.dispatchEvent(new Event('close')); }
    dialog.classList.remove('edition-entering', 'edition-leaving');
  }
  function close() {
    if (!dialog.hasAttribute('open') || closeTimer !== null) return;
    if (reducedMotion()) { finishClose(); return; }
    dialog.classList.remove('edition-entering');
    dialog.classList.add('edition-leaving');
    closeTimer = setTimeout(finishClose, 180);
  }
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  dialog.addEventListener('animationend', event => {
    if (event.target === dialog && event.animationName === 'edition-reveal') dialog.classList.remove('edition-entering');
  });
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    event.preventDefault();
    close();
  });
  dialog.addEventListener('close', () => {
    if (opener) opener.setAttribute('aria-expanded', 'false');
    requestAnimationFrame(() => {
      const button = opener && opener.isConnected ? opener : activeSelect && document.querySelector('[data-edition-for="' + activeSelect.id + '"]');
      if (button) button.focus({ preventScroll: true });
    });
  });
  dialog.querySelector('.edition-close').onclick = close;
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) close();
  });
  function render() {
    const query = search.value.trim().toLocaleLowerCase();
    const options = [...activeSelect.options].filter(option => !option.disabled && option.value && option.textContent.toLocaleLowerCase().includes(query));
    list.replaceChildren();
    let previousGroup = null;
    const hasSelected = options.some(option => option.selected);
    options.forEach((option, index) => {
      const group = option.parentElement.tagName === 'OPTGROUP' ? option.parentElement.label : activeSelect.id === 'tafSel' ? 'Original edition (online)' : activeSelect.id === 'xtrSel' ? 'Available translations' : 'Options';
      if (group !== previousGroup) {
        const heading = document.createElement('h3');
        heading.className = 'edition-group';
        heading.textContent = group;
        list.append(heading);
        previousGroup = group;
      }
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'edition-choice';
      button.dataset.value = option.value;
      button.setAttribute('role', 'radio');
      button.setAttribute('aria-checked', String(option.selected));
      button.tabIndex = option.selected || (!hasSelected && index === 0) ? 0 : -1;
      const check = document.createElement('span');
      check.className = 'edition-check';
      check.setAttribute('aria-hidden', 'true');
      check.textContent = option.selected ? '✓' : '';
      const text = document.createElement('span');
      text.className = 'edition-choice-text';
      text.textContent = option.textContent;
      button.append(check, text);
      button.onclick = () => {
        const select = activeSelect;
        select.value = option.value;
        close();
        select.dispatchEvent(new Event('change', { bubbles: true }));
      };
      list.append(button);
    });
    if (!options.length) {
      const empty = document.createElement('p');
      empty.className = 'edition-empty';
      empty.textContent = 'No matching editions.';
      list.append(empty);
    }
    list.scrollTop = 0;
  }
  search.addEventListener('input', render);
  list.addEventListener('keydown', event => {
    const buttons = [...list.querySelectorAll('button')];
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key) || !buttons.length) return;
    event.preventDefault();
    const index = buttons.indexOf(document.activeElement);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length;
    buttons.forEach((button, i) => { button.tabIndex = i === next ? 0 : -1; });
    buttons[next].focus();
  });
  function enhance() {
    document.querySelectorAll(targets).forEach(select => {
      if (select.dataset.editionReady) { models.get(select)?.update(); return; }
      select.dataset.editionReady = 'true';
      const label = document.querySelector('label[for="' + select.id + '"]');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'edition-trigger';
      button.dataset.editionFor = select.id;
      button.setAttribute('aria-haspopup', 'dialog');
      button.setAttribute('aria-expanded', 'false');
      button.innerHTML = '<span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
      function update() {
        const text = select.selectedOptions[0]?.textContent || 'Choose an option';
        if (button.querySelector('span').textContent !== text) button.querySelector('span').textContent = text;
        const name = (label?.textContent || titles[select.id] || 'Option') + ': ' + text;
        if (button.getAttribute('aria-label') !== name) button.setAttribute('aria-label', name);
      }
      models.set(select, { update });
      update();
      select.addEventListener('change', update);
      select.hidden = true;
      select.classList.add('edition-native');
      select.after(button);
      if (label) label.addEventListener('click', event => { event.preventDefault(); button.focus(); });
      button.onclick = event => {
        if (dialog.hasAttribute('open')) return;
        const source = button.getBoundingClientRect();
        button.style.setProperty('--edition-tap-x', (event.detail ? event.clientX - source.left : source.width / 2) + 'px');
        button.style.setProperty('--edition-tap-y', (event.detail ? event.clientY - source.top : source.height / 2) + 'px');
        button.classList.remove('edition-trigger-pressed');
        void button.offsetWidth;
        button.classList.add('edition-trigger-pressed');
        activeSelect = select;
        opener = button;
        title.textContent = titles[select.id] || 'Choose an option';
        search.value = '';
        render();
        button.setAttribute('aria-expanded', 'true');
        if (typeof dialog.showModal === 'function') dialog.showModal();
        else { dialog.setAttribute('open', ''); dialog.setAttribute('role', 'dialog'); dialog.setAttribute('aria-modal', 'true'); }
        const box = dialog.getBoundingClientRect();
        const x = source.left + source.width / 2;
        const y = source.top + source.height / 2;
        dialog.style.setProperty('--edition-origin-x', Math.max(20, Math.min(box.width - 20, x - box.left)) + 'px');
        dialog.style.setProperty('--edition-origin-y', Math.max(20, Math.min(box.height - 20, y - box.top)) + 'px');
        dialog.style.setProperty('--edition-travel-x', Math.max(-24, Math.min(24, (x - box.left - box.width / 2) * .1)) + 'px');
        dialog.style.setProperty('--edition-travel-y', Math.max(-32, Math.min(32, (y - box.top - box.height / 2) * .1)) + 'px');
        if (!reducedMotion()) dialog.classList.add('edition-entering');
        search.focus({ preventScroll: true });
      };
    });
  }
  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; enhance(); });
  }).observe(document.body, { childList: true, subtree: true });
  globalThis.TadabburEditionPicker = { close };
  enhance();
})();
