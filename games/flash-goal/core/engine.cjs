'use strict';

/* Mesin BIPY FLASH GOAL! 3.5: adu penalti futsal 3D dengan 3 nyawa (3 tendangan).
   - Katalog 8 hadiah booth Bpedia × BSI FLASH 2027 (BPFOLKA500/100/25/50,
     Cermin Lipat 3D, Sisir, Salsa Vinilash, Salsa Eyebrows) dengan peluang
     kelas bawaan 10% Utama / 40% Spesial / 50% Biasa, tanpa gacha fanservice.
   - Server menentukan hasil tiap tendangan (gol, FLASH GOAL, ditepis kiper,
     kena tiang, melenceng), menghitung poin, lalu SELALU memberi satu hadiah.
   - Main resmi hanya dari perangkat booth yang dibuka PIN petugas; pemain
     langsung main tanpa mengetik nomor pesanan (dicek petugas di aplikasi).
   - Mendukung ekspor CSV & Excel (.xlsx) multi-tab + sinkron Google Sheet
     (Sheet1 Game Resmi, Sheet2 Mode Demo beserta waktu didapatkan). */
const crypto=require('node:crypto');
const {zipSync}=require('fflate');

const VERSION='3.5.0';
const DEFAULT_SHEET_LINK='https://docs.google.com/spreadsheets/d/1n58ZWzUSLd-dvONGHAFO_P8ycQYPgwPD0WM15_cWLGQ/edit?usp=sharing';
const DEFAULT_SHEET_ID='1n58ZWzUSLd-dvONGHAFO_P8ycQYPgwPD0WM15_cWLGQ';
const fail=(message,status=400)=>Object.assign(new Error(message),{status});

const KEEPER={mudah:0.28,sedang:0.42,sulit:0.56};
const KINDS=['voucher','product'];
const TIERS=['utama','spesial','hiburan'];
const TIER_NAME={utama:'Hadiah Utama',spesial:'Hadiah Spesial',hiburan:'Hadiah Biasa'};
const POINTS={goal:1000,flash:1000,post:200,save:100,miss:0};
const FLASH_PERIOD=900;
const FLASH_LIT=580;
const FLASH_STEPS=8;
const CODE_ALPHABET='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/* Seluruh foto hadiah aktif (BPFOLKA + Cermin + Sisir + Salsa) serta katalog
   cadangan Bpedia agar petugas tetap bisa menambah hadiah ekstra di admin. */
const IMAGES=Object.freeze([
 'voucher-500k.webp','voucher-100k.webp','voucher-50.webp','voucher-25.webp',
 'cermin-lipat-3d.webp','sisir.webp','salsa-vinylash.webp','salsa-eyebrow-ash.webp',
 'kuas-hello-kitty.webp','kuas-doraemon.webp','saput-mickey.webp','animate-lip-serum.webp',
 'bundling-1.webp','bundling-2.webp','bundling-3.webp','kuas-cony.webp',
 'foundation-04.jpg','foundation-03.jpg','duo.jpg','stick.jpg','powder-000.jpg',
 'creamy-rd01.jpg','creamy-or01.jpg','glossy-g03.jpg','watery-nu02.jpg','balm-pk01.jpg'
]);
const imagePath=name=>`/assets/products/${name}`;
/* Foto hadiah asli yang diunggah petugas dari panel admin (disimpan di folder data server). */
const UPLOAD_IMAGE=/^\/assets\/uploads\/[a-z0-9-]{1,48}-[a-f0-9]{8}\.(?:webp|png|jpg)$/;

/* Katalog resmi Bpedia × BSI FLASH (10% Utama / 40% Spesial / 50% Biasa):
   - Utama (10%): BPFOLKA500 (ptng 500k, minbel 750k, qty 4)
   - Spesial (40%): BPFOLKA100 (17), Cermin Lipat 3D Kecil (48), Sisir (52)
   - Biasa (50%): Salsa Vinilash (100), Salsa Eyebrows Ash Brown (100),
     BPFOLKA25 (17), BPFOLKA50 (19). */
