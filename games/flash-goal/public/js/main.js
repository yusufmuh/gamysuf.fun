/* Alur layar BIPY FLASH GOAL!: intro → bidik → tendang → hasil.
   Gol, kiper dan hadiah ditentukan server (/api/start, /api/play);
   browser hanya mengirim titik bidik, tenaga, dan waktu zona FLASH. */
import {Arena} from './arena.js';
import {Sound} from './audio.js';

const $=id=>document.getElementById(id);
const app=$('app');
const sound=new Sound();
const OUTCOME={
 goal:['GOL!','Bola merobek jaring.'],
 flash:['FLASH GOAL!','Tepat di zona petir. Kiper tak berdaya.'],
 save:['DITEPIS!','Kiper membaca arah bola.'],
 post:['KENA TIANG!','Tipis sekali. Bidik sedikit ke dalam.'],
 miss:['MELENCENG!','Bola keluar dari gawang.']
};
const KIND={voucher:'Voucher belanja Bpedia',product:'Produk gratis'};
const rupiah=value=>`Rp${Number(value).toLocaleString('id-ID')}`;

let arena=null,state=null,game=null,phase='loading',charge=null,aim=null,flashStart=0,lastLit=-2,pointerId=null,keyAim={x:0,y:0.5},bannerTimer=0,toastTimer=0;

function requestId(){
 if(crypto.randomUUID)return crypto.randomUUID();
 return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
}

async function api(path,body){
 const options=body?{method:'POST',headers:{'Content-Type':'application/json','x-flashgoal-client':'web'},body:JSON.stringify(body),credentials:'same-origin'}:{credentials:'same-origin'};
 const response=await fetch(path,options);
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(data.error||'Server sedang sibuk. Coba lagi.');
 return data;
}

function toast(message){
 const node=$('toast');node.textContent=message;node.hidden=false;
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>{node.hidden=true;},5200);
}

function setPhase(next){phase=next;app.dataset.state=next;}

function show(id,visible){$(id).hidden=!visible;}

/* ── Intro dan daftar hadiah ─────────────────────────── */
function renderPrizes(){
 const list=$('prizeList');list.replaceChildren();
 const prizes=[...state.prizes].sort((a,b)=>b.minGoals-a.minGoals);
 for(const prize of prizes){
  const item=document.createElement('li');
  if(!prize.available)item.className='sold';
  const img=document.createElement('img');img.src=prize.image;img.alt='';img.width=56;img.height=56;img.loading='lazy';
  const text=document.createElement('div');
  const name=document.createElement('b');name.textContent=prize.name;
  const detail=document.createElement('small');
  const need=state.settings.rule==='tier'?(prize.minGoals?`${prize.minGoals} gol`:'Tanpa gol'):'Acak';
  detail.textContent=`${need} · ${prize.available?prize.detail||KIND[prize.kind]:'Stok habis'}`;
  text.append(name,detail);item.append(img,text);list.append(item);
 }
 if(!prizes.length){const empty=document.createElement('li');empty.textContent='Daftar hadiah sedang disiapkan petugas.';list.append(empty);}
}

function renderIntro(){
 const live=state.settings.mode==='live';
 show('officialForm',Boolean(state.staff));
 $('playDemo').textContent=state.staff?'Main demo (latihan)':'Main sekarang';
 const spend=rupiah(state.settings.minSpend);
 $('introNote').textContent=state.staff
  ?(live?`Perangkat booth · mode resmi aktif. Syarat: belanja minimal ${spend}, non-COD, satu nomor pesanan satu kali main.`:'Perangkat booth · mode resmi belum aktif. Aktifkan di Panel petugas sebelum main resmi.')
  :`Main online selalu demo. Hadiah asli hanya di booth Bpedia setelah belanja minimal ${spend} di aplikasi Bpedia dengan pembayaran non-COD.`;
 renderPrizes();
}

function cheer(mood){
 const node=$('cheer');
 node.classList.remove('hop','sad');void node.offsetWidth;
 if(mood)node.classList.add(mood);
}

