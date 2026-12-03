/* Kraken memory chase, with room-seeded sequences and replayable action IDs. */
(()=>{'use strict';
const $=id=>document.getElementById(id),scene=$('schoolScene'),storm=$('mathStorm'),game=$('mathKraken'),host=$('krakenTargets'),kat=$('krakenKatya'),prompt=$('krakenPrompt'),progress=$('krakenProgress'),repeat=$('krakenRepeat'),win=$('krakenWin');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const css=document.createElement('style');css.textContent=`
.scene.kraken-active{aspect-ratio:1672/941}
.kraken-scene{position:absolute;inset:0;overflow:hidden;isolation:isolate;background:#092b41;font-family:Arial,sans-serif}
.kraken-sea,.kraken-rain,.kraken-targets{position:absolute;inset:0;width:100%;height:100%}
.kraken-sea{object-fit:fill;pointer-events:none;z-index:-2}
.kraken-rain{pointer-events:none;z-index:5;opacity:.22;background:repeating-linear-gradient(113deg,transparent 0 17px,#dbf3ff70 18px,transparent 19px 41px);background-size:190px 190px;animation:krRain .7s linear infinite}
@keyframes krRain{to{background-position:-65px 190px}}
.kraken-targets{z-index:6;pointer-events:none}
.kraken-target{position:absolute;transform:translate(-50%,-50%);width:9.1%;height:16%;min-width:44px;min-height:44px;border:0;border-radius:50%;background:transparent;padding:0;cursor:pointer;pointer-events:auto;touch-action:manipulation;box-shadow:none;outline:none;-webkit-tap-highlight-color:transparent}
.kraken-target:disabled{cursor:default;opacity:1}
.kraken-target:focus-visible{outline:3px solid #fff6ca;outline-offset:2px}
.kraken-target[data-lit=true]{background:#ffedaa42;box-shadow:0 0 0 3px #fff1b5,0 0 25px 8px #ffd36c,0 0 46px #fff0a9}
.kraken-target[data-hit=true]{background:#103d509c;box-shadow:inset 0 0 8px #b8f4f5,0 0 15px #53c7d9}
.kraken-target[data-hit=true]::after{content:'✓';position:absolute;inset:0;display:grid;place-items:center;color:#deffff;text-shadow:0 2px 5px #0b4059;font:900 clamp(22px,5cqw,64px)/1 Arial,sans-serif}
.kraken-splash{position:absolute;inset:-25%;border-radius:50%;border:5px solid #d6f9ffc9;opacity:0;pointer-events:none}
.kraken-target[data-splash=true] .kraken-splash{animation:krSplash .68s ease-out}
@keyframes krSplash{0%{opacity:0;transform:scale(.35)}24%{opacity:.9}100%{opacity:0;transform:scale(1.6)}}
.kraken-katya{position:absolute;z-index:4;left:49%;bottom:0;width:18%;height:36%;pointer-events:none;transform-origin:50% 100%;filter:drop-shadow(0 3px 5px #001829)}
.kraken-katya img{width:100%;height:100%;object-fit:contain;filter:brightness(.82) drop-shadow(1px -1px 0 #b7edff66);animation:krPanic .45s ease-in-out infinite alternate}
@keyframes krPanic{to{transform:rotate(-2deg) translateY(-1%)}}
.kraken-prompt{position:absolute;z-index:7;left:50%;top:2%;transform:translateX(-50%);color:#fff5d6;text-shadow:0 2px 4px #001629,0 0 12px #001629;font:900 clamp(17px,3.4cqw,44px)/1.1 Arial,sans-serif;white-space:nowrap}
.kraken-progress{position:absolute;z-index:7;left:50%;bottom:1%;transform:translateX(-50%);color:#fff5d6;text-shadow:0 2px 4px #001629;font:bold clamp(13px,2cqw,24px) Arial,sans-serif}
.kraken-repeat{position:absolute;z-index:8;right:2%;bottom:2%;min-height:44px;background:#172b3edc;color:#fff5d6;border:1px solid #b59d72;border-radius:10px;font:bold clamp(12px,1.7cqw,21px) Arial,sans-serif}
.kraken-repeat:disabled{opacity:.5}
.kraken-win{position:absolute;left:50%;top:31%;transform:translate(-50%,-50%);z-index:10;display:grid;justify-items:center;gap:8px;color:#fff5d6;text-shadow:0 2px 6px #001629,0 0 15px #001629;font:bold clamp(20px,4.5cqw,54px) Arial,sans-serif;white-space:nowrap}
.kraken-win button{background:#f8deaa;color:#382640;border:1px solid #fff1c6;font:bold clamp(16px,2cqw,25px) Arial,sans-serif}
.kraken-scene[data-phase=won] .kraken-rain{opacity:.04}
.kraken-scene[data-phase=won] .kraken-katya img{animation:none}
@media(max-width:650px) and (orientation:portrait){.scene.kraken-active{aspect-ratio:1672/941}.kraken-katya{width:21%;height:38%}.kraken-repeat{font-size:12px;padding:4px 8px}.kraken-target{min-width:44px;min-height:44px}}
@media(prefers-reduced-motion:reduce){.kraken-scene *{animation:none!important;transition:none!important}}
`;document.head.append(css);
// Centres measured from the eight medallions in the 1672×941 illustration.
const spots=[[1,10.4,48.0],[2,30.8,56.7],[3,63.2,52.5],[4,82.4,49.1],[5,93.2,27.3],[6,81.6,10.4],[7,33.5,9.7],[8,19.1,16.8]];
const buttons=new Map();for(const [n,x,y] of spots){const b=document.createElement('button');b.type='button';b.className='kraken-target';b.style.left=x+'%';b.style.top=y+'%';b.setAttribute('aria-label','Щупальце '+n);b.id='krakenTentacle-init-'+n;const splash=document.createElement('span');splash.className='kraken-splash';b.append(splash);b.addEventListener('click',()=>choose(n));host.append(b);buttons.set(n,b)}
const seed=new URLSearchParams(location.search).get('seed')||'tivvig-kraken';
const lengths=[3,3,4,4,5,5];let run=0,round=0,index=0,attempt=0,sequences=[],phase='idle',active=false,timer=null,version=0,audio=null;
function generate(runNo){
 let state=2166136261;for(const ch of seed+':kraken:'+runNo)state=Math.imul(state^ch.charCodeAt(0),16777619)>>>0;if(!state)state=1;
 const rand=n=>{state^=state<<13;state^=state>>>17;state^=state<<5;return Math.floor((state>>>0)/4294967296*n)};
 const used=new Set();return lengths.map(len=>{let seq,key;do{let pool=[1,2,3,4,5,6,7,8];seq=Array.from({length:len},()=>pool.splice(rand(pool.length),1)[0]);key=seq.join(',')}while(used.has(key));used.add(key);return seq})
}
function unlock(e){if(!e.isTrusted)return;try{const A=window.AudioContext||window.webkitAudioContext;if(A){audio??=new A();audio.resume().catch(()=>{})}}catch{}}
function tone(n,wrong=false){if(!audio||audio.state!=='running')return;try{const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.setValueAtTime(wrong?180:330+n*45,t);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.07,t+.025);g.gain.exponentialRampToValueAtTime(.0001,t+.24);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.26)}catch{}}
function animate(el,frames,opts){if(reduced.matches||!el.animate)return;el.getAnimations?.().forEach(a=>a.cancel());el.animate(frames,opts)}
function stop(){version++;clearTimeout(timer);timer=null}
function later(fn,ms,token){timer=setTimeout(()=>{if(token===version)fn()},ms)}
function setPhase(p){phase=p;game.dataset.phase=p;game.dataset.round=String(round);game.dataset.index=String(index);game.dataset.run=String(run);for(const b of buttons.values())b.disabled=p!=='answer';repeat.disabled=p!=='answer';repeat.hidden=p==='won';}
function clear(){for(const [n,b] of buttons){b.dataset.lit='false';b.dataset.hit='false';b.dataset.splash='false';b.id='krakenTentacle-'+run+'-'+round+'-'+attempt+'-'+n}}
function showSequence(){
 stop();const token=version;index=0;clear();setPhase('watch');prompt.textContent='Запомни';progress.textContent=(round+1)+' / '+lengths.length;let j=0;const seq=sequences[round];
 function show(){if(j>=seq.length){setPhase('answer');prompt.textContent='Повтори';return}const n=seq[j++],b=buttons.get(n);b.dataset.lit='true';tone(n);later(()=>{b.dataset.lit='false';later(show,170,token)},650,token)}
 later(show,300,token)
}
function choose(n){
 if(!active||phase!=='answer')return;const b=buttons.get(n);if(b.dataset.hit==='true')return;const seq=sequences[round];
 if(n!==seq[index]){tone(n,true);animate(kat,[{transform:'rotate(-5deg)'},{transform:'rotate(5deg)'},{transform:'rotate(0)'}],{duration:480});attempt++;showSequence();return}
 b.dataset.hit='true';b.dataset.splash='false';void b.offsetWidth;b.dataset.splash='true';b.disabled=true;tone(n);index++;game.dataset.index=String(index);
 animate(kat,[{transform:'translateY(0) rotate(0)'},{transform:'translateY(-7%) rotate(-3deg)',offset:.45},{transform:'translateY(0) rotate(0)'}],{duration:420});
 if(index<seq.length)return;
 setPhase('between');prompt.textContent='';animate($('krakenSea'),[{filter:'brightness(1)'},{filter:'brightness(1.15) saturate(1.12)'},{filter:'brightness(1)'}],{duration:650});
 const token=version;later(()=>{round++;attempt=0;if(round===lengths.length){setPhase('won');prompt.hidden=true;progress.hidden=true;host.hidden=true;win.hidden=false;return}showSequence()},800,token)
}
function reset(){stop();round=0;index=0;attempt=0;sequences=generate(run);prompt.hidden=false;progress.hidden=false;host.hidden=false;win.hidden=true;showSequence()}
$('krakenStart').addEventListener('click',()=>{if(active||$('stormDone').hidden)return;active=true;storm.hidden=true;game.hidden=false;scene.classList.add('kraken-active');reset()});
repeat.addEventListener('click',()=>{if(phase!=='answer')return;attempt++;showSequence()});
$('krakenReplay').addEventListener('click',()=>{if(!active||phase!=='won')return;run++;reset()});
document.addEventListener('pointerdown',unlock,{passive:true});window.addEventListener('pagehide',e=>{if(!e.persisted){stop();audio?.close().catch(()=>{})}});
})();