function defaultPrizes(){
 const P=(id,name,image,tier,stock,kind='product',detail='',voucherCode='',minimumPurchase=0)=>({
  id,name,detail,kind,tier,stock,voucherCode,minimumPurchase,image:imagePath(image),active:true
 });
 return [
  P('bpfolka-500k','Voucher BPFOLKA500 (Rp500.000)','voucher-500k.webp','utama',4,'voucher','Potongan Rp500.000 · Min. belanja Rp750.000','BPFOLKA500',750000),
  P('bpfolka-100k','Voucher BPFOLKA100 (Rp100.000)','voucher-100k.webp','spesial',17,'voucher','Potongan Rp100.000 · Min. belanja Rp150.000','BPFOLKA100',150000),
  P('cermin-lipat-3d','Cermin Lipat 3D Kecil','cermin-lipat-3d.webp','spesial',48,'product','Cermin lipat 3D lucu gratis di booth Bpedia'),
  P('sisir','Sisir','sisir.webp','spesial',52,'product','Sisir cantik gratis di booth Bpedia'),
  P('salsa-vinylash','Salsa Vinilash','salsa-vinylash.webp','hiburan',100,'product','Produk gratis BPOM di booth Bpedia'),
  P('salsa-eyebrow-ash','Salsa Eyebrows Ash Brown','salsa-eyebrow-ash.webp','hiburan',100,'product','Produk gratis BPOM di booth Bpedia'),
  P('bpfolka-25','Voucher BPFOLKA25 (25%)','voucher-25.webp','hiburan',17,'voucher','Potongan 25% · Min. belanja Rp25.000','BPFOLKA25',25000),
  P('bpfolka-50','Voucher BPFOLKA50 (50%)','voucher-50.webp','hiburan',19,'voucher','Potongan 50% · Min. belanja Rp50.000','BPFOLKA50',50000)
 ];
}

/* Peluang kelas hadiah (persen): default Utama 10%, Spesial 40%, Biasa 50%. */
const DEFAULT_ODDS=Object.freeze({utamaMin:10,utamaMax:10,spesialMin:40,spesialMax:40});

function defaultSettings(){
 return {mode:'live',shots:3,keeper:'sedang',minSpend:50000,odds:{...DEFAULT_ODDS}};
}

function defaultState(){
 return {version:VERSION,revision:1,settings:defaultSettings(),prizes:defaultPrizes(),history:[],demoHistory:[],audit:[],uploads:[],pending:null};
}

/* Migrasi otomatis (3.3 mempertahankan stok/hadiah/peluang yang sudah diubah petugas di 3.2): muat katalog hadiah & peluang terbaru (10/40/50)
   serta pisahkan riwayat Demo untuk Sheet 2 tanpa menghapus riwayat resmi & audit. */
function migrateState(state){
 if(state.version===VERSION)return state;
 const prevSettings=state.settings||{};
 const sameSeries=/^3\.[2-5]\./.test(String(state.version||''));
 const nextSettings={
  mode:'live',
  shots:[3,5].includes(Number(prevSettings.shots))?Number(prevSettings.shots):3,
  keeper:Object.hasOwn(KEEPER,prevSettings.keeper)?prevSettings.keeper:'sedang',
  minSpend:Number.isFinite(Number(prevSettings.minSpend))?Math.max(0,Math.round(Number(prevSettings.minSpend))):50000,
  odds:sameSeries&&prevSettings.odds&&Number.isFinite(Number(prevSettings.odds.utamaMin))?{...DEFAULT_ODDS,...prevSettings.odds}:{...DEFAULT_ODDS}
 };
 const keepPrizes=sameSeries&&Array.isArray(state.prizes)&&state.prizes.length;
 return {
  ...defaultState(),
  settings:nextSettings,
  prizes:keepPrizes?state.prizes:defaultPrizes(),
  revision:(state.revision||0)+1,
  history:Array.isArray(state.history)?state.history:[],
  demoHistory:Array.isArray(state.demoHistory)?state.demoHistory:[],
  uploads:Array.isArray(state.uploads)?state.uploads.filter(item=>UPLOAD_IMAGE.test(item)):[],
  audit:Array.isArray(state.audit)?state.audit:[]
 };
}

class MemoryStore{
 constructor(state=defaultState()){this.state=state;}
 commit(next){this.state=structuredClone(next);}
}

function code(rng,prefix){
 let out=prefix;
 for(let i=0;i<6;i++)out+=CODE_ALPHABET[Math.floor(rng()*CODE_ALPHABET.length)];
 return out;
}

function validRequestId(value){
 if(typeof value!=='string'||!/^[A-Za-z0-9_-]{8,64}$/.test(value))throw fail('requestId tidak valid.');
 return value;
}

