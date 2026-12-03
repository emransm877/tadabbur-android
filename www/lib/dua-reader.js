/* Full-dua recordings and published guides only. No generated transliteration. */
(()=>{
 'use strict';
 const items=new Map(),quranRefs={4:[[3,190,200]],70:[[112,1,4],[113,1,5],[114,1,6]],71:[[2,255,255]],75:[[2,255,255]],76:[[112,1,4],[113,1,5],[114,1,6]],99:[[112,1,4],[113,1,5],[114,1,6]],100:[[2,255,255]],101:[[2,285,286]]};
 const excluded=new Set([4,75,76,100,101,125,133,185]),urls=new Map();let audio=null,selected=null,run=0,starting=false,connected=false,meta=null;
 const escape=text=>String(text||'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
 function ensureAudio(){if(audio)return;audio=new Audio();audio.preload='none';audio.crossOrigin='anonymous';for(const name of ['timeupdate','loadedmetadata','play','pause'])audio.addEventListener(name,()=>sync());audio.addEventListener('ended',stop);audio.addEventListener('error',()=>{if(selected){const el=panel(selected);if(el)el.querySelector('[role="status"]').textContent='Recording unavailable. Tap Listen to retry.';sync()}});}
 const playIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 10 7-10 7Z"/></svg>',pauseIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>';
 const panel=id=>document.querySelector('[data-dua-player="'+id+'"]');
 const time=value=>Number.isFinite(value)?Math.floor(value/60)+':'+String(Math.floor(value%60)).padStart(2,'0'):'0:00';
 function sync(state){if(!audio)return;for(const el of document.querySelectorAll('[data-dua-player]')){const active=Number(el.dataset.duaPlayer)===selected,isPlaying=active&&!audio.paused;el.classList.toggle('is-playing',isPlaying);el.classList.toggle('is-loading',active&&state==='loading');const button=el.querySelector('[data-dua-play]');if(button.dataset.playing!==String(isPlaying)){button.dataset.playing=String(isPlaying);button.innerHTML=(isPlaying?pauseIcon:playIcon)+'<span>'+(isPlaying?'Pause':'Listen')+'</span>';}button.setAttribute('aria-label',(isPlaying?'Pause':'Play')+' Arabic dua audio');button.setAttribute('aria-pressed',String(isPlaying));el.querySelector('[data-dua-stop]').disabled=!active;const seek=el.querySelector('[data-dua-seek]');seek.disabled=!active||!Number.isFinite(audio.duration);seek.value=active&&audio.duration?Math.round(audio.currentTime/audio.duration*1000):0;const label=active?time(audio.currentTime)+' / '+time(audio.duration):'Arabic recording';if(el.querySelector('.dua-audio-time').textContent!==label)el.querySelector('.dua-audio-time').textContent=label;}}
 function stop(){run++;if(!audio)return;audio.pause();if(audio.src){audio.removeAttribute('src');audio.load()}for(const url of urls.values())URL.revokeObjectURL(url);urls.clear();selected=null;sync();}
 function cacheRecording(url){return TadabburContent.client.cached('dua-recording:'+url,async()=>{const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),25000);try{const response=await fetch(url,{signal:controller.signal,credentials:'omit',cache:'force-cache'});if(!response.ok)throw Error('Recording unavailable');const blob=await response.blob();if(!blob.size||!blob.type.startsWith('audio/'))throw Error('Invalid recording');return blob}finally{clearTimeout(timer)}})}
 async function play(id){
  const item=items.get(id);if(!item?.audio)return;ensureAudio();
  if(selected===id&&audio.src){if(audio.paused){try{await audio.play()}catch{panel(id)?.querySelector('[role="status"]').replaceChildren(document.createTextNode('Could not play the recording. Try Listen again.'))}}else audio.pause();sync();return}
  stop();const token=++run;selected=id;const el=panel(id);el.querySelector('[role="status"]').textContent='';sync('loading');
  try{
   starting=true;window.TadabburArabic?.stop();window.dispatchEvent(new CustomEvent('tadabbur-arabic-start'));starting=false;
   // Cached recordings start without a provider request. A new recording begins once fetched.
   const blob=await cacheRecording(item.audio);if(token!==run||!el.isConnected)return;
   if(!urls.has(item.audio))urls.set(item.audio,URL.createObjectURL(blob));audio.src=urls.get(item.audio);await audio.play();if(token===run)sync();
  }catch{if(token===run){audio.pause();sync();el.querySelector('[role="status"]').textContent='The recording could not be loaded. Tap Listen to retry.';audio.removeAttribute('src')}}
 }
 async function loadQuran(el){
  if(el.dataset.guideLoading||el.dataset.guideReady)return;el.dataset.guideLoading='true';
  try{
   meta=meta||fetch('data/meta.json').then(response=>{if(!response.ok)throw Error('Metadata unavailable');return response.json()});const data=await meta,refs=JSON.parse(el.dataset.duaQuran),verses=refs.flatMap(([surah,first,last])=>Array.from({length:last-first+1},(_,i)=>({surah,verse:first+i,key:surah+':'+(first+i)})));
   el.innerHTML=verses.map(({surah,verse,key})=>'<div class="dua-quran-verse"><b>'+key+'</b><div class="dua-quran-latin" data-pronunciation-key="'+key+'"><p><span class="dua-guide-skeleton" aria-label="Loading published pronunciation"></span></p></div><div class="quran-pronunciation-bn" lang="bn"><span class="quran-pronunciation-label">বাংলা উচ্চারণ</span><img data-pronunciation-src="'+TadabburContent.pronunciationImage(surah,verse)+'" alt="বাংলা উচ্চারণ: '+key+'" decoding="async"></div></div>').join('');
   const parts=new Map();for(const ref of verses){const page=data.pages.findIndex((page,index)=>{const next=data.pages[index+1];return !next||next.s>ref.surah||next.s===ref.surah&&next.v>ref.verse})+1;const juz=data.pages[page-1].j;if(!parts.has(juz))parts.set(juz,[]);parts.get(juz).push(ref)}
   await Promise.all([...parts].map(async([juz,refs])=>{const source=await TadabburContent.client.json('data/quran-transliteration/'+juz+'.json');for(const ref of refs){const text=source.verses[ref.key];if(!text)throw Error('Guide not supplied');el.querySelector('[data-pronunciation-key="'+ref.key+'"] p').textContent=text}}));el.dataset.guideReady='true';
  }catch{const retry=document.createElement('button');retry.type='button';retry.className='dua-guide-retry';retry.textContent='Retry pronunciation';retry.onclick=()=>{retry.remove();loadQuran(el)};el.append(retry)}finally{delete el.dataset.guideLoading}
 }
 const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){observer.unobserve(entry.target);loadQuran(entry.target)}},{rootMargin:'200px'});
 const scan=()=>document.querySelectorAll('[data-dua-quran]:not([data-observed])').forEach(el=>{el.dataset.observed='true';observer.observe(el)});
 function guide(item){
  if(quranRefs[item.id]){const count=quranRefs[item.id].reduce((n,[,first,last])=>n+last-first+1,0);return '<details class="dua-quran-pronunciation"'+(count<=3?' open':'')+'><summary><span>Quran pronunciation</span><small>English &amp; বাংলা · '+count+' '+(count===1?'verse':'verses')+'</small><i aria-hidden="true">⌄</i></summary><div data-dua-quran=\''+JSON.stringify(quranRefs[item.id])+'\'></div></details>'}
  if(item.tl&&!excluded.has(item.id))return '<div class="dua-published-pronunciation"><span>Pronunciation · Latin letters</span><p lang="en">'+escape(item.tl)+'</p></div>';
  if(item.id===110)return '<div class="dua-reading-links"><a href="#surah-32">Read As-Sajdah with pronunciation</a><a href="#surah-67">Read Al-Mulk with pronunciation</a></div>';
  if(item.id===199)return '<div class="dua-reading-links"><a href="#surah-18">Read Al-Kahf with pronunciation</a></div>';
  return '';
 }
 function tools(item){
  const recording=item.recording?.url||item.recording;items.set(item.id,{audio:recording,ar:item.ar});
  if(!connected){connected=true;const link=document.createElement('link');link.rel='preconnect';link.href='https://www.hisnmuslim.com';link.crossOrigin='anonymous';document.head.append(link)}
  return(recording?'<div class="dua-audio" data-dua-player="'+item.id+'"><div class="dua-audio-heading"><span class="dua-audio-emblem" aria-hidden="true">✦</span><span><b>Listen in Arabic</b><small>Original HisnMuslim recording</small></span></div><div class="dua-audio-controls"><button type="button" class="dua-audio-play" data-dua-play="'+item.id+'" aria-label="Play Arabic dua audio" aria-pressed="false">'+playIcon+'<span>Listen</span></button><input data-dua-seek="'+item.id+'" type="range" min="0" max="1000" value="0" aria-label="Seek dua audio" disabled><button type="button" class="dua-audio-stop" data-dua-stop="'+item.id+'" aria-label="Stop Arabic dua audio" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6h12v12H6Z"/></svg></button></div><span class="dua-audio-time">Arabic recording</span><span class="dua-audio-status" role="status" aria-live="polite"></span></div>':'')+guide(item);
 }
 document.addEventListener('click',event=>{const playButton=event.target.closest('[data-dua-play]'),stopButton=event.target.closest('[data-dua-stop]');if(playButton)play(Number(playButton.dataset.duaPlay));if(stopButton)stop()});
 document.addEventListener('input',event=>{if(event.target.matches('[data-dua-seek]')&&Number(event.target.dataset.duaSeek)===selected&&audio&&Number.isFinite(audio.duration))audio.currentTime=Number(event.target.value)/1000*audio.duration});
 window.addEventListener('tadabbur-arabic-start',()=>{if(!starting)stop()});
 new MutationObserver(()=>{scan();if(selected&&!panel(selected))stop()}).observe(document.body,{childList:true,subtree:true});scan();
 let deck=null;
 function mount(){
  const body=document.querySelector('#duaBody'),cards=[...body.querySelectorAll('article.dua')];if(!cards.length)return;
  body.classList.add('dua-deck-active');const stage=document.createElement('div');stage.className='dua-deck-stage';stage.setAttribute('aria-label','Dua cards');
  const nav=document.createElement('nav');nav.className='dua-deck-nav';nav.setAttribute('aria-label','Navigate duas');nav.innerHTML='<button type="button" data-dua-prev aria-label="Previous dua">&#8592;</button><span role="status" aria-live="polite"></span><button type="button" data-dua-next aria-label="Next dua">&#8594;</button>';
  cards[0].before(nav,stage);cards.forEach(card=>stage.append(card));const note=stage.nextElementSibling;if(note)note.classList.add('dua-deck-source');
  let index=0,busy=false,gesture=null;const previous=nav.querySelector('[data-dua-prev]'),next=nav.querySelector('[data-dua-next]');
  const status=()=>{nav.querySelector('span').textContent='Dua '+(index+1)+' of '+cards.length;previous.disabled=index===0;next.disabled=index===cards.length-1;cards.forEach((card,i)=>{card.hidden=i!==index;card.setAttribute('aria-label','Dua '+(i+1)+' of '+cards.length)})};
  const resize=()=>{if(body.isConnected&&body.classList.contains('dua-deck-active'))body.style.height=Math.max(260,window.innerHeight-body.getBoundingClientRect().top-76)+'px'};
  const show=async(target,animate=true)=>{
   if(busy||target<0||target>=cards.length||target===index)return;busy=true;stop();window.TadabburArabic?.stop();const old=cards[index],direction=target>index?1:-1,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
   if(animate&&!reduced)await old.animate([{opacity:1,transform:'translateX(0) rotateY(0deg)'},{opacity:0,transform:'translateX('+(-direction*35)+'px) rotateY('+(-direction*9)+'deg) scale(.97)'}],{duration:130,easing:'ease-in',fill:'forwards'}).finished.catch(()=>{});
   old.getAnimations().forEach(animation=>animation.cancel());index=target;status();cards[index].scrollTop=0;
   if(animate&&!reduced)await cards[index].animate([{opacity:0,transform:'translateX('+(direction*45)+'px) rotateY('+(direction*10)+'deg) scale(.97)'},{opacity:1,transform:'translateX(0) rotateY(0deg) scale(1)'}],{duration:240,easing:'cubic-bezier(.16,1,.3,1)'}).finished.catch(()=>{});busy=false;
  };
  previous.onclick=()=>show(index-1);next.onclick=()=>show(index+1);
  stage.addEventListener('pointerdown',event=>{if(event.isPrimary&&event.button===0&&!event.target.closest('button,input,a,summary,select,textarea'))gesture={id:event.pointerId,x:event.clientX,y:event.clientY}});
  stage.addEventListener('pointerup',event=>{if(!gesture||gesture.id!==event.pointerId)return;const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;gesture=null;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)show(index+(dx<0?1:-1))});
  stage.addEventListener('pointercancel',()=>{gesture=null});
  stage.addEventListener('touchstart',event=>{if(event.touches.length!==1||event.target.closest('button,input,a,summary,select,textarea'))return;gesture={touch:true,x:event.touches[0].clientX,y:event.touches[0].clientY}},{passive:true});
  stage.addEventListener('touchend',event=>{if(!gesture?.touch)return;const touch=event.changedTouches[0],dx=touch.clientX-gesture.x,dy=touch.clientY-gesture.y;gesture=null;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)show(index+(dx<0?1:-1))},{passive:true});
  stage.addEventListener('keydown',event=>{if(event.target.closest('input,button,summary,a'))return;if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();show(index+(event.key==='ArrowRight'?1:-1))}});stage.tabIndex=0;
  deck={body,cards,show,resize};status();requestAnimationFrame(resize);
 }
 window.addEventListener('resize',()=>deck?.resize());
 window.TadabburDuas={tools,stop,mount,reveal:id=>{const target=deck?.cards.findIndex(card=>card.id==='dua-'+id);if(target>=0)return deck.show(target,false)},prepare:()=>{stop();items.clear();if(deck){deck.body.classList.remove('dua-deck-active');deck.body.style.removeProperty('height');deck=null}}};
})();
