/* Hippo rescue: spatial relationships, different calves, three long-hold bubbles, 3 real photos.
   Fixed IDs and room-authoritative clicks keep iPad/PC co-op deterministic. */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const scene=$('scene'),task=$('task'),fact=$('fact'),progress=$('progress'),controls=$('controls');
const ART='images/egypt-zoo-hippo-scene.webp';
const coop=new URLSearchParams(location.search).get('coop')==='1'&&window.parent!==window;
const babies=[
 {x:29,y:70,size:1.04,v:1},{x:46,y:76,size:1.13,v:2},
 {x:64,y:76,size:.76,v:0,ours:true},{x:83,y:71,size:1.08,v:3}
];
const places={
 reeds:{x:22,y:55,label:'в камышах'},lotus:{x:50,y:77,label:'за лотосом'},
 rocks:{x:84,y:69,label:'между камнями'},front:{x:73,y:63,label:'перед большим камнем'}
};
const rounds=[
 {target:'lotus',prompt:'Малыш спрятался ЗА ЛОТОСОМ. Где он?',choices:['reeds','lotus','rocks']},
 {target:'rocks',prompt:'Теперь малыш МЕЖДУ КАМНЯМИ!',choices:['reeds','lotus','rocks']},
 {target:'reeds',prompt:'Теперь он В КАМЫШАХ!',choices:['reeds','lotus','rocks']},
 {target:'front',prompt:'Последний раз: ПЕРЕД БОЛЬШИМ КАМНЕМ!',choices:['reeds','lotus','front']}
];
const pictures=[
 {src:'images/zoo-reward-hippo.webp',title:'Малыш на маминой спине',fact:'Малыш бегемота может отдыхать прямо на спине мамы.',author:'Adam Jones',license:'CC BY-SA 2.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/2.0/',source:'Hippopotamus Calf on Back of Mother - Mikumi National Park - Tanzania (8892763085).jpg'},
 {src:'images/zoo-reward-hippo-family.webp',title:'Мама и детёныш в реке',fact:'Малыши держатся рядом с мамами даже в воде.',author:'Nash dvd',license:'Public domain',licenseUrl:'https://commons.wikimedia.org/wiki/Commons:Public_domain',source:'Mother hippo with her baby.jpg'},
 {src:'images/zoo-reward-hippo-mouth.webp',title:'Огромная пасть!',fact:'Бегемот может открыть пасть очень широко.',author:'Jon Connell',license:'CC BY 2.0',licenseUrl:'https://creativecommons.org/licenses/by/2.0/',source:'Hippo mouth opening.jpg'}
];
const bubbleCoords=[[27,37],[51,33],[75,40]],HOLD_MS=1000;
let phase='find',round=0,wrong=0,finished=false,busy=false,photoIndex=0;
let interval=0,active=null,transition=0,spriteNo=0;
const held=new Set(),awaiting=new Set();
function el(tag,cls,parent,text){
 const e=document.createElement(tag);if(cls)e.className=cls;
 if(text!==undefined)e.textContent=text;if(parent)parent.append(e);return e;
}
function btn(parent,id,cls,label,action){
 const b=el('button',cls,parent);b.type='button';b.id=id;b.setAttribute('aria-label',label);
 if(action)b.addEventListener('click',action);return b;
}
function place(e,x,y){e.style.left=x+'%';e.style.top=y+'%';}
function prompt(s){task.textContent=s;fact.classList.add('hidden');}
function dotProgress(){
 progress.replaceChildren();
 const index=phase==='find'?0:phase==='hide'?1:2;
 for(let i=0;i<3;i++)el('span','dot'+(i<index||finished?' on':''),progress);
}
function openStage(c){
 scene.replaceChildren();
 const w=el('div','zoo-stage hippo-rescue '+c,scene);
 w.style.backgroundImage='url("'+ART+'")';w.setAttribute('role','group');
 w.setAttribute('aria-label','Мама-бегемотиха и её малыш на Ниле');
 scene.style.setProperty('--zoo-scene','url("'+ART+'")');
 dotProgress();
 window.TivvigZooLife?.stage(w,'hippo',phase==='find'?0:phase==='hide'?1:2);
 return w;
}
function effect(w,x,y,type='splash'){
 const s=el('span','hippo-rescue-effect hippo-rescue-effect--'+type,w);
 place(s,x,y);s.setAttribute('aria-hidden','true');
 s.addEventListener('animationend',()=>s.remove(),{once:true});
}
function visitors(w){
 if(w.querySelectorAll('.zoo-visitor').length<3)window.TivvigZooLife?.react(w,'hippo',round);
}
function babySvg(v,flower){
 const palettes=[
 ['#cfa391','#8a5e61','#543d47'],['#c0a49c','#7b5b61','#4a3a43'],
 ['#c9b095','#886a54','#51433c'],['#d0a9a1','#967074','#58464b']
 ];
 const [light,mid,dark]=palettes[v%4],n='hippog'+(++spriteNo);
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 250 184');svg.setAttribute('aria-hidden','true');
 svg.innerHTML=
 '<defs><radialGradient id="'+n+'" cx="38%" cy="24%" r="81%"><stop stop-color="'+light+'"/><stop offset=".57" stop-color="'+mid+'"/><stop offset="1" stop-color="'+dark+'"/></radialGradient></defs>'+
 '<path d="M25 125Q36 83 82 76Q150 68 194 100Q219 124 207 147Q115 180 33 148Z" fill="url(#'+n+')" stroke="'+dark+'" stroke-width="3"/>'+
 '<path d="M64 81Q51 28 116 21Q175 15 195 79Q198 113 172 134Q116 153 83 123Q65 106 64 81Z" fill="url(#'+n+')" stroke="'+dark+'" stroke-width="3"/>'+
 '<path d="M78 46Q47 23 58 14Q76 7 92 37Z" fill="url(#'+n+')" stroke="'+dark+'" stroke-width="3"/>'+
 '<path d="M173 41Q186 8 205 16Q217 29 188 58Z" fill="url(#'+n+')" stroke="'+dark+'" stroke-width="3"/>'+
 '<path d="M70 39Q65 24 72 22Q82 24 84 40ZM180 38Q194 22 200 29Q197 43 187 47Z" fill="#df9aa4" opacity=".85"/>'+
 '<ellipse cx="96" cy="71" rx="13" ry="15" fill="#e1cfb6"/><ellipse cx="165" cy="72" rx="13" ry="15" fill="#e1cfb6"/>'+
 '<ellipse cx="97" cy="73" rx="8" ry="11" fill="#25282a"/><ellipse cx="164" cy="73" rx="8" ry="11" fill="#25282a"/>'+
 '<circle cx="94" cy="69" r="3.5" fill="white"/><circle cx="162" cy="69" r="3.5" fill="white"/>'+
 '<path d="M53 109Q52 79 105 84Q141 79 188 89Q224 102 207 126Q190 151 131 151Q70 150 56 137Q51 121 53 109Z" fill="url(#'+n+')" stroke="'+dark+'" stroke-width="3"/>'+
 '<ellipse cx="82" cy="111" rx="17" ry="12" fill="'+dark+'" opacity=".58"/><ellipse cx="183" cy="112" rx="17" ry="12" fill="'+dark+'" opacity=".58"/>'+
 '<ellipse cx="83" cy="108" rx="6" ry="5" fill="#1d2529"/><ellipse cx="184" cy="109" rx="6" ry="5" fill="#1d2529"/>'+
 '<path d="M89 137Q126 145 166 133" fill="none" stroke="'+dark+'" stroke-width="3" opacity=".7"/>'+
 '<ellipse cx="124" cy="153" rx="111" ry="13" fill="#4ba6b2" opacity=".35"/>'+
 '<path d="M16 147Q72 141 103 150T187 148T237 150" fill="none" stroke="#d8f9f1" stroke-width="3" opacity=".75"/>'+
 (flower?'<g transform="translate(189 23)"><path d="M0 4Q-14-17-5-20Q5-16 3 6Q18-12 24-7Q26 8 5 12Q13 27-2 29Q-13 21 0 4Z" fill="#ffadca" stroke="#ffe9ef" stroke-width="3"/><circle cx="4" cy="9" r="5" fill="#e6c46b"/></g>':'');
 return svg;
}
function baby(w,id,x,y,size,v,ours,cb,peek=false){
 const b=btn(w,id,'hippo-baby'+(peek?' hippo-baby--peek':''),ours?'Малыш с цветком на ухе':'Маленький бегемот',cb);
 place(b,x,y);b.style.setProperty('--size',size);
 b.append(babySvg(v,ours&&!peek));return b;
}
function wrongTap(w,x,y){
 wrong++;effect(w,x,y);visitors(w);
 prompt(phase==='find'?'Это другой малыш! Наш — самый маленький, с цветком на ушке.':
  'Тут другой малыш. Посмотри, что значит нужное слово.');
}
function delay(fn,ms){clearTimeout(transition);transition=setTimeout(fn,ms);}
function find(){
 const w=openStage('hippo-rescue--find');
 const n=el('span','hippo-rescue-mom',w,'Мама ищет малыша');n.setAttribute('aria-hidden','true');
 babies.forEach((d,i)=>{
  const b=baby(w,'hippoBaby'+i,d.x,d.y,d.size,d.v,!!d.ours,()=>{
   if(phase!=='find'||busy)return;
   if(!d.ours){wrongTap(w,d.x,d.y);b.classList.add('is-wrong');return;}
   busy=true;b.classList.add('is-found');
   effect(w,d.x,d.y,'success');
   prompt('Вот он! А теперь малыш играет в прятки.');
   delay(()=>{phase='hide';round=0;busy=false;render();},1050);
  });
  b.style.setProperty('--delay',i*.16+'s');
 });
 prompt('Найди самого маленького бегемотика — с цветком на ушке.');
}
function hide(){
 const step=rounds[round],w=openStage('hippo-rescue--hide');
 step.choices.forEach((key,i)=>{
  const p=places[key],correct=key===step.target;
  const b=btn(w,'hippoPlace'+i,'hippo-place hippo-place--'+key,'Проверить '+p.label,()=>{
   if(phase!=='hide'||busy)return;
   if(!correct){wrongTap(w,p.x,p.y);b.classList.add('is-wrong');return;}
   busy=true;b.classList.add('is-found');
   b.querySelector('.hippo-peek')?.replaceChildren(babySvg(0,true));
   effect(w,p.x,p.y,'success');
   prompt('Нашёлся! Он был '+p.label+'.');
   delay(()=>{round++;busy=false;
    if(round===rounds.length){phase='bubbles';round=0;}render();
   },1050);
  });
  place(b,p.x,p.y);
  const peeking=el('span','hippo-peek',b);peeking.append(babySvg((i+1)%4,false));
  el('span','hippo-cover hippo-cover--'+key,b);
 });
 prompt(step.prompt);
}
function resetHold(reset=true){
 if(interval)clearInterval(interval);interval=0;
 if(!active)return;
 const b=active.button;
 b.classList.remove('is-holding');
 if(reset&&!held.has(active.i)&&!awaiting.has(active.i))b.style.setProperty('--fill','0%');
 active=null;
}
function resolved(i){
 if(phase!=='bubbles'||busy||held.has(i))return;
 awaiting.delete(i);held.add(i);
 const b=$('hippoBubble'+i);
 if(b){b.disabled=true;b.classList.add('is-done');b.style.setProperty('--fill','100%');}
 const w=scene.querySelector('.hippo-rescue');
 if(w){effect(w,bubbleCoords[i][0],bubbleCoords[i][1],'success');visitors(w);}
 prompt('Пузырьки воздуха: '+held.size+' из 3.');
 if(held.size===3){busy=true;delay(()=>reunion(),800);}
}
function complete(i){
 const b=$('hippoBubble'+i);
 if(!b||held.has(i)||awaiting.has(i)||phase!=='bubbles')return;
 awaiting.add(i);resetHold(false);b.style.setProperty('--fill','100%');
 if(coop)window.dispatchEvent(new CustomEvent('tivvig:request-click',{detail:{selector:'#hippoBubble'+i}}));
 else b.click();
}
function startHold(i,e){
 if(phase!=='bubbles'||busy||held.has(i)||awaiting.has(i))return;
 resetHold();
 const b=$('hippoBubble'+i);if(!b)return;
 active={i,button:b,started:performance.now()};
 b.classList.add('is-holding');
 if(e?.pointerId!==undefined)try{b.setPointerCapture(e.pointerId);}catch{}
 interval=setInterval(()=>{
  if(!active||active.i!==i)return;
  const percent=Math.min(100,(performance.now()-active.started)*100/HOLD_MS);
  b.style.setProperty('--fill',percent.toFixed(1)+'%');
  if(percent>=100)complete(i);
 },30);
}
function bubbles(){
 const w=openStage('hippo-rescue--bubbles');
 const tint=el('span','hippo-rescue-water',w);tint.setAttribute('aria-hidden','true');
 const calf=baby(w,'hippoRescueCalf',51,77,1.26,0,true);calf.disabled=true;calf.tabIndex=-1;
 for(let i=0;i<3;i++){
  const [x,y]=bubbleCoords[i];
  const b=btn(w,'hippoBubble'+i,'hippo-bubble','Удержать пузырёк воздуха '+(i+1),e=>{if(!e.isTrusted)resolved(i);});
  b.dataset.tivvigLocalHold='1';place(b,x,y);b.style.setProperty('--fill',held.has(i)?'100%':'0%');
  el('span','hippo-bubble-inner',b);
  if(held.has(i)){b.disabled=true;b.classList.add('is-done');}
  b.addEventListener('pointerdown',e=>{if(e.button!==undefined&&e.button!==0)return;e.preventDefault();startHold(i,e);});
  b.addEventListener('pointerup',()=>{if(active?.i===i)resetHold();});
  b.addEventListener('pointercancel',()=>{if(active?.i===i)resetHold();});
  b.addEventListener('lostpointercapture',()=>{if(active?.i===i)resetHold();});
  b.addEventListener('keydown',e=>{
   if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();startHold(i);}
  });
  b.addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter')resetHold();});
 }
 prompt('Помоги малышу! Удерживай три больших пузырька воздуха.');
}
function reunion(){
 resetHold();
 const w=openStage('hippo-rescue--reunion');
 baby(w,'hippoReunionBaby',66,73,1.5,0,true);
 w.classList.add('is-happy');prompt('Ура! Малыш снова рядом с мамой.');
 delay(finish,1400);
}
function showPhoto(index){
 photoIndex=(index+pictures.length)%pictures.length;
 const p=pictures[photoIndex],img=$('hippoRewardPhoto');
 img.src=p.src;img.alt='Настоящие бегемоты: '+p.title;
 img.onerror=()=>{if(!img.src.endsWith('/zoo-reward-hippo.webp'))img.src='images/zoo-reward-hippo.webp';};
 $('hippoPhotoTitle').textContent=p.title;
 $('hippoPhotoFact').textContent=p.fact;
 const c=$('hippoPhotoCredits');c.replaceChildren();
 const a=el('a','',c,'Фото: '+p.author);a.href='https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(p.source);a.target='_blank';a.rel='noopener noreferrer';
 c.append(document.createTextNode(' · '));
 const lic=el('a','',c,p.license);lic.href=p.licenseUrl;lic.target='_blank';lic.rel='noopener noreferrer';
 const dots=$('hippoPhotoDots');dots.replaceChildren();
 for(let i=0;i<pictures.length;i++)el('span','hippo-photo-dot'+(i===photoIndex?' is-on':''),dots);
}
function finish(){
 phase='reward';finished=true;busy=false;round=0;
 window.TivvigZooReward?.markCompleted('hippo');
 scene.replaceChildren();
 const fig=el('figure','hippo-gallery',scene);fig.id='zooPhotoReward';
 fig.setAttribute('aria-label','Три фотографии настоящих бегемотов');
 const img=el('img','hippo-gallery-photo',fig);img.id='hippoRewardPhoto';img.decoding='async';
 el('div','hippo-gallery-shade',fig).setAttribute('aria-hidden','true');
 const cap=el('figcaption','hippo-gallery-caption',fig);
 el('strong','hippo-gallery-title',cap).id='hippoPhotoTitle';
 el('span','hippo-gallery-fact',cap).id='hippoPhotoFact';
 el('span','zoo-photo-credits hippo-gallery-credits',cap).id='hippoPhotoCredits';
 const nav=el('div','hippo-gallery-nav',fig);
 btn(nav,'hippoPhotoPrev','hippo-gallery-arrow','Предыдущее фото',()=>showPhoto(photoIndex-1)).textContent='‹';
 el('span','hippo-gallery-dots',nav).id='hippoPhotoDots';
 btn(nav,'hippoPhotoNext','hippo-gallery-arrow','Следующее фото',()=>showPhoto(photoIndex+1)).textContent='›';
 controls.classList.remove('hidden');dotProgress();
 prompt('Малыш дома! Посмотри настоящих бегемотов.');
 showPhoto(0);
}
function render(){
 clearTimeout(transition);
 if(phase==='find')find();
 if(phase==='hide')hide();
 if(phase==='bubbles')bubbles();
}
function restart(){
 clearTimeout(transition);resetHold();
 phase='find';round=0;wrong=0;finished=false;busy=false;photoIndex=0;
 held.clear();awaiting.clear();controls.classList.add('hidden');fact.classList.add('hidden');render();
}
$('restart')?.addEventListener('click',restart);
window.addEventListener('pagehide',()=>{clearTimeout(transition);resetHold();});
window.addEventListener('blur',()=>resetHold());
document.addEventListener('visibilitychange',()=>{if(document.hidden)resetHold();});
window.TivvigZooDebug=Object.freeze({
 state:()=>({animal:'hippo',phase,round,wrong,finished,busy,completedBubbles:held.size,photoIndex,sub:0}),
 rounds:[2,'lotus','rocks','reeds','front'],
 holdMs:HOLD_MS,photoCount:pictures.length,restart
});
render();
})();
