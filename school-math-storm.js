/* Fourth shark-day game. Two real gates, deterministic comparison tasks, bounded pursuit. */
(()=>{'use strict';
const $=id=>document.getElementById(id),scene=$('schoolScene'),previous=$('mathEscape'),storm=$('mathStorm'),start=$('stormStart'),left=$('stormGateLeft'),right=$('stormGateRight'),kat=$('stormKatya'),s1=$('stormSharkOne'),s2=$('stormSharkTwo'),hero=$('stormKatyaImg'),sh1=$('stormSharkOneImg'),sh2=$('stormSharkTwoImg'),question=$('stormQuestion'),progress=$('stormProgress'),done=$('stormDone');
const path='images/magic-school/daily/sharks/math-chase/',assets=['katya-transformed.webp','shark1-transformed.webp','shark2-transformed.webp'].map(f=>path+f+'?v=1');
const monster=$('stormGateMonster'),monsterNames=['Крылатый король','Рыцарь со щитом','Двуглавая акула','Рогатый морской зверь','Акула-дракон','Акула с клешнями','Акулий лев','Молот в короне','Акула-осьминог','Дракон в доспехах'];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const style=document.createElement('style');style.textContent=`
.scene.storm-active{aspect-ratio:1672/941}
.storm-scene{position:absolute;inset:0;isolation:isolate;overflow:hidden;background:#092b41;font-family:Arial,sans-serif;--rain:.45;--danger:0}
.storm-sea,.storm-dark,.storm-rain,.storm-light,.storm-spray{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.storm-sea{object-fit:fill;z-index:-3}
.storm-dark{z-index:-2;background:linear-gradient(180deg,#040d2080,transparent 28%,transparent 68%,#00182945);transition:background .5s}
.storm-scene[data-phase=2] .storm-dark{background:linear-gradient(180deg,#160f4266,transparent 38%,#0e102f33)}
.storm-rain{z-index:7;opacity:var(--rain);background:repeating-linear-gradient(112deg,transparent 0 15px,#d1edff65 16px,transparent 17px 37px);background-size:190px 190px;animation:stormRain .48s linear infinite;mask-image:linear-gradient(#0009,#000)}
@keyframes stormRain{to{background-position:-65px 190px}}
.storm-light{z-index:9;opacity:0;background:radial-gradient(ellipse at 55% 0%,#d7eeff80,transparent 75%)}
.storm-scene[data-phase=2] .storm-rain{animation-duration:.29s}
.storm-spray{inset:auto 0 0;height:21%;z-index:6;opacity:.55;background:radial-gradient(ellipse at 12% 100%,#a3e7ff70,transparent 34%),radial-gradient(ellipse at 88% 100%,#d6f4ff80,transparent 36%);animation:stormSpray 2.1s ease-in-out infinite alternate}
@keyframes stormSpray{to{transform:translateY(-8%) scale(1.1);opacity:.85}}
.storm-question{position:absolute;left:50%;top:5%;transform:translateX(-50%);z-index:8;color:#fff5d7;text-shadow:0 2px 5px #00182c,0 0 12px #032b4c;font:900 clamp(19px,3.6cqw,49px)/1.1 Arial,sans-serif;white-space:nowrap}
.storm-progress{position:absolute;top:3%;right:2%;z-index:8;font:bold clamp(12px,1.9cqw,25px) Arial,sans-serif;color:#fff5d7;text-shadow:0 2px 4px #00182c}
.storm-gate{position:absolute;z-index:8;top:30%;width:22%;height:30%;min-height:44px;padding:0;border:0;box-shadow:none;border-radius:45% 45% 10% 10%;background:transparent;color:#fff4bf;text-shadow:0 3px 4px #0b1727,0 0 12px #ffe6a077;font:900 clamp(22px,5.1cqw,75px)/1 Arial,sans-serif;transform:translateX(-50%);cursor:pointer;touch-action:manipulation}
.storm-left{left:27.5%}.storm-right{left:78%}.storm-gate span{pointer-events:none;white-space:nowrap}
.storm-scene[data-revealing=true] .storm-gate span{visibility:hidden}
.storm-scene[data-revealing=true] .storm-gate{pointer-events:none}
.storm-gate-monster{position:absolute;top:51%;left:27.5%;width:29%;aspect-ratio:420/400;transform:translate(-50%,-50%);z-index:6;pointer-events:none;background-image:url('images/magic-school/daily/sharks/math-chase/storm-monsters.webp');background-size:500% 200%;background-repeat:no-repeat;filter:drop-shadow(0 5px 9px #001322) drop-shadow(0 0 12px #50c7e66b)}
.storm-gate-monster[data-enter=true]{animation:gateBeast 1.18s ease-in-out both}
@keyframes gateBeast{0%{opacity:0;transform:translate(-50%,-50%) scale(.2)}25%{opacity:1;transform:translate(-50%,-50%) scale(1.04)}48%{transform:translate(-50%,-44%) scale(1.1) rotate(-3deg)}72%{opacity:1;transform:translate(-50%,-47%) scale(1.04)}100%{opacity:0;transform:translate(-50%,-36%) scale(.65)}}
@media(max-width:650px) and (orientation:portrait){.storm-gate-monster{width:31%}}
@media(prefers-reduced-motion:reduce){.storm-gate-monster[data-enter=true]{animation:none!important}}
.storm-gate[data-wrong=true]{color:#ffbdb7;opacity:.65}
.storm-gate:focus-visible{outline:3px solid #fce5a4;outline-offset:3px}
.storm-gate:active{background:#e1f6ff18}
.storm-katya,.storm-shark{position:absolute;pointer-events:none;transform:translate(-50%,-100%);transition:left .35s ease,top .35s ease,width .35s ease;z-index:4}
.storm-katya{width:19%;aspect-ratio:3/4;left:50%;top:97%;z-index:5;filter:drop-shadow(0 4px 6px #001827)}
.storm-katya img,.storm-shark img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;user-select:none;pointer-events:none}
.storm-katya img{filter:brightness(.83) saturate(.92) drop-shadow(1px -1px 0 #bde8ff60)}
.storm-wet{position:absolute;inset:0;opacity:.54;pointer-events:none;mask-size:contain;mask-position:center;mask-repeat:no-repeat;background:radial-gradient(ellipse at 25% 28%,#e9faffb0 0 1%,transparent 2%),radial-gradient(ellipse at 70% 36%,#f0faffbb 0 1%,transparent 2%),radial-gradient(ellipse at 51% 63%,#c7eaff99 0 1%,transparent 2%),repeating-linear-gradient(105deg,transparent 0 18px,#d2f0ff44 19px,transparent 21px 37px);animation:stormWet 1s linear infinite}
@keyframes stormWet{to{background-position:0 34px}}
.storm-shark{width:25%;aspect-ratio:4/3;filter:drop-shadow(0 4px 7px #001523)}
.storm-one{left:12%;top:94%}.storm-two{left:89%;top:94%;z-index:3}
.storm-two img{scale:-1 1}
.storm-scene[data-phase=2] .storm-shark{width:29%}
.storm-scene[data-phase=2] .storm-katya img{animation:stormPanic .28s ease-in-out infinite alternate}
@keyframes stormPanic{to{transform:rotate(-2deg) translateY(-1%)}}
.storm-done{position:absolute;z-index:10;top:5%;left:50%;transform:translateX(-50%);display:grid;justify-items:center;gap:6px;color:#fff4cf;text-shadow:0 2px 5px #00182c;font:bold clamp(20px,3.8cqw,48px) Arial,sans-serif;white-space:nowrap}
.storm-done button{background:#f8deaa;color:#382640;border:1px solid #fff1c6;font:bold clamp(15px,2cqw,25px) Arial,sans-serif}
.storm-scene[data-finished=true] .storm-dark{background:radial-gradient(ellipse at 53% 44%,#fbd98e45,transparent 60%)}
.storm-scene[data-finished=true] .storm-rain{opacity:.13}
.storm-scene[data-finished=true] .storm-katya img{animation:none}
@media(max-width:650px) and (orientation:portrait){.scene.storm-active{aspect-ratio:1672/941}.storm-katya{width:21%}.storm-gate{font-size:clamp(18px,5.5cqw,34px)}.storm-question{font-size:clamp(18px,4.5cqw,30px)}}
@media(prefers-reduced-motion:reduce){.storm-scene *{animation:none!important;transition:none!important}.storm-rain{opacity:.2}}
`;document.head.append(style);
const preloads=[...assets,path+'storm-gates.webp',path+'storm-monsters.webp'].map(src=>{const im=new Image();im.src=src;return im});
hero.src=assets[0];$('stormWet').style.maskImage='url("'+assets[0]+'")';
const seed=new URLSearchParams(location.search).get('seed')||'tivvig-storm';
let active=false,step=0,run=0,errors=0,finished=false,tasks=[],audio=null,revealing=false,revealTimers=[],monsterOrder=[];
function monsterSequence(runNo){
 let n=2166136261;for(const c of seed+':gate-monsters:'+runNo)n=Math.imul(n^c.charCodeAt(0),16777619)>>>0;if(!n)n=1;
 const order=Array.from({length:10},(_,i)=>i);for(let i=9;i>0;i--){n^=n<<13;n^=n>>>17;n^=n<<5;const j=(n>>>0)%(i+1);[order[i],order[j]]=[order[j],order[i]]}return order
}
function cancelReveal(){revealTimers.forEach(clearTimeout);revealTimers=[];revealing=false;storm.dataset.revealing='false';monster.hidden=true;monster.dataset.enter='false'}
function after(ms,fn){revealTimers.push(setTimeout(fn,ms))}
function showMonster(i,id){monster.style.left=(i===0?27.5:78)+'%';monster.style.backgroundPosition=(id%5*25)+'% '+(id<5?0:100)+'%';monster.dataset.monster=String(id);monster.setAttribute('aria-label',monsterNames[id]);monster.hidden=false;monster.dataset.enter='false';void monster.offsetWidth;monster.dataset.enter='true';tone(true,true)}

function generate(runNo){
 let state=2166136261;for(const c of seed+':gates:'+runNo)state=Math.imul(state^c.charCodeAt(0),16777619)>>>0;if(!state)state=1;
 const rnd=()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return(state>>>0)/4294967296},rand=n=>Math.floor(rnd()*n),num=v=>({text:String(v),value:v}),expr=v=>{const plus=v>=2&&(v===10||rand(2)===0);if(plus){const a=1+rand(v-1);return{text:a+' + '+(v-a),value:v}}const a=v<10?v+1+rand(10-v):10;return{text:a+' − '+(a-v),value:v}};
 const out=[],seen=new Set(),sides=[0,1,0,1,1,0,1,0,0,1];for(let i=sides.length-1;i>0;i--){const j=rand(i+1);[sides[i],sides[j]]=[sides[j],sides[i]]}
 for(let i=0;i<10;i++){let a,b,key;do{let high=2+rand(9),low=rand(high);const hi=i<3?num(high):i<6?(i%2?num(high):expr(high)):expr(high);const lo=i<3?num(low):i<6?(i%2?expr(low):num(low)):expr(low);[a,b]=sides[i]?[lo,hi]:[hi,lo];key=a.text+'|'+b.text}while(seen.has(key));seen.add(key);out.push({a,b,correct:a.value>b.value?0:1})}return out
}
function unlock(e){if(!e.isTrusted)return;try{const A=window.AudioContext||window.webkitAudioContext;if(A){audio??=new A();audio.resume().catch(()=>{})}}catch{}}
function tone(ok,thunder=false){if(!audio||audio.state!=='running')return;try{const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();o.type=thunder?'triangle':'sine';o.frequency.setValueAtTime(thunder?105:ok?480:245,t);o.frequency.exponentialRampToValueAtTime(thunder?47:ok?680:170,t+.18);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(thunder?.075:.065,t+.03);g.gain.exponentialRampToValueAtTime(.0001,t+.28);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.3)}catch{}}
function animation(el,frames,opts){if(reduced.matches||!el.animate)return;el.getAnimations?.().forEach(a=>a.cancel());el.animate(frames,opts)}
function sync(){
 storm.dataset.step=String(step);storm.dataset.phase=step>=5?'2':'1';storm.dataset.finished=String(finished);storm.style.setProperty('--rain',step>=5?'.7':'.45');progress.textContent=step+' / 10';
 const closeness=Math.min(4,errors);s1.style.left=(12+closeness*3)+'%';s2.style.left=(89-closeness*3)+'%';
 const sources=step>=5?assets.slice(1):[$('chaseShark1').getAttribute('src')||assets[1],$('chaseShark2').getAttribute('src')||assets[2]];
 if(sh1.getAttribute('src')!==sources[0])sh1.src=sources[0];if(sh2.getAttribute('src')!==sources[1])sh2.src=sources[1];
}
function render(){
 sync();const q=tasks[step];if(!q)return;
 for(const [i,b,item] of [[0,left,q.a],[1,right,q.b]]){b.id='stormGate-'+run+'-'+step+'-'+i;b.firstElementChild.textContent=item.text;b.setAttribute('aria-label',item.text);b.disabled=false;b.dataset.wrong='false';b.hidden=false}
}
function reset(){
 cancelReveal();step=0;errors=0;finished=false;tasks=generate(run);monsterOrder=monsterSequence(run);question.hidden=false;progress.hidden=false;done.hidden=true;kat.style.left='50%';kat.style.top='97%';s1.style.top='94%';s2.style.top='94%';hero.style.scale='1 1';render()
}
function choose(i){
 if(!active||finished||revealing)return;const b=i===0?left:right;if(b.disabled)return;
 const q=tasks[step];if(i!==q.correct){b.dataset.wrong='true';b.disabled=true;errors=Math.min(4,errors+1);sync();tone(false);animation(s1,[{translate:'0 0'},{translate:'13% -6%',offset:.5},{translate:'0 0'}],{duration:430});return}
 revealing=true;storm.dataset.revealing='true';left.disabled=true;right.disabled=true;errors=Math.max(0,errors-1);
 const x=i===0?27.5:78,id=monsterOrder[step];hero.style.scale=i===0?'-1 1':'1 1';tone(true);
 // Accessibility settings change motion, not shared round timing.
 const arrival=540,ending=1740;
 animation(kat,[{left:'50%',top:'97%',scale:1},{left:x+'%',top:'63%',scale:.59,offset:.30},{left:x+'%',top:'64%',scale:.58,offset:.34},{left:'50%',top:'97%',scale:1.04,offset:.78},{left:'50%',top:'97%',scale:1}],{duration:ending,easing:'ease-in-out'});
 animation(b,[{background:'#fff6a500'},{background:'#fff6a55c',offset:.4},{background:'#fff6a500'}],{duration:500});
 after(arrival,()=>showMonster(i,id));
 after(ending,()=>{cancelReveal();step++;
  if(step===5)animation($('stormLight'),[{opacity:0},{opacity:.5,offset:.3},{opacity:0}],{duration:850});
  if(step===10){finished=true;sync();left.hidden=true;right.hidden=true;question.hidden=true;progress.hidden=true;done.hidden=false;hero.style.scale='1 1';s1.style.left='25%';s2.style.left='75%';return}
  render()
 });
}

start.addEventListener('click',()=>{if(active||$('escapeDone').hidden)return;active=true;previous.hidden=true;storm.hidden=false;scene.classList.add('storm-active');reset()});
left.addEventListener('click',()=>choose(0));right.addEventListener('click',()=>choose(1));$('stormReplay').addEventListener('click',()=>{if(!active||!finished)return;run++;reset()});
document.addEventListener('pointerdown',unlock,{passive:true});window.addEventListener('pagehide',e=>{if(!e.persisted){cancelReveal();audio?.close().catch(()=>{})}});
})();
