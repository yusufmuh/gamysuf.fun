'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const http=require('node:http');
const {unzipSync}=require('fflate');
const {Engine,MemoryStore,defaultState,defaultPrizes,VERSION,DEFAULT_SHEET_LINK}=require('../games/flash-goal/core/engine.cjs');
const {SheetSync}=require('../games/flash-goal/sheet.cjs');
const {createApp}=require('../games/flash-goal/server.cjs');
const {createHub}=require('../hub/server.cjs');

function seqRng(values){
 let i=0;
 return ()=>values[i++%values.length];
}

function call(port,route,{method='GET',body,cookie='',origin=`http://127.0.0.1:${port}`,client='web',host=`127.0.0.1:${port}`,headers:extra={}}={}){
 const payload=body===undefined?null:JSON.stringify(body);
 const headers={host,...extra};
 if(cookie)headers.cookie=cookie;
 if(payload){
  Object.assign(headers,{'content-type':'application/json','content-length':Buffer.byteLength(payload),origin});
  if(client)headers['x-flashgoal-client']=client;
 }
 return new Promise((resolve,reject)=>{
  const req=http.request({host:'127.0.0.1',port,path:route,method,headers},res=>{
   const chunks=[];res.on('data',chunk=>chunks.push(chunk));
   res.on('end',()=>{const bytes=Buffer.concat(chunks);const text=bytes.toString('utf8');let json;try{json=JSON.parse(text);}catch{}resolve({status:res.statusCode,headers:res.headers,bytes,text,json});});
  });
  req.on('error',reject);
  if(payload)req.write(payload);
  req.end();
 });
}

test('katalog bawaan tepat 8 hadiah BPFOLKA & BSI (10% Utama / 40% Spesial / 50% Biasa) tanpa fanservice',()=>{
 const prizes=defaultPrizes();
 assert.equal(prizes.length,8);
 const ids=prizes.map(p=>p.id);
 assert.deepEqual(ids,['bpfolka-500k','bpfolka-100k','cermin-lipat-3d','sisir','salsa-vinylash','salsa-eyebrow-ash','bpfolka-25','bpfolka-50']);
 assert.equal(prizes.find(p=>p.id==='bpfolka-500k').stock,4);
 assert.equal(prizes.find(p=>p.id==='bpfolka-500k').voucherCode,'BPFOLKA500');
 assert.equal(prizes.find(p=>p.id==='bpfolka-100k').stock,17);
 assert.equal(prizes.find(p=>p.id==='bpfolka-100k').voucherCode,'BPFOLKA100');
 assert.equal(prizes.find(p=>p.id==='cermin-lipat-3d').stock,48);
 assert.equal(prizes.find(p=>p.id==='sisir').stock,52);
 assert.equal(prizes.find(p=>p.id==='salsa-vinylash').stock,100);
 assert.equal(prizes.find(p=>p.id==='salsa-eyebrow-ash').stock,100);
 assert.equal(prizes.find(p=>p.id==='bpfolka-25').stock,17);
 assert.equal(prizes.find(p=>p.id==='bpfolka-25').voucherCode,'BPFOLKA25');
 assert.equal(prizes.find(p=>p.id==='bpfolka-25').minimumPurchase,25000);
 assert.equal(prizes.find(p=>p.id==='bpfolka-50').stock,19);
 assert.equal(prizes.find(p=>p.id==='bpfolka-50').voucherCode,'BPFOLKA50');
 assert.ok(!prizes.some(p=>/fanservice|zoro|sanji|hug|vow|cinderella/i.test(`${p.id} ${p.name}`)));
});

