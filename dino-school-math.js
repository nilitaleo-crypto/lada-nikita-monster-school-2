/* Тиввиг: МатематиКатя в доисторическом парке.
   Stable HTML button IDs, deterministic tasks and no randomness: the co-op Firebase
   click stream can rebuild the same state on desktop and tablet after reconnect. */
(()=>{
'use strict';
const $=id=>document.getElementById(id), stage=$('stage'),zones=$('zones');
if(!stage||!zones||window.TivvigDinoMath)return;
const path='images/dino-school/';
const dinos=['dino-green-dab','dino-orange','dino-blue','dino-green-shout','dino-gray','dino-purple','dino-pink','dino-red-wings','dino-spino','dino-happy'];
const backgrounds=['dino-meadow','dino-compare','dino-bridge','dino-berries','dino-cave','dino-parade'];
// Warm the remaining environments and reusable sprite images without blocking the lesson.
const warmed=[];for(const key of backgrounds){const img=new Image();img.decoding='async';img.src=path+key+'.webp';warmed.push(img)}
for(const key of dinos){const img=new Image();img.decoding='async';img.src=path+key+'.webp';warmed.push(img)}
const labels=['Перепись малышей','Сравни две стаи','Пропущенные числа','Ягоды на завтрак','Пещера следов','Большой парад'];
const prompts=['Нажимай на динозавриков и считай','8 и 6 — поставь знак','Какие числа пропущены?','Сначала посмотри в обе корзины','9 − 3 = ?','Сколько динозавров в каждой команде?'];
const positions=Array.from({length:20},(_,i)=>({x:34+(i%5)*12.2+(Math.floor(i/5)%2)*1.3,y:26+Math.floor(i/5)*17.5+(i%2)*1.5}));
let lesson=0,sub=0,solved=false,counted=new Set(),picked=new Set(),wrongKey='';
function sound(type){try{window.TivvigHadesSounds?.play(type)}catch{}}
function dress(){try{window.TivvigWardrobe?.equip($('ladaWrap'))}catch{}}
function setFeedback(message){$('sceneFeedback').textContent=message||''}
function point(el,x,y,w,h){el.style.left=x+'%';el.style.top=y+'%';el.style.width=w+'%';el.style.height=h+'%';return el;}
function button(id,cls,x,y,w,h,text,fn){
 const el=document.createElement('button');el.type='button';el.id=id;el.className=cls;
 el.setAttribute('aria-label',text);el.title=text;point(el,x,y,w,h);el.addEventListener('click',fn);zones.append(el);return el;
}
function stone(id,value,x,y,fn,opts={}){
 const b=button(id,'stone'+(wrongKey===id?' is-wrong':''),x,y,opts.w||8.8,opts.h||10.2,String(value),fn);
 b.textContent=String(value);return b;
}
function spot(id,x,y,w,h,label,fn){return button(id,'spot spot--hit',x,y,w,h,label,fn)}
function complete(msg){solved=true;setFeedback(msg||'Получилось!');sound('success'); $('dinoNext').hidden=false;$('dinoSkip').hidden=true}
function fail(id,msg){wrongKey=id;setFeedback(msg||'Попробуй ещё — динозавры тебе помогут.');sound('wrong');const el=$(id);if(el){el.classList.remove('is-wrong');void el.offsetWidth;el.classList.add('is-wrong')}}
function draw(){
 stage.dataset.lesson=String(lesson);$('bg').src=path+backgrounds[lesson]+'.webp';$('bg').alt=labels[lesson];
 $('progressLabel').textContent=(lesson+1)+' / 6';$('prompt').textContent=prompts[lesson];
 $('dinoNext').hidden=!solved;$('dinoNext').textContent=lesson===5?'Завершить →':'Дальше →';$('dinoSkip').hidden=solved;
 $('counter').hidden=lesson!==0;zones.replaceChildren();$('endScreen').hidden=true;
 if(lesson===0)drawCount();else if(lesson===1)drawCompare();else if(lesson===2)drawBridge();else if(lesson===3)drawBerries();else if(lesson===4)drawCave();else if(lesson===5)drawParade();
}
function drawCount(){
 $('counter').textContent=counted.size+' / 20';
 for(let i=0;i<20;i++){
   const p=positions[i];const el=button('dinoCount'+i,'spot spot--dino'+(counted.has(i)?' is-found':''),p.x,p.y,9.3,17,'Динозавр '+(i+1),()=>{
     if(solved||counted.has(i))return;counted.add(i);sound('tap');setFeedback('Посчитано: '+counted.size);draw();
     if(counted.size===20)setFeedback('Все найдены! Сколько динозавров?');
   });
   const img=document.createElement('img');img.src=path+dinos[(i*7)%dinos.length]+'.webp';img.alt='';img.draggable=false;
   const number=document.createElement('span');number.className='foundNumber';number.textContent=String([...counted].indexOf(i)+1);
   el.append(img,number);if(counted.has(i))el.disabled=true;
 }
 if(counted.size===20){$('prompt').textContent='Сколько всего динозавров?';[18,20,21].forEach((n,i)=>stone('dinoTotal'+n,n,42+i*15.7,89,()=>{
    if(solved)return;if(n===20)complete('Верно! Всего 20 весёлых динозавров.');else fail('dinoTotal'+n,'Пересчитай тех, кого отметила.');
 },{w:12}));}
}
function drawCompare(){
 if(sub===0){$('prompt').textContent='8 и 6 — поставь знак';['>','<','='].forEach((s,i)=>spot('dinoSign'+i,44.5+i*17.1,87,15.5,19,'Выбрать знак '+s,()=>{
   if(solved)return;if(i!==0){fail('dinoSign'+i,'8 больше, чем 6. Попробуй знак ещё раз.');return}
   sub=1;wrongKey='';sound('success');setFeedback('8 больше 6. А на сколько?');draw();
 }));}
 else{$('prompt').textContent='На сколько 8 больше 6?';[1,2,3].forEach((n,i)=>stone('dinoDifference'+n,n,43+i*17,87,()=>{
   if(solved)return;if(n===2)complete('Правильно! Восемь больше шести на два.');else fail('dinoDifference'+n,'Составь пары: двое останутся без пары.');
 },{w:11}));}
}
function drawBridge(){
 const correct=sub===0?14:17;
 $('prompt').textContent=sub===0?'Какое число идёт после 13?':'Какое число идёт после 16?';
 if(sub>0){const a=document.createElement('div');a.className='stamp';point(a,51.8,46.3,7,9);a.textContent='14';zones.append(a)}
 if(solved){const a=document.createElement('div');a.className='stamp';point(a,70,28,7,9);a.textContent='17';zones.append(a)}
 [14,17].forEach((n,i)=>{
   const el=spot('dinoEgg'+n,i===0?41.9:53.4,87,13.4,20,'Яйцо с числом '+n,()=>{
      if(solved)return;
      if(n!==correct){fail('dinoEgg'+n,'Посмотри на соседние камни.');return}
      if(sub===0){sub=1;wrongKey='';sound('success');setFeedback('14 найдено. Ищем следующее число.');draw()}
      else{complete('14 и 17 вернулись на свои места!');draw()}
   });
   if((sub>0&&n===14)||solved)el.classList.add('touched');
 });
}
function drawBerries(){
 if(sub===0){$('prompt').textContent='Нажми на обе корзины';[[42,45],[68.5,44]].forEach(([x,y],i)=>{
   const e=spot('dinoBasket'+i,x,y,17,25,'Корзина '+(i+1),()=>{
     if(picked.has(i)||solved)return;picked.add(i);sound('tap');setFeedback('Корзин осмотрено: '+picked.size+' / 2');
     if(picked.size===2){sub=1;setFeedback('Три ягодки и ещё четыре. Сколько всего?');sound('success')};draw();
   });if(picked.has(i))e.classList.add('touched');
 });}
 else{$('prompt').textContent='3 + 4 = ?';[6,7,8].forEach((n,i)=>spot('dinoBerry'+n,40.4+i*16.3,87,14.4,23,'Ответ '+n,()=>{
   if(solved)return;if(n===7)complete('Семь ягод! Три и четыре — это семь.');else fail('dinoBerry'+n,'Пересчитай ягодки в обеих корзинах.');
 }));}
}
function drawCave(){
 $('prompt').textContent=sub===0?'9 − 3 = ?':'Если ещё один убежит, сколько останется?';
 const options=sub===0?[5,6,7]:[4,5,6];
 options.forEach((n,i)=>{
   const x=40+i*16.5;
   const cb=()=>{
      if(solved)return;
      const ok=sub===0?6:5;
      if(n!==ok){fail('dinoCave'+i,'Посчитай, сколько динозавров осталось.');return}
      if(sub===0){sub=1;wrongKey='';sound('success');setFeedback('Осталось 6. Ещё один убежал — сколько теперь?');draw()}
      else complete('Верно! 9 − 3 = 6, потом 6 − 1 = 5.');
   };
   if(sub===0)spot('dinoCave'+i,x,86.2,14.1,20,'Ответ '+n,cb);
   else stone('dinoCave'+i,n,x,86,cb,{w:11});
 });
}
function drawParade(){
 $('prompt').textContent='В двух командах поровну. Сколько в каждой?';
 [4,5,6].forEach((n,i)=>stone('dinoParade'+n,n,40+i*16.3,87,()=>{
   if(solved)return;if(n===5)complete('Пять и пять — это десять! Парад начинается.');else fail('dinoParade'+n,'Раздели десятку на две равные части.');
 },{w:11}));
}
function resetState(){lesson=0;sub=0;solved=false;counted=new Set();picked=new Set();wrongKey='';setFeedback('');draw();dress();}
function next(){
 if(!solved)return;
 if(lesson===5){$('endScreen').hidden=false;$('dinoNext').hidden=true;$('dinoSkip').hidden=true;setFeedback('Отличная работа!');sound('finish');try{localStorage.setItem('tivvig_dino_math_completed_v1','yes')}catch{}return}
 lesson++;sub=0;solved=false;picked.clear();counted.clear();wrongKey='';setFeedback('');draw();sound('tap')
}
$('dinoSkip').addEventListener('click',()=>{if(solved)return;complete('Пропускаем и идём дальше.');});
$('dinoNext').addEventListener('click',next);
$('dinoRestart').addEventListener('click',resetState);
window.addEventListener('pageshow',dress);window.addEventListener('tivvig-outfit-changed',dress);window.addEventListener('tivvig-inventory-changed',dress);
window.TivvigDinoMath=Object.freeze({state:()=>({lesson,sub,solved,counted:counted.size,picked:[...picked]}),restart:resetState,next});
resetState();
})();