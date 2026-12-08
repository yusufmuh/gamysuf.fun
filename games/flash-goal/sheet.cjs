'use strict';

/* Sinkron Google Sheet untuk atasan: stok hadiah, laporan main resmi dan
   ringkasan. Server mengirim isi lengkap ke Web App Apps Script milik
   pemilik (bukan akun Google kita), jadi tidak perlu kunci API atau login.
   - Kirim: otomatis beberapa detik setelah main resmi atau perubahan panel.
   - Ambil: kolom "Ubah stok ke" di Sheet dibaca tiap 90 detik (dan lewat
     tombol panel), diterapkan ke stok, lalu dikosongkan.
   URL hanya boleh https://script.google.com/macros/s/<id>/exec (cegah SSRF). */
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {fail}=require('./core/engine.cjs');

const URL_PATTERN=/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,200}\/exec$/;
const SHEET_LINK=/^https:\/\/docs\.google\.com\/spreadsheets\/d\/[A-Za-z0-9_-]{20,100}(?:\/[^\s<>"]*)?$/;

class SheetSync{
 constructor({dir,engine,fetchImpl=globalThis.fetch,now=()=>Date.now(),debounceMs=3000,pullMs=90000,log=console}){
  this.file=path.join(dir,'sheet.json');
  this.engine=engine;this.fetch=fetchImpl;this.now=now;this.debounceMs=debounceMs;this.log=log;
  this.data=this.read();
  if(!this.data.secret){this.data.secret=crypto.randomBytes(18).toString('base64url');this.write();}
  this.timer=null;this.running=null;this.again=false;
  this.poll=pullMs>0?setInterval(()=>{if(this.data.url)this.pull().catch(()=>{});},pullMs):null;
  this.poll?.unref?.();
 }

 read(){try{return JSON.parse(fs.readFileSync(this.file,'utf8'));}catch{return {};}}
 write(){
  const tmp=`${this.file}.tmp`;
  fs.writeFileSync(tmp,JSON.stringify(this.data),{mode:0o600});
  fs.renameSync(tmp,this.file);
 }

 status(){
  const {url,link,lastOkAt,lastError,lastErrorAt,lastPullAt,lastPullChanged}=this.data;
  return {connected:Boolean(url),url:url||'',link:link||'',lastOkAt:lastOkAt||null,lastError:lastError||null,lastErrorAt:lastErrorAt||null,lastPullAt:lastPullAt||null,lastPullChanged:lastPullChanged??null};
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
   this.data.link=value||undefined;
  }
  this.write();
  return this.status();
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

 /* Kirim isi lengkap; tidak pernah menumpuk dua kiriman bersamaan. */
 async push(){
  if(this.running){this.again=true;return this.running;}
  this.running=(async()=>{
   try{
    const reply=await this.call('snapshot',{data:this.engine.sheetSnapshot()});
    this.data.lastOkAt=this.now();this.data.lastError=undefined;this.write();
    return reply;
   }finally{
    this.running=null;
    if(this.again){this.again=false;this.schedule();}
   }
  })();
  return this.running;
 }

 schedule(){
  if(!this.data.url)return;
  clearTimeout(this.timer);
  this.timer=setTimeout(()=>{this.push().catch(error=>this.log.warn?.(`Sheet Flash Goal: ${error.message}`));},this.debounceMs);
  this.timer.unref?.();
 }

 /* Ambil perubahan stok yang diketik di kolom "Ubah stok ke". */
 async pull(){
  const reply=await this.call('stock');
  const rows=(Array.isArray(reply.stock)?reply.stock:[]).filter(row=>row&&row.id!==undefined&&Number.isFinite(Number(row.stock)));
  const {changed}=this.engine.applyStock(rows);
  this.data.lastPullAt=this.now();this.data.lastPullChanged=changed;this.write();
  if(rows.length)await this.call('clearPending',{rows:rows.map(row=>({id:String(row.id),stock:row.stock}))});
  if(changed)this.schedule();
  return {changed,rows:rows.length};
 }

 async test(){
  const reply=await this.call('ping');
  this.data.lastOkAt=this.now();this.data.lastError=undefined;this.write();
  await this.push();
  return {name:reply.name||''};
 }

 close(){clearTimeout(this.timer);if(this.poll)clearInterval(this.poll);}

 /* Kode Apps Script yang ditempel pemilik di Sheet (Ekstensi → Apps Script). */
 script(){
  return APPS_SCRIPT.replace('__RAHASIA__',this.data.secret);
 }
}

const APPS_SCRIPT=`/* BIPY FLASH GOAL! → Google Sheet (stok, laporan, ringkasan).
   Tempel seluruh kode ini di Ekstensi → Apps Script, simpan, lalu
   Terapkan → Deployment baru → Jenis: Aplikasi web → Jalankan sebagai: Saya,
   Yang memiliki akses: Siapa saja. Salin URL Web App ke panel petugas.
   Kode rahasia di bawah membuat hanya server game yang bisa menulis. */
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

function doGet() { return jawab({ ok: true, info: 'BIPY FLASH GOAL! siap menerima data.' }); }

function jawab(isi) { return ContentService.createTextOutput(JSON.stringify(isi)).setMimeType(ContentService.MimeType.JSON); }

function lembar(ss, nama) { return ss.getSheetByName(nama) || ss.insertSheet(nama); }

function kepala(sh, judul) {
  sh.getRange(1, 1, 1, judul.length).setValues([judul]).setFontWeight('bold').setBackground(NAVY).setFontColor('#ffffff');
  sh.setFrozenRows(1);
}

function tulis(ss, d) {
  // Stok Hadiah: kolom H "Ubah stok ke" boleh diisi atasan/petugas; dipertahankan sampai server menerapkannya.
  const st = lembar(ss, 'Stok Hadiah');
  const lama = {};
  if (st.getLastRow() > 1) st.getRange(2, 1, st.getLastRow() - 1, 8).getValues().forEach(r => { if (r[0] && r[7] !== '') lama[String(r[0])] = r[7]; });
  st.clearContents();
  kepala(st, ['ID', 'Hadiah', 'Kelas', 'Jenis', 'Sisa stok', 'Sudah keluar', 'Aktif', 'Ubah stok ke']);
  const stok = (d.stock || []).map(p => [p.id, p.name, p.tier, p.kind, p.stock, p.given, p.active, lama[p.id] !== undefined ? lama[p.id] : '']);
  if (stok.length) st.getRange(2, 1, stok.length, 8).setValues(stok);
  st.getRange(1, 8).setBackground(PINK);
  st.autoResizeColumns(1, 8);

  const lp = lembar(ss, 'Laporan Main');
  lp.clearContents();
  kepala(lp, ['Kode', 'Waktu (WIB)', 'No. pesanan', 'Total belanja', 'Cara main', 'Poin', 'Gol', 'FLASH GOAL', 'Hadiah', 'Kelas', 'Diserahkan']);
  const rows = d.report || [];
  if (rows.length) {
    lp.getRange(2, 3, rows.length, 1).setNumberFormat('@'); // nomor pesanan tetap teks (0001 tidak jadi 1)
    lp.getRange(2, 1, rows.length, 11).setValues(rows);
  }
  lp.autoResizeColumns(1, 11);

  const rk = lembar(ss, 'Ringkasan');
  rk.clearContents();
  const s = d.summary || {};
  const isi = [
    ['BIPY FLASH GOAL! · Bpedia × BSI FLASH 2027', ''],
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
  return st.getRange(2, 1, st.getLastRow() - 1, 8).getValues()
    .filter(r => r[0] && r[7] !== '' && !isNaN(Number(r[7])))
    .map(r => ({ id: String(r[0]), stock: Math.round(Number(r[7])) }));
}

// Kosongkan hanya sel yang nilainya masih sama dengan yang sudah diterapkan,
// supaya angka baru yang diketik sesudahnya tidak ikut terhapus.
function kosongkanUbahStok(ss, rows) {
  const st = ss.getSheetByName('Stok Hadiah');
  if (!st || st.getLastRow() < 2) return;
  const sudah = {};
  rows.forEach(r => { sudah[String(r.id)] = Number(r.stock); });
  const nilai = st.getRange(2, 1, st.getLastRow() - 1, 8).getValues();
  nilai.forEach((r, i) => { const id = String(r[0]); if (sudah[id] !== undefined && Math.round(Number(r[7])) === sudah[id]) st.getRange(i + 2, 8).setValue(''); });
}
`;

module.exports={SheetSync,URL_PATTERN};
