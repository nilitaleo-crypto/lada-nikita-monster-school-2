import {initializeApp} from "https://www.gstatic.com/firebasejs/12.5.0/firebase-app.js";
import {getAuth,GoogleAuthProvider,signInWithPopup,signInAnonymously,signOut} from "https://www.gstatic.com/firebasejs/12.5.0/firebase-auth.js";
import {getDatabase,ref,get,set,onValue,onDisconnect,runTransaction,push,onChildAdded,query,orderByKey,limitToLast} from "https://www.gstatic.com/firebasejs/12.5.0/firebase-database.js";

const config={
 apiKey:"AIzaSyDwuvmteSiDJj3oWGDOKtFdYjdwpb6NlOU",
 authDomain:"tivvig.firebaseapp.com",
 databaseURL:"https://tivvig-default-rtdb.europe-west1.firebasedatabase.app",
 projectId:"tivvig",
 appId:"1:10057036649:web:74e9bf37c05537b3f443f8"
};
const app=initializeApp(config),auth=getAuth(app),db=getDatabase(app);
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search),incomingRoom=params.get("room"),isStudentInvite=params.get("role")==="student";
const registry=window.TivvigRegistry;
if(!registry)throw new Error("Общий реестр игр не загрузился.");
const allowedPages=registry.allowedPages,titles=registry.titles;
const validRoom=/^[A-Za-z0-9_-]{32,}$/;

/* Versioned room navigation uses a whitelist-checked path encoded in the epoch.
   This remains valid even when Firebase still has the original page-path rules. */
function encodeRoomPage(path){
 if(!allowedPages.has(path))throw new Error('Запрещённая страница');
 return randomId(12)+'_p_'+btoa(path).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/g,'');
}
function decodeRoomPage(data){
 if(!data||typeof data.epoch!=='string')return null;
 const match=/^[A-Za-z0-9_-]{16}_p_([A-Za-z0-9_-]+)$/.exec(data.epoch);
 if(match){
  try{
   const token=match[1].replace(/-/g,'+').replace(/_/g,'/');
   const result=atob(token+'='.repeat((4-token.length%4)%4));
   return allowedPages.has(result)?result:null;
  }catch(e){return null;}
 }
 return allowedPages.has(data.path)?data.path:null;
}

let role=null,room=null,uid=null,owner=null,sessionStarted=false;
let currentPage=null,currentEpoch=null,frameReady=false,lastVersion=null,localCursorAt=0,lastProgressAt=0;
let latestHint=null,latestProgress=null,latestStudentCursor=null,latestTeacherCursor=null,latestScroll=null,studentPresence=null;
let eventBuffer=[],appliedEvents=new Set(),unsubs=[],offEvents=null,offConnect=null,connected=false;
// Natalia's completed exercises must not be replayed as live clicks on reconnect.
const NATALYA_PAGE='egypt-natalya-prison.html',NATALYA_STEPS=[6,10,4,16,3,2];
let natalyaHistoryReady=false,natalyaCheckpoint=null,natalyaPendingReady=null,natalyaGeneration=0;
function reconstructNatalya(events){
 let phase=null,level=0,step=0;
 for(const e of events){
  if(e.value?.kind!=='click')continue;
  switch(e.value.selector){
   case '#natReplay':phase='trial';level=step=0;break;
   case '#natalyaStart':if(phase!=='freed')phase='trial';break;
   case '#natPause':if(phase===null||phase==='trial')phase='prison';break;
   case '#natBackStep':
    if(phase===null)phase='trial';
    if(phase!=='trial')break;
    if(step>0)step--;else if(level>0){level--;step=NATALYA_STEPS[level]-1;}else phase='prison';
    break;
   case '#natDone':
    if(phase===null)phase='trial';
    if(phase!=='trial')break;
    if(step+1<NATALYA_STEPS[level])step++;
    else if(level+1<NATALYA_STEPS.length){level++;step=0;}else phase='freed';
    break;
  }
 }
 return phase?{phase,level,step}:null;
}
let readiness={teacher:false,student:false},frameWatchdog=null;
const schoolReplayPages=new Set(["school-mirror.html","school-zoo.html","school-math.html","school-reading.html","school-writing.html","school-flight.html","school-flight-fork.html","school-flight-words.html","school-flight-storm.html","school-time.html","school-greenhouse.html","jungle-ruins.html","jungle-observatory.html","speech-valley-workshop.html","vampire-forest.html"]);let schoolHistoryPending=false,schoolReplayFailed=false,schoolHistoryReady=false,schoolPendingReady=null,schoolHistoryGeneration=0,lastSchoolActionKey=null;
const readyMark={teacher:'#tivvig-ready-teacher',student:'#tivvig-ready-student'};
function updateReadyStatus(){
 const el=$('pageSyncStatus');if(!el)return;
 if(!currentPage){el.textContent='Общая страница не выбрана';return;}
 const a=readiness.teacher?'✓':'…',b=readiness.student?'✓':'…';
 el.textContent='Общая игра: '+(titles[currentPage]||currentPage)+' · компьютер '+a+' · iPad '+b;
 if(!readiness.teacher||!readiness.student)el.textContent+=' · ожидаем загрузку';
 if(frameReady&&!schoolHistoryPending&&!schoolReplayFailed){
   // A remote participant's missing READY marker must never disable this participant's controls.
   pageGate(false);
   if(readiness.teacher&&readiness.student){
     report('✓ Оба устройства открыли '+(titles[currentPage]||currentPage)+'. Можно играть вместе.');
   }else{
     report('Эта страница готова. Ожидаем подтверждение второго устройства; кнопки доступны.');
   }
 }
}
function pageGate(show,detail){
 const gate=$('frameGate');if(!gate)return;
 gate.hidden=!show;
 if(show)$('frameGateMessage').textContent=detail||'Открываем общую игру…';
}

const rewardKeys=registry.rewards.map(r=>r.key);
const rewardSet=new Set(rewardKeys),selectedKey='tivvig_outfit_selected_v1';

/* Persistent Lada collection: readable/writable only by the Google teacher.
   Individual lesson rooms mirror this state to the anonymously signed-in child. */
