/* Egyptian Natalia rescue: high-resolution authored story art and scene-native hotspots.
   Pure visual extension: six original therapist levels, confirmation, persistence,
   unlocking and co-op room authority are owned by egypt-natalya-rescue.js.
 */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const IMG={
 mirror:'images/nat-mirror-cinematic.webp',
 objects:'images/nat-chest-cinematic.webp',
 snow:[1,2,3,4].map(n=>'images/nat-snow-'+n+'.webp'),
 fresco:'images/nat-fresco-cinematic.webp',
 frescoFirst:'images/nat-fresco-verbs-a.webp',
 strength:'images/nat-strength-cinematic.webp',
 pharaoh:'images/nat-pharaoh-cinematic.webp',
 finale:'images/nat-finale-lada-cinematic.webp'
};
const MIRROR=[
 {name:'обезьянка',x:37,y:27,w:16,h:24},
 {name:'крокодил',x:61,y:25,w:19,h:23},
 {name:'бегемот',x:70,y:51,w:17,h:22},
 {name:'зайчик',x:30,y:47,w:15,h:23},
 {name:'львёнок',x:50,y:47,w:18,h:24},
 {name:'слонёнок',x:40,y:70,w:18,h:24}
];
// These are directly drawn objects in the supplied full-frame treasure scene.
const THINGS=[
 {name:'Мангал',x:13,y:51,w:17,h:18},
 {name:'Лопата',x:29,y:51,w:12,h:28},
 {name:'Пенал',x:11,y:76,w:16,h:15},
 {name:'Кукла',x:29,y:77,w:18,h:24},
 {name:'Лупа',x:44,y:80,w:13,h:23},
 {name:'Булавка',x:60,y:79,w:15,h:13},
 {name:'Палатка',x:82,y:39,w:23,h:30},
 {name:'Баклажан',x:65,y:69,w:16,h:15},
 {name:'Лыжи',x:83,y:70,w:18,h:32},
 {name:'Ластик',x:75,y:84,w:13,h:12}
];
const SQUIRRELS=[
 {x:39,y:38,w:30,h:47},
 {x:41,y:43,w:28,h:48},
 {x:37,y:49,w:28,h:48},
 {x:41,y:36,w:31,h:51}
];
// Mural coordinates correspond to actual painted scenes, top/middle/bottom friezes.
const FRESCO=[
 {name:'плавает',x:20,y:26,w:19,h:18},
 {name:'работает с тканью',x:20,y:75,w:16,h:23},
 {name:'гуляет с собакой',x:19,y:50,w:20,h:23},
 {name:'читает',x:40,y:27,w:16,h:19},
 {name:'поёт',x:57,y:25,w:12,h:19},
 {name:'играет',x:72,y:25,w:15,h:19},
 {name:'наблюдает за птицами',x:53,y:76,w:17,h:22},
 {name:'занимается хозяйством',x:21,y:76,w:16,h:21},
 {name:'движется',x:63,y:53,w:20,h:22},
 {name:'разговаривает',x:57,y:25,w:13,h:21},
 {name:'подметает',x:83,y:27,w:17,h:20},
 {name:'смотрит представление',x:71,y:53,w:22,h:22},
 {name:'покупает фрукты',x:39,y:52,w:22,h:22},
 {name:'спит',x:84,y:52,w:15,h:23},
 {name:'играет с мячом',x:75,y:75,w:19,h:21},
 {name:'танцует',x:65,y:52,w:19,h:24}
];
const STRENGTH=[
 {name:'камень и руки',x:18,y:49,w:29,h:57},
 {name:'положение пальцев',x:49,y:50,w:24,h:40},
 {name:'тренировка кисти',x:79,y:48,w:23,h:50}
];
const PHARAOH=[
 {name:'руки вверх',x:23,y:52,w:13,h:53},
 {name:'одна рука вверх',x:32,y:52,w:13,h:52},
 {name:'руки вперёд',x:43,y:52,w:13,h:52},
 {name:'руки вниз',x:55,y:52,w:13,h:52},
 {name:'руки в стороны',x:67,y:52,w:13,h:52},
 {name:'руки за спину',x:79,y:52,w:13,h:52}
];
let state={level:-1,step:-1,src:'',hotspots:0,active:0,selected:false};
let flashHandle=0;
function zone(canvas,id,spot,label,isActive,handler){
 const b=document.createElement('button');b.type='button';b.id=id;
 b.className='nat-scene-zone'+(isActive?' is-target':'');
 b.style.left=spot.x+'%';b.style.top=spot.y+'%';
 b.style.width=spot.w+'%';b.style.height=spot.h+'%';
 b.setAttribute('aria-label',label);
 if(isActive)b.setAttribute('aria-current','step');
 b.addEventListener('click',()=>handler(b));
 canvas.append(b);state.hotspots++;
 return b;
}
function visualResponse(canvas,button,text,correct){
 state.active++;state.selected=!!correct;
 const h=$('natSceneReaction');
 if(h)h.textContent=text;
 canvas.querySelectorAll('.nat-scene-zone').forEach(el=>el.classList.remove('is-activated','is-mistake'));
 button.classList.add(correct?'is-activated':'is-mistake');
 canvas.classList.remove('nat-react');void canvas.offsetWidth;canvas.classList.add('nat-react');
 if(flashHandle)clearTimeout(flashHandle);
 flashHandle=setTimeout(()=>{canvas.classList.remove('nat-react');button.classList.remove('is-mistake');},680);
}
function render({level,step,quest,art,hero,item,command}){
 if(!quest)return;
 quest.classList.add('nat-cinema');
 art.replaceChildren();hero.textContent='';
 const visual=$('natVisualButton');if(visual)visual.hidden=true;
 if(flashHandle)clearTimeout(flashHandle);
 let canvas=$('natCinematicCanvas');
 if(!canvas){canvas=document.createElement('div');canvas.id='natCinematicCanvas';canvas.className='nat-cinematic-canvas';
  const reaction=document.createElement('span');reaction.id='natSceneReaction';reaction.className='nat-scene-reaction';reaction.setAttribute('role','status');reaction.setAttribute('aria-live','polite');
  quest.insertBefore(canvas,quest.firstChild);quest.append(reaction);
 }
 canvas.replaceChildren();canvas.className='nat-cinematic-canvas nat-cinematic--'+level;
 let src=[IMG.mirror,IMG.objects,IMG.snow[step],step<8?IMG.frescoFirst:IMG.fresco,IMG.strength,IMG.pharaoh][level]||IMG.mirror;
 state={level,step,src,hotspots:0,active:0,selected:false};
 canvas.style.backgroundImage='url("'+src+'")';
 quest.style.backgroundImage='none';
 const reaction=$('natSceneReaction');if(reaction)reaction.textContent='';
 // Different touchable characters inside one true full-bleed cinematic picture.
 if(level===0){
  command.textContent=item.instruction;
  MIRROR.forEach((spot,i)=>zone(canvas,'natMirrorAnimal'+i,spot,
   'Повторить движение вместе с персонажем: '+spot.name,i===step,b=>{
    const ok=i===step;visualResponse(canvas,b,ok?'Повтори движение за '+spot.name+'!':'Сейчас упражнение: '+item.name,ok);
   }));
 }else if(level===1){
  command.textContent='Найди '+item[0].toLowerCase()+'. Для чего он нужен?';
  THINGS.forEach((spot,i)=>zone(canvas,'natTreasure'+i,spot,'Рассмотреть предмет: '+spot.name,i===step,b=>{
   const ok=i===step;
   visualResponse(canvas,b,ok?'Вот '+item[0].toLowerCase()+'! Расскажи, для чего он нужен.':'Это '+spot.name.toLowerCase()+'. А где '+item[0].toLowerCase()+'?',ok);
  }));
  // The open painted treasure chest is also physically clickable.
  zone(canvas,'natTreasureChest',{x:52,y:33,w:28,h:40},'Исследовать большой египетский сундук',false,b=>{
   visualResponse(canvas,b,'Сундук полон вещей. Найди '+item[0].toLowerCase()+'.',false);
  });
 }else if(level===2){
  const p=SQUIRRELS[step];
  command.textContent=item[0];
  zone(canvas,'natSnowSquirrel',p,'Белка против Апопа — оживить зимний бой',true,b=>{
   visualResponse(canvas,b,'Белка атакует Апопа! Повторите строку.',true);
  });
  zone(canvas,'natSnowApop',{x:78,y:53,w:28,h:63},'Посмотреть, как Апоп уворачивается от белки',false,b=>{
   visualResponse(canvas,b,'Апоп не сдаётся. Белка снова атакует!',false);
  });
 }else if(level===3){
  command.textContent=item[0];
  const p=step<8?{x:12.5+(step%4)*25,y:step<4?26:73,w:23,h:39}:(FRESCO[step]||FRESCO[0]);
  zone(canvas,'natFrescoScene',p,'Оживить сцену египетской фрески: '+item[0],true,b=>{
   visualResponse(canvas,b,'Скажи целиком: '+item[0],true);
  });
  // All other murals stay part of the generated masonry, not UI buttons.
 }else if(level===4){
  const p=STRENGTH[step];
  STRENGTH.forEach((spot,i)=>zone(canvas,'natStrongman'+i,spot,
   'Египетский силач: '+spot.name,step===i,b=>{
    const ok=i===step;visualResponse(canvas,b,ok?'Силач помогает! А теперь сделай упражнение.':'Попробуем упражнение '+item.name+'.',ok);
   }));
 }else if(level===5){
  const poses=step===0?[0,1,2,3]:step===1?[4,5,2,3]:[2,3,4];
  command.textContent=item.instruction;
  poses.forEach((pose,i)=>zone(canvas,'natPharaohPose'+i,PHARAOH[pose],
    'Поза фараона: '+PHARAOH[pose].name,true,b=>{
     visualResponse(canvas,b,step===2?'Птички клюют: три точки в круге.':'Повтори движение: '+PHARAOH[pose].name,true);
    }));
 }
}
window.TivvigNatalyaVisuals=Object.freeze({render,images:IMG,debug:()=>({...state})});
})();