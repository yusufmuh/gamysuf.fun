'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const http=require('node:http');
const {Engine,MemoryStore,defaultState,FLASH_PERIOD}=require('../games/flash-goal/core/engine.cjs');
const {createHub}=require('../hub/server.cjs');
const {GAMES,EVENTS}=require('../hub/registry.cjs');

/* Titik bidik di tengah zona: kolom 0..2 kiri→kanan, baris 0 bawah, 1 atas. */
const aimAt=zone=>({x:[-0.66,0,0.66][zone%3],y:zone>=3?0.75:0.25,power:0.8});
let counter=0;
const rid=prefix=>`${prefix}-${String(++counter).padStart(6,'0')}`;
function engine({rng=Math.random,start=Date.parse('2026-12-10T03:00:00Z')}={}){
 let clock=start;
 const e=new Engine(new MemoryStore(defaultState()),{rng,now:()=>clock});
 e.tick=ms=>{clock+=ms;};
 return e;
}
/* Main penuh: strategi 'flash' selalu menendang ke zona FLASH yang menyala
   (pasti gol), 'miss' selalu menendang keluar gawang. */
function playAll(e,{official=false,order,strategy='flash'}={}){
 const started=e.start(rid('start'),{official,order});
 let reply,next=started.next;
 while(!reply?.done){
  const aim=strategy==='flash'?{...aimAt(next.flash.seq[0]),flashMs:10}:{x:1.6,y:0.5,power:0.8,flashMs:10};
  reply=e.shoot(rid('shot'),started.sessionId,aim);
  next=reply.next;
 }
 return {started,reply};
}
const ORDER={number:'BP-2612-0001',amount:75000,nonCod:true};

test('Flash Goal: zona FLASH yang menyala selalu gol, dan hasil demo tidak menyentuh stok',()=>{
 const e=engine();
 const before=structuredClone(e.state.prizes);
 const {started,reply}=playAll(e);
 assert.equal(started.demo,true);assert.equal(started.total,3);
 assert.equal(reply.goals,3);assert.equal(reply.flashGoals,3);
 assert.match(reply.result.id,/^DEMO-[A-Z2-9]{6}$/);
 assert.equal(reply.result.prize.id,'voucher-100k','3 gol = kelas hadiah tertinggi');
 assert.deepEqual(e.state.prizes,before);
 assert.equal(e.state.history.length,0);
 assert.equal(e.view().pending,null,'tidak ada permainan berjalan setelah selesai');
});

test('Flash Goal: browser tidak bisa mengklaim zona yang belum menyala',()=>{
 const e=engine({rng:()=>0.99});
 const {sessionId,next}=e.start(rid('start'));
 const seq=next.flash.seq;
 const later=seq.findIndex((zone,index)=>index>1&&zone!==seq[0]);
 assert.ok(later>1);
 // Server baru berjalan 0 ms; klaim waktu 900·k ms dibatasi ke 800 ms (fase gelap).
 const reply=e.shoot(rid('shot'),sessionId,{...aimAt(seq[later]),flashMs:later*FLASH_PERIOD+10});
 assert.equal(reply.shot.flash,false);
 assert.equal(reply.shot.lit,null);
});

test('Flash Goal: tendangan keluar gawang tidak pernah gol; aturan min1 tanpa gol tanpa hadiah',()=>{
 const e=engine();
 e.updateSettings({rule:'min1'});
 const {reply}=playAll(e,{strategy:'miss'});
 assert.equal(reply.goals,0);
 assert.ok(reply.result.prize===null);
 assert.match(reply.result.reason,/minimal satu gol/);
 const tier=engine();
 const zero=playAll(tier,{strategy:'miss'}).reply;
 assert.equal(zero.result.prize.minGoals,0,'aturan kelas: tanpa gol dapat kelas terendah');
});

