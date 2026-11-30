import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium,webkit} from 'playwright';

const PORT=19281, BASE='http://127.0.0.1:'+PORT+'/';
const server=spawn('python3',['-m','http.server',String(PORT),'--bind','127.0.0.1'],{stdio:'ignore'});
const animals=['ibis','camel','fennec','baboon','cobra','hippo','crocodile'];
const profiles=[
  {name:'desktop',viewport:{width:1280,height:800}},
  {name:'tablet',viewport:{width:1024,height:768},hasTouch:true,isMobile:true},
  {name:'phone',viewport:{width:390,height:844},hasTouch:true,isMobile:true}
];
const failures=[];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function ready(){
 for(let i=0;i<100;i++){try{if((await fetch(BASE)).ok)return;}catch{}await sleep(100);}
 throw Error('HTTP server unavailable');
}
async function walkthrough(browser,engine,profile,animal){
 const ctx=await browser.newContext({...profile,reducedMotion:'reduce'});
 const page=await ctx.newPage(),errors=[],missing=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(BASE))missing.push(r.url());});
 try{
  const response=await page.goto(BASE+'egypt-zoo-'+animal+'.html',{waitUntil:'load'});
  assert.equal(response.status(),200);
  await page.waitForFunction(()=>!!window.TivvigZooDebug,{timeout:8000});
  assert.equal(await page.locator('.zoo-stage').count(),1,'Painted scene exists');
  assert.equal(await page.evaluate(()=>new Promise(resolve=>{
   const im=new Image();im.onload=()=>resolve(im.naturalWidth>=1000);im.onerror=()=>resolve(false);
   im.src=document.querySelector('.zoo-stage').style.backgroundImage.slice(5,-2);
  })),true,'High resolution scene loaded');
  if(animal==='fennec'){
   assert.equal(await page.locator('#zooHear').count(),1,'Play sound control exists');
   assert.equal(await page.locator('#zooAudioEnable[data-tivvig-local-audio]').count(),1,'Local sound unlock exists');
   await page.locator('#zooAudioEnable').click();
   assert.equal(await page.evaluate(()=>window.TivvigZooDebug.state().unlocked),true);
   await page.locator('#zooHear').click();
  }
  if(animal==='crocodile'){
   assert.equal(await page.locator('.zoo-spot--ripple').count(),0,'Old blinking ripple removed');
   assert.equal(await page.locator('.zoo-croc-portrait-img').count(),1,'Crocodile picture visible');
   assert.equal(await page.locator('#zoo-croc-eyes').count(),1);
   assert.equal(await page.locator('#zoo-croc-nose').count(),1);
  }
  assert.ok(await page.locator('.zoo-visitor svg').count()>=1,'Illustrated wildlife visitors are present');
  if(animal==='hippo'){
   assert.equal(await page.locator('.hippo-baby').count(),4,'Four animated baby hippos');
   assert.equal(await page.locator('#hippoBaby2').count(),1,'Distinctive youngest calf is present');
   assert.equal(await page.locator('#hippoMoveRight').count(),0,'Old route game removed');
  }
  if(animal==='fennec'){
   await page.locator('#zoo-fennec-1').click();
   assert.equal(await page.evaluate(()=>window.TivvigZooDebug.state().round),0,'Wrong choice retryable');
  }
  if(animal==='hippo'){
    await page.locator('#hippoBaby0').click();
    assert.equal(await page.evaluate(()=>window.TivvigZooDebug.state().phase),'find','Wrong calf does not advance');
    await page.locator('#hippoBaby2').click();
    await page.waitForFunction(()=>window.TivvigZooDebug.state().phase==='hide',{timeout:5000});
    const answers=[1,2,0,2];
    for(let r=0;r<4;r++){
      await page.locator('#hippoPlace'+((answers[r]+1)%3)).click();
      assert.equal(await page.evaluate(()=>window.TivvigZooDebug.state().round),r);
      await page.locator('#hippoPlace'+answers[r]).click();
      await page.waitForFunction(i=>{
        const state=window.TivvigZooDebug.state();
        return state.round>i||state.phase==='bubbles';
      },r,{timeout:5000});
    }
    assert.equal(await page.evaluate(()=>window.TivvigZooDebug.state().phase),'bubbles');
    await page.locator('#hippoBubble0').click();
    assert.equal(await page.evaluate(()=>window.TivvigZooDebug.state().completedBubbles),0,
      'Quick tap cannot complete a hold');
    for(let i=0;i<3;i++){
      const rect=await page.locator('#hippoBubble'+i).boundingBox();
      assert.ok(rect&&rect.width>=45,'Large touch bubble');
      await page.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2);
      await page.mouse.down();await sleep(1140);await page.mouse.up();
      await page.waitForFunction(j=>window.TivvigZooDebug.state().completedBubbles===j,i+1,{timeout:5000});
    }
    await page.waitForFunction(()=>window.TivvigZooDebug.state().phase==='reward',{timeout:6000});
    assert.equal(await page.evaluate(()=>window.TivvigZooDebug.photoCount),3);
    for(let i=0;i<3;i++){
      await page.waitForFunction(()=>{
        const img=document.getElementById('hippoRewardPhoto');
        return img&&img.complete&&img.naturalWidth>650;
      },{timeout:10000});
      const src=await page.locator('#hippoRewardPhoto').evaluate(img=>img.currentSrc);
      assert.ok(src.includes('zoo-reward-hippo'),'Gallery photo is a local real image');
      assert.equal(await page.locator('#hippoPhotoCredits a').count(),2);
      if(i<2)await page.locator('#hippoPhotoNext').click();
    }
  }else{
    const instructions=await page.evaluate(()=>window.TivvigZooDebug.rounds);
    for(let round=0;round<instructions.length;round++){
      const target=instructions[round];
      for(const choice of Array.isArray(target)?target:[target]){
        let selector;
        if(typeof choice==='string')selector='#zoo-croc-'+choice;
        else selector='#zoo-'+animal+'-'+choice;
        await page.locator(selector).click({timeout:5000});
      }
      await page.waitForFunction(n=>{
        const state=window.TivvigZooDebug.state();
        return state.round>n||state.finished;
      },round,{timeout:5000});
    }
  }
  assert.equal(await page.evaluate(()=>window.TivvigZooDebug.state().finished),true,'Full game finishes');
  await page.locator('#zooPhotoReward').waitFor({timeout:5000});
  if(animal!=='hippo'){
    await page.waitForFunction(()=>{
      const img=document.querySelector('.zoo-photo-image');
      return img&&img.complete&&img.naturalWidth>0;
    },{timeout:10000});
    const photo=await page.locator('.zoo-photo-image').evaluate(im=>({complete:im.complete,width:im.naturalWidth,height:im.naturalHeight,url:im.currentSrc}));
    assert.ok(photo.complete&&Math.max(photo.width,photo.height)>=850,'Real photo loads');
    assert.ok(photo.url.includes('zoo-reward-'+animal+'.webp'),'Local photo cached');
    assert.ok((await page.locator('.zoo-photo-credits a').count())>=2);
  }
  assert.equal(await page.locator('#controls').isVisible(),true,'Map and replay unlocked');
  await page.locator('#restart').click();
  assert.deepEqual(await page.evaluate(()=>{
   const {round,sub=0,finished,busy}=window.TivvigZooDebug.state();
   return {round,sub,finished,busy};
  }),{round:0,sub:0,finished:false,busy:false},'Restart resets steps');
  assert.deepEqual(errors,[],'No browser JS exceptions');
  assert.deepEqual(missing,[],'No missing site assets');
  console.log('PASS',engine,profile.name,animal, 'education + assets + touch + replay');
 }finally{await ctx.close();}
}
async function coopContract(browser){
 const ctx=await browser.newContext({viewport:{width:1100,height:780},reducedMotion:'reduce'});
 const parent=await ctx.newPage(),received=[];
 await parent.goto(BASE+'index.html');
 await parent.evaluate(()=>{
  window.zooMessages=[];
  window.addEventListener('message',e=>{
   if(e.data?.from==='tivvig-world')window.zooMessages.push(e.data);
  });
  const frame=document.createElement('iframe');
  frame.id='zooCoopFrame';frame.src='egypt-zoo-fennec.html?coop=1&role=student&seed=zoo-test';
  document.body.append(frame);
 });
 const child=parent.frameLocator('#zooCoopFrame');
 await parent.locator('#zooCoopFrame').evaluate(el=>{
    // Render inside the visible viewport rather than behind the full-screen map.
    el.style.cssText='position:fixed;z-index:2147483000;left:20px;top:20px;width:980px;height:600px;border:0;background:#fff';
 });
 await child.locator('#zooAudioEnable').waitFor();
 await parent.waitForFunction(()=>window.zooMessages?.some(x=>x.type==='ready'),{timeout:10000});
 await child.locator('#zooAudioEnable').click();
 assert.equal(await parent.evaluate(()=>window.zooMessages.filter(x=>x.type==='click'&&x.value?.selector==='#zooAudioEnable').length),0,'Local audio unlock is never mirrored');
 await child.locator('#zooHear').click();
 await parent.waitForFunction(()=>window.zooMessages.some(x=>x.type==='click'&&x.value?.selector==='#zooHear'),{timeout:5000});
 await child.locator('#zoo-fennec-0').click();
 await parent.waitForFunction(()=>window.zooMessages.some(x=>x.type==='click'&&x.value?.selector==='#zoo-fennec-0'),{timeout:5000});
 // Check that regular calf taps and completed holds use Firebase's room transport.
 await parent.evaluate(()=>{
   document.getElementById('zooCoopFrame').src='egypt-zoo-hippo.html?coop=1&role=student&seed=hippo-test';
 });
 const hippo=parent.frameLocator('#zooCoopFrame');
 await hippo.locator('#hippoBaby2').waitFor();
 await hippo.locator('#hippoBaby2').click();
 await parent.waitForFunction(()=>window.zooMessages.some(x=>x.type==='click'&&x.value?.selector==='#hippoBaby2'),{timeout:5000});
 async function relay(sel){
   await parent.evaluate(s=>document.getElementById('zooCoopFrame').contentWindow.postMessage(
     {from:'tivvig-parent',type:'click',value:{selector:s}},location.origin),sel);
 }
 await relay('#hippoBaby2');
 await parent.waitForFunction(()=>document.getElementById('zooCoopFrame').contentWindow.TivvigZooDebug.state().phase==='hide',{timeout:5000});
 for(let r=0;r<4;r++){
   await relay('#hippoPlace'+[1,2,0,2][r]);
   await parent.waitForFunction(i=>{
     const state=document.getElementById('zooCoopFrame').contentWindow.TivvigZooDebug.state();
     return state.round>i||state.phase==='bubbles';
   },r,{timeout:5000});
 }
 await hippo.locator('#hippoBubble0').waitFor();
 await hippo.locator('#hippoBubble0').click();
 assert.equal(await parent.evaluate(()=>window.zooMessages.filter(x=>x.type==='click'&&x.value?.selector==='#hippoBubble0').length),0,'Short tap not transmitted');
 const rect=await hippo.locator('#hippoBubble0').boundingBox();
 await parent.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2);
 await parent.mouse.down();await sleep(1140);await parent.mouse.up();
 await parent.waitForFunction(()=>window.zooMessages.some(x=>x.type==='click'&&x.value?.selector==='#hippoBubble0'),{timeout:5000});
 assert.equal(await parent.locator('#zooCoopFrame').evaluate(f=>f.contentWindow.TivvigZooDebug.state().completedBubbles),0,'Pending server replay is authoritative');
 await relay('#hippoBubble0');
 await parent.waitForFunction(()=>document.getElementById('zooCoopFrame').contentWindow.TivvigZooDebug.state().completedBubbles===1,{timeout:5000});
 console.log('PASS co-op sound separation and native mirrored hippo gameplay');
 await ctx.close();
}
try{
 await ready();
 for(const [engine,kind] of [['chromium',chromium],['webkit',webkit]]){
  const browser=await kind.launch({headless:true});
  try{
   for(const profile of profiles){
    for(const animal of animals){
     try{await walkthrough(browser,engine,profile,animal);}
     catch(e){failures.push(engine+' '+profile.name+' '+animal+' '+e.stack);console.error('FAIL',failures.at(-1));}
    }
   }
   try{await coopContract(browser);}catch(e){failures.push(engine+' coop '+e.stack);console.error('FAIL',failures.at(-1));}
  }finally{await browser.close();}
 }
}finally{server.kill();}
console.log('EGYPTIAN ZOO TESTS:',42,'viewports,',failures.length,'failures');
if(failures.length)process.exitCode=1;
