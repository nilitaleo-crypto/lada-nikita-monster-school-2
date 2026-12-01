/* Тиввиг — математическая школа динозавров. Stable IDs and deterministic state:
   shared Firebase replay on tablet/PC can reconstruct every step from button clicks.
   11–20: counting/ordering only. Addition/subtraction/comparison: within 10. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),stage=$('stage'),zones=$('zones');
if(!stage||!zones||window.TivvigDinoMath)return;
const asset='images/dino-school/';
const dinos=['dino-green-dab','dino-orange','dino-blue','dino-green-shout','dino-gray','dino-purple','dino-pink','dino-red-wings','dino-spino','dino-happy'];
const scenes=[
 {bg:'dino-meadow',title:'Сосчитай всех двадцать маленьких динозавров!',baked:false},
 {bg:'dino-compare',title:'Слева 8, справа 6. Какой знак на камне?',baked:true},
 {bg:'dino-bridge',title:'Помоги восстановить каменную тропу: найди 14',baked:true},
 {bg:'dino-berries',title:'Загляни в обе корзины с ягодами',baked:true},
 {bg:'dino-cave',title:'По тропе убежали три динозавра. Найди их следы',baked:true},
 {bg:'dino-eggs',title:'В гнёздах 3 и 5 яиц. Какой знак подходит?',baked:true},
 {bg:'dino-runaways',title:'Семь малышей играют. Отправь двух за куст!',baked:false},
 {bg:'dino-parade',title:'Парад: проверь обе команды по пять динозавров',baked:true}
];
const spots20=Array.from({length:20},(_,i)=>({x:34+(i%5)*12.65+(Math.floor(i/5)%2)*.65,y:42+Math.floor(i/5)*11.4+(i%2)*.3}));
const spots7=[{x:39,y:60},{x:50,y:59},{x:61,y:60},{x:73,y:60},{x:45,y:77},{x:57,y:77},{x:70,y:77}];
let lesson=0,sub=0,solved=false,seen=new Set(),picked=new Set(),wrongKey='',finished=false;
const clip=(v,a,b)=>Math.max(a,Math.min(b,v));
const audioUrls=[
 'https://sfxmint.com/dl/dinosaur-roar-03.mp3', // CC0 kids cartoon roar
 'https://sfxmint.com/dl/dinosaur-roar-08.mp3', // CC0 short wet snarl
 'https://sfxmint.com/dl/dinosaur-roar-09.mp3', // CC0 snort
 'https://sfxmint.com/dl/cartoon-squeak-04.mp3'  // CC0 short squeak
];
let audioContext=null,audioEnabled=true,audioReady=false,soundButtonUsed=false,voiceTick=0;
const audioPool=audioUrls.map(url=>{const a=new Audio();a.preload='none';a.src=url;return a});
function unlockAudio(){
 try{
  if(!audioContext)audioContext=new (window.AudioContext||window.webkitAudioContext)();
  if(audioContext.state==='suspended')audioContext.resume().catch(()=>{});
  audioReady=true;
 }catch{}
}
// An actual user touch on EACH device is necessary for iPad Safari audio.
// The Firebase room mirrors clicks, but mirrored clicks alone cannot unlock audio.
window.addEventListener('pointerdown',e=>{if(e.isTrusted)unlockAudio()},{capture:true,passive:true});
function fallbackChirp(index=0){
 if(!audioContext||audioContext.state!=='running'||!audioEnabled)return;
 try{
  const t=audioContext.currentTime,osc=audioContext.createOscillator(),gain=audioContext.createGain();
  osc.type=index%2?'triangle':'sawtooth';
  osc.frequency.setValueAtTime(index%3===0?195:460,t);
  osc.frequency.exponentialRampToValueAtTime(index%3===0?72:210,t+.2);
  gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.10,t+.02);gain.gain.exponentialRampToValueAtTime(.0001,t+.28);
  osc.connect(gain);gain.connect(audioContext.destination);osc.start(t);osc.stop(t+.3);
 }catch{}
}
function dinoVoice(index=0){
 if(!audioEnabled)return;
 const kind=Math.abs(index)%4;
 try{
  const base=audioPool[kind],clipAudio=base.cloneNode();
  clipAudio.volume=kind===0?.22:kind===3?.22:.14;
  clipAudio.playbackRate=kind===0?clip(1.18+(index%5)*.12,.8,1.9):kind===1?1.42:kind===2?1.06:1.0;
  const p=clipAudio.play();if(p&&p.catch)p.catch(()=>fallbackChirp(index));
 }catch{fallbackChirp(index)}
}
function tapSound(){fallbackChirp(++voiceTick)}
function dress(){try{window.TivvigWardrobe?.equip($('ladaWrap'))}catch{}}
function feedback(text){$('sceneFeedback').textContent=text||''}
function pt(el,x,y,w,h){el.style.left=x+'%';el.style.top=y+'%';el.style.width=w+'%';el.style.height=h+'%';return el}
function zone(id,x,y,w,h,label,fn,cls='hotspot'){
 const b=document.createElement('button');b.id=id;b.type='button';b.className=cls;
 b.setAttribute('aria-label',label);b.title='';pt(b,x,y,w,h);b.addEventListener('click',fn);zones.append(b);return b;
}
function stamp(id,x,y,text,cls='stamp'){
 const el=document.createElement('span');el.id=id;el.className=cls;el.textContent=String(text);pt(el,x,y,9,12);zones.append(el);return el;
}
function sparkle(id,x,y){const el=stamp(id,x,y,'✦','sparkle');el.setAttribute('aria-hidden','true')}
function win(message){if(solved)return;solved=true;feedback(message||'Отлично!');
 $('dinoNext').hidden=false;$('dinoSkip').hidden=true;dinoVoice(lesson);}
function fail(id,message){wrongKey=id;feedback(message||'Попробуй ещё раз.');dinoVoice(2);const el=$(id);
 if(el){el.classList.remove('is-wrong');void el.offsetWidth;el.classList.add('is-wrong')}
}
function resetScene(){sub=0;solved=false;seen.clear();picked.clear();wrongKey='';feedback('')}
function draw(){
 const scene=scenes[lesson];stage.dataset.lesson=String(lesson);stage.dataset.baked=scene.baked?'true':'false';
 $('bg').src=asset+scene.bg+'.webp';$('bg').alt=scene.title;
 $('prompt').textContent=scene.title;
 $('progressLabel').textContent=(lesson+1)+' / '+scenes.length;
 $('dinoNext').hidden=!solved;$('dinoNext').textContent=lesson===scenes.length-1?'Завершить →':'Дальше →';
 $('dinoSkip').hidden=solved;
 $('counter').hidden=true;zones.replaceChildren();$('endScreen').hidden=!finished;
 if(lesson===0)drawCount();
 else if(lesson===1)drawCompare();
 else if(lesson===2)drawBridge();
 else if(lesson===3)drawBerries();
 else if(lesson===4)drawCave();
 else if(lesson===5)drawEggs();
 else if(lesson===6)drawRunaways();
 else if(lesson===7)drawParade();
}
function countDino(id,idx,x,y,w,h,onClick,selected=false){
 const b=zone(id,x,y,w,h,'Маленький динозавр '+(idx+1),onClick,'count-dino'+(selected?' is-found':''));
 const img=document.createElement('img');img.src=asset+dinos[idx%dinos.length]+'.webp';img.alt='';img.draggable=false;
 const mark=document.createElement('span');mark.className='foundNumber';mark.textContent=String([...seen].indexOf(idx)+1);
 b.append(img,mark);if(selected)b.disabled=true;
 return b;
}
function drawCount(){
 $('counter').hidden=false;$('counter').textContent=seen.size+' / 20';
 for(let i=0;i<20;i++){
  const p=spots20[i];countDino('dinoCount'+i,i,p.x,p.y,7.7,11.7,()=>{
   if(solved||seen.has(i))return;seen.add(i);dinoVoice(i);
   feedback(seen.size===20?'Все нашли свои номера. Сколько их всего?':'Уже '+seen.size);
   draw();
  },seen.has(i));
 }
 if(seen.size===20){$('prompt').textContent='Сколько маленьких динозавров?';
  [18,20,21].forEach((n,i)=>zone('dinoTotal'+n,48+i*13,88,9,15,'Ответ '+n,()=>{
   if(solved)return;if(n===20){win('Двадцать! Теперь идём сравнивать стаи.');sparkle('doneCount',60,75)}
   else fail('dinoTotal'+n,'Пересчитай номера на динозавриках.');
  },'egg-choice')); 
  // Number text belongs to the eggs themselves, never to extra floating buttons.
  [18,20,21].forEach(n=>{const b=$('dinoTotal'+n);if(b)b.textContent=String(n)});
 }
}
function drawCompare(){
 if(sub===0){$('prompt').textContent='8 динозавров и 6. Выбери знак на камне';
  [['>',44.9],['<',62.0],['=',78.3]].forEach(([s,x],i)=>{
   zone('dinoSign'+i,x,91,13.2,16.5,'Камень со знаком '+s,()=>{
    if(solved)return;if(i!==0){fail('dinoSign'+i,'Слева больше: восемь больше шести.');return;}
    sub=1;dinoVoice(1);feedback('8 больше 6. Найди двух малышей без пары!');draw();
   });
  });
 }else{
  $('prompt').textContent='Нажми на двух динозавров слева без пары';
  [{x:40,y:69},{x:43,y:82}].forEach((p,i)=>{
   const id='dinoExtra'+i;const b=zone(id,p.x,p.y,9.5,13,'Лишний динозавр '+(i+1),()=>{
    if(solved||picked.has(i))return;picked.add(i);dinoVoice(i);draw();
    if(picked.size===2){win('8 больше 6 на 2: два малыша остались без пары.');sparkle('compareSpark',52,65)}
   }); if(picked.has(i)){b.classList.add('is-selected');b.disabled=true}
  });
 }
}
function drawBridge(){
 const target=sub===0?14:17;
 $('prompt').textContent=solved?'Два потерянных числа вернулись на камни!':'На тропе пропущено '+target+'. Нажми яйцо с этим числом';
 if(sub>0)stamp('bridge14',52.7,43.5,'14');if(solved)stamp('bridge17',72.6,34.5,'17');
 [14,17].forEach((n,i)=>{
  const x=i===0?43.7:55.5;const b=zone('dinoEgg'+n,x,88,9.9,16.2,'Яйцо '+n,()=>{
   if(solved)return;
   if(n!==target){fail('dinoEgg'+n,'Соседние камни подскажут число.');return;}
   if(sub===0){sub=1;dinoVoice(n);feedback('14 на месте. Ищем семнадцать.');draw()}
   else{win('14 и 17 вернулись на числовую тропу!');draw()}
  });if(sub>0&&n===14)b.classList.add('is-selected');
 });
}
function drawBerries(){
 if(sub===0){
  $('prompt').textContent='Выбери 3 ягоды слева и 4 справа';
  // The illustration contains MORE berries than the equation requires.
  // Tapping exactly three from the orange basket and four from the blue one
  // makes the on-screen maths match the physical objects being counted.
  const berries=[
   {x:41.8,y:41.9},{x:44.1,y:42.5},{x:46.4,y:41.9},
   {x:60.8,y:42.4},{x:63.4,y:42.1},{x:65.9,y:42.5},{x:68.1,y:42.4}
  ];
  berries.forEach((p,i)=>{
   const id='dinoBerryPick'+i;
   const b=zone(id,p.x,p.y,3.6,8,'Ягода '+(i+1),()=>{
    if(solved||picked.has(i))return;picked.add(i);dinoVoice(i);
    if(picked.size===7){sub=1;feedback('3 и 4 ягоды выбраны. Сколько это вместе?');draw()}
    else{feedback('Ягод выбрано: '+picked.size+' из 7');draw()}
   });
   if(picked.has(i)){b.classList.add('is-selected');b.disabled=true;}
  });
 }else{
  $('prompt').textContent='3 + 4 = ? Нажми правильный камень';
  [6,7,8].forEach((n,i)=>zone('dinoBerry'+n,39.2+i*16.9,89,13.7,14.2,'Камень '+n,()=>{
   if(solved)return;
   if(n!==7)fail('dinoBerry'+n,'Выбрали три ягоды слева, четыре справа.');
   else{win('3 + 4 = 7. Семь ягод для малышей!');sparkle('berrySpark',55.8,73)}
  }));
 }
}
function drawCave(){
 if(sub===0){$('prompt').textContent='Найди три отпечатка лап на дорожке';
  [{x:66.7,y:72.4},{x:71.1,y:66.7},{x:75.4,y:61.8}].forEach((p,i)=>{
   const b=zone('dinoFoot'+i,p.x,p.y,8,11,'След убежавшего динозавра '+(i+1),()=>{
    if(solved||picked.has(i))return;picked.add(i);dinoVoice(i);draw();
    if(picked.size===3){sub=1;feedback('Трое убежали. Сколько осталось от девяти?');draw()}
   });if(picked.has(i))b.classList.add('is-selected');
  });
 }else{
  $('prompt').textContent='9 − 3 = ? Нажми правильный камень';
  [5,6,7].forEach((n,i)=>zone('dinoCave'+n,39.3+i*16.5,90.2,13.2,15.3,'Камень '+n,()=>{
   if(solved)return;
   if(n!==6)fail('dinoCave'+n,'Девять минус три: пересчитай оставшихся.');
   else{win('9 − 3 = 6. Шесть динозавров остались!');sparkle('caveSpark',55,73)}
  }));
 }
}
function drawEggs(){
 if(sub===0){$('prompt').textContent='Сравни гнёзда: 3 яйца и 5 яиц';
  [['<',45.0],['=',58.7],['>',70.8]].forEach(([s,x],i)=>zone('dinoNestSign'+i,x,88.6,7.8,12,'Знак '+s,()=>{
   if(solved)return;
   if(i!==0){fail('dinoNestSign'+i,'В левом гнезде три, в правом — пять.');return;}
   sub=1;dinoVoice(1);feedback('Три меньше пяти. Как сделать поровну?');draw();
  }));
 }else{
  $('prompt').textContent='Переложи ОДНО яйцо из правого гнезда в левое';
  const b=zone('dinoMoveEgg',65.6,77,15,18,'Перенести одно яйцо справа налево',()=>{
   if(solved)return;sub=2;dinoVoice(0);win('Теперь в обоих гнёздах по 4 яйца!');draw();
  });
  if(solved){b.hidden=true;stamp('eggLeftLabel',43.2,70,'4');stamp('eggRightLabel',73.8,69,'4');
    const egg=document.createElement('span');egg.className='moving-egg';pt(egg,49.4,73.8,3.4,7.4);zones.append(egg);
  }
 }
}
function drawRunaways(){
 $('counter').hidden=false;$('counter').textContent=(7-seen.size)+' / 7';
 $('prompt').textContent=solved?'Семь минус два — осталось пять!':'Нажми на любых двух малышей, чтобы они спрятались';
 spots7.forEach((p,i)=>{
  if(seen.has(i))return;
  countDino('dinoRun'+i,i,p.x,p.y,9.2,17,()=>{
   if(solved||seen.has(i))return;seen.add(i);dinoVoice(i);draw();
   if(seen.size===2){win('7 − 2 = 5. Пять малышей осталось на поляне.');sparkle('runSpark',66,83)}
  });
 });
}
function drawParade(){
 $('prompt').textContent='В каждой команде по 5. Проверь обе группы!';
 [{x:44.3,y:64},{x:74.2,y:64}].forEach((p,i)=>{
  const b=zone('dinoParadeTeam'+i,p.x,p.y,17.3,23,'Команда из пяти динозавров '+(i+1),()=>{
   if(solved||picked.has(i))return;picked.add(i);dinoVoice(i);draw();
   if(picked.size===2){win('Пять и пять — десять! Парад готов.');sparkle('paradeSpark',59,72)}
  });if(picked.has(i))b.classList.add('is-selected');
 });
}
function next(){
 if(!solved||finished)return;
 if(lesson===scenes.length-1){
  finished=true;try{localStorage.setItem('tivvig_dino_math_completed_v1','yes')}catch{}
  $('endScreen').hidden=false;$('dinoNext').hidden=true;$('dinoSkip').hidden=true;
  feedback('Все восемь испытаний пройдены!');dinoVoice(0);return;
 }
 lesson++;resetScene();draw();dress();tapSound();
}
function restart(){lesson=0;finished=false;resetScene();draw();dress()}
$('dinoNext').addEventListener('click',next);
$('dinoSkip').addEventListener('click',()=>{if(!solved&&!finished)win('Это испытание пропущено. Можно двигаться дальше.')});
$('dinoRestart').addEventListener('click',restart);
$('soundToggle').addEventListener('click',()=>{
 unlockAudio();if(!soundButtonUsed){soundButtonUsed=true;audioEnabled=true;}else audioEnabled=!audioEnabled;
 $('soundToggle').textContent=audioEnabled?'Звук ✓':'Звук ×';
 $('soundToggle').setAttribute('aria-label',audioEnabled?'Выключить звуки':'Включить звуки');
 if(audioEnabled)dinoVoice(0);
});
window.addEventListener('pageshow',dress);
window.addEventListener('tivvig-outfit-changed',dress);
window.addEventListener('tivvig-inventory-changed',dress);
window.TivvigDinoMath=Object.freeze({
 state:()=>({lesson,sub,solved,seen:[...seen],picked:[...picked],finished}),
 restart,next,sceneCount:scenes.length,
});
restart();
})();