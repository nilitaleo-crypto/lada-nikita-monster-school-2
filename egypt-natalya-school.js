/* Refresh the 4th Egyptian teacher entrance after the six-seal rescue. */
(()=>{
'use strict';
function sync(){
 const link=document.getElementById('schoolNatalyaEntry');
 if(!link)return;
 let free=false;
 try{free=localStorage.getItem('tivvig_reward_natalya_freed_v1')==='unlocked'}catch{}
 link.classList.toggle('is-free',free);
 // The rescued teacher's door must open playable exercises, not a locked finale.
 link.href=free?'egypt-natalya-prison.html?replay=1':'egypt-natalya-prison.html';
 link.setAttribute('aria-label',free?'Наталья освобождена: зайти к четвёртой учительнице':'Наталья в плену у Апопа: отправиться на спасение');
 const small=link.querySelector('small');
 if(small)small.textContent=free?'Свободна!':'В плену у Апопа';
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',sync);
else sync();
window.addEventListener('pageshow',sync);
window.addEventListener('storage',e=>{if(e.key==='tivvig_reward_natalya_freed_v1')sync();});
window.addEventListener('tivvig:reward-unlocked',e=>{if(e.detail?.key==='tivvig_reward_natalya_freed_v1')sync();});
window.TivvigNatalyaSchool=Object.freeze({refresh:sync});
})();