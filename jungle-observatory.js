(()=>{
"use strict";
const $=id=>document.getElementById(id),root=$("scene"),seq=$("sequence"),controls=$("controls"),actions=$("actions");
const COLORS=["#e54446","#f29232","#f0d43b","#43935a","#76badc","#3279bb","#9a76be"];
const front0=[0,1,2,3],rotate=a=>[a[2],a[0],a[3],a[1]];
const cube=(f,top,side,green)=>({f,top,side,green});
const rows=[
 {type:"flower",prompt:"Убери лишний лепесток",shown:[127,63,31],start:31,goal:15},
 {type:"digit",prompt:"Продолжи ряд",shown:[1,2,3],start:null,goal:4,options:[2,4,5]},
 {type:"letter",prompt:"Продолжи ряд",shown:["М","А","М"],start:null,goal:"А",options:["М","А","О"]},
 {type:"arrow",prompt:"Поверни стрелку",shown:[-135,135,45],start:45,goal:-45},
 {type:"edge",prompt:"Убери одну сторону",shown:[15,14,12],start:12,goal:8},
 {type:"domino",prompt:"Добавь точки",shown:[[1,2],[2,3],[3,4]],start:[3,4],goal:[4,5]},
 {type:"domino",prompt:"Измени точки",shown:[[1,4],[2,3],[3,2]],start:[3,2],goal:[4,1]},
 {type:"cube",prompt:"Настрой куб",shown:[cube(front0,1,4,false),cube(rotate(front0),2,3,true),cube(rotate(rotate(front0)),3,2,false)],start:cube(rotate(rotate(front0)),3,2,false),goal:cube(rotate(rotate(rotate(front0))),4,1,true)}
];
const copy=x=>JSON.parse(JSON.stringify(x));
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const state={mode:"entry",index:0,revision:0,value:null,solved:0,skipped:0,finished:false};window.Observatory={state,rows};
let context=null,muted=false,fxTimer=0,bridgeReady=false,dragSuppress="";
document.addEventListener("click",e=>{if(e.isTrusted&&dragSuppress&&e.target.closest?.("button")?.id===dragSuppress){e.preventDefault();e.stopImmediatePropagation()}},true);
window.addEventListener("tivvig:bridge-ready",()=>bridgeReady=true);
function unlock(){try{context??=new (window.AudioContext||window.webkitAudioContext)();if(context.state==="suspended")context.resume().catch(()=>{})}catch{}}
document.addEventListener("pointerdown",unlock,{passive:true});
$("audio").onclick=()=>{unlock();muted=!muted;$("audio").textContent=muted?"×♪":"♪";if(!muted)tone(true)};
function tone(ok){if(muted||!context||context.state!=="running")return;try{const t=context.currentTime,o=context.createOscillator(),g=context.createGain();o.type=ok?"sine":"triangle";o.frequency.setValueAtTime(ok?440:170,t);o.frequency.exponentialRampToValueAtTime(ok?880:110,t+.25);g.gain.setValueAtTime(.08,t);g.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(g).connect(context.destination);o.start(t);o.stop(t+.31)}catch{}}
function fx(name){root.classList.remove("success","wrong","complete");void root.offsetWidth;root.classList.add(name);clearTimeout(fxTimer);fxTimer=setTimeout(()=>root.classList.remove(name),1500)}
function svg(s){return '<svg viewBox="0 0 100 100" aria-hidden="true">'+s+'</svg>'}
function dots(n,x,y,w,h,color="#263c45"){const pts=[[.25,.22],[.75,.78],[.75,.22],[.25,.78],[.5,.5],[.25,.5],[.75,.5]];let ids=n===1?[4]:n===2?[0,1]:n===3?[0,4,1]:n===4?[0,1,2,3]:n===5?[0,1,2,3,4]:n===6?[0,1,2,3,5,6]:[];return ids.map(i=>'<circle cx="'+(x+pts[i][0]*w)+'" cy="'+(y+pts[i][1]*h)+'" r="3.5" fill="'+color+'"/>').join("")}
function symbol(type,v){
 if(v===null)return '<span class="glyph">?</span>';
 if(type==="digit"||type==="letter")return '<span class="glyph">'+v+'</span>';
 if(type==="flower")return svg(COLORS.map((c,i)=>v&(1<<i)?'<ellipse cx="50" cy="28" rx="8" ry="19" fill="'+c+'" stroke="#765434" stroke-width=".7" transform="rotate('+(i*360/7)+' 50 50)"/>':'').join("")+'<circle cx="50" cy="50" r="5" fill="#deb249"/>');
 if(type==="arrow")return svg('<g transform="rotate('+v+' 50 50)" fill="none" stroke="#ad4936" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M18 50H80M57 27L80 50L57 73"/></g>');
 if(type==="edge"){const edges=["M50 17L83 50","M83 50L50 83","M50 83L17 50","M17 50L50 17"];return svg(edges.map((d,i)=>v&(1<<i)?'<path d="'+d+'" stroke="#a94736" stroke-width="6" fill="none" stroke-linecap="round"/>':'').join(""))}
 if(type==="domino")return svg('<rect x="26" y="6" width="48" height="88" rx="5" fill="#8fc2d9" stroke="#456b7c" stroke-width="2"/><path d="M26 50H74" stroke="#456b7c" stroke-width="2"/>'+dots(v[0],28,8,44,40)+dots(v[1],28,52,44,40));
 if(type==="cube"){const c=["#bd5145","#4a87b6","#dfbc4b","#4a9167"];const tiles=v.f.map((j,i)=>'<rect x="'+(12+(i%2)*28)+'" y="'+(35+Math.floor(i/2)*28)+'" width="28" height="28" fill="'+c[j]+'" stroke="#665131" stroke-width=".7"/>').join("");const tri=Array.from({length:v.side},(_,i)=>{const x=72+(i%2)*10,y=47+Math.floor(i/2)*19;return '<path d="M'+x+' '+y+' l8 -5 v12 z" fill="#273b34"/>'}).join("");return svg('<path d="M12 35L32 15H88L68 35Z" fill="#76b9d8" stroke="#665131"/><path d="M68 35L88 15V72L68 91Z" fill="'+(v.green?"#6ca66c":"#d5a246")+'" stroke="#665131"/>'+tiles+Array.from({length:v.top},(_,i)=>'<ellipse cx="'+(35+(i%2)*24)+'" cy="'+(21+Math.floor(i/2)*7)+'" rx="3.5" ry="2" fill="#263c45"/>').join("")+tri)}
 return "";
}
function btn(parent,key,label,fn,cls="tool",pressed=null){const b=document.createElement("button");b.type="button";b.id="obs-"+state.revision+"-"+key;b.className=cls;b.textContent=label;if(pressed!==null)b.setAttribute("aria-pressed",String(pressed));b.onclick=fn;parent.append(b);return b}
function change(v){state.value=copy(v);state.revision++;render()}
function start(){state.mode="play";state.index=0;state.value=copy(rows[0].start);state.solved=state.skipped=0;state.finished=false;state.revision++;render()}
function next(skip=false){if(!skip&&!equal(state.value,rows[state.index].goal)){$("feedback").textContent="Попробуй ещё";tone(false);fx("wrong");return}if(skip)state.skipped++;else{state.solved++;tone(true)}state.index++;state.revision++;if(state.index>=rows.length){state.mode="reward";state.finished=true;state.value=null;render();fx("complete");return}state.value=copy(rows[state.index].start);render();if(!skip)fx("success")}
function drag(b,label){let ghost=null,origin=null,suppress=false;const clean=()=>{ghost?.remove();ghost=null;origin=null;seq.lastElementChild?.classList.remove("drop")};b.addEventListener("pointerdown",e=>{if(e.button!==0)return;origin=[e.clientX,e.clientY];try{b.setPointerCapture(e.pointerId)}catch{}});b.addEventListener("pointermove",e=>{if(!origin)return;if(!ghost&&Math.hypot(e.clientX-origin[0],e.clientY-origin[1])>8){ghost=document.createElement("div");ghost.className="ghost";ghost.textContent=label;document.body.append(ghost)}if(ghost){ghost.style.left=e.clientX+"px";ghost.style.top=e.clientY+"px";seq.lastElementChild?.classList.add("drop")}});b.addEventListener("pointerup",e=>{if(!ghost){clean();return}const r=seq.lastElementChild.getBoundingClientRect(),inside=e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;clean();suppress=true;dragSuppress=b.id;if(inside){if(bridgeReady)window.dispatchEvent(new CustomEvent("tivvig:request-click",{detail:{selector:"#"+b.id}}));else if(new URLSearchParams(location.search).get("coop")!=="1")b.click()}setTimeout(()=>{suppress=false;if(dragSuppress===b.id)dragSuppress=""},350)});b.addEventListener("pointercancel",clean);b.addEventListener("click",e=>{if(suppress&&e.isTrusted){e.stopImmediatePropagation();e.preventDefault()}},true)}
function render(){root.dataset.mode=state.mode;$("entry").hidden=state.mode!=="entry";$("hall").hidden=state.mode!=="play";$("reward").hidden=state.mode!=="reward";const pr=$("progress");pr.replaceChildren();for(let i=0;i<rows.length;i++){const x=document.createElement("i");x.className=i<state.index?"done":state.mode==="play"&&i===state.index?"current":"";pr.append(x)}if(state.mode==="entry"){const b=$("entry").querySelector("button");b.id="obs-"+state.revision+"-start";b.onclick=start;return}
 if(state.mode==="reward"){const fin=$("finish");fin.replaceChildren();$("reward").querySelector("h1").textContent=state.skipped?"Зал исследован!":"Небесные циклы ожили!";btn(fin,"again","Ещё раз",start,"gold");const a=document.createElement("a");a.href="jungle-island.html";a.className="gold secondary";a.textContent="На остров";fin.append(a);return}
 const t=rows[state.index],v=state.value;seq.replaceChildren();controls.replaceChildren();actions.replaceChildren();$("feedback").textContent="";$("instruction").textContent=t.prompt;
 [...t.shown,v].forEach((x,i)=>{const el=document.createElement("div");el.className="slot"+(i===3?" target":"");el.innerHTML=symbol(t.type,x)+(i===3?'<span class="question">?</span>':"");seq.append(el)});
 if(t.type==="flower"){COLORS.forEach((c,i)=>{const b=btn(controls,"petal-"+i,"",()=>change(v^(1<<i)),"tool swatch",!!(v&(1<<i)));b.innerHTML='<i style="background:'+c+'"></i>';b.setAttribute("aria-label","Лепесток "+(i+1))})}
 else if(t.options){t.options.forEach((o,i)=>{const b=btn(controls,"token-"+i,String(o),()=>change(o),"tool token");drag(b,String(o))})}
 else if(t.type==="arrow"){btn(controls,"left","↶",()=>change(v<=-135?135:v-90));btn(controls,"right","↷",()=>change(v>=135?-135:v+90))}
 else if(t.type==="edge"){["╱","╲","╱","╲"].forEach((x,i)=>{const b=btn(controls,"edge-"+i,"",()=>change(v^(1<<i)),"tool",!!(v&(1<<i)));b.innerHTML=symbol("edge",1<<i);b.setAttribute("aria-label","Сторона "+(i+1))})}
 else if(t.type==="domino"){[0,1].forEach(i=>{const group=document.createElement("div");group.className="actions";btn(group,"minus-"+i,"−",()=>{const a=[...v];a[i]=Math.max(0,a[i]-1);change(a)});const label=document.createElement("span");label.textContent=(i?"Низ ":"Верх ")+v[i];group.append(label);btn(group,"plus-"+i,"+",()=>{const a=[...v];a[i]=Math.min(6,a[i]+1);change(a)});controls.append(group)})}
 else if(t.type==="cube"){btn(controls,"rotate","↻",()=>change({...v,f:rotate(v.f)}));btn(controls,"top","Верх +",()=>change({...v,top:(v.top+1)%7}));btn(controls,"side","Бок −",()=>change({...v,side:(v.side+6)%7}));const b=btn(controls,"color","Цвет",()=>change({...v,green:!v.green}));b.style.background=v.green?"#91c28c":"#e1bc64"}
 btn(actions,"skip","Пропустить",()=>next(true),"gold secondary");btn(actions,"check","Готово",()=>next(false),"gold");
}
render();
})();