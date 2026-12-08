'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const http=require('node:http');
const vm=require('node:vm');
const {Engine,MemoryStore,defaultState,migrateState,FLASH_PERIOD,POINTS}=require('../games/flash-goal/core/engine.cjs');
const {SheetSync,URL_PATTERN}=require('../games/flash-goal/sheet.cjs');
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
/* Main penuh: 'flash' selalu menendang ke zona FLASH yang menyala (pasti gol),
   'miss' selalu keluar gawang, 'auto' memakai mode Tap otomatis. */
function playAll(e,{official=false,order,strategy='flash'}={}){
 const started=e.start(rid('start'),{official,order,auto:strategy==='auto'});
 let reply,next=started.next;
 while(!reply?.done){
  const aim=strategy==='auto'?{}:strategy==='flash'?{...aimAt(next.flash.seq[0]),flashMs:10}:{x:1.6,y:0.5,power:0.8,flashMs:10};
  reply=e.shoot(rid('shot'),started.sessionId,aim);
  next=reply.next;
 }
 return {started,reply};
}
const ORDER={number:'BP-2612-0001',amount:75000,nonCod:true};
/* rng berurutan untuk hasil undian yang bisa diprediksi. */
const sequence=values=>{let i=0;return ()=>values[Math.min(i++,values.length-1)];};

test('Flash Goal: 3 nyawa, zona FLASH selalu gol (2.000 poin), demo pasti dapat hadiah tanpa menyentuh stok',()=>{
 const e=engine();
 const before=structuredClone(e.state.prizes);
 const {started,reply}=playAll(e);
 assert.equal(started.demo,true);assert.equal(started.total,3);assert.equal(started.lives,3);assert.equal(started.maxPoints,6000);
 assert.equal(reply.goals,3);assert.equal(reply.flashGoals,3);assert.equal(reply.points,6000);assert.equal(reply.lives,0);
 assert.match(reply.result.id,/^DEMO-[A-Z2-9]{6}$/);
 assert.ok(reply.result.prize,'demo selalu dapat hadiah');
 assert.deepEqual(reply.result.chance,{utama:35,spesial:40,hiburan:25},'poin maksimal = peluang tertinggi');
 assert.deepEqual(e.state.prizes,before);
 assert.equal(e.state.history.length,0);
 assert.equal(e.view().pending,null,'tidak ada permainan berjalan setelah selesai');
});

test('Flash Goal: poin per hasil dan peluang naik rata dari poin 0 ke maksimal',()=>{
 assert.deepEqual(POINTS,{goal:1000,flash:1000,post:200,save:100,miss:0});
 const e=engine();
 assert.deepEqual(e.chances(0,3),{utama:3,spesial:15,hiburan:82});
 const mid=e.chances(3000,3);
 assert.equal(Math.round(mid.utama),19);assert.equal(Math.round(mid.spesial),28);
 assert.deepEqual(e.chances(99999,3),{utama:35,spesial:40,hiburan:25},'poin di atas maksimal dibatasi');
 const miss=playAll(engine(),{strategy:'miss'}).reply;
 assert.equal(miss.goals,0);assert.equal(miss.points,0);
 assert.ok(miss.result.prize,'tanpa gol tetap dapat hadiah');
 assert.equal(miss.result.chance.utama,3);
 assert.ok(miss.result.reason===null);
});

test('Flash Goal: undian kelas memakai peluang poin, stok resmi menimbang hadiah, kelas habis pindah ke kelas terdekat',()=>{
 // roll 0.01*100=1 < 3% → Utama
 const lucky=engine({rng:sequence([0.01,0])});
 assert.equal(lucky.pickPrize(0,3,false).prize.tier,'utama');
 // roll 99 → Hiburan
 assert.equal(engine({rng:sequence([0.99,0])}).pickPrize(6000,3,false).prize.tier,'hiburan');
 // Utama habis di main resmi → pindah ke Spesial.
 const e=engine({rng:sequence([0.01,0.5])});
 for(const prize of e.state.prizes)if(prize.tier==='utama')prize.stock=0;
 assert.equal(e.pickPrize(0,3,true).prize.tier,'spesial');
 // Semua stok habis → tidak ada hadiah resmi dengan alasan jelas.
 const empty=engine();
 for(const prize of empty.state.prizes)prize.stock=0;
 assert.match(empty.pickPrize(0,3,true).reason,/Stok hadiah habis/);
});

