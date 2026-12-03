/* On-demand content only. Values and small LRU metadata live in separate stores. */
(function(root){
 'use strict';
 const DEFAULT_BUDGET=64*1024*1024;
 function createCache(options={}){
  const idb=options.indexedDB===undefined?root.indexedDB:options.indexedDB;
  const budget=Number.isFinite(options.budget)?Math.max(0,options.budget):DEFAULT_BUDGET;
  const name=options.name||'tadabbur-content-v1';let opening=null;
  function open(){
   if(!idb)return Promise.resolve(null);if(opening)return opening;
   opening=new Promise(resolve=>{
    let settled=false,request;const finish=db=>{if(settled){db?.close();return}settled=true;clearTimeout(timer);resolve(db)};
    const timer=setTimeout(()=>finish(null),options.openTimeout||1500);
    try{request=idb.open(name,1)}catch{finish(null);return}
    request.onupgradeneeded=()=>{const db=request.result;db.createObjectStore('values');const metadata=db.createObjectStore('metadata',{keyPath:'key'});metadata.createIndex('usedAt','usedAt');db.createObjectStore('state')};
    request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>{db.close();opening=null};finish(db)};
    request.onerror=()=>finish(null);request.onblocked=()=>finish(null);
   });return opening;
  }
  async function get(key){
   try{const db=await open();if(!db)return null;return await new Promise(resolve=>{
    let record=null;const tx=db.transaction(['values','metadata'],'readwrite'),values=tx.objectStore('values'),metadata=tx.objectStore('metadata');
    const request=values.get(key);request.onsuccess=()=>{if(!request.result)return;record=request.result;const meta=metadata.get(key);meta.onsuccess=()=>{if(meta.result)metadata.put({...meta.result,usedAt:Date.now()})}};
    tx.oncomplete=()=>resolve(record);tx.onerror=tx.onabort=()=>resolve(null);
   })}catch{return null}
  }
  async function put(key,value){
   try{
    let bytes;if(typeof Blob!=='undefined'&&value instanceof Blob)bytes=value.size;else{const text=JSON.stringify(value);if(text===undefined)return false;bytes=new Blob([text]).size}
    if(bytes>budget)return false;const db=await open();if(!db)return false;
    return await new Promise(resolve=>{
     const tx=db.transaction(['values','metadata','state'],'readwrite'),values=tx.objectStore('values'),metadata=tx.objectStore('metadata'),state=tx.objectStore('state');
     const previous=metadata.get(key),savedTotal=state.get('total');let completed=0;
     const write=()=>{if(++completed!==2)return;let total=(savedTotal.result||0)-(previous.result?.bytes||0)+bytes;const now=Date.now();values.put({value,at:now},key);metadata.put({key,bytes,usedAt:now});
      if(total<=budget){state.put(total,'total');return}
      // The cursor reads metadata only, never every cached response or Blob.
      const cursor=metadata.index('usedAt').openCursor();cursor.onsuccess=()=>{const item=cursor.result;if(!item||total<=budget){state.put(total,'total');return}if(item.value.key!==key){total-=item.value.bytes;values.delete(item.value.key);item.delete()}item.continue()};
     };
     previous.onsuccess=write;savedTotal.onsuccess=write;tx.oncomplete=()=>resolve(true);tx.onerror=tx.onabort=()=>resolve(false);
    });
   }catch{return false}
  }
  return {get,put};
 }
 const defaultCache=createCache(),api={createCache,get:defaultCache.get,put:defaultCache.put,budget:DEFAULT_BUDGET,schema:1};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;root.TadabburContentCache=api;
})(typeof self!=='undefined'?self:globalThis);
