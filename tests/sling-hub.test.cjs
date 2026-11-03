'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),http=require('node:http'),{randomUUID}=require('node:crypto');
process.env.GAMYSUF_AUTOSTART='0';
const {GAMES}=require('../hub/registry.cjs'),{SOURCES}=require('../scripts/sync-games.cjs'),{createHub}=require('../hub/server.cjs');
const sling=GAMES.find(game=>game.slug==='sling');
async function setup(t,options={}){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sling-hub-test-'));const hub=await createHub({dataDir:dir,adminPin:'246810',...options});t.after(async()=>{await hub.close();const full=fs.realpathSync(dir);assert.ok(full.startsWith(fs.realpathSync(os.tmpdir())+path.sep));fs.rmSync(full,{recursive:true,force:true,maxRetries:5,retryDelay:50});});return hub;}
function call(hub,route,{body,visitor='a'.repeat(32),extra={}}={}){
 const payload=body===undefined?null:JSON.stringify(body),headers={host:'gamysuf.fun',cookie:'gamysuf_vid='+visitor};if(payload)Object.assign(headers,{'content-type':'application/json','content-length':Buffer.byteLength(payload),origin:'https://gamysuf.fun'});Object.assign(headers,extra);
 return new Promise((resolve,reject)=>{const req=http.request({agent:false,host:'127.0.0.1',port:hub.server.address().port,path:route,method:payload?'POST':'GET',headers},res=>{const chunks=[];res.on('data',chunk=>chunks.push(chunk));res.on('end',()=>{const bytes=Buffer.concat(chunks),text=bytes.toString();let json;try{json=JSON.parse(text);}catch{}resolve({status:res.statusCode,headers:res.headers,bytes,text,json});});});req.on('error',reject);req.end(payload||undefined);});
}
test('Sling registry exposes all three activities and a source mapping',()=>{assert.equal(SOURCES.sling,'08 bipy-angrybird');assert.equal(sling.title,'Bipy Bloom Festival');assert.equal(sling.cover,'/hub/assets/covers/sling-bloom.webp');assert.equal(sling.admin.path,'admin.html');assert.match(sling.mechanic,/Sling.*Roulette.*Pilih/);assert.deepEqual(sling.resultRoutes,['/api/game/claim','/api/fanservice']);});
test('Sling mount prefixes every root CSS, app worker, images and registration QR',async t=>{
 const hub=await setup(t),page=await call(hub,'/g/sling/');assert.equal(page.status,200);assert.match(page.text,/\/hub\/js\/inject\.js/);
 const styles=[...page.text.matchAll(/href="([^"]+\.css[^\"]*)"/g)].map(match=>match[1]);assert.ok(styles.length>=8);for(const href of styles){assert.ok(href.startsWith('/g/sling/')||href.startsWith('/hub/'),href);assert.equal((await call(hub,href)).status,200);}
 assert.match(page.text,/src="\/g\/sling\/js\/client\.js/);
 const client=await call(hub,'/g/sling/js/client.js');assert.equal(client.status,200);assert.match(client.text,/\/g\/sling\/api\/game\/start/);assert.match(client.text,/\/g\/sling\/js\/aim-worker\.js/);
 assert.match(client.text,/https:\/\/beautypediaofc\.onelink\.me\/hebt\/9fer7r7y/);assert.match(client.text,/\/g\/sling\/assets\/brand\/bpedia-app-qr\.png/);
 const qr=await call(hub,'/g/sling/assets/brand/bpedia-app-qr.png');assert.equal(qr.status,200);assert.equal(qr.headers['content-type'],'image/png');assert.deepEqual(qr.bytes.subarray(0,8),Buffer.from([137,80,78,71,13,10,26,10]));
 const catalog=(await call(hub,'/hub-api/catalog')).json,entry=catalog.games.find(game=>game.slug==='sling');assert.equal(entry.url,'/g/sling/');assert.equal(entry.cards,22);assert.match(entry.description,/demo/i);
});
test('two distinct fan tickets gain separate album/XP results; retry is idempotent and visitor-isolated',async t=>{
 const hub=await setup(t),mount=hub.mounts.get('sling'),original=structuredClone(mount.app.engine.state),before=(await call(hub,'/hub-api/me')).json;
 const body={kind:'pick',hostId:'zoro',fanId:'offering',demo:true,alternative:false,requestId:randomUUID()},first=await call(hub,'/g/sling/api/fanservice',{body});assert.equal(first.status,200);assert.equal(first.json.demo,true);assert.equal(first.json.id,first.json.ticket.id);
 const second=await call(hub,'/g/sling/api/fanservice',{body:{...body,hostId:'sanji',fanId:'pat',requestId:randomUUID()}});assert.equal(second.status,200);assert.notEqual(first.json.id,second.json.id);
 const after=(await call(hub,'/hub-api/me')).json;assert.equal(after.playsByGame.sling,(before.playsByGame.sling||0)+2);assert.ok(after.xp>before.xp);
 assert.equal((await call(hub,'/g/sling/api/fanservice',{body})).json.id,first.json.id);const retried=(await call(hub,'/hub-api/me')).json;assert.equal(retried.xp,after.xp);assert.equal(retried.playsByGame.sling,after.playsByGame.sling);
 const other=await call(hub,'/g/sling/api/fanservice',{body,visitor:'b'.repeat(32)});assert.equal(other.status,200);assert.notEqual(other.json.id,first.json.id);
 const album=(await call(hub,'/hub-api/album')).json.games.find(game=>game.slug==='sling');const owned=album.cards.filter(card=>card.owned);assert.equal(owned.length,2);for(const card of owned)assert.equal((await call(hub,card.image)).status,200);
 assert.equal((await call(hub,'/hub-api/me',{visitor:'c'.repeat(32)})).json.playsByGame.sling,undefined);assert.deepEqual(mount.app.engine.state,original);
});
test('mounted arena validates structural replay, claims its server-selected prize once and rejects foreign sessions',async t=>{
 const hub=await setup(t),original=structuredClone(hub.mounts.get('sling').app.engine.state),start=await call(hub,'/g/sling/api/game/start',{body:{level:0,demo:true}});assert.equal(start.status,200);const s=start.json;assert.equal(s.rulesVersion,4);
 assert.equal((await call(hub,'/g/sling/api/game/finish',{body:{id:s.id,shots:[]},visitor:'b'.repeat(32)})).status,400);
 const {Battle}=require('../games/sling/dist/simulation.cjs'),{findAutoShot}=require('../games/sling/dist/auto.cjs'),battle=new Battle(0,s.hero,s.crew),shots=[];
 while(!battle.finished){const shot=findAutoShot(0,s.crew,shots);shots.push(shot);battle.launch(shot);while(battle.active)battle.step();}
 const finish=await call(hub,'/g/sling/api/game/finish',{body:{id:s.id,shots,score:999999999,collected:[0,1,2]}});assert.equal(finish.status,200);assert.equal(finish.json.score,battle.finalScore);assert.equal(finish.json.destructionRatio,battle.destructionRatio);assert.equal(finish.json.structuralTotal,battle.structuralTotal);assert.deepEqual(finish.json.collected,battle.collected);assert.ok(finish.json.products.length>0);
 const body={id:s.id,productId:finish.json.products[0].id},claim=await call(hub,'/g/sling/api/game/claim',{body});assert.equal(claim.status,200);assert.equal(claim.json.demo,true);assert.equal(claim.json.ticket.kind,'product');assert.equal(claim.json.id,claim.json.ticket.id);
 const me=(await call(hub,'/hub-api/me')).json;assert.equal(me.playsByGame.sling,1);assert.equal((await call(hub,'/g/sling/api/game/claim',{body})).json.id,claim.json.id);assert.equal((await call(hub,'/hub-api/me')).json.xp,me.xp);
 const album=(await call(hub,'/hub-api/album')).json.games.find(game=>game.slug==='sling');assert.equal(album.cards.find(card=>card.key==='sling:'+body.productId).owned,true);assert.deepEqual(hub.mounts.get('sling').app.engine.state,original);battle.dispose();
});
test('Sling mount exposes no local admin, booth activation or live rewards',async t=>{
 const hub=await setup(t);for(const route of ['admin.html','js/admin.js','api/admin/session','api/admin/state','api/admin/export'])assert.equal((await call(hub,'/g/sling/'+route)).status,403);
 assert.equal((await call(hub,'/g/sling/api/admin/booth',{body:{enabled:true}})).status,403);assert.equal((await call(hub,'/g/sling/api/game/start',{body:{level:0,demo:false}})).status,403);
 assert.equal((await call(hub,'/g/sling/api/fanservice',{body:{kind:'pick',hostId:'zoro',fanId:'offering',demo:false,requestId:randomUUID()}})).status,403);
 const catalog=(await call(hub,'/g/sling/api/catalog')).json;assert.equal(catalog.booth,false);assert.equal(catalog.publicDemo,true);
});

test('hosted Sling scopes the operator login, serves XLSX and locks sales while the Sheet credential is absent',async t=>{
 const hub=await setup(t,{slingOrigin:'https://gamysuf.fun'});
 const base='/g/sling',get=(route,options)=>call(hub,base+route,options);
 assert.equal((await get('/admin.html')).status,200);
 assert.equal((await get('/api/admin/state')).status,401);
 assert.equal((await get('/api/admin/config',{body:{}})).status,401);
 assert.equal((await get('/api/admin/login',{body:{pin:'4321'}})).status,401);
 assert.equal((await get('/api/admin/login',{body:{pin:'0000'},extra:{origin:'https://unrelated.test'}})).status,403);
 const login=await get('/api/admin/login',{body:{pin:'0000'}});
 assert.equal(login.status,200);
 const session=login.headers['set-cookie'].find(row=>row.startsWith('bipy_admin='));
 assert.match(session,/Path=\/g\/sling\//);
 assert.match(session,/HttpOnly/);assert.match(session,/Secure/);
 const extra={cookie:'gamysuf_vid='+'a'.repeat(32)+'; '+session.split(';')[0]};
 const state=await get('/api/admin/state',{extra});
 assert.equal(state.status,200);assert.equal(state.json.sync.ready,false);
 const xlsx=await get('/api/admin/history.xlsx',{extra});
 assert.equal(xlsx.status,200);assert.equal(xlsx.bytes.subarray(0,2).toString(),'PK');
 assert.equal((await get('/api/game/start',{body:{demo:true,level:0}})).status,200);
 assert.equal((await get('/api/admin/authorize',{extra,body:{receiptId:'FIXTURE-ONLY',amount:50000,mode:'product'}})).status,503);
 assert.equal((await get('/api/admin/state',{extra})).json.purchases.length,0);
 assert.equal((await get('/api/catalog',{extra:{host:'unknown.example'}})).status,403);
});
