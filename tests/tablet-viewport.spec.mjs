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
  for(const file of ['index.html','ladaburg.html','wardrobe.html','michael-jackson-jungle.html']){
   await page.goto(BASE+file,{waitUntil:'load'});
   const box=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
   assert(box.scroll<=box.width+2,file+' horizontal overflow');
   assert.equal(await page.locator('a[href="collection.html"]').count(),0,'Retired gallery link');
  }
  assert.deepEqual(errors,[],'Uncaught errors in responsive pages');
  console.log('RESPONSIVE PASS',name,p.name,JSON.stringify({iframe:Math.round(shell.frame.height),width:p.w,height:p.h}));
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
