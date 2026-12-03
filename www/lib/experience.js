(function(){
 'use strict';
 const valid=value=>Number.isInteger(Number(value))&&Number(value)>=1&&Number(value)<=15;
 let saved=1;try{const stored=JSON.parse(localStorage.getItem('tdb.design'));if(valid(stored))saved=Number(stored)}catch{}
 const preview=new URLSearchParams(location.search).get('design');
 const apply=(value,{persist=true}={})=>{
  if(!valid(value))return false;value=Number(value);
  document.documentElement.dataset.uiDesign=String(value);
  if(value>=6)document.documentElement.dataset.futureUi='true';else delete document.documentElement.dataset.futureUi;
  if(persist){try{localStorage.setItem('tdb.design',JSON.stringify(value))}catch{}const url=new URL(location.href);url.searchParams.delete('design');history.replaceState(history.state,'',url.pathname+url.search+url.hash)}
  document.dispatchEvent(new CustomEvent('tadabbur-design-change',{detail:{design:value}}));return true;
 };
 window.TadabburDesign={get:()=>Number(document.documentElement.dataset.uiDesign)||1,set:apply};
 apply(valid(preview)?Number(preview):saved,{persist:false});
 const previewTheme=new URLSearchParams(location.search).get('preview-theme');
 if(['light','dark'].includes(previewTheme)){try{localStorage.setItem('tdb.theme',JSON.stringify(previewTheme))}catch{}}
 const intro=document.querySelector('#cover .covertext');
 intro.querySelector('h1').innerHTML='Read the Qur’an.<br><em>Discover its context.</em>';
 intro.querySelector('p').textContent='Turn the Mushaf page by page. Explore source-attributed occasions, hadith and tafsir alongside each verse.';
 document.querySelectorAll('#cover .partgrid>.card').forEach(card=>{
  const details=document.createElement('details');details.className='card cover-detail';
  const summary=document.createElement('summary');summary.append(card.querySelector('.ico'),card.querySelector('h3'));
  details.append(summary);while(card.firstChild)details.append(card.firstChild);card.replaceWith(details);
 });
})();
