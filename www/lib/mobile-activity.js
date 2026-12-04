(()=>{
 'use strict';
 const key='tdb.activity.v1',kinds=new Set(['surah','page','hadith','explained-hadith','context','dua','section']);
 const clamp=value=>Math.max(0,Math.min(100,Number(value)||0));
 const group=value=>['surah','page'].includes(value.kind)?'quran':['hadith','explained-hadith'].includes(value.kind)?'hadith':value.kind==='section'?'section-'+value.view:value.kind;
 const identity=value=>{value=value||{};return[value.kind,value.surah,value.page,value.collection,value.number,value.key,value.tab,value.id,value.chapter,value.view,value.route].join('|')};
 const valid=value=>value&&typeof value==='object'&&kinds.has(value.kind)&&typeof value.title==='string'&&value.title.length<=500;
 let saved={version:1,last:null,recent:[]};try{const value=JSON.parse(localStorage.getItem(key));if(value?.version===1){saved.last=valid(value.last)?value.last:null;saved.recent=(Array.isArray(value.recent)?value.recent:[]).filter(valid).slice(0,8)}}catch{}
 let active=null,restoring=false,timer=null,pendingGeneric=false,rendered='',scrollTimer=null,startup=true,interacted=false,suspended=false,restoreGeneration=0;
 const labels={surah:'QURAN',page:'MUSHAF',hadith:'HADITH','explained-hadith':'EXPLAINED HADITH',context:'VERSE CONTEXT',dua:'DUAS',section:'YOUR COMPANIONS'};
 function element(record){if(record.container==='window')return document.scrollingElement;const selector=record.container;if(typeof selector!=='string'||!/^#(?:drB|pgR \.bp-body|dua-\d+)$/.test(selector))return null;return document.querySelector(selector)}
 function scope(record){if(record.scope==='window')return document.body;try{return document.querySelector(record.scope)}catch{return null}}
 function visibleParagraph(record,root,container){
  const top=record.container==='window'?Math.max(74,document.querySelector('.top')?.getBoundingClientRect().bottom||0):container.getBoundingClientRect().top+8;
  const verses=[...root.querySelectorAll('[data-k]')].filter(item=>/^\d{1,3}:\d{1,3}$/.test(item.dataset.k||'')&&item.getBoundingClientRect().height>0);
  const candidates=verses.length?verses:[...root.querySelectorAll('p,.item,article,.name-card,[id^="name-"]')].filter(item=>item.getBoundingClientRect().height>0);
  const selected=candidates.find(item=>item.getBoundingClientRect().bottom>top+6)||candidates.at(-1);if(!selected)return null;
  const rect=selected.getBoundingClientRect();return {key:selected.dataset.k||null,index:verses.length?null:candidates.indexOf(selected),offset:rect.top-top,fraction:Math.max(0,Math.min(1,(top-rect.top)/Math.max(1,rect.height))),selector:verses.length?'verse':'paragraph'};
 }
 function position(record){
  const container=element(record),root=scope(record);if(!container||!root||!root.isConnected)return record;
  const scrollTop=record.container==='window'?window.scrollY:container.scrollTop;
  const max=record.container==='window'?Math.max(0,root.scrollHeight-innerHeight+100):Math.max(0,container.scrollHeight-container.clientHeight);
  const anchor=visibleParagraph(record,root,container);let progress=max>0?clamp(scrollTop/max*100):0;
  if(record.kind==='surah'&&anchor?.key)progress=clamp((Number(anchor.key.split(':')[1])-1+anchor.fraction)/record.total*100);
  const contextState=record.kind==='context'?{tafsirBlocks:root.querySelector('#taf')?.children.length||0,openReports:[...root.querySelectorAll('details.occasion-full')].flatMap((details,index)=>details.open?[index]:[])}:undefined;
  return {...record,scrollTop,progress,...(contextState?{contextState}:{}),anchor:anchor?{key:anchor.key,index:anchor.index,offset:anchor.offset,selector:anchor.selector}:null};
 }
 function persist(record){
  if(!valid(record))return;
  const clean={...record,title:record.title.slice(0,300),subtitle:String(record.subtitle||'').slice(0,300),progress:clamp(record.progress)};
  const old=saved.last?{...saved.last,updatedAt:undefined}:null;
  if(JSON.stringify({...clean,updatedAt:undefined})===JSON.stringify(old))return;
  clean.updatedAt=Date.now();saved.last=clean;saved.recent=[clean,...saved.recent.filter(item=>group(item)!==group(clean))].slice(0,8);
  try{localStorage.setItem(key,JSON.stringify(saved))}catch{}
  render();
 }
 function capture(){if(restoring||!active)return;active=position(active);persist(active)}
 function schedule(){clearTimeout(timer);timer=setTimeout(track,90)}
 function track(){
  if(restoring||suspended)return;
  const next=window.TadabburMobile?.snapshot?.();
  if(!valid(next)){active=null;render();return}
  if(startup&&!interacted&&saved.last){startup=false;if(identity(next)===identity(saved.last)&&next.kind!=='section'){restore(saved.last);return}if(next.kind==='section'){pendingGeneric=false;active=null;render();return}}
  startup=false;
  if(next.kind==='section'&&!pendingGeneric&&(!active||identity(active)!==identity(next))){active=null;render();return}
  pendingGeneric=false;
  if(!active||identity(active)!==identity(next))active=next;else active={...active,...next};
  capture();
 }
 function makeSection(){
  const home=document.querySelector('#homev>.vwrap');if(!home)return null;
  let section=document.querySelector('#activityResume');if(section)return section;
  section=document.createElement('section');section.id='activityResume';section.className='activity-resume';section.setAttribute('aria-labelledby','activityHeading');
  section.innerHTML='<div class="activity-heading"><h2 id="activityHeading">Pick up where you left off</h2><span>Saved on this phone</span></div><button class="activity-card" type="button" data-activity-open><span class="activity-object" aria-hidden="true"><i></i><span><svg><use href="#i-book"></use></svg></span><b>✦</b></span><span class="activity-copy"><small data-activity-kind>YOUR PLACE</small><strong data-activity-title>Keep your place</strong><span data-activity-subtitle>Your last reading will be saved here.</span><span class="activity-meter" role="progressbar" aria-label="Reading position" aria-valuemin="0" aria-valuemax="100"><i></i></span><span class="activity-bottom"><span data-activity-progress></span><b data-activity-action>Begin reading <span aria-hidden="true">↗</span></b></span></span></button><div class="activity-recent" aria-label="Other saved activities"></div><p class="activity-message" role="status" aria-live="polite"></p>';
  section.querySelector('[data-activity-open]').onclick=()=>saved.last?restore(saved.last):document.querySelector('#homeContinue')?.click();
  home.querySelector('.hhead').after(section);return section;
 }
 function render(){
  const section=makeSection();if(!section)return;
  const fingerprint=JSON.stringify({last:saved.last,recent:saved.recent,restoring});if(fingerprint===rendered)return;rendered=fingerprint;
  const record=saved.last,progress=clamp(record?.progress),reading=record&&record.kind!=='section';
  section.dataset.kind=record?.kind||'empty';section.querySelector('[data-activity-open]').disabled=restoring;
  section.querySelector('[data-activity-kind]').textContent=record?(labels[record.kind]||'YOUR PLACE'):'YOUR PLACE';
  section.querySelector('[data-activity-title]').textContent=record?.title||'Keep your place';
  section.querySelector('[data-activity-subtitle]').textContent=record?.subtitle||'Open a passage and we’ll remember where you stop.';
  const meter=section.querySelector('.activity-meter');meter.hidden=!reading;meter.setAttribute('aria-valuenow',String(Math.round(progress)));meter.querySelector('i').style.width=progress+'%';
  section.querySelector('[data-activity-progress]').textContent=!record?'Quran, hadith, duas & more':reading?(progress<1?'At the beginning':Math.round(progress)+'% through this '+(record.kind==='hadith'?'narration':record.kind==='dua'?'dua':record.kind==='surah'?'surah':'reading')):'Your last view is saved';
  section.querySelector('[data-activity-action]').textContent=restoring?'Opening…':record?'Resume reading ↗':'Begin reading ↗';
  let icon=record?.kind==='hadith'||record?.kind==='explained-hadith'?'#i-doc':record?.kind==='dua'?'#i-star':'#i-book';if(!document.getElementById(icon.slice(1)))icon='#i-book';section.querySelector('.activity-object use').setAttribute('href',icon);
  const recent=section.querySelector('.activity-recent');recent.replaceChildren();
  for(const item of saved.recent.filter(item=>identity(item)!==identity(record)).slice(0,3)){
   const button=document.createElement('button');button.type='button';button.className='activity-recent-item';button.disabled=restoring;
   const label=document.createElement('span');label.textContent=item.title;button.append(label);button.onclick=()=>restore(item);recent.append(button);
  }
 }
 function restorePosition(record,current){
  const container=element(current),root=scope(current);if(!container||!root)return;
  if(current.container==='window')window.scrollTo({top:Math.max(0,Number(record.scrollTop)||0),behavior:'instant'});else container.scrollTop=Math.max(0,Number(record.scrollTop)||0);
  const anchor=record.anchor;if(!anchor)return;let target=null;
  if(anchor.selector==='verse'&&/^\d{1,3}:\d{1,3}$/.test(anchor.key||''))target=[...root.querySelectorAll('[data-k]')].find(item=>item.dataset.k===anchor.key);
  else if(anchor.selector==='paragraph'&&Number.isInteger(anchor.index)&&anchor.index>=0)target=[...root.querySelectorAll('p,.item,article,.name-card,[id^="name-"]')].filter(item=>item.getBoundingClientRect().height>0)[anchor.index];
  if(!target)return;
  const top=current.container==='window'?Math.max(74,document.querySelector('.top')?.getBoundingClientRect().bottom||0):container.getBoundingClientRect().top+8;
  const delta=target.getBoundingClientRect().top-top-(Number(anchor.offset)||0);
  if(current.container==='window')window.scrollBy({top:delta,behavior:'instant'});else container.scrollTop+=delta;
 }
 function restoreContext(record,current){
  if(record.kind!=='context')return;
  const root=scope(current);if(!root)return;
  const state=record.contextState||{},blocks=Math.max(0,Math.min(20000,Number(state.tafsirBlocks)||0));
  // Reveal the existing source blocks through their normal UI; never reconstruct report text.
  for(let count=0;count<1500;count++){
   const tafsir=root.querySelector('#taf'),more=root.querySelector('#tmore button');
   if(!tafsir||tafsir.children.length>=blocks||!more)break;
   const before=tafsir.children.length;more.click();if(tafsir.children.length<=before)break;
  }
  const reports=root.querySelectorAll('details.occasion-full');
  for(const index of Array.isArray(state.openReports)?state.openReports:[])if(Number.isInteger(index)&&index>=0&&index<reports.length)reports[index].open=true;
 }
 async function restore(record){
  if(restoring||!valid(record))return;capture();const target=JSON.parse(JSON.stringify(record)),generation=++restoreGeneration,isCurrent=()=>generation===restoreGeneration;restoring=true;render();
  const section=makeSection();section.querySelector('.activity-message').textContent='';
  try{
   await window.TadabburMobile.open(target,{isCurrent});if(!isCurrent())return;
   await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   if(!isCurrent())return;
   const current=window.TadabburMobile.snapshot();if(!current||identity(current)!==identity(target))throw Error('Your saved passage could not be reopened. Please try again.');
   restoreContext(target,current);
   const root=scope(current);if(root){const images=[...root.querySelectorAll('img')].filter(img=>!img.complete);if(images.length)await Promise.race([Promise.all(images.map(img=>new Promise(resolve=>{img.addEventListener('load',resolve,{once:true});img.addEventListener('error',resolve,{once:true})}))),new Promise(resolve=>setTimeout(resolve,1800))])}
   if(!isCurrent())return;restorePosition(target,current);active=current;restoring=false;capture();
  }catch(error){if(!isCurrent())return;restoring=false;active=null;section.querySelector('.activity-message').textContent=error.message||'Could not reopen your saved reading. Try again when connected.'}
  finally{render()}
 }
 document.addEventListener('tadabbur-view-change',event=>{capture();active=null;pendingGeneric=!['home','cover','about','notifications'].includes(event.detail.view);schedule();render()});
 document.addEventListener('tadabbur-route-change',()=>{pendingGeneric=true;schedule()});
 window.addEventListener('tadabbur-dua-position',()=>{if(!restoring)schedule()});
 document.addEventListener('scroll',()=>{clearTimeout(scrollTimer);scrollTimer=setTimeout(capture,100)},{capture:true,passive:true});
 const interact=()=>{if(restoring){restoreGeneration++;restoring=false;active=null;render();schedule()}if(suspended){suspended=false;schedule()}interacted=true};
 document.addEventListener('pointerdown',()=>{capture();interact()},{capture:true,passive:true});
 document.addEventListener('keydown',interact,{capture:true});
 window.addEventListener('pagehide',capture);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')capture();else schedule()});
 try{window.Capacitor?.Plugins?.App?.addListener('appStateChange',state=>{if(!state.isActive)capture();else schedule()})?.catch?.(()=>{})}catch{}
 new MutationObserver(schedule).observe(document.querySelector('#stage'),{childList:true,subtree:true});
 new MutationObserver(schedule).observe(document.querySelector('#drawer'),{childList:true,subtree:true,attributes:true,attributeFilter:['class','data-activity']});
 window.TadabburActivity={capture,leave:()=>{capture();active=null},restore,getLast:()=>saved.last?JSON.parse(JSON.stringify(saved.last)):null,clear:()=>{restoreGeneration++;restoring=false;clearTimeout(timer);clearTimeout(scrollTimer);saved={version:1,last:null,recent:[]};active=null;pendingGeneric=false;suspended=true;try{localStorage.removeItem(key)}catch{}rendered='';render()},refresh:()=>{rendered='';render();schedule()}};
 render();schedule();
})();
