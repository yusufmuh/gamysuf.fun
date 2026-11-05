'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
let chromium;try{({chromium}=require('playwright'));}catch{({chromium}=require(path.join(process.env.APPDATA,'npm/node_modules/playwright')));}
process.env.GAMYSUF_AUTOSTART='0';
const {createHub}=require('../hub/server.cjs');
const out=path.resolve(__dirname,'../artifacts/qa-v94-mounted');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'sling-mounted94-')),hub=await createHub({dataDir,local:true,adminPin:'246810'});let browser;
 const report={pass:false,at:new Date().toISOString(),dataDir,local:true,mounted:'/g/sling/',domClassEdits:false,cssInjection:false,checks:[],errors:[],httpErrors:[],posts:[]};
 try{
  browser=await chromium.launch({channel:'chrome',headless:true});
  for(const [width,height] of [[1449,851],[900,390],[390,844]]){
   const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
   page.on('pageerror',error=>report.errors.push({width,height,error:error.message}));page.on('response',response=>{if(response.status()>=400)report.httpErrors.push({width,height,status:response.status(),url:response.url()});});
   await page.route('**/*',route=>{if(route.request().method()==='POST'){report.posts.push(route.request().url());return route.abort('blockedbyclient');}return route.continue();});
   await page.goto(hub.origin+'/g/sling/',{waitUntil:'domcontentloaded'});await page.locator('#heroExpand').waitFor();await page.locator('#gmyGamebar').waitFor({state:'attached'});
   await page.waitForFunction(()=>[...document.querySelectorAll('.hero-film')].every(v=>v.readyState>=3&&!v.paused));const before=await page.locator('.hero-film').evaluateAll(v=>v.map(v=>v.currentTime));await page.waitForTimeout(750);
   const progress=await page.locator('.hero-film').evaluateAll(v=>v.map(v=>({time:v.currentTime,visible:getComputedStyle(v).display!=='none',width:v.videoWidth,height:v.videoHeight})));progress.forEach((v,i)=>{assert.ok(v.time>before[i]+.2);assert.equal(v.visible,true);assert.equal(v.width,1080);assert.equal(v.height,1920);});
   const videos=await page.locator('.hero-triptych video').evaluateAll(elements=>elements.map(video=>({src:video.currentSrc||video.src,ready:video.readyState})));assert.equal(videos.length,3);assert.equal(new Set(videos.map(video=>video.src)).size,3);for(const video of videos)assert.ok(video.src.includes('/g/sling/assets/'));
   const targets=await page.locator('.hero-utility-dock button,.hero-utility-dock a').evaluateAll(elements=>elements.map(element=>{const b=element.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return {id:element.id,label:element.getAttribute('aria-label'),x:b.x,y:b.y,width:b.width,height:b.height,hit:element===hit||element.contains(hit)};}));assert.ok(targets.length>=4);for(const target of targets)assert.ok(target.hit&&target.x>=0&&target.y>=0&&target.x+target.width<=width&&target.y+target.height<=height,JSON.stringify(target));
   await page.screenshot({path:path.join(out,`${width}x${height}-home.png`)});report.checks.push({width,height,name:'three mounted videos and unobscured dock',videos,targets});
   await page.locator('#heroExpand').click();
   for(const [name,selector] of [['gallery','.fan-preview-gallery'],['prizes','.prize-preview']]){
    await page.locator(selector+' h2').scrollIntoViewIfNeeded();const bounds=await page.locator(selector+' h2').evaluate(element=>{const range=document.createRange();range.selectNodeContents(element);const r=range.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,text:element.textContent};});assert.ok(bounds.left>=20&&bounds.right<=width-20&&bounds.top>=0&&bounds.bottom<=height,JSON.stringify(bounds));assert.equal(await page.locator('#app').evaluate(element=>element.scrollWidth>element.clientWidth+1),false);
    await page.screenshot({path:path.join(out,`${width}x${height}-${name}.png`)});report.checks.push({width,height,name:name+' heading readable within safe margins',bounds});
    if(name==='gallery')for(const selector of ['[data-moment-previous]','[data-moment-next]','[data-moment-pause]']){await page.locator(selector).scrollIntoViewIfNeeded();await page.locator(selector).click();}
   }
   const css=await page.locator('link[rel=stylesheet]').evaluateAll(elements=>elements.map(element=>element.href));assert.ok(css.some(url=>url.includes('/g/sling/home-v94.css')));assert.ok(css.some(url=>url.includes('/hub/')));report.checks.push({width,height,name:'gateway styles and mounted v94 stylesheet loaded',css});await page.close();
  }
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.httpErrors,[]);assert.deepEqual(report.posts,[]);report.pass=true;
 }finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));await browser?.close();await hub.close();}
 console.log(JSON.stringify({pass:report.pass,checks:report.checks.length,errors:report.errors,httpErrors:report.httpErrors,posts:report.posts,out},null,2));
})().catch(error=>{console.error(error);process.exitCode=1;});
