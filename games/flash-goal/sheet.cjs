'use strict';

/* Sinkron Google Sheet untuk atasan (stok hadiah, laporan main resmi, ringkasan).
   Mendukung dua jalur:
   1. Web App Apps Script (tanpa kunci API — tempel kode dari panel petugas ke
      Ekstensi → Apps Script di Sheet atasan, lalu salin URL /exec).
   2. Google Sheets API v4 langsung (otomatis aktif jika server memiliki file
      kredensial `FLASH_GOAL_SHEETS_CREDENTIALS` atau `BIPY_SHEETS_CREDENTIALS`
      dan Sheet sudah dibagikan ke service account).
   Link default diarahkan ke Sheet resmi Bpedia × BSI:
   https://docs.google.com/spreadsheets/d/1n58ZWzUSLd-dvONGHAFO_P8ycQYPgwPD0WM15_cWLGQ/edit?usp=sharing */
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {fail,DEFAULT_SHEET_LINK,DEFAULT_SHEET_ID}=require('./core/engine.cjs');

const URL_PATTERN=/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,200}\/exec$/;
const SHEET_LINK=/^https:\/\/docs\.google\.com\/spreadsheets\/d\/([A-Za-z0-9_-]{20,100})(?:\/[^\s<>"]*)?$/;

function sheetIdFromLink(link){
 const m=SHEET_LINK.exec(String(link||'').trim());
 return m?m[1]:DEFAULT_SHEET_ID;
}

class SheetSync{
 constructor({dir,engine,fetchImpl=globalThis.fetch,now=()=>Date.now(),debounceMs=3000,pullMs=90000,log=console,credentialsPath=null,spreadsheetId=null}={}){
  this.file=path.join(dir,'sheet.json');
  this.engine=engine;this.fetch=fetchImpl;this.now=now;this.debounceMs=debounceMs;this.log=log;
  const siblingCred=dir?path.join(dir,'..','sling','sheets-service-account.json'):null;
  this.credentialsPath=credentialsPath!==undefined?credentialsPath:(process.env.FLASH_GOAL_SHEETS_CREDENTIALS||process.env.BIPY_SHEETS_CREDENTIALS||process.env.GOOGLE_APPLICATION_CREDENTIALS||(siblingCred&&fs.existsSync(siblingCred)?siblingCred:null));
  this.overrideSpreadsheetId=spreadsheetId||process.env.FLASH_GOAL_SHEETS_ID||null;
  this.tokenCache=null;
  this.data=this.read();
  if(!this.data.secret){this.data.secret=crypto.randomBytes(18).toString('base64url');this.write();}
  if(!this.data.link){this.data.link=DEFAULT_SHEET_LINK;this.write();}
  this.timer=null;this.running=null;this.again=false;
  this.poll=pullMs>0?setInterval(()=>{if(this.isReady())this.pull().catch(()=>{});},pullMs):null;
  this.poll?.unref?.();
 }

 hasDirectCreds(){
  return Boolean(this.credentialsPath&&fs.existsSync(this.credentialsPath));
 }

 activeMode(){
  if(this.data.url)return 'apps-script';
  if(this.hasDirectCreds())return 'service-account';
  return 'unconfigured';
 }

 isReady(){
  return this.activeMode()!=='unconfigured';
 }

 read(){try{return JSON.parse(fs.readFileSync(this.file,'utf8'));}catch{return {};}}
 write(){
  const tmp=`${this.file}.tmp`;
  fs.writeFileSync(tmp,JSON.stringify(this.data),{mode:0o600});
  fs.renameSync(tmp,this.file);
 }

 status(){
  const {url,link,lastOkAt,lastError,lastErrorAt,lastPullAt,lastPullChanged}=this.data;
  const mode=this.activeMode();
  return {
   connected:mode!=='unconfigured',
   mode,
   url:url||'',
   link:link||DEFAULT_SHEET_LINK,
   lastOkAt:lastOkAt||null,
   lastError:lastError||null,
   lastErrorAt:lastErrorAt||null,
   lastPullAt:lastPullAt||null,
   lastPullChanged:lastPullChanged??null
  };
 }

 configure({url,link}={}){
  if(url!==undefined){
   const value=String(url||'').trim();
   if(value&&!URL_PATTERN.test(value))throw fail('URL Web App harus berbentuk https://script.google.com/macros/s/…/exec');
   this.data.url=value||undefined;
   this.data.lastError=undefined;
  }
  if(link!==undefined){
   const value=String(link||'').trim();
   if(value&&!SHEET_LINK.test(value))throw fail('Link Sheet harus link docs.google.com/spreadsheets.');
   this.data.link=value||DEFAULT_SHEET_LINK;
  }
  this.write();
  return this.status();
 }

 async directToken(){
  if(this.tokenCache&&this.tokenCache.until>this.now())return this.tokenCache.token;
  const cred=JSON.parse(fs.readFileSync(this.credentialsPath,'utf8'));
  const fields={};
  if(cred.type==='service_account'&&cred.client_email&&cred.private_key){
   const iat=Math.floor(this.now()/1000);
   const enc=v=>Buffer.from(JSON.stringify(v)).toString('base64url');
   const unsigned=`${enc({alg:'RS256',typ:'JWT'})}.${enc({iss:cred.client_email,scope:'https://www.googleapis.com/auth/spreadsheets',aud:'https://oauth2.googleapis.com/token',iat,exp:iat+3600})}`;
   fields.grant_type='urn:ietf:params:oauth:grant-type:jwt-bearer';
   fields.assertion=`${unsigned}.${crypto.createSign('RSA-SHA256').update(unsigned).sign(cred.private_key).toString('base64url')}`;
  }else if(cred.type==='authorized_user'&&cred.client_id&&cred.client_secret&&cred.refresh_token){
   Object.assign(fields,{grant_type:'refresh_token',client_id:cred.client_id,client_secret:cred.client_secret,refresh_token:cred.refresh_token});
  }else throw fail('Format kredensial Google Sheets tidak dikenali.',503);
  const res=await this.fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(fields)});
  const json=await res.json().catch(()=>({}));
  if(!res.ok||!json.access_token)throw fail(`Otorisasi Google gagal (HTTP ${res.status}).`,502);
  this.tokenCache={token:json.access_token,until:this.now()+Math.max(60,(Number(json.expires_in)||3600)-120)*1000};
  return json.access_token;
 }

 async directApi(suffix,body){
  const id=this.overrideSpreadsheetId||sheetIdFromLink(this.data.link);
  const token=await this.directToken();
  const res=await this.fetch(`https://sheets.googleapis.com/v4/spreadsheets/${id}${suffix}`,{
   method:body?'POST':'GET',
   headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},
   body:body?JSON.stringify(body):undefined
  });
  const json=await res.json().catch(()=>({}));
  if(!res.ok)throw fail(json.error?.message||`Google Sheets menolak (HTTP ${res.status}). Pastikan Sheet dibagikan ke service account atau gunakan Apps Script.`,502);
  return json;
 }

 async directPush(snap){
  const meta=await this.directApi('?fields=properties.title,sheets.properties');
  const existing=new Map((meta.sheets||[]).map(s=>[s.properties.title,s.properties.sheetId]));
  const needed=['Ringkasan','Stok Hadiah','Laporan Main'];
  const missing=needed.filter(name=>!existing.has(name));
  if(missing.length){
   const added=await this.directApi(':batchUpdate',{requests:missing.map(title=>({addSheet:{properties:{title,gridProperties:{frozenRowCount:1}}}}))});
   for(const rep of added.replies||[])if(rep.addSheet)existing.set(rep.addSheet.properties.title,rep.addSheet.properties.sheetId);
  }
  const existingStock=await this.directApi('/values/'+encodeURIComponent("'Stok Hadiah'!A2:J200")+'?valueRenderOption=UNFORMATTED_VALUE').catch(()=>({values:[]}));
  const pendingMap={};
  for(const row of existingStock.values||[])if(row[0]&&row[9]!==''&&row[9]!==undefined)pendingMap[String(row[0])]=row[9];
  const s=snap.summary;
  const ringkasanRows=[
   ['BIPY FLASH GOAL! · Bpedia × BSI FLASH 2027',''],
   ['Diperbarui (WIB)',snap.updatedAt],
   ['Mode',s.mode],['Total main resmi',s.plays],['Main resmi hari ini',s.todayPlays],
   ['Hadiah sudah diserahkan',s.handed],['Hadiah Utama keluar',s.utama],['Hadiah Spesial keluar',s.spesial],
   ['Hadiah Hiburan keluar',s.hiburan],['Sisa stok Utama',s.stockUtama],['Sisa stok Spesial',s.stockSpesial],
   ['Sisa stok Hiburan',s.stockHiburan],['Sisa stok total',s.stock]
  ];
  const stokRows=[
   ['ID','Hadiah','Kelas','Jenis','Kode Voucher','Min. Belanja','Sisa stok','Sudah keluar','Aktif','Ubah stok ke'],
   ...snap.stock.map(p=>[p.id,p.name,p.tier,p.kind,p.voucherCode,p.minimumPurchase,p.stock,p.given,p.active,pendingMap[p.id]??''])
  ];
  const laporanRows=[
   ['Kode','Waktu (WIB)','No. pesanan','Total belanja','Cara main','Poin','Gol','FLASH GOAL','Hadiah','Kelas','Kode Voucher','Diserahkan'],
   ...snap.report
  ];
  const cellVal=v=>typeof v==='number'?{numberValue:v}:{stringValue:String(v??'')};
  const writeReq=(title,rows)=>({
   updateCells:{
    start:{sheetId:existing.get(title),rowIndex:0,columnIndex:0},
    rows:rows.map(r=>({values:r.map(v=>({userEnteredValue:cellVal(v)}))})),
    fields:'userEnteredValue'
   }
  });
  await this.directApi(':batchUpdate',{requests:[writeReq('Ringkasan',ringkasanRows),writeReq('Stok Hadiah',stokRows),writeReq('Laporan Main',laporanRows)]});
  return {ok:true,name:meta.properties?.title||''};
 }

 async directPull(){
  const res=await this.directApi('/values/'+encodeURIComponent("'Stok Hadiah'!A2:J200")+'?valueRenderOption=UNFORMATTED_VALUE');
  const rows=[];
  (res.values||[]).forEach((r,idx)=>{
   if(r[0]&&r[9]!==''&&r[9]!==undefined&&Number.isFinite(Number(r[9]))){
    rows.push({id:String(r[0]),stock:Math.round(Number(r[9])),rowNum:idx+2});
   }
  });
  const {changed}=this.engine.applyStock(rows);
  if(rows.length){
   const meta=await this.directApi('?fields=sheets.properties');
   const st=meta.sheets?.find(s=>s.properties.title==='Stok Hadiah');
   if(st){
    await this.directApi(':batchUpdate',{requests:rows.map(r=>({
     updateCells:{start:{sheetId:st.properties.sheetId,rowIndex:r.rowNum-1,columnIndex:9},rows:[{values:[{userEnteredValue:{stringValue:''}}]}],fields:'userEnteredValue'}
    }))});
   }
  }
  return {changed,rows:rows.length};
 }

 async call(action,extra={}){
  if(!this.data.url)throw fail('Google Sheet belum tersambung.',409);
  if(typeof this.fetch!=='function')throw fail('Server ini tidak bisa menghubungi Google.',503);
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),25000);
  try{
   const response=await this.fetch(this.data.url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({secret:this.data.secret,action,...extra}),redirect:'follow',signal:controller.signal});
   const text=await response.text();
   let json;try{json=JSON.parse(text);}catch{throw fail('Balasan Google bukan JSON. Pastikan Web App di-deploy dengan akses "Siapa saja".',502);}
   if(!response.ok||!json.ok)throw fail(json.error||`Google menolak (HTTP ${response.status}).`,502);
   return json;
  }catch(error){
   const message=error.name==='AbortError'?'Google tidak menjawab dalam 25 detik.':error.status?error.message:`Tidak bisa menghubungi Google: ${error.message}`;
   this.data.lastError=message;this.data.lastErrorAt=this.now();this.write();
   throw fail(message,error.status||502);
  }finally{clearTimeout(timeout);}
 }

 async push(){
  if(this.running){this.again=true;return this.running;}
  this.running=(async()=>{
   try{
    const mode=this.activeMode();
    if(mode==='unconfigured')throw fail('Google Sheet belum tersambung.',409);
    const snap=this.engine.sheetSnapshot();
    const reply=mode==='apps-script'?await this.call('snapshot',{data:snap}):await this.directPush(snap);
    this.data.lastOkAt=this.now();this.data.lastError=undefined;this.write();
    return reply;
   }catch(error){
    this.data.lastError=error.message;this.data.lastErrorAt=this.now();this.write();
    throw error;
   }finally{
    this.running=null;
    if(this.again){this.again=false;this.schedule();}
   }
  })();
  return this.running;
 }

 schedule(){
  if(!this.isReady())return;
  clearTimeout(this.timer);
  this.timer=setTimeout(()=>{this.push().catch(error=>this.log.warn?.(`Sheet Flash Goal: ${error.message}`));},this.debounceMs);
  this.timer.unref?.();
 }

 async pull(){
  const mode=this.activeMode();
  if(mode==='unconfigured')throw fail('Google Sheet belum tersambung.',409);
  if(mode==='service-account'){
   const res=await this.directPull();
   this.data.lastPullAt=this.now();this.data.lastPullChanged=res.changed;this.data.lastError=undefined;this.write();
   if(res.changed)this.schedule();
   return res;
  }
  const reply=await this.call('stock');
  const rows=(Array.isArray(reply.stock)?reply.stock:[]).filter(row=>row&&row.id!==undefined&&Number.isFinite(Number(row.stock)));
  const {changed}=this.engine.applyStock(rows);
  this.data.lastPullAt=this.now();this.data.lastPullChanged=changed;this.write();
  if(rows.length)await this.call('clearPending',{rows:rows.map(row=>({id:String(row.id),stock:row.stock}))});
  if(changed)this.schedule();
  return {changed,rows:rows.length};
 }

 async test(){
  const mode=this.activeMode();
  if(mode==='unconfigured')throw fail('Google Sheet belum tersambung.',409);
  if(mode==='service-account'){
   const reply=await this.push();
   return {name:reply.name||''};
  }
  const reply=await this.call('ping');
  this.data.lastOkAt=this.now();this.data.lastError=undefined;this.write();
  await this.push();
  return {name:reply.name||''};
 }

 close(){clearTimeout(this.timer);if(this.poll)clearInterval(this.poll);}

 script(){
  return APPS_SCRIPT.replace('__RAHASIA__',this.data.secret);
 }
}

