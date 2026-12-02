/* Persistent local WebAudio for dinosaur lessons. No Firebase writes. */
(()=>{
 'use strict';
 if(window.TivvigDinoAudio)return;
 let local=null,pending=null,alive=true,unsubscribe=null;
 const subscribers=new Set();
 const isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1);
 let media=null,mediaReady=false,mediaSeq=0;
 function session(){try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}}
 function mediaPlay(src,rate=1){
  const p=host();if(p?.mediaPlay)return p.mediaPlay(src,rate);
  const id=++mediaSeq;
  try{session();if(!media){media=new Audio();media.preload='auto';media.setAttribute('playsinline','')}
   media.src=src;media.playbackRate=rate;media.volume=1;
   return Promise.resolve(media.play()).then(()=>{if(id===mediaSeq)mediaReady=true;return true},()=>{if(id===mediaSeq)mediaReady=false;return false});
  }catch{return Promise.resolve(false)}
 }
 function canMedia(){const p=host();return p?.canMedia?p.canMedia():mediaReady}
 const toneCache=new Map();
 function tone(notes,step=.085,duration=.2){
  const key=JSON.stringify([notes,step,duration]);if(toneCache.has(key))return toneCache.get(key);
  const hz=22050,n=Math.ceil(hz*(duration+step*(notes.length-1))),buf=new ArrayBuffer(44+n*2),d=new DataView(buf);
  const str=(o,t)=>{for(let j=0;j<t.length;j++)d.setUint8(o+j,t.charCodeAt(j))};
  str(0,'RIFF');d.setUint32(4,36+n*2,true);str(8,'WAVE');str(12,'fmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,hz,true);d.setUint32(28,hz*2,true);d.setUint16(32,2,true);d.setUint16(34,16,true);str(36,'data');d.setUint32(40,n*2,true);
  for(let i=0;i<n;i++){let v=0;for(let j=0;j<notes.length;j++){const t=i/hz-j*step;if(t>=0&&t<duration){const env=Math.min(1,t/.018)*Math.pow(1-t/duration,2);v+=Math.sin(2*Math.PI*notes[j]*t)*env*.22}}d.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,v))*32767),true)}
  const bytes=new Uint8Array(buf);let binary='';for(let j=0;j<bytes.length;j++)binary+=String.fromCharCode(bytes[j]);const url='data:audio/wav;base64,'+btoa(binary);if(toneCache.size>=32)toneCache.clear();toneCache.set(key,url);return url;
 }
 function effect(fn,src,rate=1){
  if(!alive)return;
  if(src&&(isIOS||context()?.state!=='running')&&canMedia()){
   const at=Date.now();mediaPlay(src,rate).then(ok=>{if(!ok&&alive&&Date.now()-at<900)play(fn)});return;
  }
  play(fn);
 }
 function test(){
  activate();return mediaPlay('images/dino-school/sounds/dino-voice-1.wav').then(ok=>({media:ok,web:context()?.state==='running'}));
 }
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
  session();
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
 window.TivvigDinoAudio=Object.freeze({activate,context,play,subscribe,mediaPlay,canMedia,tone,effect,test});connect();
})();
(()=>{const b=document.getElementById('localSoundTest');if(!b)return;
 b.addEventListener('click',()=>{b.textContent='Проверяем звук…';window.TivvigDinoAudio.test().then(r=>{
 b.textContent=r.media?'Звук: проверить ещё':'Звук: повторить';const status=document.getElementById('localSoundStatus');if(status)status.textContent=r.media?'Слышен динозавр?':r.web?'Аудиофайл не запустился. Повтори.':'Звук заблокирован. Нажми ещё раз.';
 });});
})();