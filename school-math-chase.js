/* Two shark-day math chases, with stable direction-specific action IDs for cooperative replay. */
(()=>{'use strict';
const $=id=>document.getElementById(id),scene=$('schoolScene'),intro=$('schoolArt'),start=$('mathChaseStart'),game=$('mathChase'),stones=$('chaseStones'),hero=$('chaseHeroWrap'),countNode=$('chaseCount'),end=$('chaseEnd'),status=$('chaseStatus'),splash=$('chaseSplash');
const PACK={"size":2828360,"count":19,"sha":"8cceab88e3e0897e757e4affa051d458aa1c074a36e05123d7506d6b22c938b0","assets":{"sea":{"offset":0,"size":1974172,"width":1672,"height":941},"katya":{"offset":1974172,"size":381914,"width":677,"height":769},"shark1":{"offset":2356086,"size":187430,"width":526,"height":309},"shark2":{"offset":2543516,"size":263586,"width":522,"height":439},"rock":{"offset":2807102,"size":21258,"width":186,"height":93}}};
const prefix='images/magic-school/daily/sharks/math-chase/',chunk=150000,online=new URLSearchParams(location.search).get('coop')==='1'&&parent!==window;
let reverse=false,count=0,active=false,assetState='idle',controller=null,assetUrls=[],disposed=false,gate=null,sound=null;const buttons=[],reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
const heightFor=n=>n%2===0?77:69;
const back=document.createElement('button');back.type='button';back.id='mathChaseBack';back.textContent='Обратно!';end.prepend(back);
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
 if(disposed||signal.aborted)throw Error('Cancelled');assetUrls=urls;for(const [key,id] of [['sea','chaseSea'],['katya','chaseHero'],['shark1','chaseShark1'],['shark2','chaseShark2']]){const im=$(id);im.src=loaded[key];im.hidden=false}game.style.setProperty('--rock-image','url("'+loaded.rock+'")');assetState='ready';showStatus('');game.dataset.assets='ready';
 }catch(e){for(const url of urls)URL.revokeObjectURL(url);controller.abort();if(disposed)return;assetState='error';game.dataset.assets='error';showStatus('Не удалось загрузить море.',true);console.warn('Math chase:',e)}
}
function unlockSound(e){if(!e.isTrusted)return;try{const Audio=window.AudioContext||window.webkitAudioContext;if(Audio){sound??=new Audio();sound.resume().catch(()=>{})}}catch{}}
function soundStep(){if(!sound||sound.state!=='running')return;try{const t=sound.currentTime,osc=sound.createOscillator(),gain=sound.createGain();osc.type='sine';osc.frequency.setValueAtTime(count===30?660:400+count*7,t);osc.frequency.exponentialRampToValueAtTime(count===30?990:520+count*7,t+.12);gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.12,t+.02);gain.gain.exponentialRampToValueAtTime(.0001,t+.18);osc.connect(gain).connect(sound.destination);osc.start(t);osc.stop(t+.2)}catch{}}
function animate(node,frames,options){if(reduceMotion.matches||!node?.animate)return;node.getAnimations?.().forEach(a=>a.cancel());node.animate(frames,options)}
function jump(){animate($('chaseHero'),[{transform:reverse?'translate(0,0) rotate(2deg)':'translate(0,0) rotate(-2deg)'},{transform:reverse?'translate(-16%,-19%) rotate(-4deg)':'translate(16%,-19%) rotate(4deg)',offset:.45},{transform:'translate(0,0) rotate(0deg)'}],{duration:380,easing:'ease-in-out'});animate(splash,[{opacity:0,transform:'translate(-50%,-50%) scale(.5)'},{opacity:.9,offset:.35},{opacity:0,transform:'translate(-50%,-50%) scale(1.6)'}],{duration:440,delay:190});for(const n of game.querySelectorAll('.shark-wrap'))animate(n,[{transform:'translateX(0)'},{transform:reverse?'translateX(-6%)':'translateX(6%)',offset:.5},{transform:'translateX(0)'}],{duration:420,easing:'ease-in-out'})}
for(let n=0;n<=30;n++){const b=document.createElement('button');b.type='button';b.id='mathStone-'+n;b.className='stone';b.setAttribute('aria-label',n===0?'Стартовый камень':'Камень '+n);const label=document.createElement('span');label.textContent=n===0?'':String(n);b.append(label);b.addEventListener('click',()=>step(n));stones.append(b);buttons.push(b)}
function draw(){game.dataset.reverse=String(reverse);game.dataset.count=String(reverse?(count===0?30:31-count):count);game.dataset.complete=String(count===30);const compact=matchMedia('(max-width:650px) and (orientation:portrait)').matches,maxAhead=compact?3:4;
 buttons.forEach((b,n)=>{const delta=n-count,visible=delta>=-2&&delta<=maxAhead;b.style.left='calc(var(--hero-x) + '+(reverse?-delta:delta)+' * var(--stone-step))';b.style.top=heightFor(n)+'%';b.dataset.visible=String(visible);b.dataset.passed=String(n<count);b.dataset.next=String(n===count+1&&count<30);b.dataset.finish=String(n===30&&count===30);b.tabIndex=n===count+1&&count<30?0:-1;b.setAttribute('aria-hidden',String(!visible));if(n===count+1&&count<30)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
 hero.style.top=(heightFor(count)-2)+'%';game.style.setProperty('--splash-y',heightFor(count)+'%');countNode.innerHTML=reverse?String(count===0?30:31-count)+' <small>→ 1</small>':String(count)+' <small>/ 30</small>';end.hidden=count!==30;back.hidden=reverse;
}
function step(n){if(!active||count===30)return;if(n!==count+1){if(n>count+1){const next=buttons[count+1];next.classList.remove('nudge');void next.offsetWidth;next.classList.add('nudge')}return}count=n;draw();jump();soundStep()}
function begin(){if(active||scene.dataset.state!=='ready'||(online&&!window.__tivvigWorldBridgeStarted))return;active=true;start.hidden=true;intro.hidden=true;scene.classList.add('in-chase');game.hidden=false;game.classList.add('no-motion');count=0;draw();void game.offsetWidth;game.classList.remove('no-motion');loadArt()}
function resetChase(){game.classList.add('no-motion');for(const node of [$('chaseHero'),splash,...game.querySelectorAll('.shark-wrap')])node.getAnimations?.().forEach(a=>a.cancel());count=0;labelStones();game.setAttribute('aria-label',reverse?'Погоня по камням: обратный счёт от 30 до 1':'Погоня по камням: счёт до тридцати');draw();void game.offsetWidth;game.classList.remove('no-motion')}
function restart(){if(!active||count!==30)return;resetChase()}
function beginBack(){if(!active||reverse||count!==30)return;reverse=true;resetChase()}
back.addEventListener('click',beginBack);
function gateStart(){if(active||disposed)return;if(scene.dataset.state==='ready'){if(assetState==='idle')loadArt();if(!online||window.__tivvigWorldBridgeStarted){start.hidden=false;start.disabled=false;clearInterval(gate);gate=null}}}
start.addEventListener('click',begin);$('mathChaseRestart').addEventListener('click',restart);document.addEventListener('pointerdown',unlockSound,{passive:true});window.addEventListener('resize',()=>{if(active)draw()});
const observer=new MutationObserver(gateStart);observer.observe(scene,{attributes:true,attributeFilter:['data-state']});gate=setInterval(gateStart,150);gateStart();
window.addEventListener('pagehide',e=>{if(e.persisted)return;disposed=true;clearInterval(gate);observer.disconnect();controller?.abort();for(const url of assetUrls)URL.revokeObjectURL(url);sound?.close().catch(()=>{})});
})();
