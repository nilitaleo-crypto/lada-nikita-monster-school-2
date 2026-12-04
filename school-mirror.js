(()=>{'use strict';
const $=id=>document.getElementById(id),scene=$('mirrorScene'),image=$('mirrorArt'),corrected=$('mirrorCorrected'),face=$('mirrorFace'),title=$('mirrorTitle'),cue=$('mirrorCue'),shape=$('mirrorShape'),host=$('mirrorButtons'),load=$('mirrorLoad'),status=$('mirrorStatus'),retry=$('mirrorRetry'),hint=$('mirrorHint'),note=$('mirrorNote'),noteText=$('mirrorNoteText');
const base='images/magic-school/daily/sharks/mirror-gym/';
const assets={
 menu:{file:'menu.webp',size:1900446,sha:'66ba8dcce94169389050e7a6f5330787f5a639eff20565c1766efb6026fc8e38',w:1672,h:941},
 fence:{file:'fence.webp',size:1920758,sha:'d205dc943c0090aa9249148b4b5ffcbe88f06758c1f0ad613be321f7dca38f63',w:1448,h:1086},
 window:{file:'window.webp',size:1845160,sha:'3548034ff2d5248a948d0abca122b5d1470a67b4d9af417446e15d116b071086',w:1448,h:1086},
 tube:{file:'tube.webp',size:1904040,sha:'3bdc583f3cf985c736474487487572d58613472c6bc7967a477e205e528f151a',w:1448,h:1086},
 faces:{file:'faces.webp',size:1601716,sha:'d65e1283daf60be778d2ab2a2bf67e012405fb12ad3b224c38fcdb17092ae253',w:1536,h:1024}
};
// Instructions recovered from the previous Natalya lesson (archived commit df4fd5f).
// Generated visuals are illustrative, never an automatic clinical assessment.
const warmup='По памятке из прошлой игры: забор — слоник — окно — трубочка, 4 круга.';
const exercises=[
 {name:'Обезьянка',asset:'faces',steps:[{cell:0,cue:'Спрячь нижнюю губу.'},{cell:1,cue:'Спрячь верхнюю губу.'},{cell:2,cue:'Спрячь обе губы.'}],adult:'Каждый вариант удерживать 5 секунд, отработать около 30 секунд. Не прикусывать больно. Взрослый уточняет положение губ.'},
 {name:'Крокодил',asset:'faces',steps:[{cell:5,cue:'Зубы вместе. Покажи нижние зубы. Образец показывает взрослый.'}],adult:'Зубы вместе. Опускаем только нижнюю губу, не двигая верхней. Повторить 10 раз. Зеркало здесь нейтральное: точная демонстрация — взрослым.'},
 {name:'Забор',asset:'fence',steps:[{cue:'Зубы вместе.'}],adult:warmup+' «Забор» — зубы вместе.'},
 {name:'Слоник',asset:'faces',steps:[{cell:4,cue:'Вытяни губы вперёд.'}],adult:warmup+' «Слоник» — губы вперёд.'},
 {name:'Окно',asset:'window',steps:[{cue:'Широко открой рот.'}],adult:warmup+' «Окно» — широкий рот.'},
 {name:'Трубочка',asset:'tube',steps:[{cue:'Округли губы.'}],adult:warmup+' «Трубочка» — губы округлить.'},
 {name:'Поцелуйчики',asset:'faces',steps:[{cell:4,cue:'Сомкнутыми губами нарисуй круг.',shape:'○'},{cell:4,cue:'Нарисуй треугольник.',shape:'△'},{cell:4,cue:'Нарисуй квадрат.',shape:'□'},{cell:4,cue:'Нарисуй букву А.',shape:'А'}],adult:'Сомкнутыми вытянутыми губами нарисовать круг, треугольник, квадрат и букву А. По памятке — около 1 минуты.'},
 {name:'Штанга',asset:'faces',steps:[{cell:5,cue:'Только вместе со взрослым.'}],adult:'По прошлой памятке: кончик языка прижимает ватную палочку к бугоркам за верхними зубами (альвеолам). Только под наблюдением взрослого; до 1 минуты, прекратить при дискомфорте, не помещать палочку глубоко в рот. Зеркало не демонстрирует работу с палочкой.'}
];
const online=new URLSearchParams(location.search).get('coop')==='1'&&window.parent!==window;
const cache=new Map();let current=-1,stage=0,revision=0,generation=0,controller=null,disposed=false,busy=false;
function canInteract(){return scene.dataset.state==='ready'&&(!online||window.__tivvigWorldBridgeStarted)}
function gate(){for(const button of host.querySelectorAll('button'))button.hidden=!canInteract()}
window.addEventListener('tivvig:bridge-ready',gate);
function makeButton(id,label,cls,fn){const btn=document.createElement('button');btn.type='button';btn.id=id;btn.className=cls;btn.setAttribute('aria-label',label);if(cls.includes('ui'))btn.textContent=label;btn.addEventListener('click',()=>{if(canInteract())fn()});host.append(btn);return btn}
function renderButtons(){
 host.replaceChildren();const r=revision;
 if(current<0){const tops=[14,33,51,69];for(let i=0;i<exercises.length;i++){const button=makeButton('mirrorChoice-'+r+'-'+i,exercises[i].name,'hit',()=>change(i,0));button.style.left=(i<4?14:65)+'%';button.style.top=tops[i%4]+'%'}}
 else{
  makeButton('mirrorMenu-'+r,'← Зеркало','ui back',()=>change(-1,0));
  const item=exercises[current],hasNext=stage+1<item.steps.length||current+1<exercises.length;
  makeButton('mirrorNext-'+r,hasNext?'Дальше':'Готово',item.asset==='faces'?'ui next-ui':'hit next-art',()=>advance());
 }
 gate()
}
function advance(){if(current<0)return;const item=exercises[current];if(stage+1<item.steps.length)change(current,stage+1);else if(current+1<exercises.length)change(current+1,0);else change(-1,0)}
function change(index,step){if(index!==-1&&(!exercises[index]||!exercises[index].steps[step]))return;current=index;stage=step;revision++;scene.dataset.mirrorRevision=String(revision);show()}
async function getAsset(key,signal){if(cache.has(key))return cache.get(key);const a=assets[key],res=await fetch(base+a.file+'?v=1',{signal});if(!res.ok)throw Error('Image HTTP '+res.status);const bytes=await res.arrayBuffer();if(bytes.byteLength!==a.size)throw Error('Image size');const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');if(digest!==a.sha)throw Error('Image checksum');if(signal.aborted||disposed)throw new DOMException('Aborted','AbortError');const url=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}));try{const probe=new Image();probe.src=url;await probe.decode();if(probe.naturalWidth!==a.w||probe.naturalHeight!==a.h)throw Error('Image dimensions');if(signal.aborted||disposed)throw new DOMException('Aborted','AbortError');cache.set(key,url);return url}catch(e){URL.revokeObjectURL(url);throw e}}
async function show(){
 const id=++generation;controller?.abort();controller=new AbortController();const signal=controller.signal;busy=true;scene.dataset.state='loading';load.hidden=false;retry.hidden=true;status.textContent='Загружаем зеркало…';const item=exercises[current],pose=item?.steps[stage],key=item?.asset||'menu';
 scene.dataset.mode=item?'exercise':'menu';scene.dataset.layout=key==='faces'?'corrected':'art';scene.dataset.exercise=item?.name||'';scene.dataset.stage=String(stage);image.hidden=true;corrected.hidden=true;hint.hidden=!item;note.hidden=true;noteText.textContent=item?.adult||'';
 // A new state is committed before the download, so replayed duplicate actions
 // are rejected consistently even on a slow iPad.
 renderButtons();
 try{const url=await getAsset(key,signal);if(id!==generation||disposed)return;
  if(key==='faces'){title.textContent=item.name;cue.textContent=pose.cue;face.setAttribute('aria-label',item.name+': '+pose.cue);face.style.backgroundImage='url("'+url+'")';face.style.backgroundPosition=(pose.cell%3*50)+'% '+(Math.floor(pose.cell/3)*100)+'%';shape.hidden=!pose.shape;shape.textContent=pose.shape||'';corrected.hidden=false;if(current===7)note.hidden=false}
  else{image.src=url;image.width=assets[key].w;image.height=assets[key].h;image.alt=item?item.name+': '+pose.cue:'Волшебное зеркало: выбери упражнение';await image.decode();if(id!==generation||disposed)return;image.hidden=false}
  scene.dataset.state='ready';load.hidden=true;gate();
 }catch(error){if(id!==generation||signal.aborted||disposed)return;console.warn('Mirror exercise:',error);scene.dataset.state='error';status.textContent='Не удалось загрузить зеркало.';retry.hidden=false;gate()}
 finally{if(id===generation)busy=false}
}
hint.addEventListener('click',()=>{if(current>=0)note.hidden=!note.hidden});retry.addEventListener('click',()=>{if(!busy)show()});window.addEventListener('pagehide',e=>{if(e.persisted)return;disposed=true;controller?.abort();for(const u of cache.values())URL.revokeObjectURL(u);cache.clear()});show();
})();