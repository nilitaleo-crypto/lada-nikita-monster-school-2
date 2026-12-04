/* Writing day: synchronized choices, lossless images, no new routes. */
(()=>{
'use strict';
const assets={"intro":{"dir":"writing-intro","count":12,"size":2542400,"sha":"d310463cd53daa28b5db6f8cc4877d0cf5d56fdbcf28dbf39ade78edbae4f7bb","alt":"Венсдей и поклонник с цветами"},"accept":{"dir":"writing-accept","count":13,"size":2783030,"sha":"7cfa5b251beeb59f6e18da3460c010109a296c2e942a3beb18823c84a410f97a","alt":"Венсдей принимает букет"},"reject":{"dir":"writing-reject","count":12,"size":2683260,"sha":"ec65d093243782288e2f4466fd3ddeaadd2564190e31151c0a6d71481b08e00f","alt":"Венсдей прогоняет поклонника"}};
const scene=document.getElementById('schoolScene'),image=document.getElementById('schoolArt'),status=document.getElementById('schoolStatus'),load=document.getElementById('schoolLoad'),retry=document.getElementById('schoolRetry'),accept=document.getElementById('writingAccept'),reject=document.getElementById('writingReject');
let requested='intro',generation=0,controller=null,shownUrl=null;
const cache=new Map();
async function getArt(key,signal){
 if(cache.has(key))return cache.get(key);
 const a=assets[key],result=new Uint8Array(a.size);
 for(let start=0;start<a.count;start+=4){
  const group=await Promise.all(Array.from({length:Math.min(4,a.count-start)},async(_,k)=>{
   const i=start+k,r=await fetch('images/magic-school/daily/sharks/'+a.dir+'/part-'+String(i).padStart(2,'0')+'.bin?v=1',{signal});
   if(!r.ok)throw Error('Part '+i+': '+r.status);
   const b=new Uint8Array(await r.arrayBuffer());
   if(b.length!==Math.min(225000,a.size-i*225000))throw Error('Part length '+i);
   return b;
  }));group.forEach((b,i)=>result.set(b,(start+i)*225000));
 }
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',result)),b=>b.toString(16).padStart(2,'0')).join('');
 if(digest!==a.sha)throw Error('Writing scene checksum mismatch');
 if(signal.aborted)throw new DOMException('Aborted','AbortError');
 const url=URL.createObjectURL(new Blob([result],{type:'image/webp'}));
 try{
  const probe=new Image();probe.src=url;await probe.decode();
  if(probe.naturalWidth!==1672||probe.naturalHeight!==941)throw Error('Image dimensions');
  if(signal.aborted)throw new DOMException('Aborted','AbortError');
  cache.set(key,url);return url;
 }catch(e){URL.revokeObjectURL(url);throw e}
}
async function show(key){
 requested=key;const id=++generation;controller?.abort();controller=new AbortController();const signal=controller.signal;
 accept.setAttribute('aria-pressed',String(key==='accept'));reject.setAttribute('aria-pressed',String(key==='reject'));
 retry.hidden=true;load.hidden=false;status.textContent='Загружаем сцену…';scene.dataset.state='loading';scene.dataset.story=key;
 try{
  const url=await getArt(key,signal);if(id!==generation)return;
  image.src=url;image.alt=assets[key].alt;shownUrl=url;image.hidden=false;load.hidden=true;scene.dataset.state='ready';if(key==='accept'||key==='reject'){(()=>{const claim=()=>window.TivvigRegistry?.unlockReward('tivvig_reward_shark_school_writing_v1');if(window.TivvigRegistry)claim();else window.addEventListener('tivvig:registry-ready',claim,{once:true})})();}
 }catch(error){if(id!==generation||signal.aborted)return;console.warn('Writing scene:',error);scene.dataset.state='error';status.textContent='Не удалось загрузить сцену.';retry.hidden=false;}
}
const online=new URLSearchParams(location.search).get('coop')==='1'&&window.parent!==window;
const ready=()=>!online||!!window.__tivvigWorldBridgeStarted;
function gateChoices(){accept.disabled=reject.disabled=!ready()}
gateChoices();if(!ready())window.addEventListener('tivvig:bridge-ready',gateChoices,{once:true});
accept.addEventListener('click',()=>{if(ready())show('accept')});reject.addEventListener('click',()=>{if(ready())show('reject')});retry.addEventListener('click',()=>show(requested));
window.addEventListener('pagehide',e=>{if(!e.persisted){generation++;controller?.abort();for(const url of cache.values())URL.revokeObjectURL(url);cache.clear()}});
show('intro');
})();