const clampNumber=(value,min,max)=>{const n=Number(value);if(!Number.isFinite(n))throw fail('Data tendangan tidak valid.');return Math.min(max,Math.max(min,n));};
const sheetText=value=>typeof value==='string'&&/^[=+\-@]/.test(value)?`'${value}`:value;
const cleanText=(value,max)=>String(value??'').replace(/[\u0000-\u001f\u007f<>]/g,'').trim().slice(0,max);
const percent=value=>{const n=Number(value);if(!Number.isFinite(n)||n<0||n>100)throw fail('Peluang harus 0–100%.');return Math.round(n*10)/10;};
const xmlEsc=value=>String(value??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

function validateState(state){
 if(!state||typeof state!=='object'||!Array.isArray(state.prizes)||!state.settings)throw new Error('Data Flash Goal rusak.');
 return state;
}

/* Generator Excel (.xlsx) ringan tanpa dependensi tambahan selain fflate. */
function colLetter(index){
 let n=index+1,out='';
 while(n>0){const rem=(n-1)%26;out=String.fromCharCode(65+rem)+out;n=Math.floor((n-1)/26);}
 return out;
}

function buildWorksheetXml(rows){
 const body=rows.map((row,rIndex)=>{
  const cells=row.map((val,cIndex)=>{
   const ref=`${colLetter(cIndex)}${rIndex+1}`;
   if(typeof val==='number'&&Number.isFinite(val))return `<c r="${ref}"><v>${val}</v></c>`;
   const safe=sheetText(String(val??''));
   return `<c r="${ref}" t="inlineStr"><is><t>${xmlEsc(safe)}</t></is></c>`;
  }).join('');
  return `<row r="${rIndex+1}">${cells}</row>`;
 }).join('');
 return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${body}</sheetData></worksheet>`;
}

function buildXlsx(sheets){
 const files={};
 const enc=text=>Buffer.from(text,'utf8');
 const types=[
  '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
  '<Default Extension="xml" ContentType="application/xml"/>',
  '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
 ];
 const wbSheets=[],wbRels=[];
 sheets.forEach((sheet,idx)=>{
  const n=idx+1;
  types.push(`<Override PartName="/xl/worksheets/sheet${n}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`);
  wbSheets.push(`<sheet name="${xmlEsc(sheet.name.slice(0,31))}" sheetId="${n}" r:id="rId${n}"/>`);
  wbRels.push(`<Relationship Id="rId${n}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${n}.xml"/>`);
  files[`xl/worksheets/sheet${n}.xml`]=enc(buildWorksheetXml(sheet.rows));
 });
 files['[Content_Types].xml']=enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">${types.join('')}</Types>`);
 files['_rels/.rels']=enc('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
 files['xl/workbook.xml']=enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${wbSheets.join('')}</sheets></workbook>`);
 files['xl/_rels/workbook.xml.rels']=enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${wbRels.join('')}</Relationships>`);
 return Buffer.from(zipSync(files,{level:6}));
}

class Engine{
 constructor(store=new MemoryStore(),{rng=Math.random,now=()=>Date.now()}={}){
  this.store=store;
  validateState(store.state);
  if(store.state.version!==VERSION)store.commit(migrateState(store.state));
  this.rng=typeof rng==='function'?rng:Math.random;
  this.now=typeof now==='function'?now:()=>Date.now();
  this.sessions=new Map();
  this.replies=new Map();
 }

 get state(){return this.store.state;}

 commit(mutate,audit){
  const next=structuredClone(this.state);
  mutate(next);
  next.revision=(next.revision||0)+1;
  if(audit){next.audit.unshift({at:this.now(),...audit});next.audit=next.audit.slice(0,300);}
  this.store.commit(next);
 }

 maxPoints(total=this.state.settings.shots){return total*(POINTS.goal+POINTS.flash);}

 publicPrizes(){
  return this.state.prizes.filter(prize=>prize.active).map(({id,name,detail,kind,tier,image,stock,voucherCode,minimumPurchase})=>({
   id,name,detail,kind,tier,image,voucherCode:voucherCode||'',minimumPurchase:minimumPurchase||0,available:stock>0
  }));
 }

 view(){
  const {mode,shots,keeper,minSpend,odds}=this.state.settings;
  let playing=0;
  for(const session of this.sessions.values())if(!session.done)playing++;
  return {version:VERSION,revision:this.state.revision,settings:{mode,shots,keeper,minSpend,odds,points:POINTS,maxPoints:this.maxPoints(shots)},prizes:this.publicPrizes(),pending:playing?{playing}:null};
 }

 remember(key,value){
  this.replies.set(key,value);
  while(this.replies.size>80)this.replies.delete(this.replies.keys().next().value);
  return value;
 }

 prune(){
  const cutoff=this.now()-45*60*1000;
  for(const [id,session] of this.sessions)if(session.startedAt<cutoff||session.done&&session.finishedAt<this.now()-10*60*1000)this.sessions.delete(id);
  while(this.sessions.size>30)this.sessions.delete(this.sessions.keys().next().value);
 }

 flashFor(session,index){
  const seq=[];
  let previous=-1;
  for(let i=0;i<FLASH_STEPS;i++){
   let zone=Math.floor(this.rng()*6);
   if(zone===previous)zone=(zone+1+Math.floor(this.rng()*5))%6;
   seq.push(zone);previous=zone;
  }
  session.flash[index]=seq;
  session.readyAt=this.now();
  return {seq,period:FLASH_PERIOD,lit:FLASH_LIT};
 }

