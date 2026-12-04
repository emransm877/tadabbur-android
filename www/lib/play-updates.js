(()=>{
 'use strict';
 const plugin=()=>window.Capacitor?.isNativePlatform?.()&&window.Capacitor?.Plugins?.AppUpdater;
 let state={state:'current',message:'Updates are delivered through Google Play.'},busy=false,inFlight=null;
 function render(){
  document.querySelectorAll('[data-play-current]').forEach(el=>el.textContent=state.installedVersion?'Installed '+state.installedVersion:'Google Play edition');
  document.querySelectorAll('[data-play-status]').forEach(el=>el.textContent=state.message||'Updates are delivered through Google Play.');
  document.querySelectorAll('[data-play-check]').forEach(el=>{el.disabled=busy;el.setAttribute('aria-busy',String(busy))});
  document.querySelectorAll('[data-play-update]').forEach(el=>{el.hidden=!['available','downloading','ready'].includes(state.state);el.disabled=busy||state.state==='downloading';el.textContent=state.state==='ready'?'Restart to finish update':state.state==='downloading'?'Downloading with Google Play…':'Update with Google Play'});
 }
 async function check(){
  if(!plugin())return;
  if(inFlight)return inFlight;
  busy=true;render();inFlight=plugin().check().then(result=>{state=result}).catch(()=>{state={...state,state:'error',message:'Open Google Play to check for updates.'}}).finally(()=>{busy=false;inFlight=null;render()});return inFlight;
 }
 async function update(){
  if(!plugin()||busy)return;busy=true;render();
  try{state=await(state.state==='ready'?plugin().completeUpdate():plugin().startUpdate())}
  catch{state={...state,message:'You can continue reading and update through Google Play.'}}
  finally{busy=false;render()}
 }
 function mount(){
  const about=document.querySelector('#aboutBody');if(!about||!about.children.length||about.querySelector('.play-update-panel'))return;
  const panel=document.createElement('section');panel.className='companion-panel app-update-panel play-update-panel';
  panel.innerHTML='<div class="update-panel-heading"><div class="update-mini-object" aria-hidden="true">↻</div><div><h2>App updates</h2><small data-play-current>Google Play edition</small></div></div><p>Get official Tadabbur updates through Google Play.</p><button class="update-check-button" type="button" data-play-check><span>Check for updates</span></button><button class="update-check-button" type="button" data-play-update hidden>Update with Google Play</button><p class="update-status" data-play-status role="status" aria-live="polite"></p><button type="button" class="update-release-link" data-open-play>Open Google Play</button>';
  panel.querySelector('[data-play-check]').onclick=check;panel.querySelector('[data-play-update]').onclick=update;
  panel.querySelector('[data-open-play]').onclick=()=>{if(plugin())plugin().openStore().catch(()=>{state={...state,message:'Find Tadabbur in the Google Play app.'};render()});else location.href='https://play.google.com/store/apps/details?id=app.tadabbur.mushaf'};
  about.insertBefore(panel,about.children[2]||null);render();
 }
 const about=document.querySelector('#aboutBody');if(about)new MutationObserver(mount).observe(about,{childList:true});mount();
 window.TadabburUpdates={check,close:()=>false,isOpen:()=>false};
 if(plugin()){
  plugin().configure().then(result=>{state=result;render();check()}).catch(()=>check());
  try{plugin().addListener('playUpdateStateChange',result=>{state=result;render()}).catch(()=>{})}catch{}
  try{window.Capacitor.Plugins.App.addListener('appStateChange',value=>{if(value.isActive)check()}).catch(()=>{})}catch{}
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')check()});
  window.addEventListener('online',check);
 }
})();