let cloudProfileReady=false,cloudSavedRewards=new Set(),cloudSavedSelection=null;
let skipLegacyRoomSelectionSave=false;
// Clothing clicks are replicated through the room action stream. An older
// state snapshot must not cancel the latest selection on either device.
let pendingWardrobeOutfit=null;
let outfitWriteInFlight=null;
const outfits=['default','mermaid','stars','monankaka','hecate','egyptMoon','hippomath','shark'];
function profileRef(path=''){
 return ref(db,'teacherProfiles/'+uid+'/lada'+(path?'/'+path:''));
}
function saveInfo(message,problem=false){
 const el=document.getElementById('saveStatus');
 if(el){el.textContent=message;el.style.color=problem?'#9e312d':'#315740';}
}
function localRewardSnapshot(){
 const found={};
 for(const key of rewardKeys){
  try{if(localStorage.getItem(key)==='unlocked')found[key]='unlocked'}catch(e){}
 }
 return found;
}
function localSelectedOutfit(){
 try{const stored=localStorage.getItem(selectedKey);if(outfits.includes(stored))return stored}catch(e){}
 return 'default';
}
async function restoreTeacherCollection(){
 const rewards=localRewardSnapshot();
 let selected=localSelectedOutfit();
 try{
  const snap=await get(profileRef());
  const saved=snap.val()||{};
  for(const key of rewardKeys){
   if(saved.rewards?.[key]==='unlocked'){
    rewards[key]='unlocked';cloudSavedRewards.add(key);
   }
  }
  if(outfits.includes(saved.selected))selected=saved.selected;
  cloudSavedSelection=outfits.includes(saved.selected)?saved.selected:null;
  // One-time promotion of the earned hippo outfit onto Lada's base model.
  // Keep other explicitly selected costumes; never demote an existing choice.
  const fitCloudOnce='tivvig_hippomath_fitted_cloud_once_v1';
  if(selected==='default'&&rewards.tivvig_outfit_hippomath_unlocked_v1==='unlocked'){
   try{
    if(localStorage.getItem(fitCloudOnce)!=='yes'){
     selected='hippomath';
     localStorage.setItem(fitCloudOnce,'yes');
     cloudSavedSelection=null; // persist the new selection after room state confirms it
    }
   }catch(e){console.warn('Hippo outfit migration flag unavailable',e)}
  }
  cloudProfileReady=true;
  saveInfo('☁ Коллекция Лады загружена из Firebase. Полученные картины сохраняются между занятиями.');
 }catch(e){
  cloudProfileReady=false;
  saveInfo('⚠ Постоянное сохранение не включено: обнови правила Firebase. Внутри занятия синхронизация остаётся.',true);
  console.warn('Tivvig: permanent progress unavailable',e);
 }
 return {rewards,selected};
}
function persistTeacherRewards(values){
 if(role!=='teacher'||!cloudProfileReady||!values)return;
 for(const key of rewardKeys){
  if(values[key]!=='unlocked'||cloudSavedRewards.has(key))continue;
  cloudSavedRewards.add(key);
  set(profileRef('rewards/'+key),'unlocked').then(()=>{
    saveInfo('☁ Новая награда Лады сохранена в Firebase.');
  }).catch(e=>{
    cloudSavedRewards.delete(key);
    saveInfo('⚠ Награда получена, но облачное сохранение не удалось: '+explain(e),true);
  });
 }
}
function persistTeacherSelection(value){
 if(role!=='teacher'||!cloudProfileReady||!outfits.includes(value))return;
 // A temporary default in an old room must not overwrite a saved star outfit.
 if(skipLegacyRoomSelectionSave){skipLegacyRoomSelectionSave=false;if(value==='default')return;}
 if(cloudSavedSelection===value)return;
 cloudSavedSelection=value;
 set(profileRef('selected'),value).then(()=>{
  saveInfo('☁ Выбранный наряд Лады сохранён.');
 }).catch(e=>{
  cloudSavedSelection=null;
  saveInfo('⚠ Не удалось сохранить наряд в облаке: '+explain(e),true);
 });
}

let remoteActionCount=0;
function pushReward(key){if(!room||!rewardSet.has(key))return;set(dbref('state/rewards/'+key),'unlocked').catch(e=>report(explain(e)))}
function pushSelected(value){
 if(!room||!outfits.includes(value))return;
 outfitWriteInFlight=value;
 set(dbref('state/selected'),value).then(()=>{
  if(outfitWriteInFlight===value)outfitWriteInFlight=null;
  if(pendingWardrobeOutfit===value){
    persistTeacherSelection(value);
    pendingWardrobeOutfit=null; // Do not pin stale clothes after confirmation.
  }
 }).catch(e=>{
  if(outfitWriteInFlight===value)outfitWriteInFlight=null;
  if(pendingWardrobeOutfit===value)pendingWardrobeOutfit=null;
  // A rejected write must not leave a costume that only one participant sees.
  get(dbref('state/selected')).then(snapshot=>{
    const confirmed=snapshot.val();
    if(outfits.includes(confirmed))showOutfit(confirmed);
  }).catch(()=>{});
  if(['stars','monankaka','hecate','egyptMoon','hippomath','shark'].includes(value)&&String(e?.code||e).includes('permission-denied')){
   saveInfo('⚠ Новый наряд надет в этом занятии, но для облачного сохранения нужны обновлённые правила Firebase.',true);
   report('⚠ Наряд выбран в занятии; для постоянного сохранения обнови правила Firebase.');
   return;
  }
  report(explain(e));
 });
}
window.addEventListener('storage',e=>{
 if(!sessionStarted||!room||!e.key)return;
 if(rewardSet.has(e.key)&&e.newValue==='unlocked')pushReward(e.key);
 else if(e.key===selectedKey&&outfits.includes(e.newValue)){
  // The click action is authoritative in co-op wardrobe; do not race with it.
  if(currentPage==='wardrobe.html')return;
  pendingWardrobeOutfit=e.newValue;
  pushSelected(e.newValue);
 }
});
async function seedStudentState(){
 if(role!=='student')return;
 const promises=[];
 for(const key of rewardKeys){
  try{if(localStorage.getItem(key)==='unlocked')promises.push(set(dbref('state/rewards/'+key),'unlocked'))}catch(e){}
 }
 // Do not overwrite a persisted teacher outfit with stale iPad localStorage.
 try{
  const chosen=await get(dbref('state/selected'));
  if(!chosen.exists()){
   const outfit=localStorage.getItem(selectedKey);
   if(outfits.includes(outfit))promises.push(set(dbref('state/selected'),outfit));
  }
 }catch(e){console.warn('Tivvig: student outfit preload',e);}
 await Promise.allSettled(promises);
}
function applySharedRewards(values){
 if(!values)return;
 persistTeacherRewards(values);
 for(const key of rewardKeys){
  if(values[key]!=='unlocked')continue;
  try{if(localStorage.getItem(key)!=='unlocked')localStorage.setItem(key,'unlocked')}catch(e){}
 }
 if(registry.checkSharkSchool?.())pushReward('tivvig_outfit_shark_unlocked_v1');
 sendToFrame('inventory',{kind:'rewards'});
}
function showOutfit(value){
 if(!outfits.includes(value))return;
 try{if(localStorage.getItem(selectedKey)!==value)localStorage.setItem(selectedKey,value)}catch(e){}
 sendToFrame('inventory',{kind:'selection',value});
}
function applySharedSelection(value){
 if(!outfits.includes(value))return;
 if(pendingWardrobeOutfit!==null){
  // Firebase fires onValue optimistically BEFORE a set() is acknowledged.
  // Keep the override even when the rejected write rolls back to old state.
  if(value!==pendingWardrobeOutfit)return;
  if(outfitWriteInFlight===value){showOutfit(value);return;}
  // Remote Firebase confirmation can now release the optimistic selection.
  pendingWardrobeOutfit=null;
  persistTeacherSelection(value);
  showOutfit(value);
  return;
 }
 persistTeacherSelection(value);
 showOutfit(value);
}

