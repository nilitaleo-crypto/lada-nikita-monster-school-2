/* One teacher-confirmed paper sheet per scene; no fake handwriting recognition.
   All state changes are synchronous and use stable scene-specific IDs for co-op replay. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),stage=$('writingStage'),art=$('writingArt'),friends=$('writingFriends');
if(!stage||window.TivvigDinoWriting)return;
const root='images/dino-school/',cave=root+'reading-hq/',reward='tivvig_reward_dino_writing_v1';
const sheets=[
 {title:'Следы в долине',prompt:'Проведи динозавров к яйцам.',bg:root+'writing-hq/valley.webp',friend:root+'dino-green-dab.webp',kind:'trails'},
 {title:'Узоры на стене',prompt:'Обведи и продолжи узоры.',bg:root+'writing-hq/ornaments.webp',friend:'images/blue-cat.webp',kind:'patterns'},
 {title:'Каменные знаки',prompt:'Заштрихуй фигуры по образцу.',bg:cave+'room-05.webp',friend:root+'dino-pink.webp',kind:'hatch'},
 {title:'Знакомые буквы',prompt:'Обведи буквы и напиши сама.',bg:cave+'room-01.webp',friend:'images/rabbit-cutout.webp',kind:'letters1'},
 {title:'Новые буквы',prompt:'Обведи новые буквы. Напиши сама.',bg:cave+'room-04.webp',friend:root+'dino-blue.webp',kind:'letters2'},
 {title:'Сломанные письмена',prompt:'Дорисуй буквы. Вставь пропущенные.',bg:cave+'room-02.webp',friend:'images/monkey-cutout.webp',kind:'repair'},
 {title:'Спаси два яйца',prompt:'Найди две дороги к яйцам.',bg:root+'dino-eggs.webp',friend:root+'dino-orange.webp',kind:'eggs'},
 {title:'Большой лабиринт',prompt:'Проведи динозавра через лабиринт.',bg:cave+'room-08.webp',friend:root+'dino-purple.webp',kind:'maze'},
 {title:'Каменные печати',prompt:'Перерисуй знаки по клеточкам.',bg:cave+'room-07.webp',friend:root+'dino-green-shout.webp',kind:'stamps'},
 {title:'Послание из пещеры',prompt:'Прочитай и напиши слова без дефиса.',bg:cave+'room-10.webp',friend:'images/blue-cat.webp',kind:'words'}
];
const reactions=['Так. Начинай.','Не выходи за края.','Аккуратнее!','Следи за буквами.','Не торопись.','Исправь письмена.','Не наступай на стены.','Ищи выход.','Смотри на образец.','Последний лист.'];
let sheet=0,finished=false,completed=[],skipped=[],ctx=null,enabled=true;
function picture(parent,src,x,y,w,h,cls='paper-icon'){const e=document.createElement('img');e.className=cls;e.alt='';e.draggable=false;e.src=src;Object.assign(e.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'});parent.append(e);return e}
function friend(s,arrival){friends.replaceChildren();const im=picture(friends,s.friend,89,79,15,25,arrival?'arrive':'');im.alt='';}
// Paper carries the actual exercises. Screen art is a story illustration,
// never an approximate, programmatically drawn worksheet or maze.
function board(s){
 art.replaceChildren();
 if(s.kind==='hatch'){
  picture(art,root+'writing-hq/hatch.webp',65,44,62,35,'hatch-fresco');
  return;
 }
 const examples={
  letters1:['Л','М','А','О','У'],
  letters2:['Н','П','Р','К','Т'],
  repair:['Л_ПА','Н_РА','Г_РА','Л_НА'],
  words:['ЛА-ПА','НО-РА','ЛУ-НА','РО-ГА','МА-МА']
 }[s.kind];
 if(examples){
  const e=document.createElement('div');e.className='writing-inscription '+s.kind;
  examples.forEach(value=>{const word=document.createElement('span');word.textContent=value;e.append(word)});
  art.append(e);
 }
 // The first two scenes already contain the paths and ornaments in their
 // illustrated backgrounds. For the remaining paper-only maze and seal tasks,
 // the original scenery and animated companions carry the story.
}
function outfit(){try{window.TivvigWardrobe?.equip($('writingLada'))}catch{}}
function prime(){try{if(!ctx){const A=window.AudioContext||window.webkitAudioContext;if(A)ctx=new A()}if(ctx?.state==='suspended')ctx.resume().catch(()=>{})}catch{}}
function sound(){if(!enabled||!ctx||ctx.state!=='running')return;try{const t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type='triangle';o.frequency.setValueAtTime(330,t);o.frequency.exponentialRampToValueAtTime(205,t+.16);g.gain.setValueAtTime(.045,t);g.gain.exponentialRampToValueAtTime(.0001,t+.2);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+.21)}catch{}}
document.addEventListener('pointerdown',prime,{passive:true});document.addEventListener('keydown',prime);
function draw(arrival=false){
 const s=sheets[sheet];stage.dataset.sheet=String(sheet);stage.dataset.mood=arrival?'approved':'angry';stage.dataset.finished=String(finished);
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
 finished=true;stage.dataset.finished='true';stage.dataset.mood='approved';art.replaceChildren();friends.replaceChildren();
 picture(friends,'images/rabbit-cutout.webp',36,80,13,22);picture(friends,'images/blue-cat.webp',84,81,14,23);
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