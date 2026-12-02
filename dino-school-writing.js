/* One teacher-confirmed paper sheet per scene; no fake handwriting recognition.
   All state changes are synchronous and use stable scene-specific IDs for co-op replay. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),stage=$('writingStage');
if(!stage||window.TivvigDinoWriting)return;
const root='images/dino-school/',reward='tivvig_reward_dino_writing_v1';
const sheets=[
 {title:'Следы в долине',prompt:'Проведи динозавров к яйцам.',bg:root+'writing-hq/v4/room-01.webp',kind:'trails'},
 {title:'Узоры на стене',prompt:'Обведи и продолжи узоры.',bg:root+'writing-hq/v4/room-02.webp',kind:'patterns'},
 {title:'Каменные знаки',prompt:'Заштрихуй фигуры по образцу.',bg:root+'writing-hq/v4/room-03.webp',kind:'hatch'},
 {title:'Знакомые буквы',prompt:'Обведи буквы и напиши сама.',bg:root+'writing-hq/v4/room-04.webp',kind:'letters1'},
 {title:'Новые буквы',prompt:'Обведи новые буквы. Напиши сама.',bg:root+'writing-hq/v4/room-05.webp',kind:'letters2'},
 {title:'Сломанные письмена',prompt:'Дорисуй буквы. Вставь пропущенные.',bg:root+'writing-hq/v4/room-06.webp',kind:'repair'},
 {title:'Спаси два яйца',prompt:'Найди две дороги к яйцам.',bg:root+'writing-hq/v4/room-07.webp',kind:'eggs'},
 {title:'Большой лабиринт',prompt:'Проведи динозавра через лабиринт.',bg:root+'writing-hq/v4/room-08.webp',kind:'maze'},
 {title:'Каменные печати',prompt:'Перерисуй знаки по клеточкам.',bg:root+'writing-hq/v4/room-09.webp',kind:'stamps'},
 {title:'Послание из пещеры',prompt:'Прочитай и напиши слова без дефиса.',bg:root+'writing-hq/v4/room-10.webp',kind:'words'}
];
let sheet=0,finished=false,completed=[],skipped=[],ctx=null,enabled=true;
// Illustrated backgrounds already contain the teacher, friends and exact scene art.
function outfit(){try{window.TivvigWardrobe?.equip($('writingLada'))}catch{}}
function prime(){try{if(!ctx){const A=window.AudioContext||window.webkitAudioContext;if(A)ctx=new A()}if(ctx?.state==='suspended')ctx.resume().catch(()=>{})}catch{}}
function sound(){if(!enabled||!ctx||ctx.state!=='running')return;try{const t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type='triangle';o.frequency.setValueAtTime(330,t);o.frequency.exponentialRampToValueAtTime(205,t+.16);g.gain.setValueAtTime(.045,t);g.gain.exponentialRampToValueAtTime(.0001,t+.2);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+.21)}catch{}}
document.addEventListener('pointerdown',prime,{passive:true});document.addEventListener('keydown',prime);
function draw(arrival=false){
 const s=sheets[sheet];stage.dataset.sheet=String(sheet);stage.dataset.mood='angry';stage.dataset.finished=String(finished);
 const bg=$('writingBackdrop');if(bg.getAttribute('src')!==s.bg)bg.src=s.bg;
 stage.style.setProperty('--scene-art',`url("${s.bg}")`);
 $('writingTitle').textContent='Лист '+(sheet+1)+' · '+s.title;$('writingPrompt').textContent=s.prompt;
 $('writingCount').textContent=(sheet+1)+' / '+sheets.length;
 $('writingReaction').textContent='';
 $('writingDone').hidden=false;$('writingSkip').hidden=false;$('writingSound').hidden=false;$('writingFinal').hidden=true;
 // Scene-specific controls protect against a stale repeated action crossing into the next sheet.
 $('writingDone').dataset.sheet=String(sheet);$('writingSkip').dataset.sheet=String(sheet);
 $('writingDone').id='writingDone';$('writingSkip').id='writingSkip';
 outfit();
 if(arrival&&stage.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)stage.animate([{opacity:.92},{opacity:1}],{duration:220});
 if(sheet+1<sheets.length){const im=new Image();im.src=sheets[sheet+1].bg}
}
function award(){if(window.TivvigRegistry?.unlockReward)window.TivvigRegistry.unlockReward(reward);else{try{localStorage.setItem(reward,'unlocked')}catch{}window.dispatchEvent(new CustomEvent('tivvig:reward-unlocked',{detail:{key:reward}}));window.dispatchEvent(new Event('tivvig-inventory-changed'))}}
function finish(){
 finished=true;stage.dataset.finished='true';stage.dataset.mood='angry';
 $('writingDone').hidden=true;$('writingSkip').hidden=true;$('writingSound').hidden=true;
 $('writingTitle').textContent='';$('writingPrompt').textContent='';$('writingReaction').textContent='';$('writingFinal').hidden=false;award();
}
function advance(skip=false){if(finished)return;(skip?skipped:completed).push(sheet);sound();if(sheet===sheets.length-1){finish();return}sheet++;draw(!skip)}
function restart(){sheet=0;finished=false;completed=[];skipped=[];draw()}
$('writingDone').addEventListener('click',()=>advance(false));$('writingSkip').addEventListener('click',()=>advance(true));$('writingRestart').addEventListener('click',restart);
$('writingSound').addEventListener('click',()=>{prime();enabled=true;sound()});
window.addEventListener('pageshow',outfit);window.addEventListener('tivvig-outfit-changed',outfit);window.addEventListener('tivvig-inventory-changed',outfit);
window.TivvigDinoWriting=Object.freeze({sheetCount:sheets.length,state:()=>({sheet,finished,completed:[...completed],skipped:[...skipped]}),sheets:()=>sheets.map(({title,bg,kind})=>({title,bg,kind})),restart});
restart();
})();