/* Daily writing story introduction. Loaded only in the writing class. */
(()=>{
'use strict';
const scene=document.getElementById('schoolScene'),image=document.getElementById('schoolArt'),status=document.getElementById('schoolStatus'),load=document.getElementById('schoolLoad'),retry=document.getElementById('schoolRetry');
const prefix='images/magic-school/daily/sharks/writing-intro/',count=12,size=2542400,sha='d310463cd53daa28b5db6f8cc4877d0cf5d56fdbcf28dbf39ade78edbae4f7bb';
let busy=false,url=null;
async function part(i){
 const path=prefix+'part-'+String(i).padStart(2,'0')+'.bin?v=1';
 const response=await fetch(path);
 if(!response.ok)throw Error('Part '+i+': '+response.status);
 const bytes=await response.arrayBuffer();
 if(bytes.byteLength!==(i===11?67400:225000))throw Error('Part length '+i);
 return new Uint8Array(bytes);
}
async function show(){
 if(busy)return;busy=true;retry.hidden=true;load.hidden=false;status.textContent='Загружаем сцену…';scene.dataset.state='loading';
 try{
  const result=new Uint8Array(size);
  for(let start=0;start<count;start+=4){
   const group=await Promise.all(Array.from({length:Math.min(4,count-start)},(_,i)=>part(start+i)));
   group.forEach((bytes,i)=>result.set(bytes,(start+i)*225000));
  }
  if(!crypto.subtle)throw Error('Secure context required');
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',result)),x=>x.toString(16).padStart(2,'0')).join('');
  if(digest!==sha)throw Error('Writing intro checksum mismatch');
  if(url)URL.revokeObjectURL(url);
  url=URL.createObjectURL(new Blob([result],{type:'image/webp'}));
  await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(Error('Image decode failed'));image.src=url});
  if(image.naturalWidth!==1672||image.naturalHeight!==941)throw Error('Unexpected dimensions');
  image.hidden=false;load.hidden=true;scene.dataset.state='ready';
 }catch(error){console.warn('Writing introduction:',error);scene.dataset.state='error';status.textContent='Не удалось загрузить сцену.';retry.hidden=false;image.hidden=true;if(url){URL.revokeObjectURL(url);url=null;image.removeAttribute('src')}}
 finally{busy=false}
}
retry.addEventListener('click',show);
window.addEventListener('pagehide',e=>{if(!e.persisted&&url)URL.revokeObjectURL(url)});
show();
})();