 start(requestId,{official=false,auto=false}={}){
  const key=`start:${validRequestId(requestId)}`;
  if(this.replies.has(key))return this.replies.get(key);
  this.prune();
  const settings=this.state.settings;
  if(official){
   /* 3.3: pemain resmi langsung main setelah perangkat booth dibuka PIN petugas.
      Syarat belanja min. Rp50.000 non-COD dicek petugas di aplikasi Bpedia,
      bukan diketik ulang di game. */
   if(settings.mode!=='live')throw fail('Mode resmi belum aktif. Aktifkan di panel petugas.',409);
   if(!this.state.prizes.some(prize=>prize.active&&prize.stock>0))throw fail('Stok hadiah habis. Isi stok di panel petugas sebelum main resmi.',409);
  }
  const session={id:crypto.randomUUID(),official:Boolean(official),auto:auto===true,shots:[],flash:[],goals:0,flashGoals:0,points:0,total:settings.shots,keeper:settings.keeper,startedAt:this.now(),done:false};
  this.sessions.set(session.id,session);
  return this.remember(key,{demo:!session.official,official:session.official,auto:session.auto,sessionId:session.id,total:session.total,lives:session.total,points:0,maxPoints:this.maxPoints(session.total),keeper:session.keeper,next:{index:0,flash:this.flashFor(session,0)}});
 }

 shoot(requestId,sessionId,input={}){
  const key=`shot:${validRequestId(requestId)}`;
  if(this.replies.has(key))return this.replies.get(key);
  const session=typeof sessionId==='string'?this.sessions.get(sessionId):null;
  if(!session)throw fail('Permainan tidak ditemukan. Mulai lagi dari tombol Main.',404);
  if(session.done)throw fail('Permainan ini sudah selesai.',409);
  const index=session.shots.length;
  const seq=session.flash[index];
  let aimX,aimY,kick,ms;
  if(session.auto){
   const zone=Math.floor(this.rng()*6);
   aimX=[-0.66,0,0.66][zone%3]+(this.rng()-0.5)*0.48;
   aimY=(zone>=3?0.72:0.26)+(this.rng()-0.5)*0.32;
   kick=0.58+this.rng()*0.42;
   ms=Math.floor(this.rng()*FLASH_PERIOD*FLASH_STEPS);
  }else{
   const elapsed=Math.max(0,this.now()-(session.readyAt??this.now()));
   aimX=clampNumber(input.x,-1.8,1.8);aimY=clampNumber(input.y,-0.5,1.8);kick=clampNumber(input.power,0,1);
   ms=Math.round(Math.min(clampNumber(input.flashMs,0,120000),elapsed+800));
  }
  const phase=ms%FLASH_PERIOD;
  const lit=phase<FLASH_LIT?seq[Math.floor(ms/FLASH_PERIOD)%seq.length]:null;
  const col=aimX<-1/3?0:aimX>1/3?2:1;
  const row=aimY>=0.5?1:0;
  const zone=row*3+col;
  const inside=Math.abs(aimX)<=0.96&&aimY>=0&&aimY<=0.95;
  const frame=!inside&&Math.abs(aimX)<=1.05&&aimY>=-0.05&&aimY<=1.05;
  let outcome,flash=false,keeperCol,keeperRow=this.rng()<0.5?0:1;
  const others=[0,1,2].filter(value=>value!==col);
  if(!inside){
   outcome=frame?'post':'miss';
   keeperCol=Math.floor(this.rng()*3);
  }else if(zone===lit){
   outcome='goal';flash=true;
   keeperCol=others[Math.floor(this.rng()*2)];
  }else{
   const guess=Math.min(0.92,KEEPER[session.keeper]+(kick<0.35?0.25:0));
   keeperCol=this.rng()<guess?col:others[Math.floor(this.rng()*2)];
   const corner=row===1&&col!==1;
   const saved=keeperCol===col&&(!corner||kick<0.35||this.rng()<0.5);
   outcome=saved?'save':'goal';
   if(keeperCol===col)keeperRow=row;
  }
  const points=POINTS[outcome]+(flash?POINTS.flash:0);
  const shot={index,x:Number(aimX.toFixed(3)),y:Number(aimY.toFixed(3)),power:Number(kick.toFixed(2)),zone,lit,outcome,flash,points,keeper:{col:keeperCol,row:keeperRow}};
  session.shots.push(shot);
  if(outcome==='goal')session.goals++;
  if(flash)session.flashGoals++;
  session.points+=points;
  const done=session.shots.length>=session.total;
  const reply={demo:!session.official,requestId,sessionId:session.id,shot,goals:session.goals,flashGoals:session.flashGoals,points:session.points,lives:session.total-session.shots.length,total:session.total,done,next:null,result:null};
  if(done)reply.result=this.finish(session);
  else reply.next={index:index+1,flash:this.flashFor(session,index+1)};
  if(done)reply.id=reply.result.id;
  return this.remember(key,reply);
 }

