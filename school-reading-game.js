/* No timer: the teacher decides who read first. All state transitions are replay-safe. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),scene=$('readingScene'),toolbar=$('teacherTools'),q=new URLSearchParams(location.search),online=q.get('coop')==='1'&&window.parent!==window,student=online&&q.get('role')!=='teacher';
if(student){document.body.classList.add('student');toolbar.setAttribute('aria-hidden','true')}
const initial=[['МА','syllable'],['СО','syllable'],['ЛУ','syllable'],['РЫ','syllable'],['КО-ТЫ','word'],['ЛУ-НА','word'],['КНИ-ГА','word'],['МА-МА','word'],['КОТ СПИТ','sentence'],['У КО-ТА\nЛА-ПЫ','sentence'],['МА-МА МЫ-ЛА\nРА-МУ','sentence'],['ЛА-ДА\nЧИ-ТА-ЕТ','sentence']];
const packing=[{q:'Чем будем писать?',options:['КЛЮЧ','ПЕ-РО','КНИ-ГА'],answer:1},{q:'Что будем читать?',options:['КНИ-ГА','СУМ-КА','ЧА-ША'],answer:0},{q:'Чем откроем дверь?',options:['ПЕ-РО','ФО-НАРЬ','КЛЮЧ'],answer:2},{q:'Что осветит путь?',options:['ФО-НАРЬ','КНИ-ГА','КО-ЛЬЦО'],answer:0}];
const assets=[['classArt',1863446,1672,941],['rivalArt',132284,365,358],['rivalArm',45378,127,493],['ladaRobe',92766,471,183]];
const sheetNav=[$('sheetHome'),$('sheetSound'),$('sheetNext')];const chunk=147456,urls=[];let sheetLesson=0,sheetTask=0,sheetReady=-1,sheetToken=0,sheetState=freshSheet();function freshSheet(){return {pick:'',pairs:[],found:[],bad:''}}
let sheetMask=0,teamEarned=false,teamReady=false;let revision=0,mode='class',queue=initial.slice(),index=0,score=0,winner='',missed=[],packIndex=0,packDone=0,packResult='',packChoice=-1,classReady=false,prepReady=false,busy=false;
function bump(){scene.dataset.readingRevision=String(++revision)}
function teacherGuard(e){return !(e.isTrusted&&online&&(student||!window.__tivvigWorldBridgeStarted))}
function button(id,label,fn,cls='tool'){const b=document.createElement('button');b.type='button';b.id=id+'-'+revision;b.className=cls;b.textContent=label;if(student&&cls.startsWith('tool'))b.tabIndex=-1;b.addEventListener('click',e=>{if(cls.startsWith('tool')&&!teacherGuard(e))return;fn()});return b}
function add(id,label,fn,cls){toolbar.append(button(id,label,fn,cls))}
function stars(n,total){return '✦'.repeat(n)+'·'.repeat(Math.max(0,total-n))}
function showVaroGallery(id,urls){const gallery=$(id),im=gallery.querySelector('img'),status=gallery.querySelector('.varo-status');gallery.hidden=false;if(im.dataset.requested)return;im.dataset.requested='1';let n=0;im.onload=()=>{status.textContent=''};im.onerror=()=>{if(++n<urls.length)im.src=urls[n];else{status.textContent='Картина не загрузилась. Открой её в каталоге.';delete im.dataset.requested}};status.textContent='Загружаем картину…';im.src=urls[n]}
function render(){
 scene.dataset.mode=mode;scene.dataset.winner=winner;const inGallery=mode==='gallery';$('readingVaro').hidden=!inGallery;if(inGallery)showVaroGallery('readingVaro',['https://remedios-varo-art-images.s3.amazonaws.com/239-vampiros-vegetarianos.jpg','https://i.pinimg.com/originals/bb/65/69/bb6569cd4847eb9320c8daaba1a09a0c.jpg']);
 const inClass=mode==='class',inSheet=mode==='sheet',inReward=mode==='reward',showTeam=mode==='final'&&teamEarned&&teamReady;$('teamArt').hidden=!showTeam;$('literacyScene').hidden=!inSheet;$('literacyReward').hidden=!inReward;for(const id of ['board','classArt','rivalArt','ladaRobe','ladaHead'])$(id).hidden=!inClass;
 $('rivalArm').hidden=!inClass||winner!=='rival';$('ladaArm').hidden=!inClass||winner!=='lada';$('prep').hidden=inClass||inSheet||inReward||showTeam||inGallery;$('prepArt').hidden=inClass||inSheet||inReward||showTeam||inGallery||!prepReady;$('prepTeacher').hidden=inClass||inSheet||inReward||showTeam||inGallery||!prepReady;
 toolbar.replaceChildren();$('prepChoices').replaceChildren();
 const ready=inClass?classReady:inSheet?sheetReady===sheetLesson:inReward||inGallery?true:prepReady;
 scene.dataset.state=ready?'ready':'loading';$('readingLoad').hidden=ready;
 if(!ready)return;
 if(inClass){
  const [word,kind]=queue[index];$('readingPrompt').textContent=word;$('readingPrompt').className='prompt '+kind;
  $('classMarks').textContent=stars(Math.min(score,7),7);$('classMarks').setAttribute('aria-label','Лада ответила первой '+score+' раз');
  if(!winner){add('puhlisLada','Лада первая',()=>mark('lada'),'tool primary');add('puhlisRival','Она первая',()=>mark('rival'));add('puhlisSkip','Пропустить',beginPrep,'tool subtle');add('puhlisSheets','Грамота',()=>beginSheets(0),'tool subtle')}
  else add('puhlisNext','Дальше →',advance,'tool primary');
 }else if(inSheet){
  window.PuhlisLiteracy.draw($('literacyOverlay'),sheetLesson,sheetTask,sheetState,revision,sheetPick,winner);
  const [home,sound,next]=sheetNav;for(const b of [home,sound,next])b.hidden=false;
  home.id='puhlisSheetHome-'+revision;next.id='puhlisSheetAdvance-'+revision;sound.id='puhlisSheetSound-'+revision;
  home.onclick=e=>{if(teacherGuard(e))returnReading()};next.onclick=e=>{if(teacherGuard(e))advanceSheet()};sound.onclick=()=>speakSheet();
  if(!winner){add('puhlisSheetLada','Лада первая',()=>sheetMark('lada'),'tool primary');add('puhlisSheetRival','Она первая',()=>sheetMark('rival'))}
  add('puhlisSheetNext','Дальше →',advanceSheet,'tool primary');if(sheetLesson>0)add('puhlisSheetPrev','‹ Лист',()=>beginSheets(sheetLesson-1),'tool subtle');if(sheetLesson<2)add('puhlisSheetJump','Лист ›',()=>beginSheets(sheetLesson+1),'tool subtle');add('puhlisSheetSkip','Пропустить',beginPrep,'tool subtle');
 }else if(inReward){
  add('puhlisSheetNext','Дальше →',advanceReward,'tool primary');
 }else if(mode==='prep'){
  const item=packing[packIndex];$('prepQuestion').textContent=item.q;$('prepQuestion').className='prep-question';$('prepMarks').textContent=stars(packDone,packing.length);
  item.options.forEach((word,i)=>{const b=button('puhlisChoice-'+i,word,()=>choose(i),'choice');if(i===packChoice)b.dataset.result=packResult;if(packResult==='right')b.disabled=true;$('prepChoices').append(b)});
  if(packResult==='right')add('puhlisNext','Дальше →',advancePrep,'tool primary');
  add('puhlisSkip','Пропустить',finish,'tool subtle');
 }else if(inGallery){
  add('puhlisRestart','Ещё раз',restart,'tool primary');const a=document.createElement('a');a.className='tool';a.href='school-hall.html';a.textContent='В холл';if(student)a.tabIndex=-1;toolbar.append(a);
 }else{
  $('prepQuestion').textContent='Вместе в путешествие!';$('prepQuestion').className='prep-question final-text';$('prepMarks').textContent='✦ ✦ ✦';
  add('puhlisNext','Картина →',()=>{if(mode==='final'){mode='gallery';bump();render()}},'tool primary');add('puhlisRestart','Ещё раз',restart,'tool subtle');
  const a=document.createElement('a');a.className='tool';a.href='school-hall.html';a.textContent='В холл';if(student)a.tabIndex=-1;toolbar.append(a);
 }
}
function mark(w){if(mode!=='class'||winner)return;winner=w;if(w==='lada')score++;else missed.push(queue[index]);bump();render()}
function advance(){if(mode!=='class'||!winner)return;winner='';index++;if(index>=queue.length){if(score>=7){beginSheets(0);return}queue=missed.length?missed.slice():initial.slice();missed=[];index=0}bump();render()}
function beginPrep(){if(mode!=='class'&&mode!=='sheet'&&mode!=='reward')return;mode='prep';winner='';packIndex=0;packDone=0;packResult='';packChoice=-1;bump();render();if(!prepReady)loadPrep()}
function choose(i){if(mode!=='prep'||packResult==='right'||!prepReady)return;packChoice=i;packResult=i===packing[packIndex].answer?'right':'wrong';if(packResult==='right')packDone++;bump();render()}
function advancePrep(){if(mode!=='prep'||packResult!=='right')return;if(++packIndex>=packing.length){finish();return}packResult='';packChoice=-1;bump();render()}
function finish(){if(mode!=='prep')return;teamEarned=sheetMask===7&&packDone===packing.length;mode='final';bump();render();if(teamEarned&&!teamReady)loadTeam()}
function loadTeam(){const img=$('teamArt');img.onload=()=>{teamReady=img.naturalWidth===1672&&img.naturalHeight===941;if(teamReady&&mode==='final'&&teamEarned)render()};img.onerror=()=>{teamReady=false;img.hidden=true};img.src='images/magic-school/puhlis-team-final.webp?v=1';if(img.complete&&img.naturalWidth===1672&&img.naturalHeight===941){teamReady=true;if(mode==='final'&&teamEarned)render()}}
function restart(){if(mode!=='final'&&mode!=='gallery')return;sheetMask=0;teamEarned=false;mode='class';queue=initial.slice();index=0;score=0;winner='';missed=[];packIndex=0;packDone=0;packResult='';packChoice=-1;bump();render()}
function beginSheets(i){if(!['class','sheet','reward'].includes(mode)||i<0||i>2)return;mode='sheet';sheetLesson=i;sheetTask=0;winner='';sheetState=freshSheet();bump();render();if(sheetReady!==i)loadSheet()}
function returnReading(){if(mode!=='sheet')return;sheetMask=0;teamEarned=false;mode='class';winner='';queue=initial.slice();index=0;score=0;missed=[];bump();render()}
function sheetMark(w){if(mode!=='sheet'||winner)return;winner=w;bump();render()}
function advanceSheet(){if(mode!=='sheet'||sheetReady!==sheetLesson)return;const list=window.PuhlisLiteracy.lessons[sheetLesson].tasks;if(sheetTask+1>=list.length){showReward();return}sheetTask++;winner='';sheetState=freshSheet();bump();render()}
function showReward(){
 if(mode!=='sheet')return;
 mode='reward';sheetMask|=1<<sheetLesson;winner='';const img=$('rewardArt'),status=$('rewardStatus'),lesson=sheetLesson;
 const titles=['Лада и одноклассница отражают нападение тролля','Лада и одноклассница сражаются с тёмными магами','Лада и одноклассница защищают школу от драконов'];
 $('literacyReward').dataset.lesson=String(lesson+1);img.alt=titles[lesson];img.hidden=true;status.hidden=false;status.textContent='';img.onload=()=>{if(mode==='reward'&&sheetLesson===lesson){img.hidden=false;status.hidden=true}};img.onerror=()=>{if(mode==='reward'&&sheetLesson===lesson){status.textContent='Картина недоступна. Можно продолжить.';status.hidden=false}};
 img.src='images/magic-school/literacy-reward-'+(lesson+1)+'.webp?v=2';
 bump();render();
 if(img.complete&&img.naturalWidth>0){img.hidden=false;status.hidden=true}
}
function advanceReward(){if(mode!=='reward')return;if(sheetLesson===2)beginPrep();else beginSheets(sheetLesson+1)}
function sheetPick(i){if(mode!=='sheet'||winner||sheetReady!==sheetLesson)return;const t=window.PuhlisLiteracy.lessons[sheetLesson].tasks[sheetTask],p=t.points[i];if(!p||sheetState.found.includes(p.key)||sheetState.pairs.some(a=>a.includes(p.key)))return;
 sheetState.bad='';if(t.kind==='match'){if(!sheetState.pick){sheetState.pick=p.key}else if(sheetState.pick===p.key){sheetState.pick=''}else if(sheetState.pick[0]===p.key[0]){sheetState.pick=p.key}else{if(sheetState.pick.slice(1)===p.key.slice(1)){sheetState.pairs.push([sheetState.pick,p.key]);sheetState.pick=''}else{sheetState.bad=p.key;sheetState.pick=''}}}
 else if(t.kind==='choice'){if(t.answer.includes(p.key))sheetState.found.push(p.key);else sheetState.bad=p.key}
 else if(t.kind==='search')sheetState.found.push(p.key);
 bump();render()}
function speakSheet(){if(mode!=='sheet'||!window.speechSynthesis||!window.SpeechSynthesisUtterance)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(window.PuhlisLiteracy.lessons[sheetLesson].tasks[sheetTask].title);u.lang='ru-RU';u.rate=.9;speechSynthesis.speak(u)}catch(e){console.warn('Reading voice unavailable',e)}}
async function loadSheet(){const i=sheetLesson,token=++sheetToken,img=$('literacyArt');$('readingRetry').hidden=true;$('readingStatus').textContent='Загружаем занятие…';try{img.src=window.PuhlisLiteracy.base+(i+1)+'.webp?v=1';await img.decode();if(token!==sheetToken||mode!=='sheet'||i!==sheetLesson)return;if(img.naturalWidth!==1448||img.naturalHeight!==1086)throw Error('Lesson dimensions');sheetReady=i;render()}catch(e){if(token!==sheetToken||mode!=='sheet')return;console.warn('Literacy',e);$('readingStatus').textContent='Не удалось загрузить занятие.';$('readingRetry').hidden=false}}
async function part(prefix,i,expected){const res=await fetch(prefix+'part-'+String(i).padStart(2,'0')+'.bin?v=1');if(!res.ok)throw Error('Part '+i+': '+res.status);const b=new Uint8Array(await res.arrayBuffer());if(b.length!==expected)throw Error('Part length '+i);return b}
async function getParts(prefix,start,end,lastIndex,lastSize){const bytes=new Uint8Array((end-start)*chunk+(end===lastIndex?lastSize:chunk));for(let j=start;j<=end;j+=4){const group=await Promise.all(Array.from({length:Math.min(4,end-j+1)},(_,k)=>part(prefix,j+k,j+k===lastIndex?lastSize:chunk)));group.forEach((b,k)=>bytes.set(b,(j+k-start)*chunk))}return bytes}
async function setImage(id,bytes,w,h){const img=$(id),url=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}));urls.push(url);await new Promise((resolve,reject)=>{img.onload=()=>{img.onload=img.onerror=null;img.naturalWidth===w&&img.naturalHeight===h?resolve():reject(Error(id+' dimensions'))};img.onerror=()=>{img.onload=img.onerror=null;reject(Error(id+' decode'))};img.src=url})}
async function loadClass(){if(busy)return;busy=true;$('readingRetry').hidden=true;$('readingStatus').textContent='Загружаем класс…';try{
 const bytes=await getParts('images/magic-school/reading-v2/',0,14,14,69490);
 if(bytes.length!==2133874||!globalThis.crypto?.subtle)throw Error('Invalid classroom bundle');const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');if(digest!=='ba07baffacb4d62c30c5099a88423e25b295899750fcfa8766bc070d3293ff30')throw Error('Class checksum');
 let offset=0;await Promise.all(assets.map(([id,n,w,h])=>{const slice=bytes.subarray(offset,offset+n);offset+=n;return setImage(id,slice,w,h)}));const ladaArm=$('ladaArm');ladaArm.src=$('rivalArm').src;await ladaArm.decode();classReady=true;render();
 }catch(e){console.warn('Puhlis class',e);$('readingStatus').textContent='Не удалось загрузить класс.';$('readingRetry').hidden=false}finally{busy=false}}
async function loadPrep(){if(busy||prepReady)return;busy=true;$('readingRetry').hidden=true;$('readingStatus').textContent='Готовимся к путешествию…';try{
 const prefix='images/magic-school/hall-v2/';const [hall,teacher]=await Promise.all([getParts(prefix,0,14,25,117100),getParts(prefix,22,25,25,117100)]);
 const teacherStart=2150756+626150+494382-22*chunk;await Promise.all([setImage('prepArt',hall.subarray(0,2150756),1672,941),setImage('prepTeacher',teacher.subarray(teacherStart,teacherStart+532212),562,864)]);
 prepReady=true;render();
 }catch(e){console.warn('Puhlis preparation',e);$('readingStatus').textContent='Не удалось загрузить зал.';$('readingRetry').hidden=false}finally{busy=false}}
$('readingRetry').addEventListener('click',()=>mode==='class'?loadClass():mode==='sheet'?loadSheet():loadPrep());
window.addEventListener('pagehide',e=>{if(!e.persisted)urls.forEach(u=>URL.revokeObjectURL(u))});render();loadClass();
})();