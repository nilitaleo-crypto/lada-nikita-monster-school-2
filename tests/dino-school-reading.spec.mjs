/* Ten genuinely different cave-school reading scenes: browser regression test.
   Runs Chromium/WebKit and catches image quality, sync-friendly click targets,
   room progression, Firebase reward and portrait tablet layout regressions. */
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium,webkit} from 'playwright';
import fs from 'node:fs';
const PORT=19477,ROOT='http://127.0.0.1:'+PORT+'/';
const server=spawn('python3',['-m','http.server',String(PORT),'--bind','127.0.0.1'],{stdio:'ignore'});
async function ready(){for(let i=0;i<100;i++){try{if((await fetch(ROOT)).ok)return;}catch{}await new Promise(r=>setTimeout(r,100));}throw Error('Test server did not start')}
const registry=fs.readFileSync('game-registry.js','utf8');
const rules=JSON.parse(fs.readFileSync('firebase.database.rules.json','utf8')).rules;
assert(registry.includes('"path":"dino-school-reading.html"'),'Reading room absent from world registry');
assert(registry.includes('"key":"tivvig_reward_dino_reading_v1"'),'Reading reward absent from registry');
assert(rules.rooms['$roomId'].page.path['.validate'].includes('dino-school-reading.html'),'Firebase room page validation rejects reading room');
const awardSvg=fs.readFileSync('images/dino-school/cave-reading-award.svg','utf8');
assert.match(awardSvg,/<svg[^>]*viewBox="0 0 1200 800"/,'Award must retain its full vector canvas');
const outcomes=[];
async function test(browser,name,viewport){
 const touch=viewport.width<1100;
 const ctx=await browser.newContext({viewport,hasTouch:touch,isMobile:viewport.width<650,reducedMotion:'reduce'});
 const page=await ctx.newPage();const errors=[],missing=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.url().startsWith(ROOT)&&r.status()>=400)missing.push(r.status()+': '+r.url())});
 try{
  const response=await page.goto(ROOT+'dino-school-reading.html',{waitUntil:'load'});
  assert.equal(response.status(),200);
  await page.waitForFunction(()=>!!window.TivvigDinoReading&&!!window.TivvigCaveArt);
  assert.equal(await page.evaluate(()=>TivvigDinoReading.sceneCount),10,'Less than ten games');
  const teacher=await page.locator('#puhlisFace').evaluate(async i=>{await i.decode();return {ok:i.complete&&i.naturalWidth>=500&&i.naturalHeight>=600,src:i.getAttribute('src')}});
  assert(teacher.ok,'Full prehistoric Puhlis model not loaded');
  assert.equal(teacher.src,'images/dino-school/reading-hq/puhlis.webp','Prehistoric character art not connected');
  assert.equal(await page.locator('#puhlis .outfit').count(),0,'Old separate SVG cloak still visible');
  assert.equal(await page.locator('#caveLada img[src="images/lada-cutout.webp"]').count(),1,'Original real Lada model missing');
  const srcs=[];
  for(let i=0;i<10;i++){
   const state=await page.evaluate(()=>TivvigDinoReading.state());
   assert.equal(state.scene,i,'Auto-advance did not enter expected scene');
   assert.equal(await page.locator('#caveStage').getAttribute('data-scene'),String(i));
   const svg=await page.locator('#caveBackdrop').evaluate(async img=>{
    await img.decode();return {src:img.src,ok:img.complete&&img.naturalWidth>=1400&&img.naturalHeight>=900};
   });
   assert(svg.ok,'Scene '+i+' background is broken or low-resolution');
   assert(svg.src.endsWith('/images/dino-school/reading-hq/room-'+String(i+1).padStart(2,'0')+'.webp'),'Scene '+i+' still using old SVG environment');
   srcs.push(svg.src);
   const expectedFresco={0:'giant',2:'fox',4:'glasses',6:'crystal',9:'water'}[i];
   const visibleFrescos=page.locator('.cave-friends .fresco:visible');
   assert.equal(await visibleFrescos.count(),expectedFresco?1:0,'Decorative fresco count');
   if(expectedFresco){
    assert.equal(await visibleFrescos.evaluate(async (im,name)=>{await im.decode();return im.naturalWidth>0&&im.naturalHeight>0&&getComputedStyle(im).pointerEvents==='none'&&im.classList.contains('fresco-'+name)},expectedFresco),true,'Fresco missing or intercepts interaction');
   }
   for(const icon of await page.locator('#caveZones .paint-art').all()){
    assert(await icon.evaluate(async img=>{await img.decode();return img.naturalWidth>0&&img.naturalHeight>0}),'Missing illustrated object');
   }
   assert.equal(await page.locator('#caveFinal').isHidden(),true,'Final visible before completion');
   assert.equal(await page.locator('#caveRounds i').count(),3,'Missing room progress markers');
   if(i===0){
    await page.locator('#readingChoice2').click(); // wrong: word КОТ has one syllable
    assert.equal(await page.locator('#puhlis').getAttribute('data-mood'),'wrong','Puhlis does not react');
    assert.equal(await page.locator('#puhlisFace').getAttribute('src'),'images/dino-school/reading-hq/puhlis.webp','Mood replaced the prehistoric model');
    assert.equal(await page.evaluate(()=>TivvigDinoReading.state().round),0);
   }
   let n=0;
   while(await page.evaluate(i=>{const s=TivvigDinoReading.state();return s.scene===i&&!s.finished},i)){
    if(n++>12)throw Error('Scene '+i+' never completes');
    const task=await page.evaluate(()=>TivvigDinoReading.task());
    if(i===1){
     const points=await page.locator('.anchored-rock').evaluateAll(bs=>bs.map(b=>[b.style.left,b.style.top]));
     assert.deepEqual(points,[['43%','53%'],['64%','54%'],['85%','54%']],'Pictures drifted from painted stones');
     const geometry=await page.locator('.anchored-rock').evaluateAll(bs=>bs.map(b=>{
      const r=b.getBoundingClientRect(),img=b.querySelector('img').getBoundingClientRect(),stage=document.getElementById('caveStage').getBoundingClientRect();
      return {x:(r.x+r.width/2-stage.x)/stage.width,y:(r.y+r.height/2-stage.y)/stage.height,dx:Math.abs(r.x+r.width/2-img.x-img.width/2),dy:Math.abs(r.y+r.height/2-img.y-img.height/2),contained:img.left>=r.left&&img.right<=r.right&&img.top>=r.top&&img.bottom<=r.bottom};
     }));
     geometry.forEach((g,j)=>{assert(Math.abs(g.x-[.43,.64,.85][j])<.002&&Math.abs(g.y-[.53,.54,.54][j])<.002,'Button center outside stone anchor');assert(g.dx<1&&g.dy<1&&g.contained,'Image is not centered inside button')});
    }
    if(i===4){
     const letters=await page.locator('.engraved-letter').evaluateAll(bs=>bs.map(b=>({x:b.style.left,y:b.style.top,bg:getComputedStyle(b).backgroundImage})));
     assert.deepEqual(letters,[{x:'44%',y:'68%',bg:'none'},{x:'63%',y:'68%',bg:'none'},{x:'82%',y:'68%',bg:'none'}],'Extra rock sprites or wrong stone positions');
    }
    if(i===6||i===9){
     const emblems=await page.locator('.cave-emblem').evaluateAll(bs=>bs.map(b=>{
      const r=b.getBoundingClientRect(),im=b.querySelector('img').getBoundingClientRect(),style=getComputedStyle(b);
      return {bg:style.backgroundImage,round:style.borderRadius,centered:Math.abs(r.x+r.width/2-im.x-im.width/2)<1&&Math.abs(r.y+r.height/2-im.y-im.height/2)<1};
     }));
     assert.equal(emblems.length,i===6?4:3,'Missing contrast emblems');
     assert(emblems.every(b=>b.bg.includes('gradient')&&b.round==='50%'&&b.centered),'Emblems blend into background or drift');
    }
    if(i===7){
     assert.deepEqual(task.a,['НОРА','ГОРА','ЛАПА'],'Gate words must match permanent background');
     assert.equal(task.ok,{mountain:1,burrow:0,paw:2}[task.icon]);
     assert.equal(await page.locator('.gate-clue').count(),1,'Missing single gate clue');
     assert.deepEqual(await page.locator('.gate-name').allTextContents(),['НО-РА','ГО-РА','ЛА-ПА']);
     const gates=await page.locator('.gate-choice').evaluateAll(bs=>bs.map(b=>[b.style.left,b.style.top,b.style.height]));
     assert.deepEqual(gates,[['42%','64%','44%'],['62%','64%','44%'],['84%','64%','44%']]);
    }
    let seq=[];
    if([3,8].includes(i))seq=task.order;
    else if(i===6)seq=task.pair;
    else if(i===0)seq=[task.ok-1];
    else seq=[task.ok];
    for(const index of seq){
     const b=page.locator('#readingChoice'+index);const rect=await b.boundingBox();
     assert(rect&&rect.width>=36&&rect.height>=36,'Tiny touch target '+i+' '+viewport.width);
     await b.click();
    }
   }
   const completed=await page.evaluate(()=>TivvigDinoReading.state());
   assert.equal(await page.locator('#caveNext').isHidden(),true,'Manual next screen still appears');
   if(i<9){
    assert.equal(completed.scene,i+1,'Last answer did not automatically advance');
    assert.equal(completed.round,0,'Next room did not reset');
    assert.equal(await page.locator('#caveRounds .lit').count(),0,'Old progress leaked into new room');
    assert(await page.locator('#caveZones button').count()>0,'Next room is blank');
    assert(await page.locator('#scenePrompt').textContent(),'Next room has no instruction');
   }else assert(completed.finished,'Last answer did not automatically award completion');
  }
  assert.equal(new Set(srcs).size,10,'Scenes reuse the same background, contradicting art brief');
  assert.equal(await page.evaluate(()=>TivvigDinoReading.state().finished),true,'Ten scenes did not finish');
  assert.equal(await page.locator('#caveFinal').isVisible(),true,'Finished mural missing');
  assert.equal(await page.evaluate(()=>localStorage.getItem('tivvig_reward_dino_reading_v1')),'unlocked','Reward not saved');
  const award=await page.locator('#caveFinal img').evaluate(async i=>{
    await i.decode();const r=i.getBoundingClientRect();
    return {complete:i.complete,naturalWidth:i.naturalWidth,naturalHeight:i.naturalHeight,width:r.width,height:r.height,src:i.getAttribute('src')};
  });
  assert(award.complete&&award.naturalWidth>0&&award.naturalHeight>0&&award.width>=70&&award.height>=45&&award.src==='images/dino-school/cave-reading-award.svg','Final fresco not decoded or visible '+name+' '+viewport.width+' '+JSON.stringify(award));
  assert.deepEqual(errors,[],'Uncaught browser exceptions');
  assert.deepEqual(missing,[],'Broken asset URLs');
  await page.locator('#caveRestart').click();
  assert.equal(await page.evaluate(()=>TivvigDinoReading.state().scene),0,'Restart does not reset');
  await page.locator('#caveSkip').click();
  assert.equal(await page.locator('#caveNext').isHidden(),true,'Skip unexpectedly requires another click');
  assert.equal(await page.locator('#caveRounds .lit').count(),0,'Skip incorrectly counted as three correct answers');
  assert.equal(await page.evaluate(()=>TivvigDinoReading.state().scene),1);
  assert(await page.locator('#caveZones button').count()>0,'Skip left an empty room');
  const actualWidth=await page.evaluate(()=>document.documentElement.scrollWidth);
  assert(actualWidth<=viewport.width+2,'Horizontal overflow on device');
  outcomes.push(name+' '+viewport.width+'x'+viewport.height);
  console.log('PASS reading',outcomes.at(-1),'30 tasks, auto transitions, award, restart, skip');
 }finally{await ctx.close()}
}
async function replayCheck(browser){
 const ctx=await browser.newContext({viewport:{width:1280,height:860},reducedMotion:'reduce'});
 const page=await ctx.newPage();
 try{
  await page.goto(ROOT+'dino-school-reading.html');
  await page.evaluate(()=>{
   document.body.replaceChildren();
   ['teacher','student'].forEach(role=>{
    const frame=document.createElement('iframe');frame.id=role;frame.src='dino-school-reading.html?coop=1&role='+role;frame.style.cssText='width:640px;height:430px';document.body.append(frame);
   });
  });
  for(const role of ['teacher','student']){
   const frame=page.frames().find(f=>f.url().includes('role='+role))||await (async()=>{await page.waitForFunction(r=>document.getElementById(r)?.contentWindow?.__tivvigWorldBridgeStarted,role);return page.frames().find(f=>f.url().includes('role='+role))})();
   assert(frame,'Room iframe missing');
   await frame.waitForFunction(()=>!!window.__tivvigWorldBridgeStarted);
  }
  const frames=()=>page.frames().filter(f=>f.url().includes('coop=1'));
  async function replay(selector){
   await page.evaluate(selector=>['teacher','student'].forEach(role=>document.getElementById(role).contentWindow.postMessage({from:'tivvig-parent',type:'click',value:{selector}},location.origin)),selector);
  }
  await replay('#readingChoice0');
  for(const f of frames())await f.waitForFunction(()=>TivvigDinoReading.state().round===1);
  await replay('#readingChoice1');
  for(const f of frames())await f.waitForFunction(()=>TivvigDinoReading.state().round===2);
  await replay('#readingChoice2');
  for(const f of frames())await f.waitForFunction(()=>TivvigDinoReading.state().scene===1&&TivvigDinoReading.state().round===0);
  // A legacy replayed Next must not advance the already-open second room.
  await replay('#caveNext');
  await replay('#readingChoice0');
  for(const f of frames())await f.waitForFunction(()=>TivvigDinoReading.state().scene===1&&TivvigDinoReading.state().round===1);
  const state=()=>frames()[0].evaluate(()=>TivvigDinoReading.state());
  const equalStates=async()=>assert.deepEqual(await frames()[0].evaluate(()=>TivvigDinoReading.state()),await frames()[1].evaluate(()=>TivvigDinoReading.state()),'Room replay diverged');
  await equalStates();
  // Continue all remaining rounds via the same replay protocol, including multi-tap answers.
  for(let steps=0;steps<30;steps++){
   const before=await state();if(before.finished)break;
   const task=await frames()[0].evaluate(()=>TivvigDinoReading.task());
   const i=before.scene,seq=i===0?[task.ok-1]:[3,8].includes(i)?task.order:i===6?task.pair:[task.ok];
   for(const index of seq)await replay('#readingChoice'+index);
   for(const f of frames())await f.waitForFunction(b=>{const s=TivvigDinoReading.state();return s.finished||s.scene!==b.scene||s.round!==b.round},before);
   await equalStates();
  }
  assert((await state()).finished,'Co-op did not finish all rooms');
  for(const f of frames())assert.equal(await f.locator('#caveFinal').isVisible(),true,'Co-op award not visible');
  await replay('#caveRestart');
  for(const f of frames())await f.waitForFunction(()=>TivvigDinoReading.state().scene===0&&!TivvigDinoReading.state().finished);
  await replay('#caveSkip');
  for(const f of frames())await f.waitForFunction(()=>TivvigDinoReading.state().scene===1);
  await equalStates();
  console.log('PASS reading co-op: full action replay, legacy Next, reward, restart, skip');
 }finally{await ctx.close()}
}
try{
 await ready();
 for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
  const browser=await engine.launch({headless:true});
  try{
   for(const viewport of [{width:1280,height:860},{width:810,height:1080},{width:1080,height:810},{width:390,height:844}])
     await test(browser,name,viewport);
   await replayCheck(browser);
  }finally{await browser.close()}
 }
}finally{server.kill()}
console.log('DINOSAUR READING PASS:',outcomes.join('; '),'10 unique rooms / all mini-rounds / real Puhlis / award / responsive');