const $frame=$("mazeFrame");

/* Use scene-relative coordinates in school games, independent of viewport margins. */
function cursorBounds(){
 const frame=$frame.getBoundingClientRect();
 if(!schoolReplayPages.has(currentPage)&&currentPage!=='school-hall.html'&&currentPage!=='jungle-island.html')return frame;
 try{
  const doc=$frame.contentDocument,win=$frame.contentWindow;
  // Story illustrations are letterboxed on differently shaped screens. Use the
  // actual picture, not the full viewport, as the common coordinate system.
  const isSpeech=currentPage==='speech-valley-workshop.html'||currentPage==='vampire-forest.html';
  const scene=isSpeech?doc?.getElementById('picture'):currentPage==='jungle-island.html'?doc?.getElementById('islandArt'):doc?.querySelector('#mirrorScene,#zooScene,#mathScene,#readingScene,#schoolScene,#flightScene,.stage');
  let r=scene?.getBoundingClientRect();
  if(currentPage==='jungle-island.html'&&r&&scene.naturalWidth>0&&scene.naturalHeight>0){
   const scale=Math.min(r.width/scene.naturalWidth,r.height/scene.naturalHeight);
   const width=scene.naturalWidth*scale,height=scene.naturalHeight*scale;
   const left=r.left+(r.width-width)/2,top=r.top+(r.height-height)/2;
   r={left,top,width,height,right:left+width,bottom:top+height};
  }
  if(r&&r.width>1&&r.height>1&&win.innerWidth>0&&win.innerHeight>0){
   const sx=frame.width/win.innerWidth,sy=frame.height/win.innerHeight;
   return {left:frame.left+r.left*sx,top:frame.top+r.top*sy,width:r.width*sx,height:r.height*sy,right:frame.left+r.right*sx,bottom:frame.top+r.bottom*sy};
  }
 }catch{}
 return frame;
}
/* The remote pointer lives OUTSIDE game iframes, so navigation never destroys it. */
function refreshRemotePointer(){
 const dot=$('sharedCursor'),label=$('sharedCursorLabel');
 if(!dot||!role)return;
 const value=role==='student'?latestTeacherCursor:latestStudentCursor;
 if(!value||!Number.isFinite(value.x)||!Number.isFinite(value.y)||!connected){
  dot.hidden=true;return;
 }
 const frameRect=cursorBounds(),wrapRect=$('gameWrap').getBoundingClientRect();
 if(frameRect.width<1||frameRect.height<1){dot.hidden=true;return;}
 const x=Math.max(0,Math.min(1,value.x)),y=Math.max(0,Math.min(1,value.y));
 dot.style.left=(frameRect.left-wrapRect.left+frameRect.width*x)+'px';
 dot.style.top=(frameRect.top-wrapRect.top+frameRect.height*y)+'px';
 dot.dataset.role=role==='student'?'teacher':'student';
 label.textContent=role==='student'?'Никита':'Лада';
 // Keep the last position on screen between movements and while a new page loads.
 dot.hidden=false;
}
window.addEventListener('resize',refreshRemotePointer);
window.addEventListener('scroll',refreshRemotePointer,{capture:true,passive:true});
let outerPointerAt=0,frameCursorObserver=null;
function emitOuterPointer(e){
 if(!sessionStarted||!connected||!currentPage||!role)return;
 const rect=cursorBounds();
 if(!rect.width||!rect.height)return;
 if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)return;
 const now=Date.now();
 if(e.type==='pointermove'&&now-outerPointerAt<110)return;
 outerPointerAt=now;
 const data={
  x:Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width)),
  y:Math.max(0,Math.min(1,(e.clientY-rect.top)/rect.height)),
  active:e.type!=='pointerup'&&e.type!=='pointercancel',
  at:now
 };
 set(dbref(role==='teacher'?'teacherCursor':'studentCursor'),data).catch(err=>report(explain(err)));
}
window.addEventListener('pointermove',emitOuterPointer,{passive:true});
window.addEventListener('pointerdown',emitOuterPointer,{passive:true});
window.addEventListener('pointerup',emitOuterPointer,{passive:true});


/* Routes are controlled from the parent as well as the iframe.
   This prevents browser-native navigation from silently escaping the shared session. */
