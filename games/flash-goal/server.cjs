'use strict';

/* Server BIPY FLASH GOAL! 3.5
   - Di Gamysuf Arcade: dipanggil hub/server.cjs dengan opsi cloud. auth.json
     ditulis hub dari ADMIN_PIN; pengunjung tanpa login selalu memakai mesin
     demo pribadi (cloud.engineFor), stok resmi tidak tersentuh.
   - Mendukung ekspor CSV & Excel (.xlsx), streaming video Range (206), dan
     sinkron Google Sheet dua arah. */
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {promisify}=require('node:util');
const {Engine,MemoryStore,defaultState,validateState,VERSION,fail}=require('./core/engine.cjs');
const {SheetSync}=require('./sheet.cjs');

const scrypt=promisify(crypto.scrypt);
const PUBLIC=path.join(__dirname,'public');
const TYPES={
 '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json; charset=utf-8',
 '.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml',
 '.mp3':'audio/mpeg','.ogg':'audio/ogg','.mp4':'video/mp4','.webm':'video/webm',
 '.glb':'model/gltf-binary','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'
};
const CSP="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' blob:; font-src 'self'; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'";
const STATIC=/^\/(?:css|js|assets)\/[A-Za-z0-9_./-]+$/;
const UPLOAD_ROUTE=/^\/assets\/uploads\/([a-z0-9-]{1,48}-[a-f0-9]{8}\.(?:webp|png|jpg))$/;
const MAX_PHOTO=1200*1024;

/* Kenali foto dari byte awal (bukan dari nama/tipe kiriman browser). */
function photoExt(bytes){
 if(bytes.length>12&&bytes.subarray(0,4).toString('latin1')==='RIFF'&&bytes.subarray(8,12).toString('latin1')==='WEBP')return 'webp';
 if(bytes.length>8&&bytes[0]===0x89&&bytes.subarray(1,4).toString('latin1')==='PNG')return 'png';
 if(bytes.length>3&&bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff)return 'jpg';
 return null;
}
const PAGES={'/':'index.html','/index.html':'index.html','/admin.html':'admin.html'};
const COOKIE='fg_session';