 chances(points,total=this.state.settings.shots){
  const {odds}=this.state.settings;
  const frac=Math.max(0,Math.min(1,points/this.maxPoints(total)));
  const utama=odds.utamaMin+(odds.utamaMax-odds.utamaMin)*frac;
  const spesial=Math.min(100-utama,odds.spesialMin+(odds.spesialMax-odds.spesialMin)*frac);
  return {utama,spesial,hiburan:Math.max(0,100-utama-spesial)};
 }

 pickPrize(points,total,official){
  const active=this.state.prizes.filter(prize=>prize.active&&(!official||prize.stock>0));
  if(!active.length)return {prize:null,reason:'Stok hadiah habis.'};
  const chance=this.chances(points,total);
  let roll=this.rng()*100;
  let tier='hiburan';
  if(roll<chance.utama)tier='utama';else if(roll<chance.utama+chance.spesial)tier='spesial';
  const order={utama:['utama','spesial','hiburan'],spesial:['spesial','hiburan','utama'],hiburan:['hiburan','spesial','utama']}[tier];
  let pool=[];
  for(const candidate of order){pool=active.filter(prize=>prize.tier===candidate);if(pool.length)break;}
  const weight=prize=>official?prize.stock:1;
  const sum=pool.reduce((acc,prize)=>acc+weight(prize),0);
  roll=this.rng()*sum;
  for(const prize of pool){if(roll<weight(prize))return {prize,chance};roll-=weight(prize);}
  return {prize:pool.at(-1),chance};
 }

 finish(session){
  session.done=true;session.finishedAt=this.now();
  const {prize,reason,chance}=this.pickPrize(session.points,session.total,session.official);
  const id=code(this.rng,session.official?'FG-':'DEMO-');
  const summary=prize?{
   id:prize.id,name:prize.name,detail:prize.detail,kind:prize.kind,tier:prize.tier,
   tierName:TIER_NAME[prize.tier],image:prize.image,
   voucherCode:prize.voucherCode||'',minimumPurchase:prize.minimumPurchase||0
  }:null;
  const result={id,official:session.official,demo:!session.official,auto:session.auto,goals:session.goals,flashGoals:session.flashGoals,points:session.points,maxPoints:this.maxPoints(session.total),total:session.total,chance:chance?{utama:Math.round(chance.utama),spesial:Math.round(chance.spesial),hiburan:Math.round(chance.hiburan)}:null,prize:summary,reason:reason||null,at:session.finishedAt};
  if(session.official){
   this.commit(state=>{
    if(prize){const item=state.prizes.find(entry=>entry.id===prize.id);if(item){item.stock=Math.max(0,item.stock-1);item.updatedAt=session.finishedAt;}}
    state.history.unshift({id,at:session.finishedAt,official:true,auto:session.auto,points:session.points,goals:session.goals,flashGoals:session.flashGoals,total:session.total,shots:session.shots.map(({zone,outcome,flash,points})=>({zone,outcome,flash,points})),prize:summary?{id:summary.id,name:summary.name,kind:summary.kind,tier:summary.tier,voucherCode:summary.voucherCode,minimumPurchase:summary.minimumPurchase}:null,handed:false});
    state.history=state.history.slice(0,5000);
   });
  }else{
   this.recordDemo(result);
  }
  return result;
 }

 recordDemo(result){
  if(!result||!result.demo)return;
  const entry={
   id:result.id||code(this.rng,'DEMO-'),
   at:result.at||this.now(),
   auto:Boolean(result.auto),
   points:result.points??0,
   goals:result.goals||0,
   flashGoals:result.flashGoals||0,
   total:result.total||3,
   prize:result.prize?{id:result.prize.id,name:result.prize.name,kind:result.prize.kind,tier:result.prize.tier,voucherCode:result.prize.voucherCode||'',minimumPurchase:result.prize.minimumPurchase||0}:null
  };
  this.commit(state=>{
   if(!Array.isArray(state.demoHistory))state.demoHistory=[];
   state.demoHistory.unshift(entry);
   state.demoHistory=state.demoHistory.slice(0,1500);
  });
 }

