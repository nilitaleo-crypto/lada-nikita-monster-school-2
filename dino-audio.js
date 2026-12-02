/* Persistent local WebAudio for dinosaur lessons. No Firebase writes. */
(()=>{
 'use strict';
 if(window.TivvigDinoAudio)return;
 let local=null,pending=null,alive=true,unsubscribe=null;
 const subscribers=new Set();
 const host=()=>{try{return window.parent!==window?window.parent.TivvigDinoAudio:null}catch{return null}};
 function context(){const shared=host()?.context();return shared?.state==='running'?shared:local?.state==='running'?local:shared||local}
 function flush(){
  const ctx=context(),job=pending;
  if(!alive||ctx?.state!=='running'||!job)return;
  pending=null;if(Date.now()-job.at<=900){try{job.fn(ctx)}catch(e){console.warn('Dino audio',e)}}
 }
 function notify(){flush();for(const cb of subscribers){try{cb()}catch{}}}
 function activate(){
  if(!alive)return;
  const parent=host();
  if(parent){parent.activate();if(parent.context()?.state==='running'){flush();return}}
  try{
   const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
   if(!local||local.state==='closed'){local=new A();local.addEventListener('statechange',notify);notify()}
   if(local.state!=='running')local.resume().then(notify,()=>{});else notify();
  }catch{}
 }
 function play(fn){
  if(!alive||typeof fn!=='function')return;
  const ctx=context();
  if(ctx?.state==='running'){pending=null;try{fn(ctx)}catch(e){console.warn('Dino audio',e)}}
  else pending={fn,at:Date.now()};
 }
 function subscribe(cb){subscribers.add(cb);return ()=>subscribers.delete(cb)}
 function connect(){if(!unsubscribe)unsubscribe=host()?.subscribe(notify)||null}
 function gesture(e){if(e.isTrusted)activate()}
 for(const name of ['pointerdown','pointerup','touchend','click','keydown'])document.addEventListener(name,gesture,{capture:true,passive:true});
 window.addEventListener('pagehide',e=>{pending=null;if(unsubscribe){unsubscribe();unsubscribe=null}if(!e.persisted){alive=false;if(local&&local.state!=='closed')local.close().catch(()=>{})}});
 window.addEventListener('pageshow',()=>{alive=true;connect()});
 window.TivvigDinoAudio=Object.freeze({activate,context,play,subscribe});connect();
})();