/* Optional, local-only visual feedback. Never changes gameplay state or slide images. */
(()=>{
'use strict';
const seen=new WeakMap();
const art='images/magic-school/literacy-lesson-1.webp?v=1';
const atlas='images/magic-school/puhlis-magic-toys.webp?v=1';
const gifts={
 'Д':{box:[276,123,53,49],lid:[274,113,57,27],gnome:[212,80,58,76],toy:0},
 'Л':{box:[334,142,50,45],lid:[332,134,54,26],gnome:[165,110,70,74],toy:1},
 'К':{box:[358,112,50,42],lid:null,gnome:[509,103,78,87],toy:2},
 'Ю':{box:[409,121,57,53],lid:[406,115,59,26],gnome:[455,81,66,95],toy:3}
};
function node(parent,cls,r){const e=document.createElement('div');e.className=cls;e.setAttribute('aria-hidden','true');if(r){e.style.left=r[0]/704*100+'%';e.style.top=r[1]/528*100+'%';e.style.width=r[2]/704*100+'%';e.style.height=r[3]/528*100+'%'}parent.append(e);return e}
function crop(parent,cls,r){const e=node(parent,cls,r);e.style.backgroundImage='url("'+art+'")';e.style.backgroundSize=(704/r[2]*100)+'% '+(528/r[3]*100)+'%';e.style.backgroundPosition=(r[0]/(704-r[2])*100)+'% '+(r[1]/(528-r[3])*100)+'%';return e}
function toy(parent,cls,r,i){const e=node(parent,cls,r);e.style.backgroundImage='url("'+atlas+'")';e.style.backgroundSize='500% 100%';e.style.backgroundPosition=(i*25)+'% 0';return e}
function stars(parent,x,y,spread=32){
 const coords=[[-.9,-.25],[-.7,-.8],[-.22,-1.05],[.32,-.9],[.82,-.5],[.9,.08],[.45,.45],[-.65,.45]];
 coords.forEach(([dx,dy],i)=>{const e=node(parent,'puhlis-magic-star',[x-5,y-5,10,10]);e.textContent=i%3===0?'✧':'✦';e.style.setProperty('--dx',dx*spread+'px');e.style.setProperty('--dy',dy*spread+'px');e.style.setProperty('--delay',(i%3)*.045+'s')})
}
function gift(parent,k){
 const g=gifts[k];if(!g)return;const [x,y,w,h]=g.box;
 const layer=node(parent,'puhlis-magic-event');layer.dataset.effect='gift';layer.dataset.gift=k;
 node(layer,'puhlis-magic-glow',[x-5,y-9,w+10,h+14]);
 node(layer,'puhlis-magic-opening',[x+5,y+3,w-10,10]);
 if(g.lid){const lid=crop(layer,'puhlis-magic-lid',g.lid);lid.style.clipPath='polygon(2% 50%,22% 43%,15% 10%,42% 2%,52% 26%,72% 1%,92% 15%,80% 44%,98% 50%,98% 90%,2% 90%)'}
 toy(layer,'puhlis-magic-toy',[x+w/2-20,y-22,40,40],g.toy);
 const [gx,gy,gw,gh]=g.gnome;node(layer,'puhlis-magic-joy',[gx+3,gy+4,gw-6,gh-8]);
 stars(layer,x+w/2,y+7,35);stars(layer,gx+gw/2,gy+gh*.3,22);
 layer.addEventListener('animationend',e=>{if(e.target===layer)layer.remove()});
}
function duck(parent){
 const layer=node(parent,'puhlis-magic-event');layer.dataset.effect='duck';
 node(layer,'puhlis-magic-glow',[172,243,70,70]);
 toy(layer,'puhlis-magic-duck',[171,240,75,75],4);
 stars(layer,210,274,25);
 layer.addEventListener('animationend',e=>{if(e.target===layer)layer.remove()});
}
function draw(parent,lesson,task,state){
 // The same state object is reused across individual clicks, but a fresh one
 // is created for each task. Replayed/duplicate renders cannot re-fire effects.
 const last=seen.get(state)||{pairs:0,found:0};seen.set(state,{pairs:state.pairs.length,found:state.found.length});
 if(lesson!==0)return;
 if(task===0&&state.pairs.length>last.pairs){const pair=state.pairs.at(-1);if(pair)gift(parent,pair[0].slice(1))}
 if(task===1&&state.found.length>last.found&&state.found.includes('У'))duck(parent);
}
window.PuhlisMagic={draw};
})();