/* One teacher-confirmed paper sheet per scene; no fake handwriting recognition.
   All state changes are synchronous and use stable scene-specific IDs for co-op replay. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),stage=$('writingStage'),art=$('writingArt'),friends=$('writingFriends');
if(!stage||window.TivvigDinoWriting)return;
const root='images/dino-school/',reward='tivvig_reward_dino_writing_v1';
const sheets=[
 {title:'Следы в долине',prompt:'Проведи динозавров к яйцам.',bg:root+'writing-hq/v3/room-01.webp',friend:root+'dino-green-dab.webp',kind:'trails'},
 {title:'Узоры на стене',prompt:'Обведи и продолжи узоры.',bg:root+'writing-hq/v3/room-02.webp',friend:'images/blue-cat.webp',kind:'patterns'},
 {title:'Каменные знаки',prompt:'Заштрихуй фигуры по образцу.',bg:root+'writing-hq/v3/room-03.webp',friend:root+'dino-pink.webp',kind:'hatch'},
 {title:'Знакомые буквы',prompt:'Обведи буквы и напиши сама.',bg:root+'writing-hq/v3/room-04.webp',friend:'images/rabbit-cutout.webp',kind:'letters1'},
 {title:'Новые буквы',prompt:'Обведи новые буквы. Напиши сама.',bg:root+'writing-hq/v3/room-05.webp',friend:root+'dino-blue.webp',kind:'letters2'},
 {title:'Сломанные письмена',prompt:'Дорисуй буквы. Вставь пропущенные.',bg:root+'writing-hq/v3/room-06.webp',friend:'images/monkey-cutout.webp',kind:'repair'},
 {title:'Спаси два яйца',prompt:'Найди две дороги к яйцам.',bg:root+'writing-hq/v3/room-07.webp',friend:root+'dino-orange.webp',kind:'eggs'},
 {title:'Большой лабиринт',prompt:'Проведи динозавра через лабиринт.',bg:root+'writing-hq/v3/room-08.webp',friend:root+'dino-purple.webp',kind:'maze'},
 {title:'Каменные печати',prompt:'Перерисуй знаки по клеточкам.',bg:root+'writing-hq/v3/room-09.webp',friend:root+'dino-green-shout.webp',kind:'stamps'},
 {title:'Послание из пещеры',prompt:'Прочитай и напиши слова без дефиса.',bg:root+'writing-hq/v3/room-10.webp',friend:'images/blue-cat.webp',kind:'words'}
];
let sheet=0,finished=false,completed=[],skipped=[],ctx=null,enabled=true;
function picture(parent,src,x,y,w,h,cls='paper-icon'){const e=document.createElement('img');e.className=cls;e.alt='';e.draggable=false;e.src=src;Object.assign(e.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'});parent.append(e);return e}
function friend(s,arrival){friends.replaceChildren();const im=picture(friends,s.friend,95,77,9,19,arrival?'arrive':'');im.alt='';}
// Paper carries the actual exercises. Screen art is a story illustration,
// never an approximate, programmatically drawn worksheet or maze.
// Original Ladaburg character assets, converted into aged wall-pigment portraits.
// The lesson illustration is already part of the background. No text or shape overlays.
const oldFriends=['images/blue-cat.webp','images/rabbit-cutout.webp','images/monkey-cutout.webp'];
function board(s){
 art.replaceChildren();
 const first=picture(art,oldFriends[sheet%oldFriends.length],7.5,25,11.5,25,'wall-friend');
 const second=picture(art,oldFriends[(sheet+1)%oldFriends.length],18.5,25.5,10.5,24,'wall-friend wall-friend-secondary');
 first.alt='';second.alt='';
}
function outfit(){try{window.TivvigWardrobe?.equip($('writingLada'))}catch{}}
function prime(){try{if(!ctx){const A=window.AudioContext||window.webkitAudioContext;if(A)ctx=new A()}if(ctx?.state==='suspended')ctx.resume().catch(()=>{})}catch{}}
function sound(){if(!enabled||!ctx||ctx.state!=='running')return;try{const t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type='triangle';o.frequency.setValueAtTime(330,t);o.frequency.exponentialRampToValueAtTime(205,t+.16);g.gain.setValueAtTime(.045,t);g.gain.exponentialRampToValueAtTime(.0001,t+.2);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+.21)}catch{}}
document.addEventListener('pointerdown',prime,{passive:true});document.addEventListener('keydown',prime);
function draw(arrival=false){
 const s=sheets[sheet];stage.dataset.sheet=String(sheet);stage.dataset.mood='angry';stage.dataset.finished=String(finished);
 const bg=$('writingBackdrop');if(bg.getAttribute('src')!==s.bg)bg.src=s.bg;
 $('writingTitle').textContent='Лист '+(sheet+1)+' · '+s.title;$('writingPrompt').textContent=s.prompt;
 $('writingCount').textContent=(sheet+1)+' / '+sheets.length;
 $('writingReaction').textContent='';
 $('writingDone').hidden=false;$('writingSkip').hidden=false;$('writingSound').hidden=false;$('writingFinal').hidden=true;
 // Scene-specific controls protect against a stale repeated action crossing into the next sheet.
 $('writingDone').dataset.sheet=String(sheet);$('writingSkip').dataset.sheet=String(sheet);
 $('writingDone').id='writingDone';$('writingSkip').id='writingSkip';
 friend(s,arrival);board(s);outfit();
 const teacher=stage.querySelector('.writing-teacher');if(teacher){teacher.classList.remove('stern-nod');if(arrival){void teacher.offsetWidth;teacher.classList.add('stern-nod')}}
 if(sheet+1<sheets.length){const im=new Image();im.src=sheets[sheet+1].bg}
}
function award(){if(window.TivvigRegistry?.unlockReward)window.TivvigRegistry.unlockReward(reward);else{try{localStorage.setItem(reward,'unlocked')}catch{}window.dispatchEvent(new CustomEvent('tivvig:reward-unlocked',{detail:{key:reward}}));window.dispatchEvent(new Event('tivvig-inventory-changed'))}}
function finish(){
 finished=true;stage.dataset.finished='true';stage.dataset.mood='angry';art.replaceChildren();friends.replaceChildren();
 board(sheets[sheet]);picture(friends,'images/rabbit-cutout.webp',30,81,10,20);picture(friends,'images/blue-cat.webp',94,81,10,20);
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