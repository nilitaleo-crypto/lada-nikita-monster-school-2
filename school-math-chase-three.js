/* Two shark-day math chases, with stable direction-specific action IDs for cooperative replay. */
(()=>{'use strict';
const $=id=>document.getElementById(id),scene=$('schoolScene'),intro=$('schoolArt'),start=$('mathChaseStart'),game=$('mathChase'),stones=$('chaseStones'),hero=$('chaseHeroWrap'),countNode=$('chaseCount'),end=$('chaseEnd'),status=$('chaseStatus'),splash=$('chaseSplash');
const PACK={"size":2828360,"count":19,"sha":"8cceab88e3e0897e757e4affa051d458aa1c074a36e05123d7506d6b22c938b0","assets":{"sea":{"offset":0,"size":1974172,"width":1672,"height":941},"katya":{"offset":1974172,"size":381914,"width":677,"height":769},"shark1":{"offset":2356086,"size":187430,"width":526,"height":309},"shark2":{"offset":2543516,"size":263586,"width":522,"height":439},"rock":{"offset":2807102,"size":21258,"width":186,"height":93}}};
const prefix='images/magic-school/daily/sharks/math-chase/',chunk=150000,online=new URLSearchParams(location.search).get('coop')==='1'&&parent!==window;
let reverse=false,count=0,active=false,assetState='idle',controller=null,assetUrls=[],disposed=false,gate=null,sound=null;const buttons=[],reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
const heightFor=n=>n%2===0?77:69;
const back=$('mathChaseRestart'),nextEscape=$('mathEscapeStart'),escape=$('mathEscape');
const style=document.createElement('style');style.textContent=`
.chase[data-reverse=true]{--hero-x:65%}
.chase[data-reverse=true] .hero-wrap{left:calc(var(--hero-x) + 5.5%)}
.chase[data-reverse=true] .hero-shadow{left:12%;right:28%}
.chase[data-reverse=true] .sea,.chase[data-reverse=true] .actor{scale:-1 1}
.chase[data-reverse=true] .shark-one{left:auto;right:-3%}
.chase[data-reverse=true] .shark-two{left:auto;right:-4%}
.chase[data-reverse=true] .shark-wrap img{animation-name:swim-back}
.chase[data-reverse=true] .chase-count,.chase[data-reverse=true] .game-end{right:auto;left:3%}
.chase[data-reverse=true] .chase-status{left:auto;right:2%}
@keyframes swim-back{50%{transform:translate(-5%,5%) rotate(-2deg)}}
@media(max-width:650px) and (orientation:portrait){
.chase[data-reverse=true] .hero-wrap{left:calc(var(--hero-x) + 7.5%)}
.chase[data-reverse=true] .shark-one{right:-5%}
.chase[data-reverse=true] .shark-two{right:-6%}
}
`;document.head.append(style);
const numberFor=n=>n===0?'':String(reverse?31-n:n);
function labelStones(){buttons.forEach((b,n)=>{const label=numberFor(n);b.id=reverse?'mathBackStone-'+(label||'start'):'mathStone-'+n;b.firstElementChild.textContent=label;b.setAttribute('aria-label',n===0?'Стартовый камень':'Камень '+label);b.classList.remove('nudge')});}
function showStatus(message,retry=false){status.replaceChildren();if(message)status.append(document.createTextNode(message));if(retry){const b=document.createElement('button');b.type='button';b.id='mathChaseRetry';b.className='chase-retry';b.dataset.tivvigLocalAudio='';b.textContent='Повторить';b.addEventListener('click',loadArt);status.append(b)}}
async function loadArt(){if(assetState==='loading'||assetState==='ready'||disposed)return;assetState='loading';controller=new AbortController();const signal=controller.signal;showStatus('Загружаем море…');const urls=[];
 try{const bytes=new Uint8Array(PACK.size);for(let first=0;first<PACK.count;first+=4){const group=await Promise.all(Array.from({length:Math.min(4,PACK.count-first)},async(_,j)=>{const i=first+j,r=await fetch(prefix+'part-'+String(i).padStart(2,'0')+'.bin?v=1',{signal});if(!r.ok)throw Error('Part '+i);const a=new Uint8Array(await r.arrayBuffer());if(a.length!==Math.min(chunk,PACK.size-i*chunk))throw Error('Part length '+i);return a}));group.forEach((a,j)=>bytes.set(a,(first+j)*chunk))}
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');if(hash!==PACK.sha)throw Error('Asset checksum');const loaded={};for(const [key,a] of Object.entries(PACK.assets)){if(signal.aborted)throw Error('Cancelled');const url=URL.createObjectURL(new Blob([bytes.subarray(a.offset,a.offset+a.size)],{type:'image/webp'}));urls.push(url);const probe=new Image();probe.src=url;await probe.decode();if(probe.naturalWidth!==a.width||probe.naturalHeight!==a.height)throw Error('Unexpected '+key+' size');loaded[key]=url}
 if(disposed||signal.aborted)throw Error('Cancelled');assetUrls=urls;for(const [key,id] of [['sea','chaseSea'],['katya','chaseHero'],['shark1','chaseShark1'],['shark2','chaseShark2']]){const im=$(id);im.src=loaded[key];im.hidden=false}game.style.setProperty('--rock-image','url("'+loaded.rock+'")');assetState='ready';showStatus('');game.dataset.assets='ready';syncEscapeArt();
 }catch(e){for(const url of urls)URL.revokeObjectURL(url);controller.abort();if(disposed)return;assetState='error';game.dataset.assets='error';showStatus('Не удалось загрузить море.',true);syncEscapeArt();console.warn('Math chase:',e)}
}
function unlockSound(e){if(!e.isTrusted)return;try{const Audio=window.AudioContext||window.webkitAudioContext;if(Audio){sound??=new Audio();sound.resume().catch(()=>{})}}catch{}}
function soundStep(){if(!sound||sound.state!=='running')return;try{const t=sound.currentTime,osc=sound.createOscillator(),gain=sound.createGain();osc.type='sine';osc.frequency.setValueAtTime(count===30?660:400+count*7,t);osc.frequency.exponentialRampToValueAtTime(count===30?990:520+count*7,t+.12);gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.12,t+.02);gain.gain.exponentialRampToValueAtTime(.0001,t+.18);osc.connect(gain).connect(sound.destination);osc.start(t);osc.stop(t+.2)}catch{}}
function animate(node,frames,options){if(reduceMotion.matches||!node?.animate)return;node.getAnimations?.().forEach(a=>a.cancel());node.animate(frames,options)}
function jump(){animate($('chaseHero'),[{transform:reverse?'translate(0,0) rotate(2deg)':'translate(0,0) rotate(-2deg)'},{transform:reverse?'translate(-16%,-19%) rotate(-4deg)':'translate(16%,-19%) rotate(4deg)',offset:.45},{transform:'translate(0,0) rotate(0deg)'}],{duration:380,easing:'ease-in-out'});animate(splash,[{opacity:0,transform:'translate(-50%,-50%) scale(.5)'},{opacity:.9,offset:.35},{opacity:0,transform:'translate(-50%,-50%) scale(1.6)'}],{duration:440,delay:190});for(const n of game.querySelectorAll('.shark-wrap'))animate(n,[{transform:'translateX(0)'},{transform:reverse?'translateX(-6%)':'translateX(6%)',offset:.5},{transform:'translateX(0)'}],{duration:420,easing:'ease-in-out'})}
for(let n=0;n<=30;n++){const b=document.createElement('button');b.type='button';b.id='mathStone-'+n;b.className='stone';b.setAttribute('aria-label',n===0?'Стартовый камень':'Камень '+n);const label=document.createElement('span');label.textContent=n===0?'':String(n);b.append(label);b.addEventListener('click',()=>step(n));stones.append(b);buttons.push(b)}
function draw(){game.dataset.reverse=String(reverse);game.dataset.count=String(reverse?(count===0?30:31-count):count);game.dataset.complete=String(count===30);const compact=matchMedia('(max-width:650px) and (orientation:portrait)').matches,maxAhead=compact?3:4;
 buttons.forEach((b,n)=>{const delta=n-count,visible=delta>=-2&&delta<=maxAhead;b.style.left='calc(var(--hero-x) + '+(reverse?-delta:delta)+' * var(--stone-step))';b.style.top=heightFor(n)+'%';b.dataset.visible=String(visible);b.dataset.passed=String(n<count);b.dataset.next=String(n===count+1&&count<30);b.dataset.finish=String(n===30&&count===30);b.tabIndex=n===count+1&&count<30?0:-1;b.setAttribute('aria-hidden',String(!visible));if(n===count+1&&count<30)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
 hero.style.top=(heightFor(count)-2)+'%';game.style.setProperty('--splash-y',heightFor(count)+'%');countNode.innerHTML=reverse?String(count===0?30:31-count)+' <small>→ 1</small>':String(count)+' <small>/ 30</small>';end.hidden=count!==30;back.textContent=reverse?'Ещё раз':'Обратно!';nextEscape.hidden=!(reverse&&count===30);
}
function step(n){if(!active||count===30)return;if(n!==count+1){if(n>count+1){const next=buttons[count+1];next.classList.remove('nudge');void next.offsetWidth;next.classList.add('nudge')}return}count=n;draw();jump();soundStep()}
function begin(){if(active||scene.dataset.state!=='ready'||(online&&!window.__tivvigWorldBridgeStarted))return;active=true;start.hidden=true;intro.hidden=true;scene.classList.add('in-chase');game.hidden=false;game.classList.add('no-motion');count=0;draw();void game.offsetWidth;game.classList.remove('no-motion');loadArt()}
function resetChase(){game.classList.add('no-motion');for(const node of [$('chaseHero'),splash,...game.querySelectorAll('.shark-wrap')])node.getAnimations?.().forEach(a=>a.cancel());count=0;labelStones();game.setAttribute('aria-label',reverse?'Погоня по камням: обратный счёт от 30 до 1':'Погоня по камням: счёт до тридцати');draw();void game.offsetWidth;game.classList.remove('no-motion')}
function restart(){if(!active||count!==30)return;if(!reverse)reverse=true;resetChase()}
function gateStart(){if(active||disposed)return;if(scene.dataset.state==='ready'){if(assetState==='idle')loadArt();if(!online||window.__tivvigWorldBridgeStarted){start.hidden=false;start.disabled=false;clearInterval(gate);gate=null}}}
start.addEventListener('click',begin);$('mathChaseRestart').addEventListener('click',restart);document.addEventListener('pointerdown',unlockSound,{passive:true});window.addEventListener('resize',()=>{if(active)draw();if(escapeActive)syncEscape()});
const observer=new MutationObserver(gateStart);observer.observe(scene,{attributes:true,attributeFilter:['data-state']});gate=setInterval(gateStart,150);gateStart();

/* Third chase: the forest-vampire path and arithmetic mechanic, with a forgiving shark pursuit. */
const escStyle=document.createElement('style');escStyle.textContent=`
.escape-scene{position:absolute;inset:0;overflow:hidden;isolation:isolate;font-family:Arial,sans-serif;background:linear-gradient(#76c7f4 0 30%,#1593b4 30%,#096987 100%);--jaw:1;--cry:1}
.escape-sea{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;z-index:-2}
.escape-path-rock{position:absolute;width:8.8%;aspect-ratio:2;transform:translate(-50%,-50%);background:var(--rock-image,radial-gradient(ellipse,#c6bdad,#727d87));background-size:100% 100%;pointer-events:none;z-index:1}
.escape-path-rock[data-goal=true]{filter:drop-shadow(0 0 7px #ffe399)}
.escape-figure{position:absolute;transform:translate(-50%,-100%);transition:left .6s ease,top .6s ease,width .5s ease;pointer-events:none;z-index:3}
.escape-figure img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none;user-select:none}
.escape-katya{width:20%;aspect-ratio:677/769;z-index:5}
.escape-shark{width:24%;aspect-ratio:526/309;z-index:4}
.escape-shark2{width:20%;aspect-ratio:522/439;z-index:2;opacity:.96}
.escape-scene[data-transformed=true] .escape-katya{aspect-ratio:3/4}
.escape-scene[data-transformed=true] .escape-shark,.escape-scene[data-transformed=true] .escape-shark2{aspect-ratio:4/3}
.escape-scene[data-transformed=true] .escape-shark img,.escape-scene[data-transformed=true] .escape-shark2 img{transform:scaleY(var(--jaw));transform-origin:50% 75%;transition:transform .45s ease}
.escape-scene[data-transformed=true] .escape-katya .escape-base{animation:escape-tremble .27s ease-in-out infinite}
.escape-scene[data-transformed=true] .escape-shark{width:29%}
.escape-question{position:absolute;z-index:8;top:3%;left:50%;transform:translateX(-50%);display:grid;justify-items:center;gap:clamp(4px,1cqw,12px);width:94%}
.escape-equation{color:#fff9e5;font:900 clamp(30px,6cqw,78px)/1.08 Arial,sans-serif;text-shadow:0 2px 4px #153653,0 0 9px #153653;white-space:nowrap}
.escape-choices{display:flex;justify-content:center;gap:clamp(5px,2cqw,24px)}
.escape-answer{width:clamp(55px,12cqw,144px);aspect-ratio:1.8;min-height:44px;border:0;border-radius:40%;background:var(--rock-image,radial-gradient(ellipse,#e1d1b8,#87949a));background-size:100% 100%;color:#25213b;font:900 clamp(25px,4.8cqw,62px)/1 Arial,sans-serif;text-shadow:0 1px 1px #f5f0e9;cursor:pointer}
.escape-answer:disabled{opacity:.48;filter:saturate(.45)}
.escape-answer:focus-visible,.escape-done button:focus-visible{outline:3px solid #ffe7a1;outline-offset:3px}
.escape-progress{position:absolute;top:3%;right:2%;z-index:7;color:white;font:bold clamp(12px,2cqw,24px) Arial,sans-serif;text-shadow:0 2px 4px #153653}
.escape-flash{position:absolute;inset:0;background:radial-gradient(ellipse,#fff7d480,transparent 70%);opacity:0;z-index:6;pointer-events:none}
.escape-scene[data-flash=true] .escape-flash{animation:escape-flash .7s ease-out}
.escape-done{position:absolute;z-index:9;top:7%;left:50%;transform:translateX(-50%);display:grid;justify-items:center;gap:8px;color:#fff9e5;text-shadow:0 2px 5px #153653;font:bold clamp(23px,4cqw,48px) Arial,sans-serif;text-align:center;white-space:nowrap}
.escape-done button,.escape-load button{background:#f8deaa;color:#382640;font:bold clamp(16px,2.2cqw,28px) Arial,sans-serif;border-radius:12px;border:1px solid #fff1c6}
.escape-load{position:absolute;z-index:10;bottom:2%;left:2%;color:white;text-shadow:0 1px 4px #153653;font:14px Arial,sans-serif}
.escape-scene.no-motion .escape-figure{transition:none}
@keyframes escape-tremble{25%{transform:rotate(-1.5deg)}75%{transform:rotate(1.5deg)}}
@keyframes escape-flash{0%{opacity:0}25%{opacity:1}100%{opacity:0}}
@media(max-width:650px) and (orientation:portrait){.escape-katya{width:26%}.escape-shark{width:27%}.escape-scene[data-transformed=true] .escape-shark{width:32%}.escape-shark2{width:22%}.escape-path-rock{width:10%}.escape-question{top:5%}.escape-progress{top:1%;right:2%}.escape-equation{font-size:clamp(30px,8cqw,55px)}.escape-answer{width:clamp(58px,17cqw,100px);font-size:clamp(27px,6cqw,42px)}}
@media(prefers-reduced-motion:reduce){.escape-scene *{transition:none!important;animation:none!important}}
`;document.head.append(escStyle);
const ep=$('escapePath'),eq=$('escapeEquation'),choices=$('escapeChoices'),progress=$('escapeProgress'),done=$('escapeDone'),kat=$('escapeKatya'),shark=$('escapeShark'),other=$('escapeShark2'),escapeLoad=$('escapeLoad');
const P=Array.from({length:11},(_,i)=>({x:30+i*5.8,y:84-i*2.4+(i%2?-2:0)}));
P.forEach((p,i)=>{const r=document.createElement('i');r.className='escape-path-rock';r.style.left=p.x+'%';r.style.top=p.y+'%';r.dataset.goal=String(i===10);ep.append(r)});
let escapeActive=false,round=0,run=0,mistakes=0,tasks=[],locked=false,finished=false;
const transformedModels=[
 ['escapeKatyaImg','chaseHero','katya-transformed.webp'],
 ['escapeSharkImg','chaseShark1','shark1-transformed.webp'],
 ['escapeShark2Img','chaseShark2','shark2-transformed.webp']
];
const transformedCache=transformedModels.map(([, ,file])=>{const im=new Image();im.src=prefix+file+'?v=1';return im});
function syncModels(){
 for(let i=0;i<transformedModels.length;i++){
  const [target,source]=transformedModels[i],im=$(target),src=round>=5?transformedCache[i].src:$(source).getAttribute('src');
  if(src){if(im.getAttribute('src')!==src)im.src=src;im.hidden=false}
 }
}
const seed=new URLSearchParams(location.search).get('seed')||'shark-math';
function makeTasks(runNo){
 let state=2166136261;for(const ch of seed+':'+runNo)state=Math.imul(state^ch.charCodeAt(0),16777619)>>>0;if(!state)state=1;
 const rnd=()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return(state>>>0)/4294967296},rand=n=>Math.floor(rnd()*n),used=new Set(),out=[];
 for(let i=0;i<10;i++){let a,b,op,result,sig;do{if(i%2===0){a=1+rand(9);b=1+rand(10-a);op='+';result=a+b}else{a=2+rand(9);b=1+rand(a);op='−';result=a-b}sig=a+op+b}while(used.has(sig));used.add(sig);
 const opts=[result];const pool=[result-1,result+1,result-2,result+2,result-3,result+3].filter(n=>n>=0&&n<=10);while(opts.length<3)opts.push(pool.splice(rand(pool.length),1)[0]);for(let j=opts.length-1;j>0;j--){const k=rand(j+1);[opts[j],opts[k]]=[opts[k],opts[j]]}out.push({a,b,op,result,opts});}
 return out;
}
function syncEscapeArt(){
 const seaSrc=$('chaseSea').getAttribute('src');if(seaSrc){$('escapeSea').src=seaSrc;$('escapeSea').hidden=false}syncModels();
 const rock=game.style.getPropertyValue('--rock-image');if(rock)escape.style.setProperty('--rock-image',rock);
 escapeLoad.hidden=assetState==='ready';$('escapeLoadText').textContent=assetState==='error'?'Не удалось загрузить море.':'Загружаем море…';$('escapeArtRetry').hidden=assetState!=='error';
}
function at(node,x,y){node.style.left=x+'%';node.style.top=y+'%'}
function syncEscape(){
 const p=P[round],compact=matchMedia('(max-width:650px) and (orientation:portrait)').matches;const gap=(compact?33:30)-mistakes*1.5;at(kat,p.x-2.5,p.y-2);at(shark,Math.max(-4,p.x-gap),p.y-3);at(other,Math.max(-4,p.x-gap-11),p.y+3);
 escape.dataset.round=String(round);escape.dataset.transformed=String(round>=5);escape.style.setProperty('--jaw',String(round<5?1:1+(round-5)*.025+Math.min(mistakes,3)*.012));syncModels();progress.textContent=round+' / 10';
}
function renderTask(){
 const task=tasks[round];if(!task)return;eq.textContent=task.a+' '+task.op+' '+task.b+' = ?';choices.replaceChildren();
 for(const value of task.opts){const b=document.createElement('button');b.type='button';b.className='escape-answer';b.id='escapeAnswer-'+run+'-'+round+'-'+value;b.textContent=String(value);b.setAttribute('aria-label','Ответ '+value);b.addEventListener('click',()=>answerEscape(value,b));choices.append(b)}
}
function escapeTone(correct,scream=false){
 if(!sound||sound.state!=='running')return;try{const t=sound.currentTime,o=sound.createOscillator(),g=sound.createGain();o.type=scream?'triangle':'sine';o.frequency.setValueAtTime(scream?790:correct?520:270,t);o.frequency.exponentialRampToValueAtTime(scream?490:correct?760:200,t+(scream?.33:.15));g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(scream?.10:.065,t+.025);g.gain.exponentialRampToValueAtTime(.0001,t+(scream?.4:.2));o.connect(g).connect(sound.destination);o.start(t);o.stop(t+(scream?.43:.22))}catch{}
}
function answerEscape(value,b){
 if(!escapeActive||locked||finished||b.disabled)return;locked=true;const correct=value===tasks[round].result;
 if(!correct){b.disabled=true;mistakes=Math.min(4,mistakes+1);syncEscape();escapeTone(false);animate(shark,[{filter:'brightness(1)'},{filter:'brightness(1.15)'},{filter:'brightness(1)'}],{duration:330});locked=false;return}
 round++;mistakes=Math.max(0,mistakes-1);syncEscape();escapeTone(true,round>=5&&round<10);
 if(round===5){escape.dataset.flash='false';void escape.offsetWidth;escape.dataset.flash='true'}
 animate(kat,[{translate:'0 0'},{translate:'0 -11%',offset:.48},{translate:'0 0'}],{duration:580,easing:'ease-out'});
 if(round===10){finished=true;$('escapeQuestion').hidden=true;done.hidden=false;return}
 renderTask();locked=false;
}
function resetEscape(){
 escape.classList.add('no-motion');round=0;mistakes=0;locked=false;finished=false;tasks=makeTasks(run);escape.dataset.flash='false';done.hidden=true;$('escapeQuestion').hidden=false;syncEscape();renderTask();void escape.offsetWidth;escape.classList.remove('no-motion');
}
function enterEscape(){if(escapeActive||!active||!reverse||count!==30)return;escapeActive=true;game.hidden=true;escape.hidden=false;resetEscape();syncEscapeArt();if(assetState==='idle'||assetState==='error')loadArt()}
nextEscape.addEventListener('click',enterEscape);
$('escapeReplay').addEventListener('click',()=>{if(!escapeActive||!finished)return;run++;resetEscape()});
$('escapeArtRetry').addEventListener('click',()=>{loadArt();syncEscapeArt()});

window.addEventListener('pagehide',e=>{if(e.persisted)return;disposed=true;clearInterval(gate);observer.disconnect();controller?.abort();for(const url of assetUrls)URL.revokeObjectURL(url);sound?.close().catch(()=>{})});
})();