test('Flash Goal: mode Tap otomatis memilih arah di server dan mengabaikan bidikan browser',()=>{
 const e=engine();
 const {started,reply}=playAll(e,{strategy:'auto'});
 assert.equal(started.auto,true);
 assert.equal(reply.result.auto,true);
 const session=[...e.sessions.values()].find(item=>item.id===started.sessionId);
 for(const shot of session.shots){
  assert.ok(Math.abs(shot.x)<=0.96&&shot.y>=0&&shot.y<=0.95,'tendangan otomatis selalu ke dalam gawang');
  assert.ok(['goal','save'].includes(shot.outcome));
 }
 const cheat=e.start(rid('start'),{auto:true});
 const shot=e.shoot(rid('shot'),cheat.sessionId,{x:0,y:0.25,power:1,flashMs:999999}).shot;
 assert.ok(shot.power>=0.55,'tenaga dari server, bukan dari browser');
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

test('Flash Goal: main resmi wajib mode resmi, non-COD, minimal belanja, dan satu nomor pesanan sekali',()=>{
 const e=engine();
 assert.throws(()=>e.start(rid('start'),{official:true,order:ORDER}),/Mode resmi belum aktif/);
 e.updateSettings({mode:'live'});
 assert.throws(()=>e.start(rid('start'),{official:true,order:{...ORDER,nonCod:false}}),/COD tidak berhak/);
 assert.throws(()=>e.start(rid('start'),{official:true,order:{...ORDER,amount:49999}}),/minimal/);
 assert.throws(()=>e.start(rid('start'),{official:true,order:{...ORDER,number:'x'}}),/nomor pesanan/);
 const stock=e.state.prizes.reduce((sum,prize)=>sum+prize.stock,0);
 const {reply}=playAll(e,{official:true,order:ORDER});
 assert.equal(reply.demo,false);
 assert.match(reply.result.id,/^FG-[A-Z2-9]{6}$/);
 assert.ok(reply.result.prize);
 assert.equal(e.state.prizes.reduce((sum,prize)=>sum+prize.stock,0),stock-1);
 assert.equal(e.state.history.length,1);
 assert.equal(e.state.history[0].order.number,ORDER.number);
 assert.equal(e.state.history[0].points,6000);
 assert.equal(e.state.history[0].prize.tier,reply.result.prize.tier);
 assert.throws(()=>e.start(rid('start'),{official:true,order:{...ORDER,number:'bp-2612-0001'}}),/sudah dipakai/);
 const csv=e.historyCsv();
 assert.ok(csv.includes(ORDER.number));assert.ok(csv.includes(reply.result.id));assert.ok(csv.includes('Manual'));
 assert.equal(e.stats().byTier[reply.result.prize.tier],1);
 e.markHanded(reply.result.id,true);
 assert.equal(e.stats().handed,1);
 assert.throws(()=>e.markHanded('FG-TIDAK1'),/tidak ditemukan/);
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

test('Flash Goal: data panel petugas divalidasi; formula CSV dan Sheet dinetralkan; data v1 dimigrasi',()=>{
 const e=engine();
 assert.throws(()=>e.updatePrizes([]),/1–40/);
 assert.throws(()=>e.updatePrizes([{name:'A',stock:1}]),/belum diisi/);
 assert.throws(()=>e.updatePrizes([{name:'Voucher',stock:-1}]),/Stok/);
 e.updatePrizes([{name:'=HYPERLINK("x")',kind:'voucher',tier:'dewa',stock:3,image:'/assets/products/../../server.cjs'}]);
 assert.equal(e.state.prizes[0].image,'/assets/products/voucher-25.webp','gambar di luar daftar diganti bawaan');
 assert.equal(e.state.prizes[0].tier,'hiburan','kelas tidak dikenal jadi Hiburan');
 e.updateSettings({mode:'live'});
 playAll(e,{official:true,order:{...ORDER,number:'=CMD|calc'}});
 const csv=e.historyCsv();
 assert.ok(!/(^|,)=/m.test(csv),'sel CSV tidak diawali tanda sama dengan');
 const snap=e.sheetSnapshot();
 assert.ok(snap.report.flat().every(cell=>typeof cell!=='string'||!/^[=+\-@]/.test(cell)),'sel Sheet tidak diawali rumus');
 assert.ok(snap.stock.every(row=>!/^[=+\-@]/.test(row.name)));
 assert.throws(()=>e.updateSettings({shots:4}),/3 atau 5/);
 assert.throws(()=>e.updateSettings({keeper:'dewa'}),/Tingkat kiper/);
 assert.throws(()=>e.updateSettings({odds:{utamaMax:70,spesialMax:40}}),/lebih dari 100/);
 assert.throws(()=>e.updateSettings({odds:{utamaMin:-1}}),/0–100/);
 e.updateSettings({shots:5});
 assert.equal(e.start(rid('start')).lives,5);
 // Data v1 (aturan gol, minGoals) dimigrasi ke katalog v2 tanpa kehilangan riwayat.
 const old={version:'1.0.0',revision:9,settings:{mode:'live',shots:3,keeper:'sedang',minSpend:50000,rule:'tier'},prizes:[{id:'x',name:'Lama',minGoals:2,stock:1}],history:[{id:'FG-ABCDEF',at:1}],audit:[]};
 const migrated=migrateState(old);
 assert.equal(migrated.version,'2.0.0');
 assert.equal(migrated.history[0].id,'FG-ABCDEF');
 assert.equal(migrated.settings.mode,'demo','migrasi kembali ke demo sampai stok diisi');
 assert.equal(migrated.prizes.length,20);
 assert.ok(migrated.prizes.every(prize=>['utama','spesial','hiburan'].includes(prize.tier)));
});

test('Flash Goal: Google Sheet hanya ke Apps Script, memakai kode rahasia, mengirim snapshot dan menerapkan ubahan stok',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'flash-goal-sheet-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const e=engine();
 const calls=[];
 let pending=[{id:'bundling-1',stock:7},{id:'tidak-ada',stock:3},{id:'voucher-25',stock:'abc'}];
 const fetchImpl=async(url,options)=>{
  const body=JSON.parse(options.body);calls.push({url,body});
  let reply={ok:true};
  if(body.secret!==sync.data.secret)reply={ok:false,error:'Kode rahasia salah'};
  else if(body.action==='ping')reply={ok:true,name:'Laporan Flash Goal'};
  else if(body.action==='stock'){reply={ok:true,stock:pending};}
  else if(body.action==='clearPending'){pending=[];}
  return {ok:true,status:200,text:async()=>JSON.stringify(reply)};
 };
 const sync=new SheetSync({dir,engine:e,fetchImpl,debounceMs:5,pullMs:0,log:{warn(){}}});
 t.after(()=>sync.close());
 assert.equal(sync.status().connected,false);
 assert.ok(!JSON.stringify(sync.status()).includes(sync.data.secret),'status tidak membocorkan kode rahasia');
 assert.ok(sync.script().includes(sync.data.secret));
 assert.ok(!sync.script().includes('__RAHASIA__'));
 new vm.Script(sync.script()); // kode Apps Script valid JavaScript
 assert.throws(()=>sync.configure({url:'https://evil.example.com/macros/s/abc/exec'}),/script\.google\.com/);
 assert.throws(()=>sync.configure({url:'http://script.google.com/macros/s/AKfycbx1234567890123456789/exec'}),/script\.google\.com/);
 assert.throws(()=>sync.configure({link:'https://evil.example.com/spreadsheets/d/x'}),/docs\.google\.com/);
 assert.ok(URL_PATTERN.test('https://script.google.com/macros/s/AKfycbx1234567890123456789/exec'));
 await assert.rejects(()=>sync.push(),/belum tersambung/);
 sync.configure({url:'https://script.google.com/macros/s/AKfycbx1234567890123456789/exec',link:'https://docs.google.com/spreadsheets/d/1n58ZWzUSLd-dvONGHAFO_P8ycQYPgwPD0WM15_cWLGQ/edit'});
 assert.equal(sync.status().connected,true);
 const mode=fs.statSync(path.join(dir,'sheet.json')).mode&0o777;
 assert.equal(mode,0o600,'berkas sheet.json hanya bisa dibaca server');
 const tested=await sync.test();
 assert.equal(tested.name,'Laporan Flash Goal');
 const snapshot=calls.find(call=>call.body.action==='snapshot');
 assert.ok(snapshot,'tes juga mengirim snapshot');
 assert.equal(snapshot.body.data.stock.length,20);
 assert.equal(snapshot.body.data.summary.mode,'DEMO');
 assert.ok(sync.status().lastOkAt);
 const revision=e.state.revision;
 const pulled=await sync.pull();
 assert.equal(pulled.changed,1,'hanya ID dikenal dengan angka valid');
 assert.equal(e.state.prizes.find(prize=>prize.id==='bundling-1').stock,7);
 const clear=calls.find(call=>call.body.action==='clearPending');
 assert.deepEqual(clear.body.rows.map(row=>row.id),['bundling-1','tidak-ada']);
 assert.equal(e.state.revision,revision+1);
 const again=await sync.pull();
 assert.equal(again.changed,0);
 assert.equal(e.state.revision,revision+1,'tarikan tanpa perubahan tidak menambah revisi');
 // Kode rahasia salah → error tersimpan di status.
 sync.data.secret='beda';
 const realSecret=sync.data.secret;
 const failing=new SheetSync({dir,engine:e,fetchImpl:async()=>({ok:true,status:200,text:async()=>JSON.stringify({ok:false,error:'Kode rahasia salah'})}),pullMs:0});
 t.after(()=>failing.close());
 await assert.rejects(()=>failing.push(),/Kode rahasia salah/);
 assert.match(failing.status().lastError,/Kode rahasia salah/);
 assert.ok(realSecret);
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
 assert.ok(page.text.includes('src="/g/flash-goal/js/main.js?v=2.0.0"'),'URL absolut diberi awalan /g/flash-goal');
 assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(page.text),'tanpa script inline');
 const state=(await call(hub,'/g/flash-goal/api/state')).json;
 assert.equal(state.staff,false);
 assert.ok(state.prizes[0].image.startsWith('/g/flash-goal/assets/products/'));
 assert.equal(state.settings.shots,3);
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
 const admin=(await call(hub,'/g/flash-goal/api/admin/state',{cookie})).json;
 assert.equal(admin.sheet.connected,false);
 assert.equal((await call(hub,'/g/flash-goal/api/admin/sheet/script')).status,401,'kode Apps Script hanya untuk petugas');
 const script=await call(hub,'/g/flash-goal/api/admin/sheet/script',{cookie});
 assert.equal(script.status,200);assert.match(script.headers['content-type'],/text\/plain/);
 assert.ok(script.text.includes('function doPost'));
 assert.ok(!JSON.stringify(admin).includes(script.text.match(/RAHASIA = '([^']+)'/)[1]),'kode rahasia tidak ada di data panel');
 assert.equal((await call(hub,'/g/flash-goal/api/admin/sheet',{cookie,body:{url:'https://169.254.169.254/latest/exec'}})).status,400,'URL selain Apps Script ditolak');
 const csv=await call(hub,'/g/flash-goal/api/admin/export.csv',{cookie});
 assert.equal(csv.status,200);assert.match(csv.headers['content-type'],/text\/csv/);assert.ok(csv.text.includes(reply.result.id));
 const me=(await call(hub,'/hub-api/me')).json;
 assert.equal(me.cards.filter(card=>card.key.startsWith('flash-goal:')).length,0,'hasil resmi booth tidak dicatat sebagai XP online');
});
