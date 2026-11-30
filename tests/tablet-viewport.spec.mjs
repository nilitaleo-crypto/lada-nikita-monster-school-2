/* Viewport-specific regression for the co-op shell and 16:9 story scenes.
   Uses real headless Chromium/WebKit rendering with tablet and phone viewports. */
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium,webkit} from 'playwright';
const PORT=19242,BASE='http://127.0.0.1:'+PORT+'/';
const server=spawn('python3',['-m','http.server',String(PORT),'--bind','127.0.0.1'],{stdio:'ignore'});
const profiles=[
 {name:'tablet landscape',w:1024,h:768,mobile:true},
 {name:'tablet portrait',w:768,h:1024,mobile:true},
 {name:'phone portrait',w:390,h:844,mobile:true},
 {name:'small phone portrait',w:320,h:568,mobile:true},
 {name:'phone landscape',w:844,h:390,mobile:true},
];
async function ready(){
 for(let i=0;i<80;i++){try{if((await fetch(BASE)).ok)return;}catch{}await new Promise(r=>setTimeout(r,100));}
 throw Error('Local viewport test server did not start');
}
function checkBox(rect,w,label){
 assert(rect.width>30&&rect.height>30,label+' is blank');
 assert(rect.left>=-2,label+' starts outside viewport');
 assert(rect.right<=w+2,label+' horizontally overflows viewport: '+rect.right+' > '+w);
}
async function run(engine,name,p){
 const ctx=await engine.newContext({viewport:{width:p.w,height:p.h},hasTouch:p.mobile,isMobile:p.mobile,reducedMotion:'reduce'});
 const page=await ctx.newPage();const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.goto(BASE+'coop.html',{waitUntil:'load'});
  await page.evaluate(()=>{
   document.getElementById('entry').hidden=true;
   document.getElementById('lesson').hidden=false;
   document.getElementById('teacherControls').hidden=false;
  });
  const shell=await page.evaluate(()=>{
   const rect=id=>{const r=document.getElementById(id).getBoundingClientRect();return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height}};
   return {width:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,
    frame:rect('mazeFrame'),wrap:rect('gameWrap'),button:rect('checkSync'),
    help:getComputedStyle(document.querySelector('.session-help')).display};
  });
  assert(shell.scrollWidth<=shell.width+2,'Co-op horizontal overflow');
  checkBox(shell.frame,p.w,'Co-op iframe');
  assert(shell.frame.height<=p.h*1.01,'Fixed-height iframe exceeds device viewport');
  assert(shell.button.height>=44,'Check synchronization has a small touch target');
  if(p.w<=700)assert.equal(shell.help,'none','Phone shows duplicate instructional text');
  // The separate story page uses the same viewport assumptions as the embedded iframe.
  await page.goto(BASE+'egypt-natalya-prison.html?replay=1',{waitUntil:'load'});
  const scene=await page.locator('#natalyaScene').boundingBox();
  assert(scene,'Natalia scene missing');
  checkBox({left:scene.x,right:scene.x+scene.width,width:scene.width,height:scene.height},p.w,'Natalia scene');
  assert(scene.y+scene.height<=p.h+3,'Natalia scene extends beyond phone/tablet viewport');
  await page.locator('#natalyaStart').click();
  const fit=await page.evaluate(()=>{
   const b=e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}};
   return {stage:b(document.getElementById('natalyaScene')),
    canvas:b(document.getElementById('natCinematicCanvas')),
    next:b(document.getElementById('natDone')),
    guide:b(document.getElementById('natGuide')),
    state:window.TivvigNatalyaDebug.state()};
  });
  assert.equal(fit.state.scene,'trial','Start button did not open Natalia exercise');
  assert(fit.canvas.left>=fit.stage.left-2&&fit.canvas.right<=fit.stage.right+2,'Artwork outside stage width');
  assert(fit.canvas.top>=fit.stage.top-2&&fit.canvas.bottom<=fit.stage.bottom+2,'Artwork outside stage height');
  assert(fit.next.top>=fit.stage.top-2&&fit.next.bottom<=fit.stage.bottom+2,'Next button off-stage');
  assert(fit.guide.top>=fit.stage.top-2&&fit.guide.bottom<=fit.stage.bottom+2,'Adult guidance off-stage');
  assert(fit.next.height>=40,'Next button too small to touch');
  await page.locator('#natDone').click();
  assert.equal(await page.evaluate(()=>window.TivvigNatalyaDebug.state().step),1,'Next exercise did not advance on device');
  assert.deepEqual(errors,[],'Uncaught errors in responsive pages');
  console.log('RESPONSIVE PASS',name,p.name,JSON.stringify({iframe:Math.round(shell.frame.height),stage:Math.round(fit.stage.height),width:p.w,height:p.h}));
 }finally{await ctx.close()}
}
let failures=0;
try{
 await ready();
 for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
  const browser=await engine.launch({headless:true});
  try{for(const profile of profiles){
   try{await run(browser,name,profile)}catch(e){failures++;console.error('RESPONSIVE FAIL',name,profile.name,e.stack||e.message)}
  }}finally{await browser.close()}
 }
}finally{server.kill()}
console.log('RESPONSIVE AUDIT',profiles.length*2-failures,'passed,',failures,'failed');
if(failures)process.exitCode=1;
