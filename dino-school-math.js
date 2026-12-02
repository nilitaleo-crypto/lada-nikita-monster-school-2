/* Tivvig dinosaur school: deterministic scene state for Firebase click replay.
   Counting & ordering to 20; comparison, addition, subtraction within 10.
   All interactions hit real illustrated objects, not separate answer overlays. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),stage=$('stage'),zones=$('zones');
if(!stage||!zones||window.TivvigDinoMath)return;
const P='images/dino-school/';
const dinos=['dino-green-dab','dino-orange','dino-blue','dino-green-shout','dino-gray','dino-purple','dino-pink','dino-red-wings','dino-spino','dino-happy'];
const scenes=[
 {bg:'dino-meadow-hq',baked:false,prompt:'Найди и сосчитай 20 малышей'},
 {bg:'dino-compare',baked:false,prompt:'Где больше динозавров?'},
 {bg:'dino-bridge',baked:true,prompt:'Верни числа на каменную тропу'},
 {bg:'dino-berries',baked:true,prompt:'Сосчитай ягоды: 3 + 4'},
 {bg:'dino-forest-picnic',baked:false,prompt:'Сколько яблок и груш вместе?'},
 {bg:'dino-sunset-runaways',baked:false,prompt:'Динозавры убегают и прибегают'},
 {bg:'dino-eggs',baked:true,prompt:'Сделай поровну яиц'},
 {bg:'dino-parade',baked:true,prompt:'Большой парад динозавров'}
];
const countPos=Array.from({length:20},(_,i)=>({x:35+(i%5)*12.25+[-1,1.2,0,-.8,1.1][i%5]+(Math.floor(i/5)%2)*.6,y:39+Math.floor(i/5)*13.3+[1.0,-.5,1.5,-1.0,0][i%5]}));
const leftTypes=[0,1,2,3,4,5,1,4],rightTypes=[3,1,5,0,4,2];
const leftPos=[{x:22,y:32},{x:29.5,y:32},{x:37,y:32},{x:44.5,y:32},{x:22,y:42},{x:29.5,y:42},{x:37,y:42},{x:44.5,y:42}];
const rightPos=[{x:64,y:32},{x:75,y:32},{x:86,y:32},{x:64,y:42},{x:75,y:42},{x:86,y:42}];
const runPos=[{x:34,y:55},{x:44,y:56},{x:54,y:54},{x:64,y:55},{x:75,y:55},{x:38,y:71},{x:49,y:70},{x:60,y:70},{x:72,y:71}];
let lesson=0,sub=0,solved=false,finished=false,seen=new Set(),picked=new Set(),held=null,wrong='',leftPicked=null;
let linked=[],usedL=new Set(),usedR=new Set(),audioEnabled=true;
// Four original, locally hosted creature sounds. No dependency on outside audio hosts.
const audioUrls=[1,2,3,4].map(n=>P+'sounds/dino-voice-'+n+'.wav');
const buffers=new Array(4).fill(null);
let soundLoading=false;
const audioBytes=audioUrls.map(url=>fetch(url).then(r=>{if(!r.ok)throw Error('sound '+r.status);return r.arrayBuffer()}).catch(()=>null));
function preload(audioCtx){try{
 if(!audioCtx)return;
 if(!soundLoading){soundLoading=true;
  audioBytes.forEach((job,i)=>job.then(b=>b?audioCtx.decodeAudioData(b.slice(0)):null).then(b=>{if(b)buffers[i]=b}).catch(()=>{}));
 }
 }catch{}}
function primeSounds(){preload(window.TivvigDinoAudio?.context())}
for(const type of ['pointerdown','pointerup','touchend','click','keydown'])document.addEventListener(type,e=>{if(e.isTrusted)primeSounds()},{passive:true});
primeSounds();
function chirpNow(audioCtx,i=0){try{
 const t=audioCtx.currentTime,o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=i%2?'triangle':'sawtooth';o.frequency.setValueAtTime(i%3===0?205:445,t);o.frequency.exponentialRampToValueAtTime(i%3===0?75:225,t+.22);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.065,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.26);o.connect(g);g.connect(audioCtx.destination);o.start(t);o.stop(t+.27);
 }catch{}}
function chirp(i=0){if(audioEnabled){const a=window.TivvigDinoAudio;a?.effect(ctx=>chirpNow(ctx,i),a.tone([i%3===0?205:445,225]))}}
function voice(i=0){if(!audioEnabled)return;const n=Math.abs(i)%4;
 window.TivvigDinoAudio?.effect(audioCtx=>{preload(audioCtx);if(!buffers[n]){chirpNow(audioCtx,i);return;}
 try{const source=audioCtx.createBufferSource(),gain=audioCtx.createGain();source.buffer=buffers[n];source.playbackRate.value=.88+(Math.abs(i)%5)*.09;gain.gain.value=.32;source.connect(gain);gain.connect(audioCtx.destination);source.start();}catch{chirpNow(audioCtx,i)}
 },audioUrls[n],.88+(Math.abs(i)%5)*.09);
}
function dress(){try{window.TivvigWardrobe?.equip($('ladaWrap'))}catch{}}
function setFeedback(msg){$('sceneFeedback').textContent=msg||''}
function pt(el,x,y,w,h){Object.assign(el.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'});return el}
function zone(id,x,y,w,h,label,fn,cls='hotspot'){
 const b=document.createElement('button');b.type='button';b.id=id;b.className=cls;b.setAttribute('aria-label',label);pt(b,x,y,w,h);b.addEventListener('click',fn);zones.append(b);return b;
}
function overlay(id,x,y,txt,cls='stone-digit',w=8,h=9){const e=document.createElement('span');e.id=id;e.className=cls;e.textContent=String(txt);pt(e,x,y,w,h);zones.append(e);return e}
function decor(id,x,y,filename,w=10,h=17,extra=''){
 const img=document.createElement('img');img.id=id;img.className='scene-sprite '+extra;img.alt='';img.draggable=false;img.src=P+filename+'.webp';pt(img,x,y,w,h);zones.append(img);return img;
}
function win(msg){if(solved)return;solved=true;setFeedback(msg||'Верно!');$('dinoNext').hidden=false;$('dinoSkip').hidden=true;voice(lesson);}
function fail(id,msg){wrong=id;setFeedback(msg||'Попробуй ещё раз');voice(3);const e=$(id);if(e){e.classList.remove('is-wrong');void e.offsetWidth;e.classList.add('is-wrong')}}
function resetScene(){sub=0;solved=false;seen.clear();picked.clear();held=null;wrong='';leftPicked=null;linked=[];usedL.clear();usedR.clear();setFeedback('')}
function stoneChoice(id,x,y,label,fn,txt='',w=11){const z=zone(id,x,y,w,13,label,fn);if(txt!==undefined&&txt!=='')overlay(id+'Label',x,y,String(txt),'rock-text',w,13);return z}
function draw(){
 const sc=scenes[lesson];stage.dataset.lesson=lesson;stage.dataset.baked=sc.baked?'true':'false';$('bg').src=P+sc.bg+'.webp';$('bg').alt=sc.prompt;
 $('prompt').textContent=sc.prompt;$('progressLabel').textContent=(lesson+1)+' / '+scenes.length;
 $('dinoNext').hidden=!solved;$('dinoNext').textContent=lesson===scenes.length-1?'Завершить →':'Дальше →';$('dinoSkip').hidden=solved;
 zones.replaceChildren();$('counter').hidden=true;$('endScreen').hidden=!finished;
 [drawCount,drawCompare,drawBridge,drawBerries,drawPicnic,drawRunaways,drawEggs,drawParade][lesson]();
}
function imgButton(id,type,x,y,w,h,callback,{index=0,selected=false,className='count-dino'}={}){
 const b=zone(id,x,y,w,h,'Динозавр '+(index+1),callback,className+(selected?' is-found':''));
 const img=document.createElement('img');img.src=P+type+'.webp';img.alt='';img.draggable=false;
 // The second ten are visually distinct siblings of the first ten, not cloned icons.
 if(className==='count-dino'&&index>=10){img.style.filter='hue-rotate('+(25+(index-10)*18)+'deg) saturate(1.08)';img.style.transform='scaleX(-1) rotate('+((index%3)-1)*4+'deg)';}
 b.append(img);return b;
}
function drawCount(){
 $('counter').hidden=false;$('counter').textContent=seen.size+' / 20';$('prompt').textContent=seen.size===20?'Сколько всего малышей?':'Считай каждого динозавра один раз';
 countPos.forEach((p,i)=>{const b=imgButton('dinoCount'+i,dinos[i%dinos.length],p.x,p.y,7.7,11.7,()=>{
 if(solved||seen.has(i))return;seen.add(i);voice(i);setFeedback(seen.size===20?'Все сосчитаны!':'Посчитано: '+seen.size);draw();
 },{index:i,selected:seen.has(i)});if(seen.has(i)){const k=document.createElement('span');k.className='foundNumber';k.textContent=String([...seen].indexOf(i)+1);b.append(k);b.disabled=true;}});
 if(seen.size===20){[18,20,21].forEach((n,i)=>{
  const x=35+i*16.5;stoneChoice('dinoTotal'+n,x,89,'Ответ '+n,()=>{if(solved)return;n===20?win('Всего двадцать динозавров!'):fail('dinoTotal'+n,'Вспомни последнее число при счёте.')},n,12);
 });}
}
function drawCompare(){
 // Two irregular herds. Pairs are NOT visible until the child actually matches them.
 const matches=linked;
 if(matches.length){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','pair-lines');svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');
  for(const {l,r} of matches){const line=document.createElementNS('http://www.w3.org/2000/svg','line');line.setAttribute('x1',leftPos[l].x);line.setAttribute('y1',leftPos[l].y+5);line.setAttribute('x2',rightPos[r].x);line.setAttribute('y2',rightPos[r].y+5);svg.append(line)}zones.append(svg);
 }
 leftPos.forEach((p,i)=>{const matched=usedL.has(i);const b=imgButton('dinoLeft'+i,dinos[leftTypes[i]],p.x,p.y,7.3,14,()=>{
  if(solved)return;
  if(sub===1&&!matched){leftPicked=i;voice(leftTypes[i]);draw()}
  else if(sub===2&&!matched&&!picked.has(i)){picked.add(i);voice(i);if(picked.size===2){win('Нашла двух малышей! 8 больше 6 на 2.');}draw()}
 },{index:i,className:'pair-dino'+(matched?' paired':'')+(leftPicked===i?' active':'')});if(matched||picked.has(i)){b.classList.add('paired');b.disabled=true;} });
 rightPos.forEach((p,i)=>{const matched=usedR.has(i);const b=imgButton('dinoRight'+i,dinos[rightTypes[i]],p.x,p.y,7.3,14,()=>{
  if(solved||sub!==1||matched)return;
  if(leftPicked===null){setFeedback('Сначала выбери динозавра слева.');return}
  const l=leftPicked;if(leftTypes[l]!==rightTypes[i]){fail('dinoRight'+i,'Найди похожего малыша справа.');return}
  usedL.add(l);usedR.add(i);linked.push({l,r:i});leftPicked=null;voice(i);
  if(linked.length===6){sub=2;setFeedback('Шесть пар нашли друг друга. Кто остался без пары?');}
  draw();
 },{index:i,className:'pair-dino'+(matched?' paired':'')+' right-pair'});if(matched){b.classList.add('paired');b.disabled=true;} });
 if(sub===0){$('prompt').textContent='Где динозавров больше?';[['СЛЕВА',25],['СПРАВА',50],['ПОРОВНУ',75]].forEach(([label,x],i)=>stoneChoice('dinoCompareSide'+i,x,91,label,()=>{
  if(solved)return;if(i!==0){fail('dinoCompareSide'+i,'Слева восемь, справа шесть.');return;}sub=1;voice(0);setFeedback('Найди каждому динозавру похожего друга.');draw();
 },label,18));}
 else if(sub===1){$('prompt').textContent=leftPicked===null?'Соединяй похожих динозавров':'Теперь найди похожего справа';overlay('pairedCount',50,82,linked.length+' / 6','quiet-counter',10,8)}
 else{$('prompt').textContent='Найди двух оставшихся без пары';}
}
function drawBridge(){
 // First select a numbered egg, then click the actual EMPTY stone.
 const placed=seen,stoneLoc={14:{x:50.3,y:53.2},17:{x:66.9,y:39.0}};
 $('prompt').textContent=solved?'Все числа на своих камнях':held===null?'Выбери яйцо 14 или 17':'Найди пустой камень для '+held;
 for(const n of [14,17]){
  if(placed.has(n))overlay('dinoStoneNumber'+n,stoneLoc[n].x,stoneLoc[n].y,n,'stone-digit',7,11);
  else{
   const p=stoneLoc[n];zone('dinoEmptyStone'+n,p.x,p.y,11.4,14,'Пустой камень для числа '+n,()=>{
    if(solved)return;if(held===null){setFeedback('Сначала выбери яйцо.');return}
    if(n!==held){fail('dinoEmptyStone'+n,'Посмотри на числа перед пустым камнем.');return}
    placed.add(n);held=null;voice(n);
    if(placed.size===2)win('14 и 17 теперь стоят прямо на камнях!');draw();
   });
  }
 }
 for(const [n,x] of [[14,40.2],[17,53.1]]){
  if(!placed.has(n)){const b=zone('dinoEgg'+n,x,85.5,12.2,19,'Яйцо с числом '+n,()=>{if(solved)return;held=n;voice(n);draw();});if(held===n)b.classList.add('is-selected');}
 }
}
function drawBerries(){
 $('prompt').textContent='У рыжего 3 ягоды, у синего 4. Сколько вместе?';
 // Fruit quantities and the equation are already printed in the original art.
 [[6,41.5],[7,54.5],[8,67.5]].forEach(([n,x])=>stoneChoice('dinoBerry'+n,x,89,'Камень '+n,()=>{
  if(solved)return;n===7?win('3 + 4 = 7. Динозаврам хватит ягод!'):fail('dinoBerry'+n,'Посчитай три ягодки слева и четыре справа.');
 }));
}
function drawPicnic(){
 $('prompt').textContent='У фиолетового 2 яблока, у серого 5 груш. Сколько вместе?';
 // Each fruit is an independent crisp vector illustration on a woven basket.
 decor('picnicDinoLeft',35,43,'dino-purple',15,30);
 decor('picnicDinoRight',79,42,'dino-gray',16,30);
 for(const [x,id] of [[47,'picnicBasketApples'],[70,'picnicBasketPears']]){
   const basket=document.createElement('div');basket.id=id;basket.className='produce-basket';pt(basket,x,75,23,16);zones.append(basket);
 }
 const foods=[{src:'food-apple',n:2,x:47},{src:'food-pear',n:5,x:70}];
 foods.forEach((f,g)=>{
   for(let i=0;i<f.n;i++){
    const img=document.createElement('img');img.className='food-image';img.src=P+f.src+'.svg';img.alt='';img.draggable=false;
    const xx=g===0?f.x+(i-.5)*6.0:f.x+((i%3)-1)*5.5;
    const yy=g===0?68:65+(Math.floor(i/3))*7;
    pt(img,xx,yy,5.7,11);zones.append(img);
   }
 });
 [[6,40],[7,55],[8,70]].forEach(([n,x])=>stoneChoice('dinoPicnic'+n,x,89,'Ответ '+n,()=>{
  if(solved)return;n===7?win('2 + 5 = 7. Два яблока и пять груш!'):fail('dinoPicnic'+n,'Сначала два яблока, потом пять груш.');
 },n,11));
}
function drawRunaways(){
 // Nine SMALL MOVABLE dinosaurs in a clearly delimited foreground group.
 // Three run to the right, then two run back; arithmetic remains <=10.
 const away=seen;
 const rest=9-away.size+(sub===2?2:0);
 $('counter').hidden=false;$('counter').textContent=String(rest);
 if(sub===0)$('prompt').textContent='Девять малышей играют в центре. Отправь троих побегать';
 else if(sub===1)$('prompt').textContent='Трое убежали с поляны. Сколько осталось?';
 else if(sub===2)$('prompt').textContent='Двое вернулись! Сколько стало?';
 else $('prompt').textContent='Верно! Все вернулись к друзьям';
 runPos.forEach((p,i)=>{
  if(away.has(i))return;
  const b=imgButton('dinoRun'+i,dinos[(i+2)%dinos.length],p.x,p.y,9.5,18,()=>{
   if(solved||sub!==0||seen.has(i))return;seen.add(i);voice(i);draw();const ghost=decor('fleeDino'+i,p.x,p.y,dinos[(i+2)%dinos.length],9.5,18,'fleeing');setTimeout(()=>ghost.remove(),720);if(seen.size===3)setFeedback('Трое убежали за деревья!');
  },{index:i,className:'run-dino'});
  if(sub>0)b.disabled=true;
 });
 if(sub>=2){for(let j=0;j<2;j++)decor('dinoReturned'+j,78+j*9,58,dinos[(j+6)%dinos.length],9,17,'returning');}
 if(away.size===3&&sub===0){sub=1;draw();return}
 if(sub===1){for(const [n,x] of [[5,40],[6,55],[7,70]])stoneChoice('dinoRemain'+n,x,91,'Ответ '+n,()=>{
  if(n!==6){fail('dinoRemain'+n,'Убежали трое из девяти.');return;}sub=2;voice(4);setFeedback('Шесть остались. Двое бегут обратно!');draw();
 },n,11)}
 if(sub===2){for(const [n,x] of [[7,40],[8,55],[9,70]])stoneChoice('dinoReturn'+n,x,91,'Ответ '+n,()=>{
  if(n!==8){fail('dinoReturn'+n,'Шесть плюс два.');return;}sub=3;win('9 − 3 = 6, потом 6 + 2 = 8.');draw();
 },n,11)}
}
function drawEggs(){
 // The source image contains exactly two eggs in the left nest and five in the right.
 // Adding three loose eggs visibly produces 5+5; no imaginary removal of a drawn egg.
 if(sub===0){
  $('prompt').textContent='Слева 2 яйца, справа 5. Где больше?';
  [[0,43.1],[1,55.2],[2,67.2]].forEach(([n,x])=>{
   zone('dinoNestSign'+n,x,88.0,10.6,15,'Знак '+['<','=','>'][n],()=>{
    if(n!==0){fail('dinoNestSign'+n,'Два меньше пяти.');return;}
    sub=1;voice(0);setFeedback('Положи ещё три яйца в левое гнездо.');draw();
   });
  });
 }else{
  const done=picked.size;
  $('prompt').textContent=solved?'По пять яиц в каждом гнезде!':'Добавь яйца слева, чтобы стало поровну';
  // New eggs appear in the actual left nest as the child taps the loose eggs.
  for(let i=0;i<done;i++){
   const img=document.createElement('img');img.className='egg-arrived';img.src=P+'egg-speckled.svg';img.alt='';img.draggable=false;
   pt(img,39+i*3.4,65-(i%2)*2.7,4.0,9);zones.append(img);
  }
  for(let i=0;i<3;i++){
   if(picked.has(i))continue;
   const b=zone('dinoLooseEgg'+i,42+i*7,87.5,6.0,12,'Переложить яйцо '+(i+1),()=>{
    if(solved)return;picked.add(i);voice(i+2);draw();
    if(picked.size===3){win('Было 2 и 5. Добавили три: теперь 5 и 5!');draw();}
   });
   b.classList.add('loose-egg');
   const im=document.createElement('img');im.src=P+'egg-speckled.svg';im.alt='';im.draggable=false;b.append(im);
  }
  if(solved){overlay('leftNest5',42.7,55.5,'5','nest-digit',6,7);overlay('rightNest5',64.1,55.5,'5','nest-digit',6,7);}
 }
}
function drawParade(){
 $('prompt').textContent='Сосчитай динозавров в обеих командах';
 [[0,43.7],[1,74.1]].forEach(([n,x])=>{const b=zone('dinoParadeTeam'+n,x,64.5,19,24,'Команда '+(n+1),()=>{
  if(solved||picked.has(n))return;picked.add(n);voice(n);if(picked.size===2)win('Пять и пять — десять! Парад начинается.');draw();
 });if(picked.has(n)){b.classList.add('is-selected');b.disabled=true}});
}
function next(){if(!solved||finished)return;
 if(lesson===scenes.length-1){finished=true;try{localStorage.setItem('tivvig_dino_math_completed_v1','yes')}catch{}$('endScreen').hidden=false;$('dinoNext').hidden=true;$('dinoSkip').hidden=true;setFeedback('Все восемь игр пройдены!');voice(1);return;}
 lesson++;resetScene();draw();dress();chirp(1);
}
function restart(){lesson=0;finished=false;resetScene();draw();dress()}
$('dinoNext').addEventListener('click',next);
$('dinoSkip').addEventListener('click',()=>{if(!solved&&!finished)win('Задание пропущено, идём дальше.');});
$('dinoRestart').addEventListener('click',restart);
$('soundToggle').addEventListener('click',()=>{audioEnabled=true;primeSounds();voice(0);$('soundToggle').textContent=window.TivvigDinoAudio?.context()?.state==='running'?'Звук ✓':'Звук';});
window.addEventListener('pageshow',dress);window.addEventListener('tivvig-outfit-changed',dress);window.addEventListener('tivvig-inventory-changed',dress);
window.TivvigDinoMath=Object.freeze({state:()=>({lesson,sub,solved,finished,seen:[...seen],picked:[...picked],held,linked:[...linked],usedL:[...usedL],usedR:[...usedR]}),restart,next,sceneCount:scenes.length});
restart();
})();