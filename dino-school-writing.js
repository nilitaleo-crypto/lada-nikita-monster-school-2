/* One teacher-confirmed paper sheet per scene; no fake handwriting recognition.
   All state changes are synchronous and use stable scene-specific IDs for co-op replay. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),stage=$('writingStage'),art=$('writingArt'),friends=$('writingFriends');
if(!stage||window.TivvigDinoWriting)return;
const root='images/dino-school/',cave=root+'reading-hq/',reward='tivvig_reward_dino_writing_v1';
const sheets=[
 {title:'Следы в долине',prompt:'Проведи динозавров к яйцам.',bg:root+'dino-meadow-hq.webp',friend:root+'dino-green-dab.webp',kind:'trails'},
 {title:'Узоры на стене',prompt:'Обведи и продолжи узоры.',bg:cave+'room-03.webp',friend:'images/blue-cat.webp',kind:'patterns'},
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
const NS='http://www.w3.org/2000/svg';
function svg(tag,attrs={},parent){const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(parent)parent.append(e);return e}
function line(p,d,cls='mark'){return svg('path',{d,class:cls},p)}
function label(p,x,y,t,size=62){const e=svg('text',{x,y,'font-size':size,class:'sample'},p);e.textContent=t;return e}
function picture(parent,src,x,y,w,h,cls='paper-icon'){const e=document.createElement('img');e.className=cls;e.alt='';e.draggable=false;e.src=src;Object.assign(e.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'});parent.append(e);return e}
function friend(s,arrival){friends.replaceChildren();const im=picture(friends,s.friend,89,79,15,25,arrival?'arrive':'');im.alt='';}
function board(s){
 art.replaceChildren();
 const p=svg('svg',{viewBox:'0 0 1440 960',preserveAspectRatio:'none'},art);
 switch(s.kind){
 case 'trails':
  // Three illustrative trails; all six exact pencil paths are in the paper booklet.
  ['M500 525 C675 525 735 340 900 420 S1080 400 1190 290','M520 670 L655 575 L760 655 L880 500 L1010 540 L1190 300','M525 790 Q640 660 760 770 T1010 560 T1190 310'].forEach(d=>line(p,d,'guide'));
  picture(art,root+'dino-green-dab.webp',36,61,12,18);picture(art,root+'egg-speckled.svg',84,33,9,16);break;
 case 'patterns':
  ['M500 380 l55 -45 55 45 55 -45 55 45 55 -45 55 45','M500 490 Q545 430 590 490 T680 490 T770 490 T860 490','M500 600 h50 v-54 h50 v54 h50 v-54 h50 v54 h50'].forEach(d=>line(p,d));
  ['M880 380 l55 -45 55 45 55 -45 55 45','M875 490 Q920 430 965 490 T1055 490 T1145 490','M820 600 h50 v-54 h50 v54 h50 v-54 h50 v54 h50'].forEach(d=>line(p,d,'guide'));break;
 case 'hatch':{
  const defs=svg('defs',{},p);const shapes=['M605 320 C500 360 500 505 605 530 C710 505 710 360 605 320Z','M760 385 L800 330 900 345 945 420 910 525 790 525Z','M1130 320 L1230 405 1190 520 1070 520 1030 405Z'];
  shapes.forEach((d,i)=>{svg('path',{d,fill:'#efcb91',stroke:'#814d27','stroke-width':4,opacity:.94},p);const clip=svg('clipPath',{id:'hatch'+i},defs);svg('path',{d},clip);const g=svg('g',{'clip-path':'url(#hatch'+i+')'},p);for(let k=0;k<10;k++){const ds=i===0?'M'+(520+k*19)+' 300 v260':i===1?'M740 '+(320+k*22)+' h220':'M'+(960+k*33)+' 560 l155 -255';line(g,ds,'pigment')}});break;}
 case 'letters1':case 'letters2':{
  const chars=s.kind==='letters1'?'ЛМАОУ':'НПРКТ';[...chars].forEach((ch,i)=>{const x=535+(i%3)*250,y=420+Math.floor(i/3)*180;label(p,x,y,ch,108);line(p,'M'+(x-62)+' '+(y+20)+' h124','guide')});break;}
 case 'repair':
  ['Л_ПА','Н_РА','Г_РА','Л_НА'].forEach((v,i)=>label(p,700+(i%2)*380,405+Math.floor(i/2)*185,v,72));break;
 case 'eggs':
  picture(art,root+'egg-speckled.svg',52,52,11,19);picture(art,root+'egg-speckled.svg',75,52,11,19);
  line(p,'M515 680 H600 V585 H740 V680 H865 V565 H1040','guide');break;
 case 'maze':
  // A cave route motif, not the answer to the 17 x 23 printed maze.
  ['M550 355 H1140 V680 H550 V355','M650 355 V575 H850 V445 H1040 V610','M550 455 H600 M740 355 V455 M950 680 V540 H1140','M650 680 V635 H850 V680'].forEach(d=>line(p,d));
  picture(art,root+'dino-happy.webp',36,73,12,19);picture(art,root+'egg-speckled.svg',80,36,8,13);break;
 case 'stamps':{
  [620,960].forEach(x=>{for(let i=0;i<=6;i++){line(p,'M'+(x+i*32)+' 350 v192','guide');line(p,'M'+x+' '+(350+i*32)+' h192','guide')}});
  line(p,'M652 478 L716 382 780 478 652 478');line(p,'M992 478 L1056 382 1120 478 992 478','guide');break;}
 case 'words':
  ['ЛА-ПА','НО-РА','ЛУ-НА','РО-ГА','МА-МА'].forEach((word,i)=>label(p,870,345+i*78,word,53));break;
 }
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
 $('writingReaction').textContent=arrival?'Гм. Следующий лист.':reactions[sheet];
 $('writingDone').hidden=false;$('writingSkip').hidden=false;$('writingSound').hidden=false;$('writingFinal').hidden=true;
 // Scene-specific controls protect against a stale repeated action crossing into the next sheet.
 $('writingDone').dataset.sheet=String(sheet);$('writingSkip').dataset.sheet=String(sheet);
 $('writingDone').id='writingDone';$('writingSkip').id='writingSkip';
 friend(s,arrival);board(s);outfit();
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