 stats(){
  const state=this.state;
  const given={};
  const lastWonAt={};
  const demoGiven={};
  const demoLastAt={};
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta'}).format(this.now());
  const byTier={utama:0,spesial:0,hiburan:0};
  let todayPlays=0,handed=0,goals=0;
  for(const item of state.history){
   if(item.prize){
    given[item.prize.id]=(given[item.prize.id]||0)+1;
    if(!lastWonAt[item.prize.id])lastWonAt[item.prize.id]=item.at;
    if(byTier[item.prize.tier]!==undefined)byTier[item.prize.tier]++;
   }
   if(item.handed)handed++;
   goals+=item.goals||0;
   if(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta'}).format(item.at)===today)todayPlays++;
  }
  const demoList=Array.isArray(state.demoHistory)?state.demoHistory:[];
  for(const item of demoList){
   if(item.prize){
    demoGiven[item.prize.id]=(demoGiven[item.prize.id]||0)+1;
    if(!demoLastAt[item.prize.id])demoLastAt[item.prize.id]=item.at;
   }
  }
  const active=state.prizes.filter(prize=>prize.active);
  const stockByTier={utama:0,spesial:0,hiburan:0};
  for(const prize of active)stockByTier[prize.tier]+=prize.stock;
  return {given,lastWonAt,demoGiven,demoLastAt,plays:state.history.length,demoPlays:demoList.length,todayPlays,handed,goals,byTier,stockByTier,stock:active.reduce((sum,prize)=>sum+prize.stock,0)};
 }

 adminView(){
  const state=this.state;
  const stats=this.stats();
  return {version:VERSION,revision:state.revision,settings:state.settings,points:POINTS,maxPoints:this.maxPoints(),tiers:TIER_NAME,prizes:state.prizes.map(prize=>({...prize,given:stats.given[prize.id]||0,demoGiven:stats.demoGiven[prize.id]||0})),images:this.allowedImages(),history:state.history.slice(0,300),demoHistory:(state.demoHistory||[]).slice(0,200),stats,preview:[0,0.5,1].map(f=>({points:Math.round(this.maxPoints()*f),...this.chances(this.maxPoints()*f)})),audit:state.audit.slice(0,40)};
 }

 updateSettings(input={}){
  const settings=structuredClone(this.state.settings);
  if(input.mode!==undefined){if(!['demo','live'].includes(input.mode))throw fail('Mode tidak dikenal.');settings.mode=input.mode;}
  if(input.shots!==undefined){const shots=Number(input.shots);if(![3,5].includes(shots))throw fail('Jumlah nyawa hanya 3 atau 5.');settings.shots=shots;}
  if(input.keeper!==undefined){if(!Object.hasOwn(KEEPER,input.keeper))throw fail('Tingkat kiper tidak dikenal.');settings.keeper=input.keeper;}
  if(input.minSpend!==undefined){const value=Math.round(Number(input.minSpend));if(!Number.isFinite(value)||value<0||value>100000000)throw fail('Minimal belanja tidak valid.');settings.minSpend=value;}
  if(input.odds!==undefined){
   const odds={...settings.odds};
   for(const key of Object.keys(DEFAULT_ODDS))if(input.odds?.[key]!==undefined)odds[key]=percent(input.odds[key]);
   if(odds.utamaMin+odds.spesialMin>100||odds.utamaMax+odds.spesialMax>100)throw fail('Peluang Utama + Spesial tidak boleh lebih dari 100%.');
   settings.odds=odds;
  }
  this.commit(state=>{state.settings=settings;},{action:'settings',detail:JSON.stringify(settings)});
  return this.adminView();
 }

 updatePrizes(list){
  if(!Array.isArray(list)||list.length<1||list.length>40)throw fail('Daftar hadiah harus berisi 1–40 hadiah.');
  const seen=new Set();
  const validImages=this.allowedImages();
  const now=this.now();
  const prizes=list.map((item,index)=>{
   const name=cleanText(item?.name,70);
   if(name.length<2)throw fail(`Nama hadiah baris ${index+1} belum diisi.`);
   let id=cleanText(item?.id,40).toLowerCase().replace(/[^a-z0-9-]/g,'');
   if(!id)id=name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,32)||`hadiah-${index+1}`;
   while(seen.has(id))id=`${id}-${index+1}`;
   seen.add(id);
   const kind=KINDS.includes(item?.kind)?item.kind:'product';
   const tier=TIERS.includes(item?.tier)?item.tier:'hiburan';
   const stock=Math.round(Number(item?.stock));
   if(!Number.isInteger(stock)||stock<0||stock>99999)throw fail(`Stok baris ${index+1} harus 0–99.999.`);
   const voucherCode=cleanText(item?.voucherCode,40);
   const minVal=Math.round(Number(item?.minimumPurchase||0));
   const minimumPurchase=Number.isInteger(minVal)&&minVal>=0&&minVal<=100000000?minVal:0;
   const image=validImages.includes(item?.image)?item.image:imagePath(kind==='voucher'?'voucher-25.webp':'salsa-vinylash.webp');
   return {id,name,detail:cleanText(item?.detail,90),kind,tier,stock,voucherCode,minimumPurchase,image,active:item?.active!==false,updatedAt:now};
  });
  this.commit(state=>{state.prizes=prizes;},{action:'prizes',detail:prizes.map(prize=>`${prize.name}:${prize.stock}`).join(', ')});
  return this.adminView();
 }