function routeFromFrame(anchor){
 try{
  const raw=anchor.getAttribute('href');
  if(!raw||raw.startsWith('#')||anchor.hasAttribute('download'))return null;
  const target=new URL(raw,$frame.contentWindow.location.href);
  const base=new URL('.',location.href).pathname;
  if(target.origin!==location.origin||!target.pathname.startsWith(base))return null;
  const page=decodeURIComponent(target.pathname.slice(base.length))||'index.html';
  if(page.includes('/')||!allowedPages.has(page))return null;
  return page;
 }catch(e){return null}
}
function installFrameNavigation(){
 try{
  const doc=$frame.contentDocument;
  if(!doc||doc.__tivvigParentRouter)return;
  doc.__tivvigParentRouter=true;
  // A story frame can change aspect ratio without changing the outer iframe.
  // Observe the active picture so a stationary shared pointer follows its layout.
  if(typeof ResizeObserver==='function'){
   if(frameCursorObserver)frameCursorObserver.disconnect();
   frameCursorObserver=new ResizeObserver(()=>refreshRemotePointer());
   const picture=doc.getElementById('picture')||doc.getElementById('islandArt');
   if(picture)frameCursorObserver.observe(picture);
  }
  doc.addEventListener('click',e=>{
   if(!sessionStarted||!e.isTrusted)return;
   if(schoolHistoryPending||schoolReplayFailed){e.preventDefault();e.stopImmediatePropagation();return;}
   const link=e.target?.closest?.('a[href]');
   if(!link)return;
   const page=routeFromFrame(link);
   if(!page)return;
   // Capture before native navigation; only Firebase is allowed to change pages.
   e.preventDefault();e.stopImmediatePropagation();
   if(page!==currentPage)navigate(page);
  },true);
 }catch(e){
  report('Не удалось подключить маршрутизацию страницы: '+String(e));
 }
}
async function checkPageFromFirebase(){
 if(!sessionStarted||!room)return;
 try{
  const snapshot=await get(dbref('page')),p=snapshot.val();
  const path=decodeRoomPage(p);
  if(p&&path&&typeof p.epoch==='string'&&p.epoch.length>=12){
   if(path!==currentPage||p.epoch!==currentEpoch)startPage(path,p.epoch);
   return {...p,path};
  }
  report('⚠ В комнате не найдена общая страница.');
 }catch(e){
  report('⚠ Не удалось прочитать общую страницу Firebase: '+explain(e));
 }
 return null;
}

