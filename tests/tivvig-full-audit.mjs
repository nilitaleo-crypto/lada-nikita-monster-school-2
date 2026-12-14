import fs from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium,webkit} from 'playwright';

const ROOT=process.cwd(), PORT=19147, BASE='http://127.0.0.1:'+PORT+'/';
const registrySource=fs.readFileSync('game-registry.js','utf8');
const registered=[...registrySource.matchAll(/"path":"([^"]+\.html)"/g)].map(m=>m[1]);
assert(registered.length>0,'Empty game registry');
assert.equal(new Set(registered).size,registered.length,'Duplicate registered pages');
const pages=[...new Set([...registered,'coop.html'])].sort();
const sources=fs.readdirSync(ROOT).filter(f=>/\.(html|css|js)$/.test(f));
const failures=[], results=[];
let views=0;
function exists(p){try{return fs.statSync(path.join(ROOT,p)).isFile()}catch{return false}}
function clean(ref){
 const x=ref.replace(/[?#].*$/,'').trim().replace(/^\.\//,'');
 if(!x||/^(?:https?:|data:|mailto:|tel:|javascript:|blob:|\/\/|#)/i.test(x)||/[{}<>$]/.test(x))return null;
 if(x.startsWith('/'))return null;
 try{return decodeURIComponent(x)}catch{return null}
}
function staticAudit(){
 const schoolBytes=Buffer.concat(Array.from({length:15},(_,i)=>fs.readFileSync('images/magic-school/exterior-v2/part-'+String(i).padStart(2,'0')+'.bin')));
 assert.equal(schoolBytes.length,2065310,'School exterior byte count');
 assert.equal(createHash('sha256').update(schoolBytes).digest('hex'),'804ac69c977a73a2b834b0d5704359d517024444cbeda534d82795040a52099d','School exterior exact checksum');
 const hallBytes=Buffer.concat(Array.from({length:26},(_,i)=>fs.readFileSync('images/magic-school/hall-v2/part-'+String(i).padStart(2,'0')+'.bin')));
 assert.equal(hallBytes.length,3803500,'Hall asset bundle size');
 assert.equal(createHash('sha256').update(hallBytes).digest('hex'),'aca4a9c5d1d61dc0c40eb92777e1b5e6e3c679df041bd8df981097e4cfa7564f','Hall bundle exact checksum');
 const readingBytes=Buffer.concat(Array.from({length:15},(_,i)=>fs.readFileSync('images/magic-school/reading-v2/part-'+String(i).padStart(2,'0')+'.bin')));
 assert.equal(readingBytes.length,2133874,'Reading bundle size');
 assert.equal(createHash('sha256').update(readingBytes).digest('hex'),'ba07baffacb4d62c30c5099a88423e25b295899750fcfa8766bc070d3293ff30','Reading bundle checksum');
 for(const name of sources){
  const source=fs.readFileSync(name,'utf8'),refs=[];
  if(name.endsWith('.html'))
   for(const m of source.matchAll(/\b(?:src|href|poster|srcset)\s*=\s*["']([^"'<>]+)["']/gi))refs.push(m[1]);
  for(const m of source.matchAll(/url\(\s*["']?([^)"'\s]+)["']?\s*\)/gi))refs.push(m[1]);
  for(const m of source.matchAll(/(?:images|audio|sounds)\/[a-z0-9_./-]+\.(?:png|svg|jpg|jpeg|webp|avif|gif|mp3|ogg|wav)/gi))refs.push(m[0]);
  for(const raw of refs){
   const ref=clean(raw);
   if(!ref||!ref.match(/\.(?:html|css|js|json|webp|avif|jpg|jpeg|png|svg|gif|mp3|ogg|wav|ico|mp4|webm)$/i))continue;
   if(!exists(ref))failures.push('STATIC '+name+' missing '+ref);
  }
  if(name.endsWith('.html')){
   // Static markup only: inline scripts construct dynamic elements and legitimately
   // contain repeated id= tokens (e.g. when resetting a minigame).
   const markup=source.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
   const ids=[...markup.matchAll(/\bid=["']([^"']+)["']/g)].map(m=>m[1]);
   const dup=[...new Set(ids.filter((x,i)=>ids.indexOf(x)!==i))];
   if(dup.length)failures.push('STATIC '+name+' duplicate ID '+dup.join(','));
  }
 }
 const registry=fs.readFileSync('game-registry.js','utf8');
 for(const m of registry.matchAll(/"path":"([^"]+\.html)"/g))
  if(!exists(m[1]))failures.push('REGISTRY missing '+m[1]);
 console.log('STATIC',sources.length,'source files and',pages.length,'pages audited');
}
const server=spawn('python3',['-m','http.server',String(PORT),'--bind','127.0.0.1'],{stdio:'ignore'});
async function ready(){for(let i=0;i<100;i++){try{if((await fetch(BASE)).ok)return}catch{}await new Promise(r=>setTimeout(r,100))}throw Error('Local server failed')}
async function testOne(ctx,file,profile){
 const page=await ctx.newPage(),errors=[],missing=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(BASE))missing.push(r.status()+' '+r.url().slice(BASE.length))});
 try{
  const resp=await page.goto(BASE+file,{waitUntil:'load',timeout:16000});
  assert.equal(resp?.status(),200,'page responded 200');
  if(file==='index.html'){const pin=page.locator('#mapJungleIsland');assert(await pin.isVisible());const b=await pin.boundingBox();assert(b&&b.width>=44&&b.height>=44);await pin.click();await page.waitForURL('**/jungle-island.html');await page.goto(BASE+file,{waitUntil:'load'});}
  if(file==='jungle-ruins.html'){await page.waitForFunction(()=>window.Ruins?.state.ready);const state=()=>page.evaluate(()=>window.Ruins.state);await page.locator('button[id$="-pick-1"]').click();assert.equal((await state()).index,0);await page.locator('button[id$="-pick-0"]').click();assert.equal((await state()).index,1);await page.locator('#book').click();assert(await page.locator('#original').isVisible());await page.locator('#closeBook').click();for(let i=0;i<180;i++){if((await state()).finished)break;const expected=await page.evaluate(()=>{const {state,rooms}=window.Ruins,t=rooms[state.room][state.index];if(t.kind==='vowels')return [...t.solution].find(c=>!state.vowels.includes(c));if(t.pattern)return [...t.pattern].map((c,i)=>c==='_'?t.solution[i]:'').join('')[state.filled.length];return t.opts[t.answer]});const b=page.locator('#answers button').filter({hasText:new RegExp('^'+expected+'}
  if(file==='jungle-island.html'){assert.deepEqual(await page.locator('#islandArt').evaluate(i=>[i.naturalWidth,i.naturalHeight]),[1448,1086]);assert(await page.locator('.back').isVisible());}
  if(file==='magic-school.html'){
   await page.waitForFunction(()=>document.getElementById('schoolScene')?.dataset.state==='ready',{},{timeout:20000});
   const art=await page.locator('#schoolArt').evaluate(i=>({w:i.naturalWidth,h:i.naturalHeight,visible:!i.hidden}));
   assert.deepEqual(art,{w:1672,h:941,visible:true});
   const door=page.locator('a[href="school-hall.html"]');assert(await door.isVisible());const box=await door.boundingBox();assert(box.width>=44&&box.height>=44,'School door touch target');
  }else if(file==='school-hall.html'){
   await page.waitForFunction(()=>document.getElementById('schoolScene')?.dataset.state==='ready',{},{timeout:25000});
   assert(await page.locator('#hallMirror').isVisible());
   for(const [id,w,h] of [['schoolArt',1672,941],['katyaArt',494,987],['wednesdayArt',460,984],['puhlisArt',562,864]]){
    assert.deepEqual(await page.locator('#'+id).evaluate(i=>[i.naturalWidth,i.naturalHeight]),[w,h]);
   }
   for(const [id,target] of [['hallKatya','school-math.html'],['hallPuhlis','school-reading.html'],['hallWednesday','school-writing.html']]){
    const link=page.locator('#'+id);const box=await link.boundingBox();
    assert(box&&box.width>=44&&box.height>=44,'Teacher touch target '+id);
    assert.equal((await link.getAttribute('href')).split('?')[0],target);
   }
   await page.locator('#hallKatya').click();
   await page.waitForURL('**/school-math.html',{timeout:10000});
   assert(await page.locator('#mathScene').isVisible(),'Katya opens math class');
   await page.goto(BASE+file,{waitUntil:'load'});
   await page.waitForFunction(()=>document.getElementById('schoolScene')?.dataset.state==='ready',{},{timeout:25000});
  }
  if(file==='school-greenhouse.html'){
   await page.waitForFunction(()=>window.Greenhouse?.state.ready);
   const state=()=>page.evaluate(()=>window.Greenhouse.state);
   const answers=[[0,1,0,1],[1,0,2,1],[1,0,1,2],[1,1,0,1]];
   for(let l=0;l<4;l++){
    await page.locator('button[id$="-open-'+l+'"]').click();assert.equal((await state()).lesson,l);
    for(let i=0;i<4;i++){const a=answers[l][i];await page.locator('button[id$="-pick-'+(a===0?1:0)+'"]').click();assert.equal((await state()).step,i);const b=page.locator('button[id$="-pick-'+a+'"]');assert.equal(await b.locator('.choiceLabel').count(),1);assert.equal(await b.locator('.art,.actionArt').count(),1);const box=await b.boundingBox();assert(box&&box.width>=44&&box.height>=44);await b.click();assert.equal((await state()).step,i+1);}
    await page.locator('button[id$="-finish"]').click();
   }
   assert.deepEqual((await state()).completed,[0,1,2,3]);
  }
  if(file==='school-time.html'){
   const state=()=>page.locator('#timeRoom').getAttribute('data-frame');
   await page.waitForFunction(()=>window.TimeRoom?.state.ready);
   assert.equal(await state(),'0');
   assert(await page.locator('#timePrev').isDisabled());
   await page.locator('#timeClock').click();
   assert(await page.locator('#timeSprite').evaluate(e=>e.classList.contains('ring')));
   for(let i=1;i<=9;i++){
    await page.locator('#timeNext').click();
    assert.equal(await state(),String(i));
    await page.waitForFunction(n=>{const a=document.querySelector('#timeArt');return a.complete&&a.naturalWidth===(n<5?1439:1320)&&a.src.endsWith((n<5?'bolik-'+(n+1):'volik-'+(n-4))+'.webp')},i);
    assert.equal(await page.locator('#timeTitle').textContent(),i<5?'Утро Болика':'Утро Волика');
    await page.locator('#timeObject').click();
    if(i===5){await page.locator('#timeClock').click();assert(await page.locator('#timeSprite').evaluate(e=>e.classList.contains('ring')));}
   }
   await page.locator('#timeNext').click();
   assert.equal(await state(),'10');
   await page.waitForFunction(()=>{const a=document.querySelector('#timeArt');return a.complete&&a.naturalWidth===1448&&a.naturalHeight===1086&&a.src.endsWith('idiom-bear.webp')});
   assert.equal(await page.locator('#timeTitle').textContent(),'Идиомы');
   assert(await page.locator('#timeClock').isHidden());
   assert(await page.locator('#timeObject').isHidden());
   assert(await page.locator('#timeNext').isDisabled());
   for(let i=9;i>=4;i--){await page.locator('#timePrev').click();assert.equal(await state(),String(i));}
   assert.equal(await page.locator('#timeTitle').textContent(),'Утро Болика');
  }
  if(file==='school-writing.html'){
   await page.waitForFunction(()=>window.WednesdayWriting?.state.mode==='intro');
   assert(await page.locator('#writingIntro').isVisible());
   await page.locator('#introToys').click();assert.equal(await page.evaluate(()=>window.WednesdayWriting.state.page),2);
   assert.equal(await page.evaluate(()=>window.WednesdayWriting.state.paths),12);
   await page.goto(BASE+file,{waitUntil:'load'});
   await page.locator('#introDog').click();
   await page.waitForFunction(()=>window.WednesdayWriting?.state.paths>0);
   const state=()=>page.evaluate(()=>window.WednesdayWriting.state);
   assert.equal((await state()).page,1);
   assert.equal((await state()).mode,'sheet');
   await page.locator('#palette button').nth(1).click();
   assert.equal((await state()).paint,'#be587a');
   const g=page.locator('#guides path').first();
   const pts=await g.evaluate(p=>Array.from({length:121},(_,i)=>{const q=p.getPointAtLength(p.getTotalLength()*i/120),z=new DOMPoint(q.x,q.y).matrixTransform(p.getScreenCTM());return {x:z.x,y:z.y}}));
   await page.mouse.move(pts[0].x,pts[0].y);await page.mouse.down();for(const pt of pts.slice(1))await page.mouse.move(pt.x,pt.y);await page.mouse.up();
   assert.equal(await page.locator('#marks path.ink').first().getAttribute('data-complete'),'true','Tracing marks the first contour');
   await page.locator('#resetTool').click();
   for(let j=0;j<15;j++){const pt=await page.locator('#drawingSpace').evaluate((svg,j)=>{const p=new DOMPoint(244+j*50,j%2?654:704).matrixTransform(svg.getScreenCTM());return{x:p.x,y:p.y}},j);await page.mouse.click(pt.x,pt.y)}
   assert.equal((await state()).dotStep,15,'All puppy dots connected');
   await page.locator('#resetTool').click();assert.equal((await state()).page,1);
   assert.equal((await state()).mode,'sheet');assert.equal((await state()).dotStep,0);
   await page.locator('#nextTool').click();assert.equal((await state()).mode,'offer');
   assert(await page.locator('#writingIntro').isVisible());assert.equal(await page.locator('#roomSpeech').textContent(),'Щеночек готов!');
   assert(await page.locator('#nextTool').isVisible());
   await page.locator('#nextTool').click();assert.equal((await state()).page,2);assert.equal((await state()).mode,'sheet');
   assert.equal((await state()).paths,12,'Three rows of four toy contours');
   const toy=page.locator('#guides path').first();
   const toyPoints=await toy.evaluate(p=>Array.from({length:60},(_,i)=>{const q=p.getPointAtLength(p.getTotalLength()*i/59),z=new DOMPoint(q.x,q.y).matrixTransform(p.getScreenCTM());return{x:z.x,y:z.y}}));
   await page.mouse.move(toyPoints[0].x,toyPoints[0].y);await page.mouse.down();for(const pt of toyPoints.slice(1))await page.mouse.move(pt.x,pt.y);await page.mouse.up();
   assert.equal(await page.locator('#marks path.ink').first().getAttribute('data-complete'),'true','Toy contour is traceable');
   await page.locator('#resetTool').click();assert.equal((await state()).page,2);assert.equal((await state()).mode,'sheet');
   await page.locator('#nextTool').click();assert.equal((await state()).mode,'offer');
   assert(await page.locator('#toySort').isVisible());
   const dragTo=async id=>{const a=await page.locator('#sortToy').boundingBox(),b=await page.locator('#'+id).boundingBox();assert(a&&b);await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:12});await page.mouse.up()};
   await dragTo('sortHard');assert.equal((await state()).sortIndex,0,'Wrong drop does not advance');await dragTo('sortSoft');assert.equal((await state()).sortIndex,1);
   for(const id of ['sortHard','sortSoft','sortHard','sortSoft','sortHard','sortSoft','sortHard','sortSoft','sortHard'])await page.locator('#'+id).click();
   assert.equal((await state()).sortIndex,10);assert(await page.locator('#tasteGame').isVisible());assert.equal(await page.locator('#tasteGrid button').count(),8);
   await page.locator('#tasteToy0').click();assert.equal((await state()).tasteMask,0);
   for(const i of [1,3,4,7])await page.locator('#tasteToy'+i).click();
   assert.equal((await state()).tasteMask,154);assert(await page.locator('#openToyGift').isVisible());
   await page.locator('#openToyGift').click();assert.equal((await state()).mode,'reward');assert(await page.locator('#finalCat').isVisible());
   assert(await page.locator('#nextTool').isHidden());
   assert.equal(await page.locator('#finishTool').getAttribute('href'),'school-hall.html');
   await page.locator('#finishTool').click();await page.waitForURL('**/school-hall.html',{timeout:10000});
   await page.goto(BASE+file,{waitUntil:'load'});
   await page.locator('#introDog').click();
   await page.locator('#skipTool').click();assert.equal((await state()).mode,'offer');
   assert.equal(await page.locator('#roomSpeech').textContent(),'Щеночек готов!');
  }
  if(file==='school-flight.html'){
   await page.waitForFunction(()=>window.FlightState?.ready);
   await page.locator('#flightStart-0').click();
   assert.equal(await page.evaluate(()=>window.FlightState.collected),'Б');
   assert.equal(await page.locator('.lada').getAttribute('src'),'images/lada-cutout.webp');
   const assertClearLetters=async()=>{
    const label=await page.locator('#letters').boundingBox();
    const animal=await page.locator('#animal').boundingBox();
    const broom=await page.locator('#dragToken .broom').boundingBox();
    const stage=await page.locator('#flightScene').boundingBox();
    assert(label&&animal&&broom&&stage,'Flight artwork must be visible');
    assert(label.y+label.height+1<=Math.min(animal.y,broom.y),'Letter must stay above animal and broom');
    assert(label.y>=stage.y&&label.x>=stage.x&&label.x+label.width<=stage.x+stage.width,'Letters must fit inside scene');
   };
   await assertClearLetters();
   const drag=async()=>{
    const token=await page.locator('#dragToken').boundingBox();
    const step=await page.evaluate(()=>window.FlightState.step);
    const dest=await page.locator('#ringHost .node').nth(step+1).boundingBox();
    assert(token&&dest,'Rider and next letter must be visible');
    await page.mouse.move(token.x+token.width/2,token.y+token.height/2);
    await page.mouse.down();
    await page.mouse.move(dest.x+dest.width/2,dest.y+dest.height/2,{steps:14});
    await page.mouse.up();
    await page.waitForFunction(n=>window.FlightState.step===n,step+1,{timeout:5000});
    await page.waitForTimeout(500);
   };
   await drag();assert.equal(await page.evaluate(()=>window.FlightState.collected),'БР');await assertClearLetters();
   await drag();assert.equal(await page.locator('#flightResult').textContent(),'БРА');await assertClearLetters();
   assert(await page.locator('#flightResult').isVisible());
   await page.locator('button[id^="flightNext-"]').click();
   assert.equal(await page.evaluate(()=>window.FlightState.collected),'К');
   await page.locator('button[id^="flightReset-"]').click();
   assert.equal(await page.evaluate(()=>window.FlightState.collected),'Б');
  }
  if(file==='school-reading.html'){
   await page.waitForFunction(()=>document.getElementById('readingScene')?.dataset.state==='ready',{},{timeout:25000});
   assert(await page.locator('#rivalArm').isHidden());assert(await page.locator('#ladaArm').isHidden());const first=await page.locator('#readingPrompt').textContent();
   await page.waitForTimeout(350);assert(await page.locator('#rivalArm').isHidden(),'Rival must not raise hand automatically');
   await page.locator('#puhlisRival-0').click();assert(await page.locator('#rivalArm').isVisible());assert(await page.locator('#ladaArm').isHidden());assert.equal(await page.locator('#readingPrompt').textContent(),first);
   await page.locator('#puhlisNext-1').click();assert(await page.locator('#rivalArm').isHidden());assert.notEqual(await page.locator('#readingPrompt').textContent(),first);
   await page.locator('#puhlisLada-2').click();assert(await page.locator('#rivalArm').isHidden());assert(await page.locator('#ladaArm').isVisible());assert(await page.locator('#ladaArm').evaluate(i=>i.complete&&i.naturalWidth===127&&i.naturalHeight===493));await page.locator('#puhlisNext-3').click();assert(await page.locator('#ladaArm').isHidden());
   await page.locator('#puhlisSkip-4').click();await page.waitForFunction(()=>document.getElementById('readingScene')?.dataset.state==='ready'&&document.getElementById('readingScene')?.dataset.mode==='prep',{},{timeout:25000});
   await page.locator('#puhlisChoice-0-5').click();assert.equal(await page.locator('#puhlisChoice-0-6').getAttribute('data-result'),'wrong');
   await page.locator('#puhlisChoice-1-6').click();assert.equal(await page.locator('#puhlisChoice-1-7').getAttribute('data-result'),'right');
   await page.locator('#puhlisNext-7').click();await page.locator('#puhlisSkip-8').click();assert.equal(await page.locator('#readingScene').getAttribute('data-mode'),'final');assert(await page.locator('#teamArt').isHidden(),'Skipping must not unlock team reward');
   await page.locator('#puhlisRestart-9').click();assert.equal(await page.locator('#readingPrompt').textContent(),first);
   await page.locator('#puhlisSheets-10').click();await page.waitForFunction(()=>document.getElementById('readingScene')?.dataset.mode==='sheet'&&document.getElementById('readingScene')?.dataset.state==='ready',{},{timeout:25000});
   assert.equal(await page.locator('#literacyOverlay').getAttribute('data-lesson'),'1');assert(await page.locator('#literacyArt').evaluate(i=>i.complete&&i.naturalWidth===1448));
   await page.locator('#puhlisSheetPick-0-11').click();await page.locator('#puhlisSheetPick-4-12').click();assert.equal(await page.locator('.sheet-lines line').count(),1);
   await page.locator('#puhlisSheetLada-13').click();assert(await page.locator('.sheet-winner.lada').isVisible());await page.locator('#puhlisSheetNext-14').click();assert.equal(await page.locator('#literacyOverlay').getAttribute('data-task'),'2');
   await page.locator('#puhlisSheetJump-15').click();await page.waitForFunction(()=>document.getElementById('literacyOverlay')?.dataset.lesson==='2'&&document.getElementById('readingScene')?.dataset.state==='ready');
   await page.locator('#puhlisSheetJump-16').click();await page.waitForFunction(()=>document.getElementById('literacyOverlay')?.dataset.lesson==='3'&&document.getElementById('readingScene')?.dataset.state==='ready');
   await page.locator('#puhlisSheetHome-17').click();assert.equal(await page.locator('#readingScene').getAttribute('data-mode'),'class');
   await page.locator('#puhlisSheets-18').click();
   for(const [lesson,count] of [[1,5],[2,4],[3,5]]){
     await page.waitForFunction(n=>document.getElementById('readingScene')?.dataset.state==='ready'&&document.getElementById('readingScene')?.dataset.mode==='sheet'&&document.getElementById('literacyOverlay')?.dataset.lesson===String(n),lesson,{timeout:25000});
     for(let step=0;step<count;step++){
       await page.locator('#teacherTools button[id^="puhlisSheetNext-"]').click();
     }
     await page.waitForFunction(n=>document.getElementById('readingScene')?.dataset.mode==='reward'&&document.getElementById('literacyReward')?.dataset.lesson===String(n)&&!document.getElementById('rewardArt').hidden&&document.getElementById('rewardArt').naturalWidth===1672,lesson,{timeout:25000});
     assert(await page.locator('#literacyScene').isHidden());assert(await page.locator('#rewardArt').isVisible());
     assert.equal(await page.locator('#rewardArt').evaluate(i=>i.naturalHeight),941,'Every reward must be full 16:9 art');assert((await page.locator('#rewardArt').getAttribute('src')).endsWith('literacy-reward-'+lesson+'.webp?v=2'));
     await page.locator('#teacherTools button[id^="puhlisSheetNext-"]').click();
   }
   await page.waitForFunction(()=>document.getElementById('readingScene')?.dataset.mode==='prep'&&document.getElementById('readingScene')?.dataset.state==='ready',{},{timeout:25000});
   for(const answer of [1,0,2,0]){
     await page.locator('#prepChoices button[id^="puhlisChoice-'+answer+'-"]').click();
     await page.locator('#teacherTools button[id^="puhlisNext-"]').click();
   }
   await page.waitForFunction(()=>{const a=document.getElementById('teamArt');return document.getElementById('readingScene')?.dataset.mode==='final'&&a&&!a.hidden&&a.naturalWidth===1672&&a.naturalHeight===941},{},{timeout:25000});
   assert(await page.locator('#teamArt').isVisible());assert(await page.locator('#prep').isHidden());assert(await page.locator('#prepTeacher').isHidden());
   await page.locator('#teacherTools button[id^="puhlisRestart-"]').click();assert(await page.locator('#teamArt').isHidden());
  }
  await page.waitForTimeout(160);
  const state=await page.evaluate(()=>{
   const imgs=[...document.images].filter(i=>i.loading!=='lazy'&&!i.hidden&&getComputedStyle(i).display!=='none'&&i.getBoundingClientRect().width>0);
   const broken=imgs.filter(i=>i.complete&&i.naturalWidth===0).map(i=>i.currentSrc||i.src);
   const ids=[...document.querySelectorAll('[id]')].map(x=>x.id);
   return {broken,images:imgs.length,duplicates:[...new Set(ids.filter((x,i)=>ids.indexOf(x)!==i))],
    width:document.body.getBoundingClientRect().width,height:document.body.getBoundingClientRect().height};
  });
  if(errors.length)failures.push(profile+' '+file+' JavaScript: '+errors.join(' | ').slice(0,450));
  if(missing.length)failures.push(profile+' '+file+' 404: '+missing.join(', ').slice(0,450));
  if(state.broken.length)failures.push(profile+' '+file+' broken image: '+state.broken.join(', ').slice(0,450));
  if(state.duplicates.length)failures.push(profile+' '+file+' duplicate DOM ID '+state.duplicates.join(','));
  if(state.width<100||state.height<100)failures.push(profile+' '+file+' blank page');
  results.push({profile,file,images:state.images,errors:errors.length+missing.length+state.broken.length});
  views++;
 }catch(e){failures.push(profile+' '+file+' '+String(e).slice(0,450))}
 finally{await page.close()}
}
async function syncSmoke(browser,name){
 const ctx=await browser.newContext({viewport:{width:1280,height:800}});
 const page=await ctx.newPage();
 const epoch='test-epoch-123456789';
 try{
  await page.route(BASE+'__sync_harness.html',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><meta charset="utf-8"><style>iframe{width:48%;height:680px}</style><script>window.syncEvents=[];addEventListener('message',e=>{if(e.origin===location.origin&&e.data?.from==='tivvig-world')syncEvents.push(e.data)})</script><iframe id="teacher" src="remote-sync-test.html?coop=1&role=teacher&seed=${epoch}"></iframe><iframe id="student" src="remote-sync-test.html?coop=1&role=student&seed=${epoch}"></iframe>`}));
  await page.goto(BASE+'__sync_harness.html');
  const ready=()=>page.waitForFunction(()=>window.syncEvents.filter(e=>e.type==='ready').length>=2,{},{timeout:15000});
  await ready();
  const teacher=page.frameLocator('#teacher'),student=page.frameLocator('#student');
  const count=async f=>f.locator('#count').textContent();
  async function deliver(targetEpoch,ids=['teacher','student']){
   await page.evaluate(({targetEpoch,ids})=>ids.forEach(id=>document.getElementById(id).contentWindow.postMessage({from:'tivvig-parent',type:'click',value:{selector:'#starButton'},epoch:targetEpoch},location.origin)),{targetEpoch,ids});
  }
  async function waitCount(n){await page.waitForFunction(n=>['teacher','student'].every(id=>document.getElementById(id).contentDocument.getElementById('count').textContent===n+' / 5'),n,{timeout:5000});}
  await teacher.locator('#starButton').click();
  await page.waitForFunction(()=>syncEvents.some(e=>e.type==='click'));
  assert.equal(await count(teacher),'0 / 5');assert.equal(await count(student),'0 / 5');
  await deliver('wrong-epoch');await page.waitForTimeout(250);
  assert.equal(await count(teacher),'0 / 5');assert.equal(await count(student),'0 / 5');
  await deliver(epoch);await waitCount(1);
  await student.locator('#starButton').click();
  await page.waitForFunction(()=>syncEvents.filter(e=>e.type==='click').length>=2);
  assert.equal(await count(student),'1 / 5');
  await deliver(epoch);await waitCount(2);
  await page.evaluate(()=>{window.syncEvents=[];document.getElementById('student').src+='&retry=1'});
  await page.waitForFunction(()=>syncEvents.some(e=>e.type==='ready'),{},{timeout:15000});
  assert.equal(await count(student),'0 / 5');
  await deliver(epoch,['student']);await deliver(epoch,['student']);await waitCount(2);
  console.log('COOP BRIDGE PASS',name,'two iframes, both click directions, stale epoch, replay after reload (simulated server)');
 }catch(e){failures.push(name+' co-op bridge '+String(e));}
 finally{await ctx.close()}
}
async function batch(browser,profile,config,subset=pages){
 const ctx=await browser.newContext({...config,reducedMotion:'reduce'});
 for(let i=0;i<subset.length;i+=4)await Promise.all(subset.slice(i,i+4).map(p=>testOne(ctx,p,profile)));
 await ctx.close();
}
try{
 staticAudit();await ready();
 for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
  const browser=await engine.launch({headless:true});
  try{
   await syncSmoke(browser,name);
   await batch(browser,name+' desktop',{viewport:{width:1280,height:800}});
   await batch(browser,name+' tablet',{viewport:{width:1024,height:768},hasTouch:true,isMobile:true});
   await batch(browser,name+' phone',{viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  }finally{await browser.close()}
 }
}finally{server.kill()}
const unique=[...new Set(failures)];
console.log('FULL SITE AUDIT:',pages.length,'pages;',views,'browser views;',unique.length,'failures');
results.forEach(x=>{if(x.errors)console.log('IMAGE/JS',x.profile,x.file,x.errors)});
unique.forEach(e=>console.error('FAIL '+e));
fs.writeFileSync('tivvig-audit-results.json',JSON.stringify({time:new Date().toISOString(),pages:pages.length,views,errors:unique,results},null,2));
if(unique.length)process.exitCode=1;
)}).first();assert(await b.isVisible());await b.click();}assert((await state()).finished);}
  if(file==='jungle-island.html'){assert.deepEqual(await page.locator('#islandArt').evaluate(i=>[i.naturalWidth,i.naturalHeight]),[1448,1086]);assert(await page.locator('.back').isVisible());}
  if(file==='magic-school.html'){
   await page.waitForFunction(()=>document.getElementById('schoolScene')?.dataset.state==='ready',{},{timeout:20000});
   const art=await page.locator('#schoolArt').evaluate(i=>({w:i.naturalWidth,h:i.naturalHeight,visible:!i.hidden}));
   assert.deepEqual(art,{w:1672,h:941,visible:true});
   const door=page.locator('a[href="school-hall.html"]');assert(await door.isVisible());const box=await door.boundingBox();assert(box.width>=44&&box.height>=44,'School door touch target');
  }else if(file==='school-hall.html'){
   await page.waitForFunction(()=>document.getElementById('schoolScene')?.dataset.state==='ready',{},{timeout:25000});
   assert(await page.locator('#hallMirror').isVisible());
   for(const [id,w,h] of [['schoolArt',1672,941],['katyaArt',494,987],['wednesdayArt',460,984],['puhlisArt',562,864]]){
    assert.deepEqual(await page.locator('#'+id).evaluate(i=>[i.naturalWidth,i.naturalHeight]),[w,h]);
   }
   for(const [id,target] of [['hallKatya','school-math.html'],['hallPuhlis','school-reading.html'],['hallWednesday','school-writing.html']]){
    const link=page.locator('#'+id);const box=await link.boundingBox();
    assert(box&&box.width>=44&&box.height>=44,'Teacher touch target '+id);
    assert.equal((await link.getAttribute('href')).split('?')[0],target);
   }
   await page.locator('#hallKatya').click();
   await page.waitForURL('**/school-math.html',{timeout:10000});
   assert(await page.locator('#mathScene').isVisible(),'Katya opens math class');
   await page.goto(BASE+file,{waitUntil:'load'});
   await page.waitForFunction(()=>document.getElementById('schoolScene')?.dataset.state==='ready',{},{timeout:25000});
  }
  if(file==='school-greenhouse.html'){
   await page.waitForFunction(()=>window.Greenhouse?.state.ready);
   const state=()=>page.evaluate(()=>window.Greenhouse.state);
   const answers=[[0,1,0,1],[1,0,2,1],[1,0,1,2],[1,1,0,1]];
   for(let l=0;l<4;l++){
    await page.locator('button[id$="-open-'+l+'"]').click();assert.equal((await state()).lesson,l);
    for(let i=0;i<4;i++){const a=answers[l][i];await page.locator('button[id$="-pick-'+(a===0?1:0)+'"]').click();assert.equal((await state()).step,i);const b=page.locator('button[id$="-pick-'+a+'"]');assert.equal(await b.locator('.choiceLabel').count(),1);assert.equal(await b.locator('.art,.actionArt').count(),1);const box=await b.boundingBox();assert(box&&box.width>=44&&box.height>=44);await b.click();assert.equal((await state()).step,i+1);}
    await page.locator('button[id$="-finish"]').click();
   }
   assert.deepEqual((await state()).completed,[0,1,2,3]);
  }
  if(file==='school-time.html'){
   const state=()=>page.locator('#timeRoom').getAttribute('data-frame');
   await page.waitForFunction(()=>window.TimeRoom?.state.ready);
   assert.equal(await state(),'0');
   assert(await page.locator('#timePrev').isDisabled());
   await page.locator('#timeClock').click();
   assert(await page.locator('#timeSprite').evaluate(e=>e.classList.contains('ring')));
   for(let i=1;i<=9;i++){
    await page.locator('#timeNext').click();
    assert.equal(await state(),String(i));
    await page.waitForFunction(n=>{const a=document.querySelector('#timeArt');return a.complete&&a.naturalWidth===(n<5?1439:1320)&&a.src.endsWith((n<5?'bolik-'+(n+1):'volik-'+(n-4))+'.webp')},i);
    assert.equal(await page.locator('#timeTitle').textContent(),i<5?'Утро Болика':'Утро Волика');
    await page.locator('#timeObject').click();
    if(i===5){await page.locator('#timeClock').click();assert(await page.locator('#timeSprite').evaluate(e=>e.classList.contains('ring')));}
   }
   await page.locator('#timeNext').click();
   assert.equal(await state(),'10');
   await page.waitForFunction(()=>{const a=document.querySelector('#timeArt');return a.complete&&a.naturalWidth===1448&&a.naturalHeight===1086&&a.src.endsWith('idiom-bear.webp')});
   assert.equal(await page.locator('#timeTitle').textContent(),'Идиомы');
   assert(await page.locator('#timeClock').isHidden());
   assert(await page.locator('#timeObject').isHidden());
   assert(await page.locator('#timeNext').isDisabled());
   for(let i=9;i>=4;i--){await page.locator('#timePrev').click();assert.equal(await state(),String(i));}
   assert.equal(await page.locator('#timeTitle').textContent(),'Утро Болика');
  }
  if(file==='school-writing.html'){
   await page.waitForFunction(()=>window.WednesdayWriting?.state.mode==='intro');
   assert(await page.locator('#writingIntro').isVisible());
   await page.locator('#introToys').click();assert.equal(await page.evaluate(()=>window.WednesdayWriting.state.page),2);
   assert.equal(await page.evaluate(()=>window.WednesdayWriting.state.paths),12);
   await page.goto(BASE+file,{waitUntil:'load'});
   await page.locator('#introDog').click();
   await page.waitForFunction(()=>window.WednesdayWriting?.state.paths>0);
   const state=()=>page.evaluate(()=>window.WednesdayWriting.state);
   assert.equal((await state()).page,1);
   assert.equal((await state()).mode,'sheet');
   await page.locator('#palette button').nth(1).click();
   assert.equal((await state()).paint,'#be587a');
   const g=page.locator('#guides path').first();
   const pts=await g.evaluate(p=>Array.from({length:121},(_,i)=>{const q=p.getPointAtLength(p.getTotalLength()*i/120),z=new DOMPoint(q.x,q.y).matrixTransform(p.getScreenCTM());return {x:z.x,y:z.y}}));
   await page.mouse.move(pts[0].x,pts[0].y);await page.mouse.down();for(const pt of pts.slice(1))await page.mouse.move(pt.x,pt.y);await page.mouse.up();
   assert.equal(await page.locator('#marks path.ink').first().getAttribute('data-complete'),'true','Tracing marks the first contour');
   await page.locator('#resetTool').click();
   for(let j=0;j<15;j++){const pt=await page.locator('#drawingSpace').evaluate((svg,j)=>{const p=new DOMPoint(244+j*50,j%2?654:704).matrixTransform(svg.getScreenCTM());return{x:p.x,y:p.y}},j);await page.mouse.click(pt.x,pt.y)}
   assert.equal((await state()).dotStep,15,'All puppy dots connected');
   await page.locator('#resetTool').click();assert.equal((await state()).page,1);
   assert.equal((await state()).mode,'sheet');assert.equal((await state()).dotStep,0);
   await page.locator('#nextTool').click();assert.equal((await state()).mode,'offer');
   assert(await page.locator('#writingIntro').isVisible());assert.equal(await page.locator('#roomSpeech').textContent(),'Щеночек готов!');
   assert(await page.locator('#nextTool').isVisible());
   await page.locator('#nextTool').click();assert.equal((await state()).page,2);assert.equal((await state()).mode,'sheet');
   assert.equal((await state()).paths,12,'Three rows of four toy contours');
   const toy=page.locator('#guides path').first();
   const toyPoints=await toy.evaluate(p=>Array.from({length:60},(_,i)=>{const q=p.getPointAtLength(p.getTotalLength()*i/59),z=new DOMPoint(q.x,q.y).matrixTransform(p.getScreenCTM());return{x:z.x,y:z.y}}));
   await page.mouse.move(toyPoints[0].x,toyPoints[0].y);await page.mouse.down();for(const pt of toyPoints.slice(1))await page.mouse.move(pt.x,pt.y);await page.mouse.up();
   assert.equal(await page.locator('#marks path.ink').first().getAttribute('data-complete'),'true','Toy contour is traceable');
   await page.locator('#resetTool').click();assert.equal((await state()).page,2);assert.equal((await state()).mode,'sheet');
   await page.locator('#nextTool').click();assert.equal((await state()).mode,'offer');
   assert(await page.locator('#toySort').isVisible());
   const dragTo=async id=>{const a=await page.locator('#sortToy').boundingBox(),b=await page.locator('#'+id).boundingBox();assert(a&&b);await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:12});await page.mouse.up()};
   await dragTo('sortHard');assert.equal((await state()).sortIndex,0,'Wrong drop does not advance');await dragTo('sortSoft');assert.equal((await state()).sortIndex,1);
   for(const id of ['sortHard','sortSoft','sortHard','sortSoft','sortHard','sortSoft','sortHard','sortSoft','sortHard'])await page.locator('#'+id).click();
   assert.equal((await state()).sortIndex,10);assert(await page.locator('#tasteGame').isVisible());assert.equal(await page.locator('#tasteGrid button').count(),8);
   await page.locator('#tasteToy0').click();assert.equal((await state()).tasteMask,0);
   for(const i of [1,3,4,7])await page.locator('#tasteToy'+i).click();
   assert.equal((await state()).tasteMask,154);assert(await page.locator('#openToyGift').isVisible());
   await page.locator('#openToyGift').click();assert.equal((await state()).mode,'reward');assert(await page.locator('#finalCat').isVisible());
   assert(await page.locator('#nextTool').isHidden());
   assert.equal(await page.locator('#finishTool').getAttribute('href'),'school-hall.html');
   await page.locator('#finishTool').click();await page.waitForURL('**/school-hall.html',{timeout:10000});
   await page.goto(BASE+file,{waitUntil:'load'});
   await page.locator('#introDog').click();
   await page.locator('#skipTool').click();assert.equal((await state()).mode,'offer');
   assert.equal(await page.locator('#roomSpeech').textContent(),'Щеночек готов!');
  }
  if(file==='school-flight.html'){
   await page.waitForFunction(()=>window.FlightState?.ready);
   await page.locator('#flightStart-0').click();
   assert.equal(await page.evaluate(()=>window.FlightState.collected),'Б');
   assert.equal(await page.locator('.lada').getAttribute('src'),'images/lada-cutout.webp');
   const assertClearLetters=async()=>{
    const label=await page.locator('#letters').boundingBox();
    const animal=await page.locator('#animal').boundingBox();
    const broom=await page.locator('#dragToken .broom').boundingBox();
    const stage=await page.locator('#flightScene').boundingBox();
    assert(label&&animal&&broom&&stage,'Flight artwork must be visible');
    assert(label.y+label.height+1<=Math.min(animal.y,broom.y),'Letter must stay above animal and broom');
    assert(label.y>=stage.y&&label.x>=stage.x&&label.x+label.width<=stage.x+stage.width,'Letters must fit inside scene');
   };
   await assertClearLetters();
   const drag=async()=>{
    const token=await page.locator('#dragToken').boundingBox();
    const step=await page.evaluate(()=>window.FlightState.step);
    const dest=await page.locator('#ringHost .node').nth(step+1).boundingBox();
    assert(token&&dest,'Rider and next letter must be visible');
    await page.mouse.move(token.x+token.width/2,token.y+token.height/2);
    await page.mouse.down();
    await page.mouse.move(dest.x+dest.width/2,dest.y+dest.height/2,{steps:14});
    await page.mouse.up();
    await page.waitForFunction(n=>window.FlightState.step===n,step+1,{timeout:5000});
    await page.waitForTimeout(500);
   };
   await drag();assert.equal(await page.evaluate(()=>window.FlightState.collected),'БР');await assertClearLetters();
   await drag();assert.equal(await page.locator('#flightResult').textContent(),'БРА');await assertClearLetters();
   assert(await page.locator('#flightResult').isVisible());
   await page.locator('button[id^="flightNext-"]').click();
   assert.equal(await page.evaluate(()=>window.FlightState.collected),'К');
   await page.locator('button[id^="flightReset-"]').click();
   assert.equal(await page.evaluate(()=>window.FlightState.collected),'Б');
  }
  if(file==='school-reading.html'){
   await page.waitForFunction(()=>document.getElementById('readingScene')?.dataset.state==='ready',{},{timeout:25000});
   assert(await page.locator('#rivalArm').isHidden());assert(await page.locator('#ladaArm').isHidden());const first=await page.locator('#readingPrompt').textContent();
   await page.waitForTimeout(350);assert(await page.locator('#rivalArm').isHidden(),'Rival must not raise hand automatically');
   await page.locator('#puhlisRival-0').click();assert(await page.locator('#rivalArm').isVisible());assert(await page.locator('#ladaArm').isHidden());assert.equal(await page.locator('#readingPrompt').textContent(),first);
   await page.locator('#puhlisNext-1').click();assert(await page.locator('#rivalArm').isHidden());assert.notEqual(await page.locator('#readingPrompt').textContent(),first);
   await page.locator('#puhlisLada-2').click();assert(await page.locator('#rivalArm').isHidden());assert(await page.locator('#ladaArm').isVisible());assert(await page.locator('#ladaArm').evaluate(i=>i.complete&&i.naturalWidth===127&&i.naturalHeight===493));await page.locator('#puhlisNext-3').click();assert(await page.locator('#ladaArm').isHidden());
   await page.locator('#puhlisSkip-4').click();await page.waitForFunction(()=>document.getElementById('readingScene')?.dataset.state==='ready'&&document.getElementById('readingScene')?.dataset.mode==='prep',{},{timeout:25000});
   await page.locator('#puhlisChoice-0-5').click();assert.equal(await page.locator('#puhlisChoice-0-6').getAttribute('data-result'),'wrong');
   await page.locator('#puhlisChoice-1-6').click();assert.equal(await page.locator('#puhlisChoice-1-7').getAttribute('data-result'),'right');
   await page.locator('#puhlisNext-7').click();await page.locator('#puhlisSkip-8').click();assert.equal(await page.locator('#readingScene').getAttribute('data-mode'),'final');assert(await page.locator('#teamArt').isHidden(),'Skipping must not unlock team reward');
   await page.locator('#puhlisRestart-9').click();assert.equal(await page.locator('#readingPrompt').textContent(),first);
   await page.locator('#puhlisSheets-10').click();await page.waitForFunction(()=>document.getElementById('readingScene')?.dataset.mode==='sheet'&&document.getElementById('readingScene')?.dataset.state==='ready',{},{timeout:25000});
   assert.equal(await page.locator('#literacyOverlay').getAttribute('data-lesson'),'1');assert(await page.locator('#literacyArt').evaluate(i=>i.complete&&i.naturalWidth===1448));
   await page.locator('#puhlisSheetPick-0-11').click();await page.locator('#puhlisSheetPick-4-12').click();assert.equal(await page.locator('.sheet-lines line').count(),1);
   await page.locator('#puhlisSheetLada-13').click();assert(await page.locator('.sheet-winner.lada').isVisible());await page.locator('#puhlisSheetNext-14').click();assert.equal(await page.locator('#literacyOverlay').getAttribute('data-task'),'2');
   await page.locator('#puhlisSheetJump-15').click();await page.waitForFunction(()=>document.getElementById('literacyOverlay')?.dataset.lesson==='2'&&document.getElementById('readingScene')?.dataset.state==='ready');
   await page.locator('#puhlisSheetJump-16').click();await page.waitForFunction(()=>document.getElementById('literacyOverlay')?.dataset.lesson==='3'&&document.getElementById('readingScene')?.dataset.state==='ready');
   await page.locator('#puhlisSheetHome-17').click();assert.equal(await page.locator('#readingScene').getAttribute('data-mode'),'class');
   await page.locator('#puhlisSheets-18').click();
   for(const [lesson,count] of [[1,5],[2,4],[3,5]]){
     await page.waitForFunction(n=>document.getElementById('readingScene')?.dataset.state==='ready'&&document.getElementById('readingScene')?.dataset.mode==='sheet'&&document.getElementById('literacyOverlay')?.dataset.lesson===String(n),lesson,{timeout:25000});
     for(let step=0;step<count;step++){
       await page.locator('#teacherTools button[id^="puhlisSheetNext-"]').click();
     }
     await page.waitForFunction(n=>document.getElementById('readingScene')?.dataset.mode==='reward'&&document.getElementById('literacyReward')?.dataset.lesson===String(n)&&!document.getElementById('rewardArt').hidden&&document.getElementById('rewardArt').naturalWidth===1672,lesson,{timeout:25000});
     assert(await page.locator('#literacyScene').isHidden());assert(await page.locator('#rewardArt').isVisible());
     assert.equal(await page.locator('#rewardArt').evaluate(i=>i.naturalHeight),941,'Every reward must be full 16:9 art');assert((await page.locator('#rewardArt').getAttribute('src')).endsWith('literacy-reward-'+lesson+'.webp?v=2'));
     await page.locator('#teacherTools button[id^="puhlisSheetNext-"]').click();
   }
   await page.waitForFunction(()=>document.getElementById('readingScene')?.dataset.mode==='prep'&&document.getElementById('readingScene')?.dataset.state==='ready',{},{timeout:25000});
   for(const answer of [1,0,2,0]){
     await page.locator('#prepChoices button[id^="puhlisChoice-'+answer+'-"]').click();
     await page.locator('#teacherTools button[id^="puhlisNext-"]').click();
   }
   await page.waitForFunction(()=>{const a=document.getElementById('teamArt');return document.getElementById('readingScene')?.dataset.mode==='final'&&a&&!a.hidden&&a.naturalWidth===1672&&a.naturalHeight===941},{},{timeout:25000});
   assert(await page.locator('#teamArt').isVisible());assert(await page.locator('#prep').isHidden());assert(await page.locator('#prepTeacher').isHidden());
   await page.locator('#teacherTools button[id^="puhlisRestart-"]').click();assert(await page.locator('#teamArt').isHidden());
  }
  await page.waitForTimeout(160);
  const state=await page.evaluate(()=>{
   const imgs=[...document.images].filter(i=>i.loading!=='lazy'&&!i.hidden&&getComputedStyle(i).display!=='none'&&i.getBoundingClientRect().width>0);
   const broken=imgs.filter(i=>i.complete&&i.naturalWidth===0).map(i=>i.currentSrc||i.src);
   const ids=[...document.querySelectorAll('[id]')].map(x=>x.id);
   return {broken,images:imgs.length,duplicates:[...new Set(ids.filter((x,i)=>ids.indexOf(x)!==i))],
    width:document.body.getBoundingClientRect().width,height:document.body.getBoundingClientRect().height};
  });
  if(errors.length)failures.push(profile+' '+file+' JavaScript: '+errors.join(' | ').slice(0,450));
  if(missing.length)failures.push(profile+' '+file+' 404: '+missing.join(', ').slice(0,450));
  if(state.broken.length)failures.push(profile+' '+file+' broken image: '+state.broken.join(', ').slice(0,450));
  if(state.duplicates.length)failures.push(profile+' '+file+' duplicate DOM ID '+state.duplicates.join(','));
  if(state.width<100||state.height<100)failures.push(profile+' '+file+' blank page');
  results.push({profile,file,images:state.images,errors:errors.length+missing.length+state.broken.length});
  views++;
 }catch(e){failures.push(profile+' '+file+' '+String(e).slice(0,450))}
 finally{await page.close()}
}
async function syncSmoke(browser,name){
 const ctx=await browser.newContext({viewport:{width:1280,height:800}});
 const page=await ctx.newPage();
 const epoch='test-epoch-123456789';
 try{
  await page.route(BASE+'__sync_harness.html',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><meta charset="utf-8"><style>iframe{width:48%;height:680px}</style><script>window.syncEvents=[];addEventListener('message',e=>{if(e.origin===location.origin&&e.data?.from==='tivvig-world')syncEvents.push(e.data)})</script><iframe id="teacher" src="remote-sync-test.html?coop=1&role=teacher&seed=${epoch}"></iframe><iframe id="student" src="remote-sync-test.html?coop=1&role=student&seed=${epoch}"></iframe>`}));
  await page.goto(BASE+'__sync_harness.html');
  const ready=()=>page.waitForFunction(()=>window.syncEvents.filter(e=>e.type==='ready').length>=2,{},{timeout:15000});
  await ready();
  const teacher=page.frameLocator('#teacher'),student=page.frameLocator('#student');
  const count=async f=>f.locator('#count').textContent();
  async function deliver(targetEpoch,ids=['teacher','student']){
   await page.evaluate(({targetEpoch,ids})=>ids.forEach(id=>document.getElementById(id).contentWindow.postMessage({from:'tivvig-parent',type:'click',value:{selector:'#starButton'},epoch:targetEpoch},location.origin)),{targetEpoch,ids});
  }
  async function waitCount(n){await page.waitForFunction(n=>['teacher','student'].every(id=>document.getElementById(id).contentDocument.getElementById('count').textContent===n+' / 5'),n,{timeout:5000});}
  await teacher.locator('#starButton').click();
  await page.waitForFunction(()=>syncEvents.some(e=>e.type==='click'));
  assert.equal(await count(teacher),'0 / 5');assert.equal(await count(student),'0 / 5');
  await deliver('wrong-epoch');await page.waitForTimeout(250);
  assert.equal(await count(teacher),'0 / 5');assert.equal(await count(student),'0 / 5');
  await deliver(epoch);await waitCount(1);
  await student.locator('#starButton').click();
  await page.waitForFunction(()=>syncEvents.filter(e=>e.type==='click').length>=2);
  assert.equal(await count(student),'1 / 5');
  await deliver(epoch);await waitCount(2);
  await page.evaluate(()=>{window.syncEvents=[];document.getElementById('student').src+='&retry=1'});
  await page.waitForFunction(()=>syncEvents.some(e=>e.type==='ready'),{},{timeout:15000});
  assert.equal(await count(student),'0 / 5');
  await deliver(epoch,['student']);await deliver(epoch,['student']);await waitCount(2);
  console.log('COOP BRIDGE PASS',name,'two iframes, both click directions, stale epoch, replay after reload (simulated server)');
 }catch(e){failures.push(name+' co-op bridge '+String(e));}
 finally{await ctx.close()}
}
async function batch(browser,profile,config,subset=pages){
 const ctx=await browser.newContext({...config,reducedMotion:'reduce'});
 for(let i=0;i<subset.length;i+=4)await Promise.all(subset.slice(i,i+4).map(p=>testOne(ctx,p,profile)));
 await ctx.close();
}
try{
 staticAudit();await ready();
 for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
  const browser=await engine.launch({headless:true});
  try{
   await syncSmoke(browser,name);
   await batch(browser,name+' desktop',{viewport:{width:1280,height:800}});
   await batch(browser,name+' tablet',{viewport:{width:1024,height:768},hasTouch:true,isMobile:true});
   await batch(browser,name+' phone',{viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  }finally{await browser.close()}
 }
}finally{server.kill()}
const unique=[...new Set(failures)];
console.log('FULL SITE AUDIT:',pages.length,'pages;',views,'browser views;',unique.length,'failures');
results.forEach(x=>{if(x.errors)console.log('IMAGE/JS',x.profile,x.file,x.errors)});
unique.forEach(e=>console.error('FAIL '+e));
fs.writeFileSync('tivvig-audit-results.json',JSON.stringify({time:new Date().toISOString(),pages:pages.length,views,errors:unique,results},null,2));
if(unique.length)process.exitCode=1;
