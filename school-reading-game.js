/* No timer: the teacher decides who read first. All state transitions are replay-safe. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),scene=$('readingScene'),toolbar=$('teacherTools'),q=new URLSearchParams(location.search),online=q.get('coop')==='1'&&window.parent!==window,student=online&&q.get('role')!=='teacher';
if(student){document.body.classList.add('student');toolbar.setAttribute('aria-hidden','true')}
const initial=[['МА','syllable'],['СО','syllable'],['ЛУ','syllable'],['РЫ','syllable'],['КО-ТЫ','word'],['ЛУ-НА','word'],['КНИ-ГА','word'],['МА-МА','word'],['КОТ СПИТ','sentence'],['У КО-ТА\nЛА-ПЫ','sentence'],['МА-МА МЫ-ЛА\nРА-МУ','sentence'],['ЛА-ДА\nЧИ-ТА-ЕТ','sentence']];
// Adapted from the user's photographed 5+ workbook pages; new drawings and oral format.
const deckNames={reading:'Чтение',grammar:'Грамота',speech:'Речь'};
const deckItems=key=>key==='reading'?initial:window.PuhlisWorkbook.items(key);
const packing=[{q:'Чем будем писать?',options:['КЛЮЧ','ПЕ-РО','КНИ-ГА'],answer:1},{q:'Что будем читать?',options:['КНИ-ГА','СУМ-КА','ЧА-ША'],answer:0},{q:'Чем откроем дверь?',options:['ПЕ-РО','ФО-НАРЬ','КЛЮЧ'],answer:2},{q:'Что осветит путь?',options:['ФО-НАРЬ','КНИ-ГА','КО-ЛЬЦО'],answer:0}];
const assets=[['classArt',1863446,1672,941],['rivalArt',132284,365,358],['rivalArm',45378,127,493],['ladaRobe',92766,471,183]];
const chunk=147456,urls=[];
let revision=0,mode='class',deck='reading',queue=initial.slice(),index=0,score=0,winner='',missed=[],packIndex=0,packDone=0,packResult='',packChoice=-1,classReady=false,prepReady=false,busy=false;
function bump(){scene.dataset.readingRevision=String(++revision)}
function teacherGuard(e){return !(e.isTrusted&&online&&(student||!window.__tivvigWorldBridgeStarted))}
function button(id,label,fn,cls='tool'){const b=document.createElement('button');b.type='button';b.id=id+'-'+revision;b.className=cls;b.textContent=label;if(student&&cls.startsWith('tool'))b.tabIndex=-1;b.addEventListener('click',e=>{if(cls.startsWith('tool')&&!teacherGuard(e))return;fn()});return b}
function add(id,label,fn,cls){toolbar.append(button(id,label,fn,cls))}
function stars(n,total){return '✦'.repeat(n)+'·'.repeat(Math.max(0,total-n))}
function render(){
 scene.dataset.mode=mode;scene.dataset.winner=winner;if(mode!=='class'){scene.dataset.book='false';$('workbookPage').hidden=true;}
 const inClass=mode==='class';for(const id of ['board','classArt','rivalArt','ladaRobe','ladaHead'])$(id).hidden=!inClass;
 $('rivalArm').hidden=!inClass||winner!=='rival';$('prep').hidden=inClass;$('prepArt').hidden=inClass||!prepReady;$('prepTeacher').hidden=inClass||!prepReady;
 toolbar.replaceChildren();$('prepChoices').replaceChildren();
 const ready=inClass?classReady:prepReady;
 scene.dataset.state=ready?'ready':'loading';$('readingLoad').hidden=ready;
 if(!ready)return;
 if(inClass){
  const [word,kind,instruction='',picture='',answer='',sheet]=queue[index];
  scene.dataset.deck=deck;
  const book=$('workbookPage'),isBook=kind==='book'&&!!sheet;
  $('boardInstruction').hidden=true;$('boardPicture').setAttribute('hidden','');
  $('readingPrompt').hidden=isBook;$('classMarks').hidden=isBook;book.hidden=!isBook;
  scene.dataset.book=String(isBook);
  if(isBook){window.PuhlisWorkbook.draw(book,sheet);book.dataset.winner=winner}
  else{$('readingPrompt').textContent=word;$('readingPrompt').className='prompt '+kind}
  if(!student&&answer)toolbar.setAttribute('data-answer',answer);else toolbar.removeAttribute('data-answer');
  $('classMarks').textContent=stars(Math.min(score,7),7);$('classMarks').setAttribute('aria-label','Лада ответила первой '+score+' раз');
  if(!winner){add('puhlisLada','Лада первая',()=>mark('lada'),'tool primary');add('puhlisRival','Она первая',()=>mark('rival'));add('puhlisSkip','Пропустить',beginPrep,'tool subtle');for(const key of ['reading','grammar','speech'])if(key!==deck)add('puhlisDeck-'+key,deckNames[key],()=>switchDeck(key),'tool subtle');if(isBook){if(sheet.lesson>1)add('puhlisLessonPrev','‹ Урок',()=>jumpLesson(-1),'tool subtle');if(sheet.lesson<window.PuhlisWorkbook.lessons[deck].length)add('puhlisLessonNext','Урок ›',()=>jumpLesson(1),'tool subtle')}}
  else add('puhlisNext','Дальше →',advance,'tool primary');
 }else if(mode==='prep'){
  const item=packing[packIndex];$('prepQuestion').textContent=item.q;$('prepQuestion').className='prep-question';$('prepMarks').textContent=stars(packDone,packing.length);
  item.options.forEach((word,i)=>{const b=button('puhlisChoice-'+i,word,()=>choose(i),'choice');if(i===packChoice)b.dataset.result=packResult;if(packResult==='right')b.disabled=true;$('prepChoices').append(b)});
  if(packResult==='right')add('puhlisNext','Дальше →',advancePrep,'tool primary');
  add('puhlisSkip','Пропустить',finish,'tool subtle');
 }else{
  $('prepQuestion').textContent='Вместе в путешествие!';$('prepQuestion').className='prep-question final-text';$('prepMarks').textContent='✦ ✦ ✦';
  add('puhlisRestart','Ещё раз',restart,'tool primary');
  const a=document.createElement('a');a.className='tool';a.href='school-hall.html';a.textContent='В холл';if(student)a.tabIndex=-1;toolbar.append(a);
 }
}
function jumpLesson(delta){if(mode!=='class'||winner||deck==='reading')return;const current=queue[index]?.[5]?.lesson;if(!current)return;const all=deckItems(deck);const next=all.findIndex(card=>card[5]?.lesson===current+delta);if(next<0)return;queue=all;index=next;missed=[];bump();render()}
function switchDeck(key){if(mode!=='class'||winner||key===deck||!Object.prototype.hasOwnProperty.call(deckNames,key))return;deck=key;queue=deckItems(key).slice();index=0;score=0;winner='';missed=[];bump();render()}
function mark(w){if(mode!=='class'||winner)return;winner=w;if(w==='lada')score++;else missed.push(queue[index]);bump();render()}
function advance(){if(mode!=='class'||!winner)return;winner='';index++;if(index>=queue.length){if(score>=7){beginPrep();return}queue=missed.length?missed.slice():deckItems(deck).slice();missed=[];index=0}bump();render()}
function beginPrep(){if(mode!=='class')return;mode='prep';winner='';packIndex=0;packDone=0;packResult='';packChoice=-1;bump();render();if(!prepReady)loadPrep()}
function choose(i){if(mode!=='prep'||packResult==='right'||!prepReady)return;packChoice=i;packResult=i===packing[packIndex].answer?'right':'wrong';if(packResult==='right')packDone++;bump();render()}
function advancePrep(){if(mode!=='prep'||packResult!=='right')return;if(++packIndex>=packing.length){finish();return}packResult='';packChoice=-1;bump();render()}
function finish(){if(mode!=='prep')return;mode='final';bump();render()}
function restart(){if(mode!=='final')return;mode='class';queue=deckItems(deck).slice();index=0;score=0;winner='';missed=[];packIndex=0;packDone=0;packResult='';packChoice=-1;bump();render()}
async function part(prefix,i,expected){const res=await fetch(prefix+'part-'+String(i).padStart(2,'0')+'.bin?v=1');if(!res.ok)throw Error('Part '+i+': '+res.status);const b=new Uint8Array(await res.arrayBuffer());if(b.length!==expected)throw Error('Part length '+i);return b}
async function getParts(prefix,start,end,lastIndex,lastSize){const bytes=new Uint8Array((end-start)*chunk+(end===lastIndex?lastSize:chunk));for(let j=start;j<=end;j+=4){const group=await Promise.all(Array.from({length:Math.min(4,end-j+1)},(_,k)=>part(prefix,j+k,j+k===lastIndex?lastSize:chunk)));group.forEach((b,k)=>bytes.set(b,(j+k-start)*chunk))}return bytes}
async function setImage(id,bytes,w,h){const img=$(id),url=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}));urls.push(url);await new Promise((resolve,reject)=>{img.onload=()=>{img.onload=img.onerror=null;img.naturalWidth===w&&img.naturalHeight===h?resolve():reject(Error(id+' dimensions'))};img.onerror=()=>{img.onload=img.onerror=null;reject(Error(id+' decode'))};img.src=url})}
async function loadClass(){if(busy)return;busy=true;$('readingRetry').hidden=true;$('readingStatus').textContent='Загружаем класс…';try{
 const bytes=await getParts('images/magic-school/reading-v2/',0,14,14,69490);
 if(bytes.length!==2133874||!globalThis.crypto?.subtle)throw Error('Invalid classroom bundle');const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');if(digest!=='ba07baffacb4d62c30c5099a88423e25b295899750fcfa8766bc070d3293ff30')throw Error('Class checksum');
 let offset=0;await Promise.all(assets.map(([id,n,w,h])=>{const slice=bytes.subarray(offset,offset+n);offset+=n;return setImage(id,slice,w,h)}));classReady=true;render();
 }catch(e){console.warn('Puhlis class',e);$('readingStatus').textContent='Не удалось загрузить класс.';$('readingRetry').hidden=false}finally{busy=false}}
async function loadPrep(){if(busy||prepReady)return;busy=true;$('readingRetry').hidden=true;$('readingStatus').textContent='Готовимся к путешествию…';try{
 const prefix='images/magic-school/hall-v2/';const [hall,teacher]=await Promise.all([getParts(prefix,0,14,25,117100),getParts(prefix,22,25,25,117100)]);
 const teacherStart=2150756+626150+494382-22*chunk;await Promise.all([setImage('prepArt',hall.subarray(0,2150756),1672,941),setImage('prepTeacher',teacher.subarray(teacherStart,teacherStart+532212),562,864)]);
 prepReady=true;render();
 }catch(e){console.warn('Puhlis preparation',e);$('readingStatus').textContent='Не удалось загрузить зал.';$('readingRetry').hidden=false}finally{busy=false}}
$('readingRetry').addEventListener('click',()=>mode==='class'?loadClass():loadPrep());
window.addEventListener('pagehide',e=>{if(!e.persisted)urls.forEach(u=>URL.revokeObjectURL(u))});render();loadClass();
})();