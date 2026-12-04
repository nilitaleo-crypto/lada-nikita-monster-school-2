(()=>{'use strict';
const $=id=>document.getElementById(id),scene=$('mirrorScene'),image=$('mirrorArt'),status=$('mirrorStatus'),load=$('mirrorLoad'),retry=$('mirrorRetry'),wake=$('mirrorWake'),glow=$('mirrorGlow');
const size=2102608,chunk=225000,count=10,sha='cba14841aeb67eca1ef4bbcc34dedfb35b6db7a6cc0b8520f05deaf0c967899d',prefix='images/magic-school/daily/sharks/mirror/';
const online=new URLSearchParams(location.search).get('coop')==='1'&&window.parent!==window;
let busy=false,url=null,controller=null,disposed=false,timer=null;
function gate(){wake.hidden=scene.dataset.state!=='ready'||(online&&!window.__tivvigWorldBridgeStarted)}
window.addEventListener('tivvig:bridge-ready',gate);
async function show(){
 if(busy||disposed)return;busy=true;controller=new AbortController();const signal=controller.signal;retry.hidden=true;load.hidden=false;status.textContent='Загружаем зеркало…';scene.dataset.state='loading';gate();
 try{const bytes=new Uint8Array(size);
 for(let first=0;first<count;first+=4){const group=await Promise.all(Array.from({length:Math.min(4,count-first)},async(_,j)=>{const i=first+j,r=await fetch(prefix+'part-'+String(i).padStart(2,'0')+'.bin?v=1',{signal});if(!r.ok)throw Error('Part '+i);const b=new Uint8Array(await r.arrayBuffer());if(b.length!==Math.min(chunk,size-i*chunk))throw Error('Part length');return b}));group.forEach((b,j)=>bytes.set(b,(first+j)*chunk))}
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');if(hash!==sha)throw Error('Mirror checksum');if(disposed||signal.aborted)return;
 if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}));image.src=url;await image.decode();if(image.naturalWidth!==1672||image.naturalHeight!==941)throw Error('Mirror dimensions');if(disposed)return;image.hidden=false;load.hidden=true;scene.dataset.state='ready';gate();
 }catch(e){if(disposed||signal.aborted)return;console.warn('Mirror scene:',e);scene.dataset.state='error';status.textContent='Не удалось загрузить зеркало.';retry.hidden=false;image.hidden=true;gate();if(url){URL.revokeObjectURL(url);url=null;image.removeAttribute('src')}}finally{busy=false}
}
wake.addEventListener('click',()=>{if(scene.dataset.state!=='ready'||(online&&!window.__tivvigWorldBridgeStarted))return;clearTimeout(timer);glow.dataset.active='false';void glow.offsetWidth;glow.dataset.active='true';timer=setTimeout(()=>{glow.dataset.active='false'},1400)});
retry.addEventListener('click',show);window.addEventListener('pagehide',e=>{if(e.persisted)return;disposed=true;controller?.abort();clearTimeout(timer);if(url)URL.revokeObjectURL(url)});show();
})();