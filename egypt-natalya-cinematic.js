/* Natalia rescue v4: scene-native, lightweight, one action per screen.
   A single image region is shown per exercise; all buttons retain stable IDs
   for room-authoritative Firebase click mirroring. */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const IMG={
 mirror:'images/nat-mirror-cinematic.webp',
 objects:'images/nat-chest-cinematic.webp',
 snow:[1,2,3,4].map(n=>'images/nat-snow-'+n+'.webp'),
 first:'images/nat-fresco-verbs-a.webp',
 fresco:'images/nat-fresco-cinematic.webp',
 strength:'images/nat-strength-cinematic.webp',
 pharaoh:'images/nat-pharaoh-cinematic.webp'
};
const AI=window.TivvigNatalyaAI||{};
const EXTRA=window.TivvigNatalyaAIExtra||{};
const ANIMALS=[
 {name:'обезьянка',x:37,y:27,w:16,h:24},
 {name:'крокодил',x:61,y:25,w:19,h:23},
 {name:'зайчик',x:30,y:47,w:15,h:23},
 {name:'львёнок',x:50,y:47,w:18,h:24},
 {name:'бегемот',x:70,y:51,w:17,h:22},
 {name:'слонёнок',x:40,y:70,w:18,h:24}
];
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
const CLEAN_FLOOR=[
 {x:14,y:90},{x:50,y:61},{x:50,y:89},{x:50,y:90},{x:53,y:90},
 {x:54,y:89},{x:72,y:35},{x:53,y:66},{x:63,y:90},{x:56,y:89}
];
function coverCollected(canvas,spot,index,src){
 const sample=CLEAN_FLOOR[index]||{x:50,y:80};
 const pad=1.6;
 const W=Math.min(100,spot.w+2*pad),H=Math.min(100,spot.h+2*pad);
 const target=el('div','nat-object-cleared',canvas);
 Object.assign(target.style,{
  left:(spot.x-W/2)+'%',top:(spot.y-H/2)+'%',width:W+'%',height:H+'%',
  backgroundImage:'url("'+src+'")',backgroundRepeat:'no-repeat',
  backgroundSize:(10000/W)+'% '+(10000/H)+'%',
  backgroundPosition:((sample.x-W/2)/(100-W)*100)+'% '+((sample.y-H/2)/(100-H)*100)+'%'
 });
 return target;
}
const FRESCO=[
 // Each of the first eight images depicts the EXACT corresponding action.
 ...Array.from({length:8},(_,i)=>({
  src:IMG.first,spot:{x:12.5+(i%4)*25,y:i<4?29:70,w:24,h:43}
 })),
 {src:IMG.first,spot:{x:37.5,y:70,w:24,h:43}}, // Running towards a ball
 {src:IMG.first,spot:{x:87.5,y:29,w:24,h:43},extra:'phone'},
 {src:IMG.fresco,spot:{x:82,y:25,w:18,h:22}},
 {src:AI['verb-cinema']||IMG.fresco,spot:AI['verb-cinema']?{x:50,y:50,w:100,h:100}:{x:71,y:53,w:22,h:22},ai:true},
 {src:IMG.fresco,spot:{x:37,y:51,w:25,h:24}},
 {src:IMG.fresco,spot:{x:82,y:51,w:22,h:23}},
 {src:AI['verb-swing']||IMG.first,spot:AI['verb-swing']?{x:50,y:50,w:100,h:100}:{x:37.5,y:70,w:24,h:43},ai:true},
 {src:IMG.fresco,spot:{x:63,y:51,w:28,h:25}}
];
const POSES=[
 {x:24,y:49,w:11,h:55},
 {x:32,y:49,w:11,h:55},
 {x:43,y:49,w:11,h:55},
 {x:55,y:49,w:11,h:55},
 {x:67,y:49,w:11,h:55},
 {x:32,y:49,w:11,h:55},
 {x:79,y:49,w:11,h:55},
 {x:55,y:49,w:11,h:55}
];
let state={level:-1,step:-1,src:'',hotspots:0,selected:false};
let flash=0;
function el(tag,cls,parent){
 const node=document.createElement(tag);node.className=cls;
 if(parent)parent.append(node);return node;
}
function putMessage(canvas,button,text,good){
 state.selected=!!good;
 const msg=$('natSceneReaction');if(msg)msg.textContent=text;
 if(button){button.classList.remove('is-activated','is-mistake');button.classList.add(good?'is-activated':'is-mistake');}
 canvas.classList.remove('nat-react');void canvas.offsetWidth;canvas.classList.add('nat-react');
 clearTimeout(flash);
 flash=setTimeout(()=>{canvas.classList.remove('nat-react');if(button)button.classList.remove('is-mistake');},700);
}
function zone(canvas,id,spot,label,active,callback){
 const b=el('button','nat-scene-zone'+(active?' is-target':''),canvas);
 b.id=id;b.type='button';b.setAttribute('aria-label',label);
 b.style.left=spot.x+'%';b.style.top=spot.y+'%';
 b.style.width=spot.w+'%';b.style.height=spot.h+'%';
 b.addEventListener('click',()=>callback(b));
 state.hotspots++;return b;
}
function crop(parent,src,spot,cls){
 const d=el('div',cls,parent);
 // Isolate an exact crop of existing hand-made AI scene art without recoding pixels.
 const bx=(spot.x-spot.w/2)/(100-spot.w)*100;
 const by=(spot.y-spot.h/2)/(100-spot.h)*100;
 Object.assign(d.style,{
  backgroundImage:'url("'+src+'")',
  backgroundSize:(10000/spot.w)+'% '+(10000/spot.h)+'%',
  backgroundPosition:bx+'% '+by+'%',
  backgroundRepeat:'no-repeat'
 });
 return d;
}
function veil(canvas){
 el('div','nat-scene-veil',canvas);
}
function panel(canvas,src,spot,cls){
 veil(canvas);
 return crop(canvas,src,spot,'nat-single-panel '+(cls||''));
}
function flyIntoChest(canvas,spot,src,index){
 const shard=crop(canvas,src,spot,'nat-flying-item');
 shard.style.maskImage='radial-gradient(ellipse,black 44%,transparent 77%)';
 shard.style.webkitMaskImage='radial-gradient(ellipse,black 44%,transparent 77%)';
 Object.assign(shard.style,{
  left:(spot.x-spot.w/2)+'%',top:(spot.y-spot.h/2)+'%',
  width:spot.w+'%',height:spot.h+'%'
 });
 const dx=(52-spot.x)*canvas.clientWidth/100;
 const dy=(37-spot.y)*canvas.clientHeight/100;
 if(shard.animate){
  const a=shard.animate([
   {transform:'translate(0,0) scale(1)',opacity:1},
   {transform:'translate('+dx*.5+'px,'+(dy-55)+'px) scale(.83) rotate(-8deg)',opacity:1,offset:.55},
   {transform:'translate('+dx+'px,'+dy+'px) scale(.13) rotate(12deg)',opacity:0}
  ],{duration:930,easing:'cubic-bezier(.22,.7,.24,1)',fill:'forwards'});
  a.onfinish=()=>{shard.remove();if(state.level===1&&state.step===index)coverCollected(canvas,spot,index,src);};
 }else{shard.style.opacity='0';setTimeout(()=>{shard.remove();if(state.level===1&&state.step===index)coverCollected(canvas,spot,index,src);},950);}
 const chest=canvas.querySelector('#natTreasureChest');
 chest?.classList.add('is-activated');
 setTimeout(()=>chest?.classList.remove('is-activated'),900);
}
function render({level,step,quest,art,hero,item,command}){
 if(!quest||level<0||level>5)return;
 quest.classList.add('nat-cinema');
 art.replaceChildren();hero.textContent='';
 const legacy=$('natVisualButton');if(legacy)legacy.hidden=true;
 clearTimeout(flash);
 let canvas=$('natCinematicCanvas');
 if(!canvas){
  canvas=document.createElement('div');canvas.id='natCinematicCanvas';canvas.className='nat-cinematic-canvas';
  quest.insertBefore(canvas,quest.firstChild);
  const response=el('span','nat-scene-reaction',quest);response.id='natSceneReaction';
  response.setAttribute('role','status');response.setAttribute('aria-live','polite');
 }
 canvas.replaceChildren();canvas.className='nat-cinematic-canvas nat-cinematic--'+level;
 const src=[IMG.mirror,IMG.objects,IMG.snow[Math.min(step,3)],
   FRESCO[step]?.src||IMG.first,IMG.strength,IMG.pharaoh][level];
 state={level,step,src,hotspots:0,selected:false};
 canvas.style.backgroundImage='url("'+src+'")';
 quest.style.backgroundImage='none';
 const reaction=$('natSceneReaction');if(reaction)reaction.textContent='';
 if(level===0){
  // Keep the original animal at near-native resolution inside Bastet's mirror.
  // Other animals are covered by the mirror's magical glass, not enlarged
  // or blurred into another interpolated picture.
  const spot=ANIMALS[step];
  const glass=el('div','nat-mirror-glass',canvas);
  glass.setAttribute('aria-hidden','true');
  const face=crop(canvas,src,spot,'nat-animal-focus nat-expression-'+step);
  Object.assign(face.style,{
   left:(spot.x-spot.w*.6)+'%',top:(spot.y-spot.h*.6)+'%',
   width:(spot.w*1.2)+'%',height:(spot.h*1.2)+'%'
  });
  const b=zone(canvas,'natMirrorAnimal'+step,{
    x:spot.x,y:spot.y,w:Math.max(16,spot.w*1.4),h:Math.max(25,spot.h*1.4)
   },'Повтори упражнение за '+spot.name,true,node=>{
     face.classList.remove('nat-animal-repeat');void face.offsetWidth;
     face.classList.add('nat-animal-repeat');
     putMessage(canvas,node,'Смотри на '+spot.name+' и повторяй!',true);
   });
  command.textContent=item.instruction;
 }else if(level===1){
  // Completed objects are gone from the source scene, replaced by
  // feather-blended floor texture rather than any solid covering rectangles.
  for(let i=0;i<step;i++)coverCollected(canvas,THINGS[i],i,src);
  THINGS.forEach((p,i)=>{
   if(i<step)return;
   zone(canvas,'natTreasure'+i,p,'Найти предмет: '+p.name,i===step,node=>{
    const good=i===step;
    putMessage(canvas,node,good?'Верно! '+item[2]:'Нужен другой предмет.',good);
    if(good&&!node.dataset.packed){
     node.dataset.packed='true';flyIntoChest(canvas,p,src,i);
    }
   });
  });
  zone(canvas,'natTreasureChest',{x:52,y:33,w:27,h:41},
   'Большой египетский сундук',false,node=>
    putMessage(canvas,node,'Назови предмет и положи его в сундук.',false));
  command.textContent='Найди: '+item[0]+'. Для чего он нужен?';
 }else if(level===2){
  const spot={x:39,y:43,w:29,h:51};
  zone(canvas,'natSnowSquirrel',spot,'Белка и Апоп',true,node=>
   putMessage(canvas,node,'Повтори строку.',true));
  command.textContent=item[0];
 }else if(level===3){
  const frameData=FRESCO[step];
  if(frameData.ai&&frameData.src.startsWith('data:')){
   canvas.classList.add('nat-ai-full');
  }else panel(canvas,frameData.src,frameData.spot,'nat-fresco-panel');
  if(frameData.extra==='phone'){
   el('div','nat-prop-phone',canvas).setAttribute('aria-hidden','true');
  }else if(frameData.extra==='movie'){
   const picture=el('div','nat-prop-movie',canvas);
   picture.setAttribute('aria-hidden','true');
   crop(picture,IMG.first,{x:37.5,y:70,w:24,h:43},'nat-screen-picture');
  }else if(frameData.extra==='swing'){
   el('div','nat-prop-swing',canvas).setAttribute('aria-hidden','true');
  }
  zone(canvas,'natFrescoScene',{x:50,y:49,w:61,h:66},
   'Рассмотреть действие: '+item[0],true,node=>
    putMessage(canvas,node,'Расскажи: '+item[0],true));
  command.textContent=item[0];
 }else if(level===4){
  if(step===0&&AI['hand-paper']){
   canvas.style.backgroundImage='url("'+AI['hand-paper']+'")';
   canvas.classList.add('nat-ai-full');
   zone(canvas,'natHandPractice'+step,{x:50,y:49,w:68,h:72},
     'Повторить упражнение с листом',true,node=>{
      putMessage(canvas,node,'Силач старается! Скомкай лист одной рукой.',true);
      canvas.classList.add('nat-paper-react');
     });
   command.textContent=item.instruction;
   return;
  }
  veil(canvas);
  const demo=el('div','nat-hand-demo nat-hand-'+step,canvas);
  if(step===1){
   for(let i=0;i<3;i++){
    const hand=el('div','nat-finger-gesture nat-gesture-'+i,demo);
    hand.textContent=['☝','✌','🖐'][i];hand.setAttribute('aria-hidden','true');
   }
  }else{
   el('div','nat-expander',demo).setAttribute('aria-hidden','true');
  }
  zone(canvas,'natHandPractice'+step,{x:50,y:50,w:60,h:65},
   'Повторить упражнение: '+item.name,true,node=>{
    demo.classList.remove('nat-demo-play');void demo.offsetWidth;
    demo.classList.add('nat-demo-play');
    putMessage(canvas,node,item.instruction,true);
  });
  command.textContent=item.instruction;
 }else if(level===5){
  if(step<8){
   const sceneAI=(step===0?EXTRA['gesture-up']:step===2?EXTRA['gesture-forward']:null);
   if(sceneAI){
    canvas.style.backgroundImage='url("'+sceneAI+'")';canvas.classList.add('nat-ai-full');
   }else{
    panel(canvas,src,POSES[step],'nat-pose-panel nat-pose-'+step);
   }
   zone(canvas,'natPharaohPose'+step,{x:50,y:49,w:58,h:68},
    'Повторить движение '+item.name,true,node=>
     putMessage(canvas,node,item.instruction,true));
  }else{
   if(AI['circle-miss']){
    canvas.style.backgroundImage='url("'+AI['circle-miss']+'")';
    canvas.classList.add('nat-ai-full');
   }else{
    veil(canvas);
    const paper=el('div','nat-peck-paper',canvas);
    for(let i=0;i<3;i++)el('i','nat-peck-dot nat-peck-dot-'+i,paper);
   }
   zone(canvas,'natPharaohPose'+step,{x:50,y:54,w:55,h:59},
     'Поставить три точки в круге',true,node=>{
       putMessage(canvas,node,'У тебя получается лучше! Поставь три точки внутри круга.',true);
       canvas.classList.remove('nat-peck-success');void canvas.offsetWidth;canvas.classList.add('nat-peck-success');
     });
  }
  command.textContent=item.instruction;
 }
}
window.TivvigNatalyaVisuals=Object.freeze({render,images:IMG,debug:()=>({...state})});
})();