function openIntro(){
 setPhase('intro');
 show('hud',false);show('aimbar',false);show('result',false);show('cheer',false);show('intro',true);
 arena?.resetShot();arena?.setFlash(null,false);
 renderIntro();
}

/* ── Permainan ──────────────────────────────────────── */
function renderScore(){
 $('scoreGoals').textContent=String(game.goals);
 const dots=$('shotDots');dots.replaceChildren();
 for(let i=0;i<game.total;i++){
  const dot=document.createElement('li');
  const shot=game.shots[i];
  dot.className=shot?(shot.outcome==='goal'?(shot.flash?'flash':'goal'):'fail'):(i===game.shots.length?'now':'');
  dot.textContent=shot?(shot.outcome==='goal'?'●':'×'):String(i+1);
  dot.setAttribute('aria-label',shot?`Tendangan ${i+1}: ${OUTCOME[shot.flash?'flash':shot.outcome][0]}`:`Tendangan ${i+1}`);
  dots.append(dot);
 }
 $('modeBadge').textContent=game.official?'RESMI':'DEMO';
 $('modeBadge').classList.toggle('live',game.official);
}

async function startGame(official,order){
 sound.unlock();
 const body={requestId:requestId(),official};
 if(official)body.order=order;
 const data=await api('/api/start',body);
 game={official:data.official,sessionId:data.sessionId,total:data.total,goals:0,shots:[],next:data.next,busy:false};
 show('intro',false);show('result',false);show('hud',true);show('cheer',true);cheer(null);
 renderScore();
 sound.whistle();
 readyShot();
}

function readyShot(){
 arena.resetShot();
 cheer(null);
 setPhase('aim');
 show('aimbar',true);
 $('aimHint').innerHTML=game.shots.length?`Tendangan ${game.shots.length+1} dari ${game.total}. Bidik zona <b>FLASH</b>, lalu lepas.`:'Tahan di gawang untuk membidik, lepas untuk menendang. Zona <b>FLASH</b> yang menyala = pasti gol.';
 $('powerFill').style.width='0%';
 flashStart=performance.now();lastLit=-2;
 charge=null;aim=null;
}

function flashMs(){return Math.max(0,Math.round(performance.now()-flashStart));}

function currentLit(){
 const flash=game?.next?.flash;
 if(!flash)return null;
 const ms=flashMs();
 return ms%flash.period<flash.lit?flash.seq[Math.floor(ms/flash.period)%flash.seq.length]:null;
}

function powerNow(){return charge===null?0:Math.min(1,(performance.now()-charge)/650);}

function beginCharge(nextAim){
 if(phase!=='aim'||!game||game.busy)return false;
 sound.unlock();
 charge=performance.now();
 aim=nextAim;arena.setReticle(aim);
 return true;
}

function moveAim(nextAim){
 if(phase!=='aim'||!nextAim)return;
 aim=nextAim;arena.setReticle(aim);
}

async function releaseKick(){
 if(phase!=='aim'||charge===null||!aim)return;
 const power=powerNow(),ms=flashMs(),shotAim={x:Number(aim.x.toFixed(3)),y:Number(aim.y.toFixed(3)),power:Number(power.toFixed(2)),flashMs:ms};
 charge=null;game.busy=true;
 setPhase('kick');show('aimbar',false);
 arena.kick(aim);sound.kick(power);
 let reply;
 try{
  reply=await api('/api/play',{requestId:requestId(),sessionId:game.sessionId,aim:shotAim});
 }catch(error){
  game.busy=false;toast(error.message);
  if(/tidak ditemukan|selesai/i.test(error.message)){openIntro();return;}
  readyShot();return;
 }
 arena.setFlash(null,false);
 arena.resolve(reply.shot);
 game.shots.push(reply.shot);game.goals=reply.goals;game.next=reply.next;
 const kind=reply.shot.flash?'flash':reply.shot.outcome;
 setTimeout(()=>{
  renderScore();
  banner(...OUTCOME[kind],kind);
  cheer(reply.shot.outcome==='goal'?'hop':'sad');
  if(kind==='flash'||kind==='goal')sound.goal(kind==='flash');else if(kind==='save')sound.save();else if(kind==='post')sound.post();else sound.miss();
 },560);
 setTimeout(()=>{
  game.busy=false;
  if(reply.done)showResult(reply.result);
  else readyShot();
 },reply.done?2600:2300);
}

