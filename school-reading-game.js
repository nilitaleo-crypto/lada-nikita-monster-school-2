/* No timer: the teacher decides who read first. All state transitions are replay-safe. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),scene=$('readingScene'),toolbar=$('teacherTools'),q=new URLSearchParams(location.search),online=q.get('coop')==='1'&&window.parent!==window,student=online&&q.get('role')!=='teacher';
if(student){document.body.classList.add('student');toolbar.setAttribute('aria-hidden','true')}
const initial=[['МА','syllable'],['СО','syllable'],['ЛУ','syllable'],['РЫ','syllable'],['КО-ТЫ','word'],['ЛУ-НА','word'],['КНИ-ГА','word'],['МА-МА','word'],['КОТ СПИТ','sentence'],['У КО-ТА\nЛА-ПЫ','sentence'],['МА-МА МЫ-ЛА\nРА-МУ','sentence'],['ЛА-ДА\nЧИ-ТА-ЕТ','sentence']];
// Adapted from the user's photographed 5+ workbook pages; new drawings and oral format.
const decks={"grammar":[["Е   И   Я","letter","С какой буквы начинается?","apple","Я"],["А  К  О  М  И","letters","Назови гласные","","А, О, И"],["Д□М","word","Вставь гласную","house","О"],["СТ□Л","word","Вставь гласную","table","О"],["СТ□Л","word","Вставь гласную","chair","У"],["Л□М□Н","word","Вставь гласные","lemon","И, О"],["РЫ-БА","word","Сколько слогов?","fish","2"],["КО-РО-НА","word","Сколько слогов?","crown","3"],["100 Л","word","Разгадай ребус","","СТОЛ"],["Г + РО-ЗА","word","Разгадай ребус","rose","ГРОЗА"],["ДЕНЬ","word","Исправь букву","stump","ПЕНЬ"],["□ У □ А","word","Назови слово","hand","РУКА"]],"speech":[["ДА — ДО — ДУ","drill","Прочитай","",""],["ТА — ТО — ТУ","drill","Прочитай","",""],["ГА — ГО — ГУ","drill","Прочитай","",""],["КА — КО — КУ","drill","Прочитай","",""],["СА — СО — СУ","drill","Прочитай","",""],["ЗА — ЗО — ЗУ","drill","Прочитай","",""],["ЦА — ЦО — ЦУ","drill","Прочитай","",""],["КОЗА — КОСА","drill","Чем отличаются?","","З и С"],["ДОБ-РЫЙ — …","drill","Назови наоборот","","ЗЛОЙ"],["ГРОМ-КИЙ — …","drill","Назови наоборот","","ТИХИЙ"],["ВЫ-СО-КИЙ — …","drill","Назови наоборот","","НИЗКИЙ"],["ДО-МИК — ДОМ — …","drill","Маленький, обычный, большой","","ДОМИЩЕ"],["КО-ТИК — КОТ — …","drill","Маленький, обычный, большой","","КОТИЩЕ"],["КЛЮЧ","word","Назови два значения","","Дверной ключ, родник или музыкальный ключ"],["ДОМ — …","word","Один — много","","ДОМА"],["КОТ — …","word","Один — много","","КОТЫ"]]};
const icons={"apple":"<path d=\"M50 31C27 8 7 32 16 64c7 25 21 27 34 18 13 9 28 7 34-18C93 32 72 8 50 31Z\" fill=\"#d66c59\"/><path d=\"M50 32q-2-18 5-23\" fill=\"none\" stroke=\"#936344\" stroke-width=\"6\"/><path d=\"M54 18Q74 1 83 15Q69 29 54 18Z\" fill=\"#8bb986\"/>","house":"<path d=\"M18 44h64v43H18z\" fill=\"#d9b47a\"/><path d=\"M8 48 50 9 92 48Z\" fill=\"#a85f64\"/><path d=\"M43 61h17v26H43z\" fill=\"#795139\"/><path d=\"M25 53h12v15H25zM65 53h12v15H65z\" fill=\"#a9d7e2\"/>","table":"<path d=\"M13 38h74v12H13z\" fill=\"#d0a267\"/><path d=\"M22 48 18 89M78 48 82 89\" stroke=\"#a77d54\" stroke-width=\"9\" stroke-linecap=\"round\"/><ellipse cx=\"50\" cy=\"37\" rx=\"40\" ry=\"10\" fill=\"#e5bf80\"/>","chair":"<path d=\"M28 14h43v40H28z\" fill=\"none\" stroke=\"#d0a267\" stroke-width=\"7\"/><path d=\"M42 15v38M57 15v38\" stroke=\"#d0a267\" stroke-width=\"5\"/><path d=\"M23 54h53v11H23z\" fill=\"#e5bf80\"/><path d=\"M29 64 25 91M70 64 75 91\" stroke=\"#a77d54\" stroke-width=\"7\" stroke-linecap=\"round\"/>","lemon":"<ellipse cx=\"50\" cy=\"52\" rx=\"37\" ry=\"25\" transform=\"rotate(-26 50 52)\" fill=\"#f4d16f\"/><path d=\"M77 31 88 22 87 36Z M21 73 10 81 12 66Z\" fill=\"#f4d16f\"/><path d=\"M48 28q10-24 30-15-10 18-30 15\" fill=\"#86ad77\"/>","fish":"<path d=\"M25 50 6 28v44Z\" fill=\"#e3a36e\"/><ellipse cx=\"56\" cy=\"50\" rx=\"34\" ry=\"23\" fill=\"#84b9c1\"/><path d=\"M43 33 54 19 66 30M45 69 60 82 71 68\" fill=\"#e3a36e\"/><circle cx=\"76\" cy=\"44\" r=\"4\" fill=\"#273a4c\"/>","crown":"<path d=\"M12 25 33 48 50 13 68 48 88 25 80 80H20Z\" fill=\"#e8bd69\" stroke=\"#fff0b0\" stroke-width=\"3\"/><path d=\"M22 66h56\" stroke=\"#af793c\" stroke-width=\"5\"/><circle cx=\"50\" cy=\"56\" r=\"7\" fill=\"#b46aa3\"/>","rose":"<path d=\"M50 48v44\" stroke=\"#85ae78\" stroke-width=\"7\"/><path d=\"M50 72Q18 43 18 65Q29 84 50 72M50 80Q79 51 82 70Q70 91 50 80\" fill=\"#85ae78\"/><path d=\"M50 53Q20 53 19 27Q23 9 41 18Q50 3 61 17Q85 8 82 34Q75 52 50 53Z\" fill=\"#ce667b\"/><path d=\"M33 27q15-12 33 0-15 22-33 0\" fill=\"#e68a96\"/>","stump":"<path d=\"M29 28 24 72 12 89 43 82 54 90 67 80 89 88 75 71 70 28Z\" fill=\"#9b694e\"/><ellipse cx=\"50\" cy=\"28\" rx=\"21\" ry=\"10\" fill=\"#d6a678\"/><ellipse cx=\"50\" cy=\"28\" rx=\"13\" ry=\"5\" fill=\"none\" stroke=\"#a87551\" stroke-width=\"2\"/>","hand":"<path d=\"M34 89 26 66 12 48q-3-9 6-10l13 13V18q0-9 8-9t7 9v25-31q1-8 8-7t7 8v30-24q1-8 8-7t6 8v28-16q1-7 7-6t5 8v30q-3 19-13 25Z\" fill=\"#deb18e\" stroke=\"#ad795d\" stroke-width=\"2\"/>"};
const deckNames={reading:'Чтение',grammar:'Грамота',speech:'Речь'};
const deckItems=key=>key==='reading'?initial:decks[key];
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
 scene.dataset.mode=mode;scene.dataset.winner=winner;
 const inClass=mode==='class';for(const id of ['board','classArt','rivalArt','ladaRobe','ladaHead'])$(id).hidden=!inClass;
 $('rivalArm').hidden=!inClass||winner!=='rival';$('prep').hidden=inClass;$('prepArt').hidden=inClass||!prepReady;$('prepTeacher').hidden=inClass||!prepReady;
 toolbar.replaceChildren();$('prepChoices').replaceChildren();
 const ready=inClass?classReady:prepReady;
 scene.dataset.state=ready?'ready':'loading';$('readingLoad').hidden=ready;
 if(!ready)return;
 if(inClass){
  const [word,kind,instruction='',picture='',answer='']=queue[index];
  scene.dataset.deck=deck;
  const hint=$('boardInstruction'),art=$('boardPicture');
  hint.textContent=instruction;hint.hidden=!instruction;
  const hasPicture=Boolean(picture&&icons[picture]);art.toggleAttribute('hidden',!hasPicture);art.innerHTML=hasPicture?icons[picture]:'';
  $('readingPrompt').textContent=word;$('readingPrompt').className='prompt '+kind+(picture?' illustrated':'');
  if(!student&&answer)toolbar.setAttribute('data-answer',answer);else toolbar.removeAttribute('data-answer');
  $('classMarks').textContent=stars(Math.min(score,7),7);$('classMarks').setAttribute('aria-label','Лада ответила первой '+score+' раз');
  if(!winner){add('puhlisLada','Лада первая',()=>mark('lada'),'tool primary');add('puhlisRival','Она первая',()=>mark('rival'));add('puhlisSkip','Пропустить',beginPrep,'tool subtle');for(const key of ['reading','grammar','speech'])if(key!==deck)add('puhlisDeck-'+key,deckNames[key],()=>switchDeck(key),'tool subtle')}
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