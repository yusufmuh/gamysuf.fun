'use strict';

/* Mesin BIPY FLASH GOAL!: adu penalti futsal tiga (atau lima) tendangan.
   Server memutuskan setiap tendangan (gol, ditepis kiper, melebar) dan
   mengundi hadiah dari stok. Browser hanya mengirim titik bidik, tenaga dan
   waktu tendang, lalu menganimasikan jawaban server.

   - Mode demo: pengunjung online dan HP petugas yang belum memulai tiket
     resmi. Stok tidak berkurang.
   - Main resmi: hanya perangkat booth yang login PIN, dengan data pesanan
     (nominal minimal dan pembayaran non-COD) dicatat per tiket. */
const crypto=require('node:crypto');

const VERSION='1.0.0';
const fail=(message,status=400)=>Object.assign(new Error(message),{status});

const KEEPER={mudah:0.3,sedang:0.42,sulit:0.55};
const RULES=['tier','random','min1'];
const KINDS=['voucher','product'];
const FLASH_PERIOD=900;
const FLASH_LIT=560;
const FLASH_STEPS=8;
const CODE_ALPHABET='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const IMAGES=Object.freeze(['voucher-100k.webp','voucher-50.webp','voucher-25.webp','eyebrow-salsa.webp','duo-lipgloss.webp','duo-stick.webp','spon-mandi.webp','hadiah-bpedia.webp']);
const imagePath=name=>`/assets/prizes/${name}`;

/* Contoh katalog awal. Nama, nominal dan stok WAJIB dicek petugas di
   dashboard sebelum mode resmi diaktifkan. */
function defaultPrizes(){
 return [
  {id:'voucher-100k',name:'Voucher Belanja Rp100rb',detail:'Potongan Rp100.000, min. belanja Rp150.000',kind:'voucher',minGoals:3,stock:5,image:imagePath('voucher-100k.webp'),active:true},
  {id:'voucher-50',name:'Voucher Belanja 50%',detail:'Potongan 50%, min. belanja Rp50.000',kind:'voucher',minGoals:2,stock:15,image:imagePath('voucher-50.webp'),active:true},
  {id:'duo-lipgloss',name:'PINKFLASH Duo Lipgloss',detail:'Produk gratis dari booth Bpedia',kind:'product',minGoals:2,stock:10,image:imagePath('duo-lipgloss.webp'),active:true},
  {id:'voucher-25',name:'Voucher Belanja 25%',detail:'Potongan 25%, min. belanja Rp25.000',kind:'voucher',minGoals:1,stock:25,image:imagePath('voucher-25.webp'),active:true},
  {id:'eyebrow-salsa',name:'Salsa Eyebrow Pencil',detail:'Produk gratis dari booth Bpedia',kind:'product',minGoals:0,stock:25,image:imagePath('eyebrow-salsa.webp'),active:true}
 ];
}

function defaultState(){
 return {
  version:VERSION,revision:1,
  settings:{mode:'demo',shots:3,keeper:'sedang',rule:'tier',minSpend:50000},
  prizes:defaultPrizes(),
  history:[],audit:[],pending:null
 };
}

/* Penyimpanan JSON atomik untuk mesin resmi; mesin demo memakai memori. */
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
const cleanText=(value,max)=>String(value??'').replace(/[\u0000-\u001f\u007f<>]/g,'').trim().slice(0,max);

function validateState(state){
 if(!state||typeof state!=='object'||!Array.isArray(state.prizes)||!state.settings)throw new Error('Data Flash Goal rusak.');
 return state;
}

