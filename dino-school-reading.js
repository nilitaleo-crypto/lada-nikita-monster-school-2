/* Mrs. Puhlis: ten deterministic, distinct cave-reading games.
   All task items are real buttons anchored to illustrated stones/petroglyphs.
   Co-op sends the identical button IDs to both devices; no drag-only controls. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),stage=$('caveStage'),zones=$('caveZones');
if(!stage||!zones||window.TivvigDinoReading)return;
const REWARD='tivvig_reward_dino_reading_v1';
const scenes=[
 {id:'hands',title:'1 · Говорящие ладони',rounds:[
  {word:'КОТ',icon:'cat',ok:1},{word:'ЛАПА',icon:'paw',ok:2},{word:'МАЛИНА',icon:'berry',ok:3}]},
 {id:'first',title:'2 · Тени первых звуков',rounds:[
  {sound:'Л',icons:['moon','burrow','horns'],ok:0},
  {sound:'Р',icons:['paw','horns','cat'],ok:1},
  {sound:'М',icons:['mountain','cat','mother'],ok:2}]},
 {id:'runes',title:'3 · Знаки в глубине скалы',rounds:[
  {sound:'НО',a:['НА','НО','РО','ЛА'],ok:1},
  {sound:'РА',a:['ЛА','РО','РА','МО'],ok:2},
  {sound:'ПА',a:['ПО','ПА','НО','РА'],ok:1}]},
 {id:'path',title:'4 · Следы маленького динозавра',rounds:[
  {icon:'burrow',a:['РА','ПА','НО'],order:[2,0],word:'НОРА'},
  {icon:'paw',a:['ПА','ЛА','РО'],order:[1,0],word:'ЛАПА'},
  {icon:'horns',a:['ГА','РО','НО'],order:[1,0],word:'РОГА'}]},
 {id:'restore',title:'5 · Трещины в древней надписи',rounds:[
  {missing:'Л_ПА',a:['А','О','У'],ok:0,word:'ЛАПА'},
  {missing:'Н_РА',a:['У','О','А'],ok:1,word:'НОРА'},
  {missing:'Л_НА',a:['А','О','У'],ok:2,word:'ЛУНА'}]},
 {id:'eggs',title:'6 · Чьи рисунки оживут?',rounds:[
  {word:'НОРА',icons:['burrow','paw','moon'],ok:0},
  {word:'ЛУНА',icons:['horns','moon','burrow'],ok:1},
  {word:'РОГА',icons:['paw','mountain','horns'],ok:2}]},
 {id:'paint',title:'7 · Две краски одного звука',rounds:[
  {sound:'Л',icons:['moon','horns','burrow','paw'],pair:[0,3]},
  {sound:'Р',icons:['hand','cat','horns','mother'],pair:[0,2]},
  {sound:'М',icons:['mother','moon','berry','paw'],pair:[0,2]}]},
 {id:'gates',title:'8 · Врата трёх пещер',rounds:[
  {icon:'mountain',a:['НОРА','ГОРА','ЛАПА'],ok:1},
  {icon:'burrow',a:['ГОРА','НОРА','РОГА'],ok:1},
  {icon:'paw',a:['РОГА','ЛУНА','ЛАПА'],ok:2}]},
 {id:'sentence',title:'9 · Камни короткой фразы',rounds:[
  {icon:'burrow',a:['НОРА','ТУТ'],order:[1,0],sentence:'ТУТ НОРА.'},
  {icon:'horns',a:['РОГА','ДИНО','У'],order:[2,1,0],sentence:'У ДИНО РОГА.'},
  {icon:'moon',a:['ЛУНА','ТАМ'],order:[1,0],sentence:'ТАМ ЛУНА.'}]},
 {id:'story',title:'10 · Первая история на стене',rounds:[
  {text:['ТУТ НОРА.','ТАМ ДИНО.'],question:'Что тут?',icons:['dino','burrow','horns'],ok:1},
  {text:['У ДИНО РОГА.','ДИНО ТУТ.'],question:'Что у дино?',icons:['paw','horns','moon'],ok:1},
  {text:['ЛУНА ТАМ.','ДИНО ТУТ.'],question:'Что там?',icons:['moon','burrow','dino'],ok:0}]}];
const art={
 paw:'<path d="M30 72Q12 61 19 43Q24 33 39 36Q53 33 59 46Q65 62 48 73Q38 81 30 72Z"/><ellipse cx="17" cy="29" rx="8" ry="12"/><ellipse cx="37" cy="20" rx="9" ry="13"/><ellipse cx="57" cy="26" rx="8" ry="12"/><ellipse cx="73" cy="38" rx="7" ry="10"/>',
 burrow:'<path d="M8 73Q8 30 47 25Q86 29 91 73Z" fill="none" stroke="currentColor" stroke-width="9"/><path d="M22 76Q25 39 48 42Q72 39 75 76Z" fill="currentColor"/><path d="M1 77h97" stroke="currentColor" stroke-width="7"/>',
 horns:'<path d="M19 72Q13 39 6 7Q27 26 36 50Q50 24 80 9Q69 42 64 72Z"/><path d="M30 77Q40 63 56 69L70 85H18Z"/>',
 moon:'<path d="M59 8Q23 27 31 63Q38 85 72 85Q34 104 17 68Q-2 24 59 8Z"/>',
 mountain:'<path d="M3 82L32 29L49 60L64 9L98 82Z"/><path d="M50 33L64 9L78 41L64 33Z" fill="#ebbd83" stroke="none"/>',
 cat:'<path d="M17 39L15 10L36 28L67 28L86 10L84 44Q92 75 70 85Q52 99 31 86Q9 72 17 39Z"/><ellipse cx="37" cy="56" rx="5" ry="7" fill="#f4ca8e" stroke="none"/><ellipse cx="65" cy="56" rx="5" ry="7" fill="#f4ca8e" stroke="none"/><path d="M44 74Q52 80 58 74M14 70L1 67M15 80L0 83M87 70L99 68M85 79L99 83" stroke="#f4ca8e" stroke-width="4" fill="none"/>',
 mother:'<circle cx="35" cy="23" r="15"/><path d="M20 45Q34 39 50 46L58 89H12Z"/><circle cx="74" cy="47" r="10"/><path d="M61 62Q77 55 89 65L95 93H60Z"/>',
 dino:'<path d="M1 65Q21 48 42 54Q53 15 69 12Q78 9 85 22Q90 37 81 42L68 43L63 56L81 67L96 67L95 76H77L59 64L54 84H44L42 68L28 67L17 84H8L14 62Z"/>',
 berry:'<circle cx="27" cy="45" r="14"/><circle cx="49" cy="37" r="14"/><circle cx="68" cy="49" r="14"/><circle cx="39" cy="60" r="14"/><circle cx="58" cy="69" r="14"/><path d="M44 19Q54 0 75 12Q64 21 44 19Q23 9 14 23Q27 27 44 19Z"/>',
 flower:'<circle cx="49" cy="48" r="11" fill="#efcc90"/><ellipse cx="49" cy="21" rx="12" ry="20"/><ellipse cx="49" cy="76" rx="12" ry="20"/><ellipse cx="22" cy="48" rx="20" ry="12"/><ellipse cx="76" cy="48" rx="20" ry="12"/><path d="M49 88V104M49 95Q29 80 20 97" stroke="currentColor" stroke-width="5" fill="none"/>'
};
const iconNames={paw:'лапа',burrow:'нора',horns:'рога',moon:'луна',mountain:'гора',cat:'кот',mother:'мама',dino:'динозавр',berry:'малина',flower:'роза',hand:'рука'};
const iconHtml=(name)=>window.TivvigCaveArt?.icons?.[name]?'<img class="paint-art" src="'+window.TivvigCaveArt.icons[name]+'" alt="" draggable="false">':'<svg viewBox="0 0 100 104" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" fill="currentColor">'+(art[name]||art.dino)+'</svg>';
let scene=0,round=0,solved=false,finished=false,picked=[],wrongCount=0,ctx=null;
const get=key=>{try{return localStorage.getItem(key)}catch{return null}};
const set=(key,value)=>{try{localStorage.setItem(key,value)}catch{}};
const rdata=()=>scenes[scene].rounds[round];
function audio(positive){try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
 if(!ctx)ctx=new Audio();if(ctx.state==='suspended')ctx.resume().catch(()=>{});
 const t=ctx.currentTime,osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='sine';
 osc.frequency.setValueAtTime(positive?540:220,t);osc.frequency.exponentialRampToValueAtTime(positive?790:145,t+.14);
 gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.035,t+.025);
 gain.gain.exponentialRampToValueAtTime(.0001,t+.21);osc.connect(gain);gain.connect(ctx.destination);osc.start(t);osc.stop(t+.23);
 }catch{}}
function speak(){const r=rdata();if(!r||!('speechSynthesis'in window))return;
 const sentence=scene===0?r.word:scene===1?'Первый звук '+r.sound:scene===2?'Найди слог '+r.sound:scene===3?'Собери слово '+r.word:scene===4?'Восстанови слово':scene===5?'Прочитай '+r.word:scene===6?'Найди два слова на звук '+r.sound:scene===7?'Найди слово по рисунку':scene===8?'Сложи короткую фразу':r.text.join(' ')+'. '+r.question;
 try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(sentence);u.lang='ru-RU';u.rate=.82;u.volume=.8;speechSynthesis.speak(u)}catch{}}
function coords(node,x,y,w,h){
 Object.assign(node.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'});
 return node;
}
function addButton(id,label,x,y,w,h,className,text,action,selected=false){
 const b=document.createElement('button');b.type='button';b.id='readingChoice'+id;b.className=className;
 b.setAttribute('aria-label',label);b.setAttribute('aria-pressed',String(selected));b.disabled=solved||finished;coords(b,x,y,w,h);
 if(className.includes('paint'))b.innerHTML=iconHtml(text);else b.textContent=text;
 b.addEventListener('click',action);zones.appendChild(b);return b;
}
function writing(text,x,y,w=45,h=11,extra=''){
 const s=document.createElement('span');s.className='cave-writing '+extra;s.textContent=text;coords(s,x,y,w,h);zones.appendChild(s);return s;
}
function label(text,x,y,w=55,h=8){
 const s=document.createElement('span');s.className='cave-label';s.textContent=text;coords(s,x,y,w,h);zones.appendChild(s);return s;
}
function fadedMark(mark,x,y){
 const s=document.createElement('span');s.className='soft-mark';s.textContent=mark;coords(s,x,y,9,8);zones.appendChild(s);
}
function mark(icon,x,y,w=13,h=16,idx=0,action=null,selected=false){
 if(typeof action==='function')return addButton(idx,iconNames[icon]||icon,x,y,w,h,'paint',icon,action,selected);
 const el=document.createElement('span');el.className='paint cave-painting';
 el.innerHTML=iconHtml(icon);coords(el,x,y,w,h);zones.appendChild(el);return el;
}
function choices(items,callback,{x=48,y=55,gap=19,w=15,h=12,cls='stone'}={}){
 items.forEach((item,i)=>addButton(i,String(item),x+i*gap,y,w,h,cls,String(item),()=>callback(i)));
}
function mood(type){
 const teacher=$('puhlis');
 teacher.dataset.mood=type||'neutral';
 // The full prehistoric outfit is part of the new character art. Keep the same model in all moods.
 teacher.classList.remove('react-good','react-wrong');
 if(type==='good'||type==='wrong'){void teacher.offsetWidth;teacher.classList.add('react-'+type)}
 $('caveFeedback').dataset.mood=type||'neutral';
}
function feedback(msg,type){$('caveFeedback').textContent=msg||'';mood(type)}
function resetMood(){feedback('','neutral')}
function wrong(hint){
 wrongCount++;
 feedback(hint||'Попробуй ещё раз','wrong');audio(false);
}
function clearProgress(){picked=[];wrongCount=0;solved=false;round=0;resetMood()}
function finishRound(){
 if(solved||finished)return;
 audio(true);picked=[];wrongCount=0;round++;
 if(round>=scenes[scene].rounds.length){
  solved=true;round=scenes[scene].rounds.length-1;paintScene();
  feedback('Отлично! Пещера готова.','good');
  $('caveNext').hidden=false;$('caveSkip').hidden=true;
 }else{paintScene();feedback('Верно!','good')}
}
function check(index,correct){
 if(solved||finished)return;
 if(index===correct){finishRound()}
 else wrong('Посмотри внимательнее');
}
function progressPrompt(msg){$('scenePrompt').textContent=msg}
function decorateCount(){
 let n=3;choices([1,2,3],i=>check(i+1,rdata().ok),{x:52,y:57,gap:19,w:13,h:15});
 mark(rdata().icon,80,35,14,17);writing(rdata().word,59,37,29,10,'written-small');
 progressPrompt('Сколько слогов в слове?');
}
function decorateFirst(){
 const r=rdata();writing(r.sound,64,37,24,14);
 r.icons.forEach((n,i)=>mark(n,50+i*19,59,16,22,i,()=>check(i,r.ok)));
 progressPrompt('Найди рисунок на '+r.sound);
}
function decorateRunes(){
 const r=rdata();writing(r.sound,66,35,23,15);
 choices(r.a,i=>check(i,r.ok),{x:43,y:57,gap:15.5,w:13.5,h:14});
 progressPrompt('Найди такой же слог');
}
function decoratePath(){
 const r=rdata(),pos=[[48,67],[61,60],[76,55]],choiceOrder=r.order;
 mark(r.icon,75,35,14,16);writing(picked.join('  ')+(picked.length?'  …':''),64,37,34,10,'written-small');
 r.a.forEach((syll,i)=>{
  addButton(i,'След '+syll,pos[i][0],pos[i][1],13,15,'stone',syll,()=>{
   if(solved)return;
   const expected=choiceOrder[picked.length];
   if(i===expected){picked.push(syll);audio(true);if(picked.length===choiceOrder.length)finishRound();else paintScene()}
   else {picked=[];paintScene();wrong('По какому следу идти сначала?')}
  },choiceOrder.slice(0,picked.length).includes(i));
 });
 progressPrompt('Пройди по слогам: '+r.word);
}
function decorateRestore(){
 const r=rdata();writing(r.missing,66,36,49,14);
 choices(r.a,i=>check(i,r.ok),{x:49,y:62,gap:18.5,w:15,h:16});
 progressPrompt('Какая буква пропала?');
}
function decorateEggs(){
 const r=rdata();writing(r.word,69,34,36,13,'written-small');
 r.icons.forEach((n,i)=>mark(n,49+i*19,63,16,19,i,()=>check(i,r.ok)));
 progressPrompt('Найди рисунок');
}
function decoratePaint(){
 const r=rdata();
 r.icons.forEach((n,i)=>mark(n,45+i*15,55,14,18,i,()=>{
  if(picked.includes(i))return;
  picked.push(i);audio(true);
  if(picked.length>=2){
   if(r.pair.every(x=>picked.includes(x)))finishRound();
   else{picked=[];paintScene();wrong('Нужны два рисунка на один звук')}
  }else {paintScene();feedback('Первый найден!','neutral')}
 },picked.includes(i)));
 writing(r.sound,72,35,20,14);
 progressPrompt('Два рисунка на '+r.sound);
}
function decorateGates(){
 const r=rdata();mark(r.icon,76,32,14,16);
 r.a.forEach((word,i)=>addButton(i,'Врата '+word,40+i*20.5,60,18,27,'stone door-word rockword',word,()=>check(i,r.ok)));
 progressPrompt('Открой нужные врата');
}
function decorateSentence(){
 const r=rdata();
 mark(r.icon,83,36,14,17);
 writing(picked.join('  ')+(picked.length?' …':''),64,37,51,12,'written-small');
 r.a.forEach((word,i)=>addButton(i,'Камень '+word,44+i*20.5,62,18,16,'stone rockword',word,()=>{
  const expected=r.order[picked.length];
  if(i===expected){picked.push(word);audio(true);if(picked.length===r.order.length)finishRound();else paintScene()}
  else{picked=[];paintScene();wrong('Попробуй собрать фразу по порядку')}
 },r.order.slice(0,picked.length).includes(i)));
 progressPrompt('Собери короткую фразу');
}
function decorateStory(){
 const r=rdata();writing(r.text[0],67,34,54,10,'story');writing(r.text[1],67,46,54,10,'story');
 r.icons.forEach((n,i)=>mark(n,48+i*20,70,15,16,i,()=>check(i,r.ok)));
 progressPrompt(r.question);
}
const painters={hands:decorateCount,first:decorateFirst,runes:decorateRunes,path:decoratePath,restore:decorateRestore,eggs:decorateEggs,paint:decoratePaint,gates:decorateGates,sentence:decorateSentence,story:decorateStory};
function paintScene(){
 stage.dataset.scene=String(scene);
 const backdrop=$('caveBackdrop'),src=window.TivvigCaveArt.url(scene);
 if(backdrop.getAttribute('src')!==src){
  backdrop.onerror=()=>{backdrop.onerror=null;backdrop.src=window.TivvigCaveArt.fallback(scene)};
  backdrop.src=src;
 }
 if(scene+1<scenes.length){const upcoming=new Image();upcoming.src=window.TivvigCaveArt.url(scene+1)}
 $('caveBackdrop').alt='Пещерный класс: '+scenes[scene].title;
 $('sceneCount').textContent=(scene+1)+' / '+scenes.length;
 $('sceneTitle').textContent=scenes[scene].title.replace(/^\d+ · /,'');
 $('caveFinal').hidden=true;
 $('caveNext').hidden=!solved;$('caveSkip').hidden=solved;
 zones.replaceChildren();
 painters[scenes[scene].id]();
 if(solved)feedback('Прочитано! Можно идти дальше.','good');
}
function grant(){
 set('tivvig_dino_reading_completed_v1','yes');
 if(window.TivvigRegistry?.unlockReward)window.TivvigRegistry.unlockReward(REWARD);
 else{set(REWARD,'unlocked');window.dispatchEvent(new CustomEvent('tivvig:reward-unlocked',{detail:{key:REWARD}}));window.dispatchEvent(new Event('tivvig-inventory-changed'))}
}
function next(){
 if(!solved||finished)return;
 if(scene>=scenes.length-1){
  finished=true;grant();zones.replaceChildren();$('scenePrompt').textContent='';
  $('sceneTitle').textContent='';$('caveFeedback').textContent='';
  $('caveFinal').hidden=false;$('caveNext').hidden=true;$('caveSkip').hidden=true;
  mood('good');return;
 }
 scene++;clearProgress();paintScene();dress();
}
function skip(){
 if(finished||solved)return;
 solved=true;paintScene();feedback('Переходим дальше','neutral');
 $('caveNext').hidden=false;$('caveSkip').hidden=true;
}
function restart(){scene=0;round=0;solved=false;finished=false;picked=[];wrongCount=0;resetMood();paintScene();dress()}
function dress(){try{window.TivvigWardrobe?.equip($('caveLada'))}catch{}}
$('caveSkip').addEventListener('click',skip);
$('caveNext').addEventListener('click',next);
$('caveRestart').addEventListener('click',restart);
$('caveSound').addEventListener('click',speak);
window.addEventListener('pageshow',dress);
window.addEventListener('tivvig-inventory-changed',dress);
window.addEventListener('tivvig-outfit-changed',dress);
window.TivvigDinoReading=Object.freeze({
 sceneCount:scenes.length,
 state:()=>({scene,round,solved,finished,picked:[...picked],reward:get(REWARD)}),
 task:()=>scenes[scene].rounds[round],
 sceneNames:scenes.map(s=>s.title),
 next,skip,restart
});
restart();
})();