test('peluang default 10% Utama / 40% Spesial / 50% Biasa, mode demo tercatat dengan waktu di Sheet 2 tanpa potong stok',()=>{
 const engine=new Engine(new MemoryStore(),{rng:seqRng([0.1,0.4,0.8,0.2,0.7,0.3,0.9,0.5,0.25,0.65]),now:()=>1765411200000});
 const defOdds=engine.chances(0);
 assert.equal(defOdds.utama,10);
 assert.equal(defOdds.spesial,40);
 assert.equal(defOdds.hiburan,50);
 engine.updateSettings({odds:{utamaMin:5,utamaMax:25,spesialMin:35,spesialMax:40}});
 const low=engine.chances(0);
 const mid=engine.chances(3000);
 const high=engine.chances(6000);
 assert.ok(high.utama>mid.utama&&mid.utama>low.utama,'peluang utama naik seiring poin saat skala aktif');
 assert.equal(Math.round(low.utama+low.spesial+low.hiburan),100);
 assert.equal(Math.round(high.utama+high.spesial+high.hiburan),100);

 // 3 tendangan melenceng (0 poin) tetap dapat hadiah dan tercatat ke demoHistory (Sheet 2)!
 const beforeStock=engine.state.prizes.map(p=>p.stock);
 const s=engine.start('req-zero-0001',{auto:false});
 assert.equal(s.lives,3);
 let last;
 for(let i=0;i<3;i++){
  last=engine.shoot(`req-zero-shot-${i}`,s.sessionId,{x:1.5,y:1.5,power:0.5,flashMs:100});
 }
 assert.equal(last.done,true);
 assert.equal(last.points,0);
 assert.ok(last.result.prize,'poin 0 tetap pasti dapat hadiah');
 assert.match(last.result.id,/^DEMO-/);
 assert.deepEqual(engine.state.prizes.map(p=>p.stock),beforeStock,'demo tidak mengurangi stok resmi');
 assert.equal(engine.state.history.length,0,'demo tidak masuk riwayat resmi Sheet 1');
 assert.equal(engine.state.demoHistory.length,1,'demo masuk riwayat Sheet 2');
 const snap=engine.sheetSnapshot();
 assert.equal(snap.demoReport.length,1);
 assert.ok(snap.demoReport[0][1].length>4,'Sheet 2 memuat waktu didapatkan (WIB)');
});

test('mode Tap Otomatis ditentukan server dan mengabaikan isian browser',()=>{
 const engine=new Engine(new MemoryStore(),{rng:()=>0.5});
 const s=engine.start('req-auto-0001',{auto:true});
 const r=engine.shoot('req-auto-shot-1',s.sessionId,{x:1.7,y:1.7,power:0,flashMs:99999});
 assert.ok(Math.abs(r.shot.x)<=1&&r.shot.y>=0&&r.shot.y<=1,'arah tendangan auto selalu ke dalam gawang');
 assert.ok(r.shot.power>=0.55,'tenaga tendangan auto ditentukan server');
});

test('mode Manual membatasi klaim waktu zona FLASH sesuai waktu nyata server',()=>{
 let now=10000;
 const engine=new Engine(new MemoryStore(),{rng:()=>0.1,now:()=>now});
 const s=engine.start('req-manual-0001',{auto:false});
 const litZone=s.next.flash.seq[0];
 const col=litZone%3,row=Math.floor(litZone/3);
 const x=[-0.65,0,0.65][col],y=row?0.75:0.25;
 const hit=engine.shoot('req-manual-hit-1',s.sessionId,{x,y,power:0.8,flashMs:100});
 assert.equal(hit.shot.flash,true);
 assert.equal(hit.shot.points,2000);
});

