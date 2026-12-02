import assert from 'node:assert/strict';
import fs from 'node:fs';
import {spawn} from 'node:child_process';
import {chromium,webkit} from 'playwright';
const PORT=19537,ROOT='http://127.0.0.1:'+PORT+'/';
const server=spawn('python3',['-m','http.server',String(PORT),'--bind','127.0.0.1'],{stdio:'ignore'});
async function ready(){for(let i=0;i<100;i++){try{if((await fetch(ROOT)).ok)return}catch{}await new Promise(r=>setTimeout(r,100))}throw Error('server unavailable')}
assert(fs.readFileSync('game-registry.js','utf8').includes('"path":"dino-school-writing.html"'));
assert(JSON.parse(fs.readFileSync('firebase.database.rules.json')).rules.rooms.$roomId.page.path['.validate'].includes('dino-school-writing.html'));
async function run(browser,name,viewport){
 const context=await browser.newContext({viewport,hasTouch:viewport.width<1100,reducedMotion:'reduce'});const page=await context.newPage();const errors=[],missing=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.url().startsWith(ROOT)&&r.status()>=400)missing.push(r.url())});
 try{
  await page.goto(ROOT+'dino-school-writing.html');await page.waitForFunction(()=>!!window.TivvigDinoWriting);
  const backgrounds=new Set();
  for(let i=0;i<10;i++){
   assert.equal(await page.evaluate(()=>TivvigDinoWriting.state().sheet),i);
   assert.equal(await page.locator('#writingTeacher').count(),0,'Duplicate baked teacher');
   for(const img of await page.locator('#writingBackdrop,#writingLada img:not([hidden])').all()){
    assert(await img.evaluate(async im=>{await im.decode();return im.naturalWidth>0&&im.naturalHeight>0}),'Missing scene art');
   }
   backgrounds.add(await page.locator('#writingBackdrop').getAttribute('src'));
   assert.equal(await page.locator('#writingArt svg,#writingArt canvas').count(),0,'Programmatically drawn worksheet leaked into scene');
   assert.equal(await page.locator('#writingBackdrop').getAttribute('src'),'images/dino-school/writing-hq/v4/room-'+String(i+1).padStart(2,'0')+'.webp');
   assert.equal(await page.locator('#writingStage').getAttribute('data-mood'),'angry');
   const stageRect=await page.locator('#writingStage').boundingBox();assert(stageRect&&Math.abs(stageRect.width-viewport.width)<2&&Math.abs(stageRect.height-viewport.height)<2,'Stage must fill viewport');
   assert(await page.locator('#writingBackdrop').evaluate(im=>{const r=im.getBoundingClientRect();return Math.abs(r.width/r.height-im.naturalWidth/im.naturalHeight)<.02&&r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1}),'Illustration cropped or distorted');
   assert.equal(await page.locator('#writingArt,#writingFriends').count(),0,'Duplicate illustrated characters');
   assert(await page.locator('#writingBackdrop').evaluate(im=>im.naturalWidth===1672&&im.naturalHeight===941),'Backdrop resolution changed');
   assert(await page.locator('#writingPrompt').textContent(),'Blank paper instruction');
   const b=page.locator(i===3?'#writingSkip':'#writingDone');assert(await b.isVisible());
   const rect=await b.boundingBox();assert(rect&&rect.height>=36,'Touch target too small');await b.click();
  }
  assert.equal(backgrounds.size,10);
  assert.deepEqual(await page.evaluate(()=>TivvigDinoWriting.state()),{sheet:9,finished:true,completed:[0,1,2,4,5,6,7,8,9],skipped:[3]});
  assert(await page.locator('#writingFinal').isVisible());
  assert.equal(await page.evaluate(()=>localStorage.getItem('tivvig_reward_dino_writing_v1')),'unlocked');
  await page.locator('#writingRestart').click();assert.equal(await page.evaluate(()=>TivvigDinoWriting.state().sheet),0);
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Horizontal overflow');
  console.log('PASS writing',name,viewport.width,viewport.height);
 }finally{await context.close()}
}
async function replay(browser){
 const ctx=await browser.newContext({viewport:{width:1200,height:800},reducedMotion:'reduce'});const page=await ctx.newPage();
 try{
  await page.goto(ROOT+'dino-school-writing.html');
  await page.evaluate(()=>{document.body.replaceChildren();for(const role of ['teacher','student']){const f=document.createElement('iframe');f.src='dino-school-writing.html?coop=1&role='+role;f.id=role;document.body.append(f)}});
  await page.waitForFunction(()=>['teacher','student'].every(r=>document.getElementById(r)?.contentWindow?.__tivvigWorldBridgeStarted));
  const frames=page.frames().filter(f=>f.url().includes('coop=1'));assert.equal(frames.length,2);
  for(let i=0;i<10;i++){const selector=i===5?'#writingSkip':'#writingDone';await page.evaluate(selector=>['teacher','student'].forEach(r=>document.getElementById(r).contentWindow.postMessage({from:'tivvig-parent',type:'click',value:{selector}},location.origin)),selector);for(const f of frames)await f.waitForFunction(i=>{const s=TivvigDinoWriting.state();return i===9?s.finished:s.sheet===i+1},i)}
  assert.deepEqual(await frames[0].evaluate(()=>TivvigDinoWriting.state()),await frames[1].evaluate(()=>TivvigDinoWriting.state()));
 }finally{await ctx.close()}
}
try{await ready();for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){const b=await engine.launch({headless:true});try{for(const viewport of [{width:1280,height:800},{width:1024,height:768},{width:810,height:1080},{width:390,height:844}])await run(b,name,viewport);await replay(b)}finally{await b.close()}}}finally{server.kill()}
console.log('WRITING CLASS PASS');