test('Flash Goal: main resmi wajib mode resmi, non-COD, minimal belanja, dan satu nomor pesanan sekali',()=>{
 const e=engine();
 assert.throws(()=>e.start(rid('start'),{official:true,order:ORDER}),/Mode resmi belum aktif/);
 e.updateSettings({mode:'live'});
 assert.throws(()=>e.start(rid('start'),{official:true,order:{...ORDER,nonCod:false}}),/COD tidak berhak/);
 assert.throws(()=>e.start(rid('start'),{official:true,order:{...ORDER,amount:49999}}),/minimal/);
 assert.throws(()=>e.start(rid('start'),{official:true,order:{...ORDER,number:'x'}}),/nomor pesanan/);
 const stock=e.state.prizes.find(prize=>prize.id==='voucher-100k').stock;
 const {reply}=playAll(e,{official:true,order:ORDER});
 assert.equal(reply.demo,false);
 assert.match(reply.result.id,/^FG-[A-Z2-9]{6}$/);
 assert.equal(e.state.prizes.find(prize=>prize.id==='voucher-100k').stock,stock-1);
 assert.equal(e.state.history.length,1);
 assert.equal(e.state.history[0].order.number,ORDER.number);
 assert.throws(()=>e.start(rid('start'),{official:true,order:{...ORDER,number:'bp-2612-0001'}}),/sudah dipakai/);
 const csv=e.historyCsv();
 assert.ok(csv.includes(ORDER.number));assert.ok(csv.includes(reply.result.id));
});

test('Flash Goal: retry requestId mengembalikan jawaban yang sama tanpa tendangan ganda',()=>{
 const e=engine();
 const started=e.start('start-retry-0001');
 assert.deepEqual(e.start('start-retry-0001'),started);
 const aim={...aimAt(started.next.flash.seq[0]),flashMs:10};
 const first=e.shoot('shot-retry-0001',started.sessionId,aim);
 assert.deepEqual(e.shoot('shot-retry-0001',started.sessionId,aim),first);
 assert.equal(first.shot.index,0);
 assert.equal(e.view().pending.playing,1,'permainan berjalan menahan pembaruan mesin demo pengunjung');
 assert.throws(()=>e.shoot('bad',started.sessionId,aim),/requestId/);
});

test('Flash Goal: data hadiah dari panel petugas divalidasi dan formula CSV dinetralkan',()=>{
 const e=engine();
 assert.throws(()=>e.updatePrizes([]),/1–30/);
 assert.throws(()=>e.updatePrizes([{name:'Hadiah A',minGoals:9,stock:1}]),/Minimal gol/);
 assert.throws(()=>e.updatePrizes([{name:'Voucher',minGoals:1,stock:-1}]),/Stok/);
 e.updatePrizes([{name:'=HYPERLINK("x")',kind:'voucher',minGoals:0,stock:3,image:'/assets/prizes/../../server.cjs'}]);
 assert.equal(e.state.prizes[0].image,'/assets/prizes/voucher-25.webp','gambar di luar daftar diganti bawaan');
 e.updateSettings({mode:'live'});
 playAll(e,{official:true,order:{...ORDER,number:'=CMD|calc'}});
 const csv=e.historyCsv();
 assert.ok(!/(^|,)=/m.test(csv),'sel CSV tidak diawali tanda sama dengan');
 assert.throws(()=>e.updateSettings({shots:4}),/3 atau 5/);
 assert.throws(()=>e.updateSettings({keeper:'dewa'}),/Tingkat kiper/);
});

/* ── Lewat hub Gamysuf ───────────────────────────── */
const HOST='gamysuf.fun';
async function hubFor(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'flash-goal-hub-'));
 const hub=await createHub({dataDir:dir,adminPin:'246810'});
 t.after(async()=>{await hub.close();fs.rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:50});});
 return hub;
}
function call(hub,route,{body,visitor='c'.repeat(32),cookie='',client='web'}={}){
 const payload=body===undefined?null:JSON.stringify(body);
 const headers={host:HOST,cookie:[`gamysuf_vid=${visitor}`,cookie].filter(Boolean).join('; ')};
 if(payload)Object.assign(headers,{'content-type':'application/json','content-length':Buffer.byteLength(payload),origin:`https://${HOST}`,'x-flashgoal-client':client});
 return new Promise((resolve,reject)=>{
  const req=http.request({host:'127.0.0.1',port:hub.server.address().port,path:route,method:payload?'POST':'GET',headers},res=>{
   const chunks=[];res.on('data',chunk=>chunks.push(chunk));
   res.on('end',()=>{const text=Buffer.concat(chunks).toString('utf8');let json;try{json=JSON.parse(text);}catch{}resolve({status:res.statusCode,headers:res.headers,text,json});});
  });
  req.on('error',reject);if(payload)req.write(payload);req.end();
 });
}
async function hubPlay(hub,options={}){
 const started=await call(hub,'/g/flash-goal/api/start',{...options,body:{requestId:rid('hstart'),official:Boolean(options.order),order:options.order}});
 assert.equal(started.status,200,started.text);
 let reply,next=started.json.next;
 while(!reply?.json.done){
  reply=await call(hub,'/g/flash-goal/api/play',{...options,body:{requestId:rid('hshot'),sessionId:started.json.sessionId,aim:{...aimAt(next.flash.seq[0]),flashMs:10}}});
  assert.equal(reply.status,200,reply.text);
  next=reply.json.next;
 }
 return {started:started.json,reply:reply.json};
}

