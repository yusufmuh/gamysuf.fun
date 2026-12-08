/* Alur layar BIPY FLASH GOAL!: pembuka → menu → tendang (3 nyawa) → undian
   hadiah. Gol, kiper, poin dan hadiah ditentukan server (/api/start,
   /api/play). Mode Tap otomatis: server juga memilih arah bola. Mode Manual:
   browser hanya mengirim titik bidik, tenaga, dan waktu zona FLASH. */
import {Arena} from './arena.js?v=2.0.0';
import {Sound} from './audio.js?v=2.0.0';

const $=id=>document.getElementById(id);
const app=$('app');
const sound=new Sound();
const OUTCOME={
 goal:['GOL!','Bola merobek jaring.'],
 flash:['FLASH GOAL!','Tepat di zona petir. Kiper tak berdaya.'],
 save:['DITANGKAP!','Bipy kiper membaca arah bola.'],
 post:['KENA TIANG!','Tipis sekali!'],
 miss:['MELENCENG!','Bola keluar dari gawang.']
};
const TIERS=[['utama','Hadiah Utama'],['spesial','Hadiah Spesial'],['hiburan','Hadiah Hiburan']];
const TIER_NAME=Object.fromEntries(TIERS);
const KIND={voucher:'Voucher Bpedia',product:'Produk gratis'};
const rupiah=value=>`Rp${Number(value).toLocaleString('id-ID')}`;
const number=value=>Number(value||0).toLocaleString('id-ID');
const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false;

let arena=null,state=null,game=null,phase='loading',charge=null,aim=null,flashStart=0,lastLit=-2,pointerId=null,keyAim={x:0,y:0.5};
let bannerTimer=0,toastTimer=0,cinemaTimer=0,countTimer=0,revealTimer=0,shownPoints=0;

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
function selectedMode(){return document.querySelector('input[name="mode"]:checked')?.value==='manual'?'manual':'auto';}

/* Peluang kelas dari poin, rumus sama dengan server (hanya untuk tampilan). */
function chances(points,total){
 const odds=state?.settings?.odds||{utamaMin:3,utamaMax:35,spesialMin:15,spesialMax:40};
 const max=game?.maxPoints||state?.settings?.maxPoints||total*2000||6000;
 const frac=Math.max(0,Math.min(1,points/max));
 const utama=odds.utamaMin+(odds.utamaMax-odds.utamaMin)*frac;
 const spesial=Math.min(100-utama,odds.spesialMin+(odds.spesialMax-odds.spesialMin)*frac);
 return {utama,spesial,hiburan:Math.max(0,100-utama-spesial)};
}
const pct=value=>`${Math.round(value)}%`;

/* ── Pembuka sinematik ───────────────────────────── */
function playCinema(){
 const node=$('cinema');
 if(!node||reduced){return Promise.resolve();}
 node.hidden=false;node.classList.remove('run');void node.offsetWidth;node.classList.add('run');
 arena?.playIntro(3.8);
 return new Promise(resolve=>{
  const done=()=>{clearTimeout(cinemaTimer);node.classList.remove('run');node.hidden=true;$('cinemaSkip').onclick=null;resolve();};
  cinemaTimer=setTimeout(done,4300);
  $('cinemaSkip').onclick=done;
 });
}

/* ── Menu dan daftar hadiah ─────────────────────────── */
function renderPrizes(){
 const box=$('prizeList');box.replaceChildren();
 for(const [tier,label] of TIERS){
  const prizes=state.prizes.filter(prize=>prize.tier===tier);
  if(!prizes.length)continue;
  const group=document.createElement('section');group.className=`tier tier-${tier}`;
  const head=document.createElement('h3');head.textContent=label;
  const list=document.createElement('ul');list.className='prize-list';
  for(const prize of prizes){
   const item=document.createElement('li');
   if(!prize.available)item.className='sold';
   const img=document.createElement('img');img.src=prize.image;img.alt='';img.width=56;img.height=56;img.loading='lazy';
   const text=document.createElement('div');
   const name=document.createElement('b');name.textContent=prize.name;
   const detail=document.createElement('small');detail.textContent=prize.available?prize.detail||KIND[prize.kind]:'Stok habis';
   text.append(name,detail);item.append(img,text);list.append(item);
  }
  group.append(head,list);box.append(group);
 }
 if(!state.prizes.length){const empty=document.createElement('p');empty.textContent='Daftar hadiah sedang disiapkan petugas.';box.append(empty);}
}