 allowedImages(){
  return [...(this.state.uploads||[]).filter(item=>UPLOAD_IMAGE.test(item)),...IMAGES.map(imagePath)];
 }

 /* Simpan foto asli hadiah (path sudah ditulis server ke folder data) lalu pasang ke hadiah. */
 setPrizeImage(id,image){
  if(typeof image!=='string'||!UPLOAD_IMAGE.test(image))throw fail('Foto hadiah tidak valid.');
  const prizeId=cleanText(id,40);
  if(!this.state.prizes.some(prize=>prize.id===prizeId))throw fail('Hadiah tidak ditemukan.',404);
  this.commit(state=>{
   state.uploads=[image,...(state.uploads||[]).filter(item=>item!==image)].slice(0,200);
   const prize=state.prizes.find(entry=>entry.id===prizeId);
   prize.image=image;prize.updatedAt=this.now();
  },{action:'prize-image',detail:`${prizeId}:${image}`});
  return this.adminView();
 }

 applyStock(rows){
  if(!Array.isArray(rows))throw fail('Data stok dari Sheet tidak valid.');
  const updates=new Map();
  for(const row of rows){
   const id=cleanText(row?.id,40);
   const stock=Math.round(Number(row?.stock));
   if(id&&Number.isInteger(stock)&&stock>=0&&stock<=99999)updates.set(id,stock);
  }
  const changes=this.state.prizes.filter(prize=>updates.has(prize.id)&&updates.get(prize.id)!==prize.stock);
  const now=this.now();
  if(changes.length)this.commit(state=>{for(const prize of state.prizes)if(updates.has(prize.id)){prize.stock=updates.get(prize.id);prize.updatedAt=now;}},{action:'sheet-stock',detail:changes.map(prize=>`${prize.name}:${prize.stock}→${updates.get(prize.id)}`).join(', ')});
  return {changed:changes.length,view:this.adminView()};
 }

 markHanded(id,handed=true){
  if(typeof id!=='string')throw fail('Kode tidak valid.');
  if(!this.state.history.some(item=>item.id===id))throw fail('Kode hadiah tidak ditemukan.',404);
  this.commit(state=>{const item=state.history.find(entry=>entry.id===id);item.handed=Boolean(handed);item.handedAt=handed?this.now():null;},{action:'handed',detail:`${id}:${handed}`});
  return this.adminView();
 }

 minimumFor(prize){
  if(!prize)return '';
  if(Number.isFinite(Number(prize.minimumPurchase)))return Number(prize.minimumPurchase)||0;
  const current=this.state.prizes.find(item=>item.id===prize.id);
  return current?.minimumPurchase||0;
 }

 reportRows(){
  const time=value=>new Intl.DateTimeFormat('id-ID',{timeZone:'Asia/Jakarta',dateStyle:'short',timeStyle:'medium'}).format(value);
  return this.state.history.map(item=>[item.id,time(item.at),item.auto?'Tap otomatis':'Manual',item.points??'',item.goals,item.flashGoals,item.prize?.name||'Tanpa hadiah',TIER_NAME[item.prize?.tier]||'',item.prize?.voucherCode||'',this.minimumFor(item.prize),item.handed?'ya':'belum']);
 }

 demoReportRows(){
  const time=value=>new Intl.DateTimeFormat('id-ID',{timeZone:'Asia/Jakarta',dateStyle:'short',timeStyle:'medium'}).format(value);
  const list=Array.isArray(this.state.demoHistory)?this.state.demoHistory:[];
  return list.map(item=>[item.id,time(item.at),item.auto?'Tap otomatis':'Manual',item.points??'',item.goals,item.flashGoals,item.prize?.name||'Tanpa hadiah',TIER_NAME[item.prize?.tier]||'',item.prize?.voucherCode||'',item.prize?.minimumPurchase||0]);
 }