test('main resmi menjadi default (live), langsung main tanpa nomor pesanan, memotong stok + pindah kelas bila habis',()=>{
 const engine=new Engine(new MemoryStore(),{rng:()=>0.01});
 assert.equal(engine.state.settings.mode,'live');
 engine.updateSettings({mode:'demo'});
 assert.throws(()=>engine.start('req-live-err1',{official:true}),/Mode resmi belum aktif/);
 engine.updateSettings({mode:'live'});
 // Kosongkan stok kelas utama untuk menguji fallback kelas otomatis
 const prizes=structuredClone(engine.state.prizes);
 for(const p of prizes)if(p.tier==='utama')p.stock=0;
 engine.updatePrizes(prizes);
 const before=engine.state.prizes.reduce((sum,p)=>sum+p.stock,0);
 const s=engine.start('req-live-ok1',{official:true,auto:true});
 let res;
 for(let i=0;i<3;i++)res=engine.shoot(`req-live-shot-${i}`,s.sessionId,{});
 assert.equal(res.done,true);
 assert.equal(res.result.official,true);
 assert.match(res.result.id,/^FG-/);
 assert.equal(res.result.prize.tier,'spesial','kelas utama kosong otomatis pindah ke spesial');
 assert.equal(engine.state.prizes.reduce((sum,p)=>sum+p.stock,0),before-1,'stok resmi berkurang satu');
 assert.equal(engine.state.history[0].order,undefined,'tidak ada data pesanan yang disimpan');
 // Pemain berikutnya langsung main lagi tanpa input apa pun
 const next=engine.start('req-live-ok2',{official:true,auto:false});
 assert.equal(next.official,true);
 // Semua stok habis: main resmi ditolak dengan pesan jelas
 const empty=structuredClone(engine.state.prizes);for(const p of empty)p.stock=0;engine.updatePrizes(empty);
 assert.throws(()=>engine.start('req-live-empty',{official:true}),/Stok hadiah habis/);
});

test('ekspor CSV & Excel (.xlsx) aman dari formula injection dan menghasilkan workbook valid',()=>{
 const engine=new Engine(new MemoryStore(),{rng:()=>0.5});
 engine.updateSettings({mode:'live'});
 const prizes=structuredClone(engine.state.prizes);
 for(const p of prizes)p.name='=CMD("calc")';
 engine.updatePrizes(prizes);
 const s=engine.start('req-exp-0001',{official:true,auto:true});
 for(let i=0;i<3;i++)engine.shoot(`req-exp-s-${i}`,s.sessionId,{});
 const csv=engine.historyCsv();
 assert.ok(csv.startsWith('\ufeffkode,waktu_wib,cara_main'),'kolom CSV tanpa nomor pesanan');
 assert.ok(csv.includes("'=CMD"),'formula CSV harus dinetralkan');
 const xlsx=engine.historyXlsx();
 assert.equal(xlsx.subarray(0,2).toString(),'PK','file XLSX harus ZIP valid');
 const entries=unzipSync(xlsx);
 assert.ok(entries['xl/workbook.xml']);
 assert.ok(entries['xl/worksheets/sheet1.xml']);
 assert.ok(entries['xl/worksheets/sheet2.xml']);
 assert.ok(entries['xl/worksheets/sheet3.xml']);
 const sheet2=Buffer.from(entries['xl/worksheets/sheet2.xml']).toString('utf8');
 assert.ok(sheet2.includes("'=CMD"),'formula XLSX harus dinetralkan');
 assert.ok(!sheet2.includes('No. Pesanan'),'Sheet1 tidak lagi punya kolom nomor pesanan');
 const sheet3=Buffer.from(entries['xl/worksheets/sheet3.xml']).toString('utf8');
 assert.ok(sheet3.includes('Kode Demo'),'Sheet 2 Mode Demo harus ada di workbook');
 const snap=engine.sheetSnapshot();
 assert.equal(snap.report[0].length,11,'log resmi 11 kolom');
 assert.match(snap.report[0][6],/^'=CMD/,'nama hadiah di Sheet dinetralkan');
});

test('SheetSync default mengarah ke Sheet resmi, mencegah SSRF, dan sinkron dua arah via Apps Script',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'fg-sheet-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const engine=new Engine(new MemoryStore());
 const sent=[];
 const mockFetch=async(url,opts)=>{
  const body=JSON.parse(opts.body);
  sent.push({url,body});
  if(body.action==='ping')return {ok:true,status:200,text:async()=>JSON.stringify({ok:true,name:'Game BSI x Bpedia'})};
  if(body.action==='stock')return {ok:true,status:200,text:async()=>JSON.stringify({ok:true,stock:[{id:'bpfolka-500k',stock:15}]})};
  return {ok:true,status:200,text:async()=>JSON.stringify({ok:true})};
 };
 const sync=new SheetSync({dir,engine,fetchImpl:mockFetch,pullMs:0,credentialsPath:null});
 t.after(()=>sync.close());
 assert.equal(sync.status().link,DEFAULT_SHEET_LINK);
 assert.throws(()=>sync.configure({url:'http://169.254.169.254/latest/meta-data'}),/URL Web App/);
 const validUrl='https://script.google.com/macros/s/AKfycbx1234567890ABCDEFGHIJKLMN/exec';
 sync.configure({url:validUrl});
 const tested=await sync.test();
 assert.equal(tested.name,'Game BSI x Bpedia');
 const pulled=await sync.pull();
 assert.equal(pulled.changed,1);
 assert.equal(engine.state.prizes.find(p=>p.id==='bpfolka-500k').stock,15);
 assert.ok(sent.some(item=>item.body.action==='clearPending'));
});