test('Flash Goal di hub: terdaftar di event BSI, demo pengunjung mencatat kartu album tanpa menyentuh stok',async t=>{
 const game=GAMES.find(item=>item.slug==='flash-goal');
 assert.equal(game.eventGroup,'bsi-flash-2027');
 assert.equal(Object.keys(EVENTS)[0],'bsi-flash-2027','event terdekat tampil pertama di beranda');
 assert.equal(EVENTS['bsi-flash-2027'].startDate,'2026-12-10');
 const hub=await hubFor(t);
 const page=await call(hub,'/g/flash-goal/');
 assert.equal(page.status,200);
 assert.ok(page.text.includes('/hub/js/inject.js'));
 assert.ok(page.text.includes('src="/g/flash-goal/js/main.js"'),'URL absolut diberi awalan /g/flash-goal');
 assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(page.text),'tanpa script inline');
 const state=(await call(hub,'/g/flash-goal/api/state')).json;
 assert.equal(state.staff,false);
 assert.ok(state.prizes[0].image.startsWith('/g/flash-goal/assets/prizes/'));
 const real=hub.mounts.get('flash-goal').app.engine;
 const before=structuredClone(real.state.prizes);
 const {started,reply}=await hubPlay(hub);
 assert.equal(started.demo,true);
 assert.equal(reply.result.demo,true);
 assert.ok(reply.result.prize.image.startsWith('/g/flash-goal/assets/'));
 assert.deepEqual(real.state.prizes,before,'stok asli tidak berubah oleh pengunjung online');
 assert.equal(real.state.history.length,0);
 const me=(await call(hub,'/hub-api/me')).json;
 assert.ok(me.cards.some(card=>card.key===`flash-goal:${reply.result.prize.id}`),'hadiah demo masuk album');
 assert.ok(me.xp>0);
 const catalog=(await call(hub,'/hub-api/catalog')).json;
 assert.deepEqual(catalog.events['bsi-flash-2027'].games,['flash-goal']);
 assert.equal((await call(hub,'/g/flash-goal/api/state',{visitor:'d'.repeat(32)})).json.pending,null);
});

test('Flash Goal di hub: main resmi hanya untuk perangkat petugas yang login dengan ADMIN_PIN',async t=>{
 const hub=await hubFor(t);
 const official={requestId:rid('hstart'),official:true,order:ORDER};
 assert.equal((await call(hub,'/g/flash-goal/api/start',{body:official})).status,403);
 assert.equal((await call(hub,'/g/flash-goal/api/admin/state')).status,401);
 assert.equal((await call(hub,'/g/flash-goal/api/start',{body:official,client:'lain'})).status,403,'header klien wajib');
 assert.equal((await call(hub,'/g/flash-goal/api/login',{body:{pin:'1234'}})).status,401,'PIN bawaan lokal tidak berlaku di cloud');
 const login=await call(hub,'/g/flash-goal/api/login',{body:{pin:'246810'}});
 assert.equal(login.status,200);
 const setCookie=[].concat(login.headers['set-cookie']).find(value=>value.startsWith('fg_session='));
 assert.match(setCookie,/Path=\/g\/flash-goal\/api\//);assert.match(setCookie,/HttpOnly/);assert.match(setCookie,/Secure/);
 const cookie=setCookie.split(';')[0];
 assert.equal((await call(hub,'/g/flash-goal/api/admin/settings',{cookie,body:{mode:'live'}})).status,200);
 const real=hub.mounts.get('flash-goal').app.engine;
 const stock=real.state.prizes.reduce((sum,prize)=>sum+prize.stock,0);
 const {reply}=await hubPlay(hub,{cookie,order:ORDER});
 assert.equal(reply.result.official,true);
 assert.equal(real.state.prizes.reduce((sum,prize)=>sum+prize.stock,0),stock-1);
 assert.equal(real.state.history[0].id,reply.result.id);
 const csv=await call(hub,'/g/flash-goal/api/admin/export.csv',{cookie});
 assert.equal(csv.status,200);assert.match(csv.headers['content-type'],/text\/csv/);assert.ok(csv.text.includes(reply.result.id));
 const me=(await call(hub,'/hub-api/me')).json;
 assert.equal(me.cards.filter(card=>card.key.startsWith('flash-goal:')).length,0,'hasil resmi booth tidak dicatat sebagai XP online');
});
