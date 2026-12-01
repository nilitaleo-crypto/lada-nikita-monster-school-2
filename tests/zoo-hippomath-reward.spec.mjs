/* Hippo Math zoo award: seven independent animal keys, one reward, wardrobe switching.
   Existing individual zoo tests cover actual animal gameplay; this checks progression.
*/
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium,webkit} from 'playwright';
import fs from 'node:fs';
const PORT=19257,ROOT='http://127.0.0.1:'+PORT+'/';
const animals=['ibis','camel','fennec','baboon','cobra','crocodile','hippo'];
const KEY='tivvig_outfit_hippomath_unlocked_v1';
const server=spawn('python3',['-m','http.server',String(PORT),'--bind','127.0.0.1'],{stdio:'ignore'});
async function ready(){for(let i=0;i<100;i++){try{if((await fetch(ROOT)).ok)return}catch{}await new Promise(r=>setTimeout(r,100))}throw Error('HTTP server failed')}
const rules=JSON.parse(fs.readFileSync('firebase.database.rules.json','utf8')).rules;
for(const expr of [
 rules.rooms['$roomId'].state.selected['.validate'],
 rules.teacherProfiles['$teacherId'].lada.selected['.validate']
])assert(expr.includes("'hippomath'"),'Cloud rules do not allow the new selected outfit');
assert(fs.readFileSync('coop.js','utf8').includes("'hippomath'"),'Co-op does not recognize hippo outfit');
let failures=0;
async function test(browser,engine,size){
 const ctx=await browser.newContext({viewport:size,hasTouch:size.width<1000,isMobile:size.width<600,reducedMotion:'reduce'});
 const page=await ctx.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.goto(ROOT+'egypt-zoo.html',{waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('#zooHippoPrize').count(),0,'Award before visiting animals');
  for(let i=0;i<animals.length;i++){
   const a=animals[i];
   await page.goto(ROOT+'egypt-zoo-'+a+'.html',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>Boolean(window.TivvigZooReward),{timeout:5000});
   await page.evaluate(name=>window.TivvigZooReward.markCompleted(name),a);
   const state=await page.evaluate(()=>({
    total:window.TivvigZooReward.finishedCount(),available:localStorage.getItem('tivvig_outfit_hippomath_unlocked_v1')
   }));
   assert.equal(state.total,i+1,'Completed zoo count wrong');
   assert.equal(state.available,i===6?'unlocked':null,'Costume unlocked at wrong stage');
  }
  await page.goto(ROOT+'egypt-zoo.html',{waitUntil:'load'});
  await page.locator('#zooHippoPrize').waitFor({timeout:7500});
  const image=await page.locator('.zoo-prize-outfit').evaluate(img=>({complete:img.complete,w:img.naturalWidth}));
  assert(image.complete&&image.w>=800,'Lightweight costume image failed');
  assert.equal(await page.locator('.zoo-prize-avatar img').count(),2,'Reward preview must show base Lada and transparent costume only');
  assert.equal(await page.locator('#zooRewardLink').count(),1);
  await page.locator('.zoo-prize-actions a').click();
  await page.waitForURL(/wardrobe.html/);
  await page.waitForFunction(()=>Boolean(window.TivvigWardrobe),{timeout:6000});
  assert.equal(await page.locator('#card-hippomath button').isEnabled(),true,'Unlock did not reach wardrobe');
  await page.locator('#card-hippomath button').click();
  assert.equal(await page.evaluate(()=>localStorage.getItem('tivvig_outfit_selected_v1')),'hippomath');
  const visible=await page.locator('#previewDoll [data-outfit-layer]').evaluate(img=>({
   hidden:img.hidden,src:img.getAttribute('src'),loaded:img.complete&&img.naturalWidth>0
  }));
  assert.equal(visible.hidden,false);
  assert(visible.loaded&&visible.src?.endsWith('lada-hippomath-fitted.webp'),'Wrong wardrobe sprite');
  // The base photo preserves Lada's real face without a detached hand overlay.
  assert.equal(await page.locator('#previewDoll img[src="images/lada-cutout.webp"]').count(),1,'Original Lada model missing');
  assert.equal(await page.locator('#previewDoll [data-outfit-hands]').count(),0,'Detached hands appear on top of the tunic');
  assert.equal(await page.locator('#card-hippomath .thumb img').count(),2,'Thumbnail has unexpected extra overlay');
  await page.goto(ROOT+'index.html',{waitUntil:'load'});
  await page.waitForFunction(()=>window.TivvigWardrobe?.selected()==='hippomath'&&document.querySelector('#homeLada')?.dataset.outfit==='hippomath',{timeout:8000});
  assert.equal(await page.locator('#homeLada [data-outfit-layer]').evaluate(img=>img.complete&&img.naturalWidth>800),true,'Map outfit did not render');

  await page.goto(ROOT+'collection.html',{waitUntil:'load'});
  await page.locator('#extra-hippomath-outfit-opened:not([hidden])').waitFor({timeout:8000});
  assert.equal(await page.locator('#extra-hippomath-outfit-opened a[href="wardrobe.html"]').count(),1,'Collection costume link missing');
  assert.equal(await page.locator('#extra-hippomath-outfit-opened .art-thumb img').count(),2,'Collection must layer original Lada and garment');
  await page.locator('#extra-hippomath-outfit-opened .art-thumb').click();
  await page.locator('#viewerHippo:not([hidden])').waitFor({timeout:5000});
  assert.equal(await page.locator('#viewerHippo img').count(),2,'Fullscreen gallery must preserve the base Lada model');
  assert.equal(await page.locator('#viewerImage').isHidden(),true,'Faceless costume displayed in gallery');
  await page.locator('#close').click();
  await page.goto(ROOT+'egypt-zoo.html',{waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('#zooHippoPrize').count(),0,'Reward appears again after acknowledgement');
  assert.equal(await page.locator('#zooRewardLink').count(),1);
  assert.deepEqual(errors,[],'Runtime errors');
  console.log('PASS zoo costume',engine,size.width+'x'+size.height,'seven marks, costume preview, collection, no popup loop');
 }finally{await ctx.close()}
}
try{
 await ready();
 for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
  const browser=await engine.launch({headless:true});
  try{for(const size of [{width:1200,height:800},{width:768,height:1024}]){
   try{await test(browser,name,size)}catch(e){failures++;console.error('FAIL zoo costume',name,size.width,e.stack)}
  }}finally{await browser.close()}
 }
}finally{server.kill()}
if(failures)process.exitCode=1;