 historyCsv(){
  const cell=value=>{const text=String(value??'');return /[",\n;]/.test(text)||/^[=+\-@]/.test(text)?`"${text.replace(/^([=+\-@])/,"'$1").replace(/"/g,'""')}"`:text;};
  const rows=[['kode','waktu_wib','cara_main','poin','gol','flash_goal','hadiah','kelas','kode_voucher','min_belanja','diserahkan'],...this.reportRows()];
  return '\ufeff'+rows.map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n';
 }

 historyXlsx(){
  const snap=this.sheetSnapshot();
  const s=snap.summary;
  return buildXlsx([
   {
    name:'Ringkasan',
    rows:[
     ['BIPY FLASH GOAL! · Bpedia x BSI FLASH 2027',''],
     ['Diperbarui (WIB)',snap.updatedAt],
     ['Mode',s.mode],
     ['Total main resmi',s.plays],
     ['Total main demo',s.demoPlays],
     ['Main resmi hari ini',s.todayPlays],
     ['Hadiah sudah diserahkan',s.handed],
     ['Hadiah Utama keluar',s.utama],
     ['Hadiah Spesial keluar',s.spesial],
     ['Hadiah Biasa keluar',s.hiburan],
     ['Sisa stok Utama',s.stockUtama],
     ['Sisa stok Spesial',s.stockSpesial],
     ['Sisa stok Biasa',s.stockHiburan],
     ['Sisa stok total',s.stock]
    ]
   },
   {
    name:'Sheet1 Game Resmi',
    rows:[
     ['ID','Hadiah','Kelas','Jenis','Kode Voucher','Min. Belanja','Sisa Stok','Sudah Keluar','Update Terakhir (WIB)','Aktif'],
     ...snap.stock.map(p=>[p.id,p.name,p.tier,p.kind,p.voucherCode,p.minimumPurchase,p.stock,p.given,p.updatedAt,p.active]),
     [],
     ['Kode','Waktu Didapatkan (WIB)','Cara Main','Poin','Gol','FLASH GOAL','Hadiah','Kelas','Kode Voucher','Min. Belanja','Diserahkan'],
     ...snap.report
    ]
   },
   {
    name:'Sheet2 Mode Demo',
    rows:[
     ['ID','Hadiah','Kelas','Jenis','Kode Voucher','Keluar Demo','Terakhir Didapatkan Demo (WIB)'],
     ...snap.stock.map(p=>[p.id,p.name,p.tier,p.kind,p.voucherCode,p.demoGiven,p.demoLastAt]),
     [],
     ['Kode Demo','Waktu Didapatkan (WIB)','Cara Main','Poin','Gol','FLASH GOAL','Hadiah','Kelas','Kode Voucher','Min. Belanja'],
     ...snap.demoReport
    ]
   }
  ]);
 }

 sheetSnapshot(){
  const stats=this.stats();
  const formatTime=val=>new Intl.DateTimeFormat('id-ID',{timeZone:'Asia/Jakarta',dateStyle:'medium',timeStyle:'medium'}).format(val);
  const time=formatTime(this.now());
  const odds=this.state.settings.odds||DEFAULT_ODDS;
  const tierLabel=tier=>{
   const pct=tier==='utama'?odds.utamaMax:tier==='spesial'?odds.spesialMax:Math.max(0,100-odds.utamaMax-odds.spesialMax);
   return `${TIER_NAME[tier]} (${Math.round(pct)}%)`;
  };
  return {
   updatedAt:time,
   stock:this.state.prizes.map(prize=>({
    id:prize.id,name:sheetText(prize.name),tier:tierLabel(prize.tier),kind:prize.kind==='voucher'?'Voucher':'Produk',
    voucherCode:sheetText(prize.voucherCode||''),minimumPurchase:prize.minimumPurchase||0,
    stock:prize.stock,given:stats.given[prize.id]||0,
    updatedAt:prize.updatedAt?formatTime(prize.updatedAt):(stats.lastWonAt[prize.id]?formatTime(stats.lastWonAt[prize.id]):time),
    demoGiven:stats.demoGiven[prize.id]||0,
    demoLastAt:stats.demoLastAt[prize.id]?formatTime(stats.demoLastAt[prize.id]):'-',
    active:prize.active?'ya':'tidak'
   })),
   report:this.reportRows().slice(0,3000).map(row=>row.map(sheetText)),
   demoReport:this.demoReportRows().slice(0,1500).map(row=>row.map(sheetText)),
   summary:{mode:this.state.settings.mode==='live'?'RESMI':'DEMO',plays:stats.plays,demoPlays:stats.demoPlays,todayPlays:stats.todayPlays,handed:stats.handed,stock:stats.stock,utama:stats.byTier.utama,spesial:stats.byTier.spesial,hiburan:stats.byTier.hiburan,stockUtama:stats.stockByTier.utama,stockSpesial:stats.stockByTier.spesial,stockHiburan:stats.stockByTier.hiburan}
  };
 }
}

module.exports={Engine,MemoryStore,defaultState,defaultPrizes,validateState,migrateState,VERSION,UPLOAD_IMAGE,DEFAULT_SHEET_LINK,DEFAULT_SHEET_ID,KEEPER,TIERS,TIER_NAME,POINTS,IMAGES,FLASH_PERIOD,FLASH_LIT,fail};