function renderIntro(){
 const live=state.settings.mode==='live';
 show('officialForm',Boolean(state.staff));
 $('playDemo').textContent=state.staff?'Main demo (latihan)':'Main sekarang';
 const spend=rupiah(state.settings.minSpend);
 const lives=state.settings.shots||3;
 document.querySelector('.lead b').textContent=`${lives} nyawa = ${lives} tendangan.`;
 $('introNote').textContent=state.staff
  ?(live?`Perangkat booth · mode resmi aktif. Syarat: belanja minimal ${spend}, non-COD, satu nomor pesanan satu kali main.`:'Perangkat booth · mode resmi belum aktif. Aktifkan di Panel petugas sebelum main resmi.')
  :`Main online selalu demo. Hadiah asli hanya di booth Bpedia setelah belanja minimal ${spend} di aplikasi Bpedia dengan pembayaran non-COD.`;
 renderPrizes();
}

function openIntro(){
 setPhase('intro');
 clearTimeout(revealTimer);
 for(const id of ['hud','aimbar','tapbar','result','banner'])show(id,false);
 show('intro',true);
 arena?.resetShot();arena?.setFlash(null,false);arena?.mood('idle');
 sound.calm();
 renderIntro();
}

/* ── Permainan ──────────────────────────────────────── */
function renderHud(){
 const lives=$('lives');lives.replaceChildren();
 for(let i=0;i<game.total;i++){
  const heart=document.createElement('li');
  heart.className=i<game.lives?'on':'lost';
  heart.setAttribute('aria-label',i<game.lives?'Nyawa tersisa':'Nyawa terpakai');
  lives.append(heart);
 }
 countPoints(game.points);
 $('chanceUtama').textContent=pct(chances(game.points,game.total).utama);
 $('modeBadge').textContent=`${game.official?'RESMI':'DEMO'} · ${game.auto?'TAP':'MANUAL'}`;
 $('modeBadge').classList.toggle('live',game.official);
}

/* Angka poin naik bertahap supaya terasa seperti papan skor. */
function countPoints(target){
 clearInterval(countTimer);
 const node=$('scorePoints');
 if(reduced||target<=shownPoints){shownPoints=target;node.textContent=number(target);return;}
 const start=shownPoints,began=performance.now();
 countTimer=setInterval(()=>{
  const p=Math.min(1,(performance.now()-began)/700);
  shownPoints=Math.round(start+(target-start)*p);node.textContent=number(shownPoints);
  if(p>=1)clearInterval(countTimer);
 },30);
}

async function startGame(official,order){
 sound.unlock();
 const auto=selectedMode()==='auto';
 const body={requestId:requestId(),official,auto};
 if(official)body.order=order;
 const data=await api('/api/start',body);
 game={official:data.official,auto:data.auto,sessionId:data.sessionId,total:data.total,lives:data.lives,points:0,maxPoints:data.maxPoints,shots:[],next:data.next,busy:false,reply:null,fails:0};
 shownPoints=0;
 show('intro',false);show('result',false);show('hud',true);
 renderHud();
 sound.whistle();sound.claps(0,1.6,14);
 sound.preload(['mc-semangat','mc-hampir','mc-tegang']);
 sound.say(game.auto?'mc-ayo':'mc-bidik');
 readyShot();
}

