(()=>{
"use strict";
const q=new URLSearchParams(location.search);
if(q.get("coop")!=="1"||window.parent===window)return;
const allowed=window.TivvigRegistry?.allowedPages;
if(!allowed)return;
const current=location.pathname.split("/").pop()||"index.html";
if(!allowed.has(current))return;
// Some older pages include both a static and a runtime bridge. Only one may run.
if(window.__tivvigWorldBridgeStarted)return;
window.__tivvigWorldBridgeStarted=true;
if(current==="index.html")document.querySelectorAll('a[href="coop.html"]').forEach(a=>{a.style.display="none";});
const isMaze=current==="vulkan-labirint.html";
const schoolReplay=["school-mirror.html","school-zoo.html","school-math.html","school-reading.html","school-writing.html","school-flight.html","school-flight-fork.html","school-flight-words.html","school-flight-storm.html","school-time.html","school-greenhouse.html","jungle-ruins.html","jungle-observatory.html","speech-valley-workshop.html","vampire-forest.html"].includes(current);let historyPending=false,historyEnded=false,replayBlocked=false;
let role=q.get("role")==="teacher"?"teacher":"student",replaying=false,lastCursor=0,lastScroll=0;
let lastOutfitNotice=null;
const tag="[data-tivvig-online]";
const gameClickTargets='button,[role=button],[data-open-reward],#rewardImg,#scene,#stage,#arena,#reward,#win,#viewer,#lightbox,#rewardReveal,#prize,#transformation';
const send=(type,value)=>window.parent.postMessage({from:"tivvig-world",type,value,page:current,epoch:q.get("seed")},location.origin);
window.addEventListener("tivvig:reward-unlocked",e=>{
 const key=e.detail?.key;
 if(typeof key==="string"&&window.TivvigRegistry?.byReward[key])send("rewardUnlocked",{key});
});
function pathOf(el){
 if(el.id && /^[a-zA-Z][\w:-]*$/.test(el.id))return "#"+el.id;
 const parts=[];
 for(let cursor=el;cursor&&cursor!==document.body;cursor=cursor.parentElement){
  const parent=cursor.parentElement;if(!parent)return "";
  let count=0,index=0;
  for(const child of parent.children)if(child.tagName===cursor.tagName){count++;if(child===cursor)index=count;}
  parts.unshift(cursor.tagName.toLowerCase()+":nth-of-type("+index+")");
  if(parent.id&&/^[a-zA-Z][\w:-]*$/.test(parent.id)){parts.unshift("#"+parent.id);break;}
 }
 return parts.join(" > ");
}
function elementFor(path){
 if(typeof path!=="string"||path.length>450)return null;
 try{return document.querySelector(path);}catch{return null;}
}
function routeFor(link){
 try{
  const raw=link.getAttribute('href');
  if(!raw||raw.startsWith('#')||link.hasAttribute('download')||(link.target&&link.target!=='_self'))return null;
  const url=new URL(raw,location.href);
  if(url.origin!==location.origin)return null;
  const file=url.pathname.split("/").pop()||"index.html";
  if(!allowed.has(file))return null;
  if(url.pathname.substring(0,url.pathname.lastIndexOf("/"))!==location.pathname.substring(0,location.pathname.lastIndexOf("/")))return null;
  return file;
 }catch{return null;}
}
document.addEventListener("click",e=>{
 if(replaying||!e.isTrusted)return;
 if(schoolReplay&&(historyPending||replayBlocked)){const target=e.target.closest("a[href],"+gameClickTargets);if(target&&!target.matches("[data-tivvig-local-audio]")){e.preventDefault();e.stopImmediatePropagation();return;}}
 const anchor=e.target.closest("a[href]");
 if(anchor){
  const page=routeFor(anchor);
  if(page){
   // A same-page link must not rebuild its own iframe/Firebase epoch.
   e.preventDefault();e.stopImmediatePropagation();
   if(page!==current)send("navigate",page);
  }
  return;
 }
 if(isMaze)return;
 const target=e.target.closest(gameClickTargets);
 if(!target || target.matches("button[disabled]"))return;
 if(current==="school-flight-words.html"&&role!=="teacher"&&/^wordReset-\d+$/.test(target.id)){e.preventDefault();e.stopImmediatePropagation();return;}
 if(current==="school-flight-storm.html"&&role!=="teacher"&&/^storm(?:Again|Reset)-\d+$/.test(target.id)){e.preventDefault();e.stopImmediatePropagation();return;}
 if(current==="school-flight-fork.html"&&role!=="teacher"&&/^fork(?:Again|Reset)-\d+$/.test(target.id)){e.preventDefault();e.stopImmediatePropagation();return;}
 if(current==="school-flight.html"&&role!=="teacher"&&/^flight(?:Start|Confirm|Again|Reset|Next)-\d+$/.test(target.id)){e.preventDefault();e.stopImmediatePropagation();return;}
 if(current==="school-reading.html"&&role!=="teacher"&&(target.closest("#teacherTools")||target.matches('.sheet-home,.sheet-next'))){e.preventDefault();e.stopImmediatePropagation();return;}
 // iPad WebAudio must be unlocked by a real local gesture, not a Firebase replay.
 // The sound-check button is strictly LOCAL on each iPad/iPhone/computer.
  if(target.matches('[data-tivvig-local-audio],[data-tivvig-local-hold]'))return;
  // Speech synthesis requires a trusted local gesture on iPad Safari.
  if(current==='hades-gate.html'&&target.id==='hadesHear')return;
  if(current==="ladaburg-forge.html"&&target.id==="enableForgeSound")return;
 const selector=pathOf(target);
 if(selector && selector.length<=450){
   // Firebase is authoritative: execute this click only after it is received from the room.
   e.preventDefault();e.stopImmediatePropagation();
   send("click",{selector});
 }
},true);
document.addEventListener("pointermove",e=>{
 if(!e.isTrusted||(isMaze&&e.target.closest?.('#mazeWrap')))return;
 const now=Date.now();if(now-lastCursor<110)return;lastCursor=now;
 send("cursor",{x:Math.max(0,Math.min(1,e.clientX/window.innerWidth)),y:Math.max(0,Math.min(1,e.clientY/window.innerHeight)),active:true});
},{passive:true});
function sendPointerTap(e,active){
 if(!e.isTrusted||(isMaze&&e.target.closest?.('#mazeWrap')))return;
 lastCursor=Date.now();
 send("cursor",{x:Math.max(0,Math.min(1,e.clientX/window.innerWidth)),y:Math.max(0,Math.min(1,e.clientY/window.innerHeight)),active});
}
document.addEventListener("pointerdown",e=>sendPointerTap(e,true),{passive:true});
document.addEventListener("pointerup",e=>sendPointerTap(e,false),{passive:true});
document.addEventListener("pointercancel",e=>sendPointerTap(e,false),{passive:true});
window.addEventListener("scroll",()=>{
 if(isMaze||role!=="student"||replaying)return;
 const now=Date.now();if(now-lastScroll<300)return;lastScroll=now;
 const max=document.documentElement.scrollHeight-innerHeight;
 send("scroll",{y:max>0?Math.max(0,Math.min(1,scrollY/max)):0});
},{passive:true});
const pointer=document.createElement("div");
pointer.setAttribute("data-tivvig-online","pointer");
pointer.style.cssText="position:fixed;display:none;width:19px;height:19px;border:2px solid white;border-radius:50%;z-index:2147483645;background:#b72e50;box-shadow:0 0 0 3px #4d2c37aa;pointer-events:none;transform:translate(-50%,-50%)";
if(!isMaze)document.body.append(pointer);
let cursorTimeout=null;
function showRemoteCursor(value){
 if(isMaze||!value||!Number.isFinite(value.x)||!Number.isFinite(value.y))return;
 if(!value.active){pointer.style.display="none";return;}
 pointer.style.display="block";
 pointer.style.background=role==="teacher"?"#388bbb":"#b72e50";
 pointer.style.left=(value.x*100)+"vw";pointer.style.top=(value.y*100)+"vh";
 clearTimeout(cursorTimeout);
 cursorTimeout=setTimeout(()=>{pointer.style.display="none"},2500);
}
const replayQueue=[];
let processing=false;
// A round-specific answer can only be consumed once. Two devices may tap it
// before the first Firebase event arrives; ignore the duplicate on both.
const consumedMathAnswers=new Set();
function isMathAnswer(selector){
 return current==="school-math.html"&&/^#(?:stormGate-\d+-\d+-[01]|escapeAnswer-\d+-\d+-\d+|krakenTentacle-\d+-\d+-\d+-[1-8]|logic(?:Reveal|Next)-\d+-\d+|logicReset-\d+-\d+)$/.test(selector);
}
function finishHistory(){if(schoolReplay&&historyPending&&historyEnded&&!replayQueue.length&&!replayBlocked){historyPending=false;send("historyApplied",{});}}
function failReplay(selector){replayQueue.length=0;processing=false;replayBlocked=true;send("actionMissing",{selector});}
function replayNext(){
 if(replayBlocked){processing=false;return;}
 if(!replayQueue.length){processing=false;finishHistory();return;}
 processing=true;
 const task=replayQueue[0];
 // Start the timeout when this action reaches the front, not when it was
 // buffered. Reconnecting can replay dozens of animated rounds in order.
 if(task.startedAt===undefined)task.startedAt=Date.now();
 const singleUse=isMathAnswer(task.selector);
 if(singleUse&&consumedMathAnswers.has(task.selector)){
   replayQueue.shift();send("actionApplied",{selector:task.selector});setTimeout(replayNext,10);return;
 }
 // Mirror actions carry a scene revision: a second tap from the other device
 // cannot reopen an earlier exercise or hold up the rest of the replay queue.
 if(current==="school-math.html"){
   const m=/^#(?:logic(?:Reveal|Next|Reset)-|escapeAnswer-)(\d+)-(\d+)(?:-\d+)?$/.exec(task.selector);
   const state=window.KatyaLogic?.state;
   if(state?.mode==="gasha"&&/^#logic(?:Reveal|Next)-\d+-\d+$/.test(task.selector)){replayQueue.shift();send("actionApplied",{selector:task.selector});setTimeout(replayNext,10);return;}
   if(m&&state&&(Number(m[1])<state.revision||(Number(m[1])===state.revision&&Number(m[2])<state.index))){replayQueue.shift();send("actionApplied",{selector:task.selector});setTimeout(replayNext,10);return;}
 }
 if(current==="school-writing.html"){
   const m=/^#write-(?:shape|dot|ctl|paint)-(\d+)-/.exec(task.selector);
   const generation=window.WednesdayWriting?.state?.generation;
   if(m&&Number.isFinite(generation)&&Number(m[1])<generation){replayQueue.shift();send("actionApplied",{selector:task.selector});setTimeout(replayNext,10);return;}
 }
 if(current==="school-flight-words.html"){
   const m=/^#word(?:Pick|Next|Reset)-(\d+)(?:-[0-2])?$/.exec(task.selector);
   const revision=Number(document.getElementById("flightScene")?.dataset.flightRevision);
   if(m&&Number.isFinite(revision)&&Number(m[1])<revision){replayQueue.shift();send("actionApplied",{selector:task.selector});setTimeout(replayNext,10);return;}
 }
 if(current==="school-flight-storm.html"){
   const m=/^#storm(?:Pick|Again|Reset)-(\d+)(?:-[01])?$/.exec(task.selector);
   const revision=Number(document.getElementById("flightScene")?.dataset.flightRevision);
   if(m&&Number.isFinite(revision)&&Number(m[1])<revision){replayQueue.shift();send("actionApplied",{selector:task.selector});setTimeout(replayNext,10);return;}
 }
 if(current==="school-flight-fork.html"){
   const m=/^#fork(?:Pick|Again|Reset)-(\d+)(?:-[0-2])?$/.exec(task.selector);
   const revision=Number(document.getElementById("flightScene")?.dataset.flightRevision);
   if(m&&Number.isFinite(revision)&&Number(m[1])<revision){replayQueue.shift();send("actionApplied",{selector:task.selector});setTimeout(replayNext,10);return;}
 }
 if(current==="school-flight.html"){
   const m=/^#flight(?:Start|Confirm|Again|Reset|Next)-(\d+)$/.exec(task.selector);
   const revision=Number(document.getElementById("flightScene")?.dataset.flightRevision);
   if(m&&Number.isFinite(revision)&&Number(m[1])<revision){replayQueue.shift();send("actionApplied",{selector:task.selector});setTimeout(replayNext,10);return;}
 }
 if(current==="school-mirror.html"){
   const m=/^#mirror(?:Choice|Next|Menu|Prev)-(\d+)(?:-\d+)?$/.exec(task.selector);
   const revision=Number(document.getElementById("mirrorScene")?.dataset.mirrorRevision);
   if(m&&Number.isFinite(revision)&&Number(m[1])<revision){replayQueue.shift();send("actionApplied",{selector:task.selector});setTimeout(replayNext,10);return;}
 }
 if(current==="school-zoo.html"){
   const m=/^#zoo(?:Open|Close|Prev|Next|Page|Pick|QuizClose)-(\d+)(?:-[a-z]+|-[0-9]+)?$/.exec(task.selector);
   const revision=Number(document.getElementById("zooScene")?.dataset.zooRevision);
   if(m&&Number.isFinite(revision)&&Number(m[1])<revision){replayQueue.shift();send("actionApplied",{selector:task.selector});setTimeout(replayNext,10);return;}
 }
 if(current==="school-reading.html"){
   const m=/^#puhlis(?:Lada|Rival|Next|Skip|Restart|Choice-\d+|Sheets|Sheet(?:Lada|Rival|Next|Prev|Jump|Skip|Home|Advance|Sound|Pick-\d+))-(\d+)$/.exec(task.selector);
   const revision=Number(document.getElementById("readingScene")?.dataset.readingRevision);
   if(m&&Number.isFinite(revision)&&Number(m[1])<revision){replayQueue.shift();send("actionApplied",{selector:task.selector});setTimeout(replayNext,10);return;}
 }
 if(current==="school-greenhouse.html"){const m=/^#green-(\d+)-/.exec(task.selector);const revision=window.Greenhouse?.state?.revision;if(m&&Number.isFinite(revision)&&Number(m[1])<revision){replayQueue.shift();send("actionApplied",{selector:task.selector});setTimeout(replayNext,10);return;}}
 if(current==="jungle-ruins.html"){const m=/^#ruin-(\d+)-/.exec(task.selector);const revision=window.Ruins?.state?.revision;if(m&&Number.isFinite(revision)&&Number(m[1])<revision){replayQueue.shift();send("actionApplied",{selector:task.selector});setTimeout(replayNext,10);return;}}
 if(current==="vampire-forest.html"){const m=/^#vf-(\d+)-/.exec(task.selector);const revision=window.VampireForest?.state?.revision;if(m&&Number.isFinite(revision)&&Number(m[1])<revision){replayQueue.shift();send("actionApplied",{selector:task.selector});setTimeout(replayNext,10);return;}}
 if(current==="speech-valley-workshop.html"){const m=/^#sv-(\d+)-/.exec(task.selector);const revision=window.SpeechValley?.state?.revision;if(m&&Number.isFinite(revision)&&Number(m[1])<revision){replayQueue.shift();send("actionApplied",{selector:task.selector});setTimeout(replayNext,10);return;}}
 if(current==="jungle-observatory.html"){const m=/^#obs-(\d+)-/.exec(task.selector);const revision=window.Observatory?.state?.revision;if(m&&Number.isFinite(revision)&&Number(m[1])<revision){replayQueue.shift();send("actionApplied",{selector:task.selector});setTimeout(replayNext,10);return;}}
 const el=elementFor(task.selector);
 // Older reading-room histories contain a manual Next action. Auto-advance
 // already consumed that transition; acknowledge the obsolete click without waiting.
 if(current==="dino-school-reading.html"&&task.selector==="#caveNext"&&Number(document.getElementById("caveStage")?.dataset.readingBuild)>=9){
   replayQueue.shift();send("actionApplied",{selector:task.selector});setTimeout(replayNext,70);return;
 }
 // Never replay a room-supplied CSS selector against arbitrary links/elements.
 // Only targets that a real click in this game would have synchronized are safe.
 if(el&&!el.matches(gameClickTargets)){
   if(schoolReplay){failReplay(task.selector);return;}
   replayQueue.shift();send("actionMissing",{selector:task.selector});
   setTimeout(replayNext,10);return;
 }
 if(el&&!el.matches(":disabled")&&el.getClientRects().length){
   replayQueue.shift();
   replaying=true;
   try{el.click();if(singleUse)consumedMathAnswers.add(task.selector);send("actionApplied",{selector:task.selector});}
   catch(e){if(schoolReplay){failReplay(task.selector);return;}send("actionMissing",{selector:task.selector});}
   finally{replaying=false;}
   setTimeout(replayNext,70);
 }else if(Date.now()-task.startedAt>(schoolReplay?60000:6500)){
   if(schoolReplay){failReplay(task.selector);return;}
   replayQueue.shift();send("actionMissing",{selector:task.selector});setTimeout(replayNext,10);
 }else setTimeout(replayNext,140);
}
window.addEventListener("message",e=>{
 if(e.source!==window.parent||e.origin!==location.origin||e.data?.from!=="tivvig-parent")return;
 if(e.data.epoch!=null&&e.data.epoch!==q.get("seed"))return;
 const {type,value}=e.data;
 if(schoolReplay&&type==="replayStart"){historyPending=true;historyEnded=false;return;}
 if(schoolReplay&&type==="replayEnd"){historyEnded=true;finishHistory();return;}
 if(type==="role"){role=value==="teacher"?"teacher":"student";return;}
 if(type==="natalyaRestore"&&current==="egypt-natalya-prison.html"){
  window.TivvigNatalyaDebug?.restore(value);return;
 }
 if(type==="inventory"){
   // Firebase can repeat identical selection snapshots. Do not imitate page
   // navigation with a synthetic pageshow or republish an unchanged costume.
   const isSelection=value?.kind==='selection'&&typeof value.value==='string';
   if(isSelection&&value.value===lastOutfitNotice)return;
   if(isSelection)lastOutfitNotice=value.value;
   window.dispatchEvent(new Event('tivvig-inventory-changed'));
   if(isSelection)window.dispatchEvent(new CustomEvent('tivvig-outfit-changed',{detail:{id:value.value}}));
   return;
 }
 if(type==="teacherCursor"||type==="studentCursor"){showRemoteCursor(value);return;}
 if(type==="scroll"&&role==="teacher"&&Number.isFinite(value?.y)){
  replaying=true;scrollTo(0,Math.max(0,Math.min(1,value.y))*(document.documentElement.scrollHeight-innerHeight));replaying=false;return;
 }
 if(type==="click"&&!isMaze&&!replayBlocked&&typeof value?.selector==="string"){
  replayQueue.push({selector:value.selector});
  if(!processing)replayNext();
 }
});
// Convert a verified touchscreen drag into a room-authoritative click on both devices.
window.addEventListener("tivvig:request-click",e=>{
 if(replaying)return;
 const selector=e.detail?.selector;
 if(typeof selector!=="string")return;
 if(current==="jungle-observatory.html"&&/^#obs-\d+-token-\d+$/.test(selector)){const revision=window.Observatory?.state?.revision;if(!historyPending&&!replayBlocked&&selector.startsWith("#obs-"+revision+"-")&&document.querySelector(selector))send("click",{selector});return;}
 if(current==="school-flight.html"&&/^#flightConfirm-\d+$/.test(selector)){const revision=Number(document.getElementById("flightScene")?.dataset.flightRevision);if(!historyPending&&!replayBlocked&&selector==="#flightConfirm-"+revision)send("click",{selector});return;}
 if(current==="hades-cerberus.html"&&/^#cerberus-route-[0-8]-(a|b)$/.test(selector)){send("click",{selector});return;}
 if(current==="hades-charon.html"&&/^#charon-route-[0-7]-[0-5]$/.test(selector)){send("click",{selector});return;}
 if(current==="egypt-zoo-hippo.html"&&/^#hippoBubble[0-2]$/.test(selector)){send("click",{selector});return;}
});
window.dispatchEvent(new Event("tivvig:bridge-ready"));
send("ready",{page:current,epoch:q.get("seed")});
})();