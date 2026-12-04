(()=>{
 'use strict';
 const native=()=>window.Capacitor?.isNativePlatform?.()&&window.Capacitor?.Plugins?.AppUpdater;
 let last=null,busy=false,poll=null,refreshing=false,mountedTag=null;
 const official='https://github.com/emransm877/tadabbur-android/releases/latest';
 function message(text){document.querySelectorAll('[data-native-update-status]').forEach(el=>el.textContent=text)}
 function paint(value){
  last=value;
  const tag=document.querySelector('.app-update-dialog')?.dataset.releaseTag?.replace(/^v/,'');
  const matches=Boolean(tag&&tag===value.availableVersion),downloading=matches&&value.state==='downloading',ready=matches&&value.state==='ready';
  document.querySelectorAll('[data-update-progress]').forEach(el=>{el.hidden=!downloading;el.value=Math.max(0,Math.min(100,Number(value.progress)||0))});
  document.querySelectorAll('[data-update-primary]').forEach(el=>{el.disabled=busy||downloading;el.textContent=ready?'Install update':downloading?'Downloading…':'Download update'});
  const link=document.querySelector('.app-update-dialog[data-update-required][open] #updateLink');
  if(link&&document.querySelector('.app-update-dialog')?.dataset.releaseTag){link.firstChild.textContent=ready?'Install update ':downloading?'Downloading… ':'Download update ';link.setAttribute('aria-busy',String(downloading||busy))}
  message(value.message||(ready?'Your verified update is ready. Tap Install update.':downloading?'Downloading the official update…':'Background update checks are active.'));
  document.querySelectorAll('[data-notification-state]').forEach(el=>el.textContent=value.notificationsEnabled?'Update notifications are enabled.':'Enable notifications to receive update alerts outside the app.');
  document.querySelectorAll('[data-push-state]').forEach(el=>el.textContent=!value.pushConfigured?'Background release checks are active.':!value.pushEnabled?'Enable update alerts to connect Firebase push notifications.':value.pushSubscribed?'Firebase push update alerts are connected.':value.pushMessage||'Connecting Firebase push update alerts…');
  document.querySelectorAll('[data-disable-update-push]').forEach(el=>el.hidden=!value.pushEnabled);
  if(downloading&&!poll)poll=setInterval(refresh,1200);
  if(!downloading&&poll){clearInterval(poll);poll=null}
 }
 async function refresh(){if(!native()||refreshing)return;refreshing=true;try{paint(await native().getStatus());if(native().consumeUpdateIntent){const intent=await native().consumeUpdateIntent();if(intent.openUpdate){await window.TadabburUpdates.check(true);if(!window.TadabburUpdates.isOpen()){location.hash='#about';message('Check the official release or open your download from App updates.')}}}}catch(error){message(error.message||'Open App updates to try again.')}finally{refreshing=false}}
 async function action(task){if(busy)return;busy=true;let note='';try{const result=await task();paint(result);if(result.needsPermission)note='Allow Tadabbur to install this update, then return and tap Install update.'}catch(error){note=error.message||'Please try again, or use the browser download.'}finally{busy=false;if(last)paint(last);if(note)message(note)}}
 async function downloadOrInstall(){
  if(!native()||busy)return;
  await action(async()=>{const state=await native().check();const expected=document.querySelector('.app-update-dialog')?.dataset.releaseTag?.replace(/^v/,'');if(!expected||expected!==state.availableVersion){await window.TadabburUpdates.check(true);return {...state,message:'Release information refreshed. Review the latest update before downloading.'}}if(state.state==='ready')return native().install();if(state.state==='downloading')return state;return native().download()});
 }
 function mount(){
  const panel=document.querySelector('.app-update-panel');
  if(panel&&!panel.querySelector('.native-update-options')){
   const options=document.createElement('div');options.className='native-update-options';
   options.innerHTML='<div data-native-only><p>Receive update alerts even when you are away from Tadabbur.</p><button class="update-check-button" type="button" data-enable-update-alerts>Enable update alerts</button><small data-notification-state></small><small data-push-state></small><button class="update-release-link" type="button" data-disable-update-push hidden>Turn off push alerts</button><button class="update-release-link" type="button" data-update-notification-settings>Notification settings</button><p data-native-update-status role="status" aria-live="polite"></p></div><button class="update-release-link" type="button" data-share-update>Share the update link</button><p data-share-status role="status"></p>';
   options.querySelector('[data-native-only]').hidden=!native();
   options.querySelector('[data-enable-update-alerts]').onclick=()=>action(()=>native().requestNotifications());
   options.querySelector('[data-disable-update-push]').onclick=()=>action(()=>native().setPushEnabled({enabled:false}));
   options.querySelector('[data-update-notification-settings]').onclick=()=>native().notificationSettings().catch(error=>message(error.message));
   options.querySelector('[data-share-update]').onclick=share;
   panel.append(options);if(last)paint(last);
  }
  const dialog=document.querySelector('.app-update-dialog');
  if(dialog&&!dialog.querySelector('.native-update-download')){
   const box=document.createElement('div');box.className='native-update-download';
   box.innerHTML='<progress data-update-progress max="100" value="0" hidden aria-label="Update download progress"></progress><p data-native-update-status role="status" aria-live="polite"></p><a class="update-browser-fallback" target="_blank" rel="noopener noreferrer">Download in browser</a>';
   box.querySelector('a').href=dialog.querySelector('#updateLink').href;
   box.hidden=!native()||!dialog.dataset.releaseTag;
   dialog.querySelector('.update-source').before(box);
  }
  const box=dialog?.querySelector('.native-update-download');if(box){box.hidden=!native()||!dialog.dataset.releaseTag;box.querySelector('a').href=dialog.querySelector('#updateLink').href}
  const tag=dialog?.dataset.releaseTag;if(last&&tag!==mountedTag){mountedTag=tag;paint(last)}
 }
 async function share(){
  const data={title:'Update Tadabbur',text:'Get the latest Tadabbur app for Quran reading, reflection and daily worship.',url:official};
  try{if(navigator.share)await navigator.share(data);else{await navigator.clipboard.writeText(data.text+' '+official);document.querySelectorAll('[data-share-status]').forEach(el=>el.textContent='Update link copied. Share it with your message.')}}catch(error){if(error.name!=='AbortError')document.querySelectorAll('[data-share-status]').forEach(el=>el.textContent=data.text+' '+official)}
 }
 function badge(detail){
  document.querySelectorAll('[data-go="about"],#dockMore').forEach(button=>{button.classList.toggle('has-app-update',Boolean(detail));if(detail)button.setAttribute('data-update-label','Update available');else button.removeAttribute('data-update-label')});
  let banner=document.querySelector('#appUpdateBanner');
  if(!detail){banner?.remove();return}
  if(!banner){banner=document.createElement('button');banner.id='appUpdateBanner';banner.type='button';banner.className='app-update-banner';banner.onclick=()=>window.TadabburUpdates.check(true);document.body.append(banner)}
  banner.textContent='Tadabbur '+detail.version+' is ready · View update';
 }
 document.addEventListener('tadabbur-update-available',event=>{badge(event.detail);if(native())refresh()});
 new MutationObserver(mount).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-release-tag']});mount();
 window.TadabburNativeUpdates={supported:()=>Boolean(native()),downloadOrInstall,refresh};
 if(native()){
  native().configure().then(refresh).catch(error=>message(error.message));
  try{native().addListener?.('pushStateChange',refresh)?.catch?.(()=>{})}catch{}
  try{native().addListener?.('releaseStateChange',()=>{refresh();window.TadabburUpdates.check(true)})?.catch?.(()=>{})}catch{}
  const resume=()=>native().configure().then(refresh).catch(error=>message(error.message));
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')resume()});
  window.addEventListener('online',resume);
  try{window.Capacitor.Plugins.App.addListener('appStateChange',state=>{if(state.isActive)resume()}).catch(()=>{})}catch{}
 }
})();
