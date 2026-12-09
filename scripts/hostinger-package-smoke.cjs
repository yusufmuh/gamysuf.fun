'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process'),{unzipSync}=require('fflate');
const root=path.join(__dirname,'..'),version=require('../package.json').version,zipPath=path.join(root,'release',`Gamysuf-Arcade-${version}-Hostinger.zip`);
async function main(){
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'gamysuf-package-')),appDir=path.join(temp,'app'),checks=[];let hub;
 fs.mkdirSync(appDir,{recursive:true});
 try{
  const zip=fs.readFileSync(zipPath),entries=unzipSync(zip);
  for(const [file,bytes] of Object.entries(entries)){
   const target=path.resolve(appDir,file);assert.ok(target.startsWith(path.resolve(appDir)+path.sep),'ZIP entry must stay inside extracted application');
   if(file.endsWith('/')){fs.mkdirSync(target,{recursive:true});continue;}
   fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,bytes);
  }
  assert.equal(JSON.parse(fs.readFileSync(path.join(appDir,'package.json'),'utf8')).version,version);
  const npmCi='npm ci --omit=dev --ignore-scripts --no-audit --no-fund';
  if(process.platform==='win32')execFileSync(process.env.ComSpec||'cmd.exe',['/d','/c',npmCi],{cwd:appDir,stdio:'pipe'});
  else execFileSync('sh',['-c',npmCi],{cwd:appDir,stdio:'pipe'});
  checks.push('exact ZIP extracts safely and installs its production dependencies in an isolated directory');
  process.env.GAMYSUF_AUTOSTART='0';const {createHub}=require(path.join(appDir,'hub','server.cjs'));
  hub=await createHub({dataDir:path.join(temp,'data'),adminPin:'246810',heartPin:'1234',local:true});
  async function get(route,headers={}){const response=await fetch(hub.origin+route,{headers});assert.ok(response.ok,`${route}: HTTP ${response.status}`);return response;}
  const catalog=await (await get('/hub-api/catalog')).json();assert.equal(catalog.version,version);assert.equal(catalog.games.length,8);
  for(const route of ['/','/market-in','/g/spin/','/g/nyapit/','/g/drop/','/g/gacha/','/g/heart/','/g/domain/','/g/sling/','/g/flash-goal/'])assert.match(await (await get(route)).text(),/<html/i);
  checks.push('hub, event page and all eight mounted games boot from the packaged application');
  const goal=await (await get('/g/flash-goal/api/state')).json();assert.equal(goal.version,'3.3.1');assert.equal(goal.prizes.length,8);assert.equal(goal.settings.mode,'demo');assert.equal(goal.settings.odds.utamaMax,10);assert.equal(goal.settings.odds.spesialMax,40);
  for(const glb of ['bipy-striker.glb','bipy-keeper.glb','crowd-fans.glb']){const model=await get('/g/flash-goal/assets/models/'+glb);assert.match(model.headers.get('content-type'),/model\/gltf-binary/);assert.equal(Buffer.from(await model.arrayBuffer()).readUInt32LE(0),0x46546c67);}
  for(const file of ['assets/voice/com-flash-1.mp3','assets/voice/prize-voucher-500k.mp3','assets/voice/prize-cermin-lipat.mp3','assets/voice/prize-sisir.mp3','assets/voice/prize-salsa-vinylash.mp3','assets/voice/prize-salsa-eyebrow.mp3','assets/products/cermin-lipat-3d.webp','assets/products/sisir.webp','assets/products/salsa-vinylash.webp','assets/products/salsa-eyebrow-ash.webp','assets/audio/bpedia-festival-bgm.mp3','assets/ui/heart.svg','js/vendor/three.min.js'])assert.ok((await (await get('/g/flash-goal/'+file)).arrayBuffer()).byteLength>0);
  {const vid=await get('/g/flash-goal/assets/video/flash-goal-intro.mp4',{Range:'bytes=0-255'});assert.equal(vid.status,206);assert.equal((await vid.arrayBuffer()).byteLength,256);}
  assert.equal((await fetch(hub.origin+'/g/flash-goal/api/admin/sheet/script')).status,401);
  assert.equal((await fetch(hub.origin+'/g/flash-goal/api/admin/export.xlsx')).status,401);
  {const lg=await fetch(hub.origin+'/g/flash-goal/api/login',{method:'POST',headers:{Origin:hub.origin,'Content-Type':'application/json','x-flashgoal-client':'web'},body:JSON.stringify({pin:'246810'})});assert.equal(lg.status,200);const fgCk=lg.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ');const sg=await (await get('/g/flash-goal/api/state',{Cookie:fgCk})).json();assert.equal(sg.staff,true);assert.equal(sg.settings.mode,'live');}
  checks.push('Flash Goal 3.3 catalog (BPFOLKA 10/40/50 + Cermin + Sisir + Salsa), Sheet1/Sheet2 split, neural voices, WebPs, and locked admin survive packaging');
  const sling=await (await get('/g/sling/api/catalog')).json();assert.equal(sling.publicDemo,true);assert.equal(sling.booth,false);
  for(const file of ['style.css','home-v5.css','fan-v5.css','js/client.js','js/aim-worker.js','assets/brand/bpedia-app-qr.png','assets/original-bipy/bloom-garden.webp','assets/original-bipy/bipy-heads-v8.png'])assert.ok((await (await get('/g/sling/'+file)).arrayBuffer()).byteLength>0);
  const slingClient=(await (await get('/g/sling/js/client.js')).text());for(const match of slingClient.matchAll(/['"]\.\/(chunks\/[^'"]+\.js)['"]/g))assert.ok((await (await get('/g/sling/js/'+match[1])).text()).length>0);
  for(const file of ['device-v9.css','assets/brand/bpedia-wordmark-pink.png','assets/original-bipy/bipy-heads-v9.webp','assets/event/bpedia-market-in-v9.mp4'])assert.ok((await (await get('/g/sling/'+file)).arrayBuffer()).byteLength>0);
  for(const file of ['home-v94.css','arena-v94.css','assets/arena-v94/valley.webp','assets/arena-v94/starlight.webp','assets/event/hero-v94-DeeceNOS5gV.mp4','assets/event/hero-v94-DeZLw9BhZWP.mp4','assets/event/hero-v94-Debwjh9hCtH.mp4','assets/event/hero-v94-hd-DeeceNOS5gV.mp4','assets/event/hero-v94-hd-DeZLw9BhZWP.mp4','assets/event/hero-v94-hd-Debwjh9hCtH.mp4','home-v93.css','chooser-v93.css','assets/audio/zoro-intro-v93.mp3','assets/audio/sanji-intro-v93.mp3','assets/event/hero-v93-DeeceNOS5gV.mp4','assets/event/hero-v93-DeZLw9BhZWP.mp4','assets/event/hero-v93-Debwjh9hCtH.mp4','home-v92.css','arena-v92.css','sections-v92.css','home-v91.css','arena-v91.css','fan-v91.css','polish-v91.css','assets/ui-v91/bipy-loading-star.webp','assets/ui-v91/bipy-team.webp','assets/event/hero-v91-DeeceNOS5gV.mp4','assets/event/hero-v91-DeZLw9BhZWP.mp4','assets/event/hero-v91-Debwjh9hCtH.mp4'])assert.ok((await (await get('/g/sling/'+file)).arrayBuffer()).byteLength>0);
  for(const file of ['assets/audio/zoro-intro-v93.mp3','assets/audio/sanji-intro-v93.mp3','assets/event/hero-v93-DeeceNOS5gV.mp4']){const r=await get('/g/sling/'+file,{Range:'bytes=10-137'});assert.equal(r.status,206);assert.equal((await r.arrayBuffer()).byteLength,128);assert.match(r.headers.get('content-range'),/^bytes 10-137\//);}
  const apkPath='downloads/Bipy-Sling-9.0.0-Android.apk',apk=await get('/g/sling/'+apkPath);assert.equal(apk.headers.get('content-type'),'application/vnd.android.package-archive');const apkBytes=Buffer.from(await apk.arrayBuffer());assert.equal(crypto.createHash('sha256').update(apkBytes).digest('hex'),crypto.createHash('sha256').update(entries['games/sling/public/'+apkPath]).digest('hex'));const apkEntries=unzipSync(apkBytes);assert.ok(apkEntries['AndroidManifest.xml']&&apkEntries['classes.dex']);
  checks.push('Sling Android APK, lazy modules, pink master, optimized atlas and official event montage survive packaging');
  assert.equal((await fetch(hub.origin+'/g/sling/api/admin/state')).status,403);
  checks.push('Sling QR, rewritten styles, worker, original garden and Bipy atlas and demo-only APIs survive packaging');
  const domain=await (await get('/g/domain/api/state')).json();assert.equal(domain.hosts.length,2);assert.equal(domain.rewards.length,27);assert.equal(domain.settings.mode,'demo');
  for(const id of ['gojo','geto','yuji','megumi','nobara','sukuna','yuta','maki','toge','panda','nanami','toji','kenjaku']){const response=await get('/g/domain/assets/models/'+id+'.glb');assert.match(response.headers.get('content-type'),/model\/gltf-binary/);const bytes=Buffer.from(await response.arrayBuffer());assert.equal(bytes.readUInt32LE(0),0x46546c67);}
  for(const file of ['bpedia-owner-bgm.mp3','bpedia-owner-jingle.mp3','bpedia-owner-intro.mp3']){const response=await get('/g/domain/assets/audio/'+file,{Range:'bytes=0-255'});assert.equal(response.status,206);assert.equal((await response.arrayBuffer()).byteLength,256);}
  checks.push('Domain demo catalog, 13 embedded GLB actors and owner audio ranges survive packaging');
  const html=await (await get('/g/heart/')).text();assert.ok(html.includes('Grand Line'));assert.ok(!html.includes('id="prepDialog"'));
  assert.ok((await (await get('/g/heart/css/game.css')).text()).includes('/g/heart/assets/fonts/'));
  const poster=await get('/g/heart/assets/video/grand-line-promo-poster.webp');assert.match(poster.headers.get('content-type'),/image\/webp/);assert.equal((await poster.arrayBuffer()).byteLength,32102);
  const state=await (await get('/g/heart/api/state')).json();assert.equal(state.cards.length,14);
  for(const card of state.cards){const art=await get(card.image);assert.match(art.headers.get('content-type'),/image\/webp/);assert.ok((await art.arrayBuffer()).byteLength>10000);}
  for(const route of [...state.cards.map(card=>card.video),'/g/heart/assets/video/bipy-princess-rivalry-gemini.mp4','/g/heart/assets/video/heart-parade-bipy-promo.mp4','/g/heart/assets/video/moments/zoro-hug-gemini.mp4','/g/heart/assets/video/moments/sanji-vow-gemini.mp4','/g/heart/assets/audio/bpedia-home-suite.mp3']){
   const response=await get(route,{Range:'bytes=0-255'});assert.equal(response.status,206);assert.equal((await response.arrayBuffer()).byteLength,256);
  }
  checks.push('14 artworks, new poster, rewritten font paths, video/audio MIME and byte ranges survive packaging');
  const voices=await (await get('/g/heart/assets/audio/results/manifest.json')).json();assert.equal(voices.items.length,14);
  for(const voice of voices.items){const response=await get(voice.path);assert.match(response.headers.get('content-type'),/audio\/mpeg/);const bytes=Buffer.from(await response.arrayBuffer());assert.equal(bytes.length,voice.bytes);assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),voice.sha256);}
  checks.push('all fourteen result announcements preserve exact manifest hashes and playable MP3 MIME');
  assert.ok(html.includes('stickerGalleryDialog')&&html.includes('bpedia-tokens.css?v=2.7.1')&&!html.includes('id="ticketBox"')&&!html.includes('home-music'));
  const stickers=await (await get('/g/heart/assets/stickers/manifest.json')).json();assert.equal(stickers.items.length,50);
  for(const item of stickers.items){const response=await get(item.image);assert.match(response.headers.get('content-type'),/image\/webp/);assert.equal(crypto.createHash('sha256').update(Buffer.from(await response.arrayBuffer())).digest('hex'),item.sha256);}
  for(const card of state.cards)assert.ok(stickers.items.some(item=>item.image===card.stickerImage&&item.hostId===card.hostId));
  checks.push('all fifty sticker/dealer assets preserve exact manifest hashes; fourteen previews use matching characters; both Bpedia themes ship');
  let cookies='';
  async function post(route,data){const response=await fetch(hub.origin+route,{method:'POST',headers:{Origin:hub.origin,'Content-Type':'application/json','x-bpedia-client':'heartparade',Cookie:cookies},body:JSON.stringify(data)});assert.equal(response.status,200,route);const received=response.headers.getSetCookie();if(received.length)cookies=received.map(cookie=>cookie.split(';')[0]).join('; ');return response.json();}
  await post('/g/heart/api/login',{pin:'1234'});await post('/g/heart/api/mode',{mode:'live'});
  const result=await post('/g/heart/api/play',{requestId:crypto.randomUUID(),host:'sanji',pick:'hug',purchaseAmount:150000,verified:true,comfort:'no-touch',recording:false,consent:false});
  assert.match(result.id,/^HP-/);assert.equal(result.card.id,'sanji-hug');assert.equal(result.demo,false);assert.equal(result.consent,false);
  assert.equal(result.purchaseAmount,150000);assert.equal(result.purchaseMinimum,150000);
  const acknowledged=await post('/g/heart/api/result',{id:result.id});assert.equal(acknowledged.pending,null);
  checks.push('staff authentication, recorded mode, safe direct draw and acknowledgement work in the extracted release');
  const report={version,zip:zipPath,files:Object.keys(entries).length,bytes:zip.length,sha256:crypto.createHash('sha256').update(zip).digest('hex'),checks};
  fs.mkdirSync(path.join(root,'artifacts','package'),{recursive:true});fs.writeFileSync(path.join(root,'artifacts','package',`smoke-${version}.json`),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
 }finally{if(hub)await hub.close();assert.ok(path.resolve(temp).startsWith(path.resolve(os.tmpdir())+path.sep));fs.rmSync(temp,{recursive:true,force:true});}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
