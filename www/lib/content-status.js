(()=>{
 const loading=new Set(),failed=new Set(),status=document.createElement('aside');status.id='contentStatus';status.className='content-network-status';status.hidden=true;
 status.innerHTML='<span class="content-network-orbit" aria-hidden="true"><i class="content-network-halo"></i><i class="content-network-track"></i><i class="content-network-gem"></i></span><span class="content-network-message" role="status" aria-live="polite" aria-atomic="true"></span><button type="button" aria-label="Retry content" hidden>Retry</button>';
 let showTimer=null,hideTimer=null,shownAt=0,retrying=false;
 (document.querySelector('#stage')||document.body).prepend(status);const button=status.querySelector('button'),message=status.querySelector('.content-network-message');
 // The fixed-height Mushaf can reserve this banner's actual space, including wrapped text.
 const reserveSpace=()=>status.parentElement.style.setProperty('--content-status-space',status.hidden?'0px':`${status.offsetHeight+parseFloat(getComputedStyle(status).marginBottom||0)}px`);
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(reserveSpace).observe(status);
 button.onclick=async()=>{if(retrying)return;const paths=[...failed];retrying=true;render();try{await window.TadabburRetryContent?.(paths)}catch{paths.forEach(path=>failed.add(path))}finally{retrying=false;render()}};
 function update(){const error=failed.size>0;status.classList.toggle('content-network-error',error);status.classList.toggle('content-network-retrying',retrying);message.textContent=retrying?'Retrying content…':error?'Content unavailable':'Loading content…';button.hidden=!error&&!retrying;button.disabled=retrying;button.setAttribute('aria-busy',String(retrying));button.textContent=retrying?'Retrying…':'Retry';}
 function show(){if(status.hidden)shownAt=Date.now();status.hidden=false;update();reserveSpace()}
 function render(){const active=failed.size>0||retrying||loading.size>0;clearTimeout(hideTimer);hideTimer=null;
  if(!active){clearTimeout(showTimer);showTimer=null;if(!status.hidden)hideTimer=setTimeout(()=>{hideTimer=null;status.hidden=true;update();reserveSpace()},Math.max(0,350-(Date.now()-shownAt)));return}
  if(!failed.size&&!retrying&&status.hidden){if(!showTimer)showTimer=setTimeout(()=>{showTimer=null;if(loading.size)show()},180);return}
  clearTimeout(showTimer);showTimer=null;show();
 }
 const visibility=()=>status.classList.toggle('content-network-paused',document.hidden);document.addEventListener('visibilitychange',visibility);visibility();
 document.addEventListener('tadabbur-content-state',({detail})=>{if(!detail?.path)return;if(detail.state==='loading'){loading.add(detail.path);failed.delete(detail.path)}else{loading.delete(detail.path);if(detail.state==='error')failed.add(detail.path);else failed.delete(detail.path)}render()});
 window.addEventListener('unhandledrejection',event=>{if(event.reason?.code==='TADABBUR_CONTENT_UNAVAILABLE')event.preventDefault()});
})();
