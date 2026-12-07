(()=>{'use strict';
const $=id=>document.getElementById(id),scene=$('mirrorScene'),image=$('mirrorArt'),corrected=$('mirrorCorrected'),face=$('mirrorFace'),title=$('mirrorTitle'),cue=$('mirrorCue'),shape=$('mirrorShape'),host=$('mirrorButtons'),load=$('mirrorLoad'),status=$('mirrorStatus'),retry=$('mirrorRetry'),hint=$('mirrorHint'),note=$('mirrorNote'),noteText=$('mirrorNoteText');
const base='images/magic-school/mirror-gym/';
const assets={room:{file:'emblem-room.webp',size:288098,sha:'b308a2fb0d935877cd216b21353630348f9d97d1db037e58f1b10c550ef367de',w:1672,h:941},friends:{file:'friends.webp',size:325148,sha:'62b9aa827bb5691c38ac62035db711da9603fd9429cd93b4710e4e07588ddefe',w:1254,h:1254}};
// Instructions recovered from the previous Natalya lesson (archived commit df4fd5f).
// Generated visuals are illustrative, never an automatic clinical assessment.
const warmup='По памятке из прошлой игры: забор — слоник — окно — трубочка, 4 круга.';
const exercises=[
 {name:'Обезьянка',asset:'friends',steps:[{cell:0,cue:'Спрячь нижнюю губу.'},{cell:1,cue:'Спрячь верхнюю губу.'},{cell:2,cue:'Спрячь обе губы.'}],adult:'Каждый вариант удерживать 5 секунд, отработать около 30 секунд. Не прикусывать больно. Взрослый уточняет положение губ.'},
 {name:'Крокодил',asset:'friends',steps:[{cell:3,cue:'Зубы вместе. Покажи нижние зубы. Образец показывает взрослый.'}],adult:'Зубы вместе. Опускаем только нижнюю губу, не двигая верхней. Повторить 10 раз. Зеркало здесь нейтральное: точная демонстрация — взрослым.'},
 {name:'Забор',asset:'friends',steps:[{cell:4,cue:'Зубы вместе.'}],adult:warmup+' «Забор» — зубы вместе.'},
 {name:'Слоник',asset:'friends',steps:[{cell:5,cue:'Вытяни губы вперёд.'}],adult:warmup+' «Слоник» — губы вперёд.'},
 {name:'Окно',asset:'friends',steps:[{cell:6,cue:'Широко открой рот.'}],adult:warmup+' «Окно» — широкий рот.'},
 {name:'Трубочка',asset:'friends',steps:[{cell:7,cue:'Округли губы.'}],adult:warmup+' «Трубочка» — губы округлить.'},
 {name:'Поцелуйчики',asset:'friends',steps:[{cell:5,cue:'Сомкнутыми губами нарисуй круг.',shape:'○'},{cell:5,cue:'Нарисуй треугольник.',shape:'△'},{cell:5,cue:'Нарисуй квадрат.',shape:'□'},{cell:5,cue:'Нарисуй букву А.',shape:'А'}],adult:'Сомкнутыми вытянутыми губами нарисовать круг, треугольник, квадрат и букву А. По памятке — около 1 минуты.'},
 {name:'Штанга',asset:'friends',steps:[{cell:8,cue:'Только вместе со взрослым.'}],adult:'По прошлой памятке: кончик языка прижимает ватную палочку к бугоркам за верхними зубами (альвеолам). Только под наблюдением взрослого; до 1 минуты, прекратить при дискомфорте, не помещать палочку глубоко в рот. Зеркало не демонстрирует работу с палочкой.'}
];
const online=new URLSearchParams(location.search).get('coop')==='1'&&window.parent!==window;
const cache=new Map();let current=-1,stage=0,route=[],revision=0,generation=0,controller=null,disposed=false,busy=false;
function canInteract(){return scene.dataset.state==='ready'&&(!online||window.__tivvigWorldBridgeStarted)}
function gate(){for(const button of host.querySelectorAll('button'))button.hidden=!canInteract()}
window.addEventListener('tivvig:bridge-ready',gate);
function makeButton(id,label,cls,fn){const btn=document.createElement('button');btn.type='button';btn.id=id;btn.className=cls;btn.setAttribute('aria-label',label);if(cls.includes('ui'))btn.textContent=label;btn.addEventListener('click',()=>{if(canInteract())fn()});host.append(btn);return btn}
function portraitPosition(cell){return (cell%3*50)+'% '+(Math.floor(cell/3)*50)+'%'}
const routes=[[0,3,6,7],[1,4],[2,5],exercises.map((_,i)=>i)];
const emblems=[{label:'Лев — Обезьянка, Слоник, Поцелуйчики, Штанга',rect:[9,32,20,34]},{label:'Мышь — Крокодил, Окно',rect:[73,17,17,26]},{label:'Птица — Забор, Трубочка',rect:[73,44,18,29]}];
function startRoute(i){route=routes[i].slice();change(route[0],0)}
function renderButtons(){
 host.replaceChildren();const r=revision;
 if(current<0){
  for(const [i,e] of emblems.entries()){const btn=makeButton('mirrorChoice-'+r+'-'+i,e.label,'hit',()=>startRoute(i));const [x,y,w,h]=e.rect;Object.assign(btn.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'})}
  makeButton('mirrorChoice-'+r+'-3','Все упражнения','ui all-ui',()=>startRoute(3));
 }else{
  makeButton('mirrorMenu-'+r,'← Зеркало','ui back',()=>change(-1,0));
  const item=exercises[current],hasNext=stage+1<item.steps.length||route.indexOf(current)+1<route.length;
  makeButton('mirrorNext-'+r,hasNext?'Дальше':'Готово','ui next-ui',()=>advance());
 }gate()
}
function advance(){if(current<0)return;const item=exercises[current];if(stage+1<item.steps.length)change(current,stage+1);else{const next=route[route.indexOf(current)+1];if(next!==undefined)change(next,0);else change(-1,0)}}
function change(index,step){if(index!==-1&&(!exercises[index]||!exercises[index].steps[step]))return;current=index;stage=step;if(index===-1)route=[];revision++;scene.dataset.mirrorRevision=String(revision);show()}
async function getAsset(key,signal){if(cache.has(key))return cache.get(key);const a=assets[key],res=await fetch(base+a.file+'?v=1',{signal});if(!res.ok)throw Error('Image HTTP '+res.status);const bytes=await res.arrayBuffer();if(bytes.byteLength!==a.size)throw Error('Image size');const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');if(digest!==a.sha)throw Error('Image checksum');if(signal.aborted||disposed)throw new DOMException('Aborted','AbortError');const url=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}));try{const probe=new Image();probe.src=url;await probe.decode();if(probe.naturalWidth!==a.w||probe.naturalHeight!==a.h)throw Error('Image dimensions');if(signal.aborted||disposed)throw new DOMException('Aborted','AbortError');cache.set(key,url);return url}catch(e){URL.revokeObjectURL(url);throw e}}
async function show(){
 const id=++generation;controller?.abort();controller=new AbortController();const ownController=controller,signal=controller.signal;let timedOut=false;const timer=setTimeout(()=>{timedOut=true;ownController.abort()},25000);busy=true;scene.dataset.state='loading';load.hidden=false;retry.hidden=true;status.textContent='Загружаем зеркало…';const item=exercises[current],pose=item?.steps[stage],key=item?'friends':'room';
 scene.dataset.mode=item?'exercise':'menu';scene.dataset.layout=item?'corrected':'room';scene.dataset.exercise=item?.name||'';scene.dataset.stage=String(stage);image.hidden=true;corrected.hidden=true;hint.hidden=true;note.hidden=!item;noteText.textContent=item?.adult||'';
 // A new state is committed before the download, so replayed duplicate actions
 // are rejected consistently even on a slow iPad.
 renderButtons();
 try{const url=await getAsset(key,signal);if(id!==generation||disposed)return;
  if(item){scene.style.setProperty('--portrait-url','url("'+url+'")');title.textContent=item.name;cue.textContent=pose.cue;face.setAttribute('aria-label',item.name+': '+pose.cue);face.style.backgroundPosition=portraitPosition(pose.cell);shape.hidden=!pose.shape;shape.textContent=pose.shape||'';corrected.hidden=false;note.hidden=false}
  else{image.src=url;image.width=assets.room.w;image.height=assets.room.h;image.alt='Зеркальная комната: тёмный маг в центральном зеркале, три волшебные эмблемы по сторонам';image.hidden=false}
  scene.dataset.state='ready';load.hidden=true;gate();
 }catch(error){if(id!==generation||disposed||(signal.aborted&&!timedOut))return;console.warn('Mirror exercise:',error);scene.dataset.state='error';status.textContent='Не удалось загрузить зеркало.';retry.hidden=false;gate()}
 finally{clearTimeout(timer);if(id===generation)busy=false}
}
hint.addEventListener('click',()=>{if(current>=0)note.hidden=!note.hidden});retry.addEventListener('click',()=>{if(!busy)show()});window.addEventListener('pagehide',e=>{if(e.persisted)return;disposed=true;controller?.abort();for(const u of cache.values())URL.revokeObjectURL(u);cache.clear()});window.MirrorState={get current(){return current},get stage(){return stage},get revision(){return revision},exercises:exercises.map(x=>({name:x.name,steps:x.steps.map(p=>({...p}))}))};show();
})();