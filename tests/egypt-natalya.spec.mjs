import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium,webkit} from 'playwright';

const PORT=19297,BASE='http://127.0.0.1:'+PORT+'/';
const server=spawn('python3',['-m','http.server',String(PORT),'--bind','127.0.0.1'],{stdio:'ignore'});
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function ready(){
 for(let i=0;i<110;i++){try{if((await fetch(BASE)).ok)return;}catch{}await sleep(100);}
 throw Error('HTTP test server unavailable');
}
const STEPS=[6,10,4,16,3,2],results=[];
async function play(page){
 const state=()=>page.evaluate(()=>window.TivvigNatalyaDebug.state());
 let s=await state();
 assert.equal(s.scene,'prison','Prison remains closed before the tasks');
 assert.equal(s.captive,true);
 await page.locator('#natalyaSpeak').click();
 assert.match(await page.locator('#natalyaMessage').innerText(),/Наталья/);
 await page.locator('#natalyaLock').click();
 assert.match(await page.locator('#natalyaMessage').innerText(),/шесть печатей/);
 await page.locator('#natalyaApop').click();
 assert.match(await page.locator('#natalyaMessage').innerText(),/Апоп/);
 await page.locator('#natalyaStart').click();
 assert.equal((await state()).scene,'trial');
 assert.equal(await page.locator('#natSeals .nat-seal').count(),6);
 await page.locator('#natPause').click();
 assert.equal((await state()).scene,'prison','Adult may take a break after two or three daily exercises');
 await page.reload({waitUntil:'load'});
 assert.equal((await state()).scene,'prison','Paused progress persists across sessions');
 await page.locator('#natalyaStart').click();
 assert.equal((await state()).scene,'trial','Resuming returns to the same exercise');
 for(let lvl=0;lvl<STEPS.length;lvl++){
  for(let k=0;k<STEPS[lvl];k++){
   const st=await state();
   assert.equal(st.level,lvl,'Sequential level order');
   assert.equal(st.step,k,'Sequential task order');
   const canvas=page.locator('#natCinematicCanvas');
   const bg=await canvas.evaluate(el=>getComputedStyle(el).backgroundImage);
   assert.ok(bg!=='none'&&(bg.includes('data:image/webp;base64,')||bg.includes('.webp')),
     'Original cinematic scene is missing for level '+lvl+' step '+k);
   assert.ok((await page.locator('#natGuide').innerText()).length>=12,'Therapist instructions must remain visible');
   assert.equal(await page.locator('#natArt svg').count(),0,'Old primitive SVG art is fully removed');
   assert.ok((await page.locator('#natCommand').innerText()).length>4,'Brief on-scene task for child');
   const target=lvl===0?'#natMirrorAnimal'+k:lvl===1?'#natTreasure'+k:
    lvl===2?'#natSnowSquirrel':lvl===3?'#natFrescoScene':
    lvl===4?'#natHandPractice'+k:k===0?'#natMovement0':'#natPharaohPose1';
   assert.equal(await page.locator(target).count(),1,'Each scene contains the expected native button');
   if(lvl===3&&[11,14].includes(k))
    assert.ok(bg.includes('data:image/webp;base64,'),'Cinema and swing use original AI scenes, not pasted props');
   if(lvl===4&&k===1)
    assert.ok(bg.includes('data:image/webp;base64,'),'Three exact finger positions must use their approved illustration');
   if(lvl===5)
    assert.ok(bg.includes('data:image/webp;base64,'),'Motor fresco and circle have original full-size images');
   await page.locator(target).click();
   const visual=await page.evaluate(()=>window.TivvigNatalyaVisuals.debug());
   if(lvl!==2)assert.equal(visual.correct,true,'Native hotspot should react to the selected action');
   assert.equal((await state()).step,k,'Scene hotspot cannot skip the therapist exercise');
   await page.locator('#natDone').click();
  }
 }
 await page.waitForFunction(()=>window.TivvigNatalyaDebug.state().scene==='freed',{timeout:6000});
 assert.equal(await page.locator('#natFreed').isVisible(),true,'Natalia is free after 41 exercise steps');
 const reward=await page.evaluate(()=>localStorage.getItem('tivvig_reward_natalya_freed_v1'));
 assert.equal(reward,'unlocked','School reward persists');
 const imgOk=await page.locator('#natFreed .nat-freed-lada').evaluate(img=>img.complete&&img.naturalWidth>0);
 assert.equal(imgOk,true,'Finale must contain Lada\'s authentic lightweight base avatar');
 assert.match(await page.locator('#natFreed .nat-freed-lada').getAttribute('src'),/lada-cutout\.webp$/);
 assert.equal(await page.locator('#natFreed .nat-freed-portrait').evaluate(img=>img.complete&&img.naturalWidth>0),true,
  'Rescued Natalia uses her original character portrait');
 await page.locator('#natReturnSchool').click();
 await page.waitForURL(/egypt-school.html$/);
 assert.ok(await page.locator('#schoolNatalyaEntry.is-free').count()===1,'Freed model appears in the school hall');
 assert.match(await page.locator('#schoolNatalyaEntry').innerText(),/Свободна/);
}
async function coopSmoke(browser){
 const ctx=await browser.newContext({viewport:{width:1200,height:760}});
 const parent=await ctx.newPage();
 await parent.goto(BASE+'index.html');
 await parent.evaluate(()=>{
  window.messages=[];
  window.addEventListener('message',e=>{
   if(e.data?.from==='tivvig-world')window.messages.push(e.data);
  });
  const f=document.createElement('iframe');f.id='prisonCoopFrame';
  f.src='egypt-natalya-prison.html?coop=1&role=student&seed=natalya-rescue';
  f.style.cssText='position:fixed;z-index:2147483000;top:10px;left:10px;width:1060px;height:620px;border:0;background:white';
  document.body.append(f);
 });
 const child=parent.frameLocator('#prisonCoopFrame');
 await child.locator('#natalyaStart').waitFor();
 await parent.waitForFunction(()=>window.messages.some(m=>m.type==='ready'));
 await child.locator('#natalyaStart').click();
 await parent.waitForFunction(()=>window.messages.some(m=>m.type==='click'&&m.value?.selector==='#natalyaStart'));
 assert.equal(await parent.locator('#prisonCoopFrame').evaluate(f=>f.contentWindow.TivvigNatalyaDebug.state().scene),'prison','Co-op clicks wait for room relay');
 const relay=sel=>parent.evaluate(selector=>{
  document.getElementById('prisonCoopFrame').contentWindow.postMessage({
   from:'tivvig-parent',type:'click',value:{selector}
  },location.origin);
 },sel);
 await relay('#natalyaStart');
 await parent.waitForFunction(()=>document.getElementById('prisonCoopFrame').contentWindow.TivvigNatalyaDebug.state().scene==='trial');
 await child.locator('#natMirrorAnimal0').click();
 await parent.waitForFunction(()=>window.messages.some(m=>m.type==='click'&&m.value?.selector==='#natMirrorAnimal0'));
 assert.equal(await parent.locator('#prisonCoopFrame').evaluate(f=>f.contentWindow.TivvigNatalyaVisuals.debug().correct),false,
  'Scene buttons wait for room-authoritative replay');
 await relay('#natMirrorAnimal0');
 await parent.waitForFunction(()=>document.getElementById('prisonCoopFrame').contentWindow.TivvigNatalyaVisuals.debug().correct===true);
 await child.locator('#natDone').click();
 await parent.waitForFunction(()=>window.messages.some(m=>m.type==='click'&&m.value?.selector==='#natDone'));
 assert.equal(await parent.locator('#prisonCoopFrame').evaluate(f=>f.contentWindow.TivvigNatalyaDebug.state().step),0,'Adult advancement waits for authorized relay');
 await relay('#natDone');
 await parent.waitForFunction(()=>document.getElementById('prisonCoopFrame').contentWindow.TivvigNatalyaDebug.state().step===1);
 await ctx.close();
}
try{
 await ready();
 for(const [engine,name] of [[chromium,'Chromium'],[webkit,'WebKit']]){
  const browser=await engine.launch({headless:true});
  try{
   for(const profile of [
    {name:'desktop',viewport:{width:1280,height:800}},
    {name:'tablet',viewport:{width:1024,height:768},hasTouch:true,isMobile:true},
    {name:'phone',viewport:{width:390,height:844},hasTouch:true,isMobile:true}]){
    const ctx=await browser.newContext({...profile,reducedMotion:'reduce'});
    const page=await ctx.newPage(),exceptions=[],missing=[];
    page.on('pageerror',e=>exceptions.push(e.message));
    page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(BASE))missing.push(r.url());});
    await page.goto(BASE+'egypt-school.html',{waitUntil:'load'});
    assert.equal(await page.locator('#schoolNatalyaEntry').count(),1);
    await page.locator('#schoolNatalyaEntry').click();
    await page.waitForURL(/egypt-natalya-prison.html$/);
    const img=await page.evaluate(()=>new Promise(done=>{
     const i=new Image();i.onload=()=>done([i.naturalWidth,i.naturalHeight]);
     i.onerror=()=>done([0,0]);i.src='images/egypt-natalya-prison-scene-hq.avif';
    }));
    assert.ok(img[0]>=1672&&img[1]>=941);
    await play(page);
    assert.deepEqual(exceptions,[]);
    assert.deepEqual(missing,[]);
    results.push(name+' '+profile.name+': 41 actions + reward');
    await ctx.close();
   }
   await coopSmoke(browser);results.push(name+' Firebase co-op');
  }finally{await browser.close();}
 }
}finally{server.kill();}
for(const line of results)console.log('PASS',line);
console.log('Natalia Egyptian quest:',results.length,'browser / sync scenarios');