function banner(title,text,kind){
 const node=$('banner');
 $('bannerTitle').textContent=title;$('bannerText').textContent=text;
 node.dataset.kind=kind;node.hidden=false;
 node.classList.remove('pop');void node.offsetWidth;node.classList.add('pop');
 clearTimeout(bannerTimer);bannerTimer=setTimeout(()=>{node.hidden=true;},1700);
}

/* ── Hasil ──────────────────────────────────────────── */
function showResult(result){
 setPhase('result');
 show('hud',false);show('aimbar',false);show('cheer',false);
 const goals=result.goals,total=result.total;
 $('resultEyebrow').textContent=result.official?'Main resmi · Booth Bpedia':'Main demo · Gamysuf Arcade';
 $('resultTitle').textContent=goals===total?`SEMPURNA! ${goals} dari ${total} GOL`:goals?`${goals} dari ${total} GOL`:'BELUM ADA GOL';
 $('resultSub').textContent=result.flashGoals?`${result.flashGoals} di antaranya FLASH GOAL.`:goals===total?'Semua masuk tanpa bantuan FLASH. Keren!':goals?'Lain kali incar zona FLASH yang menyala: pasti gol.':'Kiper sedang hebat. Zona FLASH yang menyala selalu jadi gol.';
 const prize=result.prize;
 $('prizeCard').hidden=!prize;
 if(prize){
  $('prizeImage').src=prize.image;$('prizeImage').alt=prize.name;
  $('prizeKind').textContent=KIND[prize.kind]||'Hadiah';
  $('prizeName').textContent=prize.name;
  $('prizeDetail').textContent=prize.detail||'';
 }
 $('resultCode').textContent=result.id;
 $('resultNote').textContent=result.official
  ?(prize?'Tunjukkan kode ini ke petugas booth untuk mengambil hadiah.':result.reason||'Terima kasih sudah bermain.')
  :`Ini hasil demo, bukan tiket hadiah. Hadiah asli ada di booth Bpedia setelah belanja minimal ${rupiah(state.settings.minSpend)} non-COD di aplikasi Bpedia.`;
 $('playAgain').textContent=result.official?'Pemain berikutnya':'Main lagi';
 show('result',true);
 if(prize||goals)sound.win();
 $('playAgain').focus({preventScroll:true});
}

/* ── Input: sentuh, mouse, keyboard ─────────────────── */
function bindInput(canvas){
 canvas.addEventListener('pointerdown',event=>{
  if(phase!=='aim'||pointerId!==null)return;
  const next=arena.aimFromPointer(event.clientX,event.clientY);
  if(!next||!beginCharge(next))return;
  pointerId=event.pointerId;canvas.setPointerCapture?.(event.pointerId);
  event.preventDefault();
 });
 canvas.addEventListener('pointermove',event=>{
  if(event.pointerId!==pointerId)return;
  moveAim(arena.aimFromPointer(event.clientX,event.clientY));
 });
 const end=event=>{
  if(event.pointerId!==pointerId)return;
  pointerId=null;
  if(event.type==='pointercancel'){charge=null;aim=null;arena.setReticle(null);return;}
  releaseKick();
 };
 canvas.addEventListener('pointerup',end);
 canvas.addEventListener('pointercancel',end);
 canvas.addEventListener('contextmenu',event=>event.preventDefault());

 const keys=new Set();
 window.addEventListener('keydown',event=>{
  if(event.target.closest?.('input,textarea,select'))return;
  if(event.key==='m'||event.key==='M'){sound.setMuted(!sound.muted);toast(sound.muted?'Suara dimatikan.':'Suara menyala.');return;}
  if(phase!=='aim')return;
  const step=event.shiftKey?0.05:0.12;
  if(event.key==='ArrowLeft')keyAim.x=Math.max(-1.1,keyAim.x-step);
  else if(event.key==='ArrowRight')keyAim.x=Math.min(1.1,keyAim.x+step);
  else if(event.key==='ArrowUp')keyAim.y=Math.min(1.1,keyAim.y+step);
  else if(event.key==='ArrowDown')keyAim.y=Math.max(0,keyAim.y-step);
  else if(event.key===' '||event.key==='Enter'){
   event.preventDefault();
   if(!keys.has('kick')&&charge===null){keys.add('kick');beginCharge({...keyAim});}
   return;
  }else return;
  event.preventDefault();
  if(charge!==null)moveAim({...keyAim});else{aim={...keyAim};arena.setReticle(aim);}
 });
 window.addEventListener('keyup',event=>{
  if((event.key===' '||event.key==='Enter')&&keys.has('kick')){keys.delete('kick');event.preventDefault();releaseKick();}
 });
}