function readyShot(){
 arena.resetShot();
 game.reply=null;game.busy=false;
 sound.calm();
 const n=game.shots.length+1;
 if(game.auto){
  setPhase('tap');
  show('tapbar',true);show('aimbar',false);
  $('tapHint').textContent=`Tendangan ${n} dari ${game.total} · Bipy menendang otomatis`;
  $('tapKick').focus({preventScroll:true});
 }else{
  setPhase('aim');
  show('aimbar',true);show('tapbar',false);
  $('aimHint').innerHTML=n>1?`Tendangan ${Number(n)} dari ${Number(game.total)}. Bidik zona <b>FLASH</b>, lalu lepas.`:'Tahan di gawang untuk membidik, lepas untuk menendang. Zona <b>FLASH</b> yang menyala = pasti gol.';
  $('powerFill').style.width='0%';
  flashStart=performance.now();lastLit=-2;
  charge=null;aim=null;
 }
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

/* Kirim satu tendangan; animasi berjalan sambil menunggu jawaban server. */
async function shoot(aimBody){
 game.busy=true;
 setPhase('kick');show('aimbar',false);show('tapbar',false);
 sound.hush();
 if(game.lives===1)sound.say('mc-tegang');
 let reply;
 try{
  reply=await api('/api/play',{requestId:requestId(),sessionId:game.sessionId,aim:aimBody});
 }catch(error){
  game.busy=false;toast(error.message);
  if(/tidak ditemukan|selesai/i.test(error.message)){openIntro();return;}
  readyShot();return;
 }
 game.reply=reply;
 arena.setFlash(null,false);
 arena.resolve(reply.shot);
}

function autoKick(){
 if(phase!=='tap'||!game||game.busy)return;
 sound.unlock();sound.tap();
 arena.kick(null);
 shoot({});
}

function releaseKick(){
 if(phase!=='aim'||charge===null||!aim)return;
 const power=powerNow(),ms=flashMs();
 const shotAim={x:Number(aim.x.toFixed(3)),y:Number(aim.y.toFixed(3)),power:Number(power.toFixed(2)),flashMs:ms};
 charge=null;
 arena.kick(aim);
 shoot(shotAim);
}

/* Bola tiba di gawang: banner, poin, nyawa, suara penonton dan MC. */
function onArrive(shot){
 const reply=game?.reply;
 if(!reply)return;
 game.shots.push(shot);game.points=reply.points;game.lives=reply.lives;game.next=reply.next;
 const kind=shot.flash?'flash':shot.outcome;
 if(shot.flash)arena.setFlash(shot.zone,true);
 banner(...OUTCOME[kind],kind,shot.points?`+${number(shot.points)} poin`:'+0 poin');
 renderHud();
 if(kind==='flash'||kind==='goal')sound.goal(kind==='flash');
 else{
  if(kind==='save')sound.save();else if(kind==='post')sound.post();else sound.miss();
  game.fails++;
  if(!reply.done)setTimeout(()=>sound.say(kind==='post'||game.fails%2===0?'mc-hampir':'mc-semangat'),650);
 }
}

/* Lanjut setelah animasi tendangan selesai. */
function afterShot(){
 const reply=game.reply;
 arena.setFlash(null,false);
 if(reply.done)showResult(reply.result);
 else readyShot();
}

function banner(title,text,kind,points){
 const node=$('banner');
 $('bannerTitle').textContent=title;$('bannerText').textContent=text;$('bannerPoints').textContent=points||'';
 node.dataset.kind=kind;node.hidden=false;
 node.classList.remove('pop');void node.offsetWidth;node.classList.add('pop');
 clearTimeout(bannerTimer);bannerTimer=setTimeout(()=>{node.hidden=true;},1900);
}

/* ── Hasil: undian hadiah seperti gacha ─────────────── */
function setOdds(chance){
 for(const [key,id] of [['utama','Utama'],['spesial','Spesial'],['hiburan','Hiburan']]){
  $(`odd${id}`).style.width=`${Math.max(2,chance[key])}%`;
  $(`odd${id}Text`).textContent=pct(chance[key]);
 }
}

function showResult(result){
 setPhase('result');
 for(const id of ['hud','aimbar','tapbar','banner'])show(id,false);
 const {goals,total,points,flashGoals}=result;
 $('resultEyebrow').textContent=result.official?'Main resmi · Booth Bpedia':'Main demo · Gamysuf Arcade';
 $('resultTitle').textContent=`${number(points)} POIN`;
 $('resultSub').textContent=`${goals} gol dari ${total} tendangan${flashGoals?` · ${flashGoals} FLASH GOAL`:''}. Peluang kelas hadiahmu:`;
 setOdds(result.chance||chances(points,total));
 const card=$('prizeCard');
 card.dataset.tier='spin';card.classList.add('spinning');
 $('prizeTier').textContent='Mengundi…';$('prizeName').textContent='Mengundi hadiah…';$('prizeDetail').textContent='';
 show('codeBox',false);$('resultNote').textContent='';$('playAgain').hidden=true;
 show('result',true);
 const prize=result.prize;
 const pool=(state.prizes.length?state.prizes:[prize].filter(Boolean)).map(item=>item.image);
 let i=0,delay=60;
 const spinFor=reduced?0:2300,began=performance.now();
 const step=()=>{
  if(pool.length&&performance.now()-began<spinFor){
   $('prizeImage').src=pool[i%pool.length];sound.spinTick(i);i++;
   delay=Math.min(260,delay*1.09);
   revealTimer=setTimeout(step,delay);
   return;
  }
  reveal(result);
 };
 step();
}

function reveal(result){
 const prize=result.prize;
 const card=$('prizeCard');card.classList.remove('spinning');
 if(prize){
  card.dataset.tier=prize.tier;
  $('prizeImage').src=prize.image;$('prizeImage').alt=prize.name;
  $('prizeTier').textContent=prize.tierName||TIER_NAME[prize.tier]||'Hadiah';
  $('prizeName').textContent=prize.name;
  $('prizeDetail').textContent=prize.detail||KIND[prize.kind]||'';
  card.classList.remove('pop');void card.offsetWidth;card.classList.add('pop');
  sound.reveal(prize.tier);
  setTimeout(()=>sound.prizeVoice(prize.id),500);
  arena?.finale(prize.tier);
 }else{
  card.dataset.tier='none';
  $('prizeTier').textContent='Stok habis';$('prizeName').textContent='Hadiah sedang habis';$('prizeDetail').textContent=result.reason||'Hubungi petugas booth.';
 }
 $('resultCode').textContent=result.id;show('codeBox',true);
 $('resultNote').textContent=result.official
  ?(prize?'Tunjukkan kode ini ke petugas booth untuk mengambil hadiah.':result.reason||'Terima kasih sudah bermain.')
  :`Ini hasil demo, bukan tiket hadiah. Hadiah asli ada di booth Bpedia setelah belanja minimal ${rupiah(state.settings.minSpend)} non-COD di aplikasi Bpedia.`;
 $('playAgain').textContent=result.official?'Pemain berikutnya':'Main lagi';
 $('playAgain').hidden=false;
 $('playAgain').focus({preventScroll:true});
}

/* ── Input: sentuh, mouse, keyboard ─────────────────── */
function bindInput(canvas){
 canvas.addEventListener('pointerdown',event=>{
  if(phase==='tap'){event.preventDefault();autoKick();return;}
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
 $('tapKick').addEventListener('click',autoKick);

 const keys=new Set();
 window.addEventListener('keydown',event=>{
  if(event.target.closest?.('input,textarea,select'))return;
  if(event.key==='m'||event.key==='M'){sound.setMuted(!sound.muted);toast(sound.muted?'Suara dimatikan.':'Suara menyala.');return;}
  if(phase==='tap'&&(event.key===' '||event.key==='Enter')){
   if(event.target.closest?.('button'))return; // tombol TAP menangani sendiri
   event.preventDefault();autoKick();return;
  }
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
  const orderNo=$('orderNumber').value.trim();
  const amount=Number($('orderAmount').value.replace(/\D/g,''));
  if(orderNo.length<3){error.textContent='Isi nomor pesanan dari aplikasi Bpedia.';$('orderNumber').focus();return;}
  if(!amount||amount<state.settings.minSpend){error.textContent=`Total belanja minimal ${rupiah(state.settings.minSpend)}.`;$('orderAmount').focus();return;}
  if(!$('orderNonCod').checked){error.textContent='Pesanan COD tidak berhak main. Centang hanya jika pembayaran non-COD.';$('orderNonCod').focus();return;}
  try{
   await startGame(true,{number:orderNo,amount,nonCod:true});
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
  if(phase==='kick'&&game?.reply&&arena.settled)afterShot();
 });
}

async function boot(){
 try{
  arena=new Arena($('arena'),{
   onContextLost:()=>toast('Grafis dimuat ulang. Muat ulang halaman bila arena kosong.'),
   onEvent:(name,data)=>{if(name==='contact')sound.kick(data.power);else if(name==='arrive')onArrive(data);}
  });
 }catch{
  $('fallback').hidden=false;
 }
 try{state=await api('/api/state');}
 catch(error){toast(error.message);state={settings:{mode:'demo',shots:3,minSpend:50000,odds:{utamaMin:3,utamaMax:35,spesialMin:15,spesialMax:40}},prizes:[],staff:false};}
 bindForms();
 if(arena){bindInput($('arena'));window.addEventListener('resize',()=>arena.resize());loop();}
 else $('playDemo').disabled=true;
 sound.announce();
 if(arena){await arena.ready;await playCinema();}
 openIntro();
}

boot();
