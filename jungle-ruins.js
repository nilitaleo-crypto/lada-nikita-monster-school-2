(()=>{
"use strict";
const $=id=>document.getElementById(id), root=$("ruins"), source=$("source"), answers=$("answers"), word=$("focusWord");
const images=[4,5,6,7].map(n=>"images/ruins/page-"+n+".webp");
const rooms=[[],[],[],[]];let room=0;
const add=(kind,crop,prompt,opts,answer,pattern="",solution="")=>rooms[room].push({kind,crop,prompt,opts,answer,pattern,solution});
const pick=(kind,crop,prompt,opts,answer)=>add(kind,crop,prompt,opts,answer);
const fill=(kind,crop,prompt,pattern,solution,opts)=>add(kind,crop,prompt,opts,null,pattern,solution);
const V=["А","О","У","Э","Ы","И","Е","Ё","Ю","Я"];
const C=["Б","В","Г","Д","Ж","З","К","Л","М","Н","П","Р","С","Т","Ф","Х","Ц","Ч","Ш","Щ","Ь"];
const syll=(crop,prompt,n)=>pick("syllable",crop,prompt,["▰","▰▰","▰▰▰","▰▰▰▰"],n-1);
const chooseLetter=(crop,answer)=>pick("match",crop,"С какого звука начинается название?",["З","Ф","Ж","Д","Ч"],["З","Ф","Ж","Д","Ч"].indexOf(answer));
pick("match",[130,100,80,105],"С какой буквы начинается слово?",["З","Ф","Ж","Д","Ч"],0);
pick("match",[200,155,83,93],"С какой буквы начинается слово?",["З","Ф","Ж","Д","Ч"],1);
pick("match",[431,97,61,130],"С какой буквы начинается слово?",["З","Ф","Ж","Д","Ч"],2);
pick("match",[406,252,80,57],"С какой буквы начинается слово?",["З","Ф","Ж","Д","Ч"],3);
pick("match",[291,218,85,60],"С какой буквы начинается слово?",["З","Ф","Ж","Д","Ч"],4);
fill("letter",[60,358,80,74],"Вставь гласные","_Т_Г","УТЮГ",V);
fill("letter",[222,342,63,41],"Вставь гласные","Л_М_Н","ЛИМОН",V);
fill("letter",[210,408,75,43],"Вставь гласные","_СК_М_","ЭСКИМО",V);
fill("letter",[59,462,77,58],"Вставь гласную","Д_М","ДОМ",V);
fill("letter",[201,473,85,61],"Вставь гласные","Ф_РТ_К","ФАРТУК",V);
pick("match",[347,325,139,241],"Какой рисунок подходит к схеме?",["ДУШ","СТУЛ","РУКА"],2);
fill("rebus",[34,573,207,97],"Расшифруй слово","___","ДУБ",C.concat(V));
fill("rebus",[275,573,179,96],"Расшифруй слово","____","КЛЁН",C.concat(V));
room=1;
add("vowels",[19,56,307,241],"Найди все гласные",["Е","Ц","О","К","У","Ж","И","Ё","Ю","А","Я","Д","Ы","Ф"],null,"","ЕОУИЁЮАЯЫ");
fill("correct",[348,100,107,81],"Исправь слово","_ЕНЬ","ПЕНЬ",["Д","П","Л","Т"]);
fill("correct",[341,183,123,109],"Исправь слово","_ИСТ","АИСТ",["Л","А","О","У"]);
fill("letter",[130,477,104,80],"Восстанови слово","_О__","ВОЛК",C);
fill("letter",[88,401,75,67],"Восстанови слово","_И_А","ЛИСА",C);
fill("letter",[173,425,56,49],"Восстанови слово","_АЯ_","ЗАЯЦ",C);
fill("letter",[27,446,72,96],"Восстанови слово","_Е__Е__","МЕДВЕДЬ",C);
fill("letter",[250,414,54,49],"Восстанови слово","_О_О_О_","КОЛОБОК",C);
fill("rebus",[17,569,451,100],"Отгадай загадку","__","УМ",C.concat(V));
room=2;
const check=(crop)=>pick("syllable",crop,"Правильная схема?",["Да","Нет"],0);
check([225,96,249,62]);check([222,154,254,49]);check([225,202,254,59]);check([226,261,253,62]);
syll([46,371,76,69],"Сколько слогов?",2);syll([211,356,67,75],"Сколько слогов?",2);syll([44,476,128,54],"Сколько слогов?",3);syll([216,476,67,53],"Сколько слогов?",3);
fill("rebus",[343,346,133,95],"Отгадай ребус","____","СТОЛ",C.concat(V));
fill("rebus",[340,444,135,104],"Отгадай ребус","_____","ГРОЗА",C.concat(V));
fill("rebus",[27,568,447,99],"Отгадай загадку","___","МЯЧ",C.concat(V));
room=3;
const hard=(crop,letter,soft)=>pick("hard",crop,"Последний звук", [letter,letter+"’"],soft?1:0);
hard([174,99,133,85],"С",true);hard([316,106,140,81],"С",false);hard([177,191,128,89],"Р",true);hard([308,205,141,79],"Р",false);hard([176,282,128,96],"Н",false);hard([318,287,132,90],"Н",true);
fill("correct",[19,326,132,229],"Исправь слово","_УК","ЛУК",["Ж","Л","Б","С"]);
syll([179,428,128,83],"Сколько слогов?",2);syll([337,432,104,83],"Сколько слогов?",3);
fill("rebus",[17,565,451,98],"Отгадай загадку","___","ЭХО",C.concat(V));
// AI illustrations, indexed by the original exercise order. No text baked into artwork.
const hdAtlas="images/ruins/hd-atlas.webp";
const hdFlamingo="images/ruins/hd-flamingo.webp";
const aiArt=[
 [[0],["flamingo"],[2],[3],[4],[5],[6],[7],[8],[9],[10,11,12],[13,14,15],[16,17,18,19]],
 [null,[20],[21],[22],[23],[24],null,null,null],
 [[8],["fish"],["cow"],[4],null,null,null,null,null,null,null],
 [null,null,null,null,null,[20],null,null,null,null]
];
const state={room:0,index:0,revision:0,filled:"",vowels:[],finished:false,ready:false};window.Ruins={state,rooms};
let ctx=null,enabled=true,effectTimer=0,observer=null;
function sound(ok){if(!enabled||!ctx)return;try{const t=ctx.currentTime;const o=ctx.createOscillator(),g=ctx.createGain();o.type=ok?"sine":"triangle";o.frequency.setValueAtTime(ok?523:145,t);o.frequency.exponentialRampToValueAtTime(ok?880:95,t+.15);g.gain.setValueAtTime(.065,t);g.gain.exponentialRampToValueAtTime(.001,t+.23);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+.24)}catch{}}
function unlock(){try{ctx??=new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==="suspended")ctx.resume().catch(()=>{})}catch{}}
document.addEventListener("pointerdown",unlock,{passive:true});
$("audio").onclick=()=>{unlock();enabled=!enabled;$("audio").textContent=enabled?"♪":"×♪";if(enabled)sound(true)};
$("book").onclick=()=>{$("originalArt").src=images[state.room];$("original").hidden=false};
$("closeBook").onclick=()=>$("original").hidden=true;
const current=()=>rooms[state.room][state.index];
function button(parent,id,label,fn,small=false){const b=document.createElement("button");b.type="button";b.id="ruin-"+state.revision+"-"+id;b.className="tile";b.textContent=label;if(small)b.dataset.small="1";b.onclick=fn;parent.append(b);return b}
function fx(name,kind){root.classList.remove("success","trap","opening");root.dataset.kind=kind;void root.offsetWidth;root.classList.add(name);clearTimeout(effectTimer);effectTimer=setTimeout(()=>root.classList.remove(name),700)}
function wrong(){sound(false);$("feedback").textContent="Попробуй ещё";fx("trap",current().kind)}
function cropImage(rect){if(observer)observer.disconnect();const [x,y,w,h]=rect;const div=document.createElement("div");div.className="crop";const im=document.createElement("img");im.src=images[state.room];im.alt="Задание из учебника";div.append(im);source.append(div);const fit=()=>{const k=Math.min(source.clientWidth/w,source.clientHeight/h);if(k<=0)return;div.style.width=w*k+"px";div.style.height=h*k+"px";im.style.width=499*k+"px";im.style.height=700*k+"px";im.style.left=-x*k+"px";im.style.top=-y*k+"px"};fit();observer=new ResizeObserver(fit);observer.observe(source)}
function hdPicture(key,parent){
 const div=document.createElement("div");div.className="hd-picture";
 if(typeof key==="string"){
  const img=document.createElement("img");img.className="hd-full";
  img.src=key==="flamingo"?hdFlamingo:key==="fish"?"images/magic-school/flight/word-fish.webp":"images/magic-school/flight/word-cow.webp";img.alt="";div.append(img);
 }else{
  const x=[0,307,614,922,1228,1536],y=[0,222,432,625,814,1024];
  const col=key%5,row=Math.floor(key/5),w=x[col+1]-x[col],h=y[row+1]-y[row];
  const piece=document.createElement("div");piece.className="hd-piece";piece.style.aspectRatio=w+"/"+h;
  piece.style.backgroundImage="url("+hdAtlas+")";
  piece.style.backgroundSize=(1536/w*100)+"% "+(1024/h*100)+"%";
  piece.style.backgroundPosition=(x[col]/(1536-w)*100)+"% "+(y[row]/(1024-h)*100)+"%";
  div.append(piece);
 }
 parent.append(div);
}
function renderArt(t){
 const keys=aiArt[state.room][state.index];
 if(!keys){cropImage(t.crop);return}
 const group=document.createElement("div");group.className="hd-group"+(keys.length>1?" multi":"");
 keys.forEach(k=>hdPicture(k,group));source.append(group);
 if(state.room===0&&state.index===10){const schema=document.createElement("div");schema.className="hd-schema";schema.textContent="□ У □ А";source.append(schema);source.classList.add("with-schema");}
 if(state.room===2&&state.index<4){const schema=document.createElement("div");schema.className="hd-schema";schema.textContent=Array(state.index+1).fill("▰").join(" ");source.append(schema);source.classList.add("with-schema");}
 if(state.room===1&&state.index<3){const schema=document.createElement("div");schema.className="hd-schema";schema.textContent=state.index===1?"ДЕНЬ":"ЛИСТ";source.append(schema);source.classList.add("with-schema");}
}
function updateSteps(){const el=$("steps");el.replaceChildren();for(let i=0;i<4;i++){const s=document.createElement("span");if(i<state.room||state.finished)s.className="done";else if(i===state.room)s.className="on";el.append(s)}}
function next(){const kind=current().kind;state.index++;state.revision++;state.filled="";state.vowels=[];let opening=false;if(state.index>=rooms[state.room].length){opening=true;if(state.room===3){state.finished=true;state.index=rooms[3].length}else{state.room++;state.index=0}}render();sound(true);fx(opening?"opening":"success",kind)}
function letterOptions(t,expected){if(t.opts.length<=10)return t.opts;const i=t.opts.indexOf(expected);const a=[expected,t.opts[(i+3)%t.opts.length],t.opts[(i+7)%t.opts.length],t.opts[(i+11)%t.opts.length],t.opts[(i+15)%t.opts.length]];return [...new Set(a)].sort((x,y)=>x.localeCompare(y,"ru"))}
function render(){root.dataset.room=state.room;updateSteps();if(observer)observer.disconnect();source.replaceChildren();source.classList.remove("with-schema");word.replaceChildren();answers.replaceChildren();$("trail").replaceChildren();$("feedback").textContent="";const skip=document.querySelector("footer button");skip.id="ruin-"+state.revision+"-skip";skip.onclick=()=>{if(!state.finished)next()};skip.hidden=state.finished;
if(state.finished){root.classList.add("finished");$("prompt").textContent="Язык руин пробудился!";const s=document.createElement("span");s.textContent="✧";source.append(s);button(answers,"again","Сначала",()=>{state.room=0;state.index=0;state.finished=false;state.revision++;state.filled="";state.vowels=[];root.classList.remove("finished");render()});return}
const t=current();root.dataset.kind=t.kind;$("prompt").textContent=t.prompt;renderArt(t);
for(let i=0;i<rooms[state.room].length;i++){const s=document.createElement("span");if(i<state.index)s.className="built";$("trail").append(s)}
if(t.pattern){let blank=0;[...t.pattern].forEach(ch=>{const s=document.createElement("span");s.className="cell";if(ch==="_"){s.textContent=state.filled[blank]||"";if(blank<state.filled.length)s.classList.add("filled");else if(blank===state.filled.length)s.classList.add("active");blank++}else s.textContent=ch;word.append(s)});const missing=[...t.pattern].map((ch,i)=>ch==="_"?t.solution[i]:"").join("");const expected=missing[state.filled.length];letterOptions(t,expected).forEach((ch,i)=>button(answers,"pick-"+i,ch,()=>{if(ch!==expected)return wrong();state.filled+=ch;state.revision++;if(state.filled.length===missing.length){next();return}render();sound(true);fx("success",t.kind)}));return}
if(t.kind==="vowels"){t.opts.forEach((ch,i)=>{if(state.vowels.includes(ch))return;button(answers,"pick-"+i,ch,()=>{if(!t.solution.includes(ch))return wrong();state.vowels.push(ch);state.revision++;if(state.vowels.length===t.solution.length){next();return}render();sound(true);fx("success",t.kind)})});return}
t.opts.forEach((ch,i)=>button(answers,"pick-"+i,ch,()=>{if(i===t.answer)next();else wrong()},ch.length>5))}
render();state.ready=true;
})();