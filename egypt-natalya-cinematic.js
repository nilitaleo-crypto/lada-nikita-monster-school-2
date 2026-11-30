/* Natalia v3: real image layers. No cloning/blur masks/paint-over of collected objects. */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const ASSET=window.TivvigNatalyaV3||{};
const AI=window.TivvigNatalyaAI||{};
const EXTRA=window.TivvigNatalyaAIExtra||{};
const BG={
 snow:[1,2,3,4].map(i=>'images/nat-snow-'+i+'.webp'),
 oldFresco:'images/nat-fresco-verbs-a.webp',
 oldFresco2:'images/nat-fresco-cinematic.webp',
 strength:'images/nat-strength-cinematic.webp',
 pharaoh:'images/nat-pharaoh-cinematic.webp'
};
const ANIMAL_KEYS=['monkey','crocodile','rabbit','lion','hippo','elephant'];
const ANIMAL_NAMES=['обезьянка','крокодил','зайчик','львёнок','бегемот','слонёнок'];
const OBJECTS=[
 {key:'grill',name:'Мангал',x:12,y:52,w:15,h:19},
 {key:'shovel',name:'Лопата',x:28,y:54,w:13,h:23},
 {key:'case',name:'Пенал',x:12,y:79,w:19,h:14},
 {key:'doll',name:'Кукла',x:27,y:78,w:16,h:27},
 {key:'glass',name:'Лупа',x:45,y:78,w:14,h:21},
 {key:'pin',name:'Булавка',x:59,y:79,w:16,h:10},
 {key:'tent',name:'Палатка',x:86,y:52,w:21,h:28},
 {key:'eggplant',name:'Баклажан',x:71,y:76,w:15,h:17},
 {key:'skis',name:'Лыжи',x:87,y:78,w:17,h:23},
 {key:'eraser',name:'Ластик',x:58,y:89,w:11,h:9}
];
// Coordinates refer to original high-resolution fresco paintings. Display the
// whole original scene and highlight a native-resolution detail; NEVER magnify
// a 400px paint fragment to 1500px or distort its aspect ratio.
const FRESCO=[
 {src:BG.oldFresco,x:12.5,y:27,w:24,h:47},
 {src:BG.oldFresco,x:37.5,y:27,w:24,h:47},
 {src:BG.oldFresco,x:62.5,y:27,w:24,h:47},
 {src:BG.oldFresco,x:87.5,y:27,w:24,h:47},
 {src:BG.oldFresco,x:12.5,y:74,w:24,h:47},
 {src:BG.oldFresco,x:37.5,y:74,w:24,h:47},
 {src:BG.oldFresco,x:62.5,y:74,w:24,h:47},
 {src:BG.oldFresco,x:87.5,y:74,w:24,h:47},
 {src:BG.oldFresco2,x:63,y:82,w:18,h:30},
 {src:BG.oldFresco,x:87.5,y:27,w:24,h:47},
 {src:BG.oldFresco2,x:84,y:23,w:23,h:30},
 {full:AI['verb-cinema']||ASSET.movie},
 {src:BG.oldFresco2,x:36,y:49,w:23,h:25},
 {src:BG.oldFresco2,x:83,y:49,w:21,h:26},
 {full:AI['verb-swing']||ASSET.swing},
 {src:BG.oldFresco2,x:59,y:49,w:29,h:27}
];
const POSES=[
 {x:24,y:49,w:12,h:55}, {x:32,y:49,w:12,h:55},
 {x:43,y:49,w:12,h:55}, {x:55,y:49,w:12,h:55},
 {x:67,y:49,w:12,h:55}, {x:32,y:49,w:12,h:55},
 {x:79,y:49,w:12,h:55}, {x:55,y:49,w:12,h:55}
];
let active={level:-1,step:-1,correct:false};let reactionTimer=null;
function el(tag,cls,parent){const node=document.createElement(tag);node.className=cls;if(parent)parent.append(node);return node;}
function cue(text){const msg=$('natSceneReaction');if(msg)msg.textContent=text;clearTimeout(reactionTimer);reactionTimer=setTimeout(()=>{if(msg)msg.textContent=''},1800);}
function zone(canvas,id,area,label,handler){
 const b=el('button','nat-v3-hotspot',canvas);b.type='button';b.id=id;
 b.setAttribute('aria-label',label);
 Object.assign(b.style,{left:area.x+'%',top:area.y+'%',width:area.w+'%',height:area.h+'%'});
 b.addEventListener('click',handler);return b;
}
function image(canvas,src,klass){const im=el('img',klass,canvas);im.src=src;im.alt='';im.draggable=false;return im;}
function showMirror(canvas,step,item,command){
 const key=ANIMAL_KEYS[step],src=ASSET[key];
 if(src)canvas.style.backgroundImage='url("'+src+'")';
 else canvas.style.backgroundImage='url("images/nat-mirror-cinematic.webp")';
 // Force a new entrance animation when the next character takes the mirror.
 void canvas.offsetWidth;canvas.classList.add('nat-v3-mirror');
 const glow=el('div','nat-v3-mirror-spark',canvas);glow.setAttribute('aria-hidden','true');
 zone(canvas,'natMirrorAnimal'+step,{x:50,y:46,w:55,h:69},'Повтори за '+ANIMAL_NAMES[step],()=>{
  active.correct=true;
  canvas.classList.remove('nat-v3-speaking');void canvas.offsetWidth;
  canvas.classList.add('nat-v3-speaking');
  cue('Повтори за '+ANIMAL_NAMES[step]+'!');
 });
 command.textContent=item.instruction;
}
function chestItem(canvas,spec,index,step){
 if(index<step)return;
 const b=el('button','nat-v3-item',canvas);b.id='natTreasure'+index;b.type='button';
 b.setAttribute('aria-label',spec.name);
 Object.assign(b.style,{left:spec.x+'%',top:spec.y+'%',width:spec.w+'%',height:spec.h+'%'});
 const im=image(b,ASSET[spec.key]||'','nat-v3-item-image');im.alt=spec.name;
 b.addEventListener('click',()=>{
  if(active.level!==1||active.step!==step||b.dataset.flying==='1')return;
  if(index!==step){cue('Ищем другой предмет.');b.classList.add('nat-v3-no');setTimeout(()=>b.classList.remove('nat-v3-no'),450);return;}
  active.correct=true;b.dataset.flying='1';b.style.pointerEvents='none';
  const dx=(50-spec.x)*canvas.clientWidth/100,dy=(36-spec.y)*canvas.clientHeight/100;
  const frames=[
    {transform:'translate(-50%,-50%) scale(1)',opacity:1},
    {transform:`translate(calc(-50% + ${dx*.55}px),calc(-50% + ${dy*.55-42}px)) scale(.75)`,opacity:1,offset:.55},
    {transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.06)`,opacity:0}
  ];
  if(b.animate){
   const animation=b.animate(frames,{duration:920,easing:'cubic-bezier(.3,.68,.24,1)',fill:'forwards'});
   animation.onfinish=()=>{b.remove();if(active.level===1&&active.step===step)canvas.classList.add('nat-v3-chest-flash');};
  }else{b.remove();}
  cue('Верно! '+(window.TivvigNatalyaObjectHelp?.[index]||''));
  setTimeout(()=>canvas.classList.remove('nat-v3-chest-flash'),1100);
 });
}
function showChest(canvas,step,item,command){
 canvas.classList.add('nat-v3-chest');
 canvas.style.backgroundImage='url("'+(ASSET.room||'images/nat-chest-cinematic.webp')+'")';
 OBJECTS.forEach((obj,i)=>chestItem(canvas,obj,i,step));
 zone(canvas,'natTreasureChest',{x:51,y:38,w:31,h:41},'Волшебный сундук',()=>cue('Найди '+item[0].toLowerCase()+' и отправь в сундук.'));
 command.textContent='Найди: '+item[0]+'. Для чего он нужен?';
}
function showFresco(canvas,step,item,command){
 canvas.classList.add('nat-v3-fresco');
 const pic=FRESCO[step];
 if(pic.full){
  const backdrop=ASSET['base-fresco']||BG.oldFresco2;
  // Preserve the original scene's aspect ratio and detail; high-res Egyptian
  // fresco fills the surrounding screen without stretching the story art.
  canvas.style.backgroundImage='url("'+pic.full+'"),url("'+backdrop+'")';
  canvas.style.backgroundSize='auto 82%,100% 100%';
  canvas.style.backgroundPosition='center,center';
  canvas.style.backgroundRepeat='no-repeat,no-repeat';
  canvas.classList.add('nat-v3-fresco-full');
 }else{
  canvas.style.backgroundImage='url("'+(ASSET['base-fresco']||BG.oldFresco2)+'")';
  // The current story is revealed through a real painting at its native scale.
  // Do not invent a drawn character or enlarge a tiny region to the full stage.
  const cover=el('div','nat-v3-fresco-focus',canvas);
  const src=pic.src;
  const w=pic.w,h=pic.h;
  const bx=(pic.x-w/2)/(100-w)*100,by=(pic.y-h/2)/(100-h)*100;
  Object.assign(cover.style,{
   backgroundImage:'url("'+src+'")',backgroundSize:(10000/w)+'% '+(10000/h)+'%',
   backgroundPosition:bx+'% '+by+'%',backgroundRepeat:'no-repeat'
  });
 }
 zone(canvas,'natFrescoScene',{x:50,y:48,w:64,h:66},'Назови действие: '+item[0],()=>{active.correct=true;cue(item[0]);});
 command.textContent=item[0];
}
function showMotor(canvas,step,item,command){
 if(step===0&&AI['hand-paper']){
  canvas.style.backgroundImage='url("'+AI['hand-paper']+'")';canvas.classList.add('nat-v3-story-full');
 }else if(step===1){
  canvas.style.backgroundImage='url("'+BG.strength+'")';
  const box=el('div','nat-v3-fingers',canvas);
  ['Ладони домиком','Пальцы рамкой','Пальцы поперёк'].forEach((s,i)=>{const p=el('span','nat-v3-finger',box);p.textContent=['✋','🤲','🖐'][i];p.title=s;});
 }else{
  canvas.style.backgroundImage='url("'+BG.strength+'")';
  el('div','nat-v3-expander',canvas);
 }
 zone(canvas,'natHandPractice'+step,{x:51,y:48,w:65,h:64},'Повтори упражнение',()=>{active.correct=true;cue(item.instruction);canvas.classList.remove('nat-v3-gesture');void canvas.offsetWidth;canvas.classList.add('nat-v3-gesture');});
 command.textContent=item.instruction;
}
function showPose(canvas,step,item,command){
 const pic=step===0?EXTRA['gesture-up']:step===2?EXTRA['gesture-forward']:step===8?AI['circle-miss']:null;
 if(pic){canvas.style.backgroundImage='url("'+pic+'")';canvas.classList.add('nat-v3-story-full');}
 else if(step===8){canvas.style.backgroundImage='url("'+BG.pharaoh+'")';}
 else{
  canvas.style.backgroundImage='url("'+BG.pharaoh+'")';
  const focus=el('div','nat-v3-pose-focus',canvas),p=POSES[step];
  const bx=(p.x-p.w/2)/(100-p.w)*100,by=(p.y-p.h/2)/(100-p.h)*100;
  Object.assign(focus.style,{backgroundImage:'url("'+BG.pharaoh+'")',backgroundSize:(10000/p.w)+'% '+(10000/p.h)+'%',backgroundPosition:bx+'% '+by+'%'});
 }
 zone(canvas,'natPharaohPose'+step,{x:50,y:48,w:64,h:67},'Повтори: '+item.instruction,()=>{active.correct=true;cue(item.instruction);});
 command.textContent=item.instruction;
}
function render({level,step,quest,art,hero,item,command}){
 if(!quest||!item||level<0||level>5)return;
 active={level,step,correct:false};
 quest.classList.add('nat-cinema','nat-v3-mode');
 art.replaceChildren();hero.textContent='';
 const legacy=$('natVisualButton');if(legacy)legacy.hidden=true;
 let canvas=$('natCinematicCanvas');
 if(!canvas){canvas=el('div','nat-cinematic-canvas',quest);canvas.id='natCinematicCanvas';quest.insertBefore(canvas,quest.firstChild);
  const msg=el('span','nat-scene-reaction',quest);msg.id='natSceneReaction';msg.setAttribute('role','status');msg.setAttribute('aria-live','polite');}
 clearTimeout(reactionTimer);const reaction=$('natSceneReaction');if(reaction)reaction.textContent='';
 canvas.replaceChildren();canvas.className='nat-cinematic-canvas nat-v3-stage nat-cinematic--'+level;
 canvas.style.backgroundImage='none';canvas.style.backgroundPosition='center';canvas.style.backgroundSize='100% 100%';
 quest.style.backgroundImage='none';
 if(level===0)showMirror(canvas,step,item,command);
 else if(level===1)showChest(canvas,step,item,command);
 else if(level===2){
  canvas.style.backgroundImage='url("'+BG.snow[Math.min(step,3)]+'")';
  zone(canvas,'natSnowSquirrel',{x:43,y:44,w:32,h:50},'Прочитать строку',()=>cue('Повтори строку!'));
  command.textContent=item[0];
 }else if(level===3)showFresco(canvas,step,item,command);
 else if(level===4)showMotor(canvas,step,item,command);
 else showPose(canvas,step,item,command);
}
window.TivvigNatalyaVisuals=Object.freeze({render,debug:()=>({...active})});
})();
