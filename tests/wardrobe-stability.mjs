/* Regression tests: selecting costumes must not recursively reload the page. */
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const body=fs.readFileSync('wardrobe.js','utf8');
const bridge=fs.readFileSync('world-coop-bridge.js','utf8');
const coop=fs.readFileSync('coop.js','utf8');
const html=fs.readFileSync('wardrobe.html','utf8');
const store=new Map([['tivvig_outfit_stars_unlocked_v1','unlocked']]);
const events=[];
let writes=0,sourceChanges=0,faceCount=0;
const localStorage={
  getItem(k){return store.get(k)??null},
  setItem(k,v){writes++;store.set(k,String(v))}
};
const layer={
  attrs:new Map(),hidden:true,style:{},
  getAttribute(k){return this.attrs.get(k)??null},
  hasAttribute(k){return this.attrs.has(k)},
  setAttribute(k,v){sourceChanges++;this.attrs.set(k,v)},
  removeAttribute(k){this.attrs.delete(k)}
};
const base={style:{clipPath:'original'},getAttribute(k){return k==='src'?'images/lada-cutout.webp':null}};
let face=null;
const container={
  dataset:{},
  querySelector(s){
    if(s==='[data-outfit-layer]')return layer;
    if(s==='[data-outfit-face]')return face;
    return null;
  },
  querySelectorAll(s){return s==='img'?[base,layer,...(face?[face]:[])]:[]},
  appendChild(el){face=el;faceCount++}
};
class CustomEvent{constructor(type,options={}){this.type=type;this.detail=options.detail}}
const window={
  localStorage,
  dispatchEvent(e){events.push(e.type)}
};
const document={
  createElement(tag){return {tagName:tag,style:{},setAttribute(){},getAttribute(k){return k==='src'?this.src??null:null},hidden:false}}
};
vm.runInNewContext(body,{window,document,CustomEvent,console});
const api=window.TivvigWardrobe;
assert(api&&Array.isArray(api.CATALOG),'Wardrobe must initialize');
assert.equal(api.selected(),'default');
api.equip(container);
assert.equal(layer.hidden,true,'Default outfit has no second image layer');
assert.equal(api.select('stars'),true);
assert.equal(events.filter(e=>e==='tivvig-outfit-changed').length,1);
api.equip(container);
assert.equal(layer.getAttribute('src'),'images/star-outfit.webp');
api.equip(container);
assert.equal(sourceChanges,1,'An unchanged costume must not trigger a second image load');
assert.equal(faceCount,1,'The real Lada face overlay is created once');
assert.equal(api.select('stars'),true);
assert.equal(events.filter(e=>e==='tivvig-outfit-changed').length,1,'Choosing worn costume is a no-op');
assert.equal(api.unlocked('hecate'),true,'Archived costume must remain available');
assert.equal(api.unlocked('egyptMoon'),true);
assert.equal(api.unlocked('hippomath'),true);
assert.equal(api.unlocked('monankaka'),true,'Archived forge costume remains available');
assert.equal(api.unlocked('stars'),true);
assert.equal(api.select('mermaid'),false,'Active forest reward remains locked before completion');
assert.equal(api.select('default'),true);
api.equip(container);
assert.equal(layer.hidden,true);
assert.equal(layer.hasAttribute('src'),false);
assert.equal(face.hidden,true);
const count=events.length;
assert.equal(api.select('default'),true);
assert.equal(events.length,count,'Repeated default selection is not rebroadcast');
assert.equal(writes,2,'Only actual outfit changes persist');
assert.equal(api.unlocked('shark'),false,'Shark costume remains locked until all three classes');
for(const cls of ['math','writing','reading'])store.set('tivvig_reward_shark_school_'+cls+'_v1','unlocked');
assert.equal(api.select('shark'),true);api.equip(container);
assert.equal(layer.getAttribute('src'),'images/lada-shark-earless.webp');
assert.equal(base.style.clipPath,'polygon(38% 8%,62% 8%,62% 25.4%,38% 25.4%)');
assert.equal(api.select('default'),true);api.equip(container);
assert.equal(base.style.clipPath,'original','Removing shark costume restores original Lada cutout');
assert(!/dispatchEvent\(new Event\(["']pageshow["']\)\)/.test(bridge),'Firebase inventory cannot fake pageshow');
assert(bridge.includes('lastOutfitNotice'),'Co-op bridge must coalesce duplicate costume notifications');
assert(bridge.includes('if(page!==current)send("navigate",page)'),'Same-page links cannot trigger new iframe epochs');
assert(coop.includes('if(path===currentPage)return;'),'The parent must reject recursive navigation');
assert(coop.includes('if(value!==currentPage)navigate(value);'),'The iframe navigation message must not reload its own page');
const wardrobeVersion=Number(html.match(/src=["']wardrobe\.js\?v=(\d+)["']/)?.[1]);
assert(wardrobeVersion>=18,'Wardrobe must load the shark-compatible script version');
assert(!body.includes('data-outfit-hands'),'Fitted hippo costume must not create floating hands');
console.log('WARDROBE STABILITY PASS: repeated costume selection, source decode, face overlays, co-op dedup and self-links');