const APPS_SCRIPT=`/* BIPY FLASH GOAL! 3.0 → Google Sheet (Stok Hadiah, Laporan Main, Ringkasan).
   Tempel seluruh kode ini di Ekstensi → Apps Script, simpan, lalu:
   Terapkan → Deployment baru → Jenis: Aplikasi web → Jalankan sebagai: Saya,
   Yang memiliki akses: Siapa saja. Salin URL Web App (/exec) ke panel petugas. */
const RAHASIA = '__RAHASIA__';
const NAVY = '#0a1440', PINK = '#e62b5e';

function doPost(e) {
  let body = {};
  try { body = JSON.parse(e.postData.contents || '{}'); } catch (err) { return jawab({ ok: false, error: 'Data tidak valid' }); }
  if (body.secret !== RAHASIA) return jawab({ ok: false, error: 'Kode rahasia salah. Salin ulang kode dari panel petugas.' });
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const kunci = LockService.getScriptLock();
  kunci.waitLock(20000);
  try {
    if (body.action === 'ping') return jawab({ ok: true, name: ss.getName() });
    if (body.action === 'snapshot') { tulis(ss, body.data); return jawab({ ok: true }); }
    if (body.action === 'stock') return jawab({ ok: true, stock: bacaUbahStok(ss) });
    if (body.action === 'clearPending') { kosongkanUbahStok(ss, body.rows || []); return jawab({ ok: true }); }
    return jawab({ ok: false, error: 'Aksi tidak dikenal' });
  } finally { kunci.releaseLock(); }
}

function doGet() { return jawab({ ok: true, info: 'BIPY FLASH GOAL! 3.0 siap menerima data.' }); }
function jawab(isi) { return ContentService.createTextOutput(JSON.stringify(isi)).setMimeType(ContentService.MimeType.JSON); }
function lembar(ss, nama) { return ss.getSheetByName(nama) || ss.insertSheet(nama); }

function kepala(sh, judul) {
  sh.getRange(1, 1, 1, judul.length).setValues([judul]).setFontWeight('bold').setBackground(NAVY).setFontColor('#ffffff');
  sh.setFrozenRows(1);
}

function tulis(ss, d) {
  // Stok Hadiah: kolom J "Ubah stok ke" boleh diisi atasan/petugas; otomatis dibaca server tiap ±90 detik.
  const st = lembar(ss, 'Stok Hadiah');
  const lama = {};
  if (st.getLastRow() > 1) {
    const cols = Math.min(10, st.getLastColumn());
    st.getRange(2, 1, st.getLastRow() - 1, cols).getValues().forEach(r => {
      const val = cols >= 10 ? r[9] : (cols >= 8 ? r[7] : '');
      if (r[0] && val !== '') lama[String(r[0])] = val;
    });
  }
  st.clearContents();
  kepala(st, ['ID', 'Hadiah', 'Kelas', 'Jenis', 'Kode Voucher', 'Min. Belanja', 'Sisa stok', 'Sudah keluar', 'Aktif', 'Ubah stok ke']);
  const stok = (d.stock || []).map(p => [p.id, p.name, p.tier, p.kind, p.voucherCode || '', p.minimumPurchase || 0, p.stock, p.given, p.active, lama[p.id] !== undefined ? lama[p.id] : '']);
  if (stok.length) st.getRange(2, 1, stok.length, 10).setValues(stok);
  st.getRange(1, 10).setBackground(PINK);
  st.autoResizeColumns(1, 10);

  const lp = lembar(ss, 'Laporan Main');
  lp.clearContents();
  kepala(lp, ['Kode', 'Waktu (WIB)', 'No. pesanan', 'Total belanja', 'Cara main', 'Poin', 'Gol', 'FLASH GOAL', 'Hadiah', 'Kelas', 'Kode Voucher', 'Diserahkan']);
  const rows = d.report || [];
  if (rows.length) {
    lp.getRange(2, 3, rows.length, 1).setNumberFormat('@');
    lp.getRange(2, 1, rows.length, 12).setValues(rows);
  }
  lp.autoResizeColumns(1, 12);

  const rk = lembar(ss, 'Ringkasan');
  rk.clearContents();
  const s = d.summary || {};
  const isi = [
    ['BIPY FLASH GOAL! 3.0 · Bpedia × BSI FLASH 2027', ''],
    ['Diperbarui (WIB)', d.updatedAt || ''],
    ['Mode', s.mode],
    ['Total main resmi', s.plays],
    ['Main resmi hari ini', s.todayPlays],
    ['Hadiah sudah diserahkan', s.handed],
    ['Hadiah Utama keluar', s.utama],
    ['Hadiah Spesial keluar', s.spesial],
    ['Hadiah Hiburan keluar', s.hiburan],
    ['Sisa stok Utama', s.stockUtama],
    ['Sisa stok Spesial', s.stockSpesial],
    ['Sisa stok Hiburan', s.stockHiburan],
    ['Sisa stok total', s.stock]
  ];
  rk.getRange(1, 1, isi.length, 2).setValues(isi);
  rk.getRange(1, 1, 1, 2).setFontWeight('bold').setBackground(NAVY).setFontColor('#ffffff');
  rk.autoResizeColumns(1, 2);
}

function bacaUbahStok(ss) {
  const st = ss.getSheetByName('Stok Hadiah');
  if (!st || st.getLastRow() < 2) return [];
  const cols = Math.min(10, st.getLastColumn());
  const idx = cols >= 10 ? 9 : 7;
  return st.getRange(2, 1, st.getLastRow() - 1, cols).getValues()
    .filter(r => r[0] && r[idx] !== '' && !isNaN(Number(r[idx])))
    .map(r => ({ id: String(r[0]), stock: Math.round(Number(r[idx])) }));
}

function kosongkanUbahStok(ss, rows) {
  const st = ss.getSheetByName('Stok Hadiah');
  if (!st || st.getLastRow() < 2) return;
  const cols = Math.min(10, st.getLastColumn());
  const idx = cols >= 10 ? 9 : 7;
  const sudah = {};
  rows.forEach(r => { sudah[String(r.id)] = Number(r.stock); });
  const nilai = st.getRange(2, 1, st.getLastRow() - 1, cols).getValues();
  nilai.forEach((r, i) => { const id = String(r[0]); if (sudah[id] !== undefined && Math.round(Number(r[idx])) === sudah[id]) st.getRange(i + 2, idx + 1).setValue(''); });
}
`;

module.exports={SheetSync,URL_PATTERN};