/* ── Formulir main resmi (perangkat petugas) ─────────── */
function bindForms(){
 $('playDemo').addEventListener('click',()=>startGame(false).catch(error=>toast(error.message)));
 $('playAgain').addEventListener('click',openIntro);
 $('showPrizes').addEventListener('click',()=>{
  const box=$('prizeBox');box.hidden=!box.hidden;
  $('showPrizes').setAttribute('aria-expanded',String(!box.hidden));
  $('showPrizes').textContent=box.hidden?'Lihat hadiah':'Tutup hadiah';
 });
 $('orderAmount').addEventListener('input',event=>{
  const digits=event.target.value.replace(/\D/g,'').slice(0,9);
  event.target.value=digits?Number(digits).toLocaleString('id-ID'):'';
 });
 $('officialForm').addEventListener('submit',async event=>{
  event.preventDefault();
  const error=$('officialError');error.textContent='';
  const number=$('orderNumber').value.trim();
  const amount=Number($('orderAmount').value.replace(/\D/g,''));
  if(number.length<3){error.textContent='Isi nomor pesanan dari aplikasi Bpedia.';$('orderNumber').focus();return;}
  if(!amount||amount<state.settings.minSpend){error.textContent=`Total belanja minimal ${rupiah(state.settings.minSpend)}.`;$('orderAmount').focus();return;}
  if(!$('orderNonCod').checked){error.textContent='Pesanan COD tidak berhak main. Centang hanya jika pembayaran non-COD.';$('orderNonCod').focus();return;}
  try{
   await startGame(true,{number,amount,nonCod:true});
   event.target.reset();
  }catch(failure){error.textContent=failure.message;}
 });
}

/* ── Loop animasi ───────────────────────────────────── */
function loop(){
 let last=performance.now();
 arena.renderer.setAnimationLoop(now=>{
  const dt=Math.min(0.05,(now-last)/1000);last=now;
  if(phase==='aim'&&game){
   const lit=currentLit();
   if(lit!==lastLit){if(lit!==null)sound.tick();lastLit=lit;}
   arena.setFlash(lit,lit!==null);
   if(charge!==null)$('powerFill').style.width=`${Math.round(powerNow()*100)}%`;
  }
  arena.frame(dt);
 });
}

async function boot(){
 try{
  arena=new Arena($('arena'),{onContextLost:()=>toast('Grafis dimuat ulang. Muat ulang halaman bila arena kosong.')});
 }catch{
  $('fallback').hidden=false;
 }
 try{state=await api('/api/state');}
 catch(error){toast(error.message);state={settings:{mode:'demo',shots:3,minSpend:50000,rule:'tier'},prizes:[],staff:false};}
 bindForms();
 if(arena){bindInput($('arena'));window.addEventListener('resize',()=>arena.resize());loop();}
 else $('playDemo').disabled=true;
 openIntro();
 sound.announce();
}

boot();
