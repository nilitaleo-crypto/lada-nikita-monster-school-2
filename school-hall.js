/* Lossless original teacher cutouts + separately generated hall; no shark lessons. */
(()=>{
'use strict';
const scene=document.getElementById('schoolScene'),load=document.getElementById('schoolLoad'),status=document.getElementById('schoolStatus'),retry=document.getElementById('schoolRetry');
const assets=[['schoolArt',2150756,1672,941],['katyaArt',626150,494,987],['wednesdayArt',494382,460,984],['puhlisArt',532212,562,864]];
const size=3803500,count=26,chunk=147456,sha='aca4a9c5d1d61dc0c40eb92777e1b5e6e3c679df041bd8df981097e4cfa7564f';
const teachers=[...scene.querySelectorAll('.teacher')];
let busy=false,urls=[];
function clear(){urls.forEach(u=>URL.revokeObjectURL(u));urls=[];for(const [id] of assets)document.getElementById(id).removeAttribute('src')}
async function part(i){const r=await fetch('images/magic-school/hall-v2/part-'+String(i).padStart(2,'0')+'.bin?v=1');if(!r.ok)throw Error('Hall part '+i+': '+r.status);const b=new Uint8Array(await r.arrayBuffer());if(b.length!==(i===count-1?117100:chunk))throw Error('Hall part length '+i);return b}
async function show(){if(busy)return;busy=true;retry.hidden=true;load.hidden=false;status.textContent='Загружаем холл…';scene.dataset.state='loading';document.getElementById('schoolArt').hidden=true;
try{clear();const bytes=new Uint8Array(size);for(let start=0;start<count;start+=4){const group=await Promise.all(Array.from({length:Math.min(4,count-start)},(_,i)=>part(start+i)));group.forEach((b,i)=>bytes.set(b,(start+i)*chunk))}
if(!globalThis.crypto?.subtle)throw Error('Secure context required');const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');if(digest!==sha)throw Error('Hall checksum mismatch');
let offset=0;const decodes=assets.map(([id,n,w,h])=>{const image=document.getElementById(id);const url=URL.createObjectURL(new Blob([bytes.subarray(offset,offset+n)],{type:'image/webp'}));offset+=n;urls.push(url);return new Promise((resolve,reject)=>{image.onload=()=>{image.onload=image.onerror=null;if(image.naturalWidth!==w||image.naturalHeight!==h)reject(Error(id+' dimensions'));else resolve()};image.onerror=()=>reject(Error(id+' decode failed'));image.src=url})});
await Promise.all(decodes);document.getElementById('schoolArt').hidden=false;load.hidden=true;scene.dataset.state='ready';
}catch(error){console.warn('Magic hall:',error);scene.dataset.state='error';status.textContent='Не удалось загрузить холл.';retry.hidden=false;clear()}finally{busy=false}}
teachers.filter(button=>button.tagName==='BUTTON').forEach(button=>button.addEventListener('click',()=>{const on=button.getAttribute('aria-pressed')!=='true';teachers.filter(b=>b.tagName==='BUTTON').forEach(b=>b.setAttribute('aria-pressed',String(b===button&&on)))}));
retry.addEventListener('click',show);window.addEventListener('pagehide',e=>{if(!e.persisted)clear()});show();
})();