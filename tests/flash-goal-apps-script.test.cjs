'use strict';

/* 3.4: jalankan kode Apps Script asli (yang ditempel pemilik di Sheet) di atas
   tiruan SpreadsheetApp, supaya alur penuh teruji tanpa akun Google:
   main resmi → Sheet1 (stok + log + waktu), demo → Sheet2 (waktu), lalu
   petugas mengetik "Ubah Stok Ke" di Sheet1 → stok game berubah → kolom K dikosongkan. */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const vm=require('node:vm');
const {Engine,MemoryStore}=require('../games/flash-goal/core/engine.cjs');
const {SheetSync}=require('../games/flash-goal/sheet.cjs');

class FakeRange{
 constructor(sheet,row,col,rows=1,cols=1){Object.assign(this,{sheet,row,col,rows,cols});}
 setValues(values){
  assert.equal(values.length,this.rows,'jumlah baris setValues harus cocok');
  for(const [i,line] of values.entries()){
   assert.equal(line.length,this.cols,`jumlah kolom setValues harus cocok (baris ${this.row+i})`);
   for(const [j,value] of line.entries())this.sheet.put(this.row+i,this.col+j,value);
  }
  return this;
 }
 setValue(value){this.sheet.put(this.row,this.col,value);return this;}
 getValues(){
  const out=[];
  for(let i=0;i<this.rows;i++){const line=[];for(let j=0;j<this.cols;j++)line.push(this.sheet.get(this.row+i,this.col+j));out.push(line);}
  return out;
 }
 setFontWeight(){return this;}
 setBackground(){return this;}
 setFontColor(){return this;}
}

class FakeSheet{
 constructor(name){this.name=name;this.cells=new Map();}
 key(r,c){return `${r}:${c}`;}
 put(r,c,v){if(v===''||v===null||v===undefined)this.cells.delete(this.key(r,c));else this.cells.set(this.key(r,c),v);}
 get(r,c){return this.cells.has(this.key(r,c))?this.cells.get(this.key(r,c)):'';}
 getRange(r,c,rows,cols){return new FakeRange(this,r,c,rows,cols);}
 getLastRow(){let max=0;for(const k of this.cells.keys())max=Math.max(max,Number(k.split(':')[0]));return max;}
 getLastColumn(){let max=0;for(const k of this.cells.keys())max=Math.max(max,Number(k.split(':')[1]));return max;}
 clearContents(){this.cells.clear();}
 setFrozenRows(){}
 autoResizeColumns(){}
 getName(){return this.name;}
 find(text){for(const [k,v] of this.cells)if(String(v).includes(text))return k.split(':').map(Number);return null;}
}

function googleSandbox(){
 const sheets=[new FakeSheet('Sheet1'),new FakeSheet('Sheet2')];
 const ss={
  getName:()=>'Game BSI x Bpedia',
  getSheetByName:name=>sheets.find(s=>s.name===name)||null,
  getSheets:()=>sheets,
  insertSheet:name=>{const s=new FakeSheet(name);sheets.push(s);return s;}
 };
 const sandbox={
  SpreadsheetApp:{getActiveSpreadsheet:()=>ss},
  LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
  ContentService:{MimeType:{JSON:'json'},createTextOutput:text=>({text,setMimeType(){return this;}})}
 };
 return {sheets,sandbox};
}

test('kode Apps Script asli: Sheet1 resmi + waktu, Sheet2 demo + waktu, dan Ubah Stok Ke dari Sheet masuk ke game',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'fg-gas-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const engine=new Engine(new MemoryStore(),{rng:()=>0.42,now:()=>Date.parse('2026-12-10T03:15:00Z')});
 engine.updateSettings({mode:'live'});

 const {sheets,sandbox}=googleSandbox();
 let gas=null;
 const fetchImpl=async(url,opts)=>{
  assert.match(url,/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/);
  const out=gas.doPost({postData:{contents:opts.body}});
  return {ok:true,status:200,text:async()=>out.text};
 };
 const sync=new SheetSync({dir,engine,fetchImpl,pullMs:0,debounceMs:0,credentialsPath:null});
 t.after(()=>sync.close());
 gas=vm.runInNewContext(`${sync.script()}\n;({doPost,doGet});`,sandbox);
 assert.ok(JSON.parse(gas.doGet().text).ok);

 // Main resmi sekali & demo sekali.
 const official=engine.start('req-official-0001',{official:true,auto:true});
 let last;for(let i=0;i<3;i++)last=engine.shoot(`req-official-shot-${i}`,official.sessionId,{x:0,y:0.5,power:0.7,flashMs:100});
 assert.equal(last.done,true);
 const won=last.result.prize.id;
 const demo=engine.start('req-demo-0001',{auto:false});
 for(let i=0;i<3;i++)engine.shoot(`req-demo-shot-${i}`,demo.sessionId,{x:1.5,y:1.5,power:0.5,flashMs:100});

 sync.configure({url:'https://script.google.com/macros/s/AKfycbx1234567890ABCDEFGHIJKLMN/exec'});
 const tested=await sync.test();
 assert.equal(tested.name,'Game BSI x Bpedia');

 const [s1,s2]=sheets;
 assert.match(String(s1.get(1,1)),/SHEET 1: GAME RESMI/);
 assert.equal(s1.get(2,11),'Ubah Stok Ke');
 const ids=[];for(let r=3;r<=10;r++)ids.push(s1.get(r,1));
 assert.equal(ids.length,8);
 assert.ok(ids.includes('bpfolka-500k'));
 const wonRow=3+ids.indexOf(won);
 assert.equal(s1.get(wonRow,7),engine.state.prizes.find(p=>p.id===won).stock,'Sisa Stok di Sheet1 = stok game');
 const logHead=s1.find('Waktu Didapatkan (WIB)');
 assert.ok(logHead,'header log Sheet1 ada');
 const firstLog=logHead[0]+1;
 assert.equal(s1.get(firstLog,1),last.result.id);
 assert.match(String(s1.get(firstLog,2)),/\d{1,2}\/\d{1,2}\/\d{2,4}/,'waktu didapatkan tertulis di Sheet1');
 assert.match(String(s2.get(1,1)),/SHEET 2: MODE DEMO/);
 const demoHead=s2.find('Waktu Didapatkan (WIB)');
 assert.match(String(s2.get(demoHead[0]+1,1)),/^DEMO-/);
 assert.match(String(s2.get(demoHead[0]+1,2)),/\d{1,2}\/\d{1,2}\/\d{2,4}/,'waktu didapatkan tertulis di Sheet2');

 // Petugas mengetik stok baru di kolom K Sheet1.
 const row500=3+ids.indexOf('bpfolka-500k');
 s1.put(row500,11,2);
 const pulled=await sync.pull();
 assert.equal(pulled.changed,1);
 assert.equal(engine.state.prizes.find(p=>p.id==='bpfolka-500k').stock,2,'stok game ikut Sheet');
 assert.equal(s1.get(row500,11),'','kolom Ubah Stok Ke dikosongkan setelah dipakai');
 await sync.push();
 assert.equal(s1.get(row500,7),2,'Sisa Stok di Sheet1 ikut diperbarui');

 // Kode rahasia salah ditolak.
 const bad=JSON.parse(gas.doPost({postData:{contents:JSON.stringify({secret:'salah',action:'ping'})}}).text);
 assert.equal(bad.ok,false);
});
