import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium,webkit} from 'playwright';

const PORT=19297,BASE='http://127.0.0.1:'+PORT+'/';
const server=spawn('python3',['-m','http.server',String(PORT),'--bind','127.0.0.1'],{stdio:'ignore'});
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function ready(){
 for(let i=0;i<100;i++){
  try{if((await fetch(BASE)).ok)return;}catch{}
  await pause(100);
 }
 throw Error('HTTP test server unavailable');
}
const results=[];
try{
 await ready();
 for(const [engine,kind] of [['chromium',chromium],['webkit',webkit]]){
  const browser=await kind.launch({headless:true});
  try{
   for(const p of [
    {name:'desktop',viewport:{width:1280,height:800}},
    {name:'tablet',viewport:{width:1024,height:768},hasTouch:true,isMobile:true},
    {name:'phone',viewport:{width:390,height:844},hasTouch:true,isMobile:true}
   ]){
    const ctx=await browser.newContext({...p,reducedMotion:'reduce'});
    const page=await ctx.newPage(),errors=[],bad=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(BASE))bad.push(r.url());});
    try{
     const home=await page.goto(BASE+'egypt-school.html',{waitUntil:'load'});
     assert.equal(home.status(),200);
     const portal=page.locator('#schoolNatalyaEntry');
     assert.equal(await portal.count(),1,'Fourth teacher entrance exists');
     assert.equal((await portal.getAttribute('href')),'egypt-natalya-prison.html');
     await portal.click();
     await page.waitForURL(/egypt-natalya-prison.html$/);
     const nat=await page.evaluate(()=>window.TivvigNatalyaDebug.state());
     assert.equal(nat.captive,true,'Natalia is not freed before the speech tasks');
     assert.ok(nat.asset.endsWith('egypt-natalya-prison-scene-hq.avif'));
     const img=await page.evaluate(()=>new Promise(resolve=>{
      const image=new Image();image.onload=()=>resolve({w:image.naturalWidth,h:image.naturalHeight});
      image.onerror=()=>resolve(null);
      image.src='images/egypt-natalya-prison-scene-hq.avif';
     }));
     assert.ok(img?.w>=1672&&img?.h>=941,'Full native-resolution illustration loaded (not previous downsampled preview)');
     await page.locator('#natalyaSpeak').click();
     assert.match(await page.locator('#natalyaMessage').innerText(),/Наталья грустит/);
     await page.locator('#natalyaLock').click();
     assert.match(await page.locator('#natalyaMessage').innerText(),/замок|ключ/i);
     await page.locator('#natalyaApop').click();
     assert.match(await page.locator('#natalyaMessage').innerText(),/Апоп/);
     await page.locator('#natalyaBack').click();
     await page.waitForURL(/egypt-school.html$/);
     assert.equal(await page.locator('#schoolGoMath').count(),1);
     assert.equal(await page.locator('#schoolGoReading').count(),1);
     assert.deepEqual(errors,[]);
     assert.deepEqual(bad,[]);
     results.push(engine+' '+p.name);
    }finally{await ctx.close();}
   }
   const ctx=await browser.newContext({viewport:{width:1100,height:780}});
   const parent=await ctx.newPage();
   await parent.goto(BASE+'index.html');
   await parent.evaluate(()=>{
    window.prisonMessages=[];
    window.addEventListener('message',e=>{if(e.data?.from==='tivvig-world')window.prisonMessages.push(e.data)});
    const frame=document.createElement('iframe');
    frame.id='prisonCoopFrame';frame.src='egypt-natalya-prison.html?coop=1&role=student&seed=natalya-check';
    frame.style.cssText='position:fixed;z-index:2147483000;top:10px;left:10px;width:960px;height:580px;border:0';
    document.body.append(frame);
   });
   const f=parent.frameLocator('#prisonCoopFrame');
   await f.locator('#natalyaLock').waitFor();
   await parent.waitForFunction(()=>window.prisonMessages.some(m=>m.type==='ready'));
   await f.locator('#natalyaLock').click();
   await parent.waitForFunction(()=>window.prisonMessages.some(m=>m.type==='click'&&m.value?.selector==='#natalyaLock'));
   assert.equal(await parent.locator('#prisonCoopFrame').evaluate(f=>f.contentWindow.TivvigNatalyaDebug.state().inspections),0,'No local desynchronization');
   await parent.evaluate(()=>document.querySelector('#prisonCoopFrame').contentWindow.postMessage(
    {from:'tivvig-parent',type:'click',value:{selector:'#natalyaLock'}},location.origin));
   await parent.waitForFunction(()=>document.querySelector('#prisonCoopFrame').contentWindow.TivvigNatalyaDebug.state().inspections===1);
   await ctx.close();
   results.push(engine+' co-op');
  }finally{await browser.close();}
 }
}finally{server.kill()}
results.forEach(item=>console.log('PASS',item));
console.log('Natalia prison scene:',results.length,'passed tests (rendering, navigation, native input, co-op)');
