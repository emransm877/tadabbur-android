/* Reflow the source plate's exact pixels into readable lines. No OCR or generated text. */
(()=>{
 const pending=new WeakSet(),loadingImages=new WeakSet(),objectURLs=new Map();
 const imageKey=img=>img.dataset.pronunciationSrc||img.src;
 const signal=(img,state)=>document.dispatchEvent(new CustomEvent('tadabbur-content-state',{detail:{path:imageKey(img),state}}));
 async function loadImage(img){
  if(loadingImages.has(img)||!img.dataset.pronunciationSrc)return;loadingImages.add(img);img.dataset.imageRequested='true';signal(img,'loading');
  const source=img.dataset.pronunciationSrc;
  try{
   const blob=await TadabburContent.client.cached('image:'+source,async()=>{const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);try{const response=await fetch(source,{signal:controller.signal,credentials:'omit',cache:'force-cache'});if(!response.ok)throw Error('Image unavailable');const value=await response.blob();if(!value.size||!value.type.startsWith('image/'))throw Error('Invalid source image');return value}finally{clearTimeout(timer)}});
   if(!img.isConnected){signal(img,'ready');return}
   if(!objectURLs.has(source))objectURLs.set(source,URL.createObjectURL(blob));img.removeAttribute('crossorigin');img.src=objectURLs.get(source);
  }catch{const match=source.match(/bengaliP\/(\d+)\/\1-(\d+)\.png$/);if(!img.isConnected)signal(img,'ready');else if(match){img.dataset.sourceFallback='true';img.removeAttribute('crossorigin');img.src=TadabburContent.pronunciationImageFallback(Number(match[1]),Number(match[2]))}else signal(img,'error')}
  finally{loadingImages.delete(img)}
 }
 async function reflow(img){
  if(pending.has(img))return;pending.add(img);
  try{
   await img.decode();if(!img.isConnected)return;
   const width=img.naturalWidth,height=img.naturalHeight,canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);const pixels=ctx.getImageData(0,0,width,height).data;
   const ink=(x,y)=>{const i=(y*width+x)*4;return pixels[i+3]>40&&pixels[i]+pixels[i+1]+pixels[i+2]<540};
   const rows=[];for(let y=0;y<height;y++){let present=false;for(let x=0;x<width&&!present;x++)present=ink(x,y);if(present)rows.push(y)}
   const lines=[];for(const y of rows){const last=lines.at(-1);if(last&&y-last[1]<=2)last[1]=y;else lines.push([y,y])}
   const words=[];for(const [top,bottom] of lines){let start=null,last=null;for(let x=0;x<=width;x++){
    let present=false;if(x<width)for(let y=top;y<=bottom&&!present;y++)present=ink(x,y);
    if(present){if(start===null)start=x;last=x}
    if(start!==null&&(!present&&(x-last>=4||x===width))){words.push({x:start,y:Math.max(0,top-1),w:last-start+2,h:bottom-top+3});start=null;last=null}
   }}
   if(!words.length||words.some(word=>word.w*.76>img.clientWidth))return;
   const flow=document.createElement('span');flow.className='bn-pronunciation-flow';flow.setAttribute('role','img');flow.setAttribute('aria-label',img.alt);
   for(const word of words){const piece=document.createElement('span'),scale=.76;piece.className='bn-pronunciation-word';piece.setAttribute('aria-hidden','true');Object.assign(piece.style,{width:word.w*scale+'px',height:word.h*scale+'px',backgroundImage:'url("'+img.getAttribute('src')+'")',backgroundSize:width*scale+'px '+height*scale+'px',backgroundPosition:-word.x*scale+'px '+(-word.y*scale)+'px'});flow.append(piece)}
   img.after(flow);img.hidden=true;
  }catch{/* The intact source image remains visible if reflow is unavailable. */}finally{pending.delete(img)}
 }
 const scan=()=>{document.querySelectorAll('.quran-pronunciation-bn img:not([hidden])').forEach(img=>{if(img.dataset.pronunciationSrc&&(!img.dataset.imageRequested||!img.getAttribute('src')))loadImage(img);else if(img.src)reflow(img)});const used=new Set([...document.querySelectorAll('.quran-pronunciation-bn img')].map(img=>img.src));for(const[source,url]of objectURLs)if(!used.has(url)){URL.revokeObjectURL(url);objectURLs.delete(source)}};
 document.addEventListener('load',event=>{const img=event.target;if(img instanceof HTMLImageElement&&img.closest('.quran-pronunciation-bn')){signal(img,'ready');reflow(img)}},true);
 document.addEventListener('error',event=>{const img=event.target;if(!(img instanceof HTMLImageElement)||!img.closest('.quran-pronunciation-bn'))return;const match=imageKey(img).match(/bengaliP\/(\d+)\/\1-(\d+)\.png$/);if(!img.dataset.sourceFallback&&match){img.dataset.sourceFallback='true';img.removeAttribute('crossorigin');img.src=TadabburContent.pronunciationImageFallback(Number(match[1]),Number(match[2]));return}img.alt='Bengali pronunciation could not be loaded. Check your connection and retry.';signal(img,'error')},true);
 window.TadabburPronunciationImages={retry:paths=>Promise.allSettled([...document.querySelectorAll('.quran-pronunciation-bn img')].filter(img=>paths.includes(imageKey(img))).map(img=>{delete img.dataset.sourceFallback;delete img.dataset.imageRequested;return loadImage(img)}))};
 new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});scan();
})();