class Engine{
 constructor(store=new MemoryStore(),{rng=Math.random,now=()=>Date.now()}={}){
  this.store=store;
  validateState(store.state);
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

 publicPrizes(){
  return this.state.prizes.filter(prize=>prize.active).map(({id,name,detail,kind,minGoals,image,stock})=>({id,name,detail,kind,minGoals,image,available:stock>0}));
 }

 view(){
  const {mode,shots,keeper,rule,minSpend}=this.state.settings;
  /* pending: ada permainan berjalan, supaya hub tidak membangun ulang mesin demo pengunjung di tengah tendangan. */
  let playing=0;
  for(const session of this.sessions.values())if(!session.done)playing++;
  return {version:VERSION,revision:this.state.revision,settings:{mode,shots,keeper,rule,minSpend},prizes:this.publicPrizes(),pending:playing?{playing}:null};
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

 /* Mulai satu permainan. official:true hanya diizinkan server untuk
    perangkat yang login, dan hanya bila mode resmi aktif. */
 start(requestId,{official=false,order=null}={}){
  const key=`start:${validRequestId(requestId)}`;
  if(this.replies.has(key))return this.replies.get(key);
  this.prune();
  const settings=this.state.settings;
  let orderInfo=null;
  if(official){
   if(settings.mode!=='live')throw fail('Mode resmi belum aktif. Aktifkan di panel petugas.',409);
   const number=cleanText(order?.number,40);
   const amount=Math.round(Number(order?.amount));
   if(number.length<3)throw fail('Isi nomor pesanan dari aplikasi Bpedia.');
   if(!Number.isFinite(amount)||amount<settings.minSpend)throw fail(`Total belanja minimal Rp${settings.minSpend.toLocaleString('id-ID')}.`);
   if(order?.nonCod!==true)throw fail('Pesanan COD tidak berhak main. Pastikan pembayaran non-COD.');
   if(this.state.history.some(item=>item.official&&item.order?.number.toLowerCase()===number.toLowerCase()))throw fail('Nomor pesanan ini sudah dipakai main.',409);
   for(const session of this.sessions.values())if(session.official&&!session.done&&session.order.number.toLowerCase()===number.toLowerCase())throw fail('Nomor pesanan ini sedang dipakai main.',409);
   if(!this.state.prizes.some(prize=>prize.active&&prize.stock>0))throw fail('Stok hadiah habis. Isi stok di dashboard sebelum main resmi.',409);
   orderInfo={number,amount,nonCod:true};
  }
  const session={id:crypto.randomUUID(),official:Boolean(official),order:orderInfo,shots:[],flash:[],goals:0,flashGoals:0,total:settings.shots,keeper:settings.keeper,startedAt:this.now(),done:false};
  this.sessions.set(session.id,session);
  return this.remember(key,{demo:!session.official,official:session.official,sessionId:session.id,total:session.total,keeper:session.keeper,next:{index:0,flash:this.flashFor(session,0)}});
 }

 /* Satu tendangan. aim.x: -1 tiang kiri sampai 1 tiang kanan;
    aim.y: 0 tanah sampai 1 mistar. power 0..1. flashMs: waktu sejak
    tendangan siap, untuk menentukan zona FLASH yang sedang menyala. */
 shoot(requestId,sessionId,{x,y,power,flashMs}={}){
  const key=`shot:${validRequestId(requestId)}`;
  if(this.replies.has(key))return this.replies.get(key);
  const session=typeof sessionId==='string'?this.sessions.get(sessionId):null;
  if(!session)throw fail('Permainan tidak ditemukan. Mulai lagi dari tombol Main.',404);
  if(session.done)throw fail('Permainan ini sudah selesai.',409);
  /* flashMs dihitung browser sejak zona mulai berkedip. Nilainya tidak boleh
     melebihi waktu nyata di server sejak urutan dikirim, jadi zona yang
     belum menyala tidak bisa diklaim. */
  const elapsed=Math.max(0,this.now()-(session.readyAt??this.now()));
  const aimX=clampNumber(x,-1.8,1.8),aimY=clampNumber(y,-0.5,1.8),kick=clampNumber(power,0,1),ms=Math.round(Math.min(clampNumber(flashMs,0,120000),elapsed+800));
  const index=session.shots.length;
  const seq=session.flash[index];
  const phase=ms%FLASH_PERIOD;
  const lit=phase<FLASH_LIT?seq[Math.floor(ms/FLASH_PERIOD)%seq.length]:null;
  const col=aimX< -1/3?0:aimX>1/3?2:1;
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
  const shot={index,x:Number(aimX.toFixed(3)),y:Number(aimY.toFixed(3)),power:Number(kick.toFixed(2)),zone,lit,outcome,flash,keeper:{col:keeperCol,row:keeperRow}};
  session.shots.push(shot);
  if(outcome==='goal')session.goals++;
  if(flash)session.flashGoals++;
  const done=session.shots.length>=session.total;
  const reply={demo:!session.official,requestId,sessionId:session.id,shot,goals:session.goals,flashGoals:session.flashGoals,total:session.total,done,next:null,result:null};
  if(done)reply.result=this.finish(session);
  else reply.next={index:index+1,flash:this.flashFor(session,index+1)};
  if(done)reply.id=reply.result.id;
  return this.remember(key,reply);
 }

 /* Undian hadiah sesuai aturan: tier (gol menentukan kelas), random (rata
    dari sisa stok) atau min1 (minimal satu gol). Peluang setiap unit stok
    sama besar di dalam kelas yang terpilih. */
 pickPrize(goals){
  const {rule}=this.state.settings;
  const eligible=this.state.prizes.filter(prize=>prize.active&&prize.stock>0);
  if(!eligible.length)return {prize:null,reason:'Stok hadiah habis.'};
  if(rule==='min1'&&goals<1)return {prize:null,reason:'Belum ada gol. Hadiah game butuh minimal satu gol.'};
  let pool=eligible;
  if(rule!=='random'){
   const reachable=eligible.filter(prize=>prize.minGoals<=goals);
   if(reachable.length){const top=Math.max(...reachable.map(prize=>prize.minGoals));pool=reachable.filter(prize=>prize.minGoals===top);}
   else{const low=Math.min(...eligible.map(prize=>prize.minGoals));pool=eligible.filter(prize=>prize.minGoals===low);}
  }
  const total=pool.reduce((sum,prize)=>sum+prize.stock,0);
  let roll=this.rng()*total;
  for(const prize of pool){if(roll<prize.stock)return {prize};roll-=prize.stock;}
  return {prize:pool.at(-1)};
 }

 finish(session){
  session.done=true;session.finishedAt=this.now();
  const {prize,reason}=this.pickPrize(session.goals);
  const id=code(this.rng,session.official?'FG-':'DEMO-');
  const summary=prize?{id:prize.id,name:prize.name,detail:prize.detail,kind:prize.kind,image:prize.image,minGoals:prize.minGoals}:null;
  const result={id,official:session.official,demo:!session.official,goals:session.goals,flashGoals:session.flashGoals,total:session.total,prize:summary,reason:reason||null,at:session.finishedAt};
  if(session.official){
   this.commit(state=>{
    if(prize){const item=state.prizes.find(entry=>entry.id===prize.id);if(item)item.stock=Math.max(0,item.stock-1);}
    state.history.unshift({id,at:session.finishedAt,official:true,order:session.order,goals:session.goals,flashGoals:session.flashGoals,total:session.total,shots:session.shots.map(({zone,outcome,flash})=>({zone,outcome,flash})),prize:summary?{id:summary.id,name:summary.name,kind:summary.kind}:null,handed:false});
    state.history=state.history.slice(0,5000);
   });
  }
  return result;
 }

 /* ── Dashboard petugas ─────────────────────────────── */
 adminView(){
  const state=this.state;
  const given={};
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta'}).format(this.now());
  let todayPlays=0;
  for(const item of state.history){
   if(item.prize)given[item.prize.id]=(given[item.prize.id]||0)+1;
   if(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta'}).format(item.at)===today)todayPlays++;
  }
  return {version:VERSION,revision:state.revision,settings:state.settings,prizes:state.prizes.map(prize=>({...prize,given:given[prize.id]||0})),images:IMAGES.map(imagePath),history:state.history.slice(0,300),stats:{plays:state.history.length,todayPlays,stock:state.prizes.filter(prize=>prize.active).reduce((sum,prize)=>sum+prize.stock,0)},audit:state.audit.slice(0,40)};
 }

 updateSettings(input={}){
  const settings={...this.state.settings};
  if(input.mode!==undefined){if(!['demo','live'].includes(input.mode))throw fail('Mode tidak dikenal.');settings.mode=input.mode;}
  if(input.shots!==undefined){const shots=Number(input.shots);if(![3,5].includes(shots))throw fail('Jumlah tendangan hanya 3 atau 5.');settings.shots=shots;}
  if(input.keeper!==undefined){if(!Object.hasOwn(KEEPER,input.keeper))throw fail('Tingkat kiper tidak dikenal.');settings.keeper=input.keeper;}
  if(input.rule!==undefined){if(!RULES.includes(input.rule))throw fail('Aturan hadiah tidak dikenal.');settings.rule=input.rule;}
  if(input.minSpend!==undefined){const value=Math.round(Number(input.minSpend));if(!Number.isFinite(value)||value<0||value>100000000)throw fail('Minimal belanja tidak valid.');settings.minSpend=value;}
  this.commit(state=>{state.settings=settings;},{action:'settings',detail:JSON.stringify(settings)});
  return this.adminView();
 }

 updatePrizes(list){
  if(!Array.isArray(list)||list.length<1||list.length>30)throw fail('Daftar hadiah harus berisi 1–30 hadiah.');
  const seen=new Set();
  const prizes=list.map((item,index)=>{
   const name=cleanText(item?.name,60);
   if(name.length<2)throw fail(`Nama hadiah baris ${index+1} belum diisi.`);
   let id=cleanText(item?.id,40).toLowerCase().replace(/[^a-z0-9-]/g,'');
   if(!id)id=name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,32)||`hadiah-${index+1}`;
   while(seen.has(id))id=`${id}-${index+1}`;
   seen.add(id);
   const kind=KINDS.includes(item?.kind)?item.kind:'product';
   const minGoals=Math.round(Number(item?.minGoals));
   if(!Number.isInteger(minGoals)||minGoals<0||minGoals>5)throw fail(`Minimal gol baris ${index+1} harus 0–5.`);
   const stock=Math.round(Number(item?.stock));
   if(!Number.isInteger(stock)||stock<0||stock>99999)throw fail(`Stok baris ${index+1} harus 0–99.999.`);
   const image=IMAGES.map(imagePath).includes(item?.image)?item.image:imagePath(kind==='voucher'?'voucher-25.webp':'hadiah-bpedia.webp');
   return {id,name,detail:cleanText(item?.detail,90),kind,minGoals,stock,image,active:item?.active!==false};
  });
  this.commit(state=>{state.prizes=prizes;},{action:'prizes',detail:prizes.map(prize=>`${prize.name}:${prize.stock}`).join(', ')});
  return this.adminView();
 }

 markHanded(id,handed=true){
  if(typeof id!=='string')throw fail('Kode tidak valid.');
  if(!this.state.history.some(item=>item.id===id))throw fail('Kode hadiah tidak ditemukan.',404);
  this.commit(state=>{const item=state.history.find(entry=>entry.id===id);item.handed=Boolean(handed);item.handedAt=handed?this.now():null;},{action:'handed',detail:`${id}:${handed}`});
  return this.adminView();
 }

 historyCsv(){
  const cell=value=>{const text=String(value??'');return /[",\n;]/.test(text)||/^[=+\-@]/.test(text)?`"${text.replace(/^([=+\-@])/,"'$1").replace(/"/g,'""')}"`:text;};
  const rows=[['kode','waktu_wib','no_pesanan','total_belanja','gol','flash_goal','tendangan','hadiah','jenis','diserahkan']];
  const time=value=>new Intl.DateTimeFormat('id-ID',{timeZone:'Asia/Jakarta',dateStyle:'short',timeStyle:'medium'}).format(value);
  for(const item of this.state.history)rows.push([item.id,time(item.at),item.order?.number,item.order?.amount,item.goals,item.flashGoals,item.total,item.prize?.name||'Tanpa hadiah',item.prize?.kind||'',item.handed?'ya':'belum']);
  return '﻿'+rows.map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n';
 }
}

module.exports={Engine,MemoryStore,defaultState,defaultPrizes,validateState,VERSION,KEEPER,RULES,IMAGES,FLASH_PERIOD,FLASH_LIT,fail};