function message(text,err=false){$("message").textContent=text;$("message").className=err?"error":"";}
function report(text){$("lessonMessage").textContent=text;}
function explain(e){
 console.error("Tivvig: Firebase",e);
 const code=e?.code||"";
 if(code.includes("permission-denied"))return "Firebase запретил запись или чтение. Обнови правила по файлу firebase.database.rules.json.";
 if(code.includes("unauthorized-domain"))return "Тестовый домен не добавлен в Firebase Authentication → Authorized domains.";
 if(code.includes("popup-blocked"))return "Браузер заблокировал окно Google. Разреши всплывающие окна.";
 return e?.message||"Не удалось подключиться к Firebase.";
}
function randomId(bytesCount=24){
 const a=new Uint8Array(bytesCount);crypto.getRandomValues(a);
 return btoa(String.fromCharCode(...a)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");
}
function dbref(path){return ref(db,"rooms/"+room+(path?"/"+path:""));}
function sendToFrame(type,value){
 if(!frameReady||!$frame.contentWindow)return;
 $frame.contentWindow.postMessage({from:"tivvig-parent",type,value,epoch:currentEpoch},location.origin);
}
function updatePresence(){
 const visible=role==="student"?"Ты подключена к занятию":studentPresence?"Лада в игре":"ожидаем Ладу";
 $("connectionStatus").textContent=(connected?"● ":"◌ Нет соединения · ")+visible+" · "+(titles[currentPage]||"Мир Тиввиг");
}
function rebuildGameMenu(){
 const sel=$("pageSelect");
 const previous=sel.value;
 sel.replaceChildren();
 for(const game of registry.pages){
  const option=document.createElement("option");
  option.value=game.path;option.textContent=game.menuLabel||game.title;
  sel.add(option);
 }
 if(currentPage&&allowedPages.has(currentPage))sel.value=currentPage;
 else if(previous&&allowedPages.has(previous))sel.value=previous;
}
function reloadGameRegistry(){
 return new Promise((resolve,reject)=>{
  const loader=document.createElement("script");
  const fresh=new URL("game-registry.js",location.href);
  fresh.searchParams.set("fresh",String(Date.now()));
  loader.src=fresh.href;
  loader.onload=()=>{
   rewardKeys.splice(0,rewardKeys.length,...registry.rewards.map(r=>r.key));
   rewardSet.clear();rewardKeys.forEach(k=>rewardSet.add(k));
   rebuildGameMenu();
   loader.remove();
   resolve(registry);
  };
  loader.onerror=()=>{
   loader.remove();reject(new Error("Не удалось загрузить свежий реестр игр."));
  };
  document.head.append(loader);
 });
}
function showLesson(){
 rebuildGameMenu();
 $("entry").hidden=true;$("lesson").hidden=false;
 $("teacherControls").hidden=role!=="teacher";
 $("shareBox").hidden=role!=="teacher";
 $("studentNote").hidden=role!=="student";
 if(role==="teacher"){
  const invitation=new URL("coop.html",location.href);invitation.search="";invitation.searchParams.set("room",room);invitation.searchParams.set("role","student");invitation.searchParams.set("v","13");
  $("inviteLink").value=invitation.href;
 }
}
function syncExistingData(){
 if(!frameReady)return;
 sendToFrame("role",role);sendToFrame("inventory",{kind:"refresh"});
 if(currentPage==="vulkan-labirint.html"){
  if(latestHint)sendToFrame("hint",latestHint);else sendToFrame("hint",{points:[]});
  if(role==="teacher"&&latestProgress)sendToFrame("progress",latestProgress);
 }
 refreshRemotePointer();
 if(role==="teacher"&&latestScroll?.epoch===currentEpoch)sendToFrame("scroll",latestScroll);
}
function applyEvent(e){
 if(!frameReady||!e||appliedEvents.has(e.key))return;
 appliedEvents.add(e.key);
 if(e.value?.kind==="click"&&(e.value?.selector===readyMark.teacher||e.value?.selector===readyMark.student)){
  const who=e.value.selector===readyMark.teacher?'teacher':'student';
  // A student's room event must not impersonate the teacher's READY marker.
  if((who==='teacher'&&e.value.by!==owner)||(who==='student'&&e.value.by===owner))return;
  readiness[who]=true;updateReadyStatus();return;
 }
 if(e.value?.kind==="click"&&e.value?.selector==='#tivvig-connection-check'){
  report(e.value.by===uid?'✓ Firebase подтвердил твою проверку связи.':'✓ Получен сигнал со второго устройства. Нажми проверку здесь, чтобы проверить обратное направление.');
  return;
 }
 if(e.value?.kind==="click"&&e.value?.selector&&currentPage!=="vulkan-labirint.html"){
  if(currentPage==="wardrobe.html"){
   // Both players see the same clicked outfit immediately. Exactly one device
   // (the sender) writes it to room state, avoiding conflicting Firebase writes.
   let button=null;
   try{button=$frame.contentDocument?.querySelector(e.value.selector)}catch{}
   const chosen=button?.dataset?.choose;
   if(button?.tagName==="BUTTON"&&outfits.includes(chosen)){
    pendingWardrobeOutfit=chosen;
    showOutfit(chosen);
    if(e.value.by===uid)pushSelected(chosen);
   }
  }
  if(schoolReplayPages.has(currentPage)){
   if(schoolReplayFailed)return;
   if(lastSchoolActionKey!==null&&e.key<lastSchoolActionKey){
    schoolReplayFailed=true;schoolHistoryPending=false;
    pageGate(true,'Получено действие вне очереди. Перезагрузи игру, чтобы восстановить общий порядок.');
    report('⚠ Получено запоздавшее действие; история сохранена в Firebase.');return;
   }
   lastSchoolActionKey=e.key;
  }
  sendToFrame("click",{selector:e.value.selector});
 }
}
function frameIsReady(value){
 if(!sessionStarted||!currentPage||frameReady)return;
 // Never mark a newly loaded iframe ready because of an old iframe load event.
 if(!value||value.page!==currentPage||value.epoch!==currentEpoch)return;
 if(currentPage===NATALYA_PAGE&&!natalyaHistoryReady){natalyaPendingReady=value;return;}
 if(schoolReplayPages.has(currentPage)&&!schoolHistoryReady){schoolPendingReady=value;return;}
 installFrameNavigation();
 frameReady=true;schoolHistoryPending=schoolReplayPages.has(currentPage);schoolReplayFailed=false;
 if(frameWatchdog){clearTimeout(frameWatchdog);frameWatchdog=null;}
 pageGate(schoolHistoryPending,schoolHistoryPending?'Восстанавливаем действия общей игры…':undefined);
 syncExistingData();
 if(currentPage===NATALYA_PAGE&&natalyaCheckpoint)
  sendToFrame("natalyaRestore",natalyaCheckpoint);
 if(schoolHistoryPending)sendToFrame("replayStart",{});
 const replayItems=schoolHistoryPending?eventBuffer.slice().sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0):eventBuffer;
 for(const item of replayItems)applyEvent(item);
 if(schoolHistoryPending)sendToFrame("replayEnd",{});
 const marker=readyMark[role],action=push(dbref('actions/'+currentEpoch));
 set(action,{by:uid,kind:'click',selector:marker,at:Date.now()})
 .catch(e=>report('Страница открылась, но сигнал готовности не передан: '+explain(e)));
 updateReadyStatus();
}
function listenNatalyaEvents(epoch){
 const generation=++natalyaGeneration;
 natalyaHistoryReady=false;natalyaCheckpoint=null;natalyaPendingReady=null;
 const actionQuery=query(dbref('actions/'+epoch),orderByKey(),limitToLast(512));
 get(actionQuery).then(snapshot=>{
  if(generation!==natalyaGeneration||currentEpoch!==epoch||currentPage!==NATALYA_PAGE)return;
  const history=[],known=new Set();
  snapshot.forEach(s=>{history.push({key:s.key,value:s.val()});known.add(s.key);});
  natalyaCheckpoint=reconstructNatalya(history);
  for(const item of history){
   const who=item.value?.selector===readyMark.teacher?'teacher':item.value?.selector===readyMark.student?'student':null;
   if(who&&((who==='teacher'&&item.value.by===owner)||(who==='student'&&item.value.by!==owner)))readiness[who]=true;
  }
  natalyaHistoryReady=true;
  offEvents=onChildAdded(actionQuery,s=>{
   if(generation!==natalyaGeneration||known.has(s.key))return;
   known.add(s.key);
   const action={key:s.key,value:s.val()};
   eventBuffer.push(action);applyEvent(action);
  },e=>report(explain(e)));
  if(natalyaPendingReady)frameIsReady(natalyaPendingReady);
  else updateReadyStatus();
 }).catch(e=>{
  if(generation!==natalyaGeneration)return;
  report('⚠ Не удалось восстановить задания Натальи из Firebase: '+explain(e));
  pageGate(true,'Проверь соединение и перезагрузи игру.');
 });
}
function listenSchoolEvents(path,epoch){
 const generation=++schoolHistoryGeneration;
 schoolHistoryReady=false;schoolPendingReady=null;
 const actionQuery=query(dbref('actions/'+epoch),orderByKey());
 get(actionQuery).then(snapshot=>{
  if(generation!==schoolHistoryGeneration||currentEpoch!==epoch||currentPage!==path)return;
  const known=new Set();
  snapshot.forEach(s=>{known.add(s.key);eventBuffer.push({key:s.key,value:s.val()});});
  schoolHistoryReady=true;
  offEvents=onChildAdded(actionQuery,s=>{
   if(generation!==schoolHistoryGeneration||currentEpoch!==epoch||currentPage!==path||known.has(s.key))return;
   known.add(s.key);const action={key:s.key,value:s.val()};eventBuffer.push(action);applyEvent(action);
  },e=>{report(explain(e));pageGate(true,'Не удалось получить действия общей игры. Перезагрузи игру.');});
  if(schoolPendingReady)frameIsReady(schoolPendingReady);
 }).catch(e=>{
  if(generation!==schoolHistoryGeneration)return;
  report('⚠ Не удалось получить историю игры: '+explain(e));
  pageGate(true,'Не удалось получить общую историю. Проверь связь и перезагрузи игру.');
 });
}
function startPage(path,epoch){
 if(!allowedPages.has(path)||typeof epoch!=="string"||epoch.length<12)return;
 if(path===currentPage&&epoch===currentEpoch)return;
 if(frameCursorObserver){frameCursorObserver.disconnect();frameCursorObserver=null;}
 currentPage=path;currentEpoch=epoch;frameReady=false;schoolHistoryPending=false;schoolReplayFailed=false;schoolHistoryReady=false;schoolPendingReady=null;lastSchoolActionKey=null;++schoolHistoryGeneration;
 if(!outfitWriteInFlight)pendingWardrobeOutfit=null;
 readiness={teacher:false,student:false};
 if(frameWatchdog)clearTimeout(frameWatchdog);
 pageGate(true,'Загружаем '+(titles[path]||path)+' на обоих устройствах…');
 frameWatchdog=setTimeout(()=>{
   if(!frameReady){
     pageGate(true,'Игра не подтвердила загрузку. Нажми «Перезагрузить игру» над экраном.');
     report('⚠ Игра не запустилась полностью: не получено подтверждение от игровой страницы.');
   }
 },schoolReplayPages.has(path)?30000:10000);
 eventBuffer=[];appliedEvents.clear();
 ++natalyaGeneration;natalyaCheckpoint=null;natalyaHistoryReady=false;natalyaPendingReady=null;
 if(offEvents){offEvents();offEvents=null;}
 $("sessionTitle").textContent=titles[path]||"Мир Тиввиг";
 $("pageSelect").value=path;
 $("clearHint").hidden=path!=="vulkan-labirint.html";
 $("resetGame").hidden=path!=="vulkan-labirint.html";
 updatePresence();updateReadyStatus();
 report('Получена общая страница из Firebase: '+(titles[path]||path));
 const url=new URL(path,location.href);url.searchParams.set("coop","1");url.searchParams.set("role",role);url.searchParams.set("seed",epoch);url.searchParams.set("build","compact-1");
 url.searchParams.set("fresh",String(Date.now()));
 if(path==="school-writing.html")url.searchParams.set("v","6");
 $frame.src=url.href;
 refreshRemotePointer();
 // Other games keep the established replay bridge. Natalia restores one checkpoint
 // from its history and subscribes only to actions made afterwards.
 if(path===NATALYA_PAGE)listenNatalyaEvents(epoch);
 else if(schoolReplayPages.has(path))listenSchoolEvents(path,epoch);
 else offEvents=onChildAdded(query(dbref("actions/"+epoch),orderByKey(),limitToLast(512)),snapshot=>{
   if(currentEpoch!==epoch||currentPage!==path)return;
   const action={key:snapshot.key,value:snapshot.val()};
   eventBuffer.push(action);
   applyEvent(action);
 },e=>report(explain(e)));
}
async function navigate(path){
 if(!allowedPages.has(path)||!room)return;
 // Reopening the current page through its own link creates a new Firebase epoch
 // and resets the game: use the explicit Reload button for that instead.
 if(path===currentPage)return;
 if(!connected){
  const msg='⚠ Нет соединения с Firebase. Проверь интернет и нажми «Перезагрузить игру».';
  report(msg);$('pageSyncStatus').textContent=msg;return;
 }
 report('Открываем «'+(titles[path]||path)+'» у обоих участников…');
 try{
  await set(dbref("page"),{path:'index.html',epoch:encodeRoomPage(path),by:uid,at:Date.now()});
  // Confirm the server-side page value; the other participant will receive it too.
  const actual=await get(dbref('page'));
  if(decodeRoomPage(actual.val())!==path){
    report('⚠ Firebase не подтвердил переход. Общая игра осталась прежней.');
  }
 }catch(e){
  const msg='⚠ Firebase не разрешил общий переход: '+explain(e);
  report(msg);$('pageSyncStatus').textContent=msg;
  if($('pageSelect')&&currentPage)$('pageSelect').value=currentPage;
 }
}
async function reloadSharedFrame(){
 const p=await checkPageFromFirebase();
 if(!p)return;
 if(p.path!==currentPage||p.epoch!==currentEpoch)return; // startPage already reopened the latest room page.
 const url=new URL(currentPage,location.href);
 url.searchParams.set('coop','1');url.searchParams.set('role',role);
 url.searchParams.set('seed',currentEpoch);url.searchParams.set('build','compact-1');
 url.searchParams.set('retry',String(Date.now()));
 if(currentPage==='school-writing.html')url.searchParams.set('v','6');
 frameReady=false;schoolHistoryPending=false;schoolReplayFailed=false;lastSchoolActionKey=null;
 // Rebuild Natalia from Firebase events; never click through the old history.
 appliedEvents.clear();
 if(currentPage===NATALYA_PAGE){
  if(offEvents){offEvents();offEvents=null;}
  eventBuffer=[];listenNatalyaEvents(currentEpoch);
 }else if(schoolReplayPages.has(currentPage)){if(offEvents){offEvents();offEvents=null;}eventBuffer=[];listenSchoolEvents(currentPage,currentEpoch);}
 pageGate(true,'Восстанавливаем подключение к общей игре '+(titles[currentPage]||currentPage)+'…');
 if(frameWatchdog)clearTimeout(frameWatchdog);
 frameWatchdog=setTimeout(()=>{if(!frameReady)pageGate(true,'Не удалось открыть игру: проверь интернет и правила Firebase.')},schoolReplayPages.has(currentPage)?30000:10000);
 $frame.src=url.href;
 report('Восстанавливаем ту же страницу, что записана в Firebase.');
}