class FileStore{
 constructor(dir){
  fs.mkdirSync(dir,{recursive:true});
  this.file=path.join(dir,'flash-goal.json');
  if(fs.existsSync(this.file)){
   const raw=fs.readFileSync(this.file,'utf8');
   try{this.state=validateState(JSON.parse(raw));}
   catch{
    fs.copyFileSync(this.file,`${this.file}.rusak-${Date.now()}`);
    this.state=defaultState();
   }
  }else{this.state=defaultState();this.write();}
 }
 commit(next){this.state=structuredClone(next);this.write();}
 write(){
  const tmp=`${this.file}.tmp`;
  const fd=fs.openSync(tmp,'w',0o600);
  try{fs.writeFileSync(fd,JSON.stringify(this.state));fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
  fs.renameSync(tmp,this.file);
 }
}

async function hashPin(pin){const salt=crypto.randomBytes(24).toString('hex');return {salt,hash:(await scrypt(pin,salt,64)).toString('hex')};}
async function checkPin(pin,record){
 if(typeof pin!=='string'||pin.length>32||!record?.salt||!record?.hash)return false;
 const hash=await scrypt(pin,record.salt,64);
 const stored=Buffer.from(record.hash,'hex');
 return stored.length===hash.length&&crypto.timingSafeEqual(stored,hash);
}

function readJson(req,limit=256*1024){
 return new Promise((resolve,reject)=>{
  const chunks=[];let size=0;
  req.on('data',chunk=>{size+=chunk.length;if(size>limit){reject(fail('Data terlalu besar.',413));req.destroy();return;}chunks.push(chunk);});
  req.on('end',()=>{try{resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')||'{}'));}catch{reject(fail('JSON tidak valid.'));}});
  req.on('error',reject);
 });
}

async function createApp({dataDir=path.join(__dirname,'.local-data'),port=0,host='127.0.0.1',cloud=null,rng,now,fetchImpl,sheetOptions={}}={}){
 const clock=typeof now==='function'?now:()=>Date.now();
 const engine=new Engine(new FileStore(dataDir),{rng,now:clock});
 const sheet=new SheetSync({dir:dataDir,engine,now:clock,...(fetchImpl?{fetchImpl}:{}),...sheetOptions});
 const uploadsDir=path.join(dataDir,'uploads');
 fs.mkdirSync(uploadsDir,{recursive:true});
 const authFile=path.join(dataDir,'auth.json');
 if(!cloud&&!fs.existsSync(authFile))fs.writeFileSync(authFile,JSON.stringify(await hashPin('1234')),{mode:0o600});
 const readAuth=()=>{try{return JSON.parse(fs.readFileSync(authFile,'utf8'));}catch{return null;}};
 const sessions=new Map();
 const sessionTtl=cloud?.sessionTtlMs||8*60*60*1000;
 let attempts=0,lockUntil=0;

 const tokenOf=req=>String(req.headers.cookie||'').split(';').map(part=>part.trim()).find(part=>part.startsWith(`${COOKIE}=`))?.slice(COOKIE.length+1)||null;
 function staff(req){
  const token=tokenOf(req);
  const session=token&&sessions.get(token);
  if(!session)return false;
  if(session.expires<clock()){sessions.delete(token);return false;}
  session.expires=clock()+sessionTtl;
  return true;
 }
 function requireStaff(req){if(!staff(req))throw fail('Sesi petugas berakhir. Masukkan PIN kembali.',401);}
 const engineFor=req=>cloud&&!staff(req)?cloud.engineFor(req,engine):engine;

 const server=http.createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
  res.setHeader('Content-Security-Policy',CSP);
  const send=(status,body,headers={})=>{
   const payload=Buffer.isBuffer(body)?body:Buffer.from(typeof body==='string'?body:JSON.stringify(body));
   res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Content-Length':payload.length,...headers});
   res.end(req.method==='HEAD'?undefined:payload);
  };
  try{
   const hostHeader=String(req.headers.host||'').toLowerCase();
   if(!/^[a-z0-9.-]+(?::\d+)?$/.test(hostHeader))throw fail('Host tidak valid.');
   const url=new URL(req.url,`http://${hostHeader}`);
   const route=url.pathname;
   if(route.startsWith('/api/')){
    const secure=String(req.headers['x-forwarded-proto']||'').startsWith('https')||String(req.headers.origin||'').startsWith('https://');
    if(req.method==='GET'||req.method==='HEAD'){
     if(route==='/api/health')return send(200,{ok:true,game:'flash-goal',version:VERSION});
     if(route==='/api/state'){const isStaff=staff(req);const st=sheet.status();return send(200,{...engine.view(),staff:isStaff,booth:isStaff,sheet:{connected:st.connected,mode:st.mode,lastOkAt:st.lastOkAt,link:st.link}});}
     if(route==='/api/admin/state'){requireStaff(req);return send(200,{...engine.adminView(),sheet:sheet.status()});}
     if(route==='/api/admin/sheet/script'){requireStaff(req);return send(200,sheet.script(),{'Content-Type':'text/plain; charset=utf-8'});}
     if(route==='/api/admin/export.csv'){
      requireStaff(req);
      const stamp=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta'}).format(clock());
      return send(200,engine.historyCsv(),{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':`attachment; filename="flash-goal-riwayat-${stamp}.csv"`});
     }
     if(route==='/api/admin/export.xlsx'){
      requireStaff(req);
      const stamp=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta'}).format(clock());
      return send(200,engine.historyXlsx(),{'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':`attachment; filename="flash-goal-laporan-${stamp}.xlsx"`});
     }
     throw fail('Rute tidak ditemukan.',404);
    }
    if(req.method!=='POST')throw fail('Metode tidak diizinkan.',405);
    const origin=req.headers.origin;
    if(origin!==`http://${hostHeader}`&&origin!==`https://${hostHeader}`)throw fail('Permintaan harus berasal dari situs ini.',403);
    if(req.headers['x-flashgoal-client']!=='web'||!String(req.headers['content-type']||'').startsWith('application/json'))throw fail('Permintaan harus berasal dari game.',403);
    if(route==='/api/admin/prize-image')requireStaff(req);
    const body=await readJson(req,route==='/api/admin/prize-image'?2*1024*1024:256*1024);
    if(route==='/api/login'){
     if(clock()<lockUntil)throw fail('Terlalu banyak percobaan. Tunggu 60 detik.',429);
     const auth=readAuth();
     if(!auth||!await checkPin(String(body.pin??''),auth)){
      attempts++;
      if(attempts>=5){attempts=0;lockUntil=clock()+60000;throw fail('Lima PIN salah. Login dikunci 60 detik.',429);}
      throw fail(`PIN salah. Sisa percobaan: ${5-attempts}.`,401);
     }
     attempts=0;
     const token=crypto.randomBytes(32).toString('hex');
     sessions.set(token,{expires:clock()+sessionTtl});
     return send(200,{ok:true},{'Set-Cookie':`${COOKIE}=${token}; Path=/api/; HttpOnly; SameSite=Strict${secure?'; Secure':''}`});
    }
    if(route==='/api/logout'){const token=tokenOf(req);if(token)sessions.delete(token);return send(200,{ok:true},{'Set-Cookie':`${COOKIE}=; Path=/api/; HttpOnly; SameSite=Strict; Max-Age=0`});}
    if(route==='/api/start'){
     /* 3.5 (keputusan pemilik 10 Des 2026): Game Resmi terbuka untuk semua pemain tanpa PIN.
        Main resmi selalu di mesin asli: stok berkurang dan tercatat ke Sheet1; Demo tetap mesin pribadi + Sheet2. */
     const official=body.official===true;
     return send(200,(official?engine:engineFor(req)).start(body.requestId,{official,auto:body.auto===true}));
    }
    if(route==='/api/play'){
     const target=engine.sessions.has(String(body.sessionId||''))?engine:engineFor(req);
     const reply=target.shoot(body.requestId,body.sessionId,body.aim||{});
     if(reply.done&&reply.result){
      if(reply.result.demo&&target!==engine)engine.recordDemo(reply.result);
      sheet.schedule();
     }
     return send(200,reply);
    }
    if(route.startsWith('/api/admin/')){
     requireStaff(req);
     const changed=view=>{sheet.schedule();return send(200,{...view,sheet:sheet.status()});};
     if(route==='/api/admin/settings')return changed(engine.updateSettings(body));
     if(route==='/api/admin/prizes')return changed(engine.updatePrizes(body.prizes));
     if(route==='/api/admin/prize-image'){
      const raw=String(body.data||'').replace(/^data:image\/[a-z]+;base64,/,'');
      if(!raw||raw.length>MAX_PHOTO*1.4||!/^[A-Za-z0-9+/=\s]+$/.test(raw))throw fail('Foto tidak valid atau lebih dari 1,2 MB.');
      const bytes=Buffer.from(raw,'base64');
      const ext=photoExt(bytes);
      if(!ext||bytes.length>MAX_PHOTO)throw fail('Foto harus PNG, JPG atau WebP maksimal 1,2 MB.');
      const id=String(body.id||'');
      if(!engine.state.prizes.some(prize=>prize.id===id))throw fail('Hadiah tidak ditemukan.',404);
      const base=id.toLowerCase().replace(/[^a-z0-9-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,48)||'hadiah';
      const name=`${base}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
      fs.writeFileSync(path.join(uploadsDir,name),bytes,{mode:0o644});
      return changed(engine.setPrizeImage(id,`/assets/uploads/${name}`));
     }
     if(route==='/api/admin/handed')return changed(engine.markHanded(body.id,body.handed!==false));
     if(route==='/api/admin/sheet')return send(200,{sheet:sheet.configure(body)});
     if(route==='/api/admin/sheet/test')return send(200,{...await sheet.test(),sheet:sheet.status()});
     if(route==='/api/admin/sheet/push'){await sheet.push();return send(200,{sheet:sheet.status()});}
     if(route==='/api/admin/sheet/pull'){const pulled=await sheet.pull();return send(200,{...pulled,...engine.adminView(),sheet:sheet.status()});}
    }
    throw fail('Rute tidak ditemukan.',404);
   }
   if(req.method!=='GET'&&req.method!=='HEAD')throw fail('Metode tidak diizinkan.',405);
   const uploaded=UPLOAD_ROUTE.exec(route);
   if(uploaded){
    const file=path.join(uploadsDir,uploaded[1]);
    if(!fs.existsSync(file))throw fail('Foto tidak ditemukan.',404);
    const bytes=fs.readFileSync(file);
    res.writeHead(200,{'Content-Type':TYPES['.'+uploaded[1].split('.').pop()],'Content-Length':bytes.length,'Cache-Control':'public, max-age=31536000, immutable'});
    return res.end(req.method==='HEAD'?undefined:bytes);
   }
   const relative=PAGES[route]||route;
   if(!PAGES[route]&&(!STATIC.test(route)||route.includes('..')))throw fail('Halaman tidak ditemukan.',404);
   const file=path.join(PUBLIC,relative);
   if(!file.startsWith(PUBLIC+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())throw fail('Halaman tidak ditemukan.',404);
   const type=TYPES[path.extname(file).toLowerCase()];
   if(!type)throw fail('Halaman tidak ditemukan.',404);
   const bytes=fs.readFileSync(file);
   const range=req.headers.range;
   if(range&&/^bytes=\d*-\d*$/.test(range)){
    const [a,b]=range.slice(6).split('-');
    const start=a===''?Math.max(0,bytes.length-Number(b)):Number(a);
    const end=b===''||a===''?bytes.length-1:Math.min(bytes.length-1,Number(b));
    if(Number.isNaN(start)||Number.isNaN(end)||start>end||start>=bytes.length){
     res.writeHead(416,{'Content-Range':`bytes */${bytes.length}`});
     return res.end();
    }
    const slice=bytes.subarray(start,end+1);
    res.writeHead(206,{'Content-Type':type,'Accept-Ranges':'bytes','Content-Range':`bytes ${start}-${end}/${bytes.length}`,'Content-Length':slice.length,'Cache-Control':'public, max-age=86400'});
    return res.end(req.method==='HEAD'?undefined:slice);
   }
   res.writeHead(200,{'Content-Type':type,'Accept-Ranges':'bytes','Content-Length':bytes.length,'Cache-Control':type.startsWith('text/html')?'no-cache':'public, max-age=86400'});
   res.end(req.method==='HEAD'?undefined:bytes);
  }catch(error){
   const status=error.status||500;
   if(!error.status)console.error(error);
   if(res.headersSent){res.end();return;}
   send(status,{error:error.status?error.message:'Kesalahan server.'});
  }
 });

 const bootSync=sheet.isReady()?setTimeout(()=>{sheet.push().catch(()=>{});},2000):null;
 bootSync?.unref?.();
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,host,resolve);});
 const address=server.address();
 const origin=typeof address==='object'&&address?`http://127.0.0.1:${address.port}`:undefined;
 return {server,engine,sheet,origin,async close(){clearTimeout(bootSync);sheet.close();await new Promise(resolve=>server.close(resolve));}};
}

module.exports={createApp,FileStore};

if(require.main===module){
 createApp({port:Number(process.env.PORT)||4410}).then(app=>console.log(`BIPY FLASH GOAL! v${VERSION} siap di ${app.origin} · PIN lokal 1234`));
}
