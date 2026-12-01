/* Egyptian zoo — one persistent outfit reward after visiting ALL seven enclosures.
   Small DOM-only prize overlay on the map; never modify an animal's minigame. */
(()=>{
'use strict';
const ANIMALS=['ibis','camel','fennec','baboon','cobra','hippo','crocodile'];
const PREFIX='tivvig_reward_zoo_';
const PRIZE='tivvig_outfit_hippomath_unlocked_v1';
const SEEN='tivvig_zoo_hippomath_shown_v1';
const flags=ANIMALS.map(name=>PREFIX+name+'_v1');
const get=key=>{try{return localStorage.getItem(key)}catch{return null}};
const set=(key,val)=>{try{localStorage.setItem(key,val);return true}catch{return false}};
const granted=key=>get(key)==='unlocked';
const pending=new Set();
function awardKey(key){
 if(granted(key))return false;
 const api=window.TivvigRegistry;
 if(api?.byReward?.[key])api.unlockReward(key);
 else{
  set(key,'unlocked');
  pending.add(key);
 }
 return true;
}
function syncPending(){
 if(!window.TivvigRegistry)return;
 for(const key of [...pending]){
  if(!window.TivvigRegistry.byReward[key])continue;
  pending.delete(key);
  // If the registry loaded just now, give the iframe bridge a moment to attach.
  setTimeout(()=>window.TivvigRegistry?.unlockReward(key),240);
 }
}
function finishedCount(){return flags.filter(granted).length;}
function ready(){return flags.every(granted);}
function ensureUnlocked(){
 if(!ready())return false;
 // Award only once. The first completed zoo visit puts the new costume on Lada.
 // Subsequent visits must never override the outfit the child chose in wardrobe.
 const firstAward=awardKey(PRIZE);
 if(firstAward){
  const selected='tivvig_outfit_selected_v1';
  if(set(selected,'hippomath')){
   window.dispatchEvent(new CustomEvent('tivvig-outfit-changed',{detail:{id:'hippomath'}}));
  }
 }
 syncPending();
 return true;
}
function markCompleted(animal){
 if(!ANIMALS.includes(animal))return false;
 const wasNew=awardKey(PREFIX+animal+'_v1');
 ensureUnlocked();
 syncPending();
 return wasNew;
}
function showPrize(map){
 if(!map||!granted(PRIZE)||get(SEEN)==='yes')return;
 const main=document.querySelector('.zoo');
 if(!main)return;
 const overlay=document.createElement('section');
 overlay.id='zooHippoPrize';overlay.className='zoo-prize';
 overlay.setAttribute('role','dialog');overlay.setAttribute('aria-label','Награда за зоопарк');
 const box=document.createElement('div');box.className='zoo-prize-card';
 const preview=document.createElement('div');preview.className='zoo-prize-avatar';
 for(const [src,cls] of [
  ['images/lada-cutout.webp','zoo-prize-lada'],
  ['images/lada-hippomath-fitted.webp','zoo-prize-outfit'],
  ['images/lada-cutout.webp','zoo-prize-face'],
  ['images/lada-cutout.webp','zoo-prize-hands']]){
  const img=document.createElement('img');img.className=cls;img.src=src;
  img.alt=cls==='zoo-prize-lada'?'Лада в наряде Бегематкатики':'';
  img.draggable=false;img.decoding='async';preview.append(img);
 }
 const info=document.createElement('div');info.className='zoo-prize-info';
 const heading=document.createElement('h2');heading.textContent='Наряд Бегематкатики!';
 const note=document.createElement('p');note.textContent='Семь животных познакомились с Ладой. Новый наряд ждёт в коллекции!';
 const actions=document.createElement('div');actions.className='zoo-prize-actions';
 const equip=document.createElement('a');equip.href='wardrobe.html';equip.textContent='В гардероб';
 const close=document.createElement('button');close.type='button';close.id='zooPrizeClose';close.textContent='На карту';
 close.addEventListener('click',()=>{overlay.remove();});
 actions.append(equip,close);info.append(heading,note,actions);box.append(preview,info);overlay.append(box);
 main.append(overlay);set(SEEN,'yes');
}
function paintMap(){
 const map=document.querySelector('.zoo-map');if(!map)return;
 const done=finishedCount();
 const caption=document.querySelector('.zoo-caption');
 if(caption)caption.textContent=done===7?'Семь вольеров исследованы!':'Выбери вольер · '+done+' / 7';
 if(ensureUnlocked()){
  const nav=document.getElementById('zooRewardLink')||document.createElement('a');
  nav.id='zooRewardLink';nav.href='wardrobe.html';nav.className='zoo-reward-link';nav.textContent='Наряд';
  nav.setAttribute('aria-label','Открыть наряд Бегематкатики в гардеробе');
  if(!nav.isConnected)document.querySelector('.zoo')?.append(nav);
  showPrize(map);
 }
}
window.TivvigZooReward=Object.freeze({animals:ANIMALS,flags,prizeKey:PRIZE,markCompleted,finishedCount,ready,ensureUnlocked});
window.addEventListener('tivvig:registry-ready',()=>{syncPending();paintMap();});
window.addEventListener('tivvig-inventory-changed',paintMap);
window.addEventListener('storage',e=>{if(e.key&&(flags.includes(e.key)||e.key===PRIZE))paintMap()});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',paintMap,{once:true});
else paintMap();
})();