function observe(path,fn){
 const unsub=onValue(dbref(path),s=>fn(s.val()),e=>report(explain(e)));
 unsubs.push(unsub);
}
function watchRoom(){
 offConnect=onValue(ref(db,'.info/connected'),s=>{connected=s.val()===true;updatePresence();refreshRemotePointer();});
 observe("state/rewards",applySharedRewards);
 observe("state/selected",applySharedSelection);
 let latestPageEpoch=null;
 observe("page",p=>{
  latestPageEpoch=p?.epoch||null;
  async function applyLatestPage(tries=0){
   if(!p||!p.epoch||latestPageEpoch!==p.epoch)return;
   let resolved=decodeRoomPage(p);
   // Existing room links can point to an archived chapter. Never replay its actions in a different game.
   if(!resolved){
    let former=p.path;
    try{const m=/_p_([A-Za-z0-9_-]+)$/.exec(p.epoch);if(m){const token=m[1].replace(/-/g,'+').replace(/_/g,'/');former=atob(token+'='.repeat((4-token.length%4)%4))}}catch{}
    if(typeof former==='string'&&/^(?:hades-|egypt-|dino-school|ladaburg-|collection\.html|igry\.html|vulkan-)/.test(former)){
     report('Эта глава перенесена в архив. Открой Ладабург из списка игр.');
     if(role==='teacher'&&connected){await navigate('ladaburg.html');return}
     return;
    }
   }
   if(!resolved&&tries<12){
    try{await reloadGameRegistry();resolved=decodeRoomPage(p);}
    catch(e){report("Обновляем список игр после публикации: "+explain(e));}
    if(latestPageEpoch!==p.epoch)return;
    if(!resolved){
     report("Новая игра ещё публикуется. Повторяем загрузку автоматически ("+(tries+1)+"/12)...");
     setTimeout(()=>applyLatestPage(tries+1),4000);
     return;
    }
   }
   if(resolved)startPage(resolved,p.epoch);
   else report("⚠ Страница ещё не доступна. Проверь публикацию GitHub Pages и обнови список игр.");
  }
  applyLatestPage();
 });
 observe("studentPresence",p=>{studentPresence=p;updatePresence();});
 observe("progress",p=>{latestProgress=p;if(role==="teacher"&&currentPage==="vulkan-labirint.html")sendToFrame("progress",p);});
 observe("hint",p=>{latestHint=p;if(currentPage==="vulkan-labirint.html")sendToFrame("hint",p||{points:[]});});
 observe("studentCursor",p=>{latestStudentCursor=p;refreshRemotePointer();});
 observe("teacherCursor",p=>{latestTeacherCursor=p;refreshRemotePointer();});
 observe("viewport",p=>{latestScroll=p;if(role==="teacher"&&p?.epoch===currentEpoch)sendToFrame("scroll",p);});
 observe("resetVersion",v=>{
   if(lastVersion!==null&&v!==null&&v!==lastVersion&&currentPage==="vulkan-labirint.html")sendToFrame("reset",true);
   lastVersion=v;
 });
 if(role==="student"){
  onValue(ref(db,".info/connected"),async s=>{
   if(s.val()!==true)return;
   try{
    const presence=dbref("studentPresence");
    await onDisconnect(presence).remove();
    await set(presence,{uid,at:Date.now()});
   }catch(e){report(explain(e));}
  });
 }
}
function initClient(){
 showLesson();sessionStarted=true;
 $frame.addEventListener('load',installFrameNavigation);
 // iframe.load alone does not prove that the game is ready.
 watchRoom();
 const poll=setInterval(()=>{
  if(!sessionStarted||!connected||document.hidden)return;
  checkPageFromFirebase();
 },5000);
 window.addEventListener('pagehide',()=>clearInterval(poll),{once:true});
}
const teacher=$("teacherStart"),student=$("studentStart");
if(isStudentInvite&&validRoom.test(incomingRoom)){
 $("welcome").textContent="Лада, Никита приглашает тебя в экспедицию. Нажми кнопку и вы вместе увидите карту Тиввига!";
 teacher.hidden=true;student.hidden=false;
}else if(incomingRoom){
 message("Ссылка-приглашение некорректна. Попроси преподавателя прислать новую.",true);
}
teacher.addEventListener("click",async()=>{
 teacher.disabled=true;message("Входим через Google…");
 try{
  const provider=new GoogleAuthProvider(),{user}=await signInWithPopup(auth,provider);
  if(user.isAnonymous||!user.providerData.some(p=>p.providerId==="google.com"))throw new Error("Требуется вход через Google.");
  role="teacher";uid=user.uid;owner=uid;room=randomId();
  const saved=await restoreTeacherCollection();
  const initialRoom={
   owner:uid,createdAt:Date.now(),resetVersion:0,
   page:{path:"index.html",epoch:randomId(12),by:uid,at:Date.now()},
   state:{rewards:saved.rewards,selected:saved.selected}
  };
  try{
   await set(dbref(""),initialRoom);
  }catch(error){
   // Older deployed rules do not accept the "stars" outfit. Keep the lesson usable.
   if(!['stars','monankaka','hecate','egyptMoon','hippomath','shark'].includes(initialRoom.state.selected)||!String(error?.code||error).includes('permission-denied'))throw error;
   initialRoom.state.selected='default';
   await set(dbref(""),initialRoom);
   skipLegacyRoomSelectionSave=true;
   saveInfo('⚠ Занятие открыто со стандартным нарядом. Обнови правила Firebase для синхронизации новых костюмов.',true);
  }
  initClient();
 }catch(e){message(explain(e),true);}
 finally{teacher.disabled=false;}
});
student.addEventListener("click",async()=>{
 student.disabled=true;message("Подключаемся к экспедиции…");
 try{
  if(!isStudentInvite||!validRoom.test(incomingRoom))throw new Error("Неверная ссылка-приглашение.");
  if(auth.currentUser&&!auth.currentUser.isAnonymous)await signOut(auth);
  const {user}=auth.currentUser?.isAnonymous?{user:auth.currentUser}:await signInAnonymously(auth);
  role="student";uid=user.uid;room=incomingRoom;
  const initial=await get(dbref(""));
  if(!initial.exists())throw new Error("Комната не найдена. Попроси преподавателя создать новую.");
  owner=initial.child("owner").val();
  initClient();
  saveInfo('Коллекция Лады синхронизируется с преподавателем через Firebase.');
  seedStudentState().catch(e=>report(explain(e)));
 }catch(e){message(explain(e),true);}
 finally{student.disabled=false;}
});
$("pageSelect").addEventListener("change",e=>{if(role==="teacher")navigate(e.target.value);});
$("reloadCatalog").addEventListener("click",async()=>{
 const button=$("reloadCatalog");button.disabled=true;button.textContent="Обновляем…";
 try{
  await reloadGameRegistry();
  report("✓ Получен актуальный список игр с GitHub Pages: "+registry.pages.length+" страниц.");
 }catch(e){report("⚠ "+explain(e));}
 finally{button.disabled=false;button.textContent="↻ Обновить игры";}
});
$("copyInvite").addEventListener("click",async()=>{
 try{await navigator.clipboard.writeText($("inviteLink").value);$("copyInvite").textContent="Скопировано ✓";}
 catch{ $("inviteLink").select();report("Выделенную ссылку можно скопировать вручную."); }
});
$("clearHint").addEventListener("click",()=>{
 if(role==="teacher"&&currentPage==="vulkan-labirint.html")set(dbref("hint"),{points:[]}).catch(e=>report(explain(e)));
});
$("resetGame").addEventListener("click",()=>{
 if(role==="teacher"&&currentPage==="vulkan-labirint.html")
  runTransaction(dbref("resetVersion"),v=>(Number.isInteger(v)?v:0)+1).catch(e=>report(explain(e)));
});
const validPoint=p=>p&&typeof p.x==="number"&&typeof p.y==="number"&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1;
window.addEventListener("message",e=>{
 if(!sessionStarted||!role||!room||e.origin!==location.origin||e.source!==$frame.contentWindow)return;
 const data=e.data||{};
 if(data.from!=="tivvig-world"&&data.from!=="tivvig-maze")return;
 if(data.from==="tivvig-world"&&(data.page!==currentPage||(data.epoch!=null&&data.epoch!==currentEpoch)))return;
 const type=data.type,value=data.value;
 if(type==="ready"){
   if(data.from==='tivvig-world')frameIsReady(value);
   return;
 }
 if(type==="historyApplied"&&schoolReplayPages.has(currentPage)){if(!schoolReplayFailed){schoolHistoryPending=false;updateReadyStatus();}return;}
 if(type==="actionApplied"){if(schoolReplayFailed)return;
  remoteActionCount++;
  report('✓ Применено на этом устройстве: '+remoteActionCount+' · через Firebase');
  return;
 }
 if(type==="actionMissing"){
  if(schoolReplayPages.has(currentPage)){schoolReplayFailed=true;schoolHistoryPending=false;pageGate(true,'Не удалось восстановить действие. Нажми «Перезагрузить игру», чтобы восстановить общую историю.');report('⚠ Синхронизация остановлена: '+(value?.selector||'действие'));return;}
  report('⚠ Не удалось повторить действие на этой странице. Вернись на карту и снова открой игру.');
  return;
 }
 if(type==="navigate"&&allowedPages.has(value)){
  if(value!==currentPage)navigate(value);
  return;
 }
 if(type==="rewardUnlocked"&&rewardSet.has(value?.key)){pushReward(value.key);return;}
 if(type==="click"&&currentPage!=="vulkan-labirint.html"&&typeof value?.selector==="string"&&value.selector.length<450){
  // Never execute a failed action on only one screen. Firebase is authoritative.
  if(schoolHistoryPending||schoolReplayFailed){report('Восстанови общую игру перед следующим действием.');return;}
  if(!connected){
   report('⚠ Нет связи с Firebase. Действие не выполнено; повтори после подключения.');
   return;
  }
  const action=push(dbref("actions/"+currentEpoch));
  const actionEpoch=currentEpoch,actionPage=currentPage;
  set(action,{by:uid,kind:"click",selector:value.selector,at:Date.now()}).catch(e=>{
   if(actionEpoch===currentEpoch&&actionPage===currentPage&&schoolReplayPages.has(actionPage)){
    schoolReplayFailed=true;schoolHistoryPending=false;pageGate(true,'Firebase не подтвердил нажатие. Перезагрузи игру, чтобы восстановить общий порядок.');
   }
   report('⚠ Нажатие не подтверждено Firebase. Проверь соединение и повтори: '+explain(e));
  });
 }
 if(type==="scroll"&&role==="student"&&Number.isFinite(value?.y)){
  set(dbref("viewport"),{y:Math.max(0,Math.min(1,value.y)),epoch:currentEpoch,at:Date.now()}).catch(e=>report(explain(e)));
 }
 if(type==="progress"&&role==="student"&&currentPage==="vulkan-labirint.html"){
  const v=value||{},now=Date.now();
  if(now-lastProgressAt<110&&!v.won)return;
  if(!Number.isInteger(v.index)||!Number.isInteger(v.total)||v.total<1||v.total>5000||v.index<0||v.index>=v.total)return;
  lastProgressAt=now;
  set(dbref("progress"),{index:v.index,total:v.total,coinMask:Math.max(0,Math.min(127,Number(v.coinMask)||0)),won:v.won===true}).catch(e=>report(explain(e)));
 }
 if(type==="cursor"&&validPoint(value)){
  const now=Date.now();if(value.active&&now-localCursorAt<95)return;localCursorAt=now;
  const frame=$frame.getBoundingClientRect(),bounds=cursorBounds();
  if(!bounds.width||!bounds.height)return;
  const x=(frame.left+value.x*frame.width-bounds.left)/bounds.width,y=(frame.top+value.y*frame.height-bounds.top)/bounds.height;
  if(x<0||x>1||y<0||y>1)return;
  set(dbref(role==="teacher"?"teacherCursor":"studentCursor"),{x,y,active:value.active===true,at:now}).catch(e=>report(explain(e)));
 }
 if(type==="hint"&&role==="teacher"&&currentPage==="vulkan-labirint.html"&&Array.isArray(value?.points)){
  const points=value.points.filter(validPoint).slice(0,150).map(p=>({x:p.x,y:p.y}));
  set(dbref("hint"),{points}).catch(e=>report(explain(e)));
 }
});

$("reloadFrame").addEventListener("click",reloadSharedFrame);
$("retryFrame").addEventListener("click",reloadSharedFrame);
$("checkSync").addEventListener("click",()=>{
 if(!sessionStarted||!currentEpoch||!room){report("Сначала подключись к комнате.");return;}
 if(!connected||!frameReady){report("Дождись подключения Firebase и загрузки игры.");return;}
 if(schoolHistoryPending||schoolReplayFailed){report("Сначала восстанови общую игру.");return;}
 const action=push(dbref("actions/"+currentEpoch));
 report("Проверяем запись в Firebase…");
 set(action,{by:uid,kind:"click",selector:"#tivvig-connection-check",at:Date.now()})
 .catch(e=>report("Проверка не прошла: "+explain(e)));
});