test('server Flash Goal lewat Gamysuf Hub: isolasi demo, PIN ADMIN_PIN, ekspor XLSX, dan kartu album',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'fg-hub-'));
 const hub=await createHub({dataDir:dir,adminPin:'246810'});
 t.after(async()=>{await hub.close();fs.rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:50});});
 const port=hub.server.address().port;
 const origin='https://gamysuf.fun';
 const host='gamysuf.fun';
 const visitor='gamysuf_vid='+'f'.repeat(32);

 // Halaman & aset
 const page=await call(port,'/g/flash-goal/',{host,origin,cookie:visitor});
 assert.equal(page.status,200);
 assert.ok(page.text.includes('/hub/js/inject.js'));
 assert.match(page.headers['content-security-policy'],/script-src 'self'/);
 assert.equal((await call(port,'/g/flash-goal/api/admin/state',{host,origin,cookie:visitor})).status,401);
 assert.equal((await call(port,'/g/flash-goal/api/admin/export.xlsx',{host,origin,cookie:visitor})).status,401);

 // PIN lokal 1234 ditolak di hub
 assert.equal((await call(port,'/g/flash-goal/api/login',{method:'POST',host,origin,cookie:visitor,body:{pin:'1234'}})).status,401);

 // Pengunjung demo main 3 tendangan → masuk album & XP, stok resmi tetap utuh
 const start=await call(port,'/g/flash-goal/api/start',{method:'POST',host,origin,cookie:visitor,body:{requestId:'hub-fg-start-01',auto:true}});
 assert.equal(start.status,200);assert.equal(start.json.demo,true);
 let end;
 for(let i=0;i<3;i++)end=await call(port,'/g/flash-goal/api/play',{method:'POST',host,origin,cookie:visitor,body:{requestId:`hub-fg-shot-0${i}`,sessionId:start.json.sessionId}});
 assert.equal(end.status,200);assert.equal(end.json.done,true);assert.ok(end.json.result.prize);
 assert.equal(hub.mounts.get('flash-goal').app.engine.state.history.length,0,'demo tidak mencatat ke riwayat resmi');
 assert.equal(hub.mounts.get('flash-goal').app.engine.state.demoHistory.length,1,'demo dicatat ke Sheet 2 bersama waktu');
 const me=await call(port,'/hub-api/me',{host,origin,cookie:visitor});
 assert.ok(me.json.playsByGame['flash-goal']>=1);
 assert.ok(me.json.cards.some(c=>c.key===`flash-goal:${end.json.result.prize.id}`));

 // 3.5: pengunjung main Game Resmi tanpa PIN → mesin asli, stok berkurang, masuk riwayat resmi (Sheet1)
 const real=hub.mounts.get('flash-goal').app.engine;
 const stockBefore=real.state.prizes.reduce((sum,p)=>sum+p.stock,0);
 const offStart=await call(port,'/g/flash-goal/api/start',{method:'POST',host,origin,cookie:visitor,body:{requestId:'hub-fg-official-01',official:true,auto:true}});
 assert.equal(offStart.status,200);assert.equal(offStart.json.official,true);
 let offEnd;
 for(let i=0;i<3;i++)offEnd=await call(port,'/g/flash-goal/api/play',{method:'POST',host,origin,cookie:visitor,body:{requestId:`hub-fg-off-shot-0${i}`,sessionId:offStart.json.sessionId}});
 assert.equal(offEnd.status,200);assert.equal(offEnd.json.done,true);assert.ok(offEnd.json.result.prize);
 assert.equal(real.state.history.length,1,'main resmi tanpa PIN masuk riwayat resmi');
 assert.equal(real.state.prizes.reduce((sum,p)=>sum+p.stock,0),stockBefore-1,'stok resmi berkurang satu');
 const visitorState=await call(port,'/g/flash-goal/api/state',{host,origin,cookie:visitor});
 assert.equal(visitorState.json.staff,false);
 assert.equal(visitorState.json.prizes.reduce((sum,p)=>sum+(p.stock??0),0)>=0,true);

 // Login petugas dengan ADMIN_PIN → buka XLSX & Sheet script
 const login=await call(port,'/g/flash-goal/api/login',{method:'POST',host,origin,cookie:visitor,body:{pin:'246810'}});
 assert.equal(login.status,200);
 const staffCookie=`${visitor}; ${login.headers['set-cookie'][0].split(';')[0]}`;
 const xlsx=await call(port,'/g/flash-goal/api/admin/export.xlsx',{host,origin,cookie:staffCookie});
 assert.equal(xlsx.status,200);assert.equal(xlsx.bytes.subarray(0,2).toString(),'PK');
 const script=await call(port,'/g/flash-goal/api/admin/sheet/script',{host,origin,cookie:staffCookie});
 assert.equal(script.status,200);assert.ok(script.text.includes('BIPY FLASH GOAL! 3.5'));

 // Foto hadiah asli: hanya petugas, hanya PNG/JPG/WebP asli, lalu tampil lewat hub
 const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
 const denied=await call(port,'/g/flash-goal/api/admin/prize-image',{method:'POST',host,origin,cookie:visitor,body:{id:'sisir',data:png}});
 assert.equal(denied.status,401);
 const fake=await call(port,'/g/flash-goal/api/admin/prize-image',{method:'POST',host,origin,cookie:staffCookie,body:{id:'sisir',data:'data:image/png;base64,'+Buffer.from('<svg onload=alert(1)>').toString('base64')}});
 assert.equal(fake.status,400);
 const up=await call(port,'/g/flash-goal/api/admin/prize-image',{method:'POST',host,origin,cookie:staffCookie,body:{id:'sisir',data:png}});
 assert.equal(up.status,200);
 const img=up.json.prizes.find(prize=>prize.id==='sisir').image;
 assert.match(img,/^\/g\/flash-goal\/assets\/uploads\/sisir-[a-f0-9]{8}\.png$/);
 const served=await call(port,img,{host,origin,cookie:visitor});
 assert.equal(served.status,200);assert.equal(served.headers['content-type'],'image/png');
 const publicState=await call(port,'/g/flash-goal/api/state',{host,origin,cookie:visitor});
 assert.equal(publicState.json.prizes.find(prize=>prize.id==='sisir').image,img,'pengunjung melihat foto asli baru');
 assert.equal((await call(port,'/g/flash-goal/assets/uploads/sisir-00000000.png',{host,origin,cookie:visitor})).status,404);
});
