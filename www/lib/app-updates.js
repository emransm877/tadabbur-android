(()=>{
 'use strict';
 const repo='emransm877/tadabbur-android',endpoint='https://api.github.com/repos/'+repo+'/releases/latest',fallbackResponses=new WeakSet();
 let inFlight=null,current=null,latest=null,dialog=null,restoreFocus=null,manualTrigger=null,previewing=false,required=false,download=null,closeMotion=null,dialogGeneration=0,lastState={kind:'idle',message:'Check the official release for a newer version.'};
 const version=value=>{const match=/^v?(\d{1,9})\.(\d{1,9})\.(\d{1,9})$/.exec(String(value||'').trim());return match?match.slice(1).map(Number):null};
 const newer=(a,b)=>{const left=version(a),right=version(b);if(!left||!right)return false;for(let i=0;i<3;i++){if(left[i]!==right[i])return left[i]>right[i]}return false};
 const storage={get(key){try{return JSON.parse(localStorage.getItem('tdb.update.'+key))}catch{return null}},set(key,value){try{localStorage.setItem('tdb.update.'+key,JSON.stringify(value))}catch{}}};
 const stable=release=>Boolean(release&&!release.draft&&!release.prerelease&&version(release.tag_name));
 function officialApk(release){
  if(!stable(release)||!Array.isArray(release.assets))return null;
  const prefix='/'+repo+'/releases/download/'+encodeURIComponent(release.tag_name)+'/';
  const assets=release.assets.filter(asset=>asset&&typeof asset==='object').sort((a,b)=>Number(b.name==='Tadabbur-'+release.tag_name.replace(/^v/,'')+'.apk')-Number(a.name==='Tadabbur-'+release.tag_name.replace(/^v/,'')+'.apk'));
  for(const asset of assets){
   if(asset.state!=='uploaded'||!Number.isFinite(Number(asset.size))||Number(asset.size)<=0||Number(asset.size)>500*1024*1024||!/^[a-z0-9][a-z0-9._-]*\.apk$/i.test(asset.name||''))continue;
   try{const url=new URL(asset.browser_download_url);if(url.protocol==='https:'&&url.hostname==='github.com'&&!url.port&&!url.username&&!url.password&&!url.search&&!url.hash&&url.pathname===prefix+encodeURIComponent(asset.name))return url.href}catch{}
  }return null;
 }
 const getDesign=()=>{const value=Number(storage.get('design'));return Number.isInteger(value)&&value>=1&&value<=10?value:1};
 let releaseDesigns=storage.get('releaseDesigns');
 if(!releaseDesigns||typeof releaseDesigns!=='object'||Array.isArray(releaseDesigns))releaseDesigns={};
 function designForRelease(tag){
  const key=version(tag)?.join('.');if(!key)return getDesign();
  const saved=releaseDesigns[key];if(Number.isInteger(saved)&&saved>=1&&saved<=10)return saved;
  const previous=storage.get('lastReleaseDesign');
  const options=Array.from({length:10},(_,i)=>i+1).filter(id=>id!==previous);
  const chosen=options[Math.floor(Math.random()*options.length)];
  releaseDesigns[key]=chosen;storage.set('releaseDesigns',releaseDesigns);storage.set('lastReleaseDesign',chosen);return chosen;
 }
 function setDesign(value){value=Number(value);if(!Number.isInteger(value)||value<1||value>10)return false;storage.set('design',value);if(dialog)dialog.dataset.updateDesign=String(value);document.dispatchEvent(new CustomEvent('tadabbur-update-design-change',{detail:{design:value}}));return true}
 async function installedVersion(){
  if(current)return current;
  if(window.Capacitor?.isNativePlatform?.()){
   const info=await window.Capacitor.Plugins.App.getInfo();if(!version(info.version))throw Error('installed-version');current=info.version;
  }else{const response=await fetch('data/app-notices.json');if(!response.ok)throw Error('installed-version');current=(await response.json()).version}
  if(!version(current))throw Error('installed-version');return current;
 }
 function status(kind,message){lastState={kind,message};document.querySelectorAll('[data-update-status]').forEach(el=>{el.textContent=message;el.dataset.state=kind});document.querySelectorAll('[data-check-update]').forEach(button=>{button.disabled=kind==='checking';button.setAttribute('aria-busy',String(kind==='checking'));button.querySelector('span').textContent=kind==='checking'?'Checking…':'Check for updates'});document.querySelectorAll('[data-update-current]').forEach(el=>el.textContent=current?'Installed '+current:'Installed version');}
 function afterIntro(){if(!document.querySelector('#intro'))return Promise.resolve();return new Promise(resolve=>{const observer=new MutationObserver(()=>{if(!document.querySelector('#intro')){observer.disconnect();resolve()}});observer.observe(document.body,{childList:true})})}
 function resetClosing(){dialogGeneration++;closeMotion?.cancel();closeMotion=null;dialog?.classList.remove('update-closing')}
 function close(){if(required&&!previewing)return false;if(!dialog?.open||dialog.classList.contains('update-closing'))return false;const generation=dialogGeneration;if(latest&&!previewing)storage.set('dismissed',{tag:latest.tag_name,at:Date.now()});dialog.classList.add('update-closing');const finish=()=>{if(generation!==dialogGeneration||required&&!previewing)return;dialog.close();dialog.classList.remove('update-closing');restoreFocus?.isConnected&&restoreFocus.focus({preventScroll:true})};if(matchMedia('(prefers-reduced-motion:reduce)').matches)finish();else{const motion=dialog.animate([{opacity:1,transform:'translateY(0) scale(1)'},{opacity:0,transform:'translateY(14px) scale(.97)'}],{duration:160,easing:'ease-in',fill:'forwards'});closeMotion=motion;motion.finished.catch(()=>{}).then(()=>{finish();if(closeMotion===motion)closeMotion=null;motion.cancel()})}return true}
 function clearNotice(){required=false;download=null;document.dispatchEvent(new CustomEvent('tadabbur-update-available',{detail:null}));if(dialog?.open&&!previewing)close()}
 function makeDialog(){
  if(dialog)return;dialog=document.createElement('dialog');dialog.className='app-update-dialog';dialog.setAttribute('aria-labelledby','updateTitle');dialog.setAttribute('aria-describedby','updateDescription');
  dialog.innerHTML='<div class="update-ornament" aria-hidden="true"></div><button class="update-close" type="button" aria-label="Close update notice">×</button><div class="update-object" aria-hidden="true"><i></i><i></i><div><img src="logo.svg" alt=""></div><span>✦</span></div><div class="update-eyebrow">TADABBUR · A NEW CHAPTER</div><h2 id="updateTitle">Update available</h2><p id="updateDescription">A newer version of Tadabbur is ready.</p><div class="update-version-track"><span><small>INSTALLED</small><b id="updateFrom"></b></span><i aria-hidden="true">→</i><span><small>AVAILABLE</small><b id="updateTo"></b></span></div><div class="update-notes"><b>What’s new</b><p id="updateNotes"></p></div><a class="update-primary" id="updateLink" target="_blank" rel="noopener noreferrer">View update <span aria-hidden="true">↗</span></a><button class="update-later" type="button">Later</button><small class="update-source">Official GitHub release · opens in your browser</small>';
  document.body.append(dialog);dialog.querySelector('.update-close').onclick=close;dialog.querySelector('.update-later').onclick=close;dialog.addEventListener('cancel',event=>{event.preventDefault();event.stopPropagation();close()});dialog.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close()}});dialog.addEventListener('click',event=>{event.stopPropagation();if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)close()}});
  dialog.querySelector('#updateLink').onclick=event=>{if(previewing){event.preventDefault();if(!matchMedia('(prefers-reduced-motion:reduce)').matches)dialog.querySelector('#updateLink').animate([{transform:'translateY(0)'},{transform:'translateY(3px)'},{transform:'translateY(0)'}],{duration:180});return}if(window.TadabburNativeUpdates?.supported()){event.preventDefault();window.TadabburNativeUpdates.downloadOrInstall();return}close()};
 }
 async function showRelease(manual){
  await afterIntro();const dismissed=storage.get('dismissed');if(!required&&!manual&&dismissed?.tag===latest.tag_name&&Date.now()-dismissed.at<24*60*60*1000)return;
  if(dialog?.open&&!previewing&&!manual&&dialog.dataset.releaseTag===latest.tag_name&&dialog.dataset.updateRequired===String(required)&&dialog.querySelector('#updateLink').href===download)return;
  if(document.querySelector('dialog[open]')){if(!manual&&!required)return;document.querySelectorAll('dialog[open]').forEach(open=>{if(open!==dialog)open.close()})}
  makeDialog();previewing=false;dialog.dataset.updateDesign=String(designForRelease(latest.tag_name));dialog.querySelector('.update-eyebrow').textContent='TADABBUR · A NEW CHAPTER';dialog.querySelector('.update-source').textContent='Official GitHub release · opens in your browser';dialog.querySelector('#updateLink').firstChild.textContent='View update ';dialog.querySelector('#updateFrom').textContent=current;dialog.querySelector('#updateTo').textContent=latest.tag_name.replace(/^v/,'');dialog.querySelector('#updateNotes').textContent=String(latest.body||'See the official release page for details.').slice(0,1800);dialog.querySelector('#updateLink').href='https://github.com/'+repo+'/releases/tag/'+encodeURIComponent(latest.tag_name);
  resetClosing();dialog.dataset.releaseTag=latest.tag_name;dialog.dataset.updateRequired=String(required);dialog.querySelector('#updateTitle').textContent=required?'Update required':'Update available';dialog.querySelector('#updateDescription').textContent=required?'Install the latest Tadabbur version to continue.':'A newer version of Tadabbur is ready.';dialog.querySelector('#updateLink').firstChild.textContent='Download update ';dialog.querySelector('#updateLink').href=download;dialog.querySelector('.update-source').textContent='Official GitHub APK · Android asks you to approve installation';
  restoreFocus=manual&&manualTrigger?.isConnected?manualTrigger:document.activeElement;if(!dialog.open)dialog.showModal();dialog.querySelector('#updateLink').focus({preventScroll:true});
 }
 async function preview(value=getDesign()){
  if(required)return;if(!setDesign(value))return;const trigger=document.activeElement;await afterIntro();await installedVersion().catch(()=>{});if(required)return;
  document.querySelectorAll('dialog[open]').forEach(el=>el.close());makeDialog();resetClosing();previewing=true;dialog.dataset.releaseTag='';dialog.dataset.updateRequired='false';dialog.querySelector('#updateTitle').textContent='Update available';dialog.querySelector('#updateDescription').textContent='A newer version of Tadabbur is ready.';dialog.dataset.updateDesign=String(getDesign());
  dialog.querySelector('.update-eyebrow').textContent='TADABBUR · DESIGN PREVIEW '+String(getDesign()).padStart(2,'0');dialog.querySelector('#updateFrom').textContent=current||'Current';dialog.querySelector('#updateTo').textContent='Preview';dialog.querySelector('#updateNotes').textContent='This is a design preview. Published updates show their real version and release notes from your official GitHub release.';dialog.querySelector('.update-source').textContent='Design preview · this does not install an update';dialog.querySelector('#updateLink').firstChild.textContent='Preview button ';dialog.querySelector('#updateLink').href='#';restoreFocus=trigger;dialog.showModal();dialog.querySelector('#updateLink').focus({preventScroll:true});
 }
 async function performCheck(manual){
  status('checking','Checking the official Tadabbur release…');
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),10000);
  try{
   const configResponse=await fetch('data/update-channel.json',{signal:controller.signal});if(!configResponse.ok)throw Error('configuration');const config=await configResponse.json();if(config.channel!=='github'||config.repository!==repo)throw Error('configuration');
   await Promise.race([installedVersion(),new Promise((_,reject)=>controller.signal.addEventListener('abort',()=>reject(Error('network')),{once:true}))]);
   const cached=storage.get('release');let release,fromCache=false;
   if(!manual&&stable(cached?.release)&&Date.now()-cached.checkedAt<15*60*1000){release=cached.release;fromCache=true}
   else{
    const blocked=Number(storage.get('blockedUntil'))>Date.now();
    const headers={Accept:'application/vnd.github+json'};if(stable(cached?.release)&&cached.etag)headers['If-None-Match']=cached.etag;
    let response;if(blocked){response=await fallbackRelease(controller.signal);if(!response)throw Error('rate-limit')}else try{response=await fetch(endpoint,{headers,credentials:'omit',cache:'no-store',signal:controller.signal})}catch(error){response=await fallbackRelease(controller.signal);if(!response)throw error}
    if(response.status===403||response.status===429){const retry=Number(response.headers.get('retry-after')),reset=Number(response.headers.get('x-ratelimit-reset'))*1000;storage.set('blockedUntil',Math.min(Date.now()+60*60*1000,Math.max(Date.now()+60*1000,reset||Date.now()+(retry||15*60)*1000)));const fallback=await fallbackRelease(controller.signal);if(!fallback)throw Error('rate-limit');response=fallback}
    if(response.status>=500){const fallback=await fallbackRelease(controller.signal);if(fallback)response=fallback}
    if(response.status===404){storage.set('release',null);clearNotice();status('unavailable','No published release is available yet.');return}
    if(response.status===304&&stable(cached?.release))release=cached.release;
    else{if(!response.ok)throw Error('network');release=await response.json()}
    if(stable(release))storage.set('release',{release,etag:fallbackResponses.has(response)?null:response.headers.get('etag')||(response.status===304?cached?.etag:null)||null,checkedAt:Date.now()});
   }
   if(!stable(release)){storage.set('release',null);clearNotice();status('unavailable','No stable release could be verified.');return}
   latest=release;storage.set('lastCheck',{at:Date.now(),installed:current,available:release.tag_name});
   if(!newer(release.tag_name,current)){clearNotice();status('current',fromCache?'Last verified within 15 minutes · '+current:'You’re up to date · '+current);return}
   download=officialApk(release);
   if(!download){clearNotice();status('preparing','A new release is being prepared. Its official Android download is not ready yet.');return}
   required=config.requireLatest===true;
   status('available','Update available · '+release.tag_name.replace(/^v/,''));document.dispatchEvent(new CustomEvent('tadabbur-update-available',{detail:{version:release.tag_name.replace(/^v/,''),url:download}}));await showRelease(manual);
  }catch(error){status('error',error.message==='rate-limit'?'GitHub’s request limit was reached. Try again later.':error.message==='installed-version'?'The installed app version could not be verified. Please try again.':error.message==='configuration'?'The update channel is not configured for this release.':'Could not check for updates. Your installed app is unchanged. Try again when connected.')}
  finally{clearTimeout(timeout);if(manual&&!dialog?.open&&manualTrigger?.isConnected)manualTrigger.focus({preventScroll:true})}
 }
 async function fallbackRelease(){const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),6000);try{const response=await fetch('https://raw.githubusercontent.com/'+repo+'/main/www/data/latest-release.json',{credentials:'omit',cache:'no-store',signal:controller.signal});if(!response.ok)return null;const release=await response.clone().json();if(!officialApk(release))return null;fallbackResponses.add(response);return response}catch{return null}finally{clearTimeout(timeout)}}
 function check(manual=false){if(inFlight)return inFlight;if(manual)manualTrigger=document.activeElement;inFlight=performCheck(manual).finally(()=>{inFlight=null});return inFlight}
 function mount(){const about=document.querySelector('#aboutBody');if(!about||!about.children.length||about.querySelector('.app-update-panel'))return;const panel=document.createElement('section');panel.className='companion-panel app-update-panel';panel.innerHTML='<div class="update-panel-heading"><div class="update-mini-object" aria-hidden="true">↻</div><div><h2>App updates</h2><small data-update-current>Installed version</small></div></div><p>Check the official Tadabbur release.</p><button class="update-check-button" data-check-update type="button"><i aria-hidden="true">↻</i><span>Check for updates</span></button><p class="update-status" data-update-status role="status" aria-live="polite"></p><a class="update-release-link" href="https://github.com/emransm877/tadabbur-android/releases/latest" target="_blank" rel="noopener noreferrer">View official releases ↗</a>';panel.querySelector('button').onclick=()=>check(true);about.insertBefore(panel,about.children[2]||null);status(lastState.kind,lastState.message)}
 new MutationObserver(mount).observe(document.querySelector('#aboutBody'),{childList:true});mount();
 window.TadabburUpdates={check,close,preview,getDesign,setDesign,isOpen:()=>Boolean(dialog?.open),isRequired:()=>required&&!previewing};
 if(window.Capacitor?.isNativePlatform?.()||/Electron/.test(navigator.userAgent)){
  check(false);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')check(false)});
  window.addEventListener('online',()=>check(false));
  try{window.Capacitor?.Plugins?.App?.addListener('appStateChange',state=>{if(state.isActive)check(false)})?.catch?.(()=>{})}catch{}
  setInterval(()=>{if(document.visibilityState==='visible')check(false)},5*60*1000);
 }
 else installedVersion().then(()=>status(lastState.kind,lastState.message)).catch(()=>{});
})();
